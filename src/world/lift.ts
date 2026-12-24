/** One glass lift, shared. It answers whoever called, in roughly the order that annoys the fewest people. */
import * as THREE from 'three'
import type { Solid } from './collide'
import type { Block } from './block'

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z)
export interface Rider { pos: THREE.Vector3; hoist?: (dy: number) => void }
export class Lift {
  c: THREE.Vector3; f: THREE.Vector3; y: number; v = 0; at = 0; private to = 0; state: 'open' | 'shut' | 'moving' = 'shut'; private t = 0; private want: number[] = []; riders = new Set<Rider>(); stops: number[]
  private floor: Solid; private inner: Solid; private gates: Solid[]; /** 1 for as long as it has somewhere to be */ busy = 0; onArrive = (_: number) => {}; onLeave = () => {}; private slots = new Map<number, Rider>()
  constructor(private T: Block) {
    this.stops = T.data.lift.stops; this.c = T.at('stop0'); this.f = T.facing('stop0'); this.y = this.stops[0]
    const g = T.col.solids.find(s => s.t === 'gate0')!, same = (y0: number, y1: number, t: string): Solid => ({ ...g, p: g.p!.map(q => [...q]), y0, y1, t }); this.gates = this.stops.map((_, k) => T.col.solids.find(s => s.t === 'gate' + k)!)
    this.inner = same(this.y, this.y + 2.6, 'low'); this.floor = { c: [this.c.x, this.c.z, 1.50], x: this.c.x, z: this.c.z, r: 1.50, y0: this.y - 0.3, y1: this.y, t: 'low' }; T.col.solids.push(this.inner, this.floor)
    // mind the gap: there is no gap
    const f = this.f, q = (a: number, b: number): [number, number] => [this.c.x + f.x * a + f.z * b, this.c.z + f.z * a - f.x * b]; for (const y of this.stops) { const s: Solid = { p: [q(1.2, -0.9), q(1.2, 0.9), q(2.5, 0.9), q(2.5, -0.9)], x: this.c.x + f.x * 1.85, z: this.c.z + f.z * 1.85, r: 1.12, y0: y - 0.2, y1: y, t: 'low' }; if (T.col.side(s, s.x, s.z, V()) > 0) s.p!.reverse(); T.col.solids.push(s) }
  }
  /** how open the doors are at the stop we're at */
  get open() { return this.state === 'moving' ? 0 : this.T.autos.get('lift' + this.at)!.open }
  get going() { return this.state === 'moving' ? Math.sign(this.stops[this.to] - this.y) : 0 }
  /** which stop a height belongs to */
  level(y: number) { let b = 0; this.stops.forEach((s, i) => { if (Math.abs(s - y) < Math.abs(this.stops[b] - y)) b = i }); return b }
  /** what it says over the door. Nobody has ever found out about the half */
  label() { const s = this.stops, y = this.y; if (this.state !== 'moving') return ['L', 'G', '8'][this.at]; if (y < s[1] - 1.4) return 'L'; if (y < s[1] + 2) return 'G'; if (y > s[2] - 1.1) return '8'; if (y > s[2] - 2.3 && this.v > 0) return '8\u00BD'; return String(Math.min(8, 2 + Math.floor(((y - s[1] - 2) / (s[2] - s[1] - 3)) * 6))) }
  call(k: number) { if (this.state !== 'moving' && this.at === k) { if (this.state === 'shut') this.t = 0; this.state = 'open'; this.t = Math.min(this.t, 0.6); return } if (!this.want.includes(k)) this.want.push(k) }
  wanted(k: number) { return this.want.includes(k) || (this.state === 'open' && this.at === k) }
  inside(p: THREE.Vector3) { const h = p.y - this.y; return Math.hypot(p.x - this.c.x, p.z - this.c.z) < 1.32 && h > -0.5 && h < 2.2 }
  /** stand here to wait, out of the way of people getting off */
  front(k: number, i = 0) { const s = V(this.f.z, 0, -this.f.x), [a, b] = [[2.75, 0.75], [3.25, -0.55], [3.55, 0.45], [2.9, 1.65]][i % 4]; return V(this.c.x, this.stops[k], this.c.z).addScaledVector(this.f, a).addScaledVector(s, b) }
  /** just outside the doors */
  sill(k: number) { return V(this.c.x, this.stops[k], this.c.z).addScaledVector(this.f, 2.35) }
  /** somewhere to stand inside, at the back, away from whoever is already there */
  slot(r: Rider, others: THREE.Vector3[]) { const s = V(this.f.z, 0, -this.f.x); let best = -1, bd = -1; [[-0.55, -0.62], [-0.55, 0.62], [-0.85, 0], [0.10, -0.85], [0.10, 0.85]].forEach(([a, b], i) => { if (this.slots.has(i) && this.slots.get(i) !== r) return; const p = this.place(i, s, a, b), d = Math.min(3, ...others.map(o => Math.hypot(o.x - p.x, o.z - p.z))); if (d > bd) { bd = d; best = i } }); if (best < 0 || bd < 0.4) return null; this.slots.set(best, r); const q = [[-0.55, -0.62], [-0.55, 0.62], [-0.85, 0], [0.10, -0.85], [0.10, 0.85]][best]; return this.place(best, s, q[0], q[1]) }
  private place(_i: number, s: THREE.Vector3, a: number, b: number) { return V(this.c.x, this.y, this.c.z).addScaledVector(this.f, a).addScaledVector(s, b) }
  leave(r: Rider) { this.riders.delete(r); for (const [k, v] of this.slots) if (v === r) this.slots.delete(k) }
  /** crossing: somebody is on the threshold. Returns how far everything in the cabin moved */
  update(dt: number, crossing: boolean): number {
    const A = this.T.autos, d = () => A.get('lift' + this.at)!; let dy = 0; this.t += dt
    if (this.state === 'open') { if (crossing) this.t = Math.min(this.t, 1.0); d().hold = 0.25; const next = this.want.some(k => k !== this.at); this.want = this.want.filter(k => k !== this.at); if (this.t > (next ? 2.4 : 7)) { this.state = 'shut'; this.t = 0 } }
    else if (this.state === 'shut') { if (crossing && d().open > 0.15) { this.state = 'open'; this.t = 0.6 } else if (this.want.length && d().open < 0.03) { this.to = this.want[0]; this.state = 'moving'; this.t = 0; this.v = 0; this.onLeave() } }
    else {
      const s = this.stops, dir = Math.sign(s[this.to] - this.y); for (const k of this.want) { const a = (s[k] - this.y) * dir, b = (s[this.to] - this.y) * dir; if (a > (this.v * this.v) / 2.6 + 0.4 && a < b) this.to = k }
      const left = Math.abs(s[this.to] - this.y), top = Math.min(4.6, Math.sqrt(2 * 1.5 * left) + 0.05); this.v = Math.min(top, this.v + 1.7 * dt); dy = dir * Math.min(left, this.v * dt); this.y += dy
      if (Math.abs(s[this.to] - this.y) < 0.004) { dy += s[this.to] - this.y; this.y = s[this.to]; this.at = this.to; this.v = 0; this.want = this.want.filter(k => k !== this.at); this.state = 'open'; this.t = 0; this.onArrive(this.at) }
    }
    this.busy = this.state === 'moving' ? 1 : 0; this.T.cabin.position.y = this.y; this.floor.y1 = this.y; this.floor.y0 = this.y - 0.3; this.inner.y0 = this.y; this.inner.y1 = this.y + 2.6; const free = this.open > 0.5; this.inner.off = free; this.gates.forEach((g, k) => { g.off = free && k === this.at })
    for (const r of this.riders) if (r.hoist) r.hoist(dy); else r.pos.y += dy; return dy
  }
}
