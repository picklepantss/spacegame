import { drawn, maps } from '../world/drawn'
import { Ends } from '../gameplay/operators'
import { Operator } from '../life/operator'
import * as THREE from 'three'
import { dress, loadGLB, track } from '../core/assets'
import { lerp, rad, smooth } from '../core/math'
import { guiltyPlunk, oldStory, sideEye, yawns } from '../acting/scenes'
import { Bench, Dough, Dreel, Fenn, Gerald, Nino, Oort, Rope, Vander } from '../characters/cast'
import { Ctx, Npc, Path } from '../characters/npc'
import { Folk } from '../gameplay/folk'
import { lane } from '../gameplay/lane'
import { Outdoors } from '../gameplay/outdoors'
import { Saturnino } from '../gameplay/saturnino'
import { restore, story } from '../gameplay/story'
import { Guests } from '../gameplay/guests'
import { Street } from '../gameplay/street'
import { Home } from '../home/home'
import { Household } from '../home/household'
import { overture } from '../home/overture'
import { Hull } from '../home/aboard'
import { settle, six } from '../home/six'
import type { Resident } from '../life/resident'
import { booth } from '../gameplay/travel'
import { casts } from '../render/shadow'
import { Arrivals } from '../world/arrivals'
import { Ball } from '../world/ball'
import { Crew } from '../world/crew'
import { Gear } from '../world/gear'
import { Robots } from '../world/robots'
import { Neighbours } from '../gameplay/neighbours'
import { Wakes } from '../gameplay/wakes'
import { Streets } from '../world/streets'
import { Lane } from '../world/town'
import { circuit, Scooter, Shuttle } from '../world/traffic'
import { Tram } from '../world/tram'
import { Mover, Place, type Spot } from './place'

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z)

/** Perigee: one wide street with a pizza place and a bus that never quite leaves, and one narrow one, round the back of it, where everybody lives. */
export class Perigee extends Place {
  /** does the up */ op = new Operator(true); ends = new Ends(this.game, this, this.op)
  readonly id = 'perigee'; readonly title = 'Perigee Lane'; readonly sub = 'Saturday, probably'
  declare town: Lane; gear = new Gear(); robots = new Robots(); shuttle!: Shuttle; private rope = new Rope(); private lastDoor = 0; /** everything that happens here without being asked */ street!: Street; /** number six */ home!: Home; /** and who's in it */ kin!: Household; /** and who might come round */ guests!: Guests; /** and everybody behind every other window */ folk!: Folk; /** and everybody who's out */ out!: Outdoors; /** and what they're all up to */ about: Neighbours | null = null; /** and what the street makes of it */ wakes: Wakes | null = null; /** and dinner */ sat: Saturnino | null = null; /** keep the shop doors open for somebody with their arms full */ shopHold = 0
  cast!: { bench: Bench; dreel: Dreel; vander: Vander; gerald: Gerald; fenn: Fenn; nino: Nino; oort: Oort; dough: Dough[]; scooter: Scooter; mum: Resident; dad: Resident; nib: Resident }
  /** over the roofs, and round again */ tram: Tram | null = null; /** out on the lane, usually */ ball: Ball | null = null; private board: Arrivals | null = null; streets!: Streets; get lanes() { return this.streets } private on = 1; private onT = 0; private cards = [-1e3, -1e3]; /** somebody's just put it past the wall */ scored: (() => void) | null = null
  /** a pizza box that is definitely not his */ private box = new THREE.Group(); private lid(open: boolean) { this.box.children[0].visible = open; this.box.children[1].visible = !open } private boxHome = V(); private boxHid = V(); private boxDone = false; boxSeen = false; private benchT = 9; private benchN = 0
  start() { return { p: V(-43.05, 0.2, -2.6), yaw: Math.PI } }
  async build() {
    const G = this.game, mov = track(loadGLB('movers.glb')), T = (this.town = new Lane()); await T.load(drawn.id, ...maps(drawn.id)); settle(T); const mv = dress(await mov, 'world'), col = T.col; this.g.add(T.g); T.onDoor = (p, d, n) => { if (G.mode === 'title') return; if (d && n) { if (p.distanceTo(G.player.pos) < 16) G.sound.hatchway(n, p, d.name === 'front6' ? 1.15 : 0.8) } else G.sound.door(p) }; await this.gear.load(T); this.g.add(this.gear.g); this.gear.onThoomp = p => { if (G.mode !== 'title') G.sound.thoomp(p) }
    const bit = (n: string) => { const o = G.bits.get(n)!.clone(); o.position.set(0, 0, 0); casts(o); return o }, fries = bit('fries'), disc = bit('disc'), b1 = T.at('bench1'), vander = new Vander(), dough = [new Dough(0), new Dough(1), new Dough(2)], road = T.data.road as number[][]
    const bench = new Bench(b1, T.yaw('bench1'), b1.y, fries, bit('fry')), c = (this.cast = { bench, dreel: new Dreel(), vander, gerald: new Gerald(vander), fenn: new Fenn(), nino: new Nino(disc), oort: new Oort(), dough, ...(({ mum, dad, nib }) => ({ mum, dad, nib }))((this.kin = new Household(this.game, this))), scooter: new Scooter(new Path(circuit(road, 5, 31, 1.45, 4.3), true), mv.get('scooterpink')!) })
    this.npcs = [bench.plunk, bench.iris, c.dreel, c.vander, c.gerald, c.fenn, c.nino, c.oort, c.mum, c.dad, c.nib, ...dough]
    await Promise.all([bench.load(col.ground(b1.x, b1.z)), c.scooter.load(), ...this.npcs.slice(2).map(n => n.load())])
    c.dreel.start(new Path([[-4.0, 3.6], [-3.7, 0], [-3.8, -4], [-3.7, -10], [-3.4, -14], [-2.2, -18.5], [-0.6, -23.2], [2.2, -27.4], [5.6, -31.2], [9.6, -34.2], [13.2, -35.6]]).clear(col, 0.42), 9); c.dreel.stops = [{ s: 4, secs: 3.6, what: 'sigh' }, { s: 15, secs: 5, what: 'peek' }, { s: 26, secs: 3.6, what: 'sigh' }, { s: 38, secs: 4, what: 'peek' }]
    c.vander.start(new Path([[4.1, 5.0], [4.0, 0.2], [5.2, -1.6], [9, -0.7], [13.5, -0.9], [17.2, -0.6], [19.2, 1.8], [19.0, 6], [17.0, 10.6], [13.2, 13.2], [9.6, 13.2], [7.2, 12.0], [5.4, 9.8]], true).clear(col, 0.5), 7)
    const st = T.at('busstop'), sf = T.facing('busstop'); c.fenn.home = T.yaw('busstop'); c.fenn.put(st.x - sf.x * 0.35 - 1.0, st.y, st.z - sf.z * 0.35, c.fenn.home); const n = T.at('nino'); c.nino.home = T.yaw('nino'); c.nino.put(n.x, n.y, n.z, c.nino.home)
    const ob = T.at('balcony2'), of = T.facing('balcony2'), oy = T.yaw('balcony2'); c.oort.put(ob.x, ob.y, ob.z, oy)
    this.kin.build()
    const lk = T.at('deckbench'), ly = T.yaw('deckbench'); dough[0].home = ly; dough[0].solid.off = true; dough[0].still = true; dough[0].put(lk.x - Math.cos(ly) * 0.55, lk.y, lk.z + Math.sin(ly) * 0.55, ly)
    const seat = T.nodes.get('swingseat')!, sw = (d: Dough) => { d.pos.copy(seat.localToWorld(V(0, -1.98, 0))); d.a.root.rotation.x = T.swing.a; d.home = T.yaw('swing') }; dough[1].mount = sw; dough[1].still = true; dough[1].solid.off = true; sw(dough[1]); const cc = T.at('couch'), cy = T.yaw('couch'); dough[2].home = cy; dough[2].still = true; dough[2].solid.off = true; dough[2].put(cc.x + Math.cos(cy) * 0.38, cc.y, cc.z - Math.sin(cy) * 0.38, cy)
    this.settle(...this.npcs, c.scooter.pip); this.g.add(fries, disc, this.rope.mesh, c.scooter.g); col.solids.push(c.scooter.solid)
    { const p = T.at('operator'); (await this.op.load()).put(p.x, p.y, p.z, T.yaw('operator')); this.npcs.push(this.op); this.settle(this.op) }
    await this.robots.load(T); this.g.add(this.robots.g); this.robots.onDing = p => { if (G.mode !== 'title') G.sound.ding(p) }; this.npcs.push(this.robots.crumb, this.robots.sprout); this.settle(this.robots.crumb, this.robots.sprout); const crew = await new Crew(this.robots.bubbles).load()
    this.shuttle = new Shuttle(new Path([[60, -34.7], [44, -34.6], ...circuit(road, 2, road.length - 3, 1.5, 4.25), [44, -31.6], [60, -31.4], [66, -33]], true), mv.get('shuttle')!, T, T.at('busstop'), crew); { const w = mv.get('shuttle_glass') as THREE.Mesh; w.material = (T.nodes.get('bubbles') as THREE.Mesh).material; w.position.set(0, 0, 0); mv.get('shuttle')!.add(w) } for (let i = 0; i < 4; i++) { const o = this.robots.item('paperplane'); o.visible = false; this.g.add(o); crew.planes.push({ o, v: V(), t: 0 }) } crew.onChat = (h, w, p) => { if (G.mode !== 'title') G.sound.chat(h, w, p) }; this.g.add(this.shuttle.g); col.solids.push(this.shuttle.solid); c.fenn.bus = this.shuttle.pos
    { const P = this.shuttle.path; let best = 1e9; for (let s = P.len * 0.5; s < P.len; s += 0.5) { const q = P.at(s), d = Math.hypot(q.x - 3.4, q.z + 17.5); if (d < best) { best = d; this.shuttle.s = s } } this.shuttle.yaw = Math.PI }
    { const set = dress(await track(loadGLB('comedy.glb')), 'world'), y = T.yaw('bench1'), l = V(Math.cos(y), 0, -Math.sin(y)), f = V(Math.sin(y), 0, Math.cos(y)), at = (a: number, b: number) => { const p = b1.clone().addScaledVector(l, a).addScaledVector(f, b); p.y = col.ground(p.x, p.z) + 0.015; return p }; const o = this.box; for (const n of ['boxopen', 'boxshut']) { const b = set.get(n)!; b.removeFromParent(); b.position.set(0, 0, 0); casts(b); o.add(b) } this.lid(true); this.boxHome.copy(at(-1.10, 0.80)); this.boxHid.copy(at(-0.42, -0.02)); o.position.copy(this.boxHome); o.rotation.y = y - 0.25; this.g.add(o) }
    c.scooter.s = 66; this.streets = new Streets(road, T.data.lane)
    if (T.data.tram && mv.has('tram')) { const o = mv.get('tram')!; casts(o, false); this.tram = new Tram(o, T.data.tram, T.at('halt')); this.tram.onDing = p => { if (G.mode !== 'title') G.sound.ding(p) }; this.g.add(this.tram.g) }
    if (mv.has('ball2') && T.data.anchors.chalkgoal) { const q = T.at('chalkgoal'); this.ball = new Ball(mv.get('ball2')!, T.at('laneball'), { p: q, yaw: T.yaw('chalkgoal'), w: 2.3, h: 1.6 }); this.ball.onBounce = (p, k) => { if (G.mode !== 'title' && k > 0.8) G.sound.bounce(p) }; this.ball.onKick = p => { if (G.mode !== 'title') G.sound.bounce(p) }; this.g.add(this.ball.g) }
    if (T.data.anchors.arrivals) { this.board = new Arrivals(T.at('arrivals'), T.yaw('arrivals')); this.board.onFlap = p => { if (G.mode !== 'title') G.sound.act('tick', p) }; this.g.add(this.board.g) }
    for (const n of [c.dreel, c.vander, c.fenn, c.nino, c.oort]) n.personality(); c.scooter.pip.personality(); c.dreel.a.act.busy.L = c.dreel.a.act.busy.R = c.vander.a.act.busy.R = c.scooter.pip.a.act.busy.L = c.scooter.pip.a.act.busy.R = c.oort.a.act.busy.L = true
    this.street = new Street(this.game, this); await this.street.load(); this.npcs.push(this.street.early, this.street.presto); this.settle(this.street.early, this.street.presto); this.home = new Home(this, this.game); this.guests = await new Guests(this.game, this).load(); this.guests.begin(bit('fries')); this.npcs.push(...[this.guests.plunk, this.guests.iris]); for (const r of [this.guests.plunk, this.guests.iris]) { this.g.add(r.a.root); col.solids.push(r.solid) } this.folk = await new Folk(this.game, this).load(); this.out = await new Outdoors(this.game, this).load(); this.about = await new Neighbours(this.game, this).load(); this.wakes = new Wakes(this.game, this, [[-54.3, 2.0, 1], [-52.9, 1.5, 1.12], [-51.4, 2.1, 0.94]]); if (T.data.clear) this.sat = new Saturnino(this.game, this); if (T.data.cabin) this.hull = new Hull(this, G); return this
  }
  recall() { restore(this.game, this) }
  /** the house from the lane, for the front of the box */
  /** the first thing anybody sees: number six with one side off it, and everybody in */
  titleShot() {
    const G = this.game, a = innerWidth / innerHeight, k = smooth(0.7, 1.6, a), fov = lerp(60, 41, k), t = Math.tan(rad(fov / 2)), span = lerp(0.97, 0.56, k), D = 6.3 / (t * a * span), off = t * a * D * (1 - span) * 0.94 * k, up = lerp(2.0, 0.1, k) * t * D * 0.1, c = six(-12.55, 0, 6.5)
    G.open.side = { n: V(0, 0, 1), d: c.z, in: six(-11, 0.4, 5.5), low: { y: 2.72, d: 1.6 } }; G.rig.shift = 0
    G.rig.frame(V(c.x + lerp(this.town.data.quiet ? 1.3 : -1.9, 0.6, k) /* on a phone it stands outside the dome: not behind a rib of it */, lerp(6.4, 5.0, k), c.z + D), V(c.x - off, 3.5 + up, c.z), { fov, secs: 0, wide: 0.1 })
    G.ui.least = 0.92
  }
  /** curtain up */
  overture() { const G = this.game; if (G.dir.running('overture')) return; void G.dir.run('overture', overture(G, this, G.diary.fresh)); G.dir.update(0) }
  story() { story(this.game, this); lane(this.game, this); this.home.story(); booth(this.game, this, this.ends); this.guests.meetings(); for (const f of this.street.talks) f(); this.sat?.story() }
  interrupt(n: Npc, also?: Npc) { this.kin.interrupt(n); if (also) this.kin.interrupt(also); this.street.interrupt(n, also) }
  used(s: Spot) { this.street.pal.used(s.id, s.who) }
  arrive() { this.street.pal.arrive() } sent() { this.ends.sent() } landed() { this.ends.landed() }
  leave() { this.folk.leave(); this.guests.leave(); this.street.leave(); this.kin.leave(); super.leave() }
  hushed(n: Npc) { return !!this.game.karts?.race || !!this.game.karts?.twin(n) || this.street.hushed(n) }
  /** at home, with the wall between him and the lane. The window doesn't count */
  get lofty() { return !!this.sat?.in }
  get shutIn() { return !!this.sat?.in || !!this.home?.in && this.game.player.seat?.how !== 'lean' }
  muffled(n: Npc) { if (this.game.open.side) return false; if (this.sat?.in) return n !== this.sat.eve.nino; return this.shutIn && !this.kin.within(n.pos) && n.near > 2.2 && !(n.near < 6 && this.town.autos.get('front6')!.open > 0.5) }
  async drink(v: string) { const G = this.game; G.diary.did('can'); const c = G.bits.get('can')!.clone(); c.scale.setScalar(1.15); const p = this.town.at(v + 'can'); this.town.vendT[v === 'vend1' ? 0 : 1] = 1.6; G.sound.clunk(p); G.player.take(c, 'drink'); await G.wait(1.5) }
  goal() { const k = this.game.karts?.cup?.goal(); if (k) return k; const q = this.game.quest; return q.hummed ? 'Nothing needs doing. Something behind the hatch knows the tune.' : q.done ? 'Dolores is home. She mentioned a round door at the end of the alley.' : q.found === 3 ? 'All of Dolores is in your backpack. Take her back to Nino at Saturnino\u2019s.' : q.met ? `Find Nino\u2019s runaway sourdough (${q.found} of 3). She likes a view, a swing and her programmes.` : 'Nothing much on. Somebody is shouting at a jar in Saturnino\u2019s.' }
  inside() { const s = this.town.at('shop'), y = this.town.yaw('shop'), d = this.game.player.pos.clone().sub(s), x = d.x * Math.cos(y) - d.z * Math.sin(y), z = d.x * Math.sin(y) + d.z * Math.cos(y); return Math.abs(x) < 5.4 && Math.abs(z) < 4.3 }
  wood() { const p = this.game.player.pos; return p.y > 0.7 || this.inside() }
  /** what it's like to live in one of these */ hull: Hull | null = null
  under() { return this.hull && !this.sat?.in && !this.inside() ? this.hull.under(this.game.player.pos) : super.under() } shut(p: THREE.Vector3) { return this.hull && !this.sat?.in ? this.hull.shut(p) : 0 }
  others() { return [this.cast.scooter.pip] }
  movers(): Mover[] { return [{ p: this.cast.scooter.pos, r: 0.5 }, ...(this.out?.movers() ?? []), ...(this.about?.movers() ?? []), ...(this.street?.afoot ?? [])] }
  ignores(n: Npc, p: THREE.Vector3) { const c = this.cast; return n === c.gerald || (n === c.vander && p === c.gerald.pos) }
  asleep(n: Npc) { if (n instanceof Dough && n.state === 'gone') { n.solid.off = true; return true } return false }
  visible(n: Npc, d: number) { if (n.away) return false; const { mum, dad, nib } = this.cast; if (this.game.open.side && (n === mum || n === dad || n === nib)) return true; if (this.sat?.in) { const c = this.cast; return d < (this.game.input.touch ? 0 : 30) && ![c.bench.plunk, c.bench.iris, c.scooter.pip, c.nino, this.street.early, this.guests.plunk, this.guests.iris].includes(n as never) } if (n === this.cast.mum || n === this.cast.dad || n === this.cast.nib || (n === this.street.early && this.street.pal.inside) || ((n === this.guests.plunk || n === this.guests.iris) && this.kin.within(n.pos))) return d < (this.town.indoor(n.pos) ? this.town.reach.value : 62); return n instanceof Dough || d < (this.game.input.touch ? 46 : 62) }
  update(x: Ctx, movers: Mover[]) {
    const G = this.game, c = this.cast, P = G.player, dt = x.dt, bus = this.shuttle
    x.movers = movers.filter(m => m.p !== c.scooter.pos); if (bus.g.visible) { const s = Math.sin(bus.yaw), k = Math.cos(bus.yaw); for (const o of [-2, 0, 2]) x.movers.push({ p: bus.pos.clone().add(V(s * o, 0, k * o)), r: 1.1 }) } c.scooter.update(x); if (c.scooter.bell) { G.sound.ding(c.scooter.pos); this.street.tell({ what: 'bell', at: c.scooter.pos.clone(), tone: 'loud', size: 0.35, reach: 7, heard: true, by: [c.scooter.pip] }) }
    x.movers = movers; this.robots.update(x); this.tram?.update(x); this.ball?.update(x); this.board?.update(dt, G.rig.cam.position); this.whereabouts(dt); bus.update(x); if (bus.blocked > 0.35 && bus.honk <= 0 && bus.g.visible) { bus.honk = 4; G.sound.honk(bus.pos); this.street.tell({ what: 'honk', at: bus.pos.clone(), tone: 'loud', size: 0.6, reach: 16, heard: true }) } bus.honk -= dt
    this.rope.mesh.visible = c.vander.a.root.visible; if (this.rope.mesh.visible) this.rope.set(c.vander.a.bonePos('handR').add(V(0, -0.05, 0)), c.gerald.a.bonePos('neck').add(V(0, 0.05, 0)), 1.9, c.gerald.pos.y)
    this.shopHold -= dt; { const o = c.mum.what === 'door' ? [P.pos, c.dreel.pos, c.mum.pos] : [P.pos, c.dreel.pos]; if (!this.street.early.away && this.street.pal.phase !== 'door') o.push(this.street.early.pos); if (this.shopHold > 0) o.push(this.town.at('shopdoor')); this.town.update(dt, o, G.rig.cam.position, this.town.data.cabin ? this.kin.up() : []) } if (this.town.door.want !== this.lastDoor) { this.lastDoor = this.town.door.want; G.sound.door(this.town.at('shopdoor')) }
    this.gear.update(dt, P.pos, G.rig.cam.position); this.street.update(x, movers); this.ends.update(dt); this.benchLife(dt); this.kin.update(x); this.hull?.update(dt); this.guests.update(dt); this.home.update(dt); this.folk.update(dt); this.out.update(dt, x); this.about?.update(dt, x); this.wakes?.update(dt); this.sat?.update(dt, x)
  }
  /** the sign for whichever street you've actually turned up in */
  get card(): [string, string] { this.on = this.streets.which(this.game.player.pos); this.cards[this.on] = this.game.time; return this.on ? [this.title, this.sub] : ['Perigee Parade', 'Shops, shuttle, one pizza'] }
  /** one street or the other: say so, the first time in a while */
  private whereabouts(dt: number) {
    const G = this.game, now = this.streets.which(G.player.pos), t = G.time; if (now === this.on || G.mode !== 'play' || this.shutIn || this.sat?.in) { this.onT = 0; return } if ((this.onT += dt) < 0.9) return
    this.cards[this.on] = t; this.on = now; this.onT = 0; if (t - this.cards[now] < 100) return; this.cards[now] = t; if (now) G.ui.placeCard(this.title, 'Where everybody lives'); else G.ui.placeCard('Perigee Parade', 'Shops, shuttle, one pizza')
  }
  /** what Plunk and Iris get up to when nobody has started a conversation */
  private benchLife(dt: number) {
    const G = this.game, B = this.cast.bench, P = B.plunk.perf!, I = B.iris.perf!, d = B.plunk.near; if (d > 26 && this.boxDone) { this.boxDone = false; this.lid(true); this.box.position.copy(this.boxHome); this.box.rotation.y = this.town.yaw('bench1') - 0.25 }
    if (G.mode !== 'play' || G.dir.busy || B.plunk.away || B.plunk.talking || B.plunk.hold || !P.free) return; const me = G.player, seen = () => me.a.bonePos('head').add(V(0, 0.15, 0))
    // you've seen the box. He's seen you see the box
    if (!this.boxDone && d < 5.2 && Math.cos(Math.atan2(me.pos.x - B.plunk.pos.x, me.pos.z - B.plunk.pos.z) - B.plunk.yaw) > 0.1) { this.boxDone = true; void G.dir.run('box', guiltyPlunk(G.stage, P, seen, this.box, this.boxHid, { side: -1, quiet: this.boxSeen, shut: () => { this.lid(false); G.sound.act('clap', this.box.position) } })); this.boxSeen = true; this.benchT = 12; return }
    if (d > 15) return; this.benchT -= dt; if (this.benchT > 0) return; this.benchT = 20 + Math.random() * 22; const n = this.benchN++ % 3; void G.dir.run('bench', n === 0 ? sideEye(G.stage, P, I) : n === 1 ? oldStory(G.stage, P, I) : yawns(G.stage, d < 4.5 && me.vel.length() < 0.2 && !me.seated ? [P, I, me.perf] : [P, I]))
  }
  get air() { return this.sat?.in ? this.sat.up.air : this.town.air }
  mix() { const s = this.sat, room = s?.room(); if (s?.in) return { music: s.eve.mid(-3.68, -2.17, 1), inside: true, open: 1, engine: { p: s.up.c, v: 0 }, hum: null, awake: false, water: null, room }; const T = this.town, e = this.game.player.pos, b = this.shuttle, t = this.tram, near = (p: THREE.Vector3, v: number) => v / (1 + p.distanceToSquared(e) * 0.02), tram = !!t && near(t.g.position, t.sound) > near(b.pos, b.sound); return { music: T.at('jukebox'), inside: this.inside(), open: T.door.open, engine: tram ? { p: t!.g.position, v: t!.sound } : { p: b.pos, v: b.sound }, hum: T.at('hatch'), awake: this.game.quest.done, water: null, room, air: this.hull && !this.inside() ? this.hull.air() : undefined } }
}
