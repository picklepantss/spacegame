/** Who else is in it, what they turned up in, and what they shout. */
import * as THREE from 'three'
import { Biped, Crawler } from '../characters/actor'
import { Slug } from '../characters/cast'
import { Performer } from '../acting/performer'
import type { Emotion } from '../acting/expressions'
import { bag } from '../core/bits'
import { copy, Rider, Seat } from './crew'
import { Kart, Road, Shape, Stats } from './kart'
import { Pilot } from './pilot'

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z)
export type Moment = 'pass' | 'passed' | 'bump' | 'win' | 'lose' | 'wait'
interface Sits { id: string; seat: Seat; slug?: boolean }
interface Spec { id: string; name: string; colour: string; model: string; wheel: string; shape: Shape; sits: Sits[]; stats: Partial<Stats>; /** 0..1ish: how tidy they are */ tidy: number; hz: number; wave?: OscillatorType; says: Record<Moment, string[]> }
const four = (x: number, f: number, b: number, r: number) => [{ x, z: f, r }, { x: -x, z: f, r }, { x, z: b, r }, { x: -x, z: b, r }]
export const RIVALS: Record<string, Spec> = {
  early: { id: 'early', name: 'Early', colour: '#4fb9a6', model: 'earlykart', wheel: 'wheelearly', shape: { front: 0.44, back: 0.42, r: 0.48, wheels: four(0.44, 0.56, -0.50, 0.215) }, sits: [{ id: 'early', seat: { at: V(0, 0, -0.14), h: 0.50, feet: 0.24, knee: 0.10, grip: { y: 0.66, z: 0.28, w: 0.10 } } }], stats: { weight: 0.9 }, tidy: 0.75, hz: 315, wave: 'square',
    says: { pass: ['I\u2019m WINNING! Is this WINNING?', 'Hi Ham! Bye Ham!', 'I haven\u2019t got BRAKES!'], passed: ['HAM! That was SO COOL!', 'Go ON! No, wait! STOP!', 'I LET you do that!'], bump: ['OW! Again!', 'My FIN!'], win: ['I WON? I WON! Do I give it BACK?'], lose: ['That was the best day of my LIFE.'], wait: ['My legs are already going.', 'I drew these lines MYSELF.'] } },
  duo: { id: 'duo', name: 'Plunk & Iris', colour: '#a477c9', model: 'bathtub', wheel: 'wheeltub', shape: { front: 0.46, back: 0.46, r: 0.52, wheels: four(0.46, 0.52, -0.52, 0.20) }, sits: [{ id: 'iris', seat: { at: V(0, 0.02, 0.22), h: 0.50, feet: 0.30, knee: 0.10, grip: { y: 0.78, z: 0.34, w: 0.13 } } }, { id: 'plunk', seat: { at: V(0, 0.02, -0.40), h: 0.52, feet: 0.30, knee: 0.06, spread: 0.12, grip: null } }], stats: { weight: 1.7 }, tidy: 0.62, hz: 270,
    says: { pass: ['Plunk, stop WAVING. Steer.', 'Mind the bubbles.', 'We\u2019re in a BATH and we\u2019re beating you.'], passed: ['He was going slower. Now he isn\u2019t.', 'Plunk. LEAN.', 'It\u2019s the water. It\u2019s HEAVY.'], bump: ['That\u2019s going to be everywhere.', 'My FRIES!'], win: ['We won a race. In a bath.', 'Nobody tell him. He\u2019ll want a hat.'], lose: ['At least we\u2019re clean.'], wait: ['Whose turn is it to steer?', 'It has a plughole. We\u2019ve checked. Twice.'] } },
  nib: { id: 'nib', name: 'Nib', colour: '#8f7fce', model: 'nibkart', wheel: 'wheelnib', shape: { front: 0.42, back: 0.42, r: 0.56, wheels: four(0.30, 0.42, -0.40, 0.16) }, sits: [{ id: 'nib', seat: { at: V(0, 0, -0.18), h: 0.54, feet: 0.24, knee: 0.08, grip: { y: 0.70, z: 0.26, w: 0.10 } } }], stats: { weight: 1.5, turn: 2.7 }, tidy: 0.86, hz: 410,
    says: { pass: ['BONK.', 'Read the back of my kart. It says BYE.', 'I\u2019m telling Mum you\u2019re slow.'], passed: ['CHEAT. I\u2019m telling Mum.', 'That\u2019s MY steering wheel!', 'You\u2019re not even dressed!'], bump: ['BONK!', 'That\u2019s a BONK. Ten points.', 'It\u2019s DESIGNED for this!'], win: ['Read it and weep. I can\u2019t read it. Read it TO me.'], lose: ['I wasn\u2019t racing. I was bumping.'], wait: ['Last one round does the washing-up.', 'I\u2019ve bumped bigger than you.'] } },
  vander: { id: 'vander', name: 'Mrs. Vandersloop', colour: '#6a5bb0', model: 'vanderkart', wheel: 'wheelvander', shape: { front: 0.62, back: 0.60, r: 0.50, wheels: four(0.49, 0.74, -0.69, 0.25) }, sits: [{ id: 'vander', slug: true, seat: { at: V(0, 0.10, 0.02), h: 0.5, feet: 0, grip: { y: 0.92, z: 0.30, w: 0.13 }, stand: true } }], stats: { weight: 2.0, go: 8.5 }, tidy: 1, hz: 330, wave: 'triangle',
    says: { pass: ['One doesn\u2019t overtake, dear. One arrives.', 'Elbows IN, Hammond.', 'Do keep up. Or don\u2019t.'], passed: ['\u2026Well. I felt a draught.', 'Gerald. Sit up. We are being FOLLOWED.', 'Oh, that is QUITE enough.'], bump: ['This is ENAMEL, Hammond.', 'I beg your PARDON.'], win: ['Ten. One does lose count.'], lose: ['Nine years. I was running out of shelf.'], wait: ['Nine years, Hammond. I\u2019ve had to buy a second shelf.', 'Do wave as I go. It\u2019s only polite.'] } },
}
/** one of them, in theirs, with a mind of their own */
export class Rival extends Kart {
  /** and somebody who's just come for the wind in their face */ pet: Crawler | null = null
  riders: Rider[] = []; perfs: Performer[] = []; name: string; pilot: Pilot; private words = {} as Record<Moment, () => string>;
  constructor(public spec: Spec, K: Map<string, THREE.Object3D>, road: Road) {
    super({ top: 9, go: 7, turn: 2.45, grip: 9, slide: true, weight: 1, ...spec.stats }, { ...spec.shape }, road); this.name = spec.name; this.pilot = new Pilot(this, spec.tidy); this.body.add(copy(K, spec.model)); this.wheels = spec.shape.wheels.map(w => { const o = copy(K, spec.wheel); o.position.set(w.x, w.r, w.z); this.g.add(o); return o }); for (const k in spec.says) this.words[k as Moment] = bag(spec.says[k as Moment])
  }
  async load() { for (const s of this.spec.sits) { const a = s.slug ? new Slug() : new Biped(); await a.load(s.id); const r = new Rider(a, s.seat); this.riders.push(r); const p = new Performer(a, s.id); p.fidget = false; this.perfs.push(p) } if (this.spec.id === 'vander') { const c = (this.pet = new Crawler()); await c.load('gerald'); c.root.scale.setScalar(0.8); c.root.position.set(0, 0.42, -0.62); c.root.rotation.x = -0.95; this.body.add(c.root) } return this }
  line(m: Moment) { return this.words[m]() }
  feel(e: Emotion, k = 1, secs = 2) { for (const p of this.perfs) p.feel(e, k, secs) }
  head() { return this.riders[0].a.bonePos('head').add(V(0, 0.45, 0)) }
  show(on: boolean) { this.g.visible = on; for (const r of this.riders) r.a.root.visible = on }
  /** and what it looks like from the outside */
  act(dt: number) { for (let i = 0; i < this.riders.length; i++) { const r = this.riders[i], a = r.a, yaw = r.pose(this, dt); if (!r.seat.grip) { /* the big one waves */ const t = a.time; a.reach.R = { p: V(-0.42, 0.55 + Math.sin(t * 7) * 0.08, 0.10), w: 1, pole: V(-1, -0.6, 0) }; a.reach.L = { p: V(0.42, 0.02, 0.30), w: 1, pole: V(1, -0.7, 0) } } a.headYaw = yaw; this.perfs[i].update(dt, false); a.update(dt); r.sit(this) } if (this.pet) { this.pet.speed = this.speed > 1 ? 0.35 : 0; this.pet.headPitch = 0.75 + Math.sin(this.pet.time * 9) * 0.05; this.pet.headYaw = -this.steer * 0.5; this.pet.update(dt) } }
}
