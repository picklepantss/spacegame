/**
 * Off out.
 * Nine of them live at number ten, with a machine that was built to stand under hot dishes. Several times a day, all of them go out.
 * Nobody on the lane has ever seen it happen.
 */
import * as THREE from 'three'
import type { Gesture } from '../acting/clips'
import type { Script } from '../acting/director'
import type { Emotion } from '../acting/expressions'
import { flat, forward } from '../core/bits'
import { clamp, damp, dampAngle, rnd, Spring, wrap } from '../core/math'
import type { Incident } from '../life/incidents'
import type { Guest, Voice } from '../life/party'
import type { Collide } from '../world/collide'
import { Bot } from '../world/robots'
import type { Street } from './street'

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z)

/** somebody who's come down from supper */
class Goer {
  readonly p = V(); yaw = 0; /** what they're facing when they've got to wherever it was */ face: (() => THREE.Vector3) | null = null; private v = V(); private route: THREE.Vector3[] = []; private pace = 1; /** feet, going up and down on the spot */ hop = 0; private T = 0
  constructor(readonly g: Guest, readonly r: number, private ground: (p: THREE.Vector3) => number) {}
  put(p: THREE.Vector3, yaw: number) { this.p.copy(p); this.yaw = yaw; this.v.set(0, 0, 0); this.route = []; this.p.y = this.ground(p); this.g.e.shown = true; this.write(); return this }
  /** there, by way of these. True once they've arrived */
  go(pace: number, ...route: THREE.Vector3[]) { this.pace = pace; this.route = route.map(q => q.clone()); let t = 0; return (dt: number) => (t += dt) > 9 || !this.route.length }
  get going() { return this.route.length > 0 }
  update(dt: number) {
    const to = this.route[0], last = this.route.length === 1, d = V(); let want = 0; this.T += dt; if (to) { d.subVectors(to, this.p).setY(0); const l = d.length(); if (l < (last ? 0.07 : 0.28)) this.route.shift(); else { d.divideScalar(l); want = last ? Math.min(this.pace, 0.3 + l * 2.6) : this.pace } }
    const k = 1 - Math.exp(-(want ? 8 : 12) * dt); this.v.x += (d.x * want - this.v.x) * k; this.v.z += (d.z * want - this.v.z) * k; this.p.addScaledVector(this.v, dt); this.p.y = damp(this.p.y, this.ground(this.p), 14, dt)
    const s = Math.hypot(this.v.x, this.v.z), f = this.face?.(), y = to && s > 0.2 ? Math.atan2(this.v.x, this.v.z) : f && flat(f, this.p) > 0.05 ? Math.atan2(f.x - this.p.x, f.z - this.p.z) : this.yaw; this.yaw = dampAngle(this.yaw, y, to ? 11 : 7, dt); this.g.e.speed = this.hop ? 0 : s / this.g.e.size; this.write()
  }
  private write() { const r = this.g.e.root; r.position.copy(this.p); r.rotation.y = this.yaw }
}

/** Trivet. He was built to stand under hot dishes, and he's very good at it. In between, he's where the coats go */
class Trivet {
  readonly a = new Bot(); readonly p = V(); yaw = 0; ready = false; /** what he's got his eye on */ look: (() => THREE.Vector3) | null = null; /** how far up he's reaching */ up = 0; /** and how far forward */ fwd = 0; private route: THREE.Vector3[] = []; private pace = 0.8; private v = 0; private T = rnd(9); private tip = new Spring(0, 8, 0.24); private roll = new Spring(0, 7, 0.2); private upS = new Spring(0, 9, 0.45); private fwdS = new Spring(0, 7, 0.5); private off = { x: 0, y: 0 }; private hat0 = V(); private arm0 = V(); /** can see where he's going, more or less */ sure = false; /** somebody's gone past him rather fast */ whirl = 0
  async load() { await this.a.load('trivet'); this.hat0.copy(this.a.bones.hat.position); this.arm0.copy(this.a.bones.arm.position); this.a.root.visible = false; this.ready = true; return this }
  get out() { return this.a.root.visible }
  put(p: THREE.Vector3, yaw: number) { this.p.copy(p); this.yaw = yaw; this.v = 0; this.route = []; this.up = this.fwd = 0; this.upS.x = this.upS.v = this.fwdS.x = this.fwdS.v = 0; this.look = null; this.sure = false; this.whirl = 0; this.a.root.visible = true }
  gone() { this.a.root.visible = false; this.route = [] }
  go(pace: number, ...route: THREE.Vector3[]) { this.pace = pace; this.route = route.map(q => q.clone()); let t = 0; return (dt: number) => (t += dt) > 12 || !this.route.length }
  head() { return this.p.clone().setY(this.p.y + 1.18 + this.upS.x * 0.3) }
  /** into something. He's used to it */
  bump(k = 1) { this.v = -0.5 * k; this.tip.v += 3.6 * k; this.roll.v += rnd(-2, 2) * k; this.a.hop.v -= 1.6 * k }
  jump(k = 1) { this.a.hop.v += 3 * k; this.tip.v -= 2 * k }
  update(dt: number, ground: (p: THREE.Vector3) => number) {
    if (!this.out) return; this.T += dt; const a = this.a, B = a.bones, T = this.T, to = this.route[0], last = this.route.length === 1; let want = 0, y = this.yaw
    if (to) { const l = flat(to, this.p); if (l < (last ? 0.07 : 0.25)) this.route.shift(); else { want = last ? Math.min(this.pace, 0.2 + l * 2) : this.pace; y = Math.atan2(to.x - this.p.x, to.z - this.p.z) + (this.sure ? 0.10 : 0.62) * Math.sin(T * 2.3) * clamp(l - 0.35, 0, 1) } } else if (this.look && !this.up) { const q = this.look(); y = Math.atan2(q.x - this.p.x, q.z - this.p.z) }
    const y0 = this.yaw, off = Math.abs(wrap(y - this.yaw)), spun = Math.abs(this.whirl) > 1.4; this.yaw = spun ? this.yaw + this.whirl * dt : dampAngle(this.yaw, y, to ? 4.5 : 2.4, dt); this.whirl *= Math.exp(-1.9 * dt); const was = this.v; this.v = damp(this.v, !spun && off > 1.1 ? 0 : want, 6, dt); const h = spun && to ? Math.atan2(to.x - this.p.x, to.z - this.p.z) : this.yaw; this.p.x += Math.sin(h) * this.v * dt; this.p.z += Math.cos(h) * this.v * dt; this.p.y = damp(this.p.y, ground(this.p), 14, dt)
    // eight stone of wool, on wheels
    const acc = dt > 0 ? (this.v - was) / dt : 0, turn = dt > 0 ? wrap(this.yaw - y0) / dt : 0, tip = this.tip.step(clamp(-acc * 0.028, -0.2, 0.2) + Math.sin(T * 7.5) * 0.012 * Math.min(1, Math.abs(this.v)), dt), roll = this.roll.step(clamp(turn * this.v * 0.06, -0.16, 0.16) + Math.sin(T * 5.1) * 0.03 * Math.min(1, Math.abs(this.v)), dt)
    const fw = this.fwdS.step(this.fwd, dt); a.root.position.set(this.p.x + Math.sin(this.yaw) * fw, this.p.y, this.p.z + Math.cos(this.yaw) * fw); a.root.rotation.y = this.yaw; a.speed = Math.abs(this.v) + Math.abs(this.fwdS.v); a.update(dt); B.pile.rotation.set(tip, Math.sin(T * 1.3) * 0.02, roll); B.scarf.rotation.set(clamp(this.v * 0.35, 0, 0.4) + clamp(Math.abs(this.whirl) * 0.16, 0, 1.15) + tip * 0.8, 0, Math.sin(T * 3.1) * 0.10 * Math.min(1, this.v) + roll)
    // an eye, between a sleeve and a button
    { let ey = 0, ep = 0; const q = this.look?.(); if (q) { const dx = q.x - this.p.x, dz = q.z - this.p.z; ey = clamp(wrap(Math.atan2(dx, dz) - this.yaw), -0.62, 0.62); ep = clamp(-Math.atan2(q.y - this.p.y - 0.4, Math.max(0.3, Math.hypot(dx, dz))), -0.6, 0.3) } this.off.x = damp(this.off.x, ey, 9, dt); this.off.y = damp(this.off.y, ep, 9, dt); B.sock.rotation.set(this.off.y, this.off.x, 0, 'YXZ') }
    // up it comes, and brings the hat with it
    const u = Math.max(0, this.upS.step(this.up, dt)), arm = -0.72 + u * 0.72, lift = Math.max(0, 0.55 + arm), flat_ = clamp((fw - 0.16) / 0.10, 0, 1) * Math.min(1, lift * 5); B.hat.scale.set(1 + 0.10 * flat_, 1 + 0.14 * flat_, 1 - 0.42 * flat_); B.arm.position.set(this.arm0.x, this.arm0.y + arm, this.arm0.z); B.arm.visible = u > 0.03; B.hat.position.set(this.hat0.x, this.hat0.y + lift, this.hat0.z); B.hat.rotation.set(Math.sin(T * 9) * 0.07 * Math.min(1, lift * 6), 0, Math.sin(T * 6.3) * 0.12 * Math.min(1, lift * 6)); B.arm.rotation.z = Math.sin(T * 6.3) * 0.02 * u
  }
}

type Says = [string, Emotion?, Gesture?]
/** what the smallest one went back for */
interface Trip { cry: string; who: string; brings: 'pea' | 'fork'; talk: [who: 'mum' | 'dot', ...Says][] }
const TRIPS: Trip[] = [
  { cry: 'WAIT! I forgot BRIAN!', who: 'Who\u2019s BRIAN?', brings: 'pea', talk: [['dot', 'THIS is Brian.', 'proud'], ['mum', '\u2026That\u2019s a PEA.', 'disbelief'], ['dot', 'He\u2019s never been OUT.', 'sad'], ['mum', '\u2026Has he got a COAT?', 'affection']] },
  { cry: 'WAIT! Brian wants his MUM!', who: 'Whose mum?', brings: 'pea', talk: [['dot', 'She WORRIES.', 'concern'], ['mum', '\u2026That\u2019s another pea.', 'suspicious'], ['dot', 'She says he\u2019ll catch COLD.', 'concern'], ['mum', '\u2026She\u2019s RIGHT, you know. Coats!', 'affection']] },
  { cry: 'WAIT! I left BRIAN!', who: 'Not the PEA.', brings: 'fork', talk: [['mum', 'Where\u2019s Brian?', 'curious'], ['dot', '\u2026He\u2019s INSIDE.', 'innocent'], ['mum', 'Inside WHERE?', 'suspicious'], ['dot', '\u2026INSIDE.', 'guilty', 'bellyrub'], ['mum', '\u2026Has he got a COAT?', 'concern']] },
]
const NOT_READY = ['You\u2019ve got ONE shoe on.', 'That\u2019s one shoe, Dennis.', 'Where\u2019s your OTHER shoe?'], GOOD_ONE = ['It\u2019s the GOOD one.', 'I only use the one.', 'It\u2019s still in the BATH.']

/** things that only happen at a house with a hall you can see into */
export function off(S: Street): Incident[] {
  const { g: G, L, bonds: B } = S, T = L.town; if (!('hall10' in T.data.anchors)) return []
  const A = T.autos.get('front10')!, D = A.p, f = forward(A.yaw), l = V(Math.cos(A.yaw), 0, -Math.sin(A.yaw)), col: Collide = T.col, low = T.at('hall10').y, bell = T.at('bell10')
  /** this far out of the door, and this far to the left of somebody coming out of it */
  const at = (out: number, side = 0) => D.clone().addScaledVector(f, out).addScaledVector(l, side), deep = (p: THREE.Vector3) => (p.x - D.x) * f.x + (p.z - D.z) * f.z, ground = (p: THREE.Vector3) => (deep(p) < 0.55 ? low : col.ground(p.x, p.z)), over = V(D.x, D.y + 2.62, D.z).addScaledVector(f, 0.3), inside = at(-1.1)
  const trivet = new Trivet(); void trivet.load().then(t => L.g.add(t.a.root)); let cast: Goer[] = [], on = false, keep = false, lean: Goer | null = null, pushes = 0, stuck = false, rung = false, greeted = 0
  const you = () => S.you.pos, near = () => flat(you(), at(1.6)), loud = (p: THREE.Vector3) => !S.quiet && p.distanceTo(you()) < 17
  /** said by somebody. If they're still indoors, it comes through the door */
  const voice = (k: object, v: Voice, face: (() => THREE.Vector3) | null, s: string, secs: number) => { const q = face?.(), p = q ?? inside; if (!loud(p)) return; G.ui.bark(k, () => (face ? face().add(V(0, 0.46, 0)) : over.clone()), s, secs + 1.0); G.sound.blip(v.hz, v.wave, p.clone().setY(low + 1.4)) }
  const say = (w: Goer, s: string, e?: Emotion, act?: Gesture, k = 1) => { const secs = 0.42 + s.length * 0.050, P = w.g.perf, e_ = w.g.e; P.say(s, e, k); if (act) P.brief(act, { pri: 3 }); e_.talking = secs; P.after(secs, () => P.hush()); voice(w, w.g.voice, e_.shown && deep(w.p) > -0.5 ? () => w.g.face.clone() : null, s, secs); return secs }
  const DAD = { hz: 120, wave: 'sawtooth' as OscillatorType }, dad = (s: string) => { const secs = 0.42 + s.length * 0.050; voice(DAD, DAD, null, s, secs); return secs }
  /** doors have their own reasons. Nobody's going to stand there all day */ const till = (f: () => boolean, max = 2.6) => { let t = 0; return (dt: number) => (t += dt) > max || f() }
  const nope = () => { S.sound('land', bell); }, beep = (s = '\u2026Beep.') => { trivet.a.talking = 0.4; voice(trivet, { hz: 760 }, () => trivet.head(), s, 1.1); return 0.5 }
  const toChest = (g: Guest, p: THREE.Vector3) => { const c = g.e.bones.chest; c.updateWorldMatrix(true, false); return c.worldToLocal(p.clone()) }, face = (w: Goer) => () => w.g.face.clone()
  /** the door's a very patient door, but it's got other people to think about */
  const edge = () => at(0.10, -0.75 * clamp(A.open, 0, 1) + 0.02).setY(low + 1.12)

  S.always(({ dt }) => {
    if (!on) return; if (keep) A.hold = Math.max(A.hold, 0.3); for (const c of cast) if (c.g.e.shown) c.update(dt); trivet.update(dt, ground)
    if (lean && !keep && A.open < 0.80 && A.want === 0) { A.hold = 0.55; pushes++; S.sound('thud', edge()); lean.g.perf.feel(pushes > 2 ? 'irritated' : 'concentrating', 1); if (pushes % 2 === 0) lean.g.perf.do('sigh', { pri: 3 }) }
    S.afoot = [...cast.filter(c => c.g.e.shown && deep(c.p) > -0.3).map(c => ({ p: c.p, r: c.r })), ...(trivet.out && deep(trivet.p) > -0.2 ? [{ p: trivet.p, r: 0.36 }] : [])]
  })
  let bellSpot = false
  /** the ordinary bell stops being the thing to press, and his turns up */
  const spots = () => { if (bellSpot) return; bellSpot = true; const s = L.spots.find(q => q.id === 'door10'); if (s) { const was = s.on; s.on = () => !on && (was?.() ?? true) } S.spot({ id: 'trivet', kind: 'use', verb: 'Ring for him', r: 1.7, first: true, at: () => bell.clone(), on: () => stuck, act: async () => { if (!stuck) return; stuck = false; G.face(bell); G.player.play('reach', 0.7); G.sound.bell(bell); A.lamp?.say('ring', 4); await G.wait(0.5); rung = true } }) }

  function* play(): Script {
    const n = B.note('off out'), [gm, gd, gs] = L.folk.borrow('supper.mum', 'supper.3', 'supper.5'); if (!gs || !trivet.ready) { L.folk.giveBack(...[gm, gd, gs].filter(Boolean)); return }
    const mum = new Goer(gm, 0.34, ground), dennis = new Goer(gd, 0.24, ground), dot = new Goer(gs, 0.22, ground), all = [mum, dennis, dot], trip = TRIPS[n <= TRIPS.length ? n - 1 : Math.floor(rnd(TRIPS.length))], M = gm.perf, N = gd.perf, O = gs.perf, home = Math.atan2(-f.x, -f.z), away = Math.atan2(f.x, f.z); cast = all; on = true; keep = stuck = rung = false; pushes = 0; lean = null; spots(); L.robots.doorstep(10, true)
    // what hands are up to
    let pat = 0, patW = 0, handW = 0, cnt = 0, cntW = 0, brian = 0, brianW = 0; const r = V(), q = V(), lh = V()
    gm.has('bag', 'handL', { level: true, at: [0, -0.05, 0] }); gm.layer = (g, dt) => { patW = damp(patW, pat, 9, dt); handW = damp(handW, lean ? 1 : 0, 8, dt); if (patW > 0.03) { r.copy(trivet.p).setY(trivet.p.y + 1.07 + 0.05 * Math.sin(g.T * 13)); g.hold(toChest(g, r), null); g.e.reach.R!.w = patW } else if (handW > 0.03) { lh.copy(edge()); cntW = damp(cntW, cnt, 12, dt); g.e.act.mark('hip', -1, r); g.e.act.mark('high', -1, q); q.x *= 0.7; r.lerp(q, cntW); g.hold(r, toChest(g, lh)); g.e.reach.L!.w = g.e.reach.R!.w = handW } }
    gs.layer = (g, dt) => { brianW = damp(brianW, brian, 7, dt); if (brianW > 0.03) { g.e.act.mark('high', -1, q); q.x *= 0.6; q.z += g.e.kind.arm * 0.35; q.y -= g.e.kind.arm * (0.10 + 0.05 * Math.sin(g.T * 5)); g.hold(q.clone(), null); g.e.reach.R!.w = brianW } }
    gd.has('boot', 'footL', { at: [0, -0.05, -0.16], turn: [-Math.PI / 2, 0, 0], size: 0.72 })
    const greet = function* (): Script { if (greeted > 0 || near() > 5.5 || S.quiet) return; greeted = 1; const was = mum.face; mum.face = S.yourHead; gm.look(S.yourHead, 3); yield 0.35; yield say(mum, n === 1 ? 'Hello, Ham love! We\u2019re just off.' : 'Hello, Ham love! Just off OUT.', 'delighted', 'wave') + 0.2; dennis.face = S.yourHead; yield say(dennis, n === 1 ? 'We\u2019ve been just off since TUESDAY.' : 'It\u2019s going QUITE well.', 'bored') + 0.4; mum.face = was; dennis.face = face(mum) }
    greeted = 0
    try {
      yield say(mum, 'COATS!') + 0.3; yield say(dennis, 'I\u2019ve GOT my coat!') + 0.25; yield say(mum, 'SHOES!') + 0.5
      // one of them's ready
      keep = true; yield till(() => A.open > 0.5); mum.put(at(-1.5, 0.1), away); M.feel('happy', 1); yield mum.go(1.5, at(-0.4, -0.05), at(0.75, -0.30), at(1.05, -1.00)); keep = false; yield say(mum, 'Right! That\u2019s EVERYBODY.', 'proud', 'clap'); yield till(() => A.open < 0.05); yield 0.45; M.blink(0.4); yield 0.35; mum.face = () => D; M.feel('confused', 1); yield 0.9; yield say(mum, '\u2026Where\u2019s everybody?', 'confused', 'palms') + 0.4
      // one of them's nearly ready
      keep = true; yield till(() => A.open > 0.6); dennis.put(at(-1.3, 0.15), away); dennis.hop = 1; N.do('shoehop', { pri: 5 }); N.feel('concentrating', 1); const go = dennis.go(0.92, at(-0.2, 0.1), at(0.7, 0.35), at(1.25, 1.05)); let puff = 0, said = 0; yield dt => { if ((puff -= dt) < 0) { puff = 0.48; S.sound('land', dennis.p) } if (!said && deep(dennis.p) > 0.5) { said = 1; keep = false; say(dennis, 'I\u2019m READY!', 'proud') } return go(dt) }
      dennis.hop = 0; N.stop(); dennis.face = face(mum); mum.face = face(dennis); gm.look(() => dennis.p.clone().add(V(0, 0.1, 0)), 1.6); yield 0.9; yield say(mum, NOT_READY[(n - 1) % 3], 'disbelief') + 0.25; N.feel('proud', 1); yield say(dennis, GOOD_ONE[(n - 1) % 3], 'proud') + 0.3; M.blink(0.6); M.do('sigh', { pri: 3 }); yield 0.9
      yield* greet()
      // and one of them's only here for the coats
      keep = true; yield till(() => A.open > 0.5); trivet.put(at(-1.4, 0.2), away); const roll = trivet.go(0.95, at(0.45, 0.05), at(1.05, -0.38)); let hit = false; yield dt => { if (deep(trivet.p) > 0.6) keep = false; hit = flat(trivet.p, mum.p) < 0.76; return hit || roll(dt) }; trivet.go(0, trivet.p); trivet.bump(); S.sound('box', trivet.p); M.do('recoil', { size: 0.4, pri: 3 }); yield 0.5; pat = 1; yield 0.4; M.feel('proud', 1); yield say(mum, 'There. DENNIS has got his coat on.', 'proud') + 0.25; gd.look(() => trivet.head(), 1.2); yield 0.5; gd.look(gm, 3); yield say(dennis, 'I\u2019M Dennis.', 'disbelief') + 0.35; M.feel('confused', 1); gm.look(gd, 0.9); yield 0.7; trivet.look = face(mum); gm.look(() => trivet.head(), 3); yield 0.7; yield beep() + 0.55; pat = 0; yield say(mum, '\u2026Well. SOMEBODY\u2019S ready.', 'relief') + 0.3
      // and one of them's very ready indeed
      keep = true; yield till(() => A.open > 0.6); dot.put(at(-1.5, -0.1), away); O.feel('excited', 1.2); const run = dot.go(3.0, at(0, 0.24), at(1.0, 0.42), at(3.0, 0.35)); say(dot, 'I\u2019m FIRST!', 'delighted'); gm.look(gs, 2.5); gd.look(gs, 2.5); let spun = false; yield dt => { if (!spun && deep(dot.p) > 0.55) { spun = true; trivet.look = null; trivet.whirl = 13; trivet.go(1.5, at(2.05, -0.98)); trivet.jump(0.7); S.sound('wind', trivet.p) } return run(dt) }; keep = false; yield 0.35; O.feel('shocked', 1.2); O.do('startle', { pri: 4 }); yield 0.45; dot.face = face(mum); yield say(dot, trip.cry, 'panicked') * 0.7; keep = true; yield dot.go(3.4, at(1.7, 0.35), at(0, 0.2), at(-1.6, 0.3)); gs.e.shown = false
      gd.look(gm, 3); gm.look(gd, 2.4); mum.face = face(dennis); yield say(mum, trip.who, 'confused') + 0.1; N.do('shrug', { pri: 3 }); yield 0.9
      // it's got other people to think about
      mum.face = null; yield mum.go(1.3, at(1.0, -0.62), at(0.60, -0.36)); mum.face = () => at(-3, 0.1); keep = false; lean = mum; const tap = M.do('tap', { pri: 2 }); gm.look(() => at(-3, 0.2).setY(low + 1.2), 20); let t = 0; yield dt => (t += dt) > 1.1; yield say(mum, 'Quick, then! I\u2019m COUNTING!', 'irritated', 'nod') + 0.5; cnt = 1; yield say(mum, 'One\u2026', 'irritated', 'nod') + 0.1; cnt = 0; yield 0.45; cnt = 1; yield say(mum, 'Two\u2026', 'irritated', 'nod') + 0.1; cnt = 0; yield 0.65; cnt = 1; trivet.look = near() < 8 ? S.yourHead : face(mum); yield say(mum, '\u2026Two and a HALF\u2026', 'exhausted', 'nod') + 0.1; cnt = 0; yield 0.5
      tap.stop(); dot.put(at(-1.6, 0.35), away); gs.has(trip.brings, 'handR'); brian = 1; O.feel(trip.brings === 'pea' ? 'proud' : 'innocent', 1); S.sound('hooray', at(-0.6)); yield dot.go(2.2, at(-0.2, 0.30), at(0.9, 0.34), at(1.55, 0.38)); lean = null; M.unlook(); mum.face = face(dot); dot.face = face(mum); yield mum.go(1.0, at(1.12, -0.66)); gm.look(gs, 14); gd.look(() => dot.g.face.clone().add(V(0, 0.4, 0)), 8); trivet.look = face(dot); yield 0.4
      for (const [who, s, e, act] of trip.talk) yield say(who === 'mum' ? mum : dot, s, e, act) + 0.45
      // THE question
      yield 0.3; yield dad('Has anybody seen the COATS?') + 0.25; M.unlook(); N.unlook(); O.unlook(); for (const p of [M, N, O]) { p.feel('realisation', 1); p.blink(0.2) } trivet.look = null; yield 0.9; gm.look(gd, 1.1); yield 0.35; gd.look(gs, 1.2); yield 0.35; gs.look(gm, 1.2); trivet.look = () => at(3, -3); yield 0.45; trivet.look = () => at(3, 3); yield 0.45; trivet.look = () => trivet.p.clone().add(f).add(V(0, 3, 0)); yield 0.7; yield beep('\u2026Beep?') + 0.3
      keep = true; yield say(mum, 'Back IN! EVERYBODY back in!', 'panicked', 'point') * 0.55; brian = 0; dot.go(3.2, at(0.6, 0.2), at(-0.8, 0.2), at(-1.8, 0.4)); yield 0.35; dennis.go(2.6, at(0.7, 0.25), at(-0.8, 0.1), at(-1.8, -0.3)); trivet.look = face(dennis); yield 0.75; say(dennis, 'But I\u2019m READY!', 'disbelief'); yield mum.go(2.0, at(0.5, -0.05), at(-1.3, 0)); keep = false; A.hold = 0; trivet.look = null; for (const c of all) c.g.e.shown = false
      // nearly
      trivet.sure = true; const late = trivet.go(0.9, at(1.15, 0), at(0.10, 0)); yield dt => late(dt) || (A.open < 0.55 && deep(trivet.p) < 0.56); trivet.go(0, trivet.p); yield till(() => A.open < 0.03); trivet.bump(0.8); S.sound('box', trivet.p); trivet.a.happy = 0; yield 0.7
      yield say(mum, 'They were on the HOOKS!') + 0.3; yield say(dennis, 'They\u2019re not ON the hooks!') + 0.3; yield dad('Well, who had them LAST?') + 0.6; trivet.look = near() < 7 ? S.yourHead : () => at(3, -1).setY(low + 1); yield 1.2; yield beep() + 0.9
      // the bell was put up by somebody tall
      const by = bell.clone().addScaledVector(f, 0.52).setY(0); trivet.look = null; yield trivet.go(0.8, at(0.95, 0.5), by); trivet.look = () => bell; yield 0.8; stuck = true; let wait = 0, tries = 0; const long = () => (near() < 4 ? 27 : 14), done = () => rung || wait > long(), beat = (secs: number) => { let t = 0; return (dt: number) => { t += dt; wait += dt; return t > secs || done() } }
      while (!done()) { // up it goes, hat and all. Press. Nothing. It's a very soft hat
        trivet.look = () => bell; yield beat(tries ? 1.1 : 0.1); if (done()) break; trivet.up = 0.80 + rnd(0.05); S.sound('wind', trivet.p); yield beat(1.0); if (done()) break
        trivet.fwd = 0.25; yield beat(0.45); nope(); yield beat(tries ? 0.7 : 1.1); if (done()) break
        if (tries % 2) { for (let i = 0; i < 2 && !done(); i++) { trivet.fwd = 0.12; yield beat(0.28); trivet.fwd = 0.25; yield beat(0.28); nope() } yield beat(0.6); if (done()) break }
        trivet.fwd = 0; yield beat(0.4); trivet.up = 0; yield beat(0.5); S.sound('land', trivet.p); trivet.look = near() < 7 ? S.yourHead : () => bell; yield beat(0.6); if (!done() && tries++ % 2 === 0) beep(); yield beat(1.5)
      }
      stuck = false; trivet.up = trivet.fwd = 0; const door = at(1.0, 0.05)
      if (rung) { // somebody pressed it for him
        G.diary.did('trivet'); trivet.look = S.yourHead; trivet.jump(0.6); yield 0.5; yield say(mum, 'I\u2019ll GET it!') + 0.1; keep = true; yield till(() => A.open > 0.5); mum.put(at(-1.3, -0.15), away); dennis.put(at(-1.75, 0.55), away); dot.put(at(-1.55, -0.70), away); mum.face = dennis.face = dot.face = () => trivet.p; yield mum.go(1.4, at(-0.35, -0.42)); M.feel('shocked', 1); gm.look(() => trivet.head(), 4); yield say(mum, 'TRIVET! What are you doing out HERE?', 'shocked', 'palms') + 0.15
      } else { keep = true; yield till(() => A.open > 0.5); dennis.put(at(-1.75, 0.55), away); dot.put(at(-1.2, 0.1), away); dot.face = dennis.face = () => trivet.p; yield dot.go(1.6, at(0.35, -0.15)); O.feel('shocked', 1); yield say(dot, 'MUM! Trivet\u2019s got OUT!', 'shocked', 'point') + 0.2; yield say(mum, 'Bring him IN! He\u2019ll catch COLD!') + 0.1; mum.put(at(-1.5, -0.5), away); mum.face = () => trivet.p; dot.go(1.4, at(-1.3, -0.75)) }
      trivet.look = null; yield trivet.go(1.15, door, at(-0.55, 0.12)); trivet.look = face(mum); yield 0.35; for (const [i, c] of all.entries()) { c.g.perf.feel('realisation', 1.1); c.g.look(() => trivet.head(), 4); c.g.perf.blink(0.15 + i * 0.05) } yield 0.8; for (const c of all) { c.g.perf.feel('delighted', 1.3); c.g.perf.do(c === mum ? 'clap' : 'bounce', { pri: 4 }) } say(dot, 'The COATS!', 'delighted'); say(mum, 'The COATS!', 'delighted'); S.sound('hooray', at(-0.6)); trivet.jump(); yield 1.6
      for (const c of all) c.g.perf.stop(); if (n % 2) { gd.look(gm, 5); yield say(dennis, 'There\u2019s nine of us. There\u2019s TEN coats.', 'suspicious') + 0.35; gm.look(gd, 1.6); M.feel('affection', 1); yield say(mum, 'Well, one\u2019s TRIVET\u2019S.', 'affection') + 0.25; gm.look(() => trivet.head(), 3); trivet.a.happy = 3; trivet.jump(1.2); yield beep('BEEP!') + 0.7 }
      if (rung && near() < 6) { mum.face = S.yourHead; gm.look(S.yourHead, 4); yield 0.3; yield say(mum, n === 1 ? 'Thank you, Ham love. We\u2019re just off.' : 'What would we do without you? \u2026We\u2019re just off.', 'happy', 'wave') + 0.4 }
      keep = false; A.hold = 0; yield till(() => A.open < 0.04); for (const c of all) c.g.e.shown = false; trivet.gone(); yield 0.9; yield say(mum, 'Right! SHOES!') + 0.8
    } finally { on = keep = stuck = false; lean = null; cast = []; S.afoot = []; A.hold = 0; trivet.gone(); L.folk.giveBack(gm, gd, gs); L.robots.doorstep(10, false) }
  }
  return [{ id: 'off', size: 2, rest: 230, when: () => (trivet.ready && !L.robots.expecting(10) && !on ? S.inc.view(at(1.6), 3.2, 17) * 2.4 : 0), play }]
}
