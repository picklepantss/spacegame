/** How it goes, out here. The road holds on to you, whichever way up you both are; the rest is up to you. */
import * as THREE from 'three'
import { clamp, damp, smooth } from '../core/math'
import { frame, Track, V } from './track'

export interface Hands { steer: number; gas: number; brake: boolean; hop: boolean }
export interface Feel { /** metres a second, flat out */ top: number; go: number; turn: number; /** how hard they are to push about */ weight: number }
export interface Shape { front: number; back: number; r: number; wheels: { x: number; z: number; r: number }[] }
const G = 21, HOP = 3.6
/** how long you have to slide for, and what it's worth */
export const SPARKS: [number, number, number][] = [[0.75, 0.65, 0.6], [1.55, 1.15, 0.85], [2.5, 1.8, 1.1]]
export const level = (c: number) => (c > SPARKS[2][0] ? 3 : c > SPARKS[1][0] ? 2 : c > SPARKS[0][0] ? 1 : 0)

export class Racer {
  g = new THREE.Group(); body = new THREE.Group(); wheels: THREE.Object3D[] = []; F = frame()
  /** how far round, how far to the right, how high; and how it's pointing, next to the way the road goes. Left is more */ s = 0; x = 0; h = 0; yaw = 0; course = 0; u = 0; vy = 0; pos = V()
  /** metres driven, all told */ prog = 0; grounded = true; air = 0; steer = 0; slide = 0; charge = 0; boost = 0; kick = 0; trick = 0; ghost = 0; /** going round and round */ spin = 0; /** can't be hit */ safe = 0; /** on the phone */ phone = 0; bubble = 0; /** being carried along by something enormous */ burp = 0; /** down the hole, and how long till somebody fetches them */ gone = 0; biscuits = 0; draft = 0; /** the road is having a say in the steering */ help = 0.25; sticky = 0; /** how much of the steering it uses when it isn't sliding, how fast the wheel comes round, how quickly it straightens up on its own */ tame = 0.72; quick = 9; ease = 2.2; private held = false; private spun = 1; private tricked = false; private pitch = 0; private roll = 0; private hump = 0; private humpV = 0; private slew = 0; private lean = 0; private t = Math.random() * 9; private jolt = -9; private flipX = 0; squash = 0; tiny = 1
  onThud: (k: number) => void = () => {}; onLand: (v: number) => void = () => {}; onHop: () => void = () => {}; onBoost: (k: number) => void = () => {}; onTrick: () => void = () => {}; onFall: () => void = () => {}; onBack: () => void = () => {}
  constructor(public feel: Feel, public shape: Shape, public road: Track) { this.g.add(this.body) }
  place(s: number, x: number) { this.s = this.road.mod(s); this.x = x; this.prog = 0; this.h = this.yaw = this.course = this.u = this.vy = this.slide = this.charge = this.boost = this.air = this.steer = this.trick = this.spin = this.safe = this.phone = this.bubble = this.burp = this.gone = this.biscuits = this.draft = this.ghost = this.kick = this.sticky = 0; this.grounded = true; this.sync(0) }
  get speed() { return Math.abs(this.u) } get shake() { return this.hump } get busy() { return this.spin > 0 || this.gone > 0 }
  shove(secs: number, k = 1) { if (secs > this.boost) this.boost = secs; this.kick = Math.max(this.kick, k); this.onBoost(k) }
  /** something's got them. True if it did */
  hit(secs = 1.05) { if (this.safe > 0 || this.spin > 0 || this.burp > 0 || this.gone > 0) return false; if (this.bubble > 0) { this.bubble = 0; this.safe = 0.8; return false } this.spin = secs; this.safe = secs + 1.6; this.slide = this.charge = this.boost = 0; this.vy = 4.2; this.grounded = false; this.biscuits = Math.max(0, this.biscuits - 3); return true }
  /** ramps, the edges of things: how high the road is just here. Filled in by whoever built it */ floor: (s: number, x: number) => number = () => 0
  step(dt: number, h: Hands) {
    this.t += dt; for (const k of ['ghost', 'safe', 'phone', 'bubble', 'boost', 'burp', 'sticky'] as const) this[k] = Math.max(0, this[k] - dt); this.kick = damp(this.kick, 0, 3, dt); if (this.spin > 0) { this.spin = Math.max(0, this.spin - dt); h = { steer: 0, gas: 0, brake: false, hop: false } }
    if (this.gone > 0) { this.h += this.vy * dt; this.vy -= G * dt; this.gone -= dt; if (this.gone <= 0) { this.gone = 0; { const to = this.road.safe(this.s), on = to - this.road.mod(this.s); this.prog += Math.max(0, on); this.s = this.road.mod(to) } this.x = 0; this.h = 3.2; this.vy = 0; this.yaw = this.course = 0; this.u = 7; this.grounded = false; this.ghost = 1.6; this.safe = 1.6; this.onBack() } this.sync(dt); return }
    this.steer = damp(this.steer, clamp(h.steer, -1, 1), Math.abs(h.steer) < Math.abs(this.steer) ? this.quick * 1.6 : this.quick, dt)
    const press = h.hop && !this.held, let_ = !h.hop && this.held; this.held = h.hop
    if (press && this.grounded && !this.burp) { this.vy = HOP; this.grounded = false; this.air = 0; this.humpV += 1.3; this.onHop() } else if (press && !this.grounded && this.air > 0.12 && !this.tricked && this.h > 0.25) { this.tricked = true; this.trick = 0.001; this.spun = Math.abs(h.steer) > 0.3 ? -Math.sign(h.steer) : 1; this.onTrick() }
    if (let_ && this.slide) this.finish()
    const S = this.feel, fast = this.boost > 0 || this.burp > 0, slow = (this.phone > 0 ? 0.62 : 1) * (this.sticky > 0 && !fast ? 0.55 : 1), top = S.top * (1 + this.biscuits * 0.006) * (this.burp > 0 ? 1.62 : fast ? 1.36 : clamp(h.gas, 0, 1)) * slow, n = Math.max(1, Math.ceil(dt / 0.017)); for (let i = 0; i < n; i++) this.tick(dt / n, h, top, fast)
    if (this.trick > 0) { this.trick += dt / 0.52; if (this.trick >= 1) this.trick = 0 } this.springs(dt); this.sync(dt)
  }
  private finish() { const l = level(this.charge); this.slide = 0; this.charge = 0; if (l) this.shove(SPARKS[l - 1][1], SPARKS[l - 1][2]) }
  private tick(dt: number, h: Hands, top: number, fast: boolean) {
    const S = this.feel, C = this.road
    if (this.spin > 0) this.u = damp(this.u, S.top * 0.16, 2.6, dt)
    else if (this.grounded || fast) {
      if (h.brake && !fast) this.u = this.u > 0.1 ? Math.max(0, this.u - 20 * dt) : Math.max(-3.5, this.u - 7 * dt)
      else if (h.gas > 0.02 || fast) { if (this.u < 0) this.u = Math.min(0, this.u + 20 * dt); if (this.u < top) this.u += Math.min(top - this.u, (fast ? 34 : S.go * (1.2 - 0.85 * this.u / Math.max(top, 1))) * dt); else this.u = damp(this.u, top, 1.7, dt) } else this.u = damp(this.u, 0, 1.1, dt)
    }
    const v = Math.abs(this.u), bite = Math.min(1, v / 3.4) * (this.grounded ? 1 : 0.45), k = C.curve(this.s), ds0 = this.u * Math.cos(this.course) * dt
    if (!this.slide && h.hop && this.grounded && Math.abs(h.steer) > 0.25 && v > 5 && this.spin <= 0) { this.slide = Math.sign(h.steer); this.charge = 0 }
    let turn: number; if (this.slide) { const into = h.steer * this.slide; turn = -this.slide * S.turn * (0.82 + 0.62 * into); this.charge += dt * (0.75 + 0.5 * Math.max(0, into)) * (this.grounded ? 1 : 0.4); if (v < 4) { this.slide = 0; this.charge = 0 } } else turn = -this.steer * S.turn * this.tame
    this.yaw += turn * bite * dt + k * ds0 * (1 - this.help); if (!this.slide && Math.abs(h.steer) < 0.12) this.yaw = damp(this.yaw, 0, this.ease, dt); this.yaw = clamp(this.yaw, -1.15, 1.15); this.course = damp(this.course, this.yaw, this.slide ? 4.2 : this.grounded ? 10 : 1.2, dt)
    const ds = (this.u * Math.cos(this.course) * dt) / Math.max(0.35, 1 - this.x * k); this.x -= this.u * Math.sin(this.course) * dt; this.s = C.mod(this.s + ds); this.prog += ds
    // there's a rail. It's saved a lot of people a long walk
    const w = C.half(this.s) - 0.62; if (Math.abs(this.x) > w && this.h < 2.6) { const sg = Math.sign(this.x), into = -Math.sin(this.course) * sg * this.u; this.x = sg * w; if (into > 0) { const c = Math.asin(clamp(into / Math.max(v, 0.1), -1, 1)); this.yaw = this.course = sg * Math.min(0.10, c * 0.25); this.u *= 1 - clamp(into * 0.032, 0.002, 0.34); if (into > 3 && this.t - this.jolt > 0.3) { this.jolt = this.t; this.humpV += Math.min(2.6, into * 0.3); this.onThud(into); if (into > 7) { this.slide = 0; this.charge = 0 } } } } else if (Math.abs(this.x) > w + 0.9) this.x = Math.sign(this.x) * (w + 0.9)
    // up and down
    const hole = C.hole(this.s), y = hole ? -99 : this.floor(this.s, this.x)
    if (this.grounded) { if (y < this.h - 0.12 - v * dt * 0.4) { this.grounded = false; this.air = 0; this.vy = Math.max(0, this.rise) * 1.02 + (this.rise > 1 ? 1.4 : 0) } else { this.rise = damp(this.rise, clamp((y - this.h) / Math.max(dt, 1e-3), -9, 9), 16, dt); this.h = y } }
    else { this.air += dt; this.vy -= G * dt; this.h += this.vy * dt; if (this.h <= y && this.vy <= 0.5) { const hard = -this.vy; this.h = y; this.vy = 0; this.rise = 0; this.grounded = true; this.humpV -= Math.min(4, hard * 0.5); this.onLand(hard); if (this.tricked && this.trick === 0 && this.spin <= 0) this.shove(0.8, 0.8); this.tricked = false; this.trick = 0 } else if (hole && this.h < -1.4 && !this.gone) { this.gone = 0.8; this.slide = 0; this.onFall() } }
  } private rise = 0
  /** two of them, trying to be in the same place */
  meet(o: Racer) {
    if (this.ghost > 0 || o.ghost > 0 || this.gone || o.gone || Math.abs(this.h - o.h) > 1) return 0; const a = this.road.gap(this.s, o.s), b = o.x - this.x, R = this.shape.r + o.shape.r + 0.42, d = Math.hypot(a * 0.8, b); if (d >= R || d < 1e-4) return 0
    const na = (a * 0.8) / d, nb = b / d, A = this.feel.weight * (this.burp > 0 ? 9 : 1), B = o.feel.weight * (o.burp > 0 ? 9 : 1), w = B / (A + B), g = R - d, C = this.road; this.s = C.mod(this.s - na * g * w); this.prog -= na * g * w; o.s = C.mod(o.s + na * g * (1 - w)); o.prog += na * g * (1 - w); this.x -= nb * g * w; o.x += nb * g * (1 - w)
    const into = (this.u * Math.cos(this.course) - o.u * Math.cos(o.course)) * na + (-this.u * Math.sin(this.course) + o.u * Math.sin(o.course)) * nb; if (into <= 0) return 0; const j = into * 1.15; this.u -= j * w * na; o.u += j * (1 - w) * na; this.yaw += clamp((nb * j * w) / Math.max(4, this.u), -0.22, 0.22); o.yaw -= clamp((nb * j * (1 - w)) / Math.max(4, o.u), -0.22, 0.22); this.humpV += Math.min(1.6, into * 0.35); o.humpV += Math.min(1.6, into * 0.35); return into
  }
  // --- the look of it
  private springs(dt: number) {
    const v = this.speed / 14, up = this.grounded ? clamp(-Math.atan2(this.rise, Math.max(3, this.speed)), -0.45, 0.45) : clamp(-this.vy * 0.04, -0.35, 0.35); this.pitch = damp(this.pitch, up - this.kick * 0.13, this.grounded ? 14 : 6, dt); this.lean = damp(this.lean, (this.slide ? -this.slide * 0.09 : -this.steer * 0.07) * Math.min(1, v * 1.6), 9, dt); this.slew = damp(this.slew, this.slide ? -this.slide * 0.5 : 0, 8, dt); this.roll = damp(this.roll, 0, 8, dt)
    this.humpV += (-this.hump * 230 - this.humpV * 15) * Math.min(dt, 0.03); this.hump = clamp(this.hump + this.humpV * Math.min(dt, 0.03), -0.11, 0.15); if (this.grounded && v > 0.1) this.humpV += (Math.sin(this.t * 41) * 0.5 + Math.sin(this.t * 27.3)) * v * 2.4 * dt * (this.slide ? 1.6 : 1); this.flipX = damp(this.flipX, 0, 8, dt); this.squash = damp(this.squash, this.phone > 0 ? 0.0 : 0, 6, dt)
  }
  private X = V(); private Z = V(); private M = new THREE.Matrix4()
  sync(dt: number) {
    const f = this.road.frame(this.s, this.F), a = this.yaw + this.slew, c = Math.cos(a), s = Math.sin(a), Z = this.Z.copy(f.t).multiplyScalar(c).addScaledVector(f.r, -s), X = this.X.crossVectors(f.u, Z); this.M.makeBasis(X, f.u, Z); this.g.quaternion.setFromRotationMatrix(this.M); this.pos.copy(f.p).addScaledVector(f.r, this.x).addScaledVector(f.u, this.h); this.g.position.copy(this.pos)
    const e = this.trick > 0 ? smooth(0, 1, this.trick) : 0, k = this.spin > 0 ? this.spin : 0; this.body.position.y = this.hump + (e ? Math.sin(e * Math.PI) * 0.35 : 0); this.body.rotation.set(this.pitch, e * Math.PI * 2 * this.spun + k * k * 9, this.roll + this.lean + (this.slide ? Math.sin(this.t * 31) * 0.007 : 0)); this.g.visible = !this.hid && !(this.ghost > 0 && this.gone <= 0 && Math.sin(this.t * 40) > 0.55)
    this.wheels.forEach((w, i) => { const q = this.shape.wheels[i]; if (!q) return; w.rotation.order = 'YXZ'; w.rotation.x += (this.u / q.r) * dt; w.rotation.y = q.z > 0 ? -clamp(this.steer + this.slide * -0.9, -1, 1) * 0.42 : 0; w.position.y = q.r + (this.grounded ? 0 : -0.04) - this.hump * 0.4 })
  } hid = false
  /** a point beside it, in its own terms */ out(x: number, y: number, z: number, o = V()) { return this.g.localToWorld(o.set(x, y, z)) }
}
