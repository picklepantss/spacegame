/** A melon with somewhere to be. It rolls; when it stops it likes to see who's coming. */
import * as THREE from 'three'
import { Actor } from '../characters/actor'
import { clamp, dampAngle, rnd } from '../core/math'
import type { Collide } from './collide'

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0), R = 0.125
export class Melon {
  a = new Actor(); p = V(); v = V(); /** in a bag, in somebody's arms, or at large */ state: 'in' | 'free' | 'held' | 'hop' = 'in'; look: (() => THREE.Vector3) | null = null; private yaw = 0; private q = new THREE.Quaternion(); private sq = 0; private sv = 0; private from = V(); private to: (() => THREE.Vector3) | null = null; private T = 0; private dur = 0.6; private high = 0.6; private done: (() => void) | null = null; onBump: (hard: number) => void = () => {}; private idle = 1
  async load() { await this.a.load('melon'); this.a.root.visible = false; this.a.mood = { open: 1, low: 0, mouth: 'smile' }; return this }
  get speed() { return Math.hypot(this.v.x, this.v.z) }
  out(p: THREE.Vector3, v: THREE.Vector3) { this.p.copy(p); this.v.copy(v); this.state = 'free'; this.a.root.visible = true; this.a.root.rotation.set(0, 0, 0) }
  /** jump to somewhere, or somebody */
  hop(to: () => THREE.Vector3, dur: number, high: number, done: () => void) { this.from.copy(this.p); this.to = to; this.T = 0; this.dur = dur; this.high = high; this.done = done; this.state = 'hop'; this.sv = 5 }
  /** a quick little shudder, for emphasis */
  jiggle(k = 3) { this.sv += k }
  update(dt: number, col: Collide) {
    if (this.state === 'in' || dt <= 0) return; const B = this.a.bones; this.sv += (-this.sq * 260 - this.sv * 11) * dt; this.sq = clamp(this.sq + this.sv * dt, -0.3, 0.3); B.hips.scale.set(1 - this.sq * 0.5, 1 + this.sq, 1 - this.sq * 0.5)
    if (this.state === 'hop') { this.T += dt / this.dur; const k = Math.min(1, this.T), g = this.to!(); this.p.lerpVectors(this.from, g, k); this.p.y += Math.sin(k * Math.PI) * this.high; if (k >= 1) { const d = this.done; this.done = null; this.state = 'free'; d?.() } }
    else if (this.state === 'free') {
      this.v.y -= 14 * dt; const s0 = this.speed, k = Math.exp(-(s0 > 1.2 ? 0.35 : 1.5) * dt); this.v.x *= k; this.v.z *= k; this.p.addScaledVector(this.v, dt); const f = col.ground(this.p.x, this.p.z); if (this.p.y < f) { this.p.y = f; if (this.v.y < -1) { this.onBump(-this.v.y); this.sv -= clamp(-this.v.y, 1, 4) * 1.4; this.v.y *= -0.38 } else this.v.y = 0 }
      const q = this.p.clone(); q.y += 0.02; if (col.resolve(q, R * 1.3, 0.24, 0.1)) { const nx = q.x - this.p.x, nz = q.z - this.p.z, l = Math.hypot(nx, nz); if (l > 1e-4) { const n = (this.v.x * nx + this.v.z * nz) / l; if (n < 0) { this.v.x -= (1.6 * n * nx) / l; this.v.z -= (1.6 * n * nz) / l; if (n < -0.6) { this.sv -= 3; this.onBump(1) } } this.p.x = q.x; this.p.z = q.z } }
    }
    const s = this.speed; if (this.state === 'free' && s > 0.25) { const ax = V(this.v.z / s, 0, -this.v.x / s); this.q.premultiply(new THREE.Quaternion().setFromAxisAngle(ax, (s * dt) / R)).normalize(); this.yaw = Math.atan2(this.v.x, this.v.z); this.a.mood.mouth = 'laugh' }
    else { const t = this.look?.(); if (t && this.state !== 'held') this.yaw = dampAngle(this.yaw, Math.atan2(t.x - this.p.x, t.z - this.p.z), 5, dt); const want = new THREE.Quaternion().setFromAxisAngle(UP, this.state === 'held' ? 0 : this.yaw); this.q.slerp(want, 1 - Math.exp(-9 * dt)); this.idle -= dt; if (this.idle < 0) { this.idle = rnd(1.2, 3); this.sv += 1.6 } }
    B.ball.quaternion.copy(this.q); if (this.state !== 'held') this.a.root.position.copy(this.p); this.a.update(dt); B.ball.quaternion.copy(this.q)
  }
}
