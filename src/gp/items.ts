/** What's in the parcels. Nobody ordered any of it. */
import * as THREE from 'three'
import { clamp, damp, rnd } from '../core/math'
import type { Set_ } from './courses'
import { Batch, G, INKC, mat, one, PAINT, INK } from './draw'
import type { Alien } from './drivers'
import type { Race } from './race'
import { frame, V } from './track'

export type Item = 'fizz' | 'fizz3' | 'ball' | 'jelly' | 'bubble' | 'gran' | 'burp'
export const NAMES: Record<Item, string> = { fizz: 'Fizz', fizz3: 'Fizz, times three', ball: 'Hot meatball', jelly: 'Wobbler jelly', bubble: 'Bath bubble', gran: 'Gran\u2019s on the phone', burp: 'The Big Burp' }
const svg = (s: string) => `<svg viewBox="0 0 64 64">${s}</svg>`, bottle = (x: number, y: number, k = 1, r = 0) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${k})"><path d="M-5-22h10v11q0 5 6 10 4 4 4 9v12q0 6-6 6H-9q-6 0-6-6V8q0-5 4-9 6-5 6-10z" fill="#7ff0dc" class="k"/><path d="M-15 8h30v10h-30z" fill="#fff"/><rect x="-7" y="-27" width="14" height="8" rx="3" fill="#e8543a" class="k"/></g>`
export const ICON: Record<Item, string> = {
  fizz: svg(bottle(32, 34, 1.05, 10)), fizz3: svg(bottle(17, 36, 0.74, -12) + bottle(47, 36, 0.74, 12) + bottle(32, 32, 0.86)),
  ball: svg('<path d="M8 16q8-8 15 0M41 16q8-8 15 0M26 12q6-7 12 0" fill="none" stroke="#fff1d6" stroke-width="4" stroke-linecap="round"/><circle cx="32" cy="38" r="21" fill="#a85a3a" class="k"/><path d="M13 32q8-15 20-14 15 1 18 15-6 5-9 0-5 9-11 1-5 8-10 1-4 4-8-3z" fill="#d8472f" class="k"/><circle cx="26" cy="46" r="3" fill="#7a3d28"/><circle cx="40" cy="48" r="2.500" fill="#7a3d28"/>'),
  jelly: svg('<path d="M10 52q-2-10 4-14 1-20 18-22 17 2 18 22 6 4 4 14z" fill="#8fe07a" class="k"/><path d="M10 52q-2-10 4-14l6 6 6-6 6 6 6-6 6 6 6-6q6 4 4 14z" fill="#6cc45a"/><circle cx="25" cy="32" r="5" fill="#fff" class="k"/><circle cx="40" cy="32" r="5" fill="#fff" class="k"/><circle cx="26" cy="33" r="2" fill="#0f0b18"/><circle cx="39" cy="33" r="2" fill="#0f0b18"/>'),
  bubble: svg('<circle cx="32" cy="32" r="24" fill="#bff4f2" fill-opacity=".55" class="k"/><path d="M17 25q4-9 13-10" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round"/><path d="M46 42q-5 7-12 7" fill="none" stroke="#ff9ec0" stroke-width="5" stroke-linecap="round"/>'),
  gran: svg('<path d="M8 27q0-15 24-15t24 15q0 6-7 6t-7-6q0-3-10-3t-10 3q0 6-7 6t-7-6z" fill="#e8543a" class="k"/><path d="M18 36q0-8 14-8t14 8l6 14q1 5-4 5H16q-5 0-4-5z" fill="#e8543a" class="k"/><circle cx="32" cy="43" r="8" fill="#fff1d6" class="k"/><circle cx="32" cy="43" r="2.500" fill="#0f0b18"/>'),
  burp: svg('<path d="M14 44q-9-4-6-13 2-7 9-7 1-12 14-12 10 0 13 8 12-1 13 10 1 8-7 11 1 10-10 10-5 5-12 1-9 4-14-8z" fill="#a4d65e" class="k"/><path d="M24 32q8 8 17 0" fill="none" stroke="#0f0b18" stroke-width="4" stroke-linecap="round"/><circle cx="25" cy="25" r="2.600" fill="#0f0b18"/><circle cx="40" cy="25" r="2.600" fill="#0f0b18"/>'),
}
/** the further back, the sillier. at: 0 in front, 1 at the back */
export function deal(at: number, early: boolean): Item {
  const k = clamp(at, 0, 1), W: [Item, number][] = [['fizz', 2 + k * 3], ['fizz3', k > 0.3 ? 1 + k * 3.4 : 0], ['ball', k > 0 ? 3.4 - k : 0.7], ['jelly', 3.6 * (1 - k) + 0.5], ['bubble', 2.8 - k * 2], ['gran', early || k < 0.4 ? 0 : 1.1 * k], ['burp', early || k < 0.65 ? 0 : 3.2 * (k - 0.45)]]; let r = rnd(W.reduce((s, w) => s + w[1], 0)); for (const [i, w] of W) if ((r -= w) <= 0) return i; return 'fizz'
}

/** the same thing, a lot of times */
class Swarm {
  g = new THREE.Group(); private m: THREE.InstancedMesh[]
  constructor(src: THREE.Group, public n: number) { this.m = (src.children as THREE.Mesh[]).map(c => { const i = new THREE.InstancedMesh(c.geometry, c.material as THREE.Material, n); i.frustumCulled = false; i.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.g.add(i); return i }); this.m.reverse().forEach((q, i) => (q.renderOrder = -i * 0.1)) }
  put(i: number, m: THREE.Matrix4) { for (const q of this.m) q.setMatrixAt(i, m) } done() { for (const q of this.m) q.instanceMatrix.needsUpdate = true }
}
const parcel = () => one(b => { b.add(G.box(0.86, 0.72, 0.86), '#e0a85c', undefined, 0.055).add(G.box(0.89, 0.74, 0.17), '#e8543a', undefined, 0).add(G.box(0.17, 0.74, 0.89), '#e8543a', undefined, 0); for (const s of [-1, 1]) b.add(G.ring(0.14, 0.055, 14), '#e8543a', mat(V(s * 0.17, 0.44, 0), { e: [0, 0, s * 0.5] }), 0.03); b.add(G.ball(0.09, 8), '#e8543a', mat(V(0, 0.41, 0)), 0.03) })
const biscuit = () => one(b => { b.add(G.cyl(0.32, 0.32, 0.10, 11), '#e8b06a', mat(V(), { e: [Math.PI / 2, 0, 0] }), 0.045); for (const [x, y] of [[0.1, 0.12], [-0.12, 0.06], [0.03, -0.14], [0.17, -0.05], [-0.09, -0.1]]) b.add(G.box(0.075, 0.075, 0.13), '#7a4326', mat(V(x, y, 0), { e: [0, 0, x * 9] }), 0) })
export const meatball = () => one(b => { b.add(G.lump(0.44, 2, 0.09, 3), '#a85a3a', undefined, 0.05).add(G.lump(0.36, 5, 0.16, 3), '#d8472f', mat(V(0.05, 0.16, 0.02)), 0) })
const jelly = () => { const b = new Batch(); b.add(G.spin([[0, 0], [0.62, 0.02], [0.60, 0.16], [0.46, 0.36], [0.42, 0.62], [0.26, 0.82], [0, 0.86]], 20), '#8fe07a', undefined, 0.05); for (const x of [-0.15, 0.15]) b.add(G.ball(0.12, 10), '#fffaf0', mat(V(x, 0.62, -0.34)), 0.03).add(G.ball(0.055, 8), INKC, mat(V(x, 0.62, -0.45)), 0); return b.build() }
void PAINT; void INK

interface Shot { o: THREE.Object3D; s: number; x: number; h: number; vy: number; v: number; by: Alien; life: number; roll: number }
interface Blob { o: THREE.Object3D; s: number; x: number; t: number; by: Alien; h: number; vy: number }
const F = frame(), Q = new THREE.Quaternion(), M = new THREE.Matrix4(), B = new THREE.Matrix4(), S1 = V(), P1 = V(), A1 = V(0, 1, 0), NIL = new THREE.Matrix4().makeScale(0, 0, 0)
export class Items {
  g = new THREE.Group(); private boxes: Swarm; private bix: Swarm; private boxT: number[]; private bixT: number[]; shots: Shot[] = []; blobs: Blob[] = []; private ball = meatball(); private jel = jelly(); private t = 0; private bubbles = new Map<Alien, THREE.Mesh>()
  constructor(private R: Race, private S: Set_) { this.boxes = new Swarm(parcel(), Math.max(1, S.parcels.length)); this.bix = new Swarm(biscuit(), Math.max(1, S.biscuits.length)); this.boxT = S.parcels.map(() => 0); this.bixT = S.biscuits.map(() => 0); this.g.add(this.boxes.g, this.bix.g) }
  reset() { this.boxT.fill(0); this.bixT.fill(0); for (const q of [...this.shots, ...this.blobs]) q.o.removeFromParent(); this.shots = []; this.blobs = [] }
  private place(s: number, x: number, h: number, yaw: number, k: number) { const f = this.R.T.frame(s, F); B.makeBasis(f.r.clone().negate(), f.u, f.t); Q.setFromRotationMatrix(B); if (yaw) Q.multiply(new THREE.Quaternion().setFromAxisAngle(A1, yaw)); P1.copy(f.p).addScaledVector(f.r, x).addScaledVector(f.u, h); return M.compose(P1, Q, S1.setScalar(k)) }
  /** somebody uses whatever they've got */
  use(r: Alien, it: Item) {
    const R = this.R, T = R.T, me = R.heard(r)
    if (it === 'fizz' || it === 'fizz3') { r.shove(1.25, 1); r.emote('excited', 1, 1.2) }
    else if (it === 'ball') { const o = this.ball.clone(); this.g.add(o); this.shots.push({ o, s: T.mod(r.s + 1.6), x: r.x, h: Math.max(0.5, r.h + 0.4), vy: 1.5, v: Math.max(R.top * 1.65, r.u + 9), by: r, life: 7, roll: 0 }); if (me) R.G.sound.whoosh(0.4 * me, r.pos); r.emote('mischievous', 1, 1.2) }
    else if (it === 'jelly') { const o = this.jel.clone(); this.g.add(o); this.blobs.push({ o, s: T.mod(r.s - 1.5), x: r.x, t: 0, by: r, h: Math.max(0.4, r.h + 0.4), vy: 2.4 }); if (me) R.G.sound.squelch(r.pos) }
    else if (it === 'bubble') { r.bubble = 9; if (me) R.G.sound.boing(r.pos) }
    else if (it === 'gran') { const d = R.dist(r), L = R.field.filter(o => o !== r && R.dist(o) > d && !o.d_.done); for (const o of L) if (!(o.burp > 0) && !(o.bubble > 0)) { o.phone = 3.4; if (o === R.me) R.gran(r); else if (rnd() < 0.5) R.say(o, 'gran') } else o.bubble = 0; R.G.sound.beepAt(880, 0.12); R.G.sound.beepAt(1174, 0.16) }
    else { r.burp = 4.0; r.spin = 0; r.phone = 0; r.sticky = 0; if (me > 0.2) R.G.sound.act('burp'); r.emote('delighted', 1, 3.5); R.burped(r) }
  }
  private pop(p: THREE.Vector3, c: string[], n: number, shape: 'star' | 'crumb' | 'puff' = 'star', k = 1) { for (let i = 0; i < n; i++) this.R.fx.add(shape, p, { v: V(rnd(-3, 3), rnd(-1, 4), rnd(-3, 3)).multiplyScalar(k), g: 5, drag: 1, life: rnd(0.35, 0.75), size: rnd(0.07, 0.17), spin: rnd(-6, 6), col: c[i % c.length] }) }
  update(dt: number) {
    const R = this.R, T = R.T, S = this.S; this.t += dt; const near = (s: number, r: Alien, d: number) => Math.abs(T.gap(r.s, s)) < d
    S.parcels.forEach(([s, x], i) => { if (this.boxT[i] > 0) this.boxT[i] -= dt; else for (const r of R.field) if (near(s, r, 1.0) && Math.abs(r.x - x) < 1.05 && r.h < 1.9 && !r.gone) { this.boxT[i] = 4; if (r === R.me || R.heard(r) > 0.15) { this.pop(P1.copy(T.at(s, x, 0.9, V())), ['#e0a85c', '#e8543a', '#fff1d6'], 8, 'star'); } R.got(r); break }
      const k = this.boxT[i] > 0 ? clamp(1 - this.boxT[i] * 2.4, 0, 1) : 1; this.boxes.put(i, k > 0 ? this.place(s, x, 0.95 + Math.sin(this.t * 2.3 + i) * 0.13, this.t * 1.3 + i, k) : NIL) }); this.boxes.done()
    S.biscuits.forEach(([s, x], i) => { if (this.bixT[i] > 0) this.bixT[i] -= dt; else for (const r of R.field) if (near(s, r, 0.8) && Math.abs(r.x - x) < 0.95 && r.h < 1.5 && !r.gone) { this.bixT[i] = 9; if (r.biscuits < 10) r.biscuits++; if (r === R.me) { R.crunch(); this.pop(T.at(s, x, 0.6, V()), ['#e8b06a', '#7a4326'], 3, 'crumb', 0.6) } break }
      this.bix.put(i, this.bixT[i] > 0 ? NIL : this.place(s, x, 0.55 + Math.sin(this.t * 3 + s) * 0.05, this.t * 2.6 + s * 0.3, 1)) }); this.bix.done()
    for (const q of this.shots) {
      q.life -= dt; const ds = q.v * dt; q.s = T.mod(q.s + ds); q.roll += (ds / 0.44) * 0.8; const w = T.half(q.s) - 0.5; let to: Alien | null = null, best = 26; for (const r of R.field) { if (r === q.by || r.gone || r.burp > 0) continue; const d = T.gap(q.s, r.s); if (d > 0.5 && d < best) { best = d; to = r } }
      if (to) q.x += clamp(to.x - q.x, -1, 1) * Math.min(1, 5.2 / Math.max(3, best)) * 6.4 * dt; q.x = clamp(q.x, -w, w); const y = T.hole(q.s) ? -99 : S.floor(q.s, q.x) + 0.42; q.vy -= 20 * dt; q.h += q.vy * dt; if (q.h < y) { q.h = y; q.vy = 0 } if (y < 0 && q.h < 0.8) { q.h = 0.8; q.vy = Math.max(q.vy, 0) }
      q.o.matrixAutoUpdate = true; this.place(q.s, q.x, q.h, 0, 1).decompose(q.o.position, q.o.quaternion, q.o.scale); q.o.rotateX(q.roll); if (rnd() < dt * 26) R.fx.add('puff', q.o.position, { life: 0.4, size: 0.12, grow: 0.3, col: '#fff1d6' })
      for (const r of R.field) if (r !== q.by && !r.gone && near(q.s, r, 1.15) && Math.abs(r.x - q.x) < 0.98 && Math.abs(r.h + 0.4 - q.h) < 1.0) { q.life = 0; const had = r.bubble > 0; if (r.hit(1.1)) R.struck(r, q.by, 'ball'); else if (had) this.burst(r); this.pop(r.pos.clone().addScaledVector(r.F.u, 0.6), ['#d8472f', '#a85a3a', '#ffcf5c'], 12); R.G.sound.squelch(r.pos); break }
      for (const b of this.blobs) if (q.life > 0 && Math.abs(T.gap(q.s, b.s)) < 0.9 && Math.abs(b.x - q.x) < 0.9) { q.life = 0; b.t = 99; this.pop(b.o.position, ['#8fe07a', '#d8472f'], 10); R.G.sound.squelch(b.o.position) }
      if (q.life <= 0) { q.o.removeFromParent() }
    } this.shots = this.shots.filter(q => q.life > 0)
    for (const b of this.blobs) {
      b.t += dt; b.vy -= 16 * dt; b.h = Math.max(0, b.h + b.vy * dt); if (T.hole(b.s)) b.t = 99; const w = Math.sin(this.t * 9 + b.s) * 0.07 + (b.h > 0 ? 0.12 : 0); this.place(b.s, b.x, b.h, 0, 1).decompose(b.o.position, b.o.quaternion, b.o.scale); b.o.scale.set(1 - w * 0.6, 1 + w, 1 - w * 0.6)
      for (const r of R.field) if (b.t < 60 && !(r === b.by && b.t < 1.2) && !r.gone && near(b.s, r, 1.05) && Math.abs(r.x - b.x) < 0.98 && r.h < 0.7) { b.t = 99; const had = r.bubble > 0; if (r.hit(0.95)) R.struck(r, b.by, 'jelly'); else if (had) this.burst(r); this.pop(b.o.position, ['#8fe07a', '#c4f0a0'], 12); R.G.sound.squelch(r.pos) } if (b.t > 60) b.o.removeFromParent()
    } this.blobs = this.blobs.filter(b => b.t <= 60)
    for (const r of R.field) { let o = this.bubbles.get(r); if (r.bubble > 0 && !o) { o = new THREE.Mesh(new THREE.SphereGeometry(1.12, 26, 18), SKIN); o.renderOrder = 5; o.position.y = 0.72; r.g.add(o); this.bubbles.set(r, o) } if (o) { o.visible = r.bubble > 0 && !(r.bubble < 1.5 && Math.sin(this.t * 20) > 0.3); const k = Math.sin(this.t * 5) * 0.03; o.scale.set(1 + k, 1 - k, 1 + k) } }
  }
  private burst(r: Alien) { this.pop(r.pos.clone().addScaledVector(r.F.u, 0.8), ['#bff4f2', '#ff9ec0', '#ffffff'], 10); this.R.G.sound.pop() }
  /** the ways it could go wrong, for anybody steering by them */ ahead(s: number, d: number) { const T = this.R.T, o: { s: number; x: number; r: number }[] = []; for (const b of this.blobs) { const g = T.gap(s, b.s); if (g > 0 && g < d) o.push({ s: g, x: b.x, r: 0.6 }) } return o }
  open(s: number, d: number) { const T = this.R.T, o: { s: number; x: number }[] = []; this.S.parcels.forEach(([q, x], i) => { const g = T.gap(s, q); if (this.boxT[i] <= 0 && g > 1 && g < d) o.push({ s: g, x }) }); return o }
}
const SKIN = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, vertexShader: 'varying vec3 n, v; void main() { vec4 q = modelViewMatrix * vec4(position, 1.0); v = -normalize(q.xyz); n = normalize(normalMatrix * normal); gl_Position = projectionMatrix * q; }', fragmentShader: 'varying vec3 n, v; void main() { float f = 1.0 - max(dot(normalize(n), normalize(v)), 0.0), g = step(length(n.xy - vec2(-0.42, 0.45)), 0.14); vec3 c = mix(vec3(0.55, 0.93, 0.95), vec3(1.0, 0.72, 0.88), step(0.5, fract(n.y * 1.5 + n.x))); gl_FragColor = vec4(mix(c, vec3(1.0), g), max(max(step(0.70, f) * 0.8, g), 0.12)); }' })
void damp
