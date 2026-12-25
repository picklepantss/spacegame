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
  // ---------------------------------------------------------------- Meridian Towers
  /** Eight years old and should be asleep. Runs on about four seconds of patience. */
  zib: {
    id: 'zib', manner: { size: 1.2, tempo: 1.22, settle: 0.42, hand: 1 }, gait: { bounce: 1.9, sway: 1.5, swing: 1.25, nod: 1.5, lift: 1.25, toe: 0.06, out: 6 }, stride: 0.72, rest: ['happy', 0.5], own: { curious: { f: { open: 1, brow: 0.7, openA: 0.06, pupil: 1.2, headR: 0.24, headY: 0.05, lean: 9, neck: -5, perk: 1, dart: 1.2 } } },
    talk: ['bounce', 'palms', 'thisbig', 'point'], loud: ['bounce', 'tada', 'thisbig', 'pump'], ask: ['tilt', 'bounce'], trail: ['rubneck', 'swingfeet'], beat: [0.8, 1.7], idle: [['bounce', 'happy', 3], ['yawn', 'sleepy', 2], ['scratch', 'curious', 1], ['swingfeet', null, 1]], idleEvery: [4, 9], hears: { nod: 0.6, tilt: 0.6, laughs: 'delighted', odd: 'tilt', oddFeel: 'confused' }, gaze: { lag: 0.06, stray: 0.30, away: [0.4, 1.0] }, volume: 1.15,
  },
  /** Very large, very careful. Has never once put a cup down loudly. */
  obb: {
    id: 'obb', manner: { size: 0.78, tempo: 0.74, settle: 0.86, hand: -1 }, gait: { bounce: 0.8, sway: 1.9, swing: 0.6, nod: 0.6, out: 9, wide: 0.03, toe: 0.14, stoop: 4 }, stride: 1.0, rest: ['relaxed', 0.8], own: { happy: { f: { open: 0.80, low: 0.30, brow: 0.35, headR: 0.05, chest: 2 }, m: { as: 'smile', w: 0.76, curve: 0.34 } } },
    talk: ['palms', 'nod', 'beat'], loud: ['palms', 'thisbig'], ask: ['tilt', 'halfshrug'], trail: ['bellyrub', 'rubneck'], beat: [1.9, 3.4], idle: [['bellyrub', 'relaxed', 2], ['sigh', 'relaxed', 2], ['stretch', null, 1]], idleEvery: [9, 17], hears: { nod: 0.8, tilt: 0.2, laughs: 'happy', odd: 'nod', oddFeel: 'happy' }, gaze: { lag: 0.18, stray: 0.08, away: [0.8, 1.6] }, volume: 0.85,
  },
  /** Sixteen. Has seen it. Whatever it is. */
  vesper: {
    id: 'vesper', manner: { size: 0.80, tempo: 0.94, settle: 0.72, hand: -1 }, gait: { bounce: 0.6, sway: 0.9, swing: 0.45, nod: 0.5, lean: -4, stoop: 7, out: -3 }, stride: 0.98, rest: ['bored', 0.7], own: { happy: { f: { open: 0.70, low: 0.30, brow: 0.2, browA: 0.2, headR: 0.08, perk: 0.2 }, m: { as: 'smirk', w: 0.62, curve: 0.24, skew: 0.12 } } },
    talk: ['halfshrug', 'flick', 'beat'], loud: ['flick', 'exasperated'], ask: ['tilt', 'halfshrug'], trail: ['lookaway', 'eyeroll'], beat: [1.8, 3.4], idle: [['sigh', 'bored', 2], ['nails', 'bored', 2], ['stretch', null, 1]], idleEvery: [7, 14], hears: { nod: 0.2, tilt: 0.3, laughs: 'happy', odd: 'eyeroll', oddFeel: 'disbelief' }, gaze: { lag: 0.13, stray: 0.22, away: [0.8, 1.9] }, volume: 0.8,
  },
  /** Losing at everything, enjoying all of it. */
  tam: {
    id: 'tam', manner: { size: 1.12, tempo: 1.12, settle: 0.45, hand: 1 }, gait: { bounce: 1.4, sway: 0.7, swing: 1.3, nod: 1.3, lift: 1.1, lean: 2, bend: 8 }, stride: 1.05, rest: ['happy', 0.45], own: {},
    talk: ['palms', 'beat', 'point', 'thisbig'], loud: ['exasperated', 'pump', 'palms'], ask: ['shrug', 'tilt'], trail: ['rubneck', 'scratch'], beat: [1.0, 2.0], idle: [['scratch', 'confused', 2], ['stretch', null, 1], ['bounce', 'happy', 1]], idleEvery: [6, 12], hears: { nod: 0.6, tilt: 0.4, laughs: 'delighted', odd: 'scratch', oddFeel: 'confused' }, gaze: { lag: 0.09, stray: 0.16, away: [0.5, 1.2] }, volume: 1.05,
  },
  /** Tall, unhurried, hasn't slept since Dot learned to say "why". */
  lune: {
    id: 'lune', manner: { size: 0.86, tempo: 0.84, settle: 0.92, hand: -1 }, gait: { bounce: 0.4, sway: 0.7, swing: 0.55, nod: 0.3, out: -2, stoop: -3, toe: -0.08 }, stride: 1.12, rest: ['relaxed', 0.7], own: { happy: { f: { open: 0.76, low: 0.34, brow: 0.35, headR: 0.09, chest: -2, perk: 0.2 }, m: { as: 'smile', w: 0.58, curve: 0.32 } } },
    talk: ['palms', 'beat', 'halfshrug'], loud: ['palms'], ask: ['tilt'], trail: ['sigh', 'lookaway'], beat: [1.8, 3.2], idle: [['sigh', 'relaxed', 2], ['stretch', null, 1], ['yawn', 'sleepy', 1]], idleEvery: [8, 16], hears: { nod: 0.7, tilt: 0.5, laughs: 'happy', odd: 'tilt', oddFeel: 'curious' }, gaze: { lag: 0.15, stray: 0.14, away: [0.8, 1.8] }, volume: 0.85,
  },
  /** Three and three quarters. Every feeling is the biggest one so far. */
  dot: {
    id: 'dot', manner: { size: 1.35, tempo: 1.3, settle: 0.35, hand: 1 }, gait: { bounce: 2.2, sway: 2.8, swing: 1.0, nod: 1.6, out: 22, wide: 0.02, toe: 0.12, lift: 1.2 }, stride: 0.56, rest: ['happy', 0.6], own: {},
    talk: ['point', 'bounce', 'thisbig'], loud: ['stomp', 'bounce', 'thisbig'], ask: ['tilt', 'point'], trail: ['tilt'], beat: [0.7, 1.4], idle: [['bounce', 'happy', 2], ['stomp', 'mischievous', 1], ['yawn', 'sleepy', 1], ['scratch', 'curious', 1]], idleEvery: [3, 8], hears: { nod: 0.4, tilt: 0.7, laughs: 'delighted', odd: 'tilt', oddFeel: 'confused' }, gaze: { lag: 0.05, stray: 0.35, away: [0.4, 0.9] }, volume: 1.2,
  },
  /** Retired from something. Dressed for it, in every way but the clothes. */
  colonel: {
    id: 'colonel', manner: { size: 0.95, tempo: 1.05, settle: 0.95, hand: -1 }, gait: { bounce: 0.7, sway: 0.2, swing: 1.5, nod: 0.2, lean: -2, stoop: -10, lift: 1.25, bend: -6 }, stride: 1.0, rest: ['proud', 0.55], own: { embarrassed: { f: { open: 0.95, brow: 0.4, lookX: 0.4, lookY: 0.2, chest: -5, shrug: 0.2, blink: 1.6 }, m: { as: 'flat', w: 0.5 } } },
    talk: ['beat', 'count', 'point'], loud: ['point', 'beat'], ask: ['tilt'], trail: ['behind', 'lookaway'], beat: [1.4, 2.6], idle: [['behind', 'proud', 3], ['shiver', 'uncomfortable', 2], ['stretch', null, 1]], idleEvery: [7, 13], hears: { nod: 0.7, tilt: 0.1, laughs: 'proud', odd: 'doubletake', oddFeel: 'disbelief' }, gaze: { lag: 0.08, stray: 0.10, away: [0.6, 1.2] }, volume: 1,
  },
  /** Has run a cafe on his own for eleven years and talks accordingly: to you, the kettle, the buns. */
  fig: {
    id: 'fig', manner: { size: 1.05, tempo: 1.2, settle: 0.6, hand: 1 }, gait: { bounce: 1.1, sway: 1.1, swing: 0.9, nod: 1, lean: 3 }, stride: 0.86, rest: ['happy', 0.6], own: {},
    talk: ['palms', 'beat', 'count', 'offer'], loud: ['tada', 'thisbig'], ask: ['offer', 'tilt'], trail: ['think', 'halfshrug'], beat: [1.0, 1.9], idle: [['tap', 'happy', 2], ['stretch', null, 1], ['nails', null, 1], ['think', 'concentrating', 1]], idleEvery: [6, 12], hears: { nod: 0.8, tilt: 0.3, laughs: 'delighted', odd: 'think', oddFeel: 'curious' }, gaze: { lag: 0.08, stray: 0.12, away: [0.5, 1.2] }, volume: 1,
  },
  /** Expecting a parcel. Has been expecting it for some time. */
  wren: {
    id: 'wren', manner: { size: 0.9, tempo: 1.15, settle: 0.6, hand: 1 }, gait: { bounce: 0.8, sway: 0.4, swing: 0.7, nod: 0.9, lean: 5, stoop: 3, bend: 14 }, stride: 1.06, rest: ['concentrating', 0.35], own: {},
    talk: ['count', 'beat', 'palms'], loud: ['exasperated', 'facepalm'], ask: ['palms', 'tilt'], trail: ['think', 'sigh'], beat: [1.3, 2.5], idle: [['think', 'concentrating', 2], ['tap', 'irritated', 2], ['sigh', 'exhausted', 1]], idleEvery: [6, 12], hears: { nod: 0.5, tilt: 0.3, laughs: 'relief', odd: 'doubletake', oddFeel: 'disbelief' }, gaze: { lag: 0.08, stray: 0.20, away: [0.6, 1.3] }, volume: 0.95,
  },
  // ---------------------------------------------------------------- the rest of Perigee Lane
  /** Runs on toast and apology. Neck arrives first, feet when they can. */
  early: {
    id: 'early', manner: { size: 1.35, tempo: 1.32, settle: 0.34, hand: -1 }, gait: { bounce: 1.7, sway: 1.5, swing: 1.45, nod: 2.2, lift: 1.35, lean: 5, out: 8, bend: 10, toe: 0.05 }, stride: 1.12, rest: ['happy', 0.6],
    own: { delighted: { f: { open: 1, low: 0.1, brow: 1, arch: 0.9, pupil: 1.2, headP: -0.08, chest: -6, perk: 1, glint: 1 }, m: { as: 'laugh', w: 0.8, open: 0.95 } }, embarrassed: { f: { open: 0.9, knit: -0.8, brow: 0.7, lookX: 0.5, lookY: -0.1, headP: 0.12, shrug: 1, neck: 14, blink: 2.4 }, m: { as: 'forced', w: 0.7 } as any } },
    talk: ['palms', 'thisbig', 'point', 'beat', 'exasperated'], loud: ['flail', 'thisbig', 'bigwave', 'pump'], ask: ['shrug', 'tilt', 'palms'], trail: ['rubneck', 'scratch', 'lookaway'], beat: [0.7, 1.5], idle: [['scratch', 'confused', 2], ['bounce', 'happy', 2], ['yawn', 'sleepy', 1], ['stretch', null, 1], ['think', 'curious', 1]], idleEvery: [3, 7], hears: { nod: 0.7, tilt: 0.5, laughs: 'delighted', odd: 'doubletake', oddFeel: 'confused' }, gaze: { lag: 0.05, stray: 0.40, away: [0.4, 1.1] }, volume: 1.25,
  },
  /** Has been carrying the shopping since before you were born. */
  dreel: {
    id: 'dreel', manner: { size: 0.7, tempo: 0.62, settle: 0.9, hand: -1 }, gait: { bounce: 0.7, sway: 1.6, swing: 0.5, nod: 1.3, toe: 0.12, lift: 0.8 }, stride: 1.05, rest: ['exhausted', 0.55], own: { happy: { f: { open: 0.62, low: 0.3, brow: 0.2, headR: 0.06 }, m: { as: 'flat', w: 0.5, curve: 0.14 } } },
    talk: ['nod', 'beat'], loud: ['shake'], ask: ['tilt'], trail: ['sigh', 'lookaway'], beat: [2.4, 4.2], idle: [['sigh', 'exhausted', 3], ['shake', 'disappointed', 1]], idleEvery: [9, 18], hears: { nod: 0.4, tilt: 0.1, laughs: 'relaxed', odd: 'shake', oddFeel: 'exhausted' }, gaze: { lag: 0.34, stray: 0.18, away: [1.2, 2.6] }, volume: 0.7,
  },
  /** An event wherever she goes. The lead is mostly for show. */
  vander: {
    id: 'vander', manner: { size: 1.15, tempo: 0.95, settle: 0.6, hand: 1 }, gait: {}, rest: ['happy', 0.45], own: {},
    talk: ['palms', 'flick', 'beat'], loud: ['exasperated', 'palms'], ask: ['tilt', 'palms'], trail: ['sigh', 'lookaway'], beat: [1.1, 2.2], idle: [['sigh', 'relaxed', 1], ['nod', 'happy', 1]], idleEvery: [9, 16], hears: { nod: 0.6, tilt: 0.4, laughs: 'delighted', odd: 'recoil', oddFeel: 'disbelief' }, gaze: { lag: 0.10, stray: 0.20, away: [0.6, 1.3] }, volume: 1.1,
  },
  /** Six pencils. Waiting for a bus as if it might be marked. */
  fenn: {
    id: 'fenn', manner: { size: 0.8, tempo: 1.35, settle: 0.7, hand: 1 }, gait: { bounce: 1.2, swing: 0.6, bend: 26, stoop: 4, lift: 1.1 }, stride: 0.8, rest: ['nervous', 0.35], own: {},
    talk: ['count', 'beat', 'point'], loud: ['clap', 'bounce'], ask: ['tilt', 'halfshrug'], trail: ['rubneck', 'lookaway'], beat: [0.9, 1.8], idle: [['tap', 'nervous', 2], ['shiver', 'nervous', 1], ['stretch', null, 1]], idleEvery: [7, 14], hears: { nod: 0.8, tilt: 0.3, laughs: 'happy', odd: 'recoil', oddFeel: 'uncomfortable' }, gaze: { lag: 0.05, stray: 0.30, away: [0.3, 0.8] }, volume: 0.85,
  },
  /** Four arms, one volume. */
  nino: {
    id: 'nino', manner: { size: 1.3, tempo: 1.1, settle: 0.5, hand: 1 }, gait: { bounce: 1.4, sway: 1.8, swing: 1.1, out: 10 }, rest: ['happy', 0.5], own: {},
    talk: ['palms', 'thisbig', 'exasperated', 'beat'], loud: ['tada', 'exasperated', 'thisbig'], ask: ['palms', 'offer'], trail: ['sigh', 'halfshrug'], beat: [0.8, 1.6], idle: [['stretch', null, 1], ['bellyrub', 'relaxed', 1]], idleEvery: [9, 16], hears: { nod: 0.7, tilt: 0.3, laughs: 'delighted', odd: 'exasperated', oddFeel: 'confused' }, gaze: { lag: 0.08, stray: 0.14, away: [0.5, 1.0] }, volume: 1.35,
  },
  /** The balcony sees all. */
  oort: {
    id: 'oort', manner: { size: 0.8, tempo: 0.8, settle: 0.85, hand: -1 }, gait: {}, rest: ['suspicious', 0.4], own: {},
    talk: ['flick', 'nod', 'beat'], loud: ['point'], ask: ['tilt'], trail: ['lookaway'], beat: [1.6, 3], idle: [['nails', 'smug', 1], ['sigh', 'bored', 1]], idleEvery: [9, 18], hears: { nod: 0.4, tilt: 0.3, laughs: 'smug', odd: 'shake', oddFeel: 'disbelief' }, gaze: { lag: 0.18, stray: 0.05, away: [0.5, 1] }, volume: 0.8,
  },
  /** The law. */
  pip: {
    id: 'pip', manner: { size: 1.25, tempo: 1.35, settle: 0.5, hand: -1 }, gait: { bounce: 1.8, swing: 1.4 }, stride: 0.62, rest: ['proud', 0.5], own: {},
    talk: ['point', 'beat', 'bounce'], loud: ['point', 'pump'], ask: ['tilt'], trail: ['tilt'], beat: [0.8, 1.6], idle: [['nod', 'proud', 1]], idleEvery: [6, 12], hears: { nod: 0.5, tilt: 0.5, laughs: 'delighted', odd: 'tilt', oddFeel: 'suspicious' }, gaze: { lag: 0.05, stray: 0.24, away: [0.3, 0.9] }, volume: 1.2,
  },
  mum: {
    id: 'mum', manner: { size: 1, tempo: 1.05, settle: 0.65, hand: -1 }, gait: { bounce: 0.9, sway: 1.1 }, stride: 1.1, rest: ['happy', 0.4], own: {},
    talk: ['palms', 'beat', 'offer'], loud: ['point', 'hips'], ask: ['tilt', 'onehip'], trail: ['sigh'], beat: [1.2, 2.4], idle: [['onehip', null, 1], ['sigh', 'relaxed', 1]], idleEvery: [9, 18], hears: { nod: 0.8, tilt: 0.5, laughs: 'happy', odd: 'onehip', oddFeel: 'disbelief' }, gaze: { lag: 0.10, stray: 0.12, away: [0.5, 1.2] }, volume: 1.1,
  },
  dad: {
    id: 'dad', manner: { size: 0.75, tempo: 0.75, settle: 0.85, hand: 1 }, gait: { sway: 1.8 }, rest: ['relaxed', 0.6], own: {},
    talk: ['nod', 'halfshrug', 'beat'], loud: ['palms'], ask: ['tilt'], trail: ['think'], beat: [1.8, 3.2], idle: [['nod', 'relaxed', 1]], idleEvery: [9, 18], hears: { nod: 0.8, tilt: 0.2, laughs: 'happy', odd: 'nod', oddFeel: 'curious' }, gaze: { lag: 0.24, stray: 0.20, away: [1, 2] }, volume: 0.8,
  },
  nib: {
    id: 'nib', manner: { size: 1.3, tempo: 1.4, settle: 0.36, hand: 1 }, gait: { bounce: 2 }, stride: 0.56, rest: ['delighted', 0.4], own: {},
    talk: ['point', 'thisbig', 'bounce'], loud: ['pump', 'thisbig'], ask: ['tilt'], trail: ['tilt'], beat: [0.7, 1.4], idle: [['nod', 'mischievous', 1]], idleEvery: [5, 10], hears: { nod: 0.4, tilt: 0.7, laughs: 'delighted', odd: 'tilt', oddFeel: 'confused' }, gaze: { lag: 0.04, stray: 0.4, away: [0.3, 0.9] }, volume: 1.2,
  },
  /** Loves the job. The job is trying to kill him. */
  presto: {
    id: 'presto', manner: { size: 1.2, tempo: 1.35, settle: 0.4, hand: -1 }, gait: {}, rest: ['happy', 0.7], own: {},
    talk: ['beat', 'palms', 'nod'], loud: ['tada', 'flail', 'pump'], ask: ['tilt', 'shrug'], trail: ['rubneck'], beat: [0.8, 1.6], idle: [['nod', 'happy', 1], ['stretch', null, 1]], idleEvery: [6, 12], hears: { nod: 0.7, tilt: 0.4, laughs: 'delighted', odd: 'tilt', oddFeel: 'confused' }, gaze: { lag: 0.04, stray: 0.12, away: [0.3, 0.8] }, volume: 1,
  },
}
/** manners for people without names. A dozen ways of sitting at a table; the rest is what they're wearing */
const some = (id: string, o: Partial<Profile>) => { PROFILES[id] = { ...PLAIN, id, ...o } }
some('x.jolly', { manner: { size: 1.25, tempo: 1.05, settle: 0.45, hand: 1 }, gait: { bounce: 1.4, sway: 1.6, out: 8 }, rest: ['happy', 0.7], talk: ['palms', 'thisbig', 'beat'], loud: ['thisbig', 'tada'], ask: ['palms', 'offer'], beat: [0.8, 1.6], hears: { nod: 0.7, tilt: 0.3, laughs: 'delighted', odd: 'laugh', oddFeel: 'delighted' }, volume: 1.2 })
some('x.weary', { manner: { size: 0.75, tempo: 0.72, settle: 0.9, hand: -1 }, gait: { bounce: 0.6, sway: 1.4, swing: 0.5, stoop: 6 }, rest: ['exhausted', 0.6], talk: ['nod', 'halfshrug'], loud: ['exasperated', 'facepalm'], ask: ['tilt'], trail: ['sigh'], beat: [1.8, 3], idle: [['sigh', 'exhausted', 3], ['yawn', 'sleepy', 2], ['rubneck', null, 1]], idleEvery: [7, 14], hears: { nod: 0.6, tilt: 0.1, laughs: 'relaxed', odd: 'sigh', oddFeel: 'exhausted' }, gaze: { lag: 0.28, stray: 0.2, away: [1, 2.2] }, volume: 0.8 })
some('x.shy', { manner: { size: 0.7, tempo: 1.15, settle: 0.7, hand: -1 }, gait: { bounce: 0.8, swing: 0.6, stoop: 6 }, rest: ['nervous', 0.35], talk: ['beat', 'halfshrug'], loud: ['hide'], ask: ['tilt'], trail: ['rubneck', 'lookaway'], hears: { nod: 0.7, tilt: 0.4, laughs: 'happy', odd: 'hide', oddFeel: 'embarrassed' }, gaze: { lag: 0.06, stray: 0.4, away: [0.5, 1.2] }, volume: 0.85 })
some('x.kid', { manner: { size: 1.35, tempo: 1.35, settle: 0.34, hand: 1 }, gait: { bounce: 2, sway: 2, swing: 1.2, nod: 1.5, out: 14, lift: 1.25 }, stride: 0.6, rest: ['happy', 0.6], talk: ['point', 'bounce', 'thisbig'], loud: ['flail', 'thisbig', 'pump'], ask: ['shrug', 'tilt'], trail: ['scratch'], beat: [0.6, 1.3], idle: [['bounce', 'happy', 2], ['scratch', 'curious', 1], ['stretch', null, 1], ['stomp', 'mischievous', 1]], idleEvery: [3, 7], hears: { nod: 0.4, tilt: 0.6, laughs: 'delighted', odd: 'laugh', oddFeel: 'delighted' }, gaze: { lag: 0.05, stray: 0.4, away: [0.4, 1] }, volume: 1.25 })
some('x.teen', { manner: { size: 0.8, tempo: 0.8, settle: 0.85, hand: 1 }, gait: { bounce: 0.6, sway: 1.5, swing: 0.6, stoop: 9, toe: 0.1 }, rest: ['bored', 0.6], talk: ['halfshrug', 'flick'], loud: ['eyeroll', 'exasperated'], ask: ['halfshrug'], trail: ['eyeroll', 'lookaway'], beat: [1.6, 2.8], idle: [['nails', 'bored', 2], ['sigh', 'bored', 2], ['eyeroll', null, 1]], idleEvery: [5, 11], hears: { nod: 0.2, tilt: 0.1, laughs: 'smug', odd: 'eyeroll', oddFeel: 'embarrassed' }, gaze: { lag: 0.24, stray: 0.4, away: [1, 2.5] }, volume: 0.9 })
some('x.elder', { manner: { size: 0.8, tempo: 0.78, settle: 0.85, hand: -1 }, gait: { bounce: 0.6, sway: 1.3, swing: 0.4, stoop: 10, lift: 0.8 }, stride: 0.75, rest: ['relaxed', 0.6], talk: ['beat', 'nod', 'flick'], loud: ['point', 'exasperated'], ask: ['tilt'], trail: ['lookaway', 'sigh'], beat: [1.5, 2.8], hears: { nod: 0.7, tilt: 0.4, laughs: 'happy', odd: 'tilt', oddFeel: 'confused' }, gaze: { lag: 0.2, stray: 0.14, away: [0.8, 1.8] }, volume: 0.95 })
some('x.grand', { manner: { size: 1.05, tempo: 0.85, settle: 0.8, hand: 1 }, gait: { bounce: 0.6, sway: 1, stoop: -6 }, rest: ['smug', 0.35], talk: ['flick', 'palms'], loud: ['palms', 'exasperated'], ask: ['tilt'], trail: ['sigh', 'eyeroll'], beat: [1.2, 2.2], hears: { nod: 0.3, tilt: 0.4, laughs: 'forced', odd: 'recoil', oddFeel: 'disbelief' }, gaze: { lag: 0.14, stray: 0.1, away: [0.6, 1.2] }, volume: 1 })
some('x.fuss', { manner: { size: 1.0, tempo: 1.3, settle: 0.55, hand: -1 }, gait: { bounce: 1.1, swing: 0.8, bend: 18, lean: 3 }, rest: ['concern', 0.3], talk: ['count', 'beat', 'palms'], loud: ['exasperated', 'clap'], ask: ['palms', 'tilt'], trail: ['think', 'sigh'], beat: [0.8, 1.7], idle: [['tap', 'nervous', 2], ['count', 'concentrating', 1], ['sigh', null, 1]], idleEvery: [5, 10], hears: { nod: 0.7, tilt: 0.3, laughs: 'relief', odd: 'doubletake', oddFeel: 'concern' }, gaze: { lag: 0.06, stray: 0.3, away: [0.4, 0.9] }, volume: 1.05 })
some('x.dry', { manner: { size: 0.7, tempo: 0.95, settle: 0.92, hand: -1 }, gait: { bounce: 0.5, sway: 0.4, swing: 0.7 }, rest: ['neutral', 0], talk: ['halfshrug', 'nod', 'beat'], loud: ['eyeroll'], ask: ['tilt'], trail: ['lookaway'], beat: [1.8, 3.2], hears: { nod: 0.3, tilt: 0.3, laughs: 'smug', odd: 'eyeroll', oddFeel: 'disbelief' }, gaze: { lag: 0.12, stray: 0.05, away: [0.5, 1] }, volume: 0.75 })
some('x.proud', { manner: { size: 1.2, tempo: 0.95, settle: 0.7, hand: 1 }, gait: { bounce: 1, sway: 0.9, swing: 1.2, stoop: -8, out: 5 }, rest: ['proud', 0.45], talk: ['palms', 'thisbig', 'point'], loud: ['tada', 'pump'], ask: ['palms'], trail: ['halfshrug'], beat: [1, 2], hears: { nod: 0.6, tilt: 0.2, laughs: 'proud', odd: 'doubletake', oddFeel: 'disbelief' }, volume: 1.15 })

export const profile = (id: string) => PROFILES[id] ?? { ...PLAIN, id }
