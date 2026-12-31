/** Everybody who's out. Three of them are playing It, one is looking out of a window on purpose, one has been to the shops, and one is about to miss the tram. */
import * as THREE from 'three'
import type { Gesture } from '../acting/clips'
import { Director, Script } from '../acting/director'
import type { Emotion } from '../acting/expressions'
import { Card, Ctx, Path, Walker } from '../characters/npc'
import { bag, flat, forward } from '../core/bits'
import { choose, clamp, damp, dampAngle, lerp, rnd, smooth, Spring, wrap } from '../core/math'
import type { Game } from '../game'
import { Guest, Layer, Line, reads } from '../life/party'
import type { Perigee } from '../places/perigee'
import type { Extra } from '../render/crowd'
import { cast, dressed, KID, Part } from './folk'

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z)
export type Says = [string, Emotion?, Gesture?]

/** what they look like when they go out */
const OUT: Record<string, Part> = {
  hoops: { kind: 'kettle', look: dressed(['#d08a58', '#aa683e', '#d9a441', '#7a3f35', 1, ['cap'], '#3f6a66', '#e8d8c0', '#c65a38'], KID), is: 'x.kid', voice: { hz: 330 }, kid: true, size: 0.76 },
  fluff: { kind: 'fuzz', look: dressed(['#7fb4dc', '#5586ac', '#c65a38', '#f0e0c0', 0, ['party'], '#e2b04a', '#c8433f', '#5a3a5c'], { head: 1.1 }), is: 'x.kid', voice: { hz: 460 }, kid: true, size: 0.72 },
  puff: { kind: 'stalk', look: dressed(['#e29ab4', '#b86f8e', '#4f7a86', '#f0e0c0', 2, ['bobble', 'specs'], '#c8433f', '#ead9bd', '#3a3f5a'], KID), is: 'x.fuss', voice: { hz: 380 }, kid: true, size: 0.74 },
  sister: { kind: 'shell', look: dressed(['#b8a4c4', '#8d7a9c', '#8a4a5a', '#e2b04a', 3, ['hair', 'beads'], '#efe6ee', '#e2b04a']), is: 'x.grand', voice: { hz: 300 }, size: 1.02 },
  shopper: { kind: 'stack', look: dressed(['#8fc49a', '#649a70', '#5a4a86', '#e8c25a', 3, ['hair', 'specs'], '#7a3f5a', '#e2b04a']), is: 'x.weary', voice: { hz: 200 }, size: 1.02 },
  dawdler: { kind: 'stack', look: dressed(['#a4d4a8', '#74a87c', '#e0784a', '#f0e0c0', 1, ['bow'], '#e2b04a', '#c8433f'], { head: 1.24 }), is: 'x.kid', voice: { hz: 430 }, kid: true, size: 0.62 },
  halt: { kind: 'drip', look: dressed(['#c4a07c', '#99754f', '#4c5f8a', '#e8d8c0', 4, ['cap', 'tash'], '#4a4a5c', '#b5442f', '#4a3a3a']), is: 'x.dry', voice: { hz: 135, wave: 'sawtooth' }, size: 1.0 },
}

/** somebody in the street, with something to say if anybody's near enough to hear */
export class Voices {
  constructor(public G: Game, public L: Perigee) {}
  /** how well he'd hear it, 0..1 */ near(p: THREE.Vector3, r = 13) { return this.G.mode === 'play' && !this.L.shutIn ? clamp(1.3 - this.G.player.pos.distanceTo(p) / r, 0, 1) : 0 }
  say(g: Guest, [s, e, act]: Says, r = 13) {
    const G = this.G, secs = 0.45 + s.length * 0.052; g.perf.say(s, e, 1); if (act) g.perf.brief(act, { pri: 3 }); g.e.talking = secs; g.perf.after(secs, () => g.perf.hush()); if (this.near(g.face, r) <= 0.02) return secs
    G.ui.bark(g, () => V(g.face.x, g.face.y + 0.42 * Math.max(0.7, g.e.size), g.face.z), s, secs + 1.1); G.sound.blip(g.voice.hz, g.voice.wave, g.face); return secs
  }
  sound(what: string, p: THREE.Vector3) { if (this.G.mode !== 'title' && this.near(p, 16) > 0) this.G.sound.act(what, p) }
}
/** somewhere, as seen from their own chest */
export const toChest = (g: Guest, p: THREE.Vector3) => { const c = g.e.bones.chest; c.updateWorldMatrix(true, false); return c.worldToLocal(p) }

// ---------------------------------------------------------------- It
type Mode = 'stand' | 'flee' | 'chase' | 'count'
interface Kid { g: Guest; p: THREE.Vector3; v: THREE.Vector3; yaw: number; /** which way round the tree they've decided on */ side: number; quick: number; out: number; mode: Mode; want: number; /** what they're facing when they aren't going anywhere */ face: () => THREE.Vector3; panic: boolean }
const HAM = 'ham' as const, NOT_FAIR: Says[] = [['I wasn\u2019t READY!', 'disbelief', 'exasperated'], ['That was my SHADOW!', 'irritated', 'palms'], ['I was on HOME!', 'disbelief', 'point'], ['No tag-BACKS!', 'irritated', 'shake'], ['I was tying my SHOE!', 'disbelief'], ['That\u2019s my HAT. Hats don\u2019t count!', 'irritated', 'exasperated']]
const COUNTS: string[] = ['One\u2026 two\u2026 FIVE!', 'Onetwothree COMING!', 'Ten\u2026 nine\u2026 LOTS!', 'I\u2019ve counted in my HEAD!', 'One\u2026 one and a half\u2026 GO!'], TAGS: string[] = ['IT!', 'TAG!', 'GOT you!', 'You\u2019re IT!', 'HA!']
const BREATHERS: Line[][] = [
  [[0, 'I\u2019ve got a stitch.', 'uncomfortable'], [1, 'Where?', 'curious'], [0, 'EVERYWHERE.', 'exhausted']],
  [[1, 'Who\u2019s winning?', 'curious'], [2, 'You can\u2019t WIN it.', 'exhausted'], [1, '\u2026Am I, though?', 'smug']],
  [[2, 'Can we play one with SITTING?', 'exhausted'], [0, 'No.', 'disbelief']],
  [[0, 'New rule. My hat\u2019s not me.', 'proud', 'point'], [1, 'It\u2019s all I can REACH.', 'disbelief', 'exasperated']],
  [[1, 'If I stand still I\u2019m invisible.', 'proud'], [2, 'No you\u2019re not.', 'bored'], [1, 'Who SAID that?', 'suspicious']],
  [[0, 'My mum says supper.', 'neutral'], [2, 'You just HAD supper.', 'confused'], [0, 'There\u2019s nine of us. It goes round.', 'bored', 'shrug']],
  [[2, 'I think I\u2019ve swallowed a star.', 'concern'], [1, 'COOL.', 'amazement']]]
/** round and round the big tree. It has no beginning, nobody has ever won, and supper is the only thing that stops it */
class It {
  kids: Kid[]; it: Kid | typeof HAM; dir = new Director(); private V0: Voices; private G: Game; private C: THREE.Vector3; private prey: Kid | typeof HAM | null = null; private t = 0; private fickle = 0; /** seconds before he's fair game again */ private spare = 6; /** how long he's been hanging about */ private about = 0; private idle = 0; private tease = 4; private got: Kid | typeof HAM | null = null; private fair = bag(NOT_FAIR); private count = bag(COUNTS); private breath = bag(BREATHERS); private hi = 0; private touch = 0; private toucher: Kid | null = null; private touched = V(); private T = 0
  constructor(v: Voices, gs: Guest[], c: THREE.Vector3) {
    this.V0 = v; this.G = v.G; this.C = c; const col = v.L.town.col; this.kids = gs.map((g, i) => { const a = i * 2.1 + 0.6, p = V(c.x + Math.sin(a) * 3.4, 0, c.z + Math.cos(a) * 3.4); p.y = col.ground(p.x, p.z); const k: Kid = { g, p, v: V(), yaw: a, side: 1, quick: [1, 1.06, 0.94][i % 3], out: [3.3, 3.0, 3.7][i % 3], mode: 'stand', want: 0, face: () => c, panic: false }; g.layer = this.hands(k); g.e.root.position.copy(p); return k }); this.it = this.kids[0]; void this.dir.run('it', this.play())
  }
  /** is he playing? He is if he's standing in the middle of it */
  private get ham() { const P = this.G.player; return this.G.mode === 'play' && !P.seat && !P.sliding && P.grounded && flat(P.pos, this.C) < 7.6 && Math.abs(P.pos.y - this.V0.L.town.col.ground(P.pos.x, P.pos.z)) < 0.7 ? P.pos : null }
  private at(k: Kid | typeof HAM) { return k === HAM ? this.G.player.pos : k.p }
  private ang(p: THREE.Vector3) { return Math.atan2(p.x - this.C.x, p.z - this.C.z) }
  private hands(k: Kid): Layer {
    const l = V(), r = V(); let up = 0; return (g, dt) => {
      const A = g.e.act, near = this.prey && this.prey !== k ? flat(this.at(this.prey), k.p) : 9, grab = this.toucher === k && this.touch > 0; up = damp(up, k.mode === 'count' ? 1 : grab ? 1 : k.mode === 'chase' && near < 2.6 ? 1 : 0, 9, dt); if (up < 0.03) return
      if (k.mode === 'count') { A.mark('eye', -1, r); A.mark('eye', 1, l); r.z += A.palm * 0.7; l.z += A.palm * 0.7; g.e.headPitch += 0.16 } else if (grab) { toChest(g, r.copy(this.touched)); A.mark('wide', 1, l) } else { A.mark('front', -1, r); A.mark('front', 1, l); r.z += g.e.kind.arm * 0.5; l.z += g.e.kind.arm * 0.5; const q = Math.sin(g.T * 15) * 0.03; r.y += 0.08 + q; l.y += 0.08 - q }
      g.hold(r, l); g.e.reach.R!.w = g.e.reach.L!.w = up
    }
  }
  private say(k: Kid, s: Says) { return this.V0.say(k.g, s, 12) }
  private near() { const P = this.G.player.pos; return flat(P, this.C) }

  private *play(): Script {
    yield rnd(0.4, 1.6); for (let n = 1; ; n++) {
      const it = this.it, rest = this.kids.filter(k => k !== it); this.got = null; this.prey = null
      for (const k of rest) { k.mode = 'flee'; k.g.perf.feel(choose(['delighted', 'mischievous', 'excited'] as Emotion[]), 1.1) }
      if (it !== HAM) { it.mode = 'count'; yield 0.35; const s = this.say(it, [this.count(), 'concentrating']); yield Math.max(1.5, s); it.mode = 'chase'; it.g.perf.feel('mischievous', 1.1) }
      else { this.idle = 0; this.tease = 3.5 }
      this.t = 0; yield dt => this.hunt(dt); const got = this.got as Kid | typeof HAM | null, by = this.it
      if (!got) { // he's wandered off with it
        const k = choose(this.kids), o = choose(this.kids.filter(x => x !== k)); for (const q of this.kids) { q.mode = 'stand'; q.face = () => this.G.player.pos } yield 0.5; yield this.say(k, choose<Says>([['He\u2019s gone HOME with it.', 'disbelief', 'exasperated'], ['HAM! You\u2019re still IT!', 'disbelief', 'point'], ['He\u2019s still it, you know.', 'smug']])) + 0.5; yield this.say(o, choose<Says>([['\u2026You\u2019re it, then.', 'innocent', 'point'], ['Forever?', 'amazement'], ['He\u2019ll be it on MONDAY.', 'smug']])) + 0.5; this.it = k; this.spare = 14; this.about = 0; continue
      }
      this.V0.sound('clap', this.at(got)); this.spare = Math.max(this.spare, got === HAM || by === HAM ? 16 : 5)
      if (by !== HAM) { this.toucher = by; this.touch = 0.45; this.touched.copy(this.at(got)).add(V(0, got === HAM ? 1.0 : 0.7, 0)); by.mode = 'stand'; by.face = () => this.at(got); by.g.perf.feel('delighted', 1.3, 2); if (got !== HAM) this.say(by, [choose(TAGS), 'delighted']) }
      if (got === HAM) {
        const P = this.G.player.perf, d = this.G.diary, first = !d.times('it'); d.did('it'); P.feel('shocked', 1.1, 1.6); P.do('startle'); this.say(by as Kid, ['HAM\u2019S IT!', 'delighted', 'point']); if (first) this.G.ui.shout('Somebody small', 'YOU\u2019RE IT! You have to CATCH one!', '#d9a441'); this.it = HAM; yield 0.9; continue
      }
      got.mode = 'stand'; got.v.multiplyScalar(0.2); got.g.perf.do('recoil', { pri: 4 }); got.g.perf.feel('shocked', 1.2, 1); this.it = got
      if (by === HAM) { const d = this.G.diary; d.did('caught'); const n2 = d.times('caught'); this.G.player.perf.feel('delighted', 1.1, 2); this.G.player.perf.do(choose(['pump', 'tada'] as Gesture[])); yield 0.45; yield this.say(got, n2 === 1 ? ['He GOT me!', 'amazement'] : n2 === 2 ? ['He\u2019s got LEGS!', 'disbelief', 'point'] : n2 === 5 ? ['Are you a PROFESSIONAL?', 'suspicious'] : this.fair()) + 0.2 } else { yield 0.45; if (Math.random() < 0.6) yield this.say(got, this.fair()) + 0.1 }
      if (n % 3 === 0) yield this.breather()
    }
  }
  /** everybody out of puff at once */
  private *breather(): Script {
    const mid = V(); for (const k of this.kids) mid.add(k.p); mid.divideScalar(3); for (const k of this.kids) { k.mode = 'stand'; k.face = () => mid; k.g.perf.after(rnd(0, 0.6), () => { k.g.perf.do('pant', { pri: 3 }); k.g.perf.feel('exhausted', 0.9, 3) }) } yield 2.4; const at = (i: number) => this.kids[i]
    if (this.hi <= 0 && this.near() < 9 && this.G.mode === 'play') { this.hi = 60; const k = choose(this.kids); k.face = () => this.G.player.pos; yield this.say(k, choose<Says>([['HAM! Come and be IT!', 'delighted', 'bigwave'], ['Ham! You\u2019re FAST! Be on MY side!', 'excited', 'beckon'], ['HAM! There aren\u2019t any SIDES!', 'happy', 'bigwave']])) + 0.8 }
    else for (const [i, s, e, g] of this.breath()) { for (const [j, k] of this.kids.entries()) if (j !== i) { k.face = () => at(i).g.face; k.g.look(at(i).g, 2) } yield this.say(at(i), [s, e, g]) + rnd(0.35, 0.7) }
    yield 0.6; const a = choose(this.kids); this.say(a, [choose(['AGAIN!', 'Again again AGAIN!', 'Ready? GO!']), 'excited', 'bounce']); yield 0.7
  }
  /** until somebody's caught, or he goes in for his tea */
  private hunt(dt: number) {
    this.t += dt; const ham = this.ham, it = this.it
    if (it === HAM) {
      const P = this.G.player, d = this.near(); this.idle = Math.hypot(P.vel.x, P.vel.z) < 0.4 ? this.idle + dt : Math.max(0, this.idle - dt * 3); if (d > 12.5 || this.idle > 26 || this.t > 90) return true; if (!ham) return false
      if ((this.tease -= dt) < 0) { this.tease = rnd(4, 7.5); const k = choose(this.kids); if (flat(k.p, ham) > 2.4) { k.g.look(() => P.pos.clone().add(V(0, 1.2, 0)), 1.6); this.say(k, this.idle > 5 ? choose<Says>([['Is he BROKEN?', 'curious', 'tilt'], ['Can\u2019t CATCH me!', 'mischievous', 'bounce'], ['Haaaaam\u2026', 'mischievous', 'beckon'], ['He\u2019s doing a PLAN.', 'suspicious']]) : choose<Says>([['Can\u2019t CATCH me!', 'delighted'], ['NOT ME NOT ME NOT ME!', 'panicked'], ['Get HIM! He\u2019s SLOWER!', 'mischievous', 'point'], ['He\u2019s got BIG FEET! RUN!', 'delighted']])) } }
      if (this.t > 0.8) for (const k of this.kids) if (flat(k.p, ham) < 0.74) { this.got = k; return true } return false
    }
    // whoever's nearest, and not too fickle about it
    if ((this.fickle -= dt) < 0 || !this.prey || (this.prey === HAM && !ham)) { this.fickle = rnd(1.2, 2.6); let b = 1e9; const all: (Kid | typeof HAM)[] = this.kids.filter(k => k !== it); if (ham && this.spare <= 0 && this.about > 2.5) all.push(HAM); for (const k of all) { const p = this.at(k), d = Math.min(flat(p, it.p) * 1.4, Math.abs(wrap(this.ang(p) - this.ang(it.p))) * 3.4) + rnd(1.4) + (k === this.prey ? -1 : 0); if (d < b) { b = d; this.prey = k } } }
    const p = this.at(this.prey!); if (this.t > 0.7 && flat(p, it.p) < (this.prey === HAM ? 0.72 : 0.54)) { this.got = this.prey; return true } return false
  }
  /** legs */
  update(dt: number, c: Ctx) {
    this.T += dt; this.spare -= dt; this.hi -= dt; this.touch -= dt; this.about = this.ham ? this.about + dt : Math.max(0, this.about - dt); this.dir.update(dt); const it = this.it, C = this.C, col = c.col, from = it === HAM ? this.G.player.pos : it.p, me = this.G.player.pos
    for (const k of this.kids) {
      const a = this.ang(k.p), r = flat(k.p, C), tx = Math.cos(a), tz = -Math.sin(a), ox = Math.sin(a), oz = Math.cos(a); let dx = 0, dz = 0, want = 0, face: THREE.Vector3 | null = null
      if (k.mode === 'flee') {
        const d = wrap(a - this.ang(from)), gap = Math.min(flat(k.p, from), Math.abs(d) * 3.4); if (Math.abs(d) > 0.12 && Math.abs(d) < 2.7) k.side = Math.sign(d); const cnt = it !== HAM && it.mode === 'count', pace = gap > 5.2 && !cnt ? 0 : gap > 3.6 ? (cnt ? 2.0 : 1.3) : lerp(3.15, 2.2, smooth(1.2, 3.6, gap)); want = pace * k.quick; const rr = clamp(k.out + Math.sin(this.T * 0.6 + k.out * 9) * 0.45 - r, -1, 1); dx = tx * k.side + ox * rr * 0.8; dz = tz * k.side + oz * rr * 0.8
        if (gap < 1.7 && flat(k.p, from) < 1.9) { const l = flat(k.p, from) || 1; dx += ((k.p.x - from.x) / l) * 0.9; dz += ((k.p.z - from.z) / l) * 0.9 } if (!want) { face = from; if (Math.random() < dt * 0.22 && k.g.e.act.idle) { k.g.perf.do(choose(['bounce', 'bigwave', 'pant'] as Gesture[])) } }
        const scared = gap < 1.5 && !cnt; if (scared !== k.panic) { k.panic = scared; if (scared) { k.g.perf.feel('panicked', 1.1); k.g.perf.do('flail', { pri: 3 }); k.g.look(() => from.clone().add(V(0, 0.8, 0)), 0.6) } else { k.g.perf.stop('flail'); k.g.perf.feel('delighted', 1.1) } }
      } else {
        if (k.panic) { k.panic = false; k.g.perf.stop('flail') }
        if (k.mode === 'chase' && this.prey) { const q = this.at(this.prey), d = wrap(this.ang(q) - a); want = (2.55 + Math.min(this.t * 0.055, 1.0)) * k.quick; if (Math.abs(d) < 0.95) { dx = q.x - k.p.x; dz = q.z - k.p.z } else { const s = Math.abs(d) > 2.8 ? k.side : Math.sign(d); k.side = s; const rr = clamp(2.9 - r, -1, 1); dx = tx * s + ox * rr * 0.7; dz = tz * s + oz * rr * 0.7 } if (k.g.e.act.idle) k.g.perf.focus = q } else face = k.face()
      }
      const l = Math.hypot(dx, dz) || 1, v = k.v, ax = (dx / l) * want, az = (dz / l) * want; v.x = damp(v.x, ax, want ? 6 : 8, dt); v.z = damp(v.z, az, want ? 6 : 8, dt)
      // elbows: nobody stands inside anybody else
      for (const o of this.kids) if (o !== k) { const ex = k.p.x - o.p.x, ez = k.p.z - o.p.z, e = Math.hypot(ex, ez) || 1; if (e < 0.62) { v.x += (ex / e) * (0.62 - e) * 9 * dt * 4; v.z += (ez / e) * (0.62 - e) * 9 * dt * 4 } } { const ex = k.p.x - me.x, ez = k.p.z - me.z, e = Math.hypot(ex, ez) || 1; if (e < 0.6 && Math.abs(me.y - k.p.y) < 1) { k.p.x += (ex / e) * (0.6 - e) * 0.5; k.p.z += (ez / e) * (0.6 - e) * 0.5 } }
      const x0 = k.p.x, z0 = k.p.z; k.p.x += v.x * dt; k.p.z += v.z * dt; col.resolve(k.p, 0.22, 1.0, 0.3); if (dt > 0) { v.x = lerp(v.x, (k.p.x - x0) / dt, 0.4); v.z = lerp(v.z, (k.p.z - z0) / dt, 0.4) } k.p.y = damp(k.p.y, col.ground(k.p.x, k.p.z), 14, dt)
      const sp = Math.hypot(v.x, v.z); if (sp > 0.35) k.yaw = dampAngle(k.yaw, Math.atan2(v.x, v.z), 10, dt); else if (face) k.yaw = dampAngle(k.yaw, Math.atan2(face.x - k.p.x, face.z - k.p.z), 6, dt); const R = k.g.e.root; R.position.copy(k.p); R.rotation.y = k.yaw; k.g.e.speed = sp < 0.12 ? 0 : sp / k.g.e.size
    }
  }
}

// ---------------------------------------------------------------- the upstairs window, both sides
const REPORT: Record<'walk' | 'run' | 'still' | 'jump' | 'under' | 'early' | 'idle' | 'caught', Says[]> = {
  walk: [['He\u2019s WALKING, Marjorie.', 'suspicious'], ['\u2026Yes. With his LEGS.', 'neutral'], ['He\u2019s got no COAT on.', 'disbelief'], ['Number six has come OUT.', 'excited'], ['Left. RIGHT. Left again.', 'concentrating']], run: [['He\u2019s RUNNING. From WHAT?', 'shocked'], ['There he GOES, Marjorie.', 'excited'], ['No running! \u2026He can\u2019t hear me.', 'irritated']], still: [['He\u2019s stopped. I can\u2019t see WHY.', 'suspicious'], ['He\u2019s THINKING. I don\u2019t like it.', 'concern'], ['He\u2019s looking at a PLANT.', 'curious']],
  jump: [['He\u2019s JUMPING. There\u2019s nothing to JUMP.', 'disbelief'], ['Up. And down. And UP.', 'concentrating']], under: [['He\u2019s UNDER me, Marjorie.', 'excited'], ['Other side! OTHER side!', 'panicked']], early: [['He\u2019s got the ORANGE one with him.', 'suspicious'], ['There\u2019s TWO of them now.', 'concern']], idle: [['Nothing yet. I\u2019ll hold.', 'bored'], ['Somebody\u2019s left a gate open. It was ME.', 'embarrassed'], ['It\u2019s very quiet. TOO quiet. \u2026No, it\u2019s fine.', 'suspicious']], caught: [['He\u2019s SEEN me. I\u2019m DUSTING.', 'panicked'], ['Pretend I\u2019m a LAMP, Marjorie.', 'nervous'], ['He can\u2019t see me. I\u2019m behind GLASS.', 'smug']],
}
/** Mrs. Vandersloop walks Gerald up and down the Parade. Her sister stays in and covers the rest */
class Nosy {
  private V0: Voices; private G: Game; private side = 1; private x: number; private z: number; private y0: number; private yaw = Math.PI / 2; private down = new Spring(0, 11, 0.62); private hid = 0; private peep = 0; private stared = 0; private next = 5; private step = 0; private far = 1; private B: Record<string, () => Says>; private W: THREE.Vector3; private last = ''; private lookUp = 0
  constructor(v: Voices, private g: Guest, gate: THREE.Vector3, floor: number) {
    this.V0 = v; this.G = v.G; this.W = gate; this.y0 = floor; this.x = gate.x + 4.35; this.z = gate.z; this.B = Object.fromEntries(Object.entries(REPORT).map(([k, l]) => [k, bag(l)])); const r = V(), l = V(), e = V(), eye = (g.e.act as unknown as { marks: Record<string, { p: THREE.Vector3 }> }).marks.eye?.p ?? V(0.06, 0.1, 0.12)
    g.layer = (_, dt) => {
      this.far = damp(this.far, this.hid <= 0 && this.lookUp <= 0 && flat(this.G.player.pos, gate) > 8.5 ? 1 : 0, 5, dt); const A = g.e.act, k = g.k, up = this.far; e.copy(eye); e.x = 0; e.z += 0.085 * k; if (up > 0.5) g.has('bins', 'head', { at: [0, e.y, e.z] }); else g.has('bins', 'handR', { at: [0, -0.05, 0.03] }); A.mark('eye', -1, r); r.z += 0.05 * k; r.x -= 0.05 * k; g.rest(-1, l); r.lerp(l, 1 - up); A.mark('ear', 1, l); l.x += A.palm * 1.1; l.y -= A.palm * 0.6; g.has('phone', 'handL'); g.hold(r, l); if (up > 0.6) g.e.posture.lean += 5; if (this.lookUp > 0) { g.e.headPitch -= 0.5; g.e.gaze.pitch += 0.2 }
    }
  }
  private what(): keyof typeof REPORT { const P = this.G.player, v = Math.hypot(P.vel.x, P.vel.z), L = this.V0.L, e = L.street.early; if (Math.abs(P.pos.x - this.W.x) < 3.6) return 'under'; if (!P.grounded) return 'jump'; if (!e.away && flat(e.pos, P.pos) < 3.2 && Math.random() < 0.35) return 'early'; return v > 3.4 ? 'run' : v > 0.5 ? 'walk' : 'still' }
  update(dt: number) {
    const G = this.G, P = G.player.pos, g = this.g, D = flat(P, this.W), cam = G.rig.cam, awake = D < 34 && !this.V0.L.shutIn
    // which window
    const s = P.x - this.W.x; if (awake && Math.abs(s) > 1.2) this.side = Math.sign(s); const wx = this.W.x + this.side * 4.35, wz = this.W.z + clamp((P.z - this.W.z) * 0.3, -0.75, 0.75), dx = wx - this.x, dz = (Math.abs(dx) > 1 ? this.W.z : wz) - this.z, going = Math.abs(dx) > 0.12, v = going ? 3.1 : 0.9, l = Math.hypot(dx, dz)
    if (l > 0.02) { const k = Math.min(1, (v * dt) / l); this.x += dx * k; this.z += dz * k } if (going) { const was = Math.floor(this.step); this.step += dt * 5.2; if (Math.floor(this.step) !== was && D < 9) this.V0.sound('stomp', V(this.x, this.y0, this.z)) }
    // it's rude to stare. She'd be the first to say so
    const f = g.face, to = V().subVectors(f, cam.position), d = to.length(), eyes = !going && d < 20 && to.normalize().dot(cam.getWorldDirection(V())) > 0.984 && G.mode === 'play' && this.V0.L.town.through(cam.position, f)
    this.stared = eyes ? this.stared + dt : Math.max(0, this.stared - dt * 2); if (this.stared > 0.5 && this.hid <= 0 && this.peep <= 0 && this.lookUp <= 0) { this.stared = 0; G.diary.did('nosy'); if (Math.random() < 0.3) { this.lookUp = 2.6; g.perf.feel('innocent', 1.2, 2.6); g.perf.do('lookaway') } else { this.hid = rnd(1.5, 2.6); g.perf.feel('shocked', 1.2, 0.6); if (Math.random() < 0.55) g.perf.after(0.7, () => this.V0.say(g, this.B.caught(), 15)); this.next = rnd(6, 10) } }
    this.lookUp -= dt; if (this.hid > 0) { this.hid -= dt; if (this.hid <= 0) this.peep = 1.7 } else if (this.peep > 0) { this.peep -= dt; if (this.stared > 0.45) { this.stared = 0; this.peep = 0; this.hid = rnd(0.9, 1.6) } }
    const low = this.down.step(this.hid > 0 ? 1.15 : this.peep > 0 ? 0.50 : 0, dt), R = g.e.root; this.yaw = dampAngle(this.yaw, going ? Math.atan2(dx, dz) : Math.atan2(P.x - this.x, P.z - this.z), going ? 9 : 5, dt); if (!going) { const y = this.side > 0 ? Math.PI / 2 : -Math.PI / 2; this.yaw = y + clamp(wrap(this.yaw - y), -0.9, 0.9) }
    R.position.set(this.x, this.y0 - low + (going ? Math.abs(Math.sin(this.step * Math.PI)) * 0.06 : 0), this.z); R.rotation.y = this.yaw; R.rotation.z = going ? Math.sin(this.step * Math.PI) * 0.09 : 0; g.e.speed = going ? 0.5 : 0; g.perf.focus = awake ? G.player.a.bonePos('head').add(V(0, 0.1, 0)) : null; g.perf.care = awake && !going ? 1 : 0
    if ((this.next -= dt) < 0 && this.hid <= 0 && awake && D < 15) { const w = this.what(); if (w === this.last && Math.random() < 0.5) { this.next = 2; return } this.last = w; this.next = rnd(7, 12); this.V0.say(g, this.B[w](), 15) } else if (this.next < 0) { this.next = rnd(9, 16); if (D < 26 && !awake) this.V0.say(g, this.B.idle(), 15) }
  }
}

// ---------------------------------------------------------------- the shopping
export class Stroll extends Walker<Extra> {
  constructor(card: Card, public g: Guest, r: number, h: number) { super(card, g.e, r, h) }
  /** the crowd moves their arms and legs. This only moves them */
  update(c: Ctx) { this.near = flat(c.player, this.pos); this.live(c); this.a.speed = this.v < 0.05 ? 0 : this.v / this.a.size; this.sync() }
}
export const CARD = (id: string): Card => ({ id, name: '', colour: '#e8c25a', voice: 220, face: [0, 1] })
/** two arms for the shopping, two for the other shopping, and none left over for the child */
class Errand {
  walk: Stroll; private at = 0; private v = 0; private lag = 1.3; private look = rnd(6, 12); private gaze: THREE.Vector3 | null = null; private p = V(); private yaw = 0; private called = false; private full = true; private side = 1
  constructor(private V0: Voices, private big: Guest, private small: Guest, line: THREE.Vector3[]) {
    const col = V0.L.town.col, path = new Path(line.map(q => [q.x, q.z])).clear(col, 0.46), w = (this.walk = new Stroll(CARD('shopper'), big, 0.34, 1.7)); w.cruise = 0.92; w.start(path, path.len * 0.62); w.dir = 1; w.stops = [{ s: path.len * 0.34, secs: 3 }, { s: path.len * 0.72, secs: 4 }]; w.pos.y = col.ground(w.pos.x, w.pos.z); w.yaw = 0; w.sync(); this.at = w.s - 1.3; path.at(this.at, this.p); this.p.y = col.ground(this.p.x, this.p.z)
    this.load(true); small.has('balloon', 'handR', { level: true, at: [0, -0.04, 0], size: 0.9 }); const r = V(), l = V(); small.layer = g => { g.e.act.mark('high', -1, r); r.x *= 0.7; r.y -= g.e.kind.arm * 0.35; r.z += g.e.kind.arm * 0.2; g.rest(1, l); if (this.gaze) l.set(g.e.kind.arm * 0.3, l.y + g.e.kind.arm * 0.5, g.e.kind.arm * 0.95); g.hold(r, this.gaze || g.e.speed < 0.1 ? l : null) }
  }
  private load(on: boolean) { this.full = on; const g = this.big; g.e.held = []; if (on) { for (const b of ['handL', 'handR', 'bhandL', 'bhandR']) g.has('bag', b, { level: true, at: [0, -0.05, 0] }) } g.e.act.busy.L = g.e.act.busy.R = on }
  update(dt: number, c: Ctx) {
    const w = this.walk, P = w.path, was = w.dir, col = c.col; w.hold = (w.s - this.at) * w.dir > 3.1 || (w.hold && (w.s - this.at) * w.dir > 1.7); w.update(c)
    // home with the shopping; then back, because of the milk
    if (w.dir !== was) { this.load(w.dir > 0); this.V0.say(this.big, w.dir > 0 ? ['Milk. Got the MILK.', 'relief'] : ['\u2026I forgot the milk.', 'exhausted', 'sigh']); this.side = w.dir }
    if (w.hold && !this.called && w.v < 0.1) { this.called = true; const k = this.small.face; this.big.look(k, 2.5); this.big.e.root.rotation.y = w.yaw; this.V0.say(this.big, choose<Says>([['Come ON.', 'exhausted', 'nod'], ['We\u2019ve got FROZEN.', 'concern'], ['Leave it. It LIVES there.', 'exhausted'], ['I\u2019m counting to a HUNDRED.', 'irritated']])); this.small.perf.after(1.9, () => { this.gaze = null; this.V0.say(this.small, choose<Says>([['It LOOKED at me!', 'delighted'], ['Can we KEEP it?', 'excited'], ['I\u2019m COMING!', 'happy'], ['It\u2019s got a little FACE.', 'amazement']])) }) } if (!w.hold) this.called = false
    // the small one. There's a lot to look at, down there
    const gap = (w.s - this.at) * w.dir; if (this.gaze === null && (this.look -= dt) < 0 && gap < 2 && w.v > 0.5) { this.look = rnd(11, 22); const f = forward(this.yaw + (Math.random() < 0.5 ? 1.2 : -1.2)); this.gaze = this.p.clone().add(f.multiplyScalar(1.3)).add(V(0, rnd(0.1, 0.7), 0)); this.small.perf.feel('amazement', 1.1, 5); this.small.look(this.gaze, 6) }
    if (this.gaze && gap > 6) this.gaze = null; const want = this.gaze ? 0 : clamp((gap - this.lag) * 1.6, -0.3, 2.5); this.v = damp(this.v, want, 6, dt); this.at = clamp(this.at + this.v * w.dir * dt, 0, P.len); const q = P.at(this.at), f = P.at(clamp(this.at + w.dir * 0.4, 0, P.len)).sub(q); q.x += f.z * 0.4 * this.side * w.dir; q.z -= f.x * 0.4 * this.side * w.dir; q.y = damp(this.p.y || col.ground(q.x, q.z), col.ground(q.x, q.z), 12, dt); this.p.copy(q)
    const e = this.small.e, y = this.gaze ? Math.atan2(this.gaze.x - q.x, this.gaze.z - q.z) : Math.hypot(f.x, f.z) > 1e-3 ? Math.atan2(f.x, f.z) : this.yaw; this.yaw = dampAngle(this.yaw, y, 7, dt); e.root.position.copy(q); e.root.rotation.y = this.yaw; e.speed = Math.abs(this.v) < 0.08 ? 0 : Math.abs(this.v) / e.size; if (this.gaze) { e.posture.lean += 14 }
  }
}

// ---------------------------------------------------------------- up at the stop
/** there'll be another one along. There always is; he's missed all of them */
class Missed {
  private here = false; private dir = new Director(); private low = 0; private paper: Layer = reads('paper')
  constructor(private V0: Voices, private g: Guest) { const l = V(), r = V(); g.layer = (q, dt) => { if (this.low <= 0) this.paper(q, dt); else { g.e.act.mark('front', 1, l); l.x = 0; l.y -= g.e.kind.arm * 0.95; l.z *= 0.8; g.has('paper', 'chest', { at: [0, l.y, l.z], turn: [1.0, 0, 0] }); const w = 0.24 * g.k; g.hold(r.set(-w, l.y + 0.06, l.z + 0.05), l.clone().setX(w).setY(l.y + 0.06)) } } }
  private *gone(at: () => THREE.Vector3): Script {
    const g = this.g, me = () => { const P = this.V0.G.player; return P.pos.distanceTo(g.face) < 6 ? P.a.bonePos('head') : null }; yield 1.6; this.low = 1; g.look(at, 1.8); g.perf.feel('confused', 1, 2.2); yield 1.5; if (me()) g.look(me, 2.6); yield this.V0.say(g, choose<Says>([['\u2026Was that the THREE?', 'confused'], ['Was that ONE?', 'curious'], ['Did something just GO?', 'suspicious']]), 17) + 1; g.perf.feel('disappointed', 1, 2); g.perf.do('sigh'); yield 1.5; yield this.V0.say(g, choose<Says>([['There\u2019ll be another one.', 'neutral'], ['I wasn\u2019t in a hurry.', 'proud'], ['It\u2019s a good crossword, though.', 'relaxed'], ['That\u2019s four today.', 'sad']]), 17) + 0.6; this.low = 0; g.perf.unlook()
  }
  update(dt: number) { const T = this.V0.L.tram, h = !!T?.here; if (this.here && !h) void this.dir.run('gone', this.gone(() => T!.g.position.clone())); this.here = h; this.dir.update(dt) }
}

/** all of them, and when to bother */
export class Outdoors {
  it: It | null = null; nosy: Nosy | null = null; errand: Errand | null = null; missed: Missed | null = null; all: Record<string, Guest> = {}; private G: Game; private L: Perigee; private sets: { who: Guest[]; at: () => THREE.Vector3; far: number }[] = []
  constructor(G: Game, L: Perigee) { this.G = G; this.L = L }
  async load() {
    const { G, L } = this, T = L.town, A = T.data.anchors as Record<string, unknown>, v = new Voices(G, L); if (!A.middle || !A.gatehouse) return this; for (const [k, p] of Object.entries(OUT)) { const g = (this.all[k] = await cast(p)); L.crowd.join(g.e); g.e.shown = false } const a = this.all
    this.it = new It(v, [a.hoops, a.fluff, a.puff], T.at('middle')); this.sets.push({ who: [a.hoops, a.fluff, a.puff], at: () => T.at('middle'), far: 44 })
    { const g = T.at('gatehouse'); this.nosy = new Nosy(v, a.sister, g, g.y + 3.68); a.sister.e.shade = false; this.sets.push({ who: [a.sister], at: () => g, far: 46 }) }
    { const s = L.lanes, line = s.beside(1, 41, 0.62); this.errand = new Errand(v, a.shopper, a.dawdler, line); T.col.solids.push(this.errand.walk.solid); this.sets.push({ who: [a.shopper, a.dawdler], at: () => this.errand!.walk.pos, far: 46 }) }
    if (L.tram) { const h = T.at('halt'), y = T.yaw('halt'), f = forward(y), r = V(Math.cos(y), 0, -Math.sin(y)), g = a.halt; g.e.root.position.copy(h).addScaledVector(r, 1.15).addScaledVector(f, 0.70); g.e.root.rotation.y = y + Math.PI * 0; g.e.perch(0.52); this.missed = new Missed(v, g); this.sets.push({ who: [g], at: () => g.e.root.position, far: 40 }) } return this
  }
  movers() { return this.errand ? [{ p: this.errand.walk.pos, r: 0.36 }] : [] }
  update(dt: number, c: Ctx) {
    const eye = this.G.rig.cam.position, shut = this.L.shutIn || !!this.G.karts?.race; if (this.errand) this.errand.walk.solid.off = shut; for (const s of this.sets) { const on = !shut && eye.distanceTo(s.at()) < s.far; for (const g of s.who) g.e.shown = on }
    if (this.it && this.all.hoops.e.shown) this.it.update(dt, c); if (this.nosy && this.all.sister.e.shown) this.nosy.update(dt); this.errand?.update(dt, c); this.missed?.update(dt)
  }
}
