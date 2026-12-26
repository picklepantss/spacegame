"""Number 6. The Hamiltons' ship.

It hasn't gone anywhere for ninety years. It was built to carry six people and a goat; it has had a family in it ever since, and every lot of them has
bolted something on. From the pavement you can read who did what:

  the hull          great-grandad's. One skin round the bridge (the living room), the galley and the companionway, standing on a dark foot
  the captain's     hung out over the front door on a landing leg, so that whoever was in charge could see who was ringing
  Ham's cabin       new, by which everyone means eleven years old. It doesn't quite match
  the blister       the oldest part, off some other ship altogether. Dad is up there now
  the slide         emergency exit. There has been one emergency, and it was that nobody had used the slide

 ground floor   living room with the booth | hall with the stairs | kitchen and laundry corner
 upstairs       Ham's room (and the balcony) | parents | bathroom | landing
"""
from craft import *
from cabin import *
from kit import _quads as _q
from homely import cold, washball, elbow, jar, jarlid, boxofbits, goggle, bunk, playset, thinkbox, wardrobe, treasures, mess, ceilingstars, paper_, picture, den, plate_
from rooms import coats, bathroom, mobile, bowl
from shell import partition
from flora import mushroom, tuft
import backs

BATH = 3.35                                              # where the bathroom starts. Everything this side of it is landing
UP, ZU, ZE = 3.24, 2.92, 2.12                            # the upstairs floor; where the cabins start; where the upper hull laps over the lower one
def home(W, F, num=6, dx=2.75, rooms=True):
    f, fe = UP-ZU, UP-ZE; W.static.grp = 0
    TIN = dict(coat=((.94, 'craftr'), (1.01, 'trim')))
    A = Craft(W, F, -5.8, -5.0, 1.1, 1.4, 0, 3.20, r=(1.75, 1.55, .55, 1.25), inside=('deckinl', 'cabinll', 'trim', 'cabinl', 'cabinc'), **TIN)          # the bridge
    B = Craft(W, F, .6, -2.3, 5.4, 6.9, 0, 3.20, r=(.55, .70, 1.5, .55), inside=('deckin', 'cabinhl', 'trim', 'cabinh', 'cabinc'), **TIN)                 # the companionway
    C = Craft(W, F, -5.2, .9, 1.1, 6.9, 0, 3.17, r=(.6, .55, .55, 1.6), inside=('deckink', 'cabinkl', 'trim', 'cabink', 'cabinc'), **TIN)                # the galley
    D = Craft(W, F, -3.3, -4.0, 1.35, 1.5, ZU, 3.3, r=(1.5, 1.25, .55, .9), c=SLATE, up=True, tuck=.26, fl=f, inside=('deckinb', 'cabinbl', 'trim', 'cabinb', 'cabinc'))
    P = Craft(W, F, .85, -4.5, 5.9, 1.5, ZU, 3.65, r=(1.35, 1.75, 1.3, .55), c=HONEY, up=True, fl=f, inside=('deckinp', 'cabinpl', 'trim', 'cabinp', 'cabinc'))
    E = Craft(W, F, -2.9, 1.0, 5.45, 6.95, ZE, ZU+3.3-ZE, c=SLATE, r=(1.0, .55, 1.55, 1.6), prof=hullprof(ZU+3.3-ZE, 0, .05, .10, 1.05, sw=.03), fl=fe, dado=fe+.96, inside=('deckin', 'cabinhl', 'trim', 'cabinh', 'cabinc')); E.up = True; E.foot = 0
    # ---------------------------------------------------------------- windows and doors
    nose = (A.on(7, -1.75)-A.Lt, A.on(3, .30)); A.bay(*nose, .58, 2.30, .50, 0, deep=.26)
    G = lockdoor(B, B.on(1, dx-.6-.55), num=num, name='front%d' % num); W.anchor('door%d' % num, G, (0, -.55, 0))
    [B.bay(B.on(3, 3.0+i*.98), B.on(3, 3.56+i*.98), 1.22+i*.26, 1.78+i*.26, .275, lip=.06, splay=.05) for i in range(3)]; B.bay(B.on(5, 1.15), B.on(5, 2.35), 1.08, 2.28, .60)
    C.bay(C.on(7, 1.1), C.on(7, 3.1), 1.20, 2.26, .42); C.bay(C.on(5, 2.9), C.on(5, 4.45), 1.20, 2.26, .42)
    D.bay(D.on(0, .75), D.on(2, -.70), f+.70, f+1.98, .50, 1); door2(D, D.on(7, 2.0), 1.20, 1.95, 'trimdk', 'hatch', plates=False, glass=True, reveal='craftb'); W.add(F, D.lipof(rwin(D.on(7, 1.40), D.on(7, 2.60), f, f+1.95, .552, .0, 7), .02, .11, 'trim', .045)); W.anch['auto_hatch'].update(how='split', near=1.5, h=1.95); D.holes.append((D.on(7, 1.3), D.on(7, 2.7), .3, 2.4))
    P.bay(P.on(0, .85), P.on(2, -.95), f+.66, f+2.02, .52); P.bay(P.on(3, 1.2), P.on(3, 3.0), f+.86, f+1.98, .44, 2)
    E.bay(E.on(6, .5), E.on(7, 1.2), fe+.9, fe+2.0, .42, 2); E.bay(E.on(3, 1.8), E.on(3, 3.7), fe+.86, fe+1.98, .44); E.bay(E.on(5, 3.9), E.on(5, 5.2), fe+1.1, fe+1.96, .40, 3)
    # ---------------------------------------------------------------- ways through
    lb = Pass(.85, -.75, 1.9, 2.20, .06, 90, r=.55); lk = Pass(-1.1, 1.15, 2.4, 2.20, .06, r=.60); kb = Pass(.85, 2.7, 1.3, 2.12, .06, 90); hd = Pass(.15, 1.25, 1.15, 2.10, UP); pd = Pass(2.45, 1.25, 1.15, 2.10, UP); bd = Pass(1.95, 4.80, 1.1, 2.10, UP, 90)
    lb.through(A, B); lk.through(A, C); kb.through(B, C); hd.through(D, E); pd.through(P, E)
    well = box(1.42, 3.95, .9, 'cabinh').move(4.30, 3.475, 2.62); ca, cb, cc, cd, cp, ce = (q.cavity(.03) for q in (A, B, C, D, P, E)); L = lambda *w: [q.cutter() for q in w]
    A.raise_(cb, cc, *L(lb, lk)); B.raise_(ca, cc, well, *L(lb, kb)); C.raise_(ca, cb, *L(lk, kb)); D.raise_(cp, ce, *L(hd)); P.raise_(cd, ce, *L(pd)); E.raise_(ca, cb, cc, cd, cp, well, *L(hd, pd))
    [w.line(W, F, lit=w in (lb, lk)) for w in (lb, lk, kb, hd, pd)]
    [q.walls() for q in (A, B, C)]; [q.walls(UP-.1) for q in (D, P, E)]; A.roof(.8); C.roof(.8); [q.roof(.9) for q in (D, P, E)]
    for x0, y0, x1, y1 in ((-3.2, -4.1, 5.8, 1.5), (-2.8, 1.5, 3.55, 6.8), (3.55, 5.45, 5.3, 6.8), (5.0, 1.5, 5.3, 5.45)): W.cbox(F, (x0+x1)/2, (y0+y1)/2, x1-x0, y1-y0, ZU, UP, 'floor')
    W.floors += [(F, q.p, q.z, q.z+q.H) for q in (A, B, C, D, P)]+[(F, E.p, ZU, ZU+3.3)]
    # ---------------------------------------------------------------- the outside of it
    low = Ship(A, B, C); low.stripe(1.075, .026, 'craftr', also=(E, P, D)); low.underlight(c='glowwarm')
    A.visor(nose[0]+.10, nose[1]-.10, 2.44, .34, .30, light=.34); P.visor(P.on(0, 1.05), P.on(2, -1.15), f+2.14, .26, .26, c='craftplt', light=.24); D.visor(D.on(0, .95), D.on(2, -.90), f+2.10, .24, .24, c='craftblt', light=.22)
    for q, t in ((A.on(1, .15), -.10), (A.on(1, -.15), .10)): A.blade(q, .60, 2.28, tilt=t)
    # the captain's cabin stands on one of the legs it landed on
    leg(W, F.sub(5.15, -3.95), ZU+.12)
    for x in (1.95, 3.55): W.add(F, cyl(.19, .05, 'trim', 24, bev=.012).move(x, -3.45, ZU-.03), cyl(.135, .02, 'glowwarm', 20, glow=1, hull=0).move(x, -3.45, ZU-.042).set(line=0)); W.lamp(F, (x, -3.45, ZU-.35), 3.9, .27); W.glowat(F, (x, -3.45, ZU-.1), .26); W.disc(F, x, -3.45, .032, 1.25, .46, 'pave')
    blister(W, F.sub(3.25, -.75), 6.45)
    H = B.frm(B.on(1, 4.45-.6-.55), 1.3); H = Frame(H.o[0], H.o[1], H.yaw, 0, H.p); console(W, H, num); skin(W, F, A, B, C, D, P, E); roofdeck(W, F, A, D)
    W.goalwall = C.frm(C.on(5, 1.0), 0); chalkgoal(C, C.on(5, 1.0)); goallight(W, C.frm(C.on(5, 1.0)+.05, 2.30))
    if rooms: fitout(W, F, num, dx, dict(A=A, B=B, C=C, D=D, P=P, E=E), dict(lb=lb, lk=lk, kb=kb, hd=hd, pd=pd, bd=bd))
    W.static.grp = 0; return dict(A=A, B=B, C=C, D=D, P=P, E=E, G=G)
def chalkgoal(C, u):
    """between the two kitchen windows, where a wall ought to be. The vent's in goal"""
    L = []; keep = backs.tube, backs.front, backs.at; backs.tube = lambda P, w, *a, **k: (L.append(LineString([(u+p[0], max(p[2], .16)) for p in P]).buffer(w*1.35, join_style='round')), Soup(np.zeros((0, 3, 3)), 'bone'))[1]; backs.front = lambda p, *a, **k: Soup(np.zeros((0, 3, 3)), 'bone')
    class T: add = lambda s, F, *q: None
    grille(C, u, .62, 1.0, .30, 3, 'craft'); backs.goal(T(), None); backs.tube, backs.front, backs.at = keep
    for s in (-1, 1): L.append(Point(u+s*.19+.03, 1.0).buffer(.05))
    C.decal(unary_union(L), 'chalk', .010, .22, glow=1)
def goallight(W, H):
    """so that it doesn't have to stop when it gets dark. It's always dark"""
    W.add(H, cyl(.095, .03, 'trim', 20, bev=.008).rot('x', 90).move(0, .005, 0), tube([(0, 0, 0), (0, -.14, .10), (0, -.32, .19), (0, -.48, .15), (0, -.54, .02)], .021, 'trim', 10, smooth=80, ink=180), lathe([(.045, .05), (.075, .03), (.10, -.02), (.215, -.13), (.235, -.165), (.225, -.170), (.205, -.135), (.09, -.03)], ['enam', 'enam', 'enam', 'trim', 'trim', 'enamc', 'enamc'], 26, smooth=60, ink=180, caps=(False, False)).move(0, -.54, 0), gball(.070, 'glowwarm', 14, 10, glow=1, hull=.3).move(0, -.54, -.115).set(line=0)); W.lamp(H, (0, -.78, -.52), 3.6, .38); W.glowat(H, (0, -.56, -.14), .32)
def near_s(q, x, y, z=1.2):
    """how far round a room's wall you are, when you're standing at this bit of it"""
    t = np.arange(0, q.Lt, .02); P = q.inn(np.column_stack([t, np.full(len(t), z), 0*t])); return float(t[np.argmin(np.hypot(P[:, 0]-x, P[:, 1]-y))])
def stripes(D, q0, q1, z=1.06, r=.30):
    """three of them, side by side, with a proper corner in"""
    top = D.H-D.cl-D.cove-.09
    for i, c in enumerate(('enam', 'crafto', 'enamy')):
        d = .078*(i+.5); t = np.linspace(0, math.pi/2, 9); zz = z+d; R = r+(.234-d)*1.; x = q0+(.234-d); L = [(q1, zz), *[(x+R-R*math.sin(a), zz+R-R*math.cos(a)) for a in t], (x, top)]; D.mural(LineString(L).buffer(.037, cap_style='flat', join_style='round'), c, .006)
def bathwalls(W, E):
    """the bathroom's half of the ship is aqua"""
    a, b = near_s(E, 1.95, 6.6), near_s(E, -2.6, BATH); f = E.fl; g = sbox(a, f, b, E.dado).union(sbox(a, E.dado+.05, b, E.H-E.cl-E.cove-.08)); lo = g.intersection(sbox(a, 0, b, E.dado+.02)); hi = g.difference(sbox(a, 0, b, E.dado+.02))
    for u, v, z0, z1, r in ((E.on(6, .5), E.on(7, 1.2), f+.9, f+2.0, .42), (E.on(5, 3.9), E.on(5, 5.2), f+1.1, f+1.96, .40)): o = Polygon(rwin(u-.02, v+.02, z0-.02, z1+.02, r+.02, r+.02, 6)); lo, hi = lo.difference(o), hi.difference(o)
    E.mural(lo, 'cabinwl', .018); E.mural(hi, 'cabinw', .018)
def gaps_(q, *ws):
    """where a room's walls have ways through them, along its own outline"""
    return [(a-.02, b+.02) for a, b, h in q.gaps if h > 2.3]
def fitout(W, F, num, dx, S, N):
    A, B, C, D, P, E = (S[k] for k in 'ABCDPE'); lb, lk, kb, hd, pd, bd = (N[k] for k in ('lb', 'lk', 'kb', 'hd', 'pd', 'bd')); W.static.grp = num; G = F.sub(0, 0, 0, .06); U = F.sub(0, 0, 0, UP); ang = lambda r, a: (r*math.cos(math.radians(a)), r*math.sin(math.radians(a)))
    # the light that lies along the top of every wall
    A.cornice(.42); C.cornice(.40); B.cornice(.40); D.cornice(.30, 3.0); P.cornice(.36); E.cornice(.34, skip=[(E.on(6, .3), E.on(7, 3.6))] if False else ())
    # ---------------------------------------------------------------- the living room
    T = G.sub(-2.35, -2.05); ringrug(W, T, 2.35, ('plusht', 'plushc', 'plushb', 'plushc', 'plusht'), z=0.); booth(W, T); tulip(W, T); supper(W, T.sub(0, 0, 0, .72), 1.0, 0, (58, 90, 121)); BK = T.sub(*ang(1.50, 121), 31, .455); W.add(BK, bevel(box(.40, .30, .055, 'enam'), .01), bevel(box(.36, .32, .05, 'enamc'), .01).rot('z', 8).move(0, 0, .057), bevel(box(.38, .30, .06, 'enamt'), .01).rot('z', -5).move(0, 0, .109)); halo(W, T, 2.84, 1.12, top=A.H-A.cl-.06-.012); [W.add(T.sub(0, 0, i*36+18), box(1.15, .020, .004, 'cabinr', hull=0, line=0).move(1.95, 0, 2.846)) for i in range(10)]
    windowseat(W, G.sub(-2.05, -4.38, 180)); ringtelly(W, G.sub(-4.74, -3.88, 146)); picture(W, G.sub(-5.46, -.70, 90, 1.12), 'photo3', 1.02, .74, 'trim')
    q = niches(W, G.sub(-3.98, .86), 2.05, 2.02, ((-.94, .10, .14, .66, 'enamt'), (.18, .94, .14, .66, 'enamy'), (-.94, -.18, .76, 1.30, 'enamb'), (-.10, .94, .76, 1.30, 'enamt'), (-.94, .94, 1.40, 1.90, 'enaml'))); stock(W, q); W.add(G.sub(-3.95, -2.95, 0), pillow(.46, .42, .13, 'plushy')); W.ccyl(G.sub(-3.95, -2.95), 0, 0, .19, 0, .11, 'low'); W.anchor('tvspot', G, (-3.95, -2.95, .12)); potted(W, G.sub(.20, -3.60, 20), .8, 'enamt')
    # the curtains were great-grandma's. She said a view was all very well
    a0, a1 = A.on(7, -1.75)-A.Lt, A.on(3, .30); rod(W, A, a0-.52, a1+.50, 2.445, .115, .021, at_=np.r_[np.linspace(a0-.46, a0-.04, 5), np.linspace(a1+.02, a1+.44, 5)]); drape(W, A, a0-.48, a0+.05, .44, 2.43, gather=0, tie=1.16, off=.115); drape(W, A, a1-.05, a1+.46, .44, 2.43, gather=1, tie=1.16, off=.115)
    for u, v in ((C.on(7, 1.1), C.on(7, 3.1)), (C.on(5, 2.9), C.on(5, 4.45))): rod(W, C, u-.03, v+.03, 1.79, .05, .009, 'trim', 'trim'); drape(W, C, u, v, 1.23, 1.785, ('curtc', 'curtclt'), off=.05, amp=.018)
    for q, u, v, z0, z1, c in ((D, D.on(0, .75), D.on(2, -.70), D.fl+.70, D.fl+1.98, ('curtc', 'curtclt')), (P, P.on(0, .85), P.on(2, -.95), P.fl+.66, P.fl+2.02, ('curtb', 'curtblt'))): rod(W, q, u-.36, v+.36, z1+.10, .095, .015); drape(W, q, u-.33, u+.10, z0-.16, z1+.09, c, 0, z0+.42, .095, .025); drape(W, q, v-.10, v+.33, z0-.16, z1+.09, c, 1, z0+.42, .095, .025)
    # ---------------------------------------------------------------- the hall
    B.hoop(5.95)
    stair(W, G.sub(4.30, 1.45)); lockers(W, G.sub(4.84, -.18, -90)); runner(W, G); terminal(W, G.sub(.94, 1.14, 90, 1.36)); [snap(W, G.sub(.94, y, 90, z), w, h, who, bk, a=a) for y, z, w, h, who, bk, a in ((.58, 1.72, .30, .36, (('skin', 0, 1.),), 'enamy', -2), (.60, 1.22, .36, .28, (('skin', -.2, .7), ('petal2', .22, .6)), 'cabinll', 3), (1.72, 1.66, .26, .26, (('sky', 0, 1.),), 'enaml', 2))]
    for y in (-1.15, 2.1, 4.6): pill(W, G, 2.35, y, 2.84, 1.25, .22, 90, .62)
    seatbox(W, G.sub(2.75, 6.22)); den(W, G.sub(4.25, 3.42, -90)); slider(W, F, kb, 'galley', ('enamc', 'enamc'), 'single', port=.24, pz=1.46, stripe=(.84, .16, 'enamy'), sticks=1)
    # ---------------------------------------------------------------- the kitchen
    K = G.sub(-2.0, 6.20); galley(W, K); n0 = len(W.static.parts); cold(W, G.sub(.26, 5.55, -78)); W.lamps[-1][4] *= .3; [setattr(q_, 'glow', 0) for q_ in W.static.parts[n0:] if q_.glow and NAMES[q_.c[0]] == 'neonteal']; elbow(W, K, z=2.80); I_ = G.sub(-2.0, 3.35); island(W, I_); [(W.add(I_.sub(x, -.85), *stool()), W.ccyl(I_, x, -.85, .2, 0, .62, 'low')) for x in (-.8, 0, .8)]
    W.add(I_, *[q.move(-.6, .05, .94) for q in bowl('enamt', .22)], *[gball(.07, c, 10, 7).move(-.6+x, .05+y, 1.02).set(line=0) for x, y, c in ((-.07, 0, 'lime'), (.07, .04, 'pep'), (0, -.07, 'mustard'))], puck(rr(.55, .36, .08), .94, .965, 'shelfin', .008).move(.5, 0, 0), cyl(.09, .10, 'crust', 14, .075).move(.42, 0, .965)); washball(W, G.sub(-4.50, 2.55, 90)); W.add(G.sub(-1.02, 6.02, 8, .955), *jar()); W.node('jarlid', G.sub(-1.02, 6.02, 8, 1.155), *jarlid()); W.anchor('jar', G, (-1.02, 6.02, .955)); W.anchor('boxes', G, (-1.05, 3.40, .94)); W.add(I_.sub(.92, .12, -14, .94), *boxofbits()); W.add(I_.sub(1.02, -.16, 22, .94), *boxofbits('coral', 'aqua'))
    pill(W, G, -2.0, 3.35, 2.81, 1.7, .24, 0, .74, 5.6); pill(W, G, -4.05, 4.5, 2.81, .55, .24, 90, .38)
    # ---------------------------------------------------------------- Ham's room
    berth(W, U.sub(.30, -2.15), D); bunk(W, U.sub(.30, -2.15), body=bunkbody); hamdesk(W, U.sub(-1.75, .74)); thinkbox(W, U.sub(-1.44, .84, -6, .74)); W.add(U.sub(-1.75, .12, 180), *swivel('plushy')); W.ccyl(U.sub(-1.75, .12), 0, 0, .22, 0, .46, 'low'); wardrobe(W, U.sub(.79, -.12, -90), cr=lambda a, b, c, d, r: rr(b-a, d-c, r, (a+b)/2, (c+d)/2, 6), c=('enamt', 'cabinn', 'shelfin')); treasures(W, U.sub(-2.83, -.38, 90), body=shelfbody); playset(W, U.sub(-1.02, -3.26, 180)); bean(W, U.sub(-1.42, -1.66)); W.add(U.sub(-.74, -1.92), pillow(.52, .48, .16, 'plush')); W.ccyl(U.sub(-.74, -1.92), 0, 0, .24, 0, .16, 'low'); ringrug(W, U.sub(-1.15, -2.05), 1.12, ('plushy', 'plushc', 'plush', 'plushy'), z=0.); mess(W, U); mobile(W, U.sub(.20, -2.75, 0, 2.62), .68); ceilingstars(W, U.sub(.05, -1.75), 2.665)
    pill(W, U, -.75, .25, 2.64, .60, .22, 0, .55, 4.2); [paper_(W, U.sub(x, y, a, z), 'print%d' % n, w, h, t) for n, x, y, a, z, w, h, t in ((0, .985, -2.66, -90, 1.32, .62, .86, -2), (1, .985, -1.76, -90, 1.42, .54, .74, 3), (2, -.80, 1.14, 0, 1.46, .44, .60, 4), (3, -2.46, 1.10, 40, 1.40, .42, .58, -5), (4, -1.62, 1.14, 0, 1.36, .46, .34, -3))]
    slider(W, F, hd, 'ham', ('enamt', 'enamt'), 'split', port=.22, pz=1.50, deco=stickers, star=True, inner=.068)
    # Ham painted his ship's stripes on the inside, where he could see them. They start by the balcony, and go up when they get to the door
    stripes(D, near_s(D, -.665, 1.3), D.on(7, .55))
    # ---------------------------------------------------------------- the captain's cabin
    bigbed(W, U.sub(4.2, -.08)); captains(W, U.sub(2.0, -2.95, 200)); q = niches(W, U.sub(1.38, -1.2, 90), 1.7, 1.9, ((-.78, .78, .14, .60, 'enaml'), (-.78, .0, .70, 1.20, 'enamt'), (.08, .78, .70, 1.20, 'enamy'), (-.78, .78, 1.30, 1.78, 'enaml'))); stock(W, q, 4); ringrug(W, U.sub(3.3, -2.35), 1.25, ('plushl', 'plushc', 'plushl'), z=0.); pill(W, U, 3.3, -1.9, 2.99, 1.1, .24, 0, .85, 5.6); potted(W, U.sub(5.0, -2.9), .7, 'enam'); slider(W, F, pd, 'captain', ('enaml', 'enaml'), 'lift')
    # ---------------------------------------------------------------- the landing, and the bathroom
    partition(W, F, 1.95, BATH+BEND, 1.95, 6.6, UP, UP+2.66, [bd], c='cabinh'); partition(W, F, -2.6, BATH, 1.95-BEND, BATH, UP, UP+2.66, c='cabinh'); bend(W, U); dado(W, U, N); handrail(W, U, [(3.52, 5.40), (3.52, 1.47), (5.05, 1.47)]); pill(W, U, 2.75, 4.2, 2.64, 1.2, .22, 90, .7, 5.2); pill(W, U, -.6, 2.1, 2.64, 1.2, .22, 0, .65, 4.6); potted(W, U.sub(-2.05, 2.25), .6, 'enamy'); heights(W, U.sub(2.04, 3.965, 90)); linen(W, U.sub(2.17, 6.02, 90)); [picture(W, U.sub(x, BATH-.085, 0, z), 'photo%d' % n, w, h, c) for n, x, z, w, h, c in ((0, .30, 1.24, .74, .54, 'trim'), (1, 1.14, 1.36, .40, .50, 'enamt'), (2, -.52, 1.30, .44, .44, 'enam'))]
    W.add(U, plate(sbox(-2.5, BATH+.09, 1.86, 6.54).intersection(E.floor_()), .006, .02, 'deckinw', ink=180, hull=0, line=0)); bathroom(W, U.sub(-.35, 6.5)); pill(W, U, -.2, 4.7, 2.64, .9, .22, 0, .8, 5.); slider(W, F, bd, 'bath', ('enamtlt', 'enamtlt'), 'single', port=.0, stripe=(1.02, .11, 'enamc')); bathwalls(W, E)
    # ---------------------------------------------------------------- where everybody stands, sits and sleeps
    W.anchor('home', F, (dx, -.6, .06)); W.anchor('room%d' % num, F, (0, 0, 2)); W.anchor('homekitchen', F, (-2.0, 5.48, .06), 180); W.anchor('homeseat', T, (0, 1.6, .46)); W.warmth = {**getattr(W, 'warmth', {}), **{k: .5 for k in ('coldshut', 'coldring', 'washing', 'elbase', 'elarm', 'elfore', 'elhand', 'elspoon', 'earL', 'earR', 'duvetout', 'duvetin', 'paddle0', 'paddle1', 'wardL', 'wardR', 'jarlid')}}; [W.anchor(n_, T, (*ang(r_, a_), 0), a_-90) for n_, a_, r_ in (('homedad', 58, 1.50), ('homenib', 121, 1.46))]; W.anchor('homemum', F, (dx+.66, -2.62, .06)); W.anchor('homefridge', G, (.28, 5.6, 0), -90); W.anchor('homebed', U, (.30, -2.15, 0)); W.anchor('homewin', U, (-1.98, -3.42, 0)); W.anchor('homebean', U, (-1.42, -1.66, 0), 0); W.anchor('homecush', U, (-.74, -1.92, 0), 0); W.anchor('homehall', F, (2.6, -.9, .06)); W.anchor('homedesk', U, (-1.75, .12, 0)); W.anchor('homelanding', U, (2.6, 4.2, 0))
def stock(W, q, seed=1):
    """what's on the shelves: a few things each, and room between them"""
    rg = random.Random(seed)
    for i, f in enumerate(q):
        if i % 5 == 0: b, l = books(8, seed+3, .30); W.add(f, *[x.move(-.40, 0, 0) for x in b], gball(.10, 'enam', 14, 10).move(.28, 0, .10).set(line=0), torus(.15, .012, 'trim', 24, 6).rot('x', 20).move(.28, 0, .10).set(line=0))
        elif i % 5 == 1: W.add(f, *[bevel(box(.34, .24, .075, c), .012).rot('z', a).move(0, 0, .077*j) for j, (c, a) in enumerate((('enamt', 3), ('enam', -5), ('enaml', 8)))])
        elif i % 5 == 2: W.add(f, lathe([(.08, 0), (.13, .08), (.12, .20), (.05, .28), (.07, .34)], 'enamc', 22, smooth=60, ink=180).move(-.16, 0, 0), *[tube(bez([(-.16, 0, .30), (-.16+x*.5, 0, .40), (-.16+x, y, .44)], 6), .010, 'leafy', 6) for x, y in ((-.12, 0), (.02, .04), (.14, -.02))], *[gball(.035, 'lime', 9, 7).move(-.16+x, y, .44).set(line=0) for x, y in ((-.12, 0), (.02, .04), (.14, -.02))])
        elif i % 5 == 3: W.add(f, slab(rr(.52, .30, .09, -.12, .16), -.10, .08, 'enamy', .03), front(circ(.085, 20)+V(-.24, .16), -.108, -.098, 'seal', ink=180, hull=0), front(rr(.18, .05, .02, .0, .22), -.108, -.098, 'glowamber', glow=1, ink=180, hull=0), *[lathe([(.020, 0), (.020, .02), (0, .024)], 'enam', 10, smooth=50, ink=180).rot('x', 90).move(-.05+j*.07, -.10, .10) for j in range(3)], tube([(.10, .04, .28), (.20, .06, .44)], .008, 'trim', 6), *[x.move(.32, 0, 0) for x in books(3, 9, .26)[0]])
        else: b, l = books(9, seed+8, .30); W.add(f, *[x.move(-.78, 0, 0) for x in b], *[x.move(.18, 0, 0) for x in books(6, seed+11, .28)[0]], cyl(.10, .02, 'trimdk', 16).move(-.12, 0, 0), gball(.115, 'ice', 18, 12).move(-.12, 0, .13).set(line=0), gball(.05, 'enamy', 10, 7).move(-.12, 0, .12).set(line=0), gball(1, 'plushl', 12, 9, sq=(.10, .08, .11)).move(.72, 0, .11).set(line=0), *[gball(.022, 'white', 8, 6).move(.72+x, -.075, .14).set(line=0) for x in (-.035, .035)])
def runner(W, G):
    a = rrect(1.24, 6.9, .30, 7)+V(2.36, 2.35); W.add(G, plate(Polygon(a), 0, .014, 'plusht', ink=180, hull=0, line=0), plate(Polygon(a).buffer(-.10).difference(Polygon(a).buffer(-.14)), .014, .017, 'plushy', ink=180, hull=0, line=0), plate(Polygon(rrect(1.5, .74, .14, 5)+V(2.75, -1.50)), .014, .030, 'seal', ink=180, hull=0, line=0), *[plate(Polygon(rrect(1.3, .045, .02, 2)+V(2.75, -1.72+i*.11)), .030, .034, 'sealdk', ink=180, hull=0, line=0) for i in range(5)])
def seatbox(W, F, w=1.5, d=.46, h=.46):
    """at the far end of the hall, under the round window: a seat with the wrapping paper in it"""
    W.add(F, slab(rr(w, h-.09, .10, 0, (h-.09)/2), -d/2, d/2, 'enamc', .03), pillow(w-.04, d, .12, 'plush', .05).move(0, 0, h-.10), slab(rr(.22, .035, .016, 0, .26), -d/2-.03, -d/2+.01, 'trim', .008), pillow(.36, .13, .32, 'plusht', .06).rot('x', -14).move(.46, .08, h)); W.cbox(F, 0, 0, w, d, 0, h, 'low'); W.add(F.sub(-1.02, .0), *flat([lathe([(.17, 0), (.20, .04), (.19, .34), (.16, .36), (.15, .30)], 'enamy', 24, smooth=50, ink=180), *[tube(bez([(0, 0, .28), (x*.4, y*.4, .75), (x, y, z)], 9), .013, 'leafy', 6) for x, y, z in ((-.20, .02, 1.05), (.06, -.10, 1.22), (.22, .06, .95))], *[gball(1, 'leafylt', 14, 9, sq=(.13, .04, .17)).rot('y', a).move(x, y, z).set(line=0) for x, y, z, a in ((-.22, .02, 1.12, -24), (.07, -.11, 1.32, 6), (.25, .06, 1.02, 30))]])); W.ccyl(F, -1.02, 0, .2, 0, .5, 'low')
def swivel(c='plushy'): return [lathe([(.24, 0), (.23, .02), (.08, .06), (.034, .12), (.034, .34), (.12, .37)], 'trim', 22, smooth=60, ink=180), pillow(.44, .42, .11, c, .048).move(0, 0, .355), pillow(.40, .10, .42, c, .045).rot('x', -8).move(0, .22, .50), tube(bez([(0, .14, .38), (0, .27, .42), (0, .26, .62)], 7), .024, 'trimdk', 8, smooth=80, ink=180)]
def bean(W, F, c='plushl'): W.add(F, lathe([(.02, .02), (.40, .03), (.53, .13), (.52, .26), (.38, .38), (.14, .43), (0, .43)], c, 30, smooth=80, ink=180), gball(1, c, 24, 16, sq=(.44, .24, .36)).rot('x', -14).move(0, .30, .46).set(line=0), lathe([(.03, 0), (.03, .015), (0, .02)], 'enamy', 12, smooth=60, ink=180).move(0, .30, .81)); W.ccyl(F, 0, .05, .42, 0, .40, 'low')
def hamdesk(W, F, w=1.45):
    """it folds out of the wall. It hasn't been folded back since the first day"""
    W.add(F, puck(rr(w, .70, .16), .68, .742, 'enamc', .022, cb='trim'), slab(rr(.38, .36, .07, w/2-.30, .50), -.26, .32, 'enamt', .03), *[slab(rr(.20, .030, .014, w/2-.30, z), -.285, -.25, 'trim', .008) for z in (.44, .58)], tube([(-w/2+.16, .20, .68), (-w/2+.16, .26, .0)], .034, 'trimdk', 10, smooth=80, ink=180), lathe([(.10, 0), (.08, .03), (.03, .05)], 'trimdk', 14, smooth=60, ink=180).move(-w/2+.16, .26, 0)); W.cbox(F, 0, 0, w, .7, 0, .76, 'low')
    W.add(F, tube(crom([(-w/2+.2, .24, .74), (-w/2+.14, .28, 1.02), (-w/2+.22, .20, 1.24), (-w/2+.38, .04, 1.16)], 6), .018, 'trim', 8, smooth=80, ink=180), lathe([(.125, 0), (.12, .03), (.05, .12), (.0, .14)], 'enam', 20, smooth=60, ink=180, caps=(False, True)).move(-w/2+.38, .03, 1.03), cyl(.105, .01, 'glowwarm', 18, glow=1, hull=0).move(-w/2+.38, .03, 1.03).set(line=0), lathe([(.10, 0), (.09, .025), (.03, .035)], 'enam', 18, smooth=60, ink=180).move(-w/2+.2, .24, .742)); W.lamp(F, (-w/2+.42, -.10, 1.0), 2.2, .55)
    W.add(F, *[box(.24, .32, .004, 'paper', hull=0).rot('z', a).move(x, y, .744+.004*i) for i, (x, y, a) in enumerate(((-.12, -.12, 8), (.08, -.06, -12), (-.02, .0, 24)))], *[box(.14, .010, .002, 'greydk', hull=0, line=0).rot('z', -12).move(.08, -.14+.05*i, .757) for i in range(4)], cyl(.010, .18, 'enam', 8).rot('y', 90).rot('z', 30).move(.12, -.20, .765), *[q.move(.36, .14, .742) for q in mug('enamb')])
def berth(W, F, D):
    """a bed that belongs to the ship: a padded side, a shelf for what matters, and a lid over your head with your own stars in it"""
    X = .70; W.add(F, slab(rr(2.34, .92, .22, 0, .92, 7), -.06, .05, 'enamb', .03).rot('z', -90).move(X-.02, .06, 0)); n = 5; s = 2.1/n
    for i in range(n): W.add(F, pillow(s-.014, .12, .50, 'plushn', .055).rot('z', -90).move(X-.10, .06+(i-(n-1)/2)*s, .56))
    # the lid, cut back at the bottom like the hood of a pram
    a = math.pi*(.5-.5*np.cos(np.linspace(0, math.pi, 27))); y1, y0 = 1.16, .30; hood = lambda t: (y1-y0)*.62*(1-np.sin(t)**.6); R = lambda r, k, y, f=0: np.column_stack([r*np.cos(a)*.98, y+f*hood(a), .98+r*k*np.sin(a)]); q = [(.80, 1.02, y1), (.84, 1.02, y1-.10), (.84, 1.0, y0+.10, 1), (.82, .99, y0+.02, 1), (.78, .97, y0, 1), (.74, .95, y0+.03, 1)]; W.add(F, dome_ := out_(Soup(_q(np.array([R(*k) for k in q]), close=False), 'enamb', smooth=60, ink=180), (0, .7, 1.0))); W.add(F, out_(Soup(_q(np.array([R(.74, .95, y0+.03, 1), R(.745, .95, y1-.06), R(.60, .80, y1-.03), R(.30, .42, y1-.01), R(.01, .01, y1)]), close=False), 'cabinn', smooth=60, ink=180), (0, .7, 1.0), -1)); rg = random.Random(3)
    W.add(F, Soup(_q(np.array([R(.752, .955, y0+.012, 1), R(.772, .966, y0-.002, 1)]), close=False), 'glowteal', glow=1, ink=180, hull=0).set(line=0)); W.lamp(F, (0, y0-.1, 1.5), 1.7, .22, )
    for i in range(16): t, y = rg.uniform(.5, 2.6), rg.uniform(y0+.12, y1-.12); y = max(y, y0+hood(t)+.09); p = V(.728*.98*math.cos(t), y, .98+.728*.95*math.sin(t)); W.add(F, gball(rg.uniform(.010, .020), 'bulbon', 6, 5, glow=1, hull=0).move(*p).set(line=0))
def out_(q, m, sg=1):
    n, c = q.fn(), q.cen(); d = ((c-np.asarray(m, float))*n).sum(1)*sg; q.P[d < 0] = q.P[d < 0][:, ::-1]; return q
def stickers(sx, a, b):
    """what a door is for"""
    if sx < 0: k = [(star2p(.12), -.30, 1.86, 'enamy', 8), (circ(.085, 18), -.17, 1.02, 'enam', 0), (rr(.24, .14, .05), -.32, .62, 'enamc', -9), (headshape(.30), -.28, 1.18, 'plushl', 6)]
    else: k = [(circ(.10, 20), .32, 1.74, 'plushl', 0), (star2p(.075), .18, 1.05, 'white', -14), (star2p(.10), .33, .66, 'enam', 20), (rr(.20, .12, .06), .24, 1.24, 'lime', 12)]
    return [front(np.asarray(p)@rotm('z', -t)[:2, :2].T+V(x, z), y-.006, y+.004, c, ink=180, hull=0) for p, x, z, c, t in k for y in (a-.026, b+.026)]
BEND = .46
def bend(W, U, x=1.95, y=BATH, th=.16):
    """the bathroom goes round the corner of the landing, rather than having one"""
    r = BEND; t = np.linspace(0, -math.pi/2, 11); at_ = lambda R: np.column_stack([x-r+R*np.cos(t), y+r+R*np.sin(t)]); o, i = at_(r+th/2), at_(r-th/2); W.add(U, plate(Polygon(np.vstack([o, i[::-1]])), 0, 2.66, 'cabinh', tol=.0003, smooth=60, ink=180))
    for k in range(0, 10, 2): W.col(U, [o[k], i[k], i[k+2], o[k+2]], 0, 2.66, 'wall')
    for R, sg, low, up in ((r+th/2+.004, 1, 'cabinhl', None), (r-th/2-.004, -1, 'cabinwl', 'cabinw')):
        p = at_(R); f = lambda z0, z1, c: (lambda q: q.flip() if sg > 0 else q)(Soup(_q(np.array([np.column_stack([p, np.full(len(p), z)]) for z in (z0, z1)]), close=False), c, smooth=60, ink=180, hull=0).set(line=0)); W.add(U, f(0, 1.02, low), f(1.02, 1.065, 'trim')); up and W.add(U, f(1.065, 2.40, up))
def dado(W, U, N):
    """the inside walls join in with the outside ones, right up to the doorway and over the top of it"""
    for x0, y0, x1, y1, sg, ws in ((1.95, BATH+BEND, 1.95, 6.6, 1, [N['bd']]), (1.95-BEND, BATH, -2.6, BATH, -1, []), (1.95, BATH+BEND, 1.95, 6.6, -1, [N['bd']]), (1.95-BEND, BATH, -2.6, BATH, 1, [])):
        a, b = V(x0, y0), V(x1, y1); L = np.linalg.norm(b-a); d = (b-a)/L; n = V(-d[1], d[0])*-1*sg; bath = (n@V(-1, 1)) > 0; o = a+n*.084; m = (*(a+d*L/2+n), 1.); way = unary_union([Polygon(k.out(.05)+V((V(k.x, k.y)-a)@d, 0)) for k in ws])
        for z0, z1, c in ((0, 1.02, 'cabinwl' if bath else 'cabinhl'), (1.02, 1.065, 'trim'), *([(1.065, 2.40, 'cabinw')] if bath else [])):
            t = poly_tris(Polygon([(0, z0), (L, z0), (L, z1), (0, z1)]).difference(way)); W.add(U, toward(Soup(np.dstack([o[0]+d[0]*t[..., 0], o[1]+d[1]*t[..., 0], t[..., 1]]), c, ink=180, hull=0).set(line=0), m))
def heights(W, F):
    """everybody who ever grew up here, up the wall"""
    W.add(F, slab(rr(.30, 1.62, .08, 0, 1.02, 5), -.03, .0, 'enamc', .010)); rg = random.Random(12)
    for i in range(14): z = .32+i*.10; W.add(F, box(.12 if i % 2 else .20, .004, .010, 'enamcdk', hull=0).move(-.03, -.034, z).set(line=0))
    for z, c, x in ((.62, 'enam', .06), (.71, 'enam', .07), (.80, 'enam', .05), (.90, 'enamt', -.02), (1.04, 'enamt', -.01), (1.16, 'enamt', -.03), (1.28, 'enamt', -.02), (1.34, 'enamy', .08), (1.62, 'enaml', .02)): W.add(F, box(.15, .006, .016, c, hull=0).move(x, -.038, z).set(line=0), gball(.018, c, 8, 6).move(x+.09, -.040, z+.008).set(line=0))

def leg(W, F, z):
    """a landing leg. It takes the weight with one knee bent, because it was told to be ready"""
    W.add(F, lathe([(.46, 0), (.50, .04), (.48, .10), (.34, .16), (.17, .24), (.13, .34)], ['seal', 'seal', 'craftdk', 'craftdk', 'craftdk'], 26, smooth=60, ink=180), cyl(.085, 1.5, 'trim', 18).move(0, 0, .25), lathe([(.13, 1.18), (.17, 1.22), (.17, 1.34), (.15, 1.40), (.155, z-.35), (.24, z-.12), (.34, z+.05)], ['trim', 'trim', 'craft', 'craft', 'craft', 'craft'], 24, smooth=60, ink=180), torus(.155, .03, 'enam', 24, 8).move(0, 0, 1.60).set(line=0))
    W.add(F, tube([(0, .10, 1.95), (0, .85, z+.15)], .075, 'craftdk', 12, smooth=80, ink=180), gball(.12, 'trimdk', 14, 10).move(0, .10, 1.95).set(line=0)); W.ccyl(F, 0, 0, .30, 0, 3)
def blister(W, F, z):
    """an observation blister, off a ship nobody remembers the name of"""
    r = 1.86; W.add(F, lathe([(r+.10, z-.3), (r+.12, z+.30), (r+.02, z+.62), (r-.02, z+.98), (r+.05, z+1.10), (r+.05, z+1.20), (r-.10, z+1.26)], ['crafto', 'crafto', 'crafto', 'trim', 'trim', 'trim'], 48, smooth=50, ink=180, caps=(False, False)), cyl(r-.08, .02, 'cabinn', 40).move(0, 0, z+1.12)); g = r-.13; zc = z+1.22; k = .80
    dome_ = loft([ring(circ(g*math.cos(t), 40), zc+g*k*math.sin(t)) for t in np.linspace(0, math.pi/2-.02, 12)], 'glassblue', smooth=80, ink=180, line=0); W.bubble.append((F, dome_))
    for a in np.arange(6)/6*TAU+.3: W.add(F, tube([((g+.01)*math.cos(t)*math.cos(a), (g+.01)*math.cos(t)*math.sin(a), zc+(g+.01)*k*math.sin(t)) for t in np.linspace(0, math.pi/2, 12)], .036, 'trim', 8, smooth=80, ink=180))
    W.add(F, lathe([(.26, zc+g*k-.05), (.28, zc+g*k+.04), (.16, zc+g*k+.12), (0, zc+g*k+.13)], 'crafto', 20, smooth=60, ink=180))
    T = F.sub(-.1, -.1, -28, zc-.05); W.add(T, *[tube([(.0, .0, .62), (x, y, 0)], .035, 'trimdk', 7) for x, y in ((.34, .2), (-.34, .2), (0, -.4))], tube([(0, .42, .52), (0, -.62, 1.02)], .13, 'enamc', 16, rs=[.10, .16], smooth=60, ink=180), gball(.10, 'glowwarm', 12, 9, glow=1, hull=.3).move(.62, .45, .32).set(line=0), cyl(.03, .3, 'trimdk', 8).move(.62, .45, 0)); W.lamp(F, (0, 0, zc+.5), 3.2, .5); W.ccyl(F, 0, 0, r, z-.2, z+2.4, 'roof')
def console(W, H, num):
    """who lives here, and somewhere to press"""
    q = rrect(.46, .74, .11, 5); W.add(H, slab(q+V(0, 1.27), -.09, .06, 'craftdk', .025), slab(rrect(.38, .66, .08, 5)+V(0, 1.27), -.115, -.07, 'seal', .012), front(rrect(.28, .20, .035, 4)+V(0, 1.43), -.122, -.10, 'cabinn', ink=180, hull=0), *[box(.20, .012, .012, 'craftdk', hull=0).move(0, -.12, 1.24+i*.032).set(line=0) for i in range(3)], lathe([(.062, 0), (.062, .02), (.046, .036), (0, .04)], 'enamy', 20, smooth=60, ink=180).rot('x', 90).move(-.07, -.112, 1.07), lathe([(.080, 0), (.080, .012), (.062, .014)], 'trim', 20, caps=(False, False), smooth=40, ink=180).rot('x', 90).move(-.07, -.112, 1.07), cyl(.026, .02, 'enam', 12).rot('x', 90).move(.09, -.112, 1.07))
    n_ = 'front%d' % num; W.node(n_+'_idb', H, torus(.079, .0085, 'glowwarm', 26, 7, glow=1, hull=0).rot('x', 90).move(-.07, -.120, 1.07).set(line=0)); W.anchor('bell%d' % num, H, (-.07, -.16, 1.07)); W.anchor('step%d' % num, H, (-.46, -1.02, .13)); W.anchor('houseeye', H, (0, -.126, 1.43), w=.27, h=.193)
    P_ = H.sub(0, 0, 0, 1.98); W.add(P_, slab(rrect(.60, .50, .16, 6), -.10, .06, 'trim', .025), front(rrect(.50, .40, .12, 6), -.112, -.08, 'glowwarm', glow=1, ink=180, hull=0).set(line=0), *[q.move(0, -.118, 0) for q in number(num, .27, 'seal', .024)]); W.lamp(P_, (0, -.7, 0), 2.6, .22); W.glowat(P_, (0, -.2, 0), .34)

def skin(W, F, A, B, C, D, P, E):
    """what ninety years leaves on the outside of a ship: hardly anything, and all of it for a reason"""
    fe = UP-ZE; B.joint(B.on(3, .32), B.on(3, 2.5), B.on(5, 3.4)); C.joint(C.on(7, .55), C.on(5, 2.2)); E.joint(E.on(3, 1.35), E.on(3, 4.2), E.on(5, 3.2), E.on(5, 6.2)); A.joint(A.on(7, .9)); P.joint(P.on(3, .65), z=(.66, None)); D.joint(D.on(1, .2), z=(.5, .92)); E.strip_but(fe+.34, .022, 'seam', D, P)
    registry(E, '06', E.on(7, 1.75), fe+.72, 1.15); registry(B, '06', B.on(3, 5.55), 1.32, .95)
    runlight(A, A.on(0, .9), 2.56, 'glowred'); runlight(P, P.on(2, 1.5), .40, 'glowteal'); runlight(E, E.on(4, 1.0), 1.2, 'glowwarm')
    C.hatchway(C.on(7, .55), .36, .62, .42, .12); B.hatchway(B.on(3, 5.3), .42, .82, .34, .10); grille(E, E.on(5, 1.7), fe+.55, .95); grille(B, B.on(5, 3.9), .52, 1.1, .26); grille(P, P.on(3, .72), f_(P)+1.2, .62, .34)
def f_(q): return UP-q.z
def roofdeck(W, F, A, D):
    """Ham's balcony, which is the living-room roof. Somebody gave in and put a rail round it"""
    z = 3.20; p = [(-2.05, -4.16), (-3.75, -4.16), (-4.62, -3.85), (-4.98, -3.05), (-4.98, -1.30)]; q = [(-4.98, -.18), (-4.98, .55), (-4.75, 1.05), (-4.2, 1.28), (-2.98, 1.28)]
    for r in (p, q): rail_(W, F, r, z)
    W.add(F, plate(Polygon(rcrect(-4.82, -3.42, -3.55, 1.05, .3)), z, z+.035, 'deckindk', ink=180, hull=0, line=0)); slide(W, F, [(-4.62, -.74, z+.125), (-5.25, -.74, z+.07), (-6.05, -.86, 2.62), (-6.85, -1.35, 1.80), (-7.32, -2.30, 1.06), (-7.42, -3.45, .54), (-7.30, -4.45, .36), (-7.18, -5.10, .36)])
def rail_(W, F, pts, z, h=.88):
    """a wooden handrail on thin posts, because you hold on to it"""
    P = crom([(*p, z+h) for p in pts], 6); m = crom([(*p, z+h*.5) for p in pts], 6); L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; W.add(F, tube(P, .044, 'shelfin', 10, smooth=80, ink=180), tube(m, .018, 'trim', 7, smooth=80, ink=180)); n = max(2, int(round(L[-1]/.95)))
    for s in np.linspace(0, L[-1], n+1): c = [np.interp(s, L, P[:, j]) for j in range(2)]; W.add(F, cyl(.026, h, 'trim', 9).move(*c, z), lathe([(.07, 0), (.06, .03), (.03, .05)], 'trimdk', 12, smooth=60, ink=180).move(*c, z))
    for a, b in zip(pts[:-1], pts[1:]): a, b = V(*a), V(*b); d = (b-a)/np.linalg.norm(b-a); n_ = V(-d[1], d[0])*.05; W.col(F, [a-n_, b-n_, b+n_, a+n_], z, z+h, 'rail')
SLIDE = []
def slide(W, F, P):
    """in the unlikely event of an emergency. Ham has one most mornings"""
    P = crom(P, 7); n = len(P); t = np.gradient(P, axis=0); t /= np.linalg.norm(t, axis=1, keepdims=True); s = np.cross(t, V(0, 0, 1)); s /= np.linalg.norm(s, axis=1, keepdims=True); u = np.cross(s, t); r = .40; a = np.linspace(math.pi*1.02, math.pi*1.98, 13)
    sec = [(r*math.cos(x), r*.72*math.sin(x)+r*.55) for x in a]; o = [((r+.055)*math.cos(x), (r+.055)*.76*math.sin(x)+r*.55) for x in a[::-1]]; lip = [(r+.03+.055*math.cos(x), r*.55-.01+.055*math.sin(x)) for x in np.linspace(-.6, math.pi+.4, 7)]; f = lambda S: [P[i]+np.outer([q[0] for q in S], s[i])+np.outer([q[1] for q in S], u[i]) for i in range(n)]
    W.add(F, fix_out(loft(f(sec+[(r+.06, r*.55)]+o[1:-1]+[(-r-.06, r*.55)]), 'slidey', smooth=60, ink=180)), *[tube([P[i]+s[i]*k*(r+.03)+u[i]*r*.57 for i in range(n)], .052, 'enamydk', 9, smooth=80, ink=180) for k in (-1, 1)]); SLIDE[:] = [r3(q) for q in P]
    for i, h in ((int(n*.40), 0), (int(n*.62), 0)): p = P[i]; W.add(F, tube([(p[0], p[1], p[2]-.16), (p[0], p[1], 0)], .06, 'trimdk', 10, smooth=80, ink=180), lathe([(.20, 0), (.18, .05), (.08, .09)], 'trimdk', 16, smooth=60, ink=180).move(p[0], p[1], 0)); W.ccyl(F, p[0], p[1], .12, 0, p[2])
    for i in range(int(n*.62), n-1): a_, b_ = P[i], P[i+1]; c = s[i]*.44; W.col(F, [(a_-c)[:2], (b_-c)[:2], (b_+c)[:2], (a_+c)[:2]] if np.cross(np.r_[(b_-a_)[:2], 0], np.r_[c[:2], 0])[2] > 0 else [(a_+c)[:2], (b_+c)[:2], (b_-c)[:2], (a_-c)[:2]], 0, max(a_[2], .3)+.12, 'low')
    acc = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]
    for q in np.arange(.35, acc[-1]-.1, .46): i = int(np.searchsorted(acc, q)); W.add(F, *[gball(.024, 'glowamber', 8, 6, glow=1, hull=0).move(*(P[i]+s[i]*k*(r+.03)+u[i]*(r*.57+.05))).set(line=0) for k in (-1, 1)])
    for q in (.22, .5, .78, .97): i = int(q*(n-1)); W.lamp(F, tuple(P[i]+u[i]*.55), 2.2, .34)
    W.disc(F, P[-1][0], P[-1][1]-.35, .032, 1.05, .30, 'felt')
    W.anchor('slidetop', F, tuple(P[2]), -90); W.anchor('slidefoot', F, tuple(P[-1]-V(0, 0, P[-1][2])))
