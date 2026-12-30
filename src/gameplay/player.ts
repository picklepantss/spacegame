import * as THREE from 'three'
import type { Emotion } from '../acting/expressions'
import { Performer, Target } from '../acting/performer'
import { ARM, Biped } from '../characters/actor'
import { choose, clamp, damp, dampAngle, lerp, rad, rnd, sat, smooth, wrap } from '../core/math'
import type { Wear } from '../life/diary'
import type { Collide } from '../world/collide'

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z)
type Gesture = { n: string; t: number; dur: number }
export const WALK = 2.15, RUN = 4.9
const RADIUS = 0.27, TALL = 1.35, STEP = 0.34

/** Ham: movement, jumping, sitting and the small things teenagers do when left alone. */
export class Player {
  a = new Biped(); pos = V(); vel = V(); yaw = Math.PI; grounded = true; frozen = false; heading = 0
  private coyote = 0; private fallV = 0; private still = 0; private ges: Gesture | null = null; private last = ''; private yRender = 0; private slope = 0; lookAt: THREE.Vector3 | null = null; private wasYaw = 0; private skid = 0
  seat: { p: THREE.Vector3; yaw: number; h: number; from: THREE.Vector3; t: number; out: boolean; how?: 'lie' | 'lean'; to?: THREE.Vector3 } | null = null; onLand = (_: number) => {}; onJump = () => {}; onLost = () => {}; carry = 0; private carryV = 0; hold: THREE.Object3D | null = null; private holdKind = ''; private holdT = 0
  col!: Collide; perf!: Performer; /** something worth a second look is in reach */ interest = false; private felt: Emotion | null = null
  async load() { await this.a.load('ham'); this.a.runAt = 3.3; const P = (this.perf = new Performer(this.a, 'ham')); P.fidget = false; P.p = { ...P.p, rest: ['neutral', 0] }; P.settle(); return this }
  /** wear a feeling for as long as the reason for it lasts */
  mien(e: Emotion | null, k = 0.8) { if (e === this.felt) return; this.felt = e; if (e) this.perf.feel(e, k); else this.perf.settle() }
  /** somebody said something to him */
  hear(from: Target, e: Emotion) { this.felt = null; this.perf.hear(from, e) }
  /** his turn. Returns how long it takes him to get the gist across */
  answer(text: string) { const p = this.perf, t = Math.min(1.1, 0.25 + text.length * 0.022); p.unlook(); p.say(text, /\?$/.test(text) ? 'curious' : /!/.test(text) ? 'excited' : 'happy', 0.8); this.a.talking = t; p.after(t, () => { p.hush(); if (!this.felt) p.settle() }); return t }
  /** he's in something, and it has its own ideas about where his hands go. Gives back which way he's looking */ ride: ((dt: number) => number) | null = null
  place(p: THREE.Vector3, yaw: number) { this.pos.copy(p); this.pos.y = this.col.floor(V(p.x, p.y + 0.5, p.z), 0.6, 0.1); this.yRender = this.pos.y; this.yaw = this.wasYaw = yaw; this.vel.set(0, 0, 0); this.sync() }
  private sync() { this.a.root.position.set(this.pos.x, this.yRender, this.pos.z); this.a.root.rotation.y = this.yaw }
  /** what he's got on */ wear: Wear = 'day'
  async dress(w: Wear) { await this.a.wear(w === 'day' ? 'ham' : 'ham_' + w); this.wear = w }
  /** jelly legs: how much higher than usual he goes */ spring = 0
  /** flat on his back, feet the way he's facing. h is the top of the mattress */
  lieDown(p: THREE.Vector3, yaw: number, h: number, to: THREE.Vector3, now = false) { this.sit(p, yaw, h); this.seat!.how = 'lie'; this.seat!.to = to.clone(); this.a.bed.h = h + 0.085; if (now) { this.seat!.t = 1; this.a.lie = 1; this.yaw = yaw; this.pos.copy(p) } }
  /** elbows on something, looking out */
  lean(p: THREE.Vector3, yaw: number) { this.sit(p, yaw, 0); this.seat!.how = 'lean' }
  sit(p: THREE.Vector3, yaw: number, h: number) { this.seat = { p: p.clone(), yaw, h, from: this.pos.clone(), t: 0, out: false }; this.vel.set(0, 0, 0); this.ges = null }
  stand() { if (this.seat && !this.seat.out) { this.seat.out = true; this.seat.t = 1; if (this.seat.how === 'lean') { this.seat.from.copy(this.seat.p); return } if (this.seat.to) { this.seat.from = this.seat.to; this.a.hop(); return } const f = V(Math.sin(this.seat.yaw), 0, Math.cos(this.seat.yaw)); this.seat.from = this.seat.p.clone().addScaledVector(f, 0.62); this.seat.from.y = this.col.floor(this.seat.from.clone().setY(this.pos.y + 0.5), 0.6) } }
  get seated() { return !!this.seat }
  /** down a chute, feet first */ private rail: { line: THREE.Vector3[]; d: number[]; s: number; v: number; i: number; out: THREE.Vector3; done: () => void; /** straight off the end of it, and arms up on the way */ whee: boolean } | null = null
  slide(line: THREE.Vector3[], out: THREE.Vector3, done: () => void, whee = false) { const d = [0]; for (let k = 1; k < line.length; k++) d.push(d[k - 1] + line[k].distanceTo(line[k - 1])); this.rail = { line, d, s: 0, v: whee ? 0.35 : 1.6, i: 0, out, done, whee }; this.vel.set(0, 0, 0); this.ges = null; this.mien('delighted', 1.2) }
  get sliding() { return !!this.rail || !!this.leap || !!this.rungs || !!this.scram }
  /** up or down a ladder, hand over hand. From the bottom of it to the top, or the other way, and then off it at out */ private rungs: { a: THREE.Vector3; b: THREE.Vector3; out: THREE.Vector3; t: number; secs: number; yaw: number; n: number; done: () => void } | null = null; onRung = (_n: number) => {}
  climb(a: THREE.Vector3, b: THREE.Vector3, out: THREE.Vector3, yaw: number) { return new Promise<void>(done => { this.rungs = { a, b, out, t: 0, secs: a.distanceTo(b) / 1.35, yaw, n: 0, done }; this.vel.set(0, 0, 0); this.ges = null; this.still = 0 }) }
  private climbing(dt: number) {
    const r = this.rungs!, a = this.a; r.t += dt; const k = clamp(r.t / r.secs, 0, 1), w = r.t * 6.2; this.pos.lerpVectors(r.a, r.b, k); this.yRender = this.pos.y; this.yaw = this.heading = dampAngle(this.yaw, r.yaw, 12, dt); this.grounded = true; a.speed = 1.3; a.posture.lean = 5; this.chin = r.b.y > r.a.y ? -0.35 : 0.3; const n = Math.floor(w / Math.PI); if (n !== r.n) { r.n = n; a.squash.v += 0.8; this.onRung(n) }
    for (const [s, q] of [['L', 1], ['R', -1]] as const) a.reach[s] = { p: V(q * 0.15, 0.20 + Math.sin(w + (q > 0 ? 0 : Math.PI)) * 0.17, 0.27), w: Math.min(1, r.t * 6), pole: V(q, -0.7, -0.3) }
    if (k >= 1) { this.rungs = null; a.reach = {}; this.leap = { a: this.pos.clone(), b: r.out, t: 0, arc: 0.3, done: r.done } }
  }
  private riding(dt: number) {
    const r = this.rail!, L = r.line, a = this.a, far = r.s / r.d[r.d.length - 1]; r.v = r.whee ? damp(r.v, 5.4, 0.35 + 1.5 * smooth(0, 0.4, far), dt) : damp(r.v, 6.6, 1.1, dt); r.s += r.v * dt; while (r.i < L.length - 2 && r.d[r.i + 1] < r.s) r.i++; const k = clamp((r.s - r.d[r.i]) / (r.d[r.i + 1] - r.d[r.i]), 0, 1), dir = L[r.i + 1].clone().sub(L[r.i]).normalize(); this.pos.lerpVectors(L[r.i], L[r.i + 1], k); this.pos.y -= 0.35; this.yRender = this.pos.y; this.heading = Math.atan2(dir.x, dir.z); this.yaw = dampAngle(this.yaw, this.heading, 10, dt); a.sit = r.whee ? Math.min(1, a.sit + dt * 5) : 1; a.seat = { h: 0.16, z: 0, knee: 0.10, spread: 0.08, feet: 0.05, swing: 0.3 }; this.grounded = true
    /* holding on, until he remembers it's fun */ const up = r.whee ? smooth(0.22, 0.42, far) : 1; for (const [s, q] of [['L', 1], ['R', -1]] as const) a.reach[s] = { p: V(q * 0.30, -0.16, 0.10).lerp(V(q * 0.26, 0.34 + Math.sin(this.a.time * 11 + q) * 0.03, 0.12), up), w: 1, pole: V(q, -0.6, -0.4) }; if (r.whee) { a.posture.lean = -10 * up; this.chin = -0.15 * up }
    if (r.s >= r.d[r.d.length - 1]) { this.rail = null; a.reach = {}; this.vel.set(0, 0, 0); if (r.whee) { this.leap = { a: this.pos.clone(), b: r.out, t: 0, arc: 0.34, done: r.done }; a.squash.v += 3; return } this.leap = { a: this.pos.clone(), b: r.out, t: -0.75 }; a.squash.v += 7; this.mien(null); this.perf.feel('amazement', 1.2, 1.4); r.done() }
  }
  /** and back up it, which isn't what it's for. reach: how much of it he manages before his feet go. 1 is all of it */ private scram: { line: THREE.Vector3[]; d: number[]; s: number; v: number; i: number; t: number; reach: number; how: 'up' | 'slip' | 'down' | 'flat'; out: THREE.Vector3; done: (made: boolean) => void } | null = null; onSkid = (_: number) => {}; /** where he's looking, when he's too busy to choose */ private chin: number | null = null
  scramble(line: THREE.Vector3[], reach: number, out: THREE.Vector3) { return new Promise<boolean>(done => { const d = [0]; for (let k = 1; k < line.length; k++) d.push(d[k - 1] + line[k].distanceTo(line[k - 1])); this.scram = { line, d, s: 0, v: 0.6, i: 0, t: 0, reach, how: 'up', out, done }; this.vel.set(0, 0, 0); this.ges = null; this.still = 0; this.mien('concentrating', 1.1) }) }
  private scrambling(dt: number) {
    const r = this.scram!, L = r.line, a = this.a, all = r.d[r.d.length - 1], far = r.s / all; r.t += dt
    if (r.how === 'up') { r.v = damp(r.v, (1.0 + Math.max(0, Math.sin(a.phase * Math.PI * 4)) * 1.1) * (r.reach < 1 ? 1 - 0.55 * smooth(0.55, 1, far / r.reach) : 1), 9, dt); if (far >= r.reach && r.reach < 1) { r.how = 'slip'; r.t = 0; this.mien('shocked', 1.2); this.onSkid(0) } }
    else if (r.how === 'slip') { r.v = damp(r.v, -0.10 - r.t * 0.8, 7, dt); if (r.t > 1.15) { r.how = 'down'; r.t = 0; a.squash.v -= 3; this.onSkid(1) } }
    else if (r.how === 'down') { r.v = damp(r.v, -4.4, 1.5, dt); if (r.s <= 0) { r.how = 'flat'; r.t = 0; r.v = 0; a.squash.v -= 3.5; this.onSkid(2) } }
    r.s = clamp(r.s + r.v * dt, 0, all); while (r.i < L.length - 2 && r.d[r.i + 1] < r.s) r.i++; while (r.i > 0 && r.d[r.i] > r.s) r.i--; const p = L[r.i], q = L[r.i + 1], k = clamp((r.s - r.d[r.i]) / (r.d[r.i + 1] - r.d[r.i]), 0, 1), dir = q.clone().sub(p).normalize(), tilt = Math.asin(clamp(dir.y, -1, 1))
    this.pos.lerpVectors(p, q, k); this.pos.y -= 0.055; this.yRender = this.pos.y; this.heading = Math.atan2(dir.x, dir.z); this.yaw = dampAngle(this.yaw, this.heading, 12, dt); this.grounded = true
    const flat = r.how === 'down' || r.how === 'flat', f = a.prone; f.k = damp(f.k, flat ? 1 : 0, flat ? 13 : 9, dt); f.tilt = damp(f.tilt, tilt, 10, dt); f.z = -0.55
    a.speed = r.how === 'up' ? 1.9 + r.v * 0.5 : r.how === 'slip' ? 6.4 : 0; if (!flat) { a.posture.lean = 26 + tilt * 22 - (r.how === 'slip' ? 8 : 0); this.chin = r.how === 'slip' ? 0.75 * smooth(0.25, 0.5, r.t) * smooth(1.15, 0.9, r.t) - 0.2 : -0.35 } else this.chin = -0.7
    const w = a.phase * Math.PI * 2; for (const [s, o] of [['L', 1], ['R', -1]] as const) { const pull = Math.sin(w + (o > 0 ? 0 : Math.PI)), hold = V(o * 0.33, -0.16 + pull * 0.05, 0.30 + pull * 0.10), grab = V(o * 0.17, 0.56 + Math.sin(a.time * 23 + o) * 0.03, 0.10); a.reach[s] = { p: hold.lerp(grab, f.k), w: Math.min(1, r.t * 6 + (r.how === 'up' ? 0 : 1)), pole: V(o, 0.2, -0.3) } }
    if (r.how === 'up' && r.reach >= 1 && r.s >= all - 0.02) { this.scram = null; a.reach = {}; this.mien(null); this.leap = { a: this.pos.clone(), b: r.out, t: 0, arc: 0.36, done: () => r.done(true) } }
    else if (r.how === 'flat' && r.t > 1.25) { this.scram = null; a.reach = {}; f.k = 0; a.hop(); this.mien(null); this.pos.set(L[0].x - dir.x * 0.75, 0, L[0].z - dir.z * 0.75); this.pos.y = this.yRender = this.col.floor(this.pos.clone().setY(1.2), 1.5); r.done(false) }
  }
  /** out of wherever he landed, once he's had a moment */ private leap: { a: THREE.Vector3; b: THREE.Vector3; t: number; /** how high, on the way */ arc?: number; done?: () => void } | null = null
  private leaping(dt: number) { const l = this.leap!, a = this.a, was = l.t; l.t += dt; if (l.t < 0) { a.sit = 1; this.pos.copy(l.a); this.pos.y = l.a.y + Math.sin(l.t * 14) * 0.03 * -l.t } else { if (was < 0) a.hop(); const k = Math.min(1, l.t / 0.62); a.sit = Math.max(0, 1 - k * 4); this.pos.lerpVectors(l.a, l.b, k); this.pos.y += Math.sin(k * Math.PI) * (l.arc ?? 1.05); this.yaw = this.heading = dampAngle(this.yaw, Math.atan2(l.b.x - l.a.x, l.b.z - l.a.z), 9, dt); this.grounded = false; if (k >= 1) { this.leap = null; a.sit = 0; this.grounded = true; this.vel.set(0, 0, 0); const h = l.arc ? 2.5 : 5; a.land(h); this.onLand(h); l.done?.() } } this.yRender = this.pos.y }
  /** somebody else is moving him */ held = false; /** and this is how fast his legs should be going about it */ stride = 0
  /** the floor's going round, and he's on it */
  turn(c: THREE.Vector3, d: number) {
    const s = Math.sin(d), k = Math.cos(d), go = (p: THREE.Vector3) => { const x = p.x - c.x, z = p.z - c.z; p.x = c.x + x * k + z * s; p.z = c.z - x * s + z * k }, v = this.vel, x = v.x; go(this.pos); v.x = x * k + v.z * s; v.z = v.z * k - x * s
    this.yaw += d; this.wasYaw += d; this.heading += d; if (this.seat) { go(this.seat.p); go(this.seat.from); if (this.seat.to && this.seat.to !== this.seat.from) go(this.seat.to); this.seat.yaw += d }
  }
  /** shut in something round that's on the move: its walls and floor are the only ones that count */ box: { x: number; z: number; r: number; y: number } | null = null
  /** the floor went up, or down, and took him with it */
  hoist(dy: number) { this.pos.y += dy; this.yRender += dy }
  /** put something in the right hand and use it: 'eat' or 'drink' */
  take(o: THREE.Object3D, kind: string) { this.drop(); this.hold = o; this.holdKind = kind; this.holdT = 0; o.visible = true; if (kind === 'pad') { this.a.bones.chest.add(o); o.position.set(0, -0.13, 0.27); o.rotation.set(0.55, 0, 0); return } if (kind === 'bowl') { this.a.bones.chest.add(o); o.position.set(0.04, -0.165, 0.245); o.rotation.set(0, 0, 0); return } this.a.bones.handR.add(o); o.position.set(-0.01, -0.09, 0.05) }
  drop() { if (this.hold) { this.hold.removeFromParent(); this.hold = null; this.a.reach = {} } }
  /** something flat and wide, in both arms */ lugged: THREE.Object3D | null = null; private lugT = 0
  lug(o: THREE.Object3D) { this.drop(); this.lugged = o; this.lugT = 0; this.a.bones.chest.add(o); o.position.set(0, -0.08, 0.37); o.quaternion.identity(); this.a.hop(); this.ges = null; return this }
  unlug() { const o = this.lugged; if (o) { o.updateWorldMatrix(true, false); o.removeFromParent(); this.lugged = null; this.a.reach = {} } return o }
  /** sitting up to a table: how high it is off the floor he's on, what he's eating with, and how far that sticks out of his fist */ private meal: { top: number; tool: THREE.Object3D | null; len: number; t: number; how: 'fork' | 'straw'; chew: number; got: (() => void) | null; done: (() => void) | null } | null = null
  table(top: number, tool: THREE.Object3D | null = null, len = 0.14) { this.leave(); this.meal = { top, tool, len, t: -1, how: 'fork', chew: 0, got: null, done: null }; if (tool) this.a.bones.handR.add(tool) }
  leave() { if (this.meal) { this.meal.tool?.removeFromParent(); const d = this.meal.done; this.meal = null; d?.() } }
  /** one mouthful. got: when it leaves the plate */
  bite(got?: () => void, how: 'fork' | 'straw' = 'fork') { return new Promise<void>(done => { const m = this.meal; if (!m) return done(); m.done?.(); m.t = 0; m.how = how; m.got = got ?? null; m.done = done }) }
  private eating(dt: number) {
    const m = this.meal!, a = this.a, A = a.act, R = a.rest, arm = R.armL.distanceTo(R.foreL) + R.foreL.distanceTo(R.handL), chest = a.seat.h + R.chest.y - R.hips.y, y = clamp(m.top / a.root.scale.y - chest + A.palm, -arm * 0.9, arm * 0.4), r = A.mark('front', -1, V()), l = A.mark('front', 1, V()); r.y = l.y = y; let hp = 0
    if (m.t >= 0) {
      m.t += dt; const t = m.t, straw = m.how === 'straw'; if (straw) { const w = smooth(0, 0.45, t) * smooth(2.1, 1.7, t); r.x *= 1 - 0.55 * w; l.x *= 1 - 0.55 * w; r.y += 0.05 * w; l.y += 0.05 * w; a.posture.chest += 17 * w; hp += 0.10 * w; a.face.mouthful = w > 0.8 ? 'oh' : null; if (t > 1.0 && m.got) { m.got(); m.got = null } if (t > 2.1) { m.t = -1; m.chew = 0.4; m.done?.(); m.done = null } }
      else { const down = smooth(0, 0.30, t) * smooth(0.72, 0.52, t), up = smooth(0.52, 0.98, t) * smooth(1.62, 1.26, t), dig = clamp((t - 0.28) / 0.26, 0, 1); r.x = lerp(r.x, r.x * 0.35, down); r.z += arm * 0.16 * down; r.y += (0.07 - Math.sin(dig * Math.PI) * 0.055) * down; a.posture.chest += 9 * down + 4 * up; const k = m.len + A.palm * 0.4, q = A.mark('mouth', -1, V()); q.x -= 0.44 * k; q.y -= 0.62 * k; q.z += 0.65 * k; r.lerp(q, up); hp += 0.24 * down - 0.04 * up; a.face.mouthful = up > 0.55 ? 'ah' : null; if (t > 0.46 && m.got) { m.got(); m.got = null } if (t > 1.25) m.chew = Math.max(m.chew, 1.9); if (t > 1.62) { m.t = -1; m.done?.(); m.done = null } }
    } else if (a.talking > 0) { r.y += arm * (0.10 + Math.sin(a.time * 7) * 0.05) } if ((m.chew -= dt) > 0 && a.talking <= 0 && !a.face.mouthful) a.face.mouthful = Math.sin(m.chew * 13) > 0 ? 'mm' : 'flat'
    const w = this.seat ? smooth(0.5, 1, this.seat.t) : 0; a.reach = { R: { p: r, w, pole: V(-1, -0.6, -0.1) }, L: { p: l, w, pole: V(1, -0.6, -0.1) } }; return hp * w
  }
  /** how busy his thumbs are */ fiddle = 0; /** head turned on the pillow */ nestle = 0; /** eyes shut: 1 is properly asleep */ doze = 0
  play(n: string, dur = 1.6) { this.ges = { n, t: 0, dur }; this.still = 0 }

  update(dt: number, wish: THREE.Vector3, run: boolean, jump: () => boolean, camFwd: THREE.Vector3) {
    const a = this.a; if (this.frozen || this.seat) wish.set(0, 0, 0)
    if (this.held) { this.yRender = this.pos.y; this.vel.set(0, 0, 0); a.speed = 0 } else if (this.sliding) wish.set(0, 0, 0); else if (this.seat) this.sitting(dt); else this.moving(dt, wish, run, jump)
    // --- expression
    const sp = Math.hypot(this.vel.x, this.vel.z); a.speed = this.seat ? 0 : this.held ? this.stride : sp; a.grounded = this.grounded; a.vy = this.vel.y; const rate = dt > 0 ? wrap(this.yaw - this.wasYaw) / dt : 0; this.wasYaw = this.yaw; a.turn = damp(a.turn, clamp(rate, -5, 5), 10, dt)
    let hy = 0, hp = 0, gz = 0, gp = 0; const eye = V(this.pos.x, this.yRender + 1.25, this.pos.z)
    if (this.lookAt) { const d = this.lookAt.clone().sub(eye), l = Math.hypot(d.x, d.z); hy = wrap(Math.atan2(d.x, d.z) - this.yaw); hp = -Math.atan2(d.y, Math.max(l, 0.5)); if (Math.abs(hy) > 2.0) { hy = 0; hp = 0 } gz = clamp(hy, -1.3, 1.3) * 0.25; hy = clamp(hy, -1.05, 1.05) * 0.85; gp = -hp * 0.35 }
    else { const c = wrap(Math.atan2(camFwd.x, camFwd.z) - this.yaw); if (Math.abs(c) < 1.9) hy = clamp(c, -0.9, 0.9) * (sp > 0.4 ? 0.45 : 0.6); hy += clamp(a.turn * 0.10, -0.35, 0.35) }
    a.posture.lean = 0; a.posture.side = 0; a.posture.hip = 0; a.posture.chest = 0; a.headRoll = damp(a.headRoll, 0, 6, dt); let arm = 0; this.chin = null; if (this.sliding) hy *= 0.3; if (!this.hold) a.reach = {}; if (this.lugged) { this.lugT += dt; const w = smooth(0, 0.16, this.lugT), y = -0.10 + Math.sin(this.a.phase * Math.PI * 4) * 0.012 * Math.min(1, sp); this.lugged.position.y = y + 0.03; for (const [s, k] of [['L', 1], ['R', -1]] as const) a.reach[s] = { p: V(k * 0.17, y, 0.27), w, pole: V(k, -0.9, -0.3) }; a.posture.lean = -3 } if (this.ride) hy = this.ride(dt); else if (this.rail) this.riding(dt); else if (this.leap) this.leaping(dt); else if (this.rungs) this.climbing(dt); else if (this.scram) this.scrambling(dt)
    a.mood.mouth = 'smile'; const lying = this.seat?.how; if (lying === 'lie') { const w = a.lie; hy = clamp(hy, -0.3, 0.3) * 0.4 + this.nestle; hp = 0.10 * w; gz *= 0.4; gp = -0.1; a.posture.neck = 14 * w; for (const [q, k] of [['L', 1], ['R', -1]] as const) if (!this.hold) a.reach[q] = { p: V(k * 0.105, 0.075, 0.20), w: w * 0.98, pole: V(k, -0.9, -0.1) } } else if (lying === 'lean') { const w = smooth(0, 1, this.seat!.t); a.posture.lean = 15 * w; a.posture.neck = -9 * w; a.posture.hip = -0.03 * w; hp -= 0.02; for (const [q, k] of [['L', 1], ['R', -1]] as const) if (!this.hold) a.reach[q] = { p: V(k * 0.12, -0.04, 0.36), w, pole: V(k, -0.1, -0.5) } }
    if (this.meal && !this.hold && this.seat && !lying) { a.face.mouthful = null; hp += this.eating(dt) }
    this.still = sp > 0.15 || !this.grounded || this.frozen || this.seat || this.lugged || this.sliding ? 0 : this.still + dt; if (this.still > 5.5 && !this.ges) { let n = this.last; while (n === this.last) n = choose(['look', 'scratch', 'stretch', 'bounce', 'pack', 'kick', 'sky', 'yawn']); this.last = n; this.ges = { n, t: 0, dur: { look: 2.8, scratch: 1.8, stretch: 2.7, bounce: 1.5, pack: 1.6, kick: 1.8, sky: 3.6, yawn: 2.9 }[n]! }; this.still = rnd(0, 2.5); if (n === 'scratch' || n === 'stretch' || n === 'bounce' || n === 'yawn') this.perf.do(n); const f = ({ look: 'curious', scratch: 'confused', sky: 'amazement', kick: 'bored', pack: 'happy', bounce: 'happy', stretch: 'relief' } as Partial<Record<string, Emotion>>)[n]; if (f) this.mien(f, n === 'sky' ? 0.7 : 0.85) }
    if (this.ges) { const g = this.ges; g.t += dt; if (sp > 0.3 || !this.grounded || g.t > g.dur) { this.ges = null; this.mien(null) } else { const q = g.t / g.dur, w = smooth(0, 0.18, q) * smooth(1, 0.8, q), T = g.t
      if (g.n === 'look') { hy = Math.sin(q * Math.PI * 2) * 0.95; hp = -0.05; gz = Math.sin(q * Math.PI * 2 + 0.5) * 0.4 }
      if (g.n === 'sky') { hp = -0.62 * w; hy *= 0.3; gp = 0.3 * w; a.posture.chest = -7 * w; a.mood.mouth = 'oh' }
      if (g.n === 'pack') { a.reach.L = { p: V(0.115, 0.06, 0.13), w, pole: V(1, -0.6, -0.3) }; a.reach.R = { p: V(-0.115, 0.06, 0.13), w, pole: V(-1, -0.6, -0.3) }; if (T > 0.5 && T - dt <= 0.5) a.hop() }
      if (g.n === 'kick') { hp = 0.32 * w; a.posture.side = Math.sin(T * 5) * 3 * w; arm = w; a.armL = ARM(-14, 26, 58, 0.9); a.armR = ARM(-14, 26, 58, 0.9) }
      if (g.n === 'reach') { a.reach.R = { p: V(-0.10, 0.10, 0.34), w }; hp = 0.08 }
      if (g.n === 'cheer') { for (const [s, k] of [['L', 1], ['R', -1]] as const) a.reach[s] = { p: V(k * 0.30, 0.25 + Math.sin(T * 15) * 0.07, 0.33), w, pole: V(k, -0.9, -0.1) }; a.posture.chest = -6 * w; this.mien('delighted', 1) }
      if (g.n === 'bag') { a.reach.R = { p: V(-0.14, 0.20, -0.10), w, pole: V(-1, 0.2, 0) }; hy = -0.7 * w } } }
    if (!this.ges && !this.frozen && this.grounded) this.mien(this.interest && sp < 3 ? 'curious' : null, 0.6)
    a.mood.open = damp(a.mood.open, (sp > 3.5 ? 0.92 : 0.86) * (1 - this.doze), 5, dt); if (this.doze > 0.5) a.mood.mouth = 'flat'
    if (this.hold && this.holdKind === 'pad') { const w = smooth(0, 0.3, (this.holdT += dt)); for (const [q, k] of [['L', 1], ['R', -1]] as const) a.reach[q] = { p: V(k * 0.085, -0.12 + Math.max(0, Math.sin(this.a.time * (k > 0 ? 9 : 13))) * this.fiddle * 0.014, 0.26), w, pole: V(k, -0.8, -0.2) }; hp += 0.10; a.face.mouthful = null } else if (this.hold && this.holdKind === 'bowl') { const T = (this.holdT += dt), w = smooth(0, 0.35, T), up = (0.5 - 0.5 * Math.cos(Math.max(0, T - 0.7) * 2.5)) * smooth(0.6, 1, T); a.reach = { L: { p: V(0.10, -0.145, 0.235), w, pole: V(1, -0.7, -0.2) }, R: { p: V(-0.055, -0.07, 0.27).lerp(V(-0.05, 0.225, 0.225), up), w, pole: V(-1, -0.5, -0.1) } }; hp += 0.16 * (1 - up); a.face.mouthful = up > 0.8 ? 'ah' : T > 2 && up < 0.5 ? (Math.sin(T * 16) > 0 ? 'mm' : 'press') : null } else if (this.hold && this.holdKind === 'hand') { a.reach = { R: { p: V(-0.165, 0.005, 0.215), w: smooth(0, 0.35, (this.holdT += dt)), pole: V(-1, -0.7, -0.1) } }; if (!this.meal) a.face.mouthful = null } else if (this.hold) { this.holdT += dt; const T = this.holdT, up = this.holdKind === 'drink' ? smooth(0.5, 0.9, T) * smooth(2.7, 2.2, T) : (0.5 - 0.5 * Math.cos(Math.max(0, T - 0.5) * 2.6)) * smooth(0.4, 0.8, T); a.reach = { R: { p: V(-0.10, 0.02, 0.24).lerp(V(-0.045, 0.235, 0.235), up), w: smooth(0, 0.4, T), pole: V(-1, -0.6, -0.1) } }; hp += this.holdKind === 'drink' ? -0.35 * up : 0.05; a.face.mouthful = up > 0.8 ? (this.holdKind === 'drink' ? 'oh' : 'ah') : this.holdKind === 'eat' && T > 1.8 && up < 0.45 ? (Math.sin(T * 15) > 0 ? 'mm' : 'press') : null } else if (!this.meal) a.face.mouthful = null
    if (!this.grounded && this.vel.y < -3) this.mien('shocked', 0.8); else if (this.felt === 'shocked') this.mien(null); else if (sp > 4.2 && a.talking <= 0) a.mood.mouth = 'grin'
    a.armBlend = damp(a.armBlend, arm, 14, dt); a.headYaw = hy; a.headPitch = this.chin ?? hp; a.gaze.yaw = gz; a.gaze.pitch = gp
    if (this.carry > 0) { this.carryV += dt; const w = Math.max(0, Math.sin(this.carryV * 5.3) - 0.93) * 6 * Math.min(1, this.carry); a.bones.pack.scale.setScalar(1 + 0.035 * this.carry + w * 0.10) } else a.bones.pack.scale.setScalar(1)
    const B = a.act.busy; B.R = !!this.hold || !!this.lugged; B.L = !!this.lugged; B.legs = sp > 0.15 || !this.grounded || !!this.seat; if (sp > 0.6 && a.act.playing.length) this.perf.stop(); this.perf.update(dt, sp > 0.2)
    a.update(dt); this.sync()
  }
  private sitting(dt: number) {
    const s = this.seat!; s.t = clamp(s.t + (s.out ? -dt : dt) / 0.42, 0, 1); const k = smooth(0, 1, s.t); this.pos.lerpVectors(s.from, s.p, k); this.pos.y = lerp(s.from.y, s.p.y, k); this.yRender = this.pos.y; this.yaw = dampAngle(this.yaw, s.yaw, 12, dt); this.grounded = true; this.vel.set(0, 0, 0)
    if (s.how === 'lie') { this.a.sit = 0; this.a.lie = s.out ? smooth(0.25, 1, s.t) : smooth(0, 0.8, s.t); this.pos.y = lerp(s.from.y, s.p.y, k); if (s.out && s.t <= 0) { this.seat = null; this.a.lie = 0 } return }
    if (s.how === 'lean') { this.a.sit = 0; if (s.out && s.t <= 0) this.seat = null; return }
    this.a.sit = k; this.a.seat = { h: s.h + 0.075, z: 0, knee: 0, spread: 0.07, feet: Math.max(0, s.h - 0.42), swing: s.h > 0.42 ? 0.9 : 0 }; if (s.out && s.t <= 0) { this.seat = null; this.a.sit = 0 }
  }
  private moving(dt: number, wish: THREE.Vector3, run: boolean, jump: () => boolean) {
    const col = this.col, m = Math.min(1, wish.length()), goal = m * (run ? RUN : WALK), g = this.grounded; const tx = m > 0.02 ? (wish.x / wish.length()) * goal : 0, tz = m > 0.02 ? (wish.z / wish.length()) * goal : 0
    const cur = Math.hypot(this.vel.x, this.vel.z), dot = this.vel.x * tx + this.vel.z * tz, rev = cur > 3 && goal > 0.1 && dot < -0.2 * cur * goal; if (rev && this.skid <= 0) { this.skid = 0.22; this.a.squash.v -= 1.2 } this.skid -= dt
    const k = !g ? 3.2 : goal > cur * 0.98 ? (cur < 1 ? 9 : 6.5) : m > 0.02 ? 7 : 10.5; this.vel.x = damp(this.vel.x, tx, k, dt); this.vel.z = damp(this.vel.z, tz, k, dt)
    if (goal > 0.05) { this.heading = Math.atan2(tx, tz); this.yaw = dampAngle(this.yaw, this.heading, g ? (cur > 3.4 ? 9 : 12.5) : 5, dt) }
    // --- jump
    this.coyote = g ? 0.11 : this.coyote - dt; if (this.coyote > 0 && !this.frozen && jump()) { this.vel.y = 5.75 + this.spring; this.grounded = false; this.coyote = 0; this.a.hop(); this.onJump() }
    if (!this.grounded) { this.vel.y -= (this.vel.y < 0.6 ? 19 : 14.5) * dt; this.vel.y = Math.max(this.vel.y, -14) }
    // --- move in small slices so nothing thin is skipped
    const n = Math.max(1, Math.ceil((Math.hypot(this.vel.x, this.vel.z) * dt) / 0.12)), h = dt / n, p = this.pos
    const B = this.box; for (let i = 0; i < n; i++) { const ox = p.x, oz = p.z; p.x += this.vel.x * h; p.z += this.vel.z * h; if (B) { const bx = p.x - B.x, bz = p.z - B.z, d = Math.hypot(bx, bz); if (d > B.r) { p.x = B.x + (bx / d) * B.r; p.z = B.z + (bz / d) * B.r } } else if (col.resolve(p, RADIUS, TALL, g ? STEP : 0.12)) { const ax = (p.x - ox) / h, az = (p.z - oz) / h, l = Math.hypot(ax, az), c = Math.hypot(this.vel.x, this.vel.z); if (l < c * 0.98) { const kk = 1 - Math.exp(-30 * h); this.vel.x = lerp(this.vel.x, ax, kk); this.vel.z = lerp(this.vel.z, az, kk) } } }
    const fl = B ? B.y : col.floor(p, this.grounded ? STEP : 0.12, 0.13)
    if (this.grounded) { if (p.y - fl > 0.36) { this.grounded = false; this.vel.y = Math.min(this.vel.y, 0) } else p.y = fl }
    else { const y = p.y + this.vel.y * dt; if (this.vel.y > 0) { const c = B ? B.y + 2.6 : col.ceiling(p, TALL); if (y + 1.62 > c) { this.vel.y = 0 } else p.y = y } else if (y <= fl) { p.y = fl; this.fallV = -this.vel.y; this.vel.y = 0; this.grounded = true; this.a.land(this.fallV); this.onLand(this.fallV) } else p.y = y }
    this.yRender = this.grounded && Math.abs(this.yRender - p.y) < 0.5 ? damp(this.yRender, p.y, 20, dt) : p.y
    if (p.y < -2 || !isFinite(p.x) || !col.within(p)) this.onLost()
  }
}
