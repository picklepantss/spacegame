import * as THREE from 'three'
import type { Npc } from '../characters/npc'
import type { Mood } from '../acting/expressions'
import { choose, rad } from '../core/math'
import type { Game } from '../game'
import type { Perigee } from '../places/perigee'

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z)
/** shuffle bag, so nobody repeats themselves until they have run out of things to say */
const bag = <T>(a: T[]) => { let q: T[] = [], last: T; return () => { if (!q.length) { q = [...a].sort(() => Math.random() - 0.5); if (q[0] === last && q.length > 1) q.push(q.shift()!) } return (last = q.shift()!) } }
/** who, what, how they feel about it, and anything else that happens as they start to say it */
type Line = [Npc, string, Mood?, (() => void)?]

export interface Quest { met: boolean; found: number; done: boolean; hummed: boolean; bits: boolean[] }

/** put the bread back where the record says it got to */
export function restore(g: Game, lane: Perigee) {
  const q = g.quest, D = lane.cast.dough; q.bits.forEach((b, i) => { if (!b) return; D[i].a.root.visible = false; D[i].state = 'gone' }); for (let i = 0; i < q.found; i++) g.ui.star(i); g.player.carry = q.done ? 0 : q.found
  if (q.done) { const d = D[0], top = lane.town.at('counter'); d.state = 'wait'; d.card.name = 'Dolores'; d.home = lane.town.yaw('shop'); d.a.root.visible = true; d.a.root.scale.setScalar(1.5); d.put(top.x, g.counterTop, top.z, d.home); d.pos.y = g.counterTop; g.rename(d, 'Dolores') }
}
/** Perigee Lane: all the words, and what happens when you say them. */
export function story(g: Game, lane: Perigee) {
  const { ui, sound } = g, { town, cast: C } = lane, q: Quest = g.quest, { plunk, iris } = C.bench, { nino, dreel, vander, gerald, fenn, oort, dough } = C, pip = C.scooter.pip
  const say = g.say.bind(g), ask = g.ask.bind(g), run = async (ls: Line[]) => { for (const [n, s, m, f] of ls) { f?.(); await say(n, s, m) } }

  // ---------------------------------------------------------------- the bench
  const P = plunk.perf!, I = iris.perf!, soon = (p: typeof P, t: number, f: () => void) => () => p.after(t, f)
  const chat = bag<Line[]>([
    [[plunk, 'I asked for no salt. I like to cry my own.', 'proud'], [iris, 'He\u2019s joking. He can\u2019t cry. We checked.', 'sarcastic']],
    [[iris, 'There are four fries left. We\u2019re not talking about it.', 'suspicious', soon(P, 1.1, () => P.glance(() => C.bench.carton.position, 1.2))], [plunk, 'I\u2019m thinking about it, though. Loudly.', 'mischievous']],
    [[plunk, 'Do you think that planet knows it\u2019s wearing a ring?', 'amazement', () => P.look(plunk.pos.clone().add(V(14, 16, -40)), 2.2)], [iris, 'Nobody\u2019s told it. It seems happy.', 'happy']],
    [[iris, 'I blinked earlier. Missed the entire Saturday Club.', 'disappointed', soon(I, 0.9, () => I.blink(0.5))], [plunk, 'They\u2019ll be back. It\u2019s a roundabout.', 'delighted']],
    [[plunk, 'That\u2019s the third bath this week.', 'suspicious', () => P.look(() => iris.head(), 1.6)], [iris, 'Same bath.', 'disbelief'], [plunk, 'Same bath?', 'realisation'], [iris, 'He won\u2019t get out.', 'disbelief']],
    [[plunk, 'My mum says if I sit here any longer I\u2019ll count as furniture.', 'proud'], [iris, 'She\u2019s already had you valued.', 'smug', soon(P, 1.4, () => { P.do('laugh', { size: 0.8 }); P.feel('delighted', 1, 2.4) })]],
  ])
  let met = false
  g.person(plunk, 2.4, async () => {
    if (!met) {
      met = true; I.after(2.6, () => I.odd()); await say(plunk, 'Ham! Quick, settle something. If you dip a fry in a milkshake, is that soup?', 'excited'); await say(iris, 'He\u2019s been like this since breakfast.', 'bored')
      if ((await ask(iris, 'Go on, then. Is it soup?', ['It\u2019s soup.', 'It\u2019s a cry for help.'], 'sarcastic')) === 0) { P.do('pump'); await say(plunk, 'THANK you. Finally, somebody with vision.', 'delighted'); I.blink(0.55); await say(iris, 'One eye and I still saw that coming.', 'disbelief') } else { await say(iris, 'At last. A professional opinion.', 'smug'); I.after(1.0, () => I.odd()); await say(plunk, 'Soup can be both.', 'proud') }
      if (!q.met) { P.after(2.7, () => P.do('wave')); await say(plunk, 'Anyway, something beige just ran out of Saturnino\u2019s. It waved, so I waved back.', 'happy'); await say(iris, 'Nino\u2019s inside, shouting at a jar. You should probably look at that.', 'sarcastic') } return
    }
    if (lane.boxSeen && !flags.box) { flags.box = true; return run([[iris, 'He thinks if he can\u2019t see the box, you can\u2019t either.', 'sarcastic', soon(P, 0.7, () => { P.look(plunk.pos.clone().add(V(5, 4.5, 6)), 5); P.feel('innocent', 1.2) })], [plunk, 'What box?', 'forced', () => g.fx.sweat(plunk.a, -1, 1)], [iris, 'It has your name on it, Plunk.', 'disbelief'], [plunk, 'It\u2019s a popular name.', 'innocent']]) }
    if (q.done && !flags.after) { flags.after = true; return run([[plunk, 'You put Dolores in your BACKPACK? With your homework?', 'shocked'], [iris, 'That bread\u2019s had a better weekend than we have.', 'sarcastic'], [plunk, 'It\u2019s not too late. We could go up the steps.', 'excited'], [iris, '\u2026Let\u2019s not lose our heads.', 'concern']]) }
    if (q.met && !q.done && !flags.hint) { flags.hint = true; return run([[plunk, 'One bit went down to the lookout. Rolled, really. Very dignified.', 'happy'], [iris, 'I saw one on the swing by the playground. It was yelling at nobody to push harder.', 'intrigued']]) }
    await run(chat())
  }, iris)
  const flags: Record<string, boolean> = {}

  // ---------------------------------------------------------------- passers-by
  const dre = bag<Line[]>([
    [[dreel, 'I went in for milk. I have leeks, a candle, and a melon I don\u2019t remember meeting.', 'flat'], [dreel, 'No milk, no.', 'frown']],
    [[dreel, 'My third eye\u2019s been open since Tuesday. It wants to see how this ends.', 'flat']],
    [[dreel, 'They\u2019ve moved the bread aisle. At my age. With these ankles.', 'frown']],
    [[dreel, 'People say, \u201Cyou\u2019ve got your hands full.\u201D I say, \u201Cthat\u2019s what the bag is for.\u201D They never laugh.', 'flat'], [dreel, '\u2026You didn\u2019t laugh either. Fair enough.', 'flat']],
  ])
  g.person(dreel, 2.1, async () => { if (dreel.talkCount === 1) { await say(dreel, 'Evening, Ham. Or morning. It\u2019s space. Nobody ever sends a memo.', 'flat'); const k = await ask(dreel, 'You wouldn\u2019t happen to know what day it is?', ['It\u2019s Saturday.', 'What day do you want it to be?'], 'flat'); return say(dreel, k ? 'Yesterday, ideally. Before the leeks.' : 'Again?', k ? 'smile' : 'frown') } await run(dre()) })
  const van = bag<Line[]>([
    [[vander, 'He has ten feet, dear, and he wipes every one of them. More than I can say for the Oort woman.', 'smirk']],
    [[vander, 'Don\u2019t let him lick you. It isn\u2019t dangerous. He just keeps a list.', 'smile'], [gerald, 'Blorf.', 'smile']],
    [[vander, 'I don\u2019t walk, darling. I proceed.', 'smile']],
    [[vander, 'We did a show once. He came second in \u201CLongest\u201D and first in \u201CStill Going Past\u201D.', 'laugh']],
  ])
  g.person(vander, 2.1, async () => { if (vander.talkCount === 1) return run([[vander, 'Hammond! Stand up straight. Have you met Gerald? He\u2019s a pure-bred.', 'smile'], [vander, 'Of what, the papers were rather vague.', 'smirk']]); if (q.met && !q.done && !flags.vh) { flags.vh = true; return run([[vander, 'Runaway dough? Gerald pulled me all the way to the alley after something yeasty.', 'smile'], [vander, 'It went past the crates and round the back of the houses. I don\u2019t do round the back.', 'flat']]) } await run(van()) })
  g.spot({ id: 'gerald', kind: 'use', verb: 'Pat Gerald', r: 1.5, at: () => gerald.head().add(V(0, 0.35, 0)), act: async () => { gerald.pet = 3; g.diary.did('gerald'); g.player.play('reach', 1.6); sound.blip(75, 'sawtooth', gerald.pos); g.bark(gerald, choose(['BLORF!', 'blorf blorf blorf', 'hrrrnnk \u2665', '*all ten feet*']), 2.4); g.face(gerald.pos); await g.wait(0.9) } })
  const pi = bag<Line[]>([
    [[pip, 'I can go as far as the big lamp. That\u2019s the rule.', 'smile'], [pip, 'They\u2019re ALL big lamps. Don\u2019t tell my mum.', 'grin']],
    [[pip, 'I did a ticket for the bus. They made it into a plane.', 'frown'], [pip, 'It flew really well.', 'smile']],
    [[pip, 'This flag means I\u2019m important. Bigger flag, more important. That\u2019s science.', 'laugh']],
    [[pip, 'I\u2019ve been round nine hundred times. I started today.', 'grin']],
  ])
  g.person(pip, 2.2, async () => { if (pip.talkCount === 1) { await say(pip, 'HALT! Scooter police. Do you know how fast you were going?', 'laugh'); const k = await ask(pip, 'Be honest. I\u2019ve got a whistle at home.', ['Walking pace?', 'Too fast to live.'], 'smirk'); return say(pip, k ? '\u2026That\u2019s the coolest thing anyone\u2019s ever said. You\u2019re free to go.' : 'That\u2019s what they ALL say. Because they\u2019re all walking. Carry on.', k ? 'gasp' : 'flat') } if (q.met && !q.done && !flags.ph) { flags.ph = true; return run([[pip, 'I chased a suspect! Beige! Squishy! No scooter!', 'laugh'], [pip, 'It got on the swings and I\u2019m not allowed off the road, so it won.', 'frown']]) } await run(pi()) })
  const fe = bag<Line[]>([
    [[fenn, 'Three pencils, two spare pencils, and one pencil for emergencies.', 'smile'], [fenn, 'I hope I never have to use it.', 'flat']],
    [[fenn, 'If it comes early, I\u2019m ready. If it comes late, I\u2019m right.', 'smirk']],
    [[fenn, 'I wave at the Saturday Club every time. One of them always sticks their tongue out. We\u2019ve got a rapport.', 'smile']],
    [[fenn, 'That isn\u2019t my bus. My bus has fewer planes coming out of it.', 'smirk']],
    [[fenn, 'It smells of damp under here. That\u2019s me. I find it calming.', 'smile']],
  ])
  g.person(fenn, 2.1, async () => { if (fenn.talkCount === 1) { await say(fenn, 'My bus is at eight on Monday. That one\u2019s only the Saturday Club. They\u2019re on an outing.', 'smile'); const k = await ask(fenn, 'Are you early too?', ['It\u2019s Saturday, Fennimore.', 'I\u2019m the most early.'], 'oh'); return k ? run([[fenn, 'You can\u2019t be. I brought a cushion.', 'smirk']]) : run([[fenn, 'Is it?', 'oh'], [fenn, 'Then I\u2019m doing extremely well.', 'laugh']]) } await run(fe()) })
  g.spot({ id: 'oort', who: oort, kind: 'talk', verb: 'Mrs. Oort', r: 6.4, tall: true, at: () => oort.head().add(V(0, 0.45, 0)), act: () => g.converse(oort, async () => {
    const n = oort.talkCount; if (n === 1) return run([[oort, 'I wasn\u2019t watching. I happened to be facing you for twenty minutes.', 'smirk'], [oort, 'You\u2019ve grown. Sideways, mostly. It\u2019s the head.', 'grin']])
    if (q.met && !q.done && !flags.oh) { flags.oh = true; return run([[oort, 'Dough? Three lumps. One sad, one loud, one after my television.', 'smirk'], [oort, 'Not that I noticed.', 'flat']]) }
    await run(oo())
  }) })
  const oo = bag<Line[]>([
    [[oort, 'Number four\u2019s got a new door. Orange. In THIS economy.', 'gasp']], [[oort, 'That slug\u2019s dog went past at six, and at seven the rest of it did.', 'grin']], [[oort, 'You want to eat something. You\u2019re all eyes and no middle.', 'smile']], [[oort, 'I don\u2019t gossip. I archive.', 'smirk']],
  ])

  // ---------------------------------------------------------------- Nino, and the matter of Dolores
  const nin = bag<Line[]>([
    [[nino, 'Two arms for the dough, one for the counter, one for the feelings.', 'laugh']], [[nino, 'People say pizza is flat. I say: so is everything, if you stand far enough away.', 'smile']], [[nino, 'The sign outside? Actual size. Don\u2019t ask what we did with the first one.', 'grin']], [[nino, 'My great-grandmother opened this place with one oven and no gravity. You had to eat FAST.', 'laugh']],
  ])
  g.person(nino, 3.3, async () => {
    if (!q.met) {
      await run([[nino, 'Ham! Oh, thank the moons. Don\u2019t panic. I\u2019m panicking, so that\u2019s covered.', 'gasp'], [nino, 'My sourdough starter\u2019s gone. DOLORES. A hundred and forty years old! She came from Earth in a jar, inside my great-grandmother\u2019s coat.', 'frown'], [nino, 'I turned round for the salt. She split into three and left by the front door. The FRONT DOOR, Ham. Like a customer.', 'gasp']])
      const k = await ask(nino, 'You\u2019ll help me, won\u2019t you? You\u2019ve got the legs for it.', ['She\u2019s\u2026 bread?', 'Where would she go?'], 'wobble')
      if (k === 0) await say(nino, 'She is not bread. She is everything that happens BEFORE bread.', 'flat')
      await run([[nino, 'She likes a view, she likes a swing, and she likes her programmes. I\u2019ve spoiled her, I know it.', 'smile'], [nino, 'Talk her round and pop her in your bag. There\u2019s a slice in it for you.', 'laugh']]); q.met = true; return
    }
    if (q.done) return run(nin())
    if (q.found < 3) return say(nino, ['Any sign? A view, a swing, her programmes. She\u2019s a simple woman.', 'One bit! Look at her. That\u2019s the middle, that is. Two more, Ham, she\u2019s no good in instalments.', 'Two bits! She\u2019s nearly a personality again. One to go.'][q.found], q.found ? 'smile' : 'wobble')
    // the return
    const d = dough[0], top = town.at('counter').add(V(0, 0, 0)); await say(nino, 'You\u2019ve got her? All of her? Put her here. Gently. She bruises.', 'gasp'); d.card.name = 'Dolores'; d.home = town.yaw('shop'); g.player.play('bag', 0.8); await g.wait(0.5); g.player.carry = 0; d.a.root.visible = true; d.pos.copy(g.player.pos).setY(g.player.pos.y + 0.9); d.a.root.scale.setScalar(1.5); top.y = g.counterTop; await d.hopTo(top, 0.6, 0.5); sound.squelch(top)
    await run([[nino, 'Dolores! Look at the state of you. You\u2019ve got grass in you.', 'laugh'], [d, 'We\u2019ve got LIFE in us, Nino. We have seen the dark, we have been quite high up, and we know who did it with the lamp.', 'laugh'], [nino, '\u2026She\u2019s never going to settle now.', 'flat'], [nino, 'Here. One slice, on the house. Don\u2019t tell the house.', 'smile']])
    q.done = true; g.diary.did('dolores'); g.rename(d, 'Dolores'); g.reward(); await g.wait(2.2); await run([[d, 'Psst. You with the spikes. That round door at the end of the alley.', 'smirk'], [d, 'It hums. We hummed back, and it knew the second verse.', 'oh'], [nino, 'Ignore her. She\u2019s fermenting.', 'laugh']])
  })
  const [seer, flyer, fan] = dough
  const pack = async (d: typeof seer, i: number) => { d.talking = false; g.player.play('bag', 1.0); sound.boing(d.pos); await d.hopTo(g.player.pos.clone().add(V(0, 0.95, 0)), 0.55, 0.8); d.a.root.visible = false; d.state = 'gone'; q.bits[i] = true; q.found++; g.diary.did('dough ' + q.found); g.player.carry = q.found; g.player.a.squash.v -= 1.6; sound.squelch(); ui.star(q.found - 1); sound.star(); if (q.found === 1) await ui.note('One third of Dolores is in your backpack. It is warm, and it has opinions about your sandwich.'); else if (q.found === 2) await ui.note('Two thirds. They have started arguing about who is the front.'); else await ui.note('That\u2019s all of her. The backpack is humming a tune older than the station. Nino will want this.') }
  const early = async (d: typeof seer, s: string) => { await say(d, s, 'smile'); await ui.note('A lump of dough with a face. It seems to be having a lovely evening. It smells like Saturnino\u2019s.') }
  g.person(seer, 1.9, async () => { if (!q.met) return early(seer, 'Do you mind? I\u2019m having a thought.'); await say(seer, 'It\u2019s very big, isn\u2019t it. The outside.', 'oh'); const k = await ask(seer, 'I\u2019ve lived in a jar for a hundred and forty years. Nobody mentioned THIS.', ['It\u2019s mostly empty.', 'It\u2019s mostly far away.'], 'oh'); await run([[seer, k ? 'So\u2019s Nino, some mornings. We still get on.' : 'So\u2019s a jar. I managed.', 'smile'], [seer, 'All right. I\u2019ve seen it now. Is there a draught in that bag?', 'smirk']]); await pack(seer, 0) }, undefined, 'Lump of dough')
  let push = 0
  g.person(flyer, 2.6, async () => {
    if (!q.met) return early(flyer, 'HIGHER! Nobody\u2019s touched me yet, but I want it noted!')
    if (push === 0) await say(flyer, 'YOU! With the hands! Higher!', 'laugh')
    while (push < 3) { const k = await ask(flyer, ['I\u2019m not getting off till I\u2019ve seen over the hedge!', 'MORE! I can feel my crust!', 'ONE MORE! Give it some shoulder!'][push], ['Push', push ? 'You\u2019re bread.' : 'Nino\u2019s worried about you.'], 'laugh'); if (k === 1) { await say(flyer, push ? 'I\u2019m bread with a DREAM.' : 'Nino\u2019s worried about everything. PUSH!', 'grin'); continue } push++; g.player.play('reach', 0.7); town.swing.v += 1.3 + push * 0.55; sound.boing(flyer.pos); flyer.a.setMouth('laugh'); await g.wait(1.25) }
    await run([[flyer, 'I SAW OVER THE HEDGE!', 'gasp'], [flyer, 'There\u2019s another hedge.', 'flat'], [flyer, 'Right. I\u2019ve peaked. Bag me.', 'smile']]); await pack(flyer, 1)
  }, undefined, 'Loud dough')
  g.person(fan, 2.0, async () => { if (!q.met) return early(fan, 'Shh. It\u2019s starting.'); await say(fan, 'Shhh. It\u2019s the last five minutes of \u201CMoon Harbour\u201D.', 'flat'); const k = await ask(fan, 'Somebody pushed the Admiral. Was it the doctor, or the doctor\u2019s twin?', ['It was the lamp.', 'They\u2019re all clones.'], 'oh'); await run(k ? [[fan, 'Don\u2019t be silly, that was series two.', 'flat'], [fan, 'Wait. It\u2019s the LAMP. It\u2019s been in every scene!', 'gasp']] : [[fan, '\u2026The LAMP. It\u2019s been in every scene. Sitting there. Being lit.', 'gasp']]); await say(fan, 'Take me home. I can\u2019t sit through the adverts after that.', 'smile'); fan.still = false; await pack(fan, 2) }, undefined, 'Dough, watching TV')

  // ---------------------------------------------------------------- number six
  const { mum, dad, nib } = C
  const mu = bag<Line[]>([
    [[mum, 'You\u2019ve got grass on you. On a STATION, Hammond. I don\u2019t know how you find it.', 'smirk']],
    [[mum, 'The parcel tube\u2019s been burping all morning. If it says your name, don\u2019t answer.', 'flat'], [mum, 'Last time it wanted the sofa.', 'smile']],
    [[mum, 'Your window\u2019s been logging you in and out, you know. Through the hatch. At midnight.', 'smirk'], [mum, 'I\u2019m not cross. I\u2019m only saying the window tells me everything.', 'smile']],
    [[mum, 'Say hello to Mrs. Oort if you see her. She\u2019s seen you.', 'smile']],
    [[mum, 'It\u2019s stew. It was going to be soup, but it had ambitions.', 'grin']],
  ])
  const K = lane.kin
  g.person(mum, 1.9, async () => {
    if (mum.what === 'washing') return run([[mum, choose(['That\u2019s eleven socks and one of them\u2019s a glove.', 'If you\u2019ve got anything under that bed, this is its last chance. \u2026Not Norm.', 'Smell that. That\u2019s clean, that is. You won\u2019t have met.']), 'smile']])
    if (mum.what === 'telly') return run([[mum, 'I\u2019m not watching it.', 'flat'], [mum, 'He\u2019s about to open the door, though.', 'gasp']])
    if (mum.what === 'cook' && mum.talkCount > 1) return run([[mum, choose(['Don\u2019t lift the lid. It\u2019s shy.', 'Set the table, love. Four forks. Five if the stew\u2019s awake.', 'Ten minutes. Or a year. The recipe\u2019s from another planet.']), 'smile']])
    if (mum.talkCount === 1 && mum.what === 'door') { await say(mum, 'There you are! Coat? No coat. It\u2019s minus two hundred and seventy out there.', 'smile'); const k = await ask(mum, 'Well, not in HERE. But it\u2019s the principle.', ['I\u2019ve got a hoodie.', 'There\u2019s a dome, Mum.'], 'smirk'); return say(mum, k ? 'There\u2019s a dome until there isn\u2019t, Hammond.' : 'A hoodie. Against the void. All right, love. Back before the lights dim.', k ? 'flat' : 'laugh') }
    if (q.met && !q.done && !flags.mumdough) { flags.mumdough = true; return run([[mum, 'Nino\u2019s lost Dolores AGAIN? She was at our wedding.', 'gasp'], [mum, 'She caught the bouquet. We never got it back.', 'smile']]) }
    if (q.done && !flags.mumdone) { flags.mumdone = true; return run([[mum, 'Your bag smells of bread and it\u2019s singing.', 'flat'], [mum, 'I\u2019m so proud. Put it in the wash.', 'laugh']]) } await run(mu())
  })
  const da = bag<Line[]>([
    [[dad, 'I fixed the hatch in your room. It used to go \u201Cfssh\u201D. Now it goes \u201CfssSSSH\u201D.', 'smile'], [dad, 'You\u2019re welcome.', 'grin']],
    [[dad, 'See that ringed one, out the window? I\u2019ve been looking at it for nineteen years. Still not blinked.', 'smile']],
    [[dad, 'I\u2019m only having a small one. Then the other small one.', 'grin']],
    [[dad, 'Next door\u2019s gardening robot has watered the postbox again. I\u2019ve written a letter. I can\u2019t post it.', 'flat']],
  ])
  let told = 0
  g.person(dad, 1.9, async () => {
    if (K.telling) {
      const k = await ask(dad, choose(['Ah, Ham. You\u2019ve got young eyes. Have you seen my glasses?', 'Ham! Quick question. Glasses.']), ['They\u2019re on your head.', told ? 'Try the garden.' : 'Have you tried the fridge?'], 'flat'); K.telling = false
      if (k === 0) { K.tellHim(); return } told++; g.diary.did('fibbed'); await say(dad, told > 1 ? '\u2026I haven\u2019t got a garden. \u2026Have I?' : 'The FRIDGE. That\u2019s\u2026 do you know, I haven\u2019t. Not with my eyes shut.', 'gasp'); K.lost = false; K.wear('up'); K.later(0.8, () => K.inc.start('specs')); return
    }
    if (dad.what === 'fix') return run([[dad, choose(['Hold this. No. This. No, that\u2019s the floor.', 'It\u2019s only making the noise because it knows I\u2019m listening.']), 'flat']])
    if (dad.what === 'view') return run([[dad, 'That\u2019s the one. \u201CThe View\u201D. I took it from the window.', 'smile'], [dad, 'Now you can see it from the landing, as well.', 'grin']])
    if (dad.talkCount === 1 && dad.seated && nib.seated && nib.seat?.id === 'nib') return run([[dad, 'Sit down, sit down! There\u2019s a view AND potatoes.', 'laugh'], [nib, 'I licked yours.', 'grin'], [dad, 'She did. She was very thorough.', 'smile']]); await run(da())
  })
  const ni = bag<Line[]>([
    [[nib, 'I can hold my breath for a HUNDRED. Watch. \u2026I did it before you looked.', 'grin']], [[nib, 'When I\u2019m big I\u2019m going to be a bus.', 'smile'], [nib, 'Not drive one.', 'flat']], [[nib, 'I sit on three books, so I\u2019m clever from the bottom up.', 'grin']], [[nib, 'Your room smells like a sock that\u2019s got a secret.', 'laugh'], [nib, 'I haven\u2019t been in it. It TOLD me.', 'smirk']],
  ])
  g.person(nib, 1.7, async () => {
    if (K.caught) {
      K.caught = false; const k = await ask(nib, 'You didn\u2019t see ANYTHING.', ['Didn\u2019t see what?', 'Want a hand?'], 'flat'); if (k === 0) { await say(nib, 'EXACTLY. \u2026You\u2019re good at this.', 'grin'); K.later(0.6, () => K.inc.start('heist')); return }
      await say(nib, 'You do the arm. I\u2019ll do the EATING.', 'grin'); g.diary.did('accomplice'); K.team(); return
    }
    if (nib.what === 'bus') return run([[nib, choose(['You can\u2019t talk to the driver while the bus is MOVING.', 'Single or return? It\u2019s the same. It\u2019s a circle.', 'This is the number NIB. It goes everywhere there\u2019s a carpet.']), 'grin']])
    if (nib.what === 'den') { const k = await ask(nib, 'Password.', ['Bus.', 'Please?'], 'flat'); return run(k ? [[nib, 'That\u2019s Mum\u2019s password.', 'flat']] : [[nib, '\u2026Who TOLD you?', 'gasp'], [nib, 'You can come in. But only your legs.', 'smile']]) }
    if (nib.what === 'telly') return run([[nib, choose(['Shh. He\u2019s going to do the MOP.', 'I\u2019m not sitting too close. The telly\u2019s sitting too close to ME.']), 'flat']])
    await run(ni())
  })

  // ---------------------------------------------------------------- doors
  const doors: [string, string[]][] = [
    ['door1', []], ['door2', ['From the balcony above: \u201CI\u2019m UP HERE, love. I\u2019ve been up here the whole time.\u201D']], ['door3', ['\u201CIs it Dreel? Tell him we said milk. We said it slowly.\u201D', 'A small voice: \u201CMum says we\u2019re not in.\u201D']], ['door4', ['\u201CDo you like the door? Be honest. It\u2019s orange. I\u2019m having feelings about it.\u201D']],
    ['door5', ['Somebody inside is practising the tuba. It isn\u2019t a tuba.', 'The tuba apologises.']], ['door7', ['A voice from a long way up: \u201CPizza? \u2026Oh. It\u2019s only a person.\u201D', 'The big door has a small door in it. The small door says, \u201CWe\u2019re both busy.\u201D']], ['door8', ['The bell goes \u201Cbloop\u201D. Something in the sitting room goes \u201Cbloop\u201D back. You feel you\u2019ve been answered.', 'A sign on the door: \u201CPLEASE WIPE YOUR FEET, THEN FORGET ABOUT THEM.\u201D']],
  ]
  const peek = new Set(['door3', 'door5']) // the ones who open it, see it's you, and think again
  for (const [d, s] of doors) { let i = 0; const f = town.facing(d); g.spot({ id: d, kind: 'use', verb: 'Ring the bell', r: d === 'door2' ? 1.35 : 1.75, /* she's on the balcony right over it, and she'd always win */ first: d === 'door2', at: () => town.at(d).add(V(0, 2.0, 0)).addScaledVector(f, 0.3), act: async () => { g.face(town.at(d)); g.player.play('reach', 0.7); sound.bell(town.at(d)); if (d === 'door1') return lane.street.pal.call(() => g.wait(0.95)); await g.wait(0.95); const a = town.autos.get('front' + d.slice(4)); if (a && peek.has(d)) { a.hold = 0.75; await g.wait(1.05) } await ui.note(s[i++ % s.length]) } }) }

  // ---------------------------------------------------------------- things to poke
  const thing = (id: string, a: THREE.Vector3, verb: string, r: number, lines: string[], fx?: () => void | Promise<void>, kind = 'look') => { let i = 0; g.spot({ id, kind, verb, r, at: () => a, act: async () => { g.face(a); await fx?.(); await ui.note(lines[i++ % lines.length]) } }) }
  const up = (n: string, h: number) => town.at(n).add(V(0, h, 0))
  const mail: [string, string, string[]][] = [['mail1', 'Mailbox', ['Addressed to \u201CThe Occupier, or the thing that ate the Occupier\u201D.']], ['mail3', 'Mailbox', ['Four copies of the same catalogue: \u201CLADDERS FOR ZERO GRAVITY\u201D.']], ['mail6', 'Your mailbox', ['A postcard from Gran, two rings over: \u201CWish you were here. Then I wouldn\u2019t have to write.\u201D']], ['mail7', 'Mailbox', ['A strongly worded letter to the planet, asking it to turn its ring down.']], ['mail5', 'Mailbox', ['Something in here is purring. You close it respectfully.']], ['mail8', 'Mailbox', ['It\u2019s full of smaller mailboxes.']]]
  for (const [m, v, l] of mail) thing(m, up(m, 1.45), v, 1.35, l)
  thing('gnome', up('gnome', 0.85), 'Garden gnome', 1.3, ['He\u2019s fishing in the lawn. He has caught nothing for eleven years and has never once complained.', 'His little hat has a serial number.', 'You look away. You look back. He\u2019s fishing slightly to the left.'])
  thing('garden', up('garden', 1.3), 'Peculiar plants', 2.2, ['They lean towards you. Not for light. They just like company.', 'The label says \u201CDO NOT OVERWATER, UNDERWATER, OR MENTION WATER\u201D.'])
  thing('scooter', up('scooter', 1.45), 'Parked scooter', 1.5, ['There\u2019s a note taped to the seat: \u201CBack in 5 mins.\u201D The tape has gone yellow.'])
  thing('board', up('board', 0.7), 'Hoverboard', 1.5, ['It hovers about a centimetre. The box said \u201CUP TO THREE\u201D.'])
  thing('oven', up('oven', 1.75), 'Oven', 1.7, ['It\u2019s never been switched off. Nobody remembers if it can be.'])
  let song = 0; thing('jukebox', up('jukebox', 1.8), 'Jukebox', 1.9, ['Now playing: \u201CLow Orbit, High Hopes\u201D.', 'Now playing: \u201CSlow Dance at the Airlock\u201D.', 'Now playing: \u201CMoon Over the Car Park\u201D. An old favourite.'], () => { song = (song + 1) % 3; sound.tune = song; sound.clunk(town.at('jukebox')) }, 'use')
  thing('arcade', up('arcade', 2.0), 'Arcade machine', 1.7, ['METEOR DENTIST. You last four seconds. The high score belongs to \u201CMUM\u201D.', 'You brush a meteor. It bites you. GAME OVER.', 'High scores: MUM, MUM, MUM, GERALD.'], async () => { g.player.play('kick', 1); sound.arcade(town.at('arcade')); await g.wait(0.7) }, 'use')
  const cans: [string, string][] = [['Moon Mist', 'Tastes like licking a battery that went to art school.'], ['Diet Gravity', 'You feel lighter. Emotionally, mostly.'], ['Plain', 'The can is plain. The drink is plain. It\u2019s your favourite.'], ['Old Uncle Fizz', 'It tells you a story on the way down. The story has no ending.'], ['Grape-Adjacent', 'Somewhere nearby, there was a grape.']], can = bag(cans)
  for (const v of ['vend1', 'vend2']) g.spot({ id: v, kind: 'use', verb: 'Buy a drink', r: 1.6, at: () => up(v, 2.15), act: async () => { const [n, s] = can(); g.face(town.at(v)); g.player.play('reach', 0.9); sound.ding(town.at(v)); await g.wait(0.55); await lane.drink(v); await ui.note(`${n}. ${s}`); g.player.drop() } })
  g.spot({ id: 'hoop', kind: 'use', verb: 'Take a shot', r: 5.2, at: () => up('hoop', 0.75), act: async () => { const hit = await g.shoot(); if (hit) g.diary.did('hoop'); if (lane.street.pal.saw(hit ? 'hoop hit' : 'hoop miss')) return; await ui.note(hit ? choose(['Nothing but net! You look round. Nobody saw. Nobody EVER sees.', 'It goes in. You act like it always does.']) : choose(['It misses with tremendous confidence.', 'The rim says no. The rim says it quite loudly.', 'So close. In the sense that you were both on the same station.'])) } })
  g.spot({ id: 'swing', kind: 'use', verb: 'Push the swing', r: 1.9, on: () => q.bits[1] || flyer.state === 'gone', at: () => up('swing', -1.2), act: async () => { g.face(town.at('swing')); g.player.play('reach', 0.7); { const p = lane.street.pal; town.swing.v += p.pushable && town.swing.v < 0 ? -1.35 : 1.45 } sound.boing(town.at('swing')); await g.wait(0.45) } })
  let ch = 0; const tv = ['A weather report. It\u2019s space. It\u2019s going to keep being space.', 'A cookery programme. The chef and the soup have stopped speaking.', '\u201CMoon Harbour\u201D, the omnibus. The lamp is in every scene.', 'Static. It\u2019s quite good, actually. You watch two episodes.']; g.spot({ id: 'tv', kind: 'use', verb: 'Change the channel', r: 1.7, on: () => q.bits[2], at: () => up('tvscreen', 0.75), act: async () => { sound.clunk(town.at('tv')); await ui.note(tv[ch++ % tv.length]) } })
  g.spot({ id: 'hatch', kind: 'use', verb: 'Knock', r: 2.1, at: () => up('hatch', 2.75), act: async () => {
    g.face(town.at('hatch')); g.player.play('reach', 0.9); await g.wait(0.35); sound.clunk(town.at('hatch')); await g.wait(0.7)
    if (!q.done) return ui.note(choose(['MAINTENANCE ONLY. Something behind it is humming, very quietly, to itself.', 'Knock, knock. The humming stops. It waits for you to go away. It starts again.']))
    if (!q.hummed) { q.hummed = true; g.diary.did('hummed'); await ui.note('You hum the first verse of the thing Dolores was humming.'); sound.fanfare(); g.flicker(); await g.wait(1.7); await ui.note('From the other side, a little flat and very pleased, something hums the second.'); return } await ui.note('It knocks back. Twice, politely. Then the light above the door goes out, and comes on again, like a wink.')
  } })
  // ---------------------------------------------------------------- places to sit and look
  const seat = (id: string, n: string, side: number, verb: string, h: number, fwd = 0.02, view?: { yaw: number; pitch: number }) => g.spot({ id, kind: 'sit', verb, r: 1.7, at: () => { const y = town.yaw(n); return town.at(n).add(V(Math.cos(y) * side, 0.75, -Math.sin(y) * side)) }, act: () => { const y = town.yaw(n), p = town.at(n).add(V(Math.cos(y) * side, 0, -Math.sin(y) * side)).addScaledVector(town.facing(n), fwd); g.sit(p, y, h, view) } })
  seat('bench2', 'bench2', 0.45, 'Sit down', 0.5); seat('deckbench', 'deckbench', 0.55, 'Sit and look', 0.5, 0.02, { yaw: town.yaw('deckbench') + Math.PI, pitch: rad(2) }); seat('couch', 'couch', -0.42, 'Sink into the couch', 0.5, 0.24, { yaw: town.yaw('couch') - 0.72, pitch: rad(6) })
  // --- the stools at the counter
  for (const i of [0, 1, 2, 3]) { const s = lane.street.house.seats.get('stool' + i)!; g.spot({ id: 'counter' + i, kind: 'sit', verb: 'Sit at the counter', r: 1.05, on: () => !s.by, at: () => s.p.clone().add(V(0, 0.95, 0)), act: () => { g.sit(s.p.clone().setY(s.p.y + 0.70), s.yaw, 0.70) } }) }
  g.spot({ id: 'telescope', kind: 'look', verb: 'Telescope', r: 1.5, at: () => up('telescope', 1.75), act: () => { g.diary.did('telescope'); return g.lookThrough() } })
  // ---------------------------------------------------------------- the help
  const { crumb, sprout } = lane.robots, cr = bag<Line[]>([[[crumb, 'I have swept this square four thousand times. It gets a little sadder each time. So do I.', 'smile']], [[crumb, 'You have shoes. Shoes are how it starts.', 'smile']], [[crumb, 'There is a pizza place. Outside it there is a me. This is not a coincidence.', 'smile']]]), sp = bag<Line[]>([[[sprout, 'I talk to them. They don\u2019t answer. It\u2019s the best conversation I get.', 'smile']], [[sprout, 'That stripy one plays a note at night. Just the one. It\u2019s practising.', 'smile']], [[sprout, 'The leaf on my hat? No idea. It arrived. I\u2019m not going to be rude about it.', 'smile']]])
  g.person(crumb, 1.7, async () => { sound.beep(crumb.pos); crumb.a.happy = 1.2; await run(cr()) }); g.person(sprout, 1.7, async () => { sound.beep(sprout.pos); sprout.a.happy = 1.2; await run(sp()) })
}
