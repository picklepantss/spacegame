/** Putting a kart together, and putting somebody in it. */
import * as THREE from 'three'
import { clamp, damp } from '../core/math'
import { dress, loadGLB, track } from '../core/assets'
import { casts } from '../render/shadow'
import type { Biped } from '../characters/actor'
import { Kart, Road, Shape, Stats } from './kart'

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z)
let shed: Promise<Map<string, THREE.Object3D>> | null = null
export const parts = () => (shed ??= track(loadGLB('kart.glb')).then(g => dress(g, 'world')))
export const copy = (K: Map<string, THREE.Object3D>, n: string, k = 1) => { const o = K.get(n)!.clone(); o.position.set(0, 0, 0); o.rotation.set(0, 0, 0); if (k !== 1) o.scale.setScalar(k); casts(o); return o }

/** where somebody sits, and what they hold on to. grip: where the wheel is, in front of the seat, and how far apart their hands go on it */
export interface Seat { at: THREE.Vector3; /** how high their bottom is off whatever their feet are on */ h: number; feet: number; knee?: number; spread?: number; grip: { y: number; z: number; w: number; r?: number } | null; size?: number; stand?: boolean; low?: boolean }
export type Bits = Record<'moon' | 'armchair' | 'helm' | 'oomph', boolean>
/** what the bits are worth */
export const worth = (b: Bits): Stats => ({ top: 7.4 + (b.moon ? 1.7 : 0) + (b.helm ? 0.3 : 0) + (b.oomph ? 0.9 : 0), go: 5.2 + (b.moon ? 1.6 : 0) + (b.oomph ? 3 : 0), turn: 1.95 + (b.helm ? 0.5 : 0) + (b.moon ? 0.12 : 0), grip: b.moon ? 9 : 5.2, slide: true, weight: 1 + (b.armchair ? 0.5 : 0) })
const FRONT = 0.46, BACK = -0.44
/** Ham's, as far as it's got */
export class Mine extends Kart {
  bits: Bits = { moon: false, armchair: false, helm: false, oomph: false }; blades: THREE.Object3D | null = null; helm: THREE.Object3D | null = null; /** where Dolores goes */ pot = V(0, 0.46, -0.60); seat!: Seat; private spin = 0; paint: string | null = null
  constructor(private K: Map<string, THREE.Object3D>, road: Road) { super(worth({ moon: false, armchair: false, helm: false, oomph: false }), { front: 0.42, back: 0.40, r: 0.50, wheels: [] }, road) }
  fit(b: Bits) {
    this.bits = { ...b }; this.stats = worth(b); this.body.clear(); for (const w of this.wheels) w.removeFromParent(); const put = (n: string, x: number, y: number, z: number, k = 1) => { const o = copy(this.K, n, k); o.position.set(x, y, z); this.body.add(o); return o }
    put('crate', 0, 0, 0); put('flag', 0.30, 0.30, -0.60); if (b.armchair) put('armchair', 0, 0.23, -0.13); else put('bucket', 0, 0.23, -0.10)
    { const h = put(b.helm ? 'helm' : 'rope', 0, b.helm ? 0.66 : 0.52, b.helm ? 0.40 : 0.46); h.rotation.order = 'YXZ'; if (b.helm) h.rotation.x = 0.62; this.helm = h }
    this.blades = null; if (b.oomph) put('oomph', 0, 0.24, -0.60); else { put('fan', 0, 0.50, -0.60); this.blades = put('blades', 0, 0.695, -0.778) }
    const f = b.moon ? 0.225 : 0.165, r = b.moon ? 0.225 : 0.215; this.shape.wheels = [{ x: 0.47, z: FRONT, r: f }, { x: -0.47, z: FRONT, r: f }, { x: 0.47, z: BACK, r }, { x: -0.47, z: BACK, r }]
    this.wheels = this.shape.wheels.map((q, i) => { const o = copy(this.K, b.moon ? 'moon' : i > 1 ? 'pram2' : 'pram'); o.position.set(q.x, q.r, q.z); this.g.add(o); return o })
    this.seat = { at: V(0, 0, b.armchair ? -0.16 : -0.10), h: b.armchair ? 0.56 : 0.51, feet: 0.27, knee: 0.10, spread: 0.10, grip: b.helm ? { y: 0.70, z: 0.33, w: 0.145, r: 0.15 } : { y: 0.60, z: 0.36, w: 0.13 } }
  }
  /** things that go round */
  whirr(dt: number) { this.spin = damp(this.spin, 3 + this.speed * 5, 3, dt); if (this.blades) this.blades.rotation.z += this.spin * dt; if (this.helm && this.bits.helm) this.helm.rotation.z = -this.steer * 1.0; else if (this.helm) this.helm.rotation.y = -this.steer * 0.22 }
}

/** whatever it is they're sitting in, as far as sitting goes */
export type Ride = Pick<Kart, 'speed' | 'slide' | 'steer' | 'shake' | 'boost' | 'g' | 'body'>
/** somebody in a seat. Works for Ham and for anybody else with a bottom */
export class Rider {
  private lean = 0; private nod = 0; private up = 0; /** both arms in the air, for a bit */ cheer = 0; look = 0
  constructor(public a: Biped, public seat: Seat) {}
  /** before they're posed: where everything ought to be */
  pose(k: Ride, dt: number) {
    const a = this.a, s = this.seat, v = Math.min(1, k.speed / 9); this.cheer = Math.max(0, this.cheer - dt); this.up = damp(this.up, this.cheer > 0 ? 1 : 0, 10, dt); this.lean = damp(this.lean, (k.slide ? k.slide * 11 : k.steer * 7) * v, 7, dt); this.nod = damp(this.nod, k.shake * 60, 18, dt)
    a.speed = 0; a.grounded = true; a.turn = 0; a.sit = s.stand ? 0 : 1; a.seat = { h: s.h, z: 0, knee: s.knee ?? 0.06, spread: s.spread ?? 0.08, feet: s.feet, swing: 0 }; a.posture.side = this.lean; a.posture.lean = (k.boost > 0 ? -9 : 3 + v * 4) + this.nod * 0.6; a.posture.neck = -this.nod; a.posture.chest = 0; a.posture.hip = 0
    const g = s.grip; if (g) { const t = -k.steer * 0.9, y0 = g.y - s.h, u = this.up; for (const [q, m] of [['L', 1], ['R', -1]] as const) { const x = Math.cos(t) * m * g.w, y = Math.sin(t) * m * g.w * 0.8, H = V(x, y0 - 0.20 + y * 0.8, g.z - y * 0.5), W = V(m * 0.26, 0.42 + Math.sin(a.time * 14 + m) * 0.05, 0.10); a.reach[q] = { p: H.lerp(W, u), w: 1, pole: V(m, -0.8 + u * 0.4, -0.35) } } }
    this.look = clamp(-k.steer * 0.42 - k.slide * 0.25, -0.7, 0.7); return this.look
  }
  /** after: on the seat, whichever way up it is */
  sit(k: Ride) { const r = this.a.root, s = this.seat, b = k.body; k.g.updateMatrixWorld(true); r.position.copy(b.localToWorld(s.at.clone())); b.getWorldQuaternion(r.quaternion) }
}
