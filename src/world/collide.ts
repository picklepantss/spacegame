import * as THREE from 'three'

/** The walkable world as upright prisms and cylinders over a height map: cheap, stable, and you can stand on nearly anything. */
export interface Solid { p?: number[][]; c?: number[]; y0: number; y1: number; t?: string; x: number; z: number; r: number; off?: boolean; /** last looked at in this sweep */ k?: number }
export interface Dome { c: number[]; r: number[] }
/** another floor, a long way up, with its own furniture. Some of which goes round */
export interface Above { holds(p: THREE.Vector3): boolean; resolve(p: THREE.Vector3, r: number, h: number, step: number): boolean; floor(p: THREE.Vector3, step: number, r: number): number; ceiling(p: THREE.Vector3, h: number): number; sweep(a: THREE.Vector3, b: THREE.Vector3, r: number, thin: boolean): number; dodge(p: THREE.Vector3, r: number): void }
/** squares of a map, this many metres across, each with a list of what's standing in it */
const CELL = 4, REACH = 0.6
export class Collide {
  above: Above | null = null; /** whatever isn't in the map: people, buses */ get loose() { return this.solids.slice(this.fixed) }
  solids: Solid[]; private hw = 0; private hh = 0; private H!: Uint8ClampedArray; /** everything that was built where it stands. People and buses get added after these */ private fixed: number; private grid: Solid[][]; private gw: number; private gh: number; private look = 0; private found: Solid[] = []
  constructor(cols: any[], private rect: number[], private domes: Dome[]) {
    this.solids = cols.map(c => { if (c.c) return { ...c, x: c.c[0], z: c.c[1], r: c.c[2] }
      let a = 0; const p: number[][] = c.p; for (let i = 0; i < p.length; i++) { const q = p[(i + 1) % p.length]; a += p[i][0] * q[1] - q[0] * p[i][1] } if (a < 0) p.reverse()
      const x = p.reduce((s, v) => s + v[0], 0) / p.length, z = p.reduce((s, v) => s + v[1], 0) / p.length; return { ...c, p, x, z, r: Math.max(...p.map(v => Math.hypot(v[0] - x, v[1] - z))) } })
    this.fixed = this.solids.length; this.gw = Math.ceil(rect[2] / CELL); this.gh = Math.ceil(rect[3] / CELL); this.grid = Array.from({ length: this.gw * this.gh }, () => [])
    for (const q of this.solids) { const X = q.p ? q.p.map(v => v[0]) : [q.x - q.r, q.x + q.r], Z = q.p ? q.p.map(v => v[1]) : [q.z - q.r, q.z + q.r]; this.cells(Math.min(...X) - REACH, Math.min(...Z) - REACH, Math.max(...X) + REACH, Math.max(...Z) + REACH, c => c.push(q)) }
  }
  private cells(x0: number, z0: number, x1: number, z1: number, f: (c: Solid[]) => void) { const a = (x: number) => Math.max(0, Math.min(this.gw - 1, Math.floor((x - this.rect[0]) / CELL))), b = (z: number) => Math.max(0, Math.min(this.gh - 1, Math.floor((z - this.rect[1]) / CELL))); for (let j = b(z0); j <= b(z1); j++) for (let i = a(x0); i <= a(x1); i++) f(this.grid[j * this.gw + i]) }
  /** what's standing near here: the furniture out of the map, and everybody who moves */
  private near(x: number, z: number, r: number): Solid[] {
    const L = this.found; L.length = 0; r = Math.max(0, r - REACH); if (r <= 0) { const i = Math.max(0, Math.min(this.gw - 1, Math.floor((x - this.rect[0]) / CELL))), j = Math.max(0, Math.min(this.gh - 1, Math.floor((z - this.rect[1]) / CELL))); for (const q of this.grid[j * this.gw + i]) L.push(q) } else { const k = ++this.look; this.cells(x - r, z - r, x + r, z + r, c => { for (const q of c) if (q.k !== k) { q.k = k; L.push(q) } }) }
    for (let i = this.fixed; i < this.solids.length; i++) L.push(this.solids[i]); return L
  }
  /** still under the glass, give or take */
  within(p: THREE.Vector3) { return this.domes.some(d => ((p.x - d.c[0]) / (d.r[0] + 3)) ** 2 + ((p.z - d.c[1]) / (d.r[1] + 3)) ** 2 < 1) }
  /** fetched as bytes first, so a sandboxed page may still read the pixels */
  async heights(src: string) { const im = await createImageBitmap(await (await fetch(src)).blob(), { colorSpaceConversion: 'none' }); const c = document.createElement('canvas'); c.width = this.hw = im.width; c.height = this.hh = im.height; const g = c.getContext('2d', { willReadFrequently: true })!; g.drawImage(im, 0, 0); const d = g.getImageData(0, 0, c.width, c.height).data; this.H = new Uint8ClampedArray(c.width * c.height); for (let i = 0; i < this.H.length; i++) this.H[i] = d[i * 4] }
  ground(x: number, z: number) { const u = Math.floor(((x - this.rect[0]) / this.rect[2]) * this.hw), v = Math.floor(((z - this.rect[1]) / this.rect[3]) * this.hh); return u < 0 || v < 0 || u >= this.hw || v >= this.hh ? 0 : this.H[v * this.hw + u] / 100 }
  /** signed distance to the footprint and the outward normal */
  side(s: Solid, x: number, z: number, n: { x: number; z: number }): number {
    if (!s.p) { const dx = x - s.x, dz = z - s.z, d = Math.hypot(dx, dz) || 1e-5; n.x = dx / d; n.z = dz / d; return d - s.r }
    const p = s.p; let best = Infinity, inside = true, md = -Infinity
    for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length], ex = b[0] - a[0], ez = b[1] - a[1], l = Math.hypot(ex, ez), nx = ez / l, nz = -ex / l, d = (x - a[0]) * nx + (z - a[1]) * nz
      if (d > 0) inside = false; if (inside && d > md) { md = d; n.x = nx; n.z = nz }
      const t = Math.max(0, Math.min(1, ((x - a[0]) * ex + (z - a[1]) * ez) / (l * l))), qx = x - a[0] - ex * t, qz = z - a[1] - ez * t, q = Math.hypot(qx, qz); if (!inside && q < best) { best = q; if (q > 1e-6) { n.x = qx / q; n.z = qz / q } } }
    if (inside) return md
    // recompute against every edge: the first edges may have been skipped while still "inside"
    best = Infinity; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length], ex = b[0] - a[0], ez = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * ex + (z - a[1]) * ez) / (ex * ex + ez * ez))), qx = x - a[0] - ex * t, qz = z - a[1] - ez * t, q = Math.hypot(qx, qz); if (q < best) { best = q; if (q > 1e-6) { n.x = qx / q; n.z = qz / q } } } return best
  }
  private n = { x: 0, z: 0 }
  /** push a cylinder out of everything it cannot step onto; returns true if it touched */
  resolve(p: THREE.Vector3, r: number, h: number, step: number): boolean {
    let hit = false; const up = this.above?.holds(p); if (up) hit = this.above!.resolve(p, r, h, step)
    const L = up ? this.loose : this.near(p.x, p.z, r); for (let it = 0; it < 3; it++) { let any = false
      for (const s of L) { if (s.off || p.y + step >= s.y1 || p.y + h <= s.y0) continue; const dx = p.x - s.x, dz = p.z - s.z, R = s.r + r; if (dx * dx + dz * dz > R * R) continue
        const d = this.side(s, p.x, p.z, this.n); if (d < r) { p.x += this.n.x * (r - d + 1e-4); p.z += this.n.z * (r - d + 1e-4); any = hit = true } }
      if (!any) break }
    return hit
  }
  floor(p: THREE.Vector3, step: number, r = 0.1): number { const up = this.above?.holds(p); let y = up ? this.above!.floor(p, step, r) : this.ground(p.x, p.z); for (const s of up ? this.loose : this.near(p.x, p.z, r)) { if (s.off || s.y1 > p.y + step || s.y1 <= y) continue; const dx = p.x - s.x, dz = p.z - s.z, R = s.r + r; if (dx * dx + dz * dz > R * R) continue; if (this.side(s, p.x, p.z, this.n) < r) y = s.y1 } return y }
  ceiling(p: THREE.Vector3, h: number): number { if (this.above?.holds(p)) return this.above.ceiling(p, h); let y = Infinity; for (const s of this.near(p.x, p.z, 0)) { if (s.off || s.y0 < p.y + h * 0.6 || s.y0 >= y) continue; const dx = p.x - s.x, dz = p.z - s.z; if (dx * dx + dz * dz > s.r * s.r) continue; if (this.side(s, p.x, p.z, this.n) < 0) y = s.y0 } return y }
  /** round a lamp post instead of through it */
  dodge(p: THREE.Vector3, r: number) { if (this.above?.holds(p)) return this.above.dodge(p, r); for (const s of this.near(p.x, p.z, r + 0.7)) { if (s.off || !s.c || s.r >= 0.7 || s.t === 'who' || p.y > s.y1 + 0.1 || p.y < s.y0 - 0.1) continue; const dx = p.x - s.x, dz = p.z - s.z, d = Math.hypot(dx, dz), R = s.r + r; if (d < R && d > 1e-3) { p.x = s.x + (dx / d) * R; p.z = s.z + (dz / d) * R } } }
  /** fraction of a..b that is free for a ball of radius r (camera). It sees over a railing. Stairs are stairs, though: there's nothing to see through them but the underneath of the next one */
  sweep(a: THREE.Vector3, b: THREE.Vector3, r: number, /** false: never mind lamp posts. Or anything round that's thinner than this */ thin: boolean | number = true): number {
    if (this.above?.holds(a)) return this.above.sweep(a, b, r, !!thin); const least = thin === true ? 0 : thin || 0.7
    const lo = Math.min(a.y, b.y); let f = 1; const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, mx = (a.x + b.x) / 2, mz = (a.z + b.z) / 2, L = Math.hypot(dx, dz) / 2
    for (const s of this.near(mx, mz, L + r)) { if (s.off || s.t === 'who' || s.y1 < lo || (s.c && s.r < least) || (s.t === 'low' && s.y1 < a.y + 0.12) || s.t === 'rail' || s.t?.startsWith('gate')) continue; const R = s.r + r + L; if ((mx - s.x) ** 2 + (mz - s.z) ** 2 > R * R) continue; let t0 = 0, t1 = 1, ok = true; const clip = (n: number, d: number) => { if (Math.abs(d) < 1e-8) { if (n > 0) ok = false; return } const t = -n / d; if (d < 0) t0 = Math.max(t0, t); else t1 = Math.min(t1, t) }
      clip(a.y - (s.y1 + r), dy); clip(s.y0 - r - a.y, -dy); if (!ok || t0 >= t1) continue
      if (s.p) for (let i = 0; i < s.p.length && ok; i++) { const p = s.p[i], q = s.p[(i + 1) % s.p.length], ex = q[0] - p[0], ez = q[1] - p[1], l = Math.hypot(ex, ez), nx = ez / l, nz = -ex / l; clip((a.x - p[0]) * nx + (a.z - p[1]) * nz - r, dx * nx + dz * nz) }
      else { const ox = a.x - s.x, oz = a.z - s.z, A = dx * dx + dz * dz, B = ox * dx + oz * dz, C = ox * ox + oz * oz - (s.r + r) ** 2, D = B * B - A * C; if (D < 0 || A < 1e-9) continue; t0 = Math.max(t0, (-B - Math.sqrt(D)) / A); t1 = Math.min(t1, (-B + Math.sqrt(D)) / A) }
      if (ok && t0 < t1 && t0 < f && t1 > 0) { if (t0 <= 0.0001 && (s.r < 0.7)) continue; f = Math.min(f, Math.max(t0, 0)) } }
    return f
  }
}
