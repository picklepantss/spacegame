/**
 * The Yoohoo. Two buttons, one wheel, one aerial. YOO means yes, HOO means no, and the wheel goes round.
 * There's no list of anything: there's a drum with one thing on it at a time, and you turn it until it's the thing you wanted.
 * What it knows comes from outside (see gameplay/yoo.ts); this is only the gadget.
 */
import type { Emotion } from '../acting/expressions'
import type { Sound } from '../core/audio'
import type { Npc } from '../characters/npc'
import type { Letter, Post } from '../life/post'
import { type Art, H, Pixels, W, wide, wrapped } from './pixels'
import { ICON, spin } from './yoo-art'

export interface Contact { id: string; name: string; /** a live picture */ npc?: Npc; /** or one he's drawn */ doodle?: Art; where: () => string; voice: number; wave?: OscillatorType; /** doesn't take calls */ mute?: boolean }
export interface Pin { /** what it's marked with */ mark: string; id: string; name: string; /** squares across and down */ x: number; y: number; who: () => string }
export interface Chart { w: number; h: number; a: Uint8Array; pins: Pin[]; you: () => [number, number, number]; folk: () => { x: number; y: number; id: string }[] }
export interface Note { s: string; done?: boolean; big?: boolean }
export interface Tune { name: string; what: string; play: () => void }
/** one end of a conversation */
export interface Line { say: (s: string, mood?: Emotion) => Promise<void>; ask: (s: string, choices: string[], mood?: Emotion) => Promise<number>; /** a wait, with something on the screen */ hold: (secs: number, what?: string) => Promise<void> }
export interface Insides { sound: Sound; face: (n: Npc, size: number) => Uint8Array | null; express: (c: Contact, s: string, mood?: Emotion) => void; sound_: (c: Contact) => void; people: () => Contact[]; post: Post; chart: () => Chart | null; notes: () => Note[]; tunes: () => Tune[]; tune: { get: () => number; set: (k: number) => void }; call: (c: Contact) => void; point: (p: Pin | null) => void; pointed: () => string; away: () => void; blame: (who: string) => string }
const HUNG = new Error('hung up'), clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v)), T0 = 11, FLOOR = H - 11, SPAN = FLOOR - T0

/** one thing you can be looking at */
abstract class Page {
  t = 0; constructor(protected y: Yoohoo) {} get px() { return this.y.px } get in() { return this.y.in }
  abstract draw(): void; tick(dt: number) { this.t += dt } roll(_d: number) {} yoo() {} /** true if that meant something here */ hoo() { return false } /** touched at */ tap(_x: number, y: number) { if (y < T0 + SPAN * 0.24) this.y.roll(-1); else if (y > FLOOR - SPAN * 0.24) this.y.roll(1); else this.y.yoo() }
  title = ''; hint: [string, string] = ['', 'back']; open() {}
  /** the strip along the top and the one along the bottom */
  protected trim() { const p = this.px, t = this.y.clock; p.all(); p.box(0, 0, W, T0 - 1, 3); p.box(0, T0 - 1, W, 1, 3); p.text(this.title, 4, 2, 0, { bold: true }); for (let i = 0; i < 4; i++) p.box(W - 25 + i * 3, 8 - i * 2 + 0, 2, i * 2 + 1, Math.sin(t * 0.7) * 1.2 + 3.1 > i ? 0 : 2); { const b = t % 6 > 5.8; p.slab(W - 12, 2, 9, 7, 0); p.dot(W - 10, b ? 5 : 4, 3); p.dot(W - 6, b ? 5 : 4, 3); if (!b) { p.dot(W - 10, 5, 3); p.dot(W - 6, 5, 3) } p.dot(W - 3, 4, 0); p.dot(W - 3, 5, 0); p.dot(W - 9, 7, 3); p.dot(W - 8, 7, 3); p.dot(W - 7, 7, 3) }
    p.box(0, FLOOR, W, H - FLOOR, 1); p.box(0, FLOOR, W, 1, 3); const [a, b] = this.hint; if (a) { p.disc(6, FLOOR + 6, 3, 0); p.text(a, 12, FLOOR + 3, 3) } if (b) { p.text(b, W - 13 - wide(b), FLOOR + 3, 3); p.disc(W - 7, FLOOR + 6, 3, 3) } }
  /** a face on a card */
  protected face(c: Contact, x: number, y: number, n: number) { const p = this.px, d = c.npc && this.in.face(c.npc, n); if (d) p.photo(d, n, x, y); else if (c.doodle) p.draw(c.doodle, Math.round(x + (n - c.doodle.w) / 2), y + n - c.doodle.h) }
}
/** things on a drum */
abstract class Drum extends Page {
  sel = 0; pos = 0; abstract get n(): number; abstract card(i: number, y: number, on: boolean): void; protected step = SPAN
  roll(d: number) { if (this.n < 2) { this.pos += d * 0.18; return } this.sel += d } get k() { return ((this.sel % this.n) + this.n) % this.n }
  tick(dt: number) { super.tick(dt); this.pos += (this.sel - this.pos) * (1 - Math.exp(-13 * dt)) }
  draw() { const p = this.px, n = this.n; p.all(); p.box(0, 0, W, H, 0); p.within(0, T0, W, SPAN); if (n) for (let i = Math.floor(this.pos - 0.02); i <= Math.ceil(this.pos + 0.02); i++) { const y = T0 + (i - this.pos) * this.step; if (y > FLOOR || y < T0 - this.step) continue; p.oy = Math.round(y); this.card(((i % n) + n) % n, 0, Math.abs(i - this.pos) < 0.5); p.oy = 0; const e = Math.round(y + this.step) - 1; if (e < FLOOR && e > T0) p.box(0, e, W, 1, 3) }
    // the curve of it
    const v = Math.min(1, Math.abs(this.sel - this.pos) * 3); if (v > 0.03) { p.haze(0, T0, W, 7, 2, v * 0.6); p.haze(0, FLOOR - 7, W, 7, 2, v * 0.6) } if (n > 1) { const b = this.t % 1.6 < 0.8 ? 0 : 1; p.text('\u25B2', W - 9, T0 + 2 - b, 3); p.text('\u25BC', W - 9, FLOOR - 10 + b, 3) } this.trim() }
}

// ---------------------------------------------------------------- what's on it
class Front extends Drum {
  title = 'YOOHOO'; hint: [string, string] = ['open', 'away']; private cards = ['people', 'post', 'map', 'notes', 'noise'] as const; get n() { return this.cards.length }
  card(i: number, _y: number, _on: boolean) {
    const p = this.px, k = this.cards[i], N = this.in.post.unread(), M = this.in.post.missed.length, t = this.t; p.haze(0, 0, W, SPAN, 1, 0.32); p.disc(W / 2, 36, 33, 0); ICON[k](p, W / 2, 37, t, k === 'post' ? N : 0)
    const names = { people: 'PEOPLE', post: 'POST', map: 'WHERE AM I', notes: 'THINGS TO DO', noise: 'NOISES' }, sub = { people: M ? `you missed ${M === 1 ? 'one' : M}` : 'ring somebody', post: N ? `${N} you haven\u2019t read` : 'all read. Well done', map: 'here, mostly', notes: 'written by you', noise: this.in.tunes()[this.in.tune.get()].name.toLowerCase() }
    const w = p.bigWide(names[k]), big = w < W - 8; p.box(0, 71, W, 28, 0); p.box(0, 70, W, 1, 3); if (big) p.big(names[k], Math.round((W - w) / 2), 73, 3); else p.mid(names[k], 77, 3, { bold: true }); p.mid(sub[k], big ? 89 : 88, 2)
  }
  yoo() { const y = this.y, k = this.cards[this.k]; y.push(k === 'people' ? new People(y) : k === 'post' ? new Threads(y) : k === 'map' ? new Map_(y) : k === 'notes' ? new Notes(y) : new Noises(y)) }
}
class People extends Drum {
  title = 'PEOPLE'; hint: [string, string] = ['ring', 'back']; get n() { return this.in.people().length }
  card(i: number, _y: number) { const p = this.px, c = this.in.people()[i], miss = this.in.post.missed.some(m => m.who === c.id); spin(p, W / 2, 38, 78, c.id, this.t); this.face(c, W / 2 - 34, 7, 68); p.box(0, 75, W, 1, 3); p.box(0, 76, W, 23, 0); p.mid(c.name.toUpperCase(), 78, 3, { bold: true }); p.mid(miss ? 'rang you!' : c.where(), 89, 2) }
  yoo() { const c = this.in.people()[this.k]; if (c) this.in.call(c) }
}
class Threads extends Drum {
  title = 'POST'; hint: [string, string] = ['read', 'back']; get n() { return this.in.post.who.length }
  draw() { super.draw(); if (!this.n) { const p = this.px; p.mid('Nothing yet.', 50, 3, { bold: true }); p.mid('Do something', 64, 2); p.mid('worth writing about.', 74, 2) } }
  card(i: number, _y: number) { const p = this.px, id = this.in.post.who[i], c = this.y.contact(id), l = this.in.post.last(id)!, n = this.in.post.unread(id); p.box(0, 0, 44, SPAN, 1); spin(p, 22, 24, 22, id, this.t, 44); this.face(c, 1, 3, 42); p.box(44, 0, 1, SPAN, 3); p.box(0, 45, 44, 1, 3); { const w = wide(c.name); if (w > 40) wrapped(c.name, 40).slice(0, 3).forEach((s, k) => p.mid(s, 49 + k * 9, 3, { x: 22 })); else p.mid(c.name, 50, 3, { x: 22 }) } if (n) { p.slab(5, 80, 34, 13, 3); p.mid(n > 1 ? `${n} NEW` : 'NEW', 83, 0, { x: 22 }) }
    const all = this.in.post.from(id), L: string[] = []; for (let q = all.length - 1; q >= 0 && L.length < 9; q--) { const m = wrapped((all[q].mine ? 'you: ' : '') + all[q].text, 72); if (L.length && L.length + m.length > 9) break; L.unshift(...m) } void l; L.slice(0, 9).forEach((s, k) => p.text(k === 8 && L.length > 9 ? s + '\u2026' : s, 49, 4 + k * 10, n ? 3 : 2)) }
  yoo() { const id = this.in.post.who[this.k]; if (id) this.y.push(new Thread(this.y, id)) }
}
/** a long piece of paper */
abstract class Scroll extends Page {
  at = 0; aim = 0; tall = 0; protected most() { return Math.max(0, this.tall - SPAN) } roll(d: number) { this.aim = clamp(this.aim + d * 20, 0, this.most()) } tick(dt: number) { super.tick(dt); this.at += (this.aim - this.at) * (1 - Math.exp(-14 * dt)) }
  protected edges() { const p = this.px, b = this.t % 1.6 < 0.8 ? 0 : 1; if (this.aim > 2) p.text('\u25B2', W - 9, T0 + 2 - b, 3); if (this.aim < this.most() - 2) p.text('\u25BC', W - 9, FLOOR - 10 + b, 3) }
}
class Thread extends Scroll {
  hint: [string, string] = ['ring', 'back']; private laid: { l: Letter; L: string[]; y: number; h: number; w: number }[] = []; private seen = 0; private pick = 0; private newest = 0
  constructor(y: Yoohoo, private who: string) { super(y); this.title = y.contact(who).name.toUpperCase() } private get ask() { const l = this.in.post.last(this.who); return l?.ask && !l.mine ? l : null }
  open() { this.lay(); this.aim = this.at = this.most() }
  private lay() { const all = this.in.post.from(this.who); let y = 5; this.laid = all.map(l => { const L = wrapped(l.text, 88), w = Math.max(...L.map(s => wide(s))) + 10, h = L.length * 9 + 6, o = { l, L, y, h, w }; y += h + 5; return o }); const a = this.ask; if (a) y += 4 + a.ask!.length * 12; this.tall = y + 2; if (all.length !== this.seen) { if (this.seen) { this.aim = this.most(); this.newest = 0 } this.seen = all.length; this.pick = 0 } this.in.post.read(this.who) }
  roll(d: number) { const a = this.ask; if (a && this.aim >= this.most() - 1) { const k = this.pick + d; if (k >= 0) { this.pick = Math.min(k, a.ask!.length - 1); return } } super.roll(d) }
  tick(dt: number) { super.tick(dt); this.newest += dt; this.lay(); this.hint = this.ask ? ['say it', 'back'] : this.y.contact(this.who).mute ? ['', 'back'] : ['ring', 'back'] }
  yoo() { const a = this.ask; if (a) { this.in.post.answer(a, this.pick); this.in.sound.yoo('send') } else { const c = this.y.contact(this.who); if (!c.mute) this.in.call(c); else this.y.nope() } }
  tap(x: number, y: number) { const a = this.ask; if (a) { const top = T0 + this.tall - 2 - a.ask!.length * 12 - Math.round(this.at), k = Math.floor((y - top) / 12); if (k >= 0 && k < a.ask!.length) { this.pick = k; this.yoo(); return } } if (y > FLOOR) super.tap(x, H / 2) }
  draw() {
    const p = this.px; p.all(); p.box(0, 0, W, H, 0); p.haze(0, T0, W, SPAN, 1, 0.30); p.within(0, T0, W, SPAN); p.oy = T0 - Math.round(this.at)
    this.laid.forEach((q, i) => { if (q.y + q.h < this.at || q.y > this.at + SPAN) return; const me = q.l.mine, x = me ? W - 5 - q.w : 5, up = i === this.laid.length - 1 && this.newest < 0.25 ? Math.round((0.25 - this.newest) * 24) : 0; p.slab(x, q.y + up, q.w, q.h, me ? 3 : 0, 3); if (me) { p.box(x + q.w - 7, q.y + q.h + up, 4, 1, 3); p.box(x + q.w - 5, q.y + q.h + 1 + up, 2, 1, 3) } else { p.box(x + 3, q.y + q.h - 1 + up, 4, 1, 0); p.dot(x + 2, q.y + q.h + up, 3); p.dot(x + 3, q.y + q.h + up, 0); p.dot(x + 4, q.y + q.h + up, 0); p.dot(x + 5, q.y + q.h + up, 3); p.dot(x + 3, q.y + q.h + 1 + up, 3); p.dot(x + 4, q.y + q.h + 1 + up, 3) } q.L.forEach((s, k) => p.text(s, x + 5, q.y + 4 + k * 9 + up, me ? 0 : 3)) })
    const a = this.ask; if (a) { const y0 = this.tall - 2 - a.ask!.length * 12; a.ask!.forEach((s, k) => { const on = k === this.pick, w = wide(s) + 16, x = W - 5 - w; p.slab(x, y0 + k * 12, w, 11, on ? 2 : 0, 3); p.text(s, x + 5, y0 + 2 + k * 12, on ? 0 : 3); if (on) p.text('<', x + w - 8 + (this.t % 0.8 < 0.4 ? 0 : 1), y0 + 1 + k * 12, 0) }) } p.oy = 0; this.edges(); this.trim()
  }
}
class Notes extends Scroll {
  title = 'THINGS TO DO'; private L: { s: string; y: number; n: Note; first: boolean }[] = []
  open() { let y = 6; for (const n of this.in.notes()) { wrapped(n.s, n.big ? 112 : 100, n.big).forEach((s, i) => { this.L.push({ s, y, n, first: i === 0 }); y += 11 }); y += 4 } this.tall = y + 4 }
  draw() { const p = this.px; p.all(); p.box(0, 0, W, H, 0); p.within(0, T0, W, SPAN); p.oy = T0 - Math.round(this.at); for (let y = 15; y < this.tall + SPAN; y += 11) p.box(0, y, W, 1, 1); p.box(14, 0, 1, this.tall + SPAN, 2); for (const l of this.L) { if (l.n.big) p.text(l.s, 18, l.y + 1, 3, { bold: true }); else { if (l.first) { p.slab(4, l.y + 1, 7, 7, 0, 3); if (l.n.done) p.text('\u2713', 5, l.y - 1, 2) } const e = p.text(l.s, 18, l.y + 1, l.n.done ? 2 : 3); if (l.n.done) p.line(17, l.y + 5, e, l.y + 4, 2) } } p.oy = 0; this.edges(); this.trim() }
}
class Noises extends Drum {
  title = 'NOISES'; hint: [string, string] = ['this one', 'back']; get n() { return this.in.tunes().length } open() { this.sel = this.pos = this.in.tune.get() } private going = 0
  roll(d: number) { super.roll(d); this.going = 0.5; this.in.sound.hush(); setTimeout(() => this.y.page === this && this.in.tunes()[this.k].play(), 180) } tick(dt: number) { super.tick(dt); this.going -= dt }
  card(i: number) { const p = this.px, u = this.in.tunes()[i], on = this.in.tune.get() === i; p.haze(0, 0, W, SPAN, 1, 0.4); p.disc(W / 2, 40, 34, 0); ICON.noise(p, W / 2, 41, this.t, i + 1); p.box(0, 75, W, 24, 0); p.box(0, 75, W, 1, 3); p.mid(u.name, 78, 3, { bold: true }); p.mid(on ? '\u2605 this one \u2605' : u.what, 89, 2) }
  yoo() { this.in.tune.set(this.k); this.in.tunes()[this.k].play() }
}
class Map_ extends Page {
  title = 'WHERE AM I'; hint: [string, string] = ['point me', 'back']; sel = -1; private ch = this.in.chart(); private vx = 0; private vy = 0
  open() { const c = this.ch; if (!c) { this.hint = ['', 'back']; return } const [x, y] = c.you(); this.vx = x; this.vy = y } roll(d: number) { const n = this.ch?.pins.length ?? 0; if (n) this.sel = (((this.sel + 1 + d) % (n + 1)) + n + 1) % (n + 1) - 1 }
  yoo() { const c = this.ch; if (!c) return this.y.nope(); const q = c.pins[this.sel]; if (!q) { this.in.point(null); return } const on = this.in.pointed() === q.id; this.in.point(on ? null : q); this.in.sound.yoo(on ? 'no' : 'point') }
  tick(dt: number) { super.tick(dt); const c = this.ch; if (!c) return; const q = c.pins[this.sel], [x, y] = q ? [q.x, q.y] : c.you(), k = 1 - Math.exp(-7 * dt); this.vx += (x - this.vx) * k; this.vy += (y - this.vy) * k; this.hint = [q ? (this.in.pointed() === q.id ? 'never mind' : 'point me') : '', 'back'] }
  draw() {
    const p = this.px, c = this.ch; p.all(); p.box(0, 0, W, H, 3); if (!c) { p.box(0, 0, W, H, 0); p.mid('It says', 40, 2); p.mid('\u201CSOMEWHERE ELSE\u201D.', 54, 3, { bold: true }); p.mid('It\u2019s not wrong.', 70, 2); this.trim(); return }
    const h = SPAN - 22, ox = Math.round(clamp(this.vx - W / 2, -6, Math.max(-6, c.w - W + 6))), oy = Math.round(clamp(this.vy - h / 2, -6, Math.max(-6, c.h - h + 6))); p.within(0, T0, W, h); for (let j = 0; j < h; j++) for (let i = 0; i < W; i++) { const x = i + ox, y = j + oy; if (x >= 0 && y >= 0 && x < c.w && y < c.h) p.dot(i, T0 + j, c.a[y * c.w + x]); else if ((x * 7 + y * 13) % 89 === 0) p.dot(i, T0 + j, 1) }
    p.ox = -ox; p.oy = T0 - oy; const b = this.t % 0.7 < 0.35; for (const [i, q] of c.pins.entries()) { const on = i === this.sel; if (on) { const r = 7 + (b ? 1 : 0); p.slab(q.x - r, q.y - r, r * 2 + 1, r * 2 + 1, 0, 3) } if (this.in.pointed() === q.id) p.text('\u2605', q.x - 3, q.y - 3, 3); else { p.slab(q.x - 5, q.y - 5, 11, 11, on ? 2 : 3); p.text(q.mark, q.x - Math.floor(wide(q.mark) / 2), q.y - 3, 0) } }
    for (const f of c.folk()) { p.box(f.x - 1, f.y - 1, 3, 3, 3); p.dot(f.x, f.y, b ? 0 : 1) } { const [x, y, a] = c.you(), s = Math.sin(a), k = Math.cos(a); p.disc(x, y, 3, 0); for (let i = 2; i < 6; i++) p.dot(Math.round(x + s * i), Math.round(y + k * i), 0); p.disc(x, y, 2, b ? 2 : 3) }
    p.all(); const q = c.pins[this.sel]; p.box(0, FLOOR - 22, W, 22, 0); p.box(0, FLOOR - 22, W, 1, 3); p.mid(q ? q.name.toUpperCase() : 'YOU ARE HERE', FLOOR - 19, 3, { bold: true }); p.mid(q ? q.who() : 'turn the wheel to look about', FLOOR - 9, 2); this.trim()
  }
}
/** somebody's ringing him */
class Ringing extends Page {
  hint: [string, string] = ['what?', 'not now']; constructor(y: Yoohoo, public c: Contact, private take: (yes: boolean) => void) { super(y) }
  draw() { const p = this.px, c = this.c, j = this.y.trill > 0 ? Math.round(Math.sin(this.t * 60) * 1.5) : 0; p.all(); p.box(0, 0, W, H, 0); spin(p, W / 2, 48, 110, c.id, this.t * 3); this.face(c, W / 2 - 34 + j, 14, 68); p.box(0, 83, W, 26, 0); p.box(0, 82, W, 1, 3); p.mid(c.name.toUpperCase(), 86, 3, { bold: true }); p.mid('is yoohooing you', 97, 2, { wave: this.t }); this.title = this.y.trill > 0 ? 'YOO-HOO!' : '...'; this.trim() }
  yoo() { this.take(true) } hoo() { this.take(false); return true } tap() { this.take(true) }
}
/** and when they've picked up */
export class Call extends Page {
  private s = ''; private n = 0; private typed = 0; private L: string[] = []; private opts: string[] | null = null; private pick = 0; private ok: ((k: number) => void) | null = null; private no: ((e: Error) => void) | null = null; private held = 0; private what = 'ringing'; private k = 0; live = false; over = false; private wait_ = 0
  constructor(y: Yoohoo, public c: Contact) { super(y); this.title = '' }
  get busy() { return this.n < this.s.length }
  /** their end of it */
  line: Line = { say: (s, m) => this.put(s, null, m).then(() => {}), ask: (s, o, m) => this.put(s, o, m), hold: (t, w = '') => new Promise((ok, no) => { if (this.over) return no(HUNG); this.held = t; this.what = w; this.s = ''; this.n = 0; this.opts = null; this.ok = ok as never; this.no = no }) }
  private put(s: string, o: string[] | null, m?: Emotion) { return new Promise<number>((ok, no) => { if (this.over) return no(HUNG); this.live = true; this.held = 0; this.s = s; this.n = 0; this.typed = 0; this.L = wrapped(s, W - 14); this.opts = o; this.pick = 0; this.wait_ = 0; this.ok = ok; this.no = no; this.in.express(this.c, s, m); this.y.aloud(s) }) }
  private go(k: number) { const f = this.ok; this.ok = this.no = null; f?.(k) }
  drop() { this.over = true; const f = this.no; this.ok = this.no = null; f?.(HUNG) }
  tick(dt: number) { super.tick(dt); if (this.held > 0) { if ((this.held -= dt) <= 0) { this.held = 0; this.go(0) } return } if (this.busy) { this.typed += dt * 34; while (this.typed > 1 && this.busy) { const c = this.s[this.n++]; this.typed -= /[.!?\u2026]/.test(c) && this.s[this.n] === ' ' ? 8 : c === ',' ? 4 : 1; if (/[\w\u2019]/.test(c) && this.k++ % 2 === 0) this.in.sound_(this.c) } } else this.wait_ += dt }
  roll(d: number) { if (this.opts && !this.busy) this.pick = clamp(this.pick + d, 0, this.opts.length - 1) }
  yoo() { if (this.held > 0) return; if (this.busy) { this.n = this.s.length; return } if (!this.ok) return; this.go(this.opts ? this.pick : 0) }
  hoo() { this.y.hangUp(this); return true }
  tap(x: number, y: number) { if (y > FLOOR) { if (x > W / 2) this.hoo(); else this.yoo(); return } if (this.opts && !this.busy) { const k = Math.floor((y - (FLOOR - 2 - this.opts.length * 11)) / 11); if (k >= 0 && k < this.opts.length) { this.pick = k; this.yoo() } return } this.yoo() }
  draw() {
    const p = this.px, c = this.c, o = this.opts && !this.busy ? this.opts : null; p.all(); p.box(0, 0, W, H, 0)
    if (this.held > 0) { spin(p, W / 2, 46, 110, c.id, this.t * 0.6); this.face(c, W / 2 - 34, 14, 68); if (this.what === 'ringing') { for (let i = 0; i < 3; i++) { const r = (this.t * 26 + i * 14) % 42; for (let a = -0.6; a < 0.6; a += 0.06) for (const q of [0, Math.PI]) p.dot(Math.round(W / 2 + Math.cos(a + q) * (30 + r)), Math.round(46 + Math.sin(a + q) * (30 + r)), 3) } } p.box(0, 83, W, 26, 0); p.box(0, 82, W, 1, 3); p.mid(c.name.toUpperCase(), 86, 3, { bold: true }); p.mid(this.what === 'ringing' ? 'yoohooing\u2026' : this.what, 97, 2, { wave: this.what === 'ringing' ? this.t : undefined }); this.hint = ['', 'hang up']; this.trim(); return }
    const th = this.L.length * 9 + (o ? o.length * 11 + 3 : 0) + 6, y0 = Math.min(FLOOR - th, 78), fy = Math.min(7, y0 - 66 + 5); p.within(0, 0, W, y0); spin(p, W / 2, 44, 110, c.id, this.t * 0.4); this.face(c, W / 2 - 34, fy + 6, 68); { const w = wide(c.name.toUpperCase(), true) + 9; p.slab(-2, 2, w, 12, 3); p.text(c.name.toUpperCase(), 3, 4, 0, { bold: true }) } p.all()
    p.box(0, y0, W, H - y0, 0); p.box(0, y0, W, 1, 3); let n = this.n; this.L.forEach((l, i) => { p.text(l.slice(0, Math.max(0, n)), 6, y0 + 4 + i * 9, 3); n -= l.length + 1 }); if (o) o.forEach((s, k) => { const on = k === this.pick, y = FLOOR - 2 - (o.length - k) * 11; if (on) p.slab(3, y, W - 6, 10, 2); p.text(s, on ? 12 : 9, y + 2, on ? 0 : 2); if (on) p.text('>', 6 + (this.t % 0.7 < 0.35 ? 0 : 1), y, 0) }); else if (!this.busy && this.ok && this.wait_ % 0.8 < 0.5) p.text('\u25BC', W - 9, FLOOR - 9, 3)
    this.hint = [o ? 'say it' : 'mm-hm', 'hang up']; const [a, b] = this.hint; p.box(0, FLOOR, W, H - FLOOR, 1); p.box(0, FLOOR, W, 1, 3); p.disc(6, FLOOR + 6, 3, 0); p.text(a, 12, FLOOR + 3, 3); p.text(b, W - 13 - wide(b), FLOOR + 3, 3); p.disc(W - 7, FLOOR + 6, 3, 3)
  }
}

// ---------------------------------------------------------------- the thing in your hand
const el = <K extends keyof HTMLElementTagNameMap>(t: K, c: string, p: HTMLElement, h = '') => { const e = document.createElement(t); e.className = c; e.innerHTML = h; p.append(e); return e }
export class Yoohoo {
  px: Pixels; clock = 0; on = false; private stack: Page[] = []; private box: HTMLElement; private aerial: HTMLElement; private ridges: HTMLElement; private live: HTMLElement; private lean = 0; private leanV = 0; private turn = 0; /** seconds of ringing left in this ring */ trill = 0; private stick = 0; private lit = 0; private cv: HTMLCanvasElement; private frame = 0; private lamp = 0
  constructor(root: HTMLElement, public in_: Insides, private contact_: (id: string) => Contact) {
    const b = (this.box = el('div', 'yh', root)); b.setAttribute('role', 'dialog'); b.ariaLabel = 'The Yoohoo'; this.aerial = el('div', 'yaer', b, '<i></i><b></b>'); const c = el('div', 'ycase', b); el('div', 'ybelly', c); el('div', 'yshine', c); el('div', 'yholes', c, '<i></i><i></i><i></i><i></i><i></i>'); const s = el('div', 'yglass', c); this.cv = el('canvas', '', s) as HTMLCanvasElement; el('div', 'yname', c, 'yoo<b>hoo</b>'); el('div', 'ysticker', c, '<svg viewBox="0 0 100 100"><path d="M50 6 L62.5 34 Q64 37 67.5 37.5 L95 40 L74 60 Q71.5 62.5 72.3 66 L79 94 L54 78.5 Q50 76.5 46 78.5 L21 94 L27.7 66 Q28.5 62.5 26 60 L5 40 L32.5 37.5 Q36 37 37.5 34 Z"/></svg>')
    const yes = el('button', 'yb yyes', c, '<span>YOO</span>'), no = el('button', 'yb yno', c, '<span>HOO</span>'), wh = el('div', 'ywheel', c, '<i></i>'); this.ridges = wh.firstElementChild as HTMLElement; this.live = el('div', 'ysay', b); this.live.setAttribute('aria-live', 'polite'); this.px = new Pixels(this.cv)
    const press = (e: HTMLElement, f: () => void) => e.addEventListener('pointerdown', v => { v.preventDefault(); v.stopPropagation(); e.classList.add('in'); const up = () => { e.classList.remove('in'); removeEventListener('pointerup', up); removeEventListener('pointercancel', up) }; addEventListener('pointerup', up); addEventListener('pointercancel', up); f() }); press(yes, () => this.yoo()); press(no, () => this.hoo()); for (const q of [yes, no]) q.tabIndex = -1
    // the wheel, and the glass, both turn the drum
    const drag = (e: HTMLElement, per: number, tap: (x: number, y: number) => void, way: number) => { let id = -1, y = 0, moved = 0, acc = 0; e.addEventListener('pointerdown', v => { v.preventDefault(); v.stopPropagation(); id = v.pointerId; y = v.clientY; moved = acc = 0; try { e.setPointerCapture(id) } catch { /* synthetic */ } }); e.addEventListener('pointermove', v => { if (v.pointerId !== id) return; const d = v.clientY - y; y = v.clientY; moved += Math.abs(d); acc += d; while (Math.abs(acc) > per) { this.roll(Math.sign(acc) * way); acc -= Math.sign(acc) * per } }); e.addEventListener('pointerup', v => { if (v.pointerId !== id) return; id = -1; if (moved < 9) { const r = e.getBoundingClientRect(); tap((v.clientX - r.left) / r.width, (v.clientY - r.top) / r.height) } }); e.addEventListener('pointercancel', () => (id = -1)) }
    drag(wh, 17, (_x, y) => this.roll(y < 0.5 ? -1 : 1), 1); drag(this.cv, 26, (x, y) => { this.page?.tap(x * W, y * H); this.jolt(1) }, -1); let acc = 0; b.addEventListener('wheel', e => { e.preventDefault(); acc += e.deltaY; if (Math.abs(acc) > 40) { this.roll(Math.sign(acc)); acc = 0 } }, { passive: false }); c.addEventListener('pointerdown', e => e.stopPropagation())
  }
  get in() { return this.in_ } contact(id: string) { return this.contact_(id) }
  get page(): Page | undefined { return this.stack[this.stack.length - 1] }
  /** how much room there is. Upright, or on its side */
  resize(w: number, h: number) {
    const lying = w > h && h < 560, dpr = devicePixelRatio || 1, B = this.box; B.classList.toggle('lying', lying); const u = lying ? Math.min((h - 14) / 100, (w * 0.80) / 176) : Math.min((w - 14) / 100, (h - (w < h ? 128 : 34)) / 158), room = lying ? 84 * u : 80 * u, want = Math.min((room * dpr) / W, ((lying ? 80 : 78) * u * dpr) / H), neat = want >= 4.5, k = neat ? Math.floor(want) : 4, css = (neat ? k : want) / dpr; B.style.setProperty('--u', u.toFixed(3) + 'px'); this.px.grid = neat; this.cv.width = W * k; this.cv.height = H * k; this.cv.style.width = W * css + 'px'; this.cv.style.height = H * css + 'px'
    /** how far to slide the picture, so that whoever's holding it isn't behind it */ this.slide = lying ? [clamp((176 * u) / w / 2, 0, 0.42), 0] : w < h ? [0, clamp((158 * u) / h / 2, 0, 0.40)] : [(100 * u + 40) / w / 2, 0]
  } slide = [0, 0]
  open(p?: Page) { this.on = true; this.stack = [new Front(this)]; if (p) this.push(p); this.box.classList.add('on'); this.leanV = 4; this.lamp = 0 }
  shut() { this.on = false; this.box.classList.remove('on'); this.stack = [] }
  push(p: Page) { this.stack.push(p); p.open() } pop() { if (this.stack.length > 1) this.stack.pop() }
  /** straight to what somebody's written */ letters(who: string) { this.push(new Threads(this)); this.push(new Thread(this, who)) }
  private jolt(k: number) { this.leanV += k * (Math.random() < 0.5 ? -1 : 1) * 1.4 }
  yoo() { if (!this.on || this.deaf > 0) return; this.jolt(2); this.in.sound.yoo('yes'); this.page?.yoo() }
  hoo() { if (!this.on) return; this.jolt(2); this.in.sound.yoo('back'); if (this.page?.hoo()) return; if (this.stack.length > 1) this.pop(); else this.in.away() }
  roll(d: number) { if (!this.on) return; this.turn += d; this.leanV += d * 0.7; this.in.sound.yoo('click'); this.page?.roll(d) }
  nope() { this.in.sound.no(); this.leanV += 5 }
  aloud(s: string) { this.live.textContent = s }
  // --- calls
  ringing(c: Contact, take: (yes: boolean) => void) { this.push(new Ringing(this, c, take)) } get rung() { return this.page instanceof Ringing } unring() { this.stack = this.stack.filter(p => !(p instanceof Ringing)) }
  begin(c: Contact) { const k = new Call(this, c); this.push(k); return k } hangUp(k: Call) { this.stack = this.stack.filter(p => p !== k); this.in.sound.yoo('hang'); k.drop() }
  /** they've only just gone. Whatever he was pressing, it was meant for them */ private deaf = 0
  finish(k: Call) { this.deaf = 0.9; if (this.page === k) { this.pop(); this.in.sound.yoo('hang') } k.over = true }
  get calling() { return this.stack.find(p => p instanceof Call) as Call | undefined }
  /** every frame while it's out. y is a stick, or the arrow keys */
  step(dt: number, y: number) { this.deaf -= dt;
    this.clock += dt; this.lamp = Math.min(1, this.lamp + dt * 3.4); this.trill -= dt; if (Math.abs(y) < 0.4) this.stick = 0; else { this.stick -= dt; if (this.stick <= 0) { this.roll(y > 0 ? -1 : 1); this.stick = this.stick === 0 ? 0.2 : 0.16; } } for (const p of this.stack) if (p === this.page) p.tick(dt)
    const s = this.trill > 0 ? Math.sin(this.clock * 55) * 1.6 : 0; this.leanV += (-this.lean * 190 - this.leanV * 9) * dt; this.lean += this.leanV * dt; this.box.style.setProperty('--lean', (this.lean * 1.1 + s + Math.sin(this.clock * 1.1) * 0.5).toFixed(2) + 'deg'); this.aerial.style.rotate = (-this.lean * 7 - s * 3 + Math.sin(this.clock * 1.7) * 1.2).toFixed(2) + 'deg'; this.ridges.style.backgroundPositionY = this.turn * 11 + 'px'
    const want = this.trill > 0 || this.in.post.unread() > 0 && this.clock % 1.4 < 0.25 || this.calling?.live ? 1 : 0; this.lit += (want - this.lit) * Math.min(1, dt * 14); this.aerial.style.setProperty('--lit', this.lit.toFixed(2)); if (++this.frame % 2 && this.lamp >= 1) return; this.px.lamp = this.lamp < 0.3 ? 0.35 : this.lamp < 0.45 ? 0.1 : Math.min(1, this.lamp * 1.15); this.page?.draw(); this.px.show()
  }
}
export { HUNG }
