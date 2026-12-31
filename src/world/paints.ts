/** Whose house is whose. The street was built all at once, out of the same tin; the people in it weren't. Every home has a colour for upstairs, a deeper one for downstairs
 * (where the scooters lean), one for its edges, and a front door. Nothing's rebuilt for this: it's only a matter of which tin the brush goes in when it gets to number eleven. */
import type { Coat } from '../render/look'

/** where a home stands: middle, which way it faces (as its room's anchor does), how far it goes left, front, right and back of that; how high its ground floor is */
interface Home { n: number; at: [number, number, number]; ground: number; box: [number, number, number, number]; up: number; wall: string; skirt: string; edge: string; door: string }
const HOMES: Home[] = [
  // the Lane
  { n: 6, at: [-51.6, -6.0, 1.5708], ground: 0.12, box: [-6.2, -5.4, 6.0, 7.3], up: 2.9, wall: '#ecd3a6', skirt: '#cda678', edge: '#b2402f', door: '#d8503a' }, // cream, with a red edge to everything. You can see it from the tram
  { n: 1, at: [-34.9, -7.5, -1.5708], ground: 0.12, box: [-6.2, -5.0, 6.0, 6.2], up: 2.9, wall: '#e2a07c', skirt: '#cf8a6c', edge: '#6e3a52', door: '#f0b040' },
  { n: 10, at: [-45.115, 10.025, 2.6354], ground: 0.12, box: [-4.9, -5.2, 4.9, 3.9], up: 2.4, wall: '#e6a9a4', skirt: '#b9696c', edge: '#6a2f44', door: '#3f7fa0' },
  { n: 11, at: [-35.952, 10.601, 3.194], ground: 0.12, box: [-4.6, -4.8, 4.6, 3.7], up: 2.68, wall: '#b4d0ae', skirt: '#7ba58a', edge: '#b85a26', door: '#e8812f' },
  { n: 12, at: [-38.283, -20.931, -1.0821], ground: 0.86, box: [-3.6, -4.6, 3.6, 3.4], up: 2.4, wall: '#beaede', skirt: '#8b79b4', edge: '#4b3868', door: '#ea8fae' },
  { n: 13, at: [-48.774, -27.615, -0.1745], ground: 1.3, box: [-5.4, -5.2, 5.4, 4.0], up: 2.9, wall: '#a3c6de', skirt: '#6a90b4', edge: '#2f4a7a', door: '#efae48' },
  { n: 14, at: [-59.9, -25.134, 0.5236], ground: 1.4, box: [-4.5, -5.0, 4.5, 3.7], up: 2.4, wall: '#d6d6a2', skirt: '#9aa26c', edge: '#5d5a34', door: '#b04468' },
  { n: 9, at: [-26.9, 4.2, 1.5708], ground: 0.12, box: [-5.2, -6.0, 5.2, 6.0], up: 3.2, wall: '#d9b8c4', skirt: '#d3c1b0', edge: '#6c3f66', door: '#d8503a' },
  // and the Parade
  { n: 21, at: [-10.8, -8.3, 1.5708], ground: 0.12, box: [-5.6, -4.6, 5.6, 5], up: 3.1, wall: '#dd9a80', skirt: '#c4806a', edge: '#5e3440', door: '#d8503a' },
  { n: 2, at: [-6.042, -23.908, 1.1639], ground: 0.12, box: [-5, -5.2, 5.6, 5], up: 2.84, wall: '#c9b2d8', skirt: '#a08cb8', edge: '#4c3a6a', door: '#ea8fae' },
  { n: 3, at: [0.969, -34.705, 0.7717], ground: 0.12, box: [-6, -4.8, 6.4, 5.2], up: 2.8, wall: '#e9cf9c', skirt: '#c9a06a', edge: '#a8502c', door: '#e8812f' },
  { n: 4, at: [12.345, -41.867, 0.2964], ground: 0.12, box: [-6.6, -5, 6.4, 4.4], up: 2.84, wall: '#e6a9a4', skirt: '#c07a7a', edge: '#6a2f44', door: '#b04468' },
  { n: 5, at: [21.6, -22.4, 3.1416], ground: 0.12, box: [-6.2, -4.7, 5, 5.4], up: 2.78, wall: '#b4d0ae', skirt: '#86ad8e', edge: '#3f6248', door: '#efae48' },
  { n: 7, at: [11.868, 20.031, -1.9717], ground: 0.12, box: [-5, -5, 5, 5], up: 2.8, wall: '#e2a07c', skirt: '#c07c60', edge: '#6e3a52', door: '#3f7fa0' },
  { n: 8, at: [10.7, 7.6, -1.5708], ground: 0.12, box: [-6, -4.6, 6, 4.6], up: 2.8, wall: '#a3c6de', skirt: '#7499ba', edge: '#2f4a7a', door: '#efae48' },
]
/** lighter or darker, and a touch warmer or cooler with it, the way it goes when the same tin catches the light */
function tone(h: string, k: number) { const n = parseInt(h.slice(1), 16), c = [n >> 16, (n >> 8) & 255, n & 255].map((v, i) => Math.round(k > 0 ? v + (255 - v) * k * [1, 0.94, 0.86][i] : v * (1 + k * [1, 1.02, 0.86][i]))); return '#' + c.map(v => Math.min(255, Math.max(0, v)).toString(16).padStart(2, '0')).join('') }
const STONE = ['hull', 'hullw', 'hullb', 'hullg', 'hullr'], DOORS = ['coral', 'doorred', 'doorpink', 'doororange', 'dooryellow', 'doorblue', 'doorpurple', 'doorteal', 'doorgreen']
const tins = (wall: string, edge: string, door: string) => { const t: Record<string, string> = {}; for (const s of STONE) { t[s] = wall; t[s + 'lt'] = tone(wall, 0.22); t[s + 'dk'] = tone(wall, -0.22) } t.edge = t.gasket = edge; t.edgelt = tone(edge, 0.16); t.edgedk = t.gasketdk = tone(edge, -0.24); for (const d of DOORS) t[d] = door; t.corallt = tone(door, 0.25); t.coraldk = tone(door, -0.2); return t }
/** two tins to a house: 1, 2 for the first one, 3, 4 for the next */
export const COATS: Coat[] = HOMES.flatMap(h => [tins(h.skirt, h.edge, h.door), tins(h.wall, h.edge, h.door)])
const near = HOMES.map(h => ({ h, c: Math.cos(h.at[2]), s: Math.sin(h.at[2]) }))
/** which tin does this bit get? 0: whatever everything else is painted */
export function tinAt(x: number, y: number, z: number) {
  let best = 0, deep = -9; for (let i = 0; i < near.length; i++) {
    const { h, c, s } = near[i], dx = x - h.at[0], dy = -(z - h.at[1]); if (dx * dx + dy * dy > 130) continue; const u = dx * c + dy * s, v = -dx * s + dy * c, up = y - h.ground > h.up, [l, f, r, b] = h.box, m = up ? 1.0 : 0, in_ = Math.min(u - l + m, r - u + m, v - f + m, b - v + m)
    if (in_ > 0 && in_ > deep && (y > h.ground + 0.5 || v > f + 1.0)) { deep = in_; best = i * 2 + (up ? 2 : 1) }
  } return best
}
