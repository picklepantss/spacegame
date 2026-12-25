/**
 * People singing together, which is not the same as people singing. A tune, some words, a few parts, and how sure each of them is about it.
 * Knows nothing about birthdays.
 */
import * as THREE from 'three'
import type { Script } from '../acting/director'
import type { Mouth } from '../acting/mouth'
import type { Sound } from '../core/audio'
import { damp, rnd, smooth } from '../core/math'
import type { Guest, Layer } from './party'

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), SCALE = [0, 2, 4, 5, 7, 9, 11]
/** so many steps up from doh. Negative's down */
export const pitch = (doh: number, step: number) => doh * Math.pow(2, (SCALE[((step % 7) + 7) % 7] + 12 * Math.floor(step / 7)) / 12)
/** words, how long each bit of them lasts, and what your mouth does about it: a, o, e or m */
export interface Verse { words: string; beats: number[]; says: string }
/** a tune, line by line, in steps up from doh */ export type Verses = number[][]
/** whoever's on this line of the tune. late: always. rough: how far off the note they set out. sure: 1 is a choir, 0 is somebody's uncle */
export interface Voices { who: Guest[]; line: number[][]; doh: number; vol?: number; size?: number; late?: number; rough?: number; sure?: number; vib?: number; sway?: number; /** how wide they open up */ big?: boolean; /** lips together */ hum?: boolean }
const SHAPE: Record<string, Mouth> = { a: 'ah', o: 'oh', e: 'ee', m: 'mm' }

export class Song {
  /** beats since it began, and how fast that is */ at = 0; beat = 0.4; /** is anybody? */ on = false; private open = new Map<Voices, { k: number; hold: number; m: Mouth }>(); private was = new Map<Guest, Layer | null>(); private parts: Voices[] = []; private swing = 0
  constructor(private sound: Sound, private verses: Verse[], /** how it goes, for anybody who knows it */ readonly tune: Verses = []) {}
  /** left, then right, all together */ get sway() { return Math.sin((this.at * Math.PI) / 2) * this.swing }
  /** hands stay where they were. The rest of them's busy */
  private sings(p: Voices, was: Layer | null): Layer {
    return (g, dt) => {
      const o = this.open.get(p), e = g.e, k = o?.k ?? 0; was?.(g, dt); if (e.talking > 0) return; e.face.mouthful = k > 0.5 ? (p.big && o!.m === 'ah' ? 'laugh' : o!.m) : k > 0.12 ? 'oh' : 'flat'; e.headPitch = -0.04 - k * (p.big ? 0.24 : 0.13); e.posture.chest -= k * 5; g.lean = this.sway * (p.sway ?? 0.35)
    }
  }
  /** everybody on their feet, or at least facing the same way */
  begin(parts: Voices[], beat: number) { this.end(); this.parts = parts; this.beat = beat; this.at = 0; this.on = true; for (const p of parts) { this.open.set(p, { k: 0, hold: 0, m: 'ah' }); for (const g of p.who) { this.was.set(g, g.layer); g.layer = this.sings(p, g.layer) } } return this }
  /** and as you were */
  end() { for (const [g, l] of this.was) { g.layer = l; g.lean = 0; g.e.face.mouthful = null } this.was.clear(); this.open.clear(); this.parts = []; this.on = false }
  /** one line of it. slow: how much they milk it. last: how long the end hangs about, in beats */
  *line(i: number, o: { slow?: number; last?: number; upto?: number; from?: number; only?: Voices[] } = {}): Script {
    const v = this.verses[i], n = Math.min(o.upto ?? v.beats.length, v.beats.length); for (let j = o.from ?? 0; j < n; j++) {
      const b = j === v.beats.length - 1 && o.last ? o.last : v.beats[j], secs = b * this.beat * (1 + (o.slow ?? 0) * (j / v.beats.length)); for (const p of o.only ?? this.parts) this.sing(p, i, j, secs); let t = 0; const a = this.at; yield dt => { t += dt; this.at = a + b * Math.min(1, t / secs); return t >= secs }
    }
  }
  /** somebody comes in, whether or not it's time */
  sing(p: Voices, i: number, j: number, secs: number) {
    const v = this.verses[i], step = p.line[i]?.[j]; if (step === undefined || step === null) return; const m = p.hum ? 'mm' : SHAPE[v.says[j]] ?? 'ah', sure = p.sure ?? 1, late = (p.late ?? 0) + (1 - sure) * rnd(0, 0.06), q = this.open.get(p) ?? { k: 0, hold: 0, m }; q.m = m; q.hold = secs * 0.80 + late; this.open.set(p, q)
    this.sound.note(p.who[0].face, pitch(p.doh, step) * (1 + (1 - sure) * rnd(-0.022, 0.018)), secs * 0.96, { at: late, vol: (p.vol ?? 0.12) * 3.8, size: p.size, rough: p.rough, vib: p.vib })
  }
  update(dt: number) { this.swing = damp(this.swing, this.on ? 1 : 0, 2, dt); for (const o of this.open.values()) { o.hold -= dt; o.k = damp(o.k, o.hold > 0 ? 1 : 0, 18, dt) } }
}

/** down, in, out, and up. She has never once looked to see whether they're following */
const FOUR = [[0.02, -0.34], [0.30, -0.10], [-0.42, -0.06], [-0.06, 0.34]]
export const conducts = (S: Song): Layer => {
  const r = V(), l = V(); let big = 0
  return (g, dt) => {
    const e = g.e, A = e.act, arm = e.kind.arm, b = ((S.at % 4) + 4) % 4, i = Math.floor(b), a = FOUR[(i + 3) % 4], c = FOUR[i], k = smooth(0, 0.62, b - i), x = a[0] + (c[0] - a[0]) * k, y = a[1] + (c[1] - a[1]) * k + Math.sin(k * Math.PI) * 0.10; big = damp(big, S.on ? 1 : 0, 6, dt)
    A.mark('front', -1, r); A.mark('front', 1, l); r.y += arm * 0.22; l.y += arm * 0.22; const s = big * arm * 1.15; r.x += x * s; r.y += y * s; l.x -= x * s * 0.7; l.y += y * s * 0.7; r.z += arm * 0.12; l.z += arm * 0.12; g.hold(r, l); e.posture.chest -= 6 * big; e.headPitch -= 0.10 * big
  }
}
