/** Who they are, as body language. The rig, the clips and the expressions are shared; this is what makes the same shrug belong to somebody. */
import type { Manner } from './body'
import type { Gesture } from './clips'
import type { Emotion, Expression } from './expressions'

export interface Gait { bounce: number; sway: number; swing: number; nod: number; lean: number; out: number; bend: number; toe: number; lift: number; wide: number; stoop: number }
export interface Profile {
  id: string; manner: Manner; gait: Partial<Gait>; stride?: number
  /** how they feel when nothing is happening */ rest: [Emotion, number]
  /** their own version of a feeling */ own: Partial<Record<Emotion, Partial<Expression>>>
  /** hands while talking: ordinary, loud, asking, trailing off */ talk: Gesture[]; loud: Gesture[]; ask: Gesture[]; trail: Gesture[]; /** seconds between gestures while talking */ beat: [number, number]
  /** things they do when left alone, and how often */ idle: [Gesture, Emotion | null, number][]; idleEvery: [number, number]
  /** what listening looks like */ hears: { nod: number; tilt: number; laughs: Emotion; odd: Gesture; oddFeel: Emotion }
  /** head follows the eyes after this long; how often the eyes wander off a speaker; seconds they wander */ gaze: { lag: number; stray: number; away: [number, number] }
  volume: number
}
export const PLAIN: Profile = {
  id: 'plain', manner: { size: 1, tempo: 1, settle: 0.6, hand: -1 }, gait: {}, rest: ['neutral', 0], own: {}, talk: ['beat', 'palms', 'halfshrug'], loud: ['palms'], ask: ['tilt', 'shrug'], trail: ['lookaway'], beat: [1.2, 2.4], idle: [['scratch', null, 1], ['sigh', null, 1]], idleEvery: [9, 18], hears: { nod: 0.5, tilt: 0.3, laughs: 'happy', odd: 'tilt', oddFeel: 'confused' }, gaze: { lag: 0.10, stray: 0.12, away: [0.6, 1.4] }, volume: 1,
}
export const PROFILES: Record<string, Profile> = {
  /** Everything he does is bigger than it needs to be, slightly late, and possibly about food. */
  plunk: {
    id: 'plunk', manner: { size: 1.25, tempo: 0.88, settle: 0.42, hand: 1 }, gait: { bounce: 1.7, sway: 2.6, swing: 0.75, nod: 1.6, out: 16, toe: 0.24, wide: 0.02, lift: 1.15, lean: -3 }, stride: 0.80, rest: ['relaxed', 0.7],
    own: { happy: { m: { as: 'smile', w: 0.86, curve: 0.46 } }, delighted: { m: { as: 'laugh', w: 0.86, open: 1.02 } }, innocent: { f: { open: 1, brow: 1, arch: 0.8, pupil: 1.2, lookX: 0.5, lookY: 0.45, headP: -0.14, headR: 0.14, shrug: 0.6, chest: -5, blink: 3 } }, guilty: { f: { open: 1, knit: -0.95, brow: 0.6, pupil: 0.8, lookX: 0.4, lookY: 0.1, headP: 0.16, headY: -0.2, shrug: 0.9, chest: 6, blink: 2, dart: 1.6 } } },
    talk: ['thisbig', 'palms', 'bellyrub', 'beat', 'tada'], loud: ['thisbig', 'bigwave', 'exasperated'], ask: ['shrug', 'palms'], trail: ['rubneck', 'bellyrub'], beat: [1.0, 2.0],
    idle: [['bellyrub', 'relaxed', 3], ['scratch', null, 2], ['yawn', 'sleepy', 1], ['stretch', null, 1], ['behind', 'innocent', 1]], idleEvery: [6, 13], hears: { nod: 0.6, tilt: 0.3, laughs: 'delighted', odd: 'tilt', oddFeel: 'confused' }, gaze: { lag: 0.20, stray: 0.30, away: [0.8, 2.0] }, volume: 1.2,
  },
  /** One eye, used with precision. Small exact moves, held a beat longer than is comfortable. */
  iris: {
    id: 'iris', manner: { size: 0.82, tempo: 1.18, settle: 0.86, hand: -1 }, gait: { bounce: 0.5, sway: 0.35, swing: 0.85, nod: 0.35, out: -4, bend: 26, toe: -0.12, lift: 0.85, lean: 3, stoop: -4 }, stride: 0.92, rest: ['bored', 0.45],
    own: { happy: { f: { open: 0.76, low: 0.36, brow: 0.3, browA: 0.2, arch: 0.4, headR: 0.06, chest: -3, perk: 0.3 }, m: { as: 'smirk', w: 0.60, curve: 0.26, skew: 0.10, dimple: 0.8 } }, delighted: { f: { open: 0.95, low: 0.42, brow: 0.7, arch: 0.6, pupil: 1.15, glint: 1, chest: -4, shrug: 0.2, perk: 0.9 }, m: { as: 'laugh', w: 0.66, open: 0.62 } }, disbelief: { f: { open: 0.44, low: 0.10, pupil: 0.76, headR: -0.04, blink: 0, dart: 0 }, m: { as: 'flat', w: 0.40, curve: 0, skew: 0.03 } }, bored: { f: { open: 0.40, lookX: 0.3, lookY: 0.05, headR: 0.10, shift: 0 } as any, m: { as: 'flat', w: 0.40, curve: -0.03, skew: 0.06 } } },
    talk: ['flick', 'halfshrug', 'beat', 'nails'], loud: ['flick', 'exasperated'], ask: ['tilt', 'halfshrug'], trail: ['eyeroll', 'nails'], beat: [1.8, 3.4],
    idle: [['nails', 'bored', 3], ['tap', 'irritated', 2], ['onehip', null, 2], ['sigh', 'bored', 1]], idleEvery: [7, 15], hears: { nod: 0.2, tilt: 0.25, laughs: 'happy', odd: 'eyeroll', oddFeel: 'disbelief' }, gaze: { lag: 0.07, stray: 0.10, away: [0.5, 1.2] }, volume: 0.8,
  },
  /** Curious about all of it. Wears every thought on his fins. */
  ham: {
    id: 'ham', manner: { size: 1, tempo: 1.08, settle: 0.5, hand: -1 }, gait: { bounce: 1.25, sway: 1.1, swing: 1.1, nod: 1.2, lift: 1.1 }, rest: ['happy', 0.35], own: { curious: { f: { open: 1, brow: 0.6, browA: 0.5, openA: 0.06, pupil: 1.15, headR: 0.20, headY: 0.05, lean: 6, neck: -4, perk: 0.8, dart: 1.4 } } },
    talk: ['palms', 'beat', 'halfshrug', 'point'], loud: ['pump', 'thisbig', 'palms'], ask: ['shrug', 'tilt'], trail: ['rubneck', 'scratch'], beat: [1.1, 2.2],
    idle: [['scratch', 'curious', 1]], idleEvery: [8, 16], hears: { nod: 0.55, tilt: 0.5, laughs: 'delighted', odd: 'tilt', oddFeel: 'confused' }, gaze: { lag: 0.09, stray: 0.10, away: [0.5, 1.1] }, volume: 1,
  },
}
export const profile = (id: string) => PROFILES[id] ?? { ...PLAIN, id }
