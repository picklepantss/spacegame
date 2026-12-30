/** Everything on Perigee Lane to do with going too fast in a crate. */
import * as THREE from 'three'
import type { Game } from '../game'
import type { Perigee } from '../places/perigee'
import type { Rig } from '../gameplay/camera'
import { clamp, damp, rnd } from '../core/math'
import { Hands, Kart, Road } from './kart'
import { Bits, Mine, parts, Rider } from './crew'
import { Course, Plan } from './course'
import { Hud } from './hud'
import { Course_, Race, Result } from './race'
import { Rival, RIVALS } from './rivals'

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z)
/** the streets, as far as anything with wheels is concerned */
export class Streetwise implements Road {
  /** things put out for driving over: a middle, a way round, half a width, half a length, how high at the far end */ ramps: { p: THREE.Vector3; yaw: number; w: number; l: number; h: number; o: THREE.Object3D }[] = []; private q = V()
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
  /** is he in it? */ on = false; mine!: Mine; me!: Rider; road!: Streetwise; K!: Map<string, THREE.Object3D>; g = new THREE.Group(); private hands: Hands = { steer: 0, gas: 0, brake: false, hop: false }; private slow = 0; private dustT = 0; private trailT = 0; ready = false; hud!: Hud; race: Race | null = null; /** bottles in the crate */ fizz = 0; private cast = new Map<string, Rival>(); /** foot down before the green. Not long before */ private gasT = 0; get keen() { return this.gasT > 0 && this.gasT < 0.75 }
  constructor(public game: Game, public lane: Perigee) {}
  async load() {
    this.hud = new Hud(this.game.ui.root); this.K = await parts(); this.road = new Streetwise(this.lane); this.lane.g.add(this.g); const G = this.game, m = (this.mine = new Mine(this.K, this.road)); m.fit(G.diary.get<Bits>('kart', { moon: false, armchair: false, helm: false, oomph: false })); this.g.add(m.g); this.me = new Rider(G.player.a, m.seat)
    const at = G.diary.get<number[]>('kart.at', [-44.2, 0.2, -3.6, Math.PI]); m.place(V(at[0], at[1], at[2]), at[3]); this.ears(m, true); this.ready = true
    G.spot({ id: 'kart', kind: 'sit', verb: 'Get in', r: 1.9, on: () => this.ready && !this.on, at: () => m.pos.clone().add(V(0, 1.15, 0)), act: async () => { await this.aboard() } })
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
  /** where he left it */ note() { const m = this.mine; this.game.diary.put('kart.at', [m.pos.x, m.pos.y, m.pos.z, m.yaw].map(v => Math.round(v * 100) / 100)) }
  private eye: Rig['chase'] = null; private view() { const col = this.lane.town.col; return (this.eye = { p: this.mine.pos, yaw: this.mine.course, go: 0, boost: 0, clear: (a, b) => col.sweep(a, b, 0.16, 0.25) }) }
  /** what his hands are up to */
  steer(dt: number) {
    const G = this.game, I = G.input, h = this.hands; if (!this.on) return; const y = I.move.y, x = I.wheel, t = I.touch; h.steer = Math.sign(x) * Math.pow(Math.abs(x), t ? 1.25 : 1); h.brake = y < -0.45; h.gas = h.brake ? 0 : t ? clamp(Math.hypot(I.move.x, Math.max(0, y)) * 1.35, 0, 1) : clamp(y, 0, 1); h.hop = I.hopping; I.takeJump()
    if (this.race) { const g = h.gas > 0.5 || t; this.gasT = this.race.held ? (h.gas > 0.5 ? this.gasT + dt : 0) : this.gasT; if (this.race.over) Object.assign(h, this.race.hands(dt)); else if (this.race.held) { h.gas = 0; h.steer = 0; h.hop = false; h.brake = false } else if (g && t && !h.brake) h.gas = 1 }
    if (I.going && !this.gone && this.fizz > 0 && this.mine.bits.oomph && !this.race?.held && !this.race?.over) this.glug(); this.gone = I.going
    this.slow = !this.race && this.mine.speed < 1.2 && this.mine.grounded ? this.slow + dt : 0; if (I.takeAct() && this.slow > 0.05) { void this.ashore() }
  }
  private gone = false
  /** a bottle, for later */ sip() { this.fizz = Math.min(3, this.fizz + 1); if (this.mine.bits.oomph) this.hud.bottles(this.fizz); else { this.fizz = 0; this.mine.shove(0.7, 0.8) } document.body.classList.toggle('fizzy', this.fizz > 0) }
  /** and now's later */ private glug() { this.fizz--; this.hud.bottles(this.fizz); document.body.classList.toggle('fizzy', this.fizz > 0); this.mine.shove(1.5, 1.3); this.game.sound.act('burp') }
  async rival(id: string) { let r = this.cast.get(id); if (!r) { r = await new Rival(RIVALS[id], this.K, this.road).load(); this.cast.set(id, r); this.g.add(r.g); for (const x of r.riders) this.g.add(x.a.root); r.show(false); this.ears(r) } return r }
  /** during a race the street is for racing. Everybody's gone in to watch from the window */ private indoors: { solid: { off?: boolean }; was: boolean | undefined; hide: () => void }[] | null = null
  private clearStreet() {
    if (this.indoors) return; const L = this.lane, c = L.cast, list: { solid: { off?: boolean }; hide: () => void }[] = []; for (const n of [...L.npcs, c.scooter.pip]) if (n !== c.nino && n !== c.oort && n.card.id !== 'dough') list.push({ solid: n.solid, hide: () => { n.a.root.visible = false } })
    list.push({ solid: c.scooter.solid, hide: () => { c.scooter.g.visible = false } }, { solid: L.shuttle.solid, hide: () => { L.shuttle.g.visible = false } }); this.indoors = list.map(q => ({ ...q, was: q.solid.off })); this.game.ui.clearBarks()
  }
  private everybodyOut() { for (const q of this.indoors ?? []) q.solid.off = q.was; this.lane.cast.scooter.g.visible = this.lane.shuttle.g.visible = true; this.indoors = null }
  tidy() { if (this.indoors) for (const q of this.indoors) { q.solid.off = true; q.hide() } }
  /** the camera, all at once behind him again */ back() { const G = this.game; if (this.eye) { G.rig.ride(null, 0); G.rig.ride(this.view(), 0) } }
  /** everything it takes to have a race: somewhere to have it, somebody to have it with, and the street to itself */
  async hold(plan: Plan, ids: string[], level: number, o: { laps?: number; road?: Road } = {}): Promise<Result> {
    const G = this.game, col = this.lane.town.col, C = new Course(plan, (x, z) => col.ground(x, z)), R = await Promise.all(ids.map(i => this.rival(i))); void o; const set = new Course_(this, C); this.clearStreet(); this.tidy(); C.measure(p => { p.y = this.road.floor(p, 0.4); return this.road.clear(p, 0.5, 0.24) }); if (!this.on) await this.aboard(true); this.fizz = 0; this.hud.bottles(0, this.mine.bits.oomph); document.body.classList.remove('fizzy'); const race = (this.race = new Race(this, set, R, { level, laps: o.laps })); this.back(); await G.wait(0.6)
    const res = await race.start(); this.last = { race, set, R }; return res
  } private last: { race: Race; set: Course_; R: Rival[] } | null = null
  /** and everything it takes to have had one */
  clear() { const l = this.last; if (!l) return; l.set.away(); this.everybodyOut(); for (const r of l.R) r.show(false); this.race = null; this.last = null; this.hud.race(false); this.hud.shout(''); this.mine.u = 0; this.fizz = 0; document.body.classList.remove('fizzy') }
  before(dt: number) {
    if (!this.ready || dt <= 0) return; const G = this.game, m = this.mine, P = G.player; if (!this.on || G.mode !== 'play') { this.hands.gas = 0; this.hands.steer = 0; this.hands.hop = false; this.hands.brake = this.on }
    if (this.on || m.speed > 0.02 || !m.grounded) { m.step(dt, this.hands); this.fuss(m, dt) } m.whirr(dt)
    this.hud.update(dt); if (this.race && G.mode === 'play') this.race.step(dt)
    if (this.on) { P.pos.copy(m.pos); P.yaw = m.face; P.vel.set(0, 0, 0) }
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
