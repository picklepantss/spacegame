# Saturday

The plan for [A LIFE OF YOUR OWN](A_LIFE_OF_YOUR_OWN.md), and how far it has got. The direction is the why; this is the what, in what order, and what we decided along the way.

> One ordinary Saturday, from Ham's bed to Ham's bed, in which nothing has to happen and something always does.

## What we already have, honestly

| | Good | Missing |
| --- | --- | --- |
| **Number six** | Every room exists, joined up, walkable, warm, seen from the street | Furniture is mostly scenery. Touching something gives you one line of text. The kitchen has a normal fridge and a normal washing machine in it, which is exactly what the direction asks us not to do |
| **Family** | Mum, Dad and Nib have faces, voices, moods and opinions | Mum has two places she can be. Dad and Nib have never left the table. Nobody can use the stairs except Ham |
| **Friends** | Early has a house, a temperament, a memory of races won, and follows you like a person | He's a visitor, not a companion. He can't come in, sit down with you, suggest something, or do anything because of what happened earlier |
| **People with an evening of their own** | `Resident`, `Nav`, `Incidents`, `Notice`, `Bonds`, `Director`. All reusable, all proven in Meridian Towers or on the lane | They have never been used indoors at number six |
| **Time** | Nothing | It has been the same minute of the same evening since the start |
| **Memory** | Who likes whom, and counts of small events | Nothing about Ham: where he is, what he's wearing, what he's found, what he's done today |

## Five decisions

**The sky never changes. The station does.** Morning is not a blue sky; it is the lamps going from amber to a clear warm white, shutters winding open one house at a time, slippers, the smell of the bakery vent. Late night is most lamps at half, windows going out in the order people go to bed. Space is black at breakfast and black at midnight, and nobody on the lane finds that odd.

**Meridian Towers is on the other shift.** It's a residential megacomplex: half of it works nights. The towers keep their own hours, nine behind the lane's, so it is always late there when it's daytime here, and Zib is always up past bedtime. The late-night mood stays exactly as it is, and becomes a fact about the world instead of a contradiction.

**A room is not a menu.** If every object in the bedroom had its own button, the bedroom would be a list. Things that *do* something get a prompt: bed, window, computer, console, wardrobe, fridge, television. Things that are just nice to look at are looked at, and speak up only when you stop in front of them. Two prompts never compete.

**No hearts, no meters, no points.** You can tell Early is your friend because he knows which stair creaks.

**The phone only rings when something happened.** Messages come from the simulation, not a timer. If nothing has happened, it is quiet, and quiet is allowed.

## The people under the plan

**Early** is the one friend we finish first. He already has the most to build on, he lives across the lane, he is already THE LOUD ONE, and he's a good test: if a companion who runs ahead, forgets why, and comes back with a different idea feels like a person rather than a pet, the quieter ones will be easy.

**Norm** is new. There is something living under Ham's bed. It's very polite. Nobody has told Mum. (Mum knows.)

**Elbow** is the kitchen arm. Every home on the lane has one; it came with the ceiling. It stirs, it drums its fingers, it guards the biscuits.

## Milestones

Each one is playable, tested, and put on the website before the next begins.

### 1. A home you can touch
Ham's room and the family rooms, rebuilt around things you do.
- Wake up in bed. Lie on it, look at the ceiling. Something underneath says good morning.
- The window: lean on the sill and watch the lane, with whatever is really happening out there.
- The console: a real game, **Bumper Moon**, on the bedroom set. Built for two from the start, because friends are coming.
- The computer, and the homework: *What I Did On Saturday*, which writes itself from what you actually did.
- The wardrobe. Pyjamas are allowed outside. People will mention it.
- Comics, posters, photographs of the family that are really of the family, a shelf that fills up with what you bring home, and somewhere secret.
- A kitchen from this civilisation: a fridge that goes round, a wash that floats, and Elbow.
- A television with programmes on it.
- One saved diary underneath all of it.

### 2. Everybody lives here
Mum, Dad and Nib become residents with the run of the house, stairs included. Morning, middle of the day, evening. They cook, lose things, sit down, argue about the television, call from other rooms, and notice you: coming in, going out, up late, in pyjamas, eating the last one. Situations already happening when you come downstairs.

### 3. Early, properly
Someone to spend a day with. Walks beside, ahead, behind; stops for things; has ideas and reasons to go home; sits next to you; talks about what happened, not what's scripted; plays Bumper Moon badly and proudly. Remembers.

### 4. HAM! IT'S YOUR FRIEND!
Friends knock. Mum shouts. Let them in, make them wait, go out, or pretend to be asleep. Once they're in, they behave like themselves. And the **Yoohoo**: a fat, buttony, two-tone gadget with an aerial, which rings when there's something to say.

### 5. The day goes round
Morning to late night on the lane: lights, shutters, shops, who's about. Bed ends the day and the next one remembers it. Saving everything worth saving.

### 6. More doors
Fenn, Plunk and Iris as friends to visit and be visited by; the insides of other homes; Meridian Towers joins in; more Saturdays.

## Ready for a small brain, later

Everybody's state is plain data: a profile, a temperament, memories, relationships, what they're doing, what they've noticed. Anything that chooses what to say or do goes through one place that is handed that data and hands back a choice. Today that place is hand-written rules. One day it might be a small model running on the player's own device. The game never needs it, and never calls anybody else's server.

## Where it has got to

**1. A home you can touch: done.** You wake up in number six, in your pyjamas, because the clock says so and then because Mum does.

- *Bedroom:* the bed (lie down, five more minutes), the window, the shelf that fills up with what you've done, the posters, the comic, the wardrobe (hoodie, pyjamas, the jumper), the computer with "What I Did On Saturday" that writes itself out of what you really did, Bumper Moon with four opponents in order of difficulty (Nib, Dad, Early, Mum), and Norm.
- *Downstairs:* the television with its five programmes and one lot of static, the washing, the fridge with its going-round shelves, cereal, a seat at the table with the family, the biscuit jar, and Elbow, who guards it.
- *Landing:* the photographs. They are photographs of the actual characters.
- *Saving:* one save, in the browser. "Carry on" on the title, "Start Saturday over" in the pause menu.
- *Where the code is:* `src/home/` (one file per thing), `src/life/diary.ts` (what has happened, and the save), `art/homely.py` (the small objects), `art/player.py` (Ham's other clothes).

*Checked by walking a grid over every floor of the house, facing eight ways, and listing what can be used from where: everything can.*

**2. Everybody lives here: done.** Mum, Dad and Nib have the run of the house, stairs included, and get on with their Saturday whether you're there or not.

- *What they do:* eat together, cook, make tea, watch the television, carry the washing up to your room ("Knock knock. I'm coming in. …I'm in."), mend something and have one bit left over, straighten a painting of nothing, stand at the window, play in the den under the stairs, and drive a bus. You can get on the bus: walk behind it.
- *What goes wrong:* Dad loses his glasses, which are on his head, and you can tell him, or suggest the fridge. Nib goes after the biscuits, and Elbow, and you can look the other way or help. There is a war about the television, and choosing a programme ends it. Somebody ate the last sandwich, and there is an inquest, and it was you.
- *Noticing you:* coming down late, going out, coming back smelling of pizza, wearing slippers in front of Mrs. Vandersloop, hanging about. They talk about what you really did, to each other, when they think you can't hear.
- *Being a house:* people go round each other, wait at the top of the stairs, bump along the sofa to get out, and don't talk through walls. The street's own incidents wait until you're somewhere you could see them.
- *The camera* leans round Ham's head when somebody's talking, doesn't turn away in the middle of a sentence, and glances round if you're standing still and somebody comes in to see you. Touch anything and it stops.
- *Where the code is:* `src/home/household.ts` (the house and the three of them), `src/home/family-day.ts` (everything they might do or say), `src/life/resident.ts` (shared with Meridian Towers).

*Checked by letting the family live for about ten simulated minutes, with Ham wandering through every room and up and down the stairs: nobody stuck, nobody jumping, nobody lost.*

**3. Early, properly: done.** Go near number one, or knock on it, and he comes out. Then he's with you for six or seven minutes, which is a long time when you're Early.

- *Walking with you:* beside you mostly, then ahead to see what's there, then behind because of something. He looks where you look, waits at corners, sits down when you sit down, and goes through doors with you, stairs and all. On a phone held upright he walks a bit further forward, so he's still in the picture.
- *His ideas:* a race, the floor being space, a go on the swing, hide and seek, the drinks machine that owes him, a stool at Nino's that goes round, the lookout, the old sofa in the alley, ringing a doorbell and *running*. They're invitations: go along with it, or wander off, and he'll have another one.
- *At your house:* he takes his shoe off (the one he's wearing), says hello to everybody by the wrong name, opens the fridge, tests the bed, finds the baby photograph, meets Norm, and plays Bumper Moon with you. Best of a hundred.
- *What he says:* because of what happened. If the pizza fell he saw it, or he missed it and is furious. Who won, what you're wearing, who you beat, how long you were gone.
- *What he doesn't say:* there's one thing he's worried about. He'll tell you once, sitting down, if it's quiet.
- *Going home:* his mum is the voice that tells the station the time, and when it's time, everybody hears about it. Some evenings he comes out without you, and is very proud if you find him.
- *Not a pet, not a menu:* no friendship bar, no follow button. Save and come back in the middle and he's still there, slightly put out. He can't go in the tube, not since the shoe, so he waits for you.
- *Where the code is:* `src/life/companion.ts` (how anybody walks with anybody, ready for the next friend), `src/gameplay/early-day.ts` and `early-words.ts` (Early), `src/home/early-in.ts` (Early in your house).

*Checked by leaving the two of them out for whole evenings: two full outings and several visits to the house, nobody stuck, nobody lost on the stairs, no errors. Also calling for him, closing the game half way through and coming back, and going to the Towers without him.*

**4. HAM! IT'S YOUR FRIEND!: done.** People come to your door, and they're not all Early.

- *The doorbell:* somebody rings, Mum shouts up ("THE LOUD ONE!"), and what happens next is up to you: let them in, go out with them, ask them to wait, or say not today. Leave it, and they try again, talk through the door, and in the end Mum lets them in herself.
- *Early* rings four times and then tells you he rang.
- *Plunk and Iris* come together. He forgets to let go of the bell, so it goes *ding*, and a while later *dong*. He says hello to the stew, leaves a chip in the fridge as a present, and sits down in the dip in the sofa that took Dad nine years. She stands in front of the baby photograph so that you can see her not saying anything, holds one of your trophies right up to her eye, puts it back how it should have been, and beats Nib at a staring contest with half the equipment. Getting him up again takes a while.
- *Everybody keeps their manners:* Dad gives up his seat and regrets it. Nobody sits on anybody. The bench on the lane is empty while they're round at yours.
- *The Yoohoo:* two fat buttons (YOO and HOO), a wheel, an aerial and a small screen made of big dots. People, letters, a map of the lane with an arrow that points you there, a list of things to do that Ham wrote himself, and rude noises. The people you ring are real: if you can see them, you can see them pick theirs up.
- *Letters* only come because of something. Early sends every thought in two goes. Mum signs hers. Dad sends his shopping list. Plunk writes one word at a time. Gran thinks it's a search box. You can miss a call, or refuse one, and they'll have something to say about that.
- *"Come to ninos. Bring money. Dont ask why."* They really are at Nino's, and there really is a reason.
- *Where the code is:* `src/gameplay/doorbell.ts` (anybody's visit starts here), `guests.ts` (Plunk and Iris), `yoo.ts`, `calls.ts` and `letters.ts` (the Yoohoo and what people say on it), `src/life/post.ts` (the letters themselves), `src/ui/yoohoo.ts` and `pixels.ts` (its screen).

*Checked by running whole visits with nobody helping, and with Ham in every room; by letting them in, sending them away, ignoring them, leaving for the Towers half way through, and closing the game and coming back; and by looking at all of it on a phone held both ways. That found four real bugs, one of them older than this milestone, all fixed.*

**5 and 6: not started.** The day going round is next, and it now belongs to the bigger picture in [ART_DIRECTION.md](ART_DIRECTION.md).
