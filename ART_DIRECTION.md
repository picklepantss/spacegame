# Art direction: where we are

A short progress note for [OUR SPACE CIVILIZATION](OUR_SPACE_CIVILIZATION.md), which followed [THE ARTISTIC BREAKTHROUGH](THE_ARTISTIC_BREAKTHROUGH.md) and [THE NEXT GREAT PHASE](THE_NEXT_GREAT_PHASE.md). The direction is the why. This is what was looked at, what was decided, and what comes next.

Nothing here is in the live game yet. The live game is `main`, and it is also kept whole on the branch `safe/saturday-baseline`. All of this is on `art-direction`.

## What was decided

1. **The first new look was wrong.** It was tidier and greyer, and it lost the fun. The older one felt more alive.
2. **Then four pictures settled it:** a packed round restaurant, a winding lane, a living room, a tower atrium. Not to copy. For their warmth, their lamps, and the number of people in them having an evening.
3. **The wide street and the winding lane can both exist.** The wide one becomes the main street. The lanes are where people live.
4. **A place painted with light, and people drawn on top of it.** The same street was drawn six ways and switched while standing in it. Soft lamplit places with inked people won, on far fewer, rounder shapes: half the things to bump into, a seventh of the plants, half the lamps.
5. **Nobody here built a house. They parked.** Every home is the ship that family arrived in, repainted ever since. Living room, old bridge. Hall, companionway. Kitchen, galley. Front door, "the lock".
6. **Then: too clinical, too cold.** It was. Silver metal, cool lamps, white rooms. See below.

## Aboard: Ham's home, and the lane it's on

The one place that has been taken all the way, before anything else is. Pause, then **The lane**: *New* is this, *Painted* is the milestone before it (also `safe/painted-world`), *Before* is the drawn look with the black lines, and since 30 December 2026 it's the one the game opens with.

**The idea.** Somebody who grew up here finds none of it remarkable. The hull is ninety years old and has a line of paint round it because great-grandma chose one. The house computer used to do navigation. Now it's mostly milk.

**Warm comes from what people chose, not from the light.**

- Each hull is painted in its family's two colours, with a dark foot, a cream window surround and one line. Bare metal is for roofs, trim and the older bits round the back.
- Indoors: boards, wallpaper (planets in the hall, sprigs in the parents' cabin, moons at Ham's), a painted dado, curtains on brass, rugs, brass hoops where the ship's ribs show.
- Lamps are small and warm, and there are gaps between them. No orange over everything. Shadows stay cool, and the sky is black.
- Light on a thing is the thing, brighter. On grass it's bright grass.

**The path through it:** the bend in the lane, the big window with somebody in it, the door that knows him, the hall with everybody's locker, the ring of a television, the galley and its arm, up the companionway, his own door with the stickers, his bunk, the balcony, the slide.

**Doors** weigh something. They think about it, go, and settle. A round lamp says who they're for: white for anybody, teal for you, amber for ringing, red for no. Two halves at the front, one leaf at the galley (it sticks, always has, and wants a shove), one that goes up for the parents, two halves and every sticker he owns for Ham. The neighbours' doors stay locked until somebody lets you in.

**Things that happen there**

- The house looks at you with two eyes on a small green screen, and follows you with them. It says hello by name. It keeps count.
- Number ten tries to leave. Nine of them, ten coats, one shoe, a pea called Brian who has to come too, a mother holding the door until it's no longer funny, and Trivet the little robot shut out and tapping. Three ways it can go.
- The slide off Ham's balcony is the emergency exit. There has been one emergency, and it was that nobody had used the slide. He can climb up it, with practice. Nib runs a drill.
- Every home has a doormat, and every doormat has an opinion.

**The camera** goes through doors with him instead of taking walls away. Walked through every room and the whole lane on foot, wide and upright: it never got stuck, and it never came closer than 1.9 m outdoors. Where there's hardly room to turn, upstairs mostly, it goes up over the top of his head and looks down, instead of into the back of it. In sixty-six seconds through every room he was never out of the picture. Coming down the stairs it looks over his shoulder and down the steps, and never through them.

- Out on the balcony it cuts, once, the way a film would, and the stick goes on meaning what it meant.
- Nobody is ever half there. Somebody who's only passing stays solid. Somebody who stands in the way, or whom the camera would have to go through, is gone, quickly and completely, and back the moment there's room.
- Out of doors it looks past his shoulder. When a corner of something is across him it moves in straight behind, and if that's no better, round. On the main street something used to hide him 3.8 % of the time. Now it's 0.2 %. On the lane, never.
- Nothing with words on it sits on his face, and nobody talks over the label.

**The sound** of it: air, a low hum that belongs to each room, doors that breathe out, a family muffled by a wall, feet on boards, tiles and metal. No beeping. Measured, not listened to.

How it's made: `art/aboard.py` is the lane, `craft.py` a hull, `number6.py` Ham's, `number10.py` the kettles', `cabin.py` and `homely.py` what's indoors, `gardens.py`, `nursery.py` and `doorstep.py` what's outside. `src/home/ship.ts` is the house's own mind, `aboard.ts` its rooms and their air, `slide.ts` the emergency, `src/gameplay/street-off.ts` the leaving.

## The whole city, looked at honestly

Measured in the live game, then compared with those pictures.

| | What we had | What that did |
| --- | --- | --- |
| **Plan** | One 73 m street with two dead ends. A third of the plot was empty lawn | You always came back the way you went |
| **Closeness** | House fronts 18 to 20 m apart. The pictures: about half that | A road with houses beside it, not a place with people in it |
| **Heights** | Every house 6 to 9 m, on one flat level | A flat skyline, and nothing to look up at |
| **Roofs and backs** | Big, flat, empty. No back gardens at all | A model village: a front, and nothing behind |
| **Colour** | Lawn and road carried it. Nearly every house was the same grey | From above you couldn't tell homes apart |
| **Lines** | A third more lines on a front than the pictures have, most of them inside the shape | Busy up close, thin from far away |
| **Towers** | 65 to 80% grey, near-identical | You knew the floor by its number, not by looking |
| **People** | Behind glass: flat shadows | Homes that were lit but not lived in |

What was already right, and stays: the black sky, houses that are clearly from another civilisation and clearly somebody's, plants with characters, Nino's, the tubes, and every person in it.

## The plan of Perigee now

- **Perigee Parade** is the old wide street: Nino's, the launderette, hats, beds, the shuttle, arrivals, and the tram overhead.
- **The Gatehouse** is a home with a road through it. Whoever lives over the only way in sees everything.
- **Perigee Lane** goes through that arch and winds uphill for 80 m past seven front doors. Nothing on it is square to anything else, so each bend opens on a different home. Ham and Early live opposite each other.
- **The Middle** is the garden the lane curls round: the treehouse, the paddling pool, somebody's tent. You can't see it from the lane. You find it.
- **Gaps** between the houses go through to the allotment, the goal and the wall where people look at stars, and out again somewhere else. The whole thing is a loop.
- **No loading** anywhere in it.

Up is the **wheel**: the rest of the station curves over the roofs, and you can see the other districts lit up on it. That gives every future neighbourhood a real place in the sky, and the Number 3 tram a reason to exist.

## The look before this one, in rules

What *Before* on the pause menu still follows.

- The sky is black. Light belongs to lamps, and comes in pools.
- Warm stone, dark teal frames, tomato doors, lamp yellow. Then every area gets **one colour of its own**.
- A thick line round things and few lines inside them.
- What moves is flat and inked, like a cel. Only what stays put has brushwork. You can tell which drawer is going to open.
- No global tint, no bloom over everything, no shiny metal.
- If a window is lit, somebody is in there doing something.

With *Before* chosen, there are older colours too: pause, then **Colours**.

## Who's there

Nine new kinds of neighbour, drawn a kind at a time so that fifty of them cost very little. They belong to homes and have reasons to be where they are. They eat, argue, knit, wave, get caught staring, and miss trams. `src/life/party.ts` is people who came together and are talking about it; `src/gameplay/folk.ts` is who lives where; `src/gameplay/outdoors.ts` is who's out.

The restaurant and the models are made of the same parts.

## Saturnino's

The kitchen lamp of the whole neighbourhood. A lamp shade the size of a house hangs over the Parade, and you have dinner inside it.

- **Getting in:** a corkscrew lift from outside Nino's. No loading. The street is still going on underneath, and people in the street can see the families in its windows go by.
- **The room:** the kitchen is in the middle, with the counter round it and a slide down from the deck above. The booths are on the outside ring, by the windows, and the ring turns once every nine minutes, because nobody has ever found the switch.
- **Two evenings:** seven o'clock, about eighty people in fourteen parties; and nearly closing, a dozen, with the lamps down. Everybody has somebody they came with, something to eat and something to talk about.
- **What happens:** a birthday, a robot waiter who does exactly what he's told, a pudding that leaves, a tower of plates, the bill, a choir who can't help it. One at a time, and never while you're in the middle of something.
- **What you can do:** dinner with your friends at booth seven, a stool at the counter where Basil learns your usual, orders for the robot, the slide, the ladder, and waving at your own house from up there.

`upstairs.ts` is the ring, the lift and the light. `evening.ts` is who's in and what's on the tables. `goings.ts` is what happens. `dinner.ts`, `counter.ts` and `orders.ts` are what you do. `sat-cast.ts` is everybody's names.

## The other neighbourhoods

Six of them now exist as **models to choose from**: a real piece of each, at its real size, cut out and floating, with families in the windows. The game's first screen has a button for them. They're made in `art/slices.py`; `src/gameplay/shelf-cast.ts` is who lives there and what they say.

Each one answers the same question: where is your front door, and what's outside it?

One at a time, and each has to be recognisable from a small corner of a screenshot.

| | What it is | What growing up there is like |
| --- | --- | --- |
| **Perigee** | A main street and winding lanes | Everybody knows your mum |
| **Meridian Towers** | A thousand homes, stacked. Built | You have a favourite lift |
| **Aurora Gardens** | Terraces where the garden is the roof of the home below | Somebody's carrots are your ceiling |
| **Old Perigee** | The first bit they built. Crooked, patched, shops underneath | Everything has been something else |
| **Celestial Heights** | The hill with the view, and rules about bins | You mustn't touch the hedge |
| **The Rim** | Homes that hang off the edge, looking down at stars | Dropped things are gone |
| **Habitat District** | Homes that can undock and move | Your best friend moves in next door. Twice |
| **Comet Lane** | A new estate, half finished | The best place to play that you're not allowed in |

## What has been checked, and what hasn't

**Checked, on a computer pretending to be a phone and a desktop:** the whole loop walked with the real controls, 280 m, no errors; every home from the street and from inside; the game of It, joining and catching; the older regression scripts; the built version loading at phone size, upright and sideways. A frame of thinking costs about 1.5 ms on the street and under 3 ms in the full restaurant.

In the restaurant: both evenings left running with no errors, every incident watched from beginning to end, dinner ordered and eaten, the counter, the robot's orders, the lift both ways up a phone. In the models: every view of all six, by touch, on both shapes of phone, and starting the game afterwards.

**Then every single thing you can use, one by one (about 135 of them)**, in the finished version: street, lane, Ham's house, restaurant door. That turned up what the earlier checks had missed:

- Speech boxes sat half off the right edge in every *finished* version, the live website included; the development version never showed it. A step in the build was throwing one line of styling away. Repaired everywhere. It's the only change the live game has had.
- Ham's house had gone to sleep when it moved to the lane: blank posters, blank telly, no breakfast. It measured "is anybody near?" from its old address. Awake again.
- Mrs. Oort's doorbell could never be rung, because talking to her on the balcony above always won.
- Coming out of the Thoomp, the camera was so close behind Ham that he vanished. Now you watch him go up it and land, from the front.
- The post beside the street's tube was empty. It has an Operator now, who has worked with the one at Meridian Towers for eleven years and never met them. You can carry their messages.

A full pizza round, all thirteen street incidents, the guests' visit and five minutes of wandering the lane with Early have now been run in the new layout too, with no errors.

**Then the whole game with one finger**, upright and sideways: a new game from bed to breakfast to the front step, an evening upstairs from the lift to getting up from the table, the tube to Meridian Towers and back. What that found:

- A phone that's saving its battery was sent straight to the blurriest picture. The game now looks at how long a picture really takes, and only then decides.
- You had to hit the speech box to move a conversation on. Now a tap anywhere does it.
- Ham got lost. Behind a friend who stood in front of him, behind a hedge, and for a good part of the walk through his own house. People in front of him go dotted, the camera steps round when it's squeezed, and indoors the wall the audience sits behind is left out, like a sitcom set. Every free place in the house, eight ways round: on average 95 % of him can be seen, and in 1 of 488 views less than 60 %. The staircase counts as furniture: when it stands between you and him it's wheeled out of shot, rail, den and all.
- Getting out of the restaurant's lift, the camera was squashed against its back wall. Now you watch it come down from across the street, and he steps out rubbing his stomach if he's eaten.

Leaving walls out costs something: nothing while no wall is missing, and up to a third longer to draw a picture in the kitchen, where you look out through the gap at the whole lane. Measured without a graphics card, so a phone's own number will differ.

**And the first screen** is now that same set: number six stands there whole, the garden side comes off it, room by room, and the family gets on with Saturday while the title is up. "Wake up" is one unbroken move from the whole house, past breakfast, to Ham's pillow, with eight beats of theme tune under it. Watched at four screen shapes, for a new game and for a saved one, and left alone for five minutes.

**Aboard, in the finished version:** every single thing you can use, one by one, 150 of them; the tube to Meridian Towers and back; the tram coming in with its card game still stuck on sevens; the family left to live for two and a half minutes with Ham wandering through; the towers and the restaurant looked at in the same light. No errors. What it found was about seeing: Ham behind the tram shelter, Ham behind the pizzeria's door frame, a camera by the swings that couldn't make up its mind, and a speech bubble on his face. Then the first morning with one thumb, from the pillow to the front step, which found the camera staring at the back of the staircase. All five are dealt with above.

**Not checked:** a real phone. How smooth it is there is a guess, and it is the most important thing nobody has looked at. The sound has been measured, not listened to.

## Next

1. **Choosing.** The look, the lanes, the restaurant, and which neighbourhood gets built next. Nothing goes into the live game before that.
2. A real phone, and whatever it says about speed.
3. More room and more life inside Ham's house, and the towers' great hall.
4. The neighbourhood that was chosen, as a place to walk round.

To look at it: `git switch art-direction`, `npm install`, `npm run dev`.
