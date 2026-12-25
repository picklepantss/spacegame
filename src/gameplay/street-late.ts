/** Early, who is on his way. Has been since Thursday. */
import * as THREE from 'three'
import type { Script } from '../acting/director'
import type { Emotion } from '../acting/expressions'
import type { Gesture } from '../acting/clips'
import { choose, clamp, damp, rnd, wrap } from '../core/math'
import type { Incident } from '../life/incidents'
import { bag, flat, forward, type Street } from './street'

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z)
type Bit = [string, Emotion, Gesture?]

export function late(S: Street): Incident[] {
  const { g, L, early: E, bonds: B } = S, T = L.town, pane = T.data.anchors.earlywin.w as number, win = T.at('earlywin'), D = T.autos.get('front1')!, you = () => S.you.pos, P = () => E.perf!, out = T.at('auto_front1').addScaledVector(T.facing('auto_front1'), 1.2), step = T.at('auto_front1').addScaledVector(T.facing('auto_front1'), -0.8)
  const toast = S.prop('toast'), spare = S.prop('spare'); let phase: 'in' | 'rush' | 'with' | 'going' | 'race' = 'in', next = 0, since = 0, coolDone = false, stood = 0, floor = 0, floorT = 0, saidAt = 0, tired = 0
  const say = function* (t: string, e?: Emotion, k = 1, gs?: Gesture): Script { yield S.say(E, t, e, k, gs) }
  const thump = (n = 1) => { S.sound('thud', win.clone().add(V(0, -n * 0.8, 0))); T.setPane(pane, 0) }

  // ---------------------------------------------------------------- at the window
  const call = bag(['HAM! WAIT!', 'HAM! Don\u2019t MOVE!', 'I SEE you! Stay THERE!'])
  function* window(kind: string): Script {
    P().settle(); E.shoe(false, spare); E.bite(null); E.appear(-0.4); T.setPane(pane, 0, 1); S.sound('zip', win); yield 0.28; E.out = 1; P().feel('excited', 1.3); P().look(S.yourHead, 9); S.tell({ what: 'window', at: () => E.head(), tone: 'loud', size: 0.62, reach: 17, heard: true, by: [E], says: { plunk: ['He\u2019s UP!'], iris: ['It\u2019s not even noon. Is it noon?'], dreel: ['Mm. That one.'], vander: ['We have DOORS, Early!'], oort: ['Window! Hinges!'] } }); yield 0.42
    P().do('wave', { size: 1.3, tempo: 1.3 }); yield S.line(E, call(), 'excited', 1.4); if (kind === 'wait') { P().feel('confused', 1); P().do('tilt'); yield 0.5; yield S.line(E, 'What day is it?', 'confused', 1.1); yield 0.7; P().feel('realisation', 1.2); yield 0.6 }
    P().do('beckon', { size: 1.2 }); yield S.line(E, 'I\u2019M COMING!', 'delighted', 1.5); yield 0.18
    if (Math.random() < 0.5 && kind !== 'wait') { P().glance(() => V(E.pos.x, 0, E.pos.z), 0.5); P().feel('shocked', 0.8); yield 0.5; P().feel('forced', 1); yield 0.35 } // looks down. Remembers about stairs
    P().unlook(); E.out = -1; yield 0.34; T.setPane(pane, 0, 0.2)
  }
  /** what a staircase sounds like from outside */
  function* stairs(): Script {
    E.vanish(); E.away = true; E.a.root.visible = false; const at = win.clone(); const say = (y: number, s: string, t = 1.1) => S.through(at.clone().setY(y), s, t); yield 0.25; S.sound('thud', at); yield 0.16; S.sound('thud', at); yield 0.13; S.sound('thud', at); say(3.6, choose(['*thump thump thump*', '*thumpthumpTHUMP*']), 1); yield 0.55
    S.sound('box', at); S.sound('clunk', at); say(2.6, choose(['*CRASH*', '*tinkle*', '*boing*']), 0.9); S.tell({ what: 'crash', at: at.clone().setY(1.6), tone: 'loud', size: 0.45, reach: 11, heard: true, says: { iris: ['That\u2019ll be the lamp.'], plunk: ['He\u2019s FINE!'] } }); yield 0.7; say(1.9, choose(['I\u2019m FINE!', 'That was ALREADY broken!', 'WHERE is my other\u2014', 'Morning, Mum!']), 1.2); yield 0.85
  }
  /** out of the door like it owes him money; shoe in one hand, breakfast in the face */
  function* burst(): Script {
    phase = 'rush'; E.hold = false; E.bite(toast); E.shoe(false, spare); D.hold = 4; S.sound('zip', D.p); yield () => D.open > 0.45
    E.pos.copy(step); E.yaw = Math.atan2(out.x - step.x, out.z - step.z); E.away = false; E.solid.off = false; P().feel('panicked', 0.9); S.sound('burst', D.p); g.fx.dust(D.p.clone(), 5, 0.09); yield E.direct(out, 3.6, 0.25); D.hold = 0.4
    // --- one foot at a time. The wrong order, but one at a time
    P().feel('concentrating', 1); P().look(() => E.a.bonePos('footL'), 6); const hop = P().do('shoehop', { pri: 6 }); let t = 0; const toYou = () => you().clone().sub(E.pos).setY(0); const go = E.stroll(E.pos.clone().add(toYou().clampLength(0, 5.5)), { pace: 1.25, near: 0.4 }); let there = false, puff = 0; S.tell({ what: 'hopping', at: () => E.head(), tone: 'funny', size: 0.5, reach: 12, by: [E], says: { plunk: ['Other foot!', 'It\u2019s the SHOE that\u2019s meant to go on!'], iris: ['Every day.'], vander: ['Sit DOWN to do it, child!'] } })
    yield dt => { t += dt; puff -= dt; if (puff < 0) { puff = 0.48; g.fx.dust(E.pos.clone(), 2, 0.05); S.sound('land', E.pos) } if (!there) there = go(dt); return t > 2.35 }
    E.shoe(true); S.sound('boing', E.pos); hop.stop(); P().unlook(); P().stop(); E.a.squash.v -= 4; P().feel('proud', 1.1); yield 0.42
  }
  /** and then he runs, which is something to see */
  function* chase(): Script {
    P().feel('excited', 1.2); E.pace = 4.5; let T0 = 0; const goal = () => you(); let lost = false
    for (let k = 0; k < 14; k++) { const d = flat(goal(), E.pos); if (d < 2.4) break; if (d > 34 || T0 > 22) { lost = true; break } const s = E.stroll(goal().clone(), { pace: d > 6 ? 4.9 : 4.3, near: 1.7 }); let t = 0; yield dt => { t += dt; T0 += dt; return s(dt) || t > 0.7 } }
    E.pace = 1.75; if (lost) { E.bite(null); P().feel('disappointed', 1); yield S.say(E, '\u2026They\u2019ve gone. It\u2019s fine. I\u2019m fine.', 'disappointed'); yield home(); return }
    // --- past you, because stopping is a separate skill
    const d0 = you().clone().sub(E.pos).setY(0).normalize(), sd = V(-d0.z, 0, d0.x), spot = [1, -1, 1.5, -1.5].map(k => ({ by: you().clone().addScaledVector(sd, 0.95 * k), end: you().clone().addScaledVector(d0, 2.1).addScaledVector(sd, 0.75 * k) })).find(q => S.nav.free(q.end) && S.nav.clear(q.by, q.end, 0) && S.nav.free(q.by))
    if (spot) { P().feel('panicked', 1); yield E.direct(spot.by, 4.2, 0.35); let t = 0, d = 0; const s = E.direct(spot.end, 3.6, 0.3); yield dt => { t += dt; d -= dt; if (d < 0) { d = 0.09; g.fx.dust(E.pos.clone(), 2, 0.07) } E.a.posture.lean = -16; return s(dt) || t > 1.1 }; S.sound('scrape', E.pos) } E.stop(); void forward
    phase = 'with'; P().look(S.yourHead, 7); yield E.turn(you()); P().do('pant'); E.absorbed = 0; S.tell({ what: 'arrived', at: () => E.head(), tone: 'funny', size: 0.4, reach: 8, by: [E] }); yield 1.5; S.you.perf.look(() => E.head().add(V(0, 0.1, 0)), 3)
    // --- breakfast
    P().stop(); if (E.mouthful) { P().feel('concentrating', 0.8); for (let i = 0; i < 3; i++) { S.sound('crunch', E.head()); g.fx.crumbs(E.head(), 3); toast.scale.setScalar(1 - 0.28 * (i + 1)); yield 0.24 } E.bite(null); toast.scale.setScalar(1) } P().feel('delighted', 1.1); const n = B.note('early came'); B.warm('ham', 'early', 0.02)
    yield say(hello(n), 'delighted', 1.2, 'wave'); yield 0.35
  }
  const first = ['\u2026Hi.', '\u2026Hi. Sorry. Hi. I was asleep AND busy.'], again = bag(['\u2026Hi. I\u2019m only two days late.', '\u2026What did I miss? Don\u2019t tell me. Tell me.', '\u2026I came down the stairs so fast I met myself.', '\u2026Your legs. Are so. Unfair.', '\u2026Hi. This is the same toast as yesterday.'])
  const hello = (n: number) => (n === 1 ? first[1] : again())

  // ---------------------------------------------------------------- tagging along
  const chatter = bag<Bit[]>([
    [['If you run fast enough you can miss a thought.', 'proud'], ['\u2026I\u2019ve forgotten what I was going to say. See?', 'realisation']],
    [['My mum says I\u2019ll be late to my own hatching. I SAID, I was.', 'smug', 'shrug']],
    [['Do you ever wave at the big planet?', 'curious', 'point'], ['It never waves back. I think it\u2019s shy.', 'concern']],
    [['Guess how many alarm clocks I\u2019ve got.', 'mischievous'], ['Nine. They all go off at once and I sleep through the harmony.', 'proud']],
    [['The floor is space. Only the pale bits are safe.', 'excited', 'point']],
    [['I counted the lamps. There\u2019s one more than yesterday.', 'suspicious'], ['Nobody\u2019s talking about it.', 'nervous', 'shrug']],
    [['What if the dome is a really clean window, and somebody\u2019s looking in?', 'realisation'], ['Look normal.', 'forced', 'wave']],
    [['I\u2019ve got a joke. How do you organise a party in space?', 'mischievous'], ['\u2026No, hang on. I\u2019ve started at the wrong end.', 'embarrassed', 'rubneck']],
  ])
  const nearby: { id: string; at: () => THREE.Vector3; r: number; lines: Bit[]; on?: () => boolean }[] = [
    { id: 'bench', at: () => L.cast.bench.plunk.pos, r: 5, lines: [['Is that the SAME carton of fries?', 'amazement'], ['They\u2019ve got a system. I respect it.', 'happy']] },
    { id: 'shop', at: () => T.at('shopdoor'), r: 4.5, lines: [['I\u2019m banned from the counter stools. Not all of them.', 'innocent'], ['\u2026The ones that spin.', 'guilty']] },
    { id: 'gerald', at: () => L.cast.gerald.pos, r: 3.6, lines: [['Don\u2019t run. He can hear ankles.', 'frightened'], ['Hi Gerald. Good Gerald. Many feet.', 'forced', 'wave']] },
    { id: 'vend', at: () => T.at('vend1'), r: 3, lines: [['That machine owes me a drink from last spring.', 'suspicious', 'point'], ['It knows what it did.', 'angry']] },
    { id: 'presto', at: () => S.presto.pos, r: 7, on: () => !S.presto.away && S.presto.loaded, lines: [['Fourteen! He\u2019s got FOURTEEN!', 'amazement', 'point']] },
    { id: 'scooter', at: () => L.cast.scooter.pos, r: 4.5, lines: [['Quick, look slow. It\u2019s the police.', 'nervous']] },
    { id: 'home', at: () => T.at('auto_front6'), r: 5, lines: [['Your house always smells of dinner.', 'happy'], ['Ours smells of \u201Csoon\u201D.', 'innocent']] },
    { id: 'hoop', at: () => T.at('hoop'), r: 5, lines: [['I got one in there once.', 'proud'], ['A shoe. But IN.', 'proud', 'tada']] },
    { id: 'swing', at: () => T.at('swing'), r: 5, lines: [['Highest I\u2019ve been on that is \u201Cmum\u2019s watching\u201D.', 'mischievous']] },
    { id: 'stop', at: () => T.at('busstop'), r: 6, lines: [['Fennimore\u2019s been here since the invention of buses.', 'amazement'], ['HI FENN!', 'excited', 'bigwave']] },
    { id: 'hatch', at: () => T.at('hatch'), r: 4, lines: [['Can you hear humming?', 'suspicious'], ['\u2026It\u2019s FLAT. Whoever it is, they\u2019re flat.', 'disbelief']] },
  ]
  const used = new Map<string, number>()
  function* talk(bits: Bit[]): Script { P().look(S.yourHead, 4); for (const [t, e, gs] of bits) { yield say(t, e, 1, gs); yield 0.35 } P().unlook(); if (Math.random() < 0.5) S.you.perf.feel('happy', 0.8, 1.6) }
  /** beside the bench: he was going to be so normal */
  function* cool(): Script {
    const { plunk, iris } = L.cast.bench; if (g.dir.busy || iris.talking || iris.hold || flat(E.pos, iris.pos) > 7.5) return; coolDone = true; S.take(plunk, iris); try { const gx = iris.pos.clone().add(forward(iris.yaw, 2.0)); yield E.stroll(gx, { near: 0.35, pace: 1.7 }); if (flat(E.pos, iris.pos) > 3.6) return
    P().feel('smug', 1.2); yield E.turn(iris.pos); P().look(S.head(iris), 5); P().do('onehip'); iris.perf!.look(S.head(E), 4); plunk.perf!.look(S.head(E), 5); yield say('Oh. Iris. Didn\u2019t see you there. On the bench. Where you always are.', 'smug', 1.1); iris.perf!.feel('disbelief', 0.9, 3); yield 0.6
    P().stop(); P().feel('smug', 1.2); E.a.posture.side = 0; let t = 0; yield dt => { t += dt; E.a.posture.side = -20 * Math.min(1, t * 2); return t > 0.55 } // there is nothing there to lean on
    P().feel('panicked', 1.2); P().do('flail', { size: 1.1, pri: 6 }); S.sound('uhoh', E.pos); g.fx.sweat(E.a, 1, 1); t = 0; yield dt => { t += dt; E.a.posture.side = -26 + 34 * Math.sin(t * 6) * Math.exp(-t * 1.5); return t > 0.85 }; P().stop(); S.sound('stomp', E.pos); S.tell({ what: 'trip', at: () => E.head(), tone: 'funny', size: 0.75, reach: 10, by: [E], says: { plunk: ['HA! He leaned on the AIR!', 'Ten out of ten!'], vander: ['Shoelaces!'] } })
    P().feel('embarrassed', 1.2); yield 0.8; P().do('rubneck'); yield say('\u2026Meant to. It\u2019s a stretch. It\u2019s from space.', 'forced', 1.2); iris.perf!.feel('stifling', 1, 2.2); yield S.say(iris, 'We\u2019re all from space, Early.', 'sarcastic'); P().feel('embarrassed', 1.1); P().do('lookaway'); yield 0.8; B.note('early leaned'); P().settle() } finally { S.free(plunk, iris) }
  }
  const farewells = bag<Bit[]>([[['Oh no.', 'realisation'], ['I left the toaster on.', 'shocked'], ['I left TWO toasters on.', 'panicked']], [['What time is it?', 'curious'], ['No. NO. It can\u2019t be.', 'shocked'], ['I\u2019ve got to go and be early for something!', 'panicked']], [['Is that my mum?', 'nervous'], ['That\u2019s my mum\u2019s VOICE.', 'frightened'], ['Tell her I was with you! I WAS with you!', 'panicked']]])
  /** back in, and up to nothing until next time */
  function* home(): Script { phase = 'going'; E.pace = 3.6; yield E.goHome('front1'); E.pace = 1.75; phase = 'in'; E.hold = false }
  function* evening(): Script {
    try {
      yield burst(); yield chase(); if ((phase as string) !== 'with') return; coolDone = false; saidAt = 2.5; tired = rnd(70, 110); since = 0; stood = 0; yield () => !E.talking
      while (since < tired && flat(E.pos, you()) < 38 && !S.quiet) {
        yield E.follow(you, 1.5, () => saidAt <= 0 || since > tired || flat(E.pos, you()) > 38); if (since > tired || flat(E.pos, you()) > 38) break
        if (S.you.seated || g.mode !== 'play') { saidAt = 2; continue }
        if (!coolDone && flat(E.pos, L.cast.bench.iris.pos) < 7 && L.cast.bench.iris.perf!.free && !g.dir.busy) { yield cool(); saidAt = rnd(9, 14); continue }
        const n = nearby.find(q => flat(q.at(), E.pos) < q.r && (q.on?.() ?? true) && E.now - (used.get(q.id) ?? -1e3) > 160); const bits = n ? n.lines : chatter(); if (n) used.set(n.id, E.now); yield talk(bits); if (/floor is space/.test(bits[0][0])) floor = 7; saidAt = rnd(9, 17)
      }
      if (!S.quiet && flat(E.pos, you()) < 12) { yield E.turn(you()); for (const [t, e, gs] of farewells()) { yield say(t, e, 1.1, gs); yield 0.25 } P().feel('panicked', 1); P().do('bigwave') } yield home()
    } finally { L.robots.doorstep(1, false); floor = 0; if (phase !== 'with' && phase !== 'race') E.pace = 1.75 }
  }
  S.always(x => {
    const dt = x.dt; if (E.upstairs || E.away) return; if (phase === 'with' && !E.talking) { since += dt; saidAt -= dt; stood = S.you.vel.length() < 0.2 ? stood + dt : 0 }
    if (floor > 0) { floor -= dt; floorT -= dt; if (floorT < 0 && E.a.speed > 0.5) { floorT = 0.52; E.a.hop(); S.sound('land', E.pos) } } // only the pale bits
    if (phase === 'with' || phase === 'race') { const d = flat(E.pos, you()); if (d > 60) { E.day.cancel(); phase = 'in'; E.away = true; E.solid.off = true } }
  })

  // ---------------------------------------------------------------- talking to him
  const ends: [string, string, number][] = [['swing', 'the swing', 3], ['busstop', 'the shuttle stop', 3.4], ['vend1', 'the drinks machine', 2.4], ['door8', 'number eight', 3.2]]
  function* race(k: number): Script {
    const [a, , r] = ends[k], to = T.at(a), goal = S.nav.free(to) ? to : to.clone().addScaledVector(T.facing(a), 1.2); phase = 'race'; P().feel('mischievous', 1.1); try {
      yield 0.15; for (const s of ['Three!', 'One!']) { yield say(s, 'excited', 1.2) } P().feel('excited', 1.3); E.pace = 4.7; let won: 'me' | 'you' | null = null, trip = Math.random() < 0.6 ? rnd(5, 9) : 1e9; const s = E.stroll(goal, { near: 1.2, pace: 4.75 }); let t = 0, fall = 0
      yield dt => { t += dt; trip -= dt; if (trip < 0) { trip = 1e9; fall = 0.9; P().do('flail', { size: 1, pri: 6 }); S.sound('uhoh', E.pos); S.tell({ what: 'trip', at: () => E.head(), tone: 'funny', size: 0.6, reach: 10, by: [E] }) } if (fall > 0) { fall -= dt; E.a.posture.lean = 22; if (fall <= 0) P().stop() } if (flat(you(), to) < r) won ??= 'you'; if (s(dt)) won ??= 'me'; return !!won || t > 30 };
      if (won) g.diary.did('raced early'); if (won === 'you') { B.note('beat early'); g.diary.did('beat early'); const u = E.stroll(goal, { near: 1.6, pace: 4 }); let w = 0; yield dt => { w += dt; return u(dt) || w > 9 }; yield E.turn(you()); P().do('pant'); yield 1.3; yield say(choose(['\u2026You had. A head start. Of legs.', '\u2026I was racing. The other way. I won that.', '\u2026Best of nine hundred.']), 'exhausted', 1.1) }
      else if (won) { yield E.turn(you()); P().feel('proud', 1.3); P().do('tada'); B.note('early won'); S.sound('hooray', E.pos); yield say(choose(['EARLY! I was EARLY! Write it DOWN!', 'I\u2019ve never been first! What do people DO here?']), 'delighted', 1.4); P().do('bounce'); yield 0.8 }
    } finally { E.pace = 1.75; phase = 'with' } since = Math.min(since, tired - 25); saidAt = 8; yield rest()
  }
  function* rest(): Script { while (since < tired && flat(E.pos, you()) < 38 && !S.quiet) { yield E.follow(you, 1.5, () => saidAt <= 0 || since > tired || flat(E.pos, you()) > 38); if (since > tired || flat(E.pos, you()) > 38) break; yield talk(chatter()); saidAt = rnd(9, 17) } if (!S.quiet && flat(E.pos, you()) < 12) { for (const [t, e, gs] of farewells()) { yield say(t, e, 1.1, gs); yield 0.25 } } yield home() }
  let met = 0
  S.talks.push(() => g.person(E, 2.0, async () => {
    met++; if (phase === 'going') { await g.say(E, 'Can\u2019t stop! TOASTERS!', 'panicked'); return }
    if (B.times('beat early') && Math.random() < 0.3) await g.say(E, 'I\u2019m not still thinking about that race. You are.', 'suspicious')
    let k = 0, b = 1e9; ends.forEach(([a], i) => { const d = flat(T.at(a), you()); if (d > 11 && d < b) { b = d; k = i } }); const n = await g.ask(E, choose(['What are we doing? Whatever it is, I\u2019m already late for it.', 'I\u2019ve got energy and no plan. What have you got?']), [`Race you to ${ends[k][1]}.`, 'Just walking.', 'Is that toast in your hair?'], 'excited')
    if (n === 0) { await g.say(E, 'On three. No, on ONE. No\u2014', 'excited'); void E.day.run('now', race(k)) } else if (n === 1) { await g.say(E, 'Best kind. You can\u2019t be late for walking.', 'relief'); tired += 30 } else { E.perf!.do('scratch'); await g.say(E, 'That\u2019s for later.', 'proud') }
  }))
  void met; void clamp; void damp; void wrap; void stood; void next

  function* come(kind: string): Script { if (!E.away) return; L.robots.doorstep(1, true); try { yield window(kind); yield stairs() } finally { E.vanish(); E.hold = false; E.away = true; T.setPane(pane, 0, 0.45) } if (kind === 'forgot') { yield 1; return } void E.day.run('day', evening()); let t = 0; yield dt => { t += dt; return phase === 'with' || (phase as string) === 'in' && t > 2 || t > 30 } }
  void thump
  return [{ id: 'coming', size: 3, rest: 130, during: 'pizza', when: () => { if (!E.away || S.mine || L.inside() || L.robots.expecting(1)) return 0; const d = flat(win, you()); const first = !B.times('saw coming'); return d < (first ? 29 : 24) && d > 4.5 && (first || S.inc.view(win, 4, 26) > 0.2) ? (first ? 7 : 1.6) : 0 }, play: () => come(B.times('saw coming') <= 1 ? 'first' : S.force.coming ?? choose(['first', 'wait', 'first'])) }]
}
