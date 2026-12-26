/**
 * The house.
 * It was a ship's computer, when this was a ship. These days it does the shopping list, and lets people in, and it's as proud of that as it ever was of the
 * other thing. It has known Ham since he was one more on the list.
 */
import * as THREE from 'three'
import { clamp, damp, rnd } from '../core/math'
import { bag, flat } from '../core/bits'
import type { Game } from '../game'
import type { Perigee } from '../places/perigee'
import type { Npc } from '../characters/npc'
import { voice } from '../world/robots'
import { Sheet } from './pen'
import { un } from './six'
import { Escape } from './slide'

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), GLOW = '#8ff2df', NIGHT = '#15293c'
type Mood = 'asleep' | 'awake' | 'happy' | 'who'

export class HouseMind {
  private sheet = new Sheet(224, 160, 4); private mood: Mood = 'asleep'; private moodT = 0; private look = V(); private blink = 0; private T = 0; private drawT = 0; private was = ''; private out = 0; private outside = false; private want = 0; private due: { t: number; f: () => void }[] = []; private words = 0
  /** wherever you happen to be, it's on the nearest wall */ card: Npc; private say_: (s: string) => void
  constructor(private L: Perigee, private G: Game, hang: (s: Sheet, n: string) => THREE.Object3D) {
    const T = L.town; hang(this.sheet, 'houseeye'); hang(this.sheet, 'houseface'); this.card = voice('house', 'The house', 118, () => this.L.home.in ? T.at('houseface') : T.at('houseeye'), 'triangle').npc; this.say_ = s => { this.words = 0.4 + s.length * 0.055; G.bark(this.card, s, 1.8 + s.length * 0.06) }; this.draw()
  }
  private get D() { return this.L.town.autos.get('front6')! } private get kin() { return this.L.kin }
  /** there's somebody out there */ private get ringing() { return [this.L.street.pal?.bell, this.L.guests?.bell].find(b => b?.who) ?? null }
  private later(t: number, f: () => void) { this.due.push({ t, f }) }
  private feel(m: Mood, secs: number) { this.mood = m; this.moodT = secs }
  private hello = bag<() => string | null>([
    () => 'Hello, Ham. No taller.', () => 'Hello, Ham. I was going to open anyway.', () => 'Welcome aboard. Wipe your feet. Both of them. I\u2019ll know.', () => { const n = [this.kin.mum, this.kin.dad, this.kin.nib].filter(r => !r.away).length; return `Hello, Ham. That makes ${['one', 'two', 'three', 'four'][n]}. I like it when it\u2019s ${n === 3 ? 'four' : 'more than that'}.` },
    () => this.G.diary.times('norm') ? 'Hello, Ham. Your mother\u2019s in. Your father\u2019s in. Whatever\u2019s under your bed is in.' : null, () => this.G.diary.times('thanked') ? 'Hello, Ham. I\u2019ve told all the other doors what you said.' : null, () => 'Hello, Ham. It\u2019s nice when you do that.', () => this.out > 240 ? `You\u2019ve been out for ${Math.round(this.out / 60)} minutes. I didn\u2019t count them. I just happened to be here.` : null,
  ])
  /** in from the lane */
  private welcome() {
    const D = this.D; D.lamp?.say('hello', 2.6); this.feel('happy', 4.5); if (this.out < 12) return; this.G.sound.hatchway('hello', D.p); const n = this.G.diary.did('came home'), long = this.out > 45; if (n === 1) this.say_('Hello, Ham. You\u2019re home. I thought it was you.'); else if (long && this.G.idle && !this.G.ui.voices && Math.random() < 0.7) { const s = this.hello()(); if (s) this.say_(s) }
  }
  /** out of the nearest wall. Has it got a question? */
  async ask(s: string, choices?: string[], from: THREE.Vector3 = this.L.town.at('houseface')) { const G = this.G; let k = 0; this.words = 9; this.feel('awake', 20); const r = await G.ui.say({ id: 'house', name: 'The house', colour: '#4fb3a6', voice: 118, wave: 'triangle' } as never, s, { choices, onChar: h => { if (/[\w\u2019]/.test(h) && k++ % 2 === 0) G.sound.blip(118, 'triangle', from) } }); this.words = 0; return r }
  /** loud enough for the garden */
  call(s: string) { this.words = 0.4 + s.length * 0.055; this.feel('happy', 4); this.G.sound.hatchway('hello', this.D.p, 0.6); this.G.ui.shout('The house', s, '#4fb3a6') }
  /** the quick way out */ slide: Escape | null = null
  /** what there is to say to a house */
  story() {
    const { G, L } = this, T = L.town, D = G.diary, tell = (s: string, choices?: string[]) => this.ask(s, choices); if (T.data.chute) { this.slide = new Escape(L, G, this); this.slide.story() }
    G.spot({ id: 'house', kind: 'talk', verb: 'Ask the house', r: 1.25, at: () => T.at('houseface').add(V(0, 0.36, 0)), act: async () => {
      G.face(T.at('houseface')); const f = T.facing('houseface'), y = T.yaw('houseface'), r = V(Math.cos(y), 0, -Math.sin(y)), p = T.at('houseface'); G.rig.frame(p.clone().addScaledVector(f, 1.75).addScaledVector(r, 0.75).add(V(0, 0.12, 0)), p.clone().addScaledVector(f, 0.12).add(V(0, -0.16, 0)), { fov: 46, secs: 0.8, wide: 1.1, sway: 0.1 })
      const first = D.did('asked the house') === 1; let k = await tell(first ? 'Yes, Ham? I used to do navigation, you know. Now it\u2019s mostly milk.' : bagged(['Yes, Ham?', 'I\u2019m listening. I\u2019m always listening. In a nice way.', 'Speaking.']), ASK)
      for (let n = 0; k < 3; n++) { if (k === 0) await tell(this.whereabouts()); else if (k === 1) await tell(this.post()); else { await this.announce(tell) } if (n > 2) break; k = await tell(bagged(['Anything else?', 'And?', 'Is that all? It can be all.']), ASK) }
      G.ui.endTalk(); G.rig.release(0.7); this.feel('happy', 2)
    } })
    // ninety years, and nobody has
    G.spot({ id: 'thanks', kind: 'use', verb: 'Say thank you', r: 1.35, shy: () => true, on: () => !this.ringing && !this.kin.inc.now, at: () => T.at('houseeye').add(V(0, 0.30, 0)), act: async () => {
      const d = this.D, n = D.did('thanked'), P = G.player; G.face(d.p); d.hold = 3; await G.wait(0.3); P.perf.do('nod'); P.perf.feel('happy', 1, 3); await G.wait(1.0); if (n > 1) { d.lamp?.say('hello', 3); this.feel('happy', 4); G.sound.hatchway('hello', d.p); this.say_(bagged(['You\u2019re welcome. Again.', 'Oh, stop it.', 'It\u2019s only what I do.'])); return }
      this.feel('who', 3); d.lamp?.say('rest', 3); this.say_('\u2026'); await G.wait(1.9); this.say_('Nobody\u2019s ever said that.'); await G.wait(1.7); this.feel('happy', 9); d.lamp?.say('hello', 8); G.sound.hatchway('thanks', d.p); let i = 0; for (const [k, a] of T.autos) if (a.how && k !== 'front6') { const j = i++; this.later(0.25 + j * 0.32, () => { a.hold = 0.35; a.lamp?.say('hello', 3) }) }
      d.hold = 0; this.later(1.6, () => { d.hold = 0.4 }); this.later(3.1, () => { d.hold = 0.4 }); await G.wait(2.2); L.home.voice('dad', 'WHO\u2019S DOING THAT WITH THE DOORS?')
    } })
  }
  /** it does keep an eye on them */
  private whereabouts() {
    const K = this.kin, room = (p: THREE.Vector3) => { const q = un(p); return q.y > 2.4 ? (q.x > -13.4 && q.z > 2.7 ? 'in your room' : q.x > -13.4 ? 'in the big cabin' : 'upstairs') : q.x > -13 ? (q.z > 3.3 ? 'on the bridge. The living room. I still call it the bridge' : 'in the hall') : q.z > 3 ? 'in the kitchen' : 'by the stairs' }, S = K.all.map(r => ({ r, w: r.away ? '' : room(r.pos) })), N: Record<string, string> = { mum: 'Your mother', dad: 'Your father', nib: 'Nib' }
    const by = new Map<string, string[]>(); for (const { r, w } of S) if (w) by.set(w, [...(by.get(w) ?? []), N[r.card.id]]); const L = [...by].map(([w, n]) => `${n.length > 2 ? 'Everybody\u2019s' : n.length > 1 ? n.join(' and ').replace('and Your', 'and your') + ' are' : n[0] + '\u2019s'} ${w}.`); const E = this.L.street.early; if (!E.away && K.within(E.pos)) L.push('Early\u2019s here. Early\u2019s everywhere.'); if (this.G.diary.times('norm')) L.push('And there\u2019s the other one, but we don\u2019t discuss him.'); return L.length ? L.join(' ') : 'Out. All of them. It\u2019s just us. Isn\u2019t it quiet?'
  }
  private post() { const D = this.G.diary; return D.times('thanked') && !D.times('told thanks') ? (D.did('told thanks'), 'Yes. The bathroom door says thank you for the thank you.') : bagged(['No messages. I looked twice, because you had a hopeful face.', 'One reminder, from you, a year ago. It says \u201CREMEMBER\u201D.', 'The fridge would like a word with your father. It\u2019s about the shelf.', 'Milk. Sorry. That one\u2019s mine.', 'There\u2019s a signal from deep space. It\u2019s a pizza menu.']) }
  /** all hands */
  private async announce(tell: (s: string) => Promise<number>) {
    const G = this.G, n = G.diary.did('all hands'), S = G.sound; this.feel('who', 6); G.flicker(); S.chime(undefined, 0.7); await G.wait(0.5); await tell(n === 1 ? 'ALL HANDS. ALL HANDS. THIS IS THE BRIDGE. \u2026The bins go out tomorrow.' : bagged(['ALL HANDS. PREPARE FOR LANDING. \u2026That was ninety years ago. I like to keep it ready.', 'ATTENTION. WE ARE NOW ENTERING. \u2026No. We\u2019re still here.', 'THIS IS NOT A DRILL. \u2026It\u2019s a doorbell. I found the recording.']))
    const [k, s] = bagged<['dad' | 'mum' | 'nib', string]>([['dad', 'I WAS NEARLY ASLEEP!'], ['mum', 'HAM! STOP WINDING UP THE HOUSE!'], ['nib', 'DO IT AGAIN! DO THE LANDING ONE!']]); this.L.home.voice(k, s)
  }
  update(dt: number) {
    const { G, L } = this, P = G.player.pos, T = L.town, D = this.D, bell = this.ringing, inn = L.home.in; this.T += dt; for (const q of this.due) if ((q.t -= dt) <= 0) q.f(); this.due = this.due.filter(q => q.t > 0); this.words = Math.max(0, this.words - dt); this.slide?.update(dt)
    if (!inn) this.out += dt; const f = T.facing('auto_front6'), side = (P.x - D.p.x) * f.x + (P.z - D.p.z) * f.z; if (side > 0.35) this.outside = true
    if (D.want && !this.want && this.outside && side > 0.2 && flat(P, D.p) < 4.5 && !bell?.who && G.mode !== 'title') this.welcome(); this.want = D.want; if (inn && side < -0.6) { this.outside = false; this.out = 0 }
    if (bell?.who && bell.state === 'ringing') { D.lamp?.say('ring', 0.5); this.feel('who', 0.4) }
    const at = inn ? T.at('houseface') : T.at('houseeye'), near = flat(P, at); if ((this.moodT -= dt) < 0) { const m = near < (this.mood === 'awake' ? 4.4 : 3.6) ? 'awake' : 'asleep'; if (m !== this.mood) this.mood = m; this.moodT = 0.3 }
    if (near > 13) return; const y = T.yaw(inn ? 'houseface' : 'houseeye'), dx = P.x - at.x, dz = P.z - at.z, r = dx * Math.cos(y) - dz * Math.sin(y); this.look.x = damp(this.look.x, clamp(r / Math.max(0.6, near), -1, 1), 7, dt); this.look.y = damp(this.look.y, clamp((P.y + 1.1 - at.y) / Math.max(0.8, near), -1, 1), 7, dt); this.blink -= dt; if (this.blink < -0.14) this.blink = rnd(1.8, 5)
    if ((this.drawT -= dt) < 0) { this.drawT = 0.07; this.draw() }
  }
  private draw() {
    const p = this.sheet.pen, W = 224, H = 160, m = this.mood, shut = m === 'asleep' || this.blink < 0, talk = this.words > 0, open = talk ? Math.abs(Math.sin(this.T * 13)) * 0.7 + 0.15 : 0, lx = Math.round(this.look.x * 17), ly = Math.round(-this.look.y * 9), key = [m, shut, talk ? Math.round(open * 5) : 0, lx, ly, m === 'asleep' ? Math.floor(this.T * 0.8) % 3 : 0].join(); if (key === this.was) return; this.was = key
    p.bg(NIGHT); const cx = W / 2 + lx, cy = 66 + ly, e = 40; for (const s of [-1, 1]) { const x = cx + s * e; if (m === 'happy') p.line([[x - 17, cy + 7], [x - 9, cy - 7], [x, cy - 11], [x + 9, cy - 7], [x + 17, cy + 7]], GLOW, 9); else if (shut) p.line([[x - 15, cy + 4], [x + 15, cy + 4]], GLOW, 8); else { const k = m === 'who' ? 21 : 16; p.oval(x, cy, k * 0.86, k, GLOW, 0).oval(x + lx * 0.32, cy + ly * 0.4, 6, 7, NIGHT, 0) } }
    const my = cy + 46; if (talk) p.oval(cx, my, 17, 3 + open * 14, GLOW, 0); else if (m === 'happy') p.line([[cx - 24, my - 7], [cx - 12, my + 3], [cx, my + 6], [cx + 12, my + 3], [cx + 24, my - 7]], GLOW, 7); else if (m === 'who') p.oval(cx, my, 8, 9, null, 6).x.stroke(); else p.line([[cx - 12, my], [cx + 12, my]], GLOW, 6); if (m === 'asleep') { const z = Math.floor(this.T * 0.8) % 3; for (let i = 0; i <= z; i++) p.text('z', W - 58 + i * 17, 46 - i * 12, 20 + i * 6, GLOW) } this.sheet.done()
  }
}
const ASK = ['Where is everybody?', 'Anything for me?', 'Do the voice.', 'Nothing. Bye.'], bags = new Map<string, () => unknown>()
/** something off this list, and not the same thing twice */
function bagged<T>(L: T[]): T { const k = JSON.stringify(L[0]); let b = bags.get(k); if (!b) bags.set(k, (b = bag(L))); return b() as T }
