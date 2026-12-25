/** Somebody left a ball out. It belongs to whoever kicked it last. */
import * as THREE from 'three'
import type { Ctx } from '../characters/npc'
import { rnd } from '../core/math'
import { casts } from '../render/shadow'

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), R = 0.17
export class Ball {
  g = new THREE.Group(); v = V(); /** where its underneath is */ pos = V(); onBounce: (p: THREE.Vector3, k: number) => void = () => {}; onGoal: () => void = () => {}; onKick: (p: THREE.Vector3, k: number) => void = () => {}
  private was = new WeakMap<THREE.Vector3, THREE.Vector3>(); private lost = 0; private air = 0; private cool = 0; private spin = V(1, 0, 0); /** who had it last, and how long ago */ last: THREE.Vector3 | null = null; since = 99
  /** goal: the middle of the line, which way it faces, and how wide and high somebody drew it */
  constructor(o: THREE.Object3D, private home: THREE.Vector3, private goal: { p: THREE.Vector3; yaw: number; w: number; h: number }) { o.position.set(0, 0, 0); this.g.add(o); casts(o); this.back() }
  private back() { this.pos.copy(this.home); this.v.set(0, 0, 0); this.lost = 0; this.last = null; this.since = 99 }
  /** boot it: which way, how hard, and how much of that goes upwards */
  kick(dir: THREE.Vector3, k: number, up = 0.35, by: THREE.Vector3 | null = null) { const l = Math.hypot(dir.x, dir.z) || 1; this.v.set((dir.x / l) * k, k * up, (dir.z / l) * k); this.pos.y += 0.02; this.last = by; this.since = 0; this.cool = 0.25; this.onKick(this.pos, k) }
  get speed() { return Math.hypot(this.v.x, this.v.z) }
  update(c: Ctx) {
    const { col } = c, dt = Math.min(c.dt, 0.05), p = this.pos, v = this.v; if (dt <= 0) return; this.cool -= dt; this.since += dt
    // feet
    for (const m of c.movers) {
      const w = this.was.get(m.p), mv = w ? m.p.clone().sub(w).divideScalar(dt).setY(0) : V(); this.was.set(m.p, m.p.clone()); if (mv.length() > 9 || Math.abs(m.p.y - p.y) > 1.1) continue
      const dx = p.x - m.p.x, dz = p.z - m.p.z, d = Math.hypot(dx, dz), gap = m.r + R + 0.04; if (d >= gap || d < 1e-4) continue; const n = V(dx / d, 0, dz / d), into = (mv.x - v.x) * n.x + (mv.z - v.z) * n.z; p.x = m.p.x + n.x * gap; p.z = m.p.z + n.z * gap
      if (into > 0.05) { const pace = mv.length(), k = into * (pace > 3.2 ? 1.75 : 1.32) + 0.25; v.x += n.x * k; v.z += n.z * k; if (pace > 3.2 && this.cool < 0) v.y = Math.max(v.y, 0.7 + rnd(0.5, 1.5)); if (this.cool < 0 && into > 0.6) { this.cool = 0.3; this.onKick(p, into) } this.last = m.p; this.since = 0 }
    }
    const still = v.lengthSq() < 0.0009 && this.air <= 0; if (!still) {
      const n = Math.max(1, Math.ceil((v.length() * dt) / 0.11)), h = dt / n
      for (let i = 0; i < n; i++) {
        v.y -= 13 * h; const ox = p.x, oz = p.z; p.x += v.x * h; p.y += v.y * h; p.z += v.z * h
        // the chalk doesn't stop anything, but everybody knows
        const G = this.goal, s = Math.sin(G.yaw), k = Math.cos(G.yaw), a = (ox - G.p.x) * s + (oz - G.p.z) * k, b = (p.x - G.p.x) * s + (p.z - G.p.z) * k, side = (p.x - G.p.x) * k - (p.z - G.p.z) * s; if (a > 0.42 && b <= 0.42 && Math.abs(side) < G.w / 2 && p.y - G.p.y < G.h) this.onGoal()
        const bx = p.x, bz = p.z; if (col.resolve(p, R, R * 2, 0.04)) { const nx = p.x - bx, nz = p.z - bz, l = Math.hypot(nx, nz); if (l > 1e-5) { const into = (v.x * nx + v.z * nz) / l; if (into < 0) { v.x -= (1.55 * into * nx) / l; v.z -= (1.55 * into * nz) / l; if (into < -1.1) this.onBounce(p, -into) } } }
        const f = col.floor(p.clone().setY(p.y + 0.02), 0.16, 0.05); if (p.y <= f) { p.y = f; if (v.y < -1.3) { this.onBounce(p, -v.y); v.y *= -0.58; this.air = 0.2 } else { v.y = 0; this.air = 0 } } else if (p.y > f + 0.03) this.air = 0.1
      }
      // it knows which way is down
      if (p.y < col.ground(p.x, p.z) + 0.04) { const e = 0.35, gx = (col.ground(p.x + e, p.z) - col.ground(p.x - e, p.z)) / (2 * e), gz = (col.ground(p.x, p.z + e) - col.ground(p.x, p.z - e)) / (2 * e); if (Math.hypot(gx, gz) < 0.4) { v.x -= gx * 6 * dt; v.z -= gz * 6 * dt } }
      const s = this.speed, drag = this.air > 0 ? 0.1 : 0.55 + 0.28 * s, k = s > 0 ? Math.max(0, s - drag * dt) / s : 0; v.x *= k; v.z *= k; if (s < 0.09 && this.air <= 0) v.set(0, 0, 0)
    }
    if (!isFinite(p.x) || p.y < -2 || !col.within(p)) this.back()
    // gone off somewhere: somebody always brings it back, when nobody's looking
    const far = Math.hypot(p.x - this.home.x, p.z - this.home.z), you = Math.hypot(p.x - c.player.x, p.z - c.player.z), hy = Math.hypot(this.home.x - c.player.x, this.home.z - c.player.z); this.lost = far > 5 && this.speed < 0.1 ? this.lost + dt : 0; if (this.lost > 50 && you > 26 && hy > 20) this.back()
    const s = this.speed; if (s > 0.02) { this.spin.set(v.z / s, 0, -v.x / s); this.g.children[0].quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(this.spin, (s * dt) / R)) } this.g.position.set(p.x, p.y + R, p.z); this.g.visible = you < 60
  }
}
