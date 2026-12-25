/** Presto: Saturnino's fastest and only delivery robot. Hovers. Balances. Loves the job. */
import * as THREE from 'three'
import { Biped } from '../characters/actor'
import { Card, Ctx, Npc, Path } from '../characters/npc'
import { clamp, damp, dampAngle, smooth, wrap } from '../core/math'
import { U } from '../render/shared'
import { Stack, TALL } from './stack'

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0)
export const PRESTO: Card = { id: 'presto', name: 'Presto', colour: '#ef8f45', voice: 620, wave: 'square', face: [0.14, 0.30] }
export type Sign = '!' | '?' | 'heart' | 'wait' | 'tick' | 'dots' | 'sad' | 'sleep'

/** A face made of light: the same feelings as everybody else, drawn sixteen lamps to the inch. */
export class Screen {
  private c = document.createElement('canvas'); private g: CanvasRenderingContext2D; tex: THREE.CanvasTexture; private T = 0; private sign: Sign | null = null; private left = 0; private hue = 0; private tilt = 0
  constructor(private a: Biped) { this.c.width = 168; this.c.height = 84; this.g = this.c.getContext('2d')!; this.tex = new THREE.CanvasTexture(this.c); this.tex.colorSpace = THREE.NoColorSpace; this.tex.generateMipmaps = false; this.tex.minFilter = THREE.LinearFilter }
  show(s: Sign, secs = 0.9) { this.sign = s; this.left = secs }
  update(dt: number) {
    this.left -= dt; if (this.left < 0) this.sign = null; this.T += dt; if (this.T < 1 / 24) return; this.T = 0; const f = this.a.face, n = f.now, m = f.m, g = this.g, W = 168, H = 84, t = U.uTime.value, e = f.emotion
    const alarm = e === 'panicked' || e === 'shocked' || e === 'frightened' ? 1 : 0; this.hue = damp(this.hue, alarm, 12, 0.04); this.tilt = n.headR
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H); const col = this.hue > 0.5 ? '#ffb35c' : e === 'affection' ? '#ff9ec4' : e === 'sad' || e === 'disappointed' ? '#8fc8ff' : '#a4ffe6'; g.fillStyle = g.strokeStyle = col; g.lineCap = g.lineJoin = 'round'
    if (this.sign) { this.symbol(this.sign, W / 2, H / 2, t); this.lamps(); return }
    const gx = f.gx * 26, gy = -f.gy * 24, cx = W / 2 + gx, cy = 30 + gy, sh = n.shake > 0.1 ? Math.sin(t * 60) * 2 * n.shake : 0
    for (const s of [-1, 1]) { // his left is our right
      const open = clamp((n.open + n.openA * s) * (1 - f.shut), 0.06, 1.2), low = clamp(n.low + n.lowA * s, 0, 0.8), w = 13 * (1 + n.wide * 0.5) * (0.75 + 0.25 * n.pupil), h = 17 * open * (1 + n.tall * 0.4), x = cx + s * 31 + sh, y = cy
      if (low > 0.34 && open > 0.5) { g.lineWidth = 7; g.beginPath(); g.moveTo(x - w, y + 6); g.quadraticCurveTo(x, y - 14 * open, x + w, y + 6); g.stroke() } // pleased eyes are two little hills
      else { g.beginPath(); g.roundRect(x - w, y - h, w * 2, Math.max(4, h * 2 * (1 - low * 0.5)), Math.min(w, h * (1 - low * 0.5), 10)); g.fill(); if (open > 0.7) { g.save(); g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.arc(x + 5 + gx * 0.12, y - h * 0.4, 3.6, 0, 7); g.fill(); g.restore() } }
      const b = n.brow + n.browA * s, k = n.knit + n.knitA * s; if (Math.abs(b) + Math.abs(k) > 0.25) { const by = y - 23 - b * 7 + (low > 0.34 ? 4 : 0); g.lineWidth = 5; g.beginPath(); g.moveTo(x - 12, by + (s > 0 ? k : -k) * 6); g.lineTo(x + 12, by - (s > 0 ? k : -k) * 6); g.stroke() }
    }
    const mx = W / 2 + gx * 0.7 + sh, my = 64 + gy * 0.6, mw = 8 + m.w * 26; if (m.open > 0.12) { g.beginPath(); const h = 4 + m.open * 15, r = clamp(m.round, 0, 1); if (r > 0.6) g.ellipse(mx, my, Math.max(5, mw * 0.55), h, 0, 0, 7); else { g.moveTo(mx - mw * 0.8, my - h * 0.4); g.lineTo(mx + mw * 0.8, my - h * 0.4); g.quadraticCurveTo(mx + mw * 0.7, my + h * 1.5, mx, my + h * 1.5); g.quadraticCurveTo(mx - mw * 0.7, my + h * 1.5, mx - mw * 0.8, my - h * 0.4) } g.fill() }
    else { g.lineWidth = 6; g.beginPath(); if (m.grit > 0.5 || n.shake > 0.3) { for (let i = 0; i <= 6; i++) g[i ? 'lineTo' : 'moveTo'](mx - mw * 0.9 + (mw * 1.8 * i) / 6, my + (i % 2 ? 4 : -4)) } else { g.moveTo(mx - mw * 0.75, my - m.curve * 12); g.quadraticCurveTo(mx, my + m.curve * 26, mx + mw * 0.75, my - m.curve * 12 - m.skew * 10) } g.stroke() }
    this.lamps()
  }
  /** a faint grid, so it reads as lamps rather than paint */
  private lamps() { const g = this.g; g.save(); g.globalCompositeOperation = 'destination-out'; g.globalAlpha = 0.34; for (let x = 0; x < 168; x += 4) g.fillRect(x, 0, 1, 84); for (let y = 0; y < 84; y += 4) g.fillRect(0, y, 168, 1); g.restore(); this.tex.needsUpdate = true }
  private symbol(s: Sign, x: number, y: number, t: number) {
    const g = this.g, k = 1 + 0.12 * Math.sin(t * 16); g.save(); g.translate(x, y); g.scale(k, k); g.lineWidth = 9
    if (s === '!') { g.beginPath(); g.roundRect(-7, -30, 14, 38, 6); g.fill(); g.beginPath(); g.arc(0, 22, 8, 0, 7); g.fill() } else if (s === '?') { g.beginPath(); g.arc(0, -13, 14, Math.PI * 1.05, Math.PI * 2.45); g.quadraticCurveTo(0, 0, 0, 7); g.stroke(); g.beginPath(); g.arc(0, 24, 7, 0, 7); g.fill() } else if (s === 'heart') { g.beginPath(); g.moveTo(0, 27); g.bezierCurveTo(-44, -4, -22, -36, 0, -14); g.bezierCurveTo(22, -36, 44, -4, 0, 27); g.fill() } else if (s === 'tick') { g.beginPath(); g.moveTo(-22, 2); g.lineTo(-5, 19); g.lineTo(25, -18); g.stroke() }
    else if (s === 'wait') { for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.283; g.globalAlpha = 0.2 + 0.8 * ((((i / 8 - t * 1.4) % 1) + 1) % 1); g.beginPath(); g.arc(Math.cos(a) * 22, Math.sin(a) * 22, 5.5, 0, 7); g.fill() } } else if (s === 'dots') { for (let i = 0; i < 3; i++) if ((t * 2.4) % 4 > i) { g.beginPath(); g.arc((i - 1) * 24, 6, 7, 0, 7); g.fill() } } else if (s === 'sleep') { g.font = '700 34px sans-serif'; g.fillText('z', -26, 18); g.fillText('Z', 0, 4) } else { for (const q of [-1, 1]) { g.lineWidth = 7; g.beginPath(); g.moveTo(q * 30 - 12, -8 - q * 0); g.quadraticCurveTo(q * 30, 4, q * 30 + 12, -8); g.stroke() } g.beginPath(); g.moveTo(-14, 26); g.quadraticCurveTo(0, 12, 14, 26); g.stroke(); g.fillStyle = '#8fc8ff'; g.beginPath(); g.ellipse(34, 8 + ((t * 30) % 26), 4, 6, 0, 0, 7); g.fill() }
    g.restore()
  }
}

export class Presto extends Npc<Biped> {
  stack!: Stack; screen!: Screen; vel = V(); private last = V(); private acc = V(); private lastVel = V(); private bob = 0; /** hands on the tower, 0..1 */ hug = 0; /** what the hands are after: a box in the tower, or a point */ grab: { L?: () => THREE.Vector3; R?: () => THREE.Vector3 } = {}; /** duck: 0 upright, 1 as flat as he goes */ duck = 0; private dk = 0; private tipX = 0; private tipZ = 0; /** extra lean, for effect */ tip = { x: 0, z: 0 }; private armW = 0; private yawV = 0; rise = 0; private rs = 0; steer: number | null = null
  // --- riding a route
  route: Path | null = null; s = 0; v = 0; off = 0; offV = 0; /** how fast he'd like to be going */ want = 0; /** chase the tower with his feet, if he had feet */ balance = 0; private side = 0; /** how close a shave the last person was, and who */ shave: { d: number; p: THREE.Vector3; side: number } | null = null
  constructor() { super(PRESTO, new Biped(), 0.34, 1.35); this.away = true; this.headH = 1.1; this.lookRange = 5; this.solid.off = true; this.a.mood = { open: 0.95, low: 0, mouth: 'smile' } }
  async load() {
    await super.load(); const a = this.a; this.personality(); this.perf!.turn = 0.6; const m = a.model.getObjectByName('mouth') as THREE.SkinnedMesh; this.screen = new Screen(a); m.material = new THREE.MeshBasicMaterial({ map: this.screen.tex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }); m.renderOrder = 2; a.mouthMat = null; a.face.stiff(); return this
  }
  get loaded() { return this.stack.n > 0 }
  /** set off along a line */
  go(p: Path, want = 3) { this.route = p; this.s = 0; this.want = want; this.off = this.offV = 0; this.side = 0; return this }
  /** holding out both hands, hopefully */ waiting = false
  /** where he'll be in a moment */ at2(d: number) { return this.route ? this.route.at(this.s + d) : this.pos.clone() }
  get arrived() { return !this.route || this.s >= this.route.len - 0.04 }
  live(c: Ctx) {
    const a = this.a, dt = c.dt, P = this.route; a.reach = {}; a.speed = 0; a.headYaw = 0; a.headPitch = 0; a.gaze.yaw = a.gaze.pitch = 0; if (dt <= 0) return
    if (P) {
      // --- slow for corners, slower for arriving; swing wide of anybody in the road
      const here = P.at(this.s), f = P.at(this.s + 0.5).sub(P.at(this.s - 0.3)).setY(0).normalize(), far = P.at(this.s + 1.8).sub(P.at(this.s + 1.2)).setY(0).normalize(), bend = Math.acos(clamp(f.dot(far.lengthSq() ? far : f), -1, 1)), left = P.len - this.s, nx = f.z, nz = -f.x; let want = Math.min(this.want, 0.35 + left * 1.5, this.want * (1 - 0.45 * smooth(0.2, 1.1, bend)))
      let near = 1e9, dodge = 0; this.shave = null; for (const m of c.movers) { if (Math.abs(m.p.y - this.pos.y) > 1.4) continue; const dx = m.p.x - here.x, dz = m.p.z - here.z, on = dx * f.x + dz * f.z, lat = dx * nx + dz * nz, R = m.r + this.radius + 0.24; if (on < -0.7 || on > 1.2 + this.v * 0.85 || Math.abs(lat - this.off) > R + 0.5) continue; if (on < near) { near = on; const go = lat >= this.off * 0.6 ? lat - R : lat + R; dodge = clamp(go, -1.5, 1.5); if (Math.hypot(dx - nx * this.off, dz - nz * this.off) < R + 0.55) this.shave = { d: Math.hypot(dx, dz) - R, p: m.p, side: Math.sign(lat - this.off) || 1 }; if (on > 0 && Math.abs(lat - this.off) < R * 0.8) want = Math.min(want, 0.25 + Math.max(0, on - 0.3) * 1.5) } }
      this.side = damp(this.side, dodge, near < 1e9 ? 6 : 1.6, dt); this.v = damp(this.v, want, want < this.v ? 5.5 : 1.8, dt); this.s = Math.min(P.len, this.s + this.v * dt)
      // the tower goes one way; he goes after it
      let goal = this.side; if (this.balance > 0 && this.loaded) { const l = this.stack.lean(); goal += clamp((l.x * nx + l.z * nz) * 5.5, -0.9, 0.9) * this.balance } const w = 9 + 5 * this.balance; this.offV += (w * w * (goal - this.off) - 1.15 * w * this.offV) * Math.min(dt, 0.03); this.off += this.offV * Math.min(dt, 0.03)
      const q = P.at(this.s); this.pos.x = q.x + nx * this.off; this.pos.z = q.z + nz * this.off; if (this.v > 0.12 && this.steer === null) this.yaw = dampAngle(this.yaw, Math.atan2(f.x, f.z), 7, dt)
    }
    if (this.steer !== null) this.yaw = dampAngle(this.yaw, this.steer, 6, dt); else if (this.talking) this.turnTo(Math.atan2(c.player.x - this.pos.x, c.player.z - this.pos.z), dt, 6)
    this.pos.y = damp(this.pos.y, c.col.ground(this.pos.x, this.pos.z), 9, dt)
    // --- how that feels from inside
    this.vel.copy(this.pos).sub(this.last).divideScalar(dt); if (this.last.distanceTo(this.pos) > 2) this.vel.set(0, 0, 0); this.last.copy(this.pos); const da = V().subVectors(this.vel, this.lastVel).divideScalar(dt).clampLength(0, 30); this.lastVel.copy(this.vel); this.acc.lerp(da, 1 - Math.exp(-9 * dt))
    const cs = Math.cos(this.yaw), sn = Math.sin(this.yaw), af = this.acc.x * sn + this.acc.z * cs, al = this.acc.x * cs - this.acc.z * sn, vf = this.vel.x * sn + this.vel.z * cs; this.tipX = damp(this.tipX, clamp(af * 0.040 + vf * 0.030, -0.42, 0.40), 8, dt); this.tipZ = damp(this.tipZ, clamp(-al * 0.040, -0.45, 0.45), 8, dt)
    this.dk = damp(this.dk, this.duck, 7, dt); this.rs = damp(this.rs, this.rise, 5, dt); this.bob += dt * (2.6 + Math.abs(vf) * 1.3); a.posture.hip = Math.sin(this.bob) * 0.022 + this.rs - 0.16 * this.dk; a.posture.lean = 34 * this.dk + (this.tipX + this.tip.x) * 26; a.posture.chest = 18 * this.dk; a.posture.neck = -30 * this.dk; a.posture.side = 0
    if (a.bones.skirt) a.bones.skirt.scale.setScalar(1 + 0.05 * Math.sin(this.bob * 1.7) + 0.05 * Math.min(1, Math.abs(vf) * 0.3))
    // --- hands: on the tower if there is one, on whatever is leaving it if something is
    const S = this.stack, hug = S.n ? Math.max(this.hug, 0) : 0; this.armW = damp(this.armW, hug, 9, dt); for (const [k, g] of [['L', 1], ['R', -1]] as const) { const t = this.grab[k]?.(); if (t) { a.reach[k] = { p: a.bones.chest.worldToLocal(t.clone()), w: 1, pole: V(g, -0.4, -0.5) }; continue } if (this.armW > 0.03 && S.n) { const b = S.at(Math.min(S.n - 1, 3)), w = b.p.clone().add(V(cs * g * 0.31, 0.02, -sn * g * 0.31)); a.reach[k] = { p: a.bones.chest.worldToLocal(w), w: this.armW, pole: V(g, -0.5, -0.3) } } }
    const B = a.act.busy; B.L = this.armW > 0.4 || !!this.grab.L; B.R = this.armW > 0.4 || !!this.grab.R
  }
  protected attend(c: Ctx, d: number, P: import('../acting/performer').Performer) { super.attend(c, d, P); if (this.loaded) { this.a.headYaw *= 0.45; this.a.headPitch *= 0.15 } }
  update(c: Ctx) { super.update(c); const r = this.a.root; r.rotation.set(this.tipX * 0.55 + this.tip.x, this.yaw, this.tipZ + this.tip.z, 'YXZ'); r.updateMatrixWorld(true); const t = this.a.bones.tray, q = t.getWorldQuaternion(new THREE.Quaternion()), up = V(0, 1, 0).applyQuaternion(q); up.lerp(UP, 0.45).normalize(); if (this.hug > 0) this.stack.tidy(c.dt, 0.5 * this.hug); this.stack.update(c.dt, this.a.bonePos('tray'), up, this.yaw); if (this.a.root.visible) this.screen.update(c.dt) }
  /** pick somewhere and be there */
  place(p: THREE.Vector3, yaw: number) { this.put(p.x, p.y, p.z, yaw); this.last.copy(p); this.vel.set(0, 0, 0); this.lastVel.set(0, 0, 0); this.acc.set(0, 0, 0); this.route = null; this.v = 0; return this }
  get height() { return 1.33 + this.stack.n * TALL }
}
export { wrap }
