/** The rest of the street, out in it. Somebody's skipping, somebody's got one end of a sofa, somebody's lying down under a lamp to get a bit of colour. None of it is for anybody's benefit, and most of it has room for one more. */
import * as THREE from 'three'
import type { Gesture } from '../acting/clips'
import { Director, Script } from '../acting/director'
import type { Emotion } from '../acting/expressions'
import { Rope } from '../characters/cast'
import { Ctx, Path } from '../characters/npc'
import { bag, flat, forward } from '../core/bits'
import { choose, clamp, damp, dampAngle, lerp, rnd, smooth, Spring, wrap } from '../core/math'
import type { Game } from '../game'
import { Guest, Line, sips, waters } from '../life/party'
import type { Perigee } from '../places/perigee'
import type { Held } from '../render/things'
import type { Solid } from '../world/collide'
import { cast, dressed, KID, Part } from './folk'
import { CARD, Says, Stroll, toChest, Voices } from './outdoors'

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0), Q1 = new THREE.Quaternion(), E1 = new THREE.Euler(), TAU = Math.PI * 2
const toward = (a: THREE.Vector3, b: THREE.Vector3) => Math.atan2(b.x - a.x, b.z - a.z)

/** what they look like. Loud, so you can tell who's doing what from the other end of the lane */
const WHO: Record<string, Part> = {
  // the ones with the rope
  skipa: { kind: 'flat', look: dressed(['#f0b45c', '#c4883a', '#4a6fb8', '#f4e6c8', 1, ['bow'], '#e0483c', '#f4e6c8', '#e0483c'], KID), is: 'x.kid', voice: { hz: 390 }, kid: true, size: 0.82 },
  skipb: { kind: 'drip', look: dressed(['#8fd0e0', '#5f9fb4', '#e0586a', '#f4e6c8', 1, ['bobble'], '#f0b040', '#e0483c', '#4a4a72'], KID), is: 'x.fuss', voice: { hz: 440 }, kid: true, size: 0.74 },
  skipc: { kind: 'lump', look: dressed(['#c08fdc', '#9468b0', '#f0b040', '#7a3f5a', 3, ['party'], '#4fb0a4', '#e0483c', '#5a3a5c'], { head: 1.16 }), is: 'x.kid', voice: { hz: 300 }, kid: true, size: 0.66 },
  // the ones with the sofa
  heavea: { kind: 'lump', look: dressed(['#7fb06a', '#58864a', '#e8842f', '#f4e6c8', 0, ['cap'], '#3f5f8a', '#f0b040', '#4a3a3a']), is: 'x.weary', voice: { hz: 92, wave: 'sawtooth' }, size: 1.02 },
  heaveb: { kind: 'stalk', look: dressed(['#e8a0b4', '#bf7490', '#e8842f', '#f4e6c8', 0, ['cap', 'specs'], '#3f5f8a', '#f0b040', '#4a3a3a']), is: 'x.fuss', voice: { hz: 230 }, size: 1.06 },
  // the music
  busker: { kind: 'stack', look: dressed(['#e09a5c', '#b4703a', '#7a3f8a', '#f0b040', 4, ['tash', 'cap'], '#b5342f', '#f0b040', '#3a2f4a']), is: 'x.jolly', voice: { hz: 165, wave: 'sawtooth' } },
  dancer: { kind: 'fuzz', look: dressed(['#f0d060', '#c4a23a', '#e0586a', '#f4e6c8', 0, ['bow'], '#5a8fd0', '#f4e6c8', '#5a3a5c'], { head: 1.12 }), is: 'x.kid', voice: { hz: 480 }, kid: true, size: 0.66 },
  // slow exercise
  coach: { kind: 'shell', look: dressed(['#e8b0a0', '#c08474', '#3fa090', '#f4e6c8', 1, ['hair'], '#f4ece0', '#e0483c', '#e0483c']), is: 'x.proud', voice: { hz: 285 }, size: 0.98 },
  bend1: { kind: 'kettle', look: dressed(['#b0c46a', '#86993f', '#d8508a', '#f4e6c8', 1, ['tash'], '#5a4a3a', '#e2b04a', '#f4e6c8']), is: 'x.weary', voice: { hz: 120, wave: 'sawtooth' } },
  bend2: { kind: 'drip', look: dressed(['#b49ae0', '#8a70b8', '#f0b040', '#e0483c', 1, ['hair', 'beads'], '#6a3a72', '#f4e6c8', '#f4e6c8']), is: 'x.jolly', voice: { hz: 260 } },
  bend3: { kind: 'float', look: dressed(['#90d8b0', '#62a884', '#4a6fb8', '#f4e6c8', 1, [], '#4a6fb8']), is: 'x.dry', voice: { hz: 210, wave: 'sine' } },
  // choosing a white
  brush: { kind: 'stalk', look: dressed(['#7fc0b0', '#569488', '#f4e6c8', '#e0586a', 0, ['cap'], '#f4e6c8', '#e0586a', '#4a5a72']), is: 'x.proud', voice: { hz: 170, wave: 'sawtooth' }, size: 1.0 },
  taste: { kind: 'kettle', look: dressed(['#e88a7a', '#be6054', '#5a4a9a', '#f0b040', 3, ['hair', 'beads'], '#f0c050', '#f4e6c8', '#3a2f4a']), is: 'x.fuss', voice: { hz: 290 } },
  // the rest
  bather: { kind: 'flat', look: dressed(['#e8905c', '#bf683c', '#3fa0b0', '#f4e6c8', 4, ['specs'], '#3a2f4a', '#e2b04a', '#f0b040']), is: 'x.grand', voice: { hz: 250 } },
  bouncer: { kind: 'kettle', look: dressed(['#e8a46a', '#be7a44', '#3f8fd0', '#f4e6c8', 1, ['cap'], '#e0483c', '#f4e6c8', '#f0b040'], KID), is: 'x.kid', voice: { hz: 360 }, kid: true, size: 0.72 },
  walker: { kind: 'drip', look: dressed(['#d8c06a', '#ac943f', '#b0405a', '#f4e6c8', 0, ['hair', 'specs'], '#5a3a5c', '#e2b04a', '#4a3a3a']), is: 'x.weary', voice: { hz: 200 } },
  ladder: { kind: 'fuzz', look: dressed(['#e8788a', '#be5266', '#3f6f9a', '#f0b040', 0, ['cap'], '#f0b040', '#3f5f8a', '#4a3a3a']), is: 'x.shy', voice: { hz: 240 }, size: 0.92 },
  footer: { kind: 'lump', look: dressed(['#6fa0c8', '#4a789e', '#3f6f9a', '#f0b040', 0, ['cap', 'tash'], '#f0b040', '#3f5f8a', '#4a3a3a']), is: 'x.weary', voice: { hz: 88, wave: 'sawtooth' }, size: 0.96 },
  hedgea: { kind: 'shell', look: dressed(['#a8c878', '#7e9c50', '#e0586a', '#f4e6c8', 3, ['cap', 'specs'], '#f0d080', '#e0586a', '#5a3a3a']), is: 'x.elder', voice: { hz: 220 }, does: () => waters(), with: g => g.has('can', 'handR', { level: true, at: [0, -0.02, 0] }) },
  hedgeb: { kind: 'stack', look: dressed(['#d0a0d8', '#a476ae', '#3fa090', '#f0b040', 0, ['hair', 'beads'], '#7a3f5a', '#f0b040', '#4a3a5a']), is: 'x.jolly', voice: { hz: 265 }, does: () => sips(false), with: g => g.has('mug', 'handR', { level: true, at: [0, -0.055, 0.02] }) },
}

interface Prop { what: string; m: THREE.Matrix4 }
/** somewhere something's going on. They're only at it when there's somebody to see */
abstract class Stage {
  dir = new Director(); props: Prop[] = []; on = false; group = new THREE.Group(); solids: Solid[] = []; hello: Says[] = []; private hiT = rnd(0, 6); private hiI = 0; G: Game; L: Perigee; V0: Voices
  constructor(N: Neighbours, public who: Guest[], public c: THREE.Vector3, public far = 42) {
    this.G = N.G; this.L = N.L; this.V0 = N.V0; for (const g of who) { const r = 0.27 * g.e.size, s: Solid = { c: [0, 0, r], x: 0, z: 0, r, y0: 0, y1: 1.4 * g.e.size, t: 'who' } as Solid; this.solids.push(s); N.L.town.col.solids.push(s) }
  }
  at() { return this.c }
  prop(what: string, p: THREE.Vector3, yaw = 0, size: number | THREE.Vector3 = 1, tilt = 0) { const o: Prop = { what, m: new THREE.Matrix4() }; this.props.push(o); return this.move(o, p, yaw, size, tilt) }
  move(o: Prop, p: THREE.Vector3, yaw = 0, size: number | THREE.Vector3 = 1, tilt = 0, roll = 0) { o.m.compose(p, Q1.setFromEuler(E1.set(tilt, yaw, roll, 'YXZ')), typeof size === 'number' ? V(size, size, size) : size); return o }
  ground(x: number, z: number) { return this.L.town.col.ground(x, z) }
  stand(g: Guest, x: number, z: number, yaw: number) { const R = g.e.root; R.position.set(x, this.ground(x, z), z); R.rotation.y = yaw; return g }
  say(g: Guest, s: Says, r = 13) { return this.V0.say(g, s, r) }
  ham() { return this.G.player.a.bonePos('head').add(V(0, 0.1, 0)) }
  /** how far off he is, if he's somebody you could wave to */ near(p: THREE.Vector3) { return this.G.mode === 'title' || this.L.shutIn ? 99 : flat(p, this.G.player.pos) + Math.abs(this.G.player.pos.y - p.y) }
  /** things that get said, one after another, with somebody listening */
  protected *talk(lines: Line[]): Script {
    for (const [i, s, e, a] of lines) { const g = this.who[i]; for (const o of this.who) if (o !== g && Math.random() < 0.85) o.look(g, 2.4); if (this.who.length > 1) g.look(this.who[(i + 1) % this.who.length], 1.6); yield this.say(g, [s, e, a]) + rnd(0.3, 0.7); const o = choose(this.who); if (o !== g && Math.random() < 0.4) o.perf.do(choose(['nod', 'tilt', 'nod'] as Gesture[])) }
  }
  protected *chat(all: Line[][], gap: [number, number], ok = () => true): Script { const next = bag(all); yield rnd(1, 4); for (;;) { yield ok; yield* this.talk(next()); yield rnd(...gap) } }
  /** he's here. Somebody ought to say something */
  protected greet(dt: number, r = 5.2) {
    this.hiT -= dt; if (!this.hello.length || this.G.mode !== 'play') return; for (const g of this.who) { const d = this.near(g.e.root.position); if (d < r && g.e.talking <= 0) { g.perf.focus = () => this.ham(); g.perf.care = 0.75 } else g.perf.care = Math.max(0, g.perf.care - dt) }
    if (this.hiT > 0) return; const g = this.who.find(g => this.near(g.e.root.position) < r); if (!g || this.G.dir.busy) return; this.hiT = rnd(40, 70); this.say(g, this.hello[this.hiI++ % this.hello.length]); g.look(() => this.ham(), 2.4)
  }
  update(dt: number, c: Ctx) { this.dir.update(dt); this.live(dt, c); this.greet(dt); this.who.forEach((g, i) => { const s = this.solids[i], p = g.e.root.position; s.x = p.x; s.z = p.z; s.y0 = p.y; s.y1 = p.y + 1.4 * g.e.size }) }
  protected live(_dt: number, _c: Ctx) {}
  show(on: boolean) { if (on === this.on) return; this.on = on; this.group.visible = on; for (const g of this.who) g.e.shown = on; for (const s of this.solids) s.off = !on || this.ghost } /** people you go through rather than round */ protected ghost = false
}

// ---------------------------------------------------------------- the rope
const RHYME = ['Moon, moon, macaroon,', 'who put the cat in the afternoon?', 'Was it a spoon? Was it a shoe?', 'How many cats got out? Did YOU?'], NUM = ['ONE!', 'TWO!', 'THREE!', 'FOUR!', 'FIVE!', 'SIX!', 'SEVEN!', 'EIGHT!', 'NINE!', 'TEN!', 'ELEVEN!', 'TWELVE!']
const num = (n: number) => NUM[n - 1] ?? (n % 10 === 0 ? `${n}!!` : `${n}!`)
/** two to turn it, one to jump. It only stops for shoelaces, and arguments about shoelaces */
class Skipping extends Stage {
  private rope = new Rope(); private th = 0.6; private w = 0; private want = 1; private end = [0, 1]; private mid = 2; private n = 0; private limit = 9; private ham1 = false; private hamN = 0; private grace = 0; private out = 0; private swap = 0; private from: THREE.Vector3[] = []; private spots: THREE.Vector3[]; private side: THREE.Vector3; private best = 0; private line = 0
  constructor(N: Neighbours, who: Guest[], c: THREE.Vector3, yaw: number) {
    super(N, who, c); const f = forward(yaw), s = (this.side = V(f.z, 0, -f.x)), at = (k: number, o = 0) => { const p = c.clone().addScaledVector(f, k).addScaledVector(s, o); p.y = this.ground(p.x, p.z); return p }; this.spots = [at(-1.75), at(1.75), at(0), at(0, -1.45)]; who.forEach((g, i) => { g.e.root.position.copy(this.spots[i]); g.layer = this.hands(i) }); this.group.add(this.rope.mesh); this.ghost = false; this.best = N.G.diary.get('skipbest', 0) as number
    this.hello = [['HAM! Jump IN!', 'excited', 'beckon'], ['There\u2019s ROOM! Jump in!', 'delighted', 'beckon'], ['Ham! Do you know the one about the cat?', 'excited', 'bigwave']]; this.reset(true)
  }
  private hands(i: number) { const r = V(), l = V(); return (g: Guest) => { if (this.swap > 0) return; const A = g.e.act, k = this.end.indexOf(i); if (k >= 0) { A.mark('front', -1, r); const s = k ? 1 : -1, arm = g.e.kind.arm; r.x = -arm * 0.35 + Math.sin(this.th) * s * arm * 0.34; r.y -= arm * 0.18 + Math.cos(this.th) * arm * 0.38; r.z *= 0.95; g.hold(r, null); g.e.posture.side += Math.sin(this.th) * s * 3; if (g.e.talking <= 0 && this.w > 1) g.e.headPitch -= Math.cos(this.th) * 0.10 } else if (this.ham1) { const q = Math.abs(Math.sin(g.T * 7)); A.mark('front', -1, r); A.mark('front', 1, l); r.x = -0.02 - q * 0.14; l.x = -r.x; g.hold(r, l) } else { A.mark('wide', -1, r); A.mark('wide', 1, l); const u = Math.max(0, g.e.root.position.y - this.spots[2].y) * 1.2; r.y += u; l.y += u; g.hold(r, l) } } }
  private reset(first = false) { this.n = 0; this.line = 0; this.limit = Math.round(rnd(9, 22)); if (!first) { this.th = 0.6; this.w = 0 } this.want = 1 }
  private get star() { return this.who[this.mid] }
  private inside() { const P = this.G.player.pos, d = P.clone().sub(this.c), f = forward(toward(this.spots[0], this.spots[1])); return this.G.mode === 'play' && !this.G.player.seat && Math.abs(d.dot(f)) < 1.15 && Math.abs(d.dot(this.side)) < 0.62 && Math.abs(P.y - this.spots[2].y) < 1.4 }
  /** the rope's round again */
  private under() {
    const P = this.G.player, D = this.G.diary, sound = (s: string) => this.V0.sound(s, this.spots[2]); sound('fwip'); if (this.out > 0) return
    if (this.ham1) {
      if (this.grace > 0) { this.grace--; if (!this.grace) this.say(this.who[this.end[0]], ['And\u2026 JUMP!', 'excited']); return }
      if (P.grounded || P.pos.y < this.spots[2].y + 0.06) { // it was going so well
        this.stop(); const n = this.hamN; P.perf.do('startle'); P.perf.feel('embarrassed', 1, 1.6); const a = this.star, better = n > this.best && n > 1; if (better) { this.best = n; D.put('skipbest', n) } this.say(a, n < 1 ? choose<Says>([['You have to go UP.', 'innocent', 'point'], ['It goes UNDER you. That\u2019s the idea of it.', 'proud']]) : better ? [`${n}! That\u2019s the MOST anyone\u2019s done!`, 'amazement', 'bounce'] : n > 5 ? [`${n}! That\u2019s NEARLY loads!`, 'delighted', 'clap'] : [`${n}. My gran does ${n + 1}.`, 'smug']); if (better) sound('hooray'); for (const g of this.who) if (g !== a) g.perf.do(better ? 'clap' : 'laugh', { pri: 3 }); this.hamN = 0; return
      }
      this.hamN++; D.did('skip'); this.want = Math.min(1.35, 1 + this.hamN * 0.02); this.say(this.who[this.end[this.hamN % 2]], [num(this.hamN), this.hamN > 8 ? 'amazement' : 'excited']); if (this.hamN % 10 === 0) { sound('hooray'); for (const g of this.who) g.perf.feel('delighted', 1.2, 3); this.star.perf.do('bounce', { pri: 3 }) } return
    }
    this.n++; sound('tap'); const q = this.n - 1; if (q % 2 === 0 && q / 2 < RHYME.length && this.swap <= 0) this.say(this.who[this.end[(q / 2) % 2]], [RHYME[q / 2], 'happy']); else if (q >= RHYME.length * 2) this.say(this.star, [num(q - RHYME.length * 2 + 1), 'excited'], 10)
    if (this.n > this.limit) { this.stop(); const s = this.star; s.perf.do('startle', { pri: 4 }); this.say(s, choose<Says>([['That was my SHOE!', 'disbelief', 'exasperated'], ['The rope\u2019s got LONGER!', 'irritated', 'point'], ['Somebody SNEEZED!', 'suspicious', 'point'], ['I was only RESTING!', 'innocent', 'shrug']])); for (const i of this.end) { const g = this.who[i]; g.perf.after(0.5, () => g.perf.do('laugh', { pri: 3 })) } this.out = 3.4; this.swap = -1 }
  }
  private stop() { this.w = 0; this.th = 0.12; this.out = 2.6 }
  protected live(dt: number) {
    const S = this.spots, inn = this.inside(); if (inn !== this.ham1 && this.swap <= 0) { if (!inn && this.hamN > Math.max(1, this.best)) { this.best = this.hamN; this.G.diary.put('skipbest', this.best); this.say(this.star, [`${this.best}! And he just walked OFF!`, 'amazement', 'point']) } this.ham1 = inn; this.hamN = 0; this.n = 0; if (inn) { this.grace = 2; if (this.swap < 0) this.swap = 0; this.out = Math.min(this.out, 0.9); for (const g of this.who) g.perf.feel('delighted', 1.2, 3) } else { this.want = 1; this.line = 0 } }
    if (this.out > 0) { this.out -= dt; if (this.out <= 0) { if (this.swap === -1) { this.swap = 1.5; this.from = this.who.map(g => g.e.root.position.clone()); const e = this.end[this.line++ % 2 ? 1 : 0], k = this.end.indexOf(e); this.end[k] = this.mid; this.mid = e } else this.reset() } }
    if (this.swap > 0) { this.swap -= dt; if (this.swap <= 0) { this.swap = 0; this.reset() } }
    const go = this.out <= 0 && this.swap === 0 ? (TAU / (this.ham1 ? 1.18 : 1.02)) * this.want : 0, was = this.th; this.w = damp(this.w, go, go ? 3 : 14, dt); this.th += this.w * dt; if (this.th > TAU) { this.th -= TAU; if (was < TAU) this.under() }
    const place = (i: number, p: THREE.Vector3, yaw: number) => { const R = this.who[i].e.root, e = this.who[i].e, d = flat(R.position, p), v = Math.min(d, 2.2 * dt); if (d > 0.03) { const a = toward(R.position, p); R.position.x += Math.sin(a) * v; R.position.z += Math.cos(a) * v; R.rotation.y = dampAngle(R.rotation.y, d > 0.25 ? a : yaw, 9, dt); e.speed = d > 0.1 ? 2.2 / e.size : 0 } else { e.speed = 0; R.rotation.y = dampAngle(R.rotation.y, yaw, 7, dt) } }
    place(this.end[0], S[0], toward(S[0], S[1])); place(this.end[1], S[1], toward(S[1], S[0])); place(this.mid, this.ham1 ? S[3] : S[2], this.ham1 ? toward(S[3], S[2]) : toward(S[2], S[3]))
    { const e = this.star.e, f = wrap(this.th) / TAU, up = !this.ham1 && this.out <= 0 && this.swap === 0 && this.w > 2 ? Math.max(0, 1 - (f / 0.25) ** 2) : 0; e.root.position.y = S[2].y + up * 0.36; if (e.grounded && up > 0) e.squash.v += 2; else if (!e.grounded && up <= 0) e.squash.v -= 4; e.grounded = up <= 0; e.vy = up > 0 ? -f * 12 : 0 }
    for (const g of this.who) { g.perf.focus = () => (this.ham1 ? this.ham() : this.star.face); g.perf.care = 0.8 }
    const a = this.who[this.end[0]].e.bonePos('handR'), b = this.who[this.end[1]].e.bonePos('handR'), m = (a.y + b.y) / 2 - S[2].y; if (this.swap > 0) this.rope.set(a, b, 3.6, S[2].y); else { const low = this.out > 0, d = this.side.clone().multiplyScalar(Math.sin(this.th)).addScaledVector(UP, -Math.cos(this.th)); this.rope.arc(a, b, d, Math.cos(this.th) > 0 || low ? m - 0.03 : m + 0.35, S[2].y) }
  }
  greet(dt: number) { if (!this.ham1) super.greet(dt, 6) }
}

// ---------------------------------------------------------------- the sofa
/** It seats two. It's been to number five, and it's been to number five again */
class Sofa extends Stage {
  private o: Prop; path: Path; s = 0; private dir1 = 1; private v = 0; private go = false; private lift = 0; private down = true; private yaw = 0; p = V(); private sitting = 0; private bob = new Spring(0, 9, 0.5); private step = 0; private aboard = false; private told = false; private seat = V()
  constructor(N: Neighbours, who: Guest[], line: number[][]) {
    super(N, who, V(), 46); this.path = new Path(line).clear(N.L.town.col, 0.62); this.path.at(0, this.p); this.p.y = this.ground(this.p.x, this.p.z); this.c = this.p; const f = this.path.at(0.8).sub(this.path.at(0)); this.yaw = Math.atan2(f.x, f.z) - Math.PI / 2; this.o = this.prop('sofa', this.p, this.yaw); who[0].layer = this.hold(1); who[1].layer = this.hold(-1); void this.dir.run('sofa', this.move1())
    const s: Solid = { c: [0, 0, 0.62], x: this.p.x, z: this.p.z, r: 0.62, y0: 0, y1: 0.7, t: 'who' } as Solid; this.solids.push(s); N.L.town.col.solids.push(s); this.hello = [['Mind your BACKS!', 'panicked'], ['\u2019Scuse us. SOFA.', 'exhausted'], ['It\u2019s only heavy if you THINK about it.', 'uncomfortable']]
    N.L.spots.push({ id: 'sofa', kind: 'sit', verb: 'Try the sofa', r: 1.7, at: () => this.p.clone().add(V(0, 0.9, 0)), on: () => this.on && this.down && this.lift < 0.05 && !N.G.player.seat, act: () => { this.told = false; N.G.diary.did('sofa'); N.G.sit(this.place1(0.38).add(V(0, 0.60, 0)), this.yaw, 0, { yaw: this.yaw + 0.45, pitch: 0.12 }) } })
  }
  /** along it, + towards whoever's in front */ private along(k: number, out = V()) { return out.set(this.p.x + Math.cos(this.yaw) * k, this.p.y, this.p.z - Math.sin(this.yaw) * k) }
  private place1(k: number) { const p = this.along(k), f = forward(this.yaw); return p.addScaledVector(f, k > 0 ? 0.32 : 0.02) }
  private hold(sg: number) { const r = V(), l = V(); return (g: Guest) => { const w = smooth(0.0, 0.12, this.lift); if (w <= 0) { if (sg > 0 && this.sitting > 0.5) { g.rest(-1, r); g.rest(1, l); g.hold(r, l); g.e.posture.lean -= 14 } return } const n = V(Math.sin(this.yaw), 0, Math.cos(this.yaw)); for (const [q, s] of [[r, -1], [l, 1]] as const) { this.along(sg * 0.93, q).addScaledVector(n, s * sg * 0.26); q.y += this.lift + 0.24; toChest(g, q) } g.hold(r, l); g.e.reach.R!.w = g.e.reach.L!.w = w; g.e.posture.lean += 7 * w; g.e.posture.hip -= 0.03 * w } }
  private get sat() { const S = this.G.player.seat; return !!S && !S.out && flat(S.p, this.place1(0.38)) < 0.25 }
  private *carry(d: number): Script { const [a, b] = this.who; this.sitting = 0; yield 0.7; this.say(b, choose<Says>([['One\u2026 two\u2026', 'concentrating'], ['Bend your KNEES.', 'irritated'], ['On THREE. Not on two. THREE.', 'concentrating']])); yield 1.1; this.down = false; this.V0.sound('scrape', this.p); if (this.sat) { this.aboard = true; a.perf.feel('exhausted', 1.3); yield 0.9; yield this.say(a, ['It\u2019s got HEAVIER.', 'exhausted']) + 0.2; yield this.say(b, ['That\u2019ll be the CUSHIONS.', 'proud']) + 0.2 } this.go = true; let left = d; yield dt => { left -= this.v * dt; return left <= 0 || (this.dir1 < 0 ? this.s <= 0.01 : this.s >= this.path.len - 0.01) }; this.go = false; yield 0.5 }
  private *move1(): Script {
    const [a, b] = this.who, ways: Line[][] = [[[1, 'Left a bit.', 'concentrating'], [0, 'MY left?', 'exhausted'], [1, 'The SOFA\u2019S left.', 'irritated']], [[0, 'Does it come APART?', 'exhausted'], [1, 'It did YESTERDAY.', 'sad']], [[0, 'I\u2019ve lost a FOOT.', 'concern'], [1, 'It\u2019s UNDER it.', 'neutral', 'nod']], [[1, 'It\u2019s only five more doors.', 'happy'], [0, 'There are only FIVE doors.', 'exhausted']], [[0, 'What\u2019s it SMELL of?', 'suspicious'], [1, 'Sundays.', 'proud']]], next = bag(ways)
    for (;;) {
      yield* this.carry(rnd(4.5, 7)); const ham = this.aboard && this.sat, end = this.s <= 0.02 || this.s >= this.path.len - 0.02
      if (end && !ham) { yield this.say(b, this.dir1 > 0 ? ['It doesn\u2019t FIT.', 'disbelief'] : ['\u2026It\u2019s the wrong HOUSE.', 'realisation']) + 0.3; yield this.say(a, this.dir1 > 0 ? ['It fitted when it came OUT.', 'exhausted'] : ['It\u2019s always BEEN the wrong house.', 'exhausted']) + 0.3 }
      this.down = true; yield () => this.lift < 0.03; this.V0.sound('thud', this.p); this.bob.v -= 2; if (end) this.dir1 *= -1; this.aboard = false
      if (ham) { b.look(() => this.ham(), 4); a.look(() => this.ham(), 4); yield 0.4; b.perf.do('doubletake', { pri: 4 }); yield 1; yield this.say(b, ['How long have YOU been there?', 'shocked', 'point']) + 0.3; yield this.say(a, ['He came WITH it.', 'exhausted', 'shrug']) + 0.8; yield 3; continue }
      if (!this.sat) { this.sitting = 1; a.perf.feel('relief', 1, 4); a.perf.do('sigh') } yield 1.6; b.perf.do('hips'); yield* this.talk(next()); yield rnd(3, 6); b.perf.stop('hips')
      if (this.sat) { yield this.say(b, ['It seats TWO, that.', 'proud']) + 0.2; yield this.say(a, ['It\u2019s got two ON it.', 'relaxed']) + 1 }
    }
  }
  protected live(dt: number, c: Ctx) {
    const block = this.near(this.path.at(this.s + this.dir1 * 1.9)) < 1.0 && !this.sat || c.movers.some(m => m.p !== this.G.player.pos && flat(m.p, this.path.at(this.s + this.dir1 * 2.1)) < 0.8 + m.r); this.v = damp(this.v, this.go && !block ? 0.62 : 0, 4, dt); this.s = clamp(this.s + this.v * this.dir1 * dt, 0, this.path.len); this.path.at(this.s, this.p); this.p.y = damp(this.p.y, this.ground(this.p.x, this.p.z), 8, dt); const f = this.path.at(clamp(this.s + 0.7, 0, this.path.len)).sub(this.path.at(clamp(this.s - 0.7, 0, this.path.len))), y = Math.atan2(f.x, f.z) - Math.PI / 2; this.yaw = dampAngle(this.yaw, y, 2.2, dt)
    this.lift = damp(this.lift, this.down ? 0 : 0.36, this.down ? 9 : 4.5, dt); this.step += this.v * dt * 5.5; const b = this.bob.step(0, dt), sway = this.lift > 0.05 ? Math.sin(this.step) * 0.045 * clamp(this.v * 2, 0, 1) : 0, P = this.p.clone(); P.y += this.lift + b * 0.05 + Math.abs(Math.sin(this.step)) * 0.03 * this.v; this.move(this.o, P, this.yaw, 1, sway * 0.6, sway)
    const [A, B] = this.who; for (const [g, sg] of [[A, 1], [B, -1]] as const) {
      const R = g.e.root, sit = g === A ? this.sitting : 0, up = this.lift > 0.02 || !this.down, to = sit ? this.place1(-0.38) : this.along(sg * (up ? 1.27 : 1.35)), yaw = up ? this.yaw - sg * Math.PI / 2 : sit ? this.yaw : this.yaw + sg * -0.5; to.y = this.ground(to.x, to.z); R.position.x = damp(R.position.x, to.x, up ? 12 : 5, dt); R.position.z = damp(R.position.z, to.z, up ? 12 : 5, dt); R.position.y = damp(R.position.y, to.y, 10, dt); R.rotation.y = dampAngle(R.rotation.y, yaw, 6, dt); g.e.speed = up ? this.v / g.e.size * 1.2 : 0; if (sit && flat(R.position, to) < 0.35) g.e.perch(0.57); else if (g.e.sit) g.e.perch(0)
    }
    const S = this.G.player.seat; if (S && !S.out && this.aboard && flat(S.p, this.place1(0.38)) < 0.6 || this.sat) { const S1 = this.G.player.seat!; this.place1(0.38).toArray().forEach((q, i) => S1.p.setComponent(i, q)); S1.p.y = P.y; S1.yaw = this.yaw }
    const o = this.solids[2]; o.x = this.p.x; o.z = this.p.z; o.y0 = this.p.y; o.y1 = this.p.y + 0.75; o.off = !this.on || this.sat || !!this.G.player.seat
  }
}

// ---------------------------------------------------------------- the corner with the music on it
/** he knows four tunes. They're all this one */
class Busker extends Stage {
  private beat = 0; private t = 0; private w = 0.16; private tune = [0, 4, 7, 4, 5, 9, 7, 4, 2, 5, 9, 5, 4, 2, 0, -5]; private fast = 0; private dance = 0; private P0: THREE.Vector3; private a = 0
  constructor(N: Neighbours, who: Guest[], c: THREE.Vector3, yaw: number) {
    super(N, who, c); this.stand(who[0], c.x, c.z, yaw); const f = forward(yaw), p = c.clone().addScaledVector(f, 1.6).addScaledVector(V(f.z, 0, -f.x), 0.9); this.P0 = p; this.stand(who[1], p.x, p.z, yaw + 1); const h = c.clone().addScaledVector(f, 0.95).addScaledVector(V(f.z, 0, -f.x), -0.5); h.y = this.ground(h.x, h.z); this.prop('hatful', h, 0.4)
    who[0].layer = g => {
      const A = g.e.act, k = g.k, r = V(), l = V(), m = A.mark('front', 1, V()), y = m.y - g.e.kind.arm * 0.42, z = m.z * 0.86, w = this.w + 0.10 * k, H: Held[] = [], n = 7, tip = Math.sin(this.beat * Math.PI * 0.5) * 0.16; for (const s of [-1, 1]) H.push({ what: 'squeeze', on: 'chest', at: [s * w, y - s * tip * w, z], turn: [0, s < 0 ? 0 : Math.PI, -tip] })
      for (let i = 0; i < n; i++) { const q = ((i + 0.5) / n) * 2 - 1; H.push({ what: 'pleat', on: 'chest', at: [q * (w - 0.03), y - q * tip * w + (i % 2 ? 0.006 : -0.006) - (1 - q * q) * 0.02 * (w * 4), z], turn: [0, 0, -tip] }) } g.e.held = H; r.set(-w - 0.05, y + tip * w, z + 0.02); l.set(w + 0.05, y - tip * w, z + 0.02); g.hold(r, l); g.e.posture.side += Math.sin(this.beat * Math.PI * 0.5) * 5; g.e.posture.lean += Math.sin(this.beat * Math.PI) * 2; if (g.e.talking <= 0) { g.e.headRoll += Math.sin(this.beat * Math.PI * 0.5) * 0.16; g.e.headPitch -= 0.06 }
    }
    who[1].layer = g => { const A = g.e.act, r = V(), l = V(), q = Math.sin(this.beat * Math.PI), u = Math.cos(this.beat * Math.PI * 0.5) > 0; A.mark(u ? 'high' : 'wide', -1, r); A.mark(u ? 'wide' : 'high', 1, l); r.y += q * 0.05; l.y -= q * 0.05; g.hold(r, l); g.e.posture.side += Math.sin(this.beat * Math.PI) * 11; g.e.headRoll += q * 0.2 }
    who[0].perf.feel('happy', 1); who[1].perf.feel('delighted', 1.2); this.hello = [['Any requests? I know ONE.', 'happy', 'nod'], ['This one\u2019s about a BISCUIT.', 'delighted'], ['Come on, HAM! It\u2019s only FEET!', 'excited']]
    void this.dir.run('busk', this.chat([[[1, 'AGAIN!', 'excited'], [0, 'It hasn\u2019t STOPPED yet.', 'happy']], [[1, 'What\u2019s it CALLED?', 'curious'], [0, '\u201CTuesday.\u201D', 'proud'], [1, 'It\u2019s SATURDAY.', 'disbelief'], [0, 'It\u2019s an OLD one.', 'relaxed']], [[0, 'This bit\u2019s SAD.', 'sad'], [1, 'It\u2019s the SAME bit!', 'delighted']]], [12, 22]))
    N.L.spots.push({ id: 'busk', kind: 'look', verb: 'Dance', r: 2.1, at: () => this.P0.clone().add(V(0, 1.1, 0)), on: () => this.on && this.dance <= 0, act: () => { this.dance = 9; N.G.diary.did('danced'); this.say(this.who[1], choose<Says>([['HAM\u2019S DANCING!', 'delighted'], ['Do the KNEES!', 'excited'], ['FASTER!', 'excited']])) } })
  }
  protected live(dt: number) {
    const G = this.G, P = G.player; this.dance -= dt; if (this.dance > 0 && Math.hypot(P.vel.x, P.vel.z) > 1) this.dance = 0; this.fast = damp(this.fast, this.dance > 0 ? 1 : 0, 2, dt); this.t += dt * lerp(2.7, 4.2, this.fast); this.beat = this.t; this.w = 0.13 + 0.10 * (0.5 + 0.5 * Math.sin(this.t * Math.PI * 0.25))
    if (Math.floor(this.t * 1) !== Math.floor((this.t - dt * lerp(2.7, 4.2, this.fast)) * 1)) { const i = Math.floor(this.t), n = this.tune[i % this.tune.length], d = this.near(this.c); if (d < 19 && (G.mode === 'play' || G.mode === 'talk')) G.sound.reed(262 * Math.pow(2, n / 12), i % 4 === 0 ? 131 * Math.pow(2, this.tune[i % this.tune.length] / 12) : 0, this.c, (G.mode === 'talk' ? 0.35 : 1) * clamp(1.2 - d / 17, 0, 1)); if (this.dance > 0) { if (P.a.act.idle || i % 4 === 0) P.perf.do(choose(['bounce', 'tada', 'clap', 'pump', 'bigwave'] as Gesture[]), { pri: 2 }); P.perf.feel('delighted', 1.1, 1); P.a.squash.v += 1.4 } }
    const k = this.who[1], R = k.e.root, hop = Math.abs(Math.sin(this.t * Math.PI * 0.5)); this.a += dt * (0.6 + this.fast * 1.6); R.position.set(this.P0.x + Math.sin(this.a) * 0.45, this.P0.y + hop * 0.16, this.P0.z + Math.cos(this.a) * 0.45); R.rotation.y = this.a * 2.4 + Math.sin(this.t * Math.PI) * 0.5; k.e.speed = 0
  }
}

// ---------------------------------------------------------------- slow exercise
type Move = [say: Says, hands: [string, string], post: { side?: number; lean?: number; hip?: number; chest?: number; roll?: number }, ham: Gesture]
const MOVES: Move[] = [[['And UP. Reach for the moon.', 'proud'], ['high', 'high'], { chest: -8 }, 'stretch'], [['And OVER. Like a teapot.', 'proud'], ['high', 'hip'], { side: 17, roll: 0.2 }, 'onehip'], [['And the OTHER over.', 'proud'], ['hip', 'high'], { side: -17, roll: -0.2 }, 'onehip'], [['WIDE. Wider. Like a HEDGE.', 'proud'], ['wide', 'wide'], { chest: -5 }, 'tada'], [['And SIT. There isn\u2019t a chair.', 'concentrating'], ['front', 'front'], { hip: -0.12, lean: 14 }, 'bellyrub'], [['HIPS. If you\u2019ve brought them.', 'proud'], ['hip', 'hip'], { chest: -4 }, 'hips']]
/** nobody's ever got fitter. That's not what it's for */
class Class extends Stage {
  private n = 0; private T = 0; private join = 0
  constructor(N: Neighbours, who: Guest[], c: THREE.Vector3, yaw: number) {
    super(N, who, c); const f = forward(yaw), s = V(f.z, 0, -f.x), at = (a: number, b: number) => c.clone().addScaledVector(f, a).addScaledVector(s, b); { const p = at(1.5, 0); this.stand(who[0], p.x, p.z, yaw + Math.PI) } [[-0.5, -1.25], [-0.9, 0.05], [-0.4, 1.3]].forEach(([a, b], i) => { const p = at(a, b); this.stand(who[i + 1], p.x, p.z, yaw) }); { const p = at(1.6, 1.15); p.y = this.ground(p.x, p.z); this.prop('radio', p, yaw + Math.PI * 0.9) }
    who.forEach((g, i) => { const r = V(), l = V(), a = V(), b = V(), late = [0, 0.7, 0.25, 0][i], back = i === 1 ? 1 : 0; let S = 0, le = 0, H = 0, C = 0, Rl = 0, fresh = true; g.layer = (g, dt) => { const m = MOVES[(this.n - (this.T < late ? 1 : back && this.n % 3 === 2 ? 1 : 0) + 60) % MOVES.length], A = g.e.act, k = (i === 2 ? 5 : 2.6) * dt, mir = i === 0 ? -1 : 1, hr = mir < 0 ? m[1][1] : m[1][0], hl = mir < 0 ? m[1][0] : m[1][1], sc = i === 1 ? 0.55 : 1, q = m[2]; A.mark(hr as 'high', -1, a); A.mark(hl as 'high', 1, b); if (fresh) { fresh = false; r.copy(a); l.copy(b) } r.lerp(a, Math.min(1, k)); l.lerp(b, Math.min(1, k)); S = damp(S, (q.side ?? 0) * mir * sc, 3, dt); le = damp(le, (q.lean ?? 0) * sc, 3, dt); H = damp(H, (q.hip ?? 0) * sc, 3, dt); C = damp(C, (q.chest ?? 0) * sc, 3, dt); Rl = damp(Rl, (q.roll ?? 0) * mir, 3, dt); g.hold(r, l); const p = g.e.posture; p.side += S; p.lean += le; p.hip += H; p.chest += C; g.e.headRoll += Rl } }); who[1].perf.feel('exhausted', 1); who[3].perf.feel('relaxed', 1)
    this.hello = [['HAM! There\u2019s a space at the back.', 'happy', 'beckon'], ['It\u2019s never too LATE, Ham!', 'proud', 'bigwave']]; for (const g of who) { g.perf.focus = () => (g === who[0] ? who[2].face : who[0].face); g.perf.care = 0.5 }
    const ask: Line[][] = [[[1, 'Is it OVER?', 'exhausted'], [0, 'That was the WARM-UP.', 'proud']], [[2, 'I felt something GO!', 'excited'], [3, 'That was ME.', 'uncomfortable']], [[3, 'I haven\u2019t got LEGS.', 'neutral'], [0, 'IMAGINE them.', 'proud', 'point'], [3, '\u2026They hurt.', 'uncomfortable']], [[1, 'Which LEFT?', 'confused'], [0, 'YOUR left.', 'irritated'], [1, 'Since WHEN?', 'disbelief']], [[0, 'And BREATHE.', 'proud'], [2, 'We can STOP doing that?', 'shocked']]], next = bag(ask); void this.dir.run('class', (function* (S: Class): Script { yield 1; for (let i = 1; ; i++) { S.n++; S.T = 0; const m = MOVES[S.n % MOVES.length]; if (S.join > 0) { S.join--; const P = S.G.player; if (Math.hypot(P.vel.x, P.vel.z) < 0.5) { P.perf.do(m[3], { pri: 2 }); P.perf.feel('concentrating', 1, 3); if (S.join === 0) { yield 2; yield S.say(S.who[0], ['Same time TOMORROW, Ham!', 'proud', 'clap']); S.G.sound.act('hooray', S.c) } } else S.join = 0 } yield S.say(S.who[0], m[0]) + 1.7; if (i % 4 === 0) yield* S.talk(next()) } })(this))
    { const p = at(-1.9, -0.5); p.y = this.ground(p.x, p.z) + 1; N.L.spots.push({ id: 'class', kind: 'look', verb: 'Join in', r: 1.9, at: () => p, on: () => this.on && this.join <= 0, act: () => { this.join = 5; N.G.diary.did('class'); const P = N.G.player; P.yaw = P.heading = yaw; this.say(this.who[0], ['That\u2019s IT, Ham! Lovely KNEES!', 'delighted']) } }) }
  }
  protected live(dt: number) { this.T += dt }
}

// ---------------------------------------------------------------- choosing a white
/** four whites. One of them's called Tuesday */
class Whites extends Stage {
  private rows: Prop[] = []; private paint = 0; private w: THREE.Vector3; private n: THREE.Vector3; private wet = V(); private s: THREE.Vector3
  constructor(N: Neighbours, who: Guest[], wall: THREE.Vector3, yaw: number) {
    super(N, who, wall.clone(), 34); const n = (this.n = forward(yaw)), s = (this.s = V(n.z, 0, -n.x)); this.w = wall; const at = (a: number, b: number) => wall.clone().addScaledVector(s, a).addScaledVector(n, b); { const p = at(-0.62, 0.74); this.stand(who[0], p.x, p.z, yaw + Math.PI - 0.2) } { const p = at(0.72, 1.0); this.stand(who[1], p.x, p.z, yaw + Math.PI + 0.35) } { const p = at(-1.05, 0.42); p.y = this.ground(p.x, p.z); this.prop('tin', p, yaw) } for (let i = 0; i < 4; i++) this.dab(i)
    const r = V(), l = V(); who[0].layer = (g, dt) => { this.paint = Math.max(0, this.paint - dt); const A = g.e.act; if (this.paint > 0) { r.copy(this.wet).addScaledVector(n, 0.30); r.y += Math.sin(g.T * 5) * 0.12 - 0.45; toChest(g, r) ; l.copy(r).add(V(0.02, -0.18, 0.03)); g.hold(r, l); g.e.posture.lean += 4 } else { A.mark('hip', -1, r); r.x -= 0.05; r.y += 0.12; g.hold(r, null) } g.has('roller', 'handR', { level: true, at: [0, 0.5, 0], turn: [0, this.paint > 0 ? 0 : 0.6, 0], size: 0.62 }); if (this.paint > 0) g.e.held.forEach(h => { if (h.what === 'roller') { h.turn = [Math.PI, 0, 0]; h.at = [0, 0.02, 0] } }) }
    who[1].perf.do('think'); this.hello = [['HAM. Quick. Which WHITE?', 'panicked', 'beckon'], ['Don\u2019t lean on ANYTHING, Ham.', 'concern']]
    const L: Line[][] = [[[1, 'I like THAT one.', 'happy', 'point'], [0, 'That\u2019s the WALL.', 'exhausted']], [[1, 'It\u2019s too white.', 'concern', 'tilt'], [0, 'It\u2019s the same white.', 'exhausted'], [1, 'It\u2019s the way it LOOKS at me.', 'suspicious']], [[0, 'This one\u2019s \u201CMilk\u201D. This one\u2019s \u201COld Milk\u201D.', 'proud', 'point'], [1, 'And that one?', 'curious'], [0, 'I spilled some milk.', 'embarrassed']], [[1, 'And the PINK one?', 'shocked'], [0, 'I got BORED.', 'innocent', 'shrug']], [[1, 'We could do it all FOUR.', 'excited'], [0, 'I\u2019ll get the ladder.', 'sad', 'sigh']]], next = bag(L)
    void this.dir.run('whites', (function* (S: Whites): Script { yield 2; for (;;) { yield* S.talk(next()); S.who[1].perf.do(choose(['think', 'fold', 'onehip', 'tilt'] as Gesture[])); yield rnd(2, 4); if (S.rows.length >= 10) { yield S.say(S.who[1], ['Start again.', 'neutral']) + 0.6; yield S.say(S.who[0], ['\u2026Righto.', 'exhausted', 'facepalm']) + 0.4; S.props = S.props.filter(p => !S.rows.includes(p)); S.rows = [] } const i = S.rows.length; S.wet.copy(S.spot1(i)); S.paint = 3.4; S.V0.sound('squeak', S.wet); yield 2.2; S.dab(i); yield 1.8; S.who[1].perf.stop() } })(this))
    { const p = wall.clone().addScaledVector(n, 0.5); p.y += 0.3; let k = 0; N.L.spots.push({ id: 'whites', kind: 'look', verb: 'Give an opinion', r: 1.9, at: () => p, on: () => this.on, act: async () => { const G = N.G, S: [string, Says][] = [['The second one.', ['That\u2019s what my MOTHER said.', 'suspicious']], ['The pink one.', ['He\u2019s RIGHT, you know.', 'amazement', 'point']], ['Blue?', ['GET OUT.', 'shocked', 'point']], ['They\u2019re all the same.', ['\u2026We don\u2019t say that OUT LOUD.', 'panicked']]], [a, b] = S[k++ % S.length]; this.dir.speed = 0; const t = G.player.answer(a); G.ui.bark(G.player, () => this.ham().add(V(0, 0.45, 0)), a, t + 1.4); await G.wait(t + 0.7); this.say(this.who[1], b); await G.wait(1.6); this.dir.speed = 1 } }) }
  }
  private spot1(i: number) { return this.w.clone().addScaledVector(this.s, -0.62 + (i % 5) * 0.47).add(V(0, i < 5 ? 0.42 : 0.03, 0)).addScaledVector(this.n, 0.02) }
  private dab(i: number) { this.rows.push(this.prop('swatch' + (i === 3 ? 4 : i % 5 === 4 ? 1 : i % 4), this.spot1(i), Math.atan2(this.n.x, this.n.z), 1, 0)) }
}

// ---------------------------------------------------------------- everybody with only one thing to do
/** you don't get a sun out here. You get a lamp, and you get there early */
class Bather extends Stage {
  private cross = 0
  constructor(N: Neighbours, who: Guest[], c: THREE.Vector3, yaw: number) {
    super(N, who, c); c.y = this.ground(c.x, c.z); this.stand(who[0], c.x, c.z, yaw); this.prop('deckchair', c, yaw); who[0].e.perch(0.24, { knee: 0.5, back: 0.05 }); const r = V(), l = V(); who[0].layer = g => { const A = g.e.act; A.mark('back', -1, r); A.mark('back', 1, l); g.hold(r, l); g.e.posture.lean -= 52; g.e.headPitch += this.cross > 0 ? 0.45 : 0.1 }; who[0].perf.feel('relaxed', 1)
    this.hello = [['You\u2019re in my LAMP, Ham.', 'irritated'], ['Left a bit. \u2026There. LOVELY.', 'relaxed'], ['Twenty minutes each side. Like a FISH.', 'proud']]
    void this.dir.run('sun', this.chat([[[0, 'I\u2019m going BROWN. I can FEEL it.', 'relaxed']], [[0, 'Ooh. It\u2019s a hot one.', 'happy']], [[0, 'Somebody turn me OVER.', 'sleepy']]], [16, 30]))
  }
  protected live(dt: number) { this.cross = this.near(this.c) < 1.9 ? this.cross + dt : 0; if (this.cross > 0.6) { this.who[0].perf.focus = () => this.ham(); this.who[0].perf.care = 1 } }
}
/** it's got a face, and that's the face it's got */
class Hopper extends Stage {
  private o: Prop; private s: number; private d = 1; private t = 0; private yaw = 0; private p = V(); private v = 0; private stuck = 0
  constructor(N: Neighbours, who: Guest[], line: THREE.Vector3[]) { super(N, who, V(), 44); this.path = new Path(line.map(q => [q.x, q.z])).clear(N.L.town.col, 0.42); this.s = this.path.len * 0.3; this.c = this.p; this.o = this.prop('hopper', this.p); this.path.at(this.s, this.p); const r = V(), l = V(); who[0].e.perch(0.58, { spread: 0.16 }); who[0].layer = g => { g.e.act.mark('front', -1, r); g.e.act.mark('front', 1, l); r.y -= g.e.kind.arm * 0.75; l.y -= g.e.kind.arm * 0.75; r.x *= 0.8; l.x *= 0.8; r.z *= 0.85; l.z *= 0.85; const u = Math.max(0, Math.sin(this.t * Math.PI)); g.hold(r, l); g.e.headPitch += 0.12 - u * 0.24; g.e.posture.lean += 6 - u * 10 }; who[0].perf.feel('delighted', 1.2); this.hello = [['HAM! LOOK! NO FEET!', 'delighted'], ['BOING! \u2026BOING! \u2026HELLO!', 'excited'], ['It HATES this!', 'delighted']]; void this.dir.run('hop', this.chat([[[0, 'BOING!', 'excited']], [[0, 'Out the WAY! I can\u2019t STEER!', 'panicked']], [[0, 'I\u2019m going to the MOON!', 'delighted']], [[0, 'Boing. Boing. \u2026Biscuit. Boing.', 'happy']]], [7, 14])); this.ghost = false } private path: Path
  protected live(dt: number, c: Ctx) {
    const was = this.t; this.t += dt / 0.62; const q = this.t % 1, air = Math.max(0, Math.sin(clamp((q - 0.16) / 0.84, 0, 1) * Math.PI)), low = q < 0.16 ? Math.sin((q / 0.16) * Math.PI) : 0, ahead = this.path.at(this.s + this.d * 1.4), wait = this.near(ahead) < 1.05 || c.movers.some(m => m.p !== this.G.player.pos && flat(m.p, ahead) < 0.7 + m.r)
    if (Math.floor(was) !== Math.floor(this.t)) { this.V0.sound('land', this.p); this.stuck = wait ? this.stuck + 1 : 0; if (this.near(this.p) < 9 && this.V0.near(this.p, 9) > 0.1 && Math.random() < 0.5) this.G.sound.boing(this.p); if (this.stuck > 3) { this.stuck = 0; this.d *= -1 } } this.v = q < 0.16 || wait ? 0 : 1.55; this.s += this.v * this.d * dt; if (this.s >= this.path.len || this.s <= 0) { this.s = clamp(this.s, 0, this.path.len); this.d *= -1 }
    this.path.at(this.s, this.p); const g = this.ground(this.p.x, this.p.z); this.p.y = g; const f = this.path.at(clamp(this.s + this.d * 0.5, 0, this.path.len)).sub(this.path.at(this.s)); if (f.lengthSq() > 1e-4) this.yaw = dampAngle(this.yaw, Math.atan2(f.x, f.z), 6, dt); const y = air * 0.34, sq = 1 - low * 0.26, tall = 1 + air * 0.05; this.move(this.o, V(this.p.x, g + y, this.p.z), this.yaw, V(1 + low * 0.14, sq * tall, 1 + low * 0.14), (0.5 - q) * 0.14 * air); const R = this.who[0].e.root; R.position.set(this.p.x, g + y - low * 0.15 + (sq - 1) * 0.1, this.p.z); R.rotation.y = this.yaw
  }
}
/** nobody's sure which of them is being taken out */
class Pup extends Stage {
  private walk: Stroll; private rope = new Rope(); private o: Prop; private p = V(); private v = V(); private yaw = 0; private T = 0; private nose: THREE.Vector3 | null = null; private look = 4; private spin = 0; private pat = 0
  constructor(N: Neighbours, who: Guest[], line: number[][]) {
    super(N, who, V(), 46); const col = N.L.town.col, path = new Path(line).clear(col, 0.44), w = (this.walk = new Stroll(CARD('walker'), who[0], 0.32, 1.7)); w.cruise = 0.86; w.start(path, path.len * 0.55); w.stops = [{ s: path.len * 0.25, secs: 5 }, { s: path.len * 0.7, secs: 6 }]; w.sync(); this.c = w.pos; this.p.copy(w.pos).add(V(1, 0.6, 0)); this.o = this.prop('pup', this.p); this.group.add(this.rope.mesh); const r = V(); who[0].layer = g => { r.copy(this.p); toChest(g, r); const l = r.length(), m = g.e.act.mark('front', -1, V()); r.multiplyScalar((g.e.kind.arm * 0.9) / (l || 1)); r.lerp(m, 0.35); g.hold(r, null) }
    this.hello = [['He LIKES you. \u2026He likes everybody.', 'exhausted'], ['He\u2019s only being FRIENDLY.', 'embarrassed'], ['Is this your hedge? \u2026Sorry about your hedge.', 'embarrassed']]
    void this.dir.run('pup', this.chat([[[0, 'HEEL. \u2026Do you HAVE heels?', 'confused']], [[0, 'What have you got? DROP it.', 'suspicious', 'point']], [[0, 'We\u2019ve SEEN that lamp.', 'exhausted', 'sigh']], [[0, 'Who\u2019s a good\u2026 whatever you are?', 'affection']]], [11, 20]))
    N.L.spots.push({ id: 'pup', kind: 'look', verb: 'Say hello', r: 1.7, at: () => this.p.clone().add(V(0, 0.5, 0)), on: () => this.on && this.pat <= 0, act: () => { const P = N.G.player; this.pat = 2.6; this.spin = 1; N.G.diary.did('pup'); P.perf.do('offer'); P.perf.feel('affection', 1.1, 2.6); this.V0.sound('ooh', this.p); this.say(this.who[0], choose<Says>([['Oh, he\u2019ll be IMPOSSIBLE now.', 'happy'], ['He\u2019s never done THAT before.', 'amazement'], ['That\u2019s his happy end. I think.', 'curious']])) } })
  }
  protected live(dt: number, c: Ctx) {
    this.T += dt; const w = this.walk, H = this.G.player.pos, fond = this.near(this.p) < 3.6 && flat(H, w.pos) < 4.2; w.hold = this.pat > 0 || (fond && flat(H, w.pos) > 1.2 && Math.sin(this.T * 0.3) > -0.4) || !!this.nose; this.pat -= dt; w.update(c); const to = V()
    if ((this.look -= dt) < 0) { this.look = rnd(6, 13); this.nose = this.nose || fond ? null : w.pos.clone().add(forward(w.yaw + rnd(-1.6, 1.6)).multiplyScalar(1.7)); if (this.nose) { this.nose.y = this.ground(this.nose.x, this.nose.z) + 0.3; this.look = rnd(2, 3.4) } }
    if (this.pat > 0) to.copy(H).add(forward(this.G.player.yaw).multiplyScalar(0.62)).add(V(0, 0.72, 0)); else if (fond) to.set(H.x + Math.sin(this.T * 2.6) * 0.95, H.y + 0.75 + Math.sin(this.T * 4) * 0.12, H.z + Math.cos(this.T * 2.6) * 0.95); else if (this.nose) to.copy(this.nose); else to.copy(w.pos).add(forward(w.yaw + Math.sin(this.T * 0.9) * 0.6).multiplyScalar(1.45)).add(V(0, 0.55 + Math.sin(this.T * 3.4) * 0.07, 0)); { const d = to.clone().sub(w.pos).setY(0), l = d.length(); if (l > 2.3 && this.pat <= 0) { d.multiplyScalar(2.3 / l); to.x = w.pos.x + d.x; to.z = w.pos.z + d.z } }
    const a = to.clone().sub(this.p).multiplyScalar(11).addScaledVector(this.v, -5.2); this.v.addScaledVector(a, dt); this.v.clampLength(0, 4.5); this.p.addScaledVector(this.v, dt); const g = this.ground(this.p.x, this.p.z) + 0.24; if (this.p.y < g) { this.p.y = g; this.v.y = Math.abs(this.v.y) * 0.3 } const sp = Math.hypot(this.v.x, this.v.z); this.yaw = dampAngle(this.yaw, fond || this.pat > 0 ? toward(this.p, H) : sp > 0.25 ? Math.atan2(this.v.x, this.v.z) : this.yaw, 8, dt); this.spin = Math.max(0, this.spin - dt / 0.9); const wag = Math.sin(this.T * (fond || this.pat > 0 ? 24 : 9)) * (fond || this.pat > 0 ? 0.16 : 0.05), pulse = 1 + Math.sin(this.T * 7) * 0.03
    this.move(this.o, this.p, this.yaw + wag + smooth(1, 0, this.spin) * TAU * 2, V(pulse, 1 / pulse, pulse), this.nose ? 0.5 : -clamp(sp * 0.06, 0, 0.25), wag * 0.8); this.rope.set(this.who[0].e.bonePos('handR'), this.p.clone().add(V(0, 0.02, 0)), 2.4, g - 0.24)
  }
  movers() { return { p: this.walk.pos, r: 0.36 } }
}
/** it takes two to change one. One of them has to say when */
class Lamp extends Stage {
  private lit = 0; private bulb: Prop; private hi: THREE.Vector3
  constructor(N: Neighbours, who: Guest[], post: THREE.Vector3, yaw: number) {
    const f = forward(yaw), base = post.clone().addScaledVector(f, -0.95); super(N, who, base, 44); base.y = this.ground(base.x, base.z); this.prop('ladder', base, yaw, 1, 0.26); const up = 1.42, p = base.clone().addScaledVector(f, up * 0.26 - 0.24); who[0].e.root.position.copy(p).setY(base.y + up); who[0].e.root.rotation.y = yaw; const s = V(f.z, 0, -f.x), q = base.clone().addScaledVector(s, 0.42).addScaledVector(f, -0.42); this.stand(who[1], q.x, q.z, yaw - 0.7); this.hi = base.clone().addScaledVector(f, 0.72); this.hi.y = base.y + up + 1.25; this.bulb = this.prop('bulb', this.hi, 0); const r = V(), l = V(); who[0].layer = g => { r.copy(this.hi); r.y -= 0.06; toChest(g, r); r.x += Math.sin(g.T * 5) * 0.02; l.copy(base).addScaledVector(f, (up + 0.75) * 0.26).addScaledVector(s, 0.2); l.y += up + 0.75; toChest(g, l); g.hold(r, l); g.e.headPitch -= 0.4 }; const r2 = V(), l2 = V(); who[1].layer = g => { r2.copy(base).addScaledVector(f, 0.22); r2.y += 0.85; toChest(g, r2); g.hold(r2, g.rest(1, l2)) }
    this.hello = [['Don\u2019t WALK UNDER it, Ham.', 'concern'], ['Is it ON? From where YOU are?', 'curious']]
    void this.dir.run('lamp', (function* (S: Lamp): Script { const L: Line[][] = [[[0, 'Is it ON?', 'curious'], [1, 'No.', 'bored'], [0, 'How about NOW?', 'curious'], [1, 'It was on when you said NO.', 'confused']], [[0, 'Are you HOLDING it?', 'nervous'], [1, 'Holding WHAT?', 'innocent']], [[1, 'What can you SEE up there?', 'curious'], [0, 'YOU. Not HOLDING it.', 'panicked']], [[0, 'Righty TIGHTY\u2026', 'concentrating'], [1, 'Whose righty?', 'suspicious']]], next = bag(L); for (;;) { yield rnd(4, 8); for (let i = 0; i < 5; i++) { S.lit = i % 2 ? 0 : 1; if (S.lit) S.V0.sound('tick', S.hi); yield rnd(0.06, 0.3) } S.lit = 1; yield* S.talk(next()); if (Math.random() < 0.5) { S.lit = 0; S.V0.sound('tick', S.hi); yield 0.6; yield S.say(S.who[0], ['\u2026That was the BATHROOM.', 'realisation']) + 0.5 } } })(this))
  }
  protected live() { this.move(this.bulb, this.hi, performance.now() * 0.0006, this.lit ? 1.15 : 0.8) }
}
/** one waters, one doesn't. They've done it like this for forty years */
class Hedge extends Stage {
  constructor(N: Neighbours, who: Guest[], a: [number, number, number], b: [number, number, number]) {
    super(N, who, V(a[0], 0, a[1]), 40); this.stand(who[0], ...a); this.stand(who[1], ...b); this.c.y = this.ground(a[0], a[1]); this.hello = [['HELLO, Ham! Mind the puddle.', 'happy', 'bigwave'], ['Haven\u2019t you GROWN? \u2026No. It\u2019s the hat.', 'curious'], ['Ham! Tell your mum I\u2019ve got her DISH.', 'happy', 'bigwave']]
    void this.dir.run('hedge', this.chat([[[1, 'That one\u2019s LOOKING at me.', 'suspicious'], [0, 'It\u2019s a begonia. They do.', 'relaxed']], [[0, 'I SING to them.', 'proud'], [1, 'Is that why they\u2019re FACING that way?', 'innocent']], [[1, 'You\u2019ve gone PEACH.', 'curious', 'point'], [0, 'It\u2019s \u201CWarm Biscuit\u201D.', 'proud'], [1, 'It\u2019s PEACH, love.', 'affection']], [[1, 'Number twelve\u2019s gone LILAC.', 'excited', 'lookaway'], [0, 'After ALL we said.', 'shocked']], [[0, 'Did you hear them LAST night?', 'curious'], [1, 'I had a GLASS to the wall.', 'proud'], [0, 'And?', 'excited'], [1, 'It was the wall.', 'disappointed']], [[1, 'He\u2019s got TALL, that shrub.', 'amazement'], [0, 'That\u2019s Kevin.', 'proud'], [1, '\u2026Sorry, Kevin.', 'embarrassed', 'wave']]], [4, 9]))
  }
}

/** the lot, and when to bother */
export class Neighbours {
  stages: Stage[] = []; V0: Voices; by: Record<string, Stage> = {}
  constructor(public G: Game, public L: Perigee) { this.V0 = new Voices(G, L) }
  async load() {
    const T = this.L.town, A = T.data.anchors as Record<string, unknown>; if (!A.middle || !A.gatehouse) return this
    const w: Record<string, Guest> = {}; for (const [k, p] of Object.entries(WHO)) { const g = (w[k] = await cast(p)); this.L.crowd.join(g.e); g.e.shown = false }
    const add = (k: string, s: Stage) => { this.by[k] = s; this.stages.push(s); s.group.visible = false; for (const q of s.solids) q.off = true; this.L.g.add(s.group) }, lane = this.L.lanes
    add('skip', new Skipping(this, [w.skipa, w.skipb, w.skipc], V(-48.4, T.col.ground(-48.4, 4.4), 4.4), Math.PI / 2))
    add('sofa', new Sofa(this, [w.heavea, w.heaveb], [[12.4, -17.6], [12.2, -20.5], [12.4, -24], [13.2, -27], [15.4, -29.2], [18.4, -29.0]]))
    add('busk', new Busker(this, [w.busker, w.dancer], V(-3.6, T.col.ground(-3.6, 8.8), 8.8), 2.2))
    add('class', new Class(this, [w.coach, w.bend1, w.bend2, w.bend3], V(-57.4, 0, 3), -Math.PI / 2))
    add('whites', new Whites(this, [w.brush, w.taste], V(-24.6, 1.50, 2.27), 0))
    add('bather', new Bather(this, [w.bather], V(20.2, 0, -9.0), 2.6))
    add('hopper', new Hopper(this, [w.bouncer], lane.beside(26, 45, -0.75)))
    add('pup', new Pup(this, [w.walker], [[-1.6, 11.4], [-2.2, 6.6], [-4.4, 4.6], ...lane.beside(3, 23, -0.7).map(p => [p.x, p.z])]))
    add('lamp', new Lamp(this, [w.ladder, w.footer], V(2.9, 0, 13.8), 2.4))
    add('hedge', new Hedge(this, [w.hedgea, w.hedgeb], [-41.35, -13.6, 1.5], [-41.6, -12.5, 2.4]))
    this.L.crowd.laid.add(t => { for (const s of this.stages) if (s.on) for (const p of s.props) t.put(p.what, p.m) }); return this
  }
  /** there's a race on. Mind out */ away = false
  clear(away: boolean) { this.away = away; if (away) for (const s of this.stages) s.show(false) }
  movers() { const p = this.by.pup as Pup | undefined; return p?.on ? [p.movers()] : [] }
  update(dt: number, c: Ctx) { const eye = this.G.rig.cam.position, shut = this.L.shutIn || this.away || !!this.G.karts?.race; for (const s of this.stages) { s.show(!shut && eye.distanceTo(s.at()) < s.far); if (s.on) s.update(dt, c) } }
}
