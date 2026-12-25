/**
 * Booth seven. Where to sit, who to sit with, what to have, and who gets the last slice.
 * It's one long scene with a great many ways through it. Nothing in it can go wrong, though several things in it do.
 */
import * as THREE from 'three'
import type { Gesture } from '../acting/clips'
import { Director, Script } from '../acting/director'
import type { Emotion } from '../acting/expressions'
import type { Spot } from '../places/place'
import { bag } from '../core/bits'
import { choose, clamp, damp, rnd, smooth } from '../core/math'
import type { Game } from '../game'
import type { Dish } from '../life/service'
import type { Thing, Things } from '../render/things'
import { carte, Course, DishId } from '../ui/carte'
import { DISHES, Say, TOPICS, TOPICS_LATE, Topic, Voice } from './dinner-words'
import { EVENING, Friend, TOPS } from './evening'
import type { Saturnino } from './saturnino'

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S1 = V(), UP = V(0, 1, 0), DN = V()
/** where he sits: the end by the aisle, next to Early */
const HIS = 0, KEITH = 'g.cap'
/** out from the middle of the table, along it, and up: from, at, how wide a lens, and how much of a look round he gets. The second is for telephones held the other way up */
type View = [from: [number, number, number], at: [number, number, number], fov: number, sway: number]
const VIEWS: Record<string, [View, View]> = {
  table: [[[-2.24, 0.40, 1.64], [0.12, 0.02, 1.15], 44, 0.35], [[-1.95, 0.05, 1.78], [0.15, -0.06, 0.96], 74, 0.20]],
  ham: [[[-0.42, 1.22, 1.50], [-0.36, -0.92, 1.10], 36, 0.25], [[-0.42, 1.30, 1.55], [-0.36, -0.90, 1.02], 50, 0.2]],
  two: [[[0.06, 1.34, 1.60], [-0.02, -1.0, 1.34], 41, 0.3], [[0.0, 1.50, 1.62], [0.0, -1.0, 1.30], 58, 0.25]],
  dish: [[[-1.12, 0.92, 1.55], [-0.16, -0.52, 1.20], 45, 0.2], [[-1.10, 0.98, 1.66], [-0.25, -0.62, 1.10], 58, 0.2]],
  close: [[[0.26, 0.26, 1.10], [-0.24, -0.62, 1.10], 46, 0.12], [[0.34, 0.36, 1.14], [-0.24, -0.62, 1.12], 56, 0.12]],
  robot: [[[0.90, 0.32, 1.58], [-1.7, -0.32, 1.10], 44, 0.25], [[1.00, 0.24, 1.60], [-1.6, -0.26, 1.02], 58, 0.2]],
  pie: [[[-1.45, 0.12, 1.98], [0.10, 0.0, 0.98], 50, 0.2], [[-1.90, 0.0, 2.40], [0.10, 0.0, 0.86], 68, 0.2]],
  outside: [[[-0.70, 0.0, 1.62], [4, 0.0, 0.35], 58, 0.55], [[-0.80, 0.0, 1.66], [4, 0.0, 0.2], 72, 0.5]],
  up: [[[-0.9, 0.5, 1.15], [0.0, 0.0, 1.95], 50, 0.2], [[-0.9, 0.5, 1.15], [0.0, 0.0, 1.95], 62, 0.2]],
}

export class Dinner {
  private spot!: Spot; private called = 0; private on = false; private dir = new Director(); /** what's in front of him */ private food: { d: Dish; c: Course; n: number; extra: Dish[] } | null = null; private coming = false; private had = 0; /** something that can't wait */ private due: (() => Promise<unknown>) | null = null; private free = false
  /** the big one, for everybody */ private pie: { d: Dish; t: number; n: number } | null = null; private clock = 0; private done = new Set<string>(); private quiet: (() => Topic) | null = null; private loud: (() => Topic) | null = null; private left = 0; /** a bit of cheese that won't let go */ private string: { a: () => THREE.Vector3; b: () => THREE.Vector3; pluck: number; k: number } | null = null; private lit = 1; private stuck: Dish | null = null
  constructor(private G: Game, private S: Saturnino) {}
  private get E() { return this.S.eve } private get U() { return this.S.up } private get P() { return this.G.player } private get D() { return this.G.diary } private get late() { return this.E.hour === 'late' } private get Vb() { return this.E.verbatim }
  /** somewhere round table seven, by now */
  private q(out: number, along: number, y = 0) { return this.U.out(this.U.place(7, out, along, y)) }
  private pal(k: Friend) { return this.E.pals[k] }

  story() {
    this.spot = { id: 'seven', kind: 'sit', verb: 'Sit with them', r: 1.55, at: () => this.q(-1.05, -0.95, 1.2), on: () => this.U.in && this.E.ready && !this.P.seat && !!this.E.hour, act: () => this.sit() }; this.G.spot(this.spot)
    this.G.place.crowd.laid.add(this.draw)
  }
  /** it's a new evening */
  reset() { this.called = 0; this.pie = null; this.food = null; this.string = null; this.stuck = null; this.done.clear(); this.clock = 0; this.lit = 1; if (this.D.get('slice', false) && !this.late) this.stick() }

  // ---------------------------------------------------------------- the camera's got a chair of its own
  private view = ''; /** straight there, no travelling */ private cut = false
  private shot(n: string, secs = 0.7) { const w = VIEWS[n][this.G.rig.portrait ? 1 : 0]; this.view = n; this.cut = !secs; this.G.rig.frame(this.q(...w[0]), this.q(...w[1]), { fov: w[2], secs, sway: w[3], wide: 0.3 }) }
  private hid: { shown: boolean }[] = []
  /** anybody sitting between the camera and what it's come to see is asked to pop out for a minute */
  private clear(from?: THREE.Vector3, to?: THREE.Vector3, but?: object) { for (const e of this.hid) e.shown = true; this.hid = []; if (!from || !to) return; const d = V().subVectors(to, from), l = d.length(); d.divideScalar(l); for (const s of this.E.sits) for (const g of s.who) { if (g === but || !g.e.shown) continue; const p = g.e.root.getWorldPosition(V()); const k = (p.x - from.x) * d.x + (p.z - from.z) * d.z; if (k < -0.7 || k > l - 0.35) continue; if (Math.hypot(p.x - from.x - d.x * k, p.z - from.z - d.z * k) < (k < 0.8 ? 0.75 : 0.42)) { g.e.shown = false; this.hid.push(g.e) } } }
  /** a telephone's only got room for one of them at a time, and whoever's next to them */
  private turnTo(w: Voice) { const h = this.U.back(this.head(w)), c = this.U.place(7, 0.1, 0, 0.96), at = h.lerp(c, 0.18); at.y = h.y - 0.18; this.G.rig.frame(this.q(-1.95, 0.05, 1.70), this.U.out(at), { fov: 60, secs: this.cut ? 0 : 0.6, sway: 0.16, wide: 0.3 }); this.cut = false }
  private beat(secs: number) { return new Promise<void>(ok => { let over = false; const end = () => { if (over) return; over = true; this.G.ui.await(null); ok() }; this.G.ui.await(end); void this.G.wait(secs).then(end) }) }

  // ---------------------------------------------------------------- saying things
  private head(w: Voice) { return w === 'verbatim' ? this.Vb.head(V()) : w === 'keith' ? this.E.by.get(KEITH)!.face : this.pal(w).face }
  private spoke: Voice | null = null; private body(w: Voice): object { return w === 'verbatim' ? this.Vb : w === 'keith' ? this.E.by.get(KEITH)! : this.pal(w) }
  /** one of them says something, and everybody lets them finish */
  async line([w, s, e, act]: Say, gap = 0.3) {
    const E = this.E, G = this.G; if (w !== 'verbatim' && w !== 'keith' && !this.pal(w).e.shown) return; G.regard = () => this.head(w); if (this.view === 'table' && G.rig.portrait) this.turnTo(w); if (this.spoke && this.spoke !== w) G.ui.trail(this.body(this.spoke), 0.25); this.spoke = w; let secs = 0.55 + s.length * 0.052
    if (w === 'verbatim') { const B = this.Vb; B.talking = secs; B.eyes ??= G.player.a.bonePos('head'); E.talk(B, () => B.head(V()).add(V(0, 0.34, 0)), s, secs + 1.1, 330, 'triangle'); for (const k of E.seven.party.up) k.look(() => B.head(V()), secs + 0.6) }
    else { const g = w === 'keith' ? E.by.get(KEITH)! : this.pal(w); secs = E.seven.party.say(g, s, e, act, this.late ? 0.6 : 1) + 0.2 }
    await this.beat(secs + gap); if (w !== 'verbatim') (w === 'keith' ? E.by.get(KEITH)! : this.pal(w)).perf.hush(); else this.Vb.talking = 0
  }
  async lines(L: Say[]) { for (const l of L) await this.line(l) }
  /** what does he say to that? */
  private async ask(items: string[]) { this.G.regard = null; const k = await this.G.ui.offer(items, { quiet: true }); const secs = this.P.answer(items[Math.max(0, k)]); for (const g of this.E.seven.party.up) g.look(() => this.P.a.bonePos('head'), 2.2); await this.beat(secs + 0.15); return Math.max(0, k) }
  private all(f: (g: ReturnType<Dinner['pal']>, k: Friend) => void) { for (const k of ['early', 'iris', 'pip', 'plunk'] as Friend[]) if (this.pal(k).e.shown) f(this.pal(k), k) }
  /** nobody's directing them just now. Off they go */
  private loose(on: boolean) { const s = this.E.seven; s.party.on = on; if (!on) for (const g of s.who) { g.perf.hush(); g.e.talking = 0; g.lean = g.cheers = 0 } }

  // ---------------------------------------------------------------- the whole evening
  private async sit() {
    const { G, E, U, P, D } = this, c = (U.data.ring.seats as { p: number[]; yaw: number; slot: number; k: number }[]).find(s => s.slot === 7 && s.k === HIS)!, at = U.out(V(c.p[0], 0, c.p[2])), f = U.podium(V(c.p[0], 0, c.p[2])), n = D.did(this.late ? 'late seven' : 'dinner seven')
    this.on = true; this.due = null; this.had = 0; this.clock = 0; this.left = 3; E.dining = true; E.heard = new Set([...E.seven.who, E.by.get(KEITH)!]); G.airy = true; this.dir.cancel(); this.loose(false); P.sit(at.setY(U.y + f), c.yaw + U.a, c.p[1] - f); P.table(TOPS.booth - f); this.shot('table', 1.1); void this.dir.run('robot', this.attend()); this.all((g, k) => { g.look(() => P.a.bonePos('head'), 4); g.perf.feel(k === 'iris' ? 'smug' : 'delighted', 1, 3) }); await this.beat(0.8)
    try {
      await this.hello(n)
      for (;;) {
        const now = this.take(); if (now) { await now(); continue } const v = this.late ? 'two' : 'table'; if (this.view !== v || G.rig.portrait) this.shot(v)
        const L: [string, (() => Promise<unknown>) | null][] = []; if (this.food) L.push([this.food.c.id === 'comet' ? 'Have a sip' : this.food.n ? 'Another bite' : 'Take a bite', () => this.bite()]); else if (!this.coming) L.push([this.had ? 'Something else' : 'The menu', () => this.menu()]); if (this.left > 0) L.push(['Chat', () => this.chat()]); L.push(['Look outside', () => this.outside()], ['Get up', null])
        this.free = true; this.loose(true); G.regard = null; const k = await G.ui.offer(L.map(l => l[0]), { quiet: true }); this.free = false; this.loose(false); if (k < 0) continue; const f = L[k][1]; if (!f) break; await f()
      }
      await this.bye()
    } finally { this.clear();
      this.on = false; this.free = false; this.string = null; this.dir.cancel(); this.lamps(1); P.leave(); if (P.seat) P.seat.to = this.q(-1.75, -0.80, 0).setY(U.y); G.rig.tip = 0; G.rise(); E.dining = false; E.heard = null; for (const g of E.seven.who) { g.perf.settle(); E.idle(g) } this.loose(true); void this.dir.run('robot', this.off()); if (this.food) { E.top.take(this.food.d, ...this.food.extra); this.food = null } if (this.pie) { E.top.take(this.pie.d); this.pie = null } this.coming = false; this.spot.verb = 'Sit down again'
    }
  }
  private async hello(n: number) {
    if (this.late) { this.shot('two'); if (n === 1) return this.lines([['early', 'You CAME! It\u2019s just us. And the floor.', 'delighted'], ['early', 'Everybody else went home. I didn\u2019t want it to go round by itself.', 'affection']]); return this.line(choose<Say>([['early', 'I kept it warm. I sat in BOTH of them.', 'proud'], ['early', 'We\u2019ve only got the one candle. I\u2019ve been LOOKING after it.', 'affection'], ['early', 'Shh. It\u2019s listening. \u2026No, it\u2019s fine. HAM!', 'delighted']])) }
    if (n === 1) { await this.lines([['pip', 'I saved your seat. I told everybody it was wet.', 'proud'], ['plunk', '\u2026It IS wet.', 'concern'], ['pip', 'I\u2019m very thorough.', 'smug']]); void this.dir.run('robot', this.front()); this.shot('robot'); await this.beat(0.9); await this.line(['verbatim', 'Good evening. I am Verbatim. I do as I\u2019m told.']); await this.line(['plunk', 'Give us a minute, Verbatim.', 'relaxed']); this.Vb.mood = 'thinking'; await this.beat(0.7); this.Vb.mood = 'proud'; await this.line(['verbatim', 'Certainly.']); this.Vb.give = 1; await this.beat(0.35); this.minute = this.E.top.put('minute', this.U.place(7, -0.42, 0.18, TOPS.booth), { from: this.E.top.here(this.Vb.head(V()).add(V(0, -0.3, 0))), slide: 0.5 }); G_tap(this.G, this.q(-0.4, 0.2, 1)); this.Vb.give = 0; void this.dir.run('robot', this.aside()); this.all(g => g.look(() => this.q(-0.42, 0.18, 0.95), 2.4)); await this.beat(1.1); this.shot('table'); return this.lines([['iris', 'You have to be so CAREFUL.', 'exhausted'], ['early', 'We\u2019ve got a WHOLE one!', 'delighted']]) }
    await this.lines(choose<Say[]>([[['plunk', 'You\u2019re just in time.', 'happy'], ['iris', 'For what?', 'suspicious'], ['plunk', 'Whatever\u2019s next.', 'relaxed']], [['early', 'HAM! It\u2019s HAM! Everybody, it\u2019s HAM!', 'delighted', 'bigwave'], ['iris', 'We can all see him, Early.', 'smug'], ['early', 'I can see him MORE.', 'proud']], [['pip', 'Your seat\u2019s dry now.', 'innocent'], ['plunk', 'Mine isn\u2019t.', 'concern']]]))
  } private minute: Dish | null = null
  private async bye() {
    this.shot(this.late ? 'two' : 'table'); if (this.late) return this.line(choose<Say>([['early', 'I\u2019m going round ONE more time. So it isn\u2019t lonely.', 'affection', 'wave'], ['early', 'See you tomorrow! \u2026It\u2019s nearly tomorrow. See you NEARLY!', 'delighted', 'bigwave']])); this.P.perf.do('wave')
    await this.line(choose<Say>([['early', 'See you in NINE MINUTES!', 'delighted', 'bigwave'], ['plunk', 'If you\u2019re not finishing your seat, can I put my legs on it?', 'innocent'], ['iris', 'Eight. For company.', 'smug', 'wave'], ['pip', 'I\u2019ll tell them it\u2019s wet again.', 'proud', 'salute']]))
  }

  // ---------------------------------------------------------------- the robot
  /** he's been told to look after table seven, so he looks after it. From very close */
  private *attend(): Script { const B = this.Vb, at = () => this.q(-1.72, 1.42); B.tray = null; yield* this.E.roll(at, 1.7); B.eyes = null; yield dt => { if (B.p.distanceTo(at()) > 0.3) B.to(at(), dt, 1.2, 0.1); else B.face(this.q(0, -0.1), dt); return false } }
  /** up to the table, please */
  private *front(): Script { const B = this.Vb, at = () => this.q(-1.55, -0.10); B.eyes = null; yield dt => B.to(at(), dt, 1.9, 0.12); yield dt => { if (B.p.distanceTo(at()) > 0.35) B.to(at(), dt, 1.2, 0.1); else B.face(this.q(0, -0.12), dt); return false } }
  /** out of everybody's light */
  private *aside(): Script { const B = this.Vb, at = () => this.q(-1.72, 1.42); yield dt => B.to(at(), dt, 1.5, 0.12); yield dt => { if (B.p.distanceTo(at()) > 0.3) B.to(at(), dt, 1.2, 0.1); else B.face(this.q(0, 0), dt); return false } }
  private *off(): Script { const E = this.E, B = this.Vb; B.eyes = null; B.mood = 'plain'; B.bow = 0; B.give = 0; B.tray = 'drinks'; yield* E.roll(() => E.post(), 1.4); yield dt => B.face(this.U.c, dt) }
  private *fetch(c: Course): Script {
    const { E, Vb: B, G } = this; B.mood = 'plain'; B.eyes = null; yield* E.roll(() => E.sill(), 2.3); yield dt => B.face(this.U.at('kitchen'), dt); yield rnd(2, 3.4); if (E.near(E.sill(), 40) > 0 || E.dining) G.sound.ding(this.U.at('satbell')); yield 0.5; B.tray = 'cloche'; B.mood = 'proud'; yield 0.4
    yield* E.roll(() => this.q(-1.60, -0.12), 1.7); yield dt => B.face(this.q(0, -0.12), dt); this.interrupt(() => this.land(c)); yield dt => { B.face(this.q(0, -0.12), dt); return false }
  }
  private take() { const f = this.due; this.due = null; return f }
  /** never mind what he was about to say */
  private interrupt(f: () => Promise<unknown>) { this.due = f; if (this.free) this.G.ui.withdraw() }

  // ---------------------------------------------------------------- what to have
  private async menu() {
    const { G, Vb: B, E } = this, had = new Set((Object.keys(DISHES) as DishId[]).filter(k => this.D.times('ate ' + k) > 0)), last = this.D.get<DishId>('ordered', 'margherita'), note = had.size === 9 ? 'The management would like to thank table 7 for eating everything.' : undefined
    this.P.play('reach', 0.7); await G.wait(0.3); const c = await carte(G.ui.root, G.r, G.place.crowd.things, { had, first: last, tick: () => G.sound.tick(), flip: () => G.sound.act('paper', this.P.pos), hook: f => G.ui.hold(f), note }); if (!c) return; this.D.put('ordered', c.id); this.coming = true
    // he'll want to hear it from Ham
    void this.dir.run('robot', this.front()); this.shot('robot', 0.5); B.mood = 'plain'; G.regard = () => B.head(V()); this.all(g => g.look(() => this.P.a.bonePos('head'), 2)); await this.beat(this.P.answer(c.ask) + 0.25); B.mood = 'thinking'; await this.line(['verbatim', `\u201C${c.ask}\u201D`]); const o = DISHES[c.id]; B.mood = 'plain'; if (o.asked) await this.lines(o.asked); if (o.ask) { const k = await this.ask(o.ask); B.mood = k ? 'puzzled' : 'plain'; await this.lines(o.then![k]) } if (c.id === 'soup' || c.id === 'comet') await this.waitForIt(c.id)
    if (c.id === 'chips') await this.justChips()
    if (this.late) { B.mood = 'plain'; await this.lines([['verbatim', 'The kitchen is closed.'], ['early', 'Oh.', 'disappointed'], ['verbatim', 'I have opened it.']]) } else if (!this.pie && !this.done.has('pie')) { this.done.add('pie'); this.big = true; this.shot('robot', 0.5); await this.lines([['verbatim', 'And for the table?']]); B.bow = 1; await this.beat(1.3); B.bow = 0; B.mood = 'proud'; await this.lines([['verbatim', 'It says it\u2019s fine.'], ['plunk', 'The BIG pizza. For everybody.', 'excited', 'thisbig']]); B.mood = 'puzzled'; await this.lines([['verbatim', 'Everybody. That is seventy-one people.'], ['iris', 'At THIS table, Verbatim.', 'exhausted'], ['verbatim', 'Five. \u2026I had already started to worry.']]) }
    B.mood = 'plain'; B.bow = 1; void this.dir.run('robot', this.fetch(c)); void E; await this.beat(0.5); B.bow = 0
  } private big = false
  private async waitForIt(id: DishId) {
    const B = this.Vb; B.mood = 'shut'; this.all(g => { g.look(() => B.head(V()), 6); g.perf.feel('curious', 0.8, 5) }); await this.beat(2.6); B.mood = 'alarmed'; if (id === 'soup') await this.lines([['verbatim', 'There. That was it.']]); else { this.G.sound.act('wind', B.p); await this.lines([['verbatim', 'There it is now. Excuse me.']]) }
  }
  /** he did say JUST */
  private async justChips() {
    const E = this.E, B = this.Vb, cups = this.cups(); if (!cups.length) return; B.mood = 'proud'; await this.line(['verbatim', 'As you wish.']); this.shot('table'); for (const d of [...cups, ...(this.minute ? [this.minute] : [])]) { E.top.take(d); G_tap(this.G, this.q(0, 0, 0.9)); this.all(g => g.look(() => B.head(V()), 1.2)); await this.G.wait(0.22) } this.minute = null; B.tray = 'drinks'
    this.all((g, k) => { g.perf.feel(k === 'iris' ? 'exhausted' : 'disbelief', 1, 2.4); g.perf.do(k === 'plunk' ? 'exasperated' : 'recoil', { pri: 4 }) }); await this.lines([['plunk', 'I was DRINKING that.', 'shocked'], ['iris', 'He said JUST chips.', 'exhausted']])
  }
  private cups() { const m = this.U.place(7, 0, 0, TOPS.booth); return this.E.top.all.filter(d => d.what === 'glass' && d.p.distanceTo(m) < 1.0) }

  /** and there it is */
  private async land(c: Course) {
    const { G, E, U, Vb: B } = this, o = DISHES[c.id], top = E.top, at = U.place(7, -0.17, -0.47, TOPS.booth), tray = () => top.here(B.head(V()).add(V(Math.sin(B.yaw - 1.2) * 0.25, -0.15, Math.cos(B.yaw - 1.2) * 0.25))); this.coming = false; this.shot('robot', 0.5); await this.line(['verbatim', choose(['For the gentleman.', 'It is hot. Or it is cold. I wasn\u2019t told.', 'As asked.'])])
    B.tray = null; B.give = 1; B.bow = 0.6; const from = tray(), three = c.id === 'wobbler', tiny = c.id === 'sundae', d = three ? top.put('plate', at.clone(), { k: 1.15, from: from.clone(), slide: 0.5, yaw: 0 }) : top.put(o.states[0], at.clone(), { from: from.clone(), slide: 0.5, k: tiny ? 0.2 : 1, yaw: this.faceTo(c.id) }), extra: Dish[] = three ? [0, 1, 2].map(i => top.put((['wobbler', 'wobbler2', 'wobbler3'] as Thing[])[i], at.clone().add(V(Math.cos(i * 2.1 + 0.5) * 0.085, 0.014, Math.sin(i * 2.1 + 0.5) * 0.085)), { from: from.clone(), slide: 0.5, jig: 0.07, yaw: rnd(2.6, 3.4) })) : []
    // tall things wear it like a hat
    const h = o.lid ?? 0.012, lid = top.put('cloche', at.clone().add(V(0, h, 0)), { from: from.clone().add(V(0, h, 0)), slide: 0.5, tip: h > 0.1 ? 0.12 : 0, k: o.dome ?? 1.08 }); await G.wait(0.5); G_tap(G, U.out(at.clone())); this.shot('dish', 0.6); this.all(g => g.look(() => U.out(at.clone()), 8)); G.regard = () => U.out(at.clone()); B.mood = 'proud'; await this.beat(0.7); await this.line(['verbatim', '\u201CTa-da.\u201D']); const y0 = lid.p.y, dir = V(at.x, 0, at.z).normalize()
    G.sound.act('clink', B.p); await G.during(0.6, k => { const e = smooth(0, 1, k), w = Math.max(0, e - 0.35) / 0.65; lid.p.y = y0 + Math.min(1, e * 1.5) * 0.52; lid.p.x = at.x - dir.x * w * 1.0; lid.p.z = at.z - dir.z * w * 1.0; lid.tip = (h > 0.1 ? 0.12 : 0) + e * 0.5 }); top.take(lid); B.give = 0; B.bow = 0; B.tray = this.big ? 'cloche' : 'cloche'; void this.dir.run('robot', this.big ? this.aside() : this.off())
    this.food = { d, c, n: 0, extra }; this.P.perf.feel(o.face, 1.1, 3); this.all(g => g.perf.feel(choose<Emotion>(['amazement', 'delighted', 'curious']), 1, 2.4)); if (three) for (const w of extra) w.jig = 0.12; await this.arrive(c.id)
    if (this.big) { this.big = false; B.tray = 'pizza'; void this.dir.run('robot', this.front()); this.shot('robot', 0.6); await this.beat(0.7); await this.line(['verbatim', 'And the pizza. For five.']); B.tray = null; B.give = 1; this.pie = { d: top.put('pizza', U.place(7, 0.10, 0.20, TOPS.booth), { from: tray(), slide: 0.5, yaw: 0 }), t: 0, n: 0 }; G_tap(G, this.q(0, 0.2, 0.9)); E.dine(E.seven, 'pizza'); this.all((g, k) => { if (k === 'plunk') g.perf.feel('affection', 1.2, 4) }); await this.beat(0.8); B.give = 0; void this.dir.run('robot', this.off()) }
  }
  /** which way round it looks best from here */
  private faceTo(id: DishId) { return id === 'melt' ? 2.4 : id === 'comet' ? 0.5 : id === 'margherita' ? 0.4 : 0.2 }

  // ---------------------------------------------------------------- and what it does when it gets there
  private async arrive(id: DishId) {
    const { G, E } = this
    if (id === 'margherita') { await this.line(['plunk', 'Is that the right way up?', 'confused']); await this.line(['iris', 'IT is.', 'smug']); this.shot('table', 0.6); this.all(g => g.perf.do('tilt', { size: 1.5, pri: 4 })); this.P.a.act.play('tilt', { size: 1.5, pri: 4 }); G.rig.tip = 0.30; await this.beat(1.7); await this.line(['pip', 'Ohhh. THAT\u2019S better.', 'realisation']); G.rig.tip = 0 }
    else if (id === 'melt') { this.shot('pie'); await this.pull(0.10, 1.5); await this.lines([['early', 'My drink\u2019s LEAVING!', 'amazement', 'point'], ['iris', 'Tide\u2019s coming in.', 'neutral']]) }
    else if (id === 'soup') await this.lines([['pip', 'What sort is it?', 'curious'], ['verbatim', 'Tomato. For now.']])
    else if (id === 'wobbler') { this.shot('close', 0.8); await this.lines([['early', 'HELLO!', 'delighted', 'wave'], ['iris', 'Don\u2019t talk to them, Early. You\u2019ll only get fond.', 'concern']]) }
    else if (id === 'horizon') { G.sound.act('wind', this.q(0, 0)); await this.lamps(0.06, 1.4); await this.lines([['plunk', '\u2026Who turned the lights down?', 'nervous'], ['iris', 'It did.', 'neutral']]) }
    else if (id === 'comet') { const g = this.pal('early'); this.shot('table'); g.perf.do('recoil', { pri: 4 }); this.sparks(this.U.place(7, -0.05, -0.62, TOPS.booth + 0.42), 7, '#bfe8f0'); await this.lines([['pip', 'Don\u2019t stand BEHIND it!', 'frightened'], ['early', 'It\u2019s COLD! It\u2019s LOVELY!', 'delighted']]) }
    else if (id === 'lasagne') { this.shot('close', 0.8); await this.lines([['early', 'I can\u2019t see Ham. HAM? Are you still THERE?', 'concern'], ['plunk', 'Which floor\u2019s he on?', 'curious']]) }
    else if (id === 'chips') {
      this.shot('pie'); await this.lines([['iris', 'I\u2019m not hungry.', 'neutral'], ['plunk', 'Nor me.', 'innocent'], ['pip', 'I don\u2019t even LIKE chips.', 'proud']]); await this.beat(0.7); G.sound.act('zip', this.q(0, 0)); this.all(g => { g.perf.do('offer', { pri: 5, tempo: 1.7 }); g.look(() => this.q(-0.17, -0.47, 0.95), 1.5) }); await G.wait(0.38); this.food!.d.what = 'chips3'; this.food!.d.age = 0; this.all(g => E.nibbles(g)); await this.beat(0.8); await this.lines([['iris', 'I had ONE.', 'innocent'], ['early', 'We ALL had one!', 'delighted']]) }
    else if (id === 'sundae') {
      const f = this.food!; this.shot('close', 0.9); await this.beat(1.1); await this.lines([['plunk', '\u2026Is that IT?', 'disappointed'], ['iris', 'Wait.', 'neutral']]); for (let i = 0; i < 3; i++) { G.sound.act('drip', this.q(0, 0)); await G.during(0.42, k => { f.d.k = 0.2 + Math.sin(k * Math.PI) * 0.035 * (i + 1); f.d.jig = 0.05 * i }) } this.shot('table', 0); G.sound.thoomp(this.q(0, 0, 1)); G.sound.fanfare(); G.flicker(); this.sparks(f.d.p.clone().add(V(0, 0.3, 0)), 16, '#ffd34d'); this.all(g => { g.perf.do('recoil', { pri: 5, size: 1.3 }); g.perf.feel('amazement', 1.3, 3) }); this.P.perf.feel('amazement', 1.3, 3); this.P.a.squash.v += 5
      f.d.jig = 0; await G.during(0.5, k => { f.d.k = 0.2 + (1.62 - 0.2) * (1 - Math.pow(1 - k, 3)) * (1 + Math.sin(k * Math.PI) * 0.12) }); E.gasp(this.q(0, 0, 1)); await this.lines([['early', 'AGAIN!', 'delighted', 'pump'], ['iris', 'Give it a few billion years.', 'smug']]); E.dine(E.seven, 'sundae') }
  }
  /** one more mouthful */
  private async bite() {
    const f = this.food!, { G, P, E, U } = this, o = DISHES[f.c.id], n = ++f.n, id = f.c.id, last = n >= o.states.length - 1 || (id === 'wobbler' && n === 3), eat = () => {
      f.d.age = 0.2; if (id === 'wobbler') { const w = f.extra.pop(); if (w) E.top.take(w); G.sound.squelch(P.pos) } else if (id === 'horizon') { f.d.k *= 1.14; G.sound.act('wind', P.pos) } else { f.d.what = o.states[n]; if (id === 'sundae') f.d.k = [1.62, 1.30, 1.05, 1.0][n]; if (id !== 'comet' && id !== 'soup') G.fx.crumbs(U.out(f.d.p.clone()).add(V(0, 0.1, 0)), 3) }
      if (id === 'melt' && n === 1) this.string = { a: () => U.out(f.d.p.clone()).add(V(0, 0.15, 0)), b: () => P.a.bonePos('handR').add(V(0, -0.05, 0)), pluck: 0, k: 0 }
    }
    this.shot('ham', 0.5); G.regard = null; P.table(P_top, this.tool(o.tool), o.tool === 'chip' ? 0.09 : 0.14); await P.bite(eat, id === 'comet' ? 'straw' : 'fork'); G.sound.act(id === 'comet' || id === 'soup' ? 'drip' : 'crunch', P.pos); P.perf.feel(choose<Emotion>(id === 'horizon' ? ['amazement'] : ['delighted', 'happy', 'amazement']), 1.1, 2.6); await this.special(id, n)
    const w = o.bites[n - 1]; if (w) { this.shot('table'); if (w.say) await this.lines(w.say); if (w.ask) { const k = await this.ask(w.ask); if (w.say2) await this.lines(w.say2[k]); await this.chosen(id, n, k) } } this.string = null
    if (last) { this.had++; this.D.did('ate ' + id); if (this.D.times('ate ' + id) === 1 && (Object.keys(DISHES) as DishId[]).every(k => this.D.times('ate ' + k) > 0)) this.due = () => this.lines([['pip', 'That\u2019s EVERYTHING. He\u2019s eaten EVERYTHING.', 'amazement'], ['iris', 'What\u2019s left?', 'curious'], ['plunk', '\u2026The menu.', 'concern']]); this.P.table(P_top); if (id === 'horizon') await this.unfinished(f.d); else { const d = f.d; f.extra.forEach(x => E.top.take(x)); void G.wait(id === 'soup' || id === 'comet' ? 6 : 9).then(() => E.top.take(d)) } this.food = null }
  }
  private tool(t: string | null) { return t ? this.G.place.crowd.things.one(t as Thing) : null }
  private async special(id: DishId, n: number) {
    const { G, P, E, U } = this, f = this.food!
    if (id === 'melt' && n === 1) { this.shot('table', 0.5); this.all(g => g.look(() => this.q(-0.25, -0.6, 1.15), 3)); await this.beat(0.9); const g = this.pal('pip'); if (!this.late) { g.perf.do('point', { pri: 5 }); await this.beat(0.45) } if (this.string) this.string.pluck = 1; G.sound.pluck(this.q(0, 0, 1)); await this.beat(0.8) }
    if (id === 'soup') { G.sound.chime(this.q(0, 0, 1), 0.9); this.sparks(f.d.p.clone().add(V(0, 0.1, 0)), 4, n === 1 ? '#a9d9bd' : '#5fb6c4'); await this.beat(0.6) }
    if (id === 'comet') { if (n === 1) { P.a.act.play('shiver', { pri: 5 }); P.perf.feel('forced', 1.2, 2.6); await this.beat(1.4); P.a.act.stop('shiver') } if (n === 2) { this.shot('table'); await this.lines([['pip', 'Three. Two.', 'concentrating']]); P.a.squash.v += 6; P.perf.feel('shocked', 1.2, 1); G.sound.boing(P.pos); for (const d of [...this.cups(), ...(this.pie ? [this.pie.d] : [])]) { const y = d.p.y; void G.during(0.4, k => { d.p.y = y + Math.sin(k * Math.PI) * 0.09 }) } this.all(g => g.perf.do('startle', { pri: 5 })); await this.beat(0.7) } }
    if (id === 'wobbler' && n === 2 && !this.late) { const w = f.extra[0]; if (!w) return; this.shot('pie'); w.jig = 0.25; await this.beat(0.7); const a = w.p.clone(), b = U.place(7, 0.42, 0.10, TOPS.booth + 0.012); G.sound.boing(this.q(0, 0)); await G.during(0.55, k => { w.p.lerpVectors(a, b, k); w.p.y += Math.sin(k * Math.PI) * 0.32 }); this.all(g => { g.perf.feel('shocked', 1.1, 1.6); g.look(() => U.out(w.p.clone()), 4) }); await this.beat(0.35); this.jar = E.top.put('glass', b.clone(), { k: 1.25, tip: 0 }); G_tap(G, U.out(b.clone())); w.jig = 0.12; this.pal('pip').perf.do('offer', { pri: 5 }) }
    if (id === 'horizon' && n === 1) { this.shot('pie'); await this.pull(0.16, 1.8) } if (id === 'horizon' && n === 3) { const t = P.a.bonePos('handR'); P.table(P_top); G.sound.thoomp(t); this.sparks(f.d.p.clone().add(V(0, 0.2, 0)), 5, '#ffd34d'); P.perf.feel('shocked', 1.2, 2); await this.beat(0.6) }
    void E
  } private jar: Dish | null = null
  /** what came of that */
  private async chosen(id: DishId, n: number, k: number) {
    const { G, E, U } = this, f = this.food!
    if (id === 'wobbler' && n === 2) {
      const w = f.extra[0], j = this.jar; if (!w) return; if (j) { E.top.take(j); this.jar = null; G.sound.act('clink', this.q(0, 0)) } if (k) await this.lines([['pip', '\u2026He won\u2019t GO back.', 'concern'], ['iris', 'Would you?', 'sarcastic']]); f.extra = []; w.from = null; w.jig = 0; const run: [number, number, number][] = [[0.42, 0.10, 0], [0.05, 0.42, 0], [-0.55, 0.62, 0], [-1.3, 0.75, -0.72], [-2.1, 1.3, -0.72], [-3.2, 1.9, -0.86]]; this.shot('table', 0.4); this.all(g => g.look(() => U.out(w.p.clone()), 4)); for (let i = 1; i < run.length; i++) { const a = U.place(7, run[i - 1][0], run[i - 1][1], TOPS.booth + run[i - 1][2]), b = U.place(7, run[i][0], run[i][1], TOPS.booth + run[i][2]); G.sound.boing(U.out(a.clone())); await G.during(0.34, q => { w.p.lerpVectors(a, b, q); w.p.y += Math.sin(q * Math.PI) * 0.22; w.yaw += 0.1 }) }
      E.top.take(w); this.D.did('let it go'); await this.line(['early', 'RUN! \u2026It\u2019s RUNNING!', 'delighted', 'pump']); E.shriek(); await this.beat(1.4); f.n = 3; this.had++; this.D.did('ate wobbler'); const d = f.d; void G.wait(8).then(() => E.top.take(d)); this.food = null }
    if (id === 'chips' && n === 2) { if (k === 0) { this.P.table(P_top, this.tool('chip'), 0.09); this.shot('ham', 0.5); this.all(g => g.look(() => this.P.a.bonePos('head'), 5)); await this.P.bite(() => { f.d.what = 'chips0' }); this.P.perf.feel('delighted', 1.2, 3); await this.beat(1.0); this.shot('table'); await this.lines([['plunk', 'Was it the best one?', 'affection'], ['plunk', 'It always IS.', 'sad', 'sigh']]) } else { f.d.what = 'chips0'; const g = this.pal(this.late ? 'early' : 'plunk'); this.all(q => q.perf.feel('affection', 1, 3)); E.nibbles(g); if (this.late) await this.lines([['early', '\u2026I\u2019m going to eat it in HALVES. So there\u2019s two.', 'affection']]); else { this.D.did('last chip'); await this.lines([['plunk', '\u2026For ME?', 'amazement'], ['plunk', 'I\u2019m going to make this LAST.', 'affection']]); await this.beat(0.5); E.idle(g); await this.lines([['iris', 'Well?', 'curious'], ['plunk', '\u2026It didn\u2019t.', 'sad']]) } } }
  }
  /** nobody's ever finished one */
  private async unfinished(d: Dish) {
    const { G, E } = this; this.dir.cancel('robot'); const B = this.Vb; B.tray = 'cloche'; B.at(this.q(-1.9, 0.9), 0); void this.dir.run('robot', this.front()); this.shot('robot', 0.6); await this.beat(0.9); await this.lines([['verbatim', 'Have you finished?'], ['iris', 'Nobody\u2019s finished.', 'neutral'], ['verbatim', 'Then I shall need both hands.']]); B.tray = null; const lid = E.top.put('cloche', d.p.clone().add(V(0, 0.5, 0)), { k: 1.3 }); await G.during(0.4, k => { lid.p.y = d.p.y + 0.5 * (1 - k * k) }); G_tap(G, this.q(0, 0)); E.top.take(d, lid); B.tray = 'cloche'; await this.lamps(1, 0.8); this.all(g => { g.perf.feel('relief', 1, 2); g.perf.do('sigh') }); if (!this.late) await this.line(['plunk', 'It had my GOOD side.', 'sad']); this.owed = this.clock + 45; void this.dir.run('robot', this.off())
  } /** it gives things back. Not always the same things */ private owed = 0

  // ---------------------------------------------------------------- passing the time
  private async chat() {
    this.left--; const t = this.late ? (this.quiet ??= bag(TOPICS_LATE))() : (this.loud ??= bag(TOPICS))(); this.shot(this.late ? 'two' : 'table'); await this.lines(t.say); if (t.ask) { const k = await this.ask(t.ask); await this.lines(t.then![k]) } if (t.toast) await this.toast(); if (t.clock) await this.bing()
  }
  /** to table seven */
  private async toast() { const E = this.E; for (const g of E.seven.who) { g.cheers = 1; g.perf.feel('delighted', 1.1, 3) } this.P.play('cheer', 1.8); await this.beat(0.7); this.G.sound.act('clink', this.q(0, 0, 1)); this.G.sound.act('clink', this.q(0.2, 0.2, 1)); await this.beat(1.2); for (const g of E.seven.who) g.cheers = 0 }
  private async bing() { this.G.sound.bell(this.q(6, 0, 3)); await this.beat(0.8); this.G.ui.shout('The clock', 'WOULD EARLY PLEASE COME HOME. WHEN HE\u2019S READY. BING BONG.', '#5fb6c4', 4.4); await this.beat(2.6); await this.lines([['early', '\u2026That\u2019s my mum.', 'affection'], ['early', 'She never says \u201Cwhen he\u2019s ready\u201D to ANYBODY else.', 'proud']]) }
  /** with your nose on the glass. What's out there, and how close a look */
  private pane(at: THREE.Vector3, fov: number, secs = 0) { this.view = 'pane'; this.G.rig.frame(this.nose(at), at, { fov: fov * (this.G.rig.portrait ? 1.5 : 1), secs, sway: secs ? 0.05 : 0.25, hide: true, wide: 0.3, far: true }) }
  private nose(at: THREE.Vector3) { const from = this.q(3.0, 0, 1.42); return from.addScaledVector(V().subVectors(at, from).setY(0).normalize(), 0.45) }
  /** there's always something going past */
  private async outside() {
    const { U, G } = this, home = G.place.town.at('door6'), at = this.q(0, 0), a = Math.atan2(at.x - U.c.x, at.z - U.c.z), b = Math.atan2(home.x - U.c.x, home.z - U.c.z), off = Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b))), out = () => this.q(6, 0, 0.6); this.shot('outside', 0.9); G.regard = out; this.all(g => g.look(out, 9)); await this.beat(1.3)
    if (off < 0.62) {
      const first = !this.done.has('home'), up = home.clone().add(V(0, 1.6, 0)); this.done.add('home'); this.pane(up, 34); await this.beat(0.7); if (first) await this.lines(this.late ? [['early', 'That\u2019s YOUR window. The one that\u2019s on.', 'affection']] : [['iris', 'That\u2019s your house.', 'neutral'], ['plunk', 'Somebody\u2019s left the light on.', 'affection']]); const k = await this.ask(['Wave', 'It\u2019s not going anywhere']); if (k === 0) await this.wave(up); else await this.line([this.late ? 'early' : 'iris', this.late ? 'WE are, though!' : 'No. We are.', 'smug'])
    } else { const n = V(at.x - U.c.x, 0, at.z - U.c.z).normalize(), t = V(U.c.x, 2, U.c.z).addScaledVector(n, 40); this.pane(t, 52); await this.beat(0.7); await this.line(choose(this.late ? OUT_LATE : OUT)); await this.beat(1.4) }
    this.shot(this.late ? 'two' : 'table', 0)
  }
  /** it's a long way. They might not see */
  private async wave(up: THREE.Vector3) {
    const { G, P } = this; this.shot('outside', 0); P.perf.do('bigwave', { pri: 5 }); this.all(g => { g.look(() => this.q(6, 0, 0.6), 6); g.perf.do('bigwave', { pri: 4 }) }); await this.beat(1.7); const T = G.place.town, /* the one over the front door */ w = T.paneAt(up.clone().add(V(0.3, 1.6, 0))); this.pane(up, 30); up = up.clone().add(V(0, 1.1, 0)); await G.wait(0.05); this.pane(up, 11, 1.5); await this.beat(2.3)
    for (const s of [0, 1, 0, 1]) { T.lamp(w, !!s); G.sound.tick(); await G.wait(s ? 0.42 : 0.36) } await this.beat(0.9); this.shot(this.late ? 'two' : 'table', 0); P.perf.feel('affection', 1.2, 4); this.D.did('waved home'); await this.lines(this.late ? [['early', 'They said GOODNIGHT!', 'amazement'], ['early', 'With the LIGHT!', 'delighted']] : [['early', 'They WAVED! With the LIGHT!', 'delighted', 'pump'], ['iris', 'That\u2019s your mum. She\u2019d know you anywhere.', 'affection'], ['pip', 'It\u2019s fifty-four metres.', 'proud'], ['iris', 'Anywhere, Pip.', 'affection']])
  }

  // ---------------------------------------------------------------- the last slice
  private async lastSlice() {
    const { G, E, U } = this, d = this.pie!.d, at = () => U.out(d.p.clone()); this.done.add('slice'); this.all(g => { E.idle(g); g.look(at, 12) }); this.shot('pie', 0.9); G.regard = at; await this.beat(1.6); const L = ['plunk', 'iris', 'pip', 'early'] as Friend[]; for (const k of L) { const g = this.pal(k); g.perf.glance(() => this.pal(L[(L.indexOf(k) + 1) % 4]).face, 0.8); g.perf.feel(k === 'plunk' ? 'sad' : 'suspicious', 1, 5); await this.beat(0.5) } await this.line(['pip', '\u2026There\u2019s one left.', 'suspicious']); await this.beat(0.4)
    const k = await this.ask(['Give it to Plunk', 'Cut it in five', 'Race you', 'Nobody move'])
    if (k === 0) { d.what = 'pan'; const g = this.pal('plunk'); g.has('slice', 'handR'); G.sound.star(); this.shot('table'); g.perf.feel('amazement', 1.2, 3); this.D.did('gave it to Plunk'); await this.lines([['plunk', '\u2026For me?', 'amazement'], ['plunk', 'I\u2019ll never forget this.', 'affection'], ['iris', 'He\u2019ll have forgotten by pudding.', 'smug'], ['plunk', 'What pudding?', 'excited']]); E.idle(g) }
    else if (k === 1) { await this.lines([['iris', 'Forty-five degrees. Between five. Nine each.', 'concentrating', 'count'], ['iris', 'Somebody hold the pepperoni.', 'concentrating']]); d.what = 'pan'; G.sound.act('box', at()); this.all(g => E.nibbles(g)); await this.beat(0.9); await this.lines([['early', 'It\u2019s a whole PIZZA! For somebody SMALL!', 'delighted'], ['plunk', '\u2026I think I breathed mine.', 'confused']]); this.all(g => E.idle(g)) }
    else if (k === 2) {
      this.shot('table', 0.3); this.all(g => { g.perf.feel('excited', 1.2, 2); g.perf.do('offer', { pri: 5, tempo: 2 }) }); this.P.play('reach', 0.6); G.sound.act('zip', at()); await G.wait(0.26); G.sound.squelch(at()); d.what = 'pan'; const s = E.top.put('slice', d.p.clone().add(V(0, 0.15, 0)), { yaw: 0 }), a = s.p.clone(), b = this.shade(); this.sparks(a.clone(), 6, '#ffbe3c'); await G.during(0.55, q => { s.p.lerpVectors(a, b.p, q); s.p.y += Math.sin(q * Math.PI) * 0.12; s.yaw += 0.35 }); E.top.take(s); this.stick(); G.sound.squelch(at()); this.D.put('slice', true); this.shot('up', 0.5); this.all((g, w) => { g.look(() => U.out(b.p.clone()), 5); g.perf.feel(w === 'iris' ? 'amazement' : 'shocked', 1.1, 3) }); G.regard = () => U.out(b.p.clone()); await this.beat(1.7); await this.lines([['plunk', '\u2026It\u2019s looking at us.', 'sad'], ['pip', 'If it falls, I\u2019m underneath it.', 'proud'], ['iris', 'That\u2019s OURS now. That\u2019s up there for good.', 'amazement']]) }
    else { this.shot('pie'); await this.beat(1.8); this.all(g => g.perf.feel('concentrating', 1, 5)); this.dir.cancel('robot'); const B = this.Vb; B.tray = null; B.at(this.q(-1.9, 1.0), 0); await G.during(0.9, () => B.to(this.q(-1.35, 0.1), 0.033, 1.7, 0.1)); this.shot('robot', 0.4); await this.line(['verbatim', 'Nobody has moved. You have finished.']); d.what = 'pan'; B.tray = 'tray'; G.sound.act('clink', at()); this.all((g, w) => { g.perf.feel(w === 'iris' ? 'exhausted' : 'shocked', 1.2, 3); g.perf.do(w === 'iris' ? 'facepalm' : 'exasperated', { pri: 5 }) }); await this.lines([['plunk', 'NOOOOO.', 'shocked'], ['iris', 'You have to be SO careful.', 'exhausted']]) }
    void this.dir.run('robot', this.off()); const p = this.pie!.d; void G.wait(5).then(() => E.top.take(p)); this.pie = null
  }
  /** on the lamp over table seven, just where everybody can see it */
  private shade() { const p = this.U.place(7, -0.24, -0.06, 2.10); return { p } }
  private stick() { if (this.stuck && this.E.top.all.includes(this.stuck)) return; const { p } = this.shade(); this.stuck = this.E.top.put('slice', p, { yaw: Math.PI * 1.5, tip: -0.75, k: 1 }) }

  // ---------------------------------------------------------------- don't look now
  private async dontLook() {
    this.done.add('keith'); const { G, E, U } = this, K = E.by.get(KEITH)!, s = E.sits.find(x => x.who.includes(K)); if (!s || !K.e.shown) return; const mine = this.pal('iris'); mine.perf.feel('forced', 1, 3); this.shot('table'); await this.line(['iris', 'Don\u2019t look now.', 'forced']); this.all(g => { g.look(() => K.face, 3.4); g.perf.feel('curious', 1, 3) }); G.regard = () => K.face; await this.beat(0.7); s.party.on = false; K.look(() => this.head('iris'), 0.1)
    const him = () => { const c = U.slot(4), n = V(U.c.x - c.x, 0, U.c.z - c.z).normalize(), from = K.face.clone().addScaledVector(n, 2.25).add(V(-n.z * 0.35, 0.28, n.x * 0.35)); this.clear(from, K.face, K); G.rig.frame(from, K.face.clone().add(V(0, -0.20, 0)), { fov: G.rig.portrait ? 48 : 36, secs: 0, sway: 0.12, wide: 0.3 }); this.view = 'keith' }
    him(); await this.line(['iris', 'I SAID don\u2019t.', 'exhausted']); await this.lines([['pip', 'That\u2019s Mr. PUMICE.', 'amazement'], ['plunk', 'From SCHOOL?', 'shocked'], ['early', 'He\u2019s EATING!', 'amazement'], ['keith', 'To the GUTTER BALLS!', 'delighted', 'pump'], ['pip', 'What does it say on his shirt?', 'suspicious'], ['iris', '\u2026\u201CKeith\u201D.', 'disbelief']])
    this.clear(); this.shot('table', 0); this.all((g, w) => { g.look(() => this.pal(w === 'plunk' ? 'pip' : 'plunk').face, 3); g.perf.feel('shocked', 1.3, 3.4) }); this.P.perf.feel('shocked', 1.2, 3); await this.beat(1.9); await this.line(['plunk', 'He can\u2019t be a KEITH.', 'frightened']); K.look(() => this.head('early'), 8); K.perf.feel('delighted', 1.1, 5); K.perf.do('bigwave', { pri: 5 }); this.all(g => { g.look(() => K.face, 1.0); g.perf.feel('panicked', 1.2, 1.8) }); await this.beat(0.9); await this.line(['early', 'He\u2019s SEEN us!', 'panicked'])
    const k = await this.ask(['Wave back', 'Hide']); if (k === 0) { this.P.perf.do('wave', { pri: 5 }); await this.beat(0.6); him(); await this.lines([['keith', 'HAMILTON! It\u2019s KEITH! \u2026On THURSDAYS!', 'delighted', 'bigwave']]) } else { this.shot('table', 0.2); this.all((g, w) => { g.perf.do(w === 'plunk' ? 'hide' : 'cower', { pri: 6 }); g.perf.feel('frightened', 1.1, 3) }); this.P.a.act.play('cower', { pri: 6 }); await this.beat(2.0); this.P.a.act.stop('cower'); this.all(g => { g.perf.stop('cower'); g.perf.stop('hide') }); await this.lines([['iris', 'He can see your hat, Plunk.', 'neutral'], ['plunk', 'It isn\u2019t MINE.', 'confused']]) }
    s.party.on = true; this.clear(); this.shot('table', 0); await this.lines([['plunk', '\u2026We\u2019ve got double Keith on Monday.', 'disbelief']]); this.all(g => { g.perf.do(choose<Gesture>(['stifle', 'laugh']), { pri: 4 }); g.perf.feel('delighted', 1, 2.6) }); this.D.did('Keith'); await this.beat(1.6)
  }

  // ---------------------------------------------------------------- odds and ends
  /** everything on the table fancies a closer look at what's in front of him */
  private pull(d: number, secs: number) { const to = this.food!.d.p, L = this.cups().map(c => { const v = V(to.x - c.p.x, 0, to.z - c.p.z), l = v.length(); return { c, a: c.p.clone(), v: v.multiplyScalar(Math.min(d, Math.max(0, l - 0.26)) / Math.max(l, 0.01)) } }); this.G.sound.act('scrape', this.q(0, 0, 1)); return this.G.during(secs, k => { const e = smooth(0, 1, k); for (const q of L) q.c.p.copy(q.a).addScaledVector(q.v, e) }) }
  private async lamps(k: number, secs = 0) { const a = this.lit, set = (v: number) => { this.lit = v; const f = (n: number) => Math.max(0, 1 - (1 - v) * n), m: Record<string, [number, number, number]> = this.late ? { ...EVENING } : {}; if (v < 0.999) for (const [n, w] of [['satbooth', 1.1], ['satceil', 1], ['sathall', 0.85], ['satsign', 0.6], ['satoven', 0.5]] as const) { const b = m[n] ?? [1, 1, 1]; m[n] = [b[0] * f(w), b[1] * f(w), b[2] * f(w * 0.9)] } this.U.light(m) }; if (a === k && !secs) return; if (!secs) return set(k); let t = 0; await this.G.during(secs, (q, dt) => { t += dt; if (t > 0.05 || q >= 1) { t = 0; set(a + (k - a) * q) } }) }
  private sparks(p: THREE.Vector3, n: number, col: string) { const w = this.U.out(p.clone()); for (let i = 0; i < n; i++) { const a = (i / n) * 6.28 + rnd(0.5); this.G.fx.add('star', w, { v: V(Math.cos(a) * rnd(0.6, 1.5), rnd(0.8, 2.2), Math.sin(a) * rnd(0.6, 1.5)), g: 3.2, drag: 1, life: rnd(0.6, 1.1), size: rnd(0.03, 0.06), spin: 4, col }) } }
  /** a strand of cheese, as many pieces of it as it takes */
  private draw = (T: Things) => {
    const s = this.string; if (!s) return; const a = s.a(), b = s.b(), n = 7, sag = Math.max(0, 0.42 - a.distanceTo(b)) * 0.35, at = (k: number, o: THREE.Vector3) => { o.lerpVectors(a, b, k); o.y -= Math.sin(k * Math.PI) * sag; o.y += Math.sin(k * Math.PI) * Math.sin(this.G.time * 60) * 0.035 * s.pluck; return o }, p = V(), q = V(); for (let i = 0; i < n; i++) { at(i / n, p); at((i + 1) / n, q); DN.copy(q).sub(p); const l = DN.length(), w = 1 - Math.sin(((i + 0.5) / n) * Math.PI) * 0.45; if (l < 1e-4) continue; T.put('strand', M.compose(p, Q.setFromUnitVectors(UP, DN.divideScalar(l)), S1.set(w, l, w))) }
  }

  update(dt: number) {
    const { E, U, G, P } = this; if (!U.in || !E.ready || !E.hour) return; this.dir.update(dt); if (this.string) this.string.pluck = damp(this.string.pluck, 0, 1.6, dt)
    if (this.on) {
      if (this.pie) { const p = this.pie; p.t += dt * (this.free ? 1 : 0.7); const n = p.t > 62 ? 3 : p.t > 38 ? 2 : p.t > 16 ? 1 : 0; if (n !== p.n) { p.n = n; p.d.what = (['pizza', 'pizza5', 'pizza2', 'pizza1'] as Thing[])[n]; if (n === 3) this.next.push(() => this.lastSlice()) } }
      if (this.free) { this.clock += dt; if (!this.late && !this.done.has('keith') && this.clock > 26) { this.done.add('keith'); this.next.push(() => this.dontLook()) } if (this.owed && this.clock > this.owed) { this.owed = 0; this.next.push(() => this.returned()) } if (this.next.length && !this.due && G.ui.offering && this.clock > this.rest) { this.rest = this.clock + 7; this.interrupt(this.next.shift()!) } } return
    }
    // from across the room
    const d = P.pos.distanceTo(this.q(-0.6, 0)); if (G.mode === 'play' && !P.seat && this.called === 0 && d < 7.2 && E.busy < 5.2) { this.called = 1; void this.dir.run('call', this.call()) }
  } private next: (() => Promise<unknown>)[] = []; private rest = 5
  /** a lap later, it wants you to have this */
  private async returned() { const { G, E, U } = this, p = U.place(7, -0.20, -0.44, TOPS.booth + 0.01); G.sound.thoomp(this.q(0, 0, 1)); const s = E.top.put('spoon2', p.clone().add(V(0, 0.10, 0)), { from: p.clone().add(V(0, 0.9, 0)), slide: 0.4, tip: 1.45 }); this.shot('dish', 0.4); this.all(g => g.look(() => this.q(-0.2, -0.44, 0.9), 4)); await this.beat(1.0); if (this.late) await this.lines([['early', 'It gave your spoon BACK!', 'delighted'], ['early', '\u2026That isn\u2019t your spoon.', 'confused']]); else await this.lines([['plunk', 'It gave your spoon back.', 'amazement'], ['iris', 'That\u2019s not his spoon.', 'suspicious'], ['pip', 'Then whose spoon IS it?', 'frightened']]); void G.wait(20).then(() => E.top.take(s)) }
  /** HAM! OVER HERE! */
  private *call(): Script {
    const E = this.E, me = () => this.P.a.bonePos('head'), late = this.late, s = E.seven; s.party.on = false; try {
      const e = this.pal('early'); e.look(me, 7); e.perf.feel('delighted', 1.2, 5); e.perf.do('bigwave', { pri: 5 }); yield Math.max(0.6, E.say(e, late ? 'Ham! Over HERE! It\u2019s QUIET!' : 'HAM! Over HERE! You\u2019re LATE! We\u2019ve been round TWICE!', 'delighted', undefined, 11)) + 0.4; if (late) { e.perf.hush(); return }
      const i = this.pal('iris'); i.look(e, 2); yield E.say(i, 'Once and a bit. He counts with his feet.', 'smug', undefined, 11) + 0.4; i.look(me, 4); e.perf.do('bigwave', { pri: 5 }); for (const k of ['plunk', 'pip'] as Friend[]) { this.pal(k).look(me, 4); this.pal(k).perf.do('wave', { pri: 4 }) } yield 1.6
    } finally { for (const g of s.who) g.perf.hush(); s.party.on = true }
  }
  label() { if (this.spot) this.spot.verb = this.late ? 'Sit with Early' : 'Sit with them' }
}
const P_top = TOPS.booth - 0.13
const G_tap = (G: Game, p: THREE.Vector3) => G.sound.act('tap', p)
const OUT: Say[] = [['pip', 'That\u2019s the shuttle. It\u2019s four minutes late. It\u2019s ALWAYS four minutes late.', 'proud'], ['plunk', 'Everybody looks so small. Even me, probably.', 'amazement'], ['early', 'Hello, ROOF! Hello, OTHER roof!', 'delighted', 'wave'], ['iris', 'That star\u2019s a seven.', 'neutral'], ['plunk', 'Do you think anybody\u2019s looking up at us, thinking \u201Cthat lamp\u2019s got Plunk in it\u201D?', 'curious'], ['pip', 'If you drop a pea from here it takes one point eight seconds. I\u2019ve got a spreadsheet.', 'proud']]
const OUT_LATE: Say[] = [['early', 'They\u2019re all going out. One at a time. Like somebody\u2019s counting.', 'affection'], ['early', 'Goodnight, shops.', 'sleepy', 'wave'], ['early', 'I like it best when you can\u2019t see the edges.', 'relaxed']]
void clamp
