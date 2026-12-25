/** Undoing tools/squash.mjs. Models travel as differences between neighbours, which gzip likes a great deal better than it likes positions. What comes out
 * is an ordinary .glb (or .light.bin) again, so nothing else has to know. No types that Node can't strip: the packer runs this too, to check its own work. */
export interface Prim { n: number; tri?: number; wide?: boolean; q: number; at: Record<string, number>; idx?: number; line?: boolean; rest?: [string, number][] }
export interface Head { kind: 'glb' | 'light'; json: string; bin: number; prims: Prim[]; streams: Record<string, [number, number]> }

export function unsquash(u: Uint8Array): ArrayBuffer {
  const dv = new DataView(u.buffer, u.byteOffset, u.byteLength), hn = dv.getUint32(0, true), H = JSON.parse(new TextDecoder().decode(u.subarray(4, 4 + hn))) as Head, base = 4 + hn
  const S = (k: string) => { const [o, n] = H.streams[k] ?? [0, 0]; return u.subarray(base + o, base + o + n) }
  return H.kind === 'light' ? light(H, S) : glb(H, S)
}
/** little numbers, seven bits at a time */
const reader = (b: Uint8Array) => { let i = 0; return () => { let v = 0, s = 0, c; do { c = b[i++]; v |= (c & 127) << s; s += 7 } while (c & 128); return v >>> 0 } }
const un = (v: number) => (v >>> 1) ^ -(v & 1)

function glb(H: Head, S: (k: string) => Uint8Array): ArrayBuffer {
  const js = new TextEncoder().encode(H.json), jn = (js.length + 3) & ~3, out = new ArrayBuffer(28 + jn + H.bin), O = new DataView(out), B = new Uint8Array(out), b0 = 28 + jn
  O.setUint32(0, 0x46546c67, true); O.setUint32(4, 2, true); O.setUint32(8, out.byteLength, true); O.setUint32(12, jn, true); O.setUint32(16, 0x4e4f534a, true); B.fill(32, 20, 20 + jn); B.set(js, 20); O.setUint32(20 + jn, H.bin, true); O.setUint32(24 + jn, 0x004e4942, true)
  const I = reader(S('i')), R = reader(S('r')), P = [reader(S('px')), reader(S('py')), reader(S('pz'))], L = [reader(S('lx')), reader(S('ly')), reader(S('lz'))], nx = S('n'), sn = S('s'), cx = S('c'), fx = S('f'), lf = S('lf'), raw = S('raw'); let ni = 0, si = 0, ci = 0, fi = 0, li = 0, ri = 0
  for (const p of H.prims) {
    const F32 = (k: string, n: number) => new Float32Array(out, b0 + p.at[k], n), I8 = (k: string, n: number) => new Uint8Array(out, b0 + p.at[k], n), n = p.n, k1 = 1 / p.q
    if (p.line) {
      const pos = F32('POSITION', n * 3), f = I8('_FX', n * 4); let x = 0, y = 0, z = 0; for (let i = 0, j = 0; i < n; i++, j += 3) { x += un(L[0]()); y += un(L[1]()); z += un(L[2]()); pos[j] = x * k1; pos[j + 1] = y * k1; pos[j + 2] = z * k1 }
      for (let c = 0; c < 4; c++) { let v = 0; for (let i = 0; i < n; i++) f[i * 4 + c] = v = (v + lf[li++]) & 255 } continue
    }
    const m = p.tri! * 3, idx = p.wide ? new Uint32Array(out, b0 + p.idx!, m) : new Uint16Array(out, b0 + p.idx!, m), pos = F32('POSITION', n * 3), N = I8('NORMAL', n * 4), SN = I8('_SN', n * 4), C = I8('COLOR_0', n * 4), F = I8('_FX', n * 4), Q = new Int32Array(n * 3), U = new Int32Array(n * 3), Us = new Uint8Array(n * 3), ref = new Int32Array(n); let hi = 0, un_ = 0, last = -1, lastU = -1
    for (let k = 0; k < m; k++) {
      const d = I(); if (d) { idx[k] = last = hi - d; lastU = ref[last]; continue }
      const v = hi++; idx[k] = v; const r = R(); let w: number
      if (r) w = un_ - r
      else { w = un_++; const a = w * 3; if (lastU >= 0) { const b = lastU * 3; for (let c = 0; c < 3; c++) { U[a + c] = U[b + c] + un(P[c]()); Us[a + c] = (Us[b + c] + sn[si++]) & 255 } } else for (let c = 0; c < 3; c++) { U[a + c] = un(P[c]()); Us[a + c] = sn[si++] } }
      const a = v * 3, b = w * 3, e = v * 4, g = last * 4; ref[v] = w; for (let c = 0; c < 3; c++) { Q[a + c] = U[b + c]; pos[a + c] = U[b + c] * k1; SN[e + c] = Us[b + c]; N[e + c] = last < 0 ? nx[ni++] : (N[g + c] + nx[ni++]) & 255 }
      for (let c = 0; c < 4; c++) { C[e + c] = last < 0 ? cx[ci++] : (C[g + c] + cx[ci++]) & 255; F[e + c] = last < 0 ? fx[fi++] : (F[g + c] + fx[fi++]) & 255 } last = v; lastU = w
    }
    for (const [k, len] of p.rest ?? []) { new Uint8Array(out, b0 + p.at[k], len).set(raw.subarray(ri, ri + len)); ri += len }
  }
  return out
}

/** light: each layer is a box of cells. How bright, then how far its colour strays from what it ought to be, then which way it came; each as the step from the cell next door */
export const STEP = { sky: 4, r: 2, tint: 4, dir: 8 }
function light(H: Head, S: (k: string) => Uint8Array): ArrayBuffer {
  const js = new TextEncoder().encode(H.json), hd = JSON.parse(H.json) as { dim: number[]; layers: { n: number[] }[] }, N = hd.dim[0] * hd.dim[1] * hd.dim[2], out = new Uint8Array(4 + js.length + H.bin), R = S('raw'), tint = H.prims as unknown as number[][]; new DataView(out.buffer).setUint32(0, js.length, true); out.set(js, 4); let at = 4 + js.length, r = 0
  const box = (n: number[], step: number, put: (i: number, v: number) => void) => { const m = n[0] * n[1] * n[2], c = n[2]; let q = 0; for (let i = 0, z = 0; i < m; i++) { if (z === 0) q = 0; q += un(R[r++]); put(i, q * step); if (++z === c) z = 0 } }
  const u8 = (v: number) => (v < 0 ? 0 : v > 255 ? 255 : Math.round(v)); box(hd.dim, STEP.sky, (i, v) => { out[at + i] = u8(v) }); at += N
  hd.layers.forEach((l, k) => { const m = l.n[0] * l.n[1] * l.n[2]; if (!m) return; const a = at; box(l.n, STEP.r, (i, v) => { out[a + i] = u8(v) }); for (let c = 0; c < 2; c++) { const g = tint[k][c], b = a + m * (c + 1); box(l.n, STEP.tint, (i, v) => { const w = out[a + i]; out[b + i] = w ? u8(w * g + v) : 0 }) }
    for (let c = 3; c < 6; c++) { const b = a + m * c; box(l.n, STEP.dir, (i, v) => { out[b + i] = (v > 127 ? 127 : v < -127 ? -127 : v) & 255 }) } at += m * 6 })
  return out.buffer
}
