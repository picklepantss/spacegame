/**
 * Noticing. Something happens somewhere; everyone near enough finds out in their own time, and does whatever somebody like them would do about it.
 * Nothing here is written for a particular event or a particular person: an event says how big and what sort, a person says who they are.
 */
import * as THREE from 'three'
import type { Gesture } from '../acting/clips'
import type { Emotion } from '../acting/expressions'
import type { Performer } from '../acting/performer'
import type { Npc } from '../characters/npc'
import { choose, clamp, rnd, wrap } from '../core/math'
import type { Collide } from '../world/collide'
import type { Bonds } from './bonds'
import { temper } from './temper'

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z)
export type Tone = 'alarm' | 'funny' | 'odd' | 'loud' | 'sweet'
export interface Happening {
  what: string; at: THREE.Vector3 | (() => THREE.Vector3 | null); tone: Tone; /** how hard it is to miss, 0..1 */ size: number; /** metres it carries */ reach: number
  /** can be heard round a corner */ heard?: boolean; /** the people it's about, who already know */ by?: Npc[]; /** worth watching for this long */ secs?: number; /** things particular people might say about it */ says?: Record<string, string[]>; /** second-hand */ gen?: number
}
/** what noticing needs from wherever it's happening */
export interface Scene { folk: () => Npc[]; col: Collide; bonds: Bonds; bark: (n: Npc, s: string) => void; you: () => { p: THREE.Vector3; yaw: number; perf: Performer; free: boolean; npcs: Npc[] }; fx: (n: Npc, what: 'sweat' | 'shock') => void }
const HMM: Partial<Record<Tone, Partial<Record<'grump' | 'drama' | 'mischief' | 'sleep' | 'curious' | 'swagger', string[]>>>> = {
  alarm: { grump: ['Every. Single. Day.', 'Lovely. Noise.', '*tuts*'], drama: ['My heart!', 'We could have DIED.', 'I felt that in my teeth.'], mischief: ['Do it again.', 'Ha!'], sleep: ['Mm? No. Fine.'], curious: ['What was that?', 'Ooh. What did that?'] },
  funny: { grump: ['Not in front of my window.'], mischief: ['Ha! Classic.', 'Did you SEE that?'], drama: ['Oh, that\u2019s made my evening.'], swagger: ['Seen better.'] },
  odd: { curious: ['Is that\u2026 allowed?', 'Huh.'], grump: ['I\u2019m not asking.', 'Nope.'], sleep: ['*blinks*'] },
  loud: { grump: ['INDOOR voices.', 'Some of us have ears.'], sleep: ['*winces*'] },
}
interface Memo { t: number }

export class Notice {
  private queue: { t: number; f: () => void }[] = []; private memo = new Map<string, Memo>(); private clock = 0; private hush = 0; /** the last few things that happened, for anybody writing them up */ log: { t: number; who: string; did: string; what: string }[] = []
  constructor(private s: Scene) {}
  private later(t: number, f: () => void) { this.queue.push({ t, f }) }
  clear() { this.queue = []; this.memo.clear() }
  update(dt: number) { this.clock += dt; this.hush -= dt; if (!this.queue.length) return; for (const q of this.queue) q.t -= dt; const due = this.queue.filter(q => q.t <= 0); if (due.length) { this.queue = this.queue.filter(q => q.t > 0); for (const q of due) q.f() } }
  private where(h: Happening) { return typeof h.at === 'function' ? h.at() : h.at }

  /** something happened */
  tell(h: Happening) {
    const p = this.where(h); if (!p) return; const S = this.s, gen = h.gen ?? 0
    for (const n of S.folk()) {
      if (h.by?.includes(n) || n.talking || !n.a.root.visible) continue; const h0 = n.head(), d = h0.distanceTo(p); if (d > h.reach) continue; const T = temper(n.card.id)
      // --- could they tell? by ear if it's loud, by eye if it's in front of them and nothing is in the way
      const y = Math.abs(wrap(Math.atan2(p.x - n.pos.x, p.z - n.pos.z) - n.yaw)), seen = y < 1.9 && S.col.sweep(h0.clone().setY(Math.max(h0.y, 1.2)), p.clone().setY(Math.max(p.y, 1.2)), 0.02) > 0.97; if (!seen && !h.heard) continue
      const k0 = this.memo.get(n.card.id + h.what), stale = k0 ? clamp((this.clock - k0.t) / 25, 0.25, 1) : 1
      const k = h.size * (1 - 0.6 * (d / h.reach)) * (seen ? 1 : 0.75) * stale * (1 - 0.7 * n.absorbed) * (0.75 + 0.5 * T.curious) * (1 - 0.35 * T.sleep); if (k < 0.14 + rnd(0.06)) continue
      this.memo.set(n.card.id + h.what, { t: this.clock }); this.later(0.10 + d * 0.022 + T.sleep * 0.7 + (1 - T.energy) * 0.18 + rnd(0.22) + gen * 0.25, () => this.react(n, h, k, d))
    }
    // --- and you
    const Y = S.you(); if (Y.free && !gen) { const d = Y.p.distanceTo(p); if (d < h.reach && h.size * (1 - 0.6 * d / h.reach) > 0.22 && Math.abs(wrap(Math.atan2(p.x - Y.p.x, p.z - Y.p.z) - Y.yaw)) < 2.2) this.later(0.16 + rnd(0.12), () => { const P = Y.perf; P.look(() => this.where(h), Math.min(1.8, h.secs ?? 1.1)); const e = ({ alarm: 'shocked', funny: 'delighted', odd: 'confused', loud: null, sweet: 'happy' } as const)[h.tone]; if (e && h.size > 0.45) P.feel(e, h.tone === 'alarm' ? 0.75 : 0.8, 1.3) }) }
  }

  private react(n: Npc, h: Happening, k: number, d: number) {
    if (n.talking || !n.a.root.visible) return; const at = () => this.where(h), T = temper(n.card.id), P = n.perf, gen = h.gen ?? 0; if (n.heed?.(h.tone, k, at)) return; if (!P || !P.free) return
    const secs = Math.min(5, (h.secs ?? 1.4) * (0.6 + 0.9 * T.curious) * (1 - 0.4 * T.sleep)), feel = (e: Emotion, a = 0.9, s = 1.8) => P.feel(e, a, s), g = (q: Gesture, size = 1) => { if (P.b.act.idle) P.do(q, { size }) }, log = (did: string) => { this.log.push({ t: this.clock, who: n.card.id, did, what: h.what }); if (this.log.length > 60) this.log.shift() }
    type Way = [number, string, () => void]
    const glance: Way = [0.45 + 0.6 * T.nerve, 'glance', () => { P.glance(at, 0.9); if (T.grump > 0.4) feel('irritated', 0.6, 1.4) }], stare: Way = [T.curious * 1.3, 'stare', () => { P.look(at, secs); feel(h.tone === 'sweet' ? 'happy' : 'curious', 0.8, secs) }], barely: Way = [T.sleep * 1.5, 'barely', () => { this.later(0.5, () => { P.glance(at, 0.7); P.blink(0.55) }) }]
    const L: Way[] = [glance, stare, barely]
    if (h.tone === 'alarm') L.push(
      [(1 - T.nerve) * 2.4 * k, 'jump', () => { g('startle', 0.55 + 0.7 * k * (1 - T.nerve)); feel('shocked', 0.9, 1.1); this.s.fx(n, 'shock'); this.later(0.35, () => P.look(at, secs)); this.later(1.5, () => { feel('relief', 0.8, 1.2); if (T.drama > 0.5) g('sigh') }); if (gen < 1 && T.drama > 0.55) this.tell({ what: h.what + '~', at: n.head(), tone: 'odd', size: 0.3, reach: 5, heard: true, by: [n], gen: gen + 1 }) }],
      [T.mischief * 1.3, 'laugh', () => { P.look(at, 2.4); this.later(0.45, () => this.laugh(n, h, 0.9)) }],
      [T.grump * 1.2, 'tut', () => { P.look(at, 1.1); feel('irritated', 0.9, 2); this.later(1.0, () => g('shake', 0.8)) }],
      [T.stray * 0.8, 'doubletake', () => { P.glance(at, 0.3); this.later(0.7, () => { P.look(at, secs); g('doubletake'); feel('amazement', 0.8, 1.6) }) }],
      [T.swagger * 0.8, 'cool', () => { g('startle', 0.35); this.later(0.3, () => { P.look(() => n.head().add(V(Math.sin(n.yaw - 1) * 4, 0.6, Math.cos(n.yaw - 1) * 4)), 1.4, true); feel('bored', 0.9, 2) }) }])
    if (h.tone === 'funny') L.push(
      [T.mischief * 2.2 + (1 - T.grump) * 0.5, 'laugh', () => { P.look(at, 2.2); this.later(0.25, () => this.laugh(n, h, 0.6 + 0.5 * k)) }],
      [T.grump * 1.6, 'shake', () => { P.look(at, 1.2); feel('disbelief', 0.9, 1.8); this.later(0.8, () => g('shake', 0.7)) }],
      [T.swagger * 1.2, 'eyeroll', () => { P.glance(at, 0.7); feel('disbelief', 0.8, 1.6); this.later(0.7, () => g('eyeroll')) }],
      [T.shy * 0.8, 'lookaway', () => { P.glance(at, 0.6); this.later(0.6, () => { feel('embarrassed', 0.7, 1.6); g('lookaway') }) }])
    if (h.tone === 'odd') L.push(
      [0.7 + T.stray, 'doubletake', () => { P.glance(at, 0.35); this.later(0.75, () => { P.look(at, secs); g('doubletake'); feel('confused', 0.9, secs) }) }],
      [T.grump * 1.1, 'pretend', () => { P.look(at, 0.8); feel('disbelief', 0.9, 1.8); this.later(0.8, () => { P.look(() => n.head().add(V(Math.sin(n.yaw) * 4, 0, Math.cos(n.yaw) * 4)), 1.6) }) }],
      [T.curious * 0.6, 'scratch', () => { P.look(at, secs); feel('confused', 1, 2); this.later(0.5, () => g('scratch')) }])
    if (h.tone === 'loud') L.push([(1 - T.nerve) * 1.4, 'jump', () => { g('startle', 0.5); feel('shocked', 0.6, 0.9); this.later(0.3, () => P.look(at, secs)) }], [T.grump * 1.2, 'wince', () => { P.look(at, 1.1); feel('irritated', 0.9, 1.8) }])
    if (h.tone === 'sweet') L.push([0.9 - T.grump, 'smile', () => { P.look(at, 1.5); feel('happy', 0.9, 2) }])
    let r = rnd(L.reduce((s, w) => s + Math.max(0, w[0]), 0)), way = L[0]; for (const w of L) if ((r -= Math.max(0, w[0])) <= 0) { way = w; break } way[2](); log(way[1])
    // --- somebody has to say something
    const mine = h.says?.[n.card.id], tr = HMM[h.tone]; let line: string | null = null; if (mine) { if (Math.random() < 0.75) line = choose(mine) } else if (tr && Math.random() < 0.22 + T.drama * 0.2) { const top = (Object.keys(tr) as (keyof typeof tr)[]).map(q => [q, T[q] * rnd(0.7, 1.2)] as const).sort((a, b) => b[1] - a[1])[0]; if (top[1] > 0.45) line = choose(tr[top[0]]!) }
    if (line && this.hush <= 0 && d < 16) { this.hush = 2.8; const s = line; this.later(rnd(0.7, 1.3), () => { if (!n.talking) this.s.bark(n, s) }) }
    // --- one person looking at something makes the next person look
    if (!gen && way[1] !== 'barely' && way[1] !== 'cool') this.later(0.35, () => this.tell({ ...h, size: h.size * 0.55, reach: Math.min(h.reach, 6), heard: false, says: undefined, gen: 1, at: h.at, by: [...(h.by ?? []), n] }))
    // --- and friends check with each other
    if (gen < 2 && k > 0.25) { const o = this.s.folk().find(q => q !== n && q.perf?.free && !q.talking && q.a.root.visible && q.pos.distanceTo(n.pos) < 4 && this.s.bonds.friends(q.card.id, n.card.id)); if (o && Math.random() < 0.6) this.later(1.3 + rnd(0.5), () => this.know(n, o, h.tone)) }
  }
  private laugh(n: Npc, h: Happening, size: number) { const P = n.perf!; if (!P.free || n.talking) return; P.feel(size > 0.8 ? 'delighted' : 'happy', 1, 2.2); if (size > 0.7 && P.b.act.idle) P.do('laugh', { size: size * 0.8 }); if ((h.gen ?? 0) < 1) this.tell({ what: 'laugh', at: () => n.head(), tone: 'sweet', size: 0.34, reach: 5, heard: true, by: [n], gen: 1 }) }
  /** the look two people give each other when nothing needs saying */
  know(a: Npc, b: Npc, tone: Tone = 'funny') {
    const A = a.perf, B = b.perf; if (!A?.free || !B?.free || a.talking || b.talking) return; const e: Emotion = tone === 'alarm' ? 'disbelief' : tone === 'odd' ? 'confused' : 'happy'
    A.look(() => b.head(), 1.3); this.later(0.45, () => { B.look(() => a.head(), 1.2); A.feel(e, 0.9, 1.5) }); this.later(0.95, () => { B.feel(e, 0.8, 1.4); if (tone === 'funny' && Math.random() < 0.5) A.do('stifle', { size: 0.6 }); else if (Math.random() < 0.4 && B.b.act.idle) B.do('halfshrug', { size: 0.7 }) }); this.log.push({ t: this.clock, who: a.card.id + '+' + b.card.id, did: 'knowing look', what: '' })
  }
}
