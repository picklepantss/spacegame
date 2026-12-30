/** Who's in it, what they turned up in, and what they've got to say about it. */
import * as THREE from 'three'
import type { Emotion } from '../acting/expressions'
import { Performer } from '../acting/performer'
import { Biped, Crawler } from '../characters/actor'
import { Slug } from '../characters/cast'
import { bag } from '../core/bits'
import { dress, loadGLB, track } from '../core/assets'
import { copy, parts, Rider, type Seat } from '../kart/crew'
import { Racer, type Feel, type Shape } from './racer'
import { Track, V } from './track'

export type Moment = 'pass' | 'passed' | 'hit' | 'got' | 'gran' | 'win' | 'lose' | 'fall'
interface Sits { id: string; seat: Seat; slug?: boolean; wave?: boolean }
export interface Driver {
  id: string; name: string; colour: string; rides: string; line: string; model?: string; wheel: string; shape: Shape; sits: Sits[]; pet?: boolean
  /** out of five: how fast, how quickly, how nimble, how solid. For the card, and for the kart */ marks: [number, number, number, number]
  hz: number; wave?: OscillatorType; /** 0..1: how tidy a driver, and how likely to be mean about it */ tidy: number; mean: number; says: Record<Moment, string[]>
}
const four = (x: number, f: number, b: number, r: number, r2 = r) => [{ x, z: f, r }, { x: -x, z: f, r }, { x, z: b, r: r2 }, { x: -x, z: b, r: r2 }]
export const DRIVERS: Driver[] = [
  { id: 'ham', name: 'Ham', colour: '#f2b01e', rides: 'The crate', line: 'Some of a bed, some of a toaster, and Mum\u2019s good armchair.', wheel: 'moon', marks: [3, 3, 4, 3], shape: { front: 0.42, back: 0.40, r: 0.50, wheels: four(0.47, 0.46, -0.44, 0.225) }, hz: 330, tidy: 0.8, mean: 0.5,
    sits: [{ id: 'ham', seat: { at: V(0, 0, -0.16), h: 0.56, feet: 0.27, knee: 0.10, spread: 0.10, grip: { y: 0.70, z: 0.33, w: 0.145, r: 0.15 } } }],
    says: { pass: ['Sorry! Not sorry! A bit sorry!', 'It\u2019s only a CRATE!', 'Coming through!'], passed: ['Oh, come ON.', 'I was saving it!'], hit: ['Who threw THAT?', 'My biscuits!'], got: ['Ha! Yes!', 'Right on the nose!'], gran: ['Yes, Gran. No, Gran.', 'I\u2019m a bit BUSY, Gran.'], win: ['We WON? In a CRATE?'], lose: ['Again! Can we go again?'], fall: ['Not agaaaain!'] } },
  { id: 'early', name: 'Early', colour: '#4fb9a6', rides: 'The tin rocket', line: 'It\u2019s a rocket on the outside. It hasn\u2019t got brakes on either side.', model: 'earlykart', wheel: 'wheelearly', marks: [4, 4, 2, 2], shape: { front: 0.44, back: 0.42, r: 0.48, wheels: four(0.44, 0.56, -0.50, 0.215) }, hz: 315, wave: 'square', tidy: 0.72, mean: 0.35,
    sits: [{ id: 'early', seat: { at: V(0, 0, -0.14), h: 0.50, feet: 0.24, knee: 0.10, grip: { y: 0.66, z: 0.28, w: 0.10 } } }],
    says: { pass: ['I\u2019m WINNING! Is this WINNING?', 'Hello! Goodbye!', 'I haven\u2019t got BRAKES!'], passed: ['That was SO COOL! Do it AGAIN!', 'I LET you do that!'], hit: ['OW! Again!', 'My FIN!'], got: ['Did I do that? I DID THAT!', 'SORRY! Did it HURT?'], gran: ['Hello, somebody else\u2019s Gran!', 'She wants to know if I\u2019ve got a VEST on.'], win: ['I WON? Do I give it BACK?'], lose: ['Best day of my LIFE.'], fall: ['I\u2019m FLYING! No I\u2019m not!'] } },
  { id: 'duo', name: 'Plunk & Iris', colour: '#a477c9', rides: 'The bath', line: 'They were in the middle of an argument about whose turn it was.', model: 'bathtub', wheel: 'wheeltub', marks: [4, 2, 2, 5], shape: { front: 0.46, back: 0.46, r: 0.52, wheels: four(0.46, 0.52, -0.52, 0.20) }, hz: 270, tidy: 0.7, mean: 0.45,
    sits: [{ id: 'iris', seat: { at: V(0, 0.02, 0.22), h: 0.50, feet: 0.30, knee: 0.10, grip: { y: 0.78, z: 0.34, w: 0.13 } } }, { id: 'plunk', wave: true, seat: { at: V(0, 0.02, -0.40), h: 0.52, feet: 0.30, knee: 0.06, spread: 0.12, grip: null } }],
    says: { pass: ['Plunk, stop WAVING. Steer.', 'We\u2019re in a BATH and we\u2019re beating you.'], passed: ['Plunk. LEAN.', 'It\u2019s the water. It\u2019s HEAVY.'], hit: ['That\u2019s going to be everywhere.', 'My FRIES!'], got: ['He was going to eat that.', 'Good shot. Don\u2019t tell him.'], gran: ['It\u2019s for you, Plunk.', 'Yes. In the bath. Both of us.'], win: ['Nobody tell him. He\u2019ll want a hat.'], lose: ['At least we\u2019re clean.'], fall: ['That\u2019s the PLUG gone.'] } },
  { id: 'nib', name: 'Nib', colour: '#8f7fce', rides: 'A bumper moon', line: 'Technically the property of the arcade. Technically.', model: 'nibkart', wheel: 'wheelnib', marks: [2, 5, 5, 3], shape: { front: 0.42, back: 0.42, r: 0.56, wheels: four(0.30, 0.42, -0.40, 0.16) }, hz: 410, tidy: 0.85, mean: 0.95,
    sits: [{ id: 'nib', seat: { at: V(0, 0, -0.18), h: 0.54, feet: 0.24, knee: 0.08, grip: { y: 0.70, z: 0.26, w: 0.10 } } }],
    says: { pass: ['BONK.', 'Read the back of my kart. It says BYE.', 'You drive like a GROWN-UP.'], passed: ['CHEAT. I\u2019m telling Mum.', 'I\u2019ll remember that.'], hit: ['That\u2019s IT.', 'I\u2019m telling EVERYBODY.'], got: ['Ten points.', 'Ha! Your FACE!', 'That one had your name on it.'], gran: ['TELL HER I\u2019M NOT IN.', 'I\u2019ve DONE my teeth!'], win: ['Read it and weep. I can\u2019t read it. Read it TO me.'], lose: ['I wasn\u2019t racing. I was bumping.'], fall: ['I MEANT to do that.'] } },
  { id: 'vander', name: 'Mrs. Vandersloop', colour: '#6a5bb0', rides: 'The carriage', line: 'One doesn\u2019t say kart, dear. Gerald gets the wind in his face.', model: 'vanderkart', wheel: 'wheelvander', pet: true, marks: [5, 1, 2, 5], shape: { front: 0.62, back: 0.60, r: 0.50, wheels: four(0.49, 0.74, -0.69, 0.25) }, hz: 330, wave: 'triangle', tidy: 1, mean: 0.6,
    sits: [{ id: 'vander', slug: true, seat: { at: V(0, 0.10, 0.02), h: 0.5, feet: 0, grip: { y: 0.92, z: 0.30, w: 0.13 }, stand: true } }],
    says: { pass: ['One doesn\u2019t overtake, dear. One arrives.', 'Do keep up. Or don\u2019t.'], passed: ['\u2026Well. I felt a draught.', 'Gerald. We are being FOLLOWED.'], hit: ['This is ENAMEL!', 'I beg your PARDON.'], got: ['Oh, was that you?', 'Elbows IN, dear.'], gran: ['Marjorie! I\u2019m winning. How\u2019s your hip?'], win: ['One does lose count.'], lose: ['I was running out of shelf.'], fall: ['Gerald, HOLD ON to something.'] } },
  { id: 'presto', name: 'Presto', colour: '#ef8f45', rides: 'A large pepperoni', line: 'The box said deliver. It didn\u2019t say where.', model: 'slice', wheel: 'wheelslice', marks: [4, 3, 4, 1], shape: { front: 0.50, back: 0.42, r: 0.50, wheels: [{ x: 0.36, z: 0.55, r: 0.215 }, { x: -0.36, z: 0.55, r: 0.215 }, { x: 0.56, z: -0.42, r: 0.215 }, { x: -0.56, z: -0.42, r: 0.215 }] }, hz: 620, wave: 'square', tidy: 0.92, mean: 0.7,
    sits: [{ id: 'presto', seat: { at: V(0, 0.10, -0.24), h: 0.5, feet: 0, grip: { y: 0.94, z: 0.12, w: 0.12 }, stand: true } }],
    says: { pass: ['YOUR ORDER IS AHEAD OF YOU.', 'THIRTY MINUTES OR FASTER.', 'BEEP. EXCUSE ME. BEEP.'], passed: ['RECALCULATING.', 'THAT IS NOT ON THE ROUTE.'], hit: ['TOPPINGS LOST: SEVEN.', 'I HAVE BEEN DELIVERED.'], got: ['ENJOY YOUR MEATBALL.', 'NO TIP REQUIRED.'], gran: ['THANK YOU FOR CALLING SATURNINO\u2019S.', 'ONE GRAN. LARGE. TO GO.'], win: ['DELIVERED. PLEASE RATE ME.'], lose: ['IT WILL BE COLD NOW.'], fall: ['DELIVERING TO: THE VOID.'] } },
  { id: 'obb', name: 'Big Obb', colour: '#5f93c4', rides: 'The big pot', line: 'Serves forty. Goes like it\u2019s serving forty-one.', model: 'pot', wheel: 'wheelpot', marks: [4, 1, 1, 5], shape: { front: 0.44, back: 0.44, r: 0.60, wheels: four(0.56, 0.46, -0.48, 0.23) }, hz: 84, wave: 'triangle', tidy: 0.78, mean: 0.15,
    sits: [{ id: 'obb', seat: { at: V(0, 0.16, -0.06), h: 0.50, feet: 0.16, knee: 0.08, spread: 0.12, grip: { y: 0.84, z: 0.36, w: 0.16 }, size: 0.80 } }],
    says: { pass: ['\u2018Scuse me, love.', 'Mind the pot. It\u2019s hot.'], passed: ['Ooh. You\u2019ve been eating your greens.', 'No rush. It needs to simmer.'], hit: ['There goes the soup.', 'That wanted salt anyway.'], got: ['Sorry, love! Slipped!', 'There\u2019s seconds, if you want them.'], gran: ['Hello, Gran. It\u2019s lentil.'], win: ['Soup for everybody!'], lose: ['Good things take time.'], fall: ['Lid ON, lid ON\u2014'] } },
  { id: 'dreel', name: 'Mr. Dreel', colour: '#6d97b4', rides: 'The trolley', line: 'He only came out for milk. That was in the spring.', model: 'trolley', wheel: 'castor', marks: [3, 4, 3, 2], shape: { front: 0.46, back: 0.40, r: 0.46, wheels: four(0.32, 0.62, -0.46, 0.125) }, hz: 92, wave: 'triangle', tidy: 0.88, mean: 0.25,
    sits: [{ id: 'dreel', seat: { at: V(0, 0.04, -0.28), h: 0.44, feet: 0.28, knee: 0.10, spread: 0.08, grip: { y: 0.84, z: 0.26, w: 0.11 }, size: 0.80 } }],
    says: { pass: ['I don\u2019t know how I\u2019m doing this.', 'Is the shop this way?'], passed: ['That\u2019s fair.', 'After you. I insist. I can\u2019t stop.'], hit: ['The eggs.', 'Yes. That sounds right.'], got: ['Oh no. Oh, I\u2019m so sorry.', 'It was in the trolley. I panicked.'], gran: ['I\u2019ve got the milk, Mother. More or less.'], win: ['Has anybody got a bag?'], lose: ['They\u2019ll be shut now.'], fall: ['Of course.'] } },
]
export const who = (id: string) => DRIVERS.find(d => d.id === id)!
/** what the marks on the card mean once you're sitting in it */
export const feel = (d: Driver, top: number): Feel => ({ top: top * (0.970 + d.marks[0] * 0.010), go: 9.5 + d.marks[1] * 2.1, turn: 1.62 + d.marks[2] * 0.10, weight: 0.7 + d.marks[3] * 0.35 })

let more: Promise<Map<string, THREE.Object3D>> | null = null
/** both boxes of bits */
export const bits = async () => { const [a, b] = await Promise.all([parts(), (more ??= track(loadGLB('gp.glb')).then(g => dress(g, 'world')))]); return new Map([...a, ...b]) }

export class Alien extends Racer {
  riders: Rider[] = []; perfs: Performer[] = []; pet: Crawler | null = null; private words = {} as Record<Moment, () => string>; private helm: THREE.Object3D | null = null; /** somewhere to put what they're holding */ hold = new THREE.Group()
  constructor(public d: Driver, K: Map<string, THREE.Object3D>, road: Track) {
    super(feel(d, 15), { ...d.shape }, road); const B = this.body, put = (n: string, x: number, y: number, z: number) => { const o = copy(K, n); o.position.set(x, y, z); B.add(o); return o }
    if (d.model) put(d.model, 0, 0, 0); else { put('crate', 0, 0, 0); put('flag', 0.30, 0.30, -0.60); put('armchair', 0, 0.23, -0.13); put('oomph', 0, 0.24, -0.60); this.helm = put('helm', 0, 0.66, 0.40); this.helm.rotation.order = 'YXZ'; this.helm.rotation.x = 0.62 }
    this.wheels = d.shape.wheels.map(w => { const o = copy(K, d.wheel); o.position.set(w.x, w.r, w.z); this.g.add(o); return o }); for (const k in d.says) this.words[k as Moment] = bag(d.says[k as Moment]); this.hold.position.set(0, 0.62, -0.98 - d.shape.back * 0.4); B.add(this.hold)
  }
  async load() {
    await Promise.all(this.d.sits.map(async (s, i) => { const a = s.slug ? new Slug() : new Biped(); await a.load(s.id); a.root.scale.setScalar(s.seat.size ?? 1); this.riders[i] = new Rider(a, s.seat); const p = new Performer(a, s.id); p.fidget = false; this.perfs[i] = p }))
    if (this.d.pet) { const c = (this.pet = new Crawler()); await c.load('gerald'); c.root.scale.setScalar(0.8); c.root.position.set(0, 0.42, -0.62); c.root.rotation.x = -0.95; this.body.add(c.root) } return this
  }
  into(scene: THREE.Object3D) { scene.add(this.g); for (const r of this.riders) scene.add(r.a.root) }
  outof() { this.g.removeFromParent(); for (const r of this.riders) r.a.root.removeFromParent() }
  line(m: Moment) { return this.words[m]() }
  emote(e: Emotion, k = 1, secs = 1.6) { for (const p of this.perfs) p.feel(e, k, secs) }
  cheer(secs: number) { for (const r of this.riders) r.cheer = secs }
  private k = 1; /** smaller, for a bit */ scale(k: number) { this.k = k; this.g.scale.setScalar(k) }
  /** what it looks like from the outside. every: only as often as anybody can tell */
  private lines?: THREE.Object3D[]; private wasFar = false
  act(dt: number, far = false) {
    if (far !== this.wasFar) { this.wasFar = far; if (!this.lines) { const l: THREE.Object3D[] = []; this.g.traverse(o => { if (o.name === 'hull' && o.visible) l.push(o) }); this.lines = l } for (const o of this.lines) o.visible = !far }
    if (this.helm) this.helm.rotation.z = -this.steer; this.riders.forEach((r, i) => {
      const a = r.a, S = this.d.sits[i], yaw = r.pose(this, dt); a.distant = far; a.root.visible = this.g.visible
      if (S.wave) { const t = a.time; a.reach.R = { p: V(-0.42, 0.55 + Math.sin(t * 7) * 0.08, 0.10), w: 1, pole: V(-1, -0.6, 0) }; a.reach.L = { p: V(0.42, 0.02, 0.30), w: 1, pole: V(1, -0.7, 0) } } else if (this.phone > 0 && i === 0) a.reach.R = { p: V(-0.16, 0.42, 0.10), w: 1, pole: V(-1, -0.4, -0.2) }
      a.headYaw = this.spin > 0 ? Math.sin(a.time * 22) * 0.6 : yaw; this.perfs[i].update(dt, false); a.update(dt); r.sit(this)
    }); if (this.pet) { this.pet.speed = this.speed > 1 ? 0.35 : 0; this.pet.headPitch = 0.75 + Math.sin(this.pet.time * 9) * 0.05; this.pet.headYaw = -this.steer * 0.5; this.pet.update(dt) }
  }
  head(o = V()) { return this.riders[0].a.bonePos('head', o).addScaledVector(this.F.u, 0.5) }
}
