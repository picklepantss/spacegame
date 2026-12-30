/** Three times round, and whoever's back first. */
import * as THREE from 'three'
import { clamp, damp, rnd } from '../core/math'
import { copy } from './crew'
import { Course, Put } from './course'
import type { Karting } from './karting'
import type { Kart } from './kart'
import { nth } from './hud'
import { Pilot } from './pilot'
import type { Moment, Rival } from './rivals'

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z)
interface Entry { k: Kart; pilot: Pilot; r: Rival | null; name: string; colour: string; prog: number; s: number; done: number; place: number; quiet: number; was: number }
interface Bit { what: Put; p: THREE.Vector3; yaw: number; o: THREE.Object3D; gone: number; s: number }
export interface Result { place: number; time: number; best: number; order: string[] }
export const clock = (t: number) => `${Math.floor(t / 60)}:${(t % 60).toFixed(1).padStart(4, '0')}`

/** what's been put out along the way */
export class Course_ {
  g = new THREE.Group(); bits: Bit[] = []; private t = 0; lamps: THREE.Object3D[] = []; private K: Karting; private lightsAt!: THREE.Object3D
  constructor(K: Karting, public C: Course, o: { arch?: boolean; lift?: number } = {}) {
    this.K = K; const y0 = o.lift ?? 0.015
    for (const t of C.plan.things) { const s = t.s * C.len, p = C.at(s, t.x), yaw = C.yaw(s) + (t.yaw ?? 0), q = copy(K.K, t.what === 'fizz' ? 'bottle' : t.what); q.position.copy(p); q.rotation.y = yaw + (t.what === 'ramp' ? 0 : Math.PI); if (t.what === 'fizz') q.position.y += 0.25; else q.position.y += y0; this.g.add(q); this.bits.push({ what: t.what, p: p.clone(), yaw, o: q, gone: 0, s })
      if (t.what === 'ramp') { q.rotation.y = yaw + Math.PI; K.road.ramps.push({ p: q.position, yaw, w: 0.8, l: 0.85, h: 0.52, o: q }) } if (t.what === 'fizz') q.scale.setScalar(1.7) }
    // which way it goes, wherever it bends a lot
    for (let s = 4, last = -99; s < C.len - 3; s += 1) { const b = C.curve(s); if (Math.abs(b) > 0.11 && s - last > 9) { last = s; const side = b > 0 ? -1 : 1, a = copy(K.K, 'arrow'), p = C.at(s + 1.5, side * (C.width(s) + 0.75)); a.position.copy(p); a.position.y = K.road.floor(p.clone().setY(p.y + 0.6), 0.6); a.rotation.y = C.yaw(s) + Math.PI + (b > 0 ? 0 : Math.PI); a.scale.setScalar(0.92); this.g.add(a) } }
    if (o.arch !== false) { const a = copy(K.K, 'gantry'), p = C.at(0), yaw = C.yaw(0); a.position.copy(p); a.rotation.y = yaw + Math.PI; const w = clamp((C.width(0) + 1.05) / 2.55, 0.7, 1.4); a.scale.set(w, 1, 1); this.g.add(a); const L = (this.lightsAt = new THREE.Group()), box = copy(K.K, 'lights'); L.add(box); L.position.copy(p); L.position.y += 1.98; L.rotation.y = yaw + Math.PI; this.g.add(L); for (const n of ['off', 'red', 'amber', 'green']) for (let i = 0; i < 3; i++) { const b = copy(K.K, n); b.position.set(-0.34 + i * 0.34, 0.17, 0.10); b.visible = n === 'off'; b.name = n + i; L.add(b); this.lamps.push(b) } }
    K.g.add(this.g)
  }
  light(k: 'off' | 'red' | 'amber' | 'green') { for (const l of this.lamps) l.visible = k === 'red' ? l.name === 'red0' || l.name === 'off1' || l.name === 'off2' : k === 'amber' ? l.name === 'red0' || l.name === 'amber1' || l.name === 'off2' : l.name.startsWith(k) }
  away() { this.g.removeFromParent(); const R = this.K.road; R.ramps = R.ramps.filter(r => r.o.parent && !this.g.children.includes(r.o)) }
  update(dt: number) { this.t += dt; for (const b of this.bits) if (b.what === 'fizz') { b.gone = Math.max(0, b.gone - dt); b.o.visible = b.gone <= 0; b.o.rotation.y += dt * 2.2; b.o.position.y = b.p.y + 0.24 + Math.sin(this.t * 3 + b.s) * 0.06 } }
  /** has it just gone over anything? */
  over(k: Kart, his: boolean): 'pad' | 'fizz' | null {
    for (const b of this.bits) { const dx = k.pos.x - b.p.x, dz = k.pos.z - b.p.z; if (Math.abs(k.pos.y - b.p.y) > 1.2) continue; if (b.what === 'pad' && k.grounded) { const s = Math.sin(b.yaw), c = Math.cos(b.yaw), a = dx * s + dz * c, x = dx * c - dz * s; if (Math.abs(a) < 0.95 && Math.abs(x) < 0.95 && k.boost < 0.55) { k.shove(0.95, 1); return 'pad' } } if (b.what === 'fizz' && his && b.gone <= 0 && dx * dx + dz * dz < 1.1) { b.gone = 9; return 'fizz' } } return null
  }
}

export class Race {
  phase: 'grid' | 'count' | 'go' | 'done' = 'grid'; t = 0; all: Entry[] = []; me: Entry; course: Course; private ct = 0; private n = 4; private out: ((r: Result) => void) | null = null; private lapAt = 0; private best = 1e9; private lap = 0; private astray = 0; private wrong = 0; private barkT = 2; private tail = 0; private grit = 0
  constructor(public K: Karting, public set: Course_, rivals: Rival[], public o: { level: number; laps?: number }) {
    this.course = set.C; const m = K.mine; this.me = { k: m, pilot: new Pilot(m, 0.95), r: null, name: 'Ham', colour: '#f2b01e', prog: 0, s: 0, done: 0, place: 1, quiet: 0, was: 0 }; this.all = [this.me, ...rivals.map(r => ({ k: r as Kart, pilot: r.pilot, r, name: r.name, colour: r.spec.colour, prog: 0, s: 0, done: 0, place: 1, quiet: rnd(3, 7), was: 0 }))]
    K.hud.course(this.course, this.all.map(e => e.colour)); this.line()
  }
  get laps() { return this.o.laps ?? this.course.plan.laps }
  /** everybody in their places. He's at the back: somebody has to be */
  private line() {
    const C = this.course, N = this.all.length, order = [...this.all.slice(1), this.me]; order.forEach((e, i) => { const s = -1.5 - i * 1.75, x = (i % 2 ? 1 : -1) * Math.min(0.72, C.width(0) * 0.48), p = C.at(s, x); p.y += 0.05; e.k.place(p, C.yaw(s)); e.s = ((s % C.len) + C.len) % C.len; e.prog = s; e.pilot.s = e.s; e.done = 0; e.place = i + 1; e.was = i + 1; if (e.r) e.r.show(true) }); void N; this.set.light('off')
  }
  /** lights, and off */
  start() { this.phase = 'count'; this.ct = 0.7; this.n = 3; this.t = 0; this.lapAt = 0; this.K.hud.race(true); return new Promise<Result>(ok => (this.out = ok)) }
  /** may he touch anything yet? */ get held() { return this.phase === 'grid' || this.phase === 'count' }
  get over() { return this.phase === 'done' }
  /** what happens to his own hands once it's finished */
  hands(dt: number) { return this.me.pilot.think(dt, this.course, []) }
  private say(e: Entry, m: Moment) { if (!e.r || e.quiet > 0 || this.barkT > 0) return; const G = this.K.game, r = e.r; if (r.pos.distanceTo(G.player.pos) > 11) return; const s = r.line(m); e.quiet = rnd(7, 12); this.barkT = 1.7; for (const x of r.riders.slice(0, 1)) x.a.talking = 0.3 + s.length * 0.045; G.ui.bark(r, () => r.head(), s, 1.6 + s.length * 0.03); G.sound.blip(r.spec.hz, r.spec.wave, r.pos) }
  step(dt: number) {
    const G = this.K.game, S = G.sound, H = this.K.hud, C = this.course, me = this.me; this.set.update(dt); this.barkT -= dt; for (const e of this.all) e.quiet -= dt
    if (this.phase === 'count') { H.at(me.place, 1, this.laps); this.ct -= dt; if (this.ct <= 0) { if (this.n > 0) { this.set.light(this.n === 3 ? 'red' : this.n === 2 ? 'amber' : 'amber'); H.shout(String(this.n)); S.beepAt(440, 0.16); this.n--; this.ct = 0.85; for (const e of this.all) e.k.onHop() } else { this.set.light('green'); H.shout('GO!', 'away'); S.beepAt(880, 0.5); this.phase = 'go'; this.t = 0; this.grit = 0.4; /* first away */ if (this.K.keen) { me.k.shove(0.9, 1); H.hint('Flying start!', 1.6) } } } }
    const going = this.phase === 'go' || this.phase === 'done'; if (going) this.t += dt; void this.grit
    // the others
    const mine = Math.max(7.6, me.k.stats.top), others = this.all.map(e => ({ pos: e.k.pos, u: e.k.u, e }))
    for (const e of this.all) { if (!e.r) continue; const r = e.r; if (going) { const gap = me.prog - e.prog, L = this.o.level + (1 - r.spec.tidy) * -0.05 + (r.spec.id === 'vander' ? 0.03 : 0), f = e.done || me.done ? 0.9 : L + clamp(gap * 0.013, -0.24, 0.08) - (this.t < 2 ? 0.10 : 0); r.stats.top = damp(r.stats.top, mine * f, 2, dt); r.step(dt, r.pilot.think(dt, C, others.filter(o => o.e !== e))) } r.act(dt); if (going) this.set.over(r, false); if (r.speed > 1) this.K.fuss(r, dt) }
    // manners
    for (let i = 0; i < this.all.length; i++) for (let j = i + 1; j < this.all.length; j++) { const a = this.all[i], b = this.all[j], v = a.k.meet(b.k); if (v > 1.4) { S.bonk(Math.min(1, v / 6), i ? a.k.pos : undefined); if (i === 0) { G.fx.star(a.k.pos.clone().lerp(b.k.pos, 0.5).add(V(0, 0.5, 0)), 0.14); this.say(b, 'bump') } } }
    // where everybody's got to
    for (const e of this.all) { const f = C.find(e.k.pos, e.s); let d = f.s - e.s; if (d > C.len / 2) d -= C.len; if (d < -C.len / 2) d += C.len; if (Math.abs(d) < 6) { e.prog += d; e.s = f.s; if (!e.r) { e.pilot.s = f.s; this.lost(dt, f.d, d / Math.max(dt, 1e-3), f.s) } } if (!e.done && e.prog >= this.laps * C.len) { e.done = this.t; if (e === me) this.finish(); else if (this.phase === 'go') this.say(e, 'pass') } }
    const rank = [...this.all].sort((a, b) => (a.done && b.done ? a.done - b.done : a.done ? -1 : b.done ? 1 : b.prog - a.prog)); rank.forEach((e, i) => (e.place = i + 1))
    if (this.phase === 'go') for (const e of this.all) if (e.r && e.was !== e.place) { if (this.t > 2.5) { if (e.place < me.place && e.was > me.was) this.say(e, 'pass'); else if (e.place > me.place && e.was < me.was) { this.say(e, 'passed'); e.r.feel('shocked', 1, 1.4) } } e.was = e.place } if (this.phase === 'go') me.was = me.place
    // his own
    if (this.phase === 'go') { const got = this.set.over(me.k, true); if (got === 'fizz') { this.K.sip(); S.pop() } H.at(me.place, clamp(Math.floor(me.prog / C.len) + 1, 1, this.laps), this.laps); const lap = Math.floor(me.prog / C.len); if (lap > this.lap && lap < this.laps) { const t = this.t - this.lapAt; if (t < this.best) this.best = t; this.lapAt = this.t; this.lap = lap; H.shout(lap === this.laps - 1 ? 'Last lap!' : `Lap ${lap + 1}`, 'mid'); S.pluck(undefined, 784); if (lap === this.laps - 1) S.beepAt(660, 0.2) } }
    /* everybody else has gone in for their tea */ if (this.phase === 'go' && this.all.every(e => e.done || e === me)) { const w = this.waited; this.waited += dt; if (w < 8 && this.waited >= 8) H.hint('They\u2019re all in. Nearly there!', 3); if (this.waited > 22) this.retire() }
    this.all.forEach((e, i) => H.dot(i, e.k.pos.x, e.k.pos.z))
    if (this.phase === 'done' && this.out && (this.tail += dt) > 2.8) { for (const e of this.all) if (!e.done) e.done = this.t + Math.max(0.4, (this.laps * C.len - e.prog) / 8); const order = [...this.all].sort((a, b) => a.done - b.done); order.forEach((e, i) => (e.place = i + 1)); const f = this.out; this.out = null; f({ place: me.place, time: this.gaveUp ? 1e9 : me.done, best: this.best, order: order.map(e => e.name) }) }
  }
  /** facing the wrong way, or in somebody's flowerbed */
  private lost(dt: number, d: number, v: number, s: number) {
    if (this.phase !== 'go') return; const k = this.me.k, C = this.course; this.wrong = v < -1.5 ? this.wrong + dt : Math.max(0, this.wrong - dt * 2); this.astray = d > C.width(s) + 2.2 || k.pos.y < C.at(s).y - 1.6 ? this.astray + dt : 0; if (this.wrong > 1.1) { this.K.hud.hint('The other way!', 1); this.wrong = 0.6 } void 0; if (this.astray > (k.pos.y < C.at(s).y - 1.6 ? 0.25 : 1.5)) this.rescue()
  }
  /** enough, thank you */ private waited = 0; gaveUp = false
  retire() { if (this.phase !== 'go' || this.gaveUp) return; this.gaveUp = true; this.me.done = this.t + 999; this.phase = 'done'; this.tail = 1.6 }
  /** back on the road */
  rescue() { const C = this.course, k = this.me.k, s = C.safe(this.me.s), p = C.at(s, C.within(s, 0)); p.y += 0.6; k.place(p, C.yaw(s)); k.ghost = 1.5; k.u = 3; this.astray = 0; this.K.game.sound.boing(); this.K.back() }
  private finish() { const G = this.K.game, H = this.K.hud, p = [...this.all].filter(e => e.done && e !== this.me).length + 1; this.phase = 'done'; this.tail = 0; const t = this.t - this.lapAt; if (t < this.best) this.best = t; H.shout(p === 1 ? 'First!' : nth(p) + '!', 'mid' + (p === 1 ? ' away' : '')); if (p === 1) G.sound.fanfare(); else G.sound.star(); this.K.me.cheer = p === 1 ? 6 : 1.5; G.player.mien(p === 1 ? 'delighted' : 'happy', 1); for (const e of this.all) if (e.r) { e.quiet = 0; e.r.feel(p === 1 ? 'amazement' : 'happy', 1, 4) } }
  rows(r: Result) { return r.order.map((n, i) => { const e = this.all.find(e => e.name === n)!; return { n: i + 1, name: e.name, colour: e.colour, time: e === this.me && this.gaveUp ? '\u2014' : clock(e.done), me: e === this.me } }) }
}
