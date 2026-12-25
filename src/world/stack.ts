/**
 * Far too many boxes, one on top of another. The tower is a chain of flat things that would like to be above each other: push the bottom and the
 * top finds out later, stop and it carries on without you. Boxes that slide too far stay slid; boxes that slide further than that leave.
 */
import * as THREE from 'three'
import { clamp, damp, rnd } from '../core/math'
import { casts, CAST } from '../render/shadow'

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0)
export const TALL = 0.088
interface Box { p: THREE.Vector3; v: THREE.Vector3; /** how far it has slid off the one below */ slip: THREE.Vector3; up: THREE.Vector3; yaw: number; vy: number; lift: number; lv: number; kind: number }

export class Stack {
  g = new THREE.Group(); boxes: Box[] = []; private body: THREE.InstancedMesh[] = []; private base = V(); private wasB = V(); private bv = V(); private up = V(0, 1, 0); private yaw = 0; private fresh = true; /** how much it is swaying, for sound and for panic */ sway = 0; /** 0 glued, 1 ordinary, more: buttered */ loose = 1; onClack: (at: THREE.Vector3, hard: number) => void = () => {}; private clack = 0
  constructor(kinds: THREE.Object3D[], private max = 24) {
    for (const k of kinds) { const m = k as THREE.Mesh, h = m.children.find(c => c.name === 'hull') as THREE.Mesh | undefined; for (const s of [m, h]) { if (!s) continue; const q = new THREE.InstancedMesh(s.geometry, s.material, max); q.count = 0; q.frustumCulled = false; q.name = s.name; if (s === m) q.layers.enable(CAST); else q.renderOrder = 1; this.body.push(q); this.g.add(q) } }
  }
  get n() { return this.boxes.length }
  /** put this many on, tidily */
  fill(n: number) { this.boxes = []; for (let i = 0; i < Math.min(n, this.max); i++) this.boxes.push({ p: V(), v: V(), slip: V(rnd(-0.012, 0.012), 0, rnd(-0.012, 0.012)), up: UP.clone(), yaw: rnd(-0.13, 0.13), vy: 0, lift: 0, lv: 0, kind: i % 2 }); this.fresh = true }
  at(i: number) { return this.boxes[clamp(i, 0, this.n - 1)] }
  top(out = V()) { return this.n ? out.copy(this.at(this.n - 1).p).add(V(0, TALL, 0)) : out.copy(this.base) }
  /** where the middle of the weight is, compared with the bottom, flat */
  lean(out = V()) { out.set(0, 0, 0); for (const b of this.boxes) out.add(b.p); if (this.n) out.divideScalar(this.n).sub(this.base).setY(0); return out }
  /** shove it, more towards the top */
  push(d: THREE.Vector3, k = 1) { this.boxes.forEach((b, i) => b.v.addScaledVector(d, k * Math.pow((i + 1) / this.n, 1.4))) }
  /** hit it from below */
  bump(v: number) { this.boxes.forEach((b, i) => { b.lv += v * (0.3 + 0.7 * (i + 1) / this.n) }) }
  /** nudge one out of line */
  slide(i: number, by: THREE.Vector3) { this.at(i).slip.add(by) }
  /** take one out. Whatever was on top of it comes down with a bump */
  take(i: number): { p: THREE.Vector3; v: THREE.Vector3; yaw: number; up: THREE.Vector3; kind: number } { const [b] = this.boxes.splice(i, 1); for (let j = i; j < this.n; j++) this.boxes[j].lift += TALL; return { p: b.p.clone(), v: b.v.clone(), yaw: this.yaw + b.yaw, up: b.up.clone(), kind: b.kind } }
  add(kind = 0, from?: THREE.Vector3) { const t = this.top().sub(V(0, 0, 0)); this.boxes.push({ p: t.clone(), v: this.bv.clone(), slip: from ? from.clone().sub(t).setY(0).clampLength(0, 0.10) : V(), up: UP.clone(), yaw: rnd(-0.3, 0.3), vy: 0, lift: 0.05, lv: 0, kind }) }

  /** the bottom of the bottom box: where, which way up, which way round */
  update(dt: number, base: THREE.Vector3, up: THREE.Vector3, yaw: number) {
    if (dt <= 0) return; if (this.fresh || base.distanceTo(this.base) > 2) { this.fresh = false; this.base.copy(base); this.wasB.copy(base); this.bv.set(0, 0, 0); this.boxes.forEach((b, i) => { b.p.copy(base).add(V(0, i * TALL, 0)); b.v.set(0, 0, 0) }) }
    this.wasB.copy(this.base); this.base.copy(base); this.bv.copy(base).sub(this.wasB).divideScalar(dt); this.up.copy(up); this.yaw = yaw; const n = Math.max(1, Math.ceil(dt / 0.006)), h = dt / n, N = this.n, rest = V(), e = V(), B = V(), a = V(), pu = V(); let sway = 0
    for (let s = 1; s <= n; s++) {
      B.lerpVectors(this.wasB, this.base, s / n); let prev = B, pv = this.bv, pl = 0, plv = 0; pu.copy(this.up)
      for (let i = 0; i < N; i++) {
        const b = this.boxes[i], f = (i + 1) / N; rest.copy(prev).addScaledVector(pu, i ? TALL : 0).add(b.slip); e.subVectors(rest, b.p).setY(0); const k = 430 - 170 * f, c = 19 - 5 * f
        a.copy(e).multiplyScalar(k); a.x += (pv.x - b.v.x) * c; a.z += (pv.z - b.v.z) * c; b.v.x += a.x * h; b.v.z += a.z * h; b.p.x += b.v.x * h; b.p.z += b.v.z * h
        // --- cardboard on cardboard: past a point it slips, and stays slipped
        const ex = b.p.x - rest.x, ez = b.p.z - rest.z, l = Math.hypot(ex, ez), g = 0.062 / Math.max(0.05, this.loose); if (l > g) { const q = (l - g) / l; b.slip.x += ex * q * 0.35; b.slip.z += ez * q * 0.35; b.slip.clampLength(0, 0.115) }
        // --- and however bad it looks, it only ever looks bad: past a certain lean the whole thing would rather come back
        { const dx = b.p.x - B.x, dz = b.p.z - B.z, D = Math.hypot(dx, dz), lim = 0.052 * (i + 1); if (D > lim) { const q = ((D - lim) / D) * 520; b.v.x -= (dx * q + (b.v.x - pv.x) * 9) * h; b.v.z -= (dz * q + (b.v.z - pv.z) * 9) * h; const z = Math.exp(-6 * h); b.slip.x *= z; b.slip.z *= z } }
        // --- up and down: nothing holds them there but gravity
        b.lv -= 13 * h; b.lift += (b.lv - (i ? 0 : this.bv.y * 0.0)) * h; const floor = pl; if (b.lift < floor) { if (b.lv < -0.9) this.clack = Math.max(this.clack, -b.lv); b.lift = floor; b.lv = Math.max(b.lv, plv) } pl = b.lift; plv = Math.max(0, b.lv * 0.5)
        b.p.y = B.y + i * TALL + b.lift
        // --- each one tips the way the tower is bending there
        const T = i ? this.boxes[i - 1].p : B, sx = (b.p.x - T.x) - (i ? b.slip.x : 0), sz = (b.p.z - T.z) - (i ? b.slip.z : 0); e.set(clamp(sx * 5.5, -0.42, 0.42), 1, clamp(sz * 5.5, -0.42, 0.42)).normalize(); if (i) e.lerp(this.boxes[i - 1].up, 0.45); if (i < N - 1) e.lerp(this.boxes[i + 1].up, 0.3); b.up.lerp(e.normalize(), 1 - Math.exp(-20 * h)).normalize(); pu.copy(b.up).lerp(UP, 0.35).normalize(); prev = b.p; pv = b.v; if (s === n && i === N - 1) sway = Math.hypot(b.v.x - this.bv.x, b.v.z - this.bv.z)
      }
    }
    this.sway = damp(this.sway, sway, 8, dt); if (this.clack > 0) { this.onClack(this.base, this.clack); this.clack = 0 } this.draw()
  }
  /** pull everything back into line, a bit at a time */
  tidy(dt: number, k = 1.2) { for (const b of this.boxes) { b.slip.multiplyScalar(Math.exp(-k * dt)); b.yaw = damp(b.yaw, 0, k, dt) } }
  private draw() {
    const count = [0, 0], m = new THREE.Matrix4(), q = new THREE.Quaternion(), y = new THREE.Quaternion(), one = V(1, 1, 1), per = this.body.length / 2; for (const b of this.boxes) { const k = b.kind % per; q.setFromUnitVectors(UP, b.up).multiply(y.setFromAxisAngle(UP, this.yaw + b.yaw)); m.compose(b.p, q, one); for (let j = 0; j < 2; j++) this.body[k * 2 + j].setMatrixAt(count[k], m); count[k]++ }
    this.body.forEach((o, i) => { o.count = count[i >> 1]; o.instanceMatrix.needsUpdate = true })
  }
}

/** One box that isn't in the tower any more. */
export class Pie {
  o: THREE.Object3D; p = V(); v = V(); up = UP.clone(); yaw = 0; spin = 0; state: 'air' | 'toss' | 'down' | 'held' = 'down'; age = 0; private wob = rnd(6); private from = V(); private T = 0; private dur = 0.5; private high = 0.6; private goal: (() => THREE.Vector3) | null = null; private done: (() => void) | null = null; onLand: (hard: number) => void = () => {}; private bounces = 0
  constructor(kind: THREE.Object3D, public kind_ = 0) { this.o = kind.clone(); casts(this.o) }
  put(p: THREE.Vector3, yaw = 0) { this.p.copy(p); this.yaw = yaw; this.up.copy(UP); this.state = 'down'; this.pose(); return this }
  /** let go of it. A flat box doesn't so much fall as leave */
  drop(p: THREE.Vector3, v: THREE.Vector3, yaw: number, up = UP) { this.p.copy(p); this.v.copy(v); this.yaw = yaw; this.up.copy(up); this.spin = rnd(1.5, 3.5) * (Math.random() < 0.5 ? -1 : 1); this.state = 'air'; this.age = 0; this.bounces = 0; this.pose(); return this }
  /** thrown to somewhere, or somebody */
  toss(to: () => THREE.Vector3, dur: number, high: number, done: () => void) { this.from.copy(this.p); this.goal = to; this.T = 0; this.dur = dur; this.high = high; this.done = done; this.state = 'toss'; this.spin = rnd(3, 6) }
  update(dt: number, floor: (p: THREE.Vector3) => number) {
    this.age += dt; if (this.state === 'toss') { this.T += dt / this.dur; const k = Math.min(1, this.T), g = this.goal!(); this.p.lerpVectors(this.from, g, k); this.p.y += Math.sin(k * Math.PI) * this.high; this.yaw += this.spin * dt; this.up.set(Math.sin(k * Math.PI * 2) * 0.25, 1, Math.cos(k * 5) * 0.2).normalize(); if (k >= 1) { this.state = 'down'; this.up.copy(UP); const d = this.done; this.done = null; d?.() } }
    else if (this.state === 'air') {
      const s = Math.hypot(this.v.x, this.v.z); this.v.y -= (this.v.y < 0 ? 5.2 : 8.5) * dt; this.v.y = Math.max(this.v.y, -2.7); this.wob += dt * (5 + s); this.v.x += Math.sin(this.wob) * 1.5 * dt; this.v.z += Math.cos(this.wob * 0.8) * 1.5 * dt; this.v.x *= 1 - 0.5 * dt; this.v.z *= 1 - 0.5 * dt; this.p.addScaledVector(this.v, dt); this.yaw += this.spin * dt; const t = V(Math.sin(this.wob) * 0.36 + this.v.x * 0.05, 1, Math.cos(this.wob * 0.8) * 0.36 + this.v.z * 0.05).normalize(); this.up.lerp(t, 1 - Math.exp(-6 * dt)).normalize()
      const f = floor(this.p) + 0.01; if (this.p.y < f) { this.p.y = f; const hard = -this.v.y; this.onLand(hard); if (this.bounces++ < 1 && hard > 1) { this.v.y = hard * 0.35; this.v.x *= 0.6; this.v.z *= 0.6; this.spin *= 0.5 } else { this.state = 'down'; this.v.y = 0 } }
    } else if (this.state === 'down') { const s = Math.exp(-6 * dt); this.v.x *= s; this.v.z *= s; if (Math.hypot(this.v.x, this.v.z) > 0.03) { this.p.x += this.v.x * dt; this.p.z += this.v.z * dt; this.yaw += this.spin * 0.4 * dt } this.up.lerp(UP, 1 - Math.exp(-14 * dt)).normalize() }
    if (this.state !== 'held') this.pose()
  }
  private pose() { this.o.position.copy(this.p); this.o.quaternion.setFromUnitVectors(UP, this.up).multiply(new THREE.Quaternion().setFromAxisAngle(UP, this.yaw)) }
}
