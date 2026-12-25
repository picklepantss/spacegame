/**
 * Goings-on. A restaurant with this many people in it doesn't need a plot, it needs one of them to stand up.
 * One thing at a time, more or less, and never the same thing twice running. He can join in, or he can watch. Nobody's keeping score, except Ms. Ledger.
 */
import * as THREE from 'three'
import type { Gesture } from '../acting/clips'
import { Director, Script } from '../acting/director'
import type { Emotion } from '../acting/expressions'
import { choose, clamp, damp, dampAngle, rnd, smooth, wrap } from '../core/math'
import type { Game } from '../game'
import type { Guest, Layer } from '../life/party'
import { conducts, pitch, Song, Verse, Voices } from '../life/song'
import { polar, type Hour, type Sit } from './evening'
import { Counter } from './counter'
import { asides, evening, more } from './goings-more'
import { chats } from './chats'
import { Orders } from './orders'
import type { Dish } from '../life/service'
import type { Spot } from '../places/place'
import type { Saturnino } from './saturnino'

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z)
/** once a year, whether you like it or not. Everybody knows it, and nobody's sure how */
const ROUND: Verse[] = [
  { words: 'Round the sun and back again,', beats: [1, 1, 1, 1, 1, 1, 2], says: 'aoaaaoe' }, { words: 'Didn\u2019t you do WELL!', beats: [1, 1, 1, 1, 4], says: 'eoooe' },
  { words: 'Same old sun and same old you\u2014', beats: [1, 1, 1, 1, 1, 1, 2], says: 'eoaaeoo' }, { words: 'Only now you SMELL!', beats: [1, 1, 1, 1, 4], says: 'oeaoa' },
]
const TUNE = [[0, 2, 4, 2, 5, 4, 2], [1, 3, 5, 3, 4], [0, 2, 4, 7, 6, 5, 4], [5, 4, 3, 1, 0]]
const GRAND = { sop: [TUNE[0], TUNE[1], TUNE[2], [5, 4, 3, 1, 7]], alt: [[-3, 0, 2, 0, 3, 2, 0], [-2, 1, 3, 1, 1], [-3, 0, 2, 4, 4, 3, 1], [3, 2, 1, -1, 4]], ten: [[-5, -3, 0, -3, 0, 0, -3], [-4, -2, 1, -2, -1], [-5, -3, 0, 2, 1, 1, -1], [0, 0, -2, -3, 2]], bas: [[-7, -7, -7, -7, -4, -7, -7], [-6, -6, -6, -6, -10], [-7, -7, -7, -7, -3, -6, -3], [-4, -7, -6, -10, -7]] }

export interface Going { hours: Hour[]; /** how often, against the others */ w: number; /** could it happen just now? */ on?: () => boolean; go: () => Script; /** seconds of peace afterwards */ rest?: number }

/** something he could do about it, just now */
export interface Prompt { verb: string; at: () => THREE.Vector3; act: () => unknown; r?: number; kind?: string; on?: () => boolean }

export class Goings {
  dir = new Director(); song: Song; /** what's happening, if it's anything */ now = ''; private next = 20; private last = ''; private been = new Map<string, number>(); private swaying = 0; /** would anybody like to join in? */ private room = 0; private joined = false; private kid: Guest | null = null; /** somewhere to sit when there's nobody with you */ counter: Counter; /** what Verbatim's been told to do, by him */ orders: Orders
  constructor(public G: Game, private S: Saturnino) { this.song = new Song(G.sound, ROUND, TUNE); Object.assign(this.list, more(this)); this.counter = new Counter(this); this.orders = new Orders(this) }
  get E() { return this.S.eve } get U() { return this.S.up } get P() { return this.G.player }
  by(id: string) { return this.E.by.get(id)! }
  sit(id: string) { return this.E.sits.find(s => s.id === id) }
  /** so far out from the middle of the kitchen, at such a bearing */
  k(a: number, r: number, y = 0) { const c = this.U.c, q = (a * Math.PI) / 180; return V(c.x + 0.4 + Math.cos(q) * r, c.y + y, c.z - 2.6 - Math.sin(q) * r) }

  list: Record<string, Going> = {
    birthday: { hours: ['full'], w: 3, on: () => !!this.E.flames && !!this.sit('birthday') && !!this.sit('choir'), go: () => this.birthday(), rest: 30 },
  }

  // ---------------------------------------------------------------- one thing after another
  story() {
    const { G, U, P } = this, shot = (secs: number) => G.rig.frame(this.E.mid(6.2, -4.1, 1.5), this.E.mid(2.7, -6.0, 2.1), { fov: 64, secs, sway: 0.2 }), lad = () => U.at('satladder'), deck = () => U.at('satladdertop'), up = () => U.in && P.pos.y > U.y + 2.4, yaw = () => U.yaw('satladder') + Math.PI
    G.spot({ id: 'satsing', kind: 'use', verb: 'Join in', r: 3, at: () => P.pos.clone().add(V(0, 1.55, 0)), on: () => this.room > 0 && !this.joined && !P.seat, act: async () => { this.joined = true; P.perf.feel('delighted', 1.1, 6); P.perf.do('bounce') } })
    for (let i = 0; i < 2; i++) { const s: Spot = { id: 'satdo' + i, kind: 'use', verb: '', r: 1.6, at: () => this.prompts[i]?.at() ?? V(0, -99, 0), on: () => !!this.prompts[i] && (this.prompts[i]!.on?.() ?? true), act: () => this.prompts[i]?.act() }; this.does.push(s); G.spot(s) }
    this.counter.story(); this.orders.story(); chats(this); asides(this); G.spot({ id: 'satup', kind: 'use', verb: 'Up the ladder', r: 1.2, at: () => lad().add(V(0, 1.4, 0)), on: () => U.in && !up() && !this.taken, act: async () => { const a = lad(), b = this.k(54.5, 4.24, 2.75), y = this.inward(a); shot(0.6); try { await G.mark(a, y, 0.3); await P.climb(a, b, deck(), y) } finally { G.rig.release(0.7) } if (G.diary.first('sat deck')) P.perf.feel('amazement', 1.1, 2.4) } }); void yaw
    G.spot({ id: 'satdown', kind: 'jump', verb: 'Slide down', r: 1.3, at: () => U.at('satslide').add(V(0, 0.7, 0)), on: up, act: () => this.whee() })
    G.spot({ id: 'satdeck', kind: 'use', verb: 'Down the ladder', r: 0.9, at: () => this.k(56, 3.55, 3.7), on: up, act: async () => { const a = this.k(54.5, 4.24, 2.75), b = lad(), y = this.inward(b), on = deck(); shot(0); try { await G.mark(on, y + Math.PI, 0.25); await G.during(0.35, k => { P.pos.lerpVectors(on, a.clone().setY(on.y), k); P.yaw = y + Math.PI * (1 - k) }); await P.climb(a, b, b, y) } finally { G.rig.release(0.7) } } })
  }
  private prompts: (Prompt | null)[] = [null, null]; private does: Spot[] = []
  /** would he like to do something about it? */
  offer(i: 0 | 1, p: Prompt | null) { this.prompts[i] = p; const s = this.does[i]; if (p && s) { s.verb = p.verb; s.r = p.r ?? 1.6; s.kind = p.kind ?? 'use' } }
  inward(p: THREE.Vector3) { const c = this.U.c; return Math.atan2(c.x + 0.4 - p.x, c.z - 2.6 - p.z) }
  private chute() { return (this.U.data.slide as number[][]).map(q => V(q[0], q[1], q[2])) }
  private async whee() {
    const { G, U, P } = this, L = this.chute(), out = this.k(-57, 5.0), s0 = U.at('satslide'); await G.mark(s0, this.inward(s0) + Math.PI * 0.75, 0.25); G.sound.act('whistle', s0); G.diary.did('sat slide'); const line = L.map(p => p.clone().add(V(0, 0.36, 0))); line.unshift(s0.clone().add(V(0, 0.36, 0)))
    await new Promise<void>(ok => P.slide(line, out, () => { G.sound.act('hooray', out); ok() })); await G.wait(1.45)
  }
  /** a new evening, and a clean floor */
  reset() { this.stop(); this.dir.cancel(); this.counter.reset(); this.orders.reset(); this.falling = []; this.next = 22; this.last = ''; this.been.clear(); this.room = 0; evening(this); const k = (this.kid = this.by('slide')), few = this.G.input.touch && this.G.settings.quality === 'Low'; k.e.shown = false; if (this.E.hour !== 'full' || few) { this.kid = null; return } this.U.riders.delete(k.e.root); void this.dir.run('slide', this.slides(k)) }
  /** that's enough of that */
  stop() { this.offer(0, null); this.offer(1, null); if (!this.now) return; this.now = ''; this.dir.cancel('it'); this.dir.cancel('hold') }
  force(n: string) { this.stop(); this.begin(n) }
  private begin(n: string) { const g = this.list[n]; this.now = this.last = n; this.been.set(n, this.times(n) + 1); this.G.diary.quietly('saw ' + n); void this.dir.run('it', g.go()).then(() => { if (this.now === n) this.now = ''; this.next = (g.rest ?? 14) * rnd(0.8, 1.4) }) }
  /** how often it's happened this evening */ times(n: string) { return this.been.get(n) ?? 0 }
  private pick() {
    const h = this.E.hour, D = this.G.diary, L = Object.entries(this.list).filter(([n, g]) => g.hours.includes(h!) && n !== this.last && (g.on?.() ?? true)).map(([n, g]) => [n, g.w / (1 + 9 * this.times(n)) / (1 + 0.6 * D.times('saw ' + n))] as const); let r = rnd(L.reduce((s, x) => s + x[1], 0)); for (const [n, w] of L) if ((r -= w) <= 0) return this.begin(n); this.next = 8; this.last = ''
  }
  update(dt: number) {
    const { E, U, G } = this; if (!E.ready || !E.hour) return; const inn = U.in; if (this.kid) this.kid.e.shown = inn; if (!inn || E.dining) { this.stop(); if (!inn) return }
    this.song.update(dt); this.dir.update(dt); this.counter.update(dt); this.orders.update(dt); this.fall(dt); if (E.dining) return; this.swaying = damp(this.swaying, this.song.on && this.room > 0 ? 1 : 0, 1.5, dt); if (this.swaying > 0.01) for (const s of E.sits) if (s.id !== 'choir' && s.id !== 'birthday') for (const g of s.who) if (!g.asleep) g.lean = this.song.sway * 0.28 * this.swaying
    if (!this.now && G.mode === 'play' && (this.next -= dt) < 0) this.pick()
  }

  // ---------------------------------------------------------------- talking across a room
  over(g: Guest) { return () => V(g.face.x, g.face.y + 0.42 * Math.max(0.6, g.e.size), g.face.z) }
  /** loud enough for the whole room, wherever he's looking. Returns how long it takes */
  say(g: Guest, s: string, e: Emotion = 'neutral', act?: Gesture, k = 1) { const secs = 0.45 + s.length * 0.052; g.perf.say(s, e, k); if (act) g.perf.brief(act, { pri: 4 }); g.e.talking = secs; g.perf.after(secs, () => g.perf.hush()); if (this.E.near(g.face, 18) > 0) { this.G.ui.bark(g, this.over(g), s, secs + 1.0, true); this.G.sound.blip(g.voice.hz, g.voice.wave, g.face) } return secs }
  /** and the one with the lid */
  robot(s: string) { const { E, G } = this, B = E.verbatim, secs = 0.5 + s.length * 0.055, h = B.head(V()); B.talking = secs; if (E.near(h, 18) > 0) { G.ui.bark(B, () => B.head(V()).add(V(0, 0.30, 0)), s, secs + 1.0, true); G.sound.blip(330, 'triangle', h) } return secs }
  /** the same, to a tune */
  private words(g: Guest, i: number, secs: number, s = ROUND[i].words) { if (this.E.near(g.face, 18) > 0) this.G.ui.bark(g, this.over(g), '\u266A ' + s, secs, true) }
  all(f: (g: Guest, s: Sit) => void, but: string[] = []) { for (const s of this.E.sits) if (!but.includes(s.id)) for (const g of s.who) if (!g.asleep) f(g, s) }
  /** everybody has a look */
  stare(at: () => THREE.Vector3, secs: number, but: string[] = []) { this.all(g => g.perf.after(rnd(0.05, 0.7), () => g.look(at, secs * rnd(0.8, 1.2))), but) }
  /** a lot of hands, none of them together */
  applaud(secs: number, share = 0.8) { const { G, U } = this; this.all(g => { if (Math.random() < share) { g.perf.after(rnd(0, 0.5), () => { g.perf.feel('delighted', 1, secs); g.perf.do('clap', { pri: 4 }) }); if (Math.random() < 0.5) g.perf.after(rnd(1.4, 1.9), () => g.perf.do('clap', { pri: 4 })) } }); for (let t = 0; t < secs; t += rnd(0.03, 0.10)) void G.wait(t).then(() => { const a = rnd(6.28), r = rnd(5, 10); if (U.in) G.sound.act('clap', V(U.c.x + Math.cos(a) * r, U.y + 1, U.c.z + Math.sin(a) * r)) }) }

  // ---------------------------------------------------------------- somebody is six
  private *birthday(): Script {
    const { E, G, U, P } = this, S = this.song, B = this.sit('birthday')!, C = this.sit('choir')!, by = (n: string) => this.by(n), dad = by('b.dad'), wilf = by('b.wilf'), maj = by('c.maj'), kids = ['b.stalk', 'b.ket', 'b.flat', 'b.lump'].map(by), sing = C.who.filter(g => g !== maj), was = maj.layer, two = ['birthday', 'choir'], cake = () => U.out(U.place(1, 0, 0, 1.05))
    const word = (i: number, slow = 0) => ROUND[i].beats.reduce((a, b) => a + b, 0) * S.beat * (1 + slow * 0.5) + 0.3
    try {
      this.joined = false; for (const s of [B, C]) s.party.still(90); for (const s of E.sits) if (s !== B && s !== C) s.party.still(rnd(46, 52)); E.hushed = 70; E.service.hush = 60; for (const g of B.who) if (g !== wilf) g.e.held = []; G.rig.glance(() => B.at.clone().setY(B.at.y + 0.3)); wilf.perf.feel('excited', 1.2); wilf.perf.do('bounce', { pri: 3 })
      yield this.say(dad, 'Right. Is everybody READY?', 'nervous') + 0.1; for (const k of kids) { k.perf.after(rnd(0, 0.3), () => { k.perf.feel('excited', 1.2, 4); k.perf.do(choose<Gesture>(['bounce', 'pump']), { pri: 3 }) }) } yield this.say(kids[1], 'YES!', 'excited') * 0.6
      G.sound.act('thud', U.at('host')); this.stare(cake, 4, two); yield E.dim(0.04, 1.1, true); for (const g of kids) g.look(wilf, 14); dad.look(wilf, 14); yield this.say(dad, 'One. Two. And\u2026', 'concentrating', 'count') - 0.2
      // the family version
      const little = (who: Guest[], late: number, rough: number): Voices => ({ who, line: TUNE.map(l => l.map(n => n + 7)), doh: 196, vol: 0.10, size: 1.55, sure: 0.1, late, rough, vib: 0.002, sway: 0.7, big: true }), him: Voices = { who: [dad], line: TUNE, doh: 147, vol: 0.13, size: 0.85, sure: 0.55, rough: -0.12, vib: 0.004, sway: 0.4 }, a = little(kids.slice(0, 2), 0, -0.06), b = little(kids.slice(2), 0.09, 0.07)
      S.begin([a, b, him], 0.345); wilf.layer = null; this.words(dad, 0, word(0)); yield S.line(0); this.words(kids[0], 1, word(1)); yield S.line(1, { last: 3 }); wilf.perf.feel('proud', 1.2, 4); this.words(kids[3], 2, word(2)); yield S.line(2)
      this.words(kids[1], 3, word(3), 'ONLY NOW YOU SMELL!'); for (const k of kids) k.perf.feel('mischievous', 1.3, 3); yield S.line(3, { only: [a, b], last: 2.4 }); S.end(); for (const k of kids) { k.perf.feel('delighted', 1.3, 3); k.perf.do(choose<Gesture>(['stifle', 'laugh', 'laugh']), { pri: 4 }); k.look(wilf, 3) }
      yield this.say(wilf, 'I DO!', 'delighted', 'pump') + 0.2; dad.look(kids[1], 3); yield this.say(dad, 'Those AREN\u2019T the words.', 'exhausted') + 0.15
      // and the other table, who've been waiting all evening to be asked
      G.rig.glance(() => maj.face); maj.look(dad, 3); yield this.say(maj, 'Those are EXACTLY the words.', 'proud') + 0.15; dad.look(maj, 3); dad.perf.feel('panicked', 1, 2.6); for (const g of sing) g.look(maj, 20); G.sound.act('tap', maj.face); yield 0.2; G.sound.act('tap', maj.face); yield this.say(maj, 'Choir?', 'excited', 'bigwave') + 0.1; for (const g of sing) { g.e.held = []; g.perf.feel('proud', 1); g.perf.after(rnd(0, 0.15), () => { g.e.squash.v += 1.6; g.e.act.play('sigh', { pri: 3, tempo: 1.6 }) }) } G.sound.act('gasp', C.at); E.glows = [2.62, 2.468, 2.32].map(a => () => U.out(polar(a, 9.9, 1.75))); yield 0.55
      const part = (ids: string[], line: number[][], vol: number, size: number): Voices => ({ who: ids.map(by), line, doh: 392, vol, size, sure: 0.92, rough: -0.03, vib: 0.017, sway: 0.62, big: true }), full = [part(['c.5', 'c.8', 'c.7'], GRAND.sop, 0.12, 1.25), part(['c.4', 'c.3'], GRAND.alt, 0.10, 1.08), part(['c.6', 'c.1'], GRAND.ten, 0.11, 0.92), part(['c.2'], GRAND.bas, 0.14, 0.74)]
      maj.e.held = []; maj.layer = conducts(S); maj.perf.feel('proud', 1.3); S.begin(full, 0.42); this.room = 1; this.stare(() => C.at, 9, two); for (const h of [E.hands.dibs, E.hands.mabel]) h.g.look(() => C.at, 12); E.hands.dibs.g.perf.feel('amazement', 1.2, 9)
      this.words(maj, 0, word(0)); this.along(0); yield S.line(0); this.words(by('c.6'), 1, word(1)); this.along(1); yield S.line(1); const cool = this.sit('teens')?.who[0]; if (cool) { cool.perf.feel('embarrassed', 1.2, 4); cool.perf.brief('hide', { pri: 4 }) } this.words(by('c.5'), 2, word(2)); this.along(2); yield S.line(2, { slow: 0.12 }); this.room = 0.5
      this.words(maj, 3, 2.6, 'Only now you\u2026'); this.along(3); yield S.line(3, { upto: 4, slow: 0.9 }); this.room = 0; for (const g of sing) g.perf.feel('excited', 1.2, 5); yield 0.35
      if (this.joined) {
        // he does know it. He knows it a bar before anybody else does
        const h = P.a.bonePos('head'); P.perf.say('SMELL!', 'delighted', 1.4); P.a.talking = 0.8; P.perf.do('pump', { pri: 4 }); G.ui.bark(P, () => P.a.bonePos('head').add(V(0, 0.55, 0)), '\u266A SMELL!', 2.4, true); G.sound.note(h, pitch(392, 7) * 0.985, 0.7, { vol: 0.30, size: 1.3, rough: -0.16, vib: 0.03 }); yield 0.7; P.perf.hush(); this.stare(() => P.a.bonePos('head'), 3.4); for (const x of Object.values(E.hands)) if (!x.off) x.g.look(() => P.a.bonePos('head'), 3); G.sound.act('clink', C.at); yield 0.5; P.perf.feel('embarrassed', 1.4, 3.4); P.perf.do('rubneck', { pri: 4 }); yield 1.3; G.rig.glance(() => wilf.face)
        yield this.say(wilf, 'HE knows it!', 'delighted', 'point') + 0.1; for (const g of B.who) { g.perf.feel('delighted', 1.3, 3); g.perf.do('laugh', { pri: 4 }) } G.diary.did('sang'); P.perf.feel('relief', 1, 3); yield 0.4; maj.perf.feel('delighted', 1.2, 4)
      }
      this.words(maj, 3, 3.4, 'SMELL!'); for (const g of sing) this.G.fx.notes(g.e, 1); yield S.line(3, { from: 4, last: 6.5 }); if (!this.joined) { const p = E.pals.plunk, i = E.pals.iris; if (p.e.shown) { p.perf.feel('relaxed', 1, 3); this.G.ui.bark(p, this.over(p), '\u266A \u2026smell.', 2.2, true); G.sound.note(p.face, 98, 1.1, { vol: 0.28, size: 0.72, vib: 0.02 }); p.e.talking = 0.9; yield 1.2; this.stare(() => p.face, 1.8); p.perf.feel('embarrassed', 1.1, 2.6); yield this.say(i, 'Every time.', 'bored') + 0.2 } }
      S.end(); maj.layer = was; G.rig.glance(cake)
      // there's a certain amount of puff in somebody who's six
      wilf.look(cake, 4); wilf.perf.feel('concentrating', 1.3, 2.4); wilf.e.squash.v += 2; G.sound.act('gasp', wilf.face); yield 0.75; wilf.e.face.mouthful = 'purse'; G.sound.act('wind', wilf.face); wilf.perf.do('crouchwind', { pri: 5, tempo: 1.4 }); yield 0.45
      const f = E.flames, c = cake(); if (f) { E.top.take(f); E.flames = null; for (let i = 0; i < 6; i++) G.fx.add('puff', c.clone().add(V(rnd(-0.14, 0.14), rnd(0, 0.08), rnd(-0.14, 0.14))), { v: V(rnd(-0.1, 0.1), rnd(0.25, 0.5), rnd(-0.1, 0.1)), drag: 1.2, life: rnd(0.8, 1.5), size: 0.035, grow: 0.09, col: '#d9cfe0' }) } G.sound.act('thud', U.at('host')); E.lamps(0, false); yield 0.55; G.sound.act('ooh', B.at); yield 0.5
      yield this.say(wilf, 'I did the LIGHTS!', 'amazement') + 0.1; yield this.say(dad, 'You did.', 'affection'); G.sound.act('thud', U.at('host')); yield E.dim(1, 0.35); E.hushed = 0; this.applaud(2.6); wilf.perf.feel('proud', 1.4, 5); wilf.perf.do('pump', { pri: 4 }); yield 2.2
      const L = E.hands.ledger; G.rig.glance(() => maj.face); yield this.say(L.g, 'Thank you, Marjorie.', 'forced') + 0.25; maj.perf.feel('innocent', 1, 2); yield this.say(maj, '\u2026ONE more?', 'innocent') + 0.05; yield this.say(L.g, 'NO.', 'irritated', 'fold') + 0.4
    } finally {
      this.room = 0; E.glows = []; S.end(); maj.layer = was; E.service.hush = Math.min(E.service.hush, 0.5); E.hushed = Math.min(E.hushed, 0); if (E.lit < 1) E.lamps(1); for (const s of [B, C]) { s.party.still(rnd(0.5, 2)); for (const g of s.who) { g.perf.unlook(); g.perf.settle() } } E.dine(B, 'cake')
    }
  }
  /** if he's singing, his mouth had better be moving */
  private along(i: number) { if (!this.joined) return; const P = this.P; P.perf.say(ROUND[i].words, 'delighted', 1); P.a.talking = ROUND[i].beats.reduce((a, b) => a + b, 0) * this.song.beat * 0.8; this.G.sound.note(P.a.bonePos('head'), 392, 0.3, { vol: 0.10, size: 1.3, rough: -0.1 }) }

  // ---------------------------------------------------------------- things on their way to the floor
  private falling: { d: Dish; v: THREE.Vector3; w: number; n: number }[] = []
  fell(d: Dish, v: THREE.Vector3, w = rnd(-9, 9)) { this.falling.push({ d, v, w, n: 0 }) }
  private fall(dt: number) {
    for (const f of this.falling) { if (f.n > 2) continue; const p = f.d.p; f.v.y -= 9.8 * dt; p.addScaledVector(f.v, dt); f.d.tip = (f.d.tip ?? 0) + f.w * dt; const y = this.U.floor(V(p.x, p.y, p.z), 0.25, 0.04) + 0.015; if (p.y > y || f.v.y > 0) continue; p.y = y; if (f.n++ < 2 && Math.random() < 0.7) this.G.sound.act('clink', p); f.v.set(f.v.x * 0.5, -f.v.y * 0.32, f.v.z * 0.5); f.w *= 0.45; if (f.n > 2) f.d.tip = Math.round((f.d.tip ?? 0) / (Math.PI / 2)) * (Math.PI / 2) }
  }
  /** and somebody's been round with a brush */
  swept(what?: Dish[]) { const L = what ?? this.falling.map(f => f.d); this.E.loose.take(...L); this.falling = this.falling.filter(f => !L.includes(f.d)) }

  // ---------------------------------------------------------------- AGAIN!
  private taken = false
  private *slides(k: Guest): Script {
    const { G, U } = this, r = k.e.root, e = k.e, L = this.chute(), foot = U.at('satladder'), top = this.k(54.5, 4.30, 2.80), deck = this.k(54.5, 3.42, 2.95), start = U.at('satslide'), D = [0]; for (let i = 1; i < L.length; i++) D.push(D[i - 1] + L[i].distanceTo(L[i - 1])); let n = 0, climb = 0; const hands = V(), other = V()
    const idle: Layer = g => { g.hold(g.rest(-1, hands), g.rest(1, other)) }, rungs: Layer = g => { const A = e.act, arm = e.kind.arm, w = climb * 9; A.mark('front', -1, hands); A.mark('front', 1, other); hands.x *= 0.5; other.x *= 0.5; hands.y += arm * (0.35 + Math.sin(w) * 0.4); other.y += arm * (0.35 - Math.sin(w) * 0.4); g.hold(hands, other); e.headPitch -= 0.3 }, whee: Layer = g => { const A = e.act; A.mark('high', -1, hands); A.mark('high', 1, other); g.hold(hands, other); e.headPitch -= 0.12 }
    const run = (to: THREE.Vector3, v: number) => (dt: number) => { const x = to.x - r.position.x, z = to.z - r.position.z, d = Math.hypot(x, z); if (d < 0.14) return true; r.rotation.y = dampAngle(r.rotation.y, Math.atan2(x, z), 9, dt); const s = Math.min(d, v * dt * clamp(1.3 - Math.abs(wrap(Math.atan2(x, z) - r.rotation.y)), 0.2, 1)); r.position.x += (x / d) * s; r.position.z += (z / d) * s; e.speed = v / e.size; return false }
    const mum = () => this.sit('parents'); r.position.copy(foot); r.rotation.y = this.inward(foot); e.perch(0); k.layer = idle; k.perf.feel('excited', 1); void mum
    for (;;) {
      // up
      e.speed = 0; let t = 0; yield () => !this.busyLadder(); this.taken = true; k.layer = rungs; const y = this.inward(foot); yield dt => { t += dt / 2.5; climb = t; const q = Math.min(1, t); r.position.lerpVectors(foot, top, q); r.rotation.y = dampAngle(r.rotation.y, y, 10, dt); e.speed = 1.1; return q >= 1 }; k.layer = idle; t = 0; yield dt => { t += dt / 0.35; const q = Math.min(1, t); r.position.lerpVectors(top, deck, q); r.position.y = top.y + (deck.y - top.y) * smooth(0, 0.7, q) + Math.sin(q * Math.PI) * 0.12; return q >= 1 }; this.taken = false
      // along
      yield run(start, 1.5); e.speed = 0; const a0 = Math.atan2(L[1].x - L[0].x, L[1].z - L[0].z); t = 0; yield dt => { t += dt; r.rotation.y = dampAngle(r.rotation.y, a0, 9, dt); return t > 0.45 }; if (Math.random() < 0.3) { k.perf.do('salute', { pri: 3 }); yield 0.8 }
      // down
      e.perch(0.10, { knee: 0.1, spread: 0.10 }); k.layer = whee; k.perf.feel('delighted', 1.4); e.talking = 0.9; if (this.E.near(r.position, 9) > 0) { G.sound.act('whistle', r.position); if (Math.random() < 0.5) this.shout(k, 'WHEEEEE!') } let s = 0, v = 1.2, i = 0; r.position.copy(L[0])
      yield dt => { v = damp(v, 5.0, 1.3, dt); s += v * dt; while (i < L.length - 2 && D[i + 1] < s) i++; const q = clamp((s - D[i]) / (D[i + 1] - D[i]), 0, 1), f = L[i + 1]; r.position.lerpVectors(L[i], f, q); r.rotation.y = dampAngle(r.rotation.y, Math.atan2(f.x - L[i].x, f.z - L[i].z), 12, dt); e.posture.lean = -8; return s >= D[D.length - 1] }
      const land = this.k(-58, 4.95), end = r.position.clone(); t = 0; e.squash.v += 4; yield 0.3; yield dt => { t += dt / 0.4; const q = Math.min(1, t); r.position.lerpVectors(end, land, q); r.position.y += Math.sin(q * Math.PI) * 0.35; e.sit = Math.max(0, 1 - q * 3); return q >= 1 }; e.perch(0); e.squash.v += 3; G.fx.dust(land, 3, 0.05); k.layer = idle; n++
      if (this.P.pos.distanceTo(land) < 5.5 && this.E.near(r.position, 9) > 0) { k.look(() => this.P.a.bonePos('head'), 1.6); this.shout(k, n % 3 ? 'AGAIN!' : choose([`That\u2019s ${n * 7}!`, 'It\u2019s FASTER if you don\u2019t look!', 'AGAIN! AGAIN!'])) } k.perf.do('pump', { pri: 3 }); yield 0.7
      // and round
      for (const [a, d] of [[-48, 5.25], [-30, 5.12], [-10, 5.2], [12, 5.25], [34, 5.2], [50, 5.0]]) yield run(this.k(a, d), 2.5); yield run(foot, 1.7); e.speed = 0; if (n % 4 === 0) { k.perf.do('pant', { pri: 3 }); yield rnd(2, 4) }
    }
  }
  private busyLadder() { const p = this.P.pos, f = this.U.at('satladder'); return this.P.sliding && Math.hypot(p.x - f.x, p.z - f.z) < 1.4 }
  private shout(g: Guest, s: string) { if (this.E.hushed > 0 || this.E.dining) return; this.G.ui.bark(g, this.over(g), s, 1.8); this.G.sound.blip(g.voice.hz, g.voice.wave, g.face); g.e.talking = 0.3 + s.length * 0.04 }
}
