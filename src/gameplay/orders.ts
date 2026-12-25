/**
 * Verbatim does as he's told. This time it's Ham doing the telling.
 * None of it is what you meant. All of it is what you said.
 */
import * as THREE from 'three'
import type { Script } from '../acting/director'
import { choose, clamp, rnd, smooth } from '../core/math'
import type { Goings } from './goings'
import { LID } from './goings-more'
import { pair } from './shots'

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), QA = new THREE.Quaternion(), QB = new THREE.Quaternion(), EU = new THREE.Euler()
type Order = 'hand' | 'wait' | 'follow' | 'boo' | 'joke' | 'round'
const SAID: Record<Order, string> = { hand: 'Give me a hand.', wait: 'Wait here.', follow: 'Follow me.', boo: 'Surprise me.', joke: 'Tell me a joke.', round: 'Go round the tables.' }

export class Orders {
  /** what he's in the middle of */ now: Order | '' = ''; private T = 0; private t0 = 0; private said = 0; private walked = 0
  constructor(private S: Goings) {}
  private get G() { return this.S.G } private get E() { return this.S.E } private get P() { return this.S.P } private get B() { return this.S.E.verbatim }
  private say = (s: string, choices?: string[]) => { this.B.talking = 0.5 + s.length * 0.05; return this.G.ui.say(LID, s, choices ? { choices } : {}) }

  story() {
    const { G, S } = this
    G.spot({ id: 'satorder', kind: 'talk', verb: 'Verbatim', r: 1.9, at: () => this.B.head(V()).add(V(0, 0.34, 0)), on: () => S.U.in && this.E.hour === 'full' && this.E.ready && !this.B.away && !this.B.lifted && !S.now && !this.P.seat && !(this.now === 'boo' || this.now === 'round'), act: () => this.talk() })
  }
  reset() { this.now = ''; this.said = 0; this.give(false); this.B.mood = 'plain'; this.B.eyes = null }
  /** that's him finished */
  private done() { this.S.dir.cancel('asked'); this.now = ''; this.give(false) }
  private give(on: boolean) { const { P, B } = this, h = B.lend(on); if (h) { const g = new THREE.Group(), q = h.children[0]; q.rotation.set(Math.PI, 0, 0); q.position.set(0, -0.075, 0); g.add(h); P.take(g, 'hand'); this.mine = g; this.wave = -1; this.next = rnd(4, 6) } else if (this.mine) { if (this.mine.parent) P.drop(); this.mine = null } } private mine: THREE.Object3D | null = null; /** how far through a wave it is, and how long till the next */ private wave = -1; private next = 5; private waved = 0
  /** he'd better have it back if there's a pizza coming */
  update(dt: number) { this.T += dt; if (this.now === 'hand' && (!this.mine?.parent || this.E.dining)) { this.give(false); this.now = '' } if (this.E.dining && this.now) this.done(); if (this.mine?.parent) this.held(dt) }
  /** it's still a hand. Hands do that */
  private held(dt: number) {
    const { P, G, S } = this, h = this.mine!, at = () => h.getWorldPosition(V()); if (this.wave < 0 && (this.next -= dt) < 0 && G.mode === 'play' && !S.now) { const me = P.a.bonePos('head'), near = [...this.E.by.values()].filter(g => g.e.shown && !g.asleep && g.face.distanceTo(me) < 5.5).sort((a, b) => a.face.distanceTo(me) - b.face.distanceTo(me))[0]; this.wave = 0; this.next = rnd(9, 15); G.sound.act('creak', at()); this.waved++; P.perf.look(at, 1.8); P.perf.feel(this.waved > 1 ? 'innocent' : 'disbelief', 1.2, 2.4); if (near) { near.look(() => P.a.bonePos('head'), 3); void G.wait(0.8).then(() => { if (near.e.shown) near.perf.brief('wave', { pri: 3 }) }) } }
    if (this.wave >= 0 && (this.wave += dt / 1.5) > 1) this.wave = -1; const k = this.wave < 0 ? 0 : Math.sin(this.wave * Math.PI * 6) * smooth(0, 0.12, this.wave) * smooth(1, 0.85, this.wave); h.parent!.getWorldQuaternion(QA).invert(); h.quaternion.copy(QA).multiply(QB.setFromEuler(EU.set(0.10, P.a.root.rotation.y, 0.42 * k - 0.06, 'YXZ')))
  }

  private async talk() {
    const { G, P, B, E, S } = this, face = P.a.bonePos('head').setY(B.head(V()).y - 0.02), D = G.diary; void G.mark(P.pos.clone(), Math.atan2(B.p.x - P.pos.x, B.p.z - P.pos.z), 0.25); B.eyes = face
    // from his left, where the drinks aren't in the way of his face
    pair(G, B.head(V()).add(V(0, -0.06, 0)), { side: 1, not: q => q.distanceTo(S.k(0, 0, q.y - S.U.y)) < 3.75, others: Object.values(E.hands).filter(h => !h.off).map(h => h.p) }); void G.during(0.5, (_, dt) => { B.face(P.pos, dt) }); let after: (() => void) | null = null
    try {
      const was = this.now
      if (was === 'wait') { if (await this.say('I am waiting.', ['Carry on', 'You can stop now']) === 1) { const s = Math.round(this.T - this.t0), m = Math.floor(s / 60); this.done(); B.mood = 'puzzled'; await this.say(`That was ${m ? `${m} minute${m > 1 ? 's' : ''} and ` : ''}${s % 60} seconds. I had only just got GOOD at it.`); B.mood = 'plain'; after = () => this.home() } else { B.mood = 'proud'; B.ding(); await this.say('It is going very well.') } return }
      if (was === 'follow') { if (await this.say('I am following you.', ['Carry on', 'Stop following me']) === 1) { const n = this.walked; this.done(); B.mood = 'thinking'; await this.say(n > 45 ? `We went ${Math.round(n)} metres. I was in front for some of it.` : 'Did we get there?'); B.mood = 'plain'; after = () => this.home() } else await this.say('Then you had better go somewhere.'); return }
      if (was === 'hand') { if (await this.say('Have you finished with it?', ['Here you are', 'Not yet']) === 0) { this.done(); G.sound.act('creak', B.p); await G.wait(0.3); G.sound.pop(); B.ding(); B.claps = 2; B.onClap = () => G.sound.act('clap', B.p); await this.say('Thank you.'); const k = await this.say('Did it help?', ['It waved at somebody', 'A bit']); B.mood = 'proud'; await this.say(k ? 'It is only the LEFT one.' : 'It does that.'); B.mood = 'plain' } else await this.say('I shall need it by nine.'); return }
      // he's all yours
      const n = D.did('orders'), old = (o: Order) => D.times('order ' + o), L = (Object.keys(SAID) as Order[]).filter(o => (o !== 'round' || old('hand') + old('boo') > 0)).sort((a, b) => old(a) - old(b) || ['hand', 'boo', 'follow', 'joke', 'wait', 'round'].indexOf(a) - ['hand', 'boo', 'follow', 'joke', 'wait', 'round'].indexOf(b)).slice(0, 3); B.ding()
      const k = await this.say(n === 1 ? 'Good evening. I do exactly as I am told.' : choose(['Yes?', 'I am listening. To you, now.', 'What would you like me to do?']), [...L.map(o => SAID[o]), 'Nothing, thank you.'])
      if (k >= L.length) { B.mood = 'thinking'; await this.say('Certainly.'); await G.wait(0.5); B.mood = 'proud'; await this.say('I am doing it NOW.'); B.mood = 'plain'; return }
      const o = L[k]; D.quietly('order ' + o); B.mood = 'thinking'; B.ding(); await this.say(`\u201C${SAID[o]}\u201D`); B.mood = 'proud'; B.ding()
      if (o === 'joke') { await this.say('A joke.'); await G.wait(0.4); if (await this.say('\u2026', ['\u2026And?', 'That\u2019s just the WORDS']) === 0) { B.mood = 'plain'; await this.say('AND a joke.'); await this.say('That is two.'); P.perf.feel('confused', 1.2, 2); P.perf.do('halfshrug', { pri: 4 }) } else { B.mood = 'thinking'; await this.say('They are the best part.'); P.perf.do('stifle', { pri: 4 }) } B.mood = 'plain'; return }
      if (o === 'hand') { await this.say('Certainly.'); B.give = 1; await G.wait(0.45); for (let i = 0; i < 3; i++) { G.sound.act('creak', B.p); B.ding(); await G.wait(0.22) } G.sound.pop(); B.give = 0; this.now = 'hand'; this.give(true); P.perf.feel('shocked', 1.3, 2.4); P.a.hop(); await G.wait(0.7); await this.say('That is my LEFT one.'); await this.say('I shall need it by nine.'); B.mood = 'plain'; after = () => { void S.dir.run('asked', this.spare()) }; return }
      await this.say(o === 'wait' ? 'Certainly. I am good at this.' : 'Certainly.'); this.now = o; this.t0 = this.T; this.walked = 0; after = () => { void S.dir.run('asked', o === 'wait' ? this.waits() : o === 'follow' ? this.follows() : o === 'boo' ? this.boo() : this.rounds()).then(() => { if (this.now === o) this.now = '' }) }
    } finally { G.ui.endTalk(); B.eyes = null; G.rig.release(0.7); after?.() }
  }
  private home() { void this.S.dir.run('asked', (function* (o: Orders): Script { yield o.E.roll(() => o.E.post()) })(this)) }
  private near(r: number) { return this.B.p.distanceTo(this.P.pos) < r }
  /** somebody nearby would like to know */
  private *remark(L: (readonly [string, string, Parameters<Goings['say']>[2]?])[]): Script { const { S, P } = this, q = L.map(l => [S.by(l[0]), l] as const).filter(([g]) => g?.e.shown && !g.asleep && g.face.distanceTo(P.pos) < 7).sort((a, b) => a[0].face.distanceTo(P.pos) - b[0].face.distanceTo(P.pos))[0]; if (!q || S.now) return; q[0].look(() => P.a.bonePos('head'), 3); yield S.say(q[0], q[1][1], q[1][2] ?? 'curious') + 0.4 }

  // ---------------------------------------------------------------- he's got three hands
  private *spare(): Script { yield rnd(6, 9); yield () => !this.S.now && this.G.mode === 'play'; yield this.remark([['q.kid', 'He\u2019s got a SPARE.', 'amazement'], ['s.kid', 'He\u2019s got a SPARE.', 'amazement'], ['t.1', 'Whose is THAT?', 'amazement'], ['n.0', 'Is that a HAND.', 'bored'], ['k.high', 'I\u2019ll see your two and raise you THAT.', 'smug'], ['g.1', 'Can you BOWL with it?', 'excited'], ['p.gran', 'I had one of those.', 'affection'], ['c.4', 'Somebody\u2019s missing something.', 'concern']]) }
  // ---------------------------------------------------------------- and he'd still be there
  private *waits(): Script {
    const { B, S, E } = this, L = [() => S.say(E.hands.ledger.g, 'WHO told him to WAIT?', 'suspicious', 'hips'), () => S.say(E.hands.lumley.g, 'I know how he FEELS.', 'exhausted'), () => S.robot('Still waiting.'), () => S.robot('This is a good bit.')]; B.mood = 'plain'
    for (let i = 0; ; i = (i + 1) % L.length) { yield i ? rnd(28, 45) : 16; if (this.near(8) && !S.now) yield L[i]() + 0.2 }
  }
  // ---------------------------------------------------------------- one step behind, in every sense
  private *follows(): Script {
    const { B, S, P, E, G } = this, U = S.U, trail: THREE.Vector3[] = [], last = P.pos.clone(); let still = 0, went = 0, quiet = 5, stops = 0, stuck = false; const seen: THREE.Vector3[] = [], up = () => P.pos.y > U.y + 1.2
    const says = (s: string) => { if (quiet > 0 || S.now || G.mode !== 'play') return 0; quiet = 7; this.said++; return S.robot(s) }, IDLE = ['I am behind you.', 'Is this the PLACE?', 'I am ready when you are.', 'We could go BACK.'], GO = ['Off we go.', 'Left foot. \u2026Yours.', 'I was just going to say that.']
    for (;;) {
      yield dt => {
        quiet -= dt; const step = Math.hypot(P.pos.x - last.x, P.pos.z - last.z); if (step > 0.22) { if (step < 1.5) { went += step; this.walked += step } last.copy(P.pos); trail.push(P.pos.clone()); if (still > 1.6 && stops > 0) says(choose(GO)); still = 0 } else still += dt
        if (up()) { if (!stuck) { stuck = true; quiet = 0; says('I would need to be a different SHAPE.') } trail.length = 0; B.eyes = P.a.bonePos('head'); B.v *= 0.9; return false }
        if (stuck || this.B.p.distanceTo(P.pos) > 5.5) { stuck = false; B.eyes = null; return true }
        // along where he's been, and never quite up to him
        const gap = B.p.distanceTo(P.pos); while (trail.length && trail[0].distanceTo(B.p) < 0.35) trail.shift(); if (trail.length && gap > 1.05) B.to(trail[0].clone().setY(B.p.y), dt, clamp(1.4 + (gap - 1) * 1.6, 1.2, 5.4), 0.05); else {
          // half a step to the side, so he isn't all you can see
          const f = G.rig.forward(), sg = (B.p.x - P.pos.x) * -f.z + (B.p.z - P.pos.z) * f.x > 0.05 ? 1 : -1, spot = P.pos.clone().add(V(-f.x * 0.42 - f.z * 0.80 * sg, 0, -f.z * 0.42 + f.x * 0.80 * sg)).setY(B.p.y), free = G.place.town.col.sweep(P.pos.clone().setY(P.pos.y + 0.6), spot.clone().setY(P.pos.y + 0.6), 0.2) > 0.95; if (free && spot.distanceTo(B.p) > 0.22) B.to(spot, dt, 1.3, 0.12); else { B.v *= Math.exp(-7 * dt); B.face(P.pos, dt) } if (gap < 0.62) { const d = B.p.clone().sub(P.pos).setY(0).normalize(); B.p.addScaledVector(d, dt * 0.9) }
        }
        if (still > 1.3 && still - dt <= 1.3 && went > 3) { went = 0; stops++; const here = seen.some(q => q.distanceTo(P.pos) < 1.3); seen.push(P.pos.clone()); if (stops === 1) { quiet = 0; void this.S.dir.run('hold2', (function* (o: Orders): Script { yield o.S.robot('You have stopped.') + 0.7; yield o.S.robot('So have I.') })(this)); quiet = 8 } else says(here ? 'We have been HERE before.' : choose(IDLE)) }
        if (Math.hypot(P.vel.x, P.vel.z) > 4.2 && went > 6) says('You are going FASTER.')
        return false
      }
      // lost him. Round by the usual way
      trail.length = 0; yield E.roll(() => P.pos.clone().add(V(-Math.sin(P.yaw) * 1.1, 0, -Math.cos(P.yaw) * 1.1)), 2.6); last.copy(P.pos)
    }
  }
  // ---------------------------------------------------------------- you did ask
  private *boo(): Script {
    const { B, S, P, E, G } = this; B.mood = 'thinking'; yield E.roll(() => S.k(this.far(), 5.1), 1.7); B.mood = 'plain'; let t = 0, wait = rnd(9, 15); const look = V(), at = () => P.pos.clone().add(V(-Math.sin(P.yaw) * 0.86, 0, -Math.cos(P.yaw) * 0.86)), free = () => G.mode === 'play' && !S.now && !P.seat && P.pos.y < S.U.y + 1.2
    // he'll have forgotten by now
    yield dt => { t += dt; if (!free()) wait = Math.max(wait, t + 2.5); return t > wait }
    for (let tries = 0; tries < 4; tries++) { yield E.roll(at, 3.4); let q = 0; yield dt => { q += dt; B.to(at(), dt, 3.2, 0.10); return q > 0.35 }; if (free() && B.p.distanceTo(P.pos) < 1.7) break }
    if (B.p.distanceTo(P.pos) > 3) { yield E.roll(() => E.post()); return } yield dt => B.face(P.pos, dt); B.eyes = P.a.bonePos('head'); if (Math.hypot(P.vel.x, P.vel.z) < 0.6) yield 0.7; B.mood = 'proud'; B.ding(); G.sound.ding(B.p); S.robot('Boo.'); this.now = ''; void look
    P.perf.feel('panicked', 1.6, 1.4); P.perf.do('startle', { pri: 6, size: 1.4 }); P.a.hop(); P.a.squash.v += 5; G.sound.act('shriek', P.pos); G.fx.shock(P.a, 8, '#ffd24a'); S.stare(() => P.a.bonePos('head'), 2.4); G.rig.glance(() => B.head(V())); yield 1.5; B.mood = 'plain'; yield S.robot('You did SAY.') + 0.3; P.perf.feel('relief', 1.3, 3); P.perf.do('laugh', { pri: 4 }); yield 1.4
    yield this.remark([['q.kid', 'Do ME!', 'excited'], ['s.kid', 'Do ME!', 'excited'], ['n.4', 'He got HIM.', 'delighted'], ['t.2', 'AGAIN!', 'delighted'], ['p.gran', 'That\u2019s how my husband proposed.', 'affection']]); B.eyes = null; yield E.roll(() => E.post())
  }
  /** round the far side, where nobody'd think to look */ private far() { const c = this.S.k(0, 0), p = this.P.pos; return (Math.atan2(-(p.z - c.z), p.x - c.x) * 180) / Math.PI + 180 }
  // ---------------------------------------------------------------- all fourteen of them
  private *rounds(): Script {
    const { B, S, E, G } = this; B.tray = null; yield E.roll(() => S.k(200, 5.0), 2); let n = 0; for (let i = 0; i < 12; i++) { const a = 200 - i * 30; yield dt => B.to(S.k(a, 5.0).setY(B.p.y), dt, 2.7, 0.35); if (i % 3 === 1) { n++; if (this.near(9)) S.robot(['Round.', 'Still round.', 'Nearly round.', 'And round.'][n - 1]) } if (B.p.distanceTo(this.P.pos) > 14) break }
    yield E.roll(() => this.P.pos.clone().add(V(Math.sin(this.P.yaw), 0, Math.cos(this.P.yaw))), 2); yield dt => B.face(this.P.pos, dt); B.eyes = this.P.a.bonePos('head'); B.mood = 'proud'; B.ding(); yield S.robot('I have gone round the tables.') + 0.4; yield S.robot('They are going round TOO. It took some time.') + 0.5; B.mood = 'plain'; B.eyes = null; B.tray = 'drinks'; void G; yield E.roll(() => E.post())
  }
}
