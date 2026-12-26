import * as THREE from 'three'
import { dress, loadGLB, track } from '../core/assets'
import { clamp, damp, lerp, rad, rnd, sat, smooth, Spring } from '../core/math'
import { Aside } from '../render/aside'
import { CAST } from '../render/shadow'
import { U } from '../render/shared'
import { FaceRig } from '../acting/facerig'
import { mouthMaterial, Mouth, Moulds } from '../acting/mouth'
import { Act } from '../acting/body'
import { Eye, EyeDef } from './face'

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q = () => new THREE.Quaternion()
export type Side = 'L' | 'R'
export interface ArmPose { swing: number; out: number; bend: number; inw: number; twist?: number }
export const ARM = (swing = 0, out = 12, bend = 14, inw = 0.15): ArmPose => ({ swing, out, bend, inw })

export type Reach = Partial<Record<Side, { p: THREE.Vector3; w: number; pole?: THREE.Vector3 }>>

/** is this what people are drawn with, rather than what they're holding? */
const made = new WeakMap<THREE.Material, boolean>(), flesh = (m: THREE.ShaderMaterial) => { let k = made.get(m); if (k === undefined) made.set(m, (k = !!m.isShaderMaterial && (!!m.defines?.ACTOR || /void thin\(\)/.test(m.fragmentShader) && !/ifdef ACTOR/.test(m.fragmentShader)))); return k }

/** A skinned character with a face. Rest bones all have identity axes: +z forward, +x the character's left. */
export class Actor {
  /** the drawn line round them */ private lines: THREE.Object3D[] = []; /** down the road, where nobody can see the whites of their eyes */ far = false
  set distant(on: boolean) { if (on === this.far) return; this.far = on; for (const l of this.lines) l.visible = !on; for (const e of this.eyes) e.far = on }
  root = new THREE.Group(); model!: THREE.Object3D; bones: Record<string, THREE.Bone> = {}; rest: Record<string, THREE.Vector3> = {}; meta: any = {}
  eyes: Eye[] = []; mouthMat: THREE.ShaderMaterial | null = null; bodyMat!: THREE.ShaderMaterial
  /** the plain face for this moment; feelings (this.face) are laid over it */
  mood: { open: number; low: number; mouth: Mouth } = { open: 0.86, low: 0, mouth: 'smile' }
  talking = 0; gaze = { yaw: 0, pitch: 0 } // eyes, relative to head
  /** a gesture's say in where the eyes go and how wide they are */ glance = { x: 0, y: 0, lid: 0 }
  face = new FaceRig(this); time = rnd(100)
  async load(name: string) {
    const s = await track(loadGLB(name + '.glb')); this.model = s; dress(s, 'actor', { unique: true }); s.traverse(o => { if (o.name === 'hull' || o.name === 'ink') this.lines.push(o) }); this.root.add(s); this.root.name = name
    const top = s.children[0]; this.meta = top.userData
    s.traverse(o => { if ((o as THREE.Bone).isBone) { this.bones[o.name] = o as THREE.Bone } })
    let mouth: THREE.SkinnedMesh | null = null, body: THREE.SkinnedMesh | null = null; s.updateMatrixWorld(true); for (const k in this.bones) this.rest[k] = this.bones[k].getWorldPosition(V())
    s.traverse(o => { const m = o as THREE.SkinnedMesh; if (!m.isSkinnedMesh) return; m.frustumCulled = false
      if (m.name === 'mouth') { mouth = m } else if (/^body/.test(m.name)) { // the loader renames it when a bone has the same name
        body = m; this.bodyMat = m.material as THREE.ShaderMaterial; m.layers.enable(CAST) } })
    for (const d of this.meta.eyes as EyeDef[]) { const e = new Eye(d, this.meta.eyes.length === 1); this.bones[d.bone].add(e.g); this.eyes.push(e) }
    const mo = this.bodyMat.uniforms as unknown as Moulds; if (mouth) { const [w, h] = this.face.fit(mouth, body, mo); this.mouthMat = mouthMaterial(h / w, this.meta.mouthScale ?? 1, { uMouldC: mo.uMouldC, uMouldV: mo.uMouldV }); (mouth as THREE.SkinnedMesh).material = this.mouthMat; (mouth as THREE.SkinnedMesh).renderOrder = 2 }
    return this
  }
  /** whether they've had to step out of the picture */ readonly aside = new Aside(); private away = { value: 0 }; private bare: THREE.Object3D[] = []
  /** 0 is here, 1 is not. What they're holding goes when they do */
  get gone() { return this.away.value }
  set gone(v: number) {
    const was = this.away.value; if (v === was) return; if (!was) this.claim(); this.away.value = v
    if (v > 0.5 && was <= 0.5) this.root.traverse(o => { const m = (o as THREE.Mesh).material as THREE.ShaderMaterial | undefined; if (m && !flesh(m) && o.layers.isEnabled(0)) { o.layers.disable(0); this.bare.push(o) } }); else if (v <= 0.5 && this.bare.length) { for (const o of this.bare) o.layers.enable(0); this.bare = [] }
  }
  /** whatever they're made of, and wearing, listens to them and to nobody else */
  private claim() {
    this.root.traverse(o => { const q = o as THREE.Mesh, m = q.material as THREE.ShaderMaterial | undefined; if (!m || !flesh(m) || m.uniforms.uGone === this.away) return
      if (m.uniforms === (U as any) || m.uniforms.uGone !== U.uGone) { const k = new THREE.ShaderMaterial({ name: m.name, side: m.side, transparent: m.transparent, depthWrite: m.depthWrite, polygonOffset: m.polygonOffset, polygonOffsetFactor: m.polygonOffsetFactor, polygonOffsetUnits: m.polygonOffsetUnits, defines: { ...m.defines }, uniforms: { ...m.uniforms, uGone: this.away }, vertexShader: m.vertexShader, fragmentShader: m.fragmentShader }); q.material = k } else m.uniforms.uGone = this.away })
  }
  set warm(v: number) { this.bodyMat.uniforms.uWarm.value = v; for (const e of this.eyes) e.warm = v }
  setMouth(m: Mouth) { this.mood.mouth = m }
  blinkNow() { this.face.blinkNow() }
  update(dt: number) { this.time += dt; this.face.update(dt) }
  bonePos(n: string, out = V()) { return this.bones[n].getWorldPosition(out) }
}

const FWD = V(0, 0, 1), tmpQ = Q(), tmpQ2 = Q(), a1 = V(), a2 = V(), a3 = V()
const qE = (x: number, y: number, z: number, o: THREE.EulerOrder = 'YXZ') => Q().setFromEuler(new THREE.Euler(x, y, z, o))

/** outfits, once each */
const hung = new Map<string, Promise<THREE.Object3D>>()
export const wardrobe = (name: string) => { let p = hung.get(name); if (!p) { p = loadGLB(name + '.glb').then(s => { dress(s, 'actor', { unique: true }); return s }); hung.set(name, p) } return p }

/** Two-legged rig driven by procedural gait: planted feet through IK, everything else layered on springs. */
export class Biped extends Actor {
  // inputs
  speed = 0; turn = 0; grounded = true; vy = 0; sit = 0; /** flat on his back, this high up */ lie = 0; bed = { h: 0.66, z: 0.62 }; /** or on his front: how much, on how much of a slope */ prone = { k: 0, tilt: 0, h: 0.13, z: 0 }; runAt = 3.1; walkStride = 1.02; runStride = 1.95
  headYaw = 0; headPitch = 0; headRoll = 0; armL = ARM(); armR = ARM(); armBlend = 0; posture = { lean: 0, chest: 0, neck: 0, hip: 0, side: 0 }
  reach: Reach = {} // chest-space hand targets
  seat = { h: 0.5, z: 0, knee: 0.0, spread: 0.1, feet: 0.0, swing: 0 }
  phase = 0; onStep: ((hard: number) => void) | null = null; breath = 1; scaleBody = 1
  /** gestures, laid over everything else */ act = new Act(this)
  /** a way of walking. 1 is ordinary for most; sway and toe are what make a waddle */ gait = { bounce: 1, sway: 1, swing: 1, nod: 1, lean: 0, out: 0, bend: 0, toe: 0, lift: 1, wide: 0, stoop: 0 }
  private hy = 0; private hp = 0; private lean = new Spring(0, 9, 0.6); private roll = new Spring(0, 9, 0.55); squash = new Spring(0, 21, 0.33); private bob = new Spring(0, 16, 0.4)
  private fins: Record<string, [Spring, Spring]> = {}; private packS = new Spring(0, 19, 0.28); private packR = new Spring(0, 14, 0.3); private idleShift = 0; private air = 0; private pv = 0; private lastStep = [false, false]; private headV = 0; private lastHeadYaw = 0; private spk = new Spring(0, 22, 0.25); private bph = 0; private soft: Record<string, Spring> = {}; private armRest: THREE.Vector3[] = []; get headNow() { return [this.hy, this.hp] as const }
  private L!: { a: number; b: number; H: THREE.Vector3; d0: THREE.Vector3; d1: THREE.Vector3; F: THREE.Vector3 }[]
  private A: Record<string, { u: THREE.Vector3; f: THREE.Vector3; la: number; lb: number }[]> = {}
  async load(name: string) { await super.load(name); this.ready(); this.act.measure(); this.update(0.001); return this }
  /** work out the lengths of everything from the way they stand */
  protected ready() {
    const r = this.rest, side = ['L', 'R'] as Side[]
    this.L = !r.legL ? [] : side.map(s => ({ a: r['leg' + s].distanceTo(r['shin' + s]), b: r['shin' + s].distanceTo(r['foot' + s]), H: r['leg' + s].clone().sub(r.hips), d0: r['shin' + s].clone().sub(r['leg' + s]).normalize(), d1: r['foot' + s].clone().sub(r['shin' + s]).normalize(), F: r['foot' + s].clone() }))
    for (const p of ['', 'b']) if (r[p + 'armL']) this.A[p] = side.map(s => ({ u: r[p + 'fore' + s].clone().sub(r[p + 'arm' + s]).normalize(), f: r[p + 'hand' + s].clone().sub(r[p + 'fore' + s]).normalize(), la: r[p + 'arm' + s].distanceTo(r[p + 'fore' + s]), lb: r[p + 'fore' + s].distanceTo(r[p + 'hand' + s]) }))
    for (const k in this.bones) if (/^(fin|flop|ant)/.test(k)) this.fins[k] = [new Spring(0, /2/.test(k) ? 11 : 15, 0.24), new Spring(0, /2/.test(k) ? 10 : 13, 0.24)]
    if (r.armL) this.armRest = side.map(s => this.bones['arm' + s].position.clone())
  }
  /** change clothes: the same bones, eyes and mouth in somebody else's jumper */
  async wear(name: string) { this.swap(await wardrobe(name)) }
  swap(o: THREE.Object3D) {
    const get = (r: THREE.Object3D, hull: boolean) => { let m: THREE.SkinnedMesh | null = null; r.traverse(q => { const k = q as THREE.SkinnedMesh; if (k.isSkinnedMesh && (hull ? k.name === 'hull' : /^body/.test(k.name))) m = k }); return m as THREE.SkinnedMesh | null }
    for (const h of [false, true]) { const a = get(this.model, h), b = get(o, h); if (a && b) a.geometry = b.geometry }
  }
  land(v: number) { this.squash.v -= clamp(v * 0.55, 0.6, 4.2); this.bob.v -= v * 0.12 }
  hop() { this.squash.v += 2.4 }
  update(dt: number) {
    super.update(dt); const B = this.bones, t = this.time, sp = this.speed, sitw = this.sit, X = this.act.step(dt), F = this.face.now, G = this.gait; this.glance.x = X.ex; this.glance.y = X.ey; this.glance.lid = X.lid
    const move = smooth(0.05, 0.9, sp) * (1 - sitw), run = smooth(2.2, this.runAt + 0.9, sp), idle = 1 - move
    this.air = damp(this.air, this.grounded ? 0 : 1, this.grounded ? 18 : 12, dt); const air = this.air
    const stride = lerp(this.walkStride, this.runStride, run) * this.scaleBody, beta = lerp(0.60, 0.36, run); if (move > 0.01 && this.grounded) this.phase = (this.phase + (sp * dt) / stride) % 1
    const ph = this.phase, tau = Math.PI * 2, s2 = Math.sin(ph * tau), c2 = Math.cos(ph * tau)
    // --- hips
    const bobW = (0.022 * Math.cos((ph + 0.18) * tau * 2) - 0.012) * G.bounce, bobR = -0.050 * Math.cos((ph + 0.32) * tau * 2) - 0.03
    this.bph += dt * (1.9 + F.puffing * 6); const breathe = Math.sin(this.bph) * this.breath * (1 + F.puffing * 2.4), tr = F.shake * 0.018, jit = tr ? Math.sin(t * 71) * tr : 0, shift = Math.sin(t * 0.43) * 0.016 + Math.sin(t * 0.21 + 2) * 0.010
    this.idleShift = damp(this.idleShift, shift * idle * (1 - sitw), 5, dt); this.lean.step(lerp(rad(3.5), rad(15), run) * move + rad(this.posture.lean + X.lean + F.lean + G.lean * move), dt); this.roll.step(clamp(-this.turn * (0.045 + 0.045 * run), -0.3, 0.3) * move, dt)
    const acc = dt > 0 ? (this.vy - this.pv) / dt : 0; this.pv = this.vy; const sq = clamp(this.squash.step(X.sq, dt), -0.34, 0.30) + clamp(this.vy * 0.018, -0.06, 0.09) * air
    const hy = this.rest.hips.y * (1 + sq * 0.55) + (lerp(bobW, bobR, run) * move + breathe * 0.0035 * idle - 0.012 * idle * (1 - sitw)) * this.scaleBody + this.posture.hip + X.hip + F.hip
    const hipsY = lerp(hy, this.seat.h, sitw), hipsZ = lerp(0, this.seat.z, sitw)
    this.model.position.set(0, Math.max(0, X.up), 0); const flop = this.prone; if (this.lie > 0 || flop.k > 0 || this.model.rotation.x) { const k = this.lie; this.model.rotation.x = -k * Math.PI / 2 + flop.k * (Math.PI / 2 - flop.tilt); this.model.position.y += k * this.bed.h + flop.k * flop.h; this.model.position.z = k * this.bed.z + flop.k * flop.z } B.hips.position.set(this.idleShift + X.shift + jit * 0.5 + this.rest.hips.x + lerp(0.014, 0.004, run) * s2 * move * G.sway, hipsY, this.rest.hips.z + hipsZ); const tw = s2 * lerp(0.13, 0.20, run) * move
    const qH = qE(this.lean.x * 0.45 - air * 0.10, tw, this.roll.x + c2 * 0.035 * move * G.sway - (this.idleShift + X.shift) * 1.6, 'YXZ'); B.hips.quaternion.copy(qH)
    const sd = rad(this.posture.side + X.side + F.side), cp = rad(this.posture.chest + X.chest + F.chest + G.stoop), nk = rad(this.posture.neck + X.neck + F.neck), wv = rad(X.twist); B.spine.quaternion.copy(qE(this.lean.x * 0.40 + breathe * 0.008, -tw * 0.9 + wv * 0.4, -c2 * 0.02 * move * G.sway + (this.idleShift + X.shift) * 1.2 + sd * 0.5)); B.chest.quaternion.copy(qE(this.lean.x * 0.15 + cp + breathe * 0.012, -tw * 0.9 + wv * 0.6 + jit, (this.idleShift + X.shift) * 0.9 + sd * 0.5 - c2 * 0.03 * move * (G.sway - 1)))
    const k = 1 + breathe * 0.011 + sq * -0.35; B.chest.scale.set(k, 1 + sq * 0.3, k + breathe * 0.008)
    // --- head: aims independently of the body so it stays readable
    this.hy = damp(this.hy, clamp(this.headYaw, -1.25, 1.25), 9, dt); this.hp = damp(this.hp, this.headPitch, 9, dt); const nod = lerp(0.02, 0.05, run) * Math.cos((ph + 0.05) * tau * 2) * move * G.nod, hY = this.hy + X.hy + F.headY, hP = this.hp + X.hp + F.headP, hs = clamp(F.sq + X.hsq, -0.3, 0.35)
    B.neck.quaternion.copy(qE(-this.lean.x * 0.5 + nk + hP * 0.35, hY * 0.4, -this.roll.x * 0.5 + (X.hr + F.headR) * 0.35)); B.head.quaternion.copy(qE(-this.lean.x * 0.42 - nk * 0.6 - cp * 0.6 + hP * 0.65 + nod, hY * 0.6, this.headRoll + (X.hr + F.headR) * 0.65 - sd * 0.5 - this.roll.x * 0.4 + Math.sin(t * 0.7) * 0.012 * idle + jit)); B.head.scale.set(1 - hs * 0.45, 1 + hs, 1 - hs * 0.45)
    // --- legs
    for (let i = 0; i < this.L.length; i++) {
      const s = i ? 'R' : 'L', sg = i ? -1 : 1, l = this.L[i], p = (ph + (i ? 0.5 : 0)) % 1, S = beta * stride; let z: number, y = 0, pitch = 0
      if (p < beta) { const q = p / beta; z = lerp(S / 2, -S / 2, q); const hl = smooth(lerp(0.52, 0.42, run), 1, q); pitch = lerp(lerp(-0.42, -0.08, run) * (1 - smooth(0, 0.22, q)), lerp(0.85, 0.95, run), hl); y = hl * 0.105 + (1 - smooth(0, 0.22, q)) * 0.012 }
      else { const q = (p - beta) / (1 - beta), e = q * q * (3 - 2 * q); z = lerp(-S / 2, S / 2, lerp(q, e, 0.75)); y = lerp(0.105, 0.012, q) + Math.sin(Math.PI * Math.pow(q, 0.85)) * lerp(0.075, 0.20, run); pitch = lerp(lerp(0.85, 1.2, run), lerp(-0.42, -0.08, run), smooth(0.05, 0.9, q)) }
      const down = p < beta; if (down && !this.lastStep[i] && move > 0.5 && this.grounded) this.onStep?.(run); this.lastStep[i] = down
      const T = V(l.F.x + sg * 0.006 * idle, l.F.y, l.F.z + 0.012 * sg * idle), g = V(l.F.x * lerp(0.92, 0.72, run), l.F.y + y * this.scaleBody, l.F.z + z); g.x += sg * G.wide; g.y += y * (G.lift - 1) * this.scaleBody; T.lerp(g, move); let fp = pitch * move, fy = sg * (lerp(0.20, 0.06, move) + G.toe)
      if (air > 0.01) { const up = this.vy > 0 ? 1 : 0.35; T.lerp(V(l.F.x, l.F.y + (i ? 0.17 : 0.07) * up + 0.03, l.F.z + (i ? 0.12 : -0.13)), air); fp = lerp(fp, i ? 0.15 : 0.65, air) }
      if (sitw > 0) { const kick = this.seat.swing * Math.sin(t * 2.6 + i * 2.2); T.lerp(V(sg * (this.seat.spread + Math.abs(l.F.x) * 0.5), l.F.y + this.seat.feet + Math.abs(kick) * 0.03, hipsZ + l.a * 0.98 + this.seat.knee + kick * 0.09), sitw); fp = lerp(fp, -kick * 0.35, sitw); fy = sg * 0.12 }
      if (flop.k > 0) { fp = lerp(fp, 1.15, flop.k); T.x += sg * 0.05 * flop.k } const fw = i ? X.fRw : X.fLw; if (fw > 0.01) { T.x += sg * (i ? X.fRx : X.fLx); T.y += i ? X.fRy : X.fLy; T.z += i ? X.fRz : X.fLz; fp += i ? X.fRp : X.fLp }
      this.leg(i, s, T, fp, fy, qH)
    }
    // --- arms: swing, or a posed arm, or a hand target
    const sw = lerp(30, 62, run), eb = lerp(16, 86, run)
    for (let i = 0; i < 2; i++) {
      const s = i ? 'R' : 'L' as Side, q = Math.sin((ph + (i ? 0 : 0.5)) * tau + 0.35), base = i ? this.armR : this.armL, w = this.armBlend
      const g: ArmPose = { swing: q * sw * move * G.swing - (this.lean.x * 40) + Math.sin(t * 0.95 + i * 1.7) * 2.2 * idle, out: lerp(13, 20, run) + Math.max(0, -q) * 5 * move + breathe * 0.8 * idle + G.out, bend: eb * move + 12 + G.bend * move + Math.max(0, q) * 26 * move * (1 - run) + idle * 4, inw: lerp(0.18, 0.42, run) }
      if (air > 0.01) { const up = clamp(this.vy * 0.12, -0.6, 0.8); g.swing = lerp(g.swing, 18 + up * 30, air); g.out = lerp(g.out, 62 + up * -18, air); g.bend = lerp(g.bend, 38, air) }
      const sh = (i ? X.shR : X.shL) + F.shrug, R0 = this.armRest[i]; B['arm' + s].position.set(R0.x, R0.y + sh * 0.055 * this.act.palm / 0.06, R0.z + Math.max(0, sh) * 0.012); const H = this.act.hand(s, dt)
      this.arm(i, s, { swing: lerp(g.swing, base.swing, w), out: lerp(g.out, base.out, w), bend: lerp(g.bend, base.bend, w), inw: lerp(g.inw, base.inw, w) }, '', this.reach, H)
    }
    // --- secondary motion
    const yawRate = dt > 0 ? (this.hy + this.root.rotation.y - this.lastHeadYaw) / dt : 0; this.lastHeadYaw = this.hy + this.root.rotation.y; this.headV = damp(this.headV, clamp(yawRate, -9, 9), 20, dt)
    const drive = clamp(acc * 0.010, -0.6, 0.6) * air + (lerp(0.10, 0.30, run) * Math.sin((ph + 0.1) * tau * 2) * move) + this.squash.v * 0.10 + Math.sin(t * 1.35) * 0.025
    for (const n in this.fins) { const [a, b] = this.fins[n], sg = /L$/.test(n) ? 1 : -1, two = /2/.test(n); a.step(F.perk * (two ? 0.42 : 0.30) + drive * (two ? 1.35 : 0.8) - clamp(this.vy * 0.07, -0.55, 0.45) * air + (two ? 0.10 : 0.06) * run * move, dt); b.step((-this.headV * 0.055) * (two ? 1.3 : 0.8) + run * move * 0.16, dt)
      B[n].quaternion.copy(qE(clamp(b.x, -0.7, 0.7) * 0.6 + run * move * 0.12, clamp(b.x, -0.8, 0.8) * 0.5, sg * clamp(a.x, -0.9, 1.0))) }
    if (B.pack) { this.packS.step(-drive * 0.5, dt); this.packR.step(this.roll.x * 0.8 + s2 * 0.05 * move, dt); B.pack.position.y = this.packRest.y + clamp(this.packS.x, -0.05, 0.05) * 0.9; B.pack.quaternion.copy(qE(clamp(-this.packS.x * 0.7 - run * move * 0.05, -0.25, 0.12), 0, this.packR.x)) }
    if (B.hood) B.hood.quaternion.copy(qE(this.packS.x * 0.4, 0, 0)); if (B.spikes) { this.spk.step(-drive * 0.7 - run * move * 0.10 - F.perk * 0.16, dt); B.spikes.quaternion.copy(qE(clamp(this.spk.x, -0.5, 0.4), 0, -this.headV * 0.012)); B.spikes.scale.set(1, 1 + clamp(F.perk, -1, 1) * 0.16, 1); for (let i = 0; i < 3; i++) { const b = B['spk' + i]; if (b) b.quaternion.copy(qE((i - 1) * -0.20 * F.perk + this.spk.x * 0.3 * (i + 1), 0, 0)) } }
    // --- soft things: hair, a cap that is only resting there, a stomach
    const S = (k: string, w: number, z: number) => (this.soft[k] ??= new Spring(0, w, z)), pop = X.hsq * 3 + F.sq * 3 + this.vy * 0.05 * air
    for (let i = 0; i < 6; i++) { const b = B['hair' + i], c = B['hair' + i + 'b']; if (!b) break; const out = i % 2 ? 1 : -1, sw = S('hw' + i, 17 - i, 0.16).step(-this.headV * 0.06 - (this.roll.x + X.hr) * 0.5, dt), fw = S('hf' + i, 15 + i, 0.17).step(-drive * 0.9 + run * move * -0.22 - hP * 0.10 - (1 - Math.max(0, F.perk)) * 0.02 * i, dt), fold = F.perk < 0 ? F.perk * 0.75 : 0; b.quaternion.copy(qE(fw * 0.8 + fold, 0, sw)); b.scale.y = 1 + Math.max(0, F.perk) * 0.28; if (c) c.quaternion.copy(qE(fw * 1.3 + fold * 0.8, 0, sw * 1.5 + out * 0.04 * F.shake * Math.sin(t * 40))) }
    if (B.cap) { const y = S('cap', 19, 0.30).step(Math.max(0, pop) * 0.12 + Math.max(0, F.perk) * 0.012, dt), r = S('capr', 15, 0.28).step(-this.headV * 0.022 - this.vy * 0.02 * air, dt); B.cap.position.y = this.bindOf('cap').y + Math.max(-0.004, y); B.cap.quaternion.copy(qE(-Math.max(0, y) * 1.6 + r * 0.3, r, Math.max(0, y) * 0.8)) }
    if (B.belly) { const j = S('belly', 16, 0.20).step(-drive * 0.25 + (this.squash.v * 0.03) + move * 0.10 * Math.sin((ph + 0.2) * tau * 2) * G.bounce, dt), q = 1 + clamp(j, -0.14, 0.14) + F.puffing * 0.03 * Math.sin(this.bph); B.belly.scale.set(1 / Math.sqrt(q), q, 1 / Math.sqrt(q)); B.belly.position.y = this.bindOf('belly').y + clamp(j, -0.14, 0.14) * 0.10 }
  }
  private binds: Record<string, THREE.Vector3> = {}; private bindOf(k: string) { return (this.binds[k] ??= this.rest[k].clone().sub(this.rest[this.bones[k].parent!.name])) }
  private _pr?: THREE.Vector3; private get packRest() { return (this._pr ??= this.rest.pack.clone().sub(this.rest[this.bones.pack.parent!.name])) }
  private leg(i: number, s: Side, T: THREE.Vector3, pitch: number, yaw: number, qH: THREE.Quaternion) {
    const l = this.L[i], B = this.bones, H = a1.copy(l.H).applyQuaternion(qH).add(B.hips.position), to = a2.subVectors(T, H); let D = to.length(); const mx = (l.a + l.b) * 0.9995
    if (D > mx) { to.multiplyScalar(mx / D); D = mx } D = Math.max(D, Math.abs(l.a - l.b) + 0.01); const dir = to.clone().normalize(), x = (l.a * l.a - l.b * l.b + D * D) / (2 * D), h = Math.sqrt(Math.max(0, l.a * l.a - x * x))
    const pole = a3.set((i ? -1 : 1) * 0.16, 0, 1).applyAxisAngle(V(0, 1, 0), yaw * 0.6); pole.addScaledVector(dir, -pole.dot(dir)).normalize(); const K = dir.clone().multiplyScalar(x).addScaledVector(pole, h)
    const qA = Q().setFromUnitVectors(l.d0, K.clone().normalize()), qB = Q().setFromUnitVectors(l.d1, dir.multiplyScalar(D).sub(K).normalize()), qF = qE(pitch, yaw, 0)
    B['leg' + s].quaternion.copy(tmpQ.copy(qH).invert().multiply(qA)); B['shin' + s].quaternion.copy(tmpQ2.copy(qA).invert().multiply(qB)); B['foot' + s].quaternion.copy(tmpQ.copy(qB).invert().multiply(qF))
    const toe = B['toe' + s]; if (toe) toe.quaternion.copy(qE(-clamp(pitch, 0, 0.75) * 0.8, 0, 0))
  }
  protected arm(i: number, s: Side, p: ArmPose, pre = '', reach = this.reach, over?: ReturnType<Act['hand']>) {
    const A = this.A[pre][i], B = this.bones, sg = i ? -1 : 1, th = rad(p.swing), al = rad(p.out), e = rad(p.bend); const posed = (th: number, al: number, e: number, inw: number, u: THREE.Vector3, f: THREE.Vector3) => { u.set(sg * Math.sin(al), -Math.cos(al) * Math.cos(th), Math.cos(al) * Math.sin(th)); const bd = V(-sg * inw, 0.12 + Math.max(0, Math.sin(th)) * 0.8, 1); bd.addScaledVector(u, -bd.dot(u)).normalize(); f.copy(u).multiplyScalar(Math.cos(e)).addScaledVector(bd, Math.sin(e)) }, u = V(), f = V(); posed(th, al, e, p.inw, u, f)
    const r = reach[s]; if (r && r.w > 0) {
      const S = B[pre + 'arm' + s].position, to = r.p.clone().sub(S), D = clamp(to.length(), Math.abs(A.la - A.lb) + 0.02, (A.la + A.lb) * 0.998); to.normalize(); const x = (A.la * A.la - A.lb * A.lb + D * D) / (2 * D), h = Math.sqrt(Math.max(0, A.la * A.la - x * x)), pole = (r.pole ?? V(sg * 0.7, -1, -0.35)).clone(); pole.addScaledVector(to, -pole.dot(to)).normalize()
      const K = to.clone().multiplyScalar(x).addScaledVector(pole, h); u.lerp(K.clone().normalize(), r.w).normalize(); f.lerp(to.multiplyScalar(D).sub(K).normalize(), r.w).normalize() }
    // a gesture on top: its own pose, its own place to put the palm, or something between the two
    if (over && over.w > 0.005) {
      const gu = V(), gf = V(); posed(rad(over.pose[0]), rad(over.pose[1]), rad(over.pose[2]), over.pose[3], gu, gf)
      if (over.r > 0.005) { const S = B[pre + 'arm' + s].position, lb = A.lb + this.act.palm, to = over.p.clone().sub(S), D = clamp(to.length(), Math.abs(A.la - lb) + 0.02, (A.la + lb) * 0.998); to.normalize(); const x = (A.la * A.la - lb * lb + D * D) / (2 * D), h = Math.sqrt(Math.max(0, A.la * A.la - x * x)), pole = over.pole.clone(); pole.addScaledVector(to, -pole.dot(to)).normalize(); const K = to.clone().multiplyScalar(x).addScaledVector(pole, h); gu.lerp(K.clone().normalize(), over.r).normalize(); gf.lerp(to.multiplyScalar(D).sub(K).normalize(), over.r).normalize() }
      u.lerp(gu, over.w).normalize(); f.lerp(gf, over.w).normalize() }
    const qU = Q().setFromUnitVectors(A.u, u), qF = Q().setFromUnitVectors(A.f, f); B[pre + 'arm' + s].quaternion.copy(qU); B[pre + 'fore' + s].quaternion.copy(qU.clone().invert().multiply(qF)); B[pre + 'hand' + s].quaternion.copy(over && over.w > 0.005 ? qE(over.rot.x * over.w, over.rot.y * over.w, over.rot.z * over.w) : qE(0, 0, 0))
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
