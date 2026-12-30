import * as THREE from 'three'
import { clamp } from './math'

/** Keyboard, mouse, touch and gamepad folded into one small set of intentions. */
export class Input {
  move = new THREE.Vector2(); run = false; private look = { x: 0, y: 0 }; private keys = new Set<string>(); private jumpAt = -9; private acts = 0
  touch = false; locked = false; free = false /* true while a menu or dialogue owns the pointer */; /** but he can still look round, by dragging */ peek = false; sens = 1; invert = false
  onPause = () => {}; onTouch = () => {}; onAny = () => {}; onLockLost = () => {}; /** a touch on the picture that wasn't a drag */ onTap = () => {}
  private stick: { id: number; x: number; y: number } | null = null; private drag: { id: number; x: number; y: number; t?: number; d?: number } | null = null; /** a finger on the picture while it isn't his to turn */ private poke: { id: number; x: number; y: number; t: number } | null = null; private tMove = new THREE.Vector2(); private tRun = false; private padJump = false; private padAct = false; private padStart = false; private releasing = false; private fresh = false; private lockedAt = 0; private lastMove = 0; private spikes = 0
  constructor(private canvas: HTMLElement, private els: { zone: HTMLElement; base: HTMLElement; knob: HTMLElement; jump: HTMLElement; run: HTMLElement; act: HTMLElement }) {
    const typing = (e: KeyboardEvent) => (e.target as HTMLElement)?.tagName === 'INPUT'
    addEventListener('keydown', e => { if (typing(e) || e.metaKey || e.ctrlKey) return; if (/^(Space|Arrow|Tab)/.test(e.code)) e.preventDefault(); if (e.repeat) return; this.setTouch(false); this.onAny(); this.keys.add(e.code)
      if (e.code === 'Escape' || e.code === 'KeyP') this.onPause(); if (e.code === 'Space') this.jumpAt = performance.now(); if (e.code === 'KeyE' || e.code === 'Enter') this.acts++ })
    addEventListener('keyup', e => this.keys.delete(e.code)); addEventListener('blur', () => { this.keys.clear(); this.tHop = this.tGo = false; this.endTouch() }); document.addEventListener('visibilitychange', () => this.keys.clear())
    // capturing the pointer moves it, and some browsers report that (or the odd wild spike) as a flick of the wrist
    document.addEventListener('mousemove', e => { if (!this.locked) return; if (this.fresh || performance.now() - this.lockedAt < 90) { this.fresh = false; return } const m = Math.hypot(e.movementX, e.movementY); if (m > 220 && m > this.lastMove * 6 + 60 && this.spikes < 2) { this.spikes++; return } this.spikes = 0; this.lastMove = m; this.turn(e.movementX, e.movementY, 0.0023) })
    document.addEventListener('pointerlockchange', () => { const was = this.locked; this.locked = document.pointerLockElement === canvas; if (this.locked && !was) { this.fresh = true; this.lockedAt = performance.now(); this.lastMove = 0 } if (was && !this.locked && !this.releasing) this.onLockLost(); this.releasing = false }); document.addEventListener('pointerlockerror', () => { this.locked = false })
    canvas.addEventListener('contextmenu', e => e.preventDefault())
    canvas.addEventListener('pointerdown', e => { this.onAny(); if (e.pointerType === 'touch') this.setTouch(true); else { this.setTouch(false); if (!this.free) this.lock() } if (this.free && !this.peek) { this.poke = { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now() }; return } if (this.drag) return; this.drag = { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now(), d: 0 }; try { canvas.setPointerCapture(e.pointerId) } catch { /* synthetic */ } })
    canvas.addEventListener('pointermove', e => { if (this.drag?.id !== e.pointerId || this.locked) return; this.drag.d! += Math.abs(e.clientX - this.drag.x) + Math.abs(e.clientY - this.drag.y); this.turn(e.clientX - this.drag.x, e.clientY - this.drag.y, e.pointerType === 'touch' ? 0.0062 : 0.0042); this.drag.x = e.clientX; this.drag.y = e.clientY })
    for (const n of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) canvas.addEventListener(n, e => { const k = this.poke; if (k?.id === e.pointerId) { this.poke = null; if (n === 'pointerup' && performance.now() - k.t < 350 && Math.hypot(e.clientX - k.x, e.clientY - k.y) < 14) this.onTap() } const g = this.drag; if (g?.id !== e.pointerId) return; this.drag = null; if (n === 'pointerup' && performance.now() - g.t! < 300 && g.d! < 14) this.onTap() })
    // --- touch controls
    const { zone, jump, run, act } = els
    zone.addEventListener('pointerdown', e => { e.preventDefault(); this.setTouch(e.pointerType === 'touch' || this.touch); this.onAny(); if (this.stick) return; this.stick = { id: e.pointerId, x: e.clientX, y: e.clientY }; try { zone.setPointerCapture(e.pointerId) } catch { /* synthetic */ } this.els.base.classList.add('on'); this.els.base.style.left = e.clientX + 'px'; this.els.base.style.top = e.clientY + 'px'; this.moveStick(e.clientX, e.clientY) })
    zone.addEventListener('pointermove', e => { if (this.stick?.id === e.pointerId) this.moveStick(e.clientX, e.clientY) })
    for (const n of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) zone.addEventListener(n, e => { if (this.stick?.id === e.pointerId) this.endStick() })
    const press = (el: HTMLElement, f: () => void) => el.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); this.setTouch(true); this.onAny(); el.classList.add('hit'); f(); const up = () => { el.classList.remove('hit'); removeEventListener('pointerup', up); removeEventListener('pointercancel', up) }; addEventListener('pointerup', up); addEventListener('pointercancel', up) })
    press(jump, () => { this.jumpAt = performance.now() }); press(act, () => { this.acts++ }); press(run, () => { this.tRun = !this.tRun; run.classList.toggle('lit', this.tRun) })
    for (const [el, f] of [[jump, (v: boolean) => (this.tHop = v)], [run, (v: boolean) => (this.tGo = v)]] as const) { el.addEventListener('pointerdown', () => { f(true); const up = () => { f(false); removeEventListener('pointerup', up); removeEventListener('pointercancel', up) }; addEventListener('pointerup', up); addEventListener('pointercancel', up) }) }
  }
  private setTouch(t: boolean) { if (this.touch !== t) { this.touch = t; this.onTouch() } }
  private moveStick(x: number, y: number) { const R = 52, dx = x - this.stick!.x, dy = y - this.stick!.y, l = Math.hypot(dx, dy), k = l > R ? R / l : 1; this.els.knob.style.transform = `translate(${dx * k}px,${dy * k}px)`; const m = clamp((l - 6) / (R - 10), 0, 1); this.tMove.set(l ? (dx / l) * m : 0, l ? (-dy / l) * m : 0); if (l > R * 1.9) { this.stick!.x = x - (dx / l) * R * 1.9; this.stick!.y = y - (dy / l) * R * 1.9; this.els.base.style.left = this.stick!.x + 'px'; this.els.base.style.top = this.stick!.y + 'px' } }
  private endStick() { this.stick = null; this.tMove.set(0, 0); this.els.knob.style.transform = ''; this.els.base.classList.remove('on'); this.els.base.style.left = this.els.base.style.top = '' }
  endTouch() { if (this.stick) this.endStick(); this.drag = null }
  private turn(dx: number, dy: number, k: number) { this.look.x += dx * k * this.sens; this.look.y += dy * k * this.sens * (this.invert ? -1 : 1) }
  lock() { if (this.touch || this.locked) return; try { const p = (this.canvas as any).requestPointerLock?.() as Promise<void> | undefined; p?.catch?.(() => { /* refused in a sandbox: dragging still turns the camera */ }) } catch { /* as above */ } }
  unlock() { if (document.pointerLockElement) { this.releasing = true; document.exitPointerLock() } }
  /** call once per frame */
  update(dt: number) {
    const k = (...c: string[]) => (c.some(x => this.keys.has(x)) ? 1 : 0); this.move.set(k('KeyD') - k('KeyA'), k('KeyW', 'ArrowUp') - k('KeyS', 'ArrowDown')); this.run = !!k('ShiftLeft', 'ShiftRight') || (this.tRun && this.touch)
    if (!this.peek) this.look.x += (k('ArrowRight') - k('ArrowLeft')) * 2.2 * dt; if (this.touch) this.move.add(this.tMove)
    const p = navigator.getGamepads?.()?.find(g => g && g.mapping === 'standard'); if (p) { const z = (v: number) => (Math.abs(v) < 0.16 ? 0 : v); const x = z(p.axes[0]), y = z(p.axes[1]); this.move.x += x; this.move.y -= y; this.look.x += z(p.axes[2]) * 2.8 * dt; this.look.y += z(p.axes[3]) * 2.0 * dt; this.run ||= p.buttons[2]?.pressed || p.buttons[7]?.pressed || Math.hypot(x, y) > 0.95; const j = p.buttons[0]?.pressed, a = p.buttons[3]?.pressed || p.buttons[1]?.pressed, s = p.buttons[9]?.pressed; if (j && !this.padJump) { this.jumpAt = performance.now(); this.onAny() } if (a && !this.padAct) this.acts++; if (s && !this.padStart) this.onPause(); this.padJump = !!j; this.padGo = !!(p.buttons[2]?.pressed || p.buttons[7]?.pressed); this.padAct = !!a; this.padStart = !!s }
    if (this.move.lengthSq() > 1) this.move.normalize()
  }
  /** for anything with a wheel: the arrows steer as well */ get wheel() { const k = (...c: string[]) => (c.some(x => this.keys.has(x)) ? 1 : 0); return clamp(this.move.x + k('ArrowRight') - k('ArrowLeft'), -1, 1) }
  /** is it still being pressed? */ get hopping() { return this.keys.has('Space') || this.tHop || this.padJump }
  get going() { return this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') || this.tGo || this.padGo } private tHop = false; private tGo = false; private padGo = false
  takeLook() { const l = { ...this.look }; this.look.x = this.look.y = 0; return l }
  takeJump(buffer = 130) { if (performance.now() - this.jumpAt < buffer) { this.jumpAt = -9999; return true } return false }
  takeAct() { const a = this.acts > 0; this.acts = 0; return a }
  clear() { this.acts = 0; this.jumpAt = -9999; this.takeLook() }
}
