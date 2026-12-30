/** The glass: where you're coming, what's in the box, and who's on the phone. */
import './gp.css'
import { ICON, Item } from './items'
import type { Track } from './track'

export const el = (c: string, html = '', to?: HTMLElement, t = 'div') => { const e = document.createElement(t); e.className = c; e.innerHTML = html; to?.append(e); return e }
export const nth = (n: number) => n + (['', 'st', 'nd', 'rd'][n] ?? 'th')
const COOKIE = '<svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="16" fill="#e8b06a" class="k"/><circle cx="14" cy="15" r="3" fill="#7a4326"/><circle cx="25" cy="13" r="2.500" fill="#7a4326"/><circle cx="26" cy="25" r="3" fill="#7a4326"/><circle cx="16" cy="26" r="2.500" fill="#7a4326"/></svg>'
const ALL = Object.keys(ICON) as Item[]
export class GpHud {
  root = el('gp-hud'); pad = el('gp-pad', '', this.root); ring = el('gp-ring', '<i></i>', this.root); private place = el('gp-place', '', this.root); private bis = el('gp-bis', '', this.root); private laps = el('gp-lap', '', this.root); private map = el('gp-map', '', this.root); private lines = el('gp-lines', '', this.root); private back = el('gp-back', '', this.root); private big = el('gp-big', '', this.root); private tip = el('gp-tip', '', this.root); private line = el('gp-note', '', this.root); private gran = el('gp-gran', `<span>${ICON.gran}</span><b></b><em></em>`, this.root); private wash = el('gp-wash', '', this.root); private head = el('gp-title', '', this.root); private uturn = el('gp-wrong', 'Wrong way', this.root)
  itemB = el('gp-item', '<span></span><kbd>Shift</kbd><b></b>', this.root, 'button'); hopB = el('gp-hop', '<b>Hop</b>', this.root, 'button'); pauseB = el('gp-pause', '<svg viewBox="0 0 30 30"><path d="M9 6v18M21 6v18"/></svg>', this.root, 'button'); private windB = el('gp-wind', '<i></i>', this.root)
  private dots: SVGCircleElement[] = []; private boxes: number[][] = []; private shown = -1; private paths: string[] = []; private cols: string[] = []; private was = 0; private tipT = 0; private noteT = 0; private rollT = 0; private roll = false; private spark = -1; private b = -1; private me = 0
  constructor(to: HTMLElement) { to.append(this.root); this.pauseB.setAttribute('aria-label', 'Pause'); this.itemB.setAttribute('aria-label', 'Use it') }
  race(on: boolean) { this.root.classList.toggle('on', on); this.was = 0; if (!on) { this.zoom(false); this.sparks(0); this.behind(null); this.wrong(false) } }
  course(T: Track, colours: string[], me: number) { this.cols = colours; this.me = me; this.shown = -1; this.boxes = []; this.paths = []; const S = T.shut ? [0] : T.seams; S.forEach((a, i) => { const e = S[i + 1] ?? T.n, X: number[] = [], Z: number[] = []; for (let k = a; k < e; k += 6) { X.push(T.P[k].x); Z.push(T.P[k].z) } const x0 = Math.min(...X), z0 = Math.min(...Z), w = Math.max(...X) - x0, h = Math.max(...Z) - z0, k = 100 / Math.max(w, h); this.boxes.push([x0, z0, k, w * k, h * k]); this.paths.push(X.map((x, j) => `${j ? 'L' : 'M'}${((x - x0) * k).toFixed(1)} ${((Z[j] - z0) * k).toFixed(1)}`).join('') + (T.shut ? 'Z' : '')) }) }
  dot(i: number, x: number, z: number, part: number, mine: number) { if (mine !== this.shown) { this.shown = mine; const [, , , w, h] = this.boxes[mine], d = this.paths[mine]; this.map.innerHTML = `<svg viewBox="-10 -10 ${(w + 20).toFixed(0)} ${(h + 20).toFixed(0)}"><path d="${d}" class="o"/><path d="${d}" class="i"/>${this.cols.map((c, j) => ({ c, j })).sort((a, b) => +(a.j === this.me) - +(b.j === this.me)).map(({ c, j }) => `<circle r="${j === this.me ? 7 : 4.8}" fill="${c}" data-j="${j}" class="${j === this.me ? 'me' : ''}"/>`).join('')}</svg>`; this.dots = []; this.map.querySelectorAll('circle').forEach(c => (this.dots[+(c as SVGElement).dataset.j!] = c)) } const d = this.dots[i], [x0, z0, k] = this.boxes[mine]; if (d) { d.style.display = part === mine ? '' : 'none'; d.setAttribute('cx', ((x - x0) * k).toFixed(1)); d.setAttribute('cy', ((z - z0) * k).toFixed(1)) } }
  at(n: number, lap: number, laps: number) { if (n !== this.was) { this.place.innerHTML = `${n}<i>${nth(n).slice(1)}</i>`; this.place.className = 'gp-place p' + n; void this.place.offsetWidth; this.place.classList.add('pop'); this.was = n } const l = `Lap <b>${lap}</b>/${laps}`; if (this.laps.innerHTML !== l) this.laps.innerHTML = l }
  biscuit(n: number) { if (n === this.b) return; const up = n > this.b; this.b = n; this.bis.innerHTML = `${COOKIE}<b>${n}</b>`; this.bis.classList.remove('up'); void this.bis.offsetWidth; if (up && n) this.bis.classList.add('up'); this.bis.classList.toggle('full', n >= 10) }
  shout(s: string, c = '') { this.big.className = 'gp-big ' + c; this.big.textContent = s; void this.big.offsetWidth; if (s) this.big.classList.add('pop') }
  hint(s: string, secs = 4) { this.tip.innerHTML = s; this.tip.classList.toggle('on', !!s); this.tipT = secs }
  note(s: string, secs = 1.6) { this.line.textContent = s; this.line.classList.toggle('on', !!s); this.noteT = secs }
  name(s: string) { this.note(s, 1.5) }
  item(i: Item | null, n: number) { this.roll = false; const s = this.itemB.firstElementChild!; s.innerHTML = i ? ICON[i] : ''; this.itemB.lastElementChild!.textContent = i && n > 1 ? '\u00d7' + n : ''; this.itemB.classList.toggle('full', !!i); this.itemB.classList.remove('roll') }
  rolling(on: boolean) { this.roll = on; this.itemB.classList.toggle('roll', on) }
  sparks(l: number) { if (l === this.spark) return; this.spark = l; this.hopB.dataset.l = String(l) }
  zoom(on: boolean) { this.lines.classList.toggle('on', on) }
  wind(k: number) { this.windB.classList.toggle('on', k > 0.15); (this.windB.firstElementChild as HTMLElement).style.transform = `scaleX(${k.toFixed(2)})` }
  behind(i: Item | null) { this.back.classList.toggle('on', !!i); if (i && !this.back.innerHTML) this.back.innerHTML = ICON[i] }
  phone(on: boolean, who?: string) { this.gran.classList.toggle('on', on); if (who) { const b = this.gran.children; b[1].textContent = '\u201cIs that you? Are you WARM enough?\u201d'; b[2].innerHTML = document.body.classList.contains('gp-touch') ? 'Tap <kbd>Hop</kbd> to say yes, Gran' : 'Tap <kbd>Space</kbd> to say yes, Gran' } }
  flash(c: string) { const w = this.wash; w.style.background = c; w.classList.remove('gp-now'); void w.offsetWidth; w.classList.add('gp-now') }
  wrong(on: boolean) { this.uturn.classList.toggle('on', on) }
  title(t: { a: string; b: string; c: string } | null) { this.head.innerHTML = t ? `<b>${t.a}</b><span>${t.b}</span><i>${t.c}</i>` : ''; this.head.classList.toggle('on', !!t) }
  update(dt: number) { if (this.tipT > 0 && (this.tipT -= dt) <= 0) this.tip.classList.remove('on'); if (this.noteT > 0 && (this.noteT -= dt) <= 0) this.line.classList.remove('on'); if (this.roll && (this.rollT -= dt) <= 0) { this.rollT = 0.085; this.itemB.firstElementChild!.innerHTML = ICON[ALL[Math.floor(Math.random() * ALL.length)]] } }
}
