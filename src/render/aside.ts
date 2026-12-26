/**
 * People who are in the way of the picture.
 * Somebody walking across it is only somebody walking across it. Streets are like that. But if they stop there, or if the camera's about to go through
 * them, they step out of it: all of them, quickly, and they're back as soon as there's room. Nobody is ever left half there.
 */
import * as THREE from 'three'
import { clamp, sat } from '../core/math'

/** somebody's outline, near enough: where their feet are, how high they go, how far they stick out, and how much of what's behind them they hide */
export interface Bulk { p: THREE.Vector3; h: number; r: number; w: number }
const L = new THREE.Vector3(), Q = new THREE.Vector3()
/** does the way from here to there go through them? wide: with this much to spare. near: not counting the last bit of it */
export function through(b: Bulk, from: THREE.Vector3, to: THREE.Vector3, wide: number, near = 0.45) {
  L.subVectors(to, from); const l = L.length(); if (l < near + 0.05) return false; const k = clamp(Q.subVectors(b.p, from).setY(0).dot(L) / Math.max(L.x * L.x + L.z * L.z, 1e-4), 0, 1 - near / l); Q.copy(from).addScaledVector(L, k)
  return Q.y > b.p.y - 0.05 && Q.y < b.p.y + b.h + 0.05 && Math.hypot(Q.x - b.p.x, Q.z - b.p.z) < wide
}
/** is it standing in them? */
export const inside = (b: Bulk, eye: THREE.Vector3, r: number) => eye.y > b.p.y - 0.15 && eye.y < b.p.y + b.h + 0.3 && Math.hypot(eye.x - b.p.x, eye.z - b.p.z) < r

export class Aside {
  /** 0 is here, 1 is not */ k = 0; /** on their way out, or out */ off = false; private t = 0; private back = 0
  /** now: there's no two ways about it. soon: only if they stay there */
  step(dt: number, now: boolean, soon: boolean) {
    if (!this.off) { this.t = soon ? this.t + dt : Math.max(0, this.t - dt * 2); if (now || this.t > 0.45) { this.off = true; this.back = 0 } }
    else { this.back = now || soon ? 0 : this.back + dt; if (this.back > 0.28) { this.off = false; this.t = 0 } }
    return (this.k = sat(this.k + (this.off ? dt / 0.13 : -dt / 0.2)))
  }
}
