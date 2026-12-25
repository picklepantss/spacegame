/** What the Hamiltons do on a Saturday, when they do it, and what happens to them on the way. */
import * as THREE from 'three'
import type { Script } from '../acting/director'
import type { Emotion } from '../acting/expressions'
import { ARM } from '../characters/actor'
import { choose, damp, rnd, smooth } from '../core/math'
import { Errand, POSE, Resident, Said } from '../life/resident'
import { dine, flat, Household, HIGH, LOW } from './household'
import { six, un } from './six'

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z)
const bag = <T>(a: T[]) => { let q: T[] = [], last: T; return () => { if (!q.length) { q = [...a].sort(() => Math.random() - 0.5); if (q[0] === last && q.length > 1) q.push(q.shift()!) } return (last = q.shift()!) } }
const FORK = V(0, -0.045, 0.045), MUG = V(-0.02, -0.16, 0.05)

export function day(H: Household) {
  const { mum, dad, nib, g, L } = H, T = L.town, home = L.home, D = g.diary, P = g.player, seats = H.house.seats, E = (id: string, want: () => number, rest: number, run: () => Script): Errand => ({ id, want, rest, run }), low = (p: THREE.Vector3) => p.clone().setY(LOW), high = (p: THREE.Vector3) => p.clone().setY(HIGH), you = () => P.a.bonePos('head').add(V(0, 0.12, 0))
  const free = (id: string) => !seats.get(id)!.by, sat = (r: Resident, id: string) => r.seated && r.seat?.id === id, booth = (r: Resident) => r.seated && ['mum', 'dad', 'nib'].includes(r.seat?.id ?? ''), bark = (r: Resident, s: string, secs = 2.6) => { if (H.hears(r) && g.mode === 'play') g.bark(r, s, secs) }
  /** breakfast lasts until he's had a chance to be late for it */
  let downAt = -1; const breakfast = () => H.T < 95 || (downAt < 0 ? H.T < 420 : H.T - downAt < 75), upstairs = () => H.in && P.pos.y > 2.6

  // ================================================================ everybody
  function* meal(r: Resident, id: 'mum' | 'dad' | 'nib', secs: number): Script { yield r.sit(id, function* () { r.give(H.bit('fork'), dine(id), 'handR', FORK, 1.0); yield secs }) }
  /** stand somewhere and look at something */
  function* gaze(r: Resident, at: THREE.Vector3, to: THREE.Vector3, secs: number, say: () => [string, Emotion?] | null): Script { yield r.go(at); yield r.turn(to); r.perf!.look(to, secs + 2); yield rnd(1, 2); const s = say(); if (s && H.hears(r)) yield H.say(r, s[0], s[1]); yield secs; r.perf!.unlook() }

  // ================================================================ Mum
  const stove = low(H.at('homekitchen')), hold = (k = 1) => ({ L: { p: V(0.22, -0.15, 0.30), w: k, pole: V(1, -0.5, 0) } })
  function* cook(): Script { yield mum.go(stove); yield mum.turn(T.yaw('homekitchen')); mum.pose = (r, c) => { const s = c.t * 2.6; if (r.talking || r.a.talking > 0) { r.a.reach.L = hold(r.grip).L; return } r.a.reach.R = { p: V(-0.15 + Math.cos(s) * 0.075, -0.10, 0.40 + Math.sin(s) * 0.06), w: r.grip, pole: V(-1, -0.4, 0) }; r.a.reach.L = hold(r.grip).L; r.a.headPitch = 0.34; r.a.posture.lean = 4 }; try { yield rnd(9, 15); if (H.hears(mum) && Math.random() < 0.6) yield H.say(mum, choose(['Don\u2019t you look at me like that.', 'It\u2019s thinking about it.', 'More purple. It always wants more purple.', 'Elbow. I\u2019m stirring. We\u2019re not BOTH stirring.']), 'concentrating'); yield rnd(10, 18) } finally { mum.pose = null } }
  function* door(): Script {
    const p = T.at('homemum'); let k0 = 0; yield mum.go(low(p)); yield mum.turn(T.yaw('homemum')); mum.pose = (r, c) => { const a = r.a, far = r.near > 2.6 && r.near < 15 && !r.talking && !H.in, w = far ? 0.5 + 0.5 * Math.sin(c.t * 0.9 - 0.6) : 0, k = smooth(0.35, 0.65, w); k0 = damp(k0, 1, 4, c.dt); a.armBlend = k0; a.armR = ARM(8 + 148 * k, 14 + (22 + Math.sin(c.t * 9) * 16) * k, 14 + 20 * k, 0.2); a.armL = r.talking && a.talking > 0 ? ARM(46 + Math.sin(c.t * 7) * 9, 24, 84, 0.2) : ARM(18, 34, 96, 0.8); if (k > 0.5) a.posture.side = Math.sin(c.t * 4.5) * 1.6 }
    try { let t = rnd(35, 60); yield dt => (t -= dt * (H.in ? 2.5 : 1)) < 0 } finally { mum.pose = null; mum.a.armBlend = 0 }
  }
  const drum = low(H.at('wash', 0.05, 0, 0.82)), hamDoor = six(-13.75, HIGH, 4.12), pants = high(H.at('wardrobe', -0.55, 0, 1.0))
  /** clean things go up; the same things will come down again on Tuesday */
  function* washing(): Script {
    yield mum.go(drum); yield mum.turn(T.at('wash')); mum.perf!.do('think'); yield 1.6; if (H.hears(mum)) yield H.say(mum, choose(['It\u2019s done. It\u2019s just enjoying itself.', 'Seven socks. That\u2019s not even a number.', 'Out you come. Not you. You\u2019re a cushion.']), 'happy')
    mum.give(H.bit('basket'), POSE.box(0.24, -0.14), 'chest', V(0, -0.30, 0.34)); yield 0.6; mum.greet(); yield mum.go(hamDoor); const visit = home.room(); if (visit) { yield mum.turn(P.pos); yield H.say(mum, 'Knock knock.', 'happy'); if (home.room()) g.rig.glance(() => mum.pos); if (D.times('homework') || Math.random() < 0.5) yield 0.4; yield H.say(mum, 'I\u2019m coming in. \u2026I\u2019m in.', 'happy') }
    yield mum.go(pants, { near: 0.3 }); yield mum.turn(T.at('wardrobe')); home.wardrobe(true); yield 1; if (home.room()) { yield H.say(mum, choose(['These are your GOOD pants. Don\u2019t show anybody.', 'I\u2019m putting these in the PANTS place, Ham. Where pants GO.', 'One of these isn\u2019t yours. One of these isn\u2019t anybody\u2019s.']), 'affection'); P.perf.feel('embarrassed', 1.1, 2.6) } mum.put_down(); yield 0.7; home.wardrobe(false); yield 0.5
    if (home.room() && !H.told.has('floor')) { H.told.add('floor'); mum.perf!.look(P.pos.clone().add(V(0, -0.2, 0)), 2); yield H.say(mum, 'I can nearly see the floor. Well done.', 'proud') } yield mum.go(six(-15.8, HIGH, 2.6))
  }
  function* passing(): Script {
    const p = six(-11.35, LOW, 8.75); mum.give(H.bit('basket'), POSE.box(0.24, -0.14), 'chest', V(0, -0.30, 0.34)); yield mum.go(p); yield mum.turn(T.at('tv6')); mum.perf!.look(T.at('tv6'), 60); yield 2.5; if (H.hears(mum)) yield H.say(mum, 'I\u2019m not watching it. I\u2019m passing.', 'innocent'); yield rnd(9, 14); mum.perf!.look(T.at('tv6'), 30); if (H.hears(mum)) yield H.say(mum, choose(['Is that the same man?', 'He\u2019s going to open that door. DON\u2019T open the door.', 'Oh, she\u2019s back. I thought she was a lamp.']), 'intrigued'); yield rnd(5, 9); if (H.hears(mum)) yield H.say(mum, '\u2026Right. I was doing something.', 'realisation'); mum.perf!.unlook()
  }
  function* tea(r: Resident, id: 'mum' | 'dad'): Script { yield r.go(low(H.at('homekitchen', -0.6))); yield r.turn(T.yaw('homekitchen')); r.perf!.do('flick', { size: 0.8 }); yield 1.4; r.give(H.bit('mug'), POSE.mug(), 'handR', MUG); yield 0.5; if (free(id)) yield r.sit(id, rnd(25, 40)); else yield rnd(6, 9) }
  mum.errands = [E('cook', () => (breakfast() ? 5 : 2.4), 14, cook), E('door', () => (breakfast() ? 0 : H.in ? 0.5 : H.near ? 1.4 : 2.6), 60, door), E('washing', () => (breakfast() ? 0 : 1.7), 170, washing), E('telly', () => (breakfast() ? 0 : 1.2), 150, passing), E('tea', () => (breakfast() ? 1 : 1.4), 120, () => tea(mum, 'mum')), E('meal', () => (breakfast() ? 2.4 : 0), 60, () => meal(mum, 'mum', rnd(20, 34))), natter(mum, dad, 1.5), natter(mum, nib, 0.9)]

  // ================================================================ Dad
  const view = T.at('photo0'), stand = high(H.at('photo0', 0, 0, 1.05)), close = high(H.at('photo0', 0.12, 0, 0.62))
  function* admire(): Script { yield dad.go(stand); yield dad.turn(view); const Q = dad.perf!; Q.look(view, 60); Q.feel('proud', 0.8, 20); yield 2; Q.do('tilt'); yield 1.8; yield dad.go(close, { near: 0.1 }); yield dad.turn(view); Q.look(view, 30); dad.pose = r => { r.a.reach.R = { p: V(-0.02, 0.10, 0.52), w: r.grip, pole: V(-1, -0.4, 0) } }; try { yield 0.7; home.nudge(0.05); yield 0.9 } finally { dad.pose = null } yield dad.go(stand); yield dad.turn(view); Q.look(view, 12); yield 1.4; home.nudge(0); if (H.hears(dad)) yield H.say(dad, choose(['There. Now you can see the dot.', 'You have to let your eyes give up a bit.', 'I took four hundred of those. That\u2019s the one where it\u2019s dark.']), 'proud'); yield rnd(3, 6); Q.unlook() }
  const sill = six(-8.35, HIGH, 0.55)
  function* gazing(): Script { yield gaze(dad, sill, sill.clone().add(V(6, 1.2, -1)), rnd(18, 30), () => [choose(['Still there.', 'Evening. Morning. Whatever you are.', 'Lovely bit of nothing, that.']), 'relaxed']) }
  function* fix(): Script {
    yield dad.go(low(H.at('wash', -0.25, 0, 0.92))); yield dad.turn(T.at('wash')); dad.give(H.bit('spanner'), r => { r.a.reach.R = { p: V(-0.16, 0.0 + Math.sin(r.now * 5) * 0.05, 0.46), w: r.grip * (r.a.talking > 0 ? 0 : 1), pole: V(-1, -0.4, 0) }; r.a.reach.L = { p: V(0.20, -0.05, 0.44), w: r.grip, pole: V(1, -0.5, 0) }; r.a.posture.lean = 9; r.a.headPitch += 0.22 }, 'handR', V(0, -0.02, 0.04), 1.1); const Q = dad.perf!; Q.feel('concentrating', 1, 12)
    yield 2.4; H.house.sound('clunk', T.at('wash')); if (H.hears(dad)) yield H.say(dad, choose(['It\u2019s not supposed to make that noise.', 'Righty tighty. Lefty\u2026 also tighty.', 'There\u2019s your problem. It\u2019s round.']), 'concentrating'); yield 3; H.house.sound('box', T.at('wash')); yield 1.6; H.house.sound('creak', T.at('wash')); if (H.hears(dad)) { yield H.say(dad, 'It is NOW.', 'proud'); yield 0.8 } dad.put_down(); Q.do('hips'); yield 1.4; if (H.hears(dad)) yield H.say(dad, choose(['One left over. There\u2019s always one left over.', 'I\u2019ve made it better. It used to work AND be quiet.']), 'happy')
  }
  function* lunch(): Script { yield dad.go(low(H.at('cold', 0.05, 0, 1.0))); yield dad.turn(T.at('cold')); home.fridgeDoor(true); dad.perf!.look(T.at('cold').add(V(0, 1.1, 0)), 5); yield 2.2; if (H.hears(dad)) yield H.say(dad, choose(['Hello, everybody.', 'What do I feel like? \u2026What feels like me?']), 'happy'); yield 1; dad.give(H.bit('sandwich'), (r, c) => dine('dad')(r, c), 'handR', V(0, -0.03, 0.07), 0.4); home.fridgeDoor(false); yield 0.6; const s = free('stool1') ? 'stool1' : 'stool2'; yield dad.sit(s, function* () { const eat = dine('dad'); dad.pose = eat; yield rnd(16, 26) }) }
  dad.errands = [E('meal', () => (breakfast() ? 7 : 0.6), 20, () => meal(dad, 'dad', rnd(40, 70))), E('tea', () => (breakfast() ? 0 : 1.5), 90, () => tea(dad, 'dad')), E('view', () => (breakfast() ? 0 : 1.5), 160, admire), E('window', () => (breakfast() ? 0 : 1.2), 150, gazing), E('fix', () => (breakfast() ? 0 : 1.5), 170, fix), E('lunch', () => (breakfast() ? 0 : 1), 260, lunch), natter(dad, nib, 1), natter(dad, mum, 0.8)]

  // ================================================================ Nib, who is a bus
  const den = () => nib.sit('den', function* () { nib.perf!.feel('concentrating', 0.8, 9); yield rnd(16, 26); if (H.hears(nib) && nib.near > 2) { yield H.say(nib, choose(['(to somebody) No. You can\u2019t come in. You haven\u2019t got a face.', 'This is Bus Control. Go ahead, buses.', 'Ninety-eight. Ninety-nine. Ninety-ten.']), 'concentrating'); yield rnd(4, 8) } })
  const telly = () => nib.sit('tv', function* () { nib.perf!.look(T.at('tv6'), 90); let t = rnd(30, 50); while (t > 0) { yield 6; t -= 6; if (Math.random() < 0.35 && nib.a.act.idle) nib.perf!.do(choose(['bounce', 'laugh', 'point'] as const)) } nib.perf!.unlook() })
  /** stops, in order; and yes, you may */
  const STOPS: [string, THREE.Vector3, string][] = [['sofa', six(-12.35, LOW, 4.35), 'Ding ding! Sofa! Mind the Dad!'], ['kitchen', six(-13.55, LOW, 4.6), 'Ding ding! KITCHEN! Change here for biscuits!'], ['washing', six(-13.7, LOW, 7.75), 'Ding ding! The Washing! Please don\u2019t get in the washing!'], ['hall', six(-11.6, LOW, 1.5), 'Ding ding! Front Door! Outside is CLOSED!'], ['landing', six(-15.6, HIGH, 2.6), 'Ding ding! UPSTAIRS! The bus is tired!'], ['ham', six(-13.7, HIGH, 4.2), 'Ding ding! Ham\u2019s Room! Hold your NOSE!']]
  let rides = 0
  function* bus(): Script {
    const Q = nib.perf!; nib.give(H.bit('wheel'), r => { const t = Math.sin(r.now * 3.2) * 0.25; r.a.reach.L = { p: V(0.085, 0.02 + t * 0.12, 0.17), w: r.grip, pole: V(1, -0.6, 0) }; r.a.reach.R = { p: V(-0.085, 0.02 - t * 0.12, 0.17), w: r.grip, pole: V(-1, -0.6, 0) }; if (r.holding) r.holding.rotation.z = t * 1.6 }, 'chest', V(0, 0.03, 0.35)); let aboard = 0, told = false, got = 0; Q.feel('excited', 1, 60); if (H.hears(nib)) yield H.say(nib, 'BRRRRRM.', 'excited')
    try { for (const [id, p, s] of STOPS) {
      const go = nib.go(p, { pace: 2.15, near: 0.25 }); let beep = rnd(2, 4), done = false; const run = H.also(go, () => { done = true }); try { yield dt => { run(dt); beep -= dt; const d = flat(P.pos, nib.pos), same = Math.abs(P.pos.y - nib.pos.y) < 1.4; if (same && d < 3.1 && P.vel.length() > 0.8) aboard += dt; if (beep < 0) { beep = rnd(5, 9); if (nib.a.talking <= 0) bark(nib, choose(['BEEP BEEP!', 'Brrrrrm.', 'Next stop, SOON!', 'Neeeeow.']), 1.6) } if (aboard > 3.5 && !told) { told = true; beep = 6; got = 1; Q.look(you, 2.5); bark(nib, 'You haven\u2019t got a ticket! \u2026It\u2019s FINE! You\u2019re with the driver!', 3.4) } return done } } finally { run.stop() }
      if (H.hears(nib)) yield H.say(nib, s, 'proud', false, 'bounce'); else yield 1.4; yield 0.7; if (got && id === 'landing') { P.perf.feel('happy', 1.1, 2); yield H.say(nib, 'Everybody off! Everybody back on!', 'excited') } }
      if (got) { rides++; D.did('bus'); Q.look(you, 3); yield H.say(nib, rides > 1 ? 'Thank you for travelling with NIB. Again.' : 'That was the whole bus. You did the whole BUS.', 'delighted', false, 'bounce'); L.street.bonds.warm('ham', 'nib', 0.03) } else if (H.hears(nib)) yield H.say(nib, 'Not in service.', 'exhausted', false, 'pant')
    } finally { Q.settle() }
  }
  /** his room's empty. It's practically an invitation */
  const caught = bag(['I wasn\u2019t.', 'It was ON.', 'I\u2019m a different Nib.', 'I was looking after it.'])
  function* trespass(): Script {
    if (home.room()) return; yield nib.sit('bean', function* () { home.pad(false); nib.give(home.paddle(), POSE.game(), 'chest', V(0, -0.02, 0.36), -0.6); let t = rnd(40, 70); try { yield dt => { t -= dt; if (nib.a.act.idle && Math.random() < dt * 0.25) nib.perf!.do('bounce', { size: 0.7 }); return t < 0 || home.room() } } finally { nib.put_down(); home.pad(true) } }); if (!home.room()) return
    const Q = nib.perf!; Q.look(you, 3); Q.feel('shocked', 1.4, 1.4); if (nib.a.act.idle) Q.do('startle'); P.perf.look(() => nib.head(), 2); yield 0.7; Q.feel('guilty', 1.3, 4); yield H.say(nib, caught(), 'innocent'); D.did('caught nib'); yield nib.go(six(-13.6, HIGH, 4.15), { pace: 2.7, near: 0.4 }); if (H.hears(nib) || upstairs()) yield H.say(nib, choose(['I BEAT YOUR SCORE! \u2026I didn\u2019t. But I COULD.', 'Your beanbag\u2019s warm now. You\u2019re welcome.']), 'mischievous'); yield nib.go(six(-15.8, HIGH, 2.4), { pace: 2.4 })
  }
  function* doorway(): Script { yield nib.go(six(-13.35, HIGH, 4.1)); if (!home.room()) return; yield nib.turn(P.pos); nib.perf!.look(you, 30); yield 2.4; g.rig.glance(() => nib.pos); yield H.say(nib, 'What you doing.', 'curious'); yield 2.6; if (!home.room()) return; yield H.say(nib, 'Why.', 'curious'); yield 3; if (!home.room()) return; nib.perf!.do('tilt'); yield 1.4; yield H.say(nib, choose(['Can I do it.', 'You\u2019ve got a face like a spoon.', 'I\u2019m not in your room. Look. I\u2019m EXACTLY not in it.']), 'mischievous'); yield 3; yield H.say(nib, 'Boring.', 'bored'); nib.perf!.unlook() }
  nib.errands = [E('meal', () => (breakfast() ? 6 : 0.3), 25, () => meal(nib, 'nib', rnd(30, 55))), E('telly', () => (breakfast() ? 1 : 2.4), 30, telly), E('den', () => (breakfast() ? 0 : 1.6), 100, den), E('bus', () => (breakfast() || !H.near ? 0 : 1.8), 130, bus), E('trespass', () => (breakfast() || upstairs() ? 0 : D.times('console') || D.times('lost') ? 1.8 : 1), 200, trespass), E('doorway', () => (home.room() && H.T > 60 ? 2.6 : 0), 190, doorway), natter(nib, dad, 0.8)]

  // ================================================================ what they talk about
  const TALK: Record<string, Said[][]> = {
    'dad nib': [
      [[1, 'Dad. What\u2019s at the bottom of space?', 'curious'], [0, 'There isn\u2019t one.', 'relaxed'], [1, 'So what\u2019s it STOOD on?', 'suspicious'], [0, '\u2026Eat your breakfast.', 'concern']],
      [[0, 'Elbows.', 'relaxed', 'point'], [1, 'They\u2019re not elbows. They\u2019re brakes.', 'proud']],
      [[1, 'If I eat this, do I get bigger?', 'curious'], [0, 'That\u2019s the idea.', 'happy', 'nod'], [1, 'And if I eat ALL of it?', 'excited'], [0, 'Then there\u2019s none for me.', 'concern'], [1, 'That\u2019s not what I asked.', 'smug']],
      [[0, 'Who\u2019s had my good spoon?', 'suspicious'], [1, 'It\u2019s not good. It\u2019s been BAD.', 'innocent']],
      [[1, 'Is Ham older than the lamp?', 'curious'], [0, 'No.', 'relaxed', 'shake'], [1, 'So the lamp\u2019s in charge.', 'realisation'], [0, 'Sometimes.', 'relaxed']],
      [[0, 'When I was your age this was all void.', 'proud'], [1, 'It\u2019s STILL void.', 'confused', 'point'], [0, 'Yes, but it was nearer.', 'relaxed']],
    ],
    'mum dad': [
      [[0, 'You\u2019ve done the crossword in pen.', 'suspicious'], [1, 'I was confident.', 'proud'], [0, 'Seven across is \u201CHELP\u201D.', 'concern']],
      [[1, 'It\u2019s making that noise again.', 'concern', 'point'], [0, 'What noise?', 'curious'], [1, '\u2026It\u2019s stopped. It\u2019s stopped because you\u2019re here.', 'disappointed'], [0, 'It\u2019s frightened of me.', 'smug']],
      [[0, 'Your mother rang.', 'relaxed'], [1, 'What did she want?', 'curious'], [0, 'To know if the phone was working.', 'relaxed'], [1, 'And WAS it?', 'intrigued']],
      [[1, 'We should paint the landing.', 'happy'], [0, 'We did. In March.', 'relaxed'], [1, 'What colour?', 'curious'], [0, 'That colour.', 'bored', 'point']],
      [[0, 'He\u2019s up, then.', 'relaxed'], [1, 'Who is?', 'curious'], [0, 'Our son.', 'concern'], [1, 'Oh, GOOD. I thought it was the pipes.', 'relief']],
      [[1, 'Did we ever find out what\u2019s behind that wall?', 'curious'], [0, 'Next door.', 'relaxed'], [1, 'And do THEY know?', 'suspicious']],
    ],
    'mum nib': [
      [[0, 'What\u2019s in your pocket?', 'suspicious', 'point'], [1, 'Nothing.', 'innocent'], [0, 'It\u2019s moving.', 'concern'], [1, 'It\u2019s a SHY nothing.', 'guilty']],
      [[1, 'When I\u2019m a bus, will you still love me?', 'curious'], [0, 'That depends on the route, sweetheart.', 'affection']],
      [[0, 'Did you clean your teeth?', 'suspicious'], [1, 'I cleaned ONE.', 'proud'], [0, 'Which one?', 'concern'], [1, 'The main one.', 'proud']],
      [[1, 'Mum, I\u2019ve put something somewhere.', 'guilty'], [0, 'What? Where?', 'concern'], [1, 'It\u2019s a SURPRISE.', 'delighted', 'bounce'], [0, 'For who?', 'concern'], [1, 'For whoever FINDS it.', 'mischievous']],
    ],
  }
  /** things worth mentioning, once, because they happened */
  const NEWS: [flag: string, pair: string, lines: Said[]][] = [
    ['caught pizza', 'mum dad', [[0, 'He caught a pizza. Out of the AIR.', 'proud', 'thisbig'], [1, 'Whose pizza?', 'curious'], [0, 'Does it matter?', 'proud'], [1, 'It does if it had mushrooms.', 'concern']]],
    ['cake', 'mum dad', [[1, 'Somebody\u2019s touched the force field.', 'suspicious'], [0, 'It was Ham.', 'relaxed'], [1, 'How do you know?', 'curious'], [0, 'His eyebrows arrived before he did.', 'smug']]],
    ['norm', 'mum dad', [[0, 'He\u2019s been talking to the bed again.', 'concern'], [1, 'Does it answer?', 'curious'], [0, '\u2026It sounds like it.', 'uncomfortable'], [1, 'Good for him. I never got a word out of it.', 'relaxed']]],
    ['beat MUM', 'dad nib', [[1, 'Ham BEAT her. At the MOON.', 'shocked'], [0, 'We don\u2019t talk about it.', 'panicked', 'shake'], [1, 'She\u2019s doing the washing-up really LOUD.', 'nervous'], [0, 'Eat quietly.', 'nervous']]],
    ['pyjamas out', 'mum dad', [[0, 'He went out in them. In front of Mrs. Vandersloop.', 'embarrassed'], [1, 'What did she say?', 'concern'], [0, '\u201CGood evening.\u201D', 'sad'], [1, 'Oof.', 'uncomfortable']]],
    ['biscuit', 'mum nib', [[0, 'There were NINE in that jar.', 'suspicious', 'count'], [1, 'It was Ham.', 'innocent', 'point'], [0, 'I haven\u2019t asked anybody yet.', 'suspicious'], [1, 'I\u2019m saving you time.', 'proud']]],
    ['homework', 'mum dad', [[0, 'He\u2019s doing his homework.', 'shocked'], [1, 'On a SATURDAY? Is he ill?', 'concern'], [0, 'He\u2019s written about us.', 'nervous'], [1, '\u2026How do I come out of it?', 'nervous']]],
    ['towers', 'mum dad', [[0, 'He\u2019s been over at Meridian. In the tube. On his own.', 'concern'], [1, 'I went in a tube once.', 'proud'], [0, 'That was a slide.', 'relaxed'], [1, 'It was a slide AFTERWARDS.', 'proud']]],
    ['dolores', 'mum dad', [[0, 'He found Dolores.', 'proud'], [1, 'She was never lost. She was between things.', 'relaxed']]],
    ['jelly', 'dad nib', [[1, 'Ham\u2019s gone bouncy.', 'delighted', 'bounce'], [0, 'It wears off.', 'relaxed'], [1, 'Does it HAVE to?', 'sad']]],
  ]
  const who = { mum, dad, nib } as Record<string, Resident>, packs = Object.fromEntries(Object.entries(TALK).map(([k, v]) => [k, bag(v)]))
  const topic = (a: Resident, b: Resident): { a: Resident; b: Resident; lines: Said[] } | null => { const k = [`${a.card.id} ${b.card.id}`, `${b.card.id} ${a.card.id}`].find(q => TALK[q]); if (!k) return null; const [x, y] = k.split(' ').map(i => who[i]); const n = NEWS.find(q => q[1] === k && D.times(q[0]) && !D.times('heard ' + q[0])); if (n && (H.hears(a) || H.hears(b))) { D.did('heard ' + n[0]); return { a: x, b: y, lines: n[2] } } return { a: x, b: y, lines: packs[k]() } }
  function natter(r: Resident, o: Resident, w: number): Errand { return E('natter ' + o.card.id, () => (o.free && !o.seat && o.what !== 'scene' && o.level === r.level && H.near ? w : 0), 70, function* () { const t = topic(r, o); if (t) yield r.chat(o, t.a === r ? t.lines : t.lines.map(([i, ...q]) => [1 - i, ...q] as Said)) }) }
  // two people within earshot of each other, neither of whom is going anywhere
  let quiet = 6; H.always(dt => { if (g.mode !== 'play' || H.dir.busy || H.inc.now) return; if ((quiet -= dt) > 0) return; quiet = 3; const F = H.all.filter(r => r.free && r.what !== 'scene' && r.perf!.free && (r.seated || r.what === 'cook') && H.hears(r)); if (F.length < 2 || g.ui.voices || g.ui.shouting) return; const a = choose(F), b = choose(F.filter(q => q !== a)); if (flat(a.pos, b.pos) > 3.4) return; const t = topic(a, b); if (!t) return; quiet = rnd(13, 26); void H.dir.run('table', H.swap(t.a, t.b, t.lines)) })

  // ================================================================ noticing you
  const near = (max = 8) => H.all.filter(r => r.free && H.hears(r) && r.near < max).sort((a, b) => a.near - b.near), greet = (r: Resident, s: string, e: Emotion, g_?: 'bigwave' | 'wave' | 'nod' | 'hips' | 'point' | 'bounce') => { r.greet(); r.perf!.look(you, 3.4); r.perf!.feel(e, 1, 3); if (g_ && r.a.act.idle) r.perf!.brief(g_); r.perf!.after(0.35, () => bark(r, s, 1.5 + s.length * 0.045)) }
  H.onCome.push((from, away) => {
    if (from === 'up' && downAt < 0) { downAt = H.T; H.later(1.1, () => { const r = near()[0]; if (!r) return; if (r === mum) greet(mum, D.times('five more') ? 'It lives! Good afternoon, love.' : 'There he is. Morning, love. You\u2019ve got quilt on your face.', 'affection', 'wave'); else if (r === dad) greet(dad, 'Ah! It walks. Sit down, there\u2019s breakfast. There WAS breakfast.', 'happy', 'nod'); else greet(nib, 'HAM\u2019S UP! He\u2019s got his FEET on!', 'delighted', 'bounce'); H.later(3.2, () => { const q = near(9).find(x => x !== r); if (q) greet(q, q === nib ? 'I\u2019ve been up for HOURS. I\u2019ve been up since I was BORN.' : q === dad ? 'Afternoon, son. Mind the Nib.' : 'Cereal\u2019s on the side. Don\u2019t let it settle.', q === nib ? 'proud' : 'happy') }) }); return }
    if (from === 'out' && away > 40) H.later(0.9, () => {
      const r = near(10)[0]; if (!r) return; const N: [string, Resident, string, Emotion][] = [['caught pizza', mum, 'You smell of pizza. \u2026It\u2019s an improvement.', 'affection'], ['pyjamas out', mum, 'You\u2019ve been OUT. In those. They\u2019ve all seen the SLIPPERS.', 'embarrassed'], ['towers', mum, 'You\u2019ve been up those towers. You\u2019ve got lift hair.', 'suspicious'], ['beat early', dad, 'Somebody\u2019s pleased with himself. Did we win? What did we win?', 'happy'], ['dolores', mum, 'Your bag was humming when you left. It isn\u2019t now. I miss it.', 'affection'], ['hoop', nib, 'I saw you do the HOOP! I saw it with my OWN FACE!', 'excited'], ['caught melon', dad, 'Was that you, with the melon? I heard it go past.', 'proud'], ['telescope', dad, 'Did you see her? The ringed one? She\u2019s looking well.', 'intrigued']]
      const n = N.find(q => D.times(q[0]) && !D.times('told ' + q[0]) && q[1].free && H.hears(q[1])); if (n) { D.did('told ' + n[0]); greet(n[1], n[2], n[3]); return }
      greet(r, r === mum ? choose(['Wipe your feet. \u2026Not on that.', 'You\u2019re back! Did you eat? What did you eat? WHO did you eat?', 'There you are. I\u2019d just started worrying. I\u2019d done the first bit.']) : r === dad ? choose(['You\u2019re back! Where were you? No, don\u2019t tell me. I\u2019ll enjoy wondering.', 'Was it nice out? Still dark?', 'Welcome home, son. Nothing\u2019s changed. I moved a chair.']) : choose(['What did you bring me?', 'HE\u2019S BACK! \u2026It\u2019s only Ham.', 'I sat in ALL your seats.']), 'happy', r === nib ? 'bounce' : 'nod')
    })
  })
  let left = -200; H.onGo.push(to => { if (to !== 'out' || H.T - left < 90) return; left = H.T; const r = near(9)[0]; if (!r) return; const s = r === mum ? (P.wear === 'pj' ? 'Ham? You\u2019ve not got any\u2026 HAM?' : choose(['Back before the lights dim!', 'Have you got your hoodie? Is it ON you?', 'Be nice! Or be QUICK!'])) : r === dad ? choose(['If you find a small screw out there, it\u2019s ours.', 'Say hello to outside for me!', 'Bring back a newspaper! From any day!']) : choose(['Can I come? \u2026I don\u2019t want to.', 'I\u2019m having your ROOM!', 'BYE FOREVER!']); greet(r, s, r === nib ? 'mischievous' : 'affection', 'wave') })
  // standing there, being tall
  const loiter = new Map<Resident, number>(); const LINGER: Record<string, () => string> = { mum: bag(['Did you want something, love, or are you just being tall?', 'I can FEEL you hovering.', 'If you\u2019re stopping there, hold this. \u2026I haven\u2019t got anything. I\u2019d have found something.']), dad: bag(['You can stay. You just can\u2019t help.', 'Do you want to hold the torch? There isn\u2019t a torch.', 'This is nice. Men. Standing.']), nib: bag(['Stop LOOKING at me. \u2026Now stop NOT looking at me.', 'It\u2019s my turn to be here.', 'I can hear your nose.']) }
  H.always(dt => { if (g.mode !== 'play') return; for (const r of H.all) { let t = loiter.get(r) ?? 0; const by = r.near < 1.7 && r.free && Math.abs(r.pos.y - P.pos.y) < 1 && P.vel.length() < 0.3 && !P.seated && !P.held; t = by ? t + dt : Math.min(0, t + dt * 0.25); if (t > 7) { t = -45; if (!g.ui.voices) greet(r, LINGER[r.card.id](), r === nib ? 'irritated' : 'happy') } loiter.set(r, t) } })

  incidents(H)
}

// ================================================================== things that happen
function incidents(H: Household) {
  const bark = (r: Resident, s: string, secs: number) => { if (H.hears(r)) H.g.bark(r, s, secs) }
  const { mum, dad, nib, g, L } = H, T = L.town, home = L.home, D = g.diary, P = g.player, you = () => P.a.bonePos('head').add(V(0, 0.12, 0)), head = (r: Resident) => () => r.head().add(V(0, 0.12, 0))
  /** a scene led by one person; the rest carry on around them */
  const led = (r: Resident, s: () => Script) => function* (): Script { let done = false; void r.instead(s()).then(() => { done = true }); r.what = 'scene'; try { yield () => done } finally { if (!done) r.day.cancel(); if (!r.day.busy) r.begin() } }, idle = (r: Resident) => r.free && !r.climbing

  // ---------------------------------------------------------------- the glasses
  // He owns the widest glasses on the station. They're on his head
  const LOOK: [THREE.Vector3, THREE.Vector3, () => Script][] = [
    [six(-16.75, 0.18, 5.15), T.at('jar'), function* () { dad.perf!.do('rubneck'); yield H.say(dad, 'Not in the biscuits.', 'confused'); const E = home.elbow; E.who = head(dad); E.start('pat', 3.2); yield 1.4; dad.perf!.look(() => E.hand, 1.6); yield 0.7; yield H.say(dad, 'Not NOW, Elbow. I\u2019m looking for my glasses.', 'irritated'); E.who = null }],
    [H.at('cold', 0.05, 0, 1.0).setY(0.18), T.at('cold').add(V(0, 1, 0)), function* () { home.fridgeDoor(true); yield 1.4; dad.perf!.feel('concentrating', 1, 2); yield 0.8; home.fridgeDoor(false); yield H.say(dad, 'Not in there. \u2026Cold, though.', 'confused') }],
    [six(-12.3, 0.18, 7.0), T.at('homeseat'), function* () { dad.a.posture.lean = 12; dad.perf!.do('scratch'); yield H.say(dad, 'I had them when I was looking for them.', 'disbelief') }],
    [six(-11.6, 0.18, 1.9), six(-10, 1.2, -0.6), function* () { dad.perf!.do('palms'); yield H.say(dad, 'They can\u2019t have gone OUT.', 'concern') }],
  ]
  function* searching(): Script {
    const Q = dad.perf!; H.wear('up'); H.lost = true; Q.feel('concern', 0.9, 40); yield dad.stand(); Q.do('scratch'); yield 1; yield H.say(dad, 'Has anybody seen my glasses?', 'concern', true); let n = 0
    try {
      for (const [p, at, f] of [...LOOK].sort(() => Math.random() - 0.5).slice(0, 3)) {
        yield dad.go(p); yield dad.turn(at); Q.look(at, 3); yield 0.7; yield f(); yield 0.6; n++
        const w = [nib, mum].find(r => idle(r) && r.level === dad.level && flat(r.pos, dad.pos) < 5.5); if (w === nib && n === 1) { nib.perf!.look(head(dad), 5); yield H.say(nib, 'Dad.', 'curious'); yield H.say(dad, 'Not now, Nib.', 'concentrating'); yield H.say(nib, 'DAD.', 'irritated', false, 'point'); yield H.say(dad, 'I\u2019m LOOKING, Nib.', 'irritated') }
      }
      const w = [mum, nib].find(r => idle(r) && r.level === dad.level) ?? mum; if (w.level !== dad.level || flat(w.pos, dad.pos) > 3.2) yield dad.go(w.pos.clone(), { near: 1.4, with: undefined }); yield dad.turn(w.pos); Q.look(head(w), 6); yield H.say(dad, w === mum ? 'I\u2019ve looked everywhere there is.' : 'All right. WHAT, Nib?', 'exhausted'); if (w === nib) w.perf!.look(head(dad), 4); yield 0.4; yield H.say(w, w === mum ? 'Head.' : 'They\u2019re on your HEAD.', w === mum ? 'relaxed' : 'exhausted'); yield found(w === mum ? 'Thank you, love.' : '\u2026Were they there the whole time?')
      if (w === nib) yield H.say(nib, 'I\u2019ve been saying DAD.', 'irritated')
    } finally { home.elbow.who = null; if (H.lost && !H.telling) { H.lost = false; H.wear('pocket') } }
  }
  /** the hand goes up. The hand stops. */
  function* found(after: string): Script { const Q = dad.perf!; H.lost = false; Q.feel('confused', 1, 2); let k = 0; const up: NonNullable<Resident['pose']> = r => { r.a.reach.R = { p: V(-0.20, 0.86, 0.12), w: r.grip, pole: V(-1, -0.2, 0.2) } }; dad.pose = up; try { yield 0.9; Q.feel('realisation', 1.2, 1.4); H.house.sound('tick', dad.head()); yield 0.8; H.wear('on'); H.house.sound('fwip', dad.head()); k = 1 } finally { dad.pose = null; if (!k) H.wear('on') } yield 0.5; Q.feel('delighted', 1.1, 3); yield H.say(dad, 'There you all are! You\u2019ve got EDGES!', 'delighted'); if (after) yield H.say(dad, after, 'embarrassed'); H.later(100, () => { if (!H.lost) H.wear('pocket') }) }
  /** Ham tells him */
  H.tellHim = () => { void dad.instead(found('')).then(() => { if (!dad.day.busy) dad.begin() }); dad.what = 'scene' }
  H.jobs.push({ id: 'specs', size: 2, rest: 700, who: () => [dad], when: () => (H.in && H.T > 100 && idle(dad) && dad.level === 0 && P.pos.y < 2 ? 1.1 : 0), play: led(dad, searching) })

  // ---------------------------------------------------------------- whose turn it is
  function* war(): Script {
    const tv = home.telly, at = T.at('tv6'), Q = dad.perf!, N = nib.perf!, flip = (r: Resident, to: string) => { if (r.a.act.idle) r.perf!.do('flick'); tv.flip(to); home.ears = 1; H.house.sound('burst', at) }
    if (!nib.seated || nib.seat?.id !== 'tv') { H.ask(nib, nib.sit('tv', 120)); let t = 0; yield dt => (t += dt) > 14 || (nib.seated && nib.seat?.id === 'tv'); if (t > 14) { nib.begin(); return } } tv.flip('Captain Mop'); nib.hold = true; try {
      N.look(at, 9); N.feel('delighted', 1, 9); yield dad.go(six(-9.55, 0.18, 8.75)); yield dad.turn(at); yield 0.6; flip(dad, 'The Weather'); yield 0.5; yield H.say(dad, 'I\u2019m only checking if it\u2019s still space.', 'innocent'); N.look(head(dad), 3); N.feel('shocked', 1.2, 2); yield H.say(nib, 'It was the BIT! It was the bit with the MOP!', 'angry'); flip(nib, 'Captain Mop'); N.look(at, 5); yield 1.8; Q.feel('suspicious', 1, 2); yield H.say(dad, 'It might be weather NOW, though.', 'intrigued'); flip(dad, 'The Weather'); yield 0.7; flip(nib, 'Captain Mop'); yield 0.55; flip(dad, 'The Weather'); yield 0.45; flip(nib, 'Captain Mop'); yield 0.4; Q.feel('smug', 1, 2); flip(dad, 'The Weather'); yield 0.35; flip(nib, 'Captain Mop')
      if (idle(mum) && mum.level === 0) { const there = H.ask(mum, function* () { yield mum.go(six(-10.9, 0.18, 8.95)); yield mum.turn(at) }()); let t = 0; try { yield dt => (t += dt) > 10 || there(); mum.hold = true; mum.perf!.do('flick'); tv.flip('Moon Harbour'); H.house.sound('burst', at); yield 0.6; yield H.say(mum, 'Shh. The lamp\u2019s about to say something.', 'intrigued'); for (const r of [mum, dad, nib]) { r.perf!.look(at, 12); r.perf!.feel('intrigued', 1, 10) } yield 5; yield H.say(dad, 'Who\u2019s that?', 'curious'); mum.perf!.feel('irritated', 1, 1.5); g.bark(nib, 'SHH!', 1.6); yield H.say(mum, 'SHH.', 'irritated'); yield 3.2; Q.feel('amazement', 1.2, 4); yield H.say(dad, '\u2026It WAS the lamp.', 'amazement') } finally { mum.hold = false; mum.perf!.unlook(); mum.perf!.settle(); mum.day.cancel(); mum.begin() } }
      else { yield 1; Q.do('sigh'); yield H.say(dad, 'He IS good with that mop.', 'relaxed'); yield 2 }
    } finally { nib.hold = false; N.unlook(); N.settle(); nib.day.cancel(); nib.begin() }
  }
  H.jobs.push({ id: 'telly war', size: 2, rest: 520, who: () => [dad, nib], when: () => (H.in && H.T > 120 && P.pos.y < 2 && idle(dad) && idle(nib) && dad.level === 0 && nib.level === 0 ? (nib.seat?.id === 'tv' ? 1.4 : 0.6) : 0), play: led(dad, war) })

  // ---------------------------------------------------------------- the biscuit job
  function* heist(): Script {
    const E = home.elbow, N = nib.perf!, jar = T.at('jar'), p = six(-16.75, 0.18, 5.2), O = () => E.hand; E.mark = () => nib.pos; try {
      yield nib.go(six(-15.9, 0.18, 4.55), { pace: 1.1 }); N.feel('mischievous', 1.2, 6); N.look(jar, 2); yield 0.8; N.look(you, 1.6); yield 0.5; if (H.hears(nib)) yield H.say(nib, 'You didn\u2019t see me.', 'mischievous'); yield nib.go(p, { pace: 0.8 }); yield nib.turn(jar); yield 0.6; E.start('guard', 1e9); N.look(O, 4); N.feel('innocent', 1.2, 4); yield H.say(nib, 'I\u2019m just LOOKING at it.', 'innocent'); yield 0.6; yield H.say(nib, 'Elbow. What\u2019s that over THERE.', 'mischievous', false, 'point'); E.start('think', 3); yield 0.9
      for (let i = 0; i < 3; i++) { nib.a.hop(); nib.pose = r => { r.a.reach.R = { p: V(-0.03, 0.55, 0.18), w: r.grip, pole: V(-1, 0, 0) } }; H.house.sound('boing', nib.pos); yield 0.55 } nib.pose = null; N.feel('disappointed', 1, 2); yield 0.5; E.start('wag', 1.5); yield 1.3; N.look(O, 3); N.do('sigh'); yield H.say(nib, 'It\u2019s too HIGH. It\u2019s not even FAIR.', 'sad'); yield 1.1
      E.start('give'); const b = H.bit('biscuit'); L.g.add(b); let t = 0; yield dt => { t += dt; b.position.copy(E.hand).add(V(0, -0.13, 0)); return t > 1.7 }; b.removeFromParent(); N.feel('amazement', 1.3, 2); nib.give(H.bit('biscuit'), r => { r.a.reach.R = { p: V(-0.06, 0.12, 0.2), w: r.grip, pole: V(-1, -0.4, 0) } }, 'handR', V(0, -0.02, 0.05), 0.6); yield 0.8; yield H.say(nib, 'I didn\u2019t even WANT one.', 'proud'); yield 0.7; N.look(O, 2); yield H.say(nib, '\u2026Thank you.', 'affection'); E.start('pat', 1.8); E.who = head(nib); yield 1.6; E.who = null; nib.a.face.mouthful = 'mm'; yield nib.go(H.house.seats.get('den')!.front, { pace: 2.3 })
    } finally { nib.pose = null; nib.put_down(); E.who = null; E.mark = null; if (E.job === 'guard') E.start('drum', 2) }
  }
  /** the two of you against one arm */
  H.team = () => {
    const E = home.elbow, S = function* (): Script {
      const N = nib.perf!, jar = T.at('jar'); try {
        yield nib.go(six(-16.75, 0.18, 5.2), { pace: 1.8 }); yield nib.turn(P.pos); N.look(you, 6); bark(nib, 'Go ON then. Get in its WAY.', 2.6); let t = 0; yield dt => (t += dt) > 14 || (E.job === 'guard' && flat(P.pos, jar) < 1.55); if (t > 14) { yield H.say(nib, 'You\u2019re a RUBBISH burglar.', 'disappointed'); return }
        yield 0.9; bark(nib, '(whispering) NOW!', 1.4); E.start('pat', 3.4); E.who = you; P.perf.look(() => E.hand, 3); P.perf.feel('uncomfortable', 1, 3); yield 0.8; nib.a.hop(); H.house.sound('boing', nib.pos); yield 0.3; const b = H.bit('biscuit'); nib.give(b, r => { r.a.reach.R = { p: V(-0.06, 0.12, 0.2), w: r.grip, pole: V(-1, -0.4, 0) } }, 'handR', V(0, -0.02, 0.05), 0.6); D.did('biscuit'); E.stolen = Math.min(6, E.stolen + 1); H.house.sound('hooray', nib.pos); N.feel('delighted', 1.4, 4); yield 0.9; E.who = null; E.start('wag', 1.5)
        yield H.say(nib, 'You\u2019re my favourite brother.', 'delighted', false, 'bounce'); P.perf.feel('happy', 1, 2); yield 0.9; yield H.say(nib, 'You\u2019re the only one I\u2019ve got. But it was CLOSE.', 'mischievous'); nib.a.face.mouthful = 'mm'; L.street.bonds.warm('ham', 'nib', 0.05); yield nib.go(H.house.seats.get('den')!.front, { pace: 2.3 })
      } finally { E.who = null; nib.put_down() }
    }; nib.hold = false; void nib.instead(S()); nib.what = 'scene'
  }
  H.jobs.push({ id: 'heist', size: 2, rest: 600, who: () => [nib], when: () => (H.in && H.T > 110 && P.pos.y < 2 && idle(nib) && nib.level === 0 && un(P.pos).x < -12 && flat(P.pos, T.at('jar')) > 2.2 ? 1.7 : 0), play: led(nib, heist) })

  // ---------------------------------------------------------------- the sandwich, and who had it
  function* inquest(): Script {
    const Q = dad.perf!, F = T.at('cold'); H.sandwich = 0; yield dad.stand(); yield dad.go(H.at('cold', 0.05, 0, 1.0).setY(0.18)); yield dad.turn(F); home.fridgeDoor(true); Q.look(F.clone().add(V(0, 1.1, 0)), 3); yield 1.8; Q.feel('shocked', 1.3, 2); yield 0.7; yield H.say(dad, 'Has anybody seen my sandwich?', 'shocked', true); home.fridgeDoor(false); yield 0.5
    const red = P.held && home.eating === 'sandwich', s = [nib, mum].filter(r => idle(r) && r.level === 0).sort((a, b) => flat(a.pos, dad.pos) - flat(b.pos, dad.pos))[0]
    if (s === nib) { yield dad.go(nib.pos.clone().add(V(0, 0, 0)), { near: 1.3 }); yield dad.turn(nib.pos); Q.look(head(nib), 6); nib.perf!.look(head(dad), 6); yield H.say(dad, 'Where were you at quarter past?', 'suspicious'); yield H.say(nib, 'I was being a bus.', 'innocent'); Q.do('think'); yield H.say(dad, 'Can anybody confirm that?', 'suspicious'); yield H.say(nib, 'PASSENGERS.', 'smug') } else if (s === mum) { yield dad.go(mum.pos.clone(), { near: 1.3 }); yield dad.turn(mum.pos); Q.look(head(mum), 5); yield H.say(dad, 'It had \u201CMINE\u201D on it.', 'sad'); yield H.say(mum, 'Well, it was somebody\u2019s, then.', 'relaxed') }
    if (H.in && P.pos.y < 2 && !dad.talking) { yield dad.go(P.pos.clone().setY(0.18), { near: 1.5, until: () => dad.near < 1.6 }); yield dad.turn(P.pos); Q.look(you, 6); Q.feel('suspicious', 1.2, 4); yield 1.6; P.perf.look(head(dad), 3); P.perf.feel('guilty', 1.3, 4); if (red || home.eating === 'sandwich') { yield H.say(dad, '\u2026Is it nice?', 'sad'); yield 1.2; D.did('caught sandwich') } else { yield H.say(dad, 'You\u2019ve got a crumb. Just there.', 'suspicious', false, 'point'); yield 1.1; yield H.say(dad, 'I\u2019m not saying anything. I\u2019m saying \u201Ccrumb\u201D.', 'suspicious') } }
  }
  H.jobs.push({ id: 'inquest', size: 2, rest: 200, who: () => [dad], when: () => (H.sandwich > 0 && H.T - H.sandwich > 9 && idle(dad) ? 9 : 0), play: led(dad, inquest) })
}
