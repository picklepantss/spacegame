import * as THREE from 'three'
import type { Input } from '../core/input'
import type { Sound } from '../core/audio'
import type { Card } from '../characters/npc'

const el = <K extends keyof HTMLElementTagNameMap>(t: K, c = '', html = '', parent?: HTMLElement) => { const e = document.createElement(t); if (c) e.className = c; if (html) e.innerHTML = html; parent?.append(e); return e }
const STAR = 'M50 6 L62.5 34 Q64 37 67.500 37.500 L95 40 L74 60 Q71.500 62.500 72.300 66 L79 94 L54 78.500 Q50 76.500 46 78.500 L21 94 L27.700 66 Q28.500 62.500 26 60 L5 40 L32.500 37.500 Q36 37 37.500 34 Z'
const icons: Record<string, string> = {
  talk: '<path d="M8 10h32a5 5 0 0 1 5 5v15a5 5 0 0 1-5 5H25l-11 9 1.500-9H8a5 5 0 0 1-5-5V15a5 5 0 0 1 5-5z"/><circle cx="15" cy="23" r="2.600" class="f"/><circle cx="24" cy="23" r="2.600" class="f"/><circle cx="33" cy="23" r="2.600" class="f"/>',
  look: '<path d="M3 24Q24 4 45 24 24 44 3 24z"/><circle cx="24" cy="24" r="8" class="f"/>', use: '<path d="M16 24V9a4 4 0 0 1 8 0v11l11 2.500a5 5 0 0 1 4 5.500l-2 10a7 7 0 0 1-7 6H22a7 7 0 0 1-5.500-2.700L7 29a3.600 3.600 0 0 1 5.500-4.600z"/>', sit: '<path d="M10 6h7v16h18a4 4 0 0 1 4 4v16h-7V31H17v11h-7z"/>', run: '<path d="M24 5l4 10-8 9 7 5-3 14M20 24l-9 1M24 19l11 3" class="l"/><circle cx="29" cy="7" r="4.500"/>', bump: '<path d="M24 3l5 12 12-5-5 12 11 5-12 4 4 12-11-6-6 10-3-12-12 4 6-11L2 21l12-2-3-12 9 6z"/>', jump: '<path d="M24 5l14 16h-8v12H18V21h-8zM11 38h26v5H11z"/>' }
const svg = (k: string) => `<svg viewBox="0 0 48 48">${icons[k] ?? icons.use}</svg>`

/** Everything drawn over the picture. Nothing is on screen unless it is needed. */
export class UI {
  root = el('div', 'ui', '', document.body); private stars: HTMLElement[] = []; private prompt: HTMLElement; private cap: HTMLElement; private box: HTMLElement; private text: HTMLElement; private name: HTMLElement; private opts: HTMLElement; private more: HTMLElement; frame: HTMLElement; private place: HTMLElement; private menu: HTMLElement; private title: HTMLElement; private bubbles = new Map<object, { e: HTMLElement; t: number; at: () => THREE.Vector3; w: number; h: number; edge: boolean; n: number; r: number[] | null; /** where it goes, and how far it's had to budge up */ to: number[]; up: number }>(); private said = 0; private lens: HTMLElement; private lensCap: HTMLElement; private fade: HTMLElement; private pauseBtn: HTMLElement
  touchEls: { zone: HTMLElement; base: HTMLElement; knob: HTMLElement; jump: HTMLElement; run: HTMLElement; act: HTMLElement }; private skip: (() => void) | null = null; private pick: ((i: number) => void) | null = null; private sel = 0; private actKind = ''; input!: Input; sound!: Sound; talking = false; private pending = 0
  constructor() {
    const R = this.root, st = el('div', 'stars', '', R); st.setAttribute('aria-hidden', 'true'); for (let i = 0; i < 3; i++) this.stars.push(el('div', 'star', `<svg viewBox="-6 -6 112 112"><path d="${STAR}" class="s"/><path d="M50 14 L60 37 Q54 33 44 36z" class="g"/><g class="face"><ellipse cx="41" cy="50" rx="4" ry="6"/><ellipse cx="59" cy="50" rx="4" ry="6"/><path d="M40 62 Q50 72 60 62" /></g></svg>`, st))
    this.touchEls = { zone: el('div', 'zone', '', R), base: el('div', 'stick', '<i></i>', R), knob: null as any, act: el('button', 'tb act', svg('talk'), R), jump: el('button', 'tb jump', svg('jump'), R), run: el('button', 'tb run', svg('run'), R) }; this.touchEls.knob = this.touchEls.base.firstElementChild as HTMLElement; this.touchEls.jump.ariaLabel = 'Jump'; this.touchEls.run.ariaLabel = 'Run'; this.touchEls.act.ariaLabel = 'Interact'
    this.prompt = el('div', 'prompt', '', R); this.place = el('div', 'place', '', R); this.cap = el('div', 'caption', '', R); this.lens = el('div', 'lens', '<i></i><b></b>', R); this.lensCap = this.lens.querySelector('b')!
    this.box = el('div', 'talk', '', R); this.frame = el('div', 'frame', '', this.box); const body = el('div', 'body', '', this.box); this.name = el('div', 'name', '', body); this.text = el('div', 'text', '', body); this.text.setAttribute('aria-live', 'polite'); this.opts = el('div', 'opts', '', body); this.more = el('div', 'more', '', body)
    this.pauseBtn = el('button', 'pausebtn', '<svg viewBox="0 0 48 48"><path d="M13 9h8v30h-8zM27 9h8v30h-8z"/></svg>', R); this.pauseBtn.ariaLabel = 'Pause'; this.menu = el('div', 'menu', '', R); this.title = el('div', 'title', '', R); this.fade = el('div', 'fade on', '', R)
    this.box.addEventListener('pointerdown', e => { if ((e.target as HTMLElement).closest('.opt')) return; e.stopPropagation(); this.advance() }); this.cap.addEventListener('pointerdown', () => this.advance())
    addEventListener('keydown', e => { if (this.chosen) { const n = this.pills.children.length, d = e.code === 'ArrowRight' || e.code === 'KeyD' ? 1 : e.code === 'ArrowLeft' || e.code === 'KeyA' ? -1 : 0; if (/^Digit[1-9]$/.test(e.code) && Number(e.code[5]) <= n) this.chosen(Number(e.code[5]) - 1); else if (d) { this.csel = (this.csel + d + n) % n; [...this.pills.children].forEach((c, k) => c.classList.toggle('sel', k === this.csel)); this.sound.tick() } return } if (!this.pick) return; const n = this.opts.children.length; if (/^Digit[1-9]$/.test(e.code)) { const i = Number(e.code[5]) - 1; if (i < n) this.pick(i) } if (['ArrowDown', 'KeyS', 'ArrowRight', 'KeyD'].includes(e.code)) this.mark((this.sel + 1) % n); if (['ArrowUp', 'KeyW', 'ArrowLeft', 'KeyA'].includes(e.code)) this.mark((this.sel + n - 1) % n) })
  }
  onPause(f: () => void) { this.pauseBtn.addEventListener('click', f) }
  onQuit(f: () => void) { el('button', 'quit', 'Put it down', this.root).addEventListener('click', f) }
  setTouch(t: boolean) { document.body.classList.toggle('touch', t) }
  mode(m: string) { document.body.dataset.mode = m }
  dark(on: boolean) { /* whatever was still being fetched isn't what we're waiting for */ if (on && !this.fade.classList.contains('on')) this.fade.innerHTML = ''; this.fade.classList.toggle('on', on); return new Promise<void>(r => setTimeout(r, 380)) }
  loading(p: number) { this.fade.innerHTML = p >= 1 ? '' : `<div class="load"><svg viewBox="-6 -6 112 112"><path d="${STAR}" class="s"/></svg><div class="bar"><i style="width:${Math.round(p * 100)}%"></i></div></div>` }
  fail(msg: string) { this.fade.classList.add('on'); this.fade.innerHTML = `<div class="load"><p>${msg}</p></div>` }
  // --- stars: they keep watch, and light up as Dolores is found
  star(i: number) { const s = this.stars[i]; if (s) s.classList.add('awake'); this.hop() }
  hop() { this.stars.forEach((s, i) => { s.classList.remove('hop'); void s.offsetWidth; s.style.animationDelay = i * 90 + 'ms'; s.classList.add('hop') }) }
  // --- prompts
  /** how wide the label is, in pixels */ promptW = 150; /** and what it's covering, if it's up: nobody talks over that either */ private tag: number[] | null = null; /** where his face is, on the screen. Or over that */ face: number[] | null = null
  setPrompt(p: { x: number; y: number; verb: string; kind: string; quiet?: boolean } | null) {
    const act = this.touchEls.act; this.tag = null; if (!p) { this.prompt.classList.remove('on'); act.classList.remove('on'); this.actKind = ''; return }
    const key = p.kind + p.verb; if (this.actKind !== key) { this.actKind = key; this.prompt.innerHTML = `<kbd>E</kbd><span class="ic">${svg(p.kind)}</span><span>${p.verb}</span>`; act.innerHTML = svg(p.kind); this.promptW = this.prompt.offsetWidth }
    this.prompt.style.transform = `translate(${Math.round(p.x)}px,${Math.round(p.y)}px) translate(-50%,-100%)`; this.prompt.classList.toggle('on', !p.quiet); act.classList.add('on'); if (!p.quiet && this.promptW) this.tag = [p.x - this.promptW / 2, p.y - 46, p.x + this.promptW / 2, p.y + 6]
  }
  placeCard(a: string, b: string) { this.place.innerHTML = `<b>${a}</b><span>${b}</span>`; this.place.classList.add('on'); clearTimeout(this.pending); this.pending = window.setTimeout(() => this.place.classList.remove('on'), 4200) }
  /** have they got a bubble up? */
  saying(who: object) { return (this.bubbles.get(who)?.t ?? 0) > 0 }
  /** how many people are talking at once */
  get voices() { let n = 0; for (const b of this.bubbles.values()) if (b.t > 0) n++; return n }
  bark(who: object, at: () => THREE.Vector3, s: string, secs = 2.6, edge = false) { let b = this.bubbles.get(who); if (!b) { b = { e: el('div', 'bark', '', this.root), t: 0, at, w: 0, h: 0, edge, n: 0, r: null, to: [0, 0, 1], up: 0 }; this.bubbles.set(who, b) } if (b.t <= 0) b.up = 0; b.at = at; b.t = secs; b.edge = edge; b.n = ++this.said; b.e.textContent = s; b.e.classList.remove('pop'); b.w = b.e.offsetWidth / 2; b.h = b.e.offsetHeight; b.e.classList.add('pop') }
  /** enough of that one */
  trail(who: object, secs = 0.3) { const b = this.bubbles.get(who); if (b) b.t = Math.min(b.t, secs) }
  clearBarks() { for (const b of this.bubbles.values()) b.e.remove(); this.bubbles.clear() }
  update(dt: number, cam: THREE.PerspectiveCamera, w: number, h: number, quiet: boolean) {
    this.calling(dt); for (const [k, b] of this.bubbles) { b.t -= dt; const p = b.at().clone(), d = p.distanceTo(cam.position); if (b.edge) { const q = p.clone().applyMatrix4(cam.matrixWorldInverse); p.project(cam); if (q.z > -0.1) p.set(q.x < 0 ? -2 : 2, 0.35, 0) } else p.project(cam); const vis = b.t > 0 && !quiet && (b.edge || (p.z < 1 && Math.abs(p.x) < 1.05 && Math.abs(p.y) < 1.1)); b.e.style.opacity = vis ? '1' : '0'; b.r = null; if (vis) { const s = THREE.MathUtils.clamp(7 / (d + 2.5), b.edge ? 0.92 : this.least, 1.05); const m = Math.min(b.w * s + 6, w / 2), up = (0.5 - p.y * 0.5) * h, low = b.h * s + 8 + (this.callT > 0 && !b.edge ? this.strip : 0), /* no room above them: say it from beside them, on the side with more picture */ by = d < 14 && Math.abs(p.x) < 1.02 ? THREE.MathUtils.clamp((low - up) / 26, 0, 1) * (p.x > 0 ? -1 : 1) * (b.w * s + (0.24 * h) / (2 * d * Math.tan((cam.fov * Math.PI) / 360))) : 0, x = THREE.MathUtils.clamp((p.x * 0.5 + 0.5) * w + by, m, w - m), y = Math.min(Math.max(up, low), b.edge ? h * 0.74 : 1e5); b.r = [x - b.w * s, y - b.h * s, x + b.w * s, y, b.n]; b.to = [x, y, s] } if (b.t < -1) { b.e.remove(); this.bubbles.delete(k) } }
    // whoever spoke last gets the air; the one before has been read by now
    /* what was said first moves up, what was said last is underneath it, and nobody talks over anybody. No room to move up into: then it's been said */
    const L = [...this.bubbles.values()].filter(b => b.r).sort((a, b) => b.n - a.n), put: number[][] = this.tag ? [this.tag] : []
    for (const a of L) { const r = a.r!; let up = 0; /* out of the way of one can be in the way of another */ for (let k = 0; k < 3; k++) for (const b of this.face ? [this.face, ...put] : put) if (Math.min(r[2], b[2]) - Math.max(r[0], b[0]) > 14 && r[3] - up - b[1] > 2 && b[3] - (r[1] - up) > 10) up = r[3] - b[1] + 5; if (r[1] - up < 2 || up > Math.max(150, h * 0.32)) { up = 0; const on = (b: number[]) => Math.min(r[2], b[2]) - Math.max(r[0], b[0]) > 14 && Math.min(r[3], b[3]) - Math.max(r[1], b[1]) > 10; if (a.t > 0.12 && (a.t < 1.4 && put.some(on) || a !== L[0] && this.face && on(this.face))) a.t = 0.12 } a.up += (up - a.up) * (1 - Math.exp(-14 * dt)); put.push([r[0], r[1] - up, r[2], r[3] - up]); a.e.style.transform = `translate(${a.to[0]}px,${a.to[1] - a.up}px) translate(-50%,-100%) scale(${a.to[2].toFixed(3)})` }
  }
  // --- speech
  private advance() { if (this.skip) this.skip() }
  /** how small a speech bubble may get, however far away they are */ least = 0.72
  /** called by the game when E, Space or A is pressed while talking */
  press() { if (this.chosen) this.chosen(this.csel); else if (this.turn) this.turn(1); else if (this.pick) this.pick(this.sel); else this.advance() }
  /** Escape, while busy with something. True if that meant something here */
  decline() { if (this.chosen) { this.chosen(this.pills.children.length - 1); return true } if (this.turn) { this.turn(0); return true } return false }
  // --- small choices that don't stop the picture: a row of pills along the bottom
  private pills = el('div', 'pills'); private chosen: ((k: number, sure?: boolean) => void) | null = null; private csel = 0
  offer(items: string[], o: { quiet?: boolean } = {}): Promise<number> {
    const P = this.pills; if (!P.isConnected) this.root.append(P); P.innerHTML = ''; this.csel = 0; items.forEach((t, i) => { const b = el('button', i ? 'pill' : 'pill first', `${i ? '' : '<kbd>E</kbd>'}<span>${t}</span>`, P); b.addEventListener('click', e => { e.stopPropagation(); this.chosen?.(i) }) }); P.classList.add('on'); if (!o.quiet) this.sound.tick()
    return new Promise(ok => { const t0 = performance.now(); this.chosen = (k, sure) => { if (!sure && performance.now() - t0 < 160) return; this.chosen = null; P.classList.remove('on'); if (!sure) this.sound.pop(); ok(k) } })
  }
  get offering() { return !!this.chosen }
  /** never mind, then */
  withdraw(k = -1) { const f = this.chosen; if (f) { f(k, true) } }
  // --- somebody calling from another room
  private calls = el('div', 'calls'); private queue: { n: string; s: string; c: string; secs: number }[] = []; private callT = 0; /** how far down the picture that comes */ private strip = 0
  shout(name: string, text: string, colour: string, secs = 1.6 + text.length * 0.055) { if (!this.calls.isConnected) this.root.append(this.calls); if (this.queue.length < 3) this.queue.push({ n: name, s: text, c: colour, secs }) } onShout = (_name: string) => {}
  get shouting() { return this.callT > 0 || this.queue.length > 0 }
  private calling(dt: number) { this.callT -= dt; if (this.callT > -0.35) { if (this.callT <= 0) this.calls.classList.remove('on'); return } const q = this.queue.shift(); if (!q) return; this.calls.innerHTML = `<b style="--c:${q.c}">${q.n}</b><span>${q.s}</span>`; this.calls.classList.remove('on'); void this.calls.offsetWidth; this.calls.classList.add('on'); this.strip = this.calls.offsetTop + this.calls.offsetHeight; this.callT = q.secs; this.onShout(q.n) }
  // --- something to read, held up to your face
  private book = el('div', 'book'); private turn: ((d: 1 | -1 | 0) => void) | null = null
  read(pages: HTMLCanvasElement[]): Promise<boolean> {
    const B = this.book; if (!B.isConnected) this.root.append(B); B.innerHTML = '<div class="leaf"></div><button class="shut">Put it down</button>'; const leaf = B.firstElementChild as HTMLElement; let i = 0; const show = (d: number) => { leaf.innerHTML = ''; leaf.append(pages[i]); leaf.style.setProperty('--d', String(d)); leaf.classList.remove('flip'); void leaf.offsetWidth; leaf.classList.add('flip') }; show(1); B.classList.add('on'); document.body.classList.add('talking')
    return new Promise(ok => { const t0 = performance.now(), end = (all: boolean) => { this.turn = null; B.classList.remove('on'); document.body.classList.remove('talking'); ok(all) }; this.turn = d => { if (performance.now() - t0 < 200) return; if (d === 0) return end(i === pages.length - 1); if (i + d >= pages.length) return end(true); if (i + d < 0) return; i += d; this.onPage(); show(d) }; leaf.onclick = e => { const r = leaf.getBoundingClientRect(); this.turn?.(e.clientX < r.left + r.width * 0.3 ? -1 : 1) }; (B.querySelector('.shut') as HTMLElement).onclick = () => this.turn?.(0) })
  } onPage = () => {}
  /** something else that's being held up to his face, and what a yes or a no means to it */
  hold(f: ((d: 1 | -1 | 0) => void) | null) { this.turn = f }
  /** a line that can be hurried along: called if somebody presses something before it's over */
  await(f: (() => void) | null) { this.skip = f }
  /** get on with it */
  hurry() { this.advance() }
  /** the act button stays up, with this on it, while there's a game on */
  pad(on: boolean) { const a = this.touchEls.act; if (on) { this.actKind = 'pad'; a.innerHTML = svg('bump'); a.classList.add('on') } else a.classList.remove('on') }
  private mark(i: number) { this.sel = i; [...this.opts.children].forEach((c, k) => c.classList.toggle('sel', k === i)); this.sound.tick() }
  say(card: Omit<Card, 'face'> & { face?: Card['face'] }, s: string, o: { choices?: string[]; onChar?: (c: string) => void; quick?: boolean } = {}): Promise<number> {
    this.talking = true; this.box.classList.toggle('plain', !card.face); this.box.style.setProperty('--c', card.colour); this.name.textContent = card.name; this.opts.innerHTML = ''; this.more.classList.remove('on'); this.box.classList.add('on'); document.body.classList.add('talking')
    // lay the whole line out at once so words never jump to the next row while they are being typed
    this.text.innerHTML = ''; const chars = [...s], spans = chars.map(c => { const e = document.createElement('span'); e.textContent = c; e.style.opacity = '0'; return e }); s.split(/(\s+)/).reduce((i, w) => { const n = [...w].length; if (/^\s+$/.test(w)) { this.text.append(...spans.slice(i, i + n)) } else { const g = el('span', 'w', '', this.text); g.append(...spans.slice(i, i + n)) } return i + n }, 0)
    return new Promise(ok => { let i = 0, gone = false; const done = () => { if (gone) return; gone = true; clearTimeout(tm); spans.forEach(e => (e.style.opacity = '1')); if (o.choices) { o.choices.forEach((c, k) => { const b = el('button', 'opt', `<i>${k + 1}</i>${c}`, this.opts); b.addEventListener('pointerenter', () => k !== this.sel && this.mark(k)); b.addEventListener('click', e => { e.stopPropagation(); this.pick?.(k) }) }); this.skip = null; this.pick = k => { this.pick = null; this.sound.pop(); ok(k) }; this.sel = 0; this.opts.children[0].classList.add('sel') } else { this.more.classList.add('on'); this.skip = () => { this.skip = null; this.sound.tick(); ok(0) } } }
      let tm = 0; const step = () => { if (i >= chars.length) return done(); const c = chars[i]; spans[i].style.opacity = '1'; i++; o.onChar?.(c); tm = window.setTimeout(step, this.pace * (/[.!?\u2026]/.test(c) && chars[i] === ' ' ? 230 : c === ',' ? 120 : 24)) }; this.skip = done; step() })
  }
  /** how long a letter takes, compared with usual */ pace = 1
  endTalk() { this.withdraw(); this.talking = false; this.opts.innerHTML = ''; this.box.classList.remove('on'); document.body.classList.remove('talking'); this.skip = null; this.pick = null }
  /** narration: no portrait, just a strip of paper */
  note(s: string): Promise<void> { this.talking = true; document.body.classList.add('talking'); this.cap.innerHTML = `<span>${s}</span><em></em>`; this.cap.classList.add('on'); this.sound.pop(); return new Promise(ok => { const t0 = performance.now(); this.skip = () => { if (performance.now() - t0 < 180) return; this.skip = null; this.cap.classList.remove('on'); this.talking = false; document.body.classList.remove('talking'); ok() } }) }
  scope(on: boolean, s = '') { this.lens.classList.toggle('on', on); if (this.lensCap.textContent !== s) { this.lensCap.textContent = s; this.lensCap.classList.toggle('on', !!s) } }
  // --- title and pause
  showTitle(start: () => void, o: { tag: string; go: string; /** something else to look at first */ also?: { n: string; f: () => void } }) {
    this.title.innerHTML = `<div class="logo" role="heading" aria-level="1" aria-label="Cul-de-Space"><span class="l1">Cul-de-</span><span class="l2">Sp<i class="planet"><b></b></i>ce</span></div><p class="tag">${o.tag}</p><button class="go">${o.go}</button>${o.also ? `<button class="also">${o.also.n}</button>` : ''}<p class="keys desk"><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> walk <kbd>Shift</kbd> run <kbd>Space</kbd> jump <kbd>E</kbd> poke at things <kbd>Mouse</kbd> look</p><p class="keys mob">Left thumb walks. Right thumb looks.</p>`; this.title.classList.add('on'); const go = () => { const T = this.title.classList; T.remove('on'); T.add('bye'); setTimeout(() => T.remove('bye'), 460); removeEventListener('keydown', key); start() }, key = (e: KeyboardEvent) => { if (['Enter', 'Space', 'KeyE'].includes(e.code)) { e.preventDefault(); go() } }; this.title.querySelector('.go')!.addEventListener('click', go); addEventListener('keydown', key); this.title.querySelector('.also')?.addEventListener('click', () => { this.title.classList.remove('on'); removeEventListener('keydown', key); o.also!.f() })
  }
  showMenu(o: { resume: () => void; unstick: () => void; rehearse: () => void; over: () => void; settings: { sound: boolean; sens: number; invert: boolean; quality: string; look: string }; change: () => void; /** the next paint box along, and what it's called */ look?: () => string; /** other drawings of the same street */ lanes?: { now: string; all: { id: string; n: string }[]; go: (id: string) => void } }, goal: string) {
    const s = o.settings, m = this.menu; m.innerHTML = `<div class="card"><h2>Paused</h2><p class="goal">${goal}</p><button class="big res">Keep wandering</button><label><span>Sound</span><button class="tog snd">${s.sound ? 'On' : 'Off'}</button></label><label><span>Look speed</span><input type="range" min="0.4" max="2" step="0.1" value="${s.sens}"></label><label><span>Flip up and down</span><button class="tog inv">${s.invert ? 'Yes' : 'No'}</button></label><label><span>Detail</span><button class="tog q">${s.quality}</button></label>${o.look ? `<label><span>Colours</span><button class="tog lk">${{ lamplit: 'Lamplight', mix: 'Saturday', classic: 'As it was' }[s.look] ?? s.look}</button></label>` : ''}${o.lanes ? `<div class="row"><span>The lane</span><div class="seg">${o.lanes.all.map(l => `<button data-id="${l.id}" aria-pressed="${l.id === o.lanes!.now}">${l.n}</button>`).join('')}</div></div>` : ''}<button class="sm reh">Rehearsal room</button><button class="sm un">I\u2019m stuck behind something</button><button class="sm over">Start Saturday over</button></div>`; m.classList.add('on')
    const q = (c: string) => m.querySelector(c) as HTMLElement; q('.res').onclick = () => o.resume(); q('.reh').onclick = () => o.rehearse(); { let sure = false; q('.over').onclick = () => { if (sure) return o.over(); sure = true; q('.over').textContent = 'Really? Everything so far?'; this.sound.no() } } q('.un').onclick = () => { o.unstick(); o.resume() }; q('.snd').onclick = () => { s.sound = !s.sound; q('.snd').textContent = s.sound ? 'On' : 'Off'; o.change() }; q('.inv').onclick = () => { s.invert = !s.invert; q('.inv').textContent = s.invert ? 'Yes' : 'No'; o.change() }; q('.q').onclick = () => { const l = ['Auto', 'High', 'Low']; s.quality = l[(l.indexOf(s.quality) + 1) % 3]; q('.q').textContent = s.quality; o.change() }; if (o.look) q('.lk').onclick = () => { q('.lk').textContent = o.look!() }; m.querySelectorAll<HTMLElement>('.seg button').forEach(b => { b.onclick = () => { if (b.dataset.id === o.lanes!.now) return; m.querySelectorAll('.seg button').forEach(c => c.setAttribute('aria-pressed', String(c === b))); o.lanes!.go(b.dataset.id!) } }); (q('input') as HTMLInputElement).oninput = e => { s.sens = Number((e.target as HTMLInputElement).value); o.change() }; q('.res').focus()
  }
  hideMenu() { this.menu.classList.remove('on'); (document.activeElement as HTMLElement)?.blur?.() }
}
