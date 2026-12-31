/** Looks: how the same world is painted and lit. Nothing here moves a wall; a look is a list of paints, a set of lamp strengths and a few decisions
 * about lines and shade, and it can be changed while you stand there. 'classic' is the game as it was, left exactly alone. */
import * as THREE from 'three'
import type { Air, Tint } from './air'
import { stuffOf } from './matter'
import PAL from './palette.json'
import { U } from './shared'

type Name = keyof typeof PAL
export interface Look {
  id: string; name: string; say: string
  paint: Partial<Record<Name, string>>; /** pull the purple out of whatever isn't listed: 0 not at all, 1 to grey */ grey: number
  /** the station's own light: under open sky, left over indoors, and the big lamp in the ribs */ amb: Tint; dim: Tint; key: Tint
  lamps: Record<string, Tint>; shade: Tint; tones: [number, number, number, number]; face: [number, number, number, number]; ink: number; far: [number, number, number, number]; halo: number; /** see uMood and uGrit in shared.ts */ mood: [number, number, number, number]; grit: [number, number]; /** see uWash */ wash?: [number, number]; /** how much of a window's light gets out on to the pavement */ spill?: number; /** things that move are drawn as cels */ cel?: boolean; /** every house in its own colours: see world/paints.ts */ own?: boolean; /** one of the newer ways of drawing altogether: see ways.ts, and the notes beside each of these in shared.ts */ way?: Way
}
type V4 = [number, number, number, number]
export interface Way { style: 2 | 3 | 4; dome: Tint; floor: Tint; hollow: Tint; form: V4; formW: V4; film?: V4; coat?: V4; penP: V4; penW: V4; penI: number; blur: number; /** stars, planets: see uSky */ sky?: [number, number, number]; /** does it matter what things are made of? See matter.ts */ matter?: number }
const t = (k: number, r = 1, g = 1, b = 1): Tint => [k * r, k * g, k * b]

/** what the station is made of, without the violet varnish */
const STATION: Look['paint'] = {
  road: '#667680', road2: '#5e6e79', walk: '#99958c', curb: '#86837c', plaza: '#a0958a', hatch: '#5a5f65', deck: '#77706a', lawn: '#5f7a4c', lawn2: '#6d8a55', lawndk: '#4a6340', soil: '#5a4a42',
  beam: '#444b52', beamdk: '#30363c', bulk: '#353c43', bulk2: '#414950', bulk3: '#272d33', pipe: '#6a7279', pipe2: '#7d5d52', steel: '#8d9499', stoneblue: '#a3a8ab', lav: '#87908f', lavdk: '#667073',
  lamp: '#3c6169', lampdk: '#2b4850', trash: '#46626a', trashdk: '#33494f', benchleg: '#47535a', bench: '#a2604a', frame: '#3a4a50', framedk: '#2a363b', grey: '#8e9191', greydk: '#5b6164', metal: '#a7abac', metaldk: '#6c7274', chrome: '#bcc0c0', chromedk: '#7d8586', chromelt: '#dfe2e0', offwhite: '#dcd9d2', white: '#ece9e2', awnwhite: '#e3ddd2',
  hull: '#a4a59f', hulllt: '#bdbcb4', hulldk: '#82857f', hullin: '#cdcac1', rib: '#4a5258', riblt: '#616a6f', ribdk: '#353c41', stonecap: '#8a8e8d', shutter: '#8b9192', gasket: '#2f7579', gasketdk: '#22585d',
  hullw: '#ada699', hullwlt: '#c5bdae', hullwdk: '#8c8577', hullb: '#929ea6', hullblt: '#acb7bd', hullbdk: '#737f87', hullr: '#b19f95', hullrlt: '#c8b7ab', hullrdk: '#907f76',
  mwall: '#8f9391', mwalllt: '#a9aca8', mwalldk: '#707675', mrib: '#465055', mriblt: '#606b70', mribdk: '#323a3f', mfloor: '#7f8484', mfloor2: '#949896', mfloordk: '#6b7171', mceil: '#747a7a', mteal: '#2b6c72', mtealdk: '#1f4f55', aptwall: '#a3a59f', aptwalldk: '#858984', lattice: '#5f6b72', latticedk: '#475157', cityp: '#66707a', tow1: '#9ea19d', tow1lt: '#b4b6b1', tow1dk: '#7a7f7c', tow3: '#8995a0', tow3lt: '#a0abb4', tow3dk: '#68747f',
  farhull: '#454d55', farhull2: '#555e66', plum: '#6f7f63', plumlt: '#94a37f', stalk: '#7d8a70',
}
/** cool stone, periwinkle ground, blue-green leaves, and every door the colour its family chose. Warm colours are kept for windows, lamps, food and people */
const EVENING: Look['paint'] = {
  road: '#787fb0', road2: '#7077a8', walk: '#999dc2', curb: '#b3b6d2', plaza: '#9094bd', hatch: '#6a7098', deck: '#7f84a8', lawn: '#4f8f72', lawn2: '#599a7b', lawndk: '#3f7762', soil: '#4c4766',
  hull: '#b3b9c9', hulllt: '#cacfdc', hulldk: '#8b93a9', hullin: '#e0dbd6', stonecap: '#969db3', stoneblue: '#a6b0cb', cream: '#d9c9ba', cream2: '#cebcab', creamdk: '#a99a92', creamwarm: '#e2c9ae', plaster: '#dccbb9',
  hullw: '#c6c1c0', hullwlt: '#d9d5d2', hullwdk: '#9c979f', hullb: '#a4b1c9', hullblt: '#bbc6d9', hullbdk: '#7f8ca8', hullg: '#aebbb9', hullglt: '#c4cfcb', hullgdk: '#889797', hullr: '#c3b3ba', hullrlt: '#d6c8cc', hullrdk: '#9b8b98',
  rib: '#5a6286', riblt: '#6d759a', ribdk: '#414867', shutter: '#9fa6ba', steel: '#8f98b0', pipe: '#6c7599', metal: '#a9b0c4', metaldk: '#6b7391', grey: '#959cb0', greydk: '#626a85', chrome: '#c3c9d8', chromedk: '#7f88a1', chromelt: '#e4e8f0', offwhite: '#dedde4', white: '#f0eef0', awnwhite: '#ece4e0', bone: '#eee2d0', bonedk: '#c2b5ab',
  teal: '#3a86a2', tealdk: '#2b6a86', frame: '#4a5b82', framedk: '#364463', gasket: '#3a7f98', gasketdk: '#2b6078', glassblue: '#6d93bb', lamp: '#5f6bab', lampdk: '#4a5488', trash: '#51679a', trashdk: '#3e4f78', bench: '#c9604a', benchleg: '#4b5678', aquadk: '#2f7f82', aqua: '#46a6a3', aqualt: '#83cdc3',
  beam: '#4b5579', beamdk: '#363e5c', bulk: '#3c4566', bulk2: '#4a5376', bulk3: '#2c334d', farhull: '#434c70', farhull2: '#525c82',
  coral: '#e06a54', corallt: '#f3987c', coraldk: '#bd4f42', red: '#cc4540', reddk: '#a03338', awnred: '#cb4540', fascia: '#b83b3f', lampglow: '#fff0a4', window: '#fdd253',
  wallin: '#ecd08a', wallcream: '#f0e0b6', ceilin: '#f3e0b0', floorin: '#b98a63', livwall: '#ecd08b', livceil: '#f3e0b1', livfloor: '#b98a64', hallwall: '#ecd08c', hallfloor: '#b98a65', kitwall: '#f0e0b7', kitfloor: '#a87a56', bedwall: '#a9c6bd', bedceil: '#efe2bd', bedfloor: '#a87a57',
  bush: '#3e8a78', bushdk: '#2f6d64', bushlt: '#63ab86', bushlo: '#285a57', moss: '#4a8a6d', mosslt: '#74b184', leaf: '#4f9a72', leafblue: '#3f7fa0', fern: '#3f8f88', fernlt: '#8fd0b2', ferndk: '#2f6c6c', lime: '#a8cf6a', limedk: '#7fa855',
  // the roomier street: every house is nearly grey, and only just remembers a colour. The doors do the rest
  shopwall: '#ecd59c', shopdado: '#cf6a50', floorA: '#ead9b8', floorB: '#c8604e',
  hwcream: '#dbd5cb', hwcreamlt: '#e9e4db', hwcreamdk: '#b3aeaa', hwbutter: '#dcd5b6', hwbutterlt: '#eae4ca', hwbutterdk: '#b2ac93', hwpeach: '#dfc4b6', hwpeachlt: '#edd6ca', hwpeachdk: '#b59d92', hwrose: '#d4b6be', hwroselt: '#e5cbd1', hwrosedk: '#aa919a',
  hwlilac: '#bcb9d2', hwlilaclt: '#cfcde1', hwlilacdk: '#9693ae', hwsky: '#b1c4d5', hwskylt: '#c9d8e5', hwskydk: '#8b9db0', hwmint: '#b5cec5', hwmintlt: '#cbdfd8', hwmintdk: '#90a8a0', hwpista: '#c6cbb0', hwpistalt: '#d9ddc7', hwpistadk: '#9ea38c',
  frm: '#eceae4', frmdk: '#828ba6', bump: '#434c70', bumpdk: '#323a58', garage: '#5b6488', tunnel: '#c7b7a6', pave: '#8b99b8', pavedk: '#72819f', street: '#68789b', streetdk: '#576788', kerb: '#aebbd0', felt: '#458471', feltdk: '#366957', satstone: '#8b93ad', satstonelt: '#a4abc1', satstonedk: '#6a7290',
  edge: '#566592', edgedk: '#3e4a70', edgelt: '#8a98bd', satteal: '#3a5f86', sattealdk: '#2c4668', satteallt: '#5b83a8',
  leafy: '#35807a', leafylt: '#5bab91', leafydk: '#296661', spar: '#7d86a8', spardk: '#5d6688', stalk: '#76688f',
}
/** the light that goes with it. Cool and even from the sky, and every lamp only as big as the thing it's for */
const DUSK = { amb: [0.090, 0.122, 0.196] as Tint, dim: [0.20, 0.19, 0.23] as Tint, key: [0.20, 0.255, 0.375] as Tint, lamps: { lobby: [1.5, 1.35, 1.1], court: [1.8, 1.6, 1.3], hall: [1.5, 1.35, 1.1], flat: [1.4, 1.25, 1.0], bridge: [1.5, 1.35, 1.1], wash: t(1), street: [0.36, 0.295, 0.21], low: [0.91, 0.66, 0.39], signs: t(0.85), shop: [1.0, 0.87, 0.64], homes: [1.45, 1.32, 1.05], satout: [0.17, 0.155, 0.135], housebig: [0.8, 0.75, 0.66], houselamp: [2.7, 2.45, 2.0], bedbig: [0.7, 0.68, 0.64], bedlamp: [3.4, 3.0, 2.4] } as Record<string, Tint>,
  shade: [0.40, 0.42, 0.62] as Tint, tones: [1, 0.5, 0, 0] as V4, face: [0.72, 1.25, 0.45, 0.3] as V4, ink: 0, far: [0.022, 0.028, 0.055, 0.30] as V4, halo: 1.0, mood: [0.50, 1.05, 0.5, 0.55] as V4, grit: [0.05, 0.02] as [number, number] }
/** the same evening, with people in it. The sky does very little, and every lamp is small, warm and for something. (For a week or two this was cool and even and everything was silver, and it looked like a dentist's.) */
const NIGHTSHIFT = { amb: [0.112, 0.127, 0.158] as Tint, key: [0.24, 0.258, 0.298] as Tint, dim: [0.132, 0.126, 0.142] as Tint, mood: [0.5, 0.95, 0.5, 0.58] as V4,
  lamps: { ...DUSK.lamps, street: [0.4, 0.325, 0.225], low: [0.74, 0.57, 0.36], homes: [1.12, 0.98, 0.73], housebig: [0.30, 0.285, 0.262], houselamp: [0.69, 0.648, 0.565], bedbig: [0.265, 0.258, 0.246], bedlamp: [0.90, 0.80, 0.64], shop: [0.95, 0.82, 0.6] } as Record<string, Tint> }
/** and the paint. A hull is only a hull until somebody's uncle has a free weekend. The warmth is meant to come out of a tin, or off a loom, or from under the bark of something: never out of the light, or everything turns orange together */
const HOMELY: Look['paint'] = {
  // the houses, and the darker tin they all use for the bottom half, where the scooters lean
  hwcream: '#f2e3c4', hwcreamlt: '#fbf2dc', hwcreamdk: '#c9b48f', hwbutter: '#fae6b4', hwbutterlt: '#fff3d4', hwbutterdk: '#dcc088', hwpeach: '#f1b391', hwpeachlt: '#f9cdb2',
  hwpeachdk: '#c48466', hwrose: '#ea9da4', hwroselt: '#f4bcbf', hwrosedk: '#ba7480', hwlilac: '#bcaadf', hwlilaclt: '#d2c5ec', hwlilacdk: '#8d7db4', hwsky: '#98c4dc',
  hwskylt: '#b6d8e8', hwskydk: '#6f98b2', hwmint: '#9fd4b9', hwmintlt: '#bde4cd', hwmintdk: '#76a98e', hwpista: '#cfdc9a', hwpistalt: '#e0eab6', hwpistadk: '#9cab70',
  skcream: '#cb7052', skbutter: '#c26a45', skpeach: '#b55d50', skrose: '#a55c7a', sklilac: '#7a68a8', sksky: '#f0e0bb', skmint: '#4d907a', skpista: '#759c5a',
  // number six: great-grandad's hull, Ham's cabin, the captain's, the blister
  craft: '#eddcb6', craftlt: '#f8edd2', craftdk: '#b99f7a', craftb: '#54a6ab', craftblt: '#82c2bd', craftbdk: '#3c8188', crafto: '#d9694a', craftolt: '#e88866', craftodk: '#ab4c35',
  craftp: '#e0a75f', craftplt: '#efc283', craftpdk: '#ab7b42',
  // brass, more or less. Aubergine rubber. Wood that was bent before anybody here was born
  trim: '#e0c79a', trimlt: '#f3e3c2', trimdk: '#a58a66', seal: '#4d3b46', sealdk: '#3a2c37', frm: '#ead9b8', frmdk: '#a4917a', bump: '#574255', bumpdk: '#423241',
  bent: '#9f6a47', bentlt: '#bd8a60', bentdk: '#754a31',
  // the walls, room by room, and what you can kick
  cabinh: '#e9d8bd', cabinl: '#edc7a4', cabink: '#e2e6cd', cabinb: '#5f9fae', cabinp: '#dfa99b', cabinw: '#a9d5c6', cabinc: '#eee6d9', cabinck: '#ede7da',
  cabinr: '#b98a5e', cabing: '#e0cda8', cabinhl: '#2f7c80', cabinll: '#c86e4d', cabinkl: '#6aa489', cabinbl: '#d98a45', cabinpl: '#8f5a72', cabinwl: '#4f9f99',
  deckin: '#9a6644', deckinl: '#ad7850', deckink: '#dcc7a0', deckinb: '#8c6248', deckinp: '#8a5a48', deckinw: '#93c4b6', deckindk: '#7d5238',
  rmcream: '#efd7a4', rmcreamdk: '#c9a873', rmmint: '#b5d3a4', rmmintdk: '#8aac7c', rmblue: '#8fb8c4', rmbluedk: '#688f9d', rmlilac: '#bfa9d2', rmlilacdk: '#957fab',
  rmrose: '#e3a28e', rmrosedk: '#b9765f', rmsage: '#c8cd97', rmsagedk: '#9da26c', rmteal: '#74b3a6', rmtealdk: '#4f8b80', rmgrey: '#e2d4bb', rmgreydk: '#b3a58c',
  rmochre: '#e6b45e', rmochredk: '#b98838',
  // outside: stone with some sun in it, though there's never been any
  pave: '#bda892', pavedk: '#a38e79', kerb: '#dccdb3', street: '#8a868d', streetdk: '#75707b', felt: '#6b9c66', feltdk: '#517f50', tuft: '#7aab66',
  tuftlt: '#97c07e', leafy: '#4f9565', leafylt: '#84bb7c', leafydk: '#38755a', lamp: '#4f7f9c', lampdk: '#3b5f7a', spar: '#7d8fa2', spardk: '#5a6d80',
}
export const LOOKS: Look[] = [
  { id: 'film', name: 'The film', say: 'no outlines anywhere: soft light, soft shade, and shapes that hold themselves up', grey: 0, paint: { ...EVENING }, ...DUSK,
    way: { style: 2, dome: [0.94, 1.0, 1.14], floor: [0.56, 0.54, 0.64], hollow: [0.23, 0.24, 0.36], form: [0.35, 0.62, 0.16, 0.5], formW: [0.10, 0.55, 0.10, 0.30], film: [1.05, 0.35, 1.14, 0.2], penP: [0, 0, 0, 1e5], penW: [0, 0, 0, 1e5], penI: 0, blur: 1, sky: [1.9, 1, 1] } },
  { id: 'both', name: 'Two departments', say: 'the place is painted with light and has no lines; the people are drawn, each in a darker version of their own colours', grey: 0, paint: { ...EVENING }, ...DUSK,
    way: { style: 2, dome: [0.94, 1.0, 1.14], floor: [0.56, 0.54, 0.64], hollow: [0.23, 0.24, 0.36], form: [0.35, 0.62, 0.12, 0.35], formW: [0.10, 0.55, 0.10, 0.30], film: [1.05, 0.35, 1.14, 0.2], penP: [1.05, 0.45, 0.8, 40], penW: [0, 0, 0, 1e5], penI: 0, blur: 1, sky: [1.9, 1, 1] } },
  { id: 'aboard', name: 'Aboard', say: 'the same two departments, and now it matters what things are made of, and who painted them', grey: 0, spill: 0.9, paint: { ...EVENING, ...HOMELY }, ...DUSK, ...NIGHTSHIFT,
    way: { style: 2, dome: [0.94, 1.0, 1.14], floor: [0.56, 0.54, 0.64], hollow: [0.23, 0.24, 0.36], form: [0.35, 0.62, 0.12, 0.35], formW: [0.10, 0.55, 0.10, 0.30], film: [1.05, 0.35, 1.14, 0.2], penP: [1.05, 0.45, 0.8, 40], penW: [0, 0, 0, 1e5], penI: 0, blur: 1, sky: [1.9, 1, 1], matter: 1 } },
  { id: 'cel', name: 'Saturday morning', say: 'paint out of a pot: one colour in the light, one in the shade, people in thick ink', grey: 0, paint: { ...EVENING },
    amb: [0.3, 0.32, 0.42], dim: [0.42, 0.40, 0.44], key: [0.5, 0.5, 0.6], lamps: { street: [2.4, 2.0, 1.4], low: [2.6, 2.0, 1.3], signs: t(1.4), shop: [2.2, 2.0, 1.5], homes: [1.6, 1.4, 1.0], housebig: [0.9, 0.85, 0.75], houselamp: [2.8, 2.6, 2.1], bedbig: [0.8, 0.8, 0.75], bedlamp: [3.6, 3.2, 2.6], hall: [1.4, 1.3, 1.1], lobby: [1.4, 1.3, 1.1], court: [1.7, 1.5, 1.3], flat: [1.3, 1.2, 1.0], bridge: [1.4, 1.3, 1.1] },
    shade: [0.62, 0.60, 0.80], tones: [1, 0, 0, 0], face: [0.95, 1.3, 0.3, 0], ink: 0, far: [0.035, 0.040, 0.075, 0.30], halo: 1, mood: [0.2, 1, 0.5, 0.45], grit: [0, 0],
    way: { style: 3, dome: [1.0, 1.0, 1.0], floor: [0.80, 0.80, 0.90], hollow: [0.55, 0.55, 0.74], form: [0.46, 0, 0, 0], formW: [0, 0.6, 0, 0], coat: [0.075, 0.22, 0.62, 0], penP: [1.5, 0.35, 0, 1e5], penW: [0.62, 0.2, 0.75, 34], penI: 0.6, blur: 0, sky: [1.7, 0, 0] } },
  { id: 'cut', name: 'Cut paper', say: 'the same two pots of paint and no pen at all. A shape has to be a good shape', grey: 0, paint: { ...EVENING },
    amb: [0.3, 0.32, 0.42], dim: [0.42, 0.40, 0.44], key: [0.5, 0.5, 0.6], lamps: { street: [2.4, 2.0, 1.4], low: [2.6, 2.0, 1.3], signs: t(1.4), shop: [2.2, 2.0, 1.5], homes: [1.6, 1.4, 1.0], housebig: [0.9, 0.85, 0.75], houselamp: [2.8, 2.6, 2.1], bedbig: [0.8, 0.8, 0.75], bedlamp: [3.6, 3.2, 2.6], hall: [1.4, 1.3, 1.1], lobby: [1.4, 1.3, 1.1], court: [1.7, 1.5, 1.3], flat: [1.3, 1.2, 1.0], bridge: [1.4, 1.3, 1.1] },
    shade: [0.62, 0.60, 0.80], tones: [1, 0, 0, 0], face: [0.95, 1.3, 0.3, 0], ink: 0, far: [0.035, 0.040, 0.075, 0.30], halo: 1, mood: [0.2, 1, 0.5, 0.45], grit: [0, 0],
    way: { style: 3, dome: [1.0, 1.0, 1.0], floor: [0.80, 0.80, 0.90], hollow: [0.55, 0.55, 0.74], form: [0.46, 0, 0, 0], formW: [0, 0.6, 0, 0], coat: [0.075, 0.22, 0.62, 0], penP: [0, 0, 0, 1e5], penW: [0, 0, 0, 1e5], penI: 0, blur: 0, sky: [1.7, 0, 0] } },
  { id: 'gouache', name: 'On black paper', say: 'painted by hand on black. Where no light falls nobody has painted anything, and space is only where the paper shows', grey: 0, paint: { ...EVENING },
    amb: [0.034, 0.042, 0.066], dim: [0.075, 0.068, 0.078], key: [0.12, 0.14, 0.21], lamps: { street: [1.9, 1.55, 1.05], low: [2.3, 1.75, 1.1], signs: t(1.3), shop: [1.9, 1.65, 1.2], homes: [2.0, 1.75, 1.25], housebig: [0.7, 0.62, 0.5], houselamp: [3.2, 2.85, 2.2], bedbig: [0.5, 0.48, 0.45], bedlamp: [4.0, 3.5, 2.7], hall: [1.6, 1.4, 1.1], lobby: [1.6, 1.4, 1.1], court: [2.0, 1.7, 1.3], flat: [1.6, 1.4, 1.1], bridge: [1.6, 1.4, 1.1] },
    shade: [0.24, 0.26, 0.40], tones: [1, 0, 0, 0], face: [0.8, 1.2, 0.5, 0], ink: 0, far: [0.020, 0.024, 0.036, 0.30], halo: 0.9, mood: [0.35, 1.05, 0.5, 0.6], grit: [0.16, 0.10],
    way: { style: 4, dome: [1.12, 1.07, 0.98], floor: [0.80, 0.80, 0.90], hollow: [0.30, 0.33, 0.50], form: [0.06, 0, 0, 0.55], formW: [0.05, 0.35, 0, 0], coat: [-3.35, -1.95, -0.55, 2.6], penP: [0, 0, 0, 1e5], penW: [0, 0, 0, 1e5], penI: 0, blur: 0.4, sky: [2.1, 0, 0] } },
  { id: 'classic', name: 'As it was', say: 'the game before this experiment', paint: {}, grey: 0, amb: t(0), dim: t(0), key: t(0), lamps: {}, shade: t(1), tones: [1, 1, 0, 0], face: [1, 1, 1, 0], ink: 0, far: [0, 0, 0, 0], halo: 1, mood: [0, 1, 0.7, 0], grit: [0.14, 0] },
  { id: 'mix', name: 'Saturday', say: 'the old paint box, with lamps that light things', grey: 0, paint: {
      livwall: '#a9dcb4', livceil: '#e9efd8', livfloor: '#c4855a', hallwall: '#c3b0e0', hallceil: '#e4daf0', hallfloor: '#bd8157', kitwall: '#f4e48c', kitceil: '#fbf6dc', kitfloor: '#5fa39a', bedwall: '#76a8d8', bedceil: '#a9cbe6', bedfloor: '#a8744f', parwall: '#f0d79a', parceil: '#f5e8c8', parfloor: '#a87450', shopwall: '#f4e2bc', shopdado: '#d2503f' },
    amb: [0.32, 0.42, 0.62], dim: [0.44, 0.46, 0.52], key: [0.84, 0.75, 0.46], lamps: { lobby: [0.8, 0.72, 0.78], court: [1.5, 1.2, 1.2], hall: [0.8, 0.72, 0.8], flat: [0.9, 0.8, 0.86], bridge: [0.9, 0.8, 0.86], wash: t(0.8), street: [3.3, 2.9, 2.0], low: [3.3, 2.9, 2.0], signs: t(3), shop: [2.4, 2.2, 1.4], homes: t(0.9), housebig: [0.5, 0.5, 0.55], houselamp: [3.4, 3.6, 3.9], bedbig: [0.5, 0.5, 0.55], bedlamp: [5.0, 5.0, 5.2] }, shade: [0.50, 0.46, 0.68], tones: [1.0, 0.10, 0.06, 0.55], face: [0.95, 1.3, 0.4, 0.35], ink: 0, far: [0.155, 0.150, 0.235, 0.30], halo: 0.9, mood: [0.35, 1.22, 0.5, 0.5], grit: [0.13, 0.04], wash: [0.7, 0.6] },
  { id: 'lamplit', name: 'Lamplight', say: 'quiet stone, dark teal round the edges, tomato doors, and yellow only where there is light', grey: 0.9, paint: {
      // underfoot
      road: '#a98c8e', road2: '#a18587', walk: '#957b7a', curb: '#ab9391', plaza: '#8d706c', hatch: '#75676a', deck: '#8d7a76', lawn: '#48663c', lawn2: '#547446', lawndk: '#36502f', soil: '#3b3524', pipe2: '#8a6a58',
      // stone
      hull: '#bdb0ae', hulllt: '#cec1bd', hulldk: '#9a8d8c', hullin: '#e2d3c4', stonecap: '#a5958e', stoneblue: '#b9aaa4', cream: '#c9b5a6', cream2: '#bda899', creamdk: '#a08c80', creamwarm: '#d3b9a0', plaster: '#c8b4a6',
      hullw: '#c2b4ac', hullwlt: '#d3c6bc', hullwdk: '#9f918a', hullb: '#afa6aa', hullblt: '#c1b9bb', hullbdk: '#8c8489', hullg: '#b3aba2', hullglt: '#c5beb4', hullgdk: '#918a82', hullr: '#c0aca8', hullrlt: '#d1bfba', hullrdk: '#9e8a87',
      rib: '#6c605f', riblt: '#7e716f', ribdk: '#4b4241', shutter: '#a79892', steel: '#a39892', pipe: '#7b6f6d', metal: '#b9aeaa', metaldk: '#7a706d', grey: '#9d928e', greydk: '#695f5d', chrome: '#cbc2be', chromedk: '#8c827e', chromelt: '#e8e1dc', offwhite: '#e6dccf', white: '#f3ebe0', awnwhite: '#efe0cf', bone: '#efe0c8', bonedk: '#c9b49c',
      // edges
      teal: '#2f5a78', tealdk: '#23435c', frame: '#2b4662', framedk: '#203449', gasket: '#2f5a74', gasketdk: '#234358', glassblue: '#5c8f98', lamp: '#34506e', lampdk: '#273c54', trash: '#3b5872', trashdk: '#2b4156', bench: '#c4573f', benchleg: '#3b4a4d', aquadk: '#2f6a70', aqua: '#4a9a9c', aqualt: '#7cc0b8',
      beam: '#34465a', beamdk: '#243242', bulk: '#3b4753', bulk2: '#4a5661', bulk3: '#29323b', farhull: '#3f4b58', farhull2: '#4d5a68',
      // tomato
      doorred: '#d4543f', doorpink: '#d4543f', doororange: '#d4543f', dooryellow: '#d4543f', doorblue: '#d4543f', doorpurple: '#d4543f', doorteal: '#d4543f', coral: '#d85845', corallt: '#f08a6c', coraldk: '#b8432f', red: '#c43f33', reddk: '#9c3024', awnred: '#c43f33', fascia: '#b53a30', clamp: '#d8703a', clampdk: '#ac4f22',
      // lamps
      lampglow: '#fff2a0', bulbon: '#fff0a8', bulbwarm: '#ffe08a', window: '#fbd060',
      // rooms seen through somebody's window: everything in them is a shade of lamplight
      wallin: '#f3cd7c', wallin2: '#e6b55e', wallcream: '#f6dc98', wallmint: '#eccb82', wallrose: '#f0c283', ceilin: '#fae6ae', floorin: '#b5793f', floorin2: '#a26a37', trimin: '#7c4a2c',
      // green things
      bush: '#44683c', bushdk: '#34532f', bushlt: '#5d8446', bushlo: '#2a4427', moss: '#3f6238', mosslt: '#5f8848', leaf: '#54803f', leafblue: '#3d6e4e', fern: '#467248', fernlt: '#8db56c', ferndk: '#31533a', lime: '#8fb352', limedk: '#6c8f40', plum: '#2c55a0', plumlt: '#4a7fd0', stalk: '#e2bda2', cap: '#34509a', caplt: '#5877c0', capdk: '#26386e', cap2: '#94485c', cap2lt: '#bf7280', cap2dk: '#6b3245', pale: '#dcb8a2', paledk: '#b58f7c', tulip: '#b9503f', tulipmd: '#cf7156', tuliplt: '#eda77e', blade: '#568040', blade2: '#467038', bladedk: '#365a30', blade2dk: '#3a5e33', edge: '#5a4a50', edgedk: '#43363e', edgelt: '#76626a', shade: '#7d5a48',
      // toys, washing, the tram
      petal: '#c9647c', petal3: '#a58fc4', cloth: '#c06c84', cloth3: '#6288b4', sky: '#5e95bd', skydk: '#46749a', scoot: '#8a7a9e', scootdk: '#665a7c', tram: '#efb93e', tramdk: '#b98529', tramlt: '#ffdb7c', tan: '#b98658',
      // number six
      livwall: '#b5a8a0', livceil: '#c9beb4', livfloor: '#5f6d92', hallwall: '#bdaea2', hallceil: '#d0c4b8', hallfloor: '#a9764a', kitwall: '#d9bf92', kitceil: '#e6d6b4', kitfloor: '#c49a66', bedwall: '#7f9fae', bedceil: '#c4cfcf', bedfloor: '#a9764a', parwall: '#cfa58c', parceil: '#dccbb8', parfloor: '#a9764a', rugblue: '#50608a', sheet: '#4f6a9c', cushion: '#c9582f', wood: '#a9683c', wooddk: '#7f4c2b',
      shopwall: '#dcc095', shopdado: '#b93a31', wallwarm: '#dcc095', wallwarm2: '#b93a31', counter: '#b93a31', countertop: '#e8d3b4',
      // Meridian
      mwall: '#b7a9a3', mwalllt: '#c9bcb4', mwalldk: '#948681', mrib: '#5b5150', mriblt: '#6f6462', mribdk: '#3f3837', mfloor: '#ab9a93', mfloor2: '#b9a9a0', mfloordk: '#8f807b', mteal: '#2f5672', mtealdk: '#234156', mceil: '#9a8c87', aptwall: '#c9b8aa', aptwalldk: '#a29184', lattice: '#5f6b72', latticedk: '#475157', carpet: '#2c6972', carpetdk: '#204e57', carpetlt: '#468a8b', tow1: '#b3a49d', tow1lt: '#c5b7ae', tow1dk: '#8f817c', tow3: '#a99c99', tow3lt: '#bcafab', tow3dk: '#867a78', cityp: '#766b69', glassdoor: '#8fc0bb' },
    amb: [0.36, 0.33, 0.36], dim: [0.42, 0.39, 0.37], key: [0.32, 0.30, 0.28], lamps: { lobby: [1.3, 1.2, 1.0], court: [1.6, 1.4, 1.2], hall: [1.3, 1.2, 1.0], flat: [1.2, 1.1, 0.95], bridge: [1.3, 1.2, 1.0], wash: t(1), street: [1.35, 1.25, 1.1], low: [2.3, 1.75, 1.2], signs: t(1.2), shop: [1.5, 1.5, 1.25], homes: [1.2, 1.15, 0.95], housebig: [0.62, 0.58, 0.5], houselamp: [2.6, 2.6, 2.3], bedbig: [0.62, 0.58, 0.5], bedlamp: [3.6, 3.4, 3.0] }, shade: [0.56, 0.52, 0.62], tones: [1.0, 0.16, 0.06, 0.45], face: [0.95, 1.35, 0.4, 0.35], ink: 0, far: [0.045, 0.045, 0.055, 0.25], halo: 0.9, mood: [0.55, 0.95, 0.5, 0.6], grit: [0.13, 0.05], wash: [0.6, 0.45], own: true },
  { id: 'tidy', name: 'Tidy', say: 'the same game with the purple and the mustard cleaned off', grey: 0.8, paint: { ...STATION,
      livwall: '#c9c0ac', livceil: '#d3d1c6', sheet: '#5c6c88', livfloor: '#9c7558', hallwall: '#c7c0ac', hallceil: '#d6d2c4', hallfloor: '#94705a', kitwall: '#c4ccb4', kitceil: '#dad8c8', kitfloor: '#8f7a68', bedwall: '#9db4b8', bedceil: '#cfd4ce', bedfloor: '#8a6f5d', parwall: '#cda596', parceil: '#d8d0c4', parfloor: '#8d6f5f', shopwall: '#d9c9a8', shopdado: '#b9583f', wallin: '#cbb994', wallin2: '#ad8a68', ceilin: '#d6d0bf', floorin: '#99735a', floorin2: '#8c6b56', trimin: '#6f5142', wallcream: '#d6ceb8', wallmint: '#a3b9ae', wallrose: '#cda898' },
    amb: t(0.50, 0.95, 1, 1.06), dim: t(0.34, 0.97, 1, 1.05), key: t(0.52, 1.02, 1, 0.95), lamps: { lobby: t(0.7), court: t(1.0), hall: t(0.7), flat: t(0.8), bridge: t(0.8), wash: t(0.75), street: t(1.1), low: t(1.1), signs: t(0.9), shop: t(0.62), homes: t(0.8), housebig: t(0.62), houselamp: t(0.8), bedbig: t(0.62), bedlamp: t(0.8) }, shade: [0.58, 0.63, 0.70], tones: [1.0, 0.10, 0.10, 0.45], face: [0.95, 1.3, 0.35, 0.35], ink: 0, far: [0.030, 0.036, 0.042, 0.35], halo: 0.7, mood: [0.15, 0.9, 0.6, 0.45], grit: [0.14, 0] },
  { id: 'dark', name: 'After dark', say: 'the lamps do all the work', grey: 0.85, paint: { ...STATION,
      livwall: '#adadab', livceil: '#b6b7b3', rugblue: '#35505f', sheet: '#4c5f74', livfloor: '#7d6654', hallwall: '#a9afa9', hallceil: '#babdb6', hallfloor: '#766358', kitwall: '#aebba0', kitceil: '#c0c4b6', kitfloor: '#6f7a78', bedwall: '#7f9cad', bedceil: '#9fb1b8', bedfloor: '#6c6664', parwall: '#b98f82', parceil: '#c4bcb0', parfloor: '#7b6051', shopwall: '#c6b596', shopdado: '#a54c37', wallin: '#b8a88a', wallin2: '#94755a', ceilin: '#c2bcad', floorin: '#87644d', floorin2: '#7a5c49', trimin: '#5f4538', wallcream: '#c2bba7', wallmint: '#8fa59b', wallrose: '#b99487' },
    amb: t(0.115, 0.65, 1, 1.35), dim: t(0.10, 0.65, 1, 1.40), key: t(0.085, 0.82, 1, 1.22), lamps: { lobby: [1.7, 1.55, 1.6], court: [2.3, 2.1, 2.1], hall: [1.5, 1.4, 1.5], flat: [2.0, 1.8, 1.9], bridge: [1.7, 1.55, 1.6], wash: [1.4, 1.5, 1.7], street: t(2.3), low: t(2.3), signs: t(1.9), shop: t(0.85), homes: t(1.5), housebig: t(0.10), houselamp: [2.2, 2.0, 2.1], bedbig: t(0.05), bedlamp: [3.4, 3.0, 3.0] }, shade: [0.42, 0.50, 0.62], tones: [1.1, 0.30, 0.22, 0.45], face: [0.55, 1.2, 0.5, 0.7], ink: 0, far: [0.012, 0.016, 0.022, 0.55], halo: 1, mood: [1.1, 1.1, 0.5, 0.7], grit: [0.12, 0.05] },
  { id: 'paint', name: 'Ink and paint', say: 'people in ink, places in paint', grey: 0.9, paint: { ...STATION,
      livwall: '#a9b1ae', livceil: '#b9bfbb', livfloor: '#6d5f56', sheet: '#46697a', rugblue: '#3c6a72', hallwall: '#a3aaa6', hallceil: '#b4b8b3', hallfloor: '#66605a', kitwall: '#a9bb9d', kitceil: '#bcc0b2', kitfloor: '#5f6f70', bedwall: '#7899b0', bedceil: '#8fa9b9', bedfloor: '#5f5f63', parwall: '#b69188', parceil: '#bdb1a8', parfloor: '#6b5b55', shopwall: '#a7aba8', shopdado: '#b5402f', wallin: '#adaa9c', wallin2: '#8b7a68', ceilin: '#b8b6aa', floorin: '#6f6056', floorin2: '#675a52', trimin: '#5a463c', wallcream: '#b9b6a6', wallmint: '#94aca4', wallrose: '#b99a8f' },
    amb: [0.20, 0.285, 0.34], dim: [0.12, 0.18, 0.23], key: t(0.26, 0.98, 1, 1.0), lamps: { lobby: [1.6, 1.5, 1.6], court: [2.0, 1.9, 2.0], hall: [1.5, 1.42, 1.55], flat: [1.9, 1.75, 1.9], bridge: [1.6, 1.5, 1.6], wash: [1.4, 1.5, 1.7], street: t(1.9), low: t(1.9), signs: t(1.7), shop: t(0.85), homes: t(1.3), housebig: t(0.4), houselamp: [2.1, 1.95, 2.1], bedbig: t(0.4), bedlamp: [3.0, 2.7, 2.8] }, shade: [0.50, 0.57, 0.67], tones: [0.8, 0.16, 0.12, 0.5], face: [0.78, 1.25, 0.42, 0.5], ink: 1, far: [0.030, 0.050, 0.060, 0.6], halo: 0.9, mood: [0.9, 1.1, 0.5, 0.6], grit: [0.13, 0.07], cel: true },
]

// --- mixing paint
const lin = (v: number) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4), srgb = (v: number) => (v <= 0.0031308 ? v * 12.92 : 1.055 * Math.max(v, 0) ** (1 / 2.4) - 0.055), hex = (h: string) => parseInt(h.slice(1), 16)
/** the same colour with the violet taken out. Teals, reds and yellows are left as they are */
function plain(h: string, k: number): string {
  const n = hex(h), [r, g, b] = [n >> 16, (n >> 8) & 255, n & 255].map(v => lin(v / 255)), L = Math.cbrt(0.4122 * r + 0.5363 * g + 0.0815 * b), M = Math.cbrt(0.2119 * r + 0.6807 * g + 0.1074 * b), S = Math.cbrt(0.0883 * r + 0.2817 * g + 0.63 * b)
  let l = 0.2105 * L + 0.7936 * M - 0.0041 * S, a = 1.978 * L - 2.4286 * M + 0.4506 * S, c = 0.0259 * L + 0.7828 * M - 0.8087 * S; const C = Math.hypot(a, c), H = (Math.atan2(c, a) * 180) / Math.PI, violet = H < -32 && H > -79 ? 1 : H >= -32 && H < 5 && C < 0.05 ? 0.8 : 0, q = 1 - k * violet * (C < 0.09 ? 1 : 0.35); a = a * q - 0.004 * k * violet; c *= q
  const l_ = (l + 0.3963 * a + 0.2158 * c) ** 3, m_ = (l - 0.1056 * a - 0.0639 * c) ** 3, s_ = (l - 0.0895 * a - 1.2915 * c) ** 3; const o = [4.0767 * l_ - 3.3077 * m_ + 0.231 * s_, -1.2685 * l_ + 2.6098 * m_ - 0.3413 * s_, -0.0042 * l_ - 0.7034 * m_ + 1.7076 * s_].map(v => Math.round(Math.min(1, Math.max(0, srgb(v))) * 255)); return '#' + ((o[0] << 16) | (o[1] << 8) | o[2]).toString(16).padStart(6, '0')
}
const tables = new Map<string, Map<number, number>>()
function table(L: Look) { let m = tables.get(L.id); if (!m) { m = new Map(); for (const [k, v] of Object.entries(PAL)) { const to = L.paint[k as Name] ?? plain(v, L.grey); if (!m.has(hex(v)) || L.paint[k as Name]) m.set(hex(v), hex(to)) } tables.set(L.id, m) } return m }

/** a few names, and what they're painted instead, in one particular place */ export type Coat = Partial<Record<Name, string>> | Record<string, string>
let coats: Coat[] = [], tinAt: ((x: number, y: number, z: number) => number) | null = null; const local = new Map<string, Map<number, number>>()
/** some of what's about to arrive belongs to somebody, and they have their own ideas */
export function owners(c: Coat[], at: typeof tinAt) { coats = c; tinAt = at; local.clear() }
function theirs(i: number) { const k = look.id + i; let m = local.get(k); if (!m) { m = new Map(table(look)); for (const [n, h] of Object.entries(coats[i - 1])) m.set(hex(PAL[n as Name]), hex(h!)); local.set(k, m) } return m }
/** the paint list has changed: mix it again (for trying things out) */
export const forget = () => { tables.clear(); local.clear() }
/** everything that has been painted so far, with what it was painted to begin with */
interface Was { c: Uint8Array; /** whose tin each bit gets, if it's anybody's */ own?: Uint8Array; /** the spare byte: how it was, what it's made of, and which of those is in there now */ f?: THREE.BufferAttribute; warm?: Uint8Array; stuff?: Uint8Array; on?: boolean }
const stock = new Map<THREE.BufferAttribute, Was>(); export let look = LOOKS[0]
function coat(a: THREE.BufferAttribute, w: Was) {
  if (w.f && w.on !== !!look.way?.matter) { w.on = !w.on; if (w.on) w.stuff ??= stuffOf(w.c); const o = w.f.array as Uint8Array, from = (w.on ? w.stuff : w.warm)!; for (let i = 0, k = 0; k < from.length; i += 4, k++) o[i] = from[k]; w.f.needsUpdate = true }
  const was = w.c, o = a.array as Uint8Array; if (look.id === 'classic') o.set(was); else { const all = table(look), own = look.own ? w.own : undefined; let m = all, k0 = -1, v0 = 0, t0 = 0; for (let i = 0; i < was.length; i += 4) { const k = (was[i] << 16) | (was[i + 1] << 8) | was[i + 2], t = own ? own[i >> 2] : 0; if (t !== t0) { t0 = t; m = t ? theirs(t) : all; k0 = -1 } if (k !== k0) { k0 = k; v0 = m.get(k) ?? k } o[i] = v0 >> 16; o[i + 1] = (v0 >> 8) & 255; o[i + 2] = v0 & 255 } } a.needsUpdate = true }
/** new scenery on its way in */
export function stockUp(g: THREE.BufferGeometry, /** windows keep something else in the spare byte */ solid = true, /** where it stands, if it's part of the street */ at?: THREE.Matrix4) {
  const a = g.getAttribute('color') as THREE.BufferAttribute | undefined; if (!a || stock.has(a) || !(a.array instanceof Uint8Array) || a.itemSize !== 4) return; const w: Was = { c: a.array.slice() }, f = g.getAttribute('_fx') as THREE.BufferAttribute | undefined
  if (solid && f && f.array instanceof Uint8Array && f.itemSize === 4 && f.count === a.count) { w.f = f; w.warm = new Uint8Array(f.count); for (let i = 0; i < f.count; i++) w.warm[i] = f.array[i * 4]; w.on = false }
  if (at && tinAt) { const p = g.getAttribute('position'), v = new THREE.Vector3(), o = new Uint8Array(p.count); let any = false; for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(at); if ((o[i] = tinAt(v.x, v.y, v.z))) any = true } if (any) w.own = o }
  stock.set(a, w); if (look.id !== 'classic') coat(a, w)
}
/** anybody else who wants to know when everything's been repainted */
export const relit = new Set<(l: Look) => void>()
export function setLook(id: string, air: Air | null) {
  look = LOOKS.find(l => l.id === id) ?? LOOKS[0]; const L = look; for (const [a, was] of stock) coat(a, was); const w = L.way; U.uStyle.value = w ? w.style : L.id === 'classic' ? 0 : 1
  U.uPenP.value.fromArray(w?.penP ?? [1, 0, 0, 1e5]); U.uPenW.value.fromArray(w?.penW ?? [1, 0, 0, 1e5]); U.uPenI.value = w?.penI ?? 1; U.uCutI.value.x = w ? w.penW[0] : 1; U.uBlur.value = w?.blur ?? 0; U.uMatter.value = w?.matter ?? 0; U.uSky.value.fromArray(w?.sky ?? [1, 0, 0]); if (w) { U.uDome.value.fromArray(w.dome); U.uFloor.value.fromArray(w.floor); U.uHollow.value.fromArray(w.hollow); U.uForm.value.fromArray(w.form); U.uFormW.value.fromArray(w.formW); U.uFilm.value.fromArray(w.film ?? [1, 0, 1, 0]); U.uCoat.value.fromArray(w.coat ?? [0, 0, 0, 0]) }
  U.uAmb.value.fromArray(L.amb); U.uDim.value.fromArray(L.dim); U.uKeyC.value.fromArray(L.key); U.uShade.value.fromArray(L.shade); U.uTones.value.fromArray(L.tones); U.uFace.value.fromArray(L.face); U.uInkLit.value = L.ink; U.uFar.value.fromArray(L.far); U.uHalo.value = L.halo; U.uMood.value.fromArray(L.mood); U.uGrit.value.fromArray(L.grit); U.uCel.value = L.cel ? 1 : 0; U.uWash.value.fromArray(L.wash ?? [0, 0]); U.uSpill.value = L.spill ?? 0.5; air?.mix(L.lamps); for (const f of relit) f(L)
}
