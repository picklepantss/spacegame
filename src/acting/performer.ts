/** One person's acting: what they look at, how they talk with their hands, how they listen, what they do when nobody is watching. */
import * as THREE from 'three'
import { choose, clamp, damp, rnd, wrap } from '../core/math'
import type { Biped } from '../characters/actor'
import { Playing } from './body'
import { CLIPS, Gesture } from './clips'
import type { Emotion } from './expressions'
import type { Gait } from './profiles'
import type { Fx } from './fx'
import { profile, Profile } from './profiles'

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z)
export type Target = THREE.Vector3 | (() => THREE.Vector3 | null) | null
/** what a feeling does to somebody's walk: added to how they usually go */
const WALK: Partial<Record<Emotion, Partial<Gait>>> = {
  sad: { stoop: 11, bounce: -0.5, swing: -0.5, nod: 0.5, lift: -0.2 }, disappointed: { stoop: 9, bounce: -0.45, swing: -0.45, lift: -0.15 }, exhausted: { stoop: 13, lean: 5, bounce: -0.3, swing: -0.6, sway: 0.9, lift: -0.25 }, sleepy: { stoop: 8, sway: 1.1, swing: -0.5, bounce: -0.3, lift: -0.2 }, bored: { stoop: 5, swing: -0.3, bounce: -0.3 },
  happy: { bounce: 0.3, swing: 0.15 }, delighted: { bounce: 1.0, swing: 0.5, lift: 0.3, stoop: -5, sway: 0.4 }, excited: { bounce: 1.3, swing: 0.5, lift: 0.4, stoop: -5 }, relief: { stoop: -3, sway: 0.3 }, proud: { stoop: -9, swing: 0.4, sway: 0.4, nod: -0.5, out: 5 }, smug: { stoop: -8, sway: 0.8, swing: 0.2, out: 4 }, mischievous: { stoop: 7, lift: 0.5, swing: -0.4, bounce: 0.4 },
  angry: { lean: 7, swing: 0.6, bounce: 0.3, bend: 22, stoop: 2, lift: 0.2 }, irritated: { lean: 4, swing: 0.35, bend: 14 }, nervous: { stoop: 6, bend: 24, swing: -0.4, wide: -0.01 }, embarrassed: { stoop: 9, bend: 16, swing: -0.5, bounce: -0.3 }, panicked: { lean: 9, out: 26, bend: 30, bounce: 0.8, lift: 0.5 }, frightened: { stoop: 8, bend: 30, out: 6 }, innocent: { bounce: 0.7, stoop: -6, swing: 0.2 }, curious: { lean: 3, stoop: 3 },
}
const point = (t: Target) => (typeof t === 'function' ? t() : t)

export class Performer {
  p: Profile; private usual!: Gait; fx: Fx | null = null; /** sounds: scrape, land, stomp, clap */ cue: (what: string, at: THREE.Vector3) => void = () => {}
  /** what they would look at if nothing better came along, and how much it matters (0..1) */ focus: Target = null; care = 0
  /** false while a scene is directing them */ free = true; /** let them fidget */ fidget = true
  /** how far the head will turn; on a stage it stops short, and the eyes go the rest of the way, so the audience keeps the face */ turn = 1.2
  private hold: { t: Target; left: number; eyes: boolean }[] = []; private lag = 0; private aimY = 0; private aimP = 0; private lastY = 0; private w = 0; private beatT = 0.3; private idleT = 5; private lastIdle = ''; private stray = 0; private strayAt = V(); private speech: { loud: boolean; ask: boolean; trail: boolean; first: boolean } | null = null; private later: { t: number; f: () => void }[] = []
  constructor(public b: Biped, id: string) {
    this.p = profile(id); const a = b.act; a.clips = CLIPS; a.manner = { ...this.p.manner }; Object.assign(b.gait, this.p.gait); this.usual = { ...b.gait }; if (this.p.stride) b.walkStride = this.p.stride; b.face.own = this.p.own; b.face.volume = this.p.volume; this.idleT = rnd(...this.p.idleEvery)
    a.onCue = (w, p) => { const S = 'foot' + (p.side > 0 ? 'L' : 'R'), at = b.bones[S] ? b.bonePos(S) : b.root.position.clone(); if (w === 'land') this.fx?.dust(b.root.position.clone(), 5, 0.07); if (w === 'stomp') this.fx?.dust(at, 4, 0.06); this.cue(w, at) }; this.settle()
  }
  /** back to how they usually are */
  settle(speed = 0.7) { const [e, k] = this.p.rest; if (k > 0) { this.b.face.feel(e, k); } else this.b.face.calm(speed) }
  feel(e: Emotion, k = 1, secs?: number) { this.b.face.feel(e, k); if (secs) this.after(secs, () => { if (this.b.face.emotion === e) this.settle() }); return this }
  do(g: Gesture, o: Parameters<Biped['act']['play']>[1] = {}): Playing { return this.b.act.play(g, o) }
  /** the same, in passing: something that would otherwise go on for ever stops after a bit */
  brief(g: Gesture, o: Parameters<Biped['act']['play']>[1] = {}): Playing { const c = this.do(g, o); if (CLIPS[g].loop) this.after(rnd(1.1, 1.9), () => c.stop()); return c }
  stop(g?: Gesture) { this.b.act.stop(g); return this }
  after(t: number, f: () => void) { this.later.push({ t, f }) }
  /** look at something until told otherwise (or for a while). Eyes only, if they'd rather not be caught */
  look(t: Target, secs = Infinity, eyes = false) { this.hold = this.hold.filter(h => h.left < 900 && secs < 900); this.hold.push({ t, left: secs, eyes }); return this }
  glance(t: Target, secs = 0.7) { return this.look(t, secs, true) }
  unlook() { this.hold = []; return this }
  blink(slow = 0.17) { this.b.face.blinkNow(slow); return this }

  /** a line is about to be spoken: pick a face and start the hands */
  say(text: string, e?: Emotion, k = 0.9) {
    this.speech = { loud: /!|[A-Z]{4,}/.test(text), ask: /\?/.test(text), trail: /\u2026|\.\.\./.test(text), first: true }; this.beatT = rnd(0.08, 0.3); if (e) this.b.face.feel(e, k); this.stray = 0
  }
  hush() { this.speech = null }
  /** the line has got as far as this. Sentences turn corners, and so do faces */
  punct(c: string) {
    const b = this.b; if (!this.speech) return; if (c === '\u2026') { this.glance(() => b.bonePos('head').add(V(Math.sin(b.root.rotation.y + this.p.manner.hand * 0.9) * 3, 0.9, Math.cos(b.root.rotation.y + this.p.manner.hand * 0.9) * 3)), 0.7); this.stray = 0 } else if (c === '!') { if (b.act.idle && Math.random() < 0.5) this.do('nod', { size: 0.7, tempo: 1.3 }) } else if (c === '?') { b.headRoll = 0; if (b.act.idle && Math.random() < 0.6) this.do('tilt', { size: 0.6 }) } else if (c === '.' && Math.random() < 0.5) this.blink(0.2)
  }
  /** a moment to work out what to say. Returns how long it takes them */
  ponder() { const b = this.b, up = Math.random() < 0.6, y = b.root.rotation.y + this.p.manner.hand * rnd(0.5, 1), secs = clamp(0.62 / this.p.manner.tempo, 0.42, 0.85) * rnd(0.85, 1.15); this.look(() => b.bonePos('head').add(V(Math.sin(y) * 3, up ? 1.3 : -0.8, Math.cos(y) * 3)), secs * 0.85, true); if (b.act.idle && secs > 0.55 && Math.random() < 0.35) this.do('think', { size: 0.8 }); b.face.feel('concentrating', 0.55, secs + 0.1); return secs }
  /** somebody else said something: look at them, and let it land */
  hear(from: Target, e?: Emotion) {
    this.look(from, rnd(1.8, 3)); const H = this.p.hears, wait = rnd(0.35, 0.8); if (this.speech || !this.b.act.idle) return
    this.after(wait, () => { if (this.speech || !this.free) return; const r = Math.random(); if (e === 'delighted' || e === 'mischievous') this.feel(H.laughs, 0.7, 2.6); else if (e === 'curious' || e === 'confused') { if (r < H.tilt) this.do('tilt', { size: 0.7 }) } else if (e === 'sad' || e === 'disappointed') this.feel('concern', 0.7, 2.6); else if (e === 'shocked') this.feel('shocked', 0.5, 1.6); else if (r < H.nod) this.do('nod', { size: 0.7 }) })
  }
  /** that made no sense at all */
  odd() { this.feel(this.p.hears.oddFeel, 1, 2.6); this.after(0.5, () => this.brief(this.p.hears.odd)) }

  /** call before the rig updates. moving: on their feet and going somewhere */
  update(dt: number, moving = false) {
    const b = this.b; for (const l of this.later) l.t -= dt; const due = this.later.filter(l => l.t <= 0); if (due.length) { this.later = this.later.filter(l => l.t > 0); for (const l of due) l.f() }
    { const G = b.gait, U = this.usual, m = WALK[b.face.emotion], k = Math.min(1, b.face.amount), f = 1 - Math.exp(-3 * dt); for (const q in U) { const g = q as keyof Gait, to = U[g] + (m?.[g] ?? 0) * k; G[g] += (to - G[g]) * f } }
    // --- hands while talking
    if (this.speech && b.talking <= 0) { this.beatT -= dt * 0.25 } else if (this.speech) { this.beatT -= dt; if (this.beatT < 0) { const s = this.speech, L = s.first && s.loud ? this.p.loud : s.first && s.ask ? this.p.ask : s.trail && !s.first ? this.p.trail : this.p.talk; let g = choose(L); if (b.act.busy.L && b.act.busy.R && !CLIPS[g].handsFree) g = 'nod'; if (b.act.idle) this.brief(g, { size: s.loud ? 1.1 : 0.9 }); s.first = false; this.beatT = rnd(...this.p.beat) } }
    // --- small habits
    if (this.free && this.fidget && !this.speech && !moving && b.act.idle && b.sit < 0.5) { this.idleT -= dt; if (this.idleT < 0) { this.idleT = rnd(...this.p.idleEvery); const I = this.p.idle.filter(i => i[0] !== this.lastIdle), n = I.reduce((s, i) => s + i[2], 0); let r = rnd(n); for (const [g, e, w] of I) if ((r -= w) <= 0) { this.lastIdle = g; const c = this.do(g); if (CLIPS[g].loop) this.after(rnd(2.5, 5), () => c.stop()); if (e) this.feel(e, 0.8, c.clip.dur / c.tempo + 0.6); break } } }
    // --- where to look
    for (const h of this.hold) h.left -= dt; this.hold = this.hold.filter(h => h.left > 0); const top = this.hold[this.hold.length - 1]; let t = top ? point(top.t) : null, eyes = top?.eyes ?? false, want = t ? 1 : 0; if (!t) { t = point(this.focus); want = t ? this.care : 0; eyes = false }
    // nobody stares without a break
    if (t && !top && this.free) { this.stray -= dt; if (this.stray < -rnd(2, 5) / Math.max(0.05, this.p.gaze.stray * 4)) { this.stray = rnd(...this.p.gaze.away); const y = b.root.rotation.y + rnd(-1, 1); this.strayAt.copy(b.root.position).add(V(Math.sin(y) * 4, rnd(0.4, 2.2), Math.cos(y) * 4)) } if (this.stray > 0) { t = this.strayAt; eyes = true } }
    this.w = damp(this.w, want, want > this.w ? 9 : 4, dt); if (this.w < 0.01) { this.aimY = damp(this.aimY, b.headYaw, 8, dt); this.aimP = damp(this.aimP, b.headPitch, 8, dt); return }
    if (t) {
      const h = b.bonePos('head').add(V(0, 0.12, 0)), dx = t.x - h.x, dz = t.z - h.z; let y = wrap(Math.atan2(dx, dz) - b.root.rotation.y); const p = clamp(-Math.atan2(t.y - h.y, Math.max(0.35, Math.hypot(dx, dz))), -0.8, 0.8); if (Math.abs(y) > 2.5) y = Math.sign(this.lastY || y) * 1.5; y = clamp(y, -1.7, 1.7)
      if (Math.abs(y - this.lastY) > 0.28) { this.lag = this.p.gaze.lag * rnd(0.8, 1.3); if (Math.abs(y - this.lastY) > 0.6 && Math.random() < 0.6) b.blinkNow() } this.lastY = y; this.lag -= dt
      // the eyes are already there; the head decides whether it's worth coming too
      if (this.lag < 0 && !eyes) { const s = Math.abs(y) < 0.22 ? 0.4 : 0.80; this.aimY = damp(this.aimY, clamp(y * s, -this.turn, this.turn), 11, dt); this.aimP = damp(this.aimP, clamp(p * 0.62, -0.6, 0.6), 11, dt) }
      const [hy, hp] = b.headNow, E = this.turn < 1 ? 0.40 : 0.62; // pupils never slide right out of sight
      b.headYaw = b.headYaw * (1 - this.w) + this.aimY * this.w; b.headPitch = b.headPitch * (1 - this.w) + this.aimP * this.w; b.gaze.yaw = b.gaze.yaw * (1 - this.w) + clamp(y - hy - b.act.out.hy, -E, E) * this.w; b.gaze.pitch = b.gaze.pitch * (1 - this.w) - clamp(p - hp - b.act.out.hp, -0.55, 0.55) * this.w
    }
  }
}
