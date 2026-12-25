/**
 * Verbatim. He's been told what to do, and he's done it. If that isn't what you meant, he would respectfully draw your attention to what you said.
 * A wheel, a waistcoat, a spring, a lid. Everything he feels happens to the lid.
 */
import * as THREE from 'three'
import { dress, loadGLB } from '../core/assets'
import { clamp, damp, dampAngle, lerp, rnd, smooth, Spring, wrap } from '../core/math'
import type { Thing, Things } from '../render/things'

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), AX = 0.23, M = new THREE.Matrix4(), P = V(), S = V(1, 1, 1), Q = new THREE.Quaternion()
export const VERBATIM = { id: 'verbatim', name: 'Verbatim', colour: '#205d61', voice: 330, wave: 'triangle' as OscillatorType, face: [0.1, 0.2] as [number, number] }
type Mood = 'plain' | 'proud' | 'thinking' | 'puzzled' | 'alarmed' | 'shut'
const LIDS: Record<Mood, [open: number, tilt: number]> = { plain: [0.74, 0], proud: [0.42, -0.12], thinking: [0.55, 0.30], puzzled: [0.9, -0.34], alarmed: [1.1, -0.2], shut: [0, 0] }

export class Verbatim {
  root = new THREE.Group(); v = 0; yaw = 0; mood: Mood = 'plain'; talking = 0; /** not on the floor, for reasons he can explain */ lifted = false; /** on his glove, held up */ tray: Thing | null = null; away = true; /** where he's looking, if it's anywhere */ eyes: THREE.Vector3 | null = null; private tip = new THREE.Group(); private part: Record<string, THREE.Object3D> = {}
  private lean = new Spring(0, 7, 0.32); private side = new Spring(0, 8, 0.35); private neck = new Spring(0, 16, 0.18); private sway = new Spring(0, 11, 0.16); private was = 0; private wy = 0; private roll = 0; private hy = 0; private hp = 0; private op = 0.74; private ti = 0; private blink = 2; private T = 0; private up = 0; /** a bow, 0..1 */ bow = 0; private bk = 0; /** what the other arm is up to: 0 behind his back, 1 holding something out */ give = 0; private gk = 0; private bump = 0
  /** how many more times he's going to clap, and who wants to know each time he does */ claps = 0; onClap: (() => void) | null = null; private cl = 0; private ck = 0; /** going round and round on a table, 0..1 */ wipe = 0; private wk = 0; /** he's been told to look. He's looking */ stare = false
  get p() { return this.root.position }
  async load() {
    const s = dress(await loadGLB('verbatim.glb'), 'world', { hull: () => true }), g = (n: string) => s.get(n)!.clone(), T = this.tip, C = this.part, put = (o: THREE.Object3D, to: THREE.Object3D, x: number, y: number, z: number, k = '') => { o.position.set(x, y, z); to.add(o); if (k) C[k] = o; return o }
    T.position.y = AX; this.root.add(T); T.rotation.order = 'YXZ'; put(g('wheel'), this.root, 0, AX, 0, 'wheel'); put(g('body'), T, 0, 0, 0, 'body'); const h = new THREE.Group(); put(h, T, 0, 0.905, 0, 'head'); h.rotation.order = 'YXZ'; put(g('head'), h, 0, 0, 0)
    for (const [k, sg] of [['L', 1], ['R', -1]] as const) { const e = new THREE.Group(); put(e, h, sg * 0.060, 0.030, 0.128, 'eye' + k); e.add(g('eye')); put(g('lid'), e, 0, 0, 0, 'top' + k); const b = g('lid'); b.rotation.z = Math.PI; put(b, e, 0, 0, 0, 'low' + k); const a = new THREE.Group(); put(a, T, sg * 0.196, 0.725, 0, 'arm' + k); a.add(g('arm')); const f = new THREE.Group(); put(f, a, 0, -0.225, 0, 'fore' + k); f.add(g('fore')) }
    this.root.visible = false; return this
  }
  head(o = V()) { return this.part.head.getWorldPosition(o).add(P.set(0, 0.12, 0)) }
  /** a lid can only do so much, but it does it with conviction */
  ding() { this.neck.v += 2.4; this.bump = 1 }
  at(p: THREE.Vector3, yaw: number) { this.p.copy(p); this.yaw = this.wy = yaw; this.v = this.was = 0; return this }
  /** roll towards here. True when he's got there */
  to(q: THREE.Vector3, dt: number, v = 1.5, near = 0.14) { const p = this.p, x = q.x - p.x, z = q.z - p.z, d = Math.hypot(x, z); if (d < near) { this.v = damp(this.v, 0, 9, dt); return true } const y = Math.atan2(x, z), off = Math.abs(wrap(y - this.yaw)); this.yaw = dampAngle(this.yaw, y, 6, dt); this.v = damp(this.v, v * clamp(1.2 - off, 0, 1) * clamp(d / 0.7, 0.25, 1), 4.5, dt); const s = Math.min(d, this.v * dt); p.x += Math.sin(this.yaw) * s; p.z += Math.cos(this.yaw) * s; return false }
  face(q: THREE.Vector3, dt: number) { const y = Math.atan2(q.x - this.p.x, q.z - this.p.z); this.yaw = dampAngle(this.yaw, y, 7, dt); return Math.abs(wrap(y - this.yaw)) < 0.05 }
  update(dt: number) {
    this.root.visible = !this.away; if (this.away) return; const C = this.part, talk = this.talking > 0; this.T += dt; this.talking -= dt; this.root.rotation.y = this.yaw
    // a wheel under something tall: it leans the wrong way first
    const acc = dt > 0 ? (this.v - this.was) / dt : 0; this.was = this.v; const w = dt > 0 ? wrap(this.yaw - this.wy) / dt : 0; this.wy = this.yaw; this.roll += (this.v * dt) / 0.23; C.wheel.rotation.x = this.roll; const idle = Math.sin(this.T * 1.7) * 0.012 + Math.sin(this.T * 0.9) * 0.010
    this.bk = damp(this.bk, this.bow, 5, dt); const lx = this.lean.step(clamp(acc * 0.075 + this.v * 0.055, -0.3, 0.35), dt), lz = this.side.step(clamp(-w * this.v * 0.10, -0.25, 0.25), dt); this.tip.rotation.set(lx + idle + this.bk * 0.62, 0, lz + Math.sin(this.T * 1.3) * 0.010)
    // the head's on a spring
    if (this.eyes) { P.copy(this.eyes).sub(this.head(V())); const y = wrap(Math.atan2(P.x, P.z) - this.yaw); this.hy = damp(this.hy, clamp(y, -1.4, 1.4), 7, dt); this.hp = damp(this.hp, clamp(-Math.atan2(P.y, Math.hypot(P.x, P.z)), -0.5, 0.6), 7, dt) } else { this.hy = damp(this.hy, 0, 5, dt); this.hp = damp(this.hp, 0, 5, dt) }
    const n = this.neck.step(talk ? Math.sin(this.T * 19) * 0.10 : 0, dt), sw = this.sway.step(-lx * 0.8 - w * 0.02, dt), H = C.head; H.position.y = 0.905 + clamp(n, -0.3, 0.4) * 0.10; H.rotation.set(this.hp - lx * 0.7 + sw * 0.6 - this.bk * 0.2, this.hy, -lz * 0.6 + (this.mood === 'puzzled' ? 0.24 : this.mood === 'thinking' ? -0.12 : 0) * smooth(0, 1, 1))
    // two shutters each
    if ((this.blink -= dt) < 0) this.blink = rnd(2, 6); const b = this.blink < 0.14 && !this.stare ? 0 : 1, [o, t] = LIDS[this.mood]; this.op = damp(this.op, o * b, 26, dt); this.ti = damp(this.ti, t, 10, dt)
    for (const [k, sg] of [['L', 1], ['R', -1]] as const) { const q = this.op, a = C['top' + k], l = C['low' + k]; a.position.y = -0.002 + q * 0.050; a.rotation.z = this.ti * sg * (this.mood === 'proud' ? -1 : 1); l.position.y = 0.002 - Math.min(q, 0.9) * 0.048 }
    // one arm for the tray, one for the small of his back
    this.up = damp(this.up, this.tray ? 1 : 0, 6, dt); this.gk = damp(this.gk, this.give, 6, dt); const u = this.up, wob = Math.sin(this.T * 5) * 0.02 * Math.min(1, this.v), L = C.armL, R = C.armR; R.rotation.set(-0.75 * u + wob - 0.05, 0, -0.62 * u - 0.10); C.foreR.rotation.set(-1.95 * u, 0, 0.25 * u); L.rotation.set(0.55 - this.gk * 1.9, 0, 0.16 + this.gk * 0.1); C.foreL.rotation.set(-0.35 + 0.0 * u, 0, -1.45 * (1 - this.gk))
    this.ck = damp(this.ck, this.claps > 0 ? 1 : 0, 9, dt); if (this.claps > 0) { const was = this.cl; this.cl += dt / 0.44; if (was % 1 < 0.5 && this.cl % 1 >= 0.5) { this.onClap?.(); this.neck.v += 0.7 } if (Math.floor(this.cl) > Math.floor(was) && --this.claps <= 0) this.cl = 0 } if (this.ck > 0.01) { const k = this.ck, o = 0.42 * Math.abs(Math.cos(this.cl * Math.PI)); for (const [a, f, sg] of [[L, C.foreL, -1], [R, C.foreR, 1]] as const) { a.rotation.set(lerp(a.rotation.x, -1.05, k), 0, lerp(a.rotation.z, sg * 0.10, k)); f.rotation.set(lerp(f.rotation.x, -0.45, k), 0, lerp(f.rotation.z, sg * (0.52 - o), k)) } }
    this.wk = damp(this.wk, this.wipe, 6, dt); if (this.wk > 0.01) { const k = this.wk, a = this.T * 4.2; R.rotation.set(lerp(R.rotation.x, -1.0 + Math.sin(a) * 0.16, k), 0, lerp(R.rotation.z, 0.10 + Math.cos(a) * 0.20, k)); C.foreR.rotation.set(lerp(C.foreR.rotation.x, -0.30 - Math.sin(a) * 0.20, k), 0, lerp(C.foreR.rotation.z, 0.12, k)); this.tip.rotation.x += 0.16 * k; H.rotation.x += 0.20 * k }
  }
  /** he was asked for a hand. on: it's gone. Returns something to carry */
  lend(on: boolean) { const f = this.part.foreL; f.visible = !on; if (!on) return null; const g = new THREE.Group(), c = f.clone(); c.visible = true; c.position.set(0, 0, 0); c.rotation.set(0, 0, 0); g.add(c); this.neck.v += 1.6; return g }
  lay = (T: Things) => { if (this.away || !this.tray) return; this.part.foreR.updateWorldMatrix(true, false); P.set(0, -0.285, 0.0).applyMatrix4(this.part.foreR.matrixWorld); P.y += 0.03; Q.setFromAxisAngle(V(0, 1, 0), this.yaw); T.put(this.tray, M.compose(P, Q, S)) }
}
