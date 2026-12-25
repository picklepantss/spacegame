"""Big soft shapes.

The same streets, doors, seats and people as street.py and lane.py, drawn with a fatter pencil and far fewer strokes. What a house is
allowed here: one body in one colour, a rubber bumper to stand on, one big window with a fat frame, one front door in a colour nobody
else has, a porch light that is also the house number, and one idea. If it wants a second idea it has to give something back.
"""
import os, sys
from street import *
from kit import _quads as _q, ball as gball
import shell, rooms, garden, lane as LN
from props import scooter

HERE = os.path.dirname(os.path.abspath(__file__)); ARC = 6
# body colours: (shade, body, light)
CREAM, BUTTER, PEACH, ROSY, LILAC, SKYW, MINTY, PISTA = [(n+'dk', n, n+'lt') for n in ('hwcream', 'hwbutter', 'hwpeach', 'hwrose', 'hwlilac', 'hwsky', 'hwmint', 'hwpista')]
FRM = ('frm', 'frmdk')

# ------------------------------------------------------------------ outlines
def arcring(cs, r, d=0., n=ARC):
    """a polygon with round corners, grown by d. n + 1 points a corner: the last of one and the first of the next share a wall"""
    cs = np.asarray(cs, float); e, nn = normals(cs); P, N, R = [], [], []
    for i in range(len(cs)):
        a, b = nn[i-1], nn[i]; sw = math.acos(np.clip(a@b, -1, 1)); m = a+b; m /= np.linalg.norm(m); q = max(r[i]+d, .05); c = cs[i]+(a+b)/(1+a@b)*d-m*q/math.cos(sw/2); t = math.atan2(a[1], a[0])+sw*np.linspace(0, 1, n+1)
        u = np.stack([np.cos(t), np.sin(t)], 1); P.append(c+u*q); N.append(u); R += [q]*(n+1)
    return np.concatenate(P), np.concatenate(N), np.array(R)
def rwin(s0, s1, z0, z1, r=.6, rb=None, seg=8):
    """a round-cornered opening in wall coordinates, counter-clockwise from bottom left"""
    k = min(s1-s0, z1-z0)/2-1e-3; r = min(r, k); rb = r if rb is None else min(rb, k); o = []
    for cx, cz, q, a0 in ((s0+rb, z0+rb, rb, 180), (s1-rb, z0+rb, rb, 270), (s1-r, z1-r, r, 0), (s0+r, z1-r, r, 90)):
        if q < .02: o.append((cx, cz)); continue
        o += [(cx+q*math.cos(math.radians(a0+90*i/seg)), cz+q*math.sin(math.radians(a0+90*i/seg))) for i in range(seg+1)]
    return np.array(o, float)
def oval(s, z, a, b=None, n=28): t = np.arange(n)/n*TAU-math.pi*.75; return np.stack([s+a*np.cos(t), z+(b or a)*np.sin(t)], 1)
def rcrect(s0, s1, z0, z1, ch=.4):
    """crect, with the corners rounded instead of cut off"""
    a, b = ch if isinstance(ch, tuple) else (ch, ch); lim = .499*min(abs(s1-s0), abs(z1-z0)); o = []
    for cx, cz, r, sx, sz, a0 in ((s0, z0, a, 1, 1, 180), (s1, z0, a, -1, 1, 270), (s1, z1, b, -1, -1, 0), (s0, z1, b, 1, -1, 90)):
        if r <= 0: o.append((cx, cz)); continue
        r = min(r*1.25, lim); o += [(cx+sx*r+r*math.cos(math.radians(a0+30*i)), cz+sz*r+r*math.sin(math.radians(a0+30*i))) for i in range(4)]
    return np.array(o, float)
def loafprof(H, top=1., belly=0., rz=None, sw=0., n=6):
    """(height, offset): round underneath, round on top, and a little fat in the middle"""
    rz = top if rz is None else rz; P = [(belly*(1-math.cos(a)), -belly*(1-math.sin(a))) for a in np.linspace(0, math.pi/2, n)] if belly else [(0, 0)]
    a, b = P[-1][0], H-rz; P += [(z, 0) for z in np.linspace(a, b, max(2, int((b-a)/.7)+1))[1:-1]] if b-a > .9 else []; P += [(b+rz*math.sin(t), -top*(1-math.cos(t))) for t in np.linspace(0, math.pi/2, n+1)]
    o = []
    for z, q in P:
        if not o or z-o[-1][0] > 1e-4 or abs(q-o[-1][1]) > 1e-4: o.append((z, q+sw*math.sin(math.pi*min(z/H, 1))))
    return o

# ------------------------------------------------------------------ the loaf
class Soft(Shell):
    """a Shell with round corners and round shoulders. Everything set into it is still drawn in wall coordinates, and lies back with the wall where the wall lies back"""
    TINT = None; TRIM = None
    def __init__(s, W, F, cs, z, H, c=('hulldk', 'hull', 'hulllt'), prof=None, lean=0., t=T_, fl=.06, cl=.30, ch=.9, inside=('floorin', 'wallin', 'ceilin'), hollow=True, bat=0., own=False, trim=None, sq=None):
        s.sq = sq
        if not own:                                       # somebody else's Shell: keep how deep it tucks in and how round it is, forget the ledges
            b, q = max(-prof[0][1], 0) if prof else .34, -prof[-1][1] if prof else .78; prof = loafprof(H, np.clip(q*1.25, .55, 1.15), min(b, .9) if z > 1 else 0)
        super().__init__(W, F, cs, z, H, s.TINT if s.TINT and not own else c, prof, lean, t, fl, cl, ch, inside, hollow, bat); s.tc = trim or s.TRIM or FRM
        q = [(*k[:2], max(k[2], .52)) if len(k) > 2 and hollow else k for k in cs]; s.cs = np.array([k[:2] for k in q], float); _, nn = normals(s.cs); w = np.array([k[2] if len(k) > 2 else ch for k in q], float)
        s.cr = np.array([w[i]/math.tan(math.acos(np.clip(nn[i-1]@nn[i], -1, 1))/2) for i in range(len(q))])      # tangent length -> radius
        s.dp, s.dn, s.dR = arcring(s.cs, s.cr); s.dL = np.linalg.norm(np.roll(s.dp, -1, 0)-s.dp, axis=1); s.dS = np.r_[0, np.cumsum(s.dL)]; s.Lt = s.dS[-1]; n = len(s.dp); k = np.array([j for i in range(len(q)) for j in (i*(ARC+1), i*(ARC+1)+ARC)])
        s.p = s.dp[k]; s.e, s.n = normals(s.p); s.mi = mitre(s.p); s.S = np.r_[s.dS[k], s.Lt]; s.L = np.diff(s.S); s.kc = np.array([j for i in range(len(q)) for j in (i*(ARC+1), i*(ARC+1)+2, i*(ARC+1)+4, i*(ARC+1)+ARC)])
        s.pz, s.po = np.array([a for a, _ in s.prof]), np.array([b for _, b in s.prof])
        mid = np.gradient(s.po, s.pz) if len(s.pz) > 2 else np.zeros(len(s.pz)); s.pg = np.clip(mid, -6, 6)
    def warp(s, P):
        P = np.array(P, float)
        if s.sq is not None: P[:, :2] = s.mc+(P[:, :2]-s.mc)*s.sq(P[:, 2])
        return super().warp(P)
    def ringat(s, d, z): return s.warp(ring(arcring(s.cs, s.cr, d)[0], z))
    def inset(s, z): return np.interp(z, s.pz, s.po)
    def m(s, Q):
        Q = np.asarray(Q, float).reshape(-1, 3); t = Q[:, 0] % s.Lt; n = len(s.dp); k = np.clip(np.searchsorted(s.dS, t+1e-6, 'right')-1, 0, n-1); f = np.clip((t-s.dS[k])/s.dL[k], 0, 1)[:, None]; j = (k+1) % n
        g = np.interp(Q[:, 1], s.pz, s.pg); q = 1/np.sqrt(1+g*g); o = np.interp(Q[:, 1], s.pz, s.po)+Q[:, 2]*q; z = Q[:, 1]-Q[:, 2]*g*q
        edge = (f[:, 0]*s.dL[k] < 2e-5) | ((1-f[:, 0])*s.dL[k] < 2e-5); arc = (k % (ARC+1) != ARC) | edge; o = np.where(arc, np.maximum(o, .04-s.dR[k]), o)
        return s.warp(np.column_stack([s.dp[k]*(1-f)+s.dp[j]*f+(s.dn[k]*(1-f)+s.dn[j]*f)*o[:, None], z]))
    def kinks(s, a, b): return sorted(x for m in (-1, 0, 1) for x in s.dS[:-1]+m*s.Lt if a+1e-4 < x < b-1e-4)
    def seams(s, *a, **k): pass
    def frm(s, q, z=0., off=0.):
        P = s.m([(q, z, off)])[0]; t = q % s.Lt; n = len(s.dp); k = min(int(np.searchsorted(s.dS, t+1e-6, 'right'))-1, n-1); f = (t-s.dS[k])/s.dL[k]; u = s.dn[k]*(1-f)+s.dn[(k+1) % n]*f; return s.F.sub(P[0], P[1], math.degrees(math.atan2(u[0], -u[1])), P[2])
    # ---------------------------------------------------------------- mass
    def body(s): return loft([s.ringat(o, z) for z, o in s.prof], s.c[1], smooth=50, ink=50)
    def cavity(s, g=0.):
        z0, z1 = s.fl-g, s.H-s.cl; zs = [z0, *[z for z in s.pz if z0+.15 < z < z1-.45], z1-.35, z1+g]; os_ = [float(s.inset(z))-s.t+g for z in zs]; os_[-1] = min(os_[-1], os_[-2]-.35)
        C = loft([s.ringat(o, z) for z, o in zip(zs, os_)], s.ins[1], smooth=50, ink=50); n = C.fn()[:, 2]; C.paint(s.ins[0], n < -.9); C.paint(s.ins[2], n > .9); return C
    def floor_(s): return Polygon(arcring(s.cs, s.cr, float(s.inset(s.fl))-s.t+.01)[0])
    def bumper(s, z=.17, r=.20, c='bump', out=.05):
        """what it stands on. Homes here get moved about more than anyone lets on"""
        A = np.linspace(0, TAU, 13)
        if not s.gaps: s.W.add(s.F, fix_out(Soup(_q(np.array([s.ringat(float(s.inset(z))+out+r*math.cos(a), z+r*.92*math.sin(a)) for a in A])), c, smooth=70, ink=180))); return s
        g = sorted((a % s.Lt, a % s.Lt+(b-a)) for a, b, _ in s.gaps)       # it stops for doors
        for (_, a), (b, _) in zip(g, g[1:]+[(g[0][0]+s.Lt, 0)]):
            a, b = a+.10, b-.10; t = [a, a+.03, a+.10, *[k for k in s.kinks(a+.12, b-.12)], b-.10, b-.03, b]; k = [.35, .8, 1]+[1]*(len(t)-6)+[1, .8, .35]; s.W.add(s.F, fix_out(loft([s.m([(q, z+r*.92*w*math.sin(x), out+r*w*math.cos(x)) for x in A[:-1]]) for q, w in zip(t, k)], c, smooth=70, ink=180)))
        return s
    def pipe(s, P, c='frm', w=.30, d=.18, g=0., n=6):
        """a fat round frame. From the far end of the street it is the only line that matters"""
        a = np.linspace(0, math.pi, n+1); gs = [g+w]+[g+w/2*(1+math.cos(x)) for x in a]+[g]; of = [-.14]+[d*math.sin(x) for x in a]+[-.14]; R, _ = s.rings(P, gs); return Soup(_q([s.m(np.column_stack([q, np.full(len(q), o)])) for q, o in zip(R, of)]), c, smooth=80, ink=180)
    def hole(s, P, kind=0, deep=.16, w=None, d=None, c=None):
        """a window of any shape. kind as in Shell.window. Returns its number"""
        W, F = s.W, s.F; lo, hi = P.min(0), P.max(0); k = min(hi-lo); w = float(np.clip(.11*k+.09, .13, .36)) if w is None else w; d = w*.62 if d is None else d; c = c or s.tc[0]
        s.cuts.append(s.solid(P, [(-s.t-.6, 0), (-deep, 0), (0, .01), (.5, .12)], s.tc[1], smooth=50, ink=60)); W.add(F, s.frame(P, -s.t-.02, -deep+.02, .07, s.tc[1], .02, smooth=50, ink=60))
        (G,), K = s.rings(P, (-.035,)); T = s.fan(G, -deep-.06, K).reshape(-1, 3); m = (G.max(0)+G.min(0))/2; Q = s.uvof(G, K); i = W.nwin; W.nwin += 1; w and W.add(F, s.pipe(P, c, w, d)); W.panes.append((F(T).reshape(-1, 3, 3), Q-m, i, np.ptp(G, axis=0)/2, kind)); return i
    def window(s, s0, s1, z0, z1, ch=.4, kind=0, deep=.16, rim=None, sill=True, open_=None, wide=.10, trim=None, edge=None, splay=None):
        k = min(s1-s0, z1-z0); return s.hole(oval((s0+s1)/2, (z0+z1)/2, (s1-s0)/2, (z1-z0)/2) if k < .95 and max(s1-s0, z1-z0) < k*1.35 else rwin(s0, s1, z0, z1, max(ch*1.5, k*.34)), 0 if kind == 5 and False else kind, deep, c=rim if rim in ('coral', 'mustard', 'aqua', 'grape', 'lime') else None)
    def post(s, *at_, z0=0, z1=1, r=.10, c=None):
        for q in at_: s.W.add(s.F, tube(s.m([(q, z0-.05, -.13), (q, (z0+z1)/2, -.13), (q, z1+.05, -.13)]), r, c or s.tc[0], 9, smooth=70, ink=180))
    # ---------------------------------------------------------------- solid things
    def coarse(s, d): return arcring(s.cs, s.cr, d)[0][s.kc]
    def roof(s, d=.5, lo=.32): s.W.col(s.F, s.warpxy(s.coarse(-d), s.H), s.z+s.H-lo, s.z+s.H, 'roof')
    def col(s, top=True, tag='wall'):
        a = s.z+.1 if s.z > 1 else 0; e = [0, min(2.7, s.H*.55), s.H*.8, s.H-.12]
        for i, (lo, hi) in enumerate(zip(e[:-1], e[1:])):
            if hi-lo > .05: s.W.col(s.F, s.warpxy(s.coarse(float(s.inset(lo if i else max(lo, 1.2)))), lo+.2), a if i == 0 else s.z+lo, s.z+hi, tag)
    def walls(s, lo=None, hi=None, tag='wall'):
        W, F = s.W, s.F; o, q = s.warpxy(s.coarse(.02)), s.warpxy(s.coarse(-s.t)); z0, z1 = s.z if lo is None else lo, s.z+s.H-.3 if hi is None else hi; n = len(o); S = np.r_[s.dS[s.kc], s.Lt]; L = np.diff(S)
        for k in range(n):
            j = (k+1) % n; cu = sorted([(max(a-S[k]-m*s.Lt, 0), min(b-S[k]-m*s.Lt, L[k]), h) for a, b, h in s.gaps for m in (-1, 0, 1) if a-m*s.Lt < S[k+1]-1e-3 and b-m*s.Lt > S[k]+1e-3]); at_ = lambda A, t, k=k, j=j: A[k]+(A[j]-A[k])*t/L[k]; u = 0.
            for a, b, h in cu+[(L[k], L[k], 0)]:
                if a-u > .02: W.col(F, [at_(o, u), at_(o, a), at_(q, a), at_(q, u)], z0, z1, tag)
                if h: W.col(F, [at_(o, a), at_(o, b), at_(q, b), at_(q, a)], s.z+h, z1, tag)
                u = b
def mass(W, F, x0, y0, x1, y1, z, H, c, r=1.5, top=1.1, belly=0., rz=None, sw=0., **k): return Soft(W, F, rect(x0, y0, x1, y1, r if isinstance(r, (tuple, list)) else (r,)*4), z, H, c, loafprof(H, top, belly, rz, sw), own=True, **k)
def bay2(q): return q.floor_() if isinstance(q, Soft) else Polygon(offs(q.p, -q.t+.01))

# ------------------------------------------------------------------ doors
DIGIT = {0: [[(.31+.31*math.cos(a), .5+.5*math.sin(a)) for a in np.linspace(0, TAU, 17)]], 1: [[(.10, .80), (.36, 1), (.36, 0)]], 2: [[(.03, .78), (.16, .97), (.44, .97), (.59, .78), (.52, .54), (.02, 0), (.62, 0)]], 3: [[(.04, .86), (.22, .99), (.44, .96), (.55, .77), (.42, .56), (.24, .54)], [(.24, .54), (.48, .50), (.61, .27), (.46, .04), (.20, .0), (.0, .14)]], 4: [[(.48, 0), (.48, 1), (0, .30), (.66, .30)]], 5: [[(.55, 1), (.10, 1), (.05, .56), (.32, .64), (.57, .48), (.58, .20), (.38, .01), (.14, .0), (0, .13)]],
    6: [[(.52, .97), (.22, .74), (.03, .36), (.12, .07), (.34, 0), (.56, .10), (.60, .36), (.42, .54), (.14, .48)]], 7: [[(.0, 1), (.60, 1), (.20, 0)]], 8: [[(.31+.23*math.cos(a), .76+.23*math.sin(a)) for a in np.linspace(-math.pi/2, 1.5*math.pi, 13)], [(.31+.30*math.cos(a), .27+.27*math.sin(a)) for a in np.linspace(math.pi/2, 2.5*math.pi, 13)]], 9: [[(.10, .03), (.40, .26), (.59, .64), (.50, .93), (.28, 1), (.06, .90), (.02, .64), (.20, .46), (.48, .52)]]}
def number(n, h, c='bump', r=.045):
    o = []; x = 0.
    for k in str(n): o += [tube([((x+a)*h, 0, b*h) for a, b in st], r, c, 7, smooth=70, ink=180, hull=.4) for st in DIGIT[int(k)]]; x += .94
    w = (x-.94+.62)*h; return [q.move(-w/2, 0, -h/2) for q in o]
def porch(W, G, n, x, z=1.95, r=.34):
    """the porch light is the house number. It saves a screw"""
    H = G.sub(x, .02, 0, z); W.add(H, lathe([(r+.10, 0), (r+.10, .10), (r+.02, .17)], 'bump', 22, smooth=40, ink=60).rot('x', 90), lathe([(r, .10), (r, .20), (r*.72, .30), (.02, .33)], 'lampglow', 22, glow=1, smooth=70, ink=180, caps=(False, False)).rot('x', 90), *[q.move(0, -.33, 0) for q in number(n, r*1.02 if n < 10 else r*.86)]); W.lamp(H, (0, -.8, 0), 5.0, .95); W.glowat(H, (0, -.36, 0), 1.5)
def leaves2(w, h, col, name, W, G, glass=False, y=(.13, .21), lock=False, R=None):
    """two halves with one round window between them"""
    a, b = y; R = min(w*.46, h*.4) if R is None else R; w_ = w-.06; H = h-.03; dk = {'gasket': 'gasketdk'}.get(col, col)
    arc = [(-w_/2+R*(1-math.cos(t)), H-R*(1-math.sin(t))) for t in np.linspace(0, math.pi/2, 8)]; L = np.array([(-w_/2, .02), (0, .02), (0, H), *[p for p in arc[::-1] if p[0] < -1e-3]])
    pr = .165*w+.03; pz = min(h*.64, 1.62) if h < 3.4 else h*.60; t = np.linspace(math.pi/2, 1.5*math.pi, 12); half = lambda q: np.array([(q*math.cos(x), pz+q*math.sin(x)) for x in t])
    for sx, n in ((-1, 'L'), (1, 'R')):
        f = (lambda p: p) if sx < 0 else (lambda p: (np.asarray(p)*V(-1, 1))[::-1])
        if glass:
            m = L.mean(0); i = (L-m)*V(.66, .84)+m; W.node(name+n, G, frame2(f(L), f(i), a, b, col, back=True, ink=50, smooth=40), pivot=(0, (a+b)/2, 0)); W.glass.append((G, panel(f((L-m)*V(.70, .86)+m), 0, 'window'), name+n)); continue
        q = [front(f(L), a, b, col, ink=50, smooth=40)]
        for y0, y1, s in ((a-.05, a+.01, -1), (b-.01, b+.05, 1)): q += [front(f(half(pr+.085)), y0, y1, 'frm', ink=50, smooth=40), front(f(half(pr)), y0+(-.02 if s < 0 else .0), y1+(.02 if s > 0 else 0), 'lampglow', glow=1, ink=180, hull=0)]
        W.node(name+n, G, *q, pivot=(0, (a+b)/2, 0))
    W.anchor('auto_'+name, G, (0, (a+b)/2, 0), w=w, **({'lock': 1} if lock else {}))
def door2(sh, q, w=1.9, h=2.5, col='coral', name=None, z=None, plates=True, rim=None, glass=False, lock=False, y=(.13, .21), reveal='wallin2', deep=1.3):
    """a front door: round at the top, fat round the edge, and one button"""
    W, F = sh.W, sh.F; z = (sh.fl if sh.fl < 1 else .06) if z is None else z; R = min(w*.46, h*.4); P = rwin(q-w/2, q+w/2, z, z+h, R, .0, 7); sh.cuts.append(sh.solid(P, [(-sh.t-(.6 if sh.hollow and sh.fl < 1 else deep), 0), (-.12, 0), (0, .01), (.5, .06)], reveal, smooth=50, ink=60)); W.add(F, sh.frame(P, -sh.t-.03, -.02, .06, sh.tc[1], .03, smooth=50, ink=60))
    if plates: W.add(F, sh.pipe(rwin(q-w/2, q+w/2, z-.9, z+h, R, .0, 7), sh.tc[0], .30, .22, .02))
    sh.gap(q-w/2+.08, q+w/2-.08, z+h); G = sh.frm(q, z); name and leaves2(w, h, col, name, W, G, glass, y, lock, R)
    if plates: W.add(G.sub(w/2+.17, -.13, 0, 1.18-z), lathe([(.10, 0), (.10, .07), (.07, .12), (.01, .13)], 'mustard', 14, smooth=70, ink=60).rot('x', 90))
    return G
def step(W, G, w=2.6, d=.95, h=.14, c='pave'): W.add(G, bevel(plate(Polygon(rwin(-w/2, w/2, -d-.25, .3, .5, .5)), -.06, h, c, ink=50, smooth=40), .05, 2))
def entrance(W, sh, dx, col, num, w=1.8, h=2.42, side=1, lampz=1.95, lampx=None, **k):
    """door, step, light, number: the whole of the front of anybody's life"""
    G = door2(sh, fs(sh, dx), w, h, col, 'front%d' % num, lock=True, **k); W.anchor('door%d' % num, G, (0, -.55, 0)); porch(W, sh.frm(fs(sh, dx+side*(lampx or w/2+.86)), 0), num, 0, lampz); return G

# ------------------------------------------------------------------ indoors, seen from the pavement: one lamp, one table, one thing on the wall
def boards2(W, F, poly, z=.0, c='floorin2', step=.42, along='x', w=.45): W.add(F, plate(poly, z, z+.012, c, ink=180, line=0, hull=0))
def shelves2(W, F, w=1.8, h=2.0, rows=4, seed=0, c='trimin', back='wallin2', d=.34):
    """three shelves with room left on them"""
    o = rcrect(-w/2, w/2, 0, h, .16); i = rcrect(-w/2+.10, w/2-.10, .10, h-.10, .10); W.add(F, frame2(o, i, -d/2, d/2, c, back=True, ink=50, smooth=40), panel(i, d/2-.02, back, ink=180)); n = max(2, min(3, int(h/.62))); st = (h-.20)/n; r = random.Random(seed)
    for j in range(n):
        z = .10+j*st; j and W.add(F, box(w-.18, d-.06, .07, c).move(0, .02, z-.07)); x = -w/2+.24+r.uniform(0, max(w-1.3, 0)); k = (j+seed) % 3; q = r.choice(BOOKS_)
        if k == 0: W.add(F, *[box(.10, .20, st*.66*g, q2).move(x+.115*i_, 0, z) for i_, (g, q2) in enumerate(zip((1, .86, .95), (q, 'bone', r.choice(BOOKS_))))])
        elif k == 1: W.add(F, gball(min(.17, st*.36), q, 14, 10).move(x+.1, 0, z+min(.17, st*.36)).set(line=0))
        else: W.add(F, lathe([(.10, 0), (.15, .10), (.12, .24), (.06, .30), (.08, .34)], q, 14, smooth=60, ink=180).scale(1, 1, min(1, st*1.6)).move(x+.1, 0, z))
    W.cbox(F, 0, 0, w, d, 0, h, 'low')
BOOKS_ = ('coral', 'mustard', 'aqua', 'petal3', 'sheet', 'sage')
def lampball(W, F, x, y, z, r=.42, c='mustard', k=1., drop=.4, far=6.2):
    """a round lamp on a string: one to a room"""
    W.add(F.sub(x, y, 0, z), lathe([(r, 0), (r*.97, .12), (r*.66, .34), (.10, .44), (.06, .52)], c, 20, caps=(False, True), smooth=60, ink=70), lathe([(.01, .05), (r*.92, .05)], 'lampglow', 20, caps=(True, False), glow=1).set(line=0), gball(r*.42, 'lampglow', 12, 9, glow=1, hull=.3).set(line=0), cyl(.018, drop, 'trimin', 5, hull=.5).move(0, 0, .50)); W.lamp(F, (x, y, z-.25), far, .95*k); W.glowat(F, (x, y, z-.02), 1.1)
def picture(W, F, w=.9, h=.9, c='sheet', c2='mustard'): W.add(F, front(rcrect(-w/2, w/2, 0, h, .10), -.05, 0, 'trimin', ink=50, smooth=40), front(rcrect(-w/2+.08, w/2-.08, .08, h-.08, .07), -.06, -.04, c, ink=180, hull=0), front(at(circ(min(w, h)*.24, 16), 0, h*.5), -.066, -.058, c2, ink=180, hull=0))
def fatchair(c='cushion', k=1.): return [q.scale(k) for q in (soft_(1.0, .84, .36, c, .13, 3).move(0, .02, .06), soft_(1.0, .30, .92, c, .14, 3).move(0, .38, .10), *[soft_(.26, .84, .50, c, .12, 3).move(x, 0, .10) for x in (-.42, .42)])]
def sofa2(W, F, w=2.2, c='cushion'): W.add(F, soft_(w, .90, .38, c, .14, 3).move(0, 0, .06), soft_(w, .32, .92, c, .15, 3).move(0, .40, .08), *[soft_(.30, .92, .56, c, .14, 3).move(x*(w/2-.12), 0, .08) for x in (-1, 1)])
def table2(W, F, r=.8, h=.70, c='mustard'): W.add(F, lathe([(.36, 0), (.32, .06), (.12, .16), (.12, h-.16), (.34, h-.07)], 'trimin', 18, smooth=50, ink=60), cyl(r, .10, c, 28, bev=.035, smooth=40, ink=60).move(0, 0, h-.07))
def plates_(W, F, r, at_, z=.74):
    for i, a in enumerate(at_): x, y = r*math.cos(math.radians(a)), r*math.sin(math.radians(a)); W.add(F, cyl(.17, .03, 'white', 14).move(x, y, z), gball(1, ('pep', 'cheese', 'leek')[i % 3], 9, 6, sq=(.10, .10, .06), hull=.5).move(x, y, z+.04).set(line=0))
def rug2(W, F, r=1.6, c='coral'): W.add(F, cyl(r, .03, c, 28, ink=60, hull=.6))

# ------------------------------------------------------------------ on the roof: one thing, or nothing
def knob(W, F, z, r=.34, c='bump'): W.add(F, lathe([(r*1.25, -.12), (r*1.25, .10), (r*.7, .24)], c, 16, smooth=50, ink=60).move(0, 0, z), gball(r, 'coral', 14, 10).move(0, 0, z+.30+r*.5).set(line=0))
def aerial(W, F, z, h=1.5, c='bump', c2='coral', bend=.5): W.add(F, tube(bez([(0, 0, z-.2), (0, 0, z+h*.6), (bend, 0, z+h)], 9), .075, c, 9, smooth=70, ink=180), gball(.21, c2, 12, 9, glow=0).move(bend, 0, z+h+.12).set(line=0), lathe([(.34, -.15), (.34, .06), (.14, .18)], c, 14, smooth=50, ink=60).move(0, 0, z))
def fatrail(W, F, pts, z, h=.92, c='frm', posts=None, r=.075, closed=False):
    """a railing drawn with three strokes"""
    P = crom([(*p, z+h) for p in pts], 5, closed) if len(pts) > 2 else [(*p, z+h) for p in pts]; W.add(F, tube(P, r, c, 9, smooth=70, ink=180), *[cyl(r*.9, h, c, 9).move(p[0], p[1], z) for p in (pts if posts is None else posts)])
    for a, b in zip(pts[:-1], pts[1:]): a, b = V(*a), V(*b); n = V(-(b-a)[1], (b-a)[0]); n /= max(np.linalg.norm(n), 1e-6); n *= .08; q = [a-n, b-n, b+n, a+n]; W.col(F, q if (q[1]-q[0])[0]*(q[2]-q[0])[1]-(q[1]-q[0])[1]*(q[2]-q[0])[0] > 0 else q[::-1], z, z+h+.1, 'low')

# ------------------------------------------------------------------ the lane
def supper2(W, F, num, col='doorgreen', dx=1.95):
    """a lantern. Nine people live in it and it is always supper"""
    home(W, 0); c = PEACH; A = mass(W, F, -4.3, -3.4, 4.3, 3.4, 0, 2.95, c, r=(1.5, 1.45, 1.4, 1.4), top=.85, hollow=False); entrance(W, A, dx, col, num, 1.7, 2.3, side=-1); A.raise_(); A.col(); A.bumper()
    X, Y, R = -1.15, -1.40, 3.45; B = mass(W, F, X-R, Y-R, X+R, Y+R, 2.55, 3.55, c, r=R-.02, top=1.75, rz=1.0, belly=.55, fl=.55, cl=.45, inside=('floorin2', 'wallin', 'ceilin')); f = fs(B, X); z0, z1 = 1.12, 2.62; a, b = f-R*2.0, f+R*1.75
    B.hole(rwin(a, b, z0, z1, .62), w=.32, d=.24); B.post(*[f+R*t for t in (-1.05, .0, 1.05)], z0=z0, z1=z1, r=.115); B.raise_(); B.col(); W.add(F.sub(X, Y, 20, 6.02), lathe([(1.15, -.10), (1.15, .10), (.70, .26), (.5, .28)], 'bump', 24, smooth=50, ink=60), torus(.62, .11, 'frm', 26, 9).rot('x', 90).move(0, 0, .72).set(line=0))
    home(W, num); U = F.sub(0, 0, 0, 3.10); boards2(W, U, bay2(B)); T = U.sub(X, Y-.75); table2(W, T, 1.02, .70, 'coral'); lampball(W, T, 0, 0, 1.70, .52, 'mustard', 1.2, .5, 7.); plates_(W, T, .72, (110, 60, 10, -40, -100, 170)); who(W, T.sub(-1.46, .42, 72, .0), 1, 'petal2', 1.34, as_='supper.mum')
    for i, (th, c_, k) in enumerate(((132, 'sky', .92), (96, 'mint', .72), (60, 'mustard', .70), (24, 'coral', .74), (-14, 'sky', .9), (-52, 'mint', .7), (-112, 'coral', .7))):
        x, y = 1.30*math.cos(math.radians(th)), 1.30*math.sin(math.radians(th)); a = math.degrees(math.atan2(-math.cos(math.radians(th)), math.sin(math.radians(th)))); h = (.44, .44, .56, .44, .44, .56, .44)[i]; W.add(T.sub(x, y, a), *seat(h, 'cushion', .22)); who(W, T.sub(x, y, a, h), i % 3, c_, k, as_='supper.%d' % i)
    W.add(U.sub(X, Y+2.55), soft_(3.0, .7, .95, 'sage', .08), soft_(3.1, .78, .10, 'bone', .03).move(0, 0, .94), cyl(.20, .24, 'coral', 14).move(-.5, 0, 1.04)); picture(W, U.sub(X+2.45, Y+1.35, -60, 1.0), 1.0, .9); home(W, 0); return A, B
def pip2(W, F, num, col='dooryellow', dx=2.2):
    """a hangar with a kitchen in the roof. Whatever it is, they can fix it, and then it goes faster than it should"""
    home(W, 0); c = SKYW; A = mass(W, F, -4.2, -3.5, 4.2, 3.4, 0, 6.25, c, r=(1.1, 1.15, 1.8, 1.8), top=2.7, rz=3.3, fl=3.12, cl=.42, inside=('floorin', 'wallrose', 'ceilin')); entrance(W, A, dx, col, num, 1.6, 2.25, side=1, lampx=1.30, lampz=2.05)
    g0, g1 = fs(A, -3.05), fs(A, .62); P = rwin(g0, g1, -.4, 2.42, 1.05, .0, 7); A.cuts.append(A.solid(P, [(-2.75, 0), (.5, .02)], 'garage', smooth=50, ink=60)); W.add(F, A.pipe(P, 'clamp', .30, .22)); f = fs(A, 0); A.hole(rwin(f-2.35, f+2.35, 3.80, 5.30, .72), w=.34, d=.26); A.raise_(); A.bumper()
    y0 = -.85; [W.cbox(F, x, y, w, d, z0, z1, 'wall') for x, y, w, d, z0, z1 in ((0, (y0+3.4)/2, 8.2, 3.4-y0, 0, 4.4), (-3.63, -2.1, 1.1, 2.8, 0, 4.0), (2.4, -2.1, 3.5, 2.8, 0, 4.0), (-1.2, -2.1, 3.7, 2.8, 2.45, 4.0))]; W.col(F, A.coarse(-.9), 4.0, 5.4, 'wall')
    G = F.sub(0, 0, 0, .06); S1 = G.sub(-1.45, -2.1, 26); W.add(S1, *flat(scooter('mustard', 'mustarddk'))); W.cbox(S1, 0, 0, .7, 1.5, 0, .9, 'low'); lampball(W, G, -1.2, -1.7, 2.02, .34, 'coral', 1.2, .2, 6.); W.lamp(F, (-1.2, -3.9, 1.9), 4.4, .7); aerial(W, F.sub(1.2, .4), 6.2, 1.3, bend=-.45)
    home(W, num); U = F.sub(0, 0, 0, 3.12); boards2(W, U, bay2(A), c='floorin'); T = U.sub(.1, -2.05); W.add(T.sub(-1.35, .3, 34), *fatchair('coral')); who(W, T.sub(-1.35, .18, 30, .42), 0, 'mustard', 1.0, as_='pip.mum'); W.add(T.sub(1.45, .45, -30), *seat(.44, 'mustard', .24)); who(W, T.sub(1.45, .42, -30, .44), 1, 'corallt', 1.0, as_='pip.dad'); table2(W, T.sub(.1, -.05), .52, .5, 'bone'); lampball(W, T, 0, .2, 1.85, .40, 'mustard', 1., .3)
    W.add(U.sub(1.6, 1.3, -30, .7), *[q.scale(.7) for q in flat(scooter('coral', 'coraldk'))]); picture(W, U.sub(-1.2, 2.35, 0, .9), 1.1, .9, 'cushion', 'bone'); home(W, 0); return A, A
def iris2(W, F, num, col='dooryellow', dx=1.15):
    """tall and narrow with one enormous window, which is a coincidence. It closes at bedtime, slowly, like you'd expect"""
    home(W, 0); A = mass(W, F, -3.0, -3.2, 3.0, 2.9, 0, 7.5, LILAC, r=(1.6, 1.0, 1.8, 1.8), top=2.1, rz=2.6, sw=.05, fl=3.14, cl=.5, inside=('floorin2', 'wallmint', 'ceilin')); entrance(W, A, dx, col, num, 1.5, 2.3, side=-1, lampx=1.62, lampz=1.9); m = fs(A, 0); z = 4.78; A.hole(oval(m, z, 1.42, n=36), 1, deep=.18, w=.36, d=.30)
    # an eyelid, for the look of the thing
    t = np.radians(np.linspace(14, 166, 17)); S_ = []
    for a in t: k = math.sin((a-t[0])/(t[-1]-t[0])*math.pi)**.6; S_.append(A.m([(m+r*math.cos(a), z+r*math.sin(a), o) for r, o in ((1.80, -.1), (2.02, -.1), (2.02, .12+.78*k), (1.90, .22+.80*k), (1.80, .10+.78*k))]))
    W.add(F, fix_out(loft(np.array(S_), LILAC[0], smooth=50, ink=60))); A.raise_(); A.col(); A.bumper(); aerial(W, F.sub(-.4, .3), 7.4, 1.7, bend=.7)
    home(W, num); U = F.sub(0, 0, 0, 3.14); boards2(W, U, bay2(A)); rug2(W, U.sub(0, -1.2), 1.7, 'petal3'); lampball(W, U, .1, -.6, 2.5, .44, 'petal', 1.1, .6, 6.4); W.add(U.sub(-.75, -1.7, 24), *fatchair('cushion', 1.0)); who(W, U.sub(-.75, -1.82, 24, .42), 2, 'petal3', .98, as_='iris.mum'); W.add(U.sub(1.0, -1.7), cyl(.05, .9, 'trimin', 8), torus(.42, .035, 'mustard', 24, 7).rot('x', 66).move(0, 0, 1.18), gball(.24, 'aqualt', 16, 11).move(0, 0, 1.18).set(line=0), cyl(.26, .06, 'trimin', 14)); shelves2(W, U.sub(0, 2.2), 2.4, 2.1, 3, 91); home(W, 0); return A, A
def plunk2(W, F, num, col='doorred', dx=-1.9):
    """everything in here is one and a half times the size it needs to be, including the soup"""
    home(W, 0); A = mass(W, F, -4.9, -3.9, 4.9, 3.5, 0, 7.5, PISTA, r=(1.6, 2.2, 2.2, 2.2), top=2.9, rz=3.7, sw=.06, fl=3.55, cl=.5, inside=('floorin2', 'wallcream', 'ceilin')); entrance(W, A, dx, col, num, 2.5, 2.95, side=1, lampx=1.98, lampz=2.2); f = fs(A, 0); A.hole(rwin(f-3.35, f+3.35, 4.42, 6.42, .92), w=.42, d=.32); A.raise_(); A.col(); A.bumper(.22, .27); knob(W, F.sub(0, -.1), 7.5, .52)
    home(W, num); U = F.sub(0, 0, 0, 3.55); boards2(W, U, bay2(A)); T = U.sub(-1.35, -2.15); W.add(T, soft_(2.4, 1.0, .82, 'coral', .10)); W.add(T.sub(-.4, .0, 0, .82), lathe([(.42, 0), (.48, .08), (.48, .54), (.52, .60), (.44, .60), (.42, .48)], 'chrome', 22, smooth=50, ink=60), cyl(.42, .02, 'mustard', 18).move(0, 0, .46)); who(W, T.sub(.10, .95, 4, .0), 2, 'mustard', 2.0, as_='plunk.dad'); who(W, T.sub(1.05, -.1, -60, .82), 2, 'cheese', .66, as_='plunk.kid'); lampball(W, T, -.2, .3, 2.25, .58, 'mustard', 1.2, .5, 7.)
    V_ = U.sub(2.0, -2.0); W.add(V_.sub(.2, .5), *fatchair('sage', 1.4)); who(W, V_.sub(.2, .33, -8, .58), 2, 'fernlt', 1.45, as_='plunk.gran'); W.lamp(V_, (0, -.4, 2.0), 5.4, .7); picture(W, U.sub(1.4, 2.7, 0, 1.0), 1.7, 1.3, 'sheet', 'petal2'); shelves2(W, U.sub(-1.8, 2.6), 2.2, 2.0, 3, 95); home(W, 0); return A, A
def dance2(W, F, num, col='doorblue', dx=-1.75):
    """they met at a dance and never saw a reason to stop. Downstairs is a man who works nights, and is very understanding"""
    home(W, 0); c = ROSY; A = mass(W, F, -3.9, -3.2, 3.9, 3.2, 0, 2.95, c, r=(1.3, 1.5, 1.3, 1.3), top=.75, hollow=False); entrance(W, A, dx, col, num, 1.6, 2.3, side=1); A.raise_(); A.col(); A.bumper(); B = mass(W, F, -1.9, -4.5, 4.5, 2.9, 2.55, 3.65, c, r=(2.0, 2.0, 1.4, 1.4), top=1.35, belly=.75, fl=.57, cl=.45, inside=('floorin', 'wallin', 'ceilin')); f = fs(B, 1.3); B.hole(rwin(f-3.1, f+3.1, 1.12, 2.75, .74), w=.36, d=.28); B.raise_(); B.col(); W.col(F, A.coarse(.0), 2.5, 2.95, 'floor')
    bigpot(W, F.sub(-2.85, -.6, 0, 2.95), .95)
    home(W, num); U = F.sub(0, 0, 0, 3.12); boards2(W, U, bay2(B), c='floorin'); T = U.sub(1.3, -2.4); rug2(W, T, 1.7, 'coral'); who(W, T.sub(-.30, 0, 78, .0), 1, 'petal', 1.22, as_='dance.a'); who(W, T.sub(.34, .04, -82, .0), 0, 'sky', 1.18, as_='dance.b'); lampball(W, T, 0, .3, 2.02, .48, 'mustard', 1.1, .4, 6.6); W.add(U.sub(-.6, .1, 60), lathe([(.13, 0), (.18, .16), (.38, .38), (.66, .48)], 'gold', 20, smooth=60, ink=60, caps=(False, False)).rot('x', 50).move(0, -.2, 1.0), soft_(.66, .56, .8, 'wood', .08)); picture(W, U.sub(2.4, 2.45, 0, .95), 1.2, 1.0, 'cushion', 'bone'); home(W, 0); return A, B
def gate2(W, F, num=9):
    """an arch somebody lives in. She has a view of both streets, and it is a full-time job"""
    home(W, 0); A = mass(W, F, -4.6, -4.7, 4.6, 4.7, 0, 7.0, CREAM, r=1.9, top=2.1, rz=2.5, fl=3.68, cl=.5, inside=('floorin2', 'wallrose', 'ceilin')); o = rwin(-1.95, 1.95, -.5, 3.16, 1.5, 0, 8); T = front(o, -9, 9, 'tunnel', smooth=50, ink=60); f, b = fs(A, 0), bs(A, 0); A.hole(rwin(f-2.6, f+2.6, 4.42, 5.95, .7), w=.36, d=.28); A.hole(rwin(b-2.6, b+2.6, 4.42, 5.95, .7), w=.36, d=.28); A.raise_(T); A.bumper()
    for q in (f, b): W.add(F, A.pipe(rwin(q-1.95, q+1.95, -.5, 3.16, 1.5, 0, 8), 'frm', .42, .30))
    for sx in (-1, 1): W.cbox(F, sx*3.3, 0, 2.7, 9.4, 0, 4.4, 'wall')
    W.cbox(F, 0, 0, 3.9, 9.4, 3.12, 4.4, 'wall'); W.col(F, A.coarse(-.7), 4.4, 6.6, 'wall'); W.add(F, front(rcrect(-.42, .42, -3.4, 3.4, .30), -.03, .05, 'lampglow', glow=1, ink=60, smooth=40).rot('x', -90).move(0, 0, 3.12)); [(W.lamp(F, (0, y, 2.3), 5.0, .85), W.glowat(F, (0, y, 2.9), 1.0)) for y in (-2.4, 0, 2.4)]
    B_ = F.sub(-1.62, 2.03, -90); W.add(B_, soft_(1.7, .44, .16, 'coral', .06).move(0, 0, .34), soft_(1.3, .34, .36, 'bump', .05)); W.cbox(B_, 0, 0, 1.5, .42, 0, .49, 'low'); W.anchor('gatebench', B_, (0, -.55, .0)); W.anchor('gatehouse', F, (0, 0, 0)); W.anchor('vanderwin', F, (0, -4.6, 4.0)); W.anchor('vanderback', F, (0, 4.6, 4.0), 180)
    S = F.sub(0, -4.98, 0, 3.62); W.add(S, *garden.word('PERIGEE LANE', .30, 'lampglow', .034, .34, -.02)); W.lamp(S, (0, -.8, .2), 4.2, .6); knob(W, F.sub(0, 0), 7.0, .40)
    o = rwin(-1.90, 1.90, -.5, 3.11, 1.46, 0, 12); W.add(F, loft([np.column_stack([o[:, 0], np.full(len(o), y), o[:, 1]]) for y in (-4.62, 4.62)], 'tunnel', caps=(False, False), smooth=60, ink=180).set(line=0, hull=0)); home(W, num); U = F.sub(0, 0, 0, 3.68); boards2(W, U, bay2(A)); lampball(W, U, 0, -2.6, 2.0, .46, 'petal', 1.1, .5); lampball(W, U, 0, 2.6, 2.0, .46, 'mustard', 1.1, .5); W.add(U.sub(2.0, -2.9, -20), *fatchair('petal3', 1.05)); W.add(U.sub(-2.0, 2.9, 200), *fatchair('coral', 1.05)); partition(W, F, -3.9, 0, 3.9, 0, 3.68, 6.1, [Way(0, 0, 2.3, 2.12, 3.68)], c='wallrose'); home(W, 0); return A, A

# ------------------------------------------------------------------ the Parade
def oort2(W, F, num, col='doorpink', dx=-1.9):
    """a pile of cushions with a balcony to shout from. Mrs. Oort bought it for the conversation"""
    home(W, 0); c = LILAC; A = mass(W, F, -4.0, -2.9, 3.8, 4.4, 0, 3.15, c, r=(1.1, 1.4, 1.3, 1.3), top=.75, inside=('floorin2', 'wallcream', 'ceilin')); entrance(W, A, dx, col, num, 1.8, 2.30, lampx=1.62, lampz=1.85); A.hole(rwin(fs(A, .95), rs(A, -.9), .80, 2.28, .62)); A.raise_(); A.col(); A.bumper()
    M = mass(W, F, -4.6, -2.3, 5.2, 4.4, 2.78, 3.55, c, r=1.7, top=1.05, belly=.95, fl=.28, cl=.45, inside=('floorin2', 'wallrose', 'ceilin')); door2(M, fs(M, -1.9), 1.5, 2.15, 'frm', 'balc2', plates=False, glass=True, lock=True); M.hole(rwin(fs(M, .55), rs(M, .3), 1.0, 2.55, .70), w=.36, d=.28); M.raise_(); M.col()
    T2 = F.sub(.7, .7, -17); D = mass(W, T2, -3.1, -2.9, 3.1, 2.9, 6.0, 3.2, c, r=1.7, top=1.25, belly=.85, fl=.32, cl=.45, inside=('floorin', 'wallmint', 'ceilin')); f = fs(D, 0); D.hole(rwin(f-1.7, f+1.7, .98, 2.30, .62)); D.raise_(); D.col(); knob(W, T2, 9.2, .36, LILAC[0])
    Z = 3.06; B = mass(W, F, -3.95, -4.75, -.05, -1.8, Z-.46, .46, c, r=(1.0, 1.0, .1, .1), top=.14, belly=.26, hollow=False); W.add(F, B.body()); W.col(F, B.coarse(0.), Z-.3, Z, 'floor'); fatrail(W, F, [(-3.78, -2.3), (-3.78, -3.9), (-3.1, -4.58), (-.9, -4.58), (-.22, -3.9), (-.22, -2.3)], Z, .92, posts=[(-3.78, -3.0), (-3.1, -4.58), (-.9, -4.58), (-.22, -3.0)]); W.anchor('balcony2', F, (-1.9, -3.75, Z)); W.lamp(F, (-1.9, -3.4, Z+1.8), 4.5, .6)
    home(W, num); G, U, V_ = F.sub(0, 0, 0, .06), F.sub(0, 0, 0, 3.06), T2.sub(0, 0, 0, 6.32); boards2(W, G, bay2(A)); boards2(W, U, bay2(M)); boards2(W, V_, bay2(D), c='floorin'); S = G.sub(2.0, -1.0); W.add(S, *fatchair('petal3')); lampball(W, G, 1.4, -.9, 2.20, .40, 'coral', 1.1, .3); picture(W, G.sub(1.2, 3.95, 0, .9), 1.5, 1.1, 'sage', 'bone'); S = U.sub(2.2, .3); sofa2(W, S, 2.4, 'cushion'); lampball(W, U, 2.4, -.6, 2.35, .50, 'mustard', 1.2, .5, 7.); shelves2(W, U.sub(.6, 3.7), 2.2, 2.0, 3, 21); lampball(W, V_, 0, -1.0, 2.1, .42, 'petal', 1.1, .4); picture(W, V_.sub(.2, 2.45, 0, .8), 1.4, 1.2, 'cushion', 'petal2'); home(W, 0)
def pod2(W, F, col, kind, seed, s=1.35, H=2.5):
    """one child, one drawer"""
    home(W, 0); q = mass(W, F, -s, -s*1.05, s, s*1.05, 0, H, (col+'dk', col, col), r=.82, top=.72, belly=.62, t=.24, fl=.16, cl=.22, inside=('floorin2', {'coral': 'wallrose', 'mustard': 'wallin', 'aqua': 'wallmint', 'grape': 'ceilin', 'lime': 'wallmint'}[col], 'ceilin')); q.hole(oval(fs(q, 0), 1.30, .84, n=26), w=.22, d=.18); q.raise_(); q.col(); home(W, W.kids); r = random.Random(seed); boards2(W, F.sub(0, 0, 0, .16), bay2(q))
    G = F.sub(r.uniform(-.3, .3), -.12, r.uniform(-20, 20), .16); who(W, G.sub(0, .25, 0, .36), kind, r.choice(['plumlt', 'mint', 'aqualt', 'corallt', 'lime', 'mustard']), .86, as_='pod%d' % seed); W.add(G.sub(0, .3), soft_(1.2, .66, .34, 'bone', .1)); W.add(F, cyl(.24, .04, 'lampglow', 14, glow=1).move(0, -.1, H-.27).set(line=0)); W.lamp(F, (0, -.1, H-.6), 3.8, 1.); home(W, 0); return q
def family2(W, F, num, col='dooryellow', dx=2.1):
    """a chest of drawers with a child in each, and a slide for emergencies. There are nine emergencies a day"""
    home(W, 0); W.kids = num; A = mass(W, F, -3.2, -2.8, 4.4, 4.4, 0, 6.15, CREAM, r=(1.3, 1.1, 1.5, 1.5), top=1.4, cl=3.25, inside=('floorin', 'wallin', 'ceilin')); entrance(W, A, dx, col, num, side=-1, lampx=1.62); A.hole(rwin(lw(A, -1.1), fs(A, -.45), .78, 2.34, .66)); A.raise_(); A.col(); A.bumper()
    for i, (x, y, a, z, c, k) in enumerate(((-4.35, .55, -44, .55, 'mustard', 1), (-3.25, -.75, -40, 3.35, 'coral', 0), (.15, -2.95, -6, 3.62, 'aqua', 1), (4.85, 0.6, 64, 3.2, 'grape', 2), (.7, 1.3, 14, 5.95, 'lime', 0))): pod2(W, F.sub(x, y, a, z), c, k, i+3, 1.38)
    W.add(F, *[cyl(.20, .72, 'bump', 12).move(x, y, 0) for x, y in ((-5.0, .3), (-4.1, 1.3), (-4.2, -.3))]); W.ccyl(F, -4.35, .55, 1.35, 0, 3.0, 'wall')
    P_ = crom([(-4.15, -1.75, 3.50), (-4.65, -2.35, 3.05), (-5.35, -3.0, 2.05), (-5.75, -3.7, 1.0), (-5.75, -4.5, .42), (-5.6, -5.2, .34)], 5); a = np.linspace(math.pi*1.02, TAU*.99, 9); u = np.concatenate([np.stack([np.cos(a)*.52, np.sin(a)*.42+.36], 1), np.stack([np.cos(a[::-1])*.40, np.sin(a[::-1])*.30+.36], 1)]); W.add(F, sweep(P_, u, 'clamp', up=(0, 0, 1), smooth=40, ink=50), cyl(.13, 1.95, 'bump', 10).move(-5.30, -2.95, 0)); [W.cbox(F, x, y, .8, .8, z-1.2, z+.15) for x, y, z in ((-4.9, -2.6, 2.7), (-5.5, -3.3, 1.6))]; W.cbox(F, -5.72, -4.3, .8, 1.5, 0, .55, 'low')
    home(W, num); G = F.sub(0, 0, 0, .06); boards2(W, G, bay2(A)); S = G.sub(-1.15, -.55); W.add(S, soft_(2.6, 1.0, .12, 'coral', .05).move(0, .25, .64), *[cyl(.10, .66, 'trimin', 10).move(x, .25, 0) for x in (-.9, .9)]); [W.add(S.sub(x, y, a), *seat(.44, c_, .21)) for x, y, a, c_ in ((-.85, 1.05, 0, 'mustard'), (.05, 1.05, 0, 'aqua'), (.9, 1.05, 0, 'grape'), (-1.6, .25, 90, 'lime'))]
    plates_(W, S.sub(0, .25), .62, (200, 150, 30, 340), .77); who(W, S.sub(.05, 1.0, 0, .44), 0, 'mint', .95, as_='nine.mum'); who(W, S.sub(-.85, 1.0, 0, .44), 1, 'plumlt', .72, as_='nine.dad'); who(W, S.sub(-1.55, .25, 90, .44), 1, 'plumlt', .72, as_='nine.kid'); lampball(W, G, -1.1, -.3, 2.12, .46, 'coral', 1.2, .3); picture(W, G.sub(-1.0, 3.95, 0, .9), 1.6, 1.1, 'sheet', 'mustard'); home(W, 0)
def bridge2(W, F, num, col='doororange', dx=-1.9):
    """one long room on a bridge, for walking up and down in. The car lives underneath"""
    home(W, 0); c = ROSY; A = mass(W, F, -5.4, -2.7, .0, 3.6, 0, 3.2, c, r=(1.5, .95, 1.2, 1.4), top=.5, hollow=False); entrance(W, A, dx, col, num, side=-1, lampx=1.75); L = mass(W, F, 4.5, -2.6, 6.2, 1.3, 0, 3.2, c, r=.8, top=.3, hollow=False); [(q.raise_(), q.col(), q.bumper()) for q in (A, L)]
    U = mass(W, F, -6.4, -4.4, 6.6, 1.9, 2.80, 3.65, c, r=2.4, top=1.3, belly=.95, fl=.32, cl=.45, inside=('floorin2', 'wallin', 'ceilin')); a, b = lw(U, -2.2), rs(U, -2.4); U.hole(rwin(a, b, 1.05, 2.62, .72), w=.36, d=.28); f = fs(U, 0); U.post(f-2.6, f, f+2.6, z0=1.05, z1=2.62, r=.12); U.raise_(); U.col()
    H = F.sub(2.25, -1.55); W.add(H, soft_(3.6, 5.2, .10, 'pave', .04)); W.anchor('hovercar', H, (0, 0, 0)); W.cbox(H, 0, 0, 2.0, 4.6, 0, 1.3); W.add(F.sub(2.25, 1.3), soft_(.8, .5, 1.5, 'mustard', .14), gball(.16, 'neonteal', 12, 9, glow=1).move(0, -.26, 1.12).set(line=0)); W.lamp(F, (2.25, -2.0, 2.5), 5.5, .8)
    home(W, num); V_ = F.sub(0, 0, 0, 3.12); boards2(W, V_, bay2(U)); sofa2(W, V_.sub(-3.7, .2), 3.0, 'petal3'); lampball(W, V_, -3.6, -1.6, 2.35, .50, 'mustard', 1.2, .5, 7.); T = V_.sub(3.3, -1.2); table2(W, T, .95, .70, 'bone'); [W.add(T.sub(1.35*math.cos(a), 1.35*math.sin(a)), *seat(.44, 'coral', .23)) for a in np.radians((20, 90, 160))]; lampball(W, T, 0, 0, 1.75, .50, 'petal', 1.2, .9, 7.); who(W, V_.sub(-.25, -2.9, 10), 1, 'corallt', 1.05, as_='oort.lodger'); picture(W, V_.sub(0, 1.5, 0, .85), 1.5, 1.3, 'sheet', 'petal2'); home(W, 0)
def step2(W, F, num, col='doorblue', dx=1.9):
    """a flight of stairs for somebody enormous. Each one is somebody's garden"""
    home(W, 0); c = MINTY; k = dict(top=.42, rz=.40, cl=.34); A = mass(W, F, -5.8, -4.0, 4.5, 4.5, 0, 3.05, c, r=(1.9, 1.4, 1.3, 1.3), inside=('floorin', 'wallin', 'ceilin'), **k); entrance(W, A, dx, col, num, side=-1, lampx=1.66); A.hole(rwin(lw(A, -1.4), fs(A, -1.0), .78, 2.32, .66)); B = mass(W, F, -5.6, -1.2, 2.5, 4.7, 2.85, 3.10, c, r=(1.8, 1.7, 1.2, 1.2), fl=.25, inside=('floorin2', 'wallrose', 'ceilin'), **k)
    B.hole(rwin(lw(B, 1.0), fs(B, -2.2), .92, 2.44, .66)); door2(B, fs(B, -.4), 1.5, 2.1, 'frm', 'terr5', plates=False, glass=True, lock=True); C = mass(W, F, -5.4, 1.3, -.1, 4.9, 5.75, 3.0, c, r=1.5, top=1.1, fl=.20, cl=.45, inside=('floorin2', 'wallmint', 'ceilin')); C.hole(oval(fs(C, -2.75), 1.55, .92, n=28)); [(q.raise_(), q.col()) for q in (A, B, C)]; A.bumper()
    for q, z in ((A, 3.05), (B, 5.95)): W.col(F, q.coarse(.0), z-.3, z, 'floor')
    fatrail(W, F, [(-5.55, -.9), (-5.55, -2.6), (-4.2, -3.76), (3.2, -3.76), (4.25, -2.7), (4.25, 1.8)], 3.05, .86, posts=[(-5.55, -1.6), (-3.6, -3.76), (-1.0, -3.76), (1.6, -3.76), (4.25, -2.2), (4.25, .2)]); fatrail(W, F, [(-5.35, 1.2), (-5.35, .2), (-4.2, -.96), (1.1, -.96), (2.26, .2), (2.26, 3.2)], 5.95, .86, posts=[(-5.35, .6), (-3.2, -.96), (-.6, -.96), (2.26, .9), (2.26, 2.6)])
    T = F.sub(-3.2, -2.1, 20, 3.05); W.add(T, *fatchair('mustard', .95)); who(W, T.sub(0, -.1, 0, .40), 0, 'petal2', .95, as_='bridge.paper'); bigpot(W, F.sub(3.0, -1.5, 0, 3.05), 1.0); W.anchor('dish5', F, (-2.6, 3.2, 8.72))
    home(W, num); G, U, V_ = F.sub(0, 0, 0, .06), F.sub(0, 0, 0, 3.10), F.sub(0, 0, 0, 5.95); boards2(W, G, bay2(A)); boards2(W, U, bay2(B)); boards2(W, V_, bay2(C)); N = G.sub(-2.2, -1.6); rug2(W, N, 1.6, 'gasket'); t = np.linspace(0, 1, 34); hx = np.stack([.55*np.cos(t*4.2*math.pi)*(1-.3*t), .42*np.sin(t*4.2*math.pi)*(1-.3*t)+.1, .65+t*1.05], 1)
    W.add(N.sub(.3, .15, 20), tube(hx, .05, 'gold', 8, rs=np.linspace(.055, .15, 34), smooth=60, ink=180), lathe([(.13, 0), (.18, .16), (.36, .36), (.62, .46)], 'gold', 20, smooth=60, ink=60, caps=(False, False)).rot('y', -28).move(.32, .08, 1.68)); who(W, N.sub(-.75, -.05, -10, .42), 1, 'sky', 1.0, as_='step.stool'); W.add(N.sub(-.75, -.05, 0), *seat(.42, 'coral', .24)); lampball(W, N, 0, .1, 2.2, .42, 'coral', 1.1, .2); picture(W, G.sub(-2.4, 4.0, 0, .9), 1.8, 1.1, 'cushion', 'mustard')
    W.add(U.sub(-3.6, 1.0, 20), *fatchair('coral')); lampball(W, U, -3.2, 1.2, 2.15, .42, 'mustard', 1.1, .3); picture(W, U.sub(-3.0, 4.25, 0, .8), 1.5, 1.1, 'sheet', 'bone'); lampball(W, V_, -2.7, 2.6, 2.1, .40, 'petal', 1.1, .3); home(W, 0)
def tall2(W, F, num, col='doorpurple', dx=.55):
    """from a heavier-ceilinged world. They are not tall; everyone else is short"""
    home(W, 0); c = BUTTER; taper = lambda z: np.column_stack([1.05-.026*z, 1.04-.022*z]); A = mass(W, F, -3.7, -3.0, 2.9, 2.9, 0, 8.7, c, r=(1.9, 1.15, 1.8, 1.8), top=2.1, rz=2.7, sq=taper, cl=.8, inside=('floorin', 'wallin', 'ceilin')); entrance(W, A, dx, col, num, 2.2, 4.2, side=1, lampx=1.62, lampz=3.0); A.hole(rwin(lw(A, -1.1), fs(A, -1.30), 1.45, 5.7, 1.0), w=.36, d=.28)
    B = mass(W, F, 2.3, -1.9, 5.6, 2.8, 0, 3.15, c, r=(.6, 1.4, 1.2, .6), top=.9, inside=('floorin2', 'wallmint', 'ceilin')); B.hole(oval(fs(B, 3.75), 1.52, .78, n=26)); [(q.raise_(), q.col(), q.bumper()) for q in (A, B)]
    G = F.sub(.55, -3.0-.05, 0, .06); v = rwin(.12, .92, .02, 1.62, .38, .0, 6); W.add(G, front(v, .055, .12, 'petal3', ink=50, smooth=40), gball(.06, 'mustard', 9, 7).move(.26, .03, .78).set(line=0))           # and a door in the door, for visitors of the usual size
    home(W, num); G = F.sub(0, 0, 0, .06); boards2(W, G, bay2(A)); boards2(W, G, bay2(B)); S = G.sub(-1.85, -.7, -14); W.add(S, *fatchair('petal2', 1.75)); W.add(S.sub(0, -.1, 0, .72), *[p.scale(1.35, 1.35, 1.95) for p in resident(1, 'aqualt')]); lampball(W, G, -1.4, -.7, 5.0, .66, 'mustard', 1.3, 1.6, 8.); W.lamp(S, (0, -.8, 3.2), 5.5, .9); picture(W, G.sub(-1.4, 2.5, 0, 2.2), 2.4, 2.4, 'sheet', 'petal2')
    W.add(G.sub(3.8, -.7, 10), *fatchair('sage', .85)); who(W, G.sub(3.8, -.78, 10, .37), 2, 'mustard', .7, as_='tall.kid'); lampball(W, G, 3.9, -.2, 2.2, .36, 'coral', 1.1, .3); home(W, 0)
def tank2(W, F, num, col='doorteal', dx=2.15):
    """they come from the sea, and have brought it"""
    home(W, 0); c = MINTY; sea = ('tankdk', 'tank', 'tanklt'); A = mass(W, F, -6.0, -4.5, .5, 3.0, 0, 4.35, c, r=(2.9, 2.6, 2.0, 2.4), top=1.5, rz=1.0, t=.40, inside=sea, trim=('teal', 'tealdk')); B = mass(W, F, .3, -2.9, 5.4, 4.2, 0, 5.80, c, r=(.8, 1.4, 1.4, .9), top=.9, rz=.8, fl=3.06, cl=.45, inside=('floorin2', 'wallrose', 'ceilin'))
    A.hole(rwin(lw(A, -.1), A.on(2, -.8), .72, 3.05, .95), 4, w=.42, d=.34); entrance(W, B, dx, col, num, side=1, lampx=1.62); B.hole(rwin(fs(B, 1.7), rs(B, -.6), 3.86, 5.10, .56)); [(q.raise_(), q.col(), q.bumper()) for q in (A, B)]
    W.swim = [tuple(F.pt(*q)) for q in [(-3.4, -2.0, 1.6), (-2.9, -1.2, 2.6)]+list(crom([(-2.6, -.6, 3.7), (-2.6, -.6, 4.9), (-2.2, -.4, 6.0), (-1.0, 0, 6.8), (.6, .3, 7.0), (1.9, .4, 6.75), (2.6, .5, 6.42)], 4))+[(3.6, .9, 6.40)]]
    tb = crom([(-2.6, -.6, 3.9), (-2.6, -.6, 5.1), (-2.2, -.4, 6.1), (-1.0, 0, 6.9), (.6, .3, 7.1), (1.9, .4, 6.8), (2.4, .4, 6.3)], 7); W.add(F, lathe([(.98, -.2), (.98, .16), (.72, .34)], 'teal', 20, smooth=50, ink=60).move(-2.6, -.6, 4.32)); W.bubble.append((F, tube(tb, .62, 'glassblue', 16, smooth=80, ink=180, line=0))); W.water.append((F, tube(tb, .52, 'tank', 14, smooth=80, ink=180, line=0)))
    T = F.sub(2.9, .5, 0, 5.80); q = lambda r: circ(r, 26); W.add(T, loft([ring(q(1.72), -.1), ring(q(1.86), .10), ring(q(1.86), .40)], 'teal', smooth=50, ink=60), torus(1.84, .13, 'teal', 30, 8).move(0, 0, 1.12).set(line=0), loft([ring(q(1.70), .40), ring(q(1.70), .44)], 'tankdk', ink=60)); W.water.append((T, loft([ring(q(1.72), .42), ring(q(1.72), 1.0)], 'tank', smooth=50, ink=180, line=0))); W.bubble.append((T, loft([ring(q(1.80), .40), ring(q(1.80), 1.05)], 'glassblue', smooth=50, ink=180, line=0, caps=(False, False)))); W.ccyl(T, 0, 0, 1.9, 0, 1.2)
    home(W, num); G, U = F.sub(0, 0, 0, .06), F.sub(0, 0, 0, 3.06); S = G.sub(-2.6, -1.4); W.add(G, plate(bay2(A), 0, .10, 'sand', ink=180, hull=0, line=0)); W.lamp(S, (0, -.4, 1.8), 6.4, 1.1); lampball(W, S, 0, 0, 3.25, .46, 'coral', 1.1, .3); sw = lambda x, y, z, a, k_, c_, k=1.: who(W, S.sub(x, y, a, z), k_, c_, k, as_='tank.'+c_); sw(-.95, .15, .95, -18, 1, 'aqualt', 1.0); sw(1.0, -.2, 1.35, 24, 2, 'mustard', .8); sw(.1, .9, .62, 4, 0, 'petal3', .9)
    [W.add(G.sub(x, y, a, .1), grow(frond2(l, .4, 'leafy'), 0, 2., .3), grow(frond2(l*.8, .5, 'leafylt').rot('z', 150), 0, 2., .3)) for x, y, a, l in ((-4.9, .4, 20, 2.2), (-.4, 1.4, 100, 1.9))]; boards2(W, U, bay2(B)); W.add(U.sub(3.2, -.9, -8), *fatchair('gasket')); lampball(W, U, 3.0, -.8, 2.0, .40, 'mustard', 1.1, .2); picture(W, U.sub(2.6, 3.8, 0, .7), 1.6, 1.1, 'cushion', 'bone'); home(W, 0)
def early2(W, F, num=1, col='doorred', dx=-2.15, beds=False):
    """two very old, very small people and a very large garden, kept in a bubble so that it can have its own weather"""
    home(W, 0); c = MINTY; L = mass(W, F, .1, -4.3, 5.8, 4.4, 0, 3.12, c, r=(1.0, 2.2, 1.6, .7), top=.85, inside=('floorin2', 'wallin', 'ceilin')); H = mass(W, F, -6.0, -2.5, .7, 5.5, 0, 3.12, c, r=(1.9, .5, 1.4, 1.8), top=.85, hollow=False); entrance(W, H, dx, col, num, 1.8, 2.3, side=-1, lampx=1.72, lampz=1.85); L.hole(rwin(fs(L, 1.35), rs(L, -.6), .74, 2.30, .66)); [(q.raise_(), q.col(), q.bumper()) for q in (L, H)]
    x, y, R = -2.75, 1.45, 2.95; B = F.sub(x, y, 0, 3.02); W.add(B, lathe([(R+.34, -.35), (R+.34, .20), (R+.05, .46)], 'bump', 34, smooth=50, ink=60, caps=(True, False)), cyl(R, .30, 'soil', 30)); a = np.linspace(.04, math.pi/2-.02, 10); W.bubble.append((B, lathe([(R*math.cos(t), .30+R*.98*math.sin(t)) for t in a], 'glassblue', 30, caps=(False, False), smooth=80, ink=180, line=0)))
    gumtree(W, B.sub(-.2, .2, 20, .28), 2.15, 'leafylt'); [W.add(B.sub(x_, y_, a_, .28), *[grow(frond2(l, .8, 'leafy' if i % 2 else 'leafylt').rot('z', i*72), 0, 1.4, .14) for i in range(5)]) for x_, y_, a_, l in ((1.45, -1.05, 0, 1.0), (-1.4, -1.3, 40, .9))]; W.lamp(B, (0, -.6, 1.9), 7.0, 1.2); W.glowat(B, (.6, -.8, 1.3), 1.9); W.ccyl(F, x, y, R+.2, 2.8, 6.2, 'wall')
    X = mass(W, F, .85, -4.95, 4.15, -1.0, 2.80, 2.85, BUTTER, r=.95, top=.80, belly=.55, fl=.32, cl=.32, inside=('floorin2', 'wallmint', 'ceilin')); f = fs(X, 2.5); at_ = X.hole(rwin(f-1.0, f+1.0, .82, 2.20, .55), 5, w=.26, d=.18); X.raise_(); X.col(); W.anchor('early', F, (2.44, -4.02, 3.12)); W.anchor('earlywin', F, (2.44, -4.95, 4.30), w=at_); W.anchor('earlyback', F, (2.6, -2.2, 3.12))
    home(W, num); G = F.sub(0, 0, 0, .06); boards2(W, G, bay2(L)); S = G.sub(2.95, -1.7); rug2(W, S, 1.7, 'coral'); [W.add(S.sub(sx*1.05, .35, -sx*24), *fatchair(c_, .92)) for sx, c_ in ((-1, 'gasket'), (1, 'mustard'))]; who(W, S.sub(-1.05, .22, -24, .38), 2, 'plumlt', .80, as_='early.gran'); who(W, S.sub(1.05, .22, 24, .38), 2, 'mint', .74, as_='early.grandad'); lampball(W, S, 0, .3, 2.2, .46, 'coral', 1.2, .3); picture(W, G.sub(2.9, 3.9, 0, 1.0), 1.7, 1.1, 'sage', 'mustard')
    U = F.sub(0, 0, 0, 3.12); boards2(W, U, bay2(X)); W.add(U.sub(1.75, -2.0), soft_(.95, 1.8, .46, 'aqua', .12), soft_(.7, .4, .2, 'bone', .08).move(0, .6, .44)); picture(W, U.sub(2.7, -1.42, 0, .95), .9, .8, 'sheet', 'mustard'); lampball(W, U, 2.5, -2.6, 2.05, .34, 'coral', 1., .1, 4.6); home(W, 0)

# ------------------------------------------------------------------ plants: a few, and big
def bigpot(W, F, s=1.):
    """one plant, which has the roof to itself"""
    W.add(F, lathe([(.42, 0), (.62, .52), (.56, .56), (.50, .46)], 'coral', 18, smooth=50, ink=60).scale(s)); W.ccyl(F, 0, 0, .6*s, 0, 1.6*s, 'low')
    for i, (a, l, b) in enumerate(((10, 1.7, .9), (130, 1.35, .95), (250, 1.5, .85), (190, 2.1, .35))): W.add(F, grow(frond2(l*s, b*s, 'leafy' if i % 2 else 'leafylt').rot('z', a).move(0, 0, .5*s), .5*s, 2.2*s, .14))
def frond2(l, b, c, n=9):
    """a fat leaf like a tongue"""
    t = np.linspace(0, 1, n); P = np.stack([b*t**1.3*1.25, 0*t, l*np.sin(t*math.pi*.62)/math.sin(math.pi*.62)*.92], 1); w = .30*l*.5*np.sin(np.clip(t*.92+.08, 0, 1)*math.pi)**.8+.02; R = []
    for i in range(n): d = P[min(i+1, n-1)]-P[max(i-1, 0)]; d /= np.linalg.norm(d); u = np.cross(d, V(0, 1, 0)); u /= np.linalg.norm(u); a = np.linspace(0, TAU, 9)[:-1]; R.append(P[i]+np.outer(np.cos(a)*w[i], V(0, 1, 0))+np.outer(np.sin(a)*(w[i]*.16+.012), u))
    return fix_out(loft(np.array(R), c, smooth=70, ink=80)).set(line=0)
def gumtree(W, F, h=4., c='leafylt', c2=None, k=1.):
    """a tree the way anyone would draw it: a stalk and three puffs"""
    r = h*.30*k; W.add(F, tube(crom([(0, 0, -.1), (.04*h, 0, h*.3), (-.03*h, 0, h*.62)], 5), .07*h**.8*k, 'stalk', 10, rs=np.linspace(1.35, .8, 11)*.058*h*k, smooth=80, ink=180).set(line=0)); [W.add(F, grow(gball(1, q, 28, 18, sq=(r*s_, r*s_, r*s_*.86)).move(x*r, y*r, h*.62+z*r).set(line=0), h*.3, h*1.2, .10)) for x, y, z, s_, q in ((0, 0, .42, 1.0, c), (.86, -.15, .05, .72, c2 or c), (-.80, .1, -.02, .66, c2 or c))]
HOMES = dict(early=(early2, 'doorred', -2.15, 1), oort=(oort2, 'doorpink', -1.9, 2), family=(family2, 'dooryellow', 2.1, 3), bridge=(bridge2, 'doororange', -1.9, 4), step=(step2, 'doorblue', 1.9, 5), tall=(tall2, 'doorpurple', .55, 7), tank=(tank2, 'doorteal', 2.15, 8), supper=(supper2, 'doorgreen', 1.95, 10), pip=(pip2, 'dooryellow', 2.2, 11), iris=(iris2, 'doorteal', 1.15, 12), plunk=(plunk2, 'doorred', -1.9, 13), dance=(dance2, 'doorblue', -1.75, 14), gate=(lambda W, F, num, col, dx: gate2(W, F, num), 'coral', 0, 9))
