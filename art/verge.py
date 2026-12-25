"""The verge: everything that grows between a path and somebody's front window.

Beds are dense, low and dark so that the lit things can be bright: strap leaves in clumps, striped croziers, rosettes, and over them
parasol trees that carry their own lamps, and tulips that were lamps first.
"""
from flora import *
from shapely.geometry import Point, Polygon, LineString
from shapely.ops import unary_union

CAPS = {'cap': ('cap', 'caplt', 'capdk'), 'cap2': ('cap2', 'cap2lt', 'cap2dk')}
def cap_(R, c, rise=.36, n=20):
    """a parasol: a plump cushion with a flat underneath, one clean highlight, gills where nobody looks but children"""
    a, b, d = CAPS[c]; q = lathe([(R*.10, -.10*R), (R*.50, -.075*R), (R*.90, -.050*R), (R*.985, .015*R), (R, .085*R), (R*.93, .185*R), (R*.66, rise*.84*R), (R*.32, rise*.98*R), (0, rise*R)], [d, d, d, a, a, a, a, a], n, caps=(True, False), smooth=52, ink=180).set(line=0)
    split(q, lambda p: np.where(p[:, 2] > .14*R, np.hypot((p[:, 0]-.32*R)/(.50*R), (p[:, 1]+.28*R)/(.27*R))-1, 1.), b); return soft(q)
def gills(R, n=12): return [np.array([(R*.24*math.cos(a), R*.24*math.sin(a), -.092*R), (R*.86*math.cos(a), R*.86*math.sin(a), -.030*R)]) for a in np.arange(n)*TAU/n]
def parasol(W, F, s=1., c='cap', seed=0, n=3, lamp=True, low=0., h=3.35, col=True):
    """a pale trunk that forks, a cap at the end of every bough, and seeds that glow because somebody has to"""
    r = random.Random(seed*7+3); z0 = F.pt(0, 0, 0)[2]; a0 = r.random()*TAU; f = lambda q: np.clip((q[:, 2]-z0-.9*s)/(3*s), 0, 1)**1.6*.18; lean = V(math.cos(a0), math.sin(a0), 0); fork = lean*.12+V(0, 0, 1.18+low*.3); o = []; mk = []
    o.append(tube(crom([(0, 0, -.12), lean*-.05+V(0, 0, .45), lean*.03+V(0, 0, .85), fork], 5), .15, 'pale', 9, rs=np.interp(np.linspace(0, 1, 16), [0, .08, .3, 1], [.30, .21, .165, .15]), smooth=60, ink=180).set(line=0))
    for i in range(n):
        a = a0+i*TAU/n*(1 if n > 2 else .9)+r.uniform(-.25, .25); d = (.52, 1.0, 1.12, .9)[i]*r.uniform(.92, 1.08); z = h-(0, .62, 1.12, 1.5)[i]+r.uniform(-.06, .06)+low; R = (1.86, 1.36, 1.05, .8)[i]*r.uniform(.95, 1.06); u = V(math.cos(a), math.sin(a), 0); e = u*d+V(0, 0, z-.10*R)
        o.append(tube(crom([fork-V(0, 0, .06), fork+u*d*.42+V(0, 0, (z-fork[2])*.34), e-u*d*.12-V(0, 0, (z-fork[2])*.22), e], 4), .1, 'pale', 7, rs=np.linspace(.125 if i == 0 else .095, .055, 13), smooth=60, ink=180).set(line=0))
        tx, ty = r.uniform(-7, 7), r.uniform(-7, 7); q = cap_(R, c).rot('x', tx).rot('y', ty).move(*e); o.append(q); M = rotm('y', ty)@rotm('x', tx); mk += [g@M.T+e-V(0, 0, .008) for g in gills(R, 9 if i else 12)]
        if lamp:
            for j in range((4, 3, 2, 2)[i]): t = j*TAU/(4, 3, 2, 2)[i]+i+a0; k = R*r.uniform(.45, .74); p = e+V(k*math.cos(t), k*math.sin(t), -.05*R); dr = r.uniform(.16, .44); o += [tube([p, p-V(0, 0, dr)], .007, 'capdk', 3, caps=(False, False), hull=.3).set(line=0), gball(1, 'lampglow', 6, 5, sq=(.055, .055, .075), glow=1, hull=.6).move(*(p-V(0, 0, dr+.05))).set(line=0)]
    for q in o: q = q.scale(s); q.sway = f; W.add(F, q)
    for m in mk: W.line(F, m*s, .9, sway=f)
    if lamp: W.lamp(F, (0, 0, (h+low-.75)*s), 4.4*s, .62); W.glowat(F, (0, 0, (h+low-.62)*s), 1.25*s)
    if col: W.ccyl(F, 0, 0, .20*s, 0, 1.6, 'low')

def tulip(W, F, s=1., seed=0, n=2, lamp=True):
    """tulip lamps. Nobody plants them; you leave a light on in the garden and they come"""
    def make():
        r = random.Random(seed*13+1); o = []; a0 = r.random()*TAU; m = 12; A = np.arange(m)/m*TAU; at_ = []
        for i in range(n):
            a = a0+i*(TAU/n if n > 2 else 2.3)+r.uniform(-.2, .2); u = V(math.cos(a), math.sin(a), 0); h = (1.62, 1.30, 1.05)[i]*r.uniform(.95, 1.05); e = u*(.60-.10*i)+V(0, 0, h*.80); o.append(tube(crom([(0, 0, 0), u*.04+V(0, 0, h*.55), u*.24+V(0, 0, h*.98), u*.52+V(0, 0, h*.96), e+V(0, 0, .02)], 3), .04, 'blade2', 5, rs=np.linspace(.048, .024, 13), smooth=70, ink=180).set(line=0))
            prof = [(.035, .02), (.105, -.045), (.158, -.15), (.150, -.26), (.172, -.36)]; tip = [0, 0, 0, .012, .055]; R = [np.column_stack([k*np.cos(A), k*np.sin(A), z-t*np.cos(A*3)]) for (k, z), t in zip(prof, tip)]; b = loft(R[::-1], ['tuliplt', 'tulipmd', 'tulip', 'tulip'], (False, True), smooth=62, ink=180, glow=.55).set(line=0); inn = loft([q*V(.93, .93, 1)+V(0, 0, .006) for q in (R[4], R[2], R[0])], 'tuliplt', (False, True), smooth=62, ink=180, glow=1).set(line=0, hull=0); inn.P = inn.P[:, ::-1]; tl = r.uniform(4, 16)
            o += [q.rot('y', tl).rot('z', math.degrees(a)).move(*e) for q in (b, inn)]; at_.append(e)
        for i in range(4): a = a0+.6+i*TAU/4+r.random()*.4; o += blade_(arc(.46, .50, a, 5, .62), [.03, .08, .095, .07, .004], 'blade', 'blade2')
        _bells[(seed, n)] = at_; return o, []
    put(W, F, proto(('tulip', seed, n), make), s, .26, 1.4)
    for i, e in enumerate(_bells[(seed, n)]):
        W.glowat(F, (e+V(0, 0, -.24))*s, .62*s, 'halo', '#ffb27a')
        if lamp and i == 0: W.lamp(F, (e+V(0, 0, -.45))*s, 3.4, .62)
_bells = {}
def blade_(p, w, c, c2):
    """one strap leaf: a folded ribbon, seen from both sides"""
    p = np.asarray(p, float); w = np.asarray(w, float); t = np.gradient(p, axis=0); t /= np.linalg.norm(t, axis=1, keepdims=True); s = np.cross(t, V(0, 0, 1)); s /= np.maximum(np.linalg.norm(s, axis=1, keepdims=True), 1e-6); n = np.cross(s, t); L, R, M = p-s*w[:, None]+n*w[:, None]*.34, p+s*w[:, None]+n*w[:, None]*.34, p; f = lambda a, b: np.concatenate([np.stack([a[:-1], b[:-1], b[1:]], 1), np.stack([a[:-1], b[1:], a[1:]], 1)])
    return [Soup(f(L, M), c, smooth=60, ink=70), Soup(f(M, R), c2, smooth=60, ink=70), Soup(np.concatenate([f(L, M), f(M, R)])[:, ::-1], c2, smooth=60, ink=180, line=0, hull=0)]

def strap(W, F, s=1., seed=0, c=0):
    """a clump of broad strap leaves: the inside ones stand up, the outside ones have given up"""
    def make():
        r = random.Random(seed); o = []; n = 6; pal = (('blade', 'blade2'), ('blade2', 'blade2dk'), ('fernlt', 'fern'))[c]
        for i in range(n): a = i*2.39996+r.uniform(-.2, .2); k = i/n; o += [q.set(line=.55) for q in blade_(arc(.80-.32*k+r.uniform(-.05, .05), .26+.42*k, a, 5, .92-.40*k), np.array([.045, .115, .135, .098, .004])*(1.1-.1*k), *(pal if i % 3 else pal[::-1]))]
        return o, []
    put(W, F, proto(('strap', seed, c), make), s, .34, .9)
def cushion_(W, F, s=1., seed=0, kind='moss'):
    """ground cover: a puff no taller than a slipper"""
    def make():
        c, clt, cdk = KINDS[kind]; o = []; r = random.Random(seed)
        for x, y, R in ((0, 0, .25), (.27*math.cos(seed*1.7), .27*math.sin(seed*1.7), .17)): q = gball(R, c, 9, 5, sq=(1, 1, .72)).move(x, y, R*.40); split(q, lambda p, R=R, x=x, y=y: .62*R-(p-V(x, y, R*.4))@V(.39, -.17, .82), clt); o.append(soft(q))
        return o, []
    put(W, F, proto(('cush', seed % 4, kind), make), s, .05, .4)
def evenly(P, step):
    """walk along a line in the air, putting a foot down every so often"""
    P = np.asarray(P, float); L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; n = max(2, int(round(L[-1]/step))); return np.column_stack([np.interp(np.linspace(0, L[-1], n+1), L, P[:, j]) for j in range(3)])
def crozier(W, F, s=1., seed=0, c='fern', c2='fernlt', tip='coral'):
    """a striped fern that hasn't made up its mind to open"""
    def make():
        r = random.Random(seed); a = r.random()*TAU; u = V(math.cos(a), math.sin(a), 0); R = .28; P = [V(0, 0, -.05), V(0, 0, .35)-u*.05, V(0, 0, .70)-u*.08]; cen = u*.20+V(0, 0, .98)
        for i in range(24): t = math.pi-i*.40; k = R*(1-i/27); P.append(cen+u*k*math.cos(t)*1.02+V(0, 0, k*math.sin(t)))
        Q = evenly(crom(P, 4), .092); n = len(Q)-1; q = tube(Q, .06, [(c, c2)[(i//2) % 2] for i in range(n)], 7, rs=np.interp(np.linspace(0, 1, n+1), [0, .30, .55, 1], [.105, .088, .070, .034]), smooth=70, ink=180).set(line=0)
        return [q, gball(.080, tip, 8, 6, hull=.6).move(*Q[-1]).set(line=0), *[x.set(line=.55) for i in range(3) for x in blade_(arc(.36, .36, a+1.2+i*2.1, 5, .5), [.04, .085, .095, .065, .004], 'blade2', 'blade2dk')]], []
    put(W, F, proto(('croz', seed % 8, c, tip), make), s, .22, 1.2)
def bells(W, F, s=1., seed=0, tip='petal'):
    """three bulbs on wires, for the front of a bed"""
    def make():
        r = random.Random(seed); o = []
        for i in range(3): a = i*2.1+r.uniform(-.3, .3); h = r.uniform(.42, .72); e = V(.20*math.cos(a), .20*math.sin(a), h); o += [tube(crom([(0, 0, 0), e*V(.5, .5, .7), e], 3), .016, 'blade2', 4, smooth=70, ink=180).set(line=0), gball(1, tip, 8, 6, sq=(.10, .10, .125)).move(*(e+V(0, 0, .08))).set(line=0), gball(1, 'bone', 6, 4, sq=(.045, .045, .03), hull=.4).move(*(e+V(0, 0, .20))).set(line=0)]
        for i in range(5): o += blade_(arc(.30, .30, i*1.257+r.random(), 5, .6), [.02, .045, .05, .035, .003], 'blade', 'blade2')
        return o, []
    put(W, F, proto(('bells', seed % 6, tip), make), s, .30, .7)

def sow(W, g, seed, at, dens=1., tall=True, skip=None, lamps=8.0):
    """fill a bed. at(x, y, a) gives a frame on the soil. Big things keep apart, small ones fill in, and nothing leans over the kerb"""
    r = random.Random(seed); put_ = []; x0, y0, x1, y1 = g.bounds; far = lambda x, y, d: all(math.hypot(x-a, y-b) > d+e for a, b, e in put_); inner = g.buffer(-.30)
    def scatter(n, R, f, edge=.0):
        k = tries = 0; ok = inner.buffer(-edge) if edge else inner; ok = inner if ok.is_empty else ok
        while k < n and tries < n*40+40:
            tries += 1; x, y = r.uniform(x0, x1), r.uniform(y0, y1)
            if not ok.contains(Point(x, y)) or not far(x, y, R) or (skip and skip(x, y)): continue
            f(x, y); put_.append((x, y, R*.72)); k += 1
    A = g.area; R_ = lambda: r.uniform(0, 360)
    if tall: scatter(max(1, round(A/lamps)), .55, lambda x, y: tulip(W, at(x, y, R_()), r.uniform(.80, 1.0), r.randint(0, 2), 2 if r.random() < .7 else 3, lamp=r.random() < .6))
    scatter(round(A/6.*dens), .42, lambda x, y: crozier(W, at(x, y, R_()), r.uniform(.72, 1.30), r.randint(0, 3)), .1)
    scatter(round(A/6.*dens), .32, lambda x, y: r.choice((lambda: bells(W, at(x, y, R_()), r.uniform(.8, 1.1), r.randint(0, 1), r.choice(('petal', 'mustard', 'coral'))), lambda: leafy(W, at(x, y, R_()), r.uniform(.6, .85), 'leafblue', 7, r.randint(0, 9))))())
    scatter(round(A*.95*dens), .30, lambda x, y: strap(W, at(x, y, R_()), r.uniform(.80, 1.15), r.randint(0, 2), r.choice((0, 0, 1, 1, 2))))
    scatter(round(A*.85*dens), .17, lambda x, y: cushion_(W, at(x, y, R_()), r.uniform(.8, 1.15), r.randint(0, 1), r.choice(('moss', 'bush', 'fern'))))
