import * as THREE from 'three'
import { FACE_V, Moulds, moulds } from '../acting/mouth'
import { cuttable } from './cutaway'
import { LIGHT_F, LINE_V, PARS_V, THIN_F, U } from './shared'

/** world: stays put. prop: can be moved, opened or picked up. plant: grows. bed: grows low down, in company, and is meant to be looked past: one soft mass, not four hundred leaves */
type Kind = 'world' | 'ground' | 'actor' | 'prop' | 'plant' | 'bed'
const VERT = /* glsl */`
  attribute vec4 color; attribute vec4 _fx;
  varying vec3 vC; varying float vAO; varying vec3 vN; varying vec3 vW; varying vec4 vFx;
  ${PARS_V}
  #ifdef ACTOR
    ${FACE_V}
  #endif
  #include <common>
  #include <skinning_pars_vertex>
  void main() {
    vec3 objectNormal = normal;
    #include <skinbase_vertex>
    #include <skinnormal_vertex>
    #ifdef ACTOR
      vec3 transformed = moulded(position, normal);
    #else
      vec3 transformed = position;
    #endif
    #include <skinning_vertex>
    mat4 M = modelMatrix;
    #ifdef USE_INSTANCING
      M = M * instanceMatrix;
    #endif
    vec4 w = M * vec4(transformed, 1.0); w.xyz = swayed(w.xyz, _fx.y);
    vW = w.xyz; vN = mat3(M) * objectNormal; vC = color.rgb; vAO = color.a; vFx = _fx;
    gl_Position = projectionMatrix * viewMatrix * w;
  }`
const FRAG = /* glsl */`
  varying vec3 vC; varying float vAO; varying vec3 vN; varying vec3 vW; varying vec4 vFx;
  uniform vec3 uTint; uniform float uWarm; uniform vec2 uGrit; uniform sampler2D uStroke; uniform float uCel;
  ${LIGHT_F}
  #ifdef ACTOR
    ${THIN_F}
  #endif
  void main() {
    #ifdef ACTOR
      thin();
    #endif
    vec3 N = normalize(vN); if (!gl_FrontFacing) N = -N;
    #ifdef BED
      N = normalize(mix(N, vec3(0.0, 1.0, 0.0), 0.62));
    #endif
    vec3 V = normalize(cameraPosition - vW); float nl = dot(N, uKey); vec3 base = vC * mix(uTint, vec3(1.0), step(0.5, vFx.z));
    #ifndef ACTOR
      vec3 a = abs(N); vec2 q = a.y > max(a.x, a.z) ? vW.xz : a.x > a.z ? vW.zy : vW.xy;
      float wet = 0.0; if (uStyle > 0.5) {
        vec3 g1 = texture(uStroke, q * 0.19).rgb - 0.5, g2 = texture(uStroke, q * 0.047 + 0.31).rgb - 0.5; wet = g1.r + g2.r * 0.8; float dry = 1.0;
        #ifdef PROP
          dry = 1.0 - uCel;
        #endif
        base *= 1.0 + (wet + g1.b * 0.35) * uGrit.x * dry; base *= 1.0 + vec3(1.0, 0.1, -1.0) * (g1.g + g2.g) * uGrit.y * dry;
      } else base *= 1.0 + (texture(uPaint, q * 0.21).r - 0.5) * 0.14 + (texture(uPaint, q.yx * 0.057).r - 0.5) * 0.11;
    #endif
    if (uStyle > 0.5) {
      if (vFx.z > 0.5) { gl_FragColor = vec4(base * (vFx.z > 1.5 ? 1.0 : mix(0.22, 1.0, night(vW))), 1.0); return; }
      #ifdef ACTOR
        gl_FragColor = vec4(bodyLit(base, N, vW, vAO), 1.0);
      #else
        float sh = castShadow(vW, nl), k = smoothstep(-0.05, 0.12, nl) * mix(0.55, 1.0, max(nl, 0.0)) * sh, o = vAO;
        #ifdef GROUND
          vec4 t = groundTex(vW); float u = step(0.8, N.y); k *= mix(1.0, t.g, u); o = mix(o, t.b, u);
        #endif
        vec3 c; if (uStyle > 1.5) { float occ = sh;
        #ifdef GROUND
          occ *= mix(1.0, t.g, u);
        #endif
        c = placeWay(base, N, vW, o, occ, sh, wet, floor(vFx.x * 31.875 + 0.5)); } else c = placeLit(base, N, vW, o, k, sh, wet);
        #ifdef BED
          c *= 0.80;
        #endif
        #ifdef PROP
          if (uCel > 0.5) c = bodyLit(base, N, vW, vAO);
        #endif
       
        float e = distance(cameraPosition, vW); gl_FragColor = vec4(mix(c, uFar.rgb, uFar.a * smoothstep(14.0, 80.0, e)), 1.0);
      #endif
      return;
    }
    float v = nl * 0.5 + 0.5, warm = vFx.x, sh = castShadow(vW, nl);
    #ifdef PLANT
      warm = groundTex(vW).r * 0.8;
    #endif
    #ifdef GROUND
      vec4 g = groundTex(vW); warm = max(warm, g.r); float up = step(0.8, N.y); v = mix(v, min(v, mix(0.2, 1.0, g.g)), up); float ao = mix(vAO, g.b, up);
    #else
      float ao = vAO;
    #endif
    #ifdef ACTOR
      warm = groundTex(vW + N * 0.25).r * 0.85 * smoothstep(3.4, 1.2, vW.y) * (0.55 + 0.45 * smoothstep(-0.2, 0.6, N.y + 0.3)) + uWarm;
      v = mix(v, v * (0.55 + 0.45 * ao), 0.8);
    #endif
    #ifndef ACTOR
      v = min(v, mix(0.22, 1.0, sh));
    #endif
    vec3 c = cel(base, v);
    c *= mix(vec3(0.52, 0.47, 0.66), vec3(1.0), smoothstep(0.0, 1.0, ao));
    c = warmed(c, base * mix(vec3(0.80, 0.74, 0.86), vec3(1.0), ao) * mix(0.90, 1.0, band(0.36, v, 0.02)), warm);
    #ifdef ACTOR
      float rim = 1.0 - max(dot(N, V), 0.0); c += base * 0.16 * band(0.70, rim, 0.02) * step(0.36, v);
    #else
      float d = distance(cameraPosition, vW); c = mix(c, vec3(0.155, 0.150, 0.235), 0.30 * smoothstep(16.0, 74.0, d));
    #endif
    c *= mix(0.80, 1.0, uPower); float dark = mix(0.30, 1.0, night(vW));
    gl_FragColor = vec4(mix(c, base, step(0.5, vFx.z)) * dark, 1.0);
  }`
const pick = (extra: Record<string, THREE.IUniform> = {}) => ({ ...U, uTint: { value: new THREE.Color(1, 1, 1) }, uWarm: { value: 0 }, ...extra })
const cache = new Map<string, THREE.ShaderMaterial>()
export function toon(kind: Kind = 'world', o: { tint?: THREE.Color; unique?: boolean; side?: THREE.Side } = {}): THREE.ShaderMaterial {
  const k = kind + (o.side ?? 0)
  if (!o.unique && !o.tint && cache.has(k)) return cache.get(k)!
  const m = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: pick(kind === 'actor' ? moulds() : {}), defines: { [kind.toUpperCase()]: 1 }, side: o.side ?? THREE.FrontSide, name: 'toon-' + kind })
  if (o.tint) m.uniforms.uTint.value = o.tint; else if (kind !== 'actor') cuttable(m)
  if (!o.unique && !o.tint) cache.set(k, m)
  return m
}

/** Inverted hull: back faces pushed out along averaged normals by a screen-space amount, so line weight never boils. */
export const hullMat = new THREE.ShaderMaterial({
  name: 'hull', side: THREE.BackSide, uniforms: { ...U, uHull: { value: 1 }, uMine: { value: 0 } },
  vertexShader: /* glsl */`
    attribute vec4 _fx; attribute vec3 _sn; uniform float uHull;
    ${PARS_V}
    attribute vec4 color; varying vec3 vInk;
    #ifdef ACTOR
      ${FACE_V}
    #else
      uniform float uMine, uCel;
      ${LINE_V}
    #endif
    #include <common>
    #include <skinning_pars_vertex>
    void main() {
      vec3 objectNormal = _sn;
      #include <skinbase_vertex>
      #include <skinnormal_vertex>
      #ifdef ACTOR
        vec3 transformed = moulded(position, _sn);
      #else
        vec3 transformed = position;
      #endif
      #include <skinning_vertex>
      mat4 M = modelMatrix;
      #ifdef USE_INSTANCING
        M = M * instanceMatrix;
      #endif
      vec4 w = M * vec4(transformed, 1.0); w.xyz = swayed(w.xyz, _fx.y);
      vec4 mv = viewMatrix * w; float d = max(-mv.z, 0.1);
      vec3 n = normalize(mat3(viewMatrix) * (mat3(M) * objectNormal));
      #ifdef ACTOR
        vec4 P = uPenP;
      #else
        vec4 P = uPenW;
      #endif
      float t = inkPx(d) * d * uInk.z * _fx.w * 2.0 * uHull * pen(P, n, d);
      mv.xyz += n * t; mv.z -= t * 0.4;
      #ifndef ACTOR
        #ifdef BED
        vInk = mix(vec3(0.050, 0.040, 0.070), color.rgb * color.rgb * 0.42, 0.9);
        #else
        vInk = uMine * uCel > 0.5 ? vec3(0.050, 0.040, 0.070) : lineIn(w.xyz, color.rgb, d);
        #endif
      #else
        vInk = inked(uPenP, color.rgb);
      #endif
      gl_Position = _fx.w < 0.01 || t < 1e-6 ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * mv;
    }`,
  fragmentShader: `
    #ifdef ACTOR
      ${THIN_F}
      varying vec3 vInk; void main() { thin(); gl_FragColor = vec4(vInk, 1.0); }
    #else
      varying vec3 vInk; void main() { gl_FragColor = vec4(vInk, 1.0); }
    #endif`,
})
const HULL_F = hullMat.fragmentShader
/** round things that can move */
export const hullProp = new THREE.ShaderMaterial({ name: 'hull-prop', side: THREE.BackSide, uniforms: { ...U, uHull: { value: 1 }, uMine: { value: 1 } }, vertexShader: hullMat.vertexShader, fragmentShader: HULL_F }); cuttable(hullMat, false);
/** and for a flower bed: a thinner pen, dipped in something green */
export const hullBed = new THREE.ShaderMaterial({ name: 'hull-bed', side: THREE.BackSide, defines: { BED: 1 }, uniforms: { ...U, uHull: { value: 0.55 }, uMine: { value: 0 } }, vertexShader: hullMat.vertexShader, fragmentShader: HULL_F }); cuttable(hullBed, false); cuttable(hullProp, false)
/** each person has their own, because the outline has to follow their cheeks */
export const actorHull = (m: Moulds) => new THREE.ShaderMaterial({ name: 'hull-actor', side: THREE.BackSide, defines: { ACTOR: 1 }, uniforms: { ...U, uHull: { value: 1.12 }, ...m }, vertexShader: hullMat.vertexShader, fragmentShader: HULL_F })

/** Crease lines: each edge is a camera-facing ribbon with a pixel width, anti-aliased by MSAA like any other geometry. */
export const ribbonMat = new THREE.ShaderMaterial({
  name: 'ribbon', side: THREE.DoubleSide, uniforms: { ...U, uMine: { value: 0 } },
  vertexShader: /* glsl */`
    attribute vec3 ia; attribute vec3 ib; attribute vec2 iw;
    uniform vec2 uRes; uniform float uMine, uCel, uPenI; varying vec3 vInk; ${PARS_V}
    ${LINE_V}
    void main() {
      vec4 wa = modelMatrix * vec4(ia, 1.0), wb = modelMatrix * vec4(ib, 1.0); wa.xyz = swayed(wa.xyz, iw.y); wb.xyz = swayed(wb.xyz, iw.y);
      vec4 a = viewMatrix * wa, b = viewMatrix * wb; float nz = -0.12;
      if (a.z > nz && b.z > nz) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
      if (a.z > nz) a = mix(b, a, (nz - b.z) / (a.z - b.z)); else if (b.z > nz) b = mix(a, b, (nz - a.z) / (b.z - a.z));
      vec4 p = position.y < 0.5 ? a : b; float d = -p.z, fade = 1.0 - smoothstep(uPenW.w * 0.30, uPenW.w * 0.62, d), q = uPenI * fade; if (q < 0.02) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; } float px = inkPx(d) * uInk.w * iw.x * 2.0 * uRes.y / 1080.0 * q; px = uStyle > 1.5 ? max(px, 0.8 * min(q * 2.0, 1.0)) : max(px, 0.8);
      p.xyz *= 1.0 - min(0.0018 + 0.012 / max(d, 0.5), 0.02);
      vec4 ca = projectionMatrix * a, cb = projectionMatrix * b, c = projectionMatrix * p;
      vec2 dir = (cb.xy / cb.w - ca.xy / ca.w) * uRes; float l = length(dir); dir = l > 1e-4 ? dir / l : vec2(1.0, 0.0);
      vec2 o = vec2(-dir.y, dir.x) * position.x + dir * (position.y * 2.0 - 1.0) * 0.45;
      c.xy += o * px / uRes * c.w; gl_Position = c; vInk = uMine * uCel > 0.5 ? vec3(0.055, 0.045, 0.080) : lineIn(position.y < 0.5 ? wa.xyz : wb.xyz, vec3(0.50, 0.49, 0.46), d);
    }`,
  fragmentShader: `varying vec3 vInk; void main() { gl_FragColor = vec4(vInk, 1.0); }`,
})
export const ribbonProp = new THREE.ShaderMaterial({ name: 'ribbon-prop', side: THREE.DoubleSide, uniforms: { ...U, uMine: { value: 1 } }, vertexShader: ribbonMat.vertexShader, fragmentShader: ribbonMat.fragmentShader }); cuttable(ribbonMat, false); cuttable(ribbonProp, false)
const quad = { p: new Float32Array([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0]), i: [0, 1, 2, 0, 2, 3] }
export function ribbons(lines: THREE.BufferGeometry, prop = false): THREE.Mesh {
  const P = lines.getAttribute('position'), F = lines.getAttribute('_fx'), n = P.count / 2, a = new Float32Array(n * 3), b = new Float32Array(n * 3), w = new Float32Array(n * 2)
  for (let i = 0; i < n; i++) { for (let k = 0; k < 3; k++) { a[i * 3 + k] = P.getComponent(i * 2, k); b[i * 3 + k] = P.getComponent(i * 2 + 1, k) } w[i * 2] = F.getX(i * 2); w[i * 2 + 1] = F.getY(i * 2) }
  const g = new THREE.InstancedBufferGeometry(); g.instanceCount = n
  g.setAttribute('position', new THREE.BufferAttribute(quad.p, 3)); g.setIndex(quad.i)
  g.setAttribute('ia', new THREE.InstancedBufferAttribute(a, 3)); g.setAttribute('ib', new THREE.InstancedBufferAttribute(b, 3)); g.setAttribute('iw', new THREE.InstancedBufferAttribute(w, 2))
  lines.computeBoundingSphere(); g.boundingSphere = lines.boundingSphere!.clone(); const m = new THREE.Mesh(g, prop ? ribbonProp : ribbonMat); m.name = 'ink'; return m
}
/** flat, unlit colour (glows, screens) */
export function flat(color: THREE.ColorRepresentation, o: THREE.MeshBasicMaterialParameters = {}) { return new THREE.MeshBasicMaterial({ color, ...o }) }
