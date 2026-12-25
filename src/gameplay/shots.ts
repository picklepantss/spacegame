/** Two people having a word, from whichever side you can see them both. */
import * as THREE from 'three'
import type { Game } from '../game'

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z)
/** how near the line from a to b goes to p, looking down on it */
export function near(a: THREE.Vector3, b: THREE.Vector3, p: THREE.Vector3) { const x = b.x - a.x, z = b.z - a.z, t = Math.max(0, Math.min(1, ((p.x - a.x) * x + (p.z - a.z) * z) / (x * x + z * z || 1))); return Math.hypot(a.x + x * t - p.x, a.z + z * t - p.z) }
/** the nearest anybody comes to being in the way of either of them */
export const clear = (eye: THREE.Vector3, at: THREE.Vector3[], others: THREE.Vector3[]) => Math.min(1.2, ...others.flatMap(o => [...at.map(q => near(eye, q, o)), Math.hypot(eye.x - o.x, eye.z - o.z) - 0.35]))
/** Ham, and somebody whose head's over there. side: 1, from their left. others: anybody who might walk through it */
export function pair(G: Game, who: THREE.Vector3, o: { side?: number; others?: THREE.Vector3[]; secs?: number; drop?: number; /** somewhere the camera's better off out of */ not?: (eye: THREE.Vector3) => boolean } = {}) {
  const P = G.player, me = P.a.bonePos('head').setY(P.pos.y + 1.08), d = V(who.x - P.pos.x, 0, who.z - P.pos.z), l = Math.max(0.5, d.length()), tall = G.rig.portrait, col = G.place.town.col; d.normalize(); const chin = V(P.pos.x + d.x * l * 0.52, (who.y + me.y) / 2 - 0.10 - (o.drop ?? 0), P.pos.z + d.z * l * 0.52), out = 1.05 + 0.55 * l, L: [THREE.Vector3, number][] = []
  for (const k of [1, -1]) for (const back of tall ? [0.35, 0.1, 0.6] : [0.75, 0.2, 1.2]) for (const up of [0.30, 0.75]) {
    const q = tall ? V(P.pos.x - d.x * back - d.z * 1.5 * k, (me.y + who.y) / 2 + up * 0.8, P.pos.z - d.z * back + d.x * 1.5 * k) : V(chin.x - d.x * back - d.z * out * k, chin.y + up, chin.z - d.z * back + d.x * out * k)
    const room = col.sweep(chin, q, 0.18), free = clear(q, tall ? [who] : [who, me], o.others ?? []); L.push([q, Math.min(1, room / 0.98) * 3 + Math.min(1, free / 0.42) * 2 + (k === (o.side ?? k) ? 0.35 : 0) - up * 0.25 - Math.abs(back - (tall ? 0.35 : 0.75)) * 0.12 - (o.not?.(q) ? 2.5 : 0)])
  }
  L.sort((a, b) => b[1] - a[1]); G.rig.frame(L[0][0], tall ? V(who.x - d.x * 0.10, who.y - 0.16, who.z - d.z * 0.10) : chin, { fov: tall ? 54 : 48, secs: o.secs ?? 0.7, sway: 0.25, wide: 0.3 })
}
/** how close anybody's standing to the line between here and there */
const passers = (g: Game, a: THREE.Vector3, b: THREE.Vector3) => Math.min(9, ...g.place.npcs.filter(n => n.a.root.visible && Math.abs(n.pos.y - b.y) < 2.5).map(n => near(a, b, n.pos)))
/** in front of a doorway, a few steps back, on whichever side there's the better view of him in it: there's a face to see. p: where he is, out: where he'll be. Returns which way is out */
export function doorway(g: Game, t: { p: THREE.Vector3; out: THREE.Vector3 }, secs: number) {
  const f = t.out.clone().sub(t.p).setY(0).normalize(), hd = t.out.clone().add(V(0, 1.1, 0)), at = (k: number) => t.p.clone().addScaledVector(f, 3.3).add(V(f.z * k, 1.42, -f.x * k)), free = (q: THREE.Vector3) => g.place.town.col.sweep(hd, q, 0.2) + Math.min(1, passers(g, q, t.p) / 0.6), [l, r] = [at(1.15), at(-1.15)]
  g.rig.frame(free(l) >= free(r) ? l : r, t.p.clone().addScaledVector(f, 0.3).add(V(0, 0.98, 0)), { fov: 46, secs, wide: 0.72, sway: 0.2 }); return f
}
/** he's just come out of something, and it's right behind him: look past it, from wherever there's room and nobody's back */
export function past(g: Game, p: THREE.Vector3, yaw: number) {
  const col = g.place.town.col, wide = g.rig.portrait ? 0.22 : 0.6; let best = 0, top = -1
  for (const k of [0.95, -0.95, 1.25, -1.25, 1.6, -1.6, 2, -2, 2.6, -2.6]) {
    const y = yaw + Math.PI + k, [eye, free] = g.rig.wayRound(p, y), sees = (a: number) => col.sweep(eye, eye.clone().add(V(-Math.sin(y + a) * 5, 0, -Math.cos(y + a) * 5)), 0.12)
    const by = (x: number) => { const o = V(Math.cos(y) * x, 0, -Math.sin(y) * x); return col.sweep(eye.clone().add(o), p.clone().setY(p.y + 1.1).add(o), 0.1) }, sc = free * 2 + Math.min(1, passers(g, eye, p) / 0.7) - Math.abs(k) * 0.12 + 0.45 * (sees(wide) + sees(-wide)) + 0.7 * (by(0.5) + by(-0.5)); if (sc > top) { top = sc; best = y }
  }
  return best
}
