import * as THREE from 'three'
import { clamp, damp, lerp, rad, sat, smooth, wrap } from '../core/math'
import type { Collide } from '../world/collide'

const ROUND = [...Array(17).keys()].map(i => (i % 2 ? 1 : -1) * Math.ceil((i + 1) / 2) * 0.35)
/** Over-the-shoulder follow camera. The view leads slightly upward so the street, not the pavement, fills the frame. */
export class Rig {
  cam = new THREE.PerspectiveCamera(48, 1, 0.08, 2600); yaw = 0; pitch = rad(5); private px = new THREE.Vector3(); private free = 1; private idle = 0; private first = true; private side = 1; private pull = 1
  /** title framing: slide the view so the player stands to one side */
  shift = 0; private sh = 0; dist = 4.05; fov = 48; portrait = false; private zoom = 1
  /** a conversation or a seat gently borrows the framing */
  focus: { p: THREE.Vector3; w: number; yaw?: number; dist?: number; pitch?: number; h?: number } | null = null; private fw = 0; private fp = new THREE.Vector3()
  scope: { yaw: number; pitch: number } | null = null; private scopeW = 0
  /** seen from outside something that's carrying him: stay this far off it, on this side */
  orbit: { p: THREE.Vector3; yaw: number; r: number; h: number; sway: number; /** or stand here and just watch */ from?: THREE.Vector3 } | null = null; private oy = 0; private op = 0
  /** cut to it */
  /** stay put, and turn to follow something */
  watch(p: THREE.Vector3, from: THREE.Vector3, h = 1.1) { this.orbit = { p, yaw: Math.atan2(from.x - p.x, from.z - p.z), r: Math.hypot(from.x - p.x, from.z - p.z), h, sway: 0.3, from }; this.oy = this.op = 0 }
  attach(p: THREE.Vector3, yaw: number, r: number, h = 1.2, sway = 0.6) { this.orbit = { p, yaw, r, h, sway }; this.oy = this.op = 0 }
  col!: Collide
  /** in a small room: come closer, see wider, and find somewhere to stand */
  tight = false; /** and somebody's taking the walls away as needed, so stand wherever you like */ stage = false; private tw = 0; /** which way it's going round to, if it is */ private seek: number | null = null; private seekT = 0; /** no room at all, wherever this is. True until there's plenty */ private cramped = false
  resize(w: number, h: number) { this.portrait = w < h; this.fov = this.portrait ? 60 : w / h > 1.95 ? 45 : 48; this.dist = this.portrait ? 4.5 : 4.05; this.cam.aspect = w / h; this.cam.fov = this.fov; this.cam.updateProjectionMatrix() }
  snap(p: THREE.Vector3, yaw: number) { this.px.copy(p); this.yaw = yaw; this.pitch = rad(5); this.free = 1; this.first = true }
  hoist(dy: number) { this.px.y += dy }
  /** the floor's going round, and the view goes with it */
  turn(c: THREE.Vector3, d: number) { const p = this.px, s = Math.sin(d), k = Math.cos(d), x = p.x - c.x, z = p.z - c.z; p.x = c.x + x * k + z * s; p.z = c.z - x * s + z * k; this.yaw = wrap(this.yaw + d); if (this.focus?.yaw !== undefined) this.focus.yaw += d
    const go = (q: THREE.Vector3) => { const x = q.x - c.x, z = q.z - c.z; q.x = c.x + x * k + z * s; q.z = c.z - x * s + z * k }; if (this.shot) { go(this.shot.from); if (!this.shot.far) go(this.shot.at) } if (this.bt < 1) { go(this.was.p); this.was.q.premultiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), d)) } if (this.orbit) { this.orbit.yaw += d; if (this.orbit.from) go(this.orbit.from) } }
  /** flat forward, for movement */
  forward(out = new THREE.Vector3()) { return out.set(-Math.sin(this.yaw), 0, -Math.cos(this.yaw)) }
  /** a picture somebody composed: glide to it, hold it, glide back. sway is how much of a say the player gets; hide takes Ham out of the way */
  shot: { from: THREE.Vector3; at: THREE.Vector3; fov: number; sway: number; hide: boolean; /** how wide the subject is, so upright screens can step back */ wide: number; /** it's looking at something that isn't on the same roundabout */ far: boolean } | null = null; private was = { p: new THREE.Vector3(), q: new THREE.Quaternion(), f: 48 }; private bt = 1; private bs = 1
  /** somebody's got their head on one side, and so have you */ tip = 0; private tp = 0
  frame(from: THREE.Vector3, at: THREE.Vector3, o: { fov?: number; secs?: number; sway?: number; hide?: boolean; wide?: number; far?: boolean } = {}) { this.keep(o.secs ?? 0.75); if (!this.shot) this.oy = this.op = 0; this.shot = { from: from.clone(), at: at.clone(), fov: o.fov ?? 42, sway: o.sway ?? 0, hide: !!o.hide, wide: o.wide ?? 1.25, far: !!o.far } }
  release(secs = 0.6) { this.tip = this.tp = 0; if (this.shot) { this.keep(secs); this.shot = null; this.first = true; const d = this.cam.getWorldDirection(new THREE.Vector3()); if (Math.abs(d.y) < 0.8) this.yaw = Math.atan2(-d.x, -d.z); this.pitch = rad(9); this.idle = 0 } }
  /** doors that are closed: how far along here you'd get before walking into one */ shut: (a: THREE.Vector3, b: THREE.Vector3) => number = () => 1; /** and somebody else's front window, from the street side */ glass: (a: THREE.Vector3, b: THREE.Vector3) => number = () => 1
  private keep(secs: number) { this.was.p.copy(this.cam.position); this.was.q.copy(this.cam.quaternion); this.was.f = this.cam.fov; this.bt = secs > 0 ? 0 : 1; this.bs = secs }
  update(dt: number, target: THREE.Vector3, look: { x: number; y: number }, heading: number, speed: number, eyeH = 1.30) {
    this.aim(dt, target, look, heading, speed, eyeH); if (this.bt >= 1) return; this.bt = Math.min(1, this.bt + dt / this.bs); const k = smooth(0, 1, this.bt), c = this.cam; c.position.lerpVectors(this.was.p, c.position, k); c.quaternion.copy(this.was.q.clone().slerp(c.quaternion, k)); c.fov = lerp(this.was.f, c.fov, k); c.updateProjectionMatrix(); c.updateMatrixWorld()
  }
  private aim(dt: number, target: THREE.Vector3, look: { x: number; y: number }, heading: number, speed: number, eyeH = 1.30) {
    if (this.shot) {
      const s = this.shot, c = this.cam, k = Math.max(1, s.wide / c.aspect); this.oy = clamp(this.oy - look.x * 0.45, -s.sway, s.sway); this.op = clamp(this.op + look.y * 0.45, -s.sway * 0.6, s.sway * 0.6); this.idle = 0; this.px.copy(target); this.free = 1; const d = s.from.clone().sub(s.at), l = d.length(); this.pull = s.hide ? 0 : Math.max(l, 1)
      const e = new THREE.Euler(-this.op, this.oy, 0, 'YXZ'); if (s.hide || l < 0.4) { c.position.copy(s.from); c.lookAt(s.at); c.quaternion.premultiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0, this.oy * 1.6, 0))).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(-this.op * 1.6, 0, 0))) } else { c.position.copy(s.at).add(d.applyEuler(e)); c.lookAt(s.at) }
      this.tp = damp(this.tp, this.tip, 4, dt); if (Math.abs(this.tp) > 0.001) c.rotateZ(this.tp); c.fov = 2 * Math.atan(Math.tan(rad(s.fov / 2)) * k) * 180 / Math.PI; c.updateProjectionMatrix(); c.updateMatrixWorld(); return
    }
    if (this.orbit) { // a cut, then a slow drift, with a little say in it
      const o = this.orbit; if (o.from) { const w = Math.atan2(o.from.x - o.p.x, o.from.z - o.p.z); o.yaw += wrap(w - o.yaw) * (1 - Math.exp(-5 * dt)) } this.oy = clamp(this.oy - look.x * 0.6, -o.sway, o.sway); this.op = clamp(this.op + look.y * 0.6, -0.35, 0.5); const y = o.yaw + this.oy, t = 0.17 + this.op, r = o.r * (this.portrait ? 1.22 : 1); this.yaw = wrap(y); this.pitch = rad(5); this.px.copy(target); this.free = 1; this.pull = r
      if (o.from) { const f = o.from, d = Math.hypot(f.x - o.p.x, f.z - o.p.z); this.cam.position.copy(f); this.cam.rotation.set(Math.atan2(o.p.y + o.h - f.y, d) - this.op * 0.5, y, 0, 'YXZ'); this.cam.fov = this.fov + (this.portrait ? 12 : 8); this.cam.updateProjectionMatrix(); this.cam.updateMatrixWorld(); return }
      this.cam.position.set(o.p.x + Math.sin(y) * Math.cos(t) * r, o.p.y + o.h + Math.sin(t) * r, o.p.z + Math.cos(y) * Math.cos(t) * r); this.cam.rotation.set(-t, y, 0, 'YXZ'); this.cam.fov = this.fov + 4; this.cam.updateProjectionMatrix(); this.cam.updateMatrixWorld(); return
    }
    if (this.scope) { const s = this.scope; s.yaw -= look.x * 0.16; s.pitch = clamp(s.pitch - look.y * 0.16, rad(-14), rad(62)) }
    else { this.yaw = wrap(this.yaw - look.x); this.pitch = clamp(this.pitch + look.y, rad(-32), rad(62)) }
    if (Math.abs(look.x) + Math.abs(look.y) > 1e-4) this.idle = 0; else this.idle += dt
    // drift behind the player once the hand is off the camera
    if (!this.focus && this.idle > 0.9 && speed > 0.6) { const d = wrap(heading + Math.PI - this.yaw), side = Math.sin(d); this.yaw = wrap(this.yaw + clamp(side, -1, 1) * Math.min(1, speed / 3) * smooth(0.9, 2.2, this.idle) * 0.95 * dt); this.pitch = damp(this.pitch, rad(lerp(5, 13, this.tw)), lerp(0.35, 1.2, this.tw) * smooth(1.5, 3, this.idle), dt) }
    if (this.first) { this.px.copy(target); this.first = false }
    this.px.x = damp(this.px.x, target.x, 22, dt); this.px.z = damp(this.px.z, target.z, 22, dt); this.px.y = damp(this.px.y, target.y, Math.abs(target.y - this.px.y) > 0.8 ? 14 : 8, dt)
    const f = this.focus; this.fw = damp(this.fw, f ? f.w : 0, 5, dt); if (f) { this.fp.copy(f.p); if (f.yaw !== undefined && this.idle > 0.25) { this.yaw += wrap(f.yaw - this.yaw) * (1 - Math.exp(-3.4 * dt)) } if (f.pitch !== undefined && this.idle > 0.25) this.pitch = damp(this.pitch, f.pitch, 3.4, dt) }
    this.tw = damp(this.tw, this.tight && !f ? 1 : 0, 3.2, dt)
    const base = lerp(this.dist, Math.min(this.dist, 3.1), this.tw) * lerp(1, f?.dist ?? 1, this.fw), up = smooth(rad(10), rad(-30), this.pitch), sideWant = (this.portrait ? 0.16 : lerp(0.50, 0.30, this.tw)) * (1 - this.fw) + (this.sh = damp(this.sh, this.shift, 3, dt))
    const pv = new THREE.Vector3(this.px.x, this.px.y + lerp(eyeH, f?.h ?? eyeH, this.fw), this.px.z).lerp(new THREE.Vector3(this.fp.x, this.px.y + (f?.h ?? eyeH), this.fp.z), this.fw * 0.5)
    // shoulder offset, shortened beside walls
    const right = new THREE.Vector3(Math.cos(this.yaw), 0, -Math.sin(this.yaw)), so = pv.clone().addScaledVector(right, sideWant), sf = this.room(pv, so, 0.25); this.side = damp(this.side, sf, sf < this.side ? 30 : 4, dt); const him = pv.clone(); pv.addScaledVector(right, sideWant * this.side)
    const cp = Math.cos(this.pitch), back = new THREE.Vector3(Math.sin(this.yaw) * cp, Math.sin(this.pitch), Math.cos(this.yaw) * cp); let want = base * lerp(1, 0.72, up)
    // never under the pavement: slide in along the view line instead
    const gy = this.col.ground(pv.x + back.x * want, pv.z + back.z * want) + 0.26; if (back.y < 0) want = Math.min(want, Math.max(0.9, (pv.y - Math.max(gy, this.px.y - 0.3)) / -back.y))
    const end = pv.clone().addScaledVector(back, want), wall = this.stage ? 1 : Math.max(0.12, Math.min(this.room(pv, end, 0.21, false), this.shut(pv, end), this.tight ? 1 : this.glass(pv, end))), post = this.stage ? 1 : Math.max(0.12, this.room(pv, end, 0.21)); this.behind = post < wall - 0.03 ? this.behind + dt : Math.max(0, this.behind - dt * 2)
    // a wall is a wall. A lamp post is only in the way if it stays there, and not if it's right behind his head: from further off it hardly hides him
    const thin = this.behind > 0.7 && post * want > 1.3, k = thin ? Math.min(wall, post) : wall; this.free = k < this.free ? damp(this.free, k, thin && this.free <= wall + 0.02 ? 5 : 26, dt) : damp(this.free, k, 3.2, dt); if (this.free > wall + 0.12) this.free = wall + 0.12
    this.still = speed > 0.25 ? 0 : this.still + dt; if (this.toward) { const p = this.toward(), off = wrap(Math.atan2(this.px.x - p.x, this.px.z - p.z) - this.yaw); if (f || this.still < 0.3 || this.idle < 0.3 || (this.towardT -= dt) < 0 || Math.abs(off) < 0.42) this.toward = null; else { this.yaw = wrap(this.yaw + clamp(off * 1.7, -1.7, 1.7) * smooth(3.2, 2.7, this.towardT) * dt); this.pitch = damp(this.pitch, rad(9), 1.5, dt) } this.seek = null }
    else if (!this.stage && (this.tw > 0.5 || (this.cramped = this.pull < (this.cramped ? 2.4 : 1.25))) && !f && ((this.minding -= dt) < 0 || this.pull < 1.35) && this.idle > 0.35) this.stepRound(him, sideWant, want, k, cp, speed, dt); else this.seek = null
    this.pull = want * this.free; const pos = pv.clone().addScaledVector(back, this.pull); pos.y = Math.max(pos.y, this.col.ground(pos.x, pos.z) + 0.2); this.col.dodge(pos, 0.3)
    const tilt = rad(this.portrait ? 2.5 : 5.2) * Math.cos(clamp(this.pitch * 1.5, -1.5, 1.5)) * (1 - this.fw * 0.7), lp = -this.pitch + tilt
    this.scopeW = damp(this.scopeW, this.scope ? 1 : 0, 7, dt); this.zoom = damp(this.zoom, speed > 3.6 ? 1.045 : 1, 3, dt)
    const s = this.scope; if (s && this.scopeW > 0.5) { this.cam.position.set(target.x, target.y + 1.45, target.z); this.cam.rotation.set(s.pitch, s.yaw, 0, 'YXZ'); this.cam.fov = lerp(30, 11, sat((this.scopeW - 0.5) * 2)) } else { this.cam.position.copy(pos); this.cam.rotation.set(lp, this.yaw, 0, 'YXZ'); this.cam.fov = (this.fov + this.tw * (this.portrait ? 6 : 12)) * this.zoom * lerp(1, 0.75, this.scopeW) } this.cam.updateProjectionMatrix(); this.cam.updateMatrixWorld()
  }
  /** no room here: find somewhere better to stand, the nearest that'll do. Having picked one, go there, rather than dithering between two */
  private stepRound(him: THREE.Vector3, aside: number, want: number, now: number, cp: number, speed: number, dt: number) {
    if ((this.seekT -= dt) < 0) {
      this.seekT = 0.12; const lost = this.pull < 1.15; /* out of sight altogether: look everywhere, and go where there's proper room */ const w = this.minding > 0 ? this.mind.clone().sub(him).setY(0).normalize() : null, lose = (y: number) => (w ? 0.9 * (1 + Math.sin(y) * w.x + Math.cos(y) * w.z) : 0), e = new THREE.Vector3(), pv = new THREE.Vector3(), d = new THREE.Vector3()
      const one = (y: number) => { d.set(Math.cos(y), 0, -Math.sin(y)); const free = this.room(him, pv.copy(him).addScaledVector(d, aside), 0.25); pv.copy(him).addScaledVector(d, aside * free); e.set(Math.sin(y) * cp, Math.sin(this.pitch), Math.cos(y) * cp).multiplyScalar(want).add(pv); const wall = Math.min(this.room(pv, e, 0.21, false), this.shut(pv, e), this.tight ? 1 : this.glass(pv, e)), post = this.room(pv, e, 0.21); const r = want * (post > wall - 0.03 ? wall : post * want > 1.3 ? post : wall * 0.8); return r - (lost && r < 1.5 ? 2 : 0) - Math.abs(wrap(y - this.yaw)) * 0.35 - lose(y) }, how = (y: number) => Math.min(one(y), one(y - 0.05), one(y + 0.05)) // with a bit to spare either side
      let best = want * now + (lost ? -2 : 0.55) - lose(this.yaw), to: number | null = null; const g = this.seek
      if (g !== null && Math.abs(wrap(g - this.yaw)) > 0.01) { const s = how(g) + 0.6; if (s > best) { best = s; to = g } }
      for (const o of lost ? ROUND : [0.45, -0.45, 0.9, -0.9, 1.4, -1.4, 1.95, -1.95, 2.6, -2.6]) { const y = wrap(this.yaw + o), s = how(y); if (s > best) { best = s; to = y } } this.seek = to
    }
    if (this.seek !== null) { const q = this.pull < 1 && speed < 0.6 ? 2 : 1 /* unhurried while he's walking: he'd go round with it */, r = wrap(this.seek - this.yaw), v = clamp(r * 1.6 * q, -1.5 * q, 1.5 * q); this.yaw = wrap(this.yaw + (this.pull < 1.3 && Math.abs(v) < 0.25 ? clamp(Math.sign(r) * 0.25 * dt, -Math.abs(r), Math.abs(r)) : v * dt)) }
  }
  /** how much of the way there is free. Twice, because he might already have his back against something */
  private room(a: THREE.Vector3, b: THREE.Vector3, r: number, thin = true) { return Math.min(this.col.sweep(a, b, r, thin), this.col.sweep(a, b, 0.09, thin)) } private behind = 0
  /** standing here, with the camera round this way: where it would want to be, and how much of the way there is free */
  wayRound(p: THREE.Vector3, yaw: number, eyeH = 1.30): [THREE.Vector3, number] { const pv = p.clone().add(new THREE.Vector3(Math.cos(yaw), 0, -Math.sin(yaw)).multiplyScalar(this.portrait ? 0.16 : 0.5)); pv.y += eyeH; const e = pv.clone().add(new THREE.Vector3(Math.sin(yaw), 0.09, Math.cos(yaw)).multiplyScalar(this.dist)); return [e, Math.min(this.room(pv, e, 0.21), this.shut(pv, e), this.glass(pv, e))] }
  /** the way round, nearest to now, that you could stand this far back from him */
  open(p: THREE.Vector3, h: number, d: number, pitch = 0.06) { const a = p.clone(); a.y += h; let best = -9, yaw = this.yaw; for (const o of [0, 0.35, -0.35, 0.7, -0.7, 1.1, -1.1, 1.5, -1.5, 2, -2, 2.6, -2.6, 3.1]) { const y = this.yaw + o, e = a.clone().add(new THREE.Vector3(Math.sin(y) * d, Math.sin(pitch) * d, Math.cos(y) * d)), s = Math.min(1, this.room(a, e, 0.3), this.shut(a, e)) * 2 - Math.abs(o) * 0.22; if (s > best) { best = s; yaw = y } } return wrap(yaw) }
  /** how far off he is. On the way from one place to another, from wherever it's got to */
  get gap() { return this.bt < 1 ? Math.max(this.pull, Math.hypot(this.cam.position.x - this.px.x, this.cam.position.y - this.px.y - 0.9, this.cam.position.z - this.px.z)) : this.pull }
  /** somebody's come to see you, and you haven't got your hands on anything: look round. Touch anything and it stops */
  glance(p: () => THREE.Vector3) { this.minding = 5; this.mind.copy(p()); if (this.still < 0.8 || this.idle < 1.2 || this.shot || this.focus || this.orbit || this.scope) return; this.toward = p; this.towardT = 3.2 } private toward: (() => THREE.Vector3) | null = null; private towardT = 0; private still = 0
  /** somebody's talking, and his own great head is in the way: lean round it */
  lean(p: THREE.Vector3 | null, me: THREE.Vector3, half = 0.52) {
    if (p) { this.minding = 5; this.mind.copy(p) }
    if (!p || this.shot || this.focus || this.orbit || this.scope) { this.shift = this.round = 0; return } const r = new THREE.Vector3(Math.cos(this.yaw), 0, -Math.sin(this.yaw)), d = p.clone().sub(me).setY(0), on = d.dot(this.forward()), dh = Math.max(this.pull, 0.8), ds = dh + on
    const a = 1 / dh - 1 / ds, base = this.portrait ? 0.16 : lerp(0.50, 0.30, this.tw), m = half / dh + 0.30 / ds, o = d.dot(r) / ds; if (on < 0.4 || Math.abs(o + a * base) >= m * 1.02) { this.shift = this.round = 0; return }
    const R = (m - o) / a, L = (-m - o) / a, lim = 0.78 * Math.tan(rad(this.cam.fov / 2)) * this.cam.aspect * dh; if (!this.round) this.round = Math.abs(R - base) <= Math.abs(L - base) ? 1 : -1; this.shift = clamp(this.round > 0 ? R : L, -lim, lim) - base
  } private round = 0; /** somebody's in the middle of saying something: don't go looking for a better view, unless there's no room at all, and then one with them in it */ private minding = 0; private mind = new THREE.Vector3()
}
