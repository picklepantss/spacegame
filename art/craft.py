"""How the same people build ships.

Nobody on Perigee Lane built a house. They parked. Every home here is what the family arrived in, three or four generations back, with the landing legs
still down and a bit added every time somebody had a baby. So a home is a hull first: metal, curved, thick enough to matter, standing on a dark foot
with a line of light under it. Whatever is let into it is let in deep. Nobody who lives in one thinks any of this is remarkable.

What this file has that loaf.py hasn't: a hull that turns in at the bottom, rooms that turn over at the top (with a light laid in the turn), windows set
back in the thickness of the wall under an eyelid, joints between plates, painted lines, and a front door that is really an airlock.
"""
from loaf import *
from loaf import _q
from kit import ball as gball, poly_tris
import shapely
from shapely.ops import unary_union
from shapely.geometry import LineString, MultiLineString, Point, Polygon

SILVER = ('craftdk', 'craft', 'craftlt'); SLATE = ('craftbdk', 'craftb', 'craftblt'); RUSTY = ('craftodk', 'crafto', 'craftolt'); HONEY = ('craftpdk', 'craftp', 'craftplt')
DATUM = 2.38                                             # everything lines up here: door heads and window heads below it, the light laid in the ceiling above it

def hullprof(H, foot=.22, tuck=.22, belly=.36, top=1., rz=None, sw=.06, n=7):
    """(height, offset). foot: how tall the dark bit it stands on is; tuck: how far that's set back; belly: how it turns out from there; then a big shoulder"""
    rz = top if rz is None else rz; P = [(0, -tuck)] if foot else []; P += [(foot+belly*(1-math.cos(t)), -tuck*(1-math.sin(t))) for t in np.linspace(0, math.pi/2, n)]; a, b = foot+belly, H-rz
    P += [(z, sw*math.sin(math.pi*(z-a)/(b-a))) for z in np.linspace(a, b, 6)[1:-1]] if b-a > .5 else []; P += [(b+rz*math.sin(t), -top*(1-math.cos(t))) for t in np.linspace(0, math.pi/2, n+2)]; return P
def srt(q, *a): return np.unique(np.round(np.r_[q, a], 5))
def ribbon(P, w):
    """what a brush that wide does along that line"""
    return LineString(P).buffer(w/2, cap_style='round', join_style='round', quad_segs=6)

class Craft(Soft):
    """inside: floor, the panel you can kick, the line on top of it, wall, ceiling"""
    def __init__(s, W, F, x0, y0, x1, y1, z, H, r=1.4, c=SILVER, inside=('hhfloor', 'hhlow', 'trim', 'hhwall', 'hhceil'), prof=None, cove=.50, dado=1.02, foot='seal', up=False, tuck=None, coat=None, **k):
        s.dado, s.cove, s.footc = dado+(0 if up else 0), cove, foot; s.coat = coat; s.holes = []; s.five = inside; s.up = up; prof = prof or (hullprof(H, 0, .70 if tuck is None else tuck, .62, 1.05, sw=.05) if up else hullprof(H, tuck=.22 if tuck is None else tuck)); s.foot = 0 if up else prof[1][0]
        super().__init__(W, F, rect(x0, y0, x1, y1, r if isinstance(r, (tuple, list)) else (r,)*4), z, H, c, prof, own=True, inside=(inside[0], inside[3], inside[4]), **k)
    def body(s):
        """coat: ((up to this high, this colour), ...) and then whatever colour it's supposed to be. Every ship on the lane is painted like an old bus"""
        zs, os = zip(*s.prof); H = sorted({*zs, *[h for h, _ in s.coat or ()]}); R = [s.ringat(float(np.interp(z, zs, os)), z) for z in H]
        return loft(R, [s.footc if s.foot and z < s.foot-1e-6 else next((c for h, c in s.coat or () if z < h-1e-6), s.c[1]) for z in H[:-1]], smooth=50, ink=180)
    def cavity(s, g=0.):
        """a room that turns over at the top. The walls stand up straight, whatever the hull is doing"""
        fl, low, line, wall, top = s.five; z0, z1 = s.fl-g, s.H-s.cl; R = s.cove; d = s.dado; zs = [z0, d, d+.045, z1-R-.02, *[z1-R+(R+g)*math.sin(t) for t in np.linspace(0, math.pi/2, 7)]]; of = [0]*4+[-(R+g)*(1-math.cos(t)) for t in np.linspace(0, math.pi/2, 7)]
        C = loft([s.ringat(o-s.t+g, z) for z, o in zip(zs, of)], [low, line, wall, wall]+[top]*6, smooth=50, ink=180); C.paint(fl, (C.fn()[:, 2] < -.9) & (C.cen()[:, 2] < s.z+s.fl+.02)); return C
    def inn(s, Q):
        """as m(), but on the inside face, where the wall stands up straight. off is into the room"""
        Q = np.asarray(Q, float).reshape(-1, 3); t = Q[:, 0] % s.Lt; n = len(s.dp); k = np.clip(np.searchsorted(s.dS, t+1e-6, 'right')-1, 0, n-1); f = np.clip((t-s.dS[k])/s.dL[k], 0, 1)[:, None]; j = (k+1) % n; o = -s.t-Q[:, 2]; edge = (f[:, 0]*s.dL[k] < 2e-5) | ((1-f[:, 0])*s.dL[k] < 2e-5); arc = (k % (ARC+1) != ARC) | edge; o = np.where(arc, np.maximum(o, .05-s.dR[k]), o)
        return s.warp(np.column_stack([s.dp[k]*(1-f)+s.dp[j]*f+(s.dn[k]*(1-f)+s.dn[j]*f)*o[:, None], Q[:, 1]]))
    def mural(s, g, c, off=.006, cut=.28, glow=0):
        """paint on the inside of the wall. Shapes read the right way round from the room: x runs right to left along s"""
        T = poly_tris(g); n = len(T)
        if n: P = tess(np.dstack([T, np.full(T.shape[:2], off)]), [], cut)[0]; s.W.add(s.F, Soup(s.inn(P.reshape(-1, 3)).reshape(-1, 3, 3)[:, ::-1], c, smooth=60, ink=180, hull=0, glow=glow).set(line=0))
        return s
    def inband(s, z, w, c, q0, q1, off=.006, slope=0., glow=0):
        t = srt(np.r_[np.linspace(q0, q1, max(2, int((q1-q0)/.3)+1)), s.kinks(q0, q1)]); P = [s.inn(np.column_stack([t, z+d+slope*(t-q0), np.full(len(t), off)])) for d in (w/2, -w/2)]; s.W.add(s.F, Soup(_q(np.array(P), close=False), c, smooth=60, ink=180, hull=0, glow=glow).set(line=0)); return s
    def infrm(s, q, z=0.):
        """a frame on the inside of the wall, facing the room"""
        G = s.frm(q, z); P = s.inn([(q, z, 0)])[0]; return s.F.sub(P[0], P[1], G.yaw+180, P[2])
    def floor_(s, g=.01): return Polygon(arcring(s.cs, s.cr, -s.t+g)[0])
    def gaps_at(s, z): return [(a, b) for a, b, h in s.gaps if h > z]
    def runs(s, z, more=(), pad=0.):
        """the stretches of wall at this height that haven't got a hole in them"""
        g = sorted(((a-pad) % s.Lt, (a-pad) % s.Lt+(b-a)+2*pad) for a, b in [*s.gaps_at(z), *more]); o = []
        if not g: return [(0, s.Lt)]
        cur = g[0][1]; first = g[0][0]
        for a, b in g[1:]+[(first+s.Lt, 0)]:
            if a > cur+.02: o.append((cur, a))
            cur = max(cur, b)
        return o
    def cornice(s, k=.55, far=3.4, c='trim', glow='glowwarm', step=1.5, skip=()):
        """a lip all round the room where the wall turns into the ceiling, with a light lying in it"""
        W, F = s.W, s.F; z = s.H-s.cl-s.cove; sec = [(z-.085, 0), (z-.075, .035), (z-.045, .060), (z-.012, .066), (z-.004, .050), (z-.004, 0)]
        for a, b in minus([(0, s.Lt)], skip, s.Lt):
            t = srt(np.r_[a, b, [q for q in s.kinks(a, b)]]); f = lambda q: s.inn(np.column_stack([t, np.full(len(t), q[0]), np.full(len(t), q[1])])); W.add(F, Soup(_q(np.array([f(q) for q in sec]), close=False)[:, ::-1], c, smooth=60, ink=180), Soup(_q(np.array([f((z-.002, .052)), f((z+.016, .030)), f((z+.022, -.004))]), close=False)[:, ::-1], glow, glow=1, ink=180, hull=0).set(line=0)); n = max(1, int(round((b-a)/step)))
            hung = []                            # a tight corner on the inside is shorter than it is on the outside: don't hang two in it
            for i in range(n):
                u = a+(i+.5)*(b-a)/n; p = s.inn([(u, z-.05, .34)])[0]; e = int(np.searchsorted(s.S, u % s.Lt+1e-6, 'right'))-1; tight = e % 2 == 0 and s.L[e] < 1.4      # and one that lights two walls at once needn't try so hard
                if all(np.hypot(*(p-q)[:2]) > .8 for q in hung): hung.append(p); W.lamp(F, tuple(p), far, k*(.4 if tight else 1))
            R = s.cove; th = np.linspace(0, math.pi/2, 7); rows = [(z+R*math.sin(q)-.012*math.sin(q), R*(1-math.cos(q))+.012*math.cos(q)) for q in th]+[(s.H-s.cl-.012, R+d) for d in (.16, .36, .62)]; g = f if skip else lambda q: (lambda P: np.vstack([P, P[:1]]))(s.ringat(-s.t-q[1], q[0])); W.pool(F, np.array([g(q) for q in rows]), np.array([.40, .38, .33, .27, .21, .16, .12, .08, .03, 0])*min(1.3, k/.38), s.five[4], light='#ffe3bd')      # with the ceiling's own corners, or the two of them cross
    def hoop(s, y=None, x=None, parts=((0, 1),), w=.17, d=.055, c='cabinr', light=False):
        """one of the hoops the hull is stretched over, where it shows indoors. parts: which bits of the way round, 0 at the foot of the right-hand wall, 1 at the foot of the left"""
        W, F = s.W, s.F; z0, z1, R = s.fl, s.H-s.cl, s.cove; lo, hi = (s.cs[:, 0].min()+s.t, s.cs[:, 0].max()-s.t) if x is None else (s.cs[:, 1].min()+s.t, s.cs[:, 1].max()-s.t); q = [(hi, z0), (hi, z1-R), *[(hi-R+R*math.cos(t), z1-R+R*math.sin(t)) for t in np.linspace(0, math.pi/2, 9)[1:]]]; q += [(lo+hi-a, b) for a, b in q[::-1]]; q = np.array(q); L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(q, axis=0), axis=1))]; T = L[-1]
        for a, b in parts:
            t = srt(L[(L > a*T) & (L < b*T)], a*T, b*T); A = np.stack([np.interp(t, L, q[:, 0]), np.interp(t, L, q[:, 1])], 1); g = np.gradient(A, axis=0); g /= np.linalg.norm(g, axis=1, keepdims=True); n = np.stack([-g[:, 1], g[:, 0]], 1)      # inwards
            sec = [(-w/2, .03), (-w/2, -d*.45), (-w/2+.03, -d), (w/2-.03, -d), (w/2, -d*.45), (w/2, .03)]; f = lambda u, v: s.warp(np.column_stack([A[:, 0]-n[:, 0]*v, np.full(len(A), y+u), A[:, 1]-n[:, 1]*v]) if x is None else np.column_stack([np.full(len(A), x+u), A[:, 0]-n[:, 0]*v, A[:, 1]-n[:, 1]*v]))
            q_ = Soup(_quads_open([f(u, v) for u, v in sec]), c, smooth=50, ink=180); W.add(F, toward(q_, s.warp(np.array([[(lo+hi)/2 if x is None else x, y if x is None else (lo+hi)/2, 1.4]]))[0]))
            if light: W.add(F, toward(Soup(_quads_open([f(-.018, -d-.004), f(.018, -d-.004)]), 'glowwarm', glow=1, ink=180, hull=0), s.warp(np.array([[(lo+hi)/2 if x is None else x, y if x is None else (lo+hi)/2, 1.4]]))[0]).set(line=0))
    # ---------------------------------------------------------------- the skin
    def strip(s, z, w, c, q0=None, q1=None, off=.007, slope=0., **k):
        """a painted line, or a joint, running round the hull"""
        a, b = (0, s.Lt) if q0 is None else (q0, q1); t = srt(np.r_[np.linspace(a, b, max(2, int((b-a)/.5)+1)), s.kinks(a, b)]); u = (t-a)/(b-a)*slope; P = [s.m(np.column_stack([t, z+u+d, np.full(len(t), off)])) for d in (-w/2, w/2)]; s.W.add(s.F, Soup(_q(np.array(P), close=False), c, smooth=60, ink=180, hull=0, **k).set(line=0)); return s
    def strip_but(s, z, w, c, *others, **k):
        """the same, but only where this hull's skin is the outside. A joint that runs through somebody's bedroom isn't holding anything together"""
        O = unary_union([Polygon(q.ringat(0., max(z+s.z-q.z, q.foot+.02))[:, :2]) for q in others]); t = np.arange(0, s.Lt, .04); P = s.m(np.column_stack([t, np.full(len(t), z), np.full(len(t), .01)])); inn = shapely.contains_xy(O.buffer(-.10), P[:, 0], P[:, 1]); k0 = np.where(~inn & np.roll(inn, 1))[0]
        if not len(k0): return s if inn.all() else s.strip(z, w, c, **k)
        for i in k0:
            j = i
            while not inn[(j+1) % len(t)]: j += 1
            s.strip(z, w, c, t[i], t[i]+(j-i)*.04, **k)
        return s
    def joint(s, *at_, z=(None, None), w=.022, c='seam', off=.006):
        """where two plates meet"""
        for q in at_:
            zs = s.pz[(s.pz >= (s.foot+.03 if z[0] is None else z[0])) & (s.pz <= (s.H-.02 if z[1] is None else z[1]))]; zs = srt(zs, *[v for v in z if v is not None]); P = np.array([s.m(np.column_stack([np.full(len(zs), q+d), zs, np.full(len(zs), off)])) for d in (-w/2, w/2)]); s.W.add(s.F, Soup(_q(P.transpose(1, 0, 2), close=False), c, smooth=60, ink=180, hull=0).set(line=0))
        return s
    def decal(s, g, c, off=.008, cut=.28, glow=0):
        """paint of any shape, laid on the wall where the wall is"""
        T = poly_tris(g); n = len(T); P = tess(np.dstack([T, np.full(T.shape[:2], off)]), [], cut)[0] if n else np.zeros((0, 3, 3)); s.W.add(s.F, Soup(s.m(P.reshape(-1, 3)).reshape(-1, 3, 3), c, smooth=60, ink=180, hull=0, glow=glow).set(line=0)); return s
    def hatchway(s, q, z, w=.8, h=.7, r=.2, c=None, handle=True):
        """a flush plate with somebody's lunch behind it"""
        P = rwin(q-w/2, q+w/2, z, z+h, r, r, 6); g = Polygon(P); s.decal(g.difference(g.buffer(-.022)), 'seam'); c and s.decal(g.buffer(-.022), c, .006)
        if handle: H = s.frm(q+w*.26, z+h*.5); s.W.add(H, front(rcrect(-.075, .075, -.045, .045, .03), -.012, .03, 'seal', hull=.3), box(.10, .022, .022, 'trim', hull=.3).move(0, -.02, -.011))
        return s
    # ---------------------------------------------------------------- what's let into it
    def bay(s, s0, s1, z0, z1, r=.42, kind=0, deep=.25, lip=.085, splay=.085, rim='trim', reveal=None, seal='seal', rb=None):
        """a window, set back in the thickness of the hull. Returns its number"""
        W, F = s.W, s.F; P = rwin(s0, s1, z0, z1, r, rb, 8); reveal = reveal or s.c[0]; s.holes.append((s0, s1, z0, z1)); s.cuts.append(s.solid(P, [(-s.t-.6, 0), (-deep, 0), (-.015, splay), (.0, splay+.006), (.6, splay+.25)], reveal, smooth=50, ink=180))
        lip and W.add(F, s.lipof(P, splay, lip, rim)); W.add(F, s.frame(P, -deep-.05, -deep+.045, .05, seal, .01, smooth=50, ink=180), s.frame(P, -s.t-.028, -deep-.045, .052, rim, .034, smooth=50, ink=180))
        (G,), K = s.rings(P, (-.03,)); T = s.fan(G, -deep, K).reshape(-1, 3); m = (G.max(0)+G.min(0))/2; Q = s.uvof(G, K); i = W.nwin; W.nwin += 1; W.panes.append((F(T).reshape(-1, 3, 3), Q-m, i, np.ptp(G, axis=0)/2, kind)); return i
    def lipof(s, P, g, w, c, d=.030):
        """a thin polished edge round an opening"""
        a = np.linspace(0, math.pi, 6); gs = [g-.004]+[g+w/2*(1-math.cos(x)) for x in a]+[g+w+.004]; of = [-.03]+[.004+d*math.sin(x)**.7 for x in a]+[-.03]; R, _ = s.rings(P, gs[::-1]); return Soup(_q([s.m(np.column_stack([q, np.full(len(q), o)])) for q, o in zip(R, of[::-1])]), c, smooth=70, ink=180)
    def blade(s, q, z0, z1, tilt=.0, off=-.215, w=.055, d=.10, c='seal'):
        """a post, leaning the way they lean on a bridge"""
        zs = np.linspace(z0, z1, 5); sec = rrect(w, d, .024, 3); R = [s.m(np.column_stack([q+tilt*(z-z0)+sec[:, 0], np.full(len(sec), z), off+sec[:, 1]])) for z in zs]; s.W.add(s.F, fix_out(loft(R, c, smooth=50, ink=180)))
    def visor(s, s0, s1, z, out=.30, h=.30, c=None, light=.42, under='glowwarm', far=3.2, ends=.55):
        """an eyelid over a window: it keeps the lamps off the glass, and it gives the house an expression"""
        c = c or s.c[2]; t = srt(np.r_[np.linspace(s0, s1, max(8, int((s1-s0)/.22)+1)), s.kinks(s0, s1)]); e = np.minimum(t-s0, s1-t); k = np.sqrt(np.clip(1-(1-np.clip(e/ends, 0, 1))**2, 0, 1)); sec = [(h, -.02), (h*.86, .30), (h*.62, .68), (h*.36, .92), (h*.14, 1.0), (.0, .985), (-.02, .93), (.0, .86), (.045, .10), (.045, -.02)]
        R = [s.m([(q, z+a*(.35+.65*w), (b*out*w if b > 0 else b)) for a, b in sec]) for q, w in zip(t, k)]; s.W.add(s.F, fix_out(loft(R, c, smooth=60, ink=180)))
        if light:
            m = t[(e > ends*.6)]; P = [s.m(np.column_stack([m, np.full(len(m), z+.030), np.full(len(m), out*v)])) for v in (.30, .52)]; s.W.add(s.F, Soup(_q(np.array(P), close=False), under, glow=1, ink=180, hull=0).set(line=0)); n = max(1, int((s1-s0)/1.7))
            for i in range(n): p = s.m([(s0+(i+.5)*(s1-s0)/n, z-.22, out*.9)])[0]; s.W.lamp(s.F, tuple(p), far, light)
        return s
    def underlight(s, runs=None, k=.30, c='glowcool', far=2.6, z=None, ground='felt'):
        """it stands on a dark foot with a line of light over it, so it never looks quite put down"""
        z = s.foot-.012 if z is None else z; o = float(s.inset(s.foot))
        for a, b in runs or s.runs(1.):
            t = srt(np.r_[np.linspace(a, b, max(2, int((b-a)/.4)+1)), s.kinks(a, b)]); P = [s.m(np.column_stack([t, np.full(len(t), z+dz), np.full(len(t), o+d)])) for dz, d in ((-.05, .006), (-.018, .012))]; s.W.add(s.F, Soup(_q(np.array(P), close=False), c, glow=1, ink=180, hull=0).set(line=0)); n = max(1, int((b-a)/1.8))
            for i in range(n): p = s.m([(a+(i+.5)*(b-a)/n, .12, .28)])[0]; s.W.lamp(s.F, tuple(p), far, k)
            t = srt(np.r_[t, a+.18, a+.42, a+.8, b-.8, b-.42, b-.18]); t = t[(t >= a) & (t <= b)]; e = np.ones(len(t)) if b-a > s.Lt-.01 else np.clip(np.minimum(t-a, b-t)/.8, 0, 1)**1.4      # and it dies away before it meets anybody else's
            s.W.pool(s.F, np.array([[*s.m(np.column_stack([t, np.full(len(t), s.foot), np.full(len(t), o+d)]))] for d in (-.02, .10, .28, .55, .95)])*V(1, 1, 0)+V(0, 0, .035), np.array([.34, .31, .20, .09, 0])[:, None]*e, ground, light='#ffe3b6' if c == 'glowwarm' else '#cfeef2')
        return s

def _quads_open(rows): return _q(np.asarray(rows, float), close=False)
def toward(q, p):
    """turn whatever faces away from a point round to face it"""
    n = q.fn(); d = np.einsum('ij,ij->i', n, np.asarray(p, float)-q.cen()); q.P[d < 0] = q.P[d < 0][:, ::-1]; return q
def fix_out2(q):
    """for something hollow that goes all the way round and is looked at from the middle"""
    m = q.P.reshape(-1, 3).mean(0); n = q.fn(); c = q.cen(); d = ((m-c)*V(1, 1, 0)*n).sum(1); return q.flip() if d.sum() < 0 else q

# ------------------------------------------------------------------ several shells that are one ship
def outside(sh, others, z, step=.06):
    """the stretches of this shell's skin, at this height, that aren't inside somebody else's"""
    t = np.arange(0, sh.Lt, step); P = sh.m(np.column_stack([t, np.full(len(t), z), np.full(len(t), .01)])); ok = np.ones(len(t), bool)
    for q in others:
        zz = sh.z+z-q.z
        if zz < 0 or zz > q.H: continue
        ok &= ~shapely.contains_xy(Polygon(q.ringat(float(q.inset(zz)), zz)[:, :2]), P[:, 0], P[:, 1])
    if ok.all(): return [(0, sh.Lt)]
    if not ok.any(): return []
    k = int(np.flatnonzero(~ok)[0]); r = np.roll(ok, -k); o = []; i = 0
    while i < len(r):
        if r[i]:
            j = i
            while j < len(r) and r[j]: j += 1
            o.append(((k+i)*step-step*.5, (k+j)*step-step*.5)); i = j
        else: i += 1
    return o
def minus(runs, holes, L):
    """runs with holes taken out of them, on something that goes round"""
    o = []
    for a, b in runs:
        q = [(a, b)]
        for c, d in holes:
            for m in (-2, -1, 0, 1, 2): u, v = c+m*L, d+m*L; q = [x for p, r in q for x in ((p, min(r, u)), (max(p, v), r)) if x[1]-x[0] > .05]
        o += q
    return o
class Ship:
    """the hull shells that share a skin: what's painted on one runs on to the next"""
    def __init__(s, *sh): s.sh = sh
    def runs(s, z, pad=.0, also=()):
        for q in s.sh:
            z_ = z-q.z
            if not q.foot-.2 <= z_ <= q.H: continue
            h = [(a-pad, b+pad) for a, b, lo, hi in q.holes if lo-.02 < z_ < hi+.02]; yield q, z_, minus(outside(q, [k for k in (*s.sh, *also) if k is not q], z_), h, q.Lt)
    def stripe(s, z, w, c, pad=.17, also=(), **k):
        for q, z_, r in s.runs(z, pad, also): [q.strip(z_, w, c, a, b, **k) for a, b in r]
        return s
    def underlight(s, also=(), **k):
        for q in s.sh: q.foot and q.underlight(minus(outside(q, [k_ for k_ in (*s.sh, *also) if k_ is not q], q.foot), [(a-.12, b+.12) for a, b, lo, hi in q.holes if lo < q.foot], q.Lt), **k)
        return s

# ------------------------------------------------------------------ doors
def slab(o, y0, y1, c, b=.03, **k):
    """a thick plate with soft edges, both faces"""
    o = np.asarray(o, float); m = o.mean(0); e = np.roll(o, -1, 0)-o; e /= np.maximum(np.linalg.norm(e, axis=1, keepdims=True), 1e-9); n = np.stack([e[:, 1], -e[:, 0]], 1); q = np.roll(n, 1, 0); g = lambda d: o+(n+q)/np.maximum(1+(n*q).sum(1, keepdims=True), .3)*d; R = lambda d, y: np.column_stack([g(d)[:, 0], np.full(len(o), y), g(d)[:, 1]])
    return fix_out(loft([R(-b, y1), R(-b*.3, y1-b*.3), R(0, y1-b), R(0, y0+b), R(-b*.3, y0+b*.3), R(-b, y0)], c, **{'smooth': 50, 'ink': 180, **k}))
def half(p, sx): p = np.asarray(p, float); return p if sx < 0 else (p*V(-1, 1))[::-1]
def lockdoor(sh, q, w=1.9, h=2.24, name='front6', c=('enam', 'enam', 'enamdk'), num=None, z=.06, out=.36, wide=.30, deep=.10, side=1, collar='craftlt', stripe=(.84, .18), lock=False, **anch):
    """the way in: a collar you could dock with, two heavy leaves set well back in it, a light in the thickness of the wall, and somewhere to ring. Returns its frame, front facing out, on the floor"""
    W, F = sh.W, sh.F; R = .46; G = sh.frm(q, 1.2); G = Frame(G.o[0], G.o[1], G.yaw, z, G.p)
    sh.cuts.append(sh.solid(rwin(q-w/2, q+w/2, z, z+h, R, .0, 8), [(-sh.t-.6, 0), (-.05, 0), (1.2, 0)], 'craftdk', smooth=50, ink=180)); sh.gap(q-w/2+.06, q+w/2-.06, z+h); sh.holes.append((q-w/2-wide, q+w/2+wide, 0, z+h+wide))
    # the collar: drawn flat, because the wall behind it isn't
    O = rwin(-w/2, w/2, -.30, h, R, .0, 8); g_ = lambda d: grow2(O, d); ring_ = lambda d, y: np.column_stack([g_(d)[:, 0], np.full(len(O), y), g_(d)[:, 1]]); S_ = [(.0, .34, 'craftdk'), (.0, -.10, 'craftdk'), (.012, -out+.10, 'trim'), (.05, -out+.03, 'trim'), (.10, -out, collar), (wide-.12, -out, collar), (wide-.05, -out+.03, collar), (wide, -out+.10, collar), (wide+.03, .30, None)]
    for (d0, y0, c0), (d1, y1, _) in zip(S_[:-1], S_[1:]): W.add(G, toward2(Soup(_q(np.array([ring_(d0, y0), ring_(d1, y1)])), c0, smooth=60, ink=180), O, d0 < wide-.2))
    # the light in the thickness of it
    u = grow2(O, -.006)[1:]; W.add(G, inward(Soup(_q(np.array([np.column_stack([u[:, 0], np.full(len(u), y), u[:, 1]]) for y in (-.19, -.105)]), close=False), 'glowwarm', glow=1, ink=180, hull=0), O).set(line=0))
    W.lamp(G, (0, -.12, h-.35), 3.0, .30); W.add(G, bevel(box(w+.06, out+.60, .06, 'trimdk'), .02).move(0, -out*.5+.02, -.045), *[box(w-.24, .035, .012, 'seal', hull=0).move(0, -out+.10+i*.09, .012).set(line=0) for i in range(4)])
    zi = h+wide*.52; W.add(G, slab(rwin(-.27, .27, zi-.062, zi+.062, .062, .062, 6), -out-.030, -out+.02, 'trimdk', .012)); W.node(name+'_id', G, front(rwin(-.225, .225, zi-.028, zi+.028, .028, .028, 6), -out-.038, -out-.01, 'glowwarm', glow=1, ink=180, hull=0).set(line=0))
    leafs(W, G, w, h, name, c, R, deep, stripe=stripe, lock=lock, near=2.0, **anch); return G
def grow2(O, g): e = np.roll(O, -1, 0)-O; e /= np.maximum(np.linalg.norm(e, axis=1, keepdims=True), 1e-9); n = np.stack([e[:, 1], -e[:, 0]], 1); m = np.roll(n, 1, 0); return O+(n+m)/np.maximum(1+(n*m).sum(1, keepdims=True), .3)*g
def toward2(q, O, in_):
    """a band round an outline: facing the middle of it, or away, and never backwards"""
    m = np.array([O[:, 0].mean(), 0, (O[:, 1].max()+O[:, 1].min())/2]); n, c = q.fn(), q.cen(); d = ((c-m)*V(1, 0, 1)*n).sum(1)*(-1 if in_ else 1)+(-n[:, 1])*.35; q.P[d < 0] = q.P[d < 0][:, ::-1]; return q
def inward(q, O): m = np.array([O[:, 0].mean(), 0, (O[:, 1].max()+O[:, 1].min())/2]); n, c = q.fn(), q.cen(); d = ((m-c)*V(1, 0, 1)*n).sum(1); q.P[d < 0] = q.P[d < 0][:, ::-1]; return q
def leafs(W, G, w, h, name, c=('enam', 'enamlt', 'enamdk'), R=.46, y=.10, th=.11, stripe=(.84, .18), port=.30, pz=1.52, lock=False, how='split', deco=None, **anch):
    """two leaves with one round window between them"""
    w_, H = w-.05, h-.025; arc = [(-w_/2+R*(1-math.cos(t)), H-R*(1-math.sin(t))) for t in np.linspace(0, math.pi/2, 8)]; L = np.array([(-w_/2, .02), (-.008, .02), (-.008, H), *[p for p in arc[::-1] if p[0] < -.02]]); t = np.linspace(math.pi/2, 1.5*math.pi, 14); hc = lambda r: np.array([(r*math.cos(x)-.008, pz+r*math.sin(x)) for x in t]); a, b = y, y+th
    for sx, n in ((-1, 'L'), (1, 'R')):
        q = [slab(half(L, sx), a, b, c[0], .022)]; I_ = Polygon(L).buffer(-.12, join_style='round', quad_segs=4).difference(Point(0, pz).buffer(port+.115, 16)) if port else Polygon(L).buffer(-.12); I_ = polys(I_)[0]
        for y0, y1 in ((a-.022, a+.01), (b-.01, b+.022)): q.append(slab(half(np.array(I_.simplify(.004).exterior.coords)[:-1][::(1 if I_.exterior.is_ccw else -1)], sx), y0, y1, c[1], .012))
        if stripe: s0, s1 = stripe[0]-.06, stripe[0]-.06+stripe[1]; q += [box(w_/2-.03, .012, s1-s0, 'enamc', hull=0).move(sx*(w_/4+.004), yy, s0).set(line=0) for yy in (a-.024, b+.024)]
        q += [box(.030, th+.05, H-.04, 'seal', .008, hull=.3).move(sx*.017, (a+b)/2, .03)]
        if port:
            for y0, y1, s in ((a-.05, a+.01, -1), (b-.01, b+.05, 1)): q += [slab(half(hc(port+.075), sx), y0, y1, 'trim', .014), front(half(hc(port), sx), y0+(-.006 if s < 0 else .02), y1+(.006 if s > 0 else -.02), 'glowdoor', glow=1, ink=180, hull=0)]
        W.node(name+n, G, q+(deco(sx, a, b) if deco else []), pivot=(0, (a+b)/2, 0))
    W.anchor('auto_'+name, G, (0, (a+b)/2, 0), w=w, h=h, how=how, **({'lock': 1} if lock else {}), **anch)

def runlight(sh, q, z, c='glowred', r=.055):
    """port is red and starboard is green, and they've never been switched off, because nobody knows where the switch is"""
    G = sh.frm(q, z); sh.W.add(G, lathe([(r*1.7, 0), (r*1.6, .02), (r*1.15, .035)], 'trim', 16, caps=(False, False), smooth=60, ink=180).rot('x', 90), gball(r, c, 12, 9, glow=1, hull=.3).move(0, -.03, 0).set(line=0)); sh.W.glowat(G, (0, -.08, 0), .32, 'halo', {'glowred': '#ff8f78', 'glowteal': '#8ef0dc'}.get(c, '#ffd98a'))
def registry(sh, n, q, z, h, c='craftlt', w=.17):
    """the number it was built under, in letters you could read from another ship"""
    x = 0.
    for k in str(n):
        g = unary_union([ribbon([(q+(x+a)*h, z+b*h) for a, b in st], w*h) for st in DIGIT[int(k)]]); sh.decal(g, c); x += .92
def grille(sh, q, z, w=.9, h=.30, n=4, c='craftdk'):
    P = rwin(q-w/2, q+w/2, z, z+h, .07, .07, 4); sh.decal(Polygon(P), 'seal', .005)
    for i in range(n): sh.decal(Polygon(rwin(q-w/2+.04, q+w/2-.04, z+h*(i+.22)/n, z+h*(i+.70)/n, .02, .02, 2)), c, .012)
