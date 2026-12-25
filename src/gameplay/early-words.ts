/**
 * What Early says, and when it would be true. His mother is the voice that tells the station what time it is. He has nine alarm clocks and has been on time three times.
 * Lines about things that happened are only ever picked because they happened.
 */
import type { Gesture } from '../acting/clips'
import type { Emotion } from '../acting/expressions'

export type Bit = [string, Emotion, Gesture?]
/** when: how much it's on his mind. 0: it isn't true, or not now */
export interface Topic { id: string; bits: Bit[]; when?: (k: Known) => number; /** for sitting down */ quiet?: boolean; /** once ever, not once in a while */ once?: boolean }
/** what he can know when he opens his mouth */
export interface Known { did: (what: string) => number; since: (what: string) => number; note: (what: string) => number; warm: number; outings: number; home: boolean; deck: boolean; wear: string; tin: number }

export const TOPICS: Topic[] = [
  // ---- on the move
  { id: 'thought', bits: [['If you run fast enough you can miss a thought.', 'proud'], ['\u2026I\u2019ve forgotten what I was going to say. See?', 'realisation']] },
  { id: 'wave', bits: [['Do you ever wave at the big planet?', 'curious', 'point'], ['It never waves back. I think it\u2019s shy.', 'concern']] },
  { id: 'clocks', bits: [['Guess how many alarm clocks I\u2019ve got.', 'mischievous'], ['Nine. They all go off at once and I sleep through the harmony.', 'proud']] },
  { id: 'lamps', bits: [['I counted the lamps. There\u2019s one more than yesterday.', 'suspicious'], ['Nobody\u2019s talking about it.', 'nervous', 'shrug']] },
  { id: 'dome', bits: [['What if the dome is a really clean window, and somebody\u2019s looking in?', 'realisation'], ['Look normal.', 'forced', 'wave']] },
  { id: 'joke', bits: [['I\u2019ve got a joke. How do you organise a party in space?', 'mischievous'], ['\u2026No, hang on. I\u2019ve started at the wrong end.', 'embarrassed', 'rubneck']] },
  { id: 'lace', bits: [['Do you know why it\u2019s always the LEFT shoe?', 'curious'], ['Iris tied the right one. In spring. It\u2019s a double knot.', 'innocent'], ['I haven\u2019t undone it. For, um. Science.', 'embarrassed', 'rubneck']], when: k => (k.outings > 1 ? 1.6 : 0.3), once: true },
  { id: 'stairs', bits: [['Whoever invented stairs had TWO shoes on.', 'irritated'], ['They\u2019re not DESIGNED for me.', 'irritated', 'exasperated']] },
  { id: 'pocket', bits: [['I\u2019ve got something in my pocket and I don\u2019t know what it is.', 'curious'], ['It\u2019s warm.', 'concern'], ['It\u2019s toast! IT\u2019S TOAST! Best day.', 'delighted', 'pump']] },
  { id: 'nib', bits: [['Your sister made me Assistant Bus.', 'proud'], ['I don\u2019t get to drive. I get to be the back.', 'proud', 'tada']] },
  { id: 'invent', bits: [['I\u2019ve had an idea for a shoe. Right?', 'excited', 'point'], ['It\u2019s ALREADY ON.', 'amazement', 'tada'], ['That\u2019s all I\u2019ve got so far.', 'relaxed']] },
  { id: 'smell', bits: [['Can you smell that?', 'suspicious'], ['That\u2019s either dinner or the moon.', 'intrigued', 'think']] },
  { id: 'steps', bits: [['It\u2019s four hundred and six steps from my door to your door.', 'proud'], ['Two hundred if you\u2019re late.', 'smug', 'shrug']], when: () => 1.2 },
  { id: 'shadow', bits: [['My shadow\u2019s got a longer neck than me.', 'suspicious', 'point'], ['It\u2019s showing off.', 'irritated']] },
  { id: 'faces', bits: [['Do you think houses know which one\u2019s theirs?', 'curious', 'think'], ['Ours looks at me like I\u2019m a letter for next door.', 'concern']] },
  { id: 'dreelbag', bits: [['I offered to carry Mr. Dreel\u2019s bag once.', 'innocent'], ['He said, \u201cYou\u2019d have it there before I\u2019d finished being tired.\u201d', 'proud'], ['I think that was a no.', 'confused', 'scratch']] },
  { id: 'fennlast', bits: [['Fennimore says the bus is never late, WE\u2019RE early.', 'amazement'], ['Nobody\u2019s ever said that to me before. I nearly cried.', 'affection']] },
  { id: 'fast', bits: [['Watch this. Watch. Are you watching?', 'excited', 'bounce'], ['\u2026I\u2019ve done it. You blinked.', 'smug']] },
  { id: 'gran', bits: [['Your gran waved at me from a postcard.', 'happy'], ['I waved back. It was in your letterbox. I wasn\u2019t reading it. I was AT it.', 'guilty', 'behind']] },
  { id: 'mumclock', bits: [['You know my mum\u2019s the clock? Like, for everybody?', 'innocent'], ['She does the time and then the time happens.', 'proud'], ['She\u2019s never been late. She was early for her own birthday.', 'nervous', 'rubneck']], when: k => (k.outings > 0 ? 1.4 : 0.6), once: true },
  { id: 'bestof', bits: [['Who do you think\u2019d win. A moon, or a really angry spoon.', 'curious', 'think'], ['\u2026Take your time. I\u2019ve got SPOON.', 'suspicious']] },
  // ---- because of something
  { id: 'pj', bits: [['Nobody\u2019s going to notice.', 'innocent'], ['Everybody\u2019s noticed.', 'nervous', 'lookaway']], when: k => (k.wear === 'pj' ? 5 : 0) },
  { id: 'gran jumper', bits: [['I like it. It looks like it\u2019s about to say something.', 'curious', 'tilt']], when: k => (k.wear === 'gran' ? 5 : 0) },
  { id: 'dolores', bits: [['I heard you put a whole BREAD in your bag. Alive.', 'amazement', 'thisbig'], ['I had a sandwich look at me once. It\u2019s not the same.', 'concern']], when: k => (k.did('dolores') ? 3 : 0), once: true },
  { id: 'towers', bits: [['You went in the TUBE? To the Towers?', 'amazement'], ['I\u2019m not allowed. It ate my shoe.', 'sad'], ['Did you see a shoe?', 'curious']], when: k => (k.did('towers') ? 3 : 0), once: true },
  { id: 'heardpizza', bits: [['Did a PIZZA fall over?', 'shocked'], ['Everybody\u2019s talking about it. I was putting a shoe on.', 'disappointed'], ['I\u2019m ALWAYS putting a shoe on.', 'irritated', 'stomp']], when: k => (k.note('saw pizza') > k.note('early saw pizza') && k.since('saw pizza') < 12 ? 4 : 0) },
  { id: 'caughtpizza', bits: [['Is it true you caught a pizza? With your HANDS?', 'amazement', 'thisbig'], ['Which hands?', 'curious']], when: k => (k.did('caught pizza') ? 2.4 : 0), once: true },
  { id: 'caughtmelon', bits: [['Mr. Dreel says you saved his melon.', 'proud'], ['He said it like this: \u201cMm.\u201d But he MEANT it.', 'delighted']], when: k => (k.did('caught melon') ? 2.4 : 0), once: true },
  { id: 'beatmum', bits: [['You beat your MUM? At BUMPER MOON?', 'shocked', 'recoil'], ['What did she DO?', 'nervous'], ['Did she go quiet? Mine goes quiet.', 'frightened']], when: k => (k.did('beat MUM') ? 3 : 0), once: true },
  { id: 'wetbiscuit', bits: [['You smell of biscuit.', 'suspicious'], ['I\u2019m not saying anything. I\u2019m just smelling it.', 'innocent', 'behind']], when: k => (k.did('biscuit') && k.since('biscuit') < 6 ? 2 : 0) },
  { id: 'telescope', bits: [['I looked through the telescope backwards once.', 'proud'], ['Everybody was REALLY far away. I missed you.', 'affection']], when: k => (k.did('telescope') ? 1.6 : 0.5) },
  // ---- they've been about a bit, the two of them
  { id: 'racetalk', bits: [['I\u2019m not still thinking about that race.', 'suspicious'], ['You are.', 'suspicious', 'point']], when: k => (k.note('beat early') ? 1.4 : 0) },
  { id: 'wontalk', bits: [['Do you remember when I won?', 'innocent'], ['I\u2019m only asking because I do.', 'smug', 'nails']], when: k => (k.note('early won') ? 1.4 : 0) },
  { id: 'rememberpizza', bits: [['Remember the pizza?', 'delighted'], ['I think about it when I\u2019m sad. Then I\u2019m hungry instead.', 'relaxed', 'bellyrub']], when: k => (k.note('early saw pizza') && k.since('early saw pizza') > 14 ? 1.6 : 0) },
  { id: 'rememberhide', bits: [['I found an even better place to hide.', 'mischievous'], ['I can\u2019t tell you. That\u2019s what\u2019s good about it.', 'smug', 'behind']], when: k => (k.note('found early') ? 1.4 : 0) },
  { id: 'warmday', bits: [['I had a dream you were on time and I was on time.', 'curious'], ['We just stood there. It was awful.', 'concern']], when: k => (k.outings > 1 ? 1.4 : 0) },

  // ---- sitting down, not going anywhere
  { id: 'q-count', quiet: true, bits: [['I count the windows when I can\u2019t sleep.', 'relaxed'], ['On the other stations. When one goes out I say goodnight to it.', 'affection'], ['Then I have to start again.', 'relaxed', 'halfshrug']] },
  { id: 'q-somebody', quiet: true, bits: [['Somebody over there\u2019s sitting on a bench.', 'curious', 'point'], ['Looking at us, going, \u201csomebody over there\u2019s sitting on a bench\u201d.', 'realisation']], when: k => (k.deck ? 1.6 : 0) },
  { id: 'q-toast', quiet: true, bits: [['Do you want the good half?', 'affection'], ['It\u2019s the one without the bite.', 'proud'], ['\u2026It\u2019s the one with the SMALLER bite.', 'guilty']] },
  { id: 'q-old', quiet: true, bits: [['What do you think we\u2019ll be like when we\u2019re old?', 'curious', 'think'], ['Like, thirteen.', 'amazement']] },
  { id: 'q-quiet', quiet: true, bits: [['You know when it\u2019s quiet and it\u2019s not weird?', 'relaxed'], ['This is that.', 'affection'], ['I\u2019ve ruined it.', 'realisation', 'facepalm']], when: k => (k.warm > 0.9 ? 1.6 : 0.8) },
  { id: 'q-bus', quiet: true, bits: [['If you got on the bus and never got off, would you be FROM the bus?', 'curious', 'think'], ['Fenn\u2019s from the bus. I\u2019ve decided.', 'smug']] },
  { id: 'q-comet', quiet: true, once: true, bits: [['Do you want to know a true thing?', 'nervous'], ['I saw a comet. Before ANYBODY. Because I\u2019d got up at the wrong time.', 'proud', 'point'], ['Everyone was asleep. It was only me and it.', 'amazement'], ['I was the first. Of everybody. I\u2019ve got it written down.', 'proud']], when: k => (k.deck || k.home ? 2.6 : 1.2) },
  { id: 'q-tin', quiet: true, once: true, bits: [['I\u2019ve got a tin. Of every time I\u2019ve been early.', 'embarrassed'], ['One: hatching. Two: the dentist. It was the wrong DAY, but I was there.', 'proud', 'count'], ['Three: the comet.', 'proud']], when: k => (k.note('told q-comet') ? 3 : 0) },
  { id: 'q-stars', quiet: true, bits: [['Which one\u2019s yours?', 'curious', 'point'], ['I bagsied that one. The one that isn\u2019t moving.', 'proud'], ['It\u2019s waiting for me.', 'relaxed']], when: k => (k.deck ? 1.8 : 0.5) },
  { id: 'q-ring', quiet: true, bits: [['Do you think the ring\u2019s ever been taken off?', 'curious'], ['Like at night. In a little dish.', 'innocent']], when: k => (k.deck ? 1.6 : 0) },
  { id: 'q-home', quiet: true, bits: [['Your house has got a noise it makes. Like it\u2019s pleased.', 'happy'], ['Ours ticks.', 'relaxed']], when: k => (k.home ? 2 : 0) },
  { id: 'q-nap', quiet: true, bits: [['I\u2019m not tired. My eyes are just having a sit down.', 'sleepy', 'yawn']] },
  { id: 'q-named', quiet: true, once: true, bits: [['You know why I\u2019m called Early?', 'innocent'], ['I hatched two weeks before I was meant to.', 'proud'], ['Mum says I used it all up.', 'embarrassed', 'rubneck']], when: k => (k.outings > 0 ? 2 : 1) },
]

/** what he says about something he's just seen happen, and what he says about it ever after */
export const EVENTS: Record<string, Bit[][]> = {
  pizza: [[['The PIZZA. Ham. The PIZZA.', 'delighted', 'thisbig'], ['It was up and then it was EVERYWHERE.', 'amazement']], [['How many was that? I counted eleven. I ran out of face.', 'amazement', 'count']]],
  melon: [[['That melon was FASTER than me.', 'shocked'], ['I\u2019m not embarrassed. I\u2019m INSPIRED.', 'proud', 'pump']], [['Do you think it knew where it was going?', 'curious'], ['It looked like it knew.', 'suspicious']]],
  gerald: [[['Did you see his LEGS? They all wanted different things!', 'delighted', 'flail']], [['I\u2019ve never been so glad to be over HERE.', 'relief']]],
  laundry: [[['Were those\u2026 PANTS?', 'shocked'], ['They flew like they\u2019d done it before.', 'amazement']], [['I\u2019m not saying they were Mrs. Oort\u2019s. I\u2019m not saying they WEREN\u2019T.', 'innocent', 'behind']]],
  nap: [[['He was asleep SITTING UP. That\u2019s a skill.', 'amazement'], ['I\u2019ve only done it running.', 'proud']]],
  joke: [[['What was the joke? I missed the front of it.', 'curious'], ['Was I in it?', 'suspicious']]],
  password: [[['What\u2019s the PASSWORD? Is there a password? Does everybody know it?', 'panicked', 'flail']]],
  mum: [[['BEDTIME BEAR.', 'stifling', 'stifle'], ['I\u2019ve got one. He\u2019s got a different name. It\u2019s also Bedtime Bear.', 'embarrassed']]],
  notyou: [[['That happens to me ALL the time.', 'concern'], ['I wave anyway. You\u2019d be amazed who it turns out to be.', 'happy', 'wave']]],
  litter: [[['He\u2019s got a leaflet on his back. Should we tell him?', 'mischievous'], ['No. Look at him. He\u2019s got a PURPOSE.', 'affection']]],
  ceiling: [[['Is that going to come down?', 'suspicious', 'point'], ['I\u2019m not standing there. YOU stand there.', 'nervous']]],
  doze: [[['Fenn fell asleep waiting. That\u2019s how good he is at waiting.', 'amazement']]],
  coming: [[['Hi.', 'innocent']]],
}
/** something you did while he was next to you */
export const YOURS: Record<string, Bit[][]> = {
  'hoop hit': [[['IN! It went IN! Did everybody SEE that?', 'delighted', 'pump'], ['\u2026Nobody saw it. I saw it. I\u2019ll tell them.', 'proud']], [['How do you DO that? Do you just MEAN it?', 'amazement']]],
  'hoop miss': [[['It WANTED to go in.', 'concern'], ['You could tell by its face.', 'innocent']], [['The hoop moved. I saw it move. That\u2019s cheating.', 'irritated', 'point']]],
  gnome: [[['He blinked.', 'frightened'], ['He BLINKED, Ham.', 'panicked', 'recoil']]],
  gerald: [[['Is it wet? Is he looking at me?', 'frightened', 'hide']]],
  garden: [[['That one\u2019s looking at you.', 'nervous'], ['Now it\u2019s looking at ME.', 'frightened']]],
  jukebox: [[['Oh, I LOVE this one! What is it?', 'delighted', 'bounce']]],
  arcade: [[['Your mum\u2019s got ALL the scores. I\u2019d be worried.', 'concern']]],
  telescope: [[['What can you see? Is it me?', 'curious'], ['Is it BEHIND me?', 'nervous']]],
  hatch: [[['Don\u2019t KNOCK. What if it\u2019s IN?', 'frightened', 'recoil']]],
  mail: [[['Is that allowed? Can you just look in one?', 'nervous'], ['\u2026What\u2019s it say?', 'curious']]],
  board: [[['It\u2019s HOVERING. A bit still counts.', 'amazement']]],
  tv: [[['Go back. No, back. Is that the lamp? GO BACK.', 'excited', 'point']]],
  dreel: [[['Is he all right? He sounds like a door.', 'concern']]],
  vander: [[['I stood up straight the WHOLE time. Did you see? I\u2019m exhausted.', 'exhausted']]],
  fenn: [[['When he says \u201cbus\u201d his ears go up.', 'affection']]],
  oort: [[['Did she say anything about me? She knows about the gutter.', 'nervous']]],
  nino: [[['He\u2019s got four arms and he\u2019s cross with ALL of them.', 'amazement']]],
  plunkiris: [[['Did I say anything weird?', 'nervous'], ['Before. When I was over there. Or ever.', 'embarrassed', 'rubneck']]],
}
/** how he turns up, depending on how it went last time */
export const HELLOS: { when: (k: Known, last: string) => boolean; bits: Bit[] }[] = [
  { when: k => k.outings === 0, bits: [['\u2026Hi. Sorry. Hi. I was asleep AND busy.', 'delighted', 'wave']] },
  { when: (_, l) => l === 'lost', bits: [['You went round a corner and there was no you.', 'concern'], ['I\u2019m not cross. I\u2019m only out of BREATH.', 'exhausted', 'pant']] },
  { when: (_, l) => l === 'tube', bits: [['You were AGES.', 'disappointed'], ['I counted. I lost count. I started again. Hi!', 'delighted', 'bigwave']] },
  { when: (_, l) => l === 'told', bits: [['You waited.', 'affection'], ['I mean. Hi.', 'embarrassed', 'rubneck']] },
  { when: (_, l) => l === 'beat', bits: [['I\u2019ve been PRACTISING.', 'suspicious'], ['In my room. It\u2019s a very small room. I\u2019m VERY good at the first bit.', 'proud', 'pump']] },
  { when: (_, l) => l === 'won', bits: [['It\u2019s me. The one who won.', 'smug', 'nails']] },
  { when: (_, l) => l === 'hid', bits: [['I\u2019ve been behind the door for ten minutes. Practising.', 'proud', 'wave']] },
]
export const HI: Bit[][] = [
  [['\u2026Hi. I\u2019m only two days late.', 'delighted', 'wave']], [['\u2026What did I miss? Don\u2019t tell me. Tell me.', 'excited', 'wave']], [['\u2026I came down the stairs so fast I met myself.', 'delighted', 'wave']], [['\u2026Your legs. Are so. Unfair.', 'exhausted', 'wave']], [['\u2026Hi. This is the same toast as yesterday.', 'delighted', 'wave']], [['\u2026Right. What are we doing? I\u2019m already late for it.', 'excited', 'bounce']],
]
/** the station's clock, who is also his mum */
export const TANNOY = {
  time: ['THE TIME IS NOW.', 'IT IS LATER THAN IT WAS. THANK YOU.', 'IT IS STILL SATURDAY. PLEASE DO NOT WRITE IN.', 'THE TIME IS EXACTLY WHAT YOU THINK IT IS, GIVE OR TAKE.', 'THIS IS THE HALF PAST. PLEASE STAND CLEAR OF THE HOUR.'],
  tea: ['WOULD EARLY PLEASE COME HOME. EARLY. YOU KNOW WHO YOU ARE.', 'THE TIME IS TEATIME. THIS MESSAGE IS FOR ONE PERSON.', 'LOST PROPERTY: ONE BOY. ONE SHOE. TEA\u2019S ON THE TABLE.', 'THE TIME IS TEN MINUTES AFTER YOU SAID YOU\u2019D BE HOME. BING BONG.'],
  back: ['THANK YOU. THAT WAS NEARLY PROMPT.', 'ONE BOY, RETURNED. THE TIME IS TEA.'],
}
/** it's always for him */
export const CAUGHT: Bit[][] = [
  [['\u2026That\u2019s my mum.', 'embarrassed', 'hide'], ['Everyone heard that. The BUS heard that.', 'embarrassed']], [['She said my name to SPACE.', 'embarrassed', 'facepalm']], [['It might be a different Early.', 'innocent'], ['\u2026It\u2019s not, is it.', 'disappointed']], [['She promised she\u2019d stop doing that.', 'embarrassed', 'rubneck']],
]
export const BYES: Bit[][] = [
  [['I\u2019ve got to go and be early for something!', 'panicked', 'bigwave']], [['Don\u2019t do anything good without me!', 'nervous', 'point'], ['Do it, but do it BADLY!', 'mischievous', 'bigwave']], [['Same time tomorrow? I\u2019ll be late. But the SAME late.', 'happy', 'bigwave']], [['That was a good one. That was one of the good ones.', 'affection'], ['BYE!', 'delighted', 'bigwave']], [['I left the toaster on.', 'realisation'], ['I left TWO toasters on.', 'panicked', 'bigwave']],
]
