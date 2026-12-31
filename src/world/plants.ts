/** The planting. Every kind of leaf is modelled once and put down wherever somebody planted it, and only what you could actually see gets drawn:
 * a bed that's behind you, or fifty metres off, costs nothing. They don't pop. They finish growing just as you get close enough to notice. */
import * as THREE from 'three'
import { inked } from '../core/assets'
import { stockUp } from '../render/look'
import { hullBed, hullMat, ribbons, toon } from '../render/materials'

/** added to how much it sways, so the shader can tell a flower from a tree: flowers duck when they're in front of Ham */
const BED = 10
/** anything shorter than this belongs to the bed, and not to itself */
const LOW = 2.3
interface Kind { n: number; m: Float32Array; p: Float32Array; leaf: THREE.InstancedMesh; hull: THREE.InstancedMesh }
export class Plants {
  g = new THREE.Group(); private kinds: Kind[] = []; private pens: { o: THREE.Object3D; p: THREE.Vector3 }[] = []; private eye = new THREE.Vector3(1e9, 0, 0); private dir = new THREE.Vector3(); private fov = 0; private far = 0
  /** the ones with a light in: x, y, z, size, and how tall that kind is */ lanterns: number[][] = []; /** how many are out, for the curious */ shown = 0
  /** protos: 'plant_3' and 'plant_3__ink'; at: x, y, z, yaw, size for each one of that kind */
  constructor(protos: THREE.Object3D[], at: number[][]) {
    const V = new THREE.Vector3(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), M = new THREE.Matrix4(), up = new THREE.Vector3(0, 1, 0), cells = new Map<string, { a: number[]; f: number[] }>()
    at.forEach((A, i) => {
      const mesh = protos.find(o => o.name === 'plant_' + i) as THREE.Mesh | undefined, pen = protos.find(o => o.name === `plant_${i}__ink`) as THREE.LineSegments | undefined; if (!mesh) return
      const n = A.length / 5, m = new Float32Array(n * 16), p = new Float32Array(n * 4); stockUp(mesh.geometry); { const F = mesh.geometry.getAttribute('_fx'), f = new Float32Array(F.count * 4); for (let j = 0; j < F.count; j++) f.set([F.getX(j), (F.getY(j) % BED) + BED, F.getZ(j), F.getW(j)], j * 4); mesh.geometry.setAttribute('_fx', new THREE.BufferAttribute(f, 4)) }
      mesh.geometry.computeBoundingBox(); const low = mesh.geometry.boundingBox!.max.y < LOW
      const lit = low && (() => { const F = mesh.geometry.getAttribute('_fx'); for (let j = 0; j < F.count; j++) if (F.getZ(j) > 0.5) return true; return false })(), tall = mesh.geometry.boundingBox!.max.y
      for (let k = 0; k < n; k++) { const [x, y, z, yaw, s] = A.slice(k * 5, k * 5 + 5); if (lit) this.lanterns.push([x, y, z, s, tall]); M.compose(V.set(x, y, z), Q.setFromAxisAngle(up, yaw), S.set(s, s, s)).toArray(m, k * 16); p.set([x, y, z, s], k * 4)
        if (pen && !low) { const key = `${Math.floor(x / 9)},${Math.floor(z / 9)}`; let c = cells.get(key); if (!c) cells.set(key, (c = { a: [], f: [] })); const P = pen.geometry.getAttribute('position'), F = pen.geometry.getAttribute('_fx'); for (let j = 0; j < P.count; j++) { V.fromBufferAttribute(P, j).applyMatrix4(M); c.a.push(V.x, V.y, V.z); c.f.push(F.getX(j), (F.getY(j) % BED) + BED) } } }
      const leaf = new THREE.InstancedMesh(mesh.geometry, toon(low ? 'bed' : 'plant', { side: THREE.DoubleSide }), n), hull = new THREE.InstancedMesh(inked(mesh.geometry), low ? hullBed : hullMat, n); hull.instanceMatrix = leaf.instanceMatrix; leaf.instanceMatrix.setUsage(THREE.DynamicDrawUsage); hull.renderOrder = 1
      for (const o of [leaf, hull]) { o.frustumCulled = false; o.matrixAutoUpdate = false; o.count = 0; o.visible = false; this.g.add(o) } this.kinds.push({ n, m, p, leaf, hull })
    })
    for (const c of cells.values()) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(c.a), 3)); g.setAttribute('_fx', new THREE.BufferAttribute(new Float32Array(c.f), 2)); const r = ribbons(g); r.matrixAutoUpdate = false; this.g.add(r); this.pens.push({ o: r, p: (r.geometry as THREE.BufferGeometry).boundingSphere!.center.clone() }) }
  }
  /** near: how far off they still have an outline; far: how far off there is still anything there */
  update(cam: THREE.PerspectiveCamera, far = 38, near = 20) {
    const e = cam.matrixWorld.elements, x = e[12], y = e[13], z = e[14], l = Math.hypot(e[8], e[10]) || 1, fx = -e[8] / l, fz = -e[10] / l, steep = Math.abs(e[9])
    if (Math.abs(x - this.eye.x) + Math.abs(y - this.eye.y) + Math.abs(z - this.eye.z) < 0.35 && fx * this.dir.x + fz * this.dir.z > 0.9985 && cam.fov === this.fov && far === this.far) return
    this.eye.set(x, y, z); this.dir.set(fx, 0, fz); this.fov = cam.fov; this.far = far; this.shown = 0
    const half = Math.min(1.45, Math.atan(Math.tan((cam.fov * Math.PI) / 360) * cam.aspect) + 0.16 + steep * 0.6), t = Math.tan(half), F2 = far * far, N2 = near * near, fade = far * 0.86, back = 3 + steep * 9
    for (const k of this.kinds) {
      const out = k.leaf.instanceMatrix.array as Float32Array, { m, p, n } = k; let a = 0, b = n // the near ones from the front, the rest from the back
      for (let i = 0; i < n; i++) {
        const dx = p[i * 4] - x, dz = p[i * 4 + 2] - z, dy = p[i * 4 + 1] - y, d2 = dx * dx + dz * dz + (dy < -8 ? dy * dy : 0); if (d2 > F2) continue; const f = dx * fx + dz * fz; if (f < -back || Math.abs(dx * fz - dz * fx) > Math.max(0, f) * t + back) continue
        const at = d2 < N2 ? a++ : --b, o = at * 16, q = i * 16; for (let j = 0; j < 16; j++) out[o + j] = m[q + j]
        const d = Math.sqrt(d2); if (d > fade) { const g = 1 - (d - fade) / (far - fade), s = g * g * (3 - 2 * g); for (let j = 0; j < 11; j++) out[o + j] *= s }
      }
      if (b < n && a < b) { out.copyWithin(a * 16, b * 16, n * 16) } const all = a + n - b; k.leaf.count = all; k.hull.count = a; k.leaf.visible = all > 0; k.hull.visible = a > 0; this.shown += all; const u = k.leaf.instanceMatrix; u.clearUpdateRanges(); if (all) { u.addUpdateRange(0, all * 16); u.needsUpdate = true }
    }
    for (const q of this.pens) q.o.visible = Math.hypot(q.p.x - x, q.p.z - z) < near * 0.8 + 6
  }
}
