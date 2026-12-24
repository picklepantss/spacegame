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
def round_window(W, F, x, z, r, y, sil=None, n=14, depth=.11, off=False):
    """returns a wall cutter; adds frame, mullions and glass"""
    c = at(circ(r, n, TAU/n/2), x, z); o = at(circ(r+.17, n, TAU/n/2), x, z); W.add(F, frame2(o, c, y-.09, y+.05, 'frame', smooth=20), frame2(c, at(circ(r-.05, n, TAU/n/2), x, z), y+.02, y+depth, 'framedk', smooth=20))
    b = .035; W.add(F, box(b*2, .06, r*2, 'frame').move(x, y+depth-.05, z-r), box(r*2, .06, b*2, 'frame').move(x, y+depth-.052, z-b))
    ex = [panel(at(np.array(p)*r*1.5, x+r*.3, z-r*.72), y+depth-.012, 'crust', ink=180) for p in SHAPES.get(sil, [])]
    W.window(F, panel(c, y+depth, 'window', ink=180), extra=ex); return front(at(circ(r+.02, n, TAU/n/2), x, z), y-.5, y+depth+.06, 'creamdk')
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
def door_alcove(W, F, x, y, col, num, lampk=1., w=2.05, h=2.85, depth=.95):
    """octagonal recessed doorway with lamp; returns wall cutters"""
    c1 = front(at(octo(w, h, .62), x, -.12), y-.6, y+depth, 'creamwarm'); c2 = front(at(octo(w+.62, h+.31, .80), x, -.12), y-.3, y+.30, 'creamdk', s1=.80, cy=h*.42)
    yb = y+depth; dw, dh = 1.16, 2.32
    W.add(F, frame2(at(octo(dw+.16, dh+.09, .34), x, 0), at(octo(dw, dh, .30), x, 0), yb-.10, yb+.02, 'framedk'), bevel(front(at(octo(dw, dh, .30), x, 0), yb-.07, yb+.05, col), .012))
    W.add(F, frame2(at(circ(.255, 14), x-.08, 1.62), at(circ(.19, 14), x-.08, 1.62), yb-.10, yb-.05, col, smooth=20), front(at(circ(.2, 14), x-.08, 1.62), yb-.078, yb-.06, 'glassblue', ink=180), bevel(box(.15, .05, .42, 'scoot'), .015).move(x+.38, yb-.09, .86))
    W.add(F, lathe([(.10, .30), (.13, .20), (.30, .02), (.31, 0)][::-1], 'black', 8, ph=TAU/16).move(x, y+.45, 2.36), lathe([(.24, -.055), (.27, 0)], 'lampglow', 12, glow=1, ink=180, line=0).move(x, y+.45, 2.37), box(.03, .03, .2, 'black').move(x, y+.45, 2.62))
    W.lamp(F, (x, y+.40, 2.2), 4.6, 1.0*lampk); W.glowat(F, (x, y+.42, 2.30), .62)
    W.add(F, box(1.5, .5, .035, 'reddk' if col != 'doorred' else 'doorteal').move(x, yb-.42, .0))  # doormat
    pl = bevel(box(.30, .03, .20, 'framedk'), .01).move(x-.86, y-.02, 1.75) ; W.anchor('door%d' % num, F, (x, yb-.9, 0)); return [c1, c2]
def french(W, F, x, z, w, h, y, id_off=False):
    o = octo(w, h, .22); g = octo(w-.2, h-.12, .16); W.add(F, frame2(at(o, x, z), at(g, x, z+.05), y-.08, y+.04, 'frame'))
    for xx in (-w*.16, w*.16): W.add(F, box(.06, .05, h-.15, 'frame').move(x+xx, y-.03, z+.05))
    for zz in (.36, .70): W.add(F, box(w-.2, .045, .05, 'frame').move(x, y-.03, z+h*zz))
    W.window(F, panel(at(g, x, z+.05), y, 'window', ink=180))
def roofkit(W, F, kind, z):
    if kind == 'dish':
        W.add(F, cyl(.05, 1.5, 'metaldk', 6).move(1.2, .6, z), lathe([(.05, 0), (.34, .07), (.55, .22), (.60, .34), (.56, .34), (.3, .14), (.02, .08)], 'steel', 14, smooth=40).rot('x', 58).move(1.2, .55, z+1.45), cyl(.02, .5, 'metal', 5).rot('x', 58).move(1.2, .55, z+1.5), cyl(.05, 2.4, 'metaldk', 6, .025).move(-1.6, .9, z-.1), ball(.09, 'doorred', 8, 6).move(-1.6, .9, z+2.35))
    elif kind == 'tank':
        W.add(F, cyl(.95, 1.35, 'stoneblue', 12, bev=.16, smooth=20).move(-1.2, .5, z+.35), cyl(.98, .14, 'tealdk', 12).move(-1.2, .5, z+.95), *[cyl(.06, .6, 'metaldk', 5).move(-1.2+a, .5+b, z-.15) for a in (-.6, .6) for b in (-.5, .5)], tube([(-.3, .5, z+.7), (.5, .5, z+.7), (.8, .5, z+.4), (.8, .5, z-.3)], .07, 'pipe', 7))
    elif kind == 'vent':
        for i, (a, b, s) in enumerate(((-1.5, .5, 1.), (-.5, 1.0, .72))): W.add(F, cyl(.26*s, .7*s, 'lav', 10).move(a, b, z-.1), lathe([(.42*s, 0), (.46*s, .1), (.2*s, .36), (.0, .4)], 'lavdk', 10).move(a, b, z+.62*s))
        W.add(F, cyl(.045, 1.9, 'metaldk', 6, .02).move(1.7, .7, z-.1), *[box(.7-.16*i, .03, .03, 'metal').move(1.7, .7, z+.9+.28*i) for i in range(3)])
    elif kind == 'glass':
        W.add(F, lathe([(1.25, 0), (1.3, .12), (1.3, .28), (1.18, .3)], 'lav', 12, smooth=20).move(0, .5, z-.08), lathe([(1.16, .2), (1.08, .62), (.8, .98), (.4, 1.16), (0, 1.2)], 'leafblue', 12, smooth=20).move(0, .5, z-.02), *[tube(bez([(1.2*math.cos(a), .5+1.2*math.sin(a), z+.2), (1.05*math.cos(a), .5+1.05*math.sin(a), z+1.05), (0, .5, z+1.24)], 7), .035, 'lav', 5) for a in np.arange(6)*TAU/6])
def house(W, F, num, w=9.2, d=7.4, door='doorred', dx=-2.0, wx=1.75, up='balcony', bx=-1.6, ux=2.2, roof='dish', wash=('tee', 'towel'), sil=('plant', 'lamp'), h1=3.45, h2=2.95, trim='teal', wall='cream', side=(1, 1)):
    r = 2.0; y = -d/2; zu = h1+.72
    low = stack(w, d, r, [(0, -.15), (.0, h1)], wall); up_w = stack(w, d, r, [(-.38, h1+.3), (-.46, zu+h2)], wall)
    cuts = door_alcove(W, F, dx, y, door, num); cuts.append(round_window(W, F, wx, 1.72, .62, y, sil[0])); yu = y+.40
    for sx, on in zip((-1, 1), side):   # flank windows
        if on: G = F.sub(sx*w/2, .3, 90*sx); q = round_window(W, G, 0, 1.75, .5, 0, 'jar' if sx > 0 else None); q.P = G.p and (q.P.reshape(-1, 3)@rotm('z', 90*sx).T+V(sx*w/2, .3, 0)).reshape(-1, 3, 3); cuts.append(q)
    W.add(F, cut(low, *cuts)); bz = [(.0, h1-.14), (.34, h1+.02), (.42, h1+.34), (.36, h1+.62), (.16, zu), (-.42, zu+.02)]; W.add(F, stack(w, d, r, bz, trim, ink=30))
    cu = []
    if up in ('balcony', 'twin'):
        if up == 'balcony':
            cu.append(front(at(octo(2.05, 2.25, .5), bx, zu+.02), yu-.5, yu+.80, 'creamdk')); cu.append(front(at(octo(2.5, 2.48, .62), bx, zu+.0), yu-.3, yu+.26, 'creamdk', s1=.82, cy=zu+1.0)); french(W, F, bx, zu+.06, 1.5, 1.98, yu+.76)
            bw = 2.9; tub = loft([ring(rrect(bw*.72, 1.0, .4, 3), h1-.10), ring(rrect(bw*.94, 1.45, .5, 3), h1+.30), ring(rrect(bw, 1.62, .55, 3), h1+.95), ring(rrect(bw*.97, 1.55, .5, 3), h1+1.55)], trim, smooth=14, ink=36).move(bx-.55, y-.02, 0)
            hole = loft([ring(rrect(bw*.84, 1.3, .4, 3), zu+.05), ring(rrect(bw*.88, 1.36, .42, 3), h1+1.7)], 'tealdk').move(bx-.55, y-.02, 0); W.add(F, cut(tub, hole)); x0 = bx+.86; x1 = min(bx+3.4, w/2-.9); zr = h1+1.62
            W.add(F, tube([(x0-.3, y-.32, zr), (x1+.1, y-.32, zr)], .055, 'scoot', 7, smooth=40), box(.07, .07, zr-h1-.4, 'scootdk').move(x1, y-.32, h1+.4), ball(.09, 'scoot', 8, 6).move(x1+.1, y-.32, zr)); laundry(W, F, [(x0, y-.32, zr-.05), (x1, y-.32, zr-.05)], kinds=wash); W.anchor('balcony%d' % num, F, (bx, y+.35, zu+.02))
        else: cu.append(round_window(W, F, bx, zu+1.35, .66, yu, sil[1]))
        if ux is not None: cu.append(round_window(W, F, ux, zu+1.45, .56, yu, sil[1]))
    if up == 'bay':     # bubble window: a faceted glass nose on a teal collar
        z = zu+1.35; cu.append(front(at(circ(.95, 10, TAU/20), bx, z), yu-.5, yu+.6, 'creamdk')); W.add(F, frame2(at(circ(1.24, 10, TAU/20), bx, z), at(circ(.98, 10, TAU/20), bx, z), yu-.22, yu+.1, trim, smooth=14))
        rs = [(.98, 0), (.86, .34), (.5, .62), (.05, .72)]; W.window(F, Soup(np.concatenate([_q([np.column_stack([at(circ(a, 10, TAU/20), bx, z)[:, 0], np.full(10, yu-.1-p), at(circ(a, 10, TAU/20), bx, z)[:, 1]]) for a, p in rs])]), 'window', ink=180, smooth=10))
        for a in np.arange(5)*TAU/5+.3: W.add(F, tube([(bx+a_*math.cos(a), yu-.12-p, z+a_*math.sin(a)) for a_, p in rs], .035, 'frame', 5, ink=180))
        if ux is not None: cu.append(round_window(W, F, ux, zu+1.45, .56, yu, sil[1]))
    G = F.sub(0, d/2, 180); q = round_window(W, G, .8, zu+1.4, .55, .42, None); q.P = (q.P.reshape(-1, 3)@rotm('z', 180).T+V(0, d/2, 0)).reshape(-1, 3, 3); cu.append(q)
    W.add(F, cut(up_w, *cu) if cu else up_w); zt = zu+h2
    W.add(F, stack(w, d, r, [(-.46, zt-.12), (.06, zt), (.14, zt+.22), (.05, zt+.5), (-.75, zt+.86), (-1.7, zt+1.02)], trim, ink=30)); roofkit(W, F, roof, zt+1.0)
    ow = rr(w, d, r, 0); x0, x1 = dx-1.02, dx+1.02   # collider: the pod with a notch for the doorway
    W.cbox(F, (-w/2+x0)/2, y+.9, x0+w/2-.1, 1.8, 0, 8); W.cbox(F, (w/2+x1)/2, y+.9, w/2-x1-.1, 1.8, 0, 8); W.col(F, [p for p in ow if p[1] > y+.93]+[], 0, 8); W.cbox(F, dx, y+.5, 2.3, 1.3, 2.7, 8)
    W.line(F, [(dx+1.6, y-.004, .0), (dx+1.6, y-.004, .9)], .6) if False else None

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
    W.add(F, stack(w, d, r, [(.02, H-.12), (.42, H+.02), (.50, H+.40), (.42, H+.68), (.10, H+.74)], 'fascia', seg=4, ink=30, caps=(False, True)), stack(w, d, r, [(-.05, H+.68), (-.15, H+.98), (-.9, H+1.36), (-2.0, H+1.55)], 'lav', seg=4, ink=30), stack(w, d, r, [(-2.1, H+1.50), (-2.15, H+1.70), (-2.5, H+1.80)], 'lavdk', seg=4))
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
