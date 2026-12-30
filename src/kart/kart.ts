/** Something with four wheels that used to be something else, and how it goes. The same for everybody: whoever's in it only has the wheel, the go, the stop and the hop. */
import * as THREE from 'three'
import { clamp, damp, dampAngle, smooth, wrap } from '../core/math'

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z)
export interface Stats { /** metres a second, flat out */ top: number; /** how quickly it gets there */ go: number; /** radians a second */ turn: number; /** how much it goes where it's pointed */ grip: number; /** can it slide, and be paid for it? */ slide: boolean; /** how hard it is to push about */ weight: number }
export interface Hands { steer: number; gas: number; brake: boolean; hop: boolean }
/** whatever's underneath, and whatever's in the way */
export interface Road {
  floor(p: THREE.Vector3, step: number): number
  /** push it out of anything solid. True if there was anything */ clear(p: THREE.Vector3, r: number, step: number): boolean
  /** how much it pulls. Less, further out */ pull?: number
  /** 1: road. Less: something you'd rather not drive on */ drag(p: THREE.Vector3): number
}
/** how long, how wide, where the wheels are */
export interface Shape { front: number; back: number; r: number; wheels: { x: number; z: number; r: number }[] }
export type Thud = (k: number, at: THREE.Vector3) => void
const G = 17, HOP = 3.3, STEP = 0.24

export class Kart {
  g = new THREE.Group(); /** everything that leans */ body = new THREE.Group(); wheels: THREE.Object3D[] = []
  pos = V(); yaw = 0; /** which way it's actually going */ course = 0; u = 0; vy = 0; air = 0; grounded = true; steer = 0
  /** which way it's sliding, if it is, and how much that's been worth so far */ slide = 0; charge = 0; boost = 0; private kick = 0; private spun = 0; private held = false; /** head over heels, on purpose */ trick = 0; private tricked = false; off = 1; /** nobody bumps into it, and it doesn't bump into anybody */ ghost = 0
  private pitch = 0; private roll = 0; private hump = 0; private humpV = 0; private yR = 0; private slew = 0; private lean = 0; private jolt = 0; private t = Math.random() * 9
  onThud: Thud = () => {}; onLand: (v: number) => void = () => {}; onHop: () => void = () => {}; onBoost: (k: number) => void = () => {}; onSlide: (on: boolean) => void = () => {}; onTrick: () => void = () => {}
  constructor(public stats: Stats, public shape: Shape, public road: Road) { this.g.add(this.body) }
  place(p: THREE.Vector3, yaw: number) { this.pos.copy(p); this.pos.y = this.road.floor(V(p.x, p.y + 0.4, p.z), 0.5); this.yaw = this.course = yaw; this.u = this.vy = this.slide = this.charge = this.boost = this.air = this.steer = 0; this.grounded = true; this.yR = this.pos.y; this.trick = 0; this.sync(0) }
  get speed() { return Math.abs(this.u) }
  /** the way it looks like it's going, slide and all */ get face() { return this.yaw + this.slew }
  ahead(d: number, out = V()) { return out.set(this.pos.x + Math.sin(this.yaw) * d, this.pos.y, this.pos.z + Math.cos(this.yaw) * d) }
  shove(secs: number, k = 1) { if (secs > this.boost) this.boost = secs; this.kick = Math.max(this.kick, k); this.onBoost(k) }
  /** how much it's rattling about: for whoever's sitting in it */ get shake() { return this.hump }
  step(dt: number, h: Hands) {
    const S = this.stats, n = Math.max(1, Math.ceil(dt / 0.02)); this.t += dt; this.ghost = Math.max(0, this.ghost - dt); this.steer = damp(this.steer, clamp(h.steer, -1, 1), 11, dt); this.boost = Math.max(0, this.boost - dt); this.kick = damp(this.kick, 0, 3, dt)
    const press = h.hop && !this.held, let_ = !h.hop && this.held; this.held = h.hop
    if (press && this.grounded) { this.vy = HOP; this.grounded = false; this.air = 0; this.humpV += 1.4; this.onHop() } else if (press && !this.grounded && this.air > 0.12 && !this.tricked && this.vy > -6 && this.off > 0.3) { this.tricked = true; this.trick = 0.001; this.spun = Math.abs(h.steer) > 0.3 ? -Math.sign(h.steer) : 1; this.onTrick() }
    if (let_ && this.slide) this.finish()
    this.off = this.grounded ? 0 : this.off
    const rough = this.road.drag(this.pos), fast = this.boost > 0, top = S.top * (fast ? 1.34 : rough) * (fast ? 1 : clamp(h.gas, 0, 1))
    for (let i = 0; i < n; i++) this.tick(dt / n, h, top, fast)
    if (this.trick > 0) { this.trick += dt / 0.55; if (this.trick >= 1) this.trick = 0 }
    this.springs(dt, h); this.sync(dt)
  }
  /** let go of a slide, and get what it's worth */
  private finish() { const c = this.charge; this.slide = 0; this.charge = 0; this.onSlide(false); if (c > 1.9) this.shove(1.35, 1); else if (c > 0.85) this.shove(0.7, 0.6) }
  private tick(dt: number, h: Hands, top: number, fast: boolean) {
    const S = this.stats, p = this.pos
    if (this.grounded) {
      if (h.brake && !fast) this.u = this.u > 0.1 ? Math.max(0, this.u - 15 * dt) : Math.max(-2.8, this.u - 6 * dt)
      else if (h.gas > 0.02 || fast) { if (this.u < 0) this.u = Math.min(0, this.u + 14 * dt); if (this.u < top) this.u += Math.min(top - this.u, (fast ? 26 : S.go * (1.15 - 0.75 * this.u / Math.max(top, 1))) * dt); else this.u = damp(this.u, top, fast ? 1 : 1.5, dt) }
      else this.u = damp(this.u, 0, 1.15, dt)
    }
    const v = Math.abs(this.u), bite = Math.min(1, v / 2.6) * (1 - 0.30 * Math.min(1, v / 13)) * (this.grounded ? 1 : 0.35)
    if (this.slide) {
      const into = h.steer * this.slide; this.yaw -= this.slide * S.turn * bite * (0.72 + 0.62 * into) * dt; this.course = dampAngle(this.course, this.yaw, 5.5, dt); this.charge += dt * (0.8 + 0.6 * Math.max(0, into)); if (v < 2.6) { this.slide = 0; this.charge = 0; this.onSlide(false) }
    } else { this.yaw -= this.steer * S.turn * bite * Math.sign(this.u || 1) * dt; this.course = dampAngle(this.course, this.yaw, this.grounded ? S.grip : 0.6, dt) }
    const ox = p.x, oz = p.z; p.x += Math.sin(this.course) * this.u * dt; p.z += Math.cos(this.course) * this.u * dt
    // the ends of it bump into things; the middle comes too
    const was = V(p.x, 0, p.z), s = Math.sin(this.yaw), c = Math.cos(this.yaw), f = this.shape.front, b = this.shape.back, r = this.shape.r, F = V(p.x + s * f, p.y, p.z + c * f), B = V(p.x - s * b, p.y, p.z - c * b), F0 = F.clone(), B0 = B.clone(), hf = this.road.clear(F, r, STEP), hb = this.road.clear(B, r, STEP)
    if (hf || hb) {
      const dx = (F.x - F0.x), dz = (F.z - F0.z), ex = (B.x - B0.x), ez = (B.z - B0.z), big = Math.hypot(dx, dz) > Math.hypot(ex, ez); p.x += big ? dx : ex; p.z += big ? dz : ez; if (!big) { /* both */ p.x += dx * 0.5; p.z += dz * 0.5 }
      const side = (dx * c - dz * s) / Math.max(0.4, f) - (ex * c - ez * s) / Math.max(0.4, b); this.yaw += clamp(side * 0.75, -0.12, 0.12); this.hit(p.x - was.x, p.z - was.z)
      if (Math.hypot(p.x - ox, p.z - oz) > 1.2) { p.x = ox; p.z = oz }
    }
    // up and down
    const y = this.road.floor(p, STEP + 0.06)
    if (this.grounded) { if (y < p.y - 0.10 - v * dt * 0.45) { this.grounded = false; this.air = 0; this.vy = Math.max(0, this.rise) } else { const want = (y - p.y) / Math.max(dt, 1e-3); this.rise = damp(this.rise, clamp(want, -8, 8), 14, dt); if (y > p.y + 0.05) this.humpV += Math.min(1.6, (y - p.y) * v * 1.2); p.y = y; /* the top of a ramp */ if (this.rise > 1.1 && this.crest(p, v)) { this.grounded = false; this.air = 0; this.vy = this.rise * 1.04; this.off = 1 } } }
    else { this.air += dt; this.vy -= (this.road.pull ?? G) * dt; p.y += this.vy * dt; if (p.y <= y && this.vy <= 0.5) { const hard = -this.vy; p.y = y; this.vy = 0; this.rise = 0; this.grounded = true; this.landed(hard, h) } }
  } private rise = 0
  /** about to run out of road, going up */
  private crest(p: THREE.Vector3, v: number) { const q = this.ahead(Math.max(0.35, v * 0.06)); return this.road.floor(q.setY(p.y), STEP) < p.y - 0.14 }
  private landed(v: number, h: Hands) {
    this.humpV -= Math.min(4.2, v * 0.55); this.onLand(v); if (this.tricked && this.trick === 0) this.shove(0.75, 0.7); this.tricked = false; this.trick = 0
    if (h.hop && Math.abs(h.steer) > 0.22 && this.u > 4 && this.stats.slide && this.air < 1.2) { this.slide = Math.sign(h.steer); this.charge = 0; this.onSlide(true) }
  }
  /** something was in the way. nx, nz: which way it pushed */
  private hit(nx: number, nz: number) {
    const l = Math.hypot(nx, nz); if (l < 1e-5) return; nx /= l; nz /= l; let vx = Math.sin(this.course) * this.u, vz = Math.cos(this.course) * this.u; const into = -(vx * nx + vz * nz); if (into <= 0.02) return
    const e = into > 3 ? 0.35 : 0.05; vx += nx * into * (1 + e); vz += nz * into * (1 + e); const keep = 1 - Math.min(0.30, into * 0.022); vx *= keep; vz *= keep; this.go(vx, vz); if (into > 2.4 && this.t - this.jolt > 0.25) { this.jolt = this.t; this.humpV += Math.min(2.6, into * 0.35); if (into > 4.5 && this.slide) { this.slide = 0; this.charge = 0; this.onSlide(false) } this.onThud(into, this.pos) }
  }
  /** from now on, going this way */
  private go(vx: number, vz: number) { const f = vx * Math.sin(this.yaw) + vz * Math.cos(this.yaw), l = Math.hypot(vx, vz); if (l < 0.05) { this.u = 0; return } if (f >= 0) { this.course = Math.atan2(vx, vz); this.u = l; this.yaw += wrap(this.course - this.yaw) * 0.12 } else { this.u = Math.max(-3.2, -l); this.course = Math.atan2(-vx, -vz) } }
  /** two of them, trying to be in the same place */
  meet(o: Kart) {
    if (this.ghost > 0 || o.ghost > 0 || Math.abs(this.pos.y - o.pos.y) > 0.9) return 0; const dx = o.pos.x - this.pos.x, dz = o.pos.z - this.pos.z, R = this.shape.r + o.shape.r + 0.28, d = Math.hypot(dx, dz); if (d >= R || d < 1e-4) return 0
    const nx = dx / d, nz = dz / d, a = this.stats.weight, b = o.stats.weight, w = b / (a + b), gap = R - d; this.pos.x -= nx * gap * w; this.pos.z -= nz * gap * w; o.pos.x += nx * gap * (1 - w); o.pos.z += nz * gap * (1 - w)
    const A = [Math.sin(this.course) * this.u, Math.cos(this.course) * this.u], B = [Math.sin(o.course) * o.u, Math.cos(o.course) * o.u], into = (A[0] - B[0]) * nx + (A[1] - B[1]) * nz; if (into <= 0) return 0; const j = into * 1.25
    this.go(A[0] - nx * j * w, A[1] - nz * j * w); o.go(B[0] + nx * j * (1 - w), B[1] + nz * j * (1 - w)); this.humpV += Math.min(1.8, into * 0.4); o.humpV += Math.min(1.8, into * 0.4); return into
  }
  // --- the look of it
  private springs(dt: number, h: Hands) {
    const p = this.pos, s = Math.sin(this.yaw), c = Math.cos(this.yaw), q = V(), at = (a: number, b: number) => this.road.floor(q.set(p.x + s * a + c * b, p.y, p.z + c * a - s * b), STEP + 0.12); let tp = 0, tr = 0
    if (this.grounded) { const cl = (y: number) => clamp(y, p.y - 0.5, p.y + 0.5), f = cl(at(0.6, 0)), b = cl(at(-0.6, 0)), l = cl(at(0, 0.42)), r = cl(at(0, -0.42)); tp = -Math.atan2(f - b, 1.2); tr = Math.atan2(l - r, 0.84) } else tp = clamp(-this.vy * 0.045, -0.30, 0.30)
    this.pitch = damp(this.pitch, tp - this.kick * 0.10, this.grounded ? 16 : 6, dt); this.roll = damp(this.roll, tr, 14, dt); const v = this.speed / 10; this.lean = damp(this.lean, (this.slide ? -this.slide * 0.075 : -this.steer * 0.060) * Math.min(1, v * 1.6), 9, dt); this.slew = damp(this.slew, this.slide ? -this.slide * 0.46 : 0, this.slide ? 8 : 7, dt)
    const k = 230, d = 15; this.humpV += (-this.hump * k - this.humpV * d) * Math.min(dt, 0.03); this.hump = clamp(this.hump + this.humpV * Math.min(dt, 0.03), -0.10, 0.14); if (this.grounded && v > 0.1) this.humpV += (Math.sin(this.t * 41) * 0.5 + Math.sin(this.t * 27.3)) * v * 0.55 * dt * 30 * 0.2 * (this.slide ? 1.5 : 1); void h
    this.yR = this.grounded ? damp(this.yR, p.y, 26, dt) : p.y
  }
  private sync(dt: number) {
    this.g.position.set(this.pos.x, this.yR, this.pos.z); this.g.rotation.set(0, this.face, 0); const e = this.trick > 0 ? smooth(0, 1, this.trick) : 0
    this.body.position.y = this.hump + (e ? Math.sin(e * Math.PI) * 0.35 : 0); this.body.rotation.set(this.pitch, e * Math.PI * 2 * this.spun, this.roll + this.lean + (this.slide ? Math.sin(this.t * 31) * 0.006 : 0))
    this.wheels.forEach((w, i) => { const q = this.shape.wheels[i]; if (!q) return; w.rotation.order = 'YXZ'; w.rotation.x += (this.u / q.r) * dt; w.rotation.y = q.z > 0 ? -clamp(this.steer + this.slide * -0.9, -1, 1) * 0.42 : 0; w.position.y = q.r + (this.grounded ? 0 : -0.035) - this.hump * 0.4 })
  }
}
