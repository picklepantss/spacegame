/** How big a picture to draw, and how much of it. Less when the machine can't keep up, but only for as long as that does any good:
 * a phone that's saving its battery shows thirty a second however little it's asked for, and it may as well be thirty sharp ones. */
export class Pace {
  scale: number; /** leave out what's a long way off */ lean = false
  private sum = 0; private n = 0; private t = 0; private bad = 0; private good = 0; private was: { s: number; l: boolean; ft: number }[] = []
  /** a quick go at the smallest there is, to see whether it's any use at all */ private peek: { s: number; l: boolean; ft: number } | null = null; private sure = false
  /** a step up that may have been a step too far */ private undo: (() => void) | null = null
  /** not before then: asking for more, and asking for less */ private up = 0; private down = 0; private backUp = 40; private backDown = 240; /** how it was going when we stopped asking for less */ private calm = 0
  constructor(private usual: number, readonly max: number, readonly min = 0.7) { this.scale = usual }
  /** whoever it is has said what they want */
  set(s: number) { this.scale = s; this.lean = this.sure = false; this.was = []; this.undo = this.peek = null; this.n = -8; this.sum = this.up = this.down = this.bad = this.good = 0 }
  private enough(ft: number) { this.calm = ft; this.was = []; this.bad = 0; this.sure = false; this.down = this.t + this.backDown; this.backDown = Math.min(1200, this.backDown * 2) }
  /** one picture's worth of time, in milliseconds. True if something's changed */
  tick(ms: number): boolean {
    if (ms > 200) return false; this.t += ms / 1000; if (++this.n <= 0) return false; this.sum += Math.min(ms, 120); if (this.n < (this.peek ? 16 : 45)) return false
    const ft = this.sum / this.n, s = this.scale, l = this.lean; this.n = this.sum = 0
    if (this.peek) { const p = this.peek; this.peek = null; this.scale = p.s; this.lean = p.l; if (ft > p.ft * 0.93) this.enough(p.ft); else { /* it is */ this.sure = this.lean = true; this.was.push(p); if (p.l) this.scale = Math.max(this.min, p.s * 0.86) } }
    else if (ft > 21) { this.good = 0
      if (this.undo) { this.undo(); this.undo = null; this.up = this.t + this.backUp; this.backUp = Math.min(320, this.backUp * 2) }
      else if ((this.t > this.down || ft > this.calm * 1.2) && (++this.bad > 1 || this.sure)) {
        if (!this.sure) { if (s > this.min || !l) { this.peek = { s, l, ft }; this.scale = this.min; this.lean = true; this.bad = 0 } else this.enough(ft) }
        else { this.was.push({ s, l, ft }); if (!l) this.lean = true; else if (s > this.min) this.scale = Math.max(this.min, s * 0.86); else { /* as small as it goes. Have the biggest that did as well as this */ const b = this.was.find(w => w.ft < ft * 1.07)!; this.scale = b.s; this.lean = b.l; this.enough(b.ft) } }
      }
    } else { this.bad = 0; this.was = []
      if (ft > 17.6) this.good = 0; else if (++this.good > 8) { this.good = 0; this.sure = false; if (this.undo) { this.undo = null; this.backUp = 40 }
        if (this.t > this.up) { if (s < this.usual || (!l && s < this.max)) { this.scale = Math.min(s < this.usual ? this.usual : this.max, s * 1.12); this.undo = () => { this.scale = s } } else if (l) { this.lean = false; this.undo = () => { this.lean = true } } } }
    }
    const more = this.scale !== s || this.lean !== l; if (more) this.n = -8; return more
  }
}
