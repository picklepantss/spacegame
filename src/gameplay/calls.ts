/**
 * Ringing people up, and being rung. What they say depends on where they are, what they're holding, and how recently you last did this.
 * Nobody here has ever rung anybody for a reason.
 */
import { choose } from '../core/math'
import type { Emotion } from '../acting/expressions'
import type { Line } from '../ui/yoohoo'
import type { World } from './letters'

export interface Ear extends World { /** close enough to just say it */ near: boolean; /** their own idea of where they are */ at: string; /** times he's rung them, this one included */ n: number; /** ask them round, or out. False if they can't */ come: () => boolean; /** a pizza, if there's one to be had */ pizza: () => boolean; hum: (secs: number) => void; tea: string; /** they've asked him to come somewhere, and he hasn't yet */ waiting: boolean }
type Script_ = (c: Line, w: Ear) => Promise<void>
const pick = <T>(...a: T[]) => choose(a)

export const CALLS: Record<string, Script_> = {
  async early(c, w) {
    if (w.early === 'door') { await c.say('I\u2019m OUTSIDE.', 'excited'); await c.say('I\u2019m ringing you BOTH ways. Did you get the other one?', 'proud'); await c.say('It\u2019s the DOOR one. Get the door one.', 'excited'); return }
    if (w.early === 'with') {
      if (w.near) { await c.say('HELLO?', 'excited'); await c.say('WHO IS IT?', 'curious'); const k = await c.ask('\u2026You sound really CLOSE.', ['It\u2019s Ham.', 'It\u2019s your mum.', 'Turn round.'], 'suspicious'); if (k === 0) { await c.say('HAM! I\u2019m with Ham NOW!', 'delighted'); await c.say('\u2026He\u2019s on his Yoohoo. I\u2019ll ring you back.', 'innocent') } else if (k === 1) { await c.say('I\u2019M NOT DOING ANYTHING.', 'panicked'); await c.say('Ham made me NOT do it.', 'guilty') } else { await c.say('WHY, WHAT\u2019S\u2014', 'shocked'); await c.say('Oh. It\u2019s you. You\u2019re WAVING at me. No you\u2019re not.', 'relief') } return }
      await c.say('WHERE ARE YOU?', 'panicked'); const k = await c.ask('I turned round and you\u2019d STOPPED.', ['Come to me.', 'Look up.'], 'concern'); await c.say(k ? 'I\u2019m looking UP. There\u2019s only SPACE.' : 'I\u2019m ALREADY RUNNING.', k ? 'curious' : 'excited'); return
    }
    if (w.early === 'own') { await c.say('Ham! I\u2019m OUT! I\u2019m by a THING!', 'delighted'); const k = await c.ask('It\u2019s round. It\u2019s got a lid. Where are you?', ['Come and find me.', 'Is it a bin?', 'Just checking.'], 'curious'); if (k === 0) { await c.say('DON\u2019T MOVE. Move a BIT. Don\u2019t move a LOT.', 'excited'); w.come() } else if (k === 1) { await c.say('\u2026', 'concentrating'); await c.say('It\u2019s being a bin NOW. It wasn\u2019t being one BEFORE.', 'suspicious') } else await c.say('OK! I\u2019m still by it!', 'happy'); return }
    if (w.early === 'tea') { await c.say('Mmf.', 'embarrassed'); await c.say('I\u2019m having my TEA. It\u2019s peas. I\u2019ve got forty left.', 'disappointed'); await c.say('Thirty-nine. \u2026I\u2019ll come out when it\u2019s none.', 'proud'); return }
    await c.say(w.n < 2 ? 'HELLO THIS IS EARLY I\u2019M HOLDING IT RIGHT.' : pick('HELLO. I was JUST looking at this.', 'It RANG! Ham, it RANG! It\u2019s YOU!', 'EARLY\u2019S HOUSE. Early\u2019s ROOM. EARLY.'), 'delighted')
    const k = await c.ask('What are we DOING?', [w.home ? 'Come round to mine!' : 'Come out!', 'Tell me something.', 'Nothing. Just ringing.'], 'excited')
    if (k === 0) { if (w.come()) { await c.say('YES. I\u2019ll be THERE before you\u2019ve\u2014', 'delighted'); await c.say('No I won\u2019t. Shoe. But SOON.', 'realisation') } else { await c.say('I CAN\u2019T. I\u2019ve got to look for something.', 'disappointed'); await c.say('I don\u2019t know what it IS yet. Ask me in a bit.', 'mischievous') } }
    else if (k === 1) { const s = pick<[string, Emotion][]>([['OK. So. If you hold this up to a shell\u2014', 'mischievous'], ['\u2014you can hear yourself saying \u201Chello? hello?\u201D', 'amazement']], [['My lampshade\u2019s got a face.', 'mischievous'], ['It\u2019s MY face. I drew it on. I FORGOT and I was SCARED.', 'embarrassed']], [['I timed my mum. She can say my name for eleven seconds.', 'proud'], ['On ONE breath. I\u2019m not even that long a name.', 'amazement']]); for (const [a, b] of s) await c.say(a, b) }
    else { await c.say('That\u2019s my FAVOURITE kind.', 'delighted'); await c.hold(2.6, '\u2026'); await c.say('\u2026', 'happy'); await c.hold(2.0, '\u2026'); await c.say('OK BYE.', 'happy') }
  },
  async mum(c, w) {
    if (w.near) { await c.say(pick('Ham. I\u2019m right here, love.', 'I can see your lips moving.', 'Hello, love. Turn round.'), 'smug'); await c.say('Put it away and use your face.', 'happy'); return }
    if (w.n > 4) { await c.say(`That\u2019s ${w.n} times today, love. Are you testing it, or me?`, 'suspicious') } else await c.say(w.n < 2 ? 'Hello? Is it an emergency? Is it a BISCUIT emergency?' : pick('Hello, love. What\u2019s broken?', 'Hello, love. Is it still attached?'), w.n < 2 ? 'concern' : 'happy')
    const k = await c.ask(`I\u2019m ${w.at}.`, ['What\u2019s for tea?', w.early === 'with' ? 'Can Early stay?' : 'What are you doing?', 'Nothing. Just ringing.'], 'neutral')
    if (k === 0) { await c.say('Stew.', 'happy'); await c.say(pick('Same as it smells like. It takes as long as it takes, and then an hour.', 'It\u2019s nearly ready. It\u2019s been nearly ready since you were born.'), 'proud') }
    else if (k === 1 && w.early === 'with') { await c.say('He\u2019s already asked me. He asked me on Thursday.', 'happy'); await c.say('He asked for all of them. All the Saturdays. I said yes, love. Go on.', 'delighted') }
    else if (k === 1) { await c.say('Something with my hands and something with my feet, and I\u2019m listening to Nib with my back.', 'proud'); await c.say('\u2026NIB. DOWN.', 'irritated'); await c.say('Not you, love.', 'happy') }
    else { await c.say('\u2026Oh.', 'shocked'); await c.say('Well. That\u2019s the nicest thing anybody\u2019s rung me about all week.', 'happy') }
  },
  async dad(c, w) {
    if (w.near) { await c.say('Hello? \u2026It\u2019s gone very echoey.', 'confused'); await c.say('Oh. Hello, Ham. It\u2019s you on here, look.', 'shocked'); return }
    await c.say(pick('Dad speaking.', 'Hello, this is Dad. You\u2019re through to Dad.', 'Hello? \u2026You rang me. What did I want?'), w.n < 2 ? 'confused' : 'happy')
    const k = await c.ask(`I\u2019m ${w.at}. I came in here for something.`, ['What was it?', 'Did you eat the sandwich?', 'Nice evening.'], 'concentrating')
    if (k === 0) { await c.say('It\u2019ll come to me.', 'concentrating'); await c.hold(2.2, 'Dad is thinking'); await c.say('It was THIS. I came in here to answer this.', 'realisation') } else if (k === 1) { await c.say('What sandwich?', 'innocent'); await c.say('\u2026It was a very good sandwich. Hypothetically.', 'guilty'); await c.say('This is a bad line. Kkkkrr. Regards, Dad.', 'forced') } else { await c.say('It is.', 'happy'); await c.say('It always is. I don\u2019t know how they do it.', 'relaxed') }
  },
  async nib(c, w) {
    await c.say(pick('beep.', 'HELLO THIS IS A GROWN-UP.', 'Dad\u2019s Yoohoo. Dad speaking. Dad is me.'), 'innocent'); if (w.near) { await c.say('I can see you. You can\u2019t see me. I\u2019m a grown-up.', 'smug'); return }
    const k = await c.ask('What do you WANT?', ['Give Dad his Yoohoo back.', 'Hello, Dad.', 'Where are you?'], 'suspicious')
    if (k === 0) { await c.say('He SWAPPED it. For a leaf.', 'proud'); await c.say('It was a really good leaf.', 'innocent') } else if (k === 1) { await c.say('Hello, son. I\u2019m doing a screw.', 'proud'); await c.say('You can stay up late. BYE.', 'mischievous') } else { await c.say('Somewhere you haven\u2019t LOOKED.', 'mischievous'); await c.say(`\u2026I\u2019m ${w.at}. Don\u2019t tell me.`, 'embarrassed') }
  },
  async plunk(c, w) {
    await c.hold(1.6, '*crunch*'); await c.say('Hello.', 'happy'); await c.say(w.n < 2 ? '\u2026This is a chip.' : '\u2026Chip again.', 'realisation'); await c.hold(1.4, '*fumble*'); await c.say('Hello.', 'happy'); if (w.waiting && !w.near) { await c.say('Are you here yet?', 'excited'); const k = await c.ask('I can\u2019t see you. I\u2019m on a stool.', ['Why do you need money?', 'On my way.'], 'nervous'); if (k === 0) { await c.say('I\u2019m not allowed to say.', 'guilty'); await c.say('It\u2019s me that\u2019s not allowing me.', 'proud') } else await c.say('Don\u2019t run. I wouldn\u2019t.', 'happy'); return } if (w.near) { await c.say('You\u2019re just there.', 'curious'); await c.say('Do you want one? It\u2019s the one I was talking to.', 'happy'); return }
    const k = await c.ask('Is it a long one? I\u2019ll sit down.', [w.home ? 'Come round to mine.' : 'You\u2019re always sitting.', 'What can you see?', 'Are there any left?'], 'curious')
    if (k === 0 && w.home) { if (w.come()) { await c.say('To your HOUSE?', 'amazement'); await c.say('\u2026With the sofa?', 'affection'); await c.say('We\u2019ll come now. We might be a while.', 'happy') } else { await c.say('We\u2019ve only just sat down.', 'disappointed'); await c.say('\u2026In the spring.', 'realisation') } } else if (k === 0) { await c.say('I know. I\u2019m ahead.', 'proud') } else if (k === 1) { await c.say('Iris.', 'happy'); await c.say(pick('Chips. The bus, thinking about it. Iris.', 'A man with a melon. The same man. Iris.'), 'relaxed'); await c.say('It\u2019s a good one, tonight.', 'happy') } else { await c.say('Any what?', 'innocent'); await c.hold(1.8, '*crunch*'); await c.say('No.', 'happy') }
  },
  async iris(c, w) {
    if (w.near) { await c.say('I can hear you twice.', 'smug'); await c.say('Neither of you is saying anything.', 'bored'); return }
    await c.say(pick('He\u2019s holding the chips, so you\u2019ve got me.', 'Hello, Ham. Speak up. He\u2019s chewing.'), 'relaxed'); const k = await c.ask('Is this about the thing?', ['What thing?', 'What\u2019s Plunk doing?', 'Yes. The thing.'], 'suspicious')
    if (k === 0) { await c.say('Good. That\u2019s what I\u2019d say as well.', 'smug') } else if (k === 1) { await c.say('He\u2019s found one shaped like his dad.', 'bored'); await c.say('He won\u2019t eat it. \u2026He\u2019s eaten it.', 'relaxed'); await c.say('He\u2019s sad now.', 'happy') } else { await c.say('\u2026There isn\u2019t a thing. I was seeing if you\u2019d say yes.', 'smug'); await c.say('I like you, Ham. You\u2019re terrible at this.', 'happy') }
  },
  async nino(c, w) {
    await c.say('SATURNINO\u2019S! WE ARE OPEN! WHO HAS DIED?', 'panicked'); const k = await c.ask('Nobody? THEN WHO IS HUNGRY?', ['One pizza, please.', w.dolores ? 'How\u2019s Dolores?' : 'Have you found her?', 'Wrong number.'], 'excited')
    if (k === 0) { await c.say('For eating in? For eating OUT? For emotional reasons?', 'curious'); if (w.pizza()) { await c.say('Presto is ALREADY out of the door.', 'proud'); await c.say('He has them ALL. If you hear shouting, stand under the shouting.', 'excited') } else await c.say('It is forty minutes. Or it is NOW, if you come and look at me while I do it.', 'happy') }
    else if (k === 1) { if (w.dolores) { await c.say('She has DOUBLED.', 'proud'); await c.say('I have told her about boundaries. She has told me about YEAST.', 'amazement') } else { await c.say(w.dough === 1 ? 'Almost ALL of her.' : 'I have looked in the oven. I have looked in the OTHER oven. I have looked in my HEART.', 'sad'); await c.say('She likes a VIEW. She likes a SWING. She likes her PROGRAMMES. Go!', 'proud') } }
    else { await c.say('There is no wrong number.', 'happy'); await c.say('There is only people who don\u2019t know they want pizza YET.', 'proud') }
  },
  async dreel(c, w) {
    await c.say('Good evening. Mr. Dreel. I\u2019m walking.', 'neutral'); if (w.near) { await c.say('Ah. Towards you, it turns out. How modern.', 'shocked'); return } await c.say('Can you hear me walking?', 'curious')
    const k = await c.ask('That was a kerb.', ['Is your melon all right?', 'Where are you going?', 'I can hear it.'], 'proud'); if (k === 0) { await c.say('It\u2019s in the bag. It\u2019s listening.', 'mischievous'); await c.say('It\u2019s had quite enough excitement for something with no arms.', 'concern') } else if (k === 1) { await c.say('To the end, and then back.', 'relaxed'); await c.say('I tried going back first once. I was never so lost.', 'realisation') } else { await c.say('It\u2019s a good stretch, this. Lovely acoustics.', 'delighted') }
  },
  async vander(c, w) {
    await c.say('Who gave you this number?', 'suspicious'); await c.say('\u2026Your mother. Naturally.', 'disappointed'); if (w.near) { await c.say('You are standing THERE, Hammond.', 'irritated'); return }
    const k = await c.ask('Well? Gerald is waiting.', ['May I speak to Gerald?', 'Sorry, wrong number.', 'Lovely evening.'], 'bored'); if (k === 0) { await c.say('\u2026', 'shocked'); await c.say('One moment.', 'happy'); await c.hold(2.6, '*breathing*'); await c.say('*lick*'); await c.say('He says you\u2019re to keep off the verge.', 'smug') } else if (k === 1) { await c.say('It certainly is.', 'smug') } else { await c.say('Is it? I hadn\u2019t been told.', 'curious'); await c.say('\u2026It is, isn\u2019t it.', 'happy') }
  },
  async gran(c, w) {
    await c.say(w.n < 2 ? 'HELLO? IS IT ON? I\u2019M HOLDING IT UP TO THE WINDOW SO YOU CAN SEE.' : 'HELLO? IT\u2019S STILL ON FROM LAST TIME. I\u2019VE BEEN VERY QUIET.', 'excited')
    const k = await c.ask('WHICH ONE ARE YOU?', ['It\u2019s Ham, Gran.', 'Thank you for the jumper.', 'You don\u2019t have to shout.'], 'curious')
    if (k === 0) { await c.say('HAM! YOU\u2019VE GOT YOUR GRANDAD\u2019S VOICE. HE WANTS IT BACK.', 'delighted'); await c.say('ARE YOU EATING? DON\u2019T TELL ME WHAT. JUST CHEW.', 'happy') } else if (k === 1) { await c.say('WHICH ONE? THERE\u2019S ANOTHER ONE COMING.', 'delighted'); await c.say('I\u2019VE RUN OUT OF CAT, SO IT\u2019S MOSTLY CURTAIN.', 'proud') } else { await c.say('IT\u2019S A LONG WAY, DEAR. I WANT IT TO GET THERE.', 'proud') }
    await c.say('I\u2019LL SAY GOODBYE NOW. IT TAKES ME A WHILE TO FIND THE\u2014', 'happy')
  },
  async lane(c, w) {
    await c.say('Welcome to the Perigee Lane Office. Your call is important to somebody.'); const k = await c.ask('Please choose from the following doors.', ['Doors', 'Other doors', 'A person'])
    if (k === 0) { await c.say('Thank you. All doors are currently doors.') } else if (k === 1) { await c.say('You have chosen: OTHER doors.'); await c.say('We don\u2019t talk about the other doors.') }
    else { await c.say('All of our person is busy.'); await c.say('You are number TWO in the queue.'); w.hum(4.6); await c.hold(4.8, '\u266A \u266A \u266A'); await c.say('You are still number two in the queue. Number one is also you.'); await c.say('It is Saturday. Goodbye.') }
  },
}

/** and the other way round */
export interface Ring { id: string; who: string; when: (w: World) => boolean; again?: number; run: Script_ }
export const RINGS: Ring[] = [
  { id: 'fridge', who: 'nib', when: w => !w.home && w.D.mins > 9 && w.out > 3, async run(c) {
    await c.say('Hello, sir. Is your fridge running?', 'forced'); const k = await c.ask('This is the FRIDGE company.', ['Yes, it is.', 'Hello, Nib.', 'No, it\u2019s having a sit down.'], 'mischievous')
    if (k === 0) { await c.say('It says can it STOP. It\u2019s really tired.', 'delighted'); await c.say('hahahahaHAHA. MUM. MUM. I DID IT TO HIM.', 'delighted') } else if (k === 1) { await c.say('\u2026No. Nib is in BED. She\u2019s got a bad leg. In her tummy.', 'innocent') } else { await c.say('\u2026', 'confused'); await c.say('That\u2019s not what you SAY.', 'irritated'); await c.say('\u2026Is it, though? Is it sitting down? I\u2019m going to look.', 'curious') } } },
  { id: 'early window', who: 'early', when: w => !w.home && w.early === 'in' && w.D.times('early outing') + w.B.times('early outing') > 0 && w.D.mins > 15, again: 45, async run(c, w) {
    await c.say('HAM. Are you near a window?', 'mischievous'); const k = await c.ask('ANY window?', ['Yes.', 'No, I\u2019m outside.', 'Why?'], 'excited'); await c.say(k === 0 ? 'GO TO A DIFFERENT ONE.' : k === 1 ? 'That\u2019s like ALL of it being window.' : 'I don\u2019t know! I\u2019ve just never ASKED anybody!', k === 1 ? 'amazement' : 'excited')
    const j = await c.ask('Can I come out?', ['YES.', 'In a bit.'], 'innocent'); if (j === 0) { await c.say(w.come() ? 'I\u2019m ALREADY on the STAIRS.' : 'OK! When my mum\u2019s finished LOOKING at me!', 'delighted') } else await c.say('OK. I\u2019ll be ready from NOW.', 'proud') } },
  { id: 'mum warm', who: 'mum', when: w => (w.far || w.out > 15) && w.D.mins > 18, again: 40, async run(c, w) {
    await c.say('Hello, love. Don\u2019t tell me where you are.', 'forced'); const k = await c.ask(w.far ? '\u2026It\u2019s high up, isn\u2019t it.' : 'Are you warm?', w.far ? ['A bit.', 'No.', 'You can see our house!'] : ['Yes, Mum.', 'Medium.', 'Define warm.'], 'concern')
    if (w.far) await c.say(k === 0 ? '\u201CA bit\u201D is how high your father was. With the ladder.' : k === 1 ? 'I can hear the height in your voice.' : 'Can you? \u2026Is the light on? I left it on for you.', k === 2 ? 'happy' : 'concern'); else await c.say(k === 0 ? 'Good. Good. I\u2019m not worried. I\u2019m just ringing round.' : k === 1 ? 'Medium\u2019s not a temperature, it\u2019s a jumper.' : 'Warm is when I stop asking.', 'happy'); await c.say('Back before you\u2019re hungry. Love you. How do I put this\u2014', 'happy') } },
  { id: 'gran sat', who: 'gran', when: w => w.D.mins > 21, async run(c) {
    await c.say('HELLO? OH! IT\u2019S YOU! I\u2019VE SAT ON IT AND IT\u2019S YOU!', 'delighted'); const k = await c.ask('WERE YOU BUSY?', ['Never.', 'I\u2019m having an adventure.'], 'curious'); await c.say(k ? 'IS THAT THE ONE WITH THE LONG NECK?' : 'THAT\u2019S THE SPIRIT. ME TOO. SINCE NINETEEN-EIGHTY.', 'happy'); await c.say('I\u2019M GOING TO SIT BACK DOWN NOW. SO I MIGHT RING YOU AGAIN.', 'happy') } },
  { id: 'nino job', who: 'nino', when: w => w.D.times('caught pizza') > 0 && !w.home && w.D.since('caught pizza') > 5, async run(c) {
    await c.say('You! With the ARMS!', 'excited'); const k = await c.ask('What is the most pizzas you have ever held?', ['One.', 'Ten.', 'I don\u2019t like to say.'], 'curious'); await c.say(k === 0 ? 'HONEST. I can work with honest.' : k === 1 ? 'A LIAR. I can work with a liar.' : 'MYSTERIOUS. I will tell Presto. He will be SICK.', 'proud'); await c.say('No more questions. I have burnt something.', 'realisation') } },
]
