/** The four of them, as chalk lines. */
import { Pen, shut, Track } from './track'

const bypass = () => new Track([shut((a, b, c) => new Pen(0, 0, 0, 0, 5.8)
  .go(52).turn(80, 30, 3).mark('shops').go(a, 7).mark('loop').loop(12.5, 15).go(26).turn(100, 24, -4).go(18).mark('chicane').turn(-72, 23, 3).turn(72, 23, 2).mark('jump').go(b, -2).turn(90, 28, -4).go(16).mark('roll').roll(56, 1, 4).go(34, c).turn(90, 30))])
const dish = () => new Track([shut((a, b, c) => new Pen(0, 0, 0, 0, 5.8)
  .go(44).turn(62, 44, 6).turn(62, 44, 6).go(14).mark('moon').round(15, 16).go(22).turn(56, 30, 2).mark('jump').go(a, -3).mark('chicane').turn(-72, 22).turn(72, 22).go(18).turn(110, 26, -5).mark('oven').go(b, c).turn(70, 34))])
const drain = () => new Track([
  new Pen(0, 0, 0, 0, 5.8).go(74).turn(95, 26, 3).mark('ducks').go(40, 2).turn(-70, 24).go(24).mark('whirl').turn(150, 30, -4).wide(5.2).turn(170, 23, -8).turn(170, 17, -9).wide(4.6).turn(120, 13, -7).go(10, -4),
  new Pen(3000, 0, 0, 0, 4.8).go(26).wide(5.6).mark('socks').roll(58, -1, 5).go(16).turn(-110, 26, 4).mark('jump').go(46, -1).turn(100, 24).go(26).wide(4.6).go(10),
  new Pen(6000, 0, 0, 0, 4.8).go(24).wide(5.8).mark('tea').turn(80, 26, 4).go(24).mark('loop').loop(11.5, 14).go(20).turn(-90, 24).go(30, -3).wide(4.8).go(12)])
const bed = () => new Track([shut((a, b, c) => new Pen(0, 0, 0, 0, 5.8)
  .go(84).mark('roll').roll(60, -1, 5).go(16).turn(96, 27, 5).mark('slippers').go(26, 4).mark('loop').loop(11, 14).go(8).loop(11, 14).go(18).turn(124, 25, -3).mark('jump').go(a, -8).mark('snore').turn(-100, 24, -3).go(12).mark('ball').round(13, 15).go(16).turn(130, 25, 2).go(b, c).turn(110, 30))])
export const ROADS = { bypass, dish, drain, bed }
