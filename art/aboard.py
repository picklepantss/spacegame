"""The same streets again, by people who build ships.

roomy.py is the milestone and stays as it is, for comparison. This starts from that street (same ground plan, same doors, benches and routes, because people
live here) and goes on from it. What's been decided so far:

  nobody here built a house: they parked                         metal is ordinary, and so are doors that open by themselves
  the floor is an empty stage with one pale edge                 a lamp makes one pool of light
  black belongs to space, and nothing crosses it but what flies  a plant is somebody, or it isn't there
  if in doubt, leave it out

Run: OUT=somewhere python art/aboard.py [--draft | --fast]  ->  aboard.*   then  look.html?d=aboard
"""
import os, re, sys, random, inspect
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from props import *
from tech import *
from bake import *
import loaf as LF, lane as LA, parade as PR, arch, garden, gardens as GD, number6, number10, doorstep, saturnino as SAT
from loaf import *
from loaf import _q
from lane import Lane, GATE, EARLY, HAM, TRAM, D2, in2, polys, spot_, up, rise, drape, ft, L_, S_, MID, MR, cr, wallf, kerbed, plots
from street import charge_bay
from shell import offs
from kit import ball as gball, tess
from craft import slab
from cabin import rr
from scene import pools

nop = lambda *a, **k: None
sm_ = lambda q, **k: q.set(line=0, smooth=80, ink=180, **k)
W = World(); W.live = True; W.glass = []; W.tubes = {}; W.arrow = []; D = W.dome = Dome((5.5, 12), (31, 39), 30); AL = 15.6
# ------------------------------------------------------------------ the plan, exactly as it is
CP = crom([(0, -15), (0, -7), (0, 1), (.3, 9), (2.0, 17.5), (6, 25.5), (12.5, 31), (21, 33), (36, 33)], 10); CL = LineString(CP)
def along(s): p = CL.interpolate(s); q = CL.interpolate(s+.05); t = V(q.x-p.x, q.y-p.y); return V(p.x, p.y), t/np.linalg.norm(t)
def face(f): return math.degrees(math.atan2(f[0], -f[1]))
def beside(s, d): p, t = along(s); n = V(-t[1], t[0]); q = p+n*d; return Frame(q[0], q[1], face(-n*np.sign(d)))
def sat(y): return min(np.arange(0, CL.length, .1), key=lambda s: abs(CL.interpolate(s).y-y))
def disc(x, y, r): return Point(x, y).buffer(r, 24)
def way(p, w): return LineString(crom(p, 6)).buffer(w/2, join_style='round')
inside = Polygon(D.ring(.992)); RW = 2.9
road = CL.buffer(RW, cap_style='flat').union(Point(0, -15).buffer(6.3, 24)).buffer(2.2).buffer(-2.2).difference(Point(0, -15).buffer(2.3, 24)).intersection(inside)
gs = next(s for s in np.arange(20, CL.length, .05) if not inside.contains(CL.interpolate(s))); gp, gt = along(gs); GF = Frame(gp[0], gp[1], face(-gt))
SF = Frame(10.9, 10.2, -27, .12); HB, HC = beside(sat(20.0), 9.8), beside(sat(27.6), 9.9); HD = beside(sat(32.1), 10.2)
HH = Frame(10.7, -7.6, -90, .12); ROW = Frame(-10.8, 8.3, 90, .12); g_ = V(.92, -.39); HG = Frame(12.9*g_[0], -15+12.9*g_[1], face(-g_)); HE = Frame(21.6, 22.4, 180)
for q in (HB, HC, HD, HG, HE): q.o[2] = .12

# ------------------------------------------------------------------ the fatter pencil, for things that were drawn before it was found
_p = inspect.getsource(LF.porch); assert _p.count('(.02, .33)]') == 1; exec(_p.replace('(.02, .33)]', '(.001, .33)]'), LF.__dict__); porch = number10.porch = LF.porch      # there was a pinhole in the middle of every porch light
class Made(Soft):
    """keeps a list, so that whatever stands on the ground can be given something to stand on"""
    made = []
    def __init__(s, *a, **k): super().__init__(*a, **k); Made.made.append(s)
def upper2(W, F, x0, y0, x1, y1, z, H, pal, ch=None, under=.85, **k): return mass(W, F, x0, y0, x1, y1, z, H, BUTTER if x0 < 0 else ROSY, r=1.5, top=1.2, belly=.5, **k)
def lookout2(sh, s0, s1, z0, z1, kind=0, every=0): return sh.window(s0, s1, z0, z1, .55, kind)
def soften(mod, tint, **more):
    Made.TINT = tint; Made.made = []
    for k, v in {**dict(Shell=Made, door=door2, collar=nop, vent=nop, hatchplate=nop, heatpump=nop, clampon=nop, glasstube=nop, rib=lambda *a, **k: (None, None, 0.), ribcol=nop, riblight=nop, upper=upper2, lookout=lookout2, band=nop, strip=nop, climber=nop, pot=nop, bollard=nop, planter=nop, boards=boards2, string_lights=nop), **more}.items():
        if hasattr(mod, k): setattr(mod, k, v)
def skirt(W, F, shells, z=.17, r=.20, c='bump', out=.05):
    """one bumper round several rooms: what's between them doesn't need one"""
    a = [Polygon(arcring(s.cs, s.cr, float(s.inset(z)))[0]) for s in shells]; g = unary_union(a).exterior; L = g.length; gap = [tuple(sorted((g.project(Point(*s.m([(p, z, 0)])[0][:2])), g.project(Point(*s.m([(q, z, 0)])[0][:2]))))) for s in shells for p, q, h in s.gaps if g.distance(Point(*s.m([((p+q)/2, z, 0)])[0][:2])) < .06]
    cuts = sorted((a, b) if b-a < L/2 else (b, a+L) for a, b in gap) or [(0, 0)]; ends = [(cuts[i][1], cuts[(i+1) % len(cuts)][0]+(L if i == len(cuts)-1 else 0)) for i in range(len(cuts))]
    for u, v in ends:
        n = max(8, int((v-u)/.16)); t = np.linspace(u+(.1 if gap else 0), v-(.1 if gap else 0), n); P = np.array([(*g.interpolate(q % L).coords[0], z) for q in t]); q_ = np.gradient(P[:, :2], axis=0); q_ /= np.linalg.norm(q_, axis=1, keepdims=True)+1e-9; P[:, :2] += np.column_stack([q_[:, 1], -q_[:, 0]])*out*(1 if g.is_ccw else -1); W.add(F, tube(P, r, c, 10, rs=np.minimum(1, .45+np.minimum(np.arange(n), np.arange(n)[::-1])*.28)*r, smooth=70, ink=180))

# ------------------------------------------------------------------ things
LAMPS = []
def lamp2(W, F, k=1., tall=4.5, lean=0., reach=1.35, tip=10., far=9.4):
    """somebody tall in a hat, leaning over to hear what you said. No two of them stand up straight, and none of them the same way"""
    LAMPS.append((float(F.o[0]), float(F.o[1]))); T, b = tall, lean; P = crom([(0, 0, 0), (b*.5, .16, T*.30), (b*.55, .22, T*.62), (b*.2, -.10, T*.93), (0, -reach*.58, T*1.05), (0, -reach, T*.93)], 8); n = len(P)
    W.add(F, lathe([(.46, -.05), (.46, .07), (.38, .20), (.22, .32)], 'lampdk', 22, smooth=60, ink=60), tube(P, .12, 'lamp', 12, rs=np.interp(np.linspace(0, 1, n), [0, .12, .55, 1], [.215, .150, .115, .080]), smooth=80, ink=180).set(line=0))
    e = P[-1]; hat = [tuple(q) for q in crom([(.30, -.40), (.70, -.31), (.885, -.06), (.66, .27), (.30, .44), (.125, .52)], 4)]+[(.10, .63), (.05, .68), (0, .69)]; W.add(F, lathe(hat, 'lamp', 30, smooth=60, ink=60, caps=(False, True)).rot('x', tip).move(*e), lathe([(.02, -.24), (.45, -.25), (.70, -.30)], 'lamplt' if 'lamplt' in IDX else 'lampglow', 30, caps=(False, False), glow=.4).rot('x', tip).move(*e), gball(.36, 'lampglow', 20, 14, glow=1, hull=.5).move(0, 0, -.38).rot('x', tip).move(*e).set(line=0))
    W.ccyl(F, 0, 0, .36, 0, .34); W.ccyl(F, 0, 0, .21, 0, 6); p = (0, -reach, T*.93-.62); W.lamp(F, p, far, 1.12*k); W.glowat(F, (0, -reach, T*.93-.40), 1.75, 'lamp')
HILLS = []                                               # x, y, how wide, how high: the ground swells up to meet a tree
def hill(x, y): return sum((h*np.clip(1-((np.asarray(x)-a)**2+(np.asarray(y)-b)**2)/r**2, 0, 1)**2 for a, b, r, h in HILLS), np.zeros(np.shape(x)))
def mound(x, y, r, h, base=None):
    HILLS.append((x, y, r, h)); q = np.linspace(1, 0, 9); z0 = .13 if base is None else base; s = lathe([(r*t, h*(1-t*t)**2) for t in q], 'felt', 34, smooth=80, ink=180, caps=(False, False)).set(line=0); s = s.move(x, y, z0+.012); s.P[..., 2] += rise(s.P[..., 0], s.P[..., 1]); W.static.add(s)
def tree2(x, y, h, c='leafylt', c2=None, a=0, k=1., hl=None):
    """a tree that knows it's being looked at"""
    q = float(hill(x, y)); gumtree(W, Frame(x, y, a, .13+up(x, y)+q-.05), h, c, c2, k); W.ccyl(Frame(x, y, 0, up(x, y)), 0, 0, .34+.02*h, 0, h*.6)
def ribs2(m, D, az, w=1.5, top=.93, c='spar', off=.45, ringr=.42, low=None):
    """few, thick at the foot and thin at the top, so that what you notice is what's between them"""
    cen = V(*D.c, 0)
    for i, a in enumerate(np.radians(az)):
        e = np.linspace(low[i] if low else -.02, math.pi/2*top, 30); P = np.array([D.p(a, x, off) for x in e]); k = np.interp(e, [0, .10, .45, 1.45], [1.75, 1.12, .82, .42]); R = []; sec = rrect(w, w*.72, w*.30, 5)
        for j in range(len(P)): t = P[min(j+1, len(P)-1)]-P[max(j-1, 0)]; t /= np.linalg.norm(t); o = P[j]-cen; o = o-t*(o@t); o /= np.linalg.norm(o); s = np.cross(t, o); R.append(P[j]+(np.outer(sec[:, 0], s)+np.outer(sec[:, 1], o))*k[j])
        m.add(fix_out(loft(R, c, smooth=70, ink=80)).set(line=0))
    C = np.array([D.p(a, math.pi/2*top, off) for a in np.arange(48)/48*TAU]); m.add(sweep(C, circ(ringr, 12), c, closed=True, smooth=80, ink=180).set(line=0))
def sill2(m, D, skip, z=lambda p: 0., h=lambda p: 1.0, n=120, c='spar', cd='spardk'):
    """the edge of the floor: low, round, and comfortable to lean on. After that it's space"""
    A = np.arange(n+1)/n*TAU; prof = lambda t: [(-.42, -.25), (-.46, .10), (-.44, t*.55), (-.34, t*.80), (-.12, t*.96), (.16, t), (.44, t*.90), (.62, t*.55), (.66, -1.6)]
    for i in range(n):
        a, b = A[i], A[i+1]; pm = D.p((a+b)/2, 0)
        if skip(pm): continue
        H = [h(D.p(t, 0)) for t in (a, b)]; Z_ = [z(D.p(t, 0)) for t in (a, b)]; R = [np.array([(D.c[0]+(D.r[0]+prof(H[k])[j][0])*math.cos(t), D.c[1]+(D.r[1]+prof(H[k])[j][0])*math.sin(t), Z_[k]+prof(H[k])[j][1]) for k, t in enumerate((a, b))]) for j in range(9)]
        for j in range(8): m.add(Soup(np.array([[R[j][1], R[j][0], R[j+1][0]], [R[j][1], R[j+1][0], R[j+1][1]]]), cd if j == 0 else c, smooth=60, ink=180, line=0))
def buoys(W, pts, every=10.5):
    """the Number 3 doesn't need a track. It needs somebody to have left the lights on"""
    l = LineString(crom(pts, 12)); P = lambda t: V(*l.interpolate(np.clip(t, 0, l.length)).coords[0]); n = int(l.length//every)
    for i in range(n+1):
        t = (l.length-n*every)/2+i*every; p = P(t); d = P(t+.2)-P(t-.2); d /= np.linalg.norm(d); s_ = 1 if i % 2 else -1; F = Frame(p[0]-d[1]*1.75*s_, p[1]+d[0]*1.75*s_, i*50, p[2]-.75+.18*math.sin(i*2.1))
        W.add(F, lathe([(.02, -.42), (.14, -.34), (.27, -.10), (.29, .04), (.20, .20), (.10, .30), (.07, .46), (0, .47)], ['frm', 'frm', 'coral', 'coral', 'frm', 'frm', 'frm'], 20, smooth=60, ink=60), gball(.12, 'lampglow', 12, 9, glow=1, hull=.5).move(0, 0, .56).set(line=0)); W.glowat(F, (0, 0, .56), .95)
    return l
def pave(g, z, c, **k): return plate(g, 0, z, c, smooth=30, ink=180, line=0, **k)

def halt2(W, F, deck=8.95, roof=6.3):
    """the tram stop: a table on two legs, with a wave to stand under and a clock that is right about something"""
    W.add(F, bevel(plate(Polygon(rrect(6.7, 3.1, 1.2, 9)), deck-.34, deck, 'pave', side='frm', ink=60, bottom=True), .08, 2), *[lathe([(.46, roof-.4), (.40, roof), (.24, roof+.7), (.26, deck-1.3), (.72, deck-.40), (.80, deck-.30)], 'frm', 24, smooth=70, ink=60).move(x, 0, 0) for x in (-1.75, 1.75)]); W.cbox(F, 0, 0, 6.6, 3.0, deck-.22, deck, 'floor'); fatrail(W, F, [(-2.4, -1.40), (2.2, -1.40), (3.15, -.4), (3.15, 1.0)], deck, .95, 'frm', r=.06)
    S = F.sub(.45, .1, 0, deck); c = crom([(.98, -.05), (1.06, .9), (.98, 1.8), (.45, 2.42), (-.45, 2.60), (-1.25, 2.38)], 5); n = len(c); w = np.interp(np.linspace(0, 1, n), [0, .5, 1], [1.35, 1.75, 2.05]); t = np.gradient(c, axis=0); t /= np.linalg.norm(t, axis=1, keepdims=True); k = np.column_stack([t[:, 1], -t[:, 0]])*.06*np.interp(np.linspace(0, 1, n), [0, .08, .92, 1], [.5, 1, 1, .3])[:, None]
    W.add(S, fix_out(loft([np.array([(-w[i], *(c[i]-k[i])), (0, *(c[i]-k[i]-V(0, .0))), (w[i], *(c[i]-k[i])), (w[i], *(c[i]+k[i])), (0, *(c[i]+k[i])), (-w[i], *(c[i]+k[i]))]) for i in range(n)], 'coral', smooth=40, ink=60)), soft_(2.6, .56, .16, 'frm', .07, 3).move(0, .42, .36), *[cyl(.10, .40, 'bump', 12).move(x, .42, 0) for x in (-.85, .85)], gball(.17, 'lampglow', 16, 11, glow=1).move(0, .15, 2.28).set(line=0)); W.lamp(S, (0, .1, 1.9), 5.0, .8); W.glowat(S, (0, .1, 2.28), 1.0); W.cbox(S, 0, 1.0, 2.8, .2, 0, 2.2, 'low')
    N = F.sub(-2.6, .7, 0, deck); W.add(N, tube(crom([(0, 0, -.1), (-.10, 0, 1.1), (.06, 0, 2.2), (.10, -.10, 2.75)], 6), .065, 'frm', 10, smooth=80, ink=180), lathe([(.02, -.12), (.44, -.12), (.50, -.05), (.50, .05), (.44, .12), (.02, .12)], 'tram', 28, smooth=50, ink=60).rot('x', 90).move(.10, -.14, 3.10), cyl(.38, .02, 'bone', 26, hull=0).rot('x', 90).move(.10, -.27, 3.10), tube([(-.02, -.30, 3.26), (.12, -.30, 3.32), (.22, -.30, 3.24), (.20, -.30, 3.14), (.09, -.30, 3.10), (.22, -.30, 3.05), (.23, -.30, 2.94), (.12, -.30, 2.86), (-.03, -.30, 2.92)], .036, 'ink', 6, hull=.3)); W.glowat(N, (.1, -.4, 3.1), .9); W.anchor('halt', F, (0, 0, deck))
def spiral2(W, F, z1, r=1.15, turns=1.75, n=26):
    """a stair with one idea"""
    W.add(F, tube([(0, 0, -.1), (0, 0, z1+1.0)], .17, 'frm', 14, smooth=80, ink=180), gball(.24, 'coral', 14, 10).move(0, 0, z1+1.15).set(line=0)); W.ccyl(F, 0, 0, .17, 0, z1+1.0); P = []
    for i in range(n):
        a = i/n*turns*TAU; z = z1*(i+1)/n; b = np.linspace(-.02, .44, 5); o = np.concatenate([[(.10*math.cos(a), .10*math.sin(a))], np.stack([r*np.cos(a+b), r*np.sin(a+b)], 1), [(.10*math.cos(a+.42), .10*math.sin(a+.42))]]); W.add(F, plate(Polygon(o), z-.13, z, 'pave', side='frm', ink=60, bottom=True)); P.append((r*.98*math.cos(a+.2), r*.98*math.sin(a+.2), z)); W.col(F, [(.10*math.cos(a), .10*math.sin(a)), (r*math.cos(a), r*math.sin(a)), (r*math.cos(a+.45), r*math.sin(a+.45)), (.10*math.cos(a+.45), .10*math.sin(a+.45))], z-.10, z, 'low')
    P = np.array(P); W.add(F, tube(P+V(0, 0, .92), .055, 'coral', 9, smooth=80, ink=180), *[tube([p-V(0, 0, .05), p+V(0, 0, .92)], .03, 'frm', 6) for p in P[::5]])

# ------------------------------------------------------------------ buildings
TONES = ('', 'cream', 'mint', 'blue', 'lilac', 'rose', 'sage', 'teal', 'grey', 'ochre'); HUE = {1: 'sage', 2: 'lilac', 3: 'rose', 4: 'blue', 5: 'mint', 6: 'grey', 7: 'ochre', 8: 'teal', 9: 'grey', 10: 'cream', 11: 'blue', 12: 'lilac', 13: 'mint', 14: 'rose', 21: 'sage'}; W.tones = {}
WARM = ('cream', 'rose', 'ochre', 'sage')
COATS = {1: [(.98, 'skmint'), (1.05, 'trim')], 2: [(.90, 'sklilac'), (.97, 'trim')], 3: [(1.02, 'skcream'), (1.09, 'trim')], 4: [(2.95, 'sksky')], 5: [(.95, 'skmint'), (1.02, 'trim'), (2.92, 'hwmint'), (5.84, 'hwcream'), (12, 'hwbutter')], 7: [(1.25, 'skbutter'), (1.32, 'trim')], 8: [(.92, 'skmint'), (.99, 'trim')],
         9: [(.98, 'skcream'), (1.05, 'trim')], 10: [(.90, 'skpeach'), (.97, 'trim'), (2.70, 'hwpeach'), (12, 'hwcream')], 11: [(1.20, 'sksky'), (1.27, 'trim')], 12: [(1.32, 'sklilac'), (1.39, 'trim')], 13: [(1.06, 'skpista'), (1.13, 'trim')], 14: [(2.66, 'skrose')], 21: [(.80, 'skcream'), (.87, 'trim')]}
HULLS = [IDX[n] for n in ('hwcream', 'hwbutter', 'hwpeach', 'hwrose', 'hwlilac', 'hwsky', 'hwmint', 'hwpista')]
def masked(q, h):
    """cut a wall in two at this height, as clean as masking tape"""
    z = q.P[..., 2]-h; z[np.abs(z) < 1e-6] = 0; x = np.isin(q.c, HULLS) & (z.min(1) < 0) & (z.max(1) > 0); k = np.nonzero(x)[0]
    if not len(k): return
    P, c, N = [], [], []; has = q.N is not None
    for i in k:
        p, d, n = q.P[i], z[i], q.N[i] if has else np.zeros((3, 3)); up, dn = [], []
        for a in range(3):
            b = (a+1) % 3
            if d[a] >= 0: up.append((p[a], n[a]))
            if d[a] <= 0: dn.append((p[a], n[a]))
            if d[a]*d[b] < 0: u, v = (a, b) if tuple(p[a]) < tuple(p[b]) else (b, a); t = d[u]/(d[u]-d[v]); e = p[u]+(p[v]-p[u])*t; e[2] = h; m = n[u]+(n[v]-n[u])*t; up.append((e, m)); dn.append((e, m))
        for g in (up, dn):
            for j in range(1, len(g)-1): P.append([g[0][0], g[j][0], g[j+1][0]]); N.append([g[0][1], g[j][1], g[j+1][1]]); c.append(q.c[i])
    keep = ~x; q.P = np.concatenate([q.P[keep], np.array(P)]); q.c = np.concatenate([q.c[keep], np.array(c)])
    if has: q.N = np.concatenate([q.N[keep], np.array(N)])
def repaint(parts, z0, spec):
    """two tins of paint and a strip of something shiny where they meet"""
    for q in parts:
        if not np.isin(q.c, HULLS).any(): continue
        for h, _ in spec: masked(q, z0+h)
        m = np.isin(q.c, HULLS); zc = q.P[..., 2].mean(1)-z0; was = q.c.copy(); lo = -99.
        for h, c in spec: q.c[m & (zc >= lo) & (zc < h)] = IDX[c]; lo = h
def lived(n, f, *a):
    """build somebody's house, and then paint the inside of it a colour they'd like. The rooms that weren't going to be that colour get one that goes with it"""
    k, w = len(W.static.parts), W.nwin; o = f(*a); lut = np.arange(len(IDX)); h = HUE[n]; t = 'rm'+h
    for was, now in dict(wallin=t, wallin2=t+'dk', wallrose='rmrose' if h != 'rose' else 'rmlilac', wallmint='rmmint' if h != 'mint' else 'rmblue', wallcream='rmcream' if h != 'cream' else 'rmsage', ceilin='rmcream' if h in WARM else 'rmgrey', floorin='floorin' if h in WARM else 'deckinl', floorin2='floorin2' if h in WARM else 'deckin').items(): lut[IDX[was]] = IDX[now]
    for q in W.static.parts[k:]: q.c = lut[q.c]
    if n in COATS: repaint(W.static.parts[k:], a[1].o[2], COATS[n])
    W.tones.update({i: TONES.index(HUE[n]) for i in range(w, W.nwin)}); return o
soften(PR, CREAM, awning=(lambda f: lambda W, F, x, w, z, c, c2, d=1.05, n=7: f(W, F, x, w, z, {'edge': 'sheet', 'awnred': 'coral'}.get(c, c), c2, 1.25, 1))(PR.awning)); A_, B_, C_ = lived(21, PR.row, W, ROW); W.anchor('room21', ROW, (0, 0, 3)); skirt(W, ROW, [A_]); halt2(W, ROW.sub(3.0, 1.55)); spiral2(W, ROW.sub(6.75, 1.0, 40), 8.95)
def shop2(W, F):
    """Saturnino's downstairs: a warm room under a big tomato cushion, with a window you can lean along"""
    w, d = 11.0, 8.6; y = -d/2; dx = 2.55; fl = .045; A = mass(W, F, -w/2, y, w/2, d/2, 0, 3.35, CREAM, r=(2.5, 1.5, 2.8, 2.8), top=.22, rz=.22, fl=.03, cl=.14, inside=('floorA', 'shopwall', 'ceilin'))
    A.hole(rwin(lw(A, -.4), fs(A, .72), .94, 2.60, .74), w=.30, d=.22); [A.post(q, z0=.94, z1=2.60, r=.075) for q in (fs(A, -2.7),)]
    for q, h, r in ((rs(A, .3), 1.72, .86), (bs(A, -2.9), 1.80, .62)): A.hole(oval(q, h, r, r), w=.28, d=.20)
    P = rwin(fs(A, dx-1.02), fs(A, dx+1.02), -.4, 2.66, .92, .0, 10); A.cuts.append(A.solid(P, [(-A.t-.6, 0), (.5, .02)], 'wallin2', smooth=50, ink=60)); W.add(F, A.pipe(P, 'frm', .28, .20)); A.gaps.append((fs(A, dx-1.0), fs(A, dx+1.0), 2.6)); A.raise_(); A.walls(0, 3.2); A.bumper()
    for sx, n in ((-1, 'shopdoorL'), (1, 'shopdoorR')):      # half a round-topped door each, and they go into the walls
        R = .90; arc = [(sx*(.99-R*(1-math.cos(t))), 2.60-R*(1-math.sin(t))) for t in np.linspace(0, math.pi/2, 10)]; o = np.array([(0, .02), (sx*.99, .02), *arc, (0, 2.60)]); o = o if sx > 0 else o[::-1]; m = V(sx*.50, 1.28); i = (o-m)*V(.74, .86)+m; G = F.sub(dx, y+.15); W.node(n, G, frame2(o, i, -.05, .05, 'coral', back=True, ink=50, smooth=40), lathe([(.02, -.09), (.10, -.09), (.12, -.05), (.12, 0)], 'frm', 16, smooth=50).rot('x', 90).move(sx*.14, 0, 1.12), pivot=(0, 0, 0)); W.glass.append((G, panel((o-m)*V(.78, .88)+m, 0, 'window'), n))
    lid = [(-.30, 2.92), (.62, 2.94), (.98, 3.02), (1.20, 3.18), (1.28, 3.38), (1.18, 3.60), (.90, 3.78), (.30, 4.00), (-.7, 4.20), (-1.9, 4.33), (-2.8, 4.37)]
    W.add(F, loft([A.ringat(o, z) for o, z in lid], 'coral', caps=(False, True), smooth=80, ink=180).set(line=0).paint('frm', lambda c, n: c[:, 2] < 3.0) if False else loft([A.ringat(o, z) for o, z in lid[1:]], 'coral', caps=(False, True), smooth=80, ink=180).set(line=0), loft([A.ringat(o, z) for o, z in lid[:3]], 'frm', caps=(False, False), smooth=80, ink=180).set(line=0)); W.col(F, A.warpxy(A.coarse(.95), 3.3), 2.95, 4.2, 'roof')
    for x in (-3.6, -1.2, 1.2, 3.6): W.add(F, lathe([(.24, -.03), (.21, .0), (.0, .0)][::-1], 'lampglow', 18, glow=1, caps=(False, False)).set(line=0, hull=0).move(x, y-.52, 2.945)); W.glowat(F, (x, y-.52, 2.86), .9)
    for x in (-3.4, -.8, dx): W.lamp(F, (x, y-.75, 2.6), 6.2, .62)
    H = F.sub(1.9, 2.6, 0, 4.1); T = crom([(0, 0, -.2), (.02, .02, .7), (.22, .05, 1.35), (.20, .05, 2.05)], 7); W.add(H, tube(T, .40, 'frm', 18, rs=np.interp(np.linspace(0, 1, len(T)), [0, .25, 1], [.62, .42, .36]), smooth=80, ink=180).set(line=0), lathe([(.34, 0), (.60, .06), (.66, .20), (.52, .40), (.20, .56), (0, .60)], 'coral', 22, smooth=70, ink=80).move(.20, .05, 2.06).set(line=0))     # the oven, breathing out
    sx0, sy = -1.7, y+1.9; W.add(F, lathe([(.95, 4.10), (.62, 4.30), (.30, 4.62), (.26, 5.05), (.34, 5.20), (.20, 5.32), (0, 5.34)], 'frm', 24, smooth=70, ink=80).move(sx0, sy, 0).set(line=0)); W.anchor('sign', F, (sx0, sy, 6.55)); W.lamp(F, (sx0, sy-3.0, 5.4), 5, .4); W.anchor('burst1', F, (0, .8, -60)); W.anchor('burst2', F, (0, 1.8, -60))
    # ---- indoors: everything that was there, and the room to see it
    for x, yy in ((-3.0, -.9), (0, -.9), (3.0, -.9), (0, 1.8), (-3., 1.8), (3., 1.8)): W.lamp(F, (x, yy, 2.3), 5.4, .46)
    fr = Polygon(arcring(A.cs, A.cr, -A.t-.02)[0])
    for i in range(13):
        for j in range(10):
            g = fr.intersection(sbox(-w/2+.05+i*.87, -d/2+.05+j*.87, -w/2+.92+i*.87, -d/2+.92+j*.87))
            if not g.is_empty and (i+j) % 2 == 0: W.add(F, plate(g, fl-.012, fl, 'floorB', ink=180, line=0, hull=0))
    W.add(F, arch.tubular_counter()); W.cbox(F, .4, 1.35, 6.2, .8, 0, 1.12); W.cbox(F, -2.35, 2.4, .7, 2.6, 0, 1.12); arch.oven(W, F.sub(1.6, 3.45, 0)); W.cbox(F, 1.6, 3.3, 2.6, 1.3, 0, 2.6); arch.menu(W, F.sub(-.9, 3.93, 0, 2.05)); bk = F.sub(-1.0, 3.7, 0); W.add(bk, bevel(box(2.0, .5, .92, 'counter'), .05, 2), bevel(box(2.1, .56, .06, 'countertop'), .02).move(0, 0, .92)); W.cbox(bk, 0, 0, 2.1, .6, 0, .98)
    for i, (c_, h) in enumerate((('dough', .16), ('pep', .24), ('leek', .2), ('tooth', .26))): W.add(bk, cyl(.10, h, c_, 14, .12).move(-.7+i*.3, 0, .98))
    W.add(bk, *[cyl(.34, .035, 'metal', 20).move(.62, 0, .98+.045*i) for i in range(4)])
    for x in (-1.6, -.5, .6, 1.7): W.add(F, arch.stool().move(x, .55, .0)); W.ccyl(F, x, .55, .2, 0, .70)
    for x, yy in ((-3.6, -1.9), (-1.3, -2.55)): W.add(F, arch.table_in(x, yy)); W.ccyl(F, x, yy, .55, 0, .78); [W.add(F, arch.stool(.46).move(x+q*.95, yy+.1, 0)) for q in (-1, 1)]; [W.ccyl(F, x+q*.95, yy+.1, .2, 0, .48) for q in (-1, 1)]
    for x, yy in ((-3.0, -.9), (0, -.9), (3.0, -.9)): W.add(F, cyl(.012, .62, 'ink', 6, hull=.4, line=.0).move(x, yy, 2.62), lathe([(.34, 0), (.30, .08), (.12, .26), (.05, .34)], 'coral', 20, smooth=50).move(x, yy, 2.32), lathe([(.02, -.05), (.20, -.04), (.27, .0)], 'lampglow', 20, glow=1, line=0).move(x, yy, 2.335)); W.glowat(F, (x, yy, 2.28), .6)
    arch.arcade(W, F.sub(4.45, 1.1, -90)); W.cbox(F, 4.5, 1.1, .8, .95, 0, 1.9); arch.jukebox(W, F.sub(-4.55, 1.3, 90)); W.cbox(F, -4.6, 1.3, .7, 1.1, 0, 1.6); W.anchor('counter', F, (.4, .4, 0), 180); W.anchor('nino', F, (.4, 2.35, 0)); W.anchor('shop', F, (0, 0, 0), w=w, d=d); W.anchor('shopdoor', F, (dx, y, 0)); W.anchor('oven', F, (1.6, 2.65, 0), 180); W.anchor('arcade', F, (3.55, 1.1, 0), 90); W.anchor('jukebox', F, (-3.75, 1.3, 0), -90)
shop2(W, SF); arch.pizza_sign(W, 1.0)
W.arrow = [g3(SF.pt(x, -6.0, -60)) for x in (0, .5, 1.)]
n_c = len(W.cols); HOUSES = [(HB, 'oort', 2), (HC, 'family', 3), (HD, 'bridge', 4), (HE, 'step', 5), (HG, 'tall', 7), (HH, 'tank', 8)]
for F, k, n in HOUSES: f, col, dx, _ = LF.HOMES[k]; lived(n, f, W, F, n, col, dx); W.anchor('room%d' % n, F, (0, 0, 2)); say(k)
PR.kiosk(W, Frame(28.3, 37.75, 0, .12)); PR.arrivals(W, Frame(25.0, 38.15, 0, .12))
built = unary_union([Polygon([(x, -y) for x, y in c['p']]).buffer(0) if 'p' in c else Point(c['c'][0], -c['c'][1]).buffer(c['c'][2]) for c in W.cols if c['y0'] < 2.2]); say('houses')

def gateway(W, F, n9, l9, A):
    """the way in. It was an airlock once. They took the doors off the year everybody stopped shutting them, and it's still the only place on the lane where people drop their voices"""
    low = lambda q, *cs: any((q.c == IDX[c]).all() for c in cs) and q.P[..., 2].mean() < 3.35 and np.ptp(q.P[..., 2]) < 4.2
    W.static.parts[n9:] = [q for q in W.static.parts[n9:] if (not low(q, 'tunnel', 'lampglow', 'frm') or q.P[..., 2].min() > 3.25) and not ((q.c == IDX['bump']).all() and np.ptp(q.P[..., 1]) > 6)]; f, b = LF.fs(A, 0), LF.bs(A, 0); A.gaps += [(f-2.36, f+2.36, 3.2), (b-2.36, b+2.36, 3.2)]; A.bumper()   # it used to run straight across the lane, and everybody stepped over it
    W.lamps[l9[0]:] = [l for l in W.lamps[l9[0]:] if l[2] > 2.6]; W.glow[l9[1]:] = [g for g in W.glow[l9[1]:] if g['p'][1] > 3.2]
    def sec(d, n=16):
        a = np.linspace(0, math.pi/2, n+1); R = [(1.84+d, -.3), (1.84+d, .96), (1.84+d, 1.01)]+[(.42+(1.42+d)*math.cos(t), 1.62+(1.42+d)*math.sin(t)) for t in a]; return np.array(R+[(-x, z) for x, z in R[::-1]])
    rib = lambda y: [(y-.24, .03, 'cabing'), (y-.19, -.030, 'craftlt'), (y-.15, -.045, 'craftlt'), (y-.045, -.045, 'craftlt'), (y-.040, -.010, 'seal'), (y+.040, -.010, 'seal'), (y+.045, -.045, 'craftlt'), (y+.15, -.045, 'craftlt'), (y+.19, -.030, 'craftlt'), (y+.24, .03, 'craftlt')]
    lip = [(-4.60, .46, 'frm'), (-4.86, .45, 'frm'), (-4.98, .39, 'frm'), (-5.04, .28, 'frm'), (-5.05, .17, 'frm'), (-5.01, .07, 'frm'), (-4.92, .012, 'frm'), (-4.80, 0, 'frm'), (-4.72, 0, 'seal'), (-4.715, .05, 'seal'), (-4.65, .05, 'seal'), (-4.645, .03, 'cabing')]
    prof = lip+rib(-3.0)+rib(0.)+rib(3.0)+[(-y, d, c) for (y, d, _), c in zip(lip[::-1], ['cabing']+[q[2] for q in lip[::-1]][:-1])]; q = loft([np.column_stack([sec(d)[:, 0], np.full(40, y), sec(d)[:, 1]]) for y, d, _ in prof], [c for _, _, c in prof[1:]], caps=(False, False), smooth=50, ink=180)
    k, c = q.cen(), q.fn(); s = -(k[:, 0]*c[:, 0]+(k[:, 2]-1.6)*c[:, 2])
    if s.sum() < 0: q.P = q.P[:, ::-1].copy()
    m = (np.abs(k[:, 1]) < 4.64) & (q.c == IDX['cabing']); q.c[m & (k[:, 2] < .96)] = IDX['cabinhl']; q.c[m & (k[:, 2] > .96) & (k[:, 2] < 1.01)] = IDX['trim']; q.line = 0; W.add(F, q)
    for y in (-3., 0., 3.):                                     # the light's in the ribs
        S = sec(-.018)[3:-3]; g = loft([np.column_stack([S[:, 0]*f, np.full(len(S), y+dy), 1.62+(S[:, 1]-1.62)*f]) for f, dy in ((1.0, -.042), (.984, -.026), (.984, .026), (1.0, .042))], 'glowwarm', caps=(False, False), smooth=60, ink=180, glow=1).set(line=0, hull=0); cn = g.cen(); keep = (cn[:, 2] > 1.62-1e-3) & (np.ptp(g.P[..., 0], axis=1) < 1.); g.P, g.c = g.P[keep], g.c[keep]; n = g.fn(); b = g.cen()
        if -(b[:, 0]*n[:, 0]+(b[:, 2]-1.6)*n[:, 2]).sum() < 0: g.P = g.P[:, ::-1].copy()
        W.add(F, g); W.lamp(F, (0, y, 2.45), 4.2, .40)
    W.add(F, box(3.80, 9.72, .10, 'deckinl').move(0, 0, .036).set(line=0), *[bevel(box(3.72, .20, .03, 'trim'), .008).move(0, y, .118).set(line=0) for y in (-4.86, 4.86)], *[box(.035, 9.4, .004, 'deckin').move(x, 0, .136).set(line=0, hull=0) for x in (-.62, .62)])
    P = F.sub(1.868, -1.5, -90, 0); W.add(P, slab(rr(.86, .34, .07, 0, 1.62), -.030, .0, 'enamc', .010), *[q.move(0, 0, 1.590) for q in garden.word('MIND YOUR HEAD', .060, 'ink', .0062, .42, -.034)]); W.anchor('gateplate', P, (0, -.05, 1.62))
def laid(s, cut_=1.1):
    """laid over the hill, and lit the way the hill is. (Cut a big shape into triangles and you get splinters, and a splinter has no idea which way is up.)"""
    t = np.abs(s.fn()[:, 2]) > .9; P, (c, t) = tess(s.P, [np.repeat(s.c[:, None, None], 3, 1).astype(float), np.repeat(t[:, None, None], 3, 1).astype(float)], cut_); x, y = P[..., 0], P[..., 1]; e = .30; s.P = P.copy(); s.c = c[:, 0, 0].round().astype(int); s.P[..., 2] += rise(x, y)
    N = np.stack([-(rise(x+e, y)-rise(x-e, y))/(2*e), -(rise(x, y+e)-rise(x, y-e))/(2*e), np.ones(x.shape)], 2); N /= np.linalg.norm(N, axis=2, keepdims=True); side = t[:, 0, 0] < .5; N[side] = s.fn()[side][:, None]; s.N = N; return s
class Lane3(Lane):
    def houses(s):
        W, h = s.W, s.h; s.doors = []
        lived(6, lambda: setattr(s, 'ship', number6.home(W, HAM, 6))); say('Ham\u2019s')
        f, col, dx, n = LF.HOMES['early']; lived(n, f, W, EARLY, n, col, dx)
        for k, nm, w, yf in (('supper', 'supper', 1.7, 3.4), ('pip', 'pip', 1.7, 3.2), ('iris', 'iris', 1.7, 2.9), ('plunk', 'plunk', 2.5, 3.5), ('nw', 'dance', 1.7, 3.2)): f, col, dx, n = LF.HOMES[nm]; f = number10.supper3 if nm == 'supper' else f; lived(n, f, W, h[k], n, col, dx); W.anchor('room%d' % n, h[k], (0, -1, 3.6)); s.doors.append((h[k], dx, w, yf))
        n9, l9 = len(W.static.parts), (len(W.lamps), len(W.glow)); A9 = lived(9, gate2, W, GATE, 9)[0]
        gateway(W, GATE, n9, l9, A9)
        W.anchor('room9', GATE, (0, 0, 4)); W.anchor('room6', HAM, (0, 0, 2)); W.anchor('room1', EARLY, (0, 0, 2)); s.doors += [(HAM, 2.75, 1.9, 2.3), (EARLY, -2.15, 1.8, 2.5)]; say('the lane')
        s.built = unary_union([Polygon([(x, -y) for x, y in c['p']]).buffer(0) if 'p' in c else Point(c['c'][0], -c['c'][1]).buffer(c['c'][2]) for c in W.cols[s.n0:] if c['y0'] < 2.4+.12 and c.get('t') != 'low' or c['y0'] < .6]); s.low = s.built; W.dome = s.D0
    def ground(s, G, parade):
        gate = ft(GATE, -1.93, -5.2, 1.93, 5.2); s.lane = unary_union([L_.buffer(1.62), disc(-43.1, 8.6, 2.2), disc(-46.4, 19.8, 2.7), disc(-38.0, -4.0, 2.4), disc(-62.6, 14.6, 2.3)]).buffer(1.6).buffer(-1.6).difference(ft(GATE, -6, -4.7, 6, 4.7).difference(gate)).difference(parade)
        ap = [ft(F, dx-w/2-.18, -yf-3.4, dx+w/2+.18, -yf+.3) for F, dx, w, yf in s.doors]+[ft(s.h['pip'], -3.0, -6.4, .62, -3.0)]; s.aprons = unary_union(ap).buffer(.5).buffer(-1.).buffer(.5).difference(s.lane); s.snick = S_.buffer(.72).difference(s.lane).difference(s.built); s.beds = []
        inn = ft(GATE, -1.95, -4.98, 1.95, 4.98); s.lawn = in2.difference(unary_union([inn, s.lane, s.aprons, s.snick, s.built.buffer(-.95)])).buffer(-.02).buffer(.02); mouth = L_.intersection(sbox(-22.4, -9, -6.2, 3)).buffer(4.6, cap_style='flat').difference(s.lane).difference(parade).difference(inn); s.mouthlawn = mouth; s.all = unary_union([s.lane, s.aprons, s.snick, in2, mouth, ft(GATE, -4.6, -4.7, 4.6, 4.7)])
        k = s.lane.difference(s.lane.buffer(-.26)).difference(ft(GATE, -3, -4.95, 3, 4.95)); G.add(laid(plate(s.lane.buffer(-.26), 0, .125, 'pave', ink=180, line=0)), laid(plate(k, -.02, .160, 'kerb', smooth=40, ink=180, line=0)), laid(plate(s.aprons, 0, .128, 'pave', ink=180, line=0)), laid(plate(s.lawn, 0, .14, 'felt', side='feltdk', ink=180, line=0), 1.0), laid(plate(mouth, 0, .14, 'felt', side='feltdk', ink=180, line=0)), laid(plate(s.snick, 0, .135, 'tan', ink=180, line=0)))
    def verge(s): pass
    def life(s):
        """what people have left lying about"""
        W, h = s.W, s.h; LA.middle(W, spot_(*MID)); a, b = HAM.pt(.60, -4.02, 3.42), EARLY.pt(2.44, -5.0, 4.4); W.add(I, tube(bez([a, (a+b)/2-V(0, 0, .55), b], 12), .013, 'black', 4)); d = (b-a)[:2]/np.linalg.norm((b-a)[:2]); yaw = math.degrees(math.atan2(d[1], d[0]))
        for p, k in ((a, 1), (b, -1)): W.add(Frame(p[0], p[1], yaw, p[2]), lathe([(.075, -.10), (.085, -.10), (.085, .10), (.075, .10)], 'trim', 12, smooth=30).rot('y', 90).move(-k*.08, 0, 0), lathe([(.088, -.05), (.088, .05)], 'enam', 12, smooth=30, caps=(False, False)).rot('y', 90).move(-k*.08, 0, 0))
        W.anchor('string1', Frame(*a), (0, 0, 0)); W.anchor('string2', Frame(*b), (0, 0, 0)); doorstep.mats(W, laid)
        mailbox(W, HAM.sub(4.75, -5.35), 'robot', 6); mailbox(W, EARLY.sub(.35, -5.35), 'saucer', 1)
        for k, x, kind, n, y in (('supper', .5, 'fish', 10, -4.3), ('pip', 3.75, 'rocket', 11, -4.1), ('iris', -.4, 'saucer', 12, -3.8), ('plunk', .1, 'plain', 13, -4.5), ('nw', -3.2, 'rocket', 14, -4.1)): mailbox(W, h[k].sub(x, y), kind, n)
        LA.backs(W, spot_, up); W.anchor('chalkgoal', W.goalwall, (.15, 0, 0)); LA.edge_(W, spot_, -70.1, -5.3, -56)
        L1 = spot_(-56.4, -2.0, 6); [(W.add(L1.sub(x_, 0), cyl(.055, 2.25, 'pale', 8), gball(.08, 'coral', 8, 6).move(0, 0, 2.28).set(line=0)), W.ccyl(L1, x_, 0, .10, 0, 2.2)) for x_ in (-2.6, 2.6)]; W.add(L1, tube(bez([(-2.6, 0, 2.16), (0, 0, 2.0), (2.6, 0, 2.16)], 9), .014, 'black', 4)); LA.laundry(W, L1, [(-2.4, 0, 2.08), (2.4, 0, 2.08)], 21, ('four', 'tee', 'towel', 'sock', 'long', 'sock'))
        LA.bins(W, Frame(*HAM.pt(6.45, 2.6, 0)[:2], 180, .02)); LA.tarp(W, spot_(-32.6, 17.6, 64, .02)); LA.rack(W, spot_(-34.0, 13.2, -36, .02)); LA.library(W, spot_(-69.6, 15.4, 128, .02)); bench(W, spot_(-71.2, 13.0, 104, .02), 'bench', 2.2); LA.hopscotch(W, spot_, -46.9, 18.9, 38); W.anchor('hopscotch', spot_(-46.9, 18.9, 38))
        q = lambda P: LA.chalk(W, spot_, -43.4, 9.4, 80, P); q([(0, 0), (.32, .10), (.62, .52), (.32, .94), (0, 1.04), (-.05, .52), (0, 0)]); q([(.02, .02), (-.34, -.14), (-.05, .30)]); q([(.02, 1.02), (-.34, 1.18), (-.05, .74)]); q([(.30+.11*math.cos(t), .52+.11*math.sin(t)) for t in np.linspace(0, TAU, 9)]); [q([(-.16-.2*(i % 2), .36+i*.16), (-.46-.1*(i % 2), .36+i*.16)]) for i in range(3)]
        S1 = spot_(-34.2, -7.0, 40); W.add(S1, *flat(scooter())); W.cbox(S1, 0, 0, .7, 1.5, 0, .9)
    def shut(s, W, m):
        mouth = ft(GATE, -4.6, -8, 4.6, 8); solid = unary_union([s.built.buffer(.35), ft(GATE, -5, -5, 5, 5)]); az = (38, 84, 133, 206, 262, 318); low = [next(e for e in np.linspace(-.02, .6, 90) if D2.p(a, e)[2] > 6.6 or not solid.contains(Point(*D2.p(a, e, .3)[:2]))) for a in np.radians(az)]
        ribs2(m, D2, az, 1.15, .90, off=.30, ringr=.32, low=low); q = lambda p: Point(p[0], p[1]); sill2(m, D2, lambda p: s.built.contains(q(p)) or mouth.contains(q(p)), lambda p: up(p[0], p[1]), lambda p: .62 if math.hypot(p[0]+69., p[1]+6.) < 9.5 else .95, 104); n = 96; A = np.arange(n+1)/n*TAU
        for i in range(n):
            a, b = A[i], A[i+1]; mid = (a+b)/2; pm = D2.p(mid, 0)
            if s.built.contains(q(pm)) or mouth.contains(q(pm)): continue
            u = V(math.cos(mid), math.sin(mid)); p0, p1 = [V(D2.c[0]+(D2.r[0]-.42)*math.cos(t), D2.c[1]+(D2.r[1]-.42)*math.sin(t)) for t in (a, b)]; o0, o1 = p0+u*1.3, p1+u*1.3; W.col(I, [p0, o0, o1, p1] if cr(o0-p0, o1-p0) > 0 else [p1, o1, o0, p0], -1, 9, 'dome')
        m.add(loft([ring(D2.ring(1, 72, .6), -1.4), ring(D2.ring(1, 72, -.8), -2.6), ring(D2.ring(.8, 72), -4.2)], 'bulk', caps=(True, False), smooth=50, ink=60).flip() if False else fix_out(loft([ring(D2.ring(.80, 72), -4.4), ring(D2.ring(1, 72, -1.2), -2.8), ring(D2.ring(1, 72, .62), -1.5)], 'bulk', smooth=50, ink=60)))
        l = buoys(W, TRAM); s.tram = [[round(float(v), 3) for v in g3(l.interpolate(t).coords[0])] for t in np.arange(0, l.length, .8)]
LN = Lane3(W); LN.houses()
# ------------------------------------------------------------------ the ground: a street, a pale edge, felt
curb = road.buffer(.32).difference(road).intersection(inside); right_lawn = Polygon([(2.8, -9.2), (30, -9.2), (30, 2.6), (2.8, 2.6)])
walk = road.buffer(1.75).difference(road.buffer(.32)).difference(right_lawn).intersection(inside).difference(Point(0, -15).buffer(2.4))
plaza = Polygon([(3.0, 2.9), (7.2, 1.2), (15.5, 1.0), (19.3, 4.2), (19.6, 11.5), (18.0, 16.4), (11, 18.4), (6.4, 17.6), (4.0, 13)]).buffer(2.4).buffer(-1.8)
paths = unary_union([way([(-3.5, AL+.4), (-8, AL+1.2), (-13, AL+1.2), (-17.5, AL+.3), (-20, AL)], 2.3), way([(17, 8), (20, 7.4), (23, 7.4)], 2.4), way([(16.6, 15), (15.6, 20), (14.0, 25), (12.8, 28)], 2.0), way([(19.5, 3.5), (18.6, -4), (15.4, -11), (9.5, -13.6), (6.8, -14)], 1.9), way([(-5.6, -16.6), (-8.6, -17.4), (-10.6, -17.4)], 2.4),
                     *[Polygon(F(np.array([(x-1.1, -6.6, 0), (x+1.1, -6.6, 0), (x+1.1, -2.2, 0), (x-1.1, -2.2, 0)]))[:, :2]) for F, k, _ in HOUSES for x in (LF.HOMES[k][2],)]]).buffer(.6).buffer(-.6)
service = unary_union([Polygon([(-26, AL-4.2), (-19.2, AL-4.2), (-17.6, AL-1.8), (-17.6, AL+3.3), (-20.0, AL+5.3), (-27, AL+5.3)]), way([(-21.6, AL+3.8), (-21.0, AL+7.8), (-19.2, AL+11)], 2.2)]).buffer(1.).buffer(-1.).intersection(inside)
nook = Polygon([(-20.5, 26.4), (-13.0, 26), (-10.4, 29.4), (-10.5, 34.4), (-14, 36.9), (-20, 33.4)]).buffer(-1).buffer(1.6).intersection(inside); playc = disc(24.6, 7.2, 6.3).intersection(inside.buffer(-.8))
DK = Frame(-15.0, -17.2, face(V(-.62, -.78))); deck = Polygon(DK(np.array([(-4.6, 3.0, 0), (4.6, 3.0, 0), (4.6, -4.15, 0), (-4.6, -4.15, 0)]))[:, :2]); dkl = lambda p: (np.asarray(p, float)[:2]-DK.o[:2])@rotm('z', DK.yaw)[:2, :2]
ramp = Polygon(DK(np.array([(-1.5, 6.0, 0), (1.5, 6.0, 0), (1.5, 3.0, 0), (-1.5, 3.0, 0)]))[:, :2]); DZ = 1.05; island = Point(0, -15).buffer(2.3, 24); fore = unary_union([ft(ROW, -5.55, -6.6, 5.55, -3.0), ft(ROW, 5.3, -1.6, 8.2, 2.6)])
LN.ground(G := Model(), unary_union([road, curb, walk])); taken = unary_union([road, curb, LN.all]); R = []
for nm, g, z, c in (('deck', deck, DZ, 'pavedk'), ('ramp', ramp, 0, 'pavedk'), ('plaza', plaza, .12, 'pave'), ('walk', walk, .12, 'pave'), ('fore', fore, .12, 'pave'), ('play', playc, .13, 'hwpeach'), ('nook', nook, .10, 'tan'), ('service', service, .08, 'pavedk'), ('path', paths, .12, 'pave')):
    g = (g if nm == 'deck' else g.intersection(inside)).difference(taken).buffer(-.004); R.append([nm, g, z, c]); taken = taken.union(g.buffer(.006))
lawn = inside.difference(taken).difference(island); lawn = unary_union([p for p in polys(lawn) if p.area > .25])
G.add(pave(road, 0, 'street'), plate(curb, 0, .15, 'kerb', smooth=40, ink=180, line=0), plate(island, 0, .15, 'kerb', ink=180, line=0), plate(lawn, 0, .14, 'felt', side='feltdk', ink=180, line=0))
for nm, g, z, c in R:
    if nm == 'ramp': continue
    G.add(plate(g, -.05 if nm != 'deck' else -1.0, z, c, side='spardk' if nm == 'deck' else None, ink=180, line=0))
for x, y, r, c in ((23.4, 6.4, 3.3, 'hwbutter'), (27.8, 9.4, 1.9, 'hwsky'), (26.6, 3.2, 1.0, 'hwmint')): G.add(plate(disc(x, y, r).intersection(playc), .13, .136, c, ink=180, line=0))
G.add(fix_out(loft([DK(np.array(x)) for x in ([(-1.5, 3, 0), (-1.5, 6.0, 0), (-1.5, 3.0, DZ)], [(1.5, 3, 0), (1.5, 6.0, 0), (1.5, 3.0, DZ)])], 'pavedk', ink=30))); RG = {nm: g for nm, g, z, c in R}; say('ground')
# ------------------------------------------------------------------ lamps: one pool each, with dark in between
def kerbside(y, side, **k): p, t = along(sat(y)); n = V(-t[1], t[0]); q = p+n*3.55*side; lamp2(W, Frame(q[0], q[1], face(-n*side), .12), **k)
lamp2(W, Frame(-3.72, 2.3, face(V(1, .12)), .12), lean=.35); kerbside(14.6, 1, lean=-.4, tall=4.9, reach=1.6); lamp2(W, Frame(4.1, -12.4, face(V(-1, .25)), .12), lean=.5, tall=4.3); kerbside(27.0, -1, lean=.3, tall=4.7); p, t = along(CL.project(Point(25.0, 33))); lamp2(W, Frame(25.0, 29.35, face(V(-.2, 1)), .12), lean=-.35, tall=4.4); lamp2(W, Frame(20.6, 12.2, face(V(.9, -.5)), .13), k=.8, lean=.3, tall=3.9)
def laneside(t, side, d=2.15, **k): a, b = (V(*L_.interpolate(t+e).coords[0]) for e in (0, .1)); u = (b-a)/np.linalg.norm(b-a); n = V(-u[1], u[0])*side; q = a+n*d; lamp2(W, Frame(q[0], q[1], face(-n), .13+up(*q)), **k)
laneside(12.5, 1, 2.75, k=.8, tall=3.8, lean=.4, reach=1.6); laneside(33.8, -1, k=.9, tall=3.9, lean=-.45, reach=1.25); laneside(52.0, 1, k=.9, tall=3.6, lean=.4, reach=1.2); laneside(66.5, -1, k=.85, tall=3.8, lean=-.3, reach=1.25)
# ------------------------------------------------------------------ furniture people actually use
bench(W, SF.sub(-2.95, -5.75), tag='bench1', w=3.1); trash(W, SF.sub(6.15, -5.0, 14)); vending(W, SF.sub(4.55, -4.55, 14), 'doorteal', 'gold', 'vend1'); vending(W, SF.sub(-5.95, .9, -90), 'cloth3', 'petal', 'vend2', 'screenpink'); patio(W, SF.sub(1.9, -7.7, 20))
bench(W, Frame(20.0, 3.4, 215, .13), 'doorteal', 2.4, 'bench2'); bench(W, DK.sub(0, -1.0, 0, DZ), 'bench', 2.7, 'deckbench'); telescope(W, DK.sub(2.6, -2.4, 0, DZ)); S1 = Frame(-5.05, 7.35, 68, .12); W.add(S1, *flat(scooter())); W.cbox(S1, 0, 0, .7, 1.5, 0, .9); W.anchor('scooter', S1, (0, 0, 0))
for F, x, k, i in ((HB, .1, 'rocket', 2), (HC, .3, 'fish', 3), (HD, .3, 'robot', 4), (HE, .2, 'plain', 5), (HG, .2, 'saucer', 7), (HH, .1, 'rocket', 8)): mailbox(W, F.sub(x, -5.35), k, i)
_b = '\n'.join(q for q in inspect.getsource(garden.booth).split('\n') if 'for i in range(12)' not in q)      # getting about is teal. Eating is red
exec(_b.replace("'coraldk'", "'bump'").replace("'coral'", "'teal'").replace("'chromedk'", "'frm'").replace("'chrome'", "'frm'").replace("'framedk'", "'bump'").replace("smooth=36, ink=36", "smooth=80, ink=180").replace("[(R+.02, h-.06), (R+.26, h), (R+.36, h+.18), (R+.30, h+.44), (R+.06, h+.62), (R-.02, h+.62)], ['frm', 'teal', 'teal', 'teal', 'frm']", "[(R+.02, h-.06), (R+.24, h-.04), (R+.40, h+.06), (R+.46, h+.24), (R+.38, h+.44), (R+.20, h+.58), (R-.02, h+.62)], ['frm', 'frm', 'teal', 'teal', 'teal', 'teal']"), garden.__dict__)
garden.booth(W, Frame(6.0, -.35, face(V(-1, .22)), .13), [(6.0, -.35, 5.6), (5.9, -1.9, 7.4), (5.2, -9.0, 8.6), (4.4, -18.5, 8.6), (3.8, -28.5, 8.6), (3.4, -36, 7.8)])
GN = Frame(4.30, -3.1, face(V(1, -.7)), .13); gnome(W, GN, 'yellow'); W.anchor('gnome', GN); bus_stop(W, Frame(21.8, 36.8, 0, .13)); playground(W, Frame(24.0, 7.4, -18, .13)); swing(W, Frame(25.0, 12.3, 8, .13)); W.node('swingseat', Frame(25.0, 12.3, 8, 2.73), *swing_seat()); charge_bay(W, Frame(29.8, 23.4, 176, .12), 'hovercar2')
hatch(W, Frame(-24.95, AL, 90, .08)); W.cbox(Frame(-24.95, AL, 90, 0), 0, 0, 4.4, .7, 0, 3.4)
NK = Frame(-15.2, 31.0, -30, .10); W.add(NK, plate(Polygon(rrect(3.6, 2.7, .6, 6)), 0, .025, 'reddk', ink=180, line=0), plate(Polygon(rrect(3.0, 2.1, .5, 6)), .025, .032, 'gold', ink=180, line=0)); couch(W, NK.sub(0, 1.4)); tv(W, NK.sub(.3, -1.7, 180)); W.anchor('nook', NK, (0, 0, 0)); gnome(W, NK.sub(-2.0, .2, 70), 'cloth4', 1.0); gnome(W, NK.sub(-2.2, -.4, 80), 'petal', .8); gnome(W, NK.sub(-1.9, .75, 60), 'cloth5', 1.15)
sg = Frame(-19.9, 22.7, 75, .1); W.add(sg, bevel(box(.9, .05, .42, 'wood'), .02).move(0, 0, .95), cyl(.04, 1.2, 'wooddk', 6), box(.6, .02, .05, 'offwhite', hull=0, line=0).move(0, -.035, 1.2), box(.42, .02, .05, 'offwhite', hull=0, line=0).move(0, -.035, 1.08)); W.anchor('nooksign', sg, (0, -.4, 0)); W.anchor('deck', DK, (0, 1.4, DZ)); W.anchor('decklook', DK, (0, -5, DZ))
def rail(pts, z=DZ, h=.98): fatrail(W, DK, pts, z, h, 'frm', r=.07)
rail([(1.6, 2.95), (4.5, 2.95), (4.5, -3.9), (-4.5, -3.9), (-4.5, 2.95), (-1.6, 2.95)])
for sx in (-1, 1): W.lamp(DK, (sx*3.6, 1.8, DZ+.5), 3.4, .45); W.add(DK.sub(sx*4.0, 2.4, 0, DZ), lathe([(.20, 0), (.20, .30), (.14, .36)], 'lamp', 16, smooth=50), gball(.17, 'lampglow', 14, 10, glow=1).move(0, 0, .46).set(line=0)); W.glowat(DK, (sx*4.0, 2.4, DZ+.46), .8)
bd = Frame(23.0, 1.2, 24, .14); W.add(bd, plate(Polygon(rrect(.34, 1.15, .16, 4)), .10, .15, 'petal', ink=40), box(.24, .24, .05, 'black').move(0, -.34, .05), box(.24, .24, .05, 'black').move(0, .34, .05), *[cyl(.10, .03, 'screen', 10, glow=1, hull=.4).move(0, y, .02) for y in (-.34, .34)]); W.anchor('board', bd, (0, 0, 0)); say('furniture')
# ------------------------------------------------------------------ planting: a few, big, and each on its own bit of hill
class Probe:
    """somewhere to try a tree out before it's planted"""
    def __init__(s): s.P = []
    def add(s, F, *q): s.P += [F(x.P.reshape(-1, 3)[::5]) for x in flat(q)]; return s
    def __getattr__(s, k): return lambda *a, **b: s
def bumps(P):
    """how much of it is in somebody's bedroom"""
    n = 0
    for c in W.cols:
        if 'p' not in c or c.get('t') in ('dome', 'low'): continue
        q = np.array(c['p']); a, b = q.min(0)-.12, q.max(0)+.12; m = (P[:, 0] > a[0]) & (P[:, 0] < b[0]) & (-P[:, 1] > a[1]) & (-P[:, 1] < b[1]) & (P[:, 2] > c['y0']-.1) & (P[:, 2] < c['y1']+.25)
        if m.any(): n += int(shapely.contains_xy(Polygon(q).buffer(.12), P[m, 0], -P[m, 1]).sum())
    return n
def plant(x, y, a, f, z=None):
    """turned round until it fits"""
    base = .13+up(x, y)+float(hill(x, y))-.05 if z is None else z; best = None
    for t in (0, 25, -25, 50, -50, 80, -80, 115, -115, 150, 180):
        p = Probe(); f(p, Frame(x, y, a+t, base)); n = bumps(np.concatenate(p.P))
        if best is None or n < best[0]: best = (n, t)
        if n == 0: break
    if best[1]: print('  a tree turned', best[1], 'at', x, y, 'left in the way:', best[0])
    f(W, Frame(x, y, a+best[1], base)); return Frame(x, y, a+best[1], base)
CT, LT, UT, BT = GD.cushiontree, GD.lanterntree, GD.curltree, GD.bottletree; G1, G2, G3, G4 = ('leafy', 'leafylt', 'leafydk'), ('leafylt', 'leafy', 'leafydk'), ('aliena', 'alienalt', 'alienadk'), ('alienb', 'alienblt', 'alienbdk'); WHERE = []
for x, y, r, h, a, f, th in ((0, -15, 2.05, .55, 20, lambda W, F: CT(W, F, 5.3, 11, G1, 4, wide=.95), 5.3), (-9.8, -9.6, 3.0, .62, 70, lambda W, F: CT(W, F, 5.9, 5, G3, 4), 5.9), (15.9, -2.0, 2.3, .50, 140, lambda W, F: BT(W, F, 4.3, 4), 3.), (-15.5, 21.8, 2.9, .58, 200, lambda W, F: UT(W, F, 5.8, 3, G2), 5.), (31.0, 15.6, 2.8, .5, 180, lambda W, F: LT(W, F, 5.4, 6, G4, lean=.4), 5.), (2.6, 44.2, 3.2, .6, 10, lambda W, F: CT(W, F, 5.4, 8, G1, 3), 5.4), (-20.2, 5.6, 3.0, .55, 300, lambda W, F: CT(W, F, 5.0, 14, G2, 3), 5.),
                       (-41.8, -5.9, 1.9, .34, 105, lambda W, F: LT(W, F, 5.5, 2, G4, lean=.62), 5.), (-54.6, 24.0, 1.8, .34, 12, lambda W, F: UT(W, F, 5.0, 7, G2), 5.), (-57.6, 14.6, 2.2, .40, 190, lambda W, F: BT(W, F, 3.7, 9), 3.), (-67.4, 19.0, 2.6, .45, 330, lambda W, F: CT(W, F, 5.4, 21, G1, 4), 5.2)):
    g = Point(x, y).buffer(.5)
    if built.buffer(.3).intersects(g) or LN.built.buffer(.3).intersects(g) or (road.intersects(g)): print('  !! a tree in the way:', x, y)
    mound(x, y, r, h, .28-.13+.0 if (x, y) == (0, -15) else None); plant(x, y, a, f); W.ccyl(Frame(x, y, 0, up(x, y)), 0, 0, .62 if f.__code__.co_names[0] == 'BT' and False else .36+.02*th, 0, th*.6); WHERE.append((x, y, .62))
for x, y, r_ in ((15.9, -2.0, .90), (-57.6, 14.6, .80)): W.ccyl(Frame(x, y, 0, up(x, y)), 0, 0, r_, 0, 2.6)
for i, (x, y) in enumerate(((-41.8, -5.9), (31.0, 15.6))): W.anchor(f'bulbs{i}', Frame(x, y, 0, up(x, y)), (0, 0, 3.6))
# ---- the one at the turning has somewhere to sit
SEAT = spot_(-39.4, 15.1, 0, .0); GD.tub(W, SEAT, 1.12, .40, seat=(118, 246)); plant(-39.4, 15.1, 40, lambda W, F: CT(W, F, 5.0, 12, G2, 3), SEAT.o[2]+.30); W.ccyl(SEAT, 0, 0, .46, 0, 3.0); GD.tag(W, SEAT.sub(-.38, -.62, 250, .30)); W.anchor('treetag', SEAT, (-.38, -.62, .8)); q_ = math.radians(182); W.anchor('treeseat', SEAT.sub(1.42*math.cos(q_), 1.42*math.sin(q_), 272), (0, 0, .46))
# ---- a garden each, for whoever wanted one. You could work out whose is whose with the numbers off
Dg = HAM.sub(-3.55, -5.62, 0, .01); GD.tray(W, Dg, LineString([(-1.15, -.10), (-.4, .02), (.5, .02), (1.2, -.12)]).buffer(.27), .30)          # Dad's. He talks to them
for f, x, a, k, s in ((GD.lettuce, -1.05, 10, 1.0, 1), (GD.globes, -.55, 40, .72, 2), (GD.lettuce, -.10, 70, 1.1, 3), (GD.goblet, .36, 90, .80, 4), (GD.lettuce, .80, 200, .95, 5), (GD.globes, 1.20, 260, .62, 6)): f(W, Dg.sub(x, -.05, a, .235), k, seed=s)
sp = Dg.sub(.36, -.05, 0, .235); W.add(sp, sm_(tube([(.05, -.02, -.03), (.06, -.02, .40)], .013, 'wood', 6)), sm_(tube([(.02, -.05, .17), (.06, -.055, .185), (.085, -.03, .20)], .013, 'enamc', 6)), sm_(tube([(.02, -.05, .30), (.06, -.055, .315), (.085, -.03, .33)], .013, 'enamc', 6))); W.anchor('dadgarden', Dg, (0, 0, .5))
Fs = LN.h['supper'].sub(5.42, -3.1, 31, .01); GD.tray(W, Fs, LineString([(-1.25, 0), (1.25, 0)]).buffer(.30), .36); GD.hood(W, Fs, 2.3, .36, 1.0); [GD.lettuce(W, Fs.sub(-1.2+i*.30, (-.10, .11)[i % 2], i*50, .29), (.72, .64, .80, .60, 1.12, .66, .74, .58, .70)[i], seed=i) for i in range(9)]; W.anchor('ninegarden', Fs, (0, 0, .7))
Fi = LN.h['iris'].sub(-1.95, -4.55, 0, .01); GD.tub(W, Fi, .74, .34); [GD.goblet(W, Fi.sub(.46*math.cos(i*TAU/6), .46*math.sin(i*TAU/6), 0, .26), .92, seed=3, tilt=0) for i in range(6)]; GD.goblet(W, Fi.sub(0, 0, 0, .27), .92, seed=3, tilt=0); W.anchor('neatgarden', Fi, (0, 0, .8))
Fp = LN.h['plunk'].sub(2.2, -4.75, 8, .01); GD.tray(W, Fp, Polygon(rrect(1.5, 1.0, .34, 6)), .34); GD.beans(W, Fp.sub(-.32, 0, 0, .27), 2, 1.6); GD.beans(W, Fp.sub(.34, .02, 50, .27), 5, 1.35); W.anchor('beangarden', Fp, (0, 0, .9))
Fd = LN.h['nw'].sub(1.55, -4.35, 0, .01); GD.tub(W, Fd, .52, .42, 'craftb'); GD.couple(W, Fd.sub(0, 0, 0, .34), 1.05); W.anchor('twogarden', Fd, (0, 0, 1.2))
for F, x, y, s in ((HC, 4.1, -4.6, .62), (SF, 4.9, -6.5, .60), (EARLY, 1.9, -5.7, .55)): bigpot(W, F.sub(x, y, x*50), s)
# ---- and it's always longest where the mower can't get: round the feet of things
GRASS = unary_union([lawn, LN.lawn, LN.mouthlawn]); rz = random.Random(66); n_ = 0
for x, y, r in [(x, y, .40) for x, y in LAMPS]+[(a['p'][0], -a['p'][2], .16) for k, a in W.anch.items() if re.match(r'mail\d', k)]+[(x, y, .60) for x, y, _ in WHERE]:
    t0 = rz.uniform(0, TAU)
    for i in range(rz.choice((2, 3, 3, 4))):
        t = t0+i*rz.uniform(.9, 1.7); d = r+rz.uniform(-.02, .16); px, py = x+d*math.cos(t), y+d*math.sin(t)
        if GRASS.contains(Point(px, py)): GD.clump(W, Frame(px, py, rz.uniform(0, 360), .13+up(px, py)+float(hill(px, py))), rz.uniform(.7, 1.15), n_); n_ += 1
print('  ', n_, 'tufts')
# ------------------------------------------------------------------ what people have left lying about on the lane
puff = lambda R, c, *a: GD.pad(R*1.04, R*.80, {'cap': 'leafylt', 'cap2': 'leafy'}.get(c, c), None, int(R*100), 6).move(0, 0, -R*.10)
for k in ('crozier', 'strap', 'bells', 'tulip', 'cushion_', 'lightbulb', 'mushroom', 'gnome', 'climber', 'string_lights'): setattr(LA, k, nop)
LA.cap_ = puff; LA.gills = lambda *a: []; LA.onwall = lambda *a: None; LN.life(); say('the lane, lived in')
# ------------------------------------------------------------------ the edge of the floor, and what holds the air in
dm = Model(); LN.shut(W, dm); AZ = (36, 82, 131, 216, 262, 324); ribs2(dm, D, AZ, 1.7, .95); gt_ = ft(GATE, -4.55, -6, 4.55, 6)
def skip(p): return np.hypot(p[0]-gp[0], p[1]-gp[1]) < 3.6 or gt_.contains(Point(p[0], p[1]))
under = lambda p: abs(dkl(p)[0]) < 6.2 and dkl(p)[1] < 4; sill2(dm, D, skip, h=lambda p: .93 if under(p) else 1.02, n=132); portal(W, GF)
for i in range(0, 96, 2):
    A0 = [(i, i+2)] if abs(dkl(D.p((i+1)/96*TAU, 0))[0]) > 9 or dkl(D.p((i+1)/96*TAU, 0))[1] > 5 else [(i+k/4, i+(k+1)/4) for k in range(8)]
    for u, v in A0:
        lx = dkl(D.p((u+v)/192*TAU, 0))
        if len(A0) > 1 and abs(lx[0]) < 4.35 and lx[1] < 3 or ft(GATE, -4.4, -6, 4.4, 6).contains(Point(*D.p((u+v)/192*TAU, 0)[:2])): continue
        W.cols.append(dict(p=[[round(float(D.c[0]+(D.r[0]+o)*math.cos(a)), 3), round(float(-(D.c[1]+(D.r[1]+o)*math.sin(a))), 3)] for a, o in ((u/96*TAU, -.46), (v/96*TAU, -.46), (v/96*TAU, 2), (u/96*TAU, 2))], y0=-1, y1=30, t='dome')) if np.hypot(*(D.p((i+1)/96*TAU, 0)[:2]-gp)) > 4.2 else None
dm.add(fix_out(loft([ring(D.ring(.80, 72), -5.2), ring(D.ring(1, 72, -1.6), -3.2), ring(D.ring(1, 72, .62), -1.5)], 'bulk', smooth=50, ink=60))); say('dome')

# ================================================================== bake and export
def region_height(X, Y):
    h = np.full(X.shape, .14)
    for g, z in [(road, 0.), (curb, .15), (island, .15)]+[(g, z) for nm, g, z, c in R if nm != 'ramp']: h[shapely.contains_xy(g, X, Y)] = z
    q = (np.stack([X, Y], -1)-DK.o[:2])@rotm('z', DK.yaw)[:2, :2]; m = (np.abs(q[..., 0]) < 1.5) & (q[..., 1] > 3.0) & (q[..., 1] < 6.0); h[m] = (DZ*(6-q[..., 1])/3)[m]
    s = (np.stack([X, Y], -1)-SF.o[:2])@rotm('z', SF.yaw)[:2, :2]; m = (np.abs(s[..., 0]) < 5.2) & (np.abs(s[..., 1]) < 4.0); h[m] = .165
    for f, p, z0, _ in W.floors:
        if z0 < 1: h[shapely.contains_xy(Polygon(f(ring(offs(p, -.2), 0))[:, :2]), X, Y)] = .192
    q = LN.heights(X, Y); q = np.where(np.isfinite(q) & ~shapely.contains_xy(walk, X, Y), np.where(np.isfinite(q), q, 0), h); return q+np.where(shapely.contains_xy(unary_union([road, RG['walk'], LN.lane, LN.aprons]), X, Y), 0, hill(X, Y))
_l = inspect.getsource(SAT.lift).split('\n'); _l = [q for q in _l if not q.startswith(("    for c, dz in", "    for a in (-90, 0, 90)"))]; exec('\n'.join(_l).replace('(zt+.02, zt+4.0, zt+7.6)', '(zt+.02,)').replace("torus(r+.02, .045, 'satteal'", "torus(r+.02, .07, 'frm'").replace("-.16, .16, 'satteal', back=True", "-.16, .16, 'frm', back=True").replace("rrect(.13, .15, .03, 1), 'sattealdk'", "rrect(.13, .15, .03, 1), 'frm'"), SAT.__dict__)      # the lift is a glass tube. It doesn't need to say so twice
def spill(W, g):
    """every window is a lamp. What falls out of it is the shape of the window, longer the higher it's hung, and lies on whatever is there"""
    P, U, C, A = [], [], [], []
    for T, q, i, h, kind in W.panes:
        p, u = np.asarray(T, float).reshape(-1, 3), np.asarray(q, float).reshape(-1, 2); t = p.reshape(-1, 3, 3); n = np.cross(t[:, 1]-t[:, 0], t[:, 2]-t[:, 0]).sum(0); n /= np.linalg.norm(n)+1e-9; c = (p.max(0)+p.min(0))/2; at_ = c+n*1.6; gz = float(region_height(np.array([[at_[0]]]), np.array([[at_[1]]]))[0, 0])
        if not np.isfinite(gz) or p[:, 2].min()-gz > 2.2 or p[:, 2].min()-gz < -.2 or h[0]*h[1]*4 < .40 or abs(n[2]) > .5 or c[2] > 12: continue
        o = np.array(shapely.MultiPoint(u).convex_hull.exterior.coords)[:-1]; k = [p[np.argmin(((u-a)**2).sum(1))] for a in o]; o2, p2 = [], []
        for j in range(len(o)):
            b = (j+1) % len(o); m = max(1, int(np.ceil(np.linalg.norm(o[b]-o[j])/.35)))
            for f in np.arange(m)/m: o2.append(o[j]*(1-f)+o[b]*f); p2.append(k[j]*(1-f)+k[b]*f)
        o2, p2 = np.array(o2), np.array(p2); n[2] = 0; n /= np.linalg.norm(n); e = np.array([-n[1], n[0], 0]); back = 1.9; lz = p[:, 2].max()+1.45
        def land(q): f = (lz-gz)/(lz-q[:, 2]); d = q-c; return c[:2]+np.outer(d@e*(1+.24*(f-1)), e[:2])+np.outer(back*(f-1)+d@n, n[:2])
        R, m = land(p2), land(c[None])[0]; ks, ed = [.0, .30, .62, .88, 1.10], [1, 1, 1, 1, 0]; xy = np.array([m+(R-m)*x for x in ks]); uv = np.array([o2*x for x in ks]); z = region_height(xy[..., 0], xy[..., 1])
        z = np.where(np.isfinite(z), z, gz)+.03; V3 = np.concatenate([xy, z[..., None]], -1); N = len(R)
        for a in range(4):
            for j in range(N):
                b = (j+1) % N; f = [((a, j), (a+1, j), (a+1, b))]+([((a, j), (a+1, b), (a, b))] if a else [])
                for tri in f:
                    q3 = np.array([V3[x] for x in tri]); tri = tri if np.cross(q3[1]-q3[0], q3[2]-q3[0])[2] > 0 else tri[::-1]; P.append([V3[x] for x in tri]); U.append([uv[x] for x in tri]); A.append([(ed[x[0]]*100+(128 if kind == 4 else 0))/255 for x in tri]); C.append([[i, min(h[0]*30, 255), min(h[1]*60, 255)]]*3)
    m = Model(); m.P, m.C, m.AO = np.array(P, float), np.array(C, float), np.array(A, float); m.N = np.zeros_like(m.P)+V(0, 0, 1); m.S = m.N.copy(); m.F = np.zeros((len(m.P), 3, 4)); m.L = np.zeros((0, 2, 3)); m.LW = np.zeros((0, 2, 2)); g.add('spill', m, uv=np.array(U, float), ink=False); print('  light on the pavement:', len(P), 'triangles')
W.more = lambda g: (spill(W, g), pools(W, g))
SAT.outside(W); RECT = (-79., -28., 118., 80.); bake(W, G, dm, region_height, unary_union([inside, in2, ft(GATE, -5, -5.6, 5, 5.6)]), RECT, 'aboard_ground.png', 'aboard_height.png'); export(W, G, dm, RECT, 'aboard.glb')
route = [g3((*along(s)[0], 0)) for s in np.arange(0, CL.length, 1.5)]
rings = lambda g, tol=.12: [[[round(float(x), 2), round(-float(y), 2)] for x, y in list(r.coords)[:-1]] for p in polys(g.simplify(tol)) for r in [p.exterior, *p.interiors]]
describe(W, D, RECT, 'aboard.json', turf=rings(unary_union([lawn, LN.lawn, LN.mouthlawn])), bark=rings(LN.snick), clear=W.clear, folk=W.folk, road=route, lane=LN.route(), tram=LN.tram, quiet=1, cabin=1, chute=[r3((float(q[0]), float(q[2]), float(-q[1]))) for q in HAM(np.array(number6.SLIDE))], tones=[W.tones.get(i, 0) for i in range(W.nwin)], domes=[dict(c=[D2.c[0], -D2.c[1]], r=D2.r.tolist(), h=D2.h), dict(c=[-26.9, 4.2], r=[6., 6.], h=7)])
