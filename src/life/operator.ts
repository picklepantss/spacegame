import { clamp, damp, wrap } from '../core/math'
import { Actor } from '../characters/actor'
import { Card, Ctx, Npc } from '../characters/npc'

const card = (o: Partial<Card>): Card => ({ id: 'operator', name: 'Operator', colour: '#e8a33c', voice: 330, wave: 'square', face: [0.30, 0.34], ...o })
/** one at each end of the tube: a horn, one eye, and opinions about your posture */
export class Operator extends Npc<Actor> {
  /** secs left of humming */ hum = 0; private nod = 0
  constructor(/** the one on the Parade does the up; the one at the towers does the down */ readonly up: boolean) {
    super(card(up ? { voice: 262, wave: 'triangle', colour: '#ef8a5a' } : {}), new Actor(), 0.3, 1.4); this.solid.off = true; this.headH = 0.5; this.barkRange = 5
    this.barks = up ? ['Arms in. Hopes up.', 'I\u2019ve had a listen. Tube\u2019s clean.', 'Next! \u2026I like to say it.'] : ['Mind the tube.', 'Next! There is no next.', 'Arms in. Hopes up.']
  }
  live(c: Ctx) {
    const B = this.a.bones, t = c.t, y = clamp(wrap(Math.atan2(c.player.x - this.pos.x, c.player.z - this.pos.z) - this.yaw), -1.2, 1.2), k = this.near < 6 || this.talking ? 1 : 0; this.hum = Math.max(0, this.hum - c.dt); this.nod = damp(this.nod, this.hum > 0 ? 1 : 0, 6, c.dt)
    B.head.rotation.y = damp(B.head.rotation.y, this.hum > 0 ? Math.sin(t * 2.1) * 0.25 : k ? y * (this.talking ? 0.3 : 1) : Math.sin(t * 0.5) * 0.7, 5, c.dt); B.head.rotation.x = Math.sin(t * 1.3) * 0.05 - this.nod * 0.16; B.head.rotation.z = this.nod * Math.sin(t * 4.2) * 0.14
    if (B.horn) { const s = 1 + (this.a.talking > 0 ? Math.sin(t * 26) * 0.09 : 0) + this.nod * (0.10 + Math.sin(t * 9) * 0.03); B.horn.scale.set(s, 1, s) }
  }
  protected gazeAt() {}
}
