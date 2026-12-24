"""The neighbours. Every one gets its own silhouette, proportions and way of sitting in the world."""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from char import *
import kit
gb = kit.ball        # mesh sphere (sdf.ball is the sculpting one)
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'public', 'assets', '')

def human(c, hip, knee, ank, sh, el, wr, spine, chest, neck, head, lx=.07, ly=0., toe=True, legs_=True, y0=.0):
    for n, p, q in [('hips', None, (0, y0, hip)), ('spine', 'hips', (0, y0, spine)), ('chest', 'spine', (0, y0, chest)), ('neck', 'chest', (0, y0, neck)), ('head', 'neck', (0, y0, head))]: c.bone(n, p, q)
    for s, g in (('L', 1), ('R', -1)):
        for n, p, q in [('arm', 'chest', sh), ('fore', 'arm', el), ('hand', 'fore', wr)]: c.bone(n+s, p if p == 'chest' else p+s, (q[0]*g, q[1], q[2]))
        if legs_:
            for n, p, q in [('leg', 'hips', (lx, ly, hip-.015)), ('shin', 'leg', (lx*1.12, ly-.006, knee)), ('foot', 'shin', (lx*1.2, ly+.015, ank))]+([('toe', 'foot', (lx*1.25, ly-.085, .03))] if toe else []): c.bone(n+s, p if p == 'hips' else p+s, (q[0]*g, q[1], q[2]))
def nw(c, z0, z1, a='neck', b='head'): return lambda P: {a: 1-sm(z0, z1, P[:, 2]), b: sm(z0, z1, P[:, 2])}
def arms(c, r, col, cut_at=None, tris=300):
    """bare arms from shoulder to wrist"""
    for s in 'LR':
        A, E, H = (c.pos(n+s) for n in ('arm', 'fore', 'hand')); f = chain([A, E, H], [r*1.05, r, r*.95], .015); w = armw(c, s, .035); c.add(tube(crom([A+(E-A)*(cut_at or 0), A+(E-A)*.6, E, (E+H)/2, H], 3), r, col, 9, smooth=80, ink=180), w)
def tee(c, col, trim, z0, z1, w0, w1, slen=.75, r=.055, hem=None, tris=1500, belly=0.):
    """short-sleeved top"""
    t = U(.04, cone((0, 0, z0-.05), w0, w1, z1-z0+.02, .015), ell((0, 0, z1-.03), (abs(c.pos('armL')[0])+.012, w1[1]*1.02, .055)), *([ell((0, -.03, z0+.10), (w0[0]*1.05, w0[1]*1.2+belly, .13))] if belly else []))
    sl = lambda g: (lambda A, E: cap(A*V(.8, 1, 1), A+(E-A)*(slen+.25), r, r*1.18))(c.pos('armL')*V(g, 1, 1), c.pos('foreL')*V(g, 1, 1)); sv = U(0, sl(1), sl(-1)); f = U(.03, t, sv); w = bodyw(c, z0-.02, z0+.08, z1-.12, fields=(t, sv)); x = abs(c.pos('foreL')[0])+.2
    q = skin(f, (-x, -.4, z0-.12), (x, .4, z1+.12), .012, tris, col)
    for g in (1, -1):
        A, E = c.pos('armL')*V(g, 1, 1), c.pos('foreL')*V(g, 1, 1); d = (E-A)/np.linalg.norm(E-A); L = np.linalg.norm(E-A)*slen
        own = lambda p, g=g: (t(p) > sv(p)+.004) & (p[:, 0]*g > 0)
        if trim: split(q, lambda p: np.where(own(p), L-.026-(p-A)@d, 1.), trim)
        clip(q, lambda p: np.where(own(p), L-(p-A)@d, 1.), 'ink', tuple(-d*.015))
    clip(q, lambda p: np.where(t(p) > sv(p)+.004, 1., p[:, 2]-z0), 'ink'); c.add(q, w); return f, w
def shorts(c, col, top, hem, waist, r0, r1, lx, tris=1300):
    lg = lambda g: chain([(lx*.8*g, 0, top-.06), (lx*1.1*g, 0, (top+hem)/2), (lx*1.35*g, 0, hem-.06)], [r0, (r0+r1)/2, r1], .02); sf = U(.014, cone((0, 0, top-.12), waist, (waist[0]*.95, waist[1]*.95), .10, .018), lg(1), lg(-1)); q = skin(sf, (-.35, -.25, hem-.2), (.35, .25, top+.06), .0115, tris, col); clip(q, lambda p: p[:, 2]-hem, 'ink', (0, 0, .025))
    L, R = legw(c, 'L', .05), legw(c, 'R', .05)
    def sw(P): a = sm(-.02, .02, P[:, 0]); l, r = L(P), R(P); o = {k: v*a for k, v in l.items()}; [o.__setitem__(k, o.get(k, 0)+v*(1-a)) for k, v in r.items()]; return o
    c.add(q, sw); return sf, sw

# ------------------------------------------------------------------ on the bench
def plunk():
    c = Char('plunk'); human(c, .40, .25, .11, (.27, -.07, .84), (.452, -.107, .757), (.602, -.158, .688), .52, .72, .95, 1.04, lx=.19, ly=-.02); c.bone('belly', 'spine', (0, -.12, .58)); c.bone('cap', 'head', (0, .03, 1.24))
    f = U(.22, ell((0, .02, .56), (.43, .37, .33)), ell((0, .0, 1.0), (.255, .25, .385))); arm = lambda g: chain([c.pos('armL')*V(g*.9, 1, 1), c.pos('foreL')*V(g, 1, 1), c.pos('handL')*V(g, 1, 1)], [.092, .080, .066], .04); av = U(0, arm(1), arm(-1)); g_ = U(.05, f, av)
    s = skin(g_, (-.78, -.5, .15), (.78, .5, 1.46), .015, 4300, 'blob'); s.ink = 180; w = bodyw(c, .45, .62, .85, fields=(f, av), inner=(-.07, .11)); wn = lambda P: (lambda o, a: {**{k: v*(1-a) for k, v in o.items()}, 'neck': a*(1-sm(1.0, 1.1, P[:, 2]))*1., 'head': a*sm(1.0, 1.1, P[:, 2])})(w(P), sm(.88, 1.02, P[:, 2])*(np.abs(P[:, 0]) < .3))
    def w2(P): o = wn(P); b = .85*sm(.40, .10, np.linalg.norm((P-V(0, -.30, .57))*V(1, 1, 1.15), axis=1))*(1-o.get('armL', 0)-o.get('armR', 0)); return {**{k: v*(1-b) for k, v in o.items()}, 'belly': b}
    for p, r in (((.30, -.13, 1.03), .062), ((.345, -.14, .90), .048), ((.27, -.20, .905), .036), ((-.30, .20, .80), .07), ((.05, .35, .90), .08), ((-.12, .36, .70), .055)):
        q = V(*p); q = q-grad(f, q[None])[0]*f(q[None])[0]
        for k in chainup(split(s, lambda P, q=q, r=r: np.linalg.norm(P-q, axis=1)-r, 'blobspot')): pass
    c.add(s, w2); c.add(seam(f, [(x, -.6, .70+.10*(x/.2)**2) for x in np.linspace(-.17, .17, 12)], .006, n=np.sin(np.linspace(.2, 2.94, 12))), w2)
    for sd, g in (('L', 1), ('R', -1)):
        hf, P0 = hand(c, sd, .15, 'blob', tris=520); H, K, A = c.pos('leg'+sd), c.pos('shin'+sd), c.pos('foot'+sd); lf = chain([H, K, A+V(0, 0, .02)], [.150, .128, .098], .04); c.add(skin(lf, (min(H[0], A[0])-.2, -.25, .05), (max(H[0], A[0])+.2, .25, .60), .014, 520, 'blob'), legw(c, sd, .05))
        shoe(c, sd, L=.31, W=.098, upper='white', patch='shoenavy', top=.185, tris=560)
    c.eye('head', (.083, -.200, 1.150), (.090, .098, .072), yaw=10, pupil=.36, lid='blob', head=f, brow='blobspot'); c.eye('head', (-.087, -.196, 1.158), (.082, .092, .070), yaw=-10, pupil=.36, lid='blob', head=f, brow='blobspot')
    c.mouth_on(f, 'head', (.0, 0, .985), .25, .19, (0, 1, .12))
    # cap: fits the skull because it is the skull, a finger thicker; pushed back, peak off to one side
    R = rotm('x', -17)@rotm('z', 26); o = V(0, .03, 1.262); L = lambda p: (p-o)@R; skull = lambda p, t: f(p)-t
    crown = lambda p: skull(p, .020+.030*sm(.01, .13, L(p)[:, 2])); N_, M_ = 40, 9; hub = o+R@V(0, 0, .02); rows = []
    for j in range(M_):
        e = math.radians(1+87*(j/(M_-1))**.92); ds = np.array([R@V(math.sin(a)*math.cos(e), -math.cos(a)*math.cos(e), math.sin(e)) for a in np.linspace(0, TAU, N_+1)[:-1]+.5*TAU/N_]); rows.append(np.array([project(crown, (hub+d*.8)[None], -d)[0] for d in ds]))
    under = rows[0]*.93+(hub-R@V(0, 0, .012))*.07; rows = [under, rows[0]-(R@V(0, 0, 1))*.006]+rows; T, K_ = [], []
    for j, (a, b_) in enumerate(zip(rows, rows[1:])):
        a2, b2 = np.roll(a, -1, 0), np.roll(b_, -1, 0); T += [np.stack([a, a2, b2], 1), np.stack([a, b2, b_], 1)]; front = np.arange(N_); wh = ((front < 5) | (front >= N_-5)) & (j >= 2) & (j < 8); K_ += [np.where(wh, IDX['capwhite'], IDX['capred'])]*2
    q = Soup(np.concatenate([*T, np.stack([rows[-1], np.roll(rows[-1], -1, 0), np.broadcast_to(rows[-1].mean(0)+R@V(0, 0, .002), rows[-1].shape)], 1)]), 'capred', smooth=50, ink=180); q.c = np.concatenate([*K_, np.full(N_, IDX['capred'])]); c.add(q, 'cap')
    A_ = np.radians(np.linspace(-86, 86, 27)); K = 6; D_ = [R@V(math.sin(a), -math.cos(a), 0) for a in A_]; e0 = np.array([L(project(lambda p: skull(p, .016), (o+R@V(0, 0, .010)+d*.7)[None], -d)[0][None])[0] for d in D_]); ln = .152*np.maximum(np.cos(A_*1.04), .0)**.72+.001
    def sheet(dz, k): j = k/(K-1); xy = np.stack([e0[:, 0]+np.sin(A_)*ln*j*.80, e0[:, 1]-np.cos(A_)*ln*j], 1); x = xy[:, 0]; z = .012+dz*(1-.45*j)-.95*x*x*j**.7*(ln/.153)-.036*j*np.cos(A_)+.016*j*j*np.cos(A_); return o+np.column_stack([xy, z])@R.T
    top_, bot = [sheet(.009, k) for k in range(K)], [sheet(-.009, k) for k in range(K)]; rim = sheet(0, K-1)+np.array([d*.007 for d in D_]); rows = top_+[rim]+bot[::-1]; T = []
    for a, b in zip(rows, rows[1:]): T += [np.stack([a[:-1], b[1:], b[:-1]], 1), np.stack([a[:-1], a[1:], b[1:]], 1)]
    c.add(fix_out(Soup(np.concatenate(T), 'capred', smooth=50, ink=180)), 'cap')
    top = o+R@V(0, 0, 1)*.0; t = project(crown, (o+R@V(0, 0, .6))[None], -(R@V(0, 0, 1)))[0]; c.add(gb(.026, 'capwhite', 9, 6).move(*t), 'cap')
    for a in (0, 60, 120, 180, 240, 300):
        n = R@V(math.sin(math.radians(a)), math.cos(math.radians(a)), 0); ln = [project(crown, (o+R@V(0, 0, .022+.019*i)+n*.6)[None], -n)[0] for i in range(8)]; ln = [k for k in ln if not np.isnan(k[0])]; len(ln) > 2 and c.add(seam(crown, ln, .0045), 'cap')
    c.meta = dict(height=1.52); c.save(OUT+'plunk.glb')
def iris():
    c = Char('iris'); human(c, .60, .345, .105, (.095, 0, .985), (.260, 0, .878), (.408, -.02, .775), .68, .84, 1.04, 1.12, lx=.052)
    hf = U(.09, ell((0, .01, 1.42), (.185, .165, .185)), cap((0, 0, .97), (0, 0, 1.12), .034, .036), cap((0, 0, 1.12), (0, -.005, 1.22), .036, .078), ell((0, -.02, 1.20), (.092, .085, .07))); c.add(skin(hf, (-.3, -.3, .90), (.3, .3, 1.72), .0115, 1900, 'iris'), nw(c, 1.06, 1.14))
    for i, (x, y, dx, dy, h) in enumerate(((-.07, .02, -.10, .02, .13), (-.02, .0, -.035, -.03, .17), (.035, .01, .05, -.01, .165), (.085, .03, .13, .03, .12))): p = bez([(x, y, 1.570), (x+dx*.2, y+dy, 1.575+h*.75), (x+dx, y+dy, 1.575+h*1.12)], 9); n = 'hair%d' % i; c.bone(n, 'head', p[0]); c.bone(n+'b', n, p[4]); hwt = lambda P, a=p[4][2], n=n: {n: 1-sm(a-.03, a+.03, P[:, 2]), n+'b': sm(a-.03, a+.03, P[:, 2])}; c.add(tube(p, .010, 'black', 6, rs=np.linspace(.014, .007, 9), hull=.3), hwt); c.add(gb(.021, 'black', 9, 6, hull=.3).move(*p[-1]), hwt)
    c.eye('head', (0, -.085, 1.425), (.128, .138, .098), pupil=.34, lid='iris', head=hf); c.mouth_on(hf, 'head', (0, 0, 1.215), .165, .115)
    arms(c, .027, 'iris', .30); [hand(c, s, .098, 'iris', tris=440) for s in 'LR']; tee(c, 'tee', 'teeblue', .640, 1.02, (.128, .104), (.078, .064), .56, .044); c.add(lathe([(.058, 0), (.062, .012), (.052, .018)], 'teeblue', 12, smooth=60, ink=180, caps=(False, False)).move(0, 0, 1.022), 'chest')
    st = star2(.052)+V(0, .87); shorts(c, 'tan', .69, .44, (.098, .078), .066, .072, .060); legs(c, .026, 'iris', .52, sock='white'); [shoe(c, s, L=.235, W=.066, upper='shoeblue', patch=None, top=.13, tris=420) for s in 'LR']
    f2 = cone((0, 0, .590), (.128, .104), (.078, .064), .40, .015); o = circ(.045, 16); c.add(seam(f2, [(x, -.2, .86+z) for x, z in np.vstack([o, o[:1]])], .014, c='doorpurple'), 'chest'); c.add(seam(f2, [(x, -.2, .86+x*.35) for x in np.linspace(-.072, .072, 8)], .010, .005, c='petal2'), 'chest')
    c.meta = dict(height=1.6); c.save(OUT+'iris.glb')
# ------------------------------------------------------------------ out and about
def pip():
    c = Char('pip'); human(c, .27, .165, .07, (.105, 0, .455), (.19, -.03, .36), (.235, -.09, .27), .32, .40, .485, .53, lx=.065)
    hf = U(.05, ell((0, 0, .68), (.195, .175, .165)), cap((0, 0, .50), (0, 0, .6), .06, .09), mir(U(.03, cap((.16, .02, .74), (.29, .04, .80), .05, .022)))); c.add(skin(hf, (-.4, -.25, .42), (.4, .25, .92), .011, 1700, 'pip'), nw(c, .49, .56))
    hel = lathe([(.225, -.02), (.232, .05), (.21, .13), (.13, .20), (.02, .225)], 'helmet', 16, smooth=70, ink=180, caps=(True, True)); split(hel, lambda p: np.abs(p[:, 0])-.052, 'helmetstripe'); c.add(hel.scale(1, .95, 1).rot('x', 12).move(0, .020, .752), 'head'); c.add(sweep(np.column_stack([circ(.232, 24, 0, .22), np.zeros(24)]), circ(.018, 6), 'helmetstripe', closed=True, smooth=80, ink=180).rot('x', 12).move(0, .020, .739), 'head')
    c.add(cyl(.012, .16, 'metal', 5).move(0, .02, .95), 'head'); c.add(front([(0, 0), (.11, .03), (0, .075)], -.004, .004, 'petal2').move(.0, .02, 1.04), 'head')
    for g in (1, -1): c.eye('head', (g*.080, -.138, .665), (.066, .078, .050), yaw=g*16, pupil=.44, lid='pip', head=hf)
    c.mouth_on(hf, 'head', (0, 0, .575), .15, .10); arms(c, .036, 'petal3'); [hand(c, s, .085, 'pip', tris=360, fingers=2) for s in 'LR']
    tee(c, 'petal3', None, .28, .47, (.120, .10), (.085, .07), .7, .048, tris=900); shorts(c, 'overalls', .335, .10, (.125, .105), .078, .070, .062, tris=900)
    bf = cone((0, 0, .24), (.128, .108), (.092, .078), .17, .015); c.add(box(.13, .02, .12, 'overalls').move(0, -.108, .315), 'spine'); [c.add(tube([(g*.055, -.112, .43), (g*.07, -.05, .49), (g*.06, .07, .46), (g*.04, .10, .33)], .013, 'overalls', 5, ink=180), 'chest') for g in (1, -1)]
    [shoe(c, s, L=.17, W=.056, h=.035, upper='doorred', patch=None, top=.10, tris=300, laces=None) for s in 'LR']; c.meta = dict(height=.98); c.save(OUT+'pip.glb')
def dreel():
    c = Char('dreel'); human(c, .92, .50, .10, (.165, .03, 1.44), (.23, .04, 1.17), (.22, -.10, .94), 1.04, 1.24, 1.50, 1.60, lx=.085)
    hf = U(.07, ell((0, -.02, 1.88), (.125, .13, .17)), ell((0, -.06, 1.72), (.115, .11, .12)), cap((0, .02, 1.48), (0, -.01, 1.66), .058, .07), chain([(0, -.15, 1.84), (0, -.235, 1.76), (0, -.255, 1.665)], [.045, .048, .052], .02), mir(cap((.10, .0, 1.80), (.20, .03, 1.70), .040, .030)), mir(ell((.075, -.10, 1.66), (.05, .05, .07)))); c.add(skin(hf, (-.3, -.4, 1.42), (.3, .25, 2.1), .012, 2300, 'dreel'), nw(c, 1.52, 1.64))
    for x, z, r in ((-.082, 1.885, .050), (.082, 1.885, .050), (0, 1.965, .043)): c.eye('head', (x, -.112 if x else -.104, z), (r, r*1.05, r*.8), yaw=np.sign(x)*14, pitch=0 if x else 10, pupil=.42, lid='dreeldk', rest=.36, head=hf)
    for g in (1, -1): c.add(seam(hf, [(g*(.082+t*.05), -.3, 1.818-.012*(1-t*t)) for t in np.linspace(-1, 1, 8)], .007, c='dreeldk'), 'head')
    for x, h in ((-.05, .10), (0, .15), (.05, .09)): c.add(tube(bez([(x, .02, 2.03), (x*1.3, .05, 2.03+h*.8), (x*2.2, .12, 2.03+h)], 6), .010, 'black', 5, hull=.4), 'head')
    c.mouth_on(hf, 'head', (0, 0, 1.612), .13, .085, (0, 1, .25))
    tor_ = U(.05, cone((0, .01, .90), (.150, .118), (.118, .088), .52, .02), ell((0, .02, 1.42), (.165, .095, .07)), ell((0, -.045, 1.05), (.128, .11, .12))); sl = lambda g: chain([c.pos(n+'L')*V(g, 1, 1) for n in ('arm', 'fore', 'hand')], [.060, .056, .050], .03); sv = U(0, sl(1), sl(-1)); f = U(.035, tor_, sv); w = bodyw(c, .94, 1.08, 1.28, fields=(tor_, sv)); q = skin(f, (-.4, -.3, .8), (.4, .3, 1.56), .0135, 1900, 'shirt'); clip(q, lambda p: np.where(tor_(p) > sv(p)+.004, 1., p[:, 2]-.925), 'slacks'); c.add(q, w)
    tp = np.array([(-.018, 1.455), (.018, 1.455), (.026, 1.42), (.046, 1.10), (0, 1.045), (-.046, 1.10), (-.026, 1.42)]); P = np.array([(x, -.4, z) for x, z in tp]); P = project(tor_, P, (0, 1, 0)); N = grad(tor_, P); P = P+N*.008; m = P.mean(0)+V(0, -.012, 0); T = np.stack([np.broadcast_to(m, P.shape), P, np.roll(P, -1, 0)], 1); c.add(Soup(T, 'tie', smooth=80, ink=180), w)
    lg = lambda g: chain([(.070*g, .0, .93), (.092*g, 0, .52), (.100*g, .01, .13)], [.092, .072, .066], .03); sf = U(.015, cone((0, 0, .86), (.140, .108), (.128, .098), .08, .015), lg(1), lg(-1)); q = skin(sf, (-.25, -.2, .02), (.25, .2, 1.02), .0135, 1100, 'slacks'); clip(q, lambda p: p[:, 2]-.115, 'ink'); L, R = legw(c, 'L', .06), legw(c, 'R', .06)
    def sw(P): a = sm(-.02, .02, P[:, 0]); l, r = L(P), R(P); o = {k: v*a for k, v in l.items()}; [o.__setitem__(k, o.get(k, 0)+v*(1-a)) for k, v in r.items()]; return o
    c.add(q, sw); [shoe(c, s, L=.30, W=.070, h=.035, upper='wooddk', patch=None, sole='black', top=.13, tris=360, laces=None, tread=False) for s in 'LR']; [hand(c, s, .125, 'dreel', d=(0, -.75, -.4), tris=440) for s in 'LR']
    # one overfull paper bag, hugged
    b = V(0, -.29, 1.02); bg = loft([ring(rrect(.30, .20, .02, 1), 0), ring(rrect(.32, .22, .02, 1), .18), ring(rrect(.33, .23, .03, 1), .36)], 'bag', caps=(True, False), smooth=20, ink=180).move(*b); c.add(bg, 'chest'); c.add(loft([ring(rrect(.31, .21, .02, 1), .30), ring(rrect(.31, .21, .02, 1), .31)], 'ink', hull=0).move(*b), 'chest')
    for x, y, h, k in ((-.09, .02, .30, 'leek'), (-.05, -.03, .24, 'leek'), (-.12, -.04, .22, 'leek')): c.add(tube([b+V(x, y, .25), b+V(x*1.25, y, .25+h*.6), b+V(x*1.8, y+.03, .25+h)], .020, k, 6, ink=180), 'chest')
    c.add(cyl(.045, .18, 'tan', 8, bev=.012).rot('y', 14).move(*(b+V(.03, .02, .28))), 'chest'); c.add(gb(.062, 'petal2', 9, 7).move(*(b+V(.10, -.02, .37))), 'chest'); c.add(gb(.05, 'doorred', 8, 6).move(*(b+V(.03, -.06, .37))), 'chest'); c.meta = dict(height=2.1); c.save(OUT+'dreel.glb')
def vander():
    """a slug of standing: she glides"""
    c = Char('vander'); human(c, .30, 0, 0, (.150, 0, .985), (.27, .02, .82), (.31, -.10, .68), .55, .80, 1.07, 1.16, legs_=False)
    for n, p, q in (('tail1', 'hips', (0, .30, .16)), ('tail2', 'tail1', (0, .62, .10)), ('stalkL', 'head', (.065, -.02, 1.38)), ('stalkR', 'head', (-.065, -.02, 1.38)), ('skirt', 'hips', (0, -.05, .25))): c.bone(n, p, q)
    foot = U(.10, chain([(0, -.22, .10), (0, .10, .13), (0, .45, .11), (0, .82, .06), (0, 1.0, .05)], [.17, .23, .18, .09, .03], .08), cone((0, 0, .10), (.22, .24), (.12, .11), .55, .02)); fl = S(.01, foot, lambda p: p[:, 2]-.012); s = skin(fl, (-.4, -.5, -.05), (.4, 1.2, .8), .018, 1700, 'vander')
    for p, r in (((.10, .40, .24), .07), ((-.09, .52, .20), .055), ((.03, .66, .17), .045), ((-.12, .28, .27), .05)): split(s, lambda P, p=V(*p), r=r: np.linalg.norm(P-p, axis=1)-r, 'vanderspot')
    c.add(s, lambda P: (lambda a, b: {'hips': 1-a, 'tail1': a*(1-b), 'tail2': a*b})(sm(.22, .42, P[:, 1]), sm(.52, .74, P[:, 1])))
    dr = U(.05, cone((0, 0, .30), (.275, .285), (.130, .105), .52, .02), ell((0, -.01, .90), (.158, .135, .16)), ell((0, 0, 1.0), (.150, .092, .06))); sl = lambda g: cap(c.pos('armL')*V(.85*g, 1, 1), c.pos('armL')*V(g, 1, 1)+(c.pos('foreL')-c.pos('armL'))*V(g, 1, 1)*.7, .066, .075); sv = U(0, sl(1), sl(-1)); f = U(.03, dr, sv); q = skin(f, (-.45, -.42, .15), (.45, .42, 1.12), .0145, 2000, 'dress')
    clip(q, lambda p: np.where(np.abs(p[:, 0]) > .30, 1., p[:, 2]-.30-.018*np.sin(np.arctan2(p[:, 1], p[:, 0])*9)), None); split(q, lambda p: p[:, 2]-.355, 'pearl'); w = bodyw(c, .40, .62, .86, fields=(dr, sv)); c.add(q, w)
    hf = U(.06, ell((0, 0, 1.30), (.150, .145, .135)), cap((0, .0, 1.02), (0, 0, 1.2), .055, .07), ell((0, -.09, 1.245), (.10, .075, .062))); c.add(skin(hf, (-.3, -.3, .95), (.3, .3, 1.5), .0115, 1500, 'vander'), nw(c, 1.08, 1.18))
    for s, g in (('L', 1), ('R', -1)):
        A = V(.065*g, -.02, 1.38); B = V(.115*g, -.045, 1.62); c.add(tube(bez([A-V(0, 0, .04), V(.055*g, -.03, 1.5), B], 7), .028, 'vander', 8, rs=np.linspace(.040, .026, 7), smooth=80, ink=180), 'stalk'+s); eb = lambda p, B=B: np.linalg.norm(p-B, axis=1)-.072; c.add(skin(eb, B-.1, B+.1, .012, 260, 'vander'), 'stalk'+s); c.eye('stalk'+s, tuple(B+V(.01*g, -.030, .005)), (.060, .064, .052), yaw=g*8, pupil=.42, lid='dress', rest=.20, head=eb)
        o = np.array([(math.cos(a)*(.082+.030*max(0, math.cos(a-.6))**6), math.sin(a)*.074) for a in np.arange(18)/18*TAU])*V(g, 1); o = o if g > 0 else o[::-1]; i = o*.80; import scene; c.add(scene.frame2(o, i, -.012, .012, 'glasses', back=True, smooth=60, ink=180).move(*(B+V(0, -.082, .003))), 'stalk'+s); 
    c.mouth_on(hf, 'head', (0, 0, 1.232), .15, .10)
    nk = U(.03, dr, cap((0, .0, 1.02), (0, 0, 1.2), .055, .07))
    for i in range(17):
        a = TAU*i/17; p = V(math.cos(a)*.10, math.sin(a)*.09-.01, 1.075+.050*math.sin(a))
        for _ in range(4): p = p-grad(nk, p[None])[0]*(nk(p[None])[0]-.012)
        c.add(gb(.021, 'pearl', 7, 5, hull=.6).move(*p), 'chest')
    arms(c, .040, 'vander'); [hand(c, s, .110, 'vander', tris=420) for s in 'LR']
    hat = lathe([(.155, 0), (.16, .02), (.105, .035), (.095, .12), (.02, .135)], 'dress', 12, smooth=40, ink=180).rot('y', 0).move(0, .035, 1.415); c.add(hat, 'head'); c.add(tube(bez([(.02, .10, 1.46), (.06, .20, 1.62), (.0, .30, 1.60)], 7), .02, 'petal', 6, rs=[.02, .028, .03, .03, .026, .02, .008], ink=180), 'head'); c.meta = dict(height=1.72); c.save(OUT+'vander.glb')
def gerald():
    """somebody's idea of a dog"""
    c = Char('gerald'); n = 5; ys = [-.36+.19*i for i in range(n)]; c.bone('body', None, (0, 0, .22))
    for i, y in enumerate(ys): c.bone('seg%d' % i, 'body', (0, y, .22))
    c.bone('neck', 'seg0', (0, -.42, .28)); c.bone('head', 'neck', (0, -.50, .42)); c.bone('tail', 'seg4', (0, .50, .28))
    for i, y in enumerate(ys):
        for s, g in (('L', 1), ('R', -1)): c.bone('foot%d%s' % (i, s), 'seg%d' % i, (.075*g, y, .05))
    f = U(.035, *[ell((0, y, .225), (.115 if i % 2 == 0 else .105, .108, .112)) for i, y in enumerate(ys)], chain([(0, -.38, .25), (0, -.46, .34), (0, -.50, .42)], [.075, .06, .06], .03), ell((0, -.535, .47), (.105, .125, .098)), ell((0, -.62, .435), (.075, .07, .055)), mir(chain([(.075, -.50, .52), (.13, -.47, .50), (.155, -.46, .40)], [.032, .036, .026], .02))); s = skin(f, (-.3, -.8, .05), (.3, .65, .68), .0135, 2300, 'gerald'); split(s, lambda p: p[:, 2]-.165+np.where(p[:, 1] < -.44, 1, 0), 'geraldbelly')
    def w(P):
        h = sm(-.40, -.47, P[:, 1])*sm(.26, .34, P[:, 2]); hd = h*sm(.34, .42, P[:, 2]); o = {'neck': h-hd, 'head': hd}; d = np.stack([np.exp(-((P[:, 1]-y)/.085)**2) for y in ys], 1); d /= d.sum(1, keepdims=True); return {**o, **{'seg%d' % i: d[:, i]*(1-h) for i in range(n)}}
    c.add(s, w); c.eye('head', (0, -.600, .525), (.066, .072, .052), pitch=10, pupil=.46, lid='gerald', head=f); c.mouth_on(f, 'head', (0, -.45, .425), .12, .08)
    c.add(tube(bez([(0, .47, .27), (0, .58, .30), (0, .60, .46)], 6), .022, 'gerald', 6, rs=[.04, .034, .028, .022, .018, .014], ink=180), 'tail'); c.add(gb(.04, 'petal2', 8, 6).move(0, .60, .48), 'tail'); c.add(sweep(np.column_stack([circ(.068, 14), np.zeros(14)]), circ(.014, 5), 'collar', closed=True, smooth=80, ink=180).rot('x', 40).move(0, -.45, .345), 'neck')
    for i, y in enumerate(ys):
        for sd, g in (('L', 1), ('R', -1)): c.add(tube([(.07*g, y, .16), (.078*g, y, .06)], .022, 'gerald', 6, ink=180), 'foot%d%s' % (i, sd)); c.add(lathe([(.040, 0), (.046, .02), (.036, .05), (.028, .062)], 'geraldfoot', 9, smooth=60, ink=180).scale(1, 1.35, 1).move(.078*g, y-.012, 0), 'foot%d%s' % (i, sd))
    c.meta = dict(height=.6); c.save(OUT+'gerald.glb')
def fenn():
    c = Char('fenn'); human(c, .48, .285, .10, (.105, 0, .80), (.175, 0, .65), (.215, -.02, .51), .56, .68, .86, .92, lx=.062)
    hf = U(.05, ell((0, 0, 1.06), (.135, .125, .16)), cap((0, 0, .84), (0, 0, .95), .052, .08)); c.add(skin(hf, (-.25, -.25, .8), (.25, .25, 1.25), .011, 1100, 'fenn'), nw(c, .87, .94))
    ZC = 1.170; capf = I(.03, ell((0, .02, ZC), (.35, .34, .27)), lambda p: ZC-.005+.03*np.cos(np.hypot(p[:, 0], p[:, 1])*9)-p[:, 2]); cp = skin(capf, (-.45, -.45, 1.0), (.45, .45, 1.55), .016, 1700, 'fenncap'); split(cp, lambda p: p[:, 2]-ZC-.026, 'fenndot')
    for a, z, r in ((250, 1.31, .062), (318, 1.29, .05), (30, 1.31, .06), (100, 1.30, .07), (172, 1.29, .05), (285, 1.40, .042), (140, 1.40, .05)): ph = math.asin(np.clip((z-ZC)/.27, -1, 1)); q = V(math.cos(math.radians(a))*.35*math.cos(ph), .02+math.sin(math.radians(a))*.34*math.cos(ph), z); split(cp, lambda P, q=q, r=r: np.linalg.norm(P-q, axis=1)-r, 'fenndot')
    c.add(cp, 'head')
    for g in (1, -1): c.eye('head', (g*.060, -.092, 1.060), (.044, .050, .036), yaw=g*10, pupil=.46, lid='fenn', head=hf); import scene; o = circ(.068, 16); c.add(scene.frame2(o, o*.80, -.010, .010, 'black', back=True, smooth=60, ink=180, hull=.4).rot('z', g*8).move(g*.069, -.142, 1.060), 'head')
    c.add(box(.03, .014, .014, 'black', hull=.4).move(0, -.148, 1.062), 'head'); c.mouth_on(hf, 'head', (0, 0, .958), .12, .075)
    tor_ = U(.04, cone((0, 0, .47), (.135, .108), (.090, .072), .32, .018), ell((0, 0, .80), (.108, .075, .05))); sl = lambda g: chain([c.pos(n+'L')*V(g, 1, 1) for n in ('arm', 'fore', 'hand')], [.050, .050, .046], .025); sv = U(0, sl(1), sl(-1)); f = U(.03, tor_, sv); w = bodyw(c, .52, .60, .72, fields=(tor_, sv)); q = skin(f, (-.35, -.25, .4), (.35, .25, .92), .012, 1600, 'blazer'); clip(q, lambda p: np.where(np.abs(p[:, 0]) > .17, 1., p[:, 2]-.475), 'ink'); split(q, lambda p: np.where((p[:, 1] < 0) & (p[:, 2] > .60), np.abs(p[:, 0])-(p[:, 2]-.60)*.26, 1.), 'white'); c.add(q, w)
    c.add(gb(.02, 'bowtie', 7, 5).move(0, -.095, .825), 'chest'); [c.add(lathe([(.010, 0), (.036, .055), (.0, .06)], 'bowtie', 8, smooth=50, ink=180).scale(1, .6, 1).rot('y', 90*g).move(0, -.095, .825), 'chest') for g in (1, -1)]; [c.add(cyl(.011, .008, 'gold', 7, hull=.4).rot('x', 90).move(.0, -.128+.0*z, z), w) for z in (.52, .57)]
    shorts(c, 'navy', .52, .33, (.118, .095), .072, .076, .062, tris=900); legs(c, .030, 'fenn', .40, sock='white'); [shoe(c, s, L=.21, W=.06, h=.035, upper='wooddk', patch=None, sole='black', top=.115, tris=340, laces=None, tread=False) for s in 'LR']; [hand(c, s, .095, 'fenn', tris=380) for s in 'LR']
    c.add(bevel(box(.085, .22, .19, 'satchel'), .015).move(.205, .02, .36), 'hips'); c.add(box(.02, .20, .09, 'wooddk').move(.252, .02, .45), 'hips'); strap(c, U(.02, tor_, cone((0, 0, .38), (.15, .12), (.14, .11), .1, .01)), [(.17, .02, .52), (.10, -.12, .62), (-.03, -.12, .74), (-.085, -.02, .85), (-.03, .11, .74), (.10, .13, .62), (.17, .05, .52)], .032, .008, 'satchel', w, 26); c.meta = dict(height=1.4); c.save(OUT+'fenn.glb')
# ------------------------------------------------------------------ indoors
def nino():
    c = Char('nino'); human(c, .62, .36, .10, (.265, 0, 1.20), (.40, .0, .99), (.40, -.18, .84), .78, .96, 1.30, 1.38, lx=.13)
    for s, g in (('L', 1), ('R', -1)): c.bone('barm'+s, 'spine', (.27*g, -.02, .98)); c.bone('bfore'+s, 'barm'+s, (.42*g, -.02, .80)); c.bone('bhand'+s, 'bfore'+s, (.42*g, -.20, .68))
    tor_ = U(.10, ell((0, 0, .86), (.335, .29, .31)), ell((0, 0, 1.14), (.27, .20, .18))); ar = lambda n, r: (lambda g: chain([c.pos(n+k+'L')*V(g, 1, 1) for k in ('arm', 'fore', 'hand')], r, .04)); av = U(0, *[ar('', [.085, .076, .060])(g) for g in (1, -1)]); bv = U(0, *[ar('b', [.080, .072, .058])(g) for g in (1, -1)]); f = U(.05, tor_, av, bv); s = skin(f, (-.65, -.45, .45), (.65, .45, 1.45), .017, 3400, 'nino'); s.ink = 180; w0 = bodyw(c, .66, .82, 1.02, fields=(U(0, tor_, bv), av))
    def w(P):
        o = w0(P); d = sm(-.012, .022, U(0, tor_, av)(P)-bv(P))
        for sd, g in (('L', 1), ('R', -1)):
            A, E, H = (c.pos('b'+n+sd) for n in ('arm', 'fore', 'hand')); d1 = (E-A)/np.linalg.norm(E-A); d2 = (H-E)/np.linalg.norm(H-E); m = d1+d2; m /= np.linalg.norm(m); a = d*sm(-.045, .05, (P-A)@d1)*(P[:, 0]*g > 0); lo = sm(-.045, .045, (P-E)@m); o = {k: v*(1-a) for k, v in o.items()}; o['barm'+sd] = a*(1-lo); o['bfore'+sd] = a*lo
        return o
    c.add(s, w)
    def shirt(P):
        o = P[:, 2]-1.262; T = tor_(P)
        for pre in ('', 'b'):
            for g in (1, -1): A, E = c.pos(pre+'armL')*V(g, 1, 1), c.pos(pre+'foreL')*V(g, 1, 1); L = np.linalg.norm(E-A); d = (E-A)/L; ar_ = ar(pre, [.085, .076, .060] if not pre else [.080, .072, .058])(g)(P); o = np.where((ar_ < T-.004) & (P[:, 0]*g > 0), np.maximum(o, (P-A)@d-L*.52), o)
        return o
    split(s, shirt, 'shoenavy')
    ap = skin(off(tor_, .012), (-.5, -.5, .45), (.5, .5, 1.4), .02, 1200, 'apron'); clip(ap, lambda p: np.minimum(np.minimum(.24-np.abs(p[:, 0]), -.03-p[:, 1]), 1.16-p[:, 2])); c.add(ap, w)
    for x, z, r in ((.08, .80, .028), (-.10, .92, .022), (.04, 1.0, .018)): p = project(tor_, [(x, -.6, z)], (0, 1, 0))[0]; c.add(cyl(r, .006, 'pep', 8, hull=0).rot('x', 90).move(p[0], p[1]-.010, z), 'spine')
    hf = U(.05, ell((0, -.01, 1.53), (.205, .185, .175)), cap((0, 0, 1.25), (0, 0, 1.45), .13, .15), ell((0, -.185, 1.515), (.062, .060, .055)), mir(ell((.205, .0, 1.53), (.045, .035, .055)))); c.add(skin(hf, (-.35, -.35, 1.2), (.35, .3, 1.8), .0125, 1700, 'nino'), nw(c, 1.30, 1.42))
    for g in (1, -1): c.eye('head', (g*.082, -.148, 1.605), (.058, .068, .048), yaw=g*12, pupil=.42, lid='nino', rest=.05, head=hf); c.add(tube(bez([(0, -.225, 1.462), (.07*g, -.265, 1.475), (.14*g, -.235, 1.42), (.205*g, -.175, 1.50)], 9), .04, 'moustache', 8, rs=[.034, .044, .046, .043, .038, .031, .024, .016, .006], smooth=80, ink=180), 'head'); c.add(tube(bez([(.035*g, -.175, 1.705), (.085*g, -.185, 1.735), (.14*g, -.155, 1.70)], 6), .018, 'moustache', 6, rs=[.014, .02, .022, .02, .016, .008], ink=180, hull=.6), 'head')
    c.mouth_on(hf, 'head', (0, 0, 1.392), .17, .10); hat = lathe([(.155, 0), (.16, .10), (.20, .15), (.235, .24), (.20, .33), (.10, .37), (0, .375)], 'chef', 12, smooth=50, ink=180); hat.map(lambda p: p*np.column_stack([1+.06*np.cos(np.arctan2(p[:, 1], p[:, 0])*6)*(p[:, 2] > .12)]*2+[np.ones(len(p))])); c.add(hat.rot('x', 6).move(0, .015, 1.665), 'head')
    [hand(c, s_, .175, 'nino', d=(0, -.8, -.5), tris=460) for s_ in 'LR']
    for sd, g in (('L', 1), ('R', -1)): H = c.pos('bhand'+sd); q = U(.03, ell(H+V(0, -.05, -.02), (.058, .072, .038)), *[cap(H+V(.03*k, -.08, -.02), H+V(.045*k, -.15, -.045), .024, .020) for k in (-1, 0, 1)], cap(H+V(-.04*g, -.03, 0), H+V(-.085*g, -.08, -.02), .022, .018)); c.add(skin(q, H-.22, H+.16, .012, 380, 'nino'), 'bhand'+sd)
    legs(c, .092, 'slacks', .60); [shoe(c, s_, L=.28, W=.08, upper='black', patch=None, top=.15, tris=300, laces=None, tread=False) for s_ in 'LR']; c.meta = dict(height=2.0); c.save(OUT+'nino.glb')
def oort():
    c = Char('oort'); human(c, .30, 0, 0, (.165, 0, .66), (.27, -.05, .50), (.20, -.24, .46), .40, .52, .74, .80, legs_=False)
    tor_ = U(.06, cone((0, .02, .12), (.225, .18), (.15, .11), .48, .02), ell((0, 0, .66), (.175, .11, .07))); sl = lambda g: chain([c.pos(n+'L')*V(g, 1, 1) for n in ('arm', 'fore', 'hand')], [.068, .076, .066], .03); sv = U(0, sl(1), sl(-1)); f = U(.03, tor_, sv); c.add(skin(f, (-.45, -.4, .05), (.45, .3, .82), .015, 1900, 'robe'), bodyw(c, .32, .44, .56, fields=(tor_, sv)))
    c.add(sweep(np.column_stack([circ(.115, 16, 0, .10), .74+.02*np.sin(np.arange(16)/16*TAU)]), circ(.036, 7), 'pearl', closed=True, smooth=80, ink=180), 'chest')
    hf = U(.06, ell((0, 0, 1.0), (.175, .165, .17)), cap((0, 0, .68), (0, 0, .9), .062, .08), ell((0, -.06, .90), (.13, .11, .085)), chain([(0, -.15, 1.0), (0, -.24, .955), (0, -.285, .915)], [.036, .046, .056], .02), mir(ell((.175, .02, .96), (.055, .03, .075)))); c.add(skin(hf, (-.35, -.4, .62), (.35, .3, 1.25), .012, 2000, 'oort'), nw(c, .73, .82))
    for g in (1, -1): c.eye('head', (g*.075, -.135, 1.035), (.050, .052, .042), yaw=g*12, pupil=.40, lid='oortdk', rest=.22, head=hf); c.add(torus(.030, .008, 'gold', 10, 5, hull=.5).rot('y', 90).move(g*.215, .0, .875), 'head')
    c.mouth_on(hf, 'head', (0, 0, .860), .15, .095)
    for x, y, z, a in ((0, -.06, 1.175, 0), (-.105, -.04, 1.145, 28), (.105, -.04, 1.145, -28), (0, .075, 1.16, 0), (-.13, .07, 1.10, 40), (.13, .07, 1.10, -40), (0, .165, 1.06, 0)): c.add(cyl(.048, .125, 'curler', 9, smooth=60, ink=180).move(0, 0, -.0625).rot('y', 90).rot('y', a).move(x, y, z), 'head'); [c.add(cyl(.050, .010, 'glasses', 9, hull=0).move(0, 0, -.005+k).rot('y', 90).rot('y', a).move(x, y, z), 'head') for k in (-.03, .03)]
    [hand(c, s, .115, 'oort', d=(-.35*(1 if s == 'L' else -1), -.8, -.15), tris=420) for s in 'LR']; c.meta = dict(height=1.2); c.save(OUT+'oort.glb')
def dough():
    c = Char('dough'); c.bone('hips', None, (0, 0, .02)); c.bone('body', 'hips', (0, 0, .12)); c.bone('top', 'body', (0, 0, .26))
    f = U(.07, ell((0, 0, .13), (.185, .17, .125)), ell((0, -.01, .25), (.135, .125, .115)), mir(cap((.15, -.04, .16), (.215, -.08, .145), .038, .028)), ell((.05, .03, .355), (.045, .04, .03))); f = S(.01, f, lambda p: p[:, 2]-.004); s = skin(f, (-.3, -.3, -.02), (.3, .3, .45), .0115, 1500, 'dough'); c.add(s, lambda P: (lambda a, b: {'hips': 1-a, 'body': a*(1-b), 'top': a*b})(sm(.02, .12, P[:, 2]), sm(.16, .28, P[:, 2])))
    for g in (1, -1): c.eye('top', (g*.052, -.108, .268), (.036, .042, .028), yaw=g*10, pupil=.55, lid='doughdk', head=f)
    c.mouth_on(f, 'top', (0, 0, .195), .105, .070)
    for x, y in ((.12, .10), (-.10, .12), (-.14, -.02)): p = project(f, [(x, y, .6)], (0, 0, -1))[0]; c.add(gb(.014, 'doughdk', 6, 4, sq=(1, 1, .4), hull=0).move(*p), 'body')
    c.meta = dict(height=.4); c.save(OUT+'dough.glb')
# ------------------------------------------------------------------ Aurora Gardens
def quill():
    """retired; has opinions about drizzle"""
    c = Char('quill'); human(c, .70, .39, .10, (.126, .01, 1.12), (.238, .02, .91), (.282, -.06, .72), .78, .95, 1.17, 1.26, lx=.070)
    hf = U(.05, ell((0, -.005, 1.47), (.150, .150, .185)), cap((0, .01, 1.12), (0, 0, 1.32), .044, .070), ell((0, -.055, 1.375), (.105, .098, .080)), ell((0, -.165, 1.435), (.036, .055, .030)))
    c.add(skin(hf, (-.3, -.3, 1.05), (.3, .3, 1.72), .0115, 1700, 'quill'), nw(c, 1.18, 1.28))
    for az, z, L, up in ((0, 1.60, .34, .60), (32, 1.56, .31, .42), (-32, 1.56, .31, .42), (0, 1.49, .30, .16), (58, 1.48, .27, .20), (-58, 1.48, .27, .20), (24, 1.40, .24, -.08), (-24, 1.40, .24, -.08), (0, 1.62, .30, 1.0)):          # a swept-back crest of soft quills
        t = math.radians(az); d = V(math.sin(t), math.cos(t), 0); a = V(0, .02, z)+d*.085; e = a+d*L*math.cos(up)+V(0, 0, L*math.sin(up)); m = (a+e)/2+V(0, 0, .035); q = tube(bez([a, m, e], 7), .05, 'quill', 9, rs=[.050, .058, .058, .050, .038, .024, .010], smooth=80, ink=180); split(q, lambda P, e=e, L=L: np.linalg.norm(P-e, axis=1)-L*.36, 'quilldk'); c.add(q, 'head')
    for g in (1, -1): c.eye('head', (g*.062, -.115, 1.510), (.054, .066, .044), yaw=g*12, pupil=.40, lid='quill', rest=.16, head=hf); c.add(seam(hf, [(g*(.030+.075*t), -.3, 1.600+.026*math.sin(t*math.pi)-.010*t) for t in np.linspace(0, 1, 7)], .013, .004, c='quilldk'), 'head')
    c.mouth_on(hf, 'head', (0, 0, 1.350), .125, .085)
    tor_ = U(.05, cone((0, .005, .64), (.152, .128), (.108, .080), .48, .02), ell((0, .01, 1.10), (.130, .085, .06))); sl = lambda g: chain([c.pos(n+'L')*V(g, 1, 1) for n in ('arm', 'fore', 'hand')], [.054, .055, .056], .03); sv = U(0, sl(1), sl(-1)); f = U(.03, tor_, sv); w = bodyw(c, .70, .82, 1.00, fields=(tor_, sv)); q = skin(f, (-.38, -.28, .58), (.38, .28, 1.22), .0125, 2200, 'cardi')
    fr = lambda p: np.where(p[:, 1] < 0, np.abs(p[:, 0])-np.interp(p[:, 2], [.60, .86, 1.17], [.010, .016, .070]), 1.); split(q, fr, 'offwhite'); split(q, lambda p: np.maximum(p[:, 2]-.672, -1), 'mustarddk'); c.add(q, w)
    for g in (1, -1): c.add(seam(tor_, [(g*x, -.4, z) for x, z in ((.072, 1.165), (.045, 1.02), (.020, .87), (.014, .67))], .011, .004, c='mustarddk'), w)
    for z in (.72, .80, .88): c.add(gb(.013, 'wooddk', 7, 5, hull=.4).move(*(project(tor_, [(.038, -.4, z)], (0, 1, 0))[0]+V(0, -.004, 0))), 'spine')
    c.add(front(np.array([(-.050, .012), (-.050, -.030), (0, -.004), (.050, -.030), (.050, .012)]), -.012, .012, 'coral').move(0, -.098, 1.135), 'chest')
    lg = lambda g: chain([(.058*g, .0, .70), (.076*g, -.004, .40), (.082*g, .01, .12)], [.074, .058, .052], .03); sf = U(.015, cone((0, 0, .62), (.145, .115), (.125, .098), .08, .015), lg(1), lg(-1)); q = skin(sf, (-.25, -.2, .02), (.25, .2, .78), .0125, 1000, 'slacks'); clip(q, lambda p: p[:, 2]-.105, 'ink'); L, R = legw(c, 'L', .05), legw(c, 'R', .05)
    def sw(P): a = sm(-.02, .02, P[:, 0]); l, r = L(P), R(P); o = {k: v*a for k, v in l.items()}; [o.__setitem__(k, o.get(k, 0)+v*(1-a)) for k, v in r.items()]; return o
    c.add(q, sw); [shoe(c, s, L=.25, W=.064, h=.032, upper='bench', patch=None, sole='bone', top=.12, tris=360, laces=None, tread=False) for s in 'LR']; [hand(c, s, .108, 'quill', d=(0, -.7, -.6), tris=420) for s in 'LR']; c.meta = dict(height=1.85); c.save(OUT+'quill.glb')
def duncan():
    """a very small weather system, fully house-trained"""
    c = Char('duncan'); c.bone('trunk', None, (0, 0, .20)); c.bone('head', 'trunk', (0, -.06, .24)); c.bone('tail', 'trunk', (0, .24, .18))
    E = [((0, 0, .22), (.20, .22, .15)), ((.17, .02, .17), (.13, .14, .11)), ((-.17, .03, .18), (.13, .14, .11)), ((.09, .06, .32), (.12, .12, .11)), ((-.08, -.02, .34), (.13, .13, .12)), ((.02, .20, .20), (.13, .11, .11)), ((0, -.15, .19), (.15, .11, .115))]
    f = I(.03, U(.022, *[ell(*e) for e in E]), lambda p: .075-p[:, 2]); s = skin(f, (-.45, -.45, .02), (.45, .5, .6), .013, 1700, 'cloudc'); split(s, lambda p: .30-grad(f, p, .02)[:, 2]-.35*grad(f, p, .02)[:, 0], 'cloudlt'); split(s, lambda p: p[:, 2]-.108-.012*np.sin(p[:, 0]*22), 'clouddk')
    c.add(s, lambda P: (lambda t, h: {'tail': t, 'head': h*(1-t), 'trunk': (1-t)*(1-h)})(sm(.14, .30, P[:, 1]), .8*sm(.02, -.12, P[:, 1])))
    for g in (1, -1): c.eye('head', (g*.062, -.215, .235), (.042, .050, .034), yaw=g*12, pupil=.52, lid='cloudc', head=f); c.add(seam(f, [(g*(.10+.03*t), -.5, .175+.004*t) for t in (-1, 0, 1)], .010, .004, c='petal'), 'head')
    c.mouth_on(f, 'head', (0, 0, .165), .095, .062); c.add(sweep(np.column_stack([circ(.150, 18, 0, .125), np.zeros(18)]), circ(.014, 5), 'collar', closed=True, smooth=80, ink=180).rot('x', 82).move(0, -.075, .205), 'head'); c.add(gb(.022, 'gold', 8, 6).move(0, -.190, .083), 'head'); c.meta = dict(height=.5); c.save(OUT+'duncan.glb')
def lento():
    """stationmaster of a line with one station"""
    c = Char('lento'); human(c, .36, .22, .09, (.185, -.02, .80), (.285, -.06, .64), (.275, -.20, .54), .46, .64, .88, 1.28, lx=.115, ly=0.); c.bone('neck2', 'neck', (0, -.03, 1.08))
    tor_ = U(.08, ell((0, .03, .56), (.255, .225, .235)), ell((0, .0, .80), (.185, .125, .09))); sl = lambda g: chain([c.pos(n+'L')*V(g, 1, 1) for n in ('arm', 'fore', 'hand')], [.070, .070, .066], .03); sv = U(0, sl(1), sl(-1)); f = U(.03, tor_, sv); w = bodyw(c, .42, .54, .70, fields=(tor_, sv)); q = skin(f, (-.5, -.4, .25), (.5, .4, .95), .0145, 2200, 'teal')
    split(q, lambda p: np.where(p[:, 1] < 0, np.abs(p[:, 0])-np.interp(p[:, 2], [.70, .89], [.0, .055]), 1.), 'offwhite'); clip(q, lambda p: p[:, 2]-.375, 'slacks'); c.add(q, w); c.add(seam(tor_, [(0, -.5, z) for z in np.linspace(.70, .40, 9)], .006), w)
    for z in (.64, .55, .46):
        for g in (1, -1): c.add(gb(.018, 'gold', 8, 6, hull=.5).move(*(project(tor_, [(g*.062, -.5, z)], (0, 1, 0))[0]+V(0, -.006, 0))), 'spine')
    for g in (1, -1): c.add(gb(1, 'gold', 10, 6, sq=(.062, .070, .022), hull=.8).move(g*.195, -.02, .872), 'arm'+('L' if g > 0 else 'R'))
    nk = chain([(0, .0, .84), (0, -.045, 1.04), (0, -.02, 1.26)], [.078, .062, .070], .03); hf = U(.05, nk, ell((0, -.035, 1.395), (.150, .165, .120)), ell((0, -.165, 1.350), (.105, .100, .078)))
    def hw(P): a, b = sm(.90, 1.04, P[:, 2]), sm(1.18, 1.32, P[:, 2]); return {'neck': 1-a, 'neck2': a*(1-b), 'head': b}
    q = skin(hf, (-.3, -.4, .80), (.3, .3, 1.6), .0118, 2000, 'lento'); split(q, lambda p: np.where((p[:, 2] < 1.27) & (p[:, 1] < .0), np.abs(p[:, 0])-.040, 1.), 'crust'); c.add(q, hw); [c.add(seam(nk, [(x, -.4, z-.010*math.cos(x*30)) for x in np.linspace(-.036, .036, 5)], .005, c='lentodk'), hw) for z in (1.00, 1.07, 1.14, 1.21)]
    for g in (1, -1): c.eye('head', (g*.066, -.148, 1.438), (.052, .056, .042), yaw=g*10, pupil=.42, lid='lento', rest=.34, head=hf); c.add(gb(1, 'black', 6, 5, hull=0, sq=(.008, .008, .012)).move(g*.030, -.262, 1.385), 'head')
    c.mouth_on(hf, 'head', (0, 0, 1.318), .150, .085)
    for g in (1, -1): c.add(tube(bez([(0, -.262, 1.352), (g*.07, -.285, 1.338), (g*.135, -.235, 1.350), (g*.165, -.215, 1.385)], 8), .02, 'offwhite', 7, rs=[.020, .026, .028, .025, .020, .015, .010, .005], smooth=80, ink=180), 'head')
    cp = [lathe([(.148, 0), (.150, .055), (.205, .085), (.200, .115), (.13, .145), (0, .150)], ['coraldk', 'teal', 'teal', 'teal', 'teal'], 22, smooth=50, ink=180, caps=(False, True)), gb(1, 'gold', 10, 7, sq=(.030, .012, .030), hull=.8).move(0, -.158, .060), sweep(np.column_stack([circ(.151, 22), np.full(22, .008)]), circ(.012, 5), 'gold', closed=True, smooth=80, ink=180)]
    a = np.radians(np.linspace(212, 328, 11)); k = np.sin((a-a[0])/(a[-1]-a[0])*math.pi)**.7; bi = np.stack([np.cos(a)*.146, np.sin(a)*.146, 0*a+.010], 1); bo = np.stack([np.cos(a)*(.160+.03*k), np.sin(a)*.160-.10*k, .006-.012*k], 1); T = np.concatenate([np.stack([bi[:-1], bo[:-1], bo[1:]], 1), np.stack([bi[:-1], bo[1:], bi[1:]], 1)]); cp.append(Soup(np.concatenate([T, T[:, ::-1]-V(0, 0, .012)]), 'black', smooth=40, ink=180, hull=.25))
    for q in cp: c.add(q.rot('x', -7).move(0, -.015, 1.485), 'head')
    [hand(c, s, .125, 'lento', d=(-.2*(1 if s == 'L' else -1), -.8, -.4), tris=440, fingers=2) for s in 'LR']; legs_ = lambda g: chain([(.105*g, .01, .38), (.118*g, .0, .22), (.124*g, .01, .10)], [.098, .080, .072], .03)
    for sd, g in (('L', 1), ('R', -1)): lf = legs_(g); q = skin(lf, (min(0, g*.28), -.2, .03), (max(0, g*.28), .2, .52), .014, 460, 'slacks'); clip(q, lambda p: p[:, 2]-.095, 'ink'); c.add(q, legw(c, sd, .05)); shoe(c, sd, L=.24, W=.080, h=.034, upper='black', patch=None, sole='wooddk', top=.115, tris=320, laces=None, tread=False)
    c.add(tube([(.16, -.17, .60), (.10, -.225, .53), (.02, -.225, .50)], .007, 'gold', 5, hull=.4, ink=180), 'spine'); c.meta = dict(height=1.65); c.save(OUT+'lento.glb')
def bix():
    """armed bands, snorkel, no lesson booked"""
    c = Char('bix'); human(c, .34, .205, .075, (.115, 0, .60), (.225, -.02, .53), (.310, -.06, .45), .40, .50, .635, .68, lx=.072)
    hf = U(.05, ell((0, 0, .845), (.215, .180, .165)), cap((0, 0, .64), (0, 0, .76), .056, .09), mir(U(.02, cap((.17, .02, .93), (.235, .05, 1.045), .045, .020)))); c.add(skin(hf, (-.4, -.3, .58), (.4, .3, 1.12), .0115, 1700, 'bix'), nw(c, .64, .71))
    tee(c, 'aqua', 'bone', .33, .625, (.126, .106), (.090, .070), .55, .046, tris=1000); arms(c, .034, 'bix'); [hand(c, s, .085, 'bix', tris=360, fingers=2) for s in 'LR']
    shorts(c, 'coral', .385, .195, (.128, .108), .078, .076, .068, tris=800)
    for s, g in (('L', 1), ('R', -1)): K, A = c.pos('shin'+s), c.pos('foot'+s); c.add(tube([K+V(0, 0, .05), K, A, A-V(0, 0, .03)], .036, 'bix', 9, smooth=80, ink=180), legw(c, s, .03)); c.add(gb(1, 'bix', 12, 7, sq=(.056, .096, .042)).move(A[0], -.035, .036), 'foot'+s)
    for x, y, z, r, a in ((-.098, -.140, .870, .054, -20), (0, -.160, .905, .062, 0), (.098, -.140, .870, .054, 20)): c.eye('head', (x, y+.012, z), (r, r*1.08, r*.8), yaw=a, pupil=.46, lid='bix', head=hf)
    c.mouth_on(hf, 'head', (0, 0, .745), .17, .105)
    ring_ = torus(.225, .072, 'coral', 24, 10); C = ring_.cen(); ring_.paint('offwhite', (np.floor(np.arctan2(C[:, 1], C[:, 0])/TAU*8) % 2 == 0)); ring_.smooth = 80; ring_.ink = 180; c.add(ring_.rot('x', 7).move(0, 0, .375), 'spine')
    c.add(tube(bez([(-.085, -.170, .735), (-.20, -.150, .72), (-.25, -.06, .86), (-.245, -.02, 1.10)], 10), .020, 'mustard', 7, smooth=80, ink=180), 'head'); c.add(cyl(.026, .06, 'coral', 8).move(-.245, -.02, 1.08), 'head')
    for g in (1, -1): b = c.pos('arm'+('L' if g > 0 else 'R')); e = c.pos('fore'+('L' if g > 0 else 'R')); m = b+(e-b)*.72; q = torus(.042, .030, 'mustard', 14, 7).rot('y', 90).rot('y', g*30); c.add(q.move(*m), 'arm'+('L' if g > 0 else 'R'))
    c.meta = dict(height=1.12); c.save(OUT+'bix.glb')
def bernard():
    """an island who would rather you didn't mention it. z = 0 is the waterline"""
    import garden
    c = Char('bernard'); c.bone('trunk', None, (0, 0, 0)); c.bone('neck', 'trunk', (0, -1.05, -.10)); c.bone('head', 'neck', (0, -1.38, .10)); c.bone('finL', 'trunk', (.95, -.30, -.10)); c.bone('finR', 'trunk', (-.95, -.30, -.10)); c.bone('tail', 'trunk', (0, 1.25, -.05))
    sh = U(.12, ell((0, .05, -.22), (1.32, 1.42, .40)), *[ell((1.05*math.cos(a), .05+1.12*math.sin(a), -.14), (.36, .36, .20)) for a in np.arange(9)/9*TAU+.3]); q = skin(sh, (-1.7, -1.8, -.75), (1.7, 1.9, .5), .055, 1500, 'berndk'); split(q, lambda p: .02-p[:, 2]+.03*np.sin(p[:, 0]*5)*np.cos(p[:, 1]*4), 'soil'); split(q, lambda p: .10-p[:, 2]+.03*np.sin(p[:, 0]*7+1)*np.cos(p[:, 1]*6), 'moss'); c.add(q, 'trunk')
    for q in garden.bernard_top().static.parts: q.sway = 0; c.add(q, 'trunk')
    for g in (1, -1): c.add(gb(1, 'bern', 12, 7, sq=(.34, .20, .06)).rot('z', g*-24).move(g*1.30, -.42, -.08), 'fin'+('L' if g > 0 else 'R'))
    c.add(gb(1, 'bern', 10, 6, sq=(.12, .26, .06)).move(0, 1.48, -.05), 'tail')
    hf = U(.08, chain([(0, -1.00, -.20), (0, -1.28, -.08), (0, -1.42, .08)], [.22, .19, .19], .05), ell((0, -1.50, .22), (.30, .28, .23)), ell((0, -1.70, .13), (.25, .20, .15)), mir(ell((.15, -1.55, .40), (.105, .10, .10)))); q = skin(hf, (-.5, -2.05, -.45), (.5, -.75, .6), .023, 1900, 'bern'); split(q, lambda p: p[:, 2]-.085-.25*(p[:, 1] > -1.35), 'bernlt')
    for x, y, r in ((.17, -1.36, .055), (-.12, -1.30, .07), (.02, -1.38, .04), (-.20, -1.42, .04)): p = project(hf, [(x, y, 1.)], (0, 0, -1))[0]; split(q, lambda P, p=p, r=r: np.linalg.norm(P-p, axis=1)-r, 'berndk')
    c.add(q, lambda P: (lambda a, b: {'trunk': 1-a, 'neck': a*(1-b), 'head': a*b})(sm(-.98, -1.16, P[:, 1]), sm(-1.24, -1.42, P[:, 1])))
    for g in (1, -1): c.eye('head', (g*.150, -1.600, .415), (.085, .090, .068), yaw=g*14, pupil=.50, lid='bern', rest=.28, head=hf); c.add(gb(1, 'berndk', 6, 5, hull=0, sq=(.018, .012, .012)).move(*(project(hf, [(g*.06, -2.4, .215)], (0, 1, 0))[0])), 'head')
    c.mouth_on(hf, 'head', (0, -1.62, .105), .30, .15); [c.add(gb(1, 'petal' if i % 2 else 'corallt', 7, 4, sq=(.024, .012, .050)).rot('x', 48).move(0, -.040, .02).rot('z', i*60).move(.0, -1.47, .440), 'head') for i in range(6)]; c.add(gb(.026, 'mustard', 8, 6).move(0, -1.47, .465), 'head'); c.meta = dict(height=.7); c.save(OUT+'bernard.glb')
def operator():
    """the voice of the Thoomp Exchange. z = 0 is the top of the post"""
    c = Char('operator'); c.bone('trunk', None, (0, 0, 0)); c.bone('head', 'trunk', (0, 0, .06)); c.bone('eye', 'head', (0, -.13, .345)); c.bone('horn', 'head', (0, -.12, .16)); a = lambda w, *q: [c.add(x.set(line=0), w) for x in q]
    a('trunk', lathe([(.05, -.02), (.10, 0), (.09, .04), (.045, .07)], 'chrome', 14, smooth=50, ink=180))
    a('head', lathe([(.10, .05), (.175, .08), (.19, .20), (.185, .40), (.13, .50), (.05, .535)], ['coral', 'coral', 'coral', 'coral', 'coraldk'], 20, smooth=50, ink=180).scale(1, .72, 1), torus(.186, .014, 'chrome', 22, 6).scale(1, .72, 1).move(0, 0, .265), cyl(.012, .10, 'chrome', 6).move(0, 0, .53), gb(.034, 'neonteal', 9, 7, glow=1).move(0, 0, .645), *[q for g in (1, -1) for q in (cyl(.045, .05, 'chrome', 12).rot('y', 90*g).move(g*.185, 0, .33), lathe([(.075, 0), (.070, .035), (.03, .05)], 'framedk', 14, smooth=50, ink=180).rot('y', 90*g).move(g*.215, 0, .33))], torus(.225, .014, 'chrome', 18, 6, arc=.5).rot('x', 90).move(0, 0, .335))
    a('horn', lathe([(.030, 0), (.045, .04), (.10, .10), (.115, .11), (.095, .095)], ['chrome', 'mustard', 'mustard', 'framedk'], 18, smooth=50, ink=180, caps=(True, True)).rot('x', 90).move(0, -.115, .16))
    for g in (1, -1): a('eye', cyl(.062, .05, 'framedk', 16).rot('x', 90).move(g*.072, -.105, .370), gb(.048, 'neonamber', 12, 8, sq=(1, .35, 1), glow=1, hull=.4).move(g*.072, -.158, .370), gb(.015, 'tooth', 7, 5, glow=1, hull=0).move(g*.072-.016, -.176, .386)); a('head', tube(np.array([(g*.030, -.150, .452), (g*.075, -.140, .470), (g*.125, -.110, .455)]), .010, 'black', 5, hull=.3))
    c.meta = dict(height=.6); c.save(OUT+'operator.glb')
ALL = dict(plunk=plunk, iris=iris, pip=pip, dreel=dreel, vander=vander, gerald=gerald, fenn=fenn, nino=nino, oort=oort, dough=dough, quill=quill, duncan=duncan, lento=lento, bix=bix, bernard=bernard, operator=operator)
if __name__ == '__main__':
    for n in (sys.argv[1:] or ALL): ALL[n]()
