"""What grows here. Nothing on the station ever grew up outdoors, so all of it has been signed for, potted, watered through a pipe and given a number, and it has
gone on being peculiar regardless. Four kinds of tree, one way of planting them, and a garden each for the people who wanted one.
Few shapes, and each one meant: a tree ought to be something you could draw from memory on the back of a school book."""
import math, random
import numpy as np
from shapely.geometry import LineString, Polygon
from props import *
from flora import grow
from kit import ball as gball, crom, bez, tube, lathe, loft, fix_out, ring, sweep, plate, rrect, bevel, box, cyl, circ

TAU = 2*math.pi
SOFT = dict(smooth=80, ink=180)
def sm(q, **k): return q.set(line=0, **k)

# ------------------------------------------------------------------ parts of a plant
def pad(R, H, c='leafy', dk=None, seed=0, n=5, seg=0, dip=.17, deep=.105):
    """one cushion of leaves: a lobed edge, a soft top, and a hollow underneath where the shade lives. Round enough that nobody can count the corners"""
    r = random.Random(seed*13+n); seg = seg or int(np.clip(26+R*17, 30, 60)); a = np.arange(seg)/seg*TAU; p1, p2 = r.uniform(0, TAU), r.uniform(0, TAU); lob = deep*np.cos(n*a+p1)+deep*.45*np.cos((n+2)*a+p2)
    P = [(.06, .03, 0), (.40, -dip*.42, .3), (.70, -dip*.92, .72), (.87, -dip*.86, .93), (.975, -dip*.16, 1.), (1.022, .15, 1.), (1.01, .325, .985), (.955, .505, .92), (.85, .68, .80), (.69, .83, .62), (.48, .935, .42), (.25, .987, .2), (.02, 1., 0)]; dk = dk or c
    return sm(fix_out(loft([np.column_stack([R*f*(1+lob*k)*np.cos(a), R*f*(1+lob*k)*np.sin(a), H*(z+.55*lob*k*max(0., min(1., (z+dip)*3)))]) for f, z, k in P], [dk]*3+[c]*(len(P)-4), **SOFT)))
def paddle(p, out, up, l, w, c, th=.10, droop=.16, n=11, m=6):
    """one round leaf, held out by its end"""
    o = V(*out)/np.linalg.norm(out); u = V(*up)-o*(V(*up)@o); u /= np.linalg.norm(u); s = np.cross(u, o); q = gball(1, c, n, m); P = q.P.copy(); x = P[..., 0]*.5+.5; z = P[..., 2]*th*w-droop*l*x*x
    q.P = V(*p)+x[..., None]*l*o+(P[..., 1]*w*.5*(1-.28*x))[..., None]*s+z[..., None]*u; q.smooth, q.ink = 80, 180; return sm(fix_out(q))
def blade(l, b, c, w=.09, n=7, th=.32):
    """one long leaf, or one long blade of grass, depending who's asking"""
    t = np.linspace(0, 1, n); P = np.stack([b*t**1.7, 0*t, l*np.sin(t*math.pi*.56)/math.sin(math.pi*.56)*(1-.10*b/l*t)], 1); W_ = w*np.sin(np.clip(t*.86+.14, 0, 1)*math.pi)**.75+.004; R = []
    for i in range(n): d = P[min(i+1, n-1)]-P[max(i-1, 0)]; d /= np.linalg.norm(d); u = np.cross(d, V(0, 1, 0)); u /= np.linalg.norm(u); a = np.arange(6)/6*TAU; R.append(P[i]+np.outer(np.cos(a)*W_[i], V(0, 1, 0))+np.outer(np.sin(a)*W_[i]*th, u))
    return sm(fix_out(loft(np.array(R), c, **SOFT)))
def limb(path, r0, r1, c, n=10, flare=1.): m = len(path); t = np.linspace(0, 1, m); return sm(tube(path, r0, c, n, rs=(r0+(r1-r0)*t**.8)*np.interp(t, [0, .10, .24], [flare, 1+(flare-1)*.28, 1]), **SOFT))
def toes(r, c, seed=0, n=4, l=2.6):
    """a tree standing on carpet has to hold on with something"""
    q = random.Random(seed); P = bez([(r*.10, 0, r*4.6), (r*.60, 0, r*2.3), (r*1.30, 0, r*.66), (r*l, 0, -.06)], 10); rs = np.interp(np.linspace(0, 1, len(P)), [0, .34, .62, 1], [.16, .52, .44, .15])*r; return [sm(tube(P, r, c, 10, rs=rs, **SOFT)).rot('z', 360/n*i+q.uniform(-16, 16)) for i in range(n)]
def put(W, F, qs, z0=.6, h=4., k=.10):
    """all of it goes in at once, and the higher parts of it are never quite still"""
    b = F.pt(0, 0, 0)[2]; W.add(F, *[grow(q, b+z0, h, k) for q in flat(qs)])

# ------------------------------------------------------------------ the four of them
def cushiontree(W, F, h=5., seed=1, c=('leafy', 'leafylt', 'leafydk'), arms=3, bark='barka', k=1., lean=.22, wide=1.):
    """the ordinary one. Every branch goes off to be by itself, and takes its own bit of shade along"""
    r = random.Random(seed); a0 = r.uniform(0, 360); d = lambda a: V(math.cos(math.radians(a)), math.sin(math.radians(a)), 0); L = d(a0)*lean*h*.30; r0 = .046*h*k
    S = crom([V(0, 0, -.15), L*.55+V(0, 0, h*.17), -L*.30+V(0, 0, h*.38), L*.45+V(0, 0, h*.60), L+V(0, 0, h*.80)], 7); q = [limb(S, r0, r0*.46, bark, 16, 1.5), *toes(r0*1.25, bark, seed)]
    q += [pad(h*.285*wide, h*.185, c[0], c[0], seed, 6).move(*(L+V(0, 0, h*.775))), pad(h*.150*wide, h*.115, c[1], c[1], seed+1, 4).move(*(L+d(a0+200)*h*.07+V(0, 0, h*.90)))]
    for i in range(arms):
        a = a0+150+i*137+r.uniform(-14, 14); f = (.40, .54, .47, .62)[i % 4]; p = S[int(f/.80*(len(S)-1))]; l = h*(.30, .235, .27, .19)[i % 4]*wide*r.uniform(.94, 1.06); e = p+d(a)*l+V(0, 0, l*.52); R = h*(.185, .150, .165, .125)[i % 4]*wide
        q += [limb(bez([p, p+d(a)*l*.55-V(0, 0, l*.03), p+d(a)*l*.95+V(0, 0, l*.12), e+V(0, 0, R*.12)], 8), r0*.52, r0*.24, bark, 10), pad(R, R*.66, c[i % 2], c[i % 2], seed+i+3, 5).move(*e)]
        if i == 0: q.append(pad(R*.55, R*.40, c[1], c[1], seed+9, 4).move(*(e+d(a+70)*R*.28+V(0, 0, R*.42))))
    put(W, F, q, h*.25, h*.8, .11); return h
def lanterntree(W, F, h=5.4, seed=2, c=('alienb', 'alienblt', 'alienbdk'), bark='barka', lean=.5, lit='glowbud', ends=2.35, face_=0.):
    """it leans over to see who's there. They were going to be told to stop putting bulbs in it, until somebody noticed nobody had"""
    r = random.Random(seed); d = V(math.cos(math.radians(face_)), math.sin(math.radians(face_)), 0); L = d*lean*h*.42; r0 = .034*h; S = crom([V(0, 0, -.15), -L*.16+V(0, 0, h*.22), L*.05+V(0, 0, h*.50), L*.55+V(0, 0, h*.72), L+V(0, 0, h*.84)], 7); q = [limb(S, r0, r0*.50, bark, 14, 1.8), *toes(r0*1.3, bark, seed, 5)]
    R = h*.30; T = L+V(0, 0, h*.83); n = 9; seg = 90; a = np.arange(seg)/seg*TAU; s = np.cos(n*a); P = [(.05, .06, 0), (.52, -.02, .1), (.86, -.17, .7), (1.0, -.27, 1), (1.045, -.22, 1), (1.0, -.06, .6), (.86, .14, .25), (.62, .30, .08), (.34, .39, 0), (.02, .42, 0)]
    q.append(sm(fix_out(loft([np.column_stack([R*f*(1+.045*s*k)*np.cos(a), R*f*(1+.045*s*k)*np.sin(a), R*(z-.055*s*k)]) for f, z, k in P], [c[1], c[1], c[1], c[1]]+[c[0]]*5, **SOFT)).move(*T)))
    q.append(sm(lathe([(R*.10, R*.40), (R*.42, R*.50), (R*.44, R*.55), (R*.30, R*.70), (R*.02, R*.76)], c[1], 28, **SOFT)).move(*T)); G = []
    for i in range(n):
        t = (i+.5)/n*TAU; p = T+V(math.cos(t), math.sin(t), 0)*R*.93-V(0, 0, R*.20); z1 = max(ends, p[2]-h*r.uniform(.12, .34)); m = (p[2]-z1); b = V(math.cos(t+1.4), math.sin(t+1.4), 0)*m*.12; Q = bez([p, p-V(0, 0, m*.35)+b, p-V(0, 0, m*.7)-b, V(p[0], p[1], z1)], 7); q.append(limb(Q, .024, .013, c[2], 6)); e = Q[-1]; k = r.uniform(.055, .085); G.append(sm(gball(k, lit, 12, 9, glow=1, hull=.5)).move(*(e-V(0, 0, k*.6))))
        if i % 3 == 0: W.glowat(F, tuple(e-V(0, 0, k*.6)), .62, 'halo', '#8fe8d0')
    b0 = F.pt(0, 0, 0)[2]; W.add(F, *[grow(x, b0+h*.3, h*.8, .10) for x in q]); W.add(F, *[grow(x, b0+h*.3, h*.55, .16) for x in G]); W.disc(F, L[0], L[1], .035, R*1.5, .20, 'felt', light='#9fe6d6'); return L
def curltree(W, F, h=5., seed=3, c=('leafylt', 'leafy', 'leafydk'), bark='barka', turns=1.30, tip='glowseed'):
    """it started to go up and then thought of something"""
    r0 = .042*h; C = V(h*.17, 0, h*.70); th = np.linspace(math.pi*1.02, math.pi*1.02-turns*TAU, 40); R = np.interp(np.linspace(0, 1, 40)**.85, [0, 1], [h*.245, h*.045]); sp = np.stack([C[0]+R*np.cos(th), 0*th, C[2]+R*np.sin(th)], 1); lo = bez([V(h*.02, 0, -.15), V(h*.05, 0, h*.22), V(sp[0][0]-h*.012, 0, h*.44), sp[0]], 12); S = np.concatenate([lo[:-1], sp]); m = len(S); t = np.linspace(0, 1, m)
    q = [sm(tube(S, r0, bark, 14, rs=np.interp(t, [0, .05, .16, .5, 1], [1.9, 1.25, 1., .62, .24])*r0, **SOFT)), *[x.move(h*.02, 0, 0) for x in toes(r0*1.15, bark, seed)]]
    i0 = int(m*.30); idx = np.linspace(i0, int(m*.93), 13).astype(int)
    for j, i in enumerate(idx):
        T = S[min(i+1, m-1)]-S[i-1]; T /= np.linalg.norm(T); o = V(-T[2], 0, T[0]); u = j/12; l = h*(.170-.112*u); rr = np.interp(t[i], [0, .05, .16, .5, 1], [1.9, 1.25, 1., .62, .24])*r0
        for s in (-1, 1): q.append(paddle(S[i]+o*rr*.5+V(0, s*rr*.5, 0), o*.95+V(0, s*.80, 0)+T*.35, o*.6-V(0, s*.8, 0)+T*.1, l, l*.62, c[(j+(s > 0)) % 2]))
    q.append(sm(gball(h*.030, tip, 14, 10, glow=1, hull=.6)).move(*S[-1])); W.glowat(F, tuple(S[-1]), .7, 'halo', '#ffd9a0'); put(W, F, q, h*.3, h*.8, .09); return h
def bottletree(W, F, h=3.9, seed=4, c=('aliene', 'alienelt', 'alienedk'), bark='barkb', fruit='aliend'):
    """keeps its own water in case nobody else does"""
    k = h/3.9; r = random.Random(seed); P = [(.50, -.06), (.62, .04), (.80, .24), (.875, .52), (.84, .82), (.70, 1.12), (.50, 1.40), (.355, 1.68), (.29, 1.96), (.30, 2.14), (.335, 2.24), (.28, 2.34), (.02, 2.38)]; q = [sm(lathe(crom([(a, 0, z) for a, z in P], 3)[:, [0, 2]]*k, bark, 26, **SOFT))]
    for z, a in ((.98, .79), (1.28, .605), (1.56, .43)): q.append(sm(lathe([(a*k-.035, z*k-.035), (a*k+.020, z*k), (a*k-.035, z*k+.035)], 'barka', 26, caps=(False, False), **SOFT)))
    for i in range(11): u = i % 3; q.append(blade((1.62, 1.15, .62)[u]*k*r.uniform(.92, 1.08), (.62, 1.20, 1.45)[u]*k, c[i % 2], (.215, .205, .190)[u]*k, 8, .22).rot('z', i*137.5+r.uniform(-8, 8)).move(0, 0, 2.28*k))
    for i in range(3): a = i*120+40; q.append(sm(gball(.115*k, fruit, 14, 10, sq=(1*.115*k, .115*k, .135*k))).move(.36*k*math.cos(math.radians(a)), .36*k*math.sin(math.radians(a)), 2.12*k))
    put(W, F, q, 1.8*k, 2.2*k, .13); return h

# ------------------------------------------------------------------ what they're put in
def rimmed(poly, n):
    """evenly spaced points round a shape, and which way is out at each"""
    e = Polygon(poly.exterior).exterior; e = e if e.is_ccw else LineString(list(e.coords)[::-1]); P = np.array([e.interpolate(i/n, normalized=True).coords[0] for i in range(n)])[:, :2]; t = np.roll(P, -1, 0)-np.roll(P, 1, 0); t /= np.linalg.norm(t, axis=1, keepdims=True); return P, np.column_stack([t[:, 1], -t[:, 0]])
def tray(W, F, poly, h=.36, c='craft', n=60, soil='soil', solid=True):
    """what the station does instead of ground: a tray with a rubber foot, a rolled edge and somebody's name on the paperwork"""
    P, o = rimmed(poly, n); R = lambda d, z: np.column_stack([P+o*d, np.full(n, z)]); k = dict(smooth=50, ink=70)
    W.add(F, sm(fix_out(loft([R(-.09, -.03), R(-.06, .02), R(-.06, .075)], 'rubber', caps=(False, False), **k))), sm(loft([R(-.075, .07), R(-.02, .085), R(.015, .13), R(.03, h*.55), R(.03, h-.085)], c, caps=(False, False), **k)), sm(loft([R(.03, h-.085), R(.052, h-.06), R(.058, h-.025), R(.035, h), R(-.03, h+.004), R(-.062, h-.018), R(-.068, h-.11)], 'trim', caps=(False, False), **k)))
    W.add(F, sm(loft([R(-.06, h-.085), R(-.24, h-.055), R(-.42, h-.04)], soil, caps=(False, True), **SOFT)) if poly.buffer(-.44).area > .02 else plate(poly.buffer(-.055), h-.10, h-.07, soil, ink=180, line=0))
    if solid: g = poly.buffer(.05).simplify(.06); [W.col(F, list(q.exterior.coords)[:-1], 0, h+.02, 'low') for q in ([g] if g.convex_hull.area-g.area < .05 else hulls(g))]
def hulls(g, k=5):
    """a bent shape, as a few straight ones"""
    b = g.minimum_rotated_rectangle; c = np.array(b.exterior.coords); a, u = c[0], c[1]-c[0]; v = c[2]-c[1]; (u, v) = (u, v) if np.linalg.norm(u) > np.linalg.norm(v) else (v, u); o = c[:4].mean(0)-u/2-v/2; out = []
    for i in range(k):
        s = g.intersection(Polygon([o+u*i/k, o+u*(i+1)/k, o+u*(i+1)/k+v, o+u*i/k+v]))
        for q in (s.geoms if hasattr(s, 'geoms') else [s]):
            if q.area > .01: out.append(Polygon(q.convex_hull))
    return [q if q.exterior.is_ccw else Polygon(list(q.exterior.coords)[::-1]) for q in out]
def tub(W, F, r=1.1, h=.40, c='craft', seat=None, sc='enam'):
    """a round one. If you leave a bit of edge free, somebody will sit on it, so it may as well be a seat"""
    tray(W, F, Polygon(circ(r, 40)), h, c, 40, solid=False); W.ccyl(F, 0, 0, r+.05, 0, h+.02, 'low')
    if seat:
        a0, a1 = map(math.radians, seat); n = max(6, int((a1-a0)*8)); t = np.linspace(a0, a1, n); m = r+.30; sec = np.array(rrect(.44, .085, .04, 4)); q = sweep(np.stack([m*np.cos(t), m*np.sin(t), np.full(n, h+.015)], 1), sec, sc, smooth=50, ink=70); W.add(F, sm(q))
        for x in (a0, a1): W.add(F, sm(cyl(.22, .085, sc, 20, bev=.03)).move(m*math.cos(x), m*math.sin(x), h-.0275))
        for x in np.linspace(a0+.12, a1-.12, 3): W.add(F, sm(tube(bez([(r+.0, 0, h*.42), (r+.18, 0, h*.44), (r+.32, 0, h*.62), (r+.33, 0, h-.02)], 6), .034, 'trimdk', 8, **SOFT)).rot('z', math.degrees(x)))
        W.pool(F, [[((r+q)*math.cos(x), (r+q)*math.sin(x), .03) for x in t] for q in (.08, .30, .62)], np.array([.30, .26, 0]), 'felt', light='#ffe2b4'); W.add(F, sm(tube(np.stack([(r+.10)*np.cos(t), (r+.10)*np.sin(t), np.full(n, h-.05)], 1), .016, 'glowwarm', 6, glow=1, hull=0)))
        for i in range(n-1): g = lambda x, d: ((r+d)*math.cos(x), (r+d)*math.sin(x)); W.col(F, [g(t[i], .02), g(t[i], .54), g(t[i+1], .54), g(t[i+1], .02)][::-1], 0, h+.05, 'low')
def tag(W, F, c='enamc'):
    """everything on this station that's alive has a number, except the people, who have several"""
    W.add(F, sm(tube(bez([(0, 0, -.05), (0, 0, .30), (0, .05, .42), (0, .02, .50)], 6), .011, 'trimdk', 6, **SOFT)), sm(bevel(box(.20, .016, .13, c), .006, 1)).rot('x', -16).move(0, .0, .47), *[box(w, .004, .012, 'ink', hull=0, line=0).rot('x', -16).move(x, -.012, z) for w, x, z in ((.11, -.02, .565), (.13, -.01, .540), (.06, -.045, .515))])

# ------------------------------------------------------------------ smaller things
def clump(W, F, s=1., seed=0, c=('tuft', 'tuftlt', 'tuft'), n=9, l=.36, w=.030):
    """where the mower can't get"""
    r = random.Random(seed); put(W, F, [blade(l*s*r.uniform(.50, 1.1), l*s*r.uniform(.25, .95), c[i % len(c)], w*s, 5, .30).rot('z', i*137.5+r.uniform(-20, 20)).move(r.uniform(-.07, .07)*s, r.uniform(-.07, .07)*s, -.02) for i in range(n)], .02, l*s, .30)
def couple(W, F, s=1., c=('leafy', 'leafylt'), tip='petal'):
    """there used to be a pot each"""
    q = []
    for k in (1, -1):
        P = crom([V(k*x*s, y*k*s, z*s) for x, y, z in ((.05, 0, -.04), (.26, .02, .34), (.47, .03, .82), (.45, .03, 1.18), (.24, .02, 1.33), (.05, 0, 1.18), (.055, 0, 1.02), (.15, 0, 1.02))], 6); m = len(P); t = np.linspace(0, 1, m); q.append(sm(tube(P, .040*s, c[0], 9, rs=np.interp(t, [0, .5, 1], [1.15, .85, .5])*.040*s, **SOFT))); q.append(sm(gball(.062*s, tip, 12, 9)).move(*P[-1]))
        for i in (7, 13, 19, 25, 30): T = P[i+1]-P[i-1]; T /= np.linalg.norm(T); o = V(T[2], 0, -T[0])*k; q.append(paddle(P[i]+o*.02*s, o+T*.45+V(0, -.12, 0), V(0, -1, 0), .27*s*(1.12-t[i]*.45), .185*s, c[(i+(k > 0)) % 2], .12, .10, 10, 6))
    put(W, F, q, .1, 1.3*s, .10)
def lettuce(W, F, s=1., c=('alienelt', 'aliene'), seed=0): r = random.Random(seed); put(W, F, [paddle((0, 0, .02), (math.cos(a), math.sin(a), e), (-math.cos(a)*e, -math.sin(a)*e, 1), l*s, l*s*.95, c[i % 2], .10, .10, 9, 5) for i, (a, e, l) in enumerate([(j*2.399+r.random()*.2, .30+.22*(j // 3), .21-.022*(j // 3)) for j in range(8)])], .05, .4*s, .06)
def globes(W, F, s=1., c='enam', seed=0, n=4, leaf='leafy'):
    """round, red, and nothing whatever to do with tomatoes"""
    r = random.Random(seed); q = []
    for i in range(n): a = i*137.5+r.uniform(-20, 20); h = s*r.uniform(.42, .72); d = V(math.cos(math.radians(a)), math.sin(math.radians(a)), 0)*s*.15; q += [limb(bez([(0, 0, -.02), d*.3+V(0, 0, h*.7), d*.8+V(0, 0, h*1.02), d*1.5+V(0, 0, h*.86)], 7), .017*s, .010*s, 'stalk', 6), sm(gball(s*.072, c, 12, 9)).move(*(d*1.5+V(0, 0, h*.86-.06*s))), paddle(d*.35+V(0, 0, h*.45), d*2+V(0, 0, .12), (0, 0, 1), .22*s, .13*s, leaf, .10, .2, 8, 4)]
    put(W, F, q, .05, .8*s, .16)
def goblet(W, F, s=1., c=('alienclt', 'alienc', 'glowseed'), seed=0, tilt=8.):
    """opens when it thinks you've gone"""
    r = random.Random(seed); h = s*r.uniform(.46, .66); q = [limb(bez([(0, 0, -.02), (.02*s, 0, h*.4), (.05*s, 0, h*.8), (.04*s, 0, h)], 6), .022*s, .016*s, 'stalk', 7), sm(lathe([(.012, 0), (.075, .03), (.105, .10), (.088, .17), (.115, .225), (.102, .225), (.070, .16), (.012, .06)], [c[0]]*4+[c[1]]*3, 20, **SOFT)).scale(s).rot('y', tilt).move(.04*s, 0, h-.01), sm(gball(.028*s, c[2], 9, 7, glow=1, hull=0)).move(.055*s, 0, h+.12*s), *[blade(.34*s, .20*s, 'leafy', .055*s, 6, .24).rot('z', a) for a in (30, 165, 280)]]; put(W, F, [x.rot('z', r.uniform(0, 360)) if False else x for x in q], .05, .8*s, .18)
def hood(W, F, L, h=.36, top=1.02, c='trim'):
    """it isn't sunny here, so somebody has to do it. A bar on two legs with the sun in it"""
    P = crom([(-L/2, 0, h-.03), (-L/2+.02, 0, top*.72), (-L/2+.22, 0, top), (0, 0, top+.05), (L/2-.22, 0, top), (L/2-.02, 0, top*.72), (L/2, 0, h-.03)], 5); W.add(F, sm(tube(P, .030, c, 9, **SOFT))); m = [p for p in P if abs(p[0]) < L/2-.24]; W.add(F, sm(sweep(np.array(m)-V(0, 0, .045), np.array(rrect(.085, .035, .015, 2)), 'trimdk', smooth=40, ink=60)), sm(sweep(np.array(m)-V(0, 0, .067), np.array(rrect(.055, .014, .006, 1)), 'glowcool', glow=1, hull=0)))
def beans(W, F, seed=0, h=1.5):
    """three canes, one string, and a great deal of optimism"""
    r = random.Random(seed); T = V(0, 0, h); q = [sm(tube([(x, y, -.05), (x*.06, y*.06, h+.05)], .013, 'trimdk', 6, **SOFT)) for x, y in ((.26, 0), (-.13, .22), (-.13, -.22))]; W.add(F, *q); t = np.linspace(0, 1, 73); P = np.stack([(.27*(1-t)+.03)*np.cos(t*3.2*TAU), (.27*(1-t)+.03)*np.sin(t*3.2*TAU), t*h*.98], 1); g = [limb(P, .014, .008, 'stalk', 5)]
    for i in range(8, 71, 6): o = P[i]*V(1, 1, 0); g.append(paddle(P[i], o/np.linalg.norm(o)+V(0, 0, .3), (0, 0, 1), .15*(1.2-t[i]*.5), .11, ('leafylt', 'leafy')[i % 4 == 0], .1, .25, 8, 5))
    for i in (17, 35, 50): g.append(limb(bez([P[i], P[i]*V(1.2, 1.2, 1)-V(0, 0, .08), P[i]*V(1.25, 1.25, 1)-V(0, 0, .2)], 5), .020, .012, 'alienelt', 7))
    put(W, F, g, .1, h, .08)
