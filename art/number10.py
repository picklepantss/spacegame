"""Number ten. Nine of them live here, and it's always supper.

Upstairs is as it was. Downstairs they've still got the lock they came with: an older sort than number six's, green, and patient, because it has a lot of
people to get through. Behind it there's a hall with nine hooks in it, seventeen wellingtons, and a tenth hook, quite a lot lower down than the others.
"""
import inspect
from craft import *
from loaf import *
from loaf import _q
import loaf as LF
from kit import ball as gball

DADO = .92
CREW = ('coral', 'sky', 'mustard', 'sage', 'petal2', 'aqua', 'corallt', 'mint', 'cushion')
def boot(c, k=1.):
    """rubber, and one size too big, so that it does for the next one"""
    return [q.scale(k).set(line=0) for q in (lathe([(.058, .05), (.056, .10), (.053, .24), (.064, .265), (.064, .285), (.050, .285)], c, 12, smooth=60, ink=70, caps=(False, True)), gball(1, c, 12, 8, sq=(.062, .105, .062)).move(0, -.045, .055), box(.092, .178, .030, 'seal', .010, hull=.4).move(0, -.048, 0))]
def way_in(W, F, A, dx, num, col='doorgreen'):
    A.holes = []; G = lockdoor(A, fs(A, dx), 1.7, 2.22, 'front%d' % num, (col, col, col), out=.26, wide=.24, stripe=None, lock=True, port=.27, pz=1.50); W.anchor('door%d' % num, G, (0, -.55, 0)); porch(W, A.frm(fs(A, dx-1.86), 0), num, 0, 1.98)
    # somewhere to ring, for people. It was put up by somebody tall
    C = G.sub(1.44, -.03, 0, 1.42); W.add(C, slab(rwin(-.15, .15, -.24, .24, .09, .09, 6), -.10, .06, 'trim', .03), slab(rwin(-.115, .115, -.205, .205, .06, .06, 5), -.115, -.09, 'trimdk', .01), lathe([(.066, 0), (.062, .035), (.045, .05), (.0, .053)], 'mustard', 18, smooth=60, ink=60, caps=(False, False)).rot('x', 90).move(0, -.115, -.09), *[box(.12, .012, .012, 'seal', hull=0).set(line=0).move(0, -.117, .05+i*.035) for i in range(4)])
    W.node('front%d_idb' % num, C, torus(.078, .009, 'glowwarm', 24, 7, glow=1, hull=0).rot('x', 90).move(0, -.118, -.09).set(line=0)); W.anchor('bell%d' % num, C, (0, -.17, -.09)); W.anchor('step%d' % num, G, (0, -1.05, 0)); W.anchor('hall%d' % num, F, (dx, -1.95, .06)); W.anchor('back%d' % num, F, (dx+.86, -1.02, .06))
    # ---- and in
    x0, x1, h, y1 = dx-1.62, dx+1.40, 2.46, -.70; S = rwin(x0, x1, .06, h, .70, .0, 9); S = np.array([*S[:2], (x1, DADO), (x1, DADO+.05), *S[2:], (x0, DADO+.05), (x0, DADO)]); R = fix_out(loft([np.column_stack([S[:, 0], np.where(S[:, 0] > x1-.8, y, y-(.12 if y < -2 else 0)), S[:, 1]]) for y in (-2.86, y1)], 'wallin', smooth=50, ink=60)); n, k = R.fn(), R.cen()
    R.c[n[:, 2] < -.9] = IDX['floorin2']; R.c[n[:, 2] > .5] = IDX['ceilin']; s = (np.abs(n[:, 0]) > .9); R.c[s & (k[:, 2] < DADO)] = IDX['cabinwl']; R.c[s & (k[:, 2] > DADO) & (k[:, 2] < DADO+.05)] = IDX['trim']; A.cuts.append(R)
def hall(W, F, dx, num):
    home(W, num); H = F.sub(dx, -1.90, 0, .06); B = F.sub(dx, -.70, 0, .06); W.add(H, cyl(.86, .022, 'coral', 32, ink=60, hull=.5).scale(1.15, .72, 1).move(0, -.34, 0), cyl(.72, .006, 'corallt', 32, hull=0).scale(1.15, .70, 1).move(0, -.34, .022).set(line=0))
    W.add(F, box(3.0, .03, DADO-.06, 'cabinwl', hull=0).move(dx-.11, -.715, .06).set(line=0), box(3.0, .05, .05, 'trim', .012, hull=.3).move(dx-.11, -.72, DADO)); lampball(W, H, -.1, .0, 1.88, .25, 'mustard', .50, .2, 4.2)
    # nine hooks, nine names. A bench that's also where the boots live
    K = B.sub(-.52, 0); W.add(K, slab(rwin(-.98, .98, 1.02, 2.02, .16, .16, 6), -.035, .02, 'wallin2', .015))
    for i in range(9):
        r, j = (0, i) if i < 5 else (1, i-5); x = -.76+j*.38+r*.19; z = 1.80-r*.44; W.add(K, front(at(circ(.052, 14), x, z), -.050, -.030, CREW[i], ink=180, hull=0), tube([(x, -.03, z-.13), (x, -.115, z-.135), (x, -.135, z-.085)], .017, 'trim', 8, smooth=70, ink=180), gball(.028, 'trim', 9, 7).move(x, -.137, z-.075).set(line=0))
    W.add(K, slab(rwin(-1.0, 1.0, .40, .50, .05, .05, 4), -.44, 0, 'wood', .02), *[slab(rwin(x-.035, x+.035, 0, .42, .02, .02, 2), -.40, -.02, 'trimin', .01) for x in (-.94, .94)], soft_(1.5, .36, .07, 'cushion', .03).move(-.12, -.22, .50))
    rnd_ = random.Random(10); x = -.82
    for i in range(9):
        k = (1.12, 1.0, .72, .66, .92, .60, .70, .74, 1.06)[i]
        for s in ((0,) if i == 3 else (0, 1)):
            z = 0; W.add(K.sub(x+s*.125*k, -.24-.02*rnd_.random(), rnd_.uniform(-9, 9), z), *boot(CREW[i], k*.98))
        x += .125*k+.085
        if x > .86: break
    for i in (6, 7, 8): [W.add(H.sub(-1.42, .55-(i-6)*.40-s*.15, 90+rnd_.uniform(-8, 8)), *boot(CREW[i], (.70, .74, 1.06)[i-6])) for s in (0, 1)]
    # his is by the door. He's never once managed to get anything on it
    Q = F.sub(dx-1.60, -1.62, 90, .06); W.add(Q, slab(rwin(-.15, .15, .46, .86, .13, .13, 6), -.030, .02, 'wallin2', .012), front(at(circ(.045, 14), 0, .75), -.046, -.028, 'bone', ink=180, hull=0), torus(.022, .007, 'mustard', 14, 5, hull=0).rot('x', 90).move(0, -.047, .75).set(line=0), tube([(0, -.028, .63), (0, -.105, .625), (0, -.122, .67)], .016, 'trim', 8, smooth=70, ink=180), gball(.026, 'trim', 9, 7).move(0, -.124, .68).set(line=0))
    # the way through to everything else
    D = B.sub(.90, 0); o = lambda g: rwin(-.44-g, .44+g, 0, 1.96+g, .40, .0, 7); W.add(D, slab(o(.09), -.07, .02, 'trimin', .025), front(o(0), -.075, -.05, 'doorblue', ink=50, smooth=40), front(at(circ(.15, 18), 0, 1.44), -.082, -.06, 'glowdoor', glow=1, ink=180, hull=0)); picture(W, F.sub(dx+1.39, -1.95, -90, 1.16), .70, .70, 'sheet', 'mustard')
    home(W, 0)
def spout(W, F):
    """nobody's ever said it's a kettle. Nobody's ever had to"""
    P = crom([(2.62, .55, 2.45), (3.02, .50, 3.02), (3.22, .46, 3.62), (3.12, .42, 4.22), (3.20, .38, 4.78), (3.56, .34, 5.20)], 6); m = len(P); t = np.linspace(0, 1, m); r = np.interp(t, [0, .10, .30, .62, .86, 1], [.62, .52, .40, .29, .235, .245]); d = P[-1]-P[-2]; d /= np.linalg.norm(d)
    W.add(F, tube(P, .3, 'hwcream', 20, rs=r, smooth=80, ink=180)); G = F.sub(0, 0, 0, 0); a = math.degrees(math.atan2(math.hypot(d[0], d[1]), d[2])); w = math.degrees(math.atan2(d[1], d[0]))
    put_ = lambda q: q.rot('y', a).rot('z', w).move(*P[-1]).set(line=0)
    W.add(G, put_(lathe([(.235, -.09), (.300, -.05), (.315, .0), (.290, .045), (.235, .05), (.200, .0), (.19, -.10)], 'trim', 22, smooth=70, ink=180, caps=(False, False))), put_(cyl(.20, .01, 'seal', 18).move(0, 0, -.045)))
    c = V(P[-1])+d*.05; W.add(G, tube([P[-1]+V(-.16, 0, .13), P[-1]+V(-.20, 0, .30), P[-1]+V(-.07, 0, .43)], .026, 'trim', 8, smooth=70, ink=180), put_(lathe([(.0, .0), (.20, .02), (.218, .06), (.145, .14), (.06, .175), (.06, .22), (.0, .235)], 'enam', 20, smooth=70, ink=180).rot('y', -34).move(-.10, 0, .21))); q = P[-1]+d*.20; W.anchor('spout10', F, tuple(q)); W.ccyl(F, 2.95, .5, .5, 2.6, 4.2)
_s = inspect.getsource(LF.supper2); assert _s.count('entrance(W, A, dx, col, num, 1.7, 2.3, side=-1);') == 1
exec(_s.replace('def supper2(', 'def supper3(').replace('entrance(W, A, dx, col, num, 1.7, 2.3, side=-1);', 'way_in(W, F, A, dx, num, col); hall(W, F, dx, num); spout(W, F);'), globals())
