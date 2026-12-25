/** Uniforms and GLSL shared by every material. Colours are authored in display space, as on a 2005 console, so there is no tone mapping. */
import * as THREE from 'three'

export const U = {
  uTime: { value: 0 },
  uKey: { value: new THREE.Vector3(0.50, 0.80, 0.22).normalize() },
  uShadow: { value: null as THREE.Texture | null },
  uShadowM: { value: new THREE.Matrix4() },
  uShadowOn: { value: 0 },
  uGround: { value: null as THREE.Texture | null },
  uGroundRect: { value: new THREE.Vector4(-50, -50, 100, 100) }, // x0,z0,w,h
  uPaint: { value: null as THREE.Texture | null },
  /** x: near ink px, y: far ink px, z: world size of one pixel at distance 1, w: ribbon scale */
  uInk: { value: new THREE.Vector4(3.4, 1.0, 0.001, 0.62) },
  uRes: { value: new THREE.Vector2(1, 1) },
  uPower: { value: 1 }, // station lighting level
  /** things that make plants lean out of the way: x, z, how hard, how far. First is whoever is playing */
  uShy: { value: [new THREE.Vector4(0, 0, 0, 1), new THREE.Vector4(0, 0, 0, 1)] },
  uSoft: { value: 0 }, // 0: orange street lamps, 1: the calmer light indoors
}

export const PARS_V = /* glsl */`
  uniform float uTime; uniform vec4 uInk; uniform vec4 uShy[2];
  vec3 swayed(vec3 p, float s) {
    if (s <= 0.0) return p;
    float t = uTime * 1.15 + p.x * 0.7 + p.z * 0.9;
    p.x += (sin(t) + 0.45 * sin(t * 2.3 + 1.0)) * 0.055 * s;
    p.z += (cos(t * 0.83) + 0.4 * sin(t * 1.9)) * 0.055 * s;
    #ifndef ACTOR
    for (int i = 0; i < 2; i++) { vec2 d = p.xz - uShy[i].xy; float l = length(d), k = uShy[i].z * s * smoothstep(0.25, 0.5, l) * (1.0 - smoothstep(0.5, 0.5 + uShy[i].w, l)); if (k > 0.0) { p.xz += d / l * k * 0.42; p.y -= k * 0.10; } }
    #endif
    return p;
  }
  float inkPx(float d) { return mix(uInk.x, uInk.y, smoothstep(3.0, 48.0, d)); }
`

export const LIGHT_F = /* glsl */`
  uniform vec3 uKey; uniform sampler2D uShadow; uniform mat4 uShadowM; uniform float uShadowOn; uniform float uPower; uniform float uSoft;
  uniform sampler2D uGround; uniform vec4 uGroundRect; uniform sampler2D uPaint;
  float castShadow(vec3 w, float nl) {
    if (uShadowOn < 0.5) return 1.0;
    vec3 s = (uShadowM * vec4(w, 1.0)).xyz * 0.5 + 0.5;
    if (s.x < 0.01 || s.y < 0.01 || s.x > 0.99 || s.y > 0.99 || s.z > 1.0) return 1.0;
    float b = 0.0012 + 0.003 * (1.0 - clamp(nl, 0.0, 1.0)), a = 0.0; vec2 px = 1.0 / vec2(textureSize(uShadow, 0));
    for (int i = 0; i < 4; i++) { vec2 o = vec2(float(i & 1) - 0.5, float(i >> 1) - 0.5) * 1.3; vec2 uv = s.xy + o * px; vec2 f = fract(uv / px - 0.5); vec2 q = (floor(uv / px - 0.5) + 0.5) * px;
      float c0 = step(s.z - b, texture(uShadow, q).r), c1 = step(s.z - b, texture(uShadow, q + vec2(px.x, 0.0)).r), c2 = step(s.z - b, texture(uShadow, q + vec2(0.0, px.y)).r), c3 = step(s.z - b, texture(uShadow, q + px).r);
      a += mix(mix(c0, c1, f.x), mix(c2, c3, f.x), f.y); }
    return smoothstep(0.35, 0.65, a * 0.25);
  }
  vec4 groundTex(vec3 w) { return texture(uGround, (w.xz - uGroundRect.xy) / uGroundRect.zw); }
  float band(float a, float v, float w) { float f = max(fwidth(v), 0.0008) + w; return smoothstep(a - f, a + f, v); }
  /** three cel bands: cool shadow, half tone, full colour */
  vec3 cel(vec3 base, float v) {
    #ifdef ACTOR
      vec3 c = mix(base * vec3(0.69, 0.65, 0.80), base * vec3(0.88, 0.85, 0.93), band(0.26, v, 0.040));
      return mix(c, base, band(0.47, v, 0.045));
    #else
      vec3 c = mix(base * vec3(0.60, 0.57, 0.74), base * vec3(0.83, 0.80, 0.89), band(0.36, v, 0.012));
      return mix(c, base, band(0.60, v, 0.012));
    #endif
  }
  vec3 warmed(vec3 c, vec3 base, float w) {
    #ifdef GROUND
      vec3 hot = mix(base * vec3(1.38, 1.10, 0.76) + vec3(0.165, 0.082, 0.0), base * vec3(1.26, 1.13, 0.94) + vec3(0.110, 0.066, 0.010), uSoft); w = 1.0 - pow(1.0 - min(w, 1.0), 1.7);
    #else
      vec3 hot = mix(base * vec3(1.22, 1.08, 0.80) + vec3(0.135, 0.072, 0.012), base * vec3(1.19, 1.10, 0.94) + vec3(0.090, 0.056, 0.016), uSoft); w = 1.0 - pow(1.0 - min(w, 1.0), 1.25);
    #endif
    float s = 0.45 * smoothstep(0.08, 0.16, w) + 0.30 * smoothstep(0.26, 0.36, w) + 0.25 * smoothstep(0.52, 0.64, w);
    return mix(c, min(hot, vec3(1.0)), 0.78 * mix(w, s, 0.62) * uPower);
  }
`

export function paintTexture(): THREE.Texture {
  // Tileable dabs of a wide dry brush. Kept very low contrast in the shader.
  const n = 256, c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d')!
  let s = 7; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647)
  g.fillStyle = '#808080'; g.fillRect(0, 0, n, n)
  for (let i = 0; i < 520; i++) {
    const x = r() * n, y = r() * n, l = 14 + r() * 60, w = 3 + r() * 16, a = -0.5 + r() * 0.7, v = r() > 0.5 ? 255 : 0
    g.fillStyle = `rgba(${v},${v},${v},${0.03 + r() * 0.06})`
    for (const ox of [-n, 0, n]) for (const oy of [-n, 0, n]) { g.save(); g.translate(x + ox, y + oy); g.rotate(a); g.beginPath(); g.ellipse(0, 0, l, w, 0, 0, 7); g.fill(); g.restore() }
  }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.NoColorSpace; t.anisotropy = 4; return t
}
