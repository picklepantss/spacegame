import * as THREE from 'three'
import { dress, loadGLB, track } from '../core/assets'
import { clamp, damp, lerp, rad, rnd, sat, smooth, Spring } from '../core/math'
import { CAST } from '../render/shadow'
import { Eye, EyeDef, Mouth, mouthMaterial, MOUTHS } from './face'

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q = () => new THREE.Quaternion()
export type Side = 'L' | 'R'
export interface ArmPose { swing: number; out: number; bend: number; inw: number; twist?: number }
export const ARM = (swing = 0, out = 12, bend = 14, inw = 0.15): ArmPose => ({ swing, out, bend, inw })

export type Reach = Partial<Record<Side, { p: THREE.Vector3; w: number; pole?: THREE.Vector3 }>>

/** A skinned character with a face. Rest bones all have identity axes: +z forward, +x the character's left. */
export class Actor {
  root = new THREE.Group(); model!: THREE.Object3D; bones: Record<string, THREE.Bone> = {}; rest: Record<string, THREE.Vector3> = {}; meta: any = {}
  eyes: Eye[] = []; mouthMat: THREE.ShaderMaterial | null = null; bodyMat!: THREE.ShaderMaterial
  // face state
  mood: { open: number; low: number; mouth: Mouth } = { open: 0.86, low: 0, mouth: 'smile' }
  talking = 0; private blinkT = rnd(1, 4); private blink = 0; private flap = 0; private lookX = 0; private lookY = 0; private sacT = 0; private sacX = 0; private sacY = 0
  gaze = { yaw: 0, pitch: 0 } // eyes, relative to head
  time = rnd(100)
  async load(name: string) {
    const s = await track(loadGLB(name + '.glb')); this.model = s; dress(s, 'actor', { unique: true }); this.root.add(s); this.root.name = name
    const top = s.children[0]; this.meta = top.userData
    s.traverse(o => { if ((o as THREE.Bone).isBone) { this.bones[o.name] = o as THREE.Bone } })
    s.updateMatrixWorld(true); for (const k in this.bones) this.rest[k] = this.bones[k].getWorldPosition(V())
    s.traverse(o => { const m = o as THREE.SkinnedMesh; if (!m.isSkinnedMesh) return; m.frustumCulled = false
      if (m.name === 'mouth') { this.mouthMat = mouthMaterial(); m.material = this.mouthMat; m.renderOrder = 2 } else if (m.name === 'body') { this.bodyMat = m.material as THREE.ShaderMaterial; m.layers.enable(CAST) } })
    for (const d of this.meta.eyes as EyeDef[]) { const e = new Eye(d); this.bones[d.bone].add(e.g); this.eyes.push(e) }
    return this
  }
  set warm(v: number) { this.bodyMat.uniforms.uWarm.value = v; for (const e of this.eyes) e.warm = v }
  setMouth(m: Mouth) { if (this.mouthMat) this.mouthMat.uniforms.uFrame.value = MOUTHS.indexOf(m) }
  blinkNow() { this.blink = 1 }
  protected face(dt: number) {
    this.blinkT -= dt; if (this.blinkT < 0) { this.blink = 1; this.blinkT = Math.random() < 0.18 ? 0.22 : rnd(1.6, 5.5) }
    this.blink = Math.max(0, this.blink - dt / 0.17); const b = this.blink > 0 ? 1 - Math.abs(this.blink * 2 - 1) : 0
    this.sacT -= dt; if (this.sacT < 0) { this.sacT = rnd(0.5, 2.4); this.sacX = rnd(-0.12, 0.12); this.sacY = rnd(-0.07, 0.07) }
    this.lookX = damp(this.lookX, this.gaze.yaw + this.sacX, 26, dt); this.lookY = damp(this.lookY, this.gaze.pitch + this.sacY, 26, dt)
    for (const e of this.eyes) { e.set(lerp(this.mood.open - e.d.rest, 0, sat(b * 1.25)), this.mood.low); e.look(this.lookX - rad(e.d.yaw) * 0.78, this.lookY - rad(e.d.pitch) * 0.8) }
    if (this.talking > 0) { this.talking -= dt; this.flap -= dt; if (this.flap < 0) { this.flap = rnd(0.06, 0.13); this.setMouth((['ah', 'ee', 'oh', 'mm', 'ah', 'laugh'] as Mouth[])[Math.floor(rnd(6))]) } } else this.setMouth(this.mood.mouth)
  }
  update(dt: number) { this.time += dt; this.face(dt) }
  bonePos(n: string, out = V()) { return this.bones[n].getWorldPosition(out) }
}

const FWD = V(0, 0, 1), tmpQ = Q(), tmpQ2 = Q(), a1 = V(), a2 = V(), a3 = V()
const qE = (x: number, y: number, z: number, o: THREE.EulerOrder = 'YXZ') => Q().setFromEuler(new THREE.Euler(x, y, z, o))

/** Two-legged rig driven by procedural gait: planted feet through IK, everything else layered on springs. */
export class Biped extends Actor {
  // inputs
  speed = 0; turn = 0; grounded = true; vy = 0; sit = 0; runAt = 3.1; walkStride = 1.02; runStride = 1.95
  headYaw = 0; headPitch = 0; headRoll = 0; armL = ARM(); armR = ARM(); armBlend = 0; posture = { lean: 0, chest: 0, neck: 0, hip: 0, side: 0 }
  reach: Reach = {} // chest-space hand targets
  seat = { h: 0.5, z: 0, knee: 0.0, spread: 0.1, feet: 0.0, swing: 0 }
  phase = 0; onStep: ((hard: number) => void) | null = null; breath = 1; scaleBody = 1
  private hy = 0; private hp = 0; private lean = new Spring(0, 9, 0.6); private roll = new Spring(0, 9, 0.55); squash = new Spring(0, 21, 0.33); private bob = new Spring(0, 16, 0.4)
  private fins: Record<string, [Spring, Spring]> = {}; private packS = new Spring(0, 19, 0.28); private packR = new Spring(0, 14, 0.3); private idleShift = 0; private air = 0; private pv = 0; private lastStep = [false, false]; private headV = 0; private lastHeadYaw = 0; private spk = new Spring(0, 22, 0.25)
  private L!: { a: number; b: number; H: THREE.Vector3; d0: THREE.Vector3; d1: THREE.Vector3; F: THREE.Vector3 }[]
  private A: Record<string, { u: THREE.Vector3; f: THREE.Vector3; la: number; lb: number }[]> = {}
  async load(name: string) {
    await super.load(name); const r = this.rest, side = ['L', 'R'] as Side[]
    this.L = !r.legL ? [] : side.map(s => ({ a: r['leg' + s].distanceTo(r['shin' + s]), b: r['shin' + s].distanceTo(r['foot' + s]), H: r['leg' + s].clone().sub(r.hips), d0: r['shin' + s].clone().sub(r['leg' + s]).normalize(), d1: r['foot' + s].clone().sub(r['shin' + s]).normalize(), F: r['foot' + s].clone() }))
    for (const p of ['', 'b']) if (r[p + 'armL']) this.A[p] = side.map(s => ({ u: r[p + 'fore' + s].clone().sub(r[p + 'arm' + s]).normalize(), f: r[p + 'hand' + s].clone().sub(r[p + 'fore' + s]).normalize(), la: r[p + 'arm' + s].distanceTo(r[p + 'fore' + s]), lb: r[p + 'fore' + s].distanceTo(r[p + 'hand' + s]) }))
    for (const k in this.bones) if (/^(fin|flop|ant)/.test(k)) this.fins[k] = [new Spring(0, /2/.test(k) ? 11 : 15, 0.24), new Spring(0, /2/.test(k) ? 10 : 13, 0.24)]
    return this
  }
  land(v: number) { this.squash.v -= clamp(v * 0.55, 0.6, 4.2); this.bob.v -= v * 0.12 }
  hop() { this.squash.v += 2.4 }
  update(dt: number) {
    super.update(dt); const B = this.bones, t = this.time, sp = this.speed, sitw = this.sit
    const move = smooth(0.05, 0.9, sp) * (1 - sitw), run = smooth(2.2, this.runAt + 0.9, sp), idle = 1 - move
    this.air = damp(this.air, this.grounded ? 0 : 1, this.grounded ? 18 : 12, dt); const air = this.air
    const stride = lerp(this.walkStride, this.runStride, run) * this.scaleBody, beta = lerp(0.60, 0.36, run); if (move > 0.01 && this.grounded) this.phase = (this.phase + (sp * dt) / stride) % 1
    const ph = this.phase, tau = Math.PI * 2, s2 = Math.sin(ph * tau), c2 = Math.cos(ph * tau)
    // --- hips
    const bobW = 0.022 * Math.cos((ph + 0.18) * tau * 2) - 0.012, bobR = -0.050 * Math.cos((ph + 0.32) * tau * 2) - 0.03
    const breathe = Math.sin(t * 1.9) * this.breath, shift = Math.sin(t * 0.43) * 0.016 + Math.sin(t * 0.21 + 2) * 0.010
    this.idleShift = damp(this.idleShift, shift * idle * (1 - sitw), 5, dt); this.lean.step(lerp(rad(3.5), rad(15), run) * move + rad(this.posture.lean), dt); this.roll.step(clamp(-this.turn * (0.045 + 0.045 * run), -0.3, 0.3) * move, dt)
    const acc = dt > 0 ? (this.vy - this.pv) / dt : 0; this.pv = this.vy; const sq = clamp(this.squash.step(0, dt), -0.34, 0.26) + clamp(this.vy * 0.018, -0.06, 0.09) * air
    const hy = this.rest.hips.y * (1 + sq * 0.55) + (lerp(bobW, bobR, run) * move + breathe * 0.0035 * idle - 0.012 * idle * (1 - sitw)) * this.scaleBody + this.posture.hip
    const hipsY = lerp(hy, this.seat.h, sitw), hipsZ = lerp(0, this.seat.z, sitw)
    B.hips.position.set(this.idleShift + this.rest.hips.x + lerp(0.014, 0.004, run) * s2 * move, hipsY, this.rest.hips.z + hipsZ); const tw = s2 * lerp(0.13, 0.20, run) * move
    const qH = qE(this.lean.x * 0.45 - air * 0.10, tw, this.roll.x + c2 * 0.035 * move - this.idleShift * 1.6, 'YXZ'); B.hips.quaternion.copy(qH)
    B.spine.quaternion.copy(qE(this.lean.x * 0.40 + breathe * 0.008, -tw * 0.9, -c2 * 0.02 * move + this.idleShift * 1.2 + rad(this.posture.side) * 0.5)); B.chest.quaternion.copy(qE(this.lean.x * 0.15 + rad(this.posture.chest) + breathe * 0.012, -tw * 0.9, this.idleShift * 0.9 + rad(this.posture.side) * 0.5))
    const k = 1 + breathe * 0.011 + sq * -0.35; B.chest.scale.set(k, 1 + sq * 0.3, k + breathe * 0.008)
    // --- head: aims independently of the body so it stays readable
    this.hy = damp(this.hy, clamp(this.headYaw, -1.25, 1.25), 9, dt); this.hp = damp(this.hp, this.headPitch, 9, dt); const nod = lerp(0.02, 0.05, run) * Math.cos((ph + 0.05) * tau * 2) * move
    B.neck.quaternion.copy(qE(-this.lean.x * 0.5 + rad(this.posture.neck) + this.hp * 0.35, this.hy * 0.4, -this.roll.x * 0.5)); B.head.quaternion.copy(qE(-this.lean.x * 0.42 - rad(this.posture.neck) * 0.6 - rad(this.posture.chest) * 0.6 + this.hp * 0.65 + nod, this.hy * 0.6, this.headRoll - this.roll.x * 0.4 + Math.sin(t * 0.7) * 0.012 * idle))
    // --- legs
    for (let i = 0; i < this.L.length; i++) {
      const s = i ? 'R' : 'L', sg = i ? -1 : 1, l = this.L[i], p = (ph + (i ? 0.5 : 0)) % 1, S = beta * stride; let z: number, y = 0, pitch = 0
      if (p < beta) { const q = p / beta; z = lerp(S / 2, -S / 2, q); const hl = smooth(lerp(0.52, 0.42, run), 1, q); pitch = lerp(lerp(-0.42, -0.08, run) * (1 - smooth(0, 0.22, q)), lerp(0.85, 0.95, run), hl); y = hl * 0.105 + (1 - smooth(0, 0.22, q)) * 0.012 }
      else { const q = (p - beta) / (1 - beta), e = q * q * (3 - 2 * q); z = lerp(-S / 2, S / 2, lerp(q, e, 0.75)); y = lerp(0.105, 0.012, q) + Math.sin(Math.PI * Math.pow(q, 0.85)) * lerp(0.075, 0.20, run); pitch = lerp(lerp(0.85, 1.2, run), lerp(-0.42, -0.08, run), smooth(0.05, 0.9, q)) }
      const down = p < beta; if (down && !this.lastStep[i] && move > 0.5 && this.grounded) this.onStep?.(run); this.lastStep[i] = down
      const T = V(l.F.x + sg * 0.006 * idle, l.F.y, l.F.z + 0.012 * sg * idle), g = V(l.F.x * lerp(0.92, 0.72, run), l.F.y + y * this.scaleBody, l.F.z + z); T.lerp(g, move); let fp = pitch * move, fy = sg * lerp(0.20, 0.06, move)
      if (air > 0.01) { const up = this.vy > 0 ? 1 : 0.35; T.lerp(V(l.F.x, l.F.y + (i ? 0.17 : 0.07) * up + 0.03, l.F.z + (i ? 0.12 : -0.13)), air); fp = lerp(fp, i ? 0.15 : 0.65, air) }
      if (sitw > 0) { const kick = this.seat.swing * Math.sin(t * 2.6 + i * 2.2); T.lerp(V(sg * (this.seat.spread + Math.abs(l.F.x) * 0.5), l.F.y + this.seat.feet + Math.abs(kick) * 0.03, hipsZ + l.a * 0.98 + this.seat.knee + kick * 0.09), sitw); fp = lerp(fp, -kick * 0.35, sitw); fy = sg * 0.12 }
      this.leg(i, s, T, fp, fy, qH)
    }
    // --- arms: swing, or a posed arm, or a hand target
    const sw = lerp(30, 62, run), eb = lerp(16, 86, run)
    for (let i = 0; i < 2; i++) {
      const s = i ? 'R' : 'L' as Side, q = Math.sin((ph + (i ? 0 : 0.5)) * tau + 0.35), base = i ? this.armR : this.armL, w = this.armBlend
      const g: ArmPose = { swing: q * sw * move - (this.lean.x * 40) + Math.sin(t * 0.95 + i * 1.7) * 2.2 * idle, out: lerp(13, 20, run) + Math.max(0, -q) * 5 * move + breathe * 0.8 * idle, bend: eb * move + 12 + Math.max(0, q) * 26 * move * (1 - run) + idle * 4, inw: lerp(0.18, 0.42, run) }
      if (air > 0.01) { const up = clamp(this.vy * 0.12, -0.6, 0.8); g.swing = lerp(g.swing, 18 + up * 30, air); g.out = lerp(g.out, 62 + up * -18, air); g.bend = lerp(g.bend, 38, air) }
      this.arm(i, s, { swing: lerp(g.swing, base.swing, w), out: lerp(g.out, base.out, w), bend: lerp(g.bend, base.bend, w), inw: lerp(g.inw, base.inw, w) })
    }
    // --- secondary motion
    const yawRate = dt > 0 ? (this.hy + this.root.rotation.y - this.lastHeadYaw) / dt : 0; this.lastHeadYaw = this.hy + this.root.rotation.y; this.headV = damp(this.headV, clamp(yawRate, -9, 9), 20, dt)
    const drive = clamp(acc * 0.010, -0.6, 0.6) * air + (lerp(0.10, 0.30, run) * Math.sin((ph + 0.1) * tau * 2) * move) + this.squash.v * 0.10 + Math.sin(t * 1.35) * 0.025
    for (const n in this.fins) { const [a, b] = this.fins[n], sg = /L$/.test(n) ? 1 : -1, two = /2/.test(n); a.step(drive * (two ? 1.35 : 0.8) - clamp(this.vy * 0.07, -0.55, 0.45) * air + (two ? 0.10 : 0.06) * run * move, dt); b.step((-this.headV * 0.055) * (two ? 1.3 : 0.8) + run * move * 0.16, dt)
      B[n].quaternion.copy(qE(clamp(b.x, -0.7, 0.7) * 0.6 + run * move * 0.12, clamp(b.x, -0.8, 0.8) * 0.5, sg * clamp(a.x, -0.9, 1.0))) }
    if (B.pack) { this.packS.step(-drive * 0.5, dt); this.packR.step(this.roll.x * 0.8 + s2 * 0.05 * move, dt); B.pack.position.y = this.packRest.y + clamp(this.packS.x, -0.05, 0.05) * 0.9; B.pack.quaternion.copy(qE(clamp(-this.packS.x * 0.7 - run * move * 0.05, -0.25, 0.12), 0, this.packR.x)) }
    if (B.hood) B.hood.quaternion.copy(qE(this.packS.x * 0.4, 0, 0)); if (B.spikes) { this.spk.step(-drive * 0.7 - run * move * 0.10, dt); B.spikes.quaternion.copy(qE(clamp(this.spk.x, -0.4, 0.4), 0, -this.headV * 0.012)) }
  }
  private _pr?: THREE.Vector3; private get packRest() { return (this._pr ??= this.rest.pack.clone().sub(this.rest[this.bones.pack.parent!.name])) }
  private leg(i: number, s: Side, T: THREE.Vector3, pitch: number, yaw: number, qH: THREE.Quaternion) {
    const l = this.L[i], B = this.bones, H = a1.copy(l.H).applyQuaternion(qH).add(B.hips.position), to = a2.subVectors(T, H); let D = to.length(); const mx = (l.a + l.b) * 0.9995
    if (D > mx) { to.multiplyScalar(mx / D); D = mx } D = Math.max(D, Math.abs(l.a - l.b) + 0.01); const dir = to.clone().normalize(), x = (l.a * l.a - l.b * l.b + D * D) / (2 * D), h = Math.sqrt(Math.max(0, l.a * l.a - x * x))
    const pole = a3.set((i ? -1 : 1) * 0.16, 0, 1).applyAxisAngle(V(0, 1, 0), yaw * 0.6); pole.addScaledVector(dir, -pole.dot(dir)).normalize(); const K = dir.clone().multiplyScalar(x).addScaledVector(pole, h)
    const qA = Q().setFromUnitVectors(l.d0, K.clone().normalize()), qB = Q().setFromUnitVectors(l.d1, dir.multiplyScalar(D).sub(K).normalize()), qF = qE(pitch, yaw, 0)
    B['leg' + s].quaternion.copy(tmpQ.copy(qH).invert().multiply(qA)); B['shin' + s].quaternion.copy(tmpQ2.copy(qA).invert().multiply(qB)); B['foot' + s].quaternion.copy(tmpQ.copy(qB).invert().multiply(qF))
    const toe = B['toe' + s]; if (toe) toe.quaternion.copy(qE(-clamp(pitch, 0, 0.75) * 0.8, 0, 0))
  }
  protected arm(i: number, s: Side, p: ArmPose, pre = '', reach = this.reach) {
    const A = this.A[pre][i], B = this.bones, sg = i ? -1 : 1, th = rad(p.swing), al = rad(p.out), e = rad(p.bend); const u = V(sg * Math.sin(al), -Math.cos(al) * Math.cos(th), Math.cos(al) * Math.sin(th)), f = V()
    const bd = V(-sg * p.inw, 0.12 + Math.max(0, Math.sin(th)) * 0.8, 1); bd.addScaledVector(u, -bd.dot(u)).normalize(); f.copy(u).multiplyScalar(Math.cos(e)).addScaledVector(bd, Math.sin(e))
    const r = reach[s]; if (r && r.w > 0) {
      const S = B[pre + 'arm' + s].position, to = r.p.clone().sub(S), D = clamp(to.length(), Math.abs(A.la - A.lb) + 0.02, (A.la + A.lb) * 0.998); to.normalize(); const x = (A.la * A.la - A.lb * A.lb + D * D) / (2 * D), h = Math.sqrt(Math.max(0, A.la * A.la - x * x)), pole = (r.pole ?? V(sg * 0.7, -1, -0.35)).clone(); pole.addScaledVector(to, -pole.dot(to)).normalize()
      const K = to.clone().multiplyScalar(x).addScaledVector(pole, h); u.lerp(K.clone().normalize(), r.w).normalize(); f.lerp(to.multiplyScalar(D).sub(K).normalize(), r.w).normalize() }
    const qU = Q().setFromUnitVectors(A.u, u), qF = Q().setFromUnitVectors(A.f, f); B[pre + 'arm' + s].quaternion.copy(qU); B[pre + 'fore' + s].quaternion.copy(qU.clone().invert().multiply(qF)); B[pre + 'hand' + s].quaternion.copy(qE(0, 0, 0))
  }
}

/** Gerald: ten feet, five segments, one eye, no worries. */
export class Crawler extends Actor {
  speed = 0; phase = 0; headYaw = 0; headPitch = 0; wag = 1; sit = 0; private hy = 0; private hp = 0; private bend = 0; private lastYaw = 0
  update(dt: number) {
    super.update(dt); const B = this.bones, t = this.time, mv = smooth(0.03, 0.5, this.speed); this.phase += (this.speed * dt) / 0.34; const yr = dt > 0 ? clamp((this.root.rotation.y - this.lastYaw) / dt, -3, 3) : 0; this.lastYaw = this.root.rotation.y; this.bend = damp(this.bend, yr * 0.10, 6, dt)
    for (let i = 0; i < 5; i++) { const w = Math.sin(this.phase * Math.PI * 2 - i * 1.15), s = B['seg' + i]; s.position.y = this.rest['seg' + i].y - this.rest.body.y + (0.016 * w + 0.008) * mv + Math.sin(t * 1.7 - i * 0.5) * 0.003 - this.sit * i * 0.022; s.rotation.set(-0.12 * Math.cos(this.phase * Math.PI * 2 - i * 1.15) * mv, this.bend * (i - 1.5) + Math.sin(t * 0.6 + i) * 0.03, 0)
      for (const [k, o] of [['L', 0], ['R', 0.5]] as const) { const q = (this.phase + o + i * 0.23) % 1, f = B['foot' + i + k], a = this.rest['foot' + i + k], b = this.rest['seg' + i]; const lift = q > 0.6 ? Math.sin(((q - 0.6) / 0.4) * Math.PI) : 0, z = q < 0.6 ? lerp(0.07, -0.07, q / 0.6) : lerp(-0.07, 0.07, (q - 0.6) / 0.4); f.position.set(a.x - b.x, a.y - s.position.y - this.rest.body.y + lift * 0.055 * mv, a.z - b.z + z * mv); f.rotation.x = -lift * 0.5 * mv } }
    this.hy = damp(this.hy, clamp(this.headYaw, -1.2, 1.2), 7, dt); this.hp = damp(this.hp, this.headPitch, 7, dt); B.neck.rotation.set(this.hp * 0.4 + Math.sin(this.phase * 12.5) * 0.04 * mv, this.hy * 0.5, 0); B.head.rotation.set(this.hp * 0.6, this.hy * 0.5, Math.sin(t * 0.8) * 0.06)
    const wg = Math.sin(t * lerp(3, 13, this.wag)) * lerp(0.15, 0.7, this.wag); B.tail.rotation.set(0.1, wg * 0.6, wg)
  }
}
/** A runaway lump of sourdough. All squash, no skeleton worth the name. */
export class Blob extends Actor {
  speed = 0; sq = new Spring(0, 15, 0.22); lean = new Spring(0, 11, 0.3); headYaw = 0; air = 0
  update(dt: number) {
    super.update(dt); const B = this.bones, s = clamp(this.sq.step(0, dt), -0.45, 0.6) + Math.sin(this.time * 2.3) * 0.028, k = 1 / Math.sqrt(1 + s); this.lean.step(this.speed * 0.12, dt)
    B.hips.scale.set(k, 1 + s, k); B.body.rotation.set(this.lean.x * 0.6, 0, Math.sin(this.time * 1.7) * 0.05); B.top.rotation.set(this.lean.x * 0.5, clamp(this.headYaw, -1, 1) * 0.7, Math.sin(this.time * 1.7 - 0.7) * 0.09)
  }
}
