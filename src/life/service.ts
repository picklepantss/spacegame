/**
 * Being waited on. Somebody asks, somebody shouts, something comes out under a lamp, and somebody else has to get it across a room that won't keep still.
 * Nothing in here knows it's in a restaurant: tables, things that have been put down, and people paid to pick them up again.
 */
import * as THREE from 'three'
import { Director, Script } from '../acting/director'
import type { Emotion } from '../acting/expressions'
import type { Gesture } from '../acting/clips'
import { choose, clamp, damp, dampAngle, rnd, smooth, wrap } from '../core/math'
import type { Thing, Things } from '../render/things'
import type { Guest, Layer, Party } from './party'

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = V(), P = V(), E = new THREE.Euler()

// ---------------------------------------------------------------- things that have been put down
/** drawn lying in a hand. On a table they have to be stood up */
const CUPS: Partial<Record<Thing, number>> = { mug: 0.05, glass: 0.07 }, UP = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -Math.PI / 2)
/** p is wherever the table thinks it is, and the table may be going somewhere */
export interface Dish { what: Thing; p: THREE.Vector3; yaw: number; k: number; /** 0 just landed, 1 been there a while */ age: number; /** has nerves */ jig?: number; /** which way up */ tip?: number; /** it's on its way from here */ from?: THREE.Vector3 | null; /** and this is how long that takes */ slide?: number }
export class Spread {
  all: Dish[] = []; on = true; private t = rnd(9)
  constructor(private frame: THREE.Object3D | null = null) {}
  put(what: Thing, p: THREE.Vector3, o: Partial<Dish> = {}) { const d: Dish = { what, p, yaw: rnd(6.28), k: 1, age: 0, ...o }; this.all.push(d); return d }
  take(...L: (Dish | undefined | null)[]) { const s = new Set(L); this.all = this.all.filter(d => !s.has(d)) }
  clear() { this.all = [] }
  /** somewhere in the room, the way the table sees it */ here(p: THREE.Vector3) { return this.frame ? this.frame.worldToLocal(p.clone()) : p.clone() }
  update(dt: number) { this.t += dt; for (const d of this.all) d.age += dt }
  draw = (T: Things) => {
    if (!this.on) return; for (const d of this.all) {
      const a = Math.min(1, d.age / 0.32), pop = a >= 1 ? 1 : 1 + Math.sin(a * Math.PI) * 0.16 * (1 - a) - (1 - a) * 0.25, j = d.jig ? d.jig * Math.sin(this.t * 7.5 + d.yaw * 3) : 0; S.set(d.k * pop * (1 - j * 0.5), d.k * pop * (1 + j), d.k * pop * (1 - j * 0.5)); Q.setFromEuler(E.set(d.tip ?? 0, d.yaw, j * 0.4, 'YXZ')); P.copy(d.p); if (d.from) { const k = smooth(0, d.slide ?? 0.34, d.age); P.lerpVectors(d.from, d.p, k); P.y += Math.sin(k * Math.PI) * 0.06; if (k >= 1) d.from = null; else S.setScalar(d.k) } const c = CUPS[d.what]; if (c) { P.x += Math.sin(d.yaw) * c * d.k; P.z += Math.cos(d.yaw) * c * d.k; Q.multiply(UP); S.set(S.x, S.z, S.y) } M.compose(P, Q, S); if (this.frame) M.premultiply(this.frame.matrixWorld); T.put(d.what, M)
    }
  }
}

// ---------------------------------------------------------------- a table, and where it's got to
export interface Table {
  id: string; /** its number, for shouting */ num: number; party: Party; /** who's at it, and where each of them has their elbows: in the table's own terms */ who: Guest[]; own: THREE.Vector3[]; /** the middle of it, and the height of the top, in its own terms */ mid: THREE.Vector3
  /** where to stand if you want something out of them, by now */ stand(): THREE.Vector3; /** and its middle, by now */ centre(): THREE.Vector3; spread: Spread
  /** what they keep asking for */ likes: Thing[]; /** who looks after it, if it's always the same one */ by?: string; /** never mind the usual */ odd?: boolean
  state: 'idle' | 'ready' | 'asked' | 'cooking' | 'eating' | 'done'; t: number; served: Dish[]; dirty: Dish[]
}
export type Says = [string, Emotion?, Gesture?]
/** what's gone through to the kitchen */
export interface Ticket { table: Table; what: Thing; left: number; dish: Dish | null; by: Hand | null }

// ---------------------------------------------------------------- finding the way
/** which way to go next from here, to get there. Kept by whoever's walking */
export interface Way { (from: THREE.Vector3, to: () => THREE.Vector3): ((p: THREE.Vector3) => THREE.Vector3 | null)[] }

/** two feet, and something hot */
export class Hand {
  dir = new Director(); v = 0; turnV = 0; job = ''; /** what's on each arm, from the top one down */ load: Thing[] = []; private k = 0; private low = 0; private want = 0; private a = V(); private b = V(); private c = V(); private d = V(); private legs: ((p: THREE.Vector3) => THREE.Vector3 | null)[] = []; /** writing it down */ pad = 0; private pk = 0; private jolt = 0; side = 0; /** never quite in step */ private T = rnd(9); off = false; /** somebody or something else has hold of them */ lifted = false; /** a word with somebody, on the way past */ stop: (() => THREE.Vector3) | null = null; /** and where to have it, if it isn't here */ stand: THREE.Vector3 | null = null; /** what the hands do otherwise */ idle: Layer | null = null
  constructor(public id: string, public g: Guest, private way: Way, public o: { v: number; both?: boolean; four?: boolean; sway?: number }) { g.layer = (q, dt) => this.arms(q, dt) }
  get p() { return this.g.e.root.position } get yaw() { return this.g.e.root.rotation.y } set yaw(y: number) { this.g.e.root.rotation.y = y }
  at(p: THREE.Vector3, yaw: number) { this.p.copy(p); this.yaw = yaw; this.v = 0; this.legs = []; return this }
  /** arms that know what they're carrying */
  private arms(g: Guest, dt: number) {
    const e = g.e, A = e.act, arm = e.kind.arm, n = this.load.length; this.T += dt; this.k = damp(this.k, n ? 1 : 0, 7, dt); this.low = damp(this.low, this.want, 7, dt); this.pk = damp(this.pk, this.pad, 8, dt); this.jolt = damp(this.jolt, 0, 5, dt); const w = Math.sin(this.T * 6.2) * 0.02 * Math.min(1, this.v) * (this.o.sway ?? 1)
    if (this.pk > 0.05) { A.mark('front', 1, this.a); this.a.x *= 0.45; this.a.y -= arm * 0.10; this.b.copy(this.a); this.b.x = -this.a.x * 0.5 + Math.sin(this.T * 17) * 0.016; this.b.y += arm * 0.06 + Math.sin(this.T * 23) * 0.008; g.hold(this.b, this.a); e.headPitch += 0.16 * this.pk; return }
    if (this.k < 0.05) { if (this.v < 0.1) this.idle?.(g, dt); return }
    // up on the fingertips, or out in front for the heavy ones
    const up = (sg: number, o: THREE.Vector3) => { A.mark(this.o.both ? 'front' : 'high', sg, o); if (this.o.both) { o.x = sg * arm * 0.22; o.y += arm * 0.02 } else { o.x = sg * arm * 0.72; o.y -= arm * 0.30; o.z = arm * 0.42 } A.mark('front', sg, this.c); this.c.x *= 0.6; this.c.z += arm * 0.18; this.c.y = clamp(((g.top || 0.86) + 0.05) / e.size - e.chestY, -arm * 0.9, arm * 0.3); o.lerp(this.c, this.low); o.y += w + this.jolt * 0.1; return o }
    up(-1, this.a); if (this.o.both) { this.b.copy(this.a); this.b.x = -this.a.x; g.hold(this.a, this.b) } else g.hold(this.a, n > 1 ? up(1, this.b) : null)
    if (this.o.four) { A.mark('front', 1, this.d); this.d.x += arm * 0.25; e.lowReach = { L: { p: this.d.clone(), w: n > 3 ? this.k : 0 }, R: { p: V(-this.d.x, this.d.y, this.d.z), w: n > 2 ? this.k : 0 } } }
  }
  /** in their hands, starting with the best one */
  take(...what: Thing[]) { this.load = what; const e = this.g.e, on = ['handR', 'handL', 'bhandR', 'bhandL'], y = e.act.palm * 0.8; e.held = []; what.forEach((w, i) => { const heavy = this.o.both; e.held.push({ what: w, on: heavy ? 'handR' : on[i % 4], level: true, at: heavy ? [e.kind.arm * 0.22, y + i * 0.03, 0.02] : [0, y, 0.02], size: Math.pow(e.size, 0.75) / 1 }) }); if (what.length) e.act.busy.L = e.act.busy.R = true; else e.act.busy.L = e.act.busy.R = false }
  bump() { this.jolt = 1 }
  /** where the thing on their hand is, just now */ palm() { const e = this.g.e, p = e.bonePos(this.o.both ? 'chest' : 'handR'); if (this.o.both) { p.x += Math.sin(this.yaw) * 0.4; p.z += Math.cos(this.yaw) * 0.4 } return p }
  // ---- going somewhere
  /** walk there. It may well have moved by the time they arrive */
  *go(to: () => THREE.Vector3, o: { v?: number; near?: number; look?: () => THREE.Vector3 } = {}): Script { if (!this.load.length && !this.pad) this.g.e.held = []; this.legs = this.way(this.p, to); const near = o.near ?? 0.16; yield dt => this.stride(to(), dt, o.v ?? this.o.v, near); if (o.look) yield* this.turn(o.look) }
  *turn(at: () => THREE.Vector3): Script { let t = 0; yield dt => { const q = at(), y = Math.atan2(q.x - this.p.x, q.z - this.p.z); t += dt; this.yaw = dampAngle(this.yaw, y, 8, dt); return Math.abs(wrap(y - this.yaw)) < 0.06 || t > 1.2 } }
  private stride(q: THREE.Vector3, dt: number, v: number, near: number) {
    const p = this.p; if (this.stop) return false; let aim: THREE.Vector3 | null = null; while (this.legs.length && !(aim = this.legs[0](p))) this.legs.shift(); if (!aim) aim = q; const x = aim.x - p.x, z = aim.z - p.z, d = Math.hypot(x, z), last = !this.legs.length; if (last && d < near) { this.v = 0; this.g.e.speed = 0; return true }
    const y = Math.atan2(x, z), off = Math.abs(wrap(y - this.yaw)), want = v * clamp(1.25 - off, 0.15, 1) * (last ? clamp(d / 0.55, 0.3, 1) : 1) * (1 - 0.75 * clamp(this.held, 0, 1)); this.v = damp(this.v, want, 6, dt); this.yaw = dampAngle(this.yaw, y, 7.5, dt); const s = Math.min(d, this.v * dt); p.x += Math.sin(this.yaw) * s + Math.cos(this.yaw) * this.side * dt; p.z += Math.cos(this.yaw) * s - Math.sin(this.yaw) * this.side * dt; this.g.e.speed = this.v / this.g.e.size; return false
  }
  /** somebody's in the way: 0 not at all, 1 completely */ held = 0
  /** round people, not through them. Everybody goes to their own right, and nearly everybody remembers */
  mind(others: { p: THREE.Vector3 }[], dt: number) { let side = 0, stop = 0; const f = V(Math.sin(this.yaw), 0, Math.cos(this.yaw)), r = V(f.z, 0, -f.x); if (this.v > 0.1) for (const o of others) { if (o.p === this.p) continue; P.copy(o.p).sub(this.p); if (Math.abs(P.y) > 1.5) continue; const on = P.dot(f), across = P.dot(r); if (on < 0.05 || on > 1.5 || Math.abs(across) > 0.62) continue; const k = 1 - on / 1.5; side += (across > 0.12 ? 1 : -1) * k * 0.9 * -1; if (on < 0.62) stop = Math.max(stop, 1 - Math.abs(across) / 0.6) } this.side = damp(this.side, clamp(side, -0.9, 0.9), 6, dt); this.held = damp(this.held, stop, 8, dt) }
  /** onto the table, or off it */
  *stoop(f: () => void): Script { this.want = 1; yield 0.42; f(); yield 0.22; this.want = 0; yield 0.2 }
  private wait(at: THREE.Vector3, dt: number) { const p = this.p, d = this.stand ? Math.hypot(this.stand.x - p.x, this.stand.z - p.z) : 0, go = d > 0.08, o = go ? this.stand! : at; this.v = damp(this.v, go ? 1.7 * clamp(d / 0.4, 0.3, 1) : 0, 8, dt); this.yaw = dampAngle(this.yaw, Math.atan2(o.x - p.x, o.z - p.z), 7, dt); if (go) { const s = Math.min(1, (this.v * dt) / d); p.x += (o.x - p.x) * s; p.z += (o.z - p.z) * s } this.g.e.speed = this.v / this.g.e.size }
  update(dt: number) { if (this.off) return; if (this.stop) this.wait(this.stop(), dt); if (this.v > 0.02 && !this.legs.length) this.g.e.speed = this.v / this.g.e.size; this.dir.update(dt) }
}

// ---------------------------------------------------------------- the whole business
export interface House {
  /** hatch: where to stand for it */ pass(h: Hand): THREE.Vector3; /** and where it comes out */ out: THREE.Vector3[]; hatch: Spread; /** somebody shouts */ call(t: Ticket, h: Hand): void; /** and somebody says it's ready */ ready(t: Ticket): void; /** everybody's got something, or nobody has */ change?(T: Table): void
  /** what's said, and by whom, if anybody's there to hear it */ say(g: Guest, ...s: Says): number; /** clinks and dings */ sound(what: 'ding' | 'put' | 'clear' | 'pop', p: THREE.Vector3): void
  asks: Says[]; takes: Record<string, Says[]>; lands: Record<string, Says[]>; thanks: Says[]
}
export class Service {
  tables: Table[] = []; hands: Hand[] = []; tickets: Ticket[] = []; /** seconds between one thing and the next, more or less */ pace = 1; /** nobody gets anything until this is over */ hush = 0; private free = [0, 1, 2, 3]
  constructor(public H: House) {}
  /** they'd like something. Say what, or it's up to them */
  hungry(T: Table, secs = rnd(2, 40)) { T.state = 'ready'; T.t = secs * this.pace; return T }
  eat(T: Table, secs = rnd(110, 220)) { T.state = 'eating'; T.t = secs * this.pace; this.H.change?.(T); return T }
  private next(h: Hand): Script | null {
    if (this.hush > 0) return null; const mine = (T: Table) => !T.by || T.by === h.id, near = <A extends { table?: Table }>(L: A[], f: (a: A) => THREE.Vector3) => L.sort((a, b) => f(a).distanceToSquared(h.p) - f(b).distanceToSquared(h.p))[0]
    const hot = this.tickets.filter(t => t.dish && !t.by && mine(t.table)); if (hot.length) { const t = hot[0]; t.by = h; return this.bring(h, t) }
    const ask = near(this.tables.filter(T => T.state === 'ready' && T.t <= 0 && mine(T)).map(table => ({ table })), a => a.table.stand()); if (ask) { ask.table.state = 'asked'; return this.ask(h, ask.table) }
    const T = near(this.tables.filter(T => T.state === 'done' && mine(T)).map(table => ({ table })), a => a.table.stand()); if (T) { T.table.state = 'idle'; return this.clear(h, T.table) } return null
  }
  /** what will it be? */
  private *ask(h: Hand, T: Table): Script {
    const H = this.H, g = h.g; yield* h.go(() => T.stand(), { look: () => T.centre() }); h.pad = 1; g.has('pad', 'handL', { turn: [-1.1, 0, 0] }); g.has('pencil', 'handR', { turn: [0.5, 0, 0] }); const up = T.party.up, a = up[0]; if (!a) { h.pad = 0; h.take(); return } for (const o of up) o.perf.after(rnd(0, 0.6), () => o.look(g, 2.6)); yield H.say(g, ...choose(H.takes[h.id] ?? H.asks)) + 0.4
    const n = Math.min(3, up.length); for (let i = 0; i < n; i++) { const o = up[(i * 2 + Math.floor(rnd(2))) % up.length]; g.look(o, 2.2); if (H.say(o, ...choose(T.odd ? H.thanks : H.asks)) === 0) T.party.mumble(o, 1.1, 'x', 'happy'); yield rnd(0.9, 1.5); o.perf.hush(); if (Math.random() < 0.7) g.perf.do('nod', { size: 0.7 }) }
    h.pad = 0; g.has(null, 'handL'); g.has(null, 'handR'); T.state = 'cooking'; T.t = 0; yield* h.go(() => H.pass(h), { look: () => H.out[1] }); const t: Ticket = { table: T, what: choose(T.likes), left: rnd(6, 13) * this.pace, dish: null, by: null }; this.tickets.push(t); H.call(t, h); g.perf.do('point', { pri: 3 }); yield 1.1
  }
  /** and here it is */
  private *bring(h: Hand, t: Ticket): Script {
    const H = this.H, T = t.table, g = h.g; yield* h.go(() => H.pass(h), { look: () => H.out[1] }); g.top = 1.04; yield* h.stoop(() => { H.hatch.take(t.dish); if (t.dish) this.free.push(H.out.indexOf(t.dish.p)); h.take(t.what); H.sound('put', h.p) }); yield 0.2
    yield* h.go(() => T.stand(), { look: () => T.centre() }); g.top = T.mid.y; const up = T.party.up; for (const o of up) { o.perf.after(rnd(0, 0.5), () => { o.look(() => T.centre().setY(T.centre().y + T.mid.y), 2.8); o.perf.feel(choose<Emotion>(['delighted', 'excited', 'happy', 'amazement']), 1, 2.6) }) }
    H.say(g, ...choose(H.lands[h.id] ?? H.lands.any)); yield* h.stoop(() => { const from = h.palm(); h.take(); this.lay(T, t.what, from); H.sound('put', T.centre()) }); this.tickets = this.tickets.filter(x => x !== t); this.eat(T); if (up.length) { const o = choose(up); yield 0.4; H.say(o, ...choose(H.thanks)); g.look(o, 1.4); yield 0.8; o.perf.hush() } g.perf.settle()
  }
  /** down it goes, and room is made */
  lay(T: Table, what: Thing, from: THREE.Vector3 | null = null) {
    T.served.forEach(d => T.spread.take(d)); T.served = []; const at = T.mid.clone(), n = what === 'wobbler' ? 3 : 1, f = from && T.spread.here(from); for (let i = 0; i < n; i++) { const o = n > 1 ? V(Math.cos(i * 2.1) * 0.12, 0.012, Math.sin(i * 2.1) * 0.12) : V(); T.served.push(T.spread.put(what, at.clone().add(o), { jig: what === 'wobbler' ? 0.09 : undefined, from: f && f.clone().add(o) })) } if (n > 1) T.served.push(T.spread.put('plate', at, { k: 1.25, from: f && f.clone() }))
  }
  private *clear(h: Hand, T: Table): Script {
    const H = this.H, g = h.g; yield* h.go(() => T.stand(), { look: () => T.centre() }); g.top = T.mid.y; yield* h.stoop(() => { T.spread.take(...T.served, ...T.dirty); T.served = []; T.dirty = []; h.take('plates'); H.sound('clear', T.centre()) }); h.bump(); this.hungry(T, rnd(4, 14)); yield* h.go(() => H.pass(h), { look: () => H.out[1] }); g.top = 1.04; yield* h.stoop(() => { h.take(); H.sound('clear', h.p) }); yield 0.3
  }
  /** what a table looks like as it goes down */
  private eaten: Partial<Record<Thing, Thing[]>> = { pizza: ['pizza5', 'pizza2', 'pan'], margherita: ['crumbs'], melt: ['crumbs'], wobbler: [], lasagne: ['crumbs'], soup: [], horizon: [], sundae: [], chips: [] }
  update(dt: number, others: { p: THREE.Vector3 }[]) {
    this.hush -= dt; const near = [...others, ...this.hands.filter(h => !h.off)]
    for (const T of this.tables) { T.t -= dt; if (T.state !== 'eating') continue; const d = T.served[0], L = d && this.eaten[d.what]; if (L?.length && d.age > 40) { const to = L[0]; d.what = to; d.age = 1 } else if (d && d.what === 'pizza5' && d.age > 45) { d.what = 'pizza2'; d.age = 1 } else if (d && d.what === 'pizza2' && d.age > 40) { d.what = 'pan'; d.age = 1 } if (T.t < 0) { T.state = 'done'; T.t = 0; this.H.change?.(T) } }
    for (const t of this.tickets) if (!t.dish && (t.left -= dt) < 0 && this.free.length) { const i = this.free.shift()!, p = this.H.out[i]; t.dish = this.H.hatch.put(t.what, p); this.H.ready(t) }
    for (const h of this.hands) { if (h.off) continue; h.mind(near, dt); h.update(dt); if (!h.dir.running('job') && h.job !== 'off') { const j = this.next(h); if (j) void h.dir.run('job', j) } }
  }
  /** everybody stop what they're doing: it's a different time of day */
  reset() { for (const h of this.hands) { h.dir.cancel('job'); h.take(); h.pad = 0 } this.tickets = []; this.H.hatch.clear(); this.free = [0, 1, 2, 3]; this.tables = [] }
}
