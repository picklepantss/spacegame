/** The street, noticing. Lantern flowers ring when you brush past them, houses open one eye, and three of the toadstools turn out to be springs. */
import * as THREE from 'three'
import { choose, clamp, rnd, Spring } from '../core/math'
import type { Game } from '../game'
import type { Perigee } from '../places/perigee'
import { U } from '../render/shared'
import type { Solid } from '../world/collide'
import { halos } from '../world/town'

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z)
/** no wrong notes in it, so a flowerbed can't play one */
const SCALE = [392, 440, 523.3, 587.3, 659.3, 784, 880, 1046.5], up = (n: number) => { const m = SCALE.length * 2 - 2, k = ((n % m) + m) % m; return SCALE[k < SCALE.length ? k : m - k] }
interface Bell { p: THREE.Vector3; top: number; f: number; cool: number }
interface Ring { b: Bell; t: number; dx: number; dz: number; loud: number }
interface Cap { p: THREE.Vector3; size: number; sq: Spring; s: Solid; f: number; m: THREE.Matrix4 }
const GLOWS = 28

export class Wakes {
  private bells: Bell[] = []; private rings: Ring[] = []; private glow: THREE.InstancedMesh; private eyes: { i: number; c: THREE.Vector3; cool: number }[]; caps: Cap[] = []; /** how many in a row, without touching the floor */ row = 0; private air = 0; best = 0
  private M = new THREE.Matrix4(); private Q = new THREE.Quaternion(); private S = V()
  constructor(private G: Game, private L: Perigee, caps: [number, number, number][]) {
    const T = L.town, col = T.col
    for (const [x, y, z, s, tall] of T.planted) this.bells.push({ p: V(x, y, z), top: tall * s * 0.72, f: up(Math.round(x * 0.9 + z * 1.3)), cool: 0 })
    this.glow = halos(Array.from({ length: GLOWS }, () => ({ p: [0, -99, 0], s: 1, k: '', c: '#ffb48c' })), { value: 1 }); this.glow.instanceMatrix.setUsage(THREE.DynamicDrawUsage); L.g.add(this.glow)
    this.eyes = T.outlooks.filter(o => [1, 2, 5].includes(T.sort(o.i))).map(o => ({ i: o.i, c: o.c, cool: rnd(0, 4) }))
    caps.forEach(([x, z, size], i) => { const y = col.ground(x, z), s = { c: [0, 0, 0.54 * size], x, z, r: 0.54 * size, y0: y, y1: y + 0.45 * size, t: 'cap' } as Solid; col.solids.push(s); this.caps.push({ p: V(x, y, z), size, sq: new Spring(0, 5.2, 0.22), s, f: SCALE[(i * 2) % 5], m: new THREE.Matrix4() }) })
    this.best = G.diary.get('capbest', 0) as number; L.crowd.laid.add(t => { if (!this.put) for (const c of this.caps) if (c.p.distanceToSquared(G.rig.cam.position) < 1600) t.put('springcap', c.m) })
  }
  /** rolled out of the way, for a race */ private put = false
  clear(away: boolean) { this.put = away; for (const c of this.caps) c.s.off = away }
  private ring(b: Bell, dx: number, dz: number, loud = 1, later = 0) { if (b.cool > 0) return; b.cool = 1.5 + later; const l = Math.hypot(dx, dz) || 1; this.rings.push({ b, t: -later, dx: dx / l, dz: dz / l, loud }); if (this.rings.length > GLOWS) this.rings.shift() }
  /** everything with a light in it, from here outwards */
  wave(p: THREE.Vector3, r = 26) {
    for (const b of this.bells.map(b => ({ b, d: b.p.distanceTo(p) })).filter(o => o.d < r).sort((a, b) => a.d - b.d).slice(0, GLOWS)) this.ring(b.b, b.b.p.x - p.x, b.b.p.z - p.z, 0.5, b.d / 13)
    for (const e of this.eyes) { const d = e.c.distanceTo(p); if (d < r && !this.L.town.held.has(e.i)) this.L.town.blink(e.i, d / 13) }
  }
  update(dt: number) {
    const G = this.G, P = G.player, T = this.L.town, play = G.mode === 'play' && !this.L.shutIn, v = Math.hypot(P.vel.x, P.vel.z)
    for (const b of this.bells) { b.cool -= dt; if (play && v > 0.7 && b.cool <= 0) { const x = b.p.x - P.pos.x, z = b.p.z - P.pos.z; if (x * x + z * z < 1.7 && Math.abs(b.p.y - P.pos.y) < 1.3) { this.ring(b, x + P.vel.x * 0.4, z + P.vel.z * 0.4, clamp(0.55 + v * 0.1, 0, 1)); G.diary.did('rang') } } }
    // ringing: it swings, it lights up, and it takes its time about stopping
    const R = U.uRung.value; let n = 0; for (const r of this.rings) { const was = r.t; r.t += dt; if (was <= 0 && r.t > 0 && !this.L.shutIn) G.sound.tinkle(r.b.f, r.b.p, 0.085 * r.loud) } this.rings = this.rings.filter(r => r.t < 1.9)
    const live = this.rings.filter(r => r.t > 0); for (let i = 0; i < 4; i++) { const r = live[live.length - 1 - i]; if (!r) { R[i].set(0, -999, 0, 0); continue } const k = Math.sin(r.t * 9.5) * Math.exp(-r.t * 2.3) * 0.34 * Math.min(1, 0.4 + r.loud); R[i].set(r.b.p.x, r.b.p.z, r.dx * k, r.dz * k) }
    for (const r of live) { if (n >= GLOWS) break; const k = Math.min(1, r.t * 12) * Math.exp(-r.t * 1.9), s = 0.25 + 1.15 * k; this.glow.setMatrixAt(n++, this.M.makeScale(s, s, s).setPosition(r.b.p.x, r.b.p.y + r.b.top, r.b.p.z)) } const c = this.glow; c.count = n; c.visible = n > 0; if (n) c.instanceMatrix.needsUpdate = true
    // the houses. They'd have said something, only they were asleep
    if (play) for (const e of this.eyes) { e.cool -= dt; if (e.cool > 0 || T.held.has(e.i)) continue; const d = Math.hypot(e.c.x - P.pos.x, e.c.z - P.pos.z); if (d < 8.5 && d > 2.2 && Math.abs(e.c.y - P.pos.y) < 9) { e.cool = rnd(18, 45); T.blink(e.i, rnd(0, 0.7)); if (Math.random() < 0.6) G.sound.pop() } }
    // the springs
    let on: Cap | null = null; if (!this.put) for (const q of this.caps) if (Math.hypot(P.pos.x - q.p.x, P.pos.z - q.p.z) < 0.54 * q.size + 0.14 && Math.abs(P.pos.y - q.s.y1!) < 0.06) on = q
    if (play && on && P.grounded && !P.seat && !P.held) {
      this.row++; this.air = 0; const v1 = Math.min(9.4, 6.1 + this.row * 0.42); P.vel.y = v1; P.grounded = false; P.a.hop(); on.sq.v -= 7 + this.row * 0.3; G.sound.boing(on.p); G.sound.tinkle(up(this.row - 1), on.p, 0.07); P.perf.feel(this.row > 3 ? 'delighted' : 'excited', 1.2, 1.4); G.diary.did('sprung'); if (this.row > this.best) { this.best = this.row; G.diary.put('capbest', this.best) }
      const say = (s: string) => G.ui.bark(P, () => P.a.bonePos('head').add(V(0, 0.5, 0)), s, 1.3); if (this.row === 1) for (const g of this.L.about?.by.class?.who ?? []) if (g.e.shown && Math.random() < 0.5) g.look(() => P.a.bonePos('head'), 3)
      if (this.row === 4) say(choose(['WHEEE!', 'It\u2019s a SPRING!', 'Boing.'])); if (this.row > 0 && this.row % 8 === 0) { say(`${this.row}!`); this.wave(on.p); G.sound.act('hooray', on.p); for (const s of this.L.about?.stages ?? []) if (s.on) for (const g of s.who) if (g.e.root.position.distanceTo(on.p) < 12) { g.look(() => P.a.bonePos('head'), 3); g.perf.do(choose(['clap', 'bounce'])) } }
    } else if (P.grounded) this.row = 0
    for (const q of this.caps) { const s = q.sq.step(0, dt), y = clamp(1 + s * 0.42, 0.45, 1.4), w = 1 / Math.sqrt(y); this.S.set(q.size * w, q.size * y, q.size * w); q.m.compose(q.p, this.Q, this.S) }
  }
}
