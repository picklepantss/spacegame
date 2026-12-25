/**
 * Rooms with a back to them.
 * A window that's too far off to see into properly, or too small to have had anything built behind it, still ought to be somebody's kitchen. So this works
 * out where your line of sight would have landed: on the back wall, the ceiling, the floor. The far side of the room slides past as you walk by, somebody's
 * half way in, and there's a lamp on. Every house has its own colour of wall, some people have drawn the curtains, and some have only left the telly going.
 */
import * as THREE from 'three'
import PAL from '../render/palette.json'

/** what the walls are done in. The first is for a window nobody's thought about */
const HUES = ['grey', 'cream', 'mint', 'blue', 'lilac', 'rose', 'sage', 'teal', 'grey', 'ochre']
export const uRoom = { value: HUES.map(h => { const c = parseInt((PAL as Record<string, string>)['rm' + h].slice(1), 16); return new THREE.Vector3((c >> 16) / 255, ((c >> 8) & 255) / 255, (c & 255) / 255) }) }

export const ROOMS = /* glsl */ `
  uniform vec3 uRoom[10];
  /** things people only do when they think it's just a window. what: which of them. spark: how brightly something's gone wrong */
  float pastime(vec2 u, vec2 h, float what, float id, float time, out float spark) {
    float k = max(h.y, 0.42), A = h.x / k, r = hash1(id + 1.3), t = twos(time + r * 40.0), d = 9.0, wa = floor(hash1(id + 7.7) * 7.0), wb = floor(hash1(id + 3.1) * 7.0), f = hash1(id + 4.4) > 0.5 ? 1.0 : -1.0; vec2 p = u / k; spark = 0.0;
    if (what < 1.0) { // star jumps, and then a bit of a rest
      float puff = smoothstep(0.35, 0.55, sin(t * 0.42)), b = abs(sin(t * 3.3)) * (1.0 - puff), up = smoothstep(0.1, 0.9, b); vec2 at = vec2(0.0, -0.18 + 0.26 * b - 0.10 * puff + 0.03 * puff * sin(t * 5.0)); d = bust(p, at, 0.84, wa, 0.16 * puff);
      for (int i = 0; i < 2; i++) { float s = i == 0 ? 1.0 : -1.0; d = min(d, arm(p, at, 0.84, vec2(0.26 * s, -0.76), mix(vec2(0.50 * s, -1.02), vec2(0.62 * s, -0.46), up), mix(vec2(0.40 * s, -1.34 + 0.2 * puff), vec2(0.40 * s, 0.10), up))); }
    } else if (what < 2.0) { // it's nearly the end. It's been nearly the end for an hour
      float x = f * min(A * 0.52, 0.75), nod = 0.04 * sin(t * 0.9), o = step(0.8, sin(t * 0.7)) * 0.05; vec2 at = vec2(-x * 0.55, -0.50 + o + nod * 0.3); d = bust(p, at, 0.66, wa, 0.10 * f); vec2 q = p - vec2(x, -0.62); d = min(d, slab(q, vec2(0.13, 0.24), 0.07)); d = min(d, min(seg(q, vec2(0.0, 0.22), vec2(-0.13, 0.48), 0.014), seg(q, vec2(0.0, 0.22), vec2(0.15, 0.44), 0.014)));
      if (A > 1.2) { vec2 a2 = vec2(-x * 1.35, -0.24 - 0.05 * smoothstep(0.5, 1.0, sin(t * 0.31))); d = min(d, min(bust(p, a2, 0.80, wb, -0.08 * f), slab(p - a2 - vec2(-f * 0.26, -0.40), vec2(0.18, 0.62), 0.14))); }
    } else if (what < 3.0) { // it's had enough, but it's nice to be asked
      float x = f * 0.52, w = 0.5 + 0.5 * sin(t * 0.8), pour = smoothstep(0.35, 0.7, w); vec2 at = vec2(-f * 0.42, 0.02 + 0.02 * w); d = bust(p, at, 0.88, wa, 0.10 * f); vec2 hnd = at + 0.88 * vec2(f * 0.60, -0.62 + 0.20 * pour); d = min(d, arm(p, at, 0.88, vec2(0.26 * f, -0.76), vec2(0.42 * f, -0.98), vec2(0.60 * f, -0.62 + 0.20 * pour))); vec2 c = p - hnd - vec2(f * 0.10, 0.02); float a = -f * 0.55 * pour; c = vec2(c.x * cos(a) + c.y * sin(a), -c.x * sin(a) + c.y * cos(a)); d = min(d, min(slab(c, vec2(0.13, 0.10), 0.03), seg(c, vec2(f * 0.10, -0.04), vec2(f * 0.32, 0.12), 0.022)));
      vec2 q = p - vec2(x, -0.84); d = min(d, slab(q, vec2(0.15, 0.14), 0.03)); for (int i = 0; i < 5; i++) { float g = -0.9 + 0.45 * float(i) + 0.03 * sin(t + float(i)); d = min(d, seg(q, vec2(0.0, 0.1), vec2(sin(g) * 0.36, 0.14 + cos(g) * 0.40), 0.038 - 0.004 * float(i))); }
      if (pour > 0.6) { float y = fract(time * 1.7); d = min(d, length(p - vec2(x - f * 0.02, mix(-0.20, -0.50, y))) - 0.022); d = min(d, length(p - vec2(x + f * 0.05, mix(-0.20, -0.50, fract(y + 0.5)))) - 0.018); }
    } else if (what < 4.0) { // it'll go back together. There'll be one bit left over
      vec2 q = p - vec2(f * 0.42, -0.66); d = max(slab(q, vec2(0.34, 0.34), 0.06), -(length(q - vec2(0.0, 0.02)) - 0.19)); d = min(d, length(q - vec2(0.05, -0.02)) - 0.07); float g = step(0.72, sin(t * 0.63)), s = sin(t * 6.0) * (1.0 - g); vec2 at = vec2(-f * 0.34, -0.28 + 0.06 * g); d = min(d, bust(p, at, 0.80, wa, f * (0.16 - 0.26 * g))); d = min(d, arm(p, at, 0.80, vec2(0.26 * f, -0.76), vec2(0.40 * f, -0.90 + 0.05 * s), vec2(0.66 * f, -0.56 + 0.07 * s))); spark = g * step(0.4, hash1(floor(time * 14.0)));
      d = min(d, min(length(p - vec2(-f * 0.62, -0.98)) - 0.045, slab(p - vec2(-f * 0.80, -0.99), vec2(0.07, 0.03), 0.01)));
    } else if (what < 5.0) { // MINE. No, MINE
      float s = sin(t * 2.1) * 0.10 + sin(t * 5.3) * 0.03, x = min(A * 0.55, 0.62); vec2 a1 = vec2(-x + s, -0.34 + 0.05 * abs(sin(t * 4.0))), a2 = vec2(x + s, -0.38 + 0.05 * abs(cos(t * 4.4))), m = vec2(s * 1.4, -0.72); d = min(bust(p, a1, 0.66, wa, -0.16), bust(p, a2, 0.62, mod(wa + 3.0, 7.0), 0.18)); d = min(d, min(seg(p, a1 + vec2(0.14, -0.48), m - vec2(0.13, 0.0), 0.05), seg(p, a2 + vec2(-0.14, -0.46), m + vec2(0.13, 0.0), 0.05))); d = min(d, min(egg(p - m, vec2(0.15, 0.13)), min(length(p - m - vec2(-0.08, 0.14)) - 0.05, length(p - m - vec2(0.08, 0.14)) - 0.05)));
    } else { // sweeping one bit of the floor very thoroughly
      float x = sin(t * 0.23) * (A - 0.5) * 0.7, s = sin(t * 2.6); vec2 at = vec2(x, -0.04 + 0.015 * s); d = bust(p, at, 0.88, wa, 0.07 * f); vec2 a = at + vec2(f * (0.30 + 0.10 * s), -0.44), b = at + vec2(f * (0.56 + 0.26 * s), -1.30); d = min(d, seg(p, a + (a - b) * 0.45, b, 0.02)); d = min(d, arm(p, at, 0.88, vec2(0.26 * f, -0.76), vec2(0.40 * f, -0.80), (a - at) / 0.88)); d = min(d, arm(p, at, 0.88, vec2(-0.22 * f, -0.76), vec2(0.06 * f, -0.96), (mix(a, b, 0.32) - at) / 0.88));
    }
    return d * k;
  }
  /** nose on the glass. It's been there since they went out */
  float pet(vec2 p, float id, float time, out float eyes) {
    float t = twos(time + id * 3.0), b = 0.012 * sin(t * 2.0), hop = 0.10 * abs(sin(t * 7.0)) * step(0.93, sin(t * 0.37)), w = sin(t * 9.0) * step(0.2, sin(t * 0.61)); p.y -= hop; vec2 q = p - vec2(0.0, -0.02 + b); float d = egg(p - vec2(0.0, -0.34), vec2(0.24, 0.30)); d = min(d, egg(q, vec2(0.215, 0.18))); float tw = 0.05 * step(0.96, sin(t * 1.3));
    d = min(d, min(seg(q, vec2(-0.13, 0.12), vec2(-0.24, 0.30 + tw), 0.055), seg(q, vec2(0.13, 0.12), vec2(0.23, 0.31), 0.055))); d = min(d, min(length(p - vec2(-0.15, -0.30)) - 0.065, length(p - vec2(0.15, -0.30)) - 0.065)); d = min(d, seg(p, vec2(0.20, -0.44), vec2(0.40, -0.16 + 0.10 * w), 0.04)); float blink = step(0.97, sin(t * 0.9)); eyes = min(length((q - vec2(-0.08, 0.03)) * vec2(1.0, 1.0 + 5.0 * blink)), length((q - vec2(0.08, 0.03)) * vec2(1.0, 1.0 + 5.0 * blink))) - 0.036; return d;
  }
  float fold(float x) { return 0.5 + 0.5 * cos(x * 30.0 + 1.3 * sin(x * 9.0)); }
  /** u: where on the glass, h: half the window, v: the way you're looking (along, up, in), tone: whose house, home: how many are in, on: is anything switched on */
  vec3 cabin(vec2 u, vec2 h, vec3 v, float id, float tone, float home, float on, float time) {
    float pane = floor(id), a = hash1(pane + 11.7), b = hash1(pane + 5.9), c0 = hash1(pane + 2.6), r2 = hash1(id + 7.7), k = max(h.y, 0.42); int w = tone > 0.5 ? int(tone + 0.5) : 1 + int(floor(a * 8.99));
    vec3 wall = uRoom[w]; float W = max(h.x * 1.12, 0.8), top = h.y + 0.28, bot = -h.y - 0.55, D = 1.7 + 1.1 * b; v.z = max(v.z, 0.16);
    // where you'd have ended up looking
    float tz = D / v.z, tx = ((v.x > 0.0 ? W : -W) - u.x) / (abs(v.x) < 1e-3 ? (v.x < 0.0 ? -1e-3 : 1e-3) : v.x), ty = ((v.y > 0.0 ? top : bot) - u.y) / (abs(v.y) < 1e-3 ? (v.y < 0.0 ? -1e-3 : 1e-3) : v.y), T = min(tz, min(tx, ty)); vec3 p = vec3(u, 0.0) + v * T;
    vec3 c = T == ty ? (v.y > 0.0 ? mix(wall, vec3(0.80, 0.80, 0.78), 0.45) : mix(wall, vec3(0.30, 0.34, 0.44), 0.62) * 0.8) : T == tx ? wall * 0.80 : wall;
    if (T == tz) { c *= mix(0.72, 1.0, smoothstep(-0.02, 0.02, p.y - bot - 0.95)); float e = decor(p.xy, h * 1.05, id), fe = fwidth(e); c = mix(c, c * vec3(0.62, 0.66, 0.74), 1.0 - smoothstep(-fe, fe, e)); } else if (T == tx) c *= mix(0.74, 1.0, step(bot + 0.95, p.y));
    // what's lit, and with what: one lamp each, unless it's just the telly
    float what = floor(hash1(id + 9.1) * 6.0), usual = step(0.52, hash1(id + 0.7)), tv = (1.0 - usual) * step(0.5, home) * (1.0 - step(0.5, abs(what - 1.0))), dimmed = max(tv, step(0.86, c0)), lev = mix(0.72, 1.12, b), fl = 0.70 + 0.30 * hash1(floor(time * 6.0) + pane) * hash1(floor(time * 2.3) + pane * 3.0);
    vec3 L = vec3((r2 - 0.5) * W * 0.9, h.y * 0.46, D * 0.46); vec3 q = p - L; float li = 1.0 / (1.0 + 0.85 * dot(q, q)); vec3 light = vec3(0.21, 0.25, 0.34) * lev + vec3(1.22, 1.08, 0.86) * li * lev * (1.0 - dimmed);
    float fx = hash1(id + 4.4) > 0.5 ? 1.0 : -1.0; vec3 S = vec3(fx * min(h.x * 0.45, 0.62 * k), -0.5 * k, D * 0.42 - 0.3); q = p - S; light += dimmed * mix(vec3(0.95, 0.70, 0.45) * 0.55, vec3(0.42, 0.72, 0.95) * 0.95 * fl, tv) / (1.0 + 1.5 * dot(q, q)); float spark = 0.0;
    c *= light;
    // the lamp
    if (dimmed < 0.5 && h.y > 0.5 && h.x > 0.6) { vec2 l = u + v.xy * (L.z / v.z) - L.xy; float s = max(egg(l, vec2(0.27, 0.16) * k), -l.y - 0.02 * k), fs = fwidth(s); vec3 shade = uRoom[1 + int(mod(float(w) + 3.0 + floor(a * 4.0), 9.0))]; c = mix(c, shade * mix(0.75, 1.15, smoothstep(0.16 * k, -0.02, l.y)), 1.0 - smoothstep(-fs, fs, s)); s = min(seg(l, vec2(0.0, 0.14 * k), vec2(0.0, 2.0), 0.012), 9.0); fs = fwidth(s); c = mix(c, vec3(0.16, 0.18, 0.24), 1.0 - smoothstep(-fs, fs, s)); s = egg(l - vec2(0.0, -0.03 * k), vec2(0.19, 0.045) * k); fs = fwidth(s); c = mix(c, vec3(1.0, 0.94, 0.76), 1.0 - smoothstep(-fs, fs, s)); c += vec3(0.30, 0.25, 0.15) * exp(-dot(l, l) * 5.0 / (k * k)) * lev; }
    // whoever's in. They're a good way back, so they move against the wall when you do
    if (home > 0.5) { vec2 m = u + v.xy * (D * 0.40 / v.z); float e = usual > 0.5 ? people(m, h, id, home, time) : pastime(m, h, what, id, time, spark), fe = fwidth(e) + 1e-4, in_ = 1.0 - smoothstep(-fe, fe, e); vec3 dark = wall * vec3(0.20, 0.215, 0.29) + 0.012, lit = tv > 0.5 ? vec3(0.30, 0.52, 0.66) * fl : vec3(0.62, 0.50, 0.36); c = mix(c, dark + lit * wall * smoothstep(-0.075 * k, -0.008, e) * smoothstep(-0.5 * k, 0.7 * k, m.y - L.y + 0.7 * k) * 0.55, in_); if (tv > 0.5) { vec2 z = m - vec2(S.x, -0.61 * k); float g = slab(z, vec2(0.095, 0.125) * k, 0.04 * k), fg = fwidth(g); c = mix(c, vec3(0.62, 0.88, 1.0) * fl, 1.0 - smoothstep(-fg, fg, g)); }
      if (spark > 0.5) { vec2 z = m - vec2(fx * 0.42, -0.62) * k; float g = length(z), an = atan(z.y, z.x) * 5.0 + floor(time * 14.0) * 2.0; c += vec3(1.0, 0.86, 0.5) * smoothstep(0.30 * k, 0.0, g * (1.4 - 0.7 * cos(an))); } }
    // somebody left at home
    if (home < 0.5 && c0 < 0.30 && h.x > 0.42 && h.y > 0.40) { float ey, s = min(k, 0.80), g = pet((u - vec2((a - 0.5) * h.x * 0.9, -h.y + 0.38 * s)) / s, pane, time, ey) * s, fg = fwidth(g); vec3 fur = uRoom[1 + int(mod(pane, 9.0))] * vec3(0.34, 0.36, 0.44); c = mix(c, fur + light * 0.10, 1.0 - smoothstep(-fg, fg, g)); ey *= s; fg = fwidth(ey); c = mix(c, vec3(0.98, 0.93, 0.74), 1.0 - smoothstep(-fg, fg, ey)); }
    // curtains, or a blind they never quite finished with
    float hang = hash1(pane + 21.3); if (hang < 0.42) { float o = h.x * (hang < 0.10 ? 0.22 : 0.42 + 0.4 * b), x = abs(u.x) - o - 0.05 * sin(u.y * 2.2 + pane), fg = fwidth(x), n = fold(u.x); vec3 cl = uRoom[1 + int(mod(pane * 3.0 + 2.0, 9.0))] * vec3(0.95, 0.80, 0.80); c = mix(c, cl * (0.34 + 0.34 * n) * mix(vec3(0.62, 0.70, 0.86), vec3(1.25, 1.12, 0.92), smoothstep(-h.y, h.y * 0.9, u.y) * (1.0 - 0.7 * dimmed)), smoothstep(-fg, fg, x)); }
    else if (hang < 0.62) { float y = h.y * (1.0 - 2.0 * (0.16 + 0.42 * b)), e = u.y - y, fg = fwidth(e); vec3 cl = mix(wall, vec3(0.92, 0.90, 0.84), 0.6); c = mix(c, cl * mix(vec3(0.44, 0.48, 0.56), vec3(0.98, 0.88, 0.70), 1.0 - 0.8 * dimmed) * (0.78 + 0.22 * smoothstep(h.y, y, u.y)), smoothstep(-fg, fg, e)); e = abs(e) - 0.028; fg = fwidth(e); c = mix(c, vec3(0.42, 0.46, 0.55), 1.0 - smoothstep(-fg, fg, e)); e = length(u - vec2(0.0, y - 0.11)) - 0.035; fg = fwidth(e); c = mix(c, vec3(0.85, 0.84, 0.80), 1.0 - smoothstep(-fg, fg, abs(e) - 0.010)); }
    // out like a light
    vec3 off = mix(vec3(0.045, 0.060, 0.095), vec3(0.075, 0.098, 0.145), smoothstep(-h.y, h.y, u.y)); return mix(off, c, on);
  }
`
