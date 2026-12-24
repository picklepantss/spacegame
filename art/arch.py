"""Apartment pods and the pizza restaurant."""
from scene import *
from kit import _quads as _q

def rr(w, d, r, o, seg=3): return rrect(w+2*o, d+2*o, max(r+o, .05), seg)
def stack(w, d, r, prof, cols, seg=3, **k): return loft([ring(rr(w, d, r, o, seg), z) for o, z in prof], cols, smooth=k.pop('smooth', 14), ink=k.pop('ink', 36), **k)

SHAPES = {   # little silhouettes behind lit windows
    'plant': [[(-.16, 0), (.16, 0), (.12, .2), (-.12, .2)], [(-.03, .2), (.03, .2), (.05, .5), (.2, .62), (.18, .7), (.03, .58), (0, .8), (-.05, .55), (-.2, .66), (-.2, .56), (-.04, .45)]],
    'lamp': [[(-.03, 0), (.03, 0), (.03, .4), (-.03, .4)], [(-.2, .38), (.2, .38), (.1, .66), (-.1, .66)]],
    'cat': [[(-.2, 0), (.2, 0), (.17, .3), (.12, .36), (.14, .56), (.07, .5), (-.05, .5), (-.12, .57), (-.12, .36), (-.18, .25)]],
    'jar': [[(-.12, 0), (.12, 0), (.15, .3), (.07, .42), (.09, .5), (-.09, .5), (-.07, .42), (-.15, .3)]]}
def laundry(W, F, pts, seed=0, kinds=('tee', 'towel')):
    """pegged washing along a rail from pts[0] to pts[1] (local). Free edges sway."""
    a, b = V(*pts[0]), V(*pts[1]); n = len(kinds)
    for i, k in enumerate(kinds):
        t = (i+.5)/n; p = a+(b-a)*t; w = min(np.linalg.norm(b-a)/n*.86, .72)
        if k == 'tee': o = [(-.5, 0), (-.16, 0), (0, -.07), (.16, 0), (.5, 0), (.62, -.34), (.40, -.42), (.36, -.30), (.36, -1.0), (-.36, -1.0), (-.36, -.30), (-.40, -.42), (-.62, -.34)]; c = 'cloth2'; h = .74
        elif k == 'towel': o = [(-.46, 0), (.46, 0), (.44, -.5), (.47, -1), (-.45, -1.02), (-.47, -.5)]; c = 'cloth'; h = .82
        elif k == 'long': o = [(-.40, 0), (.40, 0), (.42, -.3), (.62, -1), (.34, -1.03), (.10, -.42), (.06, -.42), (.13, -1.04), (-.13, -1.04), (-.06, -.42), (-.10, -.42), (-.34, -1.03), (-.62, -1), (-.42, -.3)]; c = 'cloth3'; h = .95    # three-legged trousers
        elif k == 'sock': o = [(-.14, 0), (.14, 0), (.13, -.6), (.36, -.86), (.30, -1), (.04, -.98), (-.14, -.7)]; c = 'cloth4'; h = .46
        elif k == 'four': o = [(-.36, 0), (-.13, 0), (0, -.06), (.13, 0), (.36, 0), (.62, -.24), (.50, -.36), (.34, -.24), (.34, -.42), (.60, -.62), (.48, -.74), (.34, -.62), (.32, -1), (-.32, -1), (-.34, -.62), (-.48, -.74), (-.60, -.62), (-.34, -.42), (-.34, -.24), (-.50, -.36), (-.62, -.24)]; c = 'cloth5'; h = .8   # four sleeves
        else: o = [(-.44, 0), (.44, 0), (.42, -1), (-.44, -1)]; c = 'cloth3'; h = .6
        from shapely.geometry import Polygon
        pl = Polygon(np.array(o)*V(w, h)); T = poly_tris(pl); s = plate(pl, -.012, .012, c, bottom=True, smooth=20, ink=50, hull=.8, line=.8); s.map(lambda q: np.column_stack([q[:, 0], q[:, 2]+.035*np.sin(q[:, 0]*9+i)*np.clip(-q[:, 1], 0, 1), q[:, 1]])).flip(); d = (b-a)/np.linalg.norm(b-a); yaw = math.degrees(math.atan2(d[1], d[0]))
        Fp = F.sub(p[0], p[1], yaw, p[2]-.05); hh = h; z0 = Fp.pt(0, 0, 0)[2]; s.sway = lambda q, z0=z0, hh=hh: np.clip((z0-q[:, 2])/hh, 0, 1)**1.5*.75; W.add(Fp, s)
        if k == 'tee':
            for q in (front(at(circ(.10, 12), 0, -.38), -.028, -.014, 'doorpurple', ink=180, hull=0, line=0), front(at(circ(.2, 14, 0, .045)@rotm('z', 12)[:2, :2], 0, -.38), -.034, -.02, 'petal2', ink=180, hull=0, line=0)): q.sway = s.sway; W.add(Fp, q)
        for sx in (-.3, .3): W.add(Fp, box(.045, .07, .13, 'tan', line=.6, hull=.6).move(sx*w, 0, -.03))
# ------------------------------------------------------------------ Saturnino's
def shop(W, F):
    w, d, r = 11.0, 8.6, 2.6; y = -d/2; H = 3.15; t = .3; wx, ww = -1.75, 5.0; dx = 2.55
    shell = stack(w, d, r, [(.10, -.15), (.10, .95), (.0, 1.05), (.0, H)], ['fascia', 'fascia', 'cream'], seg=4, smooth=12)
    inner = stack(w-2*t, d-2*t, r-t, [(0, .02), (0, 1.02), (0, H-.1)], ['wallwarm2', 'wallwarm'], seg=4)
    pw = [(-2.98, 1.25), (-.42, 1.25), (2.0-.0, 1.25)]; c = [front(rectp(2.38, 1.82, wx+sx, 1.08), y-1, y+1, 'frame') for sx in (-1.24, 1.24)]; c.append(front(rectp(2.0, 2.62, dx, -.0), y-1, y+1, 'frame'))
    for sx in (-1, 1):
        G = F.sub(sx*w/2, -.6, 90*sx); n = 14; q = front(at(circ(.62, n), 0, 1.95), -1, 1, 'frame'); q.P = (q.P.reshape(-1, 3)@rotm('z', 90*sx).T+V(sx*w/2, -.6, 0)).reshape(-1, 3, 3); c.append(q)
        W.add(G, frame2(at(circ(.80, n), 0, 1.95), at(circ(.60, n), 0, 1.95), -.09, .10, 'frame', smooth=20)); W.node('shopglass', F, *[]) if False else None
        g = panel(at(circ(.62, n), 0, 1.95), .12, 'window'); g.P = (g.P.reshape(-1, 3)@rotm('z', 90*sx).T+V(sx*w/2, -.6, 0)).reshape(-1, 3, 3); W.glass.append((F, g))
    s = cut(shell, inner); s = cut(s, *c); W.add(F, s)
    for sx in (-1.24, 1.24): W.add(F, frame2(rectp(2.58, 2.02, wx+sx, .98), rectp(2.30, 1.74, wx+sx, 1.12), y-.10, y+t+.04, 'frame', back=True)); W.glass.append((F, panel(rectp(2.32, 1.76, wx+sx, 1.11), y+.12, 'window')))
    W.add(F, frame2(rectp(2.28, 2.80, dx, -.02), rectp(1.96, 2.62, dx, -.02), y-.12, y+t+.06, 'frame', back=True))
    # sliding doors (moved at runtime)
    for sx, n in ((-1, 'shopdoorL'), (1, 'shopdoorR')):
        W.node(n, F, frame2(rectp(1.0, 2.60, dx+sx*.5, .02), rectp(.78, 2.2, dx+sx*.5, .26), y+.10, y+.20, 'fascia', back=True), bevel(box(.05, .06, .5, 'metal'), .01).move(dx+sx*.12, y+.06, .95), pivot=(dx+sx*.5, y+.15, 0)); W.glass.append((F, panel(rectp(.80, 2.22, sx*0, .25), 0, 'window'), n))
    # fascia, roof and sign legs
    W.add(F, stack(w, d, r, [(.02, H-.12), (.42, H+.02), (.50, H+.40), (.42, H+.68), (.10, H+.74)], 'fascia', seg=4, ink=30, caps=(False, True)), stack(w, d, r, [(.30, H+.66), (.78, H+.80), (.84, H+.92), (.74, H+1.04), (.05, H+1.22), (-1.1, H+1.55), (-2.2, H+1.72)], ['fascia', 'chrome', 'chrome', 'lav', 'lav', 'lav'], seg=5, ink=34, smooth=24), stack(w, d, r, [(-2.25, H+1.66), (-2.28, H+1.92), (-2.5, H+2.04)], 'lavdk', seg=4)); googie(W, F, w, d, r, H)
    # striped awning along the front, scalloped lip, wrapping a little round the corners
    n = 11; xs = np.linspace(-w/2+.75, w/2-.75, n+1); z0, z1, yo = H-.02, H-.66, y-1.42
    curve = lambda x: .75*max(0, (abs(x)-w/2+2.6)/2.0)**2
    for i in range(n):
        a, b = xs[i], xs[i+1]; c_ = 'awnred' if i % 2 == 0 else 'awnwhite'; A = [(a, y-.02+curve(a), z0), (b, y-.02+curve(b), z0), (b, yo+curve(b), z1), (a, yo+curve(a), z1)]; T = [[A[0], A[3], A[2]], [A[0], A[2], A[1]]]
        lip = [(a+(b-a)*k, yo+curve(a)+(curve(b)-curve(a))*k, z1-.10-.17*math.sin(math.pi*k)) for k in np.linspace(0, 1, 7)]; top = [(p[0], p[1], z1) for p in lip]
        for j in range(6): T += [[top[j], lip[j], lip[j+1]], [top[j], lip[j+1], top[j+1]]]
        q = Soup(np.array(T, float), c_, smooth=30, ink=25, hull=1.0); u = Soup(np.array(T, float)[:, ::-1]+V(0, .02, -.03), 'reddk' if i % 2 == 0 else 'greydk', smooth=30, ink=180, line=0, hull=0); W.add(F, q, u)
    for sx in (-1, 1):
        x = sx*(w/2-.75); T = np.array([[(x, y+curve(x), z0), (x, y+curve(x), z1), (x, yo+curve(x), z1)]], float); W.add(F, Soup(T if sx < 0 else T[:, ::-1], 'awnred'), Soup(T[:, ::-1] if sx < 0 else T, 'reddk'))
    zs = H+1.25; sy = y+1.9; sx0 = -1.7
    for sx in (-1, 1): W.add(F, loft([ring(rrect(.56, .46, .06, 1), zs-.7), ring(rrect(.30, .30, .06, 1), zs+.85)], 'lampdk').move(sx0+sx*.95, sy, 0))
    W.add(F, tube([(sx0-.95, sy, zs+.65), (sx0+.95, sy, zs+.65)], .10, 'lampdk', 8), cyl(.11, .5, 'metaldk', 8).move(sx0, sy, zs+.55)); W.anchor('sign', F, (sx0, sy, zs+1.85)); W.lamp(F, (sx0, sy-3.0, zs+1.2), 5, .4)
    # --- light under the awning and inside
    for x in (-3.6, -1.6, .5, 2.6, 4.2): W.lamp(F, (x, y-.75, H-.75), 5.6, .55)
    for x, yy in ((-3.0, -.9), (0, -.9), (3.0, -.9), (0, 1.8), (-3., 1.8), (3., 1.8)): W.lamp(F, (x, yy, 2.3), 5.4, .52)
    # --- interior
    fl = 0.045
    for i in range(12):
        for j in range(9):
            a, b = -w/2+.5+i*.85, -d/2+.45+j*.87
            if abs(a+.42) < w/2-.5 and abs(b+.43) < d/2-.5: W.add(F, Soup(np.array([[(a, b, fl), (a+.85, b, fl), (a+.85, b+.87, fl)], [(a, b, fl), (a+.85, b+.87, fl), (a, b+.87, fl)]]), 'floorB' if (i+j) % 2 else 'floorA', ink=180, line=0, hull=0))
    W.add(F, tubular_counter()); W.cbox(F, .4, 1.35, 6.2, .8, 0, 1.12); W.cbox(F, -2.35, 2.4, .7, 2.6, 0, 1.12)
    oven(W, F.sub(1.6, 3.45, 0)); W.cbox(F, 1.6, 3.3, 2.6, 1.3, 0, 2.6)
    menu(W, F.sub(-.9, 3.93, 0, 2.05)); bk = F.sub(-1.0, 3.7, 0); W.add(bk, bevel(box(2.0, .5, .92, 'counter'), .03), box(2.1, .56, .06, 'countertop').move(0, 0, .92)); W.cbox(bk, 0, 0, 2.1, .6, 0, .98)
    for i, (c_, h) in enumerate((('dough', .16), ('pep', .24), ('leek', .2), ('tooth', .26))): W.add(bk, cyl(.10, h, c_, 8, .12).move(-.7+i*.3, 0, .98))
    W.add(bk, *[cyl(.34, .035, 'metal', 14).move(.62, 0, .98+.045*i) for i in range(4)])
    for i, x in enumerate((-1.6, -.5, .6, 1.7)): W.add(F, stool().move(x, .55, .0)); W.ccyl(F, x, .55, .2, 0, .70)
    for x, yy in ((-3.6, -1.9), (-1.3, -2.55)):
        W.add(F, table_in(x, yy)); W.ccyl(F, x, yy, .55, 0, .78); [W.add(F, stool(.46).move(x+sx*.95, yy+.1, 0)) for sx in (-1, 1)]; [W.ccyl(F, x+sx*.95, yy+.1, .2, 0, .48) for sx in (-1, 1)]
    for x, yy in ((-3.0, -.9), (0, -.9), (3.0, -.9), (-1.2, 1.35), (1.8, 1.35)):
        W.add(F, cyl(.012, .62, 'black', 5, hull=.4, line=.0).move(x, yy, 2.62), lathe([(.30, 0), (.27, .07), (.09, .24), (.05, .32)], 'fascia', 12, smooth=25).move(x, yy, 2.32), lathe([(.20, -.04), (.24, .0)], 'lampglow', 12, glow=1, line=0).move(x, yy, 2.335)); W.glowat(F, (x, yy, 2.28), .5)
    arcade(W, F.sub(4.45, 1.1, -90)); W.cbox(F, 4.5, 1.1, .8, .95, 0, 1.9); jukebox(W, F.sub(-4.55, 1.3, 90)); W.cbox(F, -4.6, 1.3, .7, 1.1, 0, 1.6)
    posters(W, F); W.anchor('counter', F, (.4, .4, 0), 180); W.anchor('nino', F, (.4, 2.35, 0)); W.anchor('shop', F, (0, 0, 0), w=w, d=d); W.anchor('shopdoor', F, (dx, y, 0)); W.anchor('oven', F, (1.6, 2.65, 0), 180); W.anchor('arcade', F, (3.55, 1.1, 0), 90); W.anchor('jukebox', F, (-3.75, 1.3, 0), -90)
    # colliders: walls round the pod with a gap for the door, plus the roof
    ro, ri = rr(w, d, r, .1, 4), rr(w, d, r, -t, 4); n = len(ro)
    for i in range(n):
        j = (i+1) % n; a, b, e, f = ro[i], ro[j], ri[j], ri[i]
        if abs(a[1]-b[1]) < 1e-6 and a[1] < 0:
            for x0, x1 in ((a[0], dx-1.0), (dx+1.0, b[0])): W.col(F, [(x0, y-.1), (x1, y-.1), (x1, y+t), (x0, y+t)], 0, H, 'wall')
            W.col(F, [(dx-1, y-.1), (dx+1, y-.1), (dx+1, y+t), (dx-1, y+t)], 2.62, H, 'wall')
        else: W.col(F, [a, b, e, f], 0, H, 'wall')
    W.col(F, rr(w, d, r, .45, 4), H-.12, H+1.2, 'roof')
LETTERS = {'P': [[(0, 0), (0, 1), (.42, 1), (.62, .88), (.62, .62), (.42, .5), (0, .5)]], 'I': [[(.31, 0), (.31, 1)]], 'Z': [[(0, 1), (.62, 1), (0, 0), (.62, 0)]], 'A': [[(0, 0), (.31, 1), (.62, 0)], [(.13, .38), (.49, .38)]]}
def neon(p, r, c): return tube(p, r, c, 6, smooth=70, ink=180, glow=1, hull=.6).set(line=0)
def googie(W, F, w, d, r, H):
    """the parts of the diner that are shouting: crossed arches, a neon belt, a blade sign and an arrow that insists"""
    A = lambda sx, y0, y1: np.array([(7.35*math.cos(t)*sx, y0+(y1-y0)*(.5-.5*math.cos(t)), max(0., 8.5*math.sin(t)**.78)) for t in np.linspace(0, math.pi, 41)])
    for sx in (1, -1):
        P = A(sx, -2.7, 4.3); k = 1.25-.55*np.sin(np.linspace(0, math.pi, 41)); W.add(F, sweep(P, rrect(.62, .34, .10, 1), 'bone', up=(0, 1, 0), smooth=30, ink=40, scale=k)); [W.add(F, bevel(box(1.05, .8, .34, 'coral'), .05).move(q[0], q[1], -.02)) for q in (P[0], P[-1])]; [W.ccyl(F, q[0], q[1], .46, 0, 3.2) for q in (P[0], P[-1])]; W.ccyl(F, P[3][0], P[3][1], .3, 1, 4)
        L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; T = np.gradient(P, axis=0); T /= np.linalg.norm(T, axis=1, keepdims=True); O = np.cross(T, V(0, 1, 0)); O /= np.linalg.norm(O, axis=1, keepdims=True); N_ = np.cross(O, T); N_ *= -np.sign(N_[:, 1:2])
        for s_ in np.arange(1.2, L[-1]-1, .62): q = V(*[np.interp(s_, L, P[:, j]+N_[:, j]*.20*k) for j in range(3)]); W.add(F, ball(.07, 'bulbon', 7, 5, glow=1, hull=.7).move(*q).set(line=0))
    W.anchor('burst1', F, (0, .8, 9.25)); W.add(F, cyl(.06, .7, 'chrome', 6).move(0, .8, 8.45))
    o = rr(w, d, r, .44, 5); belt = lambda z, dd: np.column_stack([rr(w, d, r, dd, 5), np.full(24, z)])
    for z, dd, c in ((H+.22, .535, 'neonpink'), (H+.44, .535, 'neonteal')): q = sweep(belt(z, dd), circ(.036, 6), c, closed=True, smooth=70, ink=180, glow=1, hull=.5); W.add(F, q.set(line=0))
    for x in np.linspace(-4.6, 4.6, 6): W.glowat(F, (x, -d/2-.6, H+.33), .8, 'halo', '#ff8fc0')
    W.add(F, cyl(.80, .10, 'chrome', 20).move(-4.45, -.6, H+1.30), torus(.62, .05, 'neonamber', 20, 6, glow=1, hull=.4).move(-4.45, -.6, H+1.41).set(line=0), cyl(.50, .02, 'coral', 16).move(-4.45, -.6, H+1.40))     # where the porters load up
    # blade sign: five neon letters on a boomerang, turned to catch the eye from the street
    G = F.sub(1.35, -3.6, -42, H+1.32); o = np.array([(-.62, 0), (.42, -.1), (.74, 2.3), (.52, 4.7), (-.30, 5.3), (-.86, 4.7), (-.50, 2.3)]); W.add(G, bevel(front(o, -.15, .15, 'coral', ink=40), .03), bevel(front((o-o.mean(0))*V(1.24, 1.09)+o.mean(0), -.05, .20, 'framedk', ink=40), .02), cyl(.10, 1.2, 'chrome', 8).move(-.25, .05, -1.0), cyl(.10, 1.2, 'chrome', 8).move(.2, .05, -1.0)); u = lambda z: np.interp(z, [0, 2.3, 4.7], [-.10, .12, -.16])
    for i, ch in enumerate('PIZZA'):
        z = 4.02-i*.86
        for st in LETTERS[ch]: W.add(G, neon([(u(z+q[1]*.6)+(q[0]-.31)*.92, -.21, z+q[1]*.64) for q in st], .042, 'neonamber' if ch != 'I' else 'neonteal')); W.add(G, neon([(-(u(z+q[1]*.6)+(q[0]-.31)*.92)*1, .26, z+q[1]*.64) for q in st], .042, 'neonamber')) if False else None
        W.glowat(G, (u(z+.3), -.4, z+.3), .72, 'halo', '#ffc860')
    W.anchor('burst2', G, (-.40, -.22, 5.55)); W.lamp(G, (0, -1.6, 2.4), 5, .4)
    P = crom([(1.0, -3.95, H+1.55), (2.6, -5.35, H+2.15), (4.35, -6.1, H+1.35), (3.75, -6.25, H+.30), (2.75, -6.15, H-.28)], 7); W.add(F, sweep(P, rrect(.34, .10, .04, 1), 'coral', up=(0, 1, 0), smooth=40, ink=40)); t = P[-1]-P[-4]; t /= np.linalg.norm(t); s_ = V(-t[2], 0, t[0]); tip = P[-1]+t*.55; W.add(F, front([(q[0], q[2]) for q in (P[-1]-s_*.42, tip, P[-1]+s_*.42)] if t[0]*s_[2]-t[2]*s_[0] > 0 else [(q[0], q[2]) for q in (P[-1]+s_*.42, tip, P[-1]-s_*.42)], -6.21, -6.09, 'coral')); W.arrow = [g3(F.pt(*q)) for q in P]
def tubular_counter():
    a = loft([ring(rrect(6.2, .74, .18, 3), 0), ring(rrect(6.2, .74, .18, 3), .10), ring(rrect(6.1, .64, .18, 3), .12), ring(rrect(6.1, .64, .18, 3), 1.0)], ['black', 'counter', 'counter'], smooth=20).move(.4, 1.35, 0); b = bevel(box(6.45, .96, .09, 'countertop'), .025).move(.4, 1.35, 1.0)
    c = [box(.07, .02, .80, 'awnwhite', hull=.5).move(-2.3+i*.6, 1.02, .16) for i in range(10)]; e = bevel(box(.6, 2.4, 1.0, 'counter'), .03).move(-2.35, 2.55, 0); f = bevel(box(.76, 2.6, .09, 'countertop'), .025).move(-2.35, 2.5, 1.0)
    reg = [bevel(box(.52, .42, .26, 'doorpurple'), .04).move(2.4, 1.4, 1.09), bevel(box(.40, .05, .22, 'screen', glow=1), .01).rot('x', -20).move(2.4, 1.30, 1.36), box(.44, .10, .26, 'lampdk').rot('x', -20).move(2.4, 1.38, 1.33)]
    pz = [cyl(.36, .03, 'metal', 16).move(-.4, 1.35, 1.09), cyl(.33, .05, 'crust', 16, .32).move(-.4, 1.35, 1.12), cyl(.28, .02, 'cheese', 16).move(-.4, 1.35, 1.165), *[cyl(.05, .015, 'pep', 8, line=.5).move(-.4+.17*math.cos(a_), 1.35+.17*math.sin(a_), 1.18) for a_ in np.arange(5)*TAU/5]]
    jar = [cyl(.13, .3, 'glassblue', 10, bev=.02).move(1.5, 1.42, 1.09), cyl(.1, .05, 'gold', 10).move(1.5, 1.42, 1.39)]; return [a, b, c, e, f, reg, pz, jar]
def stool(h=.70): return Grp([cyl(.17, .04, 'metaldk', 10, .1), cyl(.035, h-.08, 'metal', 6).move(0, 0, .02), cyl(.2, .1, 'red', 12, bev=.03, smooth=30).move(0, 0, h-.1)])
def table_in(x, y): return [cyl(.26, .04, 'metaldk', 10, .15).move(x, y, 0), cyl(.045, .7, 'metal', 6).move(x, y, .02), cyl(.54, .06, 'countertop', 16, bev=.015).move(x, y, .72), cyl(.055, .14, 'red', 8, .035).move(x+.16, y+.2, .78), cyl(.05, .16, 'offwhite', 8, .04).move(x+.02, y+.26, .78), cyl(.17, .015, 'white', 12).move(x-.12, y-.14, .78), *( [front([(0, 0), (.16, .04), (.0, .14)], 0, .02, 'cheese').rot('x', 90).move(x-.18, y-.16, .815)])]
def oven(W, F):
    b = stack(2.6, 1.3, .45, [(0, 0), (0, 1.0), (-.06, 1.08), (-.06, 1.7), (-.32, 2.2), (-.52, 2.4)], ['oven', 'oven', 'wood', 'wood', 'wood'], ink=30); m = front(at(octo(1.35, .72, .28), 0, 1.12), -1.2, .1, 'black'); W.add(F, cut(b, m), frame2(at(octo(1.62, .87, .34), 0, 1.10), at(octo(1.33, .70, .28), 0, 1.13), -.72, -.55, 'stoneblue'))
    W.add(F, panel(at(octo(1.3, .68, .26), 0, 1.13), -.02, 'ovenhot', glow=1, ink=180)); W.add(F, *[front([(-.09, 0), (.09, 0), (.05, .18), (.01, h)], -.1, -.07, 'window', glow=1, ink=180, hull=0, line=0).move(x, 0, 1.14) for x, h in ((-.4, .3), (-.2, .42), (.05, .34), (.28, .46), (.48, .26))]); W.add(F, cyl(.24, 1.0, 'stoneblue', 10).move(.3, .1, 2.3)); W.lamp(F, (0, -1.0, 1.4), 3.2, .6)
    for i in range(3): W.line(F, [(-1.25, -.66, .35+i*.3), (1.25, -.66, .35+i*.3)], .5)
def menu(W, F):
    W.add(F, bevel(box(2.7, .06, 1.0, 'menu'), .02), frame2(rectp(2.86, 1.16, 0, -.08), rectp(2.64, .94, 0, .03), -.08, 0, 'wood'))
    rng = random.Random(3)
    for k in range(3):
        W.add(F, front(at(circ(.12, 10), -1.0+k*.9, .74), -.05, -.035, ('cheese', 'petal', 'leek')[k], line=.5, hull=.4))
        for i in range(3): W.add(F, box(.36+rng.random()*.2, .012, .035, 'offwhite', line=0, hull=0).move(-.92+k*.9, -.042, .48-i*.14))
def arcade(W, F):
    s = np.array([(-.40, 0), (.42, 0), (.42, 1.85), (-.18, 1.85), (-.28, 1.62), (-.08, 1.52), (.02, 1.10), (-.40, .92)])  # side profile (y,z)
    side = lambda x0, x1, c: fix_out(loft([np.column_stack([np.full(len(s), x), s[:, 0], s[:, 1]]) for x in (x0, x1)], c)); W.add(F, side(-.40, .40, 'black'), side(-.44, -.38, 'doorpurple'), side(.38, .44, 'doorpurple'))
    a = V(-.08, 1.52); b = V(.02, 1.10); T = np.array([(-.33, a[0]-.012+.005, a[1]-.03), (.33, a[0]-.007, a[1]-.03), (.33, b[0]-.012, b[1]+.03), (-.33, b[0]-.012, b[1]+.03)]); W.anchor('arcadescreen', F, (0, -.05, 1.31)); W.add(F, Soup(np.array([[T[0], T[2], T[1]], [T[0], T[3], T[2]]]), 'screen', glow=1), box(.76, .05, .2, 'screenpink', glow=1).move(0, -.26, 1.64), cyl(.02, .1, 'metal', 6).move(-.18, -.2, 1.0), ball(.04, 'doorred', 8, 6).move(-.18, -.2, 1.12), *[cyl(.03, .03, c, 8).move(.06+.1*i, -.2, 1.02) for i, c in enumerate(('yellow', 'cloth3'))])
def jukebox(W, F):
    o = np.array([(-.5, 0), (.5, 0), (.5, 1.0), (.42, 1.32), (.2, 1.5), (-.2, 1.5), (-.42, 1.32), (-.5, 1.0)]); W.add(F, front(o, -.3, .3, 'wood'), frame2(o*.9+V(0, .08), o*.72+V(0, .22), -.36, -.28, 'petal2', glow=0), front(o*.70+V(0, .24), -.33, -.29, 'cheese', glow=1, line=.8), box(.6, .05, .32, 'framedk').move(0, -.33, .2), *[box(.5, .02, .03, 'gold', hull=0).move(0, -.36, .26+i*.07) for i in range(4)], cyl(.18, .02, 'black', 14).rot('x', 90).move(0, -.33, 1.0), cyl(.05, .02, 'red', 10).rot('x', 90).move(0, -.345, 1.0))
def posters(W, F):
    for x, z, c, k in ((-3.9, 1.5, 'cloth3', 0), (3.55, 1.45, 'petal', 1)):
        G = F.sub(x, 3.96, 0, z); W.add(G, box(.7, .03, .95, 'offwhite'), box(.6, .02, .62, c, line=.5, hull=0).move(0, -.02, .27), front(at(circ(.17, 12), 0, .58), -.045, -.03, 'cheese' if k == 0 else 'iris', line=.6, hull=0), box(.44, .01, .05, 'black', line=0, hull=0).move(0, -.02, .12))
def pizza_sign(W, k=.75):
    """spinning planet: a tilted deep-pan disc in a flat ring. Built at the origin, placed by anchor."""
    F = I; n = 26; R = 1.75; c = circ(R, n); a = front(c, -.20, .24, 'crustdk', smooth=30, ink=40); b = frame2(c*1.0, c*.90, -.24, -.18, 'crust', smooth=30); f = front(c*.905, -.215, -.17, 'cheese', smooth=30, ink=180, glow=1); g = front(c*.905, .18, .262, 'cheese', smooth=30, ink=180, glow=1); h = frame2(c*1.0, c*.90, -.24, -.18, 'crust', smooth=30).rot('z', 180)
    P = [a, b, f, g, h]; spots = [(-.05, 1.05, .25), (.80, .72, .24), (-.85, .62, .23), (.18, .22, .27), (1.12, -.22, .22), (-.62, -.22, .25), (-1.22, -.08, .17), (.45, -.72, .25), (-.30, -1.0, .23), (.98, -.95, .15), (-1.0, -.85, .19)]
    for x, z, r in spots:
        for q in (front(at(circ(r, 12), x, z), -.255, -.20, 'pep', smooth=30, ink=60, line=.8, hull=.6, glow=1), front(at(circ(r, 12), -x, z), .20, .285, 'pep', smooth=30, ink=60, line=.8, hull=.6, glow=1)): P.append(q)
    ri = circ(2.95, 40); r2 = circ(2.25, 40); rg = frame2(ri, r2, -.09, .09, 'ring', back=True, smooth=30).rot('x', 90); P2 = [rg.scale(1, 1, 1)]
    m = W.dyn.setdefault('pizza', [Model(), None, 0]); m[0].add(*[q.scale(k) for q in P]); m[1] = V(0, 0, 0); m = W.dyn.setdefault('pizzaring', [Model(), None, 0]); m[0].add(*[q.scale(k) for q in P2]); m[1] = V(0, 0, 0)
