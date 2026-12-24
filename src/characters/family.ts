import * as THREE from 'three'
import { clamp, damp, rnd, smooth, wrap } from '../core/math'
import { ARM, Biped } from './actor'
import { Card, Ctx, Npc } from './npc'
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z)

export const KIN: Record<'mum' | 'dad' | 'nib', Card> = {
  mum: { id: 'mum', name: 'Mum', colour: '#d97fb0', voice: 245, wave: 'triangle', face: [0.24, 0.40] },
  dad: { id: 'dad', name: 'Dad', colour: '#7c9169', voice: 98, wave: 'triangle', face: [0.20, 0.36] },
  nib: { id: 'nib', name: 'Nib', colour: '#8f7fce', voice: 410, face: [0.20, 0.34] },
}
export interface Post { p: THREE.Vector3; yaw: number; what: 'door' | 'cook' }
/** Runs the house. Moves between the front door and the kitchen, but only when nobody is looking. */
export class Mum extends Npc<Biped> {
  posts: Post[] = []; at = 0; private unseen = 0; private stay = 0; private T = 0;
  constructor() { super(KIN.mum, new Biped(), 0.27, 1.8); this.headH = 1.7; this.lookRange = 7; this.barkRange = 7; this.a.mood = { open: 0.9, low: 0, mouth: 'smile' }; this.a.walkStride = 1.1; this.barks = ['Shoes, please.', 'Dinner\u2019s at lights-dim!', 'Is that MY good bowl?', 'Say hello to the neighbours. Not the wall ones.'] }
  take(i: number) { this.at = i; this.stay = 0; const q = this.posts[i]; this.put(q.p.x, q.p.y, q.p.z, q.yaw) }
  get what() { return this.posts[this.at]?.what }
  live(c: Ctx) {
    const a = this.a, q = this.posts[this.at]; if (!q) return; this.T += c.dt; this.stay += c.dt; a.reach = {}; a.headYaw = Math.sin(c.t * 0.33) * 0.35; a.headPitch = 0; a.gaze.yaw = a.gaze.pitch = 0; a.posture.lean = 0; a.posture.side = 0
    const e = V(this.pos.x - c.eye.x, 0, this.pos.z - c.eye.z).length(); this.unseen = e > 13 || Math.abs(c.eye.y - this.pos.y) > 3 ? this.unseen + c.dt : 0
    if (this.unseen > 1.5 && this.stay > 12) { const n = Math.abs(c.player.y - this.pos.y) > 2 ? 1 : 0; if (n !== this.at) this.take(n) }
    if (q.what === 'door') {
      const far = this.near > 2.6 && this.near < 15 && !this.talking, w = far ? 0.5 + 0.5 * Math.sin(this.T * 0.9 - 0.6) : 0, k = smooth(0.35, 0.65, w); a.armBlend = 1; a.armR = ARM(8 + 148 * k, 14 + (22 + Math.sin(this.T * 9) * 16) * k, 14 + 20 * k, 0.2); a.armL = this.talking && a.talking > 0 ? ARM(46 + Math.sin(c.t * 7) * 9, 24, 84, 0.2) : ARM(18, 34, 96, 0.8); if (k > 0.5) a.posture.side = Math.sin(this.T * 4.5) * 1.6
    } else {
      const s = this.T * 2.6; if (this.talking) { a.armBlend = 1; a.armR = ARM(40 + (a.talking > 0 ? Math.sin(c.t * 7) * 12 : 0), 24, 82, 0.2); a.armL = ARM(18, 34, 96, 0.8) } else { a.armBlend = 0; a.reach.R = { p: V(-0.15 + Math.cos(s) * 0.075, -0.10, 0.40 + Math.sin(s) * 0.06), w: 1, pole: V(-1, -0.4, 0) }; a.reach.L = { p: V(0.22, -0.15, 0.30), w: 1, pole: V(1, -0.5, 0) }; a.headPitch = 0.34; a.posture.lean = 4 }
    }
    const home = this.talking ? Math.atan2(c.player.x - this.pos.x, c.player.z - this.pos.z) : q.what === 'door' && this.near < 12 ? q.yaw + clamp(wrap(Math.atan2(c.player.x - this.pos.x, c.player.z - this.pos.z) - q.yaw), -0.9, 0.9) : q.yaw; this.turnTo(home, c.dt, 4)
  }
}
/** Eating, at the round booth, in front of the best view on the street. */
export class Diner extends Npc<Biped> {
  private T = rnd(6); private bite = 0; private next = 2; private chew = 0; home = 0; fork: THREE.Object3D | null = null
  constructor(k: 'dad' | 'nib') {
    super(KIN[k], new Biped(), k === 'dad' ? 0.36 : 0.18, k === 'dad' ? 1.4 : 0.8); this.headH = k === 'dad' ? 1.5 : 0.9; this.solid.off = true; this.barkRange = 5; this.lookRange = 5
    this.barks = k === 'dad' ? ['Mm. Structural.', '*hums, content*', 'Lovely bit of space out tonight.', 'Elbows, Nib.'] : ['I\u2019m eating the RED one.', 'Dad. DAD. Dad.', 'My fork is a bus.', 'I saw a star do a wee.']
  }
  live(c: Ctx) {
    const a = this.a, dad = this.card.id === 'dad'; this.T += c.dt; a.sit = 1; a.reach = {}; a.headPitch = 0.05; a.headYaw = Math.sin(this.T * (dad ? 0.24 : 0.7)) * (dad ? 0.45 : 0.75); a.gaze.yaw = 0; a.gaze.pitch = 0
    if (!this.talking) this.next -= c.dt; if (this.next < 0) { this.bite = 1; this.next = rnd(dad ? 4 : 3, dad ? 8 : 6) } this.bite = Math.max(0, this.bite - c.dt / 1.9); const p = 1 - this.bite, up = this.bite > 0 ? smooth(0.18, 0.42, p) * smooth(0.82, 0.62, p) : 0; if (p > 0.55 && this.bite > 0) this.chew = 1.8; this.chew = Math.max(0, this.chew - c.dt)
    const rest = dad ? V(-0.24, -0.20, 0.46) : V(-0.10, 0.02, 0.20), mouth = dad ? V(-0.10, 0.22, 0.34) : V(-0.03, 0.17, 0.20), h = rest.clone().lerp(mouth, up); if (a.talking > 0) h.lerp(dad ? V(-0.34, 0.02 + Math.sin(c.t * 6) * 0.06, 0.44) : V(-0.14, 0.20 + Math.sin(c.t * 11) * 0.05, 0.14), 0.8)
    a.reach.R = { p: h, w: 1, pole: V(-1, -0.5, 0) }; a.reach.L = { p: dad ? V(0.26, -0.20, 0.44) : V(0.11, 0.0 + (Math.sin(this.T * 0.5) > 0.7 ? Math.abs(Math.sin(this.T * 11)) * 0.09 : 0), 0.20), w: 1, pole: V(1, -0.5, 0) }; a.headYaw *= 1 - up; a.headPitch += 0.16 * up; a.posture.chest = 0; if (!dad) a.posture.side = Math.sin(this.T * 1.7) * 3
    const m = up > 0.6 ? 'ah' : this.chew > 0 ? (Math.sin(this.chew * 14) > 0 ? 'mm' : 'flat') : dad ? 'smile' : 'grin'; a.mood = { open: dad ? 0.84 : 0.95, low: 0, mouth: m }; this.yaw = damp(this.yaw, this.home, 6, c.dt)
  }
}
