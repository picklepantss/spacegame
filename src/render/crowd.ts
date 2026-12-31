/**
 * A crowd: a lot of people, very few drawings. Everybody of one kind goes to the graphics card in one go, and each of them is a row in a picture made of
 * numbers: where their bones are, what their face is doing, what colour they came in and which hat. They are not puppets of puppets, though. Under the
 * drawing each one is an ordinary actor, with the same gestures, the same feelings and the same bad manners as anybody with a name.
 */
import * as THREE from 'three'
import { ARM, ArmPose, Biped, Reach } from '../characters/actor'
import { Held, Things } from './things'
import type { EyeDef, EyePose } from '../characters/face'
import { LOOP, moulds, Moulds } from '../acting/mouth'
import { CAST, casters } from './shadow'
import { LIGHT_F, PARS_V, U, THIN_F } from './shared'

const BONES = 26, FACE = BONES * 3, EYES = FACE + 24, PAINT = EYES + 12, WIDE = 128, D = Math.PI / 180
const LOOK_V = /* glsl */`
  uniform highp sampler2D uRow; uniform vec3 uEyeP[3]; uniform vec3 uEyeR[3]; uniform vec2 uEyeA[3]; uniform vec4 uMouldC[4];
  attribute vec4 color; attribute vec4 _sn; attribute vec4 tag; attribute vec4 bi; attribute vec4 bw; attribute vec4 uw;
  ${PARS_V}
  vec4 row(int i) { return texelFetch(uRow, ivec2(i, gl_InstanceID), 0); }
  vec3 brow(float s, vec4 b, vec3 r) { float az = s * 1.02, el = b.x + b.y * s + b.z * (0.5 - s * s), e = min(el, 1.18), over = max(el - 1.18, 0.0); vec3 q = vec3(sin(az) * cos(e * 0.72), sin(e), cos(az) * cos(e * 0.80)) * r * 1.05; q.y += over * r.y * 0.40; q.z -= over * r.z * 0.25; return q; }
  /** where this bit of them is, in the world, and which way it faces. False: they aren't wearing it */
  bool stand(vec3 n0, out vec3 W, out vec3 N) {
    int part = int(tag.x + 0.5); vec3 p = position, n = n0;
    if (part == 4) { int m = int(row(${FACE + 21}).z + 0.5); if (((m >> int(tag.z + 0.5)) & 1) == 0) return false; }
    if (part < 2) { vec3 o = p; for (int i = 0; i < 3; i++) { float k = smoothstep(uMouldC[i].w, 0.0, distance(o, uMouldC[i].xyz)); if (k > 0.0) { vec4 v = row(${FACE + 18} + i); p += k * (v.xyz + n * v.w); } } }
    else if (part < 4) { int e = int(tag.z + 0.5); vec4 c = row(${EYES} + e * 4 + 2); vec3 s = vec3(c.z, c.w, 1.0);
      if (part == 2) p = uEyeP[e] + (p - uEyeP[e]) * s;
      else { vec4 b = row(${EYES} + e * 4 + 3); if (b.w < 0.001) return false; vec3 r = uEyeR[e]; float q = uw.x, th = b.w * (0.30 + 0.70 * pow(max(1.0 - q * q, 0.0), 0.42)); vec3 a = brow(q, b, r), t = normalize(brow(q + 0.04, b, r) - brow(q - 0.04, b, r)), o = normalize(vec3(a.xy * 0.35, a.z)), u = normalize(cross(o, t)); o = cross(t, u); n = u * uw.y + o * uw.z; p = (a + (u * uw.y * 1.05 + o * uw.z * 0.85) * th) * s;
        float cy = cos(uEyeA[e].x), sy = sin(uEyeA[e].x), cp = cos(uEyeA[e].y), sp = sin(uEyeA[e].y); mat3 R = mat3(cy, 0.0, -sy, 0.0, 1.0, 0.0, sy, 0.0, cy) * mat3(1.0, 0.0, 0.0, 0.0, cp, sp, 0.0, -sp, cp); p = uEyeP[e] + R * p; n = R * n; } }
    vec4 a = vec4(0.0), b = a, c = a; vec3 g = bw.xyz / (bw.x + bw.y + bw.z); for (int i = 0; i < 3; i++) if (g[i] > 0.0) { int j = int(bi[i] + 0.5) * 3; a += row(j) * g[i]; b += row(j + 1) * g[i]; c += row(j + 2) * g[i]; }
    vec4 q = vec4(p, 1.0); W = vec3(dot(a, q), dot(b, q), dot(c, q)); N = vec3(dot(a.xyz, n), dot(b.xyz, n), dot(c.xyz, n)); if (part == 0) W = swayed(W, uw.x); return true;
  }`
const BODY_V = `varying vec3 vC; varying float vAO; varying vec3 vN; varying vec3 vW; varying vec3 vRest; varying vec4 vU; flat varying ivec4 vT; ${LOOK_V}
  void main() { vec3 W, N; if (!stand(normal, W, N)) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; } int part = int(tag.x + 0.5), slot = int(tag.y + 0.5); vec4 pt = slot > 0 ? row(${PAINT} + slot - 1) : vec4(color.rgb, 0.0); vC = pt.rgb; if (part == 3) vC = mix(row(${PAINT}).rgb * vec3(0.50, 0.44, 0.52), row(${PAINT + 4}).rgb, 0.0);
    vAO = color.a; vN = N; vW = W; vRest = position; vU = uw; vT = ivec4(part, int(tag.z + 0.5), gl_InstanceID, int(pt.w + 0.5)); gl_Position = projectionMatrix * viewMatrix * vec4(W, 1.0); }`
const BODY_F = /* glsl */`
  varying vec3 vC; varying float vAO; varying vec3 vN; varying vec3 vW; varying vec3 vRest; varying vec4 vU; flat varying ivec4 vT;
  uniform highp sampler2D uRow; uniform vec3 uMouth[4]; uniform float uMouthW; ${LIGHT_F}
  const vec3 INK = vec3(0.043, 0.035, 0.063);
  vec4 row(int i) { return texelFetch(uRow, ivec2(i, vT.z), 0); }
  vec3 lit(vec3 base, vec3 N, float ao) {
    if (uStyle > 0.5) return bodyLit(base, N, vW, ao);
    float v = dot(N, uKey) * 0.5 + 0.5; v = mix(v, v * (0.55 + 0.45 * ao), 0.8); vec3 c = cel(base, v); c *= mix(vec3(0.52, 0.47, 0.66), vec3(1.0), smoothstep(0.0, 1.0, ao));
    c = warmed(c, base * mix(vec3(0.80, 0.74, 0.86), vec3(1.0), ao) * mix(0.90, 1.0, band(0.36, v, 0.02)), groundTex(vW + N * 0.25).r * 0.85 * smoothstep(3.4, 1.2, vW.y) * (0.55 + 0.45 * smoothstep(-0.2, 0.6, N.y + 0.3)) + row(${FACE + 21}).y); return c * mix(0.80, 1.0, uPower) * mix(0.30, 1.0, night(vW)); }
  float lid(vec3 l, vec3 p) { float c = cos(l.y), s = sin(l.y); vec3 q = vec3(c * p.x + s * p.y, c * p.y - s * p.x, p.z); float th = l.x + l.z * (0.45 - abs(q.x)); return cos(th) * q.y + sin(th) * q.z; }
  float seg(vec2 p, vec2 a, vec2 b) { vec2 e = b - a, w = p - a; return length(w - e * clamp(dot(w, e) / max(dot(e, e), 1e-7), 0.0, 1.0)); }
  bool over(vec2 p, vec2 a, vec2 b) { return (a.y > p.y) != (b.y > p.y) && p.x < (b.x - a.x) * (p.y - a.y) / ((b.y - a.y) == 0.0 ? 1e-6 : b.y - a.y) + a.x; }
  #define GONE row(127).x
  ${THIN_F}
  void main() { thin();
    vec3 N = normalize(vN), c; if (!gl_FrontFacing) N = -N; int part = vT.x;
    if (part == 2) {
      if (dot(N, cameraPosition - vW) < -0.02 * distance(cameraPosition, vW)) { gl_FragColor = vec4(lit(row(${PAINT}).rgb, -N, vAO), 1.0); return; } // the back of it
      int o = ${EYES} + vT.y * 4; vec4 a = row(o), b = row(o + 1), g = row(o + 2); vec3 p = normalize(vU.xyw), L = vec3(sin(g.x) * cos(g.y), sin(g.y), cos(g.x) * cos(g.y)); float an = acos(clamp(dot(p, L), -1.0, 1.0)), f = fwidth(an) + 0.004; vec3 white = vec3(0.984, 0.957, 0.925);
      c = mix(INK, uStyle > 0.5 ? mix(lit(white, N, 1.0), white * 0.96, 0.45) : lit(white, N, 1.0), smoothstep(a.w - f, a.w + f, an)); if (b.w > 0.02) { vec3 h = normalize(L + vec3(-0.42, 0.46, 0.0) * a.w); float q = acos(clamp(dot(p, h), -1.0, 1.0)); c = mix(c, white, smoothstep(a.w * 0.30 * b.w + f, a.w * 0.30 * b.w - f, q)); }
      float m = max(lid(a.xyz, p), lid(b.xyz, p)), w = fwidth(m) + 0.002; c = mix(c, lit(row(${PAINT}).rgb * 0.96, N, 1.0), smoothstep(-w, w, m)); c = mix(c, edgeOf(c), smoothstep(0.05 + w, 0.05 - w, abs(m)) * step(0.15, p.z));
      float rf = fwidth(vU.z) + 0.0004; c = mix(edgeOf(c), c, smoothstep(0.0065 - rf, 0.0065 + rf, vU.z)); gl_FragColor = vec4(c, 1.0); return;
    }
    vec3 base = vC; if (vT.w > 0) { // what the cloth is printed with
      vec3 q = vRest, two = row(${PAINT + 3}).rgb; float u, k = 0.0; if (vT.w == 1) { u = q.y * 11.0; k = abs(fract(u) - 0.5) - 0.25; k = smoothstep(-fwidth(u), fwidth(u), k); } else if (vT.w == 2) { u = atan(q.x, q.z) * 4.2; k = abs(fract(u) - 0.5) - 0.32; k = smoothstep(-fwidth(u), fwidth(u), k); }
      else if (vT.w == 3) { vec2 s = vec2(atan(q.x, q.z + 0.02) * 2.6, q.y * 11.0); s.x += 0.5 * mod(floor(s.y), 2.0); float r = length(fract(s) - 0.5); k = smoothstep(0.24 + fwidth(r), 0.24 - fwidth(r), r); } else { vec2 s = vec2(atan(q.x, q.z + 0.02) * 2.2, q.y * 9.0), h = abs(fract(s) - 0.5), w = fwidth(s); k = 0.5 * (smoothstep(0.25 - w.x, 0.25 + w.x, h.x) + smoothstep(0.25 - w.y, 0.25 + w.y, h.y)); } base = mix(base, two, k); }
    c = lit(base, N, vAO);
    if (part == 1) { vec3 d = vRest - uMouth[0]; vec2 p = vec2(dot(d, uMouth[1]), dot(d, uMouth[2])) / uMouthW; if (dot(d, uMouth[3]) < 0.0 && abs(p.x) < 1.35 && abs(p.y) < 1.45) {
      vec4 th = row(${FACE + 15}), tg = row(${FACE + 16}), t0 = row(${FACE + 21}); vec2 up = p + vec2(0.0, th.x), dn = p - vec2(0.0, th.y), b = row(${FACE + 14}).zw; float s = 9.0, f = 0.5 * (fwidth(p.x) + fwidth(p.y)); bool i0 = false, i1 = false, i2 = false;
      for (int i = 0; i < ${LOOP / 2}; i++) { vec4 q = row(${FACE} + i); s = min(s, min(seg(p, b, q.xy), seg(p, q.xy, q.zw))); if (over(p, q.xy, b)) i0 = !i0; if (over(p, q.zw, q.xy)) i0 = !i0; if (over(up, q.xy, b)) i1 = !i1; if (over(up, q.zw, q.xy)) i1 = !i1; if (over(dn, q.xy, b)) i2 = !i2; if (over(dn, q.zw, q.xy)) i2 = !i2; b = q.zw; }
      float ink = smoothstep(0.056 + f, 0.056 - f, s); if (t0.x > 0.1) { vec4 k0 = row(${FACE + 17}), k1 = row(${FACE + 22}), k2 = row(${FACE + 23}); float t = min(min(seg(p, k0.xy, k0.zw), seg(p, k0.zw, k1.xy)), min(seg(p, k1.zw, k2.xy), seg(p, k2.xy, k2.zw))); ink = max(ink, smoothstep(0.045 + f, 0.045 - f, t)); }
      if (i0) { c = vec3(0.31, 0.086, 0.133); vec2 q = (p - tg.xy) / max(tg.zw, vec2(0.001)); float r = length(q); c = mix(c, vec3(0.886, 0.380, 0.424), smoothstep(1.0 + fwidth(r), 1.0 - fwidth(r), r) * step(0.01, tg.w)); vec3 tooth = vec3(0.984, 0.957, 0.925); if (th.x > 0.01 && !i1) c = tooth; if (th.y > 0.01 && !i2) c = tooth;
        if (th.z > 0.01) { float e = abs(fract(p.x * 3.6 + 0.5) - 0.5) / 3.6, h = abs(p.y - th.w), l = max(smoothstep(0.020 + f, 0.020 - f, e), smoothstep(0.020 + f, 0.020 - f, h)); c = mix(c, mix(tooth, vec3(0.30, 0.25, 0.30), l * 0.75), step(0.5, th.z)); } }
      c = mix(c, INK, ink); } }
    gl_FragColor = vec4(c, 1.0);
  }`
const INK_V = `varying float vR; varying float vGone; varying vec3 vInk; ${LOOK_V}
  void main() { vec3 W, N; vR = 1.0; vGone = row(127).x; if (tag.w < 0.5 || !stand(_sn.xyz, W, N)) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; } vec4 mv = viewMatrix * vec4(W, 1.0); float d = max(-mv.z, 0.1), k = tag.w / 127.5; if (int(tag.x + 0.5) == 2) vR = uw.z; vec3 n = normalize(mat3(viewMatrix) * N); float t = inkPx(d) * d * uInk.z * k * pen(uPenP, n, d); int sl = int(tag.x + 0.5) == 2 ? 1 : int(tag.y + 0.5); vec4 of = sl > 0 ? row(${PAINT} + sl - 1) : vec4(color.rgb, 0.0); if (of.w > 0.5) of.rgb = min(of.rgb, row(${PAINT + 3}).rgb); vInk = inked(uPenP, of.rgb); if (t < 1e-6) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; } if (int(tag.x + 0.5) == 2) t *= smoothstep(0.009, 0.016, uw.z); /* after, not before: a corner sent away on its own drags a black slab behind it */ mv.xyz += n * t; mv.z -= t * 0.4; gl_Position = projectionMatrix * mv; }`
const INK_F = `varying float vR; varying float vGone; varying vec3 vInk;
  #define GONE vGone
  ${THIN_F} void main() { thin(); if (vR < 0.010) discard; gl_FragColor = vec4(vInk, 1.0); }`
const CAST_V = `${LOOK_V} void main() { vec3 W, N; if (tag.x > 1.5 && tag.x < 3.5 || row(${FACE + 21}).w > 0.5 || !stand(normal, W, N)) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; } gl_Position = projectionMatrix * viewMatrix * vec4(W, 1.0); }`

/** the colours they came in, and what they put on this morning */
export interface Outfit { skin: string; shade: string; top: string; trim: string; hat: string; hat2: string; shoes: string; /** 0 plain 1 hoops 2 stripes 3 spots 4 checks */ print?: number; wear?: string[]; /** how big, and how big for their size the head is */ scale?: number; head?: number; /** one big eye instead of two */ one?: boolean }
const rgb = (h: string) => { const n = parseInt(h.slice(1), 16); return [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255] as const }

/** one species: its body, once */
export class Kind {
  geo = new THREE.InstancedBufferGeometry(); line = new THREE.InstancedBufferGeometry(); proto = new Biped(); names: string[] = []; up: number[] = []; worn: string[] = []; eyes: EyeDef[] = []; tris = 0
  /** how far the bottom is below the hips */ under = 0.1; /** how much arm they've got */ arm = 0.4; /** a skirt instead of legs: it folds when they sit */ skirt = false
  row!: THREE.DataTexture; room = 0; n = 0; mesh!: THREE.Mesh; ink!: THREE.Mesh; cast!: THREE.Mesh; private uni!: Record<string, THREE.IUniform>; data = new Float32Array(0)
  constructor(public name: string) {}
  async load() {
    await this.proto.load('x_' + this.name); const s = this.proto.model, M = this.proto.meta as any, all: THREE.SkinnedMesh[] = []; s.traverse(o => { const m = o as THREE.SkinnedMesh; if (m.isSkinnedMesh && m.name !== 'hull' && m.name !== 'mouth') all.push(m) }); this.names = all[0].skeleton.bones.map(b => b.name); this.up = all[0].skeleton.bones.map(b => this.names.indexOf(b.parent!.name)); this.eyes = M.eyes
    const P: number[] = [], N: number[] = [], S: number[] = [], C: number[] = [], T: number[] = [], B: number[] = [], W: number[] = [], X: number[] = [], I: number[] = [], /** the backs of the eyes: painted, never outlined */ J: number[] = [], rest = this.proto.rest
    for (const m of all) { // what they are, and then everything they own
      const g = m.geometry, a = (k: string) => g.getAttribute(k), p = a('position'), n = a('normal'), q = a('_sn'), c = a('color'), f = a('_fx'), j = a('skinIndex'), w = a('skinWeight'), at = P.length / 3, worn = /^acc_(.*)/.exec(m.name)?.[1]; if (worn) this.worn.push(worn)
      for (let i = 0; i < p.count; i++) { const code = Math.round(f.getX(i) * 255), k = [0, 1, 2, 3].map(z => [j.getComponent(i, z), w.getComponent(i, z)]).sort((x, y) => y[1] - x[1]).slice(0, 3), t = k.reduce((z, y) => z + y[1], 0) || 1
        P.push(p.getX(i), p.getY(i), p.getZ(i)); N.push(n.getX(i), n.getY(i), n.getZ(i), 0); S.push(q.getX(i), q.getY(i), q.getZ(i), 0); C.push(c.getX(i), c.getY(i), c.getZ(i), c.getW(i)); T.push(worn ? 4 : code >> 4, code & 15, worn ? this.worn.length - 1 : 0, Math.round(f.getW(i) * 255)); B.push(k[0][0], k[1][0], k[2][0], 0); W.push(k[0][1] / t, k[1][1] / t, k[2][1] / t, 0); X.push(worn ? 0 : f.getY(i), 0, 0, 0) }
      const x = g.index!; for (let i = 0; i < x.count; i++) I.push(at + x.getX(i))
    }
    { const h = this.names.indexOf('hips'), s = this.names.indexOf('spine'); let lo = 9; for (let i = 0; i < T.length / 4; i++) if (T[i * 4] < 2 && (B[i * 4] === h || B[i * 4] === s) && W[i * 4] > 0.55) lo = Math.min(lo, P[i * 3 + 1]); this.under = Math.max(0.02, rest.hips.y - lo); this.arm = rest.armL ? rest.armL.distanceTo(rest.foreL) + rest.foreL.distanceTo(rest.handL) : 0.4; this.skirt = this.name === 'shell' }
    this.eyes.forEach((e, k) => { // half a ball each, joined up with every other point left out, and a brow
      const at = P.length / 3, b = this.names.indexOf(e.bone), O = rest[e.bone], R = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(-e.pitch * D, e.yaw * D, 0, 'YXZ')), v = new THREE.Vector3(), u = new THREE.Vector3(), id: number[] = []
      for (let y = 0; y <= 20; y += 2) for (let x = 0; x <= 28; x += 2) { const ph = (x / 28) * Math.PI * 2, th = (y / 20) * Math.PI; u.set(-Math.cos(ph) * Math.sin(th), Math.cos(th), Math.sin(ph) * Math.sin(th)); const rim = e.rim ? e.rim[y * 29 + x] / 1000 : 1
        v.set(u.x * e.r[0], u.y * e.r[1], u.z * e.r[2]).applyMatrix4(R).add(O); P.push(v.x + e.pos[0], v.y + e.pos[1], v.z + e.pos[2]); v.set(u.x / e.r[0], u.y / e.r[1], u.z / e.r[2]).normalize().applyMatrix4(R); N.push(v.x, v.y, v.z, 0); S.push(v.x, v.y, v.z, 0); C.push(1, 1, 1, 1); T.push(2, 0, k, 140); B.push(b, 0, 0, 0); W.push(1, 0, 0, 0); X.push(u.x, u.y, rim, u.z); id.push(rim > -0.004 ? 1 : 0) }
      for (let y = 0; y < 10; y++) for (let x = 0; x < 14; x++) { const a = y * 15 + x + 1, b2 = a - 1, c = b2 + 15, d = c + 1; if (y > 0 && (id[a] || id[b2] || id[d])) { I.push(at + a, at + b2, at + d); J.push(at + a, at + d, at + b2) } if (y < 9 && (id[b2] || id[c] || id[d])) { I.push(at + b2, at + c, at + d); J.push(at + b2, at + d, at + c) } }
      const f = P.length / 3, A = 8; for (let i = 0; i <= A; i++) for (let j = 0; j < 4; j++) { const a = (j / 4) * Math.PI * 2; P.push(O.x + e.pos[0], O.y + e.pos[1], O.z + e.pos[2]); N.push(0, 0, 1, 0); S.push(0, 0, 1, 0); C.push(1, 1, 1, 1); T.push(3, 0, k, 120); B.push(b, 0, 0, 0); W.push(1, 0, 0, 0); X.push((i / A) * 2 - 1, Math.sin(a), Math.cos(a), 0) }
      for (let i = 0; i < A; i++) for (let j = 0; j < 4; j++) { const p = f + i * 4 + j, q = f + i * 4 + ((j + 1) % 4); I.push(p, p + 4, q, q, p + 4, q + 4) }
    })
    const G = this.geo; G.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); const i8 = (a: number[]) => new THREE.BufferAttribute(Int8Array.from(a, v => Math.round(v * 127)), 4, true), u8 = (a: number[], n: boolean) => new THREE.BufferAttribute(Uint8Array.from(a, v => Math.round(n ? v * 255 : v)), 4, n)
    G.setAttribute('normal', i8(N)); G.setAttribute('_sn', i8(S)); G.setAttribute('color', u8(C, true)); G.setAttribute('tag', u8(T, false)); G.setAttribute('bi', u8(B, false)); G.setAttribute('bw', u8(W, true)); G.setAttribute('uw', new THREE.Float32BufferAttribute(X, 4)); G.setIndex(I.concat(J)); G.instanceCount = 0; this.tris = I.length / 3; const H = this.line; for (const k in G.attributes) H.setAttribute(k, G.attributes[k]); H.setIndex(I); H.instanceCount = 0
    const V3 = (a: number[]) => new THREE.Vector3().fromArray(a), pad = <T,>(a: T[], z: T) => [...a, z, z, z].slice(0, 3), mo = M.mouthAt, mould = (this.proto.bodyMat.uniforms as any).uMouldC.value
    this.uni = { ...U, uRow: { value: null }, uEyeP: { value: pad(this.eyes.map(e => rest[e.bone].clone().add(V3(e.pos))), V3([0, 0, 0])) }, uEyeR: { value: pad(this.eyes.map(e => V3(e.r)), V3([1, 1, 1])) }, uEyeA: { value: pad(this.eyes.map(e => new THREE.Vector2(e.yaw * D, -e.pitch * D)), new THREE.Vector2()) }, uMouldC: { value: mould }, uMouth: { value: mo ? mo.slice(0, 4).map(V3) : [0, 1, 2, 3].map(() => V3([0, -9, 0])) }, uMouthW: { value: mo ? mo[4] : 1 } }
    const mk = (o: THREE.ShaderMaterialParameters, g = H) => { const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ defines: { ACTOR: 1 }, uniforms: this.uni, ...o })); m.frustumCulled = false; return m }
    this.mesh = mk({ vertexShader: BODY_V, fragmentShader: BODY_F, name: 'crowd' }, G); this.ink = mk({ vertexShader: INK_V, fragmentShader: INK_F, side: THREE.BackSide, name: 'crowd-ink' }); this.ink.renderOrder = 1; this.cast = mk({ vertexShader: CAST_V, fragmentShader: 'void main() { gl_FragColor = vec4(1.0); }', side: THREE.DoubleSide, name: 'crowd-shadow' }); this.cast.layers.set(CAST); this.fit(4); return this
  }
  /** a longer list */
  fit(n: number) { if (n <= this.room) return; this.room = Math.max(n, this.room * 2); this.row?.dispose(); this.data = new Float32Array(WIDE * this.room * 4); const t = (this.row = new THREE.DataTexture(this.data, WIDE, this.room, THREE.RGBAFormat, THREE.FloatType)); t.magFilter = t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; this.uni.uRow.value = t }
}
const kinds = new Map<string, Promise<Kind>>(); export const kindOf = (name: string) => { let k = kinds.get(name); if (!k) kinds.set(name, (k = new Kind(name).load())); return k }

/** the numbers of one eye, worked out the way a modelled one would be, and written down instead of built */
class Drawn {
  side: number; open = 1; far = false; warm = 0; /** how big it is next to how it was drawn. 0: hasn't got one */ size = 1
  constructor(public d: EyeDef, solo: boolean, private o: Float32Array, private at: number) { this.side = solo ? 0 : Math.abs(d.pos[0]) < 0.01 && !/^ant/.test(d.bone) ? 0 : Math.sign(d.pos[0]) || (/R$/.test(d.bone) ? -1 : 1) }
  pose(p: EyePose, blink = 0) {
    const L = THREE.MathUtils.lerp, o = (this.open = THREE.MathUtils.clamp(p.open, 0, 1.15) * (1 - blink)), l = Math.max(0, p.low), s = this.side, x = this.d.r[0], lo0 = -74.5 + 67.6 * Math.min(l, 1) + Math.max(0, l - 1) * 40, shut = Math.max(-46, lo0), lo = o < 0.5 ? L(shut, lo0, o / 0.5) : lo0, up = Math.max(lo - 1, o > 0.5 ? 90 * o - 12 : L(shut, 33, o / 0.5)), closing = Math.min(1, o * 1.6), roll = s ? p.knit * 24 * s : 0, bend = p.bow * 30 + (s ? 0 : p.knit * 34), A = this.o, a = this.at
    const on = up < 76 || Math.abs(roll) > 3 || bend > 4; A[a] = on ? -up * D : -Math.PI / 2; A[a + 1] = on ? roll * D * closing : 0; A[a + 2] = on ? bend * D * closing : 0; A[a + 3] = this.d.pupil * Math.max(0.06, p.pupil); A[a + 4] = lo > -73 ? (180 - lo) * D : -Math.PI / 2; A[a + 5] = lo > -73 ? roll * 0.25 * D * closing : 0; A[a + 6] = 0; A[a + 7] = p.glint
    A[a + 10] = this.size * (1 + p.wide * 0.16); A[a + 11] = this.size * (1 + p.tall * 0.24 + p.wide * 0.06); const near = Math.min(78, Math.max(up + 9, 40)); A[a + 12] = (L(near, 74, 0.35) + p.brow * (s ? 34 : 22)) * D; A[a + 13] = (s ? p.knit * 27 * s : 0) * D; A[a + 14] = (p.arch * 22 - (s ? 0 : p.knit * 40)) * D; A[a + 15] = p.browOn > 0.3 && this.size > 0 ? Math.min(0.021, x * 0.17) * Math.min(1, 0.45 + p.browOn * 0.6) : 0
  }
  look(yaw: number, pitch: number) { this.o[this.at + 8] = THREE.MathUtils.clamp(yaw, -0.95, 0.95); this.o[this.at + 9] = THREE.MathUtils.clamp(pitch, -0.75, 0.75) }
}
/** drawn lying in a hand, not standing on a table */
const CUPS = new Set(['mug', 'glass'])
const M = new THREE.Matrix4(), M2 = new THREE.Matrix4(), G4 = new THREE.Matrix4(), P3 = new THREE.Vector3(), S3 = new THREE.Vector3(), Q4 = new THREE.Quaternion(), E3 = new THREE.Euler()

/** one person in a crowd */
export class Extra extends Biped {
  /** everything the graphics card needs to know, except where they're standing */ private now: Float32Array; private local: Float32Array; private list: THREE.Bone[]; private lips: any; private cheeks: Moulds; size = 1; private big = 1; shown = true; /** nobody downstairs should have to stand in their shadow */ shade = true; private owed = 0; private turnIn = Math.floor(Math.random() * 6); /** how much of the time they get */ every = 1
  /** what they've made up their mind to do, just before their body does it */ before: ((dt: number) => void) | null = null; /** in their hands */ held: Held[] = []
  /** the other pair, for people with a pair to spare */ low: { L: ArmPose; R: ArmPose } = { L: ARM(24, 15, 74, 0.55), R: ARM(24, 15, 74, 0.55) }; lowReach: Reach = {}; private squat = 1
  constructor(public kind: Kind, public outfit: Outfit) {
    super(); const k = kind, B: THREE.Bone[] = (this.list = k.names.map(n => { const b = new THREE.Bone(); b.name = n; this.bones[n] = b; return b })); this.rest = k.proto.rest; this.meta = k.proto.meta; this.model = new THREE.Group(); this.root.add(this.model)
    B.forEach((b, i) => { const p = k.up[i]; b.position.copy(this.rest[b.name]); if (p >= 0) { b.position.sub(this.rest[k.names[p]]); B[p].add(b) } else this.model.add(b) })
    this.now = new Float32Array((WIDE - FACE) * 4); this.local = new Float32Array(B.length * 12); this.eyes = k.eyes.map((d, i) => new Drawn(d, k.eyes.length === 1, this.now, (EYES - FACE + i * 4) * 4)) as any
    const v2 = () => new THREE.Vector2(), v4 = () => new THREE.Vector4(); this.lips = { uLoop: { value: this.now.subarray(0, LOOP * 2) }, uTeeth: { value: v4() }, uTongue: { value: v4() }, uDim: { value: 0 }, uTick: { value: [0, 1, 2, 3, 4, 5].map(v2) } }; this.mouthMat = { uniforms: this.lips } as any; const c = (this.cheeks = moulds()); c.uMouldC = (k.proto.bodyMat.uniforms as any).uMouldC; this.bodyMat = { uniforms: { uWarm: { value: 0 } } } as any; this.face.like(k.proto.face, c)
    this.act.like(k.proto.act); this.ready(); this.paint(outfit); this.time = Math.random() * 100
  }
  paint(o: Outfit) {
    this.outfit = o; this.size = o.scale ?? 1; this.big = o.head ?? 1; this.root.scale.setScalar(this.size); (this.eyes as unknown as Drawn[]).forEach((e, i) => { e.size = o.one ? (i ? 0 : 1.42) : 1 }); const w = this.now, at = (PAINT - FACE) * 4, cs = [o.skin, o.shade, o.top, o.trim, o.hat, o.hat2, o.shoes]; cs.forEach((c, i) => { w.set(rgb(c), at + i * 4); w[at + i * 4 + 3] = i === 2 ? o.print ?? 0 : 0 }); let m = 0; for (const n of o.wear ?? []) { const i = this.kind.worn.indexOf(n); if (i >= 0) m |= 1 << i } w[21 * 4 + 2] = m
  }
  update(dt: number) {
    this.before?.(dt); super.update(dt); if (!this.rest.barmL) return; const t = this.time, m = Math.min(1, this.speed)
    for (const [i, s] of [[0, 'L'], [1, 'R']] as const) { const p = this.low[s], q = Math.sin(this.phase * Math.PI * 2 + i * Math.PI) * 26 * m, talk = this.talking > 0 ? Math.sin(t * 6.3 + i * 2) * 15 : 0; this.arm(i, s, { ...p, swing: p.swing + q + talk + Math.sin(t * 0.9 + i * 1.9) * 2, bend: p.bend + talk * 0.6 }, 'b', this.lowReach) }
  }
  /** onto something this high, in real metres. 0: on their feet */
  perch(top: number, o: { knee?: number; spread?: number; swing?: number; back?: number } = {}) {
    const r = this.rest, k = this.kind; this.squat = 1; if (top <= 0) { this.sit = 0; return this } this.sit = 1; const h = top / this.size + (k.skirt ? 0.15 : k.under * 0.86), S = this.seat; S.h = h; S.z = o.back ?? 0; S.knee = o.knee ?? 0; S.spread = o.spread ?? 0.07; S.swing = o.swing ?? 0
    if (r.legL) S.feet = Math.max(0, h + r.legL.y - r.hips.y - r.shinL.distanceTo(r.footL) * 0.97 - r.footL.y); if (k.skirt) this.squat = h / r.hips.y; return this
  }
  /** where their shoulders are when they're sitting like that, in their own measurements */ get chestY() { const r = this.rest; return (this.sit > 0.5 ? this.seat.h : r.hips.y) + r.chest.y - r.hips.y }
  wears(n: string, on = true) { const w = (this.outfit.wear ?? []).filter(x => x !== n); this.outfit.wear = on ? [...w, n] : w; this.paint(this.outfit) }
  /** time passes; how often anybody checks depends on how far away they are */
  tick(dt: number) { this.owed += dt; if (++this.turnIn < this.every) return false; this.turnIn = 0; const d = Math.min(0.12, this.owed); this.owed = 0; this.update(d); this.settle(); return true }
  /** bones, relative to where they stand */
  private settle() {
    const L = this.local, B = this.list, K = this.kind, q0 = 1 + (this.squat - 1) * this.sit; this.model.updateMatrix(); const base = this.model.matrix.elements
    for (let i = 0; i < B.length; i++) {
      const b = B[i], q = b.quaternion, s = b.scale, p = b.position, x2 = q.x + q.x, y2 = q.y + q.y, z2 = q.z + q.z, xx = q.x * x2, xy = q.x * y2, xz = q.x * z2, yy = q.y * y2, yz = q.y * z2, zz = q.z * z2, wx = q.w * x2, wy = q.w * y2, wz = q.w * z2, h = b.name === 'head' ? this.big : 1, sx = s.x * h, sy = s.y * h * (q0 === 1 ? 1 : b.name === 'hips' ? q0 : b.name === 'spine' ? 1 / q0 : 1), sz = s.z * h
      const a0 = (1 - yy - zz) * sx, a1 = (xy + wz) * sx, a2 = (xz - wy) * sx, b0 = (xy - wz) * sy, b1 = (1 - xx - zz) * sy, b2 = (yz + wx) * sy, c0 = (xz + wy) * sz, c1 = (yz - wx) * sz, c2 = (1 - xx - yy) * sz, o = i * 12, u = K.up[i], m = u >= 0 ? L : null, k = u * 12
      for (let r = 0; r < 3; r++) { const e0 = m ? m[k + r * 4] : base[r], e1 = m ? m[k + r * 4 + 1] : base[4 + r], e2 = m ? m[k + r * 4 + 2] : base[8 + r], e3 = m ? m[k + r * 4 + 3] : base[12 + r]; L[o + r * 4] = e0 * a0 + e1 * a1 + e2 * a2; L[o + r * 4 + 1] = e0 * b0 + e1 * b1 + e2 * b2; L[o + r * 4 + 2] = e0 * c0 + e1 * c1 + e2 * c2; L[o + r * 4 + 3] = e0 * p.x + e1 * p.y + e2 * p.z + e3 }
    }
    const w = this.now, u = this.lips, T = u.uTick.value as THREE.Vector2[], V = this.cheeks.uMouldV.value as THREE.Vector4[]; (u.uTeeth.value as THREE.Vector4).toArray(w, 15 * 4); (u.uTongue.value as THREE.Vector4).toArray(w, 16 * 4); T[0].toArray(w, 17 * 4); T[1].toArray(w, 17 * 4 + 2); T[2].toArray(w, 22 * 4); T[3].toArray(w, 22 * 4 + 2); T[4].toArray(w, 23 * 4); T[5].toArray(w, 23 * 4 + 2); for (let i = 0; i < 3; i++) V[i].toArray(w, (18 + i) * 4); w[21 * 4] = u.uDim.value; w[21 * 4 + 1] = this.bodyMat.uniforms.uWarm.value
  }
  /** onto their row, wherever the floor has taken them */
  write(out: Float32Array, r: number) {
    this.root.updateWorldMatrix(true, false); const W = this.root.matrixWorld.elements, L = this.local, R = this.rest, N = this.kind.names, o = r * WIDE * 4
    for (let i = 0; i < N.length; i++) { const k = i * 12, t = R[N[i]], q = o + k; const x = L[k + 3] - (L[k] * t.x + L[k + 1] * t.y + L[k + 2] * t.z), y = L[k + 7] - (L[k + 4] * t.x + L[k + 5] * t.y + L[k + 6] * t.z), z = L[k + 11] - (L[k + 8] * t.x + L[k + 9] * t.y + L[k + 10] * t.z)
      for (let j = 0; j < 3; j++) { const a = W[j], b = W[4 + j], c = W[8 + j], n = q + j * 4; out[n] = a * L[k] + b * L[k + 4] + c * L[k + 8]; out[n + 1] = a * L[k + 1] + b * L[k + 5] + c * L[k + 9]; out[n + 2] = a * L[k + 2] + b * L[k + 6] + c * L[k + 10]; out[n + 3] = a * x + b * y + c * z + W[12 + j] } }
    this.now[21 * 4 + 3] = this.shade ? 0 : 1; this.now[(127 - FACE) * 4] = this.gone; out.set(this.now, o + FACE * 4)
  }
  /** where something they're holding has got to. Call it once they've been written down */
  grip(h: Held, M: THREE.Matrix4) {
    const L = this.local, k = this.kind.names.indexOf(h.on) * 12, z = Math.pow(this.size, -0.75) * (h.size ?? 1); if (k < 0) return null; G4.set(L[k], L[k + 1], L[k + 2], L[k + 3], L[k + 4], L[k + 5], L[k + 6], L[k + 7], L[k + 8], L[k + 9], L[k + 10], L[k + 11], 0, 0, 0, 1); M.multiplyMatrices(this.root.matrixWorld, G4)
    if (h.level) { P3.set(...(h.at ?? [0, -0.05, 0])).applyMatrix4(M); const e = this.root.matrixWorld.elements, s = Math.hypot(e[0], e[1], e[2]) * z, c = e[0] / Math.hypot(e[0], e[2]), n = -e[2] / Math.hypot(e[0], e[2]); return CUPS.has(h.what) ? M.set(c * s, -n * s, 0, P3.x, 0, 0, s, P3.y, -n * s, -c * s, 0, P3.z, 0, 0, 0, 1) : M.set(c * s, 0, n * s, P3.x, 0, s, 0, P3.y, -n * s, 0, c * s, P3.z, 0, 0, 0, 1) }
    G4.compose(P3.set(...(h.at ?? [0, 0, 0])), Q4.setFromEuler(E3.set(...(h.turn ?? [0, 0, 0]))), S3.setScalar(z)); return M.multiply(G4)
  }
}
const ball = new THREE.Sphere(), see = new THREE.Frustum()

/** everybody in one place who isn't somebody */
export class Crowd {
  g = new THREE.Group(); things = new Things(); all: Extra[] = []; private in = new Set<Kind>(); private c = new THREE.Vector3(); busy = 0; /** and anything that's been put down */ laid = new Set<(t: Things) => void>()
  constructor() { this.g.name = 'crowd'; this.g.add(this.things.g) }
  async invite(kind: string, o: Outfit) { const k = await kindOf(kind), e = new Extra(k, o); this.join(e); return e }
  join(e: Extra) { this.all.push(e); if (!this.in.has(e.kind)) { this.in.add(e.kind); this.g.add(e.kind.mesh, e.kind.ink) } return e }
  leave(e: Extra) { this.all = this.all.filter(x => x !== e) }
  /** back on stage: a species is only drawn in one place at a time */ arrive() { for (const k of this.in) this.g.add(k.mesh, k.ink) }
  go() { for (const k of this.in) k.cast.removeFromParent() }
  private look(cam: THREE.PerspectiveCamera) { cam.updateMatrixWorld(); see.setFromProjectionMatrix(M.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)) }
  private seen(e: Extra, d: number) { this.c.y += 0.8 * e.size; ball.set(this.c, 1.5 * e.size); return d < this.far && see.intersectsSphere(ball) } /** further off than this, there's nobody in */ far = 60
  /** near ones move every frame; the rest take turns. Whoever is out of sight only keeps their place in the conversation */
  step(dt: number, cam: THREE.PerspectiveCamera) { this.look(cam); this.busy = 0; for (const e of this.all) { if (!e.shown) continue; const d = e.root.getWorldPosition(this.c).distanceTo(cam.position); e.every = !this.seen(e, d) ? 8 : d < 7 ? 1 : d < 15 ? 2 : d < 26 ? 3 : 5; if (e.tick(dt)) this.busy++ } }
  /** write down whoever can be seen, and hand the list over */
  draw(cam: THREE.PerspectiveCamera, shade = true) {
    this.look(cam); for (const k of this.in) k.n = 0; const list: Extra[] = []; for (const e of this.all) if (e.shown && this.seen(e, e.root.getWorldPosition(this.c).distanceTo(cam.position))) { list.push(e); e.kind.n++ }
    for (const k of this.in) { k.fit(k.n); k.n = 0 } this.things.begin(); for (const e of list) { e.write(e.kind.data, e.kind.n++); if (e.gone < 0.5) for (const h of e.held) { const m = e.grip(h, M2); if (m) this.things.put(h.what, m) } } for (const f of this.laid) f(this.things); this.things.end()
    for (const k of this.in) { k.geo.instanceCount = k.line.instanceCount = k.n; k.mesh.visible = k.ink.visible = k.n > 0; if (k.n) k.row.needsUpdate = true; if (shade && k.n) casters.add(k.cast); else k.cast.removeFromParent() }
  }
}
