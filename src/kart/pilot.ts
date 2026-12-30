/** Somebody who knows the way. */
import * as THREE from 'three'
import { clamp, damp, rnd, wrap } from '../core/math'
import type { Course } from './course'
import type { Hands, Kart } from './kart'

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z)
export class Pilot {
  /** how far round, and how far to the right of the middle */ s = 0; x = 0; private lane = 0; private want = 0; private wantT = 0; private hops = 0; private stuck = 0; private slideFor = 0; private hand: Hands = { steer: 0, gas: 0, brake: false, hop: false }; /** how often they had to be put back */ lost = 0
  constructor(public k: Kart, private tidy = 0.9) {}
  /** where to point it */
  think(dt: number, C: Course, others: { pos: THREE.Vector3; u: number }[]): Hands { const K = this.k;
    const u = Math.max(2, K.speed), f = C.find(K.pos, this.s); this.s = f.s; this.x = f.x; const h = this.hand; this.wantT -= dt; if (this.wantT < 0) { this.wantT = rnd(1.4, 3.4); this.want = rnd(-1.6, 1.6) }
    // somebody in front, going slower: go round
    let aim = this.want; const F = V(Math.sin(K.yaw), 0, Math.cos(K.yaw)); for (const o of others) { const dx = o.pos.x - K.pos.x, dz = o.pos.z - K.pos.z, a = dx * F.x + dz * F.z, b = -(dx * F.z - dz * F.x); if (a > 0.3 && a < 3.6 && Math.abs(b) < 1.1 && o.u < K.u + 0.6) aim = this.x + (b > 0 ? -1.3 : 1.3) }
    this.lane = damp(this.lane, C.within(f.s, aim), 1.6, dt); const look = 1.7 + u * 0.30, to = C.at(f.s + look, C.within(f.s + look, this.lane)), k = Math.abs(C.curve(f.s + look * 0.8)), err = wrap(Math.atan2(to.x - K.pos.x, to.z - K.pos.z) - K.yaw)
    const tidy = this.tidy, vmax = Math.sqrt(16 * (0.75 + tidy * 0.5) / Math.max(k, 0.02)); h.steer = clamp(-err * 2.9, -1, 1); h.gas = K.u > vmax ? 0.25 : 1; h.brake = K.u > vmax * 1.5 && K.u > 5
    // round the tight ones sideways, because they can
    this.slideFor -= dt; if (!K.slide && K.grounded && this.slideFor < -1.6 && k > 0.13 && u > 5.5 && Math.abs(h.steer) > 0.45 && Math.random() < dt * 5 * tidy) { this.hops = 0.5; this.slideFor = rnd(0.7, 1.3) } h.hop = this.slideFor > 0 && (this.hops > 0 || K.slide !== 0); this.hops -= dt; if (K.slide && Math.sign(h.steer) !== K.slide && Math.abs(err) > 0.25) h.hop = false
    // wedged: back out of it, the other way about. If that doesn't do it, somebody picks them up
    this.back -= dt; if (this.back > 0) { h.brake = true; h.gas = 0; h.hop = false; h.steer = clamp(err * 3, -1, 1); return h }
    this.stuck = K.u < 1.3 ? this.stuck + dt : Math.max(0, this.stuck - dt * 0.35); if (this.stuck > 0.55 && this.back < -0.5) { this.back = 0.75; this.tries++ } if (K.u > 5) this.tries = 0
    if (this.tries > 2 || f.d > 6 || K.pos.y < C.at(f.s).y - 2.2) { this.stuck = this.tries = 0; this.lost++; const s = C.safe(f.s + 1.2), q = C.at(s, C.within(s, 0)); q.y += 0.5; K.place(q, C.yaw(s)); K.ghost = 1.6 } return h
  } private back = 0; private tries = 0
}
