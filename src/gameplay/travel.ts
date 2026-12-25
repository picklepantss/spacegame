/** The Thoomp: a parcel tube, but for people. One in every district. Stand still, think light thoughts. */
import * as THREE from 'three'
import { progress } from '../core/assets'
import type { Game } from '../game'
import { Meridian } from '../places/meridian'
import type { Place, PlaceId } from '../places/place'
import type { Ends } from './operators'
import { doorway, past } from './shots'

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z)
export const LINES: { id: PlaceId; name: string }[] = [{ id: 'perigee', name: 'Perigee Lane' }, { id: 'meridian', name: 'Meridian Towers' }]
const make: Partial<Record<PlaceId, (g: Game) => Place>> = { meridian: g => new Meridian(g) }

/** fetch a district, building it if this is the first visit. Shows its progress only when there is any to show */
export async function reach(g: Game, id: PlaceId): Promise<Place> {
  const had = g.places[id]; if (had) return had; progress.again(); g.ui.loading(0.02); const p = make[id]!(g); try { await p.build() } finally { g.ui.loading(1) } return (g.places[id] = p)
}
/** up one tube and down another */
export async function thoomp(g: Game, id: PlaceId) {
  const P = g.player, from = g.place.booth(), glide = (secs: number, f: (k: number, dt: number) => void) => g.during(secs, f), f0 = doorway(g, from, 0.8); P.frozen = true; P.a.headYaw = 0; P.held = true
  /* round to the front first, if he's asked from the side: the glass goes most of the way about. Then in, turn round, and think about it */
  const e = from.out.clone().setY(P.pos.y), b = from.p.clone().setY(Math.max(from.p.y, P.pos.y)), to = (q: THREE.Vector3) => Math.atan2(q.x - P.pos.x, q.z - P.pos.z), l = e.distanceTo(P.pos); if (l > 0.3 && P.pos.clone().sub(from.p).setY(0).normalize().dot(f0) < 0.8) await g.mark(e, to(e), l / 2.3)
  await g.mark(b, to(b), 0.6); g.place.sent(); await g.mark(b, from.yaw, 0.35); P.a.speed = 0; P.perf.feel('forced', 1); g.sound.act('wind', P.pos); await g.wait(0.8)
  P.perf.feel('shocked', 1.2); g.fx.whoosh(P.a, 7); g.sound.thoomp(P.pos); let v = 0; await glide(0.62, (_, dt) => { v += 34 * dt; P.pos.y += v * dt; P.a.squash.v += 0.4 }); await g.ui.dark(true)
  try { const to = await reach(g, id); g.place.leave(); g.enter(to); to.arrive() } catch (e) { console.error(e); g.ui.placeCard('Thoomp fault', 'Blocked by a parcel. Try again in a bit.') }
  const t = g.place.booth(), top = t.p.clone().add(V(0, 7, 0)), o = t.out; P.pos.copy(top); P.yaw = t.yaw; P.vel.set(0, 0, 0); g.rig.shot = null; g.rig.snap(t.p, t.yaw + Math.PI); g.rig.pitch = 0.12; for (let i = 0; i < 12; i++) g.step(0.033); P.pos.copy(top); doorway(g, t, 0); await g.wait(0.05); void g.ui.dark(false); g.sound.act('zip', t.p)
  let w = 3; await glide(1.05, (_, dt) => { w = Math.min(11, w + 14 * dt); P.pos.y = Math.max(t.p.y, P.pos.y - w * dt) }); P.pos.copy(t.p); P.a.land(6); g.sound.thoomp(t.p); g.fx.dust(t.p.clone(), 7, 0.1); P.perf.feel('relief', 1); await g.wait(0.55); await glide(0.7, k => { P.pos.lerpVectors(t.p, o, k); P.yaw = t.yaw; P.a.speed = 1.5 })
  P.held = false; P.place(o, t.yaw); P.frozen = false; g.rig.focus = null; g.rig.shot = null
  g.rig.snap(o, past(g, o, t.yaw)); g.ui.placeCard(...g.place.card); P.perf.settle(); g.place.landed()
}
/** the booth itself, as something to walk up to */
export function booth(g: Game, place: Place, ends: Ends) {
  const b = place.booth(), go = async () => { const to = await ends.ask(); g.ui.endTalk(); if (to) await thoomp(g, to) }
  g.spot({ id: 'booth', who: ends.o, kind: 'use', verb: 'Ride the Thoomp', r: 1.9, at: () => b.p.clone().add(V(0, 1.7, 0)), act: go }); g.spot({ id: 'op', who: ends.o, kind: 'talk', verb: 'Operator', r: 1.5, at: () => ends.o.head().add(V(0, 0.62, 0)), act: go })
}
