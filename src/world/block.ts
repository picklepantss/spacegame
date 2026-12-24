import * as THREE from 'three'
import { damp } from '../core/math'
import { U } from '../render/shared'
import { Town } from './town'

/** how late it is: 0 is early evening, 1 is the hour when only the lifts are awake */
export const LATE = { value: 0 }
const FLAT_V = /* glsl */`
  attribute vec4 color; varying vec2 vU; varying vec2 vH; flat out float vS; flat out float vK; varying vec3 vD; varying float vFar;
  void main() {
    vU = uv; vH = color.yz * 255.0 / vec2(50.0, 100.0); vS = color.x; vK = floor(color.w * 255.0 / 20.0 + 0.5); vec4 w = modelMatrix * vec4(position, 1.0); vec3 n = normalize(mat3(modelMatrix) * normal), t = normalize(cross(vec3(0.0, 1.0, 0.0), n)), d = w.xyz - cameraPosition;
    vD = vec3(dot(d, t), d.y, -dot(d, n)); vFar = length(d); gl_Position = projectionMatrix * viewMatrix * w;
  }`
/** A lit window is two triangles. The room behind it is worked out along the line of sight: walls, a lamp, a sofa, somebody home. */
const FLAT_F = /* glsl */`
  varying vec2 vU; varying vec2 vH; flat in float vS; flat in float vK; varying vec3 vD; varying float vFar; uniform float uTime, uLate, uPower;
  float h1(float n) { return fract(sin(vS * 311.7 + n * 78.23) * 43758.5453); }
  float rr(vec2 p, vec2 b, float r) { vec2 q = abs(p) - b + r; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r; }
  float el(vec2 p, vec2 r) { return (length(p / r) - 1.0) * min(r.x, r.y); }
  vec3 ink = vec3(0.055, 0.045, 0.080);
  void put(inout vec3 c, float d, vec3 k, float px) { c = mix(c, ink, 1.0 - smoothstep(px * 0.9, px * 1.9, d)); c = mix(c, k, 1.0 - smoothstep(-px * 0.5, px * 0.5, d)); }
  void main() {
    float r = min(0.55, min(vH.x, vH.y) * 0.52), d = rr(vU, vH, r); if (d > 0.0) discard; float px = max(vFar * 0.0011, 0.004);
    float a = h1(1.0), lit = step(uLate * 0.72 + 0.05, h1(2.0)), kind = h1(3.0);
    vec3 wall = a < 0.42 ? vec3(0.99, 0.80, 0.47) : a < 0.62 ? vec3(0.97, 0.70, 0.45) : a < 0.80 ? vec3(0.98, 0.86, 0.62) : a < 0.92 ? vec3(0.56, 0.80, 0.77) : vec3(0.90, 0.62, 0.68);
    vec3 far = wall * mix(0.80, 1.02, smoothstep(-vH.y, vH.y, vU.y)); vec3 c = far; float near = 1.0 - smoothstep(46.0, 70.0, vFar);
    if (near > 0.0 && lit > 0.5) {
      vec3 q = normalize(vD); float D = 2.6 + 1.6 * h1(4.0), W = vH.x + 0.45, top = vH.y + 0.42, bot = -vH.y - 0.55; vec3 o = vec3(vU, 0.0);
      float tx = ((q.x > 0.0 ? W : -W) - o.x) / (abs(q.x) < 1e-4 ? 1e-4 : q.x), ty = ((q.y > 0.0 ? top : bot) - o.y) / (abs(q.y) < 1e-4 ? 1e-4 : q.y), tz = D / max(q.z, 1e-3), t = min(tx, min(ty, tz)); vec3 p = o + q * t; vec3 k;
      if (t == tz) { k = wall; vec2 e = p.xy - vec2(W * (h1(5.0) - 0.5) * 1.1, 0.25); vec3 art = kind < 0.35 ? vec3(0.24, 0.50, 0.56) : kind < 0.7 ? vec3(0.86, 0.36, 0.26) : vec3(0.93, 0.90, 0.82); put(k, rr(e, vec2(0.42, 0.34), 0.12), art, px); }
      else if (t == tx) k = wall * 0.84; else if (q.y > 0.0) { k = wall * 0.92; put(k, el(p.xz - vec2(0.0, D * 0.48), vec2(min(0.95, W * 0.6), 0.55)), vec3(1.0, 0.97, 0.84), px); } else k = vec3(0.62, 0.42, 0.33);
      float edge = min(min(abs(tz - tx), abs(tz - ty)), abs(tx - ty)); if (edge < px * 2.2) k = mix(k, ink, 0.6);
      // furniture stands on one plane, whoever lives here on another
      vec2 f = (o + q * (D * 0.68 / max(q.z, 1e-3))).xy; vec3 so = h1(6.0) < 0.5 ? vec3(0.78, 0.33, 0.24) : h1(6.0) < 0.75 ? vec3(0.27, 0.48, 0.52) : vec3(0.90, 0.68, 0.28); float sx = W * (h1(7.0) - 0.5) * 0.9;
      if (abs(f.x) < W) { put(k, rr(f - vec2(sx, bot + 0.62), vec2(0.95, 0.46), 0.26), so, px); put(k, rr(f - vec2(sx, bot + 0.36), vec2(1.08, 0.24), 0.2), so * 0.86, px); }
      float side = h1(8.0) < 0.5 ? -1.0 : 1.0; vec2 g = (o + q * (D * 0.30 / max(q.z, 1e-3))).xy; g.x -= side * (vH.x - 0.32); vec3 leaf = h1(9.0) < 0.5 ? vec3(0.24, 0.47, 0.34) : vec3(0.20, 0.50, 0.50); float sw = sin(uTime * 0.7 + vS * 40.0) * 0.03;
      put(k, rr(g - vec2(0.0, bot + 0.55), vec2(0.20, 0.24), 0.06), vec3(0.88, 0.84, 0.76), px); put(k, min(min(el(g - vec2(-0.17 + sw, bot + 1.05), vec2(0.17, 0.32)), el(g - vec2(0.16 + sw, bot + 1.12), vec2(0.16, 0.36))), el(g - vec2(sw, bot + 1.30), vec2(0.15, 0.42))), leaf, px);
      float who = h1(10.0); if (who < 0.62) {
        float live = uTime * (0.10 + 0.12 * h1(11.0)) + vS * 60.0, x = sin(live) * (vH.x * 0.62), bob = abs(sin(uTime * 2.2 + vS * 30.0)) * 0.03 * smoothstep(0.2, 0.9, abs(cos(live))); vec2 m = (o + q * (D * 0.45 / max(q.z, 1e-3))).xy - vec2(x, bot + bob); float tall = 0.75 + 0.6 * h1(12.0);
        vec3 sk = who < 0.12 ? vec3(0.45, 0.72, 0.42) : who < 0.26 ? vec3(0.35, 0.58, 0.78) : who < 0.40 ? vec3(0.62, 0.44, 0.74) : who < 0.52 ? vec3(0.93, 0.66, 0.32) : vec3(0.86, 0.48, 0.50), cl = h1(13.0) < 0.5 ? vec3(0.92, 0.86, 0.72) : vec3(0.24, 0.40, 0.52);
        put(k, min(length(m - vec2(-0.13, tall + 0.62)) - 0.05, length(m - vec2(0.13, tall + 0.62)) - 0.05), sk, px); put(k, el(m - vec2(0.0, tall * 0.55), vec2(0.28, tall * 0.56)), cl, px); put(k, el(m - vec2(0.0, tall + 0.24), vec2(0.27, 0.27)), sk, px); vec2 ey = m - vec2(0.05 * sign(cos(live)), tall + 0.26); ey.x = abs(ey.x) - 0.09; if (vFar < 24.0) put(k, length(ey) - 0.03, vec3(0.97), px * 0.5);
      }
      c = mix(far, k, near);
    }
    if (kind > 0.80 && lit > 0.5) { float y = vH.y - vU.y, e = vH.y * (0.5 + 0.8 * h1(14.0)), s = fract(y / 0.22); if (y < e) c = mix(vec3(0.60, 0.58, 0.60), vec3(0.74, 0.72, 0.72), s) * mix(1.0, 0.72, step(vFar * 0.004, 0.2) * step(s, 0.12)); }
    vec3 dark = mix(vec3(0.115, 0.120, 0.180), vec3(0.165, 0.170, 0.245), smoothstep(-vH.y, vH.y, vU.y)); c = mix(dark, c * mix(0.62, 1.0, uPower), lit);
    float g = vU.x * 0.80 + vU.y * 0.42 + vH.x * 0.2, w = fwidth(g); c = mix(c, vec3(0.80, 0.90, 0.95), (smoothstep(-0.18 - w, -0.18 + w, g) - smoothstep(0.10 - w, 0.10 + w, g) + smoothstep(0.22 - w, 0.22 + w, g) - smoothstep(0.28 - w, 0.28 + w, g)) * mix(0.14, 0.07, lit));
    c = mix(c, vec3(0.155, 0.150, 0.235), 0.22 * smoothstep(30.0, 110.0, vFar));
    float fr = max(0.10, px * 2.4); c = mix(c, vec3(0.33, 0.34, 0.37), smoothstep(-fr - px * 0.5, -fr + px * 0.5, d)); c = mix(c, ink, max(1.0 - smoothstep(px, px * 2.0, abs(d + fr)), smoothstep(-px * 1.8, -px * 0.9, d)));
    gl_FragColor = vec4(c, 1.0);
  }`
const CLEAR = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uPower: U.uPower },
  vertexShader: `varying vec3 vN; varying vec3 vW; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vN = mat3(modelMatrix) * normal; gl_Position = projectionMatrix * viewMatrix * w; }`,
  fragmentShader: `varying vec3 vN; varying vec3 vW; void main() { vec3 n = normalize(vN), v = cameraPosition - vW; float d = length(v); v /= d; float f = 1.0 - abs(dot(n, v)), w = fwidth(f) * 1.5; float q = fract((vW.x + vW.z) * 0.115 + vW.y * 0.16), k = fwidth(q); float s = smoothstep(0.60 - k, 0.60 + k, q) * (1.0 - smoothstep(0.76 - k, 0.76 + k, q)) + smoothstep(0.80 - k, 0.80 + k, q) * (1.0 - smoothstep(0.83 - k, 0.83 + k, q));
    float a = 0.045 + 0.05 * s + 0.09 * smoothstep(0.62 - w, 0.62 + w, f) + 0.12 * smoothstep(0.86 - w, 0.86 + w, f); gl_FragColor = vec4(mix(vec3(0.62, 0.86, 0.90), vec3(0.95, 1.0, 1.0), s), a * smoothstep(0.15, 0.9, d)); }` })

/** cut a mesh into slices around a point, sharing its corners */
function wedges(m: THREE.Mesh, n: number, c: THREE.Vector3) {
  const g = m.geometry, P = g.getAttribute('position'), I = g.index!, out: number[][] = Array.from({ length: n }, () => []); m.updateWorldMatrix(true, false); const v = new THREE.Vector3(), w = new THREE.Vector3()
  for (let i = 0; i < I.count; i += 3) { v.set(0, 0, 0); for (let k = 0; k < 3; k++) v.add(w.fromBufferAttribute(P, I.getX(i + k))); v.divideScalar(3).applyMatrix4(m.matrixWorld).sub(c); out[Math.min(n - 1, Math.floor(((Math.atan2(v.z, v.x) + Math.PI) / (Math.PI * 2)) * n))].push(I.getX(i), I.getX(i + 1), I.getX(i + 2)) }
  out.forEach((q, i) => { if (!q.length) return; const h = new THREE.BufferGeometry(); for (const k in g.attributes) h.setAttribute(k, g.attributes[k]); h.setIndex(q); const b = new THREE.Box3(); for (const j of q) b.expandByPoint(w.fromBufferAttribute(P, j)); h.boundingSphere = b.getBoundingSphere(new THREE.Sphere()); h.boundingBox = b; if (i === out.findIndex(a => a.length)) m.geometry = h; else { const s = new THREE.Mesh(h, m.material); s.name = 'slice'; s.renderOrder = m.renderOrder; s.matrixAutoUpdate = false; s.matrixWorldNeedsUpdate = true; m.add(s) } })
}
/** A district stacked on top of itself. Rooms belong to zones; only the zones somebody could see are drawn. */
export class Block extends Town {
  protected soft = 1
  private zoneOf = new Map<string, THREE.Object3D[]>(); private shown = new Set<string>(); cabin!: THREE.Object3D; flats!: THREE.ShaderMaterial
  protected fit() {
    const Z = this.data.zones as Record<string, number>, owner = this.data.nodezone as Record<string, string>, name = new Map(Object.entries(Z).map(([k, v]) => [v, k]))
    const f = this.nodes.get('flats') as THREE.Mesh; f.children.slice().forEach(c => f.remove(c)); this.flats = new THREE.ShaderMaterial({ vertexShader: FLAT_V, fragmentShader: FLAT_F, uniforms: { uTime: U.uTime, uPower: U.uPower, uLate: LATE } }); f.material = this.flats; f.matrixAutoUpdate = false; f.updateMatrixWorld()
    for (const [k, o] of this.nodes) {
      const m = /^(room|zglass)_(\d+)$/.exec(k), z = m ? name.get(+m[2]) : owner[k]
      if (/^zglass_|_glass$/.test(k)) { const g = o as THREE.Mesh; g.material = CLEAR; g.renderOrder = 3; g.children.slice().forEach(c => g.remove(c)) }
      if (z) { if (!this.zoneOf.has(z)) this.zoneOf.set(z, []); this.zoneOf.get(z)!.push(o) }
      if (z === 'city' || z === 'sky') o.children.filter(c => c.name === 'hull').forEach(c => o.remove(c))
    }
    // the big pieces wrap right round you: cut them into slices, so the ones behind your back can be skipped
    for (const [z, n] of [['city', 12], ['neigh', 8], ['lobby', 8], ['court', 6], ['foren', 4]] as const) for (const o of [...(this.zoneOf.get(z) ?? [])]) if (/^room_/.test(o.name)) for (const m of [o as THREE.Mesh, ...(o.children.filter(c => c.name === 'hull') as THREE.Mesh[])]) wedges(m, n, z === 'court' ? new THREE.Vector3(0, 0, -23) : new THREE.Vector3())
    this.cabin = this.nodes.get('cabin')!; const gl = this.nodes.get('cabin_glass'); if (gl) { gl.position.set(0, 0, 0); gl.rotation.set(0, 0, 0); this.cabin.add(gl) }
    for (let i = 0; i < this.data.windows; i++) this.setPane(i, 0, 0.88); this.irises = [0.88, 0.88, 1, 0.66]; this.show(Object.keys(Z))
  }
  show(zones: Iterable<string>) { const s = new Set(zones); for (const [z, L] of this.zoneOf) if (this.shown.has(z) !== s.has(z)) for (const o of L) o.visible = s.has(z); if (!this.shown.size) for (const [z, L] of this.zoneOf) for (const o of L) o.visible = s.has(z); this.shown = s }
  get zones() { return this.shown }
}
export { damp }
