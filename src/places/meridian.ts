import * as THREE from 'three'
import { dress, loadGLB, track } from '../core/assets'
import { clamp, damp, rnd, wrap } from '../core/math'
import { Actor } from '../characters/actor'
import { CARDS } from '../characters/cast'
import { Card, Ctx, Npc, Path } from '../characters/npc'
import { evening } from '../gameplay/meridian'
import { House, Resident, Seat } from '../life/resident'
import { Nav } from '../life/nav'
import { casts } from '../render/shadow'
import { U } from '../render/shared'
import { Block, LATE } from '../world/block'
import { Line } from '../world/gear'
import { Lift } from '../world/lift'
import { Sweeper, voice, Voice } from '../world/robots'
import { Mover, Place } from './place'

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z)
export const OPERATOR: Card = { id: 'operator', name: 'Operator', colour: '#e8a33c', voice: 330, wave: 'square', face: [0.30, 0.34] }
export const BUILDING: Card = { id: 'building', name: 'The Building', colour: '#5fb7b0', voice: 175, wave: 'triangle', face: [0, 0.3] }
/** the voice in the booth: a horn, one eye, and opinions about your posture */
class Operator extends Npc<Actor> {
  constructor() { super(OPERATOR, new Actor(), 0.3, 1.4); this.solid.off = true; this.headH = 0.5; this.barks = ['Mind the tube.', 'Next! There is no next.', 'Arms in. Hopes up.']; this.barkRange = 5 }
  live(c: Ctx) { const B = this.a.bones, t = c.t; const y = clamp(wrap(Math.atan2(c.player.x - this.pos.x, c.player.z - this.pos.z) - this.yaw), -1.2, 1.2), k = this.near < 6 || this.talking ? 1 : 0; B.head.rotation.y = damp(B.head.rotation.y, k ? y * (this.talking ? 0.3 : 1) : Math.sin(t * 0.5) * 0.7, 5, c.dt); B.head.rotation.x = Math.sin(t * 1.3) * 0.05; if (B.horn) { const s = 1 + (this.a.talking > 0 ? Math.sin(t * 26) * 0.09 : 0); B.horn.scale.set(s, 1, s) } }
  protected gazeAt() {}
}
type Zone = 'lobby' | 'hall' | 'apt' | 'bridge' | 'wash' | 'court' | 'city' | 'foren' | 'after' | 'sky' | 'neigh'

/** Two residential blocks and the glass bridge between them, some time after eleven. */
export class Meridian extends Place {
  readonly id = 'meridian'; readonly title = 'Meridian Towers'; readonly sub = 'Forenoon House, eleven-ish at night'
  declare town: Block; lift!: Lift; nav!: Nav; house!: House; bits!: Map<string, THREE.Object3D>; crumb = new Sweeper(); op = new Operator(); building!: Voice; flat8!: Voice; slides = 0; chute!: THREE.Vector3[]; /** whether you've been let in to somebody's flat */ guest = new Set<string>()
  who!: Record<'zib' | 'obb' | 'vesper' | 'tam' | 'lune' | 'dot' | 'colonel' | 'fig' | 'wren', Resident>; private signs: { m: THREE.Mesh; at: number }[] = []; private sign = document.createElement('canvas'); private signT!: THREE.CanvasTexture; private said = ''; private belt!: THREE.Object3D; private beltZ = 0; private drums: THREE.Object3D[] = []; private caps: { o: THREE.Object3D; l: Line; s: number; v: number; wait: number }[] = []; private warm = 0; private inLift = false; private zones = ''; post = 0; hush = 0
  start() { return { p: this.town.at('spawn'), yaw: this.town.yaw('spawn') } }
  async build() {
    const G = this.game, P = G.player, T = (this.town = new Block()), quiet = () => G.mode === 'title' || G.place !== this; await T.load('meridian'); this.g.add(T.g); const col = T.col, Y8 = T.data.floors8 as number
    this.nav = new Nav(col, [-17, -43, 34, 60], [0, T.data.floor1, Y8], t => !!t?.startsWith('gate')); this.lift = new Lift(T); this.lift.onArrive = k => { if (quiet()) return; G.sound.ding(T.at('stop' + k)); if (this.lift.inside(G.player.pos)) this.announce(k) }; T.onDoor = p => { if (!quiet() && p.distanceTo(G.player.pos) < 14) G.sound.door(p) }
    const N = (this.bits = dress(await track(loadGLB('towerbits.glb')), 'world')); for (const o of N.values()) if (o.parent) o.position.set(0, 0, 0)
    const mk = (n: keyof Meridian['who'], r: number, h: number, o: ConstructorParameters<typeof Resident>[3]) => new Resident(CARDS[n], r, h, o)
    const w = (this.who = { zib: mk('zib', 0.22, 1.25, { size: 0.80, pad: 0.06, pace: 1.7, headH: 1.0, hello: 'wave' }), obb: mk('obb', 0.42, 2.05, { size: 1.5, pad: 0.16, pace: 0.95, headH: 1.7 }), vesper: mk('vesper', 0.25, 1.55, { size: 1, pad: 0.07, pace: 1.25, headH: 1.3 }), tam: mk('tam', 0.26, 1.7, { size: 1.08, pad: 0.075, pace: 1.45, headH: 1.4, hello: 'wave' }), lune: mk('lune', 0.28, 1.85, { size: 1.15, pad: 0.08, pace: 1.0, headH: 1.55 }), dot: mk('dot', 0.18, 1.0, { size: 0.62, pad: 0.05, pace: 1.5, headH: 0.75, hello: 'bigwave' }), colonel: mk('colonel', 0.34, 1.95, { size: 1.25, pad: 0.11, pace: 1.25, headH: 1.55 }), fig: mk('fig', 0.30, 1.75, { size: 1.05, pad: 0.09, pace: 1.3, headH: 1.4, hello: 'wave' }), wren: mk('wren', 0.27, 1.85, { size: 1.12, pad: 0.075, pace: 1.6, headH: 1.55 }) })
    const all = Object.values(w); await Promise.all([...all.map(r => r.load()), this.crumb.load(), this.op.load()])
    // --- where people sit
    const seats = new Map<string, Seat>(), seat = (id: string, a: string, side = 0, out = 0.62, dy = 0) => { const p = T.at(a), y = T.yaw(a), f = T.facing(a), l = V(Math.cos(y), 0, -Math.sin(y)); p.addScaledVector(l, side); const fl = col.floor(p.clone().addScaledVector(f, out).setY(p.y + 0.1), 0.3, 0.05), h = p.y - fl + dy; p.y = fl; seats.set(id, { id, p, yaw: y, h, front: p.clone().addScaledVector(f, out), by: null }) }
    seat('teenA', 'teenA'); seat('teenB', 'teenB'); seat('lobby', 'lobbyseat'); seat('benchL', 'lobbybench', 0.95); seat('benchR', 'lobbybench', 0.08); seat('hall', 'hallseat'); seat('alcove', 'alcove'); seat('spindle', 'spindle'); seat('wash', 'washseat'); seat('sofa', 'sofaseat'); seat('sofaZ', 'zibsofa'); seat('sofaV', 'vessofa'); seat('zibbed', 'zibbed', 0, 0.75)
    this.house = { T, nav: this.nav, lift: this.lift, seats, folk: [], you: () => G.player.pos, beside: r => { const y = P.yaw, p = P.pos, s = Math.sign((r.pos.x - p.x) * Math.cos(y) - (r.pos.z - p.z) * Math.sin(y)) || 1; for (const k of [s, -s]) { const q = V(p.x + Math.cos(y) * k * 0.95 + Math.sin(y) * 0.25, p.y, p.z - Math.sin(y) * k * 0.95 + Math.cos(y) * 0.25); if (this.nav.free(q) && this.nav.clear(p, q, 0)) return q } return null }, sound: (k, p) => { if (!quiet() && p.distanceTo(G.player.pos) < 18) { if (k === 'press') G.sound.pop(); else G.sound.act(k, p) } }, line: (r, s, e, k) => { const near = r.a.root.visible && r.near < 13 && !quiet(); if (near && !(this.hush > 0)) return G.stage.line(r.perf!, s, e, k); return 0.4 + s.length * 0.03 },
      shortcut: (r, you) => (r.level === 2 && r.pos.z < -30 && (G.player.sliding || (you.y < 2 && you.z < -12)) ? r.slide(this.chute, V(3.1, Y8, -35.67), V(8.4, 0, -26.6)) : null) }
    for (const r of all) r.join(this.house); this.npcs = [...all, this.crumb, this.op]; this.settle(...this.npcs)
    { const p = T.at('operator'); this.op.put(p.x, p.y, p.z, T.yaw('operator')) } this.building = voice('building', 'The Building', BUILDING.voice, () => T.at('terminal').add(V(0, 0.6, 0)), 'triangle'); this.flat8 = voice('flat', '805', 60, () => T.at('bell805'), 'sine')
    Object.assign(this.crumb.card, { name: 'Dustin' }); this.crumb.barks = ['Dustin. As in dust. As in in.', 'Someone has been eating stars again.', 'You are standing on my favourite tile.', 'The night shift is a state of mind. And a contract.', 'Bzzt. Glitter. My nemesis.']; const R = (a: number[]) => a; this.crumb.start(new Path([R([-1.4, 3.6]), R([1.8, 1.2]), R([4.2, -2.2]), R([5.0, -6.0]), R([2.4, -9.2]), R([-0.6, -10.2]), R([-1.4, -7.0]), R([-3.4, -3.2]), R([-4.4, 0.6]), R([-4.6, 4.2])], true).clear(col, 0.5), 4); this.crumb.stops = [{ s: 7, secs: 2.6, what: 'dust' }, { s: 19, secs: 3, what: 'dust' }, { s: 27, secs: 2, what: 'dust' }]
    // --- everything that moves by itself
    this.belt = T.nodes.get('belt')!; this.beltZ = this.belt.position.z; for (let i = 0; i < 11; i++) { const o = T.nodes.get('wash' + i); if (o) this.drums.push(o) }
    this.chute = (T.data.chute as number[][]).map(q => V(q[0], q[1], q[2])); const caps = dress(await track(loadGLB('gear.glb')), 'world'); ['post0', 'post1'].forEach((k, i) => { const o = caps.get('cap' + i)!.clone(); o.scale.setScalar(0.8); this.g.add(o); this.caps.push({ o, l: new Line((T.data.tubes[k] as number[][]).map(q => V(q[0], q[1], q[2]))), s: 0, v: 0, wait: 3 + i * 4 }) })
    this.sign.width = 128; this.sign.height = 56; this.signT = new THREE.CanvasTexture(this.sign); this.signT.colorSpace = THREE.NoColorSpace; const sm = new THREE.MeshBasicMaterial({ map: this.signT }), f = this.lift.f; this.lift.stops.forEach((y, k) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.27), sm); m.position.copy(this.lift.c).addScaledVector(f, k === 2 ? 2.28 : 1.95).setY(y + (k === 2 ? 2.46 : 2.44)); m.rotation.y = Math.atan2(f.x, f.z); this.g.add(m); this.signs.push({ m, at: k }) }); { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.22), sm); m.position.set(0, 2.36, 1.18); m.rotation.y = Math.PI; this.lift && T.cabin.add(m) }
    T.g.updateMatrixWorld(true); LATE.value = 0.62; evening(G, this); return this
  }
  item(n: string) { const o = this.bits.get(n)!.clone(); casts(o); return o }
  story() { this.words() } words: () => void = () => {}; goal: () => string = () => ''
  arrive() { this.warm = 0; this.game.diary.did('towers') }
  leave() { this.game.player.a.warm = 0; this.game.player.box = null; this.game.rig.orbit = null; LATE.value = 0; this.game.dir.cancel() }
  /** it does like to be asked */
  announce(k: number) { const S = [['Ground floor. Lobby, post, buns.', 'Down is just up, done politely.'], ['Gallery level. One hundred to one-oh-four. Mostly slippers.'], ['Floor eight. Mind the gap. There is no gap. I\u2019m proud of that.', 'Floor eight. We stop being cross about noise at ten.']][k]; const v = voice('lift', 'Lift', BUILDING.voice, () => this.lift.c.clone().setY(this.lift.y + 1.9), 'triangle'); this.game.bark(v.npc, S[Math.floor(rnd(S.length))], 3.4) }
  others() { return [] }
  asleep() { return false }
  ignores(n: Npc, p: THREE.Vector3) { return n === this.who.dot ? p === this.who.lune.pos : false }
  private open(y: number) { return y > 3.4 && y < 27 }
  visible(n: Npc, d: number) { if (n instanceof Resident && n.away) return false; const y = this.game.player.pos.y, dy = Math.abs(n.pos.y - y); return dy < 3.6 ? d < 44 : (this.open(y) || (y > 27 && this.game.player.pos.z < -5.6)) && d < 40 }
  inside() { return false }
  wood() { return this.game.player.pos.y > 27 }
  movers(): Mover[] { return [] }
  mix() { const T = this.town, p = this.game.player.pos; return { music: p.y < 8 ? T.at('kettle') : null, inside: false, open: 0.35, engine: { p: this.lift.c.clone().setY(this.lift.y), v: this.lift.state === 'moving' ? 0.35 + Math.abs(this.lift.v) * 0.12 : 0 }, hum: T.at('door805'), awake: this.hum805 > 0, water: T.at('fountain') } } hum805 = 0
  /** only the rooms somebody could see from here */
  private view() {
    const c = this.game.rig.cam.position, p = this.game.player.pos, s = new Set<Zone>(['city', 'neigh', 'sky', 'after']), L = this.lift, T = this.town, add = (...z: Zone[]) => z.forEach(q => s.add(q)); const riding = L.inside(p) || (c.y > 10 && c.y < 26.5)
    if (riding) { add('foren', 'bridge'); if (Math.min(c.y, p.y) < 13) add('lobby', 'court'); if (Math.max(c.y, p.y) > 19) add('hall'); if (p.y > 13) add('court') }
    else if (p.y < 14) { add('lobby', 'court', 'foren'); if (p.z < -11 || c.z < -12) add('bridge') }
    else { add('hall', 'bridge', 'foren'); if (p.z > -5.2 && (T.indoor(p) || T.indoor(c) || T.autos.get('front802')!.open > 0.02)) add('apt'); if (p.z < -5.6) add('court', 'foren'); if (p.z < -14 || c.z < -14) add('wash'); if (p.z < -33.4 && c.z < -33.4) { s.delete('hall'); s.delete('foren') } if (T.indoor(p) && p.z > -4) { if (T.autos.get('front802')!.open < 0.02) s.delete('bridge') } }
    const k = [...s].sort().join(); if (k !== this.zones) { this.zones = k; T.show(s) }
  }
  update(x: Ctx, _m: Mover[]) {
    const G = this.game, P = G.player, L = this.lift, T = this.town, dt = x.dt, me = this.you; this.hush = Math.max(0, this.hush - dt); this.hum805 = Math.max(0, this.hum805 - dt)
    // --- the lift, and anybody on its threshold
    const inside = !P.sliding && L.inside(P.pos); if (inside !== this.inLift) { this.inLift = inside; if (inside) L.riders.add(me); else L.leave(me) }
    const sill = (p: THREE.Vector3) => { const dx = p.x - L.c.x, dz = p.z - L.c.z, a = dx * L.f.x + dz * L.f.z, b = Math.abs(dx * L.f.z - dz * L.f.x); return Math.abs(p.y - L.y) < 0.8 && a > 0.95 && a < 2.5 && b < 0.85 }; P.box = inside && L.state === 'moving' ? { x: L.c.x, z: L.c.z, r: 1.12, y: L.y } : null; L.update(dt, sill(P.pos) || this.house.folk.some(r => !r.away && r.riding && sill(r.pos)))
    if (P.box) P.box.y = L.y; const out = inside && L.state === 'moving' && !G.rig.scope; const low = L.y < (this.low ? 7.2 : 6.6); this.eye.set(L.c.x, L.y, L.c.z); if (out !== !!G.rig.orbit || (out && low !== this.low)) { this.low = low; if (out && low) G.rig.watch(this.eye, V(-7.5, 1.3, -10.0)); else if (out) G.rig.attach(this.eye, Math.atan2(L.f.x, L.f.z) - Math.PI * 0.40, 4.7); else { G.rig.orbit = null; const y = Math.atan2(L.f.x, L.f.z); P.yaw = y; G.rig.snap(P.pos, y + Math.PI + 0.42) } }
    const l = L.going ? (L.going > 0 ? '\u25B2' : '\u25BC') : '', s = l + L.label(); if (s !== this.said) { this.said = s; const g = this.sign.getContext('2d')!; g.fillStyle = '#17262b'; g.fillRect(0, 0, 128, 56); g.fillStyle = '#ffb648'; g.textBaseline = 'middle'; g.textAlign = 'center'; g.font = '700 40px "Lilita One", "Arial Black", sans-serif'; g.fillText(L.label(), 72, 30); if (l) { g.beginPath(); const u = L.going > 0 ? 1 : -1; g.moveTo(26, 28 - 12 * u); g.lineTo(38, 28 + 9 * u); g.lineTo(14, 28 + 9 * u); g.fill() } this.signT.needsUpdate = true }
    // --- doors. Zib and Obb's is always open, once you've been asked in. The others are other people's
    for (const s of T.col.solids) if (s.t === 'gate802') s.off = T.autos.get('front802')!.open > 0.55; T.autos.get('front802')!.locked = this.q.step < 2 && P.pos.z < 1.1
    T.update(dt, [P.pos, ...this.house.folk.filter(r => !r.away && !r.seated).map(r => r.pos)], G.rig.cam.position); this.view()
    // --- the moving walkway
    const B = T.data.belt as number[], v = 1.15; this.belt.position.z = this.beltZ - ((x.t * v) % 0.4); this.belt.updateMatrix(); const on = (p: THREE.Vector3) => p.y > 27.5 && p.x > B[0] && p.x < B[1] && p.z > B[2] && p.z < B[3]; if (P.grounded && !P.seat && on(P.pos)) P.pos.z -= v * dt; for (const r of this.house.folk) if (!r.away && on(r.pos)) r.pos.z -= v * dt
    this.drums.forEach((o, i) => { if (i !== 4 || !this.done4) o.rotation.z = x.t * (i % 3 === 1 ? -2.2 : 2.6) * (0.6 + 0.4 * Math.sin(x.t * 0.23 + i)) }); for (const c of this.caps) { c.wait -= dt; if (c.wait > 0) { c.o.visible = false; continue } c.o.visible = true; c.v = Math.min(5, c.v + dt * 5); c.s += c.v * dt; const u = c.l.len - Math.min(c.l.len, c.s), p = c.l.at(u), q = c.l.at(Math.max(0, u - 0.15)); c.o.position.copy(p); c.o.lookAt(q); if (c.s >= c.l.len) { c.wait = rnd(9, 26); c.s = c.v = 0; this.post++; if (G.mode !== 'title') G.sound.thoomp(p) } }
    // --- it's warm upstairs too
    this.warm = damp(this.warm, P.pos.y > 3.4 ? (P.pos.z < -5.6 && P.pos.z > -33 ? 0.24 : T.indoor(P.pos) ? 0.42 : 0.34) : 0, 4, dt); P.a.warm = this.warm; for (const r of this.house.folk) if (!r.away) r.a.warm = r.pos.y > 3.4 ? (r.pos.z < -5.6 && r.pos.z > -33 ? 0.24 : 0.38) : 0; U.uSoft.value = 1; this.tick(dt)
  }
  /** how the evening is going */ q = { step: 0, chutes: 0, stayed: false, hummed: 0 }
  /** things to notice, every so often */ tick: (dt: number) => void = () => {}
  /** the hour moves on */
  later() { LATE.value = 0.8 }
  /** lie down, face up, and that's the end of the day */
  sleep(r: Resident) { const b = this.town.at('zibbed'); r.day.cancel(); if (r.seat) { r.seat.by = null; r.seat = null } r.rest(b.clone().add(V(0, 0.03, -0.16)), Math.PI); r.perf!.free = false; r.perf!.feel('relaxed', 0.3); r.perf!.look(null) }
  bun() { const g = new THREE.Group(), o = this.item('toy'); o.scale.set(0.62, 0.42, 0.62); g.add(o); return g }
  /** where the lift is, for watching it from outside */ private low = true; private eye = V()
  /** machine four has finished */ done4 = false
  private you = { pos: V(), hoist: (dy: number) => { this.game.player.hoist(dy); this.game.rig.hoist(dy) } }
}
