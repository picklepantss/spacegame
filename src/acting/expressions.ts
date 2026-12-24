/**
 * What a feeling does to a face, and a little to the body under it.
 * Each entry only lists what it changes; everything is a number, so feelings can be mixed, softened and passed through on the way to others.
 */
import { mixMouth, Mouth, MouthShape, SHAPES } from './mouth'

export interface Feel {
  // eyes: xA is the difference between them, + favours the character's left
  open: number; openA: number; low: number; lowA: number; bow: number; wide: number; tall: number; pupil: number; glint: number
  // brows: knit + is angry, - is sad
  brow: number; browA: number; knit: number; knitA: number; arch: number
  /** where the eyes would rather be than on whoever is talking, radians */ lookX: number; lookY: number
  // the rest of the head
  puff: number; puffA: number; jaw: number; /** squash and stretch of the head */ sq: number
  headY: number; headP: number; headR: number
  // the body it sits on
  lean: number; chest: number; neck: number; side: number; hip: number; shrug: number
  // the life in it
  /** blinks: 1 is normal */ blink: number; /** restlessness of the eyes */ dart: number; shake: number; /** how hard they are breathing */ puffing: number
  /** ears, fins, antennae, spikes: -1 flat, +1 standing up */ perk: number
}
export const CALM: Feel = { open: 0.86, openA: 0, low: 0, lowA: 0, bow: 0, wide: 0, tall: 0, pupil: 1, glint: 0, brow: 0, browA: 0, knit: 0, knitA: 0, arch: 0, lookX: 0, lookY: 0, puff: 0, puffA: 0, jaw: 0, sq: 0, headY: 0, headP: 0, headR: 0, lean: 0, chest: 0, neck: 0, side: 0, hip: 0, shrug: 0, blink: 1, dart: 1, shake: 0, puffing: 0, perk: 0 }
export const FEEL_KEYS = Object.keys(CALM) as (keyof Feel)[]
export interface Expression { f: Partial<Feel>; m: Partial<MouthShape> & { as: Mouth }; /** seconds to get there: shock is quick, sulking is slow */ t?: number }

const E = <T extends Record<string, Expression>>(o: T) => o
export const EXPRESSIONS = E({
  neutral: { f: {}, m: { as: 'smile', w: 0.5, curve: 0.12, dimple: 0.3 } },
  relaxed: { f: { open: 0.70, low: 0.12, blink: 0.7, dart: 0.6, chest: 2, headP: 0.02 }, m: { as: 'smile', curve: 0.24 }, t: 0.4 },
  happy: { f: { open: 0.84, low: 0.42, brow: 0.35, arch: 0.4, puff: 0.35, headP: -0.04, chest: -3, perk: 0.4 }, m: { as: 'smile', w: 0.78, curve: 0.40 } },
  delighted: { f: { open: 1, low: 0.38, brow: 0.8, arch: 0.6, pupil: 1.18, glint: 1, puff: 0.45, jaw: 0.35, headP: -0.08, chest: -6, shrug: 0.25, perk: 0.8 }, m: { as: 'laugh', open: 0.88 } },
  excited: { f: { open: 1.05, wide: 0.35, brow: 0.9, arch: 0.4, pupil: 1.25, glint: 1, jaw: 0.4, sq: 0.03, headP: -0.08, chest: -7, hip: 0.015, shrug: 0.4, dart: 1.8, puffing: 0.5, perk: 1 }, m: { as: 'laugh', w: 0.80, open: 0.95, curve: 0.26 }, t: 0.12 },
  curious: { f: { open: 0.98, brow: 0.55, browA: 0.45, openA: 0.05, pupil: 1.12, headR: 0.16, headY: 0.05, lean: 5, neck: -3, perk: 0.55, dart: 1.4 }, m: { as: 'flat', w: 0.32, curve: 0.08, skew: 0.10 } },
  intrigued: { f: { open: 0.72, low: 0.18, brow: 0.2, browA: 0.8, openA: 0.10, headR: -0.10, headP: 0.05, lean: 4, perk: 0.3 }, m: { as: 'smirk', w: 0.42, curve: 0.10, skew: 0.18, dimple: 0.3 } },
  confused: { f: { open: 0.90, openA: 0.10, brow: 0.2, browA: 0.75, knit: 0.1, knitA: 0.25, pupil: 0.9, headR: 0.20, headP: -0.03, blink: 1.6, perk: -0.1 }, m: { as: 'wobble', w: 0.42, curve: -0.06, wob: 0.55, skew: -0.16 } },
  suspicious: { f: { open: 0.52, openA: -0.05, low: 0.34, brow: -0.35, browA: 0.45, knit: 0.35, pupil: 0.82, headP: 0.10, headY: 0.14, headR: -0.06, lean: 5, blink: 0.4, dart: 0.5 }, m: { as: 'side' } },
  mischievous: { f: { open: 0.62, low: 0.36, knit: 0.45, brow: 0.15, browA: 0.35, headP: 0.13, headR: 0.08, shrug: 0.35, puff: 0.2, perk: 0.4, dart: 1.3 }, m: { as: 'smirk', w: 0.72, curve: 0.34, skew: 0.26 } },
  smug: { f: { open: 0.50, low: 0.20, brow: 0.35, browA: 0.4, arch: 0.4, headP: -0.12, headR: 0.09, chest: -6, blink: 0.6, dart: 0.4 }, m: { as: 'smirk', w: 0.62, curve: 0.20, skew: 0.28, dimple: 1 }, t: 0.35 },
  sarcastic: { f: { open: 0.46, low: 0.10, brow: -0.05, browA: 0.85, headP: -0.02, headR: -0.12, side: 3, blink: 0.6, dart: 0.4 }, m: { as: 'smirk', w: 0.50, curve: 0.03, skew: 0.34, dimple: 0.8 }, t: 0.3 },
  embarrassed: { f: { open: 0.80, low: 0.24, knit: -0.7, brow: 0.4, lookX: 0.45, lookY: -0.30, headP: 0.18, headR: 0.10, headY: -0.12, shrug: 0.7, chest: 5, puff: 0.35, blink: 2, perk: -0.6 }, m: { as: 'smile', w: 0.44, curve: 0.18, wob: 0.35, dimple: 1 } },
  nervous: { f: { open: 1, knit: -0.65, brow: 0.45, pupil: 0.62, dart: 3, shake: 0.25, shrug: 0.45, chest: 3, headP: 0.03, blink: 2.4, puffing: 0.4, perk: -0.4 }, m: { as: 'forced', w: 0.60, curve: 0.05, open: 0.22, wob: 0.25, dimple: 0.6 }, t: 0.18 },
  uncomfortable: { f: { open: 0.92, low: 0.10, knit: -0.45, knitA: 0.2, brow: 0.3, browA: 0.3, pupil: 0.75, lookX: 0.30, headR: -0.07, headP: -0.02, shrug: 0.45, side: -3, dart: 2, blink: 1.6, perk: -0.35 }, m: { as: 'forced', w: 0.66, curve: 0.10, open: 0.16, skew: -0.14 } },
  guilty: { f: { open: 0.94, knit: -0.85, brow: 0.5, pupil: 0.85, lookX: 0.35, lookY: 0.18, headP: 0.20, headY: -0.20, shrug: 0.6, chest: 7, side: -2, blink: 1.8, perk: -0.7 }, m: { as: 'smile', w: 0.52, curve: 0.04, wob: 0.30, dimple: 0.8 } },
  frightened: { f: { open: 1.1, wide: 0.45, tall: 0.3, knit: -0.9, brow: 0.8, pupil: 0.45, jaw: 0.25, shake: 0.6, shrug: 0.85, chest: 4, headP: -0.06, lean: -7, puffing: 1, blink: 0.4, dart: 1.6, perk: -0.9 }, m: { as: 'wobble', w: 0.54, open: 0.30, up: 0.5, round: 0.8, teeth: 0.4, grit: 1, wob: 0.6 }, t: 0.09 },
  panicked: { f: { open: 1.15, wide: 0.8, tall: 0.8, knit: -0.8, brow: 1, pupil: 0.32, jaw: 0.9, sq: 0.10, shake: 1, shrug: 0.9, headP: -0.12, lean: -5, puffing: 1.4, blink: 0, dart: 2.6, perk: 1 }, m: { as: 'howl', wob: 0.25 }, t: 0.06 },
  shocked: { f: { open: 1.15, wide: 0.7, tall: 0.9, brow: 1, arch: 0.5, pupil: 0.42, jaw: 1, sq: 0.12, headP: -0.12, lean: -6, shrug: 0.4, blink: 0, dart: 0.1, perk: 1 }, m: { as: 'gasp', open: 1.15 }, t: 0.06 },
  angry: { f: { open: 0.78, low: 0.22, knit: 1, brow: -0.55, pupil: 0.72, jaw: 0.15, headP: 0.14, lean: 8, shrug: 0.45, chest: -3, shake: 0.2, blink: 0.3, dart: 0.4, puffing: 0.8, perk: 0.7 }, m: { as: 'snarl' }, t: 0.12 },
  irritated: { f: { open: 0.56, low: 0.16, knit: 0.65, brow: -0.25, browA: 0.2, pupil: 0.85, headP: 0.04, headR: -0.05, blink: 0.6, dart: 0.6, perk: -0.2 }, m: { as: 'frown', w: 0.44, curve: -0.15, skew: 0.12 } },
  disappointed: { f: { open: 0.60, knit: -0.45, brow: -0.1, headP: 0.12, lookY: -0.15, chest: 6, neck: 3, shrug: -0.4, blink: 0.8, dart: 0.4, perk: -0.6 }, m: { as: 'frown', w: 0.48, curve: -0.20 }, t: 0.5 },
  sad: { f: { open: 0.66, low: 0.20, knit: -1, brow: 0.2, pupil: 1.12, glint: 0.8, lookY: -0.28, headP: 0.20, headR: 0.07, chest: 9, neck: 5, shrug: -0.6, blink: 0.9, dart: 0.4, perk: -1 }, m: { as: 'pout', w: 0.40, curve: -0.30, wob: 0.15 }, t: 0.7 },
  exhausted: { f: { open: 0.34, openA: 0.05, low: 0.08, knit: -0.3, brow: -0.3, headP: 0.24, headR: 0.12, lookY: -0.2, chest: 13, neck: 7, lean: 4, shrug: -0.9, hip: -0.02, blink: 0.5, dart: 0.2, puffing: 0.7, perk: -1 }, m: { as: 'drop' }, t: 0.8 },
  bored: { f: { open: 0.42, low: 0, brow: -0.1, lookX: 0.35, lookY: 0.12, headR: 0.15, headP: 0.04, chest: 7, shrug: -0.5, side: 3, blink: 0.5, dart: 0.25, perk: -0.5 }, m: { as: 'flat', w: 0.38, curve: -0.06, skew: 0.08 }, t: 0.7 },
  concentrating: { f: { open: 0.64, low: 0.30, knit: 0.55, brow: -0.3, pupil: 0.85, headP: 0.10, headR: 0.06, lean: 5, blink: 0.25, dart: 0.3 }, m: { as: 'side', w: 0.26, curve: 0.10, open: 0.10, up: 0.1, round: 1, tongue: 0.2 }, t: 0.35 },
  stifling: { f: { open: 0.72, low: 0.62, knit: -0.35, brow: 0.55, browA: 0.15, puff: 1, headP: 0.10, shrug: 0.55, shake: 0.7, lookX: -0.25, lookY: 0.2, blink: 1.8, dart: 1.8, perk: 0.3 }, m: { as: 'press', w: 0.36, curve: 0.06, wob: 0.30 }, t: 0.12 },
  forced: { f: { open: 0.96, low: 0.30, knit: -0.15, brow: 0.7, pupil: 0.72, puff: 0.35, headP: -0.05, headR: 0.05, shrug: 0.45, chest: -4, blink: 0.4, dart: 0.4 }, m: { as: 'forced' }, t: 0.18 },
  disbelief: { f: { open: 0.62, brow: -0.02, bow: 0, pupil: 0.8, headP: 0, blink: 0.12, dart: 0.03, perk: -0.2 }, m: { as: 'flat', w: 0.36, curve: 0 }, t: 0.25 },
  realisation: { f: { open: 1.12, wide: 0.4, tall: 0.4, brow: 1, arch: 0.4, pupil: 0.7, jaw: 0.3, headP: -0.12, chest: -6, sq: 0.05, blink: 0, dart: 0, perk: 1 }, m: { as: 'oh', w: 0.30, open: 0.56 }, t: 0.08 },
  affection: { f: { open: 0.74, low: 0.40, knit: -0.45, brow: 0.35, pupil: 1.28, glint: 1, headR: 0.15, headP: 0.03, puff: 0.3, shrug: 0.25, blink: 0.8, dart: 0.4, perk: 0.2 }, m: { as: 'smile', w: 0.56, curve: 0.30 }, t: 0.4 },
  concern: { f: { open: 0.94, knit: -0.75, brow: 0.35, pupil: 1.05, headP: 0.07, headR: 0.10, lean: 6, blink: 0.9, dart: 0.6, perk: -0.2 }, m: { as: 'frown', w: 0.36, curve: -0.12, open: 0.05, up: 0.5, round: 0.6 }, t: 0.3 },
  amazement: { f: { open: 1.12, wide: 0.5, tall: 0.25, brow: 1, arch: 0.8, pupil: 1.45, glint: 1, jaw: 0.7, headP: -0.14, chest: -5, sq: 0.03, blink: 0.2, dart: 0.3, perk: 0.9 }, m: { as: 'laugh', w: 0.56, open: 0.86, round: 0.95, curve: 0.12 }, t: 0.2 },
  sleepy: { f: { open: 0.26, low: 0.05, brow: 0.15, headP: 0.20, headR: 0.18, chest: 8, neck: 5, shrug: -0.7, blink: 0.7, dart: 0.1, perk: -0.8 }, m: { as: 'flat', w: 0.28, curve: 0.02, open: 0.08, round: 1, up: 0.2 }, t: 0.9 },
  relief: { f: { open: 0.30, low: 0.44, knit: -0.5, brow: 0.5, headP: -0.08, chest: 4, shrug: -0.7, puff: 0.1, blink: 0.5, dart: 0.2, puffing: 0.4, perk: 0 }, m: { as: 'smile', w: 0.54, curve: 0.22, open: 0.20, up: 0.2, round: 0.7, tongue: 0.05 }, t: 0.45 },
  proud: { f: { open: 0.60, low: 0.36, brow: 0.5, arch: 0.4, headP: -0.14, chest: -10, shrug: 0.1, puff: 0.35, hip: 0.01, blink: 0.6, dart: 0.4, perk: 0.6 }, m: { as: 'smile', w: 0.68, curve: 0.38 }, t: 0.3 },
  innocent: { f: { open: 0.98, brow: 0.8, arch: 0.6, pupil: 1.15, lookX: 0.45, lookY: 0.40, headP: -0.10, headR: 0.10, shrug: 0.4, chest: -3, blink: 2.2, dart: 0.6, perk: 0.2 }, m: { as: 'purse', x: 0.10 } },
  disgusted: { f: { open: 0.55, openA: 0.12, low: 0.40, knit: 0.5, knitA: 0.3, brow: 0, browA: 0.4, headP: -0.08, headY: 0.15, lean: -5, chest: -2, perk: -0.5 }, m: { as: 'snarl', w: 0.48, curve: -0.26, open: 0.22, tongue: 0.26, teeth: 0, lower: 0, skew: 0.18 }, t: 0.15 },
})
export type Emotion = keyof typeof EXPRESSIONS
export const EMOTIONS = Object.keys(EXPRESSIONS) as Emotion[]
/** groups, for the studio and for picking something similar */
export const FAMILIES: Record<string, Emotion[]> = {
  easy: ['neutral', 'relaxed', 'happy', 'delighted', 'excited', 'proud', 'affection', 'relief', 'amazement'], thinking: ['curious', 'intrigued', 'confused', 'suspicious', 'concentrating', 'realisation', 'disbelief', 'bored'],
  sly: ['mischievous', 'smug', 'sarcastic', 'innocent', 'forced', 'stifling'], uneasy: ['embarrassed', 'nervous', 'uncomfortable', 'guilty', 'concern', 'frightened', 'panicked', 'shocked'], low: ['angry', 'irritated', 'disgusted', 'disappointed', 'sad', 'exhausted', 'sleepy'],
}
export interface Look { f: Feel; m: MouthShape }
export const CALM_LOOK = (): Look => ({ f: { ...CALM }, m: { ...SHAPES.smile } })
/** the whole face for a feeling at some strength; 1.3 is the cartoon version, 0.4 is somebody trying to hide it */
export function look(e: Emotion, k = 1, own: Partial<Record<Emotion, Partial<Expression>>> = {}, base: MouthShape = SHAPES.smile): Look {
  const x = EXPRESSIONS[e] as Expression, y = own[e], f = { ...CALM }, src = { ...x.f, ...y?.f } as Partial<Feel>; for (const q of FEEL_KEYS) if (src[q] !== undefined) f[q] = CALM[q] + (src[q]! - CALM[q]) * k
  const { as, ...m } = { ...x.m, ...y?.m }, full = { ...SHAPES[as], ...m }, r = mixMouth(base, full, Math.min(1.25, k)); r.grit = full.grit && k > 0.35 ? 1 : 0; return { f, m: r }
}
/** the old one-word moods, as feelings, for lines that were written before anybody could act */
export const FROM_MOUTH: Partial<Record<Mouth, [Emotion, number]>> = { smile: ['happy', 0.6], flat: ['disbelief', 0.8], laugh: ['delighted', 0.9], ah: ['excited', 0.5], ee: ['forced', 0.7], oh: ['curious', 0.9], frown: ['disappointed', 0.8], smirk: ['smug', 0.8], grin: ['mischievous', 0.9], mm: ['concentrating', 0.6], gasp: ['shocked', 0.9], wobble: ['nervous', 0.8] }
/** how a line can be marked in a script */
export type Mood = Mouth | Emotion
export const feeling = (m: Mood): [Emotion, number] => (isEmotion(m) ? [m, 1] : FROM_MOUTH[m] ?? ['neutral', 0])
export const isEmotion = (s: string): s is Emotion => s in EXPRESSIONS
