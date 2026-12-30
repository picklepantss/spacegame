/** Whatever's being used to steer with: a thumb, some keys, a pad. It goes on its own; all anybody has to do is point it. */
import { clamp } from '../core/math'
export interface Read { steer: number; hop: boolean; hopNow: boolean; item: boolean; brake: boolean; any: boolean }
export class Paws {
  private keys = new Set<string>(); private itemN = 0; private anyN = 0; private was = false; private hold = false; private stick: { id: number; x: number; y: number; dx: number; dy: number } | null = null; private padItem = false; on = false; get touch() { return document.body.classList.contains('gp-touch') } onPause = () => {}
  constructor(private pad: HTMLElement, private hop: HTMLElement, private item: HTMLElement, private ring: HTMLElement, private touched: (t: boolean) => void) {
    addEventListener('keydown', e => { if (!this.on || e.metaKey || e.ctrlKey) return; if (/^(Space|Arrow|Tab|Enter)/.test(e.code)) e.preventDefault(); if (e.repeat) return; this.touched(false); if (e.code === 'Escape' || e.code === 'KeyP') { this.onPause(); return } this.keys.add(e.code); this.anyN++; if (/^(Shift|KeyE|Enter|KeyX|KeyF)/.test(e.code)) this.itemN++ }); addEventListener('keyup', e => this.keys.delete(e.code)); addEventListener('blur', () => this.clear())
    pad.addEventListener('pointerdown', e => { if (!this.on) return; e.preventDefault(); this.anyN++; if (e.pointerType === 'touch') this.touched(true); if (this.stick) return; this.stick = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0 }; try { pad.setPointerCapture(e.pointerId) } catch { /* synthetic */ } this.show() })
    pad.addEventListener('pointermove', e => { const s = this.stick; if (s?.id !== e.pointerId) return; s.dx = e.clientX - s.x; s.dy = e.clientY - s.y; const R = 62; /* it comes along with you, so turning back is always right there */ if (Math.abs(s.dx) > R) { s.x += s.dx - Math.sign(s.dx) * R; s.dx = Math.sign(s.dx) * R } this.show() })
    for (const n of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) pad.addEventListener(n, e => { if (this.stick?.id === e.pointerId) { this.stick = null; this.show() } })
    const press = (el: HTMLElement, f: (v: boolean) => void) => el.addEventListener('pointerdown', e => { if (!this.on) return; e.preventDefault(); e.stopPropagation(); this.anyN++; if (e.pointerType === 'touch') this.touched(true); el.classList.add('hit'); f(true); const id = e.pointerId, up = (q: PointerEvent) => { if (q.pointerId !== id) return; el.classList.remove('hit'); f(false); removeEventListener('pointerup', up); removeEventListener('pointercancel', up) }; addEventListener('pointerup', up); addEventListener('pointercancel', up) })
    press(hop, v => (this.hold = v)); press(item, v => { if (v) this.itemN++ }); for (const el of [pad, hop, item]) el.addEventListener('contextmenu', e => e.preventDefault())
  }
  private show() { const s = this.stick, r = this.ring; r.classList.toggle('on', !!s); if (s) { r.style.left = s.x + 'px'; r.style.top = s.y + 'px'; (r.firstElementChild as HTMLElement).style.transform = `translateX(${clamp(s.dx, -62, 62)}px)` } }
  clear() { this.keys.clear(); this.hold = false; this.stick = null; this.itemN = this.anyN = 0; this.show() }
  buzz(ms: number) { if (this.stick) try { navigator.vibrate?.(ms) } catch { /* no */ } }
  read(_dt: number): Read {
    const k = (...c: string[]) => (c.some(x => this.keys.has(x)) ? 1 : 0); let steer = k('KeyD', 'ArrowRight') - k('KeyA', 'ArrowLeft'), hop = this.hold || !!k('Space'), brake = !!k('KeyS', 'ArrowDown'); const s = this.stick; if (s) { const v = s.dx / 46; steer += Math.sign(v) * Math.pow(Math.min(1, Math.max(0, Math.abs(v) - 0.08) / 0.92), 1.15); brake ||= s.dy > 70 && Math.abs(s.dx) < 34 }
    const p = navigator.getGamepads?.()?.find(g => g && g.mapping === 'standard'); if (p) { const x = p.axes[0]; if (Math.abs(x) > 0.14) steer += x; hop ||= p.buttons[0]?.pressed || p.buttons[5]?.pressed || p.buttons[7]?.pressed; brake ||= p.buttons[1]?.pressed; const i = !!(p.buttons[2]?.pressed || p.buttons[3]?.pressed || p.buttons[4]?.pressed || p.buttons[6]?.pressed); if (i && !this.padItem) this.itemN++; this.padItem = i }
    const now = hop && !this.was; this.was = hop; const r = { steer: clamp(steer, -1, 1), hop, hopNow: now, item: this.itemN > 0, brake, any: this.anyN > 0 }; this.itemN = this.anyN = 0; return r
  }
}
