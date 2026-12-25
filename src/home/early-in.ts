/**
 * Early, in number six. He's been coming here since before he could do the stairs, so he goes in the fridge without asking,
 * knows who lives under the bed, and leaves his shoe by the door. Just the one.
 */
import * as THREE from 'three'
import type { Script } from '../acting/director'
import type { Emotion } from '../acting/expressions'
import type { Gesture } from '../acting/clips'
import { choose, rnd } from '../core/math'
import type { EarlyDay } from '../gameplay/early-day'
import type { Bit } from '../gameplay/early-words'
import { bag, flat, forward } from '../core/bits'
import { POSE, type Said } from '../life/resident'
import type { Kin } from './household'

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), HIGH = 3.36
/** something for him to do in here, when nobody's got a better idea */
interface Fancy { id: string; up: boolean; want: () => number; rest: number; run: () => Script }

export class EarlyIn {
  /** he's got a paddle, and he's not giving it back */ playing = false; private jobs: (() => void)[] = []; private t = 5; private last = new Map<string, number>(); private L_: Fancy[]; private shoe: THREE.Object3D; private chatT = 9; /** waiting on the cushion for somebody to press start */ private ready = false; private visits = 0; private tally: [number, number] = [0, 0]
  constructor(private d: EarlyDay) { this.L_ = this.fancies(); this.shoe = d.S.prop('spare'); this.shoe.visible = false; d.L.g.add(this.shoe) }
  private get E() { return this.d.E } private get P() { return this.d.P } private get K() { return this.d.L.kin } private get H() { return this.d.L.home } private get you() { return this.d.you } private get g() { return this.d.g }
  private at(n: string, r = 0, u = 0, f = 0) { return this.K.at(n, r, u, f) }
  private get up() { return this.you.pos.y > 2.6 } private get onStairs() { const y = this.you.pos.y; return y > 0.5 && y < 3.1 }
  /** out loud, if there's anybody to hear it */
  private *me(s: string, e?: Emotion, g?: Gesture, k = 1.05): Script { yield () => this.g.mode === 'play' || this.g.mode === 'toy' || !this.d.inside; if (!this.d.co.level || this.d.co.gap > 9) { yield 0.3 + s.length * 0.03; return } yield this.d.say(s, e, g, k); yield rnd(0.2, 0.5) }
  private *bits(L: Bit[]): Script { for (const [t, e, g] of L) yield this.me(t, e, g) }
  /** one of the family has something to say about it */
  private *kin(k: Kin, s: string, e?: Emotion): Script { yield () => this.g.mode === 'play' || !this.d.inside; const r = this.d.L.cast[k]; if (this.K.hears(r) && r.free && flat(r.pos, this.E.pos) < 7) { r.perf!.look(this.d.S.head(this.E), 2.4); yield this.d.S.line(r, s, e) + 0.3; r.perf!.hush() } else { this.H.voice(k, s.toUpperCase()); yield 1.3 + s.length * 0.05 } }
  private *walk(p: THREE.Vector3, pace = 1.9, near = 0.2): Script { const lost = () => this.d.L.home.in !== this.d.inside || !!this.d.plan; yield this.E.go(p, { pace, near, tail: true, until: lost }) }
  private get off() { return !!this.d.plan || this.d.over || !this.H.in || (!this.playing && !this.d.co.level && !this.onStairs) }

  // ---------------------------------------------------------------- at the door
  private hi = bag<(me: EarlyIn) => Script>([
    function* (m) { yield m.kin('mum', 'Hello, Early, love. Shoes.', 'happy'); yield m.me('I\u2019ve only got one on.', 'innocent'); yield m.off_(); yield m.kin('mum', 'Shoe, then.', 'relaxed') },
    function* (m) { yield m.kin('mum', 'Is that Early? You\u2019re late, love!', 'happy'); yield m.me('For WHAT?', 'panicked'); yield m.kin('mum', 'I don\u2019t know. It\u2019s just what I say.', 'relaxed'); yield m.off_() },
    function* (m) { yield m.off_(); yield m.kin('nib', 'Tickets, please.', 'suspicious'); yield m.me('I\u2019m STAFF.', 'proud'); yield m.kin('nib', '\u2026Carry on, Back Of Bus.', 'relaxed') },
    function* (m) { yield m.me('HI MRS. HAM! HI MR. HAM!', 'delighted', 'bigwave', 1.3); yield m.kin('dad', 'That isn\u2019t our name, Early.', 'relaxed'); yield m.me('OK, MR. HAM!', 'delighted'); yield m.off_() },
    function* (m) { yield m.off_(); yield m.me('It smells like SOMETHING.', 'delighted', 'bellyrub'); yield m.kin('mum', 'It\u2019s stew.', 'happy'); yield m.me('It smells like it\u2019s nearly READY.', 'mischievous'); yield m.kin('mum', 'Give it an hour, love.', 'relaxed'); yield m.me('I\u2019ll give it TWO.', 'affection') },
  ])
  /** off comes the shoe */
  private *off_(): Script { const E = this.E; if (!E.shod) return; const p = this.at('auto_front6', 0.75, 0, -0.55); this.P.do('shoehop', { pri: 5 }); yield 0.8; E.shoe(false); this.P.stop(); this.d.S.sound('box', E.pos); this.shoe.visible = true; this.shoe.position.copy(p).setY(0.245); this.shoe.rotation.set(0, 2.2, 0) }
  *arrive(): Script { this.visits++; this.t = rnd(5, 9); this.d.D.did('early round'); const s = this.hi(); let done = false; const k = this.K.also(s(this), () => { done = true }); let t = 0; try { yield dt => { t += dt; k(dt); return done || t > 14 || !this.d.co.level || this.d.co.gap > 6 || !this.H.in } } finally { k.stop(); if (this.E.shod) { this.E.shoe(false); this.shoe.visible = true; this.shoe.position.copy(this.at('auto_front6', 0.75, 0, -0.55)).setY(0.245) } this.P.stop() } }
  /** and back on */
  *leave(): Script { if (this.E.shod) return; const E = this.E; yield E.go(this.at('auto_front6', 0.45, 0, -0.75), { pace: 3, near: 0.35 }); this.P.do('shoehop', { pri: 5 }); yield 0.7; this.back(); this.P.stop() }
  /** by whatever means */
  back() { this.shoe.visible = false; this.E.shoe(true) }

  // ---------------------------------------------------------------- being round at yours
  /** it's been a while since he touched anything */ tick(dt: number) { if (this.d.co.level && this.d.co.gap < 5) this.t -= dt }
  /** one thing at a time, near enough to talk */
  *about(): Script {
    const { d, E, P, you: y } = this; if (this.playing) { yield this.play(); return } if (this.onStairs) { yield 0.25; if (d.co.gap > 3.5 || !d.co.level) { const up = E.pos.y > 2; if (up ? y.vel.length() > 0.3 && y.pos.y < 1.6 : y.pos.y > 2) yield this.walk(up ? this.at('auto_front6', 0.4, 0, -1.6).setY(0.18) : this.at('bedside').setY(HIGH), 2.6, 0.8) } return }
    if (!d.co.level || d.co.gap > 3.6) { if (E.seat) yield E.stand(); const q = this.spot(1.5) ?? y.pos.clone(); yield this.walk(q, d.co.gap > 5 || !d.co.level ? 2.7 : 1.9, 0.35); return }
    if (d.found) { d.found = false; if (y.pos.y > 2.6 || y.seated) { yield E.turn(y.pos); yield this.bits(this.foundYou()); return } }
    if (y.seated) { yield this.beside(); return }
    if (this.byPhoto && this.t > 0.3 && !d.B.times('early photo')) this.t = 0
    if (this.t <= 0 && this.g.mode === 'play' && !this.g.ui.shouting && !this.K.inc.now) { const f = this.fancy(); this.t = rnd(13, 24); if (f) { yield f.run(); P.settle(); return } }
    // --- otherwise, being about
    let blocked = 0; if (this.inWay(E.pos) > 0.35) { const q = this.spot(rnd(1.2, 1.8)); if (q) { let t = 0; const go = E.stroll(q, { pace: 1.7, near: 0.2 }); yield dt => { t += dt; return go(dt) || t > 3 || this.off }; yield E.turn(y.pos) } }
    if (d.co.stood > 0.7 && Math.random() < 0.75) { const q = this.spot(rnd(1.3, 2.1)); if (q && flat(q, E.pos) > 0.5) { let t = 0; const go = E.stroll(q, { pace: 1.3, near: 0.25 }); yield dt => { t += dt; return go(dt) || t > 3.5 || this.off } } if (Math.random() < 0.6) yield E.turn(y.pos); else yield E.turn(E.yaw + rnd(-1.4, 1.4)) }
    let t = 0; const w = rnd(1.2, 3.4); yield dt => { t += dt; blocked = this.inWay(E.pos) > 0.35 ? blocked + dt : 0; return blocked > 0.7 || t > w || d.co.gap > 3 || d.co.gap < 0.55 || this.off || y.seated }; if (d.co.gap < 0.55) { const q = this.spot(1.3); if (q) yield E.stroll(q, { pace: 1.6, near: 0.2 }) }
  }
  /** somewhere to stand that isn't in the way */
  private spot(r: number) { const y = this.you, N = this.K.nav, L: THREE.Vector3[] = []; for (let i = 0; i < 14; i++) { const a = y.yaw + 0.6 + i * 0.44, q = V(y.pos.x + Math.sin(a) * r, this.up ? HIGH : 0.18, y.pos.z + Math.cos(a) * r); if (N.free(q) && N.clear(y.pos.clone().setY(q.y), q, 0)) L.push(q) } const s = (q: THREE.Vector3) => flat(q, this.E.pos) * 0.5 + this.inWay(q) * 3; L.sort((a, b) => s(a) - s(b)); const same = this.d.co.level; return L.find(q => same ? this.K.nav.path(this.E.pos, q) : this.K.nav.path(q, this.at(this.up ? 'bedside' : 'auto_front6', 0.4, 0, this.up ? 0 : -1.6).setY(q.y))) ?? null }
  /** 1: right between you and whoever's watching. He's not made of glass */
  private inWay(q: THREE.Vector3) { const c = this.g.rig.cam.position, y = this.you.pos, dx = y.x - c.x, dz = y.z - c.z, l = Math.hypot(dx, dz) || 1, t = ((q.x - c.x) * dx + (q.z - c.z) * dz) / l; if (t < -0.35 || t > l - 0.35) return 0; const w = Math.abs((q.x - c.x) * dz - (q.z - c.z) * dx) / l; return Math.max(0, 1 - w / 0.75) }
  /** you've sat down, or lain down, or you're leaning out of something */
  private *beside(): Script {
    const { d, E, P, you: y } = this, how = y.seat?.how; if (how === 'lean') { const q = this.at('homewin', -0.72, 0, -0.42).setY(HIGH); if (flat(E.pos, q) > 0.35) yield this.walk(q, 1.6, 0.15); yield E.turn(this.d.T.yaw('homewin')); P.look(() => this.d.T.at('early').add(V(0, 1, 0)), 6); if (this.once('sill', 90)) yield this.bits(this.sill()); let t = 0; yield dt => { t += dt; return t > 3 || !y.seated || this.off }; return }
    if (d.co.seat(2.6)) { const s = d.co.seat(2.6)!; yield E.sit(s.id, () => (this.up ? this.lolling() : this.table())); return } const q = this.spot(1.3); if (q && flat(q, E.pos) > 0.6) yield this.walk(q, 1.5, 0.25); yield E.turn(y.pos); let t = 0; yield dt => { t += dt; return t > 4 || !y.seated || this.off }
  }
  private foundYou = bag<Bit[]>([[['You\u2019re IN! I KNEW you were in!', 'delighted', 'pump'], ['I TOLD the door.', 'proud']], [['Did you not hear the bell?', 'curious'], ['I can do it again. I\u2019ll go and do it again.', 'innocent', 'point']], [['HA. Found you.', 'smug', 'point'], ['\u2026We weren\u2019t playing, were we.', 'realisation']]])
  private sill = bag<Bit[]>([[['I can see my house!', 'delighted', 'point'], ['That\u2019s my WINDOW. I\u2019ve left the light on.', 'realisation'], ['\u2026Who\u2019s THAT?', 'frightened'], ['It\u2019s a coat. It\u2019s my coat. Hi, coat.', 'relief', 'wave']], [['You can see EVERYTHING from here.', 'amazement'], ['Can you see me? When I\u2019m over there?', 'curious'], ['I wave. Before bed. In case.', 'embarrassed', 'rubneck']]])
  private table = (() => { const L = bag<Bit[]>([[['Is that potatoes? I LOVE it when it\u2019s potatoes.', 'delighted']], [['We have ours standing up. In case we have to go.', 'innocent']], [['Everybody sits DOWN here. At the SAME time.', 'amazement'], ['It\u2019s like a meeting. With gravy.', 'affection']]]); return function* (this: EarlyIn): Script { yield 0.8; yield this.bits(L()); let t = 0; yield dt => { t += dt; return t > 14 || !this.you.seated || this.off } } })()
  /** on the floor, next to somebody else who isn't doing anything */
  private *lolling(): Script { yield 0.6; const E = this.E; if (this.once('comic', 160) && this.you.seat?.how === 'lie') { const c = this.K.bit('comic'); c.scale.setScalar(0.9); E.give(c, POSE.game(0.4), 'chest', V(0, 0.02, 0.34), -0.9); try { yield 1.2; yield this.bits([['Don\u2019t tell me what happens.', 'happy'], ['\u2026Somebody tell me what happens.', 'nervous']]); let t = 0; yield dt => { t += dt; return t > 12 || !this.you.seated || this.off }; yield this.me('He only wanted ASKING, Ham.', 'sad') } finally { E.put_down() } return } yield this.d.sitting() }

  // ---------------------------------------------------------------- things to do in somebody else's house
  private once(id: string, rest: number) { const n = this.E.now; if (n - (this.last.get(id) ?? -1e4) < rest) return false; this.last.set(id, n); return true }
  private fancy() { const n = this.E.now, L = this.L_.filter(f => f.up === this.up && n - (this.last.get(f.id) ?? -1e4) > f.rest).map(f => ({ f, w: f.want() })).filter(x => x.w > 0); let r = rnd(L.reduce((s, x) => s + x.w, 0)); for (const x of L) if ((r -= x.w) < 0) { this.last.set(x.f.id, n); return x.f } return null }
  private fancies(): Fancy[] {
    const d = this.d, B = d.B, F = (id: string, up: boolean, want: () => number, rest: number, run: () => Script): Fancy => ({ id, up, want, rest, run }), room = () => this.H.room()
    return [
      F('bounce', true, () => (room() && !this.you.seated ? 1.5 : 0), 420, () => this.bounce()), F('norm', true, () => (room() ? (B.times('early norm') ? 0.6 : 2) : 0), 900, () => this.norm()), F('shelf', true, () => (room() && this.H.kept.length ? 1.6 : 0), 420, () => this.shelf()), F('console', true, () => (room() ? 2.2 : 0), 200, () => this.wait()), F('photo', true, () => (this.byPhoto ? (B.times('early photo') ? 0.7 : 9) : 0), 900, () => this.photo()),
      F('mop', true, () => (room() ? 0.8 : 0), 600, () => this.see(this.at('print0', 0, 0, 0.9), this.at('print0'), [['I met him. Captain Mop.', 'proud', 'point'], ['It was a mop.', 'realisation'], ['He was very BUSY.', 'affection']])),
      F('fridge', false, () => (this.E.holding ? 0 : 2), 300, () => this.fridge()), F('telly', false, () => 1.3, 240, () => this.see(this.at('tv6', 0.75, 0, 1.5), this.at('tv6'), choose<Bit[]>([[['Is that the LAMP?', 'amazement', 'point'], ['It\u2019s SMALLER in real life.', 'proud']], [['I\u2019ve seen this one. It\u2019s the one where it\u2019s Tuesday.', 'innocent']]]))),
      F('wash', false, () => 0.9, 420, () => this.see(this.at('wash', 0, 0, 0.95), this.at('wash'), [['It goes ROUND.', 'amazement', 'tilt'], ['There\u2019s a biscuit in there. He looks like he\u2019s in CHARGE.', 'affection']])), F('dad', false, () => (this.K.hears(this.K.dad) && this.K.dad.free && !this.K.lost ? 1.4 : 0), 260, () => this.dad()), F('nib', false, () => (this.K.hears(this.K.nib) && this.K.nib.free ? 1.3 : 0), 260, () => this.nib()),
      F('elbow', false, () => 0.9, 420, () => this.see(this.at('jar', 0, 0, 1.0), this.at('jar', 0, 0.3), [['Hello, Elbow. I\u2019m only LOOKING.', 'innocent', 'behind'], ['\u2026It\u2019s counting them, isn\u2019t it.', 'nervous']])),
    ]
  }
  /** go over there and have an opinion */
  private *see(from: THREE.Vector3, at: THREE.Vector3, L: Bit[]): Script { const E = this.E, f = from.clone().setY(this.up ? HIGH : 0.18), dx = at.x - f.x, dz = at.z - f.z, l = Math.hypot(dx, dz) || 1, Q = [0, 0.5, -0.5].map(k => f.clone().add(V((dz / l) * k, 0, (-dx / l) * k))).filter(q => this.K.nav.free(q)).sort((a, b) => this.inWay(a) - this.inWay(b)); yield this.walk(Q[0] ?? f, 1.7, 0.3); if (this.off) return; yield E.turn(at); this.P.look(at, 5); yield 0.5; yield this.bits(L); this.P.unlook() }
  /** it's a very good bed */
  private *bounce(): Script {
    const { E, P, d } = this, b = this.at('bed'), side = this.at('bedside').setY(HIGH); yield this.walk(side, 2.1, 0.25); if (this.off || this.you.seated) return; yield E.turn(b); P.feel('mischievous', 1.2); P.glance(d.S.yourHead, 0.8); yield 0.6; const a = E.pos.clone(), top = b.clone(); let k = 0; const hop = function* (p: THREE.Vector3, q: THREE.Vector3): Script { k = 0; d.S.sound('fwip', E.pos); E.a.hop(); yield dt => { k = Math.min(1, k + dt / 0.45); E.pos.lerpVectors(p, q, k); E.pos.y += Math.sin(k * Math.PI) * 0.35; return k >= 1 }; E.pos.copy(q); d.S.sound('creak', E.pos); E.a.squash.v -= 3 }
    E.solid.off = true; try {
      yield hop(a, top); P.feel('delighted', 1.4); let n = 0, w = 0, calm = false; d.D.did('bed bounce'); this.d.S.line(E, 'It\u2019s so BOUNCY!', 'delighted', 1.3); yield dt => { w -= dt; if (w < 0 && E.high <= 0 && n < 9) { w = 0.16; n++; E.leap(Math.min(3.3, 2.2 + n * 0.22)); d.S.sound('creak', E.pos); if (n === 5) this.d.S.line(E, 'I can touch your CEILING! Nearly! With my HAIR!', 'delighted', 1.3); if (n === 8 && !calm) { calm = true; this.H.voice('mum', 'WHO\u2019S BOUNCING?') } } return (n > 8 && E.high <= 0) || this.you.seated }
      P.feel('shocked', 1.2, 1.4); yield 1.1; yield this.me('\u2026How does she KNOW?', 'frightened'); if (Math.random() < 0.6) { this.d.g.ui.shout('Mum', 'IT\u2019S THE CEILING, LOVE! IT TELLS ME!', '#d97fb0'); yield 2.6; yield this.me('I LIKE your mum. She\u2019s frightening.', 'affection') } yield hop(top, side)
    } finally { E.pos.y = HIGH; if (flat(E.pos, b) < 0.7) E.pos.copy(side); E.solid.off = false }
  }
  /** they've met */
  private *norm(): Script {
    const { E, P, d } = this, u = this.at('under'), y = this.you, n = d.B.note('early norm'), N = { id: 'norm' }, say = function* (s: string): Script { if (d.co.gap > 6) { yield 1; return } d.g.ui.bark(N, () => u.clone().add(V(0, 0.55, 0)), s, 1.4 + s.length * 0.06); for (let i = 0; i < 4; i++) { d.g.sound.blip(92, 'sine', u); yield 0.09 } yield 0.8 + s.length * 0.045 }; yield this.walk(this.at('under', 0.1, 0, 0.8).setY(HIGH), 1.7, 0.35); if (this.off) return; yield E.turn(u); yield d.stoop(0.5); d.crouch(1); try { yield this.me('Hi, Norm.', 'happy', 'wave'); yield say(choose(['Hello, Early. You\u2019re early.', 'Oh, hello, Early. Mind the fluff.'])); if (n === 1) { if (!d.D.times('norm')) y.perf.feel('shocked', 1.3, 2.4); else y.perf.feel('confused', 1.2, 2.4); yield 0.5; P.look(d.S.yourHead, 3); yield this.me('What? Everybody knows Norm.', 'innocent', 'shrug'); yield say('He came to look for a shoe. In the spring.'); yield this.me('He\u2019d PAIRED it. With a different shoe. They\u2019re still together.', 'affection') } else yield this.bits(choose<Bit[]>([[['He says he\u2019s fine. He always says he\u2019s fine.', 'concern']], [['Did you know he does VOICES?', 'delighted']]])) } finally { d.crouch(0) }
  }
  private *shelf(): Script {
    const words: Record<string, Bit[]> = { 'beat early': [['What\u2019s this one for?', 'curious', 'point'], ['\u2026Is that for beating ME?', 'realisation'], ['I\u2019m on a MEDAL?', 'amazement'], ['I\u2019m FAMOUS.', 'delighted', 'pump']], 'beat MUM': [['You beat your MUM. There\u2019s a CUP.', 'amazement'], ['Is it safe to touch? Is it WARM?', 'nervous']], towers: [['Is that the Towers? Is my shoe in there?', 'curious', 'tilt'], ['Shake it. Shake it AGAIN.', 'excited']], dolores: [['This bread\u2019s asleep.', 'happy'], ['\u2026It\u2019s SNORING, Ham.', 'amazement']], 'caught melon': [['It MOVED. The pip moved.', 'suspicious', 'recoil'], ['It wants to be a big one.', 'affection']], prize: [['CAPTAIN MOP! You got him! What was he IN?', 'delighted'], ['The CEREAL? The whole TIME?', 'shocked']], 'caught pizza': [['Is that a slice of PIZZA? On a SHELF?', 'amazement'], ['Can I\u2014', 'mischievous'], ['No. No. It\u2019s an award. I respect it.', 'forced']] }
    const f = choose(this.H.kept.filter(k => words[k] && !this.d.B.times('shelf ' + k)).concat(this.H.kept.filter(k => words[k]))); if (!f) return; this.d.B.note('shelf ' + f); yield this.see(this.at('treasures', 0.1, 0, 0.8), this.at('treasures', 0, 1.1), words[f]); if (this.off) return; this.you.perf.feel(f === 'beat early' ? 'embarrassed' : 'proud', 1, 2.4)
  }
  /** you're on the landing, going past it */ private get byPhoto() { return this.up && !this.H.room() && flat(this.you.pos, this.at('photo1')) < 4.2 }
  /** the one Mum lit specially */
  private *photo(): Script {
    const { d, P } = this, a = this.at('photo1'), n = d.B.note('early photo'); yield this.walk(this.at('photo1', 0, 0, 0.9).setY(HIGH), 2, 0.4); if (this.off && !this.up) return; yield this.E.turn(a); P.look(a, 4); yield 0.7; if (n === 1) { yield this.me('Is that\u2026 is that YOU?', 'curious', 'point'); P.feel('stifling', 1.3); P.do('stifle'); yield 0.9; yield this.me('You\u2019re in the WASHING!', 'delighted', 'laugh', 1.2); this.you.perf.feel('embarrassed', 1.4, 3.5); if (d.co.gap < 6 && this.you.perf.b.act.idle && !this.you.seated) this.you.perf.do('facepalm'); yield 0.6; yield this.kin('mum', 'He was two in that one!'); yield this.me('HE\u2019S SO SMALL!', 'delighted', undefined, 1.2); yield 0.5; yield this.me('\u2026I\u2019ve got one in a bucket. Don\u2019t tell anyone.', 'affection') } else yield this.bits(choose<Bit[]>([[['Hello, small Ham.', 'affection', 'wave']], [['He hasn\u2019t grown.', 'concern'], ['The one in the picture. YOU\u2019RE all right.', 'innocent']]]))
  }
  /** he knows where it is */
  private *fridge(): Script {
    const { E, P, d } = this, c = this.at('cold'), what = choose(['banana', 'milk', 'jelly']); yield this.me(choose(['Can I look in the fridge? I\u2019m looking in the fridge.', 'I\u2019m not hungry. I\u2019m just going to see how it\u2019s DOING.']), 'innocent'); yield this.walk(this.at('cold', 0.5, 0, 0.85).setY(0.18), 2.2, 0.3); if (this.off || this.g.mode !== 'play') return; yield E.turn(c); this.H.fridgeDoor(true); P.feel('amazement', 1.2); try { yield 0.7; yield this.me(choose(['It goes ROUND. Ours just stays where it is.', 'I could LIVE in there. Second shelf.']), 'amazement'); P.do('flick'); yield 0.5 } finally { this.H.fridgeDoor(false) }
    const o = this.K.bit(what); E.give(o, d.munch(), 'handR', what === 'jelly' ? V(0, -0.05, 0.07) : V(0, -0.06, 0.05), what === 'banana' ? 0.4 : 0); d.D.did('early fridge'); try { yield 0.6; const r = Math.random(); if (r < 0.4) { yield this.kin('dad', 'Is somebody at the fridge?'); yield this.me('NO!', 'panicked', undefined, 1.2); yield this.kin('dad', '\u2026Right you are.') } else if (r < 0.75) yield this.kin('mum', 'Help yourself, Early, love. He does.') ; yield this.me({ banana: 'It tastes of TUESDAY.', milk: 'It\u2019s a CONE. Of MILK. Your house is AMAZING.', jelly: 'It\u2019s wobbling back.' }[what]!, 'delighted'); const s = this.K.also(this.d.co.easy(9)); let t = 0; try { yield dt => { t += dt; s(dt); return t > 9 || this.off } } finally { s.stop() } } finally { E.put_down() }
  }
  private *dad(): Script {
    const { d, K } = this, r = K.dad; yield this.walk(r.pos.clone().add(forward(r.yaw, 1.4)).setY(0.18), 1.7, 0.5); if (this.off || !r.free || flat(r.pos, this.E.pos) > 4) return; yield this.E.turn(r.pos); d.B.warm('early', 'dad', 0.02)
    yield K.swap(this.E, r, choose<Said[]>([[[1, 'Early. What time do you call this?', 'happy'], [0, 'I don\u2019t know. Nobody tells me.', 'innocent', 'shrug'], [1, 'Your mum\u2019s the CLOCK.', 'confused'], [0, 'I know. It\u2019s a lot.', 'exhausted']], [[1, 'Have you grown?', 'curious'], [0, 'Only the neck.', 'proud'], [1, 'Well. It\u2019s a start.', 'happy']], [[0, 'Mr. Ham? What\u2019s your job?', 'curious', 'think'], [1, 'I\u2019m in Doors.', 'proud'], [0, '\u2026Which one?', 'amazement'], [1, 'All of them, on a good day.', 'happy']]]))
  }
  private *nib(): Script {
    const { K } = this, r = K.nib; yield this.walk(r.pos.clone().add(forward(r.yaw, 1.2)).setY(0.18), 1.7, 0.45); if (this.off || !r.free || flat(r.pos, this.E.pos) > 4) return; yield this.E.turn(r.pos)
    yield K.swap(this.E, r, choose<Said[]>([[[1, 'Why\u2019s your neck like that?', 'curious'], [0, 'So I can see round things.', 'proud'], [1, 'What\u2019s behind me?', 'suspicious'], [0, '\u2026A sofa.', 'concentrating'], [1, 'He CAN.', 'amazement']], [[0, 'Am I still Assistant Bus?', 'nervous'], [1, 'You were late.', 'suspicious'], [0, 'Buses ARE late.', 'innocent', 'palms'], [1, '\u2026You\u2019re promoted.', 'amazement']], [[1, 'How old are you?', 'suspicious'], [0, 'Eleven and two weeks.', 'proud'], [1, 'I\u2019m six and a BUS.', 'proud'], [0, 'You win.', 'affection']]]))
  }

  // ---------------------------------------------------------------- BUMPER MOON, for two
  /** on the cushion, with the paddle, hoping */
  private *wait(): Script {
    const { E } = this; if (this.K.house.seats.get('cush')!.by || this.K.house.seats.get('bean')!.by) return; yield this.me(choose(['Bumper Moon? Bumper Moon. BUMPER MOON.', 'I\u2019m only going to sit here. Next to the console. By accident.']), 'excited', 'bounce'); if (this.off) return
    yield E.sit('cush', () => this.sat());
  }
  private *sat(): Script {
    const { E, P, d } = this; E.give(this.H.paddle(), POSE.game(), 'chest', V(0, -0.02, 0.34), -0.6); let t = 0, n = rnd(5, 8); this.ready = true; try { yield dt => { t += dt; if ((n -= dt) < 0 && !this.playing && this.g.mode === 'play') { n = rnd(7, 11); P.look(d.S.yourHead, 2); d.S.line(E, choose(['Come ON. I\u2019m being ORANGE.', 'The beanbag\u2019s lonely.', 'I\u2019ve chosen my side. It\u2019s this side.']), 'excited', 1.1) } return this.playing || t > 26 || this.off }; if (this.playing) yield this.game(); else if (t > 26) yield this.me('I\u2019ll just win on my own, then. \u2026I lost.', 'disappointed') } finally { this.ready = false; E.put_down() }
  }
  /** wherever he was, he isn't now */
  private *play(): Script { const E = this.E; if (E.seat && E.seat.id !== 'cush') yield E.stand(); yield E.sit('cush', () => this.sat()); if (this.playing && !E.seat) { yield () => !this.playing } }
  private *game(): Script { const P = this.P; let q = rnd(6, 10); P.feel('concentrating', 1.2); yield dt => { const f = this.jobs.shift(); f?.(); if ((q -= dt) < 0) { q = rnd(8, 14); if (this.live()) this.d.g.ui.shout('Early', choose(this.g.mode === 'toy' ? ['THAT\u2019S MY SIDE!', 'WHICH ONE AM I?', 'STOP BEING GOOD!', 'IT\u2019S SLIPPY! WHY IS IT SLIPPY?', 'I\u2019M DOING IT! AM I DOING IT?', 'WATCH OUT FOR THE HOLE! \u2026I\u2019M IN THE HOLE!'] : ['ONE MORE. ONE MORE.']), '#4fb9a6', 1.7) } return !this.playing } }
  private live = () => false
  /** you've picked up a paddle. Is he in? */
  join(live: () => boolean) {
    const d = this.d; if (!d.out || !d.inside || d.phase !== 'with' || d.E.pos.y < 2.6 || d.co.gap > 9 || d.over) return null; this.live = live; this.playing = true; this.jobs = []; this.d.hush(); if (!this.ready) { d.E.day.cancel(); void d.E.day.run('day', this.again()) } this.tally = d.D.get('best of', [0, 0] as [number, number]); d.D.did('played early')
    const P = this.P, me = this.you.perf, say = (s: string, e: Emotion, k = 1.2) => { d.S.line(d.E, s, e, k) }
    return {
      /** somebody's off the edge. w: 0 you, 1 him */
      point: (w: number) => this.jobs.push(() => { if (w === 0) { P.feel(choose(['shocked', 'disbelief']), 1.5, 2.4); me.feel('delighted', 1.4, 2.2); P.look(d.S.yourHead, 1.6, true); say(this.ouch(), 'shocked') } else { P.feel('delighted', 1.6, 2.6); me.feel(choose(['disbelief', 'disappointed']), 1.3, 2.2); P.look(d.S.yourHead, 1.6, true); if (P.b.act.idle) P.do('bounce'); say(this.ha(), 'delighted', 1.4) } }),
      over: (w: number) => { this.tally[w]++; d.D.put('best of', this.tally); d.B.warm('ham', 'early', 0.02); const [a, b] = this.tally; this.jobs.push(() => { if (w === 1 && b === 1) say('I WON! At YOUR house! On YOUR moon!', 'delighted', 1.5); else if (w === 1) say(b > a ? `That\u2019s ${b}\u2013${a}. To ME. I\u2019m not CRYING.` : `That\u2019s ${b}. You\u2019ve got ${a}. I\u2019m CATCHING you.`, 'proud', 1.3); else say(a - b > 2 ? `It\u2019s ${a}\u2013${b}. Best of a hundred. There\u2019s LOADS left.` : `${a}\u2013${b}. Best of a hundred!`, choose(['irritated', 'concentrating']), 1.2) }) },
      done: () => { this.playing = false; this.t = rnd(14, 24) },
    }
  }
  private *again(): Script { yield this.play(); yield this.d.together(false) }
  private ouch = bag(['It was the SLOPE.', 'I was looking at your FACE. It\u2019s cheating.', 'He JUMPED. I didn\u2019t press jump. There\u2019s no JUMP.', 'My thumb\u2019s got a cold.', 'That one was practice. I\u2019m practising in FRONT of you.']); private ha = bag(['DID YOU SEE THAT?', 'I\u2019m a GENIUS! I\u2019m a moon GENIUS!', 'Goodbye, Ham! Goodbye! Send a POSTCARD!', 'I meant it! I MEANT that one!', 'I closed my EYES!'])

  // ---------------------------------------------------------------- a word
  async word() {
    const { g, E, d } = this, say = (s: string, m: Emotion) => g.say(E, s, m), game = this.up, k = await g.ask(E, choose(['Your house has got UPSTAIRS. Ours has got a ladder and an apology.', 'What shall we do? I\u2019m GOOD at your house.', 'Can I live here? I\u2019d be very quiet. I\u2019d be QUITE quiet.']), ['Bumper Moon?', 'Tell me something.', 'Shall we go out?', 'I think your mum wants you.'], 'happy')
    if (k === 0) { await say(game ? 'I\u2019m ORANGE. I\u2019m always orange.' : 'RACE you upstairs. No running. RUN.', 'delighted'); d.plan = () => this.eager() } else if (k === 1) { const t = d.topic(true) ?? d.topic(false); if (t) for (const [s, e] of t.bits) await say(s, e); else await say('I\u2019ve said everything. I\u2019m EMPTY.', 'amazement') } else if (k === 2) { await say('OUT. Out\u2019s my favourite. After in.', 'excited'); d.plan = () => this.doorward() } else { await say('She always does. OK.', 'relaxed'); await say(d.B.times('early told') ? 'You know where I am.' : 'Tell your mum the stew\u2019s nearly ready. I can TELL.', 'affection'); d.plan = () => d.home(true) }
  }
  private *eager(): Script { const E = this.E; yield E.go(this.at('homecush', -0.2, 0, -0.6).setY(HIGH), { pace: 3.4, near: 0.5, until: () => !this.H.in }); if (!this.H.in) return; let t = 0; yield dt => { t += dt; return this.up || t > 14 || !this.H.in }; if (this.up && !this.K.house.seats.get('bean')!.by) yield E.sit('cush', () => this.sat()) }
  private *doorward(): Script { const E = this.E; yield E.go(this.at('auto_front6', 0.4, 0, -1.3).setY(0.18), { pace: 2.8, near: 0.35, until: () => !this.H.in }); yield E.turn(this.you.pos); let t = 0; yield dt => { t += dt; return !this.H.in || t > 12 || !!this.d.plan } }
}
