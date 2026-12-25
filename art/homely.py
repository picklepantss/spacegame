"""Number six from the inside: the furniture you can do something with. Everything stands on z = 0 with its front towards -y.
Parts that move are nodes; the game finds them by name. Loose things (food, keepsakes, what lives under the bed) go in homebits.glb: python art/homely.py"""
from rooms import *
from kit import _quads as _q

def arcwall(r, t, z0, z1, a0, a1, c, n=14, **k):
    """a bit of a drum's side; angles in degrees, -90 is the front"""
    a = np.radians(np.linspace(a0, a1, n)); return sweep(np.column_stack([np.cos(a)*r, np.sin(a)*r, np.full(n, (z0+z1)/2)]), rrect(t, z1-z0, min(t*.3, .02), 1), c, **{'smooth': 40, 'ink': 50, **k})
def tag(x, y, z, a=0, c='paper', w=.13, h=.08): return box(w, .006, h, c, hull=.4).rot('y', a).move(x, y, z)

# ------------------------------------------------------------------ the kitchen
def plate_(r=.15, c='white'): return cyl(r, .014, c, 14, bev=.004)
def jelly(c='petal', r=.11): return [plate_(r*1.35), lathe([(r, .014), (r*.96, .06), (r*.80, .12), (r*.45, .155), (.02, .16)], c, 12, smooth=70, ink=180), gball(.022, 'cheese', 7, 5).move(0, 0, .175).set(line=0)]
def banana(c='sky'): return tube(bez([(-.13, 0, .05), (-.05, 0, .0), (.06, 0, .0), (.14, 0, .07)], 7), .030, c, 7, rs=[.012, .024, .032, .034, .032, .026, .018, .010], smooth=70, ink=180)
def lettuce(): return [gball(1, 'lime', 10, 7, sq=(.12, .12, .095), glow=1).move(0, 0, .09), *[gball(1, 'neonteal' if i == 1 else 'lime', 7, 5, sq=(.07, .03, .08), glow=1, hull=.6).rot('x', 24).move(0, -.09, .07).rot('z', i*72) for i in range(5)]]
def cake(): return [front(np.array([(-.02, 0), (.18, 0), (.18, .11), (-.02, .11)]), -.06, .06, 'coraldk', ink=30), front(np.array([(-.022, .05), (.182, .05), (.182, .065), (-.022, .065)]), -.062, .062, 'bone', hull=0), box(.21, .125, .025, 'petal2').move(.08, 0, .11), gball(.026, 'pep', 7, 5).move(.10, 0, .155).set(line=0)]
def sandwich(): return [bevel(box(.17, .15, .03, 'dough'), .008), box(.18, .16, .015, 'lime', hull=.6).move(0, 0, .03), box(.16, .16, .02, 'pep', hull=.6).move(0, 0, .045), box(.18, .15, .012, 'cheese', hull=.6).move(0, 0, .065), bevel(box(.17, .15, .03, 'dough'), .008).move(0, 0, .077), box(.18, .16, .015, 'aqua', hull=.6).move(0, 0, .107), bevel(box(.17, .15, .04, 'crust'), .012).move(0, 0, .122), cyl(.004, .08, 'bone', 4, hull=.4).move(0, 0, .15), gball(.018, 'leek', 6, 5).move(0, 0, .235).set(line=0)]
def tub(c='aqua', lid='bone', w=.17): return [bevel(box(w, .15, .10, c), .02), bevel(box(w+.02, .17, .03, lid), .01).move(0, 0, .10), tag(0, -.079, .025, 3)]
def milkcone(): return [lathe([(.075, 0), (.075, .02), (.05, .20), (.02, .25), (.026, .27), (.02, .29)], 'milk', 9, smooth=30, ink=60), torus(.066, .012, 'sky', 12, 5, hull=.4).move(0, 0, .07)]
def pickle(): return [cyl(.07, .15, 'aqualt', 11, bev=.01), cyl(.074, .03, 'mustard', 11).move(0, 0, .15), gball(.032, 'white', 8, 6).move(-.01, -.052, .085).set(line=0), gball(.014, 'ink', 6, 5, hull=0).move(-.012, -.082, .087).set(line=0), gball(1, 'leek', 7, 5, sq=(.018, .018, .05), hull=.5).move(.045, -.055, .06).set(line=0)]

def cold(W, F):
    """the fridge. You don't look for things in it; it brings them round"""
    W.add(F, lathe([(.50, 0), (.57, .03), (.57, .15), (.54, .17)], 'coraldk', 26, smooth=30, ink=40), *[gball(1, 'trimin', 8, 5, sq=(.09, .09, .05)).move(.44*math.cos(a), .44*math.sin(a), .02).set(line=0) for a in np.radians((-130, -50, 50, 130))])
    W.add(F, arcwall(.485, .06, .17, 1.72, -22, 202, 'coral', 20), arcwall(.448, .012, .17, 1.72, -24, 204, 'bone', 20, hull=0, line=0), cyl(.44, .012, 'chromedk', 22, hull=0).move(0, 0, .17), cyl(.44, .02, 'lampglow', 22, glow=1, hull=0).move(0, 0, 1.70))
    W.add(F, lathe([(.55, 1.72), (.57, 1.75), (.56, 1.84), (.44, 1.95), (.22, 2.02), (.12, 2.03)], 'coral', 26, smooth=34, ink=40), torus(.565, .018, 'chrome', 28, 6, hull=.6).move(0, 0, 1.80), cyl(.07, .12, 'chrome', 10).move(0, 0, 2.02), gball(.075, 'neonteal', 10, 7, glow=1).move(0, 0, 2.18).set(line=0))
    W.add(F, front(at(circ(.10, 16), 0, 1.885), -.60, -.46, 'chrome'), front(at(circ(.078, 14), 0, 1.885), -.606, -.60, 'paper', hull=0, line=.5), front(np.array([(-.008, 1.885), (.008, 1.885), (.045, 1.935)]), -.612, -.606, 'pep', hull=0, line=0)); W.ccyl(F, 0, 0, .56, 0, 2.1, 'low'); W.lamp(F, (0, -.15, 1.5), 1.4, .6)
    S = [arcwall(.525, .028, .185, 1.715, -168, -12, 'coral', 18), arcwall(.545, .012, .92, 1.00, -168, -12, 'bone', 18, hull=0, line=.5), bevel(box(.05, .07, .50, 'chrome'), .02).move(0, -.60, 1.02).rot('z', -58), front(at(star2p(.13), 0, 1.38), -.555, -.535, 'mustard', hull=.5)]
    S += [tag(0, -.548, z, a, c, .20, .17).rot('z', q) for z, a, c, q in ((.62, 5, 'paper', 12), (.36, -7, 'sky', -20), (1.06, -4, 'mint', 34))]+[gball(.020, k, 6, 4).move(0, -.558, z).rot('z', q).set(line=0) for z, k, q in ((.77, 'coral', 12), (.51, 'mustard', -20), (1.21, 'petal', 34))]
    W.node('coldshut', F, S); R = [cyl(.035, 1.50, 'chrome', 8).move(0, 0, .19)]; Q = lambda q, r, a, z, y=0: [x.rot('z', y).move(r*math.cos(math.radians(a)), r*math.sin(math.radians(a)), z) for x in flat(q)]
    for z in (.30, .78, 1.24): R += [cyl(.40, .018, 'chromelt', 20, hull=.6).move(0, 0, z), torus(.40, .012, 'chrome', 22, 5, hull=.4).move(0, 0, z+.03)]
    R += [*Q(jelly(), .23, -90, .318), *Q(milkcone(), .24, 10, .318), *Q(milkcone(), .28, 48, .318), *Q(tub('coral', 'bone'), .24, 160, .318, 250), *Q(tub('teal', 'mustard'), .24, 112, .318, 200)]
    R += [*Q([plate_(.14), *[q.move(-.08, 0, .014) for q in cake()]], .23, -80, .798, 40), *[torus(.16, .006, 'neonpink', 18, 4, glow=1, hull=.2).rot('x', 90).rot('z', k*60).move(.23*math.cos(math.radians(-80)), .23*math.sin(math.radians(-80)), .84).set(line=0) for k in range(3)], *Q(lettuce(), .24, 30, .798), *Q(tub('mustard', 'aqua', .20), .23, 175, .798, 265), *Q(tub('sky', 'bone', .18), .23, 175, .93, 280), *Q(pickle(), .26, 105, .798, 190)]
    R += [*Q([plate_(.13), *[q.move(0, 0, .014) for q in sandwich()]], .23, -95, 1.258), *Q([banana(), banana('skydk').rot('z', 14).move(.0, .05, .015)], .25, 15, 1.27, 100), *Q(jelly('lime', .08), .24, 95, 1.258), *Q(pickle(), .26, 160, 1.258, 250)]; W.node('coldring', F, R); W.anchor('cold', F, (0, 0, 0))

def washball(W, F):
    """washing: a ball of water that would like to be let out"""
    W.add(F, lathe([(.34, .10), (.44, .16), (.46, .34), (.40, .46), (.26, .50)], 'hulllt', 20, smooth=36, ink=40), torus(.45, .022, 'gasket', 24, 6, hull=.6).move(0, 0, .30), *[bevel(box(.13, .20, .13, 'gasketdk'), .04).move(0, -.36, 0).rot('z', a) for a in (38, 142, 218, 322)])
    W.add(F, *[gball(.034, k, 8, 6, glow=g, hull=.7).move(x, -.445, .245).set(line=0) for x, k, g in ((-.11, 'pep', 0), (0, 'mustard', 0), (.11, 'neonteal', 1))]); rg = .455; z = .98
    for s in (-1, 1): W.add(F, tube(bez([(s*.34, 0, .42), (s*.56, 0, .55), (s*.55, 0, .86), (s*rg, 0, z)], 8), .045, 'hull', 8, smooth=60, ink=180, rs=np.linspace(.055, .035, 9)), gball(.065, 'clamp', 10, 7).move(s*rg, 0, z).set(line=0))
    W.add(F, torus(rg, .034, 'gasket', 30, 7).move(0, 0, z), lathe([(.20, .50), (.14, .56), (.17, .60)], 'chrome', 14, smooth=40)); W.bubble.append((F, gball(.42, 'glassblue', 24, 16).move(0, 0, z).set(line=0))); W.water.append((F, gball(.385, 'aqua', 22, 14).move(0, 0, z).set(line=0))); W.ccyl(F, 0, 0, .47, 0, 1.42, 'low')
    sock = lambda c, k=1.: [tube(bez([(0, 0, .11), (0, 0, .02), (.01, 0, -.03), (.08, 0, -.04)], 7), .032, c, 7, smooth=60, ink=180, rs=[.036, .034, .032, .033, .036, .036, .032, .02]), torus(.036, .008, k and 'bone', 10, 4, hull=.3).move(0, 0, .10)]
    N = []; P = lambda q, x, y, zz, ax, a, b=0: [k.rot(ax, a).rot('z', b).move(x, y, zz) for k in flat(q)]
    N += P(sock('coral'), .20, -.06, .06, 'x', 40, 20)+P(sock('sky'), -.18, -.10, -.08, 'y', 100, 60)+P(sock('mustard'), -.05, .20, .12, 'x', -70, 200)+P([bevel(front(np.array([(-.10, -.12), (.10, -.12), (.11, .04), (.19, 0), (.16, .10), (.06, .13), (-.06, .13), (-.16, .10), (-.19, 0), (-.11, .04)]), -.02, .02, 'hoodie', smooth=40), .012)], .02, .02, -.02, 'x', 30, -30)+P([front(np.array([(-.10, .07), (.10, .07), (.12, -.05), (.03, -.05), (0, .01), (-.03, -.05), (-.12, -.05)]), -.015, .015, 'petal3', smooth=40)], .08, .14, -.18, 'x', 70, 40)
    W.node('washing', F.sub(0, 0, 0, z), *[k.scale(1.25) for k in N])
    B = F.sub(.90, .02); W.add(B, lathe([(.24, 0), (.31, .32), (.29, .32), (.22, .04)], 'mustard', 14, smooth=40, ink=60), gball(1, 'cloth2', 10, 7, sq=(.24, .22, .12)).move(0, 0, .30).set(line=0), gball(1, 'cloth3', 9, 6, sq=(.13, .12, .10)).move(.08, -.05, .39).set(line=0), gball(1, 'petalt' if False else 'petallt', 8, 6, sq=(.10, .09, .07)).move(-.10, .04, .39).set(line=0)); W.ccyl(B, 0, 0, .30, 0, .36, 'low'); W.anchor('wash', F, (0, 0, z))

def elbow(W, F, x0=-1.9, x1=1.6, z=2.84):
    """the kitchen arm. It came with the ceiling. F: middle of the counter's back edge, as for kitchen()"""
    y = -.50; W.add(F, bevel(box(x1-x0+.3, .13, .07, 'ribdk'), .02).move((x0+x1)/2, y, z-.02), *[box(x1-x0+.1, .02, .02, 'chrome', hull=.4).move((x0+x1)/2, y+s*.07, z-.03) for s in (-1, 1)], *[bevel(box(.10, .22, .06, 'gasketdk'), .02).move(x, y, z+.01) for x in (x0-.05, (x0+x1)/2, x1+.05)])
    A = F.sub(0, y, 0, z-.05); W.anchor('elbow', A, (0, 0, 0), x0=x0, x1=x1); W.anchor('pot', F, (.15, -.06, 1.16))
    W.node('elbase', A, bevel(box(.26, .22, .10, 'coral'), .04, 2, smooth=40).move(0, 0, -.09), gball(.085, 'chrome', 12, 9).move(0, 0, -.13).set(line=0), gball(.028, 'neonamber', 8, 6, glow=1).move(0, -.12, -.05).set(line=0))
    sleeve = lambda L, r0, r1, c, ck: [tube([(0, 0, -.02), (0, 0, -L*.5), (0, 0, -L)], r0, c, 11, rs=[r0, (r0+r1)/2, r1], smooth=60, ink=180), *[torus(r0+(r1-r0)*t+.006, .012, ck, 14, 5, hull=.4).move(0, 0, -L*t) for t in (.22, .5, .78)]]
    W.node('elarm', A, *sleeve(.76, .058, .048, 'bone', 'coral'), gball(.074, 'chrome', 12, 9).move(0, 0, -.76).set(line=0)); W.node('elfore', A, *sleeve(.68, .050, .038, 'bone', 'coral'), lathe([(.045, -.63), (.075, -.68), (.075, -.71), (.04, -.72)][::-1], 'coral', 12, smooth=40))
    fg = lambda a, k: [tube(bez([(.03, 0, -.03), (.085, 0, -.05), (.080, 0, -.115), (.035, 0, -.15)], 6), .024, 'glove', 7, smooth=70, ink=180, rs=[.026, .028, .028, .026, .025, .022, .015]).rot('z', a)]
    W.node('elhand', A, gball(1, 'glove', 12, 8, sq=(.062, .062, .05)).move(0, 0, -.02).set(line=0), *fg(-90+60, 0), *fg(-90-60, 0), *fg(90, 0)); W.node('elspoon', A, cyl(.012, .34, 'wood', 6, hull=.8).move(0, 0, -.36), gball(1, 'wood', 10, 7, sq=(.045, .022, .062)).move(0, 0, -.40).set(line=0))

def jar(c='mustard'): return [lathe([(.10, 0), (.125, .05), (.125, .15), (.09, .20)], c, 14, smooth=40, ink=60), front(at(star2p(.05), 0, .10), -.135, -.115, 'bone', hull=.4)]
def jarlid(): return [lathe([(.10, 0), (.10, .025), (.03, .055)], 'coral', 14, smooth=40), gball(.028, 'chrome', 8, 6).move(0, 0, .075).set(line=0)]
def biscuit(): return [cyl(.045, .016, 'crust', 11, bev=.004), *[gball(.008, 'coraldk', 5, 4, hull=0).move(x, y, .016).set(line=0) for x, y in ((.015, .01), (-.02, .005), (.0, -.022))]]
def boxofbits(c='sheet', k='mustard'): # cereal, of a sort
    return [bevel(box(.22, .08, .32, c), .008), front(at(circ(.07, 14), 0, .18), -.046, -.040, k, hull=0, line=.6), front(at(star2p(.04), .01, .185), -.050, -.046, 'pep', hull=0, line=.5), box(.18, .004, .035, 'bone', hull=0, line=.4).move(0, -.042, .265)]

# ------------------------------------------------------------------ the sitting room
def goggle(W, F, w=1.24, h=.86, c='mustard', deep=1., leg='trimin'):
    """the television. It listens for the word 'boring'"""
    z = 1.16; W.add(F, lathe([(.36, 0), (.34, .05), (.10, .11), (.055, .16), (.05, .52), (.09, .58)], leg, 18, smooth=40, ink=50)); o, m, i = (np.array(rrect(w+a, h+a, .30+a*.3, 4)) for a in (.26, .16, .0)); G = F.sub(0, 0, 0, z)
    W.add(G, loft([ring(np.array(rrect(w*.42, h*.42, .18, 4)), .46*deep), ring(np.array(rrect(w*.84, h*.84, .26, 4)), .36*deep), ring(o, .12*deep), ring(o, -.03)][::-1], c, caps=(False, True), smooth=44, ink=50).rot('x', -90), frame2(o, i, -.09, .02, c, back=False, smooth=30, ink=40), frame2(np.array(rrect(w+.06, h+.06, .31, 4)), np.array(rrect(w-.02, h-.02, .29, 4)), -.115, -.08, 'framedk', smooth=30, ink=40, hull=.5), panel(i, -.02, 'ink', ink=180, hull=0))
    W.add(G, *[cyl(.034, .03, k, 9).rot('x', 90).move(x, -.095, -h/2-.055) for x, k in ((.30, 'coral'), (.40, 'teal'))], *[box(.05, .02, .012, 'trimin', hull=0).move(-.42+.07*i, -.10, -h/2-.045) for i in range(4)]); W.anchor('tv6', G, (0, -.085, 0), w=w-.03, h=h-.03); W.lamp(G, (0, -.6, 0), 2.4, .22); W.ccyl(F, 0, .04, .38, 0, 1.6, 'low')
    for s, n in ((-1, 'earL'), (1, 'earR')): W.node(n, G.sub(s*.20, .10, 0, h/2+.10), tube(bez([(0, 0, 0), (s*.05, 0, .16), (s*.16, 0, .30)], 6), .014, 'chrome', 6, smooth=70, ink=180), gball(.040, 'neonamber', 9, 7, glow=1).move(s*.16, 0, .31).set(line=0), gball(.032, 'trimin', 8, 6).set(line=0))

# ------------------------------------------------------------------ Ham's room
def bunk(W, F, w=1.2, l=1.95, body=None):
    """a bed with a downstairs. F: middle of the mattress, headboard towards +y, the gap on the -x side"""
    X, Y = w/2+.10, l/2+.10
    if body: body(W, F, w, l, X, Y); W.add(F, soft_(w, l, .17, 'bone', .07).move(0, 0, .40))
    else:
        W.add(F, box(2*X-.10, 2*Y-.06, .32, 'ink', hull=0, line=0).move(.03, 0, .0), bevel(box(2*X, 2*Y, .11, 'hulllt'), .04, 1).move(0, 0, .31))
        W.add(F, bevel(box(2*X, .14, .33, 'hull'), .03).move(0, -Y+.07, 0), bevel(box(2*X, .14, .33, 'hull'), .03).move(0, Y-.07, 0), box(.05, 2*Y-.1, .33, 'hull').move(X-.03, 0, 0)); g = np.array([(-Y+.13, 0), (Y-.13, 0), (Y-.13, .33), (-Y+.13, .33)]); o = octo(2*Y-.42, .27, .09, .02); W.add(F, carve(front(g, -.03, .03, 'hull', ink=34), front(np.asarray(o)+V(0, .0), -.1, .1, 'ink')).rot('z', -90).move(-X+.03, 0, 0))
        W.add(F, soft_(w, l, .17, 'bone', .07).move(0, 0, .40)); hb = crect(-X, X, .30, 1.16, .24); W.add(F, front(hb, l/2+.05, l/2+.21, 'hulllt', ink=34), front(crect(-X+.16, X-.16, .74, 1.04, .10), l/2+.035, l/2+.055, 'framedk', hull=0, line=.8), bevel(box(2*X-.1, .24, .04, 'trimin'), .01).move(0, l/2+.09, 1.14))
    W.add(F, soft_(w*.66, .42, .15, 'paper', .07).rot('x', 9).move(-.02, l*.36, .56), soft_(w*.5, .34, .12, 'aqualt', .06).rot('x', 16).rot('z', 7).move(.10, l*.40, .66))
    from shapely.geometry import Point; blob = lambda *q: __import__('shapely').ops.unary_union([Point(x, y).buffer(r, 5) for x, y, r in q])
    cloud = lambda r: blob((-.62*r, 0, .40*r), (0, .16*r, .60*r), (.64*r, .02*r, .42*r)).difference(sbox(-2*r, -2*r, 2*r, -.26*r)); moon = lambda r: Point(0, 0).buffer(r, 6).difference(Point(.42*r, .30*r).buffer(.86*r, 6)); star = lambda r: Polygon(star2p(r, .50)); from shapely.affinity import rotate, translate
    def quilt(bump): # thrown back, or with somebody in it. It always lies clear of the mattress, and what's printed on it follows the cloth
        hx = w/2+.07; xs = hx*np.r_[-1, -.975, -.935, -.885, -.82, np.linspace(-.72, .72, 13), .82, .885, .935, .975, 1]; y0, y1 = -l/2-.03, l*.17 if bump else l*.10; vs = np.r_[0, .018, .05, .09, .14, np.linspace(.20, .84, 10), .89, .94, 1]; ys = y0+(y1-y0)*vs; n, m = len(xs), len(ys); Xg, Yg = np.meshgrid(xs, ys); u = Xg/hx; v = (Yg-y0)/(y1-y0)
        if bump: Z = .575+.305*np.exp(-(Xg/.33)**4)*(.72+.28*np.clip(v*1.5, 0, 1))+.18*np.exp(-((Yg-(-l/2+.25))/.17)**2-(Xg/.30)**4)+.012*np.sin(Xg*13+Yg*7)
        else: Z = .64+.05*np.sin(Xg*6.5+Yg*3.1)+.035*np.sin(Yg*11-Xg*4)+.10*np.exp(-((v-.93)/.09)**2)*(.6+.4*np.sin(Xg*4+1))+.05*np.exp(-((Xg+.2)/.16)**2-((Yg+.3)/.3)**2)
        e = np.clip((np.abs(u)-.80)/.20, 0, 1); Z = Z*(1-e**2)+(.40)*e**2; e2 = np.clip((.10-v)/.10, 0, 1); Z = Z*(1-e2**2)+.42*e2**2; q_ = lambda a, h: np.clip(np.abs(a)-(h-.07), 0, .07); d2 = q_(Xg, w/2)**2+q_(Yg, l/2)**2; Z = np.maximum(Z, np.where((np.abs(Xg) < w/2+.02) & (np.abs(Yg) < l/2+.012), .524+np.sqrt(np.clip(.0049-d2, 0, None)), 0))
        P = np.stack([Xg, Yg, Z], -1); sl = np.cumsum(np.r_['1', np.zeros((m, 1)), np.linalg.norm(np.diff(P, axis=1), axis=2)], 1); sl -= sl[:, [n//2]]; hem = int(np.argmax(vs > .839)); tl = np.cumsum(np.r_[np.zeros((1, n)), np.linalg.norm(np.diff(P, axis=0), axis=2)], 0); tl += Yg[hem]-tl[hem]; Q = np.stack([sl, tl], -1); quad = lambda A: np.array([t for j in range(m-1) for i in range(n-1) for t in ((A[j, i], A[j, i+1], A[j+1, i+1]), (A[j, i], A[j+1, i+1], A[j+1, i]))]); T, B = quad(P), quad(Q); C = np.repeat(np.arange(m-1), 2*(n-1))
        q = Soup(T, 'sheet', smooth=80, ink=180); q.paint('sheetlt', C >= hem); edge = P[-1]; back = Soup(T[:, ::-1]+V(0, 0, -.022), 'sheetlt', smooth=80, ink=180, hull=0); lip = np.concatenate([np.stack([edge[:-1], edge[1:], edge[1:]-V(0, 0, .035)], 1), np.stack([edge[:-1], edge[1:]-V(0, 0, .035), edge[:-1]-V(0, 0, .035)], 1)])
        def print_(shape, c): # cut to every fold it crosses
            out = []; x0, y0_, x1, y1_ = shape.bounds; got = 0
            for t, b in zip(T[C < hem], B[C < hem]):
                if b[:, 0].max() < x0 or b[:, 0].min() > x1 or b[:, 1].max() < y0_ or b[:, 1].min() > y1_: continue
                g = Polygon(b).intersection(shape)
                if g.is_empty or g.area < 1e-7: continue
                got += g.area; k = poly_tris(g); ab = np.linalg.solve(np.stack([b[1]-b[0], b[2]-b[0]], 1), (k.reshape(-1, 2)-b[0]).T).T; out.append((t[0]+ab[:, :1]*(t[1]-t[0])+ab[:, 1:]*(t[2]-t[0])).reshape(-1, 3, 3)+V(0, 0, .007))
            return Soup(np.concatenate(out), c, smooth=80, ink=180, hull=0, line=0) if got > .5*shape.area else None   # nobody prints half a star
        st = []; R = np.random.default_rng(5); k = 0
        for r_, y in enumerate(np.arange(-1.44, .20, .27)):
            for x in np.arange(-1.02, 1.1, .46)+(.23 if r_ % 2 else 0): f, c, a = ((star(.105), 'mustard', 30), (cloud(.15), 'bone', 8), (star(.085), 'mustard', 30), (moon(.095), 'mustard', 15))[(k+r_) % 4]; k += 1; st.append(print_(translate(rotate(f, R.uniform(-a, a), origin=(0, 0)), x+R.uniform(-.03, .03), y+R.uniform(-.03, .03)), c))
        return [q, back, Soup(lip, 'sheetlt', smooth=60, ink=180), *[x for x in st if x is not None]]
    W.node('duvetout', F, quilt(False)); W.node('duvetin', F, quilt(True)); W.cbox(F, 0, 0, 2*X, 2*Y, 0, .58, 'low'); W.cbox(F, 0, l/2+.13, 2*X, .18, 0, 1.16, 'low'); W.anchor('bed', F, (0, 0, .57)); W.anchor('bedside', F, (-X, -.10, 0), -90); W.anchor('under', F, (-X+.03, -.20, .15), -90)
    H = F.sub(0, l/2+.09, 0, 1.18) # what you want within reach at night
    W.add(H.sub(-.44, 0), lathe([(.07, 0), (.02, .05), (.02, .10)], 'trimin', 10), gball(.10, 'lampglow', 12, 9, glow=1).move(0, 0, .19).set(line=0)); W.lamp(H, (-.44, -.15, .3), 1.8, .7); W.add(H.sub(.44, -.01, 6), bevel(box(.24, .10, .14, 'coral'), .03, 2, smooth=40), box(.17, .01, .08, 'ink', hull=0).move(0, -.05, .035), *[box(.022, .006, .045, 'neonamber', glow=1, hull=0, line=0).move(x, -.056, .052) for x in (-.055, -.02, .025, .06)], *[gball(.035, 'chrome', 8, 6).move(s*.07, 0, .16).set(line=0) for s in (-1, 1)]); W.anchor('clock', H, (.44, 0, .1))
    W.add(H.sub(.10, .0), cyl(.055, .11, 'aqualt', 10, bev=.008), cyl(.058, .025, 'mustard', 10).move(0, 0, .11), *[gball(.016, 'neonteal', 6, 5, glow=1, hull=.3).move(x, y, z).set(line=0) for x, y, z in ((-.02, -.045, .05), (.025, -.042, .08))])

def playset(W, F):
    """a hand-me-down set, a console nobody has seen the first one of, and two paddles. F faces whoever is playing"""
    W.add(F, bevel(box(1.02, .44, .15, 'wood'), .02).move(0, .02, 0), *[box(.02, .02, .11, 'wooddk', hull=0).move(x, -.205, .02) for x in (-.17, .17)]); z = .15; w, h = .64, .46; o = np.array(rrect(w+.22, h+.10, .12, 3))+V(.05, 0); i = np.array(rrect(w, h, .13, 3)); G = F.sub(0, 0, 0, z+.28)
    W.add(G, bevel(box(w+.22, .34, h+.10, 'teal'), .06, 2, smooth=40, ink=50).move(.05, .06, -(h+.10)/2), frame2(np.array(rrect(w+.05, h+.05, .14, 3)), i, -.145, -.10, 'framedk', smooth=30, ink=40), panel(i, -.112, 'ink', ink=180, hull=0), *[cyl(.026, .025, k, 8).rot('x', 90).move(w/2+.08, -.115, zz) for zz, k in ((.14, 'mustard'), (.05, 'coral'))], *[box(.05, .01, .010, 'tealdk', hull=0).move(w/2+.08, -.115, -.06-.03*q) for q in range(4)])
    W.add(G, *[tube([(.05+s*.03, .08, .28), (.05+s*.17, .10, .50)], .009, 'chrome', 5, hull=.7) for s in (-1, 1)], *[gball(.02, 'coral', 6, 5).move(.05+s*.17, .10, .505).set(line=0) for s in (-1, 1)]); W.anchor('playtv', G, (0, -.118, 0), w=w-.02, h=h-.02); W.lamp(G, (0, -.5, 0), 1.6, .25); W.cbox(F, 0, .04, 1.02, .50, 0, .70, 'low')
    C = F.sub(-.02, -.50, 4); W.add(C, lathe([(.17, 0), (.19, .03), (.175, .07), (.10, .10), (.04, .105)], 'petal3', 18, smooth=40, ink=50), torus(.183, .012, 'bone', 20, 5, hull=.5).move(0, 0, .035), bevel(box(.13, .05, .05, 'coral'), .012).move(0, .03, .10), gball(.018, 'neonamber', 6, 5, glow=1).move(.09, -.07, .085).set(line=0), front(at(star2p(.03), 0, 0), -.004, .004, 'mustard').rot('x', -90).move(0, -.07, .102))
    for n, x, y, a in ((0, .30, -.86, 20), (1, -.34, -.90, -30)): W.node('paddle%d' % n, F.sub(x, y, a), *paddle(('coral', 'mustard')[n])); W.add(F, tube(bez([((x > 0)*.2-.1, -.55, .025), (x*.9, -.55, .012), (x*1.9, -.70, .012), (x+.02, y+.07, .02)], 9), .008, 'ink', 4, smooth=70, ink=180, hull=.5))
def paddle(c='coral'): return [bevel(box(.17, .09, .035, c), .016, 2, smooth=50, ink=60), cyl(.016, .035, 'ink', 7).move(-.045, 0, .03), gball(.022, 'bone', 8, 6).move(-.045, 0, .07).set(line=0), *[cyl(.015, .014, k, 8).move(x, y, .033) for x, y, k in ((.035, .015, 'neonteal'), (.06, -.012, 'mustard'))]]

def thinkbox(W, F):
    """the family's old computer, promoted upstairs. It has opinions about capital letters. F: on the desk"""
    W.add(F, bevel(box(.40, .26, .06, 'bone'), .02, 1), cyl(.05, .07, 'chrome', 9).move(0, .02, .06)); G = F.sub(0, .02, 0, .32); w, h = .46, .33; o, i = np.array(rrect(w+.10, h+.10, .14, 4)), np.array(rrect(w, h, .11, 4))
    W.add(G, loft([ring(np.array(rrect(w*.5, h*.5, .08, 4)), .24), ring(np.array(rrect(w*.95, h*.95, .12, 4)), .15), ring(o, .02), ring(o, -.05)][::-1], 'bone', caps=(False, True), smooth=44, ink=50).rot('x', -90), frame2(o, i, -.075, -.03, 'bone', smooth=30, ink=40), panel(i, -.045, 'ink', ink=180, hull=0), gball(.018, 'neonteal', 7, 5, glow=1).move(w/2-.01, -.08, -h/2-.02).set(line=0)); W.anchor('think', G, (0, -.052, 0), w=w-.01, h=h-.01); W.lamp(G, (0, -.3, 0), 1.0, .3)
    K = F.sub(0, -.27); W.add(K, bevel(box(.42, .15, .03, 'bonedk'), .012), *[cyl(.013, .013, ('bone', 'bone', 'coral', 'bone', 'aqua')[(q*3+r) % 5], 7, hull=.4).move(-.17+q*.0425, -.045+r*.04, .028) for q in range(9) for r in range(3)])

def wardrobe(W, F, w=1.14, d=.50, h=2.0, cr=None, c=('gasket', 'wallin2', 'trimin')):
    """seven yellow hoodies and a grown-up coat for emergencies"""
    cr = cr or crect
    o = cr(-w/2, w/2, 0, h, .22); i = cr(-w/2+.07, w/2-.07, .08, h-.07, .19); W.add(F, frame2(o, i, -d/2, d/2-.02, c[0], back=True, ink=34), panel(i, d/2-.04, c[1], ink=180), frame2(i, i*.999, -d/2+.02, d/2-.04, c[1], ink=180, hull=0, line=0), tube([(-w/2+.08, .02, 1.66), (w/2-.08, .02, 1.66)], .016, 'chrome', 7))
    def hang(x, c, k=1., tint=None): return [bevel(front(np.array([(-.15, -.62*k), (.15, -.62*k), (.15, -.20), (.25, -.44), (.29, -.40), (.20, -.10), (.05, -.05), (-.05, -.05), (-.20, -.10), (-.29, -.40), (-.25, -.44), (-.15, -.20)]), -.035, .035, c, smooth=36, ink=50), .015).rot('z', 78).move(x, .02, 1.62), torus(.028, .006, 'chrome', 10, 4, arc=.75, hull=.4).rot('x', 90).rot('z', 78).move(x, .02, 1.645).set(line=0)]
    for n, x in enumerate((-.40, -.30, -.20, -.10, 0., .10)): W.add(F, hang(x, 'hoodie'))
    W.add(F, hang(.24, 'plum', 1.25), hang(.36, 'cardig', .9), box(w-.16, d-.08, .03, c[2]).move(0, 0, .30), *[q.move(-.34, -.04, .33) for q in tub('sky', 'coral', .24)], bevel(box(.24, .13, .09, 'shoeo'), .03).rot('z', 60).move(.05, -.05, .33), bevel(box(.24, .13, .09, 'shoeo'), .03).rot('z', 100).move(.25, -.02, .33), gball(1, 'paper', 9, 6, sq=(.20, .14, .10)).move(-.20, -.04, .17).set(line=0), gball(1, 'coral', 8, 6, sq=(.13, .11, .08)).move(.10, -.06, .15).set(line=0), gball(.09, 'mustard', 9, 7).move(.34, -.02, .18).set(line=0))
    for s, n in ((-1, 'wardL'), (1, 'wardR')):
        H = w/2-.02; pv = (s*H, -d/2-.012, 0); a = cr(-H, H, .03, h-.02, .21); half = np.array([p for p in Polygon(a).intersection(sbox(*((-9, -9, -.004, 9) if s < 0 else (.004, -9, 9, 9)))).exterior.coords][:-1])[::-1]; q = [front(half if shapely_ccw(half) else half[::-1], -d/2-.035, -d/2-.002, c[0], ink=34), bevel(box(.03, .05, .26, 'chrome'), .01).move(s*.07, -d/2-.06, .92)]
        q += ([front(at(star2p(.09), -.30, 1.52), -d/2-.042, -d/2-.034, 'mustard', hull=0, line=.7), front(at(circ(.07, 12), -.20, 1.22), -d/2-.042, -d/2-.034, 'petal', hull=0, line=.7), front(at(octo(.16, .10, .03, .03), -.34, .62), -d/2-.042, -d/2-.034, 'aqua', hull=0, line=.7)] if s < 0 else [front(at(circ(.085, 14), .28, 1.36), -d/2-.042, -d/2-.034, 'lime', hull=0, line=.7), front(at(octo(.20, .13, .04, .04), .22, .52), -d/2-.042, -d/2-.034, 'bone', hull=0, line=.7)]); W.node(n, F, *q, pivot=pv)
    W.add(F, *[q.move(-.22, 0, h+.0) for q in (bevel(box(.46, .34, .20, 'coraldk'), .04), box(.14, .04, .03, 'mustard').move(0, -.18, .11))], *[q.rot('z', 12).move(.26, .02, h) for q in (bevel(box(.30, .28, .17, 'wood'), .01), box(.31, .06, .172, 'bonedk', hull=0))]); W.cbox(F, 0, 0, w, d+.04, 0, h, 'low'); W.anchor('wardrobe', F, (0, -d/2, 0))
def shapely_ccw(p): x, y = np.asarray(p)[:, 0], np.asarray(p)[:, 1]; return float((x*np.roll(y, -1)-np.roll(x, -1)*y).sum()) > 0

def mop(k=1.): # Captain Mop, Friend of the Clean: a man, a cape, a mop
    return [q.scale(k) for q in (cyl(.055, .02, 'ribdk', 10), box(.05, .035, .06, 'coral').move(0, 0, .02), lathe([(.030, .08), (.045, .13), (.036, .17)], 'aqua', 8, smooth=40), gball(1, 'petal2', 9, 7, sq=(.040, .036, .042)).move(0, 0, .205).set(line=0), front(np.array([(-.045, .06), (.045, .06), (.03, .17), (-.03, .17)]), .030, .040, 'coral'), cyl(.006, .24, 'wood', 5).move(.065, -.01, .02), gball(1, 'bone', 8, 5, sq=(.035, .03, .028)).move(.065, -.01, .27).set(line=0), box(.075, .015, .02, 'mustard', hull=0).move(0, -.030, .205))]
def globe(): return [cyl(.07, .035, 'wood', 12), gball(.075, 'aqualt', 14, 10).move(0, 0, .10).set(line=0), gball(1, 'bone', 9, 6, sq=(.045, .045, .012), hull=.4).move(0, 0, .085).set(line=0), torus(.05, .008, 'mustard', 14, 4, hull=.3).rot('x', 14).move(0, 0, .11).set(line=0)]
def treasures(W, F, w=1.04, h=1.52, d=.36, body=None):
    """his. Two cubbies are being kept for something good. Anchors keep0..5 are where it goes"""
    z = [.06, .55, 1.03]
    if body: body(W, F, w, h, d, z)
    else: o = crect(-w/2, w/2, 0, h, .20); i = crect(-w/2+.06, w/2-.06, .06, h-.06, .17); W.add(F, frame2(o, i, -d/2, d/2, 'trimin', back=True, ink=34), panel(i, d/2-.02, 'wallmint', ink=180)); W.add(F, *[box(w-.12, d-.04, .035, 'trimin').move(0, .01, q-.035) for q in z[1:]], box(.035, d-.05, .45, 'trimin').move(-.02, .01, .55))
    b, l = books(7, 4, .25); W.add(F, *[q.move(-w/2+.10, 0, z[0]) for q in b]); b, l = books(4, 9, .22); W.add(F, *[q.rot('y', 90).move(.16, 0, z[0]+.23) for q in b]); [W.add(F, box(.17, .23, .012, k, hull=.5).rot('z', a).move(.30, -.02, z[0]+.003+.013*n)) for n, (k, a) in enumerate((('coral', 4), ('mustard', -7), ('sky', 10), ('petal', -3), ('lime', 6)))]
    W.add(F, *[q.move(-.36, -.02, z[1]) for q in mop(1.05)], *[q.rot('z', 20).move(-.17, .03, z[1]) for q in mop(.80)], *[q.move(.33, 0, z[2]) for q in globe()], *[q.move(-.34, 0, h) for q in (gball(.11, 'petal3', 12, 9).move(0, 0, .11).set(line=0), torus(.17, .012, 'bone', 18, 4).rot('x', 22).move(0, 0, .11).set(line=0))])
    [W.anchor('keep%d' % n, F, p) for n, p in enumerate(((.13, -.02, z[1]), (.34, -.02, z[1]), (-.33, -.02, z[2]), (-.10, -.02, z[2]), (.10, -.02, z[2]), (.05, -.02, h), (.30, -.02, h)))]; W.cbox(F, 0, 0, w, d, 0, h, 'low'); W.anchor('treasures', F, (0, -d/2, 0))
def sock(c='coral'): return [tube(bez([(0, 0, .035), (.06, .02, .03), (.12, .02, .03), (.15, -.07, .03)], 7), .032, c, 7, smooth=60, ink=180, rs=[.034, .036, .034, .032, .036, .036, .030, .018])]
def mess(W, U):
    """not tidied; never was"""
    W.add(U.sub(-.70, -.62, 40), *sock('sky')); W.add(U.sub(-2.35, .55, 100), *sock('mustard')); T = U.sub(-2.45, -3.0, 20); W.add(T, gball(.17, 'coral', 14, 10).move(0, 0, .17).set(line=0), torus(.172, .014, 'bone', 18, 5).rot('x', 60).move(0, 0, .17).set(line=0), bevel(box(.16, .16, .16, 'mustard'), .02).rot('z', 20).move(.02, .42, 0), bevel(box(.16, .16, .16, 'aqua'), .02).rot('z', -10).move(.20, .34, 0), bevel(box(.16, .16, .16, 'petal'), .02).rot('z', 40).move(.10, .38, .16)); W.ccyl(T, 0, 0, .17, 0, .30, 'low')
    P = U.sub(-.10, -3.35, 0); W.add(P, plate_(.13), front(np.array([(-.05, 0), (.06, 0), (.03, .05), (-.02, .045)]), -.03, .0, 'crust').move(0, 0, .014), *[q.move(.24, .04, 0) for q in mug('sky')]); C = U.sub(-1.75, .12, 180); W.add(C, bevel(front(np.array([(-.17, .56), (.17, .56), (.235, .74), (.17, .97), (-.17, .97), (-.235, .74)]), .285, .345, 'hoodie', smooth=40, ink=50), .02), gball(1, 'hoodie', 10, 7, sq=(.12, .06, .09)).move(0, .35, .93).set(line=0), *[tube(bez([(s*.19, .31, .90), (s*.27, .33, .72), (s*.22, .36, .50)], 6), .042, 'hoodie', 8, smooth=60, ink=180) for s in (-1, 1)])
def ceilingstars(W, F, z, seed=2):
    rg = random.Random(seed)
    for x, y, r in ((-.42, .55, .075), (-.15, .86, .05), (.18, .70, .06), (.44, .42, .09), (.30, .02, .05), (-.05, .30, .055), (-.50, .08, .05), (.55, .85, .045), (-.62, .80, .04), (.02, -.35, .05), (-.36, -.40, .065), (.42, -.45, .055)): W.add(F, plate(Polygon(star2p(r)), -.012, 0, 'bulbon', glow=1, hull=0, bottom=True, line=0).rot('z', rg.uniform(0, 70)).move(x, y, z))
def paper_(W, F, name, w, h, a=0, frame='bone'): # what's on it is drawn by the game
    G = F.sub(0, 0, 0, 0); W.add(G, box(w+.05, .02, h+.05, frame, hull=.8).move(0, -.005, -.025).rot('y', a, (0, 0, h/2))); W.anchor(name, G, (0, -.018, h/2), w=w, h=h, tilt=a)
def picture(W, F, name, w, h, c='wood'): W.add(F, frame2(rectp(w+.12, h+.12, 0, -.06), rectp(w, h), -.045, .0, c, ink=34), panel(rectp(w, h), -.012, 'paper', ink=180)); W.anchor(name, F, (0, -.02, h/2), w=w, h=h, tilt=0)

# ------------------------------------------------------------------ loose things
def tin(): return [bevel(box(.34, .22, .13, 'aquadk'), .02), box(.30, .18, .01, 'ink', hull=0, line=0).move(0, 0, .125), *[gball(r, k, 7, 5).move(x, y, .13).set(line=0) for x, y, r, k in ((-.09, .03, .03, 'coral'), (.02, -.04, .022, 'mustard'), (.10, .03, .035, 'petal3'))], box(.12, .09, .006, 'paper', hull=.4).rot('z', 20).move(-.02, .03, .13)]
def tinlid(): return [bevel(box(.36, .24, .035, 'aqua'), .012), front(at(star2p(.05), 0, 0), -.004, .004, 'mustard', hull=.3).rot('x', -90).move(0, 0, .038)]
def underarm(): # whatever it is, it has beautiful manners
    P = bez([(0, 0, 0), (0, -.18, .02), (0, -.34, .05), (0, -.46, .02)], 14); q = [tube(P, .042, 'plum', 9, smooth=70, ink=180, rs=np.linspace(.050, .036, 15))]; [q.append(tube(P[k:k+2], .046, 'mint', 9, smooth=70, ink=180, hull=.8, rs=[.050-.001*k, .049-.001*k])) for k in range(1, 13, 3)]
    return q+[gball(1, 'plum', 10, 7, sq=(.060, .055, .045)).move(0, -.48, .02).set(line=0), *[tube(bez([(x*.5, -.51, .02), (x, -.565, .025), (x*1.05, -.60, .0)], 5), .020, 'plumlt', 7, smooth=70, ink=180, rs=[.024, .024, .022, .020, .017, .010]) for x in (-.045, 0, .045)]]
def medal(): return [front(np.array([(-.05, .24), (-.015, .24), (.02, .10), (-.01, .10)]), -.004, .004, 'coral', hull=.6), front(np.array([(.05, .24), (.015, .24), (-.02, .10), (.01, .10)]), -.008, 0, 'sky', hull=.6), cyl(.055, .014, 'gold', 14, bev=.004).rot('x', 90).move(0, .007, .055), front(at(star2p(.032), 0, .055), -.014, -.006, 'bone', hull=0)]
def bud(): # a bit of Dolores, on loan
    return [cyl(.060, .125, 'aqualt', 12, bev=.012), cyl(.050, .02, 'mustard', 12).move(0, 0, .125), gball(1, 'dough', 10, 7, sq=(.046, .046, .040), hull=.6).move(0, -.030, .055).set(line=0), *[gball(.010, 'ink', 6, 5, hull=0).move(x, -.075, .066).set(line=0) for x in (-.017, .017)], front(np.array([(-.012, .044), (.012, .044), (.006, .036), (-.006, .036)]), -.079, -.074, 'mouthdk', hull=0, line=0)]
def cup(): return [bevel(box(.10, .10, .035, 'trimin'), .008), cyl(.012, .06, 'gold', 8).move(0, 0, .035), lathe([(.02, .085), (.065, .13), (.072, .19), (.060, .19), (.05, .14), (.01, .10)], 'gold', 14, smooth=40, ink=60), *[tube(bez([(s*.064, 0, .175), (s*.115, 0, .17), (s*.10, 0, .12), (s*.052, 0, .115)], 6), .008, 'gold', 6, hull=.7) for s in (-1, 1)], front(at(star2p(.028), 0, .155), -.080, -.066, 'pep', hull=.3)]
def tglobe(): return [cyl(.075, .035, 'mwalldk', 12), *[box(.026, .026, h, 'mwalllt', hull=.5).move(x, y, .035) for x, y, h in ((-.024, .0, .085), (.012, .014, .11), (.026, -.018, .062))], *[box(.006, .003, .006, 'window', glow=1, hull=0, line=0).move(x, y, z) for x, y, z in ((-.024, -.015, .07), (-.024, -.015, .10), (.012, -.001, .12), (.026, -.033, .07), (.026, -.033, .085))], torus(.066, .008, 'aqualt', 18, 4, hull=.4).rot('x', 90).move(0, 0, .098).set(line=0), torus(.066, .008, 'aqualt', 18, 4, hull=.4).rot('x', 90).rot('z', 90).move(0, 0, .098).set(line=0)]
def pip(): return [lathe([(.040, 0), (.060, .075), (.052, .075), (.036, .02)], 'coral', 11, smooth=30, ink=50), cyl(.050, .008, 'soil', 11, hull=0).move(0, 0, .060), tube([(0, 0, .06), (.004, 0, .115)], .006, 'leaf', 5, hull=.5), *[gball(1, 'lime', 7, 5, sq=(.030, .016, .008), hull=.6).rot('y', s*-24).move(s*.026, 0, .122).set(line=0) for s in (-1, 1)]]
def bowl_(): return [lathe([(.055, 0), (.11, .07), (.10, .07), (.045, .014)], 'mustard', 12, smooth=40, ink=60), cyl(.094, .006, 'milk', 12, hull=0).move(0, 0, .055), *[torus(.020, .008, k, 8, 4, hull=.4).move(x, y, .066).set(line=0) for x, y, k in ((-.04, .02, 'coral'), (.03, .04, 'neonteal'), (.02, -.04, 'petal3'), (-.03, -.045, 'mustard'))]]
def spoon(): return [cyl(.006, .13, 'chrome', 5, hull=.7), gball(1, 'chrome', 8, 5, sq=(.020, .010, .028), hull=.7).move(0, 0, -.015).set(line=0)]
def comic(c='coral'): return [bevel(box(.20, .008, .27, c), .002).move(-.103, 0, -.13).rot('z', -14), bevel(box(.20, .008, .27, 'paper'), .002).move(.103, 0, -.13).rot('z', 14)]
def specs(c='ink'): # when your eyes are that far apart, so is everything
    return [*[torus(.118, .016, c, 22, 7, smooth=60).rot('x', 90).move(x, 0, 0) for x in (-.30, .30)], *[cyl(.112, .008, 'glassblue', 20, hull=0).rot('x', 90).move(x, .004, 0).set(line=0) for x in ()], tube(bez([(-.185, 0, .02), (-.07, -.005, .055), (.07, -.005, .055), (.185, 0, .02)], 7), .013, c, 6), *[tube([(s*.415, 0, .02), (s*.45, .10, .03)], .012, c, 6) for s in (-1, 1)]]
def basket(): return [lathe([(.17, 0), (.23, .20), (.24, .20), (.24, .23), (.215, .23), (.16, .02)], 'mustard', 14, smooth=30, ink=50), *[torus(.185+k*.028, .008, 'wood', 18, 4, hull=.3).move(0, 0, .05+k*.06) for k in range(3)], *[gball(1, c, 9, 6, sq=(.10, .09, .07)).move(x, y, .21).set(line=0) for x, y, c in ((-.08, .03, 'sheet'), (.07, -.05, 'coral'), (.05, .09, 'aqua'), (-.04, -.09, 'petal3'))], tube(bez([(.10, -.12, .24), (.19, -.17, .22), (.24, -.19, .10)], 6), .030, 'sheet', 6)]
def spanner(): return [bevel(box(.035, .018, .22, 'chrome'), .006).move(0, 0, 0), torus(.040, .015, 'chrome', 12, 5).rot('x', 90).move(0, .009, .25), torus(.028, .012, 'chrome', 10, 5).rot('x', 90).move(0, .009, -.02)]
def fork(): return [cyl(.006, .12, 'chrome', 5, hull=.6), box(.034, .007, .022, 'chrome', hull=.6).move(0, 0, .12), *[cyl(.004, .035, 'chrome', 4, hull=.5).move(x, 0, .138) for x in (-.013, 0, .013)], gball(.019, 'pep', 7, 5, hull=.6).move(0, 0, .172)]
def wheel(): return [plate_(.13, 'aqualt').rot('x', 90), front(at(star2p(.045), 0, 0), -.012, -.002, 'mustard', hull=.3)]
def den(W, F): # F: the middle of the cushion, opening towards -y. Sign by the owner
    W.add(F, soft_(.50, .46, .15, 'aqua', .07)); W.ccyl(F, 0, 0, .2, 0, .14, 'low'); rug(W, F.sub(0, -.05), circ(.60, 16), 'plumlt', 'petal3')
    for x, w, c, z in ((-.56, .40, 'petal3', 1.72), (.74, .24, 'mustard', 1.18)): W.add(F, bevel(box(w, .035, z-.05, c), .014).move(x, -.62, .05), *[front(at(star2p(.055), x+a, b), -.645, -.637, 'bone', hull=0, line=0) for a, b in ((-.09, .35), (.07, .70), (-.05, 1.0))])
    W.add(F, tube(bez([(-.72, -.64, 1.76), (-.2, -.66, 1.44), (.3, -.66, 1.30), (.72, -.64, 1.22)], 10), .008, 'ink', 5, hull=.4), *[gball(.034, c, 8, 6, glow=1).move(x, -.67, z).set(line=0) for x, z, c in ((-.40, 1.50, 'lampglow'), (-.12, 1.38, 'neonteal'), (.14, 1.30, 'lampglow'), (.40, 1.23, 'petal3'))], *[bevel(box(.17, .13, .02, c), .004).rot('z', a).move(.36, .10, .02*i) for i, (c, a) in enumerate((('coral', 8), ('sheet', -12), ('mustard', 20)))])
    W.anchor('den', F, (0, 0, .15)); paper_(W, F.sub(-.55, -.645, 3, 1.16), 'densign', .34, .26, -4)
BITS = dict(specs=specs, basket=basket, spanner=spanner, fork=fork, wheel=wheel, jelly=jelly, banana=lambda: banana().rot('x', 90), cake=lambda: [q.move(-.08, 0, 0) for q in cake()], sandwich=sandwich, tub=tub, pickle=pickle, milk=milkcone, lettuce=lettuce, biscuit=biscuit, jar=jar, jarlid=jarlid, cereal=boxofbits, cereal2=lambda: boxofbits('coral', 'aqua'), bowl=bowl_, spoon=spoon, mug=mug, mop=lambda: mop(1.1), globe=globe, tin=tin, tinlid=tinlid, underarm=underarm, medal=medal, comic=comic, paddle=paddle, sock=sock, bud=bud, cup=cup, tglobe=tglobe, pip=pip)
if __name__ == '__main__':
    from bake import loose
    loose("homebits.glb", {k: list(flat([f()])) for k, f in BITS.items()})
