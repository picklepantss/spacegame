/** A very small screen, with four colours to its name and its own handwriting. Everything the Yoohoo shows is drawn through here. */
export const W = 128, H = 120
/** what the four colours are. Warm, like a lamp somebody left on */
export const TONES: [number, number, number][] = [[255, 230, 178], [244, 170, 106], [166, 74, 88], [52, 22, 54]]

// ---------------------------------------------------------------- the letters
// rows from the top, separated by slashes. Seven high, and two more for the ones with tails
const A: Record<string, string> = {
  A: '.##./#..#/#..#/####/#..#/#..#/#..#', B: '###./#..#/#..#/###./#..#/#..#/###.', C: '.##./#..#/#.../#.../#.../#..#/.##.', D: '###./#..#/#..#/#..#/#..#/#..#/###.', E: '####/#.../#.../###./#.../#.../####', F: '####/#.../#.../###./#.../#.../#...', G: '.##./#..#/#.../#.##/#..#/#..#/.###', H: '#..#/#..#/#..#/####/#..#/#..#/#..#',
  I: '###/.#./.#./.#./.#./.#./###', J: '...#/...#/...#/...#/...#/#..#/.##.', K: '#..#/#..#/#.#./##../#.#./#..#/#..#', L: '#.../#.../#.../#.../#.../#.../####', M: '#...#/##.##/#.#.#/#.#.#/#...#/#...#/#...#', N: '#..#/##.#/##.#/#.##/#.##/#..#/#..#', O: '.##./#..#/#..#/#..#/#..#/#..#/.##.', P: '###./#..#/#..#/###./#.../#.../#...',
  Q: '.##./#..#/#..#/#..#/#..#/#.#./.#.#', R: '###./#..#/#..#/###./#.#./#..#/#..#', S: '.###/#.../#.../.##./...#/...#/###.', T: '#####/..#../..#../..#../..#../..#../..#..', U: '#..#/#..#/#..#/#..#/#..#/#..#/.##.', V: '#...#/#...#/#...#/#...#/.#.#./.#.#./..#..', W: '#...#/#...#/#...#/#.#.#/#.#.#/##.##/#...#', X: '#...#/#...#/.#.#./..#../.#.#./#...#/#...#',
  Y: '#...#/#...#/.#.#./..#../..#../..#../..#..', Z: '####/...#/..#./.#../.#../#.../####',
  a: '//.##./...#/.###/#..#/.###', b: '#.../#.../###./#..#/#..#/#..#/###.', c: '//.##/#../#../#../.##', d: '...#/...#/.###/#..#/#..#/#..#/.###', e: '//.##./#..#/####/#.../.###', f: '..#/.#./###/.#./.#./.#./.#.', g: '//.###/#..#/#..#/#..#/.###/...#/.##.', h: '#.../#.../###./#..#/#..#/#..#/#..#',
  i: '#//#/#/#/#/#', j: '.#//.#/.#/.#/.#/.#/.#/#.', k: '#.../#.../#..#/#.#./##../#.#./#..#', l: '#./#./#./#./#./#./.#', m: '//##.#./#.#.#/#.#.#/#.#.#/#.#.#', n: '//###./#..#/#..#/#..#/#..#', o: '//.##./#..#/#..#/#..#/.##.', p: '//###./#..#/#..#/#..#/###./#.../#...', q: '//.###/#..#/#..#/#..#/.###/...#/...#',
  r: '//#.#/##./#../#../#..', s: '//.###/#.../.##./...#/###.', t: '.#./.#./###/.#./.#./.#./..#', u: '//#..#/#..#/#..#/#..#/.###', v: '//#...#/#...#/.#.#./.#.#./..#..', w: '//#...#/#.#.#/#.#.#/#.#.#/.#.#.', x: '//#.#/#.#/.#./#.#/#.#', y: '//#..#/#..#/#..#/#..#/.###/...#/.##.', z: '//####/..#./.#../#.../####',
  0: '.##./#..#/#.##/##.#/#..#/#..#/.##.', 1: '.#./##./.#./.#./.#./.#./###', 2: '.##./#..#/...#/..#./.#../#.../####', 3: '###./...#/...#/.##./...#/...#/###.', 4: '#..#/#..#/#..#/####/...#/...#/...#', 5: '####/#.../###./...#/...#/#..#/.##.', 6: '.##./#.../#.../###./#..#/#..#/.##.', 7: '####/...#/..#./..#./.#../.#../.#..', 8: '.##./#..#/#..#/.##./#..#/#..#/.##.', 9: '.##./#..#/#..#/.###/...#/...#/.##.',
  '.': '//////#', ',': '//////.#/#.', '!': '#/#/#/#/#//#', '?': '.##./#..#/...#/..#./.#..//.#..', '\u2019': '#/#', '\u2018': '#/#', "'": '#/#', '\u201C': '#.#/#.#', '\u201D': '#.#/#.#', '"': '#.#/#.#', '-': '///###', '\u2014': '///######', ':': '//#///#', ';': '//.#///.#/#.', '(': '.#/#./#./#./#./#./.#', ')': '#./.#/.#/.#/.#/.#/#.', '/': '...#/...#/..#./..#./.#../#.../#...', '+': '//.#./###/.#.', '*': '/#.#/.#./###/.#./#.#', '=': '//###//###', '%': '#..#/#..#/..#./.#../.#../#..#/#..#', '&': '.#../#.#./#.#./.#../#.##/#.#./.#.#', '\u2026': '//////#.#.#', '#': '/.#.#/#####/.#.#/#####/.#.#',
  '\u00d7': '//#.#/.#./#.#', '>': '/#../##./###/##./#..', '<': '/..#/.##/###/.##/..#', '\u266A': '..#/..#/..#/..#/###/###/##.', '\u2605': '...#.../..###../#######/.#####./..###../.##.##./.#...#.', '\u2665': '.#.#./#####/#####/#####/.###./..#..', '\u2713': '....#/....#/...#./#..#./.##../.#...', '\u25B2': '//..#../.###./#####', '\u25BC': '//#####/.###./..#..', '\u00A3': '.##/#../#../###/#../#../####', '\u2190': '/..#../.#.../#####/.#.../..#..', '\u2192': '/..#../...#./#####/...#./..#..',
}
interface Glyph { w: number; d: [number, number][] }
const F = new Map<string, Glyph>(); for (const [k, s] of Object.entries(A)) { const d: [number, number][] = []; let w = 1; s.split('/').forEach((r, y) => { w = Math.max(w, r.length); [...r].forEach((c, x) => { if (c === '#') d.push([x, y]) }) }); F.set(k, { w, d }) }
const G = (c: string) => F.get(c) ?? F.get(c.toUpperCase()) ?? null
/** how long a run of letters comes out */
export const wide = (s: string, bold = false) => { let n = 0; for (const c of s) n += c === ' ' ? 3 : (G(c)?.w ?? 3) + (bold ? 2 : 1); return Math.max(0, n - 1) }
/** broken into lines that fit */
export function wrapped(s: string, w: number, bold = false) { const out: string[] = []; let l = ''; for (const q of s.split(' ')) { const t = l ? l + ' ' + q : q; if (l && wide(t, bold) > w) { out.push(l); l = q } else l = t } if (l) out.push(l); return out }
/** a picture made of full stops and hashes. ' ' see-through, . lightest, - light, + dark, # darkest */
export const art = (s: string) => { const r = s.replace(/^\n|\n\s*$/g, '').split('\n'); return { w: Math.max(...r.map(l => l.length)), h: r.length, r } }
export type Art = ReturnType<typeof art>
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + 0.5) / 16)

export class Pixels {
  a = new Uint8Array(W * H); private img: ImageData; private c: CanvasRenderingContext2D; private small = document.createElement('canvas'); /** everything drawn is moved by this much, and kept inside these edges */ ox = 0; oy = 0; private x0 = 0; private y0 = 0; private x1 = W; private y1 = H
  /** how awake the lamp is: 0 off, 1 on */ lamp = 0; /** big enough to see the gaps between the dots */ grid = false
  constructor(public canvas: HTMLCanvasElement) { this.small.width = W; this.small.height = H; this.c = this.small.getContext('2d')!; this.img = this.c.createImageData(W, H) }
  within(x: number, y: number, w: number, h: number) { this.x0 = Math.max(0, x); this.y0 = Math.max(0, y); this.x1 = Math.min(W, x + w); this.y1 = Math.min(H, y + h) } all() { this.x0 = this.y0 = 0; this.x1 = W; this.y1 = H; this.ox = this.oy = 0 }
  dot(x: number, y: number, t: number) { x = Math.round(x + this.ox); y = Math.round(y + this.oy); if (x >= this.x0 && y >= this.y0 && x < this.x1 && y < this.y1) this.a[y * W + x] = t }
  get(x: number, y: number) { return this.a[y * W + x] }
  box(x: number, y: number, w: number, h: number, t: number) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.dot(x + i, y + j, t) }
  /** every other dot, for something between two colours */
  haze(x: number, y: number, w: number, h: number, t: number, k = 0.5) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (BAYER[((y + j) & 3) * 4 + ((x + i) & 3)] < k) this.dot(x + i, y + j, t) }
  /** soft corners */
  slab(x: number, y: number, w: number, h: number, t: number, edge = -1) { this.box(x + 1, y, w - 2, h, t); this.box(x, y + 1, w, h - 2, t); if (edge >= 0) { this.box(x + 2, y, w - 4, 1, edge); this.box(x + 2, y + h - 1, w - 4, 1, edge); this.box(x, y + 2, 1, h - 4, edge); this.box(x + w - 1, y + 2, 1, h - 4, edge); for (const [i, j] of [[1, 1], [w - 2, 1], [1, h - 2], [w - 2, h - 2]]) this.dot(x + i, y + j, edge) } }
  disc(x: number, y: number, r: number, t: number) { for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (i * i + j * j <= r * r + r * 0.6) this.dot(x + i, y + j, t) }
  line(x: number, y: number, u: number, v: number, t: number) { const n = Math.max(Math.abs(u - x), Math.abs(v - y), 1); for (let i = 0; i <= n; i++) this.dot(Math.round(x + ((u - x) * i) / n), Math.round(y + ((v - y) * i) / n), t) }
  /** returns where it got to */
  text(s: string, x: number, y: number, t = 3, o: { bold?: boolean; wave?: number } = {}) { let i = 0; for (const c of s) { if (c === ' ') { x += 3; continue } const g = G(c); if (!g) { x += 3; continue } const up = o.wave !== undefined ? Math.round(Math.sin(o.wave * 6 + i * 0.9) * 1.4) : 0; for (const [a, b] of g.d) { this.dot(x + a, y + b + up, t); if (o.bold) this.dot(x + a + 1, y + b + up, t) } x += g.w + (o.bold ? 2 : 1); i++ } return x }
  mid(s: string, y: number, t = 3, o: { bold?: boolean; wave?: number; x?: number } = {}) { return this.text(s, Math.round((o.x ?? W / 2) - wide(s, o.bold) / 2), y, t, o) }
  /** twice the size */
  big(s: string, x: number, y: number, t = 3) { for (const c of s) { if (c === ' ') { x += 7; continue } const g = G(c); if (!g) continue; for (const [a, b] of g.d) this.box(x + a * 2, y + b * 2, 2, 2, t); x += g.w * 2 + 2 } return x }
  bigWide(s: string) { let n = 0; for (const c of s) n += c === ' ' ? 7 : (G(c)?.w ?? 3) * 2 + 2; return n - 2 }
  draw(p: Art, x: number, y: number, flip = false) { p.r.forEach((l, j) => { for (let i = 0; i < l.length; i++) { const c = l[i], t = c === '.' ? 0 : c === '-' ? 1 : c === '+' ? 2 : c === '#' ? 3 : -1; if (t >= 0) this.dot(x + (flip ? p.w - 1 - i : i), y + j, t) } }) }
  /** a photograph, as well as four colours can manage. d is n by n, upside down, the way graphics cards hand them over */
  photo(d: Uint8Array, n: number, x: number, y: number, k = 1) {
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const o = ((n - 1 - j) * n + i) * 4; if (d[o + 3] < 128) continue; const l = (d[o] * 0.36 + d[o + 1] * 0.5 + d[o + 2] * 0.14) / 255, v = Math.min(2.99, Math.max(0, (1 - Math.min(1, Math.pow(l * 1.12, 0.86))) * 3.25 - 0.18) * k), b = Math.floor(v), f = v - b, X = Math.round(x + this.ox) + i, Y = Math.round(y + this.oy) + j; this.dot(x + i, y + j, f > 0.30 + 0.40 * BAYER[(Y & 3) * 4 + (X & 3)] ? b + 1 : b) }
  }
  /** onto the glass */
  show() {
    const d = this.img.data, L = this.lamp; for (let i = 0; i < W * H; i++) { const c = TONES[this.a[i]], o = i * 4; for (let k = 0; k < 3; k++) d[o + k] = [58, 34, 44][k] * (1 - L) + c[k] * L; d[o + 3] = 255 } this.c.putImageData(this.img, 0, 0)
    const C = this.canvas, g = C.getContext('2d')!, k = Math.max(1, Math.round(C.width / W)); g.imageSmoothingEnabled = false; g.drawImage(this.small, 0, 0, C.width, C.height); if (this.grid) { g.fillStyle = 'rgb(52 22 54 / .07)'; for (let y = 1; y <= H; y++) g.fillRect(0, y * k - 1, C.width, 1); for (let x = 1; x <= W; x++) g.fillRect(x * k - 1, 0, 1, C.height) }
  }
}
