/** Where you're coming, how far there is to go, and who won. */
import './kart.css'
import * as THREE from 'three'
import type { Course } from './course'

const P0 = new THREE.Vector3()

const el = (c: string, html = '', to?: HTMLElement, t = 'div') => { const e = document.createElement(t); e.className = c; e.innerHTML = html; to?.append(e); return e }
export const nth = (n: number) => n + (['', 'st', 'nd', 'rd'][n] ?? 'th')
const BOTTLE = '<svg viewBox="0 0 30 56"><path d="M11 3h8v11q0 5 5 11 3 4 3 9v14q0 5-5 5H8q-5 0-5-5V34q0-5 3-9 5-6 5-11z" class="b"/><rect x="9" y="1.500" width="12" height="7" rx="2" class="c"/><path d="M4 34h22v11H4z" class="l"/></svg>'
export class Hud {
  root: HTMLElement; private place: HTMLElement; private lap: HTMLElement; private map: HTMLElement; private big: HTMLElement; private fizz: HTMLElement; private tell: HTMLElement; private goal_: HTMLElement; private dots: SVGCircleElement[] = []; private was = 0; private tellT = 0; private n = -1; private line = ''; private box: number[] = [0, 0, 1, 1]
  constructor(ui: HTMLElement) { const R = (this.root = el('kh', '', ui)); this.goal_ = el('kgoal', '', ui); this.place = el('kplace', '', R); this.lap = el('klap', '', R); this.map = el('kmap', '', R); this.fizz = el('kfizz', '', R); this.big = el('kbig', '', R); this.tell = el('ktell', '', ui) }
  race(on: boolean) { this.root.classList.toggle('on', on); document.body.classList.toggle('racing', on); this.was = 0; this.corner() }
  course(C: Course, colours: string[]) {
    const X = C.pts.map(p => p.x), Z = C.pts.map(p => p.z), x0 = Math.min(...X), z0 = Math.min(...Z), w = Math.max(...X) - x0, h = Math.max(...Z) - z0, k = 100 / Math.max(w, h); this.box = [x0, z0, k, 0]; const d = C.pts.map((p, i) => `${i ? 'L' : 'M'}${((p.x - x0) * k).toFixed(1)} ${((p.z - z0) * k).toFixed(1)}`).join('') + 'Z', a = C.pts[0], W = (w * k).toFixed(0), H = (h * k).toFixed(0)
    this.map.innerHTML = `<svg viewBox="-9 -9 ${+W + 18} ${+H + 18}"><path d="${d}" class="o"/><path d="${d}" class="i"/><rect x="${((a.x - x0) * k - 5).toFixed(1)}" y="${((a.z - z0) * k - 1.5).toFixed(1)}" width="10" height="3" class="s"/>${colours.map((c, i) => `<circle r="${i ? 4.4 : 6}" fill="${c}" class="${i ? '' : 'me'}"/>`).reverse().join('')}</svg>`; this.dots = [...this.map.querySelectorAll('circle')].reverse()
  }
  dot(i: number, x: number, z: number) { const [x0, z0, k] = this.box, d = this.dots[i]; if (d) { d.setAttribute('cx', ((x - x0) * k).toFixed(1)); d.setAttribute('cy', ((z - z0) * k).toFixed(1)) } }
  at(n: number, lap: number, laps: number) { if (n !== this.was) { this.place.innerHTML = `${n}<i>${nth(n).slice(String(n).length)}</i>`; this.place.className = 'kplace p' + n; void this.place.offsetWidth; this.place.classList.add('pop'); this.was = n } const l = `Lap <b>${lap}</b> of ${laps}`; if (this.lap.innerHTML !== l) this.lap.innerHTML = l }
  shout(s: string, c = '') { this.big.className = 'kbig ' + c; this.big.innerHTML = s; void this.big.offsetWidth; if (s) this.big.classList.add('pop') }
  bottles(n: number, on = true) { if (n === this.n) return; this.n = n; this.fizz.innerHTML = on ? [0, 1, 2].map(i => `<span class="${i < n ? 'full' : ''}">${BOTTLE}</span>`).join('') : ''; this.fizz.classList.toggle('any', n > 0) }
  /** a line at the bottom, for a while */
  hint(s: string, secs = 4) { this.tell.innerHTML = s; this.tell.classList.toggle('on', !!s); this.tellT = secs }
  /** what he's supposed to be doing. Small, and out of the way */
  goal(s: string) { if (s === this.line) return; this.line = s; this.goal_.innerHTML = s; this.goal_.classList.toggle('on', !!s); this.goal_.classList.remove('new'); void this.goal_.offsetWidth; if (s) this.goal_.classList.add('new'); this.corner() }
  /** which bit of the glass people shouldn't talk over */ shy: number[] | null = null
  private corner() { const o = this.root.classList.contains('on') ? this.place : this.line ? this.goal_ : null; this.shy = o ? [o.offsetLeft + o.offsetWidth + 8, o.offsetTop + o.offsetHeight + 4] : null }
  private pin: HTMLElement | null = null; private hot: HTMLElement | null = null
  /** a pointer to somewhere: over it if it's in view, round the edge if it isn't */
  mark(p: THREE.Vector3 | null, cam?: THREE.PerspectiveCamera, from?: THREE.Vector3, far?: number) {
    const e = (this.pin ??= el('kpin', '<svg viewBox="0 0 40 50"><path d="M20 47 5 25Q-2 4 20 3 42 4 35 25Z"/><circle cx="20" cy="19" r="6"/></svg><b></b>', this.root.parentElement!)); const d = p && from ? Math.hypot(p.x - from.x, p.z - from.z) : 0; if (!p || !cam || d < 2.6) { e.classList.remove('on'); return }
    const q = P0.set(p.x, p.y + 1.7, p.z).project(cam), W = innerWidth, H = innerHeight, back = q.z > 1; let x = q.x, y = q.y; if (back) { x = -x; y = -y } const mx = 1 - 60 / W, top = 1 - 230 / H, low = -1 + (W < H ? 460 : 210) / H; let a = 0; if (back || Math.abs(x) > mx || y > top || y < low) { const cx = x || 0.001, k = Math.min(mx / Math.abs(cx), y > 0 ? Math.max(0.1, top) / Math.max(1e-3, y) : low / Math.min(-1e-3, y)); if (k < 1 || back) { x *= k; y *= k } x = Math.max(-mx, Math.min(mx, x)); y = Math.max(low, Math.min(top, y)); a = Math.atan2(x * W, y * H) + Math.PI; if (!back && Math.abs(q.x) <= mx) a = q.y > top ? Math.PI : 0 }
    e.style.transform = `translate(${((x * 0.5 + 0.5) * W).toFixed(1)}px, ${((0.5 - y * 0.5) * H).toFixed(1)}px)`; (e.firstElementChild as HTMLElement).style.rotate = a.toFixed(2) + 'rad'; const m = Math.round(far ?? d) + 'm', b = e.lastElementChild!; if (b.textContent !== m) b.textContent = m; e.classList.add('on')
  }
  /** how hot it still is, 0..1 */
  heat(k: number | null) { const e = (this.hot ??= el('kheat', '<i></i><span>HOT</span>', this.root.parentElement!)); e.classList.toggle('on', k !== null); if (k !== null) { (e.firstElementChild as HTMLElement).style.width = (k * 100).toFixed(1) + '%'; const w = k > 0.6 ? 'PIPING HOT' : k > 0.25 ? 'HOT' : k > 0 ? 'WARMISH' : 'COLD'; if (e.lastElementChild!.textContent !== w) e.lastElementChild!.textContent = w; e.dataset.k = k > 0.25 ? 'hot' : 'cold' } }
  update(dt: number) { if (this.tellT > 0 && (this.tellT -= dt) <= 0) this.tell.classList.remove('on') }
  /** who came where. Resolves with whichever button */
  results(title: string, sub: string, rows: { n: number; name: string; colour: string; time: string; me?: boolean }[], buttons: string[]) {
    return new Promise<number>(ok => { const P = el('kres', `<div class="kcard"><h2>${title}</h2><p>${sub}</p><ol>${rows.map((r, i) => `<li class="${r.me ? 'me' : ''}" style="--c:${r.colour};animation-delay:${0.15 + i * 0.12}s"><b>${nth(r.n)}</b><i></i><span>${r.name}</span><em>${r.time}</em></li>`).join('')}</ol><div class="kbtns"></div></div>`, this.root.parentElement!), B = P.querySelector('.kbtns')!; let sel = 0; const bs = buttons.map((b, i) => { const e = el('kbtn' + (i ? '' : ' first'), b, B as HTMLElement, 'button'); e.addEventListener('click', () => end(i)); return e })
      const mark = () => bs.forEach((b, i) => b.classList.toggle('sel', i === sel)), key = (e: KeyboardEvent) => { if (performance.now() - t0 < 700) return; if (/ArrowRight|KeyD|ArrowDown|KeyS/.test(e.code)) sel = (sel + 1) % bs.length; else if (/ArrowLeft|KeyA|ArrowUp|KeyW/.test(e.code)) sel = (sel + bs.length - 1) % bs.length; else if (/KeyE|Enter|Space/.test(e.code)) return end(sel); mark() }, t0 = performance.now(), end = (i: number) => { if (performance.now() - t0 < 500) return; removeEventListener('keydown', key); P.remove(); ok(i) }; mark(); addEventListener('keydown', key) })
  }
}
