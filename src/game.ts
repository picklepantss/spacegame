import * as THREE from 'three'
import { dress, loadGLB, progress, track } from './core/assets'
import { Sound } from './core/audio'
import { Input } from './core/input'
import { clamp, damp, rad, rnd, sat, smooth, wrap } from './core/math'
import { Bench, CARDS, Dough, Dreel, Fenn, Gerald, Nino, Oort, Rope, Vander } from './characters/cast'
import type { Mouth } from './characters/face'
import { Ctx, Npc, Path } from './characters/npc'
import { Rig } from './gameplay/camera'
import { Player } from './gameplay/player'
import { Quest, story } from './gameplay/story'
import { casts, Shadow } from './render/shadow'
import { U } from './render/shared'
import { UI } from './ui/ui'
import { Gear } from './world/gear'
import { Space, SPACE } from './world/space'
import { Town } from './world/town'
import { Crew } from './world/crew'
import { Robots } from './world/robots'
import { circuit, Scooter, Shuttle } from './world/traffic'

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), FACE = 3 // portrait layer
export interface Spot { id: string; who?: Npc; kind: string; verb: string; r: number; at: () => THREE.Vector3; act: () => unknown; on?: () => boolean; tall?: boolean }
type Mode = 'title' | 'play' | 'talk' | 'scope' | 'pause'

export class Game {
  ui = new UI(); sound = new Sound(); input!: Input; r!: THREE.WebGLRenderer; scene = new THREE.Scene(); town = new Town(); space = new Space(); gear = new Gear(); robots = new Robots(); player!: Player; rig!: Rig; shadow!: Shadow
  cast!: { bench: Bench; dreel: Dreel; vander: Vander; gerald: Gerald; fenn: Fenn; nino: Nino; oort: Oort; dough: Dough[]; scooter: Scooter }; shuttle!: Shuttle; private rope = new Rope(); private bits!: Map<string, THREE.Object3D>; npcs: Npc[] = []
  mode: Mode = 'title'; private before: Mode = 'play'; private spots: Spot[] = []; private near: Spot | null = null; private cool = 0; quest: Quest = { met: false, found: 0, done: false, hummed: false, bits: [false, false, false] }; settings = { sound: true, sens: 1, invert: false, quality: 'Auto' }
  private face3 = new THREE.PerspectiveCamera(22, 1, 0.1, 30); private speaker: Npc | null = null; private lastSpeaker: Npc | null = null; private w = 1; private h = 1; private scale = 1; private maxScale = 1; private ft = 16; private ftN = 0; time = 0; counterTop = 1.24; private flick = 0; private lastDoor = 0; private far: { o: THREE.Object3D; p: THREE.Vector3 }[] = []; private timers: { t: number; ok: () => void }[] = []; private loose: { o: THREE.Object3D; v: THREE.Vector3; t: number; spin: number }[] = []; private dragHint = false; manual = false

  async boot() {
    THREE.ColorManagement.enabled = false; progress.on = p => this.ui.loading(p * 0.98); this.ui.loading(0)
    const touch = matchMedia('(pointer: coarse)').matches; const r = (this.r = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' })); r.outputColorSpace = THREE.LinearSRGBColorSpace; r.autoClear = false; r.info.autoReset = false; r.setClearColor(SPACE); document.body.prepend(r.domElement); r.domElement.tabIndex = -1
    this.input = new Input(r.domElement, this.ui.touchEls); this.ui.input = this.input; this.ui.sound = this.sound; this.input.touch = touch; this.ui.setTouch(touch); this.input.onTouch = () => this.ui.setTouch(this.input.touch)
    try { Object.assign(this.settings, JSON.parse(localStorage.getItem('perigee') ?? '{}')) } catch { /* storage may be blocked */ } this.apply()
    this.maxScale = Math.min(devicePixelRatio || 1, touch ? 1.75 : 2); this.scale = this.settings.quality === 'Low' ? Math.min(1, this.maxScale) : Math.min(this.maxScale, 1.5)
    const bits = track(loadGLB('bits.glb')), mov = track(loadGLB('movers.glb')); await Promise.all([this.town.load(), this.space.load()]); this.bits = dress(await bits, 'world'); const mv = dress(await mov, 'world'); this.scene.add(this.town.g, this.space.g); const col = this.town.col, T = this.town; await this.gear.load(T); this.scene.add(this.gear.g); this.gear.onThoomp = p => { if (this.mode !== 'title') this.sound.thoomp(p) }
    for (const [k, o] of T.nodes) if (/^town_/.test(k)) { const m = o as THREE.Mesh; m.geometry.computeBoundingSphere(); const h = m.children.find(c => c.name === 'hull'); if (h) this.far.push({ o: h, p: m.geometry.boundingSphere!.center.clone().add(m.position) }) }
    this.shadow = new Shadow(touch ? 1024 : 2048, 13); this.rig = new Rig(col); this.player = await new Player(col).load(); this.scene.add(this.player.a.root)
    // --- everybody else
    const bit = (n: string) => { const o = this.bits.get(n)!.clone(); o.position.set(0, 0, 0); casts(o); return o }, fries = bit('fries'), disc = bit('disc'), b1 = T.at('bench1'), vander = new Vander(), dough = [new Dough(0), new Dough(1), new Dough(2)], road = T.data.road as number[][]
    const bench = new Bench(b1, T.yaw('bench1'), b1.y, fries, bit('fry')), c = (this.cast = { bench, dreel: new Dreel(), vander, gerald: new Gerald(vander), fenn: new Fenn(), nino: new Nino(disc), oort: new Oort(), dough, scooter: new Scooter(new Path(circuit(road, 5, 31, 1.45, 4.3), true), mv.get('scooterpink')!) })
    this.npcs = [bench.plunk, bench.iris, c.dreel, c.vander, c.gerald, c.fenn, c.nino, c.oort, ...dough]
    await Promise.all([bench.load(col.ground(b1.x, b1.z)), c.scooter.load(), ...this.npcs.slice(2).map(n => n.load())])
    c.dreel.start(new Path([[-4.0, 3.6], [-3.7, 0], [-3.8, -4], [-3.7, -10], [-3.4, -14], [-2.2, -18.5], [-0.6, -23.2], [2.2, -27.4], [5.6, -31.2], [9.6, -34.2], [13.2, -35.6]]).clear(col, 0.42), 9); c.dreel.stops = [{ s: 4, secs: 3.6, what: 'sigh' }, { s: 15, secs: 5, what: 'peek' }, { s: 26, secs: 3.6, what: 'sigh' }, { s: 38, secs: 4, what: 'peek' }]
    c.vander.start(new Path([[4.1, 5.0], [4.0, 0.2], [5.2, -1.6], [9, -0.7], [13.5, -0.9], [17.2, -0.6], [19.2, 1.8], [19.0, 6], [17.0, 10.6], [13.2, 13.2], [9.6, 13.2], [7.2, 12.0], [5.4, 9.8]], true).clear(col, 0.5), 7)
    const st = T.at('busstop'), sf = T.facing('busstop'); c.fenn.home = T.yaw('busstop'); c.fenn.put(st.x - sf.x * 0.35 - 1.0, st.y, st.z - sf.z * 0.35, c.fenn.home); const n = T.at('nino'); c.nino.home = T.yaw('nino'); c.nino.put(n.x, n.y, n.z, c.nino.home)
    const ob = T.at('balcony2'), of = T.facing('balcony2'), oy = T.yaw('balcony2'); c.oort.put(ob.x + of.x * 0.88 - Math.cos(oy) * 0.35, ob.y + 0.50, ob.z + of.z * 0.88 + Math.sin(oy) * 0.35, oy)
    const lk = T.at('deckbench'), ly = T.yaw('deckbench'); dough[0].home = ly; dough[0].solid.off = true; dough[0].still = true; dough[0].put(lk.x - Math.cos(ly) * 0.55, lk.y, lk.z + Math.sin(ly) * 0.55, ly)
    const seat = T.nodes.get('swingseat')!, sw = (d: Dough) => { d.pos.copy(seat.localToWorld(V(0, -1.98, 0))); d.a.root.rotation.x = T.swing.a; d.home = T.yaw('swing') }; dough[1].mount = sw; dough[1].still = true; dough[1].solid.off = true; sw(dough[1]); const cc = T.at('couch'), cy = T.yaw('couch'); dough[2].home = cy; dough[2].still = true; dough[2].solid.off = true; dough[2].put(cc.x + Math.cos(cy) * 0.38, cc.y, cc.z - Math.sin(cy) * 0.38, cy)
    for (const x of [...this.npcs, c.scooter.pip]) { this.scene.add(x.a.root); if (!x.solid.off) col.solids.push(x.solid) } this.scene.add(fries, disc, this.rope.mesh, c.scooter.g); col.solids.push(c.scooter.solid)
    await this.robots.load(T); this.scene.add(this.robots.g); this.robots.onDing = p => { if (this.mode !== 'title') this.sound.ding(p) }; for (const b of [this.robots.crumb, this.robots.sprout]) { this.npcs.push(b); this.scene.add(b.a.root); col.solids.push(b.solid) } const crew = await new Crew(this.robots.bubbles).load()
    this.shuttle = new Shuttle(new Path([[60, -34.7], [44, -34.6], ...circuit(road, 2, road.length - 3, 1.5, 4.25), [44, -31.6], [60, -31.4], [66, -33]], true), mv.get('shuttle')!, T, T.at('busstop'), crew); { const w = mv.get('shuttle_glass') as THREE.Mesh; w.material = (T.nodes.get('bubbles') as THREE.Mesh).material; w.position.set(0, 0, 0); mv.get('shuttle')!.add(w) } for (let i = 0; i < 4; i++) { const o = this.robots.item('paperplane'); o.visible = false; this.scene.add(o); crew.planes.push({ o, v: V(), t: 0 }) } crew.onChat = (h, w, p) => { if (this.mode !== 'title') this.sound.chat(h, w, p) }; this.scene.add(this.shuttle.g); col.solids.push(this.shuttle.solid); c.fenn.bus = this.shuttle.pos
    { const P = this.shuttle.path; let best = 1e9; for (let s = P.len * 0.5; s < P.len; s += 0.5) { const q = P.at(s), d = Math.hypot(q.x - 3.4, q.z + 17.5); if (d < best) { best = d; this.shuttle.s = s } } this.shuttle.yaw = Math.PI }
    c.scooter.s = 66; story(this); this.wire(); this.resize(); addEventListener('resize', () => this.resize()); this.player.place(V(-0.15, 0.2, 4.2), 0.12); this.rig.snap(this.player.pos, 0); this.rig.shift = this.rig.portrait ? 0 : -1.25
    for (let i = 0; i < 40; i++) this.step(0.033); this.r.compile(this.scene, this.rig.cam); this.render(); this.ui.loading(1); this.ui.mode('title'); this.ui.showTitle(() => this.begin()); await this.ui.dark(false); let last = performance.now()
    const loop = (t: number) => { requestAnimationFrame(loop); if (this.manual) return; const ms = t - last; last = t; if (document.hidden) return; this.pace(ms); this.step(clamp(ms / 1000, 0.001, 0.05)); this.render() }; requestAnimationFrame(loop)
  }
  private wire() {
    const I = this.input, pl = this.player; I.onPause = () => this.pause(); I.onLockLost = () => { if (this.mode === 'play') this.pause() }; this.ui.onPause(() => this.pause()); document.addEventListener('visibilitychange', () => { this.sound.suspend(document.hidden); if (document.hidden && this.mode === 'play') this.pause() })
    pl.a.onStep = h => this.sound.step(h, this.onWood()); pl.onLand = v => this.sound.land(v); pl.onJump = () => this.sound.jump()
    addEventListener('keydown', e => { if (this.mode === 'talk' && !e.repeat && ['KeyE', 'Space', 'Enter'].includes(e.code)) { this.ui.press(); this.input.clear() } })
  }
  private onWood() { const p = this.player.pos; return p.y > 0.7 || this.inside() }
  inside() { const s = this.town.at('shop'), y = this.town.yaw('shop'), d = this.player.pos.clone().sub(s), x = d.x * Math.cos(y) - d.z * Math.sin(y), z = d.x * Math.sin(y) + d.z * Math.cos(y); return Math.abs(x) < 5.4 && Math.abs(z) < 4.3 }
  private begin() {
    this.sound.start(); this.sound.pop(); this.mode = 'play'; this.ui.mode('play'); this.rig.shift = 0; this.input.clear(); this.input.lock(); this.player.a.hop(); const y0 = this.player.yaw, t0 = this.time; const turn = () => { const k = smooth(0, 0.7, this.time - t0); if (this.player.vel.length() < 0.4) this.player.yaw = y0 + (Math.PI - y0) * k; if (k < 1) requestAnimationFrame(turn) }; turn()
    setTimeout(() => this.ui.placeCard('Perigee Lane', 'Saturday, probably'), 900)
  }
  private apply() { const s = this.settings; this.sound.mute(!s.sound); this.input.sens = s.sens; this.input.invert = s.invert; if (s.quality === 'Low') this.scale = Math.min(1, this.maxScale); if (s.quality === 'High') this.scale = this.maxScale; if (this.r) this.resize(); try { localStorage.setItem('perigee', JSON.stringify(s)) } catch { /* fine */ } }
  pause() {
    if (this.mode === 'title') return; if (this.mode === 'scope') return this.leaveScope(); if (this.mode === 'pause') { this.ui.hideMenu(); this.mode = this.before; this.ui.mode(this.mode); this.input.free = this.mode !== 'play'; this.input.clear(); if (this.mode === 'play') this.input.lock(); return }
    if (this.mode === 'talk') return; this.before = this.mode; this.mode = 'pause'; this.ui.mode('pause'); this.input.free = true; this.input.unlock(); this.ui.setPrompt(null); this.ui.showMenu({ resume: () => this.pause(), unstick: () => { this.player.seat = null; this.player.a.sit = 0; this.player.place(V(-0.15, 0.2, 4.2), Math.PI); this.rig.snap(this.player.pos, 0) }, settings: this.settings, change: () => this.apply() }, this.goal())
  }
  goal() { const q = this.quest; return q.hummed ? 'Nothing needs doing. Something behind the hatch knows the tune.' : q.done ? 'Dolores is home. She mentioned a round door at the end of the alley.' : q.found === 3 ? 'All of Dolores is in your backpack. Take her back to Nino at Saturnino\u2019s.' : q.met ? `Find Nino\u2019s runaway sourdough (${q.found} of 3). She likes a view, a swing and her programmes.` : 'Nothing much on. Somebody is shouting at a jar in Saturnino\u2019s.' }
  goalChanged() {}
  // ------------------------------------------------------------------ helpers for the story
  spot(s: Spot) { this.spots.push(s) }
  rename(n: Npc, verb: string) { const s = this.spots.find(s => s.who === n); if (s) s.verb = verb }
  person(n: Npc, r: number, f: () => Promise<unknown>, also?: Npc, verb?: string) { this.spot({ who: n, id: n.card.id + this.spots.length, kind: 'talk', verb: verb ?? (also ? `${n.card.name} & ${also.card.name}` : n.card.name), r, on: () => n.a.root.visible, at: () => { const h = n.head(); if (also) h.lerp(also.head(), 0.5); return h.add(V(0, n.card.id === 'dough' ? 0.32 : n.card.id === 'fenn' ? 0.55 : n.card.id === 'nino' ? 0.72 : 0.50, 0)) }, act: () => this.converse(n, f, also) }) }
  async converse(n: Npc, f: () => Promise<unknown>, also?: Npc) {
    n.talkCount++; n.talking = true; if (also) also.talking = true; this.face(n.pos); const m = n.pos.clone(); if (also) m.lerp(also.pos, 0.5); const d = m.clone().sub(this.player.pos), l = Math.max(0.6, Math.hypot(d.x, d.z)), base = Math.atan2(-d.x, -d.z), el = Math.atan2(n.head().y - this.player.pos.y - 1.2, l)
    // step to whichever side of the pair has more room for the camera
    const mid = this.player.pos.clone().lerp(m, 0.5).setY(this.player.pos.y + 1), turn = l < 1.8 ? 0.92 : 0.60, room = (k: number) => this.town.col.sweep(mid, mid.clone().add(V(Math.sin(base + k * turn) * 4, 0.5, Math.cos(base + k * turn) * 4)), 0.25), cur = wrap(this.rig.yaw - base) >= 0 ? 1 : -1, k = room(-cur) > room(cur) + 0.2 ? -cur : cur
    // something solid between us (a counter, a railing): talk over it, not through it
    const lift = (v: THREE.Vector3) => v.clone().setY(this.player.pos.y + 0.74), wall = this.town.col.sweep(lift(this.player.pos), lift(m), 0.1) < 0.98
    if (el > 0.4) this.rig.focus = { p: m, w: 0.12, yaw: base + k * 0.12, dist: 1.05, pitch: -el * 0.62, h: 1.3 }
    else this.rig.focus = { p: m, w: clamp(1.5 - l * 0.12, 0.5, 1), yaw: base + k * turn, dist: clamp(0.72 + l * 0.10, 0.8, 1.1), pitch: rad(7), h: wall ? 1.5 : 0.74 }
    try { await f() } finally { n.talking = false; n.express = null; if (also) { also.talking = false; also.express = null } }
  }
  /** run an interaction: the world carries on, the player's hands are busy */
  private async doing(s: Spot) { this.mode = 'talk'; this.ui.mode('talk'); this.ui.setPrompt(null); this.near = null; this.player.frozen = true; this.input.free = true; this.input.unlock(); this.sound.pop(); try { await s.act() } catch (e) { console.error(e) } this.ui.endTalk(); this.setSpeaker(null); this.cool = 0.4; this.rig.focus = this.player.seat ? this.rig.focus : null; this.player.frozen = false; if ((this.mode as Mode) === 'talk') { this.mode = 'play'; this.ui.mode('play'); this.input.free = false; this.input.clear(); this.input.lock() } }
  private speak(n: Npc, s: string, mood: Mouth = 'smile', choices?: string[]) { this.setSpeaker(n); n.express = mood; let k = 0; return this.ui.say(n.card, s, { choices, onChar: c => { if (/[\w\u2019]/.test(c)) { n.a.talking = 0.11; if (k++ % 2 === 0) this.sound.blip(n.card.voice, n.card.wave) } } }) }
  async say(n: Npc, s: string, mood?: Mouth) { await this.speak(n, s, mood) }
  ask(n: Npc, s: string, choices: string[], mood?: Mouth) { return this.speak(n, s, mood, choices) }
  wait(s: number) { return new Promise<void>(ok => this.timers.push({ t: s, ok })) }
  bark(n: Npc, s: string, secs = 2.6) { this.ui.bark(n, () => n.head().add(V(0, n.card.id === 'gerald' ? 0.3 : n.card.id === 'nino' ? 0.75 : n.card.id === 'fenn' ? 0.6 : 0.52, 0)), s, secs); if (this.mode !== 'title') this.sound.blip(n.card.voice, n.card.wave, n.pos) }
  face(p: THREE.Vector3) { const y = Math.atan2(p.x - this.player.pos.x, p.z - this.player.pos.z); if (!this.player.seat) this.player.yaw += wrap(y - this.player.yaw) * 0.0; this.want = y } private want: number | null = null
  private setSpeaker(n: Npc | null) { if (this.lastSpeaker === n) { this.speaker = n; return } this.lastSpeaker?.a.root.traverse(o => o.layers.disable(FACE)); n?.a.root.traverse(o => o.layers.enable(FACE)); this.speaker = this.lastSpeaker = n; if (this.lastExpr && this.lastExpr !== n) this.lastExpr.a.talking = 0; this.lastExpr = n } private lastExpr: Npc | null = null
  sit(p: THREE.Vector3, yaw: number, _h: number, view?: { yaw: number; pitch: number }) { const g = this.town.col.floor(V(this.player.pos.x, this.player.pos.y + 0.1, this.player.pos.z), 0.3), h = p.y - g; this.player.sit(p.clone().setY(g), yaw, h); this.rig.focus = { p: p.clone(), w: 0.0, yaw: view?.yaw ?? yaw + Math.PI + 0.5, pitch: view?.pitch ?? rad(6), dist: 1 }; setTimeout(() => { if (this.rig.focus && this.player.seat) this.rig.focus = null }, 1500) }
  async drink(v: string) { const c = this.bits.get('can')!.clone(); c.scale.setScalar(1.15); const p = this.town.at(v + 'can'); this.town.vendT[v === 'vend1' ? 0 : 1] = 1.6; this.sound.clunk(p); this.player.take(c, 'drink'); await this.wait(1.5) }
  reward() { this.player.play('cheer', 1.7); this.sound.fanfare(); this.ui.hop(); setTimeout(() => { const s = this.bits.get('slice')!.clone(); s.rotation.set(0.3, 0, 0); this.player.take(s, 'eat'); setTimeout(() => this.player.drop(), 16000) }, 1500) }
  flicker() { this.flick = 1.6 }
  async shoot() {
    const h = this.town.at('hoop'), o = this.bits.get('ball')!.clone(); this.face(h); this.player.play('cheer', 0.7); await this.wait(0.25); const a = this.player.pos.clone().add(V(0, 1.6, 0)), hit = Math.random() < 0.45, d = h.clone().sub(a).setY(0), l = d.length(); d.normalize(); const to = h.clone(); if (!hit) to.addScaledVector(d, rnd(-0.35, 0.4)).add(V(rnd(-0.25, 0.25), 0, rnd(-0.2, 0.2))); this.scene.add(o); const T = 0.75 + l * 0.07; let t = 0
    await new Promise<void>(ok => { const f = () => { t += 1 / 60; const k = Math.min(1, t / T); o.position.lerpVectors(a, to, k); o.position.y += Math.sin(k * Math.PI) * (1.0 + l * 0.12); o.rotation.x += 0.1; if (k < 1) requestAnimationFrame(f); else ok() }; f() }); this.sound.bounce(h); this.loose.push({ o, v: hit ? V(0, -1, 0) : V(-d.x * 1.8 + rnd(-1, 1), 1.6, -d.z * 1.8 + rnd(-1, 1)), t: 7, spin: 6 }); if (hit) { this.player.play('cheer', 1.2); this.ui.hop() } await this.wait(0.8); return hit
  }
  lookThrough() { this.mode = 'scope'; this.ui.mode('scope'); const d = this.town.at('decklook').sub(this.town.at('deck')); this.rig.scope = { yaw: Math.atan2(-d.x, -d.z), pitch: rad(12) }; this.player.a.root.visible = false; this.ui.scope(true); this.input.free = false; this.input.clear(); this.input.lock(); return new Promise<void>(ok => (this.scopeDone = ok)) } private scopeDone: (() => void) | null = null
  private leaveScope() { this.rig.scope = null; this.ui.scope(false); this.player.a.root.visible = true; this.mode = 'talk'; this.scopeDone?.(); this.scopeDone = null }

  // ------------------------------------------------------------------ frame
  step(dt: number) {
    const P = this.player, I = this.input, col = this.town.col; if (this.mode === 'pause') return; this.time += dt; U.uTime.value += dt; I.update(dt); for (const t of this.timers) if ((t.t -= dt) <= 0) t.ok(); this.timers = this.timers.filter(t => t.t > 0)
    const play = this.mode === 'play', f = this.rig.forward(), wish = V(); if (play) wish.set(f.x * I.move.y - f.z * I.move.x, 0, f.z * I.move.y + f.x * I.move.x); if (P.seat && play && (I.move.length() > 0.5 || I.takeJump())) { P.stand(); this.rig.focus = null }
    // what is interesting from here
    this.cool -= dt; if (play) this.scan(); if (this.near && play && this.cool < 0 && I.takeAct()) { if (P.seat) P.stand(); void this.doing(this.near) } else if (this.mode === 'scope') { if (I.takeAct() || I.takeJump()) this.leaveScope() } else if (play && P.seat && I.takeAct()) { P.stand(); this.rig.focus = null }
    if (this.mode === 'title') P.lookAt = this.rig.cam.position.clone().add(V(-0.3, 0, 0)); else { P.lookAt = null; if (this.speaker) P.lookAt = this.speaker.head(); else if (this.near && this.near.kind !== 'sit') P.lookAt = this.near.at().add(V(0, -0.35, 0)); else { let b = 4.6; for (const n of [...this.npcs, this.cast.scooter.pip]) if (n.a.root.visible && n.near < b && n.near > 0.3) { b = n.near; P.lookAt = n.head() } if (P.lookAt && P.vel.length() > 3.4) P.lookAt = null } }
    if (this.want !== null) { if (this.mode === 'talk' && !P.seat) P.yaw += wrap(this.want - P.yaw) * (1 - Math.exp(-11 * dt)); else this.want = null }
    P.update(dt, wish, I.run, () => play && I.takeJump(), f)
    // the neighbours
    const c = this.cast, all = [...this.npcs, c.scooter.pip], movers = [{ p: P.pos, r: 0.27 }, ...this.npcs.filter(n => n.a.root.visible && !n.solid.off).map(n => ({ p: n.pos, r: n.radius })), { p: c.scooter.pos, r: 0.5 }], x: Ctx = { dt, t: this.time, player: P.pos, eye: P.pos.clone().add(V(0, 1.2, 0)), col, movers: [], bark: (n, s, t) => { if (this.mode === 'play' || this.mode === 'title') this.bark(n, s, t) } }
    for (const n of this.npcs) { if (n instanceof Dough && n.state === 'gone') { n.solid.off = true; continue } const d = n.pos.distanceTo(P.pos); n.a.root.visible = n instanceof Dough || d < 62; x.movers = movers.filter(m => m.p !== n.pos && !(n === c.vander && m.p === c.gerald.pos) && !(n === c.gerald)); n.update(x) }
    x.movers = movers.filter(m => m.p !== c.scooter.pos); const bus = this.shuttle; if (bus.g.visible) { const s = Math.sin(bus.yaw), k = Math.cos(bus.yaw); for (const o of [-2, 0, 2]) x.movers.push({ p: bus.pos.clone().add(V(s * o, 0, k * o)), r: 1.1 }) } c.scooter.update(x); if (c.scooter.bell) this.sound.ding(c.scooter.pos); x.movers = movers; this.robots.update(x); bus.update(x); if (bus.blocked > 0.35 && bus.honk <= 0 && bus.g.visible) { bus.honk = 4; this.sound.honk(bus.pos) } bus.honk -= dt
    this.rope.mesh.visible = c.vander.a.root.visible; if (this.rope.mesh.visible) this.rope.set(c.vander.a.bonePos('handR').add(V(0, -0.05, 0)), c.gerald.a.bonePos('neck').add(V(0, 0.05, 0)), 1.9, c.gerald.pos.y)
    this.town.update(dt, [P.pos, c.dreel.pos]); if (this.town.door.want !== this.lastDoor) { this.lastDoor = this.town.door.want; this.sound.door(this.town.at('shopdoor')) }
    for (const l of this.loose) { l.t -= dt; l.v.y -= 14 * dt; l.o.position.addScaledVector(l.v, dt); l.o.rotation.x += l.spin * dt; const g = col.ground(l.o.position.x, l.o.position.z) + 0.12; if (l.o.position.y < g) { l.o.position.y = g; if (l.v.y < -1.2) this.sound.bounce(l.o.position); l.v.y *= -0.62; l.v.x *= 0.8; l.v.z *= 0.8; l.spin *= 0.8 } if (l.t < 0) l.o.removeFromParent() } this.loose = this.loose.filter(l => l.t > 0)
    this.flick = Math.max(0, this.flick - dt); U.uPower.value = this.flick > 0 ? (Math.sin(this.flick * 23) * Math.sin(this.flick * 7.7) > -0.1 ? 1 : 0.15) : damp(U.uPower.value, 1, 8, dt)
    // the view
    const look = this.mode === 'play' || this.mode === 'scope' ? I.takeLook() : (I.takeLook(), { x: 0, y: 0 }); if (this.mode === 'title') { look.x = Math.cos(this.time * 0.22) * 0.0006; look.y = 0 }
    this.rig.update(dt, P.pos, look, P.heading, P.seat || this.mode !== 'play' ? 0 : Math.hypot(P.vel.x, P.vel.z), P.seat ? 1.12 : 1.30); if (this.mode !== 'scope') P.a.root.visible = this.rig.gap > 0.72
    if (this.mode === 'scope') { const s = this.rig.scope!; const d = this.rig.cam.getWorldDirection(V()); void s; this.ui.scope(true, this.space.sight(d, this.rig.cam.position) || (this.time % 9 < 4 && !this.dragHint ? '' : '')) }
    this.space.update(dt, this.rig.cam.position); this.gear.update(dt, P.pos, this.rig.cam.position); this.ui.update(dt, this.rig.cam, this.w, this.h, this.mode === 'talk' || this.mode === 'scope'); this.promptAt()
    const right = V(Math.cos(this.rig.yaw), 0, -Math.sin(this.rig.yaw)); this.sound.update(this.rig.cam.position, right, this.town.at('jukebox'), this.inside(), this.town.door.open, { p: bus.pos, v: bus.sound }, this.town.at('hatch'), this.quest.done, dt); void all
  }
  private scan() {
    const P = this.player, f = this.rig.forward(), hd = V(Math.sin(P.yaw), 0, Math.cos(P.yaw)); let best = 1e9, b: Spot | null = null; if (!P.seat && P.grounded) for (const s of this.spots) { if (s.on && !s.on()) continue; const a = s.at(), dx = a.x - P.pos.x, dz = a.z - P.pos.z, d = Math.hypot(dx, dz), dy = a.y - P.pos.y; if (d > s.r + (s === this.near ? 0.25 : 0) || dy < -0.5 || dy > (s.tall ? 9 : 3.6)) continue; const n = Math.max(d, 0.01), v = Math.max((dx * hd.x + dz * hd.z) / n, ((dx * f.x + dz * f.z) / n) * 0.9); if (v < -0.1 && d > 0.8) continue; const sc = d / s.r + (1 - v) * 0.7 - (s === this.near ? 0.12 : 0) - (s.kind === 'talk' ? 0.22 : 0); if (sc < best) { best = sc; b = s } }
    if (b !== this.near) { this.near = b; if (b) this.sound.tick() }
  }
  private promptAt() { const s = this.near; if (!s || this.mode !== 'play') { this.ui.setPrompt(null); return } const p = s.at().project(this.rig.cam); let x = (p.x * 0.5 + 0.5) * this.w, y = (0.5 - p.y * 0.5) * this.h; if (p.z > 1) { x = this.w / 2; y = this.h * 0.4 } this.ui.setPrompt({ x: clamp(x, 110, this.w - 110), y: clamp(y, 74, this.h * 0.80), verb: s.verb, kind: s.kind }) }
  render() {
    const r = this.r, cam = this.rig.cam, P = this.player.pos; r.info.reset(); const f = this.rig.forward(); this.shadow.render(r, this.scene, P.clone().addScaledVector(f, 5)); const low = this.settings.quality === 'Low' || (this.settings.quality === 'Auto' && this.scale < 0.95); for (const h of this.far) h.o.visible = h.p.distanceTo(cam.position) < (low ? 32 : this.input.touch ? 42 : 1e4)
    const ink = this.rig.portrait ? 0.80 : 1; U.uInk.value.set(3.4, 1.0, (2 * Math.tan(rad(cam.fov / 2)) / 1080) * ink, 0.62); const px = r.getPixelRatio(); U.uRes.value.set(this.w * px, this.h * px * 1); r.setViewport(0, 0, this.w, this.h); r.setScissorTest(false); r.setClearColor(SPACE); r.clear(); r.render(this.scene, cam); this.calls = [r.info.render.triangles, r.info.render.calls]
    if (this.speaker && this.ui.talking) this.portrait(this.speaker)
  } calls = [0, 0]
  /** the speaker's face, live, in the corner of the dialogue box */
  private portrait(n: Npc) {
    const b = this.ui.frame.getBoundingClientRect(), bw = parseFloat(getComputedStyle(this.ui.frame).borderLeftWidth) || 4, s = b.width - bw * 2 + 2; if (s < 20) return; const x = b.left + bw - 1, y = this.h - (b.bottom - bw + 1), [up, half] = n.card.face, k = n.a.root.scale.y, c = this.face3, h = n.head(), a = n.a as any, yaw = n.yaw + clamp((a.headYaw ?? 0) * 0.75, -0.9, 0.9) - 0.20, D = (half * k) / Math.tan(rad(11)); h.y += up * k; c.position.set(h.x + Math.sin(yaw) * D, h.y + 0.05, h.z + Math.cos(yaw) * D); c.lookAt(h); c.layers.set(FACE); c.updateMatrixWorld()
    const r = this.r, col = new THREE.Color().setStyle(n.card.colour, THREE.NoColorSpace as any).lerp(new THREE.Color(0.98, 0.90, 0.72), 0.55), px = r.getPixelRatio(); U.uInk.value.z = ((2 * Math.tan(rad(11))) / s) * 0.72; U.uRes.value.set(s * px, s * px); r.setViewport(x, y, s, s); r.setScissor(x, y, s, s); r.setScissorTest(true); r.setClearColor(col); r.clear(); r.render(this.scene, c); r.setScissorTest(false)
  }
  resize() { this.w = innerWidth; this.h = innerHeight; if (!this.r) return; this.r.setPixelRatio(this.scale); this.r.setSize(this.w, this.h, false); this.rig?.resize(this.w, this.h) }
  /** trade resolution for smoothness, a little at a time */
  private pace(ms: number) { if (this.settings.quality !== 'Auto' || ms > 200) return; this.ft += (ms - this.ft) * 0.05; if (++this.ftN < 70) return; const s = this.scale; if (this.ft > 21 && s > 0.7) this.scale = Math.max(0.7, s * 0.86); else if (this.ft < 17.4 && s < this.maxScale && this.ftN > 400) this.scale = Math.min(this.maxScale, s * 1.12); else if (this.ftN < 401) return; this.ftN = 0; if (this.scale !== s) this.resize() }
}
export { CARDS, sat }
