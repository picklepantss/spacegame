import * as THREE from 'three'
import { clamp, damp, dampAngle, rnd, wrap } from '../core/math'
import type { Collide, Solid } from '../world/collide'
import { Actor, Biped } from './actor'
import { feeling, Mood } from '../acting/expressions'
import { Performer } from '../acting/performer'

export interface Card { id: string; name: string; colour: string; /** voice pitch in Hz, syllable gap */ voice: number; wave?: OscillatorType; /** portrait framing: metres above the head bone, half height */ face: [number, number]; far?: number }
export interface Ctx { dt: number; t: number; player: THREE.Vector3; eye: THREE.Vector3; col: Collide; movers: { p: THREE.Vector3; r: number }[]; bark: (n: Npc, s: string, secs?: number) => void }
/** A smooth walkable line, resampled by distance. */
export class Path {
  pts: THREE.Vector3[] = []; len = 0; constructor(p: number[][], public loop = false, private step = 0.4) {
    const c = new THREE.CatmullRomCurve3(p.map(q => new THREE.Vector3(q[0], 0, q[1])), loop, 'centripetal'), L = c.getLength(), n = Math.max(2, Math.round(L / step)); this.pts = c.getSpacedPoints(n); this.len = L; this.step = L / n }
  at(s: number, out = new THREE.Vector3()) { const L = this.len; s = this.loop ? ((s % L) + L) % L : clamp(s, 0, L); const f = s / this.step, i = Math.min(Math.floor(f), this.pts.length - 2); return out.lerpVectors(this.pts[i], this.pts[i + 1], clamp(f - i, 0, 1)) }
  /** nudge the line clear of posts, pots and walls */
  clear(col: Collide, r: number) { for (let it = 0; it < 6; it++) { const q = new THREE.Vector3(); for (const p of this.pts) { q.set(p.x, col.ground(p.x, p.z) + 0.02, p.z); col.resolve(q, r, 1.4, 0.3); p.x = q.x; p.z = q.z } const n = this.pts.length, P = this.pts.map(p => p.clone()); for (let i = 0; i < n; i++) { const a = P[this.loop ? (i - 1 + n - 1) % (n - 1) : Math.max(0, i - 1)], b = P[this.loop ? (i + 1) % (n - 1) : Math.min(n - 1, i + 1)]; if (!this.loop && (i === 0 || i === n - 1)) continue; this.pts[i].lerp(a.clone().add(b).multiplyScalar(0.5), 0.5) } if (this.loop) this.pts[n - 1].copy(this.pts[0]) } let L = 0; for (let i = 1; i < this.pts.length; i++) L += this.pts[i].distanceTo(this.pts[i - 1]); this.step = L / (this.pts.length - 1); this.len = L; return this }
}

/** Someone who lives here. Subclasses give them something to be doing. */
export class Npc<A extends Actor = Actor> {
  /** people with a personality of their own act through this; everybody else keeps to the simple version */ perf: Performer | null = null; solid: Solid; pos = new THREE.Vector3(); yaw = 0; talking = false; facePlayer = true; near = 0; protected look = 0; talkCount = 0; private barkT = rnd(4, 12); barks: string[] = []; barkRange = 6.5; lookRange = 4.6; headH = 1.3; /** how taken up they are with what they're doing, 0..1 */ absorbed = 0; /** stand still for a moment: somebody else's scene needs them */ hold = false; /** indoors, or otherwise elsewhere */ away = false; /** a scene's say in how they hold themselves, after they've had theirs */ lend: ((c: Ctx) => void) | null = null; private lx = 0; private ly = 0; visible = true
  constructor(public card: Card, public a: A, public radius = 0.3, height = 1.5) { this.solid = { c: [0, 0, radius], x: 0, z: 0, r: radius, y0: 0, y1: height, t: 'who' } }
  async load() { await this.a.load(this.card.id); return this }
  put(x: number, y: number, z: number, yaw = 0) { this.pos.set(x, y, z); this.yaw = yaw; this.sync(); return this }
  sync() { this.a.root.position.copy(this.pos); this.a.root.rotation.y = this.yaw; const s = this.solid, h = s.y1 - s.y0; s.x = this.pos.x; s.z = this.pos.z; s.y0 = this.pos.y; s.y1 = this.pos.y + h }
  head(out = new THREE.Vector3()) { return this.a.bones.head ? this.a.bonePos('head', out) : out.set(this.pos.x, this.pos.y + this.headH, this.pos.z) }
  /** give them their own way of doing things. Needs a loaded two-legged body */
  personality(id = this.card.id) { this.perf = new Performer(this.a as unknown as Biped, id); this.perf.fidget = false; return this.perf }
  /** start saying something, and mean it */
  express(text: string, mood: Mood) { const [e, k] = feeling(mood); if (this.perf) this.perf.say(text, e, k); else this.a.face.feel(e, k); return e }
  /** nothing off the top of their head for a bit */ quiet(secs: number) { this.barkT = Math.max(this.barkT, secs) }
  /** finished talking */
  compose() { if (this.perf) { this.perf.hush(); this.perf.unlook(); this.perf.settle() } else this.a.face.calm(0.7) }
  /** bodies without a face to pull answer things in their own way. True if that was all they had to say about it */
  heed?(tone: string, k: number, at: () => THREE.Vector3 | null): boolean
  /** override: behaviour for this frame */
  live(_c: Ctx) {}
  update(c: Ctx) {
    const d = Math.hypot(c.player.x - this.pos.x, c.player.z - this.pos.z), up = Math.abs(c.player.y - this.pos.y); this.near = d
    this.live(c); this.lend?.(c); if (this.perf) this.attend(c, d, this.perf); else this.gazeAt(c, d); this.a.update(c.dt); this.sync()
    if (!this.talking && this.barks.length && d < this.barkRange && up < 5.5 && d > 1.2) { this.barkT -= c.dt; if (this.barkT < 0) { this.barkT = rnd(11, 26); c.bark(this, this.barks[Math.floor(rnd(this.barks.length))]) } }
  }
  /** who has their attention when nothing better is going on: you, if you're close enough to be interesting */
  protected attend(c: Ctx, d: number, P: Performer) {
    const y = Math.abs(wrap(Math.atan2(c.eye.x - this.pos.x, c.eye.z - this.pos.z) - this.yaw)); P.focus = c.eye; P.care = P.free && (this.talking || (d < this.lookRange && y < 1.7)) ? 1 : 0; P.update(c.dt, (this.a as unknown as Biped).speed > 0.2)
  }
  protected gazeAt(c: Ctx, d: number) {
    const a = this.a as any, h = this.head(), dx = c.eye.x - h.x, dy = c.eye.y - h.y, dz = c.eye.z - h.z, y = wrap(Math.atan2(dx, dz) - this.yaw), want = this.talking || (d < this.lookRange && Math.abs(y) < 1.55) ? 1 : 0; this.look = damp(this.look, want, want ? 5 : 3, c.dt)
    const p = -Math.atan2(dy, Math.max(0.4, Math.hypot(dx, dz))); this.lx = damp(this.lx, clamp(y, -1.2, 1.2), 9, c.dt); this.ly = damp(this.ly, clamp(p, -0.6, 0.6), 9, c.dt)
    if (this.look > 0.01) { a.headYaw = (a.headYaw ?? 0) * (1 - this.look) + this.lx * 0.82 * this.look; if (a.headPitch !== undefined) a.headPitch = a.headPitch * (1 - this.look) + this.ly * 0.7 * this.look; a.gaze.yaw = a.gaze.yaw * (1 - this.look) + this.lx * 0.22 * this.look; a.gaze.pitch = -this.ly * 0.3 * this.look }
  }
  protected turnTo(yaw: number, dt: number, k = 6) { this.yaw = dampAngle(this.yaw, yaw, k, dt) }
}

/** Follows a path, pauses at stops, gives way to people and faces whoever is talking to them. */
export class Walker<A extends Actor = Actor> extends Npc<A> {
  s = 0; v = 0; dir = 1; cruise = 1; stops: { s: number; secs: number; what?: string }[] = []; private wait = 0; doing = ''; private passed = -1; doingT = 0; path!: Path; /** off their usual line: a script is walking them about */ loose = false; steered = false; private homeYaw = 0; private side = 0; private off = 0; private held = 0
  start(path: Path, s: number) { this.path = path; this.s = s; path.at(s, this.pos); return this }
  live(c: Ctx) {
    const { dt } = c; let want = this.cruise; const P = this.path
    if (this.loose) { if (!this.steered) this.v = damp(this.v, 0, 9, dt); this.steered = false; if (this.talking && this.facePlayer) this.turnTo(Math.atan2(c.player.x - this.pos.x, c.player.z - this.pos.z), dt, 5); (this.a as any).speed = this.v; return }
    if (this.talking || this.hold) want = 0
    else if (this.wait > 0) { this.wait -= dt; this.doingT += dt; want = 0; if (this.wait <= 0) this.doing = '' }
    else for (let i = 0; i < this.stops.length; i++) { const st = this.stops[i], d = (st.s - this.s) * this.dir; if (d > -0.05 && d < 0.25 && this.passed !== i) { this.passed = i; this.wait = st.secs * rnd(0.8, 1.2); this.doing = st.what ?? ''; this.doingT = 0; want = 0 } }
    const f = P.at(this.s + this.dir * 0.8).sub(P.at(this.s)).setY(0); if (f.lengthSq() < 1e-6) f.set(Math.sin(this.yaw), 0, Math.cos(this.yaw)); f.normalize()
    // wait for whoever is in the way; if they aren't going anywhere either, step round them
    const nx = f.z, nz = -f.x; let wall: { p: THREE.Vector3; r: number } | null = null, beside = false
    for (const m of c.movers) {
      if (Math.abs(m.p.y - this.pos.y) > 1.5) continue; const dx = m.p.x - this.pos.x, dz = m.p.z - this.pos.z, R = m.r + this.radius, d = Math.hypot(dx, dz) - R, on = dx * f.x + dz * f.z; if (this.side && d < 0.6 && on > -R) beside = true
      if (d < 0.75 && d > -0.4 && on > 0.25 * (d + m.r) && Math.abs(dx * nx + dz * nz) < R + 0.03) { const w = clamp((d - 0.15) * 1.4, 0, 1) * this.cruise; if (w < want) { want = w; wall = m } }
    }
    this.held = wall && this.v < 0.12 && !this.talking && this.wait <= 0 ? this.held + dt : 0
    if (wall && this.held > 1) { this.held = 0.4; this.side = this.round(c, wall, nx, nz); beside = true } else if (!beside && this.side) this.side = 0
    this.off = damp(this.off, this.side, 3, dt); if (!this.side && Math.abs(this.off) < 0.004) this.off = 0
    this.v = damp(this.v, want, want < this.v ? 7 : 2.6, dt); this.s += this.v * this.dir * dt
    if (P.loop) this.s = ((this.s % P.len) + P.len) % P.len; else if (this.s >= P.len && this.dir > 0) { this.dir = -1; this.passed = -1 } else if (this.s <= 0 && this.dir < 0) { this.dir = 1; this.passed = -1 }
    P.at(this.s, this.pos); this.pos.x += nx * this.off; this.pos.z += nz * this.off; const y = c.col.ground(this.pos.x, this.pos.z); this.pos.y = Math.abs(this.a.root.position.y - y) > 1 ? y : damp(this.a.root.position.y, y, 12, dt)
    if (this.talking && this.facePlayer) this.turnTo(Math.atan2(c.player.x - this.pos.x, c.player.z - this.pos.z), dt, 5); else if (this.v > 0.05) { this.homeYaw = Math.atan2(f.x, f.z); this.turnTo(this.homeYaw, dt, 5) }
    ;(this.a as any).speed = Math.max(this.v, Math.abs(this.side - this.off) * 1.2)
  }
  /** the nearest bit of their usual line */
  nearest(p = this.pos) { let b = 1e9, k = 0; const q = new THREE.Vector3(); for (let s = 0; s < this.path.len; s += 0.4) { this.path.at(s, q); const d = Math.hypot(q.x - p.x, q.z - p.z); if (d < b) { b = d; k = s } } return k }
  /** back on it */
  resume(s: number) { this.s = s; this.loose = false; this.side = this.off = this.held = 0; this.wait = 0; this.doing = '' }
  /** how far to one side of the path clears them: the nearer side first, and never through a hedge */
  private round(c: Ctx, m: { p: THREE.Vector3; r: number }, nx: number, nz: number) {
    const q = this.path.at(this.s), lat = (m.p.x - q.x) * nx + (m.p.z - q.z) * nz, need = m.r + this.radius + 0.14, was = this.solid.off, t = new THREE.Vector3(); this.solid.off = true
    const ok = (o: number) => { for (const k of [0, 0.6, 1.2]) { const p = this.path.at(this.s + this.dir * k); p.x += nx * o; p.z += nz * o; p.y = c.col.ground(p.x, p.z) + 0.02; t.copy(p); if (c.col.resolve(t, this.radius * 0.9, 1.2, 0.3) && Math.hypot(t.x - p.x, t.z - p.z) > 0.05) return false } return true }
    const both = [lat - need, lat + need].sort((a, b) => Math.abs(a) - Math.abs(b)), got = both.find(o => Math.abs(o) < 1.7 && ok(o)); this.solid.off = was; return got ?? this.side
  }
}
export { Biped }
