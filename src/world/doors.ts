/**
 * Doors.
 * On a ship they open before you get there and shut once you've gone. They've been doing it for everybody on this lane for ninety years, and nobody
 * has ever said thank you to one. Each of them has some weight to it: it lets go of its seal, gets moving, glides, and is caught by something soft.
 */
import * as THREE from 'three'
import { clamp, damp, rnd } from '../core/math'
import { recut } from '../render/cutaway'

/** what it's just done, for whoever makes the noises */
export type Noise = 'unlatch' | 'go' | 'stop' | 'back' | 'shut' | 'stick' | 'free'
/** two halves; one whole one, into the wall; or straight up, in pieces */
export type How = 'split' | 'single' | 'lift'
/** one bit of a door: where it's from, which way it goes, and which one it is from the bottom */
export interface Leaf { o: THREE.Object3D; h: THREE.Vector3; d: number; i: number }
const EASE = { on: 10, off: 7.5, top: 2.5 }, BACK = { on: 3.2, off: 2.4, top: 1.25 }

export class Door {
  /** 0 is shut */ open = 0; want = 0; hold = 0; leaves: Leaf[] = []; /** what its little light's up to */ lamp: Lamp | null = null; onNoise: (d: Door, n: Noise) => void = () => {}
  /** out of its seal, and ready to go */ private loose = 0; private v = 0; private linger = 0; private jam = 0; private due = false; private T = 0; /** how many people it's let through */ times = 0
  constructor(public name: string, public p: THREE.Vector3, public yaw: number, public w: number, public locked: boolean, /** none: it's one of the old ones, and just goes */ public how: How | null = null, public h = 2.1, public near = 2, /** it's always done it */ public sticks = false) {}
  /** is somebody at p, going at v, about to want it? Walking past doesn't count */
  sees(p: THREE.Vector3, vx = 0, vz = 0) {
    const dx = this.p.x - p.x, dz = this.p.z - p.z, l = Math.hypot(dx, dz), s = Math.min(6, Math.hypot(vx, vz)); if (Math.abs(p.y - this.p.y) > 1.3) return false
    if (l < this.near * 0.6 || (this.open > 0.02 && l < this.near)) return true; return s > 0.35 && l < this.near + s * 0.42 && (dx * vx + dz * vz) / (l * Math.hypot(vx, vz)) > 0.74
  }
  /** somebody wants it, or nobody does */
  ask(on: boolean, dt: number) { if (!this.how) { this.want = on ? 1 : 0; return } if (on) { this.linger = 0.7; this.want = 1 } else if ((this.linger -= dt) < 0) this.want = 0 }
  update(dt: number) {
    if (!this.how) { this.open = damp(this.open, this.want, 7, dt); this.place(); return } this.T += dt
    if (this.want && this.open === 0 && this.loose < 1) { if (this.loose === 0) { this.say('unlatch'); this.due = this.sticks && Math.random() < 0.7 } this.loose = Math.min(1, this.loose + dt / 0.11); if (this.loose >= 1) { this.say('go'); this.times++ } this.place(); return }
    if (!this.want && this.open === 0) { if (this.loose > 0) { this.loose = Math.max(0, this.loose - dt / 0.16); this.place() } return }
    // it gets this far, and has a think
    if (this.jam > 0) { this.jam -= dt; if (this.jam <= 0) { this.v = 1.9; this.say('free') } else { this.place(Math.sin(this.T * 88) * 0.008 * (this.jam > 0.34 ? 1 : 0.35)); return } }
    const d = this.want - this.open; if (d === 0) return; const up = d > 0, m = up ? EASE : BACK, aim = Math.sign(d) * Math.min(m.top, Math.sqrt(2 * m.off * Math.abs(d)) + 0.05); if (!up && this.v >= 0 && this.open > 0.9) this.say('back')
    this.v += clamp(aim - this.v, -(up ? m.off * 3 : m.on) * dt, (up ? m.on : BACK.on * 5) * dt); let to = this.open + this.v * dt
    if (up && this.due && to > 0.55) { this.due = false; this.jam = rnd(0.45, 0.7); this.v = 0; this.open = 0.55; this.say('stick'); this.place(); return }
    if ((this.want - to) * d <= 0 || Math.abs(this.want - to) < 0.0015) { to = this.want; this.v = 0; this.say(up ? 'stop' : 'shut') } this.open = clamp(to, 0, 1); this.place()
  }
  /** once it's in the wall it's in the wall, however thin the wall is. Nobody sees any more of a door than you can through the doorway */
  pocket() {
    const c = Math.cos(this.yaw), s = -Math.sin(this.yaw), uPocket = { value: new THREE.Vector4(this.p.x, this.p.z, c, s) }, uPocketW = { value: new THREE.Vector2(this.w / 2 + 0.03, this.p.y + this.h + 0.03) }, made = new Map<THREE.Material, THREE.ShaderMaterial>()
    for (const { o } of this.leaves) o.traverse(q => { const m = (q as THREE.Mesh).material as THREE.ShaderMaterial | undefined; if (!m?.isShaderMaterial || q.name === 'hull' || !/varying vec3 vW/.test(m.fragmentShader)) return; let k = made.get(m); if (!k) { k = new THREE.ShaderMaterial({ name: m.name + '-door', side: m.side, transparent: m.transparent, depthWrite: m.depthWrite, vertexShader: m.vertexShader, defines: { ...m.defines }, uniforms: { ...m.uniforms, uPocket, uPocketW }, fragmentShader: m.fragmentShader.replace('void main() {', 'uniform vec4 uPocket; uniform vec2 uPocketW; void main() { if (abs(dot(vW.xz - uPocket.xy, uPocket.zw)) > uPocketW.x || vW.y > uPocketW.y) discard;') }); recut(m, k); made.set(m, k) } (q as THREE.Mesh).material = k })
    return [...made.values()]
  }
  private say(n: Noise) { this.onNoise(this, n) }
  /** put the leaves where they've got to. off: and a bit of a shake */
  place(off = 0) {
    const k = this.open + off, g = this.how ? this.loose * 0.013 : 0; for (const { o, h, d, i } of this.leaves) {
      const c = Math.cos(o.rotation.y), s = -Math.sin(o.rotation.y); if (this.how === 'lift') { const n = this.leaves.length, st = this.h / n; o.position.set(h.x, h.y + Math.max(0, k * this.h - i * st) + g, h.z); continue }
      const go = this.how === 'single' ? d * k * this.w * 0.93 : d * (k * this.w * 0.44 + g), back = this.how === 'single' ? g : 0; o.position.set(h.x + c * go + s * back, h.y, h.z + s * go - c * back)
    }
  }
}

/** The light by a door. It knows who's allowed: white for anybody, teal for whoever lives here, amber if you'll have to ask, red if they've gone to bed */
export class Lamp {
  mat = new THREE.ShaderMaterial({ uniforms: { uC: { value: new THREE.Color() } }, vertexShader: 'varying vec3 vW; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }', fragmentShader: 'uniform vec3 uC; varying vec3 vW; void main() { gl_FragColor = vec4(uC, 1.0); }' })
  private c = new THREE.Color(); private k = 0.6; private T = 0; private t = 0; private kind: keyof typeof SAYS = 'rest'
  constructor(public home: keyof typeof SAYS = 'rest') { this.kind = home; this.c.setRGB(...SAYS[home]) }
  /** for so many seconds, and then back to how it was */
  say(kind: keyof typeof SAYS, secs = 2.4) { if (this.kind !== kind) this.T = 0; this.kind = kind; this.t = secs }
  update(dt: number) {
    this.T += dt; if (this.t > 0 && (this.t -= dt) <= 0) this.kind = this.home; const [r, g, b] = SAYS[this.kind], w = 1 - Math.exp(-9 * dt), T = this.T; this.c.r += (r - this.c.r) * w; this.c.g += (g - this.c.g) * w; this.c.b += (b - this.c.b) * w
    // a hello is two slow blinks; a ring goes on until somebody comes
    const want = this.kind === 'hello' ? 1.25 - 0.45 * Math.max(0, Math.cos(T * 8.6)) * Math.exp(-T * 0.9) : this.kind === 'ring' ? 0.75 + 0.45 * Math.sin(T * 5.2) : this.kind === 'no' ? 1 : this.t > 0 ? 1 : 0.82; this.k = damp(this.k, want, 12, dt); this.mat.uniforms.uC.value.copy(this.c).multiplyScalar(this.k)
  }
}
const SAYS: Record<'rest' | 'hello' | 'ring' | 'no' | 'ask', [number, number, number]> = { rest: [0.93, 0.96, 0.90], hello: [0.42, 0.95, 0.86], ring: [1.0, 0.74, 0.26], ask: [1.0, 0.76, 0.34], no: [0.98, 0.33, 0.24] }
