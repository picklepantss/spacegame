# Cul-de-Space

An evening on Perigee Lane: a small third-person cartoon adventure set on a residential space station.
Three.js, TypeScript and Vite. No engine, no downloaded models, no image textures of characters or places.

## Run it

```
npm install
npm run dev        # http://localhost:5173
npm run build      # static site in dist/, works from any folder
```

## Controls

| | Keyboard and mouse | Touch | Gamepad |
|---|---|---|---|
| Walk | WASD or arrows | left thumb | left stick |
| Look | mouse (click to capture, or drag) | swipe on the right | right stick |
| Run / jump | Shift / Space | the two buttons | X or right trigger / A |
| Talk, use, sit | E | orange button (appears when useful) | B or Y |
| Pause | Esc or P | top right | Start |

## Where things are

- `src/game.ts` boots everything, runs the loop, and holds the helpers that conversations use.
- `src/gameplay/story.ts` is all the dialogue, the things you can poke at, and the Dolores quest. Start here to add a line or an object.
- `src/gameplay/player.ts`, `camera.ts` are movement and camera feel. The speeds are named constants at the top of `player.ts`.
- `src/characters/actor.ts` is the procedural animation rig; `cast.ts` is each neighbour's behaviour, and `family.ts` is Ham's family at number six.
- `src/acting/` is faces, gestures, personalities and written scenes; `src/studio/` is the rehearsal room in the pause menu. [LIVING_WORLD.md](LIVING_WORLD.md) explains how they fit together and where the project is heading.
- `src/world/` is the town, collision, traffic and outer space. `robots.ts` runs the delivery robots, the flying bathtub, the sweeper and the gardener; `crew.ts` is the kids on the school bus; `gear.ts` is the parcel tubes and moving gadgets.
- `src/render/materials.ts` is the look: three-band toon shading, ink outlines, crease lines.
- `src/ui/` is the title, dialogue box, prompts and menus.

## The art

Every model is built by the Python scripts in `art/`, using Blender as a library (`pip install bpy numpy scipy scikit-image shapely pillow fast-simplification mapbox_earcut`).
The results are already in `public/assets`, so you only need this to change the art.

```
python art/world.py --fast   # the whole street, quick lighting
python art/world.py          # the same with final lighting
python art/world.py --draft  # shapes only, no lighting, for a quick check
python art/robots.py         # robots, their cargo, and the bus kids
python art/player.py         # Ham
python art/npcs.py plunk     # one neighbour, or no name for all of them
python art/family.py mum     # Ham's mum, dad or little sister
python art/lot.py tank --draft --as tank   # one home on an empty lot: open look.html?d=_lottank
python art/bits.py           # fries, pizza slice, drinks can
python art/comedy.py         # pizza boxes, the stage, and other props for scenes
```

Colours live in `art/palette.py`. Plants in `art/flora.py`, the diner in `art/arch.py`, the bus in `art/bus.py`, tubes and gadgets in `art/tech.py`.

## The homes

Every home on Perigee Lane is planned from the rooms outwards: a floor plan first, then the shells round it, then windows where the rooms want them.

- `art/shell.py` is the building language: chamfered shells, recessed windows (clear, iris, slatted, fogged or flooded), sliding doors, station ribs, clamps and parcel tubes.
- `art/rooms.py` is the furniture and appliances.
- `art/ham.py` is number six, which you can walk into: hall, living room, kitchen, stairs, two bedrooms, bathroom, and a hatch from Ham's room to the roof.
- `art/street.py` is the other seven. Their rooms are furnished and you can see in, but their front doors stay shut for now.

`art/aurora.py` and `art/garden.py` are the start of the next district and aren't in the game yet.

## Development pages

- `acting.html` is the rehearsal room by itself. `node tools/actsheet.cjs out.jpg '{"play":"guilty","every":0.5}'` turns a scene into a contact sheet.
- `viewer.html?m=ham&mode=walk&yaw=30` shows one character.
- `gallery.html?f=robots` shows the loose models in a file.
- `look.html?eye=x,y,z&at=x,y,z` shows the town from any point.
