import * as THREE from 'three'
import { LIGHT_F, PARS_V, U, THIN_F } from '../render/shared'
export type { Mouth } from '../acting/mouth'

/**
 * Eyes are ellipsoids set into the head, with a drawn ink rim, a pupil painted by angle, and lids that slide over the ball.
 * Lids tilt and bend, brows ride on the ball just above them, pupils swell and shrink, so an eye can act on its own.
 */
export interface EyeDef { bone: string; pos: number[]; r: number[]; yaw: number; pitch: number; pupil: number; lid: string; white: string; rest: number; rim: number[] | null; brow?: string }
/** how one eye is held this frame */
export interface EyePose { open: number; low: number; /** + angry, - sad */ knit: number; /** edge of the lid: + dips in the middle */ bow: number; /** -1..1 */ brow: number; /** 0 hides the brow */ browOn: number; arch: number; wide: number; tall: number; pupil: number; glint: number }
export const EYE = (): EyePose => ({ open: 0.86, low: 0, knit: 0, bow: 0, brow: 0, browOn: 0, arch: 0, wide: 0, tall: 0, pupil: 1, glint: 0 })

const D = Math.PI / 180, ballGeo = new THREE.SphereGeometry(1, 28, 20)
/** the same points, joined up with most of them left out: for somebody down the road */
const every = (I: number[], w: number, h: number, sx: number, sy: number, base = 0, flip = false) => { for (let y = 0; y < h; y += sy) for (let x = 0; x < w; x += sx) { const a = base + y * (w + 1) + x + sx, b = a - sx, c = b + sy * (w + 1), d = a + sy * (w + 1); if (flip) I.push(c, b, d, b, a, d); else { if (y > 0) I.push(a, b, d); if (y < h - sy || h < 20) I.push(b, c, d) } } return I }
const sparse = (g: THREE.BufferGeometry, I: number[]) => { const o = new THREE.BufferGeometry(); for (const k in g.attributes) o.setAttribute(k, g.attributes[k]); o.setIndex(I); return o }
const lidGeo = (() => { // upper hemisphere with a dark lip along its edge
  const g = new THREE.SphereGeometry(1, 28, 10, 0, Math.PI * 2, 0, Math.PI / 2), c = new Float32Array(g.getAttribute('position').count).fill(0)
  const lip = new THREE.TorusGeometry(1.0, 0.045, 5, 40); lip.rotateX(Math.PI / 2); const lc = new Float32Array(lip.getAttribute('position').count).fill(1)
  const P = [...(g.getAttribute('position').array as any), ...(lip.getAttribute('position').array as any)], N = [...(g.getAttribute('normal').array as any), ...(lip.getAttribute('normal').array as any)], k = g.getAttribute('position').count
  const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); o.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); o.setAttribute('aInk', new THREE.Float32BufferAttribute([...c, ...lc], 1))
  o.setIndex([...(g.index!.array as any), ...Array.from(lip.index!.array).map(i => i + k)]); return o
})()
/** a brow is a soft bar: x runs along it, yz round it; the second copy, turned inside out, is its ink */
const browGeo = (() => {
  const A = 14, R = 8, P: number[] = [], K: number[] = [], I: number[] = []
  for (const ink of [0, 1]) { const b = P.length / 3; for (let i = 0; i <= A; i++) for (let j = 0; j < R; j++) { const a = (j / R) * Math.PI * 2; P.push((i / A) * 2 - 1, Math.sin(a), Math.cos(a)); K.push(ink) }
    for (let i = 0; i < A; i++) for (let j = 0; j < R; j++) { const p = b + i * R + j, q = b + i * R + ((j + 1) % R), r = p + R, s = q + R; ink ? I.push(p, q, r, q, s, r) : I.push(p, r, q, q, r, s) } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aInk', new THREE.Float32BufferAttribute(K, 1)); g.setIndex(I); return g
})()
const lidFar = sparse(lidGeo, every(every([], 28, 10, 2, 2), 40, 5, 5, 5, 29 * 11, true)), browFar = sparse(browGeo, Array.from(browGeo.index!.array).slice(0, browGeo.index!.count / 2)), ballFar = every([], 28, 20, 2, 2)
const VS = `attribute float aRim; varying float vR; varying vec3 vP; varying vec3 vN; varying vec3 vW; void main() { vP = position; vR = aRim; vN = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`
const LID_VS = `attribute float aInk; uniform vec4 uLid; varying vec3 vN; varying vec3 vW; varying float vK;
  void main() { vec3 p = position, n = normal; if (aInk > 0.5) { vec3 e = normalize(vec3(p.x, 0.0, p.z)); p = e + (p - e) * smoothstep(1.0, 0.72, abs(e.x)) * smoothstep(-0.35, 0.1, e.z); } // the line runs out to nothing at the corners
    float th = uLid.x + uLid.z * (0.45 - abs(p.x)), c = cos(th), s = sin(th); p = vec3(p.x, c * p.y - s * p.z, s * p.y + c * p.z); n = vec3(n.x, c * n.y - s * n.z, s * n.y + c * n.z);
    c = cos(uLid.y); s = sin(uLid.y); p.xy = vec2(c * p.x - s * p.y, s * p.x + c * p.y); n.xy = vec2(c * n.x - s * n.y, s * n.x + c * n.y); vK = aInk; vN = normalize(mat3(modelMatrix) * n); vec4 w = modelMatrix * vec4(p, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`
const eyeMat = (white: THREE.Color, pupil: number) => new THREE.ShaderMaterial({
  uniforms: { ...U, uWhite: { value: white }, uLook: { value: new THREE.Vector3(0, 0, 1) }, uPupil: { value: pupil }, uGlint: { value: 0 }, uGrow: { value: 0 }, uRim: { value: 0.008 }, uWarm: { value: 0 } }, vertexShader: VS,
  fragmentShader: `varying float vR; varying vec3 vP; varying vec3 vN; varying vec3 vW; uniform vec3 uWhite; uniform vec3 uLook; uniform float uPupil; uniform float uGlint; uniform float uGrow; uniform float uWarm; uniform float uRim; ${LIGHT_F} ${THIN_F}
    void main() { thin(); vec3 p = normalize(vP), N = normalize(vN), L = normalize(uLook); float a = acos(clamp(dot(p, L), -1.0, 1.0)), f = fwidth(a) + 0.004;
      float v = min(dot(N, uKey) * 0.5 + 0.5, 1.0); vec3 c = uWhite * mix(vec3(0.82, 0.80, 0.90), vec3(1.0), band(0.34, v, 0.02));
      if (uStyle > 0.5) c = mix(bodyLit(uWhite, N, vW, 1.0), uWhite, 0.45); else c = warmed(c, c, groundTex(vW).r * 0.4 + uWarm * 0.6); float rr = vR + uGrow, rf = fwidth(rr) + 0.0004; float dark = smoothstep(uPupil - f, uPupil + f, a);
      if (uGlint > 0.02) { vec3 g = normalize(L + vec3(-0.42, 0.46, 0.0) * uPupil); float b = acos(clamp(dot(p, g), -1.0, 1.0)); dark = max(dark, smoothstep(uPupil * 0.30 * uGlint + f, uPupil * 0.30 * uGlint - f, b)); }
      c = mix(vec3(0.045, 0.035, 0.07), c, dark); if (uStyle > 1.5 && uStyle < 2.5) { float h = dot(N, normalize(normalize(cameraPosition - vW) + vec3(-0.30, 0.72, 0.0))); c = mix(c, vec3(1.0), 0.92 * smoothstep(0.9885, 0.9925, h)); } c = mix(edgeOf(c), c, smoothstep(uRim - rf, uRim + rf, rr)); gl_FragColor = vec4(c * mix(0.8, 1.0, uPower), 1.0); }`,
})
const lidMat = (c: THREE.Color, warm: { value: number }) => new THREE.ShaderMaterial({
  uniforms: { ...U, uC: { value: c }, uWarm: warm, uLid: { value: new THREE.Vector4() } }, vertexShader: LID_VS, side: THREE.DoubleSide,
  fragmentShader: `varying vec3 vN; varying vec3 vW; varying float vK; uniform vec3 uC; uniform float uWarm; ${LIGHT_F} ${THIN_F}
    void main() { thin(); vec3 N = normalize(vN); vec3 c; if (uStyle > 0.5) c = bodyLit(uC, N, vW, 1.0); else { c = cel(uC, dot(N, uKey) * 0.5 + 0.5); c = warmed(c, uC, groundTex(vW).r * 0.8 + uWarm); } gl_FragColor = vec4(mix(c, edgeOf(c), step(0.5, vK)) * mix(0.8, 1.0, uPower), 1.0); }`,
})
/** uBrow: height angle, tilt, arch, thickness; uSize: eye radii and half width of the brow in radians */
const browMat = (c: THREE.Color, r: number[], warm: { value: number }) => new THREE.ShaderMaterial({
  uniforms: { ...U, uC: { value: c }, uWarm: warm, uBrow: { value: new THREE.Vector4() }, uSize: { value: new THREE.Vector4(r[0], r[1], r[2], 1.02) } },
  vertexShader: `attribute float aInk; uniform vec4 uBrow; uniform vec4 uSize; varying vec3 vN; varying vec3 vW; varying float vK; ${PARS_V}
    vec3 line(float s) { float az = s * uSize.w, el = uBrow.x + uBrow.y * s + uBrow.z * (0.5 - s * s), e = min(el, 1.18), over = max(el - 1.18, 0.0); vec3 q = vec3(sin(az) * cos(e * 0.72), sin(e), cos(az) * cos(e * 0.80)) * uSize.xyz * 1.05; q.y += over * uSize.y * 0.40; q.z -= over * uSize.z * 0.25; return q; }
    void main() { float s = position.x, th = uBrow.w * (0.30 + 0.70 * pow(max(1.0 - s * s, 0.0), 0.42)); vec3 a = line(s), t = normalize(line(s + 0.04) - line(s - 0.04)), o = normalize(vec3(a.xy * 0.35, a.z)), u = normalize(cross(o, t)); o = cross(t, u);
      vec3 n = u * position.y + o * position.z, p = a + (u * position.y * 1.05 + o * position.z * 0.85) * th + t * s * th * 0.4 * step(0.99, abs(s)); vK = aInk; vN = normalize(mat3(modelMatrix) * n); vec4 w = modelMatrix * vec4(p, 1.0); vW = w.xyz; vec4 mv = viewMatrix * w;
      if (aInk > 0.5) { float d = max(-mv.z, 0.1); mv.xyz += normalize(mat3(viewMatrix) * vN + mat3(modelViewMatrix) * t * s * step(0.99, abs(s))) * inkPx(d) * d * uInk.z * 1.05 * uPenP.x; } gl_Position = projectionMatrix * mv; }`,
  fragmentShader: `varying vec3 vN; varying vec3 vW; varying float vK; uniform vec3 uC; uniform float uWarm; ${LIGHT_F} ${THIN_F}
    void main() { thin(); vec3 N = normalize(vN); vec3 c; if (uStyle > 0.5) c = bodyLit(uC, N, vW, 1.0); else { c = cel(uC, dot(N, uKey) * 0.5 + 0.5); c = warmed(c, uC, groundTex(vW).r * 0.8 + uWarm); } gl_FragColor = vec4(mix(c, vec3(0.043, 0.035, 0.063), step(0.5, vK)) * mix(0.8, 1.0, uPower), 1.0); }`,
})
/** outline of the ball itself: only where it stands clear of the head, so it never pokes through the skin */
const inkBall = new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: U as any,
  vertexShader: `attribute float aRim; varying float vR; uniform vec4 uInk, uPenP; void main() { vR = aRim; vec4 mv = modelViewMatrix * vec4(position, 1.0); float d = max(-mv.z, 0.1); mv.xyz += normalize(mat3(modelViewMatrix) * position) * mix(uInk.x, uInk.y, smoothstep(3.0, 48.0, d)) * d * uInk.z * 1.1 * uPenP.x * smoothstep(0.009, 0.016, aRim); gl_Position = projectionMatrix * mv; }`,
  fragmentShader: `varying float vR; ${THIN_F} void main() { thin(); if (vR < 0.010) discard; gl_FragColor = vec4(0.043, 0.035, 0.063, 1.0); }` })
const col = (s: string) => new THREE.Color().setStyle(s, THREE.NoColorSpace as any)

export class Eye {
  g = new THREE.Group(); mat: THREE.ShaderMaterial; open = 1; /** which side of the face, 0 if it's the only eye */ side: number; private up: THREE.Mesh; private lo: THREE.Mesh; private brow: THREE.Mesh; private w = { value: 0 }; private ball: THREE.Mesh; private rim: THREE.Mesh; private fine: THREE.BufferGeometry; private rough: THREE.BufferGeometry
  constructor(public d: EyeDef, solo = false) {
    const [x, y, z] = d.r; this.side = solo ? 0 : Math.sign(d.pos[0]) || 1
    this.g.position.fromArray(d.pos); this.g.rotation.set(-d.pitch * D, d.yaw * D, 0, 'YXZ')
    this.mat = eyeMat(col(d.white), d.pupil); const bg = ballGeo.clone(); bg.setAttribute('aRim', new THREE.Float32BufferAttribute(d.rim ? d.rim.map(v => v / 1000) : new Array(bg.getAttribute('position').count).fill(1), 1)); const b = new THREE.Mesh(bg, this.mat); b.scale.set(x, y, z)
    const e = Math.min(0.011, x * 0.12), k = new THREE.Mesh(bg, inkBall); k.scale.set(x, y, z)
    const lids = new THREE.Group(), c = col(d.lid); lids.scale.set(x + e * 0.55, y + e * 0.55, z + e * 0.55)
    this.up = new THREE.Mesh(lidGeo, lidMat(c, this.w)); this.lo = new THREE.Mesh(lidGeo, lidMat(c, this.w)); lids.add(this.up, this.lo)
    this.brow = new THREE.Mesh(browGeo, browMat(d.brow ? col(d.brow) : c.clone().multiply(d.rest > 0.2 ? new THREE.Color(0.56, 0.52, 0.62) : new THREE.Color(0.80, 0.76, 0.84)), d.r, this.w)); for (const m of [this.brow, this.up, this.lo]) m.frustumCulled = false; this.brow.name = 'brow'; this.g.add(b, k, lids, this.brow); this.ball = b; this.rim = k; this.fine = bg; this.rough = sparse(bg, ballFar); this.set(1, 0)
  }
  /** too far off to be looked in the eye */
  set far(on: boolean) { this.ball.geometry = on ? this.rough : this.fine; this.rim.visible = !on; this.up.geometry = this.lo.geometry = on ? lidFar : lidGeo; this.brow.geometry = on ? browFar : browGeo }
  /** open 0..1; low raises the lower lid (a smile or a squint) */
  set(open: number, low: number) { this.pose({ ...EYE(), open, low }) }
  pose(p: EyePose, blink = 0) {
    const o = this.open = THREE.MathUtils.clamp(p.open, 0, 1.15) * (1 - blink), l = Math.max(0, p.low), s = this.side, x = this.d.r[0]
    // edges of the two lids, in degrees above the middle of the eye
    const lo0 = -74.5 + 67.6 * Math.min(l, 1) + Math.max(0, l - 1) * 40, shut = Math.max(-46, lo0), lo = o < 0.5 ? THREE.MathUtils.lerp(shut, lo0, o / 0.5) : lo0, up = Math.max(lo - 1, o > 0.5 ? 90 * o - 12 : THREE.MathUtils.lerp(shut, 33, o / 0.5)), closing = Math.min(1, o * 1.6)
    // a pair of eyes frowns by tilting its lids towards each other; a single eye has to bend one
    const U1 = (this.up.material as THREE.ShaderMaterial).uniforms.uLid.value as THREE.Vector4, U2 = (this.lo.material as THREE.ShaderMaterial).uniforms.uLid.value as THREE.Vector4, roll = s ? p.knit * 24 * s : 0, bend = p.bow * 30 + (s ? 0 : p.knit * 34)
    U1.set(-up * D, roll * D * closing, bend * D * closing, 0); U2.set((180 - lo) * D, roll * 0.25 * D * closing, 0, 0); this.up.visible = up < 76 || Math.abs(roll) > 3 || bend > 4; this.lo.visible = lo > -73
    const w = 1 + p.wide * 0.16, h = 1 + p.tall * 0.24 + p.wide * 0.06; this.g.scale.set(w, h, 1 + p.wide * 0.12); const u = this.mat.uniforms; u.uGrow.value = Math.max(0, (w + h) / 2 - 1) * x; u.uPupil.value = this.d.pupil * Math.max(0.06, p.pupil); u.uGlint.value = p.glint
    const B = (this.brow.material as THREE.ShaderMaterial).uniforms.uBrow.value as THREE.Vector4; this.brow.visible = p.browOn > 0.30; if (this.brow.visible) { const near = Math.min(78, Math.max(up + 9, this.d.rest > 0.2 ? 72 : 40)); B.set((THREE.MathUtils.lerp(near, 74, 0.35) + p.brow * (s ? 34 : 22)) * D, (s ? p.knit * 27 * s : 0) * D, (p.arch * 22 - (s ? 0 : p.knit * 40)) * D, Math.min(0.021, x * 0.17) * Math.min(1, 0.45 + p.browOn * 0.6)) }
  }
  look(yaw: number, pitch: number) { const p = THREE.MathUtils.clamp(pitch, -0.75, 0.75), y = THREE.MathUtils.clamp(yaw, -0.95, 0.95); this.mat.uniforms.uLook.value.set(Math.sin(y) * Math.cos(p), Math.sin(p), Math.cos(y) * Math.cos(p)) }
  set warm(v: number) { this.mat.uniforms.uWarm.value = v; this.w.value = v }
}
