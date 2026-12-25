/**
 * Saturnino's, the big one. It's a lamp: it has hung over the road since before there was a road, and at some point somebody put tables in it.
 * The middle keeps still. The outside goes round, because nobody has ever found the switch. This is only the room, and the way up. Who's in it is their own affair.
 */
import * as THREE from 'three'
import { bytes, dress, loadGLB } from '../core/assets'
import { damp } from '../core/math'
import { Air, Tint } from '../render/air'
import { look, relit } from '../render/look'
import { U } from '../render/shared'
import { Above, Collide } from './collide'
import { halos, type Town } from './town'

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z)
const M = new THREE.Matrix4(), NONE = new THREE.Matrix4().makeScale(0, 0, 0)
/** somewhere to sit, on the part that goes round. p is from the middle of the floor */
export interface Chair { p: number[]; yaw: number; slot: number; k: number; fit?: string }
export interface Slot { a: number; kind: 'booth' | 'two' | 'long' | 'odd'; num: number }
/** whoever is on the moving part goes with it */
export interface Rider { position: THREE.Vector3; rotation: { y: number } }
/** a lap is just under nine minutes. Soup's hot when you sit down, and you've seen everybody's roof by pudding */
const RATE = 0.0121

export class Upstairs implements Above {
  g = new THREE.Group(); ring = new THREE.Group(); hall = new THREE.Group(); lid: THREE.Object3D | null = null; data!: any; ready = false; air: Air | null = null; nodes = new Map<string, THREE.Object3D>()
  /** the middle of the floor */ readonly c = V(); /** how far round it's gone */ a = 0; rate = RATE; private now = RATE; /** is he up here? */ in = false; private hallC!: Collide; private ringC!: Collide; riders = new Set<Rider>(); /** and anybody who has to be told */ onTurn: (d: number) => void = () => {}
  /** and how much there is to see by without them */ shade = 1; private glow = { value: 1 }; /** which lamps, how bright */ mood: Record<string, Tint> = {}; cabin: THREE.Object3D; private panes: number[] = []; private open: boolean | null = null; r = [7.8, 11.72]
  constructor(private T: Town) { this.cabin = T.nodes.get('satlift')!; this.g.name = 'upstairs'; this.panes = Array.from({ length: T.data.clear[1] - T.data.clear[0] }, (_, i) => T.data.clear[0] + i); for (const i of this.panes) { T.held.add(i); T.setPane(i, 1) } }
  async load() {
    const [d, s, air] = await Promise.all([bytes('saturnino.json').then(b => JSON.parse(new TextDecoder().decode(b))), loadGLB('saturnino.glb'), Air.load('saturnino').catch(() => null)]); this.data = d; this.c.fromArray(d.ring.c); this.r = d.ring.r; this.air = air
    const N = (this.nodes = dress(s, 'world', { ground: n => n.startsWith('ground'), hull: n => !n.startsWith('ground') && !/glass|windows|bubbles/.test(n) }))
    for (const [k, o] of N) { if (o.userData.yaw !== undefined) o.rotation.y = o.userData.yaw; if (/^(dome|windows)/.test(k)) { o.removeFromParent(); continue } if (/^(town|ground|bubbles|room)/.test(k)) { o.updateMatrixWorld(); o.matrixAutoUpdate = false; o.traverse(c => { c.matrixAutoUpdate = false }) } if (o.parent === s && k !== 'ring' && k !== 'room_1') this.hall.add(o) }
    const b = N.get('bubbles') as THREE.Mesh | undefined; if (b) { b.renderOrder = 2; b.material = this.T.clear } const r = N.get('ring')!; r.position.set(0, 0, 0); this.ring.position.copy(this.c); this.ring.add(r, halos(d.ring.glow, this.glow)); this.hall.add(halos(d.glow, this.glow)); this.lid = N.get('room_1') ?? null; if (this.lid) this.g.add(this.lid); this.g.add(this.hall, this.ring)
    this.hallC = new Collide(d.cols, d.rect, []); this.ringC = new Collide(d.ring.cols, [-13, -13, 26, 26], []); this.T.g.add(this.g); this.T.col.above = this; relit.add(() => this.light()); this.light(); this.air?.up(); this.spin(0); this.ready = true; return this
  }
  /** how the lamps are tonight */
  light(mood = this.mood) { this.mood = mood; const L = look.lamps as Record<string, Tint> | undefined, k = (n: string) => [0, 1, 2].map(i => (mood[n]?.[i] ?? 1) * (L?.[n]?.[i] ?? 1)) as Tint; this.air?.mix(Object.fromEntries(this.air.names.map(n => [n, k(n)]))) }
  /** little flames: where they are, and how much anybody would notice. The nearest four count */
  flames(at: THREE.Vector3[], k: number, t: number, eye: THREE.Vector3, /** the ones it's all about: these count as half as far away */ dear: THREE.Vector3[] = []) { if (!this.wicks) this.g.add((this.wicks = halos(Array.from({ length: 4 }, () => ({ p: [0, -99, 0], s: 1, k: '', c: '#ffb765' })), { value: 1 }))); const far = (p: THREE.Vector3) => p.distanceToSquared(eye) * (dear.includes(p) ? 0.25 : 1), L = k > 0.02 ? [...at].sort((a, b) => far(a) - far(b)) : []; for (let i = 0; i < 4; i++) { const p = L[i], s = U.uSpark.value[i], c = U.uSparkC.value[i]; if (!p) { s.set(0, -99, 0, 1); c.set(0, 0, 0); this.wicks.setMatrixAt(i, NONE); continue } const f = k * (1 + Math.sin(t * 9 + i * 2) * 0.07 + Math.sin(t * 23 + i * 5) * 0.05); s.set(p.x, p.y, p.z, 2.9); c.set(1.0 * f, 0.60 * f, 0.26 * f); const w = 0.30 + 0.16 * f; this.wicks.setMatrixAt(i, M.makeScale(w, w, w).setPosition(p.x, p.y, p.z)) } this.wicks.instanceMatrix.needsUpdate = true; this.wicks.visible = L.length > 0 } private wicks: THREE.InstancedMesh | null = null
  at(n: string) { const a = this.data.anchors[n]; if (!a) throw new Error('nothing upstairs called ' + n); return V(...(a.p as [number, number, number])) }
  yaw(n: string): number { return this.data.anchors[n].yaw }
  get y() { return this.c.y }

  // ---------------------------------------------------------------- round and round
  /** from the turning floor's own point of view to everybody else's, and back again */
  out(p: THREE.Vector3, t = V()) { const s = Math.sin(this.a), c = Math.cos(this.a); return t.set(this.c.x + p.x * c + p.z * s, this.c.y + p.y, this.c.z - p.x * s + p.z * c) }
  back(p: THREE.Vector3, t = V()) { const s = Math.sin(this.a), c = Math.cos(this.a), x = p.x - this.c.x, z = p.z - this.c.z; return t.set(x * c - z * s, p.y - this.c.y, x * s + z * c) }
  /** is this bit of floor going anywhere? */
  moves(p: THREE.Vector3) { const r = Math.hypot(p.x - this.c.x, p.z - this.c.z); return r > this.r[0] && r < this.r[1] + 0.3 && p.y > this.c.y - 0.6 && p.y < this.c.y + 4 }
  private carry(o: Rider, d: number) { const s = Math.sin(d), c = Math.cos(d), p = o.position, x = p.x - this.c.x, z = p.z - this.c.z; p.x = this.c.x + x * c + z * s; p.z = this.c.z - x * s + z * c; o.rotation.y += d }
  /** go round by this much, everybody on it included */
  spin(d: number) { this.a += d; this.ring.rotation.y = this.a; this.ring.updateWorldMatrix(false, false); for (const o of this.riders) if (this.moves(o.position)) this.carry(o, d); if (d) this.onTurn(d); const h = this.c.y; U.uTurn.value.set(this.c.x, this.c.z, Math.cos(this.a), Math.sin(this.a)); U.uRing.value.set(this.r[0], this.r[1], h - 0.4, h + 3.0) }
  /** somewhere at a table, in the ring's own terms: this far out from the middle of it, and this far along */
  place(i: number, out = 0, along = 0, y = 0, t = V()) { const a = (this.data.ring.slots as Slot[])[i].a, c = Math.cos(a), s = Math.sin(a), r = 9.88 + out; return t.set(c * r - s * along, y, -s * r - c * along) }
  /** how high the ring's own floor is there, steps and all */
  podium(p: THREE.Vector3) { return Math.max(0, this.ringC.floor(V(p.x, 0, p.z), 0.25, 0.02)) }
  /** the slot at this place in the ring, wherever it's got to */
  slot(i: number, r = 9.88) { const a = (this.data.ring.slots as Slot[])[i].a; return this.out(V(Math.cos(a) * r, 0, -Math.sin(a) * r)) }
  /** a little of the ring's own way of turning, for something that's just got on */
  bearing(p: THREE.Vector3) { return Math.atan2(p.x - this.c.x, p.z - this.c.z) }

  // ---------------------------------------------------------------- what's solid
  holds(p: THREE.Vector3) { return this.ready && p.y > this.c.y - 1.1 && p.y < this.c.y + 11 && Math.hypot(p.x - this.c.x, p.z - this.c.z) < 13 }
  private q = V(); private q2 = V()
  resolve(p: THREE.Vector3, r: number, h: number, step: number) {
    let hit = this.hallC.resolve(p, r, h, step); const y = p.y; this.back(p, this.q); if (this.ringC.resolve(this.q, r, h, step)) { hit = true; this.out(this.q, p); p.y = y }
    const x = p.x - this.c.x, z = p.z - this.c.z, d = Math.hypot(x, z), R = this.r[1] - r; if (d > R) { p.x = this.c.x + (x / d) * R; p.z = this.c.z + (z / d) * R; hit = true } return hit
  }
  floor(p: THREE.Vector3, step: number, r: number) { return Math.max(this.c.y, this.hallC.floor(p, step, r), this.c.y + this.ringC.floor(this.back(p, this.q), step, r)) }
  ceiling(p: THREE.Vector3, h: number) { return Math.min(this.hallC.ceiling(p, h), this.c.y + this.ringC.ceiling(this.back(p, this.q), h)) }
  sweep(a: THREE.Vector3, b: THREE.Vector3, r: number, thin: boolean) { return Math.min(this.hallC.sweep(a, b, r, thin), this.ringC.sweep(this.back(a, this.q), this.back(b, this.q2), r, thin)) }
  dodge(p: THREE.Vector3, r: number) { this.hallC.dodge(p, r); const y = p.y; this.back(p, this.q); this.ringC.dodge(this.q, r); this.out(this.q, p); p.y = y }

  // ---------------------------------------------------------------- the way up
  /** how high the cabin is: 0 in the road, 1 at the top. It turns once and a quarter, because of how the thread goes */
  lift(k: number) { const c = this.cabin; c.position.y = 0.12 + (this.c.y - 0.105 - 0.12) * k; c.rotation.y = -Math.PI * 2.5 * k; return c }
  get floorOfLift() { return this.cabin.position.y + 0.115 }

  /** see: how far off anybody can make out who's having what, through the glass. 0: they can't */
  update(dt: number, eye: THREE.Vector3, see: number) {
    const T = this.T, sign = T.nodes.get('satsign'); if (sign) sign.rotation.y -= dt * 0.035; if (!this.ready) return
    this.now = damp(this.now, this.rate, 0.7, dt); this.spin(this.now * dt); U.uUpP.value.set(U.uPower.value, this.shade); this.glow.value = U.uPower.value * (0.15 + 0.85 * this.shade)
    const d = Math.hypot(eye.x - this.c.x, eye.z - this.c.z), clear = this.in || d < see; if (clear !== this.open) { this.open = clear; for (const i of this.panes) T.setPane(i, clear ? 0 : 1) } this.hall.visible = this.in; this.ring.visible = this.in || d < see + 4; if (this.lid) this.lid.visible = this.ring.visible
  }
  /** is there any point in anybody up here moving? */ get shown() { return this.ready && this.ring.visible }
}
