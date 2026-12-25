/**
 * Whose turn it is to have something happen to them. A street is quiet most of the time; that's what makes the rest of it funny.
 * An incident says when it would make sense and how often is too often. This decides whether now is a good moment, and then gets out of the way.
 */
import * as THREE from 'three'
import { Director, Script } from '../acting/director'
import type { Npc } from '../characters/npc'
import { clamp, rnd, wrap } from '../core/math'
import type { Bonds } from './bonds'

export interface Incident {
  id: string; /** 1 a small thing, 2 worth stopping for, 3 one of those evenings */ size: 1 | 2 | 3
  /** seconds before it could happen again */ rest: number; /** who it needs, and needs to themselves */ who?: () => Npc[]
  /** how good a moment this is. 0: not now */ when: () => number; play: () => Script; /** may overlap with other things */ aside?: boolean; /** funnier if this is already going on: it needn't wait its turn */ during?: string
}
export interface Eye { p: THREE.Vector3; yaw: number; busy: boolean }

export class Incidents {
  dir = new Director(); private last = new Map<string, number>(); private clock = 0; /** peace and quiet, in seconds */ quiet = 9; private bigQuiet = 14; private asideQuiet = 4; private look = 0; now: Incident | null = null; private nowAt = 0; private duet = false; private beside = new Set<string>(); /** for whoever is writing this up */ log: { t: number; id: string; done: boolean }[] = []; /** only this one, please */ only: string | null = null; on = true
  constructor(public list: Incident[], private eye: () => Eye, private bonds: Bonds) {}
  /** how well the player could see something from where they are: 1 in front of them at a nice distance, 0 not at all */
  view(p: THREE.Vector3, near = 3, far = 24) { const e = this.eye(), d = Math.hypot(p.x - e.p.x, p.z - e.p.z); if (d > far || d < near) return 0; const y = Math.abs(wrap(Math.atan2(p.x - e.p.x, p.z - e.p.z) - e.yaw)); return (y < 0.75 ? 1 : y < 1.4 ? 0.45 : 0.12) * clamp(1.25 - d / far, 0.25, 1) }
  dist(p: THREE.Vector3) { const e = this.eye().p; return Math.hypot(p.x - e.x, p.z - e.z) }
  private free(i: Incident) { return (i.who?.() ?? []).every(n => !n.talking && !n.hold && n.a.root.visible && (!n.perf || n.perf.free)) }
  start(id: string) { const i = this.list.find(q => q.id === id); if (i) this.begin(i) }
  private begin(i: Incident) {
    this.last.set(i.id, this.clock); this.bonds.note('saw ' + i.id); const side = !!i.aside || !!this.now; if (side) this.beside.add(i.id); else { this.now = i; this.nowAt = this.clock; this.duet = Math.random() < 0.4 || this.list.some(q => q.during === i.id && !this.last.has(q.id)) } const at = this.clock
    void this.dir.run(i.id, i.play()).then(ok => { this.log.push({ t: at, id: i.id, done: ok }); if (this.log.length > 80) this.log.shift(); this.last.set(i.id, this.clock); if (side) { this.beside.delete(i.id); if (i.aside) { this.asideQuiet = rnd(5, 12); return } } if (this.now === i) this.now = null; this.quiet = i.size === 1 ? rnd(6, 13) : i.size === 2 ? rnd(12, 24) : rnd(18, 34); if (i.size > 1) this.bigQuiet = i.size === 3 ? (/* the first evening, everybody makes an effort */ this.list.some(q => q.size === 3 && !this.last.has(q.id)) ? rnd(22, 38) : rnd(75, 130)) : Math.max(this.bigQuiet, rnd(25, 45)) })
  }
  stop(n?: Npc) { if (!n) { this.dir.cancel(); return } for (const i of this.list) if (this.dir.running(i.id) && i.who?.().includes(n)) this.dir.cancel(i.id) }
  update(dt: number) {
    this.clock += dt; this.quiet -= dt; this.bigQuiet -= dt; this.asideQuiet -= dt; this.dir.update(dt); this.look -= dt; if (this.look > 0 || !this.on) return; this.look = 0.5; const e = this.eye(); if (e.busy) return
    if (this.now && this.duet && this.clock - this.nowAt > 9) { const i = this.list.find(q => q.during === this.now!.id && !this.dir.running(q.id) && this.clock - (this.last.get(q.id) ?? -1e4) > q.rest && this.free(q) && q.when() > 0); if (i) { this.duet = false; this.begin(i) } }
    for (const aside of [false, true]) {
      if (aside ? this.asideQuiet > 0 || this.beside.size > 1 : this.now || [...this.beside].some(b => !this.list.find(q => q.id === b)!.aside) || this.quiet > 0) continue
      const L = this.list.filter(i => !!i.aside === aside && (!this.only || this.only === i.id) && !this.dir.running(i.id) && (i.size < 3 || this.bigQuiet <= 0 || this.only) && this.clock - (this.last.get(i.id) ?? -1e4) > i.rest && this.free(i)).map(i => ({ i, w: Math.max(0, i.when()) * (this.last.has(i.id) ? 0.6 : 1.8) * [0, 1, 1.3, 2.4][i.size] })).filter(x => x.w > 0.05)
      if (!L.length) continue; const sum = L.reduce((s, x) => s + x.w, 0); if (Math.random() > sum * 0.45) continue; let r = rnd(sum); for (const x of L) if ((r -= x.w) <= 0) { this.begin(x.i); break }
    }
  }
}
