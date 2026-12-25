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

Nine new kinds of neighbour, drawn a kind at a time so that fifty of them cost very little. They belong to homes and have reasons to be where they are. They eat, argue, knit, wave, get caught staring, and miss trams. `src/life/party.ts` is people who came together and are talking about it; `src/gameplay/folk.ts` is who lives where; `src/gameplay/outdoors.ts` is who's out. The restaurant will be made of the same parts.

## The other neighbourhoods

One at a time, and each has to be recognisable from a small corner of a screenshot.

| | What it is | What growing up there is like |
| --- | --- | --- |
| **Perigee** | A main street and winding lanes | Everybody knows your mum |
| **Meridian Towers** | A thousand homes, stacked. Built | You have a favourite lift |
| **Aurora Gardens** | Terraces where the garden is the roof of the home below. Half made, on hold | Somebody's carrots are your ceiling |
| **Old Perigee** | The first bit they built. Crooked, patched, shops underneath | Everything has been something else |
| **Celestial Heights** | The hill with the view, and rules about bins | You mustn't touch the hedge |
| **The Rim** | Homes that hang off the edge, looking down at stars | Dropped things are gone |
| **Habitat District** | Homes that can undock and move | Your best friend moves in next door. Twice |
| **Comet Lane** | A new estate, half finished | The best place to play that you're not allowed in |

## What has been checked, and what hasn't

**Checked, on a computer pretending to be a phone and a desktop:** the whole loop walked with the real controls, 280 m, no errors; every home from the street and from inside; the game of It, joining and catching; the older regression scripts; the built version loading at phone size, upright and sideways. A frame of thinking costs about 1.5 ms with everybody in.

**Not checked:** a real phone. How smooth it is there is a guess, and it is the most important thing nobody has looked at. Also unwatched: a full pizza round and the guests' visit in the new layout, and the tram coming back.

## Next

1. **Saturnino's**: a big round family restaurant hanging over the Parade, with the kitchen in the middle and the booths by the windows slowly going round. Quiet late, packed at seven.
2. Models of the other neighbourhoods, to choose from.
3. More room and more life inside Ham's house, and the towers' great hall.

To look at it: `git switch art-direction`, `npm install`, `npm run dev`.
