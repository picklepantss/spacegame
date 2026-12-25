/**
 * Short authored moments. The systems underneath make any gesture work on anybody; comedy is in the timing, and timing is written by hand.
 * Every scene leaves people as it found them, however it ends, so any of them can be interrupted.
 */
import * as THREE from 'three'
import { clamp, damp, dampAngle, smooth } from '../core/math'
import type { Script } from './director'
import type { Emotion } from './expressions'
import type { Fx } from './fx'
import type { Performer, Target } from './performer'

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z)
/** whatever is putting the scene on: the rehearsal room, or the street */
export interface Stage {
  fx: Fx
  /** somebody speaks. Returns how long it takes to say */ line(p: Performer, text: string, e?: Emotion, k?: number): number
  sound(what: string, at: THREE.Vector3): void
}
export const face = (p: Performer): Target => () => p.b.bonePos('head').add(V(0, 0.16, 0))
const at = (o: THREE.Object3D): Target => () => o.getWorldPosition(V())

// ---------------------------------------------------------------- moving about
/** walk (or run) to a place. Finishes when they arrive; follow it with halt() unless they are passing through */
export const walk = (p: Performer, to: THREE.Vector3, speed = 1.7, turn = 7) => (dt: number) => {
  const b = p.b, d = V().subVectors(to, b.root.position).setY(0), D = d.length(); if (D < 0.07) return true
  const r = b.root.rotation, want = Math.atan2(d.x, d.z), before = r.y; r.y = dampAngle(r.y, want, turn, dt); b.turn = dt > 0 ? (r.y - before) / dt : 0; const on = clamp(Math.cos(want - r.y), 0, 1); b.speed = damp(b.speed, speed * (0.25 + 0.75 * on), 9, dt); b.root.position.addScaledVector(V(Math.sin(r.y), 0, Math.cos(r.y)), Math.min(D, b.speed * dt)); return false
}
export const halt = (p: Performer, hard = 13) => (dt: number) => { const b = p.b, r = b.root.rotation.y; b.turn = damp(b.turn, 0, 12, dt); b.speed = damp(b.speed, 0, hard, dt); b.root.position.addScaledVector(V(Math.sin(r), 0, Math.cos(r)), b.speed * dt); if (b.speed < 0.06) { b.speed = 0; b.turn = 0; return true } return false }
export const turnTo = (p: Performer, to: THREE.Vector3, k = 6) => { let t = 0; return (dt: number) => { const b = p.b, y = Math.atan2(to.x - b.root.position.x, to.z - b.root.position.z), r = b.root.rotation; r.y = dampAngle(r.y, y, k, dt); t += dt; return Math.cos(y - r.y) > 0.995 || t > 1.2 } }
/** slide a prop */
export const slide = (o: THREE.Object3D, to: THREE.Vector3, secs: number, spin = 0) => { const from = o.position.clone(), y = o.rotation.y; let t = 0; return (dt: number) => { t += dt / secs; const k = 1 - Math.pow(1 - clamp(t, 0, 1), 2.4); o.position.lerpVectors(from, to, k); o.rotation.y = y + spin * k; return t >= 1 } }
/** several beats at once, finishing with the last */
export const together = (...f: ((dt: number) => boolean)[]) => { const done = f.map(() => false); return (dt: number) => { f.forEach((g, i) => { if (!done[i]) done[i] = g(dt) }); return done.every(Boolean) } }
const cast = (ps: Performer[]) => { for (const p of ps) { p.free = false; p.stop(); p.unlook() } }
const release = (ps: Performer[]) => { for (const p of ps) { p.free = true; p.hush(); p.stop(); p.unlook(); p.settle(); p.b.speed = 0; p.b.turn = 0 } }

// ---------------------------------------------------------------- the scenes
/** He was smiling. Then he remembered the box. Then he remembered that you can see the box. */
export function* guiltyPlunk(s: Stage, P: Performer, you: Target, box: THREE.Object3D, to: THREE.Vector3, o: { side?: 1 | -1; quiet?: boolean; /** as it starts to move */ shut?: () => void } = {}): Script {
  const from = box.position.clone(), yaw = box.rotation.y, side = o.side ?? 1; cast([P])
  try {
    P.feel('happy', 1.1); P.look(you); yield 1.05
    P.glance(at(box), 60); yield 0.42; P.feel('relaxed', 0.9); yield 0.40                      // the pupils go first, and only the pupils
    P.unlook(); P.look(you); P.blink(0.12); yield 0.30                                          // you're looking. You've looked. You saw
    P.do('startle', { size: 0.34, tempo: 1.2 }); P.feel('guilty', 0.8); yield 0.34
    P.feel('forced', 1.15); yield 0.75
    s.fx.sweat(P.b, side, 1.25); s.sound('drip', P.b.bonePos('head')); yield 0.75
    P.feel('innocent', 1.2); P.do('pushbox', { side, tempo: 0.92 }); yield 0.62                 // whatever the foot is doing, he has nothing to do with it
    P.fx = s.fx; o.shut?.(); yield slide(box, to, 0.85, side * 0.35)
    s.fx.notes(P.b, 2); s.sound('whistle', P.b.bonePos('head')); yield 0.75
    P.glance(you, 0.6); yield 0.55; P.unlook(); s.fx.notes(P.b, 1); yield 0.5
    P.look(you); P.feel('forced', 1.25); P.do('behind'); yield 0.55
    if (!o.quiet) { yield s.line(P, 'What pizza?', 'forced', 1.2) + 0.25; P.hush(); P.feel('uncomfortable', 1); s.fx.sweat(P.b, -side, 1); yield 1.3 } else yield 0.9 // nobody had said anything about a pizza
  } finally { release([P]); if (to.distanceTo(box.position) > 0.02 && box.position.distanceTo(from) < 0.02) box.rotation.y = yaw }
}

/** Iris is walking past, minding her own business, when Plunk explains something. */
export function* ridiculous(s: Stage, P: Performer, I: Performer, H: Performer, stop: THREE.Vector3, exit: THREE.Vector3): Script {
  cast([P, I, H]); let going = true
  try {
    P.look(face(H)); H.look(face(P)); I.feel('bored', 0.5); const stroll = walk(I, stop, 1.45); const step = (dt: number) => { if (going) going = !stroll(dt); return true }
    let n = s.line(P, 'So if you eat it lying down,', 'proud', 0.9), t = 0; yield dt => { step(dt); t += dt; return t > n + 0.12 }
    H.feel('curious', 0.9); n = s.line(P, 'it never reaches your stomach. So it doesn\u2019t count.', 'proud', 1.1); t = 0; yield dt => { t += dt; if (t > n * 0.45) return true; step(dt); return false }
    yield halt(I, 22)                                                                            // both feet stop before the head does anything
    I.feel('disbelief', 0.6); yield 0.45; I.look(face(P)); I.feel('disbelief', 1.1); yield 0.35; yield turnTo(I, V().addVectors(P.b.root.position, H.b.root.position).multiplyScalar(0.5).add(V(0, 0, 1)), 4); P.hush(); P.feel('delighted', 0.8)
    P.look(face(I)); H.look(face(I)); yield 1.15                                                 // nobody helps him
    I.blink(0.62); yield 0.85; P.feel('happy', 0.9); yield 0.30
    I.look(face(H)); yield 0.70; H.feel('uncomfortable', 0.8); H.do('shrug', { size: 0.8 }); yield 0.95
    I.do('sigh', { size: 1.25 }); I.feel('exhausted', 0.9); yield 1.45
    I.unlook(); I.feel('bored', 1.1); I.do('eyeroll'); yield 0.55
    const off = walk(I, exit, 1.5); let d = 0; yield dt => { d += dt; off(dt); return d > 1.05 }
    P.look(face(H)); const m = s.line(P, 'She\u2019s going to try it.', 'smug', 1); d = 0; yield dt => { d += dt; H.look(d > 0.5 ? face(P) : face(I), 0.3); return off(dt) || d > m + 1.1 }
    P.hush(); yield halt(I); yield 0.4
  } finally { release([P, I, H]) }
}

/** Freeze. Pupils shrink, eyes widen, mouth opens. Compress. Gone. */
export function* suddenPanic(s: Stage, H: Performer, exit: THREE.Vector3, o: { line?: string; from?: Target } = {}): Script {
  cast([H]); const b = H.b
  try {
    if (o.line) { yield s.line(H, o.line, 'happy', 0.8) + 0.1; H.hush() } else H.feel('happy', 0.8)
    yield 0.35; b.act.stop(); b.breath = 0; H.feel('realisation', 0.35); if (o.from) H.look(o.from); else H.look(() => b.root.position.clone().add(V(Math.sin(b.root.rotation.y) * 6, 1.3, Math.cos(b.root.rotation.y) * 6))); yield 0.62 // still as a photograph
    H.feel('shocked', 1); yield 0.34; H.feel('panicked', 1.25); H.do('startle', { size: 1.05 }); s.fx.shock(b, 8); s.fx.spray(b, 5); s.sound('gasp', b.bonePos('head')); yield 0.95
    const f = H.do('flail', { size: 0.8 }); yield 0.75; f.stop(); H.unlook(); yield turnTo(H, exit, 11)
    H.do('crouchwind', { tempo: 0.9 }); s.sound('wind', b.root.position); yield 0.42                                                                   // compress
    s.fx.whoosh(b, 6); s.fx.dust(b.root.position.clone(), 7, 0.12); s.sound('zip', b.root.position); b.hop(); H.b.act.stop('crouchwind'); H.do('flail', { size: 0.9, tempo: 1.2 }); const go = walk(H, exit, 6.2, 12); let puff = 0; yield dt => { puff -= dt; if (puff < 0) { puff = 0.13; s.fx.dust(b.root.position.clone(), 2, 0.07) } return go(dt) }
    b.act.stop(); yield halt(H, 9); yield 0.9; if (o.line) { yield s.line(H, 'It\u2019s fine!', 'relief', 1) + 1.15; yield s.line(H, 'It\u2019s not fine!', 'panicked', 1.1) + 0.6 }
  } finally { b.breath = 1; release([H]) }
}

/** Iris is having a serious problem. It is the funniest thing Plunk has ever heard. */
export function* notLaughing(s: Stage, P: Performer, I: Performer, H: Performer): Script {
  cast([P, I, H])
  try {
    P.look(face(I)); H.look(face(I)); I.look(face(H)); P.feel('concern', 0.6); H.feel('concern', 0.5); I.do('fold')
    yield s.line(I, 'My toaster has filed a complaint about me.', 'irritated', 0.8) + 0.15; I.hush(); P.feel('stifling', 0.55); yield 0.35; P.glance(face(H), 0.5); H.feel('stifling', 0.35); yield 0.55
    P.feel('stifling', 0.95); P.do('stifle', { size: 0.8 }); const n = s.line(I, 'A formal one. It\u2019s four pages.', 'irritated', 0.9); yield 0.8; P.look(() => P.b.root.position.clone().add(V(Math.sin(P.b.root.rotation.y + P.b.act.manner.hand * 1.6) * 4, 2.6, Math.cos(P.b.root.rotation.y + P.b.act.manner.hand * 1.6) * 4)), 1.5); yield Math.max(0.1, n - 0.7); I.hush()
    I.look(face(P)); I.feel('suspicious', 1); yield 0.75
    P.stop('stifle'); P.look(face(I)); P.feel('concentrating', 0.9); yield 0.35; P.do('nod', { size: 0.5, tempo: 0.8 }); yield 0.95                                                                    // he's got it back. Everything is fine
    I.feel('irritated', 0.7); I.look(face(H)); yield s.line(I, 'It attached photographs.', 'embarrassed', 0.5) * 0.92; P.feel('stifling', 1.35); P.b.face.blinkNow(0.3); yield 0.62; I.hush()
    s.fx.spray(P.b, 6); s.sound('burst', P.b.bonePos('head')); P.feel('delighted', 1.25); P.do('laugh', { size: 1.1 }); yield 0.30; I.look(face(P)); I.feel('disbelief', 1.1); H.feel('delighted', 1); H.do('laugh', { size: 0.7 }); yield 1.35
    I.b.act.stop('fold'); I.look(face(H)); yield 0.75; I.feel('happy', 0.8); I.do('eyeroll', { size: 0.7 }); yield 1.3; I.feel('happy', 1.15); yield 0.9 // she'd have been disappointed if they hadn't
  } finally { release([P, I, H]) }
}

/** One fry. Three friends. No eye contact. */
export function* lastFry(s: Stage, P: Performer, I: Performer, H: Performer, fry: THREE.Object3D): Script {
  cast([P, I, H]); const home = fry.parent, p0 = fry.position.clone(), r0 = fry.rotation.clone(); const F = at(fry)
  try {
    for (const q of [P, I, H]) { q.look(F); q.feel('neutral', 0.3) } yield 1.1
    P.glance(face(I), 0.5); yield 0.7; I.glance(face(P), 0.55); yield 0.85; P.feel('suspicious', 0.8); yield 0.35; I.feel('suspicious', 1); yield 0.9                                  // everybody knows
    P.look(face(I)); I.look(face(P)); P.feel('forced', 0.9); yield 0.5; yield s.line(P, 'You have it.', 'forced', 0.9) + 0.1; P.hush(); I.feel('sarcastic', 0.9); yield s.line(I, 'No, no. You.', 'sarcastic', 1) + 0.2; I.hush()
    P.feel('suspicious', 1.1); I.feel('suspicious', 1.1); H.feel('innocent', 0.8); yield 0.9
    H.look(F); H.do('offer', { tempo: 1.35 }); yield 0.45; const S = H.b.act.manner.hand > 0 ? 'handL' : 'handR'; H.b.bones[S].add(fry); fry.position.set(0, -0.09, 0.05); fry.rotation.set(1, 0, 0); s.sound('tick', H.b.bonePos(S)); yield 0.35; H.feel('delighted', 0.7); H.do('hide', { tempo: 1.1 }); H.look(() => H.b.root.position.clone().add(V(0, 3, 4))); yield 0.6
    H.b.act.stop('hide'); H.do('munch'); yield 0.55; fry.visible = false; s.fx.crumbs(H.b.bonePos('head').add(V(Math.sin(H.b.root.rotation.y) * 0.3, 0.1, Math.cos(H.b.root.rotation.y) * 0.3)), 5); s.sound('crunch', H.b.bonePos('head')); yield 0.30
    P.look(F, 0.01); I.feel('realisation', 0.8); P.feel('shocked', 0.8); P.look(() => p0.clone().applyMatrix4(home!.matrixWorld)); I.look(() => p0.clone().applyMatrix4(home!.matrixWorld)); yield 0.95                                                                                         // the place where a fry was
    P.look(face(H)); I.look(face(H)); I.feel('disbelief', 1); P.feel('sad', 1.2); H.feel('innocent', 1.25); yield 1.5; H.feel('guilty', 1); s.fx.sweat(H.b, 1, 1.1); yield 1.3
  } finally { home?.add(fry); fry.position.copy(p0); fry.rotation.copy(r0); fry.visible = true; release([P, I, H]) }
}
export { smooth }

// ---------------------------------------------------------------- small ones, for people who are just sitting about
/** One yawns. Then the next one. Then, if you're standing close enough, you. */
export function* yawns(s: Stage, line: Performer[]): Script {
  cast(line); try { for (const [i, p] of line.entries()) { if (i) { p.look(face(line[i - 1]), 1.2); yield 0.75; p.feel(i > 1 ? 'suspicious' : 'irritated', 0.6); yield 0.5; p.unlook() } p.do('yawn'); yield i === line.length - 1 ? 2.9 : 1.7 } } finally { release(line) } void s
}
/** He is chewing. She can hear it. */
export function* sideEye(s: Stage, P: Performer, I: Performer): Script {
  I.free = false; try { I.glance(face(P), 60); I.feel('disbelief', 0.9); yield 1.5; I.unlook(); I.look(face(P)); yield 1.1; P.look(face(I), 2.6); yield 0.8; P.feel('innocent', 1); yield 1.0; I.blink(0.6); yield 0.7; I.unlook(); I.do('eyeroll'); yield 1.8; P.settle() } finally { release([I]); P.unlook() } void s
}
/** He has five stories. She has heard all of them. Her mouth knows the words. */
const TALES: [string, string][] = [['So I said, \u201Ckeep the change!\u201D', 'To a vending machine.'], ['The captain looks at me. I look at the captain\u2014', 'It was a mirror.'], ['And THAT is why I\u2019m not allowed near the fountain.', 'It was a puddle.'], ['It was THIS big, and it was after ME.', 'It was a moth.'], ['And I\u2019ve still got the shoe!', 'You\u2019re wearing it.']]
let tale = Math.floor(Math.random() * TALES.length)
export function* oldStory(s: Stage, P: Performer, I: Performer): Script {
  const [his, hers] = TALES[(tale = (tale + 2) % TALES.length)]; cast([P, I]); try {
    P.look(face(I)); I.glance(face(P), 60); I.feel('bored', 1); const n = s.line(P, his, 'delighted', 1); P.do('thisbig', { size: 0.9 }); yield n * 0.45; I.b.talking = n * 0.5; yield n * 0.55 + 0.2; P.hush()
    P.feel('proud', 1); yield 1.1; I.unlook(); I.look(face(P)); s.line(I, hers, 'sarcastic', 1); yield 1.5; I.hush(); P.do('laugh', { size: 0.8 }); P.feel('delighted', 1); yield 1.2; I.feel('happy', 1); yield 1.3
  } finally { release([P, I]) }
}
