/** The Thoomp: a parcel tube, but for people. One in every district. Stand still, think light thoughts. */
import * as THREE from 'three'
import { progress } from '../core/assets'
import { damp } from '../core/math'
import type { Game } from '../game'
import { Meridian } from '../places/meridian'
import type { Place, PlaceId } from '../places/place'

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z)
export const LINES: { id: PlaceId; name: string }[] = [{ id: 'perigee', name: 'Perigee Lane' }, { id: 'meridian', name: 'Meridian Towers' }]
const make: Partial<Record<PlaceId, (g: Game) => Place>> = { meridian: g => new Meridian(g) }

/** fetch a district, building it if this is the first visit. Shows its progress only when there is any to show */
export async function reach(g: Game, id: PlaceId): Promise<Place> {
  const had = g.places[id]; if (had) return had; progress.again(); g.ui.loading(0.02); const p = make[id]!(g); try { await p.build() } finally { g.ui.loading(1) } return (g.places[id] = p)
}
/** up one tube and down another */
export async function thoomp(g: Game, id: PlaceId) {
  const P = g.player, from = g.place.booth(); P.frozen = true; const glide = (secs: number, f: (k: number, dt: number) => void) => g.during(secs, f)
  P.a.headYaw = 0; P.held = true; const a = P.pos.clone(), b = from.p.clone().setY(Math.max(from.p.y, a.y)); await glide(0.45, k => { P.pos.lerpVectors(a, b, k); P.yaw = damp(P.yaw, from.yaw, 6, 0.016) }); P.perf.feel('forced', 1); g.sound.act('wind', P.pos); await g.wait(0.75)
  P.perf.feel('shocked', 1.2); g.fx.whoosh(P.a, 7); g.sound.thoomp(P.pos); let v = 0; await glide(0.62, (_, dt) => { v += 34 * dt; P.pos.y += v * dt; P.a.squash.v += 0.4 }); await g.ui.dark(true)
  try { const to = await reach(g, id); g.place.leave(); g.enter(to); to.arrive() } catch (e) { console.error(e); g.ui.placeCard('Thoomp fault', 'Blocked by a parcel. Try again in a bit.') }
  const t = g.place.booth(), top = t.p.clone().add(V(0, 7, 0)); P.pos.copy(top); P.yaw = t.yaw; P.vel.set(0, 0, 0); g.rig.snap(t.p, t.yaw + Math.PI); g.rig.pitch = 0.12; for (let i = 0; i < 12; i++) g.step(0.033); P.pos.copy(top); await g.wait(0.05); void g.ui.dark(false); g.sound.act('zip', t.p)
  let w = 3; await glide(1.05, (_, dt) => { w = Math.min(11, w + 14 * dt); P.pos.y = Math.max(t.p.y, P.pos.y - w * dt) }); P.pos.copy(t.p); P.a.land(6); g.sound.thoomp(t.p); g.fx.dust(t.p.clone(), 7, 0.1); P.perf.feel('relief', 1); await g.wait(0.55); const o = t.out; await glide(0.7, k => { P.pos.lerpVectors(t.p, o, k); P.yaw = t.yaw; P.a.speed = 1.5 })
  P.held = false; P.place(o, t.yaw); P.frozen = false; g.rig.focus = null; g.ui.placeCard(g.place.title, g.place.sub); P.perf.settle()
}
/** the booth itself, as something to walk up to */
export function booth(g: Game, place: Place, ask?: () => Promise<PlaceId | null>) {
  const b = place.booth(); g.spot({ id: 'booth', kind: 'use', verb: 'Ride the Thoomp', r: 1.9, at: () => b.p.clone().add(V(0, 1.7, 0)), act: async () => { const L = LINES.filter(l => l.id !== place.id), to = ask ? await ask() : await (async () => { const i = await g.ui.say({ id: 'thoomp', name: 'The Thoomp', colour: '#e8a33c', voice: 200 }, 'It\u2019s a parcel tube. For people. The sign says \u201Cperfectly safe\u201D, and somebody has underlined \u201Cperfectly\u201D.', { choices: [...L.map(l => l.name), 'Maybe later'] }); return L[i]?.id ?? null })(); g.ui.endTalk(); if (to) await thoomp(g, to) } })
}
