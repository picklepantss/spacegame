import * as THREE from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { stockUp } from '../render/look'
import { actorHull, hullMat, hullProp, ribbons, toon } from '../render/materials'
import { unsquash } from './unpack'

const gltf = new GLTFLoader()
export const BASE = './assets/'
let done = 0, total = 0
export const progress = { on: (_: number) => {}, /** start counting again */ again() { done = total = 0 } }
export async function track<T>(p: Promise<T>): Promise<T> { total++; const r = await p; done++; progress.on(done / total); return r }
export async function bytes(name: string): Promise<ArrayBuffer> { const r = await fetch(BASE + name); if (!r.ok) throw new Error(name + ' ' + r.status); return r.arrayBuffer() }
/** built versions carry models squashed and gzipped inside .json files (see tools/pack.mjs) */
export async function binary(name: string): Promise<ArrayBuffer> {
  if (!import.meta.env.PROD) { const b = await bytes(name); return /light/.test(name) && new Uint8Array(b, 0, 1)[0] === 60 ? open(new Uint8Array(await bytes(name.replace(/bin$/, 'gz')))) : b } // not baked on this machine: the small copy that's kept with the game
  const [text] = JSON.parse(new TextDecoder().decode(await bytes(name + '.json'))) as [string], bin = atob(text), u = new Uint8Array(bin.length); for (let i = 0; i < u.length; i++) u[i] = bin.charCodeAt(i)
  return open(u)
}
const open = async (u: Uint8Array<ArrayBuffer>) => unsquash(new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()))
export async function loadGLB(name: string): Promise<THREE.Group> { const b = await binary(name); return new Promise((ok, no) => gltf.parse(b, BASE, g => ok(g.scene as THREE.Group), no)) }

/** the same geometry, minus every triangle that asked for no outline */
export function inked(g: THREE.BufferGeometry): THREE.BufferGeometry {
  const I = g.index, F = g.getAttribute('_fx'); if (!I || !F) return g; const out: number[] = []; for (let i = 0; i < I.count; i += 3) { const a = I.getX(i), b = I.getX(i + 1), c = I.getX(i + 2); if (F.getW(a) > 0.012 || F.getW(b) > 0.012 || F.getW(c) > 0.012) out.push(a, b, c) }
  if (out.length > I.count * 0.97) return g; const h = new THREE.BufferGeometry(); for (const k in g.attributes) h.setAttribute(k, g.attributes[k]); h.setIndex(out); h.boundingSphere = g.boundingSphere; h.boundingBox = g.boundingBox; return h
}
/** what never moves. Everything else can be, and is drawn as if it might */
const STILL = /^(town|ground|dome|room|flats|arc|hab)/
/** Swap loaded materials for the toon set and add hull + crease lines. Returns every node by name. */
export function dress(root: THREE.Object3D, kind: 'world' | 'actor' = 'world', o: { ground?: (n: string) => boolean; hull?: (n: string) => boolean; unique?: boolean; /** is it somebody's? */ owned?: boolean } = {}) {
  const nodes = new Map<string, THREE.Object3D>(), list: THREE.Object3D[] = []; root.traverse(n => list.push(n))
  for (const n of list) {
    if (n.name) nodes.set(n.name, n)
    if ((n as THREE.LineSegments).isLineSegments) {
      const r = ribbons((n as THREE.LineSegments).geometry, !STILL.test(n.name)), host = n.parent!.children.find(c => c.name === n.name.replace(/__ink$/, '') && c !== n)
      if (host) host.add(r); else { r.position.copy(n.position); n.parent!.add(r) }
      n.parent!.remove(n); continue
    }
    const m = n as THREE.SkinnedMesh; if (!m.isMesh || n.name === 'mouth') continue
    m.material = toon(kind === 'actor' ? 'actor' : o.ground?.(n.name) ? 'ground' : STILL.test(n.name) ? 'world' : 'prop', { unique: o.unique })
    if (kind === 'world') stockUp(m.geometry, !/^(windows|panes|spill|pools|bubbles|waters)|glass$/.test(n.name), o.owned ? (m.updateWorldMatrix(true, false), m.matrixWorld) : undefined)
    if (o.hull && !o.hull(n.name)) continue
    const mu = (m.material as THREE.ShaderMaterial).uniforms, hm = kind === 'actor' ? actorHull({ uMouldC: mu.uMouldC as any, uMouldV: mu.uMouldV as any }) : STILL.test(n.name) ? hullMat : hullProp, hg = inked(m.geometry), h: THREE.Mesh = m.isSkinnedMesh ? new THREE.SkinnedMesh(hg, hm) : new THREE.Mesh(hg, hm)
    if (m.isSkinnedMesh) (h as unknown as THREE.SkinnedMesh).bind(m.skeleton, m.bindMatrix)
    h.name = 'hull'; h.renderOrder = 1; m.add(h)
  }
  return nodes
}
