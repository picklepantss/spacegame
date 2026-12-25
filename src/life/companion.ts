/**
 * Keeping somebody company, which is not the same as following them. Beside you some of the time; off ahead because there might be something round the corner;
 * behind, because there was. They stand easy when you stop, sit down when you do, and look at the world rather than at the back of your head.
 * Nothing here knows who anybody is. What they notice, say and suggest belongs to the person.
 */
import * as THREE from 'three'
import type { Script } from '../acting/director'
import { dampAngle, rnd, wrap } from '../core/math'
import type { Resident, Seat } from './resident'

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z)
const flat = (a: THREE.Vector3, b: THREE.Vector3) => Math.hypot(a.x - b.x, a.z - b.z)
/** whoever is being kept company */
export interface You { pos: THREE.Vector3; yaw: number; vel: THREE.Vector3; seated: boolean }
/** something worth stopping for */
export interface Sight { id: string; at: () => THREE.Vector3; /** how near before it's tempting */ r: number; /** seconds before it's interesting again */ rest?: number; on?: () => boolean; want?: number; /** what they do about it, once they're next to it */ run: () => Script; /** how close is next to it */ near?: number }
export interface Manners {
  /** what makes them turn their head on the way past */ eyes?: () => (() => THREE.Vector3) | null
  /** they've got somewhere first */ first?: () => void; /** you've got a long way ahead */ wait?: () => void; /** they've caught up again, after how long a run */ caught?: (secs: number) => void
  /** something's going on over there and everybody ought to be watching it */ show?: () => (() => THREE.Vector3) | null
  /** in the middle of a sentence: one thing at a time */ busy?: () => boolean
  /** you're being watched through something tall and thin: stay in the picture */ snug?: () => boolean
  /** where from. Nobody came to look at the back of somebody else's head */ eye?: () => THREE.Vector3
}

export class Company {
  /** how long you've been on the move, or not */ walked = 0; stood = 0; private heading = 0; private side = 1; private bad = 0; private T = rnd(50); private seen = new Map<string, number>(); private eyeT = 2; private lastScout = 0; private lastLook = -9; sights: Sight[] = []
  /** what they're up to, for anybody who wants to know */ mood: 'beside' | 'ahead' | 'looking' | 'easy' | 'catching up' | 'sitting' = 'easy'
  constructor(public who: Resident, public you: You, public m: Manners = {}) {}
  get gap() { return flat(this.who.pos, this.you.pos) }
  get level() { return Math.abs(this.who.pos.y - this.you.pos.y) < 1.2 }
  /** would anybody standing here be between you and whoever's watching? */
  hides(q: THREE.Vector3) { const e = this.m.eye?.(); if (!e) return false; const p = this.you.pos, x = p.x - e.x, z = p.z - e.z, L = x * x + z * z, t = ((q.x - e.x) * x + (q.z - e.z) * z) / (L || 1); return L > 1 && t > -0.05 && t < 0.95 && Math.abs((q.x - e.x) * z - (q.z - e.z) * x) / Math.sqrt(L) < 0.38 + 0.30 * t }
  /** start of an outing: nothing's been looked at yet */
  begin() { this.walked = this.stood = 0; this.heading = this.you.yaw; this.lastScout = this.T; const p = this.who.pos, y = this.you; this.side = Math.sign((p.x - y.pos.x) * Math.cos(y.yaw) - (p.z - y.pos.z) * Math.sin(y.yaw)) || 1 }
  update(dt: number) {
    this.T += dt; const v = this.you.vel, s = Math.hypot(v.x, v.z); if (s > 0.6) { this.walked += dt; if (this.walked > 0.35) this.stood = 0; this.heading = dampAngle(this.heading, Math.atan2(v.x, v.z), 4.5, dt) } else { this.stood += dt; if (this.stood > 0.3) this.walked = 0 }
    // the head's usually somewhere else
    if ((this.eyeT -= dt) < 0) { const P = this.who.perf!; this.eyeT = rnd(2.2, 5.5); if (P.free && !this.who.talking && !this.who.away) { const t = this.m.eyes?.(); if (t) P.look(t, rnd(1.1, 2.4), Math.random() < 0.35) } }
  }
  private dirs() { const h = this.heading; return [V(Math.sin(h), 0, Math.cos(h)), V(Math.cos(h), 0, -Math.sin(h))] as const }
  /** where to be, when walking with somebody. Not a fixed place: it drifts, like conversation does */
  private slot() {
    const [f, r] = this.dirs(), y = this.you, N = this.who.H.nav, T = this.T, snug = !!this.m.snug?.(), lead = (snug ? 0.85 : 0.30) + (snug ? 0.32 : 0.42) * Math.sin(T * 0.31) + 0.18 * Math.sin(T * 0.83 + 1), wide = (snug ? 0.74 : 1.02) + (snug ? 0.07 : 0.12) * Math.sin(T * 0.47), at = (s: number, w: number, l: number) => y.pos.clone().addScaledVector(r, s * w).addScaledVector(f, l).setY(this.who.pos.y), ok = (q: THREE.Vector3) => N.free(q) && N.clear(y.pos, q, 0) && !this.hides(q)
    const s = this.side, L: [number, number, number][] = [[s, wide, lead], [s, 0.80, snug ? 0.5 : 0.25], [-s, wide, lead], [-s, 0.80, snug ? 0.5 : 0.25]]; for (let i = 0; i < 4; i++) { const q = at(...L[i]); if (!ok(q)) continue; if (i > 1) { if ((this.bad += 1) > 14) { this.side = -s; this.bad = 0 } } else this.bad = Math.max(0, this.bad - 1); return { p: q, v: y.vel } }
    const q = at(s, 0.25, 1.35); if (ok(q)) return { p: q, v: y.vel }; return { p: at(s, 0.25, -1.15), v: y.vel }
  }
  /** side by side for a bit */
  *abreast(secs: number): Script { this.mood = 'beside'; const k = this.who.keep(() => (this.stood > 0.55 ? null : this.slot()), { max: 4.7 }); let t = 0; yield dt => { t += dt; return k(dt) || t > secs || this.gap > 5 || this.you.seated } }
  /** oh, wait, WAIT */
  *catchUp(): Script {
    const g0 = this.gap; let t = 0; this.mood = 'catching up'; if (g0 > 6.5) this.m.wait?.(); const k = this.who.keep(() => this.slot(), { max: 4.9, slack: 0.9, near: 0.5 }); yield dt => { t += dt; const g = this.gap; k(dt); return (g < 1.5 && this.level) || (this.stood > 0.6 && g < 2.4) || t > 9 || this.you.seated }
    if (g0 > 5 && this.gap < 3) this.m.caught?.(t)
  }
  /** a long way ahead, in more or less the direction you're going */
  private ahead() { const [f, r] = this.dirs(), N = this.who.H.nav; for (const d of [9.5, 7.5, 6, 4.8]) { const q = this.you.pos.clone().addScaledVector(f, d).addScaledVector(r, this.side * rnd(0.2, 1.6)).setY(this.who.pos.y); if (!N.free(q)) continue; const P = N.path(this.who.pos, q); if (!P) continue; let l = 0; for (let i = 1; i < P.length; i++) l += flat(P[i], P[i - 1]); if (l < d * 1.5 + 1.5) return q } return null }
  /** first round the corner */
  *scout(to = this.ahead()): Script {
    this.lastScout = this.T; if (!to) { yield this.abreast(3); return } this.mood = 'ahead'; const y = this.you, off = () => { const [f] = this.dirs(); return this.gap > 14 || y.seated || (this.walked > 1 && (to!.x - y.pos.x) * f.x + (to!.z - y.pos.z) * f.z < -1.5) }
    yield this.who.stroll(to, { pace: 4.3, near: 0.5, until: off }); if (off()) return; const s = this.sight(3); yield this.who.turn(y.pos); this.m.first?.(); if (s && Math.random() < 0.5) { yield this.visit(s); return }
    let t = 0; yield dt => { t += dt; this.who.turn(y.pos)(dt); return this.gap < 2.6 || off() || t > 6 || (this.stood > 2.5 && t > 2.5) }
  }
  /** the nearest thing they haven't had enough of */
  sight(r = 0) { if (this.m.busy?.() || this.T - this.lastLook < 16) return null; let b: Sight | null = null, w = 0; for (const s of this.sights) { const d = flat(s.at(), this.who.pos); if (d > s.r + r || Math.abs(s.at().y - this.who.pos.y) > 4 || this.T - (this.seen.get(s.id) ?? -1e4) < (s.rest ?? 200) || (s.on && !s.on())) continue; const k = (s.want ?? 1) * rnd(0.5, 1) / (1 + d * 0.15); if (k > w) { w = k; b = s } } return b }
  /** go and have a proper look */
  *visit(s: Sight): Script {
    this.seen.set(s.id, this.T); this.lastLook = this.T; this.mood = 'looking'; const a = s.at(), y = this.you; let t = 0; const go = this.who.stroll(a.clone().setY(this.who.pos.y), { pace: 2.5, near: s.near ?? 1.05, until: () => this.gap > 16 || y.seated }); yield dt => { t += dt; return go(dt) || t > 5 }; if (flat(a, this.who.pos) > (s.near ?? 1.05) + 1.1) return; yield this.who.turn(s.at()); yield s.run()
  }
  /** nobody's going anywhere. Be somewhere sociable, and not in the way of the view */
  *easy(secs: number): Script {
    this.mood = 'easy'; const y = this.you, w = this.who, g = this.gap, snug = !!this.m.snug?.(), f = Math.abs(wrap(Math.atan2(w.pos.x - y.pos.x, w.pos.z - y.pos.z) - y.yaw)); if (g < 0.85 || g > 2.6 || f > (snug ? 0.8 : 2.3) || this.hides(w.pos)) { const N = w.H.nav, s = this.side; for (const a of snug ? [0.5, -0.5, 0.66, -0.66, 0.34, -0.34, 1, -1] : [0.95, 1.25, -1.1, 0.6, -0.7, 1.7, -1.7, 2.4, 0.2]) { const h = y.yaw + a * s, q = V(y.pos.x + Math.sin(h) * 1.45, w.pos.y, y.pos.z + Math.cos(h) * 1.45); if (N.free(q) && N.clear(y.pos, q, 0) && !this.hides(q)) { let t = 0; const go = w.stroll(q, { pace: g > 4 ? 2.6 : 1.5, near: 0.25 }); yield dt => { t += dt; return go(dt) || t > 4 || this.walked > 0.4 }; break } } }
    const show = this.m.show?.(); if (show) yield w.turn(show()); else if (Math.random() < 0.7) yield w.turn(y.pos); else yield w.turn(y.yaw + rnd(-0.6, 0.6)); let t = 0, b = 0; yield dt => { t += dt; b = this.hides(w.pos) ? b + dt : 0; return t > secs || b > 0.6 || this.walked > 0.45 || y.seated || this.gap < 0.6 }
  }
  /** a free place next to yours */
  seat(r = 2.3): Seat | null { let b: Seat | null = null, w = r; for (const s of this.who.H.seats.values()) { const d = flat(s.p, this.you.pos); if ((s.by && s.by !== this.who) || Math.abs(s.p.y - this.you.pos.y) > 1.1 || d > w || d < 0.42) continue; w = d; b = s } return b }
  /** you've sat down, so that's what we're doing */
  *sitBy(during: () => Script): Script { this.mood = 'sitting'; const s = this.seat(); if (!s) { yield this.easy(4); return } const y = this.you; yield 0.5; yield this.who.sit(s.id, during); void y }
  /** you're up there, and they're down here */
  private get apart() { const S = this.who.H.stairs; return !!S && S.level(this.you.pos.y) !== S.level(this.who.pos.y) }
  *over(): Script { this.mood = 'catching up'; yield this.who.go(this.you.pos.clone(), { pace: 2.9, near: 1.2, tail: true, until: () => !this.apart && this.gap < 2.2 }) }
  /** the usual: one thing after another, until somebody has a better idea */
  *along(until: () => boolean, seated: () => Script): Script {
    while (!until()) {
      if (this.apart) { if (this.who.seat) yield this.who.stand(); yield this.over(); yield 0.05; continue }
      if (this.you.seated) { yield this.sitBy(seated); yield 0.3; continue } if (this.who.seat) { yield this.who.stand(); continue }
      if (this.gap > (this.stood > 0.5 ? 3 : 3.6)) { yield this.catchUp(); continue }
      if (this.m.show?.()) { yield this.stood > 0.5 ? this.easy(2) : this.abreast(2); continue }
      if (this.stood > 0.5) { const s = this.stood > 1.6 ? this.sight(1.6) : null; if (s && Math.random() < 0.55) yield this.visit(s); else yield this.easy(rnd(2, 4.5)); continue }
      const s = this.sight(), r = Math.random(); if (s && r < 0.42) yield this.visit(s); else if (this.T - this.lastScout > 11 && r < 0.86) yield this.scout(); else yield this.abreast(rnd(4, 9))
    }
  }
}
