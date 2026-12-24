import * as THREE from 'three'
import { ARM, Biped } from '../characters/actor'
import { CARDS } from '../characters/cast'
import { Ctx, Npc, Path } from '../characters/npc'
import { clamp, damp, dampAngle, wrap } from '../core/math'
import { casts } from '../render/shadow'
import type { Collide, Solid } from './collide'
import { Crew } from './crew'
import type { Town } from './town'

/** Lanes are offset from the street centreline: keep right, go round the island anticlockwise. */
export function circuit(road: number[][], s0: number, s1: number, off: number, ring: number, tail: number[][] = []) {
  const R = road.map(p => [p[0], p[2]]), out: number[][] = [], back: number[][] = []
  for (let i = s0; i <= s1; i++) { const a = R[Math.max(0, i - 1)], b = R[Math.min(R.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]), tx = (b[0] - a[0]) / l, tz = (b[1] - a[1]) / l; out.push([R[i][0] - tz * off, R[i][1] + tx * off]); back.push([R[i][0] + tz * off, R[i][1] - tx * off]) }
  const c = [210, 180, 145, 110, 70, 35, 0, -30].map(d => { const t = (d * Math.PI) / 180; return [Math.cos(t) * ring, 15 + Math.sin(t) * ring] }) // west side, round the south, up the east
  return [...back.reverse(), ...c, ...out, ...tail]
}
class Vehicle {
  pos = new THREE.Vector3(); yaw = 0; v = 0; s = 0; g = new THREE.Group(); solid: Solid; private roll = 0; honk = 0; blocked = 0
  constructor(public path: Path, public cruise: number, public half: [number, number], h: number) { this.solid = { p: [[0, 0], [1, 0], [1, 1], [0, 1]], x: 0, z: 0, r: Math.hypot(...half), y0: 0, y1: h, t: 'low' } }
  protected drive(c: Ctx, want: number, me: number) {
    const f = new THREE.Vector3(Math.sin(this.yaw), 0, Math.cos(this.yaw)); let lim = want; this.blocked = Math.max(0, this.blocked - c.dt)
    for (const m of c.movers) { if (Math.abs(m.p.y - this.pos.y) > 2) continue; for (const k of [0.2, 0.9, 1.9, 3.2]) { const q = this.path.at(this.s + this.half[1] + k), d = Math.hypot(m.p.x - q.x, m.p.z - q.z) - m.r - this.half[0] - 0.12; if (d < 0 && m.p.distanceTo(this.pos) > me) { const l = k < 1 ? 0 : (k - 0.8) * 0.9; if (l < lim) { lim = l; this.blocked = 0.4 } } } }
    this.v = damp(this.v, lim, lim < this.v ? 5 : 1.1, c.dt); if (lim === 0 && this.v < 0.05) this.v = 0; this.s = (this.s + this.v * c.dt) % this.path.len; this.path.at(this.s, this.pos); const a = this.path.at(this.s + 0.9 + this.half[1] * 0.5), b = this.path.at(this.s - 0.4 - this.half[1] * 0.5), y = Math.atan2(a.x - b.x, a.z - b.z), dy = wrap(y - this.yaw); this.yaw = dampAngle(this.yaw, y, 7, c.dt); this.roll = damp(this.roll, clamp(-dy * this.v * 0.9, -0.25, 0.25), 5, c.dt)
    this.pos.y = damp(this.pos.y, c.col.ground(this.pos.x, this.pos.z), 14, c.dt); this.g.position.copy(this.pos); this.g.rotation.set(0, this.yaw, this.roll, 'YXZ'); void f
    const [w, l] = this.half, cs = Math.cos(this.yaw), sn = Math.sin(this.yaw), P = this.solid.p!; [[-w, -l], [w, -l], [w, l], [-w, l]].forEach(([x, z], i) => { P[i][0] = this.pos.x + x * cs + z * sn; P[i][1] = this.pos.z - x * sn + z * cs }); this.solid.x = this.pos.x; this.solid.z = this.pos.z; this.solid.y0 = this.pos.y
    let ar = 0; for (let i = 0; i < 4; i++) { const q = P[(i + 1) % 4]; ar += P[i][0] * q[1] - q[0] * P[i][1] } if (ar < 0) P.reverse()
  }
}
/** The Saturday Club outing: has been round eleven times, may go round again. */
export class Shuttle extends Vehicle {
  private stopT = 0; private stopped = false; private away = 0; private resting = false; stopS = 0; private body: THREE.Object3D; gateS = [0, 0]; sound = 0; private lastV = 0; private tip = 0
  constructor(path: Path, body: THREE.Object3D, private town: Town, stop: THREE.Vector3, public crew: Crew) { super(path, 4.6, [1.08, 2.8], 2.6); this.body = body; this.g.add(body); body.add(crew.root); let bd = 1e9; for (let s = 0; s < path.len; s += 0.5) { const p = path.at(s), d = Math.hypot(p.x - stop.x, p.z - stop.z); if (d < bd) { bd = d; this.stopS = s + 1.2 } } casts(body); casts(crew.root, false) }
  update(c: Ctx) {
    // beyond the gate it waits out of sight, once per lap
    const out = this.pos.x > 40; if (!out) { this.resting = false; this.away = 0 } else if (!this.resting) { this.resting = true; this.away = 26 } if (this.away > 0) this.away -= c.dt; let want = this.cruise; const d = this.stopS - this.s; if (this.away > 0 && this.pos.x > 41) want = 0; if (!this.stopped && d > 0 && d < 7) want = Math.max(0.35, d * 0.8); if (!this.stopped && Math.abs(d) < 0.2) { this.stopped = true; this.stopT = 7 } if (this.stopT > 0) { this.stopT -= c.dt; want = 0 } if (Math.abs(d) > 12) this.stopped = false
    const corner = this.pos.z > 7 && this.pos.x < 6 ? 2.6 : 9; this.drive(c, Math.min(want, corner), 3.1); this.town.gate.want = this.pos.x > 21 && this.pos.x < 39.5 && (this.away <= 0 || this.pos.x < 39) ? 1 : 0; this.g.visible = this.pos.x < 37.5; this.solid.off = this.pos.x > 37.5
    const lurch = clamp((this.v - this.lastV) / Math.max(c.dt, 1e-3), -5, 5); this.lastV = this.v; this.tip = damp(this.tip, -lurch * 0.012, 5, c.dt); this.body.rotation.x = this.tip; this.body.position.y = 0.10 + Math.sin(c.t * 2.1) * 0.035 + Math.sin(c.t * 9) * 0.004 * (this.v > 0.2 ? 2 : 1); if (this.g.visible) { this.g.updateMatrixWorld(); this.crew.live(c, this.v, this.g.rotation.z) } this.sound = this.g.visible ? 0.4 + this.v * 0.14 : 0
  }
  get waiting() { return this.stopT > 0 }
}
/** Pip, sole officer of the scooter police. */
export class Scooter extends Vehicle {
  pip = new Npc(CARDS.pip, new Biped(), 0.42, 1.2); bell = false; private T = 0
  constructor(path: Path, body: THREE.Object3D) { super(path, 3.1, [0.34, 0.55], 1.2); body.scale.setScalar(0.64); this.g.add(body); casts(body); this.pip.barks = ['Beep beep!', 'Citizen! Mind the lane!', 'Nee-naw nee-naw!', 'You\u2019re doing a loiter!']; this.pip.barkRange = 9; this.pip.lookRange = 6 }
  async load() { await this.pip.load(); this.pip.a.root.scale.setScalar(1.02); this.pip.solid.off = true; return this }
  update(c: Ctx) {
    const p = this.pip, a = p.a; this.T += c.dt; this.drive(c, p.talking ? 0 : this.pos.z > 8 ? 2.2 : this.cruise, 1.3); const f = new THREE.Vector3(Math.sin(this.yaw), 0, Math.cos(this.yaw)); p.pos.copy(this.pos).addScaledVector(f, -0.05); p.pos.y += 0.185; p.yaw = this.yaw
    a.posture.lean = this.v * 2.2; a.posture.hip = -0.03 + Math.sin(this.T * 17) * 0.004 * Math.min(1, this.v); a.armL = ARM(); const hb = (x: number) => a.bones.chest.worldToLocal(this.g.localToWorld(new THREE.Vector3(x, 0.665, 0.17))); a.reach = { L: { p: hb(0.215), w: 1, pole: new THREE.Vector3(1, -0.6, -0.4) }, R: { p: p.talking && a.talking > 0 ? new THREE.Vector3(-0.17, 0.14 + Math.sin(c.t * 9) * 0.04, 0.12) : hb(-0.215), w: 1, pole: new THREE.Vector3(-1, -0.6, -0.4) } }
    a.mood = { open: 0.94, low: 0, mouth: this.blocked > 0 ? 'frown' : 'laugh' }; a.headYaw = Math.sin(c.t * 0.6) * 0.25; a.speed = 0; this.bell = false; if (this.blocked > 0.35 && this.honk <= 0) { this.honk = 3.2; this.bell = true } this.honk -= c.dt; p.update(c)
  }
}
export type { Collide }
