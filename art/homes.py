"""Perigee Lane, numbers 1 to 8. One material family (cream plaster, teal trim, warm glass), eight different ideas about the future."""
from arch import *
from flora import vines
from kit import _quads as _q, ball as gball

CY = .2     # every round body stands on this y, so the porches line up with the old doorways
def arch(w, h, n=10): x = w/2; a = np.linspace(0, math.pi, n); return np.concatenate([[(-x, 0), (x, 0)], np.stack([x*np.cos(a), h-x+x*np.sin(a)], 1)])
def ogive(w, h, n=6): x = w/2; t = np.linspace(0, 1, n); s = np.stack([x*(1-t**2.1), (h*.52)+(h*.48)*t], 1); return np.concatenate([[(-x*.9, 0), (x*.9, 0)], s, (s*V(-1, 1))[::-1][1:]])
def egg(w, h, n=16): a = np.linspace(-1.02, math.pi+1.02, n); return np.stack([w/2*np.cos(a), h*.5+(h*.5)*np.sin(a)*(1/abs(math.sin(-1.02))*(np.sin(a) < 0)+1*(np.sin(a) >= 0))], 1)
def tvrect(w, h, n=5, k=2.6): a = (np.arange(4*n)+.5)/(4*n)*TAU-math.pi; c, s = np.cos(a), np.sin(a); return np.stack([w/2*np.sign(c)*np.abs(c)**(2/k), h/2*np.sign(s)*np.abs(s)**(2/k)], 1)
DOORS = {'arch': arch, 'octo': lambda w, h: octo(w, h, w*.3), 'ogive': ogive, 'egg': egg}
def grow_(p, d):
    """offset an outline outwards by d (vertex normals), keeping the threshold on the floor"""
    p = np.asarray(p, float); e = np.roll(p, -1, 0)-p; n = np.stack([e[:, 1], -e[:, 0]], 1); n /= np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9); m = n+np.roll(n, 1, 0); m /= np.maximum((m*n).sum(1, keepdims=True), .35); q = p+m*d; q[:, 1] = np.where(p[:, 1] < .05, 0, q[:, 1]); return q
def inner(o, y0, y1, c, **k):
    """the inside skin of a tunnel"""
    n = len(o); A, B = (np.column_stack([o[:, 0], np.full(n, y), o[:, 1]]) for y in (y0, y1)); return Soup(_q([A, B])[:, ::-1], c, **{'smooth': 40, 'ink': 180, 'line': 0, 'hull': 0, **k})
def lat(prof, c, n=30, at_=(0, CY), **k): return lathe(prof, c, n, **{'smooth': 34, 'ink': 34, **k}).move(at_[0], at_[1], 0)
def on(F, az, R, c=(0, CY)): a = math.radians(az); return F.sub(c[0]+R*math.sin(a), c[1]-R*math.cos(a), az)     # a frame on a round wall, facing out; az 0 is the street side
def bulbs(W, F, P, r=.055, c='bulbon'): W.add(F, *[gball(r, c if i % 1 == 0 else 'neonpink', 7, 5, glow=1, hull=.7).move(*p).set(line=0) for i, p in enumerate(P)])

def hole(s, x, style='arch', w=2.0, h=2.72, y=-3.7, depth=.95):
    """let the doorway through a wall"""
    return mend(cut(s, front(grow_(at(DOORS[style](w, h), x), .06), y-1.2, y+depth+.25, 'creamwarm')))
def porch(W, F, x, col, num, style='arch', trim='teal', w=2.0, h=2.72, back=2.2, wall='cream', lit=True, y=-3.7, depth=.95, stud=0):
    """an airlock for people who have never once locked it: a deep tunnel with a fat coloured collar and a round-windowed door"""
    f = DOORS[style]; i = at(f(w, h), x); o = grow_(i, .30); yb = y+depth; sh = lambda p, d: grow_(p, d)
    W.add(F, frame2(o, i, y, y+back, wall, smooth=34, ink=40), inner(sh(i, -.012), y-.01, yb+.02, 'creamwarm'), front(sh(i, -.006), yb-.005, yb+.06, 'creamdk', ink=180, hull=0), frame2(sh(i, .40), sh(i, .10), y-.17, y+.16, trim, smooth=34, ink=40), box(w+1.15, 1.30, .07, 'curb').move(x, y+.18, -.03))
    if stud: k = sh(i, .25); t = np.linspace(0, 1, stud); sg = np.concatenate([k[1:], k[:1]]); L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(sg, axis=0), axis=1))]; P = np.stack([np.interp(t*L[-1], L, sg[:, j]) for j in (0, 1)], 1); bulbs(W, F, [(p[0], y-.18, max(p[1], .1)) for p in P])
    dw, dh = 1.18, 2.24; d0 = at(f(dw, dh), x); W.add(F, frame2(sh(d0, .10), d0, yb-.10, yb+.02, 'framedk', smooth=40), front(d0, yb-.07, yb+.05, col, smooth=40, ink=50)); wx, wz = x, 1.60
    W.add(F, frame2(at(circ(.30, 16), wx, wz), at(circ(.215, 16), wx, wz), yb-.12, yb-.05, 'gold', smooth=30), front(at(circ(.23, 16), wx, wz), yb-.085, yb-.06, 'glassblue', ink=180), bevel(box(.30, .05, .075, 'gold'), .015).move(x+.24, yb-.10, 1.02), box(dw*.86, .02, .26, 'framedk', line=.6, hull=0).move(x, yb-.075, .10))
    W.add(F, lathe([(.31, 0), (.30, .02), (.13, .20), (.05, .32)], 'black', 10).move(x, y+.45, h-.42), lathe([(.24, -.055), (.27, 0)], 'lampglow', 12, glow=1, ink=180, line=0).move(x, y+.45, h-.41), box(1.5, .5, .035, 'reddk' if col != 'doorred' else 'doorteal').move(x, yb-.42, .035))
    W.lamp(F, (x, y+.35, h-.62), 4.8, 1.05); W.glowat(F, (x, y+.42, h-.48), .62); W.anchor('door%d' % num, F, (x, yb-.9, 0))
    for sx in (-1, 1): W.cbox(F, x+sx*(w/2+.18), y+back/2, .34, back, 0, h+.3)
    W.cbox(F, x, yb+.4, w+.6, .7, 0, h); W.cbox(F, x, y+back/2, w+.7, back, h, h+.42)
def pane(W, G, o, sil=None, fr='frame', y=0., out=.15, wide=.15, bars='+', same=None, pitch=0, c='window', cen=(0, 0)):
    """a fat-rimmed window standing proud of a curved wall. o: outline about (0, 0); cen: where it sits in the frame"""
    x, z = cen; o = np.asarray(o); O = grow_(o+V(0, 9), wide)-V(0, 9); S_ = [frame2(O, o, y-out, y+.30, fr, smooth=34, ink=40)]; b = .034; w, h = np.ptp(o[:, 0]), np.ptp(o[:, 1])
    if '|' in bars or '+' in bars: S_.append(box(b*2, .05, h, fr, line=.7).move(0, y-.045, -h/2))
    if '-' in bars or '+' in bars: S_.append(box(w, .05, b*2, fr, line=.7).move(0, y-.047, -b))
    if '3' in bars: S_ += [box(b*2, .05, h, fr, line=.7).move(k*w/6, y-.045, -h/2) for k in (-1, 1)]
    gl = panel(o, y-.015, c, ink=180); ex = [panel(np.array(p)*h*.82+V(w*.12, -h*.40), y-.027, 'crust', ink=180) for p in SHAPES.get(sil, [])]; tf = lambda q: q.rot('x', pitch).move(x, 0, z)
    W.add(G, *[tf(q) for q in S_]); return W.window(G, tf(gl), extra=[tf(q) for q in ex], same=same)
def slab(P, nu, nv, th, top, under, edge, **k):
    """a thick curved roof from a height function P(u, v) -> point, u, v in 0..1"""
    g = np.array([[P(i/nu, j/nv) for j in range(nv+1)] for i in range(nu+1)], float); lo = g-V(0, 0, th); a = lambda q: np.concatenate([np.stack([q[:-1, :-1], q[1:, :-1], q[1:, 1:]], 2).reshape(-1, 3, 3), np.stack([q[:-1, :-1], q[1:, 1:], q[:-1, 1:]], 2).reshape(-1, 3, 3)])
    T, B = a(g), a(lo)[:, ::-1]; T, B = (T, B) if np.cross(T[0, 1]-T[0, 0], T[0, 2]-T[0, 0])[2] > 0 else (T[:, ::-1], B[:, ::-1]); rim = np.concatenate([g[:, 0], g[-1, 1:], g[-2::-1, -1], g[0, -2:0:-1]]); E = _q([rim, rim-V(0, 0, th)]); s = Soup(np.concatenate([T, B, E]), top, smooth=28, ink=40, **k); s.c[len(T):len(T)+len(B)] = IDX[under]; s.c[len(T)+len(B):] = IDX[edge]
    v = np.einsum('ij,ij->i', E.mean(1)-g.mean((0, 1)), np.cross(E[:, 1]-E[:, 0], E[:, 2]-E[:, 0])).sum()
    if v < 0: s.P[len(T)+len(B):] = s.P[len(T)+len(B):][:, ::-1]
    return s
def finp(p2, th, c, az=0, cen=(0, CY), **k):
    """a blade standing on a radius; p2: (radius, height) outline, counter-clockwise"""
    q = front(p2, -th/2, th/2, c, smooth=20, ink=40, **k); q = bevel(q, .03) if th > .1 else q; return q.rot('z', az-90).move(cen[0], cen[1], 0)
def orb(W, F, p, r=.12, c='neonpink'): W.add(F, gball(r, c, 10, 7, glow=1).move(*p).set(line=0)); W.glowat(F, p, r*5, 'halo', {'neonpink': '#ff8fc0', 'neonteal': '#8ff0e0', 'bulbon': '#ffe0a0', 'neonamber': '#ffc860'}[c])
def under(W, F, R, z, n=12, c='bulbon', cen=(0, CY), r=.13, tilt=18, halo=3):
    """landing lights"""
    for i in range(n):
        G = on(F, i/n*360+9, R, cen); W.add(G, cyl(r, .05, c, 9, glow=1, hull=.8).rot('x', tilt).move(0, 0, z).set(line=0), cyl(r*1.45, .05, 'frame', 9).rot('x', tilt).move(0, 0, z+.03))
        if i % halo == 0: W.glowat(G, (0, 0, z-.04), .55)
def bubble(W, F, r, z, sq=1., cen=(0, CY), ribs=6, cap='chrome'):
    """a glass dome with somebody's evening inside"""
    a = np.linspace(0, math.pi/2*.97, 8); P = [(r*math.cos(t), z+r*sq*math.sin(t)) for t in a]; W.bubble.append((F, lathe(P, 'glassblue', 28, caps=(False, False), smooth=80, ink=180, line=0).move(cen[0], cen[1], 0)))
    for i in range(ribs): t = i/ribs*TAU+.35; W.add(F, tube([(cen[0]+(R+.02)*math.cos(t), cen[1]+(R+.02)*math.sin(t), h) for R, h in P], .038, cap, 6, smooth=70, ink=180, hull=.8).set(line=0))
    W.add(F, lathe([(r*.16, z+r*sq*.975), (r*.15, z+r*sq*1.04), (0, z+r*sq*1.07)], cap, 12, smooth=40).move(cen[0], cen[1], 0), lathe([(r+.12, z-.10), (r+.14, z), (r+.05, z+.10), (r-.06, z+.10)], cap, 28, smooth=34, ink=40).move(cen[0], cen[1], 0))
def resident(kind=0, c='iris'):
    """someone at home, seen from the pavement"""
    e = lambda x, z, r=.10: [gball(r, 'tooth', 9, 7, sq=(1, .6, 1), hull=.6).move(x, -.20, z).set(line=0), gball(r*.42, 'black', 6, 5, hull=0).move(x, -.20-r*.55, z).set(line=0)]
    if kind == 0: return [lathe([(.26, 0), (.30, .2), (.22, .55), (.14, .66)], c, 11, smooth=60, ink=180).set(line=0), gball(.27, c, 12, 9, sq=(1, .9, .95)).move(0, 0, .86).set(line=0), *e(-.10, .92), *e(.11, .92), box(.52, .03, .36, 'offwhite').rot('x', -14).move(0, -.34, .28), *[box(.40, .01, .03, 'greydk', hull=0, line=0).rot('x', -14).move(0, -.365-.02*i, .56-.08*i) for i in range(3)]]
    if kind == 1: return [lathe([(.20, 0), (.24, .3), (.12, .62)], c, 10, smooth=60, ink=180).set(line=0), lathe([(.10, .6), (.22, .80), (.24, 1.02), (.12, 1.20), (0, 1.24)], c, 12, smooth=60, ink=180).set(line=0), *e(0, .98, .14), *[tube([(x*.4, 0, 1.2), (x, 0, 1.42)], .014, 'black', 5, hull=.4).set(line=0) for x in (-.14, .14)], *[gball(.035, 'black', 6, 5, hull=.4).move(x, 0, 1.43).set(line=0) for x in (-.14, .14)]]
    return [gball(.42, c, 13, 9, sq=(1, .9, .86)).move(0, 0, .36).set(line=0), *[gball(.10, 'tooth', 9, 7, sq=(1, .6, 1), hull=.6).move(x, -.30, .52).set(line=0) for x in (-.13, .0, .13)], *[gball(.042, 'black', 6, 5, hull=0).move(x, -.355, .52).set(line=0) for x in (-.13, .0, .13)]]
def lounge(W, F, z, c='iris', kind=0, cen=(0, CY), sofa='petal'):
    G = F.sub(cen[0], cen[1], 0, z); W.add(G, cyl(1.5, .04, 'reddk', 20, ink=60), bevel(box(1.5, .55, .32, sofa), .08, 2, smooth=40).move(-.1, .35, .04), bevel(box(1.5, .2, .72, sofa), .08, 2, smooth=40).move(-.1, .62, .04), *[q.move(-.30, .12, .30) for q in resident(kind, c)]); W.add(G, cyl(.03, 1.25, 'gold', 6).move(.95, .35, 0), lathe([(.30, 1.12), (.14, 1.45)], 'lampglow', 12, glow=1, hull=.8).move(.95, .35, 0), cyl(.30, .05, 'countertop', 12).move(.85, -.45, .38), cyl(.03, .38, 'gold', 6).move(.85, -.45, 0), cyl(.06, .10, 'aqua', 8).move(.85, -.45, .43)); W.lamp(G, (.6, 0, 1.3), 3.4, .9)
def body(W, F, R, z0, z1, cen=(0, CY)): W.ccyl(F, cen[0], cen[1], R, z0, z1)
def seam_ring(W, F, R, zs, cen=(0, CY), n=30, w=.6): [W.line(F, np.column_stack([circ(R, n)+V(*cen), np.full(n, z)]), w, True) for z in zs]
def ribs_(W, F, prof, azs, cen=(0, CY), w=.7): [W.line(F, [(cen[0]+(r+.006)*math.sin(math.radians(a)), cen[1]-(r+.006)*math.cos(math.radians(a)), z) for r, z in prof], w) for a in azs]

# ------------------------------------------------------------------ 1: the saucer
def saucer_house(W, F, num, door, dx, trim='teal', acc='coral', wash=('tee', 'towel')):
    W.add(F, hole(lat([(3.40, -.15), (3.36, .34), (3.05, .50), (2.84, 1.5), (2.92, 2.4), (3.34, 3.06)], [acc, acc, 'cream', 'cream', 'cream']), dx, 'octo'), lat([(3.2, 3.0), (4.3, 3.30), (4.96, 3.72)], 'tealdk', 34, caps=(False, False)), lat([(4.94, 3.70), (5.08, 3.86), (4.96, 4.04), (4.62, 4.06)], acc, 34, caps=(False, False)))
    W.add(F, lat([(4.60, 4.02), (4.66, 5.12)], 'cream', 34, caps=(False, False)), lat([(4.60, 5.06), (5.02, 5.14), (4.98, 5.34), (4.2, 5.78), (3.2, 6.18), (2.35, 6.42)], trim, 34, caps=(False, False)), lat([(2.40, 6.36), (2.40, 6.58), (0, 6.58)], 'chrome', 28, caps=(False, False)))
    ribs_(W, F, [(5.0, 5.34), (4.22, 5.78), (3.22, 6.18), (2.37, 6.42)], np.arange(12)*30+15); ribs_(W, F, [(3.34, 3.06), (4.3, 3.30), (4.94, 3.70)], np.arange(12)*30+15); s = [None, 'plant', 'cat', None, 'lamp', None, 'jar']
    for i, a in enumerate(range(-81, 82, 27)): pane(W, on(F, a, 4.64), tvrect(1.42, .72), s[i], cen=(0, 4.57), bars='' if i % 2 else '|')
    for a in (125, 180, 235): pane(W, on(F, a, 4.64), tvrect(1.42, .72), None, cen=(0, 4.57), bars='|')
    under(W, F, 4.42, 3.36, 12); bubble(W, F, 2.22, 6.62, .92); lounge(W, F, 6.58, 'iris', 0); W.anchor('atom1', F, (0, CY, 9.15)); W.add(F, cyl(.05, .5, 'chrome', 6).move(0, CY, 8.68))
    for sx in (-1, 1):   # tail fins with a stop light each
        o = np.array([(3.0, 6.02), (4.4, 5.46), (5.35, 5.30), (5.95, 6.95), (5.6, 7.05), (4.5, 6.22)]); W.add(F, finp(o, .22, acc, 90*sx+(28 if sx > 0 else -28))); G = on(F, 90*sx+28*sx, 5.72); W.add(G, lathe([(.13, 0), (.10, .16), (0, .26)], 'doorred', 9, glow=1).rot('x', 90).move(0, .02, 6.62).set(line=0))
    for a in (36, 158, -84): P = bez([(4.05, 3.42), (3.95, 1.9), (4.78, .12)], 9); G = on(F, a, 0); W.add(G, tube([(0, -r, z) for r, z in P], .15, acc, 9, rs=np.linspace(.23, .12, 9), smooth=60, ink=180).set(line=0), lathe([(.46, 0), (.48, .08), (.24, .20), (0, .24)], 'chrome', 14, smooth=30).move(0, -4.78, 0)); W.ccyl(G, 0, -4.78, .4, 0, 1.5); W.ccyl(G, 0, -4.3, .22, 1, 3)
    porch(W, F, dx, door, num, 'octo', trim, back=2.35); pane(W, on(F, 17, 2.86), circ(.55, 16), 'plant', cen=(0, 1.66))
    a, b = (.35, -5.35, 3.62), (3.55, -4.45, 3.62); W.add(F, tube([a, b], .05, 'chrome', 7, smooth=60).set(line=0), *[tube(bez([p, (p[0], p[1], 3.95), (q[0], q[1], 3.90)], 6), .05, 'chrome', 7, smooth=60, ink=180).set(line=0) for p, q in ((a, (.33, -4.78)), (b, (3.05, -3.75)))], gball(.09, acc, 8, 6).move(*a), gball(.09, acc, 8, 6).move(*b)); laundry(W, F, [a, b], kinds=wash)
    body(W, F, 3.1, 0, 3.0); body(W, F, 4.9, 3.05, 5.6); body(W, F, 2.4, 5.6, 8.6); W.anchor('pad%d' % num, F, (0, CY, 5.4))
# ------------------------------------------------------------------ 2: the rocket
def rocket_house(W, F, num, door, dx, trim='teal', acc='coral'):
    W.add(F, hole(lat([(3.62, -.15), (3.58, .36), (3.45, .48), (3.42, 2.86)], [acc, acc, 'cream']), dx, 'ogive', h=2.62), lat([(3.36, 2.84), (4.05, 2.96), (4.12, 3.16), (3.95, 3.34), (2.0, 3.40)], [trim]*4, 34, caps=(False, False)))
    W.add(F, lat([(1.75, 3.36), (2.18, 3.70), (2.46, 4.7), (2.46, 5.9)], ['stoneblue', 'cream', 'cream']), lat([(2.48, 5.88), (2.44, 6.32)], acc, caps=(False, False)), lat([(2.42, 6.30), (2.14, 7.5), (1.62, 8.75)], 'cream', caps=(False, False)), lat([(1.68, 8.70), (1.70, 8.86), (1.42, 9.4), (.92, 10.25), (.40, 10.9), (.12, 11.15)], [trim, acc, acc, acc, acc]), cyl(.05, 1.0, 'chrome', 6).move(0, CY, 11.1)); orb(W, F, (0, CY, 12.15), .15); W.add(F, *[torus(r, .025, 'gold', 14, 5, hull=.7).move(0, CY, z).set(line=0) for r, z in ((.24, 11.45), (.16, 11.7))])
    ribs_(W, F, [(2.47, 4.7), (2.47, 5.88)], (-50, 50, 130, 230)); ribs_(W, F, [(2.43, 6.32), (2.15, 7.5), (1.64, 8.70)], (-28, 32, 90, 150, 210, 270))
    o = np.array([(2.1, 3.55), (3.3, 3.1), (3.56, 1.7), (4.05, 0), (4.62, 0), (4.42, 2.0), (3.95, 4.2), (3.1, 5.9), (2.2, 6.9)])
    for a in (66, -70, 180): W.add(F, finp(o, .26, acc, a), finp(np.array([(4.0, 0), (4.66, 0), (4.62, .5), (3.94, .5)]), .32, 'chrome', a)); G = on(F, a, 4.2); W.cbox(G, 0, 0, .34, .9, 0, 3)
    under(W, F, 3.78, 2.90, 10, 'neonamber', tilt=6); porch(W, F, dx, door, num, 'ogive', trim, h=2.62, back=1.9); pane(W, on(F, 25, 3.42), circ(.56, 16), 'cat', cen=(0, 1.62)); pane(W, on(F, -76, 3.42), circ(.45, 14), None, cen=(0, 1.62), bars='|')
    pane(W, on(F, -30, 2.46), circ(.46, 16), 'jar', cen=(0, 5.15), fr='chromedk'); pane(W, on(F, 16, 2.44), tvrect(1.05, 1.5), None, cen=(0, 4.85), bars='|', fr='chromedk'); pane(W, on(F, -6, 2.20), circ(.44, 16), 'lamp', cen=(0, 7.25), fr='chromedk', pitch=-12); pane(W, on(F, 30, 1.90), circ(.26, 14), None, cen=(0, 8.15), fr='chromedk', pitch=-18, bars=''); pane(W, on(F, 200, 2.46), circ(.46, 16), None, cen=(0, 5.2), fr='chromedk')
    bx, by = .85, -4.02; W.add(F, lathe([(.18, 3.02), (.52, 3.14), (.98, 3.60), (1.16, 4.12), (1.18, 4.42), (1.20, 4.90)], [trim, trim, trim, 'bone', trim], 22, smooth=40, ink=40).move(bx, by, 0), lathe([(1.16, 4.86), (1.28, 4.92), (1.28, 5.02), (1.10, 5.04)], acc, 22, smooth=30, ink=40, caps=(False, False)).move(bx, by, 0), lathe([(1.12, 5.02), (1.08, 4.2), (0, 4.2)], 'tealdk', 22, smooth=40, ink=60, caps=(False, False), hull=0).move(bx, by, 0))
    bulbs(W, F, [(bx+1.24*math.cos(a), by+1.24*math.sin(a), 4.27) for a in np.arange(12)*TAU/12], .06, 'neonamber'); W.anchor('balcony%d' % num, F, (1.2, -3.35, 4.19)); body(W, F, 3.5, 0, 3.3); body(W, F, 2.45, 3.3, 9); W.ccyl(F, bx, by, 1.25, 3.2, 5.0)
# ------------------------------------------------------------------ 3: the pebble stack
def pebble_house(W, F, num, door, dx, trim='teal', acc='mustard'):
    peb = lambda R, z0, h, cs, cen: lat([(R*.80, z0), (R*.95, z0+h*.14), (R, z0+h*.34), (R, z0+h*.66), (R*.95, z0+h*.86), (R*.80, z0+h)], cs, 32, cen); neck = lambda R, z, c: W.add(F, lat([(R, z-.08), (R, z+.34)], 'frame', 26, c, caps=(False, False)))
    A, B, C, D = (0, CY), (-.70, CY+.1), (.55, CY+.2), (-.25, CY+.2); W.add(F, hole(peb(3.55, -.1, 2.75, ['cream']*5, A), dx, 'egg', 2.05, 2.62), peb(4.12, 2.95, 2.15, [trim, trim, 'cream', trim, trim], B), peb(3.0, 5.35, 1.95, ['cream', 'cream', 'cream', 'cream', acc], C), peb(1.55, 7.55, 1.05, [acc]*5, D)); neck(2.7, 2.68, A); neck(2.3, 5.08, B); neck(1.2, 7.28, C); bulbs(W, F, [(C[0]+1.26*math.cos(a), C[1]+1.26*math.sin(a), 7.44) for a in np.arange(12)*TAU/12], .06)
    for i, a in enumerate(range(-72, 73, 24)): pane(W, on(F, a, 4.10, B), tvrect(1.28, .66, k=3.2), (None, 'plant', None, 'lamp', None, 'jar', None)[i], cen=(0, 4.02), bars='' if i % 2 else '|')
    for i, a in enumerate((-44, -8, 28)): pane(W, on(F, a, 2.98, C), circ(.44, 16), ('cat', None, 'plant')[i], cen=(0, 6.32), fr=trim+'dk')
    pane(W, on(F, -14, 1.52, D), tvrect(.9, .44), None, cen=(0, 8.08), bars='', fr='chromedk'); pane(W, on(F, -26, 3.52, A), circ(.56, 16), 'lamp', cen=(0, 1.45)); pane(W, on(F, 170, 4.10, B), tvrect(1.28, .66), None, cen=(0, 4.02), bars='|')
    porch(W, F, dx, door, num, 'egg', acc, w=2.05, h=2.62, back=1.9, stud=15); W.add(F, lathe([(.34, 8.5), (.12, 8.85), (.05, 9.0), (.05, 10.3)], 'chrome', 10, smooth=40).move(D[0], D[1], 0)); orb(W, F, (D[0], D[1], 10.42), .15, 'neonteal'); W.add(F, *[box(1.3-.3*i, .04, .05, 'chrome').move(D[0], D[1], 9.2+.32*i) for i in range(3)])
    lx, ly = 4.22, -.75; W.bubble.append((F, cyl(.66, 6.3, 'glassblue', 18, smooth=60, ink=180, line=0).move(lx, ly, .12))); W.add(F, *[lathe([(.70, z), (.78, z+.05), (.78, z+.17), (.70, z+.22)], 'chrome', 18, smooth=30, ink=40).move(lx, ly, 0) for z in (-.05, 2.72, 5.05, 6.35)], lathe([(.74, 6.55), (.66, 6.95), (.36, 7.22), (0, 7.3)], trim, 18, smooth=40, ink=60).move(lx, ly, 0), cyl(.035, 6.3, 'chromedk', 6).move(lx, ly+.45, .1)); [vines(W, on(F, a, 3.95, B).sub(z=4.80), 1.7, i, .5, trough=False) for i, a in enumerate((-36, 12))]; W.anchor('lift', F, (lx, ly, .2)); W.ccyl(F, lx, ly, .72, 0, 7)
    body(W, F, 3.5, 0, 2.8); body(W, F, 4.1, 2.9, 5.1, B); body(W, F, 3.0, 5.3, 7.4, C)
# ------------------------------------------------------------------ 4: the planet
def planet_house(W, F, num, door, dx, trim='teal', acc='peach', wash=('sock', 'sock', 'sock')):
    R, zc = 3.35, 5.05; t = np.linspace(-1.22, 1.36, 17); cs = ['cream', 'cream', 'mustard', 'salmon', 'salmon', 'cream', 'cream', 'cream', trim, 'cream', 'cream', 'salmon', 'salmon', 'mustard', 'cream', trim]; W.add(F, hole(lat([(3.0, -.15), (2.95, .34), (2.62, .48), (2.36, 1.4), (2.30, 2.3)], [trim, trim, 'cream', 'cream']), dx, 'arch', h=2.6), lat([(R*math.cos(a), zc+R*math.sin(a)) for a in t], cs, 36, smooth=60, ink=60)); W.add(F, lat([(.78, zc+3.26), (.74, zc+3.55), (.3, zc+3.78), (0, zc+3.82)], trim, 16), cyl(.045, 1.0, 'chrome', 6).move(0, CY, zc+3.7)); W.anchor('atom2', F, (0, CY, zc+4.9))
    G = F.sub(0, CY, 0, zc); tilt = lambda q: q.rot('x', 7).rot('y', -9); W.add(G, tilt(lathe([(3.72, -.10), (4.35, -.12), (4.38, .10), (3.72, .10)], 'lav', 40, caps=(False, False), smooth=30, ink=34)), tilt(lathe([(3.74, .10), (3.72, -.10)], 'lavdk', 40, caps=(False, False), smooth=30, ink=60)), tilt(lathe([(4.52, -.12), (5.42, -.08), (5.46, 0), (5.42, .08), (4.52, .10), (4.50, 0), (4.52, -.12)], [acc, 'coral', 'coral', acc, acc, acc], 40, caps=(False, False), smooth=30, ink=34)))
    for i in range(8): a = i*TAU/8+.2; W.add(G, tilt(tube([(3.2*math.cos(a), 3.2*math.sin(a), 0), (4.6*math.cos(a), 4.6*math.sin(a), 0)], .07, 'chrome', 6, smooth=60, ink=180).set(line=0)))
    Rt = rotm('y', -9)@rotm('x', 7)
    for i in range(18): a = i*TAU/18; p = Rt@V(5.50*math.cos(a), 5.50*math.sin(a), 0); bulbs(W, G, [p], .06)
    for a, el, s in ((-33, 17, 'plant'), (3, 20, None), (38, 17, 'cat'), (-16, -17, None), (22, -17, 'jar'), (150, 15, None), (210, 15, None)): e = math.radians(el); pane(W, on(F, a, R*math.cos(e)), circ(.50 if el > 0 else .36, 16), s, cen=(0, zc+R*math.sin(e)), pitch=-el, fr='tealdk', bars='+' if el > 0 else '|')
    porch(W, F, dx, door, num, 'arch', trim, h=2.6, back=2.6); pane(W, on(F, 34, 2.40), circ(.42, 14), None, cen=(0, 1.35)); a, b = (.9, -5.1, zc-.62), (3.6, -3.95, zc-.42); laundry(W, F, [a, b], kinds=wash); W.add(F, tube([a, b], .02, 'black', 5, hull=.4).set(line=0), *[tube([p, (p[0]*.98, p[1]*.98, zc-.05+.25*(p is b)-.15*(p is a))], .02, 'black', 5, hull=.4).set(line=0) for p in (a, b)])
    W.anchor('moon', F, (0, CY, zc)); body(W, F, 2.7, 0, 2.4); body(W, F, 3.35, 2.4, 8.4); body(W, F, 5.0, zc-.3, zc+.3)
# ------------------------------------------------------------------ 5: the boomerang
def boomerang_house(W, F, num, door, dx, trim='teal', acc='mustard'):
    w, d, r = 9.0, 7.0, 1.7; W.add(F, hole(stack(w, d, r, [(.05, -.15), (.05, .42), (0, .5), (0, 3.2)], [acc, acc, 'cream'], seg=4).move(0, .3, 0), dx, 'octo'))
    def P(u, v): x = (u*2-1); a = abs(x); hd = 4.9*(1-.62*a**1.7); return (x*6.5, .1+2.0*a**1.8+(v*2-1)*hd, 3.42+2.5*a**2.1+.30*(1-(v*2-1)**2)*(1-a))
    W.add(F, slab(P, 26, 6, .30, trim, 'creamwarm', acc)); G = F.sub(-1.75, -3.24); o = tvrect(3.9, 1.72, 6, 5.); pane(W, G, o, None, cen=(0, 1.72), bars='3', out=.18, wide=.18); pane(W, F.sub(-4.5, .3, -90), circ(.55, 16), 'plant', cen=(0, 1.8)); pane(W, F.sub(4.5, .3, 90), circ(.55, 16), None, cen=(0, 1.8)); pane(W, F.sub(1, 3.8, 180), tvrect(1.4, .9), None, cen=(0, 1.8), bars='|')
    porch(W, F, dx, door, num, 'octo', acc, back=1.0, stud=13, y=-3.7)
    pl = np.array([(-.70, 0), (.70, 0), (1.05, 6.6), (.35, 8.3), (-1.05, 7.6)]); fin = front(pl, -.16, .16, 'coral', ink=40); fin = bevel(cut(fin, *[front(at(circ(q, 16), .05, z), -.6, .6, 'coraldk') for q, z in ((.40, 6.75), (.32, 5.75), (.25, 4.95))]), .025); W.add(F, fin.rot('z', 0).move(.05, -3.85, 0)); W.cbox(F, .05, -3.85, 1.7, .4, 0, 4)
    W.anchor('burst5', F, (.32, -4.05, 8.15)); bulbs(W, F, [(.05-.80-.32*(z/8)+.02, -4.04, z) for z in np.arange(.8, 7.4, .5)], .055)
    c = (1.3, 1.1); W.add(F, lat([(2.5, 3.3), (2.45, 6.1)], 'cream', 28, c), lat([(2.4, 6.02), (3.35, 6.18), (3.4, 6.34), (2.4, 6.72), (1.0, 7.0), (0, 7.05)], [trim, acc, trim, trim, trim], 32, c, caps=(False, False)), cyl(.05, 1.2, 'chrome', 6).move(c[0], c[1], 7.0)); W.anchor('dish5', F, (c[0]-1.2, c[1], 6.85))
    for i, a in enumerate((-62, -26, 10, 46, 150)): pane(W, on(F, a, 2.46, c), circ(.46, 16), (None, 'cat', None, 'lamp', None)[i], cen=(0, 5.15))
    orb(W, F, (c[0], c[1], 8.25), .13, 'neonamber'); W.lamp(F, (-1.6, -4.4, 3.0), 4.2, .5); W.lamp(F, (3.6, -4.2, 3.4), 4.2, .4); vines(W, F.sub(-1.75, -3.48, 0, .84), 3.6, 5, .55); W.cbox(F, 0, .3, w, d, 0, 3.4); body(W, F, 2.5, 3.4, 7, c); W.cbox(F, 0, .2, 7, 8, 3.2, 3.9)
    for sx in (-1, 1): W.add(F, tube([(sx*4.9, -2.2, 0), (sx*5.4, -1.2, 4.75)], .09, acc, 8, smooth=60).set(line=0), cyl(.24, .06, 'chrome', 10).move(sx*4.9, -2.2, 0)); W.ccyl(F, sx*4.95, -2.1, .16, 0, 3)
# ------------------------------------------------------------------ 6: the television
def telly_house(W, F, num, door, dx, trim='teal', acc='coral'):
    w, d, r = 8.6, 6.8, 1.6; W.add(F, hole(stack(w, d, r, [(.05, -.15), (.05, .42), (0, .5), (0, 2.75), (.22, 2.85), (.24, 3.08), (-.5, 3.22)], [trim, trim, 'cream', trim, trim, trim], seg=4).move(0, .3, 0), dx, 'arch', h=2.62)); pane(W, F.sub(-1.8, -3.12), circ(.60, 16), 'jar', cen=(0, 1.55)); pane(W, F.sub(-4.3, .3, -90), circ(.5, 16), None, cen=(0, 1.6)); pane(W, F.sub(4.3, .3, 90), circ(.5, 16), 'plant', cen=(0, 1.6)); porch(W, F, dx, door, num, 'arch', acc, h=2.62, back=1.2)
    W.add(F, *[tube([(sx*2.5, sy*1.5+.2, 3.95), (sx*3.05, sy*2.0+.2, 3.1)], .16, 'wood', 9, rs=[.22, .11], smooth=60).set(line=0) for sx in (-1, 1) for sy in (-1, 1)]); cw, ch, cd = 7.4, 4.2, 4.6; z0 = 3.85; o = at(tvrect(cw, ch, 7, 5.5), 0, z0+ch/2); y0 = -2.6
    W.add(F, loft([np.column_stack([(o[:, 0]*k), np.full(len(o), y), (o[:, 1]-z0-ch/2)*k+z0+ch/2]) for k, y in ((.90, y0+cd+.25), (1, y0+cd-.2), (1, y0+.14), (.965, y0))], acc, smooth=34, ink=40)); s = at(tvrect(4.7, 3.0, 7, 3.4), -.95, z0+ch/2); W.add(F, frame2(grow_(s+V(0, 9), .24)-V(0, 9), s, y0-.24, y0+.05, 'bone', smooth=34, ink=40), frame2(s, grow_(s+V(0, 9), -.14)-V(0, 9), y0-.16, y0+.05, 'framedk', smooth=34, ink=40)); W.anchor('bigscreen', F, (-.95, y0-.10, z0+ch/2), w=4.44, h=2.74)
    for i, z in enumerate((1.05, .02)): G = F.sub(2.62, y0, 0, z0+ch/2+z); W.add(G, cyl(.40, .14, 'gold', 18, .36).rot('x', 90), cyl(.30, .08, 'bone', 16).rot('x', 90).move(0, -.13, 0), box(.07, .06, .44, 'framedk').rot('y', 35+i*70).move(0, -.20, 0).move(-.14 if i == 0 else -.20, 0, -.18+.24*i))
    W.add(F, *[box(1.0, .05, .07, 'coraldk', hull=.4).move(2.62, y0-.02, z0+.62+.16*i) for i in range(5)]); W.add(F, lathe([(.75, z0+ch-.06), (.62, z0+ch+.3), (.2, z0+ch+.5), (0, z0+ch+.52)], 'bone', 16, smooth=50).move(.3, -.2, 0), *[tube([(.3, -.2, z0+ch+.35), (.3+x, -.2-.3*x/abs(x), z0+ch+3.1)], .05, 'chrome', 7, rs=[.055, .03], smooth=60).set(line=0) for x in (-2.0, 1.6)]); orb(W, F, (-1.7, .1, z0+ch+3.15), .14, 'neonpink'); orb(W, F, (1.9, -.5, z0+ch+3.15), .14, 'neonteal')
    W.lamp(F, (-.95, y0-1.6, z0+1.6), 5.5, .5); W.cbox(F, 0, .3, w, d, 0, 3.2); W.cbox(F, 0, -.2, cw, cd, 3.4, 8)
# ------------------------------------------------------------------ 7: the face
def robot_house(W, F, num, door, dx=0, trim='teal', acc='coral'):
    w, d, r = 8.4, 6.8, 1.9; W.add(F, hole(stack(w, d, r, [(.05, -.15), (.05, .42), (0, .5), (0, 2.95), (-.30, 3.15)], [trim, trim, 'cream', 'cream'], seg=4).move(0, .3, 0), dx, 'octo', 2.3, 2.70), stack(5.6, 4.4, 1.5, [(0, 3.1), (0, 3.65)], 'frame', seg=4).move(0, .3, 0)); porch(W, F, dx, door, num, 'octo', acc, w=2.3, h=2.70, back=1.1, stud=13); [pane(W, F.sub(x, -3.12), circ(.46, 16), s, cen=(0, 1.55)) for x, s in ((-2.75, 'plant'), (2.75, 'cat'))]
    hw, hd = 7.6, 5.8; z0 = 3.62; H = 4.3; W.add(F, stack(hw, hd, 1.8, [(-.35, z0), (0, z0+.35), (0, z0+H-.55), (-.30, z0+H-.1)], 'cream', seg=4).move(0, .2, 0), stack(hw, hd, 1.8, [(-.10, z0+H-.62), (.14, z0+H-.55), (.14, z0+H-.20), (-.35, z0+H+.22), (-1.4, z0+H+.62)], trim, seg=4).move(0, .2, 0)); y = -2.70; ze = z0+2.45
    for sx in (-1, 1):
        G = F.sub(sx*1.72, y, 0, ze); W.eye_ = pane(W, G, circ(1.02, 22), None, bars='', out=.26, wide=.24, fr='chromedk'); W.anchor('eye%s' % ('L' if sx < 0 else 'R'), G, (0, -.10, 0), win=W.eye_); W.add(G, slab(lambda u, v: ((u*2-1)*1.42, -.95*v+.05, 1.42+.12*sx*(u*2-1)*-1-.34*(u*2-1)**2-.28*v), 12, 3, .13, trim, 'tealdk', trim))
        W.add(F, *[q.rot('y', 90*sx).move(sx*(hw/2-.05), .2, ze-.25) for q in (cyl(1.0, .34, acc, 20, .92, smooth=30), cyl(.62, .56, 'chrome', 18, .52, smooth=30), cyl(.22, .80, 'gold', 12, smooth=30))]); W.add(F, front(at(circ(.36, 16), sx*2.72, z0+1.02), y-.06, y+.08, 'salmon', smooth=30, line=.8)); W.add(F, tube([(sx*(hw/2+.35), .2, ze+.6), (sx*(hw/2+.55), .2, ze+3.1)], .05, 'chrome', 7, smooth=60).set(line=0)); orb(W, F, (sx*(hw/2+.56), .2, ze+3.2), .15, 'neonamber')
    W.add(F, *[box(2.3, .06, .10, 'framedk', hull=.5).move(0, y-.02, z0+.52+.24*i) for i in range(3)], bevel(box(2.7, .10, 1.0, 'chrome'), .04).move(0, y+.03, z0+.40), front(np.array([(-.22, 0), (.22, 0), (0, .52)]), y-.28, y+.05, acc, ink=30).move(0, 0, ze-.65)); W.add(F, lathe([(.62, z0+H+.55), (.5, z0+H+.85), (.12, z0+H+1.0), (.06, z0+H+2.3)], 'chrome', 14, smooth=40).move(0, .2, 0)); W.anchor('atom3', F, (0, .2, z0+H+2.6))
    a = [(-3.95, .2, ze-.25), (-5.2, -1.6, ze-1.1), (-4.35, -4.2, ze-.6)]; W.add(F, tube(crom(a, 7), .12, 'chromedk', 8, smooth=70, ink=180).set(line=0), gball(.22, acc, 11, 8).move(*a[1]), gball(.20, acc, 11, 8).move(*a[2]), *[tube(bez([a[2], V(*a[2])+V(x, -.35, .05), V(*a[2])+V(x*.5, -.5, -.22)], 5), .05, 'chrome', 6, smooth=60, ink=180).set(line=0) for x in (-.3, .3)]); p, q = (-4.35, -4.65, ze-.85), (-2.9, -3.0, ze-1.75); W.add(F, tube([p, q], .022, 'black', 5, hull=.4).set(line=0)); laundry(W, F, [p, q], kinds=('four', 'long')); W.cbox(F, 0, .3, w, d, 0, 3.4); W.cbox(F, 0, .2, hw+.8, hd, 3.6, 8)
# ------------------------------------------------------------------ 8: the needle
def needle_house(W, F, num, door, dx, trim='teal', acc='doororange'):
    W.add(F, hole(lat([(3.42, -.15), (3.38, .36), (3.25, .48), (3.22, 2.62)], [acc, acc, 'cream']), dx, 'arch', h=2.55), lat([(3.16, 2.60), (3.85, 2.74), (3.9, 2.92), (3.7, 3.06), (1.2, 3.7), (.95, 3.75)], trim, 34, caps=(False, False)), lat([(.82, 3.6), (.70, 5.2), (.70, 8.4), (1.1, 9.3)], 'stoneblue', 18, caps=(False, False), smooth=40)); [W.add(F, lat([(.72, z), (.86, z+.06), (.86, z+.20), (.72, z+.26)], 'chrome', 18, caps=(False, False))) for z in (4.6, 5.9, 7.2)]
    for a in (62, 180, -62): P = crom([(4.60, 0), (3.75, 2.6), (2.75, 5.0), (2.25, 6.9), (2.45, 8.4), (3.3, 9.6)], 5); G = on(F, a, 0); W.add(G, sweep([(0, -r_, z) for r_, z in P], rrect(.42, .26, .08, 1), 'cream', up=(1, 0, 0), smooth=30, ink=40), box(.7, .5, .22, 'chrome').move(0, -4.55, -.02)); W.cbox(G, 0, -4.3, .5, .6, 0, 2.5)
    W.add(F, lat([(1.0, 9.1), (3.2, 9.45), (4.25, 9.95)], 'tealdk', 36, caps=(False, False)), lat([(4.22, 9.92), (4.46, 10.05), (4.36, 10.24), (3.95, 10.26)], acc, 36, caps=(False, False)), lat([(3.92, 10.22), (3.72, 11.1)], 'cream', 34, caps=(False, False)), lat([(3.70, 11.04), (4.12, 11.10), (4.05, 11.28), (2.7, 11.85), (1.2, 12.2), (.5, 12.35), (.12, 13.4), (.05, 14.2)], trim, 34, caps=(False, False))); orb(W, F, (0, CY, 14.35), .17, 'neonpink'); under(W, F, 3.72, 9.62, 12)
    for i, a in enumerate(range(0, 360, 36)): pane(W, on(F, a, 3.86), tvrect(1.35, .58, k=3.4), (None, 'plant', None, 'lamp')[i % 4], cen=(0, 10.66), bars='|' if i % 2 else '')
    porch(W, F, dx, door, num, 'arch', acc, h=2.55, back=2.0); pane(W, on(F, -24, 3.22), circ(.54, 16), 'lamp', cen=(0, 1.5)); pane(W, on(F, 95, 3.22), circ(.4, 16), None, cen=(0, 1.5)); body(W, F, 3.3, 0, 3.1); body(W, F, .9, 3, 9.4); W.anchor('pad%d' % num, F, (0, CY, 11.5))
# ------------------------------------------------------------------ a carport, and the thing it is showing off
def hovercar(c='doorred', ck='reddk'):
    """chrome, fins, nowhere to be. nose towards -y; floats at z = 0"""
    k = lambda w, y0, y1, z, r: np.column_stack([rrect(w, y1-y0, r, 5)+V(0, (y0+y1)/2), np.full(len(rrect(w, y1-y0, r, 5)), z)]); q = [loft([k(1.35, -1.9, 1.8, .30, .60), k(1.86, -2.25, 2.1, .44, .85), k(2.0, -2.38, 2.2, .62, .92), k(1.94, -2.3, 2.16, .78, .88), k(1.66, -2.0, 1.95, .90, .72)], [ck, 'chrome', c, c], smooth=40, ink=60), loft([k(1.50, -.75, 1.15, .88, .55), k(1.18, -.40, .80, 1.24, .45), k(.8, -.15, .5, 1.34, .32)], ['glassblue', c], smooth=40, ink=60)]
    q += [torus(.40, .05, 'neonteal', 18, 6, glow=1, hull=.3).move(0, y, .27).set(line=0) for y in (-1.1, 1.1)]+[ball(.13, 'lampglow', 10, 8, sq=(1, .6, .8), glow=1).move(sx*.62, -2.12, .64).set(line=0) for sx in (-1, 1)]+[torus(.15, .03, 'chrome', 14, 6).rot('x', 78).move(sx*.62, -2.13, .64) for sx in (-1, 1)]
    for sx in (-1, 1): q += [bevel(front(np.array([(.7, .74), (2.1, .70), (2.62, 1.34), (2.42, 1.38), (1.9, 1.02), (.9, .90)]), -.05, .05, c), .02).rot('z', 90).move(sx*.80, 0, 0), *[lathe([(.07, 0), (.06, .10), (0, .16)], 'neonamber', 9, glow=1).rot('x', -90).move(sx*.80, 2.42, z).set(line=0) for z in (.98, 1.14)], tube([(sx*1.0, -1.5, .70), (sx*1.02, 0, .72), (sx*.98, 1.7, .74)], .022, 'chrome', 5, hull=.4)]
    return q+[tube([(-.75, -2.22, .50), (0, -2.44, .50), (.75, -2.22, .50)], .06, 'chrome', 8), tube([(0, -2.3, .82), (0, -1.6, .96)], .03, 'chrome', 6)]
def carport(W, F, trim='teal', acc='coral'):
    P = lambda u, v: ((u*2-1)*2.7, (v*2-1)*3.1, 2.72+.34*(v*2-1)*-1+.34*(u*2-1)**2); W.add(F, slab(P, 8, 5, .22, trim, 'creamwarm', acc), stack(5.2, .5, .2, [(0, 0), (0, 2.5)], 'cream', seg=2).move(0, 2.7, 0), box(4.9, 5.8, .06, 'curb').move(0, 0, -.03)); W.cbox(F, 0, 2.7, 5.2, .5, 0, 2.7)
    for sx in (-1, 1): W.add(F, tube([(sx*2.45, -2.5, 0), (sx*2.15, -2.35, 3.0)], .09, acc, 8, smooth=60).set(line=0), cyl(.2, .06, 'chrome', 10).move(sx*2.45, -2.5, 0)); W.ccyl(F, sx*2.4, -2.45, .16, 0, 2.8); under_ = [(sx*1.3, y, 2.62) for y in (-1.2, 1.0)]; W.add(F, *[cyl(.16, .05, 'lampglow', 12, glow=1).move(x, y, z-.03).set(line=0) for x, y, z in under_])
    W.lamp(F, (0, -.6, 2.3), 5.0, .9); W.anchor('hovercar', F, (0, -.35, 0)); W.cbox(F, 0, -.35, 2.0, 4.6, 0, 1.3); W.add(F, *[bevel(box(.5, .4, h, c), .03).move(x, 2.2, 0) for x, h, c in ((-2.0, .5, 'wood'), (1.9, .7, 'aqua'))])
HOMES = dict(saucer=saucer_house, rocket=rocket_house, pebble=pebble_house, planet=planet_house, boomerang=boomerang_house, telly=telly_house, robot=robot_house, needle=needle_house)

if __name__ == '__main__':
    import os
    g = GLB(); D = dict(saucer=('doorred', -2.15), rocket=('doorpink', -1.9), pebble=('dooryellow', 2.1), planet=('doorgreen', -1.9), boomerang=('doorblue', 1.9), telly=('doorteal', 1.9), robot=('doorpurple', 0), needle=('doororange', 1.9))
    for i, (n, f) in enumerate(HOMES.items()):
        W = World(); f(W, I, i+1, *D[n]); W.static.add(*[q for q in W.win.parts], *[q for _, q in W.bubble if 0]); W.static.build(1.6); g.add(n, W.static); print(n, len(W.static.P), 'tris', len(W.static.L), 'lines', W.nwin, 'windows')
    g.save(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'public', 'assets', '_homes.glb'))
