/** Uniforms and GLSL shared by every material. Colours are authored in display space, as on a 2005 console, so there is no tone mapping. */
import * as THREE from 'three'
import { PEN_V, WAYS_F } from './ways'

export const U = {
  uTime: { value: 0 },
  uKey: { value: new THREE.Vector3(0.50, 0.80, 0.22).normalize() },
  /** where people's shadows fall from. Under one lamp it is that lamp, so they swing round as you walk past */
  uCast: { value: new THREE.Vector3(0.50, 0.80, 0.22).normalize() },
  uShadow: { value: null as THREE.Texture | null },
  uShadowM: { value: new THREE.Matrix4() },
  uShadowOn: { value: 0 },
  uGround: { value: null as THREE.Texture | null },
  uGroundRect: { value: new THREE.Vector4(-50, -50, 100, 100) }, // x0,z0,w,h
  uPaint: { value: null as THREE.Texture | null },
  /** the background painter's brush: r light and dark strokes, g drifts of warm and cool, b bristles */
  uStroke: { value: null as THREE.Texture | null },
  /** 1: things that move are inked and flat like a cel, and only what stays put is painted. You can always tell which drawer is going to open */
  uCel: { value: 0 },
  /** x: near ink px, y: far ink px, z: world size of one pixel at distance 1, w: ribbon scale */
  uInk: { value: new THREE.Vector4(3.4, 1.0, 0.001, 0.62) },
  uRes: { value: new THREE.Vector2(1, 1) },
  uPower: { value: 1 }, // station lighting level
  /** things that make plants lean out of the way: x, z, how hard, how far. First is whoever is playing */
  uDuck: { value: [new THREE.Vector4(), new THREE.Vector4()] },
  /** up to four plants that have just been rung like a bell: where, and which way they've swung */ uRung: { value: Array.from({ length: 4 }, () => new THREE.Vector4(0, -999, 0, 0)) },
  uShy: { value: [new THREE.Vector4(0, 0, 0, 1), new THREE.Vector4(0, 0, 0, 1)] },
  /** 0: the original look, everything below unused. 1: lit by the air */
  uStyle: { value: 0 },
  uAirA: { value: null as THREE.Data3DTexture | null }, uAirB: { value: null as THREE.Data3DTexture | null }, uAirO: { value: new THREE.Vector3() }, uAirS: { value: new THREE.Vector3(1, 1, 1) }, /** a height nobody goes to, left out of the file */ uAirG: { value: new THREE.Vector2(1e4, 1e4) },
  /** a second box of light inside the first one, for a place that hangs over the street. Part of it turns: about where, by how much, and which part (inner edge, outer edge, bottom, top) */
  uUpA: { value: null as THREE.Data3DTexture | null }, uUpB: { value: null as THREE.Data3DTexture | null }, uUpO: { value: new THREE.Vector3() }, uUpS: { value: new THREE.Vector3(0, 0, 0) }, /** upstairs: how much the lamps are giving, and how much of everything else there is to see by */ uUpP: { value: new THREE.Vector2(1, 1) }, uTurn: { value: new THREE.Vector4(0, 0, 1, 0) }, uRing: { value: new THREE.Vector4(0, 0, 0, 0) },
  /** the habitat's own glow under open sky, and what is left of it indoors with the lamps off; the big lamp in the ribs; what shade does to a person */
  uSpark: { value: Array.from({ length: 4 }, () => new THREE.Vector4(0, -99, 0, 1)) }, uSparkC: { value: Array.from({ length: 4 }, () => new THREE.Vector3()) }, // a few that move or flicker: where and how far, then what colour
  uAmb: { value: new THREE.Vector3(0.3, 0.3, 0.3) }, uDim: { value: new THREE.Vector3(0.1, 0.1, 0.1) }, uKeyC: { value: new THREE.Vector3(0.3, 0.3, 0.3) }, uShade: { value: new THREE.Vector3(0.6, 0.64, 0.7) },
  /** lamplight: x how fast it falls away into the corners, y how much of its own colour it keeps, z the brightness that doesn't change, w how dark a shadow it throws */
  uMood: { value: new THREE.Vector4(0, 1, 0.7, 0.5) },
  /** where a lamp is strong: x how far it warms up blue and lilac things (which would only go pink otherwise), y how far it pushes the station's own light out of the way */
  uWash: { value: new THREE.Vector2(0, 0) },
  /** paint: x how much of the brush you can see, y how far its colour wanders */
  uGrit: { value: new THREE.Vector2(0.14, 0) },
  /** x: tones to a doubling of light, y: how soft their edges are, z: how much the brush wanders, w: how far to go */
  uTones: { value: new THREE.Vector4(1.6, 0.2, 1, 0.6) },
  /** people: x darkest and y brightest they're allowed to get, z how much coloured light they take, w edge light */
  uFace: { value: new THREE.Vector4(0.5, 1.2, 0.5, 0.5) },
  /** lines on scenery: how far from black (0) towards the colour of the light they sit in */
  /** how much of a window's light gets out on to the pavement */ uSpill: { value: 0.5 }, /** and how much the small lamps do to whatever's beside them */ uPools: { value: 1 }, uInkLit: { value: 0 }, uHalo: { value: 1 }, /** what's outside. x how big the stars are, y how softly day turns to night on a planet, z a thin glow round its edge */ uSky: { value: new THREE.Vector3(1, 0, 0) },
  /** how far out of the picture somebody's stepped (see aside.ts). Everybody has their own; this one's for whoever hasn't */
  uGone: { value: 0 },
  /** indoors: flat cuts through the scenery, how far gone each one is, and the floor (which stays). They only go as far as the walls of this house (uCutB, measured along uCutX and uCutZ), or as far as Ham (uCutD). Nobody behind uCutP is cut, unless they're in the house */
  uCut: { value: Array.from({ length: 6 }, () => new THREE.Vector4()) }, uCutK: { value: new Array<number>(6).fill(0) }, /** and how much of that was only for the coats on the wall. People don't go with the coats */ uCutU: { value: new Array<number>(6).fill(0) }, uCutY: { value: new THREE.Vector4() }, uCutX: { value: new THREE.Vector4() }, uCutZ: { value: new THREE.Vector4() }, uCutB: { value: new THREE.Vector4() }, uCutD: { value: 0 }, uCutP: { value: 0 }, /** is anything cut at all? */ uCutN: { value: 0 }, /** a house with one side off: downstairs (under x) stays this much further forward (y) */ uCutH: { value: new THREE.Vector2() },
  /** and tall furniture that's been wheeled out of shot: middle and half its size (a negative one: it's round), which way it's turned and how far gone, and the wall behind it and the ceiling over it, which stay */
  uCutO: { value: Array.from({ length: 4 }, () => new THREE.Vector4()) }, uCutR: { value: Array.from({ length: 4 }, () => new THREE.Vector3()) }, uCutW: { value: Array.from({ length: 4 }, () => new THREE.Vector4()) }, /** x: how much ink the cut is drawn in; none, and it's just an edge */ uCutI: { value: new THREE.Vector2(1, 0) },
  /** what distance does: colour, and how much of it by 80 metres */
  uFar: { value: new THREE.Vector4(0.03, 0.035, 0.04, 0.4) },
  /** the newer ways of drawing (uStyle 2 and up, see ways.ts): light from above, light back up off the floor, and what the insides of corners tend to; how form turns, on people and on places; light into picture; the coats of paint */
  uDome: { value: new THREE.Vector3(1, 1, 1) }, uFloor: { value: new THREE.Vector3(1, 1, 1) }, uHollow: { value: new THREE.Vector3(0.4, 0.4, 0.4) }, uForm: { value: new THREE.Vector4(0.3, 0.6, 0.1, 0.2) }, uFormW: { value: new THREE.Vector4(0.2, 0.5, 0.1, 0.1) }, uFilm: { value: new THREE.Vector4(1, 0, 1, 0) }, uCoat: { value: new THREE.Vector4(0, 0, 0, 0) },
  /** the pen, for people and for places */
  uPenP: { value: new THREE.Vector4(1, 0, 0, 1e5) }, uPenW: { value: new THREE.Vector4(1, 0, 0, 1e5) }, /** and for the lines inside a shape */ uPenI: { value: 1 }, /** how blurred a shadow is: 0 cut out, 1 soft */ uBlur: { value: 0 },
  /** 1: metal looks like metal and cloth like cloth, see matter.ts */ uMatter: { value: 0 },
  uSoft: { value: 0 }, // 0: orange street lamps, 1: the calmer light indoors
}

/** how many flat cuts there can be at once */
export const CUTS = 6, OUTS = 4
const CUT_U = /* glsl */`uniform vec4 uCut[6], uCutY, uCutX, uCutZ, uCutB; uniform float uCutK[6];
  float cutWeave(vec2 a) { a = floor(a); return fract(a.x * 0.5 + a.y * a.y * 0.75); }
  vec2 cutPlan(vec3 s) { return vec2(uCutX.x + dot(uCutX.yzw, s), uCutZ.x + dot(uCutZ.yzw, s)); }
  bool cutHere(vec3 s, vec2 g, float near) { return s.x < near || (all(greaterThan(g, uCutB.xy)) && all(lessThan(g, uCutB.zw))); }`
/** the missing fourth wall: scenery on our side of it isn't there. Along the very edge it's drawn in ink: how much ink (less than none: it's gone), and (cutA) how much of this dot is left. Everything's measured in dots, so the edge is as smooth as any other */
export const CUT_F = /* glsl */`${CUT_U} uniform float uCutD, uCutN; uniform vec2 uCutH, uCutI; uniform vec4 uCutO[4], uCutW[4]; uniform vec3 uCutR[4]; float cutA = 1.0; vec3 cutSx, cutSy;
  float cutDots(float v, vec3 k) { float f = abs(dot(k, cutSx)) + abs(dot(k, cutSy)); return f < 0.5 ? v / max(f, 1e-5) : v * 1e5; }
  float cutaway() {
    vec3 s = vec3(1.0, gl_FragCoord.xy) / gl_FragCoord.w; cutSx = dFdx(s); cutSy = dFdy(s);
    /* most of the picture is nowhere near a cut, and can get on with it */ if (uCutN < 0.5) return 0.0; float y = uCutY.x + dot(uCutY.yzw, s); if (y < -0.1) return 0.0; vec2 g = cutPlan(s); if (!cutHere(s, g, uCutD)) return 0.0;
    float p = -1e3, n = cutWeave(gl_FragCoord.xy * 0.5) * 0.25 + cutWeave(gl_FragCoord.xy); bool gone = false;
    for (int i = 0; i < 6; i++) { float k = uCutK[i]; if (k <= 0.0) break; float v = uCut[i].x + dot(uCut[i].yzw, s); if (k > 0.995) p = max(p, cutDots(v, uCut[i].yzw)); else if (v > 0.0 && n < k) gone = true; }
    if (uCutH.y > 0.0) { float v = uCut[0].x + dot(uCut[0].yzw, s) - uCutH.y; p = max(min(p, cutDots(y - uCutH.x, uCutY.yzw)), cutDots(v, uCut[0].yzw)); }
    for (int j = 0; j < 4; j++) if (n < uCutR[j].z) { vec4 o = uCutO[j]; vec2 c = uCutR[j].xy, d = g - o.xy, e = vec2(dot(c, d), c.x * d.y - c.y * d.x); if ((o.w < 0.0 ? dot(e, e) < o.z * o.z : all(lessThan(abs(e), o.zw))) && dot(uCutW[j].xy, g) < uCutW[j].z && y < uCutW[j].w) gone = true; }
    if (gone && y > 0.0) return -1.0; p = min(p, cutDots(y, uCutY.yzw)); cutA = clamp(0.5 - p, 0.0, 1.0); return cutA <= 0.0 ? -1.0 : smoothstep(-2.3, -1.3, p);
  }`
/** first thing in every fragment shader that draws a person */
export const THIN_F = /* glsl */`${CUT_U} uniform float uCutP, uCutU[6]; uniform float uGone; float weave(vec2 a) { a = floor(a); return fract(a.x * 0.5 + a.y * a.y * 0.75); }
  #ifndef GONE
    #define GONE uGone
  #endif
  void thin() { float q = 1.0 / gl_FragCoord.w; if (uCutP > 0.0) { vec3 s = vec3(1.0, gl_FragCoord.xy) * q; if (cutHere(s, cutPlan(s), uCutP)) for (int i = 0; i < 6; i++) if (uCutK[i] > 0.5 && uCut[i].x + dot(uCut[i].yzw, s) > uCutU[i]) discard; }
    float g = GONE; if (g > 0.0 && (g >= 1.0 || weave(gl_FragCoord.xy * 0.5) * 0.25 + weave(gl_FragCoord.xy) < g)) discard; }`
export const PARS_V = /* glsl */`
  uniform float uTime; uniform vec4 uInk; uniform vec4 uShy[2]; uniform vec4 uDuck[2]; uniform vec4 uRung[4];
  vec3 swayed(vec3 p, float s) {
    bool bed = s > 5.0; if (bed) s -= 10.0; // ten too many means it grows in a bed, and has manners
    if (s <= 0.0) return p;
    float t = uTime * 1.15 + p.x * 0.7 + p.z * 0.9;
    p.x += (sin(t) + 0.45 * sin(t * 2.3 + 1.0)) * 0.055 * s;
    p.z += (cos(t * 0.83) + 0.4 * sin(t * 1.9)) * 0.055 * s;
    #ifndef ACTOR
    for (int i = 0; i < 2; i++) { vec2 d = p.xz - uShy[i].xy; float l = length(d), k = uShy[i].z * s * smoothstep(0.25, 0.5, l) * (1.0 - smoothstep(0.5, 0.5 + uShy[i].w, l)); if (k > 0.0) { p.xz += d / l * k * 0.42; p.y -= k * 0.10; } }
    if (bed) for (int i = 0; i < 4; i++) { float k = s * (1.0 - smoothstep(0.35, 0.85, distance(p.xz, uRung[i].xy))); p.xz += uRung[i].zw * k; p.y -= length(uRung[i].zw) * k * 0.35; }
    // and it ducks, if it's standing between you and Ham. [0] is your eye (and how much it minds), [1] is his shoes
    if (bed && uDuck[0].w > 0.0 && p.y < uDuck[1].y + 3.0) { vec2 a = uDuck[0].xz, d = uDuck[1].xz - a; float t = dot(p.xz - a, d) / max(dot(d, d), 0.01), l = length(p.xz - a - d * clamp(t, 0.0, 1.0));
      float w = uDuck[0].w * smoothstep(0.0, 0.12, s) * (1.0 - smoothstep(0.55, 1.35, l)) * (1.0 - smoothstep(0.92, 1.12, t)), h = p.y - uDuck[1].y;
      if (w > 0.0 && h > 0.0) p.y = uDuck[1].y + h * mix(1.0, clamp(mix((uDuck[0].y - uDuck[1].y) * 0.42, 0.18, clamp(t, 0.0, 1.0)) / 1.8, 0.12, 1.0), w); }
    #endif
    return p;
  }
  float inkPx(float d) { return mix(uInk.x, uInk.y, smoothstep(3.0, 48.0, d)); }
  ${PEN_V}
`

const UP = /* glsl */`uniform highp sampler3D uUpA; uniform vec3 uUpO; uniform vec3 uUpS; uniform vec2 uUpP; uniform vec4 uTurn; uniform vec4 uRing;
  /** where in the second box this is, and whether it's on the part that turns */
  bool upstairs(vec3 p, out vec3 q, out float on) { on = 0.0; if (uUpS.x <= 0.0 || p.y < uUpO.y) return false; vec2 d = p.xz - uTurn.xy; float r = length(d); if (r > uRing.x && r < uRing.y && p.y > uRing.z && p.y < uRing.w) { on = 1.0; p.xz = uTurn.xy + vec2(d.x * uTurn.z - d.y * uTurn.w, d.x * uTurn.w + d.y * uTurn.z); } q = ((p - uUpO) * uUpS).zyx; vec3 e = abs(q - 0.5); return max(e.x, max(e.y, e.z)) < 0.5; }
  /** how much there is to see by, when the lamps are off */ float night(vec3 p) { vec3 q; float on; return upstairs(p, q, on) ? uUpP.y : 1.0; }
`
export const LINE_V = /* glsl */`${UP}uniform highp sampler3D uAirA; uniform vec3 uAirO; uniform vec3 uAirS; uniform vec2 uAirG; uniform float uInkLit; uniform float uPower; uniform vec3 uAmb; uniform vec3 uDim; uniform vec3 uKeyC; uniform vec4 uFar;
  /** a painter's line isn't black: it's a dark version of whatever it goes round, in the light it sits in */
  vec3 lineIn(vec3 w, vec3 of, float d) {
    vec3 ink = vec3(0.050, 0.040, 0.070); if (uStyle > 1.5) return mix(inked(uPenW, of), uFar.rgb, uFar.a * smoothstep(14.0, 80.0, d)); if (uInkLit < 0.01) return ink; vec4 a; float sky, on, pw = uPower, k = 1.0; vec3 q; if (upstairs(w, q, on)) { a = textureLod(uUpA, q, 0.0); sky = a.a; pw = uUpP.x; k = uUpP.y; } else { float hi = step(uAirG.y, w.y), no = step(uAirG.x, w.y) * (1.0 - hi); w.y -= hi * (uAirG.y - uAirG.x); q = ((w - uAirO) * uAirS).zyx; vec3 e = abs(q - 0.5); float i = step(max(e.x, max(e.y, e.z)), 0.5) * (1.0 - no); a = textureLod(uAirA, q, 0.0) * i; sky = mix(1.0, a.a, i); }
    vec3 s = (mix(uDim, uAmb, sky) + uKeyC * sky * 0.5) * k + a.rgb * a.rgb * 4.0 * pw * 0.6; vec3 c = min(pow(pow(of, vec3(2.0)) * s, vec3(0.4545)) * 0.50, vec3(0.42)); c = mix(c, uFar.rgb, uFar.a * smoothstep(14.0, 80.0, d)); return mix(ink, c, uInkLit);
  }
`

export const LIGHT_F = /* glsl */`
  uniform vec3 uKey; uniform sampler2D uShadow; uniform mat4 uShadowM; uniform float uShadowOn; uniform float uPower; uniform float uSoft; uniform float uBlur;
  uniform sampler2D uGround; uniform vec4 uGroundRect; uniform sampler2D uPaint;
  float castShadow(vec3 w, float nl) {
    if (uShadowOn < 0.5) return 1.0;
    vec3 s = (uShadowM * vec4(w, 1.0)).xyz * 0.5 + 0.5;
    if (s.x < 0.01 || s.y < 0.01 || s.x > 0.99 || s.y > 0.99 || s.z > 1.0) return 1.0;
    float b = 0.0012 + 0.003 * (1.0 - clamp(nl, 0.0, 1.0)), a = 0.0; vec2 px = 1.0 / vec2(textureSize(uShadow, 0));
    for (int i = 0; i < 4; i++) { vec2 o = vec2(float(i & 1) - 0.5, float(i >> 1) - 0.5) * 1.3; vec2 uv = s.xy + o * px; vec2 f = fract(uv / px - 0.5); vec2 q = (floor(uv / px - 0.5) + 0.5) * px;
      float c0 = step(s.z - b, texture(uShadow, q).r), c1 = step(s.z - b, texture(uShadow, q + vec2(px.x, 0.0)).r), c2 = step(s.z - b, texture(uShadow, q + vec2(0.0, px.y)).r), c3 = step(s.z - b, texture(uShadow, q + px).r);
      a += mix(mix(c0, c1, f.x), mix(c2, c3, f.x), f.y); }
    return smoothstep(0.35 * (1.0 - uBlur), 1.0 - 0.35 * (1.0 - uBlur), a * 0.25);
  }
  vec4 groundTex(vec3 w) { return texture(uGround, (w.xz - uGroundRect.xy) / uGroundRect.zw); }
  uniform highp sampler3D uAirA; uniform highp sampler3D uAirB; uniform vec3 uAirO; uniform vec3 uAirS; uniform vec2 uAirG; uniform float uStyle; uniform vec3 uAmb; uniform vec3 uDim; uniform vec3 uKeyC; uniform vec3 uShade; uniform vec4 uTones; uniform vec4 uMood; uniform vec2 uWash; uniform vec4 uFace; uniform vec4 uFar; uniform vec4 uSpark[4]; uniform vec3 uSparkC[4];
  ${UP}uniform highp sampler3D uUpB;
  struct Air { vec3 l; vec3 d; float sky; float k; };
  Air air(vec3 p) { Air r; vec3 u; float on; if (upstairs(p, u, on)) { vec4 a = textureLod(uUpA, u, 0.0), b = textureLod(uUpB, u, 0.0); r.l = a.rgb * a.rgb * 4.0 * uUpP.x; r.k = uUpP.y; r.sky = a.a; r.d = b.xyz * 2.0 - 1.0; if (on > 0.5) r.d.xz = vec2(r.d.x * uTurn.z + r.d.z * uTurn.w, r.d.z * uTurn.z - r.d.x * uTurn.w); } else { float hi = step(uAirG.y, p.y), no = step(uAirG.x, p.y) * (1.0 - hi); vec3 q = ((p - vec3(0.0, hi * (uAirG.y - uAirG.x), 0.0) - uAirO) * uAirS).zyx, e = abs(q - 0.5); float i = (1.0 - smoothstep(0.47, 0.5, max(e.x, max(e.y, e.z)))) * (1.0 - no); vec4 a = textureLod(uAirA, q, 0.0), b = textureLod(uAirB, q, 0.0); r.k = 1.0; r.l = a.rgb * a.rgb * 4.0 * i * uPower; r.sky = mix(1.0, a.a, i); r.d = (b.xyz * 2.0 - 1.0) * i; }
    for (int k = 0; k < 4; k++) { vec3 e_ = uSpark[k].xyz - p; float s = dot(e_, e_) / (uSpark[k].w * uSpark[k].w); if (s < 1.0) { vec3 c = uSparkC[k] * (1.0 - s) * (1.0 - s) / (1.0 + s * 9.0); float a1 = dot(r.l, vec3(0.3, 0.59, 0.11)), a2 = dot(c, vec3(0.3, 0.59, 0.11)); r.d = (r.d * a1 + normalize(e_) * a2) / max(a1 + a2, 1e-4); r.l += c; } } return r; }
  /** the same again, but only how bright and what colour (and how much sky): enough to see it reflected */
  vec4 airA(vec3 p) { vec3 u; float on; if (upstairs(p, u, on)) { vec4 a = textureLod(uUpA, u, 0.0); return vec4(a.rgb * a.rgb * 4.0 * uUpP.x, a.a); } float hi = step(uAirG.y, p.y), no = step(uAirG.x, p.y) * (1.0 - hi); vec3 q = ((p - vec3(0.0, hi * (uAirG.y - uAirG.x), 0.0) - uAirO) * uAirS).zyx, e = abs(q - 0.5); float i = (1.0 - smoothstep(0.47, 0.5, max(e.x, max(e.y, e.z)))) * (1.0 - no); vec4 a = textureLod(uAirA, q, 0.0); return vec4(a.rgb * a.rgb * 4.0 * i * uPower, mix(1.0, a.a, i)); }
  float lum(vec3 c) { return dot(c, vec3(0.30, 0.59, 0.11)); }
  /** light adds up the way light does; this puts it on a screen. Bright things keep their colour instead of going white */
  float band(float a, float v, float w); 
  ${WAYS_F}
  vec3 show(vec3 c) { float m = max(c.r, max(c.g, c.b)); if (m > 0.55) c *= (0.55 + 0.45 * (1.0 - exp((0.55 - m) / 0.45))) / m; return pow(max(c, vec3(0.0)), vec3(0.4545)); }
  /** scenery: light laid on in a few flat tones, the way a background painter does it. key: is the big lamp on it, cast: is somebody in the way, brush: -1..1 */
  vec3 placeLit(vec3 base, vec3 N, vec3 W, float ao, float key, float shut, float brush) {
    Air a = air(W + N * 0.34); float L0 = lum(a.l); a.l = max(mix(vec3(L0), a.l, uMood.y * mix(uWash.x > 0.0 ? 0.55 : 1.0, 1.0, smoothstep(0.03, 0.4, a.sky))), vec3(0.0)) * pow(clamp(L0 / uMood.z, 0.004, 1.0), uMood.x) * mix(1.0 - uMood.w, 1.0, shut); vec3 s = (mix(uDim, uAmb, a.sky) * (0.84 + 0.16 * N.y) * mix(0.40, 1.0, ao) + uKeyC * key * smoothstep(0.03, 0.45, a.sky)) * a.k, l = a.l * max(0.10, 0.66 + 0.80 * dot(N, a.d)) * mix(0.55, 1.0, ao);
    if (uWash.x > 0.0) { float e = lum(l); if (e > 0.36) l *= (0.36 + 0.42 * (1.0 - exp((0.36 - e) / 0.42))) / e; } s *= 1.0 - uWash.y * smoothstep(0.10, 0.90, lum(l)) * mix(0.5, 1.0, a.sky); float v = log2(lum(s + l) + 0.004) * uTones.x, z = v + brush * uTones.z, i = floor(z), q = i + smoothstep(0.5 - uTones.y, 0.5 + uTones.y, z - i), f = exp2((q - v) / uTones.x * uTones.w); vec3 p = pow(base, vec3(2.2)); return show((p * s + mix(p, vec3(lum(p) * 1.15), uWash.x * smoothstep(0.05, 0.45, a.sky) * smoothstep(0.0, 0.10, p.b - max(p.r, p.g))) * l) * f);
  }
  float band(float a, float v, float w);
  /** people: two flat tones, the light side facing whatever lamp they are actually standing near */
  vec3 bodyLit(vec3 base, vec3 N, vec3 W, float ao) {
    if (uStyle > 1.5) return bodyWay(base, N, W, ao);
    Air a = air(W + N * 0.22); float o = smoothstep(0.03, 0.45, a.sky), ll = lum(a.l); vec3 V = normalize(cameraPosition - W), d = normalize(a.d * ll * 1.5 + uKey * (lum(uKeyC) * o + 0.05) + vec3(0.0, 0.04, 0.0)); vec3 f = (mix(uDim, uAmb, a.sky) + uKeyC * o) * a.k + a.l * 1.05; float e = lum(f); f = mix(vec3(e), f, uFace.z) * (clamp(e, uFace.x * mix(0.22, 1.0, a.k), uFace.y) / max(e, 0.001));
    float n = (dot(N, d) * 0.5 + 0.5) * mix(0.62, 1.0, ao); vec3 c = pow(base, vec3(2.2)) * f * mix(uShade, vec3(1.0), band(0.43, n, 0.025)); float r = 1.0 - max(dot(N, V), 0.0); c += pow(base, vec3(1.6)) * f * uFace.w * band(0.70, r, 0.03) * smoothstep(0.45, 0.62, n); return show(c * mix(0.75, 1.0, uPower));
  }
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

export function strokeTexture(): THREE.Texture {
  const n = 512, c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d')!; let s = 11; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647)
  g.fillStyle = 'rgb(128,128,128)'; g.fillRect(0, 0, n, n); g.lineCap = 'round'
  const dab = (x: number, y: number, l: number, w: number, a: number, col: (k: number) => string) => { const m = Math.max(3, Math.round(w / 3)); for (const ox of x < l ? [0, n] : x > n - l ? [0, -n] : [0]) for (const oy of y < l ? [0, n] : y > n - l ? [0, -n] : [0]) { g.save(); g.translate(x + ox, y + oy); g.rotate(a); for (let i = 0; i < m; i++) { const k = (i + 0.5) / m, q = ((i * 7919 + Math.floor(x)) % 17) / 17, h = l * (0.72 + 0.28 * q) * Math.sqrt(1 - (k * 2 - 1) ** 2 * 0.7); g.strokeStyle = col(q); g.lineWidth = (w / m) * 1.7; g.beginPath(); g.moveTo(-h, (k - 0.5) * w); g.quadraticCurveTo(0, (k - 0.5) * w + w * 0.12, h * (0.86 + 0.14 * q), (k - 0.5) * w); g.stroke() } g.restore() } }
  for (let i = 0; i < 90; i++) { const v = r() > 0.5 ? 190 : 66; dab(r() * n, r() * n, 90 + r() * 120, 34 + r() * 44, (r() - 0.5) * 0.5, q => `rgba(128,${v},128,${0.05 + 0.05 * q})`) }
  for (let i = 0; i < 300; i++) { const v = r() > 0.5 ? 214 : 42; dab(r() * n, r() * n, 36 + r() * 86, 12 + r() * 26, (r() - 0.5) * 0.55 + (r() < 0.16 ? 1.2 : 0), q => `rgba(${v},128,${q > 0.5 ? 200 : 56},${0.05 + 0.09 * q})`) }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.NoColorSpace; t.anisotropy = 4; return t
}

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
