/**
 * A sitcom only ever has three walls. Indoors, whatever stands between the audience and the room is left out: the wall, the cupboards along it, and upstairs too if you're
 * looking down. The cut is drawn in ink, like a section through a doll's house. Nothing's moved or hidden: every speck of the picture works out which side of the cut it's on.
 */
import * as THREE from 'three'
import { clamp, damp } from '../core/math'
import type { Collide, Solid } from '../world/collide'
import { CUTS, CUT_F, OUTS, U } from './shared'

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z)
const all = new Set<THREE.Material>(), NEEDS = ['uCut', 'uCutK', 'uCutY', 'uCutX', 'uCutZ', 'uCutB', 'uCutD', 'uCutN', 'uCutH', 'uCutO', 'uCutR', 'uCutW', 'uCutI'] as const; let cutting = false
const soft = new WeakSet<THREE.Material>()
/* the real main() is still in there. It only gets asked about dots that are left */
const wired = (f: string, line: boolean, smooth: boolean) => `#ifdef CUT\n${CUT_F}\n#define main cutMain\n#endif\n${f}\n#ifdef CUT\n#undef main\nvoid main() { float ink = cutaway(); if (ink < 0.0) discard; else { cutMain(); ${line ? 'gl_FragColor.rgb = mix(gl_FragColor.rgb, uCutI.x < 0.01 ? gl_FragColor.rgb * vec3(0.80, 0.72, 0.80) : vec3(0.055, 0.045, 0.080), ink);' : ''} ${smooth ? 'gl_FragColor.a = cutA;' : ''} } }\n#endif\n`
/** scenery that can be cut through. It costs a phone something to be able to, so only while it's wanted. line: draw the edge of the cut */
export function cuttable<T extends THREE.ShaderMaterial>(m: T, line = true): T {
  for (const k of NEEDS) m.uniforms[k] = U[k]; if (!m.transparent) soft.add(m); m.fragmentShader = wired(m.fragmentShader, line, soft.has(m)); return enrol(m)
}
function enrol<T extends THREE.Material>(m: T): T { if (cutting) { m.defines = { ...m.defines, CUT: 1 }; m.alphaToCoverage = soft.has(m) } all.add(m); m.addEventListener('dispose', () => all.delete(m)); return m }
/** a version of something that can already be cut, with a change to it: it still has to be told */
export function recut(was: THREE.ShaderMaterial, m: THREE.ShaderMaterial) { if (soft.has(was)) soft.add(m); return enrol(m) }
/** the same for something printed and stuck to a wall */
export function cuttablePrint<T extends THREE.Material>(m: T): T { m.onBeforeCompile = sh => { for (const k of NEEDS) sh.uniforms[k] = U[k]; sh.fragmentShader = wired(sh.fragmentShader, false, false) }; return enrol(m) }
/** but not this. It may hang from the ceiling, but it's one of the cast */
export function keep(root: THREE.Object3D) { root.traverse(o => { const q = o as THREE.Mesh, m = q.material as THREE.ShaderMaterial | undefined; if (!m || !all.has(m)) return; let k = kept.get(m); if (!k) { const { CUT: _, ...defines } = m.defines ?? {}; kept.set(m, (k = new THREE.ShaderMaterial({ name: m.name, side: m.side, transparent: m.transparent, depthWrite: m.depthWrite, vertexShader: m.vertexShader, fragmentShader: m.fragmentShader, uniforms: { ...m.uniforms }, defines }))) } q.material = k }) }
const kept = new Map<THREE.Material, THREE.ShaderMaterial>()
/** get every material ready to be cut, or back to not having to think about it */
export function setCut(on: boolean) { if (on === cutting) return; cutting = on; for (const m of all) { m.defines ??= {}; if (on) m.defines.CUT = 1; else delete m.defines.CUT; m.alphaToCoverage = on && soft.has(m); m.needsUpdate = true } }

interface Side { n: THREE.Vector3; /** where the room stops, along that */ s: number; /** and where the outside starts */ o: number; /** how far whatever hangs on it sticks out: skirting and picture frames, or a row of coats */ deep: number }
interface Room { p: number[][]; y0: number; y1: number; sides: Side[]; /** the whole house it's in: x, z, x, z */ box: number[]; /** where the ceiling is */ lid: number }
/** something tall, and how far it's been wheeled out of shot */
interface Out { s: Solid; k: number; on: boolean; /** how much it matters: there's only room for a few */ rank: number; /** which way it's turned, how big it is that way, and the wall it's got its back to */ c: number; q: number; w: number; d: number; wall: THREE.Vector3 }
interface Cut { key: string; n: THREE.Vector3; d: number; to: number; k: number; on: boolean; deep: number }
/** the one person who's never cut, whatever he's standing next to */
export function whole(root: THREE.Object3D) { root.traverse(o => { const q = o as THREE.Mesh, m = q.material as THREE.ShaderMaterial | undefined; if (!m?.uniforms?.uCutP) return; if ((m.uniforms as unknown) === U) q.material = new THREE.ShaderMaterial({ side: m.side, vertexShader: m.vertexShader, fragmentShader: m.fragmentShader, uniforms: { ...U, uCutP: { value: 0 } } }); else m.uniforms.uCutP = { value: 0 } }) }
/** how far something gets, from one place towards another: 1 is all the way */
type Way = (a: THREE.Vector3, b: THREE.Vector3) => number

export class Cutaway {
  private rooms: Room[]; private at: Room | null = null; private cuts: Cut[] = []; private outs: Out[] = []; private tall: Solid[]; private T = 0; private need = 0; private clear = 9; private hit: THREE.Vector3 | null = null; private floor = 0; private off = 9; private box = [0, 0, 0, 0]; private was = V()
  /** the camera can stand where it likes */ on = false
  /** one whole side off the house, to see everybody at once: which way it faced, how far along that to cut, and somewhere inside. low: how much less of downstairs to take off, and how far up downstairs goes */ side: { n: THREE.Vector3; d: number; in: THREE.Vector3; low: { y: number; d: number } } | null = null
  constructor(rooms: { p: number[][]; y0: number; y1: number }[] | undefined, private col: Collide, scenery: Iterable<[string, THREE.Object3D]>) {
    this.rooms = (rooms ?? []).map(r => { const X = r.p.map(q => q[0]), Z = r.p.map(q => q[1]); return { ...r, sides: this.measure(r), box: [Math.min(...X), Math.min(...Z), Math.max(...X), Math.max(...Z)], lid: r.y1 } })
    for (let more = true; more;) { more = false; for (const a of this.rooms) for (const b of this.rooms) { const A = a.box, B = b.box; if (A === B || A[0] > B[2] + 0.3 || B[0] > A[2] + 0.3 || A[1] > B[3] + 0.3 || B[1] > A[3] + 0.3) continue; const u = [Math.min(A[0], B[0]), Math.min(A[1], B[1]), Math.max(A[2], B[2]), Math.max(A[3], B[3])]; for (const r of this.rooms) if (r.box === A || r.box === B) r.box = u; more = true } }
    this.tall = this.col.solids.filter(q => q.t !== 'wall' && q.t !== 'floor' && q.t !== 'roof' && q.t !== 'who' && !q.t?.startsWith('gate') && (q.p ? q.y1 - q.y0 > 1.3 && q.p.length === 4 : q.y1 - q.y0 > 1.3 ? q.r > 0.2 : !q.t && q.r > 0.24 && q.y1 - q.y0 > 0.4) && this.rooms.some(r => q.x > r.box[0] && q.x < r.box[2] && q.z > r.box[1] && q.z < r.box[3]))
    // one storey stops where the next one's floor starts
    const S = this.col.solids.filter(q => q.t === 'floor' || q.t === 'roof'), over = (r: Room, q: { x: number; z: number; r: number }) => q.x + q.r > r.box[0] && q.x - q.r < r.box[2] && q.z + q.r > r.box[1] && q.z - q.r < r.box[3]
    for (const r of this.rooms) { const up = S.filter(q => q.y0 > r.y0 + 2 && q.y0 < r.y1 + 0.6 && over(r, q)); if (up.length) r.lid = Math.min(...up.map(q => q.y0)); r.lid -= 0.08 }
    for (const r of this.rooms) { const next = this.rooms.filter(q => q.box === r.box && q.y0 > r.y0 + 1.5), fl = S.filter(q => q.t === 'floor' && over(r, q) && q.y1 > r.y0 + 2 && q.y1 < r.y1 + 0.6); if (next.length && fl.length) { r.y1 = Math.max(...fl.map(q => q.y1)); for (const q of next) q.y0 = r.y1 } }
    this.hung(scenery)
  }
  /** a whole piece of set, that comes and goes in one: the stairs, with the rail and whatever's been put under them. x0, z0, x1, z1: where it stands */
  piece(x0: number, z0: number, x1: number, z1: number, y0: number, y1: number) { this.tall.push({ t: 'set', p: [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], y0, y1, x: (x0 + x1) / 2, z: (z0 + z1) / 2, r: Math.hypot(x1 - x0, z1 - z0) / 2 }) }
  /** the walls as they're felt from inside: the room on the plan includes how thick they are */
  private measure(r: { p: number[][]; y0: number; y1: number }): Side[] {
    const P = r.p, cx = P.reduce((s, q) => s + q[0], 0) / P.length, cz = P.reduce((s, q) => s + q[1], 0) / P.length, y = r.y0 + 1.6
    return P.map((a, i) => {
      const b = P[(i + 1) % P.length], ex = b[0] - a[0], ez = b[1] - a[1], l = Math.hypot(ex, ez), n = V(ez / l, 0, -ex / l); if (n.x * (a[0] - cx) + n.z * (a[1] - cz) < 0) n.negate(); const s0 = n.x * a[0] + n.z * a[1], tx = ex / l, tz = ez / l, t0 = tx * a[0] + tz * a[1], w = new Map<number, number>()
      for (const q of this.col.solids) { if (q.t !== 'wall' || !q.p || q.y0 > y || q.y1 < y || Math.hypot(q.x - cx, q.z - cz) > 14) continue
        for (let j = 0; j < q.p.length; j++) { const c = q.p[j], d = q.p[(j + 1) % q.p.length], fx = d[0] - c[0], fz = d[1] - c[1], m = Math.hypot(fx, fz); if (m < 0.05 || (fz / m) * n.x - (fx / m) * n.z > -0.97) continue; const s = n.x * (c[0] + d[0]) / 2 + n.z * (c[1] + d[1]) / 2; if (s < s0 - 0.9 || s > s0 + 0.12) continue
          const u = tx * c[0] + tz * c[1] - t0, v = tx * d[0] + tz * d[1] - t0, len = Math.min(l, Math.max(u, v)) - Math.max(0, Math.min(u, v)); if (len > 0.05) { const k = Math.round(s * 20); w.set(k, (w.get(k) ?? 0) + len) } } }
      let best = 0, s = s0 - 0.36; for (const [k, v] of w) if (v > best) { best = v; s = k / 20 } return { n, s, o: s0, deep: 0.13 } })
  }
  /** what's on the walls. Coats and cupboards aren't in the plan, because nobody can walk into them */
  private hung(scenery: Iterable<[string, THREE.Object3D]>) {
    if (!this.rooms.length) return; const floor = new Map(this.rooms.map(r => [r, Math.max(r.y0, this.col.ground((r.box[0] + r.box[2]) / 2, (r.box[1] + r.box[3]) / 2))])), p = V(), b = new THREE.Box3(), size = new Map<Side, number[]>(), near = this.col.solids.filter(q => q.t !== 'wall' && q.y1 - q.y0 > 1.3)
    for (const [k, o] of scenery) {
      const m = o as THREE.Mesh; if (!m.isMesh || !/^(town|room)/.test(k)) continue; const g = m.geometry; if (!g.boundingBox) g.computeBoundingBox(); m.updateWorldMatrix(true, false); b.copy(g.boundingBox!).applyMatrix4(m.matrixWorld); const R = this.rooms.filter(r => b.max.x > r.box[0] && b.min.x < r.box[2] && b.max.z > r.box[1] && b.min.z < r.box[3] && b.max.y > floor.get(r)! + 1.2 && b.min.y < floor.get(r)! + 2.3); if (!R.length) continue
      const P = g.getAttribute('position'); for (let i = 0; i < P.count; i++) { p.fromBufferAttribute(P, i).applyMatrix4(m.matrixWorld)
        for (const r of R) { const y = p.y - floor.get(r)!; if (y < 1.2 || y > 2.3 || p.x < r.box[0] || p.x > r.box[2] || p.z < r.box[1] || p.z > r.box[3]) continue; let gap = 1e9, w: Side | null = null; for (const s of r.sides) { const d = s.s - s.n.x * p.x - s.n.z * p.z; if (d < gap) { gap = d; w = s } } if (!w || gap < 0.13 || gap > 0.72 || near.some(q => q.y0 < p.y && q.y1 > p.y - 0.3 && Math.hypot(q.x - p.x, q.z - p.z) < q.r + 0.1)) continue; let L = size.get(w); if (!L) size.set(w, (L = [])); L.push(gap) } }
    }
    for (const [s, L] of size) if (L.length > 8) { L.sort((a, b) => a - b); s.deep = L[Math.floor(L.length * 0.97)] + 0.06 }
  }
  private holds(r: Room, p: THREE.Vector3) { if (p.y < r.y0 || p.y > r.y1) return -1; let d = 1e9; for (const s of r.sides) d = Math.min(d, s.o - s.n.x * p.x - s.n.z * p.z); return d }
  private room(p: THREE.Vector3, was: Room | null = null) { let b: Room | null = null, w = 0; for (const r of this.rooms) { const d = this.holds(r, p) + (r === was ? 0.25 : 0); if (d > w && this.holds(r, p) > 0) { w = d; b = r } } return b }
  /** him: where he's standing. eye: where the camera is. way: how clear it is between two places. walls: may they go? If not it's only the furniture that gets out of the way */
  update(dt: number, him: THREE.Vector3, eye: THREE.Vector3, want: boolean, way: Way, walls = true) {
    for (const c of this.cuts) c.on = false
    if (this.side) { const s = this.side, r = this.room(s.in); setCut(true); this.on = true; this.off = 0; this.at = null; this.floor = this.col.floor(s.in, 0.3); /* the washing's out of the way as well */ if (r) { const b = r.box, n = s.n, g = 5; this.box = [b[0] + Math.min(0, n.x * g), b[1] + Math.min(0, n.z * g), b[2] + Math.max(0, n.x * g), b[3] + Math.max(0, n.z * g)] } this.outs = []; const c = this.put(s.n, s.d, 'side'); this.fade(dt); c.d = s.d; return }
    /* on the stairs, he belongs to whichever floor his knees are on */ const y = him.y + (this.at && this.at.y0 > him.y ? 0.86 : 0.72), mine = this.room(V(him.x, y, him.z), this.at), its = this.room(V(eye.x, y, eye.z)); this.at = mine
    this.on = this.rooms.length > 0 && (!!mine || (this.on && !!its)); this.off = this.on ? 0 : this.off + dt; if (this.on) setCut(true); else if (this.off > 1.5) setCut(false)
    const under = this.col.floor(V(him.x, him.y + 0.1, him.z), 0.3), here = mine ?? its; this.floor = this.off > 0.5 ? under : damp(this.floor, under, 12, dt); if (here) this.box = here.box; if (!this.on || !want) for (const o of this.outs) o.on = false
    if (this.on && want) {
      const look = (this.T -= dt) < 0; if (look) { this.T = 0.07; this.look(him, eye, way); if (mine?.sides.some(s => s.deep > 0.2 && s.n.x * eye.x + s.n.z * eye.z > s.s - s.deep)) this.need = 1 } const v = Math.hypot(him.x - this.was.x, him.z - this.was.z) / Math.max(dt, 1e-3); this.was.copy(him); /* don't go putting walls back while everybody's standing still */ if (!walls) { this.need = 0; this.clear = 9 } this.clear = this.need ? 0 : this.clear + (v > 0.4 || this.clear < 0.1 ? dt : 0)
      if (this.clear < 1.4) {
        const dir = V(eye.x - him.x, 0, eye.z - him.z).normalize(), L: Cut[] = []
        if (mine) for (const s of mine.sides) { const e = s.n.x * eye.x + s.n.z * eye.z, d = s.s - s.deep; if (e > d + 0.04) L.push(this.put(s.n, d, undefined, s.deep - 0.13)) }
        // he's gone out, and the camera hasn't yet: then it's the house that's in the way
        else if (its) for (const s of its.sides) if (s.n.x * him.x + s.n.z * him.z > s.s) { const n = s.n.clone().negate(); L.push(this.put(n, -s.o - 0.12)) }
        // and whatever's standing against that wall, on this side of it
        if (this.hit) { let b: Cut | null = null, w = 0.55; for (const c of L) { const k = c.n.dot(dir); if (k > w) { w = k; b = c } } const n = b ? b.n : dir, d = n.x * this.hit.x + n.z * this.hit.z - 0.03; /* well clear of it: steps have a rail, and a rail cut down the middle is two black balls and a stick */ if (b) b.to = Math.min(b.to, Math.min(d, Math.max(d - 0.18, n.x * him.x + n.z * him.z + 0.45))); else this.put(n.clone(), d, 'near') }
      }
      const r = mine ?? its; if (walls && r && eye.y > r.lid - 0.1) this.put(V(0, 1, 0), r.lid, 'top'); if (look) this.furniture(him, eye, walls)
    }
    this.fade(dt)
  }
  private fade(dt: number) {
    for (const o of this.outs) o.k = clamp(o.k + (o.on ? dt : -dt) / 0.16, 0, 1); this.outs = this.outs.filter(o => o.k > 0 || o.on)
    for (const c of this.cuts) { c.k = clamp(c.k + (c.on ? dt : -dt) / 0.16, 0, 1); c.d = c.k < 0.05 ? c.to : damp(c.d, c.to, c.to < c.d ? 14 : 5, dt) } this.cuts = this.cuts.filter(c => c.k > 0 || c.on)
  }
  /** does the way from a to b go through this? */
  private through(s: Solid, a: THREE.Vector3, b: THREE.Vector3, r = 0.06) {
    let t0 = 0, t1 = 1; const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, clip = (n: number, d: number) => { if (Math.abs(d) < 1e-8) { if (n > 0) t1 = -1; return } const t = -n / d; if (d < 0) t0 = Math.max(t0, t); else t1 = Math.min(t1, t) }; clip(a.y - s.y1 - r, dy); clip(s.y0 - a.y, -dy)
    if (s.p) for (let i = 0; i < s.p.length; i++) { const p = s.p[i], q = s.p[(i + 1) % s.p.length], ex = q[0] - p[0], ez = q[1] - p[1], l = Math.hypot(ex, ez), nx = ez / l, nz = -ex / l; clip((a.x - p[0]) * nx + (a.z - p[1]) * nz - r, dx * nx + dz * nz) }
    else { const ox = a.x - s.x, oz = a.z - s.z, A = dx * dx + dz * dz, B = ox * dx + oz * dz, D = B * B - A * (ox * ox + oz * oz - (s.r + r) ** 2); if (D < 0 || A < 1e-9) return false; t0 = Math.max(t0, (-B - Math.sqrt(D)) / A); t1 = Math.min(t1, (-B + Math.sqrt(D)) / A) }
    return t0 < t1
  }
  /** how far something reaches, along a direction */
  private reach(s: Solid, n: THREE.Vector3) { if (!s.p) { const m = n.x * s.x + n.z * s.z; return [m - s.r, m + s.r] } const v = s.p.map(q => n.x * q[0] + n.z * q[1]); return [Math.min(...v), Math.max(...v)] }
  /** out of shot with it: all of it, or it'd be standing there cut in half */
  private wheel(s: Solid, rank: number) {
    let o = this.outs.find(o => o.s === s); if (!o) {
      let c = 1, q = 0, w = s.r, d = -1; if (s.p) { const ex = s.p[1][0] - s.p[0][0], ez = s.p[1][1] - s.p[0][1], l = Math.hypot(ex, ez), fx = s.p[2][0] - s.p[1][0], fz = s.p[2][1] - s.p[1][1]; c = ex / l; q = ez / l; w = l / 2; d = Math.hypot(fx, fz) / 2 }
      const wall = V(0, 1e3, 0); let gap = 0.2; for (const r of this.rooms) if (s.y0 > r.y0 - 0.3 && s.y0 < r.y1 - 1 && this.holds(r, V(s.x, r.y0 + 1, s.z)) > 0) for (const e of r.sides) { const g = e.s - this.reach(s, e.n)[1]; if (g < gap) { gap = g; wall.set(e.n.x, e.n.z, e.s - 0.012) } } if (wall.y === 1e3) wall.set(0, 0, 1e3)
      this.outs.push((o = { s, k: 0, on: true, rank, c, q, w: w + 0.08, d: d < 0 ? -1 : d + 0.08, wall })) } o.on = true; o.rank = rank
  }
  private put(n: THREE.Vector3, d: number, key = `${Math.round(n.x * 20)},${Math.round(n.z * 20)}`, deep = 0) { let c = this.cuts.find(c => c.key === key); if (!c) this.cuts.push((c = { key, n, d, to: d, k: 0, on: true, deep })); c.deep = deep; c.n.copy(n); c.to = d; c.on = true; return c }
  /** can he be seen? The top half of him, anyway */
  private look(him: THREE.Vector3, eye: THREE.Vector3, way: Way) {
    let n = 0, first = 1e9; this.hit = null
    for (const o of this.outs) if (o.on) o.s.off = true
    for (const { a, w } of this.from(him, eye)) {
      const l = a.distanceTo(eye), f = way(a, eye); if (f > 0.96) continue; n += w; const h = a.clone().lerp(eye, f), m = this.at, inn = !m || m.sides.every(s => s.n.x * h.x + s.n.z * h.z < s.s - 0.24); if (inn && l * f < first) { first = l * f; this.hit = m ? h : null }
    }
    for (const o of this.outs) if (o.on) o.s.off = false; this.need = n > 1 ? 1 : 0
  }
  /** head, both ends of it, and chest */
  private from(him: THREE.Vector3, eye: THREE.Vector3) { const r = V(eye.z - him.z, 0, him.x - eye.x).normalize(); return [[0, 1.16, 2], [-0.36, 1.14, 1], [0.36, 1.14, 1], [0, 0.78, 1]].map(([x, y, w]) => ({ a: V(him.x + r.x * x, him.y + y, him.z + r.z * x), w })) }
  /** tall things: right in front of him, or about to be left standing there in half. (Not the fridge, unless it fills the picture. It's got an inside, and that's worth seeing) */
  private furniture(him: THREE.Vector3, eye: THREE.Vector3, sets: boolean) {
    const from = this.from(him, eye); for (const o of this.outs) o.on = false
    for (const s of this.tall) {
      const set = s.t === 'set'; if (set && !sets) continue; if (set && Math.abs(him.x - s.x) < this.reach(s, V(1))[1] - s.x + 0.05 && Math.abs(him.z - s.z) < this.reach(s, V(0, 0, 1))[1] - s.z + 0.05) continue
      if (s.off || s.y1 < him.y + 0.9 || s.y0 > him.y + 1.4 || Math.hypot(s.x - him.x, s.z - him.z) > 6) continue
      const half = !set && (s.p || Math.hypot(s.x - eye.x, s.z - eye.z) < s.r + (this.outs.some(o => o.s === s) ? 1.1 : 0.9)) && this.cuts.some(c => { if (!c.on || c.n.y) return false; const [lo, hi] = this.reach(s, c.n); return lo < c.to - 0.06 && hi > c.to + 0.02 }); const inWay = from.reduce((k, f) => k + (this.through(s, f.a, eye) ? f.w : 0), 0); if (half || inWay > (set ? 0 : 1)) this.wheel(s, (set ? 60 : inWay > 1 ? 10 : 0) - Math.hypot(s.x - eye.x, s.z - eye.z))
    }
  }
  /** tell the shaders. w, h: the picture, in its own dots */
  aim(cam: THREE.PerspectiveCamera, w: number, h: number, him: THREE.Vector3) {
    const k = U.uCutK.value, on = this.cuts.length + this.outs.length > 0; this.rest(); if (!on) return; U.uCutN.value = 1
    if (this.side) U.uCutH.value.set(this.side.low.y, this.side.low.d)
    const m = cam.matrixWorld.elements, c = cam.position, ty = Math.tan((cam.fov * Math.PI) / 360), tx = ty * cam.aspect, right = V(m[0], m[1], m[2]), up = V(m[4], m[5], m[6]), f = V(-m[8], -m[9], -m[10])
    /* a flat cut, as the picture sees it: how far a dot is past it, from where it is on the screen and how deep */ const flat = (n: THREE.Vector3, d: number, o: THREE.Vector4) => o.set(n.dot(c) - d, n.dot(f) - n.dot(right) * tx - n.dot(up) * ty, (2 * tx * n.dot(right)) / w, (2 * ty * n.dot(up)) / h)
    const L = [...this.cuts].sort((a, b) => b.k - a.k).slice(0, CUTS); L.forEach((q, i) => { flat(q.n, q.d, U.uCut.value[i]); k[i] = q.k; U.uCutU.value[i] = q.deep }); [...this.outs].sort((a, b) => b.rank - a.rank).slice(0, OUTS).forEach((o, i) => { U.uCutO.value[i].set(o.s.x, o.s.z, o.w, o.d); U.uCutR.value[i].set(o.c, o.q, o.k); U.uCutW.value[i].set(o.wall.x, o.wall.y, o.wall.z, (this.at?.lid ?? 1e3) - this.floor) }); flat(V(0, 1, 0), this.floor + 0.045, U.uCutY.value); flat(V(1, 0, 0), 0, U.uCutX.value); flat(V(0, 0, 1), 0, U.uCutZ.value); const b = this.box, e = V(him.x, him.y + 1.1, him.z).sub(c).dot(f); U.uCutB.value.set(b[0] - 0.8, b[1] - 0.8, b[2] + 0.8, b[3] + 0.8); U.uCutD.value = this.side ? 0 : Math.max(0.01, e); U.uCutP.value = this.side ? 0 : Math.max(0.01, e - 0.5)
  }
  /** for pictures that aren't of the room */
  rest() { U.uCutN.value = 0; U.uCutK.value.fill(0); U.uCutH.value.set(0, 0); U.uCutP.value = 0; for (const r of U.uCutR.value) r.z = 0 }
}
