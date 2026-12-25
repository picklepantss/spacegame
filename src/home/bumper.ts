/** BUMPER MOON. Two bumpers, one small moon, no brakes. The set it runs on is older than the person playing it. */
import { clamp, damp, rnd, wrap } from '../core/math'
import { INK, Pen, Sheet } from './pen'

const W = 400, H = 288, CX = 200, CY = 158, SQ = 0.80 // seen from a bit above
interface Bump { x: number; y: number; vx: number; vy: number; a: number; cool: number; dash: number; off: number; col: string; dk: string; name: string; face: number; hurt: number; spin: number }
export interface Rival { name: string; col: string; dk: string; /** how well they aim, how often they go for it, how much they mind the edge */ aim: number; dare: number; care: number; pace: number; hello: string; won: string; lost: string }
export const RIVALS: Rival[] = [
  { name: 'NIB', col: '#a484bf', dk: '#74609a', aim: 0.35, dare: 0.62, care: 0.12, pace: 0.62, hello: 'I am a BUS', won: 'BEEP BEEP', lost: 'i let you' },
  { name: 'DAD', col: '#7fae6a', dk: '#587d49', aim: 0.60, dare: 0.42, care: 0.62, pace: 0.74, hello: 'after you!', won: 'sorry! sorry', lost: 'well played son' },
  { name: 'EARLY', col: '#e9a13c', dk: '#b5742a', aim: 0.74, dare: 0.85, care: 0.50, pace: 0.88, hello: 'GO! no wait. GO!', won: 'did you SEE that', lost: 'best of 100' },
  { name: 'MUM', col: '#d8493f', dk: '#98302b', aim: 0.92, dare: 1.05, care: 0.88, pace: 0.98, hello: 'hello love', won: 'dinner in 10', lost: '...again.' },
]
type Phase = 'title' | 'ready' | 'play' | 'point' | 'end'
export class Bumper {
  sheet = new Sheet(W, H, 5); phase: Phase = 'title'; private t = 0; private you!: Bump; private cpu!: Bump; score = [0, 0]; rival = 0; private R = 96; private shake = 0; private sparks: { x: number; y: number; vx: number; vy: number; t: number }[] = []; private trail: { x: number; y: number; t: number }[] = []; private won = -1; private think = 0; private goal = [0, 0]; private hold = 0; private craters = [[-38, -22, 17], [30, 28, 22], [44, -34, 10]]; /** how far up the family he's got */ best = 0
  /** noises: go, bump, dash, off, win, lose */ onSound = (_: string) => {}; /** a match is over: 0 you, 1 them */ onOver = (_who: number, _rival: number) => {}
  constructor() { this.reset() }
  private one(x: number, col: string, dk: string, name: string): Bump { return { x, y: 0, vx: 0, vy: 0, a: x < 0 ? 0 : Math.PI, cool: 0, dash: 0, off: 0, col, dk, name, face: 0, hurt: 0, spin: 0 } }
  private reset() { const r = RIVALS[this.rival]; this.you = this.one(-52, '#ffd24a', '#c99315', 'HAM'); this.cpu = this.one(52, r.col, r.dk, r.name); this.R = 96; this.think = 0.4; this.trail = [] }
  /** choose who's next: the first person he hasn't beaten */
  insert(best: number) { this.best = best; this.rival = Math.min(RIVALS.length - 1, best); this.phase = 'title'; this.t = 0; this.score = [0, 0]; this.reset() }
  private boost(b: Bump, dx: number, dy: number) { if (b.cool > 0 || b.off) return; const l = Math.hypot(dx, dy); if (l < 0.1) { dx = Math.cos(b.a); dy = Math.sin(b.a) } else { dx /= l; dy /= l } b.vx += dx * 215; b.vy += dy * 215; b.cool = 0.95; b.dash = 0.30; this.onSound('dash') }
  private drive(b: Bump, mx: number, my: number, pace: number, dt: number) {
    b.cool -= dt; b.dash -= dt; b.hurt -= dt; if (b.off) { b.off += dt; b.x += b.vx * dt * 0.7; b.y += b.vy * dt * 0.7; b.spin += dt * 7; return } let soft = 1; for (const [x, y, r] of this.craters) if (Math.hypot(b.x - x, b.y - y) < r) soft = 0.45
    b.vx += mx * 330 * pace * soft * dt; b.vy += my * 330 * pace * soft * dt; const k = Math.exp(-(soft < 1 ? 3.2 : 1.55) * dt); b.vx *= k; b.vy *= k; b.x += b.vx * dt; b.y += b.vy * dt; const v = Math.hypot(b.vx, b.vy); if (Math.hypot(mx, my) > 0.15) b.a += wrap(Math.atan2(my, mx) - b.a) * (1 - Math.exp(-10 * dt)); else if (v > 60) b.a += wrap(Math.atan2(b.vy, b.vx) - b.a) * (1 - Math.exp(-2 * dt))
    if (Math.hypot(b.x, b.y) > this.R + 5) { b.off = 0.01; b.face = 2 }
  }
  /** the other driver */
  private brain(dt: number): [number, number, boolean] {
    const r = RIVALS[this.rival], c = this.cpu, y = this.you; this.think -= dt; if (this.think < 0) { this.think = rnd(0.12, 0.42) / r.pace; const lead = r.aim * 0.28, e = (1 - r.aim) * 52; this.goal = [y.x + y.vx * lead + rnd(-e, e), y.y + y.vy * lead + rnd(-e, e)]; const edge = Math.hypot(c.x, c.y) / this.R; if (edge > 0.62 && Math.random() < r.care) this.goal = [-c.x * 0.4, -c.y * 0.4]; else if (Math.random() > r.dare * 0.75) this.goal = [rnd(-40, 40), rnd(-40, 40)] }
    const dx = this.goal[0] - c.x, dy = this.goal[1] - c.y, l = Math.hypot(dx, dy) || 1, tx = y.x - c.x, ty = y.y - c.y, d = Math.hypot(tx, ty), on = (tx * dx + ty * dy) / (d * l), edge = (c.x + (dx / l) * 46) ** 2 + (c.y + (dy / l) * 46) ** 2 < (this.R * (1.25 - r.care * 0.35)) ** 2
    return [dx / l, dy / l, d < 62 && on > 0.82 && edge && Math.random() < dt * 4.2 * r.dare]
  }
  step(dt: number, mx: number, my: number, bump: boolean) {
    this.t += dt; this.shake = damp(this.shake, 0, 9, dt); for (const s of this.sparks) { s.t -= dt; s.x += s.vx * dt; s.y += s.vy * dt } this.sparks = this.sparks.filter(s => s.t > 0); if ((this.hold -= dt) > 0) return
    if (this.phase === 'title') { if (bump && this.t > 0.3) { this.phase = 'ready'; this.t = 0; this.onSound('go') } return }
    if (this.phase === 'ready') { if (this.t > 1.9) { this.phase = 'play'; this.t = 0; this.onSound('go') } return }
    if (this.phase === 'end') { if (bump && this.t > 1.0) { const w = this.won; if (w === 0) this.insert(Math.max(this.best, this.rival + 1)); else this.insert(this.best); this.phase = 'title' } return }
    const y = this.you, c = this.cpu, live = this.phase === 'play'; this.drive(y, live ? mx : 0, live ? my : 0, 1, dt); if (live && bump) this.boost(y, mx, my); if (live && !y.off) { const d = Math.hypot(y.x, y.y) || 1, out = (y.vx * y.x + y.vy * y.y) / d; if (d > this.R * 0.70 && out > 0 && mx * y.x + my * y.y < 0) { const k = out * (1 - Math.exp(-5.5 * dt)) / d; y.vx -= y.x * k; y.vy -= y.y * k } } const [ax, ay, go] = this.brain(dt); this.drive(c, live ? ax : 0, live ? ay : 0, RIVALS[this.rival].pace, dt); if (live && go) this.boost(c, this.you.x - c.x, this.you.y - c.y); if (live) this.R = Math.max(58, this.R - dt * 1.15)
    for (const b of [y, c]) if (b.dash > 0 && !b.off) this.trail.push({ x: b.x, y: b.y, t: 0.3 }); for (const q of this.trail) q.t -= dt; this.trail = this.trail.filter(q => q.t > 0)
    { const dx = c.x - y.x, dy = c.y - y.y, d = Math.hypot(dx, dy) || 1; if (d < 34 && !y.off && !c.off) { const nx = dx / d, ny = dy / d, over = 34 - d; y.x -= nx * over / 2; y.y -= ny * over / 2; c.x += nx * over / 2; c.y += ny * over / 2; const rel = (y.vx - c.vx) * nx + (y.vy - c.vy) * ny; if (rel > 0) { const f = rel * 0.94 + 46, wy = y.dash > 0 ? 0.55 : 1, wc = c.dash > 0 ? 0.55 : 1; y.vx -= nx * f * wy; y.vy -= ny * f * wy; c.vx += nx * f * wc; c.vy += ny * f * wc; if (rel > 55) { this.shake = Math.min(9, rel * 0.035); this.hold = rel > 130 ? 0.07 : 0.02; y.hurt = c.hurt = 0.4; for (let i = 0; i < 7; i++) { const a = rnd(6.28); this.sparks.push({ x: y.x + dx / 2, y: y.y + dy / 2, vx: Math.cos(a) * rnd(50, 130), vy: Math.sin(a) * rnd(50, 130), t: rnd(0.2, 0.45) }) } this.onSound('bump') } } } }
    if (live && (y.off || c.off)) { const w = c.off && !y.off ? 0 : y.off && !c.off ? 1 : y.off < c.off ? 0 : 1; this.won = w; this.score[w]++; (w ? c : y).face = 1; this.phase = 'point'; this.t = 0; this.onSound('off') }
    if (this.phase === 'point' && this.t > 1.9) { if (this.score[this.won] >= 2) { this.phase = 'end'; this.t = 0; this.onSound(this.won ? 'lose' : 'win'); this.onOver(this.won, this.rival) } else { this.reset(); this.phase = 'ready'; this.t = 0.6 } }
  }
  /** the attract screen, or whatever's going on */
  draw() {
    const p = this.sheet.pen, x = p.x, t = this.t, s = this.shake; x.save(); p.bg('#0d0c1a'); for (let i = 0; i < 46; i++) p.oval((i * 97 + (this.phase === 'title' ? t * 12 : 0)) % W, (i * 61) % H, i % 7 ? 1.6 : 2.8, i % 7 ? 1.6 : 2.8, i % 5 ? '#fff' : '#ffd24a', 0); x.translate(rnd(-s, s), rnd(-s, s)); p.planet(346, 58, 19, '#35c0b0')
    const R = this.R, moon = () => { p.oval(CX, CY + 13, R + 3, (R + 3) * SQ, '#5f5670'); p.oval(CX, CY, R, R * SQ, '#b7aebb'); x.save(); x.beginPath(); x.ellipse(CX, CY, R - 2, (R - 2) * SQ, 0, 0, 7); x.clip(); for (const [a, b, r] of this.craters) p.oval(CX + a, CY + b * SQ, r, r * SQ, '#8d8498', 4); x.restore(); if (R < 70 && Math.sin(t * 12) > 0) { x.lineWidth = 5; x.strokeStyle = '#d8493f'; x.beginPath(); x.ellipse(CX, CY, R, R * SQ, 0, 0, 7); x.stroke() } }
    const car = (b: Bump) => { const far = b.off ? Math.max(0.05, 1 - b.off * 0.55) : 1, X = CX + b.x, Y = CY + b.y * SQ - (b.off ? b.off * 22 : 0); p.at(X, Y, far, () => { const a = b.a + b.spin, c = Math.cos(a), sn = Math.sin(a) * SQ; if (!b.off) p.oval(0, 5, 19, 14, 'rgba(15,11,24,.35)', 0); p.oval(0, -1, 18, 15, b.dk).oval(0, -7, 18, 14.5, b.col); p.oval(c * 9, -8 + sn * 9, 7, 6, '#fff1d6', 3.5); p.oval(0, -15, 9, 9, b.name === 'HAM' ? '#4fb3b0' : b.col, 4); if (b.name === 'HAM') { p.line([[-15, -17], [15, -17]], INK, 13).line([[-14, -17], [14, -17]], '#4fb3b0', 7) } const e = b.face === 2 || b.hurt > 0; for (const q of [-1, 1]) { const ex = q * (b.name === 'HAM' ? 12 : 4) + c * 2; p.oval(ex, -17 + sn * 2, 4, e ? 5 : 4, '#fff', 2).oval(ex + c * 1.4, -17 + sn * 3, 1.8, 2, INK, 0) } p.line([[-c * 12, -8 - sn * 12], [-c * 12, -36 - sn * 12]], INK, 3); p.shape([[-c * 12, -36 - sn * 12], [-c * 12 - 14, -31 - sn * 12], [-c * 12, -26 - sn * 12]], b.cool > 0 ? '#6b6680' : '#d8493f', { ink: 3 }) }, 0) }
    if (this.phase === 'title') {
      moon(); this.you.x = Math.cos(t * 1.3) * 46; this.you.y = Math.sin(t * 1.3) * 46; this.you.a = t * 1.3 + 1.6; this.cpu.x = Math.cos(t * 1.3 + 3.1) * 46; this.cpu.y = Math.sin(t * 1.3 + 3.1) * 46; this.cpu.a = t * 1.3 + 4.7; for (const b of [this.you, this.cpu].sort((a, b) => a.y - b.y)) car(b); p.text('BUMPER', CX, 36, 56, '#ffd24a', { edge: 14 }).text('MOON', CX, 82, 56, '#ff8a1f', { edge: 14 }); if (Math.sin(t * 5) > -0.4) p.rect(CX - 112, 246, 224, 32, INK, 8, 0).text(`HAM  v  ${RIVALS[this.rival].name}`, CX, 264, 25, '#fff1d6'); x.restore(); this.sheet.done(); return
    }
    for (const b of [this.you, this.cpu]) if (b.off && b.y < 0) car(b); moon(); for (const q of this.trail) p.oval(CX + q.x, CY + q.y * SQ, 14 * q.t * 3.2, 11 * q.t * 3.2, 'rgba(255,241,214,.5)', 0); for (const b of [this.you, this.cpu].sort((a, b) => a.y - b.y)) if (!(b.off && b.y < 0)) car(b); for (const q of this.sparks) p.star(CX + q.x, CY + q.y * SQ, 9, '#ffd24a', 2.5, q.t * 9, 4, 0.3)
    x.save(); x.translate(26, 20); p.rect(9, 9, 132, 31, INK, 8, 0).text('HAM', 38, 26, 21, '#ffd24a'); for (let i = 0; i < 2; i++) p.oval(82 + i * 28, 24, 9, 9, i < this.score[0] ? '#ffd24a' : '#3a3550', 3); p.rect(9, 46, 132, 31, INK, 8, 0).text(this.cpu.name, 38, 63, 21, this.cpu.col, { max: 52 }); for (let i = 0; i < 2; i++) p.oval(82 + i * 28, 61, 9, 9, i < this.score[1] ? this.cpu.col : '#3a3550', 3); x.restore()
    const say = (w: string, k: number, c = '#fff1d6', y = 122) => p.at(CX, y, Math.max(0.1, k), () => p.text(w, 0, 0, 62, c, { edge: 17, max: 370 }), -0.05), r = RIVALS[this.rival]; if (this.phase === 'ready') { if (this.score[0] + this.score[1] === 0) p.bubble(r.hello, CX + this.cpu.x + 40, CY - 70, 130, 20, [CX + this.cpu.x + 4, CY - 32]); say(t < 1.25 ? 'READY...' : 'BUMP!', t < 1.25 ? 0.7 : 0.8 + (t - 1.25) * 0.5, '#ffd24a', 246) } if (this.phase === 'point') say(this.won ? 'WHOOPS' : 'OFF!', Math.min(1, t * 5), this.won ? '#8fb8f0' : '#ffd24a')
    if (this.phase === 'end') { say(this.won ? r.name + ' WINS' : 'HAM WINS', 0.9 + Math.sin(t * 6) * 0.05, this.won ? this.cpu.col : '#ffd24a', 112); p.bubble(this.won ? r.won : r.lost, CX, 184, 240, 23, null); if (t > 1 && Math.sin(t * 5) > -0.3) p.rect(CX - 130, 246, 260, 32, INK, 8, 0).text(this.won ? 'BUMP to try again' : this.rival + 1 < RIVALS.length ? 'BUMP for the next one' : 'THAT IS EVERYBODY', CX, 264, 21, '#fff1d6') }
    x.restore(); this.sheet.done()
  }
}
export { clamp }
