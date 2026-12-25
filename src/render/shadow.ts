import * as THREE from 'three'
import { U } from './shared'

/** One small sun-style shadow map that only moving things draw into. Static shadows are baked in Blender. */
export const CAST = 1 // layer
/** let an object throw a shadow; outlines, crease lines and brows (which are bent into shape by their own shader) don't */
export const casts = (o: THREE.Object3D, on = true) => o.traverse(q => { if (on && q.name !== 'hull' && q.name !== 'ink' && q.name !== 'brow') q.layers.enable(CAST); else q.layers.disable(CAST) })
/** things that throw shadows but are drawn by their own rules */
export const casters = new THREE.Scene()
export class Shadow {
  cam: THREE.OrthographicCamera; rt: THREE.WebGLRenderTarget
  private mat = new THREE.ShaderMaterial({
    vertexShader: `#include <common>
      #include <skinning_pars_vertex>
      void main() {
        #include <skinbase_vertex>
        vec3 transformed = position;
        #include <skinning_vertex>
        mat4 M = modelViewMatrix;
        #ifdef USE_INSTANCING
          M = M * instanceMatrix;
        #endif
        gl_Position = projectionMatrix * M * vec4(transformed, 1.0); }`,
    fragmentShader: `void main() { gl_FragColor = vec4(1.0); }`, side: THREE.DoubleSide,
  })
  private full: number
  constructor(size: number, private span = 15) { this.full = size;
    this.cam = new THREE.OrthographicCamera(-span, span, span, -span, 1, 60); this.cam.layers.set(CAST)
    this.rt = new THREE.WebGLRenderTarget(size, size, { depthTexture: new THREE.DepthTexture(size, size, THREE.UnsignedIntType) })
    const t = this.rt.depthTexture!; t.minFilter = t.magFilter = THREE.NearestFilter; U.uShadow.value = t; U.uShadowOn.value = 1
  }
  /** a soft shadow is a small one, looked at closely */
  soft(k: number) { const n = Math.round(this.full * (k > 0.7 ? 0.32 : k > 0.2 ? 0.55 : 1)); if (n !== this.rt.width) this.rt.setSize(n, n) }
  render(r: THREE.WebGLRenderer, scene: THREE.Scene, c: THREE.Vector3) {
    const k = U.uCast.value, texel = (this.span * 2) / this.rt.width, f = c.clone()
    f.x = Math.round(f.x / texel) * texel; f.z = Math.round(f.z / texel) * texel; f.y = c.y > 3.6 ? c.y : 0
    this.cam.position.copy(f).addScaledVector(k, 30); this.cam.lookAt(f); this.cam.updateMatrixWorld()
    U.uShadowM.value.multiplyMatrices(this.cam.projectionMatrix, this.cam.matrixWorldInverse)
    const o = scene.overrideMaterial, bg = scene.background; scene.overrideMaterial = this.mat; scene.background = null; U.uShadowOn.value = 0
    r.setRenderTarget(this.rt); r.clear(); r.render(scene, this.cam); if (casters.children.length) r.render(casters, this.cam); r.setRenderTarget(null)
    scene.overrideMaterial = o; scene.background = bg; U.uShadowOn.value = 1
  }
}
