/** Somebody else's hands. They want what you want, and they've each got their own idea of how to get it. */
import { clamp, damp, rnd } from '../core/math'
import type { Alien } from './drivers'
import type { Item, Items } from './items'
import type { Race } from './race'
import { level, type Hands } from './racer'

export class Pilot {
  lane = 0; private laneT = 0; private aim = 0; private itemT = 0; private slip = 0; private wait = 0; hands: Hands = { steer: 0, gas: 1, brake: false, hop: false }; private wob = rnd(9); private t = 0; private hopT = 0; private look = 0; private busy = 0
  constructor(private r: Alien, private R: Race) { this.lane = rnd(-1, 1) }
  /** where the road's going, a moment from now */ private bend(d0: number, d1: number) { const T = this.R.T; let k = 0; for (let i = 0; i < 6; i++) k += T.curve(this.r.s + d0 + ((d1 - d0) * i) / 5); return k / 6 }
  drive(dt: number, held: Item | null, items: Items): { use: boolean } {
    const r = this.r, R = this.R, T = R.T, d = r.d, u = Math.max(r.u, 1), w = T.half(r.s) - 1.0; this.t += dt; this.laneT -= dt; if (this.laneT <= 0) { this.laneT = rnd(2, 5); this.lane = rnd(-0.75, 0.75) }
    // where to be: the inside of whatever's coming, or wherever they fancy
    if ((this.look -= dt) <= 0) {
      this.look = 0.12; const k = this.bend(4, 16 + u * 0.4); let x = clamp(k * 34, -1, 1) * (w - 0.4) * d.tidy; x += this.lane * w * (1 - Math.min(1, Math.abs(k) * 18)) * 0.8; x += Math.sin(this.t * 0.7 + this.wob) * (1 - d.tidy) * 1.4; let pull = 0
      if (!held && r.burp <= 0) { let b = 1e9; for (const q of items.open(r.s, 24)) { const c = Math.abs(q.x - r.x) + q.s * 0.1; if (c < b && Math.abs(q.x - r.x) < q.s * 0.5) { b = c; x = q.x; pull = 1 } } }
      if (!pull) for (const [s, px] of R.S.pads) { const g = T.gap(r.s, s); if (g > 2 && g < 20 && Math.abs(px - r.x) < g * 0.3) { x = px; break } }
      for (const g of T.gaps) { const q = T.gap(r.s, g[0]); if (q > 0 && q < 26) x = clamp(x, -w * 0.6, w * 0.6) }
      const dodge = (g: number, ox: number, rad: number) => { if (g < 0.5 || g > 7 + u * 0.75) return; const need = rad + 0.85; if (Math.abs(x - ox) < need) { const side = Math.abs(ox) > w - need ? -Math.sign(ox) : Math.sign(r.x - ox || this.lane || 1); x = ox + side * need } }; if (r.burp <= 0) { for (const h of R.S.hazards) dodge(T.gap(r.s, h.s), h.x, h.r); for (const b of items.ahead(r.s, 16)) if (Math.random() < 0.5 + d.tidy * 0.5) dodge(b.s, b.x, b.r) }
      for (const o of R.field) if (o !== r && !o.gone) { const g = T.gap(r.s, o.s); if (g > 0.4 && g < 4.5 && o.u < r.u + 0.6 && Math.abs(o.x - x) < 1.25 && o.biscuits < 11) x = o.x + Math.sign(r.x - o.x || 1) * 1.35 }
      this.aim = clamp(x, -w, w)
    }
    const S = r.feel, k = T.curve(r.s + u * 0.12), wt = clamp((r.x - this.aim) * (r.slide ? 0.10 : 0.14), -0.42, 0.42), ff = (k * u * (1 - r.help)) / (S.turn * (r.slide ? 1 : r.tame)), want = ff + (r.yaw - wt) * (r.slide ? 1.5 : 2.4) / 1
    const H = this.hands; H.gas = 1; H.brake = false; this.hopT = Math.max(0, this.hopT - dt)
    // a long enough corner is worth going round sideways
    if (r.slide) { const into = ((want * r.slide) - 0.82) / 0.62; H.steer = clamp(into, -1, 1) * r.slide; const left = Math.abs(this.bend(3, 12)); H.hop = !(level(r.charge) >= 1 && (left < 0.022 || level(r.charge) >= 2 + (this.wob > 5 ? 1 : 0))) && left > 0.008 && Math.sign(this.bend(1, 8)) === r.slide && r.charge < 4; this.slip = 0.9 }
    else { H.steer = clamp(want, -1, 1); this.slip -= dt; const b = this.bend(2, 14); if (this.slip <= 0 && Math.abs(b) > 0.034 && r.grounded && r.u > 8 && d.tidy > 0.6 && Math.abs(r.x) < w + 0.3) { H.hop = true; H.steer = Math.sign(b); if (this.hopT <= 0) this.hopT = 0.6; if (this.hopT < 0.15) this.slip = 1.5 } else H.hop = r.air > 0.28 && r.h > 0.8 && Math.sin(this.t * 40) > 0 }
    // and what to do with what's in the box
    let use = false; if (held && !r.busy && R.go) { if (this.wait <= 0) this.wait = rnd(1.2, 4.5) * (1.4 - d.mean * 0.7); this.itemT += dt; if (this.itemT > this.wait) { let ok = true; if (held === 'ball') ok = R.field.some(o => { const g = T.gap(r.s, o.s); return o !== r && g > 3 && g < 24 && (o !== R.me || Math.random() < d.mean * 0.5) }); else if (held === 'jelly') ok = R.field.some(o => { const g = T.gap(o.s, r.s); return o !== r && g > 2 && g < 14 }); else if (held === 'fizz' || held === 'fizz3') ok = Math.abs(this.bend(2, 20)) < 0.02; if (ok || this.itemT > this.wait + 9) { use = true; this.itemT = 0; this.wait = rnd(0.7, 1.6) } } } else this.itemT = 0
    void damp; void this.busy; return { use }
  }
}
