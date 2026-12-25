/** The Thoomp: a parcel tube, but for people. One in every district. Stand still, think light thoughts. */
import * as THREE from 'three'
import { progress } from '../core/assets'
import type { Game } from '../game'
import { Meridian } from '../places/meridian'
import type { Place, PlaceId } from '../places/place'
import type { Ends } from './operators'
import { near } from './shots'

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z)
export const LINES: { id: PlaceId; name: string }[] = [{ id: 'perigee', name: 'Perigee Lane' }, { id: 'meridian', name: 'Meridian Towers' }]
const make: Partial<Record<PlaceId, (g: Game) => Place>> = { meridian: g => new Meridian(g) }

/** fetch a district, building it if this is the first visit. Shows its progress only when there is any to show */
export async function reach(g: Game, id: PlaceId): Promise<Place> {
  const had = g.places[id]; if (had) return had; progress.again(); g.ui.loading(0.02); const p = make[id]!(g); try { await p.build() } finally { g.ui.loading(1) } return (g.places[id] = p)
}
/** how close anybody's standing to the line between here and there */
const passers = (g: Game, a: THREE.Vector3, b: THREE.Vector3) => Math.min(9, ...g.place.npcs.filter(n => n.a.root.visible && Math.abs(n.pos.y - b.y) < 2.5).map(n => near(a, b, n.pos)))
/** in front of the doorway, a few steps back, on whichever side there's the better view of him in it: there's a face to see */
function watch(g: Game, t: ReturnType<Place['booth']>, secs: number) {
  const f = t.out.clone().sub(t.p).setY(0).normalize(), hd = t.out.clone().add(V(0, 1.1, 0)), at = (k: number) => t.p.clone().addScaledVector(f, 3.3).add(V(f.z * k, 1.42, -f.x * k)), free = (q: THREE.Vector3) => g.place.town.col.sweep(hd, q, 0.2) + Math.min(1, passers(g, q, t.p) / 0.6), [l, r] = [at(1.15), at(-1.15)]
  g.rig.frame(free(l) >= free(r) ? l : r, t.p.clone().addScaledVector(f, 0.3).add(V(0, 0.98, 0)), { fov: 46, secs, wide: 0.72, sway: 0.2 }); return f
}
/** up one tube and down another */
export async function thoomp(g: Game, id: PlaceId) {
  const P = g.player, from = g.place.booth(), glide = (secs: number, f: (k: number, dt: number) => void) => g.during(secs, f), f0 = watch(g, from, 0.8); P.frozen = true; P.a.headYaw = 0; P.held = true
  /* round to the front first, if he's asked from the side: the glass goes most of the way about. Then in, turn round, and think about it */
  const e = from.out.clone().setY(P.pos.y), b = from.p.clone().setY(Math.max(from.p.y, P.pos.y)), to = (q: THREE.Vector3) => Math.atan2(q.x - P.pos.x, q.z - P.pos.z), l = e.distanceTo(P.pos); if (l > 0.3 && P.pos.clone().sub(from.p).setY(0).normalize().dot(f0) < 0.8) await g.mark(e, to(e), l / 2.3)
  await g.mark(b, to(b), 0.6); g.place.sent(); await g.mark(b, from.yaw, 0.35); P.a.speed = 0; P.perf.feel('forced', 1); g.sound.act('wind', P.pos); await g.wait(0.8)
  P.perf.feel('shocked', 1.2); g.fx.whoosh(P.a, 7); g.sound.thoomp(P.pos); let v = 0; await glide(0.62, (_, dt) => { v += 34 * dt; P.pos.y += v * dt; P.a.squash.v += 0.4 }); await g.ui.dark(true)
  try { const to = await reach(g, id); g.place.leave(); g.enter(to); to.arrive() } catch (e) { console.error(e); g.ui.placeCard('Thoomp fault', 'Blocked by a parcel. Try again in a bit.') }
  const t = g.place.booth(), top = t.p.clone().add(V(0, 7, 0)), o = t.out; P.pos.copy(top); P.yaw = t.yaw; P.vel.set(0, 0, 0); g.rig.shot = null; g.rig.snap(t.p, t.yaw + Math.PI); g.rig.pitch = 0.12; for (let i = 0; i < 12; i++) g.step(0.033); P.pos.copy(top); watch(g, t, 0); await g.wait(0.05); void g.ui.dark(false); g.sound.act('zip', t.p)
  let w = 3; await glide(1.05, (_, dt) => { w = Math.min(11, w + 14 * dt); P.pos.y = Math.max(t.p.y, P.pos.y - w * dt) }); P.pos.copy(t.p); P.a.land(6); g.sound.thoomp(t.p); g.fx.dust(t.p.clone(), 7, 0.1); P.perf.feel('relief', 1); await g.wait(0.55); await glide(0.7, k => { P.pos.lerpVectors(t.p, o, k); P.yaw = t.yaw; P.a.speed = 1.5 })
  P.held = false; P.place(o, t.yaw); P.frozen = false; g.rig.focus = null; g.rig.shot = null
  /* the tube's right behind him now, so look past it, from wherever there's room and nobody's back */
  let best = 0, top_ = -1; for (const k of [0.95, -0.95, 1.25, -1.25, 1.6, -1.6, 2, -2, 2.6, -2.6]) { const y = t.yaw + Math.PI + k, [eye, free] = g.rig.wayRound(P.pos, y), sc = free * 2 + Math.min(1, passers(g, eye, o) / 0.7) - Math.abs(k) * 0.12; if (sc > top_) { top_ = sc; best = y } }
  g.rig.snap(o, best); g.ui.placeCard(...g.place.card); P.perf.settle(); g.place.landed()
}
/** the booth itself, as something to walk up to */
export function booth(g: Game, place: Place, ends: Ends) {
  const b = place.booth(), go = async () => { const to = await ends.ask(); g.ui.endTalk(); if (to) await thoomp(g, to) }
  g.spot({ id: 'booth', who: ends.o, kind: 'use', verb: 'Ride the Thoomp', r: 1.9, at: () => b.p.clone().add(V(0, 1.7, 0)), act: go }); g.spot({ id: 'op', who: ends.o, kind: 'talk', verb: 'Operator', r: 1.5, at: () => ends.o.head().add(V(0, 0.62, 0)), act: go })
}
