/** Norm. He lives under the bed. He has been meaning to introduce himself. */
import * as THREE from 'three'
import { clamp, damp, rnd } from '../core/math'

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), INK = 0x0b0910
export class Norm {
  g = new THREE.Group(); private eyes: { w: THREE.Mesh; p: THREE.Mesh; r: THREE.Mesh }[] = []; private arm: THREE.Object3D; private rod = new THREE.Group(); private lid = 1; private blink = 2; private t = 0; private lk = V(); /** how far the arm is out, and how far it would like to be */ out = 0; reach = 0; /** how much he's prepared to be seen */ shy = 1; private up = 0; sway = 0
  constructor(at: THREE.Vector3, yaw: number, arm: THREE.Object3D) {
    this.g.position.copy(at); this.g.rotation.y = yaw; const disc = new THREE.CircleGeometry(1, 20), m = (c: number) => new THREE.MeshBasicMaterial({ color: c }); for (const s of [-1, 1]) { const r = new THREE.Mesh(disc, m(0x7d5f9c)), w = new THREE.Mesh(disc, m(0xfdf6e6)), p = new THREE.Mesh(disc, m(INK)); r.position.z = -0.004; p.position.z = 0.004; this.eyes.push({ w, p, r }); const e = new THREE.Group(); e.position.set(s * 0.078, 0, 0); e.add(r, w, p); this.g.add(e) } this.arm = arm; this.arm.scale.setScalar(1.15); this.rod.add(arm); this.rod.position.set(0.33, -0.09, 0.02); this.g.add(this.rod)
  }
  /** holding something? */ get palm() { return this.rod.localToWorld(V(0, 0.02, 0.60)) }
  update(dt: number, you: THREE.Vector3) {
    this.t += dt; this.blink -= dt; if (this.blink < 0) this.blink = rnd(1.8, 5.5); const shut = this.blink < 0.13 ? 0.06 : 1; this.lid = damp(this.lid, shut, 34, dt); const l = this.g.worldToLocal(you.clone().add(V(0, 1.1, 0))), d = l.length(); this.lk.lerp(V(clamp(l.x / d, -0.8, 0.8), clamp(l.y / d, -0.5, 0.8), 0), 1 - Math.exp(-6 * dt))
    this.up = damp(this.up, this.shy > 0.5 ? 0 : 1, 6, dt); for (const [i, e] of this.eyes.entries()) { const R = 0.044 + this.up * 0.012, h = R * this.lid * (0.80 + 0.2 * this.up); e.w.scale.set(R, h, 1); e.r.scale.set(R * 1.22, h + R * 0.22, 1); e.p.scale.set(R * 0.42, Math.min(h, R * 0.5), 1); e.p.position.x = this.lk.x * R * 0.48; e.p.position.y = this.lk.y * h * 0.42; e.w.parent!.position.y = Math.sin(this.t * 0.8 + i * 0.1) * 0.006 + this.up * 0.008 }
    this.out = damp(this.out, this.reach, 4.2, dt); this.rod.visible = this.out > 0.02; this.rod.position.z = -0.66 + this.out * 0.70; this.arm.rotation.y = Math.sin(this.t * 3.1) * 0.10 * this.out + this.sway; this.arm.rotation.x = -0.05 + Math.sin(this.t * 2.3) * 0.03
  }
}
