/**
 * Somebody with a name, sitting down with people who haven't got one. The crowd is drawn all at once; Early isn't. As far as anybody at the table can tell,
 * though, he's one of the party: this gives a full-sized actor whatever a Guest expects of an Extra.
 */
import * as THREE from 'three'
import type { Held, Things } from '../render/things'
import type { Extra } from '../render/crowd'
import { Biped, Reach } from './actor'

const M = new THREE.Matrix4(), M2 = new THREE.Matrix4(), P = new THREE.Vector3(), S = new THREE.Vector3(), Q = new THREE.Quaternion(), E = new THREE.Euler(), CUPS = new Set(['mug', 'glass'])
export class Known extends Biped {
  size = 1; every = 1; shade = true; held: Held[] = []; before: ((dt: number) => void) | null = null; lowReach: Reach = {}; kind = { arm: 0.4, name: '' }; private show = true; private owed = 0
  /** pad: how far their middle sits above a cushion */
  constructor(private pad = 0.08, private back = 0.02, private spread = 0.08) { super() }
  /** what the rest of the game calls them when it's counting heads */ get extra() { return this as unknown as Extra }
  async load(name: string) { await super.load(name); const r = this.rest; this.kind.name = name; this.kind.arm = r.armL.distanceTo(r.foreL) + r.foreL.distanceTo(r.handL); return this }
  get shown() { return this.show } set shown(on: boolean) { this.show = on; this.root.visible = on }
  perch(top: number, o: { knee?: number; spread?: number; swing?: number; back?: number } = {}) { if (top <= 0) { this.sit = 0; return this } this.sit = 1; const r = this.rest, h = top + this.pad, shin = r.shinL ? r.shinL.distanceTo(r.footL) : 0.3, foot = r.footL?.y ?? 0.08; this.seat = { h, z: o.back ?? this.back, knee: o.knee ?? 0.05, spread: o.spread ?? this.spread, feet: Math.max(0, h - shin - foot), swing: o.swing ?? (h - shin - foot > 0.06 ? 0.8 : 0.12) }; return this }
  get chestY() { const r = this.rest; return (this.sit > 0.5 ? this.seat.h : r.hips.y) + r.chest.y - r.hips.y }
  /** the same clock as everybody else: only as often as anybody can tell */
  tick(dt: number) { this.owed += dt; if (this.owed < 0.001) return; const d = Math.min(0.12, this.owed); this.owed = 0; this.update(d) }
  update(dt: number) { this.before?.(dt); super.update(dt) }
  wears() { /* what they came in */ }
  /** what's in their hands, added to everybody else's */
  lay = (T: Things) => {
    if (!this.show) return; for (const h of this.held) { const b = this.bones[h.on]; if (!b) continue; const k = h.size ?? 1; b.updateWorldMatrix(true, false); const w = b.matrixWorld
      if (h.level) { P.set(...(h.at ?? [0, -0.05, 0])).applyMatrix4(w); const e = this.root.matrixWorld.elements, l = Math.hypot(e[0], e[2]) || 1, c = e[0] / l, n = -e[2] / l; if (CUPS.has(h.what)) M.set(c * k, -n * k, 0, P.x, 0, 0, k, P.y, -n * k, -c * k, 0, P.z, 0, 0, 0, 1); else M.set(c * k, 0, n * k, P.x, 0, k, 0, P.y, -n * k, 0, c * k, P.z, 0, 0, 0, 1); T.put(h.what, M); continue }
      M2.compose(P.set(...(h.at ?? [0, 0, 0])), Q.setFromEuler(E.set(...(h.turn ?? [0, 0, 0]))), S.setScalar(k)); T.put(h.what, M.multiplyMatrices(w, M2)) }
  }
}
