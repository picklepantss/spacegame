"""The menu. Everything stands on z=0 and is a size bigger than it ought to be, because so are the people. None of it is quite food, and all of it is good."""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from npcs import *
from shell import crect
from garden import word, LETTERS
from shapely.geometry import Point, Polygon
gball = kit.ball
fl = lambda q: q.set(line=0)
def sector(r, a0, a1, n=5): a = np.radians(np.linspace(a0, a1, n)); return Polygon([(0, 0), *zip(np.cos(a)*r, np.sin(a)*r)])
def plate_(r=.150, c='satcream', rim='satred'): return [lathe([(r*.55, 0), (r*.62, .006), (r, .020), (r*.985, .025), (r*.60, .011), (.004, .011)], c, 18, smooth=30, ink=50), fl(torus(r*.90, .0035, rim, 22, 3, ink=180, hull=0)).move(0, 0, .0235)]
def disc(r, z, c, n=16, **k): return fl(cyl(r, .003, c, n, hull=0, **k)).move(0, 0, z)
def drips(r, z, c, n, L, seed=1):
    """what cheese does, given a minute"""
    g = np.random.default_rng(seed); o = []
    for i in range(n): a = TAU*(i+g.uniform(-.25, .25))/n; l = L*g.uniform(.4, 1.); o.append(tube([(math.cos(a)*r, math.sin(a)*r, z+.004), (math.cos(a)*(r+.008), math.sin(a)*(r+.008), z-l*.5), (math.cos(a)*(r+.006), math.sin(a)*(r+.006), z-l)], .0085, c, 5, rs=np.array([1.2, .9, 1.15])*.0085, smooth=70, ink=180, hull=.7))
    return o

# ------------------------------------------------------------------ in the middle of the table
def pan(): return [cyl(.255, .012, 'chrome', 20, bev=.004, smooth=30, ink=50).move(0, 0, .098), *[x for i in range(3) for a in [i*120+20] for x in (tube([(.10*math.cos(math.radians(a)), .10*math.sin(math.radians(a)), 0), (.15*math.cos(math.radians(a)), .15*math.sin(math.radians(a)), .098)], .008, 'satbrass', 5, ink=180),)], torus(.105, .007, 'satbrass', 16, 4, ink=180).move(0, 0, .010)]
def pizza(n=8, seed=3):
    """one of theirs. The first slice has always gone before it gets here"""
    q, g, z = pan(), np.random.default_rng(seed), .110
    for i in range(n):
        a0, a1 = i*45+1.2, i*45+43.8; q += [plate(sector(.205, a0, a1), z, z+.016, 'cheese', side='crust', ink=60), sweep(np.array([(.212*math.cos(t), .212*math.sin(t), z+.015) for t in np.radians(np.linspace(a0-.6, a1+.6, 5))]), circ(.021, 6), 'crust', smooth=70, ink=100)]
        for r, d in ((.145, .26), (.150, .72), (.075, .50)): t = math.radians(a0+(a1-a0)*(d+g.uniform(-.05, .05))); q.append(cyl(.024, .006, 'pep', 8, hull=0).move(r*math.cos(t), r*math.sin(t), z+.016).set(line=.6))
        t = math.radians(a0+g.uniform(12, 30)); q.append(fl(plate(Point(0, 0).buffer(.014, 3), 0, .004, 'leaf', hull=0).scale(1.7, 1, 1).rot('z', g.uniform(0, 180)).move(.112*math.cos(t), .112*math.sin(t), z+.016)))
    return q
def cake():
    """four storeys and a ring road"""
    q = [cyl(.27, .014, 'satbrass', 22, bev=.004, smooth=30, ink=50)]
    for r, h, z, c in ((.225, .115, .014, 'petallt'), (.160, .105, .129, 'satcream'), (.100, .090, .234, 'petallt')): q += [cyl(r, h, c, 22, bev=.014, smooth=30, ink=50).move(0, 0, z), *[gball(.017, 'satcream' if c != 'satcream' else 'satred', 6, 4, hull=.6).move(r*.97*math.cos(a), r*.97*math.sin(a), z+.010) for a in np.arange(int(r*62))*TAU/int(r*62)], *drips(r-.006, z+h-.006, 'satred' if c == 'satcream' else 'satcream', int(r*50), .045, int(r*100))]
    q += [gball(.058, 'cheese', 14, 9).move(0, 0, .372), torus(.095, .011, 'satred', 20, 4, ink=180).scale(1, 1, .5).rot('x', 18).move(0, 0, .372)]
    return q+[cyl(.0065, .075, 'satteallt' if i % 2 else 'satred', 6, ink=180).move(.130*math.cos(a), .130*math.sin(a), .234) for i, a in enumerate(np.arange(7)*TAU/7+.2)]
def flames(): return [fl(lathe([(.002, 0), (.011, .012), (.008, .028), (.001, .046)], 'satglow', 6, glow=1, hull=.5, smooth=80, ink=180)).move(.130*math.cos(a), .130*math.sin(a), .312) for a in np.arange(7)*TAU/7+.2]
def bread(): return [lathe([(.075, 0), (.095, .045), (.087, .045), (.07, .012), (.004, .012)], 'wood', 12, smooth=30, ink=40), *[tube([(x*.5, y*.5, .02), (x, y, .20)], .0125, 'crust', 6, smooth=80, ink=180) for x, y in ((.05, .03), (-.045, .05), (.01, -.06), (-.05, -.035), (.075, -.02), (-.005, .02))]]
def jug(c='petal2'): return [lathe([(.060, 0), (.066, .006), (.078, .06), (.058, .135), (.060, .160)], c, 12, smooth=40, ink=60), disc(.055, .150, 'foam', 10), tube([(.058, 0, .135), (.115, 0, .12), (.110, 0, .055), (.074, 0, .040)], .0085, 'bone', 6, smooth=80, ink=180)]
def candle(): return [lathe([(.034, 0), (.042, .010), (.042, .055), (.036, .055), (.034, .012)], 'satred', 10, smooth=30, ink=50), cyl(.026, .040, 'satcream', 8, hull=0), fl(lathe([(.002, 0), (.012, .014), (.008, .032), (.001, .052)], 'satglow', 6, glow=1, hull=.5, smooth=80, ink=180)).move(0, 0, .042)]

# ------------------------------------------------------------------ the specials
def bites(P, L):
    """what's left of a shape, once somebody's been at it from these places"""
    for x, y, r in L: P = P.difference(Point(x, y).buffer(r, 5))
    return P
def margherita(part=0):
    """the Upside-Down Margherita. Don't turn it over. It knows"""
    B = [[], [(-.11, -.10, .060), (-.03, -.135, .052), (-.145, -.02, .050)], [(-.11, -.10, .085), (.00, -.13, .075), (-.13, .01, .075), (-.09, .10, .062), (.09, -.10, .050)]][part]; arc = lambda t: not any(math.hypot(.130*math.cos(t)-x, .130*math.sin(t)-y) < r for x, y, r in B)
    z = .150; q = plate_(.165)+[disc(.055, .013, 'cheese', 12), plate(bites(Point(0, 0).buffer(.128, 7), B), z, z+.014, 'crust', side='toastin' if B else 'crust', ink=60), fl(plate(bites(Point(0, 0).buffer(.116, 7), B), z-.006, z, 'cheese', bottom=True, hull=0))]
    if not B: q.append(sweep(np.array([(.130*math.cos(t), .130*math.sin(t), z+.006) for t in np.arange(19)*TAU/18]), circ(.019, 6), 'crust', smooth=70, ink=120))
    else:
        T = np.linspace(-1.2, TAU-1.2, 73); run = []
        for t in [*T, None]:
            if t is not None and arc(t): run.append(t); continue
            if len(run) > 3: q.append(sweep(np.array([(.130*math.cos(a), .130*math.sin(a), z+.006) for a in run[::3]+[run[-1]]]), circ(.019, 6), 'crust', smooth=70, ink=120))
            run = []
    for x, y, a, b in ((.03, .02, .02, .01), (-.045, .03, -.018, .02), (.00, -.05, .006, -.024), (.06, -.035, .03, -.012), (-.07, -.03, -.03, -.014)): q.append(tube([(x, y, z), ((x+a)/2, (y+b)/2, z*.52), (a, b, .014)], .006, 'cheese', 5, rs=np.array([1.9, .7, 1.8])*.006, smooth=80, ink=180, hull=.6))
    q += [cyl(.026, .007, 'red', 9, hull=.6).move(x, y, z-.016) for x, y in ((.08, .03), (-.055, .065), (-.065, -.055), (.045, -.085))]
    return q+[gball(1, 'leaf', 7, 4, sq=(.026, .014, .004), hull=.6).rot(ax, d).move(x, y, zz) for ax, d, x, y, zz in (('y', 30, .03, .02, .200), ('x', -35, -.045, -.015, .232), ('y', -24, .012, -.045, .262))[:3-part]]
def melt(phase=0):
    """the Moon Melt: one moon, on toast. It's on the wane from the first bite"""
    d, k = ((.040, .092), (.022, .101), (.013, .108))[phase]; a = np.linspace((40, 52, 66)[phase], (320, 308, 294)[phase], 22); out_ = [(.115*math.cos(math.radians(t)), .115*math.sin(math.radians(t))) for t in a]; x0, y0 = out_[-1]; b0 = math.degrees(math.atan2(y0, x0-d)); b1 = math.degrees(math.atan2(-y0, x0-d)); b0 += 360 if b0 < b1 else 0; b = np.linspace(b0, b1, 16)[1:-1]; k = math.hypot(x0-d, y0); inn = [(d+k*math.cos(math.radians(t)), k*math.sin(math.radians(t))) for t in b]; M_ = np.array(out_+inn)
    t = (.20, .16, .115)[phase]; q = plate_(.165)+[bevel(box(t, .15, .030, 'toast'), .008).move((.20-t)/2, 0, .014), fl(box(t-.025, .125, .003, 'toastin', hull=0)).move((.20-t)/2, 0, .044), bevel(front(M_, -.034, .034, 'cheese', smooth=30, ink=60), .008).rot('y', -12).move(0, 0, .150)]
    q += [fl(cyl(r, .003, 'crust', 9, hull=0).rot('x', 90)).move(x, -.0355, .150+z) for x, z, r in ((-.075, .02, .016), (-.055, -.055, .012), (-.045, .072, .010), (.0, -.092, .011))[:4-phase*2]]
    return q+([gball(1, 'cheese', 10, 5, sq=(.095, .062, .010), hull=.6).move(0, 0, .046)]+drips(.060, .047, 'cheese', 5, .030, 5) if phase == 0 else [gball(1, 'cheese', 10, 5, sq=(.055, .055, .010), hull=.6).move((.20-t)/2, 0, .046)])
def soup(c='petal2', hr=.17):
    """the Soup of the Hour. It's quarter past tomato"""
    q = [lathe([(.060, 0), (.066, .008), (.128, .070), (.134, .078), (.126, .080), (.110, .066)], 'satteallt', 16, smooth=30, ink=50), disc(.118, .066, c, 16)]
    q += [fl(box(.026 if i % 3 == 0 else .013, .010, .009, 'toastin', hull=.5)).rot('z', i*30).move(.094*math.cos(i*TAU/12), .094*math.sin(i*TAU/12), .067) for i in range(12)]
    return q+[tube([(0, 0, .073), (.074*math.cos(a), .074*math.sin(a), .074)], .0065, 'crust', 5, ink=180, hull=.6) for a in (1.571,)]+[tube([(0, 0, .076), (.050*math.cos(hr), .050*math.sin(hr), .077)], .0075, 'crust', 5, ink=180, hull=.6), gball(.011, 'leaf', 6, 4, hull=.5).move(0, 0, .078)]
def wobbler(c='mint'):
    """one of three. Eat them in order of nervousness"""
    q = [lathe([(.040, 0), (.058, .012), (.060, .034), (.048, .062), (.026, .080), (.010, .088), (.012, .098), (.002, .104)], c, 13, smooth=70, ink=180)]
    for s in (1, -1): q += [fl(gball(1, 'foam', 8, 6, sq=(.016, .010, .019), hull=.6)).move(s*.021, -.050, .042), fl(gball(1, 'ink', 6, 4, sq=(.008, .006, .010), hull=0)).move(s*.020, -.059, .040)]
    return q+[tube([(-.010, -.0585, .020), (0, -.060, .017), (.010, -.0585, .020)], .0024, 'ink', 4, hull=0)]
def horizon():
    """the Event Horizon. Nobody has finished one, and nobody has ever said why"""
    R = [(.112, .185, 'satglow'), (.128, .172, 'ovenhot')]; q = plate_(.165, 'sattealdk', 'satbrass')+[tube([(0, 0, .01), (0, 0, .09)], .016, 'satbrass', 7, ink=180), gball(1, 'black', 16, 11, sq=(.108, .108, .092)).move(0, 0, .155)]
    ringd = lambda a, b, z0, z1, c, **k: plate(Point(0, 0).buffer(b, 9).difference(Point(0, 0).buffer(a, 7)), z0, z1, c, side=c, bottom=True, **k); disk = [ringd(.114, .215, -.006, .006, 'crust', ink=60), *[fl(ringd(a, b, z, z+.0012, c, glow=1, hull=0)) for (a, b, c), z in ((R[0], .006), (R[1], .0072))], *[fl(ringd(a, b, -z-.0012, -z, c, glow=1, hull=0)) for (a, b, c), z in ((R[0], .006), (R[1], .0072))]]
    q += [x.rot('x', 15).rot('y', -9).move(0, 0, .152) for x in disk]; g = np.random.default_rng(8)
    return q+[fl(gball(1, 'satcream', 5, 3, sq=(.007, .005, .0035), hull=0)).move(*(V(.082*math.cos(a)*s, .082*math.sin(a)*s, .152+.092*math.sqrt(max(.05, 1-(.76*s)**2))))) for a, s in zip(g.uniform(0, TAU, 13), g.uniform(.2, .95, 13))]
def comet(left=1.):
    """the Comet Float. Comes round every seventy-six years, or if you ask"""
    q = [lathe([(.046, 0), (.050, .008), (.016, .022), (.016, .038), (.040, .070), (.058, .215), (.061, .225)], 'glassblue', 13, smooth=40, ink=60), lathe([(.036, .072), (.036+.017*left, .072+.133*left), (.036+.017*left, .074+.133*left)], 'aqualt', 11, smooth=40, ink=180, hull=0)]
    if left < 1: return q+[disc(.036+.016*left, .075+.133*left, 'foam', 11), gball(1, 'satcream', 9, 5, sq=(.030, .026, .012), hull=.6).move(.004, 0, .078+.133*left), tube([(-.018, .012, .10), (-.052, .02, .330), (-.085, .025, .345)], .0062, 'satred', 5, ink=180)]
    q += [gball(.057, 'satcream', 13, 9).move(0, 0, .250), disc(.052, .214, 'foam', 11)]
    for i, (a, l, r) in enumerate(((0, .26, .024), (16, .19, .015), (-15, .20, .015), (4, .32, .008))): e = V(math.cos(math.radians(38+a))*l, math.sin(math.radians(a*2))*.05, math.sin(math.radians(38+a))*l); q.append(tube([(0, 0, .262), V(0, 0, .262)+e*.5+V(0, 0, .018), V(0, 0, .262)+e], r, ('aqualt', 'foam', 'foam', 'satglow')[i], 6, rs=np.array([1.6, .9, .08])*r, smooth=80, ink=180, hull=.7))
    return q+[gball(.0125, 'satred', 7, 5).move(-.022, -.02, .308), tube([(-.018, .012, .10), (-.052, .02, .330), (-.085, .025, .345)], .0062, 'satred', 5, ink=180)]
def lasagne(floors=13):
    """Nonna's Lasagne. All forty floors; the lift's in the ricotta"""
    q, z, g = plate_(.175), .012, np.random.default_rng(2); C = ['crust', 'cheese', 'satred', 'satcream']
    for i in range(floors):
        h, w = (.030, .027, .034, .024)[i % 4], .176-.0045*i; b = bevel(box(w*(1.05 if i % 4 == 1 else 1), w*.78*(1.05 if i % 4 == 1 else 1), h, C[i % 4], ink=40), .005).rot('z', g.uniform(-2.5, 2.5)).move(g.uniform(-.003, .003), 0, z); q.append(b)
        if i % 4 in (2, 0) and i > 0: q += [fl(box(.014, .004, h*.55, 'satglow', glow=1, hull=0)).move(x, -w*.39-.001, z+h*.22) for x in np.linspace(-w*.34, w*.34, 5) if g.random() < .78]+[fl(box(.004, .014, h*.55, 'satglow', glow=1, hull=0)).move(w*.5+.001, y, z+h*.22) for y in np.linspace(-w*.26, w*.26, 3) if g.random() < .7]
        z += h-.002
    q += drips(.060, z, 'cheese', 7, .055, 4)+[gball(1, 'cheese', 12, 5, sq=(.068, .054, .012)).move(0, 0, z), tube([(0, 0, z), (0, 0, z+.115)], .003, 'wood', 4), front(np.array([(0, .070), (.058, .092), (0, .114)])+V(0, z), -.002, .002, 'satred', hull=.6)]
    return q
CHIPS = ((0, 0), (.018, .008), (-.014, .016), (.006, -.020), (-.020, -.008), (.016, -.014), (.002, .022), (-.006, .004))
def chips(n=8):
    """Just Chips. There used to be more. There always used to be more"""
    return [lathe([(.040, 0), (.064, .110), (.058, .110), (.036, .006)], 'satcream', 12, smooth=30, ink=60), *[fl(front(np.array([(-.007, 0), (.007, 0), (.010, .108), (-.010, .108)]), -.0015, .0015, 'satred', hull=0)).rot('x', -12.5).move(0, -.0418, .001).rot('z', a) for a in range(0, 360, 45)], *[bevel(box(.015, .015, .105, 'fry', ink=40), .002).rot('x', x*900).rot('y', y*900).move(y*1.5, -x*1.5, .058) for x, y in CHIPS[1:1+n]]]
def chip(): return [bevel(box(.018, .018, .115, 'fry', ink=40), .002).move(0, 0, -.09)]
def spoon2():
    """not one of ours"""
    return [tube([(0, 0, .05), (0, -.004, -.10)], .0068, 'satbrass', 6, ink=180), torus(.017, .005, 'satbrass', 10, 4, ink=180).rot('x', 90).move(0, 0, .066), gball(.008, 'petal', 6, 4).move(0, 0, .066), gball(1, 'satbrass', 9, 6, sq=(.022, .009, .032)).move(0, -.004, -.124)]
def sundae(left=2):
    """the Big Bang Sundae. In the beginning there was cream"""
    q = [lathe([(.062, 0), (.068, .008), (.018, .024), (.018, .060), (.080, .110), (.118, .185), (.124, .195), (.116, .195)], 'glassblue', 16, smooth=40, ink=60), disc(.112, .180, 'foam', 16)]
    if left == 0: q[-1] = disc(.060, .100, 'petallt', 12); return q+[gball(1, 'petallt', 9, 5, sq=(.034, .028, .012), hull=.6).move(.01, 0, .104)]
    if left == 1: return q+[gball(1, c, 11, 7, sq=(r, r, r*.62)).move(x, y, z) for x, y, z, r, c in ((-.045, -.030, .186, .050, 'petallt'), (.050, .012, .184, .046, 'mint'))]+[front(np.array([(-.022, 0), (.022, 0), (.034, .13), (-.034, .13)]), -.004, .004, 'crust', ink=40).rot('y', 24).rot('x', -14).move(.050, .05, .20)]
    q += [gball(r, c, 13, 9).move(x, y, z) for x, y, z, r, c in ((-.052, -.030, .215, .054, 'petallt'), (.055, -.022, .212, .052, 'mint'), (0, .048, .218, .055, 'choc' if 'choc' in IDX else 'wood'), (0, -.004, .292, .056, 'satcream'))]
    q += [torus(.084, .008, 'satbrass', 20, 4, ink=180).scale(1, 1, .5).rot('x', 20).rot('y', 14).move(0, -.004, .294), gball(.017, 'red', 8, 6).move(.006, -.008, .358), front(np.array([(-.022, 0), (.022, 0), (.034, .13), (-.034, .13)]), -.004, .004, 'crust', ink=40).rot('y', 24).rot('x', -14).move(.050, .05, .24)]
    for a in range(0, 360, 45): q.append(fl(tube([(0, 0, .0), (.036*math.cos(math.radians(a)), 0, .036*math.sin(math.radians(a)))], .0032, 'satglow', 4, glow=1, hull=0)).move(-.050, .010, .415))
    return q+[tube([(-.050, .010, .24), (-.050, .010, .415)], .003, 'satbrass', 4, ink=180)]

def minute():
    """you did ask for one"""
    q = [cyl(.040, .010, 'wood', 10, bev=.003, smooth=30, ink=60), cyl(.040, .010, 'wood', 10, bev=.003, smooth=30, ink=60).move(0, 0, .112), lathe([(.026, .010), (.030, .030), (.006, .061), (.030, .092), (.026, .112)], 'glassblue', 10, smooth=50, ink=90), lathe([(.024, .0105), (.022, .024), (.002, .040)], 'satglow', 8, smooth=50, hull=0).set(line=0)]
    return q+[tube([(.034*math.cos(a), .034*math.sin(a), .008), (.034*math.cos(a), .034*math.sin(a), .114)], .0035, 'wood', 5, ink=180) for a in (.4, 2.5, 4.6)]

# ------------------------------------------------------------------ what's left, and what it came on
def plate1(): return plate_()
def crumbs(): return plate_()+[fl(gball(1, c, 5, 3, sq=(r, r*.8, r*.6), hull=.4)).move(x, y, .013) for x, y, r, c in ((.03, .02, .010, 'crust'), (-.04, .01, .007, 'crust'), (.01, -.05, .008, 'cheese'), (-.02, -.03, .005, 'pep'))]+[x.rot('x', 90).rot('z', 60).move(.05, .05, .030) for x in (tube([(0, 0, .03), (0, -.004, -.10)], .006, 'chrome', 5, ink=180), front(np.array([(-.014, -.10), (.014, -.10), (.013, -.165), (-.013, -.165)]), -.006, 0, 'chrome', hull=.6))]
def plates(n=9): g = np.random.default_rng(6); return [x.move(g0[0], g0[1], i*.0215) for i in range(n) for g0 in [g.uniform(-.010, .010, 2)] for x in [plate_()[0]]]
def cloche(): return [lathe([(.170, 0), (.172, .010), (.160, .014), (.150, .060), (.112, .112), (.055, .138), (.004, .142)], 'chrome', 20, smooth=50, ink=60), cyl(.010, .020, 'satbrass', 7).move(0, 0, .140), gball(.019, 'satbrass', 9, 6).move(0, 0, .172)]
def sign():
    """for the floor, which is wet, or was when it set off"""
    T_ = np.array([(-.21, 0), (.21, 0), (.155, .62), (-.155, .62)]); o = []
    for s in (0, 180): b = [bevel(front(T_, -.012, .010, 'mustard'), .008), *word('MIND', .070, 'ink', .008, .30, -.018)]; b[1:] = [fl(x).move(0, 0, .46) for x in b[1:]]; b += [fl(x).move(0, 0, .35) for x in word('THE', .055, 'ink', .007, .30, -.018)]; b += [fl(x).move(0, 0, .235) for x in word('FLOOR', .070, 'ink', .008, .28, -.018)]; b += [fl(tube([(-.12, -.018, .13), (-.06, -.018, .16), (0, -.018, .13), (.06, -.018, .10), (.12, -.018, .13)], .008, 'ink', 5, hull=0, smooth=80, ink=180))]; o += [x.rot('x', -13).move(0, -.145, 0).rot('z', s) for x in b]
    return o+[cyl(.012, .30, 'mustarddk', 6).rot('y', 90).move(-.15, 0, .60)]
def present(c='petal'): return [bevel(box(.21, .21, .17, c), .006), box(.216, .040, .174, 'satcream', hull=0, ink=60), box(.040, .216, .174, 'satcream', hull=0, ink=60), *[torus(.034, .010, 'satcream', 10, 4, ink=180).scale(1, .6, 1).rot('x', 90).rot('z', a).move(.03*math.cos(math.radians(a)), .03*math.sin(math.radians(a)), .196) for a in (35, 145)], gball(.015, 'satcream', 7, 5).move(0, 0, .182)]

# ------------------------------------------------------------------ in the hand
def pad(): return [bevel(box(.085, .012, .125, 'paper'), .002).move(0, .004, -.06), box(.087, .014, .022, 'satred').move(0, .004, .046), *[fl(box(w, .002, .004, 'ink', hull=0)).move(-.03+w/2, -.003, z) for w, z in ((.05, .03), (.042, .015), (.055, .0), (.03, -.015))]]
def pencil(): return [tube([(0, 0, .05), (0, -.004, -.085)], .0065, 'mustard', 6, ink=180), cyl(.0067, .012, 'coral', 6).move(0, 0, .046), lathe([(.001, 0), (.0066, .018)], 'toastin', 6, ink=180).move(0, -.004, -.103)]
def cloth(): return [front(np.array([(-.075, -.17), (.070, -.155), (.055, .0), (-.050, .008)]), -.007, .007, 'satcream', ink=40), front(np.array([(-.074, -.150), (.069, -.136), (.067, -.120), (-.072, -.134)]), -.009, .009, 'satred', hull=0)]
def spoon(): return [tube([(0, 0, .05), (0, -.004, -.10)], .0062, 'chrome', 5, ink=180), gball(1, 'chrome', 9, 6, sq=(.022, .009, .032)).move(0, -.004, -.125)]
def crayon(c='satred'): return [cyl(.0105, .085, c, 7).move(0, 0, -.06), lathe([(.002, 0), (.0100, .020)], c, 7, ink=180).move(0, 0, -.080), fl(cyl(.0108, .008, 'ink', 7, hull=0)).move(0, 0, -.045)]
def fizz(c='petal2', hot='satglow', kind=0):
    """what comes out of the organ. Happy, thinking, or one that bites"""
    q = [lathe([(.040, 0), (.046, .008), (.040, .020), (.036, .030), (.043, .100), (.056, .205), (.0555, .212)], c, 14, smooth=40, ink=60), disc(.054, .211, 'foam', 14), torus(.056, .0052, 'glassblue', 16, 4, ink=180).move(0, 0, .216), tube([(.016, .016, .10), (.034, .022, .300), (.062, .026, .322)], .0068, 'satred' if kind != 1 else 'satcream', 6, ink=180)]
    g = np.random.default_rng(3+kind)
    if kind == 0: q += [gball(r, 'foam', 9, 6).move(x, y, z) for x, y, z, r in ((-.024, -.010, .216, .024), (.006, -.028, .214, .020), (-.004, .020, .218, .022))]+[fl(gball(r, hot, 6, 4, hull=.5, glow=1)).move((.045+.012*z/.2)*math.cos(a), (.045+.012*z/.2)*math.sin(a), z) for a, z, r in zip(g.uniform(0, TAU, 9), g.uniform(.05, .19, 9), g.uniform(.004, .008, 9))]+[gball(r, hot, 7, 5, hull=.6, glow=1).move(x, y, z) for x, y, z, r in ((-.030, .01, .262, .010), (.004, -.02, .288, .007), (-.014, .004, .322, .0055))]
    if kind == 1:   # it's got something on its mind
        q += [fl(gball(1, 'satcream', 5, 3, sq=(r, r, r), hull=0, glow=1)).move((.0445+.012*z/.2)*math.cos(a), (.0445+.012*z/.2)*math.sin(a), z) for a, z, r in zip(g.uniform(0, TAU, 20), g.uniform(.03, .20, 20), g.choice([.0022, .003, .0045], 20))]+[gball(1, 'foam', 9, 6, sq=(.030, .024, .016)).move(-.012, -.004, .262), gball(1, 'foam', 8, 5, sq=(.018, .016, .012)).move(-.040, .004, .252), gball(1, 'foam', 7, 5, sq=(.012, .010, .008)).move(-.004, .002, .234)]
    if kind == 2:   # and it's looking at you
        for s in (1, -1): q += [gball(1, 'foam', 9, 6, sq=(.017, .012, .019), hull=.7).move(s*.020, -.048, .150), fl(gball(1, 'ink', 6, 4, sq=(.0075, .006, .0095), hull=0)).move(s*.017, -.0595, .147), fl(box(.030, .006, .0065, 'ink', hull=0)).rot('y', s*22).move(s*.021, -.056, .172)]
        q += [front(np.array([(x-.007, .212), (x+.007, .212), (x, .212+h)]), -.004, .004, 'foam', hull=.6, ink=180).move(0, -.053*math.cos(x/.053*.9), 0) for x, h in ((-.034, .016), (-.020, .022), (-.006, .024), (.008, .024), (.022, .021), (.035, .015))]
    return q
def cherry(): return [gball(.019, 'satred', 10, 7).move(-.030, -.034, .236), tube([(-.030, -.034, .252), (-.024, -.030, .275), (-.008, -.026, .292)], .0032, 'leafdk' if 'leafdk' in IDX else 'leaf', 4, ink=180), fl(gball(1, 'foam', 5, 3, sq=(.004, .003, .006), hull=0)).move(-.038, -.050, .242)]
def brolly():
    """indoors. She lets that go"""
    n = 8; q = []
    for i in range(n):
        a, b = i*TAU/n, (i+1)*TAU/n; c = 'satred' if i % 2 else 'satcream'; r = .066; P0 = V(0, 0, .034); A, B = V(r*math.cos(a), r*math.sin(a), 0), V(r*math.cos(b), r*math.sin(b), 0); t = V(0, 0, .0035); q.append(Soup(np.array([[P0, A, B], [P0-t*2, B-t, A-t], [A, A-t, B-t], [A, B-t, B]]), c, smooth=10, ink=40))
    q = [x.rot('y', -20).rot('x', 12).move(-.040, -.012, .300) for x in q]+[tube([(-.018, -.010, .140), (-.052, -.018, .345)], .0032, 'toastin', 4, ink=180), gball(.006, 'satbrass', 6, 4).move(-.0525, -.018, .347)]
    return q
def gherkin():
    """he panicked"""
    q = [lathe([(.004, -.062), (.018, -.052), (.0235, -.02), (.0225, .02), (.017, .050), (.004, .060)], 'lime', 9, smooth=80, ink=180)]+[gball(.0045, 'limedk', 5, 3, hull=.5).move(.0225*math.cos(a), .0225*math.sin(a), z) for a, z in ((.4, -.03), (2.0, -.015), (3.6, .005), (5.0, -.035), (1.2, .03), (4.2, .034), (2.9, -.04), (5.6, .012))]
    return [x.rot('y', 62).move(-.020, -.012, .252) for x in q]+[tube([(-.012, -.012, .16), (-.024, -.012, .300)], .0030, 'toastin', 4, ink=180)]
def flat_(q): return [x.rot('x', 90) for x in q]        # laid on its back, for putting down

DISHES = dict(fizz1=fizz, fizz2=lambda: fizz('glassblue2' if 'glassblue2' in IDX else 'satteallt', 'satcream', 1), fizz3=lambda: fizz('lime', 'satcream', 2), cherry=cherry, brolly=brolly, gherkin=gherkin, pizza=pizza, pizza5=lambda: pizza(5), pizza2=lambda: pizza(2, 4), pizza1=lambda: pizza(1, 4), pan=pan, cake=cake, flames=flames, bread=bread, jug=jug, candle=candle, margherita=margherita, margherita2=lambda: margherita(1), margherita3=lambda: margherita(2), melt=melt, melt2=lambda: melt(1), melt3=lambda: melt(2), soup=soup, soup2=lambda: soup('mint', 2.27), soup3=lambda: soup('aqua', 4.36), wobbler=wobbler, wobbler2=lambda: wobbler('petallt'), wobbler3=lambda: wobbler('cheese'), horizon=horizon, comet=comet, comet2=lambda: comet(.55), comet3=lambda: comet(.12), lasagne=lasagne, lasagne2=lambda: lasagne(9), lasagne3=lambda: lasagne(4), sundae2=lambda: sundae(1), sundae3=lambda: sundae(0), chips=chips, chips3=lambda: chips(3), chips1=lambda: chips(1), chips0=lambda: chips(0), chip=chip, spoon2=spoon2, minute=minute, strand=lambda: [tube([(0, 0, 0), (0, 0, 1)], .0075, 'cheese', 6, smooth=80, ink=180, hull=.7)], sundae=sundae, plate=plate1, crumbs=crumbs, plates=plates, cloche=cloche, sign=sign, present=present, pad=pad, pencil=pencil, cloth=cloth, spoon=spoon, crayon=crayon)
