"""The planting: an atomic-age botanic garden. Soft clipped shrubs, saucer trees, starburst alliums, gramophone lilies and light-bulb flowers.

Shapes are smooth with one bold outline; leaves are suggested by a few drawn marks, never by edges.
"""
from scene import *
from kit import ball as gball, _quads as _q
from sdf import U, S, ell, cap, chain, skin, tor, grad, split, project

_C = {}
class Made(tuple): key = None        # (soups, marks), and what to call it if it turns up again
def proto(key, make):
    if key not in _C: _C[key] = make()
    m = Made(_C[key]); m.key = key; return m
def grow(s, z0, h, k=.35): s.sway = lambda q: np.clip((q[:, 2]-z0)/h, 0, 1)**1.6*k; return s
def soft(q, **k): q.N = None; q.smooth = 75; q.ink = 180; q.line = 0; return q.set(**k)
def put(W, F, made, s=1., k=.12, h=1.):
    """place (soups, marks) at a frame, scaled, swaying from the ground up"""
    p = F.pt(0, 0, 0); z0 = p[2]; key = getattr(made, 'key', None)
    if key and not W.static.grp and hasattr(W, 'inst'): W.inst.setdefault(key, (made, k, h, []))[3].extend([*g3(p), round(math.radians(F.dir()), 3), round(float(s), 3)]); return       # one more of those: just say where
    f = lambda q: np.clip((q[:, 2]-z0)/(h*s), 0, 1)**1.6*k
    for q in made[0]: q = q.copy().scale(s); q.sway = f; W.add(F, q)
    for m in made[1]: W.line(F, np.asarray(m)*s, 1.25, sway=f)

# ------------------------------------------------------------------ drawn foliage
def marks(f, n, size, seed, c=(0, 0, .4), R=2.2, zlo=.12, zhi=9):
    """little U-shaped pen strokes hugging the surface of f"""
    r = random.Random(seed); out = []; c = V(*c); tries = 0; got = []
    while len(out) < n and tries < n*14:
        tries += 1; a, z = r.random()*TAU, r.uniform(-.1, .92); d = V(math.cos(a)*math.sqrt(1-z*z), math.sin(a)*math.sqrt(1-z*z), z); p = project(f, (c+d*R)[None], -d)[0]
        if np.isnan(p[0]) or not zlo < p[2] < zhi or any(np.linalg.norm(p-g) < size*2.7 for g in got): continue
        N = grad(f, p[None])[0]; u = V(0, 0, 1)-N*N[2]; u /= max(np.linalg.norm(u), 1e-6); s = np.cross(u, N); t = r.uniform(-.5, .5); u, s = u*math.cos(t)+s*math.sin(t), s*math.cos(t)-u*math.sin(t); k = size*r.uniform(.75, 1.2)
        th = np.linspace(-2.75, -.40, 6); q = p+np.outer(np.cos(th)*k, s)+np.outer(np.sin(th)*k*.8, u); g = grad(f, q); q = q-g*f(q)[:, None]+g*.012; out.append(q); got.append(p)
    return out
def dress_puff(f, lo, hi, tris, seed, c, clt, cdk, n=9, size=.10, cen=(0, 0, .4), light=(.42, -.18, .88), vox=.05, cut_=.60):
    """skin a shrub, then paint one clean highlight and a dark skirt"""
    q = skin(f, lo, hi, vox, tris, c); L = V(*light); L = L/np.linalg.norm(L); split(q, lambda p: cut_-grad(f, p, .03)@L, clt); split(q, lambda p: p[:, 2]-hi[2]*.13, cdk); o = [soft(q)]
    return o, marks(f, n, size, seed, cen, zlo=hi[2]*.18)
KINDS = {'bush': ('bush', 'bushlt', 'bushlo'), 'fern': ('fern', 'fernlt', 'ferndk'), 'plum': ('plum', 'plumlt', 'framedk'), 'moss': ('moss', 'mosslt', 'bushlo')}
def bury(q, B, me):
    """drop what nobody can see: anything wholly inside a neighbouring puff, or under the lawn"""
    p = q.P.reshape(-1, 3); k = (q.P[..., 2] < -.03).all(1)
    for j, b in enumerate(B):
        if j != me: k |= (np.linalg.norm(p-V(*b[:3]), axis=1) < b[3]*.955).reshape(-1, 3).all(1)
    q.P = q.P[~k]; q.c = q.c[~k]; return q
def cloud(B, seed, kind, berries=None, n=8, cen=(0, 0, .4), size=.10, light=(.42, -.18, .88)):
    """a shrub drawn the cartoon way: overlapping puffs, each with its own outline. B: (x, y, z, r)"""
    c, clt, cdk = KINDS[kind]; o = []; L = V(*light); L = L/np.linalg.norm(L); r = random.Random(seed)
    for me, (x, y, z, R) in enumerate(B):
        q = gball(R, c, 11, 7).move(x, y, z); q.smooth = 80; C = V(x, y, z); split(q, lambda p: .66-(p-C)@L/R, clt); split(q, lambda p: p[:, 2]-.10, cdk); o.append(soft(bury(q, B, me)))
    f = lambda p: np.min([np.linalg.norm(p-V(*b[:3]), axis=1)-b[3] for b in B], 0)
    if berries:
        for i in range(10):
            z = .92-.95*(i+.5)/10; a = i*2.39996+seed+1.1; d = V(math.cos(a)*math.sqrt(1-z*z), math.sin(a)*math.sqrt(1-z*z), z); p = project(f, (V(*cen)+d*2.4)[None], -d)[0]
            if not np.isnan(p[0]): o.append(gball(.055*r.uniform(.8, 1.2), berries, 6, 5, hull=.8).move(*(p+d*.025)).set(line=0))
    return o, marks(f, n, size, seed, cen, zlo=.2)
def puff_(seed, kind, berries=None):
    """a shrub like a small cloud that has decided to stay"""
    r = random.Random(seed); m = 6; B = [(0, 0, .46, .50)]; ph = r.random()
    for i in range(m): a = (i+ph)/m*TAU+r.uniform(-.14, .14); R = r.uniform(.28, .37); B.append((.55*math.cos(a), .55*math.sin(a), R*.78, R))
    for i in range(3): a = (i+ph+.4)/3*TAU+r.uniform(-.2, .2); R = (.41, .31, .27)[i]; B.append(((.12, .38, .40)[i]*math.cos(a), (.12, .38, .40)[i]*math.sin(a), (.82, .68, .62)[i], R))
    return cloud(B, seed, kind, berries)
def bush(W, F, s=1., seed=0, kind='bush', berries=None): put(W, F, proto(('puff', seed % 5, kind, berries), lambda: puff_(seed % 5, kind, berries)), s, .10, 1.2); W.ccyl(F, 0, 0, .74*s, 0, .95*s)
def hedge(W, F, L, h=.95, w=.75, seed=1, kind='bush', col=True, berries=None):
    """a caterpillar of a hedge"""
    r = random.Random(seed); n = max(2, int(round(L/.62))); st = L/n; B = []
    for i in range(n): x = -L/2+st*(i+.5); k = r.uniform(.92, 1.08); B += [(x, r.uniform(-.04, .04), h*.60*k, h*.42), (x+st*.45, -w*.24, h*.27, h*.34*k), (x-st*.1, w*.24, h*.27, h*.34)]
    q, _ = cloud(B, seed, kind, berries, n=0); f = lambda p: np.min([np.linalg.norm(p-V(*b[:3]), axis=1)-b[3] for b in B], 0); mk = []
    for i in range(max(1, n//2)): mk += marks(f, 3, .10, seed*9+i, (-L/2+st*2*(i+.5), 0, h*.45), zlo=.2)
    put(W, F, (q, mk), 1, .06, h); col and W.cbox(F, 0, 0, L+.1, w, 0, h)
def topiary(W, F, kind='rocket', s=1., c='moss'):
    """clipped by a robot with strong opinions"""
    def make():
        if kind == 'rocket': fin = lambda a: chain([V(math.cos(a)*.18, math.sin(a)*.18, .62), V(math.cos(a)*.50, math.sin(a)*.50, .34), V(math.cos(a)*.56, math.sin(a)*.56, .20)], [.15, .13, .09], .03); f = U(.05, ell((0, 0, 1.18), (.36, .36, .88)), *[fin(a) for a in (-1.2, .9, 3.0)]); lo, hi, t = (-.9, -.9, -.05), (.9, .9, 2.2), 760
        elif kind == 'planet': f = U(.05, ell((0, 0, 1.12), (.52, .52, .52)), ell((0, 0, .26), (.40, .40, .36)), cap((0, 0, .3), (0, 0, .8), .13)); lo, hi, t = (-1, -1, -.05), (1, 1, 1.8), 640
        else: f = U(.05, ell((0, 0, 1.0), (.86, .86, .24)), ell((0, 0, 1.18), (.42, .42, .36)), cap((0, 0, .2), (0, 0, 1.0), .15), ell((0, 0, .20), (.42, .42, .30))); lo, hi, t = (-1.1, -1.1, -.05), (1.1, 1.1, 1.8), 760
        q, m = dress_puff(f, lo, hi, t, 3, *KINDS[c], n=9, size=.085, cen=(0, 0, 1.0), vox=.045, cut_=.56)
        if kind == 'planet': q.append(lathe([(.70, -.045), (.98, -.03), (1.0, .02), (.70, .045)], 'mosslt', 28, caps=(False, False), smooth=60, ink=180, line=0).rot('x', 14).rot('y', 10).move(0, 0, 1.12)); q[-1].P = np.concatenate([q[-1].P, q[-1].P[:, ::-1]*V(1, 1, 1)-V(0, 0, .004)]); q[-1].c = np.concatenate([q[-1].c]*2)
        return q, m
    put(W, F, proto(('top', kind, c), make), s, .05, 2.); W.ccyl(F, 0, 0, .5*s, 0, 1.7*s)

# ------------------------------------------------------------------ leaves and flowers
def leaf(p, w, c, c2, fold=.28, th=.012):
    """a two-tone paddle: one half light, one half dark, folded along the rib. p: centre line, w: half widths"""
    p = np.asarray(p, float); n = len(p); t = np.gradient(p, axis=0); t /= np.linalg.norm(t, axis=1, keepdims=True); h_ = (p[-1]-p[0])*V(1, 1, 0); h_ /= max(np.linalg.norm(h_), 1e-6); sd = np.broadcast_to(V(h_[1], -h_[0], 0), p.shape); up = np.cross(sd, t); w = np.asarray(w)[:, None]
    A, B = p+sd*w+up*w*fold, p-sd*w+up*w*fold; o = []
    for X, col, flip in ((A, c, False), (B, c2, True)):
        T = np.concatenate([np.stack([p[:-1], X[1:], X[:-1]], 1), np.stack([p[:-1], p[1:], X[1:]], 1)]); T = T[:, ::-1] if flip else T; up_ = np.cross(T[:, 1]-T[:, 0], T[:, 2]-T[:, 0])[:, 2].sum() > 0; T = T if up_ else T[:, ::-1]
        o.append(Soup(np.concatenate([T, T[:, ::-1]-V(0, 0, th)]), col, smooth=50, ink=180, line=0, hull=.9))
    return o
def arc(h, r, a, n=7, drop=.8): return bez([(0, 0, 0), (math.cos(a)*r*.12, math.sin(a)*r*.12, h), (math.cos(a)*r, math.sin(a)*r, h*drop)], n)
def leafy(W, F, s=1., c='leaf', n=6, seed=0, c2=None):
    """a rosette of broad paddles"""
    seed %= 4
    def make():
        pair = {'leaf': ('mosslt', 'moss'), 'leafblue': ('fernlt', 'fern'), 'plum': ('plumlt', 'plum')}.get(c, (c, c2 or c)); r = random.Random(seed); o = []; w = np.array([.02, .035, .07, .13, .175, .19, .17, .11, .006])
        for i in range(n): a = i/n*TAU+r.uniform(-.2, .2); k = r.uniform(.85, 1.1); hi_ = i % 2; o += leaf(bez([(0, 0, 0), (math.cos(a)*.10, math.sin(a)*.10, (.62, .95)[hi_]*k), (math.cos(a)*(.62, .44)[hi_]*k, math.sin(a)*(.62, .44)[hi_]*k, (.34, .74)[hi_]*k)], 9), w*k, *pair, fold=.22)
        return o, []
    put(W, F, proto(('leafy', c, n, seed, c2), make), s, .40, 1.)
def stem(p, r0, r1, c, n=6): p = np.asarray(p, float); return tube(p, r0, c, n, rs=np.linspace(r0, r1, len(p)), smooth=70, ink=180, line=0)
def curl_plant(W, F, s=1., c='fern', tip='coral', seed=0):
    """fiddlehead: a fat striped crozier with a berry at its heart, usually with a smaller sibling"""
    pal = {'fern': ('fern', 'fernlt'), 'stalk': ('plum', 'plumlt'), 'coral': ('coraldk', 'coral')}[c if c in ('fern', 'stalk', 'coral') else 'fern']
    def one(k, yaw, x):
        a = np.linspace(0, TAU*1.55, 26); r = .30*(1-a/(TAU*1.86)); base = crom([(0, 0, 0), (.07, 0, .32), (.05, 0, .72), (0, 0, 1.02)], 5)[:-1]; sp = np.stack([-.30+r*np.cos(a), 0*a, 1.02+r*np.sin(a)], 1); p = np.concatenate([base, sp]); rs = np.concatenate([np.linspace(.105, .088, len(base)), np.linspace(.088, .034, len(sp))]); cs = [pal[(i//2) % 2] for i in range(len(p)-1)]
        q = tube(p, .1, cs, 8, rs=rs, smooth=70, ink=180); q.line = 0; return [x_.scale(k).rot('z', yaw).move(*x) for x_ in (q, gball(.075, tip, 9, 7).move(-.30, 0, 1.02).set(line=0))]
    make = lambda: (one(1., 0, (0, 0, 0))+(one(.62, 150, (.20, .12, 0)) if seed % 3 != 1 else [])+(one(.45, 70, (-.05, -.22, 0)) if seed % 3 == 2 else []), []); put(W, F, proto(('curl', c, tip, seed % 3), make), s, .42, 1.3)
def bulb_plant(W, F, s=1., c='leafblue', tip='petal', n=3, seed=0, lit=False):
    """starburst allium: a sphere of spokes, each with its own small opinion"""
    seed %= 3
    def make():
        r = random.Random(seed); o = []; pal = {'petal': ('petal', 'petal3'), 'coral': ('coral', 'mustard'), 'aqua': ('aqualt', 'bone'), 'mustard': ('mustard', 'coral')}.get(tip, (tip, 'bone'))
        for i in range(n):
            a = i/n*TAU+r.random()*1.2; h = (.98, .70, .52, .4)[i % 4]*r.uniform(.94, 1.08); e = V(math.cos(a)*(.10+.16*i), math.sin(a)*(.10+.16*i), h); R = (.27, .20, .16, .14)[i % 4]; o.append(stem(bez([(0, 0, 0), (e[0]*.1, e[1]*.1, h*.7), e], 6), .026, .018, 'fern')); o.append(gball(R*.36, pal[1], 8, 5).move(*e).set(line=0)); m = 18 if i == 0 else 11
            for j in range(m): z = 1-2*(j+.5)/m; t = j*2.39996; d = V(math.cos(t)*math.sqrt(1-z*z), math.sin(t)*math.sqrt(1-z*z), z); o.append(tube([e+d*R*.3, e+d*R], .009, pal[0], 3, caps=(False, False), smooth=70, ink=180, hull=.45).set(line=0)); o.append(gball(R*.155, pal[j % 5 == 0], 5, 3, hull=.7).move(*(e+d*R)).set(line=0))
        for i in range(3): a = i*TAU/3+r.random(); o += leaf(arc(.34, .40, a, 6, .5), [.03, .06, .075, .07, .045, .003], 'fernlt', 'fern')
        return o, []
    put(W, F, proto(('bulb', c, tip, n, seed), make), s, .5, 1.1)
def gramophone(W, F, s=1., c='coral', c2='bone', heart='mustard', seed=0, n=2):
    """a lily that grew up near a gramophone"""
    r = random.Random(seed); o = []; m = 32
    def horn(k, h, yaw, tilt, x):
        prof = [(.035, 0), (.05, .12), (.085, .26), (.16, .38), (.28, .46), (.40, .49)]; A = np.arange(m)/m*TAU; sc = lambda i: 1+(.10 if i == len(prof)-1 else .03 if i == len(prof)-2 else 0)*np.cos(A*8)
        R = [np.column_stack([q*sc(i)*np.cos(A), q*sc(i)*np.sin(A), np.full(m, z)]) for i, (q, z) in enumerate(prof)]; out = loft(R, c, (True, False), smooth=60, ink=180); ins = loft([x_*V(.93, .93, 1)+V(0, 0, .012) for x_ in R[1:]], 'coraldk', (True, False), smooth=60, ink=180, line=0, hull=0); ins.P = ins.P[:, ::-1]; ins.c[:] = IDX[c]
        az = lambda q: (np.floor(np.arctan2(q.cen()[:, 1], q.cen()[:, 0])/TAU*m+.001).astype(int) % 4) < 2; out.paint(c2, az(out)); ins.paint(c2, az(ins)); ins.paint(heart, (ins.cen()[:, 2] < .33)); out.line = 0
        P = [out, ins, gball(.055, 'lampglow', 8, 6, glow=1, hull=.6).move(0, 0, .30).set(line=0), tube([(0, 0, .1), (0, 0, .30)], .016, heart, 5, hull=0).set(line=0)]; tip = V(math.sin(math.radians(yaw)), -math.cos(math.radians(yaw)), 0); P = [q.scale(k).rot('x', tilt).rot('z', yaw).move(*(V(*x)+tip*.10+V(0, 0, h))) for q in P]
        return P+[stem(crom([x, V(*x)*1.0-tip*.10+V(0, 0, h*.55), V(*x)-tip*.02+V(0, 0, h*.93), V(*x)+tip*.12+V(0, 0, h)], 4), .040, .030, 'fern')]
    o += horn(1., .86, 0, 62, (0, 0, 0)); o += horn(.70, .52, r.uniform(50, 80), 52, (.18, .06, 0)) if n > 1 else []; o += horn(.56, .60, -r.uniform(70, 100), 58, (-.16, .10, 0)) if n > 2 else []
    for i in range(4): a = i*TAU/4+.5+r.random()*.4; o += leaf(arc(.40, .52, a, 7, .55), [.04, .09, .12, .125, .10, .06, .004], 'mosslt', 'moss')
    put(W, F, (o, []), s, .30, 1.2)
def lightbulb(W, F, s=1., seed=0, n=3, light=True):
    """filament bells: they come on at dusk, and it is always dusk"""
    r = random.Random(seed); o = []
    for i in range(n):
        a = i/n*TAU+r.random()*.8; h = r.uniform(.82, 1.25)*(1-.12*i); d = V(math.cos(a), math.sin(a), 0); e = d*(.40+.08*i)+V(0, 0, h*.80); o.append(stem(bez([(0, 0, 0), d*.02+V(0, 0, h*1.05), d*.36+V(0, 0, h*1.22), e+V(0, 0, .16)], 10), .034, .018, 'plum')); o.append(lathe([(.02, .17), (.05, .15), (.055, .06), (.052, .04)][::-1], 'gold', 8, smooth=40, ink=180).move(*e).set(line=0)); o.append(lathe([(.0, -.235), (.055, -.225), (.105, -.17), (.118, -.10), (.09, -.02), (.052, .05)], 'bulbon', 12, smooth=80, ink=180, glow=1).move(*e).set(line=0)); W.glowat(F, e*s+V(0, 0, -.1*s), .46*s, 'halo', '#ffe0a0')
        if light and i == 0: W.lamp(F, e*s+V(0, 0, -.25), 2.6, .5)
    for i in range(4): a = i*TAU/4+r.random()*.5; o += leaf(arc(.28, .40, a, 6, .5), [.03, .07, .09, .085, .05, .003], 'plumlt', 'plum')
    put(W, F, (o, []), s, .30, 1.2)
def mushroom(W, F, s=1., c='coral', dots='bone', n=3, lit=False, seed=0):
    """a family of toadstools with good posture"""
    seed %= 2
    def make():
        o = []; r = random.Random(seed)
        for i in range(n):
            k = (1, .70, .50)[i]; x, y = ((0, 0), (.40, -.16), (-.30, -.30))[i]; h = (.66, .40, .26)[i]; R = (.36, .27, .20)[i]; prof = [(.10*k, h-.02), (R*.72, h-.07*k), (R*.97, h-.03*k), (R, h+.05*k), (R*.86, h+.17*k), (R*.52, h+.28*k), (0, h+.32*k)]; P = [lathe([(.12*k, 0), (.080*k, .12*k), (.070*k, h*.6), (.09*k, h+.03)], 'bone', 7, smooth=60, ink=180).set(line=0), lathe(prof, ['bonedk', 'bonedk', c, c, c, c], 14, smooth=55, ink=180, caps=(False, False)).set(line=0)]
            for j in range(7): e, a = ((0, 0), *[((.60 if q % 2 else .92), q*TAU/6+.4+i) for q in range(6)])[j]; rr_, zz = zip(*prof[3:][::-1]); z = np.interp(R*e, rr_, zz); P.append(gball((.075 if e < .7 else .055)*k**.7, dots, 7, 4, sq=(1, 1, .38), hull=0).rot('y', 52*e**2).rot('z', math.degrees(a)).move(R*e*math.cos(a), R*e*math.sin(a), z).set(line=0))
            o += [q.rot('x', r.uniform(-6, 6)).move(x, y, 0) for q in P]
        return o, []
    put(W, F, proto(('mush', c, dots, n, seed), make), s, .10, 1.); W.ccyl(F, 0, 0, .16*s, 0, .9*s)

# ------------------------------------------------------------------ trees
def trunk(p, r0, r1, c='plum', c2='plumlt', s=1., bands=True):
    p = np.asarray(p, float)*s; k = len(p); rs = np.linspace(r0, r1, k)*s; rs[0] *= 1.55; rs[1] *= 1.12; cs = [c2 if bands and i % 5 == 3 else c for i in range(k-1)]; return tube(p, .1, cs, 10, rs=rs, smooth=60, ink=180).set(line=0)
def saucer(r, c, rim, under, k=1.): return lathe([(r*.12, -.02*k), (r*.55, -.11*k), (r*.93, -.02*k), (r, .07*k), (r*.95, .16*k), (r*.62, .36*k), (r*.25, .47*k), (0, .49*k)], [under, under, rim, rim, c, c, c], 22, caps=(True, False), smooth=50, ink=180).set(line=0)
def tree(W, F, s=1., c='leafblue', c2='leaf', seed=0, bulbs=True):
    """saucer tree: canopies parked one above another, with lamps slung underneath"""
    P = {'leafblue': ('fern', 'fernlt', 'ferndk'), 'leaf': ('moss', 'mosslt', 'bushlo'), 'petal3': ('plum', 'plumlt', 'framedk'), 'coral': ('coral', 'corallt', 'coraldk')}; z0 = F.pt(0, 0, 0)[2]; p = crom([(0, 0, -.1), (.16, .05, .8), (-.16, -.05, 1.8), (.16, .06, 2.8), (.05, 0, 3.7)], 6); o = [trunk(p, .20, .09)]
    for i, (x, y, z, r, k) in enumerate(((.05, 0, 3.62, 1.50, c), (-.92, .30, 2.62, .98, c2), (1.02, -.22, 2.18, .84, c))):
        a, b, d = P.get(k, P['leaf']); q = saucer(r, a, b, d, 1.15 if i == 0 else 1.); q.rot('x', (3, -5, 5)[i]).rot('y', (-3, 5, -4)[i]).move(x, y, z); o.append(q)
        if i: o.append(stem(bez([(.02, 0, z-.95), (x*.45, y*.45, z-.75), (x, y, z+.02)], 7), .085, .045, 'plum', 8))
        if bulbs:
            for j in range((5, 3, 3)[i]): t = j*TAU/(5, 3, 3)[i]+i; e = V(x+r*.70*math.cos(t), y+r*.70*math.sin(t), z-.36-.10*(j % 2)); o += [tube([e+V(0, 0, .04), e+V(0, 0, .34)], .008, 'black', 4, hull=.3).set(line=0), gball(.075, ('bulbon', 'neonpink', 'neonteal')[(i+j) % 3 if j % 2 else 0], 8, 6, glow=1, hull=.7).move(*e).set(line=0)]
    f = lambda q: np.clip((q[:, 2]-z0-1.*s)/(3*s), 0, 1)**1.6*.26
    for q in o: q = q.scale(s) if q is not o[0] else q.scale(s); q.sway = f; W.add(F, q)
    W.ccyl(F, 0, 0, .30*s, 0, 4); W.lamp(F, (0, 0, 2.3*s), 3.2*s, .40)
def pom_tree(W, F, s=1., kind='fern', seed=0):
    """poodle tree: a wandering trunk that ends in several good ideas"""
    z0 = F.pt(0, 0, 0)[2]; f = lambda q: np.clip((q[:, 2]-z0-.6*s)/(2.6*s), 0, 1)**1.6*.26; p = crom([(0, 0, -.1), (-.18, 0, .7), (.18, .05, 1.5), (-.02, 0, 2.3)], 6); o = [trunk(p, .17, .09, 'rust', 'mustarddk')]; mk = []
    for i, (x, y, z, k, a) in enumerate(((-.02, 0, 2.35, .92, 0), (-.86, .12, 1.62, .62, .55), (.80, -.10, 1.42, .55, .36), (.42, .52, 2.0, .48, .8))):
        q, m = proto(('puff', (i+seed) % 4, kind), lambda i=i: puff_((i+seed) % 4, kind)); o += [u.copy().scale(k).rot('z', i*70).move(x, y, z-.25*k) for u in q]; R = rotm('z', i*70); mk += [(np.asarray(u)*k)@R.T+V(x, y, z-.25*k) for u in m]
        if i: o.append(stem(bez([(0, 0, .5+a), (x*.6, y*.6, .55+a), (x, y, z+.05)], 6), .075, .05, 'rust', 8))
    for q in o: q = q.scale(s); q.sway = f; W.add(F, q)
    for m in mk: W.line(F, m*s, 1.25, sway=f)
    W.ccyl(F, 0, 0, .28*s, 0, 3)
def sputnik_tree(W, F, s=1., a='mustard', b='coral', seed=0):
    """a dandelion clock with delusions of broadcasting"""
    z0 = F.pt(0, 0, 0)[2]; f = lambda q: np.clip((q[:, 2]-z0-.6*s)/(3*s), 0, 1)**1.6*.30; C = V(.1, 0, 3.05); o = [trunk(crom([(0, 0, -.1), (.12, 0, .9), (-.08, .03, 1.9), (.1, 0, 2.9)], 6), .13, .07, 'aquadk', 'aqua'), gball(.30, b, 14, 10).move(*C).set(line=0)]; m = 30
    for j in range(m): z = 1-2*(j+.5)/m; t = j*2.39996; d = V(math.cos(t)*math.sqrt(1-z*z), math.sin(t)*math.sqrt(1-z*z), z); L = 1.05 if j % 2 else .78; o += [tube([C+d*.25, C+d*L], .020, 'aqua', 3, caps=(False, False), hull=.6).set(line=0), gball(.105 if j % 2 else .075, a if j % 2 else 'bone', 7, 5).move(*(C+d*L)).set(line=0)]
    for i in range(5): t = i*TAU/5; o += leaf(arc(.55, .75, t, 7, .5), [.05, .11, .15, .15, .12, .07, .004], 'fernlt', 'fern')
    for q in o: q = q.scale(s); q.sway = f; W.add(F, q)
    W.ccyl(F, 0, 0, .24*s, 0, 3)

# ------------------------------------------------------------------ lawn dressing
def tuft(W, F, s=1., seed=0, c='mosslt', c2='moss'):
    seed %= 3
    def make():
        r = random.Random(seed); o = []
        for i in range(5): a = r.random()*TAU; h = r.uniform(.16, .32); p = bez([(math.cos(a)*.03, math.sin(a)*.03, -.02), (math.cos(a)*.05, math.sin(a)*.05, h*.8), (math.cos(a)*h*.55, math.sin(a)*h*.55, h)], 4); w = V(-math.sin(a), math.cos(a), 0)*.028; A, B = p+w*np.array([1, .8, .5, .02])[:, None], p-w*np.array([1, .8, .5, .02])[:, None]; T = np.concatenate([np.stack([A[:-1], B[:-1], B[1:]], 1), np.stack([A[:-1], B[1:], A[1:]], 1)]); o.append(Soup(np.concatenate([T, T[:, ::-1]+V(0, 0, .001)]), c if i % 2 else c2, smooth=60, ink=180, line=0, hull=.6))
        return o, []
    put(W, F, proto(('tuft', c, c2, seed), make), s, .5, .3)
def daisy(W, F, s=1., seed=0, c='bone'):
    seed %= 3
    def make():
        r = random.Random(seed); o = []
        for i in range(3):
            a = i*TAU/3+r.random(); h = r.uniform(.14, .26); e = V(math.cos(a)*.10, math.sin(a)*.10, h); o.append(stem([(0, 0, 0), e*V(.6, .6, .6), e], .011, .009, 'moss', 4)); o.append(cyl(.032, .022, 'mustard', 7, .02, hull=.5).move(*e).set(line=0)); T = []
            for j in range(6): b = j*TAU/6; u, v = V(math.cos(b), math.sin(b), .25), V(-math.sin(b), math.cos(b), 0); T += [[e, e+u*.05-v*.026, e+u*.088], [e, e+u*.088, e+u*.05+v*.026]]
            T = np.array(T); o.append(Soup(np.concatenate([T, T[:, ::-1]-V(0, 0, .004)]), c, smooth=30, ink=180, line=0, hull=.6))
        return o, []
    put(W, F, proto(('daisy', c, seed), make), s, .4, .3)
def coral_plant(W, F, s=1., c='coral', c2='corallt', seed=0, n=9):
    """a fistful of fat fingers, some of them forked"""
    def make():
        r = random.Random(seed); o = []
        for i in range(n):
            a = i*2.4+r.uniform(-.2, .2); k = (i+.6)/n; R = .10+.42*k; h = .92-.42*k+r.uniform(-.06, .06); e = V(math.cos(a)*R, math.sin(a)*R, h); m = e*V(.55, .55, .5)
            P = bez([(math.cos(a)*.06, math.sin(a)*.06, 0), m*V(.8, .8, 1), e], 5); o.append(tube(P, .05, c, 6, rs=[.045, .058, .066, .066, .05], smooth=70, ink=180).set(line=0)); o.append(ball(.054, c2, 6, 4).move(*e).set(line=0))
            if i % 2 == 0: b = a+r.choice((-1, 1))*1.1; e2 = m+V(math.cos(b)*.17, math.sin(b)*.17, .24); o.append(tube(bez([m, m+(e2-m)*V(.7, .7, .3), e2], 5), .045, c, 5, rs=[.05, .05, .052, .052, .042], smooth=70, ink=180).set(line=0)); o.append(ball(.044, c2, 5, 4).move(*e2).set(line=0))
        return o, []
    put(W, F, proto(('coral', c, seed % 4, n), make), s, .05, 1.0); W.ccyl(F, 0, 0, .3*s, 0, .6*s)
def vines(W, F, L=2., seed=0, drop=1.0, trough=True, c='fern', c2='fernlt'):
    """a window box that has stopped listening. hangs in front of y = 0 from z = 0"""
    r = random.Random(seed); o = []
    if trough: W.add(F, bevel(box(L, .30, .26, 'bone'), .04).move(0, .08, -.14))
    lf = lambda p, k, cc: ball(k, cc, 6, 4, sq=(1, .5, 1.15), hull=.75).move(*p).set(line=0)
    for i in range(int(L/.21)): x = -L/2+.1+i*.21; o.append(ball(r.uniform(.11, .16), (c, c2, c)[i % 3], 9, 6, sq=(1, .9, .8)).move(x, r.uniform(-.02, .12), .13+r.uniform(-.02, .06)).set(line=0))
    for i in range(int(L/.30)):
        x = -L/2+.16+i*.30+r.uniform(-.05, .05); d = drop*r.uniform(.45, 1.0); n = max(2, int(d/.13)); y = -.13
        o.append(tube([(x, 0, .10), (x, y, .02), (x+.02, y-.02, -d)], .012, 'moss', 4, hull=.5, ink=180).set(line=0)); o += [lf((x+(.045 if j % 2 else -.045), y-.02, .02-j*.13), .085-.03*j/n, (c, c2)[(i+j) % 2]) for j in range(n)]
    put(W, F, (o, []), 1., .06, 1.0)
def pot(W, F, c='coral', plant=curl_plant, s=.6, c2='bone', **k):
    """a planter on three pegs, straight out of a furniture catalogue"""
    W.add(F, lathe([(.17, .16), (.27, .20), (.30, .30), (.28, .44), (.25, .45)], [c, c2, c, c], 14, smooth=50, ink=40), cyl(.24, .02, 'soil', 12, ink=180).move(0, 0, .42), *[tube([(.13*math.cos(a), .13*math.sin(a), .20), (.21*math.cos(a), .21*math.sin(a), 0)], .020, 'wooddk', 5, hull=.7).set(line=0) for a in np.arange(3)*TAU/3+.5]); plant(W, F.sub(z=.42), s, **k); W.ccyl(F, 0, 0, .28, 0, .46)

if __name__ == '__main__':     # python art/flora.py : a contact sheet for the gallery page
    import os
    W = World(); g = GLB(); sheet = dict(puff0=lambda F: bush(W, F, 1, 0), puff1=lambda F: bush(W, F, 1, 1, 'fern'), puff2=lambda F: bush(W, F, 1, 2, 'moss', 'coral'), hedge=lambda F: hedge(W, F, 3.6), trocket=lambda F: topiary(W, F, 'rocket'), tplanet=lambda F: topiary(W, F, 'planet'), tsaucer=lambda F: topiary(W, F, 'saucer'),
        curl=lambda F: curl_plant(W, F, 1, seed=2), curl2=lambda F: curl_plant(W, F, 1, 'stalk', 'mustard', seed=0), allium=lambda F: bulb_plant(W, F, 1), allium2=lambda F: bulb_plant(W, F, 1, tip='coral', seed=3), horn=lambda F: gramophone(W, F, 1, n=3), bulb=lambda F: lightbulb(W, F, 1), leafy=lambda F: leafy(W, F, 1), leafy2=lambda F: leafy(W, F, 1, 'leafblue', seed=4), mush=lambda F: mushroom(W, F, 1), tree=lambda F: tree(W, F, 1), pom=lambda F: pom_tree(W, F, 1), sput=lambda F: sputnik_tree(W, F, 1), tuft=lambda F: tuft(W, F, 1), daisy=lambda F: daisy(W, F, 1), pot=lambda F: pot(W, F, 'coral', leafy, .8))
    for n, f in sheet.items(): W.static = Model(); f(I); W.static.build(1.4); g.add(n, W.static); print(n, len(W.static.P), len(W.static.L))
    g.save(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'public', 'assets', '_flora.glb'))
