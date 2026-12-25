/** Presto's round. Somebody ordered fourteen pizzas, and there is only one of him. */
import * as THREE from 'three'
import type { Script } from '../acting/director'
import { choose, clamp, damp, rnd, wrap } from '../core/math'
import { Path } from '../characters/npc'
import type { Incident } from '../life/incidents'
import { Pie, TALL } from '../world/stack'
import { bag, flat, forward, type Street } from './street'
import { Streets } from '../world/streets'

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z)
/** the middle of each trip; the ends are the shop's door and theirs */
const VIA: Record<number, number[][]> = {
  2: [[1.9, -7.4], [1.0, -11.5], [0.6, -15.5], [-0.4, -19.2]], 3: [[1.9, -7.4], [1.4, -12], [2.4, -18], [4.6, -24], [6.4, -30.2]], 4: [[1.9, -7.4], [1.4, -12], [2.4, -18], [5, -24.4], [9.2, -30.6], [11.6, -34.6]], 5: [[1.9, -7.4], [1.6, -12.5], [3.8, -19.5], [8.4, -27], [14, -30.4], [19, -30.2]],
  7: [[1.2, -1.6], [0.9, 3], [1.4, 7.2], [3.9, 10.4], [5.0, 14], [5.6, 17.4]], 8: [[1.2, -1.6], [0.9, 3], [1.5, 7], [4.0, 9.4]],
}
/** everybody who'd ever order fourteen pizzas */ const DOORS = [2, 3, 4, 5, 7, 8, 10, 11, 12, 13, 14]
type Kind = 'save' | 'drop' | 'smooth' | 'double'

export function pizza(S: Street): Incident[] {
  const { g, L, presto: P } = S, T = L.town, B = S.bonds, you = () => S.you.pos, route = new Map<number, Path>()
  const streets = new Streets(T.data.road, T.data.lane), round_ = (d: number) => streets.between(V(2.4, 0, -4.4), T.at('door' + d).addScaledVector(T.facing('door' + d), 3)).slice(1, -1).map(q => [q.x, q.z])
  const lane = (d: number) => { let p = route.get(d); if (!p) { const via = VIA[d] ?? round_(d); const s = T.at('shopdoor'), f = T.facing('shopdoor'), e = T.at('door' + d), ef = T.facing('door' + d), at = (q: THREE.Vector3, v: THREE.Vector3, k: number) => [q.x + v.x * k, q.z + v.z * k]; p = new Path([at(s, f, -1.5), at(s, f, 0), at(s, f, 1.5), [8.6, -2.5], [5.4, -3.2], [3.0, -4.0], ...(via[0][1] > -5 ? [[2.0, -3.0]] : []), ...via, at(e, ef, 3.2), at(e, ef, 1.55)], false, 0.3); const P0 = p.pts.slice(0, 9).map(q => q.clone()); p.clear(T.col, 0.55); P0.forEach((q, i) => p!.pts[i].copy(q)); route.set(d, p) } return p }
  /** whose dinner would go past you most conveniently? */
  const pick = () => { let best = 1e9, k = 8; for (const d of DOORS) { const p = lane(d); let m = 1e9; for (let s = 6; s < p.len - 3; s += 1) m = Math.min(m, flat(p.at(s), you())); const c = Math.abs(m - 1.8) + rnd(5) + (d === lastDoor ? 4 : 0) + p.len * 0.05 + (L.robots.expecting(d) ? 50 : 0); if (c < best) { best = c; k = d } } return k }
  for (const d of DOORS) lane(d) // worked out while everybody's still looking at the loading screen
  let lastDoor = 0, spill: Pie | null = null
  const F = P.perf ?? null, face = () => P.perf!, scr = () => P.screen; void F
  const sideOf = (yaw: number, s: number) => V(Math.cos(yaw) * s, 0, -Math.sin(yaw) * s)

  const boast = bag(['Fourteen! One trip! EASY!', 'Hot hot hot hot hot!', 'Excuse me! Tower! Excuse me!', 'Presto coming through! Presto coming through!'])
  const nino = bag(['TWO trips, Presto! I beg you! TWO!', 'Table nine! And ten! And the other ones!', 'Do NOT think about your hands!', 'Slowly! SLOWLY! \u2026He\u2019s gone.'])
  const relief = bag(['\u2026Meant to do that.', 'Nobody saw. Did anybody see?', 'All part of the service!', 'Hands. I have HANDS. I always forget.', 'Ha! \u2026Ha. \u2026Hoo.'])
  const lost = bag(['Five-second rule.', 'That one\u2019s mine now. I\u2019ll say it\u2019s mine.', '\u2026It landed on its feet.', 'You saw nothing. You saw a perfect delivery.'])
  const inn = bag([['Evening! Where do you want th\u2014', '*crash*', 'I\u2019m fine! They\u2019re fine!', 'MOST of them are fine!'], ['Watch the lamp.', '*tinkle*', 'That was the lamp!'], ['Just here? Just\u2014', '*thump thump thump*', '\u2026They\u2019re on the floor. As requested!'], ['Who ordered the\u2014 ALL of you?', '*cheering*']])
  const paid = bag(['Exact change. AGAIN.', 'They tipped me a button!', 'Five stars! \u2026Out of twelve.', 'They were asleep. I left a note. And fourteen pizzas.', 'Wrong house!'])

  /** the whole trip */
  function* round(kind: Kind, door: number): Script {
    const p = lane(door), st = P.stack, f0 = T.facing('shopdoor'), shop = T.at('shopdoor'), n = 11 + Math.floor(rnd(5)), D = T.autos.get('front' + door)!; lastDoor = door; let gone = 0; L.robots.doorstep(door, true)
    try {
      P.talking = false; P.away = false; P.hug = 1; P.balance = 0; P.duck = 0; P.rise = 0; P.steer = null; P.tip.x = P.tip.z = 0; st.fill(n); st.loose = 1; face().settle(); P.solid.off = false
      // --- out of the shop, if you're anywhere near it; otherwise he's already on his way
      let s0 = 0; const near = (s: number) => flat(p.at(s), you()); if (near(1) > 17) { for (let s = 0; s < p.len - 6; s += 0.5) { s0 = s; if (near(s + 0.5) < 19) break } }
      const a = p.at(s0), b = p.at(s0 + 0.5); a.y = T.col.ground(a.x, a.z); P.place(a, Math.atan2(b.x - a.x, b.z - a.z)); P.go(p, 0); P.s = s0
      if (s0 < 0.1) {
        L.shopHold = 6; P.duck = 1; P.rise = -0.02; yield 0.5; if (L.cast.nino.near < 16) S.line(L.cast.nino, nino(), 'panicked', 1); P.want = 1.0; let hit = false; yield () => { L.shopHold = 1.5; if (!hit && P.s > 1.35) { hit = true; st.push(forward(P.yaw, -1.5)); st.bump(1.2); S.sound('box', st.top()); face().feel('shocked', 0.7, 0.6) } return P.s > 2.6 } // the lintel, every time
        P.duck = 0; P.hug = 1; st.bump(0.8); face().feel('proud', 1); yield 0.45; S.line(P, boast(), 'excited', 1); void f0; void shop
      } else { face().feel('happy', 1) }
      P.want = 3.5; let hum = 1.5
      // --- along the road, until there's an audience
      yield dt => { hum -= dt; if (hum < 0 && P.near < 10) { hum = 2.6; g.fx.notes(P.a, 1) } const ahead = P.at2(1.5); return (flat(P.pos, you()) < 6.2 && flat(ahead, you()) < 7.5 && P.s > 5) || P.s > p.len - 6 || P.near > 34 }
      if (P.near > 34 && P.s < p.len - 8) return
      if (kind !== 'smooth') yield wobble(kind, p); else { S.tell({ what: 'tower', at: () => st.top(), tone: 'odd', size: 0.6, reach: 14, secs: 3, by: [P] }); st.push(forward(P.yaw + 1.4, 0.6)) }
      // --- and on, with dignity
      P.want = kind === 'smooth' ? 3.5 : 2.4; yield () => P.arrived || P.near > 40; if (P.near > 40) return
      yield deliver(door, D); gone = 1
      // --- home, empty-handed, which is the best bit
      P.go(back(p), 3.4); face().feel('happy', 1); let q = 0; yield dt => { q -= dt; if (q < 0) { q = 1.7; if (P.near < 11) { g.fx.notes(P.a, 2); S.sound('whistle', P.pos) } } if (P.s > P.route!.len - 3.5) L.shopHold = 1; return P.arrived || P.near > 38 }
    } finally { L.robots.doorstep(door, false); P.away = true; P.route = null; P.solid.off = true; P.stack.fill(0); P.grab = {}; P.hug = P.balance = 0; P.duck = 0; P.steer = null; P.want = 0; P.waiting = false; S.onCatch = null; if (spill && spill !== S.mine) { S.bin(spill) } spill = null; face().free = true; face().stop(); void gone }
  }
  const back = (p: Path) => { const q = new Path([[0, 0], [1, 1]]); q.pts = [...p.pts].reverse().map(v => v.clone()); (q as unknown as { step: number }).step = (p as unknown as { step: number }).step; q.len = p.len; return q }

  /** this is it. This is the one */
  function* wobble(kind: Kind, p: Path): Script {
    const st = P.stack, f = face(), s: 1 | -1 = towards() , lat = sideOf(P.yaw, s) // + his left
    // --- something small goes wrong at the bottom, and works its way up
    S.sound('uhoh', P.pos); f.feel('realisation', 0.9); scr().show('!', 0.45); st.push(lat, 1.6); st.loose = 1.5; S.sound('creak', st.top()); P.want = 1.9; S.tell({ what: 'tower', at: () => (st.n ? st.top() : P.head()), tone: 'alarm', size: 0.62, reach: 15, secs: 4.5, by: [P], says: { plunk: ['The TOWER!', 'Oh no. Oh yes.'], iris: ['\u2026And there it goes.'], vander: ['Gerald, SIT.'], dreel: ['Mm. Pizza.'], early: ['LEFT! Go LEFT! Your OTHER left!'] } }); yield 0.42
    f.feel('panicked', 1.2); P.hug = 0; P.balance = 1; st.push(lat, 1.4); f.do('flail', { size: 0.8, pri: 6 }); g.fx.sweat(P.a, s, 1.2); S.sound('creak', st.top()); let tick = 0, t = 0; yield dt => { t += dt; tick -= dt; if (tick < 0) { tick = 0.34; S.sound('creak', st.top()); if (Math.random() < 0.5) st.bump(0.7) } return t > 0.75 }
    st.push(lat, -3.2); yield 0.5; st.push(lat, 2.6); g.fx.sweat(P.a, -s, 1.2); yield 0.45 // overcorrects. Overcorrects the overcorrection
    // --- the top one has had enough
    let sl = 0; yield dt => { const d = dt * 0.42; sl += d; st.slide(st.n - 1, sideOf(P.yaw, s * d)); P.a.headPitch = -0.5; return sl > 0.21 || st.n < 2 }
    const box = st.take(st.n - 1), pie = S.pie(box.kind); f.stop(); P.want = 0.5; S.sound('fwip', box.p); spill = pie
    if (kind === 'drop') { yield dropped(pie, box, s); return }
    // --- the lunge. One arm, all of him, a box
    const hand = () => P.pos.clone().add(sideOf(P.yaw, s * 0.66)).add(V(0, 0.80, 0)).add(forward(P.yaw, 0.1)); pie.put(box.p, box.yaw); let got = false; pie.toss(hand, 0.62, 0.28, () => { got = true }); f.feel('panicked', 1.3); P.grab[s > 0 ? 'L' : 'R'] = () => pie.p.clone().add(V(0, 0.01, 0)).add(sideOf(P.yaw, -s * 0.12)); P.tip.z = -s * 0.34; P.balance = 0.4; yield () => got
    pie.state = 'held'; let hold = true; const stick = (dt: number) => { if (!hold) return; const h = hand(); pie.p.lerp(h, 1 - Math.exp(-26 * dt)); pie.yaw = damp(pie.yaw, P.yaw, 8, dt); pie.o.position.copy(pie.p); pie.o.rotation.set(0, pie.yaw, 0) }
    S.sound('clap', pie.p); P.a.squash.v -= 2.5; st.push(lat, -2.2); st.bump(1); g.fx.star(pie.p.clone().add(V(0, 0.15, 0)), 0.16); P.want = 0; f.feel('amazement', 1.1); let h = 0; yield dt => { stick(dt); h += dt; return h > 1.15 } // nobody move
    f.b.face.blinkNow(0.3); f.look(S.yourHead, 1.6); h = 0; yield dt => { stick(dt); h += dt; return h > 0.75 }
    if (kind === 'double') { // and another
      const b2 = st.take(st.n - 1), p2 = S.pie(b2.kind), hand2 = () => P.pos.clone().add(sideOf(P.yaw, -s * 0.66)).add(V(0, 0.92, 0)); let g2 = false; p2.put(b2.p, b2.yaw); P.grab[s > 0 ? 'R' : 'L'] = () => p2.p.clone().add(sideOf(P.yaw, s * 0.12)); p2.toss(hand2, 0.5, 0.2, () => { g2 = true }); f.feel('panicked', 1.2); S.sound('fwip', b2.p); yield dt => { stick(dt); return g2 }; S.sound('clap', p2.p); P.tip.z = 0; f.feel('disbelief', 1); h = 0; yield dt => { stick(dt); p2.p.copy(hand2()); p2.o.position.copy(p2.p); h += dt; return h > 1.1 }
      let up2 = false; p2.toss(() => st.top(), 0.6, 0.8, () => { up2 = true }); P.grab[s > 0 ? 'R' : 'L'] = undefined; S.sound('fwip', p2.p); yield dt => { stick(dt); return up2 }; st.add(p2.kind_, p2.p); st.bump(-0.6); S.bin(p2); S.sound('box', st.top()); yield 0.25
    }
    // --- up, and over, and on
    hold = false; let up = false; P.tip.z = s * 0.10; pie.toss(() => st.top(), 0.66, 1.0, () => { up = true }); S.sound('fwip', pie.p); P.grab = {}; yield () => up; st.add(pie.kind_, pie.p); st.bump(-0.8); S.bin(pie); spill = null; S.sound('box', st.top()); P.tip.z = 0; P.hug = 1; P.balance = 0; st.loose = 1; f.feel('relief', 1.2); f.do('sigh', { size: 0.8 }); let c = 0; yield dt => { c += dt; st.tidy(dt, 2.2); return c > 0.9 }
    if (P.near < 11) S.line(P, B.times('caught pizza') && Math.random() < 0.4 ? 'Didn\u2019t need you THAT time!' : relief(), 'forced', 1); scr().show('tick', 0.5); S.tell({ what: 'save', at: () => P.head(), tone: 'funny', size: 0.6, reach: 9, by: [P], says: { plunk: ['Bravo!', 'He\u2019s an ARTIST.'], iris: ['He does this every night.'] } }); void p; yield 0.6
  }
  /** which side of him you're on, so nothing important happens behind the tower */
  const towards = (): 1 | -1 => { const c = g.rig.cam.position, k = (c.x - P.pos.x) * Math.cos(P.yaw) - (c.z - P.pos.z) * Math.sin(P.yaw); return k >= 0 ? 1 : -1 }

  /** he didn't get to that one */
  function* dropped(pie: Pie, box: { p: THREE.Vector3; v: THREE.Vector3; yaw: number; up: THREE.Vector3 }, s: 1 | -1): Script {
    const st = P.stack, f = face(); let caught = false; S.onCatch = () => { caught = true }
    // it goes where you're going to be, more or less, and takes its time about it
    const v = S.you.vel, to = you().clone().addScaledVector(v, 0.9), d = to.sub(box.p).setY(0).clampLength(0, 5.2); pie.drop(box.p, d.multiplyScalar(0.62).add(V(0, 1.7, 0)), box.yaw, box.up); f.feel('panicked', 1.3); P.grab[s > 0 ? 'L' : 'R'] = () => pie.p.clone(); P.tip.z = -s * 0.2; S.line(P, choose(['NO no no no\u2014', 'Not table NINE\u2014', 'CATCH IT!']), 'panicked', 1.1); S.tell({ what: 'loose pizza', at: () => pie.p, tone: 'alarm', size: 0.7, reach: 13, secs: 2.5, by: [P] })
    let t = 0; yield dt => { t += dt; if (t > 0.5) P.grab = {}; return caught || pie.state === 'down' || t > 5 }; P.grab = {}; P.tip.z = 0; P.want = 0; S.onCatch = null; st.push(sideOf(P.yaw, s), -1); P.balance = 0.6
    if (caught) { yield thanks(pie); return }
    // --- a moment for the pizza
    f.feel('shocked', 1); P.steer = Math.atan2(pie.p.x - P.pos.x, pie.p.z - P.pos.z); yield 0.9; f.glance(() => P.pos.clone().add(sideOf(P.yaw, 4)).setY(1.2), 0.4); yield 0.45; f.glance(() => P.pos.clone().add(sideOf(P.yaw, -4)).setY(1.2), 0.4); yield 0.5; f.look(S.yourHead, 1.2); f.feel('guilty', 1); yield 0.9 // any witnesses? Ah
    const R = P.route; P.route = null; P.balance = 0; const near = pie.p.clone().add(P.pos.clone().sub(pie.p).setY(0).normalize().multiplyScalar(0.72)); yield drift(near, 1.8); P.steer = Math.atan2(pie.p.x - P.pos.x, pie.p.z - P.pos.z); P.hug = 0.4; P.rise = -0.14; P.tip.x = 0.24; P.grab[s > 0 ? 'L' : 'R'] = () => pie.p.clone().add(V(0, 0.06, 0)); yield 0.55; S.sound('box', pie.p)
    P.rise = 0; P.tip.x = 0; pie.state = 'held'; const from = pie.p.clone(), hold = () => P.pos.clone().add(forward(P.yaw, 0.62)).add(V(0, 0.82, 0)); let k = 0; P.grab = { [s > 0 ? 'L' : 'R']: () => pie.p.clone().add(V(0, 0, 0)) }; yield dt => { k = Math.min(1, k + dt / 0.5); pie.p.lerpVectors(from, hold(), k); pie.o.position.copy(pie.p); return k >= 1 }
    f.look(() => pie.p, 1); for (let i = 0; i < 3; i++) { P.tip.z = i % 2 ? 0.07 : -0.07; g.fx.dust(pie.p.clone(), 2, 0.04); S.sound('tick', pie.p); yield 0.17 } P.tip.z = 0; f.look(S.yourHead, 2.4); if (P.near < 12) yield S.say(P, lost(), 'innocent', 1.2); f.b.face.winkNow(1); yield 0.5
    let up = false; P.grab = {}; pie.toss(() => st.top(), 0.6, 0.9, () => { up = true }); S.sound('fwip', pie.p); yield () => up; st.add(pie.kind_, pie.p); S.bin(pie); spill = null; st.bump(-0.8); S.sound('box', st.top()); P.hug = 1; P.steer = null; yield rejoin(R)
  }
  /** you've got it. You've actually got it */
  function* thanks(pie: Pie): Script {
    const st = P.stack, f = face(), R = P.route; P.hug = 1; scr().show('!', 0.6); f.feel('shocked', 1); yield 0.5; P.route = null; P.balance = 0; P.steer = 0; const turn = () => { P.steer = Math.atan2(you().x - P.pos.x, you().z - P.pos.z); return true }; turn(); yield 0.35; const times = B.note('caught pizza'); B.warm('ham', 'presto', 0.1)
    scr().show('heart', 1.4); f.feel('delighted', 1.3); P.a.hop(); S.sound('hooray', P.pos); S.tell({ what: 'catch', at: S.yourHead, tone: 'sweet', size: 0.7, reach: 14, heard: true, by: [P], says: { plunk: ['He CAUGHT it!', 'Hands like GLUE, Ham!'], iris: ['Not bad.', 'Huh. Coordination.'], pip: ['Legal catch!'], early: ['I would\u2019ve dropped it. I know me.'] } })
    S.line(P, times === 1 ? choose(['You CAUGHT it! Nobody ever CATCHES it!', 'HANDS! You have such HANDS!']) : choose(['YOU again! The catching one!', 'My hero! My repeat hero!', `That\u2019s ${times} you\u2019ve caught! I\u2019ve dropped more. Don\u2019t tell Nino.`]), 'delighted', 1.2)
    P.waiting = true; let t = 0, asked = 0; f.look(S.yourHead, 60); try {
      yield dt => { t += dt; turn(); const d = flat(P.pos, you()); if (t > 4 && !asked) { asked = 1; if (P.near < 9) S.line(P, 'Just\u2026 pop it on top. Or hand it over. Or stand there. All good!', 'forced', 1); f.do('offer') } if (d > 2.3 && d < 12 && t > 1.5) { const k = V().subVectors(you(), P.pos).setY(0).normalize().multiplyScalar(Math.min(1.7, d - 1.8) * dt); P.pos.add(k); S.L.town.col.resolve(P.pos, 0.4, 1.2, 0.3) } return S.mine !== pie || t > (d > 12 ? 5 : 20) }
      if (S.mine === pie) { // his now
        P.waiting = false; f.unlook(); f.feel('disappointed', 1); scr().show('sad', 1.4); yield 1.1; S.line(P, choose(['\u2026Keep it. I\u2019ll say it was a bird.', '\u2026That\u2019s fine. That\u2019s one for the house. Your house.']), 'disappointed', 1); B.note('kept pizza'); yield 1.6; spill = null
      } else if (S.pies.includes(pie)) { yield () => !S.pies.includes(pie); f.feel('delighted', 1.2); spill = null; yield S.say(P, choose(['You\u2019re hired! You\u2019re NOT hired. But you ARE!', 'If you ever need fourteen of anything\u2026', 'I\u2019m going to tell EVERYBODY. After table nine.']), 'delighted', 1); scr().show('heart', 0.8); yield 0.4 }
    } finally { P.waiting = false } f.unlook(); P.steer = null; yield rejoin(R); void st
  }
  /** hover over to somewhere */
  const drift = (to: THREE.Vector3, v: number) => { let T = 0, w = 0; return (dt: number) => { T += dt; const D = flat(P.pos, to); w = damp(w, Math.min(v, 0.2 + D * 2.2), 5, dt); if (D < 0.08 || T > 4) return true; P.pos.x += ((to.x - P.pos.x) / D) * Math.min(D, w * dt); P.pos.z += ((to.z - P.pos.z) / D) * Math.min(D, w * dt); return false } }
  function* rejoin(R: Path | null): Script { if (!R) return; let b = 1e9, k = 0; for (let s = Math.max(0, P.s - 2); s < R.len; s += 0.4) { const d = flat(R.at(s), P.pos); if (d < b) { b = d; k = s } } const to = R.at(Math.min(R.len, k + 0.6)); P.steer = Math.atan2(to.x - P.pos.x, to.z - P.pos.z); yield drift(to, 2); P.steer = null; P.route = R; P.s = Math.min(R.len, k + 0.6); P.off = P.offV = 0; P.v = 1 }

  /** fourteen boxes high, and the door isn't */
  function* deliver(d: number, D: { p: THREE.Vector3; hold: number; open: number }): Script {
    const st = P.stack, f = face(), e = T.at('door' + d), ef = T.facing('door' + d), inn_ = T.at('auto_front' + d).addScaledVector(ef, -1.1), out = P.pos.clone(), near = () => P.near < 15; P.route = null; P.steer = Math.atan2(-ef.x, -ef.z); if (near()) g.sound.ding(e); f.feel('proud', 1); yield 0.9; D.hold = 9; yield () => D.open > 0.8
    const Y = 2.42 + 0.18, tall = () => P.pos.y + P.height > Y; if (tall() && near()) { // measure twice
      f.look(() => D.p.clone().setY(2.5), 1.3); yield 0.7; f.feel('suspicious', 0.9); yield 0.5; yield drift(e.clone().addScaledVector(ef, 0.95), 1.1); st.push(forward(P.yaw), -1.6); S.sound('thud', st.top()); g.fx.star(D.p.clone().setY(2.5), 0.12); f.feel('shocked', 0.8, 0.6); yield 0.5; yield drift(out, 1.0); f.do('think'); f.feel('concentrating', 1); scr().show('dots', 1.1); yield 1.2; f.feel('smug', 1); scr().show('!', 0.4); yield 0.45 }
    P.duck = 1; P.tip.x = 0.62; P.rise = -0.10; f.feel('concentrating', 1); yield 0.55; D.hold = 4; yield drift(inn_, 1.5); P.away = true; P.duck = 0; P.tip.x = 0; P.rise = 0; const at = D.p.clone().setY(1.4), L_ = inn(); D.hold = 0.1; yield 0.5; st.fill(0)
    for (const [i, s] of L_.entries()) { if (P.near < 15) { const bang = /^\*/.test(s); if (bang) { S.sound('thud', at); yield 0.12; S.sound('box', at); S.tell({ what: 'indoors', at, tone: 'loud', size: 0.5, reach: 9, heard: true, says: { iris: ['Third one this week.'] } }) } S.through2(P, at, s) } yield i === 0 ? 1.2 : 1.05 } yield 0.5
    D.hold = 4; yield () => D.open > 0.7; P.place(inn_.clone().setY(D.p.y), Math.atan2(ef.x, ef.z)); P.away = false; P.steer = Math.atan2(ef.x, ef.z); yield drift(out, 1.5); D.hold = 0.2; if (P.near < 13) { f.look(S.yourHead, 2); yield S.say(P, paid(), choose(['disbelief', 'happy', 'forced'] as const), 1, 'shrug') } yield 0.3; P.steer = null
  }

  // --- what to do with a pizza that isn't yours
  const up = V(0, 0.35, 0), give = (then: () => void, to: () => THREE.Vector3, high?: number) => { const p = S.mine!; S.letGo(to, () => { S.bin(p); then() }, high); g.player.play('reach', 0.7) }
  S.spot({ id: 'pie-back', first: true, kind: 'use', verb: 'Give it back', r: 2.6, on: () => !!S.mine && P.waiting, at: () => P.pos.clone().add(V(0, 0.95, 0)), act: async () => { g.face(P.pos); const p = S.mine!; const k = p.kind_; S.letGo(() => P.stack.top(), () => { P.stack.add(k, p.p); P.stack.bump(-0.8); S.sound('box', P.stack.top()); S.bin(p) }, 0.9, 0.62); g.diary.did('caught pizza'); g.player.play('cheer', 0.8); await g.wait(0.9) } })
  const { plunk, iris } = L.cast.bench
  S.spot({ id: 'pie-share', first: true, kind: 'use', verb: 'Share the pizza', r: 2.7, on: () => !!S.mine && !P.waiting && !plunk.away, at: () => plunk.head().lerp(iris.head(), 0.5).add(up), act: async () => { g.dir.cancel(); g.face(plunk.pos); const p = S.mine!, A = plunk.perf!, I = iris.perf!; A.look(() => p.p, 2); A.feel('amazement', 1.3); await g.wait(0.35); give(() => { S.sound('box', plunk.pos); A.feel('delighted', 1.4, 5); A.do('pump') }, () => plunk.head().add(V(0, -0.4, 0)).add(forward(plunk.yaw, 0.35))); await g.wait(0.8); await g.say(plunk, 'Is this\u2026 for ME? Personally?', 'delighted'); I.look(S.head(plunk), 2); await g.say(iris, 'It\u2019s for table nine, Plunk.', 'sarcastic'); await g.say(plunk, 'I can be table nine. I\u2019ve got the legs for it.', 'proud'); B.note('shared pizza'); B.warm('ham', 'plunk', 0.05) } })
  S.spot({ id: 'pie-nino', first: true, kind: 'use', verb: 'Hand it in', r: 2.4, on: () => !!S.mine && !P.waiting, at: () => L.cast.nino.head().add(V(0, 0.6, 0)), act: async () => { g.face(L.cast.nino.pos); give(() => S.sound('box', L.cast.nino.pos), () => T.at('counter').setY(1.25)); await g.wait(0.8); await g.say(L.cast.nino, 'One of mine! Found in the WILD!', 'delighted'); await g.say(L.cast.nino, 'That boy. Fourteen go out, thirteen arrive. It\u2019s called evaporation, he says.', 'disbelief') } })
  S.spot({ id: 'pie-gerald', first: true, kind: 'use', verb: 'Feed Gerald', r: 1.6, on: () => !!S.mine && !P.waiting, at: () => L.cast.gerald.head().add(up), act: async () => { const G = L.cast.gerald; g.face(G.pos); G.pet = 5; give(() => { S.sound('crunch', G.pos); g.fx.crumbs(G.head(), 8); g.bark(G, 'BLORF.', 2) }, () => G.head()); await g.wait(1.3); await g.say(L.cast.vander, 'In the BOX, dear? \u2026Well. That\u2019s him sorted until Thursday.', 'shocked') } })

  const calm = () => (g.mode === 'play' && P.away && !S.mine && T.autos.has('front8') ? 1 : 0)
  const play = () => { const seen = B.times('saw pizza'), k: Kind = seen <= 1 ? 'save' : seen === 2 ? 'drop' : choose(['save', 'drop', 'drop', 'double', 'smooth'] as Kind[]); return round(S.force.pizza as Kind ?? k, pick()) }
  void clamp; void wrap; void TALL
  return [{ id: 'pizza', size: 3, rest: 100, when: () => calm() * (you().z > -40 && you().x < 24 && !L.inside() && !L.home?.in ? 1.2 : 0.3), play }]
}
