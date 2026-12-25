/**
 * Somebody with an evening of their own. They decide what to do next, walk there, wait for the lift like everybody else, sit down, carry things,
 * stop for a chat, and carry on. Nothing here knows about any particular person: that's what errands and profiles are for.
 */
import * as THREE from 'three'
import { Director, Script } from '../acting/director'
import type { Emotion } from '../acting/expressions'
import type { Gesture } from '../acting/clips'
import { face } from '../acting/scenes'
import { Biped } from '../characters/actor'
import { Card, Ctx, Npc } from '../characters/npc'
import { clamp, damp, dampAngle, rnd, smooth, wrap } from '../core/math'
import type { Town } from '../world/town'
import type { Lift } from '../world/lift'
import type { Nav } from './nav'

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z)
const flat = (a: THREE.Vector3, b: THREE.Vector3) => Math.hypot(a.x - b.x, a.z - b.z)
/** a place to sit. p: middle of the cushion, at floor height; h: how high the cushion is */
export interface Seat { id: string; p: THREE.Vector3; yaw: number; h: number; front: THREE.Vector3; by: unknown; /** on a long sofa: where you sit down, and the way along it to your own place */ along?: THREE.Vector3[]; /** what everybody on it is facing */ mid?: THREE.Vector3; /** whose knees are in the way */ past?: Seat[] }
/** one thing somebody might get up and do */
export interface Errand { id: string; /** how much they'd like to, right now. 0: no */ want: () => number; /** seconds before it crosses their mind again */ rest?: number; run: () => Script }
/** a line of small talk: who says it (0 or 1), what, how they feel, what their hands do */
export type Said = [0 | 1, string, Emotion?, Gesture?]
/** what a building gives the people who live in it */
export interface House {
  T: Town; nav: Nav; /** not every street has one */ lift?: Lift; /** from the bottom step to the top one */ stairs?: { line: THREE.Vector3[]; level: (y: number) => number }; seats: Map<string, Seat>; folk: Resident[]; you: () => THREE.Vector3; /** somebody says something out loud; returns how long it takes */ line: (r: Resident, text: string, e?: Emotion, k?: number) => number; sound: (what: string, at: THREE.Vector3) => void; /** a good place to walk alongside: near, and not in front of anybody's camera */ beside: (r: Resident) => THREE.Vector3 | null; /** a quicker way to catch up with somebody, if there is one */ shortcut?: (r: Resident, you: THREE.Vector3) => Script | null
}
/** how to get somewhere */
export interface Way { pace?: number; near?: number; until?: () => boolean; /** in company: wait up for them */ with?: () => THREE.Vector3; /** what to do about it when they dawdle */ call?: () => void; /** won't press the button */ shy?: boolean; /** straight up the stairs behind them, no waiting */ tail?: boolean; /** once everybody's in */ aboard?: () => void }
/** what the hands are doing, if they're holding something */
export type Pose = (r: Resident, c: Ctx) => void
const hands = (r: Resident, l: THREE.Vector3 | null, q: THREE.Vector3 | null) => { if (l) r.a.reach.L = { p: l, w: r.grip, pole: V(1, -0.8, -0.2) }; if (q) r.a.reach.R = { p: q, w: r.grip, pole: V(-1, -0.8, -0.2) } }
export const POSE = {
  /** both thumbs, no eye contact */ game: (k = 1): Pose => (r, c) => { const s = r.size, j = Math.sin(c.t * 13 + r.pos.x * 9) * 0.006, u = r.a.talking > 0 ? 0 : 1; hands(r, V(0.10 * s, -0.10 * s + j, 0.27 * s), V(-0.10 * s, -0.10 * s - j, 0.27 * s)); r.a.headPitch = damp(r.a.headPitch, 0.34 * u, 6, c.dt); r.a.posture.chest = 9; r.a.posture.neck = 6; r.a.posture.side = Math.sin(c.t * 0.9) * 2 * k },
  /** a box, held against the chest */ box: (w = 0.21, y = -0.10): Pose => r => { const s = r.size; hands(r, V(w + 0.01, y * s, 0.27 * s), V(-w - 0.01, y * s, 0.27 * s)); r.a.posture.lean = -3 },
  /** something warm, and now and then a sip */ mug: (): Pose => (r, c) => { const s = r.size, w = (c.t * 0.13 + r.pos.x) % 1, up = r.a.talking > 0 ? 0 : smooth(0.70, 0.78, w) * smooth(0.96, 0.88, w); hands(r, null, V(-0.13 * s, -0.09 * s, 0.24 * s).lerp(V(-0.03, 0.19 * s, 0.22 * s), up)); r.a.headPitch -= 0.16 * up; r.a.face.mouthful = up > 0.85 ? 'oh' : null },
  /** round and round, gently */ stir: (): Pose => (r, c) => { const s = r.size, k = c.t * 2.1; hands(r, r.a.talking > 0 ? null : V(0.20 * s, -0.16 * s, 0.24 * s), V(-0.13 * s + Math.cos(k) * 0.05, -0.05 * s, 0.33 * s + Math.sin(k) * 0.04)); if (!r.talking) r.a.headPitch = 0.3; r.a.posture.lean = 3 },
}

export class Resident extends Npc<Biped> {
  H!: House; day = new Director(); errands: Errand[] = []; /** doors they may open */ keys = new Set<string>(); pace = 1.35; /** how much quicker than most they catch up with somebody */ haste = 1; /** compared with somebody Ham's size */ size = 1; /** how far their middle sits above a cushion */ pad = 0.075
  what = ''; grip = 0; pose: Pose | null = null; private carried: THREE.Object3D | null = null; private last = new Map<string, number>(); private clock = rnd(100); private speed = 0; private moved = false; private ctx!: Ctx; seat: Seat | null = null; private sitK = 0; private up = false; private faceTo: number | null = null; private greeted = -99; private sorry = -99; /** what they say as you go by */ hellos: string[] = []; hello: Gesture = 'nod'; riding = false; lostT = 0; /** how long somebody's been in the way, and until when to just shuffle past them */ private wedged = 0; private shuffle = 0
  constructor(card: Card, radius = 0.27, height = 1.6, o: Partial<Pick<Resident, 'size' | 'pad' | 'pace' | 'headH' | 'hello'>> = {}) { super(card, new Biped(), radius, height); Object.assign(this, o); this.lookRange = 5; this.barkRange = 6 }
  join(H: House) { this.H = H; H.folk.push(this); const P = this.personality(); P.fidget = true; return this }
  get now() { return this.clock }
  /** close enough to be worth making a fuss for */
  get seen() { return !this.away && this.near < 16 && Math.abs(this.pos.y - this.H.you().y) < 3 }
  get level() { return this.H.lift?.level(this.pos.y) ?? this.H.stairs?.level(this.pos.y) ?? 0 }
  get free() { return !this.away && !this.talking && !this.hold && !this.riding && this.perf!.free }

  // ---------------------------------------------------------------- the day
  /** get on with it */
  begin() { void this.day.run('day', this.life()); return this }
  /** drop everything and do this instead; afterwards, back to the evening */
  instead(s: Script, then = true) { this.day.cancel(); return this.day.run('now', s).then(ok => { if (ok && then && !this.day.busy) this.begin(); return ok }) }
  private *life(): Script {
    for (;;) {
      const L = this.errands.map(e => ({ e, w: this.clock - (this.last.get(e.id) ?? -1e4) < (e.rest ?? 20) ? 0 : e.want() })), n = L.reduce((s, x) => s + x.w, 0); let r = rnd(n), pick = L.find(x => (r -= x.w) < 0 && x.w > 0)
      if (!pick) { this.what = 'idle'; yield rnd(1.5, 4); continue } this.what = pick.e.id; yield pick.e.run(); this.last.set(pick.e.id, this.clock); this.put_down(); yield rnd(0.4, 1.6)
    }
  }
  // ---------------------------------------------------------------- moving
  /** walk to a spot on this storey. Finishes on arrival, or when there turns out to be no way there */
  stroll(to: THREE.Vector3, o: Way = {}) {
    let P: THREE.Vector3[] | null = null, i = 1, stuck = 0, tries = 0, lag = false, beck = 1.5, round = 0, side = 1
    return (dt: number): boolean => {
      if (this.sitK > 0) { this.rise(); return false } if (o.until?.()) return true; const c = this.ctx, p = this.pos
      if (!P) { P = this.H.nav.path(p, to, tries || this.wedged > 0.6 ? c.movers.filter(m => Math.abs(m.p.y - p.y) < 1.2 && flat(m.p, p) < 3) : []); i = 1; if (!P) { this.lostT++; return true } }
      while (i < P.length - 1 && flat(p, P[i]) < 0.36) i++; const aim = P[i], end = i === P.length - 1, D = flat(p, aim), near = o.near ?? 0.09; if ((end && D < near) || (o.near && flat(p, to) < near && Math.abs(this.H.nav.floor(to) - p.y) < 1)) return true
      let want = o.pace ?? this.pace; if (end) want = Math.min(want, 0.3 + (D - near) * 1.7); if (o.with) { const w = o.with(), g = flat(w, p), slow = Math.abs(w.y - p.y) > 1.5 ? 1 : g; lag = slow > (lag ? 2.6 : 4.4); if (lag) { want = 0; this.faceTo = Math.atan2(w.x - p.x, w.z - p.z); beck -= dt; if (beck < 0) { beck = rnd(5, 9); this.perf!.look(o.with, 3); if (this.a.act.idle) this.perf!.do('beckon'); o.call?.() } if (this.speed < 0.1) return false } } let dx = (aim.x - p.x) / D, dz = (aim.z - p.z) / D; let who: { p: THREE.Vector3; r: number } | null = null
      if (this.clock < this.shuffle) want = Math.min(want, 0.75); else if (want > 0) for (const m of c.movers) { if (Math.abs(m.p.y - p.y) > 1.2) continue; const ex = m.p.x - p.x, ez = m.p.z - p.z, gap = Math.hypot(ex, ez) - m.r - this.radius, on = ex * dx + ez * dz; if (gap < 0.7 && on > 0 && Math.abs(ex * dz - ez * dx) < m.r + this.radius) { const w = clamp((gap - 0.12) * 1.8, 0, 1) * want; if (w < want) { want = w; who = m } } }
      // after you. No, after you. No, honestly: somebody has to go round
      round -= dt; if (who && round <= 0 && this.wedged > 0.7) { const ex = who.p.x - p.x, ez = who.p.z - p.z, s0 = ex * dz - ez * dx > 0 ? 1 : -1, ok = (k: number) => [0.45, 0.9].every(m => this.H.nav.free(V(p.x - dz * k * m, p.y, p.z + dx * k * m))); if (ok(s0) || ok(-s0)) { side = ok(s0) ? s0 : -s0; round = who.r > 0.4 ? 1.1 : 0.7 } }
      if (round > 0) { const ax = -dz * side, az = dx * side, l = Math.hypot(ax + dx * 0.25, az + dz * 0.25); dx = (ax + dx * 0.25) / l; dz = (az + dz * 0.25) / l; want = Math.min(o.pace ?? this.pace, 1.8) }
      this.step(dt, want, dx, dz, round > 0 ? 9 : D); if (who && this.speed < 0.2) { this.wedged += dt; if (this.wedged > 2.8) { this.wedged = 0.7; this.shuffle = this.clock + 1.5 } stuck += dt; if (stuck > 0.7) { stuck = 0; tries++; P = null; if (who.p === c.player && this.clock - this.sorry > 14 && this.sorries.length) { this.sorry = this.clock; c.bark(this, this.sorries[Math.floor(rnd(this.sorries.length))]) } if (tries > 14) return true } } else { stuck = Math.max(0, stuck - dt * 0.4); if (this.speed > 0.3) this.wedged = Math.max(0, this.wedged - dt * 0.5) }
      return false
    }
  }
  /** they've just had a word with you, so there's no call for a hello */ greet() { this.greeted = this.clock }
  sorries = ['Mind your back.', 'Coming through.', 'Oop. Sorry.']
  /** straight there, no map: thresholds, lifts, the last half metre */
  direct(to: THREE.Vector3, pace = this.pace, near = 0.07) { let T = 0; return (dt: number): boolean => { T += dt; if (this.sitK > 0) { this.rise(); return false } const D = flat(this.pos, to); if (D < near || T > 6) return true; this.step(dt, Math.min(pace, 0.35 + D * 2), (to.x - this.pos.x) / D, (to.z - this.pos.z) / D, D); return false } }
  private step(dt: number, want: number, dx: number, dz: number, D: number) {
    const w = Math.atan2(dx, dz), off = Math.abs(wrap(w - this.yaw)), b = this.a, y0 = this.yaw; this.moved = true; this.faceTo = null; this.yaw = dampAngle(this.yaw, w, 8, dt); b.turn = dt > 0 ? wrap(this.yaw - y0) / dt : 0; const v = want * (off > 1.2 ? 0.15 : 1); this.speed = damp(this.speed, v, v < this.speed ? 8 : 4.5, dt); const s = Math.min(D, this.speed * dt); this.pos.x += dx * s; this.pos.z += dz * s
    if (!this.riding) { const f = this.H.T.col.floor(V(this.pos.x, this.pos.y + 0.06, this.pos.z), 0.32, 0.06); if (Math.abs(f - this.pos.y) < 0.6) this.pos.y = damp(this.pos.y, f, 14, dt) }
    for (const k of this.keys) { const d = this.H.T.autos.get(k); if (d && (d.how ? d.sees(this.pos, dx * this.speed, dz * this.speed) : flat(d.p, this.pos) < 1.35 && Math.abs(d.p.y - this.pos.y) < 1)) d.hold = 0.5 }
  }
  /** anywhere in the building, by whatever it takes */
  *go(to: THREE.Vector3, o: Way = {}): Script {
    if (this.H.stairs) { const k = this.H.stairs.level(to.y); if (k !== this.level || this.halfway) yield this.climb(k, o); yield this.stroll(to, o); return } const k = this.H.lift?.level(to.y) ?? 0; if (k !== this.level) yield this.ride(k, o); if (!this.H.lift) { yield this.stroll(to, o); return } const B = this.H.T.data.belt as number[], s = this.pos.z, e = to.z; if (k === 2 && s > B[3] + 1 && e < B[2] - 1) { yield this.stroll(V((B[0] + B[1]) / 2, to.y, B[3] + 0.3), { ...o, near: 0.35 }); yield this.stroll(V((B[0] + B[1]) / 2, to.y, B[2] - 0.4), { ...o, near: 0.35 }) } yield this.stroll(to, o) }
  /** part of the way up */ private get halfway() { const L = this.H.stairs!.line, y = this.pos.y; return y > L[0].y + 0.12 && y < L[L.length - 1].y - 0.12 }
  climbing = false;
  /** up or down. If you're on them already they'll wait, or squeeze past */
  *climb(k: number, o: Way = {}): Script {
    const L = this.H.stairs!.line, D = [0]; for (let i = 1; i < L.length; i++) D.push(D[i - 1] + flat(L[i], L[i - 1])); const len = D[D.length - 1], at = (s: number, out: THREE.Vector3) => { let i = 0; while (i < L.length - 2 && D[i + 1] < s) i++; return out.lerpVectors(L[i], L[i + 1], clamp((s - D[i]) / (D[i + 1] - D[i]), 0, 1)) }, q = V(); let s = k ? 0 : len
    if (this.halfway) { let b = 1e9; for (let u = 0; u <= len; u += 0.1) { const d = at(u, q).distanceTo(this.pos); if (d < b) { b = d; s = u } } } else { yield this.stroll(at(s, V()), { ...o, near: 0.16 }); let w = 0; yield dt => { w += dt; const y = this.H.you(), on = y.y > L[0].y + 0.2 && y.y < L[L.length - 1].y - 0.2 && flat(y, at(len / 2, q)) < len * 0.7; return !on || !!o.tail || w > 5 } }
    this.climbing = true; this.solid.off = true; const pace = Math.min((o.pace ?? this.pace) * 0.85, 2.4), dir = k ? 1 : -1, side = V()
    try { yield dt => { s = clamp(s + dir * pace * dt, 0, len); at(s, q); at(clamp(s + 0.2, 0, len), side); const ax = side.x - q.x, az = side.z - q.z, l = Math.hypot(ax, az) || 1, you = this.H.you(), by = Math.abs(you.y - this.pos.y) < 1.1 && flat(you, this.pos) < 1 ? 0.24 : 0; this.lane = damp(this.lane, by, 5, dt); const x = q.x + (az / l) * this.lane, z = q.z - (ax / l) * this.lane; const dx = x - this.pos.x, dz = z - this.pos.z, y0 = this.yaw; if (Math.hypot(ax, az) > 0.02) this.yaw = dampAngle(this.yaw, Math.atan2(ax * dir, az * dir), 8, dt); this.a.turn = dt > 0 ? wrap(this.yaw - y0) / dt : 0; this.moved = true; this.faceTo = null; this.speed = damp(this.speed, pace, 6, dt); this.pos.x += dx * Math.min(1, dt * 14); this.pos.z += dz * Math.min(1, dt * 14); this.pos.y = damp(this.pos.y, q.y, 16, dt); return dir > 0 ? s >= len : s <= 0 }; this.pos.y = (k ? L[L.length - 1] : L[0]).y } finally { this.climbing = false; this.solid.off = false; this.lane = 0 }
  } private lane = 0
  /** turn to face a way, or a thing */
  turn(to: number | THREE.Vector3) { let T = 0; return (dt: number) => { T += dt; const y = typeof to === 'number' ? to : Math.atan2(to.x - this.pos.x, to.z - this.pos.z); this.faceTo = y; return Math.abs(wrap(y - this.yaw)) < 0.12 || T > 1.4 } }
  /** take the lift. With company: hold the doors until they're in too. shy: let somebody else press the button */
  *ride(k: number, o: Way = {}): Script {
    const L = this.H.lift!, T = this.H.T, q = this.H.folk.filter(f => f !== this && !f.away && f.what === 'lift' && f.level === this.level).length, was = this.what; let from = this.level, asked = 0, sighed = 0
    try {
      this.what = 'lift'; yield this.stroll(L.front(from, q), o); yield this.turn(L.c); this.perf!.do('flick', { size: 0.8 }); this.H.sound('press', this.pos); L.call(from)
      let slot: THREE.Vector3 | null = null, t = 0
      for (;;) { yield dt => { t += dt; asked -= dt; if (asked < 0) { asked = 2.5; if (!L.wanted(from)) L.call(from) } if (t > 11 && !sighed) { sighed = 1; this.perf!.do('sigh') } this.perf!.look(L.c.clone().setY(L.y + 1.4), 0.4, true); return L.state === 'open' && L.at === from && L.open > 0.8 }; slot = L.slot(this, this.others()); if (slot) break; yield 1.2 }
      yield this.stroll(L.sill(from), { near: 0.3 }); if (L.at !== from || L.open < 0.5) { yield this.ride(k, o); return } this.riding = true; yield this.direct(slot); L.riders.add(this); this.pos.y = L.y; if (o.with) { let w = 0; yield dt => { w += dt; if (L.state === 'open' && L.at === from) L.call(from); return L.inside(o.with!()) || w > 45 } }
      yield this.turn(Math.atan2(L.f.x, L.f.z)); if (!o.shy) L.call(k); o.aboard?.(); let look = 3; yield dt => { if ((look -= dt) < 0 && L.state === 'moving') { look = rnd(5, 9); this.perf!.look(L.c.clone().addScaledVector(L.f, -20).add(V(0, rnd(-3, 4), rnd(-8, 8))), 3) } if (!o.shy && !L.wanted(k) && L.at !== k) L.call(k); return L.at === k && L.state === 'open' && L.open > 0.8 }
      yield this.direct(L.sill(k)); from = k
    } finally { L.leave(this); if (this.riding) { this.riding = false; if (flat(this.pos, L.c) < 1.6 && L.state === 'open') { const s = L.sill(L.at); this.pos.copy(s) } } this.what = was; void T }
  }
  private others() { return [this.H.you(), ...this.H.folk.filter(f => f !== this && !f.away).map(f => f.pos)].filter(p => Math.abs(p.y - this.pos.y) < 1) }
  /** through their own front door, and out of sight */
  *home(door: string, secs: number): Script { yield this.goHome(door); yield secs; yield this.comeOut(door) }
  private door(door: string) { const T = this.H.T, d = T.autos.get(door)!, f = T.facing('auto_' + door), s = d.p.clone(); return { d, out: s.clone().addScaledVector(f, 1.0).setY(d.p.y), in: s.clone().addScaledVector(f, -0.75).setY(d.p.y) } }
  *goHome(door: string): Script { const D = this.door(door); yield this.go(D.out); yield this.turn(D.in); D.d.hold = 3; yield () => D.d.open > 0.75; yield this.direct(D.in, 1.1, 0.12); this.away = true; this.solid.off = true; D.d.hold = 0.2; yield () => D.d.open < 0.1 }
  *comeOut(door: string): Script { const D = this.door(door); this.pos.copy(D.in); this.yaw = Math.atan2(D.out.x - D.in.x, D.out.z - D.in.z); D.d.hold = 3; yield () => D.d.open > 0.75; this.away = false; this.solid.off = false; yield this.direct(D.out, 1.1, 0.1); D.d.hold = 0.3 }
  // ---------------------------------------------------------------- sitting
  /** go and sit somewhere for a bit */
  *sit(id: string, during: number | (() => Script)): Script { const s = this.H.seats.get(id)!; if ((s.by && s.by !== this) || this.boxed(s)) return; s.by = this; try { yield this.go(s.front, { near: 0.12 }); yield this.turn(s.yaw); { let t = 0; yield dt => { t += dt; return t > 7 || !this.crossed(s) } } this.down(s); yield () => this.sitK >= 1 && (!s.along || this.slid >= 1); yield typeof during === 'number' ? during : during() } finally { if (this.seat) this.rise(); else if (s.by === this) s.by = null } }
  /** flat out, on their back, feet the way they face. Until somebody wakes them */ private bed: { p: THREE.Vector3; yaw: number } | null = null
  rest(p: THREE.Vector3, yaw: number) { this.bed = { p: p.clone(), yaw }; this.sitK = 0; this.a.sit = 0; this.solid.off = true }
  get asleep() { return !!this.bed }
  /** straight into the chair, for the start of the evening */
  seatAt(id: string) { const s = this.H.seats.get(id)!; s.by = this; this.down(s); this.sitK = this.slid = 1; this.pos.copy(s.p); this.yaw = s.yaw; return this }
  /** how far along the sofa */ private slid = 0
  private down(s: Seat) { this.seat = s; this.up = false; this.slid = 0; const a = this.a, r = a.rest, shin = r.shinL ? r.shinL.distanceTo(r.footL) : 0.3, foot = r.footL?.y ?? 0.08, h = s.h + this.pad; a.seat = { h, z: 0.02, knee: 0.05, spread: 0.07 * this.size, feet: Math.max(0, h - shin - foot), swing: h - shin - foot > 0.06 ? 0.9 : 0.15 } }
  /** you can't get past somebody's knees */ private boxed(s: Seat) { return !!s.past?.some(q => q.by && q.by !== this && (q.by as Resident).seat === q) }
  /** or sit down while somebody's still shuffling past where you'd be */ private crossed(s: Seat) { for (const q of this.H.seats.values()) { const r = q.by as Resident | null; if (r && r !== this && q.past?.includes(s) && r.seat === q && (r.up || r.slid < 1 || r.sitK < 1)) return true } return false }
  rise() { if (this.seat && !this.boxed(this.seat)) this.up = true }
  /** up, and clear of the chair */
  stand() { return () => { if (!this.seat) return true; this.rise(); return false } }
  get seated() { return this.sitK > 0.5 }
  // ---------------------------------------------------------------- holding
  /** put something in their hands */
  give(o: THREE.Object3D, pose: Pose, bone = 'chest', at = V(0, -0.10, 0.27), rot = 0) { this.put_down(); this.carried = o; this.pose = pose; o.visible = true; o.position.copy(at); if (bone === 'chest') o.position.multiplyScalar(this.size); o.rotation.set(rot, 0, 0); this.a.bones[bone].add(o); const B = this.a.act.busy; B.R = true; B.L = bone === 'chest'; return this }
  put_down() { const o = this.carried; this.carried?.removeFromParent(); this.carried = null; this.pose = null; this.a.act.busy.L = this.a.act.busy.R = false; this.a.face.mouthful = null; return o }
  get holding() { return this.carried }
  // ---------------------------------------------------------------- company
  /** go over and talk to somebody for as long as it takes */
  *chat(b: Resident, lines: Said[]): Script {
    if (!b.free || this === b) return; const A = this.perf!, Q = b.perf!; let got = false
    try {
      if (!b.seat && this.seen) b.hold = got = true; const d = this.pos.clone().sub(b.pos).setY(0), away = b.seat ? V(Math.sin(b.yaw), 0, Math.cos(b.yaw)) : d.lengthSq() > 0.01 ? d.normalize() : V(0, 0, 1); yield this.go(b.pos.clone().addScaledVector(away, 0.95 + b.radius), { near: 0.25, until: () => b.talking || flat(this.pos, b.pos) < 1.05 + b.radius }); if (b.talking || b.away || flat(this.pos, b.pos) > 2.4) return
      b.hold = got = true; A.free = Q.free = false; b.stop(); A.look(face(Q)); Q.look(face(A)); yield this.turn(b.pos); if (!b.seat) b.faceTo = Math.atan2(this.pos.x - b.pos.x, this.pos.z - b.pos.z); yield 0.3
      for (const [i, t, e, g] of lines) { if (this.talking || b.talking) return; const s = i ? b : this, o = i ? this : b, n = this.H.line(s, t, e); if (g && s.a.act.idle) s.perf!.brief(g); yield n + 0.1; s.perf!.hush(); if (e) { const r = o.perf!.p.hears; o.perf!.feel(e === 'sad' || e === 'exhausted' ? 'concern' : e === 'shocked' ? 'shocked' : r.laughs, 0.6, 2); if (Math.random() < r.nod && o.a.act.idle) o.perf!.do('nod', { size: 0.7 }) } yield rnd(0.35, 0.8) }
      if (!b.seat) b.perf!.do('nod'); yield 0.5
    } finally { if (got) { b.hold = false; b.faceTo = null } for (const p of [A, Q]) { p.free = true; p.hush(); p.unlook(); p.settle() } }
  }
  /** keep up with a place that won't keep still: straight at it while the way is clear, round things when it isn't. It never arrives; stop asking when you've had enough */
  keep(at: () => { p: THREE.Vector3; v: THREE.Vector3 } | null, o: { max?: number; slack?: number; near?: number } = {}) {
    let round: ((dt: number) => boolean) | null = null, T = 0, rest = false; const want = V(), ahead = V()
    return (dt: number): boolean => {
      if (this.sitK > 0) { this.rise(); return false } const t = at(); if (!t) return true; const p = this.pos, d = flat(t.p, p), go = Math.hypot(t.v.x, t.v.z), slack = o.slack ?? 0.55, max = o.max ?? 4.6
      if (rest) { if (go < 0.35 && d < slack + 0.35) return false; rest = false } else if (go < 0.35 && d < (o.near ?? 0.16)) { rest = true; return false }
      if (round) { T -= dt; const over = round(dt); if (!over && T > 0) return false; round = null }
      want.set(t.p.x - p.x, 0, t.p.z - p.z).multiplyScalar(d > 1.4 ? 2.4 : 1.9).add(ahead.set(t.v.x, 0, t.v.z)); const l = want.length(); if (l < 0.02) return false; const dx = want.x / l, dz = want.z / l, v = Math.min(max, l)
      let ok = this.H.nav.clear(p, ahead.set(p.x + dx * Math.min(0.75, d + 0.2), p.y, p.z + dz * Math.min(0.75, d + 0.2)), 0) && (d < 1 || this.H.nav.clear(p, t.p, 0)); if (ok) for (const m of this.ctx.movers) { if (Math.abs(m.p.y - p.y) > 1.2) continue; const ex = m.p.x - p.x, ez = m.p.z - p.z, gap = Math.hypot(ex, ez) - m.r - this.radius; if (gap < 0.45 && ex * dx + ez * dz > 0 && Math.abs(ex * dz - ez * dx) < m.r + this.radius) { ok = false; break } }
      if (!ok) { T = d > 3 ? 0.7 : 0.45; round = this.stroll(t.p.clone().setY(p.y), { near: 0.3, pace: Math.max(1.5, Math.min(max, go + d * 0.9)) }); return round(dt) && ((round = null), false) }
      this.step(dt, v, dx, dz, 9); return false
    }
  }
  /** how fast they're going */ get going() { return this.speed }
  private lastYou = V(); private youWent = 0
  /** where to be when tagging along: at their side while they're on the move, wherever's handy once they've stopped */
  private wander(y: THREE.Vector3, gap: number) { const went = flat(y, this.lastYou); if (went > 0.02) this.youWent = this.clock; if (went > 0.25) this.lastYou.copy(y); const near = this.H.you() === y && flat(y, this.pos) < 5; const b = near ? this.H.beside(this) : null; if (b && this.clock - this.youWent < 0.5) return { p: b, near: 0.22, slack: 0.3 }; if (b && flat(y, this.pos) < 0.8) return { p: b, near: 0.2, slack: 0.3 }; return { p: y.clone(), near: gap, slack: gap + 0.5 } }
  /** tag along */
  *follow(you: () => THREE.Vector3, gap = 1.5, until: () => boolean = () => false): Script {
    const L = this.H.lift; let far = 0; while (!until()) {
      const y = you(), up = Math.abs(y.y - this.pos.y); if (this.riding) { yield 0.2; continue }
      if (L && L.inside(y) && up < 1 && L.state === 'open') { const s = L.slot(this, this.others()); if (s) { try { yield this.stroll(L.sill(L.at), { near: 0.3, until: () => L.state !== 'open' }); if (L.state === 'open') { this.riding = true; yield this.direct(s); L.riders.add(this); this.pos.y = L.y; yield this.turn(Math.atan2(L.f.x, L.f.z)); yield () => !L.inside(you()) && L.state === 'open' && L.open > 0.6; yield this.direct(L.sill(L.at)) } } finally { this.riding = false; L.leave(this) } } else yield 0.4; continue }
      if (L && up > 2.2) { far += 0.5; yield 0.5; if (far > 1.5) { far = 0; const q = this.H.shortcut?.(this, you()); if (q) { yield q; continue } const k = L.level(you().y); if (k !== this.level && !(L.inside(you()) || L.state === 'moving' && Math.abs(you().y - L.y) < 1)) yield this.ride(k) } continue } far = 0
      const w = this.wander(y, gap), d = flat(w.p, this.pos); if (d > w.slack) { let T = 0; const pace = (d > 4.5 ? 3.3 : d > 2.8 ? 2.4 : d > 1.2 ? 1.9 : 1.4) * this.haste; const s = this.stroll(w.p.setY(this.pos.y), { near: w.near, pace }), n = this.lostT; yield dt => { T += dt; return s(dt) || T > (w.near < 0.4 ? 0.3 : 0.55) }; if (this.lostT > n) yield 0.5 } else yield 0.25
    }
  }
  /** down the chute. It's for laundry */
  *slide(line: THREE.Vector3[], from: THREE.Vector3, out: THREE.Vector3): Script {
    yield this.go(from, { near: 0.3 }); let s = 0, v = 1.5, i = 0; const D = [0]; for (let k = 1; k < line.length; k++) D.push(D[k - 1] + line[k].distanceTo(line[k - 1])); this.riding = true; this.solid.off = true; const a = this.a; a.seat = { h: 0.16, z: 0, knee: 0.1, spread: 0.08, feet: 0.05, swing: 0.4 }; this.perf!.feel('delighted', 1.2)
    try { yield dt => { v = damp(v, 6.2, 1.2, dt); s += v * dt; while (i < line.length - 2 && D[i + 1] < s) i++; const k = clamp((s - D[i]) / (D[i + 1] - D[i]), 0, 1); this.pos.lerpVectors(line[i], line[i + 1], k); this.pos.y -= 0.35; const d = line[i + 1].clone().sub(line[i]); this.yaw = dampAngle(this.yaw, Math.atan2(d.x, d.z), 9, dt); a.sit = 1; return s >= D[D.length - 1] } } finally { this.riding = false; this.solid.off = false; a.sit = 0; this.pos.copy(out); this.perf!.settle() }
  }
  /** whatever they were in the middle of, not that */
  stop() { this.speed = 0; this.a.speed = 0 }

  // ---------------------------------------------------------------- every frame
  /** off the ground, by jumping */ high = 0; private jump = 0; /** on something that moves: it says where they are, and which way up */ mount: ((r: Resident) => number) | null = null; private tip = 0
  /** a proper jump, as high as they like */
  leap(v = 2.6) { if (this.high > 0.02 || this.seat || this.mount) return; this.jump = v; this.high = 0.021; this.a.hop() }
  sync() { super.sync(); this.a.root.position.y += this.high; this.a.root.rotation.x = this.bed ? (Math.cos(this.yaw) < 0 ? Math.PI / 2 : -Math.PI / 2) : this.tip; return this }
  private acc = 0; private skip = 0
  /** out of sight they carry on with their evening, but nobody bothers with their eyebrows */
  update(c: Ctx) {
    if (this.a.root.visible && !this.away) { this.acc = 0; super.update(c); return }
    this.near = Math.hypot(c.player.x - this.pos.x, c.player.z - this.pos.z); this.live(c); this.acc += c.dt; if (++this.skip % 6 === 0) { this.perf!.update(this.acc, this.speed > 0.2); this.a.update(this.acc); this.acc = 0 } this.sync()
  }
  /** sit down at the end and bump along, like everybody does */
  private shuffleAlong(s: Seat, dt: number) {
    const a = this.a, A = s.along!, n = A.length - 1; let len = 0; for (let i = 0; i < n; i++) len += flat(A[i], A[i + 1]); if (!this.up) { if (this.sitK < 1) this.sitK = Math.min(1, this.sitK + dt / 0.5); else this.slid = Math.min(1, this.slid + (dt * 1.05) / len) } else if (this.slid > 0) this.slid = Math.max(0, this.slid - (dt * 1.2) / len); else this.sitK = Math.max(0, this.sitK - dt / 0.5)
    const k = smooth(0, 1, this.sitK), u = this.slid * n, i = Math.min(n - 1, Math.floor(u)), hop = this.slid > 0 && this.slid < 1 ? Math.abs(Math.sin(this.slid * len * 7)) : 0; a.sit = k; if (this.slid > 0) this.pos.lerpVectors(A[i], A[i + 1], u - i); else this.pos.lerpVectors(s.front, A[0], k); this.pos.y = s.p.y + hop * 0.035; a.posture.side += hop * 5; const m = s.mid!; this.turnTo(this.slid >= 1 ? s.yaw : Math.atan2(m.x - this.pos.x, m.z - this.pos.z), dt, 8)
    if (this.up && this.sitK <= 0) { a.sit = 0; if (s.by === this) s.by = null; this.seat = null; this.pos.y = s.front.y }
  }
  live(c: Ctx) {
    const a = this.a, dt = c.dt; this.ctx = c; this.clock += dt; a.reach = {}; a.posture.lean = a.posture.chest = a.posture.neck = a.posture.side = 0; a.headYaw = Math.sin(c.t * 0.37 + this.card.voice) * 0.22; a.headPitch = 0; a.gaze.yaw = a.gaze.pitch = 0; this.moved = false
    if (this.away) { if (!this.hold) this.day.update(dt); return }
    if (this.bed) { a.speed = 0; a.headYaw = 0.25; a.face.over = { open: 0, low: 0, blink: 0 }; a.mood.mouth = 'smile'; this.pos.copy(this.bed.p); this.yaw = this.bed.yaw; return }
    if (this.high > 0) { this.jump -= 11 * dt; this.high = Math.max(0, this.high + this.jump * dt); a.grounded = this.high <= 0; a.vy = this.jump; if (this.high <= 0) { a.land(-this.jump); this.jump = 0 } }
    if (!this.talking && !this.hold) this.day.update(dt); if (this.mount) { a.speed = this.speed = 0; this.tip = this.mount(this); return } this.tip = 0; if (!this.moved) { this.speed = damp(this.speed, 0, 11, dt); a.turn = damp(a.turn, 0, 9, dt) }
    if (this.talking && !this.seat && this.facePlayer && !this.moved) this.turnTo(Math.atan2(c.player.x - this.pos.x, c.player.z - this.pos.z), dt, 6); else if (this.faceTo !== null && !this.seat) this.turnTo(this.faceTo, dt, 6); a.speed = this.speed > 0.06 ? this.speed : 0
    if (this.seat?.along) this.shuffleAlong(this.seat, dt); else if (this.seat) { const s = this.seat; this.sitK = clamp(this.sitK + (this.up ? -dt : dt) / 0.55, 0, 1); const k = smooth(0, 1, this.sitK); a.sit = k; this.pos.set(s.front.x + (s.p.x - s.front.x) * k, s.p.y, s.front.z + (s.p.z - s.front.z) * k); this.turnTo(s.yaw, dt, 8); if (this.up && this.sitK <= 0) { a.sit = 0; if (s.by === this) s.by = null; this.seat = null } }
    this.grip = damp(this.grip, this.pose ? 1 : 0, 9, dt); this.pose?.(this, c)
    // a nod to whoever goes by
    if (this.near < 2.9 && this.free && this.clock - this.greeted > 70 && this.hellos.length && Math.abs(c.player.y - this.pos.y) < 1 && Math.abs(wrap(Math.atan2(c.player.x - this.pos.x, c.player.z - this.pos.z) - this.yaw)) < 1.3) { this.greeted = this.clock; const P = this.perf!; P.look(() => c.eye, 2.2); P.after(0.25, () => { if (this.free) { if (P.b.act.idle) P.do(this.moved && this.hello !== 'nod' ? 'nod' : this.hello); c.bark(this, this.hellos[Math.floor(rnd(this.hellos.length))]) } }) }
  }
}
