/** The Ring Road. It goes round a moon, over itself, and across two gaps nobody's ever got round to filling in. */
import * as THREE from 'three'
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'
import { clamp, rnd, smooth } from '../core/math'
import { Course, Plan } from './course'
import type { Karting, Ramp } from './karting'
import type { Kart, Road } from './kart'

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), C3 = (h: string) => new THREE.Color(h)
/** where it is, seen from the lane: up, and a fair way off */
const AT = V(10, 235, -250), HALF = 2.9, MOON = V(8, -4, -4)
const PTS = [[40, 0, 45], [40, 0, 20], [39, 0, -5], [34, 1, -28], [18, 3, -44], [-4, 5, -48], [-22, 6, -40], [-30, 6, -24], [-32, 6.2, -8], [-34, 5, 8], [-40, 3, 23], [-51, 0, 32], [-62, -4, 25], [-63, -8, 7], [-52, -11, -5], [-36, -12.5, -3], [-20, -12.5, 6], [-6, -11.5, 14], [8, -10, 16], [23, -8.2, 10], [27, -5.8, -7], [15, -3.4, -22], [-4, -1.2, -20], [-12, 0.6, -4], [-7, 2, 13], [2, 3, 28], [9, 3.2, 43], [20, 2, 56], [34, 0.5, 57]]
export const RING: Plan = { id: 'ring', name: 'The Ring Road', sub: 'Mind the gaps', laps: 2, width: HALF - 0.55, pts: PTS.map(p => [p[0] + AT.x, p[1] + AT.y, p[2] + AT.z]),
  things: [{ what: 'pad', s: 0.045, x: 0 }, { what: 'fizz', s: 0.09, x: -1.2 }, { what: 'fizz', s: 0.17, x: 1.2 }, { what: 'pad', s: 0.262, x: 0 }, { what: 'fizz', s: 0.37, x: 0 }, { what: 'pad', s: 0.45, x: 1 }, { what: 'fizz', s: 0.52, x: -1 }, { what: 'pad', s: 0.60, x: -1 }, { what: 'fizz', s: 0.68, x: 1 }, { what: 'fizz', s: 0.76, x: -1 }, { what: 'pad', s: 0.835, x: 0 }, { what: 'fizz', s: 0.94, x: 0 }] }
/** roughly where the holes are, and how long */
const GAPS: [number, number, number, number][] = [[-31.8, 6, -12, 5], [0.5, 3, 25, 5]]

/** in three flat tones, lit from the upper left, the way everything else here is */
const LIT = V(-0.5, 0.75, 0.45).normalize()
function tone(g: THREE.BufferGeometry, c: string, k = 1) { const n = g.getAttribute('normal'), a = new Float32Array(n.count * 3), q = C3(c); for (let i = 0; i < n.count; i++) { const d = n.getX(i) * LIT.x + n.getY(i) * LIT.y + n.getZ(i) * LIT.z, v = (d > 0.35 ? 1 : d > -0.15 ? 0.72 : 0.46) * k; a[i * 3] = q.r * v; a[i * 3 + 1] = q.g * v; a[i * 3 + 2] = q.b * v } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g }
const PAINT = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }), INK = new THREE.MeshBasicMaterial({ color: '#0f0b18', side: THREE.BackSide })
/** a thing, with a line round it */
function drawn(g: THREE.BufferGeometry, c: string, w = 0.06) { const o = new THREE.Group(), h = g.clone(), p = h.getAttribute('position'), n = h.getAttribute('normal'); for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) + n.getX(i) * w, p.getY(i) + n.getY(i) * w, p.getZ(i) + n.getZ(i) * w); o.add(new THREE.Mesh(tone(g, c), PAINT), new THREE.Mesh(h, INK)); return o }

export class Ringroad implements Road {
  g = new THREE.Group(); C: Course; ramps: Ramp[] = []; pull = 11.5; private bank: number[]; private bobs: { o: THREE.Object3D; y: number; t: number; r: number }[] = []; private hoops: THREE.Object3D[] = []; private blobs = new Map<Kart, THREE.Mesh>(); private t = 0; private moon!: THREE.Group
  constructor(private K: Karting) {
    const C = (this.C = new Course(RING)), n = C.pts.length; for (const [x, y, z, l] of GAPS) { const s = C.find(V(x, y, z).add(AT), null).s; C.gaps.push([s, s + l]); for (let i = 0; i < n; i++) { const q = i * (C.len / n), d = s - q; if (d >= 0 && d < 8) C.pts[i].y += 1.5 * Math.pow(1 - d / 8, 1.35); const e = q - s; if (e > 0 && e < l) C.pts[i].y += 1.5 * (1 - e / l) } }
    this.bank = C.pts.map((_, i) => clamp(C.bend[i] * 2.4, -0.20, 0.20)); for (let k = 0; k < 6; k++) this.bank = this.bank.map((b, i) => (b * 2 + this.bank[(i + n - 1) % n] + this.bank[(i + 1) % n]) / 4); this.build()
  }
  private get step() { return this.C.len / this.C.pts.length }
  /** the nearest bit of road: how far round, how far across, and how high it is there */
  private near(p: THREE.Vector3) { const f = this.C.find(p, null, 1.4), i = Math.floor(f.s / this.step) % this.C.pts.length, j = (i + 1) % this.C.pts.length, k = f.s / this.step - Math.floor(f.s / this.step); return { ...f, y: this.C.pts[i].y * (1 - k) + this.C.pts[j].y * k - (this.bank[i] * (1 - k) + this.bank[j] * k) * f.x } }
  floor(p: THREE.Vector3, step: number) {
    const f = this.near(p); let y = f.y; if (this.C.hole(f.s) || y > p.y + step + 0.3) y = p.y - 60
    for (const r of this.ramps) { const dx = p.x - r.p.x, dz = p.z - r.p.z, s = Math.sin(r.yaw), c = Math.cos(r.yaw), a = dx * s + dz * c, b = dx * c - dz * s; if (Math.abs(b) > r.w || Math.abs(a) > r.l) continue; y = Math.max(y, r.p.y + ((a + r.l) / (2 * r.l)) * r.h) } return y
  }
  /** there's a rail. It's saved a lot of people a long walk */
  clear(p: THREE.Vector3, r: number) { const f = this.near(p), w = HALF - r * 0.8; if (Math.abs(f.x) <= w || Math.abs(f.y - p.y) > 2.5) return false; const y = this.C.yaw(f.s), d = f.x - clamp(f.x, -w, w); p.x += Math.cos(y) * d; p.z -= Math.sin(y) * d; return true }
  drag() { return 1 }

  private build() {
    const C = this.C, n = C.pts.length, P: number[] = [], K: number[] = [], add = (a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, d: THREE.Vector3, h: string, k = 1) => { const q = C3(h).multiplyScalar(k); for (const v of [a, b, c, b, d, c]) { P.push(v.x, v.y, v.z); K.push(q.r, q.g, q.b) } }
    const at = (i: number, x: number, up = 0) => { const j = ((i % n) + n) % n, p = C.pts[j], a = C.pts[(j + n - 1) % n], b = C.pts[(j + 1) % n], y = Math.atan2(b.x - a.x, b.z - a.z); return V(p.x - Math.cos(y) * x, p.y - this.bank[j] * x + up, p.z + Math.sin(y) * x) }
    for (let i = 0; i < n; i++) {
      const s = i * this.step, hole = C.hole(s), dark = Math.floor(i / 8) % 2; if (hole) continue; const strip = (x0: number, x1: number, up0: number, up1: number, c: string, k = 1) => add(at(i, x0, up0), at(i, x1, up1), at(i + 1, x0, up0), at(i + 1, x1, up1), c, k), W = HALF
      strip(-W, W, 0, 0, dark ? '#5d5480' : '#675d8c'); if (i % 8 === 0) { const a = at(i, -W, 0.012), b = at(i, W, 0.012), c = at(i, -W, 0.012).lerp(at(i + 1, -W, 0.012), 0.12), d = at(i, W, 0.012).lerp(at(i + 1, W, 0.012), 0.12); add(a, b, c, d, '#2a2440') } if (i % 8 < 4) strip(-0.10, 0.10, 0.018, 0.018, '#fff1d6')
      const near = C.gaps.some(g => s > g[0] - 7 && s <= g[0]); if (near && i % 4 < 2) strip(-W + 0.4, W - 0.4, 0.020, 0.020, '#ffb01f')
      for (const m of [-1, 1]) { const c = Math.floor(i / 4) % 2 ? '#e8543a' : '#fff1d6'; strip(m * (W - 0.32), m * W, 0.02, 0.10, c); strip(m * W, m * (W + 0.30), 0.10, 0.42, c, 0.95); strip(m * (W + 0.30), m * (W + 0.42), 0.42, 0.42, '#0f0b18'); strip(m * (W + 0.42), m * (W + 0.30), 0.42, -0.5, '#2d6a6e'); strip(m * (W + 0.30), m * 1.2, -0.5, -0.95, '#1c4a52'); strip(m * (W - 0.36), m * (W - 0.32), 0.021, 0.021, '#0f0b18') } strip(-1.2, 1.2, -0.95, -0.95, i % 16 < 8 ? '#7ff0dc' : '#1c4a52')
    }
    // the ends of it, where it stops
    for (const [a, b] of C.gaps) for (const s of [a, b]) { const i = Math.round(s / this.step), c = [at(i, -HALF - 0.42, 0.42), at(i, HALF + 0.42, 0.42), at(i, -HALF - 0.3, -0.5), at(i, HALF + 0.3, -0.5)]; add(c[0], c[1], c[2], c[3], '#e8543a') }
    const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); G.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); this.g.add(new THREE.Mesh(G, PAINT))
    // lamps down both sides
    const post: THREE.BufferGeometry[] = [], ink: THREE.BufferGeometry[] = [], bulb: THREE.BufferGeometry[] = [], glow: THREE.Vector3[] = []; for (let s = 6; s < C.len; s += 13) { if (C.hole(s)) continue; const i = Math.round(s / this.step), m = Math.round(s / 13) % 2 ? 1 : -1, b = at(i, m * (HALF + 0.36), 0.4); for (const [L, w] of [[post, 0], [ink, 0.045]] as const) { const q = new THREE.CylinderGeometry(0.055 + w, 0.085 + w, 1.5, 7); q.translate(b.x, b.y + 0.75, b.z); L.push(q); const h = new THREE.SphereGeometry(0.26 + w, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55); h.scale(1, 0.8, 1); h.translate(b.x, b.y + 1.5, b.z); L.push(h) } const l = new THREE.SphereGeometry(0.17, 10, 8); l.translate(b.x, b.y + 1.46, b.z); bulb.push(l); glow.push(b.clone().setY(b.y + 1.44)) }
    this.g.add(new THREE.Mesh(tone(mergeGeometries(post), '#3f8f88'), PAINT), new THREE.Mesh(mergeGeometries(ink), INK), new THREE.Mesh(mergeGeometries(bulb), new THREE.MeshBasicMaterial({ color: '#ffe9a8' })))
    { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d')!, r = x.createRadialGradient(32, 32, 2, 32, 32, 32); r.addColorStop(0, 'rgba(255,220,130,.85)'); r.addColorStop(1, 'rgba(255,190,90,0)'); x.fillStyle = r; x.fillRect(0, 0, 64, 64); this.g.add(Object.assign(new THREE.Points(new THREE.BufferGeometry().setFromPoints(glow), new THREE.PointsMaterial({ map: new THREE.CanvasTexture(c), size: 2.6, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })), { renderOrder: 4 })) }
    // hoops, over the straight bits
    const hoop = (s: number, c: string) => { const o = drawn(new THREE.TorusGeometry(4.3, 0.26, 10, 44), c, 0.07); o.position.copy(C.at(s)).add(V(0, 0.9, 0)); o.rotation.y = C.yaw(s); this.g.add(o); this.hoops.push(o) }; [[0.10, '#ff8a5a'], [0.115, '#ffd24a'], [0.13, '#7ff0dc'], [0.405, '#c9a4ff'], [0.42, '#ff9ec0'], [0.435, '#ff8a5a'], [0.90, '#7ff0dc'], [0.915, '#ffd24a']].forEach(([s, c]) => hoop((s as number) * C.len, c as string))
    // a small moon, with somebody's washing on it
    { const raw = new THREE.IcosahedronGeometry(8.2, 24); raw.deleteAttribute('uv'); raw.deleteAttribute('normal'); const m = mergeVertices(raw, 1e-3), p = m.getAttribute('position'), v = V(), pits = Array.from({ length: 13 }, () => ({ d: V(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).normalize(), r: rnd(0.16, 0.42) })); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).normalize(); let h = 0; for (const q of pits) { const a = v.angleTo(q.d) / q.r; if (a < 1.25) h += a < 1 ? -0.55 * (1 - a * a) : 0.18 * (1 - Math.abs(a - 1.12) / 0.13) } p.setXYZ(i, v.x * (8.2 + h), v.y * (8.2 + h), v.z * (8.2 + h)) } m.computeVertexNormals(); const o = (this.moon = drawn(m, '#f2cf7a', 0.10)); o.position.copy(AT).add(MOON); this.g.add(o) }
    // rocks, further off
    for (let i = 0; i < 26; i++) { const r = rnd(0.7, 3.2), raw = new THREE.IcosahedronGeometry(r, 5), q = (raw.deleteAttribute('uv'), raw.deleteAttribute('normal'), mergeVertices(raw, 1e-3)), p = q.getAttribute('position'), sq = V(rnd(0.7, 1.2), rnd(0.6, 1), rnd(0.7, 1.2)); for (let k = 0; k < p.count; k++) { const x = p.getX(k), y = p.getY(k), z = p.getZ(k), w = 1 + Math.sin(x * 2.1 / r + i) * 0.10 + Math.cos(z * 2.7 / r + i * 2) * 0.09; p.setXYZ(k, x * sq.x * w, y * sq.y * w, z * sq.z * w) } q.computeVertexNormals(); const a = rnd(Math.PI * 2), d = rnd(74, 130), o = drawn(q, ['#8d7fb0', '#c98a6a', '#6fa8a8', '#d9a24d'][i % 4], 0.05 + r * 0.02); o.position.set(AT.x + Math.sin(a) * d, AT.y + rnd(-22, 24), AT.z + Math.cos(a) * d); this.g.add(o); this.bobs.push({ o, y: o.position.y, t: rnd(9), r: rnd(-0.25, 0.25) }) }
    // people who've parked to watch
    const ships = this.K.game.space.fleet(); for (let i = 0; i < 12; i++) { const s = (0.02 + i / 12) * C.len, m = i % 2 ? 1 : -1, o = ships[i % ships.length].clone(); o.visible = true; o.scale.setScalar(rnd(0.36, 0.5)); o.position.copy(C.at(s, m * rnd(10, 14))).add(V(0, rnd(1.5, 4.5), 0)); if (this.C.find(o.position, null, 1).d < 8) o.position.y += 7; o.rotation.set(0, C.yaw(s) + (m > 0 ? Math.PI / 2 : -Math.PI / 2), 0); this.g.add(o); this.bobs.push({ o, y: o.position.y, t: rnd(9), r: 0 }) }
  }
  /** everything out there, minding its own business */
  update(dt: number, karts: Kart[]) {
    this.t += dt; this.moon.rotation.y += dt * 0.05; for (const b of this.bobs) { b.o.position.y = b.y + Math.sin(this.t * 0.8 + b.t) * 0.4; if (b.r) b.o.rotation.y += b.r * dt } this.hoops.forEach((h, i) => h.scale.setScalar(1 + Math.max(0, Math.sin(this.t * 3 - i * 0.8)) * 0.035))
    for (const k of karts) { let b = this.blobs.get(k); if (!b) { b = new THREE.Mesh(new THREE.CircleGeometry(0.72, 24), new THREE.MeshBasicMaterial({ color: '#1b1430', transparent: true, opacity: 0.45, depthWrite: false })); b.rotation.order = 'YXZ'; b.renderOrder = 2; this.g.add(b); this.blobs.set(k, b) } const f = this.near(k.pos), hole = this.C.hole(f.s), h = k.pos.y - f.y; b.visible = k.g.visible && !hole && h > -0.5; b.position.set(k.pos.x, f.y + 0.03, k.pos.z); b.rotation.set(-Math.PI / 2 , k.yaw, 0); b.scale.set(1, 1.3, 1).multiplyScalar(smooth(4, 0, h) * 0.6 + 0.4) }
  }
}
