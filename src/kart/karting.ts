/** Everything on Perigee Lane to do with going too fast in a crate. */
import * as THREE from 'three'
import type { Game } from '../game'
import type { Perigee } from '../places/perigee'
import type { Rig } from '../gameplay/camera'
import { clamp, damp, rnd } from '../core/math'
import { Hands, Kart, Road } from './kart'
import { Bits, copy, Mine, parts, Rider } from './crew'
import { Course, Plan } from './course'
import { Hud } from './hud'
import { Course_, Race, Result } from './race'
import { Rival, RIVALS } from './rivals'
import { Cup } from './cup'
import { Ringroad, RING } from './ringroad'
import { wrap } from '../core/math'

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z)
/** a middle, a way round, half a width, half a length, how high at the far end */ export interface Ramp { p: THREE.Vector3; yaw: number; w: number; l: number; h: number; o: THREE.Object3D }
/** the streets, as far as anything with wheels is concerned */
export class Streetwise implements Road {
  /** things put out for driving over */ ramps: Ramp[] = []; private q = V()
  constructor(private lane: Perigee) {}
  floor(p: THREE.Vector3, step: number) {
    let y = this.lane.town.col.floor(p, step, 0.06); for (const r of this.ramps) { if (!r.o.visible) continue; const dx = p.x - r.p.x, dz = p.z - r.p.z, s = Math.sin(r.yaw), c = Math.cos(r.yaw), a = dx * s + dz * c, b = dx * c - dz * s; if (Math.abs(b) > r.w || Math.abs(a) > r.l) continue; const h = r.p.y + ((a + r.l) / (2 * r.l)) * r.h; if (h < p.y + step + 0.25 && h > y) y = h } return y
  }
  clear(p: THREE.Vector3, r: number, step: number) {
    const T = this.lane.town, x = p.x, z = p.z; let hit = T.col.resolve(p, r, 0.9, step); const g = T.col.ground(p.x, p.z); if (g > p.y + 0.34 || T.indoor(this.q.set(p.x, p.y + 0.2, p.z))) { p.x = x; p.z = z; /* somebody's front step. Straight back the way it came */ hit = true; for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2, d = 0.12 * (1 + Math.floor(i / 12)); void a; void d } } return hit
  }
  drag(p: THREE.Vector3) { void p; return 1 }
}

export class Karting {
  /** is he in it? */ on = false; mine!: Mine; me!: Rider; road!: Road & { ramps: Ramp[] }; private street!: Streetwise; private ring: Ringroad | null = null; K!: Map<string, THREE.Object3D>; g = new THREE.Group(); private hands: Hands = { steer: 0, gas: 0, brake: false, hop: false }; private slow = 0; private dustT = 0; private trailT = 0; ready = false; hud!: Hud; race: Race | null = null; cup!: Cup; /** resolves when there's something to look at */ set_: Promise<void> = Promise.resolve(); /** bottles in the crate */ fizz = 0; private cast = new Map<string, Rival>(); /** foot down before the green. Not long before */ private gasT = 0; get keen() { return this.gasT > 0 && this.gasT < 0.75 }
  constructor(public game: Game, public lane: Perigee) {}
  async load() {
    this.hud = new Hud(this.game.ui.root); this.K = await parts(); this.road = this.street = new Streetwise(this.lane); this.lane.g.add(this.g); const G = this.game, m = (this.mine = new Mine(this.K, this.road)); m.fit(G.diary.get<Bits>('kart', { moon: false, armchair: false, helm: false, oomph: false })); this.g.add(m.g); this.me = new Rider(G.player.a, m.seat)
    const at = G.diary.get<number[]>('kart.at', [-44.2, 0.2, -3.6, Math.PI]); m.place(V(at[0], at[1], at[2]), at[3]); this.ears(m, true); this.ready = true; this.cup = new Cup(this)
    G.spot({ id: 'kart', kind: 'sit', verb: 'Get in', r: 1.9, on: () => this.ready && !this.on, at: () => m.pos.clone().add(V(0, 1.15, 0)), act: async () => { await this.aboard() } }); this.cup.begin()
    return this
  }
  /** what it sounds like, and what comes off it */
  ears(k: Kart, his = false) {
    const G = this.game, S = G.sound, at = () => (his ? undefined : k.pos)
    k.onThud = (v, p) => { S.bonk(Math.min(1, v / 8), at()); if (his) { if (v > 4) G.player.mien('shocked', 0.9); for (let i = 0; i < 3; i++) G.fx.star(k.ahead(0.8).add(V(rnd(-0.4, 0.4), rnd(0.4, 0.9), rnd(-0.4, 0.4))), 0.10) } void p }
    k.onLand = v => { if (v > 2) { S.bonk(Math.min(0.5, v / 14), at()); G.fx.dust(k.pos.clone(), 5, 0.09) } }; k.onHop = () => { if (his) S.boing() }; k.onBoost = n => { S.whoosh(n, at()); if (his) G.player.a.squash.v += 1 }; k.onTrick = () => { if (his) { S.star(); this.me.cheer = 0.7 } }
  }
  /** in he gets */
  async aboard(quick = false) {
    const G = this.game, P = G.player, m = this.mine; if (this.on) return; if (!quick) { P.a.hop(); G.sound.boing(m.pos); const a = P.pos.clone(), y = P.yaw; P.held = true; await G.during(0.34, k => { P.pos.lerpVectors(a, m.pos, k); P.pos.y += Math.sin(k * Math.PI) * 0.55; P.yaw = y + (((m.yaw - y + Math.PI * 3) % (Math.PI * 2)) - Math.PI) * k }) }
    this.on = true; P.held = true; P.stride = 0; this.me.seat = m.seat; P.ride = dt => { const l = this.me.pose(m, dt); if (P.a.talking <= 0 && m.speed > 5) P.a.mood.mouth = 'grin'; return l }; m.stats.weight = 1.2; G.rig.ride(this.view(), 0.7); document.body.classList.add('driving'); G.diary.did('drove')
  }
  /** and out, on whichever side there's somewhere to stand */
  async ashore() {
    const G = this.game, P = G.player, m = this.mine, col = this.lane.town.col; if (!this.on) return; m.u = 0; m.slide = 0; const c = Math.cos(m.yaw), s = Math.sin(m.yaw); let best = m.pos.clone(), b = 1e9
    for (const [x, z] of [[1.05, 0], [-1.05, 0], [0, -1.5], [0, 1.5], [1.1, -1.1], [-1.1, -1.1]]) { const p = V(m.pos.x + c * x + s * z, m.pos.y + 0.1, m.pos.z - s * x + c * z), q = p.clone(); col.resolve(q, 0.3, 1.4, 0.35); const d = Math.hypot(q.x - p.x, q.z - p.z) + (this.lane.town.indoor(q) ? 9 : 0) + Math.abs(col.floor(q, 0.4) - m.pos.y); if (d < b - 0.05) { b = d; best = q } }
    this.on = false; P.ride = null; P.a.sit = 0; P.a.reach = {}; P.a.root.rotation.set(0, m.yaw, 0); P.held = false; P.place(best, m.yaw); P.a.hop(); G.sound.boing(); G.rig.ride(null, 0.6); document.body.classList.remove('driving'); G.sound.motor(0, 0, 0); this.note()
  }
  /** back outside his own front door, and no more said about it */ homeward() { this.mine.place(V(-44.2, 0.3, -3.6), Math.PI); this.back(); this.note() }
  /** where he left it */ note() { const m = this.mine; this.game.diary.put('kart.at', [m.pos.x, m.pos.y, m.pos.z, m.yaw].map(v => Math.round(v * 100) / 100)) }
  private eye: Rig['chase'] = null; private view() { const col = this.lane.town.col; return (this.eye = { p: this.mine.pos, yaw: this.mine.course, go: 0, boost: 0, clear: (a, b) => col.sweep(a, b, 0.16, 0.25) }) }
  /** what his hands are up to */
  steer(dt: number) {
    const G = this.game, I = G.input, h = this.hands; if (!this.on) return; const y = I.move.y, x = I.wheel, t = I.touch; h.steer = Math.sign(x) * Math.pow(Math.abs(x), t ? 1.25 : 1); h.brake = y < -0.45; h.gas = h.brake ? 0 : t ? clamp(Math.hypot(I.move.x, Math.max(0, y)) * 1.35, 0, 1) : clamp(y, 0, 1); h.hop = I.hopping; I.takeJump()
    if (this.race) { const g = h.gas > 0.5 || t; this.gasT = this.race.held ? (h.gas > 0.5 ? this.gasT + dt : 0) : this.gasT; if (this.race.over) Object.assign(h, this.race.hands(dt)); else if (this.race.held) { h.gas = 0; h.steer = 0; h.hop = false; h.brake = false } else if (g && t && !h.brake) h.gas = 1 }
    if (this.race?.phase === 'go') this.guide(h)
    /* nose against something: he backs off and points it where you were pointing, without being asked */ if (this.backing > 0 && !h.brake) { this.backing -= dt; h.steer = -Math.sign(h.steer || this.backWay); h.gas = 0; h.brake = true; h.hop = false }
    if (I.going && !this.gone && this.fizz > 0 && this.mine.bits.oomph && !this.race?.held && !this.race?.over) this.glug(); this.gone = I.going
    this.slow = !this.race && this.mine.speed < 1.2 && this.mine.grounded ? this.slow + dt : 0; if (I.takeAct() && this.slow > 0.05) { void this.ashore() }
  }
  private gone = false
  /** a hand on the wheel. You'd only notice if it wasn't there: nothing in the middle of the road, more and more towards the edge of it, and never while he's sliding on purpose */
  private guide(h: Hands) {
    const R = this.race!, C = R.course, m = this.mine, s = R.me.s; if (m.slide || !m.grounded || m.u < 1) return; const look = 2.0 + m.speed * 0.34, x = C.find(m.pos, s).x, to = C.at(s + look, C.within(s + look, x)), err = wrap(Math.atan2(to.x - m.pos.x, to.z - m.pos.z) - m.yaw), out = C.within(s + look * 0.6, x) === x ? 0 : 1, want = clamp(-err * 2.6, -1, 1), k = clamp((Math.abs(err) - 0.10) * 1.5, 0, 0.62) + out * 0.12; h.steer = clamp(h.steer * (1 - k * 0.75) + want * Math.min(0.85, k * 1.35), -1, 1)
  }
  /** a bottle, for later */ sip() { this.fizz = Math.min(3, this.fizz + 1); if (this.mine.bits.oomph) this.hud.bottles(this.fizz); else { this.fizz = 0; this.mine.shove(0.7, 0.8) } document.body.classList.toggle('fizzy', this.fizz > 0) }
  /** and now's later */ private glug() { this.fizz--; this.hud.bottles(this.fizz); document.body.classList.toggle('fizzy', this.fizz > 0); this.mine.shove(1.5, 1.3); this.game.sound.act('burp') }
  async rival(id: string) { let r = this.cast.get(id); if (!r) { r = await new Rival(RIVALS[id], this.K, this.road).load(); this.cast.set(id, r); this.g.add(r.g); for (const x of r.riders) this.g.add(x.a.root); r.show(false); this.ears(r) } return r }
  /** during a race the street is for racing. Everybody's gone in to watch from the window */ private indoors: { solid: { off?: boolean }; was: boolean | undefined; hide: () => void }[] | null = null
  private clearStreet() {
    if (this.indoors) return; const L = this.lane, c = L.cast, list: { solid: { off?: boolean }; hide: () => void }[] = []; for (const n of [...L.npcs, c.scooter.pip]) if (n !== c.nino && n !== c.oort && n.card.id !== 'dough') list.push({ solid: n.solid, hide: () => { n.a.root.visible = false } })
    list.push({ solid: c.scooter.solid, hide: () => { c.scooter.g.visible = false } }, { solid: L.shuttle.solid, hide: () => { L.shuttle.g.visible = false } }); this.indoors = list.map(q => ({ ...q, was: q.solid.off })); this.game.ui.clearBarks()
  }
  private everybodyOut() { for (const q of this.indoors ?? []) q.solid.off = q.was; this.lane.cast.scooter.g.visible = this.lane.shuttle.g.visible = true; this.indoors = null }
  // ---------------------------------------------------------------- people who've turned up in theirs
  private parked = new Map<Rival, { to: THREE.Vector3; yaw: number; hands: Hands; t: number }>()
  /** wait here, facing that way */
  async park(id: string, p: THREE.Vector3, yaw: number) { const r = await this.rival(id); if (this.race) return r; const seen = r.g.visible && this.parked.has(r) && r.pos.distanceTo(p) < 40; if (!seen) { r.place(p, yaw); r.show(true) } this.parked.set(r, { to: p.clone(), yaw, hands: { steer: 0, gas: 0, brake: false, hop: false }, t: 0 }); return r }
  /** come along too, for a bit */
  async trail(id: string) { const m = this.mine, p = m.ahead(-2.4).add(V(Math.cos(m.yaw) * 1.3, 0, -Math.sin(m.yaw) * 1.3)); this.road.clear(p, 0.6, 0.24); const r = await this.park(id, p, m.yaw); r.place(p, m.yaw) }
  unpark() { for (const r of this.parked.keys()) r.show(false); this.parked.clear() }
  private waiting(dt: number) {
    for (const [r, w] of this.parked) { const h = w.hands, dx = w.to.x - r.pos.x, dz = w.to.z - r.pos.z, d = Math.hypot(dx, dz); w.t += dt; const e = wrap(Math.atan2(dx, dz) - r.yaw); h.brake = false; if (d > 0.9 && w.t < 9) { h.steer = clamp(-e * 2.4, -1, 1); h.gas = Math.min(1, d * 0.3) * (Math.abs(e) > 1.4 ? 0.4 : 1) } else { h.steer = 0; h.gas = 0; h.brake = r.u > 0.3; if (Math.abs(r.u) < 0.4) { r.u = 0; r.yaw += clamp(wrap(w.yaw - r.yaw), -dt * 1.5, dt * 1.5); r.course = r.yaw } if (w.t > 9) w.to.copy(r.pos) } const far = r.pos.distanceTo(this.game.rig.cam.position) > 55; if (far) continue; r.step(dt, h); r.act(dt); if (this.mine.meet(r) > 1.2) { this.game.sound.bonk(0.5); if (Math.random() < 0.7) void this.cup.talk([[r.spec.id, r.line('bump'), 'shocked']]) } }
  }
  /** is there enough going on already? */ get taken() { return !!this.race || this.cup?.busy || this.parked.size > 0 }
  /** is this somebody who's currently somewhere else, in a kart? */ twin(n: unknown) { return this.away_.has(n) } private away_ = new Set<unknown>()
  /** nobody's in two places at once */
  private elsewhere() { this.away_.clear(); const L = this.lane, c = L.cast, out = (...a: { a: { root: THREE.Object3D }; solid: { off?: boolean } }[]) => { for (const n of a) { n.a.root.visible = false; this.away_.add(n) } }; for (const r of this.parked.keys()) { const i = r.spec.id; if (i === 'early') out(L.street.early); else if (i === 'nib') out(c.nib); else if (i === 'duo') out(c.bench.plunk, c.bench.iris); else if (i === 'vander') out(c.vander, c.gerald) } }
  /** he's got a shelf for this */ trophy(on: boolean) { if (on === !!this.gold) return; if (on) { const o = (this.gold = copy(this.K, 'cup', 0.62)); o.position.set(0.30, 0.42, 0.52); this.mine.body.add(o) } else { this.gold!.removeFromParent(); this.gold = null } } private gold: THREE.Object3D | null = null
  async ringroad(who: string[], level: number, laps: number): Promise<Result> { return this.hold(RING, who, level, { laps }) }
  /** which road everybody's on */ private onto(r: Road & { ramps: Ramp[] }) { this.road = r; this.mine.road = r; for (const k of this.cast.values()) k.road = r }
  tidy(dt = 0) { if (!this.ready) return; this.game.ui.shy = this.hud.shy; this.elsewhere(); this.cup.loaf(dt); if (this.indoors) for (const q of this.indoors) { q.solid.off = true; q.hide() } }
  /** the camera, all at once behind him again */ back() { const G = this.game; if (this.eye) { G.rig.ride(null, 0); G.rig.ride(this.view(), 0) } }
  /** everything it takes to have a race: somewhere to have it, somebody to have it with, and the street to itself */
  async hold(plan: Plan, ids: string[], level: number, o: { laps?: number } = {}): Promise<Result> {
    let shown = () => {}; this.set_ = new Promise<void>(ok => (shown = ok))
    const G = this.game, col = this.lane.town.col, out = plan === RING, C = out ? (this.ring ??= new Ringroad(this)).C : new Course(plan, (x, z) => col.ground(x, z)), R = await Promise.all(ids.map(i => this.rival(i))); this.home = [this.mine.pos.clone(), this.mine.yaw]; if (out) { this.onto(this.ring!); this.g.add(this.ring!.g); G.space.aloft(true) } const set = new Course_(this, C); this.clearStreet(); this.lane.about?.clear(true); this.lane.wakes?.clear(true); this.tidy(); if (!out) C.measure(p => { p.y = this.road.floor(p, 0.4); return this.road.clear(p, 0.5, 0.24) }); if (!this.on) await this.aboard(true); this.fizz = 0; this.hud.bottles(0, this.mine.bits.oomph); document.body.classList.remove('fizzy'); const race = (this.race = new Race(this, set, R, { level, laps: o.laps })); this.back(); shown(); await G.wait(0.9)
    const res = await race.start(); this.last = { race, set, R }; return res
  } private last: { race: Race; set: Course_; R: Rival[] } | null = null; private home: [THREE.Vector3, number] = [V(), 0]
  /** and everything it takes to have had one */
  clear() { const l = this.last; if (!l) return; this.lane.about?.clear(false); this.lane.wakes?.clear(false); l.set.away(); if (this.road !== this.street) { this.onto(this.street); this.ring!.g.removeFromParent(); this.game.space.aloft(false); this.mine.place(this.home[0], this.home[1]); this.back() } this.everybodyOut(); for (const r of l.R) r.show(false); this.race = null; this.last = null; this.hud.race(false); this.hud.shout(''); this.mine.u = 0; this.fizz = 0; document.body.classList.remove('fizzy') }
  before(dt: number) {
    if (!this.ready || dt <= 0) return; const G = this.game, m = this.mine, P = G.player; if (!this.on || G.mode !== 'play') { this.hands.gas = 0; this.hands.steer = 0; this.hands.hop = false; this.hands.brake = this.on }
    if (this.on || m.speed > 0.02 || !m.grounded) { m.step(dt, this.hands); this.fuss(m, dt) } m.whirr(dt)
    this.hud.update(dt); this.waiting(dt); if (this.race && G.mode === 'play') this.race.step(dt); if (this.road === this.ring && this.ring) this.ring.update(dt, [this.mine, ...this.cast.values()]); this.cup.update(dt)
    if (this.on && G.mode === 'play') this.freed(dt)
    if (this.on) { P.pos.copy(m.pos); P.yaw = m.face; P.vel.set(0, 0, 0) }
  }
  /** foot down and going nowhere: back to the last place that worked */ private good: [THREE.Vector3, number][] = []; private jam = 0; private goodT = 0; private backing = 0; private backWay = 1; private nudges = 0; private nose = 0; private spot = V()
  private freed(dt: number) {
    const m = this.mine; this.goodT -= dt; if (this.goodT < 0 && m.grounded && m.speed > 3) { this.goodT = 0.8; this.good.push([m.pos.clone(), m.course]); if (this.good.length > 5) this.good.shift() }
    const racing = this.race?.phase === 'go', trying = racing && this.game.input.touch ? !this.hands.brake : this.hands.gas > 0.5; if (!trying && this.backing <= 0) { this.jam = 0; this.spot.copy(m.pos) } else if (Math.hypot(this.spot.x - m.pos.x, this.spot.z - m.pos.z) > 1.3) { this.jam = 0; this.spot.copy(m.pos) } else this.jam += dt; /* it isn't whether the wheels are going round, it's whether he's got anywhere */ if (this.jam < (racing ? 1.9 : 3.2)) { if (this.backing > 0) return; if (m.speed > 2.5) this.nudges = 0; this.nose = trying && m.u < 0.9 ? this.nose + dt : 0; if (this.nose > 0.45 && this.nudges < 3) { this.nose = 0; this.nudges++; this.backing = 0.75; const s = this.hands.steer; this.backWay = Math.abs(s) > 0.1 ? Math.sign(s) : this.backWay * -1 } return } this.backing = 0; this.nudges = 0; this.jam = 0; if (racing) return this.race!.rescue(); if (!this.good.length) return; const [p, y] = this.good.shift()!; m.place(p, y); m.ghost = 1; this.game.sound.boing(); this.back()
  }
  /** after everybody's been posed */
  after(dt: number) {
    if (!this.on || !this.eye) return; const G = this.game, m = this.mine, e = this.eye; this.me.sit(m); e.yaw = m.u < -0.3 ? m.yaw : m.course; e.go = m.speed / 9.5; e.boost = Math.min(1, m.boost * 2); G.sound.motor(m.speed / 10, m.bits.oomph ? 1 : 0.35, m.slide ? 1 : 0); void dt
  }
  /** dust, sparks, puffs */
  fuss(m: Kart, dt: number) {
    if (m !== this.mine && (m.pos.distanceToSquared(this.mine.pos) > 400 || Math.random() < 0.5)) return; const G = this.game, s = Math.sin(m.face), c = Math.cos(m.face), at = (x: number, y: number, z: number) => V(m.pos.x + c * x + s * z, m.pos.y + y, m.pos.z - s * x + c * z), back = V(-Math.sin(m.course), 0.2, -Math.cos(m.course)); this.dustT -= dt; this.trailT -= dt
    if (m.slide && m.grounded && this.dustT < 0) { this.dustT = 0.035; const col = m.charge > 1.9 ? '#ff7fb0' : m.charge > 0.85 ? '#7ff0dc' : '#efe2cf', big = m.charge > 0.85; for (const x of [0.46, -0.46]) G.fx.add(big ? 'star' : 'puff', at(x, 0.10, -0.5), { v: back.clone().multiplyScalar(1.6).add(V(rnd(-0.6, 0.6), rnd(0.4, 1.4), rnd(-0.6, 0.6))), drag: 3, g: big ? 4 : 0, life: big ? 0.35 : 0.5, size: big ? 0.075 : 0.09, grow: big ? 0 : 0.12, spin: 4, col }) }
    if (m.boost > 0 && this.trailT < 0) { this.trailT = 0.03; for (const x of [0.27, -0.27]) G.fx.add('puff', at(x, 0.72, -1.05), { v: back.clone().multiplyScalar(3).add(V(0, rnd(0.2, 0.8), 0)), drag: 3, life: 0.35, size: 0.10, grow: 0.10, col: Math.random() < 0.5 ? '#ffc64d' : '#ff9a55' }) }
  }
}
