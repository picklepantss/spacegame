/**
 * The rest of the evening: what Verbatim was told and what he did about it, a pudding with other plans, a waiter who's run out of arms, and nineteen laps of washing-up.
 * Every one of these can be watched, and most of them can be interfered with.
 */
import * as THREE from 'three'
import type { Gesture } from '../acting/clips'
import type { Script } from '../acting/director'
import type { Emotion } from '../acting/expressions'
import { VERBATIM } from '../characters/verbatim'
import { choose, dampAngle, rnd, smooth, Spring } from '../core/math'
import type { Guest } from '../life/party'
import type { Dish, Hand, Table } from '../life/service'
import type { Verses } from '../life/song'
import { U as LIT } from '../render/shared'
import type { Thing } from '../render/things'
import { polar, type Sit } from './evening'
import type { Going, Goings } from './goings'

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), PITCH = (Math.PI * 2) / 14
/** the gaps between the booths with something leafy in them */
const LEAVES = [0, 1, 3, 4, 7, 8, 9, 11, 13], pot = (g: Goings, i: number, y = 0.80) => g.U.out(polar((i + 0.5) * PITCH, 8.62, y))
const nearest = <T>(L: T[], at: (t: T) => THREE.Vector3, p: THREE.Vector3) => [...L].sort((a, b) => at(a).distanceToSquared(p) - at(b).distanceToSquared(p))[0]
/** the top of a table, by now */
const top = (g: Goings, T: Table) => g.U.out(T.mid)
const awake = (s: Sit) => s.who.filter(q => !q.asleep)

export function more(g: Goings): Record<string, Going> {
  const full = (w: number, go: () => Script, on?: () => boolean, rest = 16): Going => ({ hours: ['full'], w, go, on, rest }), free = () => !g.E.verbatim.away && !g.orders.now, has = (...ids: string[]) => () => free() && ids.every(i => !!g.sit(i))
  return {
    hand: full(1.4, () => hand(g), has('regular')), eye: full(1.4, () => eye(g), has('parents')), show: full(1.2, () => show(g), has('queue')), wait: full(1.4, () => wait(g), has('teens')), space: full(1.4, () => space(g), has('throck')), drop: full(1.2, () => drop(g), has('queue')),
    pudding: full(3, () => pudding(g), free, 24), arms: full(3, () => arms(g), () => g.E.service.hands.length > 1 && g.P.pos.distanceTo(g.E.hands.lumley.p) < 11, 24), tower: full(2.4, () => tower(g), () => !!g.sit('regular') && !g.times('tower'), 24), stop: full(0.8, () => stop(g), has('regular'), 10),
    hum: { hours: ['late'], w: 3, go: () => hum(g), on: () => !!g.sit('choir'), rest: 40 },
  }
}

// ---------------------------------------------------------------- Verbatim does as he's told
/** she says it, he says it, and then there's no stopping him */
function* told(g: Goings, order: string, then: () => Script, back = true): Script {
  const { E, G } = g, B = E.verbatim, L = E.hands.ledger; try {
    if (B.p.distanceTo(E.post()) > 1.4) yield E.roll(() => E.post()); L.g.look(() => B.head(V()), 4); B.eyes = L.g.face; yield dt => B.face(L.p, dt); G.rig.glance(() => B.head(V()))
    yield g.say(L.g, order, 'neutral', 'point') + 0.1; B.mood = 'thinking'; B.ding(); yield g.robot(`\u201C${order.replace(/,? ?Verbatim[,.!]? ?/, '').replace(/^./, c => c.toUpperCase())}\u201D`) + 0.25; B.mood = 'proud'; B.ding(); yield 0.35; B.eyes = null; yield then()
    if (back) { B.mood = 'plain'; B.eyes = null; B.stare = false; yield E.roll(() => E.post()) }
  } finally { if (B.lifted) B.at(E.post(), 0.6); B.lifted = B.stare = false; B.mood = 'plain'; B.eyes = null; B.claps = 0; B.onClap = null; B.give = B.bow = B.wipe = 0; if (!E.dining) B.tray = 'drinks' }
}
/** up to a table, and looking at it */
function* upTo(g: Goings, T: Table, out = 0): Script { const B = g.E.verbatim, at = () => T.stand().lerp(T.centre(), out); yield g.E.roll(at, 2.2); yield dt => { B.p.lerp(at().setY(B.p.y), 1 - Math.exp(-4 * dt)); return B.face(T.centre(), dt) } }

function* hand(g: Goings): Script {
  const R = g.by('regular'), T = g.sit('regular')!.table!, B = g.E.verbatim, L = g.E.hands.ledger.g
  yield told(g, 'Verbatim. Give the gentleman a hand.', function* (): Script {
    yield upTo(g, T); T.party.still(14); B.eyes = R.face; R.look(() => B.head(V()), 9); g.G.rig.glance(() => R.face); B.tray = null; yield 0.7; B.onClap = () => g.G.sound.act('clap', B.p); B.claps = 3; yield 1.7; R.perf.feel('confused', 1, 3); yield 0.5; yield g.say(R, '\u2026Is that for ME?', 'amazement') + 0.1
    B.claps = 12; g.stare(() => R.face, 5, ['regular']); yield 1.0; g.applaud(2.8, 0.6); R.perf.feel('embarrassed', 1.3, 3); R.perf.do('rubneck', { pri: 4 }); yield 1.8; yield g.say(R, 'Oh, now. It\u2019s only NINETEEN laps.', 'proud') + 0.2; R.e.act.play('nod', { pri: 4 }); yield 0.6; B.claps = 0; B.bow = 1; yield 0.7; B.bow = 0; yield g.say(L, 'Not THAT kind of hand.', 'exhausted', 'facepalm') + 0.1
  })
}
function* eye(g: Goings): Script {
  const S = g.sit('parents')!, T = S.table!, B = g.E.verbatim, baby = g.by('p.baby'), gran = g.by('p.gran'), { G, U, E } = g
  yield told(g, 'Keep an eye on table five, Verbatim.', function* (): Script {
    yield upTo(g, T, 0.10); S.party.still(22); B.tray = null; const near = () => U.out(U.place(8, -0.78, 0)); let t = 0; yield dt => { t += dt; B.to(near(), dt, 0.7, 0.04); B.yaw = dampAngle(B.yaw, Math.atan2(T.centre().x - B.p.x, T.centre().z - B.p.z), 8, dt); return t > 0.8 }
    B.eyes = baby.face; B.stare = true; B.mood = 'alarmed'; B.bow = 0.42; baby.look(() => B.head(V()), 14); baby.perf.feel('curious', 1.2, 4); G.rig.glance(() => baby.face); G.sound.act('creak', B.p); yield 2.0; baby.perf.feel('suspicious', 1.3, 5); gran.look(baby, 1.4); yield 1.0; gran.look(() => B.head(V()), 1.6); yield 1.4; B.bow = 0.62; G.sound.act('creak', B.p); g.stare(() => baby.face, 3, ['parents']); yield 1.8
    B.stare = false; B.mood = 'shut'; B.ding(); yield 0.22; B.mood = 'puzzled'; B.bow = 0; baby.perf.feel('delighted', 1.4, 4); baby.perf.do('clap', { pri: 4 }); G.sound.act('hooray', baby.face); yield g.say(baby, 'MINE!', 'delighted') + 0.2; yield g.say(gran, 'She does that to the CAT.', 'affection') + 0.3
  }, false); const L = E.hands.ledger; try { yield E.roll(() => E.post()); yield dt => B.face(L.p, dt); B.eyes = L.g.face; L.g.look(() => B.head(V()), 4); yield g.robot('I kept an eye on it.') + 0.1; B.mood = 'thinking'; yield g.robot('It kept two on ME.') + 0.2; L.g.perf.feel('exhausted', 1, 2) } finally { B.mood = 'plain'; B.eyes = null }
}
function* show(g: Goings): Script {
  const S = g.sit('queue')!, B = g.E.verbatim, [dad, kid, mum, gran] = ['q.dad', 'q.kid', 'q.mum', 'q.gran'].map(n => g.by(n)), { G, U, E } = g, c = () => V(U.c.x + 3.35, U.y, U.c.z + 4.95)
  yield told(g, 'Verbatim, show these people a table.', function* (): Script {
    yield E.roll(() => c().add(V(-1.75, 0, -0.35)), 2.0); yield dt => B.face(c(), dt); S.party.still(20); for (const q of S.who) { q.look(() => B.head(V()), 7); q.perf.feel('excited', 1, 4) } G.rig.glance(() => B.head(V())); B.bow = 1; yield 0.7; B.bow = 0; yield g.robot('This way.') * 0.7; yield g.say(dad, 'At LAST.', 'relief', 'pump') + 0.1
    const T = nearest(E.sits.filter(s => s.table && s.ring), s => s.table!.centre(), B.p).table!; yield dt => B.face(T.centre(), dt); B.give = 1; G.sound.act('whistle', B.p); for (const q of S.who) q.look(() => top(g, T), 3.4); yield 0.5; yield g.robot('That is a table.') + 1.1; B.give = 0; yield g.robot('There are thirteen others.') + 0.3
    void g.dir.run('hold', (function* (): Script { yield 1.2; for (const q of [dad, mum]) { q.perf.feel('disbelief', 1.2, 3); q.perf.do('exasperated', { pri: 4 }) } yield 0.5; yield g.say(kid, 'It was a GOOD one.', 'affection') + 0.2; yield g.say(gran, 'We should have asked to see a CHAIR.', 'bored') })())
  })
}
function* wait(g: Goings): Script {
  const S = g.sit('teens')!, T = S.table!, B = g.E.verbatim, { G, E } = g, [a, phone, c, , e] = ['n.0', 'n.1', 'n.2', 'n.3', 'n.4'].map(n => g.by(n)), L = E.hands.ledger.g
  yield told(g, 'Verbatim. Wait on table three.', function* (): Script {
    yield upTo(g, T, 0.04); S.party.still(26); B.tray = null; for (const q of S.who) q.look(() => B.head(V()), 3); yield g.robot('Excuse me.') * 0.8; for (const d of T.served) { d.from = d.p.clone(); d.p = d.p.clone().add(V(rnd(-0.1, 0.1), 0, 0).normalize().multiplyScalar(0.34)); d.age = 0; d.slide = 0.3 }
    const from = B.p.clone(), up = () => top(g, T); B.lifted = true; let t = 0; G.sound.boing(B.p); yield dt => { t += dt / 0.62; const q = Math.min(1, t); B.p.lerpVectors(from, up(), q); B.p.y += Math.sin(q * Math.PI) * 0.42; return q >= 1 }; G.sound.act('thud', B.p); G.sound.act('clink', B.p); B.ding()
    void g.dir.run('hold', (function* (): Script { yield () => { B.p.copy(up()); return !B.lifted } })()); g.stare(() => B.p.clone().setY(B.p.y + 0.9), 9, ['teens']); for (const q of S.who) { q.look(() => B.p.clone().setY(B.p.y + 0.8), 9); q.perf.feel('disbelief', 0.9, 3) } G.rig.glance(up); yield 1.5
    yield g.say(a, '\u2026What\u2019s it DOING.', 'bored') + 0.3; yield g.robot('I am waiting.') + 0.5; yield g.say(e, 'What FOR?', 'disbelief') + 0.3; B.mood = 'thinking'; yield g.robot('It wasn\u2019t specified.') + 0.6; phone.perf.feel('amazement', 1.2, 4); yield g.say(phone, 'I\u2019m sending this to EVERYBODY.', 'delighted') + 0.5; yield g.say(c, 'Do you want a chip?', 'innocent', 'offer') + 0.7
    yield g.say(L, 'Verbatim. DOWN.', 'irritated', 'point') + 0.1; yield g.robot('Certainly.') * 0.7; const at = B.p.clone(); B.lifted = false; g.dir.cancel('hold'); B.lifted = true; t = 0; yield dt => { t += dt / 0.5; const q = Math.min(1, t), f = T.stand(); B.p.lerpVectors(at, f, q); B.p.y += Math.sin(q * Math.PI) * 0.3; return q >= 1 }; B.lifted = false; G.sound.act('thud', B.p); B.ding(); for (const q of S.who) q.perf.unlook(); void g.dir.run('hold', (function* (): Script { yield 0.8; yield g.say(a, 'Best night of my LIFE.', 'bored') })())
  })
}
function* space(g: Goings): Script {
  const S = g.sit('throck')!, T = S.table!, B = g.E.verbatim, { G, E } = g, dad = g.by('t.dad'), mum = g.by('t.mum'), k0 = g.by('t.0'), made: Dish[] = []; try {
    yield told(g, 'Give table one some space, Verbatim.', function* (): Script {
      B.tray = 'cloche'; yield upTo(g, T); S.party.still(24); for (const q of S.who) { q.look(() => B.head(V()), 4); q.perf.feel('curious', 1, 4) } G.rig.glance(() => top(g, T)); const y = T.mid.y; for (const d of T.served) { d.from = d.p.clone(); d.p = d.p.clone().add(V(0.36, 0, 0.12)); d.age = 0; d.slide = 0.35 }
      const from = E.top.here(B.head(V())); B.tray = null; B.give = 1; const lid = E.top.put('cloche', T.mid.clone(), { k: 1.5, from, slide: 0.5, yaw: 0 }); made.push(lid); yield 0.8; G.sound.act('clink', top(g, T)); yield 0.4; made.push(E.top.put('horizon', T.mid.clone(), { k: 1.0, age: 1 })); let t = 0; yield dt => { t += dt / 0.7; const q = smooth(0, 1, Math.min(1, t)); lid.p.y = y + q * 0.62; lid.tip = -q * 0.5; return t >= 1 }; E.top.take(lid); B.give = 0; B.tray = 'cloche'; G.sound.act('ooh', top(g, T))
      for (const q of S.who) { q.look(() => top(g, T), 7); q.perf.feel(choose<Emotion>(['amazement', 'shocked', 'delighted']), 1.3, 4) } yield g.robot('Some space.') + 0.4; yield g.say(dad, 'We asked for some SPOONS.', 'confused') + 0.2; yield g.say(k0, 'It\u2019s got STARS in it!', 'amazement', 'point') + 0.3
      // and now they've got one fewer
      const sp = E.top.put('spoon', T.mid.clone().add(V(-0.40, 0.03, 0.10)), { yaw: 1.2, tip: Math.PI / 2 }); made.push(sp); yield 0.5; const a = sp.p.clone(); t = 0; G.sound.act('zip', top(g, T)); yield dt => { t += dt / 1.1; const q = Math.min(1, t * t); sp.p.lerpVectors(a, T.mid, q); sp.p.y = a.y + Math.sin(q * Math.PI) * 0.10; sp.yaw += dt * (3 + q * 14); sp.k = 1 - q * 0.96; return t >= 1 }; E.top.take(sp); G.sound.pop(); mum.perf.feel('shocked', 1.2, 2); yield 0.4
      yield g.say(mum, 'That was our LAST spoon.', 'disbelief', 'exasperated') + 0.15; B.mood = 'proud'; yield g.robot('It still is. It is just further away.') + 0.4
    })
  } finally { const h = made.filter(d => d.what === 'horizon'), rest = made.filter(d => d.what !== 'horizon'); E.top.take(...rest); if (h.length) T.dirty.push(...h) }
}
function* drop(g: Goings): Script {
  const { E, G, U } = g, B = E.verbatim, L = E.hands.ledger, cups: Dish[] = []; try {
    yield told(g, 'Verbatim! Drop EVERYTHING!', function* (): Script {
      const h = B.head(V()).add(V(Math.sin(B.yaw - 1.2) * 0.30, 0.02, Math.cos(B.yaw - 1.2) * 0.30)); B.tray = null; for (let i = 0; i < 4; i++) { const d = E.loose.put('glass', h.clone().add(V(rnd(-0.1, 0.1), 0, rnd(-0.1, 0.1))), { k: 1.15, age: 1 }); cups.push(d); g.fell(d, V(rnd(-0.7, 0.7), rnd(0.2, 0.9), rnd(-0.7, 0.7))) } yield 0.46
      G.sound.act('burst', B.p); G.sound.act('clink', B.p); G.fx.star(B.p.clone().add(V(0.2, 0.1, 0.2)), 0.10); G.fx.dust(B.p, 4, 0.05); for (let i = 0; i < 9; i++) G.fx.add('drop', B.p.clone().add(V(rnd(-0.3, 0.3), 0.05, rnd(-0.3, 0.3))), { v: V(rnd(-1.2, 1.2), rnd(1.2, 2.6), rnd(-1.2, 1.2)), g: 7, life: 0.8, size: 0.035, col: choose(['#5fa9ae', '#e2893c']) })
      E.hushed = 3; g.all((q, s) => { s.party.still(3); q.perf.after(rnd(0, 0.2), () => { q.look(() => B.head(V()), 3); q.perf.feel('shocked', 1.1, 2) }) }); yield 1.0; G.sound.act('ooh', B.p); yield 0.5; g.applaud(1.6, 0.45); yield g.robot('Everything has been dropped.') + 0.3; yield g.say(L.g, 'I meant: come HERE.', 'exhausted', 'facepalm') + 0.2; B.mood = 'puzzled'; yield g.robot('You didn\u2019t SAY that.') + 0.3; yield g.say(L.g, '\u2026No. I didn\u2019t.', 'guilty', 'sigh') + 0.4
      B.mood = 'plain'; yield g.robot('Shall I pick everything UP?') + 0.1; yield g.say(L.g, 'YES!', 'relief') + 0.2; B.mood = 'thinking'; for (const p of [U.at('host'), V(U.c.x + 3.35, U.y + 0.5, U.c.z + 4.95), V(U.c.x, U.y + 7, U.c.z)]) { B.eyes = p; yield 0.75 } B.mood = 'alarmed'; yield g.robot('\u2026EVERYTHING?') + 0.1; yield g.say(L.g, 'The GLASSES, Verbatim.', 'panicked') + 0.1; B.mood = 'plain'; B.eyes = null; yield g.robot('Ah.') + 0.1; B.bow = 1; yield 0.6; g.swept(cups); B.tray = 'drinks'; G.sound.act('clink', B.p); B.bow = 0; yield 0.4
    })
  } finally { g.swept(cups) }
}

// ---------------------------------------------------------------- a pudding with other plans
function* pudding(g: Goings): Script {
  const { E, G, U, P } = g, S = nearest(['throck', 'parents', 'bowling', 'teens', 'books', 'twins', 'sue'].map(i => g.sit(i)).filter((s): s is Sit => !!s?.table), s => s.table!.centre(), P.pos), T = S.table!, own = S.who.find(q => q.kid && !q.asleep) ?? awake(S)[0], pal = awake(S).find(q => q !== own) ?? own; let d: Dish | null = null, held = false, tries = 0, busy = false, t = 0, over: '' | 'back' | 'gone' | 'lid' = ''
  const top0 = T.mid.clone().add(V(-0.22, 0.012, 0.22)), jump = (to: THREE.Vector3, h: number, secs: number): Script => (function* (): Script { const a = d!.p.clone(); let q = 0; d!.jig = 0.04; G.sound.boing(a); yield dt => { q = Math.min(1, q + dt / secs); d!.p.lerpVectors(a, to, q); d!.p.y += Math.sin(q * Math.PI) * h; d!.yaw = dampAngle(d!.yaw, Math.atan2(to.x - a.x, to.z - a.z), 12, dt); return q >= 1 }; d!.jig = 0.30 })()
  const carry = () => { const o = E.top.all.length ? G.place.crowd.things.one('wobbler') : null; if (!o) return; o.scale.setScalar(2.0); P.take(o, 'bowl'); held = true }
  try {
    // it's been looked at once too often
    d = E.top.put('wobbler', top0, { jig: 0.10, yaw: 0 }); S.party.still(30); own.look(() => U.out(top0), 6); G.rig.glance(() => U.out(top0)); yield g.say(own, own.kid && S.id === 'parents' ? 'MINE.' : 'Mine\u2019s LOOKING at me.', 'nervous') + 0.2; if (pal !== own) yield g.say(pal, 'Well, look BACK.', 'bored') + 0.2; G.sound.act('gasp', U.out(top0)); let k = 0; yield dt => { k += dt / 0.9; d!.k = 1 + smooth(0, 1, k) * 1.2; d!.jig = 0.10 + k * 0.18; return k >= 1 }; yield 0.25
    // over the side
    const w0 = U.out(d.p); E.top.take(d); d = E.loose.put('wobbler', w0, { k: 2.2, age: 1, jig: 0.1 }); const c = U.c, ang = (p: THREE.Vector3) => Math.atan2(-(p.z - c.z), p.x - c.x), at = (a: number, r = 7.05) => V(c.x + Math.cos(a) * r, U.y + 0.012, c.z - Math.sin(a) * r); const a = ang(d.p); yield jump(at(a, 8.3).setY(U.floor(at(a, 8.3).setY(U.y + 0.4), 0.3, 0.05) + 0.012), 0.55, 0.5); own.perf.feel('panicked', 1.4, 5); own.perf.do('exasperated', { pri: 5 }); void g.say(own, own.kid ? 'My PUDDING!' : 'My PUDDING\u2019S got OUT!', 'panicked'); G.sound.act('shriek', own.face); yield jump(at(a), 0.4, 0.42)
    // round the room, and mind your ankles
    const way = Math.random() < 0.5 ? 1 : -1, said = new Set<Sit>(), OOPS = ['Something WET just went past.', 'Was that a PUDDING?', 'That was my ANKLE.', 'GO ON, little pudding!', 'It\u2019s going the LONG way round.', 'I\u2019ll have what SHE lost.'].sort(() => Math.random() - 0.5); let talk = 0
    g.offer(0, { verb: 'Catch it', r: 1.35, at: () => d!.p.clone().add(V(0, 0.35, 0)), on: () => !held && !busy && !!d, act: async () => {
      busy = true; try {
        const w = d!; tries++; t = Math.min(t, 14); const f = w.p.clone().sub(P.pos).setY(0), far = f.length(); if (far > 0.01) f.divideScalar(far); P.yaw = Math.atan2(f.x, f.z); P.perf.feel('concentrating', 1.2, 1); P.a.hop(); const p0 = P.pos.clone(), p1 = w.p.clone().addScaledVector(f, -0.42).setY(p0.y); await G.during(0.24, k2 => { P.pos.lerpVectors(p0, p1, k2) }); P.a.squash.v -= 3; G.sound.act('thud', P.pos)
        if (tries < 3) { G.sound.boing(w.p); w.jig = 0.05; const from = w.p.clone(), a2 = ang(P.pos) + way * 0.36, to = tries === 1 ? at(a2) : at(ang(P.pos) - way * 0.30); await G.during(0.55, k2 => { w.p.lerpVectors(from, to, k2); w.p.y += Math.sin(k2 * Math.PI) * 1.75 }); w.jig = 0.3; P.perf.feel('shocked', 1.2, 1.6); P.perf.do('doubletake', { pri: 5 }); P.perf.look(() => w.p, 1.6); void g.say(own, choose(['The OTHER left!', 'It went OVER you!', 'NEARLY!']), 'excited') }
        else { E.loose.take(w); d = null; carry(); G.sound.squelch(P.pos); P.perf.feel('delighted', 1.3, 3); own.perf.feel('relief', 1.3, 4) }
      } finally { busy = false }
    } })
    while (!held && t < 26) {
      const near = P.pos.distanceTo(d!.p), away = near < 1.5 ? 1.5 : 1; let q = 0; yield dt => { t += dt; q += dt; return !busy && q > (near < 2.2 ? 0.05 : 0.22) }; if (held || !d) break; const to = at(ang(d.p) + (way * rnd(0.5, 0.8) * away) / 7); yield jump(to, 0.32, 0.38); t += 0.4
      const s = nearest(E.sits.filter(q2 => q2.ring && q2 !== S && !said.has(q2) && awake(q2).length > 0), q2 => q2.at, d!.p); if (s && s.at.distanceTo(d!.p) < 3.4) { said.add(s); for (const q2 of awake(s)) { q2.look(() => d?.p ?? null, 2); q2.perf.feel(choose<Emotion>(['amazement', 'delighted', 'curious']), 1, 2) } if (t > talk) { talk = t + 3.2; const l = OOPS.pop(); if (l) void g.say(choose(awake(s)), l, 'amazement') } }
    }
    g.offer(0, null)
    if (held) {
      // now what?
      void g.say(own, 'You GOT it!', 'delighted', 'pump'); own.look(() => P.a.bonePos('head'), 20); const gone = () => nearest(LEAVES, i => pot(g, i), P.pos); let call = 3.5
      g.offer(0, { verb: 'Give it back', r: 1.9, at: () => top(g, T).add(V(0, 0.35, 0)), act: async () => { P.yaw = Math.atan2(T.centre().x - P.pos.x, T.centre().z - P.pos.z); P.drop(); held = false; T.served.push(E.top.put('wobbler', top0, { k: 1.6, jig: 0.08, from: E.top.here(P.a.bonePos('chest').add(V(0, 0, 0))), slide: 0.4, yaw: 0 })); over = 'back'; G.sound.act('tap', top(g, T)); await G.wait(0.3) } })
      g.offer(1, { verb: 'Let it go', r: 1.35, at: () => pot(g, gone(), 1.05), act: async () => { const to = pot(g, gone(), 0.70); P.yaw = Math.atan2(to.x - P.pos.x, to.z - P.pos.z); const o = P.a.bonePos('chest').add(V(Math.sin(P.yaw) * 0.25, 0, Math.cos(P.yaw) * 0.25)); P.drop(); held = false; d = E.loose.put('wobbler', o, { k: 2, age: 1, jig: 0.05 }); G.sound.boing(o); await G.during(0.6, k2 => { d!.p.lerpVectors(o, to, k2); d!.p.y += Math.sin(k2 * Math.PI) * 0.55; d!.k = 2 - k2 * 0.6 }); E.loose.take(d); d = null; G.sound.act('rustle', to); G.fx.dust(to, 2, 0.04); over = 'gone' } })
      t = 0; yield dt => { t += dt; if ((call -= dt) < 0 && !over) { call = rnd(6, 9); g.say(own, choose(['Is it all RIGHT?', 'Over HERE!', 'Tell it I\u2019m SORRY!', 'Bring it BACK!']), 'concern', 'bigwave') } return !!over || t > 45 }; g.offer(0, null); g.offer(1, null)
      if (!over) { P.drop(); held = false; over = 'back'; T.served.push(E.top.put('wobbler', top0, { k: 1.6, jig: 0.08, yaw: 0 })) }
    } else over = 'lid'
    const end = over as string; if (end === 'back') { G.diary.did('pudding back'); own.look(() => U.out(top0), 6); own.perf.feel('affection', 1.3, 5); yield 0.7; yield g.say(own, 'I can\u2019t EAT it now.', 'affection') + 0.2; if (pal !== own) yield g.say(pal, 'Why NOT?', 'exhausted') + 0.2; yield g.say(own, 'It\u2019s been PLACES.', 'proud') + 0.3 }
    else if (end === 'gone') {
      G.diary.did('pudding gone'); G.diary.put('pudding', 1); P.perf.feel('innocent', 1.3, 6); const B = E.verbatim; yield 0.8; B.tray = 'cloche'; yield E.roll(() => P.pos.clone().add(V(Math.sin(P.yaw + 1.4) * 1.2, 0, Math.cos(P.yaw + 1.4) * 1.2)), 2.1); yield dt => B.face(P.pos, dt); B.eyes = P.a.bonePos('head'); yield g.robot('I was told to look for a pudding.') + 0.5; P.perf.do('lookaway', { pri: 4 }); G.sound.act('rustle', P.pos); B.mood = 'thinking'; yield 1.3; B.mood = 'proud'; yield g.robot('I have looked.') + 0.3; P.perf.feel('relief', 1.2, 3); B.mood = 'plain'; B.eyes = null; yield E.roll(() => E.post()); B.tray = 'drinks'
    } else if (d) {
      const B = E.verbatim, w = d; w.jig = 0.12; B.tray = 'cloche'; yield E.roll(() => w.p.clone().add(V(0.5, 0, 0)), 2.6); yield dt => B.face(w.p, dt); B.bow = 1; yield 0.4; B.tray = null; const l = E.loose.put('cloche', w.p.clone().add(V(0, 0.55, 0)), { k: 1.15, age: 1 }); let q = 0; yield dt => { q += dt / 0.22; l.p.y = w.p.y + 0.55 * (1 - Math.min(1, q * q)); return q >= 1 }; E.loose.take(w); d = l; G.sound.act('clink', l.p); B.bow = 0; B.ding(); yield 0.4; B.mood = 'proud'; yield g.robot('I have put a lid on it.') + 0.3; B.mood = 'plain'
      // it still wants to go somewhere
      let hop = 0; const from = V(); void g.dir.run('hold', (function* (): Script { for (;;) { const f = B.p.clone().sub(l.p).setY(0), far = f.length(); if (far < 0.62) { yield 0.2; continue } from.copy(l.p); const to = l.p.clone().addScaledVector(f.divideScalar(far), Math.min(0.42, far - 0.5)); hop = 0; G.sound.boing(l.p); yield dt => { hop += dt / 0.26; const u = Math.min(1, hop); l.p.lerpVectors(from, to, u); l.p.y = U.y + 0.012 + Math.sin(u * Math.PI) * 0.10; l.tip = Math.sin(u * Math.PI) * 0.22; return u >= 1 }; l.tip = 0; G.sound.act('tap', l.p); yield 0.08 } })())
      yield E.roll(() => E.post(), 1.0); yield dt => B.face(l.p, dt); B.eyes = l.p; yield 0.7; B.mood = 'puzzled'; yield g.robot('It is FOLLOWING me.') + 0.8; B.mood = 'proud'; yield g.robot('\u2026I shall call it Kevin.') + 0.8; E.gasp(l.p, 3)
    }
  } finally { g.offer(0, null); g.offer(1, null); if (held) P.drop(); if (d) { E.loose.take(d); E.top.take(d) } const B = E.verbatim; B.mood = 'plain'; B.eyes = null; B.bow = 0; if (!E.dining) B.tray = 'drinks'; for (const q of S.who) q.perf.unlook() }
}

// ---------------------------------------------------------------- Lumley has run out of arms
const WHO: Record<string, string> = { throck: 'The loud ones', date: 'The two being nice to each other', critic: 'Him with the pencil', teens: 'The ones not looking at each other', bowling: 'The bowling shirts', parents: 'Mostly asleep', regular: 'Him. You\u2019ll know him', books: 'The ones who haven\u2019t read it', twins: 'Her. And her', tiff: 'The two not speaking' }
/** no more jobs after this one */
function* off(h: Hand): Script { h.job = 'off'; yield () => !h.dir.running('job') }
function* arms(g: Goings): Script {
  const { E, G, P } = g, L = E.hands.lumley, S = E.service, face = () => P.a.bonePos('head'); let yes = false, carrying: Thing | null = null; const known = G.diary.times('waited') > 0
  try {
    yield off(L); const load: Thing[] = [choose<Thing>(['soup', 'melt']), choose<Thing>(['lasagne', 'comet']), 'sundae']; L.take(load[0], load[1]); yield L.go(() => P.pos.clone().add(V(Math.sin(P.yaw) * 1.0, 0, Math.cos(P.yaw) * 1.0)), { near: 0.35, v: 1.5 }); if (P.pos.distanceTo(L.p) > 4) return; yield L.turn(() => P.pos); L.g.look(face, 14); P.perf.look(() => L.g.face, 4); G.rig.glance(() => L.g.face)
    yield g.say(L.g, known ? 'It\u2019s YOU. Oh, thank goodness.' : 'You. You\u2019ve got ARMS.', known ? 'relief' : 'exhausted') + 0.2; if (!known) yield g.say(L.g, 'I\u2019ve only got the two.', 'sad') + 0.1
    let t = 0; g.offer(0, { verb: 'Give him a hand', r: 3.4, at: () => L.g.face.clone().add(V(0, 0.42, 0)), act: () => { yes = true } }); yield dt => { t += dt; return yes || t > 9 || P.pos.distanceTo(L.p) > 6 }; g.offer(0, null); if (!yes) { yield g.say(L.g, 'No. Quite right. Run while you can.', 'exhausted', 'sigh'); return }
    P.perf.feel('proud', 1.1, 2); P.perf.do('salute', { pri: 4 }); const tables = E.sits.filter(s => s.table && WHO[s.id] && awake(s).length), done: Sit[] = []
    for (let i = 0; i < load.length; i++) {
      const what = load[i], left = tables.filter(s => !done.includes(s)), s = i === 0 ? nearest(left.filter(q => q.at.distanceTo(P.pos) > 3), q => q.at, P.pos) : [...left].sort((a, b) => Math.abs(a.at.distanceTo(P.pos) - 9) - Math.abs(b.at.distanceTo(P.pos) - 9))[0]; if (!s) break; const T = s.table!; done.push(s); s.party.still(60)
      if (i) { L.take(...load.slice(i, i + 2)); yield L.go(() => P.pos, { near: 1.15, v: 1.9 }); yield L.turn(() => P.pos) } L.take(...load.slice(i + 1, i + 2)); const o = G.place.crowd.things.one(what); P.take(o, 'bowl'); carrying = what; G.sound.act('clink', P.pos); P.perf.feel('concentrating', 1, 2)
      yield g.say(L.g, `${T.num ? 'Table ' + T.num : 'Little table'}. ${WHO[s.id]}.`, 'exhausted', 'point') + 0.15; if (!i) yield g.say(L.g, 'It WAS over there.', 'concern') * 0.6
      let call = 0.4, put = false; t = 0; const up = awake(s), says: [string, Emotion, Gesture?][] = [['Over HERE!', 'excited', 'bigwave'], ['Is that OURS?', 'amazement', 'point'], ['We\u2019ve MOVED!', 'happy', 'bigwave'], ['Round HERE, love!', 'happy', 'beckon'], ['It\u2019s going COLD!', 'concern', 'bigwave']], next = says.sort(() => Math.random() - 0.5); let n = 0; G.rig.glance(() => top(g, T))
      g.offer(0, { verb: 'Here you are', r: 2.0, at: () => top(g, T).add(V(0, 0.45, 0)), act: async () => { P.yaw = Math.atan2(T.centre().x - P.pos.x, T.centre().z - P.pos.z); P.a.hop(); const from = P.a.bonePos('chest'); P.drop(); carrying = null; S.lay(T, what, from); G.sound.act('tap', top(g, T)); S.eat(T); put = true; await G.wait(0.3) } })
      yield dt => { t += dt; if ((call -= dt) < 0) { call = rnd(4, 6); const q = up[n % up.length], w = next[n++ % next.length]; q.look(face, 3); g.say(q, ...w) } return put || t > 60 }; g.offer(0, null); if (!put) { P.drop(); carrying = null; break }
      for (const q of up) { q.look(() => top(g, T), 3); q.perf.feel(choose<Emotion>(['delighted', 'happy', 'amazement']), 1.2, 3) } yield 0.35; const q = choose(up); q.look(face, 3); yield g.say(q, q === E.by.get('p.baby') ? 'MORE.' : choose(['Oh, you\u2019re GOOD.', 'Aren\u2019t you SMALL. Thank you.', 'He didn\u2019t spill ANY.', 'That\u2019s HIM. That\u2019s the good one.']), 'delighted') + 0.1; P.perf.feel('proud', 1.2, 2.4); s.party.still(1)
    }
    if (done.length < 3) return; G.diary.did('waited'); L.take(); yield L.go(() => P.pos, { near: 1.15, v: 1.9 }); yield L.turn(() => P.pos); L.g.look(face, 9); P.perf.look(() => L.g.face, 5); yield g.say(L.g, 'That\u2019s the nicest thing that\u2019s happened since THURSDAY.', 'affection') + 0.4; const M = E.hands.ledger.g; M.look(face, 5); yield g.say(M, 'Does he WORK here?', 'suspicious') + 0.35; L.g.look(M, 1.4); yield 0.4; yield g.say(L.g, '\u2026He does NOW.', 'proud') + 0.2; P.perf.feel('delighted', 1.3, 3); P.perf.do('pump', { pri: 4 }); yield g.say(M, 'Then he\u2019s LATE.', 'neutral') + 0.3
  } finally { g.offer(0, null); if (carrying) P.drop(); L.take(); L.job = ''; for (const s of E.sits) if (WHO[s.id]) s.party.still(rnd(0.5, 3)) }
}

// ---------------------------------------------------------------- nineteen laps of washing-up
function* tower(g: Goings): Script {
  const { E, G } = g, D = E.hands.dibs, L = E.hands.lumley, R = g.by('regular'), T = g.sit('regular')!.table!, M = E.hands.ledger.g, N = 6, H = 0.185, stack: Dish[] = [], sway = new Spring(0, 5.2, 0.16); let amp = 0, t = 0, lean = 0, on = true, base: () => THREE.Vector3 = () => V(); const side = V(1, 0, 0)
  const hold = function* (): Script { yield dt => { t += dt; const b = base(), x = sway.step(Math.sin(t * 1.9) * amp + Math.sin(t * 4.3) * amp * 0.3 + lean, dt); side.set(Math.cos(D.yaw), 0, -Math.sin(D.yaw)); stack.forEach((d, i) => { const q = Math.pow((i + 1) / N, 1.7); d.p.copy(b).addScaledVector(side, x * q); d.p.y += i * H * (1 - Math.abs(x) * q * 0.12); d.tip = 0 }); return !on } }
  try {
    L.job = 'off'; yield off(D); yield D.go(() => T.stand(), { look: () => T.centre(), v: 2.0 }); T.party.still(16); R.look(D.g, 9); G.rig.glance(() => D.g.face); yield g.say(D.g, 'Shall I take THOSE?', 'excited') + 0.15; yield g.say(R, 'One lot at a TIME, son.', 'concern') + 0.15; yield g.say(D.g, 'I can do it in ONE!', 'proud', 'pump') + 0.1
    D.g.top = T.mid.y; yield D.stoop(() => { const old = E.top.all.filter(d => d.what === 'plates' && d.p.distanceTo(T.mid) < 0.9); E.top.take(...old); D.take('plates'); for (let i = 0; i < N; i++) stack.push(E.loose.put('plates', D.palm(), { k: 1, age: 1 })); base = () => D.palm().add(V(0, 0.05, 0)); void g.dir.run('hold', hold()); G.sound.act('clink', D.p) }); amp = 0.10; yield 0.6
    // everybody's seen it now
    g.stare(() => D.g.face.clone().setY(D.g.face.y + 0.8), 7, ['regular']); void g.dir.run('watch', (function* (): Script { yield 1.0; yield g.say(M, 'Dibs. DIBS.', 'panicked') + 0.2; yield g.say(D.g, 'Don\u2019t LOOK at me!', 'panicked') + 0.4; g.stare(() => D.g.face.clone().setY(D.g.face.y + 0.8), 9, []); G.sound.act('ooh', D.p); const s = nearest(E.sits.filter(q => q.ring && awake(q).length), q => q.at, D.p); yield 1.0; if (s) yield g.say(choose(awake(s)), choose(['Nobody SNEEZE.', 'He\u2019s going to do it.', 'I can\u2019t LOOK.', 'GO ON, son!']), 'amazement') + 0.6 })())
    const pass = () => g.k(-104, 4.05), spot = g.k(-104, 3.10, 1.05); amp = 0.17; yield D.go(pass, { look: () => spot, v: 1.05 }); amp = 0.24; yield 0.9; D.g.top = 1.04; amp = 0; yield D.stoop(() => { D.take(); const from = base(); let q = 0; base = () => from.clone().lerp(spot, (q = Math.min(1, q + 0.05))); G.sound.act('thud', spot) }); E.hushed = 14; g.all((_, s) => s.party.still(13)); yield 1.1
    yield g.say(D.g, '\u2026I did it.', 'amazement') + 0.2; D.g.perf.do('bounce', { pri: 4 }); yield g.say(D.g, 'Did everybody SEE? I DID it!', 'delighted', 'pump') * 0.7; g.applaud(2.2, 0.75); yield 2.2
    // and one more thing
    yield off(L); L.take('spoon'); yield L.go(() => g.k(-90, 4.05), { look: () => spot, v: 1.5 }); yield L.stoop(() => { L.take(); const up = spot.clone().add(V(0, N * H + 0.02, 0)); stack.push(E.loose.put('spoon', up, { tip: Math.PI / 2, yaw: 0.6 })); G.sound.act('tap', up) }); yield 0.5; g.stare(() => spot, 4, []); yield 0.7; G.sound.act('creak', spot); lean = 0.10; yield 0.9; lean = -0.22; G.sound.act('creak', spot); yield 1.0; lean = 0.9; yield 0.55
    on = false; const s2 = side.clone(); stack.forEach((d, i) => g.fell(d, s2.clone().multiplyScalar(0.5 + i * 0.42).add(V(rnd(-0.4, 0.4), rnd(0, 0.8), rnd(-0.4, 0.4))), rnd(3, 9))); D.g.perf.do('cower', { pri: 5 }); D.g.perf.feel('panicked', 1.4, 2); yield 0.35; for (let i = 0; i < 8; i++) { G.sound.act(i % 3 ? 'clink' : 'burst', spot); if (i % 3 === 0) { G.fx.star(spot.clone().add(V(rnd(-1, 1), -0.6, rnd(0, 1.2))), 0.12); G.fx.dust(spot.clone().add(V(rnd(-1, 1), -1.0, rnd(0.6, 1.4))), 4, 0.06) } yield rnd(0.05, 0.16) } yield 0.8; G.sound.act('clink', spot); yield 0.9
    G.sound.act('ooh', spot); g.applaud(1.8, 0.8); yield 1.6; L.g.look(D.g, 6); D.g.look(L.g, 6); D.g.perf.feel('frightened', 1.2, 4); yield g.say(M, 'WHO was that?', 'irritated', 'hips') + 0.5; yield g.say(L.g, '\u2026Me.', 'exhausted') + 0.5; D.g.perf.feel('affection', 1.4, 5); yield g.say(D.g, 'It was only a SPOON.', 'concern') + 0.2; yield g.say(L.g, 'It\u2019s always only a spoon.', 'affection') + 0.5
  } finally { on = false; g.dir.cancel('hold'); g.dir.cancel('watch'); E.hushed = Math.min(E.hushed, 0); D.take(); L.take(); D.job = L.job = ''; void G.wait(5).then(() => g.swept(stack)) }
}

/** he's getting off at the next one */
function* stop(g: Goings): Script {
  const { G, U } = g, S = g.sit('regular')!, R = S.who[0], r = R.e.root, y = r.position.y; S.party.still(12); try {
    R.look(() => g.E.hands.ledger.g.face, 2); G.rig.glance(() => R.face); yield g.say(R, 'Ooh. This is ME.', 'realisation') + 0.1; let t = 0; yield dt => { t += dt / 0.7; r.position.y = y + smooth(0, 1, t) * 0.16; R.e.posture.lean = 10; return t >= 1 }; G.sound.act('creak', R.face); yield 0.5; R.look(U.out(polar(4.488, 4)), 1.5); yield 0.9; yield g.say(R, '\u2026No. Gone past it.', 'disappointed') + 0.1; t = 0; yield dt => { t += dt / 0.4; r.position.y = y + (1 - smooth(0, 1, t)) * 0.16; return t >= 1 }; R.e.squash.v += 2; G.sound.act('thud', R.face); yield 0.4; yield g.say(R, 'NEXT time.', 'relaxed') + 0.2
  } finally { r.position.y = y }
}

/** very, very softly */
function* hum(g: Goings): Script {
  const S = g.sit('choir')!, W = S.who, T: Verses = g.song.tune, m = T.map(l => l.map(n => n)); S.party.still(40); try {
    const parts = [{ who: [W[0]], line: m, doh: 330, vol: 0.055, size: 1.1, sure: 0.9, vib: 0.014, sway: 0.5, hum: true }, { who: [W[2] ?? W[0]], line: m.map(l => l.map(n => n - 7)), doh: 220, vol: 0.06, size: 0.75, sure: 0.9, vib: 0.01, sway: 0.5, hum: true }]; for (const q of W) q.perf.feel('relaxed', 1, 30); g.song.begin(parts, 0.62); for (let i = 0; i < 4; i++) yield g.song.line(i, { slow: i === 3 ? 0.4 : 0 }); g.song.end(); yield 0.6; yield g.say(W[0], '\u2026Lovely.', 'affection') + 0.3
  } finally { g.song.end(); S.party.still(1) }
}

// ---------------------------------------------------------------- when it's nearly closing
export const LID = { id: 'verbatim', name: VERBATIM.name, colour: VERBATIM.colour, voice: VERBATIM.voice, wave: VERBATIM.wave }
let wiping = false, resting = false, looked = false
/** before anybody gets here: whatever's still true from last time */
export function evening(g: Goings) {
  const { E, U, G } = g, B = E.verbatim; wiping = resting = looked = false; B.wipe = 0; B.claps = 0; if (!E.hour) return
  if (G.diary.get('pudding', 0)) { const k = Math.min(2.4, 1.2 + G.diary.times('pudding gone') * 0.25); E.top.put('wobbler', polar(7.5 * PITCH, 8.56, 0.72), { k, jig: 0.05, yaw: 7.5 * PITCH - Math.PI / 2 }) }
  // told to wipe a table, some hours ago
  if (E.hour === 'late') { wiping = true; B.tray = 'cloth'; const at = () => U.out(U.place(1, -0.98, 0.05)), to = () => U.out(U.place(1, 0, 0)); B.at(at(), 0); void g.dir.run('wipe', (function* (): Script { yield dt => { B.wipe = 1; B.p.copy(at()).setY(B.p.y); B.face(to(), dt); return !wiping } })()) }
}
export function asides(g: Goings) {
  const { G } = g, P = g.P, U = () => g.U, E = () => g.E, B = () => E().verbatim, say = (s: string, choices?: string[]) => { B().talking = 0.5 + s.length * 0.05; return G.ui.say(LID, s, choices ? { choices } : {}) }
  G.spot({ id: 'satwipe', kind: 'talk', verb: 'Verbatim', r: 1.9, at: () => B().head(V()).add(V(0, 0.34, 0)), on: () => U().in && wiping, act: async () => {
    const b = B(), here = U().out(U().place(1, -1.62, 0.80)); await G.mark(here, Math.atan2(b.p.x - here.x, b.p.z - here.z), 0.45); G.rig.frame(U().out(U().place(1, 1.02, -0.5, 1.42)), U().out(U().place(1, -0.98, 0.12, 0.98)), { fov: 50, secs: 0.8, sway: 0.25 }); await G.wait(0.5); b.eyes = P.a.bonePos('head'); try { await say('I was told to wipe the table.'); await say('That was at half past eight.', ['It\u2019s CLEAN, Verbatim.', 'When do you stop?']).then(k => say(k ? 'When somebody says so.' : 'It has been clean for some time. Nobody has said stop.', ['Stop.']))
    wiping = false; b.wipe = 0; b.mood = 'puzzled'; b.ding(); await G.wait(0.5); await say('Thank you.'); for (let first = true; ; first = false) { b.mood = 'thinking'; const k = await say(first ? 'What shall I do now?' : 'And NOW?', ['Go home.', 'Sit down for a bit.', 'Have a nice evening.']); if (k === 0) { b.mood = 'plain'; await say('I am home.') } else if (k === 1) { b.mood = 'puzzled'; await say('I would need to be a different shape.') } else break }
    b.mood = 'thinking'; await say('\u201CHave a nice evening.\u201D'); b.mood = 'proud'; b.ding(); await say('At once.') } finally { G.ui.endTalk() } b.eyes = null; b.tray = null; void G.wait(1.1).then(() => G.rig.release(1.0)); const win = () => U().out(U().place(2, 1.02, 0.02)); void g.dir.run('wipe', (function* (): Script { yield E().roll(win, 1.1); b.mood = 'plain'; const out = () => U().out(U().place(2, 3, 0.02)); yield dt => b.face(out(), dt); resting = true; yield dt => { b.p.copy(win()).setY(b.p.y); b.face(out(), dt); b.eyes = out().setY(U().y + 2.0); return !resting } })()) } })
  G.spot({ id: 'satstars', kind: 'use', verb: 'Look out with him', r: 1.8, at: () => B().head(V()).add(V(0, 0.34, 0)), on: () => U().in && resting, act: async () => {
    const b = B(), at = () => U().out(U().place(2, 0.98, -0.62)), out = () => U().out(U().place(2, 3, -0.4)); await G.mark(at(), Math.atan2(out().x - at().x, out().z - at().z), 0.5); P.held = true; const eye = () => U().out(U().place(2, -1.9, -0.25, 1.75)), aim = () => U().out(U().place(2, 6, -0.3, 1.0)); G.rig.frame(eye(), aim(), { fov: 52, secs: 1.6, sway: 0.3 }); P.perf.feel('relaxed', 1, 20); try {
      if (looked) { await G.wait(4.5); await say('Still nice.'); G.ui.endTalk(); await G.wait(2.5); return } looked = true
      await G.wait(2.4); b.mood = 'plain'; await say('This is the evening?'); const k = await say('All of it?', ['There\u2019s more behind it.', 'You\u2019ve got the best seat.']); if (k === 0) { b.mood = 'thinking'; await say('Then I shall need longer.') } else { b.mood = 'proud'; await say('I am STANDING.'); await G.wait(0.3) } G.ui.endTalk(); G.diary.did('nice evening'); await G.wait(3.2); G.sound.act('whistle', b.p); await G.ui.say(LID, 'It IS nice.', {}); G.ui.endTalk()
    } finally { P.held = false; G.rig.release(1.2) } } })
  // it does say
  G.spot({ id: 'satpull', kind: 'use', verb: 'Do NOT pull', r: 1.1, at: () => G.place.town.at('satchain').add(V(0, 1.0, 0)), on: () => !U().in && !!U().data && G.power > 0.5, act: () => pull(g) })
}
/** the whole street, for about as long as it takes to say sorry */
async function pull(g: Goings) {
  const { G, P } = g, c = G.place.town.at('satchain'), n = G.diary.did('pulled it'); await G.mark(c.clone().add(V(-0.42, 0, 0.1)).setY(P.pos.y), Math.PI / 2, 0.35); P.perf.feel('mischievous', 1.3, 1.5); P.perf.do('lookaway', { pri: 4 }); await G.wait(0.9); P.a.hop(); G.sound.act('creak', c); await G.wait(0.35); G.sound.act('thud', c); G.power = 0; LIT.uPower.value = 0; await G.wait(0.7); P.perf.feel('shocked', 1.3, 2); G.sound.act('ooh', c); G.sound.act('uhoh', c)
  for (const [i, w] of ['Oi!', 'OI!', 'I was READING that!'].entries()) { G.ui.shout(['A window', 'Another window', 'A bath'][i], w, ['#d8493f', '#35c0b0', '#ff8a1f'][i], 1.1) } await G.wait(1.5); G.sound.clunk(c); LIT.uPower.value = 1; G.power = 1; P.perf.feel('guilty', 1.3, 3); P.perf.do('rubneck', { pri: 4 }); await G.wait(1.9); G.ui.shout('Ms. Ledger, from upstairs', n > 1 ? 'It STILL says.' : 'It SAYS.', '#1f5a5c', 2.2); await G.wait(1.2)
}
