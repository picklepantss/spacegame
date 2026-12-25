/**
 * An evening at Saturnino's: everybody in their places, everybody who works there on their feet, and the food going the right way more often than not.
 * One evening is seven o'clock and one is nearly closing. It's the same people. That's the point of them.
 */
import * as THREE from 'three'
import type { Script } from '../acting/director'
import type { Emotion } from '../acting/expressions'
import type { Gesture } from '../acting/clips'
import { Known } from '../characters/known'
import { CARDS, Nino } from '../characters/cast'
import type { Ctx } from '../characters/npc'
import { Verbatim } from '../characters/verbatim'
import { choose, clamp, damp, rnd, wrap } from '../core/math'
import type { Game } from '../game'
import { eats, Guest, Layer, Party, sips, waits } from '../life/party'
import { Dish, Hand, House, Says, Service, Spread, Table } from '../life/service'
import type { Perigee } from '../places/perigee'
import { kindOf } from '../render/crowd'
import type { Thing } from '../render/things'
import type { Solid } from '../world/collide'
import type { Upstairs } from '../world/upstairs'
import { cast } from './folk'
import { ASKS, Booth, FULL, LANDS, LATE, NAMES, NIGHT, NINO, PEOPLE, STILL, TAKES, THANKS } from './sat-cast'

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), TAU = Math.PI * 2, KITCHEN = [0.4, -2.6] as const
/** seven o'clock, or nearly closing */
export type Hour = 'full' | 'late'
/** how high the tables are, off the floor they're bolted to */
const TOPS = { booth: 0.865, two: 0.775, long: 0.806, odd: 0.835 }
/** people who are together, and where to listen from */
export interface Sit { id: string; party: Party; who: Guest[]; ring: boolean; mid: THREE.Vector3; at: THREE.Vector3; table: Table | null; d: number; cup: Thing | null; keep: Set<Guest> }
export type Friend = 'early' | 'iris' | 'pip' | 'plunk'
/** which seat in booth seven, and how they sit in it */
const PALS: Record<Friend, { k: number; pad: number; back: number; spread: number; swing: number; hz: number; wave?: OscillatorType }> = {
  early: { k: 1, pad: 0.075, back: 0.02, spread: 0.08, swing: 0.3, hz: 315, wave: 'square' }, iris: { k: 2, pad: 0.075, back: 0.02, spread: 0.07, swing: 0.3, hz: 270 }, pip: { k: 3, pad: 0.10, back: 0.04, spread: 0.07, swing: 1, hz: 430 }, plunk: { k: 4, pad: 0.16, back: 0.10, spread: 0.12, swing: 0.5, hz: 118, wave: 'sawtooth' },
}

export class Evening {
  by = new Map<string, Guest>(); sits: Sit[] = []; pals = {} as Record<Friend, Guest>; bodies = {} as Record<Friend, Known>; hands: Record<string, Hand> = {}; nino!: Nino; verbatim = new Verbatim(); /** what's on the tables */ top: Spread; /** what's on the pass */ hatch = new Spread(null); /** anything else, anywhere */ loose = new Spread(null); service: Service; hour: Hour | null = null; ready = false
  /** something is happening, and it isn't supper */ busy = 0; private quiet = 0; private look = 0; private solids: Solid[] = []; private hum = 0; private who: { p: THREE.Vector3 }[] = []
  constructor(private G: Game, private L: Perigee, private U: Upstairs) { this.top = new Spread(U.ring); this.service = new Service(this.house()) }
  get you() { return this.G.player }
  /** he's sat down with them. While he has, nobody else's conversation is any of his business, except whoever's in here */ dining = false; heard: Set<Guest> | null = null
  /** is anybody in a position to listen? */ private get open() { const m = this.G.mode; return m === 'play' || m === 'title' || ((this.dining || this.word) && m === 'talk') } /** he's having a word with somebody, standing up */ word = false

  async load() {
    const { L, G } = this, slow = () => new Promise<void>(ok => setTimeout(ok, 8)); await L.crowd.things.load(); await Promise.all([...new Set(Object.values(PEOPLE).map(p => p.kind))].map(kindOf)); let n = 0
    for (const [id, p] of Object.entries(PEOPLE)) { const g = await cast(p); g.e.shown = false; this.by.set(id, g); if (++n % 4 === 0) await slow() }
    for (const k of Object.keys(PALS) as Friend[]) { const o = PALS[k], b = (this.bodies[k] = await new Known(o.pad, o.back, o.spread).load(k)), g = (this.pals[k] = new Guest(b.extra, k, { hz: o.hz, wave: o.wave })); if (k === 'early') { b.size = 1.05; b.root.scale.setScalar(1.05) } g.layer = waits(); b.shown = false; this.U.g.add(b.root); L.crowd.laid.add(b.lay); await slow() }
    for (const id of ['lumley', 'dibs', 'mabel', 'ledger', 'basil']) { const g = this.by.get(id)!; this.hands[id] = new Hand(id, g, this.way, { v: id === 'dibs' ? 1.75 : id === 'mabel' ? 1.45 : 1.12, four: id === 'mabel', sway: id === 'dibs' ? 2.4 : 1 }) }
    this.nino = new Nino(G.bits.get('disc')!.clone()); await this.nino.load(); this.nino.personality('nino'); this.nino.away = true; this.nino.a.root.visible = false; this.U.g.add(this.nino.a.root, this.disc = (this.nino as unknown as { disc: THREE.Object3D }).disc); this.disc.visible = false; await this.verbatim.load(); this.U.g.add(this.verbatim.root); L.crowd.laid.add(this.verbatim.lay)
    for (const g of [...this.by.values()]) L.crowd.join(g.e); for (const s of [this.top, this.hatch, this.loose]) L.crowd.laid.add(s.draw); this.ready = true; return this
  }
  private disc!: THREE.Object3D

  // ---------------------------------------------------------------- places, please
  /** so many out from the middle of the room, and at such a bearing. South is the way in */
  mid(x: number, z: number, y = 0) { const c = this.U.c; return V(c.x + x, c.y + y, c.z + z) }
  /** onto a chair that's going round */
  seat(g: Guest, slot: number, k: number, top: number) {
    const U = this.U, c = (U.data.ring.seats as { p: number[]; yaw: number; slot: number; k: number; fit?: string }[]).find(q => q.slot === slot && q.k === k)!, q = V(c.p[0], 0, c.p[2]), f = U.podium(q), r = g.e.root, small = clamp((0.80 - g.e.size) * 0.55, 0, 0.20); U.out(q, r.position); r.position.y = U.y + f; r.rotation.y = c.yaw + U.a
    if (c.fit === 'tub') { r.position.y += 0.10; g.e.perch(0) } else g.e.perch(c.p[1] - f + (c.fit ? 0 : small), { swing: g.kid ? 1 : 0.1, spread: 0.08, knee: c.fit === 'perch' ? 0.1 : 0.02 }); g.top = top - f; U.riders.add(r); return V(c.p[0], 0, c.p[2])
  }
  /** and onto one that isn't */
  private sit(g: Guest, c: { p: number[]; yaw: number }, top = 0) { const U = this.U, r = g.e.root; r.position.set(c.p[0], U.y, c.p[2]); r.rotation.y = c.yaw; g.e.perch(c.p[1] - U.y, { swing: g.kid ? 1 : 0.1, spread: 0.08 }); g.top = top; U.riders.delete(r) }
  private gather(id: string, who: Guest[], o: ConstructorParameters<typeof Party>[1], ring: boolean): Sit {
    const mid = V(); for (const g of who) mid.add(g.e.root.position); mid.divideScalar(who.length); mid.y += 0.9; const party = new Party(who, o), S: Sit = { id, party, who, ring, mid: ring ? this.U.back(mid) : mid, at: mid.clone(), table: null, d: 99, cup: null, keep: new Set() }
    party.ears = { near: 0, face: null, say: (g, s, secs) => this.bubble(g, s, secs), hum: (g, k) => { if (!this.open || this.quiet > 0 || g.face.distanceTo(this.you.pos) > 7) return; this.quiet = 0.24; this.G.sound.chat(g.voice.hz * (0.8 + 0.3 * k), g.voice.wave ?? 'triangle', g.face) } }; this.sits.push(S); return S
  }
  private bubble(g: Guest, s: string, secs: number) { if (!this.open || (this.heard && !this.heard.has(g))) return; this.talk(g, () => V(g.face.x, g.face.y + 0.42 * Math.max(0.6, g.e.size), g.face.z), s, secs, g.voice.hz, g.voice.wave) }
  /** words, over somebody's head */
  talk(who: object, at: () => THREE.Vector3, s: string, secs: number, hz: number, wave?: OscillatorType) { const G = this.G; G.ui.bark(who, at, s, secs, this.dining); if (G.mode !== 'title') G.sound.blip(hz, wave, at()) }
  /** how well he can hear that from there */
  near(p: THREE.Vector3, r = 8) { return this.U.in && this.open ? clamp(1.3 - this.you.pos.distanceTo(p) / r, 0, 1) : 0 }
  /** something's on that nobody would dream of talking over, for this many seconds */ hushed = 0
  /** somebody who works here says something. Returns how long it takes, or 0 if there was no point */
  say(g: Guest, s: string, e: Emotion = 'neutral', act?: Gesture, r = 8) {
    const secs = 0.45 + s.length * 0.052, k = this.hushed > 0 || (this.heard && !this.heard.has(g)) ? 0 : this.near(g.face, r); if (k <= 0.02 || (k < 0.75 && this.G.ui.voices > 2)) return 0; g.perf.say(s, e, 1); if (act) g.perf.brief(act, { pri: 3 }); g.e.talking = secs; g.perf.after(secs, () => g.perf.hush()); this.bubble(g, s, secs + 1.0); return secs
  }

  /** whoever's in at this hour, wherever they'd got to */
  set(hour: Hour) {
    if (!this.ready) { this.hour = null; return } this.hour = hour; const U = this.U, S = this.service, few = this.G.input.touch || this.G.settings.quality === 'Low'; for (const s of this.sits) s.party.dir.cancel(); this.sits = []; S.reset(); this.top.clear(); this.hatch.clear(); this.loose.clear(); for (const g of [...this.by.values(), ...Object.values(this.pals)]) { g.e.shown = false; U.riders.delete(g.e.root); g.lean = g.cheers = 0; g.asleep = false; g.e.talking = 0; g.perf.settle() } this.verbatim.away = true; U.riders.delete(this.verbatim.root)
    const plan = hour === 'full' ? FULL : LATE, still = hour === 'full' ? STILL : NIGHT; for (const [id, b] of Object.entries(plan)) { if (few && b.spare) continue; this.table(id, b) }
    for (const [id, b] of Object.entries(still)) { const from = U.data[b.where] as { p: number[]; yaw: number }[], who = b.who.map((w, i) => { const g = this.by.get(w)!; g.e.shown = true; this.sit(g, from[b.seats[i]], b.where === 'stools' ? 1.05 : b.where === 'small' ? 0.49 : 0); return g }); this.gather(id, who, b.o, false) }
    // booth seven's always booth seven
    const pals = (hour === 'full' ? ['early', 'iris', 'pip', 'plunk'] : ['early']) as Friend[], in7 = pals.map(k => { const g = this.pals[k]; g.e.shown = true; this.seat(g, 7, PALS[k].k, TOPS.booth); this.bodies[k].perch(this.bodies[k].seat.h - PALS[k].pad, { swing: PALS[k].swing, spread: PALS[k].spread, back: PALS[k].back }); return g }); this.seven = this.gather('seven', in7, { gap: [1.5, 4], bits: { quiet: 1.2, row: 0.6, toast: 0.1 } }, true); for (const g of in7) { this.cup(g, 'glass', 7); g.layer = waits() } if (hour === 'late') this.top.put('candle', U.place(7, 0.05, 0, TOPS.booth))
    // everybody who's paid to be here
    const H = this.hands, on = (id: string, x: number, z: number, yaw: number, job = '') => { const h = H[id]; h.off = false; h.job = job; h.at(this.mid(x, z), yaw); h.g.e.perch(0); h.g.e.shown = true; h.g.top = 0; h.take(); U.riders.add(h.g.e.root); return h }
    S.hands = []; if (hour === 'full') { S.pace = 1; for (const [id, x, z, y] of [['lumley', -1.7, 1.0, 2.6], ['dibs', -0.3, 1.45, 3.1], ['mabel', 1.1, 1.4, 3.4]] as const) S.hands.push(on(id, x, z, y)) } else { S.pace = 2; H.lumley.off = H.mabel.off = true; on('dibs', -2.0, 5.55, 0.3, 'off') }
    on('ledger', -3.28, 3.42, 1.01, 'off'); on('basil', KITCHEN[0] - 0.4, KITCHEN[1] - 2.25, Math.PI, 'off'); H.basil.idle = polishes(); H.ledger.idle = writes(); H.lumley.idle = droops(); H.dibs.idle = bobs(); H.mabel.idle = folds()
    const n = this.nino; n.away = hour === 'late'; n.put(this.U.c.x + 0.17, this.U.y + 0.10, this.U.c.z - 0.36, 0); n.home = 0; n.a.root.visible = !n.away; this.disc.visible = !n.away; const v = this.verbatim; v.away = false; v.at(this.mid(-4.6, 0.9), 0.6); v.tray = 'drinks'; v.mood = 'plain'; U.riders.add(v.root)
    this.busy = 6; this.began = 0; for (const g of [...this.by.values()]) if (g.e.shown) g.e.tick(0.05); this.lamps(1)
  } seven!: Sit; began = 0; /** he's at the counter, not the table */ bar = false
  /** a table, and everybody at it */
  private table(id: string, b: Booth) {
    const U = this.U, kind = (U.data.ring.slots as { kind: keyof typeof TOPS }[])[b.slot].kind, h = TOPS[kind], along = kind === 'two' ? (b.seats[0] < 2 ? 1.10 : -1.10) : kind === 'odd' ? 0.35 : 0, out = kind === 'two' ? 0.92 : 0, who = b.who.map((w, i) => { const g = this.by.get(w)!; g.e.shown = true; this.seat(g, b.slot, b.seats[i], kind === 'odd' && i === 0 ? 1.15 : h); return g }), s = this.gather(id, who, b.o, true), mid = kind === 'long' ? long(2.468) : U.place(b.slot, out, along, h); s.cup = b.cup ?? null
    for (const w of b.keep ?? []) { const g = this.by.get(w); if (g) s.keep.add(g) } for (const g of who) if (!s.keep.has(g)) { g.layer = waits(); g.e.held = [] } if (b.cup) for (const g of who) this.cup(g, b.cup, b.slot)
    const T: Table = { id, num: (U.data.ring.slots as { num: number }[])[b.slot].num || b.slot, party: s.party, who, own: [], mid, stand: () => { const q = kind === 'long' ? U.out(polar(2.36, 8.50)) : U.out(U.place(b.slot, kind === 'two' ? 0.10 : kind === 'odd' ? -1.0 : -1.16, kind === 'odd' ? -0.1 : along)); return q }, centre: () => U.out(mid.clone().setY(0)), spread: this.top, likes: b.likes, by: b.by, state: 'idle', t: 0, served: [], dirty: [] }; s.table = T
    if (b.on) { this.service.lay(T, b.on); if (b.on === 'cake') { this.flames = this.top.put('flames', mid); T.served.push(this.flames) } } for (const [what, x, z, k] of b.also ?? []) { const q = kind === 'long' ? polar(2.468 + x, 9.92 + z) : U.place(b.slot, out + z, along + x); this.top.put(what, q.setY(h), { k: k ?? 1 }) } if (kind === 'long') for (const [a, w] of [[2.26, 'pizza2'], [2.66, 'bread'], [2.20, 'jug'], [2.74, 'pizza5']] as const) this.top.put(w, polar(a, 9.90).setY(h))
    if (b.self) { this.dine(s, b.on ?? null); return } this.service.tables.push(T); if (b.on) this.service.eat(T, rnd(6, 170)); else this.service.hungry(T, rnd(3, 20))
  } flames: Dish | null = null
  /** at their elbow, where they'll knock it over */
  private cup(g: Guest, what: Thing, slot: number) { const U = this.U, q = U.back(g.e.root.position), kind = (U.data.ring.slots as { kind: keyof typeof TOPS }[])[slot].kind, y = g.top + (g.e.root.position.y - U.y), f = g.e.root.rotation.y - U.a, d = kind === 'two' ? 0.42 : kind === 'long' ? 0.66 : 0.56; this.top.put(what, V(q.x + Math.sin(f) * d - Math.cos(f) * 0.15, y, q.z + Math.cos(f) * d + Math.sin(f) * 0.15)) }
  /** forks up, or forks down */
  dine(s: Sit, what: Thing | null) {
    const slice = !!what && /^(pizza|margherita)/.test(what); for (const g of s.who) { if (s.keep.has(g)) continue; if (what) { g.layer = eats({ with: slice ? 'slice' : 'fork', every: g.kid ? [2.4, 6] : [3.4, 8] }); g.has(slice ? 'slice' : 'fork', 'handR') } else if (s.cup && Math.random() < 0.4) { g.layer = sips(false, [5, 12]); g.has(s.cup, 'handR', { level: true, at: [0, -0.055, 0.02] }) } else { g.layer = waits(); g.e.held = [] } }
  }

  // ---------------------------------------------------------------- how it's run
  private house(): House {
    const K = (a: number, r: number, y: number) => () => this.mid(KITCHEN[0] + Math.cos(a) * r, KITCHEN[1] - Math.sin(a) * r, y), D = Math.PI / 180, spots: Record<string, () => THREE.Vector3> = { lumley: K(-118 * D, 4.02, 0), dibs: K(-97 * D, 4.02, 0), mabel: K(-77 * D, 4.02, 0) }, U = this.U, E = this
    return {
      pass: h => (spots[h.id] ?? spots.dibs)(), get out() { return (E.shelf ??= [-128, -114, -88, -74].map(a => K(a * D, 3.30, 1.05)())) }, hatch: this.hatch, asks: ASKS, takes: TAKES, lands: LANDS, thanks: THANKS, say: (g, s, e, a) => this.say(g, s, e, a), sound: (w, p) => { if (this.near(p, 11) > 0) this.G.sound.act(w === 'put' ? 'tap' : w === 'clear' ? 'clink' : w === 'pop' ? 'pop' : 'tap', p) },
      call: (t, h) => { this.say(h.g, NAMES[t.what] ?? 'One of THOSE!', 'neutral', undefined, 10); h.g.perf.after(1.3, () => { if (!this.nino.away && Math.random() < 0.6) this.shout(...choose(NINO)) }) },
      ready: t => { if (this.near(U.at('satbell'), 13) > 0) this.G.sound.ding(U.at('satbell')); if (!this.nino.away && Math.random() < 0.45) this.shout(choose([`Table ${t.table.num}! It is WAITING!`, 'ORDER! ORDER!', `${t.table.num}! And tell them who MADE it!`]), 'proud', 'point') },
      change: T => { const s = this.sits.find(x => x.table === T); if (s) this.dine(s, T.state === 'eating' ? T.served[0]?.what ?? null : null) },
    }
  } shelf: THREE.Vector3[] | null = null
  /** Nino, to the room */
  shout(s: string, e: Emotion = 'neutral', act?: Gesture) { const n = this.nino, G = this.G; if (n.away || this.dining || this.hushed > 0 || this.near(n.pos, 10) <= 0 || G.ui.voices > 2) return; n.perf?.say(s, e, 1.1); if (act) n.perf?.brief(act, { pri: 3 }); G.bark(n, s, 0.9 + s.length * 0.05); n.perf?.after(0.8 + s.length * 0.05, () => { n.perf?.hush(); n.perf?.settle() }) }

  /** out by the organ or out by the crayons, then keep to the edge of the carpet, then in */
  way = (from: THREE.Vector3, to: () => THREE.Vector3) => {
    const U = this.U, c = U.c, ang = (p: THREE.Vector3) => Math.atan2(-(p.z - c.z), p.x - c.x), rad = (p: THREE.Vector3) => Math.hypot(p.x - c.x, p.z - c.z), W = [this.mid(-2.6, 1.55), this.mid(-5.0, 1.55), this.mid(-7.35, 1.6)], E = [this.mid(1.7, 2.1), this.mid(3.9, 2.95), this.mid(5.5, 3.75), this.mid(6.35, 4.35)], q0 = to(), inA = rad(from) < 6.7, inB = rad(q0) < 6.7, legs: ((p: THREE.Vector3) => THREE.Vector3 | null)[] = []
    const via = (L: THREE.Vector3[]) => { for (const w of L) { let last = 1e9; legs.push(p => { const d = Math.hypot(w.x - p.x, w.z - p.z), past = d > last + 0.02 && d < 0.7; last = Math.min(last, d); return d < 0.42 || past ? null : w }) } }
    const round = (a0: number, end: () => number) => { const d0 = wrap(end() - a0), s = Math.sign(d0) || 1, R = s > 0 ? 7.42 : 7.86, o = V(); legs.push(p => { const a = ang(p); let d = wrap(end() - a) * s; if (d < -1.2) d += TAU; if (d < 0.13) return null; const n = a + s * Math.min(d, 0.34); return o.set(c.x + Math.cos(n) * R, c.y, c.z - Math.sin(n) * R) }) }
    const aw = ang(W[2]), ae = ang(E[3]), len = (door: THREE.Vector3[], p: THREE.Vector3, a: number) => door[0].distanceTo(p) + Math.abs(wrap(a - ang(door[door.length - 1]))) * 7.6; if (inA && inB) { if ((from.x - c.x) * (q0.x - c.x) < 0 && Math.min(from.z, q0.z) - c.z < 1.0) via([this.mid(0, 1.9)]); return legs }
    if (!inA && !inB) { round(ang(from), () => ang(to())); return legs } if (inA) { const west = len(W, from, ang(q0)) < len(E, from, ang(q0)); via(west ? W : E); round(west ? aw : ae, () => ang(to())); return legs } const west = len(W, q0, ang(from)) < len(E, q0, ang(from)); round(ang(from), () => (west ? aw : ae)); via([...(west ? W : E)].reverse()); return legs
  }

  // ---------------------------------------------------------------- and so on until closing
  update(dt: number, x: Ctx) {
    if (!this.ready || !this.hour) return; const U = this.U, on = U.shown, G = this.G, me = this.you, inn = U.in; this.quiet -= dt; this.busy -= dt; this.hushed -= dt; this.began += dt; this.candles()
    // from the street you can only make out the ones by the window
    if (inn !== this.wasIn) { this.wasIn = inn; for (const h of Object.values(this.hands)) if (!h.off) h.g.e.shown = inn; for (const s of this.sits) if (!s.ring) for (const g of s.who) g.e.shown = inn; this.nino.a.root.visible = inn && !this.nino.away; this.disc.visible = inn && !this.nino.away; this.top.on = this.hatch.on = this.loose.on = inn; for (const g of this.seven.who) g.e.shown = inn; /* who are also, at this moment, down there */ this.seven.party.on = inn; for (const s of this.solids) s.off = !inn } if (on !== this.wasOn) { this.wasOn = on; for (const s of this.sits) if (s.ring && s !== this.seven) { for (const g of s.who) g.e.shown = on; s.party.on = on } } if (!on) return
    for (const s of this.sits) { if (s.ring) U.out(s.mid, s.at); s.d = inn ? s.at.distanceTo(me.pos) : 99 }
    if ((this.look -= dt) < 0) { this.look = 0.4; const L = [...this.sits].sort((a, b) => a.d - b.d); L.forEach((s, i) => { const E = s.party.ears, dine = this.dining, open = inn && (G.mode === 'play' || dine); E.near = dine ? (s === this.seven && !this.bar ? 0.9 : clamp(0.9 - s.d / 9, 0, 0.24)) : open ? (i < 2 && s.d < 5.5 && G.ui.voices < 3 ? clamp(1.35 - s.d / 5.5, 0.31, 1) : clamp(0.9 - s.d / 9, 0, 0.24)) : 0; E.face = open && !dine && i < 2 && s.d < 5 && me.a.root.visible ? me.a.bonePos('head').add(V(0, 0.15, 0)) : null }) }
    for (const s of this.sits) s.party.update(dt); for (const k of Object.keys(this.bodies) as Friend[]) { const b = this.bodies[k]; if (b.shown) b.tick(dt) } if (!inn) return
    this.top.update(dt); this.hatch.update(dt); this.loose.update(dt); const Vb = this.verbatim, feet = this.who; feet.length = 0; feet.push({ p: me.pos }); if (!Vb.away) feet.push({ p: Vb.p }); this.service.update(dt, feet); for (const h of Object.values(this.hands)) { if (h.off) continue; if (!this.service.hands.includes(h)) { h.mind(feet, dt); h.update(dt) } if (!h.lifted) { const p = h.p, f = this.floor(p); p.y = damp(p.y, f, 14, dt) } }
    if (!Vb.away) { if (!Vb.lifted) Vb.p.y = damp(Vb.p.y, this.floor(Vb.p), 14, dt); Vb.update(dt) } if (!this.nino.away) { this.nino.update(x) } this.bodiesInTheWay(); if ((this.hum -= dt) < 0) { this.hum = rnd(0.12, 0.5) * (this.hour === 'full' ? 1 : 5); this.clatter() }
  } private wasIn: boolean | null = null; private wasOn: boolean | null = null
  /** and anything else there's a light on */ glows: (() => THREE.Vector3)[] = []
  /** what's burning, and whose chins it's lighting */
  private candles() { const U = this.U, dark = this.hour === 'late' ? 0.75 : 1 - this.lit, L: THREE.Vector3[] = [], dear: THREE.Vector3[] = []; if (U.in && dark > 0.02) for (const d of this.top.all) if (d.what === 'candle' || d.what === 'flames') { const p = U.out(d.p).add(V(0, d.what === 'flames' ? 0.50 : 0.26, 0)); L.push(p); if (d.what === 'flames') dear.push(p) } for (const f of this.glows) { const p = f(); L.push(p); dear.push(p) } U.flames(L, this.hour === 'late' ? 0.95 : dark * 2.5, this.began, this.G.rig.cam.position, dear) }
  private floor(p: THREE.Vector3) { return this.U.floor(V(p.x, p.y + 0.02, p.z), 0.30, 0.05) }
  /** how much of the light's on: 1 is all of it. The oven has its own ideas */ lit = 1
  lamps(v: number, tables = this.tables) { this.lit = v; this.tables = v < 0.999 && tables; const f = (n: number) => Math.max(0, 1 - (1 - v) * n), late = this.hour === 'late', m: Record<string, [number, number, number]> = late ? { ...EVENING } : {}; this.U.shade = (late ? 0.80 : 1) * (0.10 + 0.90 * f(tables ? 0.74 : 1)); if (v < 0.999) for (const [n, w] of [['satbooth', tables ? 0.74 : 1.1], ['satceil', 1], ['sathall', tables ? 1 : 0.9], ['satsign', 0.9], ['satoven', 0.6]] as const) { const b = m[n] ?? [1, 1, 1]; m[n] = [b[0] * f(w), b[1] * f(w), b[2] * f(w * 0.9)] } this.U.light(m) }
  /** just the ones over the tables? */ private tables = false;
  *dim(to: number, secs: number, tables = this.tables): Script { const a = this.lit; let t = 0, w = 0; yield dt => { t += dt; w += dt; const q = Math.min(1, t / secs); if (w > 0.05 || q >= 1) { w = 0; this.lamps(a + (to - a) * q, tables) } return q >= 1 } }
  /** nobody walks through a waiter. It's been tried */
  private bodiesInTheWay() { const L = [...Object.values(this.hands).filter(h => !h.off).map(h => h.p), ...(this.verbatim.away ? [] : [this.verbatim.p])]; while (this.solids.length < L.length) { const s: Solid = { c: [0, 0, 0.24], x: 0, z: 0, r: 0.24, y0: 0, y1: 1.4, t: 'who' }; this.solids.push(s); this.L.town.col.solids.push(s) } this.solids.forEach((s, i) => { const p = L[i]; s.off = !p; if (p) { s.x = p.x; s.z = p.z; s.y0 = p.y; s.y1 = p.y + 1.4 } }) }
  /** a room full of cutlery */
  private clatter() { const G = this.G; if (G.mode === 'pause' || this.hushed > 0) return; const a = rnd(TAU), r = rnd(6, 10), p = this.mid(Math.cos(a) * r, Math.sin(a) * r, 1); if (Math.random() < 0.6) G.sound.chat(rnd(110, 380), choose(['triangle', 'sawtooth', 'sine'] as OscillatorType[]), p); else G.sound.act('clink', p) }
  leave() { for (const s of this.sits) s.party.dir.cancel('hi') }

  // ---------------------------------------------------------------- Verbatim, and the rest of the room
  /** the end of the pass nobody else uses */ sill() { const a = -135 * Math.PI / 180; return this.mid(KITCHEN[0] + Math.cos(a) * 4.02, KITCHEN[1] - Math.sin(a) * 4.02) }
  /** where he waits to be told something */ post() { return this.mid(-4.6, 0.9) }
  /** to wherever that's got to, the way anybody who works here would */
  *roll(to: () => THREE.Vector3, v = 1.5): Script { const B = this.verbatim; for (const leg of this.way(B.p, to)) yield dt => { const q = leg(B.p); if (!q) return true; B.to(q, dt, v, 0.05); return false }; yield dt => B.to(to(), dt, v, 0.12) }
  /** hands empty, elbows on the table */
  idle(g: Guest) { g.layer = waits(); g.e.held = [] }
  /** something small, made to last */
  nibbles(g: Guest) { g.has('chip', 'handR'); g.layer = eats({ every: [1.1, 2.4], len: 0.075 }) }
  /** everybody within earshot of that has a look at it */
  gasp(p: THREE.Vector3, r = 5.5) { this.G.sound.act('ooh', p); for (const s of this.sits) { if (s === this.seven || s.at.distanceTo(p) > r) continue; for (const g of s.who) if (!g.asleep) { g.look(p.clone(), rnd(1.8, 3)); g.perf.feel(choose<Emotion>(['amazement', 'shocked', 'curious']), 1, 2.6) } } }
  /** and somebody's just found it */
  shriek() { const s = this.sits.filter(q => q !== this.seven && q.ring && q.who.some(g => !g.asleep)).sort((a, b) => a.at.distanceTo(this.seven.at) - b.at.distanceTo(this.seven.at))[0]; if (!s) return; const g = s.who.filter(q => !q.asleep)[0]; this.G.sound.act('shriek', g.face); g.perf.feel('panicked', 1.3, 3); g.perf.do('startle', { pri: 5 }); this.talk(g, () => V(g.face.x, g.face.y + 0.42 * Math.max(0.6, g.e.size), g.face.z), 'Something\u2019s sitting on my FOOT!', 2.6, g.voice.hz, g.voice.wave); for (const o of s.who) if (o !== g) o.look(g, 2.4) }
}
const polar = (a: number, r: number, y = 0) => V(Math.cos(a) * r, y, -Math.sin(a) * r), long = (a: number) => polar(a, 9.92, TOPS.long)

// ---------------------------------------------------------------- what they do with their hands when nobody's asked them for anything
/** a glass, a cloth, and all the time in the world */
const polishes = (): Layer => { const r = V(), l = V(); return g => { const e = g.e, arm = e.kind.arm; g.has('glass', 'handL', { level: true, at: [0, -0.055, 0.02] }); g.has('cloth', 'handR'); e.act.mark('front', 1, l); l.x *= 0.35; l.y -= arm * 0.05; r.copy(l); r.x -= 0.05 + Math.cos(g.T * 5) * 0.03; r.y += 0.03 + Math.sin(g.T * 5) * 0.035; r.z += 0.03; g.hold(r, l); if (e.talking <= 0) { e.headPitch += 0.18; e.headYaw += Math.sin(g.T * 0.3) * 0.35 } } }
/** she has a list. Nobody has ever been on it twice */
const writes = (): Layer => { const r = V(), l = V(); return g => { const e = g.e, arm = e.kind.arm, w = Math.sin(g.T * 0.37) > -0.3 ? 1 : 0; g.has('pencil', 'handR', { turn: [0.5, 0, 0] }); e.act.mark('front', -1, r); r.x *= 0.5; r.y = clamp(1.12 / e.size - e.chestY + e.act.palm, -arm * 0.9, arm * 0.5); r.z += arm * 0.1; l.copy(r); l.x = -r.x * 1.6; r.x += (Math.sin(g.T * 2.1) * 0.05 + Math.sin(g.T * 15) * 0.010) * w; r.y += (1 - w) * arm * 0.4; g.hold(r, l); if (e.talking <= 0) e.headPitch += w ? 0.26 : -0.04 } }
/** he's been on since Thursday */
const droops = (): Layer => { const r = V(), l = V(); return g => { const e = g.e; e.act.mark('low', -1, r); e.act.mark('low', 1, l); g.hold(r, l); e.posture.chest += 9 + Math.sin(g.T * 0.9) * 2; e.headPitch += 0.16; g.has('cloth', 'handL') } }
/** ready. READY */
const bobs = (): Layer => { const r = V(), l = V(); return g => { const e = g.e; e.act.mark('chest', -1, r); e.act.mark('chest', 1, l); r.z += 0.06; l.z += 0.06; const q = Math.abs(Math.sin(g.T * 5)) * 0.03; r.y += q; l.y += q; g.hold(r, l); e.posture.hip += Math.sin(g.T * 5) * 0.012; e.headYaw += Math.sin(g.T * 1.3) * 0.5 } }
/** two on her hips, two folded. She's got the arms for it */
const folds = (): Layer => { const r = V(), l = V(), q = V(); return g => { const e = g.e, arm = e.kind.arm; e.act.mark('hip', -1, r); e.act.mark('hip', 1, l); r.x *= 1.15; l.x *= 1.15; e.act.mark('belly', 1, q); q.z += arm * 0.05; e.lowReach = { L: { p: V(-q.x * 0.5, q.y + 0.03, q.z), w: 1 }, R: { p: V(q.x * 0.5, q.y, q.z + 0.03), w: 1 } }; g.hold(r, l) } }
/** most of the lamps have gone home */
export const EVENING: Record<string, [number, number, number]> = { sathall: [0.10, 0.09, 0.20], satceil: [0.09, 0.09, 0.22], satoven: [0.60, 0.42, 0.30], satbooth: [0.66, 0.47, 0.33], satsign: [0.6, 0.6, 0.75] }
export { TOPS, polar }
export type { Says }
void CARDS
