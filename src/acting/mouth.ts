/**
 * One mouth, every shape. A mouth is a handful of numbers, turned into a closed loop of points each frame and drawn by a small shader,
 * so any expression can melt into any other and every line keeps the same weight. Units: 1 is half the width of the mouth's patch of skin.
 */
import * as THREE from 'three'
import { U, THIN_F } from '../render/shared'

export interface MouthShape {
  /** half width */ w: number
  /** corners above the middle (+ smile, - frown) */ curve: number
  /** gap between the lips at the middle */ open: number
  /** how much of the gap is the top lip going up, 0..1 */ up: number
  /** 0 pointed corners, 1 a round O */ round: number
  /** one corner higher than the other: + the character's left */ skew: number
  /** upper and lower teeth showing */ teeth: number; lower: number
  /** jaws shut, all teeth on show, 0..1 */ grit: number
  tongue: number
  /** a trembling line */ wob: number
  /** little creases at the corners */ dimple: number
  /** slide the whole mouth */ x: number; y: number
}
const M = (o: Partial<MouthShape>): MouthShape => ({ w: 0.6, curve: 0, open: 0, up: 0.35, round: 0, skew: 0, teeth: 0, lower: 0, grit: 0, tongue: 0, wob: 0, dimple: 0, x: 0, y: 0, ...o })
export const SHAPES = {
  smile: M({ w: 0.70, curve: 0.30, dimple: 1 }), flat: M({ w: 0.48, curve: 0.03, skew: -0.02 }), ah: M({ w: 0.50, curve: 0.10, open: 0.60, up: 0.25, round: 0.8, teeth: 0.13, tongue: 0.22 }),
  laugh: M({ w: 0.76, curve: 0.20, open: 0.80, up: 0.10, round: 0.75, teeth: 0.20, tongue: 0.30 }), ee: M({ w: 0.66, curve: 0.08, open: 0.40, up: 0.3, round: 0.85, teeth: 0.20, tongue: 0.10 }), oh: M({ w: 0.27, open: 0.50, up: 0.5, round: 1, tongue: 0.14 }),
  frown: M({ w: 0.56, curve: -0.27 }), smirk: M({ w: 0.58, curve: 0.14, skew: 0.30, dimple: 0.6, x: 0.05 }), grin: M({ w: 0.74, curve: 0.20, open: 0.50, up: 0.15, round: 0.6, teeth: 0.6, grit: 1 }),
  mm: M({ w: 0.27, curve: -0.05 }), gasp: M({ w: 0.44, open: 0.98, up: 0.5, round: 1, teeth: 0.16, tongue: 0.24 }), wobble: M({ w: 0.58, wob: 1 }),
  press: M({ w: 0.34, curve: -0.06, wob: 0.18, dimple: 0.8 }), purse: M({ w: 0.15, open: 0.10, up: 0.5, round: 1 }), forced: M({ w: 0.78, curve: 0.26, open: 0.30, up: 0.3, round: 0.5, teeth: 0.5, grit: 1, dimple: 1 }), grimace: M({ w: 0.70, curve: -0.10, open: 0.38, up: 0.5, round: 0.75, teeth: 0.4, grit: 1 }),
  snarl: M({ w: 0.62, curve: -0.20, open: 0.46, up: 0.6, round: 0.65, teeth: 0.24, lower: 0.14, skew: 0.10 }), howl: M({ w: 0.62, curve: -0.12, open: 1.15, up: 0.45, round: 0.95, teeth: 0.17, tongue: 0.36 }), pout: M({ w: 0.30, curve: -0.22, y: 0.03 }), yawn: M({ w: 0.40, open: 1.02, up: 0.55, round: 1, tongue: 0.34 }), side: M({ w: 0.30, curve: 0.02, skew: 0.16, x: 0.24 }), drop: M({ w: 0.36, curve: -0.05, open: 0.34, up: 0.2, round: 0.95, tongue: 0.10 }),
} satisfies Record<string, MouthShape>
export type Mouth = keyof typeof SHAPES
export const MOUTHS = Object.keys(SHAPES) as Mouth[]
export const MOUTH_KEYS = Object.keys(SHAPES.smile) as (keyof MouthShape)[]
export const mixMouth = (a: MouthShape, b: MouthShape, k: number, out = {} as MouthShape) => { for (const q of MOUTH_KEYS) out[q] = a[q] + (b[q] - a[q]) * k; return out }

const N = 15 // points along each lip
export const LOOP = N * 2
/** the lips as a loop: top lip left to right, bottom lip back again */
export function trace(m: MouthShape, t: number, out: Float32Array) {
  const w = Math.max(m.w, 0.05), e = 1 - 0.5 * m.round, a = 2 + 2.4 * m.round * (1 - m.round) * 2
  for (let i = 0; i < N; i++) {
    // points bunch up at the corners, where the curve is
    const u = -Math.cos((i / (N - 1)) * Math.PI), mid = m.curve * (u * u - 0.42) + m.skew * 0.5 * u * Math.abs(u) + m.wob * 0.10 * Math.sin(u * 9.5 + t * 7) * (1 - u ** 4), f = Math.pow(Math.max(0, 1 - Math.pow(Math.abs(u), a)), e)
    const x = m.x + u * w, j = LOOP - 1 - i; out[i * 2] = x; out[i * 2 + 1] = m.y + mid + m.open * m.up * f; out[j * 2] = x; out[j * 2 + 1] = m.y + mid - m.open * (1 - m.up) * f
  }
}
/** aspect: height over width of the patch; scale: how much bigger the patch is than the mouth was designed for */
export function mouthMaterial(aspect: number, scale: number, shared: Record<string, THREE.IUniform>) {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, premultipliedAlpha: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    uniforms: { ...U, ...shared, uLoop: { value: new Float32Array(LOOP * 2) }, uTeeth: { value: new THREE.Vector4() }, uTongue: { value: new THREE.Vector4() }, uTick: { value: [0, 1, 2, 3, 4, 5].map(() => new THREE.Vector2()) }, uDim: { value: 0 }, uFit: { value: new THREE.Vector2(scale, scale * aspect) }, uLine: { value: 0.056 } },
    vertexShader: `varying vec2 vU; uniform vec2 uFit; ${FACE_V}
      #include <common>
      #include <skinning_pars_vertex>
      void main() { vU = (uv - 0.5) * 2.0 * uFit;
        #include <skinbase_vertex>
        vec3 transformed = moulded(position, normal); transformed += (transformed - position) * 0.14 + normal * 0.004;
        #include <skinning_vertex>
        vec4 mv = modelViewMatrix * vec4(transformed, 1.0); mv.xyz *= 1.0 - 0.012 / max(0.1, length(mv.xyz)); // a hair proud of the skin, so a raised cheek can't swallow it
        gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `varying vec2 vU; uniform vec2 uLoop[${LOOP}]; uniform vec4 uTeeth; uniform vec4 uTongue; uniform vec2 uTick[6]; uniform float uDim; uniform float uLine; uniform float uPower; ${THIN_F}
      float seg(vec2 p, vec2 a, vec2 b) { vec2 e = b - a, w = p - a; return length(w - e * clamp(dot(w, e) / max(dot(e, e), 1e-7), 0.0, 1.0)); }
      void main() { thin();
        vec2 p = vU, up = p + vec2(0.0, uTeeth.x), dn = p - vec2(0.0, uTeeth.y); float d = 9.0; bool in0 = false, in1 = false, in2 = false;
        for (int i = 0, j = ${LOOP - 1}; i < ${LOOP}; j = i, i++) { vec2 a = uLoop[i], b = uLoop[j]; d = min(d, seg(p, a, b)); float k = (b.x - a.x) / ((b.y - a.y) == 0.0 ? 1e-6 : (b.y - a.y));
          if ((a.y > p.y) != (b.y > p.y) && p.x < k * (p.y - a.y) + a.x) in0 = !in0; if ((a.y > up.y) != (b.y > up.y) && up.x < k * (up.y - a.y) + a.x) in1 = !in1; if ((a.y > dn.y) != (b.y > dn.y) && dn.x < k * (dn.y - a.y) + a.x) in2 = !in2; }
        float f = fwidth(p.x) + fwidth(p.y); f *= 0.5; float ink = smoothstep(uLine + f, uLine - f, d);
        if (uDim > 0.02) { float t = min(min(seg(p, uTick[0], uTick[1]), seg(p, uTick[1], uTick[2])), min(seg(p, uTick[3], uTick[4]), seg(p, uTick[4], uTick[5]))); ink = max(ink, smoothstep(uLine * 0.8 + f, uLine * 0.8 - f, t) * step(0.1, uDim)); }
        vec3 c = vec3(0.31, 0.086, 0.133); float hole = in0 ? 1.0 : 0.0;
        if (in0) {
          vec2 q = (p - uTongue.xy) / max(uTongue.zw, vec2(0.001)); float r = length(q); c = mix(c, vec3(0.886, 0.380, 0.424), smoothstep(1.0 + fwidth(r), 1.0 - fwidth(r), r) * step(0.01, uTongue.w));
          vec3 tooth = vec3(0.984, 0.957, 0.925); if (uTeeth.x > 0.01 && !in1) c = tooth; if (uTeeth.y > 0.01 && !in2) c = tooth;
          if (uTeeth.z > 0.01) { float g = abs(fract(p.x * 3.6 + 0.5) - 0.5) / 3.6, h = abs(p.y - uTeeth.w); float l = max(smoothstep(0.020 + f, 0.020 - f, g), smoothstep(0.020 + f, 0.020 - f, h)); c = mix(c, mix(tooth, vec3(0.30, 0.25, 0.30), l * 0.75), step(0.5, uTeeth.z)); }
        }
        float a = max(ink, hole); if (a < 0.004) discard; c = mix(c, vec3(0.043, 0.035, 0.063), ink); gl_FragColor = vec4(c * mix(0.8, 1.0, uPower) * a, a); }`,
  })
}
const deg = (x: number) => (x * Math.PI) / 180
export function setMouth(mat: THREE.ShaderMaterial, m: MouthShape, t: number) {
  const u = mat.uniforms, L = u.uLoop.value as Float32Array; trace(m, t, L)
  const mid = (N - 1) / 2, top = L[mid * 2 + 1], bot = L[(LOOP - 1 - mid) * 2 + 1], gap = top - bot, wide = Math.min(1, gap / 0.25)
  u.uTeeth.value.set(m.grit > 0.5 ? 0 : m.teeth * wide, m.grit > 0.5 ? 0 : m.lower * wide, m.grit, (top + bot) / 2 + 0.01); u.uTongue.value.set(m.x + m.w * 0.08, bot, m.w * 0.62, m.tongue * wide)
  // creases sit across the corners, whichever way the mouth is pulled
  const T = u.uTick.value as THREE.Vector2[], k = m.dimple; u.uDim.value = k; if (k > 0.02) for (const [i, s] of [[0, -1], [3, 1]] as const) { const e = s < 0 ? 0 : N - 1, x = L[e * 2], y = L[e * 2 + 1], r = 0.13 * Math.min(1, k); for (let q = 0; q < 3; q++) { const a = deg(158 - 62 * q); T[i + q].set(x + s * (0.03 - Math.cos(a) * r * 0.9 - r * 0.35), y - 0.02 + Math.sin(a) * r * 0.9 - r * 0.25) } }
}
/** Soft pushes and pulls on the skin around the mouth, shared by the body, its outline and the mouth itself. */
export const FACE_V = /* glsl */`
  uniform vec4 uMouldC[4]; uniform vec4 uMouldV[4];
  vec3 moulded(vec3 p, vec3 n) { vec3 o = p; for (int i = 0; i < 4; i++) { vec4 c = uMouldC[i], v = uMouldV[i]; if (c.w > 0.0) { float k = smoothstep(c.w, 0.0, distance(p, c.xyz)); o += k * (v.xyz + n * v.w); } } return o; }
`
export const moulds = () => ({ uMouldC: { value: [0, 1, 2, 3].map(() => new THREE.Vector4(0, 0, 0, 0)) }, uMouldV: { value: [0, 1, 2, 3].map(() => new THREE.Vector4(0, 0, 0, 0)) } })
export type Moulds = ReturnType<typeof moulds>
