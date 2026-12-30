"""The Perigee Cup: what people race, and what they race round.
Ham's kart is a crate and comes in pieces, because that's how he gets it. Everybody else's was something else before.
Forward is -y. Wheels are modelled about their own axle, which runs along x.
Run: python art/kart.py"""
from early import *
import comedy
from kit import ball as gball
from scene import flat, Grp

g_ = lambda q, **k: q.set(line=0, **k)
def shell(rows, c, n=6, **k):
    """a body: (y, width, bottom, top, corner[, x]) from the nose back"""
    R = []
    for r in rows: y, w, z0, z1, q = r[:5]; p = rrect(w, z1-z0, q, n); R.append(np.column_stack([p[:, 0], np.full(len(p), y), p[:, 1]+(z0+z1)/2]))
    return fix_out(loft(R[::-1], c, **{**dict(smooth=50, ink=48), **k}))
def star(r, t, c, **k): a = np.arange(10)/10*TAU+TAU/4; q = np.where(np.arange(10) % 2, .5, 1)*r; return front(np.column_stack([np.cos(a)*q, np.sin(a)*q]), -t/2, t/2, c, **k)
def pipe(p, r, c='chrome', n=10, **k): return tube(crom(p, 6), r, c, n, smooth=70, ink=180, **k)
def lampbulb(p, r=.03, c='bulbon'): return g_(gball(r, c, 9, 6, glow=1, hull=.5)).move(*p)
def axle(w, z=.0): return tube([(-w/2, 0, z), (w/2, 0, z)], .022, 'chromedk', 8, smooth=60)

# ------------------------------------------------------------------ wheels, all standing up, hub at the origin
def pram(r=.165, c='rustold'):
    q = [torus(r-.018, .020, 'ink', 26, 7, ry=.026, smooth=70, ink=180, hull=.8), torus(r-.040, .010, c, 24, 5, smooth=70, ink=180, hull=.4), cyl(.034, .07, c, 10, bev=.008).move(0, 0, -.035)]
    for i in range(8): a = i/8*TAU; q.append(g_(tube([(math.cos(a)*.03, math.sin(a)*.03, 0), (math.cos(a)*(r-.04), math.sin(a)*(r-.04), 0)], .006, 'chrome', 5, hull=.4)))
    return [x.rot('y', 90) for x in q]
def tyre(r=.225, w=.17, c='sealdk', dish='chromelt', mid='coral', band=None, glow=None):
    """a fat one. The dish is on both sides, so it doesn't matter which way round"""
    s = lathe([(r*.58, -w*.42), (r*.80, -w*.50), (r*.95, -w*.40), (r, -w*.18), (r, w*.18), (r*.95, w*.40), (r*.80, w*.50), (r*.58, w*.42)], c, 30, caps=(True, True), smooth=50, ink=60)
    q = [s]; n = 14
    for i in range(n): q.append(g_(box(.030, .020, w*.74, 'seal', hull=.3)).move(0, r-.006, -w*.37).rot('z', i*360/n))
    for g in (1, -1):
        d = [lathe([(r*.60, 0), (r*.62, .012), (r*.50, .020), (r*.30, .006), (r*.24, .034), (r*.10, .044)], [dish, dish, dish, mid, mid], 26, smooth=40, ink=50)]
        if band: d.append(g_(torus(r*.80, .010, band, 26, 5, hull=.2)).move(0, 0, w*.085))
        if glow: d.append(g_(torus(r*.40, .012, glow, 22, 6, glow=1, hull=.2)).move(0, 0, .016))
        for x in d: q.append((x.move(0, 0, w*.415) if g > 0 else x.move(0, 0, w*.415).rot('x', 180)))
    return [x.rot('y', 90) for x in q]

# ------------------------------------------------------------------ Ham's
W, L = .74, 1.30
def crate():
    """an orange crate, some of a bed, and the front of a toaster"""
    q = [bevel(box(.60, L+.10, .05, 'oldwood'), .01).move(0, 0, .20)]
    for y in (-.46, .44): q.append(bevel(box(.92, .10, .07, 'oldwooddk'), .012).move(0, y, .16))
    for s in (1, -1):
        for i, z in enumerate((.262, .392)): q.append(bevel(box(.030, L-.16, .112, ('plank', 'wood')[i], smooth=20), .010).move(s*W/2, .04, z).rot('z', (0, .6*s)[i]))
        for y in (-.50, .06, .64): q.append(bevel(box(.05, .05, .285, 'plankdk'), .008).move(s*(W/2-.03), y, .235))
    for i, z in enumerate((.262, .392)):
        q.append(bevel(box(W+.02, .030, .112, ('wood', 'plank')[i]), .010).move(0, .70, z).rot('x', 0))
    # the nose: a bread tin with ideas
    q += [shell([(-.86, .30, .235, .375, .06), (-.82, .42, .215, .42, .08), (-.66, .60, .205, .48, .09), (-.52, .69, .205, .505, .07)], 'coral'), shell([(-.875, .20, .270, .340, .034), (-.858, .23, .255, .355, .045)], 'chromelt')]
    q += [torus(.074, .014, 'chrome', 20, 6, smooth=70, ink=180).rot('x', 90).move(s*.185, -.80, .415) for s in (1, -1)]+[g_(gball(.066, 'bulbon', 14, 9, sq=(1, .55, 1), glow=1, hull=.3)).move(s*.185, -.806, .415) for s in (1, -1)]
    q += [bevel(cyl(.085, .10, 'chrome', 18, r2=.055), .006).rot('x', -90).move(s*.185, -.79, .415) for s in (1, -1)]
    q += [x.rot('x', -14).move(0, -.60, .486) for x in (star(.105, .012, 'mustard', hull=.4).rot('x', -90),)]
    # string, plasters, and one nail that has been hit by somebody with feelings about it
    for y in (-.30, .30): q.append(tube([(W/2+.022, y, .235), (W/2+.026, y+.02, .37), (W/2+.022, y-.01, .51)], .008, 'bone', 5, hull=.5))
    q += [g_(box(.004, .13, .036, 'salmon', hull=.2)).rot('x', 28).move(-(W/2+.018), .16, .43), g_(box(.004, .13, .036, 'salmon', hull=.2)).rot('x', -30).move(-(W/2+.0185), .18, .43)]
    q.append(bevel(box(.16, .05, .05, 'plankdk'), .01).move(0, .73, .44)); return q
def bucket(): return [cyl(.150, .22, 'aqua', 20, r2=.185, bev=.008), torus(.186, .012, 'aqualt', 22, 5).move(0, 0, .006), g_(torus(.176, .008, 'aquadk', 22, 5, hull=.3)).move(0, 0, .14)]
def bucketseat(): return [x.rot('x', 180).move(0, 0, .22) for x in bucket()]
def armchair():
    """wings, buttons, and a hundred years of somebody else's biscuits"""
    q = [shell([(-.24, .50, .02, .20, .07), (-.20, .54, .0, .215, .08), (.20, .54, .0, .20, .08)], 'cushion')]
    q.append(shell([(-.235, .40, .16, .27, .05), (-.215, .42, .15, .285, .06), (.10, .42, .15, .27, .06)], 'cushion', smooth=60))
    b = shell([(0, .50, .06, .72, .16), (.05, .58, .03, .80, .19), (.14, .56, .02, .80, .19), (.18, .48, .06, .74, .16)], 'cushion', n=8, smooth=60).rot('x', -9, (0, .1, .1)); q.append(b.move(0, .13, .05))
    for s in (1, -1):
        q.append(shell([(-.27, .10, .06, .385, .048), (-.25, .13, .04, .405, .06), (.20, .13, .04, .42, .06)], 'cushiondk').move(s*.255, 0, 0)); q.append(shell([(-.02, .07, .40, .70, .034), (.04, .10, .34, .78, .048), (.22, .10, .30, .80, .048)], 'cushion').move(s*.275, .03, 0).rot('z', -4*s))
        q.append(g_(cyl(.048, .012, 'mustard', 14, bev=.004)).rot('x', 90).move(s*.255, -.262, .345))
    q += [g_(gball(.018, 'mustard', 8, 5, hull=.4)).move(x, .085+(z-.4)*.16, z) for x, z in ((-.12, .50), (.12, .50), (0, .60), (-.12, .69), (.12, .69))]
    # and somebody crocheted it a hat
    q.append(shell([(.085, .30, .56, .80, .05), (.10, .34, .54, .885, .06), (.33, .34, .60, .885, .06)], 'bone', hull=.5)); q += [g_(gball(.024, k, 8, 5, hull=.4)).move(-.14+.056*i, .092, .565) for i, k in enumerate(('petal3', 'aqua', 'petal3', 'aqua', 'petal3', 'aqua'))]
    return q
def rope(): return [pipe([(-.24, .02, .02), (-.18, .10, .07), (0, .16, .095), (.18, .10, .07), (.24, .02, .02)], .016, 'bone', 7), pipe([(-.10, .145, .092), (0, .16, .096), (.10, .145, .092)], .025, 'coral', 8), *[pipe([(s*.24, .02, .02), (s*.26, -.10, -.06)], .015, 'bone', 7) for s in (1, -1)]]
def helm():
    """off a Bumper Moon. The horn still says BONK"""
    q = [torus(.165, .024, 'sealdk', 30, 9, smooth=70, ink=180)]
    for i in range(3): q.append(g_(tube([(0, 0, -.02), (math.cos(i/3*TAU-TAU/4)*.155, math.sin(i/3*TAU-TAU/4)*.155, 0)], .014, 'chrome', 7, hull=.6)))
    q += [gball(.052, 'doorred', 16, 9, sq=(1, 1, .6)).move(0, 0, .0), g_(torus(.054, .008, 'chrome', 18, 5, hull=.4)).move(0, 0, -.006), cyl(.026, .30, 'chromedk', 10).move(0, 0, -.31)]
    q += [g_(torus(.165, .026, 'mustard', 5, 9, arc=.09, smooth=70, ink=180)).rot('z', a) for a in (74, 194, 314)]; return q
def fan():
    q = [cyl(.085, .05, 'mint', 16, bev=.01), pipe([(0, 0, .04), (0, .0, .14)], .022, 'mint', 9), shell([(-.02, .13, .13, .26, .06), (.07, .14, .125, .265, .066), (.12, .09, .15, .24, .044)], 'mint')]
    c = V(0, -.0, .195); q += [torus(.155, .010, 'chrome', 26, 6, smooth=70, ink=180).rot('x', 90).move(0, .16, .195), torus(.10, .005, 'chrome', 20, 5, smooth=70, ink=180, hull=.4).rot('x', 90).move(0, .195, .195)]
    for i in range(10): a = i/10*TAU; q.append(g_(tube(bez([(math.cos(a)*.155, .16, .195+math.sin(a)*.155), (math.cos(a)*.13, .205, .195+math.sin(a)*.13), (0, .205, .195)], 5), .005, 'chrome', 5, hull=.4)))
    return q
def blades():
    q = [g_(gball(.030, 'coral', 10, 7, hull=.5))]
    for i in range(3): q.append(front(np.array([(.015, -.01), (.05, -.05), (.115, -.045), (.13, .02), (.06, .035)]), -.005, .005, 'coral', hull=.5).rot('z', 14, (0.06, 0, 0)).rot('y', i*120))
    return q
def oomph():
    """half a boiler, one preserving pan, and the exhausts off something Dad says he wasn't using. The top's open: she likes to see out"""
    q = [lathe([(.13, .02), (.215, .06), (.235, .16), (.225, .27), (.205, .285)], 'craftr', 28, smooth=46, ink=60), g_(lathe([(.20, .285), (.18, .22), (.0, .20)], 'craftrdk', 24, smooth=60, ink=180, caps=(False, False), hull=0)).set(line=0)]
    q[1] = fix_out(q[1]).flip(); q += [torus(.212, .020, 'brass', 30, 7, smooth=70, ink=180).move(0, 0, .285), g_(torus(.236, .010, 'brass', 30, 5, hull=.4)).move(0, 0, .13)]
    q += [g_(gball(.014, 'brass', 7, 5, hull=.3)).move(math.cos(a)*.236, math.sin(a)*.236, .165) for a in np.arange(12)/12*TAU]
    q += [cyl(.052, .03, 'bone', 16, bev=.005).rot('x', 90).move(.10, -.205, .20).rot('z', 0), g_(box(.006, .006, .040, 'doorred', hull=0)).rot('y', 40).move(.10, -.24, .20)]
    for s in (1, -1):
        q.append(pipe([(s*.17, .10, .12), (s*.27, .15, .13), (s*.275, .27, .24), (s*.27, .33, .40), (s*.27, .42, .47)], .036, 'chrome', 11)); q.append(fix_out(loft([ring(circ(a, 14), z) for a, z in ((.036, 0), (.050, .05), (.078, .11))], 'chromelt', smooth=50, ink=60)).rot('x', -72).move(s*.27, .41, .465)); q.append(g_(cyl(.060, .004, 'glowamber', 14, glow=1, hull=0)).rot('x', -72).move(s*.27, .505, .497))
    return q
def flag():
    q = [pipe([(0, 0, 0), (.0, .02, .45), (0, .07, .86)], .009, 'chrome', 6), g_(gball(.022, 'mustard', 9, 6, hull=.6)).move(0, .075, .875)]; X, Z = np.meshgrid(np.linspace(0, 1, 13), np.linspace(0, 1, 7)); T = []
    P = np.stack([.018*np.sin(X*7), .07+X*.30, .86-Z*.20*(1-X*.55)-X*.05], -1)
    for j in range(6):
        for i in range(12): a, b, d, e = P[j, i], P[j, i+1], P[j+1, i+1], P[j+1, i]; T += [[a, e, d], [a, d, b]]
    A = Soup(np.array(T), 'mustard', smooth=80, ink=180, hull=.6); q += [A, Soup(np.array(T)[:, ::-1]+V(.005, 0, 0), 'mustard', smooth=80, ink=180, hull=.6)]; return q

# ------------------------------------------------------------------ everybody else's
def earlykart():
    """a rocket, on the outside. On the inside, a tin of paint he hadn't finished"""
    q = [shell([(-1.02, .05, .30, .35, .02), (-.92, .22, .235, .425, .085), (-.72, .44, .175, .505, .15), (-.40, .60, .150, .57, .19), (.10, .64, .150, .55, .19), (.50, .54, .170, .54, .17), (.72, .36, .215, .50, .12)], ['doorred']*2+['foam']*4 if False else ['foam', 'foam', 'foam', 'foam', 'doorred', 'doorred'][::1], n=8)]
    q.append(cyl(.22, .02, 'ink', 24, line=0, hull=0).scale(1, 1.25, 1).move(0, .10, .553)); q.append(torus(.225, .026, 'doorred', 28, 7, smooth=70, ink=180).scale(1, 1.25, 1).move(0, .10, .558))
    fin = np.array([(.42, .30), (.86, .46), (.98, .74), (.80, .74), (.40, .50)]); f = lambda: front(fin, -.018, .018, 'aqua', smooth=30, ink=30).rot('z', 90)
    q += [f().rot('y', a, (0, 0, .345)) for a in (0, 62, -62)]
    q += [fix_out(loft([ring(circ(a, 18), z) for a, z in ((.10, 0), (.14, .05), (.17, .14))], 'chrome', smooth=50, ink=60)).rot('x', -90).move(0, .70, .36), g_(cyl(.14, .005, 'glowamber', 18, glow=1, hull=0)).rot('x', -90).move(0, .825, .36)]
    q += [torus(.075, .016, 'chrome', 20, 6, smooth=70, ink=180).rot('y', 90).move(s*.302, -.28, .38) for s in (1, -1)]+[g_(gball(.066, 'screenblue', 14, 8, sq=(.4, 1, 1), hull=.2, glow=.6)).move(s*.292, -.28, .38) for s in (1, -1)]
    q += [axle(.92).move(0, y, .225) for y in (-.56, .50)]; return q
def bathtub():
    """they were in the middle of an argument about whose turn it was"""
    q = []; R = lambda w, d, z, y=0: np.column_stack([rrect(w, d, min(w, d)/2-.02, 9)+V(0, y), np.full(40, z)])
    q.append(fix_out(loft([R(.42, 1.16, .22), R(.58, 1.38, .29), R(.70, 1.52, .44), R(.76, 1.60, .62, .0)], 'hwroselt', smooth=60, ink=60, caps=(True, False)))); inn = loft([R(.36, 1.08, .29), R(.54, 1.30, .34), R(.66, 1.48, .47), R(.72, 1.56, .62)], 'foam', smooth=60, ink=180, caps=(True, False)); q.append(g_(fix_out(inn).flip(), hull=0))
    rim = R(.76, 1.60, .625); q.append(sweep(rim, circ(.030, 7), 'foam', closed=True, smooth=80, ink=180))
    q += [pipe([(-.09, -.86, .50), (-.09, -.86, .74), (-.04, -.84, .82), (.0, -.74, .84), (0, -.68, .79)], .026, 'chrome', 9)]
    for s in (1, -1): q += [cyl(.026, .07, 'chrome', 9).move(s*.16, -.84, .64), *[g_(gball(.024, 'chromelt', 8, 5, hull=.6)).move(s*.16+math.cos(a)*.045, -.84+math.sin(a)*.045, .725) for a in np.arange(4)/4*TAU], g_(cyl(.018, .012, 'doorred' if s > 0 else 'sky', 8, hull=.2)).move(s*.16, -.84, .738)]
    rng = np.random.default_rng(4)
    for i in range(26): a = rng.uniform(0, TAU); r = rng.uniform(.0, .9); q.append(g_(gball(rng.uniform(.035, .075), 'foam', 9, 6, hull=.5)).move(math.cos(a)*.31*r, math.sin(a)*.70*r-.02, .53+rng.uniform(-.02, .05)))
    for s in (1, -1):
        for y in (-.50, .50): q += [pipe([(s*.24, y, .30), (s*.34, y, .28), (s*.37, y, .20)], .034, 'brass', 8, )]
    q += [axle(.96).move(0, y, .20) for y in (-.52, .52)]
    q += [shell([(-.10, .17, .0, .10, .045), (-.08, .19, -.01, .115, .05), (.09, .19, -.01, .115, .05)], 'mustard').rot('z', 24).move(.17, .28, .60)]; return q
def nibkart():
    """technically the property of the arcade"""
    q = [shell([(-.70, .62, .16, .34, .08), (-.64, .84, .12, .44, .13), (-.20, .92, .10, .52, .16), (.30, .92, .10, .56, .17), (.60, .84, .12, .54, .15), (.66, .66, .16, .46, .1)], 'grape', n=7)]
    b = np.column_stack([rrect(1.06, 1.48, .30, 8)+V(0, -.02), np.full(36, .20)]); q.append(sweep(b, rrect(.10, .13, .045, 3), 'sealdk', closed=True, smooth=60, ink=180)); q.append(g_(sweep(b*V(1.045, 1.035, 1), circ(.012, 5), 'neonpink', closed=True, smooth=80, ink=180, glow=1, hull=.2)))
    q += [cyl(.20, .02, 'ink', 22, line=0, hull=0).scale(1.2, 1.1, 1).move(0, .10, .545), torus(.205, .030, 'neonteal', 26, 7, smooth=70, ink=180).scale(1.2, 1.1, 1).move(0, .10, .553)]
    for s in (1, -1): q += [torus(.10, .016, 'chrome', 22, 6, smooth=70, ink=180).rot('x', 78).move(s*.24, -.60, .375), g_(gball(.09, 'neonamber', 16, 8, sq=(1, .4, 1), glow=1, hull=.2)).rot('x', -12).move(s*.24, -.60, .375)]
    q += [pipe([(0, .56, .50), (0, .60, 1.0), (0, .58, 1.55)], .014, 'chrome', 7), star(.12, .03, 'neonamber', glow=1).move(0, .58, 1.62)]
    for x, y, r in ((.0, -.35, .07), (-.27, -.18, .045), (.28, -.20, .04), (.14, -.44, .03)): q.append(g_(cyl(r, .008, 'habdlt', 16, hull=.3)).move(x, y, .46+(y+.55)*.10))
    return q
def vanderkart():
    """a carriage, dear. The word is carriage"""
    q = [shell([(-1.28, .20, .30, .52, .08), (-1.22, .30, .22, .60, .11), (-.80, .42, .19, .68, .14), (-.36, .60, .17, .72, .16), (.10, .70, .16, .66, .17), (.62, .68, .17, .64, .17), (1.02, .48, .22, .60, .14), (1.20, .20, .34, .54, .08)], 'deckindk' if False else 'bot', n=8)]
    q.append(shell([(-1.225, .315, .33, .50, .06), (-1.0, .385, .335, .505, .06), (-.40, .60, .36, .50, .06), (.10, .712, .36, .49, .055), (.62, .692, .35, .47, .05), (1.0, .50, .36, .46, .04)], 'hwcreamlt', n=5, line=0, hull=.2))
    # the front of a cathedral
    g = np.array([(-.13, .20), (.13, .20), (.15, .52), (.10, .66), (0, .72), (-.10, .66), (-.15, .52)]); q += [front(g, -1.345, -1.20, 'brass', smooth=30, ink=30), *[g_(front(np.array([(x-.008, .25), (x+.008, .25), (x+.008, .60-abs(x)*.6), (x-.008, .60-abs(x)*.6)]), -1.353, -1.33, 'chromelt', hull=.2)) for x in np.linspace(-.10, .10, 6)]]
    q += [gball(.026, 'brass', 10, 7).move(0, -1.27, .75), pipe([(0, -1.27, .76), (.0, -1.22, .82), (.0, -1.12, .84)], .014, 'brass', 7), pipe([(0, -1.25, .80), (0, -1.27, .88), (0, -1.33, .92)], .010, 'brass', 6)]
    for s in (1, -1):
        q += [torus(.095, .018, 'brass', 22, 7, smooth=70, ink=180).rot('x', 90).move(s*.29, -1.02, .55), g_(gball(.086, 'bulbon', 16, 9, sq=(1, .5, 1), glow=1, hull=.2)).move(s*.29, -1.02, .55), bevel(cyl(.10, .20, 'brass', 18, r2=.02), .005).rot('x', -90).move(s*.29, -1.01, .55), pipe([(s*.14, -.98, .50), (s*.29, -.96, .48)], .016, 'brass', 6)]
        for y0, y1 in ((-1.06, -.42), (.36, 1.02)): m = (y0+y1)/2; A = np.linspace(-.1, math.pi+.1, 13); q.append(sweep([(s*.50, m-math.cos(a)*(y1-y0)/2, .27+math.sin(a)*.27) for a in A], rrect(.24, .035, .015, 2), 'hwcream', up=(0, 0, 1), smooth=50, ink=60))
        q.append(bevel(box(.15, .84, .035, 'oldwood'), .01).move(s*.48, -.03, .25))
    for y in (-.16, .50): q += [cyl(.23, .02, 'ink', 22, line=0, hull=0).scale(1, 1.05, 1).move(0, y, .668 if y < 0 else .645), torus(.235, .032, 'craftr', 26, 7, smooth=70, ink=180).scale(1, 1.05, 1).move(0, y, .672 if y < 0 else .650)]
    q += [front(np.array([(-.24, 0), (.24, 0), (.20, .20), (.12, .25), (-.12, .25), (-.20, .20)]), -.010, .010, 'glassblue', smooth=40, ink=40, glow=.25).rot('x', -24).move(0, -.45, .69), sweep([(-.24, 0, 0), (-.20, 0, .20), (-.12, 0, .25), (.12, 0, .25), (.20, 0, .20), (.24, 0, 0)], circ(.014, 6), 'brass', up=(0, 1, 0)).rot('x', -24).move(0, -.45, .69)]
    q += [pipe([(s*.30, .10, .30), (s*.42, .30, .22), (s*.40, 1.0, .22), (s*.38, 1.22, .24)], .032, 'chrome', 9) for s in (1, -1)]
    q += [axle(.98).move(0, y, .25) for y in (-.74, .69)]; q += [torus(.14, .05, 'sealdk', 24, 9, smooth=70, ink=180).rot('x', 78).move(0, 1.13, .60), g_(cyl(.09, .03, 'brass', 18, hull=.4)).rot('x', 78).move(0, 1.12, .60)]; return q

# ------------------------------------------------------------------ the course
def gantry():
    """two lamp posts and a tablecloth. 5 metres across; the lights are separate, because they have a job"""
    X = 2.55; q = []
    for s in (1, -1):
        q += [cyl(.24, .16, 'prestodk', 20, r2=.19, bev=.02).move(s*X, 0, 0), cyl(.085, 3.1, 'bone', 14).move(s*X, 0, .12)]+[g_(cyl(.090, .20, 'coral', 14, hull=.4)).move(s*X, 0, .45+i*.44) for i in range(6)]+[gball(.13, 'mustard', 16, 11).move(s*X, 0, 3.30)]
    n = 24; x = np.linspace(-X, X, n+1); z0 = 2.52-.10*np.sin(np.linspace(0, math.pi, n+1)); h = .56; T = []; C = []
    for r in range(3):
        for i in range(n):
            a, b = x[i], x[i+1]; za, zb = z0[i]+h*(1-r/3), z0[i+1]+h*(1-r/3); q4 = [(a, 0, za-h/3), (b, 0, zb-h/3), (b, 0, zb), (a, 0, za)]; T += [[q4[0], q4[1], q4[2]], [q4[0], q4[2], q4[3]]]; C += [IDX['foam' if (i+r) % 2 else 'sealdk']]*2
    T = np.array(T, float); q += [Soup(T-V(0, .03, 0), C, smooth=60, ink=180, hull=.4), Soup(T[:, ::-1]+V(0, .03, 0), C, smooth=60, ink=180, hull=.4)]
    for k in (0, h): q.append(tube(np.column_stack([x, np.zeros(n+1), z0+k]), .034, 'coral', 8, smooth=70, ink=180))
    q += [star(.26, .10, 'mustard').move(0, 0, 3.24)]; return q
def lights(): return [shell([(-.10, 1.02, 0, .34, .15), (-.07, 1.10, -.03, .37, .18), (.10, 1.10, -.03, .37, .18), (.13, 1.02, 0, .34, .15)], 'seal')]+[torus(.115, .016, 'chrome', 20, 6, smooth=70, ink=180).rot('x', 90).move(x, -.10, .17) for x in (-.34, 0, .34)]
def lamp(c): return lambda: [g_(gball(.105, c, 16, 10, sq=(1, .5, 1), glow=1, hull=.2))]
def lampoff(): return [g_(gball(.103, 'framedk', 16, 10, sq=(1, .5, 1), hull=.2))]
def arrow():
    """this way. Painted by Early, who ran out of board"""
    q = [cyl(.13, .05, 'sealdk', 14, bev=.012), cyl(.022, .62, 'chrome', 8).move(0, 0, .04)]; p = np.array([(-.42, -.20), (.16, -.20), (.44, 0), (.16, .20), (-.42, .20), (-.27, 0)]); q.append(bevel(front(p, -.022, .022, 'coral'), .008).move(0, 0, .74))
    for k in (-.12, .10): c = np.array([(-.10, -.13), (-.02, -.13), (.09, 0), (-.02, .13), (-.10, .13), (.01, 0)])+V(k, 0); q += [g_(front(c, -.028, -.020, 'foam', hull=.2)).move(0, 0, .74), g_(front(c, .020, .028, 'foam', hull=.2)).move(0, 0, .74)]
    return q
def sack():
    """laundry. Number six's, mostly. Soft to hit"""
    f = lambda P: P; q = []; r = np.random.default_rng(3)
    for x, y, z, k, s, a in ((-.30, 0, 0, 'hwcream', 1, 8), (.30, .02, 0, 'sheetlt', .96, -10), (0, .0, .34, 'hwroselt', .92, 4)):
        b = lathe([(.10, .0), (.25, .03), (.31, .15), (.28, .29), (.15, .385), (.075, .42), (.13, .49)], k, 16, smooth=60, ink=70).scale(s, .82*s, s); q.append(b.rot('z', a*3).rot('y', a*.7).move(x, y, z)); q.append(g_(torus(.080*s, .016, 'coral', 12, 5, hull=.5)).move(0, 0, .42*s).rot('y', a*.7).move(x, y, z))
    return q
def cone(): return [bevel(box(.34, .34, .035, 'sealdk'), .012), cyl(.125, .42, 'coral', 16, r2=.032).move(0, 0, .03), g_(cyl(.094, .085, 'foam', 16, r2=.075, hull=.4)).move(0, 0, .17), g_(cyl(.058, .055, 'foam', 16, r2=.046, hull=.4)).move(0, 0, .31)]
def bottle():
    """fizz. Do not shake. Shake"""
    return [lathe([(.075, 0), (.092, .02), (.092, .15), (.080, .185), (.040, .24), (.030, .33)], ['neonteal', 'neonteal', 'neonteal', 'neonteal', 'neonteal'], 18, smooth=40, ink=70, glow=.85), g_(cyl(.0945, .075, 'foam', 18, hull=.2)).move(0, 0, .055), star(.030, .006, 'coral', line=0, hull=0).move(0, -.097, .093), cyl(.040, .035, 'coral', 12, bev=.008).move(0, 0, .325)]
def bolt():
    q = [cyl(.105, .062, 'gold', 6, bev=.010), cyl(.050, .16, 'gold', 12).move(0, 0, -.16)]+[g_(torus(.050, .010, 'mustarddk', 12, 5, hull=.3)).move(0, 0, -.045-.036*i) for i in range(4)]+[g_(gball(.052, 'gold', 12, 6, sq=(1, 1, .45), hull=.3)).move(0, 0, .062)]; return [x.rot('x', 90).rot('y', 28) for x in q]
def ramp():
    """a door, off something"""
    q = [Soup(np.array([[(-.8, .85, 0), (.8, .85, 0), (.8, -.85, .52)], [(-.8, .85, 0), (.8, -.85, .52), (-.8, -.85, .52)]], float), 'doororange')]
    p = np.array([(.85, 0), (-.85, .52), (-.85, 0)]); b = front(p[:, ::1], -.8, .8, 'doororange', smooth=20, ink=30).rot('z', 90); b = b if True else b
    q = [b]
    n = V(0, .52, 1.70); sl = math.degrees(math.atan2(.52, 1.70)); on = lambda s, y, lift=.012: s.rot('x', -sl).move(0, y, (.85-y)/1.70*.52+lift)
    for y in (.42, .0, -.42): c = np.array([(-.46, .12), (0, -.16), (.46, .12), (.46, .26), (0, -.02), (-.46, .26)]); from shapely.geometry import Polygon; q.append(g_(on(plate(Polygon(c), 0, .012, 'neonamber', glow=.8, hull=.1), y)))
    q += [on(tube([(s*.79, -.88, 0), (s*.79, .88, 0)], .026, 'bone', 7), 0, .02) for s in (1, -1)]; return q
def pad():
    """the fast bit"""
    from shapely.geometry import Polygon
    q = [loft([ring(rrect(1.62, 1.62, .22, 5), 0), ring(rrect(1.54, 1.54, .20, 5), .028)], 'seal', smooth=20, ink=30, hull=.4), g_(sweep(np.column_stack([rrect(1.56, 1.56, .20, 5), np.full(24, .028)]), circ(.014, 5), 'neonteal', closed=True, glow=1, smooth=80, ink=180, hull=.2))]
    for y in (.44, .02, -.40): c = np.array([(-.50, .16), (0, -.18), (.50, .16), (.50, .34), (0, .02), (-.50, .34)])+V(0, y-.04); q.append(g_(plate(Polygon(c), .026, .042, 'neonteal', glow=1, hull=.1)))
    return q
def cup():
    """solid gold, says the plaque. The plaque is tin"""
    q = [cyl(.17, .07, 'oldwood', 22, bev=.012), cyl(.13, .05, 'oldwooddk', 22, bev=.01).move(0, 0, .07), lathe([(.085, .12), (.045, .16), (.034, .23), (.06, .27), (.135, .33), (.175, .44), (.185, .56), (.20, .575)], 'gold', 28, smooth=40, ink=70), g_(fix_out(lathe([(.19, .57), (.165, .46), (.10, .36), (.0, .34)], 'mustarddk', 24, smooth=60, ink=180, caps=(False, False), hull=0)).flip())]
    for s in (1, -1): q.append(pipe([(s*.172, 0, .53), (s*.27, 0, .55), (s*.30, 0, .45), (s*.23, 0, .36), (s*.145, 0, .35)], .018, 'gold', 8))
    q += [star(.075, .02, 'coral').move(0, -.183, .45), g_(front(rectp_(.13, .036, 0, .078), -.135, -.125, 'chromelt', hull=.2))]; return q
def rectp_(w, h, x, z): return np.array([(x-w/2, z), (x+w/2, z), (x+w/2, z+h), (x-w/2, z+h)])
def podium():
    q = []
    for x, h, k in ((0, .56, 'mustard'), (-.86, .38, 'chrome'), (.86, .26, 'craftr')): q += [bevel(box(.84, .80, h, 'bone'), .02).move(x, 0, 0), bevel(box(.90, .86, .06, k), .015).move(x, 0, h-.02)]
    return q
def garage():
    """a tarpaulin on four poles. Early's word is 'headquarters'"""
    q = []
    for x, y, h in ((-1.35, -1.0, 2.15), (1.35, -1.0, 2.25), (-1.35, 1.0, 1.95), (1.35, 1.0, 1.95)): q += [cyl(.040, h, 'plankdk', 9).move(x, y, 0), cyl(.12, .10, 'aquadk', 14, r2=.10, bev=.01).move(x, y, 0)]
    nx, ny = 18, 10; X, Y = np.meshgrid(np.linspace(-1.62, 1.62, nx+1), np.linspace(-1.28, 1.20, ny+1)); u, v = (X/1.62), (Y+1.28)/2.48; Zt = 2.22-.28*v+.04*u-.16*np.cos(u*math.pi/2)*np.sin(v*math.pi)-.10*np.maximum(np.abs(u)-.84, 0)/.16-.13*np.maximum(.08-v, 0)/.08; P = np.stack([X, Y, Zt], -1); T = []; C = []
    for j in range(ny):
        for i in range(nx): a, b, d, e = P[j, i], P[j, i+1], P[j+1, i+1], P[j+1, i]; T += [[a, b, d], [a, d, e]]; C += [IDX['coral' if (i//3) % 2 else 'bone']]*2
    T = np.array(T); q += [Soup(T, C, smooth=80, ink=60, hull=.7), Soup(T[:, ::-1]-V(0, 0, .02), C, smooth=80, ink=60, hull=.7)]
    # a bench with everything on it
    q += [bevel(box(1.9, .50, .06, 'plank'), .01).move(-.2, .78, .72), *[bevel(box(.07, .07, .72, 'plankdk'), .01).move(x, y, 0) for x in (-1.08, .68) for y in (.60, .96)], bevel(box(.34, .22, .20, 'doorred'), .02).move(-.85, .80, .78), g_(tube([(-.97, .80, .98), (-.93, .80, 1.05), (-.77, .80, 1.05), (-.73, .80, .98)], .014, 'chrome', 6)), cyl(.07, .15, 'aqua', 12).move(-.42, .76, .78), cyl(.055, .12, 'mustard', 12).move(-.25, .84, .78)]
    for i, k in enumerate(('chrome', 'chromedk', 'chrome')): q.append(g_(tube([(.0+.13*i, .70, .79), (.06+.13*i, .92, .79)], .016, k, 6)))
    q += [pipe([(.56, .86, .78), (.56, .90, 1.05), (.50, .78, 1.22)], .016, 'chrome', 7), g_(gball(.05, 'bulbon', 10, 7, glow=1)).move(.485, .75, 1.19)]
    # a drawing of what it's going to look like
    q += [box(.90, .02, .62, 'paper').rot('x', -4).move(.2, 1.02, 1.02), g_(front(np.array([(-.28, .20), (.26, .20), (.30, .28), (.06, .33), (.02, .46), (-.16, .46), (-.20, .34), (-.30, .32)]), -.004, .0, 'coral', hull=.2)).rot('x', -4).move(.2, 1.005, 1.02), *[g_(cyl(.075, .006, 'ink', 14, hull=.1)).rot('x', 90).move(.2+x, .998, 1.02+.20) for x in (-.17, .15)]]
    return q

KART = dict(crate=crate, bucket=bucketseat, armchair=armchair, rope=rope, helm=helm, fan=fan, blades=blades, oomph=oomph, flag=flag, pram=pram, pram2=lambda: pram(.215, 'aquadk'), moon=lambda: tyre(.225, .17, glow='neonteal'),
    earlykart=earlykart, wheelearly=lambda: tyre(.215, .13, 'sealdk', 'foam', 'aqua', band='foam'), bathtub=bathtub, wheeltub=lambda: tyre(.20, .11, 'foam', 'brass', 'hwrose'), nibkart=nibkart, wheelnib=lambda: tyre(.16, .10, 'sealdk', 'neonteal', 'neonpink'), vanderkart=vanderkart, wheelvander=lambda: tyre(.25, .13, 'sealdk', 'brass', 'hwcreamlt', band='foam'),
    gantry=gantry, lights=lights, red=lamp('doorred'), green=lamp('neonteal'), amber=lamp('neonamber'), off=lampoff, arrow=arrow, sack=sack, cone=cone, bottle=bottle, bolt=bolt, ramp=ramp, pad=pad, cup=cup, podium=podium, garage=garage)
def make():
    G = GLB()
    for n, f in KART.items():
        m = Model(); m.add(*[q for q in flat(f()) if q is not None]); m.build(9); kit.bvh_of(m.P); u, nn, iv = uniq(m.P, m.N); m.AO = np.clip(par(kit._ao_job, u, nn, 14, .3, chunks=8)[iv], .5, 1).reshape(-1, 3); G.add(n, m); print(n, len(m.P), flush=True)
    G.save(OUT+'kart.glb')
if __name__ == '__main__': make()
