import * as THREE from 'three'
import { Director } from './acting/director'
import type { Emotion, Mood } from './acting/expressions'
import { Fx } from './acting/fx'
import type { Performer } from './acting/performer'
import type { Stage } from './acting/scenes'
import { dress, loadGLB, progress, track } from './core/assets'
import { Sound } from './core/audio'
import { Input } from './core/input'
import { clamp, damp, rad, rnd, sat, smooth, wrap } from './core/math'
import type { Actor } from './characters/actor'
import { CARDS } from './characters/cast'
import type { Ctx, Npc } from './characters/npc'
import { Rig } from './gameplay/camera'
import { Player } from './gameplay/player'
import { Diary, type Wear } from './life/diary'
import type { Quest } from './gameplay/story'
import { reach, thoomp } from './gameplay/travel'
import { Yoo } from './gameplay/yoo'
import { Perigee } from './places/perigee'
import type { Mover, Place, PlaceId, Spot } from './places/place'
import { inside, through, type Bulk } from './render/aside'
import { Cutaway, setCut, whole } from './render/cutaway'
import { Pace } from './render/pace'
import { Thrift } from './render/thrift'
import { Shadow } from './render/shadow'
import { relit, forget, LOOKS, setLook } from './render/look'
import { drawn, DRAWINGS, MEANT, move, type Drawing } from './world/drawn'
import { U } from './render/shared'
import type { Studio } from './studio/studio'
import type { Shelf } from './gameplay/shelf'
import type { Grand } from './gp/gp'
import { UI } from './ui/ui'
import { Space, SPACE } from './world/space'
import { Karting } from './kart/karting'

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), FACE = 3 // portrait layer
export type { Spot }
type Mode = 'title' | 'play' | 'talk' | 'scope' | 'pause' | 'toy' | 'yoo'

export class Game {
  diary = new Diary(); /** let people be heard over whatever he's busy with */ airy = false; /** how brightly the station's lit; and how fast it's getting there */ power = 1; ui = new UI(); sound = new Sound(); input!: Input; r!: THREE.WebGLRenderer; scene = new THREE.Scene(); space = new Space(); places: Partial<Record<PlaceId, Place>> = {}; place!: Place; player!: Player; rig!: Rig; shadow!: Shadow
  /** what's in his pocket */ yoo!: Yoo; bits!: Map<string, THREE.Object3D>; /** drawn effects, and whoever is directing the small scenes */ fx = new Fx(); dir = new Director(); private studio: Studio | null = null; private rehearsing = false; /** the models of everywhere else, and whether somebody's looking at them */ shelf: Shelf | null = null; private shelving = false; /** the karts that go round the planets, and whether anybody's out there */ gp: Grand | null = null; private gping = false; private party: Npc[] = []
  mode: Mode = 'title'; private before: Mode = 'play'; private near: Spot | null = null; private cool = 0; quest: Quest = { met: false, found: 0, done: false, hummed: false, bits: [false, false, false] }; settings = { sound: true, sens: 1, invert: false, quality: 'Auto', /** which paint box */ look: 'lamplit', /** and which drawing of the lane */ street: drawn.id as Drawing, /** picked from the menu, not just handed to them */ picked: false }
  private face3 = new THREE.PerspectiveCamera(22, 1, 0.1, 30); private speaker: Npc | null = null; private lastSpeaker: Npc | null = null; private w = 1; private h = 1; private size!: Pace; time = 0; counterTop = 1.24; private flick = 0; private timers: { t: number; ok: () => void; f?: (dt: number) => void }[] = []; private loose: { o: THREE.Object3D; v: THREE.Vector3; t: number; spin: number }[] = []; private dragHint = false; manual = false

  async boot() {
    THREE.ColorManagement.enabled = false; progress.on = p => this.ui.loading(p * 0.98); this.ui.loading(0)
    const touch = matchMedia('(pointer: coarse)').matches; const r = (this.r = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' })); r.outputColorSpace = THREE.LinearSRGBColorSpace; r.autoClear = false; r.info.autoReset = false; r.setClearColor(SPACE); document.body.prepend(r.domElement); r.domElement.tabIndex = -1
    this.input = new Input(r.domElement, this.ui.touchEls); this.ui.input = this.input; this.ui.sound = this.sound; this.input.touch = touch; this.ui.setTouch(touch); this.input.onTouch = () => this.ui.setTouch(this.input.touch)
    try { Object.assign(this.settings, JSON.parse(localStorage.getItem('perigee') ?? '{}')) } catch { /* storage may be blocked */ } { const s = this.settings; s.street = drawn.id; if (drawn.id !== 'town' || !['lamplit', 'mix', 'classic'].includes(s.look)) s.look = MEANT[drawn.id].look } setLook(this.settings.look, null);
    { const max = Math.min(devicePixelRatio || 1, touch ? 1.75 : 2); this.size = new Pace(this.settings.quality === 'Low' ? Math.min(1, max) : Math.min(max, 1.5), max) }
    this.apply()
    const bits = track(loadGLB('bits.glb')), home = (this.places.perigee = new Perigee(this)); this.player = new Player(); this.rig = new Rig(); await Promise.all([this.space.load(), this.player.load(), bits.then(b => { this.bits = dress(b, 'world') })]); await home.build(); whole(this.player.a.root); this.scene.add(this.space.g, this.player.a.root, this.fx.mesh); this.acts(this.player.perf)
    this.shadow = new Shadow(touch ? 1024 : 2048, 13); relit.add(l => this.shadow.soft(l.way?.blur ?? 0))
    this.enter(home); this.yoo = new Yoo(this); this.yoo.meet(home); this.wire(); this.resize(); addEventListener('resize', () => this.resize()); await home.home.ready(); this.karts = await new Karting(this, home).load(); this.recall(); if (this.diary.fresh) await home.home.abed(); home.titleShot(); addEventListener('resize', () => { if (this.mode === 'title') home.titleShot() })
    for (let i = 0; i < 40; i++) this.step(0.033); this.r.compile(this.scene, this.rig.cam); setCut(true); this.r.compile(this.scene, this.rig.cam); /* and draw one of each while nobody's looking, or the first time through the front door would stutter */ this.render(); setCut(false); this.render(); this.ui.loading(1); this.ui.mode('title'); this.front(); { const q = new URLSearchParams(location.search).get('models'); if (q !== null) await this.shelve(q) } void home.home.later().then(() => home.sat?.load()).catch(e => console.error(e)); await this.ui.dark(false); let last = performance.now()
    const loop = (t: number) => { requestAnimationFrame(loop); if (this.manual) return; const ms = t - last; last = t; if (document.hidden) return; if (this.rehearsing) { this.studio?.frame(clamp(ms / 1000, 0.001, 0.05)); return } if (this.gping) { this.gp?.frame(clamp(ms / 1000, 0.001, 0.05)); return } if (this.shelving) { this.shelf?.frame(clamp(ms / 1000, 0.001, 0.05)); return } this.pace(ms); this.step(clamp(ms / 1000, 0.001, 0.05)); this.render() }; requestAnimationFrame(loop)
  }
  /** anything with wheels on */ karts: Karting | null = null
  /** the title */
  private front() { if (this.place instanceof Perigee) this.place.overture(); this.ui.showTitle(() => void this.begin(), { ...(this.diary.fresh ? { tag: 'Perigee Lane. Saturday, probably.', go: 'Wake up' } : { tag: 'Still Saturday, on Perigee Lane.', go: 'Carry on' }), race: { n: 'Race the planets', f: () => { this.sound.start(); this.sound.pop(); void this.grand() } }, also: { n: 'The other neighbourhoods', f: () => { this.sound.start(); this.sound.pop(); void this.shelve() } } }) }
  /** the shelf of models: what the rest of the station might be like. Fetched the first time somebody asks */
  async shelve(id = '') {
    if (this.shelving) return; await this.ui.dark(true); try { this.shelf ??= new (await import('./gameplay/shelf')).Shelf(this, () => void this.shelved()); this.shelf.resize(this.w, this.h); await this.shelf.open(id); this.shelving = true } catch (e) { console.error(e); this.front() } await this.ui.dark(false)
  }
  /** out of the front door and round the planets, as fast as possible */
  async grand() { if (this.gping || this.shelving) return; await this.ui.dark(true); try { this.gp ??= new (await import('./gp/gp')).Grand(this, () => { this.gping = false; this.resize(); if (this.place instanceof Perigee) this.place.titleShot(); this.front() }); await this.gp.open(); this.gping = true } catch (e) { console.error(e); this.gp = null; document.querySelector('.gp')?.remove(); document.body.classList.remove('gping', 'gp-touch'); this.scene.add(this.place.g); this.resize(); this.front() } await this.ui.dark(false) }
  private async shelved() { this.shelving = false; this.resize(); if (this.place instanceof Perigee) this.place.titleShot(); this.front() }
  private wire() {
    const I = this.input, pl = this.player; I.onPause = () => this.pause(); I.onTap = () => { /* anywhere on the picture will do */ if (this.mode === 'talk') this.ui.hurry() }; I.onLockLost = () => { if (this.mode === 'play') this.pause() }; this.ui.onPause(() => this.pause()); this.ui.onQuit(() => this.pause()); document.addEventListener('visibilitychange', () => { this.sound.suspend(document.hidden); if (document.hidden && this.mode === 'play') this.pause() })
    pl.a.onStep = h => { const u = this.place.under(); if (u === 'stair') this.sound.tread(h, u, undefined, 1, (pl.pos.y - 0.18) / 3.18); else this.sound.step(h, u) }; this.sound.shut = p => this.place.shut(p); pl.onLand = v => this.sound.land(v); pl.onJump = () => this.sound.jump(); pl.onLost = () => this.home()
    addEventListener('keydown', e => { if (this.mode === 'talk' && !e.repeat && ['KeyE', 'Space', 'Enter'].includes(e.code)) { this.ui.press(); this.input.clear() } })
  }
  get town() { return this.place.town }
  /** free to be interrupted: walking about, or only fiddling with something */
  get idle() { return this.mode === 'play' || this.mode === 'toy' || this.mode === 'yoo' }
  /** hands off the controls for a moment */
  settle() { this.ui.setPrompt(null); this.near = null; this.input.free = true; this.input.clear(); this.input.unlock() }
  /** and back on */
  carryOn() { this.mode = 'play'; this.ui.mode('play'); this.cool = 0.25; this.input.free = false; this.input.clear(); this.input.lock() }
  /** repaint and relight everything, where you stand */
  setLook(id: string) { this.settings.look = id; setLook(id, this.place?.town.air ?? null) } /** for trying things out by hand */ lab = { LOOKS, forget, U, setCut }
  /** nudge the whole picture over, to make room for something in front of it */
  slide(x: number, y: number) { const c = this.rig.cam; if (Math.abs(x) + Math.abs(y) < 0.002) { if (c.view?.enabled) c.clearViewOffset(); return } c.setViewOffset(this.w, this.h, Math.round(x * this.w), Math.round(y * this.h), this.w, this.h) }
  /** back to where you first stood */
  private home() { const s = this.place.start(); this.player.place(s.p, s.yaw) }
  /** make a district the one we are in */
  enter(to: Place) {
    setLook(this.settings.look, to.town.air); this.space.quiet(!!to.town.data.quiet); this.dir.cancel(); this.fx.clear(); for (const n of to.npcs) if (n.perf) this.acts(n.perf)
    if (this.place) { this.place.g.removeFromParent(); this.ui.clearBarks(); if (this.place !== to) this.unload(this.place) } this.place?.crowd.go(); this.place = to; to.g.add(to.crowd.g); to.crowd.arrive(); this.scene.add(to.g); to.town.activate(); this.player.col = this.rig.col = to.town.col; this.rig.shut = (a, b) => to.town.shut(a, b); this.rig.doorway = (p, h, v) => to.town.doorway(p, h, v); this.rig.within = p => to.town.indoor(p); this.rig.glass = (a, b) => to.town.pressed(a, b); this.near = null; for (const l of this.loose) l.o.removeFromParent(); this.loose = []; if (!to.told) { to.told = true; to.story() }
  }
  /** go somewhere else, by tube or (quick) by magic */
  /** a place nobody's in needn't stay on the graphics card; it goes back up by itself on the way in */
  private unload(p: Place) { p.g.traverse(o => { const m = o as THREE.Mesh; m.geometry?.dispose() }) }
  async travel(id: PlaceId, quick = false) { if (!quick) return thoomp(this, id); const to = await reach(this, id); this.place.leave(); this.enter(to); to.arrive(); const s = to.start(); this.player.place(s.p, s.yaw); this.rig.snap(s.p, s.yaw + Math.PI) }
  /** pick up where the record left off */
  private recall() { const D = this.diary, P = this.player; Object.assign(this.quest, D.get('quest', {})); this.place.recall(); const at = D.get<{ place: PlaceId; p: [number, number, number]; yaw: number } | null>('at', null), s = this.place.start(); if (at && at.place === 'perigee' && !D.fresh) { P.place(V(...at.p), at.yaw); if (Math.abs(P.pos.y - at.p[1]) > 1) P.place(s.p, s.yaw) } else P.place(s.p, s.yaw); D.before = () => { if (this.mode === 'title') return; D.put('quest', this.quest); D.put('wear', P.wear); if (P.grounded || P.seat) D.put('at', { place: this.place.id, p: (P.seat?.to ?? P.pos).toArray().map(v => Math.round(v * 100) / 100), yaw: P.yaw }) } }
  private async begin() {
    this.sound.start(); this.sound.pop(); this.input.clear(); this.rig.shift = 0
    if (this.diary.fresh && this.place instanceof Perigee) { this.mode = 'talk'; this.input.free = true; this.player.frozen = true; await this.place.home.wake(); this.player.frozen = false; this.mode = 'play'; this.ui.mode('play'); this.input.free = false; this.input.clear(); this.input.lock(); return }
    this.sound.theme(2); this.dir.cancel('overture'); await this.ui.dark(true); this.ui.clearBarks(); this.ui.least = 0.72; this.rig.shot = null; this.open.side = null; this.mode = 'play'; this.ui.mode('play'); this.rig.snap(this.player.pos, this.player.yaw + Math.PI); this.input.clear(); this.input.lock(); await this.ui.dark(false); this.ui.placeCard(...this.place.card)
  }
  /** Saturday, from the top */
  private over() { this.diary.wipe(); location.reload() }
  /** get up off, out of or away from whatever it is */
  rise() { if (!this.player.seat) return; this.player.stand(); this.rig.focus = null; this.rig.release(0.7); const f = this.onRise; this.onRise = null; f?.() } onRise: (() => void) | null = null; /** whoever or whatever has his attention, when it isn't one of the neighbours */ regard: (() => THREE.Vector3 | null) | null = null
  /** hand the controls to something smaller */
  toy(step: (dt: number, x: number, y: number, hit: boolean) => void) { this.toyStep = step; this.mode = 'toy'; this.ui.mode('toy'); this.ui.pad(true); this.input.clear(); return new Promise<void>(ok => (this.toyDone = ok)) } private toyStep: ((dt: number, x: number, y: number, hit: boolean) => void) | null = null; private toyDone: (() => void) | null = null
  private toyOver() { this.toyStep = null; this.ui.pad(false); this.mode = 'talk'; this.ui.mode('talk'); const f = this.toyDone; this.toyDone = null; f?.() }
  /** the same lane, drawn another way. Out by the front door and in again, because the furniture's been moved */
  private async elsewhere(id: Drawing) { const D = this.diary, s = this.settings, h = this.place, at = h instanceof Perigee ? h.start() : null; this.sound.pop(); s.street = id; s.picked = true; s.look = MEANT[id].look; this.apply(); await this.ui.dark(true); D.before(); D.before = () => {}; D.put('at', at ? { place: h.id, p: at.p.toArray(), yaw: at.yaw } : null); D.save(); move(id) }
  private apply() { const s = this.settings; this.sound.mute(!s.sound); this.input.sens = s.sens; this.input.invert = s.invert; if (s.quality !== 'Auto') this.size?.set(s.quality === 'Low' ? Math.min(1, this.size.max) : this.size.max); if (this.r) this.resize(); try { localStorage.setItem('perigee', JSON.stringify(s)) } catch { /* fine */ } }
  pause() {
    if (this.rehearsing) return this.studio?.leave(); if (this.mode === 'title') return; if (this.mode === 'scope') return this.leaveScope(); if (this.mode === 'toy') return this.toyOver(); if (this.mode === 'yoo') return this.yoo.y.hoo(); if (this.mode === 'talk') { this.ui.decline(); return } if (this.mode === 'pause') { this.ui.hideMenu(); this.mode = this.before; this.ui.mode(this.mode); this.input.free = this.mode !== 'play'; this.input.clear(); if (this.mode === 'play') this.input.lock(); return }
    const racing = this.karts?.race?.phase === 'go' ? this.karts.race : null; this.before = this.mode; this.mode = 'pause'; this.ui.mode('pause'); this.input.free = true; this.input.unlock(); this.ui.setPrompt(null); this.ui.showMenu({ resume: () => this.pause(), over: () => this.over(), race: racing ? () => racing.retire() : undefined, unstick: () => { if (racing) return racing.rescue(); if (this.karts?.on) return this.karts.homeward(); this.rise(); this.player.seat = null; this.player.a.sit = this.player.a.lie = 0; this.home(); this.rig.snap(this.player.pos, this.place.start().yaw - Math.PI) }, rehearse: () => void this.rehearse(), settings: this.settings, change: () => this.apply(), lanes: racing ? undefined : { now: drawn.id, all: [...DRAWINGS].reverse().map(id => ({ id, n: MEANT[id].n })), go: id => void this.elsewhere(id as Drawing) }, look: drawn.id !== 'town' ? undefined : () => { const l = ['lamplit', 'mix', 'classic']; this.setLook(l[(l.indexOf(this.settings.look) + 1) % l.length]); this.apply(); return LOOKS.find(q => q.id === this.settings.look)!.name } }, this.place.goal())
  }
  /** the rehearsal room: the same actors, on a stage, doing whatever you ask. Fetched the first time somebody goes in */
  private async rehearse() {
    if (this.rehearsing) return; this.ui.hideMenu(); await this.ui.dark(true); try { this.studio ??= new (await import('./studio/studio')).Studio(this.r, this.sound, () => void this.rehearsed()); this.studio.resize(this.w, this.h); await this.studio.open(); this.rehearsing = true } catch (e) { console.error(e); this.mode = this.before; this.pause() } await this.ui.dark(false)
  }
  private async rehearsed() { this.rehearsing = false; this.resize(); this.mode = this.before; this.pause() }
  // ------------------------------------------------------------------ acting
  /** sounds and effects for somebody's gestures */
  private acts(p: Performer) { p.fx = this.fx; p.cue = (w, at) => { if (this.mode !== 'title') this.sound.act(w, at) } }
  /** where a scene in the street gets its effects, its voices and its noises */
  stage: Stage = {
    fx: this.fx, sound: (w, at) => { if (this.mode !== 'title') this.sound.act(w, at) },
    line: (p, text, e, k) => { const n = this.place.npcs.find(n => n.perf === p), secs = 0.35 + text.length * 0.052; p.say(text, e, k); p.b.talking = secs; if (n && !this.place.muffled(n)) { this.ui.bark(n, () => n.head().add(V(0, 0.52, 0)), text, secs + 1); if (this.mode !== 'title') this.sound.blip(n.card.voice, n.card.wave, n.pos) } return secs },
  }
  // ------------------------------------------------------------------ helpers for the story
  spot(s: Spot) { this.place.spots.push(s) }
  rename(n: Npc, verb: string) { const s = this.place.spots.find(s => s.who === n); if (s) s.verb = verb }
  person(n: Npc, r: number, f: () => Promise<unknown>, also?: Npc, verb?: string) { this.spot({ who: n, also, id: n.card.id + this.place.spots.length, kind: 'talk', verb: verb ?? (also ? `${n.card.name} & ${also.card.name}` : n.card.name), r, on: () => n.a.root.visible && (!this.karts?.ready || this.karts.cup.bread !== n), at: () => { const h = n.head(); if (also) h.lerp(also.head(), 0.5); return h.add(V(0, n.card.id === 'dough' ? 0.32 : n.card.id === 'fenn' ? 0.55 : n.card.id === 'nino' ? 0.72 : 0.50, 0)) }, act: () => this.converse(n, f, also) }) }
  async converse(n: Npc, f: () => Promise<unknown>, also?: Npc) {
    this.dir.cancel(); this.chose = false; this.place.interrupt(n, also); this.party = also ? [n, also] : [n]; n.talkCount++; n.talking = true; if (also) also.talking = true; this.face(n.pos); const m = n.pos.clone(); if (also) m.lerp(also.pos, 0.5); const d = m.clone().sub(this.player.pos), l = Math.max(0.6, Math.hypot(d.x, d.z)), base = Math.atan2(-d.x, -d.z), el = Math.atan2(n.head().y - this.player.pos.y - 1.2, l)
    // step to whichever side of the pair has more room for the camera
    const mid = this.player.pos.clone().lerp(m, 0.5).setY(this.player.pos.y + 1), turn = l < 1.8 ? 0.92 : 0.60, room = (k: number) => this.town.col.sweep(mid, mid.clone().add(V(Math.sin(base + k * turn) * 4, 0.5, Math.cos(base + k * turn) * 4)), 0.25), cur = wrap(this.rig.yaw - base) >= 0 ? 1 : -1, k = room(-cur) > room(cur) + 0.2 ? -cur : cur
    // something solid between us (a counter, a railing): talk over it, not through it
    const lift = (v: THREE.Vector3) => v.clone().setY(this.player.pos.y + 0.74), wall = this.town.col.sweep(lift(this.player.pos), lift(m), 0.1) < 0.98
    if (el > 0.4) this.rig.focus = { p: m, w: 0.12, yaw: base + k * 0.12, dist: 1.05, pitch: -el * 0.62, h: 1.3 }
    else this.rig.focus = { p: m, w: clamp(1.5 - l * 0.12, 0.5, 1), yaw: base + k * turn, dist: clamp(0.72 + l * 0.10, 0.8, 1.1), pitch: rad(7), h: wall ? 1.5 : 0.74 }
    try { await f() } finally { for (const p of this.party) { p.talking = false; p.compose() } this.party = [] }
  }
  /** run an interaction: the world carries on, the player's hands are busy */
  /** as if he'd pressed the button himself */
  async doing(s: Spot) { this.mode = 'talk'; this.ui.mode('talk'); this.ui.setPrompt(null); this.near = null; this.player.frozen = true; this.input.free = true; this.input.unlock(); this.sound.pop(); this.place.used(s); try { await s.act() } catch (e) { console.error(e) } this.ui.endTalk(); this.setSpeaker(null); this.cool = 0.4; this.rig.focus = this.player.seat ? this.rig.focus : null; if (!this.player.seat) this.rig.release(0.55); this.airy = false; this.regard = null; this.player.frozen = false; if ((this.mode as Mode) === 'talk') { this.mode = 'play'; this.ui.mode('play'); this.input.free = false; this.input.clear(); this.input.lock() } }
  /** who is talking, how they feel about it, and what everybody else makes of it */
  private async speak(n: Npc, s: string, mood: Mood = 'smile', choices?: string[]) { this.setSpeaker(n); const e: Emotion = n.express(s, mood), head = () => n.head(); for (const o of this.party) if (o !== n) o.perf?.hear(head, e); this.player.hear(head, e); let k = 0; if (this.chose && n.perf) { this.chose = false; await this.wait(n.perf.ponder()) } const r = await this.ui.say(n.card, s, { choices, onChar: c => { n.perf?.punct(c); if (/[\w\u2019]/.test(c)) { n.a.talking = 0.11; if (k++ % 2 === 0) this.sound.blip(n.card.voice, n.card.wave) } } }); n.perf?.hush(); this.chose = !!choices; if (choices) await this.wait(this.player.answer(choices[r]) * 0.6); return r }
  /** whoever answers next has a question to think about */ private chose = false
  async say(n: Npc, s: string, mood?: Mood) { await this.speak(n, s, mood) }
  ask(n: Npc, s: string, choices: string[], mood?: Mood) { return this.speak(n, s, mood, choices) }
  wait(s: number) { return new Promise<void>(ok => this.timers.push({ t: s, ok })) }
  /** do something a little at a time. f gets how far through it is, and how long this frame took */
  during(secs: number, f: (k: number, dt: number) => void) { return new Promise<void>(ok => { let t = 0; const q = { t: 1e9, ok, f: (dt: number) => { t += dt; f(Math.min(1, t / secs), dt); if (t >= secs) q.t = 0 } }; this.timers.push(q) }) }
  /** a small shuffle over to where the picture works */
  async mark(p: THREE.Vector3, yaw: number, secs = 0.4) { const P = this.player, a = P.pos.clone(), y0 = P.yaw, dy = wrap(yaw - y0); this.want = null; P.a.speed = 1.6; await this.during(secs, k => { const e = smooth(0, 1, k); P.pos.lerpVectors(a, p, e); P.yaw = y0 + dy * e }) }
  /** one passing remark at a time: is there a gap in the conversation? */
  /** whoever's talking, and how much longer to keep them in the picture */ private heard: Npc | null = null; private lookT = 0
  private room(n: Npc) { if (this.time < this.chatter || this.ui.voices > (n.near < 5 ? 1 : 0)) return false; this.chatter = this.time + 1.8; return true } private chatter = 0
  bark(n: Npc, s: string, secs = 2.6) { if (n.a && !/^\*/.test(s)) n.a.talking = Math.min(secs - 0.4, 0.25 + s.length * 0.045); if (this.place.muffled(n)) return; this.ui.bark(n, () => n.head().add(V(0, n.card.id === 'gerald' ? 0.3 : n.card.id === 'nino' ? 0.75 : n.card.id === 'fenn' ? 0.6 : 0.52, 0)), s, secs); if (this.mode !== 'title') this.sound.blip(n.card.voice, n.card.wave, n.pos) }
  face(p: THREE.Vector3) { const y = Math.atan2(p.x - this.player.pos.x, p.z - this.player.pos.z); if (!this.player.seat) this.player.yaw += wrap(y - this.player.yaw) * 0.0; this.want = y } private want: number | null = null
  private setSpeaker(n: Npc | null) { if (this.lastSpeaker === n) { this.speaker = n; return } this.lastSpeaker?.a.root.traverse(o => o.layers.disable(FACE)); n?.a.root.traverse(o => o.layers.enable(FACE)); this.speaker = this.lastSpeaker = n; if (this.lastExpr && this.lastExpr !== n) this.lastExpr.a.talking = 0; this.lastExpr = n } private lastExpr: Npc | null = null
  sit(p: THREE.Vector3, yaw: number, _h: number, view?: { yaw: number; pitch: number }) { const g = this.town.col.floor(V(this.player.pos.x, this.player.pos.y + 0.1, this.player.pos.z), 0.3), h = p.y - g; this.player.sit(p.clone().setY(g), yaw, h); this.rig.focus = { p: p.clone(), w: 0.0, yaw: view?.yaw ?? yaw + Math.PI + 0.5, pitch: view?.pitch ?? rad(6), dist: 1 }; const f = this.rig.focus; setTimeout(() => { if (this.rig.focus === f) this.rig.focus = null }, 1500) }
  reward() { this.player.play('cheer', 1.7); this.sound.fanfare(); this.ui.hop(); setTimeout(() => { const s = this.bits.get('slice')!.clone(); s.rotation.set(0.3, 0, 0); this.player.take(s, 'eat'); setTimeout(() => this.player.drop(), 16000) }, 1500) }
  flicker() { this.flick = 1.6 }
  async shoot() {
    const h = this.town.at('hoop'), o = this.bits.get('ball')!.clone(); this.face(h); this.player.play('cheer', 0.7); await this.wait(0.25); const a = this.player.pos.clone().add(V(0, 1.6, 0)), hit = Math.random() < 0.45, d = h.clone().sub(a).setY(0), l = d.length(); d.normalize(); const to = h.clone(); if (!hit) to.addScaledVector(d, rnd(-0.35, 0.4)).add(V(rnd(-0.25, 0.25), 0, rnd(-0.2, 0.2))); this.scene.add(o); const T = 0.75 + l * 0.07; let t = 0
    await new Promise<void>(ok => { const f = () => { t += 1 / 60; const k = Math.min(1, t / T); o.position.lerpVectors(a, to, k); o.position.y += Math.sin(k * Math.PI) * (1.0 + l * 0.12); o.rotation.x += 0.1; if (k < 1) requestAnimationFrame(f); else ok() }; f() }); this.sound.bounce(h); this.loose.push({ o, v: hit ? V(0, -1, 0) : V(-d.x * 1.8 + rnd(-1, 1), 1.6, -d.z * 1.8 + rnd(-1, 1)), t: 7, spin: 6 }); if (hit) { this.player.play('cheer', 1.2); this.ui.hop() } await this.wait(0.8); return hit
  }
  /** an eye to the end of a telescope. d: which way it's pointing when he gets there */
  lookThrough(d = this.town.at('decklook').sub(this.town.at('deck'))) { this.mode = 'scope'; this.ui.mode('scope'); this.rig.scope = { yaw: Math.atan2(-d.x, -d.z), pitch: rad(12) }; this.player.a.root.visible = false; this.ui.scope(true); this.input.free = false; this.input.clear(); this.input.lock(); return new Promise<void>(ok => (this.scopeDone = ok)) } private scopeDone: (() => void) | null = null
  private leaveScope() { this.rig.scope = null; this.ui.scope(false); this.player.a.root.visible = true; this.mode = 'talk'; this.scopeDone?.(); this.scopeDone = null }

  // ------------------------------------------------------------------ frame
  step(dt: number) {
    const P = this.player, I = this.input, col = this.town.col; if (this.mode === 'pause') return; this.time += dt; U.uTime.value += dt; I.update(dt); for (const t of this.timers) { t.f?.(dt); if ((t.t -= dt) <= 0) t.ok() } this.timers = this.timers.filter(t => t.t > 0)
    const play = this.mode === 'play', f = this.rig.forward(), go = this.rig.steer(I.move.x, I.move.y, dt), wish = V(); if (play) wish.set(go.x * I.move.y - go.z * I.move.x, 0, go.z * I.move.y + go.x * I.move.x); if (P.seat && play && (I.move.length() > 0.5 || I.takeJump())) this.rise(); if (this.mode === 'toy') this.toyStep?.(dt, I.move.x, -I.move.y, I.takeAct() || I.takeJump()); this.diary.update(this.mode === 'title' ? 0 : dt)
    // what is interesting from here
    this.cool -= dt; if (play) this.scan(); if (this.near && play && this.cool < 0 && I.takeAct()) { if (P.seat && !this.near.seated?.()) this.rise(); void this.doing(this.near) } else if (this.mode === 'scope') { if (I.takeAct() || I.takeJump()) this.leaveScope() } else if (play && P.seat && I.takeAct()) this.rise()
    if (this.mode === 'title') P.lookAt = P.seat ? null : this.rig.cam.position.clone().add(V(-0.3, 0, 0)); else { P.lookAt = null; if (this.speaker) P.lookAt = this.speaker.head(); else if (this.regard && this.mode === 'talk') P.lookAt = this.regard(); else if (this.near && this.near.kind !== 'sit') P.lookAt = this.near.at().clone().add(V(0, -0.35, 0)); else { let b = 4.6; for (const n of [...this.place.npcs, ...this.place.others()]) if (n.a.root.visible && n.near < b && n.near > 0.3 && Math.abs(n.pos.y - P.pos.y) < 2.4) { b = n.near; P.lookAt = n.head() } if (P.lookAt && P.vel.length() > 3.4) P.lookAt = null } }
    if (this.want !== null) { if (this.mode === 'talk' && !P.seat) P.yaw += wrap(this.want - P.yaw) * (1 - Math.exp(-11 * dt)); else this.want = null }
    P.interest = play && !!this.near && this.near.kind !== 'talk' && this.near.kind !== 'sit'; this.dir.update(dt); this.fx.update(dt)
    if (play) this.karts?.steer(dt); this.karts?.before(dt)
    P.update(dt, wish, I.run, () => play && I.takeJump(), f); this.karts?.after(dt)
    // the neighbours
    const L = this.place, movers: Mover[] = [{ p: P.pos, r: this.karts?.on ? 0.95 : 0.27 }, ...L.npcs.filter(n => n.a.root.visible && !n.solid.off).map(n => ({ p: n.pos, r: n.radius })), ...L.movers()], x: Ctx = { dt, t: this.time, player: P.pos, eye: P.pos.clone().add(V(0, 1.2, 0)), col, movers: [], bark: (n, s, t) => { if ((this.mode === 'play' || this.mode === 'title') && !L.hushed(n) && this.room(n)) this.bark(n, s, t) } }
    { const v = Math.hypot(P.vel.x, P.vel.z), S = U.uShy.value[0]; S.set(P.pos.x, P.pos.z, damp(S.z, P.pos.y > 2.4 ? 0 : 0.55 + v * 0.16, 5, dt), 1.05) }
    for (const n of L.npcs) { if (L.asleep(n)) continue; n.a.root.visible = L.visible(n, n.pos.distanceTo(P.pos)); x.movers = movers.filter(m => m.p !== n.pos && !L.ignores(n, m.p)); n.update(x) } L.update(x, movers); this.karts?.tidy(dt)
    for (const l of this.loose) { l.t -= dt; l.v.y -= 14 * dt; l.o.position.addScaledVector(l.v, dt); l.o.rotation.x += l.spin * dt; const g = col.ground(l.o.position.x, l.o.position.z) + 0.12; if (l.o.position.y < g) { l.o.position.y = g; if (l.v.y < -1.2) this.sound.bounce(l.o.position); l.v.y *= -0.62; l.v.x *= 0.8; l.v.z *= 0.8; l.spin *= 0.8 } if (l.t < 0) l.o.removeFromParent() } this.loose = this.loose.filter(l => l.t > 0)
    this.flick = Math.max(0, this.flick - dt); U.uPower.value = this.flick > 0 ? (Math.sin(this.flick * 23) * Math.sin(this.flick * 7.7) > -0.1 ? 1 : 0.15) : damp(U.uPower.value, this.power, this.power < 1 ? 1.6 : 8, dt)
    // the view
    I.peek = this.mode === 'talk' && this.airy; const look = this.mode === 'play' || this.mode === 'scope' || I.peek ? I.takeLook() : (I.takeLook(), { x: 0, y: 0 }); if (this.mode === 'title') { look.x = Math.cos(this.time * 0.22) * 0.0006; look.y = 0 }
    { if ((this.lookT -= dt) < 0 || this.mode !== 'play') this.heard = null; if (this.mode === 'play' && !P.seat && Math.hypot(P.vel.x, P.vel.z) < 0.9) { if (!this.heard) { let b = 7.5; for (const n of [...L.npcs, ...L.others()]) if (((n.a as { talking?: number }).talking ?? 0) > 0 && n.a.root.visible && !n.away && n.near < b && Math.abs(n.pos.y - P.pos.y) < 1.6) { b = n.near; this.heard = n; this.lookT = 2.2 } } this.rig.lean(this.heard && this.heard.pos, P.pos, this.heard && this.heard.headH < 1.1 ? 0.30 : 0.52) } else if (this.mode === 'play') this.rig.lean(null, P.pos) }
    this.rig.tight = this.town.indoor(P.pos); this.rig.perch = !this.rig.tight && this.town.aloft(P.pos) ? -1.4 : null; this.rig.cabin = !!this.town.data.cabin; this.rig.stage = this.open.on; this.rig.update(dt, P.pos, look, P.heading, P.seat || this.mode !== 'play' ? 0 : Math.hypot(P.vel.x, P.vel.z), P.seat ? 1.12 : 1.30); this.open.update(dt, P.pos, this.rig.cam.position, (!this.rig.shot && !this.rig.orbit || this.rig.hop) && this.mode !== 'scope' && this.mode !== 'title', (a, b) => Math.min(col.sweep(a, b, 0.05, 0.22), this.rig.shut(a, b), this.town.pressed(a, b)), !this.rig.cabin || this.rig.out); if (this.mode !== 'scope') { const a = P.a.aside; P.a.gone = a.step(dt, this.rig.gap < (a.off ? 0.98 : 0.84) - (this.rig.above ? 0.2 : 0), false); P.a.root.visible = a.k < 1 } this.clearShot(dt); this.place.crowd.step(dt, this.rig.cam)
    if (this.mode === 'scope') { const s = this.rig.scope!; const d = this.rig.cam.getWorldDirection(V()); void s; this.ui.scope(true, this.space.sight(d, this.rig.cam.position) || (this.time % 9 < 4 && !this.dragHint ? '' : '')) }
    this.space.update(dt, this.rig.cam.position); this.ui.face = this.hisFace(); this.ui.update(dt, this.rig.cam, this.w, this.h, (this.mode === 'talk' && !this.airy) || this.mode === 'scope'); this.promptAt(); this.yoo?.update(dt)
    const right = V(Math.cos(this.rig.yaw), 0, -Math.sin(this.rig.yaw)); this.sound.update(this.rig.cam.position, right, this.place.mix(), dt)
  }
  /** nobody who isn't in the conversation gets to stand in front of it. And nobody gets to stand in front of him, or in the camera. Going past is all right */
  private clearShot(dt: number) {
    const R = this.rig, P = this.player, c = R.cam.position, talk = this.party.length > 0, to = talk ? this.party[0].head() : null, free = this.mode === 'scope' || !!R.orbit, play = this.mode === 'play' && !R.shot && P.a.root.visible, chest = V(P.pos.x, P.pos.y + 0.74, P.pos.z), head = V(P.pos.x, P.pos.y + 1.16, P.pos.z), b: Bulk = { p: V(), h: 1, r: 0.3, w: 0.26 }
    const one = (a: Actor) => { const s = a.aside, far = b.p.distanceTo(c) > 7; if (far && !s.k) return; let now = false, soon = false
      if (!free && !far) { now = inside(b, c, b.r * (s.off ? 1.3 : 1)) || !!to && through(b, c, to, b.r + (s.off ? 0.36 : 0.25), 0.6); soon = !now && play && through(b, c, chest, b.w * (s.off ? 1.4 : 1)) && through(b, c, head, b.w * (s.off ? 1.4 : 1)) } a.gone = s.step(dt, now, soon) }
    for (const n of [...this.place.npcs, ...this.place.others()]) { const a = n.a as Actor; if (!a?.aside || !a.root.visible && !a.gone) continue; if (this.party.includes(n)) { if (a.gone) a.gone = a.aside.step(dt, false, false); continue } const k = a.root.scale.y; b.p.copy(n.pos); b.h = n.solid.y1 - n.solid.y0; b.r = Math.max(n.radius, n.card.face?.[1] * k * 0.9 || 0) + 0.2; b.w = Math.max(0.2, n.radius * 0.85); one(a) }
    for (const e of this.place.crowd.all) { if (!e.shown) continue; e.root.getWorldPosition(b.p); b.h = (1.42 - 0.45 * sat(e.sit)) * e.size; b.r = 0.32 * e.size + 0.2; b.w = 0.25 * e.size; one(e) }
  }
  private scan() {
    /* somebody else is doing the walking */ if (this.player.held && !this.player.seat) { this.near = null; return }
    const P = this.player, f = this.rig.forward(), hd = V(Math.sin(P.yaw), 0, Math.cos(P.yaw)); let best = 1e9, b: Spot | null = null; const still = Math.hypot(P.vel.x, P.vel.z) < 0.7; if (P.grounded || P.seat) for (const s of this.place.spots) { if (P.seat && (this.rig.shot || !s.seated?.()) || s.on && !s.on()) continue; const shy = !P.seat && !!s.shy?.(); if (shy && !still && s !== this.near) continue; const a = s.at(), dx = a.x - P.pos.x, dz = a.z - P.pos.z, d = Math.hypot(dx, dz), dy = a.y - P.pos.y; if (d > s.r + (s === this.near ? 0.25 : 0) || dy < -0.5 || dy > (s.tall ? 9 : 3.6)) continue; const n = Math.max(d, 0.01), v = Math.max((dx * hd.x + dz * hd.z) / n, ((dx * f.x + dz * f.z) / n) * 0.9); if (P.seat ? false : shy ? v < 0.55 : v < -0.1 && d > 0.8) continue; const sc = d / s.r + (1 - v) * 0.7 - (s === this.near ? 0.12 : 0) - (s.kind === 'talk' ? 0.22 : 0) + (shy ? 1.5 : 0) - (s.first ? 3 : 0); if (sc < best) { best = sc; b = s } }
    if (b !== this.near) { this.near = b; if (b) this.sound.tick() }
  }
  /** the label's about the thing, not about his face. If they're in the same place the label goes over the top of his head, or beside it when there's no room up there */
  private offFace(s: Spot, x: number, y: number) {
    const f = this.ui.face; let dx = 0, dy = 0
    if (f) { const c = (f[0] + f[2]) / 2, r = (f[2] - f[0]) / 2 + this.ui.promptW / 2; if (Math.abs(x - c) < r && y > f[1] && y - 44 < f[3]) { if (f[1] > 74) dy = f[1] - y; else dx = c + (x < c ? -r : r) - x } }
    const o = this.aside; if (o.s !== s) { o.s = s; o.x = dx; o.y = dy } else { o.x += (dx - o.x) * 0.2; o.y += (dy - o.y) * 0.2 } return [x + o.x, y + o.y]
  } private aside: { s: Spot | null; x: number; y: number } = { s: null, x: 0, y: 0 }
  /** where his face is on the screen, crest to chin, if you can see it: nothing with words on it belongs there */
  private hisFace(): number[] | null {
    const P = this.player; if (this.mode !== 'play' || P.a.gone >= 0.5 || P.seat || !P.a.root.visible) return null; const at = (h: number) => { const v = P.pos.clone(); v.y += h; v.project(this.rig.cam); return { x: (v.x * 0.5 + 0.5) * this.w, y: (0.5 - v.y * 0.5) * this.h, z: v.z } }, a = at(1.78), b = at(0.98), r = (b.y - a.y) * 0.68
    return a.z < 1 && b.y - a.y > 30 ? [a.x - r, a.y, a.x + r, b.y] : null
  }
  private promptAt() { if (this.mode === 'toy') return; const s = this.near; if (this.mode === 'play' && this.player.seat && this.rig.shot) { this.ui.setPrompt({ x: this.w / 2, y: this.h - 34, verb: this.player.seat.how === 'lie' ? 'Get up' : 'That\u2019ll do', kind: 'jump' }); return } if (!s || this.mode !== 'play') { this.ui.setPrompt(null); return } const p = s.at().clone().project(this.rig.cam); let x = (p.x * 0.5 + 0.5) * this.w, y = (0.5 - p.y * 0.5) * this.h; if (p.z > 1) { x = this.w / 2; y = this.h * 0.4 } [x, y] = this.offFace(s, x, y); this.ui.setPrompt({ x: clamp(x, 110, this.w - 110), y: clamp(y, 74, this.h * 0.80), verb: s.verb, kind: s.kind, quiet: [s.who, s.also].some(n => n && this.ui.saying(n)) }) }
  /** the wall that isn't there: one lot of rooms for each place */ get open() { let s = this.opens.get(this.town); if (!s) this.opens.set(this.town, (s = new Cutaway(this.town.data.indoors, this.town.col, this.town.nodes))); return s } private opens = new WeakMap<object, Cutaway>()
  private thrift = new Thrift(); private view = new THREE.Frustum(); private viewM = new THREE.Matrix4(); private ball = new THREE.Sphere()
  private castAt = V(); private castT = -1
  /** which way shadows fall: away from the big light in the ribs, or from whichever lamp is nearer */
  private lean(p: THREE.Vector3) {
    const c = U.uCast.value, air = this.place.air; if (U.uStyle.value < 0.5 || !air) { c.copy(U.uKey.value); return } const q = p.clone(); q.y += 1.1; const l = air.from(q, V()), k = U.uKey.value, w = (U.uKeyC.value.y + 0.02) * air.open(q); l.addScaledVector(k, w); l.y = Math.max(l.y, l.length() * 0.62, 0.02); l.normalize()
    if (this.castT < 0 || this.castAt.distanceToSquared(p) > 25) c.copy(l); else c.lerp(l, 1 - Math.exp(-Math.min(0.1, Math.max(0, U.uTime.value - this.castT)) * 3)).normalize(); this.castT = U.uTime.value; this.castAt.copy(p)
  }
  /** nobody behind the camera needs a body. Their shadows still do, so there's plenty to spare */
  private cull(cam: THREE.PerspectiveCamera) { const near = (this.input.touch ? 24 : 40) * (48 / cam.fov); cam.updateMatrixWorld(); this.view.setFromProjectionMatrix(this.viewM.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); for (const n of [...this.place.npcs, ...this.place.others()]) { const m = n.a?.model; if (!m || !n.a.root.visible) continue; if (n === this.speaker) { m.visible = true; n.a.distant = false; continue } this.ball.center.copy(n.pos); this.ball.center.y += 1; this.ball.radius = 3.2; if ((m.visible = this.view.intersectsSphere(this.ball))) n.a.distant = n.pos.distanceTo(cam.position) > near + (n.a.far ? -1 : 1) } }
  render() {
    const r = this.r, cam = this.rig.cam, P = this.open.side?.in ?? this.player.pos; r.info.reset(); { const D = U.uDuck.value, e = cam.position; D[1].set(P.x, P.y, P.z, 0); D[0].set(e.x, e.y, e.z, this.mode === 'play' && !this.town.data?.quiet ? 1 : 0) } this.cull(cam); this.place.crowd.draw(cam); const f = this.rig.forward(); this.lean(P); this.shadow.render(r, this.scene, P.clone().addScaledVector(f, 5)); const low = this.settings.quality === 'Low' || (this.settings.quality === 'Auto' && (this.size.lean || this.size.scale < 0.95)); const t = this.input.touch, high = this.place.lofty; this.town.reach.value = high ? (low || t ? 18 : 28) : low ? 25 : t ? 32 : 41; this.town.plants?.update(cam, high ? 24 : low ? 26 : t ? 32 : 40, high ? 9 : low ? 11 : t ? 15 : 21); this.thrift.update(this.place.g, cam, this.h, high ? 13 : low ? 20 : t ? 28 : 56, high ? (t || low ? 14 : 24) : low ? 28 : t ? 38 : 84, high ? this.player.pos.y - 6 : -1e9)
    const ink = this.rig.portrait ? 0.80 : 1; U.uInk.value.set(3.4, 1.0, (2 * Math.tan(rad(cam.fov / 2)) / 1080) * ink, 0.62); const px = r.getPixelRatio(); U.uRes.value.set(this.w * px, this.h * px * 1); r.setViewport(0, 0, this.w, this.h); r.setScissorTest(false); r.setClearColor(SPACE); r.clear(); this.open.aim(cam, this.w * px, this.h * px, this.player.pos); r.render(this.scene, cam); this.open.rest(); this.calls = [r.info.render.triangles, r.info.render.calls]
    if (this.speaker && this.ui.talking) this.portrait(this.speaker)
  } calls = [0, 0]
  /** the speaker's face, live, in the corner of the dialogue box */
  private portrait(n: Npc) {
    const b = this.ui.frame.getBoundingClientRect(), bw = parseFloat(getComputedStyle(this.ui.frame).borderLeftWidth) || 4, s = b.width - bw * 2 + 2; if (s < 20) return; const x = b.left + bw - 1, y = this.h - (b.bottom - bw + 1), [up, half] = n.card.face, k = n.a.root.scale.y, c = this.face3, h = n.head(), a = n.a as any, yaw = n.yaw + clamp((a.headYaw ?? 0) * 0.75, -0.9, 0.9) - 0.20, D = (half * k) / Math.tan(rad(11)); h.y += up * k; c.position.set(h.x + Math.sin(yaw) * D, h.y + 0.05, h.z + Math.cos(yaw) * D); c.lookAt(h); c.layers.set(FACE); c.updateMatrixWorld()
    const r = this.r, col = new THREE.Color().setStyle(n.card.colour, THREE.NoColorSpace as any).lerp(new THREE.Color(0.98, 0.90, 0.72), 0.55), px = r.getPixelRatio(); U.uInk.value.z = ((2 * Math.tan(rad(11))) / s) * 0.72; U.uRes.value.set(s * px, s * px); r.setViewport(x, y, s, s); r.setScissor(x, y, s, s); r.setScissorTest(true); r.setClearColor(col); r.clear(); r.render(this.scene, c); r.setScissorTest(false)
  }
  // --- the same, for a much smaller screen
  private booth = new THREE.Scene(); private film = new Map<number, THREE.WebGLRenderTarget>(); private snaps = new Map<string, { d: Uint8Array; t: number }>()
  /** a small square picture of somebody's face, wherever they are. A new one ten times a second, if anybody's looking */
  snap(n: Npc, s: number): Uint8Array | null {
    const key = n.card.id + s; let q = this.snaps.get(key); if (q && this.time - q.t < 0.09) return q.d; if (!q) this.snaps.set(key, (q = { d: new Uint8Array(s * s * 4), t: 0 })); q.t = this.time; let F = this.film.get(s); if (!F) this.film.set(s, (F = new THREE.WebGLRenderTarget(s, s, { depthBuffer: true })))
    const r = this.r, root = n.a.root, m = n.a.model, c = this.face3, k = root.scale.y, [up, half] = n.card.face, was = [root.visible, m.visible, n.a.far], h = n.head(), D = (half * 1.10 * k) / Math.tan(rad(11)), Q = n.a.bones.head?.getWorldQuaternion(new THREE.Quaternion()) ?? new THREE.Quaternion().setFromEuler(new THREE.Euler(0, n.yaw, 0)); h.addScaledVector(V(0, 1, 0).applyQuaternion(Q).lerp(V(0, 1, 0), 0.3), up * k); root.visible = m.visible = true; n.a.distant = false; c.position.copy(h).addScaledVector(V(-0.22, 0.05, 1).normalize().applyQuaternion(Q), D); c.lookAt(h); c.layers.enableAll(); c.updateMatrixWorld(); this.booth.children = [root]
    const ink = U.uInk.value.z, res = U.uRes.value.clone(), pw = U.uPower.value; U.uPower.value = 1; U.uInk.value.z = ((2 * Math.tan(rad(11))) / s) * 0.40; U.uRes.value.set(s, s); r.setRenderTarget(F); r.setClearColor(0x000000, 0); r.clear(); r.render(this.booth, c); r.readRenderTargetPixels(F, 0, 0, s, s, q.d); r.setRenderTarget(null); r.setClearColor(SPACE, 1); U.uInk.value.z = ink; U.uRes.value.copy(res); U.uPower.value = pw; this.booth.children = []; root.visible = was[0]; m.visible = was[1]; n.a.distant = was[2]; return q.d
  }
  resize() { this.w = innerWidth; this.h = innerHeight; this.yoo?.y.resize(this.w, this.h); if (!this.r) return; this.r.setPixelRatio(this.size.scale); this.r.setSize(this.w, this.h, false); this.rig?.resize(this.w, this.h); this.studio?.resize(this.w, this.h); this.shelf?.resize(this.w, this.h); this.gp?.resize(this.w, this.h) }
  /** trade resolution for smoothness, a little at a time */
  private pace(ms: number) { if (this.settings.quality === 'Auto' && this.size.tick(ms)) this.resize() }
}
export { CARDS, sat }
export type { Wear }
