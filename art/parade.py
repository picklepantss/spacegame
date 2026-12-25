"""The Parade: a row of shops with people living over them, and a tram halt on the roof.

Nobody comes here for anything in particular. WASH is warm, HATS will fit anybody (it's a point of honour), and BEDS has been demonstrating
the same bed since Tuesday.
"""
from lane import *
garden.LETTERS.update(B=[[(0, .5), (0, 1), (.40, 1), (.56, .88), (.56, .64), (.40, .52), (0, .52)], [(.40, .52), (.62, .40), (.62, .13), (.42, 0), (0, 0), (0, .52)]], C=[[(.60, .80), (.48, .96), (.31, 1), (.12, .90), (0, .5), (.12, .10), (.31, 0), (.48, .04), (.60, .20)]], K=[[(0, 0), (0, 1)], [(.60, 1), (0, .45), (.62, 0)]])

def awning(W, F, x, w, z, c, c2, d=1.05, n=7):
    """a canvas lip over the pavement, for the weather nobody has"""
    p = np.array([(0, .10), (-.10, .16), (-d*.72, -.20), (-d, -.46), (-d, -.62)]); G = F.sub(x, 0, 0, z)
    for i in range(n): a, b = -w/2+w*i/n, -w/2+w*(i+1)/n; W.add(G, loft([np.column_stack([np.full(5, a), p]), np.column_stack([np.full(5, b), p])], c if i % 2 == 0 else c2, caps=(i == 0, i == n-1), smooth=30, ink=40, hull=1. if i in (0, n-1) else .6))
def drum(W, F, x, z, r=.30, k=0):
    """somebody else's washing, going round"""
    G = F.sub(x, 0, 0, z); W.add(G, bevel(box(.78, .34, .76, 'bone'), .04).move(0, .17, -.38), torus(r, .045, 'chrome', 18, 6).rot('x', 90), front(circ(r-.03, 16), .02, .04, ('glassblue', 'aqua', 'aqualt')[k % 3], glow=1, smooth=20, hull=0), *[gball(1, c, 7, 5, sq=(.09, .02, .06), hull=.3).move(q, -.0, w_) for q, w_, c in ((-.08, -.10, 'coral'), (.09, -.05, 'mustard'), (.0, .05, 'petal2'))], box(.5, .02, .05, 'edge', hull=0).move(0, -.01, .31))
def hat(W, F, k):
    """k: 0 for a head like a hammer, 1 for three heads, 2 for an eye on a stalk, 3 for somebody very pointed"""
    st = cyl(.025, .46, 'trimin', 6), cyl(.13, .03, 'trimin', 10)
    if k == 0: W.add(F, *st, lathe([(.40, 0), (.41, .03), (.26, .06), (.24, .20), (.10, .25)], 'coral', 18, smooth=40).scale(1.).move(0, 0, .46), box(.70, .12, .03, 'coral').move(0, 0, .46), torus(.255, .02, 'bone', 18, 5).move(0, 0, .53))
    elif k == 1: W.add(F, box(.03, .03, .40, 'trimin'), cyl(.16, .03, 'trimin', 10), tube([(-.34, 0, .40), (.34, 0, .40)], .02, 'trimin', 5), *[q.move(x, 0, .40) for x in (-.34, 0, .34) for q in (lathe([(.17, 0), (.17, .02), (.10, .03), (.10, .17+.05*(x == 0)), (.0, .18+.05*(x == 0))], 'edge', 12, smooth=30), torus(.105, .014, 'mustard', 12, 4).move(0, 0, .05))])
    elif k == 2: W.add(F, *st, *[q.move(x, 0, .46) for x in (-.12, .12) for q in (lathe([(.09, 0), (.09, .015), (.05, .025), (.05, .10), (0, .11)], 'petal', 10, smooth=30),)])
    else: W.add(F, *st, lathe([(.24, 0), (.24, .02), (.12, .04), (.02, .74), (0, .75)], 'mustard', 14, smooth=30).move(0, 0, .46), gball(.05, 'bone', 7, 5).move(0, 0, 1.22))
def row(W, F):
    """three shops, two flats. F: the middle of it, front to the street"""
    home(W, 0); w, d, H = 10.8, 7.0, 3.36; A = Shell(W, F, rect(-w/2, -d/2, w/2, d/2, (.9, .9, .7, .7)), 0, H, WARM, [(0, .10), (.20, .10), (.27, 0), (H-.25, 0), (H, -.20)], cl=.42, inside=('floorin', 'wallcream', 'ceilin')); f = -d/2; D_ = ((-3.90, 'shopa', 'coral'), (.98, 'shopb', 'dooryellow'), (2.24, 'shopc', 'coral')); W_ = ((-3.14, -1.30), (-1.62+.70, .28), (2.98, 4.52))
    W_ = ((-3.14, -1.02), (-.72, .32), (2.90, 4.46))
    for x, n, c in D_: door(A, fs(A, x), .94, 2.16, c, n, plates=False, glass=True, lock=True, y=(.20, .28))
    for a, b in W_: A.window(fs(A, a), fs(A, b), .62, 2.40, .16, 0, splay='edgedk')
    A.window(ls(A, 1.6), ls(A, .1), 1.0, 2.0, .3, 3); A.window(rs(A, -1.4), rs(A, .6), 1.0, 2.0, .3, 3); A.raise_(); A.walls(); A.roof(); W.floors += [(F, A.p, 0, H)]
    B = upper(W, F, -5.15, -4.35, .15, 3.2, H-.16, 3.25, WARM); lookout(B, lw(B, -2.3), rs(B, -3.0), .92, 2.52); C = upper(W, F, .75, -4.0, 5.2, 3.2, H-.16, 3.0, ROSE, ch=(1.1, 1.3, .7, .7), under=.6); C.window(fs(C, 1.75), fs(C, 4.0), .95, 2.3, .34); C.window(rs(C, -1.6), rs(C, .6), 1.0, 2.2, .3, 3); B.raise_(); C.raise_(); B.col(); C.col(); band(B, .52, .80); band(B, 2.62, 2.80); band(C, .52, .74); band(C, 2.42, 2.58)
    strip(A, fs(A, 1.61), .20, .30, 3.0); strip(A, fs(A, -.87), .16, .30, 3.0); A.seams(ls(A, -1.8), rs(A, 1.6), bs(A, 2), bs(A, -2)); B.seams(ls(B, 1.0), bs(B, -1.0), z=(.8, None)); C.seams(rs(C, 1.6), z=(.74, None))
    for x, w_, t, c, c1, c2, sc in ((-2.42, 3.65, 'WASH', 'neonteal', 'edge', 'awnwhite', .40), (.38, 2.10, 'HATS', 'neonamber', 'mustard', 'awnwhite', .32), (3.15, 2.95, 'BEDS', 'neonpink', 'awnred', 'awnwhite', .36)):
        awning(W, F.sub(0, f+.02), x, w_, 2.66, c1, c2, .95, 7 if w_ > 3 else 5); S_ = F.sub(x, f-.24, 0, 2.86); W.add(S_, *[q for q in garden.word(t, sc, c, .030, .22, -.02)]); W.glowat(S_, (0, -.15, sc/2), 1.1, 'halo', {'neonteal': '#7fe0d0', 'neonamber': '#ffd98a', 'neonpink': '#ff9ac0'}[c]); W.lamp(F, (x, f-1.0, 2.0), 4.4, .75)
    # what's in the windows. The back of each shop is a wall, because it's late and they've gone home
    home(W, 21); G = F.sub(0, 0, 0, .06); boards(W, G, bay(A)); partition(W, F, -5.1, -.4, 5.1, -.4, .06, H-.4, c='wallcream'); partition(W, F, -.87, f+.35, -.87, -.4, .06, H-.4, c='wallmint'); partition(W, F, 1.61, f+.35, 1.61, -.4, .06, H-.4, c='wallrose'); K = G.sub(0, -.62)
    for i in range(4): drum(W, K.sub(-4.55+i*.84, 0), 0, 1.0, k=i); drum(W, K.sub(-4.55+i*.84, 0), 0, 1.80, k=i+1)
    W.add(G.sub(-2.6, -2.45, 180), bevel(box(1.7, .40, .08, 'coral'), .02).move(0, 0, .40), *[cyl(.03, .4, 'chrome', 6).move(x, 0, 0) for x in (-.7, .7)]); who(W, G.sub(-2.95, -2.42, 180, .40), 0, 'mustard', .92); who(W, G.sub(-2.15, -2.42, 165, .40), 2, 'sky', .74); W.add(G.sub(-3.6, -2.0), lathe([(.20, 0), (.28, .30), (.30, .32), (.27, .30)], 'petal3', 12), gball(1, 'bone', 8, 6, sq=(.24, .2, .14)).move(0, 0, .32)); spot(W, G, -2.6, -1.8, 2.78, 1.0, 4.6)
    W.add(G.sub(-.2, -2.2), bevel(box(1.5, .9, .34, 'wood'), .03)); [hat(W, G.sub(x, y, a, z), k) for x, y, z, a, k in ((-.55, -2.35, .34, 10, 0), (.25, -2.45, .34, -8, 3), (-.1, -1.9, .34, 0, 1), (.55, -1.95, .34, 20, 2))]; shelves(W, G.sub(.3, -.62), 1.8, 1.9, 3, 131); spot(W, G, .2, -1.8, 2.78, 1.0, 4.4); who(W, G.sub(1.05, -1.1, 14, .02), 1, 'petal2', 1.0)
    Bd = G.sub(3.62, -1.95, 78); W.add(Bd, soft_(2.1, 1.25, .30, 'trimin', .06), soft_(2.0, 1.18, .24, 'bone', .08).move(0, 0, .28), soft_(.44, .9, .18, 'aqualt', .08).move(-.74, 0, .50), soft_(1.3, 1.24, .16, 'petal3', .07).move(.32, 0, .50), gball(1, 'fernlt', 12, 9, sq=(.21, .19, .18)).move(-.70, -.04, .74), gball(1, 'petal3', 12, 8, sq=(.60, .34, .20)).move(.12, 0, .62), bevel(box(.10, 1.3, .95, 'coral'), .04).move(-1.08, 0, 0)); W.add(G.sub(4.35, -2.75), *floorlamp()) if False else None; spot(W, G, 3.4, -1.7, 2.78, 1.0, 4.6); W.add(G.sub(3.35, -.60, 0, 1.75), *garden.word('Z', .42, 'neonamber', .024, .2, -.06), *[q.move(-.55, 0, -.22) for q in garden.word('Z', .30, 'neonamber', .02, .2, -.06)], *[q.move(-.95, 0, -.36) for q in garden.word('Z', .20, 'neonamber', .016, .2, -.06)])
    # upstairs
    U = F.sub(0, 0, 0, H-.16+.42); boards(W, U, bay(B)); T = U.sub(-2.6, -2.7); roundtable(W, T, .9, .70, 'bone', seed=9); pumpkin(W, T, 0, 0, 1.80, .46, 'coral', 1.05, .3); W.add(T.sub(-1.25, .1, 80), *seat(.44, 'cushion', .20)); who(W, T.sub(-1.25, .1, 70, .34), 1, 'aqualt', 1.0); W.add(T.sub(1.2, .3, -80), *seat(.44, 'cushion', .20)); who(W, T.sub(1.2, .3, -70, .34), 0, 'petal', 1.0); shelves(W, U.sub(-2.6, 2.5), 2.6, 1.9, 4, 133); kitchen(W, U.sub(-1.2, 2.3), 2.0) if False else None
    boards(W, U, bay(C), c='floorin2'); V_ = U.sub(2.9, -2.4); W.add(V_.sub(.3, .5, -10), *armchair('sage')); who(W, V_.sub(.3, .42, -6, .40), 2, 'coral', 1.05); pumpkin(W, V_, -.3, .1, 1.78, .40, 'mustard', .9, .25); shelves(W, U.sub(3.0, 2.5), 2.4, 1.9, 4, 134); home(W, 0)
    # outside, where the furniture has ended up
    W.add(F.sub(-2.3, f-.72), bevel(box(2.0, .42, .08, 'wood'), .02).move(0, 0, .44), *[box(.08, .36, .44, 'edgedk').move(x, 0, 0) for x in (-.8, .8)]); W.cbox(F, -2.3, f-.72, 2.0, .42, 0, .52, 'low'); W.anchor('washbench', F, (-2.3, f-.72, .52)); W.add(F.sub(4.75, f-.55, -12), *[q.rot('x', -9) for q in (bevel(box(1.15, .20, 1.75, 'bone'), .07), *[box(.02, .21, 1.6, 'aqua', hull=0).move(x, 0, .07) for x in (-.34, 0, .34)])]); W.cbox(F, 4.75, f-.5, 1.2, .4, 0, 1.7, 'low')
    pot(W, F.sub(-4.75, f-.55), 'edge', crozier, 1.0); pot(W, F.sub(1.62, f-.45), 'coral', strap, .9); return A, B, C
def halt(W, F, deck=8.95, roof=6.52):
    """the stop: a platform on the roof, a shelter, a clock that is right about something, and a spiral stair for people who like to arrive out of breath"""
    W.add(F, bevel(plate(Polygon(plan([(-3.3, -1.5, .5), (3.3, -1.5, .5), (3.3, 1.5, .2), (-3.3, 1.5, .2)])), deck-.22, deck, 'plaza', side='edge', ink=34, bottom=True), .02), *[cyl(.10, deck-.22-roof, 'edge', 8).move(x, y, roof) for x in (-2.8, 0, 2.8) for y in (-1.1, 1.1)]); W.cbox(F, 0, 0, 6.6, 3.0, deck-.22, deck, 'floor'); terrace_rail(W, F, [(3.2, 1.3), (3.2, -1.4), (-2.0, -1.4)], deck, .95, 'edge')
    S = F.sub(.6, -.65, 0, deck); W.add(S, *[box(.10, .10, 2.3, 'edgedk').move(x, .35, 0) for x in (-1.5, 1.5)], loft([np.array([(x, -.75, 2.18), (x, .75, 2.36), (x, .75, 2.48), (x, -.75, 2.30)]) for x in (-1.9, 1.9)], 'coral', smooth=20, ink=34), bevel(box(2.4, .42, .08, 'wood'), .02).move(0, -.05, .44), *[box(.08, .34, .44, 'edgedk').move(x, -.05, 0) for x in (-1.0, 1.0)], front(crect(-.8, .8, -.05, .05, .02), -.02, .02, 'lampglow', glow=1, hull=.5).rot('x', -90).move(0, 0, 2.16)); W.lamp(S, (0, .3, 1.8), 5.0, .8); W.glowat(S, (0, .2, 2.0), 1.4)
    N = F.sub(-2.75, -1.15, 0, deck); W.add(N, cyl(.05, 2.7, 'edgedk', 7), cyl(.46, .10, 'tram', 20).rot('x', 90).move(0, .05, 2.7), cyl(.38, .02, 'bone', 20, hull=0).rot('x', 90).move(0, -.055, 2.7), tube([(-.12, -.08, 2.86), (.02, -.08, 2.92), (.12, -.08, 2.84), (.10, -.08, 2.74), (-.01, -.08, 2.70), (.12, -.08, 2.65), (.13, -.08, 2.54), (.02, -.08, 2.46), (-.13, -.08, 2.52)], .032, 'ink', 5, hull=.3)); W.glowat(N, (0, -.2, 2.7), .9); W.anchor('halt', F, (0, 0, deck))
def spiral(W, F, z1, r=1.15, turns=1.75, n=30):
    """a stair with one idea"""
    W.add(F, cyl(.11, z1+1.1, 'edgedk', 9)); W.ccyl(F, 0, 0, .14, 0, z1+1.0); P = []
    for i in range(n):
        a = i/n*turns*TAU; z = z1*(i+1)/n; W.add(F, plate(Polygon([(.10*math.cos(a), .10*math.sin(a)), (r*math.cos(a), r*math.sin(a)), (r*math.cos(a+.40), r*math.sin(a+.40)), (.10*math.cos(a+.4), .10*math.sin(a+.4))]), z-.06, z, 'plaza', side='edge', ink=34, bottom=True)); P.append((r*math.cos(a+.2), r*math.sin(a+.2), z))
        W.col(F, [(.10*math.cos(a), .10*math.sin(a)), (r*math.cos(a), r*math.sin(a)), (r*math.cos(a+.42), r*math.sin(a+.42)), (.10*math.cos(a+.42), .10*math.sin(a+.42))], z-.10, z, 'low')
    P = np.array(P); W.add(F, tube(P+V(0, 0, .92), .035, 'edge', 6, smooth=60, ink=180), *[tube([p, p+V(0, 0, .92)], .018, 'edgedk', 4) for p in P[::2]], tube(P-V(0, 0, .10), .06, 'edge', 6, smooth=60, ink=180))
