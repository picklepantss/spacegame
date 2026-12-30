"""Out past the ring road: three more things people race in, for people who hadn't planned on racing.
Same rules as art/kart.py. Run: python art/gp.py"""
from kart import *

def slice_():
    """a slice. Family size. It was going to be delivered"""
    q = []; Y0, Y1, W = -1.25, .66, .74; n = 10
    P = np.array([(0, Y0), (W, Y1), (-W, Y1)]); from shapely.geometry import Polygon; base = Polygon([(-.05, Y0), (.05, Y0), (W, Y1), (-W, Y1)])
    q.append(plate(base.buffer(-.02).buffer(.02), .27, .34, 'crust', bottom=True)); q.append(plate(base.buffer(-.035), .34, .375, 'doorred'))
    # cheese, some of which has ideas of its own
    e = [(-.04, Y0+.10)]; rng = np.random.default_rng(5)
    q.append(plate(base.buffer(-.055).buffer(.02), .37, .415, 'cheese'))
    for s in (1, -1):
        for y, l, r in ((-.72, .16, .045), (-.30, .24, .055), (.02, .13, .05), (.34, .20, .06)): k = (y-Y0)/(Y1-Y0); x = s*(W*k-.02); q.append(tube([(x-.05*s, y, .395), (x+.015*s, y, .375), (x+.03*s, y, .30), (x+.03*s, y, .36-l)], r, 'cheese', 9, rs=[r*.8, r, r*.8, r*1.05], smooth=80, ink=180)); q.append(gball(r*1.05, 'cheese', 9, 6).move(x+.03*s, y, .36-l))
    q.append(tube(crom([(-W-.05, Y1-.03, .36), (-W*.5, Y1+.09, .40), (0, Y1+.12, .41), (W*.5, Y1+.09, .40), (W+.05, Y1-.03, .36)], 5), .145, 'crustdk', 14, rs=None, smooth=80, ink=180))
    for x, y, r in ((0, -.72, .115), (-.24, -.18, .13), (.28, -.26, .115), (.47, .34, .12), (-.49, .30, .125)): q.append(bevel(cyl(r, .030, 'pep', 18), .008).move(x, y, .408)); q += [g_(cyl(r*.16, .006, 'cheese', 7, hull=0)).move(x+r*.4*math.cos(a), y+r*.4*math.sin(a), .437) for a in (.4, 2.5, 4.4)]
    for x, y, a in ((.10, -.46, 20), (-.10, -.98, 70), (.52, .05, 10)): q.append(torus(.042, .020, 'ink', 14, 7, smooth=80, ink=180).rot('x', 12).rot('z', a).move(x, y, .425))
    for x, y, a in ((-.32, .08, 40), (.13, -.12, -30)): q.append(g_(front(np.array([(-.10, 0), (-.03, .045), (.05, .035), (.11, 0), (.04, -.04), (-.04, -.035)]), -.004, .004, 'leaf', hull=.5)).rot('x', 90).rot('z', a).move(x, y, .425))
    # the box it came in, which is where he stands
    q += [bevel(box(.62, .62, .13, 'prestowh'), .012).move(0, .22, .42), bevel(box(.645, .645, .035, 'presto'), .010).move(0, .22, .53)]
    # headlamps, in the last of the mozzarella
    for s in (1, -1): q += [torus(.070, .016, 'chrome', 20, 6, smooth=70, ink=180).rot('x', 90).move(s*.21, -.80, .47), g_(gball(.062, 'bulbon', 14, 9, sq=(1, .55, 1), glow=1, hull=.3)).move(s*.21, -.805, .47), bevel(cyl(.082, .12, 'chrome', 16, r2=.03), .005).rot('x', -90).move(s*.21, -.79, .47)]
    q += [pipe([(0, -.16, .43), (0, -.20, .72), (0, -.12, .92)], .020, 'chrome', 8)]; q += [torus(.135, .018, 'sealdk', 24, 7, smooth=70, ink=180).rot('x', -32).move(0, -.10, .94), g_(gball(.03, 'presto', 9, 6)).move(0, -.11, .93)]
    for s in (1, -1): q.append(fix_out(loft([ring(circ(a, 14), z) for a, z in ((.045, 0), (.060, .06), (.092, .15))], 'chrome', smooth=50, ink=60)).rot('x', -84).move(s*.30, .74, .30)); q.append(g_(cyl(.074, .004, 'glowamber', 14, glow=1, hull=0)).rot('x', -84).move(s*.30, .865, .312))
    q += [axle(1.0).move(0, .42, .24), axle(.62).move(0, -.55, .24)]
    # a very small flag, so nobody eats it
    q += [tube([(.40, .50, .40), (.42, .54, 1.25)], .012, 'plank', 6), front(np.array([(0, 0), (.26, .07), (0, .15)]), -.006, .006, 'doorgreen').move(.42, .54, 1.09)]
    return q
def pot():
    """serves forty"""
    q = []; H = lambda rows, c, **k: lathe(rows, c, 34, **{**dict(smooth=50, ink=60), **k}).scale(1, 1.18, 1)
    q.append(H([(.40, .20), (.50, .23), (.545, .34), (.555, .62), (.585, .655), (.585, .69), (.545, .70)], ['enamb', 'enamb', 'enamb', 'enamb', 'foam', 'foam'], caps=(True, False))); q.append(g_(fix_out(H([(.543, .70), (.53, .60), (.50, .56), (.0, .555)], 'enamc', caps=(False, False), smooth=60, ink=180, hull=0)).flip()))
    q.append(g_(torus(.557, .012, 'foam', 40, 5, hull=.3)).scale(1, 1.18, 1).move(0, 0, .30))
    # soup. There's always soup
    q.append(g_(cyl(.525, .02, 'melon', 30, hull=0)).scale(1, 1.18, 1).move(0, 0, .565)); rng = np.random.default_rng(8)
    for i in range(12): a = i/12*TAU+.2; r = rng.uniform(.40, .47); q.append([bevel(box(.09, .09, .07, 'doororange'), .012), gball(.045, 'leaf', 9, 6), gball(.05, 'cheese', 9, 6)][i % 3].rot('z', i*37).move(math.cos(a)*r, math.sin(a)*r*1.18, .57))
    for s in (1, -1): q.append(tube(crom([(s*.55, -.13, .56), (s*.68, -.11, .58), (s*.70, 0, .585), (s*.68, .11, .58), (s*.55, .13, .56)], 5), .030, 'chrome', 9, smooth=80, ink=180))
    # the lid's a windscreen now
    L = lathe([(.40, 0), (.42, .02), (.30, .10), (.10, .15), (0, .155)], 'enamb', 30, smooth=50, ink=60); q += [L.rot('x', 62).move(0, -.60, .92), gball(.055, 'foam', 12, 8).move(0, -.76, 1.0), g_(torus(.415, .014, 'foam', 34, 5, hull=.3)).rot('x', 62).move(0, -.60, .92)]
    # and it's on the boil
    F = [(.0, .0), (.055, .05), (.045, .10), (0, .17), (-.045, .10), (-.055, .05)]
    for i in range(9): a = i/9*TAU; q.append(g_(lathe([(.004, 0), (.050, .035), (.036, .085), (.003, .15)], ('glowamber', 'neonteal')[i % 2], 8, glow=1, hull=.5, smooth=80, ink=180)).rot('x', 180).move(math.cos(a)*.34, math.sin(a)*.40, .215))
    q += [torus(.42, .03, 'sealdk', 30, 7, smooth=70, ink=180).scale(1, 1.18, 1).move(0, 0, .20)]
    # a tap, for the driver behind
    q += [pipe([(0, .60, .40), (0, .74, .40), (0, .78, .35), (0, .78, .28)], .030, 'brass', 9), g_(cyl(.012, .10, 'brass', 7)).move(0, .70, .42), g_(cyl(.050, .016, 'doorred', 12)).move(0, .70, .52)]
    for s in (1, -1): q += [torus(.078, .017, 'chrome', 20, 6, smooth=70, ink=180).rot('x', 90).move(s*.27, -.63, .47), g_(gball(.069, 'bulbon', 14, 9, sq=(1, .55, 1), glow=1, hull=.3)).move(s*.27, -.635, .47), bevel(cyl(.088, .13, 'chrome', 16, r2=.04), .005).rot('x', -90).move(s*.27, -.62, .47)]
    q += [axle(1.16).move(0, y, .23) for y in (-.46, .48)]; return q
def trolley():
    """the one with the wobbly wheel. It's always that one"""
    q = []; Z0, Z1 = .40, .86; F, B = -.80, .52
    lo = [(-.27, F+.12, Z0), (.27, F+.12, Z0), (.33, B-.06, Z0-.03), (-.33, B-.06, Z0-.03)]; hi = [(-.36, F, Z1-.05), (.36, F, Z1-.05), (.42, B, Z1), (-.42, B, Z1)]; w = lambda a, b, r=.0085, c='chromelt', **k: g_(tube([a, b], r, c, 5, hull=.6, **k)); L = lambda a, b, t: tuple(np.array(a)*(1-t)+np.array(b)*t)
    for i in range(4):
        a, b, c, d = lo[i], lo[(i+1) % 4], hi[i], hi[(i+1) % 4]; m = 9 if i % 2 else 7
        for k in range(m+1): q.append(w(L(a, b, k/m), L(c, d, k/m)))
        for t in (.33, .66): q.append(w(L(a, c, t), L(b, d, t)))
        q += [w(c, d, .017, 'chrome'), w(a, b, .015, 'chrome')]
    for k in range(1, 8): q.append(w(L(lo[0], lo[1], k/8), L(lo[3], lo[2], k/8)))
    for k in range(1, 8): q.append(w(L(lo[0], lo[3], k/8), L(lo[1], lo[2], k/8)))
    q += [tube([(-.45, B+.10, .98), (.45, B+.10, .98)], .034, 'doorred', 11), *[tube([(s*.42, B, Z1), (s*.43, B+.10, .98)], .017, 'chrome', 7) for s in (1, -1)]]
    # a frame, and the reason it goes at all: an extinguisher, borrowed
    for s in (1, -1): q.append(pipe([(s*.30, -.66, .22), (s*.34, -.30, .30), (s*.38, .30, .31), (s*.38, .50, .23)], .024, 'chromedk', 8)); q.append(tube([(s*.36, .10, .31), (s*.36, .12, Z0)], .016, 'chromedk', 6))
    q += [bevel(box(.60, 1.0, .03, 'plank'), .008).move(0, -.12, .30)]
    q += [x.rot('x', -90).move(0, .34, .52+.0) for x in ()]; b = [lathe([(.085, 0), (.105, .02), (.105, .34), (.085, .41), (.035, .44), (.030, .48)], 'doorred', 18, smooth=46, ink=60), g_(cyl(.107, .08, 'foam', 18, hull=.2)).move(0, 0, .14), cyl(.045, .05, 'chrome', 10).move(0, 0, .47), fix_out(loft([ring(circ(a, 12), z) for a, z in ((.028, 0), (.040, .05), (.070, .13))], 'ink', smooth=50, ink=60)).move(0, 0, .50)]
    q += [x.rot('x', -90).move(0, .30, .22) for x in b]
    # what he's managed so far
    q += [bevel(box(.20, .13, .30, 'foam'), .012).move(-.20, -.52, .42), bevel(box(.205, .135, .08, 'sky'), .012).move(-.20, -.52, .52), bevel(front(np.array([(-.10, 0), (.10, 0), (0, .10)]), -.065, .065, 'foam'), .006).move(-.20, -.52, .72)]
    q += [gball(.13, 'melon', 16, 10, sq=(1, 1.15, 1)).move(.14, -.50, .52), *[tube([(x, -.36, .46), (x*1.1+.02, -.33, 1.02)], .022, 'leek', 8, rs=[.026, .02]) for x in (.02, .08)], gball(.06, 'bushlt', 9, 6, sq=(1.3, .5, 1)).move(.07, -.33, 1.05), bevel(box(.17, .10, .24, 'mustard'), .01).rot('z', 14).move(.04, -.66, .44), g_(cyl(.05, .12, 'doorred', 12)).move(-.06, -.36, .43)]
    q += [pipe([(0, -.02, .42), (0, -.10, .72), (0, -.04, .86)], .018, 'chrome', 7), torus(.13, .018, 'sealdk', 24, 7, smooth=70, ink=180).rot('x', -30).move(0, -.02, .88)]
    # and a torch, taped on
    q += [cyl(.042, .20, 'mustard', 12).rot('x', 90).move(.0, F-.0, .80), cyl(.062, .06, 'chrome', 14, r2=.045).rot('x', -90).move(0, F-.22, .80), g_(cyl(.052, .004, 'bulbon', 14, glow=1, hull=.2)).rot('x', 90).move(0, F-.222, .80), g_(torus(.050, .012, 'grey', 12, 5)).rot('x', 90).move(0, F-.08, .80)]
    return q
def castor():
    return tyre(.125, .075, 'sealdk', 'chrome', 'chromelt')

GP = dict(slice=slice_, wheelslice=lambda: tyre(.215, .16, 'sealdk', 'cheese', 'pep', band='foam'), pot=pot, wheelpot=lambda: tyre(.23, .17, 'sealdk', 'foam', 'enamb', glow='glowamber'), trolley=trolley, castor=castor)
def make():
    G = GLB()
    for n, f in GP.items():
        m = Model(); m.add(*[q for q in flat(f()) if q is not None]); m.build(9); kit.bvh_of(m.P); u, nn, iv = uniq(m.P, m.N); m.AO = np.clip(par(kit._ao_job, u, nn, 14, .3, chunks=8)[iv], .5, 1).reshape(-1, 3); G.add(n, m); print(n, len(m.P), flush=True)
    G.save(OUT+'gp.glb')
if __name__ == '__main__': make()
