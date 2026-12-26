import * as THREE from 'three'
import type { Ctx, Npc } from '../characters/npc'
import type { Game } from '../game'
import type { Town } from '../world/town'
import { Crowd } from '../render/crowd'
import type { Aboard, Underfoot } from '../core/audio'

/** something you can walk up to and use */
export interface Spot { id: string; who?: Npc; also?: Npc; kind: string; verb: string; r: number; at: () => THREE.Vector3; act: () => unknown; on?: () => boolean; tall?: boolean; /** before anything else you could be doing here */ first?: boolean; /** after everything else you could be doing here, and only if you stop and look at them */ shy?: () => boolean; /** can be done without getting up */ seated?: () => boolean }
export type Mover = { p: THREE.Vector3; r: number }
/** what the sound desk needs to know about a district */
export interface Mix { music: THREE.Vector3 | null; inside: boolean; open: number; engine: { p: THREE.Vector3; v: number }; hum: THREE.Vector3 | null; awake: boolean; water: THREE.Vector3 | null; /** what it sounds like where you are when nobody's doing anything */ air?: Aboard; /** a lot of people in one room: how loud, how muffled, and which band they've got in */ room?: { v: number; lp: number; band?: 'full' | 'late'; /** the band's stopped to listen */ duck?: number } }
export type PlaceId = 'perigee' | 'meridian' | 'aurora'

/** One district: its scenery, the people in it, and what there is to do. Built the first time you visit, kept after that. */
export abstract class Place {
  g = new THREE.Group(); /** everybody else */ crowd = new Crowd(); town!: Town; npcs: Npc[] = []; spots: Spot[] = []; told = false
  abstract readonly id: PlaceId; abstract readonly title: string; abstract readonly sub: string
  constructor(protected game: Game) {}
  abstract build(): Promise<this>
  /** register the words and the things to poke; runs once, just after you first arrive */
  abstract story(): void
  abstract update(x: Ctx, movers: Mover[]): void
  abstract goal(): string
  abstract mix(): Mix
  /** the lamplight he's standing in */ get air() { return this.town.air }
  abstract start(): { p: THREE.Vector3; yaw: number }
  /** people who are driven by something else but still count as company */
  others(): Npc[] { return [] }
  movers(): Mover[] { return [] }
  ignores(_n: Npc, _p: THREE.Vector3) { return false }
  asleep(_n: Npc) { return false }
  visible(_n: Npc, d: number) { return d < 62 }
  inside() { return false }
  wood() { return false } /** what he's walking on */ under(): Underfoot { return this.wood() ? 'wood' : 'path' } /** how shut the door is between him and there */ shut(_p: THREE.Vector3) { return 0 }
  /** somebody is about to be talked to: whatever they were in the middle of, not that */
  interrupt(_n: Npc, _also?: Npc) {}
  /** you've just started using something */
  used(_s: Spot) {}
  /** something is going on, and it isn't about them: idle remarks can wait */
  hushed(_n: Npc) { return false }
  /** on the other side of a wall: they carry on, but it isn't for your ears */
  muffled(_n: Npc) { return false }
  /** put things back how the record says they were left */
  recall() {}
  /** looking down on it all: nobody can tell a teacup from a dustbin */ get lofty() { return false }
  /** just before and just after you're here */
  arrive() {}
  /** you're in the tube, and about to go */ sent() {}
  /** and you're down, and out of the tube */ landed() {}
  leave() {}
  /** where the parcel tube for people comes down */
  /** what the sign says when you turn up */ get card(): [string, string] { return [this.title, this.sub] }
  booth() { const a = this.town.at('booth'), f = this.town.facing('booth'); return { p: a, out: a.clone().addScaledVector(f, 1.5), yaw: this.town.yaw('booth') } }
  /** add somebody to the street, solid unless they say otherwise */
  protected settle(...who: Npc[]) { for (const n of who) { this.g.add(n.a.root); if (!n.solid.off) this.town.col.solids.push(n.solid) } }
}
