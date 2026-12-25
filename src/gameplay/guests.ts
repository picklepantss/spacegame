/**
 * Plunk and Iris come round.
 * They're nothing like Early. They ring once, and he forgets to let go of the bell. He says hello to the stew, leaves a chip in the fridge, and then
 * he sits down on the sofa and that's the last anybody sees of him moving. She goes and stands in front of the photograph. She doesn't say anything.
 * She'd just like you to see her not saying it.
 */
import * as THREE from 'three'
import type { Script } from '../acting/director'
import type { Emotion } from '../acting/expressions'
import type { Gesture } from '../acting/clips'
import { CARDS } from '../characters/cast'
import { bag, flat, forward } from '../core/bits'
import { choose, rnd, smooth } from '../core/math'
import type { Game } from '../game'
import { HIGH, type Kin, LOW } from '../home/household'
import { type Pose, POSE, Resident, type Said, type Seat } from '../life/resident'
import type { Perigee } from '../places/perigee'
import { type Caller, Doorbell } from './doorbell'
import type { Bit } from './early-words'
import { six } from '../home/six'

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z)
/** the box under one arm, and the other hand going back and forth */
const chips = (): Pose => { let T = 0; return (r, c) => { T += c.dt; const s = r.size, w = (T * 0.19) % 1, dip = smooth(0, 0.16, w) * smooth(0.34, 0.24, w), up = r.a.talking > 0 ? 0 : smooth(0.3, 0.44, w) * smooth(0.62, 0.52, w); r.a.reach.L = { p: V(0.20 * s, -0.13 * s, 0.32 * s), w: r.grip, pole: V(1, -0.8, -0.2) }; r.a.reach.R = { p: V(-0.24 * s, -0.12 * s, 0.26 * s).lerp(V(0.10 * s, 0.10 * s, 0.36 * s), dip).lerp(V(-0.10 * s, 0.215 * s, 0.33 * s), up), w: r.grip, pole: V(-0.8, -1, -0.2) }; r.a.face.mouthful = up > 0.6 ? 'ah' : w > 0.55 && w < 0.92 ? (Math.sin(T * 16) > 0 ? 'mm' : 'press') : null } }
/** right up to the eye, the right way up, and slowly round to see if there's a back to it */
const inspect = (o: THREE.Object3D): Pose => { let T = 0; const q = new THREE.Quaternion(), w = new THREE.Quaternion(), e = new THREE.Euler(), b = new THREE.Vector3(); return (r, c) => { T += c.dt; r.a.reach.R = { p: V(-0.10, 0.50, 0.31 + Math.sin(T * 1.3) * 0.025), w: r.grip, pole: V(-1, -0.4, 0) }; r.a.posture.neck = 8; if (o.parent) { o.parent.getWorldQuaternion(q).invert(); o.quaternion.copy(q).multiply(w.setFromEuler(e.set(0.12, r.yaw + Math.PI + smooth(0.8, 5.5, T) * 5.2, 0))); o.position.copy(b.set(0, 0.015, 0).addScaledVector(forward(r.yaw), 0.05).applyQuaternion(q)) } } }

/** the second line of the menu */ const BIG = 1.32

export class Guests {
  plunk = new Resident(CARDS.plunk, 0.36, 1.4, { size: 1.05, pad: 0.15, pace: 1.05, headH: 1.4, hello: 'nod' }); iris = new Resident(CARDS.iris, 0.24, 1.5, { size: 1, pad: 0.075, pace: 1.3, headH: 1.5, hello: 'nod' })
  /** where they've got to */ phase: 'bench' | 'coming' | 'door' | 'in' | 'going' | 'diner' = 'bench'; bell!: Doorbell; private wait = rnd(330, 460); private t = 0; private stay = 0; private carton!: THREE.Object3D; private gone = 0; private off = false; private times = 0; private asked = false; private late: { t: number; f: () => void }[] = []; private settled = false
  constructor(private g: Game, private L: Perigee) {}
  get out() { return this.phase !== 'bench' } private get S() { return this.L.street } private get K() { return this.L.kin } private get H() { return this.L.home } private get you() { return this.g.player } private get both() { return [this.plunk, this.iris] }
  async load() { await Promise.all(this.both.map(r => r.load())); return this }
  /** once there's a street to stand in */
  begin(carton: THREE.Object3D) {
    const S = this.S, B = this.L.cast.bench; this.carton = carton; this.bell = new Doorbell(S); for (const r of this.both) { r.join(S.house); r.away = true; r.solid.off = true }
    if (this.g.diary.times('big chips')) carton.scale.setScalar(BIG)
    this.plunk.hellos = ['Hello.', 'You live here.', 'Is it still stew?']; this.iris.hellos = ['Ham.', 'Don\u2019t mind me.', 'Oh, it\u2019s you. In your house.']; this.plunk.sorries = ['Sorry. I\u2019m wide.', 'I\u2019ll go round. Eventually.']; this.iris.sorries = ['After you.', 'I saw you coming. Obviously.']
    for (const [id, n] of [['benchP', B.plunk], ['benchI', B.iris]] as const) S.house.seats.set(id, { id, p: n.pos.clone(), yaw: n.yaw, h: B.plunk.a.seat!.h - 0.16, front: n.pos.clone().add(forward(n.yaw, 0.85)), by: null })
  }
  /** the introductions */
  meetings() { const { g } = this; for (const r of this.both) { g.person(r, 1.9, () => this.word(r)); const s = this.L.spots[this.L.spots.length - 1]; s.on = () => r.a.root.visible && !r.away && Math.abs(r.pos.y - this.you.pos.y) < 1.2 && (this.phase === 'in' || this.phase === 'going' || this.phase === 'diner' || (this.phase === 'door' && this.bell.chatty)); s.shy = () => this.phase === 'in' } }

  // ---------------------------------------------------------------- off the bench, and back on it
  private up() { const B = this.L.cast.bench, y = [B.plunk, B.iris]; this.both.forEach((r, i) => { const n = y[i]; r.H = this.S.house; r.a.sit = 0; r.put(this.S.house.seats.get(i ? 'benchI' : 'benchP')!.front.x, n.pos.y, this.S.house.seats.get(i ? 'benchI' : 'benchP')!.front.z, n.yaw); r.away = false; r.solid.off = false; n.away = true; n.solid.off = true; n.perf?.stop() }); B.carton.visible = false }
  private down() { const B = this.L.cast.bench; for (const [r, n] of [[this.plunk, B.plunk], [this.iris, B.iris]] as const) { r.put_down(); r.away = true; r.solid.off = true; r.seat = null; r.a.sit = 0; r.H = this.S.house; n.away = false; n.solid.off = false } for (const s of ['benchP', 'benchI']) this.S.house.seats.get(s)!.by = null; B.carton.visible = true; this.phase = 'bench' }
  /** you've left the district. They'll see themselves out */
  leave() { if (!this.out) return; for (const r of this.both) { r.day.cancel(); if (r.seat) r.seat.by = null } this.down(); this.wait = rnd(300, 420) }

  // ---------------------------------------------------------------- when
  /** are they about to? Would they, if somebody asked? */
  private get can() { const S = this.S, B = this.L.cast.bench; return this.phase === 'bench' && this.H.in && !S.pal.out && S.pal.phase !== 'door' && S.pal.phase !== 'rush' && !B.plunk.talking && !B.plunk.hold && !B.iris.hold && B.plunk.near > 9 && !this.K.inc.now && !S.inc.now }
  private get idleBench() { const B = this.L.cast.bench; return !B.plunk.talking && !B.plunk.hold && !B.iris.hold }
  /** he's written to say come to Nino's, and he meant it */ private get owed() { const D = this.g.diary; return D.times('post diner') > D.times('diner went') && !D.times('big chips') }
  summon() { if (!this.can) return false; this.asked = true; void this.plunk.day.run('day', this.visit()); return true }
  update(dt: number) {
    if (this.g.mode === 'title') return; for (const l of this.late) if ((l.t -= dt) <= 0) l.f(); this.late = this.late.filter(l => l.t > 0)
    if (this.phase === 'bench' && this.owed && this.g.idle && !this.S.inc.now && this.idleBench && this.L.cast.bench.plunk.near > 9) { void this.plunk.day.run('day', this.diner()); return }
    if (this.phase === 'bench') { if (this.H.in && this.g.diary.times('early called') + this.g.diary.times('early round') > 0 && (this.wait -= dt) < 0 && this.g.idle && this.can) { this.asked = false; void this.plunk.day.run('day', this.visit()) } return }
    for (const r of this.both) if (!r.climbing && !r.away) { const d = flat(r.pos, this.you.pos); r.solid.off = !!r.seat || (d < r.radius + 0.42 && this.you.vel.length() > 0.3 && r.going > 0.2) }
    if (this.phase === 'in') { if (this.g.mode === 'play') this.t += dt; this.gone = this.H.in ? 0 : this.gone + dt; if (this.t > this.stay || this.gone > 45) this.off = true }
  }

  // ---------------------------------------------------------------- saying things
  private *me(r: Resident, s: string, e?: Emotion, g?: Gesture): Script { yield () => this.g.idle || !this.K.hears(r); if (!this.K.hears(r)) { yield 0.3 + s.length * 0.02; return } r.perf!.look(this.S.yourHead, 2); const n = this.K.house.line(r, s, e); if (g && r.a.act.idle) r.perf!.brief(g); yield n + 0.1; r.perf!.hush(); yield rnd(0.3, 0.6) }
  private *bits(r: Resident, L: Bit[]): Script { for (const [t, e, g] of L) yield this.me(r, t, e, g) }
  private kin(k: Kin, to: Resident, s: string, e?: Emotion) { return this.K.aside(k, to, s, e) }
  private near(r: Resident, d: number) { return this.H.in && Math.abs(r.pos.y - this.you.pos.y) < 1.2 && flat(r.pos, this.you.pos) < d }
  private at(n: string, r = 0, f = 0, y = LOW) { return this.K.at(n, r, 0, f).setY(y) }
  private wait_(secs: number, until = () => false) { let t = 0; return (dt: number) => { t += dt; return t > secs || until() || this.off } }

  // ---------------------------------------------------------------- down the lane, and up to the door
  private caller(): Caller {
    const again = bag<[Kin, string]>([['mum', 'HAM! THERE\u2019S TWO OF THEM, AND THEY\u2019RE NOT SAYING ANYTHING!'], ['nib', 'HAM! IT\u2019S THE CHIP PEOPLE!'], ['dad', 'THEY LOOK VERY COMFORTABLE, HAM! SHOULD I BE WORRIED?'], ['mum', 'THEY\u2019VE STARTED LEANING, LOVE!']]); let ding = false, dong = false
    const through = bag(['>HAM. IT\u2019S IRIS. HE\u2019S STILL LEANING ON IT.', '>NO RUSH. HE\u2019S FOUND A WARM BIT OF WALL.', '>WE CAN SEE YOUR MUM. SHE\u2019S WAVING. WE\u2019RE ALL JUST WAVING.', 'HELLO, DOOR.']), wait = bag(['Take your time.', 'It\u2019s a good step, this.', '>He\u2019s sat down. That\u2019s it now.', 'We\u2019re good at this.'])
    return {
      r: this.plunk, pal: this.iris, lean: 6.5, gaps: [15, 13], loop: 1, patience: 34, fidget: ['bellyrub', 'scratch', 'sigh'], still: 'THEY\u2019RE LETTING THE CHIPS OUT, LOVE!',
      calls: () => { if (!ding) { ding = true; return ['mum', 'HAM! THE DOOR\u2019S GONE \u201CDING\u201D!'] } if (!dong) { dong = true; return ['dad', '\u201CDONG.\u201D THERE IT IS.'] } return again() }, again: () => { if (!dong) { dong = true; return ['dad', '\u201CDONG.\u201D THERE IT IS.'] } return again() }, through: n => (n < 2 && !dong ? null : through()), waiting: wait,
      open: () => choose<Bit[]>([[['Hello.', 'happy'], ['>He forgot to let go of the bell.', 'bored'], ['It\u2019s a nice bell. It\u2019s warm.', 'relaxed']], [['\u2026Was I still pressing it?', 'realisation'], ['>You were making a face like you\u2019d fixed it.', 'smug']]]),
      back: () => [['You came back.', 'happy'], ['>He was never worried.', 'bored']], ask: () => ['We were passing.', 'innocent'],
      said: { in: [['Is the sofa in?', 'curious'], ['>He\u2019s been talking about it since the lamp post.', 'sarcastic']], out: [['We only just got here.', 'disappointed'], ['>It\u2019s a hundred and ten steps, Plunk.', 'disbelief'], ['Each.', 'exhausted']], wait: [['We\u2019re good at that.', 'proud']], no: [['OK.', 'happy'], ['>That\u2019s his sad one. It looks the same.', 'smug']] },
      nudge: () => [['I can smell stew.', 'intrigued'], ['>We\u2019re not leaving, now.', 'bored']],
      letIn: () => choose<[string, Bit | null]>([['Hello, you two. Hello, chips.', ['They say hello.', 'happy']], ['Oh, don\u2019t stand there, loves. Sit here.', ['\u2026Can we?', 'amazement']]]), spot: () => ['Hello, window.', 'happy', 'wave'],
    }
  }
  private *visit(): Script {
    const { plunk: p, iris: i, S, L } = this, T = L.town; this.phase = 'coming'; this.off = false; this.settled = false; let a: string | null = 'none'; this.times++
    try {
      yield this.asked ? rnd(2, 5) : 0.1; this.up(); i.give(this.carton, POSE.box(0.10, -0.12), 'chest', V(0, -0.10, 0.25)); const bell = this.bell, f = bell.f, step = bell.step(), y = T.yaw('auto_front6'), by = step.clone().addScaledVector(f, 0.95).add(V(Math.cos(y) * 0.35, 0, -Math.sin(y) * 0.35)); void i.day.run('day', this.tag(by, bell.D.p)); yield p.stroll(step, { near: 0.2, pace: 1.35, until: () => !this.H.in }); this.phase = 'door'
      if (this.H.in) { yield bell.ring(this.caller()); a = bell.answer } else a = 'out'
      if (a !== 'in' || !this.H.in) { if (a === 'no') { S.bonds.note('sent them away'); yield 0.8 } else if (a === 'out' && this.gap(p) < 7) { yield p.turn(this.you.pos); yield S.say(p, 'You\u2019ve come out.', 'curious'); yield S.say(i, 'Everything he wanted was in there.', 'smug'); yield S.say(p, 'We\u2019ll be on the bench. If anybody wants us.', 'happy') } yield this.home(); return }
      this.g.diary.did('bench round'); this.phase = 'in'; this.t = 0; this.gone = 0; this.stay = rnd(190, 250); this.bell.D.hold = 3; const inn = this.bell.D.p.clone().addScaledVector(f, -1.3).setY(LOW); i.put_down(); p.give(this.carton, chips(), 'chest', V(0.14, -0.10, 0.27)); p.H = this.K.house; yield p.direct(inn, 1.3, 0.2); void i.day.run('day', this.hers()); yield this.his(); yield this.goodbye(); yield this.home()
    } finally { this.H.fridgeDoor(false); if (this.out) { i.day.cancel(); this.down() } this.wait = a === 'no' ? rnd(700, 900) : rnd(480, 660) }
  }
  private gap(r: Resident) { return flat(r.pos, this.you.pos) }
  private *tag(to: THREE.Vector3, at: THREE.Vector3): Script { yield 0.6; yield this.iris.stroll(to, { near: 0.2, pace: 1.35 }); yield this.iris.turn(at); for (;;) { yield rnd(3, 7); this.iris.perf!.glance(() => this.plunk.head(), 1.4) } }
  private *home(): Script {
    const { plunk: p, iris: i } = this; this.phase = 'going'; i.day.cancel(); if (!i.holding && !p.holding) p.give(this.carton, chips(), 'chest', V(0.14, -0.10, 0.27)); let done = false; void i.day.run('day', (function* (): Script { yield 0.5; yield i.sit('benchI', () => (function* () { done = true; yield 999 })()); done = true })()); yield p.sit('benchP', () => (function* () { let t = 0; yield (dt: number) => { t += dt; return done || t > 14 } })()); i.day.cancel(); this.down()
  }

  // ---------------------------------------------------------------- come to ninos. bring money
  /** eleven steps from the bench. He wrote a letter about it. They'll wait as long as it takes, which is about five minutes */
  private paid = false; private come = false
  private *diner(): Script {
    const { plunk: p, iris: i, S } = this; this.g.diary.quietly('diner went'); this.phase = 'diner'; this.paid = this.come = false; const me = this, L = bag<Said[]>([[[0, 'Do you think he\u2019ll come?', 'curious'], [1, 'You didn\u2019t say when.', 'bored'], [0, '\u2026Now. I meant now.', 'realisation']], [[1, 'You could just have asked for them.', 'disbelief'], [0, 'I haven\u2019t got any money.', 'happy'], [1, 'Neither has Ham.', 'smug'], [0, 'He\u2019s got POCKETS.', 'proud']], [[0, 'This stool goes round.', 'amazement'], [1, 'Don\u2019t.', 'bored'], [0, 'I\u2019m only telling you.', 'innocent']]])
    try {
      this.up(); void i.day.run('day', (function* (): Script { yield 1.2; for (;;) { yield i.sit('stool0', () => (function* () { yield 9999 })()); yield 2 } })())
      yield p.sit('stool1', () => (function* (): Script { let T = 0, q = 7; yield dt => { T += dt; q -= dt; return me.paid || T > 300 || q < 0 }; while (!me.paid && T < 300) { if (me.gap(p) < 9 && me.g.mode === 'play' && !me.H.in) { if (!me.come && me.gap(p) < 5.5) { me.come = true; p.perf!.look(S.yourHead, 4); p.perf!.do('bigwave'); yield S.say(p, 'You came! He CAME, Iris.', 'delighted'); yield S.say(i, 'I can see him, Plunk. I\u2019ve got the eye for it.', 'sarcastic') } else yield me.chat(L()) } q = rnd(16, 26); yield dt => { T += dt; q -= dt; return me.paid || T > 300 || q < 0 } } })()); yield 0.6
      if (!this.paid) this.g.diary.did('diner missed'); yield this.home()
    } finally { if (this.out) { i.day.cancel(); this.down() } }
  }
  private *chat(L: Said[]): Script { for (const [k, s, e] of L) { if (this.paid || this.both.some(r => r.talking)) return; const r = this.both[k]; this.both[1 - k].perf!.look(() => r.head(), 2.6); yield this.S.say(r, s, e); yield rnd(0.3, 0.6) } }
  /** what it was about */
  private async treat() {
    const { g, plunk: p, iris: i } = this, n = this.L.cast.nino, say = g.say.bind(g), again = g.diary.times('diner went') > 1
    if (this.paid) return say(p, 'They\u2019re not even for now. They\u2019re for LOOKING at.', 'affection')
    await say(p, again ? 'You came! I\u2019ve still not told you why.' : 'You came. Did you bring the money?', 'delighted'); const k = await g.ask(p, 'Is it a lot?', ['Two buttons and a tooth.', 'Plunk. Why?'], 'nervous')
    if (k) { await say(i, 'He\u2019d like you not to ask until you\u2019re here.', 'bored'); await say(p, '\u2026He IS here.', 'realisation') } else await say(p, 'That\u2019s MORE than I said.', 'amazement')
    await say(p, 'They do BIG ones, Ham.', 'amazement'); await say(i, 'They\u2019ve always done big ones. It\u2019s the second line of the menu. He\u2019s only just got to it.', 'smug')
    await say(n, 'The BIG ones? Nobody orders the big ones. I have been waiting NINE YEARS for somebody to order the big ones.', 'shocked'); g.player.play('reach', 0.7); await g.wait(0.45); g.sound.act('tick', p.pos); await g.wait(0.22); g.sound.act('tick', p.pos); await g.wait(0.3); g.sound.act('clunk', p.pos)
    await say(n, 'Button. Button. \u2026Whose tooth?', 'suspicious'); const w = await g.ask(n, 'Is it a GOOD tooth?', ['It\u2019s mine.', 'It was on the bus.'], 'suspicious'); await say(n, w ? 'A TRAVELLED tooth. Done.' : 'Then I am honoured. Also, chew on the left.', 'delighted'); g.player.play('nod', 0.6)
    this.carton.scale.setScalar(BIG); p.give(this.carton, chips(), 'chest', V(0.14, -0.10, 0.27)); g.sound.act('box', p.pos); g.fx.star(p.head(), 10); p.a.squash.v -= 2; p.perf!.feel('amazement', 1.5, 6); g.sound.star(); await g.wait(0.7)
    await say(p, 'They\u2019re for three.', 'affection'); await say(i, 'He\u2019s been planning it since breakfast. I wasn\u2019t allowed to say.', 'happy'); await say(p, 'If I\u2019d said it was a treat, you\u2019d have known it was a treat.', 'proud'); g.player.perf.feel('affection', 1.3, 6)
    g.diary.did('big chips'); this.S.bonds.warm('ham', 'plunk', 0.12); this.S.bonds.warm('ham', 'iris', 0.08); this.paid = true
  }

  // ---------------------------------------------------------------- him
  private *his(): Script {
    const { plunk: p, K, H } = this, P = p.perf!; P.feel('happy', 1, 8)
    yield 0.6; yield choose<(() => Script)[]>([[function* (this: Guests): Script { yield this.kin('mum', p, 'Hello, Plunk, love.', 'happy'); yield this.me(p, 'Hello, Ham\u2019s mum. It smells like stew.', 'happy'); yield this.kin('mum', p, 'It\u2019s nearly ready.', 'happy'); P.do('doubletake'); yield this.me(p, '\u2026Nearly.', 'amazement') }.bind(this)], [function* (this: Guests): Script { yield this.me(p, 'It\u2019s warm all the way to the edges.', 'amazement'); yield this.kin('dad', p, 'It\u2019s the insulation.', 'proud'); yield this.me(p, 'Tell it well done.', 'affection') }.bind(this)]])[0]()
    // --- the fridge. He's brought it something
    if (!this.off) { yield p.go(this.at('cold', 0.5, 0.9), { near: 0.3 }); yield p.turn(this.K.at('cold')); H.fridgeDoor(true); P.feel('amazement', 1.2, 6); try { yield 1; yield this.bits(p, choose<Bit[]>([[['It\u2019s so bright. Like a very small church.', 'amazement'], ['With yoghurts.', 'affection']], [['Hello, everyone.', 'happy']]])); yield this.wait_(4); P.do('flick'); this.g.diary.did('chip left'); yield this.me(p, 'I\u2019ve left you a chip.', 'proud'); yield this.kin('mum', p, 'You\u2019re a guest, Plunk, love. You\u2019re meant to take something OUT.', 'confused'); yield this.me(p, '\u2026No, thank you.', 'happy') } finally { H.fridgeDoor(false) } }
    // --- and the sofa. This is what he came for
    let first = true, n = 0; const S = K.house.seats, pick = (): Seat | null => { const d = S.get('dad')!, m = S.get('mum')!, s = S.get('stool1')!; return !d.by && !m.by ? d : !m.by && !(d.by && (d.by as Resident).seat) ? m : !s.by ? s : null }; const me = this
    while (!this.off) {
      yield this.manners(); if (this.off) break; const s = pick(); if (!s) { yield this.wait_(3); continue } const sofa = s.id !== 'stool1'; yield p.sit(s.id, () => (function* (): Script {
        p.give(me.carton, chips(), 'chest', V(0.14, -0.10, 0.27)); try {
          if (sofa) { me.g.sound.act('creak', p.pos); p.a.squash.v -= 2.4; P.feel('relief', 1.3, 6); yield 0.8; if (first) { first = false; me.settled = true; yield me.me(p, 'Ohhh.', 'relief'); yield me.me(p, 'Somebody\u2019s made a dip in it.', 'amazement') } } else yield me.me(p, 'It\u2019s not the sofa.', 'disappointed')
          let T = 0; const dad = K.dad; while (!me.off) { const w = rnd(9, 16); let t = 0; yield dt => { t += dt; T += dt; return t > w || me.off || (!sofa && T > 12 && !S.get('dad')!.by && !S.get('mum')!.by) }; if (me.off || (!sofa && T > 12 && !S.get('dad')!.by && !S.get('mum')!.by)) return
            if (s.id === 'dad' && dad.free && !dad.seat && flat(dad.pos, p.pos) < 3.6 && p.free && !me.g.ui.talking && me.dip()) { yield K.swap(p, dad, me.words(), p); continue } if (me.near(p, 6.5) && me.g.mode === 'play' && !me.g.ui.shouting && n < 7) { n++; if (me.iris.pos.y < 1 && flat(me.iris.pos, p.pos) < 3.2 && me.iris.free && p.free) yield me.pair(me.duo()); else yield me.bits(p, me.alone()) } }
        } finally { if (p.holding === me.carton) p.put_down() }
      })()); yield 0.4
    }
  }
  /** somebody's in it. He'd never ask. He just stands there and thinks about it, quite near them */
  private *manners(): Script {
    const { plunk: p, K } = this, d = K.dad, S = K.house.seats, s = S.get('dad')!; if (s.by !== d || !d.seat || S.get('mum')!.by || K.inc.now || K.lost || !this.once('manners' + this.times)) return; yield p.go(s.front.clone().add(V(0.15, 0, -0.1)), { near: 0.3 }); yield p.turn(s.p); p.perf!.look(s.p, 6); yield this.wait_(2.2); if (this.off || s.by !== d || !d.free || !p.free) return
    yield K.swap(p, d, choose<Said[]>([[[1, 'Evening, Plunk.', 'happy'], [0, 'Is anybody sitting there?', 'curious'], [1, '\u2026Me.', 'confused'], [0, 'Oh, good. I\u2019ll wait.', 'happy'], [1, 'No, no. I was just getting up. To\u2026 be up.', 'forced']], [[0, 'That looks like a good one.', 'affection'], [1, 'It is. Nine years, that took.', 'proud'], [0, 'What\u2019s it like?', 'intrigued'], [1, '\u2026Do you want a go?', 'happy'], [0, 'If you\u2019re sure you\u2019re finished.', 'amazement']]]), p); if (s.by !== d) return
    const up = this.at('homekitchen', 0.6, 1.9); void d.instead((function* (): Script { yield d.stand(); yield d.go(up, { near: 0.4 }); yield d.turn(s.p); d.perf!.feel('disappointed', 1, 5); d.perf!.do('sigh'); yield 9 })()); let t = 0; yield dt => { t += dt; return (!s.by && flat(d.pos, s.front) > 1.1) || t > 14 }; yield 0.3
  }
  private spare = new Set<string>(); private once(k: string) { if (this.spare.has(k)) return false; this.spare.add(k); return true } private dip() { return this.once('dip' + this.times) }
  private words = bag<Said[]>([[[1, 'Ah. That\u2019s my\u2014', 'embarrassed'], [0, 'It\u2019s a good one.', 'relaxed'], [1, '\u2026Isn\u2019t it? It took me nine years.', 'proud'], [0, 'You can tell.', 'affection']], [[1, 'You\u2019re in the dip.', 'concern'], [0, 'I didn\u2019t know it was anybody\u2019s.', 'guilty'], [1, 'No, no. You stay there. I\u2019ll\u2026 stand.', 'forced']]])
  private alone = bag<Bit[]>([[['Do you ever get up? I wouldn\u2019t.', 'curious']], [['I can hear the stew.', 'happy'], ['It\u2019s talking about us.', 'affection']], [['Is this what indoors is like all the time?', 'amazement']], [['I\u2019ve stopped being able to feel where I end.', 'relaxed']], [['Your telly\u2019s got a lamp in it.', 'happy'], ['I hope the lamp\u2019s all right.', 'concern']]])
  /** 0 is him and 1 is her */
  private duo = bag<Said[]>([
    [[0, 'We should get one of these.', 'happy'], [1, 'We\u2019ve got a bench.', 'bored'], [0, 'I know.', 'guilty'], [0, '\u2026Don\u2019t tell it.', 'nervous']], [[1, 'You\u2019ve stopped moving.', 'suspicious'], [0, 'I\u2019m saving it.', 'relaxed'], [1, 'What for?', 'curious'], [0, 'Going home.', 'exhausted']],
    [[0, 'I can hear the stew.', 'intrigued'], [1, 'What\u2019s it saying?', 'sarcastic'], [0, '\u201CSoon.\u201D', 'affection']], [[0, 'Who\u2019s on the bench?', 'realisation'], [1, 'Nobody.', 'bored'], [0, '\u2026It\u2019ll be worried.', 'concern']], [[1, 'There\u2019s people in the telly, Plunk.', 'happy'], [0, 'Are they stopping long?', 'curious']], [[0, 'If I lived here I\u2019d never leave.', 'affection'], [1, 'You haven\u2019t been here ten minutes.', 'disbelief'], [0, 'I\u2019ve already never left.', 'proud']],
  ])
  private *pair(L: Said[]): Script { const W = this.both, h = (r: Resident) => () => r.head().add(V(0, 0.1, 0)); for (const [k, s, e, g] of L) { if (this.off || W.some(r => r.talking) || !this.K.hears(W[k])) return; W[1 - k].perf!.look(h(W[k]), 3); W[k].perf!.look(h(W[1 - k]), 2); const n = this.K.house.line(W[k], s, e); if (g) W[k].perf!.brief(g); yield n + 0.1; W[k].perf!.hush(); yield rnd(0.4, 0.8) } }

  // ---------------------------------------------------------------- her
  private *hers(): Script {
    const { iris: i, K, H } = this, P = i.perf!; i.H = K.house; const f = this.bell.f; this.bell.D.hold = 3; yield i.direct(this.bell.D.p.clone().addScaledVector(f, -1.5).add(V(0, 0, -0.6)).setY(LOW), 1.4, 0.25); if (this.near(i, 6)) yield this.me(i, choose(['Nice hall. It goes in and then it carries on.', 'So this is where you keep yourself.']), 'relaxed')
    // --- the photograph
    if (!this.off) { const a = K.at('photo1'), n = this.S.bonds.note('iris photo'); yield i.go(this.at('photo1', 0, 0.95, HIGH), { near: 0.25 }); yield i.turn(a); P.look(a, 60); let t = 0, called = 0; yield dt => { t += dt; if (t > 9 + called * 16 && called < 2 && H.in && !this.near(i, 5) && !this.g.ui.shouting && this.g.idle) { called++; this.g.ui.shout('Iris', called > 1 ? 'I\u2019M STILL HERE. SO IS IT.' : 'HAM. WHEN YOU\u2019VE GOT A MINUTE.', i.card.colour) } return t > 44 || this.off || this.near(i, 3) }
      if (!this.off) { if (this.near(i, 4.5)) { yield 0.9; P.look(this.S.yourHead, 5); yield 0.7; if (n === 1) { yield this.me(i, 'I\u2019m not going to say anything.', 'innocent'); this.you.perf.feel('embarrassed', 1.4, 5); yield 1.6; yield this.me(i, 'I just wanted you to see me not saying it.', 'smug'); if (this.near(i, 5) && this.you.perf.b.act.idle && !this.you.seated) this.you.perf.do('facepalm'); yield this.kin('mum', i, 'He was two in that one!', 'happy'); yield this.me(i, 'I can tell from the basket, Mrs. Ham.', 'happy') } else yield this.me(i, choose(['Still two.', 'I\u2019ve thought about it every day.']), 'smug') } else P.do('nod') } P.unlook() }
    // --- your room, and something of yours
    if (!this.off) {
      yield this.shelf()
      if (!this.off && !K.house.seats.get('bedge')!.by) yield i.sit('bedge', () => (function* (me: Guests): Script { yield 1.6; if (me.near(i, 5)) yield me.bits(i, me.bed()); yield me.wait_(me.near(i, 5) ? rnd(16, 24) : 6) })(this))
    }
    if (!this.off && K.nib.free && !K.nib.seat && this.once('nib' + this.times)) { yield i.go(K.nib.pos.clone().add(forward(K.nib.yaw, 1.2)).setY(K.nib.pos.y > 2 ? HIGH : LOW), { near: 0.45, until: () => !K.nib.free }); if (K.nib.free && flat(K.nib.pos, i.pos) < 3) { yield i.turn(K.nib.pos); yield K.swap(i, K.nib, choose<Said[]>([[[1, 'You\u2019ve only got ONE.', 'suspicious'], [0, 'You\u2019ve got two, and you\u2019re not using either.', 'smug'], [1, '\u2026I\u2019m going to use them RIGHT NOW.', 'proud']], [[1, 'Staring contest.', 'suspicious'], [0, 'You\u2019ll lose. It\u2019s only half the work.', 'relaxed'], [1, '\u2026', 'concentrating'], [1, 'I LOST.', 'amazement']]]), i) } }
    // --- and then she comes and stands behind him, in case he needs anything saying
    while (!this.off) { const s = this.plunk.seat, q = s && s.id !== 'stool1' && s.id.length < 5 ? (s.id === 'mum' ? six(-11.9, LOW, 5.2) : six(-12.1, LOW, 5.95)) : this.at('homekitchen', 0, 1.4); if (flat(i.pos, q) > 0.5 || i.pos.y > 1) { yield i.go(q, { near: 0.2 }); if (this.off) break } yield i.turn(s && s.id.length < 5 ? s.p : this.plunk.pos); if (Math.random() < 0.4) P.do(choose<Gesture>(['onehip', 'nails'])); yield this.wait_(6, () => i.pos.y < 1 && this.plunk.seat !== s) }
  }
  /** she picks one, has a proper look, and puts it back how it should have been */
  private *shelf(): Script {
    const { iris: i, K, H } = this, P = i.perf!
    const kept = H.kept, id = kept.length ? choose(kept) : null, s = K.at('treasures'); yield i.go(this.at('treasures', -0.62, 0.75, HIGH), { near: 0.12 }); yield i.turn(s); P.look(s.clone().add(V(0, 1.1, 0)), 4); yield 1; const b = id ? H.borrow(id) : null
    if (b) { P.do('flick'); yield 0.35; i.give(b.o, inspect(b.o), 'handR'); this.S.sound('tick', i.pos); try { yield 1.4; yield this.bits(i, KEEN[id!] ?? [['Hm.', 'intrigued']]); yield this.wait_(2.5) } finally { i.put_down(); b.back() } P.do('flick'); yield this.me(i, 'It was facing the wrong way. It isn\u2019t now.', 'smug') }
    else yield this.bits(i, choose<Bit[]>([[['You\u2019ve got a whole shelf for things that haven\u2019t happened yet.', 'curious'], ['That\u2019s optimistic. I like it.', 'happy']], [['Two Captain Mops. In case one gets lonely.', 'intrigued']]]))
  }
  private bed = bag<Bit[]>([[['It\u2019s quieter up here.', 'relaxed'], ['You can hear the fridge thinking.', 'happy']], [['You can see my window from your window.', 'curious'], ['\u2026So that\u2019s what it looks like when I\u2019m not looking back.', 'realisation']], [['This is a good bed. It\u2019s been jumped on.', 'smug'], ['By somebody with a neck.', 'sarcastic']]])

  // ---------------------------------------------------------------- going
  private *goodbye(): Script {
    const { plunk: p, iris: i } = this; i.day.cancel(); i.put_down(); if (i.seat) yield i.stand(); const inn = this.bell.D.p.clone().addScaledVector(this.bell.f, -1.3).setY(LOW), h = this.near(p, 8)
    if (p.pos.y < 1) { yield i.go(p.pos.clone().add(V(-0.9, 0, 0.2)).setY(LOW), { near: 1.1, pace: 1.7 }) } yield this.pair_(h ? [[1, 'Plunk. Up.', 'bored'], [0, 'I\u2019m stuck.', 'happy'], [1, 'You\u2019re not stuck. You\u2019re comfortable.', 'disbelief'], [0, 'What\u2019s the difference?', 'curious'], [1, 'Trying.', 'smug']] : [])
    if (p.seat) yield p.stand(); this.g.sound.act('creak', p.pos); p.give(this.carton, chips(), 'chest', V(0.14, -0.10, 0.27)); if (h) yield this.me(p, 'Bye, sofa.', 'affection'); let there = false; const go = i.day.run('day', (function* (): Script { yield i.go(inn.clone().add(V(0, 0, -0.5)), { near: 0.4 }) })()); void go.then(() => { there = true }); yield p.go(inn, { near: 0.35, pace: 1.4 }); yield () => there
    if (this.H.in) { yield this.kin('mum', p, 'Bye, loves! Take a coat! Take anybody\u2019s!', 'happy'); if (this.near(i, 6)) yield this.me(i, 'Thank you for having him.', 'happy') } const D = this.bell.D, out = D.p.clone().addScaledVector(this.bell.f, 1.2).setY(0.13); D.hold = 5; let t = 0; yield dt => { t += dt; return D.open > 0.6 || t > 2 }; p.H = i.H = this.S.house; yield p.direct(out, 1.6, 0.25); void i.day.run('day', (function* (): Script { yield i.direct(out, 1.6, 0.4) })()); yield 0.9
    if (this.settled) { const g = this.g; this.late.push({ t: rnd(14, 22), f: () => { if (this.H.in && g.idle && !g.ui.shouting) this.H.voice('dad', choose(['WHO\u2019S ALTERED MY DIP?', 'THERE\u2019S A CHIP IN THE FRIDGE! IT\u2019S JUST LOOKING AT ME!'])) } }); g.diary.did('sofa missed') }  }
  private *pair_(L: Said[]): Script { const o = this.off; this.off = false; try { yield* this.pair(L) } finally { this.off = o } }

  // ---------------------------------------------------------------- E
  private async word(r: Resident) {
    const { g, plunk: p, iris: i } = this; if (this.phase === 'door') return this.bell.word(); if (this.phase === 'diner') return this.treat(); const say = g.say.bind(g); if (this.phase === 'going') { await say(r, r === p ? 'We\u2019re off. It\u2019s going to take a while.' : 'He\u2019s in a hurry. That\u2019s what this is.', 'happy'); return }
    if (r === p) {
      const k = await g.ask(p, choose(['Hello. I live here now.', 'I\u2019ve had a really good sit.', 'Do you want a chip? There\u2019s one in the fridge as well.']), ['Stay for tea?', 'Comfy?', 'Time you were off.'], 'happy')
      if (k === 0) { if (this.once('tea' + this.times)) { this.stay += 70; await say(p, 'Iris. IRIS. I\u2019ve been INVITED.', 'amazement'); if (this.near(i, 9)) await say(i, 'I heard. They heard you at the lookout.', 'bored'); g.ui.endTalk(); this.H.voice('mum', 'THERE\u2019S PLENTY! THERE\u2019S BEEN PLENTY SINCE TUESDAY!') } else await say(p, 'I\u2019m still being invited from last time.', 'proud') } else if (k === 1) { await say(p, choose(['I can\u2019t tell where I stop and it starts.', 'If I close my eyes I\u2019m a cushion.']), 'relaxed') } else { await say(p, 'Right.', 'happy'); await say(p, '\u2026I\u2019ll just tell my legs.', 'concentrating'); this.off = true }
    } else { const up = i.pos.y > 2; const k = await g.ask(i, up ? choose(['I\u2019m having a look at you. The you that\u2019s up here.', 'You can tell a lot about somebody from their shelf.']) : choose(['He won\u2019t get up again. I hope you\u2019ve got a spare house.', 'Your sister\u2019s been watching me with both of hers.']), up ? ['What can you tell?', 'Please don\u2019t.'] : ['He\u2019s all right.', 'Do YOU want a sit?'], 'happy'); if (up) await say(i, k ? 'I\u2019ve already done it. You came out well.' : 'You keep things that happened. Not things that cost anything.', k ? 'smug' : 'affection'); else await say(i, k ? 'I sit all day. This is my day off.' : 'He is, isn\u2019t he.', k ? 'proud' : 'affection') }
  }
}
/** what she makes of things */
const KEEN: Record<string, Bit[]> = {
  'beat MUM': [['She didn\u2019t let you win.', 'suspicious'], ['You can see it in the cup. It\u2019s furious.', 'smug']], 'beat early': [['This is for coming first out of two.', 'sarcastic'], ['He told everyone it was for him.', 'happy']], towers: [['It\u2019s the Towers. If I shake it, does somebody fall over?', 'curious'], ['\u2026Somebody waved.', 'shocked']], dolores: [['It\u2019s warm.', 'suspicious'], ['It says you talk to it.', 'happy'], ['It says you\u2019re very sweet.', 'smug']],
  'caught melon': [['That\u2019s a seed.', 'disbelief'], ['You\u2019ve got a seed on a shelf. I\u2019d have done the same.', 'happy']], prize: [['His arm\u2019s come off.', 'innocent'], ['\u2026It\u2019s back on. Nobody saw.', 'forced']], 'caught pizza': [['This isn\u2019t an award, Ham. It\u2019s a slice.', 'disbelief'], ['It\u2019s a very GOOD slice. Don\u2019t tell him it\u2019s up here.', 'nervous']],
}
