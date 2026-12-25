"""Perigee Lane, the winding one. The wide street is where things happen; this is where people go home to.

You walk in underneath Mrs. Vandersloop, who sees everybody. The path bends because the houses were here first, and no two of them face the same
way. Ham lives opposite Early; there is a string. Behind Ham's is the Middle, which isn't on the map, and there are three ways into it if you're small.
On its own, for trying things out:  OUT=/somewhere python art/lane.py --draft   then   look.html?d=_lane
"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from verge import *
from props import *
from street import *
from bake import *
from shell import offs, _q
from ham import ham_home
import garden
from homes import hovercar
from backs import backs, bins, rack, library, tarp, goal, chalk, hopscotch, climber, lookout as edge_, onwall, butt
from scipy.interpolate import RBFInterpolator

garden.LETTERS.update(G=[[(.60, .80), (.48, .96), (.31, 1), (.12, .90), (0, .5), (.12, .10), (.31, 0), (.52, .06), (.62, .25), (.62, .45), (.36, .45)]])
Z0 = .12                                                # a doorstep's height: everything here stands on it, as on the Parade
# ------------------------------------------------------------------ the plan
LANE = [(-4.6, -3.5), (-12, -3.8), (-20, -4.1), (-27, -4.2), (-33.4, -4.9), (-39.6, -3.3), (-42.8, 1.6), (-43.2, 7.2), (-42.4, 12.8), (-44.2, 18.0), (-49.4, 21.0), (-55.8, 20.4), (-61.0, 16.8), (-64.4, 12.4)]
SNICK = [(-62.4, 2.6), (-58.6, -2.4), (-53.0, -3.9), (-47.4, -3.7), (-41.4, -3.4)]
MID, MR = V(-66.2, 7.2), 6.6                            # the Middle
D2 = Dome((-51.4, 8.2), (24.6, 23.8), 17.5)
HAM, EARLY, GATE = Frame(-51.6, 6.0, 90), Frame(-34.9, 7.5, -90), Frame(-26.9, -4.2, 90)
PLOT = dict(supper=(-45.6, -10.9, 151), pip=(-35.9, -11.6, 183), iris=(-37.4, 21.4, -62), plunk=(-48.6, 28.6, -10), nw=(-60.4, 26.0, 30))
L_, S_ = LineString(crom(LANE, 10)), LineString(crom(SNICK, 8)); in2 = Polygon(D2.ring(.992))
KN = [(-20, -4, 0), (-27, -4.2, 0), (-33.4, -4.9, 0), (-39.6, -3.3, 0), (-43, 3, 0), (-43.1, 8.5, .02), (-42.4, 12.8, .26), (-44.2, 18, .74), (-49.4, 21, 1.02), (-55.8, 20.4, 1.18), (-61, 16.8, 1.08), (-64.4, 12.4, .80), (-66.2, 7.2, .50), (-62.4, 2.6, .34), (-58.6, -2.4, .18), (-53, -3.9, .06), (-47.4, -3.7, 0), (-26, 8, 0), (-30, 20, .6), (-48, 34, 1.2), (-70, 24, 1.2), (-77, 7, .9), (-66, -10, .5), (-50, -17, 0), (-35, -17, 0)]
_rb = RBFInterpolator(np.array(KN)[:, :2], np.array(KN)[:, 2], smoothing=.4)
PADS = []                                               # (footprint, height): the ground is level where somebody has built on it
def rise(x, y):
    """how far up the hill you are, in metres, from the wide street's pavement"""
    x, y = np.broadcast_arrays(np.asarray(x, float), np.asarray(y, float)); sh = x.shape; p = np.column_stack([x.ravel(), y.ravel()]); o = np.zeros(len(p)); m = p[:, 0] < -21.5
    if m.any():
        q = p[m]; h = np.clip(_rb(q), 0, 1.6)*np.clip((-23.-q[:, 0])/4., 0, 1); pt = shapely.points(q)
        for g, z in PADS: t = np.clip(shapely.distance(g, pt)/1.5, 0, 1); t = t*t*(3-2*t); h = z+(h-z)*t
        o[m] = h
    return o.reshape(sh)
def cr(a, b): return a[0]*b[1]-a[1]*b[0]
def up(x, y): return float(rise(x, y))
def ft(F, x0, y0, x1, y1): return Polygon(F(np.array([(x0, y0, 0), (x1, y0, 0), (x1, y1, 0), (x0, y1, 0)], float))[:, :2])
def spot_(x, y, a=0, z=0.): return Frame(x, y, a, up(x, y)+Z0+z)
def drape(s, cut_=1.1):
    """lay something flat over the hill"""
    P, (c,) = tess(s.P, [np.repeat(s.c[:, None, None], 3, 1).astype(float)], cut_); s.P = P.copy(); s.c = c[:, 0, 0].round().astype(int); s.P[..., 2] += rise(P[..., 0], P[..., 1]); return s
def dline(G, pts, z, w=.7, step=.8):
    """a drawn joint that follows the ground"""
    l = LineString(np.asarray(pts)[:, :2]); n = max(2, int(l.length/step)+1); q = np.array([l.interpolate(t, normalized=True).coords[0] for t in np.linspace(0, 1, n)]); G.line(np.column_stack([q, rise(q[:, 0], q[:, 1])+z]), w)

def polys(g): return [p for p in (g.geoms if hasattr(g, 'geoms') else [g]) if p.geom_type == 'Polygon' and p.area > .05]
def kerbed(W, beds):
    """a flower bed: a kerb you could sit on, and soil"""
    for g in beds:
        k = g.buffer(-.19, join_style='mitre'); W.static.add(drape(plate(g.difference(k), -.10, Z0+.30, 'edgelt', side='edge', ink=34)), drape(plate(k, 0, Z0+.17, 'soil', ink=60, hull=0)))
        for pg in polys(g):
            c = np.array(pg.exterior.simplify(.16).coords)
            for a, b in zip(c[:-1], c[1:]):
                l = np.linalg.norm(b-a)
                if l < .05: continue
                d = (b-a)/l; n = V(d[1], -d[0])*(-1 if pg.exterior.is_ccw else 1); z = up(*((a+b)/2)); q = [a, b, b+n*.2, a+n*.2]; W.col(I, q if cr(V(*q[1])-V(*q[0]), V(*q[2])-V(*q[0])) > 0 else q[::-1], z-.2, z+Z0+.42, 'low')
def plots(g, small=1.3): return [q for q in polys(g.buffer(-.42).buffer(.42, join_style='round').simplify(.03)) if q.area > small and q.buffer(-.35).area > .3]
def wallf(D, deg, z=0., off=-.08):
    """a spot on the inside of the bulkhead, looking in"""
    t = math.radians(deg); u = V(math.cos(t), math.sin(t)); return Frame(D.c[0]+(D.r[0]+off)*u[0], D.c[1]+(D.r[1]+off)*u[1], math.degrees(math.atan2(-u[0], u[1])), z)

# ------------------------------------------------------------------ the kit these houses are made of
def band(sh, z0, z1, out=.07, c='edge'):
    """a belt round the whole building"""
    r = lambda d, z: sh.warp(ring(offs(sh.p, d+sh.inset(z)), z)); sh.W.add(sh.F, loft([r(-.05, z0), r(out, z0+.03), r(out, z1-.03), r(-.05, z1)], c, caps=(False, False), smooth=12, ink=30))
def strip(sh, s, w, z0, z1, out=.07, c='edge'): sh.W.add(sh.F, sh.solid(crect(s-w/2, s+w/2, z0, z1, 0), [(-.06, 0), (out, 0)], c, smooth=12, ink=34))
def glowbox(W, F, w=.24, h=.74, r=3.8, k=.62, s=.95):
    """a lamp the shape of a pill. There's one by every door, and they come on when somebody small walks past"""
    c = min(w, h)*.38; W.add(F, front(crect(-w/2-.07, w/2+.07, -h/2-.07, h/2+.07, c+.03), -.05, .10, 'edgedk', ink=34), front(crect(-w/2, w/2, -h/2, h/2, c), -.085, -.03, 'lampglow', glow=1, ink=60, hull=.6)); W.lamp(F, (0, -.55, 0), r, k); W.glowat(F, (0, -.12, 0), s*max(w, h)+.25)
def lookout(sh, s0, s1, z0, z1, kind=0, every=1.7):
    """the picture window that goes right round the front, with thin posts where it turns"""
    W, F = sh.W, sh.F; i = sh.window(s0, s1, z0, z1, .06, kind, deep=.13, trim=False, splay='edgedk', rim='edgedk', wide=.07); e = [s0, *sh.kinks(s0, s1), s1]; ms = e[1:-1]
    for a, b in zip(e[:-1], e[1:]): n = max(1, round((b-a)/every)); ms = ms+[a+(b-a)*j/n for j in range(1, n)]
    for s in ms: W.add(F, tube(sh.m([(s, z0-.02, -.17), (s, z1+.02, -.17)]), .055, 'edgedk', 6, smooth=20, ink=180))
    return i
def pumpkin(W, F, x, y, z, r=.44, c='mustard', k=.9, drop=.5, far=5.6):
    """the lamp over the table"""
    W.add(F.sub(x, y, 0, z), lathe([(r, 0), (r*.96, .07), (r*.62, .27), (.09, .34), (.06, .40)], c, 18, caps=(False, True), smooth=50, ink=60), lathe([(.01, .05), (r*.9, .045)], 'lampglow', 18, caps=(True, False), glow=1).set(line=0), gball(.11, 'lampglow', 9, 7, glow=1, hull=.3).move(0, 0, .02).set(line=0), cyl(.012, drop, 'trimin', 4, hull=.4).move(0, 0, .38)); W.lamp(F, (x, y, z-.25), far, .95*k); W.glowat(F, (x, y, z-.02), 1.0)
def base(W, F, num, w, d, H, dx, col, pal, dw=1.7, dh=2.14, bat=.10, ch=(1.3, 1.3, .7, .7), hollow=False, **k):
    """the ground floor: thick, sloping stone with a door let into it"""
    home(W, 0); A = Shell(W, F, rect(-w/2, -d/2, w/2, d/2, ch), 0, H, pal, [(0, .10), (.20, .10), (.27, 0), (H-.25, 0), (H, -.22)], hollow=hollow, bat=bat, **k); front_door(W, A, dx, col, num, dw, dh, y=(.30, .38)); return A
def upper(W, F, x0, y0, x1, y1, z, H, pal, ch=(1.35, 1.35, .7, .7), under=.85, **k):
    """the room on top, which leans out to see who it is"""
    return Shell(W, F, rect(x0, y0, x1, y1, ch), z, H, pal, [(0, -under), (.50, 0), (H-.52, 0), (H-.07, -.74), (H, -.95)], fl=.42, cl=.56, **k)
def crownbits(W, F, x, y, z, k=0):
    """what ends up on a roof"""
    G = F.sub(x, y, 0, z)
    if k == 0: W.add(G, cyl(.30, .16, 'rib', 10), cyl(.035, 1.5, 'edgedk', 6).move(0, 0, .1), *[torus(r, .022, 'edge', 16, 5).move(0, 0, h_) for r, h_ in ((.34, .9), (.24, 1.15), (.14, 1.38))], gball(.07, 'coral', 8, 6, glow=1).move(0, 0, 1.66).set(line=0))
    elif k == 1: W.add(G, cyl(.26, .20, 'rib', 10), lathe([(.05, .0), (.40, .10), (.62, .30), (.66, .36), (.60, .34), (.36, .16), (.05, .08)], 'bone', 18, smooth=50).rot('x', 48).move(0, -.10, .48), cyl(.03, .55, 'edgedk', 5).rot('x', 48).move(0, -.1, .5), gball(.06, 'coral', 7, 5, glow=1).move(0, -.52, .88).set(line=0), cyl(.05, .4, 'rib', 6).move(0, 0, .15))
    else: W.add(G, lathe([(.42, 0), (.42, .5), (.30, .62), (.30, .8)], 'rib', 12, smooth=30), lathe([(.46, .78), (.46, .92), (.20, 1.04)], 'edge', 12, smooth=30)); W.ccyl(G, 0, 0, .45, 0, 1.0)
def nook_seat(W, F, w=1.5, c='cushion'): W.add(F, soft_(w, .55, .36, 'trimin', .04), soft_(w-.06, .52, .14, c).move(0, 0, .36)); W.cbox(F, 0, 0, w, .55, 0, .5, 'low')

# ------------------------------------------------------------------ five new households
def supper_house(W, F, num, col='coral', dx=1.95):
    """the first window you see when you come in. Nine people live here and it is always supper"""
    A = base(W, F, num, 8.6, 6.8, 2.62, dx, col, WARM); B = upper(W, F, -4.15, -4.75, 2.5, 3.1, 2.46, 3.25, WARM); lookout(B, lw(B, -1.6), rs(B, -2.1), .92, 2.52); C = upper(W, F, 1.5, -2.7, 4.35, 3.0, 2.46, 2.9, ROSE, ch=(.7, 1.0, .7, .6), under=.5); C.window(C.on(1, .22), rs(C, .4), 1.0, 2.15, .10, 3)
    A.window(fs(A, -3.0), fs(A, -1.5), 1.0, 1.85, .30, 3, splay='edgedk'); b, c = B.cavity(.03), C.cavity(.03); A.raise_(); B.raise_(); C.raise_(b); [q.col() for q in (A, B, C)]; [band(B, a, b_) for a, b_ in ((.52, .80), (2.62, 2.80))]; band(C, .52, .74); strip(A, fs(A, dx+1.62), .30, .25, 2.36); strip(A, ls(A, .6), .30, .25, 2.36)
    A.seams(fs(A, -.6), rs(A, -1.2), rs(A, 1.6), ls(A, -1.4)); B.seams(ls(B, .2), bs(B, .6), bs(B, -2.2), z=(.8, None)); C.seams(rs(C, 1.4), bs(C, 2.8)); glowbox(W, A.frm(fs(A, dx-1.52), 1.50)); soffit(W, F, dx, -3.92, 2.56, .13); crownbits(W, F, 3.0, 1.2, 5.32, 2); crownbits(W, F, -2.4, 1.6, 5.68, 1)
    home(W, num); U = F.sub(0, 0, 0, 3.22); boards(W, U, bay(B)); T = U.sub(-1.05, -2.75); roundtable(W, T, 1.02, .70, 'coral', seed=5); pumpkin(W, T, 0, 0, 1.78, .50, 'mustard', 1.1, .3)
    who(W, T.sub(-1.46, .42, 72, .0), 1, 'petal2', 1.34, as_='supper.mum')
    for i, (th, c_, s) in enumerate(((132, 'sky', .92), (96, 'mint', .72), (60, 'mustard', .70), (24, 'coral', .74), (-14, 'sky', .9), (-52, 'mint', .7), (-112, 'coral', .7))):
        x, y = 1.30*math.cos(math.radians(th)), 1.30*math.sin(math.radians(th)); a = math.degrees(math.atan2(-math.cos(math.radians(th)), math.sin(math.radians(th)))); h = (.44, .44, .56, .44, .44, .56, .44)[i]; W.add(T.sub(x, y, a), *seat(h, 'cushion', .20)); who(W, T.sub(x, y, a, h), i % 3, c_, s, as_='supper.%d' % i)
    kitchen(W, U.sub(-.9, 2.34), 4.6); shelves(W, U.sub(-3.45, .6, 90), 1.7, 1.9, 4, 71); poster(W, U.sub(1.98, -.4, -90, 1.0), 2, .9, .7); shelves(W, U.sub(1.95, 1.4, -90), 1.3, 1.9, 4, 72); home(W, 0); return A, B
def pip_house(W, F, num, col='coral', dx=2.2):
    """whatever it is, Pip's family can fix it, and then it goes faster than it should"""
    w, d = 8.2, 6.4; home(W, 0); A = Shell(W, F, rect(-w/2, -d/2, w/2, d/2, (.9, .7, .7, .7)), 0, 2.86, ROSE, [(0, .10), (.20, .10), (.27, 0), (2.61, 0), (2.86, -.22)], bat=.07, inside=('gasketdk', 'wallin2', 'ceilin'), cl=.22); front_door(W, A, dx, col, num, 1.6, 2.14, y=(.24, .32))
    P = crect(fs(A, -3.0), fs(A, .62), -.2, 2.16, (.01, .5)); A.cuts.append(A.solid(P, [(-1.0, 0), (.45, 0)], 'edgedk')); W.add(F, A.trim(P, 'clamp', .0, .22, .13, .05), *[A.solid(crect(fs(A, -2.96), fs(A, .58), 1.72+i*.15, 1.86+i*.15, 0), [(-.22, 0), (-.14, 0)], 'hulllt' if i % 2 else 'hull', ink=30) for i in range(3)]); A.gap(fs(A, -2.9), fs(A, .52), 2.2)
    B = upper(W, F, -2.6, -4.3, 3.9, 2.9, 2.70, 3.15, ROSE, ch=(1.25, 1.25, .8, .8)); lookout(B, lw(B, -2.0), rs(B, -.9), .90, 2.42); B.window(bs(B, 2.4), bs(B, .2), 1.0, 2.2, .3); A.raise_(); B.raise_(); A.walls(0, 2.7); B.col(); band(B, .52, .78); band(B, 2.52, 2.70); W.col(F, offs(A.p, -.3), 2.62, 2.86, 'roof')
    A.seams(rs(A, -1.0), rs(A, 1.8), ls(A, 0), bs(A, 1)); B.seams(ls(B, .6), rs(B, 1.2), z=(.78, None)); glowbox(W, A.frm(fs(A, dx-1.22), 1.52), .22, .66); soffit(W, F, dx, -3.66, 2.80, .13); 
    # the workshop
    G = F.sub(0, 0, 0, .06); W.add(G, plate(bay(A).intersection(sbox(-9, -9, 1.0, 9)), 0, .012, 'gasketdk', ink=180, hull=0)); partition(W, F, 1.0, -3.0, 1.0, 2.9, .06, 2.64, c='wallin2'); 
    S1 = G.sub(-1.7, -.7, 28); W.add(S1, *flat(scooter('mustard', 'mustarddk'))); W.cbox(S1, 0, 0, .7, 1.5, 0, .9, 'low'); W.add(G.sub(-.2, 1.2, -90, 1.15), *[q.scale(.9) for q in flat(scooter('sky', 'skydk'))]); W.add(G.sub(-1.5, 2.45), bevel(box(3.6, .62, .08, 'wood'), .02).move(0, 0, .86), *[box(.10, .5, .86, 'trimin').move(x, 0, 0) for x in (-1.6, 0, 1.6)], bevel(box(.5, .3, .26, 'coral'), .03).move(-1.1, 0, .94), cyl(.16, .3, 'aqua', 12).move(.5, .05, .94), torus(.24, .06, 'black', 16, 7).rot('x', 78).move(1.15, .1, 1.18)); W.cbox(G, -1.5, 2.45, 3.6, .62, 0, .95, 'low')
    W.add(G.sub(-1.5, 2.82, 0, 1.35), front(crect(-1.6, 1.6, 0, .95, .05), -.05, 0, 'trimin', ink=34), *[bar(x, .15, x+.12*s, .15+l, -.10, -.06, .06, c) for x, s, l, c in ((-1.3, 0, .55, 'chrome'), (-.95, 1, .5, 'coral'), (-.6, 0, .42, 'chrome'), (-.2, -1, .6, 'mustard'), (.2, 0, .5, 'chrome'), (.6, 1, .45, 'aqua'), (1.05, 0, .6, 'chrome'))]); pumpkin(W, G, -1.5, .4, 1.95, .40, 'coral', 1.1, .3, 6.2); W.lamp(F, (-1.2, -3.9, 1.9), 4.4, .7)
    for x, y, r_ in ((-3.15, 1.0, .34), (-3.2, 1.0, .33), (-3.1, 1.05, .30)): W.add(G.sub(x, y, 0, .10+.26*(.34-r_)/.02*.5), torus(r_, .10, 'black', 16, 7))
    home(W, num); U = F.sub(0, 0, 0, 3.46); boards(W, U, bay(B), c='floorin'); T = U.sub(.2, -2.6); W.add(T.sub(-1.45, .3, 40), *armchair('coral')); who(W, T.sub(-1.45, .2, 30, .38), 0, 'mustard', 1.0, as_='pip.mum'); pumpkin(W, T, -.2, .1, 1.80, .42, 'coral', 1., .3); W.add(T.sub(1.55, .5), *flat(chair('mustard'))); who(W, T.sub(1.5, .42, -30, .44), 1, 'corallt', 1.0, as_='pip.dad'); roundtable(W, T.sub(.15, -.1), .55, .5, 'bone', things=False); shelves(W, U.sub(.6, 2.2), 2.2, 1.9, 4, 81); W.add(U.sub(2.9, 1.9, -30, .9), *[q.scale(.6) for q in flat(scooter('coral', 'coraldk'))]); poster(W, U.sub(-1.3, 2.44, 0, 1.0), 1, .8, 1.0); home(W, 0); return A, B
def iris_house(W, F, num, col='coral', dx=1.15):
    """tall and narrow with one enormous window, which is a coincidence. It closes at bedtime, slowly, like you'd expect"""
    A = base(W, F, num, 6.0, 5.8, 2.62, dx, col, COOL, 1.5, ch=(1.1, .7, .7, .7)); B = upper(W, F, -2.9, -3.85, 2.9, 2.6, 2.46, 4.05, COOL, ch=(1.4, 1.4, .8, .8)); m = fs(B, 0); B.window(m-1.36, m+1.36, .70, 3.42, .80, 1, deep=.16, trim=False, splay='edgedk', rim='edgedk'); W.add(F, B.trim(crect(m-1.36, m+1.36, .70, 3.42, .80), 'edge', .15, .30, .16)); B.window(rs(B, -1.2), rs(B, .6), 1.4, 2.5, .3, 3); A.raise_(); B.raise_(); A.col(); B.col(); band(B, .30, .52, .02)
    strip(A, ls(A, .4), .30, .25, 2.36); A.seams(fs(A, -.4), fs(A, -1.5), rs(A, .4)); B.seams(ls(B, -1.0), ls(B, 1.4), rs(B, 1.6), bs(B, 0)); glowbox(W, A.frm(fs(A, dx-1.40), 1.5)); soffit(W, F, dx, -3.35, 2.56, .12)
    # an observatory. She says it's for homework
    T = F.sub(.1, .5, -18, 6.40); W.add(T, loft([ring(circ(1.98, 12), -.10), ring(circ(1.98, 12), .55), ring(circ(1.80, 12), .66)], ['hullb', 'hullblt'], smooth=20, ink=30), loft([ring(circ(2.05, 12), .30), ring(circ(2.05, 12), .48)], 'edge', smooth=20, ink=30)); D_ = lathe([(1.74, .62), (1.66, 1.06), (1.30, 1.62), (.72, 1.98), (.02, 2.10)], 'hullblt', 22, caps=(False, False), smooth=60, ink=40); W.add(T, D_, sweep(np.array([(0, -1.80*math.cos(t), .62+1.52*math.sin(t)) for t in np.linspace(.12, 1.25, 8)]), crect(-.34, .34, -.05, .05, 0), 'ink', smooth=60, ink=40)); W.add(T.sub(0, -1.0, 0, 1.45), lathe([(.20, -.5), (.22, .3), (.30, .5), (.30, .9)], 'edge', 14, smooth=30).rot('x', 48), lathe([(.24, .9), (.02, .92)], 'lampglow', 14, glow=1).rot('x', 48).set(line=0)); W.ccyl(T, 0, 0, 1.9, -.1, 1.6)
    home(W, num); U = F.sub(0, 0, 0, 3.14); boards(W, U, bay(B)); pumpkin(W, U, .1, -1.6, 2.35, .46, 'petal', 1.0, .5, 6.); W.add(U.sub(-.85, -2.1, 34), *armchair('cushion', 1.0)); who(W, U.sub(-.85, -2.2, 24, .40), 2, 'petal3', .98, as_='iris.mum'); W.add(U.sub(.95, -2.3), cyl(.02, .8, 'trimin', 6), torus(.34, .02, 'mustard', 20, 5).rot('x', 66).move(0, 0, 1.06), gball(.17, 'aqualt', 14, 10).move(0, 0, 1.06).set(line=0), cyl(.22, .04, 'trimin', 12)); shelves(W, U.sub(-1.0, 2.0), 1.8, 2.4, 5, 91); shelves(W, U.sub(1.05, 2.0), 1.8, 2.4, 5, 92); rug(W, U.sub(0, -1.7), circ(1.5, 22), 'petal3', 'plumlt'); ladder = U.sub(.2, 1.55); W.add(ladder, *[tube([(x, -.5, 0), (x, .1, 2.2)], .03, 'trimin', 5) for x in (-.2, .2)], *[box(.42, .05, .04, 'trimin').move(0, -.5+.6*t, 2.2*t) for t in (.15, .35, .55, .75, .92)]); home(W, 0); return A, B
def plunk_house(W, F, num, col='coral', dx=-1.9):
    """everything in here is one and a half times the size it needs to be, including the soup"""
    A = base(W, F, num, 9.8, 7.0, 3.10, dx, col, WARM, 2.5, 2.62, ch=(1.7, 1.7, .9, .9)); B = upper(W, F, -4.55, -4.55, 4.55, 3.2, 2.94, 3.35, WARM, ch=(1.6, 1.6, .8, .8), under=.9); lookout(B, lw(B, -2.6), rs(B, -2.0), .92, 2.60, every=1.9); A.window(fs(A, .9), fs(A, 3.0), 1.0, 2.05, .34, 3, splay='edgedk'); A.raise_(); B.raise_(); A.col(); B.col(); band(B, .52, .80); band(B, 2.70, 2.88); strip(A, fs(A, dx+2.02), .34, .25, 2.8)
    A.seams(rs(A, -1), rs(A, 1.6), ls(A, -.6), ls(A, 1.8)); B.seams(ls(B, .4), rs(B, .6), bs(B, 2), bs(B, -2), z=(.8, None)); glowbox(W, A.frm(fs(A, dx-1.92), 1.7), .28, .86); [soffit(W, F, dx+x, -3.98, 3.05, .13) for x in (-.6, .6)]
    R = F.sub(0, 0, 0, 6.29); W.col(F, offs(B.p, -.95), 5.9, 6.29, 'roof'); terrace_rail(W, R, [(-3.3, 2.0), (-3.3, -3.2), (-2.9, -3.6), (2.9, -3.6), (3.3, -3.2), (3.3, 2.0)], 0, .62, 'edge', col=False); W.add(R, *[cyl(.05, 2.3, 'pale', 7).move(x, -2.6, 0) for x in (-2.9, .3, 2.9)], tube(bez([(-2.9, -2.6, 2.25), (-1.3, -2.6, 2.05), (.3, -2.6, 2.25)], 8), .015, 'black', 4), tube(bez([(.3, -2.6, 2.25), (1.6, -2.6, 2.05), (2.9, -2.6, 2.25)], 8), .015, 'black', 4))
    n0 = len(W.static.parts); laundry(W, R.sub(0, 0, 0), [(-2.8, -2.6, 2.16), (.2, -2.6, 2.16)], 7, ('tee', 'long')); laundry(W, R, [(.45, -2.6, 2.16), (2.8, -2.6, 2.16)], 8, ('sock', 'four', 'sock')); crownbits(W, F, 2.0, 1.4, 6.29, 2); crownbits(W, F, -2.2, 1.2, 6.29, 0)
    home(W, num); U = F.sub(0, 0, 0, 3.70); boards(W, U, bay(B)); T = U.sub(-1.4, -2.4); W.add(T, bevel(box(2.5, 1.1, .10, 'bone'), .03).move(0, 0, .72), bevel(box(2.3, .9, .70, 'coral'), .04)); W.add(T.sub(-.4, .0, 0, .82), lathe([(.42, 0), (.46, .06), (.46, .52), (.49, .56), (.44, .56), (.42, .48)], 'chrome', 20, smooth=40), cyl(.41, .02, 'mustard', 18).move(0, 0, .44), *[tube([(s*.46, -.12, .40), (s*.60, -.12, .42), (s*.60, .12, .42), (s*.46, .12, .40)], .03, 'coraldk', 6) for s in (-1, 1)], tube([(.1, .0, .46), (.42, .1, 1.0)], .03, 'wood', 6)); who(W, T.sub(.10, .95, 4, .0), 2, 'mustard', 2.0, as_='plunk.dad'); who(W, T.sub(1.05, -.1, -60, .82), 2, 'cheese', .66, as_='plunk.kid'); pumpkin(W, T, -.2, -.1, 1.98, .52, 'mustard', 1.1, .2, 6.2)
    V_ = U.sub(2.2, -2.3); W.add(V_.sub(.2, .5), *[q.scale(1.35) for q in armchair('sage')]); who(W, V_.sub(.2, .35, -8, .52), 2, 'fernlt', 1.45, as_='plunk.gran'); pumpkin(W, V_, 0, 0, 1.92, .40, 'coral', .8, .25); kitchen(W, U.sub(-1.6, 2.3), 5.0); shelves(W, U.sub(2.9, 2.45), 2.2, 2.0, 4, 95); poster(W, U.sub(4.10, .2, -90, 1.0), 1, 1.0, .8); home(W, 0); return A, B
def nw_house(W, F, num, col='coral', dx=-1.75):
    """they met at a dance and never saw a reason to stop. Downstairs is a man who works nights, and is very understanding"""
    A = base(W, F, num, 7.8, 6.4, 2.62, dx, col, MOSS, 1.6); B = upper(W, F, -1.5, -4.4, 3.9, 2.9, 2.46, 3.25, MOSS); lookout(B, lw(B, -2.6), rs(B, -1.2), .92, 2.52); A.window(fs(A, .75), fs(A, 2.55), .95, 1.85, .30, 3, splay='edgedk'); A.raise_(); B.raise_(); A.col(); B.col(); band(B, .52, .80); band(B, 2.62, 2.80); A.seams(rs(A, 0), ls(A, .4), fs(A, -.4)); B.seams(rs(B, 1.0), bs(B, 1), z=(.8, None)); glowbox(W, A.frm(fs(A, dx+1.45), 1.5)); W.col(F, offs(A.p, .1), 2.3, 2.62, 'floor')
    # a terrace, and what they grow on it
    G = F.sub(0, 0, 0, 2.60); p = plan([(-3.75, -3.0, 1.2), (-1.4, -3.0, .05), (-1.4, 2.6, .05), (-3.75, 2.6, .6)]); g = Polygon(p); k = g.buffer(-.34, join_style='mitre'); W.add(G, plate(g.difference(k), 0, .52, 'edge', ink=34, bottom=True), plate(k, 0, .34, 'soil', ink=60)); [f(W, G.sub(x, y, x*70, .34), s, **q) for f, x, y, s, q in ((strap, -3.1, -2.2, .9, {}), (bulb_plant, -2.3, -2.4, .8, dict(tip='petal')), (curl_plant, -3.2, -.8, 1.1, {}), (leafy, -2.3, -1.2, .8, dict(c='leafblue')), (strap, -2.9, .3, .9, dict(seed=2)), (bulb_plant, -2.2, .3, .9, dict(tip='mustard')), (leafy, -3.1, 1.6, .9, {}))]; tulip(W, G.sub(-1.9, -2.5, 0, .34), .8, 3, 2); vines(W, G.sub(-2.6, -3.04, 0, .45), 1.9, 4, .8, trough=False)
    crownbits(W, F, 1.4, 1.0, 5.68, 0); soffit(W, F, .9, -3.7, 2.56, .13)
    home(W, num); U = F.sub(0, 0, 0, 3.22); boards(W, U, bay(B), c='floorin'); T = U.sub(1.2, -2.6); rug(W, T, circ(1.45, 24), 'coral', 'cushion'); who(W, T.sub(-.30, 0, 78, .0), 1, 'petal', 1.22, as_='dance.a'); who(W, T.sub(.34, .04, -82, .0), 0, 'sky', 1.18, as_='dance.b'); pumpkin(W, T, 0, .2, 1.96, .46, 'mustard', 1.0, .3); W.add(U.sub(-.6, .2, 60), lathe([(.13, 0), (.18, .16), (.34, .34), (.56, .42)], 'gold', 18, smooth=50, ink=60, caps=(False, False)).rot('x', 50).move(0, -.2, 1.0), bevel(box(.6, .5, .8, 'wood'), .04)); shelves(W, U.sub(1.0, 2.2), 2.4, 1.9, 4, 97); poster(W, U.sub(3.42, .4, -90, 1.0), 0, .9, .9); home(W, 0); return A, B
def gatehouse(W, F, num=9):
    """Mrs. Vandersloop owns the only house on the station with a view of both streets, and it is a full-time job"""
    home(W, 0); w, d = 9.0, 9.2; H = 3.42; o = octo(3.9, 3.05, .95); A = Shell(W, F, rect(-w/2, -d/2, w/2, d/2, (1.0, 1.0, 1.0, 1.0)), 0, H, WARM, [(0, .10), (.20, .10), (.27, 0), (H-.25, 0), (H, -.22)], hollow=False, bat=.075); T = front(o+V(0, -.3), -9, 9, 'hullin'); A.raise_(T); W.add(F, *[frame2(octo(4.5, 3.4, 1.10)+V(0, -.02), octo(3.86, 3.03, .93)+V(0, -.02), a, b, 'edge', back=True, smooth=12, ink=34) for a, b in ((-d/2-.10, -d/2+.34), (d/2-.34, d/2+.10))])
    for s in (-1, 1): W.cbox(F, s*(w/2+1.95)/2, 0, w/2-1.95+.1, d+.1, 0, H, 'wall')
    W.cbox(F, 0, 0, 3.9, d, 3.0, H, 'wall'); B = upper(W, F, -4.1, -5.35, 4.1, 5.35, H-.16, 3.25, WARM, ch=(1.5, 1.5, 1.5, 1.5), under=.75); lookout(B, B.on(7, -1.7)-B.Lt, B.on(2, -B.L[2]+1.7), .92, 2.52); lookout(B, B.on(3, -1.7), B.on(6, -B.L[6]+1.7), .92, 2.52); B.raise_(); B.col(); band(B, .52, .80); band(B, 2.62, 2.80); B.seams(B.on(2, 5.2), B.on(6, 5.2)); A.seams(fs(A, -3.0), fs(A, 3.0), bs(A, 3.0), bs(A, -3.0), rs(A, 0), ls(A, 0))
    for y, a in ((-d/2, 0), (d/2, 180)):
        for x in (-3.05, 3.05): glowbox(W, F.sub(x, y+(.14 if a == 0 else -.14), a, 1.62), .26, .80, 4.4, .7)
    for y in (-3.05, -1.0, 1.0, 3.05): W.add(F, frame2(octo(3.94, 3.07, .96)+V(0, -.02), octo(3.60, 2.90, .90)+V(0, -.02), y-.16, y+.16, 'edge', back=True, smooth=12, ink=34))       # the ribs of the way through
    for y in (-2.03, 0, 2.03): W.add(F, front(crect(-.80, .80, -.13, .13, .08), -.02, .02, 'lampglow', glow=1, ink=60, hull=.5).rot('x', -90).move(0, y, 2.70), front(crect(-.92, .92, -.22, .22, .10), -.03, .03, 'edgedk', ink=40).rot('x', -90).move(0, y, 2.735)); W.lamp(F, (0, y, 2.1), 4.4, .75); W.glowat(F, (0, y, 2.62), .9)
    for x in (-1, 1): W.add(F, box(.09, 8.6, .10, 'wood', ink=40).move(x*1.90, 0, 1.02), *[box(.05, 1.68, .98, 'coral', ink=40).move(x*1.925, y, .03) for y in (-2.03, 0, 2.03)], *[box(.06, .10, .10, 'chrome', hull=.5).move(x*1.86, y, 1.16) for y in np.arange(-3.6, 3.7, .9)])
    # a noticeboard, a bench for waiting on, one mitten, and how tall everybody was last year
    N = F.sub(1.90, 0, 90, 1.22); W.add(N, front(crect(-.80, .80, 0, 1.0, .05), -.07, 0, 'trimin', ink=34), front(crect(-.73, .73, .07, .93, .03), -.085, -.06, 'tan', ink=60, hull=0)); r = random.Random(3)
    for i in range(8): x, z = -.55+(i % 4)*.37+r.uniform(-.04, .04), .12+(i//4)*.40+r.uniform(-.03, .03); W.add(N, front(rectp(r.uniform(.22, .32), r.uniform(.24, .32)), -.10, -.09, r.choice(('paper', 'mustard', 'petal2', 'aqualt', 'bone')), ink=60, hull=.3).rot('y', r.uniform(-7, 7)).move(x, -.002*i, z))
    B_ = F.sub(-1.62, 2.03, -90); W.add(B_, bevel(box(1.5, .42, .07, 'wood'), .02).move(0, 0, .42), *[box(.08, .36, .42, 'edgedk').move(x, 0, 0) for x in (-.6, .6)]); W.cbox(B_, 0, 0, 1.5, .42, 0, .49, 'low'); W.anchor('gatebench', B_, (0, -.55, .0)); W.add(F.sub(-1.80, -2.4, -90, 1.0), gball(1, 'corallt', 9, 7, sq=(.07, .04, .11)).move(0, -.05, .02), gball(1, 'corallt', 6, 5, sq=(.03, .03, .06)).move(.075, -.05, .03))
    M = F.sub(-1.93, 0, -90); [W.line(M, [(-.30, -.03, z), (-.10+.12*(i % 3 == 0), -.03, z)], 1.1) for i, z in enumerate(np.arange(1.2, 2.1, .11))]; W.anchor('gatehouse', F, (0, 0, 0)); W.anchor('vanderwin', F, (0, -4.6, 4.0)); W.anchor('vanderback', F, (0, 4.6, 4.0), 180)
    S = F.sub(0, -5.42, 0, 3.30); n0 = len(W.static.parts); W.add(S, front(crect(-2.35, 2.35, -.02, .50, .12), -.10, .10, 'edgedk', ink=34), *[q.move(0, 0, .11) for q in garden.word('PERIGEE LANE', .27, 'lampglow', .024, .30, -.13)]); W.lamp(S, (0, -.8, .2), 4.2, .6)
    crownbits(W, F, 2.0, -1.0, 6.51, 1); crownbits(W, F, -2.0, 1.8, 6.51, 2); C = F.sub(-1.6, -1.4, 0, 6.45); W.add(C, loft([ring(circ(1.15, 8, 22.5), 0), ring(circ(1.05, 8, 22.5), 1.3), ring(circ(1.28, 8, 22.5), 1.36), ring(circ(1.20, 8, 22.5), 1.62), ring(circ(.5, 8, 22.5), 2.1)], ['hullw', 'edge', 'hullwlt', 'hullwlt'], smooth=12, ink=30)); face_ = C.sub(0, -1.05, 0, .72); W.add(face_, cyl(.52, .06, 'edge', 20).rot('x', 90).move(0, .02, 0), cyl(.44, .03, 'lampglow', 20, glow=1, hull=.3).rot('x', 90).move(0, -.02, 0), bar(0, 0, .0, .30, -.08, -.06, .05, 'ink'), bar(0, 0, .19, -.08, -.08, -.06, .06, 'ink')); W.glowat(face_, (0, -.1, 0), .9)
    home(W, num); U = F.sub(0, 0, 0, H-.16+.42); boards(W, U, bay(B)); pumpkin(W, U, 0, -3.3, 1.86, .44, 'petal', 1.0, .3); pumpkin(W, U, 0, 3.3, 1.86, .44, 'mustard', 1.0, .3); W.add(U.sub(1.7, -3.6, -20), *armchair('petal3', 1.05)); roundtable(W, U.sub(-1.5, -3.4), .45, .55, 'bone'); W.add(U.sub(-1.8, 3.5, 200), *armchair('coral', 1.05)); pot(W, U.sub(2.9, -4.0), 'coral', curl_plant, .8); pot(W, U.sub(-2.9, 4.0), 'mustard', leafy, .8); shelves(W, U.sub(3.62, 0, -90), 2.2, 2.0, 4, 98); shelves(W, U.sub(-3.62, 0, 90), 2.2, 2.0, 4, 99); poster(W, U.sub(-2.4, .1, 0, 1.0), 1, .9, .8); partition(W, F, -3.6, .2, 3.6, .2, H-.16+.42, H-.16+2.72, [Way(0, .2, 2.3, 2.12, H-.16+.42)], c='wallrose'); home(W, 0); return A, B

# ------------------------------------------------------------------ the glass, close overhead
RIBS = [8, 36, 63, 90, 113, 141, 166, 194, 222, 248, 271, 297, 326, 351]
def glasshouse(W, m, houses, mouth):
    """a lower dome than the Parade's: you can nearly touch it, and where a house comes through, the house is the wall"""
    D = D2; sec = lambda w, h, b=.10: np.array([(-w/2+b, -h/2), (w/2-b, -h/2), (w/2, -h/2+b), (w/2, h/2-b), (w/2-b, h/2), (-w/2+b, h/2), (-w/2, h/2-b), (-w/2, -h/2+b)]); c = V(*D.c, 0)
    solid = unary_union([houses.buffer(.35), ft(GATE, -5, -5, 5, 5)])
    for a in np.radians(RIBS):
        e0 = next(e for e in np.linspace(-.03, .6, 90) if D.p(a, e)[2] > 6.6 or not solid.contains(Point(*D.p(a, e, .3)[:2]))); e = np.linspace(e0, math.pi/2*.93, 13)
        if e0 > 0: p = D.p(a, e0, .32); dm_ = bevel(box(1.7, 1.5, .85, 'beamdk', ink=30), .14); m.add(dm_, bevel(box(1.3, 1.15, .5, 'beam', ink=30), .1).move(0, 0, .8), xf=Frame(p[0], p[1], math.degrees(a)+90, p[2]-.75))      # where there's a house in the way, the roof belongs to both of them
        m.add(sweep_out(np.array([D.p(a, x, .32) for x in e]), sec(1.0, .95, .11), 'beam', c), sweep_out(np.array([D.p(a, x, -.24) for x in e]), sec(.32, .20, .04), 'beamdk', c))
    for e, w in ((.50, .62), (.95, .56)): m.add(sweep(np.array([D.p(a, e, .32) for a in np.arange(56)/56*TAU]), sec(w, w*.9), 'beam', closed=True, smooth=20, ink=30))
    m.add(sweep(np.array([D.p(a, math.pi/2*.93, .32) for a in np.arange(24)/24*TAU]), sec(1.2, 1.1), 'beam', closed=True, smooth=25, ink=30)); n = 96; A = np.arange(n+1)/n*TAU; low = lambda p: math.hypot(p[0]+69.0, p[1]+6.0) < 9.5
    for i in range(n):
        a, b = A[i], A[i+1]; mid = (a+b)/2; pm = D.p(mid, 0); q = Point(pm[0], pm[1])
        if houses.contains(q) or mouth.contains(q): continue
        z = up(pm[0], pm[1]); l = low(pm); t_ = .55 if l else 2.05; prof = [(-.25, z-.3, 'bulk3'), (-.25, z+.30, 'bulk'), (-.05, z+.40, 'bulk'), (-.05, z+t_-.08, 'bulk2'), (-.34, z+t_, 'bulk2'), (-.34, z+t_+.30, 'bulk2'), (.9, z+t_+.40, None)]
        R = [np.array([(D.c[0]+(D.r[0]+o)*math.cos(t), D.c[1]+(D.r[1]+o)*math.sin(t), h) for t in (a, b)]) for o, h, _ in prof]
        for j in range(len(prof)-1): m.add(Soup(np.array([[R[j][1], R[j][0], R[j+1][0]], [R[j][1], R[j+1][0], R[j+1][1]]]), prof[j][2], smooth=20, ink=30, line=.7))
        u = V(math.cos(mid), math.sin(mid)); p0, p1 = [V(D.c[0]+(D.r[0]+o)*math.cos(t), D.c[1]+(D.r[1]+o)*math.sin(t)) for o, t in ((-.3, a), (-.3, b))]; o0, o1 = p0+u*1.2, p1+u*1.2; W.col(I, [p0, o0, o1, p1] if cr(o0-p0, o1-p0) > 0 else [p1, o1, o0, p0], -1, 9, 'dome')
        if i % 4 == 1 and not l:                         # portholes: the station lets you look out wherever there's nothing more important
            yaw = math.degrees(math.atan2(-u[0], u[1])); F_ = Frame(D.c[0]+(D.r[0]-.06)*math.cos(mid), D.c[1]+(D.r[1]-.06)*math.sin(mid), yaw, z+1.12); m.add(front(circ(.36, 14), -.05, .05, 'edge', smooth=20), xf=F_); m.add(front(circ(.26, 14), -.07, -.04, 'ink', smooth=20, hull=.2), xf=F_)

# ------------------------------------------------------------------ the tram
TRAM = [(38., 22.6, 11.6), (24., 23.6, 11.2), (13., 22.0, 10.9), (5., 19.4, 10.6), (-3., 16.0, 10.3), (-11., 14.2, 10.1), (-18.5, 13.6, 9.9), (-26.6, 13.6, 9.7), (-33.0, 15.0, 9.3), (-40.0, 17.0, 8.8), (-47.0, 18.6, 8.6), (-54.0, 18.9, 8.8), (-61.0, 18.2, 9.3), (-67.0, 16.4, 9.9), (-74.0, 13.0, 10.8)]
def tramline(W, pts, r=1.22, step=3.1, hang=None):
    """the Number 3 goes over the rooftops in a glass tube. You can wave at it. It has right of way over the washing"""
    l = LineString(crom(pts, 12)); P = lambda t: V(*l.interpolate(np.clip(t, 0, l.length)).coords[0]); n = int(l.length/step); q = np.array([P(t) for t in np.linspace(0, l.length, int(l.length/1.05)+1)]); W.bubble.append((I, tube(q, r, 'glassblue', 16, smooth=80, ink=180, line=0)))
    W.add(I, sweep(q-V(0, 0, r*.86), np.array([(-.30, -.10), (.30, -.10), (.42, .06), (-.42, .06)]), 'edge', smooth=20, ink=40), *[tube(q+V(0, 0, -r*.86+.11)+np.column_stack([-(d := np.gradient(q, axis=0)/np.linalg.norm(np.gradient(q, axis=0), axis=1, keepdims=True))[:, 1]*x, d[:, 0]*x, 0*d[:, 0]]), .035, 'mustard', 5, smooth=60, ink=180) for x in (-.26, .26)])
    for i in range(n+1):
        t = min(max(i*step, .14), l.length-.14); a, b = P(t-.13), P(t+.13); W.add(I, tube([a, b], r*1.07, 'edge', 18, smooth=30, ink=40, hull=.8))
        if hang and i % 2: e = hang(P(t)); W.add(I, tube([P(t)+V(0, 0, r), e], .045, 'beam', 5, smooth=60, ink=180)) if e is not None else None
    return l
def tram():
    """a yellow one, with whoever's in it"""
    c = lambda w, h, b: np.array([(-w/2+b, 0), (w/2-b, 0), (w/2, b), (w/2, h-b*1.5), (w/2-b*1.5, h), (-w/2+b*1.5, h), (-w/2, h-b*1.5), (-w/2, b)]); xs = [(-1.72, .62), (-1.60, .84), (-1.20, 1.0), (1.20, 1.0), (1.60, .84), (1.72, .62)]; f = lambda k: np.column_stack([c(1.36, 1.42, .24)[:, 0]*k, c(1.36, 1.42, .24)[:, 1]*(.35+.65*k)+.16*(1-k)]); R = [np.column_stack([np.full(8, x), f(k)[:, 0], f(k)[:, 1]-.72]) for x, k in xs]
    o = [loft(R, 'tram', smooth=24, ink=34), box(3.0, 1.0, .10, 'tramdk', ink=40).move(0, 0, -.84)]
    for s_ in (1, -1):
        for x in (-.92, -.02, .88): w = front(crect(-.38, .38, -.27, .27, .10), -.03, .02, 'window', glow=1, ink=60, hull=.5); w = (w if s_ > 0 else w.rot('z', 180)).move(x, -.685*s_, .22); o.append(w)
        for x, k in ((-.98, 0), (-.76, 1), (.02, 2), (.80, 1), (1.02, 0)): o += [q.move(x, -.72*s_, .02) for q in (gball(1, 'ink', 8, 6, sq=(.10, .015, .12), hull=0).move(0, 0, .22), front(crect(-.15, .15, -.05, .13, .06), -.012, .012, 'ink', hull=0))]+([gball(1, 'ink', 6, 5, sq=(.04, .012, .05), hull=0).move(x+d, -.72*s_, .40) for d in ((-.07, .07) if k == 1 else (0,))] if k else [])
        o.append(box(3.3, .02, .07, 'coral', hull=0, ink=60).move(0, -.70*s_, -.24))
    return o+[cyl(.12, .06, 'lampglow', 10, glow=1).rot('y', 90).move(1.72, 0, -.02), cyl(.12, .06, 'coral', 10, glow=1).rot('y', 90).move(-1.76, 0, -.02)]

# ------------------------------------------------------------------ the Middle
def bigtree(W, F, s=1.):
    """the tree everybody's mother can see from her kitchen, with somebody's whole life in it"""
    z0 = F.pt(0, 0, 0)[2]; P0 = [(0, 0, -.2), (-.12, .05, .8), (.10, 0, 1.9), (.05, .05, 2.9)]; W.add(F, tube(crom(P0, 6), .4, 'pale', 12, rs=np.interp(np.linspace(0, 1, 19), [0, .10, .4, 1], [.86, .56, .42, .46]), smooth=60, ink=180).set(line=0), *[tube(crom([(0, 0, .35), (.55*math.cos(a), .55*math.sin(a), .12), (1.15*math.cos(a), 1.15*math.sin(a), -.12)], 4), .2, 'pale', 7, rs=np.linspace(.26, .06, 9), smooth=60, ink=180).set(line=0) for a in (.4, 1.9, 3.3, 4.9)]); W.ccyl(F, 0, 0, .58, 0, 3.0)
    f = lambda q: np.clip((q[:, 2]-z0-3.0)/6, 0, 1)**1.5*.14
    for i, (a, d, z, R, c) in enumerate(((.3, 2.5, 6.3, 3.5, 'cap'), (2.4, 2.3, 5.2, 2.5, 'cap'), (4.2, 2.1, 5.7, 2.6, 'cap2'), (5.6, 2.9, 4.4, 1.7, 'cap2'))):
        u = V(math.cos(a), math.sin(a), 0); e = u*d+V(0, 0, z); q = [tube(crom([V(.05, .05, 2.7), u*d*.45+V(0, 0, 3.5), u*d*.9+V(0, 0, z-1.1), e-V(0, 0, .10*R)], 5), .2, 'pale', 9, rs=np.linspace(.32, .10, 16), smooth=60, ink=180).set(line=0), cap_(R, c, .26, 28).move(*e)]
        for j in range(5): t = j*TAU/5+i; k = R*(.5+.25*(j % 2)); p = e+V(k*math.cos(t), k*math.sin(t), -.05*R); dr = .3+.35*((i+j) % 3); q += [tube([p, p-V(0, 0, dr)], .008, 'capdk', 3, caps=(False, False), hull=.3).set(line=0), gball(1, 'lampglow', 8, 6, sq=(.075, .075, .10), glow=1, hull=.6).move(*(p-V(0, 0, dr+.07))).set(line=0)]
        for x in q: x.sway = f; W.add(F, x)
        for g in gills(R, 16): W.line(F, g+e-V(0, 0, .008), .9, sway=f)
        W.lamp(F, tuple(e-V(0, 0, .9)), 6.4, .8); W.glowat(F, tuple(e-V(0, 0, .7)), 2.0)
    # the house in the tree: no grown-ups, except on Tuesdays
    T = F.sub(-.15, -.2, 24, 2.62); W.add(T, bevel(plate(Polygon(circ(1.75, 8, 22.5)), -.10, .02, 'wood', ink=34, bottom=True), .02)); [W.line(T, [(x, -math.sqrt(max(2.7-x*x, .01)), .026), (x, math.sqrt(max(2.7-x*x, .01)), .026)], .5) for x in np.arange(-1.4, 1.5, .28)]; W.col(T, circ(1.70, 8, 22.5), -.10, .02, 'floor')
    H = T.sub(.55, .55, 0, .02); o = lambda r: circ(r, 6, 30); W.add(H, loft([ring(o(.92), 0), ring(o(1.02), 1.25)], 'coral', smooth=12, ink=30), loft([ring(o(1.22), 1.20), ring(o(1.18), 1.32), ring(o(.28), 1.98), ring(o(.16), 2.05)], ['edge', 'edge', 'edgelt'], smooth=12, ink=30)); [W.add(H.sub(.80*math.sin(math.radians(a)), -.80*math.cos(math.radians(a)), a), front(circ(.30, 12)+V(0, .72), -.12, .02, 'edge', smooth=20), front(circ(.22, 12)+V(0, .72), -.14, -.10, 'lampglow', glow=1, smooth=20, hull=.3)) for a in (0, 60, -60)]; W.glowat(H, (0, -1.0, .75), 1.1); W.lamp(H, (0, -1.4, .9), 4., .6); W.ccyl(H, 0, 0, .95, 0, 1.6)
    W.add(T, *[tube([(1.62*math.cos(a), 1.62*math.sin(a), 0), (1.62*math.cos(a), 1.62*math.sin(a), .62)], .035, 'pale', 5) for a in np.radians((-160, -125, -60, -30))], tube([(1.62*math.cos(a), 1.62*math.sin(a), .60) for a in np.radians((-160, -142, -125))], .03, 'pale', 5), tube([(1.62*math.cos(a), 1.62*math.sin(a), .60) for a in np.radians((-60, -45, -30))], .03, 'pale', 5))
    L = T.sub(0, -1.72, 0, 0); W.add(L, *[tube([(x, -.02, .05), (x, -.38, -2.58)], .03, 'tan', 5) for x in (-.24, .24)], *[box(.58, .07, .05, 'wood').move(0, -.02-.36*t, -2.55*t) for t in np.linspace(.10, .92, 8)]); W.anchor('treehouse', T, (0, -.7, .03)); W.anchor('treeladder', L, (0, -.9, -2.6))
def middle(W, F):
    """F: its centre. Nobody planned it. It's what was left when all the houses had turned to face the lane"""
    bigtree(W, F.sub(-.6, .4, 40)); W.anchor('middle', F)
    S = lambda x, y, a=0, z=0.: (lambda p: spot_(p[0], p[1], a, z))(F.pt(4.7+x, 1.75+y, 0)); W.static.add(drape(plate(Polygon(np.array(circ(1.60, 16))+F.pt(4.7, 1.75, 0)[:2]), Z0-.06, Z0+.055, 'sand' if 'sand' in IDX else 'tan', ink=60))); [W.add(S(1.62*math.cos(a), 1.62*math.sin(a), math.degrees(a)+90, -.02), bevel(box(.44, .26, .22, 'wood'), .04)) for a in np.arange(0, TAU-.1, TAU/20)]
    W.add(S(.5, .3, 0, .045), lathe([(.10, 0), (.14, .22), (.16, .22)], 'coral', 10)); W.add(S(-.5, -.2, 0, .03), lathe([(.42, .0), (.22, .32), (.05, .34)], 'tan', 10, smooth=30)); W.add(S(-.2, .9, 0, .05), gball(.24, 'mustard', 12, 9).move(0, 0, .22)); W.anchor('sandpit', S(0, 0))
    G = F.sub(.6, -5.4, 8); [(W.add(G.sub(x, 0, 0), bevel(box(1.9, 1.0, .34, 'wood'), .03), box(1.7, .8, .02, 'soil', hull=0).move(0, 0, .33)), W.cbox(G, x, 0, 1.9, 1.0, 0, .4, 'low'), [f(W, G.sub(x-.6+j*.6, .05*(j % 2), j*60, .34), .5, **k) for j, (f, k) in enumerate(pl)]) for x, pl in ((-1.2, ((leafy, dict(c='leafblue')), (bulb_plant, dict(tip='coral')), (leafy, dict(c='fern')))), (1.1, ((mushroom, dict(c='coral')), (curl_plant, {}), (bulb_plant, dict(tip='mustard')))))]
    # a path that is only there because everybody walks on it, and everything they have dropped on the way
    at = lambda x, y, a=0, z=.0: (lambda p: spot_(p[0], p[1], a, z))(F.pt(x, y, 0)); r = random.Random(12)
    for i, (x, y) in enumerate(((3.4, 3.5), (2.8, 3.0), (2.2, 2.5), (1.5, 2.2), (.8, 2.1), (3.0, -.2), (2.5, .5), (2.1, 1.2), (3.2, -3.9), (2.0, -4.0), (.9, -3.8), (-.3, -3.6), (-1.3, -4.1), (-2.0, -4.9))): W.static.add(drape(plate(Polygon(circ(.33, 7, r.random()*6, .27)@rotm('z', r.uniform(0, 180))[:2, :2].T+F.pt(x, y, 0)[:2]), Z0-.02, Z0+.055, 'curb', ink=40)))
    U = at(-2.1, -2.1, 24, .02); W.add(U, plate(Polygon(rrect(1.9, 1.5, .12, 3)), 0, .025, 'coral', ink=40), *[plate(sbox(-.95+i*.38, -.75, -.76+i*.38, .75), .025, .028, 'petal2', ink=180, hull=0, line=0) for i in range(5)], cyl(.13, .02, 'bone', 14).move(.4, .2, .03), gball(.10, 'mustard', 8, 6).move(-.4, -.3, .12), bevel(box(.42, .30, .24, 'wood'), .03).move(-.5, .35, .03), cyl(.10, .16, 'aqua', 10, .08).move(.1, -.35, .03)); W.anchor('blanket', U)
    K = at(-3.4, 2.6, 20); W.add(K, loft([ring(circ(1.05, 18, 0, .72), 0), ring(circ(1.16, 18, 0, .82), .16), ring(circ(1.10, 18, 0, .77), .24), ring(circ(.98, 18, 0, .66), .20), ring(circ(.94, 18, 0, .62), .07)], ['aqua', 'aqualt', 'aqua', 'aqua'], caps=(True, False), smooth=50, ink=60), plate(Polygon(circ(.97, 18, 0, .65)), .10, .13, 'glassblue', ink=180, hull=0), gball(.13, 'mustard', 9, 7).move(.3, .1, .20), gball(.07, 'mustard', 7, 6).move(.40, .02, .34)); W.ccyl(K, 0, 0, .95, 0, .24, 'low'); W.anchor('pool', K)
    Q = at(-5.3, .6, 78); W.add(Q, *[cyl(.045, 1.7, 'pale', 6).move(x, 0, 0) for x in (-1.1, 1.1)], tube([(-1.1, 0, 1.62), (1.1, 0, 1.62)], .03, 'pale', 5), *[Soup(np.array([[(-1.0, 0, 1.63), (1.0, 0, 1.63), (1.25, s_*1.15, .02)], [(-1.0, 0, 1.63), (1.25, s_*1.15, .02), (-1.25, s_*1.15, .02)]])[:, ::s_], 'petal3' if s_ > 0 else 'petal', smooth=20, ink=30) for s_ in (1, -1)], *[Soup(np.array([[(-1.0, 0, 1.63), (1.0, 0, 1.63), (1.25, s_*1.15, .02)], [(-1.0, 0, 1.63), (1.25, s_*1.15, .02), (-1.25, s_*1.15, .02)]])[:, ::-s_], 'plumdk' if 'plumdk' in IDX else 'reddk', smooth=20, ink=30, hull=0) for s_ in (1, -1)]); W.lamp(Q, (0, 0, .7), 2.6, .5); W.anchor('tent', Q, (1.9, 0, 0)); W.col(Q, [(-1.1, -.9), (1.1, -.9), (1.1, .9), (-1.1, .9)], 0, 1.2, 'low')
    for x, y, a, kind in ((6.9, -4.6, 0, 0), (-1.8, 4.9, 70, 1), (-4.6, 4.2, 40, 2), (5.6, 3.6, 10, 0), (.4, 5.4, 0, 1), (-6.0, -1.6, 0, 2)): g = at(x, y, a, .01); (crozier(W, g, 1.25, int(abs(x)*3)), strap(W, g.sub(.4, .1), 1.1, 1, 0), bells(W, g.sub(-.2, .4), 1.1, 2, 'petal')) if kind == 0 else (tulip(W, g, 1.0, int(abs(x)*3) % 9, 3), strap(W, g.sub(-.4, .2), 1.0, 2, 1), cushion_(W, g.sub(.35, .3), 1.2, 1, 'bush')) if kind == 1 else (strap(W, g, 1.3, 3, 2), bells(W, g.sub(.4, 0), 1.2, 4, 'mustard'), cushion_(W, g.sub(-.3, -.3), 1.3, 2, 'moss'))
    W.anchor('garden', G, (-2.9, 0, 0), 90)
    P = F.sub(-4.6, -3.4, 62); [(W.add(P.sub(x, 0), cyl(.06, 2.3, 'pale', 8), gball(.09, 'coral', 8, 6).move(0, 0, 2.34).set(line=0)), W.ccyl(P, x, 0, .10, 0, 2.3)) for x in (-1.9, 1.9)]; W.add(P, tube(bez([(-1.9, 0, 2.2), (0, 0, 2.02), (1.9, 0, 2.2)], 8), .014, 'black', 4)); laundry(W, P, [(-1.75, 0, 2.12), (1.75, 0, 2.12)], 11, ('towel', 'sock', 'tee', 'sock', 'four'))
    bench(W, F.sub(-2.4, -6.3, 205), 'bench', 2.0, 'midbench'); gnome(W, F.sub(2.3, -4.7, 30)); lightbulb(W, F.sub(6.95, .95, 0), .8, 2); mushroom(W, F.sub(6.6, 3.7, 0), 1.2, 'coral', seed=3); mushroom(W, F.sub(7.0, 3.1, 0), .7, 'mustard', seed=1); W.anchor('laneball', F.sub(4.2, -1.9))

# ------------------------------------------------------------------ putting it down
class Lane:
    """everything, in an order that lets each thing know what was there first"""
    def __init__(s, W, new=True):
        s.W = W; D0 = W.dome; W.dome = D2; n0 = len(W.cols); h = {k: Frame(*v) for k, v in PLOT.items()}
        for F, x0, y0, x1, y1 in ((HAM, -5.8, -5.0, 5.4, 6.9), (EARLY, -5.8, -4.3, 5.5, 5.7), (h['supper'], -4.3, -3.4, 4.3, 3.4), (h['pip'], -4.1, -3.4, 4.1, 3.2), (h['iris'], -3, -2.9, 3, 2.9), (h['plunk'], -4.9, -3.5, 4.9, 3.5), (h['nw'], -3.9, -3.2, 3.9, 3.2)): g = ft(F, x0, y0, x1, y1); z = float(np.mean(rise(*np.array(g.exterior.coords)[:4].T))) if F not in (HAM, EARLY) else 0.; PADS.append((g, z)); F.o[2] = z+Z0
        PADS.append((ft(GATE, -4.6, -4.8, 4.6, 4.8), 0.)); GATE.o[2] = Z0; s.h = h; s.n0 = n0; s.D0 = D0
    def houses(s):
        W, h = s.W, s.h; s.doors = []
        ham_home(W, HAM, 6, 'coral', 2.75, beds=False); garden_house(W, EARLY, 1, 'doorred', -2.15, beds=False); say('two old ones')
        for k, f, n, dx in (('supper', supper_house, 10, 1.95), ('pip', pip_house, 11, 2.2), ('iris', iris_house, 12, 1.15), ('plunk', plunk_house, 13, -1.9), ('nw', nw_house, 14, -1.75)): f(W, h[k], n); W.anchor('room%d' % n, h[k], (0, -1, 3.6)); s.doors.append((h[k], dx, 1.7 if k != 'plunk' else 2.5, {'supper': 3.4, 'pip': 3.2, 'iris': 2.9, 'plunk': 3.5, 'nw': 3.2}[k]))
        gatehouse(W, GATE); W.anchor('room9', GATE, (0, 0, 4)); W.anchor('room6', HAM, (0, 0, 2)); W.anchor('room1', EARLY, (0, 0, 2)); s.doors += [(HAM, 2.75, 1.9, 2.3), (EARLY, -2.15, 1.8, 2.5)]; say('new ones')
        s.built = unary_union([Polygon([(x, -y) for x, y in c['p']]).buffer(0) if 'p' in c else Point(c['c'][0], -c['c'][1]).buffer(c['c'][2]) for c in W.cols[s.n0:] if c['y0'] < 2.4+Z0 and c.get('t') != 'low' or c['y0'] < .6]); s.low = unary_union([s.built]); W.dome = s.D0
    def ground(s, G, parade=None):
        """parade: what the main street already has under it"""
        W = s.W; gate = ft(GATE, -1.93, -5.2, 1.93, 5.2); s.lane = unary_union([L_.buffer(1.62), Point(-43.1, 8.6).buffer(2.2), Point(-46.4, 19.8).buffer(2.7), Point(-38.0, -4.0).buffer(2.4), Point(-62.6, 14.6).buffer(2.3)]).buffer(1.2).buffer(-1.2).difference(ft(GATE, -6, -4.7, 6, 4.7).difference(gate)); s.lane = s.lane.difference(Polygon([(-5.2, -20), (4, -20), (4, 20), (-5.2, 20)]) if parade is None else parade)
        ap = [ft(F, dx-w/2-.18, -yf-3.4, dx+w/2+.18, -yf+.3) for F, dx, w, yf in s.doors]+[ft(s.h['pip'], -3.0, -6.4, .62, -3.0)]; s.aprons = unary_union([a.difference(s.lane) for a in ap]); s.aprons = unary_union([g for g in polys(s.aprons)])
        snick = S_.buffer(.78).difference(s.lane).difference(s.built); s.snick = snick; dome_in = unary_union([in2, ft(GATE, -4.4, -5.0, 4.4, 5.2)]); walls = s.built.buffer(.04); keep = unary_union([s.lane.buffer(.015), s.aprons.buffer(.10), snick.buffer(.30), walls, Point(*MID).buffer(MR+.6)])
        near = L_.buffer(4.7).intersection(dome_in); mouth = L_.intersection(sbox(-22.4, -9, -6.2, 3)).buffer(4.0, cap_style='flat'); region = near.union(mouth) if parade is not None else near.union(mouth); s.beds = plots(region.difference(keep))
        s.lawn = in2.difference(unary_union([s.lane, s.aprons, snick, *s.beds, s.built.buffer(-.95)])).buffer(-.02).buffer(.02); s.all = unary_union([s.lane, s.aprons, snick, *s.beds, in2, ft(GATE, -4.6, -4.7, 4.6, 4.7)]); say('beds', len(s.beds), round(sum(g.area for g in s.beds)), 'm2')
        kerb = s.lane.buffer(.0).difference(s.lane.buffer(-.30)); inner = s.lane.buffer(-.30); G.add(drape(plate(inner, 0, .125, 'walk', ink=180, line=0)), drape(plate(kerb, -.02, .135, 'curb', ink=40)), drape(plate(s.aprons, 0, .128, 'plaza', ink=40)), drape(plate(s.lawn, 0, .14, 'lawn', side='lawndk', ink=40, line=.8), 1.4))
        # joints: big slabs across, one wandering line down the middle, and the kerb in blocks
        r = random.Random(4)
        for i, t in enumerate(np.arange(.8, L_.length, 2.35)):
            p, q = (V(*L_.interpolate(t+e).coords[0]) for e in (0, .1)); u = (q-p)/np.linalg.norm(q-p); n = V(-u[1], u[0])+u*r.uniform(-.16, .16); l = LineString([p-n*4, p+n*4]).intersection(inner)
            for g in (l.geoms if hasattr(l, 'geoms') else [l]):
                if g.length > .5 and g.distance(Point(*p)) < .3: dline(G, np.array(g.coords), .130, .75)
        m = np.array([V(*L_.interpolate(t).coords[0])+(lambda u: V(-u[1], u[0]))((V(*L_.interpolate(t+.1).coords[0])-V(*L_.interpolate(t).coords[0]))/.1)*.55*math.sin(t*.21+1) for t in np.arange(.2, L_.length-.2, .7)]); [dline(G, np.array(g.coords), .130, .6) for g in (lambda l: l.geoms if hasattr(l, 'geoms') else [l])(LineString(m).intersection(inner)) if g.length > .5]
        for pg in polys(s.lane):
            for rg in [pg.exterior, *pg.interiors]:
                for t in np.arange(0, rg.length, 1.15):
                    p, q = V(*rg.interpolate(t).coords[0]), V(*rg.interpolate((t+.05) % rg.length).coords[0]); u = (q-p)/max(np.linalg.norm(q-p), 1e-6); n = V(-u[1], u[0]); n = n if inner.contains(Point(*(p+n*.4))) else -n
                    if inner.contains(Point(*(p+n*.45))): dline(G, np.array([p, p+n*.30]), .140, .55, .4)
        for F, dx, w, yf in s.doors:
            if F not in (HAM,): E = F.sub(dx, -yf-.62, 0, .015); W.add(E, bevel(plate(Polygon(rrect(w*.82, .62, .10, 3)), 0, .03, 'plumdk' if 'plumdk' in IDX else 'reddk', ink=40), .008), plate(Polygon(rrect(w*.68, .46, .07, 3)), .03, .034, 'coral', ink=180, hull=0, line=.6))
        # the snicket: stones, because nobody asked permission
        G.add(drape(plate(s.snick, 0, .12, 'soil', ink=180, line=0)))
        k = 0
        for t in np.arange(.2, S_.length, .62):
            p = V(*S_.interpolate(t).coords[0]); u = V(*S_.interpolate(t+.1).coords[0])-p; u /= max(np.linalg.norm(u), 1e-6); n = V(-u[1], u[0]); q = p+n*(.20 if k % 2 else -.20); k += 1; g = Polygon(circ(.36, 7, r.random()*TAU, .29)@rotm('z', r.uniform(0, 180))[:2, :2].T+q)
            if s.snick.contains(Point(*q)): G.add(drape(plate(g, 0, .155, 'curb' if k % 3 else 'walk', ink=40)))
        s.stone = s.snick
    def verge(s):
        """the beds: a kerb you could sit on, and too many plants"""
        W = s.W; sp = lambda z: (lambda x, y, a=0: spot_(x, y, a, z)); s.trees = []
        kerbed(W, s.beds)
        T = [(-10.8, -7.2, .92, 'cap', 1), (-8.2, -.6, .88, 'cap2', 3), (-33.4, -1.6, 1.0, 'cap', 4), (-41.0, -7.0, .95, 'cap', 5), (-39.6, 1.2, .92, 'cap2', 6), (-46.2, 15.6, 1.02, 'cap', 7), (-40.0, 15.2, .95, 'cap', 8), (-42.4, 23.6, .9, 'cap2', 9), (-54.4, 24.0, 1.0, 'cap', 10), (-56.2, 16.6, 1.05, 'cap', 11), (-46.2, -1.4, .85, 'cap', 12), (-52.2, 17.2, .8, 'cap2', 13)]
        for x, y, k, c, sd in T:
            b = min(s.beds, key=lambda g: g.distance(Point(x, y))); q = Point(x, y)
            if not b.buffer(-.3).contains(q): i_ = b.buffer(-.45); i_ = i_ if not i_.is_empty else b.buffer(-.2); q = i_.exterior.interpolate(i_.exterior.project(q)) if i_.geom_type == 'Polygon' else i_.representative_point()
            if q.distance(Point(x, y)) > 2.6: print('  tree', sd, 'has nowhere to go', round(q.distance(Point(x, y)), 1)); continue
            parasol(W, sp(.17)(q.x, q.y, sd*50), k, c, sd, 3 if sd % 3 else 4); s.trees.append(q)
        for i, g in enumerate(s.beds): sow(W, g, i+1, sp(.17), skip=lambda x, y: any(math.hypot(x-t.x, y-t.y) < .42 for t in s.trees))
        # bollards where a bed turns a corner by somebody's front door
        done = []
        for g in s.beds:
            for x, y in np.array(g.exterior.simplify(.3).coords)[:-1]:
                p = Point(x, y); l = g.exterior; t = l.project(p); a, b, c = (V(*l.interpolate((t+e) % l.length).coords[0]) for e in (-.9, 0, .9)); ang = math.degrees(math.acos(np.clip((a-b)@(c-b)/(np.linalg.norm(a-b)*np.linalg.norm(c-b)+1e-9), -1, 1)))
                if ang < 122 and s.lane.distance(p) < .8 and s.built.distance(p) > .8 and all(math.hypot(x-u, y-v) > 2.7 for u, v in done):
                    q = V(x, y)+(lambda n: n/max(np.linalg.norm(n), 1e-6))(V(*g.buffer(-.3).exterior.interpolate(g.buffer(-.3).exterior.project(p)).coords[0])-V(x, y) if g.buffer(-.3).geom_type == 'Polygon' else V(0, 0))*.32; bollard(W, spot_(q[0], q[1], 0, .28)); done.append((x, y))
        print('  bollards', len(done)); r = random.Random(9)
        # behind and between the houses: hedges and grass, thick enough that you can't see how little there is
        plot = Polygon([(-68, -3.2), (-62.9, .4), (-60.4, -2.6), (-56.4, -4.1), (-49.6, -4.6), (-49.6, -18), (-68, -18)]).intersection(in2.buffer(-1.5)); back = s.lawn.buffer(-.5).difference(unary_union([Point(*MID).buffer(MR+.4), plot, sbox(-58, -3.4, -46, .4), Point(-34, 13.6).buffer(2.6), Point(-32.6, 17.6).buffer(2.6), Point(-70.2, 14.2).buffer(2.4)])); x0, y0, x1, y1 = back.bounds; n = 0; put_ = []
        for _ in range(1400):
            x, y = r.uniform(x0, x1), r.uniform(y0, y1); p = Point(x, y)
            if n > 46: break
            if not back.contains(p) or any(math.hypot(x-a, y-b) < c for a, b, c in put_) or s.lane.distance(p) < 1.: continue
            wall = in2.exterior.distance(p)
            if wall < 2.6 or r.random() < .25: bush(W, spot_(x, y, r.uniform(0, 360), .01), r.uniform(.8, 1.15), r.randint(0, 4), r.choice(('bush', 'fern', 'bush')), r.choice((None, None, 'coral', 'mustard'))); put_.append((x, y, 1.7))
            else: r.choice((lambda: curl_plant(W, spot_(x, y, 0, .01), r.uniform(.9, 1.3), 'fern', 'coral', r.randint(0, 9)), lambda: strap(W, spot_(x, y, r.uniform(0, 360), .01), 1.1, r.randint(0, 4), 0), lambda: tuft(W, spot_(x, y, 0, .02), 1.1, seed=r.randint(0, 9)), lambda: lightbulb(W, spot_(x, y, 0, .01), .9, r.randint(0, 6), light=False)))(); put_.append((x, y, .9))
            n += 1
    def life(s):
        """what people have left lying about"""
        W = s.W; middle(W, spot_(*MID)); a, b = HAM.pt(3.42-.0, -4.55, 5.1), EARLY.pt(2.44, -5.0, 4.4); W.add(I, tube(bez([a, (a+b)/2-V(0, 0, .55), b], 12), .013, 'black', 4)); d = (b-a)[:2]/np.linalg.norm((b-a)[:2]); yaw = math.degrees(math.atan2(d[1], d[0]))
        for p, k in ((a, 1), (b, -1)): W.add(Frame(p[0], p[1], yaw, p[2]), lathe([(.075, -.10), (.085, -.10), (.085, .10), (.075, .10)], 'chrome', 12, smooth=30).rot('y', 90).move(-k*.08, 0, 0), lathe([(.088, -.05), (.088, .05)], 'coral', 12, smooth=30, caps=(False, False)).rot('y', 90).move(-k*.08, 0, 0))
        W.anchor('string1', Frame(*a), (0, 0, 0)); W.anchor('string2', Frame(*b), (0, 0, 0))
        mailbox(W, HAM.sub(4.75, -5.35), 'robot', 6); mailbox(W, EARLY.sub(.35, -5.35), 'saucer', 1)
        for k, x, kind, n in (('supper', .5, 'fish', 10), ('pip', 3.75, 'rocket', 11), ('iris', -.4, 'saucer', 12), ('plunk', .1, 'plain', 13), ('nw', -3.2, 'rocket', 14)): F = s.h[k]; mailbox(W, F.sub(x, {'supper': -4.3, 'pip': -4.1, 'iris': -3.8, 'plunk': -4.5, 'nw': -4.1}[k]), kind, n)
        backs(W, spot_, up); g_ = lambda deg: (lambda F: Frame(F.o[0], F.o[1], F.yaw, up(F.o[0], F.o[1])+.36))(wallf(D2, deg, off=-.30)); goal(W, W.goalwall); W.anchor('chalkgoal', W.goalwall, (.15, 0, 0)); edge_(W, spot_, -70.1, -5.3, -56)
        L1 = spot_(-54.0, -1.5, 3); [(W.add(L1.sub(x_, 0), cyl(.055, 2.25, 'pale', 8), gball(.08, 'coral', 8, 6).move(0, 0, 2.28).set(line=0)), W.ccyl(L1, x_, 0, .10, 0, 2.2)) for x_ in (-3.0, 3.0)]; W.add(L1, tube(bez([(-3.0, 0, 2.16), (0, 0, 1.98), (3.0, 0, 2.16)], 9), .014, 'black', 4)); laundry(W, L1, [(-2.8, 0, 2.08), (2.8, 0, 2.08)], 21, ('four', 'tee', 'towel', 'sock', 'tee', 'long', 'sock'))
        bins(W, spot_(-48.2, -.75, 180, .02)); tarp(W, spot_(-32.6, 17.6, 64, .02)); rack(W, spot_(-34.0, 13.2, -36, .02)); library(W, spot_(-69.6, 15.4, 128, .02)); bench(W, spot_(-71.2, 13.0, 104, .02), 'bench', 2.2); hopscotch(W, spot_, -46.9, 18.9, 38); W.anchor('hopscotch', spot_(-46.9, 18.9, 38))
        chalk(W, spot_, -43.4, 9.4, 80, [(0, 0), (.32, .10), (.62, .52), (.32, .94), (0, 1.04), (-.05, .52), (0, 0)]); chalk(W, spot_, -43.4, 9.4, 80, [(.02, .02), (-.34, -.14), (-.05, .30)]); chalk(W, spot_, -43.4, 9.4, 80, [(.02, 1.02), (-.34, 1.18), (-.05, .74)]); chalk(W, spot_, -43.4, 9.4, 80, [(.30+.11*math.cos(t), .52+.11*math.sin(t)) for t in np.linspace(0, TAU, 9)]); [chalk(W, spot_, -43.4, 9.4, 80, [(-.16-.2*(i % 2), .36+i*.16), (-.46-.1*(i % 2), .36+i*.16)]) for i in range(3)]
        for i, deg in enumerate((10, 20, 28, 44, 57, 69, 104, 124, 133, 146, 155, 171, 180, 187, 199, 246, 262, 283, 340)):
            F = wallf(D2, deg); q = Point(*F.o[:2])
            if s.built.buffer(.5).contains(q) or ft(GATE, -5, -6, 5, 6).contains(q): continue
            climber(W, Frame(F.o[0], F.o[1], F.yaw, up(*F.o[:2])+.10), (1.0, .86, .94)[i % 3], i)
        for px, py, dx_, dy_, kind in ((-60, 10.05, 1, 0, 0), (-60, -4.5, .3, 1, 2), (-28.4, 9.6, -1, 0, 0), (-28.4, 5.6, -1, 0, 1), (-26, 16.5, -1, .18, 2), (-52.0, -14.5, .4, .1, 0), (-41.0, 30.5, .1, -1, 1), (-55.6, 33.0, .2, -1, 0), (-66.0, 30.0, .5, -.4, 2)):
            h = onwall(s.built, (px, py), (dx_, dy_))
            if h: climber(W, Frame(h[0], h[1], h[2], up(h[0], h[1])+.12), (1.05, .92, 1.0)[kind], kind+3)
        S1 = spot_(-34.2, -7.0, 40); W.add(S1, *flat(scooter())); W.cbox(S1, 0, 0, .7, 1.5, 0, .9)
        for pts, n in (([HAM.pt(5.2, 1.0, 6.2)-V(0, 0, .0), s.h['plunk'].pt(-3.6, -4.4, 5.9)], 14), ([s.h['nw'].pt(3.6, -4.2, 5.2), HAM.pt(-3.4, 3.5, 6.4)], 0)): string_lights(W, pts, n) if n else None
    def shut(s, W, m):
        """the glass, and what's under the floor"""
        s.mouth = ft(GATE, -4.6, -8, 4.6, 8); glasshouse(W, m, s.built, s.mouth); D = D2; hull = Polygon(D.ring(1, 72, 9)).difference(Polygon(D.ring(1, 72, .6))).difference(Polygon(Dome((5.5, 12), (31, 39), 30).ring(1, 72, .5))); m.add(plate(hull, -1.5, -1.1, 'bulk3', ink=30)); m.add(loft([ring(D.ring(1, 72, .9), -1.3), ring(D.ring(1, 72, .9), -.2)], 'bulk', caps=(False, False), smooth=30, ink=30))
        l = tramline(W, TRAM); s.tram = [[round(float(v), 3) for v in g3(l.interpolate(t).coords[0])] for t in np.arange(0, l.length, .8)]
    def route(s): return [g3((*(q := L_.interpolate(t).coords[0]), up(*q)+.13)) for t in np.arange(0, L_.length, 1.5)]
    def heights(s, X, Y):
        """for the height map: how high the ground is"""
        h = np.full(np.shape(X), np.nan); m = X < -5.2; r = rise(X, Y); ins = shapely.contains_xy(in2.buffer(.6), X, Y); h[ins] = (r+.14)[ins]
        for g, z in ((s.lane, .125), (s.aprons, .128), (s.snick, .16)): q = shapely.contains_xy(g.buffer(.02), X, Y); h[q] = (r+z)[q]
        return h
if __name__ == '__main__':
    W = World(); W.glass = []; W.tubes = {}; W.dome = D2; G = Model(); dm = Model(); L = Lane(W); L.houses(); L.ground(G); L.verge(); L.life(); L.shut(W, dm)
    l = LineString(crom(TRAM, 12)); a, b, c = (V(*l.interpolate(.74*l.length+e).coords[0]) for e in (0, -.1, .1)); W.add(Frame(a[0], a[1], math.degrees(math.atan2(c[1]-b[1], c[0]-b[0])), a[2]), *tram()); say('planted', sum(len(p.P) for p in W.static.parts)); RECT = (-78., -20., 74., 56.)
    def height(X, Y): h = L.heights(X, Y); return np.where(np.isfinite(h), h, .1)
    bake(W, G, dm, height, in2, RECT, '_lane_ground.png', '_lane_height.png'); export(W, G, dm, RECT, '_lane.glb'); describe(W, D2, RECT, '_lane.json')
