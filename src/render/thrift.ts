/** What nobody could see from here anyway. A teacup forty metres off doesn't need an outline, and the creases in somebody's roof don't need drawing once the
 * whole house is the size of your thumb. Things don't pop: they lose their lines when they've become about as big as the pen. */
import * as THREE from 'three'

interface Thing { o: THREE.Object3D; c: THREE.Vector3; r: number; hull: THREE.Object3D[]; ink: THREE.Object3D[]; box: THREE.Box3 | null; bits: boolean }
const kin = (o: THREE.Object3D, n: string) => o.children.filter(c => c.name === n)
export class Thrift {
  private things: Thing[] = []; private i = 0; private age = 0; private root: THREE.Object3D | null = null; private V = new THREE.Vector3()
  /** go through the cupboards again: things get made while you're not looking */
  private scan(root: THREE.Object3D) {
    this.root = root; this.age = 0; const out: Thing[] = []
    const walk = (o: THREE.Object3D) => {
      const m = o as THREE.Mesh; if ((m as unknown as THREE.SkinnedMesh).isSkinnedMesh || o.userData.keepLines) return
      if (m.isMesh && !(m as unknown as THREE.InstancedMesh).isInstancedMesh && o.name !== 'hull' && o.name !== 'ink') {
        const hull = /^room_/.test(o.name) ? [] : kin(o, 'hull'), ink = kin(o, 'ink')
        if (hull.length || ink.length) { const g = m.geometry; if (!g.boundingSphere) g.computeBoundingSphere(); const big = g.boundingSphere!.radius > 5 || /^(town|ground|dome)_/.test(o.name); if (big && !g.boundingBox) g.computeBoundingBox(); out.push({ o, c: g.boundingSphere!.center, r: g.boundingSphere!.radius, hull, ink, box: big && !o.matrixAutoUpdate ? g.boundingBox!.clone().applyMatrix4(o.matrixWorld) : null, bits: /^town_bits/.test(o.name) }) }
      }
      for (const c of o.children) if (c.name !== 'hull' && c.name !== 'ink') walk(c)
    }; walk(root); this.things = out; this.i = 0
  }
  /** h: how tall the picture is, in points. lines, edge: how far off big things keep their creases and their outline */
  update(root: THREE.Object3D, cam: THREE.PerspectiveCamera, h: number, lines: number, edge: number, /** anything lower than this is a long way down, and can manage without */ below = -1e9) {
    if (root !== this.root || ++this.age > 420) { this.scan(root); this.i = 0 } const T = this.things, e = cam.position, k = h / (2 * Math.tan((cam.fov * Math.PI) / 360)), n = this.age < 2 ? T.length : Math.ceil(T.length / 10)
    for (let j = 0; j < n; j++) { const t = T[this.i++ % T.length]; let a: boolean, b: boolean
      if (t.box) { const d = t.box.distanceToPoint(e); a = d < (t.bits ? edge * 0.5 : edge); b = d < (t.bits ? lines * 0.6 : lines); if (t.bits) t.o.visible = d < edge * 0.85 } else { const m = t.o.matrixWorld.elements, s = Math.hypot(m[0], m[1], m[2]), px = (t.r * s * k) / Math.max(0.1, this.V.copy(t.c).applyMatrix4(t.o.matrixWorld).distanceTo(e) - t.r * s); const w = m[13] < below ? 3 : 1; a = px > 6.5 * w; b = px > 17 * w }
      for (const q of t.hull) q.visible = a; for (const q of t.ink) q.visible = b }
  }
}
