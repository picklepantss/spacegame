# Art direction: where we are

A short progress note for [THE NEXT GREAT PHASE](THE_NEXT_GREAT_PHASE.md). The direction is the why. This is what was looked at, what was decided, and what comes next.

Nothing here is in the live game yet. The live game is `main`, and it is also kept whole on the branch `safe/saturday-baseline`. All of this is on `art-direction`.

## What was decided

1. **The first new look was wrong.** It was tidier and greyer, and it lost the fun. The older one felt more alive.
2. **Then four pictures settled it:** a packed round restaurant, a winding lane, a living room, a tower atrium. Not to copy. For their warmth, their lamps, and the number of people in them having an evening.
3. **The wide street and the winding lane can both exist.** The wide one becomes the main street. The lanes are where people live.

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

## The look, in rules

- The sky is black. Light belongs to lamps, and comes in pools.
- Warm stone, dark teal frames, tomato doors, lamp yellow. Then every area gets **one colour of its own**.
- A thick line round things and few lines inside them.
- What moves is flat and inked, like a cel. Only what stays put has brushwork. You can tell which drawer is going to open.
- No global tint, no bloom over everything, no shiny metal.
- If a window is lit, somebody is in there doing something.

The older look is still there: pause, then **Colours**.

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

**Not checked:** a real phone. How smooth it is there is a guess, and it is the most important thing nobody has looked at. The sound has been measured, not listened to. Also unwatched: the tram coming back.

## Next

1. **Choosing.** The look, the lanes, the restaurant, and which neighbourhood gets built next. Nothing goes into the live game before that.
2. A real phone, and whatever it says about speed.
3. More room and more life inside Ham's house, and the towers' great hall.
4. The neighbourhood that was chosen, as a place to walk round.

To look at it: `git switch art-direction`, `npm install`, `npm run dev`.
