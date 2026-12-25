/** Ways of drawing. Three complete ways to put a surface on the screen, next to the two the game already had ('as it was', and lamplight in flat tones).
 *
 *  2 film   no edges to anything. Soft light, soft shade, a little shine. Form is made of light, the way a computer-animated film does it
 *  3 cel    paint out of a pot. A shape is one colour in the light and one in the shade, and lamplight is a shape too
 *  4 gouache the picture is painted on black paper. Where no light falls nobody has painted anything, and space is simply where the paper shows
 *
 * All three are given the same facts about the same surface: its colour, which way it faces, what the lamps nearby are doing, how tucked in it is. */

export const WAYS_F = /* glsl */`
  uniform vec3 uDome, uFloor, uHollow; uniform vec4 uForm, uFormW, uFilm, uCoat, uPenP;
  /** what a drawn edge is drawn in: ink, or (where nothing's outlined) just more of the same colour */
  vec3 edgeOf(vec3 c) { return uPenP.x < 0.01 ? c * vec3(0.66, 0.54, 0.62) : mix(vec3(0.043, 0.035, 0.063), pow(c, vec3(1.7)) * 0.42, uPenP.z); }
  /** light to picture: a soft shoulder so nothing burns out, colours kept, then a little of the contrast a print has */
  vec3 film(vec3 c) {
    c *= uFilm.x; float m = max(c.r, max(c.g, c.b)), k = m > 0.60 ? (0.60 + 0.40 * (1.0 - exp((0.60 - m) / 0.40))) / m : 1.0; vec3 o = c * k; o = mix(o, vec3(min(m, 1.0)), uFilm.w * smoothstep(0.9, 3.2, m));
    o = pow(max(o, vec3(0.0)), vec3(0.4545)); o = mix(vec3(lum(o)), o, uFilm.z); return clamp(mix(o, o * o * (3.0 - 2.0 * o), uFilm.y), 0.0, 1.0);
  }
  /** all the light arriving here. l: from lamps, falling away the way the look likes it. s: from the sky and the floor. k: from the big lamp in the ribs */
  struct Lit { vec3 l; vec3 s; vec3 k; vec3 d; float open; float dl; float night; };
  Lit arriving(vec3 N, vec3 W, float off, float ao, float occ, float shut, vec4 form) {
    shut = mix(1.0, shut, smoothstep(-0.40, 0.10, N.y)); /* nobody's shadow falls upwards */ Air a = air(W + N * off); Lit r; float L0 = lum(a.l); r.dl = min(length(a.d), 1.0); r.d = a.d / max(r.dl, 1e-3); r.open = smoothstep(0.03, 0.45, a.sky); r.night = a.k;
    vec3 l = mix(vec3(L0), a.l, uMood.y) * pow(clamp(L0 / uMood.z, 0.004, 1.0), uMood.x) * mix(1.0 - uMood.w, 1.0, shut);
    r.l = l * mix(0.74, 1.30 * max(0.04, (dot(N, r.d) + form.y) / (1.0 + form.y)), r.dl) * mix(0.42, 1.0, ao);
    r.s = mix(uDim, uAmb, a.sky) * mix(uFloor, uDome, N.y * 0.5 + 0.5) * mix(uHollow, vec3(1.0), ao);
    float nk = dot(N, uKey); r.k = uKeyC * r.open * occ * smoothstep(-form.x, 1.0, nk) * step(-form.x, nk); return r;
  }
  /** ---- 2: a film */
  vec3 filmPlace(vec3 base, vec3 N, vec3 W, float ao, float occ, float shut, float brush) {
    Lit t = arriving(N, W, 0.34, ao, occ, shut, uFormW); vec3 p = pow(base, vec3(2.2)), V = normalize(cameraPosition - W);
    vec3 c = p * (t.s + t.k + t.l); float nv = max(dot(N, V), 0.0);
    float s1 = pow(max(dot(N, normalize(V + uKey)), 0.0), 26.0), s2 = pow(max(dot(N, normalize(V + t.d)), 0.0), 22.0) * t.dl;
    c += (t.k * s1 + t.l * s2) * uFormW.z * mix(vec3(1.0), p * 3.0, 0.4); c += (t.s + t.l * 0.35) * pow(1.0 - nv, 4.0) * uFormW.w * ao;
    return film(c * t.night);
  }
  /** what a polished surface has in front of it. Indoors: the floor, the walls, the ceiling, and whichever lamp it's facing. Outdoors: a line of light all round, where everybody lives, and over that nothing at all */
  uniform float uMatter;
  vec3 seenIn(vec3 W, vec3 N, vec3 R, float reach, float blurred) {
    vec4 a = airA(W + N * 0.25 + R * reach); vec3 e = mix(uDim, uAmb, a.a); float up = R.y, w = mix(0.13, 0.42, blurred), band = exp(-(up - 0.05) * (up - 0.05) / (w * w));
    vec3 room = e * mix(uFloor * 0.8, uDome * 1.2, smoothstep(-0.7, 0.8, up)), space = e * (vec3(0.26, 0.28, 0.34) + vec3(1.75, 1.68, 1.55) * band + uFloor * 0.9 * smoothstep(0.1, -0.6, up));
    return mix(room, space, smoothstep(0.30, 0.85, a.a)) + mix(vec3(lum(a.rgb)), a.rgb, 0.75) * mix(0.75, 0.55, blurred); }
  float dab(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); vec4 h = fract(sin(vec4(dot(i, vec2(127.1, 311.7)), dot(i + vec2(1.0, 0.0), vec2(127.1, 311.7)), dot(i + vec2(0.0, 1.0), vec2(127.1, 311.7)), dot(i + 1.0, vec2(127.1, 311.7)))) * 43758.5453); return mix(mix(h.x, h.y, f.x), mix(h.z, h.w, f.x), f.y); }
  /** a lawn. Some of it's greener than the rest, and somebody's been up and down it on a Sunday. Next door go up and down the other way */
  vec3 lawn(vec3 base, vec3 W) {
    vec2 q = W.xz, e = q - (q.x < -28.5 ? vec2(-51.6, -6.0) : vec2(5.5, -12.0)); float se = floor(atan(e.y, e.x) * 1.2732 + 0.35), an = (se + 0.15) / 1.2732, s = dot(q, vec2(-sin(an), cos(an))) / 1.25, fw = min(fwidth(s), 0.8), st = smoothstep(0.40 - fw, 0.60 + fw, abs(fract(s) - 0.5) * 2.0), big = dab(q * 0.19) * 0.62 + dab(q * 0.47 + 9.0) * 0.38;
    base *= 1.0 + (st - 0.5) * 0.085 * (1.0 - smoothstep(0.35, 0.8, fw)); return base * mix(vec3(0.88, 0.935, 0.98), vec3(1.11, 1.055, 0.93), smoothstep(0.24, 0.76, big));
  }
  /** the same surface, once it's known what it's made of. m: 0 plaster 1 hull 2 enamel 3 rubber 4 cloth 5 floor 6 leaf 7 bright metal 8 wood 9 glazed */
  vec3 stuffPlace(vec3 base, vec3 N, vec3 W, float ao, float occ, float shut, float m) {
    bool cloth = m > 3.5 && m < 4.5, leaf = m > 5.5 && m < 6.5; vec4 form = uFormW; if (cloth) form.y += 0.35; if (leaf) { form.y += 0.55; if (N.y > 0.72 && W.y < 1.3) base = lawn(base, W); }
    Lit t = arriving(N, W, 0.34, ao, occ, shut, form); vec3 p = pow(base, vec3(2.2)), V = normalize(cameraPosition - W), c = p * (t.s + t.k + t.l), li = t.l * t.dl;
    float nv = max(dot(N, V), 0.0), f = 1.0 - nv, h1 = max(dot(N, normalize(V + uKey)), 0.0), h2 = max(dot(N, normalize(V + t.d)), 0.0);
    if (m < 0.5) c += (t.k * pow(h1, 14.0) + li * pow(h2, 12.0)) * 0.035 + (t.s + t.l * 0.35) * pow(f, 4.0) * 0.20 * ao;
    else if (cloth) { vec3 nap = mix(p, vec3(lum(p)), 0.25) + 0.02; c = c * 0.94 + nap * (t.s * 1.2 + t.l * 0.8) * pow(f, 1.8) * 0.85 * ao; } /* the pile of it catches the light at the edges */
    else if (m < 3.5 && m > 2.5) c = c * 0.90 + (t.s * 0.9 + t.l * 0.45) * (pow(f, 2.4) * 0.20 + pow(h2, 5.0) * 0.06 * t.dl) * ao; /* rubber */
    else if (leaf) { c += p * vec3(1.25, 1.20, 0.65) * t.l * pow(max(dot(-N, t.d) * 0.5 + 0.5, 0.0), 2.0) * t.dl * 0.55; c += (t.s + t.l * 0.4) * pow(f, 3.0) * 0.16 * ao + li * pow(h2, 14.0) * 0.05; } /* light comes through */
    else {
      /* x how much of it is mirror and not paint, y how sharp, z what you see in it straight on, w and along it */ vec4 k = m < 1.5 ? vec4(0.34, 0.70, 0.17, 0.62) : m < 2.5 ? vec4(0.0, 0.12, 0.045, 0.62) : m < 5.5 ? vec4(0.0, 0.45, 0.035, 0.50) : m < 7.5 ? vec4(0.62, 0.40, 0.36, 0.85) : m < 8.5 ? vec4(0.0, 0.60, 0.035, 0.28) : m < 9.5 ? vec4(0.10, 0.05, 0.10, 0.80) : vec4(0.06, 0.55, 0.045, 0.34);
      vec3 R = reflect(-V, N), e = seenIn(W, N, R, mix(2.4, 1.1, k.y), k.y) * mix(0.45, 1.0, ao), tint = mix(vec3(1.0), p / max(lum(p), 0.04), min(k.x * 1.4, 0.75)); float F = k.z + (k.w - k.z) * pow(f, mix(4.5, 2.6, k.x));
      c = c * (1.0 - k.x * 0.62) * (1.0 - F * 0.45) + e * mix(tint, vec3(1.0), pow(f, 3.0) * 0.7) * F * mix(1.0, 2.3, k.x);
      float sharp = mix(120.0, 16.0, k.y), gl = mix(0.70, 0.16, k.y) * (m < 1.5 ? 0.9 : m > 4.5 && m < 5.5 ? 0.5 : 1.0); c += (t.k * pow(h1, sharp) * occ + li * pow(h2, sharp)) * gl * tint;
    }
    return film(c * t.night);
  }
  vec3 filmBody(vec3 base, vec3 N, vec3 W, float ao) {
    Air a = air(W + N * 0.22); float o = smoothstep(0.03, 0.45, a.sky), ll = lum(a.l); vec3 V = normalize(cameraPosition - W), d = normalize(a.d * ll * 1.5 + uKey * (lum(uKeyC) * o + 0.05) + vec3(0.0, 0.10, 0.0) + V * 0.10);
    vec3 f = (mix(uDim, uAmb, a.sky) + uKeyC * o) * a.k + a.l * 1.05; float e = lum(f); f = mix(vec3(e), f, uFace.z) * (clamp(e, uFace.x * mix(0.22, 1.0, a.k), uFace.y) / max(e, 0.001));
    vec3 p = pow(base, vec3(2.2)); float n = dot(N, d), t = smoothstep(-uForm.x, uForm.y, n) * mix(0.45, 1.0, ao);
    /* the shade is the same colour further down the tube, never grey; and just where it turns, skin lets a little light through */
    vec3 shade = p * uShade * mix(uFloor, uDome, N.y * 0.5 + 0.5) * mix(uHollow, vec3(1.0), ao), c = mix(shade, p, t); float turn = t * (1.0 - t) * 4.0; c = mix(c, c * c / max(lum(c), 0.02) * 1.06, turn * 0.35);
    vec3 H = normalize(V + d); float nh = max(dot(N, H), 0.0); c += (pow(nh, 14.0) * 0.45 + pow(nh, 70.0)) * uForm.z * (0.25 + p) * t;
    float r = pow(1.0 - max(dot(N, V), 0.0), 2.6); c += mix(p, vec3(lum(p) + 0.05), 0.35) * r * uForm.w * (0.35 + 0.65 * smoothstep(-0.3, 0.6, N.y)); return film(c * f) * mix(0.75, 1.0, uPower);
  }
  /** ---- 3: a cel */
  float edge(float a, float v) { float f = max(fwidth(v) * 0.75, 0.0006); return smoothstep(a - f, a + f, v); }
  vec3 celPlace(vec3 base, vec3 N, vec3 W, float ao, float occ, float shut, float brush) {
    Lit t = arriving(N, W, 0.34, 1.0, occ, 1.0, uFormW); float I = lum(t.l) * mix(1.0 - uMood.w, 1.0, shut) * mix(0.62, 1.0, smoothstep(0.1, 0.8, ao)), day = max(edge(0.05, dot(N, uKey)) * edge(0.42, occ) * t.open, 0.0);
    float a1 = edge(uCoat.x, I), a2 = edge(uCoat.y, I), a3 = edge(uCoat.z, I);
    vec3 c = mix(base * uHollow, base * uFloor, max(day, a1)); c = mix(c, base * uDome, max(a2, day * a1)); c = mix(c, min(base * uDome * vec3(1.12, 1.07, 0.90) + vec3(0.05, 0.035, 0.0), vec3(1.0)), a3);
    c *= mix(uShade, vec3(1.0), smoothstep(0.18, 0.62, ao)); return c * mix(0.30, 1.0, t.night) * mix(0.72, 1.0, uPower);
  }
  vec3 celBody(vec3 base, vec3 N, vec3 W, float ao) {
    Air a = air(W + N * 0.22); float o = smoothstep(0.03, 0.45, a.sky), ll = lum(a.l); vec3 d = normalize(a.d * ll * 1.5 + uKey * (lum(uKeyC) * o + 0.05) + vec3(0.0, 0.04, 0.0));
    float n = (dot(N, d) * 0.5 + 0.5) * mix(0.70, 1.0, ao); vec3 c = base * mix(uShade, vec3(1.0), edge(uForm.x, n)); return c * mix(vec3(1.0), clamp(a.l / max(ll, 0.02), 0.6, 1.4), uFace.z * 0.5) * mix(0.35, 1.0, a.k) * mix(0.75, 1.0, uPower);
  }
  /** ---- 4: gouache on black paper. Three coats, each with a dry edge */
  const vec3 PAPER = vec3(0.020, 0.024, 0.036);
  float coat(float at, float v, float rough) { return smoothstep(at - 0.18 - rough, at + 0.18 + rough, v); }
  vec3 coats(vec3 base, vec3 light, float v, float brush, float least) {
    vec3 tint = clamp(light / max(lum(light), 0.004), 0.45, 1.7), dark = mix(vec3(lum(base)), base, 1.15) * uHollow, mid = base * mix(vec3(1.0), tint, 0.22) * uFloor, top = min(base * mix(vec3(1.0), tint, 0.40) * uDome + vec3(0.03), vec3(1.0)); v += brush * uCoat.w; vec3 c = mix(PAPER, dark, max(least, coat(uCoat.x, v, 0.10))); c = mix(c, mid, coat(uCoat.y, v, 0.04)); return mix(c, top, coat(uCoat.z, v, 0.0)); }
  vec3 gouachePlace(vec3 base, vec3 N, vec3 W, float ao, float occ, float shut, float brush) { Lit t = arriving(N, W, 0.34, ao, occ, shut, uFormW); vec3 l = (t.s + t.k + t.l) * t.night; return coats(base, l, log2(lum(l) + 0.004), brush, 0.0) * mix(0.6, 1.0, uPower); }
  vec3 gouacheBody(vec3 base, vec3 N, vec3 W, float ao) {
    Air a = air(W + N * 0.22); float o = smoothstep(0.03, 0.45, a.sky), ll = lum(a.l); vec3 V = normalize(cameraPosition - W), d = normalize(a.d * ll * 1.5 + uKey * (lum(uKeyC) * o + 0.05) + vec3(0.0, 0.10, 0.0)), f = (mix(uDim, uAmb, a.sky) + uKeyC * o) * a.k + a.l; float n = dot(N, d) * mix(0.7, 1.0, ao), r = 1.0 - max(dot(N, V), 0.0);
    vec3 tint = clamp(mix(vec3(1.0), f / max(lum(f), 0.01), uFace.z), 0.6, 1.5), c = mix(base * uShade, base * tint, smoothstep(uForm.x - 0.10, uForm.x + 0.10, n)); c = mix(c, min(base * tint * 1.16 + vec3(0.05, 0.045, 0.03), vec3(1.0)), smoothstep(0.62, 0.86, n)); c += base * uForm.w * smoothstep(0.62, 0.80, r) * smoothstep(-0.2, 0.5, N.y); return c * mix(0.35, 1.0, a.k) * mix(0.75, 1.0, uPower);
  }
  vec3 placeWay(vec3 base, vec3 N, vec3 W, float ao, float occ, float shut, float brush, float stuff) { if (uMatter > 0.5) return stuffPlace(base, N, W, ao, occ, shut, stuff); if (uStyle < 2.5) return filmPlace(base, N, W, ao, occ, shut, brush); if (uStyle < 3.5) return celPlace(base, N, W, ao, occ, shut, brush); return gouachePlace(base, N, W, ao, occ, shut, brush); }
  vec3 bodyWay(vec3 base, vec3 N, vec3 W, float ao) { if (uStyle < 2.5) return filmBody(base, N, W, ao); if (uStyle < 3.5) return celBody(base, N, W, ao); return gouacheBody(base, N, W, ao); }
`

/** the pen. x how heavy, y how much heavier underneath than on top (a line drawn by hand presses harder on the shadow side), z how much of the thing's own colour is in the ink, w metres at which it's gone */
export const PEN_V = /* glsl */`
  uniform vec4 uPenP, uPenW; uniform float uStyle;
  float pen(vec4 P, vec3 n, float d) { return P.x * (1.0 + P.y * dot(n.xy, vec2(0.50, -0.86))) * (1.0 - smoothstep(P.w * 0.55, P.w, d)); }
  vec3 inked(vec4 P, vec3 of) { vec3 dark = uStyle > 3.5 ? mix(of, vec3(0.80, 0.84, 1.0), 0.45) * 0.62 : pow(of, vec3(1.7)) * 0.42; return mix(vec3(0.043, 0.035, 0.063), dark, P.z); }
`
