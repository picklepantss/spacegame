/** Which way round. The Parade and the lane that leaves it, as lines down the middle, joined at the corner: for anybody with a delivery. */
import * as THREE from 'three'

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), flat = (a: THREE.Vector3, b: THREE.Vector3) => Math.hypot(a.x - b.x, a.z - b.z)
export class Streets {
  private lines: THREE.Vector3[][]; /** where on the road the lane starts */ private corner: number
  constructor(road: number[][], lane: number[][] = []) { const L = (q: number[][]) => q.map(p => V(p[0], p[1], p[2])); this.lines = [L(road), L(lane)]; this.corner = lane.length ? this.near(this.lines[0], this.lines[1][0]) : 0 }
  private near(L: THREE.Vector3[], p: THREE.Vector3) { let b = 1e9, k = 0; L.forEach((q, i) => { const d = flat(q, p); if (d < b) { b = d; k = i } }); return k }
  /** which one is this on: 0 the Parade, 1 the lane */
  which(p: THREE.Vector3) { const [r, l] = this.lines; return l.length && flat(l[this.near(l, p)], p) < flat(r[this.near(r, p)], p) ? 1 : 0 }
  private part(k: number, a: number, b: number) { const L = this.lines[k]; return a <= b ? L.slice(a, b + 1) : L.slice(b, a + 1).reverse() }
  /** down the middle, from beside a to beside b */
  between(a: THREE.Vector3, b: THREE.Vector3) { const i = this.which(a), j = this.which(b), [L, M] = [this.lines[i], this.lines[j]]; if (i === j) return this.part(i, this.near(L, a), this.near(L, b)); const at = (k: number) => (k ? 0 : this.corner); return [...this.part(i, this.near(L, a), at(i)), ...this.part(j, at(j), this.near(M, b))] }
  /** a stretch of the lane, to one side of it */
  beside(from: number, to: number, off: number) { const L = this.lines[1], out: THREE.Vector3[] = []; for (let i = from; i <= Math.min(to, L.length - 1); i++) { const a = L[Math.max(0, i - 1)], b = L[Math.min(L.length - 1, i + 1)], l = flat(a, b) || 1; out.push(V(L[i].x - ((b.z - a.z) / l) * off, L[i].y, L[i].z + ((b.x - a.x) / l) * off)) } return out }
  get lane() { return this.lines[1] }
}
