import * as THREE from 'three'
import { clamp, damp, rad, rnd, smooth, wrap } from '../core/math'
import { PARS_V, U } from '../render/shared'
import { ribbonMat } from '../render/materials'
import { Actor, ARM, Biped, Blob, Crawler, Reach } from './actor'
import { Card, Ctx, Npc, Path, Walker } from './npc'
void PARS_V; void U
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z)

export const CARDS: Record<string, Card> = {
  ham: { id: 'ham', name: 'Ham', colour: '#f2b01e', voice: 260, face: [0.13, 0.30] },
  plunk: { id: 'plunk', name: 'Plunk', colour: '#a477c9', voice: 118, wave: 'sawtooth', face: [0.06, 0.36] },
  iris: { id: 'iris', name: 'Iris', colour: '#9bbf3b', voice: 270, face: [0.27, 0.33] },
  pip: { id: 'pip', name: 'Pip', colour: '#e0679a', voice: 430, face: [0.18, 0.29] },
  dreel: { id: 'dreel', name: 'Mr. Dreel', colour: '#6d97b4', voice: 92, wave: 'triangle', face: [0.20, 0.30] },
  vander: { id: 'vander', name: 'Mrs. Vandersloop', colour: '#6a5bb0', voice: 330, wave: 'triangle', face: [0.26, 0.36] },
  gerald: { id: 'gerald', name: 'Gerald', colour: '#74b36a', voice: 75, wave: 'sawtooth', face: [0.05, 0.20] },
  fenn: { id: 'fenn', name: 'Fennimore', colour: '#c25743', voice: 300, wave: 'square', face: [0.18, 0.33] },
  nino: { id: 'nino', name: 'Nino', colour: '#d8573f', voice: 140, wave: 'sawtooth', face: [0.24, 0.40] },
  oort: { id: 'oort', name: 'Mrs. Oort', colour: '#c978b4', voice: 210, wave: 'sawtooth', face: [0.17, 0.32] },
  zib: { id: 'zib', name: 'Zib', colour: '#b9cf3a', voice: 470, face: [0.20, 0.34] },
  obb: { id: 'obb', name: 'Big Obb', colour: '#5f93c4', voice: 84, wave: 'triangle', face: [0.16, 0.38] },
  vesper: { id: 'vesper', name: 'Vesper', colour: '#8a5fb0', voice: 230, wave: 'triangle', face: [0.16, 0.34] },
  tam: { id: 'tam', name: 'Tam', colour: '#3fa39b', voice: 205, wave: 'sawtooth', face: [0.18, 0.35] },
  lune: { id: 'lune', name: 'Lune', colour: '#a98fd6', voice: 200, wave: 'triangle', face: [0.18, 0.36] },
  dot: { id: 'dot', name: 'Dot', colour: '#ef93ac', voice: 560, wave: 'triangle', face: [0.13, 0.27] },
  colonel: { id: 'colonel', name: 'The Colonel', colour: '#8fc7ab', voice: 128, wave: 'sawtooth', face: [0.18, 0.38] },
  fig: { id: 'fig', name: 'Fig', colour: '#e3b43a', voice: 300, wave: 'sawtooth', face: [0.17, 0.33] },
  wren: { id: 'wren', name: 'Wren', colour: '#6f78c9', voice: 255, face: [0.18, 0.36] },
  dough: { id: 'dough', name: 'Dolores', colour: '#d9b06a', voice: 180, wave: 'triangle', face: [-0.02, 0.22] },
}
/** world point in an actor's chest (or spine) space, for hand targets */
const local = (a: Actor, w: THREE.Vector3, bone = 'chest') => a.bones[bone].worldToLocal(w.clone())

// ------------------------------------------------------------------ the bench
/** Two friends, one carton. Outer hands do the eating; inner hands make sure nobody leaves with it. */
export class Bench {
  plunk = new Npc(CARDS.plunk, new Biped(), 0.42, 1.4); iris = new Npc(CARDS.iris, new Biped(), 0.26, 1.5); carton: THREE.Object3D; private fry: THREE.Object3D[]; private ph = [0.1, 0.6]; private spd = [0.2, 0.17]; private chew = [0, 0]
  constructor(private c: THREE.Vector3, private yaw: number, private top: number, carton: THREE.Object3D, fry: THREE.Object3D) { this.carton = carton; this.fry = [fry.clone(), fry.clone()] }
  async load(ground: number) {
    await Promise.all([this.plunk.load(), this.iris.load()]); const l = V(Math.cos(this.yaw), 0, -Math.sin(this.yaw)), f = V(Math.sin(this.yaw), 0, Math.cos(this.yaw)), P = this.plunk, I = this.iris
    const a = this.c.clone().addScaledVector(l, -0.50), b = this.c.clone().addScaledVector(l, 0.40); P.put(a.x, ground, a.z, this.yaw + 0.10); I.put(b.x, ground, b.z, this.yaw - 0.10); const h = this.top - ground
    P.a.sit = 1; P.a.seat = { h: h + 0.16, z: 0.13, knee: 0.05, spread: 0.12, feet: 0.10, swing: 0.5 }; I.a.sit = 1; I.a.seat = { h: h + 0.075, z: 0.02, knee: 0.27, spread: 0.07, feet: 0.015, swing: 0.3 }
    this.carton.position.copy(this.c).addScaledVector(l, 0.06).addScaledVector(f, 0.30); this.carton.position.y = this.top + 0.20; this.carton.rotation.y = this.yaw
    P.a.bones.handR.add(this.fry[0]); this.fry[0].position.set(0.01, -0.09, 0.09); this.fry[0].rotation.x = 1.0; I.a.bones.handL.add(this.fry[1]); this.fry[1].position.set(0.03, -0.10, 0.03); this.fry[1].rotation.x = 1.1
    P.a.mood = { open: 0.9, low: 0, mouth: 'laugh' }; I.a.mood = { open: 0.80, low: 0, mouth: 'smile' }; P.lookRange = I.lookRange = 5.5; P.headH = 1.4; P.personality(); I.personality(); P.a.act.busy.L = I.a.act.busy.R = true // the inner hands are on the carton
    const self = this, live = (who: number) => function (this: Npc<Biped>, x: Ctx) { self.eat(who, this, x) }; P.live = live(0) as any; I.live = live(1) as any; return this
  }
  private eat(i: number, n: Npc<Biped>, c: Ctx) {
    const a = n.a, sg = i ? 1 : -1, near = i ? 'R' : 'L', far = i ? 'L' : 'R'; const still = n.talking || !n.perf!.free; if (!still || this.ph[i] > 0.05) this.ph[i] += c.dt * this.spd[i] * (still ? 1.8 : 1); if (this.ph[i] >= 1) { this.ph[i] = 0; this.spd[i] = rnd(0.13, 0.24) } const p = this.ph[i]
    const box = this.carton.position, top = local(a, V(box.x, box.y + 0.30, box.z)), grip = local(a, V(box.x, box.y + 0.02, box.z)), mouth = i ? V(sg * 0.075, 0.27, 0.19) : V(sg * 0.13, 0.215, 0.33), rest = i ? V(0.13, -0.18, 0.20) : V(-0.27, -0.12, 0.26)
    const k1 = smooth(0.0, 0.16, p) * smooth(0.36, 0.24, p), k2 = smooth(0.28, 0.44, p) * smooth(0.62, 0.52, p), t = rest.clone().lerp(top, k1).lerp(mouth, k2)
    const r: Reach = {}; r[far] = { p: t, w: 1, pole: V(sg * 0.8, -1, -0.2) }; grip.x -= sg * -0.09 * (i ? -1 : 1) * 0; r[near] = { p: grip.add(V(-sg * -0.0, -0.02, -0.06)), w: 1, pole: V(-sg * 0.6, -1, -0.2) }; a.reach = r
    this.fry[i].visible = p > 0.19 && p < 0.53; a.headPitch = 0.10 * k1 - 0.05 * k2; a.headYaw = -sg * (0.55 * smooth(0.6, 0.72, p) + 0.25 * k1); a.gaze.yaw = -sg * 0.35 * smooth(0.6, 0.7, p); a.gaze.pitch = -0.3 * k1; a.posture.side = Math.sin(c.t * 0.8 + i * 2) * 1.4
    this.chew[i] = p > 0.50 && p < 0.92 ? this.chew[i] + c.dt : 0; a.face.mouthful = k2 > 0.6 ? 'ah' : this.chew[i] > 0 ? (Math.sin(this.chew[i] * (i ? 13 : 16)) > 0 ? 'mm' : 'press') : null
  }
}
// ------------------------------------------------------------------ on foot
export class Dreel extends Walker<Biped> {
  constructor() { super(CARDS.dreel, new Biped(), 0.30, 1.9); this.cruise = 0.72; this.a.walkStride = 1.05; this.headH = 1.9; this.barks = ['*sigh*', 'Milk. It was only ever milk.', 'One foot. Other foot.', 'Which one of you beeped?'] }
  live(c: Ctx) {
    super.live(c); const a = this.a; a.posture.lean = 5; a.posture.chest = 9; a.posture.neck = 10; a.mood.mouth = 'flat'; a.mood.open = 0.80; const hug = V(0, -0.06, 0.30), s = this.doing === 'sigh' ? smooth(0, 0.6, this.doingT) * smooth(3.4, 2.4, this.doingT) : 0
    a.reach = { L: { p: hug.clone().add(V(0.135, -0.05, 0.02)), w: 1, pole: V(1, -0.8, -0.3) }, R: { p: hug.clone().add(V(-0.135, -0.10, 0.02)), w: 1, pole: V(-1, -0.8, -0.3) } }
    a.posture.chest += -16 * s; a.headPitch = 0.22 - 0.5 * s + (this.doing === 'peek' ? 0.28 : 0); a.headYaw = this.doing === 'peek' ? Math.sin(this.doingT * 1.4) * 0.35 : Math.sin(c.t * 0.3) * 0.12; a.gaze.pitch = -0.15; if (s > 0.5 && a.talking <= 0) a.setMouth('oh')
  }
}
export class Slug extends Biped {
  private hist: number[] = []; private t1 = 0; private t2 = 0
  update(dt: number) {
    const v = this.speed; this.speed = 0; super.update(dt); this.speed = v; const B = this.bones, t = this.time, mv = smooth(0.03, 0.5, v), w = Math.sin(this.phase * Math.PI * 2); this.phase = (this.phase + (v * dt) / 0.62) % 1
    B.hips.position.y = this.rest.hips.y + w * 0.018 * mv; B.hips.rotation.x += 0.05 * mv + 0.03 * w * mv; this.hist.push(this.root.rotation.y); if (this.hist.length > 80) this.hist.shift(); const old = this.hist[0], mid = this.hist[this.hist.length >> 1]
    this.t1 = damp(this.t1, clamp(wrap(mid - this.root.rotation.y), -0.7, 0.7), 6, dt); this.t2 = damp(this.t2, clamp(wrap(old - mid), -0.7, 0.7), 6, dt); B.tail1.rotation.set(-0.05 * w * mv - B.hips.rotation.x, this.t1, 0); B.tail2.rotation.set(0.08 * Math.sin(this.phase * 6.28 - 1) * mv, this.t2 + Math.sin(t * 0.9) * 0.08, 0)
    B.stalkL.rotation.set(Math.sin(t * 1.1) * 0.06 + this.headPitch * 0.2, 0, -0.06 + Math.sin(t * 0.8) * 0.05); B.stalkR.rotation.set(Math.sin(t * 1.1 + 1) * 0.06 + this.headPitch * 0.2, 0, 0.06 + Math.sin(t * 0.8 + 2) * 0.05); B.skirt?.rotation.set(0, 0, 0)
  }
}
export class Vander extends Walker<Slug> {
  constructor() { super(CARDS.vander, new Slug(), 0.36, 1.5); this.cruise = 0.86; this.barks = ['Heel, Gerald. All of them.', 'We do NOT lick the hydrant.', 'Lovely evening for it.', 'Gerald. Drop the moon rock.'] }
  live(c: Ctx) {
    super.live(c); const a = this.a, tug = Math.sin(c.t * 1.7) * 0.015; a.reach = { R: { p: V(-0.17, -0.16 + tug, 0.28), w: 1, pole: V(-1, -0.7, -0.3) } }; a.armBlend = 1; a.armR = ARM(); a.armL = this.talking && a.talking > 0 ? ARM(50 + Math.sin(c.t * 7) * 8, 26, 92, 0.2) : ARM(16, 26, 100, 0.95)
    a.posture.chest = -4; a.mood = { open: 0.84, low: 0, mouth: 'smile' }; a.headPitch = -0.05
  }
}
export class Gerald extends Npc<Crawler> {
  constructor(private owner: Vander) { super(CARDS.gerald, new Crawler(), 0.34, 0.6); this.headH = 0.5; this.barks = ['blorf', 'blorf?', 'hrrnk']; this.barkRange = 4 } private last = V(); private sniff = 0; private g = 0; pet = 0; /** something smells better than manners */ bolt: (() => { to: THREE.Vector3; v: number }) | null = null; private bv = 0; private alert = 0; private alertAt: (() => THREE.Vector3 | null) | null = null
  heed(tone: string, k: number, at: () => THREE.Vector3 | null) { this.alert = 1.2 + k; this.alertAt = at; if (tone === 'alarm' && k > 0.4) this.a.wag = 0; return true }
  live(c: Ctx) {
    const o = this.owner, P = o.path; this.g += c.dt; this.sniff = damp(this.sniff, Math.sin(this.g * 0.31) > 0.72 ? 1 : 0, 3, c.dt); const s = o.s + 1.62 + Math.sin(this.g * 0.37) * 0.28 - this.sniff * 0.35, p = P.at(s), q = P.at(s + 0.4), f = q.clone().sub(p).setY(0).normalize(); p.addScaledVector(V(-f.z, 0, f.x), Math.sin(this.g * 0.53) * 0.26)
    if (this.bolt) { const b = this.bolt(), D = Math.hypot(b.to.x - this.pos.x, b.to.z - this.pos.z) || 1; this.bv = damp(this.bv, Math.min(b.v, D * 2.5), 4, c.dt); f.set((b.to.x - this.pos.x) / D, 0, (b.to.z - this.pos.z) / D); p.copy(this.pos).addScaledVector(f, this.bv * c.dt); const off = this.solid.off; this.solid.off = true; o.solid.off = true; c.col.resolve(p, 0.3, 0.5, 0.3); this.solid.off = off; o.solid.off = false; this.pos.set(p.x, damp(this.pos.y, c.col.ground(p.x, p.z), 12, c.dt), p.z); this.a.speed = damp(this.a.speed, this.bv, 8, c.dt); this.last.copy(this.pos); if (this.bv > 0.2) this.turnTo(Math.atan2(f.x, f.z), c.dt, 8); this.a.wag = 1.6; this.a.headPitch = -0.1; this.a.headYaw = 0; this.a.sit = damp(this.a.sit, 0, 8, c.dt); this.a.mood = { open: 1, low: 0, mouth: 'laugh' }; return } this.bv = 0
    const y = c.col.ground(p.x, p.z); this.pos.set(damp(this.pos.x, p.x, 5, c.dt), damp(this.pos.y, y, 12, c.dt), damp(this.pos.z, p.z, 5, c.dt)); if (this.pos.distanceTo(p) > 3) this.pos.copy(p).setY(y)
    const v = this.last.distanceTo(this.pos) / Math.max(c.dt, 1e-3); this.last.copy(this.pos); this.a.speed = damp(this.a.speed, Math.min(v, 2), 8, c.dt); if ((this.talking || o.talking) && this.near < 4) this.turnTo(Math.atan2(c.player.x - this.pos.x, c.player.z - this.pos.z), c.dt, 3); else this.turnTo(Math.atan2(f.x, f.z), c.dt, 4)
    this.pet = Math.max(0, this.pet - c.dt); this.a.wag = damp(this.a.wag, this.pet > 0 ? 1.4 : this.near < 3.5 ? 1 : 0.35, 4, c.dt); this.a.headPitch = 0.65 * this.sniff; this.a.headYaw = Math.sin(c.t * 0.7) * 0.3; this.a.sit = damp(this.a.sit, o.talking || this.talking ? 1 : 0, 4, c.dt); this.a.mood = { open: this.pet > 0 ? 0.35 : 0.9, low: this.pet > 0 ? 0.5 : 0, mouth: this.pet > 0 ? 'laugh' : 'smile' }
    if (this.alert > 0) { this.alert -= c.dt; const q = this.alertAt?.(); if (q) { this.a.headYaw = clamp(wrap(Math.atan2(q.x - this.pos.x, q.z - this.pos.z) - this.yaw), -1, 1); this.a.headPitch = -0.15; this.a.mood = { open: 1, low: 0, mouth: this.alert > 1 ? 'oh' : 'smile' } } }
  }
}
/** a sagging lead between a glove and a collar, drawn as ink */
export class Rope {
  mesh: THREE.Mesh; private a: THREE.InstancedBufferAttribute; private b: THREE.InstancedBufferAttribute; private n = 14
  constructor() { const n = this.n, g = new THREE.InstancedBufferGeometry(); g.instanceCount = n; g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); this.a = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3); this.b = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3); g.setAttribute('ia', this.a); g.setAttribute('ib', this.b); const w = new Float32Array(n * 2); for (let i = 0; i < n; i++) w[i * 2] = 1.25; g.setAttribute('iw', new THREE.InstancedBufferAttribute(w, 2)); this.mesh = new THREE.Mesh(g, ribbonMat); this.mesh.frustumCulled = false }
  set(p: THREE.Vector3, q: THREE.Vector3, len: number, floor: number) { const d = p.distanceTo(q), sag = Math.sqrt(Math.max(0, len * len - d * d)) * 0.42, at = (k: number) => { const v = p.clone().lerp(q, k); v.y = Math.max(floor + 0.02, v.y - sag * 4 * k * (1 - k)); return v }; for (let i = 0; i < this.n; i++) { at(i / this.n).toArray(this.a.array as any, i * 3); at((i + 1) / this.n).toArray(this.b.array as any, i * 3) } this.a.needsUpdate = this.b.needsUpdate = true }
  /** pulled out one way, like one that's being turned */
  arc(p: THREE.Vector3, q: THREE.Vector3, dir: THREE.Vector3, r: number, floor: number) { const at = (k: number) => { const v = p.clone().lerp(q, k).addScaledVector(dir, r * Math.pow(Math.sin(Math.PI * k), 0.75)); v.y = Math.max(floor + 0.025, v.y); return v }; for (let i = 0; i < this.n; i++) { at(i / this.n).toArray(this.a.array as any, i * 3); at((i + 1) / this.n).toArray(this.b.array as any, i * 3) } this.a.needsUpdate = this.b.needsUpdate = true }
}
// ------------------------------------------------------------------ standing about
export class Fenn extends Npc<Biped> {
  constructor() { super(CARDS.fenn, new Biped(), 0.28, 1.4); this.barks = ['Any minute now.', 'Pencils. Sharpener. Spare sharpener.', 'Early is on time.']; this.a.mood = { open: 0.9, low: 0, mouth: 'smile' } } private act = 'wait'; private T = 0; private next = 3; bus: THREE.Vector3 | null = null; home = 0
  live(c: Ctx) {
    const a = this.a, T = (this.T += c.dt); if (T > this.next) { this.T = 0; this.act = this.act === 'wait' ? ['watch', 'specs', 'rock', 'lean'][Math.floor(rnd(4))] : 'wait'; this.next = this.act === 'wait' ? rnd(2, 5) : 2.4 } const w = this.act === 'wait' ? 0 : smooth(0, 0.35, T) * smooth(this.next, this.next - 0.4, T)
    a.reach = {}; a.posture = { lean: 0, chest: 0, neck: 0, hip: 0, side: 0 }; a.headPitch = 0; a.headYaw = Math.sin(c.t * 0.35) * 0.5; a.gaze.yaw = 0; a.armBlend = 0
    if (this.act === 'watch') { a.reach.L = { p: V(0.02, 0.03, 0.20), w, pole: V(1, -0.5, 0) }; a.headPitch = 0.42 * w; a.headYaw *= 1 - w; a.gaze.pitch = -0.4 * w } if (this.act === 'specs') { a.reach.R = { p: V(-0.10, 0.27, 0.16), w, pole: V(-1, -0.4, 0) }; a.headPitch = -0.08 * w } if (this.act === 'rock') { a.posture.hip = Math.max(0, Math.sin(T * 5)) * 0.022 * w; a.posture.lean = Math.sin(T * 5) * 2.4 * w } if (this.act === 'lean') { a.posture.lean = 9 * w; a.headYaw = 1.0 * w }
    const b = this.bus; if (b) { const d = b.distanceTo(this.pos); if (d < 16) { a.headYaw = clamp(wrap(Math.atan2(b.x - this.pos.x, b.z - this.pos.z) - this.yaw), -1.1, 1.1); if (d < 7) { a.armBlend = 1; a.armR = ARM(160, 16 + Math.sin(c.t * 10) * 10, 18, 0.3); a.armL = ARM() } } }
    const want = this.talking ? Math.atan2(c.player.x - this.pos.x, c.player.z - this.pos.z) : this.home; this.turnTo(want, c.dt, 5)
  }
}
/** Four arms: two for dough, two for opinions. */
class Chef extends Biped {
  low: Reach = {}; lowPose = { L: ARM(10, 34, 104, 0.9), R: ARM(10, 34, 104, 0.9) }
  update(dt: number) { super.update(dt); this.arm(0, 'L', this.lowPose.L, 'b', this.low); this.arm(1, 'R', this.lowPose.R, 'b', this.low) }
}
export class Nino extends Npc<Chef> {
  private ph = 0; private spin = 0; tossing = true; private w = 1; home = 0; /** the dough has gone somewhere of its own accord */ astray: ((d: THREE.Object3D) => void) | null = null
  constructor(private disc: THREE.Object3D) { super(CARDS.nino, new Chef(), 0.4, 1.9); this.headH = 1.6; this.lookRange = 6; this.a.mood = { open: 0.9, low: 0, mouth: 'smile' } }
  live(c: Ctx) {
    const a = this.a, T = 1.55; this.ph = (this.ph + c.dt / T) % 1; this.w = damp(this.w, this.talking || !this.tossing ? 0 : 1, 6, c.dt); const p = this.ph, fly = p > 0.28 ? (p - 0.28) / 0.72 : 0, up = Math.sin(fly * Math.PI), pushY = p < 0.28 ? Math.sin((p / 0.28) * Math.PI) : 0, w = this.w
    const hy = 0.36 + pushY * 0.10 - (p < 0.10 ? 0.06 : 0) - 0.03 * Math.max(0, up); a.reach = w > 0.05 ? { L: { p: V(0.17, hy, 0.30), w, pole: V(1, -0.6, -0.2) }, R: { p: V(-0.17, hy, 0.30), w, pole: V(-1, -0.6, -0.2) } } : {}
    a.armBlend = 1; const g = a.talking > 0 ? Math.sin(c.t * 8) : 0; a.armL = ARM(40 + g * 22, 32, 78 - g * 18, 0.1); a.armR = ARM(44 - g * 26, 34, 74 + g * 16, 0.1); a.lowPose.L = ARM(14 + (a.talking > 0 ? Math.sin(c.t * 5) * 16 : 0), 36, 100, 0.95); a.lowPose.R = ARM(14, 36, 100, 0.95)
    const wipe = Math.sin(c.t * 1.9); if (w > 0.05) a.low = { R: { p: V(-0.16 + wipe * 0.12, 0.36, 0.34 + Math.cos(c.t * 1.9) * 0.05), w: w * 0.9, pole: V(-1, -0.4, 0) } }; else a.low = {}
    const f = V(Math.sin(this.yaw), 0, Math.cos(this.yaw)), d = this.disc; d.visible = true; this.spin += c.dt * (3 + 8 * Math.min(1, fly * 3)); d.position.copy(this.pos).addScaledVector(f, 0.42); d.position.y = this.pos.y + 0.99 + hy + 0.16 + up * 0.62 * w; d.rotation.set(0.12 * Math.sin(this.spin * 0.7), this.spin, 0.1 * Math.cos(this.spin * 0.7)); d.scale.set(1 + 0.12 * up, 1 - 0.2 * up, 1 + 0.12 * up)
    if (w < 0.4) { d.position.copy(this.pos).addScaledVector(f, 0.62); d.position.y = this.pos.y + 1.10; d.rotation.set(0, 0, 0); d.scale.setScalar(1) } if (this.astray) this.astray(d)
    a.headPitch = -0.34 * up * w; a.gaze.pitch = 0.3 * up * w; a.headYaw = Math.sin(c.t * 0.4) * 0.15; a.posture.hip = -0.02 * pushY; a.posture.lean = 0; this.turnTo(this.talking ? Math.atan2(c.player.x - this.pos.x, c.player.z - this.pos.z) : this.home, c.dt, 5)
  }
}
export class Oort extends Npc<Biped> {
  constructor() { super(CARDS.oort, new Biped(), 0.1, 0.1); this.lookRange = 26; this.barkRange = 12; this.barks = ['I saw that.', 'Somebody\u2019s up late.', 'I\u2019m not looking. I\u2019m airing.', 'That scooter\u2019s been there since Tuesday.', 'Tuck your hood in.']; this.headH = 1; this.a.mood = { open: 0.8, low: 0.12, mouth: 'smirk' } }
  live(c: Ctx) { const a = this.a; a.posture.lean = 10; a.posture.chest = 4; a.reach = { L: { p: V(0.17, 0.02, 0.30), w: 1, pole: V(1, -0.4, 0) }, R: { p: V(-0.17, 0.02 + (this.talking && a.talking > 0 ? 0.12 + Math.sin(c.t * 9) * 0.04 : 0), 0.30), w: 1, pole: V(-1, -0.4, 0) } }; a.headYaw = Math.sin(c.t * 0.25) * 0.8; a.headPitch = 0.25; a.speed = 0 }
}
// ------------------------------------------------------------------ dough
/** One third of Dolores. Hops when happy; rides in a rucksack when persuaded. */
export class Dough extends Npc<Blob> {
  state: 'wait' | 'hop' | 'gone' = 'wait'; private v = V(); private to = V(); private from = V(); private T = 0; private dur = 0.7; private landed = () => {}; still = false; home = 0; mount: ((d: Dough) => void) | null = null
  constructor(n: number) { super({ ...CARDS.dough, voice: [180, 240, 150][n] }, new Blob(), 0.2, 0.4); this.headH = 0.27; this.a.mood = { open: 0.95, low: 0, mouth: 'smile' } }
  head(out = V()) { return out.set(this.pos.x, this.pos.y + 0.27, this.pos.z) }
  hopTo(p: THREE.Vector3, dur = 0.7, high = 0.9) { this.mount = null; return new Promise<void>(ok => { this.state = 'hop'; this.from.copy(this.pos); this.to.copy(p); this.T = 0; this.dur = dur; this.v.y = high; this.landed = ok; this.a.sq.v = 5 }) }
  live(c: Ctx) {
    const a = this.a; if (this.state === 'hop') { this.T += c.dt / this.dur; const k = Math.min(1, this.T); this.pos.lerpVectors(this.from, this.to, k); this.pos.y += Math.sin(k * Math.PI) * this.v.y; this.yaw += c.dt * 7; if (k >= 1) { this.state = 'wait'; a.sq.v = -6; this.landed() } return }
    this.mount?.(this); if (Math.random() < c.dt * 0.35) a.sq.v += 2.2; a.headYaw = Math.sin(c.t * 0.5) * 0.4; this.turnTo(this.talking && !this.still ? Math.atan2(c.player.x - this.pos.x, c.player.z - this.pos.z) : this.home, c.dt, 6)
  }
}
export { Path, rad }
