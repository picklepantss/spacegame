"""Meridian Towers from the outside: stacks of soft-cornered storeys, a city of them, and the sky they all share.

A window here is one rectangle. The game draws the room behind it (ceiling lamp, plants, somebody at a table) by following the
line of sight through the glass, so a thousand lit homes cost two triangles each.
"""
from props import *
from shell import *
from rooms import *
from kit import _quads as _q, ball as gball

ZONES = dict(lobby=1, hall=2, apt=3, bridge=4, wash=5, court=6, city=7, foren=8, after=9, sky=10, neigh=11)
class zone:
    """everything built inside the block belongs to one part of the district, so the game can leave it out when nobody can see it"""
    def __init__(s, W, n): s.W, s.n = W, n
    def __enter__(s): s.W.zone = s.n; s.old = s.W.static.grp; s.W.static.grp = ZONES[s.n]
    def __exit__(s, *a): s.W.static.grp = s.old; s.W.zone = None
def setup(W): W.glass = []; W.tubes = {}; W.flats = []; W.zglass = {}; W.zone = None; W.node_zone = {}; W.city = []
def glass_(W, F, *q): W.zglass.setdefault(W.zone, []).append((F, list(flat(q))))
def znode(W, name, F, *q, pivot=(0, 0, 0)): W.node_zone[name] = W.zone; return W.node(name, F, *q, pivot=pivot)

RG = random.Random(12)
def pane4(W, a, b, z0, z1, n, kind=0, r=.42, off=.03, seed=None):
    """one flat window between plan points a and b, facing n"""
    a, b, n = V(*a), V(*b), V(*n); w = np.linalg.norm(b-a); q = np.array([(*(a+n*off), z0), (*(b+n*off), z0), (*(b+n*off), z1), (*(a+n*off), z1)]); uv = np.array([(-w/2, -(z1-z0)/2), (w/2, -(z1-z0)/2), (w/2, (z1-z0)/2), (-w/2, (z1-z0)/2)])
    W.flats.append((q[[0, 1, 2, 0, 2, 3]].reshape(2, 3, 3), uv[[0, 1, 2, 0, 2, 3]].reshape(2, 3, 2), RG.randrange(256) if seed is None else seed, w/2, (z1-z0)/2, kind, (*n, 0), ZONES[W.zone] if W.zone else 0))
def soften(pts, r, seg=2): g = Polygon(pts); g = g.buffer(-r, join_style='mitre').buffer(r, quad_segs=seg).simplify(.02); p = np.array(g.exterior.coords)[:-1]; return p if Polygon(p).exterior.is_ccw else p[::-1]
def pebble(rx, ry, n=12, ph=0., k=2.6):
    """a rounded, slightly square plan"""
    a = np.arange(n)/n*TAU+ph; c, s = np.cos(a), np.sin(a); m = (np.abs(c)**k+np.abs(s)**k)**(-1/k); return np.stack([c*m*rx, s*m*ry], 1)
def storey(W, F, p, z, H, c, lip=.55, hull=1., line=1., deck=True, glow=True):
    """one floor of somebody's home, seen from outside: undercut, belly, shoulder"""
    o = lambda d: offs(p, d) if len(p) < 40 else np.array(Polygon(p).buffer(d).exterior.coords)[:-1]
    P = [(0, -lip), (.30, -.06), (.46, 0), (H-.72, 0), (H-.34, -.16), (H-.12, -.5)]; W.static.add(loft([ring(offs(p, d), z+h) for h, d in P], [c+'dk', c+'dk', c, c, c+'lt'], smooth=36, ink=52, hull=hull, line=line), xf=F)
def facade(W, F, p, z, z0, z1, wmin=1.7, skip=0., mar=.34, kind=None, maxw=4.2, only=None):
    """a picture window on every stretch of wall long enough to deserve one"""
    e, n = normals(p); L = np.linalg.norm(np.roll(p, -1, 0)-p, axis=1)
    for i in range(len(p)):
        if L[i] < wmin or RG.random() < skip: continue
        m = max(1, int(round(L[i]/maxw))); st = L[i]/m
        for j in range(m):
            w = min(st-mar*2, maxw); c = p[i]+e[i]*(j+.5)*st; a, b = c-e[i]*w/2, c+e[i]*w/2; A, B = F.pt(*a, z+z0), F.pt(*b, z+z1); N = F.R@V(*n[i], 0)
            if only and not only(A[:2]): continue
            pane4(W, A[:2], B[:2], A[2], B[2], N[:2], kind if kind is not None else (0 if RG.random() < .84 else 1))
def shrub(W, x, y, z, r, c=None, hull=.8, n=7, m=5):
    c = c or RG.choice(('citytr', 'citytr2', 'citytrdk')); W.static.add(gball(r, c, n, m, sq=(1, 1, .72), smooth=40, ink=180, line=0, hull=hull).rot('z', RG.uniform(0, 90)).move(x, y, z+r*.45))
def greens(W, F, p, z, d=.45, step=1.2, r=(.34, .62), part=1., hull=.7, trail=True):
    """whatever they are growing on the terrace"""
    g = Polygon(offs(p, -d)).exterior; n = int(g.length/step); a0 = RG.random()
    for i in range(n):
        if ((i/n+a0) % 1) > part: continue
        q = g.interpolate(i*step); P = F.pt(q.x, q.y, z); s = RG.uniform(*r); shrub(W, *P, s, hull=hull)
def tower(W, x, y, yaw, kind, plan_, n, H=3.4, c='tow1', z=0., detail=1, green=.5, top=True, wob=.7, skip=.06):
    """a stack: every storey slides a little on the one below, because every storey is a different family"""
    F = Frame(x, y, yaw, z); r = random.Random(int(abs(x*7+y*13+n))); hu = 1. if detail else .55; bx = np.ptp(plan_[:, 0])
    k = 1.
    for i in range(n):
        ox, oy = r.uniform(-wob, wob), r.uniform(-wob, wob); k = (1.03+.05*math.sin(i*1.9)) if kind == 'stack' else 1.10-.42*(i/n)**1.5 if kind == 'terrace' else 1.0+(.10 if i % 3 == 0 else -.06); p = plan_*k+V(ox, oy)*(1 if kind != 'slim' else .4)
        storey(W, F, p, i*H, H, c, hull=hu, line=.8 if detail else .5); facade(W, F, p, i*H, .72, H-.78, skip=skip, wmin=1.5 if detail else 1.2)
        if (r.random() < green or kind == 'terrace') and i < n-1: greens(W, F, p, (i+1)*H-.12, step=1.1 if detail else 1.9, part=r.uniform(.35, .8), r=(.32, .62) if detail else (.5, .9), hull=.7 if detail else .3)
    if top:
        p = plan_*k*.55; storey(W, F, p, n*H, H*.8, c, hull=hu); W.static.add(cyl(.12, 3.2, 'beam', 5, hull=hu).move(0, 0, n*H+H*.8-.2), gball(.22, 'coral', 7, 5, glow=1).move(0, 0, n*H+H*.8+3.0), xf=F); W.glowat(F, (0, 0, n*H+H*.8+3.0), 2.2, c='#ff8a70')
    return F
def tubebridge(W, a, b, r=1.7, step=3.4, c='mrib'):
    """somebody else's bridge, seen from ours: a lit tube with ribs"""
    a, b = V(*a), V(*b); L = np.linalg.norm(b-a); d = (b-a)/L; n = int(L/step); W.static.add(tube([a, b], r*.93, 'cream3', 12, smooth=60, ink=180, line=0, hull=.6))
    for i in range(n+1): p = a+d*L*i/n; W.static.add(tube([p-d*.22, p+d*.22], r*1.06, c, 12, smooth=60, ink=60))
    for i in range(n):          # the glass, and who is in it
        p, q = a+d*(L*i/n+.34), a+d*(L*(i+1)/n-.34); s = V(d[1], -d[0], 0)
        for g in (1, -1): A, B = (p, q) if g > 0 else (q, p); pane4(W, (A+s*g*r*.95)[:2], (B+s*g*r*.95)[:2], p[2]-.75, p[2]+.85, (s*g)[:2], 2)
def sky(W, C=(0, 12), R=118., H=96., n=16):
    """the frame of the sphere: far away, enormous, holding up the night"""
    P = lambda a, e: V(C[0]+R*math.cos(a)*math.cos(e), C[1]+R*math.sin(a)*math.cos(e), H*math.sin(e))
    sec = np.array([(-.9, -.8), (.9, -.8), (.9, .5), (.45, .8), (-.45, .8), (-.9, .5)])
    for i in range(n): a = TAU*(i+.5)/n; W.static.add(sweep([P(a, e) for e in np.linspace(-.04, 1.30, 15)], sec*1.25, 'lattice', up=(math.cos(a), math.sin(a), .3), smooth=30, ink=50, hull=.4, line=.6))
    for e, k in ((.17, .8), (.40, .8), (.66, .7), (.95, .7), (1.30, 1.2)): W.static.add(sweep([P(TAU*i/64, e) for i in range(64)], sec*k, 'latticedk', closed=True, smooth=30, ink=50, hull=.4, line=.6))
    for i in range(n):
        for e in (.17, .40, .66): p = P(TAU*(i+.5)/n, e)*V(.985, .985, 1); W.static.add(gball(.5, 'lampglow', 6, 4, glow=1, hull=0, line=0).move(*p)); W.glowat(I, p, 3.4)
