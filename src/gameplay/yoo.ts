/**
 * Ham's Yoohoo, joined up to the world: whose faces are in it, where everybody is, who's written and why, and who's ringing.
 * It never says anything on top of the game. It wiggles, it lights up, and it waits in his pocket until he feels like it.
 */
import * as THREE from 'three'
import type { Emotion } from '../acting/expressions'
import type { Npc } from '../characters/npc'
import { casts } from '../render/shadow'
import { choose, clamp, damp, rnd, wrap } from '../core/math'
import type { Game } from '../game'
import { Post } from '../life/post'
import { Perigee } from '../places/perigee'
import { type Call, type Chart, type Contact, HUNG, type Note, type Pin, type Tune, Yoohoo } from '../ui/yoohoo'
import { GRAN, LANE, SPAM } from '../ui/yoo-art'
import { CALLS, type Ear, type Ring, RINGS } from './calls'
import { CUT, type Letter_, LETTERS, MISSED, type World } from './letters'
import { moved, un } from '../home/six'

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), far = (a: THREE.Vector3, b: THREE.Vector3) => Math.hypot(a.x - b.x, a.z - b.z)
const SCALE = 0.42, NAMES: Record<string, string> = { lane: 'Lane Office', spam: 'Who\u2019s this?', gran: 'Gran' }

export class Yoo {
  y: Yoohoo; post: Post; private people: Contact[] = []; private hud: HTMLElement; private tagT = 0; private arrow: SVGElement; private queue: { l: Letter_; t: number }[] = []; private lines: { who: string; s: string[]; t: number; l?: Letter_; back?: boolean }[] = []; private quiet = 26; private look = 3; private last = new Map<string, number>()
  private ring: { r: Ring; c: Contact; t: number; next: number; n: number } | null = null; private ringT = 160; private outAt = 0; private wasHome = true; private shown = true; private pointAt: Pin | null = null; private pointP = V(); private held: { n: Npc; o: THREE.Object3D; k: number; off: boolean } | null = null; private call: Call | null = null; private prop: THREE.Object3D | null = null; private map: Chart | null = null; private slideX = 0; private slideY = 0; private pushed = 0
  /** for trying things out */ on = true
  constructor(private g: Game) {
    this.post = new Post(g.diary); this.y = new Yoohoo(g.ui.root, { sound: g.sound, face: (n, s) => g.snap(n, s), express: (c, s, m) => { if (c.npc) c.npc.express(s, m ?? 'neutral') }, sound_: c => { if (c.npc) (c.npc.a as { talking?: number }).talking = 0.12; g.sound.blip(c.voice, c.wave) }, people: () => this.people.filter(c => !c.mute), post: this.post, chart: () => this.chart(), notes: () => this.notes(), tunes: () => this.tunes(), tune: { get: () => Math.min(g.diary.get('tune', 0), this.tunes().length - 1), set: k => { g.diary.put('tune', k) } }, call: c => void this.dial(c), point: p => this.point(p), pointed: () => this.pointAt?.id ?? '', away: () => this.away(), blame: w => this.name(w) }, id => this.contact(id))
    const h = (this.hud = document.createElement('button')); h.className = 'yhb'; h.ariaLabel = 'Yoohoo'; h.innerHTML = '<svg class="arrow" viewBox="0 0 100 100"><path d="M50 2 L63 21 Q50 16 37 21 Z"/></svg><svg viewBox="0 0 50 58"><path d="M14 18 L11 6" stroke="#0f0b18" stroke-width="5" stroke-linecap="round"/><circle class="ball" cx="10.5" cy="5.500" r="4.600" stroke="#0f0b18" stroke-width="3"/><path d="M25 12 C42 12 45 19 45 32 C45 48 40 55 25 55 C10 55 5 48 5 32 C5 19 8 12 25 12 Z" fill="#3bb3a8" stroke="#0f0b18" stroke-width="3.600"/><path d="M6.800 37 Q25 31 43.200 37 C42.500 48 38 53.200 25 53.200 C12 53.200 7.500 48 6.800 37 Z" fill="#f7912c" stroke="#0f0b18" stroke-width="2.600"/><rect x="12.500" y="17" width="25" height="14.500" rx="4" fill="#ffe6b2" stroke="#0f0b18" stroke-width="3"/><circle cx="20.500" cy="24" r="1.700"/><circle cx="29.500" cy="24" r="1.700"/><ellipse cx="17" cy="45" rx="6" ry="5" fill="#ffd84f" stroke="#0f0b18" stroke-width="2.600"/><ellipse cx="34" cy="45" rx="5" ry="4.300" fill="#8a5bb0" stroke="#0f0b18" stroke-width="2.600"/></svg><span class="n"></span><span class="tag"></span><kbd>Q</kbd>'; g.ui.root.append(h); this.arrow = h.querySelector('.arrow')!
    h.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); this.out() }); addEventListener('keydown', e => { if (e.repeat || !['KeyQ', 'Tab'].includes(e.code)) return; if (g.mode === 'play') this.out(); else if (g.mode === 'yoo') { if (e.code === 'Tab') this.away(); else this.y.hoo() } })
    this.post.onNew = l => { this.badge(); if (g.mode !== 'yoo') { this.hop(); this.tell(this.name(l.who), this.colour(l.who)) } this.hear('letter') }; this.post.onReply = (l, k) => { const q = LETTERS.find(x => x.id === l.key), a = q?.back?.[k]?.[1]; if (!a || !q) return; const s = typeof a === 'string' ? [a] : a; this.lines.push({ who: l.who, s: [...s], t: q.who === 'plunk' ? 5 : rnd(2, 3.2), back: true }) }
    g.diary.onNote = (w, n) => this.happened(w, n); this.badge()
  }
  /** once there are people to ring */
  meet(P: Perigee) {
    const c = P.cast, pal = P.street.pal, at = (n: Npc) => this.where(n), of = (n: Npc, name = n.card.name, where: () => string = () => at(n)): Contact => ({ id: n.card.id, name, npc: n, where, voice: n.card.voice, wave: n.card.wave }), E = P.street.early, two = (n: Npc, r: Npc, name: string, s: string): Contact => { const q = of(n, name, () => (!P.guests.out ? s : P.guests.phase === 'diner' ? 'at Nino\u2019s, waiting' : P.guests.phase === 'in' ? 'round at yours' : 'on their feet. Both of them')); Object.defineProperty(q, 'npc', { get: () => (P.guests.out ? r : n) }); return q }
    this.people = [of(E, 'Early', () => (pal.phase === 'door' ? 'on your doorstep' : pal.out ? (pal.co.gap < 5 ? 'right next to you' : 'round here somewhere') : pal.phase === 'in' || pal.phase === 'going' ? 'at number one' : 'out. On his own!')), of(c.mum), of(c.dad), of(c.nib, 'Nib (it\u2019s Dad\u2019s)'), { id: 'gran', name: 'Gran', doodle: GRAN, where: () => 'three stations over', voice: 235, wave: 'triangle' }, two(c.bench.plunk, P.guests.plunk, 'Plunk', 'on the bench'), two(c.bench.iris, P.guests.iris, 'Iris', 'on the same bench'), of(c.nino, 'Saturnino\u2019s', () => 'OPEN! OPEN!'), of(c.dreel, 'Mr. Dreel', () => 'on foot'), of(c.vander, 'Mrs. Vandersloop', () => 'being walked'), { id: 'lane', name: 'Lane Office', doodle: LANE, where: () => 'for your convenience', voice: 520, wave: 'square' }, { id: 'spam', name: NAMES.spam, doodle: SPAM, where: () => '', voice: 300, mute: true }]
    P.street.bonds.onNote = w => { if (/^saw |^sent away|^melon returned/.test(w)) this.happened(w, P.street.bonds.times(w) + 1) }
  }
  private get L() { return this.g.places.perigee as Perigee | undefined } private get here() { return this.g.place === this.L } private get D() { return this.g.diary }
  contact(id: string): Contact { return this.people.find(c => c.id === id) ?? { id, name: NAMES[id] ?? id, where: () => '', voice: 300 } } private name(id: string) { return this.contact(id).name.replace(/ \(.*/, '') } private colour(id: string) { return this.contact(id).npc?.card.colour ?? ({ gran: '#7a9a55', lane: '#5b7fa6', spam: '#a8516e' } as Record<string, string>)[id] ?? '#8f86c9' }
  /** what everybody could reasonably know */
  world(): World { const L = this.L!, p = L.street.pal; return { D: this.D, B: L.street.bonds, home: this.here && L.home.in, out: this.outAt ? this.D.mins - this.outAt : 0, far: !this.here, early: !this.here ? 'in' : p.phase === 'door' ? 'door' : p.out ? 'with' : p.phase === 'in' || p.phase === 'going' ? (p.phase === 'going' || p.resting ? 'tea' : 'in') : 'own', wear: this.g.player.wear, dough: L.cast.dough.filter(d => d.state !== 'gone').length, dolores: this.g.quest.done } }
  /** in words, for somebody in the family */
  private where(n: Npc): string { const L = this.L!, p = un(n.pos); if (!this.here) return 'at home, I think'; if (!L.kin.within(n.pos)) return 'out on the lane'; if (p.y > 2.4) return p.x > -13.1 && p.z > 2.9 ? 'in your room' : p.x > -13.1 ? 'in the big bedroom' : 'on the landing'; return p.z > 3.1 ? (p.x < -12.8 ? 'in the kitchen' : 'in the living room') : 'in the hall' }

  // ---------------------------------------------------------------- the post
  private happened(w: string, n: number) { void n; if (!this.L?.street) return; for (const l of LETTERS) if (l.on && (Array.isArray(l.on) ? l.on.includes(w) : l.on === w) && this.may(l) && !this.queue.some(q => q.l === l)) this.queue.push({ l, t: l.after ?? 8 }) }
  private may(l: Letter_) { const k = 'post ' + l.id, n = this.D.times(k); return !n || (l.again !== undefined && this.D.since(k) >= l.again) }
  private send(l: Letter_, now = false) { const s = l.say(this.world()); this.D.quietly('post ' + l.id); this.lines.push({ who: l.who, s: typeof s === 'string' ? [s] : [...s], t: now ? 0.2 : 0.4, l }); this.quiet = rnd(70, 105) }
  private posting(dt: number) {
    const g = this.g, busy = !g.idle || g.ui.talking || (this.here && !!this.L!.street.inc.now && this.L!.street.inc.now.size > 1) || !!this.ring
    // --- halfway through saying something
    for (const q of [...this.lines]) { if (this.call && !q.back) continue; if ((q.t -= dt) > 0) continue; const s = q.s.shift(); if (s !== undefined) { const end = !q.s.length; this.post.add(q.who, s, end && q.l?.back ? { ask: q.l.back.map(b => b[0]), key: q.l.id } : {}) } if (q.s.length) q.t = q.who === 'plunk' ? 3.4 : q.who === 'early' ? 1.5 + q.s[0].length * 0.045 : 2.6 + q.s[0].length * 0.03; else this.lines.splice(this.lines.indexOf(q), 1) }
    this.quiet -= dt; for (const q of this.queue) q.t -= dt; const due = this.queue.find(q => q.t <= 0 && (q.l.id === 'outside' || (this.quiet <= 0 && !busy && this.fits(q.l)))); if (due) { this.queue.splice(this.queue.indexOf(due), 1); this.send(due.l, due.l.id === 'outside'); return }
    if ((this.look -= dt) > 0 || busy || this.quiet > 0 || this.queue.some(q => q.t < 20)) return; this.look = 4; const w = this.world(); if (!this.D.times('got up')) return; const L = LETTERS.filter(l => l.when && this.may(l) && this.fits(l) && l.when(w)); if (!L.length) return; const keen = L.filter(l => !l.idle); if (!keen.length && this.quiet > -22) return; this.send(choose(keen.length ? keen : L))
  }
  /** not somebody who's standing right there */
  private fits(l: Letter_) { const n = this.contact(l.who).npc; return (!l.still || l.still(this.world())) && (l.beside || !this.here || !n || n.away || !(n.near < 7 && Math.abs(n.pos.y - this.g.player.pos.y) < 1.5)) && !(l.who === 'early' && !l.beside && this.here && this.L!.street.pal.out) }

  // ---------------------------------------------------------------- ringing
  private hear(what: string) { if (this.tunes()[this.g.diary.get('tune', 0)]?.name === 'NOTHING') return; this.g.sound.yoo(what, this.g.mode === 'yoo' ? 0.7 : 1) }
  private tunes(): Tune[] { const s = this.g.sound, t = (name: string, what: string, id: string) => ({ name, what, play: () => void s.jingle(id) }), L = [t('YOO-HOO', 'it came with it', 'yoohoo'), t('TWO ROBOTS MEETING', 'they get on', 'robots'), t('NIB DOING IT', 'she insisted', 'nib'), t('BUS, REVERSING', 'stand clear', 'bus')]; if (this.D.times('hummed')) L.push(t('FOUR NOTES', 'heard through a door', 'hum')); L.push({ name: 'NOTHING', what: 'for being left alone', play: () => {} }); return L }
  private ear(c: Contact, n: number): Ear { const w = this.world(), L = this.L!, me = this.g.player.pos, p = c.npc; return { ...w, n, at: p ? this.where(p) : '', near: !!p && this.here && !p.away && p.near < 6 && Math.abs(p.pos.y - me.y) < 1.5, tea: '', waiting: L.guests.phase === 'diner', come: () => (c.id === 'early' ? L.street.pal.summon() : L.guests.summon()), hum: () => void this.g.sound.jingle('hum', 0.7), pizza: () => { const S = L.street, i = S.inc.list.find(q => q.id === 'pizza'); if (!i || w.home || !this.here || S.inc.now || !(i.when() > 0)) return false; setTimeout(() => { if (!S.inc.now && !S.quiet) S.inc.start('pizza') }, 9000); return true } } }
  /** he's rung somebody */
  private async dial(c: Contact) {
    if (this.call || !this.L) return; const k = 'rang ' + c.id; this.D.quietly(k); const n = this.D.times(k), y = this.y.begin(c); this.post.missed = this.post.missed.filter(m => m.who !== c.id); this.badge(); await this.talk(c, y, async () => { const rings = c.id === 'plunk' ? 2 : 1; for (let i = 0; i < rings; i++) { this.g.sound.yoo('out'); await y.line.hold(1.5, 'ringing') } if (c.npc) this.lift(c.npc); this.g.sound.yoo('up'); await CALLS[c.id](y.line, this.ear(c, n)) })
  }
  private async talk(c: Contact, y: Call, f: () => Promise<void>) {
    this.call = y; try { await f(); this.D.quietly('spoke ' + c.id); this.y.finish(y) } catch (e) { if (e !== HUNG) console.error(e); else if (y.live && this.g.mode === 'yoo' && CUT[c.id] && Math.random() < 0.7) this.lines.push({ who: c.id, s: CUT[c.id](), t: 4 }) } finally { this.call = null; if (c.npc) c.npc.compose(); this.drop(); this.y.aloud('') }
  }
  private ringing(dt: number) {
    const g = this.g, R = this.ring; if (R) {
      R.t += dt; if ((R.next -= dt) < 0) { R.next = 2.5; const T = this.tunes()[g.diary.get('tune', 0)], id = { 'TWO ROBOTS MEETING': 'robots', 'NIB DOING IT': 'nib', 'BUS, REVERSING': 'bus', 'FOUR NOTES': 'hum', NOTHING: '' }[T.name] ?? 'yoohoo', s = id ? g.sound.jingle(id, g.mode === 'yoo' ? 0.8 : 1) : 1; this.y.trill = s; this.hud.classList.add('ring'); R.n = s } if (R.next < 2.5 - R.n) this.hud.classList.remove('ring')
      if (R.t > 14) { this.stop(); this.post.miss(R.c.id); this.badge(); this.tell('You missed ' + this.name(R.c.id), this.colour(R.c.id)); if (MISSED[R.c.id]) this.lines.push({ who: R.c.id, s: MISSED[R.c.id](), t: 9 }) } return
    }
    if ((this.ringT -= dt) > 0 || this.quiet > 45 || !this.on || g.mode !== 'play' || g.player.seat || this.lines.length || g.ui.shouting || (this.here && (this.L!.street.inc.now || this.L!.kin.inc.now || ['with', 'door', 'rush'].includes(this.L!.street.pal.phase) && !RINGS.some(r => r.who !== 'early')))) return; this.ringT = 14; const w = this.world(); if (w.early === 'with' || w.early === 'door') return; const L = RINGS.filter(r => { const k = 'rung ' + r.id, n = this.D.times(k); return (!n || (r.again !== undefined && this.D.since(k) > r.again)) && r.when(w) && !(this.here && (this.contact(r.who).npc?.near ?? 99) < 9 && !this.contact(r.who).npc?.away) }); if (L.length) this.buzz(choose(L))
  }
  /** somebody wants him */
  buzz(r: Ring) { this.D.quietly('rung ' + r.id); const c = this.contact(r.who); this.ring = { r, c, t: 0, next: 0, n: 1 }; this.ringT = rnd(300, 420); this.quiet = Math.max(this.quiet, 40); this.tell(this.name(r.who), this.colour(r.who), 15); if (this.g.mode === 'yoo' && !this.call) this.y.ringing(c, yes => this.answer(yes)) }
  private stop() { this.ring = null; this.hud.classList.remove('ring', 'tell'); this.y.trill = 0; this.y.unring(); this.g.sound.hush() }
  private answer(yes: boolean) { const R = this.ring; if (!R) return; this.stop(); if (!yes) { this.lines.push({ who: R.c.id, s: (CUT[R.c.id] ?? MISSED[R.c.id] ?? (() => ['ok']))(), t: 7 }); return } const y = this.y.begin(R.c); void this.talk(R.c, y, async () => { if (R.c.npc) this.lift(R.c.npc); this.g.sound.yoo('up'); await R.r.run(y.line, this.ear(R.c, 1)) }) }
  // --- the other end, if you can see it
  private lift(n: Npc) {
    if (!this.here || n.away || !n.a.root.visible || this.held || n.lend) return; const a = n.a as unknown as { bones: Record<string, THREE.Object3D>; act?: { busy: { L: boolean; R: boolean } }; reach: Record<string, unknown>; posture: Record<string, number>; seat?: unknown }; if (!a.bones?.handL || !a.act) return; const left = !a.act.busy.L, side = left ? 1 : -1; if (!left && a.act.busy.R) return
    const o = this.g.bits.get('yoohoo')!.clone(), H = a.bones[left ? 'handL' : 'handR'], size = (n as { size?: number }).size ?? 1; o.position.set(0, -0.07, 0.03); o.rotation.set(0.2, -side * 1.4, 0); o.scale.setScalar(clamp(size, 0.75, 1.15) * 0.9); o.visible = true; casts(o); H.add(o); const h = (this.held = { n, o, k: 0, off: false }), t = V()
    n.lend = c => { h.k = damp(h.k, h.off ? 0 : 1, 7, c.dt); const w = n.yaw, p = n.head(t); p.x += Math.cos(w) * side * 0.19 * size + Math.sin(w) * 0.05; p.z += -Math.sin(w) * side * 0.19 * size + Math.cos(w) * 0.05; p.y += 0.04 * size; a.reach[left ? 'L' : 'R'] = { p: a.bones.chest.worldToLocal(p.clone()), w: h.k, pole: V(side, -0.9, 0.1) }; if (h.off && h.k < 0.06) { delete a.reach[left ? 'L' : 'R']; o.removeFromParent(); n.lend = null; if (this.held === h) this.held = null } }
  }
  private drop() { const h = this.held; if (h) { h.off = true; setTimeout(() => { if (this.held === h) { h.o.removeFromParent(); this.held = null } }, 1500) } }

  // ---------------------------------------------------------------- in and out of his pocket
  out() {
    const g = this.g, P = g.player; if (g.mode !== 'play' || !this.L || P.lugged || P.sliding || P.held || !P.grounded && !P.seat) return; g.mode = 'yoo'; g.ui.mode('yoo'); g.settle(); this.hud.classList.remove('tell'); g.sound.yoo('up'); this.y.open(); if (this.ring) this.y.ringing(this.ring.c, yes => this.answer(yes)); else { const w = this.post.who.find(q => this.post.unread(q)); if (w && this.tagT > -6) this.y.letters(w) }
    if (!P.hold) { const o = (this.prop = g.bits.get('yoohoo')!.clone()); casts(o); P.take(o, 'pad'); o.position.set(0, -0.10, 0.285); o.rotation.set(-0.45, Math.PI, 0) } if (!P.seat && !g.rig.shot) { const q = g.rig.portrait, h = q ? 1.12 : 0.92; g.rig.focus = { p: P.pos, w: 0.8, dist: q ? 0.84 : 0.72, pitch: 0.06, h, yaw: g.rig.open(P.pos, h, q ? 3.7 : 2.9) } }
  }
  away() { const g = this.g, P = g.player; if (g.mode !== 'yoo') return; if (this.call) this.y.hangUp(this.call); this.y.shut(); g.sound.yoo('back'); if (this.prop && P.hold === this.prop) P.drop(); this.prop = null; if (!P.seat) g.rig.focus = null; g.carryOn(); this.badge(); if (this.ring) this.tell(this.name(this.ring.c.id), this.colour(this.ring.c.id), 15) }
  private badge() { const n = this.post.unread() + this.post.missed.length; this.hud.classList.toggle('has', n > 0); this.hud.querySelector('.n')!.textContent = String(Math.min(n, 9)) }
  private hop() { this.hud.classList.remove('hop'); void this.hud.offsetWidth; this.hud.classList.add('hop') }
  private tell(s: string, c: string, secs = 3.6) { const t = this.hud.querySelector('.tag') as HTMLElement; t.textContent = s; t.style.setProperty('--c', c); this.hud.classList.add('tell'); this.tagT = secs }

  // ---------------------------------------------------------------- every frame
  update(dt: number) {
    const g = this.g, P = g.player; if (g.mode === 'title' || !this.L?.street) return; document.body.classList.toggle('early', !this.D.times('got up')); const home = this.here && this.L.home.in; if (this.wasHome !== home) { this.wasHome = home; this.outAt = home ? 0 : this.D.mins; this.shown = false }
    if (!home && !this.shown && this.here && this.D.mins - this.outAt > 0.12) { this.shown = true; const w = P.wear; if (w === 'gran' && !this.D.times('jumper out')) this.D.did('jumper out'); if (w === 'pj' && !this.D.times('pyjamas out')) this.D.did('pyjamas out') } if (!home && !this.outAt) this.outAt = this.D.mins
    if ((this.tagT -= dt) < 0 && this.hud.classList.contains('tell')) this.hud.classList.remove('tell'); if (this.on && g.mode !== 'pause') { this.posting(dt); this.ringing(dt) }
    if (g.mode === 'yoo') { this.y.step(dt, g.input.move.y); if (g.input.takeJump() || g.input.takeAct()) this.y.yoo(); if (!P.seat) { const want = g.rig.yaw + (g.rig.portrait ? 0.12 : -0.3); P.yaw += wrap(want - P.yaw) * (1 - Math.exp(-7 * dt)); P.heading = P.yaw } this.badge() }
    // somebody who isn't here still has a face
    const c = this.call?.c.npc; if (c && (c.away || !this.here)) { c.perf?.update(dt, false); c.a.update(dt); c.sync() }
    const on = g.mode === 'yoo', [sx, sy] = on ? this.y.slide : [0, 0]; this.slideX = damp(this.slideX, sx, 6, dt); this.slideY = damp(this.slideY, sy, 6, dt); g.slide(this.slideX, this.slideY); this.pointing(dt)
  }
  // --- which way it is
  private point(p: Pin | null) { this.pointAt = p; if (p) this.pointP.set(p.x, 0, p.y); this.pushed = 0 }
  private pointing(dt: number) { const p = this.pointAt, on = !!p && this.here; this.hud.classList.toggle('to', on); if (!p || !on) return; const at = this.spots.get(p.id)!, me = this.g.player.pos, d = far(at, me), a = Math.atan2(at.x - me.x, at.z - me.z) - (this.g.rig.yaw + Math.PI); this.arrow.style.transform = `rotate(${(-a * 180) / Math.PI}deg)`; this.pushed += dt; if (d < 2.6 && this.pushed > 1) { this.pointAt = null; this.g.sound.yoo('there'); this.hop(); this.tell('You\u2019re here. Well done.', '#3f8f8a') } }

  // ---------------------------------------------------------------- the map, drawn from where people can actually walk
  private spots = new Map<string, THREE.Vector3>()
  private chart(): Chart | null {
    if (!this.here) return null; if (this.map) return this.map; const L = this.L!, T = L.town, S = L.street.nav.sheets[0], w = Math.round((S.w * S.cell) / SCALE), h = Math.round((S.h * S.cell) / SCALE), a = new Uint8Array(w * h).fill(3), open = (x: number, y: number) => { const i = S.i(S.x0 + (x + 0.5) * SCALE, S.z0 + (y + 0.5) * SCALE); return i >= 0 && !!S.open[i] }, X = (v: number) => Math.round((v - S.x0) / SCALE), Y = (v: number) => Math.round((v - S.z0) / SCALE)
    const near = (x: number, y: number, r: number) => { for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (i * i + j * j <= r * r && open(x + i, y + j)) return true; return false }; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) a[y * w + x] = open(x, y) ? 0 : near(x, y, 6) ? 2 : 3
    { const H = [-18.7 + moved.x, -1.5 + moved.z, -8.3 + moved.x, 10.3 + moved.z]; for (let y = Y(H[1]); y <= Y(H[3]); y++) for (let x = X(H[0]); x <= X(H[2]); x++) a[y * w + x] = 2 } // his own house, from the outside
    { const seen = new Uint8Array(w * h); for (let i = 0; i < w * h; i++) if (a[i] === 2 && !seen[i]) { const all = [i]; seen[i] = 1; for (let k = 0; k < all.length; k++) for (const j of [all[k] + 1, all[k] - 1, all[k] + w, all[k] - w]) if (a[j] === 2 && !seen[j]) { seen[j] = 1; all.push(j) } if (all.length < 26) for (const j of all) a[j] = 0 } } // nobody needs to be told about every plant pot
    for (const [road, wide] of [[T.data.road, 28], [T.data.lane ?? [], 14]] as [number[][], number][]) for (let k = 0; k < road.length - 1; k++) { const [p, q] = [road[k], road[k + 1]], n = Math.ceil(Math.hypot(q[0] - p[0], q[2] - p[2]) / 0.3); for (let i = 0; i <= n; i++) { const cx = X(p[0] + ((q[0] - p[0]) * i) / n), cy = Y(p[2] + ((q[2] - p[2]) * i) / n); for (let v = -5; v <= 5; v++) for (let u = -5; u <= 5; u++) { const o = (cy + v) * w + cx + u; if (u * u + v * v < wide && a[o] === 0) a[o] = 1 } } } // an edge round anything you can't walk through
    const b = a.slice(); for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const o = y * w + x; if (a[o] === 2 && [a[o - 1], a[o + 1], a[o - w], a[o + w]].some(v => v < 2)) b[o] = 3 }
    const pins: Pin[] = [], near_ = (p: THREE.Vector3, id: string) => () => { const N = this.L!.npcs.filter(n => !n.away && n.a.root.visible && far(n.pos, p) < 5.5 && !['crumb', 'sprout', 'dough'].includes(n.card.id)).map(n => n.card.name); if (id === 'n6') { const k = ['mum', 'dad', 'nib'].filter(i => this.L!.kin.within(this.contact(i).npc!.pos)).length; return k === 3 ? 'everybody\u2019s in' : k ? `${k} of them are in` : 'nobody\u2019s in!' } const u = [...new Set(N)]; return u.length > 2 ? `${u[0]}, ${u[1]} and more` : u.length ? u.join(' and ') : d_(far(this.g.player.pos, p)) }, d_ = (m: number) => (m < 4 ? 'you\u2019re stood on it' : `${Math.round(m * 1.3)} steps. Quiet`)
    const put = (id: string, name: string, n: string, mark: string, f = 0) => { if (!T.data.anchors[n]) return; const p = T.at(n); if (f) p.addScaledVector(T.facing(n), f); this.spots.set(id, p); pins.push({ id, mark, name, x: X(p.x), y: Y(p.z), who: near_(p, id) }) }
    put('n6', 'Home (number 6)', 'auto_front6', '6', 1); put('n1', 'Early\u2019s (number 1)', 'auto_front1', '1', 1); put('bench', 'Plunk & Iris\u2019s bench', 'bench1', '\u2665', 0.8); put('shop', 'Saturnino\u2019s', 'shopdoor', 'P', 0.8); put('bus', 'Bus stop', 'busstop', 'B'); put('booth', 'People tube', 'booth', 'T', 1.4); put('swing', 'The swing', 'swing', 'U'); put('deck', 'Lookout', 'deckbench', '\u2605'); put('hoop', 'The hoop', 'hoop', 'O'); put('couch', 'Somebody\u2019s old sofa', 'couch', 'S'); put('hatch', '???', 'hatch', '?', 1); put('tree', 'The treehouse', 'treeladder', 'Y'); put('gatehouse', 'The gatehouse', 'gatehouse', 'G'); put('edge', 'The edge', 'edge1', '*'); put('kiosk', 'Papers and sweets', 'kiosk', 'N', 0.4); put('halt', 'Number 3 tram', 'washbench', '3')
    pins.sort((p, q) => p.y - q.y || p.x - q.x); return (this.map = { w, h, a: b, pins, you: () => { const p = this.g.player; return [X(p.pos.x), Y(p.pos.z), p.yaw] }, folk: () => this.L!.npcs.filter(n => !n.away && n.a.root.visible && n !== undefined && !['crumb', 'sprout'].includes(n.card.id) && !(n.card.id === 'dough')).map(n => ({ x: X(n.pos.x), y: Y(n.pos.z), id: n.card.id })) })
  }
  // ---------------------------------------------------------------- things to do, in his own words, from how things really are
  private notes(): Note[] {
    const D = this.D, B = this.L!.street.bonds, q = this.g.quest, N: Note[] = [{ s: 'SATURDAY', big: true }], add = (s: string, done: boolean, when = true) => { if (when) N.push({ s, done }) }, t = (k: string) => D.times(k) > 0
    add('get up', t('got up')); add('breakfast (it\u2019s looking at me)', t('breakfast')); add('see if Early\u2019s out', B.times('early outing') > 0); add(q.done ? 'take Dolores home' : q.met ? `find Dolores (${q.found} of 3). She is bread` : '', q.done, q.met || q.done); add('beat Nib at Bumper Moon', t('beat NIB')); add('beat Mum at Bumper Moon (ha ha ha)', t('beat MUM'), t('beat NIB') || t('lost') || t('beat MUM')); add('find out what\u2019s behind the round door', t('hummed'), q.done); add('go up the Towers', t('towers')); add('ONE biscuit', t('biscuit')); add('Nino\u2019s. Bring money. DON\u2019T ask why', t('big chips'), t('post diner')); add('say hello to whatever\u2019s under the bed', t('norm')); add('catch something', t('caught pizza') || t('caught melon')); add('do homework', t('homework')); N.push({ s: t('homework') ? 'have a rest from homework' : 'do homework (a different day)', done: false }, { s: 'nothing. For ages', done: t('lay down') || B.times('early leaned') > 0 }); return N
  }
}
export type { Emotion }
