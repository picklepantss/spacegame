"""World container: static geometry, movable nodes, colliders, lamps, windows and anchors, all placed through frames."""
import random
from kit import *

class Frame:
    """local space with the front facing -y; yaw in degrees, counter-clockwise from above"""
    def __init__(s, x=0, y=0, yaw=0, z=0, parent=None): s.o = V(x, y, z); s.R = rotm('z', yaw); s.yaw = yaw; s.p = parent
    def __call__(s, P): q = np.asarray(P, float)@s.R.T+s.o; return s.p(q) if s.p else q
    def pt(s, *a): return s(V(*a)[None])[0]
    def dir(s): return s.yaw+(s.p.dir() if s.p else 0)
    def sub(s, x=0, y=0, yaw=0, z=0): return Frame(x, y, yaw, z, s)
I = Frame()
def r3(a): return [round(float(x), 3) for x in a]
def g3(p): return r3((p[0], p[2], -p[1]))          # to three.js axes

class World:
    def __init__(s): s.static = Model(); s.dyn = {}; s.win = Model(); s.nwin = 0; s.bubble = []; s.cols = []; s.lamps = []; s.anch = {}; s.rng = random.Random(4); s.glow = []; s.doors = []; s.panes = []; s.floors = []; s.water = []; s.inst = {}; s.folk = []; s.live = False; s.pools = []
    def add(s, F, *q): s.static.add(*q, xf=F); return s
    def pool(s, F, P, K, c, light='#ffe0ac', keep=.45):
        """what a small lamp does to whatever's right beside it. P: a grid of points (m, n, 3) lying on the surface, K: how strong it is at each of them, c: the paint under it"""
        P, K = np.asarray(P, float), np.asarray(K, float); K = np.broadcast_to(K if K.ndim == 2 else K[:, None], P.shape[:2]); w = F(P.reshape(-1, 3)).reshape(P.shape); m, n = K.shape; h = light.lstrip('#'); L = np.array([int(h[i:i+2], 16) for i in (0, 2, 4)])/255.; a = np.array(rgb(c))/255.; col = L*(keep+(1-keep)*a)*255
        for i in range(m-1):
            for j in range(n-1):
                q = [(i, j), (i, j+1), (i+1, j+1), (i+1, j)]
                for t in ((0, 1, 2), (0, 2, 3)):
                    e = [q[x] for x in t]
                    if max(K[x] for x in e) > .004: s.pools.append(([w[x] for x in e], [K[x] for x in e], col))
        return s
    def disc(s, F, x, y, z, r, k, c, n=28, soft=.35, **o):
        """a round one, on the floor"""
        a = np.linspace(0, TAU, n+1); R = np.array([0, .30, .62, 1-soft*.45, 1.])*r; s.pool(F, [[(x+q*math.cos(t), y+q*math.sin(t), z) for t in a] for q in R], np.array([1., .94, .72, .34, 0])*k, c, **o); return s
    def line(s, F, pts, w=1., closed=False, sway=None): s.static.line(F(np.asarray(pts, float)), w, closed, sway)
    def node(s, name, F, *q, pivot=(0, 0, 0)):
        """a movable object; geometry stays in its local frame, the node carries position and yaw"""
        m = s.dyn.setdefault(name, [Model(), None, 0]); m[0].add(*[x.copy().move(*(-V(*pivot))) for x in flat(q)]); m[1] = F.pt(*pivot); m[2] = F.dir(); return m
    def window(s, F, *q, off=False, extra=(), same=None):
        i = s.nwin if same is None else same; s.nwin += same is None
        for x in flat(q): x = x.copy(); x.glow = 1; x.win = i; s.win.add(x, xf=F)
        for x in extra: x = x.copy(); x.glow = 1; x.win = i; s.win.add(x, xf=F)
        return i
    def col(s, F, pts, z0, z1, tag=''):
        P = F(np.column_stack([np.asarray(pts, float), np.zeros(len(pts))])); zo = F.pt(0, 0, 0)[2]; s.cols.append(dict(p=[[round(float(a), 3), round(float(-b), 3)] for a, b, _ in P], y0=round(z0+zo, 3), y1=round(z1+zo, 3), **({'t': tag} if tag else {})))
    def cbox(s, F, cx, cy, w, d, z0, z1, tag=''): x, y = w/2, d/2; s.col(F, [(cx-x, cy-y), (cx+x, cy-y), (cx+x, cy+y), (cx-x, cy+y)], z0, z1, tag)
    def ccyl(s, F, cx, cy, r, z0, z1, tag=''): p = F.pt(cx, cy, 0); s.cols.append(dict(c=[round(float(p[0]), 3), round(float(-p[1]), 3), r], y0=round(z0+p[2], 3), y1=round(z1+p[2], 3), **({'t': tag} if tag else {})))
    def lamp(s, F, p, r, k=1.): s.lamps.append([*F.pt(*p), r, k, s.static.grp])      # the last number is the household it belongs to
    def glowat(s, F, p, size, kind='halo', c='#ffd98a'): s.glow.append(dict(p=g3(F.pt(*p)), s=size, k=kind, c=c))
    def anchor(s, name, F, p=(0, 0, 0), yaw=0, **k): s.anch[name] = dict(p=g3(F.pt(*p)), yaw=round(math.radians(F.dir()+yaw), 4), **k)
def flat(q):
    for x in q:
        if isinstance(x, (list, tuple)): yield from flat(x)
        elif x is not None: yield x

class Grp(list):
    def _each(s, f, *a, **k): return Grp([getattr(q, f)(*a, **k) for q in s])
    def move(s, *a, **k): return s._each('move', *a, **k)
    def rot(s, *a, **k): return s._each('rot', *a, **k)
    def scale(s, *a, **k): return s._each('scale', *a, **k)

# ------------------------------------------------------------------ outline helpers (xz outlines seen from the front)
def frame2(o, i, y0, y1, c, back=False, **k):
    """a flat frame between two outlines with equal point counts, y0 near, y1 far"""
    n = len(o); f = lambda p, y: np.column_stack([np.asarray(p)[:, 0], np.full(n, y), np.asarray(p)[:, 1]]); A, B, C, D = f(o, y0), f(i, y0), f(o, y1), f(i, y1); j = np.arange(n); j2 = (j+1) % n
    face = np.concatenate([np.stack([A[j], A[j2], B[j2]], 1), np.stack([A[j], B[j2], B[j]], 1)])
    P = [face, _q([C, A]), _q([D, B])[:, ::-1]]
    if back: P.append(np.concatenate([np.stack([C[j], C[j2], D[j2]], 1), np.stack([C[j], D[j2], D[j]], 1)])[:, ::-1])
    return Soup(np.concatenate(P), c, **k)
from kit import _quads as _q
def at(p2, x=0, z=0): return np.asarray(p2)+V(x, z)
def panel(p2, y, c, **k): p = np.asarray(p2); v = np.column_stack([p[:, 0], np.full(len(p), y), p[:, 1]]); m = v.mean(0); return Soup(np.stack([np.broadcast_to(m, v.shape), v, np.roll(v, -1, 0)], 1), c, **k)
def rectp(w, h, x=0, z=0): return np.array([(x-w/2, z), (x+w/2, z), (x+w/2, z+h), (x-w/2, z+h)])
def bar(x0, z0, x1, z1, y0, y1, w, c, **k):
    d = V(x1-x0, z1-z0); d = d/np.linalg.norm(d); n = V(d[1], -d[0])*w/2; a, b = V(x0, z0), V(x1, z1); return front([a+n, b+n, b-n, a-n], y0, y1, c, **k)
def pools(W, g):
    """all of them in one go: position, the colour that comes off the surface, and how much of it"""
    if not W.pools: return
    P = np.array([q[0] for q in W.pools], float); f = np.cross(P[:, 1]-P[:, 0], P[:, 2]-P[:, 0]); ok = np.linalg.norm(f, axis=1) > 1e-7; P, f = P[ok], f[ok]; Q = [q for q, o in zip(W.pools, ok) if o]
    m = Model(); m.P = P; m.C = np.array([[q[2]]*3 for q in Q], float); m.AO = np.array([q[1] for q in Q], float); m.N = np.zeros_like(P)+V(0, 0, 1); m.S = m.N.copy(); m.F = np.zeros((len(P), 3, 4)); m.L = np.zeros((0, 2, 3)); m.LW = np.zeros((0, 2, 2)); g.add('pools', m, ink=False); print('  pools of light:', len(P), 'triangles')
