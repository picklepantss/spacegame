/** Holds one face together: takes the plain mood, the feeling laid over it, talking and blinking, and poses eyes, mouth, cheeks and jaw. */
import * as THREE from 'three'
import { clamp, damp, lerp, rad, rnd, sat, smooth } from '../core/math'
import { EYE, EyePose } from '../characters/face'
import type { Actor } from '../characters/actor'
import { CALM, Emotion, Expression, EXPRESSIONS, Feel, FEEL_KEYS, look, Look } from './expressions'
import { mixMouth, Mouth, MouthShape, MOUTH_KEYS, Moulds, setMouth, SHAPES } from './mouth'

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z)
/** how quickly each part answers, and how far it overshoots before it settles: eyes first, brows close behind, cheeks and body last */
const SNAP: Partial<Record<keyof Feel, [number, number]>> = { open: [30, 0.62], openA: [26, 0.7], low: [24, 0.7], lowA: [24, 0.7], pupil: [22, 0.55], wide: [30, 0.38], tall: [30, 0.36], brow: [23, 0.48], browA: [21, 0.5], knit: [21, 0.6], knitA: [21, 0.6], arch: [21, 0.6], jaw: [24, 0.42], sq: [24, 0.32], puff: [18, 0.45], puffA: [18, 0.45], headP: [11, 0.6], headR: [10, 0.6], headY: [11, 0.65], shrug: [15, 0.55], perk: [15, 0.3], glint: [14, 1], blink: [12, 1], dart: [12, 1], shake: [12, 1], puffing: [8, 1] }
/** mouth shapes for speech, laid over whatever the mouth was already doing */
const SPEAK: Partial<MouthShape>[] = [{ open: 0.52, w: 0.52, round: 0.8, teeth: 0.13, tongue: 0.2 }, { open: 0.30, w: 0.64, round: 0.8, teeth: 0.18, tongue: 0.08 }, { open: 0.44, w: 0.28, round: 1, teeth: 0, tongue: 0.12 }, { open: 0, w: 0.36, round: 0 }, { open: 0.42, w: 0.44, round: 0.9, teeth: 0.12, tongue: 0.18 }, { open: 0.64, w: 0.62, round: 0.75, teeth: 0.17, tongue: 0.26 }, { open: 0.16, w: 0.48, round: 0.7, teeth: 0.12 }]

export class FaceRig {
  /** what is being felt, and how strongly */
  emotion: Emotion = 'neutral'; amount = 0; own: Partial<Record<Emotion, Partial<Expression>>> = {}
  /** the numbers on screen right now */
  now: Feel = { ...CALM }; private v: Feel = FEEL_KEYS.reduce((o, k) => { o[k] = 0; return o }, {} as Feel); m: MouthShape = { ...SHAPES.smile }
  /** a mouth with something in it does what eating needs, whatever the rest of the face is feeling */ mouthful: Mouth | null = null
  /** how shut the eyes are this instant, for faces drawn some other way */ shut = 0; get gx() { return this.lx } get gy() { return this.ly }
  /** a loud voice opens wider */ volume = 1; /** set to pose the whole thing by hand (the studio does) */ over: Partial<Feel> | null = null
  private from: Look | null = null; private to: Look | null = null; private k = 0; private want = 0; private left = Infinity; private speed = 1; private snap = 1
  private blinkT = rnd(1, 4); private blink = 0; private slow = 0.17; private flap = 0; private say: Partial<MouthShape> | null = null; private sayK = 0; private lx = 0; private ly = 0; private sacT = 0; private sacX = 0; private sacY = 0; private mould: Moulds | null = null; private size = 0.1; private t = rnd(50); private wink = 0; private winkS = 1
  constructor(private a: Actor) {}

  /** feel something, for a while or until told otherwise */
  feel(e: Emotion, amount = 1, secs = Infinity) {
    this.to = look(e, amount, this.own); this.emotion = e; this.amount = amount; this.left = secs; this.want = 1; const x = { ...EXPRESSIONS[e], ...this.own[e] } as Expression; this.speed = 0.22 / (x.t ?? 0.22); this.snap = 0
  }
  /** let it pass */
  calm(speed = 1) { this.want = 0; this.left = Infinity; this.speed = speed; this.emotion = 'neutral'; this.amount = 0 }
  blinkNow(secs = 0.17) { this.blink = 1; this.slow = secs; this.blinkT = rnd(1.2, 4) }
  winkNow(side = 1) { this.wink = 1; this.winkS = side }

  /** no cheeks to speak of */ stiff() { this.mould = null }
  /** same species, same cheeks */ like(o: FaceRig, u: Moulds) { this.mould = o.mould ? u : null; this.size = o.size }
  /** find the cheeks and the chin from the shape of the head, so every species can puff and gape */
  fit(mouth: THREE.SkinnedMesh, body: THREE.SkinnedMesh | null, u: Moulds) {
    const P = mouth.geometry.getAttribute('position'), n = P.count, c = V(), b = new THREE.Box3(), p = V(); for (let i = 0; i < n; i++) { p.fromBufferAttribute(P, i); b.expandByPoint(p); c.add(p) } c.divideScalar(n); const w = b.max.x - b.min.x, h = Math.hypot(b.max.y - b.min.y, b.max.z - b.min.z) * 0.98, s = this.a.meta.mouthScale ?? 1, W = w / s; this.mould = u; this.size = W
    const front = (x: number, y: number) => { let z = c.z - W * 0.25; if (body) { const Q = body.geometry.getAttribute('position'); let d = 1e9; for (let i = 0; i < Q.count; i++) { if (Q.getZ(i) < 0) continue; const e = (Q.getX(i) - x) ** 2 + (Q.getY(i) - y) ** 2; if (e < d) { d = e; z = Q.getZ(i) } } } return z }
    const C = u.uMouldC.value as THREE.Vector4[], m = this.a.meta.cheeks ?? {}, cx = m.x ?? 0.56, cy = m.y ?? 0.06, r = (m.r ?? 0.52) * W; for (const [i, g] of [[0, 1], [1, -1]] as const) { const x = c.x + g * cx * W, y = c.y + cy * W; C[i].set(x, y, front(x, y), r) } C[2].set(c.x, c.y - (m.jy ?? 0.42) * W, c.z - 0.05 * W, (m.jr ?? 0.85) * W); C[3].set(c.x, c.y, c.z, 0); return [w, h] as const
  }

  update(dt: number) {
    const a = this.a, d = this.a.mood; this.t += dt; this.left -= dt; if (this.left < 0) this.calm(0.6)
    this.k = damp(this.k, this.want, (this.want ? 16 : 6) * Math.max(0.35, this.speed), dt); if (this.k < 0.002 && !this.want) this.to = null; this.snap += dt
    // --- where every number would like to be
    const w = this.to ? this.k : 0, T = this.to?.f, L = Math.min(1.5, Math.max(0.35, this.speed)), O = this.over; const n = this.now
    for (const q of FEEL_KEYS) {
      const base = q === 'open' ? d.open : q === 'low' ? d.low : CALM[q]; let to = T ? lerp(base, T[q], w) : base; if (O && O[q] !== undefined) to = O[q]!; if (q === 'puff' && this.mouthful === 'mm') to = Math.max(to, 0.55)
      const [f, z] = SNAP[q] ?? [9, 0.75], W = f * L; let x = n[q], v = this.v[q]; const s = Math.max(1, Math.ceil(dt / 0.012)), h = dt / s; if (dt > 0) for (let i = 0; i < s; i++) { v += (W * W * (to - x) - 2 * z * W * v) * h; x += v * h } n[q] = x; this.v[q] = v
    }
    const full = a.talking > 0 ? null : this.mouthful, shape = SHAPES[full ?? d.mouth] ?? SHAPES.smile, goal = this.to && !full ? mixMouth(shape, this.to.m, w) : shape, gk = this.to && !full ? (w > 0.5 ? this.to.m.grit : shape.grit) : shape.grit
    // --- talking: syllables ride on the expression
    const talk = a.talking > 0; if (talk) { a.talking -= dt; this.flap -= dt; if (this.flap < 0 || !this.say) { this.flap = rnd(0.06, 0.12); let s = this.say; while (s === this.say) s = SPEAK[Math.floor(rnd(SPEAK.length))]; this.say = s } } this.sayK = damp(this.sayK, talk ? 1 : 0, talk ? 45 : 16, dt)
    const g = { ...goal }, K = this.sayK; if (K > 0.01 && this.say) { const s = this.say, big = (s.open ?? 0) * this.volume; g.open = lerp(goal.open, big, K); g.w = lerp(goal.w, lerp(s.w ?? 0.5, goal.w, 0.40), K); g.round = lerp(goal.round, s.round ?? 0, K); g.teeth = lerp(goal.grit > 0.5 ? 0.15 : goal.teeth, s.teeth ?? 0, K); g.tongue = lerp(goal.tongue, s.tongue ?? 0, K); g.up = lerp(goal.up, 0.25, K); g.curve = goal.curve * (1 - 0.35 * K); g.dimple = goal.dimple * (1 - K * 0.6) }
    const mr = talk ? 42 : 20 * Math.max(0.6, L); for (const q of MOUTH_KEYS) this.m[q] = damp(this.m[q], g[q], q === 'grit' ? 1e3 : mr, dt); this.m.grit = K > 0.3 ? 0 : gk
    if (a.mouthMat) setMouth(a.mouthMat, this.m, this.t)
    // --- blinking, at the pace of the feeling
    this.blinkT -= dt * Math.max(0, n.blink); if (this.blinkT < 0) { this.blink = 1; this.slow = n.open < 0.55 ? 0.24 : 0.17; this.blinkT = Math.random() < 0.18 ? 0.22 : rnd(1.6, 5.5) } this.blink = Math.max(0, this.blink - dt / this.slow); const q0 = 1 - this.blink, b = this.blink > 0 ? smooth(0, 0.35, q0) * smooth(1, 0.55, q0) : 0; this.wink = Math.max(0, this.wink - dt / 0.55); const wk = smooth(0, 0.2, this.wink) * smooth(1, 0.8, this.wink); this.shut = sat(b)
    // --- eyes are never quite still
    this.sacT -= dt * lerp(0.4, 1, sat(n.dart)); if (this.sacT < 0) { this.sacT = n.dart > 1.4 ? rnd(0.12, 0.6) : rnd(0.5, 2.4); const r = n.dart; this.sacX = rnd(-0.12, 0.12) * r; this.sacY = rnd(-0.07, 0.07) * r } const tr = n.shake * 0.02
    this.lx = damp(this.lx, clamp(a.gaze.yaw + this.sacX + n.lookX + a.glance.x, -0.72, 0.72), 30, dt); this.ly = damp(this.ly, clamp(a.gaze.pitch + this.sacY + n.lookY + a.glance.y, -0.52, 0.52), 30, dt)
    const on = clamp(2.6 * (Math.abs(n.brow) + Math.abs(n.browA) + Math.abs(n.knit) + Math.abs(n.knitA) + Math.abs(n.arch) * 0.5) - 0.15, 0, 1), P: EyePose = EYE()
    for (const e of a.eyes) {
      const s = e.side, h = s === 0 ? 0 : s; P.open = n.open + n.openA * h - e.d.rest + a.glance.lid; P.low = n.low + n.lowA * h; P.knit = n.knit + n.knitA * h; P.bow = n.bow; P.brow = n.brow + n.browA * (s === 0 ? 0.7 : h); P.browOn = on; P.arch = n.arch; P.wide = n.wide; P.tall = n.tall; P.pupil = n.pupil; P.glint = n.glint
      if (s === 0 && n.browA) P.knit += 0 // a lone eye cocks its whole brow instead
      e.pose(P, Math.max(sat(b), s === this.winkS || s === 0 ? wk : 0)); e.look(this.lx - rad(e.d.yaw) * 0.78 + Math.sin(this.t * 61) * tr, this.ly - rad(e.d.pitch) * 0.8 + Math.cos(this.t * 53) * tr)
    }
    // --- cheeks and jaw
    if (this.mould) { const M = this.mould.uMouldV.value as THREE.Vector4[], z = this.size, j = Math.max(0, n.jaw, this.m.open * 0.62 - 0.20), sm = Math.max(0, this.m.curve) * 0.05; M[0].set(0, sm * z, 0, (n.puff + n.puffA) * 0.17 * z); M[1].set(0, sm * z, 0, (n.puff - n.puffA) * 0.17 * z); M[2].set(0, -j * 0.34 * z, j * 0.03 * z, 0) }
  }
}
