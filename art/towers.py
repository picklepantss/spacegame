"""The people of Meridian Towers. Four kinds of head, dressed for whatever hour it is where they are."""
from npcs import *

# ------------------------------------------------------------------ clothes
def cover(c, col, z0, z1, w0, w1, r0, r1, far=.86, cuff=None, belly=(), tris=2000, vox=.0125, k=.035, mid=None, keep=0.):
    """a long-sleeved top: torso, two sleeves, one skin. Returns (soup, field, weights, torso, sleeves); add() it when you have finished cutting it about"""
    A, E, H = c.pos('armL'), c.pos('foreL'), c.pos('handL'); t = U(.05, cone((0, 0, z0-.05), w0, w1, z1-z0+.02, .018), ell((0, 0, z1-.035), (A[0]+.012, w1[1]*1.05, .058)), *belly)
    sl = lambda g: chain([A*V(.88*g, 1, 1), E*V(g, 1, 1), (E+(H-E)*far)*V(g, 1, 1)], [r0, (r0+r1)/2, r1], .03); sv = U(0, sl(1), sl(-1)); f = U(k, t, sv); mid = mid or (z0*.55+z1*.45); w = bodyw(c, z0, mid, z1-.12, fields=(t, sv)); x = max(H[0], w0[0])+.16
    q = skin(f, (-x, -.5, z0-.2), (x, .42, z1+.12), vox, tris, col); own = lambda p: t(p) > sv(p)+.004; clip(q, lambda p: np.where(own(p), 1., p[:, 2]-z0-keep), 'ink')
    if cuff: d = (H-E)/np.linalg.norm(H-E); L = np.linalg.norm(H-E)*far; b = split(q, lambda p: np.where(own(p), L-.030-(p*V(np.sign(p[:, 0])[:, None], 1, 1) if False else np.column_stack([np.abs(p[:, 0]), p[:, 1:]])-E)@d, 1.), cuff)
    return q, f, w, t, sv
def trousers(c, col, top, cuff, waist, r0, r1, tris=1200, wide=1.0, vox=.012):
    H, K, A = c.pos('legL'), c.pos('shinL'), c.pos('footL'); lg = lambda g: chain([V(H[0]*g, H[1], top-.10), K*V(wide*g, 1, 1), V(A[0]*wide*g, A[1]+.005, cuff-.04)], [r0, (r0+r1)/2, r1], .03)
    f = U(.03, cone((0, 0, top-.15), (waist[0]*1.05, waist[1]*1.05), waist, .13, .015), lg(1), lg(-1)); q = skin(f, (-.45, -.32, cuff-.2), (.45, .32, top+.07), vox, tris, col); clip(q, lambda p: p[:, 2]-cuff, 'ink', (0, 0, .02)); return q, f
def two(c, s=.05):
    L, R = legw(c, 'L', s), legw(c, 'R', s)
    def sw(P): a = sm(-.02, .02, P[:, 0]); l, r = L(P), R(P); o = {k: v*a for k, v in l.items()}; [o.__setitem__(k, o.get(k, 0)+v*(1-a)) for k, v in r.items()]; return o
    return sw
def neckband(c, z, r, rr, col): c.add(sweep(np.column_stack([circ(r[0], 16)*V(1, r[1]/r[0]), z+.010*np.sin(np.arange(16)/16*TAU)]), circ(rr, 6), col, closed=True, smooth=80, ink=180), 'chest')
def on(f, pts, y=-.8): q = project(f, [(x, y, z) for x, z in pts], (0, 1, 0)); return q[~np.isnan(q[:, 0])]
def patch_star(c, f, w, x, z, r, col): st = star2(r)+V(x, z); c.add(seam(f, on(f, np.vstack([st, st[:1]])), r*.24, r*.09, c=col), w)
def slipper(c, col, trim, L=.24, W=.07): [shoe(c, s, L=L, W=W, h=.026, upper=col, patch=None, sole=trim, top=.095, tris=360, laces=None, tread=False) for s in 'LR']
def apron(c, q, f, t, sv, w, col, top, bot, wt, wb, zt):
    ap = lambda p: np.maximum(np.maximum(p[:, 1]+.012, np.abs(p[:, 0])-(wt+(wb-wt)*sm(zt, zt-.22, p[:, 2]))), np.maximum(p[:, 2]-top, bot-p[:, 2])); b = split(q, lambda p: np.where(t(p) < sv(p), ap(p), 1.), col); return b

# ------------------------------------------------------------------ heads. each takes a scale and the height of the neck joint
class At:
    def __init__(s, k, z, y=0.): s.k, s.n = k, V(0, y, z)
    def to(s, *p): return V(*p)*s.k+s.n
    def f(s, f): return lambda p: f((p-s.n)/s.k)*s.k
    def r(s, *r): return tuple(np.array(r)*s.k)
def bobble(c, k, z, col, dk, eyes=1, balls='bobble', ants=(1, -1), tris=2100, mouth=.19):
    """round as a gumdrop, with an aerial on each side for picking up gossip"""
    a = At(k, z); L_ = U(.06, ell((0, 0, .245), (.212, .186, .190)), ell((0, -.028, .125), (.158, .138, .085)), cap((0, 0, -.06), (0, 0, .08), .050, .075)); f = a.f(L_); c.add(skin(f, a.to(-.32, -.3, -.10), a.to(.32, .3, .50), .0125*k, tris, col), nw(c, z-.02, z+.07*k))
    for g in ants:
        s = 'L' if g > 0 else 'R'; p = bez([a.to(g*.085, .01, .405), a.to(g*.110, -.01, .545), a.to(g*.225, -.02, .575)], 9); n = 'ant'+s; c.bone(n, 'head', p[0]); c.bone(n+'2', n, p[5]); w = lambda P, m=(p[4]+p[5])/2, d=(p[6]-p[4])/np.linalg.norm(p[6]-p[4]), n=n: (lambda t: {n: 1-t, n+'2': t})(sm(-.03, .03, (P-m)@d))
        c.add(tube(p, .02, col, 8, rs=np.linspace(.026, .017, 9)*k, smooth=80, ink=180), w); c.add(gb(.050*k, balls, 11, 8).move(*p[-1]), n+'2')
    if eyes == 1: c.eye('head', tuple(a.to(0, -.122, .268)), a.r(.126, .132, .090), pupil=.36, lid=col, head=f, brow=dk)
    else: [c.eye('head', tuple(a.to(g*.082, -.132, .282)), a.r(.064, .076, .054), yaw=g*15, pupil=.40, lid=col, head=f, brow=dk) for g in (1, -1)]
    c.mouth_on(f, 'head', tuple(a.to(0, 0, .112)), mouth*k, .1*k); return f, a
def frilled(c, k, z, col, dk, tip, crest='sweep', tris=2100, rest=0., mouth=.17):
    """a face with a fringe on both sides, all of it expressive"""
    a = At(k, z); L_ = U(.07, ell((0, 0, .245), (.176, .166, .182)), ell((0, -.060, .140), (.130, .126, .088)), cap((0, 0, -.07), (0, 0, .10), .046, .066)); f = a.f(L_); c.add(skin(f, a.to(-.3, -.3, -.11), a.to(.3, .3, .48), .0120*k, tris, col), nw(c, z-.02, z+.07*k))
    for g, s in ((1, 'L'), (-1, 'R')):
        n = 'fin'+s+'1' if False else 'fin1'+s; root_ = a.to(g*.140, .040, .235); c.bone(n, 'head', root_)
        tips = [(g*.300, .090, .415), (g*.352, .105, .248), (g*.290, .095, .090)]; base = V(g*.120, .040, .235); flat = lambda p: p*V(1, 2.0, 1); G = [chain([flat(base[None])[0]+V(0, 0, dz), flat((V(*t)*.62+base*.38)[None])[0], flat(V(*t)[None])[0]], [.046, .038, .021], .02) for t, dz in zip(tips, (.05, 0, -.045))]
        web = U(.040, *G); fl = a.f(lambda p: web(flat(p))/2.0); q = skin(fl, np.minimum(a.to(g*.08, -.03, .03), a.to(g*.40, .16, .47)), np.maximum(a.to(g*.08, -.03, .03), a.to(g*.40, .16, .47)), .0078*k, 900, dk)
        reach = lambda P: np.linalg.norm((P-a.n)/k-base, axis=1); b = split(q, lambda P: .168-reach(P), tip); c.add(q, n); [c.add(seam(fl, e, .0045*k), n) for e in chainup(b)]
    c.bone('spikes', 'head', a.to(0, .02, .40))
    if crest == 'sweep':   # a quiff that took longer than she will admit
        for x0, x1, h, r in ((-.055, .060, .105, .040), (.0, .125, .120, .044), (.055, .165, .075, .034)): p = bez([a.to(x0, .030, .375), a.to(x0-.01, .000, .375+h*1.2), a.to(x1, -.045, .395+h)], 9); c.add(tube(p, .03, dk, 9, rs=np.interp(np.linspace(0, 1, 9), [0, .35, .75, 1], [.030, r, r*.72, .006])*k, smooth=80, ink=180), 'spikes')
    elif crest == 'bun': c.add(gb(.085*k, dk, 13, 9, sq=(1, .95, .82)).move(*a.to(0, .070, .455)), 'spikes'); c.add(torus(.055*k, .014*k, tip, 14, 6).rot('x', -16).move(*a.to(0, .045, .405)), 'spikes'); c.add(tube(bez([a.to(-.13, .0, .505), a.to(0, .06, .47), a.to(.13, .09, .47)], 5), .010*k, 'gold', 5, ink=180), 'spikes')
    else: p = bez([a.to(0, .02, .39), a.to(-.02, .0, .50), a.to(.075, -.01, .545)], 8); c.add(tube(p, .03, dk, 8, rs=np.interp(np.linspace(0, 1, 8), [0, .4, 1], [.030, .034, .008])*k, smooth=80, ink=180), 'spikes')
    for g in (1, -1): c.eye('head', tuple(a.to(g*.076, -.128, .282)), a.r(.062, .078, .054), yaw=g*15, pupil=.42, lid=col, head=f, rest=rest, brow=dk)
    [c.add(gb(.010*k, tip, 6, 4, hull=0, sq=(1, .5, 1)).move(*project(f, [a.to(g*x, -.4, zz)], (0, 1, 0))[0]), 'head') for g in (1, -1) for x, zz in ((.105, .195), (.128, .175), (.108, .160))]
    c.mouth_on(f, 'head', tuple(a.to(0, 0, .128)), mouth*k, .1*k); return f, a
def fronded(c, k, z, col, dk, leaf, leaflt, tris=2100, rest=0., n=5, up=1.):
    """scales on the cheeks, salad on the top"""
    a = At(k, z); L_ = U(.06, ell((0, 0, .240), (.178, .166, .178)), ell((0, -.052, .130), (.146, .130, .090)), cap((0, 0, -.07), (0, 0, .10), .048, .068), mir(U(.02, cap((.150, .035, .230), (.232, .075, .262), .030, .012), cap((.150, .035, .205), (.215, .075, .175), .026, .010)))); f = a.f(L_); c.add(skin(f, a.to(-.32, -.3, -.11), a.to(.32, .3, .48), .0120*k, tris, col), nw(c, z-.02, z+.07*k))
    P = [((0, -.085, .385), (.02, -.14, .50), (.075, -.215, .490), .042), ((-.055, -.030, .400), (-.11, -.05, .54), (-.195, -.090, .535), .046), ((.050, -.015, .400), (.09, -.02, .575), (.185, -.035, .590), .050), ((-.010, .045, .400), (-.03, .07, .60), (-.060, .150, .640), .050), ((.045, .110, .360), (.08, .20, .47), (.110, .265, .450), .042)][:n]
    for i, (p0, p1, p2, r) in enumerate(P):
        p1, p2 = (V(p1[0], p1[1], .4+(p1[2]-.4)*up), V(p2[0], p2[1], .4+(p2[2]-.4)*up)); p = bez([a.to(*p0), a.to(*p1), a.to(*p2)], 11); h = 'hair%d' % i; c.bone(h, 'head', p[0]); c.bone(h+'b', h, p[6]); m, d = p[6], (p[7]-p[5])/np.linalg.norm(p[7]-p[5]); w = lambda P_, m=m, d=d, h=h: (lambda t: {h: 1-t, h+'b': t})(sm(-.03, .03, (P_-m)@d))
        sh = np.interp(np.linspace(0, 1, 11), [0, .18, .5, .8, 1], [.35, .6, 1., .66, .06])*r*k; q = tube(p, .03, leaf if i % 2 else leaflt, 9, rs=sh, smooth=80, ink=180); c.add(q, w)
        T = np.gradient(p, axis=0); T /= np.linalg.norm(T, axis=1, keepdims=True); up_ = np.cross(np.cross(T, V(0, 0, 1)), T); up_ /= np.maximum(np.linalg.norm(up_, axis=1, keepdims=True), 1e-6); c.add(tube((p+up_*sh[:, None]*.93)[1:9], .005*k, dk, 4, hull=0), w)
    for g in (1, -1):
        c.eye('head', tuple(a.to(g*.080, -.128, .272)), a.r(.066, .076, .054), yaw=g*15, pupil=.40, lid=col, head=f, rest=rest, brow=dk)
        for x, zz in ((.128, .170), (.150, .150), (.126, .138)): e = project(f, [a.to(g*(x+.015*math.cos(t)), -.4, zz+.012*math.sin(t)) for t in np.linspace(math.pi*1.05, TAU*.98, 5)], (0, 1, 0)); e = e[~np.isnan(e[:, 0])]; len(e) > 2 and c.add(seam(f, e, .0042*k, c=dk), 'head')
    c.mouth_on(f, 'head', tuple(a.to(0, 0, .118)), .185*k, .1*k); return f, a

# ------------------------------------------------------------------ 802
def zib():
    """should have been asleep an hour ago"""
    c = Char('zib'); human(c, .345, .205, .075, (.112, 0, .605), (.205, -.02, .480), (.262, -.065, .375), .43, .52, .640, .680, lx=.066); f, a = bobble(c, 1.0, .68, 'zib', 'zibdk')
    q, df, w, t, sv = cover(c, 'pyjama', .345, .645, (.150, .128), (.098, .080), .058, .056, cuff='pyjamadk', tris=1500, vox=.0115); c.add(q, w); patch_star(c, df, w, .0, .485, .050, 'mustard'); patch_star(c, df, w, -.105, .400, .020, 'pearl'); patch_star(c, df, w, .100, .405, .017, 'pearl'); neckband(c, .652, (.080, .070), .014, 'pyjamadk')
    [c.add(gb(.012, 'pearl', 6, 4, hull=.5).move(*p), w) for p in on(df, [(.0, .60), (.0, .565)])]; q, lf = trousers(c, 'pyjama', .405, .095, (.136, .116), .080, .064, tris=1000); split(q, lambda p: p[:, 2]-.120, 'pyjamadk'); W2 = two(c, .04); c.add(q, W2); [patch_star(c, lf, W2, x, zz, .019, 'pearl') for x, zz in ((.095, .285), (-.085, .235), (.075, .175), (-.098, .325))]
    [hand(c, s, .100, 'zib', tris=420) for s in 'LR']; slipper(c, 'slipper', 'bone', .20, .062); [c.add(gb(.026, 'pearl', 8, 5).move(c.pos('foot'+s)[0], -.085, .080), 'toe'+s) for s in 'LR']; c.meta = dict(height=1.28); c.save(OUT+'zib.glb')
def obb():
    """the size of a wardrobe, the manner of a cushion"""
    c = Char('obb'); human(c, .60, .345, .11, (.310, .0, 1.300), (.470, -.02, 1.040), (.515, -.12, .810), .78, 1.02, 1.42, 1.50, lx=.150); k = 1.12; a = At(k, 1.50); L_ = U(.09, ell((0, 0, .200), (.232, .205, .190)), ell((0, -.045, .075), (.268, .205, .110)), cap((0, .02, -.12), (0, 0, .02), .150, .180), mir(ell((.235, .02, .235), (.045, .034, .052)))); f = a.f(L_)
    h = skin(f, a.to(-.42, -.34, -.22), a.to(.42, .32, .48), .0150*k, 2300, 'obb'); b = split(h, lambda P: (lambda p: np.linalg.norm((p-V(0, -.17, .030))/V(.215, .16, .105), axis=1)-1)((P-a.n)/k), 'obbbelly'); c.add(h, nw(c, 1.42, 1.56))
    for g in (1, -1): c.bone('spikes' if False else ('ant1L' if g > 0 else 'ant1R'), 'head', a.to(g*.105, 0, .355)); c.add(lathe([(.046, 0), (.050, .030), (.040, .070), (.016, .092)], ['obbdk', 'obbdk', 'pearl'], 12, smooth=70, ink=180).scale(k).rot('y', g*17).move(*a.to(g*.105, 0, .350)), 'ant1L' if g > 0 else 'ant1R')
    for g in (1, -1): c.eye('head', tuple(a.to(g*.092, -.150, .262)), a.r(.055, .064, .050), yaw=g*14, pupil=.42, lid='obb', head=f, rest=.14, brow='obbdk')
    c.mouth_on(f, 'head', tuple(a.to(0, 0, .085)), .235*k, .1*k)
    q, df, w, t, sv = cover(c, 'navyshirt', .600, 1.43, (.335, .285), (.255, .190), .108, .100, far=.36, belly=(ell((0, -.055, .93), (.372, .355, .33)),), tris=3000, vox=.0165, k=.05); b = apron(c, q, df, t, sv, w, 'apron', 1.23, .600, .150, .330, 1.16); c.add(q, w); [c.add(seam(df, e, .0065), w) for e in chainup(b)]
    pk = [(-.13, .98), (-.115, .82), (.115, .82), (.13, .98)]; c.add(seam(df, on(df, np.concatenate([np.linspace(pk[i], pk[(i+1) % 4], 9) for i in range(4)]), -1.), .0065), w); [c.add(cyl(.013, .13, k_, 6).rot('y', r_).move(*(on(df, [(x, .985)], -1.)[0]+V(0, -.010, -.01))), w) for x, r_, k_ in ((-.05, -9, 'wood'), (.03, 5, 'coral'))]
    for g in (1, -1): c.add(seam(df, [(g*(.150-.03*u), -.8, 1.225+.185*u) for u in np.linspace(0, 1, 8)], .016, c='apron'), w)
    for (x, z_, r) in ((.19, .74, .030), (.225, .79, .017), (.16, .70, .013)): o = circ(r*.6, 9)*V(1.25, .9)+V(x, z_); c.add(seam(df, on(df, np.vstack([o, o[:1]]), -1.), r*.62, .002, c='rugsun'), w)   # yesterday's soup
    for g, sd in ((1, 'L'), (-1, 'R')):
        E, H = c.pos('foreL')*V(g, 1, 1), c.pos('handL')*V(g, 1, 1); d = (H-E)/np.linalg.norm(H-E); u = np.cross(d, V(0, 1, 0)); u /= np.linalg.norm(u); v = np.cross(d, u); m = E+(H-E)*.40; c.add(fix_out(sweep(np.array([m+u*math.cos(a_)*.098+v*math.sin(a_)*.098 for a_ in np.arange(16)/16*TAU]), circ(.026, 6), 'navyshirtdk', closed=True, smooth=80, ink=180)), 'fore'+sd)
    q, lf = trousers(c, 'slacksdad', .70, .125, (.300, .265), .150, .105, tris=1100, vox=.015); c.add(q, two(c, .06)); arms(c, .074, 'obb', .5); [hand(c, s, .175, 'obb', d=(0, -.55, -.7), tris=520) for s in 'LR']; [shoe(c, s, L=.34, W=.100, h=.034, upper='rust', patch=None, sole='bonedk', top=.120, tris=420, laces=None, tread=False) for s in 'LR']; c.meta = dict(height=2.05); c.save(OUT+'obb.glb')

# ------------------------------------------------------------------ the sofa in the lobby
def vesper():
    """fifteen, and the reigning champion"""
    c = Char('vesper'); human(c, .60, .345, .105, (.118, 0, .975), (.232, -.01, .800), (.300, -.06, .650), .68, .84, 1.010, 1.045, lx=.066); f, a = frilled(c, 1.0, 1.045, 'frill', 'frilldk', 'frilltip')
    q, df, w, t, sv = cover(c, 'maroon', .600, 1.010, (.150, .130), (.105, .086), .064, .058, cuff='maroondk', tris=1900); hem = split(q, lambda p: np.where(t(p) < sv(p), p[:, 2]-.640, 1.), 'maroondk'); c.add(q, w); neckband(c, 1.018, (.098, .092), .030, 'maroondk'); pk = [(-.085, .735), (-.055, .665), (.055, .665), (.085, .735)]; c.add(seam(df, on(df, np.concatenate([np.linspace(pk[i], pk[i+1], 6) for i in range(3)])), .0055), w); [c.add(tube(on(df, [(g*.030, z_) for z_ in np.linspace(.985, .895, 5)])+V(0, -.006, 0), .0065, 'string', 5, hull=.5), w) for g in (1, -1)]
    patch_star(c, df, w, 0, .835, .038, 'frilltip'); shorts(c, 'khaki', .665, .400, (.130, .112), .086, .086, .070); legs(c, .031, 'frill', .48, sock='pearl'); [hand(c, s, .108, 'frill', tris=440) for s in 'LR']; [shoe(c, s, L=.26, W=.074, upper='shoew', patch='frilldk', top=.150, tris=460) for s in 'LR']; c.meta = dict(height=1.55); c.save(OUT+'vesper.glb')
def tam():
    """has never once won, and has never once minded"""
    c = Char('tam'); human(c, .62, .355, .105, (.120, 0, 1.005), (.262, -.01, .860), (.372, -.05, .725), .70, .86, 1.045, 1.080, lx=.070); f, a = fronded(c, 1.02, 1.08, 'fern2', 'fern2dk', 'frond', 'frondlt')
    arms(c, .034, 'fern2', .30); f2, w2 = tee(c, 'milk', 'rust', .640, 1.045, (.150, .128), (.098, .080), .62, .056, tris=1700); o = circ(.050, 16); c.add(seam(f2, [(x, -.4, .86+z_) for x, z_ in np.vstack([o, o[:1]])], .013, c='rust'), w2); c.add(seam(f2, [(x, -.4, .86+x*.35) for x in np.linspace(-.080, .080, 8)], .010, .004, c='mustard'), w2)
    q, lf = trousers(c, 'cargo', .690, .150, (.128, .110), .092, .070, tris=1200); split(q, lambda p: p[:, 2]-.185, 'cargodk'); W2 = two(c); c.add(q, W2)
    for g in (1, -1): c.add(rbox_(.030, .082, .10, 'cargodk').move(g*.166, -.005, .440), 'leg'+('L' if g > 0 else 'R'))
    [hand(c, s, .108, 'fern2', tris=440) for s in 'LR']; [shoe(c, s, L=.27, W=.076, upper='doorpurple', patch='rust', top=.155, tris=460) for s in 'LR']; c.meta = dict(height=1.70); c.save(OUT+'tam.glb')
def rbox_(x, y, z, col): return box(x, y, z, col)

# ------------------------------------------------------------------ out on the bridge
def lune():
    """watches the ships come in, most nights"""
    c = Char('lune'); human(c, .80, .465, .105, (.120, 0, 1.225), (.222, .0, 1.010), (.292, -.04, .815), .90, 1.06, 1.290, 1.345, lx=.068); f, a = frilled(c, 1.02, 1.345, 'frill2', 'frill2dk', 'frilltip', 'bun', rest=.12)
    q, df, w, t, sv = cover(c, 'milk', .470, 1.265, (.215, .190), (.102, .084), .056, .054, far=.40, belly=(ell((0, -.02, 1.10), (.125, .100, .080)),), tris=2500, vox=.0130, mid=.92, keep=0.); b = split(q, lambda p: np.where(t(p) < sv(p), np.maximum(p[:, 1]+.012, np.maximum(np.abs(p[:, 0])-(.078+.11*sm(1.0, .70, p[:, 2])), np.maximum(p[:, 2]-1.16, .54-p[:, 2]))), 1.), 'rust'); c.add(q, w); [c.add(seam(df, e, .0055), w) for e in chainup(b)]
    pk = [(-.075, .80), (-.065, .69), (.065, .69), (.075, .80)]; c.add(seam(df, on(df, np.concatenate([np.linspace(pk[i], pk[(i+1) % 4], 7) for i in range(4)])), .0055), w); [c.add(seam(df, [(g*(.074-.012*u), -.6, 1.155+.095*u) for u in np.linspace(0, 1, 5)], .012, c='rust'), w) for g in (1, -1)]
    c.add(sweep(np.column_stack([circ(1, 20)*V(.132, .116), np.full(20, .955)]), rrect(.012, .036, .004, 1), 'rustdk', closed=True, smooth=60, ink=180), 'spine'); arms(c, .029, 'frill2', .30); [hand(c, s, .108, 'frill2', tris=440) for s in 'LR']; legs(c, .029, 'frill2', .60, sock='rust'); [shoe(c, s, L=.25, W=.066, h=.038, upper='plum', patch=None, top=.120, tris=360, laces=None, tread=False) for s in 'LR']; c.meta = dict(height=1.85); c.save(OUT+'lune.glb')
def dot():
    """knows the name of every ship. made up most of them"""
    c = Char('dot'); human(c, .275, .165, .070, (.095, 0, .475), (.172, -.02, .375), (.222, -.065, .285), .33, .405, .505, .540, lx=.058); f, a = frilled(c, .86, .54, 'frill3', 'frill3dk', 'frilltip', 'sprout', mouth=.18)
    arms(c, .027, 'frill3', .30); f2, w2 = tee(c, 'yellow', 'doororange', .285, .500, (.115, .098), (.078, .066), .60, .040, tris=1100, hem=None); [c.add(seam(f2, on(f2, [(x, z_) for x in np.linspace(-.10, .10, 9)]), .0085, .003, c='milk'), w2) for z_ in (.375,)]; shorts(c, 'navyshirt', .325, .145, (.104, .088), .066, .066, .058, tris=900); legs(c, .026, 'frill3', .20); [hand(c, s, .080, 'frill3', tris=340) for s in 'LR']; [shoe(c, s, L=.155, W=.048, h=.028, upper='milk', patch=None, top=.082, tris=300, laces=None) for s in 'LR']; c.meta = dict(height=.98); c.save(OUT+'dot.glb')

# ------------------------------------------------------------------ up at all hours
def colonel():
    """retired. from what, nobody has got to the end of the story. His uniform is in the wash"""
    c = Char('colonel'); human(c, .72, .415, .10, (.185, 0, 1.185), (.320, .0, .985), (.390, -.07, .790), .85, 1.01, 1.260, 1.325, lx=.098); a = At(1.0, 1.325); L_ = U(.06, ell((0, 0, .235), (.158, .158, .190)), ell((0, -.040, .115), (.150, .135, .095)), cap((0, .01, -.09), (0, 0, .08), .066, .082), mir(ell((.165, .025, .220), (.040, .022, .058)))); f = a.f(L_); c.add(skin(f, a.to(-.3, -.3, -.13), a.to(.3, .3, .46), .0120, 2100, 'colonel'), nw(c, 1.29, 1.39))
    for g in (1, -1): c.eye('head', tuple(a.to(g*.070, -.128, .272)), (.050, .054, .046), yaw=g*13, pupil=.38, lid='colonel', head=f, rest=.18, brow='whisker')
    c.add(gb(.050, 'coloneldk', 12, 9, sq=(1, 1.05, .86)).move(*a.to(0, -.196, .205)), 'head')
    for g in (1, -1):   # waxed, on principle, even now
        m = np.array([a.to(.006*g, -.178, .152), a.to(.070*g, -.196, .152), a.to(.140*g, -.176, .132), a.to(.205*g, -.140, .158), a.to(.215*g, -.130, .215)]); c.add(tube(crom(m, 4), .03, 'whisker', 9, rs=np.interp(np.linspace(0, 1, 17), [0, .25, .6, 1], [.022, .042, .030, .005]), smooth=80, ink=180), 'head')
    c.mouth_on(f, 'head', tuple(a.to(0, 0, .072)), .150, .08); c.bone('spikes', 'head', a.to(0, .03, .37)); hp = [lathe([(.150, 0), (.176, .035), (.172, .085)], 'towelc', 18, smooth=70, ink=180), lathe([(.150, .070), (.158, .120), (.128, .165)], 'towelstripe', 18, smooth=70, ink=180), lathe([(.112, .150), (.108, .200), (.055, .235), (.010, .240)], 'towelc', 16, smooth=70, ink=180)]
    for i, q in enumerate(hp): c.add(q.scale(1, .95, 1).rot('x', -12).move(*a.to(0, .022+.012*i, .340)), 'spikes')
    c.add(tube(bez([a.to(.06, .02, .575), a.to(.17, .06, .60), a.to(.21, .13, .48)], 7), .03, 'towelc', 8, rs=[.045, .048, .046, .044, .042, .038, .020], smooth=80, ink=180), 'spikes')
    A, E, H = c.pos('armL'), c.pos('foreL'), c.pos('handL'); t = U(.08, ell((0, -.015, 1.10), (.205, .150, .150)), ell((0, -.040, .90), (.205, .185, .17)), cone((0, 0, .66), (.180, .160), (.185, .165), .20, .02)); sl = lambda g: chain([A*V(.86*g, 1, 1), E*V(g, 1, 1), H*V(g, 1, 1)], [.062, .046, .040], .03); sv = U(0, sl(1), sl(-1)); df = U(.05, t, sv); w = bodyw(c, .76, .90, 1.05, fields=(t, sv)); q = skin(df, (-.52, -.32, .55), (.52, .26, 1.36), .0135, 2300, 'colonel'); c.add(q, w); c.add(seam(df, [(x, -.6, 1.045+.35*x*x) for x in np.linspace(-.12, .12, 10)], .0060, n=np.sin(np.linspace(.2, 2.94, 10))), w); c.add(gb(.012, 'coloneldk', 6, 4, hull=0, sq=(1, .4, 1)).move(*on(df, [(0, .845)])[0]), w)
    # the towel of a gentleman
    tw = U(.02, cone((0, -.005, .44), (.228, .205), (.196, .182), .37, .012)); q = skin(tw, (-.32, -.32, .34), (.32, .3, .90), .0125, 1100, 'towelc'); clip(q, lambda p: p[:, 2]-.460, 'ink'); [split(q, lambda p, z0=z0: p[:, 2]-z0, k_) for z0, k_ in ((.566, 'towelstripe'), (.538, 'towelc'), (.518, 'towelstripe'), (.490, 'towelc'))]; WT = lambda P: (lambda l: {'hips': 1-l, 'legL': l*sm(-.04, .04, P[:, 0]), 'legR': l*(1-sm(-.04, .04, P[:, 0]))})(sm(.74, .50, P[:, 2])*.55); c.add(q, WT); c.add(sweep(np.column_stack([circ(1, 22)*V(.205, .190)+V(0, -.005), np.full(22, .820)]), circ(.024, 7), 'towelc', closed=True, smooth=80, ink=180), 'hips')
    for i, x in enumerate((-.115, -.062, -.009)):   # you do not take off a medal for a spin cycle
        p = on(tw, [(x, .770)])[0]+V(0, -.006, 0); k_ = ('ribbon2', 'ribbon1', 'mustard')[i]; c.add(box(.036, .010, .052, k_).move(*(p+V(0, 0, -.020))).set(hull=.6), 'hips'); c.add((cyl(.023, .012, 'gold', 12) if i != 1 else loft([np.column_stack([star2(.031), np.full(10, z_)]) for z_ in (0, .012)], 'chromelt')).rot('x', 90).move(*(p+V(0, -.004, -.066))).set(hull=.6), 'hips')
    legs(c, .040, 'colonel', .52); [hand(c, s, .122, 'colonel', tris=460) for s in 'LR']; slipper(c, 'navyshirt', 'bonedk', .27, .080); c.meta = dict(height=1.95); c.save(OUT+'colonel.glb')
def fig():
    """the café never closes. neither, as far as anyone can tell, does Fig"""
    c = Char('fig'); human(c, .66, .385, .10, (.150, 0, 1.070), (.270, -.01, .890), (.330, -.09, .735), .77, .93, 1.130, 1.180, lx=.085); f, a = bobble(c, 1.02, 1.18, 'fig', 'figdk', eyes=2, balls='rust', tris=2100, mouth=.20)
    c.add(lathe([(.192, -.004), (.197, .018), (.176, .050), (.150, .052)], 'barista', 22, smooth=60, ink=180, caps=(False, False)).scale(1, .90, 1).rot('x', 9).move(*a.to(0, .004, .338)), 'head'); c.add(front([(-.13, 0), (.13, 0), (.10, .10), (-.10, .10)], -.006, .006, 'baristadk').rot('x', 72).move(*a.to(0, -.160, .372)), 'head')
    q, df, w, t, sv = cover(c, 'milk', .640, 1.100, (.195, .170), (.130, .104), .070, .066, far=.42, belly=(ell((0, -.030, .800), (.200, .185, .16)),), tris=2100, vox=.0135); b = apron(c, q, df, t, sv, w, 'barista', 1.02, .640, .085, .190, .98); c.add(q, w); [c.add(seam(df, e, .0055), w) for e in chainup(b)]; [c.add(seam(df, [(g*(.082-.012*u), -.6, 1.012+.080*u) for u in np.linspace(0, 1, 5)], .012, c='barista'), w) for g in (1, -1)]
    cu = [(-.034, .905), (-.026, .855), (.026, .855), (.034, .905)]; c.add(seam(df, on(df, np.concatenate([np.linspace(cu[i], cu[(i+1) % 4], 5) for i in range(4)])), .0075, .002, c='milk'), w); arms(c, .036, 'fig', .36); q, lf = trousers(c, 'slacks', .700, .130, (.178, .158), .110, .080, tris=1100); c.add(q, two(c)); [hand(c, s, .118, 'fig', tris=440) for s in 'LR']; [shoe(c, s, L=.27, W=.078, upper='baristadk', patch=None, top=.130, tris=380) for s in 'LR']; c.meta = dict(height=1.75); c.save(OUT+'fig.glb')
def wren():
    """has a parcel in every tube in the building and a theory about each of them"""
    c = Char('wren'); human(c, .78, .455, .105, (.135, 0, 1.195), (.245, -.01, .985), (.310, -.05, .795), .88, 1.04, 1.255, 1.305, lx=.074); f, a = fronded(c, 1.0, 1.305, 'fern3', 'fern3dk', 'frond3', 'petallt', n=4, up=.8, rest=.10)
    q, df, w, t, sv = cover(c, 'plumcoat', .520, 1.235, (.205, .185), (.115, .094), .066, .066, cuff='plumcoatdk', tris=2500, vox=.0130, mid=.92); b = split(q, lambda p: np.where(t(p) < sv(p), np.maximum(p[:, 1]+.01, np.abs(p[:, 0])-(.030+.050*sm(1.0, 1.22, p[:, 2])+.055*sm(.80, .52, p[:, 2]))), 1.), 'milk'); c.add(q, w); [c.add(seam(df, e, .0060), w) for e in chainup(b)]; neckband(c, 1.235, (.092, .084), .026, 'plumcoatdk'); [c.add(gb(.015, 'gold', 7, 5, hull=.6).move(*on(df, [(-.062, z_)])[0]), w) for z_ in (.99, .89, .79)]
    legs(c, .031, 'plumcoatdk', .60); [shoe(c, s, L=.26, W=.070, h=.040, upper='wood', patch=None, top=.150, tris=360, laces=None) for s in 'LR']; [hand(c, s, .110, 'fern3', tris=440) for s in 'LR']
    st = [(.085, -.090, 1.205), (.0, -.165, 1.05), (-.130, -.165, .860), (-.215, -.02, .760)]; strap(c, df, st, .036, .010, 'satchel', w, 18); strap(c, df, [(.085, .070, 1.215), (.0, .120, 1.08), (-.120, .140, .900), (-.215, .02, .765)], .036, .010, 'satchel', w, 18); c.add(rbox_(.075, .230, .190, 'satchel').move(-.262, -.01, .690), 'hips'); c.add(rbox_(.020, .235, .100, 'wooddk').move(-.300, -.01, .738), 'hips'); c.add(gb(.013, 'gold', 6, 5, hull=.5).move(-.314, -.01, .700), 'hips'); c.meta = dict(height=1.85); c.save(OUT+'wren.glb')
FOLK = dict(zib=zib, obb=obb, vesper=vesper, tam=tam, lune=lune, dot=dot, colonel=colonel, fig=fig, wren=wren)
if __name__ == '__main__':
    for n in (sys.argv[1:] or FOLK): FOLK[n]()
