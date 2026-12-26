/**
 * The escape slide.
 * Every ship on the lane had to have one. Number six's comes off the living-room roof, goes round the big window and stops just short of the path. In ninety
 * years there has been one emergency, and it was that nobody had used the slide. Ham has about one a day.
 */
import * as THREE from 'three'
import type { Script } from '../acting/director'
import { bag, flat } from '../core/bits'
import { clamp, damp, dampAngle, rnd } from '../core/math'
import type { Npc } from '../characters/npc'
import type { Game } from '../game'
import type { Spot } from '../places/place'
import type { Perigee } from '../places/perigee'
import type { Resident } from '../life/resident'
import { HIGH, LOW } from './household'
import type { HouseMind } from './ship'

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z)

export class Escape {
  /** the bottom of it, all the way down */ line: THREE.Vector3[]; private top: THREE.Vector3; private foot: THREE.Vector3; private busy = false; private asked = false; private way!: Spot
  constructor(private L: Perigee, private G: Game, private mind: HouseMind) {
    const T = L.town; this.line = (T.data.chute as number[][]).map(q => V(q[0], q[1], q[2])); this.top = this.line[0]; this.foot = T.at('slidefoot'); G.player.onSkid = n => { const p = G.player.pos; if (n < 2) { G.sound.act(n ? 'squeal' : 'scrabble', p); return } G.sound.act('thud', p); G.fx.dust(p.clone().add(V(0, 0.1, 0)), 6, 0.1) }
  }
  private get D() { return this.G.diary }
  /** where he's off to: along it, and then a bit further, because of the speed */
  private get out() { const L = this.line, n = L.length - 1, d = L[n].clone().sub(L[n - 2]).setY(0).normalize(), p = L[n].clone().addScaledVector(d, 1.35); p.y = this.L.town.col.ground(p.x, p.z); return p }
  /** up on the balcony */ private get aloft() { return this.L.town.aloft(this.G.player.pos) }

  private shouts = bag<() => string | null>([
    () => `Emergency number ${this.D.times('slid')}. Nobody hurt. Again.`, () => 'ABANDON SHIP! \u2026Only Ham.', () => `That\u2019s ${this.D.times('slid')} emergencies. We\u2019re the most dangerous house on the lane.`, () => 'Evacuated in two seconds. That\u2019s a record. So was the last one.',
    () => 'I\u2019ve told the others you got out.', () => 'Shall I ring your mother? \u2026She\u2019s right here. She\u2019s waving.', () => null, () => null,
  ])
  private kin = bag<[('mum' | 'dad' | 'nib'), string]>([['mum', 'HAM! WE\u2019VE GOT A DOOR!'], ['dad', 'I OILED THAT! DID IT FEEL OILED?'], ['nib', 'MY TURN! IT\u2019S MY TURN!'], ['dad', 'WAS THAT THE SLIDE? \u2026GOOD LAD.'], ['mum', 'THAT\u2019S FOR EMERGENCIES, LOVE!'], ['nib', 'I WAS ABOUT TO DO THAT!']])
  /** they've all seen a boy come out of a house before */
  private marks = bag(['Seven. Too much elbow.', 'Morning, Ham.', 'Emergency?', 'Eight. \u2026Eight and a half.', 'Lovely landing.', 'Late again, Ham?'])

  story() {
    const { G } = this
    this.way = { id: 'slide', kind: 'jump', verb: 'Abandon ship', r: 1.35, at: () => this.top.clone().add(V(0, 0.75, 0)), on: () => !this.busy && this.aloft, act: () => this.down() }; G.spot(this.way)
    G.spot({ id: 'slideup', kind: 'use', verb: 'Climb up it', r: 1.15, at: () => this.foot.clone().add(V(-0.15, 0.95, 0)), on: () => !this.busy && G.player.pos.y < 1.4 && G.player.grounded, shy: () => true, act: () => this.up() })
    const H = this.L.kin, nib = H.nib, self = this; H.jobs.push({ id: 'drill', size: 2, rest: 400, who: () => [nib], when: () => 0, play: function* (): Script { let over = false; void nib.instead(self.drill(), false).then(() => { over = true }); nib.what = 'scene'; try { yield () => over } finally { if (!over) nib.day.cancel(); if (!self.lent && !nib.day.busy) nib.begin() } } })
  }
  /** is it an emergency? */
  private async down() {
    const { G } = this, P = G.player, L = this.line, d = L[2].clone().sub(L[0]), yaw = Math.atan2(d.x, d.z); if (this.busy) return; this.busy = true
    try {
      const s0 = L[0].clone().addScaledVector(d.clone().setY(0).normalize(), -0.30); await G.mark(s0, yaw, 0.3)
      if (!this.asked && !this.D.times('slid')) { this.asked = true; const at = this.L.town.at('auto_hatch').add(V(0, 2.1, 0)), k = await this.mind.ask('That is the emergency slide, Ham. \u2026Is it an emergency?', ['Yes.', 'No.', 'It could be.'], at); await this.mind.ask(['Oh, GOOD. \u2026I mean: stay calm.', 'I\u2019ve only got the one form, Ham. I\u2019ll put \u201Cyes\u201D.', 'That\u2019s the spirit. That\u2019s what it\u2019s for.'][k], undefined, at); G.ui.endTalk() }
      const n = this.D.did('slid'), line = L.map(p => p.clone().add(V(0, 0.27, 0))); line.unshift(s0.clone().setY(L[0].y + 0.27)); G.sound.act('swanee', s0); P.perf.feel('excited', 1.3, 3); const out = this.out; G.rig.watch(P.pos, this.L.town.at('slidefoot').add(V(2.35, 1.35, 2.25)), 0.75, /* the camera may still be in his bedroom, and it can't come the way he's going */ this.L.town.indoor(G.rig.cam.position) ? 0 : 1.0, 2.1)
      await new Promise<void>(ok => P.slide(line, out, () => ok(), true)); G.fx.dust(P.pos.clone(), 7, 0.12); G.sound.act('hooray', out); P.perf.feel('delighted', 1.3, 2.6); P.perf.do(n % 3 === 1 ? 'tada' : 'pump'); P.vel.copy(L[L.length - 1].clone().sub(L[L.length - 3]).setY(0).normalize().multiplyScalar(1.8)); void this.after(n); await G.wait(0.55)
    } finally { this.busy = false; G.rig.letGo(0.9) }
  }
  /** what everybody has to say about it */
  private async after(n: number) {
    const { G } = this, H = this.L.home; await G.wait(0.7); if (n === 1) { this.mind.call('EVERYBODY OUT! \u2026It\u2019s just Ham.'); await G.wait(3.4); H.voice('mum', 'HAM! WE\u2019VE GOT A DOOR!'); return }
    const who = this.witness(); if (who && Math.random() < 0.6) { const s = this.marks(); who.perf?.look(() => G.player.a.bonePos('head'), 3); G.bark(who, s, 1.6 + s.length * 0.05); if (Math.random() < 0.5) return; await G.wait(2) }
    const s = this.shouts()(); if (s) this.mind.call(s); if (Math.random() < 0.45) { await G.wait(s ? 2.6 : 0.4); H.voice(...this.kin()) }
  }
  /** whoever happens to be standing nearest */
  private witness() { const p = this.G.player.pos; return this.L.npcs.filter((n: Npc) => n.a.root.visible && !n.away && !n.talking && n.perf?.free && n.card.name && Math.abs(n.pos.y - p.y) < 1.2 && flat(n.pos, p) < 11 && !this.L.town.indoor(n.pos)).sort((a, b) => flat(a.pos, p) - flat(b.pos, p))[0] }

  /** it isn't a stair, but nobody's ever told his feet */
  private async up() {
    const { G, D } = this, P = G.player, L = [...this.line].reverse(), d = L[2].clone().sub(L[0]).setY(0).normalize(), yaw = Math.atan2(d.x, d.z), foot = L[0].clone().addScaledVector(d, -0.45); foot.y = this.L.town.col.ground(foot.x, foot.z); if (this.busy) return; this.busy = true
    try {
      await G.mark(foot, yaw, 0.35); const n = D.did('slide up'), reach = n === 1 ? 0.58 : n === 2 ? 0.86 : 1, e = this.top.clone().addScaledVector(this.line[2].clone().sub(this.top).setY(0).normalize(), -0.85); e.y = P.col.floor(e.clone().setY(this.top.y + 0.6), 1)
      const behind = (this.behind = { p: P.pos, w: 0, yaw: yaw + Math.PI, pitch: 0.10, dist: 1 }); G.rig.focus = behind; const made = await P.scramble(L, reach, e); void G.wait(1.6).then(() => { this.behind = null; if (G.rig.focus === behind) G.rig.focus = null }); if (made) { G.sound.act('hooray', P.pos); P.perf.feel('proud', 1.4, 3); P.perf.do('pump'); await G.wait(0.8); this.mind.call(n === 3 ? 'You\u2019ve come IN the OUT. \u2026I haven\u2019t got a form for that.' : this.back()) } else { P.perf.feel('embarrassed', 1.2, 2.6); await G.wait(0.4); this.mind.call(n === 1 ? 'The slide goes DOWN, Ham.' : 'Nearly. \u2026I mean: don\u2019t.') }
    } finally { this.busy = false }
  }
  private back = bag(['In by the out. Again.', 'We do have stairs. I\u2019m very proud of the stairs.', 'Welcome aboard. Technically.'])

  // ---------------------------------------------------------------- Nib, who was told it was for emergencies
  /** and so there's been one. There've been several */
  private *drill(): Script {
    const { G, L } = this, H = L.kin, nib = H.nib, N = nib.perf!, T = L.town, line = this.line, d = line[2].clone().sub(line[0]).setY(0).normalize(), edge = line[0].clone().addScaledVector(d, -0.32).setY(HIGH), out = this.out, near = (r: number) => flat(G.player.pos, nib.pos) < r, all = [0]; for (let i = 1; i < line.length; i++) all.push(all[i - 1] + line[i].distanceTo(line[i - 1]))
    const shout = (who: 'nib' | 'mum' | 'dad', s: string) => { if (near(20) && G.mode === 'play') L.home.voice(who, s) }, say = (s: string) => { if (near(9)) G.bark(nib, s, 1.4 + s.length * 0.05) }; N.feel('excited', 1.2, 30); nib.keys.add('front6')
    try {
      for (let n = 0; n < 3; n++) {
        yield nib.go(edge, { near: 0.16, pace: 2.5 }); yield nib.turn(Math.atan2(d.x, d.z)); shout('nib', ['EMERGENCY!', 'ANOTHER ONE!', 'IT\u2019S GOT WORSE!'][n]); N.do(n ? 'bounce' : 'salute'); yield 0.75
        // down
        this.lent = nib; nib.riding = true; nib.solid.off = true; const a = nib.a, from = nib.pos.clone(); a.seat = { h: 0.13, z: 0, knee: 0.08, spread: 0.07, feet: 0.04, swing: 0.6 }; N.feel('delighted', 1.5, 6); G.sound.act('swanee', nib.pos.clone()); let s = 0, v = 0.4, i = 0, k = 0; const p = V()
        yield dt => { k = Math.min(1, k + dt * 4); a.sit = k; v = damp(v, 5.2, 0.3 + 1.6 * Math.min(1, s / 2.4), dt); s += v * dt; while (i < line.length - 2 && all[i + 1] < s) i++; const f = line[i + 1]; p.lerpVectors(line[i], f, clamp((s - all[i]) / (all[i + 1] - all[i]), 0, 1)); p.y -= 0.05; nib.pos.lerpVectors(from, p, Math.min(1, k * 1.2)); nib.yaw = dampAngle(nib.yaw, Math.atan2(f.x - line[i].x, f.z - line[i].z), 12, dt); for (const [q, o] of [['L', 1], ['R', -1]] as const) a.reach[q] = { p: V(o * 0.17, 0.27 + Math.sin(nib.now * 13 + o) * 0.03, 0.08), w: k, pole: V(o, -0.6, -0.4) }; return s >= all[all.length - 1] }
        const end = nib.pos.clone(), to = out.clone().addScaledVector(V(-d.z, 0, d.x), rnd(-0.2, 0.2)); let t = 0; yield dt => { t += dt / 0.5; const q = Math.min(1, t); nib.pos.lerpVectors(end, to, q); nib.pos.y += Math.sin(q * Math.PI) * 0.42; a.sit = Math.max(0, 1 - q * 3); return q >= 1 }
        nib.riding = false; nib.solid.off = false; a.sit = 0; a.reach = {}; a.land(4); G.sound.act('land', to); G.fx.dust(to, 4, 0.08); N.do('pump'); say(['I\u2019m SAVED!', 'Saved AGAIN!', '\u2026I left the emergency UPSTAIRS.'][n]); yield n === 2 ? 1.5 : 0.7
        // and round to the front, because there's another one
        for (const [x, z] of this.round) yield nib.direct(V(x, 0, z), 2.7, 0.3); this.lent = null; if (near(16)) { this.mind.call(['Hello, Nib.', 'Hello, Nib. \u2026Another one.', 'That\u2019s THREE Nibs. In. None out.'][n]) } yield 0.2
      }
      this.D.did('saw drill'); yield 1.6; this.mind.call('I\u2019ll have to tell your mother.'); yield 3.2; shout('mum', 'WHAT DO YOU MEAN, THREE?')
    } finally { nib.riding = false; nib.solid.off = false; nib.a.sit = 0; nib.a.reach = {}; nib.keys.delete('front6'); N.settle(); if (this.lent) this.stray() }
  }
  /** out by the slide, back in by the door */ private round: [number, number][] = [[-44.75, -1.3], [-45.25, -4.6], [-46.3, -8.3], [-48.1, -8.75], [-51.2, -8.7]]; /** somebody's outside who oughtn't to be */ private lent: Resident | null = null; private want = rnd(50, 100)
  /** whatever happened, he goes home */
  private stray() { const n = this.lent!, G = this.G, p = this.out; if (n.pos.y > 0.7) n.pos.copy(p); if (n.pos.distanceTo(G.player.pos) > 26) { n.put(-52.4, LOW, -8.7, -Math.PI / 2); this.lent = null; return } n.keys.add('front6'); const R = this.round, self = this; let i = 0; while (i < R.length - 1 && Math.hypot(n.pos.x - R[i][0], n.pos.z - R[i][1]) > Math.hypot(n.pos.x - R[i + 1][0], n.pos.z - R[i + 1][1])) i++; this.L.kin.later(0.05, () => void n.instead(function* () { try { for (; i < R.length; i++) yield n.direct(V(R[i][0], 0, R[i][1]), 1.9, 0.3) } finally { n.keys.delete('front6'); self.lent = null } }())) }

  /** the view stays behind him the whole way up */ private behind: { p: THREE.Vector3; w: number; yaw: number; pitch: number; dist: number } | null = null
  /** or just walk off the end of the balcony, where the rail isn't */
  update(dt: number) {
    if (this.behind) this.behind.yaw = this.G.player.yaw + Math.PI; const G = this.G, P = G.player, H = this.L.kin, nib = H.nib, far = flat(P.pos, this.foot)
    if (G.mode === 'play' && !this.L.home.in && far < 15 && P.pos.y < 1.5 && nib.free && !nib.climbing && !nib.seat && !H.inc.now && !this.L.street.inc.now && !this.lent && !H.dir.busy && (this.want -= dt) < 0) { this.want = rnd(260, 420); void H.inc.start('drill') }
    if (this.busy || G.mode !== 'play' || P.sliding || P.pos.y < 2.9) return; const d = this.line[2].clone().sub(this.top).setY(0).normalize(), x = P.pos.x - this.top.x, z = P.pos.z - this.top.z, on = x * d.x + z * d.z, off = Math.abs(x * d.z - z * d.x); if (on > -0.05 && on < 0.9 && off < 0.5 && this.aloft) void G.doing(this.way)
  }
}
