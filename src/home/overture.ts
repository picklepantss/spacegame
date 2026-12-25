/**
 * The first screen is number six with one side off it, and while you're looking the family gets on with Saturday. Nobody knows you're there.
 * If it's a new game he's still in bed, and that's mostly what they talk about.
 */
import type { Script } from '../acting/director'
import type { Emotion } from '../acting/expressions'
import type { Gesture } from '../acting/clips'
import { lerp, rnd, sat } from '../core/math'
import type { Game } from '../game'
import type { Resident } from '../life/resident'
import type { Perigee } from '../places/perigee'

type Kin = 'mum' | 'dad' | 'nib'
type Bit = [Kin, string, Emotion?, Gesture?]
const ANY: Bit[][] = [
  [['mum', 'Elbow. That\u2019s the wrong spoon.', 'suspicious'], ['mum', '\u2026Don\u2019t you SHRUG at me.', 'irritated', 'hips']],
  [['mum', 'It\u2019s nearly ready.', 'happy'], ['dad', 'What is it?', 'curious'], ['mum', 'It hasn\u2019t decided.', 'concentrating']],
  [['dad', '\u201cSaturday. Mostly space.\u201d', 'relaxed'], ['mum', 'It said that last week.', 'bored'], ['dad', 'Last week it said PARTLY.', 'proud']],
]
const BED: Bit[][] = [
  [['nib', 'Is he up?', 'curious'], ['dad', 'No.', 'relaxed'], ['nib', '\u2026Is he up NOW?', 'excited', 'bounce'], ['dad', 'It\u2019s been one second.', 'relaxed']],
  [['nib', 'Can I have his breakfast?', 'innocent'], ['mum', 'No, love.', 'happy'], ['nib', 'Can I have his ROOM?', 'excited']],
  [['nib', 'I could jump on him.', 'mischievous'], ['dad', 'You could do it gently.', 'smug'], ['mum', 'You could do it never.', 'suspicious']],
  [['dad', 'He gets it from your side.', 'relaxed'], ['mum', 'Sleeping?', 'suspicious'], ['dad', 'Lying down.', 'smug']],
  [['nib', 'What if he\u2019s been asleep so long he\u2019s OLDER?', 'concern'], ['dad', 'That is how it works, yes.', 'proud', 'nod']],
  [['nib', 'It\u2019s MORNING.', 'delighted', 'bounce'], ['dad', 'It\u2019s always morning somewhere.', 'relaxed'], ['nib', 'WHERE?', 'amazement'], ['dad', '\u2026Here.', 'realisation']],
]
const OUT: Bit[][] = [
  [['nib', 'Where\u2019s Ham?', 'curious', 'lookaway'], ['dad', 'Out.', 'relaxed'], ['nib', 'Out WHERE?', 'curious'], ['dad', 'It\u2019s space, Nib. It\u2019s all out.', 'smug', 'offer']],
  [['mum', 'Has he got a jumper?', 'concern'], ['dad', 'He\u2019s got A jumper.', 'relaxed'], ['mum', 'WHOSE?', 'suspicious', 'hips']],
  [['dad', 'It\u2019s very quiet.', 'relaxed'], ['mum', 'Don\u2019t SAY it.', 'panicked'], ['nib', 'WHAT\u2019S QUIET?', 'excited', 'bounce']],
  [['dad', 'He\u2019ll be back when he\u2019s hungry.', 'relaxed'], ['mum', 'He\u2019s always hungry.', 'affection'], ['dad', 'He\u2019s usually back.', 'proud', 'nod']],
  [['nib', 'I\u2019m hiding. Tell him I\u2019m not here.', 'mischievous'], ['dad', 'You\u2019re on the sofa.', 'confused'], ['nib', 'I\u2019m PRACTISING.', 'irritated']],
]

/** nobody knows you're there. Nib's four */
const PSST: Bit[] = [['nib', 'They\u2019re supposed to press the orange button.', 'suspicious'], ['dad', 'Who are?', 'confused'], ['nib', '\u2026Nobody.', 'innocent']]

/** a few words, across the room or through the wall */
export function* natter(G: Game, L: Perigee, bits: Bit[]): Script {
  const c = L.cast, who = (k: Kin): Resident => c[k], used = [...new Set(bits.map(b => b[0]))].map(who); if (used.some(r => r.away || !r.a.root.visible)) return
  try {
    for (const [i, [k, s, e, g]] of bits.entries()) {
      const r = who(k), to = bits[i + 1]?.[0] ?? bits[i - 1]?.[0]; r.greet(); if (bits === PSST && k === 'nib') r.perf!.look(() => G.rig.cam.position, 3); else if (to && to !== k) { const o = who(to); r.perf!.look(() => o.head().setY(o.head().y + 0.1), 2.2) }
      const n = G.stage.line(r.perf!, s, e); if (g && r.a.act.idle) r.perf!.brief(g); yield n + 0.35; r.perf!.hush()
    }
  } finally { for (const r of used) { r.perf!.hush(); r.perf!.unlook() } }
}
/** a house, whole. Then somebody takes the side off it, slowly, the way you'd cut a cake */
function* slice(G: Game): Script {
  const s = G.open.side; if (!s) return; const d = s.d, off = (v: number) => { if (G.open.side) G.open.side.d = d + v }; let t = -0.55
  try { off(4.6); yield dt => { t += dt; const k = sat(t / 1.7); off(lerp(4.6, 0, 1 - (1 - k) ** 2.2)); return k >= 1 } } finally { off(0) }
}
/** for as long as anybody's looking */
export function* overture(G: Game, L: Perigee, abed: boolean): Script {
  const all = [...(abed ? BED : L.home.in ? [] : OUT), ...ANY]; let bag: Bit[][] = [], last: Bit[] | undefined, n = 0; yield slice(G); yield abed ? 0.3 : 0.8; if (abed) { last = BED[0]; yield natter(G, L, last); yield rnd(3, 4.5) }
  for (;;) { if (++n === 9) { yield natter(G, L, PSST); yield rnd(5, 7) } if (!bag.length) { bag = [...all].sort(() => Math.random() - 0.5); if (bag[0] === last) bag.push(bag.shift()!) } last = bag.shift()!; yield natter(G, L, last); yield rnd(3.5, 6.5) }
}
