/** Everybody else on the street, and what they're having for supper. Who is behind which window, who they came with, and what you'd hear if it was open. */
import * as THREE from 'three'
import type { Game } from '../game'
import { dozes, Ears, eats, Guest, knits, Layer, Line, Party, PartyOpts, phones, plays, reads, sips, stirs, Voice, waits, waters } from '../life/party'
import type { Perigee } from '../places/perigee'
import { kindOf, Extra, Outfit } from '../render/crowd'
import { clamp, rnd } from '../core/math'

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z)
interface Place { id: string; p: [number, number, number]; yaw: number; h: number; k: number; room: number }
/** somebody: what they are, what they've got on, how they are about it, and what they're holding */
export interface Part { kind: string; look: Outfit; is: string; voice: Voice; does?: () => Layer; top?: number; kid?: boolean; swing?: number; with?: (g: Guest) => void; size?: number }
type Look = [skin: string, shade: string, top: string, trim: string, print?: number, wear?: string[], hat?: string, hat2?: string, shoes?: string]
export const dressed = ([skin, shade, top, trim, print = 0, wear = [], hat = '#5a4a72', hat2 = '#e2b04a', shoes = '#3a3f5a']: Look, o: Partial<Outfit> = {}): Outfit => ({ skin, shade, top, trim, print, wear, hat, hat2, shoes, ...o })
export const KID = { head: 1.22 }
const forks = (g: Guest) => { g.has('fork', 'handR') }, mug = (g: Guest) => { g.has('mug', 'handR', { level: true, at: [0, -0.055, 0.02] }) }

/** the lot of them */
const CAST: Record<string, Part> = {
  // ------------------------------------------------ number ten. Nine of them live here, and it's always supper
  'supper.mum': { kind: 'kettle', look: dressed(['#c97a4c', '#a55d38', '#ead9bd', '#b5442f', 1, ['hair', 'beads'], '#8a4a3a', '#e2b04a']), is: 'x.jolly', voice: { hz: 250 }, does: () => stirs(0.10), top: 0.70, with: g => g.has('ladle', 'handR') },
  'supper.0': { kind: 'kettle', look: dressed(['#b96b44', '#935034', '#4c5f8a', '#e8d8c0', 1, ['tash'], '#5a3a30']), is: 'x.weary', voice: { hz: 120, wave: 'sawtooth' }, does: () => eats(), top: 0.72, with: forks },
  'supper.1': { kind: 'kettle', look: dressed(['#d08a58', '#aa683e', '#5a4a72', '#c9808a', 1, ['cap'], '#3f3a5c', '#c65a38'], KID), is: 'x.teen', voice: { hz: 210 }, does: () => eats({ every: [7, 14] }), top: 0.72, with: forks, kid: true },
  'supper.2': { kind: 'kettle', look: dressed(['#d8965e', '#b27144', '#d9a441', '#7a3f35', 1, ['bow'], '#d8433f', '#ead9bd'], KID), is: 'x.kid', voice: { hz: 380 }, does: () => eats({ every: [2.4, 5] }), top: 0.72, with: forks, kid: true, swing: 1 },
  'supper.3': { kind: 'kettle', look: dressed(['#c97a4c', '#a55d38', '#3f6a66', '#e8a02c', 1], KID), is: 'x.kid', voice: { hz: 340 }, does: () => eats({ every: [2.6, 6] }), top: 0.72, with: forks, kid: true },
  'supper.4': { kind: 'kettle', look: dressed(['#c08a66', '#99684a', '#8a6a86', '#ead9bd', 3, ['hair', 'specs'], '#cfc6d2', '#8a6a86']), is: 'x.elder', voice: { hz: 190 }, does: () => eats({ every: [6, 12] }), top: 0.72, with: forks },
  'supper.5': { kind: 'kettle', look: dressed(['#dba06a', '#b87a4a', '#ead9bd', '#c9573f', 1, ['napkin'], '#ead9bd', '#c9573f'], { head: 1.34 }), is: 'x.kid', voice: { hz: 470 }, does: () => eats({ every: [2, 4.5] }), top: 0.72, with: forks, kid: true, swing: 1 },
  'supper.6': { kind: 'kettle', look: dressed(['#d08a58', '#aa683e', '#c65a38', '#2d5a60', 1, ['party'], '#5fa9ae', '#e2b04a'], KID), is: 'x.kid', voice: { hz: 400 }, does: () => eats({ every: [2.4, 6] }), top: 0.72, with: forks, kid: true },
  // ------------------------------------------------ Early's. He gets his neck from the other side
  'early.gran': { kind: 'fuzz', look: dressed(['#e88a5e', '#c4633f', '#7c5a86', '#ead9bd', 3, ['specs', 'beads'], '#5b4a80', '#e2b04a']), is: 'x.elder', voice: { hz: 320 }, does: () => knits() },
  'early.grandad': { kind: 'fuzz', look: dressed(['#e29a72', '#bd7048', '#3f6fb0', '#ead9bd', 2, ['tash'], '#8a6a50']), is: 'x.elder', voice: { hz: 170, wave: 'sawtooth' }, does: () => dozes() },
  // ------------------------------------------------ Pip's. There's usually a bit left over
  'pip.mum': { kind: 'stalk', look: dressed(['#e8809f', '#c55c80', '#4f7a86', '#e2b04a', 0, ['hair'], '#8a3f5c', '#e2b04a']), is: 'x.dry', voice: { hz: 260 }, does: () => sips(false), top: 0.52, with: mug },
  'pip.dad': { kind: 'stalk', look: dressed(['#d8708f', '#b34f72', '#d9a441', '#5a4a72', 4, ['cap', 'tash'], '#4f7a86', '#e2b04a']), is: 'x.proud', voice: { hz: 150, wave: 'sawtooth' }, does: () => reads('book'), top: 0.52 },
  // ------------------------------------------------ Iris's
  'iris.mum': { kind: 'drip', look: dressed(['#b2cc55', '#87a035', '#6d5fb0', '#ead9bd', 0, ['beads'], '#5a4a72', '#e2b04a'], { one: true }), is: 'x.grand', voice: { hz: 240 }, does: () => reads('book') },
  // ------------------------------------------------ Plunk's
  'plunk.dad': { kind: 'lump', look: dressed(['#9a6cb8', '#77508f', '#d9a441', '#ead9bd', 4, ['tash'], '#5a3f72']), is: 'x.weary', voice: { hz: 78, wave: 'sawtooth' }, does: () => stirs(0.20), top: 0.86, with: g => g.has('ladle', 'handR', { size: 1.7 }), size: 0.98 },
  'plunk.kid': { kind: 'lump', look: dressed(['#b58ad0', '#8f66aa', '#c65a38', '#ead9bd', 1, ['bow'], '#e2b04a', '#b5442f'], { head: 1.16 }), is: 'x.kid', voice: { hz: 300 }, does: () => sips(true, [4, 8]), with: mug, kid: true, swing: 1 },
  'plunk.gran': { kind: 'lump', look: dressed(['#a888b8', '#806392', '#5c8a78', '#ead9bd', 3, ['hair', 'specs'], '#d6cadd', '#5c8a78']), is: 'x.elder', voice: { hz: 130, wave: 'sawtooth' }, does: () => sips(true), with: mug, size: 0.94 },
  // ------------------------------------------------ number fourteen
  'dance.a': { kind: 'stalk', look: dressed(['#8fb58c', '#658a66', '#3a3f5a', '#ead9bd', 0, ['tash'], '#4a4a5c']), is: 'x.proud', voice: { hz: 140, wave: 'sawtooth' } },
  'dance.b': { kind: 'stack', look: dressed(['#c99ad0', '#a878b2', '#c8433f', '#e2b04a', 3, ['hair', 'beads'], '#e8ddd0', '#c8433f']), is: 'x.jolly', voice: { hz: 230 } },
  // ------------------------------------------------ number three. There are nine of these, too
  'nine.mum': { kind: 'flat', look: dressed(['#8fc4a8', '#639a88', '#c9808a', '#ead9bd', 0, ['hair'], '#4f7a6a', '#e2b04a']), is: 'x.weary', voice: { hz: 230 }, does: () => sips(true, [4, 9]), with: mug },
  'nine.dad': { kind: 'flat', look: dressed(['#9ad0b4', '#6da890', '#5f7fb0', '#ead9bd', 1], KID), is: 'x.kid', voice: { hz: 360 }, does: () => plays(), kid: true },
  'nine.kid': { kind: 'flat', look: dressed(['#8fc4a8', '#639a88', '#d9a441', '#7a3f35', 2, ['bow'], '#c8433f', '#ead9bd'], KID), is: 'x.kid', voice: { hz: 400 }, does: () => waits(), kid: true, swing: 1 },
  pod3: { kind: 'flat', look: dressed(['#9ad0b4', '#6da890', '#c65a38', '#ead9bd', 1], KID), is: 'x.kid', voice: { hz: 380 }, does: () => reads('book'), kid: true, size: 0.8 },
  pod4: { kind: 'flat', look: dressed(['#8fc4a8', '#639a88', '#5a4a72', '#e2b04a', 3, ['bobble'], '#c8433f', '#ead9bd'], KID), is: 'x.teen', voice: { hz: 300 }, does: () => plays(), kid: true, size: 0.86 },
  pod5: { kind: 'flat', look: dressed(['#a6d6bc', '#78b096', '#ead9bd', '#5fa9ae', 3], { head: 1.3 }), is: 'x.kid', voice: { hz: 440 }, does: () => dozes(), kid: true, size: 0.72 },
  pod6: { kind: 'flat', look: dressed(['#8fc4a8', '#639a88', '#3f6a66', '#e8a02c', 2, ['party'], '#e2b04a', '#c8433f'], KID), is: 'x.kid', voice: { hz: 410 }, does: () => sips(true), with: mug, kid: true, size: 0.8 },
  pod7: { kind: 'flat', look: dressed(['#9ad0b4', '#6da890', '#c9808a', '#ead9bd', 0, ['specs'], '#5a4a72'], KID), is: 'x.shy', voice: { hz: 360 }, does: () => waits(), kid: true, size: 0.8 },
  // ------------------------------------------------ over the shops, and round about
  'oort.lodger': { kind: 'drip', look: dressed(['#7f9fb8', '#5c7c96', '#8a4a5a', '#e0a060', 0, ['cap'], '#4a4a5c', '#b5442f']), is: 'x.weary', voice: { hz: 130, wave: 'sawtooth' }, does: () => sips(false), with: mug },
  'bridge.paper': { kind: 'drip', look: dressed(['#c9b25a', '#a08a3a', '#5a4a72', '#ead9bd', 2, ['specs'], '#4a4a5c']), is: 'x.dry', voice: { hz: 150, wave: 'sawtooth' }, does: () => reads('paper') },
  'step.stool': { kind: 'stalk', look: dressed(['#c7765a', '#a0563e', '#5f7f4a', '#f0e0c0', 4, ['cap'], '#b5442f', '#ead9bd']), is: 'x.jolly', voice: { hz: 180 }, does: () => phones(), with: g => g.has('phone', 'handR') },
  'tall.kid': { kind: 'drip', look: dressed(['#8fb0d0', '#6788a8', '#c65a38', '#f0e0c0', 1, ['specs'], '#3a3f5a'], KID), is: 'x.fuss', voice: { hz: 330 }, does: () => reads('book'), kid: true },
  'tank.aqualt': { kind: 'float', look: dressed(['#9fd4d0', '#6fa8a8', '#c8619a', '#ead9bd', 0, ['beads'], '#c8619a', '#e2b04a']), is: 'x.grand', voice: { hz: 280, wave: 'sine' } },
  'tank.mustard': { kind: 'float', look: dressed(['#e2b85c', '#b8903c', '#5a4a72', '#ead9bd', 1, [], '#5a4a72'], KID), is: 'x.kid', voice: { hz: 420, wave: 'sine' }, kid: true },
  'tank.petal3': { kind: 'float', look: dressed(['#c0a4e4', '#957ab8', '#3f6a66', '#ead9bd', 0, ['tash'], '#4a4a5c']), is: 'x.weary', voice: { hz: 160, wave: 'sine' } },
  news: { kind: 'flat', look: dressed(['#b9a4d8', '#8f7bb0', '#c65a38', '#ead9bd', 2, ['cap', 'tash'], '#3f6a66', '#ead9bd']), is: 'x.jolly', voice: { hz: 170, wave: 'sawtooth' }, does: () => waits(), top: 1.0 },
  'wash.a': { kind: 'fuzz', look: dressed(['#d8b86a', '#ae8f46', '#4c5f8a', '#ead9bd', 0, [], '#4c5f8a']), is: 'x.weary', voice: { hz: 160, wave: 'sawtooth' }, does: () => reads('paper') },
  'wash.b': { kind: 'fuzz', look: dressed(['#86b4d4', '#5f8cac', '#ead9bd', '#c65a38', 1, [], '#c65a38'], KID), is: 'x.kid', voice: { hz: 380 }, does: () => waits(), kid: true, swing: 1 },
  'hats.shopper': { kind: 'lump', look: dressed(['#d99a72', '#b27550', '#3f6a66', '#ead9bd', 0, ['beads'], '#8a4a5a', '#e2b04a']), is: 'x.grand', voice: { hz: 270 } },
  'flat.a': { kind: 'shell', look: dressed(['#9ab07a', '#748a58', '#8a4a5a', '#e0a060', 0, ['specs'], '#5a4a3a']), is: 'x.elder', voice: { hz: 140, wave: 'sawtooth' }, does: () => sips(false), top: 0.72, with: mug },
  'flat.b': { kind: 'lump', look: dressed(['#7fb8b0', '#5a948e', '#d9a441', '#7a3f35', 3, ['hair'], '#e2d6c8', '#7a3f35']), is: 'x.fuss', voice: { hz: 210 }, does: () => waits(), top: 0.72 },
  // ------------------------------------------------ out of doors, but not going anywhere
  'marrow.gran': { kind: 'shell', look: dressed(['#d8a878', '#b28254', '#5c8a78', '#f0e0c0', 4, ['cap', 'specs'], '#e2b04a', '#7a5a3a']), is: 'x.elder', voice: { hz: 230 }, does: () => waters(), with: g => g.has('can', 'handR', { level: true, at: [0, -0.02, 0] }) },
  'tour.a': { kind: 'float', look: dressed(['#c0a4e4', '#957ab8', '#e2a84a', '#c8433f', 3, ['cap'], '#ead9bd', '#c65a38']), is: 'x.jolly', voice: { hz: 250 }, does: () => waits(), with: g => g.has('bag', 'handR', { level: true, at: [0, -0.05, 0] }) },
  'tour.b': { kind: 'drip', look: dressed(['#7fc4c0', '#57989a', '#c65a38', '#f0e0c0', 4, ['specs', 'beads'], '#5a4a72', '#e2b04a'], { one: true }), is: 'x.fuss', voice: { hz: 170, wave: 'sawtooth' }, does: () => reads('book') },
  'wait.wash': { kind: 'lump', look: dressed(['#c7765a', '#a0563e', '#4c5f8a', '#f0e0c0', 2, ['cap', 'tash'], '#4a4a5c', '#b5442f']), is: 'x.weary', voice: { hz: 100, wave: 'sawtooth' }, does: () => dozes(), size: 1.0 },
  'flat.c': { kind: 'fuzz', look: dressed(['#c77f9a', '#a05c76', '#5a4a72', '#e2b04a', 0, ['bow'], '#e2b04a', '#c8433f']), is: 'x.jolly', voice: { hz: 290 }, does: () => phones(), with: g => g.has('phone', 'handR') },
}

/** who's together, and what gets said */
const HOMES: Record<string, { who: string[]; o: PartyOpts }> = {
  supper: { who: ['supper.mum', 'supper.0', 'supper.1', 'supper.2', 'supper.3', 'supper.4', 'supper.5', 'supper.6'], o: { gap: [0.6, 2.4], bits: { count: 0.5, show: 1.2, toast: 0.3, row: 1.6 }, hello: [['It\u2019s HAM!', 'delighted'], ['Ham! There\u2019s LOADS!', 'happy'], ['HAM! It\u2019s STEW!', 'excited']], talks: [
    [[0, 'Who wants more?', 'happy', 'offer'], [6, 'ME.', 'excited'], [7, 'ME.', 'excited'], [2, 'I\u2019m full.', 'bored'], [0, 'More for you, then.', 'affection']],
    [[1, 'Whose elbow is this?', 'confused'], [4, 'Mine.', 'neutral'], [1, 'And whose is THIS one?', 'suspicious'], [5, '\u2026Mine, dear.', 'innocent']],
    [[7, 'He\u2019s LOOKING at me.', 'irritated', 'point'], [4, 'I\u2019ve got EYES.', 'innocent', 'shrug'], [0, 'Look at your dinner.', 'irritated'], [4, 'It\u2019s looking at ME.', 'suspicious']],
    [[5, 'We only had the one pea.', 'sad'], [3, 'EACH?', 'amazement'], [5, 'We took turns.', 'proud']],
    [[0, 'Five, six, seven\u2026', 'concentrating', 'count'], [0, 'Who\u2019s the extra?', 'suspicious'], [6, 'That\u2019s DAD.', 'disbelief'], [1, 'Hello.', 'sad', 'wave']],
    [[3, 'Is it soup?', 'curious'], [0, 'It\u2019s stew.', 'proud'], [3, 'Is stew soup?', 'curious'], [1, 'Eat your stew.', 'exhausted'], [2, 'It\u2019s soup.', 'smug']],
    [[4, 'Can I get down?', 'innocent'], [0, 'You\u2019ve not had any.', 'suspicious'], [4, 'I had some YESTERDAY.', 'disbelief', 'exasperated']]] } },
  early: { who: ['early.gran', 'early.grandad'], o: { gap: [3, 8], bits: { row: 0.3, tell: 0.5 }, hello: [['Hello, Ham love!', 'affection']], talks: [
    [[0, 'Hold still, love.', 'concentrating'], [1, 'Is that ME?', 'suspicious'], [0, 'It\u2019s mostly you.', 'affection']],
    [[1, 'What did you say?', 'confused'], [0, 'I didn\u2019t.', 'neutral'], [1, 'You were about to.', 'suspicious']],
    [[0, 'It\u2019s for Early. For his neck.', 'proud'], [1, 'How long is it?', 'curious'], [0, 'How long\u2019s his NECK?', 'disbelief']],
    [[1, 'I\u2019m cold.', 'uncomfortable', 'shiver'], [0, 'I know, love. I\u2019m nearly at the end.', 'affection']]] } },
  pip: { who: ['pip.mum', 'pip.dad'], o: { gap: [1.5, 5], bits: { row: 2 }, hello: [['Got a WHEEL, Ham?', 'excited']], talks: [
    [[1, '\u201CInsert A into B.\u201D', 'concentrating'], [0, 'Which one\u2019s B?', 'curious'], [1, 'They\u2019re ALL B.', 'disbelief', 'exasperated']],
    [[0, 'There\u2019s one left over.', 'suspicious'], [1, 'There\u2019s always one left over.', 'proud'], [0, 'It\u2019s the brakes.', 'concern']],
    [[1, 'I don\u2019t need instructions.', 'smug'], [0, 'You\u2019re reading them.', 'neutral'], [1, 'For the story.', 'proud']],
    [[0, 'That\u2019s not a wheel.', 'irritated'], [1, 'It\u2019s ROUND.', 'disbelief'], [0, 'It\u2019s a plate.', 'exhausted', 'facepalm']]] } },
  iris: { who: ['iris.mum'], o: { gap: [4, 10], talks: [[[0, 'Oh, you\u2019d BETTER not.', 'disbelief']], [[0, 'I knew it was him.', 'smug']], [[0, 'Page forty. No.', 'irritated', 'shake']], [[0, '\u2026He LIVES?', 'shocked']]] } },
  plunk: { who: ['plunk.dad', 'plunk.kid', 'plunk.gran'], o: { gap: [1.5, 4.5], bits: { show: 1.5, row: 0.6 }, hello: [['HAM! Where\u2019s PLUNK?', 'excited'], ['Have you got the CHIPS?', 'curious']], talks: [
    [[1, 'Is it done?', 'excited'], [0, 'No.', 'neutral'], [1, 'Is it done NOW?', 'excited'], [0, '\u2026Yes.', 'exhausted', 'sigh']],
    [[2, 'Too much salt, Bernard.', 'disgusted'], [0, 'You\u2019ve not had any.', 'disbelief'], [2, 'I can HEAR it.', 'smug']],
    [[0, 'It needs something.', 'curious'], [1, 'CHIPS.', 'excited'], [0, 'He gets that from you.', 'suspicious'], [2, 'He gets it from CHIPS.', 'neutral']],
    [[1, 'Where\u2019s Plunk?', 'curious'], [0, 'Bench.', 'neutral'], [1, 'Where\u2019s the chips?', 'curious'], [0, 'Bench.', 'sad', 'sigh']]] } },
  three: { who: ['nine.mum', 'nine.dad', 'nine.kid'], o: { gap: [1.5, 5], bits: { giggle: 1.2, show: 1.4 }, talks: [
    [[1, 'Is it bedtime?', 'innocent'], [0, 'Yes.', 'exhausted'], [2, 'Is it bedtime NOW?', 'innocent'], [0, 'It\u2019s been bedtime since four.', 'exhausted']],
    [[0, 'Where are the others?', 'suspicious'], [2, 'What others?', 'innocent'], [0, 'There\u2019s NINE of you.', 'concern', 'count']],
    [[2, 'I\u2019m thirsty.', 'innocent'], [0, 'You\u2019ve HAD water.', 'exhausted'], [2, 'I\u2019m thirsty for JUICE.', 'mischievous']]] } },
  flats: { who: ['flat.a', 'flat.b'], o: { gap: [2, 6], bits: { row: 1.8 }, talks: [
    [[0, 'Got any sevens?', 'neutral'], [1, 'This is CHESS.', 'disbelief'], [0, '\u2026Got any sevens?', 'suspicious']],
    [[1, 'They\u2019re washing again.', 'disgusted'], [0, 'It\u2019s a launderette.', 'neutral'], [1, 'At THIS hour.', 'disbelief']],
    [[0, 'Your go.', 'neutral'], [1, 'It\u2019s been your go since Tuesday.', 'irritated'], [0, 'I\u2019m THINKING.', 'smug']]] } },
  wash: { who: ['wash.a', 'wash.b'], o: { gap: [2.5, 7], bits: { row: 0.2 }, talks: [
    [[1, 'Is that sock ours?', 'curious'], [0, 'It\u2019s everybody\u2019s now.', 'sad']],
    [[1, 'It\u2019s going round.', 'amazement'], [0, 'They do.', 'bored'], [1, 'It\u2019s STILL going round!', 'amazement', 'point']],
    [[1, 'Can I go in?', 'excited'], [0, 'No.', 'neutral'], [1, 'Can YOU go in?', 'excited'], [0, '\u2026I have done.', 'embarrassed']]] } },
  tank: { who: ['tank.aqualt', 'tank.mustard', 'tank.petal3'], o: { gap: [2, 6], bits: { toast: 0 }, talks: [[[1, 'Blub.', 'happy'], [0, 'Don\u2019t talk with your mouth open.', 'irritated']], [[2, 'It\u2019s wet out.', 'exhausted'], [0, 'It\u2019s wet IN.', 'neutral']]] } },
  dance: { who: ['dance.a', 'dance.b'], o: { gap: [5, 11], bits: { tell: 0, row: 0, quiet: 3, toast: 0, yawn: 0 }, talks: [
    [[0, 'I\u2019m LEADING.', 'proud'], [1, 'I\u2019m LETTING you.', 'smug']],
    [[1, 'That was my foot.', 'uncomfortable'], [0, 'You haven\u2019t GOT feet.', 'disbelief'], [1, 'It\u2019s the principle.', 'proud']],
    [[0, 'Forty-one years.', 'affection'], [1, 'And you STILL go left.', 'affection']]] } },
  hats: { who: ['hats.shopper'], o: { gap: [3, 8], bits: { quiet: 4 }, talks: [[[0, 'It\u2019s very ME.', 'smug'], [0, '\u2026Is it me?', 'concern']], [[0, 'Have you got it in a smaller head?', 'curious']], [[0, 'I\u2019m only LOOKING.', 'innocent']]] } },
  news: { who: ['news'], o: { gap: [6, 14], hello: [['Ham! You\u2019re on page NINE!', 'delighted']], talks: [[[0, 'PAPER! It\u2019s mostly TRUE!', 'happy', 'bigwave']], [[0, 'Stars STILL THERE! Experts relieved!', 'proud', 'point']], [[0, 'Nothing\u2019s HAPPENED! Full story inside!', 'excited', 'tada']], [[0, 'Read all about it! Or SOME of it!', 'happy', 'palms']]] } },
  marrow: { who: ['marrow.gran'], o: { gap: [4, 9], bits: { quiet: 2 }, talks: [[[0, 'Drink up, Kevin.', 'affection']], [[0, 'Who\u2019s a big boy?', 'affection'], [0, '\u2026You ARE.', 'proud']], [[0, 'Don\u2019t look at the greenhouse. You\u2019re BETTER than them.', 'concern']], [[0, 'He\u2019s had TWO cans today.', 'proud'], [0, 'He\u2019s only little.', 'affection']]] } },
  tour: { who: ['tour.a', 'tour.b'], o: { gap: [2.5, 7], bits: { row: 1.4, outside: 1.5 }, view: new THREE.Vector3(25, 2.6, -38), hello: [['Excuse me! Which way\u2019s UP?', 'curious']], talks: [
    [[0, 'Monday\u2019s cancelled!', 'delighted'], [1, 'Can they DO that?', 'amazement'], [0, 'They\u2019ve DONE it.', 'proud']],
    [[1, 'It says \u201Cbehind you\u201D.', 'suspicious'], [0, '\u2026Don\u2019t look.', 'nervous']],
    [[0, 'Have we ARRIVED?', 'curious'], [1, 'We\u2019re under ARRIVALS.', 'smug'], [0, 'I don\u2019t FEEL arrived.', 'concern']],
    [[1, 'The guide says to try the pizza.', 'neutral'], [0, 'Which one?', 'curious'], [1, 'It says there\u2019s ONE.', 'concern']]] } },
  waitwash: { who: ['wait.wash'], o: { gap: [6, 12], bits: { quiet: 6 } } },
  step: { who: ['step.stool'], o: { gap: [4, 9] } }, flatc: { who: ['flat.c'], o: { gap: [4, 9] } },
  tall: { who: ['tall.kid'], o: { gap: [4, 9], talks: [[[0, 'Nine eights\u2026', 'concentrating'], [0, 'Nine NINES?', 'panicked']], [[0, '\u201CDescribe a tree.\u201D', 'concentrating'], [0, '\u201CTall.\u201D', 'proud']]] } },
  oort: { who: ['oort.lodger'], o: { gap: [5, 12], talks: [[[0, 'Nice evening.', 'relaxed'], [0, 'It\u2019s always evening.', 'sad', 'sigh']]] } },
  bridge: { who: ['bridge.paper'], o: { gap: [5, 11], talks: [[[0, 'Tut.', 'irritated', 'shake']], [[0, 'Well I NEVER.', 'disbelief']], [[0, 'Seven across. \u201CRound, with cheese.\u201D', 'concentrating'], [0, 'MOON.', 'proud']]] } },
  pod3: { who: ['pod3'], o: { gap: [5, 12] } }, pod4: { who: ['pod4'], o: { gap: [5, 12] } }, pod5: { who: ['pod5'], o: { gap: [5, 12] } }, pod6: { who: ['pod6'], o: { gap: [5, 12], hello: [['HAM!', 'delighted']] } }, pod7: { who: ['pod7'], o: { gap: [5, 12], hello: [['\u2026Hello.', 'embarrassed']] } },
}

/** somebody who can be put somewhere, dressed and holding something */
export async function cast(p: Part, size = 1) { const e = new Extra(await kindOf(p.kind), { ...p.look, scale: size * (p.size ?? 1) }), g = new Guest(e, p.is, p.voice); g.kid = !!p.kid; g.top = p.top ?? 0; g.layer = p.does?.() ?? null; p.with?.(g); return g }

/** somewhere in the room, as seen from their own chest */
const toChest = (g: Guest, p: THREE.Vector3) => { const c = g.e.bones.chest; c.updateWorldMatrix(true, false); return c.worldToLocal(p) }
/** one, two, three. They've been going round since before the carpet */
function waltz(a: Guest, b: Guest) {
  const c = a.e.root.position.clone().add(b.e.root.position).multiplyScalar(0.5), pa = V(), pb = V(), out = V(), H = { p: V(), w: 1, pole: V(1, -0.6, 0) }, h2 = { p: V(), w: 1, pole: V(-1, -0.6, 0) }, r2 = { p: V(), w: 1, pole: V(-1, -0.5, 0.2) }, l2 = { p: V(), w: 1, pole: V(1, -0.5, 0.2) }; let th = 0, v = 0.8, dir = 1, turn = rnd(9, 16), stuck = 0
  a.layer = (g) => { if (stuck > 0) g.e.posture.lean -= 8; toChest(a, H.p.copy(out)); toChest(a, r2.p.copy(pb).setY(pb.y + b.e.size * 0.80)); g.e.reach.L = H; g.e.reach.R = r2; if (g.e.talking <= 0) g.perf.focus = b.face; g.perf.care = 0.9 }
  b.layer = (g) => { if (stuck > 0) g.e.posture.lean -= 8; toChest(b, h2.p.copy(out)); toChest(b, l2.p.copy(pa).setY(pa.y + a.e.size * 0.95)); g.e.reach.R = h2; g.e.reach.L = l2; const w = l2.p.clone(); w.y -= 0.22; g.e.lowReach = { L: { p: w, w: 1 }, R: { p: V(-w.x, w.y, w.z), w: 1 } }; g.perf.focus = a.face; g.perf.care = 0.9 }
  return (dt: number) => {
    if ((turn -= dt) < 0) { turn = rnd(9, 18); stuck = 1.3; dir = -dir; a.perf.feel('proud', 1, 2); b.perf.feel('smug', 1, 2) } stuck -= dt; const t = a.T * 2.6, beat = Math.max(0, Math.sin(t)); v = stuck > 0 ? v * Math.exp(-9 * dt) : v + (dir * (0.55 + beat * 0.75) - v) * (1 - Math.exp(-4 * dt)); th += v * dt
    const r = 0.36 + (stuck > 0 ? 0.05 : 0), x = Math.sin(th), z = Math.cos(th), dr = V(Math.sin(a.T * 0.23) * 0.42, 0, Math.sin(a.T * 0.31 + 1) * 0.28); pa.copy(c).add(dr).add(V(x * r, 0, z * r)); pb.copy(c).add(dr).add(V(-x * r, 0, -z * r)); out.copy(c).add(dr).add(V(z * 0.72, 1.12 + Math.sin(t) * 0.05, -x * 0.72))
    for (const [g, p, y] of [[a, pa, th + Math.PI], [b, pb, th]] as const) { g.e.root.position.copy(p); g.e.root.position.y += beat * 0.025; g.e.root.rotation.y = y; g.e.root.rotation.z = Math.sin(t * 0.5) * 0.045 * (g === a ? 1 : -1); g.e.speed = stuck > 0 ? 0 : 0.55 }
  }
}
/** round and round. It's a big tank, but it isn't that big */
function swim(g: Guest, i: number) {
  const o = g.e.root.position.clone(), k = rnd(10), a = V(), b = V(); g.layer = () => { const q = Math.sin(g.T * 1.7 + k); g.e.act.mark('wide', 1, a); a.y += q * 0.10; a.x *= 0.8; b.copy(a); b.x = -a.x; g.hold(b, a) }
  return () => { const t = g.T * (0.32 + i * 0.05) + k, r = g.e.root; r.position.set(o.x + Math.sin(t) * 0.42, o.y + Math.sin(t * 1.7) * 0.16, o.z + Math.cos(t * 0.8) * 0.34); r.rotation.x = Math.sin(t * 1.7) * 0.10; if (g.e.talking <= 0) { const y = Math.atan2(Math.cos(t), -Math.sin(t * 0.8)); r.rotation.y += Math.atan2(Math.sin(y - r.rotation.y), Math.cos(y - r.rotation.y)) * 0.012 } }
}
/** there are eleven hats. She has been here since the ninth */
function tryOn(g: Guest) {
  const hats = ['cap', 'party', 'bobble', 'bow'], cols: [string, string][] = [['#c8433f', '#ead9bd'], ['#e2b04a', '#8a4a5a'], ['#5fa9ae', '#c65a38'], ['#6d5fb0', '#e2b04a'], ['#5c8a78', '#ead9bd']], a = V(), b = V(); let n = 0, t = rnd(2, 4), up = 0, done = true, now = ''
  g.layer = (_, dt) => { up = Math.max(0, up - dt / 1.1); if (up <= 0) return; const p = 1 - up, k = p < 0.5 ? p / 0.5 : (1 - p) / 0.5; g.e.act.mark('hip', 1, a); g.e.act.mark('top', 1, b); b.x = g.e.kind.arm * 0.42; a.lerp(b, Math.min(1, k * 1.4)); b.copy(a); b.x = -a.x; g.hold(b, a); if (p > 0.48 && !done) { done = true; const w = (g.e.outfit.wear ?? []).filter(x => !hats.includes(x)), [h, h2] = cols[n % cols.length]; now = hats[n++ % hats.length]; g.e.paint({ ...g.e.outfit, hat: h, hat2: h2, wear: [...w, now] }); g.perf.after(0.5, () => { const [e, act] = ([['delighted', 'tada'], ['disgusted', 'shake'], ['smug', 'onehip'], ['confused', 'tilt'], ['proud', 'nod'], ['disbelief', 'recoil']] as const)[n % 6]; g.perf.feel(e, 1, 2.6); g.perf.brief(act, { pri: 3 }) }) } }
  return (dt: number) => { if ((t -= dt) < 0) { t = rnd(4.5, 7); up = 1; done = false } }
}

/** where the ones out of doors have ended up */
const SPOTS = (L: Perigee): Place[] => {
  const T = L.town, A = T.data.anchors as Record<string, unknown>, out: Place[] = [], put = (id: string, x: number, z: number, yaw: number, h = 0) => out.push({ id, p: [x, T.col.ground(x, z) + 0.01, z], yaw, h, k: 1, room: 0 })
  if (A.marrow) { const p = T.at('marrow'); put('marrow.gran', p.x - 1.75, p.z - 0.10, 2.2) } if (A.arrivals) { const p = T.at('arrivals'); put('tour.a', p.x - 0.75, p.z + 2.85, Math.PI - 0.22); put('tour.b', p.x + 0.45, p.z + 3.1, Math.PI + 0.12) } if (A.washbench) { const p = T.at('washbench'); put('wait.wash', p.x, p.z - 0.78, T.yaw('washbench'), 0.52) } return out
}
interface Room { party: Party; room: number; mid: THREE.Vector3; also: ((dt: number) => void)[]; out: boolean; /** wanted elsewhere for a minute, and how they'd left things */ lent: Map<Guest, () => void> }
export class Folk {
  rooms: Room[] = []; by = new Map<string, Guest>(); private quiet = 0; private seat = new Map<Guest, [number, number]>()
  constructor(private G: Game, private L: Perigee) {}
  async load() {
    const { L } = this, T = L.town, at = new Map([...((T.data as unknown as { folk?: Place[] }).folk ?? []), ...SPOTS(L)].map(f => [f.id, f])); if (!at.size) return this; await L.crowd.things.load(); await Promise.all([...new Set(Object.values(CAST).map(c => c.kind))].map(kindOf))
    for (const [id, f] of at) { const c = CAST[id]; if (!c) continue; const g = await cast(c, f.k); g.e.root.position.set(...f.p); g.e.root.rotation.y = f.yaw; g.e.perch(f.h > 0.1 ? f.h : 0, { swing: c.swing ?? 0 }); this.seat.set(g, [f.h > 0.1 ? f.h : 0, c.swing ?? 0]); L.crowd.join(g.e); g.e.shown = false; this.by.set(id, g) }
    for (const [k, h] of Object.entries(HOMES)) { const L2 = h.who.map(w => this.by.get(w)).filter(Boolean) as Guest[]; if (!L2.length) continue; const R = this.gather(k, L2, h.o, at.get(h.who[0])!.room); if (k === 'dance') R.also.push(waltz(L2[0], L2[1])); if (k === 'tank') L2.forEach((g, i) => R.also.push(swim(g, i))); if (k === 'hats') R.also.push(tryOn(L2[0])) } return this
  }
  /** a party of people who are already somewhere */
  gather(_k: string, who: Guest[], o: PartyOpts = {}, room = 0) {
    const mid = V(); for (const g of who) mid.add(g.e.root.position); mid.divideScalar(who.length); mid.y += 0.9; const party = new Party(who, o), R: Room = { party, room, mid, also: [], out: room === 0, lent: new Map() }; party.ears = this.ears(R); this.rooms.push(R); return R
  }
  private ears(R: Room): Ears {
    const G = this.G, L = this.L, near = () => { const d = G.player.pos.distanceTo(R.mid); return clamp(1.25 - d / 9.5, 0, 1) }
    return { near: 0, face: null, say: (g, s, secs) => { if (G.mode !== 'play' && G.mode !== 'title') return; G.ui.bark(g, () => V(g.face.x, g.face.y + 0.42 * Math.max(0.6, g.e.size), g.face.z), s, secs); if (G.mode === 'play') G.sound.blip(g.voice.hz, g.voice.wave, g.face) }, hum: (g, k) => { if (G.mode !== 'play' || L.shutIn || this.quiet > 0 || near() < 0.2) return; this.quiet = 0.3; G.sound.chat(g.voice.hz * (0.8 + 0.3 * k), g.voice.wave ?? 'triangle', g.face) } }
  }
  update(dt: number) {
    const G = this.G, L = this.L, T = L.town, eye = G.rig.cam.position, me = G.player; this.quiet -= dt
    for (const R of this.rooms) {
      const d = eye.distanceTo(R.mid), on = d < (R.out ? 34 : T.reach.value + 2); if (R.lent.size) { R.party.on = false; for (const g of R.party.all) if (!R.lent.has(g)) g.e.shown = on; continue } if (on !== R.party.on || R.party.all[0].e.shown !== on) { R.party.on = on; for (const g of R.party.all) g.e.shown = on } if (!on) continue; const lit = Math.abs(me.pos.y - R.mid.y) < 2.4; for (const g of R.party.all) g.e.shade = lit
      const E = R.party.ears, dm = me.pos.distanceTo(R.mid), close = dm < 10 && !L.shutIn && (G.mode === 'play' || G.mode === 'title') && Math.abs(me.pos.y - R.mid.y) < 5.5; E.near = close && (R.out || T.through(eye, R.mid)) ? clamp(1.35 - dm / 9, 0, 1) : 0; E.face = E.near > 0.3 && dm < 7.5 && me.a.root.visible ? me.a.bonePos('head').add(V(0, 0.15, 0)) : null
      for (const f of R.also) f(dt); R.party.update(dt)
    }
  }
  /** somebody's needed downstairs. Whoever's left gets on with their supper. On their feet, hands empty, and nobody can see them until they're sent somewhere */
  borrow(...ids: string[]) {
    const out: Guest[] = []; for (const id of ids) {
      const g = this.by.get(id), R = g && this.rooms.find(r => r.party.all.includes(g)); if (!g || !R || R.lent.has(g)) continue; if (!R.lent.size) R.party.still(1.2); const e = g.e, p = e.root.position.clone(), y = e.root.rotation.y, { layer, top } = g, held = e.held, [h, swing] = this.seat.get(g) ?? [0, 0]
      R.lent.set(g, () => { e.root.position.copy(p); e.root.rotation.y = y; e.perch(h, { swing }); e.speed = 0; e.held = held; g.layer = layer; g.top = top; g.perf.fidget = true; g.perf.stop().unlook().hush(); g.perf.settle(); e.talking = 0; e.shown = false }); e.perch(0); e.held = []; g.layer = null; g.top = 0; g.perf.fidget = false; g.perf.stop().unlook().hush(); e.shown = false; e.shade = true; out.push(g)
    } return out
  }
  /** back where they were, fork and all */
  giveBack(...who: Guest[]) { for (const R of this.rooms) for (const g of who) { R.lent.get(g)?.(); R.lent.delete(g) } }
  one(id: string) { return this.by.get(id) }
  roomOf(id: string) { const g = this.by.get(id); return this.rooms.find(r => r.party.all.includes(g!)) }
  leave() { for (const r of this.rooms) r.party.dir.cancel('hi') }
}
export { rnd }
