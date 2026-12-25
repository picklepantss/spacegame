/**
 * Layered acting for a two-legged rig. Walking, sitting and eating go on underneath; gestures are laid over the parts of the body they need.
 *
 * A clip is a list of poses with times, not curves. Each pose is a target; springs carry the body there, so every move overshoots and settles
 * by itself and any clip can be interrupted at any moment. Wind-ups are written in as poses, because anticipation is a decision.
 */
import * as THREE from 'three'
import { clamp, damp, sat, smooth } from '../core/math'
import type { Biped } from '../characters/actor'
import type { Emotion } from './expressions'

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z)
export type V3 = [number, number, number]
export type Mark = 'chin' | 'mouth' | 'cheek' | 'eye' | 'brow' | 'top' | 'back' | 'ear' | 'chest' | 'belly' | 'hip' | 'side' | 'front' | 'high' | 'wide' | 'low' | 'knee' | 'otherarm'
/** a hand either hangs from a posed arm or goes to a place on (or near) the body. x is outwards, y up, z forwards, in arm lengths */
export type Hand = { arm: [swing: number, out: number, bend: number, inw?: number]; rot?: V3 } | { at: Mark; off?: V3; pole?: V3; rot?: V3 }
export interface Pose {
  /** head: yaw (+ towards the acting hand), pitch (+ down), roll (+ towards the acting hand), radians */ head?: V3
  /** degrees */ lean?: number; chest?: number; neck?: number; side?: number; twist?: number
  /** metres-ish: hips up, hips towards the acting hand, whole body off the floor */ hip?: number; shift?: number; up?: number
  /** squash (-) and stretch (+): body, head */ sq?: number; hsq?: number
  /** eyes: towards the acting hand, up (radians); eyelids: + wider */ eyes?: [number, number]; lid?: number
  shrug?: number; /** just the acting shoulder */ shrugA?: number
  /** the acting hand and the other one; null lets go */ A?: Hand | null; B?: Hand | null
  /** feet: outwards, up, forwards (metres), toe pitch */ fA?: [number, number, number, number]; fB?: [number, number, number, number]
}
export type Key = [t: number, p: Pose, stiff?: number]
export interface Clip {
  dur: number; keys: Key[]; /** who wins when two clips want the same arm */ pri?: number; loop?: boolean
  /** moves that repeat, on top of the pose: write into p */ move?: (t: number, p: Pose, k: number) => void
  face?: [t: number, e: Emotion, amount: number][]; /** things to do at a moment: sounds, dust */ on?: [t: number, what: string][]
  /** can still be worth doing with the hands full */ handsFree?: boolean
}
const NUM = ['hy', 'hp', 'hr', 'lean', 'chest', 'neck', 'side', 'twist', 'hip', 'shift', 'up', 'sq', 'hsq', 'shL', 'shR', 'fLw', 'fLx', 'fLy', 'fLz', 'fLp', 'fRw', 'fRx', 'fRy', 'fRz', 'fRp', 'ex', 'ey', 'lid'] as const
type Num = (typeof NUM)[number]
export type Frame = Record<Num, number>
export const REST = (): Frame => NUM.reduce((o, k) => { o[k] = 0; return o }, {} as Frame)
interface ArmState { w: number; r: number; pose: [number, number, number, number]; vp: number[]; p: THREE.Vector3; v: THREE.Vector3; pole: THREE.Vector3; rot: THREE.Vector3; want: Hand | null; stiff: number; fresh: boolean }
const arm = (): ArmState => ({ w: 0, r: 0, pose: [0, 12, 14, 0.2], vp: [0, 0, 0, 0], p: V(), v: V(), pole: V(0.7, -1, -0.35), rot: V(), want: null, stiff: 14, fresh: true })

/** one clip in progress */
export class Playing {
  t = 0; w = 0; done = false; ending = false; private fi = 0; private oi = 0; hands = true
  constructor(public name: string, public clip: Clip, public side: 1 | -1, public size: number, public tempo: number, public pri: number) {}
  /** ease out early */ stop() { this.ending = true }
  step(dt: number, a: Act) {
    this.t += dt * this.tempo; const c = this.clip; if (c.loop && this.t > c.dur) { this.t -= c.dur; this.fi = this.oi = 0 }
    while (c.face && this.fi < c.face.length && this.t >= c.face[this.fi][0]) { const [, e, k] = c.face[this.fi++]; a.b.face.feel(e, k, Math.max(0.5, (c.dur - this.t) / this.tempo)) }
    while (c.on && this.oi < c.on.length && this.t >= c.on[this.oi][0]) a.onCue(c.on[this.oi++][1], this)
    if (!c.loop && this.t > c.dur) this.ending = true; this.w = damp(this.w, this.ending ? 0 : 1, this.ending ? 9 : 24, dt); if (this.ending && this.w < 0.03) this.done = true
  }
  /** the poses so far, merged: whatever a later one doesn't mention stays as it was */
  pose(): [Pose, number] { const p: Pose = {}; let s = 14; for (const [t, q, k] of this.clip.keys) { if (t > this.t) break; Object.assign(p, q); s = k ?? 14 } const o = { ...p }; this.clip.move?.(this.t, o, this.size); return [o, s * Math.sqrt(this.tempo)] }
}
/** how one person carries themselves */
export interface Manner { size: number; tempo: number; /** 0.3 wobbly .. 0.9 crisp */ settle: number; /** favoured hand: 1 left, -1 right */ hand: 1 | -1 }

export class Act {
  out = REST(); private vel = REST(); playing: Playing[] = []; L = arm(); R = arm(); manner: Manner = { size: 1, tempo: 1, settle: 0.6, hand: -1 }; clips: Record<string, Clip> = {}
  /** hands and feet that are needed elsewhere */ busy = { L: false, R: false, legs: false }
  onCue: (what: string, p: Playing) => void = () => {}; private marks: Partial<Record<Mark, { p: THREE.Vector3; head: boolean }>> = {}; private reach = 0.4; private stiff = 14; palm = 0.05
  constructor(public b: Biped) {}
  get idle() { return !this.playing.some(p => !p.ending && !p.clip.loop) }
  has(n: string) { return this.playing.some(p => p.name === n && !p.ending) }

  play(name: string, o: { side?: 1 | -1; size?: number; tempo?: number; pri?: number } = {}) {
    const c = this.clips[name]; if (!c) throw new Error('no such gesture: ' + name); let side = o.side ?? this.manner.hand; const one = c.keys.some(k => k[1].A) && !c.keys.some(k => k[1].B)
    if (one && o.side === undefined && this.busy[side > 0 ? 'L' : 'R'] && !this.busy[side > 0 ? 'R' : 'L']) side = -side as 1 | -1
    const p = new Playing(name, c, side, (o.size ?? 1) * this.manner.size, (o.tempo ?? 1) * this.manner.tempo, o.pri ?? c.pri ?? 1); for (const q of this.playing) if (q.name === name || (q.pri <= p.pri && !q.clip.loop && this.clash(q.clip, c))) q.stop(); this.playing.push(p); this.playing.sort((x, y) => x.pri - y.pri); return p
  }
  private clash(a: Clip, b: Clip) { const uses = (c: Clip, k: keyof Pose) => c.keys.some(q => q[1][k] !== undefined); return (uses(a, 'A') || uses(a, 'B')) && (uses(b, 'A') || uses(b, 'B')) || (uses(a, 'fA') && uses(b, 'fA')) }
  stop(name?: string) { for (const p of this.playing) if (!name || p.name === name) p.stop() }

  /** where the parts of this particular body are, measured from its own mesh */
  measure() {
    const r = this.b.rest, C = r.chest, body = this.b.model.getObjectByName('body') as THREE.SkinnedMesh, mouth = this.b.model.getObjectByName('mouth') as THREE.SkinnedMesh; if (!r.armL || !r.head || !body) return this
    const P = body.geometry.getAttribute('position'), J = body.geometry.getAttribute('skinIndex'), W = body.geometry.getAttribute('skinWeight'), names = body.skeleton.bones.map(b => b.name), front = (y: number, h = 0.05, back = false) => { let z = 0; for (let i = 0; i < P.count; i++) if (Math.abs(P.getX(i)) < 0.09 && Math.abs(P.getY(i) - y) < h && !/hand|fore|arm|pack/.test(names[J.getX(i)])) z = back ? Math.min(z, P.getZ(i)) : Math.max(z, P.getZ(i)); return z }
    let palm = 0, n = 0, top = -9; const H = names.indexOf('handL'), hd = names.indexOf('head'); for (let i = 0; i < P.count; i++) { if (J.getX(i) === H && W.getX(i) > 0.9) { palm += r.handL.distanceTo(V(P.getX(i), P.getY(i), P.getZ(i))); n++ } if (J.getX(i) === hd && Math.abs(P.getX(i)) < 0.12) top = Math.max(top, P.getY(i)) } this.palm = n ? (palm / n) * 0.95 : 0.05
    const box = new THREE.Box3(); if (mouth) { mouth.geometry.computeBoundingBox(); box.copy(mouth.geometry.boundingBox!) } const M = mouth ? box.getCenter(V()) : r.head.clone().add(V(0, 0.08, 0.15)), mw = mouth ? box.max.x - box.min.x : 0.15; if (mouth) M.z = box.max.z
    const e = this.b.meta.eyes?.[0], E = e ? this.b.rest[e.bone].clone().add(V(Math.abs(e.pos[0]), e.pos[1], e.pos[2] + e.r[2])) : M.clone().add(V(0.05, 0.15, 0)), er = e ? e.r[1] : 0.06, len = (this.reach = r.armL.distanceTo(r.foreL) + r.foreL.distanceTo(r.handL)), sx = Math.abs(r.armL.x), belly = (r.hips.y + r.chest.y) / 2, set = (k: Mark, p: THREE.Vector3, head = false) => { this.marks[k] = { p: p.sub(head ? r.head : C), head } }
    set('chin', M.clone().add(V(0.01, -mw * 0.42, 0.02)), true); set('mouth', M.clone().add(V(0.01, 0, 0.03)), true); set('cheek', M.clone().add(V(mw * 0.62, mw * 0.1, -0.01)), true); set('eye', E.clone().add(V(0, 0, 0.03)), true); set('brow', E.clone().add(V(0, er + 0.03, 0)), true); set('top', V(0.05, top + 0.01, r.head.z + 0.04), true); set('back', V(0.05, (top + r.head.y) / 2, front((top + r.head.y) / 2, 0.06, true) - 0.02), true); set('ear', V(Math.max(E.x + 0.08, mw), E.y, r.head.z + 0.05), true)
    set('chest', V(0.03, C.y + 0.02, front(C.y + 0.02) + 0.03)); set('belly', V(sx * 0.4, belly, front(belly) + 0.03)); set('hip', V(Math.max(sx * 0.95, 0.12), r.hips.y + 0.05, 0.03)); set('side', V(sx * 1.35, r.hips.y - 0.02, 0.04)); set('front', V(sx * 0.9, C.y + 0.02, front(C.y) + len * 0.55)); set('high', V(sx + len * 0.35, C.y + len * 0.75, len * 0.35)); set('wide', V(sx + len * 0.85, C.y + len * 0.15, len * 0.30)); set('low', V(sx * 0.9, r.hips.y + 0.04, front(r.hips.y) + len * 0.35)); set('knee', V(sx * 0.8, r.hips.y * 0.55, front(r.hips.y) + 0.12)); set('otherarm', V(-sx * 0.72, C.y - len * 0.22, front(C.y) + 0.035)); return this
  }

  /** same species, same measurements */ like(o: Act) { this.marks = o.marks; this.reach = o.reach; this.palm = o.palm; return this }
  /** advance every clip; returns torso, head and feet. Hands come later, once the head has been placed */
  step(dt: number): Frame {
    for (const p of this.playing) p.step(dt, this); if (this.playing.some(p => p.done)) this.playing = this.playing.filter(p => !p.done)
    const T = REST(); let stiff = 12; const hands: Record<'L' | 'R', [Hand | null, number, number]> = { L: [null, 0, 12], R: [null, 0, 12] }
    for (const p of this.playing) {
      const [q, s] = p.pose(), w = p.w, d = p.side, k = p.size, mix = (c: Num, v: number | undefined, f = k) => { if (v !== undefined) T[c] += (v * f - T[c]) * w }; stiff = Math.max(stiff, s * w)
      if (q.head) { mix('hy', q.head[0] * d); mix('hp', q.head[1]); mix('hr', q.head[2] * -d) } mix('lean', q.lean); mix('chest', q.chest); mix('neck', q.neck); if (q.side !== undefined) mix('side', q.side * -d); if (q.twist !== undefined) mix('twist', q.twist * d); mix('hip', q.hip, 1); if (q.shift !== undefined) mix('shift', q.shift * d); mix('up', q.up); mix('sq', q.sq); mix('hsq', q.hsq); if (q.eyes) { mix('ex', q.eyes[0] * d, 1); mix('ey', q.eyes[1], 1) } mix('lid', q.lid, 1)
      if (q.shrug !== undefined || q.shrugA !== undefined) { const b = q.shrug ?? 0, a = q.shrugA ?? 0; mix('shL', b + (d > 0 ? a : 0)); mix('shR', b + (d > 0 ? 0 : a)) }
      if (!this.busy.legs) for (const [f, S] of [[q.fA, d > 0 ? 'L' : 'R'], [q.fB, d > 0 ? 'R' : 'L']] as const) if (f) { mix(`f${S}w`, 1, 1); mix(`f${S}x`, f[0], 1); mix(`f${S}y`, f[1], 1); mix(`f${S}z`, f[2], 1); mix(`f${S}p`, f[3], 1) }
      for (const [h, S] of [[q.A, d > 0 ? 'L' : 'R'], [q.B, d > 0 ? 'R' : 'L']] as const) if (h !== undefined && !(this.busy[S] && p.pri < 5)) hands[S] = [h, h ? w : 0, s]
    }
    const z = this.manner.settle, n = Math.max(1, Math.ceil(dt / 0.012)), h = dt / n; this.stiff = damp(this.stiff, stiff, 20, dt)
    if (dt > 0) for (const c of NUM) { const f = c === 'ex' || c === 'ey' || c === 'lid' ? 26 : Math.min(30, this.stiff); let x = this.out[c], v = this.vel[c]; for (let i = 0; i < n; i++) { v += (f * f * (T[c] - x) - 2 * z * f * v) * h; x += v * h } this.out[c] = x; this.vel[c] = v }
    for (const S of ['L', 'R'] as const) { const a = this[S], [want, w, s] = hands[S]; if (want) a.want = want; a.stiff = s; a.w = damp(a.w, want ? w : 0, want ? 20 : 8, dt); if (a.w < 0.02) a.fresh = true }
    return this.out
  }
  /** a place on the body as it is posed now, in chest space, for one side */
  mark(m: Mark, sg: number, out = V()) {
    const k = this.marks[m], B = this.b.bones; if (!k) return out.set(sg * 0.2, 0, 0.2); out.copy(k.p); out.x *= sg; if (k.head) out.applyQuaternion(B.head.quaternion).add(B.head.position).applyQuaternion(B.neck.quaternion).add(B.neck.position); return out
  }
  /** settle one hand; the rig then solves the arm */
  hand(S: 'L' | 'R', dt: number) {
    const a = this[S], q = a.want, sg = S === 'L' ? 1 : -1; if (!q || a.w < 0.005) return a; const z = Math.min(0.85, this.manner.settle + 0.05), n = Math.max(1, Math.ceil(dt / 0.012)), h = dt / n, f = a.stiff, rot = q.rot ?? [0, 0, 0], k = 1 - Math.exp(-f * dt)
    a.rot.x += (rot[0] - a.rot.x) * k; a.rot.y += (rot[1] * sg - a.rot.y) * k; a.rot.z += (rot[2] * sg - a.rot.z) * k
    if ('arm' in q) { const to = q.arm; a.r = damp(a.r, 0, f, dt); if (a.fresh) { a.r = 0 } for (let j = 0; j < 4; j++) { const g = to[j] ?? 0.2; if (a.fresh) { a.pose[j] = g; a.vp[j] = 0 } else for (let i = 0; i < n; i++) { a.vp[j] += (f * f * (g - a.pose[j]) - 2 * z * f * a.vp[j]) * h; a.pose[j] += a.vp[j] * h } } }
    else {
      const T = this.mark(q.at, sg); if (q.off) T.add(V(q.off[0] * sg, q.off[1], q.off[2]).multiplyScalar(this.reach)); const P = q.pole ?? [0.8, -1, -0.3]; a.pole.lerp(V(P[0] * sg, P[1], P[2]), a.fresh ? 1 : k); a.r = a.fresh ? 1 : damp(a.r, 1, f, dt)
      if (a.fresh) { a.p.copy(T); a.v.set(0, 0, 0) } else for (let i = 0; i < n; i++) { a.v.addScaledVector(V().subVectors(T, a.p).multiplyScalar(f * f).addScaledVector(a.v, -2 * z * f), h); a.p.addScaledVector(a.v, h) }
    } a.fresh = false; return a
  }
}
export { clamp, sat, smooth }
