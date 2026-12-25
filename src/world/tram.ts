/** The Number 3. It goes over the roofs in a glass tube because the houses were there first, and then all the way round the station and in again at the other end. */
import * as THREE from 'three'
import type { Ctx } from '../characters/npc'
import { clamp, damp, rnd } from '../core/math'
import { Line } from './gear'
import { voice } from './robots'

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z)
const SAYS = ['Number 3. All the way round.', 'Perigee. Change here for pizza.', 'This tram is on time. We\u2019re as surprised as you are.', 'Mind the gap. We\u2019ve asked it to mind you.', 'Next stop, Comet Lane. When there is one.', 'Please don\u2019t wave at the driver. He waves back. With both hands.', 'Would whoever left the goldfish please remain calm.']
/** how fast it goes over the houses, and once nobody lives underneath */
const TOWN = 5.4, OPEN = 27, OUT = 170
export class Tram {
  g = new THREE.Group(); sound = 0; onDing: (p: THREE.Vector3) => void = () => {}
  private line: Line; /** how far along the glass starts and stops, and the platform */ private a: number; private b: number; private stop: number; private s: number; private v = TOWN; private wait = 0; private called = false; private gone = 0; private tip = 0; private n = Math.floor(rnd(SAYS.length)); private who = voice('tram', 'Number 3', 250, () => this.g.position.clone().add(V(0, 0.9, 0)), 'triangle')
  constructor(body: THREE.Object3D, tube: number[][], halt: THREE.Vector3) {
    const p = tube.map(q => V(q[0], q[1] + 0.06, q[2])), n = p.length
    // the tube ends. The tram doesn't: it carries on into the dark, and somebody at the far end is pleased to see it
    const on = (from: THREE.Vector3, to: THREE.Vector3) => { const d = to.clone().sub(from).normalize(); return Array.from({ length: 17 }, (_, i) => { const k = (i + 1) * (OUT / 17); return to.clone().addScaledVector(d, k).add(V(0, k * k * 0.0016, -k * k * 0.0022)) }) }
    const start = on(p[1], p[0]).reverse(); this.line = new Line([...start, ...p, ...on(p[n - 2], p[n - 1])]); this.a = this.line.d[start.length]; this.b = this.line.d[start.length + n - 1]
    let best = 1e9; this.stop = this.a; for (let s = this.a; s < this.b; s += 0.25) { const q = this.line.at(s), d = Math.hypot(q.x - halt.x, q.z - halt.z); if (d < best) { best = d; this.stop = s } }
    this.s = this.stop + 6; this.g.add(body); body.position.set(0, 0, 0)
  }
  /** is there one at the platform? */
  get here() { return this.wait > 0 }
  update(c: Ctx) {
    const { dt } = c, L = this.line; this.sound = 0
    if (this.gone > 0) { this.gone -= dt; this.g.visible = false; if (this.gone > 0) return; this.s = 0; this.called = false; this.v = OPEN }
    const s = this.s, d = this.stop - s, out = Math.max(this.a - s, s - this.b)
    let want = out > 0 ? clamp(TOWN + out * 0.55, TOWN, OPEN) : TOWN
    if (!this.called && d > 0 && d < 9) want = Math.max(0.3, d * 0.75)
    if (!this.called && d < 0.12) { this.called = true; this.wait = 8; this.onDing(this.g.position); if (Math.hypot(c.player.x - this.g.position.x, c.player.z - this.g.position.z) < 17) c.bark(this.who.npc, SAYS[this.n++ % SAYS.length], 3.4) }
    if (this.wait > 0) { this.wait -= dt; want = 0; if (this.wait <= 0) this.onDing(this.g.position) }
    const was = this.v; this.v = damp(this.v, want, want < this.v ? 4 : 0.9, dt); if (want === 0 && this.v < 0.04) this.v = 0; this.s += this.v * dt
    if (this.s >= L.len) { this.gone = rnd(16, 34); return }
    const q = L.at(this.s, this.g.position), f = L.at(this.s + 1.1), b = L.at(this.s - 1.1), h = Math.hypot(f.x - b.x, f.z - b.z); this.tip = damp(this.tip, clamp((this.v - was) / Math.max(dt, 1e-3), -4, 4) * 0.012, 5, dt)
    this.g.rotation.set(Math.sin(c.t * 1.9) * 0.012 * Math.min(1, this.v), Math.atan2(-(f.z - b.z), f.x - b.x), Math.atan2(f.y - b.y, h) + this.tip, 'YZX'); q.y += Math.sin(c.t * 7) * 0.006 * Math.min(1, this.v)
    // a long way off it's only its lights
    const far = clamp(1 - (Math.max(this.a - this.s, this.s - this.b) - OUT * 0.72) / (OUT * 0.28), 0.02, 1); this.g.scale.setScalar(Math.max(this.s < this.a || this.s > this.b ? far : 1, 0.02)); this.g.visible = true; this.sound = out > 12 ? 0 : 0.12 + this.v * 0.05
  }
}
