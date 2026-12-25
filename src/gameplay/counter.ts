/**
 * The counter. One shy barman, one organ, and the only person in the room who came on their own.
 * The first time, he hasn't got a usual. After that he has, and it's on its way before he's sat down.
 */
import * as THREE from 'three'
import type { Gesture } from '../acting/clips'
import { Director, type Script } from '../acting/director'
import type { Emotion } from '../acting/expressions'
import { bag } from '../core/bits'
import { clamp, damp, dampAngle, rnd, smooth, wrap } from '../core/math'
import type { Guest, Layer } from '../life/party'
import type { Dish } from '../life/service'
import type { Thing } from '../render/things'
import type { Goings } from './goings'

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), RAD = Math.PI / 180
/** which stool, and where that is, in degrees round the kitchen. LANE: how far out a glass goes by. INSIDE: where Basil's worn the floor away */
const STOOL = 6, HIS = 141.2, HERS = 154.4, LANE = 3.24, TOP = 1.052, INSIDE = 2.24, POST = 100, SIZE = 1.22
const DRINKS: Thing[] = ['fizz1', 'fizz2', 'fizz3'], TOPS: Thing[] = ['cherry', 'brolly', 'gherkin'], MOOD = ['Happy', 'Thinking', 'One that BITES'], BITS = ['Cherry', 'Umbrella', 'Gherkin']
/** what each of them does to a chord */
const CHORD = [[523, 659, 784, 1047], [220, 330, 392, 523], [311, 330, 440, 466]]
/** from, at: degrees round the kitchen, out from the middle, up. Then how wide a lens. The second is for telephones held the other way up */
type At = [number, number, number]; type View = [from: At, at: At, fov: number, sway: number]
const VIEWS: Record<string, [View, View]> = {
  bar: [[[179, 2.50, 1.62], [143, 2.95, 1.16], 50, 0.3], [[176, 2.55, 1.66], [141, 3.35, 1.14], 60, 0.2]],
  ham: [[[152, 2.30, 1.52], [141.5, 3.70, 1.24], 42, 0.2], [[149, 2.20, 1.56], [141.4, 3.72, 1.20], 56, 0.2]],
  basil: [[[147.6, 3.66, 1.66], [120, 2.20, 1.12], 48, 0.25], [[147.6, 3.62, 1.62], [120, 2.20, 1.16], 58, 0.2]],
  tap: [[[148, 2.86, 1.66], [175, 2.72, 1.24], 46, 0.2], [[147, 2.86, 1.70], [174, 2.70, 1.20], 60, 0.2]],
  umber: [[[126, 2.55, 1.50], [153, 3.80, 1.30], 40, 0.2], [[126, 2.55, 1.52], [152.5, 3.80, 1.26], 54, 0.2]],
  run: [[[167, 2.90, 1.60], [120, 3.24, 1.06], 56, 0.1], [[167, 2.90, 1.72], [122, 3.26, 0.96], 72, 0.1]],
  lorry: [[[113, 2.62, 1.50], [90, 3.52, 1.20], 44, 0.2], [[112, 2.55, 1.54], [91, 3.52, 1.14], 60, 0.2]],
}
/** the sort of thing you think, on one of those */
const THOUGHTS = ['If we\u2019re going round\u2026 is the street going round US?', 'Do my socks KNOW they\u2019re a pair?', 'Who tells the lamps it\u2019s evening?', 'Everybody in here is somebody\u2019s \u201Cthem\u201D.', 'If I stay up late ENOUGH\u2026 is it early?', 'What does Plunk dream about? \u2026No. I KNOW what Plunk dreams about.', 'The stars were all somebody\u2019s Tuesday.', 'What did I come IN here for?']

export class Counter {
  dir = new Director(); /** he's got the seat */ on = false; private cup: Dish[] = []; private hers: Dish[] = []; /** how much is left in it */ private left = 0; private think = bag(THOUGHTS)
  /** where Basil's hands are wanted: somewhere in the room, or nowhere in particular */ private R: (() => THREE.Vector3) | null = null; private L: (() => THREE.Vector3) | null = null; private kr = 0; private kl = 0; private was: Layer | null = null
  constructor(private S: Goings) {}
  private get G() { return this.S.G } private get E() { return this.S.E } private get U() { return this.S.U } private get P() { return this.S.P } private get D() { return this.G.diary } private get late() { return this.E.hour === 'late' }
  private get B() { return this.E.hands.basil.g } /** the one with the book. Comet Lane, just the door so far */ private get umber() { return this.S.by('s.alone') }
  private at(a: number, r = LANE, y = TOP) { return this.S.k(a, r, y) }
  private bearing(p: THREE.Vector3) { const c = this.U.c; return Math.atan2(-(p.z - c.z + 2.6), p.x - c.x - 0.4) / RAD }
  private get stool() { const s = (this.U.data.stools as { p: number[]; yaw: number }[])[STOOL]; return { p: V(s.p[0], s.p[1], s.p[2]), yaw: s.yaw } }

  story() {
    const { G, P } = this
    G.spot({ id: 'satstool', kind: 'sit', verb: 'Sit at the counter', r: 1.25, at: () => this.stool.p.add(V(0, 0.75, 0)), on: () => this.U.in && this.E.ready && !!this.E.hour && !P.seat && !this.S.now, act: () => this.sit() })
    G.spot({ id: 'satsip', kind: 'use', verb: 'Have a sip', r: 2.5, seated: () => true, at: () => this.at(HIS, 3.3, TOP + 0.45), on: () => this.on && this.left > 0 && !!P.seat, act: () => this.sip(true) })
  }
  reset() { this.dir.cancel(); this.drop(); this.on = false; this.R = this.L = null }
  private drop() { this.E.loose.take(...this.cup, ...this.hers); this.cup = []; this.hers = []; this.left = 0 }
  update(dt: number) { this.kr = damp(this.kr, this.R ? 1 : 0, 8, dt); this.kl = damp(this.kl, this.L ? 1 : 0, 8, dt); this.dir.update(dt) }

  // ---------------------------------------------------------------- the camera sits further along
  private view = ''
  private shot(n: string, secs = 0.7) { const w = VIEWS[n][this.G.rig.portrait ? 1 : 0]; this.view = n; this.G.rig.frame(this.at(...w[0]), this.at(...w[1]), { fov: w[2], secs, sway: w[3], wide: this.G.rig.portrait ? 0.3 : 1.6 }) }
  private beat(secs: number) { return new Promise<void>(ok => { let over = false; const end = () => { if (over) return; over = true; this.G.ui.await(null); ok() }; this.G.ui.await(end); void this.G.wait(secs).then(end) }) }
  private async line(g: Guest, s: string, e: Emotion = 'neutral', act?: Gesture, gap = 0.25) { const G = this.G; G.regard = () => g.face; if (G.rig.portrait && this.view !== 'run') { const v = g === this.B ? 'basil' : g === this.umber ? 'umber' : ''; if (v && this.view !== v && this.view !== 'tap') this.shot(v, 0.5) } const secs = this.S.say(g, s, e, act); await this.beat(secs + gap); g.perf.hush() }
  private async ask(...items: string[]) { const G = this.G; if (G.rig.portrait) this.shot('ham', 0.5); G.regard = null; const k = Math.max(0, await G.ui.offer(items, { quiet: true })), secs = this.P.answer(items[k]); for (const g of [this.B, this.umber]) if (g.e.shown) g.look(() => this.P.a.bonePos('head'), 2.4); await this.beat(secs + 0.15); return k }

  // ---------------------------------------------------------------- Basil, who'd rather it was a machine
  /** the way somebody's hands see it */
  private reach(g: Guest, q: THREE.Vector3, o: THREE.Vector3) { const e = g.e, p = e.root.position, y = e.root.rotation.y, s = e.size, x = (q.x - p.x) / s, z = (q.z - p.z) / s; return o.set(x * Math.cos(y) - z * Math.sin(y), (q.y - p.y) / s - e.chestY, x * Math.sin(y) + z * Math.cos(y)) }
  /** hands that don't know what to do, until there's something to do */
  private serves = (): Layer => { const r = V(), l = V(), q = V(); return g => { const e = g.e, arm = e.kind.arm, w = e.talking > 0 ? 1.6 : 1; e.act.mark('front', 1, l); l.x *= 0.30; l.y -= arm * 0.22; r.copy(l); r.x = -l.x; r.x += Math.sin(g.T * 7.3) * 0.012 * w; l.y += Math.sin(g.T * 8.1) * 0.012 * w; if (this.kr > 0.01) r.lerp(this.reach(g, (this.R ?? this.lastR)(), q), this.kr); if (this.kl > 0.01) l.lerp(this.reach(g, (this.L ?? this.lastL)(), q), this.kl); if (this.R) this.lastR = this.R; if (this.L) this.lastL = this.L; e.posture.lean += 20 * Math.max(this.kr, this.kl); g.hold(r, l) } }
  private lastR: () => THREE.Vector3 = () => V(); private lastL: () => THREE.Vector3 = () => V()
  private *to(a: number, v = 1.35, out = INSIDE): Script {
    const e = this.B.e, p = e.root.position, c = this.S.k(0, 0); yield dt => {
      const now = this.bearing(p), d = wrap((a - now) * RAD), left = Math.abs(d) * INSIDE, sg = Math.sign(d); if (left < 0.03) { e.speed = 0; return true } const s = v * clamp(left / 0.35, 0.25, 1), th = now * RAD + (sg * Math.min(left, s * dt)) / INSIDE, r = damp(Math.hypot(p.x - c.x, p.z - c.z), out, 5, dt), q = this.S.k(th / RAD, r); p.x = q.x; p.z = q.z; e.root.rotation.y = dampAngle(e.root.rotation.y, Math.atan2(-Math.sin(th) * sg, -Math.cos(th) * sg), 9, dt); e.speed = s / e.size; return false
    }
  }
  private *turn(q: () => THREE.Vector3): Script { const r = this.B.e.root; let t = 0; yield dt => { t += dt; const o = q(), y = Math.atan2(o.x - r.position.x, o.z - r.position.z); r.rotation.y = dampAngle(r.rotation.y, y, 8, dt); return Math.abs(wrap(y - r.rotation.y)) < 0.05 || t > 1 } }
  private blush() { this.G.fx.steam(this.B.e); this.G.sound.act('gasp', this.B.face) }
  private play(k: number, slow = 0.09) { CHORD[k].forEach((f, i) => this.G.sound.note(this.at(176, 3.3, 2.2), f, 0.9 - i * slow, { at: i * slow, vol: 0.10, size: 1.2, vib: 0.006 })) }
  private put(k: number, t: number, p: THREE.Vector3, size = SIZE) { const o = { yaw: rnd(6.28), k: size, age: 0 }; return [this.E.loose.put(DRINKS[k], p.clone(), o), ...(t >= 0 ? [this.E.loose.put(TOPS[t], p.clone(), { ...o })] : [])] }
  private move(c: Dish[], p: THREE.Vector3, yaw: number, tip = 0) { for (const d of c) { d.p.copy(p); d.yaw = yaw; d.tip = tip } }
  /** along the counter, from here to there, however hard he pushed it */
  private *slide(c: Dish[], a1: number, r1: number, secs: number, spin = 1.2, hard = 2, lane = LANE): Script {
    const p0 = c[0].p.clone(), a0 = this.bearing(p0), b0 = a0 < 0 ? a0 + 360 : a0, o = this.S.k(0, 0), r0 = Math.hypot(p0.x - o.x, p0.z - o.z), y0 = c[0].yaw; let t = 0; this.G.sound.act('zip', p0); yield dt => { t = Math.min(1, t + dt / secs); const k = 1 - Math.pow(1 - t, hard), m = smooth(0, 0.30, k), n = smooth(0.80, 1, k); this.move(c, this.at(b0 + (a1 - b0) * k, r0 + (lane - r0) * m + (r1 - lane) * n), y0 + spin * k); return t >= 1 }
  }
  private pushes(c: Dish[]) { this.R = () => c[0].p.clone().add(V(0, 0.16, 0)); void this.G.wait(0.42).then(() => { this.R = null }) }

  // ---------------------------------------------------------------- sitting down
  private async sit() {
    const { G, E, P, B, D } = this, s = this.stool, n = D.times('usual'), code = D.get('usual', 0), U = this.umber, near = ['granny', 'lorry', 'alone', 'night'].map(i => this.S.sit(i)).filter(q => q); this.on = true; this.drop(); E.dining = E.bar = true; E.heard = new Set(); G.airy = true; for (const q of near) q!.party.still(60)
    const hand = E.hands.basil; this.was = hand.idle; hand.idle = this.serves(); B.has(null, 'handL').has(null, 'handR'); G.sit(s.p, s.yaw, 0, { yaw: s.yaw + Math.PI - 0.5, pitch: 0.16 }); P.table(TOP); this.shot('bar', 1.2); const known = n > 0 && code > 0
    try {
      if (known) await this.again((code - 1) % 3, Math.floor((code - 1) / 3), n); else await this.first(U)
      D.did('usual')
    } finally {
      this.dir.cancel(); this.R = this.L = null; hand.pad = 0; hand.idle = this.was; B.e.speed = 0; for (const q of near) q!.party.still(rnd(0.5, 3)); E.dining = E.bar = false; E.heard = null; G.regard = null; G.rig.release(0.9)
      const f = (G.rig.focus = { p: s.p.clone(), w: 0, yaw: s.yaw + Math.PI - 0.5, pitch: 0.16, dist: 1 }); setTimeout(() => { if (G.rig.focus === f) G.rig.focus = null }, 1500); G.onRise = () => { this.on = false; P.leave(); const c = this.cup, h = this.hers; this.left = 0; void G.wait(14).then(() => { if (this.cup === c && !this.on) { E.loose.take(...c, ...h); this.cup = []; this.hers = [] } }) }
      void this.dir.run('home', (function* (me: Counter): Script { yield 1.2; yield me.to(POST); yield me.turn(() => me.at(POST, 4)) })(this))
    }
  }
  /** "Happy, thinking, or one that bites?" */
  private async first(U: Guest) {
    const { G, E, P, B } = this, kid = this.S.by('s.kid'), gran = this.S.by('s.gran'), lorry = this.S.by('s.lorry'), full = !this.late, me = () => P.a.bonePos('head'); void this.dir.run('basil', (function* (c: Counter): Script { yield c.to(127); yield c.turn(me) })(this)); await this.beat(1.3); B.look(me, 60); this.blush(); await this.line(B, '\u2026Oh. A PERSON.', 'nervous'); await this.line(B, 'What can I\u2026 do you\u2026 drink?', 'embarrassed', 'rubneck')
    if ((await this.ask('The usual', 'What is there?')) === 0) { await this.line(B, 'The USUAL.', 'panicked'); B.look(() => this.at(100, 2.9), 0.9); await this.beat(0.8); await this.line(B, 'You haven\u2019t GOT one.', 'concern'); if (full) { this.shot('bar', 0.6); kid.look(me, 2.6); await this.line(kid, 'I haven\u2019t EITHER.', 'proud') } await this.line(B, '\u2026Would you LIKE one?', 'innocent') }
    else { await this.line(B, 'Fizz.', 'neutral'); await this.line(B, 'There are three. They\u2019ve got\u2026 MOODS.', 'concern') }
    // over to the organ
    this.shot('tap', 0.9); await this.dir.run('basil', (function* (c: Counter): Script { yield c.to(171, 1.7, 2.52); yield c.turn(() => c.at(175, 3.0)) })(this)); B.look(me, 40); await this.line(B, 'Happy, thinking, or one that BITES?', 'curious'); const k = await this.ask('Happy', 'Thinking', 'One that bites'); if (this.view !== 'tap') this.shot('tap', 0.5)
    await this.line(B, ['That\u2019s the LOUD one.', 'That\u2019s the DEEP one.', '\u2026Are you SURE?'][k], (['delighted', 'intrigued', 'nervous'] as Emotion[])[k], undefined, 0.05); B.look(() => this.at(175, 3.0, 1.6), 3); const tap = this.U.at('sattap' + k), knob = tap.clone().add(V(0, 0.66, 0)).lerp(this.at(this.bearing(tap), 3.15, 1.74), 0.5); let pull = 0; this.R = () => knob.clone().add(V(0, -0.10 * pull, 0)); this.L = () => tap.clone().add(V(0, 0.12, 0)); await this.beat(0.35); this.play(k); G.sound.act('drip', tap); await G.during(0.5, q => { pull = q }); this.cup = this.put(k, -1, tap, 0.8); const c = this.cup; G.fx.dust(tap.clone().add(V(0, 0.3, 0)), 2, 0.035); for (let i = 0; i < 6; i++) G.fx.add('puff', tap.clone().add(V(rnd(-0.05, 0.05), 0.25, rnd(-0.05, 0.05))), { v: V(rnd(-0.2, 0.2), rnd(0.3, 0.7), rnd(-0.2, 0.2)), drag: 1.5, life: rnd(0.5, 1), size: 0.018, grow: 0.03, col: ['#ffd24a', '#9fd6d8', '#cfe88a'][k] }); await G.during(0.55, q => { c[0].k = 0.8 + (SIZE - 0.8) * smooth(0, 1, q); c[0].jig = 0.10 * (1 - q) }); c[0].jig = 0; this.R = null; if (k === 2) { G.sound.act('crunch', tap); B.perf.do('startle', { pri: 5 }); await this.beat(0.35) }
    B.look(me, 40); await this.line(B, 'And on TOP?', 'curious'); const t = await this.ask('A cherry', 'A little umbrella', 'Whatever you like'); if (this.view !== 'tap') this.shot('tap', 0.5); if (t === 2) { await this.line(B, 'Whatever I\u2026 nobody\u2019s ever\u2026', 'panicked', undefined, 0.1); await this.beat(0.3) }
    this.R = () => tap.clone().add(V(0, 0.34, 0)); await this.beat(0.4); const top = E.loose.put(TOPS[t], c[0].p.clone(), { yaw: c[0].yaw, k: SIZE, age: 0, from: tap.clone().add(V(0, 0.5, 0)), slide: 0.25 }); c.push(top); G.sound.pop(); await this.beat(0.35); this.R = this.L = null; await this.line(B, ['There\u2019s a STONE in it. Don\u2019t tell her.', 'It\u2019s INDOORS. She lets that GO.', 'It\u2019s a gherkin. I PANICKED.'][t], (['guilty', 'relaxed', 'forced'] as Emotion[])[t])
    // a little too hard
    const yaw = c[0].yaw, home = this.at(HIS, 3.30); await this.line(B, 'Here it\u2026', 'concentrating', undefined, 0); this.pushes(c); this.shot('run', 0); for (const q of [P.perf, U.perf, ...(full ? [kid.perf, gran.perf] : [])]) q.look(() => c[0].p, 3.4)
    if (full) {
      const go = this.dir.run('glass', this.slide(c, 93.5, 3.24, 1.55, 14, 1.7)); await G.wait(0.42); P.perf.feel('shocked', 1.2, 1.6); void this.S.say(kid, 'WHEEEE!', 'delighted', 'pump'); await G.wait(0.3); gran.perf.do('recoil', { pri: 5 }); B.perf.feel('panicked', 1.3, 3); void this.dir.run('basil', (function* (q: Counter): Script { yield 0.35; yield q.to(129, 2.2); yield q.turn(() => lorry.face) })(this)); await go; G.sound.act('clink', c[0].p); lorry.e.squash.v += 1; await this.beat(0.35); this.shot('lorry', 0); await this.beat(0.75)
      // he doesn't look up
      const old = lorry.layer; let g = 0, want = 1; const r = V(); lorry.layer = (q, dt) => { old?.(q, dt); g = damp(g, want, 9, dt); if (g > 0.02) { const now = q.e.reach.R?.p; this.reach(q, c[0].p.clone().add(V(0, 0.14, 0)), r); if (now) r.lerp(now, 1 - g); q.hold(r, null) } }; await this.beat(0.45); await this.line(lorry, 'Hm.', 'neutral', undefined, 0.15); void this.dir.run('glass', this.slide(c, HIS, 3.30, 0.95, -8, 2.6)); await G.wait(0.16); want = 0; this.shot('bar', 0); await G.wait(0.80); void G.wait(0.6).then(() => { lorry.layer = old }); G.sound.act('clink', home); this.move(c, home, yaw)
      P.perf.feel('amazement', 1.2, 2.4); B.look(me, 30); void this.dir.run('basil', this.turn(me)); await this.beat(0.6); await this.line(B, '\u2026Sorry.', 'embarrassed', undefined, 0.1); await this.line(kid, 'Are you NEW?', 'curious'); await this.line(B, 'Nine YEARS.', 'guilty')
    } else { await this.dir.run('glass', this.slide(c, HIS, 3.30, 1.3, 3, 2.4)); G.sound.act('clink', home); this.shot('tap', 0.5); B.look(() => c[0].p, 2); await this.line(B, '\u2026It STOPPED.', 'amazement'); B.look(me, 20); await this.line(B, 'I\u2019ve been practising. When they\u2019ve gone HOME.', 'proud'); this.shot('bar', 0.7); await this.dir.run('basil', (function* (q: Counter): Script { yield q.to(129, 1.6); yield q.turn(me) })(this)) }
    this.left = 4; await this.sip(false)
    this.shot('bar', 0.6); B.look(me, 40); await this.line(B, 'Is it\u2026?', 'nervous'); if ((await this.ask('It\u2019s PERFECT', 'It\u2019s\u2026 interesting')) === 0) { this.blush(); await this.line(B, 'PERFECT.', 'amazement', undefined, 0.4) } else { await this.line(B, 'Interesting.', 'confused', undefined, 0.35); await this.line(B, 'I\u2019ll TAKE interesting.', 'proud') }
    if (this.view !== 'basil') this.shot('basil', 0.7); const H = E.hands.basil; H.pad = 1; B.has('pad', 'handL', { turn: [-1.1, 0, 0] }).has('pencil', 'handR', { turn: [0.5, 0, 0] }); await this.line(B, 'I\u2019m writing it DOWN.', 'concentrating'); await this.line(B, `\u201CHam. ${MOOD[k]}. ${BITS[t]}.\u201D`, 'concentrating', undefined, 0.45); H.pad = 0; B.has(null, 'handL').has(null, 'handR'); this.D.put('usual', 1 + k + 3 * t); await this.line(B, 'That\u2019s it, then. You\u2019ve got a USUAL.', 'affection'); P.perf.feel('proud', 1.4, 5); P.perf.do('bounce', { pri: 4 })
    // the one with the book has been on the same page for some time
    this.shot('bar', 0.8); U.look(me, 3); await this.beat(0.7); await this.line(U, 'How do you GET one of those?', 'curious'); U.look(B, 8); B.look(U, 8); await this.beat(0.35); await this.line(B, 'You\u2026 come BACK.', 'innocent', undefined, 0.6); await this.line(U, '\u2026Oh.', 'realisation', undefined, 0.35); await this.line(U, 'I can do THAT.', 'affection', undefined, 0.5)
  }
  /** it's on its way before he's sat down */
  private async again(k: number, t: number, n: number) {
    const { G, P, B } = this, U = this.umber, me = () => P.a.bonePos('head'), tap = this.at(113, 3.02); B.e.root.position.copy(this.at(117, INSIDE + 0.1, 0.10)); B.e.root.rotation.y = Math.atan2(Math.cos(117 * RAD), -Math.sin(117 * RAD)); this.cup = this.put(k, t, tap); const c = this.cup; this.play(k, 0.05); P.perf.look(() => c[0].p, 2); await this.beat(0.55); this.pushes(c); await this.dir.run('glass', this.slide(c, HIS, 3.30, 1.15, 4, 2.6)); G.sound.act('clink', c[0].p); this.left = 4; P.perf.feel('delighted', 1.3, 3); B.look(me, 30); await this.beat(0.25); await this.line(B, 'The USUAL.', 'proud', undefined, 0.2); void this.dir.run('basil', (function* (q: Counter): Script { yield q.to(129); yield q.turn(me) })(this)); await this.sip(false); this.shot('bar', 0.7)
    if (n === 1) {
      await this.line(U, 'I came BACK.', 'proud'); B.look(U, 6); this.blush(); await this.line(B, 'I SAW.', 'affection', undefined, 0.5); this.shot('umber', 0.8); U.look(me, 20); await this.line(U, 'I\u2019ve just moved in. Comet Lane.', 'happy'); await this.line(U, 'They\u2019ve built the DOOR.', 'proud'); await this.line(U, (await this.ask('What\u2019s behind it?', 'Is it a GOOD door?')) === 0 ? 'Me, mostly.' : 'It\u2019s the best thing IN it.', 'affection', undefined, 0.6)
    } else if (n === 2) {
      await this.line(B, 'And\u2026', 'nervous', undefined, 0.1); this.hers = this.put(1, 1, this.at(128, 3.0)); const h = this.hers; this.play(1); await this.beat(0.5); this.pushes(h); U.look(() => h[0].p, 3); await this.dir.run('glass', this.slide(h, HERS - 0.4, 3.32, 0.9, 2, 2.4, 3.02)); G.sound.act('clink', h[0].p); this.shot('umber', 0.7); await this.beat(0.6); U.look(B, 3); await this.line(U, 'That\u2019s MINE?', 'amazement'); await this.line(B, 'You came BACK. That\u2019s how it WORKS.', 'affection'); U.perf.feel('delighted', 1.4, 8); await this.line(U, 'I\u2019ve got a USUAL.', 'delighted', undefined, 0.3); U.look(me, 8)
      if ((await this.ask('Cheers', 'What is it?')) === 0) { P.play('cheer', 1.6); U.cheers = 1; await this.beat(0.6); G.sound.act('clink', this.at(148, 3.4, 1.4)); await this.beat(0.8); U.cheers = 0 } else await this.line(U, 'It\u2019s THINKING. \u2026So am I.', 'relaxed')
      await this.line(U, 'They\u2019ve done the WINDOW, now.', 'happy'); await this.line(U, 'I looked OUT of it. Then I ran round and looked IN.', 'proud', undefined, 0.6)
    } else {
      this.hers = this.put(1, 1, this.at(HERS - 0.4, 3.32)); this.shot('umber', 0.8); U.look(me, 20); const M = NEWS[(n - 3) % NEWS.length]; for (const l of M) { if (typeof l === 'string') await this.ask(l); else await this.line(l[0] === 'u' ? U : B, l[1], l[2], undefined, 0.3) } await this.beat(0.4)
    }
  }
  /** up the straw. What happens next depends which one it was */
  private async sip(alone: boolean) {
    const { G, P, B } = this, c = this.cup; if (!c.length) return; const k = DRINKS.indexOf(c[0].what); this.shot('ham', alone ? 0.7 : 0.6); P.table(TOP); P.perf.look(() => c[0].p, 1); await P.bite(() => G.sound.act('drip', P.pos), 'straw'); this.left--
    if (k === 0) { P.perf.feel('delighted', 1.3, 3); await this.beat(0.45); P.perf.do('startle', { pri: 5, size: 0.7 }); const h = P.a.bonePos('head'); G.sound.note(h, 720, 0.10, { vol: 0.24, size: 1.5 }); G.ui.bark(P, () => P.a.bonePos('head').add(V(0, 0.55, 0)), 'HIC!', 1.1, true); for (let i = 0; i < 3; i++) G.fx.add('puff', h.clone().add(V(rnd(-0.05, 0.05), 0.05, 0.1)), { v: V(rnd(-0.1, 0.1), rnd(0.3, 0.5), 0), drag: 0.8, life: rnd(1, 1.6), size: rnd(0.02, 0.035), col: '#ffd24a' }); await this.beat(0.5); P.perf.do('stifle', { pri: 4 }); if (!alone && this.left === 3) await this.line(B, 'That\u2019s it WORKING.', 'proud') }
    else if (k === 1) { P.perf.feel('amazement', 0.9, 6); P.perf.look(() => this.at(151, 1.7, 3.3), 4); await this.beat(1.2); G.ui.bark(P, () => P.a.bonePos('head').add(V(0, 0.55, 0)), `(${this.think()})`, 3.0, true); await this.beat(2.6); if (!alone && this.left === 3) await this.line(B, 'It DOES that.', 'relaxed') }
    else { await this.beat(0.25); G.sound.act('crunch', c[0].p); for (const d of c) d.jig = 0.16; P.perf.feel('shocked', 1.4, 1.4); P.perf.do('recoil', { pri: 5 }); P.a.squash.v += 4; G.ui.bark(P, () => P.a.bonePos('head').add(V(0, 0.55, 0)), 'OW!', 1.1, true); await this.beat(0.9); for (const d of c) d.jig = 0; P.perf.feel('proud', 1.2, 3); if (!alone && this.left === 3) await this.line(B, 'Don\u2019t let it see you\u2019re AFRAID.', 'concern') }
    if (alone) { G.rig.release(0.8); if (this.left <= 0) { for (const d of c) if (d.what === DRINKS[k]) d.what = 'glass' } }
  }
}
/** how it's coming along on Comet Lane. u: the one with the book, b: Basil. On its own: something to say back */
const NEWS: (string | ['u' | 'b', string, Emotion])[][] = [
  [['u', 'There are STAIRS now.', 'excited'], ['u', 'They don\u2019t go anywhere.', 'neutral'], ['u', 'I go up them ANYWAY.', 'proud']],
  [['u', 'I\u2019ve got a NEIGHBOUR.', 'delighted'], 'Who?', ['u', 'He\u2019s a builder. He leaves on FRIDAY.', 'affection'], ['b', 'I talked to a TABLE today.', 'proud'], ['u', 'Did it talk BACK?', 'curious'], ['b', 'There were PEOPLE at it.', 'proud']],
  [['u', 'Somebody put a CARD through my door.', 'amazement'], 'What did it say?', ['u', '\u201CWELCOME.\u201D', 'affection'], ['u', '\u201CSorry about the REST of the house.\u201D', 'happy']],
  [['u', 'There was a ROOF when I got home.', 'excited'], ['u', 'It wasn\u2019t mine. They came back for it.', 'disappointed'], ['b', '\u2026Was it a NICE one?', 'affection'], ['u', 'It was, for an HOUR.', 'relaxed']],
  [['u', 'You should come ROUND.', 'happy'], 'When?', ['u', 'When there\u2019s a ROUND to come to.', 'affection'], ['b', 'I\u2019d come.', 'nervous'], ['u', 'I know. You\u2019re bringing the FIZZ.', 'delighted']],
]
