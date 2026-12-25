/**
 * People who came together. A party is a handful of guests round something: a table, a television, a very large pan. Somebody talks and the others look.
 * Somebody laughs and it goes round. Somebody has heard this one. In between, they eat. None of them has a name the rest of the game needs to know, and
 * nobody has told them so.
 */
import * as THREE from 'three'
import type { Gesture } from '../acting/clips'
import { Director, Script } from '../acting/director'
import type { Emotion } from '../acting/expressions'
import { Performer } from '../acting/performer'
import { bag } from '../core/bits'
import { choose, clamp, damp, lerp, rnd, smooth, Spring } from '../core/math'
import type { Extra } from '../render/crowd'
import type { Thing } from '../render/things'

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), T1 = V()
export type Layer = (g: Guest, dt: number) => void
export interface Voice { hz: number; wave?: OscillatorType }
/** who's talking (their place in the party), what they say, and how */
export type Line = [who: number, text: string, e?: Emotion, g?: Gesture]
/** whoever might be listening */
export interface Ears { /** how well: 0 not at all, 1 at your elbow */ near: number; say(g: Guest, text: string, secs: number): void; hum(g: Guest, k: number): void; /** his face, if they can see it */ face: THREE.Vector3 | null }

export class Guest {
  perf: Performer; T = rnd(60); /** what their hands are up to when nobody needs them */ layer: Layer | null = null; /** the table in front of them, above the floor. 0: a lap */ top = 0
  /** leaning over, + to their own left */ lean = 0; /** a cup in the air, 0..1 */ cheers = 0; party: Party | null = null; kid = false; asleep = false; /** where their face is */ readonly face = V()
  private leanS = new Spring(0, 8, 0.7); private up = 0; private R = { p: V(), w: 1, pole: V(-1, -0.5, 0) }; private L = { p: V(), w: 1, pole: V(1, -0.5, 0) }
  constructor(public e: Extra, manner: string, public voice: Voice = { hz: 200 }) { this.perf = new Performer(e, manner); e.before = dt => this.live(dt); e.root.getWorldPosition(this.face); this.face.y += 1 }
  /** a face, an attitude, and whatever they were doing with their hands */
  private live(dt: number) {
    const e = this.e, p = e.posture; this.T += dt; e.headYaw = e.headPitch = e.headRoll = 0; e.gaze.yaw = e.gaze.pitch = 0; p.lean = p.chest = p.neck = p.hip = 0; p.side = -this.leanS.step(this.lean * 15, dt); e.reach = {}; e.face.mouthful = null
    this.layer?.(this, dt); this.up = damp(this.up, this.cheers, 7, dt); if (this.up > 0.02) { const m = e.act.mark('high', 1, T1); m.x *= 0.5; m.z += e.kind.arm * 0.35; this.L.p.lerp(m, e.reach.L ? this.up : 1); this.L.w = e.reach.L ? 1 : this.up; e.reach.L = this.L }
    this.perf.update(dt, e.speed > 0.15); e.bonePos('head', this.face); this.face.y += 0.12 * e.size
  }
  /** where a hand goes when it isn't wanted: beside the plate, or in a lap */
  rest(sg: number, out: THREE.Vector3) {
    const e = this.e, A = e.act, arm = e.kind.arm; if (this.top > 0) { A.mark('front', sg, out); out.y = clamp(this.top / e.size - e.chestY + A.palm, -arm * 0.9, arm * 0.4); return out }
    const z = A.mark('front', sg, out).z; A.mark('hip', sg, out); out.x *= 0.7; out.y += A.palm * 1.5; out.z = z * 0.7; return out
  }
  /** and where it goes when the end of what it's holding, this long, is at their mouth */
  lip(sg: number, len: number, out: THREE.Vector3) { const A = this.e.act, k = len + A.palm * 0.4; A.mark('mouth', sg, out); out.x += sg * 0.44 * k; out.y -= 0.62 * k; out.z += 0.65 * k; return out }
  hold(r: THREE.Vector3 | null, l: THREE.Vector3 | null) { if (r) { this.R.p.copy(r); this.R.w = 1; this.e.reach.R = this.R } if (l) { this.L.p.copy(l); this.L.w = 1; this.e.reach.L = this.L } }
  /** in their hands. A thing already there gives way */
  has(what: Thing | null, on: string, o: { at?: [number, number, number]; turn?: [number, number, number]; level?: boolean; size?: number } = {}) { this.e.held = this.e.held.filter(h => h.on !== on); if (what) this.e.held.push({ what, on, ...o }); return this }
  /** their own size, for things that don't grow with them */ get k() { return Math.pow(this.e.size, -0.75) }
  look(o: Guest | THREE.Vector3 | (() => THREE.Vector3 | null), secs = 2, eyes = false) { this.perf.look(o instanceof Guest ? o.face : o, secs, eyes) }
}

// ---------------------------------------------------------------- what hands do
/** a fork, a mouthful, a think, another mouthful */
export const eats = (o: { with?: 'fork' | 'slice'; every?: [number, number]; len?: number } = {}): Layer => {
  const ev = o.every ?? [3.2, 7.5], len = o.len ?? (o.with === 'slice' ? 0.19 : 0.14), r = V(), l = V(), m = V(); let bite = 0, next = rnd(0.5, ev[1]), chew = 0
  return (g, dt) => {
    const e = g.e, talk = e.talking > 0, arm = e.kind.arm; if (!talk) next -= dt; if (next < 0) { bite = 1; next = rnd(ev[0], ev[1]) } bite = Math.max(0, bite - dt / 1.9)
    const p = 1 - bite, up = bite > 0 ? smooth(0.16, 0.40, p) * smooth(0.86, 0.66, p) : 0; if (p > 0.55 && bite > 0) chew = 2; chew = Math.max(0, chew - dt)
    g.rest(-1, r); g.rest(1, l); const poke = bite > 0 ? 0 : Math.max(0, Math.sin(g.T * 3.1) * Math.sin(g.T * 0.9 + 1)); r.y += poke * arm * 0.10; r.x += Math.sin(g.T * 1.3) * arm * 0.05; if (talk) { r.y += arm * (0.34 + Math.sin(g.T * 7) * 0.12); r.x *= 1.2 } r.lerp(g.lip(-1, len * g.k, m), up); g.hold(r, l)
    if (!talk) e.headPitch += lerp(0.20, 0.02, up); e.face.mouthful = talk ? null : up > 0.6 ? 'ah' : chew > 0 ? (Math.sin(chew * 13) > 0 ? 'mm' : 'flat') : null
  }
}
/** something hot, and both hands round it. Or one, and the other one free to make a point with */
export const sips = (both = true, every: [number, number] = [5, 12]): Layer => {
  const r = V(), l = V(), m = V(); let sip = 0, next = rnd(1, every[1])
  return (g, dt) => {
    const e = g.e, talk = e.talking > 0, arm = e.kind.arm; if (!talk) next -= dt; if (next < 0) { sip = 1; next = rnd(...every) } sip = Math.max(0, sip - dt / 2.4); const p = 1 - sip, up = sip > 0 ? smooth(0.12, 0.34, p) * smooth(0.92, 0.72, p) : 0
    g.rest(-1, r); if (!g.top) e.act.mark('front', -1, r).y -= arm * 0.34; if (both) r.x *= 0.34; e.act.mark('mouth', -1, m); m.z += e.act.palm * 1.5; m.y -= e.act.palm * 1.1; m.x = -e.act.palm * (both ? 0.9 : 0.5); r.lerp(m, up); if (both) { l.copy(r); l.x = -r.x; g.hold(r, l) } else g.hold(r, g.top ? g.rest(1, l) : null)
    e.headPitch += up * -0.10; e.face.mouthful = !talk && up > 0.7 ? 'press' : null
  }
}
/** the news, or a novel. Every so often it's so good, or so bad, that they have to stop */
export const reads = (what: 'paper' | 'book' = 'paper'): Layer => {
  const at = V(), r = V(), l = V(); let turn = 0, next = rnd(6, 18), low = 0
  return (g, dt) => {
    const e = g.e, talk = e.talking > 0, k = g.k, arm = e.kind.arm; next -= dt; if (next < 0) { next = rnd(11, 22); turn = 1 } turn = Math.max(0, turn - dt / 0.8); low = damp(low, talk ? 1 : 0, 5, dt); e.act.mark('front', 1, at); at.x = 0; at.y -= arm * (what === 'paper' ? 0.42 : 0.18) + low * arm * 0.35; at.z -= arm * 0.02; const s = Math.sin(turn * Math.PI), w = (what === 'paper' ? 0.27 : 0.13) * k
    g.has(what, 'chest', { at: [Math.sin(turn * 26) * 0.008 * s, at.y, at.z], turn: [low * 0.45, Math.sin(turn * 9) * 0.10 * s, 0] }); r.set(-w * (1 - s * 0.5), at.y + 0.10 * k, at.z + 0.02); l.set(w, at.y + 0.10 * k, at.z + 0.02); g.hold(r, l)
    if (!talk) { const q = (g.T * 0.34) % 1; e.gaze.yaw += lerp(0.20, -0.20, q < 0.86 ? q / 0.86 : 1 - (q - 0.86) / 0.14); e.headPitch += what === 'paper' ? 0.10 : 0.30; e.gaze.pitch -= 0.12 }
  }
}
/** two needles, no hurry */
export const knits = (): Layer => {
  const at = V(), r = V(), l = V(); return (g) => {
    const e = g.e, k = g.k, t = g.T * 8.5, arm = e.kind.arm; e.act.mark('front', 1, at); at.x = 0; at.y -= arm * 0.30; const q = Math.sin(t) * 0.012 * k; g.has('knit', 'chest', { at: [q * 0.4, at.y, at.z], turn: [0.25, 0, q * 1.6] }); r.set(-0.15 * k, at.y + 0.085 * k + q, at.z + 0.01); l.set(0.15 * k, at.y + 0.085 * k - q, at.z + 0.01); g.hold(r, l); if (e.talking <= 0) { e.headPitch += 0.24; e.gaze.pitch -= 0.18 }
  }
}
/** round and round, and every so often, in the interests of everybody, a taste */
export const stirs = (rad = 0.16): Layer => {
  const r = V(), l = V(), m = V(); let taste = 0, next = rnd(6, 14)
  return (g, dt) => {
    const e = g.e, arm = e.kind.arm, k = g.k, talk = e.talking > 0; if (!talk) next -= dt; if (next < 0) { next = rnd(10, 20); taste = 1; g.perf.after(1.5, () => { const good = Math.random() < 0.6; g.perf.feel(good ? 'delighted' : 'disgusted', 1, 1.8); g.perf.do(good ? 'nod' : 'shake') }) } taste = Math.max(0, taste - dt / 2.6)
    const p = 1 - taste, up = taste > 0 ? smooth(0.10, 0.34, p) * smooth(0.80, 0.55, p) : 0, a = g.T * 2.6; e.act.mark('front', -1, r); r.x = -Math.abs(r.x) * 0.55 + Math.cos(a) * rad * k; r.y = clamp((g.top + 0.42) / e.size - e.chestY, -arm * 0.6, arm * 0.5); r.z += Math.sin(a) * rad * k * 0.8; r.lerp(g.lip(-1, 0.20 * k, m), up); e.act.mark('hip', 1, l); g.hold(r, l)
    e.posture.side += Math.cos(a) * 2.4 * (1 - up); if (!talk) e.headPitch += lerp(0.26, 0, up); e.face.mouthful = !talk && up > 0.8 ? 'press' : null
  }
}
/** a small screen, and a very big problem on it */
export const plays = (): Layer => {
  const at = V(), r = V(), l = V(); let bad = rnd(5, 14); return (g, dt) => {
    const e = g.e, k = g.k, arm = e.kind.arm; if ((bad -= dt) < 0) { bad = rnd(9, 20); const won = Math.random() < 0.4; g.perf.feel(won ? 'delighted' : 'disbelief', 1.1, 1.8); g.perf.do(won ? 'bounce' : 'exasperated', { size: 0.7 }) } else if (e.face.emotion === 'neutral') g.perf.feel('concentrating', 0.8)
    const sway = Math.sin(g.T * 1.9) * Math.sin(g.T * 0.7); e.act.mark('front', 1, at); at.x = sway * 0.05; at.y -= arm * 0.20; g.has('game', 'chest', { at: [at.x, at.y, at.z], turn: [0.4, 0, sway * 0.5] }); const j = Math.sin(g.T * 21) * 0.006 * k; r.set(at.x - 0.10 * k, at.y - 0.02 + j, at.z); l.set(at.x + 0.10 * k, at.y - 0.02 - j, at.z); g.hold(r, l); e.posture.side += sway * 9; if (e.talking <= 0) { e.headPitch += 0.30; e.gaze.pitch -= 0.16 }
  }
}
/** on the telephone. It's mostly the other person */
export const phones = (): Layer => {
  const r = V(); let t = rnd(1, 3), on = false; return (g, dt) => {
    const e = g.e; if ((t -= dt) < 0) { on = !on; t = on ? rnd(1, 3.2) : rnd(1.2, 4); if (on) { g.perf.say(choose(['x!', 'x?', 'x\u2026', 'x']), choose(['happy', 'disbelief', 'excited', 'suspicious', 'delighted', 'concern']) as Emotion, 0.9); e.talking = t; g.party?.ears.hum(g, 0.6) } else { g.perf.hush(); if (Math.random() < 0.6) g.perf.do(choose(['nod', 'eyeroll', 'shake'] as Gesture[])) } }
    e.act.mark('ear', -1, r); r.x -= e.act.palm * 1.2; r.y -= e.act.palm * 0.6; g.hold(r, null); e.headRoll += 0.10
  }
}
/** only resting their eyes */
export const dozes = (): Layer => {
  const r = V(), l = V(); let d = rnd(1), wake = 0; return (g, dt) => {
    const e = g.e; g.asleep = wake <= 0 && d > 0.35; if (wake > 0) { wake -= dt; if (wake <= 0) d = 0 } else { d = Math.min(1, d + dt / 14); if (d >= 1 && Math.random() < dt * 0.07) { wake = rnd(1.8, 3); g.perf.do('startle'); g.perf.feel('confused', 1, 1.6) } }
    if (wake <= 0) { const b = Math.sin(g.T * 1.15); g.perf.feel('sleepy', 0.5 + d * 0.7); e.headPitch += smooth(0.1, 0.9, d) * 0.62 + b * 0.05 * d; e.headRoll += smooth(0.3, 1, d) * 0.22; e.posture.chest += d * 7 + b * 2; e.face.mouthful = d > 0.8 ? (b > 0.3 ? 'ah' : 'flat') : null } g.hold(g.rest(-1, r), g.rest(1, l))
  }
}
/** a little for the vegetable, and a little for the other end of the vegetable */
export const waters = (): Layer => {
  const r = V(), l = V(); return (g) => { const e = g.e, arm = e.kind.arm, q = Math.sin(g.T * 0.8), on = smooth(-0.35, 0.1, q); e.act.mark('front', -1, r); r.x += Math.sin(g.T * 0.37) * arm * 0.25; r.y += arm * (0.05 - 0.45 * (1 - on)); r.z += arm * 0.12 * on; g.hold(r, g.rest(1, l)); e.held.forEach(h => { if (h.what === 'can') { h.level = false; h.turn = [-0.25 + 0.75 * on, 0, 0] } }); e.posture.lean += 6 * on; if (e.talking <= 0) e.headPitch += 0.22 }
}
/** hands in their lap, or on the table */
export const waits = (): Layer => { const r = V(), l = V(); return g => { g.hold(g.rest(-1, r), g.rest(1, l)) } }

// ---------------------------------------------------------------- what they do to each other
export type Bit = 'talk' | 'tell' | 'row' | 'quiet' | 'whisper' | 'toast' | 'outside' | 'show' | 'yawn' | 'count' | 'giggle'
const USUAL: Record<Bit, number> = { talk: 2.2, tell: 1.6, row: 1.2, quiet: 0.8, whisper: 0.9, toast: 0.25, outside: 0.5, show: 0.8, yawn: 0.25, count: 0, giggle: 0.5 }
export interface PartyOpts { /** conversations somebody could overhear */ talks?: Line[][]; /** more or less of something than usual */ bits?: Partial<Record<Bit, number>>; /** seconds between one thing and the next */ gap?: [number, number]; /** what there is to see out of the window */ view?: THREE.Vector3; /** what they call out if they catch sight of him */ hello?: [string, Emotion][] }
const DEAF: Ears = { near: 0, say() {}, hum() {}, face: null }

export class Party {
  dir = new Director(); ears: Ears = DEAF; private last: Bit | '' = ''; private talk: (() => Line[]) | null; private hello: (() => [string, Emotion]) | null; /** seconds until they'd be pleased to see him again */ private seen = rnd(2, 6); /** switched off while there's nobody to see */ on = true
  constructor(public all: Guest[], public o: PartyOpts = {}) { for (const g of all) g.party = this; this.talk = o.talks?.length ? bag(o.talks) : null; this.hello = o.hello?.length ? bag(o.hello) : null; void this.dir.run('on', this.go()) }
  get up() { return this.all.filter(g => !g.asleep) }
  update(dt: number) { if (!this.on) return; this.seen -= dt; if (this.ears.face && this.seen < 0 && this.ears.near > 0.25 && this.up.length) { this.seen = rnd(35, 60); void this.dir.run('hi', this.spot(this.ears.face)) } this.dir.update(dt) }
  /** a line of something. Returns how long it takes to say */
  say(g: Guest, text: string, e?: Emotion, act?: Gesture, k = 1) { const secs = 0.35 + text.length * 0.052; g.perf.say(text, e, k); if (act) g.perf.brief(act, { pri: 3 }); g.e.talking = secs; this.ears.say(g, text, secs + 1.2); for (const o of this.up) if (o !== g) o.perf.hear(() => g.face, e); return secs }
  /** the shape of a line, with no words in it: 'x', 'x!', 'x?' or 'x\u2026' */
  mumble(g: Guest, secs: number, how = 'x', e?: Emotion) { g.perf.say(how, e, 1); g.e.talking = secs; this.ears.hum(g, how === 'x!' ? 1 : 0.7); return secs }
  others(...not: Guest[]) { return this.up.filter(g => !not.includes(g)) }
  /** heads go round, but not all at once */
  mind(who: Guest[], o: Guest | THREE.Vector3, secs = 2.5) { for (const g of who) g.perf.after(rnd(0.05, 0.6), () => g.look(o, secs * rnd(0.7, 1.2))) }
  laugh(g: Guest, k = 1) { g.perf.feel('delighted', k, rnd(1.8, 3)); g.perf.do(Math.random() < 0.55 ? 'laugh' : 'stifle', { size: 0.8 + k * 0.3 }); this.ears.hum(g, 0.9) }
  /** towards somebody's ear. + is their own left */
  side(g: Guest, o: Guest) { const y = g.e.root.rotation.y; return (o.face.x - g.face.x) * Math.cos(y) - (o.face.z - g.face.z) * Math.sin(y) > 0 ? 1 : -1 }
  /** whatever they were in the middle of, it can wait this long */
  still(secs: number) { this.dir.cancel('on'); for (const g of this.all) { g.perf.hush(); g.lean = 0; g.cheers = 0; g.e.talking = 0 } void this.dir.run('on', this.rest(secs)) }
  private *rest(secs: number): Script { yield secs; yield* this.go() }
  private *go(): Script { yield rnd(0.2, 3); for (;;) { if (this.up.length) yield BITS[this.pick()](this); else yield 1; for (const g of this.all) { g.perf.hush(); g.lean = 0; g.cheers = 0 } yield rnd(...(this.o.gap ?? [1.2, 4])) } }
  private pick(): Bit {
    const n = this.up.length, kids = this.up.some(g => g.kid), can = (b: Bit) => (b === 'talk' ? !!this.talk && this.ears.near > 0.3 : b === 'quiet' ? true : b === 'outside' ? !!this.o.view : b === 'show' || b === 'giggle' ? kids && n > 1 : b === 'whisper' ? n > 2 : b === 'tell' || b === 'row' || b === 'toast' ? n > 1 : true)
    const L = (Object.keys(USUAL) as Bit[]).filter(b => can(b) && (b !== this.last || b === 'talk')).map(b => [b, this.o.bits?.[b] ?? USUAL[b]] as const), sum = L.reduce((s, x) => s + x[1], 0); let r = rnd(sum); for (const [b, w] of L) if ((r -= w) <= 0) return (this.last = b); return (this.last = 'quiet')
  }
  overheard() { return this.talk ? this.talk() : [] }
  /** somebody's at the window. It's HIM */
  private *spot(at: THREE.Vector3): Script {
    const kids = this.up.filter(g => g.kid), g = kids.length && Math.random() < 0.75 ? choose(kids) : choose(this.up), rest = this.others(g); g.look(at, 3.2); g.perf.feel('delighted', 1, 2.6); yield rnd(0.3, 0.5); if (Math.random() < 0.8) g.perf.do(g.kid ? 'bigwave' : 'wave', { pri: 4 }); if (this.hello) { const [s, e] = this.hello(); this.say(g, s, e) } yield 0.5; for (const o of rest) if (Math.random() < 0.7) o.perf.after(rnd(0, 0.7), () => { o.look(at, rnd(1.2, 2.4)); if (Math.random() < 0.4) o.perf.do(choose(['nod', 'wave', 'tilt'] as Gesture[])) }); yield 2; g.perf.hush()
  }
}

const BITS: Record<Bit, (p: Party) => Script> = {
  /** one of the ones with words in */
  *talk(p) { for (const [i, s, e, g] of p.overheard()) { const who = p.all[i]; if (!who || who.asleep) continue; const secs = p.say(who, s, e, g); yield secs + rnd(0.25, 0.7); who.perf.hush() } },
  /** somebody's telling one. There's always somebody who gets it afterwards */
  *tell(p) {
    const a = choose(p.up), rest = p.others(a), n = 2 + Math.floor(rnd(2)); for (let i = 0; i < n; i++) { const s = rnd(1.1, 2.4); p.mumble(a, s, choose(['x', 'x!', 'x\u2026']), choose(['happy', 'mischievous', 'excited', 'smug'] as Emotion[])); p.mind(rest, a, s + 1); a.look(choose(rest), s); yield s + rnd(0.1, 0.45); if (Math.random() < 0.5) choose(rest).perf.do('nod', { size: 0.8 }) }
    a.perf.feel('delighted', 1, 3); a.perf.brief(choose(['tada', 'palms', 'thisbig'] as Gesture[]), { pri: 3 }); yield 0.35; const slow = rest.length > 1 && Math.random() < 0.5 ? choose(rest) : null; for (const r of rest) if (r !== slow) r.perf.after(rnd(0, 0.5), () => p.laugh(r)); yield rnd(1.5, 2.2)
    if (slow) { slow.look(a, 1.6); slow.perf.feel('confused', 1, 1.4); yield 1.3; p.laugh(slow, 1.3); p.mind(p.others(slow), slow, 1.6); yield 1.8 }
  },
  /** it's about whose turn it is. It's always about whose turn it is */
  *row(p) {
    const a = choose(p.up), b = choose(p.others(a)), rest = p.others(a, b), n = 3 + Math.floor(rnd(4)); a.look(b, n * 1.7); b.look(a, n * 1.7); for (let i = 0; i < n; i++) { const g = i % 2 ? b : a, s = rnd(0.55, 1.35); p.mumble(g, s, Math.random() < 0.7 ? 'x!' : 'x?', choose(['irritated', 'disbelief', 'sarcastic', 'angry'] as Emotion[])); for (const r of rest) r.look(g, s + 0.4); yield s + rnd(0, 0.2); g.perf.hush() }
    const end = Math.random(); if (end < 0.4) { yield 0.6; p.laugh(a); yield 0.4; p.laugh(b); for (const r of rest) r.perf.do('eyeroll'); yield 1.8 } else if (end < 0.75) { b.perf.feel('irritated', 1, 3.4); const f = b.perf.do('fold', { pri: 4 }); b.perf.do('lookaway'); yield 1.4; a.perf.feel('guilty', 0.9, 2); a.perf.do('offer'); yield 1.4; f.stop(); b.perf.feel('relief', 0.8, 2) } else if (rest.length) { const r = choose(rest); p.mumble(r, 0.8, 'x!', 'exhausted'); r.perf.do('facepalm', { pri: 4 }); a.look(r, 1.6); b.look(r, 1.6); yield 0.5; a.perf.feel('innocent', 1, 2); b.perf.feel('innocent', 1, 2); yield 1.6 }
  },
  /** nobody says anything. It's nice, or it isn't */
  *quiet(p) { yield rnd(1.5, 4); if (p.up.length > 1 && Math.random() < 0.6) { const a = choose(p.up), b = choose(p.others(a)); a.look(b, 1.2, true); yield 0.8; b.look(a, 1.4); yield 0.5; a.perf.feel('innocent', 1, 1.6); a.perf.do('lookaway'); yield 1 } },
  /** not for everybody */
  *whisper(p) {
    const a = choose(p.up), b = p.others(a).sort((x, y) => x.face.distanceTo(a.face) - y.face.distanceTo(a.face))[0], c = choose(p.others(a, b)); a.lean = p.side(a, b); b.lean = p.side(b, a) * 0.5; a.look(b, 2.6); a.perf.feel('mischievous', 1, 3); yield 0.5; p.mumble(a, 1.5, 'x\u2026', 'mischievous'); b.look(c, 1.3, true); yield 1.1; a.look(c, 1, true); b.perf.feel('delighted', 0.8, 2); yield 0.6; c.look(b, 2); c.perf.feel('suspicious', 1, 2.4); yield 0.5; a.lean = b.lean = 0; b.perf.do('stifle', { pri: 3 }); a.perf.feel('innocent', 1, 2); a.perf.do('lookaway'); yield 1.6
  },
  /** to whatever it was */
  *toast(p) { const a = choose(p.up); a.cheers = 1; p.mumble(a, 1.2, 'x!', 'proud'); const rest = p.others(a); p.mind(rest, a, 2); let t = 0.5; for (const g of rest) { const w = (t += rnd(0.1, 0.4)); g.perf.after(w, () => { g.cheers = rnd(0.7, 1); g.perf.feel('happy', 1, 2) }) } yield t + 1.3; for (const g of p.up) g.perf.after(rnd(0, 0.4), () => { g.cheers = 0 }); yield 0.8 },
  /** have you SEEN that? */
  *outside(p) { const v = p.o.view!, a = choose(p.up); a.look(v, 3.4); a.perf.feel('amazement', 1, 2.6); yield 0.5; a.perf.do('point', { pri: 3 }); p.mumble(a, 0.8, 'x!', 'amazement'); for (const g of p.others(a)) g.perf.after(rnd(0.2, 1), () => { g.look(v, rnd(1.6, 2.8)); g.perf.feel(choose(['amazement', 'curious', 'bored'] as Emotion[]), 0.8, 2) }); yield 3 },
  /** somebody small has learnt to do something */
  *show(p) {
    const k = choose(p.up.filter(g => g.kid)), big = p.others(k); p.mumble(k, 0.8, 'x!', 'excited'); p.mind(big, k, 3.4); yield 0.7; k.perf.do(choose(['tada', 'bounce', 'pump', 'salute', 'bigwave'] as Gesture[]), { pri: 4 }); k.perf.feel('proud', 1.1, 2.6); yield 1.4; const o = choose(big), r = Math.random()
    if (r < 0.4) { o.perf.do('clap', { pri: 3 }); o.perf.feel('delighted', 0.9, 2); yield 1.4 } else if (r < 0.75) { p.mumble(o, 0.9, 'x!', 'concern'); o.perf.do('point', { pri: 3 }); yield 0.8; k.perf.feel('innocent', 1.1, 2.4); yield 1.4 } else { o.look(k, 1.5, true); yield 0.4; o.perf.do('nod', { size: 0.4 }); yield 0.7; k.perf.feel('disappointed', 1, 2.2); k.perf.do('sigh'); yield 1.6 }
  },
  /** it's catching */
  *yawn(p) { const L = [...p.up].sort(() => Math.random() - 0.5); for (const g of L) { g.perf.do('yawn', { pri: 3 }); g.perf.feel('sleepy', 1, 2.6); yield rnd(0.5, 1.1) } yield 1.4 },
  /** there are always meant to be more of them, or fewer */
  *count(p) { const a = p.up[0], L = p.others(a); a.perf.say('x', 'concentrating', 1); for (const g of L) { a.look(g, 0.8); a.perf.do('point', { pri: 3, tempo: 1.7, size: 0.8 }); a.e.talking = 0.28; p.ears.hum(a, 0.5); yield 0.52 } a.perf.hush(); a.perf.feel('confused', 1.1, 2.2); a.perf.do('scratch', { pri: 4 }); yield 1.7; const k = choose(L); if (k) { k.perf.feel('mischievous', 1, 2); yield 0.7 } },
  /** nobody knows what started it */
  *giggle(p) { const L = p.up.filter(g => g.kid), a = choose(L); a.perf.feel('stifling', 1.1, 2.4); yield 0.8; const L2 = L.filter(g => g !== a); if (L2.length) { const b = choose(L2); b.look(a, 1.6); yield 0.5; b.perf.feel('stifling', 1.1, 1.6); yield 0.7; for (const g of L) p.laugh(g, 1.2) } else p.laugh(a, 1.2); const o = choose(p.others(...L)); if (o) { yield 0.8; o.look(a, 2); o.perf.feel(Math.random() < 0.5 ? 'suspicious' : 'affection', 1, 2.4) } yield 1.8 },
}
