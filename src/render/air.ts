/** The light in the air. art/light.py traces every lamp, screen and lit window through a place and keeps each group of them apart; here they are added
 * back together, as bright and as coloured as the look (or the hour, or whoever has just found the switch) asks for. */
import * as THREE from 'three'
import { binary } from '../core/assets'
import { U } from './shared'

export type Tint = [number, number, number]
interface Layer { name: string; lo: number[]; n: number[]; c: Uint8Array; d: Int8Array }
const DEC = Float32Array.from({ length: 256 }, (_, i) => (i / 255) ** 2 * 4)
const box = (data: Uint8Array<ArrayBuffer>, d: number[]) => { const t = new THREE.Data3DTexture(data, d[2], d[1], d[0]); t.format = THREE.RGBAFormat; t.type = THREE.UnsignedByteType; t.minFilter = t.magFilter = THREE.LinearFilter; t.wrapS = t.wrapT = t.wrapR = THREE.ClampToEdgeWrapping; t.generateMipmaps = false; t.unpackAlignment = 1; t.needsUpdate = true; return t }

export class Air {
  readonly dim: number[]; private gap: [number, number]; private o: number[]; private h: number; private layers: Layer[] = []; private sky: Uint8Array; private a: Uint8Array<ArrayBuffer>; private b: Uint8Array<ArrayBuffer>; private A: THREE.Data3DTexture; private B: THREE.Data3DTexture; private sum: Float32Array
  static async load(place: string) { return new Air(await binary(place + '.light.bin')) }
  constructor(buf: ArrayBuffer) {
    const n = new DataView(buf).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))); this.dim = head.dim; this.o = head.o; this.h = head.h; this.gap = head.gap ?? [1e4, 1e4]; const N = this.dim[0] * this.dim[1] * this.dim[2]; let at = 4 + n; this.sky = new Uint8Array(buf, at, N); at += N
    for (const l of head.layers) { const m = l.n[0] * l.n[1] * l.n[2] * 3; this.layers.push({ ...l, c: new Uint8Array(buf, at, m), d: new Int8Array(buf, at + m, m) }); at += m * 2 }
    this.a = new Uint8Array(N * 4); this.b = new Uint8Array(N * 4); this.sum = new Float32Array(N * 6); this.A = box(this.a, this.dim); this.B = box(this.b, this.dim)
  }
  get names() { return this.layers.map(l => l.name) }
  /** how strong each group is, by colour. Anything not mentioned stays as it was traced */
  mix(level: Record<string, Tint | undefined>) {
    const S = this.sum.fill(0), [, ny, nz] = this.dim
    for (const l of this.layers) {
      const w = level[l.name] ?? [1, 1, 1], [x0, y0, z0] = l.lo, [nx, my, mz] = l.n, m = nx * my * mz; if (!m || w[0] + w[1] + w[2] <= 0) continue; let i = 0
      for (let x = 0; x < nx; x++) for (let y = 0; y < my; y++) { let q = (((x + x0) * ny + y + y0) * nz + z0) * 6; for (let z = 0; z < mz; z++, i++, q += 6) {
        const r = DEC[l.c[i]] * w[0], g = DEC[l.c[i + m]] * w[1], b = DEC[l.c[i + m * 2]] * w[2], k = (r * 0.3 + g * 0.59 + b * 0.11) / 127; if (k <= 0) continue
        S[q] += r; S[q + 1] += g; S[q + 2] += b; S[q + 3] += l.d[i] * k; S[q + 4] += l.d[i + m] * k; S[q + 5] += l.d[i + m * 2] * k } }
    }
    const { a, b, sky } = this; for (let i = 0, q = 0, p = 0; i < sky.length; i++, q += 6, p += 4) {
      let r = S[q], g = S[q + 1], c = S[q + 2]; { const m = Math.max(r, g, c); if (m > 3.98) { const f = 3.98 / m; r *= f; g *= f; c *= f } } const k = 127.5 / Math.max(r * 0.3 + g * 0.59 + c * 0.11, 1e-4)
      a[p] = Math.min(255, Math.sqrt(r) * 127.5); a[p + 1] = Math.min(255, Math.sqrt(g) * 127.5); a[p + 2] = Math.min(255, Math.sqrt(c) * 127.5); a[p + 3] = sky[i]
      b[p] = 127.5 + S[q + 3] * k; b[p + 1] = 127.5 + S[q + 4] * k; b[p + 2] = 127.5 + S[q + 5] * k; b[p + 3] = 255
    }
    this.A.needsUpdate = this.B.needsUpdate = true
  }
  use() { U.uAirA.value = this.A; U.uAirB.value = this.B; U.uAirO.value.fromArray(this.o); U.uAirG.value.fromArray(this.gap); const { h, dim: d } = this; U.uAirS.value.set(1 / (h * d[0]), 1 / (h * d[1]), 1 / (h * d[2])) }
  /** or the one hung up inside it */
  up() { U.uUpA.value = this.A; U.uUpB.value = this.B; U.uUpO.value.fromArray(this.o); const { h, dim: d } = this; U.uUpS.value.set(1 / (h * d[0]), 1 / (h * d[1]), 1 / (h * d[2])) }
  /** nobody's coming back here */
  free() { this.A.dispose(); this.B.dispose() }
  private cell(p: THREE.Vector3) { const { o, h, dim: d, gap: g } = this, i = [p.x, p.y - (p.y > g[1] ? g[1] - g[0] : 0), p.z].map((v, k) => Math.max(0, Math.min(d[k] - 1, Math.floor((v - o[k]) / h)))); return (i[0] * d[1] + i[1]) * d[2] + i[2] }
  /** which way does the light come from, here? Its length is how much there is */
  from(p: THREE.Vector3, out: THREE.Vector3) { const q = this.cell(p) * 4, b = this.b; return out.set(b[q] - 127.5, b[q + 1] - 127.5, b[q + 2] - 127.5).divideScalar(127.5).multiplyScalar(this.at(p)) }
  /** how much open sky can you see from here? */
  open(p: THREE.Vector3) { return this.sky[this.cell(p)] / 255 }
  /** how bright is it just here? For people who care: plants, moods, and whoever is choosing where to sit */
  at(p: THREE.Vector3) { const q = this.cell(p) * 4, a = this.a; return DEC[a[q]] * 0.3 + DEC[a[q + 1]] * 0.59 + DEC[a[q + 2]] * 0.11 }
}
