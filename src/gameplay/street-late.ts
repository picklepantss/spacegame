/** Early, who is on his way. Has been since Thursday. */
import * as THREE from 'three'
import type { Script } from '../acting/director'
import type { Emotion } from '../acting/expressions'
import type { Gesture } from '../acting/clips'
import { choose } from '../core/math'
import type { Incident } from '../life/incidents'
import { EarlyDay } from './early-day'
import { bag, flat, forward, type Street } from './street'

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z)

export function late(S: Street): Incident[] {
  const { g, L, early: E, bonds: B } = S, T = L.town, pane = T.data.anchors.earlywin.w as number, win = T.at('earlywin'), D = T.autos.get('front1')!, you = () => S.you.pos, P = () => E.perf!, out = T.at('auto_front1').addScaledVector(T.facing('auto_front1'), 1.2), step = T.at('auto_front1').addScaledVector(T.facing('auto_front1'), -0.8)
  const toast = S.prop('toast'), spare = S.prop('spare'); let phase: 'in' | 'rush' | 'with' = 'in'
  const say = function* (t: string, e?: Emotion, k = 1, gs?: Gesture): Script { yield S.say(E, t, e, k, gs) }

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
    E.pace = 1.75; if (lost) { E.bite(null); P().feel('disappointed', 1); yield S.say(E, '\u2026They\u2019ve gone. It\u2019s fine. I\u2019m fine.', 'disappointed'); yield pal.home(); return }
    // --- past you, because stopping is a separate skill
    const d0 = you().clone().sub(E.pos).setY(0).normalize(), sd = V(-d0.z, 0, d0.x), spot = [1, -1, 1.5, -1.5].map(k => ({ by: you().clone().addScaledVector(sd, 0.95 * k), end: you().clone().addScaledVector(d0, 2.1).addScaledVector(sd, 0.75 * k) })).find(q => S.nav.free(q.end) && S.nav.clear(q.by, q.end, 0) && S.nav.free(q.by))
    if (spot) { P().feel('panicked', 1); yield E.direct(spot.by, 4.2, 0.35); let t = 0, d = 0; const s = E.direct(spot.end, 3.6, 0.3); yield dt => { t += dt; d -= dt; if (d < 0) { d = 0.09; g.fx.dust(E.pos.clone(), 2, 0.07) } E.a.posture.lean = -16; return s(dt) || t > 1.1 }; S.sound('scrape', E.pos) } E.stop(); void forward
    phase = 'with'; P().look(S.yourHead, 7); yield E.turn(you()); P().do('pant'); E.absorbed = 0; S.tell({ what: 'arrived', at: () => E.head(), tone: 'funny', size: 0.4, reach: 8, by: [E] }); yield 1.5; S.you.perf.look(() => E.head().add(V(0, 0.1, 0)), 3)
    // --- breakfast
    P().stop(); if (E.mouthful) { P().feel('concentrating', 0.8); for (let i = 0; i < 3; i++) { S.sound('crunch', E.head()); g.fx.crumbs(E.head(), 3); toast.scale.setScalar(1 - 0.28 * (i + 1)); yield 0.24 } E.bite(null); toast.scale.setScalar(1) } P().feel('delighted', 1.1); B.note('early came'); B.warm('ham', 'early', 0.02); const h = pal.hello()
    for (const [t, e, gs] of h) { yield say(t, e, 1.2, gs); yield 0.3 }
  }
  /** beside the bench: he was going to be so normal */
  function* cool(): Script {
    const { plunk, iris } = L.cast.bench; if (g.dir.busy || iris.talking || iris.hold || flat(E.pos, iris.pos) > 7.5) return; S.take(plunk, iris); try { const gx = iris.pos.clone().add(forward(iris.yaw, 2.0)); yield E.stroll(gx, { near: 0.35, pace: 1.7 }); if (flat(E.pos, iris.pos) > 3.6) return
    P().feel('smug', 1.2); yield E.turn(iris.pos); P().look(S.head(iris), 5); P().do('onehip'); iris.perf!.look(S.head(E), 4); plunk.perf!.look(S.head(E), 5); yield say('Oh. Iris. Didn\u2019t see you there. On the bench. Where you always are.', 'smug', 1.1); iris.perf!.feel('disbelief', 0.9, 3); yield 0.6
    P().stop(); P().feel('smug', 1.2); E.a.posture.side = 0; let t = 0; yield dt => { t += dt; E.a.posture.side = -20 * Math.min(1, t * 2); return t > 0.55 } // there is nothing there to lean on
    P().feel('panicked', 1.2); P().do('flail', { size: 1.1, pri: 6 }); S.sound('uhoh', E.pos); g.fx.sweat(E.a, 1, 1); t = 0; yield dt => { t += dt; E.a.posture.side = -26 + 34 * Math.sin(t * 6) * Math.exp(-t * 1.5); return t > 0.85 }; P().stop(); S.sound('stomp', E.pos); S.tell({ what: 'trip', at: () => E.head(), tone: 'funny', size: 0.75, reach: 10, by: [E], says: { plunk: ['HA! He leaned on the AIR!', 'Ten out of ten!'], vander: ['Shoelaces!'] } })
    P().feel('embarrassed', 1.2); yield 0.8; P().do('rubneck'); yield say('\u2026Meant to. It\u2019s a stretch. It\u2019s from space.', 'forced', 1.2); iris.perf!.feel('stifling', 1, 2.2); yield S.say(iris, 'We\u2019re all from space, Early.', 'sarcastic'); P().feel('embarrassed', 1.1); P().do('lookaway'); yield 0.8; B.note('early leaned'); P().settle() } finally { S.free(plunk, iris) }
  }
  // ---------------------------------------------------------------- and then the two of you
  /** out he comes. What happens after that is up to both of you: see early-day.ts */
  function* evening(): Script { try { yield burst(); yield chase(); if (phase !== 'with') return; yield () => !E.talking; pal.begin(); yield pal.together() } finally { L.robots.doorstep(1, false); E.pace = 1.75; phase = 'in' } }
  /** back at his window, to do it properly */
  function* wave(): Script { if (!E.away || S.quiet) return; E.shoe(true); E.bite(null); try { E.appear(-0.4); T.setPane(pane, 0, 1); S.sound('zip', win); yield 0.3; E.out = 0.55; P().feel('happy', 1.1); P().look(S.yourHead, 6); yield 0.4; P().do('bigwave'); yield S.line(E, choose(['BYE HAM!', 'I\u2019M HOME! I DID IT!', 'GOODNIGHT! OR WHATEVER IT IS!']), 'delighted', 1.2); yield 1.6; P().unlook(); E.out = -1; yield 0.45 } finally { E.vanish(); E.hold = false; E.away = true; T.setPane(pane, 0, 0.45) } }
  const pal = (S.pal = new EarlyDay(S, { wave })); pal.cool = cool
  S.talks.push(() => pal.meetings()); S.always(x => pal.update(x.dt))

  function* come(kind: string): Script { if (!E.away || pal.phase !== 'in') return; pal.phase = 'rush'; L.robots.doorstep(1, true); try { yield window(kind); yield stairs() } finally { E.vanish(); E.hold = false; E.away = true; T.setPane(pane, 0, 0.45) } void E.day.run('day', evening()); let t = 0; yield dt => { t += dt; return pal.phase !== 'rush' || t > 30 } }
  pal.come = () => { S.inc.stop(); void S.inc.dir.run('coming', come('first')) }
  return [{ id: 'coming', size: 3, rest: 130, during: 'pizza', when: () => { if (!E.away || pal.phase !== 'in' || pal.resting || S.mine || L.inside() || L.robots.expecting(1)) return 0; const d = flat(win, you()); const first = !B.times('saw coming'); return d < (first ? 29 : 24) && d > 4.5 && (first || S.inc.view(win, 4, 26) > 0.2) ? (first ? 7 : 1.6) : 0 }, play: () => come(B.times('saw coming') <= 1 ? 'first' : S.force.coming ?? choose(['first', 'wait', 'first'])) }]
}
