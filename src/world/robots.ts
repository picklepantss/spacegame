import * as THREE from 'three'
import { dress, loadGLB, track } from '../core/assets'
import { clamp, damp, dampAngle, rnd, Spring, wrap } from '../core/math'
import { Actor } from '../characters/actor'
import { Card, Ctx, Npc, Path, Walker } from '../characters/npc'
import { casts } from '../render/shadow'
import { U } from '../render/shared'
import { Line } from './gear'
import { Streets } from './streets'
import type { Town } from './town'

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z)
/** somebody who can be overheard but not walked up to */
export class Voice { pos = V(); constructor(public card: Card, private h: () => THREE.Vector3) {} head() { return this.pos.copy(this.h()) } get npc() { return this as unknown as Npc } }
export const voice = (id: string, name: string, hz: number, h: () => THREE.Vector3, wave: OscillatorType = 'square') => new Voice({ id, name, colour: '#ffffff', voice: hz, wave, face: [0, 0.3] }, h)

/** soap bubbles, and anything else round that floats off */
export class Bubbles {
  mesh: THREE.InstancedMesh; private p: { p: THREE.Vector3; v: THREE.Vector3; t: number; r: number; g: number }[] = []; private i = 0
  constructor(private n = 40, water = false) {
    const m = new THREE.ShaderMaterial({ transparent: !water, depthWrite: water, vertexShader: 'varying vec3 vN; varying vec3 vV; void main() { vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.0); vN = normalize(position); vV = cameraPosition - w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: water ? 'varying vec3 vN; void main() { gl_FragColor = vec4(mix(vec3(0.42, 0.74, 0.92), vec3(0.88, 0.97, 1.0), step(0.3, vN.y)), 1.0); }' : 'varying vec3 vN; varying vec3 vV; void main() { vec3 n = normalize(vN); float f = 1.0 - max(dot(n, normalize(vV)), 0.0), g = step(0.90, dot(n, normalize(vec3(-0.4, 0.7, 0.6)))); gl_FragColor = vec4(mix(mix(vec3(0.72, 0.90, 1.0), vec3(1.0, 0.78, 0.94), n.y * 0.5 + 0.5), vec3(1.0), g), 0.12 + 0.75 * smoothstep(0.55, 0.62, f) + g * 0.8); }' })
    this.mesh = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 8), m, n); this.mesh.frustumCulled = false; this.mesh.renderOrder = 5; for (let i = 0; i < n; i++) { this.p.push({ p: V(0, -9), v: V(), t: 0, r: 0, g: 0 }); this.mesh.setMatrixAt(i, new THREE.Matrix4().makeScale(0, 0, 0)) }
  }
  emit(p: THREE.Vector3, v: THREE.Vector3, r: number, t: number, g = 0) { const q = this.p[(this.i = (this.i + 1) % this.n)]; q.p.copy(p); q.v.copy(v); q.r = r; q.t = t; q.g = g }
  update(dt: number) { const m = new THREE.Matrix4(); let any = false; this.p.forEach((q, i) => { if (q.t <= 0) return; any = true; q.t -= dt; q.v.y -= q.g * dt; if (!q.g) { q.v.multiplyScalar(1 - dt * 0.9); q.v.y += dt * 0.35; q.p.x += Math.sin(U.uTime.value * 2 + i) * dt * 0.12 } q.p.addScaledVector(q.v, dt); const s = q.t <= 0 ? 0 : q.r * Math.min(1, q.t * 8); this.mesh.setMatrixAt(i, m.makeScale(s, s, s).setPosition(q.p)) }); if (any) this.mesh.instanceMatrix.needsUpdate = true }
}
/** a machine with a face: blinks its lamps, bobs on its springs */
export class Bot extends Actor {
  headYaw = 0; headPitch = 0; speed = 0; hop = new Spring(0, 15, 0.22); private shut = rnd(1, 5); happy = 0
  update(dt: number) { super.update(dt); this.happy = Math.max(0, this.happy - dt); const B = this.bones; this.shut -= dt; if (this.shut < -0.13) this.shut = Math.random() < 0.2 ? 0.16 : rnd(1.6, 6); B.eye.scale.y = this.shut < 0 ? 0.08 : this.happy > 0 ? 0.45 : this.talking > 0 ? 0.8 + 0.2 * Math.sin(this.time * 22) : 1; const s = this.hop.step(0, dt); B.trunk.scale.set(1 - s * 0.4, 1 + s, 1 - s * 0.4); if (B.head) B.head.rotation.set(this.headPitch + Math.sin(this.time * 9) * 0.05 * Math.min(1, this.speed), clamp(this.headYaw, -1.6, 1.6), this.happy > 0 ? Math.sin(this.time * 14) * 0.16 : 0) }
}
export class Sweeper extends Walker<Bot> {
  constructor() { super({ id: 'sweeper', name: 'Crumb', colour: '#5fb7b0', voice: 560, wave: 'square', face: [0.12, 0.24] }, new Bot(), 0.4, 1.0); this.cruise = 0.75; this.headH = 0.8; this.barks = ['Crumb. Crumb. CRUMB.', 'Pardon me. You are standing on a floor.', 'Swept it. Swept that too.', 'Who eats outdoors?!', 'Bzzt. Glitter. My nemesis.'] }
  live(c: Ctx) { super.live(c); const B = this.a.bones, w = c.t * (this.v > 0.1 ? 9 : 3); B.broomL.rotation.y = w; B.broomR.rotation.y = -w; B.arm.rotation.set(Math.sin(c.t * 6) * 0.25 * (this.doing === 'dust' ? 1.6 : 0.3), 0, this.doing === 'dust' ? -0.5 : 0); this.a.headYaw = Math.sin(c.t * 0.8) * 0.6; this.a.headPitch = this.v > 0.1 ? 0.18 : 0; B.trunk.rotation.z = Math.sin(c.t * 11) * 0.02 * this.v }
}
export class Gardener extends Walker<Bot> {
  water = new Bubbles(36, true); private drip = 0; plants: THREE.Vector3[] = []
  constructor() { super({ id: 'gardener', name: 'Sprout', colour: '#e9dfc6', voice: 340, wave: 'triangle', face: [0.10, 0.27] }, new Bot(), 0.42, 1.4); this.cruise = 0.7; this.headH = 1.05; this.barks = ['Drink up, darling.', 'You\u2019re over-watered. We\u2019ve all been there.', 'Look at you. Photosynthesising.', 'That one\u2019s plastic. I love it the same.'] }
  live(c: Ctx) {
    super.live(c); const B = this.a.bones, on = this.doing === 'water' && !this.talking, k = damp(B.can.rotation.x, on ? 0.62 : 0, 4, c.dt); B.can.rotation.x = k; B.arm.rotation.x = on ? Math.sin(c.t * 3) * 0.15 - 0.2 : Math.sin(c.t * 5) * 0.1 * this.v; this.a.headPitch = on ? 0.28 : 0.05; this.a.headYaw = on ? -0.35 : Math.sin(c.t * 0.5) * 0.6; B.trunk.rotation.z = Math.sin(c.t * 8) * 0.025 * this.v; B.trunk.rotation.x = this.v * 0.06
    if (on && this.plants.length) { const n = this.plants.reduce((a, b) => (a.distanceTo(this.pos) < b.distanceTo(this.pos) ? a : b)); this.turnTo(Math.atan2(n.x - this.pos.x, n.z - this.pos.z) + 0.42, c.dt, 5) } this.drip -= c.dt; if (k > 0.45 && this.drip < 0) { this.drip = 0.035; const p = this.a.bones.can.localToWorld(V(-0.10, 0.10, 0.62)), f = V(Math.sin(this.yaw - 0.1), 0, Math.cos(this.yaw - 0.1)); this.water.emit(p.add(V(rnd(-0.03, 0.03), 0, rnd(-0.03, 0.03))), f.multiplyScalar(rnd(0.7, 1.1)).setY(0.4), rnd(0.018, 0.030), 0.55, 6.5) } this.water.update(c.dt)
  }
}
/** Parcels, pizzas and one goldfish, door to door. */
class Porter {
  a = new Bot(); pos = V(); yaw = 0; cargo: THREE.Object3D | null = null; grip = 0; private lean = V(); private last = V(); private vel = V(); who = voice('porter', 'Porter', 480, () => this.pos.clone().add(V(0, 1.5, 0))); size = 1
  async load() { await this.a.load('porter'); return this }
  place(p: THREE.Vector3, dt: number, face?: number) {
    this.pos.copy(p); const t = U.uTime.value, B = this.a.bones; if (dt > 0) { this.vel.lerp(p.clone().sub(this.last).divideScalar(dt), 1 - Math.exp(-6 * dt)); this.last.copy(p) } const h = Math.hypot(this.vel.x, this.vel.z); this.yaw = face !== undefined ? dampAngle(this.yaw, face, 5, dt) : h > 0.25 ? dampAngle(this.yaw, Math.atan2(this.vel.x, this.vel.z), 4, dt) : this.yaw
    this.lean.x = damp(this.lean.x, clamp(h * 0.075, 0, 0.36), 4, dt); const r = this.a.root; r.position.copy(p); r.position.y += Math.sin(t * 2.4 + this.who.card.voice) * 0.05; r.rotation.set(this.lean.x, this.yaw, Math.sin(t * 1.7) * 0.05, 'YXZ'); r.scale.setScalar(this.size); B.prop.rotation.y += dt * 34; const g = (this.grip = damp(this.grip, this.cargo ? 1 : 0, 7, dt)); B.aL.rotation.set(Math.sin(t * 5) * 0.12 * (1 - g) - this.lean.x * g, 0, 0.5 * (1 - g)); B.aR.rotation.set(-Math.sin(t * 5) * 0.12 * (1 - g) - this.lean.x * g, 0, -0.5 * (1 - g))
    if (this.cargo) { this.cargo.rotation.set(-this.lean.x + Math.sin(t * 2.1) * 0.05, 0, Math.sin(t * 1.9) * 0.05) } this.a.update(dt)
  }
}
interface Drop { o: THREE.Object3D; t: number; door: number; y: number }
export class Robots {
  g = new THREE.Group(); crumb = new Sweeper(); sprout = new Gardener(); bubbles = new Bubbles(56); kit!: Map<string, THREE.Object3D>; onDing: (p: THREE.Vector3) => void = () => {}; delivered = 0
  private couriers: { p: Porter; st: 'load' | 'out' | 'drop' | 'back'; t: number; s: number; v: number; line: Line; door: number; kind: number; up: number; /** which doors are his, and where he sets off from */ beat: { doors: number[]; pad: THREE.Vector3; h: number } }[] = []; private streets!: Streets; private pair: [Porter, Porter] = [new Porter(), new Porter()]; private tub!: THREE.Object3D; private tubPath!: Path; private tubS = 4; private soak!: Voice; private soakT = 5; private foam = 0
  private cars: { o: THREE.Object3D; line: THREE.CatmullRomCurve3; u: number; len: number; v: number }[] = []; private drops: Drop[] = []; private pad = V(); private road!: number[][]; private town!: Town; private busy = new Set<number>()
  item(n: string) { const o = this.kit.get(n)!.clone(); o.position.set(0, 0, 0); casts(o); return o }
  async load(town: Town) {
    this.town = town; this.kit = dress(await track(loadGLB('robots.glb')), 'world', { hull: n => n !== 'cardome' }); (this.kit.get('cardome') as THREE.Mesh).material = (town.nodes.get('bubbles') as THREE.Mesh).material; const col = town.col, s = town.at('shop'), y = town.yaw('shop'), at = (x: number, h: number, z: number) => V(s.x + x * Math.cos(y) + z * Math.sin(y), h, s.z - x * Math.sin(y) + z * Math.cos(y)); this.road = town.data.road; this.pad = at(-4.5, 5.75, 0.6); this.streets = new Streets(town.data.road, town.data.lane); const gh = town.at('gatehouse'), beats = [{ doors: [2, 3, 4, 5, 7, 8], pad: this.pad, h: 5.7 }, { doors: [1, 6, 10, 11, 12, 13, 14], pad: gh.clone().add(V(-3.4, 6.7, 2.2)), h: 5.8 }] // the lane has its own, who works off the gatehouse roof
    const P = [new Porter(), new Porter(), new Porter()]; await Promise.all([...P, ...this.pair].map(p => p.load())); await Promise.all([this.crumb.load(), this.sprout.load()]); this.pair.forEach((p, i) => { p.size = 1.05; p.who.card.voice = 400 + i * 130; this.g.add(p.a.root) })
    P.forEach((p, i) => { p.who.card.voice = 420 + i * 90; this.g.add(p.a.root); const c = { p, st: 'load' as const, t: 1 + i * 6, s: 0, v: 0, line: null as unknown as Line, door: 1, kind: i, up: 0, beat: beats[i === 1 ? 1 : 0] }; this.couriers.push(c); this.pack(c); if (i) { c.t = 0; (c as any).st = 'out'; c.s = c.line.len * (i === 1 ? 0.55 : 0.25) } })
    this.tub = this.item('tub'); this.g.add(this.tub, this.bubbles.mesh, this.sprout.water.mesh); const R = this.road, n = R.length - 9, off = (i: number, k: number) => { const a = R[Math.max(0, i - 1)], b = R[Math.min(R.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[2] - a[2]); return [R[i][0] - (b[2] - a[2]) / l * k, R[i][2] + (b[0] - a[0]) / l * k] }, lp: number[][] = []; for (let i = 2; i < n; i += 2) lp.push(off(i, 1.1)); for (let i = n; i > 1; i -= 2) lp.push(off(i, -1.1)); this.tubPath = new Path(lp, true); this.soak = voice('soak', 'Bather', 200, () => this.tub.localToWorld(V(-0.12, 1.15, 0)), 'triangle')
    const loop = [[-1, 11.6, 12], [-0.5, 12, -3], [1, 12.4, -13], [5, 12.6, -23], [12, 13, -31], [21, 13.2, -35], [30, 12.6, -31], [31, 12, -20], [27, 11.5, -8], [24, 12, 4], [18, 14.2, 16], [8, 14.4, 24], [1, 12.6, 21]].map(q => V(q[0], q[1], q[2]))
    for (const [i, k] of ['car1', 'car2'].entries()) { const o = this.item(k), d = this.kit.get('cardome')!.clone(); d.position.set(0, 0, 0); d.renderOrder = 3; o.add(d); o.scale.setScalar(1.15); this.g.add(o); const pts = i ? loop.map(p => p.clone().add(V(0, 1.9, 0))).reverse() : loop, line = new THREE.CatmullRomCurve3(pts, true, 'centripetal'); this.cars.push({ o, line, u: i ? 0.10 : 0.62, len: line.getLength(), v: i ? 3.6 : 4.6 }) }
    this.crumb.start(new Path([[3.9, -8.2], [3.9, -5.0], [5.8, -3.1], [9.0, -2.7], [12.4, -2.8], [15.4, -3.6], [12.4, -2.0], [8.6, -2.0], [4.9, -3.0], [3.5, -5.4]], true).clear(col, 0.45), 2); this.crumb.stops = [{ s: 6, secs: 2.4, what: 'dust' }, { s: 15, secs: 3, what: 'dust' }]
    { const S = this.streets, i = S.lane.findIndex(p => p.z < -2.4), w = S.beside(i, i + 9, 1.0); this.sprout.plants = S.beside(i, i + 9, 2.7); this.sprout.start(new Path(w.map(p => [p.x, p.z])).clear(col, 0.36), 1.2); this.sprout.stops = [{ s: 1.6, secs: 6, what: 'water' }, { s: 6.2, secs: 5, what: 'water' }, { s: 10.5, secs: 6, what: 'water' }, { s: 13, secs: 2, what: 'look' }] }
    return this
  }
  /** is somebody about to put a parcel down here? */
  expecting(d: number) { return this.couriers.some(c => c.door === d && (c.st === 'drop' || (c.st === 'out' && c.s > c.line.len * 0.45))) }
  /** clear a doorstep, and keep it clear until it's given back */
  doorstep(d: number, keep: boolean) { if (keep) { this.busy.add(d); for (const q of this.drops) if (q.door === d) { q.door = 0; q.t = Math.min(q.t, 0.35) } } else if (!this.drops.some(q => q.door === d) && !this.couriers.some(c => c.door === d && c.st !== 'back')) this.busy.delete(d) }
  private nearest(p: THREE.Vector3) { let b = 1e9, k = 0; this.road.forEach((q, i) => { const d = Math.hypot(q[0] - p.x, q[2] - p.z); if (d < b) { b = d; k = i } }); return k }
  private pack(c: (typeof this.couriers)[0]) {
    const mine = c.beat.doors, free = mine.filter(d => !this.busy.has(d)), kinds = ['parcel', 'pizzas', 'fishbowl', 'parcel2', 'plant', 'parcel3', 'mailbag']; 
    // every doorstep taken: whoever has had theirs longest finally brings it in
    if (!free.length) { const d = this.drops.filter(d => mine.includes(d.door)).sort((a, b) => a.t - b.t)[0]; if (d) { free.push(d.door); d.door = 0; d.t = Math.min(d.t, 0.35) } else free.push(mine[0]) }
    c.door = free[Math.floor(rnd(free.length))]; this.busy.add(c.door); c.kind = (c.kind + 3) % kinds.length; const o = this.item(kinds[c.kind]); o.position.set(0, -0.02, 0.06); c.p.cargo = o; c.p.a.root.add(o)
    const D = this.town.at('door' + c.door), f = this.town.facing('door' + c.door), pad = c.beat.pad, W = this.streets.between(pad, D.clone().addScaledVector(f, 4)), pts = [pad.clone(), pad.clone().add(V(-0.3, 0.7, 0))]; for (let i = 2; i < W.length - 1; i += 2) pts.push(V(W[i].x + Math.sin(i + c.door) * 0.8, W[i].y + c.beat.h, W[i].z)); const up = D.y; pts.push(D.clone().addScaledVector(f, 3.6).setY(up + 4.5), D.clone().addScaledVector(f, 1.7).setY(up + 2.2), D.clone().addScaledVector(f, 1.15).add(V(0, 0.60, 0))); c.line = new Line(new THREE.CatmullRomCurve3(pts, false, 'centripetal').getSpacedPoints(90)); c.s = 0; c.v = 0
  }
  update(x: Ctx) {
    const dt = x.dt, t = x.t
    for (const c of this.couriers) {
      const L = c.line, near = c.p.pos.distanceTo(x.player); c.t -= dt
      if (c.st === 'load') { const k = clamp((c.t < 0.5 ? 0.5 - c.t : 0) * 2, 0, 1); if (c.p.cargo) c.p.cargo.scale.setScalar(Math.max(0.01, k)); c.p.place(L.at(0), dt); if (c.t < 0) { c.p.cargo?.scale.setScalar(1); c.st = 'out' } }
      else if (c.st === 'out' || c.st === 'back') { const s = c.st === 'out' ? c.s : L.len - c.s, slow = Math.min(c.s, L.len - c.s); c.v = damp(c.v, clamp(slow * 0.9 + 0.45, 0.4, 4.4), 3, dt); c.s += c.v * dt; const at = L.at(s), gap = Math.hypot(at.x - this.tub.position.x, at.z - this.tub.position.z); c.up = damp(c.up, gap < 3.4 && at.y > 4 ? 1.55 : 0, 2.6, dt); at.y += c.up; c.p.place(at, dt); if (c.s >= L.len) { if (c.st === 'out') { c.st = 'drop'; c.t = 1.9; this.onDing(c.p.pos); if (near < 11) x.bark(c.p.who.npc, ['Parcel!', 'Sign here. Or don\u2019t.', 'Ding dong!', 'Mind the wobbly side.', 'It was humming when I got it.'][Math.floor(rnd(5))], 2.2) } else { c.st = 'load'; c.t = rnd(3, 8); this.pack(c); c.p.cargo!.scale.setScalar(0.01) } } }
      else { const D = this.town.at('door' + c.door), f = this.town.facing('door' + c.door), p = L.at(L.len); c.p.place(p, dt, Math.atan2(-f.x, -f.z)); if (c.t < 1.1 && c.p.cargo) { const o = c.p.cargo; o.updateWorldMatrix(true, false); const w = o.getWorldPosition(V()); this.g.add(o); o.position.copy(w); o.rotation.set(0, c.p.yaw, 0); c.p.cargo = null; const box = new THREE.Box3().setFromObject(o); this.drops.push({ o, t: rnd(38, 70), door: c.door, y: D.y + w.y - box.min.y }); this.delivered++; c.p.a.hop.v = 4 } if (c.t < 0) { c.st = 'back'; c.s = 0; c.v = 0 } }
      c.p.a.root.visible = near < 60
    }
    for (const d of this.drops) { d.t -= dt; d.o.position.y = damp(d.o.position.y, d.y, 9, dt); if (d.t < 0.35) d.o.scale.setScalar(Math.max(0.01, d.t < 0.2 ? d.t * 5 : 1.15)); if (d.t < 0) { d.o.removeFromParent(); if (d.door) this.busy.delete(d.door) } } this.drops = this.drops.filter(d => d.t > 0)
    // two porters, one bath
    this.tubS += dt * 0.85; const q = this.tubPath.at(this.tubS), a = this.tubPath.at(this.tubS + 0.9), b = this.tubPath.at(this.tubS - 0.9), yaw = Math.atan2(a.x - b.x, a.z - b.z), sw = Math.sin(t * 1.3); this.tub.position.set(q.x, 5.15 + sw * 0.07, q.z); this.tub.rotation.set(Math.sin(t * 1.1) * 0.05, yaw - Math.PI / 2, sw * 0.045, 'YXZ'); this.tub.updateMatrixWorld(); this.pair.forEach((p, i) => { const e = this.tub.localToWorld(V(i ? -1.12 : 1.12, 0.05, 0)); p.grip = 1; p.cargo = p.cargo ?? null; p.place(e.add(V(0, 0.03 * Math.sin(t * 2.2 + i * 2), 0)), dt, yaw); p.a.bones.aL.rotation.z = -0.35; p.a.bones.aR.rotation.z = 0.35 })
    this.foam -= dt; if (this.foam < 0) { this.foam = rnd(0.12, 0.4); this.bubbles.emit(this.tub.localToWorld(V(rnd(-0.6, 0.6), -0.2, rnd(-0.3, 0.3))), V(rnd(-0.2, 0.2), rnd(0.1, 0.4), rnd(-0.2, 0.2)), rnd(0.04, 0.11), rnd(2, 4)) }
    this.soakT -= dt; if (this.soakT < 0 && Math.hypot(q.x - x.player.x, q.z - x.player.z) < 10) { this.soakT = rnd(8, 15); x.bark(this.soak.npc, ['Left a bit! LEFT!', 'I asked for it delivered. I didn\u2019t say empty.', 'Don\u2019t look up, dear.', 'It\u2019s going cold!', 'Lovely evening for it.'][Math.floor(rnd(5))], 2.8) }
    for (const c of this.cars) { c.u = (c.u + (c.v * dt) / c.len) % 1; const p = c.line.getPointAt(c.u), n = c.line.getPointAt((c.u + 0.012) % 1), m = c.line.getPointAt((c.u + 0.05) % 1), y = Math.atan2(n.x - p.x, n.z - p.z), turn = wrap(Math.atan2(m.x - p.x, m.z - p.z) - y); c.o.position.copy(p); c.o.position.y += Math.sin(t * 1.4 + c.v) * 0.12; c.o.rotation.set(-(n.y - p.y) * 0.3, y, clamp(-turn * 0.8, -0.4, 0.4), 'YXZ') }
    this.bubbles.update(dt)
  }
}
