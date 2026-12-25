/** Where somebody on foot could stand, worked out from the same walls that stop the player. One sheet of squared paper per storey. */
import * as THREE from 'three'
import type { Collide } from '../world/collide'

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z)
class Sheet {
  /** out of doors the ground does as it likes */ land: Float32Array | null = null; open: Uint8Array; /** how far from the nearest wall, in squares, up to 4 */ room: Uint8Array
  constructor(public y: number, public x0: number, public z0: number, public w: number, public h: number, public cell: number) { this.open = new Uint8Array(w * h); this.room = new Uint8Array(w * h) }
  i(x: number, z: number) { const a = Math.floor((x - this.x0) / this.cell), b = Math.floor((z - this.z0) / this.cell); return a < 0 || b < 0 || a >= this.w || b >= this.h ? -1 : b * this.w + a }
  at(i: number, out = V()) { return out.set(this.x0 + ((i % this.w) + 0.5) * this.cell, this.land ? this.land[i] : this.y, this.z0 + (Math.floor(i / this.w) + 0.5) * this.cell) }
  /** how high the floor is here */
  floor(x: number, z: number) { if (!this.land) return this.y; const i = this.i(x, z); return i < 0 ? this.y : this.land[i] }
}
export class Nav {
  sheets: Sheet[] = []
  /** levels: how high each floor is, or 'land' for a street that goes up and down as it pleases. ignore: things that are only sometimes in the way, like doors */
  constructor(col: Collide, rect: number[], levels: (number | 'land')[], ignore: (t?: string) => boolean = () => false, private r = 0.29, cell = 0.3) {
    const all = col.solids, w = Math.ceil(rect[2] / cell), h = Math.ceil(rect[3] / cell), p = V(), q = V(), shut = all.filter(s => !s.off && ignore(s.t)); for (const s of shut) s.off = true
    for (const l of levels) {
      const land = l === 'land', S = new Sheet(land ? 0.1 : l, rect[0], rect[1], w, h, cell); if (land) S.land = new Float32Array(w * h)
      for (let i = 0; i < w * h; i++) {
        S.at(i, p); const y = land ? col.ground(p.x, p.z) : l; if (land) { S.land![i] = y; if (!col.within(p)) continue }
        p.y = y + 0.12; const f = col.floor(p, 0.2, 0.02); if (Math.abs(f - y) > 0.24) continue; if (land) S.land![i] = f; p.y = f; q.copy(p); col.resolve(q, this.r, 1.4, 0.24); if (Math.abs(q.x - p.x) + Math.abs(q.z - p.z) < 1e-3) S.open[i] = 1
      }
      this.pockets(S)
      for (let i = 0; i < w * h; i++) if (S.open[i]) { let k = 1; for (; k < 4; k++) { const x = i % w, z = Math.floor(i / w); if (![[k, 0], [-k, 0], [0, k], [0, -k], [k, k], [-k, k], [k, -k], [-k, -k]].every(([a, b]) => x + a >= 0 && z + b >= 0 && x + a < w && z + b < h && S.open[(z + b) * w + x + a])) break } S.room[i] = k }
      this.sheets.push(S)
    }
    for (const s of shut) s.off = false
  }
  sheet(y: number) { return this.sheets.reduce((a, b) => (Math.abs(a.y - y) < Math.abs(b.y - y) ? a : b)) }
  free(p: THREE.Vector3) { const S = this.sheet(p.y), i = S.i(p.x, p.z); return i >= 0 && !!S.open[i] }
  /** a square of floor with furniture all round it isn't somewhere to be. Fill in anything too small to live in */
  private pockets(S: Sheet, least = 30) {
    const seen = new Uint8Array(S.open.length); for (let i = 0; i < seen.length; i++) { if (!S.open[i] || seen[i]) continue; const all = [i]; seen[i] = 1; for (let k = 0; k < all.length; k++) { const c = all[k], x = c % S.w; for (const [j, ok] of [[c + 1, x < S.w - 1], [c - 1, x > 0], [c + S.w, true], [c - S.w, true]] as [number, boolean][]) if (ok && S.open[j] && !seen[j]) { seen[j] = 1; all.push(j) } } if (all.length < least) for (const c of all) S.open[c] = 0 }
  }
  /** how high the ground is, for somebody walking about at this height */
  floor(p: THREE.Vector3) { return this.sheet(p.y).floor(p.x, p.z) }
  /** the nearest place to stand */
  private near(S: Sheet, x: number, z: number, reach = 7) { const c = S.i(x, z); if (c < 0) return -1; if (S.open[c]) return c; const a = c % S.w, b = Math.floor(c / S.w); let best = -1, bd = 1e9; for (let k = 1; k <= reach && best < 0; k++) for (let i = -k; i <= k; i++) for (let j = -k; j <= k; j++) { if (Math.max(Math.abs(i), Math.abs(j)) !== k) continue; const u = a + i, v = b + j; if (u < 0 || v < 0 || u >= S.w || v >= S.h || !S.open[v * S.w + u]) continue; const d = i * i + j * j; if (d < bd) { bd = d; best = v * S.w + u } } return best }
  /** could you walk straight there? */
  clear(a: THREE.Vector3, b: THREE.Vector3, room = 1) { const S = this.sheet(a.y), d = Math.hypot(b.x - a.x, b.z - a.z), n = Math.max(1, Math.ceil(d / (S.cell * 0.45))); for (let i = 0; i <= n; i++) { const k = S.i(a.x + ((b.x - a.x) * i) / n, a.z + ((b.z - a.z) * i) / n); if (k < 0 || S.room[k] < room) return false } return true }
  /** a sensible way across one storey, keeping off the walls. Null when there isn't one */
  path(from: THREE.Vector3, to: THREE.Vector3, avoid: { p: THREE.Vector3; r: number }[] = []): THREE.Vector3[] | null {
    const S = this.sheet(from.y), a = this.near(S, from.x, from.z), b = this.near(S, to.x, to.z); if (a < 0 || b < 0) return null; const end = (i: number) => (Math.hypot(S.at(i).x - to.x, S.at(i).z - to.z) < S.cell ? V(to.x, S.floor(to.x, to.z), to.z) : S.at(i)); if (a === b) return [from.clone(), end(b)]
    const w = S.w, N = S.open.length, g = new Float32Array(N).fill(1e9), came = new Int32Array(N).fill(-1), done = new Uint8Array(N), bx = b % w, bz = Math.floor(b / w), est = (i: number) => { const x = Math.abs((i % w) - bx), z = Math.abs(Math.floor(i / w) - bz); return Math.max(x, z) + 0.414 * Math.min(x, z) }
    const block = avoid.map(m => ({ x: (m.p.x - S.x0) / S.cell, z: (m.p.z - S.z0) / S.cell, r: (m.r + this.r + 0.1) / S.cell }))
    // a heap of [score, square]
    const H: [number, number][] = [], push = (e: [number, number]) => { let i = H.push(e) - 1; while (i) { const p = (i - 1) >> 1; if (H[p][0] <= H[i][0]) break; [H[p], H[i]] = [H[i], H[p]]; i = p } }, pop = () => { const t = H[0], l = H.pop()!; if (H.length) { H[0] = l; let i = 0; for (;;) { let c = 2 * i + 1; if (c >= H.length) break; if (c + 1 < H.length && H[c + 1][0] < H[c][0]) c++; if (H[i][0] <= H[c][0]) break; [H[c], H[i]] = [H[i], H[c]]; i = c } } return t }
    g[a] = 0; push([est(a), a])
    while (H.length) {
      const [, i] = pop(); if (i === b) break; if (done[i]) continue; done[i] = 1; const x = i % w, z = Math.floor(i / w)
      for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) {
        if (!dx && !dz) continue; const u = x + dx, v = z + dz; if (u < 0 || v < 0 || u >= w || v >= S.h) continue; const j = v * w + u; if (!S.open[j] || done[j] || (dx && dz && (!S.open[z * w + u] || !S.open[v * w + x]))) continue
        let c = (dx && dz ? 1.414 : 1) * (1 + (4 - S.room[j]) * 0.35); for (const m of block) if ((u - m.x) ** 2 + (v - m.z) ** 2 < m.r * m.r) c += 12
        const n = g[i] + c; if (n < g[j]) { g[j] = n; came[j] = i; push([n + est(j), j]) }
      }
    }
    if (came[b] < 0) return null; const cells: number[] = [b]; while (cells[cells.length - 1] !== a) cells.push(came[cells[cells.length - 1]]); cells.reverse(); const P = cells.map(i => S.at(i)); P[0].copy(from).setY(S.floor(from.x, from.z)); P[P.length - 1] = end(b)
    // pull the string tight, but not so tight it touches the furniture
    const out = [P[0]]; let i = 0; while (i < P.length - 1) { let j = Math.min(P.length - 1, i + 26); while (j > i + 1 && !(this.clear(P[i], P[j], 2) || (j - i < 9 && this.clear(P[i], P[j], 1)))) j--; out.push(P[j]); i = j } return out
  }
}
