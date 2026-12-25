"""Aurora Gardens: streamlined terrace homes, umbrella trees, a tube for people, and a railway station that is mostly a slide.
Run alone it writes a preview: python art/garden.py, then gallery.html?f=_garden.glb"""
import os, sys
from tech import *
from kit import _quads as _q, ball as gball
from sdf import U, ell, skin, split, grad
from flora import put, soft, proto, marks, trunk, stem, daisy, mushroom, bush, _C
from robots import eyelamp, limb
from shapely.geometry import Polygon, Point, LineString

# ------------------------------------------------------------------ lettering, one neon stroke at a time
_o = [(.31+.31*math.cos(a), .5+.5*math.sin(a)) for a in np.linspace(math.pi/2, math.pi/2+TAU, 15)]
LETTERS.update({'V': [[(0, 1), (.31, 0), (.62, 1)]], 'C': [[(.58, .84), (.44, .98), (.20, .98), (.03, .74), (.03, .26), (.20, .02), (.44, .02), (.58, .16)]], 'G': [[(.58, .84), (.44, .98), (.20, .98), (.03, .74), (.03, .26), (.20, .02), (.44, .02), (.60, .18), (.60, .46), (.36, .46)]], 'K': [[(0, 0), (0, 1)], [(.56, 1), (0, .42)], [(.18, .60), (.60, 0)]]})
LETTERS.update({'T': [[(0, 1), (.62, 1)], [(.31, 1), (.31, 0)]], 'H': [[(0, 0), (0, 1)], [(.62, 0), (.62, 1)], [(0, .5), (.62, .5)]], 'O': [_o], 'M': [[(0, 0), (.02, 1), (.36, .35), (.70, 1), (.72, 0)]], 'L': [[(0, 1), (0, 0), (.52, 0)]], 'N': [[(0, 0), (0, 1), (.6, 0), (.6, 1)]], 'E': [[(.54, 1), (0, 1), (0, 0), (.54, 0)], [(0, .5), (.44, .5)]], 'R': [[(0, 0), (0, 1), (.42, 1), (.60, .86), (.60, .62), (.42, .5), (0, .5)], [(.32, .5), (.62, 0)]], 'U': [[(0, 1), (0, .25), (.12, .04), (.31, 0), (.50, .04), (.62, .25), (.62, 1)]], 'D': [[(0, 0), (0, 1), (.36, 1), (.56, .82), (.62, .5), (.56, .18), (.36, 0), (0, 0)]], 'F': [[(0, 0), (0, 1), (.54, 1)], [(0, .5), (.44, .5)]], 'S': [[(.58, .84), (.44, .98), (.18, .98), (.03, .82), (.08, .62), (.31, .5), (.54, .38), (.59, .18), (.44, .02), (.18, .02), (.03, .16)]], 'W': [[(0, 1), (.18, 0), (.40, .72), (.62, 0), (.80, 1)]], 'Y': [[(0, 1), (.31, .5), (.62, 1)], [(.31, .5), (.31, 0)]]})
def wide(k):
    """where a letter starts and how wide it is. An I is no width at all"""
    x = [p[0] for st in LETTERS[k] for p in st] if k != ' ' else [0, .4]; return min(x), max(x)-min(x)
def word(s, h, c, r=.03, gap=.30, y=0.):
    """neon lettering centred on x = 0, standing on z = 0, facing -y"""
    w = [wide(k)[1] for k in s]; x = -(sum(w)+gap*(len(s)-1))/2; o = []
    for i, k in enumerate(s):
        if k != ' ': o += [neon([((x+p[0]-wide(k)[0])*h, y, p[1]*h) for p in st], r, c) for st in LETTERS[k]]
        x += w[i]+gap
    return o

# ------------------------------------------------------------------ homes
WALLS = ('shell', 'shell2', 'shell3')
def shell(W, F, w=6.2, d=3.6, H=3.1, r=.95, wall='shell', trim='teal'):
    """the outside of one home: flared foot, chrome speed lines and a deep visor. The front is y = 0; the back runs into the terrace"""
    R = lambda o, z: ring(rrect(w+2*o, d+2*o, r+o, 5)+V(0, d/2), z)
    W.add(F, loft([R(.12, -.6), R(.12, .10), R(.03, .34), R(.05, 1.3), R(0, H-.62), R(.06, H-.50)], [wall]*5, smooth=26, ink=40, caps=(False, False)),
          loft([R(.05, H-.52), R(.46, H-.40), R(.56, H-.30), R(.56, H-.12), R(.46, H-.03), R(.2, H)], ['shelldk', trim, trim, trim, 'shell'], smooth=26, ink=36, caps=(False, True)))
    for z in (.62, .74): W.add(F, loft([R(.075, z), R(.10, z+.015), R(.10, z+.045), R(.075, z+.06)], 'chrome', smooth=60, ink=180, caps=(False, False), hull=.5).set(line=0))
def home_door(W, F, x, style='arch', c='doorred', trim='bone', num=0, H=3.1):
    o = at(DOORS[style](1.14, 2.22), x); i = grow_(o, .03); W.add(F, frame2(grow_(o, .25), i, -.24, .10, trim, smooth=34, ink=40), front(i, -.10, .05, c, smooth=40, ink=50), frame2(at(circ(.27, 16), x, 1.58), at(circ(.19, 16), x, 1.58), -.17, -.09, 'gold', smooth=30), front(at(circ(.21, 16), x, 1.58), -.12, -.09, 'window', ink=180, glow=1), bevel(box(.26, .06, .07, 'gold'), .015).move(x+.30, -.13, 1.0), box(.84, .02, .24, 'framedk', line=.6, hull=0).move(x, -.105, .10), box(1.75, .72, .07, 'curb').move(x, -.36, -.02), box(1.15, .42, .035, 'fern' if c != 'doorteal' else 'coral').move(x, -.40, .045))
    W.add(F, cyl(.22, .05, 'lampglow', 12, glow=1, hull=.8).move(x, -.27, H-.50).set(line=0), cyl(.29, .05, 'frame', 12).move(x, -.27, H-.47)); W.lamp(F, (x, -.75, H-.75), 4.6, .95); W.glowat(F, (x, -.35, H-.56), .6)
    if num: W.anchor('door%d' % num, F, (x, -1.0, 0))
def tele(W, F, x, z=1.55, w=2.3, h=1.5, sil=None, trim='frame', bars='+', **k): pane(W, F, tvrect(w, h), sil, trim, y=-.075, out=.14, wide=.17, bars=bars, cen=(x, z), **k); W.lamp(F, (x, -.8, z), 3.0, .35)
def bay(W, F, x, z=1.42, r=1.12, kind=0, c='iris'):
    """a goldfish bowl for people"""
    a = np.linspace(-math.pi/2*.97, math.pi/2*.97, 13); g = Soup(_q(np.array([[(x+r*math.cos(t)*math.cos(u), -.02-r*math.cos(t)*math.sin(u), z+r*math.sin(t)) for t in a] for u in np.linspace(0, math.pi, 13)]), close=False), 'glassblue', smooth=80, ink=180, line=0)
    if (g.fn()*(g.cen()-V(x, 0, z))).sum() < 0: g.flip()
    W.bubble.append((F, g)); n = 28; W.add(F, frame2(at(circ(r+.24, n), x, z), at(circ(r-.03, n), x, z), -.16, .04, 'coral', smooth=30, ink=40)); W.window(F, panel(at(circ(r, n), x, z), -.09, 'window', ink=180))
    W.add(F, tube([(x+r*1.012*math.cos(t), -.02-r*1.012*math.sin(t), z) for t in np.linspace(0, math.pi, 13)], .03, 'chrome', 6, smooth=70, ink=180, hull=.7).set(line=0), Soup(np.array([[(x, -.02, z-r*.52), (x+r*.85*math.cos(b), -.02-r*.85*math.sin(b), z-r*.52), (x+r*.85*math.cos(a_), -.02-r*.85*math.sin(a_), z-r*.52)] for a_, b in zip(np.linspace(0, math.pi, 13)[:-1], np.linspace(0, math.pi, 13)[1:])]), 'reddk', ink=180))
    if kind >= 0: W.add(F.sub(x-.12, -.42, 0, z-r*.52), *[q.scale(.74) for q in resident(kind, c)])
    G = F.sub(x+.52, -.36, 0, z-r*.52); W.add(G, cyl(.10, .20, 'coral', 9, .13), *[limb([(0, 0, .15), (.14*math.cos(t), .14*math.sin(t)*.6, .45), (.26*math.cos(t), .26*math.sin(t)*.6, .55)], .03, 'moss', 3) for t in np.arange(5)*TAU/5]); W.lamp(F, (x, -.6, z+.3), 3.4, .7)
def unit(W, F, k, s=1, wall=0, door='doorred', style=None, num=0, c='iris', w=6.2, trim='teal', body_=True):
    """one terrace home. k picks what it has done with its windows; s = -1 mirrors it"""
    if body_: shell(W, F, w, wall=WALLS[wall % 3], trim=trim)
    sil = ('plant', 'cat', 'lamp', 'jar')
    if k == 0: home_door(W, F, 1.45*s, style or 'arch', door, num=num); tele(W, F, -.98*s, sil=sil[wall % 4])
    if k == 1: home_door(W, F, 1.62*s, style or 'egg', door, num=num); [pane(W, F, circ(.44, 18), sil[(i+wall) % 4] if i != 1 else None, 'coral', y=-.075, wide=.13, bars='+' if i == 1 else '', cen=(x*s, z)) for i, (x, z) in enumerate(((-2.12, 1.36), (-1.02, 1.92), (.06, 1.36)))]; W.lamp(F, (-.8*s, -.8, 1.6), 3, .3)
    if k == 2: home_door(W, F, 1.52*s, style or 'octo', door, num=num); bay(W, F, -.92*s, kind=wall % 3, c=c)
    if k == 3: home_door(W, F, 1.62*s, style or 'arch', door, num=num); o = rrect(2.8, 1.05, .52, 6); pane(W, F, o, None, 'frame', y=-.075, wide=.17, bars='3', cen=(-.86*s, 1.72)); W.lamp(F, (-.8*s, -.8, 1.7), 3.2, .4); trail(W, F.sub(-.90*s, -.22, 0, .92), 2.2, .0, wall*3+1)
    if k == 4: home_door(W, F, 0, style or 'ogive', door, num=num); [pane(W, F, egg(.98, 1.72)-V(0, .86), sil[(wall+i) % 4], 'mustard', y=-.075, wide=.15, bars='-', cen=(x, 1.42)) for i, x in enumerate((-1.62, 1.62))]; W.lamp(F, (-1.6, -.8, 1.5), 2.8, .3); W.lamp(F, (1.6, -.8, 1.5), 2.8, .3)

# ------------------------------------------------------------------ planting for edges and lawns
def trail(W, F, L=2., drop=1., seed=0, c='fern', c2='fernlt', puffs=True):
    """a hedge that has looked over the edge and kept going. Runs along x, falls down -y"""
    r = random.Random(seed); o = []; oct_ = lambda p, k, cc: ball(k, cc, 5, 4, sq=(1, .45, 1.2), hull=.7).move(*p).set(line=0)
    if puffs:
        n = max(2, int(L/.40))
        for i in range(n): R = r.uniform(.21, .32); q = gball(R, c, 9, 6, sq=(1, .9, .82)).move(-L/2+(i+.5)*L/n+r.uniform(-.05, .05), r.uniform(-.04, .10), R*.45); q.smooth = 80; C = q.P.reshape(-1, 3).mean(0); split(q, lambda p: .60-(p-C)@V(.42, -.18, .88)/R, c2); o.append(soft(q))
    if drop:
        for i in range(max(1, int(L/.42))):
            x = -L/2+.18+i*.42+r.uniform(-.10, .10); d = drop*r.uniform(.4, 1.); n = max(2, int(d/.17)); y = -.30; o.append(tube([(x, -.05, .16), (x, y, .06), (x+.02, y-.02, -d)], .014, 'moss', 4, hull=.5, ink=180).set(line=0)); o += [oct_((x+(.055 if j % 2 else -.055), y-.02, .0-j*.17), .105-.035*j/n, (c, c2)[(i+j) % 2]) for j in range(n)]
    put(W, F, (o, []), 1., .05, 1.0)
def umbrella(W, F, s=1., seed=0, kind='leaf', h=3.3, lamps=True, col=True):
    """a stone pine drawn by somebody who designs airports"""
    C = {'leaf': ('moss', 'mosslt', 'bushlo'), 'lily': ('lily', 'lilylt', 'lilydk'), 'fern': ('fern', 'fernlt', 'ferndk'), 'coral': ('coral', 'corallt', 'coraldk')}[kind]
    def make():
        r = random.Random(seed); e = [ell((0, 0, h+.10), (1.75, 1.70, .60))]
        for i in range(9): a = i/9*TAU+r.uniform(-.1, .1); k = r.uniform(.92, 1.10); e.append(ell((1.72*math.cos(a), 1.68*math.sin(a), h-.12+r.uniform(-.05, .05)), (.98*k, .98*k, .40)))
        f = I_(U(.16, *e), lambda p: (h-.36)-p[:, 2]); q = skin(f, (-3, -3, h-.6), (3, 3, h+1), .10, 1500, C[0]); L = V(.42, -.18, .88); split(q, lambda p: .80-grad(f, p, .04)@L, C[1]); split(q, lambda p: grad(f, p, .04)[:, 2]+.30, C[2]); o = [soft(q)]
        p = crom([(0, 0, -.1), (.12, .05, .7), (-.08, -.02, 1.5), (.02, 0, 2.1)], 5); o.append(trunk(p, .23, .15, 'rust', 'mustarddk', bands=False))
        for i in range(5): a = i/5*TAU+.4+r.uniform(-.2, .2); R = r.uniform(1.15, 1.6); o.append(stem(bez([(0, 0, 1.75+.1*(i % 2)), (.35*math.cos(a), .35*math.sin(a), 2.35), (R*math.cos(a), R*math.sin(a), h-.22)], 7), .11, .045, 'rust', 7))
        if lamps:
            for i in range(6): a = i/6*TAU+.9; R = (2.1, 1.3)[i % 2]; b = V(R*math.cos(a), R*math.sin(a), h-.78-.16*(i % 3)); o += [tube([b+V(0, 0, .05), V(b[0], b[1], h-.30)], .009, 'black', 4, hull=.3, ink=180).set(line=0), gball(.095, ('bulbon', 'neonamber', 'neonpink')[i % 3], 9, 6, glow=1, hull=.7, sq=(1, 1, 1.25)).move(*b).set(line=0)]
        return o, [m for m in marks(f, 13, .17, seed, (0, 0, h), R=3.4, zlo=h+.1)]
    q, m = proto(('umb', seed, kind, h, lamps), make); z0 = F.pt(0, 0, 0)[2]; f = lambda p: np.clip((p[:, 2]-z0-1.2*s)/(2.6*s), 0, 1)**1.6*.22
    for u in q: u = u.copy().scale(s); u.sway = f; W.add(F, u)
    for u in m: W.line(F, np.asarray(u)*s, 1.25, sway=f)
    col and W.ccyl(F, 0, 0, .30*s, 0, 2.6*s); lamps and W.lamp(F, (0, 0, (h-1.0)*s), 3.6*s, .55)
def I_(f, g): return lambda p: np.maximum(f(p), g(p))
def bollard(W, F, s=1.): W.add(F, lathe([(.15, 0), (.13, .06), (.09, .10), (.08, .52)], 'shelldk', 10, smooth=40, ink=60), lathe([(.13, .52), (.15, .60), (.13, .70)], 'lampglow', 10, glow=1, smooth=60, ink=180).set(line=0), lathe([(.21, .70), (.20, .75), (.08, .84), (0, .85)], 'coral', 12, smooth=50, ink=60)); W.lamp(F, (0, 0, .95), 2.6, .5); W.glowat(F, (0, 0, .62), .42); W.ccyl(F, 0, 0, .15, 0, .84)
def reeds(W, F, s=1., n=7, seed=0):
    r = random.Random(seed); o = []
    for i in range(n): a = r.random()*TAU; R = r.uniform(.05, .34); h = r.uniform(.8, 1.5); b = V(R*math.cos(a), R*math.sin(a), -.35); t = b+V(.18*math.cos(a), .18*math.sin(a), h+.3); o.append(tube([b, (b+t)/2+V(0, 0, .05), t], .018, 'moss', 5, hull=.6, ink=180).set(line=0)); o.append(gball(.055, ('rust', 'coral')[i % 2], 7, 6, sq=(1, 1, 2.6), hull=.8).move(*(t+V(0, 0, .02))).set(line=0)) if i % 3 != 2 else None
    put(W, F, ([q for q in o if q is not None], []), s, .22, 1.3)
def boulder(W, F, s=1., seed=0):
    r = random.Random(seed); q = gball(.5, 'shelldk', 9, 6, sq=(1.25, 1, .72)); q.map(lambda p: p*(1+.10*np.sin(p[:, :1]*7+seed)+.07*np.sin(p[:, 1:2]*9+seed*2))); q.smooth = 24; q.ink = 40; W.add(F, q.rot('z', r.uniform(0, 360)).scale(s).move(0, 0, .12*s)); W.ccyl(F, 0, 0, .5*s, 0, .42*s)

# ------------------------------------------------------------------ the thoomp booth: parcel post, but for people
def booth(W, F, route, name='booth'):
    """step in, mind your ears. route: world points the tube follows from the top of the booth"""
    R = .78; h = 2.62; W.add(F, lathe([(1.22, 0), (1.22, .09), (1.08, .14), (1.02, .20), (.90, .21)], ['coraldk', 'chrome', 'coral', 'coral'], 28, smooth=30, ink=40), cyl(.80, .03, 'bone', 24, ink=60).move(0, 0, .20), torus(.62, .028, 'neonteal', 26, 6, glow=1, hull=.3).move(0, 0, .235).set(line=0))
    a = np.radians(np.linspace(-90+47, 270-47, 19)); arc_ = np.stack([np.cos(a)*R, np.sin(a)*R], 1); g = Soup(_q(np.array([np.column_stack([arc_, np.full(19, z)]) for z in (.22, h)]), close=False), 'glassblue', smooth=80, ink=180, line=0); W.bubble.append((F, g))
    for q in (arc_[0], arc_[-1]): W.add(F, tube([(q[0], q[1], .2), (q[0], q[1], h)], .045, 'chrome', 8, smooth=70, ink=180))
    W.add(F, lathe([(R+.02, h-.06), (R+.26, h), (R+.36, h+.18), (R+.30, h+.44), (R+.06, h+.62), (R-.02, h+.62)], ['chromedk', 'coral', 'coral', 'coral', 'chrome'], 28, smooth=36, ink=36, caps=(False, False)), cyl(R, .02, 'framedk', 24).move(0, 0, h+.02), cyl(.36, .03, 'lampglow', 16, glow=1, hull=0).move(0, 0, h-.01).set(line=0))
    for i in range(12): t = (i+.5)/12*TAU; W.add(F, gball(.055, 'bulbon' if i % 2 else 'neonpink', 7, 5, glow=1, hull=.7).move((R+.38)*math.cos(t), (R+.38)*math.sin(t), h+.20).set(line=0))
    b = np.radians(np.linspace(-90-62, -90+62, 13)); band = np.stack([np.cos(b)*(R+.40), np.sin(b)*(R+.40)], 1); fr = lambda z, o: np.column_stack([band*(1+o/(R+.4)), np.full(13, z)])
    W.add(F, Soup(np.concatenate([_q(np.array([fr(h+.50, .10), fr(h+1.10, .16)]), close=False), _q(np.array([fr(h+1.10, .16), fr(h+1.10, .02)]), close=False), _q(np.array([fr(h+.50, -.02), fr(h+.50, .10)]), close=False), _q(np.array([fr(h+1.10, .02), fr(h+.50, -.02)]), close=False)]), 'framedk', smooth=30, ink=60, hull=1.2))
    L = word('THOOMP', .36, 'neonamber', .026, .24)          # the word, wrapped round the brim
    for q in L: th = -math.pi/2+q.P[..., 0]/(R+.56); q.P = np.stack([np.cos(th)*(R+.585), np.sin(th)*(R+.585), q.P[..., 2]+h+.62], -1); W.add(F, q)
    W.lamp(F, (0, -.2, h-.35), 3.6, 1.1); W.lamp(F, (0, -1.6, h+.6), 4.2, .7); W.glowat(F, (0, -1.0, h+.8), 1.5, 'halo', '#ffc860'); W.glowat(F, (0, 0, h-.1), .8)
    c = F.pt(0, 0, h+.6); parcel_tube(W, [tuple(c), tuple(c+V(0, 0, 1.3))]+list(route), name, r=.60, every=3.4)
    for i in range(18):          # wall colliders with a doorway at the front
        t0, t1 = -90+47+i*(266/18), -90+47+(i+1)*(266/18); p = [(k*math.cos(math.radians(t)), k*math.sin(math.radians(t))) for k, t in ((R-.02, t0), (R+.10, t0), (R+.10, t1), (R-.02, t1))]; W.col(F, [p[1], p[2], p[3], p[0]], 0, h, 'low')
    W.ccyl(F, 0, 0, 1.12, 0, .20, 'low'); G = F.sub(-1.72, -.62, -14); W.add(G, cyl(.24, .05, 'chrome', 14, .20), cyl(.045, .92, 'chrome', 8).move(0, 0, .04), torus(.07, .022, 'coral', 12, 6).move(0, 0, .52)); W.ccyl(G, 0, 0, .22, 0, 1.35, 'low'); W.anchor('operator', G, (0, 0, .92)); W.anchor(name, F, (0, 0, .22)); W.anchor(name+'sign', F, (0, -.9, h+.75))

# ------------------------------------------------------------------ the Loop Line
def beam(W, L, seg=.9):
    """a hollow-looking rail bed on a closed loop of world points"""
    s = lambda w, z0, z1, b=.08: np.array([(-w/2, z0+b), (-w/2+b, z0), (w/2-b, z0), (w/2, z0+b), (w/2, z1-b), (w/2-b, z1), (-w/2+b, z1), (-w/2, z1-b)]); W.add(I, sweep(L, s(.78, -.72, 0), 'shell', closed=True, smooth=24, ink=40)); W.add(I, sweep(L, s(.86, -.44, -.28, .03), 'teal', closed=True, smooth=24, ink=180, hull=.6).set(line=0)); W.add(I, sweep(L, s(.20, -.02, .07, .03), 'chrome', closed=True, smooth=24, ink=180, hull=.4).set(line=0))
def pylon(W, x, y, z0, z, yaw=0):
    F = Frame(x, y, yaw, z0); H = z-z0-.72; W.add(F, loft([ring(rrect(.95, .95, .30, 4), -.1), ring(rrect(.80, .80, .30, 4), .22), ring(rrect(.50, .50, .22, 4), .55), ring(rrect(.40, .40, .18, 4), max(.7, H*.55)), ring(rrect(.46, .52, .18, 4), H-.75), ring(rrect(1.0, 1.25, .30, 4), H-.02), ring(rrect(1.0, 1.25, .30, 4), H+.06)], ['shelldk', 'shell', 'shell', 'shell', 'shell', 'teal'], smooth=30, ink=60)); W.ccyl(F, 0, 0, .36, 0, H)
def carbody(L=3.7, nose=0, tail=0, c='sun', c2='rail', open_=False):
    """one bead of the monorail, front towards -y, straddling a beam whose top is z = 0"""
    n = 16; ys = np.linspace(-L/2, L/2, 13); R = []; top = 1.02 if open_ else 1.95
    for y in ys:
        k = 1.; dz = 0
        if nose: t = np.clip((y+L/2)/(L*.55), 0, 1); k = (1-(1-t)**2.4)**.5*.94+.06; dz = (1-t)**1.6*.0
        if tail: t = np.clip((L/2-y)/(L*.42), 0, 1); k = (1-(1-t)**2.4)**.5*.94+.06
        e = 1-.035*(abs(y) > L/2-.12 and not (nose and y < 0) and not (tail and y > 0)); w = 1.92*(.35+.65*k)*e; z0 = -.62+.34*(1-k); z1 = .10+(top-.10)*(.22+.78*k); p = tvrect(w, (z1-z0), 6, 3.4)+V(0, (z0+z1)/2); R.append(np.column_stack([p[:, 0], np.full(len(p), y), p[:, 1]]))
    b = fix_out(loft(R, c, smooth=50, ink=60)); C = b.cen(); b.paint(c2, (C[:, 2] < .02) & (C[:, 2] > -.9)); b.paint('chrome', C[:, 2] < -.50); return b
def mono_nose():
    o = [carbody(4.0, nose=1)]; o += side_windows([(-.55, .62), (.42, .62), (1.32, .56)]); y0 = -2.0
    o += [front(at(rrect(1.22, .50, .24, 5), 0, 1.06), -1.60, -1.0, 'framedk', smooth=40, ink=60).rot('x', -24, (0, -1.3, 1.06)), front(at(rrect(1.08, .38, .18, 5), 0, 1.06), -1.63, -1.5, 'glassblue', smooth=40, ink=180, hull=0).rot('x', -24, (0, -1.3, 1.06)), gball(.17, 'lampglow', 12, 8, glow=1).move(0, -1.98, .34).set(line=0), torus(.20, .05, 'chrome', 16, 6).rot('x', 90).move(0, -1.93, .34).set(line=0)]
    o += [bevel(front(np.array([(1.30, 1.72), (2.02, 1.72), (2.18, 2.62), (1.96, 2.62)]), -.05, .05, 'coral'), .02).rot('z', 90)]+[tube(bez([(sx*.55, -1.86, .16), (sx*.86, -1.55, .20), (sx*.985, -.9, .22), (sx*.985, 1.9, .22)], 9), .045, 'chrome', 6, smooth=70, ink=180, hull=.6).set(line=0) for sx in (-1, 1)]; return o
def side_windows(W_, z=1.16, h=.62):
    o = []
    for y, w in W_:
        for sx in (-1, 1): p = rrect(w, h, .16, 3); q = [frame2(at(p*1.16, 0, z), at(p, 0, z), -.985, -.93, 'framedk', smooth=30), panel(at(p*1.03, 0, z), -.962, 'window', glow=1, ink=180)]; o += [u.rot('z', 90*sx).move(0, y, 0) for u in q]
    return o
def mono_mid():
    """the social carriage"""
    o = [carbody(3.7, open_=True), lathe([(.80, 1.0), (.88, 1.06), (.80, 1.12)], 'chrome', 26, smooth=40, ink=60).scale(1.02, 1.95, 1)]; o += [tube([(sx*.985, -1.7, .22), (sx*.985, 1.7, .22)], .045, 'chrome', 6, smooth=70, ink=180, hull=.6).set(line=0) for sx in (-1, 1)]; o += [front(at(circ(.24, 14), 0, .60), -.99, -.955, 'coral', ink=60).rot('z', 90*sx).move(0, y, 0) for sx in (-1, 1) for y in (-1.1, 0, 1.1)]; return o
def mono_glass(): return [lathe([(.80*math.cos(t), 1.06+1.04*math.sin(t)) for t in np.linspace(0, math.pi/2*.98, 9)], 'glassblue', 26, caps=(False, False), smooth=80, ink=180, line=0).scale(1.02, 1.95, 1)]
def mono_tail():
    """the open one, for people who enjoy weather"""
    b = carbody(3.9, tail=1, open_=True); o = [cut(b, bevel(box(1.42, 2.3, 2, 'framedk'), .15, 2).move(0, -.45, .34))]
    o += [bevel(box(1.34, .58, .30, 'coral'), .07, 2, smooth=40).move(0, .42, .34), bevel(box(1.34, .18, .62, 'coral'), .07, 2, smooth=40).rot('x', -8).move(0, .74, .50), torus(1, .045, 'chrome', 24, 6, ry=.045).scale(.76, 1.22, 1).move(0, -.45, 1.04).set(line=0)]; o += [tube([(sx*.985, -1.8, .22), (sx*.985, .7, .22), (sx*.80, 1.55, .20), (0, 1.90, .18)], .045, 'chrome', 6, smooth=70, ink=180, hull=.6).set(line=0) for sx in (-1, 1)]
    o += [gball(.10, 'neonpink', 10, 7, glow=1).move(sx*.42, 1.72, .40).set(line=0) for sx in (-1, 1)]+[tube([(0, 1.35, .9), (0, 1.42, 1.9)], .02, 'chrome', 5, hull=.6).set(line=0), Soup(np.array([[(0, 1.42, 1.90), (0, 2.00, 1.76), (0, 1.41, 1.58)], [(0, 1.42, 1.90), (0, 1.41, 1.58), (0, 2.00, 1.76)]]), 'coral', hull=.8)]; return o
SH, SR = 6.2, 3.05          # platform height and radius
def slide_path(n=66):
    """one lazy turn from the platform to the lawn, local to the tower"""
    P = []
    for t in np.linspace(0, 1, n): a = math.radians(-90-18-t*318); r = 4.15+.10*math.sin(t*math.pi); P.append((r*math.cos(a), r*math.sin(a), SH-.18-(SH-.72)*(t**1.04)))
    e, d = np.array(P[-1]), np.array(P[-1])-np.array(P[-3]); d[2] = 0; d /= np.linalg.norm(d); P += [tuple(e+d*k+V(0, -k*k*.055, -.02-.22*(1-math.exp(-k)))) for k in (.45, .9, 1.4, 1.9, 2.4)]; return np.array(P)
def helter(W, F):
    """Loop Line, all stations: up by lift, along by rail, down by whichever dignity you have left"""
    H = SH; R = 1.0
    W.add(F, cyl(1.5, .10, 'chrome', 28, 1.42, ink=40), cyl(1.32, .03, 'coral', 28, ink=60).move(0, 0, .10), *[lathe([(R+.04, z-.10), (R+.16, z-.05), (R+.16, z+.05), (R+.04, z+.10)], 'chrome', 24, caps=(False, False), smooth=40, ink=60) for z in (2.55, 4.1, H+2.6)])
    def wall(z0, z1, gap, face_): a = np.radians(np.linspace(face_+gap, face_+360-gap, 25)); p = np.stack([np.cos(a)*R, np.sin(a)*R], 1); W.bubble.append((F, Soup(_q(np.array([np.column_stack([p, np.full(25, z)]) for z in (z0, z1)]), close=gap == 0), 'glassblue', smooth=80, ink=180, line=0))); [W.add(F, tube([(q[0], q[1], z0), (q[0], q[1], z1)], .05, 'chrome', 8, smooth=70, ink=180)) for q in (p[0], p[-1]) if gap]
    wall(.1, 2.5, 46, -90); wall(2.5, H-.3, 0, -90); wall(H, H+2.6, 46, -90)
    for i in range(3): t = math.radians(30+i*120); d = V(math.cos(t), math.sin(t), 0); W.add(F, (lambda p: tube(p, .2, 'shell', 10, rs=np.interp(np.linspace(0, 1, len(p)), [0, .3, .65, 1], [.30, .19, .17, .30]), smooth=60, ink=180))(crom([d*2.35-V(0, 0, .1), d*2.0+V(0, 0, 1.6), d*1.75+V(0, 0, H*.6), d*2.3+V(0, 0, H-.55)], 5)), cyl(.46, .16, 'coral', 14, .40).move(*(d*2.35))); W.ccyl(F, d[0]*2.1, d[1]*2.1, .30, 0, H-.6)
    W.add(F, lathe([(1.08, H-.72), (2.0, H-.62), (2.85, H-.34), (SR+.12, H-.20), (SR+.12, H-.08), (SR, H)], ['shell2', 'shell2', 'coral', 'chrome', 'chrome'], 40, caps=(False, False), smooth=30, ink=36), plate(Point(0, 0).buffer(SR, 10).difference(Point(0, 0).buffer(R+.02, 8)), H-.02, H, 'deck', ink=60))
    for i in range(20): t = (i+.5)/20*TAU; W.add(F, gball(.07, 'bulbon' if i % 2 else 'neonamber', 7, 5, glow=1, hull=.7).move((SR+.14)*math.cos(t), (SR+.14)*math.sin(t), H-.14).set(line=0))
    gaps = lambda a: abs((a+90+18+8+180) % 360-180) < 17 or abs((a-90+180) % 360-180) < 23; run = []; A = np.arange(0, 361, 7.5)          # railing, with a gap for the slide and one for the train
    for a in A:
        p = (2.86*math.cos(math.radians(a)), 2.86*math.sin(math.radians(a)))
        if gaps(a):
            if len(run) > 1: W.add(F, *[tube([(q[0], q[1], H+z) for q in run], r, c, 7, smooth=70, ink=180) for z, r, c in ((1.0, .05, 'teal'), (.52, .03, 'teal'))])
            run = []
        else: run.append(p); a % 22.5 == 0 and W.add(F, cyl(.035, 1.0, 'tealdk', 6).move(p[0], p[1], H)); W.col(F, [(k*math.cos(math.radians(b)), k*math.sin(math.radians(b))) for k, b in ((2.8, a-3.8), (2.95, a-3.8), (2.95, a+3.8), (2.8, a+3.8))], H, H+1.05, 'low')
    if len(run) > 1: W.add(F, *[tube([(q[0], q[1], H+z) for q in run], r, c, 7, smooth=70, ink=180) for z, r, c in ((1.0, .05, 'teal'), (.52, .03, 'teal'))])
    # a parasol, because the sun might come up
    n = 16; q = lathe([(3.25, H+2.80), (2.1, H+3.18), (1.0, H+3.42), (.12, H+3.52)], 'sun', n*2, caps=(False, False), smooth=40, ink=180, line=0); c = q.cen(); k = np.floor((np.arctan2(c[:, 1], c[:, 0])/TAU*n) % n).astype(int); q.paint('bone', k % 2 == 1); u = q.copy().flip().move(0, 0, -.03).set(hull=0); u.c[:] = IDX['raildk']; W.add(F, q, u)
    for i in range(n): a0, a1 = i/n*TAU, (i+1)/n*TAU; t = np.linspace(0, 1, 6); p = np.array([(3.25*math.cos(a0+(a1-a0)*x), 3.25*math.sin(a0+(a1-a0)*x), H+2.80-.30*math.sin(math.pi*x)) for x in t]); v = p.copy(); v[:, 2] = H+2.80; T = np.concatenate([np.stack([v[:-1], p[:-1], p[1:]], 1), np.stack([v[:-1], p[1:], v[1:]], 1)]); W.add(F, Soup(T, 'bone' if i % 2 else 'sun', smooth=30, ink=180, line=.7, hull=.9), Soup(T[:, ::-1]*V(.995, .995, 1), 'raildk', smooth=30, ink=180, line=0, hull=0))
    W.add(F, cyl(.07, 1.0, 'chrome', 8).move(0, 0, H+3.45), cyl(.16, .10, 'coral', 10).move(0, 0, H+3.5)); W.anchor('stationatom', F, (0, 0, H+4.75))
    G = F.sub(0, -3.42, 0, H+3.02); W.add(G, bevel(front(at(rrect(3.5, .74, .37, 6), 0, .30), -.08, .08, 'framedk', smooth=40, ink=60), .03), *word('LOOP LINE', .36, 'neonteal', .030, .22, -.13), *[q.rot('z', 180) for q in word('LOOP LINE', .36, 'neonteal', .030, .22, -.13)]); [W.add(G, tube([(x, .05, .1), (x*.8, .9, .12)], .03, 'chrome', 5)) for x in (-1.2, 1.2)]; W.glowat(G, (0, -.3, .3), 1.7, 'halo', '#8ff0e0')
    # the slide: a half pipe with chrome lips on little braced feet
    P = slide_path(); a = np.linspace(-math.pi*1.02, .02*math.pi, 9); sec = np.concatenate([np.stack([np.cos(a)*.52, np.sin(a)*.40+.34], 1), np.stack([np.cos(a[::-1])*.45, np.sin(a[::-1])*.33+.34], 1)]); q = sweep(P, sec, 'coral', smooth=34, ink=180); W.add(F, q)
    T = np.gradient(P, axis=0); T /= np.linalg.norm(T, axis=1, keepdims=True); S_ = np.cross(T, V(0, 0, 1)); S_ /= np.linalg.norm(S_, axis=1, keepdims=True); [W.add(F, tube(P+S_*k*.485+V(0, 0, .35), .05, 'chrome', 7, smooth=70, ink=180, hull=.8).set(line=0)) for k in (-1, 1)]
    for i in range(5, len(P)-8, 7): p = P[i]; d = V(p[0], p[1], 0)/math.hypot(p[0], p[1]); p[2] > 1.1 and W.add(F, tube([p-V(0, 0, .02), (p[0], p[1], .0)], .055, 'chrome', 6, smooth=70, ink=180), cyl(.17, .06, 'coraldk', 10).move(p[0], p[1], 0)); p[2] > 1.1 and W.ccyl(F, p[0], p[1], .09, 0, p[2])
    for i in range(0, len(P)-3, 2):
        if P[i][2] < 2.2: k = P[min(i+2, len(P)-1)]; s = S_[i]*.52; W.col(F, [(P[i]+s)[:2], (k+s)[:2], (k-s)[:2], (P[i]-s)[:2]], P[i][2]-.1, P[i][2]+.38, 'low')
    [W.col(F, [(k*math.cos(t), k*math.sin(t)) for k, t in ((R+.02, i/16*TAU), (SR+.1, i/16*TAU), (SR+.1, (i+1)/16*TAU), (R+.02, (i+1)/16*TAU))], H-.4, H, 'deck') for i in range(16)]; W.slide = [g3(F.pt(*p)) for p in P]
    for i in range(16): t0, t1 = -90+46+i*16.75, -90+46+(i+1)*16.75; [W.col(F, [(k*math.cos(math.radians(t)), k*math.sin(math.radians(t))) for k, t in ((R+.0, t0), (R+.12, t0), (R+.12, t1), (R+.0, t1))], z0, z1, 'low') for z0, z1 in ((0, 2.5), (H, H+2.5))]
    W.anchor('lift', F, (0, 0, .13)); W.anchor('station', F, (0, 0, H)); W.anchor('slidetop', F, (P[0][0]*.80, P[0][1]*.80, H)); W.anchor('conductor', F, (1.95, .35, H), 60); W.lamp(F, (0, 0, H+2.3), 5, .9); W.lamp(F, (0, -1.9, 1.9), 4.6, .8); W.lamp(F, (0, -3, H-1), 5, .5); W.glowat(F, (0, 0, H+2.5), 1.2)

# ------------------------------------------------------------------ things that move about (see src/places/aurora.ts)
def liftpad(): return [cyl(.93, .10, 'chrome', 26, bev=.02).move(0, 0, -.10), cyl(.80, .012, 'bone', 24, ink=60), torus(.60, .025, 'neonteal', 24, 6, glow=1, hull=.3).move(0, 0, .012).set(line=0), cyl(.05, .95, 'chrome', 7).move(.62, .42, 0), gball(.09, 'neonpink', 9, 7, glow=1).move(.62, .42, 1.0).set(line=0)]
def pad(lotus=False):
    a = np.linspace(.22, TAU-.22, 26); p = np.concatenate([[(0.12, 0)], np.stack([np.cos(a), np.sin(a)], 1)*.86]); o = [plate(Polygon(p), -.07, 0, 'lily', side='lilydk', smooth=30, ink=60, bottom=True), plate(Polygon(p).buffer(-.10), 0, .012, 'lilylt', ink=180, line=.6, hull=0)]
    o += [tube([(.12*math.cos(t), .12*math.sin(t), .016), (.70*math.cos(t), .70*math.sin(t), .016)], .011, 'lily', 4, hull=0, ink=180).set(line=0) for t in np.linspace(.7, TAU-.7, 7)]
    if lotus: o += [q.move(-.38, .30, .02) for q in lotus_()]
    return o
def lotus_(): return [gball(1, 'petal' if i % 2 else 'petal3', 8, 6, sq=(.07, .035, .17)).rot('x', 38 if i % 2 else 14).move(0, -.10 if i % 2 else -.04, .10).rot('z', i*36).set(line=0) for i in range(10)]+[gball(.075, 'bulbon', 9, 7, glow=1).move(0, 0, .13).set(line=0)]
def lotus(): return [q.scale(1.7) for q in lotus_()]
def duck(c='mustard', ck='mustarddk', w='coral'):
    """tin, lithographed, 1954 or thereabouts"""
    o = [gball(1, c, 16, 10, sq=(.20, .29, .17)).move(0, .02, .14), gball(1, ck, 12, 7, sq=(.205, .295, .075)).move(0, .02, .085).set(hull=0), gball(.15, c, 14, 10).move(0, -.18, .40), lathe([(.13, 0), (.10, .08), (.11, .12)], c, 12, smooth=60, ink=180).rot('x', 18).move(0, -.12, .22), front(np.array([(-.02, 0), (.20, .16), (.13, .20), (-.10, .10)]), -.03, .03, ck).rot('z', 90).move(0, .16, .18)]
    o += [gball(1, 'coral' if c != 'coral' else 'mustard', 10, 6, sq=(.075, .10, .028)).move(0, -.345, .385), gball(1, 'coraldk' if c != 'coral' else 'mustarddk', 10, 6, sq=(.06, .08, .022)).move(0, -.33, .355)]+[q for s in (-1, 1) for q in (cyl(.052, .02, 'tooth', 12).rot('y', 90).move(s*.125-.01, -.225, .435), cyl(.026, .03, 'black', 9, hull=0).rot('y', 90).move(s*.135-.015, -.235, .435))]
    o += [torus(.202, .010, 'chromedk', 20, 4, hull=0).scale(1, 1.44, 1).move(0, .02, .145), cyl(.035, .06, 'chrome', 8).move(0, .10, .29)]; return [q.set(line=0) for q in o]
def duckwing(c='aqua'): return [bevel(front(np.array([(-.13, .02), (.02, -.05), (.17, .03), (.12, .09), (-.05, .10)]), -.012, .012, c, ink=60), .006).rot('z', 90)]+[cyl(.012, .034, 'chrome', 6, hull=0).rot('y', 90).move(-.017, y, .04).set(line=0) for y in (-.04, .06)]
def duckkey(): return [cyl(.014, .13, 'chrome', 6).set(line=0), *[torus(.052, .017, 'chrome', 12, 6).rot('x', 90).move(s*.058, 0, .17).set(line=0) for s in (-1, 1)]]
def flycan():
    """a watering can that got tired of waiting"""
    o = [lathe([(.24, 0), (.27, .03), (.24, .30), (.20, .38), (.15, .40)], ['coraldk', 'coral', 'coral', 'chrome'], 18, smooth=50, ink=180), tube([(0, -.22, .10), (0, -.42, .22), (0, -.52, .42)], .035, 'coral', 8, smooth=60, ink=180), lathe([(.035, 0), (.10, .07), (.09, .09), (0, .10)], 'chrome', 12, smooth=40, ink=180).rot('x', 28).move(0, -.52, .42), torus(.14, .022, 'chrome', 16, 6, arc=.62).rot('x', 90).rot('z', 90).move(0, .24, .22), cyl(.02, .20, 'chrome', 6).move(0, 0, .40)]
    return [q.set(line=0) for q in o+eyelamp(.06, -.075, -.25, .20)+eyelamp(.06, .075, -.25, .20)]
def flyprop(): return [gball(.04, 'mustard', 8, 6).set(line=0)]+[gball(1, 'aqua', 14, 6, sq=(.19, .05, .012)).rot('x', 14*s).move(s*.20, 0, 0).set(line=0) for s in (-1, 1)]
def trimmer():
    """barber to hedges"""
    return [q.set(line=0) for q in [lathe([(.10, -.10), (.34, -.03), (.38, .02), (.32, .07), (.18, .11)], ['chromedk', 'chrome', 'mint', 'mint'], 22, smooth=50, ink=180), lathe([(.17*math.cos(t), .10+.17*math.sin(t)) for t in np.linspace(0, math.pi/2*.97, 6)], 'bone', 16, caps=(False, False), smooth=60, ink=180), torus(.25, .018, 'neonteal', 22, 5, glow=1, hull=.3).move(0, 0, -.05), cyl(.012, .16, 'chrome', 5).move(0, .05, .26), gball(.035, 'neonpink', 8, 6, glow=1).move(0, .05, .44)]+eyelamp(.045, -.06, -.155, .17, 'neonamber')+eyelamp(.045, .06, -.155, .17, 'neonamber')]
def blade(): return [q.set(line=0) for q in (bevel(front(np.array([(-.025, 0), (.03, 0), (.045, -.34), (.0, -.42), (-.03, -.30)])[::-1], -.01, .01, 'chromelt', ink=60), .004), gball(.03, 'coral', 7, 5))]
def rider(k, c): return [q.scale(.78) for q in resident(k, c)]
def bernard_top():
    """what grows on you if you hold still"""
    w = World(); F = I; umbrella(w, F.sub(.25, .35, 20, .10), .62, 5, 'lily', lamps=True); w.add(F, *[gball(1, ('moss', 'mosslt', 'lily')[i % 3], 10, 6, sq=(r, r*.9, r*.38)).move(x, y, z).set(line=0) for i, (x, y, z, r) in enumerate(((-.75, .25, .02, .42), (.8, -.25, .0, .36), (-.2, .85, .0, .46), (.95, .6, -.08, .34), (-.55, -.45, .04, .30)))])
    for i, (x, y) in enumerate(((-.8, -.1), (.55, -.62), (.6, .95), (-.45, .7))): daisy(w, F.sub(x, y, i*70, .1), .9, seed=i)
    mushroom(w, F.sub(-.95, .55, 0, -.02), .55, 'coral', seed=2)
    P = F.sub(-.28, -.72, 12, -.02); w.add(P, cyl(.03, .62, 'wood', 6), bevel(box(.24, .34, .18, 'coral'), .03).move(0, 0, .60), box(.012, .10, .10, 'mustard', hull=.6).move(.13, .05, .72), box(.12, .01, .03, 'framedk', hull=0, line=0).move(0, -.175, .70)); return w
STUFF = dict(liftpad=liftpad, pad=pad, padlotus=lambda: pad(True), lotus=lotus, duck0=duck, duck1=lambda: duck('coral', 'coraldk'), duck2=lambda: duck('aqua', 'aquadk'), duckwing0=duckwing, duckwing1=lambda: duckwing('mustard'), duckwing2=lambda: duckwing('petal'), duckkey=duckkey, flycan=flycan, flyprop=flyprop, trimmer=trimmer, blade=blade, mononose=mono_nose, monoglass=mono_glass, monomid=mono_mid, monotail=mono_tail, rider0=lambda: rider(0, 'coral'), rider1=lambda: rider(1, 'aqua'), rider2=lambda: rider(2, 'plumlt'), rider3=lambda: rider(1, 'leaf'), atom=atom)

if __name__ == '__main__':
    import os; OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'public', 'assets'); g = GLB(); only = sys.argv[1:]
    def one(n, f):
        if only and n not in only: return
        W = World(); W.glass = []; W.tubes = {}; f(W); W.static.add(*W.win.parts); W.static.build(1.6); g.add(n, W.static); print(n, len(W.static.P), 'tris', len(W.static.L), 'lines')
    for k in range(5): one('unit%d' % k, lambda W: (unit(W, I, k, 1, k, ('doorred', 'doorteal', 'dooryellow', 'doorred', 'doorpurple')[k])))
    one('umb', lambda W: umbrella(W, I, 1., 1, 'lily')); one('umb2', lambda W: umbrella(W, I, 1., 2, 'leaf', 4.0)); one('trail', lambda W: trail(W, Frame(0, 0, 0, 1.6), 3, 1.2, 3)); one('booth', lambda W: booth(W, I, [(0, 0, 6.5), (.6, .5, 8), (3, 1, 9)])); one('bern', lambda W: W.static.parts.extend(bernard_top().static.parts)); one('helter', lambda W: helter(W, I)); one('bits', lambda W: (bollard(W, Frame(-1.2, 0)), reeds(W, Frame(0, 0)), boulder(W, Frame(1.3, 0)), W.add(Frame(2.6, 0), *lotus())))
    for n, f in STUFF.items(): one(n, lambda W: W.add(I, *flat(f())))
    g.save(OUT+'/_garden.glb')
