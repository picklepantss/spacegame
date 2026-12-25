/**
 * There's somebody at the door.
 * They ring, and carry on ringing in whatever way is most like them. Somebody in the house shouts up the stairs. After that it's up to you:
 * open it, go out, make them wait, send them away, or lie very still. If you lie still for long enough, your mum lets them in.
 */
import * as THREE from 'three'
import type { Script } from '../acting/director'
import type { Emotion } from '../acting/expressions'
import type { Gesture } from '../acting/clips'
import { choose, damp, rnd } from '../core/math'
import { bag, flat, forward } from '../core/bits'
import type { Kin } from '../home/household'
import type { Resident } from '../life/resident'
import type { Bit } from './early-words'
import type { Street } from './street'

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z)
/** in: come in. out: you've come out to them. no: not today */
export type Answer = 'in' | 'out' | 'no'
/** how somebody in particular goes about it. n is how many times they've rung so far */
export interface Caller {
  /** whoever's come with them. Any line that starts with > is theirs */ pal?: Resident; /** seconds before it occurs to them to let go of it. No dong until then */ lean?: number; /** if you leave them on the step too long */ still?: string;
  r: Resident; /** seconds between one ring and the next; the last few go round and round */ gaps: number[]; loop: number
  /** up the stairs, the first time */ calls: () => [Kin, string]; /** and after that */ again: (n: number) => [Kin, string]; /** through the door */ through: (n: number) => string | null
  /** when it opens */ open: (n: number) => Bit[]; /** and when it opens again, after a wait */ back: () => Bit[]; ask: () => [string, Emotion]; said: Record<Answer | 'wait', Bit[]>; /** on the step, being good */ waiting: () => string; /** nobody's asked them in, so */ nudge: () => Bit[]
  /** whoever lets them in */ letIn: (n: number) => [string, Bit | null]; /** you, leaning out of your window */ spot: () => Bit; fidget: Gesture[]; patience: number
}

export class Doorbell {
  who: Caller | null = null; /** how it's going */ state: 'ringing' | 'open' | 'holding' | 'leaving' = 'ringing'; answer: Answer | null = null; rings = 0; private press = 0; private leaning = 0; private peek = 0; private held = false
  constructor(private S: Street) {}
  private get L() { return this.S.L } private get g() { return this.S.g } private get T() { return this.L.town } private get K() { return this.L.kin } private get H() { return this.L.home } private get you() { return this.S.you }
  get D() { return this.T.autos.get('front6')! } get f() { return this.T.facing('auto_front6') }
  /** by the bell, and not quite in the way */
  step() { if (this.T.data.anchors.step6) return this.T.at('step6'); const y = this.T.yaw('auto_front6'); return this.D.p.clone().addScaledVector(this.f, 1.02).add(V(Math.cos(y) * 0.64, 0, -Math.sin(y) * 0.64)).setY(0.13) }
  /** where the button is */
  private button() { if (this.T.data.anchors.bell6) return this.T.at('bell6'); const y = this.T.yaw('auto_front6'); return this.D.p.clone().addScaledVector(this.f, 0.32).add(V(Math.cos(y) * 1.02, 1.12, -Math.sin(y) * 1.02)) }
  /** can you have a word with them? */ get chatty() { return !!this.who && (this.state === 'open' || this.state === 'holding') && this.D.open > 0.5 }
  /** is the door in between? */ get between() { return this.D.open < 0.5 }
  private near() { return this.H.in && this.D.open > 0.55 && this.you.pos.y < 1 && flat(this.you.pos, this.D.p) < 2.5 }
  private free() { return this.g.idle }
  private voice([k, s]: [Kin, string]) { this.H.voice(k, s) }
  private bong(part?: 'ding' | 'dong') { this.g.sound.chime(this.H.in ? undefined : this.D.p, this.H.in ? 1 : 0.8, part) }
  private chime() { const c = this.who!; this.rings++; this.press = 1; this.leaning = c.lean ?? 0; this.bong(c.lean ? 'ding' : undefined); c.r.perf!.settle() }
  /** oh. Yes */ private letGo() { if (this.leaning > 0) { this.leaning = 0; this.bong('dong') } }
  private whose(s: string): [Resident, string] { const c = this.who!, p = s[0] === '>'; return [p ? c.pal ?? c.r : c.r, p ? s.slice(1) : s] }
  private *say(b: Bit[]): Script { for (const [t, e, g] of b) { const [n, s] = this.whose(t); yield this.S.say(n, s, e, 1.1, g); yield 0.25 } }
  private yell(t: string) { const [n, s] = this.whose(t); this.g.ui.shout(n.card.name, s.toUpperCase(), n.card.colour) }

  /** the whole business, from the step. Run it in their own day; the answer's in this.answer */
  *ring(c: Caller): Script {
    const { r } = c, P = r.perf!, y = this.you; this.who = c; this.state = 'ringing'; this.answer = null; this.rings = 0; this.held = false; const step = this.step(); yield r.turn(this.D.p); r.pose = me => { const b = this.button(), p = me.a.bones.chest.worldToLocal(b.clone()).clampLength(0, 0.56 * me.size); if (this.press > 0.02) me.a.reach.R = { p, w: Math.min(1, this.press * 1.6), pole: V(-1, -0.6, 0) }; /* round the door frame, neck first */ this.peek = damp(this.peek, this.state === 'open' && !r.talking ? 1 : 0, 6, 1 / 60); if (this.peek > 0.02) { me.a.posture.side += 9 * this.peek; me.a.posture.neck += 10 * this.peek } }
    try {
      for (;;) {
        // --- ringing it
        let t = 0, next = 0.3, call = 1.3, through = rnd(6, 8), seen = false, inn = false; this.state = 'ringing'; const n0 = this.rings
        yield dt => {
          if (this.leaning > 0) { this.leaning -= dt; if (this.leaning <= 0) { this.bong('dong'); call = Math.min(call, 0.9) } } else this.press = Math.max(0, this.press - dt * 3.2); if (!this.H.in) { this.answer = 'out'; return true } if (this.near()) return true; if (!this.free() || this.g.ui.shouting) return false; t += dt
          if ((next -= dt) < 0) { const i = this.rings - n0; this.chime(); next = c.gaps[i < c.gaps.length ? i : c.gaps.length - c.loop + ((i - c.gaps.length) % c.loop)] }
          if ((call -= dt) < 0) { const first = this.rings <= 2 && n0 === 0; this.voice(first ? c.calls() : c.again(this.rings)); call = rnd(12, 17); through = Math.max(through, 5) }
          else if ((through -= dt) < 0) { through = rnd(9, 13); const s = c.through(this.rings); if (s) this.yell(s) }
          if (y.seat?.how === 'lean' && !seen) { seen = true; inn = true; return true }
          return t > c.patience
        }
        this.letGo(); if (this.answer) return
        if (seen) { P.look(this.S.yourHead, 6); yield r.direct(step.clone().addScaledVector(this.f, 1.1), 1.4, 0.15); yield r.turn(y.pos); yield this.say([c.spot()]); yield 1.2 }
        if (!this.near()) { yield this.letIn(c, inn); this.answer = 'in'; return }
        // --- and you've opened it
        yield* this.opened(c); if (this.answer) return
        yield* this.hold(c); if (this.answer) return
      }
    } finally { this.leaning = 0; r.pose = null; r.a.reach = {}; this.who = null; P.unlook() }
  }
  private *opened(c: Caller): Script {
    const { r } = c, P = r.perf!, y = this.you; this.state = 'open'; this.press = 0; this.D.hold = 1.5; P.look(this.S.yourHead, 12); P.feel('delighted', 1.2, 3); this.g.rig.glance(() => r.pos); yield 0.15; let talked = false; const watch = () => { this.D.hold = Math.max(this.D.hold, 0.5); if (r.talking) talked = true; return !this.H.in }
    const say = this.held ? c.back() : c.open(this.rings); for (const b of say) { if (watch()) break; if (r.talking || this.decided) break; yield this.say([b]) } let t = 0, asked = false
    yield dt => { if (watch()) { this.answer = 'out'; return true } if (r.talking || this.g.mode !== 'play') return false; if (this.decided) return true; t += dt; if (flat(y.pos, this.D.p) > 3.6) { this.decided = 'in'; return true } if (t > 4.5 && !asked && !talked) { asked = true; return true } return t > 9 }
    if (asked && !this.answer && !this.decided) { yield this.say(c.nudge()); t = 0; yield dt => { t += dt; if (watch()) this.answer = 'out'; return !!this.answer || !!this.decided && !r.talking || (t > 4 && !r.talking && this.g.mode === 'play') } }
    if (this.answer) return; const d = this.decided ?? 'in'; this.decided = null; if (d === 'wait') return; if (d === 'out') { yield* this.after(c); return } this.answer = d
  }
  /** what you said */ private decided: Answer | 'wait' | null = null
  /** you said you'd come out. So come out */
  private *after(c: Caller): Script { this.state = 'leaving'; const { r } = c, step = this.step(); yield r.direct(step.clone().addScaledVector(this.f, 0.9), 1.6, 0.15); let t = 0, n = 0; yield dt => { t += dt; if (t > 9 * (n + 1)) { n++; if (this.H.in) this.yell(c.waiting()) } return !this.H.in || t > 34 }; this.answer = this.H.in ? 'in' : 'out' }
  /** a sec, however long that is */
  private *hold(c: Caller): Script {
    this.state = 'holding'; this.held = true; const { r } = c, P = r.perf!; let t = 0, say = rnd(9, 12), shut = false, kin = 34; P.unlook()
    yield dt => { if (!this.H.in) { this.answer = 'out'; return true } if (this.decided) return true; if (!this.free()) return false; t += dt; shut ||= this.D.open < 0.3; if (shut && this.near()) return true; if (r.a.act.idle && Math.random() < dt * 0.22) P.do(choose(c.fidget))
      if ((say -= dt) < 0 && !this.g.ui.shouting) { say = rnd(12, 17); const w = c.waiting(), [n, q] = this.whose(w); if (this.near()) this.S.line(n, q, 'curious'); else this.yell(w) } if ((kin -= dt) < 0) { kin = 99; this.voice(['mum', c.still ?? 'YOU CAN\u2019T LEAVE HIM ON THE STEP, LOVE! HE\u2019LL SET!']) } return t > 62 }
    if (this.answer) return; if (this.near() || this.decided) { const d = this.decided; if (d) { this.decided = null; if (d === 'out') yield* this.after(c); else if (d !== 'wait') this.answer = d; if (this.answer) return } yield* this.opened(c); return } yield this.letIn(c); this.answer = 'in'
  }
  /** her house, her rules */
  private *letIn(c: Caller, quick = false): Script {
    const { K, D, f } = this, { r } = c, mum = K.mum, y = this.T.yaw('auto_front6'), [s, reply] = c.letIn(this.rings); let done = () => true; this.state = 'leaving'
    if (!quick && mum.free && mum.pos.y < 1 && !K.inc.now) { const at = D.p.clone().addScaledVector(f, -1.25).add(V(Math.cos(y) * -0.55, 0, Math.sin(y) * 0.55)).setY(0.18); done = K.ask(mum, (function* (): Script { yield mum.go(at, { pace: 1.9, near: 0.25 }); D.hold = 7; yield mum.turn(r.pos); mum.perf!.look(() => r.head(), 5); yield K.say(mum, s, 'happy', true); yield 2.2 })()); let t = 0; yield dt => { t += dt; return D.open > 0.6 || t > 15 }; yield 1.6 + s.length * 0.03; void done } else { K.L.home.voice('mum', 'IT\u2019S OPEN, LOVE!'); yield 1.2 }
    D.hold = 6; yield 0.4; if (reply) yield this.say([reply])
  }
  /** E, on the step */
  async word() {
    const c = this.who; if (!c) return; const g = this.g, { r } = c, [q, e] = c.ask(), k = await g.ask(r, q, ['Come in!', 'I\u2019ll come out.', 'Wait there a sec.', 'Not today.'], e), a = (['in', 'out', 'wait', 'no'] as const)[k]; for (const [t, m] of c.said[a]) { const [n, s] = this.whose(t); await g.say(n, s, m as Emotion) } this.decided = a
  }
}

/** Early rings like Early */
export const early = (r: Resident): Caller => {
  const calls = bag<[Kin, string]>([['mum', 'HAM! IT\u2019S YOUR FRIEND! THE LOUD ONE!'], ['dad', 'HAM! THERE\u2019S A NECK AT THE DOOR!'], ['nib', 'HAM! IT\u2019S BACK OF BUS!']]); let first = true
  const again = bag<(n: number) => [Kin, string]>([() => ['mum', 'HAM! HE\u2019S STILL THERE!'], n => ['dad', `THAT\u2019S ${n} TIMES, HAM! I\u2019M COUNTING!`], () => ['mum', 'I KNOW YOU CAN HEAR THAT, LOVE! THEY CAN HEAR THAT ON THE BUS!'], () => ['nib', 'CAN I DO IT? CAN I GO OUT AND DO THE BELL?']])
  const through = bag(['HAM! I KNOW YOU\u2019RE IN! I CAN HEAR YOU BEING IN!', 'IT\u2019S ME! IT\u2019S EARLY! I\u2019M LATE!', 'IT\u2019S NEARLY A SONG! LISTEN!']), wait = bag(['Is it a sec yet?', 'I\u2019ve counted it. That was one.', 'I\u2019m friends with your step now.', 'How many secs is a sec?'])
  return {
    r, gaps: [4.2, 3.0, 2.0, 1.2, 0.7, 0.42, 0.42, 0.21, 0.21, 0.42, 3.4], loop: 6, patience: 30, fidget: ['bounce', 'tap', 'think', 'stretch'],
    calls: () => { if (first) { first = false; return ['mum', 'HAM! IT\u2019S YOUR FRIEND! THE LOUD ONE!'] } return calls() }, again: n => again()(n), through: n => (n < 3 ? null : through()), waiting: wait,
    open: n => (n > 5 ? choose<Bit[]>([[['I only rang once.', 'innocent'], ['\u2026In a row.', 'guilty', 'behind']], [['You\u2019re IN! I TOLD it you were in.', 'delighted', 'pump']]]) : choose<Bit[]>([[['You\u2019re HOME!', 'delighted', 'bounce'], ['I rang.', 'proud']], [['Oh! You OPENED it.', 'shocked'], ['I hadn\u2019t planned past the bell.', 'realisation']]])),
    back: () => choose<Bit[]>([[['Was that it? Was that the sec?', 'excited'], ['I got to four hundred.', 'proud']], [['I didn\u2019t touch anything.', 'innocent'], ['I touched the plant.', 'guilty']]]),
    ask: () => choose<[string, Emotion]>([['Are you coming out? Or am I coming in? Or BOTH?', 'excited'], ['What are we doing? I\u2019ve got till my mum notices.', 'mischievous']]),
    said: { in: [['YES. I\u2019ll do my shoe.', 'delighted']], out: [['YES. Get your legs.', 'excited']], wait: [['OK! How long\u2019s a sec?', 'curious'], ['Don\u2019t tell me. I\u2019ll count it.', 'proud']], no: [['Oh.', 'sad'], ['OK! I\u2019ll be at mine. Being completely fine.', 'forced']] },
    nudge: () => choose<Bit[]>([[['Can I come in? I\u2019m already nearly in.', 'innocent']], [['I\u2019m letting your house OUT, Ham.', 'nervous', 'point']]]),
    letIn: n => choose<[string, Bit | null]>([[`Hello, Early, love. He\u2019s in. He\u2019s being quiet at us.`, ['I KNEW it.', 'smug']], [`${n} times, Early.`, ['It only felt like twelve.', 'innocent']], ['Come in, love. He\u2019ll have his fingers in his ears.', ['Is he POORLY?', 'shocked']]]),
    spot: () => ['HAM! I can SEE you! You\u2019re UP!', 'delighted', 'bigwave'],
  }
}
export { forward }
