"""Everybody else. Nine kinds of neighbour who fill windows, booths and pavements. Each is one body in a few paints: the game mixes the colours, the sizes
and what they put on that morning, so a family looks like a family and no two families look alike. Drawn in crowds, so every triangle has to earn its keep."""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from npcs import *
from kit import tube as tube_
def tube(path, r, c, n=8, rs=None, **k): return tube_(path, r, c, n, rs=None if rs is None else np.array(rs)*r, **k)      # here, rs is how thick compared with r
A_ = os.environ.get('OUT', OUT); SLOTS = ['mint', 'mintdk', 'coral', 'bone', 'mustard', 'grape', 'navy']   # skin, its shade, clothes, their trim, hat, its trim, shoes
SK, SD, CA, CB, HA, HB, SH = SLOTS

def kid(name): c = Char(name); c.slots = SLOTS; return c
def torso(c, z0, z1, z2, n0=None, n1=None):
    """hips, spine, chest and, from n0 to n1, over to the head"""
    f = bodyw(c, z0, z1, z2, arms=False)
    def w(P):
        o = f(P)
        if n0 is None: return o
        a = sm(n0, (n0+n1)/2, P[:, 2]); b = sm((n0+n1)/2, n1, P[:, 2]); o = {k: v*(1-a) for k, v in o.items()}; o['neck'] = a*(1-b); o['head'] = a*b; return o
    return w
def limb(c, r, col=SK, sleeve=None, upto=.55, r1=None):
    """arms: a bendy tube each, with a sleeve on the top part"""
    for s in 'LR':
        A, E, H = (c.pos(n+s) for n in ('arm', 'fore', 'hand')); w = armw(c, s, .035); L = crom([A, A+(E-A)*.55, E, (E+H)/2, H], 3); c.add(tube(L, r, col, 7, smooth=80, ink=180, rs=np.linspace(1.08, .9, len(L))), w)
        if sleeve: B = A+(E-A)*upto if upto <= 1 else E+(H-E)*(upto-1); Q = crom([A-(E-A)*.06, (A+(E if upto > 1 else B))/2, B] if upto <= 1 else [A-(E-A)*.06, (A+E)/2, E, B], 3); c.add(tube(Q, r1 or r*1.45, sleeve, 8, smooth=80, ink=180, rs=np.linspace(1.0, 1.12, len(Q))), w)
def paws(c, size, col=SK, fingers=3, tris=190): [hand(c, s, size, col, tris=tris, fingers=fingers) for s in 'LR']
def pegs(c, r, col=SK, trouser=None, hem=.5, r1=None):
    for s in 'LR':
        H, K, A = c.pos('leg'+s), c.pos('shin'+s), c.pos('foot'+s); w = legw(c, s, .04); c.add(tube(crom([H, (H+K)/2, K, (K+A)/2, A+V(0, .01, .01)], 2), r, col, 7, smooth=80, ink=180), w)
        if trouser: B = K+(A-K)*hem; c.add(tube(crom([H+V(0, 0, .03), (H+K)/2, K, B], 3), r1 or r*1.7, trouser, 8, smooth=80, ink=180), w)
def boots(c, L, W, col=SH, top=.12):
    """the same trainers as everybody, in a sixth of the triangles"""
    a = np.arange(12)*TAU/12+.26
    for s in 'LR':
        x, ya, _ = c.pos('foot'+s); h = L*.17; o = lambda k, z, y=0., t=1.: np.column_stack([x+np.sin(a)*W*k*np.where(np.cos(a) > 0, 1., .84), ya-L*.075+y-np.cos(a)*L*.52*k*t, np.full(12, z)+.018*np.clip(np.cos(a), 0, 1)**3*(z < h*1.5)])
        c.add(loft([o(.94, .0), o(1.02, h*.45), o(1.0, h)], CB, smooth=50, ink=180), 'foot'+s); R = [o(.93, h*.95), o(.92, h+.028), o(.78, h+.062, .012, .92), np.column_stack([x+np.sin(a)*W*.70, ya+.004-np.cos(a)*W*.78, np.full(12, top-.02)]), np.column_stack([x+np.sin(a)*W*.66, ya+.012-np.cos(a)*W*.68, np.full(12, top)])]; c.add(loft(R, col, smooth=70, ink=180), 'foot'+s)
def paint(q, *do):
    for field, col in do: split(q, field, col)
    return q
def hem(c, f, z, w, r=.4, wd=.0045, tilt=0.):
    """a drawn line round the body at some height"""
    a = np.linspace(0, TAU, 25); pts = np.column_stack([np.cos(a)*r, np.sin(a)*r, z+tilt*np.sin(a)]); p = project(f, pts, np.array([0, 0, 0]) if False else (0, 1, 0)) if False else None
    out = []
    for q in pts: d = V(-q[0], -q[1], 0); d /= np.linalg.norm(d); x = project(f, q[None], d)[0]; out.append(x)
    out = np.array(out); out = out[~np.isnan(out[:, 0])]; c.add(seam(f, out, wd), w)
# ------------------------------------------------------------------ things to wear
def acc(c, name, w, *soups): c.acc.setdefault(name, []).extend([(s, w) for s in soups])
def flatcap(c, p, r, w='head', tilt=(-8, 0), sq=1.):
    q = lathe([(r*1.02, 0), (r*1.12, r*.18), (r*.98, r*.46), (r*.45, r*.62), (.01, r*.65)], HA, 14, smooth=60, ink=180); b = plate(__import__('shapely').geometry.Point(0, 0).buffer(r*1.0, 6).intersection(__import__('shapely').geometry.box(-r*.86, -r*2, r*.86, -r*.30)), -.006, .008, HB).move(0, -r*.36, r*.02); k = gb(r*.13, HB, 7, 5).move(0, 0, r*.66)
    acc(c, 'cap', w, *[s.scale(1, sq, 1).rot('x', tilt[0]).rot('y', tilt[1]).move(*p) for s in (q, b, k)])
def bobble(c, p, r, w='head', tilt=0, sq=1.):
    q = lathe([(r*1.06, -r*.10), (r*1.14, 0), (r*1.12, r*.30), (r*1.0, r*.34), (r*.88, r*.80), (r*.42, r*1.15), (.01, r*1.22)], HA, 14, smooth=50, ink=180); q.c[(q.cen()[:, 2] < r*.32)] = IDX[HB]; b = gb(r*.34, HB, 8, 6).move(0, 0, r*1.34); acc(c, 'bobble', w, *[s.scale(1, sq, 1).rot('x', tilt).move(*p) for s in (q, b)])
def party(c, p, r, w='head', tilt=(0, 14)):
    q = cyl(r*.72, r*2.1, HA, 10, r2=.004, smooth=60, ink=180); q.c[np.abs(((q.cen()[:, 2]/(r*2.1))*3.2) % 1-.5) < .17] = IDX[HB]; b = gb(r*.26, HB, 7, 5).move(0, 0, r*2.12); acc(c, 'party', w, *[s.rot('x', tilt[0]).rot('y', tilt[1]).move(*p) for s in (q, b)])
def bow(c, p, r, w='head', yaw=0):
    s = [loft([circ(r*.18, 6), circ(r*.62, 6), circ(r*.5, 6)] if False else [np.column_stack([circ(q*r, 6)[:, 0]*.55, circ(q*r, 6)[:, 1], np.full(6, z*r)]) for q, z in ((.14, 0), (.66, .62), (.52, .95))], HA, smooth=40, ink=180).rot('y', 90*g) for g in (1, -1)]+[gb(r*.24, HB, 7, 5)]; acc(c, 'bow', w, *[q.rot('z', yaw).move(*p) for q in s])
def specs(c, eyes, w='head', k=1.18, lift=.02):
    """round glasses, fitted to whatever eyes they have"""
    P = []
    for (x, y, z), r in eyes: P.append(torus(r[0]*k, r[0]*.13, HB, 12, 4, smooth=80, ink=180, hull=.6).scale(1, r[1]/r[0], 1).rot('x', 90).move(x, y-r[2]-lift, z))
    for ((a, b, z), r), ((a2, b2, z2), r2) in zip(eyes, eyes[1:]): P.append(tube([(a-np.sign(a-a2)*r[0]*k, b-r[2]-lift, z+r[1]*.3), (a2+np.sign(a-a2)*r2[0]*k, b2-r2[2]-lift, z2+r2[1]*.3)], r[0]*.12, HB, 5, ink=180, hull=.6))
    acc(c, 'specs', w, *P)
def tash(c, f, p, W, w='head'):
    s = []
    for g in (1, -1):
        x = np.linspace(0, 1, 6); pts = np.column_stack([g*x*W, np.full(6, -1.), p[2]+W*(.10*np.sin(x*3.1)-.30*x**2)]); q = project(f, pts, (0, 1, 0)); q = q[~np.isnan(q[:, 0])]+V(0, -.010, 0); s.append(tube(q, W*.20, HB, 6, smooth=80, ink=180, rs=[.8, 1.1, 1.0, .75, .45, .15][:len(q)]))
    acc(c, 'tash', w, *s)
def curls(c, pts, col=HB, w='head', name='hair'): acc(c, name, w, *[gb(r, col, 8, 6).move(*p) for *p, r in pts])
def beads(c, f, z, r, w, n=11, s=.017, drop=.05):
    a = np.linspace(-2.2, 2.2, n); out = []
    for t in a: d = V(math.sin(t), -math.cos(t), 0); q = project(f, (d*r+V(0, 0, z-drop*math.cos(t)*(1 if abs(t) < 1.57 else 0)))[None], -d)[0]; np.isnan(q[0]) or out.append(gb(s, HB, 6, 4).move(*(q+d*s*.5)))
    acc(c, 'beads', w, *out)
def napkin(c, f, z, W, H, w):
    g = np.array([[u*W*(1-.35*v), -1., z-v*H] for v in np.linspace(0, 1, 5) for u in np.linspace(-1, 1, 5)]); q = project(f, g, (0, 1, 0)); q = np.where(np.isnan(q), g*V(1, 0, 1), q); N = grad(f, q); q = q+N*.010; i = np.arange(25).reshape(5, 5); T = []
    for a, b, d, e in zip(i[:-1, :-1].ravel(), i[:-1, 1:].ravel(), i[1:, 1:].ravel(), i[1:, :-1].ravel()): T += [[a, d, b], [a, e, d]]
    t = q[np.array(T)]; n = np.cross(t[:, 1]-t[:, 0], t[:, 2]-t[:, 0]); t = t[:, ::-1] if n[:, 1].mean() > 0 else t; s = Soup(t, CB, smooth=60, ink=180); acc(c, 'napkin', w, s)
def apron(c, f, z0, z1, W0, W1, w, neck=None, sag=.0):
    """clean this morning. z0 to z1, this wide at the top and that wide at the waist; whatever's below the body hangs"""
    n, m = 13, 6; g = np.array([[u*(W0 if v < .22 else W1)*(1 if v < .8 else .94), -1., z0+(z1-z0)*v] for v in np.linspace(0, 1, n) for u in np.linspace(-1, 1, m)]); q = project(f, g, (0, 1, 0)).reshape(n, m, 3); G_ = g.reshape(n, m, 3); ok = ~np.isnan(q[..., 0]); N = np.zeros_like(q); N[ok] = grad(f, q[ok])
    for i in range(n):
        for j in range(m):
            if not ok[i, j]: k = max([a for a in range(i) if ok[a, j]], default=None); q[i, j] = V(G_[i, j, 0], (q[k, j, 1] if k is not None else -.04)-.004*(i-(k or 0)), G_[i, j, 2]); N[i, j] = V(0, -1, 0)
    q = q+N*(.014+sag*np.linspace(0, 1, n)[:, None, None])
    for i in range(1, n): q[i, :, 1] = np.minimum(q[i, :, 1], q[i-1, :, 1]+.010)  # it's cloth: over the bulges, not into them
    q = q.reshape(-1, 3); i = np.arange(n*m).reshape(n, m); T, C = [], []
    for y in range(n-1):
        for x in range(m-1): a, b, d, e = i[y, x], i[y, x+1], i[y+1, x+1], i[y+1, x]; T += [[a, d, b], [a, e, d]]; C += [IDX['satred' if y == n-2 else 'chef']]*2
    t = q[np.array(T)]; nn = np.cross(t[:, 1]-t[:, 0], t[:, 2]-t[:, 0]); C = np.array(C); t = t[:, ::-1] if nn[:, 1].mean() > 0 else t; s = Soup(np.concatenate([t, t[:, ::-1]-V(0, -.004, 0)]), 'chef', smooth=60, ink=180); s.c = np.concatenate([C, C]); acc(c, 'apron', w, s)
    if neck: acc(c, 'apron', 'chest', *[tube([q[i[0, j]], (q[i[0, j]]+V(g*neck[0], neck[1], neck[2]))/2+V(g*.01, -.006, 0), V(g*neck[0], neck[1], neck[2])], .008, 'satred', 4, ink=180) for j, g in ((0, -1), (m-1, 1))])
def boat(c, p, r, w='head', tilt=(-6, 9)):
    """folded out of paper, by somebody in a hurry"""
    y = np.linspace(-1, 1, 7); R = lambda k, z, x: np.array([(x*r*math.sqrt(max(0, 1-(v/1.08)**2))*s, v*r*k, z*r+.10*r*v*v) for s, V_ in ((1, y), (-1, y[::-1])) for v in V_]); q = loft([R(1.0, 0, .62), R(1.06, .42, .66)], 'chef', smooth=30, ink=60); b = loft([R(1.015, .05, .645), R(1.03, .20, .660)], 'satred', smooth=30, ink=180); t = loft([R(1.0, .30, .56), R(.92, .92, .10)], 'chef', smooth=30, ink=60, caps=(False, True)); b.line = b.line*0 if hasattr(b.line, '__len__') else 0
    acc(c, 'boat', w, *[s.rot('x', tilt[0]).rot('y', tilt[1]).move(*p) for s in (q, b, t)])
def dicky(c, p, r, w='chest', yaw=0):
    """a bow tie, and the opinion that goes with it"""
    s = [loft([np.column_stack([circ(q*r, 6)[:, 0]*.45, circ(q*r, 6)[:, 1], np.full(6, z*r)]) for q, z in ((.16, 0), (.60, .70), (.50, 1.0))], 'satred', smooth=40, ink=180).rot('y', 90*g) for g in (1, -1)]+[gb(r*.24, 'satreddk', 7, 5)]; acc(c, 'dicky', w, *[q.rot('z', yaw).move(*p) for q in s])
def bun(c, p, r, w='head'): acc(c, 'bun', w, gb(r, HB, 9, 7).move(*p), gb(r*.62, HB, 8, 6).move(p[0], p[1]+r*.25, p[2]+r*1.15), tube([(p[0]-r*1.5, p[1], p[2]+r*1.5), (p[0]+r*1.5, p[1]+.01, p[2]+r*.75)], r*.12, 'mustard', 5, ink=180))
def done(c, h):
    if os.environ.get('PARTS'): print([len(q.P) for q, _ in c.parts])
    c.meta.update(height=h); c.save(os.path.join(A_, 'x_'+c.name+'.glb')); print('   ', c.name, sum(len(q.P) for q, _ in c.parts), '+', {k: sum(len(q.P) for q, _ in v) for k, v in c.acc.items()})
# ------------------------------------------------------------------ the kinds
def stalk():
    """A pear with opinions. Eyes on stalks, so they can look at two things and disagree with both"""
    c = kid('stalk'); human(c, .44, .25, .09, (.165, 0, .92), (.285, -.02, .74), (.325, -.11, .57), .56, .80, 1.02, 1.08, lx=.10, toe=False)
    f = U(.14, ell((0, 0, .64), (.265, .22, .275)), cap((0, 0, .80), (0, 0, 1.20), .185, .135)); q = skin(f, (-.4, -.4, .3), (.4, .4, 1.45), .018, 560, SK)
    paint(q, (lambda p: p[:, 2]-(.905+.03*np.cos(p[:, 0]*14)), CA), (lambda p: p[:, 2]-.50, CB), (lambda p: p[:, 2]-.44, SD)); w = torso(c, .50, .68, .90, .98, 1.10); c.face = c.add(q, w); hem(c, f, .44, w)
    for s, g in (('L', 1), ('R', -1)):
        p = bez([(g*.055, -.02, 1.27), (g*.07, -.02, 1.42), (g*.125, -.05, 1.50)], 5); c.bone('ant'+s, 'head', p[0]); cup = ell((g*.130, -.045, 1.535), (.062, .055, .062)); c.add(tube(p, .024, SK, 6, smooth=80, ink=180), lambda P, s=s: {'head': 1-sm(1.27, 1.33, P[:, 2]), 'ant'+s: sm(1.27, 1.33, P[:, 2])}); c.add(skin(cup, (g*.130-.1, -.13, 1.44), (g*.130+.1, .05, 1.63), .012, 90, SK), 'ant'+s)
        c.eye('ant'+s, (g*.130, -.075, 1.545), (.072, .080, .055), yaw=g*4, pupil=.42, lid=SK, head=cup)
    c.mouth_on(f, 'head', (0, 0, 1.135), .20, .12); limb(c, .032, SK, CA, .62); paws(c, .098); pegs(c, .040, SK); boots(c, .21, .070)
    flatcap(c, (0, .01, 1.315), .125); bobble(c, (0, .01, 1.30), .118); party(c, (0, 0, 1.32), .11); bow(c, (0, -.10, 1.32), .10); beads(c, f, .985, .4, 'chest'); napkin(c, f, .98, .11, .20, 'chest'); specs(c, [((g*.130, -.075, 1.545), (.072, .080, .055)) for g in (1, -1)], lift=.012); tash(c, f, (0, 0, 1.185), .10); done(c, 1.62)
def lump():
    """A gumdrop. Eyes at the corners, so there is nothing you can do behind their back, and an enormous mouth"""
    c = kid('lump'); human(c, .25, .155, .065, (.300, -.02, .60), (.42, -.07, .49), (.45, -.18, .41), .36, .48, .62, .68, lx=.14, toe=False)
    f = U(.10, U(.16, ell((0, 0, .45), (.375, .325, .25)), ell((0, 0, .72), (.310, .275, .255))), mir(ell((.185, -.045, .945), (.098, .090, .085)))); q = skin(f, (-.5, -.45, .1), (.5, .45, 1.15), .02, 620, SK)
    paint(q, (lambda p: p[:, 2]-(.44+.05*np.maximum(0, -p[:, 1])), CA), (lambda p: np.maximum(p[:, 2]-.27, -1), SD)); w = torso(c, .28, .42, .58, .60, .74); c.face = c.add(q, w); hem(c, f, .452, w, .5, tilt=-.012)
    for g in (1, -1): strap(c, f, [(g*.17, -.33, .46), (g*.20, -.26, .62), (g*.21, -.12, .80) if False else (g*.235, -.10, .70), (g*.21, .16, .62), (g*.14, .30, .46)], .055, .010, CA, w, 12); c.add(gb(.022, CB, 7, 5).move(g*.17, -.345, .475), 'spine')
    EY = [(-.195, -.090, .960, .078), (.195, -.090, .960, .078)]
    for x, y, z, r in EY: c.eye('head', (x, y, z), (r, r*1.04, r*.86), yaw=x*70, pitch=4, pupil=.42, lid=SK, head=f)
    c.mouth_on(f, 'head', (0, 0, .700), .44, .24); limb(c, .046, SK); paws(c, .115, fingers=2); pegs(c, .062, SK); boots(c, .21, .082, top=.13)
    flatcap(c, (0, .04, .955), .125); bobble(c, (0, .05, .945), .125); party(c, (0, .03, .955), .11); bow(c, (0, -.03, 1.00), .10); curls(c, [(0, -.02, .985, .05), (-.06, .02, .975, .045), (.06, .02, .975, .045), (0, .07, .98, .05)]); napkin(c, f, .60, .15, .20, 'chest'); specs(c, [((x, y, z), (r, r*1.08, r*.8)) for x, y, z, r in EY], lift=.004); tash(c, f, (0, 0, .800), .15); done(c, 1.05)
def kettle():
    """Always about to come to the boil. Handles for ears and a spout for a nose"""
    c = kid('kettle'); human(c, .56, .32, .09, (.150, 0, .985), (.265, -.01, .80), (.300, -.10, .63), .66, .86, 1.07, 1.14, lx=.085, toe=False)
    b = U(.12, ell((0, -.02, .72), (.215, .205, .20)), cap((0, 0, .80), (0, 0, 1.00), .150, .095)); q = skin(b, (-.35, -.35, .4), (.35, .35, 1.18), .017, 420, CA); paint(q, (lambda p: np.maximum(np.abs(p[:, 0])-.045*sm(.72, 1.05, p[:, 2])-.004, np.maximum(p[:, 1], .74-p[:, 2])), CB), (lambda p: p[:, 2]-.60, SD)); w = torso(c, .60, .76, .95); c.add(q, w); hem(c, b, .60, w)
    [c.add(gb(.016, HB, 6, 4).move(0, y, z), 'spine') for y, z in ((-.232, .70), (-.222, .79))]
    hf = U(.05, ell((0, .01, 1.325), (.152, .150, .185)), cap((0, 0, 1.06), (0, 0, 1.2), .052, .07), chain([(0, -.13, 1.315), (0, -.235, 1.285), (0, -.285, 1.19), (0, -.325, 1.135)], [.046, .050, .044, .040], .02)); h = skin(hf, (-.3, -.45, 1.02), (.3, .3, 1.56), .013, 640, SK); w2 = lambda P: (lambda k: {'neck': 1-k, 'head': k})(np.maximum(sm(1.09, 1.17, P[:, 2]), sm(.10, .16, -P[:, 1]))); c.face = c.add(h, w2); c.add(torus(.034, .013, SD, 10, 5, smooth=80, ink=180).rot('x', 52).move(0, -.338, 1.112), 'head')
    for g in (1, -1): c.add(torus(.062, .019, SK, 12, 6, smooth=80, ink=180).scale(.9, 1.35, 1).rot('x', 90).move(g*.185, .02, 1.335), 'head'); c.eye('head', (g*.060, -.118, 1.405), (.054, .062, .044), yaw=g*8, pupil=.42, lid=SK, head=hf)
    c.mouth_on(hf, 'head', (0, 0, 1.195), .135, .08); limb(c, .028, SK, CA, 1.55, .046); paws(c, .098); pegs(c, .032, SK, SD, .75, .062); boots(c, .22, .066)
    flatcap(c, (0, .02, 1.465), .148); bobble(c, (0, .02, 1.455), .142); party(c, (0, .01, 1.49), .11); bow(c, (0, -.115, 1.045), .085, 'chest'); curls(c, [(0, .02, 1.53, .062), (0, .03, 1.615, .042)]); napkin(c, b, 1.02, .085, .20, 'chest'); apron(c, b, .98, .44, .085, .17, w, (.055, .02, 1.07)); boat(c, (0, .01, 1.485), .140); dicky(c, (0, -.110, 1.055), .058); specs(c, [((g*.060, -.118, 1.405), (.054, .062, .044)) for g in (1, -1)]); tash(c, hf, (0, 0, 1.235), .11); done(c, 1.52)
def drip():
    """Thinks before speaking, from a great height. One eye for near and one for far"""
    c = kid('drip'); human(c, .86, .47, .09, (.125, 0, 1.27), (.225, .0, 1.02), (.255, -.07, .79), .97, 1.15, 1.35, 1.42, lx=.062, toe=False)
    b = U(.06, cone((0, 0, .82), (.112, .092), (.092, .074), .44, .03), ell((0, 0, 1.25), (.130, .088, .062)), cap((0, 0, 1.28), (0, -.005, 1.40), .062, .052)); q = skin(b, (-.25, -.2, .7), (.25, .2, 1.5), .014, 380, CA); paint(q, (lambda p: 1.335-p[:, 2], CB), (lambda p: p[:, 2]-.86, CB)); w = torso(c, .88, 1.0, 1.18, 1.33, 1.40); c.add(q, w); hem(c, b, .86, w, .3)
    hf = U(.13, ell((0, .01, 1.735), (.245, .195, .150)), cap((0, -.015, 1.455), (0, -.01, 1.62), .060, .135)); h = skin(hf, (-.35, -.35, 1.35), (.35, .35, 1.95), .015, 520, SK); [paint(h, (lambda p, a=a, r=r: np.linalg.norm(p-V(*a), axis=1)-r, SD)) for a, r in (((.17, .06, 1.84), .06), ((-.12, .12, 1.85), .045), ((.21, .10, 1.74), .035))]; c.face = c.add(h, nw(c, 1.38, 1.47))
    c.eye('head', (0, -.150, 1.765), (.082, .088, .066), pupil=.40, lid=SK, head=hf, pitch=6); c.eye('head', (0, -.133, 1.615), (.056, .060, .046), pupil=.44, lid=SK, head=hf); c.mouth_on(hf, 'head', (0, 0, 1.488), .112, .07); limb(c, .026, SK, CA, 1.70, .040); paws(c, .100, tris=200); pegs(c, .028, SK, SD, .90, .050); boots(c, .25, .064)
    flatcap(c, (0, .02, 1.85), .175, sq=.85); bobble(c, (0, .02, 1.835), .178, sq=.85); party(c, (0, .01, 1.865), .12); bow(c, (0, -.10, 1.345), .080, 'chest'); curls(c, [(x, .02, 1.89+.02*math.cos(x*9), .052) for x in (-.13, -.045, .045, .13)]); napkin(c, b, 1.33, .07, .20, 'chest'); specs(c, [((0, -.150, 1.765), (.082, .088, .066)), ((0, -.133, 1.615), (.056, .060, .046))]); tash(c, hf, (0, 0, 1.528), .075); apron(c, b, 1.27, .58, .055, .105, w, (.045, .02, 1.36)); boat(c, (0, .01, 1.875), .165); dicky(c, (0, -.085, 1.375), .062); done(c, 1.88)
def fuzz():
    """Mostly hair. Nobody has seen the rest"""
    c = kid('fuzz'); human(c, .40, .235, .07, (.27, -.01, .63), (.41, -.03, .50), (.445, -.13, .37), .46, .56, .70, .74, lx=.095, toe=False)
    f = U(.10, ell((0, 0, .60), (.30, .275, .255)), ell((0, 0, .80), (.245, .225, .20))); q = skin(f, (-.4, -.4, .3), (.4, .4, 1.06), .02, 360, SK); w = torso(c, .42, .52, .60, .60, .78); c.face = c.add(q, w); rng = np.random.default_rng(5); T, K = [], []
    for z, n, L, up in ((.40, 17, .13, 0), (.52, 18, .13, .0), (.66, 17, .13, .0), (.80, 14, .13, .0), (.93, 9, .12, .1)):
        for i in range(n):
            a = TAU*(i+.5*(int(z*50) % 2)+rng.uniform(-.2, .2))/n; d = V(math.sin(a), -math.cos(a), 0)
            if -d[1] > .55 and .46 < z < .90: continue                                     # a clearing for the face
            p = project(f, (d*.6+V(0, 0, z))[None], -d)[0]; N = grad(f, p[None])[0]; t = np.cross(V(0, 0, 1), N); t /= np.linalg.norm(t); dn = np.cross(N, t); dn = -dn if dn[2] > 0 else dn; l = L*rng.uniform(.8, 1.2); b = .068*rng.uniform(.85, 1.15)
            a0, a1 = p-dn*l*.45-t*b*.5, p-dn*l*.45+t*b*.5; m = p+N*.030; e = p+dn*l*.75+N*.052; m0, m1 = p-t*b*.62+N*.012+dn*l*.05, p+t*b*.62+N*.012+dn*l*.05; T += [[a0, a1, m], [a0, m, m0], [a1, m1, m], [m0, m, e], [m, m1, e], [m0, e, p-N*.02], [m1, p-N*.02, e]]; K += [IDX[SK]]*3+[IDX[SD if rng.random() < .22 else SK]]*4
    T = np.array(T); s = Soup(T, SK, smooth=50, ink=180); s.c = np.array(K); s = fix_dir(s, f); c.add(s, w)
    for g in (1, -1): c.eye('head', (g*.088, -.185, .800), (.080, .088, .062), yaw=g*10, pupil=.46, lid=SK, head=f)
    fr = []
    for i, x in enumerate(np.linspace(-.17, .17, 6)): p = project(f, V(x, -1, .915-.9*x*x)[None], (0, 1, 0))[0]; N = grad(f, p[None])[0]; fr.append(loft([np.array([p+V(-.040, .02, .05), p+V(.040, .02, .05), p+V(0, -.03, .06)]), np.array([p+V(-.034, -.036, -.035), p+V(.034, -.036, -.035), p+V(0, -.066, -.030)]), np.array([p+V(.012*(i % 2-.5)-.004, -.062, -.105), p+V(.012*(i % 2-.5)+.004, -.062, -.105), p+V(.012*(i % 2-.5), -.068, -.103)])], SD if i % 3 == 1 else SK, smooth=60, ink=180))
    [c.add(fix_out(x), 'head') for x in fr]
    c.mouth_on(f, 'head', (0, 0, .640), .26, .16); limb(c, .024, SD); paws(c, .098, SD); pegs(c, .028, SD); boots(c, .235, .074, SH, .10)
    flatcap(c, (0, .02, .985), .155); bobble(c, (0, .02, .965), .165); party(c, (0, .02, .985), .12); bow(c, (.11, -.09, .985), .11, yaw=-12); specs(c, [((g*.088, -.185, .800), (.080, .088, .062)) for g in (1, -1)], lift=.012); napkin(c, off(f, .03), .53, .13, .16, 'chest'); apron(c, off(f, .045), .545, .27, .12, .22, w); boat(c, (.02, .0, 1.02), .175, tilt=(-4, 15)); dicky(c, (0, -.335, .555), .075); done(c, 1.08)
def fix_dir(s, f):
    """turn every face so that it looks away from the body"""
    n = np.cross(s.P[:, 1]-s.P[:, 0], s.P[:, 2]-s.P[:, 0]); g = grad(f, s.cen()); k = np.einsum('ij,ij->i', n, g) < 0; s.P[k] = s.P[k][:, ::-1]; return s
def stack():
    """The regular. Four arms, all of them resting"""
    c = kid('stack'); human(c, .22, 0, 0, (.215, -.01, .93), (.335, -.04, .80), (.36, -.15, .69), .42, .74, 1.04, 1.12, legs_=False)
    for s, g in (('L', 1), ('R', -1)): c.bone('barm'+s, 'spine', (.225*g, -.03, .68)); c.bone('bfore'+s, 'barm'+s, (.335*g, -.08, .55)); c.bone('bhand'+s, 'bfore'+s, (.33*g, -.20, .47))
    R = [(.14, .235, .13), (.38, .262, .145), (.63, .245, .140), (.87, .205, .130)]; f = U(.035, *[ell((0, 0, z), (r, r*.92, h)) for z, r, h in R]); q = skin(f, (-.4, -.4, -.05), (.4, .4, 1.1), .017, 620, CA); paint(q, (lambda p: np.maximum(np.abs(p[:, 2]-.38)-.122, -1), CB), (lambda p: np.abs(p[:, 2]-.87)-.115, CB), (lambda p: .985-p[:, 2], SK), (lambda p: p[:, 2]-.045, SD)); w = torso(c, .24, .48, .78); c.add(q, w)
    hf = U(.05, ell((0, -.01, 1.225), (.182, .165, .160)), cap((0, 0, .98), (0, 0, 1.1), .075, .09), mir(ell((.12, -.05, 1.16), (.075, .085, .065)))); h = skin(hf, (-.3, -.3, .95), (.3, .3, 1.45), .014, 460, SK); c.face = c.add(h, nw(c, 1.05, 1.13))
    for s, g in (('L', 1), ('R', -1)):
        p = bez([(g*.05, 0, 1.36), (g*.06, -.01, 1.45), (g*.115, -.03, 1.49)], 5); c.bone('ant'+s, 'head', p[0]); c.add(tube(p, .015, SD, 5, smooth=80, ink=180), 'ant'+s); c.add(gb(.033, SD, 8, 6).move(*p[-1]), 'ant'+s); c.eye('head', (g*.070, -.132, 1.270), (.056, .062, .046), yaw=g*10, pupil=.42, lid=SK, head=hf, rest=.12)
    c.mouth_on(hf, 'head', (0, 0, 1.150), .17, .09); limb(c, .034, SK, CB, .7, .050); paws(c, .100)
    for sd, g in (('L', 1), ('R', -1)):
        A, E, H = (c.pos('b'+n+sd) for n in ('arm', 'fore', 'hand')); d1 = (E-A)/np.linalg.norm(E-A); d2 = (H-E)/np.linalg.norm(H-E); m = d1+d2; m /= np.linalg.norm(m); wf = lambda P, E=E, m=m, sd=sd: (lambda lo: {'barm'+sd: 1-lo, 'bfore'+sd: lo})(sm(-.035, .035, (P-E)@m)); c.add(tube(crom([A, (A+E)/2, E, (E+H)/2, H], 3), .032, SK, 7, smooth=80, ink=180), wf); c.add(tube(crom([A-(E-A)*.05, (A+E)/2, A+(E-A)*.75], 3), .048, CA, 8, smooth=80, ink=180), wf)
        c.bones['fore_'+sd], c.bones['hand_'+sd] = c.bones['fore'+sd], c.bones['hand'+sd]; c.bones['fore'+sd], c.bones['hand'+sd] = c.bones['bfore'+sd], c.bones['bhand'+sd]; n0 = len(c.parts); hand(c, sd, .092, SK, tris=170); c.parts[n0:] = [(q, 'bhand'+sd) for q, _ in c.parts[n0:]]; c.bones['fore'+sd], c.bones['hand'+sd] = c.bones.pop('fore_'+sd), c.bones.pop('hand_'+sd)
    flatcap(c, (0, .01, 1.345), .150); bobble(c, (0, .01, 1.33), .152); party(c, (0, .01, 1.37), .11); bow(c, (0, -.135, 1.03), .085, 'chest'); specs(c, [((g*.070, -.132, 1.270), (.056, .062, .046)) for g in (1, -1)]); napkin(c, f, .97, .10, .22, 'chest'); tash(c, hf, (0, 0, 1.195), .12); apron(c, f, .93, .14, .10, .19, w, (.07, .02, 1.05)); boat(c, (0, .0, 1.355), .150); dicky(c, (0, -.135, 1.035), .062); done(c, 1.46)
def float_():
    """Not heavy enough for chairs. Ties on"""
    c = kid('float'); human(c, .66, 0, 0, (.120, -.01, .90), (.235, -.03, .77), (.27, -.13, .64), .74, .84, .97, 1.02, legs_=False)
    b = U(.06, ell((0, 0, .74), (.125, .110, .13)), cap((0, 0, .80), (0, 0, .98), .100, .060)); q = skin(b, (-.25, -.25, .5), (.25, .25, 1.05), .014, 260, CA); paint(q, (lambda p: p[:, 2]-.725, CB), (lambda p: p[:, 2]-.68, CA)); w = torso(c, .70, .78, .88); c.add(q, w); n, m = 20, []
    prof = [(.150, .945), (.262, .960), (.292, 1.015), (.300, 1.10), (.275, 1.22), (.205, 1.325), (.10, 1.385), (.006, 1.40)]; rows = [np.column_stack([np.cos(np.arange(n)*TAU/n)*r, np.sin(np.arange(n)*TAU/n)*r*.94, np.full(n, z)+(.030*np.cos(np.arange(n)*TAU/n*5) if i < 2 else .012*np.cos(np.arange(n)*TAU/n*5) if i == 2 else 0)]) for i, (r, z) in enumerate(prof)]; h = loft(rows, SK, smooth=70, ink=180); hf = U(.04, ell((0, 0, 1.13), (.300, .282, .272))); paint(h, *[(lambda p, a=a, r=r: np.linalg.norm(p-V(*a), axis=1)-r, SD) for a, r in (((.12, .05, 1.36), .055), ((-.13, .0, 1.34), .04), ((-.02, .16, 1.35), .05), ((.20, .15, 1.21), .045), ((-.21, .12, 1.22), .055), ((0, -.10, 1.385), .035))]); c.face = c.add(h, nw(c, .96, 1.02))
    for i in range(6): a = TAU*(i+.5)/6; p = [(.07*math.cos(a), .06*math.sin(a), .68), (.10*math.cos(a), .085*math.sin(a), .52), (.075*math.cos(a+.5), .065*math.sin(a+.5), .38), (.11*math.cos(a+.2), .095*math.sin(a+.2), .24+.05*(i % 3))]; k = 'tail%d' % i; T = tube(crom(p, 3), .021, SK if i % 2 else SD, 5, smooth=80, ink=180, rs=np.linspace(1.1, .45, 10)); T.sway = np.clip((.66-T.P[..., 2])*1.6, 0, 1); c.add(T, 'hips')
    for g in (1, -1): c.eye('head', (g*.092, -.232, 1.150), (.066, .074, .050), yaw=g*14, pupil=.48, lid=SK, head=hf)
    c.mouth_on(hf, 'head', (0, 0, 1.035), .15, .09); limb(c, .024, SK, CA, .5, .036); paws(c, .088)
    flatcap(c, (0, .01, 1.375), .125); bobble(c, (0, .01, 1.35), .15); party(c, (0, 0, 1.385), .11); bow(c, (.10, -.10, 1.36), .10, yaw=-10); specs(c, [((g*.092, -.232, 1.150), (.066, .074, .050)) for g in (1, -1)], lift=.006); napkin(c, b, .95, .075, .16, 'chest'); done(c, 1.42)
def shell():
    """Carries the house. Is not in a hurry, and would like you to notice"""
    c = kid('shell'); human(c, .30, 0, 0, (.165, -.05, .82), (.275, -.12, .68), (.265, -.25, .60), .46, .68, .92, 1.10, legs_=False)
    b = U(.10, cone((0, .02, 0), (.255, .245), (.170, .155), .55, .04), ell((0, 0, .70), (.190, .165, .19))); q = skin(b, (-.4, -.4, -.05), (.4, .4, 1.0), .019, 460, CB); paint(q, (lambda p: .60-.13*np.cos(np.arctan2(p[:, 0], -p[:, 1]))*0-p[:, 2]+.05*np.cos(np.arctan2(p[:, 0], -p[:, 1])*9)*.5, CA), (lambda p: p[:, 2]-.125, CA), (lambda p: p[:, 2]-.075, CB)); w = torso(c, .32, .50, .70); c.add(q, w)
    N_ = 34; t = np.linspace(0, 1, N_); a = -1.9+t*2.35*TAU; r = .235*np.exp(-1.55*t); P = np.column_stack([np.zeros(N_)+.0*t, .235+r*np.cos(a)*.88, .66+r*np.sin(a)*.88]); R_ = .160*np.exp(-1.42*t); secs = []
    for i in range(N_): e = P[min(i+1, N_-1)]-P[max(i-1, 0)]; e /= np.linalg.norm(e); x = V(1, 0, 0); n = np.cross(x, e); k = np.arange(10)*TAU/10; secs.append(P[i]+np.outer(np.cos(k)*1.22*R_[i], x)+np.outer(np.sin(k)*R_[i], n))
    s = fix_out(loft(secs, HA, smooth=60, ink=180)); k = np.arange(len(s.P))//20; s.c = np.where((k % 5 == 2) & (k < N_-1), IDX[HB], IDX[HA]); c.add(s, 'chest')
    hf = U(.06, ell((0, -.085, 1.235), (.128, .135, .118)), chain([(0, -.02, .84), (0, -.06, 1.0), (0, -.075, 1.14)], [.085, .066, .066], .03), ell((0, -.17, 1.205), (.085, .075, .062))); h = skin(hf, (-.25, -.35, .8), (.25, .2, 1.45), .013, 480, SK); c.face = c.add(h, nw(c, .92, 1.10))
    for s_, g in (('L', 1), ('R', -1)): p = bez([(g*.05, -.06, 1.33), (g*.06, -.07, 1.40), (g*.085, -.09, 1.435)], 4); c.bone('ant'+s_, 'head', p[0]); c.add(tube(p, .017, SK, 5, smooth=80, ink=180, rs=[1.2, 1, .9, .8]), 'ant'+s_); c.add(gb(.024, SD, 7, 5).move(*p[-1]), 'ant'+s_); c.eye('head', (g*.066, -.165, 1.275), (.047, .052, .038), yaw=g*18, pupil=.44, lid=SK, head=hf, rest=.20)
    c.mouth_on(hf, 'head', (0, -.05, 1.180), .115, .07); limb(c, .030, SK, CA, .95, .050); paws(c, .092)
    flatcap(c, (0, -.06, 1.33), .108); bobble(c, (0, -.06, 1.318), .110); party(c, (0, -.07, 1.34), .10); bow(c, (.06, -.10, 1.355), .08); specs(c, [((g*.066, -.165, 1.275), (.047, .052, .038)) for g in (1, -1)]); beads(c, U(.03, b, hf), .86, .4, 'chest', n=11, s=.018, drop=.05); napkin(c, b, .84, .09, .20, 'chest'); bun(c, (0, .03, 1.365), .062); dicky(c, (0, -.115, .985), .058); done(c, 1.42)
def flat():
    """Seen from the side, hardly there at all. Both eyes ended up on the same half of the face, and nobody has ever mentioned it"""
    c = kid('flat'); human(c, .42, .245, .08, (.275, 0, .80), (.375, -.02, .64), (.395, -.10, .49), .52, .72, .90, .98, lx=.125, toe=False)
    bend = lambda p: p-V(0, .035, 0)*((p[:, 0]/.3)**2)[:, None]; f = U(.10, lambda p: ell((0, 0, .80), (.315, .066, .40))(bend(p)), lambda p: ell((.015, 0, 1.14), (.225, .060, .20))(bend(p)), mir(ell((.115, .004, .47), (.080, .066, .085)))); q = skin(f, (-.45, -.2, .3), (.45, .25, 1.45), .019, 560, SK)
    rng = np.random.default_rng(4); paint(q, (lambda p: p[:, 2]-(.685+.10*p[:, 0]), CB), (lambda p: p[:, 2]-(.645+.10*p[:, 0]), CA), *[(lambda p, a=(rng.uniform(-.2, .2), rng.uniform(.74, 1.30)), r=rng.uniform(.018, .036): np.where(p[:, 1] > .0, np.hypot(p[:, 0]-a[0], p[:, 2]-a[1])-r, 1.), SD) for _ in range(9)], (lambda p: np.where(p[:, 2] < .6, p[:, 2]-.395, 1.), SD)); w = torso(c, .46, .60, .78, .82, 1.0); c.face = c.add(q, w)
    for g in (1, -1):   # a frill down each side
        zs = np.linspace(.60, 1.20, 9); A = []
        for i, z in enumerate(zs): x = project(f, V(g*.8, .0, z)[None], (-g, 0, 0))[0]; A.append((x, x+V(g*(.075 if i % 2 else .038)*math.sin(math.pi*(i+.6)/9.2)**.5, .012*(1 if i % 2 else -1), .02)))
        T = []; h = .010
        for (a, b), (a2, b2) in zip(A, A[1:]):
            for sy in (1, -1): o = V(0, sy*h, 0); t = [[a+o, b+o*.3, b2+o*.3], [a+o, b2+o*.3, a2+o]]; T += t if g*sy < 0 else [x[::-1] for x in t]
            T += [[b+V(0, .003, 0), b-V(0, .003, 0), b2]]
        c.add(Soup(np.array(T), SD, smooth=70, ink=180), w)
    EY = [((-.045, -.040, 1.120), (.052, .058, .042)), ((.115, -.036, 1.185), (.078, .086, .050))]; [c.eye('head', p, r, yaw=2, pupil=.44, lid=SK, head=f) for p, r in EY]
    c.mouth_on(f, 'head', (-.035, 0, .945), .25, .15); limb(c, .030, SK, CB, .55, .044); paws(c, .100); pegs(c, .034, SK, CA, .1, .064); boots(c, .22, .070)
    bobble(c, (.015, .010, 1.305), .165, sq=.55); party(c, (.02, .006, 1.325), .11); bow(c, (.14, 0, 1.325), .10, yaw=-6); flatcap(c, (.015, .010, 1.305), .165, sq=.70); curls(c, [(x+.015, .008, 1.345-.9*x*x, .050) for x in (-.13, -.045, .045, .13)]); specs(c, EY); tash(c, f, (-.035, 0, 1.010), .12); napkin(c, f, .84, .14, .20, 'chest'); done(c, 1.36)
KINDS = dict(stalk=stalk, lump=lump, kettle=kettle, drip=drip, fuzz=fuzz, stack=stack, float=float_, shell=shell, flat=flat)
if __name__ == '__main__':
    for k in (sys.argv[1:] or KINDS): KINDS[k]()
