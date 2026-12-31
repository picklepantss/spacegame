/** Cups, forks, newspapers, other people's shopping. One drawing of each, however many of them there are and whoever's holding them. */
import * as THREE from 'three'
import { dress, loadGLB, track } from '../core/assets'
import { CAST } from './shadow'

export type Thing = 'pea' | 'boot' | 'mug' | 'glass' | 'fork' | 'slice' | 'paper' | 'book' | 'ladle' | 'phone' | 'game' | 'knit' | 'menu' | 'tray' | 'drinks' | 'balloon' | 'can' | 'bag' | 'box' | 'bins'
  | 'pizza' | 'pizza5' | 'pizza2' | 'pan' | 'cake' | 'flames' | 'bread' | 'jug' | 'candle' | 'margherita' | 'melt' | 'soup' | 'wobbler' | 'horizon' | 'comet' | 'lasagne' | 'chips' | 'sundae' | 'plate' | 'crumbs' | 'plates' | 'cloche' | 'sign' | 'present' | 'pad' | 'pencil' | 'cloth' | 'spoon' | 'crayon'
  | 'margherita2' | 'margherita3' | 'melt2' | 'melt3' | 'comet2' | 'comet3' | 'lasagne2' | 'lasagne3' | 'sundae2' | 'sundae3' | 'pizza1' | 'minute' | 'strand' | 'soup2' | 'soup3' | 'wobbler2' | 'wobbler3' | 'chips3' | 'chips1' | 'chips0' | 'chip' | 'spoon2' | 'fizz1' | 'fizz2' | 'fizz3' | 'cherry' | 'brolly' | 'gherkin'
  | 'sofa' | 'ladder' | 'hopper' | 'pup' | 'deckchair' | 'roller' | 'tin' | 'squeeze' | 'pleat' | 'hatful' | 'bulb' | 'radio' | 'springcap'
/** on: which bone. at and turn: how it sits there, in that bone's own terms. level: whatever the hand's up to, this end stays up */
export interface Held { what: Thing; on: string; at?: [number, number, number]; turn?: [number, number, number]; level?: boolean; size?: number }
interface Lot { body: THREE.InstancedMesh; ink: THREE.InstancedMesh | null; n: number }

let made: Promise<Map<string, THREE.Object3D>> | null = null
const ROOM = 72

export class Things {
  g = new THREE.Group(); private lots = new Map<string, Lot>(); private all: Map<string, THREE.Object3D> | null = null
  /** once is enough, whoever asks */
  async load() { this.all = await (made ??= track(loadGLB('things.glb')).then(o => dress(o, 'world'))); return this }
  private lot(what: string) {
    let l = this.lots.get(what); if (l) return l; const m = this.all?.get(what) as THREE.Mesh | undefined; if (!m) return null; const h = m.children.find(c => c.name === 'hull') as THREE.Mesh | undefined
    const mk = (s: THREE.Mesh) => { const q = new THREE.InstancedMesh(s.geometry, s.material, ROOM); q.frustumCulled = false; q.count = 0; q.instanceMatrix.setUsage(THREE.DynamicDrawUsage); q.name = s.name; this.g.add(q); return q }
    if (what === 'flames' && !m.userData.lit) { m.userData.lit = true; const f = m.geometry.getAttribute('_fx') as THREE.BufferAttribute, g = new THREE.BufferAttribute(new Float32Array(f.count * 4), 4); for (let i = 0; i < f.count; i++) g.setXYZW(i, f.getX(i), f.getY(i), f.getZ(i) > 0.5 ? 2 : 0, f.getW(i)); m.geometry.setAttribute('_fx', g) /* nobody turns a candle down */ }
    l = { body: mk(m), ink: h ? mk(h) : null, n: 0 }; l.body.layers.enable(CAST); if (l.ink) { l.ink.instanceMatrix = l.body.instanceMatrix; l.ink.renderOrder = 1 } this.lots.set(what, l); return l
  }
  /** one of these to keep, not to share */
  one(what: Thing) { const m = this.all!.get(what)!.clone(); m.position.set(0, 0, 0); m.visible = true; m.traverse(c => { c.visible = true }); return m }
  begin() { for (const l of this.lots.values()) l.n = 0 }
  put(what: string, m: THREE.Matrix4) { const l = this.lot(what); if (l && l.n < ROOM) l.body.setMatrixAt(l.n++, m) }
  end() { for (const l of this.lots.values()) { for (const o of [l.body, l.ink]) if (o) { o.count = l.n; o.visible = l.n > 0 } if (l.n) l.body.instanceMatrix.needsUpdate = true } }
}
