/**
 * Five minutes on Perigee Lane. The street's own small events, the systems they run on, and the two people who cause most of them.
 * Nothing in here stops you walking, points at itself, or keeps score.
 */
import * as THREE from 'three'
import { Director, type Script } from '../acting/director'
import type { Emotion } from '../acting/expressions'
import type { Gesture } from '../acting/clips'
import { dress, loadGLB, track } from '../core/assets'
import { bag, flat, forward } from '../core/bits'
import { choose, clamp, rnd, wrap } from '../core/math'
import type { Ctx, Npc } from '../characters/npc'
import { Early } from '../characters/early'
import type { Game } from '../game'
import { Bonds } from '../life/bonds'
import { Incident, Incidents } from '../life/incidents'
import { Nav } from '../life/nav'
import { Happening, Notice } from '../life/notice'
import type { House, Seat } from '../life/resident'
import { Steer } from '../life/steer'
import type { Perigee } from '../places/perigee'
import type { Mover, Spot } from '../places/place'
import { casts } from '../render/shadow'
import { U } from '../render/shared'
import { Presto } from '../world/presto'
import { Melon } from '../world/melon'
import { voice, Voice } from '../world/robots'
import { Pie, Stack } from '../world/stack'
import { EarlyDay } from './early-day'
import { late } from './street-late'
import { pizza } from './street-pizza'
import { small } from './street-small'

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), /** the lookout's floor */ DECK = 1.05
export { bag, flat, forward }

export class Street {
  bonds = new Bonds(); notice!: Notice; inc!: Incidents; nav!: Nav; steer!: Steer; presto = new Presto(); early = new Early(); /** him, and what the two of you are doing */ pal!: EarlyDay; odds!: Map<string, THREE.Object3D>; house!: House
  melon = new Melon(); /** snoring, as punctuation */ zz = voice('zz', '', 80, () => V())
  /** boxes at large */ pies: Pie[] = []; private kinds: THREE.Object3D[] = []; /** a box just landed in your arms */ onCatch: ((p: Pie) => void) | null = null; /** what you're carrying */ mine: Pie | null = null
  /** people to introduce once the street has its other words */ talks: (() => void)[] = []
  /** a voice from inside a building */ inside: Voice; private insideAt = V(); private movers: Mover[] = []; private each: ((x: Ctx) => void)[] = []; private rushed = new Map<Npc, number>(); private clock = 0; private hail = 3; private met = new Map<string, number>()
  constructor(public g: Game, public L: Perigee) { this.inside = voice('early-in', 'Early', 315, () => this.insideAt.clone()) }
  /** do this every frame for as long as you're here */
  always(f: (x: Ctx) => void) { this.each.push(f) }
  get you() { return this.g.player }
  get quiet() { return this.g.mode === 'title' || this.g.place !== this.L }

  async load() {
    const { g, L } = this, T = L.town, col = T.col; const [odds] = await Promise.all([track(loadGLB('odds.glb')), this.presto.load(), this.early.load(), this.melon.load()]); this.odds = dress(odds, 'world'); for (const o of this.odds.values()) if (o.parent && o.name !== 'hull' && o.name !== 'ink') o.position.set(0, 0, 0)
    this.kinds = ['pie0', 'pie1'].map(k => this.odds.get(k)!); L.g.add(this.melon.a.root); const S = (this.presto.stack = new Stack(this.kinds)); L.g.add(S.g); S.onClack = (p, hard) => this.sound(hard > 2 ? 'box' : 'tick', p)
    this.nav = new Nav(col, [-24, -47, 57, 72], [0.1, DECK], t => !!t?.startsWith('gate')); this.steer = new Steer(this.nav, col, () => this.movers)
    const P = g.player; this.house = { T, nav: this.nav, seats: this.places(), stairs: this.ramp(), folk: [], you: () => P.pos, sound: (k, p) => this.sound(k, p), line: (r, s, e, k) => (r.a.root.visible && r.near < 18 && !this.quiet ? g.stage.line(r.perf!, s, e, k) : 0.4 + s.length * 0.03),
      beside: r => { const y = P.yaw, p = P.pos, s = Math.sign((r.pos.x - p.x) * Math.cos(y) - (r.pos.z - p.z) * Math.sin(y)) || 1; for (const k of [s, -s]) { const q = V(p.x + Math.cos(y) * k * 1.05 + Math.sin(y) * 0.35, 0.1, p.z - Math.sin(y) * k * 1.05 + Math.cos(y) * 0.35); if (this.nav.free(q) && this.nav.clear(p, q, 0)) return q } return null } }
    this.early.join(this.house); this.early.haste = 1.32; this.early.away = true; this.early.solid.off = true; this.early.perch(T.at('early'), T.at('earlyback'), T.yaw('early')); this.presto.place(T.at('shop'), T.yaw('shopdoor'))
    this.notice = new Notice({ col, bonds: this.bonds, folk: () => [...L.npcs, ...L.others()].filter(n => !n.away), bark: (n, s) => { if (g.mode === 'play') g.bark(n, s, 2.2) }, fx: (n, w) => { if (w === 'shock') g.fx.shock(n.a as never, 5); else g.fx.sweat(n.a as never) }, you: () => ({ p: P.a.bonePos('head'), yaw: P.yaw, perf: P.perf, free: g.mode === 'play' && !P.seated, npcs: [] }) })
    const L8 = late(this); const list: Incident[] = [...pizza(this), ...L8, ...small(this)]; this.inc = new Incidents(list, () => { const f = g.rig.forward(); return { p: P.pos, yaw: Math.atan2(f.x, f.z), busy: g.mode !== 'play' || this.quiet || this.L.shutIn } }, this.bonds); return this
  }
  /** up to the lookout: a slope, but it's the same idea as stairs */
  private ramp() { const T = this.L.town, d = T.at('deckbench'), y = T.yaw('deckbench'), at = (f: number, u: number) => d.clone().add(forward(y, f)).setY(u); return { line: [at(-7.35, 0.11), at(-7.0, 0.11), at(-4.0, DECK), at(-3.6, DECK)], level: (h: number) => (h > 0.6 ? 1 : 0) } }
  /** where there's room to sit down next to you */
  private places() {
    const T = this.L.town, M = new Map<string, Seat>(), put = (id: string, n: string, side: number, h: number, fl: number, fwd = 0.02, turn = 0) => { const y = T.yaw(n), f = forward(y), p = T.at(n).add(V(Math.cos(y) * side, 0, -Math.sin(y) * side)).addScaledVector(f, fwd).setY(fl), yaw = y + turn, g = forward(yaw); const front = [[0.62, 0], [0.8, 0], [0.55, 0.45], [0.55, -0.45], [0.9, 0.4], [0.9, -0.4], [-0.75, 0]].map(([a, b]) => p.clone().addScaledVector(g, a).add(V(Math.cos(yaw) * b, 0, -Math.sin(yaw) * b))).find(q => this.nav.free(q)) ?? p.clone().addScaledVector(g, 0.62); M.set(id, { id, p, yaw, h, front, by: null }) }
    put('bench2', 'bench2', -0.38, 0.5, 0.13); put('deck', 'deckbench', -0.06, 0.5, DECK); put('couchfloor', 'couch', 0.30, 0.03, 0.10, 0.85); put('couch', 'couch', 0.40, 0.42, 0.10, 0.24); [-1.6, -0.5, 0.6, 1.7].forEach((x, i) => put('stool' + i, 'shop', x, 0.70, 0.12, -0.55, Math.PI)); return M
  }
  /** something to do, somewhere in the street */
  spot(s: Spot) { this.L.spots.push(s) }
  prop(n: string) { const o = this.odds.get(n)!.clone(); o.position.set(0, 0, 0); casts(o); return o }
  sound(what: string, at: THREE.Vector3) { if (!this.quiet && at.distanceTo(this.you.pos) < 24) this.g.sound.act(what, at) }
  tell(h: Happening) { if (!this.quiet) this.notice.tell(h) }

  // ---------------------------------------------------------------- saying things
  /** say it, and hold until it's been said */
  *say(n: Npc, text: string, e?: Emotion, k = 1, g?: Gesture): Script { const s = this.line(n, text, e, k); if (g && n.perf?.b.act.idle) n.perf.brief(g); yield s; n.perf?.hush() }
  /** say it and carry on. Returns how long it will take */
  line(n: Npc, text: string, e?: Emotion, k = 1) { if (n.perf) return this.g.stage.line(n.perf, text, e, k); this.g.bark(n, text, 2.4); return 0.35 + text.length * 0.052 }
  /** heard through a wall */
  through(at: THREE.Vector3, text: string, secs = 1.4) { this.insideAt.copy(at); if (!this.quiet) this.g.bark(this.inside.npc, text, secs) }
  /** the same, but somebody else */
  through2(n: Npc, at: THREE.Vector3, text: string) { this.insideAt.copy(at); if (this.quiet) return; this.g.ui.bark(this.inside, () => this.insideAt.clone(), text, 1.3); if (!/^\*/.test(text)) this.g.sound.blip(n.card.voice, n.card.wave, at) }
  /** for trying things out: which variation next */ force: Record<string, string | undefined> = {}
  /** somebody else's scene now. Give them back with free() */
  take(...who: Npc[]) { for (const n of who) { n.hold = true; if (n.perf) { n.perf.free = false; n.perf.stop(); n.perf.unlook() } } }
  free(...who: Npc[]) { for (const n of who) { n.hold = false; n.lend = null; n.absorbed = 0; const p = n.perf; if (p) { p.free = true; p.hush(); p.stop(); p.unlook(); p.settle() } } }
  /** run a script from inside a beat, alongside something else */
  walkOff(s: Script) { const D = new Director(); let done = false; void D.run('x', s).then(() => { done = true }); return (dt: number) => { D.update(dt); return done } }
  head(n: Npc) { return () => n.head().add(V(0, 0.15, 0)) }
  yourHead = () => this.you.a.bonePos('head').add(V(0, 0.15, 0))

  // ---------------------------------------------------------------- boxes
  pie(kind = 0) { const p = new Pie(this.kinds[kind % 2], kind % 2); this.L.g.add(p.o); this.pies.push(p); p.onLand = h => { this.sound(h > 1 ? 'box' : 'tick', p.p); if (h > 1) this.g.fx.dust(p.p.clone(), 5, 0.07) }; return p }
  bin(p: Pie) { p.o.removeFromParent(); this.pies = this.pies.filter(q => q !== p); if (this.mine === p) { this.mine = null; this.you.unlug() } }
  /** into your arms */
  hold(p: Pie) { p.state = 'held'; this.mine = p; this.you.lug(p.o); this.you.perf.feel('amazement', 1, 1.2) }
  /** out of them, and into the air */
  letGo(to: () => THREE.Vector3, then: () => void, high = 0.7, dur = 0.55) { const p = this.mine; if (!p) return; const o = this.you.unlug()!; const w = o.getWorldPosition(V()); this.mine = null; this.L.g.add(o); p.p.copy(w); p.yaw = this.you.yaw; p.toss(to, dur, high, then); this.sound('fwip', w) }

  // ---------------------------------------------------------------- every frame
  update(x: Ctx, movers: Mover[]) {
    { const D = this.L.cast.dough, S = this.house.seats, c = S.get('couch')!, d = S.get('deck')!; if (D[2].state !== 'gone') c.by = D[2]; else if (c.by === D[2]) c.by = null; const s = D[0].state === 'gone' || D[0].state === 'wait' && D[0].pos.y < 1 ? -0.34 : -0.06, y = d.yaw; if (!d.by) d.p.copy(this.L.town.at('deckbench')).add(V(Math.cos(y) * s, 0, -Math.sin(y) * s)).setY(DECK) }
    const dt = x.dt, P = this.you, g = this.g; this.clock += dt; this.movers = movers; this.presto.stack.g.visible = !this.presto.away && this.presto.a.root.visible
    if (g.mode !== 'title') { this.inc.update(dt); this.notice.update(dt) } this.bonds.update(dt); for (const f of this.each) f(x)
    // --- anything flat coming down within reach is, as far as your arms are concerned, yours
    for (const p of [...this.pies]) { p.update(dt, q => x.col.floor(q.clone().add(V(0, 0.1, 0)), 0.15, 0.05)); if (p.state === 'air' && p.age > 0.22 && !this.mine && this.onCatch && g.mode === 'play' && !P.seated && p.v.y < 0.4) { const d = flat(p.p, P.pos), h = p.p.y - P.pos.y; if (d < 0.85 && h > 0.35 && h < 1.75) { this.sound('clap', p.p); this.hold(p); this.onCatch(p) } } }
    // --- a gust, for the plants
    { const S = U.uShy.value[1], q = this.presto, on = !q.away && q.v > 0.8; if (on) S.set(q.pos.x, q.pos.z, Math.min(1.5, q.v * 0.4), 1.5); else S.z *= Math.exp(-3 * dt) }
    if (g.mode === 'play') { this.rush(dt); this.hails(dt) }
  }
  /** going past somebody at a run, closer than is polite */
  private rush(dt: number) {
    const P = this.you, v = P.vel.length(); for (const n of this.L.npcs) { const t = (this.rushed.get(n) ?? 0) - dt; this.rushed.set(n, t); if (t > 0 || v < 3.6 || n.near > n.radius + 0.95 || !n.perf?.free || n.talking || n.hold || Math.abs(n.pos.y - P.pos.y) > 1 || !n.a.root.visible) continue
      this.rushed.set(n, 9); const T = n.perf; T.look(this.yourHead, 2.2); const s = ({ dreel: ['Steady.', 'I felt that breeze in my leeks.'], vander: ['WALKING pace, Hammond!', 'Gerald nearly got a fright!'], fenn: ['My pencils!', 'No running by the kerb!'], early: ['Oh! Are we running? We\u2019re running!'], nino: ['No running! There is SOUP!'], mum: ['Ham! Feet!'] } as Record<string, string[]>)[n.card.id]
      if (n.card.id === 'fenn' || n.card.id === 'dreel') { T.do('startle', { size: 0.7 }); T.feel('shocked', 0.9, 1) } else T.feel('disbelief', 0.8, 1.6); if (s && Math.random() < 0.7) T.after(0.5, () => { if (!n.talking) this.g.bark(n, choose(s), 2) }) }
  }
  /** two people who know each other, going the other way */
  private hails(dt: number) {
    this.hail -= dt; if (this.hail > 0) return; this.hail = 0.7; const F = this.L.npcs.filter(n => n.perf?.free && !n.talking && !n.hold && n.a.root.visible && n.near < 18 && !n.away && !this.L.kin.within(n.pos))
    for (let i = 0; i < F.length; i++) for (let j = i + 1; j < F.length; j++) {
      const a = F[i], b = F[j], d = flat(a.pos, b.pos); if (d > 4.2 || d < 0.7 || Math.abs(a.pos.y - b.pos.y) > 1.3) continue; const k = a.card.id < b.card.id ? a.card.id + b.card.id : b.card.id + a.card.id; if (this.clock - (this.met.get(k) ?? -1e3) < 95) continue
      const see = (p: Npc, q: Npc) => Math.abs(wrap(Math.atan2(q.pos.x - p.pos.x, q.pos.z - p.pos.z) - p.yaw)) < 1.5; if (!see(a, b) || !see(b, a)) continue; if ((a.a as { speed?: number }).speed! < 0.2 && (b.a as { speed?: number }).speed! < 0.2) continue; this.met.set(k, this.clock); if (Math.random() < 0.15) continue
      const [p, q] = Math.random() < 0.5 ? [a, b] : [b, a], w = this.bonds.between(p.card.id, q.card.id), H = HAIL[p.card.id + '>' + q.card.id] ?? HAIL[p.card.id]; p.perf!.look(this.head(q), 2); p.perf!.feel(w > 0.5 ? 'happy' : 'relaxed', 0.9, 2.2); p.perf!.do(w > 0.6 ? 'wave' : 'nod', { size: 0.8 }); if (H && p.near < 13) p.perf!.after(0.35, () => { if (!p.talking && this.g.mode === 'play') this.g.bark(p, choose(H), 2) })
      q.perf!.after(0.6 + rnd(0.5), () => { if (!q.perf!.free || q.talking) return; q.perf!.look(this.head(p), 1.6); q.perf!.feel(w > 0.4 ? 'happy' : 'relaxed', 0.7, 1.8); q.perf!.do('nod'); const R = HAIL[q.card.id + '>' + p.card.id]; if (R && q.near < 13) q.perf!.after(1.5, () => { if (!q.talking && this.g.mode === 'play') this.g.bark(q, choose(R), 2) }) }); return
    }
  }
  /** a scene is playing: the background keeps itself in the background */
  hushed(n: Npc) { const i = this.inc.now; return n.hold || (!!i && i.size > 1 && !i.who?.().includes(n) && Math.random() < 0.85) }
  /** somebody's about to have a conversation */
  interrupt(n: Npc, also?: Npc) { this.inc.stop(n); if (also) this.inc.stop(also) }
  /** you've gone somewhere else; so has everybody */
  leave() { this.inc.stop(); this.notice.clear(); if (this.mine) this.bin(this.mine); for (const p of [...this.pies]) this.bin(p); this.pal.leave(); this.early.day.cancel(); this.early.away = true; this.early.solid.off = true; this.presto.away = true; for (const n of this.L.npcs) if ((n as { loose?: boolean }).loose) this.steer.snap(n as never) }
}
const HAIL: Record<string, string[]> = {
  'dreel>plunk': ['Don\u2019t get up.'], 'plunk>dreel': ['Evening, Mr. Dreel! How\u2019s the bag?', 'Looking heavy, Mr. Dreel!'], 'dreel>vander': ['Vandersloop.'], 'vander>dreel': ['Mr. Dreel! You look dreadful!', 'Still carrying that, are we?'], 'vander>plunk': ['Posture, Plunk!'], 'plunk>vander': ['Hello Mrs. V! Hello GERALD!'], 'iris>dreel': ['He\u2019s been out since noon.'], 'dreel>iris': ['Mm. You.'],
  'early>plunk': ['PLUNK! I\u2019m outside!', 'PLUNK! It\u2019s ME! From before!'], 'plunk>early': ['Is it tomorrow already?', 'Early! What day did you mean to come?'], 'early>iris': ['Hi. Iris. Hi. Hello.', 'Iris! I was just. Walking. With legs.'], 'iris>early': ['Your shoe.', 'You\u2019re late for something. I can tell.'], 'early>dreel': ['Evening Mr. Dreel sorry Mr. Dreel!', 'I\u2019m not running Mr. Dreel I\u2019m LEANING!'], 'early>vander': ['He licked me LAST time!', 'Is that lead a STRONG lead?'], 'vander>early': ['Jumper, Early!'], early: ['Hi! Bye! Hi!'], vander: ['Lovely evening!'], dreel: ['*nods, at a cost*'],
}
export { clamp }
