// The other half of src/core/unpack.ts: turns a .glb or a .light.bin into something that gzips to about half of what it would have.
// Points are kept to a quarter of a millimetre; light to about what you could see.
import { STEP, unsquash } from '../src/core/unpack.ts'
const zz = v => ((v << 1) ^ (v >> 31)) >>> 0, view = (b, o, n) => new Uint8Array(b.buffer, b.byteOffset + o, n)
class Out { constructor() { this.a = new Uint8Array(1 << 16); this.n = 0 } u8(v) { if (this.n === this.a.length) { const b = new Uint8Array(this.a.length * 2); b.set(this.a); this.a = b } this.a[this.n++] = v } v(x) { while (x > 127) { this.u8((x & 127) | 128); x >>>= 7 } this.u8(x) } all(b) { for (const v of b) this.u8(v) } }
const pack = (H, S) => { let o = 0; H.streams = {}; for (const k in S) { H.streams[k] = [o, S[k].n]; o += S[k].n } const h = new TextEncoder().encode(JSON.stringify(H)), u = new Uint8Array(4 + h.length + o); new DataView(u.buffer).setUint32(0, h.length, true); u.set(h, 4); o = 4 + h.length; for (const k in S) { u.set(S[k].a.subarray(0, S[k].n), o); o += S[k].n } return u }

export function squashGLB(b) {
  const dv = new DataView(b.buffer, b.byteOffset, b.byteLength), jn = dv.getUint32(12, true), json = new TextDecoder().decode(view(b, 20, jn)).trimEnd(), J = JSON.parse(json), b0 = 28 + jn, bin = dv.getUint32(20 + jn, true), S = {}; for (const k of ['i', 'r', 'px', 'py', 'pz', 'lx', 'ly', 'lz', 'n', 's', 'c', 'f', 'lf', 'raw']) S[k] = new Out()
  const T = { 5120: Int8Array, 5121: Uint8Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array }, W = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 }, used = new Set(), prims = []
  const acc = i => { const a = J.accessors[i], v = J.bufferViews[a.bufferView]; used.add(a.bufferView); const o = v.byteOffset ?? 0, n = v.byteLength; return { a, o, n, d: new T[a.componentType](b.slice(b0 + o, b0 + o + n).buffer) } }
  for (const m of J.meshes) for (const p of m.primitives) {
    const A = {}; for (const k in p.attributes) A[k] = acc(p.attributes[k]); const at = {}; for (const k in A) at[k] = A[k].o; const P = A.POSITION.d, n = A.POSITION.a.count; let big = 0; for (const x of P) big = Math.max(big, Math.abs(x)); const q = big < 4 ? 16384 : 4096, Q = Int32Array.from(P, x => Math.round(x * q))
    if (p.mode === 1) {
      // a chain where there is one: this line starts where the last one stopped
      const F = A._FX.d, key = i => Q[i * 3] + ',' + Q[i * 3 + 1] + ',' + Q[i * 3 + 2], from = new Map(), done = new Uint8Array(n / 2), order = []; for (let i = 0; i < n; i++) { const k = key(i); let l = from.get(k); if (!l) from.set(k, (l = [])); l.push(i) }
      for (let s = 0; s < n / 2; s++) { let e = s * 2; if (done[s]) continue; for (;;) { done[e >> 1] = 1; order.push(e, e ^ 1); const l = from.get(key(e ^ 1)); let nx = -1; while (l.length) { const c = l.pop(); if (!done[c >> 1]) { nx = c; break } } if (nx < 0) break; e = nx } }
      let x = 0, y = 0, z = 0; for (const i of order) { const a = Q[i * 3], c = Q[i * 3 + 1], d = Q[i * 3 + 2]; S.lx.v(zz(a - x)); S.ly.v(zz(c - y)); S.lz.v(zz(d - z)); x = a; y = c; z = d } for (let c = 0; c < 4; c++) { let v = 0; for (const i of order) { const w = F[i * 4 + c]; S.lf.u8((w - v) & 255); v = w } }
      prims.push({ n, q, at, line: true }); continue
    }
    const I = acc(p.indices), N = new Uint8Array(A.NORMAL.d.buffer), SN = new Uint8Array(A._SN.d.buffer), C = A.COLOR_0.d, F = A._FX.d, to = new Int32Array(n).fill(-1), order = [], uq = new Map(), U = [], ref = new Int32Array(n); let last = -1, lastU = -1
    for (const o of I.d) {
      if (to[o] >= 0) { S.i.v(order.length - to[o]); last = to[o]; lastU = ref[last]; continue }
      S.i.v(0); const v = to[o] = order.length, a = o * 3, e = o * 4, k = Q[a] + ',' + Q[a + 1] + ',' + Q[a + 2] + ',' + SN[e] + ',' + SN[e + 1] + ',' + SN[e + 2]; let w = uq.get(k), g = last < 0 ? -1 : order[last] * 4; order.push(o)
      if (w !== undefined) S.r.v(U.length - w)
      else { S.r.v(0); w = U.length; uq.set(k, w); U.push(o); const h = lastU < 0 ? -1 : U[lastU]; S.px.v(zz(Q[a] - (h < 0 ? 0 : Q[h * 3]))); S.py.v(zz(Q[a + 1] - (h < 0 ? 0 : Q[h * 3 + 1]))); S.pz.v(zz(Q[a + 2] - (h < 0 ? 0 : Q[h * 3 + 2]))); for (let c = 0; c < 3; c++) S.s.u8((SN[e + c] - (h < 0 ? 0 : SN[h * 4 + c])) & 255) }
      ref[v] = w; for (let c = 0; c < 3; c++) S.n.u8((N[e + c] - (g < 0 ? 0 : N[g + c])) & 255); for (let c = 0; c < 4; c++) { S.c.u8((C[e + c] - (g < 0 ? 0 : C[g + c])) & 255); S.f.u8((F[e + c] - (g < 0 ? 0 : F[g + c])) & 255) } last = v; lastU = w
    }
    // whatever else it has (bones, mostly) goes as it is, in the new order
    const rest = []; for (const k in A) if (!['POSITION', 'NORMAL', '_SN', 'COLOR_0', '_FX'].includes(k)) { const raw = new Uint8Array(A[k].d.buffer), w = raw.length / n; for (const o of order) S.raw.all(raw.subarray(o * w, o * w + w)); rest.push([k, order.length * w]) }
    if (order.length !== n) throw new Error('a point that nothing uses'); prims.push({ n, tri: I.d.length / 3, wide: I.a.componentType === 5125, q, at, idx: I.o, ...(rest.length ? { rest } : {}) })
  }
  const spare = J.bufferViews.map((v, i) => i).filter(i => !used.has(i)); if (spare.length) { const at = {}, rest = []; for (const i of spare) { const v = J.bufferViews[i]; at['v' + i] = v.byteOffset ?? 0; rest.push(['v' + i, v.byteLength]); S.raw.all(view(b, b0 + (v.byteOffset ?? 0), v.byteLength)) } prims.push({ n: 0, tri: 0, q: 1, at: { POSITION: 0, NORMAL: 0, _SN: 0, COLOR_0: 0, _FX: 0, ...at }, idx: 0, rest }) }
  return pack({ kind: 'glb', json, bin, prims }, S)
}
export function squashLight(b) {
  const n = new DataView(b.buffer, b.byteOffset, 4).getUint32(0, true), json = new TextDecoder().decode(view(b, 4, n)), H = JSON.parse(json), S = { raw: new Out() }, tints = []; let at = 4 + n; const N = H.dim[0] * H.dim[1] * H.dim[2]
  // stay with the cell next door for as long as you can get away with it
  const box = (dim, step, want, slack, put = () => {}) => { const m = dim[0] * dim[1] * dim[2], c = dim[2]; let q = 0; for (let i = 0, z = 0; i < m; i++) { if (z === 0) q = 0; const t = want(i); let v = q; if (Math.abs(q * step - t) > slack(i)) v = Math.round(t / step); S.raw.u8(zz(v - q)); q = v; put(i, q * step); if (++z === c) z = 0 } }
  { const s = view(b, at, N); box(H.dim, STEP.sky, i => s[i], () => STEP.sky); at += N }
  for (const l of H.layers) {
    const m = l.n[0] * l.n[1] * l.n[2]; if (!m) { tints.push([1, 1]); continue } const c = view(b, at, m * 3), d = new Int8Array(b.buffer, b.byteOffset + at + m * 3, m * 3), g = [0, 0], R = new Float32Array(m); let k = 0; at += m * 6; for (let i = 0; i < m; i++) if (c[i] > 20) { g[0] += c[i + m] / c[i]; g[1] += c[i + m * 2] / c[i]; k++ } if (k) { g[0] = +(g[0] / k).toFixed(3); g[1] = +(g[1] / k).toFixed(3) } else g[0] = g[1] = 1
    tints.push(g); box(l.n, STEP.r, i => c[i], () => STEP.r, (i, v) => { R[i] = v }); for (let j = 0; j < 2; j++) { const o = m * (j + 1); box(l.n, STEP.tint, i => (R[i] ? c[o + i] - R[i] * g[j] : 0), i => (c[i] < 30 ? 7 : 4)) }
    for (let j = 0; j < 3; j++) box(l.n, STEP.dir, i => d[j * m + i], i => { const w = Math.max(c[i], c[i + m], c[i + m * 2]); return w > 60 ? 8 : w > 24 ? 17 : 28 })
  }
  return pack({ kind: 'light', json, bin: b.length - 4 - n, prims: tints }, S)
}
/** the packer never trusts itself */
export function check(b, u, name) {
  const c = new Uint8Array(unsquash(u)); if (c.length !== b.length) throw new Error(`${name}: ${c.length} bytes, should be ${b.length}`); if (/light/.test(name)) return
  const tri = x => { const dv = new DataView(x.buffer, x.byteOffset, x.byteLength), jn = dv.getUint32(12, true), J = JSON.parse(new TextDecoder().decode(view(x, 20, jn))), b0 = 28 + jn; return { J, f: (a, i, k) => { const A = J.accessors[a], v = J.bufferViews[A.bufferView], o = b0 + (v.byteOffset ?? 0); return A.componentType === 5126 ? dv.getFloat32(o + (i * 3 + k) * 4, true) : A.componentType === 5123 ? dv.getUint16(o + i * 2, true) : A.componentType === 5125 ? dv.getUint32(o + i * 4, true) : x[o + i * 4 + k] } } }
  const a = tri(b), d = tri(c); let seen = 0, off = 0; for (const m of a.J.meshes) for (const p of m.primitives) { if (p.mode === 1) continue; const n = a.J.accessors[p.indices].count, st = Math.max(1, Math.floor(n / 400)); for (let i = 0; i < n; i += st) { const va = a.f(p.indices, i, 0), vd = d.f(p.indices, i, 0); for (let k = 0; k < 3; k++) off = Math.max(off, Math.abs(a.f(p.attributes.POSITION, va, k) - d.f(p.attributes.POSITION, vd, k))); for (const w of ['NORMAL', '_SN', 'COLOR_0', '_FX']) for (let k = 0; k < 3; k++) if (a.f(p.attributes[w], va, k) !== d.f(p.attributes[w], vd, k)) throw new Error(`${name}: ${w} came back wrong`); seen++ } }
  if (off > 0.0002) throw new Error(`${name}: a point has moved ${off} m`); return { seen, off }
}
