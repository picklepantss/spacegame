"""Fittings: the lobby's furniture, the cafe, the post, the lift, the laundrette."""
from merart import *
from kit import _quads as _q, ball as gball

def lowtable(W, F, r=.95, h=.44, c='cream3'):
    W.add(F, lathe([(r*.72, 0), (r*.74, .04), (r*.70, h-.12)], 'mribdk', 24, smooth=40, ink=50), lathe([(r*.745, .10), (r*.745, .22)], 'neonamber', 24, caps=(False, False), glow=1, hull=0, line=0), cyl(r, .10, c, 28, bev=.03, smooth=30, ink=50).move(0, 0, h-.10)); W.ccyl(F, 0, 0, r*.94, 0, h, 'low')
def cup(c='bone', lid='coral'): return [cyl(.045, .15, c, 10, .055), cyl(.058, .025, lid, 10).move(0, 0, .15), tube([(.01, 0, .17), (.03, 0, .27)], .008, 'white', 5, hull=.4)]
def snackbox(): return [bevel(box(.24, .16, .08, 'rust'), .02), box(.245, .165, .025, 'cream3', hull=.3).move(0, 0, .03)]
def cushion_(c='navy', star='mustard'): return [gball(1, c, 12, 8, sq=(.24, .09, .22), smooth=60, ink=180, line=0), *([front(star2p(.10), -.105, -.075, star, hull=.3, line=.6)] if star else [])]
def schoolbag(c='skydk', flap='sky'): return [bevel(box(.40, .20, .30, c), .06, 2), bevel(box(.41, .06, .18, flap), .03).move(0, -.09, .13), box(.10, .03, .05, 'neonamber', hull=.4).move(0, -.125, .15), torus(.07, .015, c, 10, 5, arc=.5).rot('x', 90).move(0, 0, .30)]

def cafe(W, K):
    """the Noon Cafe: open until the kettle stops"""
    can = pebble(3.25, 2.1, 22, k=2.4); W.add(K, loft([ring(offs(can, d), z) for z, d in ((2.62, -.42), (2.74, -.06), (2.95, 0), (3.22, -.05), (3.40, -.34))], ['mwalldk', 'mwalldk', 'mwall', 'mwalllt'], smooth=36, ink=50), plate(Polygon(offs(can, -.7)), 2.56, 2.63, 'mribdk', bottom=True, ink=30), plate(Polygon(offs(can, -.78)), 2.54, 2.56, 'lampglow', bottom=True, glow=1, line=0, hull=0)); W.lamp(K, (0, -.3, 2.3), 5.6, .95); W.lamp(K, (1.6, -.6, 2.3), 4.4, .5); W.lamp(K, (-1.6, -.6, 2.3), 4.4, .5); W.glowat(K, (0, -.3, 2.4), 2.2); W.col(K, can, 2.6, 3.4, 'roof')
    A = np.radians(np.linspace(205, 335, 12)); cr = lambda r, k=.58: np.stack([np.cos(A)*r, np.sin(A)*r*k], 1); top = Polygon(np.concatenate([cr(2.62), cr(1.95)[::-1]])); bod = Polygon(np.concatenate([cr(2.50), cr(2.05)[::-1]])); W.add(K, plate(bod, .10, 1.0, 'rust', smooth=40, ink=40, bottom=True), plate(bod.buffer(-.06), 0, .10, 'mribdk', smooth=40, ink=40), bevel(plate(top, 1.0, 1.09, 'cream3', smooth=40, ink=40, bottom=True), .02), plate(Polygon(np.concatenate([cr(2.512), cr(2.45)[::-1]])), .30, .40, 'cream3', smooth=40, hull=.4, bottom=True))
    for a, b in zip(range(0, 10, 2), range(2, 12, 2)): o, i = cr(2.62), cr(1.95); W.col(K, [o[a], o[b], i[b], i[a]], 0, 1.09, 'low')
    glass_(W, K, front(crect(-.75, .75, 0, .42, .10), -.22, .22, 'window', hull=0, line=.8).move(-.95, -1.18, 1.10)); W.add(K, *[q.move(-1.35+i*.38, -1.18, 1.12) for i, c in enumerate(('petal', 'cream3', 'mustard')) for q in (cyl(.13, .02, 'white', 12), cyl(.105, .09, c, 12, .095).move(0, 0, .02), gball(.03, 'coral', 6, 5).move(0, 0, .13).set(line=0))])
    W.add(K.sub(.55, -1.20, 0, 1.09), lathe([(.16, 0), (.18, .05), (.16, .30), (.20, .36), (.15, .50), (.03, .56)], ['chrome', 'coral', 'chrome', 'chrome', 'chromelt'], 14, smooth=40, ink=50), gball(.035, 'neonamber', 7, 5, glow=1).move(0, 0, .60), tube([(0, -.15, .22), (0, -.24, .22), (0, -.24, .16)], .018, 'chromedk', 6), *[q.move(.36+.12*i, .02*(i % 2), 0) for i in range(3) for q in mug(('coral', 'bone', 'teal')[i])]); W.anchor('kettle', K, (.55, -1.2, 1.8))
    shelves(W, K.sub(0, 1.25), 3.4, 2.35, 4, 5, 'mriblt', 'wallin2', .36); W.cbox(K, 0, 1.3, 4.6, .3, 0, 2.6, 'wall')
    for g in (-1, 1): W.add(K, lathe([(.26, 0), (.20, .3), (.19, 1.9), (.34, 2.62)], 'mrib', 14, smooth=40, ink=50).move(g*2.55, .35, 0)); W.ccyl(K, g*2.55, .35, .25, 0, 2.6, 'wall')
    W.add(K.sub(0, -2.18, 0, 3.02), front(crect(-1.0, 1.0, -.20, .24, .16), -.02, .10, 'mribdk', ink=34)); sg = K.sub(-.55, -2.24, 0, 2.93)
    W.add(sg, lathe([(.10, 0), (.16, .04), (.17, .17)], 'neonamber', 12, glow=1, hull=.4), torus(.055, .018, 'neonamber', 10, 5, glow=1, hull=.4).rot('x', 90).move(.21, 0, .10), torus(.26, .016, 'neonpink', 20, 5, glow=1, hull=.4).rot('x', 20).rot('y', 14).move(0, 0, .09))
    W.add(K.sub(.35, -2.24, 0, 2.93), *[neon(p, .018, 'neonteal') for p in ([(-.42, 0, 0), (-.42, 0, .24), (-.26, 0, 0), (-.26, 0, .24)], [(-.02+.10*math.cos(t), 0, .12+.12*math.sin(t)) for t in np.linspace(0, TAU, 13)], [(.26+.10*math.cos(t), 0, .12+.12*math.sin(t)) for t in np.linspace(0, TAU, 13)], [(.46, 0, 0), (.46, 0, .24), (.62, 0, 0), (.62, 0, .24)])])
    W.anchor('cafe', K, (.1, -.45, 0)); W.anchor('cafebar', K, (.3, -1.95, 1.2))

def mailwall(W, F, name='mail'):
    """everybody's post, and a bit of everybody's business"""
    w, h = 4.3, 2.75; O = crect(-w/2-.45, w/2+.45, 0, h+.5, (.02, .75)); i = crect(-w/2, w/2, .12, h, (.02, .48)); W.add(F, bevel(cut(front(O, -.55, .2, 'mwall'), front(i, -1, -.02, 'mribdk')), .10, 1, ang=40, ink=34), frame2(crect(-w/2-.12, w/2+.12, .0, h+.12, (.02, .53)), i, -.60, -.10, 'mteal', ink=34)); W.add(F, box(w-.2, .02, .04, 'lampglow', glow=1, hull=0, line=0).move(0, -.12, h-.10)); W.lamp(F, (-1.1, -.9, h-.25), 3.6, .7); W.lamp(F, (1.1, -.9, h-.25), 3.6, .7)
    nx, nz = 6, 5; cw, ch_ = (w-.24)/nx, (h-.42)/nz
    for a in range(nx):
        for b in range(nz):
            x, z = -w/2+.12+(a+.5)*cw, .20+b*ch_; op = (a, b) == (4, 2)
            if not op: W.add(F, bevel(box(cw-.05, .10, ch_-.05, 'mriblt'), .015).move(x, -.03, z), box(.13, .03, .035, 'neonamber' if (a*3+b) % 7 else 'coral', hull=0, line=.5).move(x, -.095, z+ch_*.62), box(.20, .02, .02, 'mribdk', hull=0, line=0).move(x, -.09, z+ch_*.36))
            else: W.add(F, box(cw-.05, .012, ch_-.05, 'ink', hull=0).move(x, -.035, z), bevel(box(cw-.05, .06, ch_-.05, 'mriblt'), .012).move((cw-.05)/2, 0, 0).rot('z', -100).move(x-cw/2+.03, -.10, z), bevel(box(cw*.6, .2, ch_*.5, 'wood'), .015).move(x, -.10, z+.02)); W.anchor(name+'open', F, (x, -.45, z+.2))
    e = F.sub(0, -.60, 0, h+.20); W.add(e, front(crect(-.32, .32, -.02, .40, .10), -.05, .02, 'mribdk', ink=34), front(crect(-.22, .22, .05, .33, .02), -.075, -.04, 'cream3', glow=1, hull=0), tube([(-.21, -.085, .32), (0, -.085, .17), (.21, -.085, .32)], .012, 'mribdk', 5, hull=0))
    for g in (-1, 1): sidelight(W, F.sub(0, -.58), g*(w/2+.27), 1.7, .5)
    W.cbox(F, 0, -.1, w+.9, .8, 0, h+.5, 'wall'); W.anchor(name, F, (0, -1.3, 1.3)); W.anchor(name+'at', F, (.75, -1.15, 0))
def boxes(W, F, seed=0):
    r = random.Random(seed)
    for x, y, s, z in ((0, 0, .46, 0), (.52, .05, .34, 0), (.04, .02, .30, .43)): W.add(F.sub(x, y, r.uniform(-14, 14), z), bevel(box(s, s*.86, s*.8, 'wood'), .015), box(s*1.01, .06, s*.805, 'cream3', hull=.3, line=0)); z == 0 and W.cbox(F, x, y, s, s*.86, 0, s*.8, 'low')
def terminal(W, F, name):
    """the building would love to help"""
    W.add(F, lathe([(.40, 0), (.36, .08), (.15, .20), (.13, .95), (.20, 1.05)], ['mribdk', 'mribdk', 'mriblt', 'mriblt'], 16, smooth=40, ink=50)); G = F.sub(0, 0, 0, 1.0); W.add(G, bevel(front(crect(-.44, .44, 0, .72, .20), -.12, .12, 'mwalllt', ink=34), .03).rot('x', -12), front(crect(-.35, .35, .09, .63, .14), -.14, -.10, 'mribdk', ink=60, hull=0).rot('x', -12), front(crect(-.33, .33, .11, .61, .13), -.15, -.12, 'screen', glow=1, hull=0).rot('x', -12), gball(.05, 'mribdk', 8, 6, sq=(1, .3, 1.3), hull=0, line=0).move(-.12, -.155, .42).rot('x', -12), gball(.05, 'mribdk', 8, 6, sq=(1, .3, 1.3), hull=0, line=0).move(.12, -.155, .42).rot('x', -12), tube([(-.12, -.158, .28), (-.05, -.158, .235), (.05, -.158, .235), (.12, -.158, .28)], .016, 'mribdk', 5, hull=0, line=0).rot('x', -12)); W.ccyl(F, 0, 0, .34, 0, 1.6, 'low'); W.lamp(F, (0, -.5, 1.5), 1.6, .3); W.anchor(name, F, (0, -.2, 1.55))

# ------------------------------------------------------------------ the lift
def lift(W, F, stops, top, eight):
    """a glass cabin in a glass shaft on the outside corner of the building. F: centre of the shaft, front = the doors"""
    r = 1.62; A = lambda a: (r*math.cos(math.radians(a)), r*math.sin(math.radians(a)))
    for a in (20, 90, 160): x, y = A(a); W.add(F, bevel(box(.26, .30, top, 'mrib'), .05).move(0, 0, 0).rot('z', a-90).move(x*1.06, y*1.06, 0)); W.add(F, *[box(.08, .04, .5, 'lampglow', glow=1, hull=.3, line=.5).rot('z', a-90).move(x*.955, y*.955, z) for z in np.arange(1.4, top-1, 3.2)])
    zs = [z for z in np.arange(3.3, top, 3.3)]; W.add(F, *[torus(r+.02, .055, 'chrome', 30, 6).move(0, 0, z) for z in zs if min(abs(z-s-1.2) for s in stops) > 1.5]); W.add(F, *[torus(r+.02, .075, 'mteal', 30, 6).move(0, 0, z+2.62) for z in stops])
    W.add(F, lathe([(r+.42, 0), (r+.40, .06), (r+.12, .10)], 'mribdk', 30, smooth=30, ink=40, caps=(True, False)), lathe([(r+.12, .10), (.01, .10)], 'mriblt', 30, caps=(False, False)).flip(), lathe([(r+.30, top-.1), (r+.42, top+.25), (r+.30, top+.75), (.7, top+1.0), (.3, top+1.5)], ['mwalldk', 'mwall', 'mwall', 'mwalllt'], 24, smooth=36, ink=50), gball(.2, 'coral', 8, 6, glow=1).move(0, 0, top+1.7)); W.glowat(F, (0, 0, top+1.7), 2.)
    gaps = lambda z0, z1: any(z0 < s+2.5 and z1 > s for s in stops); a = np.radians(np.linspace(-90+30, 270-30, 25)); full = np.radians(np.linspace(-90, 270, 31))
    lv = sorted({0., top, *[s for s in stops], *[s+2.6 for s in stops]})
    for z0, z1 in zip(lv[:-1], lv[1:]): t = a if z0 in stops else full; g = np.array([np.column_stack([np.cos(t)*r, np.sin(t)*r, np.full(len(t), z)]) for z in (z0, z1)]); glass_(W, F, Soup(_q(g, close=False), 'glassblue', smooth=80, ink=180, line=0, hull=0))
    for i in range(12):
        b0, b1 = math.radians(-60+i*25), math.radians(-60+(i+1)*25); W.col(F, [(r*math.cos(b0), r*math.sin(b0)), ((r+.2)*math.cos(b0), (r+.2)*math.sin(b0)), ((r+.2)*math.cos(b1), (r+.2)*math.sin(b1)), (r*math.cos(b1), r*math.sin(b1))], -1, top, 'low')
    for k, s in enumerate(stops):
        far = eight and k == len(stops)-1; y = -2.0 if far else -1.72; G = F.sub(0, y, 0, s+(.10 if k == 0 else 0)); w, h = 1.5, 2.25
        if not far:
            W.add(G, frame2(octway(w+.66, h+.36), octway(w, h), -.16, .24, 'mwall', back=True, ink=34), frame2(octway(w+.22, h+.12), octway(w, h), -.20, -.10, 'mteal', ink=34)); [sidelight(W, G.sub(0, -.17), g*(w/2+.22)) for g in (-1, 1)]; [W.cbox(G, g*(w/2+.2), 0, .4, .4, -.1, h+.3, 'low') for g in (-1, 1)]
            W.add(G.sub(w/2+.62, .05), bevel(box(.22, .16, 1.15, 'mriblt'), .04), cyl(.055, .05, 'neonamber', 10, glow=1, hull=0).rot('x', 90).move(0, -.075, 1.0), front(crect(-.07, .07, .74, .86, .02), -.10, -.06, 'mribdk', hull=0)); W.cbox(G, w/2+.62, .05, .22, .16, 0, 1.15, 'low'); W.anchor('call%d' % k, G, (w/2+.62, -.2, 1.1))
        leaves(w, h, 'mwalllt', 'lift%d' % k, W, G, glass=True, lock=True, y=(-.05, .03)); W.node_zone['lift%dL' % k] = W.node_zone['lift%dR' % k] = W.zone
        W.col(F, [(-.8, -1.52), (.8, -1.52), (.8, -1.36), (-.8, -1.36)], s-.5, s+2.6, 'gate%d' % k); W.anchor('stop%d' % k, F, (0, 0, s+(.10 if k == 0 else 0)))
    # the cabin
    R = 1.40; o = np.radians(np.linspace(-90+33, 270-33, 22)); g = np.array([np.column_stack([np.cos(o)*R, np.sin(o)*R, np.full(len(o), z)]) for z in (.10, 2.55)]); sm = dict(smooth=36, ink=50)
    cab = [lathe([(.6, -.52), (1.16, -.42), (R+.06, -.16), (R+.06, 0), (R-.02, .02)], ['mribdk', 'mriblt', 'mwall', 'mwalllt'], 28, caps=(True, False), **sm), cyl(R-.02, .02, 'mfloor2', 28, hull=0), lathe([(R*.62, .021), (R*.70, .021)], 'mteal', 28, caps=(False, False), hull=0, line=.6).flip(), *[bevel(box(.34, .10, .15, 'clamp'), .03).move(0, -R-.05, -.17).rot('z', q) for q in (-52, 52, 128, 232)],
        lathe([(R-.03, 2.53), (R+.06, 2.55), (R+.06, 2.76), (1.10, 3.02), (.3, 3.10)], ['mwalldk', 'mwalllt', 'mwall', 'mwall'], 28, caps=(True, True), **sm), lathe([(.02, 2.515), (.78, 2.515)], 'lampglow', 24, caps=(False, False), glow=1, hull=0, line=0).flip(), torus(.80, .035, 'mribdk', 24, 6).move(0, 0, 2.51), *[tube([(math.cos(q)*R, math.sin(q)*R, .02), (math.cos(q)*R, math.sin(q)*R, 2.55)], .035, 'chrome', 6) for q in (o[0], o[7], o[14], o[-1])],
        tube([(math.cos(q)*(R-.10), math.sin(q)*(R-.10), 1.0) for q in o[2:-2]], .028, 'mustard', 6, smooth=70, ink=180), bevel(box(.20, .10, .62, 'mriblt'), .03).rot('z', -35).move(math.cos(o[0])*(R-.12), math.sin(o[0])*(R-.12), .95), *[cyl(.028, .03, c, 7, glow=1, hull=0).rot('x', 90).move(0, -.055, z).rot('z', -35).move(math.cos(o[0])*(R-.12), math.sin(o[0])*(R-.12), .95) for z, c in ((.12, 'neonamber'), (.26, 'neonamber'), (.40, 'neonamber'), (.53, 'neonteal'))]]
    znode(W, 'cabin', F.sub(0, 0, 0, .10), cab); W.glass.append((F, Soup(_q(g, close=False), 'glassblue', smooth=80, ink=180, line=0, hull=0), 'cabin')); W.anchor('cabin', F, (0, 0, .10)); W.anchor('cabinfront', F, (0, -2.6, .1))

# ------------------------------------------------------------------ the laundrette
WASH = ('coral', 'sky', 'mustard', 'petal', 'cloth5', 'cloth3', 'soap', 'plum')
def washer(W, F, i, c='mwalllt', r=.36, spin=True):
    """one machine: a big round window and strong opinions about wool"""
    w, h = 1.06, 1.22; W.add(F, bevel(box(w, .92, h, c), .10, 2, smooth=40, ink=50), frame2(at(circ(r+.09, 22), 0, .58), at(circ(r, 22), 0, .58), -.56, -.42, 'mteal' if i % 3 else 'clamp', smooth=30, ink=40), front(at(circ(r+.01, 22), 0, .58), -.475, -.46, 'mribdk', hull=0, ink=180), bevel(box(.26, .05, .10, 'screen', glow=1), .01).move(.22, -.465, 1.04), *[cyl(.034, .04, k, 9).rot('x', 90).move(x, -.46, 1.09) for x, k in ((-.30, 'coral'), (-.18, 'mustard'))])
    rg = random.Random(i); q = [front(at(circ(r-.01, 20), 0, 0), -.006, .0, 'aquadk' if spin else 'mribdk', hull=0, ink=180, line=0)]
    for k in range(5): a = k/5*TAU+rg.uniform(-.3, .3); d = r*.52; p = pebble(rg.uniform(.10, .16), rg.uniform(.07, .11), 8, k=2.0); q.append(front(p@rotm('z', math.degrees(a))[:2, :2].T+V(math.cos(a)*d, math.sin(a)*d*(1 if spin else .2)-(.0 if spin else .16)), -.022-.004*k, -.006, WASH[(i*3+k) % 8], hull=0, line=.7))
    znode(W, 'wash%d' % i, F.sub(0, -.482, 0, .58), q); W.zglass.setdefault(W.zone, []).append((F, [lathe([(r*1.0, 0), (r*.8, .09), (r*.4, .14), (.01, .155)], 'glassblue', 20, caps=(False, False), smooth=80, ink=180, line=0, hull=0).rot('x', 90).move(0, -.50, .58)]))
def basket(W, F, r=.95, h=.62, c='mustard', fill=True):
    """a laundry basket the size of a paddling pool"""
    W.add(F, lathe([(r*.80, 0), (r*.84, .04), (r, h), (r*1.05, h+.03), (r*1.05, h+.10), (r*.96, h+.10), (r*.80, .12)], [c, c, 'mustarddk', 'mustarddk', 'mustarddk', c], 24, caps=(True, False), smooth=36, ink=46), *[box(.10, .02, .22, 'mribdk', hull=0, line=.5).move(0, -r*.945, h*.42).rot('z', a) for a in range(0, 360, 24)])
    if fill:
        rg = random.Random(3); W.add(F, cyl(r*.90, .02, 'cloth2', 18, hull=0).move(0, 0, h*.62))
        for i in range(9): a = i*2.4; d = r*.62*math.sqrt(i/9); W.add(F, gball(1, WASH[i % 8], 10, 7, sq=(.30, .24, .15), smooth=60, ink=180, line=0).rot('z', rg.uniform(0, 180)).move(d*math.cos(a), d*math.sin(a), h*.72+rg.uniform(-.03, .06)))
def sockboard(W, F):
    W.add(F, front(crect(-.9, .9, 0, 1.15, .10), -.06, .0, 'trimin', ink=34), front(crect(-.82, .82, .08, 1.07, .08), -.075, -.05, 'wood', ink=60, hull=0)); sock = np.array([(0, 0), (.055, -.05), (.17, -.05), (.18, .02), (.09, .07), (.09, .24), (-.01, .24)])
    for i in range(9): x, z = -.66+(i % 5)*.31, .74-(i//5)*.42+.02*(i % 2); W.add(F, front(sock[::1]*V(1.05, 1.05)+V(x, z), -.10, -.07, WASH[i % 8], hull=.4, line=.7), cyl(.018, .03, 'coral', 6, hull=.3).rot('x', 90).move(x+.04, -.10, z+.25))
