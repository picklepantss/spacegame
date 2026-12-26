"""What goes inside a hull.

You don't stand a cupboard in a ship; the cupboard is what the wall does there. So everything here is let in, rounded off, lit from underneath and
wiped down on Saturdays, and then somebody's family has been living in it for ninety years. Sizes suit a boy of 1.35 m and his rather larger parents.
Every piece stands on z = 0 with its front towards -y, as in rooms.py, and the solid bits are where they always were.
"""
from craft import *
from kit import _quads as _q, ball as gball
from rooms import soft_, supper, books, BOOKS, mug, bowl
from props import star2p

# ------------------------------------------------------------------ shapes
def puck(p2, z0, z1, c, b=.025, seg=3, cb=None, **k):
    """a thick plate lying down, soft on every edge"""
    p2 = np.asarray(p2, float); a = np.linspace(0, math.pi/2, seg+1); lo = [(-b*(1-math.sin(t)), z0+b*(1-math.cos(t))) for t in a]; R = lo+[(d, z0+z1-z) for d, z in lo[::-1]]
    return fix_out(loft([ring(grow2(p2, d), z) for d, z in R], c if cb is None else [cb]*seg+[c]*(len(R)-1-seg), **{'smooth': 50, 'ink': 180, **k}))
def pillow(w, d, h, c, b=None): b = min(w, d, h)*.42 if b is None else b; return soft_(w, d, h, c, b, 3)
def bend(q, R):
    """something straight along x, wrapped round a circle of radius R (y points outwards)"""
    return q.map(lambda P: np.column_stack([(R+P[:, 1])*np.sin(P[:, 0]/R), (R+P[:, 1])*np.cos(P[:, 0]/R), P[:, 2]]))
def rr(w, h, r, x=0., z=0., seg=5): return rrect(w, h, r, seg)+V(x, z)
def glowbar(W, F, p0, p1, w=.03, c='glowwarm'):
    """a line of light. p0, p1 in the frame; it's drawn as a flat strip facing down and out"""
    W.add(F, tube([p0, p1], w/2, c, 6, glow=1, hull=0, smooth=80, ink=180).set(line=0))
def pill(W, F, x, y, z, L=1.3, w=.24, yaw=90, k=.6, r=4.8, c='glowwarm'):
    """a light let into the ceiling"""
    G = F.sub(x, y, yaw, z); W.add(G, puck(rr(L+.10, w+.10, (w+.10)/2, seg=7), -.030, .03, 'trim', .014), plate(Polygon(rr(L, w, w/2, seg=7)), -.036, -.034, c, glow=1, ink=180, hull=0, line=0, bottom=True)); n = 2 if L > .9 else 1
    for i in range(n): W.lamp(G, ((i-(n-1)/2)*L*.5, 0, -.34), r, k/n*1.25)
def halo(W, F, z, R=1.1, w=.17, k=.85, r=6.4, top=None):
    """the ring over the table. The ceiling does it"""
    if top: a = np.linspace(0, TAU, 49); [W.pool(F, [[(q*math.cos(t), q*math.sin(t), top) for t in a] for q in (R+sg*(w/2+.06), R+sg*(w/2+.2), R+sg*(w/2+.42), R+sg*(w/2+.75))], [.34, .20, .08, 0], 'cabinc') for sg in (1, -1)]
    W.add(F, lathe([(R-w/2-.09, z+.01), (R-w/2-.075, z-.035), (R-w/2-.01, z-.045), (R-w/2, z-.020), (R+w/2, z-.020), (R+w/2+.01, z-.045), (R+w/2+.075, z-.035), (R+w/2+.09, z+.01)], 'trim', 56, caps=(False, False), smooth=50, ink=180), plate(Polygon(circ(R+w/2-.004, 56)).difference(Polygon(circ(R-w/2+.004, 56))), z-.028, z-.024, 'glowwarm', glow=1, ink=180, hull=0, line=0, bottom=True))
    for a in np.arange(5)/5*TAU: W.lamp(F, (R*.8*math.cos(a), R*.8*math.sin(a), z-.45), r, k/3.4)

# ------------------------------------------------------------------ ways through
class Pass(Way):
    """a hole in a bulkhead: round at the corners, thick round the edge"""
    def __init__(s, *a, r=.34, **k): super().__init__(*a, **k); s.r = r
    def out(s, g=0., foot=0.): return grow2(rwin(-s.w/2, s.w/2, foot, s.h, s.r, .0, 7), g) if g else rwin(-s.w/2, s.w/2, foot, s.h, s.r, .0, 7)
    def cutter(s): return front(s.out(0, .004), -s.d, s.d, 'trimdk', smooth=50, ink=180).rot('z', s.yaw).move(s.x, s.y, s.z)
    def line(s, W, F, th=.18, c='bent', wide=.13, lit=False):
        """the frame: a fat ring proud of both faces, a rubber lip, and (where there's no door) a light laid in the top of it"""
        G = F.sub(s.x, s.y, s.yaw, s.z); O = s.out(0, -.12); a = th/2; f = lambda d, y: (lambda q: np.column_stack([q[:, 0], np.full(len(q), y), q[:, 1]]))(grow2(O, d) if d else O); S_ = [(-.012, -a-.030), (.020, -a-.052), (wide-.035, -a-.052), (wide-.008, -a-.038), (wide, -a+.02)]
        for sg in (1, -1): W.add(G, face_(Soup(_q([f(d, y*sg) for d, y in S_]), c, smooth=60, ink=180), sg))
        W.add(G, inward(Soup(_q([f(-.012, -a-.030), f(-.012, a+.030)]), 'bentdk' if not lit else c, smooth=60, ink=180), O), *([inward(Soup(_q([f(-.018, -.062), f(-.018, .062)], close=False), 'seal', smooth=60, ink=180, hull=0), O).set(line=0)] if not lit else []), box(s.w, th+.10, .018, 'trimdk', hull=0).move(0, 0, -.004).set(line=0))
        if lit: t = O[2:]; u = grow2(O, -.016)[3:-1]; W.add(G, inward(Soup(_q(np.array([np.column_stack([u[:, 0], np.full(len(u), y), u[:, 1]]) for y in (-.03, .03)]), close=False), 'glowwarm', glow=1, ink=180, hull=0), O).set(line=0)); W.lamp(G, (0, 0, s.h-.3), 2.6, .30)
def drape(W, q, s0, s1, z0, z1, c=('curta', 'curtalt'), gather=0, tie=None, off=.105, amp=.030, folds=None, pinch=.62):
    """cloth, hanging. gather: which end it's pushed up to (0 the start, 1 the finish); tie: how high somebody's tied it back"""
    k = folds or max(3, int(round(abs(s1-s0)/.105))); zs = np.linspace(z0, z1, 11); w = lambda z: 1. if tie is None else 1-pinch*math.exp(-((z-tie)/.26)**2); L = s1-s0
    def at_(u, d):
        R = []
        for z in zs: v = u*w(z) if not gather else 1-(1-u)*w(z); R.append(q.inn(np.column_stack([s0+L*v, np.full(len(u), z), off+d+amp*(1.25-.45*(z-z0)/(z1-z0))*np.cos(u*k*TAU)])))
        return np.array(R)
    for i in range(k):
        u = np.linspace(i/k, (i+1)/k, 7)
        for d, sg in ((.004, 1), (-.004, -1)): p = _q(at_(u, d), close=False); W.add(q.F, Soup(p if sg < 0 else p[:, ::-1], c[i % len(c)], smooth=70, ink=180, hull=0).set(line=0))
def rod(W, q, s0, s1, z, off=.105, r=.017, c='bent', ends='bentdk', ring='trim', at_=()):
    """what it hangs on"""
    t = np.unique(np.r_[np.linspace(s0, s1, max(3, int((s1-s0)/.12)+1)), q.kinks(s0, s1)]); P = q.inn(np.column_stack([t, np.full(len(t), z), np.full(len(t), off)])); W.add(q.F, tube(P, r, c, 8, smooth=80, ink=180), *[gball(r*2.1, ends, 10, 8).move(*p).set(line=0) for p in (P[0], P[-1])])
    if len(at_): W.add(q.F, *[gball(1, ring, 8, 6, sq=(r*1.5, r*1.5, r*1.7)).move(*p).set(line=0) for p in q.inn(np.column_stack([at_, np.full(len(at_), z), np.full(len(at_), off)]))])
def face_(q, sg):
    """turn it to face -y (sg 1) or +y (sg -1), as seen by somebody in the room"""
    n = q.fn(); d = -n[:, 1]*sg+.02*np.sign(-n[:, 1]*sg+1e-9); q.P[d < 0] = q.P[d < 0][:, ::-1]; return q
def slider(W, F, p, name, c=('enam', 'enamlt'), how='split', port=.0, pz=1.42, deco=None, near=1.35, th=.075, stripe=None, star=False, inner=0., **k):
    """a door that lives in the thickness of a bulkhead. how: split, single (all one way), lift (straight up), so that whoever is on the other side, however they're made, can get through one of them"""
    G = F.sub(p.x, p.y, p.yaw, p.z); lens(W, G, name, p.h+.062, .147, star, inner=inner)
    if how == 'lift': return telescope(W, G, p, name, c, th, near, **k)
    if how == 'split': leafs(W, G, p.w, p.h, name, (c[0], c[1], c[0]), p.r, -th/2, th, stripe, port, pz, deco=deco, how=how, near=near, **k); return G
    O = grow2(p.out(), -.012); I_ = grow2(O, -.13); q = [slab(O, -th/2, th/2, c[0], .018)]
    for y0, y1, s in ((-th/2-.018, 0, -1), (0, th/2+.018, 1)):
        g = Polygon(I_); w = Point(0, pz).buffer(port+.11, 16) if port else None; g = polys(g.difference(w))[0] if port else g; o = np.array(g.simplify(.003).exterior.coords)[:-1]; o = o if g.exterior.is_ccw else o[::-1]
        if port: q += [plate_y(g, y0, y1, c[1])]
        else: q.append(slab(o, y0, y1, c[1], .014))
        if port: q += [frame2(circ(port+.075, 28)+V(0, pz), circ(port, 28)+V(0, pz), y0-.018, y1+.018, 'trim', back=True, smooth=40, ink=180), front(circ(port+.01, 28)+V(0, pz), y0-.004 if s < 0 else .01, y1+.004 if s > 0 else -.01, 'glowdoor', glow=1, ink=180, hull=0)]
    if stripe: q += [box(p.w-.10, .010, stripe[1], stripe[2] if len(stripe) > 2 else 'enamc', hull=0).move(0, y, stripe[0]).set(line=0) for y in (-th/2-.022, th/2+.022)]
    W.node(name+'L', G, q+(deco(0, -th/2-.018, th/2+.018) if deco else []), pivot=(0, 0, 0)); W.anchor('auto_'+name, G, (0, 0, 0), w=p.w, h=p.h, how=how, near=near, **k); return G
def lens(W, G, name, z, y, star=False, sides=(1, -1), w=.17, h=.036, inner=0.):
    """it lights up when the door's thinking about you"""
    o = star2p(.062) if star else rr(w, h, h/2, 0, 0, 6); W.add(G, *[slab(rr(w+.05, h+.044, h/2+.02, 0, z), *sorted((s*-(y+.004), s*-(y-.03))), 'trimdk', .007) for s in sides if not star])
    W.node(name+'_id', G, *[front(np.asarray(o)*V(s, 1)+V(0, z), *sorted((s*-(y+inner*(s > 0)+.010), s*-(y+inner*(s > 0)-.02))), 'glowwarm', glow=1, ink=180, hull=0).set(line=0) for s in sides])
def telescope(W, G, p, name, c, th, near, n=4, **k):
    """straight up, in slices, each picking up the next. It's for people with no particular width"""
    O = Polygon(grow2(p.out(), -.012)); hs = p.h/n
    for i in range(n):
        g = polys(O.intersection(sbox(-p.w, max(.02, i*hs+.004), p.w, (i+1)*hs-.004)))[0]; I_ = polys(g.buffer(-.065, join_style='round', quad_segs=4))[0]; f = lambda g_: (lambda o: o if g_.exterior.is_ccw else o[::-1])(np.array(g_.simplify(.003).exterior.coords)[:-1])
        W.node(f'{name}U{i}', G, slab(f(g), -th/2, th/2, c[0], .014), *[slab(f(I_), y0, y1, c[1], .012) for y0, y1 in ((-th/2-.018, 0), (0, th/2+.018))], *[slab(rr(.30, .030, .014, 0, i*hs+hs*.5), y0, y1, 'trim', .006) for y0, y1 in ((-th/2-.030, 0), (0, th/2+.030)) if i == 1], pivot=(0, 0, 0))
    W.anchor('auto_'+name, G, (0, 0, 0), w=p.w, h=p.h, how='lift', near=near, **k); return G
def plate_y(g, y0, y1, c):
    """a flat shape standing up, thick from y0 to y1"""
    q = plate(g, 0, y1-y0, c, bottom=True, smooth=40, ink=180, tol=.002); return q.map(lambda P: np.column_stack([P[:, 0], y1-P[:, 2], P[:, 1]]))
def plaque(W, G, x, z, c='enamc', w=.30, h=.16, y=-.02): W.add(G, slab(rr(w, h, .05, x, z), y-.02, y+.01, c, .008))

# ------------------------------------------------------------------ walls that do something
def niches(W, F, w, h, cells, c='enamc', d=.36, z0=0., r=.16, light=True):
    """shelves let into the wall. cells: (x0, x1, z0, z1, back colour). Returns their frames, standing on the bottom of each"""
    q = slab(rr(w, h, r+.08, 0, z0+h/2, 7), -d/2, d/2, c, .03); cut_ = []
    for x0, x1, a, b, k in cells: o = rwin(x0, x1, a, b, min(r, (b-a)*.45), min(r, (b-a)*.45)*.7, 5); cut_.append(front(o, -d, d/2-.05, k, smooth=50, ink=180))
    W.add(F, carve(q, *cut_).set(smooth=40, ink=180)); W.cbox(F, 0, 0, w, d, 0, z0+h, 'low'); o = []
    for x0, x1, a, b, k in cells:
        if light: glowbar(W, F, (x0+.14, -d/2+.05, b-.022), (x1-.14, -d/2+.05, b-.022), .022); W.lamp(F, ((x0+x1)/2, -d/2+.02, b-.12), max(1.3, (x1-x0)*1.2), .32); hb = b-a; W.pool(F, [[(x, d/2-.058, b-q*hb) for x in np.linspace(x0+.05, x1-.05, 5)] for q in (.05, .22, .5, .85)], np.array([.46, .34, .14, 0])[:, None]*np.array([.7, 1, 1, 1, .7]), k)
        o.append(F.sub((x0+x1)/2, .02, 0, a+.002))
    return o
def headshape(k=1.): return np.array([(-.50, -.02), (-.46, -.20), (-.32, -.20), (-.24, -.04), (-.16, -.26), (.16, -.26), (.24, -.04), (.32, -.20), (.46, -.20), (.50, -.02), (.42, .10), (.20, .17), (-.20, .17), (-.42, .10)])*k
def snap(W, F, w=.34, h=.30, who=(('skin', 0, 1.),), back='cabinll', fr='trim', a=0.):
    """a photograph of somebody related to you"""
    G = F.sub(0, 0, 0, 0); W.add(G, *[x.rot('y', a) for x in (slab(rr(w+.07, h+.07, .05), -.035, .0, fr, .010), front(rr(w, h, .03), -.040, -.034, back, ink=180, hull=0), *[front(headshape(.46*w*s)+V(x*w, .02*h), -.045-.002*i, -.041, k, ink=180, hull=0, smooth=40) for i, (k, x, s) in enumerate(who)], *[cyl(.018*s, .004, 'white', 9, hull=0).rot('x', 90).move(x*w+sx*.19*w*s, -.046-.002*i, -.02*h) for i, (k, x, s) in enumerate(who) for sx in (-1, 1)])])
def terminal(W, F, w=.62, h=.86):
    """the house, if you want to talk to it. It mostly does the shopping. F on the wall, at the height of its middle"""
    W.add(F, slab(rr(w, h, .15, 0, 0, 7), -.10, .03, 'enamc', .03), slab(rr(w-.12, .40, .10, 0, .15, 6), -.120, -.08, 'seal', .012), front(rr(w-.19, .33, .07, 0, .15, 6), -.127, -.11, 'cabinn', ink=180, hull=0))
    W.anchor('houseface', F, (0, -.131, .15), w=w-.20, h=.32)
    W.add(F, *[lathe([(.030, 0), (.030, .018), (.020, .03), (0, .032)], k, 14, smooth=60, ink=180).rot('x', 90).move(x, -.10, -.14) for x, k in ((-.17, 'enam'), (-.08, 'enamy'), (.01, 'enamt'))], *[box(.15, .010, .010, 'enamcdk', hull=0).move(.16, -.104, -.155+i*.026).set(line=0) for i in range(3)])
    W.add(F, slab(rr(.30, .085, .042, -.08, -.29, 6), -.155, -.105, 'seal', .02), *[gball(1, 'seal', 12, 9, sq=(.055, .045, .055)).move(-.08+x, -.135, -.29).set(line=0) for x in (-.115, .115)], tube(bez([(.08, -.12, -.30), (.18, -.14, -.40), (.21, -.12, -.30), (.17, -.10, -.22)], 10), .011, 'enam', 6, smooth=80, ink=180), gball(.020, 'glowteal', 9, 7, glow=1).move(w/2-.08, -.104, .385).set(line=0)); W.lamp(F, (0, -.45, .1), 1.6, .26); W.anchor('terminal', F, (0, -.13, .15))
def coat(c, k=1., long=1., y=0.):
    """somebody's, still a bit the shape of them"""
    o = np.array([(-.15, -.72*long), (.15, -.72*long), (.17, -.30), (.24, -.52), (.30, -.49), (.23, -.12), (.07, -.03), (-.07, -.03), (-.23, -.12), (-.30, -.49), (-.24, -.52), (-.17, -.30)])*k; return [slab(o, -.055*k+y, .055*k+y, c, .030, smooth=60)]
def lockers(W, F, w=2.72, h=2.12, d=.42):
    """one each, in order of height. Shoes underneath, or that's the idea. F: middle of the wall, on the floor"""
    who = (('enaml', 'plushl', 1.12, 1.22), ('enamt', 'plusht', 1.18, 1.30), ('enamy', 'hoodie', .80, .92), ('enam', 'plush', .60, .72)); n = len(who); cw = (w-.16)/n; body = slab(rr(w, h, .20, 0, h/2+.02, 7), -d/2, d/2, 'enamc', .035); cuts = []
    for i, (c, _, _, _) in enumerate(who): x = -w/2+.08+(i+.5)*cw; cuts += [front(rwin(x-cw/2+.03, x+cw/2-.03, .52, 1.66, .13, .06, 5), -d, d/2-.05, c+'dk' if c+'dk' in IDX else c, smooth=50, ink=180), front(rwin(x-cw/2+.03, x+cw/2-.03, .09, .36, .08, .08, 4), -d, d/2-.05, 'seal', smooth=50, ink=180)]
    W.add(F, carve(body, *cuts).set(smooth=40, ink=180), puck(rr(w-.06, d+.10, .12, 0, -.05), .385, .475, 'shelfin', .03)); W.cbox(F, 0, -.03, w, d+.08, 0, .48, 'low'); W.cbox(F, 0, 0, w, d, 0, h, 'low')
    for i, (c, k, s, long) in enumerate(who):
        x = -w/2+.08+(i+.5)*cw; G = F.sub(x, 0); W.add(G, slab(rr(cw-.07, .33, .08, 0, 1.87), -d/2-.022, -d/2+.01, c, .014), slab(rr(.15, .028, .013, 0, 1.75), -d/2-.045, -d/2-.01, 'trim', .008), lathe([(.018, 0), (.018, .05), (.032, .06), (.026, .08), (0, .084)], 'trim', 10, smooth=50, ink=180).rot('x', 90).move(0, .12, 1.52)); glowbar(W, G, (-cw/2+.12, -d/2+.05, 1.642), (cw/2-.12, -d/2+.05, 1.642), .020); W.lamp(G, (0, -d/2+.02, 1.5), 1.25, .26); W.pool(G, [[(q, d/2-.058, z) for q in np.linspace(-cw/2+.06, cw/2-.06, 5)] for z in (1.62, 1.42, 1.15, .80)], np.array([.50, .36, .15, 0])[:, None]*np.array([.7, 1, 1, 1, .7]), c+'dk')
        W.add(G, *[q.move(0, .06, 1.50) for q in coat(k, .74 if s > 1 else .62, .84*long if s > 1 else .92)]); e = (('plushn', 0), ('shelfindk', 1), ('white', 2), ('enamt', 3))[i]; [W.add(G, *shoe_(e[0], (1.15, 1.25, .92, .70)[i]).move(sx*.105+(.03 if i == 3 and sx > 0 else 0), -.05-(.10 if i == 2 and sx > 0 else 0), .095)) for sx in (-1, 1)]
    icon = (lambda G: W.add(G, front(circ(.060, 18)+V(0, 1.92), -d/2-.032, -d/2-.018, 'enamc', ink=180, hull=0)), lambda G: W.add(G, slab(rr(.17, .075, .035, 0, 1.92), -d/2-.034, -d/2-.018, 'enamc', .006)), lambda G: W.add(G, front(star2p(.085)+V(0, 1.92), -d/2-.032, -d/2-.018, 'white', ink=180, hull=0)), lambda G: W.add(G, *[front(circ(r, 14)+V(x, 1.92+z), -d/2-.032, -d/2-.018, 'enamy', ink=180, hull=0) for x, z, r in ((0, -.01, .045), (-.05, .035, .022), (.05, .035, .022))])); [icon[i](F.sub(-w/2+.08+(i+.5)*cw, 0)) for i in range(n)]
    W.add(F.sub(w/2-.40, -.06, 14, .478), *satchel()); W.anchor('lockers', F, (0, -d/2, 0))
def shoe_(c, k=1.): return Grp([q.scale(k) for q in (pillow(.13, .27, .09, c, .038), pillow(.12, .13, .13, c, .04).move(0, .07, .02), puck(rr(.135, .28, .06), 0, .025, 'enamc', .008))])
def satchel(): return [pillow(.34, .16, .26, 'enamt', .05), slab(rr(.30, .15, .04, 0, .17), -.092, -.07, 'enamtdk', .010), box(.05, .02, .05, 'enamy', .006).move(0, -.095, .10), tube(bez([(-.14, 0, .24), (-.10, 0, .44), (.10, 0, .44), (.14, 0, .24)], 9), .014, 'enamtdk', 7, smooth=80, ink=180)]

def stair(W, F, n=12, rise=.265, run=.33, w=1.26, c='enamc'):
    """treads out of the wall, each with a light under its nose. F at the foot, going up towards +y"""
    for i in range(n):
        z = (i+1)*rise; W.add(F, puck(rr(w, run+.11, .10, 0, run*(i+.5)), z-.115, z, c, .035), plate(Polygon(rr(w-.18, run-.05, .06, 0, run*(i+.5)+.01)), z, z+.008, 'plusht', ink=180, hull=0, line=0)); glowbar(W, F, (-w/2+.16, run*i-.015, z-.105), (w/2-.16, run*i-.015, z-.105), .022); W.cbox(F, 0, run*(i+.5), w, run+.02, max(0, z-.40), z, 'stair')
        if i % 3 == 1: W.lamp(F, (0, run*i-.10, z-.22), 1.5, .24)
        if i: W.pool(F, [[(q, run*(i-1)+y, z-rise+.012) for q in np.linspace(-w/2+.10, w/2-.10, 4)] for y in (.02, .14, .26, .36)], [.05, .16, .34, .42], 'plusht')
    P = crom([(-w/2+.05, -.16, .86), (-w/2+.05, run*.3, rise+.88), (-w/2+.05, run*(n-1.2), (n-.7)*rise+.88), (-w/2+.05, run*(n-.3), n*rise+.90), (-w/2+.05, run*(n+.2), n*rise+.90)], 7); W.add(F, tube(P, .040, 'shelfin', 10, smooth=80, ink=180), tube([(-w/2+.05, -.16, 0), (-w/2+.05, -.16, .87)], .032, 'trim', 10, smooth=80, ink=180), lathe([(.085, 0), (.07, .035), (.03, .05)], 'trimdk', 14, smooth=60, ink=180).move(-w/2+.05, -.16, 0), *[cyl(.018, .90, 'trim', 8).move(-w/2+.05, run*(i+.5), (i+1)*rise-.01) for i in range(1, n, 2)])
    q = [(w/2+.02, -.05, -.02), (w/2+.02, run*n, n*rise-.02)]; W.add(F, tube(q, .05, 'trimdk', 8, smooth=80, ink=180)); W.anchor('way_foot', F, (0, 0, 0), 0, w=w+.04); W.anchor('way_top', F, (0, run*(n-.02), n*rise), 0, w=w+.04)

# ------------------------------------------------------------------ the bridge, which is where the sofa is
def booth(W, F, R=1.75, a0=5, a1=175, c='plush', shell='enamt', lip='enamc'):
    """a round seat in a shell, upholstered in long soft rolls. Four people, six cushions, one argument about feet"""
    A = np.radians(np.linspace(a0, a1, 40)); arc = lambda r, z, B=A: np.column_stack([r*np.cos(B), r*np.sin(B), np.full(len(B), float(z))])
    W.add(F, sweep(arc(R+.05, .07), rrect(.44, .14, .02, 1), 'seal', smooth=60, ink=180)); rows = [(R-.33, .13), (R-.345, .20), (R-.33, .25), (R+.10, .26), (R+.30, .30), (R+.33, .60), (R+.345, .90), (R+.38, .955), (R+.43, .945), (R+.455, .88), (R+.44, .50), (R+.40, .20), (R+.34, .12)]
    dn = lambda a: 1-.36*np.clip(1-np.minimum(a-A[0], A[-1]-a)/math.radians(15), 0, 1)**2; S = [np.array([(r*math.cos(a), r*math.sin(a), z if z < .55 else .55+(z-.55)*((dn(a)*.955-.55)/.405)) for r, z in rows]) for a in A]; sh_ = loft(S, shell, smooth=55, ink=180); fix_out(sh_); g = sh_.cen(); rr_ = np.hypot(g[:, 0], g[:, 1]); top_ = np.array([dn(q)*.955 for q in np.arctan2(g[:, 1], g[:, 0])]); sh_.paint(lip, (.55+(g[:, 2]-.55)*.405/np.maximum(top_-.55, .02) > .83) & (rr_ > R+.24)); W.add(F, sh_); W.add(F, Soup(_q([arc(R-.315, .125), arc(R-.27, .125)], close=False), 'glowwarm', glow=1, ink=180, hull=0).set(line=0)); [W.lamp(F, ((R-.55)*math.cos(a), (R-.55)*math.sin(a), .10), 1.5, .16) for a in np.radians(np.linspace(a0+18, a1-18, 5))]; W.pool(F, [arc(R-q, .046) for q in (.29, .42, .62, .95)], [.52, .36, .15, 0], 'plushc')
    L = math.radians(a1-a0)*R; n = 11; mid_ = math.radians((a0+a1)/2)-math.pi/2
    for i in range(n):
        x = (i+.5-n/2)*(L-.16)/n; k = (R+.27)/R; s = (L-.16)/n; q = [bend(tess2(pillow(s*k-.012, .19, .54, c, .085).move(x*k, 0, .41)), R+.21), bend(tess2(pillow(s-.010, .58, .20, c, .075).move(x, 0, .245)), R-.03)]; W.add(F, *[p.rot('z', math.degrees(mid_)) for p in q])
    for a, sg in ((A[0], -1), (A[-1], 1)): G = F.sub(R*math.cos(a), R*math.sin(a), math.degrees(a)); W.add(G, puck(rr(.86, .16, .08, .05, sg*.05), .10, .60, shell, .05), puck(rr(.74, .11, .055, .05, sg*.05), .59, .635, 'shelfin', .02))
    B = np.radians(np.linspace(a0, a1, 13))
    for a, b in zip(B[:-1], B[1:]): e = lambda r, t: (r*math.cos(t), r*math.sin(t)); W.col(F, [e(R-.28, a), e(R+.42, a), e(R+.42, b), e(R-.28, b)], 0, .46, 'low'); W.col(F, [e(R+.20, a), e(R+.42, a), e(R+.42, b), e(R+.20, b)], 0, .92, 'low')
def tess2(q, m=.12):
    """cut it fine enough to bend"""
    P, (C,) = tess(q.P, [np.repeat(q.c[:, None, None], 3, 1).astype(float)], m); r = Soup(P, C[:, 0, 0].astype(int)); return r.set(smooth=q.smooth, ink=q.ink, hull=q.hull)
def tulip(W, F, r=1., h=.70, c='enamc', rim='trim', leg='enamc'):
    W.add(F, lathe([(.46, 0), (.45, .018), (.30, .045), (.13, .11), (.075, .24), (.07, .40), (.10, .54), (.26, h-.075), (.44, h-.05)], leg, 32, smooth=60, ink=180), lathe([(r-.10, h-.055), (r-.02, h-.050), (r, h-.030), (r, h-.004), (r-.012, h+.012), (r-.03, h+.018), (0, h+.018)], [rim, rim, rim, rim, c, c], 48, smooth=50, ink=180)); W.ccyl(F, 0, 0, r*.92, 0, h+.02, 'low')
def ringrug(W, F, R, cs, z=.075, t=.026):
    """rings, like most of the planets people here come from"""
    n = len(cs)
    for i, c in enumerate(cs): r = R*(1-i/n)**.92; W.add(F, lathe([(r, 0), (r-.012, t*.7), (r-.035, t+.002*i), (0, t+.002*i)], c, 56, smooth=50, ink=180, hull=0, caps=(False, False)).move(0, 0, z).set(line=0))
def windowseat(W, F, w=2.6, d=.50, h=.46, c='plushb'):
    """under the big window, where somebody is always about to be told to come and eat"""
    W.add(F, slab(rr(w, h-.10, .10, 0, (h-.10)/2+.02), -d/2, d/2, 'enamc', .03), box(w-.12, .03, .05, 'seal').move(0, -d/2+.02, .0)); n = 3; s = (w-.06)/n
    for i in range(n): W.add(F, pillow(s-.012, d+.02, .13, c, .055).move((i-(n-1)/2)*s, -.01, h-.105))
    W.add(F, pillow(.40, .14, .34, 'plushy', .065).rot('x', -16).rot('z', 12).move(-w/2+.34, .10, h+.02), pillow(.34, .13, .30, 'plush', .06).rot('x', -18).rot('z', -8).move(-w/2+.66, .12, h+.02)); W.cbox(F, 0, 0, w, d, 0, h, 'low')

# ------------------------------------------------------------------ the galley
def galley(W, F, L=4.4, c='enamt', cl='enamtlt', top='enamc', window=(-1.9, -.35)):
    """hob, sink, an oven with opinions, and the drum that dispenses. F: middle of the counter, room towards -y. The pot, the arm and the sink are where they were"""
    d = .66; o = rr(L, d, .26, 0, 0, 7); W.add(F, puck(rr(L-.16, d-.16, .20, 0, .03), 0, .12, 'seal', .01), puck(o, .115, .875, c, .045), puck(rr(L+.10, d+.10, .31, 0, 0, 7), .865, .955, top, .035)); W.cbox(F, 0, 0, L+.08, d+.08, 0, .96, 'low'); glowbar(W, F, (-L/2+.35, -d/2+.055, .112), (L/2-.35, -d/2+.055, .112), .024); [W.lamp(F, (x, -d/2-.10, .09), 1.4, .15) for x in (-1.4, 0, 1.4)]; W.pool(F, [[(x, -d/2+q, .010) for x in np.linspace(-L/2+.30, L/2-.30, 9)] for q in (.06, -.08, -.28, -.60)], np.array([.44, .32, .13, 0])[:, None]*np.array([.4, 1, 1, 1, 1, 1, 1, 1, .4]), 'deckink')
    n = 7; s = L/n; hx = 0.
    for i in range(n):
        x = -L/2+(i+.5)*s
        if 0 < i < n-1:
            if i == n//2: continue
            W.add(F, slab(rr(s-.05, .58, .085, x, .50), -d/2-.022, -d/2+.02, cl if i % 2 else c, .014), slab(rr(.20, .034, .016, x, .72), -d/2-.050, -d/2-.01, 'trim', .009))
    # the oven: a round door with something going on behind it
    W.add(F, slab(rr(s+.10, .66, .16, hx, .50, 7), -d/2-.045, -d/2+.02, 'enamc', .025), lathe([(.235, 0), (.250, .025), (.235, .055), (.195, .060), (.185, .035)], 'trim', 32, caps=(False, False), smooth=50, ink=180).rot('x', 90).move(hx, -d/2-.035, .47), front(circ(.19, 28)+V(hx, .47), -d/2-.070, -d/2-.05, 'glowoven', glow=1, ink=180, hull=0), *[cyl(.016, .30, 'trimdk', 6, hull=0).rot('y', 90).move(hx-.15, -d/2-.074, .43+k*.075) for k in range(2)], *[lathe([(.026, 0), (.026, .02), (.012, .03), (0, .03)], k, 12, smooth=50, ink=180).rot('x', 90).move(hx+x, -d/2-.045, .765) for x, k in ((-.14, 'enam'), (0, 'enamy'), (.14, 'seal'))]); W.lamp(F, (hx, -d/2-.4, .48), 1.5, .30)
    W.add(F, slab(rr(.70, .54, .10), -.012, .012, 'seal', .006).rot('x', -90).move(hx, 0, .958), *[torus(.105, .011, 'glowamber', 20, 5, glow=1, hull=.3).move(hx+a, b, .974).set(line=0) for a, b in ((-.15, -.1), (.15, .1))], lathe([(.13, 0), (.155, .02), (.16, .15), (.17, .165), (.15, .17)], 'enam', 24, smooth=50, ink=180, caps=(True, False)).move(hx+.15, .1, .975), lathe([(.165, 0), (.15, .03), (.05, .055), (0, .06)], 'enamlt', 24, smooth=50, ink=180).move(hx+.15, .1, 1.145), gball(.028, 'seal', 10, 7).move(hx+.15, .1, 1.22).set(line=0), *[pillow(.09, .035, .03, 'seal', .012).move(hx+.15+k*.205, .1, 1.08) for k in (-1, 1)])
    # the hood: it hums a bit flat
    W.add(F, loft([ring(rr(.92, .62, .20, hx, .02), 1.80), ring(rr(.96, .66, .22, hx, .02), 1.84), ring(rr(.90, .62, .20, hx, .03), 1.94), ring(rr(.52, .46, .16, hx, .10), 2.16), ring(rr(.38, .38, .15, hx, .14), 2.42), ring(rr(.38, .38, .15, hx, .14), 2.95)], ['trim', 'enam', 'enam', 'enam', 'enam'], smooth=50, ink=180), plate(Polygon(rr(.70, .40, .12, hx, .02)), 1.788, 1.79, 'glowwarm', glow=1, ink=180, hull=0, line=0, bottom=True)); W.lamp(F, (hx, -.25, 1.6), 2.4, .42)
    # the sink
    sx = -L/2+.62; W.add(F, frame2(rr(.66, .44, .15), rr(.54, .32, .10), -.014, .014, 'trim', back=True, smooth=40, ink=180).rot('x', 90).move(sx, 0, .957), plate(Polygon(rr(.54, .32, .10)), .955, .957, 'trimdk', ink=180, hull=0, line=0), tube(crom([(sx, .25, .95), (sx, .25, 1.22), (sx, .16, 1.37), (sx, .0, 1.35), (sx, -.03, 1.21)], 6), .028, 'trim', 10, smooth=80, ink=180), gball(.030, 'enam', 10, 7).move(sx+.12, .25, .985).set(line=0), gball(.030, 'enamt', 10, 7).move(sx-.12, .25, .985).set(line=0))
    # cupboards: one long capsule each side of the hood, that opens where you ask it to
    for x0, x1 in ((.62, L/2+.02),): W.add(F, slab(rr(x1-x0, .62, .28, (x0+x1)/2, 2.04, 8), -.10, .34, 'enamc', .06), *[box(.012, .012, .50, 'enamcdk', hull=0).move(x, -.102, 1.79).set(line=0) for x in np.linspace(x0, x1, 4)[1:-1]], *[slab(rr(.16, .030, .014, x, 1.83), -.125, -.09, 'trim', .008) for x in (np.linspace(x0, x1, 4)[:-1]+np.linspace(x0, x1, 4)[1:])/2]); glowbar(W, F, (x0+.22, .02, 1.722), (x1-.22, .02, 1.722), .026); W.lamp(F, ((x0+x1)/2, -.05, 1.55), 2.2, .42); W.pool(F, [[(x, .345, z) for x in np.linspace(x0+.05, x1-.05, 6)] for z in (1.70, 1.50, 1.25, .97)], [.50, .36, .20, .12], 'cabink'); W.pool(F, [[(x, y, .960) for x in np.linspace(x0+.05, x1-.15, 6)] for y in (.33, .12, -.12, -.36)], [.34, .28, .14, 0], 'enamc')
    # the drum that dispenses: turn it till the picture looks like what you want
    gx = L/2-.62; W.add(F, slab(rr(.86, .62, .20, gx, 1.32, 7), .06, .32, 'trimdk', .03), lathe([(.20, 0), (.20, .16), (.17, .19), (0, .195)], 'enamy', 32, smooth=50, ink=180).rot('x', 90).move(gx-.17, .10, 1.36), *[front(circ(.036, 12)+V(gx-.17+.125*math.cos(a), 1.36+.125*math.sin(a)), -.098, -.09, k, ink=180, hull=0) for a, k in zip(np.arange(6)/6*TAU, ('enam', 'lime', 'enamt', 'petal', 'enamc', 'plushn'))], *[lathe([(.034, 0), (.034, .06), (.016, .10)], k, 12, smooth=50, ink=180).rot('x', 180).move(gx+.15+i*.11, .02, 1.50) for i, k in enumerate(('enamc', 'lime', 'petal'))], puck(rr(.40, .16, .06, gx+.20, .0), .957, .985, 'trimdk', .010), *[q.move(gx+.21, -.0, .985) for q in mug('enamt')], gball(.022, 'glowteal', 9, 7, glow=1).move(gx+.33, .05, 1.56).set(line=0))
    for i, (k, h) in enumerate((('doughdk', .19), ('pep', .24), ('leek', .21))): W.add(F, lathe([(.066, 0), (.070, .01), (.070, h), (.060, h+.012)], 'ice', 16, smooth=50, ink=180).move(sx+.50+i*.165, .20, .957), cyl(.062, h*.72, k, 14, hull=0).move(sx+.50+i*.165, .20, .962), lathe([(.070, 0), (.070, .03), (.02, .045), (0, .045)], 'trim', 16, smooth=50, ink=180).move(sx+.50+i*.165, .20, .957+h))
def island(W, F, L=2.5, d=1.1, h=.94):
    """where breakfast happens to people"""
    W.add(F, puck(rr(L-.34, d-.34, .36, 0, 0, 8), 0, .11, 'seal', .01), puck(rr(L-.22, d-.22, .43, 0, 0, 8), .10, h-.09, 'enamc', .05), puck(rr(L-.215, d-.215, .43, 0, 0, 8), .30, .40, 'enamy', .01), puck(rr(L, d, .54, 0, 0, 9), h-.085, h, 'enamc', .036, cb='trim')); W.cbox(F, 0, 0, L, d, 0, h, 'low'); [W.lamp(F, (x, -d/2-.05, .10), 1.3, .13) for x in (-.7, .7)]
def stool(h=.62, c='plushy', r=.21): return [lathe([(.20, 0), (.19, .018), (.07, .05), (.032, .11), (.032, h-.13), (.10, h-.075)], 'trim', 22, smooth=60, ink=180), lathe([(r-.02, h-.095), (r, h-.07), (r+.005, h-.035), (r-.03, h-.005), (r*.5, h+.004), (0, h-.002)], c, 24, smooth=70, ink=180), torus(.13, .013, 'trim', 20, 6).move(0, 0, .24)]

def potted(W, F, s=1., c='enamt', kind=0):
    """a plant with a room to itself. It's asked to stay in the pot"""
    from loaf import frond2
    W.add(F, lathe([(.30, 0), (.36, .03), (.42, .30), (.43, .46), (.40, .485), (.36, .47), (.34, .42)], c, 30, smooth=60, ink=180).scale(s), cyl(.35, .02, 'soil', 20, hull=0).scale(s).move(0, 0, .40*s)); W.ccyl(F, 0, 0, .44*s, 0, 1.2*s, 'low')
    for i, (a, l, b) in enumerate(((10, 1.55, .72), (130, 1.25, .80), (250, 1.38, .70), (190, 1.95, .28), (70, 1.0, .9))): W.add(F, frond2(l*s, b*s, 'alienb' if i % 2 else 'aliena').rot('z', a).move(0, 0, .42*s))
# ------------------------------------------------------------------ upstairs
def bunkbody(W, F, w, l, X, Y):
    """a berth: one moulded tub with a gap down the side for whatever lives there, and a headboard that faces the door, because that's what people see first"""
    q = puck(rr(2*X, 2*Y, .18, 0, 0, 7), .055, .435, 'enamb', .05); W.add(F, puck(rr(2*X-.10, 2*Y-.10, .14), 0, .07, 'seal', .01), carve(q, front(rr(2*Y-.62, .235, .10, 0, .195, 6), -.34, .4, 'sealdk', smooth=50, ink=180).rot('z', -90).move(-X, 0, 0)).set(smooth=50, ink=180)); g = rr(2*Y-.62, .235, .10, 0, .195, 6)
    W.add(F, frame2(rr(2*Y-.54, .315, .14, 0, .195, 6), g, -.012, .03, 'trim', back=False, smooth=40, ink=180).rot('z', -90).move(-X, 0, 0)); H = F.sub(0, l/2+.13, 180); o = niches(W, H, 2*X, 1.155, ((-.60, -.04, .10, .53, 'enamy'), (.05, .60, .10, .53, 'cabinn'), (-.60, .60, .62, 1.05, 'enamt')), 'enamb', .27, r=.13); W.add(H, puck(rr(2*X+.02, .31, .12), 1.15, 1.182, 'shelfin', .012))
    a, b, c = o; W.add(a, *[q.rot('y', t).move(x, y, 0) for x, y, t, q in ((-.17, .02, -9, slab(rr(.20, .29, .015, 0, .145), -.012, .012, 'enam', .004)), (-.09, .0, -12, slab(rr(.20, .27, .015, 0, .135), -.012, .012, 'enamtlt', .004)), (.03, -.03, -15, slab(rr(.20, .29, .015, 0, .145), -.012, .012, 'plushl', .004)))], *[front(star2p(.05)+V(.055, .17), -.050, -.044, 'enamy', hull=0, ink=180).rot('y', -15)])
    W.add(b, *tinrobot()); W.add(c, *saucer_().move(-.36, 0, 0), *[bevel(box(.13, .16, .045, k), .008).rot('z', t).move(-.02, 0, .046*i) for i, (k, t) in enumerate((('enamy', 4), ('enam', -9), ('enamc', 6), ('plushl', -3), ('enamtdk', 12)))], lathe([(.062, 0), (.070, .02), (.070, .18), (.05, .22)], 'ice', 18, smooth=60, ink=180).move(.21, 0, 0), *[gball(r, 'glowbud', 9, 7, glow=1, hull=0).move(.21+x, y, z).set(line=0) for x, y, z, r in ((-.02, -.02, .06, .016), (.025, .0, .11, .012), (-.01, -.03, .15, .010))], lathe([(.056, 0), (.056, .03), (0, .04)], 'enam', 18, smooth=60, ink=180).move(.21, 0, .215), *shell_().move(.42, 0, 0))
    W.add(H, slab(rr(.44, .15, .05, .30, .57), -.155, -.13, 'enamc', .008).rot('y', -5, (.30, 0, .57)))
def tinrobot(): return [bevel(box(.13, .09, .14, 'enam'), .02), bevel(box(.10, .08, .09, 'enamc'), .02).move(0, 0, .15), *[gball(.014, 'seal', 8, 6).move(x, -.042, .20).set(line=0) for x in (-.024, .024)], cyl(.005, .06, 'trim', 6).move(0, 0, .24), gball(.013, 'glowred', 8, 6, glow=1).move(0, 0, .305).set(line=0), tube([(-.075, 0, .12), (-.12, -.02, .05)], .014, 'trimdk', 7), gball(.022, 'enamy', 9, 7).move(-.125, -.022, .04).set(line=0), front(circ(.024, 12)+V(0, .075), -.052, -.044, 'enamy', hull=0, ink=180), lathe([(.03, 0), (.045, .02), (.03, .04)], 'enamt', 12, smooth=60, ink=180).rot('y', 90).move(.09, 0, .02)]
def saucer_(k=1.): return Grp([q.scale(k) for q in (lathe([(.02, .05), (.08, .055), (.17, .10), (.175, .112), (.13, .135), (.07, .15)], 'trim', 26, smooth=50, ink=180), gball(1, 'enam', 14, 9, sq=(.072, .072, .062)).move(0, 0, .148).set(line=0), lathe([(.06, 0), (.05, .02), (.018, .035), (.018, .06)], 'enamy', 16, smooth=60, ink=180), *[gball(.012, 'glowamber', 7, 5, glow=1).move(.135*math.cos(a), .135*math.sin(a), .118).set(line=0) for a in np.arange(8)/8*TAU])])
def shell_(): t = np.linspace(0, 1, 26); P = np.column_stack([.085*(1-t*.86)*np.cos(t*3.1*TAU), .02+0*t-.05*t, .09+.085*(1-t*.86)*np.sin(t*3.1*TAU)]); return Grp([tube(P, .03, 'petal2', 9, smooth=80, ink=180, rs=np.linspace(.040, .010, 26))])
def shelfbody(W, F, w, h, d, z):
    """his shelves. Two of the places are being kept for something good"""
    niches(W, F, w+.08, h, ((-w/2+.05, w/2-.05, z[0], z[1]-.05, 'enamy'), (-w/2+.05, -.04, z[1], z[2]-.05, 'enam'), (.01, w/2-.05, z[1], z[2]-.05, 'cabinn'), (-w/2+.05, w/2-.05, z[2], h-.05, 'enamt')), 'enamc', d, r=.12)
def linen(W, F):
    """the warm cupboard. The cat would live here if they had a cat"""
    o = niches(W, F, .96, 1.02, ((-.40, .40, .98, 1.32, 'enamydk'), (-.40, .40, 1.40, 1.74, 'enamydk')), 'enamc', .28, z0=.80, r=.12); [W.add(f, *[pillow(ww, .19, .075, c, .034).move(x, 0, .072*i) for i, (c, ww) in enumerate(q)]) for f, qs in zip(o, ((( -.18, (('plusht', .34), ('plushc', .33), ('plushlt', .34))), (.18, (('plushl', .33), ('plushl', .34)))), ((-.18, (('plushc', .33), ('plushy', .32))), (.18, (('plush', .34), ('plushc', .33), ('plushtlt', .32)))))) for x, q in qs]
def handrail(W, F, pts, z=0., h=.92, col=True, glass=None):
    P = crom([(*p, z+h) for p in pts], 7); L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; W.add(F, tube(P, .042, 'shelfin', 10, smooth=80, ink=180), *[tube(crom([(*p, z+q) for p in pts], 7), .015, 'trim', 7, smooth=80, ink=180) for q in (.32, .60)]); n = max(2, int(round(L[-1]/.75)))
    for s in np.linspace(0, L[-1], n+1): c = [np.interp(s, L, P[:, j]) for j in range(2)]; W.add(F, cyl(.022, h, 'trim', 9).move(*c, z), lathe([(.06, 0), (.05, .025), (.025, .04)], 'trimdk', 12, smooth=60, ink=180).move(*c, z))
    if col:
        for a, b in zip(pts[:-1], pts[1:]): d = V(*b)-V(*a); d /= np.linalg.norm(d); n_ = V(-d[1], d[0])*.05; W.col(F, [V(*a)-n_, V(*b)-n_, V(*b)+n_, V(*a)+n_], z, z+h, 'rail')
def bigbed(W, F, w=1.7, l=2.1, c='plushl', c2='plushc'):
    """theirs. The ceiling light goes off if you both sigh"""
    W.add(F, puck(rr(w+.12, l+.10, .26, 0, 0, 7), 0, .10, 'seal', .01), puck(rr(w+.30, l+.24, .32, 0, 0, 8), .10, .34, 'enamc', .06), pillow(w, l, .24, 'white', .09).move(0, 0, .30)); W.lamp(F, (0, -l/2-.15, .08), 1.8, .18); W.lamp(F, (-w/2-.2, 0, .08), 1.6, .15)
    q = tess2(pillow(w+.10, l*.70, .20, c, .085).move(0, -l*.15, .41), .16); q.map(lambda P: P+np.column_stack([0*P[:, 0], 0*P[:, 0], (.028*np.sin(P[:, 0]*5+P[:, 1]*3)+.016*np.sin(P[:, 0]*3-P[:, 1]*7))*(P[:, 2] > .5)])); W.add(F, q.set(smooth=80), pillow(w+.11, .34, .10, c2, .045).move(0, l*.19, .545), *[pillow(.66, .40, .20, 'white', .085).rot('x', 16).move(x, l*.37, .52) for x in (-.42, .42)], pillow(.40, .30, .16, 'plushy', .07).rot('x', 24).rot('z', 9).move(.1, l*.28, .62))
    n = 5; s = (w+.24)/n; W.add(F, slab(rr(w+.42, 1.0, .30, 0, .70, 8), l/2+.10, l/2+.26, 'enamc', .05), *[pillow(s-.015, .13, .62, 'plushb', .06).move((i-(n-1)/2)*s, l/2+.07, .56) for i in range(n)]); glowbar(W, F, (-w/2, l/2+.12, 1.225), (w/2, l/2+.12, 1.225), .026); W.lamp(F, (0, l/2-.25, 1.35), 2.6, .42); W.pool(F, [[(x, l/2+.17, z) for x in np.linspace(-w/2-.15, w/2+.15, 9)] for z in (1.25, 1.42, 1.66, 2.05)], np.array([.48, .34, .15, 0])[:, None]*np.array([.2, .7, 1, 1, 1, 1, 1, .7, .2]), 'cabinp')
    W.cbox(F, 0, 0, w+.24, l+.24, 0, .58, 'low'); W.cbox(F, 0, l/2+.08, w+.24, .16, 0, 1.1, 'low')
def captains(W, F, c='plush'):
    """the captain's chair. It still turns. Mum reads in it, and gives orders"""
    W.add(F, lathe([(.40, 0), (.39, .02), (.20, .06), (.07, .12), (.06, .30), (.16, .36)], 'trimdk', 28, smooth=60, ink=180), pillow(.66, .62, .18, c, .08).move(0, -.02, .34), pillow(.64, .20, .74, c, .09).rot('x', -9).move(0, .30, .42), pillow(.46, .15, .24, c, .07).rot('x', -9).move(0, .42, 1.12)); [W.add(F, pillow(.13, .56, .11, 'enamc', .05).move(sx*.40, 0, .60), cyl(.028, .30, 'trimdk', 9).move(sx*.40, .08, .33)) for sx in (-1, 1)]
    W.add(F, *[gball(.020, k, 9, 7, glow=g).move(-.40+x, -.18+y, .715).set(line=0) for x, y, k, g in ((-.02, 0, 'glowred', 1), (.025, .06, 'glowteal', 1), (-.02, .11, 'enamy', 0))]); W.ccyl(F, 0, .05, .42, 0, .46, 'low')
def looped(p2, y, r, c, sq=(1., 1.), n=12, **k):
    """a fat round edge, all the way round a shape stood on its side. sq: how fat across, and how fat from front to back"""
    p = np.array(p2, float); t = np.roll(p, -1, 0)-np.roll(p, 1, 0); t /= np.linalg.norm(t, axis=1, keepdims=True)+1e-9; o = np.column_stack([t[:, 1], -t[:, 0]]); o = o if ((p-p.mean(0))*o).sum() > 0 else -o; a = np.linspace(0, TAU, n, endpoint=False)
    R = [np.column_stack([p[i, 0]+o[i, 0]*r*sq[0]*np.cos(a), y+r*sq[1]*np.sin(a), p[i, 1]+o[i, 1]*r*sq[0]*np.cos(a)]) for i in range(len(p))]; return fix_out(loft(R+[R[0]], c, caps=(False, False), smooth=80, ink=180, **k))
def ringtelly(W, F, w=1.24, h=.86, c='enamy'):
    """the television. It listens for the word 'boring'. There's no back to it: the picture comes out both sides, so the whole lane knows what's on"""
    z = 1.16; G = F.sub(0, 0, 0, z); o = np.array(rrect(w+.13, h+.13, .33, 9)); b = -h/2-.065
    W.add(F, lathe([(.34, 0), (.33, .035), (.20, .06), (.06, .10), (.045, .20), (.045, z+b-.10), (.11, z+b-.02)], 'trim', 24, smooth=60, ink=60)); W.add(G, looped(o, 0, .078, c, (1., 1.25)), looped(np.array(rrect(w-.01, h-.01, .27, 9)), -.03, .022, 'seal', n=6))
    W.add(G, *[gball(1, k, 10, 7, sq=(.030, .022, .030)).move(x, -.098, b).set(line=0) for x, k in ((.24, 'enam'), (.33, 'enamt'), (.42, 'enamc'))], slab(rr(.34, .022, .011, -.18, b), -.104, -.09, 'enamydk', .004)); W.anchor('tv6', G, (0, -.028, 0), w=w-.03, h=h-.03, both=1); W.lamp(G, (0, -.6, 0), 2.4, .20); W.ccyl(F, 0, .04, .38, 0, 1.6, 'low')
    for s, n in ((-1, 'earL'), (1, 'earR')): W.node(n, G.sub(s*.20, 0, 0, h/2+.12), tube(bez([(0, 0, 0), (s*.05, 0, .16), (s*.16, 0, .30)], 6), .014, 'trim', 6, smooth=70, ink=180), gball(.040, 'glowamber', 9, 7, glow=1).move(s*.16, 0, .31).set(line=0), gball(.032, 'trim', 8, 6).set(line=0))
