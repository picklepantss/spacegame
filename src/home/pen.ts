/** Everything printed, painted or broadcast in this house is drawn here, by hand, with a fat black pen. */
import * as THREE from 'three'
import { cuttablePrint } from '../render/cutaway'
export const INK = '#0f0b18', PAPER = '#fff1d6'
export type Ctx2 = CanvasRenderingContext2D
export const font = (px: number, bold = true) => `${bold ? 800 : 600} ${px}px Grandstander, 'Comic Sans MS', sans-serif`
export const fonts = () => Promise.all([document.fonts.load(font(40), 'Aa'), document.fonts.load(font(40, false), 'Aa')]).catch(() => [])

export class Pen {
  constructor(public x: Ctx2, public w: number, public h: number, public ink = 5) { x.lineJoin = x.lineCap = 'round' }
  bg(c: string) { this.x.fillStyle = c; this.x.fillRect(0, 0, this.w, this.h); return this }
  /** a closed shape through these points. curve softens it */
  shape(p: number[][], fill: string | null, o: { ink?: number; curve?: boolean; open?: boolean; line?: string } = {}) {
    const x = this.x, n = p.length; x.beginPath(); if (o.curve) { const m = (i: number) => [(p[i % n][0] + p[(i + 1) % n][0]) / 2, (p[i % n][1] + p[(i + 1) % n][1]) / 2]; const s = m(0); x.moveTo(s[0], s[1]); for (let i = 1; i <= n; i++) { const e = m(i); x.quadraticCurveTo(p[i % n][0], p[i % n][1], e[0], e[1]) } } else { x.moveTo(p[0][0], p[0][1]); for (let i = 1; i < n; i++) x.lineTo(p[i][0], p[i][1]) } if (!o.open) x.closePath()
    if (fill) { x.fillStyle = fill; x.fill() } const k = o.ink ?? this.ink; if (k) { x.lineWidth = k; x.strokeStyle = o.line ?? INK; x.stroke() } return this
  }
  rect(a: number, b: number, w: number, h: number, fill: string | null, r = 0, ink = this.ink) { const x = this.x; x.beginPath(); x.roundRect(a, b, w, h, r); if (fill) { x.fillStyle = fill; x.fill() } if (ink) { x.lineWidth = ink; x.strokeStyle = INK; x.stroke() } return this }
  oval(cx: number, cy: number, rx: number, ry: number, fill: string | null, ink = this.ink, rot = 0) { const x = this.x; x.beginPath(); x.ellipse(cx, cy, Math.max(0, rx), Math.max(0, ry), rot, 0, 7); if (fill) { x.fillStyle = fill; x.fill() } if (ink) { x.lineWidth = ink; x.strokeStyle = INK; x.stroke() } return this }
  line(p: number[][], c = INK, w = this.ink, curve = false) { return this.shape(p, null, { open: true, ink: w, line: c, curve: false && curve }) }
  star(cx: number, cy: number, r: number, fill: string, ink = this.ink, rot = 0, n = 5, inner = 0.46) { const p: number[][] = []; for (let i = 0; i < n * 2; i++) { const a = rot - Math.PI / 2 + (i * Math.PI) / n, q = i % 2 ? r * inner : r; p.push([cx + Math.cos(a) * q, cy + Math.sin(a) * q]) } return this.shape(p, fill, { ink }) }
  /** words, centred unless told otherwise. edge is the thickness of the outline */
  text(s: string, x: number, y: number, px: number, fill = INK, o: { edge?: number; line?: string; align?: CanvasTextAlign; rot?: number; max?: number; thin?: boolean; sx?: number } = {}) {
    const c = this.x; c.save(); c.translate(x, y); if (o.rot) c.rotate(o.rot); if (o.sx) c.scale(o.sx, 1); c.font = font(px, !o.thin); c.textAlign = o.align ?? 'center'; c.textBaseline = 'middle'; if (o.max) { const w = c.measureText(s).width; if (w > o.max) c.scale(o.max / w, 1) } if (o.edge) { c.lineWidth = o.edge; c.strokeStyle = o.line ?? INK; c.strokeText(s, 0, 0) } c.fillStyle = fill; c.fillText(s, 0, 0); c.restore(); return this
  }
  /** a paragraph. Returns where it got to */
  para(s: string, x: number, y: number, w: number, px: number, lead = 1.2, fill = INK, align: CanvasTextAlign = 'left', thin = true) { const c = this.x; c.font = font(px, !thin); let l = ''; const put = () => { this.text(l.trim(), x, y, px, fill, { align, thin }); y += px * lead }; for (const q of s.split(' ')) { if (c.measureText(l + q).width > w && l) { put(); l = '' } l += q + ' ' } if (l.trim()) put(); return y }
  /** sunbeams */
  rays(cx: number, cy: number, n: number, c: string, r = 2000, rot = 0) { const x = this.x; x.fillStyle = c; for (let i = 0; i < n; i++) { const a = rot + (i * Math.PI * 2) / n, b = a + Math.PI / n; x.beginPath(); x.moveTo(cx, cy); x.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); x.lineTo(cx + Math.cos(b) * r, cy + Math.sin(b) * r); x.fill() } return this }
  dots(c: string, step: number, r: number, f: (x: number, y: number) => number = () => 1) { const x = this.x; x.fillStyle = c; for (let j = 0, k = 0; j < this.h + step; j += step * 0.87, k++) for (let i = (k % 2) * step * 0.5; i < this.w + step; i += step) { const q = r * f(i / this.w, j / this.h); if (q > 0.3) { x.beginPath(); x.arc(i, j, q, 0, 7); x.fill() } } return this }
  bubble(s: string, cx: number, cy: number, w: number, px: number, tail: [number, number] | null, fill = '#fffaf0') { const c = this.x; c.font = font(px); const L: string[] = []; let l = ''; for (const q of s.split(' ')) { if (c.measureText(l + q).width > w && l) { L.push(l.trim()); l = '' } l += q + ' ' } L.push(l.trim()); const W = Math.max(...L.map(q => c.measureText(q).width)) / 2 + px * 0.95, H = (L.length * px * 1.08) / 2 + px * 0.62; if (tail) { const a = Math.atan2(tail[1] - cy, tail[0] - cx), n = [-Math.sin(a) * px * 0.5, Math.cos(a) * px * 0.5]; this.shape([[cx + n[0], cy + n[1]], tail, [cx - n[0], cy - n[1]]], fill) } this.oval(cx, cy, W, H, fill); if (tail) { const a = Math.atan2(tail[1] - cy, tail[0] - cx), n = [-Math.sin(a) * px * 0.36, Math.cos(a) * px * 0.36]; this.shape([[cx + n[0], cy + n[1]], [cx + (tail[0] - cx) * 0.7 + n[0] * 0.3, cy + (tail[1] - cy) * 0.7 + n[1] * 0.3], [cx + (tail[0] - cx) * 0.7 - n[0] * 0.3, cy + (tail[1] - cy) * 0.7 - n[1] * 0.3], [cx - n[0], cy - n[1]]], fill, { ink: 0 }) } L.forEach((q, i) => this.text(q, cx, cy + (i - (L.length - 1) / 2) * px * 1.08 + px * 0.08, px)); return this }
  at(tx: number, ty: number, s: number, f: () => void, rot = 0, flip = 1) { const c = this.x; c.save(); c.translate(tx, ty); c.rotate(rot); c.scale(s * flip, s); f(); c.restore(); return this }

  // ---------------------------------------------------------------- the usual cast
  /** Captain Mop, Friend of the Clean. Stands on 0, about 200 tall */
  mop(o: { run?: number; arm?: number; mouth?: 'grin' | 'oh' | 'set'; cape?: number; mopRot?: number; blink?: boolean } = {}) {
    const r = o.run ?? 0, sw = Math.sin(r * 6.283), k = 6, cp = o.cape ?? 0; this.shape([[-22, -128], [22, -128], [40 + cp * 60, -60 - cp * 26], [58 + cp * 90, -10 - cp * 50 + sw * 6], [10, -26], [-44 + cp * 20, -8 - cp * 40 - sw * 6]], '#df6b58', { ink: k, curve: false })
    for (const q of [-1, 1]) { const a = sw * q * 24; this.line([[q * 13, -52], [q * 13 + a, -24]], INK, 27).line([[q * 13, -52], [q * 13 + a, -24]], '#5fa9ae', 16); this.shape([[q * 13 + a - 15, -24], [q * 13 + a + 13, -24], [q * 13 + a + 24, -2], [q * 13 + a - 15, -2]], '#ffd24a', { ink: k }) }
    this.shape([[-28, -132], [28, -132], [33, -92], [22, -46], [-22, -46], [-33, -92]], '#5fa9ae', { ink: k, curve: false }).rect(-25, -66, 50, 12, '#ffd24a', 3, 4).star(0, -100, 17, '#fff1d6', 4)
    this.oval(0, -160, 35, 33, '#e58a3c', k).shape([[-37, -174], [37, -174], [33, -152], [7, -150], [0, -157], [-7, -150], [-33, -152]], '#ffd24a', { ink: 4 }); for (const q of [-1, 1]) { this.oval(q * 15, -163, 9, o.blink ? 2 : 9, '#fff', 3); if (!o.blink) this.oval(q * 15 + 2, -162, 3.5, 4, INK, 0) }
    if (o.mouth === 'oh') this.oval(0, -139, 6, 8, INK, 0); else if (o.mouth === 'set') this.line([[-10, -140], [10, -141]], INK, 4); else this.shape([[-15, -146], [15, -146], [8, -134], [-8, -134]], '#fff', { ink: 3.5 }); this.shape([[-9, -192], [2, -212], [8, -191]], '#e58a3c', { ink: k })
    const a = o.arm ?? -0.5; for (const q of [-1, 1]) { const b = q > 0 ? a : 2.5 - sw * 0.4, e = [q * 27 + Math.cos(b) * 34, -120 + Math.sin(b) * 34]; this.line([[q * 27, -120], e], INK, 24).line([[q * 27, -120], e], '#5fa9ae', 13).oval(e[0], e[1], 11, 11, '#ffd24a', 4); if (q > 0) this.at(e[0], e[1], 1, () => { this.line([[0, 62], [0, -78]], INK, 13).line([[0, 62], [0, -78]], '#a9705a', 6); for (const [m, n, l] of [[-24, -78, 40], [24, -78, 40], [-13, -84, 50], [13, -84, 50], [0, -86, 54]]) this.oval(m, n - l * 0.42 + 14, 13, l * 0.52, '#fff1d6', 4, m * 0.02) }, o.mopRot ?? 0.35) }
    return this
  }
  /** the star of Moon Harbour. Stands on 0, about 150 tall */
  lamp(on = 1, tilt = 0, feeling = 0) { if (on > 0.05) { const g = this.x.createRadialGradient(0, -92, 10, 0, -92, 150); g.addColorStop(0, `rgba(255,232,150,${0.75 * on})`); g.addColorStop(1, 'rgba(255,232,150,0)'); this.x.fillStyle = g; this.x.fillRect(-170, -260, 340, 330) } this.oval(0, -6, 38, 11, '#83544a').line([[0, -8], [0, -84]], INK, 15).line([[0, -8], [0, -84]], '#dba63c', 7); return this.at(0, -88, 1, () => { this.shape([[-26, -56], [26, -56], [50, 12], [-50, 12]], on > 0.5 ? '#ffe9a6' : '#b89a78'); this.line([[-37, -22], [37, -22]], '#df6b58', 5); if (feeling) this.line([[-9, 28], [-9, 44 + feeling * 6]], '#dba63c', 4) }, tilt) }
  /** a planet with a ring round it, because there always is one */
  planet(cx: number, cy: number, r: number, c: string, ring = '#fff1d6', tilt = -0.35) { return this.at(cx, cy, 1, () => { this.oval(0, 0, r * 1.75, r * 0.42, null, r * 0.24 + this.ink).x.beginPath(); this.x.ellipse(0, 0, r * 1.75, r * 0.42, 0, 0, 7); this.x.lineWidth = r * 0.24; this.x.strokeStyle = ring; this.x.stroke(); this.oval(0, 0, r, r, c); this.x.beginPath(); this.x.ellipse(0, 0, r * 1.75, r * 0.42, 0, 0, Math.PI); this.x.lineWidth = r * 0.24 + this.ink; this.x.strokeStyle = INK; this.x.stroke(); this.x.lineWidth = r * 0.24; this.x.strokeStyle = ring; this.x.stroke() }, tilt) }
}
/** a canvas you can hang on things */
export class Sheet {
  c = document.createElement('canvas'); pen: Pen; tex: THREE.CanvasTexture; mesh: THREE.Mesh | null = null
  constructor(w: number, h: number, ink = 5) { this.c.width = w; this.c.height = h; this.pen = new Pen(this.c.getContext('2d', { alpha: true })!, w, h, ink); this.tex = new THREE.CanvasTexture(this.c); this.tex.colorSpace = THREE.NoColorSpace; this.tex.anisotropy = 4 }
  done() { this.tex.needsUpdate = true }
  /** cut to size, with round corners. dim is how much of the room's gloom it gets */
  hang(w: number, h: number, r = 0, dim: THREE.ColorRepresentation = 0xffffff, bulge = 0) {
    const s = new THREE.Shape(), a = w / 2, b = h / 2, k = Math.min(r, a, b); s.moveTo(-a + k, -b); s.lineTo(a - k, -b); if (k) s.absarc(a - k, -b + k, k, -Math.PI / 2, 0, false); s.lineTo(a, b - k); if (k) s.absarc(a - k, b - k, k, 0, Math.PI / 2, false); s.lineTo(-a + k, b); if (k) s.absarc(-a + k, b - k, k, Math.PI / 2, Math.PI, false); s.lineTo(-a, -b + k); if (k) s.absarc(-a + k, -b + k, k, Math.PI, Math.PI * 1.5, false)
    const g = new THREE.ShapeGeometry(s, 5), p = g.getAttribute('position'), u = g.getAttribute('uv'); for (let i = 0; i < p.count; i++) { u.setXY(i, p.getX(i) / w + 0.5, p.getY(i) / h + 0.5); if (bulge) p.setZ(i, bulge * (1 - (p.getX(i) / a) ** 2) * (1 - (p.getY(i) / b) ** 2)) } this.mesh = new THREE.Mesh(g, cuttablePrint(new THREE.MeshBasicMaterial({ map: this.tex, color: new THREE.Color().set(dim) }))); return this.mesh
  }
}
