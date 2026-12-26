/** What things are made of. The paint box says what colour a thing is; this says what that colour is painted on, because a hull, a cushion and a leaf that
 * happen to be the same green ought not to look like three pieces of the same toy.
 *
 * It goes by the name of the paint. Every name in the box belongs to one of these, and whatever isn't mentioned is plaster, paper, food or people. The
 * numbers travel to the graphics card in a spare byte of every corner of the scenery (`_fx.x`, which only the oldest look ever read), and ways.ts knows
 * what to do about each of them. */
import PAL from './palette.json'

export const MATTER = { plaster: 0, hull: 1, enamel: 2, rubber: 3, cloth: 4, floor: 5, leaf: 6, metal: 7, wood: 8, glazed: 9, panel: 10, boards: 11, planets: 12, sparks: 13, moons: 14, sprigs: 15, tiles: 16, paint: 17 }
type Stuff = keyof typeof MATTER
/** names, or the beginnings of names (with a star), or beginnings with lt and dk on the end (with a plus) */
const OF: [Stuff, string][] = [
  // a ship somebody has lived in for ninety years isn't bare metal. It's been painted, by somebody's uncle, and then again
  ['paint', 'hwcream+ hwbutter+ hwpeach+ hwrose+ hwlilac+ hwsky+ hwmint+ hwpista+ craft* skcream skbutter skpeach skrose sklilac sksky skmint skpista skgrey'],
  ['boards', 'deckin deckinl deckindk deckinb deckinp'], ['planets', 'cabinh'], ['sparks', 'cabinl'], ['moons', 'cabinb'], ['sprigs', 'cabinp'], ['tiles', 'cabink cabinw deckink deckinw'],
  ['hull', 'hull+ hullw+ hullb+ hullg+ hullr+ bulk bulk2 bulk3 beam+ farhull farhull2 mwall+ mrib+ tow1+ tow2+ tow3+ rib+ spar+ satstone+ satteal+ stonecap shutter garage tank+ edge+ cityp lattice+ shell shell2 shell3 shelldk'],
  ['enamel', 'door* coral+ red+ awnred fascia mustard+ teal+ aqua+ lamp lampdk bus+ scoot+ trash+ tram+ mint+ salmon oven counter countertop satred+ clamp+ frame+ sage shopdado wallwarm2 helmet helmetstripe hazard bench bone+ slidey enam*'],
  ['rubber', 'bump+ gasket+ rubber black tread seal* hazardk benchleg wheel'],
  ['cloth', 'cushion+ rug* sheet+ cloth cloth2 cloth3 cloth4 cloth5 towel* carpet+ awnwhite satseat+ plush* sky+ petal3 curt*'],
  ['floor', 'floor* road road2 street+ pave+ deck plaza walk mfloor+ mfloor2 satfloor+ satfloor2 livfloor hallfloor kitfloor bedfloor parfloor aptfloor* newroad hatch deckin* tile+ tile2 cobble+ kerb curb'],
  ['leaf', 'leaf* leafy+ bush* fern+ fern2+ fern3+ frond* moss+ lawn* felt+ lily+ lime+ blade+ blade2+ citytr* pale+ cap+ cap2+ tulip* stalk plum+ och+ verd+ alien* tuft+'],
  ['metal', 'frm+ chrome+ metal+ steel brass rail+ satbrass pipe pipe2 bot+ grey+ spark* trim+'],
  ['wood', 'wood+ plank+ oldwood+ trimin shelfin* crust* bent+'],
  ['glazed', 'glassblue screen* glassdoor soap ice*'],
  ['panel', 'cabin*'],                                                                                                  // painted metal with a door handle at the height of a child
]
const list = new Map<string, number>()
for (const [k, names] of OF) for (const n of names.split(' ')) {
  const all = Object.keys(PAL), hit = n.endsWith('*') ? all.filter(p => p.startsWith(n.slice(0, -1))) : n.endsWith('+') ? [n.slice(0, -1), n.slice(0, -1) + 'lt', n.slice(0, -1) + 'dk'] : [n]
  for (const p of hit) if (!list.has(p)) list.set(p, MATTER[k])
}
/** by the colour it was in the paint box, before anybody's look got at it */
const by = new Map<number, number>(); for (const [k, v] of Object.entries(PAL)) { const h = parseInt(v.slice(1), 16); if (!by.has(h)) by.set(h, list.get(k) ?? 0) }
/** one number for every corner of a shape, from the colours it was modelled in */
export function stuffOf(was: Uint8Array): Uint8Array { const n = was.length / 4, o = new Uint8Array(n); let k0 = -1, v0 = 0; for (let i = 0; i < n; i++) { const k = (was[i * 4] << 16) | (was[i * 4 + 1] << 8) | was[i * 4 + 2]; if (k !== k0) { k0 = k; v0 = (by.get(k) ?? 0) * 8 } o[i] = v0 } return o }
