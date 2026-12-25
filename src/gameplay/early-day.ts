/**
 * A day out with Early. When he's with you, what he suggests, what he makes of it all, and why he has to go home.
 * He never asks you to press anything: he sets off, looks back, and hopes. If you don't come, he comes back.
 */
import * as THREE from 'three'
import { Director, type Script } from '../acting/director'
import type { Gesture } from '../acting/clips'
import type { Emotion } from '../acting/expressions'
import type { Ctx, Npc } from '../characters/npc'
import { choose, clamp, damp, rnd, smooth, wrap } from '../core/math'
import { EarlyIn } from '../home/early-in'
import { Company, type Sight } from '../life/companion'
import type { Pose, Resident, Seat } from '../life/resident'
import { type Bit, BYES, CAUGHT, EVENTS, HELLOS, HI, type Known, TANNOY, type Topic, TOPICS, YOURS } from './early-words'
import { bag, flat, forward } from '../core/bits'
import { Doorbell, early as RINGS } from './doorbell'
import type { Street } from './street'

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z)
/** something he might want to do next */
interface Idea { id: string; want: () => number; rest: number; run: () => Script }
type Phase = 'in' | 'rush' | 'with' | 'busy' | 'going' | 'own' | 'door'

export class EarlyDay {
  co: Company; phase: Phase = 'in'; /** talking and walking at the same time */ mouth = new Director(); in: EarlyIn; /** round at yours */ bell: Doorbell; private rings; private visitT = 55; /** how long you've been out together, and how long he can stay */ t = 0; tired = 300
  /** the next thing, if somebody's decided */ plan: (() => Script) | null = null; private sayT = 6; private ideaT = 40; private last_ = new Map<string, number>(); private said = new Map<string, number>(); private fresh: { t: number; bits: Bit[] }[] = []; private read = 0; private clock = 0; private far = 0; private pushT = 0; private came = false; private ownT = rnd(50, 80); private resume = false; private left = 0; private bongT = rnd(100, 160)
  /** he's got something to say, and it isn't about toast */ private heavy = false; private pushes = 0; private wantsPush = false; private floor = 0; private hops = 0; private hopT = 0; private wasUp = false; private walkT = 0; private hiding = false
  private ideas: Idea[]; /** beside the bench */ cool: () => Script = function* () {}; private cooled = false
  constructor(public S: Street, private seen: { wave: () => Script }) {
    const P = S.you; this.co = new Company(S.early, P, { eyes: () => this.eyes(), show: () => this.show(), busy: () => this.mouth.busy, snug: () => this.g.rig.portrait, first: () => { if (this.lately('first', 25)) this.shout(FIRST()) }, wait: () => { if (this.lately('wait', 45)) this.shout(WAIT()) }, caught: s => { if (s > 2.5) { this.P.do('pant'); this.P.feel('exhausted', 0.8, 2.5) } } }); this.co.sights = this.sights(); this.ideas = this.things(); this.in = new EarlyIn(this); this.bell = new Doorbell(S); this.rings = RINGS(S.early); if (S.g.diary.times('early called')) this.visitT = rnd(110, 180)
    const o = S.g.diary.get<{ last?: string; out?: number } | null>('pal', null); this.resume = !!o?.out; S.early.keys.add('front6'); S.early.also = c => this.body(c)
  }
  get E() { return this.S.early } get P() { return this.E.perf! } get g() { return this.S.g } get L() { return this.S.L } get T() { return this.L.town } get B() { return this.S.bonds } get D() { return this.g.diary } get you() { return this.S.you }
  /** is he out with you? */ get out() { return this.phase === 'with' || this.phase === 'busy' } get inside() { return this.E.H === this.L.kin.house }
  get last() { return this.D.get<{ last?: string }>('pal', {}).last ?? '' }
  private keep(last?: string) { const o = this.D.get<{ last?: string; out?: number }>('pal', {}); this.D.put('pal', { last: last ?? o.last, out: this.out ? 1 : 0 }) }
  known(): Known { const B = this.B, D = this.D, y = this.you.pos; return { did: w => D.times(w), since: w => Math.min(D.since(w), B.times(w) ? B.since(w) : 1e9), note: w => B.times(w), warm: B.between('ham', 'early'), outings: B.times('early outing'), home: this.L.home?.in ?? false, deck: y.x < -11 && y.x > -24 && y.z > 13, wear: this.you.wear, tin: 3 + B.times('early won') } }

  // ---------------------------------------------------------------- talking
  /** out loud, while carrying on with whatever it was */
  private shout(s: string, e: Emotion = 'excited') { if (!this.mouth.busy && !this.E.talking && this.g.mode === 'play') { this.P.look(this.S.yourHead, 1.4); this.S.line(this.E, s, e, 1.2) } }
  /** a few lines, on the move */
  chat(bits: Bit[], look = true) { const { S, E } = this, P = this.P; void this.mouth.run('chat', (function* (): Script { if (look) P.look(S.yourHead, 1.6); for (const [t, e, g] of bits) { if (look) P.look(S.yourHead, 1.5 + t.length * 0.03); yield S.line(E, t, e, 1.05) + 0.25; P.hush(); if (g && E.a.act.idle) P.brief(g, { size: 0.9 }); yield rnd(0.25, 0.6) } if (Math.random() < 0.5) S.you.perf.feel('happy', 0.8, 1.6) })()) }
  /** the same, standing still for it */
  *speak(bits: Bit[]): Script { this.P.look(this.S.yourHead, 12); for (const [t, e, g] of bits) { yield this.S.say(this.E, t, e, 1.05, g); yield rnd(0.25, 0.6) } this.P.unlook() }
  *say(t: string, e?: Emotion, g?: Gesture, k = 1.05): Script { yield this.S.say(this.E, t, e, k, g) }
  /** not again so soon */ private lately(id: string, rest: number) { if (this.clock - (this.last_.get(id) ?? -1e4) < rest) return false; this.last_.set(id, this.clock); return true }
  /** is there room in the conversation? */
  private get gapInIt() { const n = this.S.inc.now; return this.g.mode === 'play' && !this.mouth.busy && !this.E.talking && this.P.free && this.co.gap < 6 && this.co.level && !(n && n.size > 1) && !this.g.ui.shouting && this.g.ui.voices < 2 && !this.L.kin?.inc?.now }
  /** what's on his mind */
  topic(quiet: boolean): Topic | null { const K = this.known(), L = TOPICS.filter(t => !!t.quiet === quiet && !(t.once && this.B.times('told ' + t.id)) && this.clock - (this.said.get(t.id) ?? -1e4) > 900).map(t => ({ t, w: t.when?.(K) ?? 1 })), n = L.reduce((s, x) => s + x.w, 0); let r = rnd(n); for (const x of L) if ((r -= x.w) < 0 && x.w > 0) { this.said.set(x.t.id, this.clock); this.B.note('told ' + x.t.id); return x.t } return null }
  private talk(dt: number) {
    for (const f of this.fresh) f.t -= dt; this.fresh = this.fresh.filter(f => f.t > -25); if (!this.gapInIt || this.hiding) return; this.sayT -= dt; const f = this.phase === 'with' && this.co.mood !== 'looking' ? this.fresh.find(f => f.t < 0) : undefined; if (f) { this.fresh.splice(this.fresh.indexOf(f), 1); this.chat(f.bits); this.sayT = rnd(10, 17); return }
    if (this.sayT > 0 || this.phase !== 'with' || this.you.seated || this.co.mood === 'looking' || this.inside) return; const t = this.topic(false); this.sayT = rnd(13, 24); if (t) this.chat(t.bits)
  }
  /** something happened. He'll want to talk about it */
  private about(L: Bit[][] | undefined, wait = rnd(1.2, 2.6)) { if (L) this.fresh.push({ t: wait, bits: choose(L) }) }
  /** you've just used something, and he was standing there */
  used(id: string, who?: Npc) {
    if (id === 'swing') { this.pushes++; return } if (!this.out || this.co.gap > 9 || this.hiding) return; const door = /^door([2-8])$/.exec(id); if (door && !this.inside && this.clock - (this.last_.get('ring') ?? -1e4) > 70) { this.last_.set('ring', this.clock); this.plan = () => this.leg(this.T.at(id)); return }
    if (/^vend/.test(id)) { this.about([[['Can I have the last sip?', 'innocent'], ['\u2026Was that the last sip?', 'curious']], [['What\u2019s it taste of? Is it PLAIN? I love plain.', 'excited']]]); return } const k = who ? who.card.id.replace('iris', 'plunk') : id.replace(/\d+$/, ''), key = k === 'plunk' ? 'plunkiris' : k; if (this.clock - (this.last_.get('used ' + key) ?? -1e4) > 240) { this.last_.set('used ' + key, this.clock); this.about(YOURS[key], who ? rnd(2, 4) : undefined) }
  }

  /** he was watching. That's one more than usually is */
  saw(what: string) { if (!this.out || this.co.gap > 9 || this.hiding || !this.co.level) return false; this.about(YOURS[what], 0.15); return true }

  // ---------------------------------------------------------------- looking
  private eyes() {
    const r = Math.random(), E = this.E, y = this.you; if (r < 0.22) return this.S.yourHead; if (r < 0.40 && !this.inside) return () => V(E.pos.x + 60, 90, E.pos.z - 260)
    const f = forward(E.yaw), near = [...this.L.npcs, ...this.L.others()].filter(n => n !== E && !n.away && n.a.root.visible && flat(n.pos, E.pos) < 9 && (n.pos.x - E.pos.x) * f.x + (n.pos.z - E.pos.z) * f.z > 0.5); if (r < 0.62 && near.length) { const n = choose(near); return () => n.head() }
    const s = this.inside ? null : this.co.sights.filter(s => flat(s.at(), E.pos) < 9)[0]; if (s && r < 0.85) return s.at; return () => V(y.pos.x + Math.sin(E.yaw + 0.6) * 6, y.pos.y + 1.6, y.pos.z + Math.cos(E.yaw + 0.6) * 6)
  }
  private show() { const n = this.S.inc.now; if (!n || n.size < 2 || n.id === 'coming') return null; const w = n.who?.()[0]; return w && flat(w.pos, this.E.pos) < 15 ? () => w.head() : null }

  // ---------------------------------------------------------------- the world, with him in it
  private sights(): Sight[] {
    const { T, L, S } = this, E = this.E, me = this, bits = (id: string, at: () => THREE.Vector3, r: number, L: Bit[][], o: Partial<Sight> & { do?: Gesture; crouch?: boolean } = {}): Sight => { const next = bag(L); let told = 0; return { id, at, r, ...o, run: function* (): Script { if (o.do) me.P.do(o.do); me.P.look(at(), 3); if (o.crouch) yield me.stoop(1.2); if (told++ < L.length) for (const [t, e, g] of next()) { yield me.say(t, e, g); yield 0.3 } else { /* he's told you both of them. Now he just looks, like anybody would */ me.P.do(choose(['tilt', 'think', 'halfshrug'] as Gesture[])); yield rnd(1, 2) } me.P.unlook() } } }
    return [
      bits('garden', () => T.at('garden').add(V(0, 0.8, 0)), 4.5, [[['This one\u2019s bigger than yesterday.', 'suspicious'], ['Or I\u2019m smaller.', 'concern']], [['Hello. \u2026It LEANED.', 'amazement', 'recoil']]], { crouch: true, near: 1.4 }), bits('gnome', () => T.at('gnome').add(V(0, 0.4, 0)), 3.5, [[['Still nothing? Eleven YEARS?', 'concern'], ['He says tomorrow.', 'happy']], [['Swap you. I\u2019ll fish, you be late.', 'mischievous']]], { crouch: true, near: 0.95 }),
      bits('gerald', () => L.cast.gerald.pos, 4, [[['Don\u2019t run. He can hear ankles.', 'frightened'], ['Hi Gerald. Good Gerald. Many feet.', 'forced', 'wave']], [['He licked me once. He\u2019s got a LIST, Ham.', 'nervous']]], { near: 2.4 }), bits('hatch', () => T.at('hatch').add(V(0, 1.2, 0)), 4.5, [[['Can you hear humming?', 'suspicious', 'tilt'], ['\u2026It\u2019s FLAT. Whoever it is, they\u2019re flat.', 'disbelief']], [['I knocked on it once. It knocked BACK.', 'frightened'], ['I said sorry and ran. It\u2019s only polite.', 'innocent']]], { near: 1.2 }),
      bits('presto', () => S.presto.pos, 6, [[['Fourteen! He\u2019s got FOURTEEN!', 'amazement', 'point']], [['He doesn\u2019t look where he\u2019s going.', 'concern'], ['He looks where the PIZZA\u2019S going.', 'amazement']]], { near: 3, on: () => !S.presto.away && S.presto.loaded }), bits('scooter', () => L.cast.scooter.pos, 4.5, [[['Quick, look slow. It\u2019s the police.', 'nervous']], [['I\u2019ve had four tickets off Pip. One was for running.', 'proud'], ['One was for being quick about it.', 'innocent']]], { near: 3.4 }), bits('stop', () => T.at('busstop').add(V(0, 1.5, 0)), 6, [[['HI FENN! Is it coming?', 'excited', 'bigwave'], ['He says it\u2019s ALWAYS coming.', 'amazement']], [['Did I MISS it?', 'nervous'], ['He says I\u2019m the nearest thing they\u2019ve had to a bus.', 'proud']]], { near: 2.6 }),
      bits('bus', () => T.at('board').add(V(0, 0.4, 0)), 3.5, [[['Whose IS this? It\u2019s been here since it was new.', 'curious'], ['I could fix it. I couldn\u2019t. I could STAND on it.', 'mischievous']]], { crouch: true, near: 0.9 }), bits('booth', () => T.at('booth').add(V(0, 1.6, 0)), 3.6, [[['I\u2019m not allowed in there. Not since the shoe.', 'nervous'], ['It said, \u201cITEM RECEIVED\u201d. It never said by WHO.', 'frightened']], [['Put your ear on it.', 'suspicious', 'tilt'], ['It breathes IN.', 'frightened', 'recoil']]], { near: 1.9 }), bits('jukebox', () => T.at('jukebox').add(V(0, 1.2, 0)), 4, [[['I know this one! It goes\u2026', 'delighted', 'bounce'], ['It\u2019s stopped going how I said.', 'confused']], [['This is my mum\u2019s favourite.', 'happy'], ['It\u2019s three minutes and eleven seconds. That\u2019s what she likes about it.', 'innocent', 'shrug']]], { near: 1.2 }),
      bits('number one', () => T.at('auto_front1').add(V(0, 1.5, 0)), 4.5, [[['That\u2019s ours. It\u2019s the one that\u2019s ticking.', 'innocent']], [['Mum\u2019s in. You can tell. It\u2019s exactly quarter past.', 'nervous']]], { near: 2.4 }), bits('your house', () => T.at('auto_front6').add(V(0, 1.5, 0)), 4.5, [[['Your house always smells of dinner.', 'happy'], ['Ours smells of \u201csoon\u201d.', 'innocent']], [['I can see your kitchen from my bedroom.', 'happy'], ['I\u2019m not LOOKING. I\u2019m just facing.', 'embarrassed', 'rubneck']]], { near: 2.2 }), bits('board3', () => T.at('mail3').add(V(0, 1.2, 0)), 3, [[['\u201cLadders for zero gravity.\u201d', 'curious'], ['\u2026I WANT one.', 'amazement', 'pump']]], { near: 0.9 }),
      { id: 'bench', at: () => L.cast.bench.iris.pos, r: 7, near: 2.2, rest: 130, want: 2.4, on: () => L.cast.bench.iris.perf!.free && !this.g.dir.busy && !S.inc.now && !L.cast.bench.iris.talking, run: () => this.friends() },
    ]
  }
  /** down for a closer look */
  private crouchK = 0; private crouchTo = 0; crouch(k: number) { this.crouchTo = k }
  /** that can wait */ hush() { this.mouth.cancel() }
  *stoop(secs: number): Script { this.crouchTo = 1; try { yield secs } finally { this.crouchTo = 0 } }

  /** Plunk and Iris, who are always there. The first time he's too busy being normal */
  private *friends(): Script {
    if (!this.cooled) { this.cooled = true; yield this.cool(); return } const S = this.S, { plunk, iris } = this.L.cast.bench, D = this.D, B = this.B, E = this.E; if (iris.away) { yield this.say(choose(['They\u2019re not THERE. The bench is on its OWN.', 'Where\u2019ve they GONE? They don\u2019t GO.']), 'amazement'); return } if (iris.talking || iris.hold) return
    type Said = [0 | 1 | 2, string, Emotion?, Gesture?]; const T: [string, number, Said[]][] = [
      ['pizza', D.times('caught pizza') ? 3 : 0, [[0, 'Ham caught a PIZZA. With his HANDS.', 'excited', 'thisbig'], [1, 'Which hands?', 'curious'], [2, 'He\u2019s only got the two, Plunk.', 'disbelief'], [1, '\u2026Still.', 'amazement']]], ['mum', D.times('beat MUM') ? 3 : 0, [[0, 'Ham beat his MUM.', 'shocked', 'recoil'], [2, '\u2026Is she all right?', 'concern'], [0, 'At BUMPER MOON.', 'excited', 'pump'], [2, 'Is HE all right?', 'suspicious']]],
      ['dolores', D.times('dolores') ? 3 : 0, [[0, 'Ham had a bread in his bag that could TALK.', 'amazement', 'thisbig'], [1, 'Mine does that.', 'happy'], [2, 'That\u2019s mould.', 'sarcastic']]], ['hid', B.times('found early') ? 2 : 0, [[0, 'I hid for TEN MINUTES.', 'proud'], [2, 'We could see you.', 'disbelief'], [1, 'You waved.', 'happy', 'wave'], [0, '\u2026I was being polite.', 'embarrassed', 'rubneck']]],
      ['won', B.times('early won') ? 2 : 0, [[0, 'I WON a race.', 'proud', 'tada'], [2, 'Against who?', 'sarcastic'], [0, 'HAM.', 'proud', 'point'], [1, 'Was he in it?', 'curious']]], ['lost', B.times('beat early') ? 1.6 : 0, [[1, 'Did you win?', 'curious'], [0, 'I was FIRST at losing.', 'proud', 'pump'], [2, 'There it is.', 'happy']]],
      ['lace', B.times('early outing') > 1 ? 1.4 : 0.2, [[2, 'Your lace is still done up.', 'suspicious'], [0, 'Is it? I hadn\u2019t. Noticed. Every day.', 'embarrassed', 'rubneck'], [1, '*hff*', 'stifling', 'stifle'], [2, '\u2026It\u2019s a good knot.', 'happy', 'nails']]], ['sitting', 1, [[0, 'What you doing?', 'curious'], [1, 'Sitting.', 'relaxed'], [0, 'Can I watch?', 'excited', 'bounce'], [2, 'It\u2019s mostly over.', 'sarcastic']]], ['toast', 1, [[0, 'Do you want some toast?', 'happy', 'offer'], [1, 'Is it used?', 'intrigued'], [0, '\u2026A bit.', 'guilty', 'behind'], [1, 'Go on, then.', 'delighted']]], ['spoon', 1, [[0, 'Who\u2019d win. A moon, or a really angry spoon.', 'curious', 'think'], [2, 'Moon.', 'bored'], [1, 'SPOON.', 'excited', 'pump'], [0, 'THANK you.', 'delighted', 'point']]],
    ]; const L = T.filter(t => t[1] > 0 && this.clock - (this.last_.get('bench ' + t[0]) ?? -1e4) > 700); if (!L.length) return; let r = rnd(L.reduce((s, t) => s + t[1], 0)), t = L[0]; for (const q of L) if ((r -= q[1]) < 0) { t = q; break } this.last_.set('bench ' + t[0], this.clock); S.take(plunk, iris); const W: Npc[] = [E, plunk, iris]
    try { yield E.turn(iris.pos); for (const [i, s, e, g] of t[2]) { if (iris.talking || flat(E.pos, iris.pos) > 5) return; for (const n of W) n.perf!.look(n === W[i] ? S.head(W[i ? 0 : 2]) : S.head(W[i]), 4); yield S.say(W[i], s, e, 1.05, g); yield rnd(0.3, 0.6) } if (this.co.gap < 6) { iris.perf!.look(S.yourHead, 2.5); plunk.perf!.look(S.yourHead, 2.5); this.you.perf.feel(choose(['happy', 'embarrassed', 'delighted'] as Emotion[]), 0.9, 2) } B.warm('early', 'plunk', 0.01); yield 0.8 } finally { S.free(plunk, iris); this.P.unlook() }
  }

  // ---------------------------------------------------------------- his ideas
  /** he's off, and you're invited. Afterwards, came says whether you did */
  private *lead(to: THREE.Vector3, o: { near?: number; pace?: number; call?: string[] } = {}): Script {
    let off = 0, t0 = this.E.now; const y = this.you, near = o.near ?? 0.45, call = bag(o.call ?? ['Come ON!', 'This way!', 'It\u2019s not far! I ran it once!', 'Are you coming? You\u2019re coming.', 'I\u2019ll go slow! This IS slow!', 'Nearly! I can nearly see it!']); this.came = false; this.co.mood = 'ahead'; yield this.E.go(to, { pace: o.pace ?? 2.7, near, tail: true, with: () => y.pos, call: () => this.shout(call()), until: () => { const n = this.E.now, dt = n - t0; t0 = n; off = this.co.gap > 9 || y.seated ? off + dt : Math.max(0, off - dt); return off > 5 || this.over || !!this.plan } }); this.came = flat(this.E.pos, to) < near + 0.7 && this.co.gap < 9; if (!this.came && !this.plan && !this.over) this.chat([[choose(['\u2026Or not. Or we could do YOUR thing.', 'Next time. It\u2019ll still be there. Probably.', '\u2026Fine. I didn\u2019t even want to. I did.']), 'disappointed']])
  }
  private things(): Idea[] {
    const { T, L } = this, I = (id: string, want: () => number, rest: number, run: () => Script): Idea => ({ id, want, rest, run }), d = (n: string) => flat(T.at(n), this.you.pos), near = (n: string, r = 34) => clamp(1.4 - d(n) / r, 0, 1)
    return [
      I('race', () => 1.6, 130, () => this.race(this.far_())), I('floor', () => 1.1, 220, () => this.lava()), I('swing', () => (L.cast.dough[1].state === 'gone' ? 1.6 * near('swing', 40) : 0), 240, () => this.swing()), I('shoe', () => 1.3 * near('hoop', 40), 260, () => this.shoe()), I('deck', () => 1.9 * near('deckbench', 40), 240, () => this.deck()),
      I('stool', () => 2 * near('shop', 34), 260, () => this.stool()), I('machine', () => 1.4 * Math.max(near('vend1', 26), near('vend2', 22)), 260, () => this.machine()), I('yours', () => (this.t > 60 ? 2.0 * near('auto_front6', 40) : 0), 300, () => this.yours()), I('sit', () => (this.t > 90 ? 1.0 * near('bench2', 24) : 0), 240, () => this.sit('bench2', ['My legs have stopped.', 'Sit down a sec. The bench is lonely.'])), I('couch', () => (this.t > 90 && L.cast.dough[2].state === 'gone' ? 1.6 * near('couch', 30) : 0), 260, () => this.sit('couch', ['Moon Harbour\u2019s on! It\u2019s ALWAYS on!'])), I('hide', () => (this.t > 60 ? 1.2 : 0), 260, () => this.shy()),
    ]
  }
  private idea(only?: (i: Idea) => boolean): Idea | null { const L = this.ideas.filter(i => (only?.(i) ?? true) && this.clock - (this.last_.get(i.id) ?? -1e4) > i.rest).map(i => ({ i, w: i.want() })).filter(x => x.w > 0.05), n = L.reduce((s, x) => s + x.w, 0); let r = rnd(n); for (const x of L) if ((r -= x.w) < 0) { this.last_.set(x.i.id, this.clock); return x.i } return null }

  /** somewhere worth running to: not too near, not the other end of the station */
  private ends: [string, string, number][] = [['swing', 'the swing', 3], ['busstop', 'the shuttle stop', 3.4], ['vend1', 'the drinks machine', 2.4], ['door8', 'number eight', 3.2], ['auto_hatch0', '', 0], ['couch', 'the couch', 3], ['deckbench', 'the lookout', 3.2]]
  private far_() { let k = 0, b = 1e9; this.ends.forEach(([a, n], i) => { if (!n) return; const d = flat(this.T.at(a), this.you.pos) + rnd(8); if (d > 13 && d < b) { b = d; k = i } }); return k }
  *race(k: number): Script {
    const { S, B, E, P } = this, T = this.T, y = this.you, [a, name, r] = this.ends[k], to = T.at(a), goal = S.nav.free(to) ? to : [1.2, 1.8, -1.2].map(f => to.clone().addScaledVector(T.facing(a), f)).find(q => S.nav.free(q)) ?? to.clone(), d0 = flat(y.pos, to); this.phase = 'busy'; P.feel('mischievous', 1.1); let rode = false
    try {
      yield E.turn(y.pos); yield this.say(`Race you to ${name}!`, 'excited', 'point', 1.2); for (const s of ['Three!', 'One!']) yield this.say(s, 'excited') ; P.feel('excited', 1.3); let won: 'me' | 'you' | null = null, trip = Math.random() < 0.6 ? rnd(4, 8) : 1e9; const s = E.stroll(goal, { near: 1.2, pace: 4.75 }); let t = 0, fall = 0
      yield dt => { t += dt; trip -= dt; if (trip < 0) { trip = 1e9; fall = 0.9; P.do('flail', { size: 1, pri: 6 }); S.sound('uhoh', E.pos); S.tell({ what: 'trip', at: () => E.head(), tone: 'funny', size: 0.6, reach: 10, by: [E] }) } if (fall > 0) { fall -= dt; E.a.posture.lean = 22; if (fall <= 0) P.stop() } const d = flat(y.pos, to); if (d < d0 * 0.62) rode = true; if (d < r + 0.6) won ??= 'you'; if (s(dt)) won ??= 'me'; return !!won || t > 30 }
      if (won === 'you') { this.D.did('raced early'); B.note('beat early'); this.D.did('beat early'); this.keep('beat'); const u = E.stroll(goal, { near: 1.6, pace: 4 }); let w = 0; yield dt => { w += dt; return u(dt) || w > 9 }; yield E.turn(y.pos); P.do('pant'); yield 1.3; yield this.say(choose(['\u2026You had. A head start. Of legs.', '\u2026I was racing. The other way. I won that.', '\u2026Best of nine hundred.']), 'exhausted') }
      else if (won && rode) { this.D.did('raced early'); yield E.turn(y.pos); P.feel('proud', 1.3); P.do('tada'); const n = 3 + B.note('early won'); this.keep('won'); S.sound('hooray', E.pos); yield this.say(choose(['EARLY! I was EARLY! Write it DOWN!', 'I\u2019ve never been first! What do people DO here?']), 'delighted', undefined, 1.4); P.do('bounce'); yield 0.8; if (B.times('told q-tin')) yield this.say(n === 4 ? 'That\u2019s FOUR. That\u2019s going in the tin.' : `That\u2019s ${n}. I\u2019ll need a bigger tin.`, 'affection') }
      else if (won) { yield E.turn(y.pos); yield () => this.co.gap < 4 || this.co.gap > 26; if (this.co.gap < 5) { yield this.say('You didn\u2019t even RUN.', 'disappointed', 'palms'); yield this.say('\u2026I still won, though. I\u2019m having it.', 'smug', 'nails') } }
    } finally { this.phase = 'with' } this.tired += 25
  }
  /** the floor, for the next little while, is space */
  private *lava(): Script {
    const P = this.P; yield this.say('The floor is space. Only the LINES are safe.', 'excited', 'point'); this.floor = 19; this.hops = 0; this.walkT = 0; let dead = false, joined = false; P.feel('excited', 1.1); let rock = false, t = 0; const y = this.you, off = () => this.floor <= 0 || !!this.plan || this.over || this.L.home.in, me = this, run = this.S.walkOff((function* (): Script { while (!off()) { if (me.co.stood < 0.9 || me.co.gap > 4 || y.seated) yield me.co.along(() => off() || (me.co.stood > 0.8 && me.co.gap < 4 && !y.seated), () => me.sitting()); else yield me.hop() } })()); yield dt => { run(dt); t += dt; if (!rock && !dead && !joined && t > 7 && this.walkT < 0.8 && !this.mouth.busy) { rock = true; this.chat([['You\u2019re being an asteroid. That\u2019s allowed.', 'happy']]) } if (!joined && this.hops > 2) { joined = true; this.chat([['YES! You\u2019re DOING it!', 'delighted', 'pump']]); this.D.did('floor is space') } if (!dead && !joined && this.walkT > 4.5) { dead = true; this.chat([['You\u2019re dead. You\u2019re SO dead.', 'shocked', 'point'], ['You\u2019ve been dead since the lamp post.', 'concern']]) } return off() }; this.floor = 0
    if (!this.plan && !this.over) yield this.say(joined ? choose(['OK. It\u2019s floor again. Well DONE, us.', 'And\u2026 floor! Nobody died! Except Mr. Dreel.']) : choose(['OK, it\u2019s floor again. You\u2019re alive. You\u2019re welcome.', 'I\u2019m tired of space.']), 'relief')
  }
  /** from one safe bit to the next */
  private *hop(): Script { const { E, P } = this, y = this.you.pos, N = E.H.nav; for (let i = 0; i < 12; i++) { const a = rnd(6.283), q = V(y.x + Math.sin(a) * rnd(1.4, 3.1), E.pos.y, y.z + Math.cos(a) * rnd(1.4, 3.1)), d = flat(q, E.pos); if (d < 1.5 || d > 4.5 || !N.free(q) || !N.clear(E.pos, q, 0)) continue; let t = 0; const go = E.stroll(q, { pace: 2.6, near: 0.2 }); yield dt => { t += dt; return go(dt) || t > 3 }; break } this.wob = 1; if (Math.random() < 0.4) P.feel(choose(['nervous', 'concentrating', 'panicked']), 1.1, 1.2); yield rnd(0.5, 1.3) }
  /** arms out, one foot on a line */ private wob = 0; private wobK = 0
  /** higher. HIGHER. Not that high */
  private *swing(): Script {
    const { T, E, P, S } = this, at = T.at('swing').setY(0.13), f = T.facing('swing'), seat = T.nodes.get('swingseat')!; yield this.say(choose(['Swing. SWING. Swing swing swing.', 'I haven\u2019t been on the swing TODAY.']), 'excited', 'bounce'); yield this.lead(at.clone().addScaledVector(f, 1.3), { pace: 3.2 }); if (!this.came) return; yield E.direct(at.clone().addScaledVector(f, 0.4), 1.4, 0.15); yield E.turn(T.yaw('swing')); this.phase = 'busy'; this.pushes = 0; this.wantsPush = true; const h = 0.52, k0 = { k: 0 }; E.solid.off = true
    E.mount = r => { const a = r.a; k0.k = Math.min(1, k0.k + 0.05); seat.updateWorldMatrix(true, false); r.pos.copy(seat.localToWorld(V(0, -2.05 - h - E.pad, 0.02))); r.yaw = T.yaw('swing'); a.sit = 1; a.seat = { h: h + E.pad, z: 0.02, knee: 0.05, spread: 0.07, feet: 0.14, swing: 0 }; a.posture.lean = -T.swing.a * 18; for (const [s, q] of [['L', 1], ['R', -1]] as const) a.reach[s] = { p: V(q * 0.25, 0.10, 0.06), w: k0.k, pole: V(q, -0.8, -0.2) }; return T.swing.a }
    try {
      this.chat([['Push me!', 'excited'], ['PUSH me!', 'excited']]); let n = 0, idle = 0, done = 0, duck = 0; const L: [string, Emotion][] = [['HIGHER!', 'delighted'], ['HIGHER! \u2026Not THAT high!', 'shocked'], ['I can see my HOUSE! I can see my MUM! She can see ME!', 'panicked'], ['LOWER! GROUND! GROUND, PLEASE!', 'panicked']]
      yield dt => { idle += dt; if (Math.abs(T.swing.a) > 0.95) T.swing.v *= Math.exp(-3 * dt); if ((duck -= dt) < 0 && Math.abs(T.swing.a) > 0.45 && flat(E.pos, this.you.pos) < 0.95 && this.g.mode === 'play' && this.you.perf.b.act.idle) { duck = 3; this.you.perf.do('cower', { pri: 4, tempo: 1.5 }); this.you.perf.feel('panicked', 1.2, 1) } if (this.pushes > n) { n++; idle = 0; if (n < 5) S.line(E, L[Math.min(n, 4) - 1][0], L[Math.min(n, 4) - 1][1], 1.3); if (n === 1) this.D.did('early swing'); if (n >= 4) done = done || 2.6 } else if (!n && idle > 9 && idle < 9 + dt * 1.5) { this.chat([['It\u2019s fine. I\u2019m doing it with my NECK.', 'concentrating']]) } if (!n && idle > 9 && Math.sign(T.swing.v) === Math.sign(T.swing.a) && Math.abs(T.swing.a) < 0.3) T.swing.v += Math.sign(T.swing.v || 1) * dt * 0.9; if (done > 0) done -= dt; return (n >= 4 && done <= 0) || idle > (n ? 11 : 22) || this.co.gap > 16 || this.L.home.in }
      // --- off, on the way up, because that's how it's done
      let w = 0; yield dt => { w += dt; return (T.swing.v < -0.6 && Math.abs(T.swing.a) < 0.25) || w > 4 }; E.mount = null; E.a.sit = 0; E.a.reach = {}; const a = E.pos.clone(); a.y = Math.max(a.y, 0.13); let to = at.clone().addScaledVector(f, 1.9); if (!S.nav.free(to)) to = at.clone().addScaledVector(f, 1.3); let k = 0; S.sound('fwip', E.pos); P.do('flail', { pri: 6 }); yield dt => { k = Math.min(1, k + dt / 0.62); E.pos.lerpVectors(a, to, k); E.pos.y += Math.sin(k * Math.PI) * 0.9; return k >= 1 }; P.stop(); E.pos.y = this.T.col.floor(to.clone().setY(0.4), 0.4); S.sound('land', E.pos); this.g.fx.dust(E.pos.clone(), 6, 0.08); E.a.land(4); P.do('tada'); S.tell({ what: 'trip', at: () => E.head(), tone: 'funny', size: 0.5, reach: 10, by: [E] }); yield this.say(n ? choose(['TEN. That was a TEN.', '\u2026My tummy\u2019s still up there.']) : 'I did that ALL by myself.', 'proud')
    } finally { E.mount = null; E.a.sit = 0; E.solid.off = false; this.wantsPush = false; this.phase = 'with' } this.tired += 40
  }
  /** can you push him? */ get pushable() { return this.wantsPush }
  /** he got one in there once */
  private *shoe(): Script {
    const { T, E, P, S } = this, h = T.at('hoop'), d = this.E.pos.clone().sub(h).setY(0).normalize(), spot = [2.8, 3.2, 2.2].flatMap(r => [0, 0.5, -0.5, 1, -1, 1.7, -1.7].map(a => h.clone().addScaledVector(d.clone().applyAxisAngle(V(0, 1, 0), a), r).setY(0.13))).find(q => S.nav.free(q)); if (!spot) return; yield this.say('I can get it in from HERE. Not here. Over there.', 'proud', 'point'); yield this.lead(spot, { pace: 3 }); if (!this.came) return; yield E.turn(h); this.phase = 'busy'; const o = S.prop('spare'); o.visible = false; this.L.g.add(o)
    try {
      yield this.say('Watch.', 'concentrating'); E.shoe(false, S.prop('spare')); S.sound('fwip', E.pos); yield 0.5; P.do('crouchwind'); yield 0.55; E.shoe(false); o.visible = true; const a = E.a.bonePos('handR'), stuck = Math.random() < 0.45, to = h.clone().add(stuck ? V(0, 0.22, 0) : V(0, 0.5, 0)); let k = 0; S.sound('zip', E.pos); yield dt => { k = Math.min(1, k + dt / 0.75); o.position.lerpVectors(a, to, k); o.position.y += Math.sin(k * Math.PI) * 1.2; o.rotation.x += dt * 13; return k >= 1 }
      const fall = function* (): Script { let v = 0; const g0 = T.col.ground(o.position.x, o.position.z) + 0.06; yield dt => { v += 13 * dt; o.position.y -= v * dt; o.rotation.x += dt * 5; if (o.position.y < g0) { o.position.y = g0; v *= -0.45; S.sound('box', o.position); if (Math.abs(v) < 0.9) return true } return false } }
      if (stuck) { S.sound('tick', h); o.rotation.set(0.3, 0.5, 0); P.feel('proud', 1.2); yield this.say('IN! It\u2019s IN!', 'delighted', 'tada'); yield 1.2; yield this.say('\u2026It\u2019s staying in.', 'realisation'); yield 0.8; yield this.say('That\u2019s my shoe.', 'concern'); yield 1.6; yield fall() } else { S.sound('box', h); const p0 = o.position.clone(), q = p0.clone().addScaledVector(d, -1.6); let j = 0; yield dt => { j = Math.min(1, j + dt / 0.4); o.position.lerpVectors(p0, q, j); o.rotation.x += dt * 9; return j >= 1 }; yield fall(); yield this.say(choose(['It\u2019s the wind.', 'That\u2019s where I was AIMING.', 'It\u2019s a left shoe. They pull to the left.']), 'innocent', 'shrug') }
      // --- one foot, all the way there
      P.do('shoehop', { pri: 5 }); let puff = 0; const go = E.stroll(o.position.clone().setY(E.pos.y), { near: 0.6, pace: 1.6 }); let t = 0; yield dt => { t += dt; if ((puff -= dt) < 0) { puff = 0.46; S.sound('land', E.pos) } return go(dt) || t > 7 }; P.stop(); o.visible = false; yield this.stoop(0.7); E.shoe(true); S.sound('boing', E.pos); this.D.did('early shoe'); yield this.say('Good arm, though. Bad FOOT.', 'happy')
    } finally { o.removeFromParent(); E.shoe(true); P.stop(); this.crouchTo = 0; this.phase = 'with' } this.tired += 25
  }
  /** come and sit down. It's the good bench */
  private *deck(): Script { yield this.say(choose(['Do you want to see something? It\u2019s not anything. It\u2019s just BIG.', 'Come and look at it with me. The outside.']), 'happy', 'beckon'); yield this.sit('deck', ['It\u2019s the good bench. It\u2019s got the best NOTHING.', 'Budge up. I haven\u2019t sat down yet. Budge up anyway.']) }
  private *sit(id: string, say: string[]): Script { const H = this.E.H, s = [...H.seats.values()].find(s => s.id.startsWith(id) && !s.by); if (!s) return; yield this.lead(s.front, { pace: 2.3 }); if (!this.came) return; yield this.E.sit(s.id, () => this.waitSat(say)); }
  /** patting the place next to him */
  private *waitSat(say: string[]): Script { let t = 0, pat = 4; this.chat([[choose(say), 'happy']]); yield dt => { t += dt; if ((pat -= dt) < 0) { pat = 7; this.P.look(this.S.yourHead, 2); if (this.E.a.act.idle) this.P.do('beckon', { size: 0.7 }) } return this.you.seated || t > 17 || this.co.gap > 11 || !!this.plan }; if (this.you.seated && this.co.gap < 3) yield this.sitting(); else if (t > 17) yield this.say('That\u2019s long enough. That\u2019s the longest I\u2019ve ever sat.', 'proud') }
  /** next to each other, not doing anything */
  *sitting(): Script {
    const y = this.you, P = this.P; this.co.mood = 'sitting'; let q = rnd(3.5, 6), lines = 0; P.feel('relaxed', 0.9); const K = this.known(); this.D.did(K.deck ? 'sat with early' : 'sat'); yield 0.8
    while (y.seated && !this.over && !this.plan) {
      yield dt => { q -= dt; return q < 0 || !y.seated || !!this.plan || this.over }; if (!y.seated || this.plan || this.over) break; if (!this.gapInIt) { q = 1; continue }
      if (!this.heavy && this.ready() && lines > 0) { this.heavy = true; this.P.look(this.S.yourHead, 2); yield this.say('Ham?', 'nervous'); yield 1.6; yield this.say('\u2026Nothing.', 'embarrassed', 'lookaway'); q = 14; continue }
      if (!lines && this.L.kin && Math.random() < 0.25) P.do('swingfeet'); const t = this.topic(true); if (t) yield this.speak(t.bits); lines++; q = rnd(8, 15); if (lines === 2) this.B.warm('ham', 'early', 0.03)
    } P.settle(); yield 0.3
  }
  /** he's known you for a bit today, it's quiet, and he hasn't said it yet */
  private ready() { const K = this.known(); return !K.did('early told') && K.outings >= 1 && this.t > 70 && (K.deck || (K.home && this.you.pos.y > 2.6)) }
  /** the thing */
  private async worry() {
    const { g, E, P, D, B } = this, say = (s: string, m: Emotion) => g.say(E, s, m), y = this.you, R = g.rig, deck = this.known().deck; const k = await g.ask(E, 'Can I say a thing? It\u2019s not a toast thing.', ['Go on.', '(Wait.)'], 'nervous'); if (k === 1) await say('\u2026You\u2019re doing it now. That\u2019s what the thing IS.', 'affection')
    await say('Everybody says \u201csee you there\u201d. And then they go. Because I\u2019m late.', 'sad'); await say('And when I get there it\u2019s just the place.', 'sad'); P.do('rubneck'); await say('You wait, though. You always wait.', 'affection'); const a = await g.ask(E, 'What if one day you don\u2019t?', ['I like waiting.', 'You always turn up.', 'Then I\u2019d come and get you.'], 'nervous'); this.heavy = false
    if (a === 0) { await say('\u2026You LIKE it?', 'amazement'); await say('I\u2019m going to be late SO much.', 'delighted') } else if (a === 1) { await say('\u2026I do, don\u2019t I.', 'realisation'); await say('I\u2019ve never NOT.', 'proud') } else { await say('You know where I live?', 'curious'); await say('\u2026Yeah. You know where I live.', 'affection') }
    g.ui.endTalk(); P.feel('affection', 1.2, 8); y.perf.feel('affection', 1, 6); this.leanS = Math.sign((y.pos.x - E.pos.x) * Math.cos(E.yaw) - (y.pos.z - E.pos.z) * Math.sin(E.yaw)); this.leanTo = 1; if (deck) { const m = y.pos.clone().lerp(E.pos, 0.5), f = forward(E.yaw); R.frame(m.clone().addScaledVector(f, -3.4).add(V(0, 1.75, 0)), m.clone().addScaledVector(f, 5).add(V(0, 1.55, 0)), { fov: 40, secs: 0, wide: 1.1 }) } await g.wait(4.2); this.leanTo = 0; D.did('early told'); B.warm('ham', 'early', 0.1); this.keep('told'); await say('OK.', 'happy'); await say('\u2026Race you to literally anywhere.', 'mischievous'); this.tired = Math.max(this.tired, this.t + 80)
  } private arms = false; private leanK = 0; private leanTo = 0; private leanS = 1

  /** a stool that goes round. He's banned from it */
  private *stool(): Script {
    const { T, E } = this, H = E.H, ids = [1, 2, 0, 3].map(i => 'stool' + i); yield this.say(choose(['I\u2019m hungry. Are you hungry? My tummy\u2019s doing the whale.', 'Shall we go and LOOK at a pizza?']), 'excited', 'bellyrub'); yield this.lead(T.at('shopdoor').addScaledVector(T.facing('shopdoor'), 1.6)); if (!this.came) return; const s = ids.map(i => H.seats.get(i)!).find(s => !s.by && flat(s.p, this.you.pos) > 0.7)!, y0 = s.yaw; yield E.stroll(s.front, { pace: 1.8, near: 0.15 }); this.phase = 'busy'
    try { yield E.sit(s.id, () => this.spin(s, y0)) } finally { s.yaw = y0; this.phase = 'with' } this.tired += 40;
  }
  private *spin(s: Seat, y0: number): Script {
    const { E, P, S } = this, y = this.you, nino = this.L.cast.nino, first = !this.B.times('early spun'); this.B.note('early spun'); yield 0.5; P.feel('mischievous', 1.1); P.look(S.yourHead, 2); yield this.say('Shh.', 'mischievous'); let v = 0, t = 0; const turn = (dt: number, to: number) => { v = damp(v, to, 2.2, dt); s.yaw += v * dt; E.a.posture.side = v * 1.2 }; S.line(E, 'Wheeeeeeee', 'delighted', 1.3); yield dt => { t += dt; turn(dt, 11); return t > 2.4 }
    if (!nino.talking && !nino.hold) { S.take(nino); try { nino.perf!.look(S.head(E), 4); S.line(nino, first ? 'NOT the SPINNING one!' : 'What did I SAY about the spinning one?', 'angry', 1.2); let u = 0; yield dt => { u += dt; turn(dt, 0); return u > 1.6 }; yield this.say(first ? 'They ALL spin, Nino!' : 'You said \u201cnot again\u201d! It\u2019s not again! It\u2019s STILL!', 'innocent'); yield S.say(nino, '\u2026So does my head.', 'exhausted') } finally { S.free(nino) } }
    // --- home again: face the counter, by the shortest way
    { const k = Math.round((s.yaw - y0) / (Math.PI * 2)); const to = y0 + k * Math.PI * 2; yield dt => { s.yaw = damp(s.yaw, to, 5, dt); return Math.abs(s.yaw - to) < 0.03 }; s.yaw = y0 } P.feel('exhausted', 0.9, 2); let w = 0; yield dt => { w += dt; return y.seated || w > 12 || this.co.gap > 9 || !!this.plan }
    if (y.seated && this.co.gap < 3.5) { this.D.did('early stools'); if (!nino.talking && !nino.hold) { S.take(nino); try { nino.perf!.look(S.head(E), 3); yield S.say(nino, 'Two of you. And no money. I know those faces.', 'suspicious'); yield this.say('Put it on my mum\u2019s bill.', 'proud', 'point'); yield S.say(nino, 'Your mother has never been in here.', 'disbelief'); yield this.say('That\u2019s why it\u2019s such a GOOD bill.', 'delighted'); yield S.say(nino, '\u2026One slice. Two halves. OUT.', 'affection') } finally { S.free(nino) } S.sound('clap', E.pos); const b = () => this.g.bits.get('slice')!.clone(); y.take(b(), 'eat'); E.give(b(), this.munch(), 'handR', V(0, -0.05, 0.06), 0.5); let e = 0; yield dt => { e += dt; return e > 9 || !y.seated }; E.put_down(); if (y.hold) y.drop(); S.sound('crunch', E.pos) } yield this.sitting() }
  }
  /** up to wherever his mouth is, which varies */
  munch(): Pose { let T = 0; return (r: Resident, c) => { T += c.dt; const w = (T * 0.30) % 1, up = r.a.talking > 0 ? 0 : smooth(0.55, 0.66, w) * smooth(0.90, 0.82, w), h = r.a.bones.chest.worldToLocal(r.a.bones.head.localToWorld(V(-0.03, 0.02, 0.24))); r.a.reach.R = { p: V(-0.15, -0.10, 0.24).lerp(h, up), w: r.grip, pole: V(-1, -0.7, -0.1) }; r.a.face.mouthful = up > 0.7 ? 'ah' : w > 0.88 || w < 0.4 ? (Math.sin(T * 14) > 0 ? 'mm' : 'flat') : null } }
  /** it owes him */
  private *machine(): Script {
    const { T, E, P, S } = this, y = this.you, v = flat(T.at('vend1'), y.pos) < flat(T.at('vend2'), y.pos) ? 'vend1' : 'vend2', at = T.at(v), spot = [0.95, 1.2, 1.5].map(f => at.clone().addScaledVector(T.facing(v), f)).find(q => S.nav.free(q)); if (!spot) return; yield this.say('That machine owes me a drink from last spring.', 'suspicious', 'point'); yield this.lead(spot, { near: 0.2 }); if (!this.came) return; this.phase = 'busy'; try {
      yield E.turn(at); P.feel('irritated', 1); yield this.say(choose(['You KNOW what you did.', 'We can do this the easy way. I don\u2019t know the easy way.']), 'angry'); P.do('stomp'); yield 0.35; S.sound('thud', at); E.a.squash.v -= 3; S.tell({ what: 'kick', at: at.clone(), tone: 'loud', size: 0.4, reach: 9, heard: true, by: [E] }); yield 0.7
      if (Math.random() < 0.55) { this.T.vendT[v === 'vend1' ? 0 : 1] = 1.6; this.g.sound.clunk(at); yield 0.9; this.g.sound.clunk(at); P.feel('amazement', 1.2); yield this.say('TWO! It gave me TWO!', 'delighted', 'pump'); const can = () => { const c = this.g.bits.get('can')!.clone(); c.scale.setScalar(1.15); return c }; E.give(can(), this.munch(), 'handR', V(0, -0.06, 0.05)); yield this.say('It\u2019s SORRY. It\u2019s been carrying that around all YEAR.', 'affection'); if (this.co.gap < 3.2 && !y.hold && !y.lugged && !y.seated && this.g.mode === 'play') { P.do('offer'); yield 0.4; S.sound('fwip', E.pos); y.take(can(), 'drink'); y.perf.feel('happy', 1, 2); let t = 0; yield dt => { t += dt; return t > 5 }; if (y.hold) y.drop() } else yield 4; E.put_down(); yield this.say('\u2026It\u2019s plain. I LOVE plain.', 'delighted') }
      else { P.do('shoehop', { pri: 5 }); P.feel('shocked', 1.1); yield this.say('OW. It\u2019s got a hard SHIN.', 'shocked'); yield 1; P.stop(); yield this.say('This isn\u2019t over.', 'suspicious', 'point') }
    } finally { P.stop(); E.put_down(); this.phase = 'with' }
  }
  /** yours is better. It's got people in it */
  private *yours(): Script { const T = this.T; yield this.say(choose(['Can we go to yours? Ours is ticking.', 'Is your mum doing food? I\u2019m not asking. I\u2019m ASKING.', 'Have you still got Bumper Moon? Of course you have. Can we?']), 'innocent', 'bounce'); yield this.lead(T.at('auto_front6').addScaledVector(T.facing('auto_front6'), 1.7).addScaledVector(V(0, 0, 1), 0.75), { near: 0.4 }); if (!this.came) return; yield this.E.turn(this.you.pos); let t = 0, d = 6; yield dt => { t += dt; if ((d -= dt) < 0) { d = 8; this.shout(choose(['Your house. You do the door.', 'It only opens for people who LIVE there.']), 'happy') } return this.L.home.in || t > 16 || this.co.gap > 9 || !!this.plan } }
  /** ring the bell, and then: legs */
  private *leg(door: THREE.Vector3): Script {
    const { E, P, S } = this, y = this.you, away = E.pos.clone().sub(door).setY(0).normalize(), to = [13, 11, 9, 7].flatMap(r => [0, 0.6, -0.6, 1.1, -1.1].map(a => door.clone().addScaledVector(away.clone().applyAxisAngle(V(0, 1, 0), a), r).setY(0.13))).find(q => S.nav.free(q) && S.nav.path(E.pos, q)); if (!to) return; this.phase = 'busy'; try { P.feel('panicked', 1.3); S.line(E, 'RUN!', 'panicked', 1.5); yield 0.15; const d0 = flat(y.pos, door); yield E.stroll(to, { pace: 4.9, near: 0.5 }); this.crouchTo = 1; P.feel('stifling', 1.2); P.do('stifle'); let t = 0; yield dt => { t += dt; return this.co.gap < 3.2 || t > 7 }; yield E.turn(y.pos); this.crouchTo = 0; const ran = flat(y.pos, door) > d0 + 4
      if (ran && this.co.gap < 5) { this.D.did('rang and ran'); y.perf.feel('delighted', 1.1, 2.5); yield this.say(choose(['Did they SEE? Did they see our FACES?', 'I think I left my LUNGS there.']), 'delighted'); yield this.say(choose(['\u2026They know our faces. We live HERE.', '\u2026I waved. Why did I WAVE?']), 'realisation', 'facepalm') } else { yield this.co.catchUp(); yield this.say('You have to RUN. That\u2019s the whole GAME.', 'irritated', 'exasperated') } } finally { this.crouchTo = 0; this.phase = 'with' }
  }

  // ---------------------------------------------------------------- hide and seek
  /** he'd like to. You'd have to count */
  private *shy(): Script { yield this.E.turn(this.you.pos); yield this.say('I bet you couldn\u2019t find me.', 'mischievous'); yield this.say('If I hid. I\u2019m really THIN.', 'proud', 'thisbig'); this.asked = this.clock } private asked = -1e4
  /** somewhere with something in the way, and not too far to walk */
  private nook() {
    const { S } = this, y = this.you.pos, col = this.T.col, eye = (p: THREE.Vector3) => p.clone().setY(p.y + 0.95), L: { p: THREE.Vector3; w: number }[] = []; for (const s of col.solids) { if (s.off || s.y1 < 1.35 || s.y0 > 0.5 || s.r > 3.4 || s.r < 0.28) continue; const d = Math.hypot(s.x - y.x, s.z - y.z); if (d < 8 || d > 24) continue; const a = Math.atan2(s.x - y.x, s.z - y.z), p = V(s.x + Math.sin(a) * (s.r + 0.42), 0.13, s.z + Math.cos(a) * (s.r + 0.42)); if (!S.nav.free(p) || this.L.home && this.L.kin.within(p) || col.sweep(eye(y), eye(p), 0.05) > 0.93) continue; let seen = 0; for (let i = 0; i < 10; i++) { const u = i / 10 * 6.283; if (col.sweep(V(p.x + Math.sin(u) * 6, 1.1, p.z + Math.cos(u) * 6), eye(p), 0.05) > 0.95) seen++ } L.push({ p, w: rnd(0.6, 1) * (seen < 2 ? 0.5 : 1.3 - seen * 0.09) * (1.35 - d / 28) }) }
    L.sort((a, b) => b.w - a.w); return L.find(q => !!S.nav.path(y, q.p))?.p ?? null
  }
  private async count() {
    const { g, E } = this; await g.say(E, choose(['YES. You count. Out LOUD. In your HEAD.', 'To TEN. A slow ten. A ten with a rest in it.']), 'excited'); g.ui.endTalk(); this.you.perf.do('hide'); await g.wait(0.6); await g.ui.dark(true); const p = this.nook(); if (p) { this.E.day.cancel(); this.mouth.cancel(); E.put(p.x, this.T.col.floor(V(p.x, 0.5, p.z), 0.5), p.z, Math.atan2(this.you.pos.x - p.x, this.you.pos.z - p.z)) } this.you.perf.stop(); await g.ui.note('One. Two. Five. Nine. Ten.'); await g.ui.dark(false); if (!p) { await g.say(E, '\u2026There\u2019s nowhere. It\u2019s all just LOOKING at me.', 'nervous'); return } this.D.did('hide and seek'); void E.day.run('day', this.hide())
  }
  private *hide(): Script {
    const { E, P, S } = this, y = this.you, col = this.T.col; this.phase = 'busy'; this.hiding = true; let t = 0, hint = rnd(9, 13), peep = rnd(5, 8), see = 0, found = false; const h = bag(['*hee hee*', '*shhhh*', 'I\u2019m NOT here!', '*\u2026hic*', 'This is a bush talking!']); this.crouchTo = 1; this.crouchK = 1; P.free = false; P.feel('stifling', 1); E.solid.off = true; E.stop()
    try { yield dt => { t += dt; hint -= dt; peep -= dt; if (peep < 0) { peep = rnd(5, 9); this.crouchTo = this.crouchTo ? 0.25 : 1; if (this.crouchTo < 1) { peep = 1.3; P.look(S.yourHead, 1.2) } } const d = this.co.gap; if (hint < 0) { hint = rnd(8, 13) * (t > 45 ? 0.6 : 1); if (d < 24) { this.g.ui.bark(E, () => E.head().add(V(0, 0.4, 0)), h(), 1.8); this.g.sound.blip(E.card.voice, E.card.wave, E.pos) } } const a = Math.abs(wrap(Math.atan2(E.pos.x - y.pos.x, E.pos.z - y.pos.z) - y.yaw)); see = d < 6 && a < 0.8 && col.sweep(S.yourHead(), E.head(), 0.03) > 0.95 ? see + dt : 0; found = d < 1.9 || see > 0.45; return found || t > 110 || d > 46 || this.L.home.in } } finally { this.crouchTo = 0; P.free = true; this.hiding = false; E.solid.off = false; this.phase = 'with'; P.unlook(); P.settle() }
    if (found) { P.do('startle'); P.feel('shocked', 1.2, 1); S.sound('gasp', E.pos); y.perf.feel('delighted', 1.2, 2.4); if (y.perf.b.act.idle) y.perf.do('point'); this.B.note('found early'); this.D.did('found early'); this.keep('hid'); yield 0.5; yield this.say(choose(['HOW?', 'That\u2019s not FAIR. I was being a WALL.', 'I wasn\u2019t READY. I was only hidden.']), 'shocked', 'palms'); yield this.say(choose(['\u2026Was it the neck? It was the neck.', '\u2026I waved, didn\u2019t I. I always wave.', t < 20 ? 'That was about FOUR seconds.' : 'That was AGES, though. That\u2019s a record.']), 'embarrassed', 'rubneck') } else { this.chat([['I\u2019m over HERE! I\u2019ve WON!', 'excited', 'bigwave'], ['\u2026I got lonely.', 'innocent']]) } this.tired += 45; yield this.together(false)
  }

  // ---------------------------------------------------------------- an outing, start to finish
  /** out of bed and down the stairs. Filled in by street-late */ come: () => void = () => {}
  /** he's only just got in */ get resting() { return this.clock - this.gotIn < 100 } private gotIn = -1e4
  /** the introductions */
  meetings() { const { g, E } = this, y = this.you; g.person(E, 2.0, () => this.word()); const s = this.L.spots[this.L.spots.length - 1]; s.on = () => E.a.root.visible && !E.upstairs && !this.hiding && !this.wantsPush && this.phase !== 'rush' && this.co.level && (this.phase !== 'door' || this.bell.chatty); s.shy = () => this.out && !y.seated; s.seated = () => this.out && this.co.gap < 2.2 }
  get over() { return this.t > this.tired && this.phase === 'with' && !this.heavy }
  hello(): Bit[] { const K = this.known(), h = HELLOS.find(h => h.when(K, this.last)); return h ? h.bits : choose(HI) }
  begin(say?: Bit[]) { this.phase = 'with'; this.co.begin(); this.t = 0; this.tired = rnd(330, 460); this.sayT = rnd(8, 13); this.ideaT = rnd(24, 38); this.fresh = []; this.read = this.S.inc.log.length; this.far = 0; this.cooled = false; this.heavy = false; this.B.note('early outing'); this.keep(''); if (say) this.chat(say) }
  *together(start = true): Script {
    if (start) this.phase = 'with'; try {
      while (!this.over) {
        if (this.L.home.in !== this.inside) { yield this.cross(); yield 0.1; continue }
        if (this.plan) { const p = this.plan; this.plan = null; yield p(); /* the plan was to go home */ if (this.E.away) return; this.phase = 'with'; continue }
        if (this.inside) { yield this.in.about(); yield 0.1; continue }
        yield this.co.along(() => this.over || !!this.plan || this.L.home.in !== this.inside || (this.ideaT < 0 && this.gapInIt && !this.you.seated && this.co.gap < 5), () => this.sitting())
        if (this.ideaT < 0 && !this.over && !this.plan && !this.you.seated && this.L.home.in === this.inside) { const i = this.idea(); this.ideaT = rnd(26, 44); if (i) { yield i.run(); this.ideaT = Math.max(this.ideaT, rnd(24, 40)) } }
      } yield this.leaving()
    } finally { this.floor = 0; this.crouchTo = 0; this.E.mount = null; this.E.a.sit = 0 }
  }
  /** in through your front door, or out of it */
  *cross(): Script {
    const { T, E } = this, D = T.autos.get('front6')!, f = T.facing('auto_front6'), out = D.p.clone().addScaledVector(f, 1.15), inn = D.p.clone().addScaledVector(f, -1.2), H = this.L.kin.house, want = this.L.home.in; this.co.mood = 'beside'; if (E.seat) yield E.stand()
    if (want) { yield E.stroll(out.clone().add(V(0, -0.05, 0)), { pace: 3.4, near: 0.35, until: () => !this.L.home.in || this.over }); if (!this.L.home.in || this.over) return; D.hold = 2.5; let t = 0; yield dt => { t += dt; return D.open > 0.6 || t > 2 }; E.H = H; yield E.direct(inn, 1.9, 0.2); yield this.in.arrive() }
    else { yield E.go(inn, { pace: 3, near: 0.3, until: () => this.L.home.in }); if (this.L.home.in) return; D.hold = 2.5; let t = 0; yield dt => { t += dt; return D.open > 0.6 || t > 2 }; yield E.direct(out, 2.4, 0.2); E.H = this.S.house }
  }
  /** it's her job to know what time it is. It's her other job to know where he is */
  bong(s: string) { const g = this.g; g.sound.bell(); g.ui.shout('Station', s, '#7d8fd1', 2.6 + s.length * 0.05); for (const n of this.L.npcs) if (n.perf?.free && !n.talking && n.near < 20 && n.a.root.visible && !n.away) n.perf.look(() => n.head().add(V(0, 7, 0)), 1.6, true) }
  *leaving(): Script {
    const { E, P, S } = this, y = this.you; this.phase = 'going'; this.keep(); this.mouth.cancel(); if (this.co.gap > 26) { yield this.home(); return } if (E.seat) yield E.stand()
    this.D.did('early tea'); this.bong(choose(TANNOY.tea)); P.do('startle'); P.feel('shocked', 1, 1.4); yield 2.4; if (this.inside && Math.random() < 0.7) { yield 1.5; this.L.home.voice('mum', 'EARLY, LOVE! THAT\u2019S FOR YOU!') } yield 0.6; if (this.co.gap < 12) { yield E.turn(y.pos); yield this.speak(choose(CAUGHT)); yield 0.3; yield this.speak(this.B.times('early told') && Math.random() < 0.4 ? [['You can wait if you want. \u2026You don\u2019t have to.', 'affection'], ['BYE!', 'delighted', 'bigwave']] : choose(BYES)); y.perf.feel('happy', 1, 2); if (y.perf.b.act.idle && !y.seated && !y.lugged && this.g.mode === 'play') y.perf.do('wave') } this.B.warm('ham', 'early', 0.02); yield this.home(true)
  }
  /** back in, by the door, which is the slow way */
  *home(wave = false): Script {
    const { E } = this; this.phase = 'going'; E.pace = 3.6; try { if (this.inside) { const out = this.T.at('auto_front6').addScaledVector(this.T.facing('auto_front6'), 1.15), inn = this.T.at('auto_front6').addScaledVector(this.T.facing('auto_front6'), -1.2), D = this.T.autos.get('front6')!; yield E.go(inn, { near: 0.3 }); D.hold = 2.5; let t = 0; yield dt => { t += dt; return D.open > 0.6 || t > 2 }; yield E.direct(out, 2.6, 0.2); E.H = this.S.house } yield E.goHome('front1') } finally { E.pace = 1.75 } this.phase = 'in'; E.hold = false; this.ownT = rnd(110, 200); this.gotIn = this.clock; this.in.back(); this.keep()
    if (wave && flat(this.T.at('auto_front1'), this.you.pos) < 30 && !this.L.shutIn && !this.S.quiet) { yield 2.2; yield this.seen.wave(); if (Math.random() < 0.6) this.bong(choose(TANNOY.back)) }
  }

  // ---------------------------------------------------------------- coming to call for you
  /** told first, and then told not to bother */ onVisit = () => {}
  *visit(asked = false, about = false): Script {
    const { E, P, D } = this, H = this.L.home, first = !asked && D.did('early called') === 1; if (asked) D.quietly('early called'); this.phase = 'door'; try {
      if (!asked) this.onVisit(); yield about ? 0 : asked ? rnd(2, 4) : 9; if (!H.in) { this.phase = 'in'; return } E.shoe(true); if (!about) { this.L.robots.doorstep(1, true); yield E.comeOut('front1'); this.L.robots.doorstep(1, false) } yield E.stroll(this.bell.step(), { pace: first ? 3.6 : 3.0, near: 0.2, until: () => !H.in })
      if (H.in) yield this.bell.ring(this.rings); const a = H.in ? this.bell.answer : 'out'
      if (a === 'no') { this.B.note('sent away'); P.feel('disappointed', 1, 6); yield 0.6; E.pace = 1.2; this.visitT = rnd(320, 460); this.phase = 'going'; yield E.goHome('front1'); E.pace = 1.75; this.phase = 'in'; this.gotIn = this.clock; return }
      if (a === 'out') { if (this.co.gap > 3) yield this.co.catchUp(); this.begin(choose<Bit[]>([[['You\u2019re OUT! I was getting you OUT!', 'delighted', 'pump'], ['It WORKS. The bell WORKS.', 'amazement']], [['There you are! I was just ringing your house.', 'delighted', 'wave'], ['It says you\u2019re not in.', 'innocent']]])) } else { this.begin(); this.found = true }
      yield this.together()
    } finally { this.L.robots.doorstep(1, false); if (this.phase === 'door') this.phase = 'in' }
  }
  /** you've rung him up and asked. True if he's coming */
  summon(): boolean {
    const { E } = this; if (this.out || this.phase === 'door' || this.phase === 'going' || this.phase === 'rush' || this.S.quiet || this.resting) return false; if (this.phase === 'in') { if (!E.away || this.L.robots.expecting(1) || this.S.inc.dir.running('coming')) return false; void E.day.run('day', this.L.home.in ? this.visit(true) : this.fetch()); return true } if (this.phase === 'own' && !E.away) { void E.day.run('day', this.fetch(true)); return true } return false
  }
  private *fetch(about = false): Script {
    const { E, P } = this, y = this.you; this.phase = 'rush'; try { if (!about) { yield rnd(3, 6); E.shoe(true); this.L.robots.doorstep(1, true); yield E.comeOut('front1'); this.L.robots.doorstep(1, false) } P.feel('delighted', 1.2, 4); E.pace = 3.4
      let n = 0; while (this.co.gap > 2.4 && n++ < 6 && !this.L.home.in) { const at = y.pos.clone(); yield E.stroll(at, { pace: 3.6, near: 1.7, until: () => this.co.gap < 2 || flat(at, y.pos) > 5 }) } } finally { this.L.robots.doorstep(1, false); E.pace = 1.75; if (this.phase === 'rush') this.phase = 'own' }
    if (this.L.home.in) { yield* this.visit(true, true); return } this.begin(choose<Bit[]>([[['You RANG and I CAME.', 'proud', 'tada'], ['That\u2019s how it WORKS.', 'amazement']], [['It\u2019s ME! From the NOISE!', 'delighted', 'bigwave']], [['Hello. We spoke earlier.', 'proud'], ['I\u2019m taller in person.', 'smug']]])); yield this.together()
  }
  /** he's been let in, and he hasn't found you yet */ found = false

  // ---------------------------------------------------------------- an evening of his own
  private *own(): Script {
    const { E } = this; this.phase = 'own'; this.L.robots.doorstep(1, true); E.shoe(true); try {
      yield E.comeOut('front1'); this.L.robots.doorstep(1, false); const T = this.T, D = this.L.cast.dough, L: (() => Script)[] = [() => this.friends(), () => this.alone(T.at('gnome'), ['Anything? \u2026No. OK. Same time tomorrow.'], 0.95), () => this.alone(T.at('vend1').addScaledVector(T.facing('vend1'), 1.1), ['You. ME. LATER.'], 0.3), () => this.alone(T.at('garden'), ['Morning. Morning. Morning. \u2026I\u2019m not doing ALL of you.'], 1.4), () => this.alone(T.at('busstop').add(V(-1, 0, 1.6)), ['What if it came NOW, Fenn? What if it came RIGHT now?'], 0.6)]; if (D[1].state === 'gone') L.push(() => this.alone(T.at('swing').setY(0.13).addScaledVector(T.facing('swing'), 1), ['Push. \u2026Push. This doesn\u2019t work on my own.'], 0.4))
      L.sort(() => Math.random() - 0.5); for (const f of L.slice(0, 3)) { if (f === L[0] || Math.random() < 0.85) yield f(); yield rnd(1, 3) } const go = this.L.cast.bench.iris.pos; if (Math.random() < 0.5) { yield E.stroll(go.clone().add(forward(this.L.cast.bench.iris.yaw, 2.3)).setY(E.pos.y), { near: 0.5 }); yield this.friends() } yield this.home()
    } finally { this.L.robots.doorstep(1, false) }
  }
  private *alone(at: THREE.Vector3, say: string[], near: number): Script { const E = this.E; yield E.stroll(at.clone().setY(E.pos.y), { near, pace: rnd(1.6, 2.8) }); yield E.turn(at); yield rnd(0.5, 1.5); this.P.look(at.clone().add(V(0, 0.8, 0)), 4); if (E.near < 16) yield this.say(choose(say), choose(['suspicious', 'curious', 'innocent'] as Emotion[])); yield rnd(3, 6) }
  /** you, over there, by chance */
  private *meet(): Script { const { E, P } = this, y = this.you; this.phase = 'rush'; P.look(this.S.yourHead, 4); P.do('doubletake'); yield 0.4; P.feel('delighted', 1.3); S_line(this, 'HAM!'); yield 0.3; const k = E.keep(() => ({ p: y.pos.clone().add(E.pos.clone().sub(y.pos).setY(0).normalize().multiplyScalar(1.4)).setY(E.pos.y), v: y.vel }), { max: 4.4 }); let t = 0; yield dt => { t += dt; k(dt); return this.co.gap < 1.9 || t > 7 }; if (this.co.gap > 5) { yield this.say('\u2026Not Ham.', 'embarrassed'); yield this.own(); return } this.begin(choose<Bit[]>([[['I was JUST not looking for you.', 'delighted', 'wave']], [['I came out. By MYSELF. Before you.', 'proud', 'tada'], ['That\u2019s nearly early.', 'amazement']], [['Where have you BEEN? I\u2019ve been doing things on my OWN. It\u2019s so SLOW.', 'exhausted']]])); yield this.together() }

  // ---------------------------------------------------------------- saying hello properly
  /** the pair of you on whatever you're sitting on, from in front, and home behind */
  private both(secs = 0) { const { E, S } = this, f = forward(E.yaw), m = S.yourHead().lerp(E.head(), 0.5), col = this.T.col, L = [[1.95, 0.6], [1.95, -0.6], [1.7, 1.1], [1.7, -1.1], [1.5, 0]].map(([a, b]) => m.clone().addScaledVector(f, a).add(V(Math.cos(E.yaw) * b, 0.12, -Math.sin(E.yaw) * b))).map(p => ({ p, k: col.sweep(m.clone().addScaledVector(f, 0.45), p, 0.12) })), b = L.find(q => q.k > 0.98) ?? L.sort((a, b) => b.k - a.k)[0]; m.y -= 0.24; this.g.rig.frame(b.p, m, { fov: 42, secs, wide: 1.3, sway: 0.15 }) }
  async word() {
    const { g, E, B } = this, K = this.known(), y = this.you, ask = (s: string, c: string[], m: Emotion) => g.ask(E, s, c, m), say = (s: string, m: Emotion) => g.say(E, s, m), go = (f: () => Script) => { this.plan = f }
    this.mouth.cancel(); if (this.phase === 'going') { await say('Can\u2019t stop! CLOCKS!', 'panicked'); return } if (this.phase === 'door') return this.bell.word(); if (this.hiding) return
    if (this.phase === 'own') { const k = await ask('Oh! Hi! I was busy. I\u2019ve stopped.', ['Come on, then.', 'See you later.'], 'delighted'); if (k === 0) { await say('YES. Where? It doesn\u2019t matter where.', 'excited'); E.day.cancel(); this.begin(); void E.day.run('day', this.together()) } else await say('Later! I\u2019ll be THERE. Wherever that is.', 'happy'); return }
    if (y.seated) { const near = !!E.seat && this.co.gap < 2.2; if (near) this.both(); if (this.heavy) return this.worry(); try { const k = await ask(choose(['Mm?', 'What you thinking about?', 'My foot\u2019s gone to sleep. Lucky foot.']), ['Tell me something.', 'Where shall we go?', 'Nothing.'], 'relaxed'); if (k === 0) { const t = this.topic(true) ?? this.topic(false); if (t) for (const [s, e] of t.bits) await say(s, e); else await say('I\u2019ve told you ALL of me.', 'amazement') } else if (k === 1) { g.rise(); this.ideaT = -1; await say('I\u2019ve got an idea. I\u2019ll know what it is in a second.', 'excited') } else await say('Same.', 'affection') } finally { if (near && y.seated) g.rig.release(0) } return }
    if (this.inside) return this.in.word()
    if (this.phase === 'busy') { await say(this.wantsPush ? 'Don\u2019t TALK! PUSH!' : 'Hang on. I\u2019m in the MIDDLE.', 'excited'); return }
    const seek = this.clock - this.asked < 60 || Math.random() < 0.5, k = this.far_(), A = seek ? 'Hide and seek?' : `Race you to ${this.ends[k][1]}.`, n = await ask(choose(['What are we doing? Whatever it is, I\u2019m already late for it.', 'I\u2019ve got energy and no plan. What have you got?', 'Yes? Yes. Whatever it is, yes.']), [A, 'You pick.', 'Tell me something.', 'I\u2019ve got to go in.'], 'excited')
    if (n === 0 && seek) return this.count(); if (n === 0) { await say('On three. No, on ONE. No\u2014', 'excited'); go(() => this.race(k)) } else if (n === 1) { this.tired += 50; await say(choose(['ME? OK. OK. \u2026OK.', 'I\u2019ve been waiting my whole LIFE for this.']), 'amazement'); this.ideaT = -1 } else if (n === 2) { const t = this.topic(false); if (t) for (const [s, e] of t.bits) await say(s, e); else await say('I\u2019ve run out. I didn\u2019t know you COULD.', 'amazement') }
    else { await say(B.times('early told') ? 'OK. You know where I am. I\u2019m where I always am, but later.' : 'OK! Same time tomorrow! I\u2019ll be late!', 'happy'); this.B.warm('ham', 'early', 0.01); go(() => this.goodbye()) }
  }
  private *goodbye(): Script { this.P.do('bigwave'); this.keep(''); yield this.home(true) }
  /** is he coming out? */
  async call(knock: () => Promise<void>) {
    const { g } = this, mum = { id: 'earlymum', name: 'Early\u2019s mum', colour: '#7d8fd1', voice: 205, wave: 'triangle' as const }; await knock(); let k = 0; const say = async (s: string) => { await g.ui.say(mum, s, { onChar: c => { if (/\w/.test(c) && k++ % 2 === 0) g.sound.blip(205, 'triangle', this.T.at('door1')) } }) }
    if (this.out) { await say(choose(['He\u2019s out, dear. He\u2019s with you. \u2026Is he with you?', 'It\u2019s seven minutes to something. He\u2019s with you till then.'])); g.ui.endTalk(); if (this.co.gap < 10) this.chat([['HI MUM!', 'embarrassed', 'bigwave']]); return } if (this.phase === 'own' || this.phase === 'going') { await say('You\u2019ve just missed him. Everybody just misses him. It\u2019s how he travels.'); return } if (this.phase === 'door') { await say('He\u2019s gone to call for you, dear. He\u2019ll be ringing your bell by now. He\u2019ll be ringing it a lot.'); return } if (this.resting) { await say('He\u2019s having his tea, dear. It\u2019ll be over at exactly the end.'); return } if (!this.E.away) { await say('He\u2019s on the stairs, dear. He\u2019ll be on them for a while.'); return }
    await say(this.B.times('called for early') ? choose(['It\u2019s you. You\u2019re two minutes earlier than last time. I\u2019ll get him.', 'One moment. That\u2019s forty seconds, in this house.']) : 'Good afternoon. It\u2019s exactly now. You\u2019ll be wanting Early.'); g.ui.endTalk(); this.B.note('called for early'); this.D.did('called for early'); g.ui.shout('Early\u2019s mum', 'EARLY! IT\u2019S FOR YOU! IT\u2019S THE POLITE ONE!', '#7d8fd1'); this.come()
  }

  // ---------------------------------------------------------------- every frame
  /** you've gone somewhere he isn't allowed */
  leave() { if (this.out) { this.keep('tube'); this.left = Date.now() } this.mouth.cancel(); this.phase = 'in'; this.E.mount = null; this.leanTo = 0; this.crouchTo = this.crouchK = 0; this.hiding = this.wantsPush = this.heavy = false; this.E.H = this.S.house; this.plan = null }
  /** and you're back */
  arrive() { const { E, L } = this; if (!this.left) return; this.left = 0; const b = L.booth(), q = [1.6, 2.4, 3.2].flatMap(r => [0.5, -0.5, 1, -1].map(a => b.p.clone().add(forward(b.yaw + a, r)).setY(0.13))).find(q => this.S.nav.free(q)); if (!q) return; E.put(q.x, q.y, q.z, Math.atan2(b.p.x - q.x, b.p.z - q.z)); E.away = false; E.solid.off = false; E.shoe(true); const h = this.hello(); void E.day.run('day', (function* (me: EarlyDay): Script { me.phase = 'with'; yield () => me.g.mode === 'play'; yield 0.6; me.begin(h); yield me.together() })(this)) }
  /** where were we? */
  private again() { const { E, S } = this, y = this.you, inn = this.L.home.in; E.H = inn ? this.L.kin.house : S.house; const N = E.H.nav; for (const r of [1.4, 1.9, 1.1]) for (let i = 0; i < 10; i++) { const a = y.yaw + 0.9 + i * 0.63, q = V(y.pos.x + Math.sin(a) * r, y.pos.y, y.pos.z + Math.cos(a) * r); if (!N.free(q) || !N.clear(y.pos, q, 0)) continue; E.put(q.x, this.T.col.floor(q.clone().setY(q.y + 0.2), 0.4), q.z, a + Math.PI); E.away = false; E.solid.off = false; E.shoe(true); this.begin([['\u2026Where were we?', 'curious'], ['I got here FIRST.', 'proud', 'tada']]); void E.day.run('day', this.together()); return } }
  /** squatting down for a look, or a bit nearer to somebody */
  private body(c: Ctx) { const a = this.E.a; this.crouchK = damp(this.crouchK, this.crouchTo, 7, c.dt); if (this.crouchK > 0.01) { a.posture.hip = -0.30 * this.crouchK; a.posture.chest += 22 * this.crouchK; a.posture.lean += 8 * this.crouchK; if (this.hiding) a.posture.neck += 26 * this.crouchK } this.wob = Math.max(0, this.wob - c.dt * 0.8); this.wobK = damp(this.wobK, this.floor > 0 ? 0.55 + 0.45 * Math.min(1, this.wob * 2) : 0, 6, c.dt); if (this.wobK > 0.02 && a.act.idle) { const w = Math.sin(this.clock * 7.3) * this.wobK * (0.25 + this.wob); a.posture.side += 11 * w; for (const [s, q] of [['L', 1], ['R', -1]] as const) a.reach[s] = { p: V(q * 0.52, 0.10 - q * 0.16 * w, 0.06), w: this.wobK, pole: V(0, -1, -0.3) }; this.arms = true } else if (this.arms) { this.arms = false; a.reach = {} } this.leanK = damp(this.leanK, this.leanTo, 2.5, c.dt); if (this.leanK > 0.01) a.posture.side += 7 * this.leanS * this.leanK }
  update(dt: number) {
    const { E, S, g } = this, y = this.you; this.clock += dt; if (g.mode === 'title') return; if (g.mode === 'play' && !E.talking) this.mouth.update(dt)
    if (this.resume && g.mode === 'play' && !S.quiet) { this.resume = false; if (E.away && y.grounded && !y.seated) this.again() }
    // the clock, on the hour, or thereabouts
    if ((this.bongT -= dt) < 0 && g.mode === 'play' && !g.ui.shouting && !S.inc.now && this.phase !== 'going') { this.bongT = rnd(260, 380); this.bong(choose(TANNOY.time)); if (this.out && this.co.gap < 8) this.about([[['That\u2019s my mum.', 'innocent'], ['She\u2019s right, as well. She\u2019s always RIGHT.', 'nervous']], [['She does that voice at HOME.', 'embarrassed']]], 5) }
    if (this.phase === 'in' && E.away && !this.resume && this.L.home.in) { if (!this.resting && !this.L.kin.inc.now && !this.L.guests.out && g.idle && D_up(this) && !this.L.robots.expecting(1) && (this.visitT -= dt) < 0) { this.visitT = rnd(180, 280); void E.day.run('day', this.visit()) } } else if (this.phase === 'in' && E.away && !this.resume) { if ((this.ownT -= dt) < 0) { const d = flat(this.T.at('auto_front1'), y.pos); if (d > 9 && !S.inc.dir.running('coming') && !S.quiet && g.mode === 'play' && !this.L.robots.expecting(1)) { this.ownT = 200; void E.day.run('day', this.own()) } else this.ownT = 8 } }
    if (this.phase === 'own' && !E.away && g.mode === 'play' && !y.seated && !this.L.home.in && this.co.gap < 6.5 && E.seen && E.free && !S.inc.now && !this.mouth.busy && (this.co.gap < 2.6 || this.T.col.sweep(E.head(), S.yourHead(), 0.05) > 0.9)) void E.day.run('day', this.meet())
    if (E.away || E.upstairs) return; this.co.update(dt)
    // --- getting out of the way
    if (!E.mount && !this.hiding) { const push = this.co.level && this.co.gap < E.radius + 0.42 && g.mode === 'play' && !y.seated && g.input.move.length() > 0.3; this.pushT = push ? this.pushT + dt : this.co.gap > E.radius + 0.5 ? 0 : Math.max(0, this.pushT - dt * 0.2); if (!E.climbing) E.solid.off = !!E.seat || this.pushT > 0.3 }
    if (!this.out) { return } if (g.mode === 'play') { this.t += dt; if (this.phase === 'with') { if (this.inside) this.in.tick(dt); else this.ideaT -= dt } this.talk(dt) }
    // --- the pale bits
    if (this.floor > 0) { this.floor -= dt; if ((this.hopT -= dt) < 0 && E.going > 0.7) { this.hopT = 0.62; E.leap(2.3); S.sound('land', E.pos) } const up = !y.grounded; if (up && !this.wasUp) this.hops++; this.wasUp = up; if (y.grounded && y.vel.length() > 1) this.walkT += dt }
    // --- what else has been going on
    const log = S.inc.log; if (log.length < this.read) this.read = log.length; while (this.read < log.length) { const l = log[this.read++]; if (!l.done || l.id === 'coming') continue; if (this.co.gap < 12 && !this.inside) { this.B.note('early saw ' + l.id); this.about(EVENTS[l.id], rnd(1.5, 5)) } }
    // --- and whether he's lost you
    this.far = this.co.gap > 34 ? this.far + dt : 0; if (this.far > 5 && !this.inside && this.phase === 'with' && !this.L.home.in) { this.far = 0; this.keep('lost'); this.mouth.cancel(); void E.day.run('day', this.lost()) } if (this.co.gap > 75) { E.day.cancel(); this.keep('lost'); this.phase = 'in'; E.away = true; E.solid.off = true; this.ownT = 60 }
  }
  private *lost(): Script { this.phase = 'own'; this.P.feel('concern', 1); yield this.say('Ham?', 'concern'); yield 1; yield this.say('\u2026He\u2019s gone round a corner. There\u2019s a lot of corners.', 'disappointed'); yield this.friends(); yield this.home() }
}
const FIRST = bag(['Come ON!', 'I\u2019m FIRST!', 'There\u2019s nothing here! It\u2019s GREAT!', 'This bit\u2019s safe!', 'I waited! I\u2019m WAITING!', 'I saved you this bit!', 'It\u2019s the same here! But FIRST!', 'You took AGES! I\u2019ve GROWN!', 'Nobody\u2019s EVER been here! Today!']), WAIT = bag(['Wait\u2014 WAIT!', 'WAIT for me!', 'I\u2019m COMING!', 'You\u2019re doing the LEGS again!', 'Is it a race? IS it a race?', 'My shoe\u2019s coming separately!'])
/** no calling for people who aren't out of bed */ const D_up = (d: EarlyDay) => d.D.times('got up') > 0 && d.you.seat?.how !== 'lie'
const S_line = (d: EarlyDay, s: string) => d.S.line(d.E, s, 'delighted', 1.4)
