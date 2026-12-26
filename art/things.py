"""What everybody else has got in their hands. Modelled round a palm: fingers point down (-z), and what's up when you hold your arm out is towards -y."""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from npcs import *
from shell import crect
from scene import bar, flat
gball = kit.ball
A_ = os.environ.get('OUT', OUT)
up = lambda q, z=-.075, y=0.: [x.rot('x', 90).move(0, y, z) for x in q]        # something that stands up, held level
dots = lambda P, c, r: [cyl(r, .008, c, 6, hull=0).set(line=0).move(x, y, .012) for x, y in P]

def mug(c='bone'): return up([lathe([(.036, 0), (.042, .01), (.042, .092), (.036, .092), (.034, .02)], c, 10, smooth=40, ink=60, caps=(True, True)), cyl(.034, .004, 'wooddk', 9, hull=0).move(0, 0, .080).set(line=0), torus(.026, .008, c, 8, 4).rot('x', 90).move(.056, 0, .048)], y=.05)
def glass(): return up([lathe([(.030, 0), (.034, .01), (.022, .025), (.040, .11), (.050, .165)], 'glassblue', 10, smooth=50, ink=60, caps=(True, True)), lathe([(.048, .160), (.052, .185), (.034, .215), (.006, .228)], 'bone', 10, smooth=60, ink=90), gball(.017, 'red', 7, 5).move(.008, 0, .238), tube([(-.012, 0, .15), (-.026, 0, .30)], .006, 'coral', 5)], y=.07)
def fork(): return [tube([(0, 0, .03), (0, -.004, -.10)], .006, 'chrome', 5, ink=180), front(np.array([(-.014, -.10), (.014, -.10), (.017, -.13), (-.017, -.13)]), -.006, .0, 'chrome'), *[front(np.array([(x-.003, -.128), (x+.003, -.128), (x+.002, -.165), (x-.002, -.165)]), -.006, 0, 'chrome', hull=.6) for x in (-.013, 0, .013)]]
def slice_():
    P = np.array([(-.078, 0), (.078, 0), (.012, -.215), (-.012, -.215)]); q = [front(P, -.012, .006, 'cheese', ink=40), sweep(np.array([(-.082, -.004, .004), (0, -.008, .016), (.082, -.004, .004)]), circ(.018, 7), 'crust', smooth=60, ink=90), *[cyl(.020, .006, 'pep', 8, hull=0).rot('x', 90).move(x, -.013, z).set(line=.6) for x, z in ((-.028, -.045), (.030, -.062), (-.004, -.115))], front(np.array([(-.060, -.02), (-.044, -.02), (-.040, -.075), (-.050, -.090), (-.058, -.07)])+V(.09, -.10), -.014, -.004, 'cheese', hull=.6)]
    return [x.rot('x', 8).move(0, -.012, -.055) for x in q]
def paper():
    """the Perigee Gazette. Both hands, elbows out, everybody else out of the way"""
    o = []
    for s in (-1, 1):
        g = [box(.31, .008, .44, 'paper').move(s*.156, 0, 0), *[box(w, .004, .012, 'ink', hull=0, line=0).move(s*.156+(w-.24)/2*-1*0, -.006, z) for w, z in ((.24, .30), (.24, .26), (.24, .22), (.24, .10), (.24, .06))], box(.10, .004, .075, 'sky', hull=0, line=0).move(s*.156-.07, -.006, .135), box(.25, .004, .034, 'ink', hull=0, line=0).move(s*.156, -.006, .355)]; o += [x.rot('z', s*-14) for x in g]
    return [x.rot('x', -14) for x in o]
def book(c='coral'): return [x.rot('x', -38) for s in (-1, 1) for x in [q.rot('z', s*-16) for q in (box(.145, .014, .20, c).move(s*.074, .010, 0), box(.135, .014, .185, 'paper').move(s*.069, -.004, .007), *[box(.095, .003, .007, 'ink', hull=0, line=0).move(s*.069, -.012, z) for z in (.15, .125, .10, .075)])]]
def ladle(): return [tube([(0, 0, .06), (0, -.01, -.20), (0, -.02, -.44)], .011, 'wood', 6, ink=180), lathe([(.012, 0), (.050, .012), (.062, .045), (.054, .045), (.040, .016)], 'chrome', 10, smooth=50, ink=60).move(0, -.02, -.485)]
def phone(): return [tube([(0, .02, .02), (0, .035, -.05), (0, .02, -.12)], .017, 'coral', 7, smooth=60, ink=120), *[cyl(.028, .026, 'coral', 9).rot('x', 90).move(0, .012, z) for z in (.03, -.13)]]
def game(): return [bevel(front(crect(-.11, .11, -.055, .055, .03), -.014, .014, 'mustard'), .006), front(crect(-.055, .055, -.038, .038, .008), -.018, -.012, 'glassteal' if 'glassteal' in IDX else 'aqua', glow=1, hull=.6), *[cyl(.013, .01, 'red', 7).rot('x', 90).move(x, -.014, z) for x, z in ((.078, .012), (.094, -.012))], *[box(.034, .008, .011, 'bone', hull=.6).rot('y', a).move(-.083, -.017, 0) for a in (0, 90)]]
def knit(): return [front(np.array([(-.10, -.20), (.09, -.21), (.10, -.01), (-.10, 0)]), -.012, .012, 'petal3', ink=40), *[front(np.array([(-.10, z), (.09, z-.004), (.092, z+.018), (-.10, z+.022)]), -.016, -.008, 'bone', hull=.4) for z in (-.16, -.09)], *[tube([(s*.18, .0, .10), (s*-.09, -.012, -.02)], .006, 'chrome', 5) for s in (-1, 1)], *[gball(.012, 'red', 6, 4).move(s*.185, 0, .104) for s in (-1, 1)]]
def menu(): return [x for s in (-1, 1) for x in [q.rot('z', s*-22) for q in (bevel(box(.17, .010, .30, 'tomato' if 'tomato' in IDX else 'coral'), .003).move(s*.086, .006, -.15), box(.150, .004, .275, 'paper', hull=0).move(s*.086, -.002, -.1375), *[box(.10, .003, .008, 'ink', hull=0, line=0).move(s*.086, -.006, z) for z in (.06, .035, .01, -.07, -.095)], cyl(.030, .003, 'cheese', 9, hull=0).rot('x', 90).move(s*.086, -.006, -.025))]]
def tray(pizza=True):
    q = [cyl(.23, .014, 'chrome', 18, bev=.005, smooth=30, ink=50)]
    if pizza: q += [cyl(.185, .018, 'crust', 16, smooth=30, ink=60).move(0, 0, .014), cyl(.165, .008, 'cheese', 16, hull=0).move(0, 0, .030), *[cyl(.024, .006, 'pep', 8, hull=0).move(.105*math.cos(a), .105*math.sin(a), .037).set(line=.6) for a in np.arange(6)*TAU/6+.3], cyl(.024, .006, 'pep', 8, hull=0).move(0, 0, .037).set(line=.6)]
    return q
def drinks(): return tray(False)+[x.move(p[0], p[1], .014) for p, c in (((-.09, .05), 'petal2'), ((.08, .07), 'mustard'), ((.01, -.09), 'aqua')) for x in (lathe([(.030, 0), (.036, .012), (.026, .03), (.046, .15)], c, 9, smooth=50, ink=60, caps=(True, True)), tube([(0, 0, .13), (.02, 0, .22)], .006, 'bone', 4))]
def balloon(c='coral'): return [tube([(0, 0, 0), (.02, .01, .35), (-.01, 0, .74)], .0045, 'bone', 4, ink=180, hull=.5), lathe([(.012, .73), (.035, .76), (.125, .87), (.150, .98), (.125, 1.09), (.06, 1.155), (.004, 1.17)], c, 13, smooth=80, ink=120)]
def can(): return [lathe([(.085, 0), (.095, .02), (.090, .17), (.078, .175)], 'teal', 12, smooth=40, ink=50, caps=(True, True)).move(0, -.02, -.26), tube([(0, -.10, -.20), (0, -.22, -.12), (0, -.29, -.05)], .015, 'teal', 6), cyl(.034, .02, 'mustard', 9).rot('x', 55).move(0, -.31, -.045), tube(bez([(0, .06, -.10), (0, .05, -.02), (0, -.09, -.02), (0, -.09, -.10)], 6), .011, 'tealdk' if 'tealdk' in IDX else 'edgedk', 6)]
def bag(c='mustard'): return [loft([np.array([(-.10, -.055, -.34), (.10, -.055, -.34), (.10, .055, -.34), (-.10, .055, -.34)]), np.array([(-.12, -.065, -.12), (.12, -.065, -.12), (.12, .065, -.12), (-.12, .065, -.12)])], c, smooth=10, ink=30), *[tube(bez([(-.05, y, -.12), (-.05, y*.4, 0), (.05, y*.4, 0), (.05, y, -.12)], 6), .007, 'wood', 5) for y in (-.05, .05)], *[gball(.036, k, 7, 5).move(x, .0, -.105) for x, k in ((-.05, 'leaf'), (.02, 'coral'))], tube([(.07, 0, -.13), (.11, 0, .04)], .018, 'crust', 6)]
def box_(): return [bevel(box(.40, .40, .045, 'bone'), .006), box(.401, .401, .006, 'coral', hull=0).move(0, 0, .022), cyl(.10, .004, 'coral', 14, hull=0).move(0, 0, .046)]
def bins():
    """for looking at birds. There are no birds"""
    return [x for s in (-1, 1) for x in (cyl(.036, .075, 'edgedk', 10, bev=.006, smooth=30, ink=50).rot('x', 90).move(s*.042, .02, 0), cyl(.046, .050, 'edge', 10, bev=.006, smooth=30, ink=50).rot('x', 90).move(s*.046, -.05, 0), cyl(.038, .004, 'glassblue', 10, hull=0, glow=1).rot('x', 90).move(s*.046, -.099, 0).set(line=0), torus(.028, .008, 'black', 9, 5).rot('x', 90).move(s*.040, .024, 0))]+[box(.05, .05, .022, 'mustard').move(0, -.02, -.010)]
def pea():
    """Brian. He's never been out"""
    return [*fork(), gball(.052, 'mosslt', 16, 12).move(0, -.006, -.205), gball(.013, 'white', 8, 6, hull=0).set(line=0).move(-.022, -.050, -.182), *[gball(1, 'ink', 8, 6, sq=(.0055, .004, .0085), hull=0).set(line=0).move(x, -.0560, -.206) for x in (-.013, .013)]]
def boot():
    """the other one"""
    return up([lathe([(.050, .05), (.049, .10), (.047, .21), (.057, .235), (.057, .255), (.044, .255)], 'mustard', 12, smooth=60, ink=70, caps=(False, True)), gball(1, 'mustard', 12, 8, sq=(.055, .095, .055)).move(0, -.040, .050), box(.082, .160, .026, 'ink', .009, hull=.4).move(0, -.042, 0)], z=-.20)
ALL = dict(bins=bins, mug=mug, glass=glass, fork=fork, slice=slice_, paper=paper, book=book, ladle=ladle, phone=phone, game=game, knit=knit, menu=menu, tray=tray, drinks=drinks, balloon=balloon, can=can, bag=bag, box=box_)
from dishes import DISHES
ALL.update(DISHES)
ALL.update(pea=pea, boot=boot)
if __name__ == '__main__':
    G = GLB()
    for n, f in ALL.items():
        m = Model(); m.add(*flat(f())); m.build(9); kit.bvh_of(m.P); u, nn, iv = uniq(m.P, m.N); m.AO = np.clip(par(kit._ao_job, u, nn, 14, .5, chunks=8)[iv], .55, 1).reshape(-1, 3); G.add(n, m); print(n, len(m.P), end='  ')
    G.save(A_+('' if A_.endswith('/') else '/')+'things.glb')
