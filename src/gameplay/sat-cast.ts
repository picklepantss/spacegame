/** Tonight's customers. Who they came with, which table, what they'd say if you leant over, and the people who have to bring it all out. */
import type { Emotion } from '../acting/expressions'
import { dozes, eats, Guest, knits, Layer, PartyOpts, phones, plays, reads, sips, waits } from '../life/party'
import type { Says } from '../life/service'
import type { Thing } from '../render/things'
import { dressed, KID, Part } from './folk'

type Look = Parameters<typeof dressed>[0]
type More = { kid?: 1; size?: number; head?: number; swing?: number; wave?: OscillatorType; does?: () => Layer; with?: (g: Guest) => void; one?: boolean }
const p = (kind: string, is: string, hz: number, look: Look, o: More = {}): Part => ({ kind, look: dressed(look, { ...(o.kid ? KID : {}), ...(o.head ? { head: o.head } : {}), ...(o.one ? { one: true } : {}) }), is, voice: { hz, wave: o.wave ?? (hz < 175 ? 'sawtooth' : undefined) }, kid: !!o.kid, size: o.size, swing: o.swing ?? (o.kid ? 1 : 0), does: o.does ?? (() => waits()), with: o.with })
const mug = (g: Guest) => { g.has('mug', 'handR', { level: true, at: [0, -0.055, 0.02] }) }, C = '#ead9bd', K = '#f2e0c1', GOWN = '#5e4f9e', BOWL = '#c8433f'

export const PEOPLE: Record<string, Part> = {
  // ---------------------------------------------- booth one: the Throckmortons, all of them, twice
  't.mum': p('stack', 'x.weary', 235, ['#d9a07a', '#b57c5a', '#3f6a66', C, 0, ['hair', 'beads'], '#8a4a3a', '#e2b04a']), 't.dad': p('stack', 'x.proud', 130, ['#c98f6a', '#a56f4e', '#d9a441', '#7a3f35', 4, ['tash'], '#5a3a30']),
  't.0': p('stack', 'x.teen', 220, ['#d9a07a', '#b57c5a', '#5a4a72', '#c9808a', 1, ['cap'], '#3f3a5c', '#c65a38'], { kid: 1, size: 0.86, does: () => plays() }), 't.1': p('stack', 'x.kid', 360, ['#e2ab84', '#bd8462', '#c65a38', C, 1, ['bow'], '#e2b04a', '#b5442f'], { kid: 1, size: 0.72 }), 't.2': p('stack', 'x.kid', 390, ['#d9a07a', '#b57c5a', '#5fa9ae', C, 3], { kid: 1, size: 0.66 }), 't.3': p('stack', 'x.kid', 420, ['#e2ab84', '#bd8462', '#d9a441', '#b5442f', 2, ['party'], '#5fa9ae', C], { kid: 1, size: 0.60 }), 't.4': p('stack', 'x.kid', 455, ['#e8b48e', '#c48c6a', C, '#c9573f', 1, ['napkin']], { kid: 1, size: 0.52, head: 1.34 }),
  // ---------------------------------------------- booth two: somebody is six
  'b.wilf': p('fuzz', 'x.kid', 430, ['#f0b050', '#c8842c', '#c8433f', C, 0, ['party'], '#c8433f', '#f2e0c1', '#3f6a66'], { kid: 1, size: 0.88 }), 'b.flat': p('flat', 'x.kid', 400, ['#8fc4a8', '#639a88', '#c65a38', C, 1, ['party'], '#5fa9ae', '#e2b04a'], { kid: 1, size: 0.72 }), 'b.ket': p('kettle', 'x.kid', 380, ['#c97a4c', '#a55d38', '#5f7fb0', C, 3, ['party'], '#e2b04a', '#8a4a5a'], { kid: 1, size: 0.70 }), 'b.lump': p('lump', 'x.kid', 300, ['#b58ad0', '#8f66aa', '#3f6a66', '#e8a02c', 0, ['party'], '#c65a38', C], { kid: 1, size: 0.80 }), 'b.stalk': p('stalk', 'x.kid', 460, ['#7fc4c0', '#57989a', '#d9a441', '#b5442f', 3, ['party'], '#6d5fb0', C], { kid: 1, size: 0.62 }), 'b.dad': p('fuzz', 'x.weary', 140, ['#d89838', '#a87020', '#4c5f8a', C, 0, ['bow'], '#c65a38', C], { size: 1.12 }),
  // ---------------------------------------------- two small tables
  'd.a': p('drip', 'x.shy', 170, ['#8fb0d0', '#6788a8', '#8a4a5a', C, 0, ['bow'], '#c8433f', '#e2b04a']), 'd.b': p('stalk', 'x.shy', 270, ['#e8809f', '#c55c80', '#3f6a66', '#e2b04a', 3, ['beads'], '#8a3f5c', '#ead9bd']),
  critic: p('shell', 'x.dry', 150, ['#a9b48a', '#7f8b62', '#4a4a5c', C, 0, ['specs', 'dicky'], '#6b4470', '#c49a4a'], { does: () => reads('paper') }), 'critic.b': p('float', 'x.grand', 290, ['#c0a4e4', '#957ab8', '#8a4a5a', '#e2b04a', 3, ['beads'], '#c8619a', '#e2b04a'], { does: () => sips(false), with: mug, wave: 'sine' }),
  // ---------------------------------------------- booth three: they're not with anybody
  'n.0': p('stalk', 'x.teen', 240, ['#8fb58c', '#658a66', '#5a4a72', '#e2b04a', 1, ['cap'], '#b5442f', C], { size: 0.92 }), 'n.1': p('flat', 'x.teen', 260, ['#d99a72', '#b27550', '#3a3f5a', '#c9808a', 2, ['bobble'], '#6d5fb0', C], { size: 0.92, does: () => phones(), with: g => g.has('phone', 'handR') }), 'n.2': p('drip', 'x.teen', 180, ['#b2cc55', '#87a035', '#c65a38', C, 1, ['hair'], '#5a4a72', '#3a3f5a'], { size: 0.86, one: true }), 'n.3': p('kettle', 'x.teen', 210, ['#a888c8', '#806392', '#d9a441', '#5a4a72', 1, ['cap'], '#3f6a66', '#e2b04a'], { size: 0.88, does: () => plays() }), 'n.4': p('stack', 'x.teen', 205, ['#7f9fb8', '#5c7c96', '#8a4a5a', '#e0a060', 1], { size: 0.88 }),
  // ---------------------------------------------- booth four: the Gutter Balls
  'g.cap': p('lump', 'x.jolly', 105, ['#c7765a', '#a0563e', BOWL, K, 2, ['cap', 'tash'], BOWL, K], { size: 1.04 }), 'g.1': p('kettle', 'x.jolly', 210, ['#d08a58', '#aa683e', BOWL, K, 2, ['hair'], '#8a4a3a', '#e2b04a']), 'g.2': p('fuzz', 'x.proud', 150, ['#86b4d4', '#5f8cac', BOWL, K, 0, ['cap'], BOWL, K]), 'g.3': p('shell', 'x.elder', 220, ['#d8a878', '#b28254', BOWL, K, 2, ['specs'], '#7a5a3a', K]), 'g.4': p('stalk', 'x.fuss', 260, ['#c0a4e4', '#957ab8', BOWL, K, 2, ['cap'], BOWL, K]),
  // ---------------------------------------------- the long table: the Perigee Community Choir, and it's been a good rehearsal
  'c.maj': p('drip', 'x.grand', 250, ['#e8a0a8', '#c27880', GOWN, K, 0, ['hair', 'beads'], '#cfc6d2', '#e2b04a']), 'c.1': p('kettle', 'x.jolly', 120, ['#c97a4c', '#a55d38', GOWN, K, 0, ['tash'], '#4a4a5c']), 'c.2': p('lump', 'x.jolly', 95, ['#7fb8b0', '#5a948e', GOWN, K, 0]), 'c.3': p('flat', 'x.weary', 190, ['#9ad0b4', '#6da890', GOWN, K, 0, ['specs'], '#5a4a72', '#5a4a72']), 'c.4': p('stalk', 'x.elder', 240, ['#d8b86a', '#ae8f46', GOWN, K, 0, ['hair'], '#d6cadd', '#e2b04a']), 'c.5': p('shell', 'x.grand', 280, ['#c99ad0', '#a878b2', GOWN, K, 0, ['beads'], '#8a4a5a', '#e2b04a']), 'c.6': p('stack', 'x.proud', 140, ['#8fb0d0', '#6788a8', GOWN, K, 0, ['tash'], '#3a3f5a', '#3a3f5a']), 'c.7': p('float', 'x.shy', 330, ['#9fd4d0', '#6fa8a8', GOWN, K, 0, ['bow'], '#e2b04a', K], { wave: 'sine' }), 'c.8': p('fuzz', 'x.fuss', 310, ['#c77f9a', '#a05c76', GOWN, K, 0, ['specs'], '#5a4a72', '#e2b04a']),
  // ---------------------------------------------- booth five: a night out
  'p.dad': p('lump', 'x.weary', 90, ['#9ab07a', '#748a58', '#4c5f8a', C, 0, ['tash'], '#5a4a3a'], { does: () => dozes() }), 'p.mum': p('lump', 'x.weary', 200, ['#a9bd86', '#829964', '#c9808a', C, 3, ['hair'], '#8a4a3a', '#e2b04a'], { does: () => dozes() }), 'p.baby': p('lump', 'x.kid', 480, ['#b8cc94', '#90a870', '#f2e0c1', '#c9573f', 1, ['napkin', 'bow'], '#e2b04a', '#c8433f'], { kid: 1, size: 0.58, head: 1.25 }), 'p.gran': p('fuzz', 'x.elder', 250, ['#d6cadd', '#a99ab2', '#5c8a78', C, 0, ['specs'], '#5c8a78', '#e2b04a'], { does: () => knits() }),
  // ---------------------------------------------- the table for everybody else. Cards
  'k.high': p('stalk', 'x.dry', 145, ['#c9b25a', '#a08a3a', '#3f6a66', C, 4, ['cap'], '#3f6a66', C]), 'k.tub': p('float', 'x.dry', 260, ['#e2b85c', '#b8903c', '#5a4a72', C, 1, ['cap'], '#5a4a72', '#e2b04a'], { wave: 'sine' }), 'k.wide': p('lump', 'x.dry', 80, ['#7f9fb8', '#5c7c96', '#8a4a5a', '#e2b04a', 4, ['tash', 'cap'], '#4a4a5c', '#b5442f'], { size: 1.18 }), 'k.wee': p('flat', 'x.fuss', 340, ['#e8a07a', '#c07a56', '#5f7f4a', C, 2, ['specs'], '#5a4a3a'], { size: 0.66 }),
  // ---------------------------------------------- booth six: since lunch
  regular: p('kettle', 'x.elder', 115, ['#a9a0b8', '#847a94', '#6d7a48', C, 4, ['cap', 'tash'], '#6d7a48', '#e8ddd0'], { does: () => sips(true, [6, 14]), with: mug }),
  // ---------------------------------------------- two more small tables
  'x.him': p('shell', 'x.fuss', 135, ['#d79a7c', '#b87862', '#4c5f8a', C, 0, ['cap'], '#8a4a5a', '#e2b04a']), 'x.her': p('shell', 'x.dry', 265, ['#c98a94', '#a86a74', '#8a4a5a', C, 0, ['beads'], '#5fa9ae', '#e2b04a']), 'w.a': p('flat', 'x.jolly', 300, ['#d8c46a', '#b09c42', '#c65a38', C, 1, ['bow'], '#3f6a66', C]), 'w.b': p('flat', 'x.jolly', 302, ['#d8c46a', '#b09c42', '#3f6a66', C, 1, ['bow'], '#c65a38', C]),
  // ---------------------------------------------- booth eight: Big Sue is having the Event Horizon
  'e.sue': p('lump', 'x.proud', 165, ['#d99a72', '#b27550', '#d9a441', '#4a4a5c', 0, ['cap', 'napkin'], '#d9a441', '#4a4a5c'], { size: 1.20 }), 'e.1': p('fuzz', 'x.jolly', 120, ['#8fb58c', '#658a66', '#d9a441', C, 0, ['cap'], '#d9a441', '#4a4a5c']), 'e.2': p('stalk', 'x.jolly', 190, ['#c7765a', '#a0563e', '#d9a441', C, 0, ['cap'], '#d9a441', '#4a4a5c']), 'e.3': p('kettle', 'x.fuss', 230, ['#7fc4c0', '#57989a', '#d9a441', C, 0, ['cap'], '#d9a441', '#4a4a5c']), 'e.4': p('drip', 'x.weary', 140, ['#b9a4d8', '#8f7bb0', '#d9a441', C, 0, ['cap'], '#d9a441', '#4a4a5c']),
  // ---------------------------------------------- booth nine: the book club
  'r.0': p('shell', 'x.grand', 255, ['#e0b0b8', '#b8868e', '#3f6a66', '#e2b04a', 3, ['bow', 'beads'], '#c8433f', '#e2b04a']), 'r.1': p('stalk', 'x.shy', 210, ['#9ab07a', '#748a58', '#5a4a72', C, 0, ['hair'], '#8a4a3a', '#e2b04a']), 'r.2': p('drip', 'x.dry', 155, ['#c9b25a', '#a08a3a', '#c65a38', C, 2, ['specs'], '#4a4a5c']), 'r.3': p('fuzz', 'x.fuss', 290, ['#d8a878', '#b28254', '#6d5fb0', C, 0, ['specs', 'bow'], '#6d5fb0', '#e2b04a']),
  // ---------------------------------------------- on the stools
  's.night': p('stalk', 'x.weary', 230, ['#a6d6bc', '#78b096', '#f2e0c1', '#5fa9ae', 0, ['cap'], '#f2e0c1', '#c8433f'], { does: () => sips(true, [4, 9]), with: mug }), 's.lorry': p('lump', 'x.dry', 85, ['#a888b8', '#806392', '#4c5f8a', '#e2b04a', 4, ['cap', 'tash'], '#b5442f', C], { does: () => reads('paper') }), 's.kid': p('drip', 'x.kid', 380, ['#e8a08a', '#c07a64', '#5fa9ae', C, 1, ['bobble'], '#c8433f', C], { kid: 1, size: 0.62 }), 's.gran': p('drip', 'x.elder', 220, ['#d89080', '#b06c5c', '#8a6a86', C, 3, ['hair', 'specs'], '#d6cadd', '#8a6a86'], { size: 0.88 }), 's.alone': p('float', 'x.shy', 240, ['#7fb8d8', '#5a90b0', '#5a4a72', C, 0], { does: () => reads('book'), wave: 'sine' }),
  // ---------------------------------------------- waiting to be seated
  'q.dad': p('stalk', 'x.weary', 125, ['#d8965e', '#b27144', '#3f6a66', C, 4, ['cap'], '#3f6a66', C]), 'q.mum': p('kettle', 'x.fuss', 240, ['#d8a08a', '#b07a66', '#c65a38', C, 0, ['hair'], '#8a4a3a', '#e2b04a'], { with: g => g.has('bag', 'handL', { level: true, at: [0, -0.05, 0] }) }), 'q.kid': p('stalk', 'x.kid', 410, ['#e2a070', '#bc7a50', '#d9a441', '#b5442f', 1, ['bobble'], '#c8433f', C], { kid: 1, size: 0.60 }), 'q.gran': p('stalk', 'x.elder', 215, ['#c98a5a', '#a46a40', '#8a6a86', C, 0, ['specs', 'hair'], '#d6cadd', '#8a6a86'], { does: () => dozes(), size: 0.9 }),
  // ---------------------------------------------- where the crayons are
  'y.a': p('fuzz', 'x.kid', 440, ['#7fb8b0', '#5a948e', '#c65a38', C, 0, ['bow'], '#c8433f', C], { kid: 1, size: 0.80 }), 'y.b': p('kettle', 'x.kid', 400, ['#dba06a', '#b87a4a', '#6d5fb0', C, 3], { kid: 1, size: 0.62 }), slide: p('flat', 'x.kid', 420, ['#c0a4e4', '#957ab8', '#d9a441', '#7a3f35', 1, ['cap'], '#c8433f', C], { kid: 1, size: 0.74 }),
  // ---------------------------------------------- on shift
  basil: p('kettle', 'x.shy', 190, ['#7f9fb8', '#5c7c96', '#c65a38', K, 0, ['apron', 'boat'], '#5a4a72', '#e2b04a'], { size: 0.96 }),
  lumley: p('drip', 'x.weary', 135, ['#a3b0a4', '#7c8a80', '#31797a', '#f0e8e8', 0, ['apron', 'boat', 'dicky'], '#5a4a72', '#e2b04a', '#4a4a5c']), dibs: p('fuzz', 'x.fuss', 350, ['#f2b84a', '#c98a28', '#d14a35', K, 0, ['apron', 'boat', 'dicky'], '#5a4a72', '#e2b04a', '#d14a35'], { size: 1.04 }), mabel: p('stack', 'x.dry', 200, ['#d98a72', '#b4664e', '#31797a', K, 0, ['apron', 'boat', 'dicky'], '#5a4a72', '#e2b04a']), ledger: p('shell', 'x.proud', 285, ['#b7a0c4', '#8f789c', '#4a2f45', K, 0, ['specs', 'bun', 'dicky'], '#7a3f55', '#e2b04a']),
}

export interface Booth { slot: number; seats: number[]; who: string[]; o: PartyOpts; likes: Thing[]; /** on the table when he walks in */ on?: Thing | null; /** at everybody's elbow */ cup?: Thing | null; /** whatever comes, they carry on */ keep?: string[]; by?: string; odd?: boolean; /** never bothers the staff */ self?: boolean; /** can be left out, if the telephone's struggling */ spare?: boolean; /** and anything else, relative to the middle */ also?: [Thing, number, number, number?][] }
const Q = (s: string, e?: Emotion): [string, Emotion] => [s, e ?? 'happy']
export const FULL: Record<string, Booth> = {
  throck: { slot: 0, seats: [0, 1, 2, 3, 4, 5, 6], who: ['t.dad', 't.1', 't.2', 't.4', 't.3', 't.0', 't.mum'], likes: ['pizza', 'lasagne', 'chips'], on: 'pizza5', cup: 'glass', also: [['bread', 0.36, 0.1]], o: { gap: [0.6, 2.2], bits: { count: 1.6, row: 1.5, show: 1.4 }, hello: [Q('You\u2019re not one of ours, are you?', 'suspicious')], talks: [
    [[6, 'Elbows OFF the table.', 'irritated'], [1, 'All FOUR?', 'disbelief', 'exasperated']],
    [[0, 'Five, six, seven\u2026 eight.', 'concentrating', 'count'], [6, 'We\u2019ve only GOT seven.', 'suspicious'], [0, '\u2026He can stay.', 'neutral']],
    [[2, 'She\u2019s got more than ME.', 'irritated', 'point'], [6, 'She\u2019s got the same as you.', 'exhausted'], [2, 'She\u2019s got it in MORE HANDS.', 'disbelief']],
    [[3, 'I need the toilet.', 'innocent'], [6, 'You\u2019ve just BEEN.', 'exhausted'], [3, 'It\u2019s gone round the other SIDE.', 'panicked']],
    [[5, 'Is this us being NORMAL?', 'bored'], [6, 'Yes.', 'exhausted'], [5, 'Can we go home?', 'innocent']]] } },
  birthday: { slot: 1, seats: [0, 1, 2, 3, 4, 5], who: ['b.dad', 'b.stalk', 'b.wilf', 'b.ket', 'b.flat', 'b.lump'], likes: ['wobbler', 'sundae', 'chips'], on: 'cake', cup: 'glass', self: true, also: [['present', -0.40, 0.24, 1.0], ['chips', 0.38, -0.18, 1]], o: { gap: [0.6, 2], bits: { giggle: 1.8, show: 1.5, toast: 0.6 }, hello: [Q('I\u2019m SIX!', 'proud'), Q('Do you want CAKE?', 'excited')], talks: [
    [[2, 'I\u2019m SIX.', 'proud'], [4, 'I\u2019m six and a HALF.', 'smug'], [2, '\u2026It\u2019s MY birthday.', 'irritated']],
    [[3, 'Is it jelly?', 'curious'], [5, 'It\u2019s LOOKING at me.', 'nervous'], [3, 'Eat the back, then.', 'neutral']],
    [[0, 'Who wants to go HOME?', 'exhausted'], [1, 'NOBODY!', 'delighted', 'pump'], [0, 'No. Quite right.', 'sad', 'sigh']],
    [[2, 'How old are YOU, Dad?', 'curious'], [0, 'At which end of the evening?', 'exhausted']]] } },
  date: { slot: 2, seats: [0, 1], who: ['d.a', 'd.b'], likes: ['soup', 'comet', 'melt'], on: 'candle', cup: 'glass', o: { gap: [2, 5], bits: { quiet: 3, row: 0, whisper: 0, tell: 0.4 }, talks: [
    [[0, 'So. Do you, um. Eat?', 'nervous'], [1, 'I\u2019ve been KNOWN to.', 'nervous'], [0, 'Great. GREAT.', 'forced']],
    [[0, 'I like your eyes.', 'embarrassed'], [1, 'Which one?', 'curious'], [0, '\u2026Is there a WRONG one?', 'panicked']],
    [[1, 'Is it me, or is the room moving?', 'affection'], [0, 'The room\u2019s moving.', 'neutral'], [1, 'Oh.', 'disappointed'], [0, 'It might ALSO be you.', 'panicked', 'rubneck']],
    [[0, 'Do you come round here often?', 'smug'], [1, 'Every nine minutes.', 'delighted', 'stifle']]] } },
  critic: { slot: 2, seats: [2, 3], who: ['critic', 'critic.b'], likes: ['margherita', 'soup'], on: 'soup', cup: null, keep: ['critic', 'critic.b'], o: { gap: [3, 7], bits: { quiet: 3, toast: 0 }, talks: [
    [[0, 'Interesting.', 'neutral'], [1, 'What is, dear?', 'bored'], [0, 'Nine letters. \u201CFascinating.\u201D', 'concentrating']],
    [[1, 'Everybody\u2019s staring at you.', 'suspicious'], [0, 'It\u2019s the PENCIL.', 'neutral'], [1, 'They think you\u2019re SOMEBODY.', 'smug']],
    [[0, 'Dreadful.', 'disgusted'], [1, 'The soup?', 'concern'], [0, 'The CLUE.', 'irritated']]] } },
  teens: { slot: 3, seats: [0, 1, 2, 3, 5], who: ['n.0', 'n.1', 'n.2', 'n.3', 'n.4'], likes: ['chips'], on: 'chips', cup: 'glass', keep: ['n.1', 'n.3'], o: { gap: [1.2, 4], bits: { giggle: 0, tell: 2, whisper: 1.6, quiet: 1.4 }, hello: [Q('\u2026Hey.', 'bored')], talks: [
    [[0, 'This place used to be good.', 'bored'], [2, 'We came YESTERDAY.', 'confused'], [0, 'Yeah. It was good.', 'bored']],
    [[4, 'You finishing that chip?', 'curious'], [2, 'I\u2019m saving it.', 'suspicious'], [4, 'For WHAT?', 'disbelief', 'exasperated']],
    [[0, 'My mum\u2019s over there. Don\u2019t look.', 'nervous'], [2, 'She\u2019s WAVING.', 'delighted'], [0, 'DON\u2019T LOOK.', 'panicked', 'hide']],
    [[3, 'One chips. Five forks.', 'neutral'], [2, 'It\u2019s called SHARING.', 'proud'], [0, 'It\u2019s called SEVEN PENCE.', 'bored']]] } },
  bowling: { slot: 4, seats: [0, 1, 2, 3, 4], who: ['g.1', 'g.2', 'g.cap', 'g.3', 'g.4'], likes: ['pizza', 'melt', 'lasagne'], on: 'pizza2', cup: 'mug', also: [['jug', 0.34, 0.12]], o: { gap: [0.6, 2.4], bits: { toast: 2.4, tell: 2.4, row: 0.8 }, hello: [Q('Can you BOWL, son?', 'excited')], talks: [
    [[2, 'To the GUTTER BALLS!', 'proud', 'pump'], [1, 'We LOST.', 'sad'], [2, 'To the GUTTER BALLS!!', 'proud', 'pump']],
    [[4, 'How many did I knock down?', 'nervous'], [0, 'Pins?', 'innocent'], [4, '\u2026Yes.', 'suspicious'], [0, 'None. Two waiters.', 'affection']],
    [[1, 'I HAD it.', 'proud', 'thisbig'], [3, 'You had it in the wrong LANE.', 'exhausted']],
    [[2, 'It\u2019s not about WINNING.', 'proud'], [3, 'It never has been.', 'sad']]] } },
  choir: { slot: 5, seats: [0, 1, 2, 3, 4, 5, 6, 7, 8], who: ['c.maj', 'c.1', 'c.2', 'c.3', 'c.4', 'c.5', 'c.6', 'c.7', 'c.8'], likes: ['pizza', 'soup', 'bread'], on: 'pizza', cup: 'mug', also: [['jug', 0, 0]], o: { gap: [0.8, 2.6], bits: { toast: 1.2, tell: 2 }, talks: [
    [[0, 'And from the TOP.', 'proud', 'bigwave'], [1, 'We\u2019ve FINISHED, Marjorie.', 'exhausted'], [0, 'From the BOTTOM, then.', 'excited']],
    [[8, 'Somebody\u2019s flat.', 'suspicious'], [3, 'I can\u2019t HELP it.', 'sad', 'shrug']],
    [[5, 'Was that a C?', 'curious'], [2, 'That was the OVEN.', 'neutral'], [5, 'It\u2019s very GOOD.', 'amazement']],
    [[4, 'I only mime, you know.', 'mischievous'], [6, 'We ALL mime.', 'concern'], [4, 'Then who\u2019s SINGING?', 'frightened']]] } },
  parents: { slot: 8, seats: [1, 3, 4, 6], who: ['p.dad', 'p.baby', 'p.mum', 'p.gran'], likes: ['soup', 'chips', 'wobbler'], on: 'chips', cup: 'mug', keep: ['p.dad', 'p.mum', 'p.gran'], o: { gap: [2, 6], bits: { quiet: 2, show: 2, row: 0, toast: 0, whisper: 0 }, hello: [Q('MORE.', 'excited')], talks: [
    [[1, 'MORE.', 'excited', 'pump'], [3, 'They\u2019ve been looking FORWARD to this.', 'affection']],
    [[3, 'First night out in a YEAR.', 'proud'], [1, 'MINE.', 'delighted'], [3, 'They haven\u2019t stopped sleeping.', 'affection']]] } },
  cards: { slot: 9, seats: [0, 1, 2, 3], who: ['k.high', 'k.tub', 'k.wide', 'k.wee'], likes: ['melt', 'pizza'], on: null, cup: null, odd: true, self: true, o: { gap: [2, 5], bits: { quiet: 2, tell: 0.4, row: 1.2, whisper: 1.4, toast: 0 }, talks: [
    [[2, 'I\u2019ll see your olive.', 'neutral'], [0, 'And raise you an ANCHOVY.', 'smug'], [3, 'Is that a REAL anchovy?', 'amazement'], [0, 'It was.', 'neutral']],
    [[1, 'I fold.', 'neutral'], [3, 'You haven\u2019t LOOKED at them.', 'disbelief'], [1, 'I\u2019ve looked at YOU.', 'smug']],
    [[3, 'I can\u2019t see over.', 'irritated'], [2, 'Want a cushion?', 'innocent'], [3, 'I\u2019m ON three.', 'proud']]] } },
  regular: { slot: 10, seats: [2], who: ['regular'], likes: ['pizza', 'melt', 'soup'], on: 'crumbs', cup: null, keep: ['regular'], also: [['plates', 0.30, 0.08, 1], ['plates', 0.27, -0.24, 1], ['plates', -0.30, -0.18, 1]], o: { gap: [4, 9], hello: [Q('First time round?', 'curious')], talks: [
    [[0, 'Nineteen times round.', 'proud'], [0, 'I\u2019ll get off at the NEXT one.', 'relaxed']], [[0, 'Oh, look. The shops again.', 'amazement', 'point']], [[0, 'I only came in for the TELEPHONE.', 'sad', 'sigh']], [[0, 'You get to know people. From behind.', 'affection']]] } },
  tiff: { slot: 11, seats: [0, 1], who: ['x.him', 'x.her'], spare: true, likes: ['soup', 'lasagne'], on: 'soup', cup: 'glass', o: { gap: [2, 5], bits: { quiet: 3, row: 2.5, tell: 0, toast: 0 }, talks: [
    [[0, 'Tell HER the salt\u2019s next to her.', 'irritated'], [1, 'Tell HIM I can SEE that.', 'irritated'], [0, '\u2026Tell her she looks nice.', 'guilty']],
    [[1, 'You SAID a window seat.', 'irritated'], [0, 'They\u2019re ALL window seats!', 'disbelief', 'exasperated'], [1, 'It keeps CHANGING.', 'disgusted']]] } },
  twins: { slot: 11, spare: true, seats: [2, 3], who: ['w.a', 'w.b'], likes: ['comet', 'sundae'], on: 'sundae', cup: null, o: { gap: [1.5, 4], bits: { row: 0.3, giggle: 0 }, talks: [
    [[0, 'We\u2019ll both have the\u2014', 'happy'], [1, '\u2014same. Different ones.', 'happy']], [[1, 'Which one are you?', 'curious'], [0, 'I was going to ask YOU.', 'concern']]] } },
  sue: { slot: 12, seats: [0, 1, 2, 3, 4], who: ['e.1', 'e.2', 'e.sue', 'e.3', 'e.4'], likes: ['horizon'], on: 'horizon', cup: 'mug', self: true, o: { gap: [0.6, 2], bits: { tell: 1.4, toast: 1.6, count: 0.8 }, hello: [Q('She\u2019s past the CRUST!', 'amazement')], talks: [
    [[1, 'GO ON, Sue!', 'excited', 'pump'], [3, 'She\u2019s past the CRUST.', 'amazement'], [4, 'Nobody\u2019s been past the crust.', 'concern']],
    [[2, 'I can see my HOUSE from here.', 'amazement'], [0, 'Sue. Look at me, Sue.', 'concern'], [2, '\u2026I can see your house TOO.', 'proud']],
    [[3, 'What does it taste of?', 'curious'], [2, 'EVERYTHING.', 'amazement'], [2, '\u2026And onions.', 'neutral']],
    [[0, 'You don\u2019t HAVE to, Sue.', 'concern'], [2, 'It\u2019s not letting GO.', 'panicked']]] } },
  books: { slot: 13, spare: true, seats: [0, 1, 2, 3], who: ['r.1', 'r.0', 'r.2', 'r.3'], likes: ['soup', 'melt', 'comet'], on: 'bread', cup: 'mug', o: { gap: [2, 5], bits: { quiet: 3, row: 0.8, toast: 0.4 }, talks: [
    [[1, 'So. What did we all THINK?', 'proud'], [0, '\u2026I liked the cover.', 'guilty'], [3, 'I LOVED the cover.', 'relief']],
    [[1, 'How far did you get?', 'suspicious'], [2, 'The title.', 'neutral'], [1, 'And?', 'curious'], [2, 'Gripping.', 'neutral']],
    [[3, 'Is it out on FILM?', 'innocent'], [0, 'It IS the film.', 'confused']]] } },
}
/** the ones who aren't on the part that goes round. where: a list of seats, and which of them */
export const STILL: Record<string, { where: 'stools' | 'pouf' | 'small'; seats: number[]; who: string[]; o: PartyOpts }> = {
  night: { where: 'stools', seats: [0], who: ['s.night'], o: { gap: [5, 11], talks: [[[0, 'I\u2019m on at eight.', 'exhausted'], [0, 'Or I was. What day is it?', 'concern']]] } },
  lorry: { where: 'stools', seats: [2], who: ['s.lorry'], o: { gap: [6, 12], talks: [[[0, 'Hm. Moon\u2019s up again.', 'neutral']]] } },
  granny: { where: 'stools', seats: [4, 5], who: ['s.gran', 's.kid'], o: { gap: [1.5, 5], bits: { show: 1.5 }, talks: [
    [[1, 'Which button does CHEESE?', 'excited'], [0, 'It\u2019s a DRINKS machine, love.', 'affection'], [1, 'So which button?', 'innocent']], [[1, 'It\u2019s gone up my NOSE.', 'amazement'], [0, 'You haven\u2019t GOT a nose.', 'concern'], [1, 'It MADE one.', 'proud']]] } },
  alone: { where: 'stools', seats: [7], who: ['s.alone'], o: { gap: [5, 12] } },
  queue: { where: 'pouf', seats: [0, 1, 2, 4], who: ['q.dad', 'q.kid', 'q.mum', 'q.gran'], o: { gap: [1.5, 5], bits: { quiet: 1.4, yawn: 0.8, row: 1.4 }, hello: [Q('There\u2019s a QUEUE, you know.', 'irritated')], talks: [
    [[2, 'Twenty minutes, she said.', 'irritated'], [0, 'When?', 'exhausted'], [2, 'TUESDAY.', 'disbelief']],
    [[1, 'Is it our go?', 'excited'], [0, 'No.', 'exhausted'], [1, 'Is it our go NOW?', 'excited']],
    [[0, 'That table\u2019s nearly finished.', 'suspicious'], [2, 'That\u2019s what you said last time it came ROUND.', 'exhausted']]] } },
  crayons: { where: 'small', seats: [0, 1], who: ['y.a', 'y.b'], o: { gap: [1, 4], bits: { giggle: 1.5, show: 2 }, talks: [
    [[0, 'That\u2019s my MUM.', 'proud'], [1, 'She\u2019s got three legs.', 'suspicious'], [0, 'One\u2019s a CHAIR.', 'exhausted']], [[1, 'I\u2019ve drawn a horse.', 'proud'], [0, 'What\u2019s a horse?', 'curious'], [1, 'THAT.', 'proud', 'point']]] } },
}
/** when it's nearly over. Same people, some of them, and further down their glasses */
export const LATE: Record<string, Booth> = {
  regular: { ...FULL.regular, o: { gap: [5, 12], hello: [Q('Oh. It\u2019s you. Did you get off?', 'curious')], talks: [[[0, 'It\u2019s nicest now. You can hear it going round.', 'relaxed']], [[0, 'Sixty-one times.', 'proud'], [0, 'You get off when you\u2019re READY.', 'affection']]] } },
  date: { slot: 3, seats: [2, 3], who: ['d.a', 'd.b'], likes: ['sundae'], on: 'candle', cup: 'glass', self: true, o: { gap: [2, 6], bits: { quiet: 2, whisper: 0, row: 0, outside: 2 }, talks: [
    [[1, 'We should go.', 'affection'], [0, 'We should.', 'affection'], [1, '\u2026Once more round?', 'mischievous']], [[0, 'That\u2019s my house.', 'proud', 'point'], [1, 'You said that LAST time.', 'affection'], [0, 'It\u2019s still my house.', 'affection']]] } },
  parents: { ...FULL.parents, on: 'crumbs', self: true, o: { gap: [5, 12], bits: { quiet: 3, row: 0, toast: 0, show: 0, whisper: 0 }, talks: [[[3, 'I haven\u2019t the heart to wake them.', 'affection']], [[1, 'zzz.', 'sleepy']]] }, keep: ['p.dad', 'p.mum', 'p.gran', 'p.baby'] },
  choir: { slot: 5, seats: [0, 1, 6], who: ['c.maj', 'c.4', 'c.2'], likes: ['soup'], on: 'candle', cup: 'mug', self: true, o: { gap: [2, 6], bits: { quiet: 2 }, talks: [[[0, 'And very SOFTLY.', 'proud'], [2, '\u2026Mmm.', 'relaxed'], [0, 'Lovely.', 'affection']], [[1, 'I think that\u2019s everybody gone.', 'sleepy'], [0, 'Then we\u2019re nearly in tune.', 'proud']]] } },
  books: { slot: 13, seats: [2], who: ['r.2'], likes: ['soup'], on: 'candle', cup: 'mug', self: true, keep: ['r.2'], o: { gap: [6, 14], talks: [[[0, 'It\u2019s GOOD.', 'amazement'], [0, 'I\u2019ll have to TELL them.', 'concern']], [[0, 'Oh, don\u2019t go in THERE.', 'frightened']]] } },
  tiff: { slot: 11, seats: [0, 1], who: ['x.him', 'x.her'], likes: ['sundae'], on: 'sundae', cup: null, self: true, o: { gap: [2, 6], bits: { row: 0, quiet: 1.5, toast: 0.6 }, talks: [[[0, 'You have the cherry.', 'affection'], [1, 'No, YOU have it.', 'affection'], [0, 'Tell her I INSIST.', 'affection']]] } },
}
export const NIGHT: typeof STILL = {
  night: { where: 'stools', seats: [0], who: ['s.night'], o: { gap: [5, 11], talks: [[[0, 'Finished at eight.', 'exhausted'], [0, 'I start again at eight.', 'neutral']]] } },
  alone: { where: 'stools', seats: [7], who: ['s.alone'], o: { gap: [6, 14] } },
}

/** what the staff say when they get there; what they say when it does; and what everybody else says */
export const TAKES: Record<string, Says[]> = {
  lumley: [['Evening. Again.', 'exhausted'], ['What can I get you. In the end.', 'exhausted', 'sigh'], ['Don\u2019t all speak. Please.', 'exhausted'], ['Go on. I\u2019m writing it down.', 'neutral']],
  dibs: [['HELLO! It\u2019s my FIRST DAY!', 'excited', 'bounce'], ['What would you LIKE? We\u2019ve got ALL of it!', 'delighted'], ['I\u2019ve brought a PENCIL!', 'proud', 'tada'], ['Say it SLOWLY! \u2026Not that slowly!', 'nervous']],
  mabel: [['Four things. I\u2019ve got the hands.', 'neutral'], ['You know what you want. Go on.', 'smug'], ['The usual, or are we being brave?', 'mischievous']],
}
export const LANDS: Record<string, Says[]> = {
  lumley: [['That\u2019s hot. So was I, once.', 'exhausted'], ['There. Careful. Or don\u2019t.', 'exhausted'], ['Somebody\u2019s. Yours, now.', 'neutral']], dibs: [['It got here! I got HERE!', 'delighted'], ['Is that right? Is ANY of it right?', 'nervous'], ['TA-DAAA! \u2026Sorry.', 'proud']], mabel: [['Mind your elbows. I\u2019ll mind mine.', 'neutral'], ['Eat it while it\u2019s still arguing.', 'smug']], any: [['There you are.', 'happy']],
}
export const ASKS: Says[] = [['Is the soup still soup?', 'curious'], ['Can I have it without the bottom?', 'innocent'], ['What\u2019s she having?', 'curious', 'point'], ['Is it a BIG moon?', 'suspicious'], ['Which way up does it come?', 'curious'], ['I\u2019ll have what I had when I was nine.', 'affection'], ['Something with an EDGE.', 'smug'], ['Are the Wobblers nervous TODAY?', 'concern'], ['Just chips.', 'neutral'], ['How many floors is a small one?', 'curious']]
export const THANKS: Says[] = [['Ooh.', 'amazement'], ['That\u2019s not what I ordered. It\u2019s BETTER.', 'delighted'], ['It\u2019s MOVING.', 'concern'], ['Thank you, love.', 'affection'], ['Oh, that\u2019s ENORMOUS.', 'amazement', 'thisbig'], ['Is it looking at me?', 'nervous'], ['FINALLY.', 'relief']]
export const NAMES: Partial<Record<Thing, string>> = { pizza: 'One TONIGHT!', margherita: 'One UPSIDE-DOWN!', melt: 'One MOON, melted!', soup: 'Soup! Whatever TIME it is!', wobbler: 'Three WOBBLERS! One NERVOUS!', horizon: 'EVENT HORIZON!', comet: 'One COMET! Tail ON!', lasagne: 'LASAGNE! ALL the floors!', chips: 'JUST CHIPS!', sundae: 'One BIG BANG!', bread: 'BREAD!' }
export const NINO: Says[] = [['SI! SI! I am a VOLCANO!', 'excited'], ['It is ART! Tell them it is ART!', 'proud', 'tada'], ['She is ready when she is READY!', 'irritated'], ['Take it! Before I EAT it!', 'panicked', 'offer'], ['WHO sends back a MOON?', 'disbelief', 'exasperated'], ['For THIS I left my mother!', 'sad', 'facepalm'], ['Beautiful. BEAUTIFUL. Go.', 'affection']]
export const eatsLike = (what: Thing | null): (() => Layer) => () => eats({ with: what && /^pizza/.test(what) ? 'slice' : 'fork' })
