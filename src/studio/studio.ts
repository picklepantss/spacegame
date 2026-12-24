/** The rehearsal room's controls. Loaded only when somebody opens it, from the pause menu or from acting.html. */
import * as THREE from 'three'
import './studio.css'
import type { Gesture } from '../acting/clips'
import { Emotion, FAMILIES } from '../acting/expressions'
import type { Sound } from '../core/audio'
import { clamp } from '../core/math'
import { Room, SceneId, SCENES, WHO, Who } from './room'

const el = <K extends keyof HTMLElementTagNameMap>(t: K, c = '', text = '', parent?: HTMLElement) => { const e = document.createElement(t); if (c) e.className = c; if (text) e.textContent = text; parent?.append(e); return e }
const NAMES: Record<Who, string> = { ham: 'Ham', plunk: 'Plunk', iris: 'Iris' }, COL: Record<Who, string> = { ham: '#35a79c', plunk: '#8d5fb0', iris: '#87a324' }
const MOVES: Record<string, Gesture[]> = {
  'Say it with hands': ['wave', 'bigwave', 'point', 'beckon', 'offer', 'shrug', 'halfshrug', 'palms', 'beat', 'thisbig', 'exasperated', 'count', 'flick', 'tada'], 'Stand like you mean it': ['fold', 'hips', 'onehip', 'behind', 'tap', 'think', 'nails', 'scratch', 'rubneck', 'bellyrub'],
  'Mostly head': ['nod', 'shake', 'tilt', 'eyeroll', 'lookaway', 'doubletake', 'sigh', 'facepalm', 'yawn'], 'Whole body': ['startle', 'recoil', 'cower', 'flail', 'stifle', 'laugh', 'bounce', 'pump', 'clap', 'stomp', 'pushbox', 'munch', 'stretch', 'shiver'],
}
const NICE: Partial<Record<Gesture, string>> = { bigwave: 'big wave', halfshrug: 'half shrug', palms: 'open palms', thisbig: 'this big', onehip: 'hand on hip', rubneck: 'rub neck', bellyrub: 'belly rub', eyeroll: 'eye roll', lookaway: 'look away', doubletake: 'double take', pushbox: 'sly foot', behind: 'hands behind', stifle: 'hold it in', tada: 'ta-da' }
const LINES: Record<Who, [string, Emotion][]> = {
  ham: [['Is it meant to be making that noise?', 'curious'], ['I can fix that! Probably!', 'excited'], ['It wasn\u2019t me. It was near me.', 'guilty']], plunk: [['I once ate a pizza this big. By accident.', 'proud'], ['Are you going to finish that?', 'innocent'], ['We\u2019re all going to be late and I don\u2019t have shoes!', 'panicked']],
  iris: [['Fascinating. Stop talking.', 'bored'], ['I\u2019m not angry. This is just my face.', 'sarcastic'], ['You did what to the bus?', 'disbelief']],
}

export class Studio {
  root = el('div', 'studio'); room: Room; private tab = 'faces'; private body: HTMLElement; private bub: HTMLElement; private read: HTMLElement; private bar: HTMLElement; private k = 1; private emotion: Emotion | null = null; private showNums = false; private w = 1; private h = 1; private ready = false; private tick = 0; private pinch = 0; private touches = new Map<number, { x: number; y: number }>()
  constructor(private r: THREE.WebGLRenderer, private sound: Sound | null, private close: (() => void) | null) {
    this.room = new Room(r); const R = this.root; this.bub = el('div', 'st-say', '', R); this.read = el('div', 'st-read', '', R); const p = el('div', 'st-panel', '', R), top = el('div', 'st-top', '', p); for (const w of WHO) { const b = el('button', 'st-who', NAMES[w], top); b.dataset.w = w; b.style.setProperty('--c', COL[w]); b.onclick = () => this.pick(w) } if (close) { const b = el('button', 'st-x', 'Done', top); b.onclick = () => this.leave() }
    const tabs = el('div', 'st-tabs', '', p); for (const [k, n] of [['faces', 'Faces'], ['moves', 'Moves'], ['walk', 'Walk and talk'], ['scenes', 'Scenes']]) { const b = el('button', '', n, tabs); b.dataset.t = k; b.onclick = () => { this.tab = k; this.fill() } }
    this.body = el('div', 'st-body', '', p); this.bar = el('div', 'st-bar', '', p); this.controls(); this.gestures()
  }
  async open() { document.body.append(this.root); document.body.classList.add('rehearsing'); if (this.ready) this.room.enter(); else await this.room.load(); this.ready = true; this.room.onCue = (w, at) => this.cue(w, at); this.room.onChar = w => { this.voice = w }; this.pick('plunk'); this.room.snap(); return this }
  private voice: Who = 'plunk'; private blipT = 0
  leave() { this.room.leave(); this.root.remove(); document.body.classList.remove('rehearsing'); this.close?.() }
  private cue(w: string, at: THREE.Vector3) { const s = this.sound; if (!s) return; if (w === 'step') s.step(0.2); else s.act(w, at) }
  private pick(w: Who) { this.emotion = null; this.room.show(w); this.fill() }
  private btn(label: string, parent: HTMLElement, f: (b: HTMLButtonElement) => void, on = false) { const b = el('button', 'st-b' + (on ? ' on' : ''), label, parent); b.onclick = () => f(b); return b }
  private fill(): void {
    const B = this.body, R = this.room, w = R.solo; B.textContent = ''; B.scrollTop = 0; for (const b of this.root.querySelectorAll<HTMLElement>('.st-who')) b.classList.toggle('on', b.dataset.w === w); for (const b of this.root.querySelectorAll<HTMLElement>('[data-t]')) b.classList.toggle('on', b.dataset.t === this.tab)
    if (this.tab !== 'scenes' && !w) { R.show('plunk'); return this.fill() }
    if (this.tab === 'faces') {
      const l = el('label', 'st-slide', 'How much', B), i = el('input', '', '', l) as HTMLInputElement; Object.assign(i, { type: 'range', min: '0.2', max: '1.4', step: '0.05', value: String(this.k) }); i.oninput = () => { this.k = Number(i.value); if (this.emotion) R.feel(this.emotion, this.k) }
      for (const [f, es] of Object.entries(FAMILIES)) { el('h3', '', { easy: 'Easy company', thinking: 'Thinking', sly: 'Up to something', uneasy: 'Uneasy', low: 'Low' }[f] ?? f, B); const g = el('div', 'st-grid', '', B); for (const e of es) this.btn(e, g, () => { this.emotion = this.emotion === e ? null : e; R.feel(this.emotion, this.k); this.mark(g.parentElement!, this.emotion) }, this.emotion === e) }
    } else if (this.tab === 'moves') { for (const [n, gs] of Object.entries(MOVES)) { el('h3', '', n, B); const g = el('div', 'st-grid', '', B); for (const m of gs) this.btn(NICE[m] ?? m, g, b => b.classList.toggle('on', R.do(m))) } }
    else if (this.tab === 'walk') {
      el('h3', '', 'On the spot', B); const g = el('div', 'st-grid', '', B); for (const [n, v] of [['stand', 0], ['stroll', 1.1], ['walk', 1.9], ['hurry', 2.8], ['run', 4.8]] as const) this.btn(n, g, () => { R.pace = v; this.mark(g, n) }, R.pace === v)
      el('h3', '', 'Out loud', B); const q = el('div', 'st-lines', '', B); for (const [t, e] of LINES[w ?? 'plunk']) this.btn(t, q, () => R.say(t, e, 1)); this.btn('Hear something ridiculous', el('div', 'st-grid', '', B), () => R.cast[R.solo ?? 'plunk'].p.odd())
    } else for (const [id, s] of Object.entries(SCENES)) { const b = el('button', 'st-scene' + (R.playing === id ? ' on' : ''), '', B); el('b', '', s.name, b); el('span', '', s.blurb, b); b.onclick = () => { const p = R.play(id as SceneId); this.fill(); void p.then(() => this.tab === 'scenes' && this.fill()) } }
  }
  private mark(g: HTMLElement, name: string | null) { for (const b of g.querySelectorAll('.st-b')) b.classList.toggle('on', b.textContent === name) }
  private controls() {
    const B = this.bar, R = this.room, sp = this.btn('Slow', B, () => { R.rate = R.rate === 1 ? 0.25 : 1; sp.classList.toggle('on', R.rate !== 1) }), pa = this.btn('Freeze', B, () => { R.paused = !R.paused; pa.classList.toggle('on', R.paused); st.disabled = !R.paused }), st = this.btn('Next frame', B, () => { R.paused = false; R.update(1 / 24); R.paused = true }); st.disabled = true
    let close = false; this.btn('Closer', B, b => { close = !close; b.classList.toggle('on', close); if (R.solo) R.frame(close ? 'face' : 'body'); else R.orbit.d *= close ? 0.62 : 1 / 0.62 }); this.btn('Turn', B, () => R.turn(R.orbit.yaw + Math.PI / 4)); this.btn('Numbers', B, b => { this.showNums = !this.showNums; b.classList.toggle('on', this.showNums); this.read.classList.toggle('on', this.showNums) })
  }
  /** drag to orbit, pinch or wheel to come closer */
  private gestures() {
    const T = this.touches, o = this.room.orbit, pad = el('div', 'st-pad'); this.root.prepend(pad); pad.addEventListener('pointerdown', e => { T.set(e.pointerId, { x: e.clientX, y: e.clientY }); pad.setPointerCapture(e.pointerId) }); const up = (e: PointerEvent) => { T.delete(e.pointerId); this.pinch = 0 }; pad.addEventListener('pointerup', up); pad.addEventListener('pointercancel', up)
    pad.addEventListener('pointermove', e => { const t = T.get(e.pointerId); if (!t) return; if (T.size === 1) { o.yaw -= (e.clientX - t.x) * 0.0085; o.pitch = clamp(o.pitch + (e.clientY - t.y) * 0.005, -0.12, 1.1) } t.x = e.clientX; t.y = e.clientY; if (T.size === 2) { const [a, b] = [...T.values()], d = Math.hypot(a.x - b.x, a.y - b.y); if (this.pinch) o.d = clamp(o.d * (this.pinch / d), 0.9, 8); this.pinch = d } })
    pad.addEventListener('wheel', e => { e.preventDefault(); o.d = clamp(o.d * Math.exp(e.deltaY * 0.001), 0.9, 8) }, { passive: false })
  }
  resize(w: number, h: number) { this.w = w; this.h = h }
  frame(dt: number) {
    if (!this.ready) return; const R = this.room; R.update(dt); const P = this.root.querySelector('.st-panel')!.getBoundingClientRect(), tall = this.h > this.w; R.render(this.w, this.h, tall ? { right: 0, bottom: clamp(P.height / this.h, 0, 0.7) } : { right: clamp(P.width / this.w, 0, 0.7), bottom: 0 })
    const b = R.bubble(this.w, this.h); this.bub.classList.toggle('on', !!b); if (b) { if (this.bub.textContent !== b.text) this.bub.textContent = b.text; const m = this.bub.offsetWidth / 2 + 8, right = tall ? this.w : this.w - P.width; this.bub.style.transform = `translate(${Math.round(clamp(b.x, m, Math.max(m, right - m)))}px,${Math.round(Math.max(this.bub.offsetHeight + 10, b.y))}px) translate(-50%,-100%)` }
    const v = this.voice, a = R.cast[v]?.a; if (a?.talking > 0 && !R.paused && this.sound) { this.blipT -= dt * R.rate; if (this.blipT < 0) { this.blipT = 0.085; this.sound.blip({ ham: 330, plunk: 165, iris: 440 }[v], v === 'iris' ? 'triangle' : 'square') } }
    if (this.showNums && (this.tick = (this.tick + 1) % 6) === 0) this.numbers()
  }
  private numbers() {
    const R = this.room, a = R.cast[R.solo ?? 'plunk'].a, f = a.face, n = f.now, x = a.act.out, N = (v: number) => (v >= 0 ? ' ' : '') + v.toFixed(2); this.read.textContent = `feeling   ${f.emotion} ${f.amount.toFixed(2)}\ngestures  ${a.act.playing.map(p => p.name + (p.ending ? ' \u2193' : '')).join(', ') || 'none'}\nlids      ${N(n.open)} ${N(n.low)}   pupil ${N(n.pupil)}\nbrows     ${N(n.brow)} ${N(n.browA)}   knit ${N(n.knit)}\nmouth     open ${N(f.m.open)}  curve ${N(f.m.curve)}  wide ${N(f.m.w)}\nhead      ${N(x.hy + n.headY)} ${N(x.hp + n.headP)} ${N(x.hr + n.headR)}\nsquash    ${N(a.squash.x)}  perk ${N(n.perk)}`
  }
}
