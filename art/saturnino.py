"""Saturnino's. The kitchen lamp of the whole neighbourhood: an enamel shade the size of a street, hung from the top of the dome over the Parade, with a
round restaurant inside it. Two halves:
  outside(W)  the shade, the bowl, the glass, the letters that go round, the corkscrew lift and the chain nobody may pull. Goes in the town's own file (world.py).
  inside      this file run by itself: saturnino.glb and saturnino.json. What stands still is 'town_*', the ceiling is 'room_1' (you can see that from the street), and
              everything that goes round with the floor is one node, 'ring', built at angle nought.   python art/saturnino.py [--fast | --draft]
Everything is measured from the middle of the dining-room floor."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from bake import *
from homely import *
from flora import leaf
from props import Dome
from shapely.ops import unary_union
from kit import _quads as _q, tess
import garden
from garden import LETTERS

C0, ZF = V(5.6, 9.8), 15.6; S = Frame(C0[0], C0[1], 0, ZF)
R0, R1 = 7.80, 11.72                       # the floor that turns: from here, to here
RG, RT, ZS, ZT = 11.98, 12.46, .42, 3.20   # the glass leans out: at the sill, at the top
KIT = (.40, 2.60); LIFT = (-.50, -5.90); GZ = .12-ZF            # the kitchen's middle; the lift; the street
SLOTS = 14; PITCH = 360/SLOTS; RB = 9.88
LETTERS.update({"'": [[(.05, 1), (.0, .72)]], '1': [[(.10, .78), (.31, 1), (.31, 0)]], '2': [[(.04, .80), (.18, .98), (.44, .98), (.58, .80), (.54, .58), (.02, 0), (.62, 0)]], '3': [[(.04, .94), (.56, .94), (.28, .58), (.52, .50), (.58, .24), (.42, .03), (.16, .02), (.02, .16)]], '4': [[(.46, 0), (.46, 1), (.02, .28), (.64, .28)]], '5': [[(.56, .98), (.08, .98), (.05, .56), (.36, .60), (.58, .40), (.54, .12), (.32, 0), (.04, .10)]], '6': [[(.50, .98), (.14, .62), (.03, .26), (.20, .02), (.44, .02), (.59, .24), (.44, .48), (.16, .46)]], '7': [[(.02, .98), (.62, .98), (.22, 0)]], '8': [[(.31, .54), (.08, .74), (.20, .98), (.42, .98), (.54, .74), (.31, .54), (.04, .26), (.18, .02), (.44, .02), (.58, .26), (.31, .54)]], '9': [[(.10, .02), (.48, .36), (.59, .72), (.42, .98), (.18, .98), (.03, .76), (.18, .54), (.46, .56)]]})
pol = lambda r, a, z=0.: (r*math.cos(math.radians(a)), r*math.sin(math.radians(a)), z)
def out(F, r, a, z=0.): x, y, z = pol(r, a, z); return F.sub(x, y, a+90, z)         # standing there with its back to the middle
def into_(F, r, a, z=0.): x, y, z = pol(r, a, z); return F.sub(x, y, a-90, z)       # and facing it
def arcp(r, a0, a1, n, z=0.): a = np.radians(np.linspace(a0, a1, n)); return np.column_stack([r*np.cos(a), r*np.sin(a), np.full(n, float(z))])
def rail(r, a0, a1, z, t, c, n=None, m=6, **k): return tube(arcp(r, a0, a1, n or max(3, int(abs(a1-a0)/8)+1), z), t, c, m, **{'smooth': 60, 'ink': 180, **k})
def curb(r, sec, a0, a1, z, c, n=None, **k):
    """a moulding that follows a circle. The section is (outwards, upwards)"""
    closed = abs(a1-a0) >= 359.9; n = n or max(3, int(abs(a1-a0)/7.5)+1); return sweep(arcp(r, a0, a1, n+1, z)[:-1] if closed else arcp(r, a0, a1, n, z), np.asarray(sec, float), c, closed=closed, **{'smooth': 40, 'ink': 46, **k})
box2 = lambda w, h, b=.02: np.array([(-w/2+b, 0), (w/2-b, 0), (w/2, b), (w/2, h-b), (w/2-b, h), (-w/2+b, h), (-w/2, h-b), (-w/2, b)])
def strokes(s, h, c, r, gap=.30, y=0., glow=1, n=5, **k):
    """lettering out of bent tube, middle at x = 0, foot at z = 0, read from -y"""
    w = [max(p[0] for st in LETTERS[q] for p in st) if q != ' ' else .4 for q in s]; x = -(sum(w)+gap*(len(s)-1))/2; o = []
    for i, q in enumerate(s):
        if q != ' ': o += [tube([((x+p[0])*h, y, p[1]*h) for p in st], r, c, n, smooth=70, ink=180, glow=glow, **k).set(line=0) for st in LETTERS[q]]
        x += w[i]+gap
    return o
# ------------------------------------------------------------------ the lamp everybody eats under
def gored(prof, n=18, sub=5, c='satred', d=.045, flip=False, ph=0., **k):
    """a shade in gores, like an umbrella or a pumpkin: each one bellies out between its ribs. prof: (radius, height, how much belly)"""
    a = np.arange(n*sub)/(n*sub)*TAU+math.radians(ph); b = np.sin(np.pi*((np.arange(n*sub) % sub)/sub))**.75
    s = loft([np.column_stack([r*(1+d*q*b)*np.cos(a), r*(1+d*q*b)*np.sin(a), np.full(len(a), float(z))]) for r, z, q in prof], c, (False, False), **{'smooth': 20, 'ink': 26, **k}); return s.flip() if flip else s
def lampion(R=.36, c='satred', cord=0., on=True, n=10):
    """the building, small. There is one over every table and one on top of the salt"""
    p = [(R, 0, .3), (R*1.05, R*.10, 1), (R*.99, R*.34, 1), (R*.78, R*.62, 1), (R*.46, R*.84, .8), (R*.22, R*.95, .2), (R*.17, R*1.10, 0), (R*.10, R*1.18, 0)]
    q = [gored(p, n, 3, c, .055, line=.8), lathe([(R*.93, R*.02), (R*.86, R*.20)], 'satcream', 20, caps=(False, False), ink=180, line=0, hull=0).flip(), panel(circ(R*.90, 18), 0, 'satglow' if on else 'satcream', ink=180, glow=1 if on else 0, line=0, hull=0).rot('x', 90).move(0, 0, R*.09), torus(R*1.0, R*.05, 'satcream', 20, 5, ink=180).set(line=0), cyl(R*.10, R*.18, 'satbrass', 8).move(0, 0, R*1.14)]
    if cord: q.append(cyl(.014, cord, 'sattealdk', 5, hull=.7).move(0, 0, R*1.3))
    return Grp(q)
def pizzaface(R=.8, c='satcream', ring_=True, both=False):
    """the sign over the sign: tonight's pizza, with a ring round it. Faces -y"""
    ci = circ(R, 26); o = [front(ci, -.07, .07, 'crustdk', smooth=30, ink=40), frame2(ci, ci*.89, -.12, -.06, 'crust', smooth=30, ink=40), front(ci*.90, -.09, -.05, 'cheese', ink=180, glow=.6, line=0, hull=0)]
    for x, z, r in ((-.05, .60, .15), (.44, .38, .14), (-.46, .34, .14), (.08, .10, .16), (.60, -.14, .12), (-.34, -.14, .15), (-.66, -.06, .10), (.24, -.42, .15), (-.18, -.58, .13), (.55, -.52, .09), (-.56, -.48, .11)): o.append(front(at(circ(r*R, 11), x*R, z*R), -.115, -.08, 'pep', smooth=30, ink=60, line=.7, hull=.4))
    if ring_: k = 34; a = circ(R*1.62, k); b = circ(R*1.24, k); o.append(frame2(a, b, -.035, .035, c, back=True, smooth=30, ink=40).scale(1, 1, 1).rot('x', 90-19).rot('y', -17))
    return Grp(o)
# ------------------------------------------------------------------ outside
SHADE = [(12.98, 3.06, .35), (13.05, 3.5, .8), (12.75, 4.7, 1), (11.9, 6.2, 1), (10.4, 7.9, 1), (8.2, 9.5, 1), (5.4, 10.7, .8), (2.9, 11.3, .4), (1.7, 11.5, .1)]; TOP = 2.6
CEIL = [(12.60, 3.22, .2), (12.40, 3.75, .7), (11.7, 4.95, 1), (10.4, 6.35, 1), (8.4, 7.65, 1), (5.9, 8.65, .9), (3.4, 9.25, .5), (1.5, 9.50, .1), (.55, 9.54, 0)]
BOWL = [(4.26, -2.70), (4.44, -2.80), (4.66, -2.72), (4.74, -2.50), (7.2, -2.12), (9.4, -1.56), (11.2, -.86), (12.30, -.26), (12.62, .02), (12.70, .20), (12.52, .40), (11.9, .42)]
def under(r):
    p = sorted(BOWL[3:10]); return float(np.interp(r, [a for a, _ in p], [b for _, b in p]))
def glasswall(F, r, z0, z1, a0, a1, n): a = np.radians(np.linspace(a0, a1, n)); p = np.column_stack([r*np.cos(a), r*np.sin(a)]); return Soup(_q([ring(p, z0), ring(p, z1)], False), 'satglass' if 'satglass' in IDX else 'sky')
def outside(W):
    n = 90; W.add(S, gored(SHADE, sub=6), curb(12.98, [(-.16, -.05), (.10, -.10), (.20, .02), (.16, .16), (.0, .22), (-.16, .16)], 0, 360, 3.02, 'satcream', 90), lathe([(1.86, 8.75+TOP), (1.94, 8.95+TOP), (1.60, 9.19+TOP), (1.2, 9.35+TOP), (1.05, 9.95+TOP), (.62, 10.35+TOP), (.30, 10.55+TOP)], ['sattealdk', 'sattealdk', 'satteal', 'satteal', 'satbrass', 'satteal'], 24, smooth=30, ink=30))
    # --- the bowl it sits in: stone, with a hole in it for the lift
    lx, ly = LIFT; q = lathe(BOWL, ['satbrass', 'satbrass', 'satteal', 'satstonelt', 'satstonelt', 'satstone', 'satred', 'satred', 'satteal', 'satcream', 'satcream'], 96, caps=(False, False), smooth=24, ink=30); c = q.cen(); far = np.hypot(c[:, 0]-lx, c[:, 1]-ly); hole = (far < 1.32) & (c[:, 2] < -1.0)
    P, (col,) = tess(q.P[~hole], [np.repeat(q.c[~hole][:, None, None], 3, 1).astype(float)], 1.2); c = P.mean(1); keep = ~((np.hypot(c[:, 0]-lx, c[:, 1]-ly) < 1.25) & (c[:, 2] < -1.)); b = Soup(P[keep], col[keep, 0, 0].round().astype(int), smooth=24, ink=30); W.add(S, b)
    for a in range(0, 360, 20): W.line(S, [pol(r, a+10, z-.012) for r, z in BOWL[3:9]], .8)
    for r in (7.2, 9.4): W.line(S, arcp(r, 0, 360, 73, under(r)-.012), .7)
    W.add(S, gball(1, 'satglow', 40, 9, sq=(4.24, 4.24, 1.15), glow=1, hull=.8).move(0, 0, -2.72).set(line=0), *[tube(np.array([pol(4.24*math.cos(t), a, -2.72-1.15*math.sin(t)-.02) for t in np.linspace(0, math.pi/2, 9)]), .045, 'satbrass', 5, smooth=60, ink=180) for a in range(0, 360, 60)], lathe([(.02, -4.02), (.30, -4.00), (.42, -3.86), (.40, -3.80)], 'satbrass', 16, smooth=40)); W.lamp(S, (0, 0, -4.7), 23, 2.9); W.glowat(S, (0, 0, -3.6), 5.4)
    for i in range(8):
        a = i*45+22.5; r = 8.3; z = under(r); W.add(out(S, r, a, z-.02), cyl(.44, .10, 'sattealdk', 16, .50).move(0, 0, -.08), cyl(.36, .03, 'satglow', 16, glow=1).move(0, 0, -.10).set(line=0)); W.lamp(S, pol(r+.2, a, z-.6), 17, .95); W.glowat(S, pol(r, a, z-.2), .9)
    for i in range(60): a = i*6+3; W.add(S, gball(.075, 'bulbon', 7, 5, glow=1, hull=.5).move(*pol(12.74, a, .10)).set(line=0)); i % 2 or W.glowat(S, pol(12.80, a, .10), .30, c='#ffd070')
    for a, w in ((36, 1.2), (128, .9), (214, 1.3), (318, .9)): F = out(S, 6.2, a, under(6.2)-.02); W.add(F, *[x.rot('x', 90-9).move(0, .02, -.03) for x in flat((front(crect(-w/2, w/2, -.45, .45, .14), -.05, .06, 'satstonelt', ink=34), front(crect(-w/2+.16, w/2-.16, -.29, .29, .10), -.08, -.03, 'satstonedk', ink=34, hull=.4), box(w*.4, .05, .05, 'satbrass', hull=.5).move(0, -.09, -.22)))])
        # --- glass, and what holds it
    lean = lambda f: (RG+(RT-RG)*f, ZS+(ZT-ZS)*f)
    for i in range(36):
        big = i % 2 == 0; a = i*10.; d = .10; p0, p1 = pol(RG+d, a, ZS-.12), pol(RT+d, a, ZT+.10); W.add(S, sweep([p0, p1], rrect(.21, .38, .05, 1) if big else rrect(.075, .14, .02, 1), 'sattealdk', up=pol(1, a), smooth=20, ink=34 if big else 60, line=1. if big else .7))
        P = np.array([pol(RG, a, ZS), pol(RG, a+10, ZS), pol(RT, a+10, ZT), pol(RT, a, ZT)]); u = (P[1]-P[0]); u /= np.linalg.norm(u); m = P.mean(0); v = np.cross(np.cross(u, P[3]-P[0]), u); v /= np.linalg.norm(v); Q = np.stack([(P-m)@u, (P-m)@v], 1); T = [[0, 1, 2], [0, 2, 3]]; h = np.ptp(Q, axis=0)/2
        W.panes.append((S(P[T].reshape(-1, 3)).reshape(-1, 3, 3), Q[T], W.nwin, h, 0)); W.nwin += 1; W.clear = getattr(W, 'clear', [W.nwin-1, 0]); W.clear[1] = W.nwin
    W.add(S, curb(RG+.08, box2(.26, .16, .03), 0, 360, ZS-.10, 'sattealdk', 72), curb(RT+.06, box2(.30, .20, .03), 0, 360, ZT-.06, 'sattealdk', 72), curb(lean(.80)[0]+.05, box2(.06, .07, .01), 0, 360, lean(.80)[1], 'sattealdk', 72, ink=180, line=.5))
    # --- hung up by its cord
    top = 32.05-ZF; W.add(S, cyl(.21, top-10.3-TOP, 'gasketdk', 10).move(0, 0, 10.3+TOP), *[torus(.25, .07, 'satbrass', 12, 5).move(0, 0, z) for z in (13.6, 15.0)], lathe([(.34, top-.9), (.95, top-.35), (1.05, top)], 'sattealdk', 18, smooth=30), lathe([(.4, 14.1), (.85, 14.2), (.85, 14.32), (.35, 14.42)], 'sattealdk', 16, smooth=20))
    for i in range(6): a = i*60+20; W.add(S, tube([pol(.78, a, 14.24), pol(8.4, a, 9.44)], .045, 'satbrass', 6, smooth=60, ink=180), torus(.22, .06, 'satbrass', 12, 5).rot('y', 40).rot('z', a).move(*pol(8.4, a, 9.42)))
    W.add(S, gball(.14, 'screenpink', 8, 6, glow=1).move(.68, 0, 14.48).set(line=0)); W.glowat(S, (.68, 0, 14.48), .7, c='#ff7a6a')
    # --- the name, which goes round the other way
    for i in range(9): W.add(out(S, 13.05, i*40+6, 3.18), box(.16, .50, .10, 'sattealdk').move(0, -.12, -.02), cyl(.11, .10, 'satbrass', 10).rot('x', 90).move(0, -.30, .20))
    L = [curb(13.46, box2(.13, .16, .02), 0, 360, 3.40, 'sattealdk', 90, ink=60), curb(13.46, box2(.13, .10, .02), 0, 360, 4.98, 'sattealdk', 90, ink=60, line=.7)]; nm = "SATURNINO'S"; h = 1.34; gap = .34; w = [max(p[0] for st in LETTERS[k] for p in st) for k in nm]
    for k in range(4):
        x = -(sum(w)+gap*(len(nm)-1))/2; mid = k*90-90
        for i, ch in enumerate(nm):
            a = mid+math.degrees((x+w[i]/2)*h/13.5); x += w[i]+gap; F = out(I, 13.50, a, 3.60)
            for st in LETTERS[ch]: p = [((q[0]-w[i]/2)*h, 0, q[1]*h) for q in st]; L += [Soup(F(t.P.reshape(-1, 3)).reshape(-1, 3, 3), t.c, t.smooth, t.ink, glow=t.glow, line=t.line, hull=t.hull) for t in (tube(np.array(p)+V(0, .07, 0), .155, 'sattealdk', 6, smooth=70, ink=180), tube(np.array(p)-V(0, .05, 0), .088, 'satglow', 6, smooth=70, ink=180, glow=1, hull=0).set(line=0))]
        F = out(I, 13.50, mid+45, 4.32); L += [Soup(F(t.P.reshape(-1, 3)).reshape(-1, 3, 3), t.c, t.smooth, t.ink, glow=t.glow, line=t.line, hull=t.hull) for t in pizzaface(.70)]
        for da in (-33.5, 33.5, 39.5, 50.5): L.append(tube([pol(13.46, mid+da, 3.5), pol(13.46, mid+da, 5.0)], .05, 'sattealdk', 5, ink=180))
    W.node('satsign', S, *L); [W.lamp(S, pol(13.9, a, 4.3), 5.5, .8) for a in range(0, 360, 30)]
    lift(W); chain(W)
def bends(L, k=.35):
    """a bent tube can only take so tight a corner. Anything sharper is two tubes"""
    o = []
    for st in L:
        q = [st[0]]
        for i in range(1, len(st)-1):
            a, b = np.array(st[i])-st[i-1], np.array(st[i+1])-st[i]; q.append(st[i])
            if a@b < k*np.linalg.norm(a)*np.linalg.norm(b): o.append(q); q = [st[i]]
        o.append(q+[st[-1]])
    return o
def tubewall(W, F, z0, z1, door, hw):
    n = 9; st = (360-2*hw)/n; q = lambda a, b: [pol(1.02, a)[:2], pol(1.16, a)[:2], pol(1.16, b)[:2], pol(1.02, b)[:2]]
    for i in range(n): W.col(F, q(door+hw+i*st, door+hw+(i+1)*st), z0, z1, 'satlift')
    W.col(F, q(door-hw, door+hw), z0, z1, 'gatesat')
def lift(W):
    """the corkscrew: a cabin like a bean tin, which turns a quarter round on its way up because of how the thread goes"""
    F = S.sub(LIFT[0], LIFT[1]); z0, z1 = GZ, under(math.hypot(*LIFT)); r = 1.10; tin = lambda *q: W.add(F, *q); zt = z0+2.50
    tin(cyl(1.46, .10, 'satstone', 28, bev=.02).move(0, 0, z0-.02), cyl(1.26, .07, 'satteal', 28).move(0, 0, z0+.06), lathe([(r+.03, z1-.55), (r+.13, z1-.50), (r+.40, z1+.02), (r+.62, z1+.16)], ['satteal', 'sattealdk', 'sattealdk'], 28, caps=(False, False), smooth=24, ink=30))
    door = -180.; hw = 33.                     # the way in faces the road
    W.bubble += [(F, glasswall(F, r, z0+.12, zt, door+hw, door+360-hw, 24)), (F, glasswall(F, r, zt, z1-.4, 0, 360, 28))]
    for z in (zt+.02, zt+4.0, zt+7.6): tin(torus(r+.02, .045, 'satteal', 28, 5).move(0, 0, z)) if z < z1-.6 else None
    for a in (door-hw, door+hw): tin(sweep([pol(r, a, z0+.12), pol(r, a, zt)], rrect(.13, .15, .03, 1), 'sattealdk', up=pol(1, a), ink=34))
    for a in (-90, 0, 90): tin(tube([pol(r, a, z0+.12), pol(r, a, z1-.4)], .026, 'sattealdk', 5, ink=180))
    # the thread it goes up, red and cream like the thing outside a barber's
    n = 100; t = np.linspace(0, 1, n); a = np.radians(door+48+t*(360*2.75)); H = z0+.4+t*(z1-z0-1.1)
    for c, dz in (('satred', 0.), ('satcream', .22)): W.add(F, Soup(_q([np.column_stack([(r-.05)*np.cos(a), (r-.05)*np.sin(a), H+dz]), np.column_stack([(r-.05)*np.cos(a), (r-.05)*np.sin(a), H+dz+.20])], False), c, smooth=60, ink=180, hull=0, line=0), Soup(_q([np.column_stack([(r-.06)*np.cos(a), (r-.06)*np.sin(a), H+dz]), np.column_stack([(r-.06)*np.cos(a), (r-.06)*np.sin(a), H+dz+.20])], False)[:, ::-1], c, smooth=60, ink=180, hull=0, line=0))
    # a porch, a lamp and which way is up
    D = F.sub(r*-1.0, 0, -90, z0); W.add(D, frame2(crect(-.86, .86, 0, 2.86, .30), crect(-.60, .60, 0, 2.34, .22), -.16, .16, 'satteal', back=True, ink=34), front(crect(-1.02, 1.02, 2.70, 3.42, .20), -.22, .20, 'satred', ink=34), *[x.move(-.36, 0, 2.86) for x in strokes('UP', .40, 'satglow', .036, y=-.26, hull=0)], front(np.array([(.18, 2.94), (.62, 2.94), (.40, 3.28)]), -.27, -.21, 'satglow', glow=1, ink=180, hull=.5)); W.lamp(D, (0, -.8, 2.5), 5., .9); W.glowat(D, (0, -.3, 3.05), .8)
    [W.add(D.sub(sx*1.05, -.30), *lampion(.17).move(0, 0, 2.02), tube([(0, 0, 2.24), (0, 0, 2.42), (-sx*.05, .16, 2.52), (-sx*.12, .34, 2.52)], .016, 'sattealdk', 5)) for sx in (-1, 1)]; [W.lamp(D, (sx*1.05, -.35, 1.85), 3.0, .5) for sx in (-1, 1)]
    P = F.sub(-2.02, 1.55, -78, z0); W.add(P, cyl(.16, .05, 'sattealdk', 12), cyl(.030, 1.15, 'satbrass', 6).move(0, 0, .04), front(crect(-.34, .34, 0, .52, .08), -.03, .02, 'satstonelt', ink=34).rot('x', -14).move(0, 0, 1.12), *[front(at(circ(.062, 12), 0, z), -.065, -.03, c, glow=1, ink=60).rot('x', -14).move(0, 0, 1.12) for z, c in ((.40, 'satglow'), (.25, 'neonamber'), (.10, 'satredlt'))]); W.ccyl(P, 0, 0, .13, 0, 1.6, 'low'); W.anchor('satbutton', P, (0, 0, 1.3))
    # the cabin itself: floor, roof, a rail to hold and a window all round
    q = [cyl(.98, .10, 'satteal', 26, bev=.02), cyl(.90, .015, 'satred', 24).move(0, 0, .10), lathe([(.99, 2.26), (1.01, 2.34), (.90, 2.50), (.50, 2.64), (.16, 2.70)], 'satred', 26, smooth=30), lathe([(.10, 2.27), (.97, 2.27)], 'satcream', 26, caps=(False, False), ink=180).flip().set(line=0), cyl(.34, .03, 'satglow', 16, glow=1).move(0, 0, 2.235).set(line=0), rail(.90, -52, 232, .95, .026, 'satbrass'), *[tube([pol(.93, a, .10), pol(.93, a, 2.28)], .024, 'sattealdk', 5, ink=180) for a in (-52, 18, 90, 162, 232)], *[tube([pol(.93, a, .95), pol(.90, a, .95)], .02, 'satbrass', 4) for a in (18, 90, 162)]]
    W.node('satlift', F.sub(0, 0, 0, z0), *q, pivot=(0, 0, 0)); W.lamp(F, (0, 0, z0+2.0), 3.6, .5)
    tubewall(W, F, z0, z0+3.2, door, hw); W.ccyl(F, 0, 0, r+.05, z0+3.2, z1+1.9, 'satlift'); W.anchor('satlift', F, (0, 0, z0+.12)); W.anchor('satdoor', D, (0, -.55, 0))
def chain(W):
    """every lamp has one"""
    x, y = -1.85, -4.62; z1 = under(math.hypot(x, y)); z0 = GZ+1.52; n = int((z1-z0)/.075); rs = np.where(np.arange(n) % 2 == 0, .034, .011); W.node('satchain', S.sub(x, y, 0, z1), tube(np.column_stack([np.zeros(n), np.zeros(n), np.linspace(0, z0-z1, n)]), .03, 'satbrass', 5, rs=rs, smooth=60, ink=180, hull=.7).set(line=0), lathe([(.018, -.02), (.05, -.05), (.052, -.10), (.105, -.20), (.115, -.28), (.07, -.40), (.02, -.43)][::-1], 'satred', 12, smooth=40).move(0, 0, z0-z1), torus(.055, .014, 'satbrass', 10, 4).move(0, 0, z0-z1-.10), pivot=(0, 0, 0))
    W.add(S, lathe([(.30, z1+.10), (.24, z1-.08), (.06, z1-.16)][::-1], 'satbrass', 14, smooth=30)); W.anchor('satchain', S, (x, y, GZ))
    N = S.sub(x-.02, y-.62, 14, GZ); W.add(N, cyl(.11, .04, 'sattealdk', 10), cyl(.022, 1.0, 'satbrass', 6).move(0, 0, .02), front(crect(-.27, .27, 0, .36, .05), -.02, .02, 'satcream', ink=34).rot('x', -12).move(0, 0, .98), *[box(w, .008, .035, c, hull=0, line=0).rot('x', -12).move(0, -.03-.0, 1.03+z) for z, w, c in ((.20, .40, 'satred'), (.12, .34, 'sattealdk'), (.05, .22, 'sattealdk'))]); W.ccyl(N, 0, 0, .10, 0, 1.3, 'low'); W.anchor('satnotice', N, (0, 0, 1.1))

# ------------------------------------------------------------------ inside: what stands still
def leaves_(n=9, s=1., c=('mosslt', 'moss'), seed=0, up=.5):
    """something with a great deal of leaf, in a pot"""
    r = random.Random(seed); o = []; w = np.array([.02, .045, .085, .12, .135, .125, .09, .045, .006])
    for i in range(n):
        a = i/n*TAU*1.62+r.uniform(-.2, .2); k = r.uniform(.85, 1.12); u = up+.5*((i*7) % n)/n; l = (1.05-.55*u)*k; h = (.45+.75*u)*k; q = leaf(bez([(0, 0, 0), (math.cos(a)*l*.25, math.sin(a)*l*.25, h*.9), (math.cos(a)*l, math.sin(a)*l, h*.72)], 9), w*k*(1.15 if n < 9 else 1.), *c, fold=.22)
        for x in q: x.P = x.P*s; x.sway = lambda p, s=s: np.clip((p[:, 2])/(s*2.4), 0, .35); o.append(x)
    return o
def bigpot(W, F, r=.46, h=.78, s=1., seed=0, c='satstone', band='satteal', kind=('mosslt', 'moss'), n=9, col=True):
    W.add(F, lathe([(r*.80, 0), (r*.84, .05), (r*.98, h*.62), (r, h*.66), (r, h-.05), (r*.96, h), (r*.80, h), (r*.78, h-.06)], [c, c, band, c, c, c, 'soil'], 20, smooth=26, ink=34)); q = [x.move(0, 0, h-.08) for x in leaves_(n, s, kind, seed)]
    for x in q: x.sway = lambda p, z0=float(x.P[..., 2].min()): np.clip((p[:, 2]-ZF*0-h)/2.6, 0, .30) if False else np.zeros(len(p))
    W.add(F, *q); col and W.ccyl(F, 0, 0, r, 0, h, 'low')
def picturelamp(W, F, w): W.add(F, box(w, .07, .05, 'satbrass').move(0, -.12, 0), box(w-.06, .05, .015, 'satglow', glow=1).move(0, -.12, -.012).set(line=0))
def core(W):
    K = S.sub(*KIT); disc = Point(0, 0).buffer(R0-.07, 60); hole = Point(*LIFT).buffer(1.02, 24); fl = disc.difference(hole)
    W.add(S, plate(fl, -.12, 0, 'satfloor', side='satstonedk', ink=180, line=0, hull=0), plate(Point(0, 0).buffer(R0-.16, 60).difference(Point(0, 0).buffer(R0-.44, 60)).difference(hole), 0, .006, 'satteal', ink=40, line=.8, hull=0), curb(R0-.04, box2(.09, .02, .004), 0, 360, .0, 'satbrass', 96, ink=180, hull=0))
    # the way in: two pale paths that part round the kitchen, edged in teal, the way the lane is
    way = unary_union([LineString(np.array([pol(5.6, a) for a in np.linspace(-92, -92+s*150, 26)])).buffer(1.02) for s in (-1, 1)]).difference(Point(*KIT).buffer(3.5)).intersection(Point(0, 0).buffer(R0-.52, 60)).difference(hole); W.add(S, plate(way.buffer(.09).intersection(Point(0, 0).buffer(R0-.46, 60)).difference(way).difference(hole), 0, .007, 'satteallt', ink=60, line=.6, hull=0), plate(way, 0, .004, 'satstonelt', ink=180, line=0, hull=0))
    for a in np.arange(-180, 180, 12.):
        l = LineString([pol(3.45, a)[:2], pol(12, a)[:2]]); g = LineString([(x+KIT[0], y+KIT[1]) for x, y in l.coords]).intersection(Point(0, 0).buffer(R0-.46, 60)).difference(hole)
        for q in (g.geoms if hasattr(g, 'geoms') else [g]): q.length > .1 and W.line(S, [(*p, .010) for p in q.coords], .55)
    # --- the lift comes up through the floor
    F = S.sub(*LIFT); r = 1.10; up_ = 90.; hw = 33.; W.add(F, lathe([(r+.02, -2.2), (r+.02, .02)], 'satstone', 28, caps=(False, False), ink=180).flip(), curb(r+.10, box2(.22, .09, .02), up_+hw, up_+360-hw, 0, 'satteal', 30), lathe([(r+.05, 2.62), (r+.20, 2.68), (r+.20, 2.84), (r-.1, 3.10), (.5, 3.32), (.12, 3.40)], ['sattealdk', 'sattealdk', 'satred', 'satred', 'satred'], 28, smooth=26, ink=34), lathe([(.02, 2.64), (r+.06, 2.64)], 'satcream', 28, caps=(False, False), ink=180).flip().set(line=0), gball(.13, 'satbrass', 10, 7).move(0, 0, 3.46))
    W.bubble.append((F, glasswall(F, r, .08, 2.62, up_+hw, up_+360-hw, 24))); [W.add(F, sweep([pol(r, a, 0), pol(r, a, 2.64)], rrect(.13, .15, .03, 1), 'sattealdk', up=pol(1, a), ink=34)) for a in (up_-hw, up_+hw)]; [W.add(F, tube([pol(r, a, .08), pol(r, a, 2.64)], .024, 'sattealdk', 5, ink=180)) for a in (180, 270, 360)]
    for i in range(7): a = up_+hw+18+i*42.; W.add(F, box(.30, .05, .12, 'satglow', glow=1).move(0, 0, 0).rot('z', a+90).move(*pol(r+.20, a, 2.70)).set(line=0)) if i < 6 else None
    W.lamp(F, (0, 0, 2.2), 3.4, .6); tubewall(W, F, 0, 3.3, up_, hw); W.anchor('sattop', F.sub(0, 0, 180), (0, -r-.45, 0))
    kitchen_(W, K); host(W); wait_(W); kids(W); [hang(W, *p) for p in ((-5.35, -2.5, 2.72, .46), (-6.0, 1.6, 3.05, .40), (-4.7, 5.0, 2.80, .42), (5.7, 2.2, 3.05, .40), (5.0, 5.3, 2.80, .42), (6.0, -2.4, 2.72, .44), (.35, -2.75, 3.10, .50), (-3.1, -5.7, 2.95, .42), (3.3, -4.9, 3.05, .46))]
def ceil_at(r): p = sorted((a, b) for a, b, _ in CEIL); return float(np.interp(r, [a for a, _ in p], [b for _, b in p]))
def hang(W, x, y, z, R):
    c = ceil_at(math.hypot(x, y)); W.static.grp = 1; W.add(S.sub(x, y, 0, z), *lampion(R, cord=c-z-R*1.3), lathe([(.10, c-z-.06), (.16, c-z+.02)], 'satbrass', 10)); W.static.grp = 0; W.lamp(S, (x, y, z-.18), 6.2, 1.05); W.glowat(S, (x, y, z), R*2.4)
def kitchen_(W, K):
    """a stage with an oven on it. Everybody can see in, which was the idea, and hear, which wasn't"""
    G0, G1 = 205., 221.; full = lambda r, sec, z, c, **k: curb(r, sec, G1, G0+360, z, c, 44, **k)
    W.add(K, plate(Point(0, 0).buffer(3.06, 40), 0, .10, 'satfloordk', ink=180, line=0, hull=0), full(3.12, box2(.36, .14, .02), 0, 'sattealdk'), full(3.12, box2(.30, .86, .01), .12, 'satstone'), full(3.13, box2(.34, .13, .02), .80, 'satteal', ink=34), full(3.10, box2(.70, .07, .025), .98, 'satcream', ink=34)); [W.line(K, [pol(3.275, a, .14), pol(3.275, a, .80)], .6) for a in range(-130, 200, 15)]
    W.ccyl(K, 0, 0, 3.32, 0, 1.05, 'low'); W.ccyl(K, 0, 0, 1.28, 0, 2.7)
    g = into_(K, 3.12, (G0+G1)/2); W.node('satgate', g, bevel(box(.80, .07, .62, 'satteal'), .02).move(0, 0, .30), pivot=(-.42, 0, 0)); W.anchor('satgate', g, (0, 0, 0))
    # the oven, which is older than the street and is not to be spoken to before four
    W.add(K, lathe([(1.24, .08), (1.28, .16), (1.28, .74), (1.36, .78), (1.36, .88), (1.24, .92), (1.20, 1.26), (1.02, 1.66), (.70, 1.98), (.46, 2.10), (.44, 2.74)], ['satstonedk', 'satstone', 'satteal', 'satteal', 'satteal', 'satstone', 'satstonelt', 'satstone', 'satstonedk', 'satstonedk'], 26, smooth=22, ink=30)); [W.line(K, [pol(r, a, z) for r, z in ((1.245, .94), (1.205, 1.26), (1.025, 1.66), (.705, 1.98))], .55) for a in range(0, 360, 30) if a not in (90, 270)]
    arch = np.array([(-.46, .92), (.46, .92), (.46, 1.18), (.38, 1.40), (.20, 1.54), (0, 1.58), (-.20, 1.54), (-.38, 1.40), (-.46, 1.18)])
    for a in (-90, 90): F = out(K, 0, a); W.add(F, frame2((arch-V(0, 1.2))*V(1.30, 1.25)+V(0, 1.22), arch, -1.36, -.98, 'satbrass', back=True, ink=34), front(arch, -1.24, -.9, 'ink', ink=180, hull=0), front((arch-V(0, .92))*V(.90, .62)+V(0, .93), -1.26, -1.2, 'ovenhot', glow=1, ink=180, hull=0).set(line=0), front((arch-V(0, .92))*V(.58, .36)+V(0, .93), -1.28, -1.2, 'satglow', glow=1, ink=180, hull=0).set(line=0), box(1.3, .34, .06, 'satcream').move(0, -1.38, .86)); W.lamp(F, (0, -1.75, 1.35), 4.4, 1.25); W.glowat(F, (0, -1.4, 1.2), .9, c='#ffab50')
    # over the counter: a hood with a floor on top of it
    W.add(K, plate(Point(0, 0).buffer(3.93, 36).difference(Point(0, 0).buffer(.40, 12)), 2.69, 2.72, 'satcream', side='satcream', bottom=True, ink=180, line=0, hull=0), curb(3.93, [(-.06, -.08), (.05, -.08), (.11, -.02), (.11, .25), (.04, .30), (-.06, .30)], 0, 360, 2.70, 'satteal', 60), plate(Point(0, 0).buffer(3.90, 40).difference(Point(0, 0).buffer(2.1, 30)), 2.86, 2.95, 'satfloor2', ink=180, line=0, hull=0), curb(3.42, box2(.05, .05, .01), 0, 360, 2.62, 'sattealdk', 48, ink=180, line=.5))
    for i in range(10): a = -90+18+i*36; F = out(K, 3.0, a, 2.68); W.add(F, front(crect(-.42, .42, -.15, .15, .07), -.03, .0, 'satglow', glow=1, ink=180, hull=0).rot('x', 90).move(0, 0, .0).set(line=.8)); i % 2 or W.lamp(K, pol(2.7, a, 2.35), 4.6, .85)
    for a in (-142, -38, 24, 90, 203): W.add(K, tube([pol(3.02, a, 1.04), pol(3.02, a, 2.72)], .055, 'sattealdk', 8, ink=180), torus(.075, .022, 'satbrass', 10, 4).move(*pol(3.02, a, 1.06)))
    # the pass: where things wait to be carried, under a row of small hot lamps
    W.add(K, curb(3.02, box2(.30, .045, .012), -136, -72, 1.40, 'satcream', 14), *[tube([pol(3.02, a, 1.04), pol(3.02, a, 1.41)], .02, 'satbrass', 5, ink=180) for a in (-134, -112, -96, -74)])
    for a in (-131, -118, -105, -76): W.add(K.sub(*pol(3.14, a)[:2], 0, 1.92), *lampion(.17, 'satbrass', .56, n=8)); W.lamp(K, pol(3.2, a, 1.80), 2.2, .55); W.glowat(K, pol(3.14, a, 1.92), .42, c='#ffb060')
    W.anchor('satbell', K, pol(3.18, -100, 1.05)); W.add(K.sub(*pol(3.18, -100)[:2], 0, 1.05), cyl(.075, .02, 'sattealdk', 12), gball(1, 'satbrass', 12, 6, sq=(.065, .065, .05)).move(0, 0, .02), cyl(.010, .03, 'satbrass', 6).move(0, 0, .065))
    # pans, sieves and ladles on a hoop, at the height of the one person who can't reach them
    for i, a in enumerate(range(-160, 200, 30)):
        p = pol(2.35, a, 2.66); k = i % 4; W.add(K.sub(p[0], p[1], a, 0), tube([(0, 0, 2.70), (0, 0, 2.46)], .008, 'satbrass', 4, ink=180), *([cyl(.15, .05, 'metaldk', 12).rot('x', 90).move(0, 0, 2.18), box(.03, .02, .16, 'wood').move(0, 0, 2.31)] if k == 0 else [lathe([(.02, 0), (.10, .03), (.14, .10), (.13, .10)], 'chrome', 12, caps=(True, False), smooth=40).rot('x', 90).move(0, 0, 2.24), box(.02, .02, .14, 'chrome').move(0, 0, 2.32)] if k == 1 else [cyl(.10, .14, 'coral', 12, .11).move(0, 0, 2.20), torus(.10, .010, 'chrome', 12, 4).rot('x', 90).move(0, 0, 2.36)] if k == 2 else [gball(1, 'chrome', 9, 6, sq=(.05, .05, .04)).move(0, 0, 2.05), cyl(.010, .34, 'chrome', 5).move(0, 0, 2.08)]))
    W.add(K, rail(2.35, 0, 360, 2.67, .016, 'satbrass', 41, 5))
    # work going on, all round the inside of the counter
    for a, c in ((-12, 'dough'), (4, 'dough'), (114, 'pep'), (48, 'leek'), (38, 'cheese'), (60, 'tooth')): W.add(K.sub(*pol(2.92, a)[:2], a, 1.05), lathe([(.08, 0), (.13, .09), (.12, .09), (.07, .02)], 'satcream', 12, smooth=40), gball(1, c, 9, 6, sq=(.10, .10, .055)).move(0, 0, .07).set(line=0))
    W.add(K.sub(*pol(2.92, 24)[:2], 24, 1.05), *[cyl(.24, .03, 'metal', 14).move(0, 0, .042*i) for i in range(6)], ); W.add(K.sub(*pol(2.90, -26)[:2], -26, 1.05), box(.42, .62, .03, 'wood'), cyl(.045, .46, 'woodlt' if 'woodlt' in IDX else 'sattable', 8).rot('x', 90).move(.06, .23, .075), gball(1, 'dough', 12, 6, sq=(.15, .15, .05)).move(-.08, 0, .06).set(line=0))
    for i in range(3): W.add(K.sub(*pol(2.92, 78+i*11)[:2], 78+i*11, 1.05), cyl(.055, .22, ('petal', 'neonamber', 'lime')[i], 10, .05), cyl(.03, .06, 'chrome', 8).move(0, 0, .22), box(.10, .02, .02, 'chrome').move(-.05, 0, .27))
    # the dome on top, with the moon-pizza on it, back and front
    W.add(K, lathe([(2.22, 2.93), (2.24, 3.16), (2.19, 3.55), (2.06, 4.05), (1.84, 4.55), (1.50, 5.02), (1.06, 5.36), (.62, 5.54), (.52, 5.60)], ['sattealdk', 'satstone', 'satstone', 'satteal', 'satstonelt', 'satstone', 'satteal', 'satteal'], 36, smooth=22, ink=30)); [W.line(K, [pol(r+.008, a, z) for r, z in ((2.24, 3.16), (2.19, 3.55), (2.06, 4.05), (1.84, 4.55), (1.50, 5.02), (1.06, 5.36))], .8) for a in range(0, 360, 30)]
    for a in (-90, 90): W.add(out(K, 0, a), *pizzaface(.70).rot('x', -16).move(0, -2.02, 4.72), tube([(0, -1.2, 4.6), (0, -1.95, 4.7)], .07, 'sattealdk', 6)); W.lamp(out(K, 0, a), (0, -3.0, 4.2), 3.6, .7)
    for a in (-40, 0, 40, 140, 180, 220): F = out(K, 2.18, a, 3.52); W.add(F, frame2(circ(.24, 14), circ(.17, 14), -.06, .10, 'satbrass', smooth=30), panel(circ(.18, 14), -.02, 'ovenhot', glow=1, ink=180, hull=0))
    c = V(-KIT[0], -KIT[1]); W.add(K, tube(crom([(0, 0, 5.3), (0, 0, 5.75), (c[0]*.06, c[1]*.06, 6.45), (c[0]*.42, c[1]*.42, 7.35), (c[0]*.86, c[1]*.86, 7.75), (c[0], c[1], 8.4), (c[0], c[1], 9.7)], 5), .38, 'satteal', 12, smooth=40, ink=60), *[torus(.41, .06, 'satbrass', 16, 5).rot('x', x_).move(*p) for p, x_ in (((0, 0, 5.72), 0), ((c[0]*.42, c[1]*.42, 7.35), 58), ((c[0], c[1], 8.6), 0))])
    # the belt: they come out of a hatch at the back, ride round the dome in full view of everybody who is still waiting, and go down the chute
    T = lambda q: q.rot('x', TILT).move(0, 0, BZ); W.add(K, *[T(q) for q in (plate(Point(0, 0).buffer(3.02, 40).difference(Point(0, 0).buffer(2.50, 36)), -.05, .0, 'sattealdk', bottom=True, ink=60), curb(3.05, box2(.07, .13, .015), 0, 360, -.08, 'satbrass', 56, ink=180), curb(2.47, box2(.05, .10, .012), 0, 360, -.07, 'satteal', 50, ink=180))]); [W.line(K, T(Soup(np.array([[pol(2.52, a, .006), pol(3.0, a, .006), pol(3.0, a, .006)]]))).P[0][:2], .5) for a in range(0, 360, 9)]
    for a in range(0, 360, 45): z = BZ+math.sin(math.radians(a))*2.5*math.sin(math.radians(TILT)); W.add(K, tube([pol(2.1, a, z-.34), pol(2.56, a, z-.10)], .045, 'sattealdk', 5, ink=180))
    W.add(out(K, 0, CH), sweep([(0, -2.86, 3.30), (0, -3.12, 3.12), (0, -3.24, 2.70), (0, -3.20, 1.80), (0, -3.06, 1.50)], np.array([(-.27, .0), (.27, .0), (.27, .12), (.23, .12), (.23, .03), (-.23, .03), (-.23, .12), (-.27, .12)]), 'satred', up=(0, -1, .2), smooth=30, ink=40), front(crect(-.34, .34, 2.72, 3.02, .06), -3.42, -3.24, 'satteal', ink=40)); W.anchor('satbelt', K, (0, 0, BZ), tilt=TILT, r=2.76); W.anchor('satchute', out(K, 0, CH), (0, -3.02, 1.10))
    for a, t in ((-90, 'TONIGHT PIZZA'), (180, 'TOMORROW PIZZA'), (90, 'YESTERDAY PIZZA'), (0, 'SOUP')):
        w = [max(p[0] for st in LETTERS[q] for p in st) if q != ' ' else .55 for q in t]; h = .185; x = -(sum(w)+.42*(len(t)-1))/2
        for i, q in enumerate(t):
            F = out(K, 4.05, a+math.degrees((x+w[i]/2)*h/4.05), 2.735); q != ' ' and W.add(F, *[tube([((p[0]-w[i]/2)*h, 0, p[1]*h) for p in st], .0165, 'satglow', 4, smooth=70, ink=180, glow=1, hull=0).set(line=0) for st in bends(LETTERS[q])]); x += w[i]+.42
    # upstairs: a rail, somebody's children, and two ways down, one of them quick
    gaps = ((38, 60),); post = [a for a in range(0, 360, 12) if not any(g0+1 < a < g1-1 for g0, g1 in gaps)]
    for a0, a1 in ((60, 398),): W.add(K, rail(3.86, a0, a1, 3.66, .036, 'satbrass'), rail(3.86, a0, a1, 3.12, .018, 'sattealdk', m=5)); [W.col(K, [pol(3.78, a)[:2], pol(3.98, a)[:2], pol(3.98, a+st)[:2], pol(3.78, a+st)[:2]], 2.95, 3.70, 'low') for st in [(a1-a0)/max(1, round((a1-a0)/18))] for a in np.arange(a0, a1-.01, st)]
    [W.add(K, tube([pol(3.86, a, 2.95), pol(3.86, a, 3.66)], .022, 'sattealdk', 5, ink=180)) for a in post+[38, 60]]
    for a in range(0, 360, 20): W.col(K, [pol(2.0, a)[:2], pol(3.98, a)[:2], pol(3.98, a+20)[:2], pol(2.0, a+20)[:2]], 2.68, 2.95, 'low')
    W.ccyl(K, 0, 0, 2.24, 2.95, 5.6); L = into_(K, 4.32, 54.5); W.add(L, *[tube([(x, .10, 0), (x, -.30, 3.05), (x, -.36, 3.62), (x, -.52, 3.70)], .026, 'satbrass', 6, ink=180) for x in (-.21, .21)], *[tube([(-.21, .10-.40*z/3.05, z), (.21, .10-.40*z/3.05, z)], .020, 'satbrass', 5, ink=180) for z in np.arange(.28, 3.0, .27)]); W.anchor('satladder', L, (0, .34, 0)); W.anchor('satladdertop', L, (0, -.95, 2.95)); W.anchor('satslide', K, (3.30*math.cos(math.radians(47)), 3.30*math.sin(math.radians(47)), 2.95))
    a = np.radians(np.linspace(48, -50, 30)); t = np.linspace(0, 1, 30); r_ = np.interp(t, [0, .10, .25, 1], [3.55, 4.05, 4.50, 4.46]); z = np.interp(t, [0, .06, .9, 1], [2.99, 2.95, .34, .26]); P = np.column_stack([r_*np.cos(a), r_*np.sin(a), z]); sec = np.array([(-.36, .24), (-.30, .24), (-.27, .05), (-.16, .0), (.16, .0), (.27, .05), (.30, .24), (.36, .24), (.33, .0), (.18, -.07), (-.18, -.07), (-.33, .0)]); W.add(K, sweep(P, sec, 'satred', smooth=34, ink=44)); W.slide = [g3(K.pt(*p)) for p in P[1:]]
    for i in (8, 14, 20): p = P[i]; W.add(K, tube([(p[0], p[1], 0), (p[0], p[1], p[2]-.06)], .045, 'sattealdk', 6, ink=180), cyl(.14, .03, 'sattealdk', 10).move(p[0], p[1], 0)); W.ccyl(K, p[0], p[1], .10, 0, p[2], 'low')
    for i in range(6, 29, 2): p, q = P[i], P[min(i+2, 29)]; e = V(q[1]-p[1], p[0]-q[0]); e = e/np.linalg.norm(e)*.36; W.col(K, [p[:2]-e, p[:2]+e, q[:2]+e, q[:2]-e], max(0, min(p[2], q[2])-.12), max(p[2], q[2])+.20, 'low')
    e = P[-1]; W.add(K.sub(e[0]-.35, e[1]-.62, -50), plate(Polygon(rrect(1.3, 1.15, .28, 4)), 0, .05, 'satseatlt' if 'satseatlt' in IDX else 'satteallt', ink=40), plate(Polygon(rrect(.95, .8, .2, 4)), .05, .055, 'satcream', ink=60, hull=0, line=.6))
    # stools, and the drinks, which play a tune whether you wanted one or not
    W.stools = []
    for i in range(8): a = 62+i*13.2; F = into_(K, 3.88, a); W.add(F, *stool_()); W.ccyl(F, 0, 0, .20, 0, .66, 'low'); W.stools.append(dict(p=g3(F.pt(0, 0, .70)), yaw=round(math.radians(F.dir()), 4)))
    fizz(W, out(K, 3.30, 186)); W.anchor('kitchen', K); W.anchor('nino_', K, pol(2.25, -96, .10), 0)
TILT, BZ, CH = 10.5, 3.74, -60
def stool_(): return Grp([lathe([(.20, 0), (.19, .04), (.05, .08), (.04, .60)], 'satbrass', 12, smooth=40, ink=60), torus(.13, .014, 'satbrass', 12, 4).move(0, 0, .24), cyl(.215, .11, 'satred', 14, bev=.035, smooth=30).move(0, 0, .60)])
def fizz(W, F):
    """an organ, if you like. Nine flavours, nine notes. Milk is a low F"""
    W.add(F, bevel(box(2.3, .52, 1.02, 'satteal'), .05).move(0, -.12, 0), box(2.38, .60, .06, 'satcream').move(0, -.12, 1.02), bevel(box(2.3, .30, .62, 'satstone'), .04).move(0, .0, 1.08), front(crect(-1.0, 1.0, 1.16, 1.36, .05), -.20, -.14, 'satcream', ink=34)); W.cbox(F, 0, -.12, 2.36, .60, 0, 1.70, 'low')
    for i in range(9):
        x = -1.0+i*.25; h = .62+.62*math.sin(math.pi*(i+.5)/9)**1.4+(.10 if i % 2 else 0); c = ('coral', 'neonamber', 'lime', 'aqua', 'sky', 'petal3', 'petal', 'foam', 'mustard')[i]
        W.add(F, cyl(.092, h, c, 12, glow=.35).move(x, 0, 1.72).set(line=0), torus(.095, .016, 'satbrass', 12, 5).move(x, 0, 1.74), torus(.095, .016, 'satbrass', 12, 5).move(x, 0, 1.72+h), lathe([(.05, 0), (.06, .10), (.12, .22), (.135, .24)], 'satbrass', 12, caps=(True, False), smooth=40).move(x, 0, 1.72+h), tube([(x, -.18, 1.48), (x, -.34, 1.50), (x, -.36, 1.40)], .018, 'satbrass', 5, ink=180), bevel(box(.10, .09, .035, 'satcream' if i % 2 == 0 else 'sattealdk'), .01).move(x, -.24, 1.20))
    W.lamp(F, (0, -.9, 1.7), 3.2, .5); W.anchor('fizz', F, (0, -.80, 0)); W.anchor('fizztaps', F, (0, -.36, 1.36))
    # round the back, where somebody who works here can get at it: happy, thinking, and one that bites
    W.add(F, box(1.02, .19, .022, 'chrome', ink=40).move(-.56, .345, 1.05), front(crect(-1.02, -.10, 1.40, 1.64, .05), .148, .175, 'satcream', ink=34))
    for i, c in enumerate(('petal2', 'satteallt', 'lime')):
        x = -.86+i*.30; W.add(F, tube([(x, .14, 1.52), (x, .29, 1.545), (x, .345, 1.50), (x, .345, 1.405)], .024, 'satbrass', 7, ink=120), cyl(.034, .03, 'satbrass', 9).move(x, .345, 1.385), tube([(x, .24, 1.55), (x, .25, 1.70)], .012, 'satbrass', 5, ink=180), gball(1, c, 11, 7, sq=(.045, .045, .058)).move(x, .252, 1.74)); W.anchor(f'sattap{i}', F, (x, .345, 1.072))
def host(W):
    """Ms. Ledger's. The book has everybody in it, going back to before there were tables"""
    F = S.sub(-2.75, -3.75, 58); W.add(F, plate(Polygon(rrect(.86, .60, .14, 3)), 0, .08, 'sattealdk', ink=40), stack_box(.62, .40, .08, 1.02), bevel(box(.80, .52, .05, 'satcream'), .015).rot('x', 13).move(0, 0, 1.05), box(.50, .32, .04, 'paper').rot('x', 13).move(0, -.02, 1.10), front(at(circ(.17, 16), 0, .60), -.225, -.19, 'satbrass', ink=60), *pizzaface(.13, ring_=False).move(0, -.16, .60), tube(bez([(.30, .12, 1.08), (.40, .16, 1.62), (.24, .06, 1.84), (.10, -.04, 1.74)], 9), .014, 'satbrass', 5, ink=180), *lampion(.12, n=8).move(.10, -.04, 1.58)); W.lamp(F, (.1, -.1, 1.5), 2.6, .5); W.add(F, bevel(box(.72, .52, .20, 'sattealdk'), .02).move(0, .66, 0), box(.64, .44, .012, 'satred', hull=0).move(0, .66, .20)); W.cbox(F, 0, .66, .72, .52, 0, .21, 'low'); W.cbox(F, 0, 0, .84, .56, 0, 1.15, 'low'); W.line(F, [(0, -.17, 1.105), (0, .13, 1.175)], .7); W.anchor('host', F, (0, .62, 0), 0); W.anchor('hostfront', F, (0, -1.0, 0))
def stack_box(w, d, z0, z1): return loft([ring(rrect(w+2*o, d+2*o, .10, 3), z) for o, z in ((.03, z0), (0, z0+.10), (0, z1-.12), (.05, z1))], ['satstonedk', 'satstone', 'satteal'], smooth=24, ink=34)
def wait_(W):
    """round, so that nobody waiting has to look at anybody else who is"""
    F = S.sub(3.35, -4.95); W.add(F, lathe([(.86, 0), (.86, .14), (1.02, .16), (1.05, .30), (1.04, .42), (.98, .47), (.62, .48)], ['satreddk', 'satreddk', 'satseat', 'satseat', 'satseat', 'satseat'], 30, smooth=40, ink=60), lathe([(.62, .46), (.60, .92), (.56, 1.0), (.48, 1.02), (.46, .92)], ['satred', 'satred', 'satred', 'soil'], 26, smooth=40, ink=60)); [W.line(F, [pol(.63, a, .485), pol(1.0, a, .475), pol(1.055, a, .36), pol(1.03, a, .17)], .55) for a in range(0, 360, 30)]
    W.add(F, *[x.move(0, 0, .90) for x in leaves_(13, 1.45, ('mosslt', 'moss'), 4, .55)]); W.ccyl(F, 0, 0, 1.05, 0, .48, 'low'); W.ccyl(F, 0, 0, .62, 0, 1.02, 'low'); W.anchor('pouf', F); W.pouf = [dict(p=g3(F.pt(*pol(.86, a, .48))), yaw=round(math.radians(F.dir()+a+90), 4)) for a in (-160, -112, -64, 20, 68, 116)]
def kids(W):
    F = S.sub(5.35, -1.15, -30); W.add(F, cyl(.56, .05, 'satcream', 22, bev=.015).move(0, 0, .44), lathe([(.24, 0), (.22, .04), (.07, .10), (.07, .44)], 'satteal', 14, smooth=40), *[box(.24, .32, .006, c, hull=0, line=.6).rot('z', a).move(x, y, .492) for x, y, a, c in ((-.22, -.16, 20, 'paper'), (.20, .10, -35, 'paper'), (-.10, .26, 80, 'sky'))], *[cyl(.011, .10, c, 5, hull=.5).rot('x', 90).rot('z', a).move(x, y, .505) for x, y, a, c in ((.05, -.10, 30, 'coral'), (.02, .06, 100, 'lime'), (-.34, .10, 60, 'petal'), (.30, -.18, 10, 'mustard'))]); W.ccyl(F, 0, 0, .56, 0, .5, 'low')
    W.small = []
    for a in (-120, -20, 95): G = into_(F, .92, a); W.add(G, cyl(.17, .24, ('satred', 'mustard', 'aqua')[int(a) % 3], 12, .15, bev=.02)); W.ccyl(G, 0, 0, .17, 0, .24, 'low'); W.small.append(dict(p=g3(G.pt(0, 0, .25)), yaw=round(math.radians(G.dir()), 4)))
    B = S.sub(6.55, -2.75, 140); W.add(B, front(crect(-.55, .55, .32, 1.24, .08), -.02, .03, 'satteal', ink=34), front(crect(-.47, .47, .40, 1.16, .05), -.035, -.01, 'menu', ink=180, hull=0), *[tube([(x, .02, 1.2), (x+s*.12, .06, 0)], .024, 'wood', 5) for x, s in ((-.42, -1), (.42, 1))], tube([(0, .05, 1.2), (0, .42, 0)], .022, 'wood', 5)); W.cbox(B, 0, .15, 1.1, .4, 0, 1.2, 'low'); W.anchor('chalk_', B, (0, -.05, .78))
    for q in (tube(circ(.13, 14)@np.array([[1, 0], [0, 1]])@np.array([[1, 0, 0], [0, 0, 1]])+V(-.18, -.045, .84), .010, 'satcream', 4), tube([(-.18, -.045, .71), (-.18, -.045, .50)], .010, 'satcream', 4), tube([(-.30, -.045, .62), (-.06, -.045, .62)], .010, 'satcream', 4), tube(circ(.10, 12)@np.array([[1, 0, 0], [0, 0, 1]])+V(.20, -.045, .70), .010, 'mustard', 4), tube([(.04, -.045, .66), (.36, -.045, .75)], .010, 'coral', 4)): W.add(B, q.set(line=0, hull=0, ink=180))
def lid(W):
    """the inside of the shade, and the ledge under the glass. The street can see these"""
    W.static.grp = 1; W.add(S, gored(CEIL, sub=5, c='satceil', d=.030, flip=True, ink=180, line=0, hull=0))
    for i in range(18): a = i*20.; W.add(S, sweep([pol(r-.05, a, z-.05) for r, z, _ in CEIL[:-1]], rrect(.12, .13, .03, 1), 'satteal', up=(0, 0, 1), smooth=40, ink=50))
    for r, z, w in ((10.4, 6.35, .10), (5.9, 8.65, .10)): W.add(S, curb(r-.06, box2(w, .12, .02), 0, 360, z-.12, 'satteal', 72, ink=60, line=.8))
    W.add(S, lathe([(1.5, 9.40), (1.3, 9.25), (.62, 9.20), (.45, 9.32)][::-1], 'satteal', 24, caps=(False, False), smooth=30))
    # a ring of light round the ceiling, for seeing the ceiling by
    W.add(S, curb(8.95, [(-.26, .02), (-.20, -.10), (.20, -.10), (.26, .02), (.20, .10), (-.20, .10)], 0, 360, 5.35, 'satteal', 80, ink=50), curb(8.95, [(-.13, -.02), (.13, -.02), (.13, .0), (-.13, .0)], 0, 360, 5.235, 'satglow', 80, ink=180, glow=1, hull=0).set(line=0), *[tube([pol(8.95, a, 5.4), pol(8.95, a, ceil_at(8.95)-.02)], .036, 'satteal', 5) for a in range(10, 360, 40)]); [W.lamp(S, pol(8.95, a, 4.7), 5.2, .42) for a in range(0, 360, 20)]
    W.add(S, lathe([(R1+.05, -.10), (R1+.05, .30), (R1+.10, .34), (R1+.10, .40), (RG+.02, .43)], ['satteal', 'satteal', 'satcream', 'satcream'], 90, caps=(False, False), smooth=20, ink=34).flip()); W.static.grp = 0
    for a in range(0, 360, 12): W.col(S, [pol(R1+.04, a)[:2], pol(R1+1.2, a)[:2], pol(R1+1.2, a+12)[:2], pol(R1+.04, a+12)[:2]], -.5, 3.4, 'glass')
    W.anchor('room1', S, (0, 0, 1.5))

# ------------------------------------------------------------------ inside: what goes round
def arcseat(W, F, r, a0, a1, z, back=1): pass
def seatdata(R, F, x, y, z, yaw, **k): p = F.pt(x, y, z); R.seats.append(dict(p=g3(p), yaw=round(math.radians(F.dir()+yaw), 4), **k))
def arclamp(R, F, y=1.62, z0=1.0, rad=.36, zb=2.12):
    R.add(F, tube(bez([(0, y, z0), (0, y+.42, z0+1.9), (0, y-.75, 3.42), (0, 0, zb+rad*1.55)], 14), .030, 'satbrass', 7, smooth=60, ink=180), cyl(.05, .10, 'satbrass', 8).move(0, y, z0-.02), *lampion(rad).move(0, 0, zb)); R.lamp(F, (0, 0, zb-.16), 3.7, 1.15); R.glowat(F, (0, 0, zb), rad*2.3)
def horseshoe(R, F, slot, num, seats=6, star=False):
    """a booth: as round as it can be with a way in. F: the middle of the table, opening towards -y"""
    a0, a1 = -44, 224; seat, dk = ('satseat', 'satreddk'); pl = Point(0, 0).buffer(1.80, 14).intersection(sbox(-3, -1.36, 3, 3)); R.add(F, plate(pl, 0, .13, 'satstone', side='satstonedk', ink=34))
    R.add(F, curb(1.58, [(-.11, 0), (.12, 0), (.15, .40), (.13, .84), (.09, .95), (.02, 1.0), (-.06, .97), (-.11, .86)], a0, a1, .13, 'satred', 24, ink=50), curb(1.45, [(-.05, 0), (.05, 0), (.05, .52), (.01, .56), (-.05, .50), (-.08, .25)], a0+2, a1-2, .56, seat, 22, ink=70), curb(1.14, [(-.27, .02), (-.22, 0), (.30, 0), (.30, .15), (-.20, .17), (-.27, .12)], a0+1, a1-1, .42, seat, 22, ink=70), curb(1.20, [(-.16, 0), (.2, 0), (.2, .30), (-.16, .30)], a0+3, a1-3, .13, dk, 20, ink=70, line=.6))
    for a in np.arange(a0+13, a1-8, 24): R.line(F, [pol(.90, a, .592), pol(1.36, a, .592), pol(1.375, a, .80), pol(1.40, a, 1.07)], .55)
    ang = np.linspace(a0+22, a1-22, seats)
    for k, a in enumerate(ang): seatdata(R, F, *pol(1.10, a, .59), a-90, slot=slot, k=k)
    for a in np.arange(a0, a1-1, 19.2): p = [pol(.90, a)[:2], pol(1.72, a)[:2], pol(1.72, a+19.2)[:2], pol(.90, a+19.2)[:2]]; R.col(F, p, 0, .59, 'low'); R.col(F, [pol(1.46, a)[:2], pol(1.72, a)[:2], pol(1.72, a+19.2)[:2], pol(1.46, a+19.2)[:2]], 0, 1.13, 'low')
    R.add(F, lathe([(.34, .13), (.31, .18), (.10, .25), (.09, .72), (.28, .80)], 'sattealdk', 14, smooth=40, ink=50), cyl(.66, .055, 'sattable', 26, bev=.018, smooth=30, ink=50).move(0, 0, .81), torus(.655, .022, 'satteal', 26, 5, ink=180).move(0, 0, .835).set(line=0)); R.ccyl(F, 0, 0, .62, 0, .87, 'low')
    caddy(R, F.sub(-.05, .42, 0, .865)); arclamp(R, F)
    for a, sx in ((a0, 1), (a1, -1)):
        p = pol(1.58, a); G = F.sub(p[0], p[1], a-90 if sx > 0 else a+90, 0); R.add(G, front(at(circ(.12, 16), 0, .74), -.045, .01, 'satbrass', ink=60, hull=.5), *[x.move(0, -.05, .66) for x in strokes(str(num), .16, 'sattealdk', .014, glow=0, hull=0, n=4)])
    if star: R.add(F, *[front(star2p(.20), -.07, .07, 'mustard', ink=60).rot('z', a-90).move(*pol(1.28, a, .86)) for a in (62, 128)])
def caddy(R, F): R.add(F, bevel(box(.20, .10, .03, 'satbrass'), .01), box(.09, .06, .11, 'paper', line=.7).move(-.045, 0, .03), cyl(.026, .07, 'satcream', 8).move(.035, 0, .03), *lampion(.036, n=6, on=False).move(.035, 0, .095), cyl(.024, .10, 'satredlt', 8, .018).move(.08, 0, .03))
def twos(R, F, slot):
    for i, x in enumerate((-1.10, 1.10)):
        G = F.sub(x, .92); R.add(G, lathe([(.24, 0), (.22, .04), (.045, .09), (.045, .70), (.16, .74)], 'sattealdk', 12, smooth=40, ink=60), cyl(.40, .045, 'sattable', 20, bev=.014, smooth=30, ink=50).move(0, 0, .73), torus(.398, .016, 'satteal', 20, 4, ink=180).move(0, 0, .752).set(line=0), cyl(.05, .02, 'satbrass', 10).move(0, .20, .775), cyl(.010, .20, 'satbrass', 5).move(0, .20, .79), *lampion(.085, n=8).move(0, .20, .95)); R.lamp(G, (0, .10, 1.05), 2.6, .75); R.glowat(G, (0, .20, .97), .30); R.ccyl(G, 0, 0, .38, 0, .78, 'low')
        for k, sx in enumerate((-1, 1)): C = G.sub(sx*.66, 0, 90*sx); R.add(C, *chair_()); R.ccyl(C, 0, 0, .22, 0, .48, 'low'); seatdata(R, C, 0, .02, .48, 0, slot=slot, k=i*2+k)
def chair_(h=.48, c='satred'): return Grp([*[tube([(x*.17, y*.16, h-.06), (x*.20, y*.20, 0)], .018, 'satbrass', 5, ink=180) for x in (-1, 1) for y in (-1, 1)], bevel(box(.44, .42, .08, c), .03, 2, smooth=50, ink=60).move(0, 0, h-.08), tube(bez([(-.18, .18, h-.04), (-.22, .30, h+.44), (.22, .30, h+.44), (.18, .18, h-.04)], 9), .018, 'satbrass', 5, ink=180), bevel(front(crect(-.19, .19, h+.12, h+.42, .07), .22, .28, c, ink=40), .015)])
def longtable(R, slots):
    """for football teams, birthdays, and people who haven't quite worked out that they've all come together"""
    mid = (slots[0]+slots[-1])/2*PITCH; a0, a1 = mid-19.5, mid+19.5; F = I; top = lambda r0, r1, b=0.: Polygon([pol(r0, a)[:2] for a in np.linspace(a0+b, a1-b, 16)]+[pol(r1, a)[:2] for a in np.linspace(a1-b, a0+b, 16)]); T = top(9.50, 10.34).buffer(-.10).buffer(.10)
    R.add(F, plate(T, .74, .80, 'sattable', side='satteal', ink=34, bottom=True), plate(T.buffer(-.12), .80, .806, 'satcream', ink=60, line=.6, hull=0)); [R.add(F, plate(Polygon([pol(9.65, a)[:2], pol(9.65, a+1.4)[:2], pol(10.2, a+1.4)[:2], pol(10.2, a)[:2]]), .806, .810, c, ink=180, line=0, hull=0)) for i, a in enumerate(np.arange(a0+1.5, a1-2, 2.8)) for c in (('satredlt', 'mustard', 'aqua')[i % 3],)]
    for a in (a0+4, mid, a1-4): R.add(into_(F, 9.92, a), box(.50, .10, .74, 'sattealdk'), box(.62, .22, .05, 'sattealdk'))
    for r, bk in ((9.02, False), (10.84, True)): R.add(F, curb(r, [(-.20, 0), (.20, 0), (.20, .09), (.16, .13), (-.16, .13), (-.20, .09)], a0+1, a1-1, .36, 'satseat', 14, ink=70), curb(r, box2(.26, .37, .01), a0+2.5, a1-2.5, 0, 'satreddk', 14, ink=70, line=.6)); bk and R.add(F, curb(r+.28, [(-.07, 0), (.08, 0), (.10, .90), (.04, 1.0), (-.04, 1.0), (-.07, .9)], a0, a1, 0, 'satred', 14, ink=50), curb(r+.20, [(-.04, 0), (.04, 0), (.04, .36), (0, .40), (-.05, .34)], a0+1, a1-1, .52, 'satseat', 14, ink=70))
    n = 5
    for i in range(n):
        a = a0+4.2+(a1-a0-8.4)*i/(n-1); seatdata(R, into_(F, 9.06, a), 0, 0, .49, 180, slot=slots[0], k=i); seatdata(R, into_(F, 10.80, a), 0, 0, .49, 0, slot=slots[0], k=n+i)
    st = (a1-a0)/6
    for a in np.arange(a0, a1-.1, st): R.col(F, [pol(9.5, a)[:2], pol(10.34, a)[:2], pol(10.34, a+st)[:2], pol(9.5, a+st)[:2]], 0, .80, 'low'); R.col(F, [pol(8.82, a)[:2], pol(9.22, a)[:2], pol(9.22, a+st)[:2], pol(8.82, a+st)[:2]], 0, .49, 'low'); R.col(F, [pol(10.64, a)[:2], pol(11.24, a)[:2], pol(11.24, a+st)[:2], pol(10.64, a+st)[:2]], 0, .49, 'low'); R.col(F, [pol(11.04, a)[:2], pol(11.24, a)[:2], pol(11.24, a+st)[:2], pol(11.04, a+st)[:2]], 0, 1.0, 'low')
    for a in (mid-12.5, mid, mid+12.5): R.add(into_(F, 9.92, a), tube(bez([(0, 1.24, .9), (0, 1.62, 2.7), (0, .6, 3.3), (0, 0, 2.66)], 12), .028, 'satbrass', 6, smooth=60, ink=180), *lampion(.33).move(0, 0, 2.16)); R.lamp(into_(F, 9.92, a), (0, 0, 2.0), 3.7, 1.0); R.glowat(into_(F, 9.92, a), (0, 0, 2.16), .8)
    q = [pol(11.3, a, 2.55+.0) for a in (a0-1, a0+(a1-a0)*.33, a0+(a1-a0)*.67, a1+1)]; [R.add(F, tube([pol(11.3, a, 0), pol(11.3, a, 2.6)], .022, 'satbrass', 5, ink=180)) for a in (a0-1, a1+1)]; cs = ('satredlt', 'mustard', 'aqua', 'petal', 'lime')
    N = 22
    for i in range(N): t = (i+.5)/N; a = a0-1+(a1-a0+2)*t; z = 2.52-.42*math.sin(math.pi*t)*abs(math.sin(math.pi*t*1.0))**0-.0; G = into_(F, 11.3, a, 2.55-.30*math.sin(math.pi*((t*2) % 1))); R.add(G, front(np.array([(-.10, 0), (.10, 0), (0, -.20)][::-1]), -.004, .004, cs[i % 5], ink=60, hull=.5))
    R.add(F, tube([pol(11.3, a0-1+(a1-a0+2)*t, 2.55-.30*math.sin(math.pi*((t*2) % 1))) for t in np.linspace(0, 1, 25)], .010, 'satcream', 4, ink=180)); R.bunting = [a0, a1]
def shapes(R, F, slot):
    """for people who aren't chair-shaped"""
    R.add(F, plate(Point(0, 0).buffer(1.80, 14).intersection(sbox(-3, -1.36, 3, 3)), 0, .13, 'satstone', side='satstonedk', ink=34), lathe([(.30, .13), (.28, .18), (.09, .24), (.09, .70), (.26, .78)], 'sattealdk', 14, smooth=40, ink=50).move(-.35, 0, 0), cyl(.58, .055, 'sattable', 24, bev=.018, smooth=30, ink=50).move(-.35, 0, .78), torus(.575, .02, 'satteal', 24, 5, ink=180).move(-.35, 0, .805).set(line=0), cyl(.36, .05, 'sattable', 18, bev=.016, smooth=30, ink=50).move(.52, .10, 1.10), cyl(.045, .98, 'sattealdk', 8).move(.52, .10, .13)); R.ccyl(F, -.35, 0, .55, 0, .84, 'low'); R.ccyl(F, .52, .10, .33, 0, 1.15, 'low')
    P = F.sub(1.22, .72, -50, .13); R.add(P, cyl(.20, .05, 'satbrass', 12), cyl(.030, 1.18, 'satbrass', 6), tube([(-.34, 0, 1.20), (.34, 0, 1.20)], .042, 'satred', 8), *[gball(.055, 'satbrass', 8, 6).move(x, 0, 1.20) for x in (-.35, .35)]); seatdata(R, P, 0, 0, 1.24, 0, slot=slot, k=0, fit='perch')
    T = F.sub(-1.18, .82, 40, .13); R.add(T, lathe([(.42, 0), (.50, .06), (.54, .46), (.58, .50), (.54, .54), (.48, .50), (.46, .42)], ['satteal', 'satteal', 'satbrass', 'satbrass', 'satteal', 'satteal'], 22, smooth=30, ink=40, caps=(True, False)), cyl(.47, .02, 'aqua', 20, hull=0).move(0, 0, .40).set(line=0)); R.ccyl(T, 0, 0, .54, 0, .55, 'low'); seatdata(R, T, 0, 0, .34, 0, slot=slot, k=1, fit='tub')
    G = F.sub(.05, 1.22, 0, .13); R.add(G, bevel(box(1.10, .62, .38, 'satred'), .12, 2, smooth=50, ink=60), bevel(box(1.24, .26, 1.22, 'satred'), .11, 2, smooth=50, ink=60).move(0, .30, 0), *[bevel(box(.20, .66, .62, 'satreddk'), .08, 2, smooth=50, ink=60).move(sx*.60, .02, 0) for sx in (-1, 1)], bevel(box(.92, .10, .66, 'satseat'), .04, 2, smooth=50, ink=60).move(0, .17, .44)); R.cbox(G, 0, .1, 1.4, .74, 0, .42, 'low'); R.cbox(G, 0, .33, 1.3, .26, 0, 1.2, 'low'); seatdata(R, G, 0, -.06, .40, 0, slot=slot, k=2, fit='wide')
    B = F.sub(-.95, -.88, 128, .13); R.add(B, cyl(.17, .05, 'satbrass', 10), cyl(.03, .50, 'satbrass', 6), cyl(.16, .08, 'satseat', 12, bev=.02).move(0, 0, .50), *[tube([(x, -.13, .0), (x, -.03, .5)], .014, 'satbrass', 4, ink=180) for x in (-.09, .09)], *[tube([(-.10, -.13+.1*z/.5, z), (.10, -.13+.1*z/.5, z)], .012, 'satbrass', 4, ink=180) for z in (.16, .33)]); R.ccyl(B, 0, 0, .18, 0, .58, 'low'); seatdata(R, B, 0, 0, .58, 0, slot=slot, k=3, fit='small')
    arclamp(R, F, y=1.68, z0=.13)
def between(R, a, kind, seed):
    F = into_(I, 8.62, a)
    if kind == 'leaf': bigpot(R, F, .44, .74, 1.0, seed, kind=(('mosslt', 'moss'), ('fernlt', 'fern'), ('leaf', 'bush'))[seed % 3])
    elif kind == 'coats':
        R.add(F, cyl(.24, .05, 'satbrass', 12, .20), cyl(.028, 1.75, 'satbrass', 6), gball(.06, 'satbrass', 8, 6).move(0, 0, 1.78)); R.ccyl(F, 0, 0, .22, 0, 1.7, 'low'); cs = ('mustard', 'petal', 'sky', 'satreddk')
        for i, b in enumerate((20, 115, 200, 290)): x, y, _ = pol(.13, b); R.add(F, tube([(0, 0, 1.52), pol(.20, b, 1.62)], .014, 'satbrass', 4, ink=180), loft([ring(circ(r_, 8, 0, r_*.55)+V(x*k, y*k), z) for r_, z, k in ((.17, .80, 1.3), (.15, 1.15, 1.25), (.10, 1.45, 1.2), (.03, 1.60, 1.3))], cs[i], smooth=40, ink=60))
    elif kind == 'gum':
        R.add(F, lathe([(.24, 0), (.22, .06), (.07, .12), (.07, .60), (.20, .68), (.22, .80)], 'satred', 14, smooth=30), gball(.27, 'satcream', 14, 10).move(0, 0, 1.04).set(line=0), lathe([(.16, 1.27), (.14, 1.34), (.03, 1.40)], 'satred', 12), *[gball(.05, c, 6, 5, hull=.3).move(.24*math.cos(t)*math.cos(e), .24*math.sin(t)*math.cos(e), 1.04+.24*math.sin(e)).set(line=0) for i, c in enumerate(('coral', 'lime', 'sky', 'mustard', 'petal', 'aqua')*3) for t, e in ((i*2.4, -.9+i*.085),)], box(.10, .05, .08, 'satbrass').move(0, -.20, .70)); R.ccyl(F, 0, 0, .26, 0, 1.3, 'low')
    elif kind == 'high':
        for i in range(3): R.add(F.sub(.04*i, -.02*i, 4*i, .16*i), *[tube([(x*.13, y*.12, .60), (x*.20, y*.20, 0)], .016, 'wood', 5, ink=180) for x in (-1, 1) for y in (-1, 1)], bevel(box(.32, .30, .06, 'mustard'), .02).move(0, 0, .58), bevel(box(.32, .05, .30, 'mustard'), .02).move(0, .14, .62)); R.ccyl(F, 0, 0, .28, 0, 1.2, 'low')
    G = into_(I, 11.30, a); R.add(G, bevel(box(1.5, .34, .30, 'satstone'), .04), box(1.36, .22, .02, 'soil', hull=0).move(0, 0, .29)); [R.add(G, *[x.move(d, 0, .28) for x in leaves_(6, .52, (('fernlt', 'fern'), ('mosslt', 'moss'))[(seed+i) % 2], seed*3+i, .4)]) for i, d in enumerate((-.46, 0, .46))]; R.cbox(G, 0, 0, 1.5, .34, 0, .3, 'low')
def turning():
    """the floor that goes round. Nobody has found the switch"""
    R = World(); R.seats = []; an = lambda a, b, n=90: Point(0, 0).buffer(b, n//4+8).difference(Point(0, 0).buffer(a, n//4+8))
    R.add(I, plate(an(R0+.03, R1), -.10, 0, 'satfloor', side='satstonedk', ink=180, line=0, hull=0), plate(an(R0+.04, R0+.24), 0, .008, 'satteal', ink=60, line=.8, hull=0), plate(an(R1-.20, R1-.02), 0, .008, 'satteal', ink=60, line=.7, hull=0)); [R.line(I, [pol(R0+.26, a, .010), pol(R1-.22, a, .010)], .55) for a in np.arange(PITCH/2, 360, PITCH)]
    kinds = {2: 'two', 11: 'two', 5: 'long', 6: None, 9: 'odd'}; nums = {0: 1, 1: 2, 3: 3, 4: 4, 7: 7, 8: 5, 10: 6, 12: 8, 13: 9}; sizes = {0: 7, 1: 6, 3: 6, 4: 5, 7: 6, 8: 7, 10: 6, 12: 6, 13: 5}; R.slots = []
    for i in range(SLOTS):
        a = i*PITCH; F = into_(I, RB, a); k = kinds.get(i, 'booth'); R.slots.append(dict(a=round(math.radians(a), 4), kind=k or 'long', num=nums.get(i, 0)))
        if k == 'booth': horseshoe(R, F, i, nums[i], sizes[i], i == 7)
        elif k == 'two': twos(R, F, i)
        elif k == 'long': longtable(R, (5, 6))
        elif k == 'odd': shapes(R, F, i)
        if i != 5: between(R, a+PITCH/2, ('leaf', 'leaf', 'coats', 'leaf', 'leaf', '', 'gum', 'leaf', 'leaf', 'leaf', 'coats', 'leaf', 'high', 'leaf')[i], i)
    return R
def interior():
    W = World(); W.live = True; W.glass = []; W.tubes = {}; D = W.dome = Dome(tuple(C0), (13.5, 13.5), 9); lid(W); core(W); R = turning()
    o = S.pt(0, 0, 0); W.dyn['ring'] = [R.static, o, 0]
    for l in R.lamps: W.lamps.append([l[0]+o[0], l[1]+o[1], l[2]+o[2], *l[3:]])
    W.ring = dict(c=g3(o), r=[R0, R1], cols=R.cols, glow=R.glow, seats=R.seats, slots=R.slots); return W, D
if __name__ == '__main__':
    W, D = interior(); RECT = (C0[0]-14, C0[1]-14, 28., 28.); G = Model(); G.add(plate(Point(*C0).buffer(.2), ZF-3.2, ZF-3.1, 'satstonedk', hull=0, line=0, ink=180)); dm = Model(); dm.add(box(.1, .1, .1, 'bulk3', hull=0).move(C0[0], C0[1], ZF-3)); say('scene', len(W.static.parts), 'turning', len(W.dyn['ring'][0].parts))
    bake(W, G, dm, lambda X, Y: np.zeros(X.shape), Point(*C0).buffer(.5), RECT, '_sat_ground.png', '_sat_height.png'); export(W, G, dm, RECT, 'saturnino.glb')
    describe(W, D, RECT, 'saturnino.json', ring=W.ring, stools=W.stools, pouf=W.pouf, small=W.small, slide=W.slide)
