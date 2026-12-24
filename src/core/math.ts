import * as THREE from 'three'
export const clamp = THREE.MathUtils.clamp, lerp = THREE.MathUtils.lerp, rad = THREE.MathUtils.degToRad
export const sat = (x: number) => clamp(x, 0, 1)
export const smooth = (a: number, b: number, x: number) => { const t = sat((x - a) / (b - a)); return t * t * (3 - 2 * t) }
/** frame-rate independent approach */
export const damp = (a: number, b: number, k: number, dt: number) => b + (a - b) * Math.exp(-k * dt)
export const wrap = (a: number) => { a = (a + Math.PI) % (Math.PI * 2); return a < 0 ? a + Math.PI : a - Math.PI }
export const dampAngle = (a: number, b: number, k: number, dt: number) => a + wrap(b - a) * (1 - Math.exp(-k * dt))
export const rnd = (a = 1, b?: number) => (b === undefined ? Math.random() * a : a + Math.random() * (b - a))
export const choose = <T>(a: readonly T[]) => a[Math.floor(Math.random() * a.length)]
/** damped spring; stiff in rad/s, z = damping ratio */
export class Spring {
  v = 0
  constructor(public x = 0, public w = 14, public z = 0.35) {}
  step(target: number, dt: number) { const n = Math.max(1, Math.ceil(dt / 0.012)), h = dt / n; for (let i = 0; i < n; i++) { this.v += (this.w * this.w * (target - this.x) - 2 * this.z * this.w * this.v) * h; this.x += this.v * h } return this.x }
}
