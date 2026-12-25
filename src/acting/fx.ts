/** Drawn effects: a sweat drop, a puff of dust, a star, a few speed lines. One draw call, used sparingly. */
import * as THREE from 'three'
import { rnd } from '../core/math'
import { PARS_V, U } from '../render/shared'
import type { Biped } from '../characters/actor'

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z)
export type Shape = 'drop' | 'puff' | 'star' | 'line' | 'note' | 'crumb' | 'heart' | 'bang' | 'zed'
const SHAPES: Shape[] = ['drop', 'puff', 'star', 'line', 'note', 'crumb', 'heart', 'bang', 'zed']
interface Bit { on: boolean; p: THREE.Vector3; v: THREE.Vector3; g: number; drag: number; t: number; life: number; size: number; grow: number; rot: number; spin: number; shape: number; col: THREE.Color; to: THREE.Object3D | null; wait: number }
const hex = (c: string) => new THREE.Color().setStyle(c, THREE.NoColorSpace as any)

export class Fx {
  mesh: THREE.Mesh; private b: Bit[] = []; private i = 0; private A: THREE.InstancedBufferAttribute; private B: THREE.InstancedBufferAttribute; private C: THREE.InstancedBufferAttribute; private live = 0
  constructor(private n = 56) {
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); this.A = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); this.B = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); this.C = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3); g.setAttribute('iA', this.A); g.setAttribute('iB', this.B); g.setAttribute('iC', this.C); g.instanceCount = 0
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: U as any,
      vertexShader: `attribute vec4 iA; attribute vec4 iB; attribute vec3 iC; varying vec2 vQ; varying vec3 vC; varying float vS; varying float vK; varying float vL; ${PARS_V}
        void main() { vQ = position.xy * 1.25; vC = iC; vS = iB.y; vK = iB.z; vec4 mv = viewMatrix * vec4(iA.xyz, 1.0); float c = cos(iB.x), s = sin(iB.x); vec2 q = position.xy * iA.w * 1.25; float d = max(-mv.z, 0.1); vL = inkPx(d) * d * uInk.z * 1.7 / iA.w; if (iB.y > 2.5 && iB.y < 3.5) q.y *= 3.4; mv.xy += vec2(c * q.x - s * q.y, s * q.x + c * q.y); mv.z += 0.03; gl_Position = projectionMatrix * mv; }`,
      fragmentShader: `varying vec2 vQ; varying vec3 vC; varying float vS; varying float vK; varying float vL;
        float shape(vec2 p) {
          if (vS < 0.5) { p.y += 0.22; float r = length(p) - 0.62, t = max(abs(p.x) - 0.60 * (1.0 - smoothstep(0.10, 1.12, p.y)) , max(-p.y, p.y - 1.12)); return min(r, t); }
          if (vS < 1.5) { float a = atan(p.y, p.x); return length(p) - 0.78 - 0.10 * sin(a * 5.0 + vK * 2.0); }
          if (vS < 2.5) { float a = atan(p.x, p.y), k = 6.2832 / 5.0; a = mod(a + k * 0.5, k) - k * 0.5; vec2 q = length(p) * vec2(cos(a), abs(sin(a))); vec2 A = vec2(0.95, 0.0), Bq = vec2(0.40 * cos(k * 0.5), 0.40 * sin(k * 0.5)), e = Bq - A; return dot(q - A, normalize(vec2(e.y, -e.x))); }
          if (vS < 3.5) return abs(p.x) - 0.42 * (1.0 - p.y * p.y * 0.64);
          if (vS < 4.5) { float h = length((p - vec2(-0.25, -0.55)) * vec2(1.0, 1.35)) - 0.36, st = max(abs(p.x - 0.04) - 0.09, abs(p.y - 0.10) - 0.70), fl = max(abs(p.x - 0.28 - 0.0) - 0.30, abs(p.y - 0.68 + p.x * 0.5) - 0.14); return min(h, min(st, fl)); }
          if (vS < 5.5) return length(p * vec2(1.0, 1.3)) - 0.7;
          if (vS < 6.5) { p.y -= 0.12; p.x = abs(p.x); return p.y + p.x > 0.62 ? length(p - vec2(0.31, 0.31)) - 0.44 : max(abs(p.x) + abs(p.y + 0.10) - 0.86, -9.0) * 0.707; }
          if (vS > 7.5) { vec2 a = vec2(-0.44, -0.56), b = vec2(0.88, 1.12); float h = clamp(dot(p - a, b) / dot(b, b), 0.0, 1.0); return min(length(p - a - b * h) - 0.24, max(abs(p.x) - 0.74, abs(abs(p.y) - 0.62) - 0.24)); }
          return min(max(abs(p.x) - 0.20 - 0.10 * p.y, abs(p.y - 0.32) - 0.62), length(p - vec2(0.0, -0.75)) - 0.20); }
        void main() { float d = shape(vQ), f = fwidth(d) + 0.002, L = min(vL, vS > 7.5 ? 0.17 : 0.30); float gone = vS > 0.5 && vS < 1.5 ? smoothstep(0.45, 1.0, vK) : 0.0; if (gone > 0.0) d = max(d, -(length(vQ - vec2(0.12, -0.10)) - 0.95 * gone));
          float a = smoothstep(f, -f, d - L * 0.5); if (a < 0.02) discard; vec3 c = mix(vC, vec3(0.043, 0.035, 0.063), smoothstep(-L * 0.5 - f, -L * 0.5 + f, d)); if (vS < 0.5) c = mix(c, vec3(1.0), smoothstep(0.02, -0.02, length((vQ - vec2(-0.20, -0.36)) * vec2(1.0, 0.7)) - 0.14)); if (vS > 2.5 && vS < 3.5) { c = vC; a *= 0.9; } gl_FragColor = vec4(c, a); }` })
    this.mesh = new THREE.Mesh(g, m); this.mesh.frustumCulled = false; this.mesh.renderOrder = 6; for (let i = 0; i < n; i++) this.b.push({ on: false, p: V(), v: V(), g: 0, drag: 0, t: 0, life: 1, size: 0.05, grow: 0, rot: 0, spin: 0, shape: 0, col: new THREE.Color(), to: null, wait: 0 })
  }
  add(shape: Shape, p: THREE.Vector3, o: { v?: THREE.Vector3; g?: number; drag?: number; life?: number; size?: number; grow?: number; rot?: number; spin?: number; col?: string; to?: THREE.Object3D; wait?: number } = {}) {
    const b = this.b[(this.i = (this.i + 1) % this.n)]; b.on = true; b.p.copy(p); b.v.copy(o.v ?? V()); b.g = o.g ?? 0; b.drag = o.drag ?? 0; b.t = 0; b.life = o.life ?? 0.6; b.size = o.size ?? 0.05; b.grow = o.grow ?? 0; b.rot = o.rot ?? 0; b.spin = o.spin ?? 0; b.shape = SHAPES.indexOf(shape); b.col.copy(hex(o.col ?? '#ffffff')); b.to = o.to ?? null; b.wait = o.wait ?? 0
  }
  update(dt: number) {
    let n = 0; const w = V(); for (const b of this.b) {
      if (!b.on) continue; if (b.wait > 0) { b.wait -= dt; continue } b.t += dt; if (b.t > b.life) { b.on = false; continue } b.v.y -= b.g * dt; b.v.multiplyScalar(Math.exp(-b.drag * dt)); b.p.addScaledVector(b.v, dt); b.rot += b.spin * dt; const k = b.t / b.life; w.copy(b.p); if (b.to) b.to.localToWorld(w)
      const pop = Math.min(1, k * 7) * (b.shape === 1 ? 1 : Math.min(1, (1 - k) * 6)); this.A.setXYZW(n, w.x, w.y, w.z, Math.max(0.0005, (b.size + b.grow * k) * pop)); this.B.setXYZW(n, b.rot, b.shape, k, 0); this.C.setXYZ(n, b.col.r, b.col.g, b.col.b); n++ }
    if (n || this.live) { this.A.needsUpdate = this.B.needsUpdate = this.C.needsUpdate = true } this.live = n; (this.mesh.geometry as THREE.InstancedBufferGeometry).instanceCount = n; this.mesh.visible = n > 0
  }
  clear() { for (const b of this.b) b.on = false }
  // ---------------------------------------------------------------- the usual suspects
  /** a bead that forms at the temple, thinks about it, and slides */
  sweat(a: Biped, side = 1, big = 1) { const m = a.act.mark('ear', side), h = a.bones.head, c = a.bones.chest, p = h.worldToLocal(c.localToWorld(m.clone())); p.y += 0.05; p.z += 0.05; this.add('drop', p, { to: h, life: 1.7, size: 0.036 * big * a.scaleBody, v: V(0, -0.012, 0), g: 0.075, col: '#8fd6f2' }) }
  /** drops flung off somebody who isn't staying */
  spray(a: Biped, n = 4) { const h = a.bonePos('head').add(V(0, 0.22, 0)); for (let i = 0; i < n; i++) { const q = (i / Math.max(1, n - 1) - 0.5) * 2.2; this.add('drop', h, { v: V(Math.sin(q) * 1.2, 1.4 + Math.cos(q) * 0.7, rnd(-0.3, 0.3)), g: 6, life: 0.55, size: 0.032, rot: -q * 0.9, col: '#8fd6f2' }) } }
  dust(p: THREE.Vector3, n = 4, size = 0.09, dir?: THREE.Vector3) { for (let i = 0; i < n; i++) { const q = (i / n) * Math.PI * 2 + rnd(0.6), v = V(Math.cos(q), 0.35, Math.sin(q)).multiplyScalar(rnd(0.5, 0.9)); if (dir) v.addScaledVector(dir, rnd(0.4, 1.1)); this.add('puff', p.clone().add(V(rnd(-0.05, 0.05), 0.05, rnd(-0.05, 0.05))), { v, drag: 4, life: rnd(0.4, 0.65), size: size * rnd(0.6, 1), grow: size * 0.8, rot: rnd(6), col: '#d9d2e6' }) } }
  star(p: THREE.Vector3, size = 0.13) { this.add('star', p, { life: 0.34, size, grow: size * 0.6, spin: 3, rot: rnd(1), col: '#ffd34d' }) }
  /** short strokes springing out round a head */
  shock(a: Biped, n = 7, col = '#fff4d2') { const h = a.bones.head, m = a.act.mark('top', 0), c = h.worldToLocal(a.bones.chest.localToWorld(m)); c.y *= 0.62; const r = Math.max(0.24, c.y * 1.15); for (let i = 0; i < n; i++) { const q = ((i + 0.5) / n - 0.5) * 2.6; this.add('line', c.clone().add(V(Math.sin(q) * r * 1.35, Math.cos(q) * r, 0)), { to: h, v: V(Math.sin(q) * 0.5, Math.cos(q) * 0.5, 0), drag: 5, life: 0.30, size: 0.018, rot: -q, col }) } }
  whoosh(a: Biped, n = 5) { const f = V(Math.sin(a.root.rotation.y), 0, Math.cos(a.root.rotation.y)), o = a.root.position; for (let i = 0; i < n; i++) this.add('line', o.clone().add(V(rnd(-0.2, 0.2), rnd(0.25, 1.4), rnd(-0.2, 0.2))).addScaledVector(f, -0.35), { v: f.clone().multiplyScalar(-1.5), drag: 3, life: 0.28, size: 0.020, rot: Math.PI / 2, wait: i * 0.03, col: '#efeaff' }) }
  steam(a: Biped) { for (const s of [1, -1]) { const p = a.bones.chest.localToWorld(a.act.mark('ear', s)); this.add('puff', p, { v: V(Math.cos(a.root.rotation.y) * s * 0.7, 0.35, -Math.sin(a.root.rotation.y) * s * 0.7), drag: 3, life: 0.7, size: 0.05, grow: 0.06, col: '#f4ecf5' }) } }
  notes(a: Biped, n = 2) { const p = a.bones.chest.localToWorld(a.act.mark('mouth', 1)); for (let i = 0; i < n; i++) this.add('note', p, { v: V(rnd(0.05, 0.25), rnd(0.25, 0.4), 0), drag: 0.5, life: 1.3, size: 0.055, spin: rnd(-0.6, 0.6), wait: i * 0.45, col: '#2a2140' }) }
  hearts(a: Biped, n = 1) { const p = a.bones.chest.localToWorld(a.act.mark('top', 1)); for (let i = 0; i < n; i++) this.add('heart', p.clone().add(V(rnd(-0.1, 0.1), 0.05, 0)), { v: V(rnd(-0.1, 0.1), 0.35, 0), drag: 0.6, life: 1.1, size: 0.05, wait: i * 0.3, col: '#ef5d7a' }) }
  bang(a: Biped) { const p = a.bones.chest.localToWorld(a.act.mark('top', 0)).add(V(0, 0.22, 0)); this.add('bang', p, { v: V(0, 0.5, 0), drag: 6, life: 0.7, size: 0.10, col: '#ffd34d' }) }
  /** asleep. big: how big it has to be drawn to be seen from here */
  snore(p: THREE.Vector3, big = 0.055) { this.add('zed', p, { v: V(rnd(0.02, 0.10), 0.20 + big, 0).multiplyScalar(0.6 + big * 2), drag: 0.25, life: 2.6, size: big * 0.7, grow: big * 0.6, rot: rnd(-0.25, 0.1), spin: rnd(-0.12, 0.2), col: '#fff4d2' }) }
  crumbs(p: THREE.Vector3, n = 4, col = '#e6b25a') { for (let i = 0; i < n; i++) this.add('crumb', p, { v: V(rnd(-0.6, 0.6), rnd(0.4, 1.1), rnd(-0.6, 0.6)), g: 6, life: 0.6, size: rnd(0.012, 0.022), spin: 5, col }) }
}
