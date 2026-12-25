/** Number six, from the inside. Everything in it that does something, and one or two things that do something back. */
import * as THREE from 'three'
import { wardrobe } from '../characters/actor'
import type { Npc } from '../characters/npc'
import { dress, loadGLB, track } from '../core/assets'
import { choose, clamp, damp, lerp, rad, rnd, smooth } from '../core/math'
import type { Game, Wear } from '../game'
import type { Perigee } from '../places/perigee'
import { Bumper, RIVALS } from './bumper'
import type { EarlyIn } from './early-in'
import { Elbow } from './elbow'
import { essay, verdict } from './essay'
import { Norm } from './norm'
import { fonts, INK, PAPER, Sheet } from './pen'
import { bath, family, snap } from './photos'
import { comicPages, DEN, POSTERS, thumb, view } from './prints'
import { Telly } from './telly'
import { six, un } from './six'
import { natter } from './overture'
import { HouseMind } from './ship'

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z)
/** shuffle bag: nothing twice until everything once */
const bag = <T>(a: T[]) => { let q: T[] = [], last: T; return () => { if (!q.length) { q = [...a].sort(() => Math.random() - 0.5); if (q[0] === last && q.length > 1) q.push(q.shift()!) } return (last = q.shift()!) } }
const THING = { clock: { id: 'clock', name: 'Clock', colour: '#35a79a', voice: 720 }, who: { id: 'norm', name: '?', colour: '#5d4c86', voice: 92, wave: 'sine' as const }, norm: { id: 'norm', name: 'Norm', colour: '#5d4c86', voice: 92, wave: 'sine' as const }, fridge: { id: 'fridge', name: 'Fridge', colour: '#df6b58', voice: 0 }, rail: { id: 'wardrobe', name: 'Wardrobe', colour: '#6b7a94', voice: 0 }, tin: { id: 'tin', name: 'Your tin', colour: '#7c9169', voice: 0 }, homework: { id: 'homework', name: 'Homework', colour: '#6aa2dc', voice: 0 } }
const LID = 0.132
type Kin = 'mum' | 'dad' | 'nib'
/** what ends up on the shelf, and what has to happen first */
const KEEPS: [flag: string, bit: string, where: number, scale: number, words: string][] = [
  ['beat MUM', 'cup', 0, 1, 'Bumper Moon, first place. She presented it herself. She did not clap.'], ['beat early', 'medal', 1, 1, 'First place. There were two of you. It still counts.'], ['towers', 'tglobe', 2, 1, 'Meridian Towers, in a ball. You shake it. It\u2019s still night.'], ['dolores', 'bud', 3, 1, 'A bit of Dolores. She said you could keep it if you talk to it.'],
  ['caught melon', 'pip', 4, 1, 'One of the melon\u2019s pips. It\u2019s started looking for somewhere to roll.'], ['prize', 'mop', 5, 1, 'Captain Mop, out of the cereal. His arm comes off. It\u2019s meant to. You hope.'], ['caught pizza', 'slice', 6, 0.8, 'The slice that didn\u2019t fall. It\u2019s gone hard. That\u2019s how you know it\u2019s an award.'],
]
/** what people say about a person in pyjamas, or worse */
const LOOKS: Record<string, [pj: string, gran: string]> = {
  plunk: ['Is it Pyjama Day? Nobody TOLD me.', 'Is that a horse or a teapot?'], iris: ['Bold. Tired, but bold.', 'Somebody loves you. That\u2019s what that is.'], dreel: ['I wore mine out once. It\u2019s how it starts.', 'I had one of those. I miss it. I don\u2019t know why.'], vander: ['Good evening. Or good something.', 'Hand-knitted. You can hear it.'],
  fenn: ['Going far?', 'The bus would love that.'], nino: ['You came to my shop. In your BED CLOTHES. I\u2019m honoured.', 'Mamma mia. It has SLEEVES on the sleeves.'], oort: ['I SAW YOU, HAMMOND! I like the slippers!', 'I know that wool! That\u2019s my curtains!'], pip: ['No fair. I had to get dressed.', 'What\u2019s it a picture OF?'],
  mum: ['Are you going out in those? \u2026You ARE out in those.', 'Oh, LOOK at you. Don\u2019t move. Don\u2019t breathe.'], dad: ['Ah. A colleague.', 'That\u2019s a good jumper, that. Structurally.'], nib: ['You look like a sofa.', 'HA! Ha ha! HA!'], early: ['I\u2019m wearing mine UNDERNEATH.', 'Can I borrow it? For a thing? It\u2019s not for a thing.'],
}

export class Home {
  g = new THREE.Group(); private bits!: Map<string, THREE.Object3D>; private G: Game; private T; telly = new Telly(); bumper = new Bumper(); elbow!: Elbow; norm!: Norm; private think = new Sheet(480, 342, 5); private night: THREE.Mesh[] = []; private win = -1; private keeps = new Map<string, THREE.Object3D>(); private later_: { t: number; f: () => void }[] = []; private meal: { t: number; done?: () => void } | null = null; private t = 0; private jelly = 0; private hops = 0; private fly = 0; private slow = 0; private bed = 0; private seenBy = new Set<string>(); private wasOut = false; private said = new Set<string>(); private cold = { shut: 0, want: 0, ring: 0, to: 0, s0: 0, r0: 0 }; /** the telly's, when something happens */ ears = 0; /** what he's got hold of */ eating = ''; private crooked = 0; private view0!: THREE.Mesh; private wards = 0; private wardWant = 0; private comic!: THREE.Object3D; private tin!: THREE.Object3D; private lid!: THREE.Object3D; private thinkT = 0; private lastWall = 0; /** the page the computer is on */ private page = -1; private remarks = 0; private callT = 40
  constructor(private L: Perigee, G: Game) { this.G = G; this.T = L.town }
  private get D() { return this.G.diary } private get P() { return this.G.player }
  private node(n: string) { return this.T.nodes.get(n)! }
  /** so far to its right, so far up, so far out in front */
  private at(n: string, r = 0, u = 0, f = 0) { const y = this.T.yaw(n); return this.T.at(n).add(V(Math.cos(y) * r + Math.sin(y) * f, u, -Math.sin(y) * r + Math.cos(y) * f)) }
  private bit(n: string) { const o = this.bits.get(n)!.clone(); o.position.set(0, 0, 0); return o }
  private hang(s: Sheet, n: string, r = 0.01, dim = 0xf4e8d4, bulge = 0, out = 0.004) { const a = this.T.data.anchors[n], m = s.hang(a.w, a.h, r, dim, bulge); m.position.copy(this.at(n, 0, 0, out)); if (a.both) (m.material as THREE.Material).side = THREE.DoubleSide; m.rotation.set(0, a.yaw, rad(-(a.tilt ?? 0)), 'YXZ'); this.g.add(m); return m }

  // ------------------------------------------------------------------ putting it all where it goes
  /** what has to be there before anybody looks */
  /** and the house itself, if it's the sort that has opinions */ mind: HouseMind | null = null; private told = false
  async ready() {
    const G = this.G, T = this.T; const [b] = await Promise.all([track(loadGLB('homebits.glb')), fonts()]); this.bits = dress(b, 'world'); const slice = G.bits.get('slice'); if (slice) this.bits.set('slice', slice); this.L.g.add(this.g); /* the stairs, the rail and the den are one piece of set */ { const a = six(-17.75, 0.1, -0.85), b = six(-12.98, 3.3, 0.80); G.open.piece(a.x, a.z, b.x, b.z, a.y, b.y) }
    POSTERS.forEach((f, i) => { const a = T.data.anchors['print' + i], s = new Sheet(i === 0 ? 496 : i === 4 ? 460 : 440, Math.round((i === 0 ? 496 : i === 4 ? 460 : 440) * a.h / a.w), 5); f(s.pen); s.done(); this.night.push(this.hang(s, 'print' + i, 0.006)) }); { const s = new Sheet(592, 432, 5); view(s.pen); s.done(); this.view0 = this.hang(s, 'photo0') } { const s = new Sheet(366, 280, 5); DEN(s.pen); s.done(); this.hang(s, 'densign') } { const s = new Sheet(440, 440, 5); thumb(s.pen); s.done(); this.hang(s, 'photo2') }
    this.hang(this.telly.sheet, 'tv6', 0.27, 0xffffff, 0.05); this.hang(this.bumper.sheet, 'playtv', 0.12, 0xffffff, 0.02); this.hang(this.think, 'think', 0.10, 0xffffff, 0.012); this.bumper.insert(this.D.get('bumper', 0)); this.bumper.draw(); this.telly.update(0.1, true); this.screen()
    if (T.data.anchors.houseeye) this.mind = new HouseMind(this.L, G, (s, n) => this.hang(s, n, 0.045, 0xffffff)); if (this.told) this.mind?.story()
    this.elbow = new Elbow(T); this.elbow.mum = () => { const m = this.L.cast.mum; return m.what === 'cook' ? m.head() : null }; this.elbow.onSound = (w, p) => { if (G.mode !== 'title' && p.distanceTo(this.P.pos) < 8) w === 'tap' ? G.sound.act('tick', p) : G.sound.act('drip', p) }; this.elbow.stolen = Math.min(6, this.D.times('biscuit'))
    this.norm = new Norm(T.at('under'), T.yaw('under'), this.bit('underarm')); this.g.add(this.norm.g); this.node('duvetin').visible = false; this.cold.s0 = this.node('coldshut').rotation.y; this.cold.r0 = this.node('coldring').rotation.y; this.win = T.paneAt(this.at('homewin', 0, 1.5, 0.2)); T.held.add(this.win); T.setPane(this.win, 0, 0.45)
    this.comic = this.bit('comic'); this.comic.position.copy(this.at('homecush', 0.32, 0.012, -0.55)); this.comic.rotation.y = 0.5; this.g.add(this.comic); this.tin = this.bit('tin'); this.lid = this.bit('tinlid'); this.tin.visible = this.lid.visible = false; this.g.add(this.tin, this.lid); for (const n of ['wardL', 'wardR', 'earL', 'earR']) this.node(n).userData.y0 = this.node(n).rotation.y
    this.L.kin.begin(n => this.bit(n)); this.shelve(); const B = this.bumper; B.onSound = w => { const s = G.sound, p = T.at('playtv'); w === 'dash' ? s.act('fwip', p) : w === 'bump' ? s.act('box', p) : w === 'off' ? s.act('uhoh', p) : w === 'win' ? s.star() : w === 'lose' ? s.no() : s.beep(p) }
    B.onOver = (who, r) => { const n = RIVALS[r].name; if (this.pal) { this.D.did(who ? 'lost to early' : 'beat early at moons'); this.pal.over(who); return } if (who === 0) { this.D.did('beat ' + n); this.D.put('bumper', Math.max(this.D.get('bumper', 0), r + 1)); this.shelve(); this.P.perf.feel('delighted', 1.3, 2.4); this.after(1.1, () => n === 'NIB' ? this.voice('nib', 'I LET YOU! I LET YOU WIN!') : n === 'DAD' ? this.voice('dad', 'Was I the green one?') : n === 'EARLY' ? G.ui.shout('Early?', '(from outside) I FELT THAT!', '#e9a13c') : this.voice('mum', '\u2026Well done, love. There\u2019s a cup on your shelf. We won\u2019t speak of it.')) } else { this.D.did('lost'); this.P.perf.feel('disappointed', 1.2, 2.4); if (n === 'MUM') this.after(1.1, () => this.voice('mum', 'Bad luck, love! Keep your elbows in!')) } }
    G.ui.onShout = n => { const v = { Mum: 245, Dad: 98, Nib: 410 }[n] ?? 180; for (let i = 0; i < 5; i++) setTimeout(() => G.sound.blip(v, 'triangle'), i * 90) }; G.ui.onPage = () => G.sound.act('fwip')
    const w = this.D.get<Wear>('wear', 'day'); if (this.D.fresh) await track(this.P.dress('pj')); else if (w !== 'day') await track(this.P.dress(w))
  }
  /** the family album, and the rest of his clothes; nobody has to wait for these */
  async later() {
    const G = this.G; await new Promise(r => setTimeout(r, 700)); const [gran, now] = await Promise.all([wardrobe('ham_gran'), wardrobe('ham'), wardrobe('ham_pj')]); const { mum, dad, nib } = this.L.cast, P = this.P, a = P.a, back = () => a.swap(P.wear === 'day' ? now : P.wear === 'gran' ? gran : this.pj!); this.pj = await wardrobe('ham_pj'); a.swap(gran)
    const lie = a.lie, seat = P.seat; a.lie = 0; const f = snap(G.r, [{ a: mum.a, perf: mum.perf!, x: -0.92, z: -0.25, yaw: 0.18, feel: 'happy', do: 'hips' }, { a: dad.a, perf: dad.perf!, x: 0.02, z: -0.45, feel: 'proud', open: 0.02 }, { a, perf: P.perf, x: 0.92, z: 0.0, yaw: -0.2, feel: 'forced', k: 1.5 }, { a: nib.a, perf: nib.perf!, x: -0.12, z: 0.75, y: 0.24, feel: 'delighted', k: 1.6, roll: 0.25, reach: { L: { p: V(0.30, 0.42, 0.06), w: 1 }, R: { p: V(-0.30, 0.40, 0.06), w: 1 } } as never }], [0, 1.15, 5.4], [0, 0.96, 0], 26, 836, 592)
    const s = new Sheet(836, 592, 6); family(s.pen, f); s.done(); const c = snap(G.r, [{ a, perf: P.perf, x: 0, y: 0.05, feel: 'delighted', k: 1.6, head: 1.32, scale: 0.62, roll: 0.10, reach: { L: { p: V(0.34, 0.20, 0.10), w: 1 }, R: { p: V(-0.34, 0.24, 0.10), w: 1 } } as never }], [0, 0.66, 4.3], [0, 0.61, 0], 24, 440, 550), q = new Sheet(440, 550, 5); bath(q.pen, c); q.done(); back(); a.lie = lie; P.seat = seat; this.hang(s, 'photo3'); this.hang(q, 'photo1')
  } private pj: THREE.Object3D | null = null
  /** what he's earned, and whether it's here yet */
  private shelve() { for (const [flag, bit, i, k] of KEEPS) { if (!this.D.times(flag) || this.keeps.has(flag)) continue; const o = this.bit(bit); o.position.copy(this.T.at('keep' + i)); o.rotation.y = this.T.yaw('keep' + i) + rnd(-0.2, 0.2); o.scale.setScalar(k); if (bit === 'slice') { o.rotation.x = -1.2; o.position.y += 0.09 } this.g.add(o); this.keeps.set(flag, o) } }

  // ------------------------------------------------------------------ little helpers
  private after(t: number, f: () => void) { this.later_.push({ t, f }) }
  /** somebody in the family says something: to your face if they can see it, up the stairs if they can't */
  voice(k: Kin, s: string) { const n = this.L.cast[k] as Npc; if (n.near < 6 && Math.abs(n.pos.y - this.P.pos.y) < 1.5 && this.G.mode === 'play') this.G.bark(n, s, 1.6 + s.length * 0.05); else this.G.ui.shout(n.card.name, s, n.card.colour) }
  /** a thing, talking */
  private async speak(c: { id: string; name: string; colour: string; voice: number; wave?: OscillatorType }, s: string, choices?: string[]) { let k = 0; return this.G.ui.say(c as never, s, { choices, onChar: h => { if (c.voice && /[\w\u2019]/.test(h) && k++ % 2 === 0) this.G.sound.blip(c.voice, c.wave ?? 'square') } }) }
  /** start eating something */
  private eat(o: THREE.Object3D, kind: 'eat' | 'drink' | 'bowl', secs: number, done?: () => void) { this.P.take(o, kind); this.meal = { t: secs, done } }
  /** is he in his bedroom? */ room() { const p = un(this.P.pos); return p.y > 2.6 && p.x > -12.9 && p.x < -7.8 && p.z > 3 && p.z < 7.4 }
  /** is he in the house? */
  get in() { const p = un(this.P.pos); return this.P.seat?.how === 'lean' || p.x < -8.2 && p.x > -19.5 && p.z > (this.T.data.cabin ? -1.5 : -0.6) && p.z < 10.6 && this.T.indoor(this.P.pos) }

  /** somebody's having a look at something of his. Give it back; they never put it back quite how it was */
  borrow(id: string) { const o = this.keeps.get(id); if (!o) return null; o.visible = false; const c = o.clone(); c.visible = true; return { o: c, back: () => { o.visible = true; o.rotation.y += Math.PI - 0.3 } } }
  /** what's on the shelf */ get kept() { this.shelve(); return [...this.keeps.keys()] }
  /** for whoever else lives here */
  wardrobe(open: boolean) { this.wardWant = open ? 1 : 0; this.G.sound.act('creak', this.T.at('wardrobe')) }
  fridgeDoor(open: boolean) { if (this.fridging) return; this.cold.want = open ? 1 : 0; this.quietly('burst', this.T.at('cold')) } private fridging = false
  nudge(a: number) { this.crooked = a }
  pad(there: boolean) { this.node('paddle0').visible = there } paddle() { return this.bit('paddle') }
  private quietly(w: string, p: THREE.Vector3) { if (this.G.mode !== 'title' && p.distanceTo(this.P.pos) < 11) this.G.sound.act(w, p) }

  // ------------------------------------------------------------------ bed
  private lie(now = false) { const b = this.T.at('bed'), f = this.T.at('bedside'), h = b.y - f.y; this.P.lieDown(b.clone().setY(f.y), this.T.yaw('bed'), h, f, now); if (now) this.tuck(true); else this.after(0.55, () => this.P.seat && this.tuck(true)); this.bed = 0; this.G.onRise = () => { this.tuck(false); this.G.power = 1; this.P.doze = this.P.nestle = 0; this.G.sound.act('fwip', b) } }
  private tuck(on: boolean) { this.node('duvetout').visible = !on; this.node('duvetin').visible = on }
  private bedShot(secs: number) { this.G.rig.frame(this.at('bed', -1.28, 0.92, 0.50), this.at('bed', -0.02, 0.20, -0.52), { fov: 40, secs, wide: 1.15, sway: 0.12 }) }
  private zed = 1
  /** in bed, in his pyjamas, dead to the world */
  async abed() { await this.P.dress('pj'); this.lie(true); this.P.doze = 1; this.P.a.mood.open = 0; this.G.power = 1 }
  /** from the whole house to one pillow, in one go */
  private async comeIn(secs: number) {
    const G = this.G, rig = G.rig, s = rig.shot; if (!s) return; const B = this.at('bed', -1.28, 0.92, 0.50), b = this.at('bed', -0.02, 0.20, -0.52), a = s.at.clone(), va = s.from.clone().sub(b), vb = B.clone().sub(b), la = va.length(), lb = vb.length(), f0 = rig.cam.fov, f1 = (Math.atan(Math.tan(rad(20)) * Math.max(1, 1.15 / rig.cam.aspect)) * 360) / Math.PI; va.divideScalar(la); vb.divideScalar(lb)
    G.airy = true; void G.dir.run('overture', (function* (L: Perigee) { yield 0.35; yield natter(G, L, [['nib', 'Is he up YET?', 'excited', 'bounce'], ['dad', 'Give him a minute.', 'relaxed']]) })(this.L))
    G.sound.theme(8)
    await G.during(secs, k => { const e = k * k * k * (k * (k * 6 - 15) + 10); rig.frame(va.clone().lerp(vb, e).normalize().multiplyScalar(la * Math.pow(lb / la, e)).add(b), a.clone().lerp(b, e), { fov: lerp(f0, f1, e), secs: 0, wide: 0.1 }) }); G.airy = false; G.ui.least = 0.72; G.ui.mode('talk')
  }
  /** the first morning */
  async wake() {
    const G = this.G, P = this.P, ui = G.ui, S = G.sound, D = this.D, clk = this.T.at('clock'); if (!P.seat) await this.abed(); await this.comeIn(4.8); this.bedShot(0); G.open.side = null; await ui.dark(false); await G.wait(0.5); S.beep(clk); P.nestle = 0.14; await G.wait(0.8); S.beep(clk); P.nestle = -0.10; await G.wait(0.7)
    let k = await this.speak(THING.clock, 'It\u2019s Saturday. It\u2019s been Saturday for quite some time.', ['Five more minutes.', 'All right, I\u2019m up.']); ui.endTalk()
    for (let n = 0; k === 0; n++) { D.did('five more'); await ui.dark(true); await G.wait(0.7); await ui.dark(false); await G.wait(0.5); S.beep(clk); await G.wait(0.5); if (n === 0) { k = await this.speak(THING.clock, 'That was five minutes. I counted them out loud. You said \u201Cshh\u201D.', ['Five more minutes.', 'All right, I\u2019m up.']); ui.endTalk() } else { await this.speak(THING.clock, 'I\u2019ve told your mother.'); ui.endTalk(); ui.shout('Mum', 'HAMMOND! IT\u2019S NEARLY THE AFTERNOON!', '#d97fb0'); await G.wait(0.5); k = 1 } }
    P.doze = 0; P.perf.feel('sleepy', 1, 3); P.nestle = 0; await G.wait(0.9); G.rise(); await G.wait(1.0); P.yaw = this.T.yaw('bedside'); P.perf.do('stretch'); S.act('creak', P.pos); G.rig.frame(this.at('bedside', -0.55, 1.25, 1.95), this.at('bedside', 0.02, 0.74, 0), { fov: 46, secs: 0.8, wide: 0.95 }); await G.wait(1.5); if (!D.times('five more')) ui.shout('Mum', 'HAM! BREAKFAST! IT\u2019S STARTED WITHOUT YOU!', '#d97fb0'); await G.wait(1.7)
    // and then there's this
    this.norm.shy = 1; G.rig.frame(this.at('under', 0.78, 0.10, 1.32), this.at('under', 0.10, 0.06, 0), { fov: 38, secs: 0.0, wide: 1.0 }); await G.wait(0.5); this.norm.shy = 0; await this.speak(THING.who, 'Good morning.'); ui.endTalk(); P.perf.feel('shocked', 1.2, 2); P.perf.do('startle'); S.act('gasp', P.pos); await G.wait(0.75); this.norm.shy = 1; await this.speak(THING.who, '\u2026Sorry. I thought you\u2019d gone.'); ui.endTalk(); G.rig.release(0.7); D.did('got up'); D.save(); this.D.fresh = false; this.callT = 55; setTimeout(() => ui.placeCard('Saturday', 'Nothing planned. Lovely.'), 700)
  }

  // ------------------------------------------------------------------ what there is to do
  story() {
    const { G, T, D } = this, { ui, sound: S, rig } = G, P = this.P, { mum, dad, nib } = this.L.cast, up = (n: string, h = 0) => T.at(n).add(V(0, h, 0)), wait = (s: number) => G.wait(s)
    const look = (id: string, p: THREE.Vector3, verb: string, r: number, from: THREE.Vector3, to: THREE.Vector3, lines: string[], o: { fov?: number; wide?: number; fx?: () => void } = {}) => { const next = bag(lines); let n = 0; G.spot({ id, kind: 'look', verb, r, at: () => p, act: async () => { G.face(to); rig.frame(from, to, { fov: o.fov ?? 34, secs: 0.7, wide: o.wide ?? 1.1, sway: 0.1, hide: true }); o.fx?.(); await wait(0.45); await ui.note(n++ ? next() : lines[0]) } }) }
    this.told = true; this.mind?.story()
    // --- bed
    G.spot({ id: 'homebed', kind: 'use', verb: 'Lie down', r: 1.6, at: () => up('bed', 0.35).lerp(up('bedside', 0.9), 0.55), act: async () => {
      this.lie(); S.act('creak', P.pos); this.bedShot(0.9); await wait(1.5); rig.frame(this.at('bed', 0.0, 0.36, -0.66), this.at('bed', -0.10, 1.65, -0.02), { fov: 62, secs: 1.1, wide: 1.3, sway: 0.5, hide: true }); G.power = 0.16; await wait(0.9); if (D.did('lay down') === 1) await ui.note('Dad stuck those up there when you were three. He\u2019d looked up the real positions. He\u2019d looked them up upside down.')
    } })
    // --- the window
    G.spot({ id: 'homewin', kind: 'look', verb: 'Look out', r: 1.35, at: () => up('homewin', 1.5).addScaledVector(T.facing('homewin'), 0.1), act: async () => {
      P.lean(T.at('homewin'), T.yaw('homewin')); G.airy = true; T.setPane(this.win, 0, 1); S.door(T.at('homewin')); D.did('window'); rig.frame(this.at('homewin', 0.62, 1.86, -0.98), this.at('homewin', 0.10, 1.02, 2.4), { fov: 52, secs: 1.0, wide: 1.05, sway: 0.55 }); this.waveT = 2.4; G.onRise = () => { T.setPane(this.win, 0, 0.45); this.waveT = -1 }; await wait(0.9)
    } })
    // --- Bumper Moon
    G.spot({ id: 'console', kind: 'use', verb: 'Play Bumper Moon', r: 1.45, on: () => !this.L.kin.house.seats.get('bean')!.by, at: () => up('playtv', 0.42), act: async () => {
      const s = T.at('homebean'), B = this.bumper, pad = this.node('paddle0'); P.sit(s, T.yaw('homebean'), 0.30); rig.frame(this.at('homebean', -0.95, 1.30, -0.95), this.at('playtv', 0, 0.12, 0), { fov: 44, secs: 0.8 }); await wait(0.75); pad.visible = false; P.take(this.bit('paddle'), 'pad'); S.clunk(s); const pal = (this.pal = this.L.street.pal.in.join(() => B.phase === 'play')), screen = (secs = 0.7) => rig.frame(this.at('playtv', 0, 0.03, 0.98), this.at('playtv'), { fov: 35, secs, wide: 1.32, hide: true }), faces = () => { const S = this.L.street, a = S.yourHead(), b = S.early.head(), m = a.clone().lerp(b, 0.5), f = this.at('playtv').sub(m).setY(0).normalize(); m.y = Math.max(a.y, b.y) - 0.04; rig.frame(m.clone().addScaledVector(f, 1.62).add(new THREE.Vector3(0, 0.10, 0)), m, { fov: 54, secs: 0.28, wide: 1.5, hide: false }) }; B.insert(D.get('bumper', 0), pal ? 2 : -1); await wait(0.55); screen(); await wait(0.4); G.airy = true; let was = B.phase, cut = 0, back = 0
      await G.toy((dt, x, y, hit) => { for (let q = dt; q > 0; q -= 1 / 60) { B.step(Math.min(q, 1 / 60), x, y, hit); hit = false } B.draw(); P.fiddle = Math.hypot(x, y); if (pal && B.phase !== was) { if (B.phase === 'point') { cut = 0.6; pal.point(B.last) } was = B.phase } if (cut > 0 && (cut -= dt) <= 0) { faces(); back = B.score[B.last] > 1 ? 3.1 : 1.75 } if (back > 0 && ((back -= dt) <= 0 || (B.phase === 'title' && back < 1))) { back = 0; screen(0.35) } }); P.fiddle = 0; P.drop(); pal?.done(); this.pal = null; pad.visible = true; B.insert(D.get('bumper', 0)); G.rise(); await wait(0.3)
    } })
    // --- the computer
    G.spot({ id: 'think', kind: 'use', verb: 'What I Did On Saturday', r: 1.35, at: () => up('think', 0.38), act: async () => {
      rig.frame(this.at('think', 0, -0.02, 0.70), this.at('think', 0, -0.035, 0), { fov: 36, secs: 0.8, wide: 1.32, hide: true }); S.beep(T.at('think')); await wait(0.5); const n = this.pages().length; this.page = Math.max(0, n - 1); this.screen(); for (;;) { const last = this.page >= n - 1, k = await ui.offer(n === 1 ? ['Close it'] : [last ? 'From the start' : 'Next page', 'Close it']); if (n === 1 || k !== 0) break; this.page = last ? 0 : this.page + 1; S.act('tick'); this.screen() } this.page = -1; this.screen()
    } })
    // --- homework: still the same three questions
    G.spot({ id: 'homedesk', kind: 'use', verb: 'Do your homework', r: 1.25, at: () => this.at('think', -0.55, 0.12, 0.10), act: async () => {
      G.face(T.at('think')); const Q: [string, string[], string[]][] = [['Question 1. Describe your home planet.', ['\u201CI haven\u2019t got one.\u201D', '\u201CRound.\u201D'], ['The page thinks about it. \u201COh,\u201D it writes back. \u201CSorry.\u201D', 'Correct. Two marks. One of them was for confidence.']], ['Question 2. If a bus leaves the station at eight, where does it go?', ['Round.', 'Is this about Fennimore?'], ['Also correct. You sense a pattern.', 'The page declines to comment.']], ['Question 3. Show your working.', ['Draw a rocket.', 'Close the book.'], ['You draw a rocket. It\u2019s the best work you\u2019ve done all year.', 'The book sighs. It closes itself the rest of the way.']]]
      const n = D.times('homework'), [s, o, a] = Q[n % 3]; P.play('reach', 0.7); const k = await ui.say(THING.homework as never, s, { choices: o }); ui.endTalk(); D.did('homework'); await ui.note(a[k])
    } })
    // --- clothes
    G.spot({ id: 'wardrobe', kind: 'use', verb: 'Wardrobe', r: 1.5, at: () => up('wardrobe', 1.55), act: async () => {
      G.face(T.at('wardrobe')); const cam = this.at('wardrobe', 0.62, 1.42, 2.15); void G.mark(this.at('wardrobe', -0.42, 0, 0.72), T.yaw('wardrobe') + 2.6); rig.frame(cam, this.at('wardrobe', -0.08, 0.90, 0.30), { fov: 50, secs: 0.7, wide: 1.0 }); this.wardWant = 1; S.act('creak', T.at('wardrobe')); await wait(0.5); const all: [Wear, string][] = [['day', 'A hoodie. One of seven.'], ['pj', 'Pyjamas. It\u2019s SATURDAY.'], ['gran', 'Gran\u2019s jumper. (Brave.)']], o = all.filter(q => q[0] !== P.wear), k = await this.speak(THING.rail, 'Seven yellow hoodies, a coat for emergencies, and something Gran made.', [...o.map(q => q[1]), 'You\u2019re fine as you are.']); ui.endTalk()
      if (o[k]) { const [w] = o[k], y0 = P.yaw; await wardrobe(w === 'day' ? 'ham' : 'ham_' + w); let done = false; S.act('zip', P.pos); await G.during(0.8, q => { P.yaw = y0 + smooth(0, 1, q) * Math.PI * 6; if (!done && q > 0.45) { done = true; void P.dress(w); G.fx.dust(P.pos.clone().add(V(0, 0.5, 0)), 9, 0.2); S.boing(P.pos) } }); P.yaw = Math.atan2(cam.x - P.pos.x, cam.z - P.pos.z); P.perf.do(w === 'gran' ? 'tilt' : 'tada'); P.perf.feel(w === 'gran' ? 'forced' : 'proud', 1.2, 2.4); this.seenBy.clear(); await wait(0.9); if (w === 'gran' && D.did('jumper') === 1) this.voice('mum', 'IS THAT THE JUMPER? STAY THERE! I\u2019LL GET THE CAMERA!'); await ui.note({ day: 'Hoodie. You check the pocket. There\u2019s another, smaller hoodie in it. No there isn\u2019t. You wish.', pj: 'Pyjamas. Technically, it\u2019s still morning somewhere.', gran: 'It\u2019s got an animal on it. Nobody\u2019s been told which. The sleeves are for when you\u2019re older.' }[w]) }
      this.wardWant = 0
    } })
    // --- his shelf
    G.spot({ id: 'shelf', kind: 'look', verb: 'Your shelf', r: 1.35, at: () => up('treasures', 1.25), act: async () => {
      this.shelve(); G.face(T.at('treasures')); rig.frame(this.at('treasures', -0.30, 1.22, 1.12), this.at('treasures', -0.02, 0.98, 0), { fov: 66, secs: 0.8, wide: 0.86, sway: 0.18, hide: true }); await wait(0.6); const seen = new Set(D.get<string[]>('shelf', [])), have = KEEPS.filter(k => this.keeps.has(k[0])), fresh = have.filter(k => !seen.has(k[0])); for (const k of fresh) { G.fx.star(this.keeps.get(k[0])!.position.clone().add(V(0, 0.16, 0)), 0.10); S.star(); await ui.note(k[4]); seen.add(k[0]) } D.put('shelf', [...seen]); if (!fresh.length) await ui.note(have.length && Math.random() < 0.6 ? choose(have)[4] : choose(['Two Captain Mops, a globe of somewhere you made up, and five books about a dog who\u2019s a judge.', 'There\u2019s a gap here. It\u2019s for something good. You\u2019ll know it when it happens.', 'The big one\u2019s Captain Mop. So\u2019s the small one. The small one\u2019s him feeling small.']))
    } })
    // --- walls
    const posters: [string, string[]][] = [['Captain Mop', ['Captain Mop, Friend of the Clean. He cleaned up this space station and three others. He\u2019s not allowed back to one of them.']], ['The Low Orbits', ['The Low Orbits. You\u2019ve never heard them. You\u2019ve heard OF them, through a wall. It counts.', 'The one with the point is called Triangle. She plays the drums. It\u2019s confusing for everyone.']], ['Moon Harbour', ['It\u2019s signed by the lamp. You queued for four hours. It didn\u2019t say anything. It didn\u2019t need to.']], ['Meteor Dentist 2', ['METEOR DENTIST 2: ROOT OF EVIL. You\u2019re not old enough to see it. You\u2019re just about old enough for the poster.']], ['A portrait', ['It\u2019s you, by Nib. She charged you for it.', 'You\u2019ve looked at it a lot. You\u2019re starting to see it.']]]
    posters.forEach(([v, l], i) => { const a = T.data.anchors['print' + i]; look('print' + i, T.at('print' + i), v, i < 2 ? 1.8 : 1.35, this.at('print' + i, i ? 0 : -0.62, -a.h * 0.17, (a.h * 0.80) / Math.tan(rad(31))), this.at('print' + i, 0, -a.h * 0.17), l, { fov: 62, wide: (a.w / a.h) * 1.12 }) })
    // --- the comic
    let pages: HTMLCanvasElement[] | null = null; G.spot({ id: 'comic', kind: 'look', verb: 'Captain Mop No. 44', r: 1.1, at: () => this.comic.position.clone().add(V(0, 0.42, 0)), act: async () => { G.face(this.comic.position); P.play('reach', 0.6); await wait(0.35); pages ??= comicPages(); const all = await ui.read(pages); if (!all) return; D.did('comic'); P.perf.feel('affection', 1.2, 3); await ui.note(choose(['You\u2019re not crying. It\u2019s the ink.', 'It gets you every time. He just wanted ASKING.'])) } })
    // --- under the bed
    G.spot({ id: 'norm', kind: 'talk', verb: D.times('norm') ? 'Norm' : 'Look under the bed', r: 1.2, at: () => up('under', 0.30), act: () => this.under() })
    // --- landing
    const photo = (n: number, verb: string, l: string[]) => { const a = T.data.anchors['photo' + n]; look('photo' + n, T.at('photo' + n), verb, n === 3 ? 1.7 : 1.4, this.at('photo' + n, 0, -a.h * 0.20, (a.h * 0.86) / Math.tan(rad(17))), this.at('photo' + n, 0, -a.h * 0.20), l, { wide: (a.w / a.h) * 1.15 }) }
    photo(0, '\u201CThe View\u201D', ['\u201CThe View\u201D, by Dad. It\u2019s the biggest photograph in the house. He\u2019s very proud of the dot.', 'He says you have to stand back from it. You\u2019ve tried it from the garden.']); photo(1, 'A photo of you', ['You, aged two, in the washing. Mum says you got in by yourself. She says that\u2019s why there\u2019s a photo and not a rescue.', 'It\u2019s on the landing so that EVERYONE can see it. There\u2019s a little light over it. There didn\u2019t used to be a light.']); photo(2, 'By Gran', ['The only photograph Gran\u2019s ever taken. It\u2019s a very good thumb.', 'There\u2019s an eye, in the corner. That\u2019s Dad. He says it was a lovely day.'])
    photo(3, 'The family photo', ['Holidays, year twelve. Dad blinked. Nib was asked not to jump. That\u2019s the jumper.', 'Mum looks happy because nobody\u2019s talking.'])
    // --- downstairs: the television
    G.spot({ id: 'telly', kind: 'use', verb: 'Watch telly', r: 2.3, at: () => up('tv6', 0.20), act: async () => {
      G.airy = true; G.face(T.at('tv6')); rig.frame(this.at('tv6', 0.05, 0.10, 2.05), this.at('tv6', 0, 0.03, 0), { fov: 36, secs: 0.9, wide: 1.5, sway: 0.08, hide: true }); D.did('telly'); await wait(0.6); this.remarks = 1.6; for (;;) { const k = await ui.offer(['\u201CBoring.\u201D', 'That\u2019ll do']); if (k !== 0) break; this.ears = 1; S.act('burst', T.at('tv6')); this.telly.flip(); this.remarks = 2.6; if (this.L.kin.inc.now?.id === 'telly war') { this.L.kin.inc.stop(dad); this.remarks = -1; this.after(0.5, () => this.voice('nib', 'HAM chose! HAM\u2019S in charge! \u2026Is Ham in charge?')); this.after(3.2, () => this.voice('dad', 'It\u2019s his Saturday. We just live in it.')); D.did('settled it') } } this.remarks = -1
    } })
    // --- the washing
    look('wash', up('wash', 0.12), 'Watch the washing', 1.9, this.at('wash', 0.12, 0.30, 1.5), this.at('wash'), ['It goes round. It goes round again. You\u2019ve never felt so calm.', 'There\u2019s a sock in there that isn\u2019t anybody\u2019s. It just comes for the ride.', 'Nib put a biscuit in it once. It\u2019s still in there. It\u2019s the captain now.'], { fov: 46, wide: 1.0, fx: () => S.act('wind', T.at('wash')) })
    // --- the fridge
    G.spot({ id: 'homefridge', kind: 'use', verb: 'Fridge', r: 1.5, at: () => up('cold', 1.62).addScaledVector(T.facing('cold'), 0.5), act: () => this.fridge() })
    // --- cereal
    G.spot({ id: 'cereal', kind: 'use', verb: 'Cereal', r: 1.45, at: () => up('boxes', 0.42), act: async () => {
      if (this.meal) return ui.note('You\u2019ve got one on the go.'); G.face(T.at('boxes')); P.play('reach', 0.7); await wait(0.45); S.act('crunch', P.pos); const b = this.bit('bowl'); b.add(this.bit('spoon')); b.children[b.children.length - 1].position.set(0.05, 0.04, 0); this.eat(b, 'bowl', 24, () => { if (D.did('prize') === 1) { this.shelve(); S.star(); P.perf.feel('delighted', 1.3, 2); ui.shout('Bowl', '*clink*', '#df6b58', 1.6); this.after(1.2, () => void this.note('Something in the last spoonful. It\u2019s CAPTAIN MOP. It goes straight on your shelf.')) } }); const n = D.did('breakfast'); await ui.note(n === 1 ? 'MOON BITS. \u201CPart of a complete breakfast.\u201D It doesn\u2019t say which part. It\u2019s nicer sitting down.' : choose(['MOON BITS. Now with fewer bits.', 'They go soft in four seconds. That\u2019s the race.'])); this.after(5, () => { if (this.meal && !this.said.has('spoon')) { this.said.add('spoon'); this.voice('nib', 'YOU\u2019RE EATING THE MOONS! LEAVE THE MOONS!') } })
    } })
    // --- the table: everybody's faces, because that's what a table's for
    G.spot({ id: 'homeseat', kind: 'sit', verb: 'Sit at the table', r: 2.1, at: () => up('homeseat', 0.62), act: async () => {
      const y = T.yaw('homeseat'), g0 = this.at('homeseat', 0, 0, 0.06).setY(T.at('homedad').y); P.sit(g0, y, T.at('homeseat').y - g0.y); const m = this.L.kin.house.seats.get('mum')!.by ? 1 : 0; rig.frame(this.at('homeseat', 0.10 - m * 0.10, 0.98 + m * 0.08, 2.85 + m * 0.22), this.at('homeseat', 0.02 + m * 0.42, 0.52 + m * 0.03, 0.10), { fov: 44 + m * 6, secs: 1.1, wide: 1.4 + m * 0.5, sway: 0.62 }); await wait(0.5); if (P.held) this.after(1.6, () => { if (P.seated && !this.said.has('table')) { this.said.add('table'); G.bark(nib, 'He\u2019s got the MOONS. Dad. He\u2019s got the MOONS.', 3); this.after(3.4, () => G.bark(dad, 'There\u2019s plenty of moons, Nib.', 2.6)) } })
    } })
    // --- the biscuits
    G.spot({ id: 'jar', kind: 'use', verb: 'Biscuit', r: 1.3, at: () => up('jar', 0.36), act: () => this.biscuit() })
    void mum; void dad; void nib
  }
  /** a note that can turn up while he's walking about: waits its turn */
  private async note(s: string) { const G = this.G; if (G.mode !== 'play') { this.after(1, () => void this.note(s)); return } G.ui.shout('You', s, '#4fb3b0') }
  private waveT = -1; /** whoever's got the other paddle */ private pal: ReturnType<EarlyIn['join']> = null

  // ------------------------------------------------------------------ the fridge
  private async fridge() { this.fridging = true; try { await this.raid() } finally { this.fridging = false } }
  private async raid() {
    const { G, T, D } = this, P = this.P, ui = G.ui, S = G.sound, C = this.cold, p = T.at('cold'); if (this.meal) return ui.note('You\u2019ve got one on the go.'); G.face(p); void G.mark(this.at('cold', 0.86, 0, 0.74), T.yaw('cold') - 2.25); G.rig.frame(this.at('cold', -0.50, 1.38, 2.20), this.at('cold', 0.30, 1.02, 0.10), { fov: 48, secs: 0.7, wide: 1.12 }); await G.wait(0.35); C.want = 1; S.act('burst', p); await G.wait(0.45); let menu = 0, k = -1; const M: [string, number][][] = [[['Jelly', -90], ['The cake', -80], ['Dad\u2019s sandwich', -95]], [['Blue banana', 15], ['A cone of milk', 10], ['Lettuce', 30]]]
    if (D.times('chip left') && !this.said.has('chip')) { this.said.add('chip'); await this.speak(THING.fridge, 'There\u2019s one chip in here. It\u2019s got a shelf to itself.', ['\u2026Right.']) } for (;;) { k = await this.speak(THING.fridge, menu ? 'Round it goes. It\u2019s showing off now.' : choose(['It brings things round. It\u2019s pleased you came.', 'The shelves go round like it\u2019s a jeweller\u2019s.']), [...M[menu].map(m => m[0]), menu ? 'Nothing, thanks.' : 'What else is there?']); if (k === 3) { if (menu) break; menu = 1; C.to += 170; S.act('wind', p); continue } break } ui.endTalk(); if (k === 3) { C.want = 0; S.clunk(p); return }
    const what = M[menu][k][0]; C.to = -90 - M[menu][k][1] + Math.round((C.ring + 90 + M[menu][k][1]) / 360) * 360 + 360; S.act('wind', p); await G.wait(0.75); P.play('reach', 0.7); await G.wait(0.3); const first = (w: string, a: string, b: string) => (D.did(w) === 1 ? a : b)
    if (what === 'The cake') { S.act('zip', p); G.fx.shock(P.a); P.perf.do('recoil'); P.perf.feel('shocked', 1.4, 2); P.a.squash.v -= 2.4; await G.wait(0.7); C.want = 0; this.after(0.5, () => this.voice('dad', this.D.times('cake') > 1 ? 'STILL HEARD THAT!' : 'I HEARD THAT!')); await ui.note(first('cake', 'It\u2019s got a force field on it. The label says \u201CFORCE FIELD\u201D, in Dad\u2019s handwriting.', 'It\u2019s still got a force field on it. You\u2019re starting to respect it.')); return }
    const G2 = G; if (what === 'Jelly') { this.eat(this.bit('jelly'), 'eat', 9); this.jelly = 34; this.hops = 0; S.boing(P.pos); C.want = 0; await ui.note(first('jelly', 'It\u2019s gone straight to your legs. You feel tremendously\u2026 springy. (Jump.)', 'Springy again. You\u2019re basically an athlete.')) }
    else if (what === 'Dad\u2019s sandwich') { this.eat(this.bit('sandwich'), 'eat', 30); this.eating = 'sandwich'; C.want = 0; const n = D.did('sandwich'); await ui.note(n === 1 ? 'The label says \u201CMINE\u201D. It doesn\u2019t say whose.' : 'He\u2019s made another one. He\u2019s labelled it \u201CNOT YOURS EITHER\u201D.'); this.L.kin.sandwich = this.L.kin.T }
    else if (what === 'Blue banana') { this.eat(this.bit('banana'), 'eat', 13); C.want = 0; await ui.note(first('banana', 'It\u2019s blue all the way through. It tastes of Tuesday.', 'Still tastes of Tuesday.')) }
    else if (what === 'A cone of milk') { this.eat(this.bit('milk'), 'drink', 13); C.want = 0; await ui.note(first('milk', 'Milk comes in cones because the cow is round. Dad explained it. You\u2019ve chosen to believe him.', 'Moo, you think.')) }
    else { S.act('gasp', p); P.perf.do('startle'); await G.wait(0.4); C.want = 0; await ui.note(first('lettuce', 'It opens one eye. You both agree this didn\u2019t happen.', 'It nods. You nod.')) } void G2
  }
  private async biscuit() {
    const { G, T, D, elbow: E } = this, P = this.P, ui = G.ui, S = G.sound, j = T.at('jar'); G.face(j)
    if (E.job === 'guard' && D.times('homework') && !D.times('earned')) { D.did('earned'); const b = this.bit('biscuit'); this.g.add(b); E.start('give'); let k = 0; await G.during(1.5, () => { b.position.copy(E.hand).add(V(0, -0.13, 0)); k++ }); P.perf.feel('amazement', 1.2, 2.4); b.removeFromParent(); S.star(); this.eat(this.bit('biscuit'), 'eat', 8); D.did('biscuit'); await ui.note('It\u2019s holding one out to you. It must have heard about the homework.'); return }
    if (E.job === 'guard' || E.job === 'wag') { P.play('reach', 0.45); await G.wait(0.25); E.start('wag'); S.act('uhoh', j); P.perf.do('recoil'); P.perf.feel('guilty', 1.2, 2); await G.wait(0.9); if (D.did('no biscuit') === 1) await ui.note('Elbow does the washing-up, the cooking and the biscuits. By \u201Cdoes the biscuits\u201D we mean it knows how many there are. You\u2019d have to be QUICK.'); return }
    P.play('reach', 0.7); await G.during(0.32, k => (E.ajar = k)); S.clunk(j); const b = this.bit('biscuit'); const n = D.did('biscuit'); E.stolen = Math.min(6, n); P.take(b, 'eat'); await G.wait(0.2); void G.during(0.4, k => (E.ajar = 1 - k)); S.act('hooray', P.pos); P.perf.feel('mischievous', 1.3, 2.4); const k = D.get('pocket', 0) ? 0 : await ui.offer(['Eat it', 'Put it in your pocket']); if (k === 1) { P.drop(); D.put('pocket', 1); S.pop(); if (n < 3) await ui.note('You\u2019ve put it in your pocket. Somebody might want a biscuit.') } else { this.meal = { t: 8 }; if (n === 1) await ui.note('Got it. Elbow stops stirring. It\u2019s counting.') }
  }

  // ------------------------------------------------------------------ under the bed
  private hows = bag(['The dark\u2019s been lovely this week. Very even.', 'Something rolled under here on Tuesday. I\u2019ve been keeping it company.', 'Your Gran looked under here once. She said, \u201COh, it\u2019s you.\u201D I think about that a lot.', 'I don\u2019t come out. It isn\u2019t that I can\u2019t. It\u2019s that I\u2019ve seen the rug.', 'I\u2019ve paired your socks. There was one left over. I\u2019ve introduced it to people.', 'You talk in your sleep. It\u2019s mostly bus times. It\u2019s very soothing.'])
  private tins = bag(['One tooth. It isn\u2019t yours. You\u2019ve asked around.', 'A ticket for The Low Orbits: \u201CADMIT ONE CAR.\u201D', 'A note from Early: \u201CI O U ONE MOON.\u201D It\u2019s been signed by a witness. The witness was Early.', 'A button that doesn\u2019t go to anything. You press it. Nothing. Somewhere, a very long way off: something.', 'Your will. It leaves everything to yourself.'])
  private async under() {
    const { G, D, norm: N } = this, P = this.P, ui = G.ui, S = G.sound, say = (s: string, c?: string[]) => this.speak(THING.norm, s, c); G.face(this.T.at('under')); G.rig.frame(this.at('under', 0.30, 0.13, 1.26), this.at('under', 0.10, 0.05, 0), { fov: 38, secs: 0.8, wide: 1.0, sway: 0.08, hide: true }); await G.wait(0.75); N.shy = 0; await G.wait(0.3)
    const give = () => G.rig.frame(this.at('under', 0.13, 0.34, 1.46), this.at('under', 0.17, -0.03, 0.12), { fov: 38, secs: 0.6, wide: 0.95, sway: 0.08, hide: true })
    if (D.did('norm') === 1) { await this.speak(THING.who, 'Oh. Hello. I was hoping we\u2019d do this properly one day.'); const k = await say('I\u2019m Norm. I live under your bed. I do hope that\u2019s all right.', ['Since when?', 'It\u2019s fine, Norm.']); await say(k ? 'Oh, that\u2019s SUCH a weight off. I\u2019ve been practising that for nine years.' : 'Since before the bed. I had more headroom, but it was draughty.'); await say('I\u2019ve got your tin, whenever you want it. I haven\u2019t looked. I\u2019ve dusted it.'); ui.endTalk(); const s = this.L.spots.find(s => s.id === 'norm'); if (s) s.verb = 'Norm'; N.shy = 1; return }
    if (D.get('pocket', 0)) { const k = await say('Is that a\u2026 no. No, it\u2019s none of my business.', ['Give him the biscuit.', 'It\u2019s just a pocket.']); if (k === 0) { ui.endTalk(); D.put('pocket', 0); give(); N.reach = 1; await G.wait(1.1); const b = this.bit('biscuit'); b.position.copy(N.palm); b.position.y += 0.07; this.g.add(b); S.act('tick'); await G.wait(0.9); N.reach = 0; await G.during(0.9, () => { b.position.copy(N.palm); b.position.y += 0.07 }); b.removeFromParent(); await G.wait(0.5); S.act('crunch', this.T.at('under')); await G.wait(1.2); await say(D.did('norm biscuit') === 1 ? 'Nobody\u2019s ever.' : 'You shouldn\u2019t have. You really shouldn\u2019t. It\u2019s counting, you know.'); if (D.times('norm biscuit') === 1) await say('\u2026Thank you, Ham.'); ui.endTalk(); N.shy = 1; return } }
    const k = await say(choose(['Hello again. Mind the fluff, I\u2019ve just done it.', 'Evening. Or whatever it is up there.', 'Oh, good, it\u2019s you. I thought it was the hoover.']), ['Can I have my tin?', 'How are things?', 'Just checking.'])
    if (k === 1) await say(this.hows()); if (k === 2) await say('Still here. It\u2019s kind of you to look.')
    if (k === 0) {
      ui.endTalk(); const f = this.tin, l = this.lid; f.visible = l.visible = true; f.rotation.y = l.rotation.y = 0.2; const hold = () => { f.position.copy(N.palm); l.position.copy(N.palm); l.position.y += LID }; give(); N.reach = 1; await G.during(1.0, hold); const at = N.palm.clone().setY(this.T.at('bedside').y + 0.055), from = f.position.clone(); await G.during(0.2, q => { f.position.lerpVectors(from, at, q); l.position.copy(f.position); l.position.y += LID }); S.clunk(at); N.reach = 0; G.rig.frame(at.clone().add(V(0.05, 0.72, 0.62)), at.clone().add(V(0, 0.05, -0.04)), { fov: 36, secs: 0.7, wide: 0.9, hide: true }); await G.wait(0.6); await G.during(0.35, q => { l.position.copy(at).add(V(0.23 * q, LID * (1 - q) + 0.16 * Math.sin(q * Math.PI), 0.06 * q)); l.rotation.z = -0.4 * Math.sin(q * Math.PI) }); S.act('tick'); D.did('tin'); const extra = D.times('norm biscuit') && !this.said.has('crumb'); if (extra) this.said.add('crumb'); await this.speak(THING.tin, extra ? 'One crumb, wrapped in foil, labelled \u201CTHE NICE DAY\u201D. That\u2019s new. That isn\u2019t your writing.' : this.tins()); await this.speak(THING.tin, choose(['You put it all back in the order it likes.', 'You shut the lid. It\u2019s private.'])); ui.endTalk(); await G.during(0.3, q => { l.position.copy(at).add(V(0.23 * (1 - q), LID * q, 0.06 * (1 - q))) }); give(); N.reach = 1; await G.wait(0.45); await G.during(0.4, () => {}); N.reach = 0; await G.during(0.8, () => { f.position.copy(N.palm); l.position.copy(N.palm); l.position.y += LID }); f.visible = l.visible = false
    }
    ui.endTalk(); N.shy = 1
  }

  // ------------------------------------------------------------------ the computer's screen
  private pages() { const L = essay(this.D), p = this.think.pen, out: string[][] = [[]]; if (!L.length) return [['Nothing yet. It is early.']]; let y = 72; for (const s of L) { const h = p.para(s, 30, 0, 420, 21, 1.18) + 25; if (y + h > 292 && out[out.length - 1].length) { out.push([]); y = 72 } out[out.length - 1].push(s); y += h } return out }
  private screen() {
    const p = this.think.pen, W = 480, H = 342, P = this.page < 0 ? [] : this.pages(), n = P.length; p.bg('#123b42'); for (let i = 0; i < 18; i++) p.line([[0, i * 20 + 6], [W, i * 20 + 6]], '#164650', 2)
    if (this.page < 0) { p.text('WHAT I DID', W / 2, 92, 58, '#a8f0d8').text('ON SATURDAY', W / 2, 152, 58, '#a8f0d8').text('by Ham, 11', W / 2, 212, 28, '#e8fff4', { thin: true }); if (Math.floor(this.t * 1.6) % 2) p.rect(W / 2 - 12, 250, 24, 30, '#a8f0d8', 2, 0); this.think.done(); return }
    p.x.fillStyle = '#0c2c32'; p.x.fillRect(0, 0, W, 46); p.text('WHAT I DID ON SATURDAY', 46, 27, 23, '#a8f0d8', { align: 'left' }).text(`${this.page + 1}/${n}`, W - 46, 27, 22, '#a8f0d8', { align: 'right' }); let y = 74; for (const s of P[this.page]) y = p.para(s, 30, y, 420, 21, 1.18, '#e8fff4') + 25; if (this.page === n - 1) p.text(verdict(essay(this.D).length), W / 2, H - 25, 20, '#ffd24a', { max: W - 80 }); this.think.done()
  }

  // ------------------------------------------------------------------ every frame
  update(dt: number) {
    const { G, T, D } = this, P = this.P, ui = G.ui, p = G.open.side?.in ?? P.pos, at = un(p), d = Math.hypot(at.x + 12, at.z - 5); this.t += dt; this.g.visible = d < 34
    for (const l of this.later_) if ((l.t -= dt) <= 0) l.f(); this.later_ = this.later_.filter(l => l.t > 0)
    if (this.meal && (this.meal.t -= dt) <= 0) { const m = this.meal; this.meal = null; this.eating = ''; P.drop(); m.done?.() }
    if (this.jelly > 0) { this.jelly -= dt; P.spring = 3.4 * smooth(0, 3, this.jelly); if (!P.grounded && this.fly <= 0) { this.fly = 1; this.hops++; G.sound.boing(p); if (this.hops === 4 && this.in && !this.said.has('hops')) { this.said.add('hops'); this.voice('mum', p.y > 2.6 ? 'NO JELLY UPSTAIRS!' : 'NOT ON THE FURNITURE!') } } if (P.grounded) { if (this.fly > 0) P.a.squash.v -= 3; this.fly = 0 } } else P.spring = 0
    if (P.doze > 0.7 && P.seat?.how === 'lie' && (this.zed -= dt) < 0) { this.zed = 1.5; const h = P.a.bonePos('head'); h.y += 0.24; G.fx.snore(h, clamp(h.distanceTo(G.rig.cam.position) * 0.011, 0.05, 0.27)) }
    this.mind?.update(dt); this.fashion(); this.view0.rotation.z = damp(this.view0.rotation.z, this.crooked, 9, dt); if (d > 22) return
    const inside = this.in, low = p.y < 2.4, room = this.room(); this.slow -= dt
    // downstairs
    const tv = T.at('tv6'), nearTv = Math.abs(p.y - 0.18) < 2 && d < 16; if (this.telly.update(dt, nearTv) && inside && low) this.ears = 0.6; void tv
    if (this.remarks > 0 && (this.remarks -= dt) <= 0) { const s = this.telly.show, q = (['nib', 'dad', 'mum'] as Kin[]).filter(k => s[k] && this.L.kin.hears(this.L.cast[k]) && !this.L.cast[k].talking), k = choose(q); if (k) this.voice(k, s[k]!); this.remarks = 7.5 + rnd(3) }
    this.ears = Math.max(0, this.ears - dt * 0.8); for (const [n, s] of [['earL', -1], ['earR', 1]] as const) { const o = this.node(n); o.rotation.z = Math.sin(this.t * (this.ears > 0 ? 30 : 1.1) + s) * (0.03 + this.ears * 0.5) }
    this.node('washing').rotation.set(Math.sin(this.t * 0.5) * 0.4, this.t * 1.25, Math.cos(this.t * 0.37) * 0.3)
    const C = this.cold; C.shut = damp(C.shut, C.want, 6, dt); C.ring = damp(C.ring, C.to, 4.4, dt); this.node('coldshut').rotation.y = C.s0 + rad(172) * C.shut; this.node('coldring').rotation.y = C.r0 + rad(C.ring)
    this.elbow.update(dt, p, inside && low, G.rig.cam.position)
    // upstairs
    this.wards = damp(this.wards, this.wardWant, 7, dt); this.node('wardL').rotation.y = this.node('wardL').userData.y0 - this.wards * 1.95; this.node('wardR').rotation.y = this.node('wardR').userData.y0 + this.wards * 1.95; this.norm.update(dt, G.rig.cam.position)
    if (room && G.mode !== 'toy' && this.slow <= 0) { this.slow = 0.12; this.bumper.step(0.12, 0, 0, false); this.bumper.draw(); if ((this.thinkT -= 0.12) < 0) { this.thinkT = 0.6; if (this.page < 0) this.screen() } }
    if (P.seat?.how === 'lie' && !P.seat.out && G.mode === 'play') { this.bed += dt; if (this.bed > 5) P.doze = damp(P.doze, 1, 0.6, dt); if (this.bed > 13 && !this.said.has('asleep')) { this.said.add('asleep'); ui.shout(D.times('norm') ? 'Norm' : '?', '(whispering) Are you asleep? \u2026It\u2019s fine if you are.', '#5d4c86', 4.5) } }
    if (this.waveT > 0 && (this.waveT -= dt) <= 0) this.wave()
    // people calling up the stairs, not very often, and only about things
    if (inside && G.mode === 'play' && !ui.shouting && !G.dir.busy && (this.callT -= dt) < 0) { this.callT = 75 + rnd(50); const s = this.summons(low); if (s) this.voice(...s) }
    void clamp; void INK; void PAPER; void this.lastWall
  }
  private summons(low: boolean): [Kin, string] | null {
    const D = this.D, o: [string, Kin, string][] = []; if (!low && !D.times('breakfast')) o.push(['cereal', 'mum', 'HAM! YOUR CEREAL\u2019S GOING OFF! IT\u2019S SAYING THINGS!']); if (!low) o.push(['hoover', 'nib', 'HAM! HAM! HAM! \u2026NOTHING!'], ['bus', 'nib', 'HAM! I\u2019M A BUS!'], ['socks', 'mum', 'IS THAT SOCK STILL ON THE STAIRS? IT WAS THERE BEFORE THE STAIRS!'], ['view', 'dad', 'COME AND SEE THIS! \u2026IT\u2019S GONE. IT WAS SPACE.']); if (low && D.times('five more') > 1) o.push(['late', 'mum', 'Look who it is. I\u2019d forgotten your face.']); if (this.P.wear === 'pj' && D.mins > 9) o.push(['pj', 'mum', low ? 'Are you getting dressed today, or is this it?' : 'ARE YOU DRESSED? YOU DON\u2019T SOUND DRESSED!'])
    const q = o.filter(x => !this.said.has(x[0])); if (!q.length) return null; const c = q[0][0] === 'cereal' ? q[0] : choose(q); this.said.add(c[0]); return [c[1], c[2]]
  }
  /** somebody down there has seen you at the window */
  private wave() {
    const G = this.G, h = () => this.P.a.bonePos('head'), n = this.L.npcs.filter(n => n.perf && !n.away && n.a.root.visible && un(n.pos).x > -8 && n.pos.y < 2 && n.near < 26 && !n.talking && !this.L.hushed(n)).sort((a, b) => a.near - b.near)[0]; if (!n) { this.waveT = 3; return } n.perf!.look(h, 3.2); n.perf!.feel('happy', 1, 3); n.perf!.do('bigwave'); this.after(0.5, () => { if (this.P.seat?.how === 'lean') G.bark(n, choose(['Morning, Ham!', 'HAM! You\u2019re up!', 'I can see your pants! \u2026I can\u2019t. But I COULD.', 'Lovely day for it! Whatever it is!']), 3) }); this.after(0.9, () => { if (this.P.seat?.how === 'lean') this.P.perf.feel('happy', 1.1, 2.4) }); this.waveT = 14
  }
  /** going out like that? */
  private fashion() {
    const G = this.G, P = this.P, w = P.wear; if (w === 'day' || G.mode !== 'play') return; const out = !this.T.indoor(P.pos) && un(P.pos).x > -8 && P.pos.y < 3; if (out && !this.wasOut) this.D.did(w === 'pj' ? 'pyjamas out' : 'jumper out'); this.wasOut = out; if (G.ui.voices || G.dir.busy || P.vel.length() > 5) return
    for (const n of [...this.L.npcs, ...this.L.others()]) { const l = LOOKS[n.card.id]; if (!l || n.near > 4.2 || this.seenBy.has(n.card.id) || n.talking || !n.a.root.visible || this.L.hushed(n) || Math.abs(n.pos.y - P.pos.y) > 4) continue; if (this.in && (n.card.id === 'mum' || (w === 'pj' && (n.card.id === 'dad' || n.card.id === 'nib')))) continue; this.seenBy.add(n.card.id); n.perf?.look(() => P.a.bonePos('chest'), 2.6); n.perf?.do('doubletake'); n.perf?.feel(w === 'pj' ? 'mischievous' : 'stifling', 1.1, 3); this.after(0.7, () => { if (!n.talking) G.bark(n, l[w === 'pj' ? 0 : 1], 3.2) }); break }
  }
}
