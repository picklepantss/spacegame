/**
 * What it's like to live in something that used to be a ship: what's underfoot, what the air's doing, and who can hear whom through what.
 * Nobody who lives in one ever notices any of this. They'd only notice if it stopped.
 */
import * as THREE from 'three'
import type { Aboard, Underfoot } from '../core/audio'
import { clamp, rnd } from '../core/math'
import type { Game } from '../game'
import type { Perigee } from '../places/perigee'
import { un } from './six'

type Zone = 'out' | 'in' | 'ham' | 'captain' | 'bath' | 'ten'
/** odd means in. Holes look after themselves */
const within = (x: number, z: number, L?: number[][][]) => { let c = false; for (const r of L ?? []) for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const [xi, zi] = r[i], [xj, zj] = r[j]; if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) c = !c } return c }

export class Hull {
  private next = 4; private boil = 2; private sing = 25; private hot = 0
  constructor(private L: Perigee, private G: Game) {
    // everybody else's feet. You can tell who it is, after a while
    for (const r of L.kin.all) r.a.onStep = h => { const p = r.pos; if (G.mode === 'title' || p.distanceTo(G.player.pos) > 10 || !this.home(p)) return; const on = this.under(p); G.sound.tread(h, on, p, r.card.id === 'nib' ? 0.24 : r.card.id === 'dad' ? 0.42 : 0.32, (p.y - 0.18) / 3.18) }
  }
  private get T() { return this.L.town }
  /** in number six, somewhere. (The first room on the list is the shop) */
  private home(p: THREE.Vector3) { const R = this.T.data.indoors as { p: number[][]; y0: number; y1: number }[]; for (let i = 1; i < R.length; i++) if (p.y >= R[i].y0 && p.y <= R[i].y1 && within(p.x, p.z, [R[i].p])) return true; return false }
  private zone(p: THREE.Vector3): Zone { if (!this.home(p)) return this.ten(p) ? 'ten' : 'out'; const q = un(p); return q.y < 2.4 ? 'in' : q.x > -13.05 ? (q.z > 3.1 ? 'ham' : 'captain') : q.z > 2.25 && q.x < -15 ? 'bath' : 'in' }
  /** the only hall on the lane, apart from his own, that you ever get to see into */
  private ten(p: THREE.Vector3) { if (!('hall10' in this.T.data.anchors)) return false; const h = this.T.at('hall10'); if (Math.hypot(p.x - h.x, p.z - h.z) > 2.4) return false; const d = this.T.autos.get('front10')!; return (p.x - d.p.x) * Math.sin(d.yaw) + (p.z - d.p.z) * Math.cos(d.yaw) < -0.2 }
  /** the old airlock, on the way in from the wide street */
  private lock(p: THREE.Vector3) { const g = this.T.at('gatehouse'); return Math.abs(p.x - g.x) < 4.9 && Math.abs(p.z - g.z) < 1.95 }
  air(): Aboard {
    const p = this.G.player.pos, z = this.zone(p), q = un(p); if (z === 'out') return this.lock(p) ? 'passage' : 'lane'; if (z === 'bath') return 'bath'; if (z !== 'in') return 'cabin'
    return q.y > 2.4 ? 'landing' : q.z < 3.4 ? 'hall' : q.x > -12.6 ? 'bridge' : 'galley'
  }
  under(p: THREE.Vector3): Underfoot {
    const q = un(p); if (this.home(p)) { if (q.y > 0.34 && q.y < 3.2) return q.z < 3.4 ? 'stair' : 'rug'; const a = this.zone(p); if (a === 'bath') return 'tile'; if (a !== 'in') return 'rug'; if (q.y > 2.4 || q.z < 3.4) return 'deck'; if (q.x < -12.6) return 'tile'; const s = un(this.T.at('homeseat')); return Math.hypot(q.x - s.x - 1.6, q.z - s.z) < 1.9 ? 'rug' : 'deck' }
    if (this.lock(p)) return 'deck'; if (q.x > -19 && q.x < -6 && q.z > 0 && q.z < 11 && q.y > 2.6) return 'grate'; return within(p.x, p.z, this.T.data.turf as number[][][]) ? 'grass' : within(p.x, p.z, this.T.data.bark as number[][][]) ? 'bark' : 'path'
  }
  /** how shut everything is between him and there. A door that's opening lets the sound out a bit at a time, which is most of what's nice about doors */
  shut(p: THREE.Vector3) {
    const me = this.G.player.pos, a = this.zone(me), b = this.zone(p), T = this.T, o = (n: string) => clamp(T.autos.get(n)?.open ?? 0, 0, 1); for (const n of ['front6', 'ham', 'captain', 'bath', 'hatch', 'galley']) { const d = T.autos.get(n); if (d && Math.abs(p.y - d.p.y) < 2.7 && Math.hypot(p.x - d.p.x, p.z - d.p.z) < 0.9) return 0 } // the door itself is on both sides of the door
    if (a === b) return a === 'in' && Math.abs(me.y - p.y) > 2 ? 0.5 : 0; const is = (x: Zone, y: Zone) => a === x && b === y || a === y && b === x
    if (is('ten', 'out')) return 0.94 - 0.9 * o('front10'); return is('in', 'out') ? 1 - 0.92 * o('front6') : is('in', 'ham') ? 0.9 - 0.85 * o('ham') : is('in', 'captain') ? 0.9 - 0.85 * o('captain') : is('in', 'bath') ? 0.85 - 0.8 * o('bath') : is('out', 'ham') ? 1 - 0.85 * o('hatch') : 1
  }
  /** nine kettles live at number ten, and it shows. Every so often the house very nearly boils */
  private kettle(dt: number) {
    if (!('spout10' in this.T.data.anchors)) return; const G = this.G, at = this.T.at('spout10'), d = at.distanceTo(G.player.pos), near = G.mode !== 'title' && d < 30; this.sing -= dt; if (this.hot > 0) this.hot -= dt
    if (this.sing < 0) { this.sing = rnd(45, 100); if (near && d < 17) { this.hot = 2.6; this.boil = 0.25; G.sound.kettle(at) } }
    if ((this.boil -= dt) > 0) return; this.boil = this.hot > 0 ? 0.2 : rnd(2.4, 6); if (d > 48) return; const y = this.T.yaw('spout10'), out = new THREE.Vector3(Math.cos(y), 0, -Math.sin(y)), n = this.hot > 0 ? 1 : 1 + Math.floor(rnd(3))
    for (let i = 0; i < n; i++) G.fx.add('puff', at.clone().addScaledVector(out, 0.05 * i), { v: out.clone().multiplyScalar(this.hot > 0 ? 0.9 : 0.34).add(new THREE.Vector3(rnd(-0.07, 0.07), this.hot > 0 ? 0.95 : 0.52, rnd(-0.07, 0.07))), drag: 0.5, g: -0.05, life: rnd(1.7, 2.5), size: rnd(0.15, 0.22) * (this.hot > 0 ? 1.3 : 1), grow: rnd(0.26, 0.42), rot: rnd(6), spin: rnd(-0.5, 0.5), col: '#efe6d8', wait: i * 0.26 })
    if (this.hot <= 0 && near && d < 14) G.sound.act('steam', at)
  }
  /** and there's a tree with lamps in it, which has opinions about the breeze */
  update(dt: number) { this.kettle(dt); if ((this.next -= dt) > 0) return; this.next = rnd(5, 13); const p = this.G.player.pos, G = this.G; if (G.mode !== 'title') for (const n of ['bulbs0', 'bulbs1']) if (n in this.T.data.anchors) { const a = this.T.at(n); if (a.distanceTo(p) < 15 && this.zone(p) === 'out') G.sound.bulbs(a) } }
}
