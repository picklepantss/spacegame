import * as THREE from 'three'
import { LIGHT_F, U } from '../render/shared'

/** Eyes are ellipsoids set into the head, with a drawn ink rim, a pupil painted by angle and real lids that rotate over the ball. */
export interface EyeDef { bone: string; pos: number[]; r: number[]; yaw: number; pitch: number; pupil: number; lid: string; white: string; rest: number; rim: number[] | null }
const ballGeo = new THREE.SphereGeometry(1, 28, 20)
const lidGeo = (() => { // upper hemisphere with a dark lip along its edge
  const g = new THREE.SphereGeometry(1, 28, 10, 0, Math.PI * 2, 0, Math.PI / 2), c = new Float32Array(g.getAttribute('position').count).fill(0)
  const lip = new THREE.TorusGeometry(1.0, 0.045, 5, 40); lip.rotateX(Math.PI / 2); const lc = new Float32Array(lip.getAttribute('position').count).fill(1)
  const P = [...(g.getAttribute('position').array as any), ...(lip.getAttribute('position').array as any)], N = [...(g.getAttribute('normal').array as any), ...(lip.getAttribute('normal').array as any)], k = g.getAttribute('position').count
  const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); o.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); o.setAttribute('aInk', new THREE.Float32BufferAttribute([...c, ...lc], 1))
  o.setIndex([...(g.index!.array as any), ...Array.from(lip.index!.array).map(i => i + k)]); return o
})()
const VS = `attribute float aRim; varying float vR; varying vec3 vP; varying vec3 vN; varying vec3 vW; attribute float aInk; varying float vK; void main() { vP = position; vK = aInk; vR = aRim; vN = normalize(mat3(modelMatrix) * (normal / vec3(1.0))); vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`
const eyeMat = (white: THREE.Color, pupil: number) => new THREE.ShaderMaterial({
  uniforms: { ...U, uWhite: { value: white }, uLook: { value: new THREE.Vector3(0, 0, 1) }, uPupil: { value: pupil }, uRim: { value: 0.008 }, uWarm: { value: 0 } }, vertexShader: VS,
  fragmentShader: `varying float vR; varying vec3 vP; varying vec3 vN; varying vec3 vW; uniform vec3 uWhite; uniform vec3 uLook; uniform float uPupil; uniform float uWarm; uniform float uRim; ${LIGHT_F}
    void main() { vec3 p = normalize(vP), N = normalize(vN); float a = acos(clamp(dot(p, normalize(uLook)), -1.0, 1.0)), f = fwidth(a) + 0.004;
      float v = min(dot(N, uKey) * 0.5 + 0.5, 1.0); vec3 c = uWhite * mix(vec3(0.82, 0.80, 0.90), vec3(1.0), band(0.34, v, 0.02));
      c = warmed(c, c, groundTex(vW).r * 0.4 + uWarm * 0.6); float rf = fwidth(vR) + 0.0004; c = mix(vec3(0.045, 0.035, 0.07), c, smoothstep(uPupil - f, uPupil + f, a) * smoothstep(uRim - rf, uRim + rf, vR)); gl_FragColor = vec4(c * mix(0.8, 1.0, uPower), 1.0); }`,
})
const lidMat = (c: THREE.Color) => new THREE.ShaderMaterial({
  uniforms: { ...U, uC: { value: c }, uWarm: { value: 0 } }, vertexShader: VS, side: THREE.DoubleSide,
  fragmentShader: `varying vec3 vP; varying vec3 vN; varying vec3 vW; varying float vK; uniform vec3 uC; uniform float uWarm; ${LIGHT_F}
    void main() { vec3 N = normalize(vN); vec3 c = cel(uC, dot(N, uKey) * 0.5 + 0.5); c = warmed(c, uC, groundTex(vW).r * 0.8 + uWarm); gl_FragColor = vec4(mix(c, vec3(0.045, 0.035, 0.07), step(0.5, vK)) * mix(0.8, 1.0, uPower), 1.0); }`,
})
/** outline of the ball itself: only where it stands clear of the head, so it never pokes through the skin */
const inkBall = new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: U as any,
  vertexShader: `attribute float aRim; uniform vec4 uInk; void main() { vec4 mv = modelViewMatrix * vec4(position * (aRim > 0.013 ? 1.0 : 0.9), 1.0); float d = max(-mv.z, 0.1); if (aRim > 0.013) mv.xyz += normalize(mat3(modelViewMatrix) * position) * mix(uInk.x, uInk.y, smoothstep(3.0, 48.0, d)) * d * uInk.z * 1.1; gl_Position = projectionMatrix * mv; }`,
  fragmentShader: `void main() { gl_FragColor = vec4(0.043, 0.035, 0.063, 1.0); }` })

export class Eye {
  g = new THREE.Group(); up: THREE.Mesh; lo: THREE.Mesh; mat: THREE.ShaderMaterial; open = 1; private lm: THREE.ShaderMaterial
  constructor(public d: EyeDef) {
    const [x, y, z] = d.r, col = (s: string) => new THREE.Color().setStyle(s, THREE.NoColorSpace as any)
    this.g.position.fromArray(d.pos); this.g.rotation.set(THREE.MathUtils.degToRad(-d.pitch), THREE.MathUtils.degToRad(d.yaw), 0, 'YXZ')
    this.mat = eyeMat(col(d.white), d.pupil); const bg = ballGeo.clone(); bg.setAttribute('aRim', new THREE.Float32BufferAttribute(d.rim ? d.rim.map(v => v / 1000) : new Array(bg.getAttribute('position').count).fill(1), 1)); const b = new THREE.Mesh(bg, this.mat); b.scale.set(x, y, z)
    const e = Math.min(0.011, x * 0.12), k = new THREE.Mesh(bg, inkBall); k.scale.set(x, y, z)
    this.lm = lidMat(col(d.lid)); const lids = new THREE.Group(); lids.scale.set(x + e * 0.55, y + e * 0.55, z + e * 0.55)
    this.up = new THREE.Mesh(lidGeo, this.lm); this.lo = new THREE.Mesh(lidGeo, this.lm); lids.add(this.up, this.lo); this.g.add(b, k, lids); this.set(1, 0)
  }
  /** open 0..1; low raises the lower lid (a smile or a squint) */
  set(open: number, low: number) {
    this.open = open; const o = THREE.MathUtils.clamp(open, 0, 1)
    this.up.rotation.x = THREE.MathUtils.lerp(THREE.MathUtils.degToRad(12), THREE.MathUtils.degToRad(-78), o); this.up.visible = o < 0.985
    const l = Math.max(low, (1 - o) * 0.12); this.lo.rotation.set(Math.PI + THREE.MathUtils.lerp(1.30, 0.12, l), 0, 0); this.lo.visible = l > 0.02
  }
  look(yaw: number, pitch: number) { const p = THREE.MathUtils.clamp(pitch, -0.6, 0.6), y = THREE.MathUtils.clamp(yaw, -0.95, 0.95); this.mat.uniforms.uLook.value.set(Math.sin(y) * Math.cos(p), Math.sin(p), Math.cos(y) * Math.cos(p)) }
  set warm(v: number) { this.mat.uniforms.uWarm.value = v; this.lm.uniforms.uWarm.value = v }
}

// ------------------------------------------------------------------ mouths
export const MOUTHS = ['smile', 'flat', 'ah', 'laugh', 'ee', 'oh', 'frown', 'smirk', 'grin', 'mm', 'gasp', 'wobble'] as const
export type Mouth = (typeof MOUTHS)[number]
let atlas: THREE.Texture | null = null
export function mouthAtlas(): THREE.Texture {
  if (atlas) return atlas
  const S = 256, c = document.createElement('canvas'); c.width = S * 4; c.height = S * 3; const g = c.getContext('2d')!, INK = '#0b0910', IN = '#4f1622', TON = '#e2616c', TEE = '#fbf4ec'
  g.lineCap = g.lineJoin = 'round'
  const at = (i: number, f: () => void) => { g.save(); g.beginPath(); g.rect((i % 4) * S, Math.floor(i / 4) * S, S, S); g.clip(); g.translate((i % 4) * S + S / 2, Math.floor(i / 4) * S + S / 2); f(); g.restore() }
  const line = (w: number, p: (n: void) => void) => { g.beginPath(); p(); g.strokeStyle = INK; g.lineWidth = w; g.stroke() }
  const hole = (path: () => void, inner: () => void) => { g.save(); g.beginPath(); path(); g.closePath(); g.fillStyle = IN; g.fill(); g.clip(); inner(); g.restore(); g.beginPath(); path(); g.closePath(); g.strokeStyle = INK; g.lineWidth = 13; g.stroke() }
  const tongue = (x: number, y: number, rx: number, ry: number) => { g.fillStyle = TON; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); g.fill() }
  const teeth = (x: number, y: number, w: number, h: number) => { g.fillStyle = TEE; g.beginPath(); g.roundRect(x, y, w, h, 10); g.fill() }
  at(0, () => { line(14, () => { g.moveTo(-88, -18); g.bezierCurveTo(-50, 38, 50, 38, 88, -18) }); line(11, () => { g.moveTo(-100, -14); g.quadraticCurveTo(-92, -28, -78, -26); g.moveTo(100, -14); g.quadraticCurveTo(92, -28, 78, -26) }) })
  at(1, () => line(14, () => { g.moveTo(-62, 4); g.quadraticCurveTo(0, 12, 62, 0) }))
  at(2, () => hole(() => { g.moveTo(-62, -30); g.quadraticCurveTo(0, -46, 62, -30); g.bezierCurveTo(70, 40, 34, 66, 0, 66); g.bezierCurveTo(-34, 66, -70, 40, -62, -30) }, () => { tongue(6, 62, 44, 32); teeth(-46, -56, 92, 28) }))
  at(3, () => hole(() => { g.moveTo(-98, -44); g.quadraticCurveTo(0, -22, 98, -44); g.bezierCurveTo(94, 50, 44, 92, 0, 92); g.bezierCurveTo(-44, 92, -94, 50, -98, -44) }, () => { tongue(10, 86, 56, 42); teeth(-70, -56, 140, 38) }))
  at(4, () => hole(() => { g.moveTo(-84, -24); g.quadraticCurveTo(0, -36, 84, -24); g.quadraticCurveTo(86, 30, 40, 36); g.quadraticCurveTo(0, 40, -40, 36); g.quadraticCurveTo(-86, 30, -84, -24) }, () => { teeth(-90, -50, 180, 42); tongue(0, 44, 46, 18) }))
  at(5, () => hole(() => { g.ellipse(0, 6, 34, 42, 0, 0, Math.PI * 2) }, () => tongue(4, 46, 26, 20)))
  at(6, () => line(14, () => { g.moveTo(-70, 26); g.bezierCurveTo(-36, -20, 36, -20, 70, 26) }))
  at(7, () => { line(14, () => { g.moveTo(-66, 12); g.bezierCurveTo(-20, 22, 40, 18, 76, -24) }); line(11, () => { g.moveTo(64, -34); g.quadraticCurveTo(82, -34, 88, -16) }) })
  at(8, () => hole(() => { g.moveTo(-96, -30); g.quadraticCurveTo(0, -6, 96, -30); g.bezierCurveTo(88, 34, 44, 52, 0, 52); g.bezierCurveTo(-44, 52, -88, 34, -96, -30) }, () => { g.fillStyle = TEE; g.fillRect(-120, -60, 240, 140); g.strokeStyle = 'rgba(11,9,16,.55)'; g.lineWidth = 5; for (const x of [-56, -20, 16, 52]) { g.beginPath(); g.moveTo(x, -50); g.lineTo(x * 0.92, 70); g.stroke() } }))
  at(9, () => line(15, () => { g.moveTo(-34, 6); g.quadraticCurveTo(0, -4, 34, 6) }))
  at(10, () => hole(() => { g.ellipse(0, 10, 58, 78, 0, 0, Math.PI * 2) }, () => { tongue(4, 84, 46, 34); teeth(-38, -80, 76, 26) }))
  at(11, () => line(14, () => { g.moveTo(-74, 6); for (let i = 0; i < 4; i++) g.quadraticCurveTo(-55 + i * 37, i % 2 ? 26 : -16, -37 + i * 37, 6) }))
  atlas = new THREE.CanvasTexture(c); atlas.colorSpace = THREE.NoColorSpace; atlas.premultiplyAlpha = true; atlas.anisotropy = 4; return atlas
}
export function mouthMaterial() {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, premultipliedAlpha: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    uniforms: { ...U, uMap: { value: mouthAtlas() }, uFrame: { value: 0 }, uFlip: { value: 0 } },
    vertexShader: `varying vec2 vU;
      #include <common>
      #include <skinning_pars_vertex>
      void main() { vU = uv;
        #include <skinbase_vertex>
        vec3 transformed = position;
        #include <skinning_vertex>
        gl_Position = projectionMatrix * modelViewMatrix * vec4(transformed, 1.0); }`,
    fragmentShader: `varying vec2 vU; uniform sampler2D uMap; uniform float uFrame; uniform float uPower; void main() { vec2 q = clamp(vU, 0.01, 0.99); float i = floor(uFrame + 0.5); vec2 c = vec2(mod(i, 4.0), 2.0 - floor(i / 4.0)); vec4 t = texture(uMap, (c + q) / vec2(4.0, 3.0)); gl_FragColor = vec4(t.rgb * mix(0.8, 1.0, uPower), t.a); }`,
  })
}
