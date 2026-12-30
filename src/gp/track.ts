/** A road that doesn't mind which way up it is. Everything on it is measured the way a tape measure would: how far round (s), how far to the right of the middle (x), and how high off the road (h). Loops are only loops to whoever's watching. */
import * as THREE from 'three'
import { clamp, lerp } from '../core/math'

export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z)
export interface Node { p: THREE.Vector3; u: THREE.Vector3; w: number }
/** how the road's drawn out: like somebody walking it with a stick of chalk, who can also walk up walls */
export class Pen {
  nodes: Node[] = []; p: THREE.Vector3; yaw: number; marks: [string, THREE.Vector3][] = []
  constructor(x: number, y: number, z: number, deg: number, public w = 5.6) { this.p = V(x, y, z); this.yaw = THREE.MathUtils.degToRad(deg); this.put() }
  private get f() { return V(Math.sin(this.yaw), 0, Math.cos(this.yaw)) } private get r() { return V(-Math.cos(this.yaw), 0, Math.sin(this.yaw)) }
  private put(u = V(0, 1, 0), p = this.p) { this.nodes.push({ p: p.clone(), u: u.clone().normalize(), w: this.w }); return this }
  /** remember this place */ mark(n: string) { this.marks.push([n, this.p.clone()]); return this }
  wide(w: number) { this.w = w; return this }
  /** so many metres on, and up */
  go(d: number, climb = 0) { const n = Math.max(1, Math.round(d / 11)), a = this.p.clone(), f = this.f; for (let i = 1; i <= n; i++) { const k = i / n; this.p.copy(a).addScaledVector(f, d * k); this.p.y = a.y + climb * (k * k * (3 - 2 * k)); this.put() } return this }
  /** round to the right (or, less, the left) */
  turn(deg: number, r: number, climb = 0) { const n = Math.max(2, Math.ceil(Math.abs(deg) / 24)), sg = Math.sign(deg), a = THREE.MathUtils.degToRad(Math.abs(deg)), c = this.p.clone().addScaledVector(this.r, r * sg), y0 = this.p.y, w0 = this.yaw; for (let i = 1; i <= n; i++) { const k = i / n; this.yaw = w0 - sg * a * k; this.p.copy(c).addScaledVector(this.r, -r * sg); this.p.y = y0 + climb * k; this.put() } return this }
  /** right over, and out beside where you went in */
  loop(r: number, side: number, on = 5) { const a = this.p.clone(), f = this.f, q = this.r, n = 12; for (let i = 1; i <= n; i++) { const k = i / n, t = k * Math.PI * 2, e = k * k * (3 - 2 * k); this.p.copy(a).addScaledVector(f, r * Math.sin(t) + on * k).addScaledVector(q, side * e); this.p.y = a.y + r * (1 - Math.cos(t)); this.put(V().addScaledVector(f, -Math.sin(t)).add(V(0, Math.cos(t), 0))) } return this }
  /** a corkscrew */
  roll(len: number, turns = 1, r = 4) { const a = this.p.clone(), f = this.f, q = this.r, n = Math.ceil(Math.abs(turns) * 10); for (let i = 1; i <= n; i++) { const k = i / n, t = k * Math.PI * 2 * turns, u = V(0, Math.cos(t), 0).addScaledVector(q, Math.sin(t)); this.p.copy(a).addScaledVector(f, len * k).addScaledVector(u, -r); this.p.y += r; this.put(u) } return this }
  /** all the way round the outside of something */
  round(r: number, side: number, deg = 360) { const a = this.p.clone(), f = this.f, q = this.r, n = Math.ceil(deg / 26); for (let i = 1; i <= n; i++) { const k = i / n, t = THREE.MathUtils.degToRad(deg) * k, e = k * k * (3 - 2 * k), u = V(0, Math.cos(t), 0).addScaledVector(f, Math.sin(t)); this.p.copy(a).addScaledVector(u, r).addScaledVector(q, side * e); this.p.y -= r; this.put(u) } return this }
  /** straight to somewhere */
  to(x: number, y: number, z: number) { this.yaw = Math.atan2(x - this.p.x, z - this.p.z); this.p.set(x, y, z); return this.put() }
}
/** two lengths and a climb left blank, for somebody who's better at sums to fill in, so it comes back to where it began */
export function shut(make: (a: number, b: number, c: number) => Pen): Pen {
  const end = (a: number, b: number, c: number) => { const P = make(a, b, c), p0 = P.nodes[0].p, f = P.nodes[1].p.clone().sub(p0).setY(0).normalize(); return P.p.clone().sub(p0).addScaledVector(f, 10) }, o = end(40, 40, 0), A = end(80, 40, 0).sub(o).divideScalar(40), B = end(40, 80, 0).sub(o).divideScalar(40), det = A.x * B.z - A.z * B.x, a = 40 + (-o.x * B.z + o.z * B.x) / det, b = 40 + (-A.x * o.z + A.z * o.x) / det; return make(a, b, -end(a, b, 0).y)
}
export interface Frame { p: THREE.Vector3; t: THREE.Vector3; r: THREE.Vector3; u: THREE.Vector3 }
export const frame = (): Frame => ({ p: V(), t: V(), r: V(), u: V() })
const STEP = 0.5

export class Track {
  n = 0; len = 0; step = STEP; P: THREE.Vector3[] = []; T: THREE.Vector3[] = []; R: THREE.Vector3[] = []; U: THREE.Vector3[] = []; /** how much it bends, one over metres. Plus: to the right */ K: number[] = []; W: number[] = []; /** where one bit stops and another, somewhere else entirely, starts */ seams: number[] = []
  /** bits that aren't there */ gaps: [number, number][] = []; marks: Record<string, number> = {}
  /** pens: one, and it's a circle; more, and each ends in a hole that comes out at the start of the next */
  constructor(pens: Pen[], public shut = pens.length === 1) {
    for (const pen of pens) {
      const N = pen.nodes, c = new THREE.CatmullRomCurve3(N.map(q => q.p), shut, 'centripetal'), m = shut ? N.length : N.length - 1, D = 24, pts: THREE.Vector3[] = [], ups: THREE.Vector3[] = [], ws: number[] = [], L = [0]
      for (let i = 0; i <= m * D; i++) { const f = i / D, a = Math.min(Math.floor(f), m - 1), k = f - a, A = N[a], B = N[(a + 1) % N.length]; pts.push(c.getPoint(Math.min(1, i / (m * D)))); ups.push(A.u.clone().lerp(B.u, k).normalize()); ws.push(lerp(A.w, B.w, k * k * (3 - 2 * k))); if (i) L.push(L[i - 1] + pts[i].distanceTo(pts[i - 1])) }
      const total = L[L.length - 1], n = Math.round(total / STEP), d = total / n; if (pens.length > 1) this.seams.push(this.P.length); let j = 0
      const base = this.P.length; for (let i = 0; i < n; i++) { const s = i * d; while (L[j + 1] < s) j++; const k = (s - L[j]) / Math.max(1e-6, L[j + 1] - L[j]); this.P.push(pts[j].clone().lerp(pts[j + 1], k)); this.U.push(ups[j].clone().lerp(ups[j + 1], k)); this.W.push(lerp(ws[j], ws[j + 1], k)) }
      const at = (i: number) => (shut ? ((i % n) + n) % n : clamp(i, 0, n - 1)) + base; for (let i = 0; i < n; i++) this.T.push(this.P[at(i + 1)].clone().sub(this.P[at(i - 1)]).normalize())
      const sm = (A: number[], k: number) => { for (let q = 0; q < k; q++) { const B = A.slice(); for (let i = 0; i < n; i++) A[i] = (B[Math.max(0, at(i - 1) - base)] + B[i] * 2 + B[at(i + 1) - base]) / 4 } return A }
      const raw: number[] = []; for (let i = 0; i < n; i++) { const t = this.T[base + i], r = t.clone().cross(this.U[base + i]).normalize(), dt = this.T[at(i + 2)].clone().sub(this.T[at(i - 2)]); raw.push(dt.dot(r) / (4 * STEP)) } sm(raw, 26)
      // it leans into the corners, the way anybody would
      for (let i = 0; i < n; i++) { const g = base + i, t = this.T[g], r = t.clone().cross(this.U[g]).normalize(), u = r.clone().cross(t).normalize(), b = clamp(raw[i] * 6.5, -0.5, 0.5); this.U[g] = u.clone().multiplyScalar(Math.cos(b)).addScaledVector(r, Math.sin(b)); this.R.push(t.clone().cross(this.U[g]).normalize()) }
      for (const [name, q] of pen.marks) { let b = 1e9; for (let i = 0; i < n; i++) { const d = this.P[base + i].distanceToSquared(q); if (d < b) { b = d; this.marks[name] = (base + i) * STEP } } }
      const k2: number[] = []; for (let i = 0; i < n; i++) { const dt = this.T[at(i + 2)].clone().sub(this.T[at(i - 2)]); k2.push(dt.dot(this.R[base + i]) / (4 * STEP)) } this.K.push(...sm(k2, 14))
    }
    this.n = this.P.length; this.len = this.n * STEP
  }
  mod(s: number) { return ((s % this.len) + this.len) % this.len }
  private ix(s: number) { const f = this.mod(s) / STEP, i = Math.min(this.n - 1, Math.floor(f)); let j = (i + 1) % this.n; if (!this.shut && this.seams.includes(j)) j = i; return [i, j, f - i] as const }
  /** which bit it's in, if it's in bits */ part(s: number) { if (this.shut) return 0; const i = this.mod(s) / STEP; let k = 0; this.seams.forEach((q, m) => { if (i >= q) k = m }); return k }
  /** where that is, and which way everything points. from: whoever's asking is over there, so don't look round the corner of a hole */
  frame(s: number, o: Frame, from?: number) {
    if (from !== undefined && !this.shut) { const a = this.part(from), m = this.mod(s); if (this.part(s) !== a) { const s0 = this.seams[a] * STEP, s1 = (this.seams[a + 1] ?? this.n) * STEP - STEP, f = this.mod(from), back = this.mod(from - s) < this.len / 2, e = back ? s0 : s1; void m; this.frame(e, o); o.p.addScaledVector(o.t, back ? -(this.mod(from - s) - (f - s0)) : this.mod(s - from) - (s1 - f)); return o } }
    const [i, j, k] = this.ix(s); o.p.lerpVectors(this.P[i], this.P[j], k); o.t.lerpVectors(this.T[i], this.T[j], k).normalize(); o.u.lerpVectors(this.U[i], this.U[j], k).normalize(); o.r.crossVectors(o.t, o.u).normalize(); o.u.crossVectors(o.r, o.t); return o
  }
  private F = frame()
  at(s: number, x = 0, h = 0, out = V(), from?: number) { const f = this.frame(s, this.F, from); return out.copy(f.p).addScaledVector(f.r, x).addScaledVector(f.u, h) }
  curve(s: number) { const [i, j, k] = this.ix(s); return lerp(this.K[i], this.K[j], k) }
  half(s: number) { const [i, j, k] = this.ix(s); return lerp(this.W[i], this.W[j], k) }
  hole(s: number) { const q = this.mod(s); return this.gaps.some(g => q > g[0] && q < g[1]) }
  /** the next place there's any road */ safe(s: number) { const q = this.mod(s), g = this.gaps.find(g => q > g[0] - 2 && q < g[1] + 1); return g ? s + (g[1] + 3 - q) : s }
  /** the shorter way round from a to b */ gap(a: number, b: number) { let d = this.mod(b - a); if (d > this.len / 2) d -= this.len; return d }
}
