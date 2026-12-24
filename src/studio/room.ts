/** The rehearsal room: a small lit stage in the dark where any character can try any face, gesture, walk or scene, from any angle, at any speed. */
import * as THREE from 'three'
import { CLIPS, Gesture } from '../acting/clips'
import { Director, Script } from '../acting/director'
import type { Emotion } from '../acting/expressions'
import { Fx } from '../acting/fx'
import { Performer } from '../acting/performer'
import { face, guiltyPlunk, lastFry, notLaughing, ridiculous, Stage, suddenPanic } from '../acting/scenes'
import { Biped } from '../characters/actor'
import { dress, loadGLB } from '../core/assets'
import { clamp, damp, lerp, rad, wrap } from '../core/math'
import { casts, Shadow } from '../render/shadow'
import { paintTexture, U } from '../render/shared'

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z)
export type Who = 'ham' | 'plunk' | 'iris'
export const WHO: Who[] = ['ham', 'plunk', 'iris']
export interface Part { a: Biped; p: Performer }
export type SceneId = keyof typeof SCENES
export const SCENES = {
  guilty: { name: 'What pizza?', blurb: 'Plunk remembers the box.', cam: [0.16, 0.84, 4.1, 0.16] },
  ridiculous: { name: 'It doesn\u2019t count', blurb: 'Iris hears something.', cam: [0.0, 0.98, 5.0, 0] },
  panic: { name: 'Bath time', blurb: 'Ham left something running.', cam: [0.16, 0.95, 4.6, 0.25] },
  laugh: { name: 'Four pages', blurb: 'Plunk must not laugh.', cam: [0.0, 0.98, 5.0, 0] },
  fry: { name: 'The last fry', blurb: 'No eye contact.', cam: [0.0, 0.95, 4.7, 0.02] },
} as const
export interface Caption { who: string; text: string; left: number; at: THREE.Vector3 }

export class Room {
  scene = new THREE.Scene(); cam = new THREE.PerspectiveCamera(26, 1, 0.05, 120); fx = new Fx(80); dir = new Director(); cast = {} as Record<Who, Part>; solo: Who | null = 'plunk'
  props = new Map<string, THREE.Object3D>(); caption: Caption | null = null; playing: SceneId | null = null; onCue: (what: string, at: THREE.Vector3) => void = () => {}; onChar: (who: Who) => void = () => {}
  /** orbit: yaw, height looked at, distance, sideways */ orbit = { yaw: 0.25, y: 0.95, d: 3.6, x: 0, pitch: 0.06 }; private cur = { yaw: 0.25, y: 0.95, d: 3.6, x: 0, pitch: 0.06 }
  time = 0; rate = 1; paused = false; pace = 0; /** walk on the spot at this speed */ private shadow!: Shadow; private saved: Record<string, unknown> = {}; private ground!: THREE.Texture; private box!: THREE.Object3D; private fry!: THREE.Object3D; private carton!: THREE.Object3D; private stars: THREE.Points; private look: 'camera' | 'around' = 'camera'; ghost = V()
  constructor(private r: THREE.WebGLRenderer) {
    const n = 500, p = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, y = Math.random() * 1.6 - 0.45, k = 60 / Math.hypot(1, y); p.set([Math.cos(a) * k, y * k, Math.sin(a) * k], i * 3) } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); this.stars = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xcfc8e8, size: 2, sizeAttenuation: false })); this.scene.add(this.stars, this.fx.mesh)
  }
  async load() {
    this.enter(); const [set, bits] = await Promise.all([loadGLB('comedy.glb').then(g => dress(g, 'world')), loadGLB('bits.glb').then(g => dress(g, 'world')), ...WHO.map(async w => { const a = new Biped(); await a.load(w); a.warm = 0.04; casts(a.model); const p = new Performer(a, w); p.fx = this.fx; p.cue = (s, at) => this.onCue(s, at); a.onStep = h => { if (this.playing) this.onCue('step', a.root.position); void h }; this.cast[w] = { a, p }; this.scene.add(a.root) })])
    const take = (m: Map<string, THREE.Object3D>, n: string, cast = true) => { const o = m.get(n)!; o.removeFromParent(); o.position.set(0, 0, 0); this.scene.add(o); if (cast) casts(o); this.props.set(n, o); return o }
    take(set, 'stage', false); this.box = take(set, 'boxopen'); this.fry = take(bits, 'fry'); this.carton = take(set, 'carton'); take(set, 'table'); take(set, 'stagebench'); this.shadow = new Shadow(1024, 4.6); this.show('plunk')
  }
  /** borrow the renderer's shared settings, and hand them back afterwards */
  enter() { for (const k of ['uGround', 'uShadow', 'uShadowOn', 'uPower', 'uSoft', 'uPaint'] as const) this.saved[k] = U[k].value; this.saved.m = U.uShadowM.value.clone(); this.saved.rect = U.uGroundRect.value.clone(); if (!this.ground) { this.ground = new THREE.DataTexture(new Uint8Array([14, 255, 255, 255]), 1, 1); this.ground.needsUpdate = true } U.uGround.value = this.ground; U.uPaint.value ??= paintTexture(); U.uPower.value = 1; U.uSoft.value = 0.35 }
  leave() { this.dir.cancel(); for (const k of ['uGround', 'uShadow', 'uShadowOn', 'uPower', 'uSoft', 'uPaint'] as const) (U[k] as { value: unknown }).value = this.saved[k]; U.uShadowM.value.copy(this.saved.m as THREE.Matrix4); U.uGroundRect.value.copy(this.saved.rect as THREE.Vector4); this.shadow?.rt.dispose() }

  private put(w: Who, x: number, z: number, yaw: number) { const { a, p } = this.cast[w]; a.root.position.set(x, 0, z); a.root.rotation.y = yaw; a.root.visible = true; a.speed = 0; a.turn = 0; a.sit = 0; p.free = true; p.turn = this.solo ? 1.2 : 0.55; p.focus = null; p.care = 0; p.stop(); p.unlook(); p.settle() }
  private bare() { for (const w of WHO) this.cast[w].a.root.visible = false; for (const n of ['boxopen', 'fry', 'carton', 'stagebench', 'table']) this.props.get(n)!.visible = false; this.caption = null; this.pace = 0; this.fx.clear() }
  /** one person, alone on the stage */
  show(w: Who) { this.dir.cancel(); this.playing = null; this.bare(); this.solo = w; this.put(w, 0, 0, 0); const p = this.cast[w].p; p.focus = () => (this.look === 'camera' ? this.cam.position : null); p.care = 1; this.frame('body') }
  frame(k: 'body' | 'face') { const w = this.solo ?? 'ham', h = { ham: 1.42, plunk: 1.10, iris: 1.36 }[w], o = this.orbit; Object.assign(o, k === 'face' ? { y: h, d: w === 'ham' ? 2.15 : 1.75, x: 0 } : { y: w === 'plunk' ? 0.76 : 0.86, d: 4.1, x: 0 }) }
  turn(yaw: number) { this.orbit.yaw = this.cur.yaw + wrap(yaw - this.cur.yaw) }
  feel(e: Emotion | null, k = 1) { const p = this.cast[this.solo ?? 'plunk'].p; p.fidget = false; if (e) p.feel(e, k); else p.settle() }
  do(g: Gesture) { const p = this.cast[this.solo ?? 'plunk'].p; if (CLIPS[g].loop && p.b.act.has(g)) { p.stop(g); return false } p.do(g); return !!CLIPS[g].loop }
  say(text: string, e: Emotion, k = 1) { const w = this.solo ?? 'plunk'; this.line(w, text, e, k); const p = this.cast[w].p; p.after(this.caption!.left - 0.7, () => p.hush()) }
  private line(w: Who, text: string, e?: Emotion, k = 0.9) { const { a, p } = this.cast[w], secs = 0.35 + text.length * 0.052; p.say(text, e, k); a.talking = secs; this.caption = { who: w, text, left: secs + 0.7, at: a.bonePos('head') }; this.onChar(w); return secs }
  private get stage(): Stage { return { fx: this.fx, line: (p, t, e, k) => this.line(WHO.find(w => this.cast[w].p === p)!, t, e, k), sound: (w, at) => this.onCue(w, at) } }

  play(id: SceneId) {
    this.dir.cancel(); this.bare(); this.solo = null; this.playing = id; const { ham: H, plunk: P, iris: I } = this.cast, c = SCENES[id].cam; Object.assign(this.orbit, { yaw: c[0], y: c[1], d: c[2], x: c[3], pitch: 0.05 }); let s: Script
    if (id === 'guilty') { this.put('plunk', 0, 0, 0.1); this.box.visible = true; this.box.position.set(0.66, 0.02, 0.40); this.box.rotation.y = -0.4; s = guiltyPlunk(this.stage, P.p, () => this.cam.position, this.box, V(0.40, 0.02, -0.62), { side: 1 }) }
    else if (id === 'ridiculous') { this.put('plunk', -0.92, 0.10, 0.42); this.put('ham', 0.95, 0.15, -0.42); this.put('iris', 3.6, -0.70, -Math.PI / 2); s = ridiculous(this.stage, P.p, I.p, H.p, V(0.02, 0, -0.70), V(-3.6, 0, -0.95)) }
    else if (id === 'panic') { this.put('ham', 0, 0.1, 0.18); s = suddenPanic(this.stage, H.p, V(4.2, 0, -0.9), { line: 'Quietest evening in ages. I even ran a b\u2026' }) }
    else if (id === 'laugh') { this.put('plunk', -0.98, -0.12, 0.36); this.put('iris', 0.0, 0.0, 0.05); this.put('ham', 1.02, -0.10, -0.40); s = notLaughing(this.stage, P.p, I.p, H.p) }
    else { this.put('plunk', -0.92, -0.05, 0.38); this.put('iris', 0.02, -0.42, 0); this.put('ham', 0.98, -0.02, -0.42); this.props.get('table')!.visible = this.carton.visible = this.fry.visible = true; this.props.get('table')!.position.set(0.02, 0, 0.42); this.carton.position.set(0.02, 0.44, 0.42); this.fry.position.set(0.035, 0.645, 0.42); this.fry.rotation.set(0.1, 0, -0.22); this.fry.scale.setScalar(1.45); s = lastFry(this.stage, P.p, I.p, H.p, this.fry) }
    return this.dir.run('scene', s).then(ok => { if (this.playing === id) { this.caption = null; if (ok) this.playing = null } return ok })
  }
  update(dt: number) {
    const real = dt; dt = this.paused ? 0 : dt * this.rate; this.time += dt; U.uTime.value += dt; this.dir.update(dt); if (this.caption && (this.caption.left -= dt) < 0) this.caption = null
    for (const w of WHO) { const { a, p } = this.cast[w]; if (!a.root.visible) continue; if (this.solo === w) a.speed = damp(a.speed, this.pace, 6, dt); if (dt > 0) { a.headYaw = damp(a.headYaw, 0, 6, dt); a.headPitch = damp(a.headPitch, 0, 6, dt); a.gaze.yaw = damp(a.gaze.yaw, 0, 10, dt); a.gaze.pitch = damp(a.gaze.pitch, 0, 10, dt); p.update(dt, a.speed > 0.2); a.update(dt); a.root.updateMatrixWorld(true) } if (this.caption?.who === w) this.caption.at.copy(a.bonePos('head')) }
    this.fx.update(dt); const c = this.cur, o = this.orbit, k = 1 - Math.exp(-7 * real); c.yaw += (o.yaw - c.yaw) * k; c.y = lerp(c.y, o.y, k); c.d = lerp(c.d, o.d, k); c.x = lerp(c.x, o.x, k); c.pitch = lerp(c.pitch, o.pitch, k)
  }
  snap() { Object.assign(this.cur, this.orbit) }
  /** draw into part of the canvas. inset: how much of the view the controls are covering, as fractions, so the actor stays in the clear part */
  render(w: number, h: number, inset = { right: 0, bottom: 0 }) {
    const r = this.r, c = this.cur, C = this.cam, vw = w * (1 - inset.right), vh = h * (1 - inset.bottom), px = r.getPixelRatio(), trio = this.playing && this.playing !== 'guilty', wide = clamp((vw / vh) / (trio ? 1.36 : 1.0), 0.45, 1); const D = c.d / wide ** (this.playing ? 1 : 0.55); C.aspect = w / h; C.fov = 26; const t = V(c.x * Math.cos(c.yaw), c.y, -c.x * Math.sin(c.yaw)); C.position.set(Math.sin(c.yaw) * Math.cos(c.pitch), Math.sin(c.pitch), Math.cos(c.yaw) * Math.cos(c.pitch)).multiplyScalar(D).add(t); C.position.y = Math.max(0.12, C.position.y); C.lookAt(t)
    const full = 2 * Math.tan(rad(13)), sc = h / vh; C.fov = THREE.MathUtils.radToDeg(2 * Math.atan((full / 2) * sc)); C.setViewOffset(w, h, (w - vw) / 2, (h - vh) / 2, w, h); C.updateProjectionMatrix(); C.updateMatrixWorld()
    r.info.reset(); this.shadow.render(r, this.scene, V(0, 0, 0)); U.uInk.value.set(3.4, 1.0, (full * sc / 1080) * (w < h ? 0.85 : 1), 0.62); U.uRes.value.set(w * px, h * px); r.setRenderTarget(null); r.setViewport(0, 0, w, h); r.setScissorTest(false); r.setClearColor(0x050709); r.clear(); r.render(this.scene, C)
  }
  /** where the speech bubble goes, in pixels */
  bubble(w: number, h: number) { const c = this.caption; if (!c) return null; const p = c.at.clone().add(V(0, c.who === 'plunk' ? 0.52 : 0.62, 0)).project(this.cam); return { x: (p.x * 0.5 + 0.5) * w, y: (0.5 - p.y * 0.5) * h, text: c.text } }
}
export { face }
