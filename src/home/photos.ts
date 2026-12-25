/** The family album. Nobody drew these: the family really did stand there and really did pull those faces. */
import * as THREE from 'three'
import type { Emotion } from '../acting/expressions'
import type { Gesture } from '../acting/clips'
import type { Performer } from '../acting/performer'
import type { Biped } from '../characters/actor'
import { rad } from '../core/math'
import { U } from '../render/shared'
import { INK, Pen, Sheet } from './pen'

export interface Sitter { a: Biped; perf: Performer; x: number; z?: number; y?: number; yaw?: number; feel: Emotion; k?: number; /** 1 wide awake, 0 blinking at exactly the wrong moment */ open?: number; scale?: number; head?: number; roll?: number; reach?: Biped['reach']; do?: Gesture }
const flat = (() => { let t: THREE.DataTexture | null = null; return (v: number) => { t = new THREE.DataTexture(new Uint8Array([v, 255, 255, 255]), 1, 1); t.needsUpdate = true; return t } })()
/** stand these people together, say cheese, and hand back the picture with nothing behind them */
export function snap(r: THREE.WebGLRenderer, who: Sitter[], eye: [number, number, number], at: [number, number, number], fov: number, w: number, h: number): HTMLCanvasElement {
  const s = new THREE.Scene(), cam = new THREE.PerspectiveCamera(fov, w / h, 0.1, 60); cam.position.set(...eye); cam.lookAt(new THREE.Vector3(...at)); const back: (() => void)[] = []
  for (const q of who) { const { a, perf } = q, R = a.root, was = { p: R.parent, pos: R.position.clone(), ry: R.rotation.y, sc: R.scale.clone(), v: R.visible, m: a.model.visible, sit: a.sit, reach: a.reach, mood: a.mood, blend: a.armBlend, speed: a.speed, post: { ...a.posture }, hy: a.headYaw, hp: a.headPitch, roll: a.headRoll }
    s.add(R); R.position.set(q.x, q.y ?? 0, q.z ?? 0); R.rotation.y = q.yaw ?? 0; R.visible = a.model.visible = true; if (q.scale) R.scale.multiplyScalar(q.scale); a.sit = 0; a.speed = 0; a.reach = q.reach ?? {}; a.armBlend = 0; Object.assign(a.posture, { lean: 0, chest: 0, neck: 0, hip: 0, side: 0 }); a.headYaw = 0; a.headPitch = 0.02; a.headRoll = q.roll ?? 0; a.mood = { open: 0.9, low: 0, mouth: 'smile' }; perf.feel(q.feel, q.k ?? 1.4, 9); if (q.do) perf.do(q.do); for (let i = 0; i < 24; i++) { if (q.open !== undefined) a.mood.open = q.open; perf.update(1 / 30, false); a.update(1 / 30) } if (q.head) a.bones.head.scale.multiplyScalar(q.head)
    back.push(() => { perf.stop(); perf.settle(); a.bones.head.scale.set(1, 1, 1); was.p?.add(R); R.position.copy(was.pos); R.rotation.y = was.ry; R.scale.copy(was.sc); R.visible = was.v; a.model.visible = was.m; a.sit = was.sit; a.reach = was.reach; a.mood = was.mood; a.armBlend = was.blend; a.speed = was.speed; Object.assign(a.posture, was.post); a.headYaw = was.hy; a.headPitch = was.hp; a.headRoll = was.roll; a.update(0.001); R.updateMatrixWorld(true) }) }
  const keep = { g: U.uGround.value, s: U.uShadow.value, on: U.uShadowOn.value, ink: U.uInk.value.clone(), res: U.uRes.value.clone() }; U.uGround.value = flat(60); U.uShadow.value = flat(255); U.uShadowOn.value = 0; U.uInk.value.z = ((2 * Math.tan(rad(fov / 2))) / h) * 0.9; U.uRes.value.set(w, h)
  const rt = new THREE.WebGLRenderTarget(w, h, { samples: 4 }), col = r.getClearColor(new THREE.Color()), al = r.getClearAlpha(); r.setRenderTarget(rt); r.setClearColor(0x000000, 0); r.clear(); r.render(s, cam); const px = new Uint8Array(w * h * 4); r.readRenderTargetPixels(rt, 0, 0, w, h, px); r.setRenderTarget(null); r.setClearColor(col, al); rt.dispose(); U.uGround.value = keep.g; U.uShadow.value = keep.s; U.uShadowOn.value = keep.on; U.uInk.value.copy(keep.ink); U.uRes.value.copy(keep.res); for (const f of back) f()
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d')!, im = x.createImageData(w, h); for (let j = 0; j < h; j++) im.data.set(px.subarray((h - 1 - j) * w * 4, (h - j) * w * 4), j * w * 4); x.putImageData(im, 0, 0); return c
}
/** Dad blinked, Nib didn't stand still, and somebody was made to wear the jumper */
export function family(p: Pen, cut: HTMLCanvasElement) {
  p.bg('#6aa2dc'); p.oval(p.w * 0.80, p.h * 0.22, 46, 46, '#fff1d6').oval(p.w * 0.62, p.h * 0.14, 20, 20, '#ffd24a'); p.shape([[0, p.h * 0.52], [p.w * 0.3, p.h * 0.46], [p.w * 0.7, p.h * 0.53], [p.w, p.h * 0.47], [p.w, p.h], [0, p.h]], '#35909a').shape([[0, p.h * 0.68], [p.w * 0.4, p.h * 0.62], [p.w, p.h * 0.69], [p.w, p.h], [0, p.h]], '#e3c994')
  p.at(p.w * 0.10, p.h * 0.72, 1.3, () => { p.line([[0, 0], [10, -70], [4, -130]], INK, 22).line([[0, 0], [10, -70], [4, -130]], '#a9705a', 12); for (const a of [-2.6, -1.9, -1.2, -0.4]) p.shape([[4, -130], [4 + Math.cos(a) * 44, -130 + Math.sin(a) * 40 - 10], [4 + Math.cos(a) * 76, -122 + Math.sin(a) * 48]], '#7fae6a') }); p.x.fillStyle = 'rgba(15,11,24,.20)'; p.x.beginPath(); p.x.ellipse(p.w / 2, p.h * 0.95, p.w * 0.44, p.h * 0.05, 0, 0, 7); p.x.fill(); p.x.drawImage(cut, 0, 0, p.w, p.h); p.text('Holidays, year 12', p.w - 14, p.h - 20, 24, '#fff1d6', { align: 'right', edge: 7, thin: true })
}
/** he was two, and he got in by himself */
export function bath(p: Pen, cut: HTMLCanvasElement) {
  p.bg('#ecd5a4'); for (let i = 0; i < 7; i++) p.line([[0, i * 70 + 20], [p.w, i * 70 + 20]], '#dfc48c', 5); const cx = p.w * 0.5, cy = p.h * 0.52, R = p.w * 0.43; p.shape([[cx - 90, p.h + 20], [cx - 60, cy + R * 0.9], [cx + 60, cy + R * 0.9], [cx + 90, p.h + 20]], '#b7aebb'); p.x.save(); p.x.beginPath(); p.x.arc(cx, cy, R, 0, 7); p.x.clip(); p.bg('#3f8f96'); p.x.drawImage(cut, 0, 0, p.w, p.h); p.x.fillStyle = 'rgba(95,200,205,.30)'; p.x.fillRect(0, 0, p.w, p.h); p.at(cx - 126, cy + 92, 0.6, () => p.shape([[-30, -40], [-6, -40], [-6, 0], [34, 6], [34, 28], [-30, 26]], '#df6b58', { curve: false }), 0.4).at(cx + 128, cy - 60, 0.6, () => p.shape([[-30, -40], [-6, -40], [-6, 0], [34, 6], [34, 28], [-30, 26]], '#ffd24a'), -0.7); p.x.restore()
  for (let i = 0; i < 13; i++) p.oval(cx - 88 + i * 15, cy + 88 + Math.sin(i * 2.4) * 12, 15 + (i % 3) * 5, 14 + (i % 3) * 5, '#fff', 3.5); p.oval(cx, cy, R, R, null, 9); p.shape([[cx - R * 0.66, cy - R * 0.30], [cx - R * 0.44, cy - R * 0.62], [cx - R * 0.34, cy - R * 0.56], [cx - R * 0.56, cy - R * 0.25]], 'rgba(255,255,255,.75)', { ink: 0 }); p.oval(cx, cy + 4, R + 14, R * 0.20, null, 21); p.x.beginPath(); p.x.ellipse(cx, cy + 4, R + 14, R * 0.20, 0, 0, Math.PI); p.x.lineWidth = 12; p.x.strokeStyle = '#4f827d'; p.x.stroke(); p.text('HAM, 2. HE GOT IN BY HIMSELF', p.w / 2, p.h - 22, 24, '#d8493f', { edge: 7, line: '#fff1d6', max: p.w * 0.92 })
}
export { Sheet }
