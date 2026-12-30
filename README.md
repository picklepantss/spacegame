# Cul-de-Space

An evening on Perigee Lane, and a late one in Meridian Towers: a small third-person cartoon adventure set on a residential space station.
Three.js, TypeScript and Vite. No engine, no downloaded models, no image textures of characters or places.

## Play it

https://picklepantss.github.io/spacegame/ always has the latest version. `.github/workflows/website.yml` rebuilds it whenever `main` changes.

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
| Drive | WASD, Space to hop and slide, Shift for fizz, E to get out | left thumb, jump to hop and slide, lightning for fizz | the same as walking |

## The Perigee Cup

Early's found a crate with wheels on. Four parts to win from the neighbours, three races, and a champion who's had it nine years. It's all in `src/kart/`: `cup.ts` is the story, `course.ts` and `ringroad.ts` are the roads, `rivals.ts` is who's on them, `kart.ts` is how it drives.

## Where things are

- `src/game.ts` boots everything, runs the loop, and holds the helpers that conversations use.
- `src/gameplay/story.ts` is all the dialogue, the things you can poke at, and the Dolores quest. Start here to add a line or an object.
- `src/gameplay/player.ts`, `camera.ts` are movement and camera feel. The speeds are named constants at the top of `player.ts`.
- `src/characters/actor.ts` is the procedural animation rig; `cast.ts` is each neighbour's behaviour, `family.ts` is who Ham's family are, and `src/home/` is number six and what they all get up to in it.
- `src/acting/` is faces, gestures, personalities and written scenes; `src/studio/` is the rehearsal room in the pause menu. [LIVING_WORLD.md](LIVING_WORLD.md) explains how they fit together and where the project is heading.
- `src/home/` is everything you can use inside number six; `src/life/diary.ts` is what has happened so far, and the save. The direction is [A_LIFE_OF_YOUR_OWN.md](A_LIFE_OF_YOUR_OWN.md) and the plan, with its progress, is [SATURDAY.md](SATURDAY.md).
- `src/places/` is one file per district: what's in it, what's awake, and what to draw from where you're standing. `src/gameplay/meridian.ts` is the towers' people, dialogue and story; `src/gameplay/travel.ts` is the Thoomp, the tube between districts.
- `src/life/` is people with an evening of their own: errands, routes through a building, lifts, seats and small talk.
- `src/life/companion.ts` is how one person walks about with another; `src/gameplay/early-day.ts` is Early doing it.
- `src/gameplay/doorbell.ts` and `guests.ts` are friends coming round; `yoo.ts`, `calls.ts` and `letters.ts` are the Yoohoo, Ham's communicator, and what people say on it.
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
python art/early.py          # Early, always late
python art/presto.py         # Presto the pizza robot, the melon, and props for incidents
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

## Meridian Towers

A tube ride from Perigee Lane: a lobby with a café, a glass lift, the eighth floor of Forenoon House, one family's flat, and the glass bridge to the laundrette in Afternoon House.

- `art/meridian.py` is the building, `art/mtower.py` its language, `art/merart.py` and `art/merfit.py` its corridors, furniture and machines. `python art/meridian.py --fast` for quick lighting; without it for the final version (about two and a half minutes).
- `art/towers.py` is the nine residents; `art/towerbits.py` is what they carry.
- Only the part you can see is drawn: the building is split into zones, and `view()` in `src/places/meridian.ts` says which ones each spot needs.

`art/aurora.py` and `art/garden.py` are the start of the next district. Its first models (`aurora*`, Bernard, Bix, Duncan, Lento and Quill in `public/assets`) are work in progress: `tools/pack.mjs` leaves them out of the built game until it opens.

## Development pages

- `acting.html` is the rehearsal room by itself. `node tools/actsheet.cjs out.jpg '{"play":"guilty","every":0.5}'` turns a scene into a contact sheet.
- `viewer.html?m=ham&mode=walk&yaw=30` shows one character.
- `gallery.html?f=robots` shows the loose models in a file.
- `look.html?eye=x,y,z&at=x,y,z` shows the town from any point.

### Race the planets

The other button on the title screen. Eight neighbours in whatever they could find with wheels on, four roads out among the planets, silly things in boxes, and a cup that used to be a fruit bowl. It's all in `src/gp/`: `roads.ts` lays the roads, `courses.ts` is what's beside them, `drivers.ts` is who's racing, `items.ts` is what's in the boxes, `racer.ts` is how it drives. It keeps its own scores and never touches the story.

Arrows or A/D steer, Space hops (hold it round a corner to slide), Shift uses whatever was in the box. On a phone: slide a thumb, tap Hop, tap the box. It goes by itself.
