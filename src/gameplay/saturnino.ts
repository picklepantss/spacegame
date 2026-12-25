/** Dinner. Who's at Saturnino's, who's with whom, who's run off their feet, and what happens if you pull the chain. */
import * as THREE from 'three'
import { dampAngle, smooth, wrap } from '../core/math'
import type { Game } from '../game'
import type { Perigee } from '../places/perigee'
import { Upstairs } from '../world/upstairs'
import type { Ctx } from '../characters/npc'
import { Dinner } from './dinner'
import { Evening, type Hour } from './evening'
import { Goings } from './goings'
import { doorway, past } from './shots'

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z)

export class Saturnino {
  up: Upstairs; eve: Evening; dinner: Dinner; goings: Goings; hour: Hour = 'full'; private coming = false
  constructor(private G: Game, private L: Perigee) { this.up = new Upstairs(L.town); this.eve = new Evening(G, L, this.up); this.dinner = new Dinner(G, this); this.goings = new Goings(G, this) }
  get T() { return this.L.town } get you() { return this.G.player } /** is he up there? */ get in() { return this.up.in }
  async load() { await this.up.load(); this.up.onTurn = d => { const P = this.you; if (this.up.in && this.up.moves(P.pos)) { P.turn(this.up.c, d); this.G.rig.turn(this.up.c, d) } }; await this.eve.load(); this.eve.set('full') }

  /** what a room with this many people in it sounds like, from wherever he is */
  room() {
    const E = this.eve, U = this.up, late = this.hour === 'late'; if (!E.ready) return undefined; if (!U.in) { const p = this.you.pos, d = Math.hypot(p.x - U.c.x, p.z - U.c.z, (p.y - U.y) * 0.8); return d > 45 ? undefined : { v: 0.5 / (1 + (d / 9) ** 2), lp: 460 } }
    return { v: (late ? 0.10 : 0.55) * (E.hushed > 0 ? 0.04 : E.dining ? 0.6 : 1), lp: late ? 1100 : 2100, band: late ? 'late' as const : 'full' as const, duck: E.hushed > 0 ? 0.04 : E.dining ? 0.75 : 1 }
  }

  // ---------------------------------------------------------------- the lift
  story() {
    const G = this.G, D = this.T.at('satdoor')
    G.spot({ id: 'satlift', kind: 'use', verb: 'Saturnino\u2019s. Up', r: 1.7, at: () => V(D.x, D.y + 1.5, D.z), on: () => !this.up.in, act: async () => {
      if (!this.eve.ready) { await G.ui.say({ id: 'lift', name: 'The lift', colour: '#d6493c', voice: 190 }, 'It\u2019s thinking about it. Give it a moment.', { choices: ['Give it a moment'] }); return }
      const k = await G.ui.say({ id: 'lift', name: 'The lift', colour: '#d6493c', voice: 190 }, 'Going up. When would you like to get there?', { choices: ['At seven, with everybody', 'Late, when it\u2019s quiet', 'Not hungry'] }); G.ui.endTalk(); if (k < 2) await this.ride(true, k ? 'late' : 'full') } })
    G.spot({ id: 'sattop', kind: 'use', verb: 'Down to the street', r: 1.5, at: () => this.up.at('sattop').add(V(0, 1.5, 0.35)), on: () => this.up.in, act: () => this.ride(false) })
    this.dinner.story(); this.goings.story()
  }
  /** somebody else decides where he walks */
  private async walk(to: THREE.Vector3[], v = 1.9) {
    const G = this.G, P = this.you; for (const q of to) { const a = P.pos.clone(), d = Math.hypot(q.x - a.x, q.z - a.z), y = Math.atan2(q.x - a.x, q.z - a.z); if (d < 0.05) continue; await G.during(d / v, (k, dt) => { P.pos.lerpVectors(a, q, k); P.yaw = dampAngle(P.yaw, y, 11, dt); P.stride = v }) } P.stride = 0
  }
  private async face(yaw: number, secs = 0.4) { const P = this.you, a = P.yaw, d = wrap(yaw - a); await this.G.during(secs, k => { P.yaw = a + d * smooth(0, 1, k) }) }
  /** up is a corkscrew. So is down */
  async ride(up: boolean, hour: Hour = this.hour) {
    if (this.coming) return; this.coming = true; const { G, up: U, T } = this, P = this.you, rig = G.rig, mid = T.at('satlift'), D = T.at('satdoor'), W = -Math.PI / 2, N = Math.PI, at = V(); P.held = true; G.settle()
    const carry = () => { P.pos.set(mid.x, U.floorOfLift, mid.z); at.copy(P.pos) }, go = (secs: number, a: number, b: number, e = (k: number) => k) => G.during(secs, k => { const w = U.cabin.rotation.y; U.lift(a + (b - a) * e(k)); P.yaw += U.cabin.rotation.y - w; carry() })
    try {
      if (up) {
        U.lift(0); rig.watch(P.pos, rig.portrait ? V(-0.2, 1.35, -0.6) : V(1.0, 1.35, 0.3), 1.3); await this.walk([V(D.x + 0.25, U.floorOfLift - 0.1, D.z), V(mid.x, U.floorOfLift, mid.z)]); await this.face(W); P.perf.feel('curious', 0.8, 2); G.sound.ding(at.copy(P.pos)); await G.wait(0.35)
        await go(2.7, 0, 0.20, k => k * k); rig.attach(at, 0.55, 4.6, 1.0, 0.8); P.perf.feel('amazement', 1, 4); await go(5.2, 0.20, 0.72); await G.ui.dark(true)
        U.in = true; this.set(hour); U.lift(1); U.cabin.rotation.y = -Math.PI * 2.5; carry(); P.yaw = N; rig.orbit = null; const c = U.at('sattop'); rig.frame(V(c.x + 1.1, U.y + 1.25, c.z - 3.1), V(mid.x, U.y + 1.05, mid.z), { fov: 46, secs: 0 }); for (let i = 0; i < 6; i++) G.step(0.033)
        const a = P.pos.clone(); P.pos.y -= 1.9; await Promise.all([G.ui.dark(false), G.during(0.9, k => { const y = a.y - 1.9 * (1 - smooth(0, 1, k)); P.pos.y = y; U.cabin.position.y = y - 0.115 })]); G.sound.ding(at); P.perf.feel('amazement', 1.2, 3); await G.wait(0.7)
        // and this is what he's looking at. The first few times it's worth stopping for
        const slow = G.diary.times('sat up') < 3, tall = rig.portrait, q = (x: number, y: number, z: number) => V(U.c.x + x, U.y + y, U.c.z + z), out = this.walk([V(c.x, U.y, c.z - 0.35), q(-2.0, 0, slow ? 2.1 : 2.8)], 1.6); await G.wait(slow ? 0.8 : 0.5); rig.frame(q(-1.75, 1.5, 4.7), q(-0.95, 1.35, 0), { fov: tall ? 72 : 52, secs: 0, wide: 0.3 }); await G.wait(0.04)
        rig.frame(tall ? q(-1.8, 2.3, 4.9) : q(-2.0, 2.45, 4.9), tall ? q(-1.0, 1.5, -2.6) : q(-0.55, 1.55, -2.6), { fov: tall ? 82 : 64, secs: slow ? 2.9 : 1.2, wide: 0.3 }); await out; if (slow) await G.wait(1.6); rig.release(1.3); G.ui.placeCard('Saturnino\u2019s', hour === 'late' ? 'Nearly closing' : 'Seven o\u2019clock'); G.diary.did('sat up')
      } else {
        const c = U.at('sattop'); U.lift(1); await this.walk([V(c.x, U.y, c.z), V(mid.x, U.floorOfLift, mid.z)]); await this.face(N); G.sound.ding(at.copy(P.pos)); await G.during(0.9, k => { const y = U.y - 0.105 - 1.6 * k * k; U.cabin.position.y = y; P.pos.y = y + 0.115 }); await G.ui.dark(true)
        U.in = false; U.lift(0.62); carry(); P.yaw = W + 0.6; rig.release(0); rig.attach(at, 0.55, 4.6, 1.0, 0.8); for (let i = 0; i < 4; i++) G.step(0.033); void G.ui.dark(false); const door = { p: V(D.x, D.y, D.z), out: V(D.x - 0.9, D.y, D.z) }, fed = this.dinner.had > 0
        await Promise.all([go(4.4, 0.62, 0, k => 1 - (1 - k) * (1 - k)), G.wait(3.3).then(() => { rig.orbit = null; doorway(G, door, 0) })]); G.sound.ding(at); await this.face(W, 0.25); P.perf.feel(fed ? 'happy' : 'relief', 1, 3); await this.walk([door.out], 1.5); if (fed) P.play('bellyrub'); await G.wait(fed ? 1.3 : 0.35)
        rig.shot = null; rig.snap(P.pos, past(G, P.pos, W)); G.ui.placeCard(...this.L.card)
      }
    } finally { P.held = false; P.stride = 0; rig.orbit = null; const y = P.yaw; P.place(P.pos.clone(), y); this.coming = false }
  }
  /** what time it is, up there */
  set(hour: Hour) { this.hour = hour; const U = this.up; U.spin(0.14 - U.a); this.eve.set(hour); this.dinner.reset(); this.dinner.label(); this.goings.reset() }

  update(dt: number, x: Ctx) { const G = this.G, far = G.input.touch || G.settings.quality === 'Low' ? 0 : Math.min(this.T.reach.value, 36); this.up.update(dt, G.rig.cam.position, far); this.L.robots.g.visible = !(this.up.in && G.input.touch); this.eve.update(dt, x); this.dinner.update(dt); this.goings.update(dt) }
}
