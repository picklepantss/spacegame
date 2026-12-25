"""Presto, who delivers for Saturnino's: a jukebox in an awning, with a flat head because there is always something on it.
No legs, long arms, white gloves, and a screen for a face. Also the melon, the spare shoe and other things that get away from people.
Run: python art/presto.py [name]"""
from early import *
import comedy
from kit import ball as gball
from scene import flat

def presto():
    c = Char('presto'); g_ = lambda q: q.set(line=0)
    for n, p, q in [('hips', None, (0, 0, .50)), ('spine', 'hips', (0, 0, .60)), ('chest', 'spine', (0, 0, .74)), ('neck', 'chest', (0, 0, .915)), ('head', 'neck', (0, 0, .985)), ('tray', 'head', (0, 0, 1.302)), ('skirt', 'hips', (0, 0, .56)), ('ant1', 'head', (.235, .03, 1.22)), ('ant2', 'ant1', (.262, .03, 1.36))]: c.bone(n, p, q)
    for s, g in (('L', 1), ('R', -1)):
        for n, p, q in [('arm', 'chest', (.225, 0, .800)), ('fore', 'arm', (.405, .02, .575)), ('hand', 'fore', (.415, -.06, .300))]: c.bone(n+s, p if p == 'chest' else p+s, (q[0]*g, q[1], q[2]))
    # the skirt is a yard of the shop's own awning, and it lifts when he hurries
    n = 40; a = np.arange(n)/n*TAU; R = lambda r, z, w=0.: np.column_stack([np.cos(a)*r, np.sin(a)*r, z+w*np.abs(np.cos(a*5))])
    sk = loft([R(.318, .300, .030), R(.322, .318, .024), R(.292, .400), R(.236, .520), R(.215, .570)], 'prestowh', smooth=50, ink=180, caps=(False, False)); an = np.arctan2(sk.cen()[:, 1], sk.cen()[:, 0]); sk.paint('presto', ((an/TAU*10+.25) % 1) < .5); c.add(g_(sk), 'skirt')
    c.add(g_(loft([R(.300, .312, .030), R(.200, .54)], 'prestodk', smooth=50, ink=180, caps=(False, False)).flip().set(hull=0)), 'skirt'); [c.add(sweep(np.column_stack([np.cos(a)*r, np.sin(a)*r, np.full(n, z)]), circ(.011, 5), k, closed=True, smooth=80, ink=180), 'skirt') for r, z, k in ((.219, .568, 'gold'),)]
    c.add(g_(lathe([(.10, .325), (.17, .36), (.19, .44), (.16, .52)], ['chromedk', 'chrome', 'chrome'], 20, smooth=50, ink=180)), 'hips'); c.add(g_(torus(.135, .022, 'neonteal', 20, 6, glow=1, hull=.3).move(0, 0, .335)), 'hips'); c.add(g_(torus(.070, .016, 'neonteal', 16, 5, glow=1, hull=0).move(0, 0, .322)), 'hips')
    # body
    bf = U(.04, cone((0, 0, .54), (.205, .190), (.232, .205), .12, .03), cone((0, 0, .66), (.232, .205), (.178, .160), .21, .04)); w = lambda P: (lambda u, v: {'hips': 1-u, 'spine': u*(1-v), 'chest': u*v})(sm(.55, .63, P[:, 2]), sm(.67, .77, P[:, 2]))
    b = skin(bf, (-.32, -.32, .48), (.32, .32, .95), .0115, 1700, 'presto'); fr = lambda p: np.where(p[:, 1] < 0, np.hypot((p[:, 0])/.150, (p[:, 2]-.705)/.150)-1, 1.); e = split(b, fr, 'prestowh'); c.add(b, w); [c.add(seam(bf, q, .0065), w) for q in chainup(e)]
    lg = [q.rot('x', 90) for q in comedy.logo(0, .86)]; P0 = project(bf, V(0, -.6, .705)[None], (0, 1, 0))[0]; nn = grad(bf, P0[None])[0]; [c.add(q.rot('x', math.degrees(math.asin(-nn[2]))).move(0, P0[1]-.007, .705), w) for q in lg]
    for i in range(3): c.add(seam(bf, [(x, .5, .80-.036*i) for x in np.linspace(-.075, .075, 7)], .010), w)
    c.add(g_(gball(.030, 'neonamber', 9, 6, glow=1, hull=.6).move(.0, .222, .625)), 'spine'); [c.add(g_(bevel(front(np.array([(.17, .60), (.31, .52), (.335, .60), (.27, .70), (.19, .74)]), -.012, .012, 'prestodk'), .006).rot('z', 90).rot('z', 26*s).move(0, 0, 0)), 'spine') for s in (-1, 1)]
    # neck like a concertina
    c.add(tube([(0, 0, .85), (0, 0, 1.0)], .060, 'chromedk', 12, smooth=60, ink=180), {'neck': 1} if False else 'neck'); [c.add(g_(torus(.066, .016, 'chrome', 16, 5, hull=.6).move(0, 0, z)), 'neck') for z in (.885, .917, .949)]
    # head: a bread bin with feelings
    hf = U(.02, rbox((0, .0, 1.125), (.235, .150, .118), .085), ell((0, -.05, 1.105), (.215, .135, .100))); h = skin(hf, (-.33, -.3, .95), (.33, .28, 1.30), .0115, 1900, 'prestowh')
    vf = lambda p: np.where(p[:, 1] < 0, (np.abs(p[:, 0]/.206)**3.6+np.abs((p[:, 2]-1.122)/.100)**3.6)**(1/3.6)-1, 1.); e = split(h, vf, 'prestoscr'); c.add(h, 'head'); [c.add(seam(hf, q, .013, c='chrome'), 'head') for q in chainup(e)]; [c.add(seam(hf, q*V(1, 1, 1), .0045, .010), 'head') for q in ()]
    c.mouth_on(hf, 'head', (0, 0, 1.122), .420, .21, (0, 1, 0), n=(29, 15), lift=.0035, grow=1, tall=.5)
    for s in (-1, 1): c.add(g_(cyl(.066, .034, 'presto', 16, bev=.010).rot('y', 90*s).move(s*.232, .01, 1.125)), 'head'); c.add(g_(cyl(.030, .020, 'gold', 12).rot('y', 90*s).move(s*.262, .01, 1.125)), 'head')
    # the hat is the tray. The tray is the hat
    p = rrect(.60, .54, .10, 4); c.add(g_(loft([ring(p*(.62, .60), 1.225), ring(p*(.90, .90), 1.252), ring(p, 1.268), ring(p, 1.300), ring(p*.955, 1.300), ring(p*.955, 1.284)], ['presto', 'presto', 'prestowh', 'prestowh', 'prestodk'], smooth=30, ink=30)), 'head')
    A_ = np.radians(np.linspace(-70, 70, 15)); pk = [np.column_stack([np.sin(A_)*(.215+k*.030), -.150-np.cos(A_)*(.055+k*.095), 1.238-.006*k**2-.30*(np.sin(A_)*.24)**2*k]) for k in (0, .5, 1.)]; T = lambda dz: [q+V(0, 0, dz) for q in pk]; rows = T(.009)+[pk[-1]+V(0, -.006, 0)]+T(-.009)[::-1]; tr = []
    for x, y in zip(rows, rows[1:]): tr += [np.stack([x[:-1], y[1:], y[:-1]], 1), np.stack([x[:-1], x[1:], y[1:]], 1)]
    c.add(fix_out(Soup(np.concatenate(tr), 'prestodk', smooth=50, ink=180)), 'head')
    c.add(tube([(.235, .03, 1.20), (.262, .03, 1.36)], .010, 'chrome', 6, hull=.6), 'ant1'); c.add(tube([(.262, .03, 1.36), (.268, .03, 1.44)], .009, 'chrome', 6, hull=.6), 'ant2'); c.add(g_(gball(.034, 'neonamber', 10, 7, glow=1, hull=.8).move(.268, .03, 1.46)), 'ant2')
    # arms: hose, and gloves he is very careful with
    for s, g in (('L', 1), ('R', -1)):
        A, E, H = (c.pos(k+s) for k in ('arm', 'fore', 'hand')); ww = armw(c, s, .05); c.add(tube(crom([A, A+(E-A)*.55, E, (E+H)/2, H], 4), .033, 'chromedk', 9, smooth=80, ink=180), ww)
        for q in (.22, .48, .74): c.add(tube([A+(E-A)*(q-.03), A+(E-A)*(q+.03)], .041, 'chrome', 10, smooth=60, ink=180), 'arm'+s); c.add(tube([E+(H-E)*(q-.03), E+(H-E)*(q+.03)], .041, 'chrome', 10, smooth=60, ink=180), 'fore'+s)
        c.add(g_(gball(.060, 'presto', 12, 8).move(*(A-V(.012*g, 0, 0)))), 'chest'); d = (H-E)/np.linalg.norm(H-E); c.add(tube([H-d*.052, H-d*.006], .058, 'glove', 12, smooth=60, ink=60, rs=[.050, .062]), 'fore'+s); hand(c, s, .158, 'glove', tris=700)
    c.meta = dict(height=1.30, legless=1); c.save(OUT+'presto.glb')
def melon():
    """it was in the bag when he got home. It does not appear on the receipt"""
    c = Char('melon'); c.bone('hips', None, (0, 0, .115)); c.bone('ball', 'hips', (0, 0, .115)); f = ell((0, 0, .115), (.128, .122, .115)); s = skin(f, (-.2, -.2, -.05), (.2, .2, .3), .009, 1300, 'melon')
    for i in range(7): a0 = i/7*TAU; split(s, lambda p, a0=a0: np.where((p[:, 1]*math.cos(a0)+p[:, 0]*math.sin(a0)) > 0, np.abs(p[:, 1]*math.sin(a0)-p[:, 0]*math.cos(a0))-.006-.012*np.sqrt(np.maximum(1-((p[:, 2]-.115)/.12)**2, 0))-.003*np.sin(p[:, 2]*150+i), 1.), 'melondk')
    s.ink = 180; c.add(s, 'ball'); c.add(tube(bez([(0, .0, .225), (.004, .01, .255), (.030, .02, .272)], 5), .012, 'melondk', 7, rs=[.018, .013, .011, .010, .012], ink=180), 'ball'); c.add(gball(1, 'melonlt', 8, 6, sq=(.040, .018, .006), hull=.6).rot('y', -18).move(-.030, .012, .250), 'ball')
    for g in (1, -1): c.eye("ball", (g*.046, -.092, .136), (.044, .050, .036), yaw=g*18, pupil=.46, lid='melon', head=f)
    c.mouth_on(f, 'ball', (0, 0, .078), .080, .05); c.meta = dict(height=.24); c.save(OUT+'melon.glb')
def cloth(W, H, nx, ny, edge, col, spot=None):
    """something from a washing line: a two-sided sheet that stirs more towards the hem. edge(u, v) -> keep"""
    X, Z = np.meshgrid(np.linspace(-W/2, W/2, nx), np.linspace(0, -H, ny)); Y = .030*np.sin(X*9+Z*4)+.015*np.sin(X*21); P = np.stack([X, Y, Z], -1); T = []; K = []
    for j in range(ny-1):
        for i in range(nx-1):
            if not edge((i+.5)/(nx-1), (j+.5)/(ny-1)): continue
            a, b, d, e = P[j, i], P[j, i+1], P[j+1, i+1], P[j+1, i]; T += [[a, e, d], [a, d, b]]; K += [(i, j)]*2
    F = Soup(np.array(T), col, smooth=80, ink=180, hull=.7); B = Soup(np.array(T)[:, ::-1]+V(0, .006, 0), col, smooth=80, ink=180, hull=.7)
    if spot: m = np.array([spot(i, j) for i, j in K]); F.paint('coral', m); B.paint('coral', m)
    return [F, B]
def bloomers(): # four legs; there are a lot of Oorts
    return cloth(.80, .62, 33, 21, lambda u, v: v < .52 or (u*4 % 1) > .10 and (u*4 % 1) < .90, 'petal3', lambda i, j: (i//2+j//2) % 4 == 0 and (i//2) % 2 == 0)+[tube([(x, .030*math.sin(x*9)+.015*math.sin(x*21)+.003, 0) for x in np.linspace(-.40, .40, 19)], .012, 'bone', 6, hull=.6)]
def pie(k=0): # one box; the tower is a crowd of these
    W2, Hh = .57, .083; q = [bevel(box(W2, W2, Hh, 'bone' if k == 0 else 'offwhite'), .010), box(W2+.004, W2+.004, .006, 'bonedk', hull=0, line=0).move(0, 0, Hh*.66)]
    for a in range(4): q += [box(W2*.40, .008, .036, 'doorred', hull=0, line=0).move(0, -W2/2-.002, .016).rot('z', a*90)]
    return q+list(comedy.logo(Hh+.001))
def toast(): o = rrect(.115, .105, .028, 3); return [bevel(front(o+V(0, .055), -.010, .010, 'toast', smooth=40, ink=60), .003), front((o*.84)+V(0, .055), -.0125, .0125, 'toastin', hull=0, line=0), front(np.array([(.030, .085), (.075, .080), (.075, .125), (.040, .125)]), -.02, .02, 'ink', hull=0) if False else None]
def spare(): # the other shoe
    c = Char('x'); c.bone('hips', None, (0, 0, .5)); c.bone('legL', 'hips', (0, 0, .4)); c.bone('shinL', 'legL', (0, 0, .25)); c.bone('footL', 'shinL', (0, .015, .10)); sneaker(c, 'L', x=0.); return [p for p, _ in c.parts]
def can(): return [cyl(.034, .115, 'aqua', 12, bev=.006), cyl(.0345, .03, 'mustard', 12, hull=0).move(0, 0, .045), cyl(.028, .004, 'chrome', 12, hull=0).move(0, 0, .115)]
def chalk(): return [cyl(.012, .07, 'petallt', 7)]
def flyer(): return [box(.15, .004, .20, 'paper').move(0, 0, -.1), box(.11, .006, .03, 'doorred', hull=0, line=0).move(0, 0, -.045), box(.11, .006, .012, 'greydk', hull=0, line=0).move(0, 0, -.09), box(.09, .006, .012, 'greydk', hull=0, line=0).move(-.01, 0, -.12)]
ODDS = dict(pie0=pie, pie1=lambda: pie(1), toast=toast, spare=spare, bloomers=bloomers, can=can, chalk=chalk, flyer=flyer)
def odds():
    G = GLB()
    for n, f in ODDS.items():
        m = Model(); m.add(*[q for q in flat(f()) if q is not None]); m.build(9); kit.bvh_of(m.P); u, nn, iv = uniq(m.P, m.N); m.AO = np.clip(par(kit._ao_job, u, nn, 14, .3, chunks=8)[iv], .5, 1).reshape(-1, 3)
        if n == 'bloomers': m.F[..., 1] = np.clip(-m.P[..., 2]/.62, 0, 1)*1.0
        G.add(n, m)
    G.save(OUT+'odds.glb')
if __name__ == '__main__':
    A3 = dict(presto=presto, melon=melon, odds=odds)
    for n in (sys.argv[1:] or A3): A3[n]()
