/** The Perigee Cup. How a crate got its wheels, its seat, its steering and its bread, in that order, and what for. Everything in it is done by going somewhere or driving at something. */
import * as THREE from 'three'
import type { Emotion } from '../acting/expressions'
import { bag, flat } from '../core/bits'
import { damp, rnd } from '../core/math'
import type { Dough } from '../characters/cast'
import { Bits, copy } from './crew'
import { Course, HOUSES, PARADE, Plan } from './course'
import type { Karting } from './karting'
import type { Result } from './race'
import type { Ramp } from './karting'
import { nth } from './hud'
import type { Streets } from '../world/streets'

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z)
export type Step = 'crate' | 'practice' | 'wheels' | 'houses' | 'tricks' | 'pizza' | 'parade' | 'dolores' | 'final' | 'champion'
const ORDER: Step[] = ['crate', 'practice', 'wheels', 'houses', 'tricks', 'pizza', 'parade', 'dolores', 'final', 'champion']
type Says = [who: string, text: string, how?: Emotion]
const ALL = ['early', 'duo', 'nib']

/** somewhere to drive to */
class Ring {
  g = new THREE.Group(); private a: THREE.Mesh; private b: THREE.Mesh; private t = 0; private up = 0; on = false; moved = false; p = V()
  constructor(to: THREE.Object3D, public r = 2.3) {
    const flat_ = (o: THREE.BufferGeometry, c: string, k: number) => { const m = new THREE.Mesh(o, new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: k, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.renderOrder = 3; this.g.add(m); return m }
    flat_(new THREE.CircleGeometry(r, 40), '#ffb01f', 0.16); this.a = flat_(new THREE.RingGeometry(r - 0.13, r, 48), '#ffd24a', 0.95); this.b = flat_(new THREE.RingGeometry(r - 0.10, r, 48), '#ff8a1f', 0.8); this.g.visible = false; to.add(this.g)
  }
  put(p: THREE.Vector3 | null) { this.on = !!p; if (p) { this.moved = true; this.p.copy(p); this.g.position.copy(p); this.g.position.y += 0.05 } }
  update(dt: number) { this.t += dt; this.up = damp(this.up, this.on ? 1 : 0, 8, dt); this.g.visible = this.up > 0.02; this.g.scale.setScalar(this.up); const k = (this.t * 0.8) % 1; this.b.scale.setScalar(1 - k * 0.75); (this.b.material as THREE.MeshBasicMaterial).opacity = 0.85 * (1 - k); void this.a }
  has(q: THREE.Vector3) { return this.on && Math.hypot(q.x - this.p.x, q.z - this.p.z) < this.r && Math.abs(q.y - this.p.y) < 1.5 }
}
/** the way there, by road */
class Trail {
  private m: THREE.InstancedMesh; private q = new THREE.Object3D(); private pts: THREE.Vector3[] = []; private readT = 0; private t = 0; private on = 0
  constructor(to: THREE.Object3D, private S: Streets, private y: (p: THREE.Vector3) => number) { const g = new THREE.CircleGeometry(0.17, 14); g.rotateX(-Math.PI / 2); this.m = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ color: '#ffd24a', transparent: true, opacity: 0.95, depthWrite: false }), 14); this.m.frustumCulled = false; this.m.renderOrder = 3; this.m.visible = false; to.add(this.m) }
  /** where to look, if you're here and it's there */
  to(a: THREE.Vector3, b: THREE.Vector3 | null, dt: number): THREE.Vector3 | null {
    this.t += dt; this.readT -= dt; const round = !!b && flat(a, b) > (this.on > 0.5 ? 10 : 13); this.on = damp(this.on, round ? 1 : 0, 6, dt); this.m.visible = this.on > 0.02; if (!b) return null
    if (round && this.readT < 0) { this.readT = 0.25; let L = this.S.between(a, b); /* not back to go forwards */ while (L.length > 2 && flat(L[0], a) + 0.01 > flat(L[1], a) - 0.4) L = L.slice(1); const out: THREE.Vector3[] = []; let from = a.clone(), left = 2.4; for (const p of [...L, b]) { let d = flat(from, p); while (d > left && out.length < 14) { const q = from.clone().lerp(p, left / d); out.push(q); from = q; d = flat(from, p); left = 1.7 } left -= d; if (left < 0.1) left = 0.1; from = p.clone(); if (out.length >= 14) break } for (const p of out) p.y = this.y(p) + 0.05; this.pts = out }
    if (this.m.visible) for (let i = 0; i < 14; i++) { const p = this.pts[i], q = this.q; if (p) q.position.copy(p); q.scale.setScalar(p ? this.on * (0.75 + 0.55 * Math.max(0, Math.sin(this.t * 6 - i * 0.9))) * Math.min(1, i * 0.4 + 0.4) : 0); q.updateMatrix(); this.m.setMatrixAt(i, q.matrix); this.m.instanceMatrix.needsUpdate = true }
    return round ? this.pts[Math.min(5, this.pts.length - 1)] ?? b : b
  }
}
/** a wheel, with plans of its own */
class Runaway {
  o: THREE.Object3D; pos = V(); private x = 0; private v = 4; private hop = 0; private vy = 0; got = false; private t = rnd(9); private roll = 0
  constructor(K: Karting, public C: Course, public s: number) { this.o = copy(K.K, 'moon', 1.25); this.o.rotation.order = 'YXZ'; K.g.add(this.o); this.pos.copy(C.at(s)) }
  update(dt: number, K: Karting) {
    if (this.got) return false; const m = K.mine, d = flat(this.pos, m.pos), near = d < 6; this.t += dt; this.v = damp(this.v, near ? 5.3 : d > 32 ? 2.2 : 3.9, 2, dt); this.s = (this.s + this.v * dt) % this.C.len; this.x = damp(this.x, this.C.within(this.s, Math.sin(this.t * (near ? 1.9 : 0.8)) * 1.7), 3, dt); const q = this.C.at(this.s, this.x); q.y = K.road.floor(q.setY(q.y + 0.4), 0.7)
    if (this.hop <= 0 && Math.random() < dt * (near ? 0.9 : 0.35)) { this.vy = 3.0; this.hop = 0.001 } if (this.hop > 0) { this.hop += this.vy * dt; this.vy -= 13 * dt; if (this.hop <= 0) this.hop = 0 } this.pos.copy(q).setY(q.y + this.hop); this.roll += (this.v / 0.28) * dt; this.o.position.copy(this.pos).setY(this.pos.y + 0.28); this.o.rotation.set(this.roll, this.C.yaw(this.s) - Math.cos(this.t * 1.9) * 0.3, Math.sin(this.t * 5) * 0.10); return d < 1.2 && Math.abs(m.pos.y - this.pos.y) < 1.3
  }
  away() { this.got = true; this.o.removeFromParent() }
}

export class Cup {
  step: Step; private ring: Ring; private trail: Trail; busy = false; private t = 0; private runaways: Runaway[] = []; private aim: THREE.Vector3 | null = null; private words = ''; private showT = 0; private act: ((dt: number) => void) | null = null; private tries: number; private nag = 14; private idle = 0; private line = 0
  private houses: Course; private parade: Course; private boxes: THREE.Object3D[] = []; bread: Dough | null = null; private away_ = false; private doors = {}
  constructor(public K: Karting) {
    const D = K.game.diary, col = K.lane.town.col, y = (x: number, z: number) => col.ground(x, z); this.step = D.get<Step>('cup', 'crate'); this.tries = D.get('cup.tries', 0); this.ring = new Ring(K.g); this.trail = new Trail(K.g, K.lane.streets, p => col.floor(V(p.x, p.y + 0.5, p.z), 0.6)); this.houses = new Course(HOUSES, y); this.parade = new Course(PARADE, y); const tape = (p: THREE.Vector3) => { p.y = K.road.floor(p, 0.4); return K.road.clear(p, 0.5, 0.24) }; this.houses.measure(tape); this.parade.measure(tape)
  }
  /** once everybody's in the street */
  begin() { if (this.K.mine.bits.oomph) this.bread = this.K.lane.cast.dough[0]; void this.enter(true) }
  is(s: Step) { return ORDER.indexOf(this.step) >= ORDER.indexOf(s) }
  private set(s: Step) { this.step = s; this.tries = 0; const D = this.K.game.diary; D.put('cup', s); D.put('cup.tries', 0); void this.enter() }
  private get G() { return this.K.game } private get H() { return this.K.hud }
  private at(p: THREE.Vector3) { const col = this.K.lane.town.col; p.y = col.ground(p.x, p.z); return p }
  private door(n: number, out = 2.6) { const T = this.K.lane.town, p = T.at('door' + n).addScaledVector(T.facing('door' + n), out); const q = p.clone(); this.K.road.clear(q, 0.9, 0.24); return this.at(q) }

  // ---------------------------------------------------------------- talking
  /** one after another, over their own heads, while everybody carries on */
  async talk(list: Says[]) { const G = this.G, id = ++this.line; for (const [w, s, e] of list) { if (id !== this.line) return; const secs = 1.3 + s.length * 0.052; await this.voice(w, s, e, secs); await G.wait(secs + 0.15) } }
  private async voice(w: string, s: string, e: Emotion = 'happy', secs = 2.5) {
    const G = this.G, L = this.K.lane; if (w === 'nino') { const n = L.cast.nino, p = L.town.at('shopdoor').add(V(0, 2.5, 0)); G.ui.bark(this, () => (flat(n.pos, G.player.pos) < 6 ? n.head().add(V(0, 0.75, 0)) : p), s, secs, true); G.sound.blip(n.card.voice, n.card.wave); return }
    if (w === 'dolores') { const b = this.bread; G.ui.bark(this, () => (b ? b.head().add(V(0, 0.5, 0)) : this.K.mine.pos.clone().add(V(0, 1.6, 0))), s, secs, true); G.sound.blip(180); if (b) b.a.talking = secs * 0.6; return }
    if (w[0] === '@') { const p = L.town.at('door' + w.slice(1)).add(V(0, 2.1, 0)); G.ui.bark(this.doors, () => p, s, secs, true); G.sound.blip(200 + (+w.slice(1) * 37) % 190, 'triangle'); return }
    const r = await this.K.rival(w); r.riders[0].a.talking = secs * 0.6; r.feel(e, 1, secs); G.ui.bark(r, () => r.head(), s, secs, true); G.sound.blip(r.spec.hz, r.spec.wave, r.pos)
  }

  // ---------------------------------------------------------------- what to do next
  private tell(s: string, aim: THREE.Vector3 | null = null) { this.words = s; this.aim = aim; this.ring.put(aim); this.showT = 9; this.H.goal(''); this.H.goal(s) }
  goal() { return this.words.replace(/<[^>]*>/g, '') }
  private async enter(first = false) {
    const K = this.K, T = K.lane.town; this.act = null; this.nag = 16; this.clearProps(); const s = this.step
    const start = (C: Course, d = -3) => this.at(C.at(d))
    if (s === 'crate') { await K.park('early', V(-42.6, 0.2, -5.6), -2.2); this.tell('Early\u2019s outside. <b>He\u2019s found something.</b>'); this.aim = K.mine.pos; this.ring.put(null) }
    if (s === 'practice') { await K.park('early', this.at(this.houses.at(-0.6, 0.55)), this.houses.yaw(-0.6)); this.tell('Drive up beside <b>Early</b>', start(this.houses)) }
    if (s === 'wheels') { this.tell('Proper wheels! <b>They\u2019re getting away down the main street</b>', this.at(V(-0.8, 0, 3.4))) }
    if (s === 'houses') { await this.line_up(this.houses); this.tell('Race one: <b>Round the Houses</b>', start(this.houses, -5.5)) }
    if (s === 'tricks') { await K.park('nib', this.at(V(3.4, 0, -1.2)), -1.9); this.tell('Nib\u2019s got a <b>steering wheel</b>. A real one', this.at(V(0.4, 0, -1.6))) }
    if (s === 'pizza') this.tell('Nino\u2019s got an armchair he doesn\u2019t want. <b>Saturnino\u2019s</b>', this.at(V(0.9, 0, -4.8)))
    if (s === 'parade') { await this.line_up(this.parade); this.tell('Race two: <b>The Parade</b>', start(this.parade, -6)) }
    if (s === 'dolores') this.dolores()
    if (s === 'final') { await K.park('vander', this.at(V(1.9, 0, 9.4)), Math.PI * 0.9); this.tell('The final. <b>The Ring Road</b>', this.at(V(0, 0, 11.6))) }
    if (s === 'champion') this.free(first); void T
  }
  /** all of them, waiting at the start */
  private async line_up(C: Course) { const spots: [number, number][] = [[1.2, -0.7], [1.2, 0.7], [-0.8, -0.7]]; for (let i = 0; i < ALL.length; i++) await this.K.park(ALL[i], this.at(C.at(spots[i][0], spots[i][1])), C.yaw(spots[i][0])) }
  private clearProps() { for (const r of this.runaways) r.away(); this.runaways = []; for (const o of this.props) { o.removeFromParent() } const R = this.K.road; R.ramps = R.ramps.filter(r => !this.props.includes(r.o)); this.props = []; this.K.unpark() } private props: THREE.Object3D[] = []

  // ---------------------------------------------------------------- every frame
  update(dt: number) {
    const K = this.K, G = this.G, m = K.mine; this.t += dt; this.ring.update(dt); if (K.race) { this.H.mark(null); this.trail.to(m.pos, null, dt); return }
    this.showT -= dt; if (this.showT < 0) this.H.goal(''); const P = G.player, inside = K.lane.shutIn || K.lane.town.indoor(P.pos)
    // where to look
    let to = this.step === 'crate' ? m.pos : this.aim; if (to && !K.on && this.step !== 'dolores') to = m.pos; if (this.runaways.length) { const near = this.runaways.filter(r => !r.got).sort((a, b) => flat(a.pos, m.pos) - flat(b.pos, m.pos))[0]; to = near?.pos ?? null; if (!K.on) to = m.pos } const far = to && P.pos.distanceTo(to), hide = inside || G.mode !== 'play'; const via = this.trail.to(P.pos, hide ? null : to, dt); this.H.mark(via, G.rig.cam, P.pos, far ?? 0); this.idle = P.vel.lengthSq() < 0.01 && !K.on ? this.idle + dt : 0
    this.act?.(dt); if (this.busy || G.mode !== 'play') return
    if (this.step === 'crate') { if (!inside && flat(P.pos, m.pos) < 5.2 && !this.away_) { this.away_ = true; void this.hello() } if (K.on) { G.diary.first('kart.first'); this.set('practice'); this.lessons() } return }
    /* one that turns up underneath you doesn't count till you've been away and come back, or got out and in */ const here = this.ring.has(m.pos); if (this.ring.moved) { this.ring.moved = false; this.armed = !K.on || !here } if (!here || !K.on) this.armed = true
    if (K.on && here && this.armed) { const go = this.starts[this.step]; if (go) { this.busy = true; this.ring.put(null); void go().catch(e => console.error(e)).finally(() => (this.busy = false)) } return }
    // on foot, on the spot where a kart ought to be
    if (!K.on && this.ring.has(P.pos) && (this.nag -= dt) < 12) { this.nag = 30; this.H.hint(this.step === 'dolores' ? 'Bring the kart round for her' : 'You\u2019ll want the kart for this', 3) }
  }
  private async hello() { await this.talk([['early', 'HAM! Ham. Look. LOOK what I found.', 'excited'], ['early', 'It\u2019s a CRATE. With WHEELS on.', 'amazement'], ['early', 'It\u2019s yours. I\u2019ve got this one. It came with a hole.', 'proud'], ['early', 'Get IN! The Cup\u2019s TODAY!', 'excited']]) }
  private armed = true
  private lessons() { const t = this.G.input.touch; this.H.hint(t ? 'Push the way you want to go. Pull back to stop' : '<kbd>W</kbd> go &nbsp; <kbd>A</kbd> <kbd>D</kbd> steer &nbsp; <kbd>S</kbd> stop', 6) }

  private starts: Partial<Record<Step, () => Promise<void>>> = {
    practice: async () => {
      void this.talk([['early', 'Just ROUND the houses. Once. To see if anything falls off.', 'excited']]); const r = await this.race(HOUSES, ['early'], 0.84, { laps: 1, hint: this.G.input.touch ? 'Steer with your thumb. It goes by itself' : 'Hold <kbd>W</kbd>. Let go of it round the bends' }); this.after()
      this.set('wheels'); void this.talk([['early', r.place === 1 ? 'You BEAT me! In a CRATE!' : 'That was BRILLIANT. Nothing fell off!', 'amazement'], ['early', 'Pram wheels, though. They\u2019re a bit\u2026 pram.', 'concern'], ['early', 'I did FIND some moon wheels. I leaned them on the bus stop.', 'proud'], ['early', '\u2026It turns out that\u2019s a hill.', 'guilty']]); await this.K.trail('early')
    },
    wheels: async () => {
      const N = 4, C = this.parade; this.runaways = [10, 52, 100, 150].map(s => new Runaway(this.K, C, s)); let got = 0; const say = () => { this.words = `Catch the runaway wheels <b>${got} of ${N}</b>`; this.showT = 1e9; this.H.goal(this.words) }; say(); this.H.hint('Drive into them!', 4); const cheeky = bag(['fwip', 'zip'])
      await new Promise<void>(ok => { this.act = dt => { for (const r of this.runaways) if (r.update(dt, this.K)) { r.away(); got++; const G = this.G; G.sound.star(); G.ui.hop(); G.sound.act(cheeky()); for (let i = 0; i < 6; i++) G.fx.star(r.pos.clone().add(V(rnd(-0.5, 0.5), rnd(0.2, 1), rnd(-0.5, 0.5))), 0.13); this.K.me.cheer = 0.8; say(); if (got === N) ok(); else if (got === 1) this.H.hint('Got one! They speed up when they see you. Cut the corner', 4) } } }); this.act = null; this.runaways = []
      await this.G.wait(0.5); await this.fit('moon', 'Moon wheels!', this.slideHelp()); this.set('houses')
    },
    houses: async () => {
      const r = await this.race(HOUSES, ALL, 0.905, { laps: 4, hint: this.slideHelp() }); const ok = r.place <= 2; if (!ok) return this.again(r); this.G.diary.did('kart.heat1'); this.after(); this.set('tricks'); void this.talk([['nib', 'Hmph. You\u2019re steering with STRING.', 'suspicious'], ['nib', 'I\u2019ve got a real steering wheel. It came off a ferry.', 'smug'], ['nib', 'You can have it if you do something COOL.', 'mischievous']])
    },
    tricks: async () => {
      const K = this.K, G = this.G; this.ramps(); let n = 0; const N = 3, say = () => { this.words = `Do tricks for Nib <b>${n} of ${N}</b>`; this.showT = 1e9; this.H.goal(this.words) }; say(); this.aim = null
      const help = G.input.touch ? 'Drive off a ramp, then tap <b>jump</b> in the air' : 'Drive off a ramp, then hit <kbd>Space</kbd> in the air'; void this.talk([['nib', 'Tricks. Off the ramps. Three. I\u2019m the judge.', 'smug']]); this.H.hint(help, 7); const marks: Says[] = [['nib', '\u2026Six.', 'bored'], ['nib', 'Seven. And a BIT. Don\u2019t get excited.', 'suspicious'], ['nib', '\u2026TEN. Don\u2019t tell anybody I said ten.', 'amazement']]; let idle = 0
      await new Promise<void>(ok => { const was = K.mine.onTrick; K.mine.onTrick = () => { was(); if (n >= N) return; n++; idle = 0; say(); G.ui.hop(); void this.talk([marks[n - 1]]); if (n === N) { K.mine.onTrick = was; this.aim = null; ok() } }; let cur: Ramp | null = null, rest = 0; this.act = dt => { rest -= dt; if (rest < 0) { rest = 0.4; const m = K.mine, f = m.face, R = K.road.ramps.filter(r => this.props.includes(r.o)), side = (r: Ramp) => (m.pos.x - r.p.x) * Math.sin(r.yaw) + (m.pos.z - r.p.z) * Math.cos(r.yaw), cost = (r: Ramp) => flat(r.p, m.pos) + (side(r) > -1.5 ? 14 : 0) + Math.abs(Math.atan2(Math.sin(r.yaw - f), Math.cos(r.yaw - f))) * 4 - (r === cur ? 3 : 0); /* the easiest one from here, by the end you go up */ cur = R.sort((a, b) => cost(a) - cost(b))[0] ?? null; if (cur) { const back = side(cur) > -1.5 ? 6 : 0.4; this.aim = V(cur.p.x - Math.sin(cur.yaw) * back, cur.p.y, cur.p.z - Math.cos(cur.yaw) * back) } } idle += dt; if (idle > 22) { idle = 0; this.H.hint(help, 6) } } }); this.act = null
      await G.wait(2.4); await this.fit('helm', 'A real steering wheel!', 'Tighter corners. Much tighter'); this.set('pizza'); void this.talk([['nib', 'It pulls to the left. That\u2019s YOUR problem now.', 'smug']])
    },
    pizza: async () => {
      const K = this.K, G = this.G, L = K.lane; const R: [number, string, string][] = [[8, 'number eight, over the road', 'It\u2019s HOT! It\u2019s never been HOT! What do we DO?'], [2, 'number two', 'We\u2019ve only just rung! We were going to be CROSS!'], [3, 'number three', 'There\u2019s nine of us. This\u2019ll be gone before you\u2019ve turned round.'], [12, 'number twelve, up the lane', 'From the MAIN street? In a CRATE? Marry him, somebody.']]
      void this.talk([['nino', 'You! Small driver! The robot is sulking and I have FOUR hot pizzas!', 'panicked'], ['nino', 'Take them. Fast! Hot is everything! You bring them hot, you get the CHAIR.', 'proud']]); this.stack(4); let hot = 0
      for (let i = 0; i < R.length; i++) {
        const [n, where, thanks] = R[i], p = this.door(n, n === 12 ? 2.2 : 3.2), far = flat(p, K.mine.pos); let heat = 1; const secs = 13 + far * 0.42; this.aim = p; this.ring.put(p); this.words = `Hot pizza for <b>${where}</b>`; this.showT = 1e9; this.H.goal(this.words)
        await new Promise<void>(ok => { this.act = dt => { if (K.on) heat = Math.max(0, heat - dt / secs); this.H.heat(heat); if (K.on && this.ring.has(K.mine.pos) && K.mine.speed < 14) ok() } }); this.act = null; this.ring.put(null); if (heat > 0.25) hot++; const box = this.boxes.pop(); if (box) { const from = box.getWorldPosition(V()), to = L.town.at('door' + n).add(V(0, 1, 0)); K.g.attach(box); void G.during(0.55, k => { box.position.lerpVectors(from, to, k); box.position.y += Math.sin(k * Math.PI) * 1.4; box.rotation.y += 0.2 }).then(() => { box.removeFromParent(); G.sound.act('box', to) }) }
        G.sound.star(); void this.talk([['@' + n, heat > 0.25 ? thanks : heat > 0 ? 'Oh, lovely. Room temperature. How we like it.' : 'It\u2019s gone cold. We PREFER it cold. Don\u2019t tell Nino.', 'delighted']]); await G.wait(1.1)
      }
      this.H.heat(null); this.stack(0); this.tell('Back to <b>Nino</b> for the chair', this.at(V(0.9, 0, -4.8))); await new Promise<void>(ok => { this.act = () => { if (K.on && this.ring.has(K.mine.pos)) ok() } }); this.act = null; this.ring.put(null); G.diary.put('kart.hot', hot)
      void this.talk([['nino', hot === 4 ? 'ALL hot? All FOUR? I am going to sit down. No! I\u2019m not! You have the chair!' : 'They RANG me! To say THANK you! Nobody rings to say thank you!', 'delighted']]); await G.wait(1.5); await this.fit('armchair', 'Nino\u2019s good armchair!', 'It\u2019s heavy. Now THEY bounce off YOU'); this.set('parade')
    },
    parade: async () => {
      const r = await this.race(PARADE, ALL, 0.925, { laps: 3, hint: 'Hop at the top of a ramp for a trick, and a push when you land' }); if (r.place > 2) return this.again(r); this.G.diary.did('kart.heat2'); this.after(); this.set('dolores')
      void this.talk([['early', 'You\u2019re in the FINAL! Against HER!', 'amazement'], ['early', 'Her kart does a hundred and it\u2019s got CURTAINS.', 'panicked'], ['early', 'You need something with\u2026 OOMPH.', 'proud'], ...(this.G.quest.done ? [] : [['early', 'What\u2019s the gassiest thing you KNOW?', 'curious'] as Says])] as Says[]); await this.K.trail('early')
    },
    dolores: async () => {
      const K = this.K, G = this.G, d = K.lane.cast.dough[0]; void this.talk([['dolores', 'I hear you need gas.', 'smug'], ['dolores', 'Darling, I\u2019m SOURDOUGH.', 'proud']]); await G.wait(3.4); const from = d.pos.clone(); await this.fit('oomph', 'Dolores!', this.G.input.touch ? 'Collect fizz, then press the <b>lightning button</b>' : 'Collect fizz, then press <kbd>Shift</kbd>', () => { this.bread = d; void from }); this.set('final'); void this.talk([['dolores', 'Oh, it\u2019s WARM in here. Oh, I\u2019m RISING.', 'delighted']])
    },
    final: async () => {
      void this.talk([['vander', 'Hammond. You\u2019ve brought\u2026 bread.', 'suspicious'], ['dolores', 'She\u2019s brought a RUG.', 'smug']]); await this.G.wait(3.6); const r = await this.race(null, ['vander', ...ALL], 0.945, { laps: 2, hint: 'It floats a bit, out here. Hold your nerve' }); if (r.place > 1) return this.again(r); const first = this.G.diary.first('kart.cup'); this.after(); this.set('champion'); if (first) await this.ceremony()
    },
    champion: async () => { const n = [HOUSES, PARADE, null][this.pick]; const r = await this.race(n, n ? ALL : ['vander', ...ALL], 1.0 + this.pick * 0.01, { laps: n === HOUSES ? 4 : n ? 3 : 2 }); void r; this.after(); this.free() },
  }
  private pick = 0
  private slideHelp() { return this.G.input.touch ? 'Hold <b>jump</b> while you steer to slide. Let go for a push!' : 'Hold <kbd>Space</kbd> while you steer to slide. Let go for a push!' }

  // ---------------------------------------------------------------- races
  /** from the countdown to the card at the end */
  private async race(plan: Plan | null, who: string[], level: number, o: { laps: number; hint?: string }): Promise<Result> {
    const K = this.K, G = this.G; this.ring.put(null); this.H.goal(''); await G.ui.dark(true); this.line++; this.K.unpark(); const p = plan ? K.hold(plan, who, level - this.tries * 0.035, { laps: o.laps }) : K.ringroad(who, level - this.tries * 0.03, o.laps); void K.set_.then(() => G.ui.dark(false)); if (o.hint) this.H.hint(o.hint, 5); const r = await p, key = 'best.' + (plan?.id ?? 'ring') + o.laps, was = G.diary.get<number>(key, 1e9), best = r.time < was; if (best) G.diary.put(key, r.time)
    const race = K.race!, through = plan && this.step !== 'practice' && this.step !== 'champion', T = r.place === 1 ? ['You WON!', 'Early is going to be sick.'] : r.place === 2 ? ['Second!', through ? 'The first two go through. That\u2019s you.' : 'So close you could smell the polish.'] : [nth(r.place) + '!', through ? 'The first two go through. Again?' : 'Fourth is just first, later.']; if (this.step === 'final' && r.place > 1) T[1] = 'She didn\u2019t even spill her tea.'
    if (this.step === 'practice') { T[0] = r.place === 1 ? 'You\u2019re a natural' : 'You\u2019re a driver'; T[1] = 'Nothing fell off. Early checked.' } const again = r.place > (this.step === 'final' ? 1 : this.step === 'practice' ? 9 : this.step === 'champion' ? 0 : 2)
    G.input.unlock(); const f = G.input.free; G.input.free = true; document.body.classList.add('carded'); const k = await this.H.results(T[0], T[1] + (best && was < 1e8 ? ' <b>And your best time yet.</b>' : ''), race.rows(r), again ? ['Again!', 'Later'] : ['Carry on']); document.body.classList.remove('carded'); G.input.free = f; G.input.clear(); this.more = again && k === 0; return r
  } private more = false
  /** not this time */
  private async again(r: Result) { void r; this.tries++; this.G.diary.put('cup.tries', this.tries); const go = this.starts[this.step]!; if (this.more) { await this.G.ui.dark(true); this.K.clear(); return go() } this.after(); void this.enter() }
  private after() { this.K.clear(); if (this.step === 'champion' && this.more) { this.more = false; setTimeout(() => { this.busy = true; void this.starts.champion!().finally(() => (this.busy = false)) }, 0) } }

  // ---------------------------------------------------------------- bits
  /** something new on the kart, and what it's for */
  private async fit(b: keyof Bits, name: string, does: string, then?: () => void) {
    const K = this.K, G = this.G, m = K.mine; m.fit({ ...m.bits, [b]: true }); then?.(); G.diary.put('kart', m.bits); K.me.seat = m.seat; G.sound.fanfare(); K.me.cheer = 2.2; G.player.mien('delighted', 1); for (let i = 0; i < 14; i++) { const a = (i / 14) * 6.28; G.fx.star(m.pos.clone().add(V(Math.sin(a) * 1.1, rnd(0.3, 1.4), Math.cos(a) * 1.1)), 0.16) } this.H.goal(''); this.H.shout(name, 'mid'); this.H.root.classList.add('said'); await G.wait(2.0); this.H.root.classList.remove('said'); this.H.hint(does, 7); await G.wait(1.2)
  }
  private ramps() { const K = this.K, C = this.parade; for (const [s, x] of [[14, 0], [34, 0.4], [178, 0], [52, 0]] as [number, number][]) { const p = this.at(C.at(s, C.within(s, x))), yaw = C.yaw(s), o = copy(K.K, 'ramp'); o.position.copy(p); o.position.y += 0.015; o.rotation.y = yaw + Math.PI; K.g.add(o); this.props.push(o); K.road.ramps.push({ p: o.position, yaw, w: 0.8, l: 0.85, h: 0.52, o }) } }
  /** boxes, on the back */
  private stack(n: number) { for (const b of this.boxes) b.removeFromParent(); this.boxes = []; const src = ['pie0', 'pie1'].map(k => this.K.lane.street.odds.get(k)); for (let i = 0; i < n; i++) { const s = src[i % 2]; if (!s) continue; const o = s.clone(); o.position.set(rnd(-0.02, 0.02), 0.62 + i * 0.075, -0.98); o.rotation.set(0, rnd(-0.2, 0.2), 0); this.K.mine.body.add(o); this.boxes.push(o) } }
  /** she's in the boiler, and she'd like it known */
  loaf(dt: number) { const d = this.bread, m = this.K.mine; if (!d) return; m.g.updateMatrixWorld(true); d.pos.copy(m.body.localToWorld(m.pot.clone())); d.yaw = m.face + Math.PI * 0.0; d.solid.off = true; d.a.root.scale.setScalar(1.15); d.a.sq.v += (m.shake * 40 + (m.boost > 0 ? Math.sin(this.t * 40) * 2 : 0)) * dt * 20; d.a.root.position.copy(d.pos); m.body.getWorldQuaternion(d.a.root.quaternion); d.a.root.visible = m.g.visible }
  private dolores() {
    const G = this.G, q = G.quest, counter = this.at(V(0.9, 0, -4.8)), D = this.K.lane.cast.dough; let was = -1
    this.act = () => { const n = q.done ? 9 : q.found + (q.met ? 10 : 0); if (n === was) return; was = n; if (q.done) { this.tell('Dolores has <b>oomph</b>. Bring the kart round to Saturnino\u2019s', counter); return } this.tell(q.found === 3 ? 'All of Dolores is in your backpack. <b>Take her to Nino</b>' : q.met ? `Something with oomph: <b>Dolores</b>, the runaway sourdough. ${q.found} of 3` : 'You need something with <b>oomph</b>. Ask <b>Nino</b>, at Saturnino\u2019s'); this.ring.put(null); this.aim = q.found === 3 || !q.met ? this.K.lane.cast.nino.pos : (D.find(d => d.state !== 'gone')?.pos ?? null) }
  }
  private async ceremony() { const G = this.G; await G.wait(0.5); void this.talk([['vander', 'Well DONE, Hammond. I shall have the shelf taken down.', 'happy'], ['vander', '\u2026Same time tomorrow?', 'smug'], ['early', 'WE WON! I didn\u2019t DO anything! WE WON!', 'excited'], ['dolores', 'I\u2019d like to thank the yeast.', 'proud']]); this.K.trophy(true); G.sound.fanfare(); this.K.me.cheer = 5; for (let i = 0; i < 24; i++) { G.fx.star(this.K.mine.pos.clone().add(V(rnd(-1.6, 1.6), rnd(0.4, 2.4), rnd(-1.6, 1.6))), 0.2); await G.wait(0.09) } }
  /** it's all his now. Anywhere, any time, against anybody */
  private free(first = false) { let told = true; this.K.trophy(true); if (!first) this.H.hint('The Cup is yours. Every start line in town is open', 6); const spots: [THREE.Vector3, number, string][] = [[this.at(this.houses.at(-3)), 0, 'Round the Houses'], [this.at(this.parade.at(-6)), 1, 'The Parade'], [this.at(V(0, 0, 11.6)), 2, 'The Ring Road']]; this.words = 'Champion of the Perigee Cup. Every start line is open'; this.showT = 0; this.aim = null; this.act = () => { const p = this.K.mine.pos, n = [...spots].sort((a, b) => flat(a[0], p) - flat(b[0], p))[0]; if (n[1] !== this.pick || !this.ring.on) { this.pick = n[1]; this.ring.put(n[0]) } const near = this.K.on && flat(n[0], p) < 9; if (near && !told) this.H.hint(n[2], 3); told = near } }
}
