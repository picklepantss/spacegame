/** The Planning Office's shelf. Six neighbourhoods that might be, each the size it would really be, with people put in to see how they get on. You turn them round with a finger. Fetched the first time somebody opens it. */
import * as THREE from 'three'
import './shelf.css'
import { progress } from '../core/assets'
import { clamp, damp, rad, wrap } from '../core/math'
import type { Game } from '../game'
import { Ears, Guest, Party } from '../life/party'
import { Crowd } from '../render/crowd'
import { look, setLook } from '../render/look'
import { U } from '../render/shared'
import { SPACE } from '../world/space'
import { Town } from '../world/town'
import { cast } from './folk'
import { MODELS, Model, Peek, TOGETHER, WHO } from './shelf-cast'

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), el = <K extends keyof HTMLElementTagNameMap>(t: K, c = '', text = '', to?: HTMLElement) => { const e = document.createElement(t); if (c) e.className = c; if (text) e.textContent = text; to?.append(e); return e }
interface Room { party: Party; mid: THREE.Vector3; r: number }
interface Set { m: Model; town: Town; rooms: Room[]; who: Map<string, Guest>; also: ((dt: number, t: number) => void)[] }
/** where the camera is, said the way a hand thinks of it: looking at this, from over there, this far off */
interface Eye { at: THREE.Vector3; yaw: number; pitch: number; d: number; fov: number }

export class Shelf {
  root = el('div', 'shelf'); private pad = el('div', 'sh-pad', '', this.root); private top = el('div', 'sh-top', '', this.root); private name = el('b', '', '', this.top); private line = el('span', '', '', this.top); private door = el('i', '', '', this.top); private row = el('div', 'sh-row', '', this.root); private dots = el('div', 'sh-dots', '', this.root)
  scene = new THREE.Scene(); cam = new THREE.PerspectiveCamera(40, 1, 0.12, 2600); private crowd = new Crowd(); private sets = new Map<string, Promise<Set>>(); now: Set | null = null; private k = 0; private w = 1; private h = 1; private t = 0; /** how long since anybody touched it */ private left = 0; private spin = 0; private busy = false; peek = -1
  eye: Eye = { at: V(), yaw: 0, pitch: 0.3, d: 40, fov: 40 }; goal: Eye = { at: V(), yaw: 0, pitch: 0.3, d: 40, fov: 40 }; private pace = 9; private touches = new Map<number, { x: number; y: number }>(); private quiet = 0; private calm = matchMedia('(prefers-reduced-motion: reduce)').matches
  constructor(private G: Game, private done: () => void) {
    const b = el('button', 'sh-x', 'Done', this.root); b.onclick = () => this.leave(); for (const [c, n, s] of [['sh-prev', 'The one before', -1], ['sh-next', 'The next one', 1]] as const) { const a = el('button', c, '', this.root); a.innerHTML = `<svg viewBox="0 0 40 40" aria-hidden="true"><path d="${s < 0 ? 'M26 7 12 20l14 13' : 'M14 7l14 13-14 13'}"/></svg>`; a.ariaLabel = n; a.onclick = () => void this.show(this.k + s) }
    this.hands(); this.scene.add(this.crowd.g)
  }
  async open(id = '') {
    const G = this.G; progress.again(); progress.on = p => G.ui.loading(p * 0.98); await this.crowd.things.load(); G.place.crowd.go(); G.place.g.removeFromParent(); this.scene.add(G.space.g); G.space.g.position.set(0, -34, -52); document.body.append(this.root); document.body.classList.add('shelving'); this.crowd.arrive(); addEventListener('keydown', this.key); this.k = Math.max(0, MODELS.findIndex(m => m.id === id)); await this.show(this.k, true)
  }
  leave() {
    if (this.busy) return; const G = this.G; removeEventListener('keydown', this.key); this.crowd.go(); this.now?.town.g.removeFromParent(); this.now = null; for (const id of [...this.sets.keys()]) this.forget(id); G.ui.clearBarks(); G.space.g.position.set(0, 0, 0); G.scene.add(G.space.g); this.root.remove(); document.body.classList.remove('shelving'); G.scene.add(G.place.g); G.place.crowd.arrive(); G.place.town.activate(); this.done()
  }
  private key = (e: KeyboardEvent) => { if (e.code === 'ArrowLeft') void this.show(this.k - 1); else if (e.code === 'ArrowRight') void this.show(this.k + 1); else if (e.code === 'Escape') { if (this.peek >= 0) this.back(); else this.leave() } }
  resize(w: number, h: number) { this.w = w; this.h = h; this.cam.aspect = w / h; if (this.now) { if (this.peek < 0) this.back(true); else this.go(this.now.m.views[this.peek], true) } }
  /** the next one along */
  async show(k: number, first = false) {
    if (this.busy) return; this.busy = true; const n = MODELS.length; k = ((k % n) + n) % n; const m = MODELS[k], G = this.G; if (!first) await G.ui.dark(true); G.ui.clearBarks(); const old = this.now; try { const s = await this.fetch(m); if (old && old !== s) { old.town.g.removeFromParent(); for (const g of old.who.values()) g.e.shown = false } const by = [-1, 0, 1].map(d => MODELS[(k + d + n) % n].id); for (const id of [...this.sets.keys()]) if (!by.includes(id)) this.forget(id)
      this.now = s; this.k = k; this.scene.add(s.town.g); s.town.activate(); for (const g of s.who.values()) g.e.shown = true; this.words(); this.back(true); for (let i = 0; i < 24; i++) this.step(0.05); this.G.r.compile(this.scene, this.cam) } catch (e) { console.error(e) } this.busy = false; if (!first) await G.ui.dark(false); void this.fetch(MODELS[(k + 1) % n]).then(() => { if (this.now) { this.now.town.activate(); return } /* they left while it was being built */ this.crowd.go(); G.place.crowd.arrive(); G.place.town.activate() }).catch(() => {})
  }
  /** back in its box. Only the one that's out and the two beside it are kept */
  private forget(id: string) { const q = this.sets.get(id); this.sets.delete(id); void q?.then(s => { s.town.free(); for (const g of s.who.values()) { g.e.shown = false; this.crowd.leave(g.e) } }).catch(() => {}) }
  private fetch(m: Model) { let s = this.sets.get(m.id); if (!s) this.sets.set(m.id, (s = this.build(m))); return s }
  private async build(m: Model): Promise<Set> {
    const town = await new Town().load('slice_' + m.id); for (let i = 0; i < 256; i++) town.held.add(i); town.reach.value = 400; const kinds = (town as unknown as { kinds: number[] }).kinds; kinds.forEach((k, i) => { if (k === 0) town.setPane(i, 0) }); const s: Set = { m, town, rooms: [], who: new Map(), also: [] }
    const at = new Map(((town.data as { folk: { id: string; p: [number, number, number]; yaw: number; h: number; k: number }[] }).folk ?? []).map(f => [f.id, f])); for (const [id, f] of at) { const c = WHO[id]; if (!c) continue; const g = await cast(c, f.k); g.e.root.position.set(...f.p); g.e.root.rotation.y = f.yaw; g.e.perch(f.h > 0.1 ? f.h : 0, { swing: c.swing ?? 0 }); g.e.shown = false; g.e.shade = f.h < 0.1 || id.startsWith('aur.sun'); this.crowd.join(g.e); s.who.set(id, g) }
    for (const { who, o } of TOGETHER[m.id]) { const L = who.map(w => s.who.get(w)).filter(Boolean) as Guest[]; if (!L.length) continue; const mid = V(); for (const g of L) mid.add(g.e.root.position); mid.divideScalar(L.length); mid.y += 0.9; const party = new Party(L, o); party.ears = this.ears(); s.rooms.push({ party, mid, r: Math.max(...L.map(g => g.e.root.position.distanceTo(mid))) }) } this.life(s); return s
  }
  private ears(): Ears { const G = this.G; return { near: 0, face: null, say: (g, t, secs) => { G.ui.bark(g, () => V(g.face.x, g.face.y + 0.42 * Math.max(0.6, g.e.size), g.face.z), t, secs); G.sound.blip(g.voice.hz, g.voice.wave, g.face) }, hum: (g, k) => { const d = g.face.distanceTo(this.cam.position); if (this.quiet > 0 || d > 14) return; this.quiet = 0.3; G.sound.chat(g.voice.hz * (0.8 + 0.3 * k), g.voice.wave ?? 'triangle', g.face) } } }
  /** the few who don't keep still */
  private life(s: Set) {
    const at = (id: string) => s.who.get(id), T = s.town
    for (const id of ['rim.net0', 'rim.net1']) { const g = at(id); if (g) { const e = g.e; e.lie = 1; e.bed = { h: 0.16, z: 0.45 }; e.sit = 0; e.root.rotation.y += Math.PI } } // looking up, in a net, at a very long way
    const b = at('hill.bounce'), h = T.nodes.get('hopper'); if (b && h) { const y = h.position.y, p = b.e.root.position, y0 = p.y; s.also.push((_, t) => { const q = Math.abs(Math.sin(t * 3.1)), k = 1 - 0.20 * Math.max(0, 1 - q * 5); h.position.y = y + q * 0.62; h.scale.set(1 + (1 - k) * 0.6, k, 1 + (1 - k) * 0.6); p.y = y0 + q * 0.62 - (1 - k) * 0.8 }) }
    const c = at('aur.climb'); if (c) { const p = c.e.root.position, y = p.y, z = p.z; s.also.push((dt, t) => { const q = (t * 0.10) % 1, up = q < 0.7 ? q / 0.7 : 1 - (q - 0.7) / 0.3; p.y = y - 0.9 + up * 1.7; p.z = z + 0.45 - up * 0.85; c.e.speed = damp(c.e.speed, 0, 5, dt) }) }
    const race = [T.nodes.get('boat0'), T.nodes.get('boat1')]; if (race[0] && race[1]) { const P = new THREE.CatmullRomCurve3([[5.72, -6.7], [5.3, -7.5], [4.5, -8.5], [4.0, -9.7], [3.72, -10.8], [3.5, -11.35]].map(([x, y]) => V(x, 0.16, -y))), p = V(), q = V(), b = race[1], y0 = b.rotation.y; s.also.push((_, t) => { const k = (t * 0.075) % 1.12, a = race[0]!; if (k < 1) { P.getPoint(k, p); P.getPoint(Math.min(1, k + 0.02), q); a.position.set(p.x + Math.sin(t * 1.7) * 0.05, 0.16 + Math.sin(t * 3.1) * 0.012, p.z); a.rotation.set(0, Math.atan2(q.x - p.x, q.z - p.z) + Math.sin(t * 2.3) * 0.22, Math.sin(t * 2.7) * 0.10); a.visible = true } else { const f = (k - 1) / 0.12; a.position.y = 0.16 - f * f * 7; a.position.z += 0.03; a.rotation.x = -f * 2.4 } b.rotation.set(Math.sin(t * 5.3) * 0.05, y0 + Math.sin(t * 2.1) * 0.12, Math.sin(t * 4.1) * 0.09) }) }
    const n = at('dock.gran'); if (n) { const e = n.e, yaw = e.root.rotation.y; s.also.push((_, t) => { e.root.rotation.y = yaw + Math.sin(t * 0.5) * 0.5 }) }
    for (const [id, dx, dz, secs] of [['dock.walk0', 0, 9, 22], ['dock.walk1', 0, -7, 26], ['old.late', 0, 0, 1]] as const) { const g = at(id); if (!g || !dz) continue; const p = g.e.root.position, a = p.clone(), e = g.e; let was = p.clone(); s.also.push((dt, t) => { const q = 0.5 - 0.5 * Math.cos((t / secs) * Math.PI * 2); p.set(a.x + dx * q, a.y, a.z + dz * q); const v = p.distanceTo(was) / Math.max(dt, 1e-3); if (v > 0.06) e.root.rotation.y += wrap(Math.atan2(p.x - was.x, p.z - was.z) - e.root.rotation.y) * (1 - Math.exp(-6 * dt)); e.speed = damp(e.speed, Math.min(1.4, v), 8, dt); was = p.clone() }) }
    for (const [id, y] of [['com.umber', 0], ['old.bench', 0]] as const) { const g = at(id); if (g) g.e.shade = !y }
  }
  private words() {
    const m = this.now!.m; this.name.textContent = m.n; this.line.textContent = m.line; this.door.textContent = m.door; this.row.textContent = ''; m.views.forEach((v, i) => { const b = el('button', 'sh-chip', v.n, this.row); b.onclick = () => { if (this.peek === i) this.back(); else this.go(v, false, i) } }); this.dots.textContent = ''; MODELS.forEach((_, i) => el('i', i === this.k ? 'on' : '', '', this.dots)); this.row.scrollLeft = 0
  }
  /** a camera there, looking at this, as somebody turning a model would have it */
  private aim(from: number[], at: number[], fov: number, wide: number, room = 9) {
    const A = V(...(at as [number, number, number])), d = V(...(from as [number, number, number])).sub(A), l = d.length(), a = this.w / this.h, k = a >= wide ? 1 : Math.min(room, Math.pow(wide / a, 0.62)), tall = a < 1; /* held upright, a close-up sees more by opening its eyes wider: there's usually somebody's washing behind it */ if (tall && room < 9) fov = Math.min(84, (Math.atan(Math.tan(rad(fov / 2)) * clamp(0.9 / a, 1, 2.1)) * 360) / Math.PI); else if (tall) fov *= 1.12; return { at: A, yaw: Math.atan2(d.x, d.z), pitch: Math.asin(d.y / l), d: l * k, fov }
  }
  private set(e: Eye, cut: boolean, pace = 2.6) { this.goal = e; this.pace = pace; this.left = 0; this.spin = 0; if (cut) { this.eye = { ...e, at: e.at.clone() } } else this.eye.yaw = e.yaw + wrap(this.eye.yaw - e.yaw) }
  /** closer: one of the places worth looking */
  go(v: Peek, cut = false, i = this.peek) { this.peek = i; const [a, b, f] = (this.w < this.h && v.up) || [v.from, v.at, v.fov]; this.set(this.aim(a, b, f, 1.35, v.room ?? 1.25), cut); this.mark() }
  /** and all of it again */
  back(cut = false) { this.peek = -1; const m = this.now!.m; this.set(this.aim(m.from, m.at, 40, 1.65), cut); this.mark() }
  private mark() { [...this.row.children].forEach((b, i) => b.classList.toggle('on', i === this.peek)); this.root.classList.toggle('in', this.peek >= 0) }
  /** what's under a finger, as far away as whatever's being looked at */
  private under(x: number, y: number) { const c = this.cam, r = V((x / this.w) * 2 - 1, 1 - (y / this.h) * 2, 0.5).unproject(c).sub(c.position).normalize(), f = c.getWorldDirection(V()); return c.position.clone().addScaledVector(r, this.goal.d / Math.max(0.2, r.dot(f))) }
  private zoom(k: number, x: number, y: number) { const g = this.goal, d = clamp(g.d * k, 1.6, 78), p = this.under(x, y); if (d < g.d) g.at.lerp(p, 1 - d / g.d); g.d = d; g.at.clampLength(0, 26); this.pace = 12; this.left = 0 }
  /** one finger turns it, two bring it closer or push it along. A wheel does what you'd think */
  private hands() {
    const T = this.touches, P = this.pad; let gap = 0, mx = 0, my = 0
    P.addEventListener('pointerdown', e => { T.set(e.pointerId, { x: e.clientX, y: e.clientY }); P.setPointerCapture(e.pointerId); gap = 0; this.spin = 0; this.left = 0 }); const up = (e: PointerEvent) => { T.delete(e.pointerId); gap = 0 }; P.addEventListener('pointerup', up); P.addEventListener('pointercancel', up)
    P.addEventListener('pointermove', e => {
      const t = T.get(e.pointerId); if (!t) return; const g = this.goal, dx = e.clientX - t.x, dy = e.clientY - t.y, s = Math.min(this.w, this.h); t.x = e.clientX; t.y = e.clientY; this.left = 0; this.pace = 14
      if (T.size === 1) { g.yaw -= (dx / s) * 3.4; g.pitch = clamp(g.pitch + (dy / s) * 2.4, -1.15, 1.35); this.spin = clamp(-(dx / s) * 3.4 * 34, -2.6, 2.6) } else if (T.size === 2) { const [a, b] = [...T.values()], d = Math.hypot(a.x - b.x, a.y - b.y), x = (a.x + b.x) / 2, y = (a.y + b.y) / 2; if (gap) { this.zoom(gap / d, x, y); const c = this.cam, u = V(1, 0, 0).applyQuaternion(c.quaternion), v = V(0, 1, 0).applyQuaternion(c.quaternion), k = (2 * Math.tan(rad(c.fov / 2)) * g.d) / this.h; g.at.addScaledVector(u, -(x - mx) * k).addScaledVector(v, (y - my) * k).clampLength(0, 26) } gap = d; mx = x; my = y }
    }); P.addEventListener('wheel', e => { e.preventDefault(); this.zoom(Math.exp(clamp(e.deltaY, -160, 160) * 0.0016), e.clientX, e.clientY) }, { passive: false })
  }
  private step(dt: number) {
    const S = this.now; if (!S) return; const G = this.G, e = this.eye, g = this.goal, c = this.cam; this.t += dt; this.left += dt; U.uTime.value += dt; U.uPower.value = 1; this.quiet -= dt; for (const s of U.uShy.value) s.z = 0; for (const s of U.uSpark.value) s.y = -99
    if (!this.touches.size) { g.yaw += this.spin * dt; this.spin *= Math.exp(-3.2 * dt); if (!this.calm && this.peek < 0 && this.left > 4) g.yaw += dt * 0.07 * clamp((this.left - 4) / 3, 0, 1) }
    const k = 1 - Math.exp(-this.pace * dt); e.at.lerp(g.at, k); e.yaw += (g.yaw - e.yaw) * k; e.pitch += (g.pitch - e.pitch) * k; e.d *= Math.pow(g.d / e.d, k); e.fov += (g.fov - e.fov) * k; const q = this.peek >= 0 && !this.calm ? Math.sin(this.t * 0.35) * 0.018 : 0, y = e.yaw + q; c.fov = e.fov; c.position.set(e.at.x + Math.sin(y) * Math.cos(e.pitch) * e.d, e.at.y + Math.sin(e.pitch) * e.d, e.at.z + Math.cos(y) * Math.cos(e.pitch) * e.d); c.lookAt(e.at); c.setViewOffset(this.w, this.h, 0, this.h * (this.h > this.w ? 0.035 : 0.045), this.w, this.h); c.updateProjectionMatrix(); c.updateMatrixWorld()
    S.town.update(dt, [], c.position); for (const f of S.also) f(dt, this.t); const at = V(); for (const r of S.rooms) { const d = c.position.distanceTo(r.mid), P = r.party, E = P.ears, p = at.copy(r.mid).project(c), seen = p.z < 1 && Math.abs(p.x) < 0.95 && Math.abs(p.y) < 0.95; E.near = seen ? clamp(1.7 - d / (9 + r.r * 1.4), 0, 1) * (this.peek < 0 ? 1 : clamp(2.4 - (r.mid.distanceTo(e.at) - r.r) / 1.6, 0, 1)) : 0; E.face = E.near > 0.45 ? c.position : null; P.update(dt) }
    this.crowd.step(dt, c); G.space.update(dt, c.position); G.ui.update(dt, c, this.w, this.h, false); G.sound.update(c.position, V(Math.cos(e.yaw), 0, -Math.sin(e.yaw)), { music: null, inside: false, open: 0, engine: { p: V(0, -99, 0), v: 0 }, hum: null, awake: false, water: null } as never, dt)
  }
  frame(dt: number) { this.step(dt); this.render() }
  render() {
    const G = this.G, r = G.r, c = this.cam, S = this.now; if (!S) return; r.info.reset(); U.uThin.value = 0; this.crowd.draw(c); const near = this.eye.d < 24; U.uCast.value.copy(U.uKey.value); if (near) G.shadow.render(r, this.scene, this.eye.at); U.uShadowOn.value = near ? 1 : 0; S.town.plants?.update(c, 200, G.input.touch ? 22 : 34)
    U.uInk.value.set(3.4, 1.0, ((2 * Math.tan(rad(c.fov / 2))) / 1080) * (this.h > this.w ? 0.8 : 1), 0.62); const px = r.getPixelRatio(); U.uRes.value.set(this.w * px, this.h * px); r.setViewport(0, 0, this.w, this.h); r.setScissorTest(false); r.setClearColor(SPACE); r.clear(); r.render(this.scene, c); this.calls = [r.info.render.triangles, r.info.render.calls]
  } calls = [0, 0]
  /** for taking pictures: stand exactly there */
  pose(from: number[], at: number[], fov: number) { const A = V(...(at as [number, number, number])), d = V(...(from as [number, number, number])).sub(A), l = d.length(); this.set({ at: A, yaw: Math.atan2(d.x, d.z), pitch: Math.asin(d.y / l), d: l, fov }, true); this.calm = true } /** repaint it */ repaint() { if (this.now) setLook(look.id, this.now.town.air) }
}
