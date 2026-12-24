"""Aurora Gardens: terraces of homes round a pond, a railway that goes nowhere in particular. Run: python art/aurora.py [--fast | --draft]"""
from props import *
from garden import *
from bake import *

W = World(); W.glass = []; W.tubes = {}; D = Dome((0, 2), (30, 29), 25); O = V(0, 0); BZ = .60; H = 3.1; R1, R2, R3 = 16., 19.6, 23.2
def disc(x, y, r): return Point(x, y).buffer(r, 24)
def lane(p, w): return LineString(crom(p, 6)).buffer(w/2, join_style='round')
def face(f): return math.degrees(math.atan2(f[0], -f[1]))       # yaw that turns a local front (-y) towards f
def P(a, r, z=0., turn=0): c, s = math.cos(math.radians(a)), math.sin(math.radians(a)); return Frame(r*c, r*s, face((-c, -s))+turn, BZ+z)      # looking at the pond
def polar(a, r): return V(r*math.cos(math.radians(a)), r*math.sin(math.radians(a)))
def sector(r0, r1, a0, a1, n=2.): t = np.radians(np.linspace(a0, a1, max(3, int((a1-a0)/n)))); return Polygon(np.concatenate([np.stack([r1*np.cos(t), r1*np.sin(t)], 1), np.stack([r0*np.cos(t[::-1]), r0*np.sin(t[::-1])], 1)]))
inside = Polygon(D.ring(.992)); under_glass = lambda z: Polygon(D.ring(.985*math.sqrt(1-((z+BZ+.6)/D.h)**2)))

# ------------------------------------------------------------------ the terraces
STAIR = [(46, 0), (134, 0), (90, 1)]; T1 = [90, 66, 114, 29, 5, -19, 151, 175, 199]; T2 = [90+s*x for x in (13.7, 32.9, 52.1, 71.3) for s in (-1, 1)]; T3 = [90, 74.1, 105.9, 58.2, 121.8, 42.3, 137.7]
DOORC = ('doorred', 'doorteal', 'dooryellow', 'doorpink', 'doorpurple', 'doorgreen', 'doororange'); WHO = ('iris', 'corallt', 'aqua', 'plumlt', 'mustard', 'petal2', 'mint'); HOMES_ = []; num = 0
for tier, (R, L) in enumerate(((R1, T1), (R2, T2), (R3, T3))):
    for i, a in enumerate(L):
        num += 1; k = (4 if a == 90 else (0, 2, 3, 1, 2, 0, 3, 1)[(i*3+tier*2) % 8]); F = P(a, R, tier*H); s = 1 if (i+tier) % 2 else -1; HOMES_.append((F, a, tier, k, s)); unit(W, F, k, s, i+tier, DOORC[(i*2+tier) % 7], num=num, c=WHO[(i+tier*2) % 7]); W.cbox(F, 0, 1.75, 6.1, 3.6, -.6, H)
say('homes', num)
TOP = []; run, rise, sw = .35, H/14, 2.4
slot = lambda a, r0: Polygon(P(a, r0)(np.array([(-sw/2-.12, 1, 0), (sw/2+.12, 1, 0), (sw/2+.12, -4.95, 0), (-sw/2-.12, -4.95, 0)]))[:, :2])          # what a flight of stairs takes out of the terrace above it
for tier, (R, L, a0, a1) in enumerate(((R1, T1, -31.2, 211.2), (R2, T2, 9.2, 170.8), (R3, T3, 34.2, 145.8))):
    z = (tier+1)*H; g = sector(R+1.0, 40, a0, a1).intersection(under_glass(z)).buffer(-1.1).buffer(1.1); cut_ = [slot(a, R+1.9) for a, t in STAIR if t == tier]; g = g.difference(unary_union(cut_)) if cut_ else g
    W.add(Frame(0, 0, 0, BZ), plate(g, z-H-(.6 if tier == 0 else .02), z, 'shelldk', ink=40, line=.8)); feet = unary_union([Polygon(F(np.column_stack([rrect(6.5, 3.9, 1.1, 5)+V(0, 1.85), np.zeros(24)]))[:, :2]) for F, a, t, _, _ in HOMES_ if t == tier]); top = g.union(feet).buffer(.05); top = top.difference(unary_union(cut_)) if cut_ else top
    TOP.append(top); W.add(Frame(0, 0, 0, BZ), plate(top, z, z+.015, 'walk' if tier < 2 else 'shell', ink=180, line=.5, hull=0))
    for a in np.arange(a0, a1-.1, 4.): W.col(Frame(0, 0, 0, BZ), [polar(a, R+1.0), polar(min(a+4., a1), R+1.0), polar(min(a+4., a1), 33), polar(a, 33)], z-H-.6, z) if not any(abs(a+2.-b)*math.pi/180*(R+3) < 2.0+.2 and t == tier for b, t in STAIR) else None
    for b, t in STAIR:          # the wedge behind each flight, trimmed to fit
        if t == tier:
            F = P(b, R+1.9); W.cbox(F, 0, 4.9, 3.6, 7.8, z-H, z)
            for sx in (-1, 1): W.cbox(F, sx*(sw/2+.12+.45), -.5, .90, 3.0, z-H, z)
    if tier < 2:
        for a in np.arange(a0+2, a1, 5.2):
            l = LineString([polar(a, R-.6), polar(a, R+3.6)]).intersection(top.buffer(-.1))
            for q in (l.geoms if hasattr(l, 'geoms') else [l]): q.length > .3 and W.line(Frame(0, 0, 0, BZ), np.column_stack([np.array(q.coords), np.full(len(q.coords), z+.02)]), .55)
def rail(F, P0, P1, h=.92, col=True, posts=2):
    """teal handrail between two points, on little posts"""
    A, B = V(*P0), V(*P1); up = V(0, 0, 1); d = (B-A)/np.linalg.norm(B-A); e = d*V(1, 1, 0); L = np.linalg.norm(B-A)
    W.add(F, tube(crom([A-e*.10+up*(h-.22), A-e*.12+up*(h-.05), A+up*h, (A+B)/2+up*h, B+up*h, B+e*.12+up*(h-.05), B+e*.10+up*(h-.22)], 4), .055, 'teal', 7, smooth=70, ink=180).set(line=0), tube([A+up*(h*.52), B+up*(h*.52)], .03, 'teal', 6, smooth=70, ink=180).set(line=0), *[cyl(.035, h, 'tealdk', 7).move(*(A+(B-A)*t)) for t in np.linspace(.04, .96, posts)])
for a, t in STAIR:
    R = (R1, R2)[t]; z = t*H; F = P(a, R+1.9, z); W.anchor('stair%d' % a, F, (0, -5.6, 0))          # y = 0 is the top step, the foot is at y = -4.9
    for i in range(14):
        y = -4.9+i*run; W.add(F, box(sw, run+.02, rise*(i+1)+(.6 if t == 0 else 0), 'curb', line=.8).move(0, y+run/2, -(.6 if t == 0 else 0))); W.cbox(F, 0, y+run/2, sw, run, -.6, rise*(i+1), 'low'); i % 2 == 0 and W.add(F, box(sw*.86, .03, .035, 'bulbon' if i % 4 == 0 else 'neonteal', glow=1, hull=0, line=0).move(0, y-.012, rise*(i+.45)))
    for sx in (-1, 1):
        x = sx*(sw/2+.13); W.add(F, front(np.array([(-5.25, -.6), (.0, -.6), (.0, H-.02), (-.25, H+.10), (-4.75, .42), (-5.25, .42)]), -.13, .13, 'shell').rot('z', 90).move(x, 0, 0)); rail(F, (x, -4.75, .42), (x, -.25, H+.10), .74, posts=4)
        for j in range(6): W.cbox(F, x, -4.85+j*.85, .26, .85, -.6, .50+max(0, j-.2)*.85/4.9*H+.62, 'low')
        W.add(F, lathe([(.17, .42), (.20, .52), (.16, .60)], 'coral', 10, smooth=40).move(x, -5.05, 0), gball(.17, 'lampglow', 10, 7, glow=1).move(x, -5.05, .74).set(line=0)); W.lamp(F, (x*1.1, -5.3, .85), 2.8, .6); W.glowat(F, (x, -5.05, .74), .55)
    W.lamp(F, (0, -.4, H+.9), 3.0, .4)
    for sx in (-1, 1): rail(F, (sx*(sw/2+.13), .02, H), (sx*(sw/2+.13), -.9-.5*t, H), .92, posts=2) if t == 5 else None
say('terraces')
# hedges that lean over every edge, and trees wherever two homes couldn't agree on a boundary
for i, (F, a, t, k, s) in enumerate(HOMES_):
    r = random.Random(i*7+3); c = (('fern', 'fernlt'), ('moss', 'mosslt'), ('lily', 'lilylt'))[(i+t) % 3]; G_ = F.sub(0, -.02, 0, H); W.add(G_, bevel(box(5.5, .42, .20, 'shelldk'), .06).move(0, .06, 0)); trail(W, G_.sub(z=.14), 5.1, (1.0, .55, 1.35)[i % 3], i, *c); W.cbox(G_, 0, .08, 5.4, .44, 0, .52, 'low')
    if i % 3 == 0: coral_plant(W, G_.sub(r.uniform(-1.6, 1.6), .22, 0, .16), .55, 'coral', 'corallt', i % 4)
    elif i % 3 == 1: [daisy(W, G_.sub(x, .1, x*90, .30), .75, seed=i+int(x*3)) for x in (-1.9, -.4, 1.5)]
SITES = [(P(76, R2+.6, H-.0), None)]
for a, r, t, s, k, h, sd in ((76.4, 17.7, 1, .52, 'lily', 3.3, 1), (25, 17.6, 1, .56, 'leaf', 3.3, 2), (158, 17.7, 1, .60, 'lily', 3.3, 4), (102, 21.4, 2, .60, 'leaf', 3.3, 2), (49, 21.4, 2, .62, 'lily', 3.3, 1), (133, 21.4, 2, .56, 'leaf', 3.3, 2), (62, 25.0, 3, .72, 'lily', 3.3, 4), (112, 25.2, 3, .80, 'leaf', 3.3, 2), (-14, 19.2, 1, .74, 'leaf', 3.3, 2), (192, 19.4, 1, .80, 'lily', 3.3, 1), (15, 23.6, 2, .74, 'lily', 3.3, 4), (164, 23.4, 2, .76, 'leaf', 3.3, 2), (86, 26.2, 3, .60, 'lily', 3.3, 1)):
    F = P(a, r, t*H); W.add(F, lathe([(.34*s+.22, 0), (.42*s+.30, .10), (.46*s+.34, .34), (.40*s+.30, .40), (.36*s+.26, .30)], ['coral', 'bone', 'coral', 'coral'], 18, smooth=40, ink=60), cyl(.36*s+.26, .03, 'soil', 16).move(0, 0, .28)); W.ccyl(F, 0, 0, .46*s+.34, 0, .40, 'low'); umbrella(W, F.sub(z=.26), s, sd, k, h, lamps=t < 3)
for a, r, t, s, kind in ((-6, 18.2, 1, .7, 'plum'), (183, 18.4, 1, .75, 'fern'), (-20, 20.4, 1, .9, 'fern'), (201, 21, 1, .9, 'plum'), (-3, 21.5, 1, 1.0, 'bush'), (184, 22, 1, 1.05, 'bush'), (13, 26, 2, 1.0, 'fern'), (169, 26, 2, 1.0, 'bush')): bush(W, P(a, r, t*H, a*9), s, int(abs(a)), kind)
# the wide roofs at either end: somebody's allotment, somebody's washing, somebody's holiday
for a0, a1, n in ((-27.5, 3, 0), (177, 207.5, 1)):
    g = sector(20.6, 27.2, a0, a1).buffer(-.9).buffer(.9); FR = Frame(0, 0, 0, BZ+H); W.add(FR, plate(g, 0, .07, 'lawn', side='curb', ink=40), plate(g.intersection(unary_union([disc(*polar(a0+7+i*9, 22.4+i%2*2.4), 1.7) for i in range(3)])), .07, .07, 'lawn2', ink=180, line=0))
    m = (a0+a1)/2; c = P(m, 23.4, H+.07); W.anchor('roof%d' % n, c, (0, -1.6, 0))
    if n == 0:
        patio(W, P(m-7, 23.6, H+.07, 20), 'teal'); laundry(W, P(m+5.5, 24.2, H+.07), [(-2.6, 0, 2.2), (2.6, 0, 2.3)], 4); [(W.add(P(m+5.5, 24.2, H+.07), cyl(.05, 2.35, 'wood', 7).move(x, 0, 0)), W.ccyl(P(m+5.5, 24.2, H+.07), x, 0, .1, 0, 2.3)) for x in (-2.6, 2.6)]; pom_tree(W, P(m, 26.0, H+.07), .8, 'bush', 2)
    else:
        for i in range(3):
            Q = P(m-8+i*7, 23.4, H+.07); W.add(Q, plate(sbox(-1.1, -1.5, 1.1, 1.5), 0, .16, 'soil', side='wood', ink=40)); W.cbox(Q, 0, 0, 2.2, 3.0, 0, .16, 'low'); [(leafy, bulb_plant, mushroom, curl_plant)[(i+j) % 4](W, Q.sub(-.5+(j % 2)*1.0, -1.0+(j//2)*1.0, j*50, .14), .48, seed=i*5+j) for j in range(6)]
        gnome(W, P(m+11, 24.6, H+.07), 'cloth5', 1.1)
say('terrace planting')

# ------------------------------------------------------------------ the ground
pond = Polygon(crom([(-6.6, .5), (-5.0, 4.0), (-1.0, 4.9), (2.4, 3.7), (5.6, 4.5), (7.3, 1.7), (5.8, -2.3), (2.0, -3.3), (-.6, -2.1), (-3.2, -3.8), (-6.0, -2.9)], 8, closed=True)); kerb = pond.buffer(.36).difference(pond); WL = .42
BX, BY = -3.4, -20.2; ST = V(9.7, -9.3); SF = Frame(ST[0], ST[1], face(-ST+V(-2.2, 1.5)), BZ)
ringp = pond.buffer(3.0).buffer(2).buffer(-2).difference(pond.buffer(1.15)); front_ = sector(14.2, 17.2, -32, 212).buffer(-.3).buffer(.3)
paths = unary_union([ringp, front_, lane([(BX, BY), (-3.2, -15), (-1.4, -9.8), (-1.6, -5.6)], 2.5), disc(BX, BY+.4, 2.5), lane([(4.6, -5.0), (6.6, -6.6), (8.2, -8.0)], 2.2), disc(ST[0], ST[1], 3.5), *[lane([polar(a, 14.8), polar(a, 12.4), polar(a-2*np.sign(a-90), 8.0), polar(a, 6)], 2.3) for a in (46, 134)], lane([polar(3, 9), polar(-1, 12), polar(-4, 15)], 2.0), lane([polar(186, 8.6), polar(190, 12), polar(192, 15)], 2.0), lane([(-3.2, -15), (-8.4, -14.8), (-13.4, -12.6), tuple(polar(212, 15.5))], 1.9), lane([(9.6, -12), (13.6, -11.6), tuple(polar(-31, 15.6))], 1.9), lane([(-3.2, -17.6), (2, -18.8), (6.6, -17.0), (9.4, -12.4)], 1.8)]).buffer(.7).buffer(-.7)
solid = TOP[0].buffer(.02); paths = paths.difference(pond.buffer(.36)).intersection(inside).difference(solid.buffer(-1.4)); lawn = inside.difference(paths.buffer(.005)).difference(pond.buffer(.362)).difference(solid.buffer(-1.4)); lawn = unary_union([p for p in (lawn.geoms if hasattr(lawn, 'geoms') else [lawn]) if p.area > .25])
rng = random.Random(5); blobs = unary_union([disc(rng.uniform(-24, 24), rng.uniform(-25, 15), rng.uniform(.8, 2.6)) for _ in range(70)]).buffer(.6).buffer(-.6)
G = Model(); G.add(plate(paths, .2, BZ, 'walk', ink=40)); G.add(plate(lawn.difference(blobs), .2, BZ+.02, 'lawn', side='lawndk', ink=40, line=.8), plate(lawn.intersection(blobs), BZ+.02, BZ+.02, 'lawn2', ink=180, line=0))
kc = np.array(kerb.exterior.coords)[:-1]; kc = LineString(np.vstack([kc, kc[:1]])); mid = pond.buffer(.18).exterior; pts = np.array([mid.interpolate(s).coords[0] for s in np.linspace(0, mid.length, 90)[:-1]])
G.add(plate(kerb, 0, BZ+.17, 'curb', ink=40, line=1.0)); Z = lambda p, z: np.column_stack([p, np.full(len(p), z)])
def clipline(p, q, region, z, w):
    g = LineString([p, q]).intersection(region)
    for l in (g.geoms if hasattr(g, 'geoms') else [g]):
        if l.geom_type == 'LineString' and l.length > .1: G.line(Z(np.array(l.coords), z), w)
for s in np.arange(0, mid.length, 1.25): p, q = mid.interpolate(s), mid.interpolate(s+.05); t = V(q.x-p.x, q.y-p.y); t /= np.linalg.norm(t); n = V(t[1], -t[0]); clipline(V(p.x, p.y)-n*.4, V(p.x, p.y)+n*.4, kerb, BZ+.174, .7)
for a in np.arange(-32, 212, 4.6): clipline(polar(a, 13), polar(a, 17), front_.intersection(paths), BZ+.004, .55)
ro = pond.buffer(2.0).buffer(2).buffer(-2).exterior
for s in np.arange(0, ro.length, 1.7): p, q = ro.interpolate(s), ro.interpolate(s+.05); t = V(q.x-p.x, q.y-p.y); t /= np.linalg.norm(t); n = V(t[1], -t[0]); clipline(V(p.x, p.y)-n*1.1, V(p.x, p.y)+n*1.1, ringp.intersection(paths), BZ+.004, .55)
rest = paths.difference(ringp).difference(front_)
for i in range(-22, 23): u, v = V(math.cos(.5), math.sin(.5)), V(-math.sin(.5), math.cos(.5)); clipline(u*i*1.5-v*40, u*i*1.5+v*40, rest, BZ+.004, .5); clipline(v*i*1.5-u*40, v*i*1.5+u*40, rest, BZ+.004, .5)
say('ground')

# ------------------------------------------------------------------ the station, the line and the booth
helter(W, SF); back = -(-ST+V(-2.2, 1.5)); back /= np.linalg.norm(back); side = V(-back[1], back[0]); pf = ST+back*(SR+1.12)       # the middle of the track beside the platform
LP = [(*(pf-side*6.0), SH-.1), (*(pf), SH-.1), (*(pf+side*6.0), SH-.1)]; a_ = lambda q: math.degrees(math.atan2(q[1], q[0]))
LP += [(*polar(a, r), z) for a, r, z in ((-2, 15.4, 6.4), (18, 14.0, 7.2), (40, 13.2, 8.2), (65, 12.7, 8.8), (90, 12.5, 9.0), (115, 12.7, 8.8), (140, 13.3, 8.2), (163, 14.2, 7.4), (186, 15.2, 6.8), (208, 16.0, 6.4), (229, 16.8, 6.2), (249, 17.0, 6.1), (268, 17.0, 6.1))]
line = crom([V(x, y, z+BZ) for x, y, z in LP], 8, closed=True); d_ = np.r_[0, np.cumsum(np.linalg.norm(np.diff(np.vstack([line, line[:1]]), axis=0), axis=1))]; n_ = int(d_[-1]/.8); L3 = np.vstack([line, line[:1]]); line = np.stack([np.interp(np.linspace(0, d_[-1], n_+1)[:-1], d_, L3[:, j]) for j in range(3)], 1); beam(W, line)
bad = [slot(a, R1+1.9).buffer(.6) for a, t in STAIR if t == 0]+[lane([(BX, BY), (-3.2, -15), (-1.4, -9.8)], 3.0), pond.buffer(1.0)]
for a in (14, 34, 64, 91, 117, 147, 169, 193, 222, 246, 279, 330, 352):
    k = int(np.argmin([abs((math.degrees(math.atan2(q[1], q[0]))-a+180) % 360-180) for q in line])); q = line[k]; t = line[(k+1) % n_]-line[k-1]; roof = next((3.1*(j+1) for j in (2, 1, 0) if TOP[j].contains(Point(*q[:2]))), 0.)
    if any(b.contains(Point(*q[:2])) for b in bad): say('pylon in the way', a); continue
    pylon(W, q[0], q[1], BZ+roof, q[2], face(t[:2]/np.linalg.norm(t[:2])))
booth(W, Frame(BX, BY, 180, BZ), [(BX, BY, 6.2), (BX-.7, BY-2.0, 7.9), (BX-2.6, BY-5.0, 8.6), (BX-4.4, BY-9.5, 8.8), (BX-6.5, BY-17, 8.0)]); W.anchor('spawn', Frame(BX, BY+2.4, 180, BZ))
say('station')
# ------------------------------------------------------------------ furniture
def B(x, y, a=0, z=.01): return Frame(x, y, a, BZ+z)
bench(W, B(-8.9, 1.2, 82, 0), 'bench', 2.7, 'bench1'); bench(W, B(3.4, -6.7, 188, 0), 'doorteal', 2.4, 'bench2'); trash(W, B(-9.2, -1.2, 80))
for x, y in ((-5.6, -17.4), (-.9, -16.2), (-3.4, -11.2), (.8, -8.2), (-7.4, -5.4), (4.4, -8.4), (9.2, .4), (8.2, 6.0), (-4.2, 7.9), (2.0, 7.6), (-12.8, -9.4), (6.6, -16.0), (12.0, -5.4)): bollard(W, B(x, y))
for a in (18, -7, 163, 187, 78, 102): F = P(a, 14.0); bollard(W, F)
W.anchor('home', P(66, 14.8)); [W.anchor(n, P(a, 21.2, 2*H), (0, 0, 0)) for n, a in (('terrace', 120), ('terrace2', 66))]; W.anchor('walk2', P(33, 17.9, H))
# ------------------------------------------------------------------ planting
umbrella(W, B(-10.6, 5.4, 30), 1.72, 11, 'leaf', 3.5); coral_plant(W, B(-9.0, 6.6), .95, 'coral', 'corallt', 1); leafy(W, B(-11.9, 4.4), .9, 'leafblue', seed=3); boulder(W, B(-12.2, 6.3), 1.1, 2)
umbrella(W, B(11.4, 5.6, 70), 1.15, 2, 'lily'); umbrella(W, B(-10.4, -18.4, 10), 1.28, 4, 'lily'); umbrella(W, B(12.6, -17.4, 0), 1.2, 2, 'leaf'); umbrella(W, B(2.4, -22.6, 0), 1.05, 1, 'leaf')
ok = lambda x, y, r=.45: not (paths.buffer(r).contains(Point(x, y)) or pond.buffer(r).contains(Point(x, y)) or solid.buffer(-.2).contains(Point(x, y)))
for x, y, s, sd, k, b in ((-13.0, 1.6, 1.0, 1, 'bush', None), (-11.8, .4, .7, 3, 'plum', 'mustard'), (12.4, 1.8, .95, 2, 'bush', 'coral'), (11.6, 7.4, .7, 4, 'fern', None), (-6.6, -20.4, 1.0, 1, 'fern', None), (-.6, -21.6, .95, 2, 'plum', 'mustard'), (-7.8, -22.4, 1.2, 4, 'bush', None), (5.6, -21.4, 1.1, 0, 'bush', 'coral'), (9.8, -20.8, 1.15, 3, 'fern', None), (15.6, -15.2, 1.1, 1, 'plum', None), (-15.4, -16.6, 1.2, 2, 'bush', None), (-13.8, -18.6, .9, 0, 'plum', 'mustard'), (-9.4, -10.6, .9, 3, 'bush', None), (-8.2, -11.4, .7, 1, 'fern', 'coral'), (3.6, -12.6, .95, 4, 'bush', None), (4.8, -13.4, .7, 2, 'plum', None), (-6.4, 9.6, .8, 0, 'fern', None), (4.6, 9.8, .8, 1, 'bush', None), (0.6, 10.6, .75, 2, 'plum', 'mustard'), (19.6, -9.6, 1.1, 3, 'bush', None), (-19.8, -9.4, 1.15, 4, 'fern', 'coral'), (18.0, -12.4, .8, 0, 'fern', None)):
    if ok(x, y): bush(W, B(x, y, sd*47), s, sd, k, b)
    else: say('bush in the way', x, y)
for x, y, a, L, h, sd, k in ((-3.8, -24.2, 0, 7.0, 1.2, 1, 'bush'), (-17.4, -13.0, 118, 4.0, 1.1, 2, 'fern'), (17.6, -16.4, 52, 4.4, 1.1, 3, 'bush'), (9.4, -23.2, 12, 4.6, 1.2, 4, 'fern'), (-12.4, -22.4, -22, 4.6, 1.2, 5, 'bush')): hedge(W, B(x, y, a), L, h, seed=sd, kind=k)
for x, y, s, c, sd in ((-1.0, -13.6, .8, 'coral', 0), (-5.4, -14.0, .7, 'coraldk', 2), (7.0, -4.2, .75, 'coral', 1), (-7.2, -6.6, .8, 'coral', 3), (12.8, 4.0, .8, 'coral', 0), (2.2, 6.0, .55, 'coral', 1), (-13.6, -5.4, .85, 'coraldk', 2)):
    if ok(x, y, .2): coral_plant(W, B(x, y, x*37), s, c, 'corallt' if c == 'coral' else 'coral', sd)
gramophone(W, B(-6.0, -13.0, 40), .9, 'petal', 'bone', 'mustard', 1); gramophone(W, B(12.4, -3.2, -60), .95, 'mustard', 'bone', 'coral', 2); lightbulb(W, B(-12.6, -2.6), .95, 1); lightbulb(W, B(8.4, 8.6), .9, 2); lightbulb(W, B(1.8, -15.0), .8, 4); mushroom(W, B(-9.8, -8.2), .8, 'coral', seed=3); mushroom(W, B(13.4, 3.0, 40), .8, 'mustard', seed=5)
topiary(W, B(-6.2, -18.4), 'saucer', .85); topiary(W, B(-.6, -18.6), 'rocket', .85); sputnik_tree(W, B(-14.6, -1.4, 20), .85, 'coral', 'aqua'); sputnik_tree(W, B(4.4, -16.4, 20), .85, 'mustard', 'coral'); pom_tree(W, B(-12.6, -14.0, 20), .9, 'plum', 2); pom_tree(W, B(16.2, -13.0, 80), .85, 'fern', 1)
for f, x, y, s, a, k in ((leafy, -4.4, -6.9, .85, 1, dict(c='leafblue')), (curl_plant, 3.8, -11.0, .85, 2, {}), (bulb_plant, -2.6, -13.2, .85, 3, dict(tip='petal')), (leafy, 9.6, 3.4, .8, 4, {}), (curl_plant, -8.6, 8.6, .9, 5, dict(c='stalk')), (bulb_plant, 6.8, 9.0, .9, 6, dict(tip='mustard')), (leafy, -10.2, -5.0, .95, 7, dict(c='plum')), (curl_plant, 14.6, -6.2, .9, 8, dict(c='coral', tip='mustard')), (bulb_plant, 11.2, -1.2, .8, 9, dict(tip='coral'))):
    if ok(x, y, .2): f(W, B(x, y, a*47), s, seed=a, **k)
inner_ = pond.buffer(.75).exterior          # reeds and stones where the kerb gives up
for i, (s, k) in enumerate(((.04, 'leaf'), (.11, 'rock'), (.30, 'leaf'), (.46, 'rock'), (.58, 'coral'), (.71, 'leaf'), (.88, 'rock'))): p = inner_.interpolate(s, normalized=True); F = B(p.x, p.y, i*50); (leafy(W, F, .7, 'leaf', seed=i) if k == 'leaf' else boulder(W, F, .62, i) if k == 'rock' else coral_plant(W, F, .6, 'coral', 'corallt', i))
for x, y, sd in ((-5.7, -1.9, 1), (-5.0, 3.1, 2), (6.2, -.9, 3), (.0, 4.0, 5)): reeds(W, Frame(x, y, sd*40, WL), .9, 7, sd)
rg_ = random.Random(31); lw = lawn.buffer(-.35); n__ = 0
while n__ < 26:
    x, y = rg_.uniform(-22, 22), rg_.uniform(-25, 14)
    if not lw.contains(Point(x, y)) or solid.contains(Point(x, y)): continue
    n__ += 1
    for j in range(rg_.randint(2, 4)): q = B(x+rg_.uniform(-.7, .7), y+rg_.uniform(-.7, .7), rg_.uniform(0, 360), .02); (tuft if (n__+j) % 3 else daisy)(W, q, rg_.uniform(.7, 1.1), seed=j+n__) if lw.contains(Point(*q.o[:2])) else None
for i, (F, a, t, k, s) in enumerate(HOMES_):          # something in a pot by every other door
    if i % 2 == 0 and k != 4: pot(W, F.sub(2.75*s, -.62), ('coral', 'mustard', 'teal', 'petal')[i % 4], (curl_plant, leafy, bulb_plant)[i % 3], .55, seed=i)
gnome(W, B(-9.6, 3.6, 70), 'doorred', 1.0); gnome(W, P(147, 21.6, 2*H), 'cloth4', 1.0)
say('props', len(W.static.parts))
# ------------------------------------------------------------------ envelope
dm = Model(); LK = D.p(math.radians(236), 0); dome(W, D, (999, 999), dm, LK, lambda p: (999, 999)); W.anchor('lookout', Frame(LK[0]*.86, 2+(LK[1]-2)*.86, face(V(LK[0], LK[1]-2)), BZ))
for i in range(0, 96, 2): W.cols.append(dict(p=[[round(float(D.c[0]+(D.r[0]+o)*math.cos(a)), 3), round(float(-(D.c[1]+(D.r[1]+o)*math.sin(a))), 3)] for a, o in ((i/96*TAU, -.3), ((i+2)/96*TAU, -.3), ((i+2)/96*TAU, 2), (i/96*TAU, 2))], y0=-1, y1=30, t='dome'))
hull = Polygon(D.ring(1, 72, 16)).difference(Polygon(D.ring(1, 72, .6))); dm.add(plate(hull, -1.6, -1.2, 'bulk3', ink=30)); r = random.Random(9)
for i in range(56):
    a = r.random()*TAU; o = r.uniform(3, 13); F = Frame(D.c[0]+(D.r[0]+o)*math.cos(a), D.c[1]+(D.r[1]+o)*math.sin(a), math.degrees(a), -1.2); k = r.random(); s = r.uniform(.6, 1.6)
    dm.add(*([box(1.6*s, 1.1*s, .7*s, 'bulk2')] if k < .4 else [cyl(.6*s, .8*s, 'bulk', 10), lathe([(.8*s, .8*s), (.3*s, 1.2*s)], 'bulk2', 10)] if k < .7 else [cyl(.06, 2.6*s, 'beam', 5), ball(.12, 'red', 6, 5, glow=1).move(0, 0, 2.6*s)]), xf=F)
say('dome')
# ================================================================== bake and export
def region_height(X, Y):
    h = np.full(X.shape, BZ+.02); h[shapely.contains_xy(paths, X, Y)] = BZ; h[shapely.contains_xy(kerb, X, Y)] = BZ+.17; m = shapely.contains_xy(pond, X, Y); q = shapely.points(X[m], Y[m]); h[m] = np.clip(BZ-.10-.34*shapely.distance(q, pond.exterior), .0, 1); return h
RECT = (-32., -29., 64., 62.); W.node('water', I, plate(pond.buffer(.06), WL, WL, 'water', ink=180, line=0, hull=0)); bake(W, G, dm, region_height, inside, RECT, 'aurora_ground.png', 'aurora_height.png'); export(W, G, dm, RECT, 'aurora.glb')
loose('aurora_bits.glb', {k: [q.set(line=q.line if hasattr(q, 'line') else 0) for q in flat(f())] for k, f in STUFF.items()}, 1.6)
describe(W, D, RECT, 'aurora.json', loop=[g3(q) for q in line], slide=W.slide, pond=[g3((x, y, 0))[::2] for x, y in pond.exterior.coords[:-1]], waterline=WL, kerb=BZ+.17, base=BZ, walk=[g3((*ro.interpolate(q, normalized=True).coords[0], 0))[::2] for q in np.linspace(0, 1, 41)[:-1]], platform=BZ+SH, stop=int(np.argmin(np.linalg.norm(line[:, :2]-pf, axis=1))))
