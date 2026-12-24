"""Perigee Lane: layout, ground, light bake and export. Run: python art/world.py [--fast | --draft]  (draft: geometry only, no light bake)"""
import os, sys, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from props import *
from tech import *
import bus
import shapely, kit
from PIL import Image
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'public', 'assets'); DRAFT = '--draft' in sys.argv; FAST = DRAFT or '--fast' in sys.argv; T0 = time.time()
def say(*a): print('%5.1fs' % (time.time()-T0), *a, flush=True)

W = World(); W.glass = []; W.tubes = {}; D = Dome((5.5, 12), (31, 39), 30); AL = 15.6
# ------------------------------------------------------------------ street line
CP = crom([(0, -15), (0, -7), (0, 1), (.3, 9), (2.0, 17.5), (6, 25.5), (12.5, 31), (21, 33), (36, 33)], 10); CL = LineString(CP)
def along(s): p = CL.interpolate(s); q = CL.interpolate(s+.05); t = V(q.x-p.x, q.y-p.y); return V(p.x, p.y), t/np.linalg.norm(t)
def face(f): return math.degrees(math.atan2(f[0], -f[1]))       # yaw that turns a local front (-y) towards f
def beside(s, d): p, t = along(s); n = V(-t[1], t[0]); q = p+n*d; return Frame(q[0], q[1], face(-n*np.sign(d)))   # d>0: left of the street, facing it
def sat(y): return min(np.arange(0, CL.length, .1), key=lambda s: abs(CL.interpolate(s).y-y))
inside = Polygon(D.ring(.992)); RW = 2.9
road = CL.buffer(RW, cap_style='flat').union(Point(0, -15).buffer(6.3)).buffer(2.2).buffer(-2.2).difference(Point(0, -15).buffer(2.3)).intersection(inside)
gs = next(s for s in np.arange(20, CL.length, .05) if not inside.contains(CL.interpolate(s))); gp, gt = along(gs); GF = Frame(gp[0], gp[1], face(-gt))

# ------------------------------------------------------------------ buildings
SF = Frame(10.9, 10.2, -27, .12); shop(W, SF); pizza_sign(W)
HA, HB, HC = beside(sat(8.7), 10.1), beside(sat(20.0), 9.8), beside(sat(27.6), 9.9); HD = beside(sat(32.1), 10.2)
HF, HH = Frame(-10.3, -7.6, 90, .12), Frame(10.7, -7.6, -90, .12); g_ = V(.92, -.39); HG = Frame(12.9*g_[0], -15+12.9*g_[1], face(-g_)); HE = Frame(21.6, 22.4, 180)
HA = Frame(HA.o[0]-.25, HA.o[1], HA.yaw-13)   # turned a little towards the opening camera
for q in (HA, HB, HC, HD, HG, HE): q.o[2] = .12
HOUSES = [(HA, 'saucer', 'doorred', -2.15), (HB, 'rocket', 'doorpink', -1.9), (HC, 'pebble', 'dooryellow', 2.1), (HD, 'planet', 'doorgreen', -1.9), (HE, 'boomerang', 'doorblue', 1.9), (HF, 'telly', 'doorteal', 1.9), (HG, 'robot', 'doorpurple', 0), (HH, 'needle', 'doororange', 1.9)]
for i, (F, k, c, dx) in enumerate(HOUSES): HOMES[k](W, F, i+1, c, dx)
say('houses')
# ------------------------------------------------------------------ ground regions
def disc(x, y, r): return Point(x, y).buffer(r)
def lane(p, w): return LineString(crom(p, 6)).buffer(w/2, join_style='round')
curb = road.buffer(.32).difference(road).intersection(inside); right_lawn = Polygon([(2.8, -9.2), (30, -9.2), (30, 2.6), (2.8, 2.6)])
walk = road.buffer(1.95).difference(road.buffer(.32)).difference(right_lawn).intersection(inside).difference(Point(0, -15).buffer(2.4))
plaza = Polygon([(3.0, 2.9), (7.2, 1.2), (15.5, 1.0), (19.3, 4.2), (19.6, 11.5), (18.0, 16.4), (11, 18.4), (6.4, 17.6), (4.0, 13)]).buffer(1.2).buffer(-.6)
paths = unary_union([lane([(-3.5, AL-.2), (-8, AL), (-14, AL+.1), (-20, AL)], 2.3), lane([(17, 8), (20, 7.4), (23, 7.4)], 2.4), lane([(16.6, 15), (15.6, 20), (14.0, 25), (12.8, 28)], 2.0), lane([(19.5, 3.5), (18.6, -4), (15.4, -11), (9.5, -13.6), (6.8, -14)], 1.9), lane([(-5.6, -16.6), (-8.6, -17.4), (-10.6, -17.4)], 2.4),
                     *[Polygon(F(np.array([(x-1.1, -6.6, 0), (x+1.1, -6.6, 0), (x+1.1, -2.6, 0), (x-1.1, -2.6, 0)]))[:, :2]) for F, _, _, x in HOUSES], Polygon(HE(np.array([(.8, -7, 0), (3.0, -7, 0), (3.0, -2.6, 0), (.8, -2.6, 0)]))[:, :2])])
service = unary_union([Polygon([(-26, AL-4.2), (-19.2, AL-4.2), (-17.6, AL-1.8), (-17.6, AL+3.3), (-20.0, AL+5.3), (-27, AL+5.3)]), lane([(-21.6, AL+3.8), (-21.0, AL+7.8), (-19.2, AL+11)], 2.2)]).intersection(inside)
nook = Polygon([(-20.5, 26.4), (-13.0, 26), (-10.4, 29.4), (-10.5, 34.4), (-14, 36.9), (-20, 33.4)]).buffer(.6).intersection(inside)
playc = disc(24.6, 7.2, 6.3).intersection(inside.buffer(-.8)); court = disc(27.6, 9.0, 0)
DK = Frame(-15.0, -17.2, face(V(-.62, -.78))); deck = Polygon(DK(np.array([(-4.6, 3.0, 0), (4.6, 3.0, 0), (4.6, -4.15, 0), (-4.6, -4.15, 0)]))[:, :2]); dkl = lambda p: (np.asarray(p, float)[:2]-DK.o[:2])@rotm('z', DK.yaw)[:2, :2]   # the bay sticks out through the dome
ramp = Polygon(DK(np.array([(-1.5, 6.0, 0), (1.5, 6.0, 0), (1.5, 3.0, 0), (-1.5, 3.0, 0)]))[:, :2]); DZ = 1.05
island = Point(0, -15).buffer(2.3)
taken = road.union(curb); R = []
for nm, g, z, c in (('deck', deck, DZ, 'deck'), ('ramp', ramp, 0, 'deck'), ('plaza', plaza, .12, 'plaza'), ('walk', walk, .12, 'walk'), ('play', playc, .13, 'petal'), ('nook', nook, .10, 'soil'), ('service', service, .08, 'hatch'), ('path', paths, .125, 'walk')):
    g = (g if nm == 'deck' else g.intersection(inside)).difference(taken).buffer(-.004); R.append([nm, g, z, c]); taken = taken.union(g.buffer(.006))
lawn = inside.difference(taken).difference(island); lawn = unary_union([p for p in (lawn.geoms if hasattr(lawn, 'geoms') else [lawn]) if p.area > .25])
rng = random.Random(12); blobs = unary_union([disc(rng.uniform(-25, 36), rng.uniform(-25, 46), rng.uniform(.7, 2.6)).union(disc(0, 0, 0)) for _ in range(90)]).buffer(.6).buffer(-.6)
G = Model(); G.add(plate(road, 0, 0, 'road', smooth=30, ink=180, line=0)); G.add(plate(curb, 0, .15, 'curb', ink=40, line=1.0)); G.add(plate(island.buffer(-.3), 0, .30, 'lawn2', ink=40)); G.add(plate(island.difference(island.buffer(-.3)), 0, .26, 'curb', ink=40))
for nm, g, z, c in R:
    if nm == 'ramp': continue
    if nm == 'play': G.add(plate(g, 0, z, 'floorA' if False else 'pipe2', side='curb', ink=40)); continue
    G.add(plate(g, -.05 if nm != 'deck' else -1.0, z, c, side='hatch' if nm == 'deck' else None, ink=40))
G.add(plate(lawn.difference(blobs), 0, .14, 'lawn', side='lawndk', ink=40, line=.8), plate(lawn.intersection(blobs), .14, .14, 'lawn2', ink=180, line=0))
# play surface: two soft rubber tones
G.add(plate(disc(24.2, 7.0, 3.6).intersection(playc), .13, .134, 'doorpurple', ink=40, line=.7), plate(disc(28.2, 9.4, 1.9).intersection(playc), .134, .138, 'cloth3', ink=40, line=.7))
# drawn joints: road slabs, curb stones, paving
Z = lambda p, z: np.column_stack([p, np.full(len(p), z)])
def clipline(p, q, region, z, w):
    g = LineString([p, q]).intersection(region)
    for l in (g.geoms if hasattr(g, 'geoms') else [g]):
        if l.geom_type == 'LineString' and l.length > .1: c = np.array(l.coords); G.line(Z(c, z), w)
for i, s in enumerate(np.arange(1.2, CL.length, 3.1)): p, t = along(s); n = V(-t[1], t[0]); k = t*.12*math.sin(i*2.1); clipline(p-n*7+k, p+n*7-k, road, .004, .72)
for i in range(8): a = i*TAU/8+.2; clipline(V(0, -15)+2.3*V(math.cos(a), math.sin(a)), V(0, -15)+6.4*V(math.cos(a), math.sin(a)), road, .004, .72) if math.sin(a) < .75 else None
for ringg, step, z, w0, w1, reg in ((road.exterior, 1.35, .154, -.05, .40, curb), (road.exterior, 1.9, .124, .3, 2.0, R[3][1])):
    for s in np.arange(0, ringg.length, step):
        p, q = ringg.interpolate(s), ringg.interpolate((s+.05) % ringg.length); t = V(q.x-p.x, q.y-p.y); t /= np.linalg.norm(t)+1e-9; n = V(t[1], -t[0]); n = n if not road.contains(Point(p.x+n[0]*.1, p.y+n[1]*.1)) else -n; clipline(V(p.x, p.y)+n*w0, V(p.x, p.y)+n*w1, reg, z, .6)
pz = R[2][1].difference(Polygon(SF(np.column_stack([rr(11, 8.6, 2.6, .1, 4), np.zeros(20)]))[:, :2])); a = math.radians(-27)
for i in range(-8, 9): u = V(math.cos(a), math.sin(a)); v = V(-u[1], u[0]); c = V(11, 9); clipline(c+u*i*2.2-v*20, c+u*i*2.2+v*20, pz, .124, .55); clipline(c+v*i*2.2-u*20, c+v*i*2.2+u*20, pz, .124, .55)
for i in range(-14, 60): clipline(V(-28, 9+i*.9), V(-15, 9+i*.9), R[6][1], .084, .5)
for i in range(-14, 14): q = DK(np.array([(i*.42, -10, 0), (i*.42, 3, 0)])); clipline(q[0][:2], q[1][:2], R[0][1], DZ+.004, .5)
rampS = loft([DK(np.array(x)) for x in ([(-1.5, 3, 0), (-1.5, 6.0, 0), (-1.5, 3.0, DZ)], [(1.5, 3, 0), (1.5, 6.0, 0), (1.5, 3.0, DZ)])], 'deck', ink=30); G.add(fix_out(rampS))
for i in range(1, 6): t = i/6; W.line(DK, [(-1.5, 6-3*t, DZ*t+.012), (1.5, 6-3*t, DZ*t+.012)], .6)
say('ground', sum(len(p.P) for p in G.parts))
# ------------------------------------------------------------------ furniture
Lp = lambda x, y, f, **k: lamp_post(W, Frame(x, y, face(V(*f)), .12), **k)
p, t = along(sat(20.6)); n = V(-t[1], t[0]); q = p+n*3.45; Lp(q[0], q[1], -n)
Lp(-3.62, 6.5, (1, -.12)); Lp(3.7, -8.8, (-1, 0)); Lp(-6.1, -20.0, (.75, .65))
for y, sgn in ((27.0, -1), (31.4, 1)): p, t = along(sat(y)); n = V(-t[1], t[0]); q = p+n*3.5*sgn; Lp(q[0], q[1], -n*sgn)
p, t = along(CL.project(Point(23.2, 33))); Lp(23.2, 29.5, (0, 1)); Lp(18.2, 1.0, (-.3, 1), k=.9); Lp(20.4, 11.8, (.9, -.5), k=.8)
bench(W, SF.sub(-2.95, -5.75), tag='bench1', w=3.1); trash(W, SF.sub(-.55, -5.75, 4)); vending(W, SF.sub(4.55, -4.55, 14), 'doorteal', 'gold', 'vend1'); vending(W, SF.sub(-5.95, .9, -90), 'cloth3', 'petal', 'vend2', 'screenpink')
patio(W, SF.sub(1.9, -7.7, 20)); patio(W, Frame(15.8, 2.9, 40, .12), 'teal')
bench(W, Frame(-5.35, 1.0-2.3, 90, .14), 'bench', 2.2, 'bench2') if False else None
bench(W, Frame(20.0, 3.4, 215, .13), 'doorteal', 2.4, 'bench2'); bench(W, DK.sub(0, -1.0, 0, DZ), 'bench', 2.7, 'deckbench'); telescope(W, DK.sub(2.6, -2.4, 0, DZ))
S1 = Frame(-5.05, 7.35, 68, .12); W.add(S1, *flat(scooter())); W.cbox(S1, 0, 0, .7, 1.5, 0, .9); W.anchor('scooter', S1, (0, 0, 0))
for F, x, k, i in ((HA, .35, 'saucer', 1), (HB, .1, 'rocket', 2), (HC, .3, 'fish', 3), (HD, .3, 'robot', 4), (HE, .2, 'plain', 5), (HF, .1, 'robot', 6), (HG, .2, 'saucer', 7), (HH, .1, 'rocket', 8)): mailbox(W, F.sub(x, -5.35), k, i)
hydrant(W, Frame(7.4, 23.6, 0, .12)); hydrant(W, Frame(-3.7, -4.6, 0, .12))
# ------------------------------------------------------------------ planting: clumps that mark corners, never a scatter
P_ = lambda x, y, a=0, z=.13: Frame(x, y, a, z); ok = lambda x, y, r=.5: not road.buffer(r).contains(Point(x, y))
for x, y, s, sd, k, b in ((-6.35, 3.75, 1.2, 1, 'bush', None), (-7.35, 2.5, 1.05, 3, 'plum', 'mustard'), (-5.7, -.7, .85, 4, 'fern', None), (-6.9, -1.7, .75, 2, 'plum', None), (5.3, .5, .75, 4, 'fern', 'coral'), (13.4, -1.6, 1.0, 1, 'bush', None), (14.6, -1.2, .75, 2, 'plum', 'mustard'), (-6.7, 13.9, .85, 2, 'fern', None), (-6.2, 17.2, 1.0, 3, 'bush', 'coral'), (-7.2, 17.9, .75, 0, 'plum', None), (.6, 29.8, .9, 0, 'plum', None), (6.6, 35.4, 1.05, 1, 'fern', 'coral'), (18.6, 37.6, 1.1, 2, 'bush', None), (26.6, 37.2, 1.0, 3, 'plum', 'mustard'), (16.4, 28.0, .9, 4, 'bush', None), (11.0, 27.4, .8, 0, 'fern', None), (6.4, 21.8, .85, 1, 'bush', 'coral'),
                       (9.0, 20.4, .8, 3, 'plum', None), (-7.6, -13.6, 1.05, 4, 'bush', None), (-12, -13.4, 1.0, 0, 'fern', None), (6.0, -21.6, 1.0, 1, 'plum', 'mustard'), (-2.4, -23.6, 1.2, 2, 'bush', None), (7.2, -2.0, .8, 4, 'bush', None), (-20, 4, 1.1, 0, 'fern', 'coral'), (-15.4, 12.2, .85, 1, 'bush', None), (29.6, 2.0, 1.0, 2, 'plum', None), (31.4, 14.6, 1.1, 3, 'bush', 'coral'), (26.8, 15.6, .8, 4, 'fern', None), (18.4, -9.6, 1.05, 1, 'bush', None), (-19.4, -8.4, 1.15, 3, 'plum', None)):
    if ok(x, y): bush(W, P_(x, y, sd*47), s, sd, k, b)
for x, y, a, L, h, sd, k, b in ((-13.4, -11.6, 74, 5.0, .95, 1, 'bush', None), (-9.6, -20.0, -12, 4.2, .95, 2, 'fern', None), (-19.8, -9.8, 120, 3.8, .95, 3, 'bush', None), (-8.4, 31.2, 74, 5.6, 1.35, 4, 'fern', None), (-13.0, 25.0, 4, 5.0, 1.3, 5, 'bush', None), (20.6, 17.4, 4, 5.6, .95, 6, 'bush', 'coral'), (16.4, -14.4, 120, 3.4, .95, 7, 'plum', None)): hedge(W, P_(x, y, a), L, h, seed=sd, kind=k, berries=b)
topiary(W, P_(6.3, -4.6, 20), 'rocket', .95); topiary(W, P_(17.4, 26.4, 0), 'planet', .95); topiary(W, P_(25.7, 26.6, 0), 'rocket', .9); topiary(W, P_(-6.0, -10.7, 0), 'saucer', .9); topiary(W, P_(6.0, -10.9, 0), 'saucer', .9)
tree(W, P_(0, -15, 20, .28), 1.12, 'leafblue', 'leaf'); tree(W, P_(5.8, 43.0, 160), 1.1, 'coral', 'mustard'); tree(W, P_(-17.6, -.4, 10), 1.0, 'leaf', 'leafblue'); tree(W, P_(32.2, 17.6, 0), .95, 'leafblue', 'coral'); carport(W, P_(29.8, 23.4, 176, .12))
for x, y, s, c, sd in ((-4.75, 4.25, .7, 'coral', 0), (14.9, -3.3, .8, 'coral', 1), (-6.4, 11.9, .7, 'coraldk', 2), (26.4, 27.6, .8, 'coral', 3), (8.3, 27.0, .75, 'coral', 0), (-13.4, 16.9, .8, 'coraldk', 1), (30.6, 8.6, .85, 'coral', 2), (6.9, 20.4, .6, 'coral', 3), (-10.2, -13.2, .8, 'coral', 1)): coral_plant(W, P_(x, y, x*37), s, c, 'corallt' if c == 'coral' else 'coral', sd)
pom_tree(W, P_(30.2, -.8, 80), 1.0, 'fern', 1); pom_tree(W, P_(-7.0, 19.4, 0), .82, 'plum', 2); pom_tree(W, P_(20.4, 38.8, 40), 1.0, 'bush', 3); pom_tree(W, P_(9.6, -12.8, 20), .8, 'plum', 4)
sputnik_tree(W, P_(-5.1, -5.2, 0), .82, 'mustard', 'coral'); sputnik_tree(W, P_(15.6, -5.2, 30), .95, 'coral', 'aqua'); sputnik_tree(W, P_(-.6, 30.8, 60), .9, 'aqua', 'mustard')
gramophone(W, P_(-5.55, 2.35, 24), 1.05, 'coral', 'bone', 'mustard', 1); gramophone(W, P_(-6.6, 14.9, 60), .9, 'mustard', 'bone', 'coral', 2); gramophone(W, P_(8.6, 35.8, 10), 1.05, 'petal', 'bone', 'mustard', 3); gramophone(W, P_(4.4, -3.5, -60), .85, 'coral', 'bone', 'mustard', 4); gramophone(W, P_(-1.25, -14.1, 30, .28), .7, 'mustard', 'bone', 'coral', 5); gramophone(W, P_(-18.8, -11.4, 120), 1.1, 'petal', 'bone', 'mustard', 6); gramophone(W, P_(18.0, 39.4, 0), 1.0, 'coral', 'bone', 'mustard', 7)
lightbulb(W, P_(-7.4, 1.2, 10), .95, 1); lightbulb(W, P_(7.6, 21.2, 40), .85, 2); lightbulb(W, P_(-12.7, -12.2, 80), 1.0, 3); lightbulb(W, P_(31.6, 11.6, 0), 1.0, 4); lightbulb(W, P_(-16.4, 4.0, 0), .9, 5); lightbulb(W, P_(1.25, -15.8, 0, .28), .7, 6, light=False); lightbulb(W, P_(1.7, 30.6, 0), .9, 7)
for f, x, y, s, a, k in ((curl_plant, -4.95, 3.55, .8, 1, {}), (leafy, -6.75, 1.65, .8, 2, dict(c='plum')), (curl_plant, -5.5, 13.4, .95, 3, dict(c='stalk')), (bulb_plant, -5.0, 16.6, .9, 4, dict(tip='coral')), (leafy, -4.95, -3.3, .85, 5, {}), (bulb_plant, .95, -13.9, .75, 6, dict(tip='aqua')), (curl_plant, 6.3, 1.2, .85, 7, {}), (leafy, 4.5, -5.9, .85, 8, dict(c='leafblue')), (bulb_plant, 14.4, -2.5, .9, 9, dict(tip='petal')), (leafy, 5.2, 20.9, .75, 10, dict(c='leafblue')), (curl_plant, .1, 28.5, .95, 11, dict(c='coral', tip='mustard')), (leafy, 7.4, 36.7, .95, 12, dict(c='plum')), (curl_plant, 21.6, 38.0, 1.1, 13, {}), (bulb_plant, 19.4, 37.0, 1.0, 14, dict(tip='mustard')), (leafy, 32.0, 13.0, 1.0, 15, {}), (bulb_plant, 30.8, 3.2, .95, 16, dict(tip='coral')), (curl_plant, -20.8, 5.4, 1.0, 17, dict(c='stalk')), (bulb_plant, 9.9, 21.1, .8, 18, dict(tip='petal'))):
    if ok(x, y, .2): f(W, P_(x, y, a*47), s, seed=a, **k)
for x, y, s, c in ((-16.6, 3.0, 1.0, 'coral'), (-12.6, -13.6, .8, 'mustard'), (31.2, 5.2, .9, 'coral'), (-.4, 27.0, .8, 'petal'), (-7.9, 15.4, .7, 'mustard'), (12.4, -2.2, .75, 'coral')): mushroom(W, P_(x, y, x*30), s, c, seed=int(abs(x)))
rg_ = random.Random(31); lw = lawn.buffer(-.35); n_ = 0      # tufts and moon-daisies, in families
while n_ < 34:
    x, y = rg_.uniform(-22, 33), rg_.uniform(-24, 42)
    if not lw.contains(Point(x, y)) or any('p' in c and Polygon(c['p']).buffer(.5).contains(Point(x, -y)) if 'p' in c else math.hypot(c['c'][0]-x, c['c'][1]+y) < c['c'][2]+.3 for c in W.cols): continue
    n_ += 1
    for j in range(rg_.randint(2, 4)): q = P_(x+rg_.uniform(-.7, .7), y+rg_.uniform(-.7, .7), rg_.uniform(0, 360), .14); (tuft if (n_+j) % 3 else daisy)(W, q, rg_.uniform(.7, 1.1), seed=j+n_) if lw.contains(Point(*q.o[:2])) else None
for F, x, y, c, f, s, k in ((HA, -3.75, -4.5, 'coral', curl_plant, .55, {}), (HB, -3.4, -4.4, 'aqua', bulb_plant, .7, dict(tip='mustard')), (HB, -.35, -4.4, 'doorred', leafy, .7, {}), (HD, -3.4, -4.3, 'mustard', leafy, .8, {}), (HF, 3.5, -4.4, 'petal', bulb_plant, .8, {}), (HG, -2.0, -4.4, 'teal', curl_plant, .6, {}), (HG, 2.0, -4.4, 'teal', curl_plant, .6, {}), (HH, 3.5, -4.4, 'coral', leafy, .8, {}), (SF, 4.15, -6.4, 'teal', leafy, .8, {}), (SF, .95, -5.1, 'teal', leafy, .8, {}), (HE, 3.6, -4.4, 'coral', curl_plant, .6, {}), (HC, .6, -4.4, 'aqua', leafy, .75, {})): pot(W, F.sub(x, y), c, f, s, **k)
gnome(W, Frame(-7.6, 13.9, 60, .13)); gnome(W, Frame(7.6, 34.6, 200, .13), 'cloth3'); gnome(W, Frame(4.75, -2.5, -70, .13), 'yellow'); W.anchor('gnome', Frame(4.75, -2.5, -70, .13))
W.add(HC.sub(-.4, -4.4), *flat(scooter('petal2', 'busdk'))) if False else None
bus_stop(W, Frame(17.0, 36.0, face(V(.22, -1)), .13))
playground(W, Frame(24.0, 7.4, -18, .13)); swing(W, Frame(25.0, 12.3, 8, .13)); W.node('swingseat', Frame(25.0, 12.3, 8, 2.73), *swing_seat())
# alley, service yard and nook
# ------------------------------------------------------------------ the Saturnino Express: hot food by pneumatic tube
import tech
S0 = SF.pt(-3.6, 1.2, 0); tz = lambda F, az, R, z: F.sub(0, CY).pt(R*math.sin(math.radians(az)), -R*math.cos(math.radians(az)), z)
A_ = tz(HA, 62, 4.7, 4.7); parcel_tube(W, [(S0[0], S0[1], 5.3), (S0[0]-.2, S0[1]+.1, 6.9), (S0[0]-2.6, S0[1]+.6, 7.7), (.4, 12.2, 7.5), (-2.9, 11.6, 6.6), tuple(A_+(V(-3.6, 11.9, 5.3)-A_)*.45), tuple(A_)], 'one')
S1_ = SF.pt(-2.2, 2.6, 0); C_ = tz(HC, 48, 4.1, 4.0); B_ = tz(HB, 64, 2.4, 5.4); parcel_tube(W, [(S1_[0], S1_[1], 5.3), (S1_[0], S1_[1]+.3, 6.9), (S1_[0]-.9, S1_[1]+3.0, 7.7), (3.3, 21.0, 7.6), (-.2, 22.6, 6.6), tuple(B_+(V(-1.6, 22.8, 5.9)-B_)*.5), tuple(B_)], 'two')
for x, y, z in ((-3.35, 11.7, 6.45), (4.35, 18.6, 7.62)): mast(W, x, y, z)
hatch(W, Frame(-24.95, AL, 90, .08)); W.cbox(Frame(-24.95, AL, 90, 0), 0, 0, 4.4, .7, 0, 3.4)
pipe(W, I, [(-24.7, 11.6, .5), (-24.3, 7, .5), (-23.6, 1, .5), (-22.4, -4, .5), (-22.4, -4, 0)], .20); pipe(W, I, [(-24.8, 11.6, 1.05), (-24.4, 7, 1.05), (-23.7, 1, 1.05), (-22.9, -2.4, 1.05), (-23.4, -2.6, 2.2)], .13, 'pipe2'); pipe(W, I, [(-24.8, 19.4, .55), (-24.1, 23, .55), (-23.7, 24.2, .55), (-23.7, 24.2, 3.2), (-19.6, 25.0, 3.2), (-13.0, 25.9, 3.2), (-13.0, 25.9, 0)], .18, 'pipe'); W.ccyl(I, -13.0, 25.9, .25, 0, 3)
for x, y, s, yaw, z in ((-20.4, 19.8, .9, 12, 0), (-19.4, 20.2, .8, -8, 0), (-20.1, 20.0, .72, 30, .9), (-18.6, 12.1, .85, 20, 0), (-16.6, 27.0, .8, 5, 0)): F = Frame(x, y, yaw, .10+z); W.add(F, *crate(s)); W.cbox(F, 0, 0, s, s, 0, s)
for x, y in ((-22.6, 12.3), (-21.9, 12.0)): F = Frame(x, y, 0, .08); W.add(F, cyl(.34, 1.0, 'hazard', 12, bev=.03), *[cyl(.36, .06, 'hazardk', 12).move(0, 0, z) for z in (.3, .64)]); W.ccyl(F, 0, 0, .36, 0, 1.0)
W.add(Frame(-13.2, AL, 0, .1), box(1.0, 1.0, .05, 'metaldk'), *[box(.05, .9, .06, 'steel', hull=.4, line=.5).move(-.4+i*.16, 0, .01) for i in range(6)]); trash(W, Frame(-8.9, 14.05, 180, .13))
NK = Frame(-15.2, 31.0, -30, .10); W.add(NK, plate(Polygon(rrect(3.6, 2.7, .3, 3)), 0, .025, 'reddk', ink=40), plate(Polygon(rrect(3.0, 2.1, .3, 3)), .025, .032, 'gold', ink=40, line=.6), plate(Polygon(rrect(2.7, 1.8, .25, 3)), .032, .036, 'fascia', ink=180, line=0)); couch(W, NK.sub(0, 1.4)); tv(W, NK.sub(.3, -1.7, 180)); W.anchor('nook', NK, (0, 0, 0))
F = NK.sub(1.9, 1.2, -20); W.add(F, *crate(.6)); W.cbox(F, 0, 0, .6, .6, 0, .6); W.add(F.sub(z=.6), cyl(.14, .02, 'white', 10), cyl(.05, .13, 'red', 8, .06).move(.2, .1, 0)); gnome(W, NK.sub(-2.0, .2, 70), 'cloth4', 1.0); gnome(W, NK.sub(-2.2, -.4, 80), 'petal', .8); gnome(W, NK.sub(-1.9, .75, 60), 'cloth5', 1.15)
po = [(-18.6, 32.0, 3.3), (-14.2, 34.2, 3.4), (-10.9, 32.2, 3.3), (-13.4, 27.6, 3.2), (-18.6, 32.0, 3.3)]; string_lights(W, po, 6); [(W.add(Frame(x, y, 0, .1), cyl(.05, z-.05, 'wood', 6)), W.ccyl(I, x, y, .1, 0, 3)) for x, y, z in po[:4]]
sg = Frame(-19.9, 22.7, 75, .1); W.add(sg, bevel(box(.9, .05, .42, 'wood'), .02).move(0, 0, .95), cyl(.04, 1.2, 'wooddk', 6), box(.6, .02, .05, 'offwhite', hull=0, line=0).move(0, -.035, 1.2), box(.42, .02, .05, 'offwhite', hull=0, line=0).move(0, -.035, 1.08)); W.anchor('nooksign', sg, (0, -.4, 0))
# back garden behind the first house
GD = Frame(-18.8, 7.4, 0, .13); W.add(GD, plate(sbox(-2.6, -1.6, 2.6, 1.6), 0, .10, 'soil', ink=40), *[box(5.3, .09, .16, 'wood').move(0, y, 0) for y in (-1.62, 1.62)], *[box(.09, 3.3, .16, 'wood').move(x, 0, 0) for x in (-2.62, 2.62)])
for i in range(4):
    for j in range(3): F = GD.sub(-1.9+i*1.25, -1.0+j*1.0, i*37+j*80, .08); (leafy if (i+j) % 3 == 0 else bulb_plant if (i+j) % 3 == 1 else mushroom)(W, F, .5, seed=i*3+j)
W.anchor('garden', GD, (3.2, 0, 0), -90); W.anchor('deck', DK, (0, 1.4, DZ)); W.anchor('decklook', DK, (0, -5, DZ))
# deck railing at the glass, lights at ankle height
for x in np.linspace(-4.3, 4.3, 7): W.add(DK.sub(x, -3.9, 0, DZ), box(.09, .09, 1.0, 'lampdk'))
W.add(DK, tube([(-4.4, -3.9, DZ+1.0), (4.4, -3.9, DZ+1.0)], .06, 'lamp', 8), tube([(-4.4, -3.9, DZ+.5), (4.4, -3.9, DZ+.5)], .035, 'lampdk', 6)); W.cbox(DK, 0, -3.9, 9.6, .2, DZ, DZ+1.06)
for x in (-4.5, 4.5): W.cbox(DK, x, -.4, .14, 6.9, DZ, DZ+1.0); W.add(DK, tube([(x, -3.9, DZ+1.0), (x, 2.9, DZ+1.0)], .06, 'lamp', 8), *[box(.09, .09, 1.0, 'lampdk').move(x, y, DZ) for y in (-2.2, -.5, 1.2, 2.9)])
for sx in (-1, 1):
    W.cbox(DK, sx*3.0, 2.95, 3.0, .14, DZ, DZ+1.0); W.add(DK, tube([(sx*4.5, 2.95, DZ+1.0), (sx*1.6, 2.95, DZ+1.0)], .06, 'lamp', 8), *[box(.09, .09, 1.0, 'lampdk').move(sx*x, 2.95, DZ) for x in (1.6, 3.0)]); W.lamp(DK, (sx*3.6, 1.8, DZ+.5), 3.4, .45); W.add(DK.sub(sx*4.1, 2.4, 0, DZ), cyl(.14, .34, 'lamp', 8), cyl(.12, .10, 'lampglow', 8, glow=1).move(0, 0, .34)); W.glowat(DK, (sx*4.1, 2.4, DZ+.42), .7)
# kerbside odds and ends
W.add(Frame(-1.2, 12.6, 20, .0), cyl(.46, .02, 'hatch', 16, ink=40), cyl(.34, .03, 'metaldk', 16, ink=40, line=.7)); W.add(Frame(6.2, 21.2, 0, 0), cyl(.46, .02, 'hatch', 16), cyl(.34, .03, 'metaldk', 16, line=.7))
bd = Frame(23.0, 1.2, 24, .14); W.add(bd, plate(Polygon(rrect(.34, 1.15, .16, 4)), .10, .15, 'petal', ink=40), box(.24, .24, .05, 'black').move(0, -.34, .05), box(.24, .24, .05, 'black').move(0, .34, .05), *[cyl(.10, .03, 'screen', 10, glow=1, hull=.4).move(0, y, .02) for y in (-.34, .34)]); W.anchor('board', bd, (0, 0, 0))
ball_ = Frame(27.0, 5.0, 0, .13)
say('props', len(W.static.parts))
# ------------------------------------------------------------------ envelope
dm = Model(); dome(W, D, gp, dm, DK.pt(0, -4.5, 0), dkl); portal(W, GF)
for i in range(0, 96, 2):
    A0 = [(i, i+2)] if abs(dkl(D.p((i+1)/96*TAU, 0))[0]) > 9 or dkl(D.p((i+1)/96*TAU, 0))[1] > 5 else [(i+k/4, i+(k+1)/4) for k in range(8)]
    for u, v in A0:
        lx = dkl(D.p((u+v)/192*TAU, 0))
        if len(A0) > 1 and abs(lx[0]) < 4.35 and lx[1] < 3: continue
        W.cols.append(dict(p=[[round(float(D.c[0]+(D.r[0]+o)*math.cos(a)), 3), round(float(-(D.c[1]+(D.r[1]+o)*math.sin(a))), 3)] for a, o in ((u/96*TAU, -.3), (v/96*TAU, -.3), (v/96*TAU, 2), (u/96*TAU, 2))], y0=-1, y1=30, t='dome')) if np.hypot(*(D.p((i+1)/96*TAU, 0)[:2]-gp)) > 4.2 else None
hull = Polygon(D.ring(1, 72, 16)).difference(Polygon(D.ring(1, 72, .6))); dm.add(plate(hull, -1.6, -1.2, 'bulk3', ink=30)); r = random.Random(4)
for i in range(70):   # vents, boxes and marker lights on the outer hull
    a = r.random()*TAU; o = r.uniform(3, 13); F = Frame(D.c[0]+(D.r[0]+o)*math.cos(a), D.c[1]+(D.r[1]+o)*math.sin(a), math.degrees(a), -1.2); k = r.random(); s = r.uniform(.6, 1.6)
    if abs(dkl(F.o)[0]) < 7 and -7 < dkl(F.o)[1] < 5: continue
    dm.add(*( [box(1.6*s, 1.1*s, .7*s, 'bulk2')] if k < .4 else [cyl(.6*s, .8*s, 'bulk', 10), lathe([(.8*s, .8*s), (.3*s, 1.2*s)], 'bulk2', 10)] if k < .7 else [cyl(.06, 2.6*s, 'beam', 5), ball(.12, 'red', 6, 5, glow=1).move(0, 0, 2.6*s)]), xf=F)
q = np.linspace(0, 1, 12)[:, None]   # the bay's own window frame
for sx in (-1, 1): dm.add(sweep((1-q)**2*V(sx*4.55, -4.05, DZ-.3)+2*q*(1-q)*V(sx*4.55, -4.25, 6.4)+q*q*V(sx*4.55, .2, 7.7), rrect(.34, .34, .08, 1), 'beam', up=(1, 0, 0), smooth=25, ink=30), xf=DK)
dm.add(sweep(np.array([(-4.7, .1, 7.7), (4.7, .1, 7.7)]), rrect(.42, .42, .10, 1), 'beam', ink=30), xf=DK)
say('dome')

# ================================================================== bake
def region_height(X, Y):
    h = np.full(X.shape, .14); kind = np.zeros(X.shape, int)
    for g, z in [(road, 0.), (curb, .15), (island, .28)]+[(g, z) for nm, g, z, c in R if nm != 'ramp']: h[shapely.contains_xy(g, X, Y)] = z
    q = (np.stack([X, Y], -1)-DK.o[:2])@rotm('z', DK.yaw)[:2, :2]; m = (np.abs(q[..., 0]) < 1.5) & (q[..., 1] > 3.0) & (q[..., 1] < 6.0); h[m] = (DZ*(6-q[..., 1])/3)[m]
    s = (np.stack([X, Y], -1)-SF.o[:2])@rotm('z', SF.yaw)[:2, :2]; m = (np.abs(s[..., 0]) < 5.2) & (np.abs(s[..., 1]) < 4.0); h[m] = .165; return h
W.static.build(1.4); G.build(3.0); dm.build(9.0)
if '--stats' in sys.argv:
    from collections import Counter
    n0, n1 = Counter(), Counter()
    for q in W.static.parts: k = NAMES[q.c[0]]; n0[k] += len(q.P); n1[k] += 1
    print([(k, v, n1[k]) for k, v in n0.most_common(40)]); print('sum before tess', sum(n0.values()))
say('built', len(W.static.P), 'static tris', len(W.static.L), 'lines', len(G.P), 'ground', len(dm.P), 'dome')
ALL = np.concatenate([W.static.P[W.static.F[:, 0, 2] < .5], G.P]); kit.bvh_of(ALL); LM = np.array(W.lamps)
up, un, inv = uniq(W.static.P, W.static.N); say(len(up), 'unique verts'); rays = 10 if FAST else 30
ao = np.ones(len(up)) if DRAFT else par(kit._ao_job, up, un, rays, 1.5); W.static.AO = np.clip(1-(1-ao[inv])*1.05, .22, 1).reshape(-1, 3); say('ao')
wm = np.zeros(len(up)) if DRAFT else par(kit._lamp_job, up, un, LM); W.static.F[..., 0] = np.clip(wm[inv], 0, 1).reshape(-1, 3); say('lamps', len(LM))
X0, Y0, SX, SY = -27., -28., 66., 80.; N = 512 if FAST else 1536; gx, gy = np.meshgrid(X0+(np.arange(N)+.5)/N*SX, Y0+(np.arange(N)+.5)/N*SY); hh = region_height(gx, gy)
if not DRAFT:
    KEY = V(.50, -.22, .80); KEY /= np.linalg.norm(KEY)
    def shade_job(a):
        P, _ = a; b = kit._B['b']; o = np.empty(len(P)); k = Vector(KEY)
        for i in range(len(P)): o[i] = b.ray_cast(Vector(P[i]), k, 30)[3] is None
        return o
    pts = np.stack([gx, gy, hh+.03], -1).reshape(-1, 3); ins = shapely.contains_xy(inside.buffer(.5), pts[:, 0], pts[:, 1]); nn = np.tile(V(0, 0, 1), (len(pts), 1)); sun = np.ones(len(pts)); sun[ins] = par(shade_job, pts[ins], nn[ins], chunks=32)
    say('key shadow'); M = N//2; sub = np.zeros((N, N), bool); sub[::2, ::2] = True; sb = sub.reshape(-1) & ins; w2 = np.zeros(len(pts)); a2 = np.ones(len(pts)); w2[sb] = par(kit._lamp_job, pts[sb], nn[sb], LM, chunks=32); say('ground lamps'); a2[sb] = par(kit._ao_job, pts[sb], nn[sb], 10 if FAST else 22, 1.3, chunks=32); say('ground ao')
    from scipy.ndimage import zoom, gaussian_filter
    upz = lambda a, s: gaussian_filter(np.repeat(np.repeat(a.reshape(N, N)[::2, ::2], 2, 0), 2, 1), s)
    img = np.stack([np.clip(upz(w2, 1.6), 0, 1), gaussian_filter(sun.reshape(N, N), .8), np.clip(upz(a2, 1.3), .25, 1)], -1); Image.fromarray((img[::-1]*255).round().astype(np.uint8)).save(OUT+'/ground.png', optimize=True)    # row 0 = far north = smallest z
hs = region_height(*np.meshgrid(X0+(np.arange(1024)+.5)/1024*SX, Y0+(np.arange(1024)+.5)/1024*SY)); Image.fromarray((np.clip(hs, 0, 2.55)*100).round().astype(np.uint8)[::-1]).save(OUT+'/height.png', optimize=True); say('maps')

# ================================================================== export
def chunks(m, name, g, size=20.):
    c = m.P.mean(1)[:, :2]; k = np.floor((c-V(-27, -28))/size).astype(int); l = m.L.mean(1)[:, :2]; kl = np.floor((l-V(-27, -28))/size).astype(int)
    for i, j in sorted({tuple(x) for x in k}): g.add('%s_%d_%d' % (name, i, j), m, (k == (i, j)).all(1), (kl == (i, j)).all(1))
g = GLB(); chunks(W.static, 'town', g); chunks(G, 'ground', g, 30.); g.add('dome', dm)
wm_ = Model()
P, N_, S_, C, F_, A_ = [], [], [], [], [], []
for q in W.win.parts: m = Model(); m.add(q); m.build(9); m.F[..., 0] = q.win/255; P.append(m.P); N_.append(m.N); S_.append(m.S); C.append(m.C); F_.append(m.F); A_.append(m.AO)
w = Model(); w.P, w.N, w.S, w.C, w.F, w.AO = map(np.concatenate, (P, N_, S_, C, F_, A_)); w.L = np.zeros((0, 2, 3)); w.LW = np.zeros((0, 2, 2)); g.add('windows', w)
sg_ = Model(); [sg_.add(q[1], xf=q[0]) for q in W.glass if len(q) == 2]; sg_.build(9); g.add('shopglass', sg_, ink=False)
bb_ = Model(); [bb_.add(q, xf=F) for F, q in W.bubble]; bb_.build(9); g.add('bubbles', bb_, ink=False)
def selfao(m, floor=None, far=.9):
    P = m.P if floor is None else np.concatenate([m.P, np.array([[(-9, -9, floor), (9, -9, floor), (9, 9, floor)], [(-9, -9, floor), (9, 9, floor), (-9, 9, floor)]], float)]); kit.bvh_of(P); u, n_, iv = uniq(m.P, m.N); a = par(kit._ao_job, u, n_, 12 if FAST else 28, far, chunks=8); m.AO = np.clip(1-(1-a[iv]), .3, 1).reshape(-1, 3)
for n, (m, piv, yaw) in W.dyn.items(): m.build(1.2); selfao(m); g.add(n, m, t=tuple(piv), extras={'yaw': math.radians(yaw)})
for q in W.glass:
    if len(q) == 3: m = Model(); m.add(q[1]); m.build(9); g.add(q[2]+'_glass', m, t=tuple(W.dyn[q[2]][1]), extras={'yaw': math.radians(W.dyn[q[2]][2])}, ink=False)
g.save(OUT+'/town.glb'); say('town')
g = GLB(); far = {'hab0': habitat(0, 1), 'hab1': habitat(1, 5), 'hab2': habitat(0, 9), 'hab3': habitat(1, 14), 'arc': ring_station(), **{'ship%d' % i: ship(i) for i in range(4)}, 'sat': satellite()}
for n, q in far.items(): m = Model(); m.add(*flat(q)); m.build(400); g.add(n, m)
g.save(OUT+'/far.glb')
g = GLB()
for n, q in {'shuttle': bus.bus_body(), 'scooterpink': scooter('petal', 'pipdk')}.items(): m = Model(); m.add(*flat(q)); m.build(.9); selfao(m, 0., 1.2); bus.warm_inside(m) if n == 'shuttle' else None; g.add(n, m)
m = Model(); m.add(*bus.bus_glass()); m.build(9); g.add('shuttle_glass', m, ink=False)
g.save(OUT+'/movers.glb')
g = GLB()
for n, f in {**GEAR, 'hovercar': hovercar}.items(): m = Model(); m.add(*flat(f())); m.build(9); selfao(m); g.add(n, m)
g.save(OUT+'/gear.glb')
route = [g3((*along(s)[0], 0)) for s in np.arange(0, CL.length, 1.5)]
json.dump(dict(cols=W.cols, anchors=W.anch, glow=W.glow, windows=W.nwin, rect=[X0, -(Y0+SY), SX, SY], dome=dict(c=[D.c[0], -D.c[1]], r=D.r.tolist(), h=D.h), road=route, tubes=W.tubes, arrow=W.arrow, lamps=[[round(float(x), 2) for x in (l[0], l[2], -l[1], l[3], l[4])] for l in W.lamps]), open(OUT+'/town.json', 'w'), separators=(',', ':'))
say('done', len(W.cols), 'colliders', W.nwin, 'windows')
