/** Walking somebody somewhere they don't usually go, round the furniture and round each other, and seeing them back to where they were. */
import * as THREE from 'three'
import type { Script } from '../acting/director'
import type { Biped } from '../characters/actor'
import type { Npc, Walker } from '../characters/npc'
import { clamp, damp, dampAngle, wrap } from '../core/math'
import type { Collide } from '../world/collide'
import type { Nav } from './nav'

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z)
const flat = (a: THREE.Vector3, b: THREE.Vector3) => Math.hypot(a.x - b.x, a.z - b.z)
export interface Trip { pace?: number; near?: number; /** give up after */ secs?: number; turn?: number; until?: () => boolean }
export class Steer {
  constructor(private nav: Nav, private col: Collide, private movers: () => { p: THREE.Vector3; r: number }[]) {}
  /** a step of walking for this frame, wherever the feet end up */
  step(n: Walker, dt: number, dx: number, dz: number, want: number, turn = 7) {
    n.loose = n.steered = true; const w = Math.atan2(dx, dz), y0 = n.yaw, off = Math.abs(wrap(w - n.yaw)); n.yaw = dampAngle(n.yaw, w, turn, dt); const b = n.a as unknown as Biped; b.turn = dt > 0 ? wrap(n.yaw - y0) / dt : 0; const v = want * (off > 1.3 ? 0.2 : 1); n.v = damp(n.v, v, v < n.v ? 8 : 4, dt)
    n.pos.x += dx * n.v * dt; n.pos.z += dz * n.v * dt; const was = n.solid.off; n.solid.off = true; const q = n.pos.clone(); this.col.resolve(q, n.radius * 0.9, 1.3, 0.34); n.solid.off = was; n.pos.x = q.x; n.pos.z = q.z; n.pos.y = damp(n.pos.y, this.col.ground(n.pos.x, n.pos.z), 12, dt)
  }
  /** go there. If it moves, keep going after it. Finishes on arrival, or when it's hopeless */
  to(n: Walker, dest: THREE.Vector3 | (() => THREE.Vector3), o: Trip = {}) {
    let P: THREE.Vector3[] | null = null, i = 1, T = 0, plan = 0, stuck = 0; const at = () => (typeof dest === 'function' ? dest() : dest), moving = typeof dest === 'function', aim = V()
    return (dt: number): boolean => {
      const d = at(), near = o.near ?? 0.15; T += dt; plan -= dt; if (o.until?.()) return true; if (n.talking) return false; if (flat(d, n.pos) < near || T > (o.secs ?? 40)) return true
      if (!P || (moving && plan < 0) || stuck > 1) { plan = 0.6; stuck = 0; P = this.nav.path(n.pos, d); i = 1; if (!P) { aim.copy(d); P = [n.pos.clone(), d.clone()] } }
      while (i < P.length - 1 && flat(n.pos, P[i]) < 0.42) i++; aim.copy(P[i]); const D = Math.max(1e-4, flat(aim, n.pos)); let want = o.pace ?? 1.4; if (i === P.length - 1 && !moving) want = Math.min(want, 0.35 + D * 1.8); let dx = (aim.x - n.pos.x) / D, dz = (aim.z - n.pos.z) / D
      // round people rather than through them
      for (const m of this.movers()) { if (m.p === n.pos || Math.abs(m.p.y - n.pos.y) > 1.3 || flat(m.p, d) < near + 0.1) continue; const ex = m.p.x - n.pos.x, ez = m.p.z - n.pos.z, gap = Math.hypot(ex, ez) - m.r - n.radius, on = ex * dx + ez * dz; if (gap < 0.9 && on > 0) { const side = ex * dz - ez * dx, k = clamp(1 - gap / 0.9, 0, 1) * 0.9 * (side >= 0 ? 1 : -1); dx += -dz * k; dz += dx * k * 0.6; const l = Math.hypot(dx, dz); dx /= l; dz /= l; if (gap < 0.05) want *= 0.3 } }
      this.step(n, dt, dx, dz, want, o.turn); stuck = n.v < 0.12 ? stuck + dt : 0; if (moving === false && D < 0.05) return true; return false
    }
  }
  /** turn on the spot */
  face(n: Walker, to: THREE.Vector3 | (() => THREE.Vector3), k = 7) { let T = 0; return (dt: number) => { T += dt; n.loose = true; const p = typeof to === 'function' ? to() : to, y = Math.atan2(p.x - n.pos.x, p.z - n.pos.z); n.yaw = dampAngle(n.yaw, y, k, dt); return Math.abs(wrap(y - n.yaw)) < 0.12 || T > 1.4 } }
  /** straight there, no map, no manners: thresholds and the last half metre */
  direct(n: Walker, to: THREE.Vector3, pace = 1.2, near = 0.08) { let T = 0; return (dt: number) => { T += dt; const D = flat(n.pos, to); if (D < near || T > 5) return true; this.step(n, dt, (to.x - n.pos.x) / D, (to.z - n.pos.z) / D, Math.min(pace, 0.35 + D * 2)); return false } }
  /** back to the usual walk, at a walk */
  *back(n: Walker, pace = 1.2): Script { const s = n.nearest(), p = n.path.at(s); yield this.to(n, p, { pace, secs: 30 }); n.resume(n.nearest()) }
  /** nobody was looking: put them back */
  snap(n: Walker) { n.resume(n.nearest()); void (n as Npc) }
}
