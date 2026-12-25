/**
 * The menu at Saturnino's. Two red covers, nine dishes, and a good deal of small print. The pictures are of the food: somebody put each one on a table and drew
 * what was there. One page is the one you're looking at; the other is all the ones you could have been.
 */
import * as THREE from 'three'
import { still } from '../render/still'
import type { Thing, Things } from '../render/things'

export type DishId = 'margherita' | 'melt' | 'soup' | 'wobbler' | 'horizon' | 'comet' | 'lasagne' | 'chips' | 'sundae'
export interface Course { id: DishId; name: string; /** what you say when you want one */ ask: string; line: string; more: string; price: string; /** behind it */ c: string; /** how cheesy: 0 the memory of it, 1 some, 2 yes */ cheese: 0 | 1 | 2 }
export const CARTE: Course[] = [
  { id: 'margherita', name: 'Upside-Down Margherita', ask: 'An Upside-Down Margherita, please.', line: 'Cheese side down, the way it was found.', more: 'Great-grandmother dropped one. The gentleman paid extra. That was a hundred and forty years ago and we have never looked up.', price: '6', c: '#f0a24a', cheese: 2 },
  { id: 'melt', name: 'The Moon Melt', ask: 'The Moon Melt, please.', line: 'One slice of moon, on toast.', more: 'A new one every month. If yours is only a crescent, so is the bill.', price: '5, less at the end of the month', c: '#5f7fb8', cheese: 2 },
  { id: 'soup', name: 'Soup of the Hour', ask: 'The Soup of the Hour, please.', line: 'It\u2019s tomato until about quarter past.', more: 'After that we can\u2019t promise. The croutons are accurate.', price: '3 an hour', c: '#6fae9f', cheese: 0 },
  { id: 'wobbler', name: 'Wobblers', ask: 'The Wobblers, please.', line: 'Three of them. Count them again.', more: 'The eyes are icing. The nerves are real. Please don\u2019t give them names.', price: '4, or 1 each and one free', c: '#e79ab4', cheese: 0 },
  { id: 'horizon', name: 'The Event Horizon', ask: 'The Event Horizon, please.', line: 'A pudding nobody\u2019s seen the back of.', more: 'Very, very rich. Hold on to your spoon. Hold on to each other.', price: '9', c: '#7a6fb5', cheese: 0 },
  { id: 'comet', name: 'Comet Float', ask: 'A Comet Float, please.', line: 'Comes round every seventy-six minutes.', more: 'Goes down cold. Comes back up as a surprise. Don\u2019t stand behind it.', price: '4', c: '#4d6ea8', cheese: 0 },
  { id: 'lasagne', name: 'Nonna\u2019s Lasagne', ask: 'Nonna\u2019s Lasagne, please.', line: 'All forty floors.', more: 'She drew the plans herself. Lovely views from the ricotta. The lift is out of order.', price: '40, or 1 a floor', c: '#d9785a', cheese: 2 },
  { id: 'chips', name: 'Just Chips', ask: 'Just chips, please.', line: 'They\u2019re just chips.', more: 'There is nothing funny about them. Stop looking at them like that.', price: '2', c: '#e8c25a', cheese: 1 },
  { id: 'sundae', name: 'Big Bang Sundae', ask: 'A Big Bang Sundae, please.', line: 'Starts small.', more: 'Stand well back. Serves everybody, everywhere, in the end.', price: 'It was 1', c: '#b77fc0', cheese: 0 },
]
const SMALL = ['You are at table 7. So is table 7.', 'The outside goes round. This is normal.', 'Children eat free on Tuesdays. It has never been Tuesday.', 'Please do not pull the chain. \u2014 Ms. Ledger', 'If you can\u2019t find your table, wait.']
const el = <K extends keyof HTMLElementTagNameMap>(t: K, c = '', html = '', parent?: HTMLElement) => { const e = document.createElement(t); if (c) e.className = c; if (html) e.innerHTML = html; parent?.append(e); return e }
const wedge = (c: string) => `<svg class="ch ${c}" viewBox="0 0 30 24"><path d="M2 13 17 3q10 1 11 9v9H2z"/>${c === 'c0' ? '' : '<circle cx="9" cy="16" r="1.9"/><circle cx="17" cy="11" r="2.2"/>' + (c === 'c2' ? '<circle cx="22.500" cy="17" r="1.7"/>' : '')}</svg>`, CHEESE = [wedge('c0'), wedge('c1'), wedge('c2')]

/** money. It's got a planet on it, so you know whose it is */
const COIN = '<svg class="coin" viewBox="0 0 30 30"><circle cx="15" cy="15" r="12.500"/><circle cx="15" cy="15" r="5.200" class="p"/><path d="M6.500 19.500Q15 20 23.500 10.500"/></svg>'
/** likenesses, once each */
const shots = new Map<string, HTMLCanvasElement>()
export function likeness(r: THREE.WebGLRenderer, T: Things, what: Thing, px = 420): HTMLCanvasElement {
  const key = what + px; let c = shots.get(key); if (c) return c; const s = new THREE.Scene(), all = what === 'wobbler' ? (['wobbler', 'wobbler2', 'wobbler3'] as Thing[]) : [what], box = new THREE.Box3()
  all.forEach((w, i) => { const o = T.one(w); if (all.length > 1) { o.position.set([-0.095, 0.095, 0][i], 0, [0, 0.01, 0.09][i]); o.rotation.y = [0.35, -0.3, 0.05][i] } s.add(o); o.updateMatrixWorld(true); box.expandByObject(o) })
  const m = box.getCenter(new THREE.Vector3()), R = box.getSize(new THREE.Vector3()).length() / 2, cam = new THREE.PerspectiveCamera(24, 1, 0.01, 30), d = (R / Math.sin((12 * Math.PI) / 180)) * 0.94; cam.position.set(m.x + d * 0.30, m.y + d * (what === 'soup' ? 0.62 : 0.40), m.z + d * 0.82); cam.lookAt(m); cam.updateMatrixWorld()
  const n = 150, d0 = still(r, s, cam, n, n, 0.4).getContext('2d')!.getImageData(0, 0, n, n).data; let x0 = n, x1 = 0, y0 = n, y1 = 0; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (d0[(y * n + x) * 4 + 3] > 30) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y }
  const w = Math.max(x1 - x0, y1 - y0, 8) * 1.07 + 2; cam.setViewOffset(n, n, (x0 + x1 + 1 - w) / 2, (y0 + y1 + 1 - w) / 2, w, w); c = still(r, s, cam, px, px, 1.25); shots.set(key, c); return c
}
const copy = (c: HTMLCanvasElement, px: number) => { const o = document.createElement('canvas'); o.width = o.height = px; const x = o.getContext('2d')!; x.imageSmoothingQuality = 'high'; x.drawImage(c, 0, 0, px, px); return o }
/** somebody's been at this with a crayon */
const RING = '<svg class="cray" viewBox="0 0 200 150" preserveAspectRatio="none"><path d="M96 9C38 8 9 40 11 79c2 41 42 64 93 61 50-3 86-28 85-68C188 34 152 12 84 14"/></svg><b class="mine">MINE</b>'

export interface Order { course: Course | null }
/** hold it open until they've picked something, or put it down. had: what they've been brave enough for already */
export function carte(root: HTMLElement, r: THREE.WebGLRenderer, T: Things, o: { had: Set<string>; first?: DishId; tick(): void; flip(): void; hook(f: ((d: 1 | -1 | 0) => void) | null): void; note?: string }): Promise<Course | null> {
  const B = el('div', 'carte', `<div class="bill"><section class="pg one"><header><b>Saturnino\u2019s</b><i>Under the lamp since before the lamp</i></header><div class="stage"><em></em></div><h3></h3><p></p><footer><span class="price"></span><button class="big">I\u2019ll have that</button></footer></section><section class="pg two"><div class="dishes" role="listbox" aria-label="The menu"></div><small></small></section></div><button class="shut">Put it down</button>`, root), q = (s: string) => B.querySelector(s) as HTMLElement
  const tiles = CARTE.map((d, i) => { const b = el('button', 'dish', '', q('.dishes')); b.style.setProperty('--c', d.c); b.append(copy(likeness(r, T, d.id), 210)); el('span', '', d.name.replace(/^The /, ''), b); if (o.had.has(d.id)) el('i', 'had', 'EATEN', b); if (d.id === 'wobbler') b.insertAdjacentHTML('beforeend', RING); b.setAttribute('role', 'option'); b.addEventListener('click', () => (at === i ? 0 : show(i))); return b })
  q('small').innerHTML = `<span>${CHEESE[2]} cheese &ensp;${CHEESE[1]} some cheese &ensp;${CHEESE[0]} the memory of cheese</span><span>${o.note ?? SMALL[Math.floor(Math.random() * SMALL.length)]}</span>`; let at = -1
  const show = (i: number, quiet = false) => { at = (i + CARTE.length) % CARTE.length; const d = CARTE[at], S = q('.stage'); tiles.forEach((t, k) => { t.classList.toggle('on', k === at); t.setAttribute('aria-selected', String(k === at)) }); S.style.setProperty('--c', d.c); S.querySelector('canvas')?.remove(); const c = copy(likeness(r, T, d.id), 420); S.append(c); q('h3').innerHTML = `${d.name}&nbsp;${CHEESE[d.cheese]}`; q('.one p').innerHTML = `<b>${d.line}</b> ${d.more}`; q('.price').innerHTML = COIN + d.price; if (!quiet) o.tick() }
  show(Math.max(0, CARTE.findIndex(d => d.id === o.first)), true); o.flip(); void B.offsetWidth; B.classList.add('on'); document.body.classList.add('talking')
  return new Promise(ok => {
    const key = (e: KeyboardEvent) => { const d = { ArrowRight: 1, KeyD: 1, ArrowLeft: -1, KeyA: -1, ArrowDown: 3, KeyS: 3, ArrowUp: -3, KeyW: -3 }[e.code]; if (d) { e.preventDefault(); show(at + d) } }, end = (c: Course | null) => { removeEventListener('keydown', key); o.hook(null); o.flip(); B.classList.remove('on'); document.body.classList.remove('talking'); setTimeout(() => B.remove(), 260); ok(c) }, t0 = performance.now()
    addEventListener('keydown', key); o.hook(d => { if (performance.now() - t0 < 250) return; end(d === 1 ? CARTE[at] : null) }); q('.big').addEventListener('click', () => end(CARTE[at])); q('.shut').addEventListener('click', () => end(null)); B.addEventListener('click', e => { if (e.target === B && performance.now() - t0 > 400) end(null) })
  })
}
