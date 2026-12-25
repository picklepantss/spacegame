/** Small drawings for a small screen. */
import { art, H, Pixels, W } from './pixels'

type Way = (p: Pixels, x: number, y: number, t: number, k: number) => void
const blink = (t: number, o = 0) => (t + o) % 3.7 < 0.13
const eyes = (p: Pixels, x: number, y: number, g: number, t: number, o = 0, lx = 0) => { for (const s of [-1, 1]) { if (blink(t, o)) p.box(x + s * g - 2, y, 5, 1, 3); else { p.disc(x + s * g, y, 3, 0); p.dot(x + s * g + lx, y, 3); p.dot(x + s * g + lx, y + 1, 3); p.dot(x + s * g + lx + 1, y, 3); p.dot(x + s * g + lx + 1, y + 1, 3) } } }
const blob = (p: Pixels, x: number, y: number, w: number, h: number, t: number) => { for (let j = 0; j < h; j++) { const v = (j + 0.5) / h * 2 - 1, r = Math.round((w / 2) * Math.pow(Math.max(0, 1 - Math.abs(v) ** 2.6), 0.42)); p.box(x - r, y + j, r * 2 + 1, 1, t) } }
const lump = (p: Pixels, x: number, y: number, w: number, h: number, t: number) => { blob(p, x, y - 2, w + 4, h + 4, 3); blob(p, x, y, w, h, t) }
export const ICON: Record<'people' | 'post' | 'map' | 'notes' | 'noise', Way> = {
  people: (p, x, y, t) => { const a = Math.round(Math.sin(t * 2.2) * 1.4), b = Math.round(Math.sin(t * 2.2 + 1.7) * 1.4); p.line(x + 13, y - 14 + b, x + 17, y - 25 + b, 3); p.disc(x + 17, y - 26 + b, 2, 2); lump(p, x + 13, y - 13 + b, 28, 27, 1); eyes(p, x + 13, y - 3 + b, 5, t, 1.6, -1); p.box(x + 10, y + 5 + b, 6, 1, 3); p.dot(x + 9, y + 4 + b, 3); p.dot(x + 16, y + 4 + b, 3); for (const s of [-1, 1]) { p.line(x - 12 + s * 5, y - 14 + a, x - 12 + s * 9, y - 22 + a, 3); p.disc(x - 12 + s * 9, y - 23 + a, 2, 3) } lump(p, x - 12, y - 12 + a, 32, 30, 2); eyes(p, x - 12, y - 1 + a, 6, t, 0, 1); if (t % 4 < 2.6) p.box(x - 15, y + 9 + a, 7, 1, 3); else p.disc(x - 12, y + 9 + a, 3, 3) },
  post: (p, x, y, t, n) => { const f = Math.sin(t * 9) * 4, u = Math.round(Math.sin(t * 2) * 2); for (const s of [-1, 1]) { for (let i = 0; i < 4; i++) p.line(x + s * 19, y - 4 + u + i * 2, x + s * (33 - i * 3), Math.round(y - 11 + u - f + i * 4), i % 3 ? 1 : 3) } p.slab(x - 21, y - 14 + u, 43, 30, 3); p.box(x - 19, y - 12 + u, 39, 26, 0); for (let i = 0; i < 20; i++) { p.dot(x - 19 + i, y - 12 + u + Math.round(i * 0.75), 3); p.dot(x + 19 - i, y - 12 + u + Math.round(i * 0.75), 3); p.dot(x - 19 + i, y - 11 + u + Math.round(i * 0.75), 1); p.dot(x + 19 - i, y - 11 + u + Math.round(i * 0.75), 1) } p.disc(x, y + 5 + u, 4, 2); p.dot(x - 1, y + 4 + u, 0); p.dot(x + 2, y + 4 + u, 0); if (n) { p.disc(x + 20, y - 14 + u, 8, 3); p.mid(String(Math.min(n, 9)), y - 17 + u, 0, { x: x + 21, bold: true }) } for (const s of [-1, 1]) { p.line(x + s * 7, y + 15 + u, x + s * 7, y + 21 + u, 3); p.box(x + s * 7 - 1, y + 21 + u, 4, 2, 3) } },
  map: (p, x, y, t) => { p.disc(x, y + 1, 26, 3); p.disc(x, y + 1, 24, 0); for (let j = -24; j < 25; j++) for (let i = -24; i < 25; i++) { if (i * i + j * j > 560) continue; const a = Math.abs(i + Math.sin(j * 0.14) * 7) < 4 || Math.hypot(i, j - 12) < 9 && Math.hypot(i, j - 12) > 4; if (a) p.dot(x + i, y + 1 + j, 2); else if ((i * 3 + j) % 7 === 0) p.dot(x + i, y + 1 + j, 1) } for (const [a, b] of [[-15, -9], [13, -12], [-14, 6], [15, 3], [11, 17]]) { p.box(x + a - 4, y + b - 2, 9, 7, 3); p.box(x + a - 3, y + b - 1, 7, 5, 1); p.dot(x + a, y + b + 1, 3) } const s = Math.round(Math.abs(Math.sin(t * 3)) * 5); p.disc(x + 1, y - 9 - s, 6, 3); p.disc(x + 1, y - 9 - s, 4, 1); p.disc(x + 1, y - 9 - s, 1, 3); p.box(x, y - 3 - s, 3, 4, 3); p.dot(x + 1, y + 1 - s, 3) },
  notes: (p, x, y, t) => { p.slab(x - 17, y - 20, 34, 44, 3); p.box(x - 15, y - 16, 30, 38, 0); for (let i = 0; i < 5; i++) { p.box(x - 13 + i * 6, y - 23, 2, 7, 3); p.box(x - 12 + i * 6, y - 22, 1, 5, 1) } for (let i = 0; i < 4; i++) { p.slab(x - 12, y - 11 + i * 8, 5, 5, 0, 3); if (i < 2) p.text('\u2713', x - 12, y - 13 + i * 8, 2); const n = i === 2 ? Math.round((t * 6) % 26) : [15, 12, 0, 0][i]; if (i < 3) p.box(x - 4, y - 9 + i * 8, Math.min(16, n), 1, i < 2 ? 2 : 3) } const n = Math.min(16, Math.round((t * 6) % 26)), a = x - 4 + n, b = y + 6 - (t * 20 % 2 < 1 ? 0 : 1); for (let i = 0; i < 13; i++) { p.box(a + i, b - i - 2, 3, 3, i < 2 ? 3 : i > 10 ? 2 : 1); p.dot(a + i - 1, b - i - 2, 3); p.dot(a + i + 2, b - i, 3) } },
  noise: (p, x, y, t, k) => { const u = Math.sin(t * 7) * 2, o = Math.sin(t * 3.1) > -0.2; p.line(x - 6, y - 16, x - 9, y - 27, 3); p.line(x + 6, y - 16, x + 9, y - 27, 3); p.disc(x - 9, y - 28, 2, 2); p.disc(x + 9, y - 28, 2, 2); lump(p, x, y - 16, 34, 34, k === 1 ? 2 : 1); eyes(p, x, y - 5, 7, t, 0, Math.sin(t) > 0.4 ? 1 : 0); if (o) { p.disc(x, y + 8, 5, 3); p.box(x - 2, y + 10, 5, 2, 1) } else p.box(x - 4, y + 8, 9, 1, 3); for (const s of [-1, 1]) if (o) { p.text('\u266A', x + s * 28 - 2, Math.round(y - 14 + u * s), 3); p.text('\u266A', x + s * 32 - 2, Math.round(y + 4 - u * s), 2) } },
}
/** a pattern for behind somebody's head. Everybody's got their own */
const WAYS: Record<string, (i: number, j: number, t: number) => number> = {
  early: (i, j, t) => (Math.floor(((Math.atan2(j, i) + t * 0.4) / Math.PI) * 9 + 90) % 2 ? 1 : 0), mum: (i, j, t) => { const a = ((i + t * 5) % 18 + 18) % 18 - 9, b = ((j + Math.floor((i + t * 5) / 18) * 9) % 18 + 18) % 18 - 9; return Math.hypot(a, b) < 4 ? 1 : 0 },
  dad: (_i, j, t) => ((((j + t * 4) % 12) + 12) % 12 < 5 ? 1 : 0), nib: (i, j, t) => (Math.floor((i + 400) / 8) + Math.floor((j + 400 + t * 6) / 8)) % 2, plunk: (i, j, t) => (Math.sin(i * 0.16 + Math.sin(j * 0.12) * 2 + t * 0.5) > 0.2 ? 1 : 0), iris: (i, j, t) => ((((i + j + t * 7) % 14) + 14) % 14 < 5 ? 1 : 0),
  nino: (i, j) => ((((i % 16) + 16) % 16 < 6 ? 1 : 0) + (((j % 16) + 16) % 16 < 6 ? 1 : 0) > 1 ? 2 : ((i % 16) + 16) % 16 < 6 || ((j % 16) + 16) % 16 < 6 ? 1 : 0), dreel: (i, j, t) => (Math.abs((((i + (Math.floor(j / 10) % 2) * 9) % 18) + 18) % 18 - 9) < 3 - Math.abs((((j + t * 2) % 10) + 10) % 10 - 5) * 0.6 ? 1 : 0), vander: (i, j, t) => (Math.abs(((((i + 9 * Math.sin(j * 0.2 + t * 0.6)) % 16) + 16) % 16) - 8) < 2 ? 1 : 0), fenn: (i, j) => (((i % 11) + 11) % 11 < 1 || ((j % 11) + 11) % 11 < 1 ? 1 : 0),
  gran: (i, j, t) => (Math.abs((((i + (Math.abs((((j + t * 5) % 12) + 12) % 12 - 6))) % 10) + 10) % 10 - 5) < 2 ? 1 : 0), lane: (i, j, t) => (Math.floor(Math.hypot(i, j) / 6 - t * 1.2 + 200) % 2 ? 1 : 0),
}
export function spin(p: Pixels, cx: number, cy: number, r: number, id: string, t: number, w = W) { const f = WAYS[id] ?? WAYS.lane, x0 = Math.max(0, cx - r), x1 = Math.min(w, cx + r), y0 = Math.max(0, cy - r), y1 = Math.min(H, cy + r); for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) p.dot(x, y, f(x - cx, y - cy, t)) }
/** Gran, by Ham, from memory */
export const GRAN = art(`
              ######
          ####------####
        ##--#----#----#-##
       #-#----##----#-----#
      #----##----#-----##--#
     #--#------#---##----#--#
     #-----#..........#-----#
    #--#-#..............#-#--#
    #---#................#---#
    #-##..######..######..##-#
    #-#..#......##......#..#-#
     ##..#..##..##..##..#..##
      #..#..##..##..##..#..#
     ##..#......##......#..##
     #....######..######....#
     #.........--...........#
      #.......----.........#
      #...#..........#....#
       #...##......##....#
        #....######.....#
         ##...........##
           ####...####
        ####++#####++####
      ##+++-+++++++-+++++##
     #++-+++-+++++-+++-++++#
    #+++++-+++-+-+++-+++-+++#
   #++-+-+++-+++++-+++-+-+++#`)
/** the people who look after the lane, or say they do */
export const LANE = art(`
         ##########
       ##..........##
     ##..............##
    #......######......#
   #.....##------##.....#
  #.....#---#--#---#.....#
  #....#----#--#----#....#
 #.....#------------#.....#
 #....################....#
 #...#++++++++++++++++#...#
 #...#+##+##+##+##+##+#...#
 #...#++++++++++++++++#...#
 #....################....#
  #......#........#......#
  #.....#..........#.....#
   #...###........###...#
    #..................#
     ##..............##
       ##..........##
         ##########`)
/** and the ones nobody asked */
export const SPAM = art(`
     #.#          #.#
      #            #
      ##          ##
     ####################
   ##....................##
  #...####........####.....#
 #...#....#......#....#.....#
 #...#.##.#......#.##.#.....#
 #...#.##.#..--..#.##.#.....#
 #....####..----..####......#
 #..........................#
 #..######################..#
 #..#.##.##.##.##.##.##.##..#
 #...#.##.##.##.##.##.##.#..#
  #...###################..#
   ##....................##
     ####################
      #+#            #+#
     #++#            #++#
     ####            ####`)
