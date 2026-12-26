/** Every window is a lamp. What comes out of it lies on the pavement in the shape of the window, and whoever is in walks about in it.
 *
 * The shapes are cut out by art/roomy.py (`spill`), one to a pane, thrown by a lamp hung a little way into the room. Here they are lit: the same colour as that pane's
 * lampshade, the same people as you'd see on the blind, gone when the light goes off and nearly gone when the shutters are down. */
import * as THREE from 'three'
import { U } from '../render/shared'
import { look, relit, type Look } from '../render/look'
import { SHADOWS } from './shadows'
import { uRoom } from './rooms'

export function spill(m: THREE.Mesh, state: THREE.Texture) {
  m.renderOrder = 2; m.castShadow = m.receiveShadow = false
  m.material = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4, blending: THREE.CustomBlending, blendSrc: THREE.OneMinusDstColorFactor, blendDst: THREE.OneFactor,
    uniforms: { uState: { value: state }, uPower: U.uPower, uTime: U.uTime, uStyle: U.uStyle, uSpill: U.uSpill, uMatter: U.uMatter, uRoom },
    vertexShader: `attribute vec4 color; uniform highp sampler2D uState; varying vec2 vU; varying vec2 vH; varying float vE; varying vec4 vS; varying float vI; varying vec3 vW; varying float vK; varying float vT; void main() { vI = color.r * 255.0; vT = texelFetch(uState, ivec2(int(color.r * 255.0 + 0.5), 1), 0).y; vU = uv; vH = color.yz * 255.0 / vec2(30.0, 60.0); vK = step(0.5, color.a); vE = fract(color.a * 255.0 / 128.0) * 128.0 / 100.0; vS = texelFetch(uState, ivec2(int(color.r * 255.0 + 0.5), 0), 0); vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `varying vec2 vU; varying vec2 vH; varying float vE; varying vec4 vS; varying float vI; varying vec3 vW; varying float vK; varying float vT; uniform float uPower, uTime, uStyle, uSpill, uMatter; uniform vec3 uRoom[10];
      ${SHADOWS}
      void main() {
        float id = floor(vI + 0.5), g = clamp(vU.y / max(vH.y, 0.1), -1.2, 1.2) * 0.5 + 0.5, h = hash1(id), hard = step(2.5, uStyle) * step(uStyle, 3.5), e = clamp(vE, 0.0, 1.0);
        float a = mix(smoothstep(0.0, 1.0, e), smoothstep(0.5 - fwidth(e), 0.5 + fwidth(e), e), hard) * mix(1.0, 0.42, smoothstep(0.0, 1.0, g)) * vS.w * mix(0.22, 1.0, vS.y);
        vec3 c = h < 0.80 ? vec3(1.0, 0.76, 0.30) : h < 0.90 ? vec3(1.0, 0.84, 0.50) : h < 0.96 ? vec3(1.0, 0.64, 0.40) : vec3(0.50, 0.86, 0.70);
        if (uMatter > 0.5) c = mix(vec3(1.0, 0.87, 0.64), uRoom[vT > 0.5 ? int(vT + 0.5) : 1 + int(floor(hash1(id + 11.7) * 8.99))] * 1.25, 0.42) * mix(0.55, 1.0, hash1(id + 5.9));
        if (vK > 0.5) { // the one with the tank: it's the water that gets about
          vec2 q = vW.xz * 1.5; float t = uTime * 0.55, w = 0.0; for (int i = 0; i < 3; i++) { float k = float(i); q += vec2(sin(q.y * 1.3 + t + k * 1.7), cos(q.x * 1.1 - t * 0.8 + k * 2.3)) * 0.55; w += 1.0 / (0.35 + 6.0 * abs(sin(q.x + q.y * 0.6))); } c = vec3(0.20, 0.74, 0.70) * (0.45 + 0.34 * w);
        } else if (a > 0.02) {
          float d = distance(cameraPosition, vW), near = 1.0 - smoothstep(22.0, 34.0, d);
          if (near > 0.01) { float s = shadows(vU, vH, id, vS.z, uTime), w = mix(0.05, 0.20, g); a *= 1.0 - 0.66 * near * (1.0 - smoothstep(-w, w, s)); }
        }
        gl_FragColor = vec4(c * a * uSpill * mix(0.4, 1.0, uPower), 1.0);
      }`,
  }); const mat = m.material as THREE.ShaderMaterial, lay = (l: Look) => { mat.blendSrc = l.way?.matter ? THREE.DstColorFactor : THREE.OneMinusDstColorFactor }; relit.add(lay); lay(look); /* light on grass is bright grass, not milk */ return mat
}

/** Small lamps doing small jobs. The strip over the kitchen counter, the line of light the ceiling hides, the glow under the sofa: each one lights the thing right next to it and
 * nothing else. The big soft light in the room comes from air.ts; this is the part with an edge to it. Shapes, colours and strengths are cut out by art/scene.py (`pool`) */
export function pools(m: THREE.Mesh) {
  m.renderOrder = 1; m.castShadow = m.receiveShadow = false
  m.material = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -6, blending: THREE.CustomBlending, blendSrc: THREE.OneMinusDstColorFactor, blendDst: THREE.OneFactor,
    uniforms: { uPower: U.uPower, uPools: U.uPools },
    vertexShader: `attribute vec4 color; varying vec4 vC; void main() { vC = color; gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position, 1.0); }`,
    fragmentShader: `varying vec4 vC; uniform float uPower, uPools; void main() { gl_FragColor = vec4(vC.rgb * vC.a * uPools * mix(0.25, 1.0, uPower), 1.0); }`,
  }); return m.material as THREE.ShaderMaterial
}
