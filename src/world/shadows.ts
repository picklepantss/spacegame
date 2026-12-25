/** Shadows on the blind. Every window that is too far away to see into, or that somebody has drawn a blind over, gets one of these: a small story in
 * brown paper, cut out and moved about behind a yellow lamp. It costs nothing, and it is the difference between a street with lights on and a street
 * with people in. `home` says how many are really in, so a window never shows you somebody who's out. */
export const SHADOWS = /* glsl */ `
  float hash1(float n) { return fract(sin(n * 12.9898) * 43758.5453); }
  float seg(vec2 p, vec2 a, vec2 b, float r) { vec2 q = p - a, d = b - a; return length(q - d * clamp(dot(q, d) / dot(d, d), 0.0, 1.0)) - r; }
  float egg(vec2 p, vec2 r) { float k = length(p / r); return (k - 1.0) * min(r.x, r.y); }
  float slab(vec2 p, vec2 b, float r) { vec2 q = abs(p) - b + r; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r; }
  /** on twos: nobody in a cartoon moves every frame */
  float twos(float t) { return floor(t * 11.0) / 11.0; }
  /** somebody's head. p is measured from the middle of it, and a head is about .26 across the middle */
  float head(vec2 p, float who) {
    float d = egg(p, vec2(0.24, 0.27));
    if (who < 1.0) d = min(d, min(egg(p - vec2(-0.05, 0.34), vec2(0.15, 0.12)), egg(p - vec2(-0.22, 0.12), vec2(0.10, 0.09))));
    else if (who < 2.0) d = min(d, min(min(seg(p, vec2(0.07, 0.2), vec2(0.17, 0.52), 0.022), seg(p, vec2(-0.07, 0.2), vec2(-0.19, 0.48), 0.022)), min(length(p - vec2(0.17, 0.54)), length(p - vec2(-0.19, 0.50))) - 0.06));
    else if (who < 3.0) d = min(d, min(seg(p, vec2(0.12, 0.16), vec2(0.40, 0.02), 0.075), seg(p, vec2(-0.12, 0.16), vec2(-0.40, 0.02), 0.075)));
    else if (who < 4.0) d = min(d, min(min(seg(p, vec2(0.09, 0.15), vec2(0.13, 0.40), 0.035), seg(p, vec2(-0.09, 0.15), vec2(-0.13, 0.40), 0.035)), min(length(p - vec2(0.13, 0.42)), length(p - vec2(-0.13, 0.42))) - 0.105));
    else if (who < 5.0) d = min(egg(p, vec2(0.15, 0.27)), seg(p, vec2(-0.36, 0.10), vec2(0.36, 0.10), 0.115));
    else if (who < 6.0) d = min(d, seg(p, vec2(0.0, 0.0), vec2(0.0, 0.46), 0.135));
    else d = min(egg(p - vec2(0.0, -0.02), vec2(0.33, 0.25)), min(length(p - vec2(-0.05, 0.27)), length(p - vec2(0.07, 0.25))) - 0.07);
    return d;
  }
  /** head, neck and shoulders, standing at x, s big, with the top of the shoulders at y */
  float bust(vec2 p, vec2 at, float s, float who, float lean) { vec2 q = (p - at) / s; q.x -= lean * (q.y + 0.9); float d = head(q, who); d = min(d, seg(q, vec2(0.0, -0.2), vec2(0.0, -0.52), 0.075)); d = min(d, egg(q - vec2(0.0, -1.10), vec2(0.36, 0.60))); d = min(d, slab(q - vec2(0.0, -1.7), vec2(0.35, 0.6), 0.1)); return d * s; }
  float arm(vec2 p, vec2 at, float s, vec2 a, vec2 b, vec2 c) { vec2 q = (p - at) / s; return min(min(seg(q, a, b, 0.07), seg(q, b, c, 0.055)), length(q - c) - 0.085) * s; }
  /** whoever's in, and what they're up to */
  float people(vec2 u, vec2 h, float id, float home, float time) {
    float k = max(h.y, 0.42), A = h.x / k; vec2 p = u / k; float r = hash1(id + 1.3), r2 = hash1(id + 7.7), r3 = hash1(id + 3.1), t = twos(time + r * 40.0), d = 9.0, wa = floor(r2 * 7.0), wb = floor(r3 * 7.0), f = r3 > 0.5 ? 1.0 : -1.0;
    float n = home < 1.5 || A < 0.95 ? floor(r * 4.0) : 4.0 + floor(r * 4.999);
    if (n < 1.0) { // on the telephone, up and down
      float w = t * 0.35, x = sin(w) * (A - 0.35) * 0.8, g = cos(w) > 0.0 ? 1.0 : -1.0; vec2 at = vec2(x, 0.02 + 0.03 * abs(sin(t * 3.0))); d = min(d, bust(p, at, 0.92, wa, 0.06 * g)); float up = 0.5 + 0.5 * sin(t * 1.7) * sin(t * 0.6); d = min(d, arm(p, at, 0.92, vec2(0.28 * g, -0.75), vec2(0.62 * g, -0.95 + 0.4 * up), vec2(0.86 * g, -0.62 + 0.75 * up)));
    } else if (n < 2.0) { // a book, an armchair, and nobody asking for anything
      float x = -f * min(A * 0.25, 0.4), nod = 0.05 * smoothstep(0.6, 1.0, sin(t * 0.4)); vec2 at = vec2(x, -0.22 - nod); d = min(d, slab(p - vec2(x - f * 0.30, -0.62), vec2(0.20, 0.72), 0.16)); d = min(d, bust(p, at, 0.80, wa, 0.10 * f)); vec2 b = p - vec2(x + f * 0.56, -0.62); d = min(d, min(seg(b, vec2(0.0, -0.1), vec2(-0.17, 0.10), 0.028), seg(b, vec2(0.0, -0.1), vec2(0.17, 0.10), 0.028)));
    } else if (n < 3.0) { // leaning on the sill, looking out at whoever is looking in
      float x = sin(t * 0.17) * 0.25 * A; vec2 at = vec2(x, -0.10 + 0.015 * sin(t * 1.3)); d = min(d, bust(p, at, 1.05, wa, 0.10 * sin(t * 0.23))); d = min(d, min(seg(p, at + vec2(-0.40, -0.62), at + vec2(-0.30, -0.98), 0.08), seg(p, at + vec2(0.40, -0.62), at + vec2(0.30, -0.98), 0.08)));
    } else if (n < 4.0) { // practising
      float b = 0.5 + 0.5 * sin(t * 4.2), x = -f * 0.22; vec2 at = vec2(x, -0.08 + 0.03 * b); d = min(d, bust(p, at, 0.90, wa, 0.08 * f)); vec2 q = p - at; float bell = seg(q, vec2(f * 0.20, -0.08), vec2(f * 0.62, 0.10), 0.03); bell = min(bell, max(egg(q - vec2(f * 0.78, 0.18), vec2(0.20 + 0.03 * b)), -egg(q - vec2(f * 0.92, 0.25), vec2(0.17 + 0.03 * b)))); d = min(d, bell); d = min(d, arm(p, at, 0.9, vec2(0.26 * f, -0.76), vec2(0.48 * f, -0.70), vec2(0.44 * f, -0.12)));
    } else if (n < 5.0) { // supper: one standing, the rest wriggling
      d = min(d, slab(p - vec2(0.0, -0.94), vec2(A * 0.92, 0.13), 0.04)); float s = f * A * 0.62, w = sin(t * 0.8); vec2 at = vec2(s, 0.16 + 0.02 * w); d = min(d, bust(p, at, 0.86, wa, -0.10 * f)); vec2 hnd = vec2(-f * (0.60 + 0.16 * w), -0.60 + 0.10 * w); d = min(d, arm(p, at, 0.86, vec2(-0.26 * f, -0.76), vec2(-0.40 * f, -0.98), hnd)); vec2 b = p - (at + 0.86 * hnd + vec2(-f * 0.10, 0.06)); d = min(d, max(egg(b, vec2(0.17, 0.11)), b.y)); float st = b.x + 0.035 * sin(b.y * 14.0 - t * 4.0); d = min(d, max(abs(st) - 0.012, max(-b.y + 0.05, b.y - 0.34)));
      for (int i = 0; i < 2; i++) { float j = float(i), x = -f * (A * (0.12 + 0.52 * j)), bob = abs(sin(t * (2.6 + j) + j * 2.0)) * 0.07 * step(0.0, sin(t * 0.7 + j * 2.4)); d = min(d, bust(p, vec2(x, -0.44 + bob), 0.62, mod(wb + j * 2.0, 7.0), 0.06 * sin(t * 1.9 + j))); }
    } else if (n < 6.0) { // dancing, badly, for years
      float s = sin(t * 1.5), x = 0.22 * A * sin(t * 0.33), c = 0.20 + 0.05 * cos(t * 0.75); vec2 a1 = vec2(x - c, 0.06 + 0.04 * abs(s)), a2 = vec2(x + c, -0.02 + 0.04 * abs(cos(t * 1.5))); d = min(d, min(bust(p, a1, 0.84, wa, 0.10 * s + 0.05), bust(p, a2, 0.78, wb, 0.10 * s - 0.05))); d = min(d, seg(p, a1 + vec2(-0.2, -0.62), vec2(x - 0.62, -0.30 + 0.12 * s), 0.05)); d = min(d, seg(p, a2 + vec2(0.18, -0.58), vec2(x + 0.60, -0.34 - 0.12 * s), 0.05));
    } else if (n < 7.0) { // a difference of opinion about a shelf
      float turn = sin(t * 0.55), a = smoothstep(0.1, 0.5, turn), b = smoothstep(0.1, 0.5, -turn), q = sin(t * 7.0) * 0.03, x = min(A * 0.5, 0.62); vec2 a1 = vec2(-x + 0.10 * a, 0.04 + q * a), a2 = vec2(x - 0.10 * b, 0.0 + q * b); d = min(d, min(bust(p, a1, 0.86, wa, 0.16 * a - 0.06 * b), bust(p, a2, 0.86, wb, -0.16 * b + 0.06 * a))); d = min(d, arm(p, a1, 0.86, vec2(0.26, -0.76), vec2(0.42, -0.92 + 0.30 * a), vec2(0.46 + 0.20 * a, -0.95 + 0.9 * a + q * a))); d = min(d, arm(p, a2, 0.86, vec2(-0.26, -0.76), vec2(-0.42, -0.92 + 0.30 * b), vec2(-0.46 - 0.20 * b, -0.95 + 0.9 * b + q * b)));
    } else if (n < 8.0) { // bedtime has been announced; nobody has accepted it
      for (int i = 0; i < 3; i++) { float j = float(i), x = (j - 1.0) * min(A * 0.62, 0.62), ph = t * (3.2 + 0.5 * j) + j * 2.1, y = -0.34 + 0.46 * abs(sin(ph)); d = min(d, bust(p, vec2(x, y), 0.58, mod(wa + j * 3.0, 7.0), 0.10 * cos(ph))); d = min(d, min(seg(p, vec2(x - 0.16, y - 0.42), vec2(x - 0.34, y - 0.10 + 0.2 * abs(sin(ph))), 0.04), seg(p, vec2(x + 0.16, y - 0.42), vec2(x + 0.34, y - 0.10 + 0.2 * abs(sin(ph))), 0.04))); }
    } else { // washing up, and drying up, and telling each other things
      d = min(d, slab(p - vec2(0.0, -0.96), vec2(A * 0.95, 0.12), 0.03)); float s = sin(t * 2.4), x = min(A * 0.42, 0.55); vec2 a1 = vec2(-x, 0.02), a2 = vec2(x, -0.12); d = min(d, min(bust(p, a1, 0.86, wa, 0.03 * s), bust(p, a2, 0.76, wb, -0.05 + 0.03 * sin(t * 1.3)))); d = min(d, arm(p, a1, 0.86, vec2(0.26, -0.78), vec2(0.46, -0.98), vec2(0.62, -0.74 + 0.05 * s))); d = min(d, egg((p - a1 - 0.86 * vec2(0.66, -0.60 + 0.05 * s)), vec2(0.05, 0.17)));
    }
    return d * k;
  }
  /** u: metres from the middle of the pane; h: half its size; id: which pane; home: how many are in. Gives the distance to the nearest bit of shadow */
  float shadows(vec2 u, vec2 h, float id, float home, float time) {
    float k = max(h.y, 0.42), A = h.x / k; vec2 p = u / k; float r2 = hash1(id + 7.7), r3 = hash1(id + 3.1), d = 9.0, f = r3 > 0.5 ? 1.0 : -1.0;
    // the lamp is always there
    float lx = (r2 - 0.5) * A * 0.9; vec2 L = p - vec2(lx, 0.74); if (A > 0.75 && h.y > 0.6) d = min(d, min(max(egg(L, vec2(0.30, 0.17)), -L.y - 0.03), seg(p, vec2(lx, 0.8), vec2(lx, 1.2), 0.014)));
    if (r3 > 0.6 && A > 1.1) { vec2 q = p - vec2(f * (A - 0.30), -0.86); d = min(d, slab(q, vec2(0.15, 0.16), 0.03)); for (int i = 0; i < 5; i++) { float a = -0.9 + 0.45 * float(i); d = min(d, seg(q, vec2(0.0, 0.1), vec2(sin(a) * 0.42, 0.16 + cos(a) * 0.52), 0.035 - 0.004 * float(i))); } }
    if (home < 0.5) return d * k;
    return min(d * k, people(u, h, id, home, time));
  }
  /** what's on the wall behind them, in a paler brown: a picture, a shelf that has been put up level, the corner of the room */
  float decor(vec2 u, vec2 h, float id) {
    float k = max(h.y, 0.42), A = h.x / k, r = hash1(id + 5.5), f = r > 0.5 ? 1.0 : -1.0, d = 9.0; vec2 p = u / k;
    if (A > 0.9) { d = min(d, slab(p - vec2(-f * A * 0.52, 0.34), vec2(0.17, 0.13), 0.02)); vec2 q = p - vec2(f * A * 0.60, 0.22); d = min(d, slab(q, vec2(0.34, 0.025), 0.01)); for (int i = 0; i < 4; i++) { float j = float(i), g = hash1(id + j); d = min(d, slab(q - vec2(-0.25 + 0.16 * j, 0.025 + 0.05 + 0.05 * g), vec2(0.045, 0.05 + 0.05 * g), 0.015)); } }
    return d * k;
  }
`
