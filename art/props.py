"""Street furniture, plants, vehicles, the dome and the distant station."""
from arch import *
from kit import _quads as _q
from shapely.geometry import Polygon, Point, LineString, box as sbox
from shapely.ops import unary_union

# ------------------------------------------------------------------ street
def lamp_post(W, F, k=1., tall=4.55, on=True):
    """hex plinth, kinked column and a big mushroom shade leaning over the road (-y)"""
    h6 = lambda r, y=0, ry=None: circ(r, 8, TAU/16, ry)+V(0, y); T = tall
    W.add(F, loft([ring(rrect(.98, .98, .16, 1), -.05), ring(rrect(.98, .98, .16, 1), .26), ring(rrect(.84, .84, .14, 1), .34)], 'lampdk', smooth=10, ink=30))
    W.add(F, loft([ring(h6(.33), .32), ring(h6(.33), 1.10), ring(h6(.215), 1.42), ring(h6(.19), T-.75), np.column_stack([h6(.18, -.16)[:, 0], h6(.18, -.16)[:, 1], T-.35+(h6(.18)[:, 1])*.45]), np.column_stack([h6(.15, -.62)[:, 0], h6(.15, -.62)[:, 1], T+.22+(h6(.15)[:, 1])*.7])], 'lamp', smooth=14, ink=30))
    s = lathe([(.86, 0), (1.0, .09), (1.02, .20), (.62, .50), (.30, .60), (.02, .62)], 'lamp', 10, ph=TAU/20, smooth=12, ink=24).rot('x', 6).move(0, -.98, T+.02); W.add(F, s, lathe([(.60, -.10), (.80, .02)], 'lampglow', 16, glow=1 if on else 0, ink=180, line=0).rot('x', 6).move(0, -.98, T+.02))
    W.ccyl(F, 0, 0, .50, 0, .34); W.ccyl(F, 0, 0, .34, 0, 6); W.lamp(F, (0, -1.0, T-.12), 8.4, 1.05*k)
    if on: W.glowat(F, (0, -.98, T-.06), 1.55, 'lamp')
def bench(W, F, col='bench', w=2.7, tag=None):
    for x in (-w*.36, w*.36): W.add(F, bevel(box(.30, .46, .44, 'benchleg'), .02).move(x, .02, 0), bevel(box(.12, .10, .55, 'benchleg'), .01).rot('x', -10).move(x, .30, .42))
    for i in range(2): W.add(F, bevel(box(w, .26, .075, col), .014).move(0, -.13+.29*i, .44))
    for i in range(2): W.add(F, bevel(box(w, .065, .22, col), .014).rot('x', -10).move(0, .33+.045*i, .62+.26*i))
    W.cbox(F, 0, .02, w, .56, 0, .50, 'low'); W.cbox(F, 0, .36, w, .10, 0, 1.08, 'low')
    if tag: W.anchor(tag, F, (0, -.08, .50), w=w)
def trash(W, F):
    b = stack(.82, .72, .13, [(-.03, 0), (0, .06), (.0, .98), (-.02, 1.05)], 'trash', seg=2, smooth=20); t = stack(.90, .80, .15, [(0, 1.03), (.02, 1.10), (.0, 1.20), (-.08, 1.28)], 'trashdk', seg=2, smooth=20)
    W.add(F, cut(b, box(.50, .5, .16, 'ink').move(0, -.4, .82)), t); W.add(F, front(star2p(.10)+V(0, .50), -.375, -.36, 'gold', line=.6, hull=.5)); W.cbox(F, 0, 0, .86, .76, 0, 1.26)
def star2p(r, r2=.45, n=5, ph=90): a = np.radians(ph+np.arange(2*n)*180/n); k = np.where(np.arange(2*n) % 2, r*r2, r); return np.stack([np.cos(a)*k, np.sin(a)*k], 1)
def bush(W, F, s=1., seed=0, c='bush', n=3):
    """chunky faceted shrub: a few chopped blobs"""
    r = random.Random(seed); W_ = []
    for i in range(n):
        a = r.random()*TAU; d = (0 if i == 0 else .62)*s; R = (.72 if i == 0 else .42+.18*r.random())*s; m = 7; ph = r.random()*TAU; j = lambda: 1+(r.random()-.5)*.22
        rows = [ring(circ(R*k, m, ph)*np.array([[j()] for _ in range(m)]), z*R*1.05) for k, z in ((.86, -.05), (1.06, .42), (.86, 1.02), (.40, 1.36))]; W_.append(loft(rows, c, smooth=10, ink=26, line=.75).move(d*math.cos(a), d*math.sin(a), 0))
    for q in W_: q.paint('bushdk', q.cen()[:, 2] < .16*s) if False else None; W.add(F, q)
    W.ccyl(F, 0, 0, .62*s, 0, .9*s)
def hedge(W, F, L, h=.95, w=.75, seed=1, col=True):
    r = random.Random(seed); n = max(2, int(L/.95)); xs = np.linspace(-L/2, L/2, n+1); R = []
    for i, x in enumerate(xs): k = 1+(r.random()-.5)*.16; e = .80 if i in (0, n) else 1; R.append(np.array([(x, -w/2*k*e, -.05), (x, -w/2*k*1.1*e, h*.45), (x, -w*.30*k*e, h*k*e), (x, w*.30*k*e, h*k*e), (x, w/2*k*1.1*e, h*.45), (x, w/2*k*e, -.05)]))
    W.add(F, fix_out(loft(R, 'bush', smooth=10, ink=26, line=.7))); col and W.cbox(F, 0, 0, L, w, 0, h)
def grow(s, z0, h, k=.35): s.sway = lambda q: np.clip((q[:, 2]-z0)/h, 0, 1)**1.6*k; return s
def curl_plant(W, F, s=1., c='stalk', tip='petal2', seed=0):
    """fiddlehead stalk ending in a spiral"""
    z0 = F.pt(0, 0, 0)[2]; a = np.linspace(0, TAU*1.35, 18); q = [(0, 0, 0), (.05, 0, .35), (.02, 0, .75), (-.06, 0, 1.05)]; r = .26*(1-a/(TAU*1.6)); sp = np.stack([-.06+.0-(.26-r*np.cos(a)), 0*a, 1.05+r*np.sin(a)], 1); p = np.concatenate([crom(q, 4)[:-1], sp])*s; rs = np.linspace(.075, .028, len(p))*s
    W.add(F, grow(tube(p, .05*s, c, 6, rs=rs, smooth=60, ink=180), z0, 1.3*s, .5), grow(ball(.085*s, tip, 8, 6).move(*p[-1]), z0, 1.3*s, .5))
def bulb_plant(W, F, s=1., c='leafblue', tip='petal', n=5, seed=0):
    z0 = F.pt(0, 0, 0)[2]; r = random.Random(seed)
    for i in range(n):
        a = i/n*TAU+r.random(); h = (.5+.45*r.random())*s; e = V(math.cos(a)*.34*s, math.sin(a)*.34*s, h); W.add(F, grow(tube(bez([(0, 0, 0), (e[0]*.2, e[1]*.2, h*.8), e], 6), .03*s, c, 5, smooth=60, ink=180), z0, h, .5), grow(lathe([(.02, -.09), (.10, -.02), (.115, .05), (.05, .16), (.0, .18)], tip, 7, smooth=40, ink=180).scale(s).move(*e), z0, h, .5))
def leafy(W, F, s=1., c='leaf', n=6, seed=0):
    z0 = F.pt(0, 0, 0)[2]; r = random.Random(seed)
    for i in range(n):
        a = i/n*TAU+r.random()*.5; h = (.55+.35*r.random())*s; w = .13*s; p = bez([(0, 0, 0), (.10*s, 0, h*.9), (.42*s, 0, h*.72)], 6); k = np.array([.5, .9, 1.1, 1, .7, .08])*w; A = np.stack([p+V(0, 1, 0)*k[:, None], p-V(0, 1, 0)*k[:, None]], 1); m = p-V(0, 0, .02*s)
        T = np.concatenate([_q([A[:, 0], m])[:0]]) if False else np.concatenate([np.stack([A[:-1, 0], m[:-1], m[1:]], 1), np.stack([A[:-1, 0], m[1:], A[1:, 0]], 1), np.stack([m[:-1], A[:-1, 1], A[1:, 1]], 1), np.stack([m[:-1], A[1:, 1], m[1:]], 1)]); q = Soup(np.concatenate([T, T[:, ::-1]-V(0, 0, .012)]), c, smooth=30, ink=60, line=.6).rot('z', math.degrees(a)); W.add(F, grow(q, z0, h, .4))
def mushroom(W, F, s=1., c='petal3', dots='white'):
    z0 = F.pt(0, 0, 0)[2]; W.add(F, lathe([(.11, 0), (.07, .2), (.08, .5)], 'offwhite', 8, smooth=50).scale(s), lathe([(.10, .44), (.36, .40), (.40, .47), (.32, .66), (.14, .78), (.0, .80)], c, 10, smooth=30, ink=50).scale(s)); r = random.Random(5)
    for i in range(5): a = i*TAU/5+.4; W.add(F, ball(.05*s, dots, 6, 4, sq=(1, 1, .5), hull=.4).move(.27*s*math.cos(a), .27*s*math.sin(a), .64*s))
def tree(W, F, s=1., c='leafblue', c2='leaf', seed=0):
    """umbrella tree: twisting trunk, stacked pads"""
    z0 = F.pt(0, 0, 0)[2]; p = crom([(0, 0, -.1), (.12, .05, .8), (-.12, -.05, 1.7), (.18, .08, 2.6), (.05, 0, 3.3)], 5)*s; W.add(F, tube(p, .16*s, 'stalk', 8, rs=np.linspace(.24, .10, len(p))*s, smooth=50, ink=180), *[tube(bez([(0, 0, .5), (.25*math.cos(a), .25*math.sin(a), .15), (.55*math.cos(a), .55*math.sin(a), -.05)], 5)*s, .07*s, 'stalk', 6, ink=180) for a in (0.3, 2.2, 4.3)])
    for x, y, z, r, k in ((.05, 0, 3.15, 1.35, c), (-.75, .35, 2.45, .82, c2), (.95, -.25, 2.25, .72, c)):
        q = lathe([(r*.35, -.06), (r*.92, -.02), (r, .12), (r*.80, .40), (r*.42, .60), (0, .66)], k, 9, ph=r, smooth=14, ink=26, line=.8).scale(s).move(x*s, y*s, z*s); W.add(F, grow(q, z0+1*s, 3*s, .32)); W.add(F, tube(bez([(.0, 0, z-.9), (x*.5, y*.5, z-.5), (x, y, z)], 5)*s, .06*s, 'stalk', 6, ink=180))
    W.ccyl(F, 0, 0, .30*s, 0, 4)
def pot(W, F, c='petal2', plant=curl_plant, s=.6, **k): W.add(F, lathe([(.17, 0), (.22, .22), (.26, .24), (.26, .32)], c, 9, smooth=30), cyl(.22, .02, 'soil', 9).move(0, 0, .30)); plant(W, F.sub(z=.3), s, **k); W.ccyl(F, 0, 0, .24, 0, .34)
def mailbox(W, F, kind, num):
    post = lambda h, c='metaldk': cyl(.05, h, c, 6)
    if kind == 'saucer': W.add(F, post(1.0), lathe([(.08, 0), (.34, .10), (.36, .16), (.18, .26), (0, .28)], 'doorteal', 12, smooth=25).move(0, 0, .98), lathe([(.16, 0), (.12, .10), (0, .15)], 'glassblue', 10, smooth=30).move(0, 0, 1.22), box(.2, .03, .04, 'black').move(0, -.33, 1.10))
    elif kind == 'rocket': W.add(F, post(.6), lathe([(.09, 0), (.17, .16), (.18, .42), (.12, .66), (0, .84)], 'offwhite', 10, smooth=35).move(0, 0, .56), lathe([(.135, 0), (.08, .13), (0, .26)], 'doorred', 10, smooth=35).move(0, 0, 1.15), *[front([(.12, 0), (.32, -.1), (.30, .10), (.15, .30)], -.02, .02, 'doorred').rot('z', a).move(0, 0, .60) for a in (90, 210, 330)], box(.16, .03, .035, 'black').move(0, -.18, .98))
    elif kind == 'robot': W.add(F, post(.72), bevel(box(.46, .36, .34, 'stoneblue'), .05).move(0, 0, .72), box(.28, .03, .04, 'black').move(0, -.18, .82), *[cyl(.05, .03, 'yellow', 8).rot('x', 90).move(x, -.18, .97) for x in (-.1, .1)], cyl(.015, .2, 'metaldk', 5).move(0, 0, 1.05), ball(.045, 'doorred', 7, 5).move(0, 0, 1.27), box(.04, .05, .2, 'doorred').move(.26, 0, .86))
    elif kind == 'fish': W.add(F, post(.85), lathe([(.05, -.36), (.19, -.2), (.21, .02), (.14, .24), (.05, .30)], 'doororange', 9, smooth=30).rot('x', 90).scale(.9, 1, 1.1).move(0, 0, 1.0), front([(-.02, -.06), (.02, -.06), (.03, .22), (-.03, .22)], .26, .5, 'doororange').move(0, 0, .92), *[ball(.055, 'white', 8, 6).move(x, -.20, 1.10) for x in (-.13, .13)], *[ball(.025, 'black', 6, 4).move(x*1.1, -.25, 1.10) for x in (-.13, .13)])
    else: W.add(F, post(.95), loft([ring(rrect(.32, .56, .04, 1), 0), ring(rrect(.32, .56, .04, 1), .2), ring(rrect(.2, .56, .04, 1), .32)], 'doorpurple', smooth=20).move(0, 0, .92), box(.02, .1, .2, 'doorred').move(.18, .1, 1.05))
    W.ccyl(F, 0, 0, .16, 0, 1.3); W.anchor('mail%d' % num, F, (0, -.45, 0))
def hydrant(W, F): W.add(F, lathe([(.20, 0), (.20, .08), (.14, .10), (.14, .46), (.18, .48), (.17, .58), (.06, .72), (.06, .78), (0, .79)], 'doorteal', 10, smooth=25), *[cyl(.075, .13, 'steel', 8).rot('y', 90*s).move(.13*s, 0, .36) for s in (1, -1)], cyl(.06, .1, 'steel', 8).rot('x', 90).move(0, -.12, .36)); W.ccyl(F, 0, 0, .22, 0, .78)
def vending(W, F, c='doorteal', c2='gold', name='vend', lit='screen', num=0):
    b = stack(1.12, .82, .10, [(-.02, 0), (0, .05), (0, 1.98), (-.06, 2.08)], c, seg=2, smooth=20); W.add(F, cut(b, box(.74, .4, 1.10, 'framedk').move(-.10, -.5, .78), box(.60, .5, .24, 'ink').move(-.10, -.5, .24)))
    for i in range(3):
        W.add(F, box(.74, .16, .025, 'steel', hull=.4).move(-.10, -.24, .80+.36*i))
        for j in range(4): W.add(F, cyl(.062, .22, ('petal', 'yellow', 'cloth3', 'leek', 'petal2', 'petal3')[(i*2+j) % 6], 8, bev=.015, line=.5, hull=.6).move(-.375+j*.183, -.26, .825+.36*i))
    W.add(F, box(1.0, .05, .22, c2, glow=.0).move(0, -.41, 1.80), box(.12, .04, .20, 'framedk').move(.42, -.41, 1.32), box(.09, .05, .05, lit, glow=1, hull=.3).move(.42, -.42, 1.44), *[box(.09, .05, .04, 'offwhite', hull=.3, line=.5).move(.42, -.42, 1.20-.07*k) for k in range(3)]); W.cbox(F, 0, 0, 1.12, .84, 0, 2.08); W.lamp(F, (-.1, -.7, 1.4), 2.2, .45); W.anchor(name, F, (0, -.42, 0)); W.anchor(name+'can', F, (-.10, -.36, .30))
def scooter(c='scoot', ck='scootdk'):
    """step-through scooter; nose towards -y, ground at z=0"""
    wheel = lambda y: [torus(.15, .062, 'rubber', 14, 6).rot('y', 90).move(0, y, .21), cyl(.11, .07, 'metal', 10).rot('y', 90).move(-.035, y, .21), cyl(.05, .09, 'gold', 8).rot('y', 90).move(-.045, y, .21)]; pr = lambda p, w, col, **k: bevel(fix_out(loft([np.column_stack([np.full(len(p), x), np.array(p)]) for x in (-w/2, w/2)], col, **k)), .02)
    return [wheel(-.52), wheel(.48), pr([(-.34, .20), (.12, .20), (.12, .29), (-.30, .29)], .36, ck), pr([(-.36, .24), (-.28, .24), (-.40, .86), (-.50, .82)], .34, c), tube([(0, -.52, .22), (0, -.47, .55), (0, -.40, .98)], .045, 'metaldk', 7), pr([(-.68, .38), (-.38, .42), (-.40, .52), (-.62, .50)], .17, c), bevel(box(.30, .17, .16, c), .035).move(0, -.42, .93), box(.70, .05, .05, ck).move(0, -.36, 1.03), *[cyl(.034, .15, 'black', 7).rot('y', 90).move(x-.075, -.36, 1.055) for x in (-.36, .36)], cyl(.055, .04, 'lampglow', 10, glow=0).rot('x', 90).move(0, -.50, 1.01), pr([(.08, .22), (.62, .30), (.70, .48), (.56, .60), (.14, .58), (.06, .34)], .34, c), pr([(.10, .60), (.56, .62), (.66, .69), (.60, .75), (.14, .72)], .30, 'black'), box(.14, .06, .08, 'doorred').move(0, .69, .45), cyl(.035, .3, 'metal', 6).rot('x', -80).move(.16, .45, .24)]
def shuttle():
    """yellow school shuttle; nose towards -y. 2.15 wide, 5.6 long"""
    w, L = 2.12, 5.6; z = .42; b = [loft([ring(rrect(w*.97, L*.985, .32, 3), z), ring(rrect(w, L, .36, 3), z+.12), ring(rrect(w, L, .36, 3), z+1.22)], 'bus', smooth=24), loft([ring(rrect(w, L, .36, 3), z+1.22), ring(rrect(w*.94, L*.965, .36, 3), z+2.0), ring(rrect(w*.86, L*.92, .34, 3), z+2.24), ring(rrect(w*.62, L*.80, .30, 3), z+2.34)], 'bus', smooth=24)]
    def slab(z0, t, c, g=.02): return loft([ring(rrect(w+g, L+g, .36, 3), z0), ring(rrect(w+g, L+g, .36, 3), z0+t)], c, smooth=24)
    b += [slab(z+.50, .07, 'black'), slab(z+.86, .07, 'black'), slab(z+.02, .16, 'busdk', .05)]
    lean = lambda y0: (w/2-.004-(y0-1.22)*.0)
    for sx in (-1, 1):
        for i in range(5):
            y = -1.75+i*.86; o = np.array([(y-.34, z+1.34), (y+.34, z+1.34), (y+.34, z+1.88), (y-.34, z+1.88)]); xs = lambda zz: sx*(w/2-(zz-z-1.22)*(w*.03/.78)+.012); T = np.array([(xs(a[1]), a[0], a[1]) for a in o]); q = Soup(np.array([[T[0], T[1], T[2]], [T[0], T[2], T[3]]]), 'buswin', ink=60, line=1); b.append(q if sx > 0 else q.flip())
        b += [bevel(box(.10, .22, .32, 'black'), .02).move(sx*(w/2+.12), -L/2+.42, z+1.35), box(.2, .04, .04, 'black').move(sx*(w/2+.02), -L/2+.42, z+1.5)]
    fr = [front(octo(1.72, .74, .12), -L/2-.0, -L/2+.1, 'buswin', smooth=20).rot('x', -5).move(0, .05, z+1.22), *[front(circ(.15, 10), -L/2-.05, -L/2+.1, 'lampglow').move(x, 0, z+.32) for x in (-.72, .72)], box(1.0, .06, .26, 'black').move(0, -L/2-.01, z+.18), box(1.1, .1, .2, 'red').move(0, -L/2+.12, z+2.02)]
    re = [front(octo(.62, 1.62, .1), 0, .06, 'busdk').rot('z', 180).move(0, L/2+.03, z+.22), front(rectp(.44, .52), 0, .03, 'buswin').rot('z', 180).move(0, L/2+.06, z+1.22), *[front(rectp(.42, .42), 0, .05, 'buswin').rot('z', 180).move(x, L/2-.0, z+1.32) for x in (-.62, .62)], *[front(circ(.12, 10), 0, .06, 'doorred').rot('z', 180).move(x, L/2+.03, z+.72) for x in (-.74, .74)], box(.56, .1, .16, 'red').move(0, L/2-.12, z+2.02), box(1.9, .1, .14, 'black').move(0, L/2+.02, z+.04)]
    wh = []
    for sx in (-1, 1):
        for y in (-1.75, 1.7): wh += [cyl(.40, .28, 'rubber', 14, bev=.04).rot('y', 90).move(sx*(w/2-.12)-.14, y, .40), cyl(.20, .30, 'metal', 10).rot('y', 90).move(sx*(w/2-.12)-.15, y, .40)]
    return [b, fr, re, wh]
def bus_stop(W, F):
    W.add(F, box(2.9, 1.2, .05, 'hatch'), *[box(.09, .09, 2.3, 'lampdk').move(x, y, 0) for x in (-1.35, 1.35) for y in (-.5, .5)], loft([ring(rrect(3.2, 1.7, .2, 2), 2.28), ring(rrect(3.25, 1.75, .2, 2), 2.40), ring(rrect(2.7, 1.2, .2, 2), 2.56)], 'teal', smooth=15).move(0, -.05, 0), box(2.7, .04, 1.3, 'glassblue').move(0, .5, .65), box(2.0, .42, .07, 'bench').move(-.2, .22, .44), *[box(.08, .36, .44, 'benchleg').move(x, .22, 0) for x in (-1.0, .6)])
    W.add(F, box(.9, .03, .7, 'offwhite').move(-.2, .465, 1.0), box(.8, .02, .14, 'doorred', hull=0).move(-.2, .445, 1.5), *[box(.7-.1*(i % 2), .02, .03, 'greydk', hull=0, line=0).move(-.2, .445, 1.12+.09*i) for i in range(4)], cyl(.045, 2.7, 'metaldk', 6).move(1.85, -.6, 0), front(circ(.36, 12), -.03, .03, 'bus').move(1.85, -.6, 2.7), bevel(box(.36, .04, .2, 'black'), .01).move(1.85, -.64, 2.62), box(.28, .02, .07, 'buswin', hull=0).move(1.85, -.67, 2.70)); W.cbox(F, 0, .5, 2.8, .14, 0, 2.3); [W.ccyl(F, x, -.5, .08, 0, 2.3) for x in (-1.35, 1.35)]; W.cbox(F, -.2, .24, 2.0, .44, 0, .5); W.ccyl(F, 1.85, -.6, .1, 0, 3); W.anchor('busstop', F, (.4, -.75, .05)); W.cbox(F, 0, 0, 3.2, 1.7, 2.28, 2.6)
def patio(W, F, umb='awnred'):
    W.add(F, cyl(.34, .05, 'metaldk', 10, .2), cyl(.045, 2.3, 'metal', 6), cyl(.62, .06, 'countertop', 14, bev=.015).move(0, 0, .70), *[stool(.46).move(x, y, 0) for x, y in ((-.95, 0), (.95, .1), (0, .95))])
    n = 10; P = {umb: [], 'awnwhite': []}
    for i in range(n): a, b = i/n*TAU, (i+1)/n*TAU; A, B, T = V(1.15*math.cos(a), 1.15*math.sin(a), 2.05), V(1.15*math.cos(b), 1.15*math.sin(b), 2.05), V(0, 0, 2.5); P[umb if i % 2 else 'awnwhite'] += [[A, B, T], [A-V(0, 0, .14), B-V(0, 0, .14), B], [A-V(0, 0, .14), B, A]]
    for c, t in P.items(): t = np.array(t); W.add(F, Soup(t, c, smooth=12, ink=20), Soup(t[:, ::-1]-V(0, 0, .012), 'greydk', ink=180, line=0, hull=0))
    W.ccyl(F, 0, 0, .62, 0, .76); [W.ccyl(F, x, y, .2, 0, .47) for x, y in ((-.95, 0), (.95, .1), (0, .95))]
def crate(s=.8, c='wood', c2='wooddk'): return [box(s*.94, s*.94, s*.94, c).move(0, 0, s*.03), *[box(s*.13, s, s, c2).move(x*s*.435, 0, 0) for x in (-1, 1)], *[box(s*.74, s*1.0, s*.12, c2).move(0, 0, z*s) for z in (0, .88)]]
def pipe(W, F, pts, r=.12, c='pipe', fl=True):
    W.add(F, tube(pts, r, c, 8, smooth=50))
    if fl:
        for p, q in ((pts[0], pts[1]), (pts[-1], pts[-2])): d = V(*q)-V(*p); d /= np.linalg.norm(d); W.add(F, tube([V(*p), V(*p)+d*.09], r*1.45, 'metaldk', 8))
def gnome(W, F, c='doorred', s=1.): W.add(F, lathe([(.13, 0), (.15, .1), (.11, .27), (.09, .3)], 'cloth3', 8, smooth=40).scale(s), ball(.10*s, 'iris', 9, 7).move(0, 0, .36*s), ball(.045*s, 'white', 7, 5).move(0, -.085*s, .38*s), ball(.02*s, 'black', 6, 4, hull=0).move(0, -.125*s, .385*s), lathe([(.115, 0), (.07, .14), (.0, .30)], c, 8, smooth=40).scale(s).rot('x', 10).move(0, 0, .41*s), lathe([(.09, 0), (.05, -.10), (0, -.16)][::-1], 'offwhite', 7, smooth=40).scale(s, s*.6, s).move(0, -.06*s, .33*s))

# ------------------------------------------------------------------ playground
def playground(W, F):
    # rocket climber with a slide
    G = F.sub(0, 0); W.add(G, *[tube([(1.0*math.cos(a), 1.0*math.sin(a), 0), (.92*math.cos(a), .92*math.sin(a), 1.5), (.62*math.cos(a), .62*math.sin(a), 2.7), (0, 0, 3.6)], .05, 'doorred', 6, smooth=60) for a in np.arange(6)*TAU/6+.3], *[sweep(np.column_stack([circ(r, 18), np.full(18, z)]), circ(.045, 6), c, closed=True, smooth=60) for r, z, c in ((1.0, .55, 'yellow'), (.95, 1.45, 'yellow'), (.72, 2.4, 'yellow'))], cyl(.86, .08, 'stoneblue', 12).move(0, 0, 1.38), lathe([(.30, 0), (.18, .3), (0, .62)], 'offwhite', 10, smooth=40).move(0, 0, 3.3), *[front([(.95, 0), (1.55, -.0), (1.42, .35), (1.0, 1.0)], -.035, .035, 'cloth3').rot('z', a) for a in (60, 180, 300)])
    sl = bez([(0, -.85, 1.46), (0, -1.6, 1.30), (0, -2.0, .30), (0, -3.0, .22)], 10); W.add(G, sweep(sl, np.array([(-.34, 0), (.34, 0), (.34, .20), (.29, .20), (.29, .05), (-.29, .05), (-.29, .20), (-.34, .20)]), 'doororange', smooth=30, ink=40)); W.ccyl(G, 0, 0, 1.0, 0, 1.46)
    # floating hoop court: a ring with no post, held up by nobody knows what
    H = F.sub(5.2, 1.2); W.anchor('hoop', H, (0, 0, 3.0)); W.add(H, lathe([(.55, 0), (.62, .06), (.62, .16), (.4, .22), (.36, .22)], 'framedk', 10, smooth=20), cyl(.34, .05, 'screenpink', 10, glow=1).move(0, 0, .20)); W.ccyl(H, 0, 0, .62, 0, .24); W.lamp(H, (0, 0, .7), 2.6, .35)
    # spring riders
    for x, y, c, yaw in ((-3.4, -.6, 'petal3', 25), (-3.2, 1.5, 'petal', -20)):
        S_ = F.sub(x, y, yaw); a = np.linspace(0, TAU*4, 40); W.add(S_, cyl(.28, .05, 'metaldk', 10), tube(np.stack([.12*np.cos(a), .12*np.sin(a), .05+a/a[-1]*.36], 1), .025, 'metal', 5, ink=180, hull=.6), lathe([(.02, -.62), (.16, -.45), (.23, -.05), (.18, .32), (.05, .56)], c, 9, smooth=35).rot('x', 90).move(0, 0, .56), *[cyl(.03, .16, 'black', 6).rot('y', 90).move(s*.18-.08, -.22, .80) for s in (-1, 1)], ball(.07, 'white', 8, 6).move(.12, -.44, .66), ball(.07, 'white', 8, 6).move(-.12, -.44, .66), ball(.03, 'black', 6, 4, hull=0).move(.13, -.50, .66), ball(.03, 'black', 6, 4, hull=0).move(-.13, -.50, .66), front([(-.02, 0), (.02, 0), (.02, .3), (-.02, .22)], .2, .55, c).move(0, 0, .72)); W.ccyl(S_, 0, 0, .34, 0, .74)
def swing(W, F):
    for x in (-1.5, 1.5): W.add(F, tube([(x, -.9, 0), (x*.95, 0, 2.6)], .055, 'cloth3', 6), tube([(x, .9, 0), (x*.95, 0, 2.6)], .055, 'cloth3', 6)); W.ccyl(F, x, -.8, .1, 0, 2); W.ccyl(F, x, .8, .1, 0, 2)
    W.add(F, tube([(-1.6, 0, 2.6), (1.6, 0, 2.6)], .06, 'cloth3', 6)); W.anchor('swing', F, (0, 0, 2.6))
def swing_seat(): return [*[tube([(x, 0, 0), (x, 0, -2.05)], .014, 'metaldk', 5, hull=.5, ink=180) for x in (-.24, .24)], bevel(box(.58, .24, .05, 'black'), .015).move(0, 0, -2.10)]

# ------------------------------------------------------------------ the observation deck and the nook
def telescope(W, F): W.add(F, cyl(.24, .06, 'metaldk', 10, .16), cyl(.06, 1.0, 'metaldk', 8).move(0, 0, .04), bevel(box(.22, .3, .22, 'lamp'), .04).move(0, .02, 1.0), lathe([(.11, 0), (.12, .10), (.10, .12), (.10, .52), (.135, .58), (.135, .70)], 'lav', 10, smooth=25).rot('x', 78).move(0, .10, 1.28), cyl(.05, .1, 'black', 8).rot('x', -102).move(0, .10, 1.28), box(.05, .02, .09, 'gold', hull=.4).move(0, .175, 1.08)); W.ccyl(F, 0, 0, .24, 0, 1.4); W.anchor('telescope', F, (0, .62, 0), 180)
def couch(W, F):
    W.add(F, bevel(box(2.2, .85, .40, 'cloth5'), .07, 2, smooth=40), bevel(box(2.2, .28, .92, 'cloth5'), .08, 2, smooth=40).rot('x', -8).move(0, .40, 0), *[bevel(box(.28, .92, .62, 'cloth5'), .08, 2, smooth=40).move(x, -.02, 0) for x in (-1.08, 1.08)], bevel(box(.92, .70, .17, 'leaf'), .06, 2, smooth=40).move(-.47, -.10, .38), bevel(box(.92, .70, .17, 'leaf'), .06, 2, smooth=40).rot('y', 4).move(.47, -.10, .40), box(.30, .02, .26, 'cloth4', line=.6).rot('z', 12).move(.55, -.50, .12), bevel(box(.42, .16, .40, 'petal3'), .06, 2, smooth=40).rot('x', -24).rot('y', 14).move(-.72, .10, .54)); W.cbox(F, 0, 0, 2.3, .86, 0, .55); W.cbox(F, 0, .42, 2.3, .28, 0, .95); W.anchor('couch', F, (0, -.12, .56), w=1.7)
def tv(W, F): W.add(F, *crate(.62), bevel(box(.92, .62, .70, 'wood'), .06).move(0, 0, .62), frame2(at(octo(.70, .52, .08, .08), -.08, .72), at(octo(.58, .42, .07, .07), -.08, .77), -.35, -.28, 'framedk'), panel(at(octo(.60, .44, .07, .07), -.08, .76), -.31, 'screen', glow=1), *[cyl(.03, .03, 'gold', 7).rot('x', 90).move(.37, -.31, z) for z in (.95, 1.08)], *[tube([(0, .1, 1.3), (x, .16, 1.85)], .012, 'metal', 5, hull=.5) for x in (-.34, .3)], ball(.03, 'doorred', 6, 5).move(-.34, .16, 1.86)); W.cbox(F, 0, 0, .95, .65, 0, 1.32); W.lamp(F, (0, -.8, 1.0), 3.0, .4); W.anchor('tv', F, (0, -.4, 0)); W.anchor('tvscreen', F, (-.08, -.32, .98))
def string_lights(W, pts, n=7, sag=.45):
    for a, b in zip(pts[:-1], pts[1:]):
        a, b = V(*a), V(*b); t = np.linspace(0, 1, 14)[:, None]; p = a+(b-a)*t-np.c_[np.zeros((14, 2)), 4*sag*t*(1-t)]; W.add(I, tube(p, .012, 'black', 4, ink=180, line=0, hull=.4))
        for i in range(n): k = (i+.5)/n; q = a+(b-a)*k-V(0, 0, 4*sag*k*(1-k)+.07); W.add(I, ball(.055, ('lampglow', 'petal2', 'screenpink', 'screen')[i % 4], 7, 5, glow=1, line=0, hull=.6).move(*q)); W.glow.append(dict(p=g3(q), s=.34, k='halo', c=('#ffd98a', '#f7a35a', '#f79ab8', '#9be8cc')[i % 4]))
        m = (a+b)/2-V(0, 0, sag); W.lamps += [[*(a*.7+b*.3-V(0, 0, sag)), 3.4, .55], [*(a*.3+b*.7-V(0, 0, sag)), 3.4, .55]]
def hatch(W, F):
    """round maintenance door set into the bulkhead, front facing -y"""
    n = 16; c = lambda r: at(circ(r, n, TAU/32), 0, 1.45); W.add(F, frame2(c(1.62), c(1.30), -.34, .1, 'hatch', smooth=12), front(c(1.31), -.10, .02, 'bulk2', smooth=12), front(at(circ(.44, 12), 0, 1.45), -.20, -.08, 'hatch', smooth=20), front(at(circ(.27, 12), 0, 1.45), -.215, -.18, 'glassblue', smooth=20))
    for i in range(8): a = i*TAU/8+TAU/16; W.add(F, cyl(.07, .08, 'gold' if i % 2 else 'steel', 6).rot('x', 90).move(1.46*math.cos(a), -.32, 1.45+1.46*math.sin(a)))
    for i in range(3): a = i*TAU/3+.5; W.add(F, bar(.40*math.cos(a), 1.45+.40*math.sin(a), 1.2*math.cos(a), 1.45+1.2*math.sin(a), -.17, -.08, .15, 'steel'))
    for i in range(9): x = -1.62+i*.405; W.add(F, front([(x-.12, 0), (x+.10, 0), (x+.24, .22), (x+.02, .22)], -.48, -.44, 'hazard' if i % 2 == 0 else 'hazardk', line=.4, hull=0).move(0, 0, .02) if abs(x) < 1.6 else None)if False else None
    W.add(F, bevel(box(3.7, .30, .24, 'hazardk'), .02).move(0, -.32, -.02), *[front([(x-.14, 0), (x+.10, 0), (x+.22, .2), (x-.02, .2)], -.49, -.468, 'hazard', line=.4, hull=0).move(0, 0, .0) for x in np.arange(-1.62, 1.6, .46)], bevel(box(1.7, .05, .44, 'hazard'), .015).move(0, -.12, 3.22), box(1.5, .02, .07, 'hazardk', hull=0, line=0).move(0, -.155, 3.50), box(1.1, .02, .05, 'hazardk', hull=0, line=0).move(0, -.155, 3.38), box(1.3, .02, .05, 'hazardk', hull=0, line=0).move(0, -.155, 3.29)); W.add(F, bevel(box(.34, .10, .5, 'steel'), .02).move(2.05, -.12, 1.15), box(.2, .02, .14, 'screenpink', glow=1, hull=.3).move(2.05, -.18, 1.42)); W.anchor('hatch', F, (0, -.5, 0)); W.anchor('hatchlight', F, (2.05, -.2, 1.49)); W.lamp(F, (0, -1.1, 3.7), 4.5, .55); W.add(F, lathe([(.10, .22), (.30, 0)][::-1], 'black', 8).move(0, -.75, 3.85), box(.06, .8, .06, 'metaldk').move(0, -.38, 4.05), lathe([(.2, -.04), (.26, 0)], 'lampglow', 10, glow=1, line=0).move(0, -.75, 3.86)); W.glowat(F, (0, -.75, 3.8), .6)

# ------------------------------------------------------------------ dome, far station, ships
class Dome:
    def __init__(s, c=(5.5, 10), r=(31, 36), h=29): s.c, s.r, s.h = V(*c), V(*r), h
    def p(s, a, e, o=0.): """azimuth a, elevation e (radians), offset outward"""; return np.array([s.c[0]+(s.r[0]+o)*math.cos(a)*math.cos(e), s.c[1]+(s.r[1]+o)*math.sin(a)*math.cos(e), 2.3+(s.h+o)*math.sin(e)])
    def ring(s, k=1., n=96, o=0.): a = np.arange(n)/n*TAU; return np.stack([s.c[0]+(s.r[0]*k+o)*np.cos(a), s.c[1]+(s.r[1]*k+o)*np.sin(a)], 1)
def dome(W, D, gate, m, look, bay):
    sec = lambda w, h, b=.10: np.array([(-w/2+b, -h/2), (w/2-b, -h/2), (w/2, -h/2+b), (w/2, h/2-b), (w/2-b, h/2), (-w/2+b, h/2), (-w/2, h/2-b), (-w/2, -h/2+b)])
    nrib = 15
    for i in range(nrib):
        a = i/nrib*TAU+.410; e = np.linspace(-.03, math.pi/2*.965, 15); P = np.array([D.p(a, x, .45) for x in e]); c = V(*D.c, 0)
        m.add(sweep_out(P, sec(1.45, 1.4, .14), 'beam', c), sweep_out(np.array([D.p(a, x, -.32) for x in e]), sec(.46, .24, .05), 'beamdk', c))
    for e, w in ((.36, .85), (.80, .75), (1.16, .65)): P = np.array([D.p(a, e, .45) for a in np.arange(64)/64*TAU]); m.add(sweep(P, sec(w, w*.9), 'beam', closed=True, smooth=20, ink=30))
    P = np.array([D.p(a, math.pi/2*.965, .45) for a in np.arange(24)/24*TAU]); m.add(sweep(P, sec(1.6, 1.4), 'beam', closed=True, smooth=25, ink=30))
    # bulkhead: panelled wall with a ledge the glass stands on, split at the shuttle gate
    n = 84; A = np.arange(n+1)/n*TAU; prof0 = [(-.25, -.2, 'bulk3'), (-.25, .35, 'bulk'), (-.05, .45, 'bulk'), (-.05, 1.95, 'bulk2'), (-.40, 2.05, 'bulk2'), (-.40, 2.45, 'bulk2'), (1.0, 2.55, None)]
    for i in range(n):
        a, b = A[i], A[i+1]; mid = (a+b)/2; pm = D.p(mid, 0)
        if np.hypot(pm[0]-gate[0], pm[1]-gate[1]) < 3.6: continue
        dl = bay(pm); under = abs(dl[0]) < 6.2 and dl[1] < 4; low = under or np.hypot(pm[0]-look[0], pm[1]-look[1]) < 7.2    # the lookout: glass almost down to the deck
        prof = [(-.25, -.2, 'bulk3'), (-.25, .35, 'bulk'), (-.05, .45, 'bulk'), (-.05, .95, 'bulk2'), (-.30, 1.02, 'bulk2'), (-.30, 1.18, 'bulk2'), (1.0, 1.22, None)] if low else prof0
        if under: prof = [(o, min(z, .98-.02*(k == 4)), c) for k, (o, z, c) in enumerate(prof)]   # tucked under the deck
        R = [np.array([(D.c[0]+(D.r[0]+o)*math.cos(t), D.c[1]+(D.r[1]+o)*math.sin(t), z) for t in (a, b)]) for o, z, _ in prof]
        for j in range(len(prof)-1): q = Soup(np.array([[R[j][1], R[j][0], R[j+1][0]], [R[j][1], R[j+1][0], R[j+1][1]]]), prof[j][2], smooth=20, ink=30, line=.7); m.add(q)
        if i % 3 == 0: m.line([np.array((D.c[0]+(D.r[0]-.055)*math.cos(a), D.c[1]+(D.r[1]-.055)*math.sin(a), z)) for z in (.46, .94 if low else 1.94)], .6)
        if i % 9 == 4 and not low:
            p0 = V(D.c[0]+(D.r[0]-.07)*math.cos(mid), D.c[1]+(D.r[1]-.07)*math.sin(mid), 1.62); t = V(-math.sin(mid)*D.r[0], math.cos(mid)*D.r[1], 0); yaw = math.degrees(math.atan2(-t[1], -t[0])); m.add(box(.9, .06, .10, 'lampglow', glow=1, line=.6, hull=.5), xf=Frame(p0[0], p0[1], yaw, 1.6)); W.lamps.append([*(p0*V(1, 1, 0)+V(0, 0, 1.6)-V(math.cos(mid), math.sin(mid), 0)*.7), 3.6, .30])
def sweep_out(P, sec, c, cen):
    """ribs keep their flat face towards the dome's axis"""
    R = []
    for i in range(len(P)): t = P[min(i+1, len(P)-1)]-P[max(i-1, 0)]; t /= np.linalg.norm(t); o = P[i]-cen; o = o-t*(o@t); o /= np.linalg.norm(o); s = np.cross(t, o); R.append(P[i]+np.outer(sec[:, 0], s)+np.outer(sec[:, 1], o))
    return fix_out(loft(R, c, smooth=20, ink=30))
def portal(W, F):
    """shuttle gate, front facing -y"""
    o, i = octo(8.0, 5.0, 1.5), octo(6.2, 4.1, 1.15); W.add(F, frame2(o, i, -.6, 1.6, 'hatch', smooth=10), frame2(octo(6.9, 4.45, 1.28), i, -.75, -.55, 'hazard', smooth=10), front(octo(6.4, 4.2, 1.15), 5.5, 6, 'ink'), frame2(octo(6.5, 4.3, 1.2), i, 1.5, 5.6, 'bulk3', smooth=10)); W.lamp(F, (0, -1.5, 3.9), 6, .5)
    for sx in (-1, 1): W.add(F, box(.3, .2, .3, 'screenpink', glow=1).move(sx*3.6, -.68, 3.1)); W.cbox(F, sx*3.6, .4, 1.1, 2.2, 0, 4)
    for sx, n in ((-1, 'gateL'), (1, 'gateR')): P = Polygon(i).intersection(sbox(*((-9, -1, 0, 9) if sx < 0 else (0, -1, 9, 9)))); q = np.array(P.exterior.coords)[:-1]; q = q if np.sum(q[:, 0]*np.roll(q[:, 1], -1)-np.roll(q[:, 0], -1)*q[:, 1]) > 0 else q[::-1]; W.node(n, F, front(q, .5, .72, 'bulk2'), *[box(2.5, .08, .22, 'hazard' if k % 2 else 'hatch', hull=.4).move(sx*1.4, .46, .7+k*.8) for k in range(4)], pivot=(sx*1.5, .6, 0))
    W.anchor('gate', F, (0, 0, 0)); W.cbox(F, 0, .6, 6.4, .3, 0, 4.2, 'gate')
def habitat(kind, seed):
    """distant saucer district: decks, domes, masts and rows of tiny windows"""
    r = random.Random(seed); P = []; R = 9+r.random()*5
    prof = [(R*.35, -3.6), (R*.86, -1.6), (R, -.6), (R, .6), (R*.82, 1.5)] if kind == 0 else [(R*.2, -5), (R*.55, -3.0), (R*1.15, -.8), (R*1.2, .4), (R*.9, 1.3)]
    P.append(lathe(prof, 'farhull', 18, smooth=25, ink=40, line=.8)); P.append(lathe([(R*.62, 1.4), (R*.62, 3.0), (R*.5, 3.7), (R*.2, 4.1)], 'farhull2', 14, smooth=25, ink=40, line=.8))
    if r.random() < .7: P.append(lathe([(R*.30, 3.8), (R*.30, 5.2), (R*.1, 6.0)], 'farhull', 12, smooth=25, ink=40, line=.8).move(R*.1, 0, 0))
    for rad_, z, n, h in ((R*1.005 if kind == 0 else R*1.17, -.35 if kind == 0 else -.4, 34, .62), (R*.625, 1.85, 22, .7)):
        for i in range(n):
            if r.random() < .28: continue
            a = i/n*TAU; w = TAU*rad_/n*.52; P.append(box(w, .12, h, 'farlit', glow=1, line=0, hull=0).rot('z', math.degrees(a)+90).move(rad_*math.cos(a), rad_*math.sin(a), z))
    for i in range(r.randint(2, 4)): a = r.random()*TAU; q = R*.55*r.random(); h = 3+r.random()*5; P += [cyl(.14, h, 'farhull2', 5, .06, line=0).move(q*math.cos(a), q*math.sin(a), 3.2), ball(.32, 'red' if i == 0 else 'farhull2', 6, 5, line=0, glow=1 if i == 0 else 0).move(q*math.cos(a), q*math.sin(a), 3.2+h)]
    return P
def ring_station():
    """a colossal arc of the station receding into the dark"""
    P = []; R = 420; a = np.linspace(-1.15, .85, 56)
    path = np.stack([R*np.sin(a), 0*a, R*np.cos(a)-R], 1); sec = np.array([(-16, -9), (16, -9), (20, -3), (20, 4), (13, 9), (-13, 9), (-20, 4), (-20, -3)], float)
    P.append(sweep(path, sec, 'beamdk', up=(0, 0, 1), smooth=20, ink=40, line=.7)); r = random.Random(8)
    for i in range(480):
        t = a[0]+(a[-1]-a[0])*r.random(); row = r.choice((-1.5, .5, 2.4)); n = r.randint(1, 5)
        for k in range(n): u = t+k*.0085; c = V(R*math.sin(u), -20.3, R*math.cos(u)-R+row); P.append(box(1.9, .3, .8, 'farlit', glow=1, line=0, hull=0).rot('y', math.degrees(u)).move(*c))
    for i in range(0, 56, 5): u = a[i]; P.append(box(5, 46, 24, 'farhull', line=.7).rot('y', math.degrees(u)).move(R*math.sin(u), 0, R*math.cos(u)-R-12))
    return P
def ship(k):
    """nose towards -y"""
    if k == 0: return [lathe([(.3, -.5), (2.2, -.12), (2.4, .1), (1.3, .5), (1.0, .55)], 'cloth3', 16, smooth=25), lathe([(.98, .5), (.8, 1.0), (.4, 1.25), (0, 1.3)], 'window', 12, smooth=30, glow=1), *[ball(.16, 'lampglow', 7, 5, glow=1).move(1.9*math.cos(a), 1.9*math.sin(a), -.22) for a in np.arange(8)*TAU/8]]
    if k == 1: return [bevel(box(2.4, 6.5, 2.2, 'fascia'), .3).move(0, 1, -1.1), bevel(box(2.8, 1.2, 2.6, 'steel'), .2).move(0, -.6, -1.3), bevel(box(2.8, 1.2, 2.6, 'steel'), .2).move(0, 2.6, -1.3), loft([ring(rrect(1.9, 2.0, .4, 2), -.7), ring(rrect(1.7, 1.6, .4, 2), .9)], 'cream', smooth=20).move(0, -3.2, 0), box(1.4, .1, .6, 'window', glow=1).move(0, -4.15, .1), *[cyl(.55, .9, 'framedk', 10, .7).rot('x', -90).move(x, 4.2, 0) for x in (-.8, .8)], *[cyl(.45, .1, 'petal2', 10, glow=1).rot('x', -90).move(x, 5.1, 0) for x in (-.8, .8)]]
    if k == 2: return [lathe([(.05, -2.0), (.55, -1.3), (.75, 0), (.6, 1.2), (.35, 1.6)], 'offwhite', 12, smooth=35).rot('x', -90).scale(1, 1, 1), *[front([(.5, -.4), (1.6, .9), (1.6, 1.6), (.5, 1.2)], -.05, .05, 'doorred').rot('x', -90).rot('y', a) for a in (0, 120, 240)], ball(.4, 'glassblue', 10, 8, sq=(1, 1.4, 1)).move(0, -.8, .5), cyl(.3, .25, 'petal2', 10, glow=1).rot('x', -90).move(0, 1.6, 0)]
    return [bevel(box(1.7, 3.2, .9, 'yellow'), .25).move(0, 0, -.45), loft([ring(rrect(1.5, 1.7, .3, 2), .4), ring(rrect(1.1, 1.1, .3, 2), 1.0)], 'buswin', smooth=20).move(0, .1, 0), bevel(box(.7, .4, .3, 'lampglow', glow=1), .06).move(0, .1, 1.0), *[box(.4, .1, .2, 'black').move(-.65+i*.44, -1.6, 0) for i in range(4)], *[cyl(.3, .5, 'framedk', 8).rot('x', -90).move(x, 1.5, 0) for x in (-.5, .5)]]
def satellite(): return [bevel(box(1.2, 1.2, 1.6, 'gold'), .1).move(0, 0, -.8), *[box(4.2, .08, 1.3, 'cloth3').move(s*3.0, 0, -.65) for s in (-1, 1)], *[box(.05, .1, 1.3, 'offwhite', line=0).move(s*x, -.02, -.65) for s in (-1, 1) for x in (1.9, 2.9, 3.9)], lathe([(.1, 0), (.7, .25), (.95, .55), (.85, .55), (.1, .1)], 'offwhite', 12, smooth=40).move(0, 0, .8), cyl(.03, 1.0, 'metal', 5).move(0, 0, .9)]
