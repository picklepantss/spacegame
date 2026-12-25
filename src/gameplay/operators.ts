/** The two Operators. Eleven years at either end of the same tube, and they've never met. You have, though. You've met both. */
import * as THREE from 'three'
import { choose, clamp, rnd } from '../core/math'
import type { Game } from '../game'
import type { Operator } from '../life/operator'
import type { Place, PlaceId } from '../places/place'
import { pair } from './shots'
import { LINES } from './travel'

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z)
/** how it stands between them: nobody's asked; the towers have asked; the Parade has answered; they hum */
const enum At { Strangers, Asked, Answered, Humming }
const LIKE = ['Tall.', 'Orange.', 'A head on a stick.']
/** three notes going up, for whoever does the up, and three coming down */
const UP = [392, 440, 523.25], DOWN = [523.25, 440, 392]

export class Ends {
  private t = rnd(14, 24); private called = -1
  constructor(private G: Game, private L: Place, readonly o: Operator) {}
  private get at(): At { return this.G.diary.get('ops', 0) } private set at(v: At) { this.G.diary.put('ops', v) }
  private get like() { return this.G.diary.get('ops like', 0) }
  /** where the sound comes out */
  private mouth() { return this.L.booth().p.clone().add(V(0, 2.5, 0)) }
  /** hum down the tube, and have it hum back */
  private hum(first = true) {
    const G = this.G, o = this.o, mine = o.up ? UP : DOWN, theirs = o.up ? DOWN : UP, h = o.head().add(V(0, 0.3, 0)), m = this.mouth(), sing = (p: THREE.Vector3, L: number[], at: number, vol: number, size: number) => L.forEach((f, i) => G.sound.note(p, f / 2, i === 2 ? 0.75 : 0.34, { at: at + i * 0.36, vol, size, vib: 0.014, reach: 12 }))
    const note = (p: THREE.Vector3, at: number) => { for (let i = 0; i < 3; i++) G.fx.add('note', p, { v: V(rnd(-0.12, 0.2), rnd(0.25, 0.4), rnd(-0.1, 0.1)), drag: 0.5, life: 1.4, size: 0.06, spin: rnd(-0.6, 0.6), wait: at + i * 0.36, col: '#2a2140' }) }
    const a = first ? 0 : 1.75, b = first ? 1.75 : 0; sing(h, mine, a, 0.13, 1.15); note(h, a); sing(m, theirs, b, 0.09, 0.75); note(m, b); if (first) o.hum = 1.5; return 3.6
  }
  /** anything that's been waiting to be said */
  private async news(meet: boolean) {
    const { G, o } = this, say = (s: string, mood?: Parameters<Game['say']>[2]) => G.say(o, s, mood), ask = (s: string, c: string[], mood?: Parameters<Game['say']>[2]) => G.ask(o, s, c, mood)
    if (o.up && this.at === At.Strangers && meet) { await say('Perigee end! It\u2019s a parcel tube, for people. It\u2019s PERFECTLY safe. They\u2019ve underlined \u201Cperfectly\u201D.', 'proud'); await say('I do the UP. The Other End does the DOWN. Eleven years. Never met.', 'relaxed'); return }
    if (!o.up && this.at === At.Strangers) {
      await say('Welcome to Meridian Towers. Please collect your stomach.'); await say('You\u2019ve come from the Other End. So you\u2019ve SEEN them.', 'excited'); const i = await ask('Eleven years, and I\u2019ve only had the voice. What are they LIKE?', LIKE, 'curious'); G.diary.put('ops like', i)
      if (i === 0) await say('TALL. I knew it. That is a tall voice.', 'delighted'); else if (i === 1) { await say('Orange? I\u2019M orange.', 'shocked'); await say('What are the chances.', 'amazement') } else { await say('On a stick.', 'suspicious'); await say('\u2026Nice stick?', 'curious') }
      await say('Would you tell them something from me? Tell them\u2026', 'nervous'); await say('\u201CMind the tube.\u201D They\u2019ll know what I mean.', 'affection'); this.at = At.Asked; return
    }
    if (o.up && this.at === At.Asked) {
      const i = await ask('You\u2019ve been to the Other End. You MET them. Did they say anything?', ['\u201CMind the tube.\u201D', ['I said you were tall.', 'I said you were orange.', 'I said you were on a stick.'][this.like]], 'excited')
      if (i === 1) { if (this.like === 0) { await say('Tall.', 'proud'); await say('Don\u2019t correct that.', 'mischievous') } else if (this.like === 1) { await say('I AM orange. How did they take it?', 'nervous') } else await say('It\u2019s a POST. \u2026Did they like it?', 'nervous'); await say('And they said that? \u201CMind the tube\u201D? To ME?', 'amazement') } else await say('\u2026\u201CMind the tube.\u201D', 'realisation')
      await say('That\u2019s the nicest thing anybody has said to me in eleven years.', 'affection'); await say('Tell them\u2026 Oh, I don\u2019t know. Tell them \u201CYou too\u201D.', 'embarrassed'); this.at = At.Answered; return
    }
    if (!o.up && this.at === At.Answered) {
      const i = await ask('Well? Did you tell them? What did they SAY?', ['\u201CYou too.\u201D', 'They went all quiet.'], 'excited')
      if (i === 1) { await say('Quiet? The Other End? They\u2019ve not been quiet since the day we opened.', 'concern'); await say('\u2026And then \u201CYou too\u201D. Oh.', 'realisation') } else await say('\u201CYou too.\u201D Well. Well, well.', 'realisation')
      await say('Excuse me. Something in my eye. I\u2019ve only got the one.', 'affection'); await G.wait(0.3); await G.wait(this.hum()); await say('That\u2019s THEM. That\u2019s the Other End. They\u2019re doing the up.', 'delighted'); this.at = At.Humming; G.diary.did('operators')
    }
  }
  private where() { const S = this.at === At.Humming; return this.o.up ? choose(S ? ['We do a bit of humming now. I start it. Where to?', 'The Other End says hello. Well. \u201CMmm.\u201D Where to?', 'Arms in. Hopes up. Where to?'] : ['I do the up. Where to?', 'Arms in. Hopes up. Where to?', 'Nobody has ever complained twice. Where to?']) : choose(S ? ['They went first today. I\u2019m saying nothing. Where to?', 'We\u2019ve got six notes now. We\u2019re not rushing it. Where to?', 'Back in the tube? Bold. Where to?'] : ['Back in the tube? Bold. Where to?', 'Arms in. Hopes up. Where to?', 'You again! And in one piece. Where to?']) }
  private get due() { return this.o.up ? this.at === At.Asked : this.at === At.Strangers || this.at === At.Answered }
  /** walk up to the tube, or to whoever's minding it */
  ask = async (): Promise<PlaceId | null> => {
    const { G, o } = this, meet = this.L.id === 'perigee' && !G.diary.times('op met'), told = this.due || meet; let to: PlaceId | null = null
    await G.converse(o, async () => { pair(G, o.head().add(V(0, 0.2, 0)), { drop: G.rig.portrait ? 0 : clamp((G.player.pos.distanceTo(o.pos) - 0.9) * 0.2, 0.02, 0.22), others: this.L.npcs.filter(n => n !== o && n.a.root.visible).map(n => n.pos) }); if (told) await this.news(meet); if (meet) G.diary.did('op met'); const i = await G.ask(o, told ? choose(['Anyway. Going somewhere?', 'So. Going somewhere?']) : this.where(), [...LINES.filter(l => l.id !== this.L.id).map(l => l.name), 'Not yet']); to = LINES.filter(l => l.id !== this.L.id)[i]?.id ?? null }); return to
  }
  /** off you go */ sent() { this.o.quiet(9); this.G.bark(this.o, this.o.up ? 'Arms in! Hopes UP!' : 'Mind the tube!', 1.9) }
  /** you've just come down the tube */
  landed() { const { G, o } = this, a = this.at; o.quiet(9); if (o.up && a === At.Asked) G.bark(o, 'You\u2019re BACK! Did they say anything? No rush. DID they?', 3.6); else if (!o.up && a === At.Answered) G.bark(o, 'Well? Take your time. WELL?', 3.2); else if (!o.up && a === At.Strangers) G.bark(o, 'You\u2019ve come from the OTHER END.', 3.0); else if (o.up && a === At.Humming && this.called !== a) { this.called = a; G.bark(o, 'Did you HEAR us?', 2.8) } }
  update(dt: number) { const { G, o } = this; if (this.at !== At.Humming || G.mode !== 'play' || G.place !== this.L || o.near > 9 || o.talking) return; if ((this.t -= dt) > 0) return; this.t = rnd(26, 48); this.hum(Math.random() < 0.6) }
}
