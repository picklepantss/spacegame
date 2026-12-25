/** A word with whoever's going past. Nobody here has time to talk, and nobody can resist it. */
import * as THREE from 'three'
import type { Gesture } from '../acting/clips'
import type { Emotion } from '../acting/expressions'
import type { Guest } from '../life/party'
import type { Goings } from './goings'
import { pair } from './shots'

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z)
type Say = [text: string, e?: Emotion, act?: Gesture]
/** what they say; then, perhaps, what he says, and what they say to that */
interface Chat { a: Say[]; ask?: string[]; b?: Say[][]; /** only once something's happened */ if?: (g: Goings) => boolean }

const LUMLEY: Chat[] = [
  { a: [['I\u2019m not stopping. If I stop, I\u2019ll SIT.', 'exhausted']] },
  { a: [['I was nineteen when this shift STARTED.', 'exhausted', 'sigh']], ask: ['How old are you now?', 'Can I help?'], b: [[['\u2026Nineteen.', 'sad']], [['You ARE helping. You\u2019re not ordering anything.', 'affection']]] },
  { a: [['There he is. The good ARMS.', 'affection']], if: g => g.G.diary.times('waited') > 0 },
  { a: [['Don\u2019t ask me what the soup is.', 'exhausted']], ask: ['What\u2019s the soup?'], b: [[['It\u2019s LATER than it was.', 'exhausted']]] },
  { a: [['My feet have stopped talking to me.', 'exhausted'], ['It\u2019s quite peaceful.', 'relaxed']] },
]
const DIBS: Chat[] = [
  { a: [['HELLO! I\u2019ve only dropped FOUR!', 'delighted', 'bounce']], ask: ['Four what?', 'Well done!'], b: [[['I don\u2019t KNOW! They\u2019re in BITS!', 'excited']], [['THANK you! It\u2019s FIVE now!', 'delighted', 'pump']]] },
  { a: [['It\u2019s been my first day since TUESDAY!', 'proud', 'tada']] },
  { a: [['I know where EVERYTHING is!', 'proud'], ['\u2026Where\u2019s the KITCHEN?', 'nervous']], ask: ['Behind you', 'I don\u2019t know either'], b: [[['That\u2019s HUGE! Has that been there the whole TIME?', 'amazement']], [['Then we\u2019re BOTH new!', 'delighted']]] },
  { a: [['He says it was the SPOON. It wasn\u2019t the spoon.', 'concern'], ['\u2026He\u2019s so NICE.', 'affection']], if: g => g.times('tower') > 0 },
]
const MABEL: Chat[] = [
  { a: [['Four hands, love. And I\u2019m using five.', 'neutral']] },
  { a: [['Walk, don\u2019t run. If you must run, CARRY something.', 'smug']] },
  { a: [['See him, with the pencil? He\u2019s been told it\u2019s the LEEK.', 'mischievous']], ask: ['Is it?', 'Does he like it?'], b: [[['It\u2019s the tablecloth.', 'smug']], [['He\u2019s put \u201Cbold\u201D.', 'mischievous']]] },
  { a: [['Your lot are in seven. You can\u2019t miss them. I\u2019ve TRIED.', 'mischievous']] },
]
const LEDGER: Chat[] = [
  { a: [['Name?', 'neutral']], ask: ['Ham', 'I\u2019ve got a table'], b: [[['H. A. \u2026How long is it?', 'suspicious'], ['Then you\u2019re in SEVEN. With the noise.', 'forced']], [['You\u2019ve got a FIFTH of a table.', 'smug']]] },
  { a: [['There\u2019s a system.', 'proud']], ask: ['What is it?', 'Does it work?'], b: [[['ME.', 'proud']], [['It works. THEY don\u2019t.', 'irritated']]] },
  { a: [['The rail is not a slide. The slide is a slide.', 'neutral'], ['I shouldn\u2019t have to SAY it.', 'exhausted']] },
  { a: [['Next table\u2019s on Thursday.', 'neutral']], ask: ['This Thursday?', 'Which table?'], b: [[['A Thursday.', 'suspicious']], [['We\u2019ll know when it comes ROUND.', 'proud']]] },
]
const REGULAR: Chat[] = [
  { a: [['Don\u2019t sit DOWN. You\u2019ll never get up.', 'happy']], ask: ['Where are you getting off?', 'How many is it for you?'], b: [[['Same place I got ON.', 'proud'], ['When it comes past.', 'relaxed']], [['What\u2019s today?', 'curious'], ['No. Don\u2019t TELL me.', 'happy']]] },
  { a: [['You see that lamp? I\u2019ve seen that lamp.', 'proud']] },
  { a: [['I was going to RING somebody.', 'relaxed']], ask: ['Did you?', 'When was that?'], b: [[['It was engaged.', 'disappointed'], ['It was HER. Ringing to ask where I was.', 'affection']], [['There was a different MOON.', 'relaxed']]] },
  { a: [['Slowest thing in the sky, this.', 'relaxed'], ['And look at US. Overtaking everybody.', 'proud']] },
]
const QUEUE: Chat[] = [
  { a: [['We\u2019re NEXT.', 'proud']], ask: ['When?', 'Who\u2019s before you?'], b: [[['Since six o\u2019clock.', 'exhausted']], [['A very old booking.', 'suspicious'], ['We think it\u2019s HIM.', 'suspicious']]] },
  { a: [['You\u2019re not pushing IN, are you?', 'suspicious']], ask: ['No', 'I\u2019ve got a table'], b: [[['Good. Nobody likes a pusher-in.', 'relaxed']], [['He\u2019s got a TABLE.', 'amazement'], ['Look at his little FACE. He\u2019s got a table.', 'sad']]] },
]

export function chats(g: Goings) {
  const { G } = g, P = g.P, me = () => P.a.bonePos('head')
  const beat = (secs: number) => new Promise<void>(ok => { let over = false; const end = () => { if (over) return; over = true; G.ui.await(null); ok() }; G.ui.await(end); void G.wait(secs).then(end) })
  /** where somebody's face will be once they've turned round to see who it is */
  const turned = (w: Guest) => { const p = w.e.root.position, f = Math.hypot(w.face.x - p.x, w.face.z - p.z), d = V(P.pos.x - p.x, 0, P.pos.z - p.z).normalize(); return V(p.x + d.x * f, w.face.y, p.z + d.z * f) }
  const talk = async (id: string, who: Guest, L: Chat[], still: () => void, off: () => void, turns = false) => {
    const D = G.diary, pool = L.filter(c => c.if?.(g) ?? true).sort((a, b) => D.times(`chat ${id}${L.indexOf(a)}`) - D.times(`chat ${id}${L.indexOf(b)}`) || (a.if ? 0 : 1) - (b.if ? 0 : 1)), c = pool[0], one = async (s: Say) => { G.regard = () => who.face; const secs = g.say(who, s[0], s[1] ?? 'neutral', s[2]); await beat(secs + 0.25); who.perf.hush() }; D.quietly(`chat ${id}${L.indexOf(c)}`)
    const face = turns ? turned(who) : who.face; G.airy = g.E.word = true; still(); who.look(me, 30); P.perf.look(() => who.face, 30); void G.mark(P.pos.clone(), Math.atan2(face.x - P.pos.x, face.z - P.pos.z), 0.25); pair(G, face, { not: q => q.distanceTo(g.k(0, 0, q.y - g.U.y)) < 3.75, others: staff(g).filter(h => h.g !== who).map(h => h.p) }); try { for (const s of c.a) await one(s); if (c.ask) { G.regard = null; const k = Math.max(0, await G.ui.offer(c.ask, { quiet: true })), secs = P.answer(c.ask[k]); await beat(secs + 0.1); for (const s of c.b?.[k] ?? []) await one(s) } } finally { G.regard = null; g.E.word = false; who.perf.unlook(); P.perf.unlook(); off() }
  }
  const spot = (id: string, verb: string, who: () => Guest | undefined, L: Chat[], on: () => boolean, still = () => {}, off = () => {}, r = 1.35, turns = false) => G.spot({ id: 'chat ' + id, kind: 'talk', verb, r, tall: true, at: () => { const q = who(); return q ? q.face.clone().add(V(0, 0.42 * Math.max(0.6, q.e.size), 0)) : V(0, -99, 0) }, on: () => g.U.in && g.E.ready && !!g.E.hour && !g.now && !P.seat && !!who()?.e.shown && on(), act: () => talk(id, who()!, L, still, off, turns) })
  for (const [id, verb, L] of [['lumley', 'Lumley', LUMLEY], ['dibs', 'Dibs', DIBS], ['mabel', 'Mabel', MABEL]] as const) { const h = () => g.E.hands[id]; spot(id, verb, () => h()?.g, L, () => !h().off && !h().pad && (h().v > 0.25 || !h().dir.running('job')), () => { h().stop = me }, () => { h().stop = null }, 1.35, true) }
  spot('ledger', 'Ms. Ledger', () => g.E.hands.ledger?.g, LEDGER, () => true, undefined, undefined, 1.9)
  const sat = (id: string) => () => g.E.sits.find(s => s.id === id); const R = sat('regular'), Q = sat('queue')
  spot('regular', 'Somebody going round', () => R()?.who[0], REGULAR, () => true, () => R()?.party.still(30), () => R()?.party.still(1), 2.4)
  spot('queue', 'The queue', () => Q()?.who[0], QUEUE, () => true, () => Q()?.party.still(30), () => Q()?.party.still(1), 1.7)
  // the one with the hat
  G.spot({ id: 'chat nino', kind: 'talk', verb: 'Nino', r: 2.1, tall: true, at: () => g.k(-96, 3.2, 2.0), on: () => g.U.in && g.E.ready && g.E.hour === 'full' && !g.E.nino.away && !g.now && !P.seat, act: () => taste(g, beat) })
}
const staff = (g: Goings) => ['lumley', 'dibs', 'mabel', 'ledger'].map(i => g.E.hands[i]).filter(h => h && !h.off)
/** the secret is in the tasting. The tasting is in a large spoon */
async function taste(g: Goings, beat: (s: number) => Promise<void>) {
  const { G, E } = g, P = g.P, n = E.nino, head = () => n.head(), say = async (s: string, e: Emotion, act?: Gesture) => { const secs = 0.45 + s.length * 0.052; G.regard = head; n.perf?.say(s, e, 1.1); if (act) n.perf?.brief(act, { pri: 3 }); n.a.talking = secs; G.bark(n, s, secs + 0.6); G.sound.blip(n.card.voice, n.card.wave, n.pos); await beat(secs + 0.25); n.perf?.hush() }
  // everybody who's anywhere near it takes a step back, and nobody breathes till he's swallowed
  const at = g.k(-97, 4.05), mine = at.clone().setY(at.y + 1.05), ang = (p: THREE.Vector3) => { const c = g.k(0, 0); return Math.atan2(-(p.z - c.z), p.x - c.x) }, H = staff(g).slice(0, 3).filter(h => h.p.distanceTo(at) < 3.4).sort((a, b) => ang(b.p) - ang(a.p)), room = [[-107, 5.3], [-118, 4.75], [-128, 4.2]]
  G.airy = E.word = true; H.forEach((h, i) => { h.stop = head; h.stand = g.k(room[i][0], room[i][1]); h.g.look(head, 20); h.g.perf.feel('nervous', 1.1, 9) }); await G.mark(at, g.inward(at), 0.35); G.rig.portrait ? G.rig.frame(g.k(-90, 5.75, 1.92), g.k(-95.6, 3.0, 1.30), { fov: 56, secs: 0.8, sway: 0.2, wide: 0.3 }) : G.rig.frame(g.k(-66, 4.8, 1.62), mine.clone().lerp(head(), 0.5), { fov: 48, secs: 0.8, sway: 0.25, wide: 0.6 }); const k0 = G.diary.did('tasted'); try {
    await say(k0 > 1 ? 'The TONGUE is back!' : 'YOU! You have a TONGUE?', 'excited', 'point'); await say('Open.', 'concentrating'); const o = G.place.crowd.things.one('spoon'); P.take(o, 'spoon'); P.a.face.mouthful = 'ah'; P.play('munch', 1.2); G.sound.act('drip', P.pos); await beat(1.1); P.drop(); P.perf.feel('intrigued', 1.1, 3); await say('\u2026Well? What does it NEED?', 'nervous')
    const k = Math.max(0, await G.ui.offer(['Salt', 'Cheese', 'Nothing'], { quiet: true })); await beat(P.answer(['Salt', 'Cheese', 'Nothing'][k]) + 0.1)
    if (k === 0) { await say('SALT! He says SALT!', 'shocked'); await say('\u2026He\u2019s RIGHT. I hate it.', 'disbelief') } else if (k === 1) { await say('It IS cheese.', 'confused'); await say('MORE cheese. The boy\u2019s a GENIUS!', 'delighted', 'tada') } else { await say('Nothing.', 'amazement'); await say('Nobody has ever SAID that.', 'affection'); G.fx.hearts(n.a, 2) }
  } finally { G.regard = null; E.word = false; for (const h of H) { h.stop = h.stand = null; h.g.perf.unlook(); h.g.perf.feel('relief', 1.2, 2.5) } G.rig.release(0.8) }
}
