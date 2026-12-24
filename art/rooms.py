"""What people keep indoors. Everything stands on z = 0 with its front towards -y; sizes suit a boy of 1.35 m and his rather larger parents."""
from shell import *
from flora import pot, leafy, curl_plant, bulb_plant
from props import star2p
from kit import _quads as _q, ball as gball
from shapely.geometry import Polygon, Point, LineString, box as sbox

R0 = dict(smooth=40, ink=40)
def soft_(w, d, h, c, b=.09, seg=2): return bevel(box(w, d, h, c), b, seg, smooth=50, ink=60)
def boards(W, F, poly, z=.0, c='floorin2', step=.42, along='x', w=.45):
    """a floor of long warm boards"""
    x0, y0, x1, y1 = poly.bounds; W.add(F, plate(poly, z, z+.012, c, ink=180, line=0, hull=0))
    for v in np.arange((y0 if along == 'x' else x0)+step, y1 if along == 'x' else x1, step):
        g = LineString([(x0-1, v), (x1+1, v)] if along == 'x' else [(v, y0-1), (v, y1+1)]).intersection(poly)
        for l in (g.geoms if hasattr(g, 'geoms') else [g]):
            if l.length > .1: W.line(F, [(*p, z+.016) for p in l.coords], w)
def rug(W, F, p2, c, c2, z=.02, k=.86): W.add(F, plate(Polygon(p2), z, z+.018, c, ink=60, hull=.5), plate(Polygon((p2-p2.mean(0))*k+p2.mean(0)), z+.018, z+.022, c2, ink=60, line=.6, hull=0))
def ringlamp(W, F, x, y, z, R=1.0, k=1., drop=.35):
    """the big round light over the table; every home has one, nobody knows who fits them"""
    W.add(F, lathe([(R-.22, -.10), (R, -.10), (R+.03, .0), (R-.04, .12), (R-.24, .12)], 'trimin', 28, caps=(False, False), smooth=30, ink=40).move(x, y, z), lathe([(.02, -.085), (R-.24, -.085)], 'lampglow', 28, caps=(True, False), glow=1).flip().move(x, y, z).set(line=0), lathe([(.02, .02), (R-.2, .10)], 'trimin', 28, caps=(False, False)).move(x, y, z).set(line=0), *[cyl(.018, drop, 'trimin', 5).move(x+R*.6*math.cos(a), y+R*.6*math.sin(a), z+.1) for a in (0, 2.1, 4.2)])
    W.lamp(F, (x, y, z-.3), 6.5, .85*k); W.glowat(F, (x, y, z-.2), 1.0)
def spot(W, F, x, y, z, k=.7, r=4.6): W.add(F, cyl(.17, .03, 'lampglow', 12, glow=1).move(x, y, z-.03).set(line=0), cyl(.21, .04, 'trimin', 12).move(x, y, z-.02)); W.lamp(F, (x, y, z-.35), r, k)
def arcsofa(W, F, R=1.55, a0=20, a1=160, c='cushion', ck='cushiondk', col=True):
    """a round bench you slide along, saying sorry"""
    A = np.radians(np.linspace(a0, a1, max(5, int((a1-a0)/14)))); P = lambda r, z: np.column_stack([r*np.cos(A), r*np.sin(A), np.full(len(A), z)])
    seat, back, foot = rrect(.62, .20, .08, 2), rrect(.20, .56, .08, 2), rrect(.50, .24, .03, 1); W.add(F, sweep(P(R+.02, .12), foot, 'trimin', smooth=40, ink=50), sweep(P(R, .34), seat, c, smooth=50, ink=60), sweep(P(R+.30, .62), back, c, smooth=50, ink=60))
    for a in A[2:-1:2]: W.line(F, [((R-.30)*math.cos(a), (R-.30)*math.sin(a), .445), ((R+.2)*math.cos(a), (R+.2)*math.sin(a), .445), ((R+.2)*math.cos(a), (R+.2)*math.sin(a), .88)], .55)
    if col:
        for a, b in zip(A[:-1], A[1:]): W.col(F, [((R-.28)*math.cos(a), (R-.28)*math.sin(a)), ((R+.42)*math.cos(a), (R+.42)*math.sin(a)), ((R+.42)*math.cos(b), (R+.42)*math.sin(b)), ((R-.28)*math.cos(b), (R-.28)*math.sin(b))], 0, .46, 'low'); W.col(F, [((R+.20)*math.cos(a), (R+.20)*math.sin(a)), ((R+.42)*math.cos(a), (R+.42)*math.sin(a)), ((R+.42)*math.cos(b), (R+.42)*math.sin(b)), ((R+.20)*math.cos(b), (R+.20)*math.sin(b))], 0, .92, 'low')
def roundtable(W, F, r=.75, h=.70, c='mustard', things=True, seed=0, leg='trimin', at=(-152, -90, -28)):
    W.add(F, lathe([(.34, 0), (.30, .05), (.09, .12), (.08, h-.12), (.30, h-.05)], leg, 16, smooth=40, ink=50), cyl(r, .07, c, 26, bev=.02, smooth=30, ink=50).move(0, 0, h-.05)); W.ccyl(F, 0, 0, r*.92, 0, h+.02, 'low')
    if things: supper(W, F.sub(0, 0, 0, h+.02), r, seed, at)
def bowl(c='bone', r=.12): return [lathe([(r*.5, 0), (r, .08), (r*.92, .08), (r*.4, .02)], c, 12, smooth=40, ink=60), cyl(r*.84, .01, 'cheese', 10, hull=0).move(0, 0, .055)]
def mug(c='coral'): return [cyl(.05, .10, c, 9, .055), torus(.035, .011, c, 8, 5).rot('x', 90).move(.07, 0, .05)]
def supper(W, F, r, seed=0, at=(-152, -90, -28)):
    rg = random.Random(seed)
    for i in range(3): a = at[i]+rg.uniform(-3, 3); k = max(r*.66, r-.24); p = (k*math.cos(math.radians(a)), k*math.sin(math.radians(a))); W.add(F, cyl(.16, .015, 'white', 14).move(*p, 0), *[q.move(*p, .012) for q in bowl(('bone', 'aqua', 'petal2')[i])], *[q.move(p[0]*.72+.12, p[1]*.72, 0) for q in mug(('coral', 'mustard', 'sky')[i])])
    W.add(F, lathe([(.10, 0), (.20, .04), (.21, .14), (.17, .16)], 'teal', 16, smooth=40).move(0, .06, 0), cyl(.18, .02, 'lime', 14).move(0, .06, .145), *[gball(.04, c, 6, 5, hull=.5).move(x, y+.06, .17).set(line=0) for x, y, c in ((-.07, .03, 'pep'), (.06, -.04, 'cheese'), (.02, .08, 'petal'))])
BOOKS = ('coral', 'mustard', 'teal', 'plum', 'bone', 'sky', 'cushion', 'sage')
def books(n, seed=0, h=.24):
    rg = random.Random(seed); x = 0.; o = []
    for i in range(n): w = rg.uniform(.035, .065); k = h*rg.uniform(.72, 1); o.append(box(w, .16, k, rg.choice(BOOKS), line=.6, hull=.6).move(x+w/2, 0, 0)); x += w+.004
    return o, x
def shelves(W, F, w=1.8, h=2.0, rows=4, seed=0, c='trimin', back='wallin2', d=.34):
    """built in, slightly over-full"""
    rg = random.Random(seed); o = crect(-w/2, w/2, 0, h, .22); i = crect(-w/2+.07, w/2-.07, .07, h-.07, .19); W.add(F, frame2(o, i, -d/2, d/2, c, back=True, ink=34), panel(i, d/2-.02, back, ink=180)); st = (h-.14)/rows
    for r in range(rows):
        z = .07+r*st; r and W.add(F, box(w-.14, d-.06, .04, c).move(0, .02, z-.04)); x = -w/2+(.30 if r in (0, rows-1) else .14)
        while x < w/2-.42:
            k = rg.random()
            if k < .62: q, l = books(rg.randint(3, 6), rg.randint(0, 99), min(.27, st*.72)); W.add(F, *[b.move(x, .0, z) for b in q]); x += l+.07
            elif k < .74: W.add(F, gball(.09, rg.choice(('petal3', 'aqua', 'coral')), 10, 7).move(x+.1, 0, z+.10).set(line=0), torus(.13, .012, 'mustard', 14, 5).rot('x', 20).move(x+.1, 0, z+.10).set(line=0)); x += .32
            elif k < .87: W.add(F, lathe([(.05, 0), (.08, .06), (.06, .14), (.03, .18), (.045, .2)], rg.choice(('teal', 'bone', 'plum')), 10, smooth=50, ink=180).move(x+.09, 0, z)); x += .24
            else: W.add(F, bevel(box(.26, .03, .20, 'bone'), .01).rot('x', -10).move(x+.14, .02, z), box(.19, .005, .13, rg.choice(('sky', 'petal', 'sage')), hull=0, line=0).rot('x', -10).move(x+.14, -.005, z+.035)); x += .34
    W.cbox(F, 0, 0, w, d, 0, h, 'low')
def kitchen(W, F, L=4.4, c='sage', top='bone', window=(9, 9)):
    """hob, sink, an oven with opinions, and a wall that dispenses gravy"""
    d = .66; W.add(F, box(L-.1, d-.12, .10, 'trimin').move(0, .03, 0), bevel(box(L, d, .78, c), .04, 1).move(0, 0, .10), bevel(box(L+.08, d+.08, .07, top), .025, 1).move(0, 0, .88)); W.cbox(F, 0, 0, L+.08, d+.08, 0, .96, 'low'); n = max(2, int(L/.62))
    for i in range(n):
        x = -L/2+(i+.5)*L/n; ov = i == n//2; W.add(F, front(crect(x-L/n*.44, x+L/n*.44, .18, .82, .07), -d/2-.02, -d/2+.02, 'mintdk' if ov else c, ink=34, hull=.6), box(L/n*.45, .04, .025, 'chrome', hull=.5).move(x, -d/2-.03, .74))
        if ov: W.add(F, front(crect(x-.20, x+.20, .30, .62, .07), -d/2-.035, -d/2-.015, 'ovenhot', glow=1, ink=60, hull=.5)); W.lamp(F, (x, -d/2-.4, .5), 1.6, .4)
    hx = -L/2+(n//2+.5)*L/n; W.add(F, *[torus(.10, .014, 'neonamber', 14, 5, glow=1, hull=.3).move(hx+a, b, .957).set(line=0) for a, b in ((-.15, -.1), (.15, .1))], bevel(box(.66, .52, .012, 'framedk'), .005).move(hx, 0, .945))
    W.add(F, cyl(.15, .17, 'coral', 14, .16).move(hx+.15, .1, .965), cyl(.165, .025, 'coraldk', 14).move(hx+.15, .1, 1.13), gball(.03, 'mustard', 7, 5).move(hx+.15, .1, 1.17).set(line=0), *[box(.10, .03, .02, 'coraldk').move(hx+.15+s*.20, .1, 1.08) for s in (-1, 1)])
    sx = -L/2+.62; W.add(F, frame2(rrect(.62, .42, .10, 3), rrect(.50, .32, .08, 3), -.02, .02, 'chrome', back=True).rot('x', 90).move(sx, 0, .96), plate(Polygon(rrect(.50, .32, .08, 3)), .90, .955, 'chromedk', ink=180), tube(bez([(sx, .24, .95), (sx, .24, 1.36), (sx, .02, 1.40), (sx, -.02, 1.18)], 9), .026, 'chrome', 7, smooth=70, ink=180))
    for i in range(int(L/.9)):                             # cupboards up top
        x = -L/2+.45+i*.9
        if abs(x-hx) > .5 and not window[0]-.4 < x < window[1]+.4: W.add(F, front(crect(x-.41, x+.41, 1.72, 2.36, .12), -.16, .32, c, ink=34), box(.30, .03, .025, 'chrome', hull=.5).move(x, -.18, 1.80))
    W.add(F, loft([ring(rrect(.86, .60, .10, 1)+V(hx, .03), 1.80), ring(rrect(.80, .56, .10, 1)+V(hx, .03), 1.90), ring(rrect(.36, .36, .08, 1)+V(hx, .12), 2.25), ring(rrect(.34, .34, .08, 1)+V(hx, .12), 3.0)], 'chrome', ink=30), box(.5, .3, .02, 'lampglow', glow=1).move(hx, 0, 1.785)); W.lamp(F, (hx, -.25, 1.6), 2.6, .5)
    # the wall that dispenses: three nozzles and a tray
    gx = L/2-.62; W.add(F, front(crect(gx-.42, gx+.42, .98, 1.62, .12), .10, .32, 'hulllt', ink=34), *[lathe([(.05, 0), (.05, .08), (.025, .13)], k, 9, smooth=40).rot('x', 180).move(gx-.22+i*.22, .04, 1.48) for i, k in enumerate(('petal2', 'lime', 'petal'))], *[gball(.035, k, 7, 5, glow=1, hull=.6).move(gx-.22+i*.22, .09, 1.54).set(line=0) for i, k in enumerate(('neonamber', 'neonteal', 'neonpink'))], bevel(box(.70, .22, .03, 'chrome'), .01).move(gx, -.02, .97), *[q.move(gx, -.04, 1.0) for q in mug('aqua')])
    for i, k in enumerate(('doughdk', 'pep', 'leek')): W.add(F, cyl(.075, .17+.04*i, k, 9, .085).move(sx+.52+i*.20, .18, .95), cyl(.08, .03, 'chrome', 9).move(sx+.52+i*.20, .18, 1.12+.04*i))
def fridge(W, F, c='coral', seed=0):
    W.add(F, bevel(box(.92, .78, 2.05, c), .16, 3, smooth=50, ink=60), box(.80, .02, .03, 'coraldk', hull=0).move(0, -.395, 1.36), bevel(box(.05, .08, .42, 'chrome'), .02).move(-.32, -.43, 1.48), bevel(box(.05, .08, .42, 'chrome'), .02).move(-.32, -.43, .86), front(at(star2p(.10), .20, 1.78), -.41, -.385, 'mustard', hull=.5)); W.cbox(F, 0, 0, .92, .78, 0, 2.05, 'low')
    for i, (x, z, a, k) in enumerate(((.12, 1.10, 6, 'sky'), (.30, .78, -8, 'sage'), (.02, .66, 4, 'petal'))): W.add(F, box(.24, .012, .20, 'paper', hull=.5).rot('y', a).move(x, -.40, z), front(at(circ(.05, 9), 0, 0), -.012, .0, k, line=.5, hull=0).move(x, -.405, z+.10), gball(.018, 'coral', 6, 4).move(x, -.415, z+.19).set(line=0))
def seat(h=.46, c='cushion', r=.20): return [lathe([(.17, 0), (.15, .03), (.045, .08), (.04, h-.10)], 'trimin', 12, smooth=40, ink=60), cyl(r, .10, c, 14, bev=.03, smooth=40).move(0, 0, h-.10)]
def chair(c='cushion', h=.46): return [*seat(h, c), tube(bez([(0, .16, h-.06), (0, .30, h+.05), (0, .24, h+.24)], 6), .03, 'trimin', 6, smooth=60, ink=180), bevel(front(crect(-.19, .19, h+.16, h+.48, .10), .20, .27, c), .02).rot('x', -6, (0, .22, h+.2))]
def bed(W, F, w=1.5, l=2.2, c='sheet', c2='sheetlt', frame='hulllt', star=True, tag=None):
    """a bunk with a lip, so nothing floats off in the night"""
    W.add(F, bevel(box(w+.24, l+.24, .34, frame), .10, 1).move(0, 0, .02), soft_(w, l, .22, 'bone', .08).move(0, 0, .30), front(crect(-w/2-.12, w/2+.12, .30, 1.10, .26), l/2, l/2+.16, frame, ink=34)); q = soft_(w+.10, l*.68, .20, c, .09, 2).move(0, -l*.15, .40); q.map(lambda P: P+np.column_stack([0*P[:, 0], 0*P[:, 0], .03*np.sin(P[:, 0]*5+P[:, 1]*3)*(P[:, 2] > .5)])); W.add(F, q, soft_(w*.62, .42, .16, 'bone', .07).move(0, l*.34, .50), soft_(w+.12, .26, .06, c2, .03, 1).move(0, l*.17, .565))
    if star: [W.add(F, plate(Polygon(star2p(r)), 0, .02, 'mustard', ink=60, hull=.4).rot('z', a).move(x, y, .605)) for x, y, r, a in ((-w*.18, -l*.12, .26, 10), (w*.24, -l*.32, .15, 40), (w*.22, l*.02, .12, -10))]
    W.cbox(F, 0, 0, w+.24, l+.24, 0, .58, 'low'); W.cbox(F, 0, l/2+.08, w+.24, .16, 0, 1.1, 'low')
    if tag: W.anchor(tag, F, (0, 0, .6))
def desk(W, F, w=1.5, c='trimin', homework=True):
    W.add(F, bevel(box(w, .70, .06, c), .02).move(0, 0, .68), *[bevel(front(crect(-.05, .05, 0, .68, .0), -.28, .28, c), .02).move(s*(w/2-.12), 0, 0) for s in (-1, 1)], bevel(box(.38, .56, .34, 'sage'), .03).move(w/2-.32, .02, .32), *[box(.20, .03, .02, 'chrome').move(w/2-.32, -.275, z) for z in (.42, .56)]); W.cbox(F, 0, 0, w, .7, 0, .76, 'low')
    W.add(F, tube(bez([(-w/2+.2, .22, .74), (-w/2+.16, .30, 1.15), (-w/2+.34, .10, 1.20), (-w/2+.38, .04, 1.10)], 8), .02, 'mustard', 6, smooth=60, ink=180), lathe([(.12, 0), (.05, .12)], 'mustard', 12, smooth=40).move(-w/2+.38, .03, 1.00), cyl(.10, .01, 'lampglow', 12, glow=1).move(-w/2+.38, .03, .995).set(line=0), cyl(.10, .03, 'mustard', 12).move(-w/2+.2, .22, .74)); W.lamp(F, (-w/2+.42, -.10, 1.0), 2.4, .8)
    if homework: W.add(F, *[box(.24, .32, .006, 'paper', hull=.4).rot('z', a).move(x, y, .742+.004*i) for i, (x, y, a) in enumerate(((-.12, -.12, 8), (.08, -.06, -12), (-.02, .0, 24)))], *[box(.14, .012, .003, 'greydk', hull=0, line=0).rot('z', -12).move(.08, -.14+.05*i, .755) for i in range(4)], cyl(.012, .18, 'coral', 6).rot('y', 90).rot('z', 30).move(.12, -.20, .765), *[q.move(.36, .14, .74) for q in mug('sky')])
def toys(W, F, seed=0):
    """not tidied; never was"""
    W.add(F, gball(.17, 'coral', 14, 10).move(0, 0, .17).set(line=0), torus(.172, .014, 'bone', 18, 5).rot('x', 60).move(0, 0, .17).set(line=0), bevel(box(.16, .16, .16, 'mustard'), .02).rot('z', 20).move(.45, .12, 0), bevel(box(.16, .16, .16, 'aqua'), .02).rot('z', -10).move(.62, -.02, 0), bevel(box(.16, .16, .16, 'petal'), .02).rot('z', 40).move(.52, .06, .16))
def beanbag(W, F, c='plum'): W.add(F, gball(1, c, 16, 10, sq=(.52, .50, .30)).move(0, 0, .26).set(line=0), gball(1, c, 14, 9, sq=(.42, .26, .36)).rot('x', -14).move(0, .30, .46).set(line=0)); W.ccyl(F, 0, .05, .42, 0, .40, 'low')
def poster(W, F, k=0, w=.72, h=.96):
    """on the wall: local y = 0 is the plaster"""
    c = ('ribdk', 'sheet', 'cushion', 'sage')[k % 4]; W.add(F, box(w+.08, .03, h+.08, 'bone').move(0, 0, -.04), box(w, .012, h, c, hull=0).move(0, -.02, 0)); y = -.032
    if k == 0: W.add(F, front(at(circ(.18, 16), 0, h*.58), y-.004, y, 'petal3', line=.6, hull=0), torus(.28, .012, 'mustard', 22, 4, hull=0).rot('x', 90).scale(1, 1, .34).rot('y', 18).move(0, y-.012, h*.58).set(line=0))
    elif k == 1: W.add(F, front(at(star2p(.24), 0, h*.58), y-.004, y, 'mustard', line=.6, hull=0))
    elif k == 2: W.add(F, front(at(np.array([(-.1, -.2), (.1, -.2), (.12, .06), (0, .28), (-.12, .06)]), 0, h*.56), y-.004, y, 'bone', line=.6, hull=0), front(at(circ(.05, 10), 0, h*.60), y-.008, y-.003, 'aqua', line=.6, hull=0))
    else: W.add(F, *[front(at(circ(.09, 12), x, z), y-.004, y, q, line=.6, hull=0) for x, z, q in ((-.16, h*.66, 'mustard'), (.14, h*.62, 'petal'), (0, h*.42, 'bone'))])
    W.add(F, box(w*.6, .006, .05, 'bone', line=0, hull=0).move(0, y, .12))
def screen(W, F, w=1.7, h=1.0, c='screenblue'): W.add(F, front(crect(-w/2, w/2, 0, h, .18), -.08, .0, 'framedk', ink=34), front(crect(-w/2+.09, w/2-.09, .09, h-.09, .14), -.095, -.075, c, glow=1, ink=60, hull=0)); W.lamp(F, (0, -.6, h/2), 2.6, .25)
def stairs(W, F, n=13, rise=.265, run=.33, w=1.26, c='trimin'):
    """chunky floating treads with a lit edge; F at the foot, going up towards +y"""
    for i in range(n):
        z = (i+1)*rise; W.add(F, bevel(box(w, run+.10, .13, c), .03).move(0, run*(i+.5), z-.13), box(w-.12, .02, .03, 'lampglow', glow=1, hull=0).move(0, run*i-.055, z-.09).set(line=0)); W.cbox(F, 0, run*(i+.5), w, run+.02, max(0, z-.40), z, 'low')
    P = [(-w/2+.06, run*.3, rise+.92), (-w/2+.06, run*(n-.5), n*rise+.92)]; W.add(F, tube(P, .04, 'gasket', 7, smooth=60, ink=180), *[cyl(.022, .92, 'gasketdk', 6).move(-w/2+.06, run*(i+.5), (i+1)*rise) for i in range(0, n, 3)])
def bathroom(W, F):
    """F: middle of the back wall, room towards -y"""
    W.add(F.sub(-.95, -.55), cyl(.52, .10, 'tile2', 20), lathe([(.52, 2.30), (.50, 2.42), (.2, 2.5)], 'chrome', 20, smooth=40), cyl(.03, 2.1, 'chrome', 6).move(0, .44, .1), lathe([(.14, 0), (.03, .08)], 'chrome', 10).move(0, .20, 2.05)); a = np.radians(np.linspace(-30, 210, 18)); p = np.stack([np.cos(a)*.50, np.sin(a)*.50], 1); W.bubble.append((F.sub(-.95, -.55), Soup(_q(np.array([ring(p, .1), ring(p, 2.3)]), close=False), 'glassblue', smooth=80, ink=180, line=0))); W.ccyl(F, -.95, -.55, .5, 0, 2.2, 'low')
    G = F.sub(.35, -.38); W.add(G, lathe([(.22, 0), (.20, .06), (.17, .22), (.27, .38), (.26, .43), (.17, .42)], 'bone', 16, smooth=40, ink=60), torus(.21, .035, 'coral', 18, 7).move(0, 0, .45).set(line=0), bevel(box(.46, .20, .62, 'bone'), .06, 2, smooth=40).move(0, .30, .30), gball(.04, 'neonteal', 8, 6, glow=1).move(0, .18, .84).set(line=0)); W.cbox(G, 0, .05, .5, .8, 0, .46, 'low')
    B = F.sub(1.12, -.30); W.add(B, lathe([(.18, 0), (.08, .10), (.08, .60), (.30, .80), (.29, .86), (.20, .80)], 'aqua', 16, smooth=40, ink=60), tube(bez([(0, .22, .84), (0, .22, 1.10), (0, .04, 1.12), (0, .02, 1.0)], 7), .022, 'chrome', 6, smooth=60, ink=180), frame2(at(circ(.36, 18), 0, 1.56), at(circ(.29, 18), 0, 1.56), .20, .29, 'gasket', smooth=30), front(at(circ(.30, 18), 0, 1.56), .245, .27, 'glassblue', ink=180), *[cyl(.022, .15, k, 6).move(x, .16, .86) for x, k in ((-.20, 'coral'), (-.25, 'mustard'))]); W.cbox(B, 0, .05, .6, .55, 0, .88, 'low')
def coats(W, F, w=1.3):
    """hooks at three heights, for three heights"""
    W.add(F, bevel(box(w, .05, .14, 'trimin'), .02).move(0, -.03, 1.62), bevel(box(w*.6, .05, .10, 'trimin'), .02).move(-.1, -.03, 1.10))
    for x, z, c, h, k in ((-.42, 1.66, 'mustard', .82, .30), (.02, 1.66, 'plum', 1.0, .36), (.42, 1.66, 'teal', .74, .26)): W.add(F, cyl(.02, .12, 'chrome', 6).rot('x', 90).move(x, -.03, z), front(np.array([(x-k*.5, z-h), (x+k*.5, z-h), (x+k*.40, z-.12), (x+.06, z), (x-.06, z), (x-k*.40, z-.12)]), -.20, -.06, c, smooth=30))
    W.add(F, *[bevel(box(.11, .24, .09, c), .03).rot('z', a).move(x, -.28, 0) for x, c, a in ((-.44, 'coral', 6), (-.30, 'coral', -4), (-.04, 'sky', 0), (.09, 'sky', 8), (.22, 'sky', -6))])
def intercom(W, F, c='mustard'): W.add(F, front(crect(-.15, .15, 0, .44, .06), -.07, 0, 'hulllt', ink=34), front(crect(-.10, .10, .20, .38, .04), -.085, -.06, 'screen', glow=1, hull=.3), *[cyl(.022, .02, k, 7).rot('x', 90).move(-.06+.06*i, -.075, .10) for i, k in enumerate((c, 'coral', 'teal'))])
def laundry_nook(W, F):
    """a machine that washes, dries, folds and, on Thursdays, hums"""
    W.add(F, bevel(box(.92, .74, 1.02, 'hulllt'), .10, 2, smooth=40, ink=50), frame2(at(circ(.30, 18), 0, .52), at(circ(.22, 18), 0, .52), -.44, -.34, 'gasket', smooth=30), front(at(circ(.23, 18), 0, .52), -.40, -.36, 'glassblue', ink=60), front(at(np.array([(-.17, -.06), (.05, -.12), (.18, 0), (.02, .06), (-.12, .10)]), 0, .46), -.41, -.40, 'coral', line=.5, hull=0), *[cyl(.03, .03, c, 8).rot('x', 90).move(x, -.36, .90) for x, c in ((-.28, 'coral'), (-.16, 'mustard'))], box(.20, .02, .08, 'screen', glow=1, hull=.3).move(.22, -.375, .86)); W.cbox(F, 0, 0, .92, .74, 0, 1.02, 'low')
    W.add(F, lathe([(.26, 0), (.32, .34), (.30, .34), (.24, .05)], 'mustard', 14, smooth=40, ink=60).move(0, -.02, 1.02), gball(1, 'cloth2', 10, 7, sq=(.24, .22, .12)).move(0, -.02, 1.34).set(line=0), gball(1, 'cloth3', 9, 6, sq=(.13, .12, .10)).move(.08, -.06, 1.42).set(line=0))
def mobile(W, F, k=1.):
    """made in class; every planet is the wrong size, and he knows"""
    W.add(F, cyl(.012, .26, 'black', 5, hull=.4).move(0, 0, 0), *[tube([(-r*math.cos(a), -r*math.sin(a), z), (r*math.cos(a), r*math.sin(a), z)], .014, 'trimin', 5, hull=.6) for r, a, z in ((.62, .3, 0), (.40, 1.7, -.16))], cyl(.008, .16, 'black', 5, hull=.3).move(0, 0, -.16))
    for r, a, z, d, c, s_ in ((.62, .3, 0, .34, 'petal3', .15), (-.62, .3, 0, .22, 'coral', .10), (.40, 1.7, -.16, .30, 'mustard', .12), (-.40, 1.7, -.16, .42, 'aqua', .08)): x, y = r*math.cos(a), r*math.sin(a); W.add(F, cyl(.006, d, 'black', 4, hull=.3).move(x, y, z-d), gball(s_, c, 12, 9).move(x, y, z-d-s_).set(line=0), *([torus(s_*1.55, .012, 'bone', 18, 4).rot('x', 24).move(x, y, z-d-s_).set(line=0)] if c == 'petal3' else []))
