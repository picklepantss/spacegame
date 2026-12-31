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
# ------------------------------------------------------------------ for people with something on. These stand on the ground, or on a chest
def sofa():
    """seats two. It has been to number four, number two, and number four"""
    c, d = 'coral', 'coraldk'; q = [bevel(box(1.75, .80, .30, c), .07).move(0, 0, .16), bevel(box(1.75, .26, .74, c), .09).move(0, .32, .20)]
    for s in (-1, 1): q += [bevel(box(.26, .82, .50, c), .09).move(s*.86, 0, .16), bevel(box(.70, .60, .17, d), .06).move(s*.37, -.08, .42), bevel(box(.66, .16, .40, d), .06).rot('x', -10).move(s*.37, .16, .52)]
    return q+[cyl(.035, .17, 'wood', 7).move(x, y, 0) for x in (-.80, .80) for y in (-.30, .32)]+[gball(1, 'mustard', 12, 8, sq=(.17, .08, .17)).rot('y', 20).move(-.48, .02, .74)]
def ladder():
    """three metres of it. The top's at z=3"""
    return [bar(s*.24, 0, s*.17, 3.0, -.03, .03, .055, 'mustard') for s in (-1, 1)]+[cyl(.018, .46-.0467*i*.6, 'chrome', 6).rot('y', 90).move(-(.23-.014*i), 0, .28+.3*i) for i in range(9)]
def hopper():
    """it's got a face. It doesn't like what happens next"""
    f = lambda q: q.set(line=0); q = [lathe([(.02, 0), (.20, .03), (.32, .16), (.35, .32), (.30, .49), (.16, .60), (.02, .63)], 'petal2', 20, smooth=80, ink=180, caps=(True, True))]
    for s in (-1, 1): q += [tube([(s*.09, 0, .57), (s*.13, .01, .70), (s*.19, .02, .80)], .032, 'petal2', 8, smooth=80, ink=180), gball(.045, 'coraldk', 8, 6).move(s*.195, .02, .81), f(gball(1, 'white', 10, 8, sq=(.065, .03, .085), hull=.4)).move(s*.105, -.305, .40), f(gball(.028, 'ink', 8, 6, hull=0)).move(s*.095, -.332, .39)]
    return q+[f(tube([(-.10, -.318, .22), (0, -.336, .195), (.10, -.318, .22)], .012, 'ink', 5, hull=0))]
def springcap():
    """a toadstool nobody's told is for sitting on. The top's at z=.46"""
    prof = [(.26, .10), (.50, .09), (.60, .16), (.61, .24), (.54, .35), (.38, .43), (.18, .465), (.02, .47)]; q = [lathe([(.30, 0), (.23, .06), (.22, .12), (.30, .17)], 'bone', 16, smooth=60, ink=180), lathe(prof, ['bonedk', 'bonedk', 'petal', 'petal', 'petal', 'petal', 'petal'], 22, smooth=70, ink=180, caps=(False, True))]
    rr, zz = zip(*prof[3:][::-1])
    for j in range(8): R, a = (.02, 0) if j == 0 else ((.34 if j % 2 else .52), j*TAU/7+.3); z = float(np.interp(R, rr, zz)); q.append(gball((.10 if j == 0 else .085 if j % 2 else .062), 'white', 9, 5, sq=(1, 1, .22), hull=0).rot('y', 52*(R/.6)**2).rot('z', math.degrees(a)).move(R*math.cos(a), R*math.sin(a), z).set(line=0))
    return q
def pup():
    """a small one. It floats. Nobody's quite sure which end it thinks with"""
    f = lambda q: q.set(line=0); q = [gball(1, 'petal', 18, 12, sq=(.17, .25, .165)), gball(1, 'petallt', 12, 8, sq=(.115, .10, .085)).move(0, -.215, -.045), f(gball(.040, 'ink', 9, 7)).move(0, -.315, -.015), tube([(0, .23, .05), (.02, .31, .14), (-.01, .36, .22)], .022, 'petal', 7, smooth=80, ink=180), gball(.042, 'petallt', 8, 6).move(-.01, .365, .24), torus(.150, .020, 'mustard', 16, 6).rot('x', 90).move(0, -.125, -.01), gball(.030, 'yellow', 8, 6).move(0, -.13, -.185)]
    for s in (-1, 1): q += [f(gball(.052, 'white', 10, 8, hull=.4)).move(s*.072, -.215, .078), f(gball(.026, 'ink', 8, 6, hull=0)).move(s*.070, -.256, .084), gball(1, 'petallt', 10, 7, sq=(.030, .060, .115)).rot('y', s*24).move(s*.175, -.07, .005), gball(1, 'petallt', 8, 6, sq=(.045, .075, .020)).rot('y', s*-14).move(s*.17, .10, -.10)]
    return q
def deckchair():
    """for lying about in under a lamp"""
    q = [sweep(np.array([(0, -.62, .22), (0, -.30, .20), (0, .02, .26), (0, .34, .56), (0, .60, .92)]), np.array([(-.27, -.012), (.27, -.012), (.27, .012), (-.27, .012)]), 'petal2', smooth=60, ink=40)]
    for s in (-1, 1): q += [tube([(s*.30, -.70, .24), (s*.30, -.28, .22), (s*.30, .02, .27), (s*.30, .36, .57), (s*.30, .66, 1.00)], .024, 'wood', 6), tube([(s*.30, -.62, 0), (s*.30, .30, .54)], .022, 'wood', 6), tube([(s*.30, .56, 0), (s*.30, -.30, .24)], .022, 'wood', 6)]
    return q+[cyl(.022, .60, 'wood', 6).rot('y', 90).move(-.30, y, z) for y, z in ((-.70, .24), (.66, 1.0), (-.62, .02), (.56, .02))]
def roller():
    """a long way up, for somebody not very tall. The wet end's at z=-1.35"""
    return [tube([(0, 0, .42), (0, 0, -1.10)], .015, 'wood', 6, ink=180), tube([(0, 0, -1.10), (.15, 0, -1.16), (.15, 0, -1.30), (.12, 0, -1.33)], .010, 'chrome', 5), cyl(.055, .25, 'petal3', 12, smooth=30, ink=60).rot('y', 90).move(-.13, 0, -1.33)]
def tin(): return [cyl(.13, .24, 'chrome', 14, bev=.008, smooth=30, ink=50), cyl(.115, .006, 'petal3', 14, hull=0).move(0, 0, .238), tube(bez([(-.13, 0, .20), (-.12, -.06, .05), (.12, -.06, .05), (.13, 0, .20)], 7), .007, 'chromedk', 5), gball(1, 'petal3', 8, 6, sq=(.035, .012, .075), hull=.5).move(.05, -.128, .17)]
def squeeze():
    """squeezebox, right-hand end. The left one's the same; the middle's bellows"""
    return [bevel(box(.075, .20, .34, 'red'), .02).move(0, 0, -.17), *[box(.012, .03, .030, 'white', hull=.5).move(-.040, -.075, -.13+.038*i).set(line=.6) for i in range(7)], *[box(.078, .012, .02, 'mustard', hull=0).move(0, -.10, z) for z in (-.14, .12)]]
def pleat(): return [front(crect(-.145, .145, -.09, .09, .02), -.010, .010, 'petal3', ink=30).rot('z', 90)]
def hatful(): return [lathe([(.10, 0), (.12, .02), (.125, .10), (.21, .115), (.215, .125), (.12, .12), (.105, .04)], 'shoenavy', 16, smooth=40, ink=60, caps=(True, True)), *[cyl(.022, .006, 'yellow', 8).rot('x', a).move(x, y, .055) for x, y, a in ((.03, .02, 20), (-.04, .01, -15), (.0, -.04, 10), (.06, -.03, 30))]]
def bulb(): return [gball(1, 'lampglow', 14, 10, sq=(.095, .095, .115), glow=1).move(0, 0, .13), cyl(.042, .07, 'chrome', 9, bev=.006).move(0, 0, -.03)]
def swatch(c): return lambda: [front(np.array([(-.19, -.16), (-.06, -.18), (.08, -.165), (.20, -.17), (.19, .02), (.205, .15), (.05, .17), (-.10, .16), (-.20, .17), (-.185, 0)]), -.006, .0, c, hull=.3)]
def radio(): return [bevel(box(.42, .15, .25, 'aqua'), .035), *[cyl(.075, .01, 'ink', 14, hull=.5).rot('x', 90).move(s*.12, -.080, .12) for s in (-1, 1)], *[cyl(.035, .014, 'mustard', 10, hull=0).rot('x', 90).move(s*.12, -.088, .12) for s in (-1, 1)], tube(bez([(-.15, 0, .24), (-.13, 0, .35), (.13, 0, .35), (.15, 0, .24)], 7), .013, 'chrome', 6), tube([(.17, .04, .25), (.27, .05, .60)], .006, 'chrome', 5), gball(.014, 'red', 6, 5).move(.27, .05, .61)]
ALL = dict(bins=bins, mug=mug, glass=glass, fork=fork, slice=slice_, paper=paper, book=book, ladle=ladle, phone=phone, game=game, knit=knit, menu=menu, tray=tray, drinks=drinks, balloon=balloon, can=can, bag=bag, box=box_)
from dishes import DISHES
ALL.update(DISHES)
ALL.update(pea=pea, boot=boot)
ALL.update(sofa=sofa, ladder=ladder, hopper=hopper, pup=pup, deckchair=deckchair, roller=roller, tin=tin, squeeze=squeeze, pleat=pleat, hatful=hatful, bulb=bulb, radio=radio, springcap=springcap, **{f'swatch{i}': swatch(c) for i, c in enumerate(('bone', 'paper', 'cream' if 'cream' in IDX else 'white', 'bone', 'petal2'))})
if __name__ == '__main__':
    G = GLB()
    for n, f in ALL.items():
        m = Model(); m.add(*flat(f())); m.build(9); kit.bvh_of(m.P); u, nn, iv = uniq(m.P, m.N); m.AO = np.clip(par(kit._ao_job, u, nn, 14, .5, chunks=8)[iv], .55, 1).reshape(-1, 3); G.add(n, m); print(n, len(m.P), end='  ')
    G.save(A_+('' if A_.endswith('/') else '/')+'things.glb')
