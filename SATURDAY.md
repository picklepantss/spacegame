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

**2 to 6: not started.** What happens downstairs is still the family's old evening routine. That's next.
