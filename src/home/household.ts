/**
 * Mum, Dad and Nib, and the house they run. Who lives here, where they can sit, how they get upstairs, and when they notice you.
 * What they actually get up to is in family-day.ts; what they say when you ask is in family-talk.ts.
 */
import * as THREE from 'three'
import type { Gesture } from '../acting/clips'
import type { Emotion } from '../acting/expressions'
import { KIN } from '../characters/family'
import type { Ctx, Npc } from '../characters/npc'
import { Director, Script } from '../acting/director'
import { rnd, smooth } from '../core/math'
import type { Game } from '../game'
import { Incidents } from '../life/incidents'
import { Nav } from '../life/nav'
import { House, Pose, Resident, Said, Seat } from '../life/resident'
import type { Perigee } from '../places/perigee'
import { casts } from '../render/shadow'
import { day } from './family-day'
import { moved, six, un } from './six'

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), rad = THREE.MathUtils.degToRad
export const flat = (a: THREE.Vector3, b: THREE.Vector3) => Math.hypot(a.x - b.x, a.z - b.z)
export type Kin = 'mum' | 'dad' | 'nib'
export const LOW = 0.18, HIGH = 3.36

/** a fork, a mouthful, a think, another mouthful */
export const dine = (who: Kin): Pose => {
  const T0 = rnd(6), rest = who === 'dad' ? V(-0.24, -0.20, 0.46) : who === 'mum' ? V(-0.17, -0.16, 0.42) : V(-0.10, 0.02, 0.20), mouth = who === 'dad' ? V(-0.10, 0.22, 0.34) : who === 'mum' ? V(-0.05, 0.20, 0.27) : V(-0.03, 0.17, 0.20), left = who === 'dad' ? V(0.26, -0.20, 0.44) : who === 'mum' ? V(0.18, -0.17, 0.38) : V(0.11, 0, 0.20); let bite = 0, next = rnd(1, 4), chew = 0, T = T0
  return (r, c) => {
    const a = r.a, talk = a.talking > 0; T += c.dt; if (!talk && !r.talking) next -= c.dt; if (next < 0) { bite = 1; next = rnd(3.5, 7.5) } bite = Math.max(0, bite - c.dt / 1.9); const p = 1 - bite, up = bite > 0 ? smooth(0.18, 0.42, p) * smooth(0.82, 0.62, p) : 0; if (p > 0.55 && bite > 0) chew = 1.8; chew = Math.max(0, chew - c.dt)
    const h = rest.clone().lerp(mouth, up); if (talk) h.lerp(rest.clone().add(V(-0.08, 0.20 + Math.sin(c.t * 7) * 0.05, -0.02)), 0.8); a.reach.R = { p: h, w: r.grip, pole: V(-1, -0.5, 0) }; a.reach.L = { p: left.clone().add(V(0, who === 'nib' && Math.sin(T * 0.5) > 0.7 ? Math.abs(Math.sin(T * 11)) * 0.09 : 0, 0)), w: r.grip, pole: V(1, -0.5, 0) }
    a.headPitch += 0.16 * up; if (who === 'nib') a.posture.side += Math.sin(T * 1.7) * 3; a.face.mouthful = talk ? null : up > 0.6 ? 'ah' : chew > 0 ? (Math.sin(chew * 14) > 0 ? 'mm' : 'flat') : null
  }
}

export class Household {
  nav!: Nav; house!: House; mum: Resident; dad: Resident; nib: Resident; inc!: Incidents; dir = new Director(); private pushT = new Map<Resident, number>()
  /** how long they've been up, in seconds */ T = 0; /** props out of the drawer */ bit!: (n: string) => THREE.Object3D; /** Dad's glasses */ specs!: THREE.Object3D; /** where they are: up there, on his nose, or in his pocket */ specsAt: 'up' | 'on' | 'pocket' = 'pocket'
  /** things that only need saying once */ told = new Set<string>(); /** he can't find them */ lost = false; /** Ham's about to say something about it */ telling = false; /** somebody ate it, and when */ sandwich = 0
  tellHim = () => {}; team = () => {}; private waits: { t: number; f: () => void }[] = []
  /** in a bit */ later(t: number, f: () => void) { this.waits.push({ t, f }) }
  /** a script, worked by hand a frame at a time, by somebody who's doing something else as well */
  also(s: Script, done = () => {}) { const d = new Director(); let over = false; void d.run('also', s).then(ok => { over = true; if (ok) done() }); return Object.assign((dt: number) => { d.update(dt); return over }, { stop: () => d.cancel() }) }
  /** get somebody else to do their part of it, on their own two feet. Ask again to find out whether they've finished */
  ask(r: Resident, s: Script) { let over = false; r.hold = false; void r.instead(s, false).then(() => { over = true }); return () => over }
  leave() { this.dir.cancel(); this.inc?.stop() }
  /** told when Ham comes and goes */ onCome: ((from: 'out' | 'up', away: number) => void)[] = []; onGo: ((to: 'out' | 'up') => void)[] = []; private was: 'out' | 'up' | 'down' | null = null; private since = 0; /** every so often */ private each: ((dt: number) => void)[] = []
  constructor(public g: Game, public L: Perigee) {
    this.mum = new Resident(KIN.mum, 0.25, 1.8, { size: 1.22, pad: 0.09, pace: 1.35, headH: 1.7, hello: 'nod' }); this.dad = new Resident(KIN.dad, 0.33, 1.8, { size: 1.32, pad: 0.085, pace: 1.0, headH: 1.7, hello: 'nod' }); this.nib = new Resident(KIN.nib, 0.17, 0.85, { size: 0.52, pad: 0.06, pace: 1.5, headH: 0.75, hello: 'bounce' })
  }
  get all() { return [this.mum, this.dad, this.nib] }
  /** and everybody who's in and on their feet, whoever they belong to */ up() { const L = this.L; return [...this.all, L.street?.early, L.guests?.plunk, L.guests?.iris].filter(r => r && !r.away && !r.seated && this.within(r.pos)).map(r => r!.pos) }
  at(n: string, r = 0, u = 0, f = 0) { const T = this.L.town, y = T.yaw(n); return T.at(n).add(V(Math.cos(y) * r + Math.sin(y) * f, u, -Math.sin(y) * r + Math.cos(y) * f)) }
  always(f: (dt: number) => void) { this.each.push(f) }

  /** the walls are up; find the way about before anybody's standing in it */
  build() {
    const { g, L } = this, T = L.town, col = T.col, P = g.player; this.nav = new Nav(col, [-18.9 + moved.x, -1.7 + moved.z, 13.4, 12], [LOW, HIGH], t => !!t?.startsWith('gate'), 0.25, 0.2)
    const S = T.at('homeseat').setY(LOW).add(V(1.6, 0, 0)), on = (deg: number, r: number) => V(S.x - r * Math.sin(rad(deg)), LOW, S.z - r * Math.cos(rad(deg))), seats = new Map<string, Seat>()
    const sofa = (id: string, deg: number, r: number, h: number, end: number) => { const e = end ? 170 : 11, n = 5; seats.set(id, { id, p: on(deg, r), yaw: rad(deg), h, front: on(end ? 194 : -14, 1.55), by: null, mid: S, along: Array.from({ length: n + 1 }, (_, i) => on(e + ((deg - e) * i) / n, r)) }) }
    sofa('dad', 60, 1.50, 0.46, 0); sofa('nib', 121, 1.46, 0.62, 1); sofa('mum', 32, 1.52, 0.46, 0); seats.get('dad')!.past = [seats.get('mum')!]
    const seat = (id: string, p: THREE.Vector3, yaw: number, h: number, out: number, side = 0) => { p = p.clone(); const fl = p.y > 2.6 ? HIGH : LOW; p.y = fl; seats.set(id, { id, p, yaw, h, front: p.clone().add(V(Math.sin(yaw) * out + Math.cos(yaw) * side, 0, Math.cos(yaw) * out - Math.sin(yaw) * side)), by: null }) }
    const tv = T.at('tv6'), ts = T.at('tvspot'); seat('tv', ts, Math.atan2(tv.x - ts.x, tv.z - ts.z), 0.11, 0, -0.62); seat('den', T.at('den'), T.yaw('den'), 0.14, 1.05); [5.4, 6.2, 7.0].forEach((z, i) => seat('stool' + i, six(-14.1, LOW, z), -Math.PI / 2, 0.62, -0.55)); seat('bean', T.at('homebean'), T.yaw('homebean'), 0.40, 0.62, -0.5)
    // --- and for whoever's come round
    { const c = T.at('homecush'), t = T.at('playtv'), b = T.at('bed'), s = T.at('bedside'); seat('cush', c, Math.atan2(t.x - c.x, t.z - c.z), 0.10, 0.15, -0.75); seat('bedge', b.clone().lerp(s, 0.76).setY(s.y), T.yaw('bedside'), b.y - s.y, 0.62) }
    const line = [six(-12.72, LOW, -0.1), six(-13.0, LOW, -0.1), six(-17.0, HIGH, -0.1), six(-17.55, HIGH, -0.1)], quiet = () => g.mode === 'title' || g.place !== L
    this.house = { T, nav: this.nav, seats, folk: [], you: () => P.pos, stairs: { line, level: y => (y > 1.8 ? 1 : 0) }, sound: (k, p) => { if (!quiet() && p.distanceTo(P.pos) < 13) g.sound.act(k, p) }, beside: () => null,
      line: (r, s, e, k) => (this.hears(r) ? g.stage.line(r.perf!, s, e, k) : 0.4 + s.length * 0.035) }
    for (const r of this.all) { r.join(this.house); r.perf!.turn = 0.8 } this.mum.keys.add('front6'); this.mum.sorries = ['Mind out, love.', 'Coming through. Hot. It isn\u2019t hot.', 'You\u2019re in the way, but nicely.']; this.dad.sorries = ['Ah. After you. No? After me.', 'Breathe in, son.', 'We\u2019re dancing.']; this.nib.sorries = ['MOVE.', 'Beep.', 'You\u2019re a wall.']
    this.mum.hellos = ['Hello, love.', 'Shoes, please.', 'Is that MY good bowl?', 'You all right, love?']; this.dad.hellos = ['Son.', 'Ah. You.', 'All right down there?', '*hums, content*']; this.nib.hellos = ['Boo.', 'I saw you first.', 'My turn.', 'You\u2019re it. \u2026We\u2019re not playing.']
  }
  /** once the props are in */
  begin(bit: (n: string) => THREE.Object3D) {
    this.bit = n => { const o = bit(n); casts(o); return o }; this.specs = this.bit('specs'); this.dad.a.bones.head.add(this.specs); this.wear('pocket'); day(this)
    const P = this.g.player; this.inc = new Incidents(this.jobs, () => { const f = this.g.rig.forward(); return { p: P.pos, yaw: Math.atan2(f.x, f.z), busy: this.g.mode !== 'play' || !this.near } }, this.L.street.bonds); this.inc.quiet = 40
    this.dad.seatAt('dad'); this.nib.seatAt('nib'); const k = this.at('homekitchen'); this.mum.put(k.x, LOW, k.z, this.L.town.yaw('homekitchen')); for (const r of this.all) { r.sync(); r.begin() }
  } jobs: import('../life/incidents').Incident[] = []
  wear(s: 'up' | 'on' | 'pocket') { this.specsAt = s; const o = this.specs; o.visible = s !== 'pocket'; o.position.set(0, s === 'up' ? 0.375 : 0.175, s === 'up' ? 0.045 : 0.155); o.rotation.set(s === 'up' ? -0.95 : 0, 0, 0) }

  // ---------------------------------------------------------------- who can hear what
  /** is Ham about? */ get near() { const p = un(this.g.player.pos); return p.x < -5 && p.x > -20 && p.z > -4 && p.z < 12 }
  get in() { return this.L.home.in } within(q: THREE.Vector3) { const p = un(q); return p.x < -9.4 && p.x > -19 && p.z > -1.6 && p.z < 10.6 }
  hears(r: Npc) { const p = this.g.player.pos; return this.g.mode !== 'title' && this.g.place === this.L && r.a.root.visible && Math.abs(r.pos.y - p.y) < 2 && r.near < (this.in ? 12 : 6.5) }
  /** say it where it can be heard: across the room, or up the stairs */
  *say(r: Resident, s: string, e?: Emotion, loud = false, g?: Gesture): Script {
    r.greet();     if (g && r.a.act.idle) r.perf!.brief(g); if (loud && this.in && !this.hears(r)) { this.g.ui.shout(r.card.name, s.toUpperCase(), r.card.colour); yield 0.6 + s.length * 0.05 } else yield this.house.line(r, s, e); r.perf!.hush(); yield 0.25
  }
  /** one of them, to whoever's come round: to their face, or through a wall */
  *aside(k: Kin, to: Npc, s: string, e?: Emotion): Script { yield () => this.g.mode === 'play' || this.g.mode === 'yoo' || !this.in; const r = this.L.cast[k]; if (this.hears(r) && r.free && flat(r.pos, to.pos) < 7) { r.perf!.look(() => to.head().add(V(0, 0.15, 0)), 2.4); yield this.house.line(r, s, e) + 0.3; r.perf!.hush() } else if (this.in) { this.L.home.voice(k, s.toUpperCase()); yield 1.3 + s.length * 0.05 } else yield 0.4 }
  /** a few words between people who are already near each other. If one of them is the one doing the asking, say so: holding still would stop the very script that's talking */
  *swap(a: Resident, b: Resident, L: Said[], own?: Resident): Script {
    const A = a.perf!, B = b.perf!, q = [a, b]; if (!a.free || !b.free) return; a.greet(); b.greet(); const h = (n: Resident) => () => n.head().add(V(0, 0.1, 0)); try { for (const r of q) if (r !== own) r.hold = true; A.free = B.free = false; A.look(h(b)); B.look(h(a)); yield 0.35
      for (const [i, t, e, g] of L) { const s = q[i], o = q[1 - i]; const n = this.house.line(s, t, e); if (g && s.a.act.idle) s.perf!.brief(g); yield n + 0.1; s.perf!.hush(); if (Math.random() < o.perf!.p.hears.nod && o.a.act.idle) o.perf!.do('nod', { size: 0.6 }); yield rnd(0.35, 0.85) }
    } finally { for (const r of q) { if (r !== own) r.hold = false; const p = r.perf!; p.free = true; p.hush(); p.unlook(); p.settle() } }
  }
  /** Ham wants a word: whatever that was, it can wait */
  interrupt(n: Npc) { if (!(this.all as Npc[]).includes(n) || !this.inc) return; this.dir.cancel(); this.telling = n === this.dad && this.lost; this.caught = n === this.nib && this.inc.now?.id === 'heist'; this.inc.stop(n) } /** in the act */ caught = false

  // ---------------------------------------------------------------- every frame
  update(x: Ctx) {
    const dt = x.dt, g = this.g, P = g.player; if (g.mode === 'title') return; this.T += dt; if (g.mode === 'play') this.dir.update(dt); this.inc.update(dt); for (const f of this.each) f(dt); for (const w of this.waits) if ((w.t -= dt) <= 0) w.f(); this.waits = this.waits.filter(w => w.t > 0)
    // nobody ought to be trapped in a doorway by their own mother
    for (const r of this.all) { if (r.climbing || r.away) continue; const d = flat(r.pos, P.pos), same = Math.abs(r.pos.y - P.pos.y) < 1, push = same && d < r.radius + 0.42 && g.mode === 'play' && !P.seated && g.input.move.length() > 0.3; let t = this.pushT.get(r) ?? 0; t = push ? t + dt : d > r.radius + 0.5 || !same ? 0 : Math.max(0, t - dt * 0.2); this.pushT.set(r, t); r.solid.off = !!r.seat || t > 0.45 }
    // coming and going
    const inside = this.in, now = !inside ? 'out' : P.pos.y > 2.6 ? 'up' : P.pos.y < 0.9 ? 'down' : this.was; this.since += dt; if (now !== this.was) { const w = this.was, s = this.since; this.was = now; this.since = 0; if (w && g.mode === 'play') { if (now === 'down') for (const f of this.onCome) f(w as 'out' | 'up', s); else if (w === 'down') for (const f of this.onGo) f(now as 'out' | 'up') } }
  }
}
