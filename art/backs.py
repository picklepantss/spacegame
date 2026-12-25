"""Behind the houses: what a neighbourhood keeps where visitors don't look.

Everybody has put up their own piece of the fence, nobody asked anybody else, and there is one board missing which no grown-up has noticed in nine
years. Beyond it are the allotments, where the growing is taken seriously. The marrow has its own alarm.
"""
from verge import *
from props import *
from shell import crect
from street import who, armchair, floorlamp
from rooms import soft_
import garden

def panel_(k, L, r):
    """a piece of fence, by whoever had something left over. About as high as somebody's chin, if they are nine"""
    h = 1.06
    if k == 0: n = max(3, round(L/.26)); return [bevel(front(np.array([(-.105, 0), (.105, 0), (.105, h-.12+.10*(i % 2)), (.05, h+.10*(i % 2)), (-.05, h+.10*(i % 2)), (-.105, h-.12+.10*(i % 2))]), -.025, .025, 'wood' if i % 3 else 'tan', ink=34), .008).rot('y', r.uniform(-2.5, 2.5)).move(-L/2+(i+.5)*L/n, 0, 0) for i in range(n)]+[box(L, .05, .07, 'wooddk').move(0, .05, z) for z in (.28, .74)]
    if k == 1: q = front(crect(-L/2+.03, L/2-.03, .06, h, .14), -.035, .035, 'coral', ink=34); return [q, *[box(.05, .02, h-.3, 'coraldk', hull=0, line=.5).move(x, -.04, .14) for x in np.arange(-L/2+.3, L/2-.2, .3)]]
    if k == 2: return [tube([(-L/2, 0, .16), (L/2, 0, h-.12)], .03, 'pale', 5), tube([(-L/2, 0, h-.12), (L/2, 0, .16)], .03, 'pale', 5), *[box(L, .05, .08, 'pale').move(0, 0, z) for z in (.12, h-.12)]]
    if k == 3: n = round(L/.16); return [loft([np.column_stack([np.interp(np.arange(2*n+1), [0, 2*n], [-L/2, L/2]), .035*np.where(np.arange(2*n+1) % 2, 1, -1), np.full(2*n+1, z)])[list(range(2*n+1))+list(range(2*n, -1, -1))]+np.r_[np.zeros((2*n+1, 3)), np.tile((0, .03, 0), (2*n+1, 1))] for z in (.05, h-.04)], 'edgelt', smooth=10, ink=60, line=.5), box(L, .10, .06, 'edgedk').move(0, 0, h-.06)]
    if k == 4: return [front(crect(-L/2+.04, L/2-.04, .05, .98, .20), -.04, .04, 'mustard', ink=34), front(crect(-L/2+.16, L/2-.16, .17, .86, .14), -.06, -.03, 'mustarddk' if 'mustarddk' in IDX else 'clampdk', ink=40), cyl(.045, .07, 'chrome', 10).rot('x', 90).move(L/2-.30, -.05, .52), front(crect(-.42, -.18, .44, .68, .04), -.075, -.055, 'bone', ink=60)]      # somebody's old front door, on its side
    return [box(L-.04, .05, .30, c).move(0, 0, z) for z, c in ((.05, 'sky' if 'sky' in IDX else 'aqua'), (.39, 'bone'), (.73, 'sky' if 'sky' in IDX else 'aqua'))]
def fence(W, at, pts, gaps=(), seed=3, step=1.42):
    """gaps: (how far along, how wide)"""
    r = random.Random(seed); l = LineString(crom(pts, 8)); ts = [0.]; k_ = [0, 3, 1, 5, 0, 4, 2, 0, 1, 3, 0, 5, 2, 4]; i = 0
    while ts[-1] < l.length-.3:
        a = ts[-1]; g = next((g for g in gaps if abs(g[0]-a) < step*.75), None)
        if g and g[2] is not True: b = a+g[1]; g[2] = True; ts.append(b); continue
        b = min(a+step*r.uniform(.86, 1.12), l.length); ts.append(b); p, q = V(*l.interpolate(a).coords[0]), V(*l.interpolate(b).coords[0]); m = (p+q)/2; L = np.linalg.norm(q-p); F = at(m[0], m[1], math.degrees(math.atan2(q[1]-p[1], q[0]-p[0]))); W.add(F, *panel_(k_[i % len(k_)], L-.10, r)); W.cbox(F, 0, 0, L, .14, -.2, 1.02, 'low'); i += 1
    for t in ts: p = l.interpolate(t); F = at(p.x, p.y, 0); W.add(F, cyl(.055, 1.18, 'wooddk', 7), gball(.075, 'bone', 7, 5).move(0, 0, 1.20).set(line=0))
    return l, ts
def bedbox(W, F, w, d, c='wood', h=.30):
    W.add(F, *[bevel(box(*s, h, c), .02).move(x, y, 0) for s, x, y in (((w, .08), 0, -d/2), ((w, .08), 0, d/2), ((.08, d), -w/2, 0), ((.08, d), w/2, 0))], box(w-.06, d-.06, .02, 'soil', hull=0, line=0).move(0, 0, h-.06)); W.cbox(F, 0, 0, w+.08, d+.08, -.2, h+.08, 'low')
def beanpoles(W, F, n=4, w=1.6):
    """beans. They've been told about the ceiling"""
    for i in range(n): x = -w/2+w*i/(n-1); W.add(F, tube([(x, -.34, 0), (x+.04, .0, 1.70)], .018, 'pale', 5), tube([(x, .34, 0), (x+.04, .0, 1.70)], .018, 'pale', 5)); vines(W, F.sub(x+.02, -.10, 0, 1.58), .62, i, 1.35, trough=False)
    W.add(F, tube([(-w/2-.12, 0, 1.68), (w/2+.12, 0, 1.68)], .02, 'pale', 5))
def marrow(W, F):
    """first prize, four years running. It has its own fence, its own pillow and its own alarm"""
    X = np.linspace(-1.25, 1.18, 15); R = .56*np.sqrt(np.clip(1-((X+.05)/1.26)**2, .002, 1))*(1+.10*np.sin(X*2.2)); n = 20; A = np.arange(n)/n*TAU; rg = [np.column_stack([np.full(n, x), k*np.cos(A)*(1+.05*np.cos(A*5)), k*.92*np.sin(A)*(1+.05*np.cos(A*5))]) for x, k in zip(X, R)]; q = loft(rg, 'fern', smooth=70, ink=180).set(line=0); a = np.floor(np.arctan2(q.cen()[:, 2], q.cen()[:, 1])/TAU*n).astype(int) % 4; q.paint('fernlt', a < 1); q.paint('leaf', a == 2); W.add(F, q.move(0, 0, .62), soft_(2.3, 1.05, .16, 'petal3', .07), tube(crom([(1.12, 0, .62), (1.42, .05, .72), (1.52, .20, .95), (1.38, .30, 1.08)], 4), .05, 'moss', 6))
    W.add(F.sub(-.30, -.62, 0, .62), *[front(circ(.15, 9)*V(1, 1), -.02, .0, 'coral', smooth=20), front(star2p(.09), -.035, -.02, 'gold', hull=.5)], *[front(np.array([(x-.04, -.12), (x+.04, -.12), (x+.06, -.40), (x, -.34), (x-.05, -.42)])[::-1], -.012, .0, 'coral', hull=.6) for x in (-.06, .07)])
    for i, (x, y) in enumerate(((-1.75, -1.0), (0, -1.05), (1.8, -1.0), (1.85, .95), (0, 1.0), (-1.75, .95))): W.add(F, cyl(.03, .62, 'bone', 6).move(x, y, 0), gball(.055, 'coral', 7, 5, glow=1).move(x, y, .64).set(line=0))
    W.add(F, *[tube(bez([(x0, y0, .56), ((x0+x1)/2, (y0+y1)/2, .46), (x1, y1, .56)], 6), .012, 'coral', 4) for x0, y0, x1, y1 in ((-1.75, -1.0, 0, -1.05), (0, -1.05, 1.8, -1.0), (1.8, -1.0, 1.85, .95), (1.85, .95, 0, 1.0), (0, 1.0, -1.75, .95), (-1.75, .95, -1.75, -1.0))]); W.cbox(F, .05, 0, 3.6, 2.0, -.2, .75, 'low')
    S = F.sub(1.35, -1.30, 12); W.add(S, cyl(.03, .75, 'wooddk', 6), bevel(front(crect(-.34, .34, .62, 1.02, .05), -.03, .0, 'bone', ink=40), .008), *[box(w, .008, .045, 'ink', hull=0, line=0).move(x, -.035, z) for w, x, z in ((.46, 0, .90), (.30, -.05, .80), (.38, 0, .70))]); W.anchor('marrow', F, (0, -1.9, 0)); W.lamp(F, (0, -.4, 1.9), 3.6, .5)
def bubblehouse(W, F, r=1.95):
    """always summer in there. The door doesn't shut, and hasn't been asked to"""
    n = 12; W.add(F, plate(Polygon(circ(r+.12, 24)).difference(Polygon(circ(r-.12, 24))), -.2, .34, 'edgelt', side='edge', ink=34)); H = 1.12
    for i in range(6): a = math.radians(-60+i*30); W.add(F, tube([(r*math.cos(a)*math.cos(t), r*math.sin(a)*math.cos(t), .34+r*H*math.sin(t)) for t in np.linspace(0, math.pi, 15)], .045, 'bone', 6, smooth=60, ink=180)) if i in (0, 1, 2, 3, 4, 5) and abs((math.degrees(a) % 180)-90) > 22 else None
    W.add(F, torus(r*math.cos(.62), .035, 'bone', 28, 5, smooth=60, ink=180).move(0, 0, .34+r*H*math.sin(.62)), torus(.24, .06, 'edge', 14, 6).move(0, 0, .30+r*H)); W.bubble.append((F, lathe([(r*math.cos(t), .34+r*H*math.sin(t)) for t in np.linspace(.0, 1.45, 9)], 'glassblue', 26, caps=(False, False), smooth=80, ink=180, line=0)))
    for i in range(n):
        a = (i+.5)/n*TAU
        if abs(((math.degrees(a)+90+180) % 360)-180) < 24: continue
        W.cbox(F.sub(r*math.cos(a), r*math.sin(a), math.degrees(a)+90), 0, 0, TAU*r/n*1.05, .22, -.2, 2.2, 'low')
    D = F.sub(0, -r-.05); W.add(D, frame2(octo(1.34, 2.02, .34), octo(1.10, 1.90, .28), -.16, .26, 'edge', smooth=10)); W.add(F, plate(Polygon(circ(r-.14, 24)), -.06, .03, 'soil', ink=180, hull=0), *[plate(Polygon(circ(.24, 7, i, .20)+V((-.1, .12, -.05)[i], -1.45+i*.62)), .0, .05, 'curb', ink=40) for i in range(3)])
    [f(W, F.sub(x, y, x*90, .03), s, **k) for f, x, y, s, k in ((curl_plant, -1.05, .55, 1.25, dict(c='fern', tip='coral', seed=3)), (bulb_plant, 1.05, .5, 1.05, dict(tip='coral', seed=2)), (bulb_plant, .15, 1.2, 1.2, dict(tip='petal', seed=5)), (leafy, -1.1, -.45, .9, dict(c='leafblue')), (mushroom, 1.15, -.45, .9, dict(c='coral', seed=2)), (leafy, .75, 1.05, .8, dict(c='leaf', seed=4)))]
    W.add(F, cyl(.012, .62, 'trimin', 4, hull=.4).move(0, .1, 1.90), lathe([(.24, 0), (.22, .10), (.05, .22)], 'mustard', 14, smooth=40, caps=(False, True)).move(0, .1, 1.72), gball(.09, 'lampglow', 8, 6, glow=1).move(0, .1, 1.72).set(line=0)); W.lamp(F, (0, .1, 1.5), 5.2, 1.05); W.glowat(F, (0, .1, 1.5), 2.6); W.anchor('greenhouse', F, (0, -.5, .05))
def hut(W, F, c='coral'):
    """a shed. There is a chair in it, a kettle, and usually somebody who is just finishing something off"""
    o = lambda k, z, e=0.: np.column_stack([np.array([(-.70, -.95), (.70, -.95), (1.05, -.60), (1.05, .60), (.70, .95), (-.70, .95), (-1.05, .60), (-1.05, -.60)])*(k+e), np.full(8, z)]); W.add(F, loft([o(1, -.15), o(1, .34)], 'edgedk', smooth=12, ink=30), *[loft([o(1-.02*(i % 2), .34+i*.30), o(1-.02*(i % 2), .64+i*.30)], 'tan' if i % 2 else 'wood', smooth=12, ink=30, line=.7) for i in range(5)], loft([o(1.18, 1.80), o(1.16, 1.92), o(.80, 2.36), o(.34, 2.56), o(.30, 2.60)], [c, c, c, 'edgelt'], smooth=12, ink=30), cyl(.07, .46, 'edgedk', 8).move(.45, .3, 2.36), lathe([(.12, 0), (.03, .10)], 'edgedk', 8).move(.45, .3, 2.86))
    W.add(F, front(octo(.86, 1.66, .20), -.98, -.92, 'edge', ink=30), front(at(octo(.70, 1.54, .16), 0, .04), -1.0, -.96, 'coraldk', ink=30), gball(.035, 'gold', 7, 5).move(.22, -1.02, .84), front(at(circ(.17, 12), 0, 1.22), -1.02, -.98, 'lampglow', glow=1, smooth=20, hull=.5)); S = F.sub(1.05, 0, 90); W.add(S, front(at(circ(.25, 14), 0, 1.22), -.06, .02, 'edge', smooth=20), front(at(circ(.18, 14), 0, 1.22), -.08, -.05, 'lampglow', glow=1, smooth=20, hull=.3)); W.lamp(F, (0, -1.5, 1.4), 3.0, .55); W.glowat(S, (0, -.12, 1.22), .8); W.cbox(F, 0, 0, 2.12, 1.92, -.2, 2.3)
    W.add(F.sub(-1.22, -.35, 0, 0), *[tube([(x, 0, 0), (x*.7+.10, .06, 1.5)], .018, 'wood', 5) for x in (-.10, .08)], box(.18, .03, .24, 'chrome').move(-.03, .05, 1.42), *[tube([(.13+i*.035, .06, 1.48), (.13+i*.035, .06, 1.70)], .008, 'chrome', 4, hull=.5) for i in range(-1, 3)])
def butt(W, F):
    """it hasn't rained since they built the place. They live in hope"""
    W.add(F, box(.62, .62, .18, 'stonecap', ink=34), lathe([(.26, .18), (.33, .42), (.34, .80), (.28, 1.14)], 'aqua', 14, smooth=40, ink=50), *[torus(k, .018, 'edgedk', 16, 5).move(0, 0, z) for k, z in ((.325, .42), (.325, .86))], lathe([(.31, 1.14), (.30, 1.19), (.06, 1.27)], 'edgedk', 14, smooth=30), cyl(.028, .14, 'chrome', 7).rot('x', 90).move(0, -.32, .34)); W.ccyl(F, 0, 0, .40, 0, 1.2)
    C = F.sub(.58, -.30, -30); W.add(C, lathe([(.15, 0), (.14, .26), (.11, .30)], 'mustard', 12, smooth=40), tube([(.12, 0, .06), (.32, 0, .30)], .025, 'mustard', 6), lathe([(.025, 0), (.07, .05)], 'mustard', 9).rot('y', 52).move(.31, 0, .29), tube(bez([(-.12, 0, .06), (-.34, 0, .30), (-.02, 0, .34)], 7), .016, 'mustard', 5))
def scarecrow(W, F):
    """to keep the comets off. So far, so good"""
    W.add(F, cyl(.035, 1.85, 'wood', 6), tube([(-.72, 0, 1.24), (.72, 0, 1.30)], .025, 'wood', 5), tube([(-.55, .02, .96), (.55, .02, .92)], .025, 'wood', 5), loft([ring(rrect(.46, .26, .10, 2), .70), ring(rrect(.58, .30, .12, 2), 1.10), ring(rrect(.42, .24, .10, 2), 1.42)], 'cushion', smooth=40, ink=60), *[tube([(s*.24, 0, z), (s*(w-.12), 0, z+(.03*s if z > 1.1 else -.01))], .1, 'cushion', 8, rs=[.085, .098]) for s in (-1, 1) for z, w in ((1.26, .72), (.96, .56))], lathe([(.17, 0), (.20, .28), (.16, .34)], 'chrome', 12, smooth=30).move(0, 0, 1.52), *[gball(.045, 'bone', 7, 5).move(x, -.18, 1.70).set(line=0) for x in (-.075, .075)], *[gball(.02, 'ink', 5, 4).move(x, -.225, 1.70).set(line=0) for x in (-.07, .08)], tube([(-.08, -.19, 1.60), (0, -.20, 1.575), (.09, -.19, 1.61)], .012, 'ink', 4, hull=.3), *[q for s in (-1, 1) for q in (tube([(s*.08, 0, 1.84), (s*.16, 0, 2.06)], .012, 'chrome', 4), gball(.035, 'coral', 6, 5).move(s*.16, 0, 2.08))]); W.ccyl(F, 0, 0, .2, 0, 1.8, 'low'); W.anchor('scarecrow', F)
def goal(W, F):
    """chalked on the side of the house, right between the two kitchen windows. The vent's in goal. F: under the vent, facing -y"""
    q = lambda P, w=.022, c='bone', y=-.012: tube([(x, y, z) for x, z in P], w, c, 4, hull=0, ink=180).set(line=0); O = lambda x, z, r, a=0, b=TAU, n=11, k=1.: [(x+r*math.cos(t), z+r*k*math.sin(t)) for t in np.linspace(a, b, n)]; r = random.Random(3); P = []
    P += [q(l, .026) for l in ([(-1.00, .03), (-.99, .8), (-1.01, 1.56)], [(-1.04, 1.54), (.1, 1.58), (1.35, 1.55)], [(1.31, 1.58), (1.29, .8), (1.32, .03)])]
    # the keeper: that grille's been smiling at people for years
    P += [q(O(s*.19, 1.02, .125, k=1.15)) for s in (1, -1)]+[front(at(np.array(O(s*.19+.03, 1.0, .042, n=9)[:-1]), 0, 0), -.022, -.006, 'bone', hull=0, ink=180, line=0) for s in (1, -1)]+[q([(s*.08, 1.20), (s*.33, 1.27)]) for s in (1, -1)]+[q([(x, 1.31), (x*1.5, 1.44+.03*(i % 2))], .017) for i, x in enumerate((-.12, -.04, .05, .13))]
    for s in (1, -1): P += [q([(s*.56, .60), (s*.74, .74), (s*.84, .98)]), q(O(s*.90, 1.13, .13, k=1.1)), q([(s*.80, 1.04), (s*.70, 1.10), (s*.78, 1.15)], .018)]
    P += [q([(s*.30, .40), (s*.34, .20), (s*.46, .18)]) for s in (1, -1)]
    # the score, which is disputed
    H = lambda x, z, k: [[(x, z), (x, z+k)], [(x+k*.6, z), (x+k*.6, z+k)], [(x, z+k*.5), (x+k*.6, z+k*.5)]]; E = lambda x, z, k: [[(x+k*.5, z), (x, z), (x, z+k), (x+k*.5, z+k)], [(x, z+k*.5), (x+k*.4, z+k*.5)]]
    P += [q(l, .015) for l in H(-.88, 1.72, .20)+E(.42, 1.72, .20)+[[(-.66+.075*i, 1.73), (-.65+.075*i, 1.92)] for i in range(4)]+[[(-.71, 1.77), (-.38, 1.89)], [(-.30, 1.73), (-.29, 1.92)]]+[[(.62+.075*i, 1.73), (.63+.075*i, 1.92)] for i in range(4)]+[[(.57, 1.77), (.90, 1.89)], [(.98, 1.73), (.99, 1.92)], [(1.06, 1.73), (1.07, 1.92)], [(1.13, 1.80), (1.23, 1.90)], [(1.13, 1.90), (1.23, 1.80)]]]
    W.add(F, *P)
def tarp(W, F):
    """under there is a runabout. He's going to get it going again"""
    P = [(-1.9, .30, .20), (-1.72, .86, .62), (-1.05, .98, .84), (-.52, .94, 1.28), (.42, .94, 1.34), (.98, .98, .90), (1.74, .88, .74), (1.98, .30, .28)]; R = []
    for x, w, h in P: t = np.linspace(0, math.pi, 11); R.append(np.column_stack([np.full(11, x), w*np.cos(t)*(1+.05*np.sin(t*9+x*5)), .22+h*np.sin(t)**.62*(1+.02*np.sin(t*7+x*3))]))
    W.add(F, loft(R, 'awnwhite', smooth=44, ink=55, line=.8), *[tube([(x, w*c, .3+h*.0) for c in (1,)]+[(x, 0, .24+h)]+[(x, -w, .3)], .02, 'coral', 4) for x, w, h in ((-1.05, 1.0, .86), (.98, 1.0, .93))][:0], *[box(.40, .22, .22, c).move(x, y, z) for x, y, z, c in ((-1.2, -.6, 0, 'coraldk'), (-1.2, .6, 0, 'coraldk'), (1.25, -.6, 0, 'coraldk'), (1.25, .6, 0, 'coraldk'))], lathe([(.05, 0), (.34, .06), (.36, .12), (.30, .20), (.05, .24)], 'chrome', 14, smooth=30).rot('x', 72).move(2.25, -.5, .30)); W.cbox(F, 0, 0, 3.8, 1.8, -.1, 1.3, 'low')
def bins(W, F, n=3):
    """glass, tins, and things that are still moving"""
    for i in range(n):
        G = F.sub(-.62+i*.62, .03*(i % 2), (8, -5, 14)[i]); c = ('aqua', 'mustard', 'coral')[i]; W.add(G, lathe([(.20, 0), (.24, .05), (.27, .72), (.28, .74)], c, 12, smooth=30), *[torus(.262+i_*.004, .012, 'edgedk', 14, 4).move(0, 0, .25+i_*.26) for i_ in range(2)], *([lathe([(.30, 0), (.30, .05), (.12, .13), (0, .14)], c, 12, smooth=30).move(0, 0, .74), torus(.05, .014, 'chrome', 9, 5).rot('x', 90).move(0, 0, .90)] if i < 2 else [lathe([(.30, 0), (.30, .05), (.12, .13), (0, .14)], c, 12, smooth=30).rot('y', -64).move(.30, 0, .92), cyl(.24, .02, 'ink', 12, hull=0).move(0, 0, .70), *[q for x in (-.08, .06) for q in (tube([(x, 0, .70), (x*1.3, -.02, .90)], .012, 'fernlt', 4), gball(.05, 'bone', 7, 5).move(x*1.3, -.02, .93).set(line=0), gball(.022, 'ink', 5, 4).move(x*1.3, -.066, .94).set(line=0))]])); W.ccyl(G, 0, 0, .30, 0, .9, 'low')
def rack(W, F):
    """everybody's scooter, in order of who got home first"""
    W.add(F, tube([(-1.7, 0, 0), (-1.7, 0, .52), (1.7, 0, .52), (1.7, 0, 0)], .035, 'edge', 6), *[torus(.18, .022, 'edge', 12, 5, arc=.5).rot('y', 90).rot('x', 90).move(x, -.02, .52) for x in (-1.1, -.3, .5, 1.3)][:0])
    for x, a, c, k in ((-1.15, 6, 'coral', 1.), (-.38, -4, 'sky', 1.), (.42, 3, 'mustard', 1.), (1.12, -9, 'petal', .66)): G = F.sub(x, -.62, a); W.add(G, *[q.scale(k) for q in flat(scooter(c, {'coral': 'coraldk', 'sky': 'skydk', 'mustard': 'mustarddk', 'petal': 'pipdk'}[c]))]); W.cbox(G, 0, 0, .6*k, 1.4*k, 0, .9*k, 'low')
def library(W, F):
    """take one, leave one. Somebody keeps leaving the same one"""
    W.add(F, box(.16, .16, .80, 'wooddk'), bevel(box(1.02, .46, .86, 'aqua'), .04).move(0, 0, .80), box(.88, .10, .70, 'wooddk', hull=0).move(0, -.20, .88), loft([np.array([(-.62, y, 1.66), (.62, y, 1.66), (0, y, 2.02)]) for y in (-.32, .32)], 'coral', smooth=10, ink=30), front(at(circ(.09, 10), 0, 1.78), -.335, -.31, 'lampglow', glow=1, smooth=20, hull=.5)); r = random.Random(4)
    for z in (.90, 1.25):
        W.add(F, box(.88, .16, .03, 'wood', hull=0).move(0, -.22, z-.03)); x = -.41
        while x < .38: w, h = r.uniform(.035, .075), r.uniform(.19, .28); W.add(F, box(w, .12, h, r.choice(('coral', 'mustard', 'sky', 'bone', 'plum', 'petal3', 'fernlt')), line=.5, hull=.5).rot('y', r.choice((0, 0, 0, 7))).move(x+w/2, -.24, z)); x += w+.008
    W.lamp(F, (0, -.7, 1.7), 3.2, .6); W.glowat(F, (0, -.42, 1.78), .7); W.cbox(F, 0, 0, 1.05, .5, 0, 1.9); W.anchor('library', F, (0, -1.0, 0))
def doze(W, F, k=2, c='mustard', s=1.0):
    """a deckchair, and somebody checking their eyelids for holes"""
    W.add(F, *[tube([(x, -.62, .03), (x, .52, .86)], .022, 'pale', 5) for x in (-.32, .32)], *[tube([(x, .44, .03), (x, -.44, .50)], .022, 'pale', 5) for x in (-.29, .29)], *[tube([(-.34, y, z), (.34, y, z)], .02, 'pale', 5) for y, z in ((.52, .86), (-.44, .50))], *[loft([np.array([(x0, y, z) for x0 in (-.29+i*.116, -.29+(i+1)*.116)]+[(x0, y+.012, z-.02) for x0 in (-.29+(i+1)*.116, -.29+i*.116)]) for y, z in ((.50, .84), (.26, .50), (-.04, .30), (-.30, .36), (-.44, .49))], 'coral' if i % 2 else 'awnwhite', smooth=40, ink=60, hull=.5) for i in range(5)])
    from tech import resident
    for q in resident(k, c): W.add(F, grow(q.scale(.94*s).rot('x', -34).move(0, .02, .34), .2, 1.4, .05))
    W.add(F, box(.36, .26, .02, 'paper' if 'paper' in IDX else 'bone', line=.6).rot('x', 18).move(.02, -.16, .74)); W.cbox(F, 0, 0, .7, 1.2, 0, .8, 'low')
def chalk(W, at, x, y, a, pts, w=.02):
    """drawn on the path, by the management"""
    F = at(x, y, a); R = rotm('z', a)[:2, :2]; q = np.array([(p[0], p[1]) for p in pts])@R.T+V(x, y); P = []
    for u, v in zip(q[:-1], q[1:]): n = max(1, int(np.linalg.norm(v-u)/.3)); P += [u+(v-u)*i/n for i in range(n)]
    P.append(q[-1]); W.static.add(tube([(p[0], p[1], at(p[0], p[1], 0).o[2]+.012) for p in P], w, 'bone', 4, hull=0, ink=180).set(line=0))
def hopscotch(W, at, x, y, a):
    s = .52; sq = lambda i, j, w=1: [(i*s-s*w/2, j*s), (i*s+s*w/2, j*s), (i*s+s*w/2, (j+1)*s), (i*s-s*w/2, (j+1)*s), (i*s-s*w/2, j*s)]; [chalk(W, at, x, y, a, p) for p in (sq(0, 0), sq(0, 1), sq(-.5, 2), sq(.5, 2), sq(0, 3), sq(-.5, 4), sq(.5, 4))]; chalk(W, at, x, y, a, [(.70*math.cos(t)*.75, 5*s+.52*math.sin(t)) for t in np.linspace(0, math.pi, 9)])

def climber(W, F, s=1., seed=0):
    """goes up a wall, for the view. F: the foot of the wall, facing -y"""
    def make():
        r = random.Random(seed+40); o = []; lf = lambda x, y, z, k, c, a: [Soup(np.array([[(0, 0, 0), (k*.40, -.13*k, k*.36), (0, -.04*k, k*1.24)], [(0, 0, 0), (0, -.04*k, k*1.24), (-k*.40, -.13*k, k*.36)]]), c, smooth=8, ink=180, line=0, hull=.7).rot('y', a).move(x, y, z)]
        for i in range(5):
            a = (i-2)*.30+r.uniform(-.08, .08); L = 2.25*r.uniform(.72, 1.)*(1-.12*abs(i-2)); P = crom([(.10*(i-2), -.03, 0), (math.sin(a)*L*.36+r.uniform(-.1, .1), -.04, L*.38), (math.sin(a)*L*.75+r.uniform(-.14, .14), -.04, L*.72), (math.sin(a)*L, -.03, L)], 5); o.append(tube(P, .02, 'paledk', 4, rs=np.linspace(.032, .010, len(P)), smooth=70, ink=180).set(line=0))
            for j, p in enumerate(P[2:]):
                for s_ in (-1, 1): o += lf(p[0]+s_*.05, -.05-r.random()*.05, p[2]-.03, r.uniform(.17, .27), r.choice(('leaf', 'fern', 'bush', 'fern', 'leafblue')), s_*r.uniform(38, 100))
            if i % 2 == 0: o += [gball(1, 'petal' if i else 'coral', 7, 5, sq=(.075, .05, .075)).move(P[-1][0], -.09, P[-1][2]).set(line=0), gball(.03, 'mustard', 5, 4, hull=.3).move(P[-1][0], -.14, P[-1][2]).set(line=0)]
        return o, []
    put(W, F, proto(('climb', seed % 3), make), s, .05, 2.2)

def backs(W, at, up_):
    """the allotments, between the snicket and the edge of the world. at(x, y, yaw, z): a frame on the ground"""
    r = random.Random(6); dn = -.12
    fence(W, lambda x, y, a: at(x, y, a, dn), [(-62.9, -1.0), (-60.4, -4.0), (-56.4, -5.5), (-51.9, -5.9), (-50.2, -6.1)], [[3.0, .92, 0], [7.6, 1.55, 0]])
    G = lambda x, y, a=0: at(x, y, a, .02)
    A = G(-58.9, -8.3, 14); bedbox(W, A, 2.0, 3.4, 'wood'); [bulb_plant(W, A.sub(x, y, x*200+y*90, .26), .72, tip=t, seed=i) for i, (x, y, t) in enumerate((x, y, t) for y, t in ((-1.2, 'coral'), (-.55, 'coral'), (.10, 'mustard')) for x in (-.6, 0, .6))]; [leafy(W, A.sub(x, y, x*90, .26), .70, 'leafblue', 7, i) for i, (x, y) in enumerate(((-.6, .80), (0, .82), (.6, .78), (-.3, 1.32), (.35, 1.3)))]
    B = G(-55.8, -9.1, 4); bedbox(W, B, 2.0, 3.2, 'coral'); beanpoles(W, B.sub(0, -.75, 0, .26)); scarecrow(W, B.sub(.0, .95, 8, .24)); [mushroom(W, B.sub(x, .75+.35*(i % 2), 0, .26), .55, 'mustard' if i % 2 else 'coral', seed=i) for i, x in enumerate((-.72, .72))]; [leafy(W, B.sub(x, .30, x*90, .26), .6, 'leaf', 6, 9) for x in (-.65, 0, .65)]
    marrow(W, G(-52.6, -10.2, -14)); bubblehouse(W, G(-63.9, -5.1, -62)); hut(W, G(-60.2, -12.0, 12), 'coral'); butt(W, G(-58.2, -12.6, 20)); doze(W, G(-57.6, -11.2, 34), 2, 'mustard', 1.0); W.anchor('allotment', G(-57.2, -6.7), (0, 0, 0))
    W.add(G(-61.6, -9.6, 40), loft([ring(rrect(.78, .5, .1, 2), .30), ring(rrect(1.0, .68, .12, 2), .62)], 'aqua', smooth=20, ink=34), plate(Polygon(rrect(.86, .54, .1, 2)), .50, .54, 'soil', hull=0), torus(.17, .05, 'black', 14, 6).rot('y', 90).move(-.62, 0, .18), *[tube([(-.5, y, .34), (.95, y, .60)], .025, 'pale', 5) for y in (-.24, .24)], *[tube([(.45, y, .34), (.52, y, 0)], .022, 'pale', 5) for y in (-.22, .22)])
    for x, y, s in ((-54.4, -13.6, 1.0), (-62.9, -9.2, .8)): curl_plant(W, G(x, y, x*30), s, 'fern', 'coral', 3)
    # worn grass, and the reason for it
    a = math.radians(292); D = V(-51.4+24.6*math.cos(a), 8.2+23.8*math.sin(a))
    return D

def lookout(W, at, x, y, a):
    """the low bit of the wall, where the view comes in. Whoever is thirteen this year has it. a: which way they face"""
    F = at(x, y, a, .02); W.add(F, plate(Polygon(circ(1.95, 26)), 0, .02, 'plum', ink=40), *[plate(Polygon(circ(q, 26)).difference(Polygon(circ(q-.16, 26))), .02, .026, 'petal2', ink=180, hull=0, line=0) for q in (1.78, 1.24)])
    for i, (bx, by, ya, c) in enumerate(((-1.12, .10, 16, 'coral'), (.06, .46, -3, 'mustard'), (1.20, .02, -20, 'aqua'))):
        B = F.sub(bx, by, ya, .02); W.add(B, loft([ring(circ(.52, 14, 0, .55), 0), ring(circ(.62, 14, 0, .64), .16), ring(circ(.58, 14, 0, .58)+V(0, .05), .34), ring(circ(.40, 14, 0, .34)+V(0, .22), .60), ring(circ(.16, 14, 0, .12)+V(0, .34), .80)], c, smooth=60, ink=60), gball(.07, 'edgedk', 7, 5, hull=.5).move(0, .36, .82)); W.anchor('edge%d' % i, B, (0, -.06, .40)); W.ccyl(B, 0, .10, .46, 0, .34, 'low')
    T = F.sub(.56, -.62, 0, .02); W.add(T, cyl(.40, .05, 'wood', 16), cyl(.20, .24, 'wooddk', 12).move(0, 0, .05), cyl(.40, .05, 'wood', 16).move(0, 0, .29), cyl(.06, .10, 'coral', 9, .07).move(-.16, .10, .34), cyl(.06, .10, 'aqua', 9, .07).move(.20, .02, .34), *[bevel(box(.30, .22, .02, c), .004).rot('z', r).move(.02, -.16, .34+i*.021) for i, (c, r) in enumerate((('petal', 8), ('sky', -14), ('mustard', 22)))]); W.ccyl(T, 0, 0, .40, 0, .34, 'low')
    L = F.sub(-.52, -.86, 0, .02); W.add(L, cyl(.12, .04, 'edgedk', 10), cyl(.09, .20, 'lampglow', 10, glow=1, hull=.6).move(0, 0, .04), lathe([(.13, .24), (.05, .32), (.05, .34)], 'edgedk', 10), tube([(-.10, 0, .26), (0, 0, .46), (.10, 0, .26)], .010, 'edgedk', 4)); W.lamp(L, (0, 0, .5), 4.2, .7); W.glowat(L, (0, 0, .14), 1.1)
    S = F.sub(-1.75, -1.05, -24, .02); W.add(S, *[tube([(0, 0, .96), (.36*math.cos(q), .36*math.sin(q), 0)], .022, 'wood', 5) for q in (.5, 2.6, 4.7)], cyl(.075, .62, 'coral', 12, .06).rot('x', 68).move(0, .16, .92), cyl(.095, .10, 'bone', 12).rot('x', 68).move(0, -.36, 1.13), gball(.045, 'edgedk', 7, 5).move(0, .20, .92)); W.ccyl(S, 0, 0, .22, 0, 1.0, 'low'); W.anchor('spyglass', S, (0, .5, 0), 180)
    for px, py in ((-2.35, -.20), (2.35, -.30)): W.add(F.sub(px, py), tube(crom([(0, 0, 0), (.03, 0, 1.2), (-.02, 0, 2.55)], 5), .045, 'pale', 6), gball(.07, 'mustard', 7, 5).move(-.02, 0, 2.58)); W.ccyl(F, px, py, .09, 0, 2.4)
    string_lights(W, [F.pt(2.33, -.30, 2.5), F.pt(-2.37, -.20, 2.5), F.pt(-2.75, 2.1, 2.9)], 8, .34); W.add(F.sub(-2.75, 2.1), tube([(0, 0, 0), (0, 0, 2.92)], .045, 'pale', 6), gball(.07, 'coral', 7, 5).move(0, 0, 2.95)); W.ccyl(F, -2.75, 2.1, .09, 0, 2.6)
    W.add(F.sub(1.86, .92, 30, .02), *[q.move(x, 0, 0) for x in (-.10, .10) for q in (bevel(box(.12, .28, .06, 'bone'), .02), bevel(box(.115, .20, .08, 'coral'), .03).move(0, .03, .05))])        # somebody walks home in their socks

def onwall(built, p, d):
    """from p, heading d: the foot of the first wall you'd walk into, as a frame facing back at you"""
    l = LineString([p, (p[0]+d[0]*30, p[1]+d[1]*30)]); best = None
    for g in (built.geoms if hasattr(built, 'geoms') else [built]):
        q = np.array(g.exterior.coords)
        for a, b in zip(q[:-1], q[1:]):
            h = LineString([a, b]).intersection(l)
            if h.is_empty: continue
            t = math.dist(p, (h.x, h.y)) if h.geom_type == 'Point' else 1e9
            if best is None or t < best[0]: best = (t, (h.x, h.y), b-a)
    if best is None: return None
    t, (x, y), u = best; u = u/np.linalg.norm(u); n = V(u[1], -u[0]); n = n if n[0]*d[0]+n[1]*d[1] < 0 else -n; return x+n[0]*.03, y+n[1]*.03, math.degrees(math.atan2(n[0], -n[1]))
