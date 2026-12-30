/** A way round. A closed line down the middle of it, how much room there is either side, and what's been put out. */
import * as THREE from 'three'
import { clamp, lerp, wrap } from '../core/math'

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z)
export type Put = 'pad' | 'ramp' | 'fizz' | 'arrow' | 'sack' | 'cone'
/** s: how far round, 0..1; x: how far to the right of the middle, in metres */
export interface Thing { what: Put; s: number; x: number; yaw?: number }
export interface Plan { id: string; name: string; sub: string; laps: number; pts: number[][]; width: number; things: Thing[]; /** where the arch goes, if it isn't at the start */ grid?: number }
export class Course {
  pts: THREE.Vector3[] = []; len = 0; private step: number; /** how much it bends, one over metres. Plus: to the right */ bend: number[] = []; /** how far you can go to the left and to the right, before there's something there */ lo: number[] = []; hi: number[] = []
  constructor(public plan: Plan, y: (x: number, z: number) => number = () => 0, step = 0.5) {
    const c = new THREE.CatmullRomCurve3(plan.pts.map(p => V(p[0], p.length > 2 ? p[1] : 0, p[p.length - 1])), true, 'centripetal'); c.arcLengthDivisions = 1200; const L = c.getLength(), n = Math.round(L / step); this.pts = c.getSpacedPoints(n).slice(0, n); if (plan.pts[0].length < 3) for (const p of this.pts) p.y = y(p.x, p.z); this.len = L; this.step = L / n; this.bends(); this.lo = this.pts.map(() => -plan.width); this.hi = this.pts.map(() => plan.width)
  }
  private bends() { const n = this.pts.length; const yaw = (i: number) => { const a = this.pts[(i + n) % n], b = this.pts[(i + 1 + n) % n]; return Math.atan2(b.x - a.x, b.z - a.z) }; this.bend = this.pts.map((_, i) => { let s = 0; for (let k = -3; k <= 3; k++) s += wrap(yaw(i + k + 1) - yaw(i + k)); return -s / 7 / this.step }) }
  /** bits that aren't there */ gaps: [number, number][] = []
  hole(s: number) { const q = ((s % this.len) + this.len) % this.len; return this.gaps.some(g => q > g[0] && q < g[1]) }
  /** the next place there's any road */ safe(s: number) { const q = ((s % this.len) + this.len) % this.len, g = this.gaps.find(g => q > g[0] - 1.5 && q < g[1] + 1); return g ? g[1] + 1.5 : s }
  private ix(s: number) { const n = this.pts.length, f = (((s % this.len) + this.len) % this.len) / this.step, i = Math.floor(f) % n; return [i, (i + 1) % n, f - Math.floor(f)] as const }
  at(s: number, x = 0, out = V()) { const [i, j, k] = this.ix(s); out.lerpVectors(this.pts[i], this.pts[j], k); if (x) { const y = this.yaw(s); out.x -= Math.cos(y) * x; out.z += Math.sin(y) * x } return out }
  yaw(s: number) { const a = this.at(s - 0.6), b = this.at(s + 0.6); return Math.atan2(b.x - a.x, b.z - a.z) }
  curve(s: number) { const [i, j, k] = this.ix(s); return lerp(this.bend[i], this.bend[j], k) }
  width(s: number) { const [i, j, k] = this.ix(s); return Math.max(0.3, Math.min(lerp(this.hi[i], this.hi[j], k), -lerp(this.lo[i], this.lo[j], k))) }
  /** where to be, if you'd like to be x to the right */
  within(s: number, x: number) { const [i] = this.ix(s), a = this.lo[i] + 0.12, b = this.hi[i] - 0.12; return a > b ? (a + b) / 2 : clamp(x, a, b) }
  /** go round with a tape measure */
  measure(solid: (p: THREE.Vector3) => boolean, most = this.plan.width + 1.4) {
    const n = this.pts.length, q = V(), one = (i: number, sg: number) => { const s = i * this.step; for (let d = 0; d <= most; d += 0.15) if (solid(q.copy(this.at(s, sg * d)))) return d - 0.15; return most }, L = this.pts.map((_, i) => -one(i, -1)), H = this.pts.map((_, i) => one(i, 1)); this.tight = []; const ease = (a: number[], f: (...n: number[]) => number) => a.map((_, i) => f(...[-3, -2, -1, 0, 1, 2, 3].map(k => a[(i + k + n) % n]))); L.forEach((l, i) => { if (H[i] - l < 0.7) this.tight.push(i * this.step) }); this.lo = ease(L, Math.max); this.hi = ease(H, Math.min)
  } /** where it's too narrow for one, never mind two */ tight: number[] = []
  /** how far round this is, looking near where it was a moment ago; and how far off to the right */
  find(p: THREE.Vector3, hint: number | null, high = 0.5) {
    const n = this.pts.length; let b = 1e9, at = 0; const h = hint === null ? 0 : this.ix(hint)[0], r = hint === null ? n : Math.ceil(9 / this.step); for (let k = hint === null ? 0 : -r; k < r; k++) { const i = (((h + k) % n) + n) % n, q = this.pts[i], d = (q.x - p.x) ** 2 + (q.z - p.z) ** 2 + (q.y - p.y) ** 2 * high; if (d < b) { b = d; at = i } }
    const q = this.pts[at], w = this.pts[(at + 1) % n], dx = w.x - q.x, dz = w.z - q.z, l = Math.hypot(dx, dz) || 1, a = clamp(((p.x - q.x) * dx + (p.z - q.z) * dz) / l, -this.step, this.step), x = -((p.x - q.x) * dz - (p.z - q.z) * dx) / l; return { s: (at * this.step + a + this.len) % this.len, x, d: Math.sqrt(b) }
  }
}
/** round number six: up the lane, past the end of it, through the garden and under the washing */
export const HOUSES: Plan = { id: 'houses', name: 'Round the Houses', sub: 'Up the lane, through the washing', laps: 3, width: 1.5,
  pts: [[-42.5, -11.2], [-42.6, -14.2], [-43.5, -17], [-45.7, -19.0], [-48.3, -20.6], [-51.2, -21.3], [-54.2, -20.8], [-57.0, -19.8], [-59.5, -18.1], [-61.5, -16.0], [-62.9, -13.3], [-63.2, -10.4], [-63.1, -7.4], [-62.6, -4.4], [-62.1, -1.5], [-60.2, 0.8], [-58.0, 2.8], [-55.1, 3.5], [-52.1, 3.7], [-49.2, 4.2], [-46.2, 4.5], [-43.3, 3.7], [-42, 1.4], [-43.2, -1.2], [-43.3, -4.3], [-43.0, -7.2], [-42.6, -10.2]],
  things: [{ what: 'pad', s: 0.26, x: 0 }, { what: 'fizz', s: 0.17, x: -0.6 }, { what: 'ramp', s: 0.44, x: 0 }, { what: 'fizz', s: 0.56, x: 0.7 }, { what: 'pad', s: 0.66, x: 0 }, { what: 'fizz', s: 0.93, x: 0.4 }] }
/** up the street, round the back of everybody, across the meadow and home */
export const PARADE: Plan = { id: 'parade', name: 'The Parade', sub: 'Up the street, round the back, home for tea', laps: 3, width: 2.4,
  pts: [[-1.6, 2.9], [-1.7, -0.1], [-1.7, -3.1], [-2.0, -6.0], [-1.6, -8.9], [-0.6, -11.7], [0.4, -14.6], [1.0, -17.5], [1.7, -20.4], [2.6, -23.2], [4.1, -25.8], [6.1, -27.9], [8.6, -29.4], [11.4, -30.5], [14.2, -31.3], [17.1, -32.0], [20.0, -32.5], [23.0, -32.3], [25.7, -31.3], [28.0, -29.5], [30.4, -27.7], [32.6, -25.6], [33.3, -22.7], [33.5, -19.8], [33.9, -16.8], [33.8, -13.8], [33.7, -10.8], [33.7, -7.8], [33.4, -4.8], [32.9, -1.9], [32.2, 1.0], [31.3, 3.8], [29.9, 6.2], [27.6, 7.3], [25.6, 6.1], [24.4, 3.5], [24.2, 0.7], [23.7, -2.4], [22.2, -5.1], [19.4, -6.3], [18.2, -8.9], [18.0, -11.9], [16.8, -14.6], [14.8, -16.9], [13.5, -19.5], [12.6, -22.4], [11, -24.9], [8.2, -25.7], [5.7, -24.5], [4.0, -22.0], [2.5, -19.4], [1.4, -16.6], [0.7, -13.7], [0.5, -10.6], [0.6, -7.6], [0.6, -4.6], [0.6, -1.6], [0.7, 1.4], [0.8, 4.4], [1, 7.4], [1.4, 10.3], [1.8, 13.3], [1.6, 16.1], [-0.4, 17.6], [-2.0, 15.7], [-1.9, 12.9], [-1.3, 9.9], [-1.2, 6.9], [-1.5, 3.9]],
  things: [{ what: 'pad', s: 0.07, x: 0 }, { what: 'fizz', s: 0.12, x: 1.0 }, { what: 'ramp', s: 0.235, x: 0 }, { what: 'fizz', s: 0.33, x: 0 }, { what: 'pad', s: 0.385, x: 0 }, { what: 'ramp', s: 0.455, x: 0 }, { what: 'fizz', s: 0.53, x: -0.8 }, { what: 'pad', s: 0.645, x: 0 }, { what: 'fizz', s: 0.70, x: 0.8 }, { what: 'pad', s: 0.79, x: 0 }, { what: 'ramp', s: 0.855, x: 0 }, { what: 'fizz', s: 0.93, x: 0.6 }] }
