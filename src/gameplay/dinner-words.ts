/** What's said at booth seven. Plunk is large, gentle and hungry. Iris gives things marks. Pip is official. Early thinks tables are wonderful. */
import type { Gesture } from '../acting/clips'
import type { Emotion } from '../acting/expressions'
import type { Thing } from '../render/things'
import type { DishId } from '../ui/carte'
import type { Friend } from './evening'

export type Voice = Friend | 'verbatim' | 'keith'
export type Say = [who: Voice, what: string, how?: Emotion, hands?: Gesture]
/** something to talk about, and what he can put into it */
export interface Topic { say: Say[]; ask?: string[]; then?: Say[][]; /** everybody's glass goes up */ toast?: boolean; /** and then the clock joins in */ clock?: boolean }
/** what's said after a mouthful: straight out, or once he's been asked something */
interface Bite { say?: Say[]; ask?: string[]; say2?: Say[][] }
export interface Served { /** what it looks like now, and after each mouthful */ states: Thing[]; tool: 'fork' | 'spoon' | 'chip' | null; /** how high up it the lid sits */ lid?: number; /** and how big a lid it takes */ dome?: number; face: Emotion; asked?: Say[]; ask?: string[]; then?: Say[][]; bites: (Bite | null)[] }

export const DISHES: Record<DishId, Served> = {
  margherita: {
    states: ['margherita', 'margherita2', 'margherita3', 'crumbs'], tool: 'fork', dome: 1.46, face: 'confused', asked: [['verbatim', 'This way up? Or the other way up?']], ask: ['This way up', 'The other way up'], then: [[['verbatim', 'Upside down. This way up. Noted.']], [['verbatim', 'The other way up is also upside down.'], ['verbatim', 'I have written it upside down.']]],
    bites: [{ say: [['early', 'What\u2019s it LIKE? Do you get the top first, or the bottom?', 'excited']], ask: ['The top', 'The bottom'], say2: [[['early', '\u2026Which one\u2019s THAT?', 'confused']], [['iris', 'He doesn\u2019t know. Look at his face.', 'smug']]] }, { say: [['plunk', 'You\u2019ve got cheese on your chin.', 'affection', 'point'], ['iris', 'That\u2019s where it goes. It\u2019s upside down.', 'neutral']] }, { say: [['pip', 'He FINISHED it.', 'amazement'], ['iris', 'Nine.', 'neutral'], ['pip', 'NINE?', 'disbelief'], ['iris', 'It had a good ending.', 'affection']] }],
  },
  melt: {
    states: ['melt', 'melt2', 'melt3', 'crumbs'], tool: 'fork', dome: 1.46, face: 'amazement', asked: [['verbatim', 'It is a crescent tonight.'], ['plunk', 'Can\u2019t he have a FULL one?', 'concern'], ['verbatim', 'On the fourteenth.']],
    bites: [{ say: [['pip', 'It\u2019s in TUNE.', 'proud']] }, { say: [['iris', 'It\u2019s on the wane.', 'neutral'], ['plunk', 'I\u2019m on the wane just LOOKING at it.', 'sad']] }, { say: [['early', 'It\u2019s GONE!', 'sad'], ['early', '\u2026There\u2019ll be a new one TOMORROW. They DO that.', 'delighted']] }],
  },
  soup: {
    states: ['soup', 'soup2', 'soup3', 'crumbs'], tool: 'spoon', face: 'curious', asked: [['verbatim', 'Which hour?']], ask: ['This one', 'The next one'], then: [[['verbatim', 'This one. Then you\u2019ll have to be quick. I shall wait for it to come round.']], [['verbatim', 'The next one. Then I shall wait.']]],
    bites: [{ say: [['plunk', 'It was RED.', 'shocked'], ['pip', 'It\u2019s gone mint o\u2019clock.', 'concentrating']] }, { say: [['early', 'Is blue a FLAVOUR?', 'curious'], ['iris', 'It\u2019s a time.', 'neutral']] }, { say: [['pip', 'What did it taste of?', 'curious']], ask: ['All of it', 'About ten past'], say2: [[['plunk', 'That\u2019s the best KIND.', 'affection']], [['iris', '\u2026He understands soup.', 'proud']]] }],
  },
  wobbler: {
    states: ['plate', 'plate', 'plate', 'crumbs'], tool: 'fork', face: 'nervous', asked: [['verbatim', 'Three. They would like to know who\u2019s asking.']], ask: ['Ham', 'A friend'], then: [[['verbatim', 'Ham. \u2026They have heard of ham.']], [['verbatim', 'That is what the last one said.']]],
    bites: [{ say: [['early', '\u2026Which one was THAT?', 'concern'], ['pip', 'The brave one.', 'sad']] }, { say: [['pip', 'GOT him!', 'proud']], ask: ['Let him go', 'Put him back'], say2: [[['pip', '\u2026You\u2019re SURE?', 'suspicious']], []] }, { say: [['plunk', 'He was the quiet one.', 'sad'], ['iris', 'He\u2019s quieter now.', 'neutral']] }],
  },
  horizon: {
    states: ['horizon', 'horizon', 'horizon', 'horizon'], tool: 'spoon', dome: 1.8, face: 'amazement', asked: [['verbatim', 'I am required to ask if you have told your family.']], ask: ['They know', 'Is it that big?'], then: [[['verbatim', 'Thank you. It helps us with the coats.']], [['verbatim', 'It is very small. That is what\u2019s wrong with it.']]],
    bites: [{ say: [['early', 'My glass is going to SEE it!', 'delighted'], ['iris', 'What does it taste of?', 'curious']], ask: ['Everything', 'I can\u2019t see the end'], say2: [[['plunk', 'Is there a bit that tastes of CHIPS?', 'excited']], [['iris', 'There isn\u2019t one. They checked.', 'neutral']]] }, { say: [['pip', 'It\u2019s BIGGER.', 'suspicious'], ['early', 'You\u2019re doing it BACKWARDS!', 'delighted']] }, { say: [['plunk', 'It\u2019s had his SPOON.', 'shocked'], ['iris', 'It\u2019s had better.', 'neutral']] }],
  },
  comet: {
    states: ['comet', 'comet2', 'comet3', 'comet3'], tool: null, lid: 0.30, face: 'delighted', asked: [['verbatim', 'It comes round every seventy-six minutes.'], ['iris', 'When was the last one?', 'curious'], ['verbatim', 'Seventy-six minutes ago. Nearly.']],
    bites: [{ say: [['plunk', 'Is he all right?', 'concern'], ['iris', 'It\u2019s gone behind his eyes. Give it a minute.', 'neutral']] }, { say: [['pip', '\u2026I was going to say ONE.', 'disappointed']] }, { say: [['iris', 'That\u2019s the noise it makes when it\u2019s gone.', 'exhausted'], ['early', 'It\u2019ll be BACK!', 'delighted', 'pump']] }],
  },
  lasagne: {
    states: ['lasagne', 'lasagne2', 'lasagne3', 'crumbs'], tool: 'fork', lid: 0.42, face: 'amazement', asked: [['verbatim', 'Which floor?']], ask: ['All of them', 'Just the top one'], then: [[['verbatim', 'All forty. Mind the lamps.']], [['verbatim', 'The others are holding it up.']]],
    bites: [{ say: [['pip', 'I can see his HAIR.', 'amazement', 'point'], ['early', 'HELLO, HAM\u2019S HAIR!', 'delighted', 'bigwave']] }, { say: [['iris', 'Which floor are you on?', 'curious']], ask: ['Nine', 'I\u2019ve met somebody'], say2: [[['plunk', 'Is there a VIEW?', 'curious'], ['iris', 'Of you.', 'smug'], ['plunk', 'Oh, that\u2019s NICE.', 'affection']], [['plunk', 'In the LASAGNE?', 'disbelief'], ['iris', 'There\u2019s always somebody on four.', 'neutral']]] }, { say: [['early', 'There he IS! He\u2019s been gone for AGES!', 'delighted', 'clap'], ['plunk', 'You look OLDER.', 'amazement']] }],
  },
  chips: {
    states: ['chips', 'chips1', 'chips0'], tool: 'chip', face: 'happy', asked: [['verbatim', 'Just chips. \u2026Nothing else.']],
    bites: [{ say: [['plunk', '\u2026', 'innocent'], ['iris', 'Nobody said anything, Plunk.', 'suspicious'], ['plunk', 'I was thinking it, though.', 'guilty']] }, { ask: ['Eat the last one', 'Offer it round'] }],
  },
  sundae: {
    states: ['sundae', 'sundae', 'sundae2', 'sundae3'], tool: 'spoon', face: 'confused', asked: [['verbatim', 'How big would you like the bang?']], ask: ['A little one', 'BIG'], then: [[['verbatim', 'They all start out little.']], [['verbatim', 'I shall let the ceiling know.']]],
    bites: [{ say: [['pip', 'This side\u2019s MINE. From here to the wafer.', 'proud', 'point'], ['iris', 'It\u2019s round, Pip.', 'neutral'], ['pip', 'It\u2019s ALL mine, then.', 'realisation']] }, { say: [['early', 'Do you think there was somebody at the FIRST one? Going \u201Cooh\u201D?', 'amazement'], ['iris', 'There was nobody. That\u2019s how there was room.', 'neutral']] }, { say: [['pip', 'How did it all FIT in there?', 'suspicious'], ['iris', 'It didn\u2019t. That\u2019s the whole point of it.', 'smug']] }],
  },
}
/** with only the two of them, there's nobody to disagree with */
export const TOPICS: Topic[] = [
  { say: [['pip', 'Would you rather have soup for hands, or hands for soup?', 'curious']], ask: ['Soup for hands', 'Hands for soup'], then: [[['iris', 'You couldn\u2019t wave.', 'neutral'], ['plunk', 'You could wave ONCE.', 'realisation'], ['pip', 'One vote for soup.', 'proud']], [['early', 'But they\u2019d be WARM!', 'delighted'], ['iris', 'They\u2019d wave at you. From the bowl.', 'neutral'], ['plunk', '\u2026I\u2019m not hungry any more.', 'uncomfortable'], ['pip', 'Write that DOWN. That\u2019s never happened.', 'shocked']]] },
  { say: [['plunk', 'Mum bought the house big, so I\u2019d grow into it.', 'relaxed'], ['iris', 'And have you?', 'curious'], ['plunk', 'I\u2019ve grown into the KITCHEN.', 'proud', 'bellyrub']] },
  { say: [['iris', 'Seven.', 'neutral'], ['pip', 'Seven what?', 'suspicious'], ['iris', 'The chair.', 'neutral'], ['early', 'What did I get?', 'excited'], ['iris', 'You\u2019re not finished.', 'affection'], ['early', 'I\u2019m not FINISHED!', 'delighted']], ask: ['What do I get?', 'What\u2019s a ten?'], then: [[['iris', 'Eight.', 'neutral'], ['plunk', 'Ham got an EIGHT?', 'amazement'], ['iris', 'He had nine. Then he asked.', 'smug']], [['iris', 'Don\u2019t know yet. I\u2019m saving it.', 'relaxed'], ['pip', 'She gave a moon nine once. It\u2019s been unbearable.', 'exhausted']]] },
  { say: [['early', 'Can I say something about tables?', 'excited'], ['iris', 'Can we stop you?', 'smug'], ['early', 'They\u2019re FLOORS. For DINNER.', 'amazement', 'thisbig'], ['plunk', '\u2026Oh, that\u2019s GOOD.', 'realisation'], ['iris', 'Six.', 'neutral']] },
  { say: [['pip', 'If it falls off your plate, it belongs to the table.', 'proud'], ['plunk', 'Who\u2019s the table?', 'curious'], ['pip', 'Me.', 'smug']], ask: ['Says who?', 'Fair enough'], then: [[['pip', 'Science.', 'proud'], ['iris', 'Science has never met you.', 'smug'], ['pip', 'It\u2019s HEARD of me.', 'proud', 'hips']], [['pip', 'See? HAM knows the law.', 'proud'], ['plunk', 'My elbow\u2019s off my plate.', 'nervous'], ['pip', 'I\u2019ll allow it.', 'relaxed']]] },
  { say: [['plunk', 'Are we going round them, or are they going round us?', 'curious'], ['iris', 'Yes.', 'neutral'], ['early', 'I\u2019ve been waving at that lady for two LAPS.', 'delighted', 'wave'], ['pip', 'That\u2019s a coat.', 'neutral'], ['early', 'She\u2019s very POLITE.', 'affection']] },
  { say: [['early', 'When we\u2019re OLD, can we still sit here?', 'curious'], ['plunk', 'It\u2019ll have gone round a LOT by then.', 'amazement'], ['pip', 'I\u2019ll be tall.', 'proud'], ['iris', '\u2026', 'affection']], ask: ['Booth seven. Always', 'We\u2019ll need a bigger booth'], then: [[['early', 'BOOTH SEVEN! For EVER!', 'delighted', 'pump']], [['plunk', 'I\u2019m going to need one on THURSDAY.', 'concern'], ['iris', 'To Thursday, then.', 'affection']]], toast: true },
]
export const TOPICS_LATE: Topic[] = [
  { say: [['early', 'Listen.', 'curious'], ['early', 'You can hear it going ROUND. When everybody stops.', 'amazement'], ['early', 'Is that what quiet IS?', 'curious']], ask: ['I think so', 'That\u2019s the fridge'], then: [[['early', 'It\u2019s NICE. We should get one.', 'delighted']], [['early', '\u2026Then I love the FRIDGE.', 'affection']]] },
  { say: [['early', 'I left my light on. At home.', 'relaxed'], ['early', 'So the house wouldn\u2019t be lonely.', 'affection']], ask: ['It\u2019s got your mum in it', 'That\u2019s kind'], then: [[['early', '\u2026Then NEITHER of them will be.', 'realisation']], [['early', 'You\u2019d do it for a HOUSE.', 'innocent'], ['early', 'You\u2019d definitely do it for me.', 'affection']]] },
  { say: [['early', 'What do you do, when it\u2019s been a good day and it\u2019s nearly over?', 'curious']], ask: ['Have pudding', 'Stay up a bit longer', 'Tell somebody'], then: [[['early', 'THAT\u2019S what it\u2019s for!', 'realisation'], ['early', 'I thought it was just for EATING.', 'delighted']], [['early', 'We\u2019re doing that NOW!', 'amazement'], ['early', 'It\u2019s WORKING!', 'delighted']], [['early', 'Ham?', 'relaxed'], ['early', 'It\u2019s been a good day.', 'affection']]] },
  { say: [['early', 'The lady with the baby\u2019s fallen asleep. So\u2019s the baby.', 'affection'], ['early', 'They came out so they could stay AWAKE.', 'realisation']], ask: ['Shh', 'Let them'], then: [[['early', 'I AM shh.', 'innocent']], [['early', 'I\u2019m looking after them. From here. They don\u2019t know.', 'proud']]] },
  { say: [['early', 'It\u2019s nearly teatime TOMORROW.', 'sleepy', 'yawn']], clock: true },
]
