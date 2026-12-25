/** Early, who never is. Lives in the box on the roof of number one; the neck gets everywhere first. */
import * as THREE from 'three'
import { damp, rnd, smooth, Spring } from '../core/math'
import { Resident } from '../life/resident'
import type { Card, Ctx } from './npc'

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z)
export const EARLY: Card = { id: 'early', name: 'Early', colour: '#4fb9a6', voice: 315, wave: 'square', face: [0.10, 0.34] }
export class Early extends Resident {
  /** which side of the window he's on. 0 back in the room, 1 leaning out as far as physics allows */ out = 0; private o = new Spring(0, 9, 0.42); upstairs = false; private sill = V(); private back = V(); private face0 = 0
  /** something in his mouth */ private snack: THREE.Object3D | null = null; private spare: THREE.Object3D | null = null; private whip = [new Spring(0, 10, 0.20), new Spring(0, 11, 0.22), new Spring(0, 13, 0.2)]; private lastYaw = 0; private lastV = 0; private mouth = V(0, 0.1, 0.2); shod = true; /** arms full of nothing: hopping */ hop = false
  constructor() { super(EARLY, 0.27, 1.85, { size: 1.05, pad: 0.075, pace: 1.75, headH: 1.5, hello: 'bigwave' }); this.lookRange = 6; this.barks = [] }
  async load() {
    await super.load(); this.a.runAt = 3.0; const m = this.a.model.getObjectByName('mouth') as THREE.SkinnedMesh; m.geometry.computeBoundingBox(); const b = m.geometry.boundingBox!; this.mouth.set((b.min.x + b.max.x) / 2, (b.min.y + b.max.y) / 2, b.max.z).sub(this.a.rest.head); this.shoe(true); return this
  }
  /** the left one. It's always the left one */
  shoe(on: boolean, inHand?: THREE.Object3D) {
    this.shod = on; const B = this.a.bones, s = (k: string, v: number) => B[k]?.scale.setScalar(v); s('wearL', on ? 1 : 0.001); s('sockL', on ? 0.001 : 1); this.spare?.removeFromParent(); this.spare = null
    if (!on && inHand) { this.spare = inHand; inHand.visible = true; inHand.position.set(0, -0.12, 0.04); inHand.rotation.set(0.9, 0, 0.2); B.handR.add(inHand) }
  }
  bite(o: THREE.Object3D | null) { this.snack?.removeFromParent(); this.snack = o; if (o) { o.position.copy(this.mouth).add(V(0.01, -0.035, 0.035)); o.rotation.set(1.35, 0, 0.12); this.a.bones.head.add(o) } }
  get mouthful() { return !!this.snack }
  /** up in his room, by the window */
  perch(at: THREE.Vector3, back: THREE.Vector3, yaw: number) { this.sill.copy(at); this.back.copy(back); this.face0 = yaw }
  appear(out = 0) { this.upstairs = true; this.away = false; this.hold = true; this.solid.off = true; this.out = out; this.o.x = -0.6; this.o.v = 0; this.a.speed = 0; this.pos.copy(this.sill); this.yaw = this.face0 }
  vanish() { this.upstairs = false; this.out = 0 }
  /** whatever else his body's up to today */ also: ((c: Ctx) => void) | null = null
  live(c: Ctx) {
    super.live(c); if (!this.upstairs) this.also?.(c); const a = this.a; if (this.upstairs) {
      const k = this.o.step(this.out, c.dt), q = Math.max(0, k), f = V(Math.sin(this.face0), 0, Math.cos(this.face0)); this.pos.lerpVectors(this.back, this.sill, smooth(-1, 0.1, k)); this.pos.addScaledVector(f, 0.40 * q); this.pos.y = this.sill.y - 0.55 * Math.max(0, -k); this.yaw = this.face0; a.posture.lean = 46 * q; a.posture.chest = 20 * q; a.posture.neck = -6 * q; a.headPitch = -0.35 * q; a.speed = 0
      if (!this.perf!.b.act.busy.L && q > 0.3) { const sill = (g: number) => a.bones.chest.worldToLocal(this.sill.clone().addScaledVector(f, 0.42).add(V(Math.cos(this.face0) * g * 0.30, 0.52, -Math.sin(this.face0) * g * 0.30))); a.reach = { L: { p: sill(1), w: smooth(0.3, 0.8, q), pole: V(1, -0.2, -0.4) }, R: { p: sill(-1), w: smooth(0.3, 0.8, q), pole: V(-1, -0.2, -0.4) } } }
    }
  }
  /** everything above the collar is late as well */
  update(c: Ctx) {
    super.update(c); if (this.away) return; const B = this.a.bones, dt = c.dt, v = this.a.speed, yr = dt > 0 ? Math.max(-9, Math.min(9, (this.yaw - this.lastYaw + Math.PI * 3) % (Math.PI * 2) - Math.PI)) / dt : 0, ac = dt > 0 ? (v - this.lastV) / dt : 0; this.lastYaw = this.yaw; this.lastV = v
    const p = this.whip[0].step(Math.max(-0.5, Math.min(0.5, -ac * 0.05)), dt), y = this.whip[1].step(Math.max(-0.6, Math.min(0.6, -yr * 0.05)), dt), r = this.whip[2].step(Math.sin(this.a.phase * Math.PI * 2) * 0.10 * Math.min(1, v), dt), E = new THREE.Euler(p, y, r, 'YXZ'), Q = new THREE.Quaternion().setFromEuler(E); B.neck.quaternion.multiply(Q); B.head.quaternion.multiply(Q.setFromEuler(E.set(-p * 0.45, y * 0.3, -r * 0.6, 'YXZ')))
    for (const k of ['weartL', 'socktL']) if (B[k] && B.toeL) B[k].quaternion.copy(B.toeL.quaternion); if (this.snack) this.a.face.mouthful = 'press'; void damp; void rnd
  }
}
