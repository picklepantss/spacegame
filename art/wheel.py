"""The rest of the station.

Cul-de-Space is a wheel, and everybody lives on the inside of the rim, so from your front door you can see the other neighbourhoods going up into
the sky, over your head, and coming down behind you. It was supposed to go all the way round. The money ran out at Perigee, which is why this is
a dead end; at the other side of the gap is Comet Lane, which has been nearly finished since Gran was a girl. The sign says SOON.

y runs along the rim, away from Perigee; z is up, towards the hub; phi is how far round you are, in degrees.
"""
from props import *
import garden

R0, W0, END = 1000., 58., 344.5                        # radius of the rim; half the width of the street everybody lives on; where the money ran out
def lay(q, phi, x=0., h=0.): t = math.radians(phi); q = q.rot('z', 180) if phi > 180 else q; return q.rot('x', phi).move(x, (R0-h)*math.sin(t), R0-(R0-h)*math.cos(t))
def on(phi, x=0., h=0.): t = math.radians(phi); return V(x, (R0-h)*math.sin(t), R0-(R0-h)*math.cos(t))
def rim(prof, cols, a0, a1, step=3., **k):
    """a length of the wheel. prof: (across, up) pairs, the outside on your left as you go"""
    A = np.linspace(a0, a1, max(1, round((a1-a0)/step))+1); g = np.array([[on(a, x, h) for x, h in prof] for a in A]); P, C = [], []
    for j, c in enumerate(cols):
        if c is None: continue
        a, b, d, e = g[:-1, j], g[:-1, j+1], g[1:, j+1], g[1:, j]; P += [np.stack([a, d, e], 1), np.stack([a, b, d], 1)]; C += [np.full(len(a)*2, IDX[c])]
    return [Soup(np.concatenate(P), np.concatenate(C), **{**dict(smooth=20, ink=40, line=.7), **k})]
def pane(w, h, x, y, z, yaw=0., c='farlit', out=.5):
    """one lit window, facing back towards Perigee, because that's who's looking"""
    q = Soup(np.array([[(-w/2, -out, 0), (w/2, -out, 0), (w/2, -out, h)], [(-w/2, -out, 0), (w/2, -out, h), (-w/2, -out, h)]]), c, glow=1, line=0, hull=0); return (q.rot('z', yaw) if yaw else q).move(x, y, z)
def block(w, d, h, c='farhull2', roof=None, ch=.22, taper=.94):
    """a building, as seen from the next neighbourhood but one"""
    o = lambda k, z: np.column_stack([np.array([(-w/2+w*ch, -d/2), (w/2-w*ch, -d/2), (w/2, -d/2+d*ch), (w/2, d/2-d*ch), (w/2-w*ch, d/2), (-w/2+w*ch, d/2), (-w/2, d/2-d*ch), (-w/2, -d/2+d*ch)])*k, np.full(8, z)])
    return loft([o(1, 0), o(taper, h*.9), o(taper*.8, h)], [c, roof or c], (False, True), smooth=12, ink=30, line=.7)
def lodge(r, w, d, h, c='farhull2', roof=None, n=2):
    q = [block(w, d, h, c, roof)]; k = max(1, int(h/5.5))
    for i in range(k): q += [pane(w*.5/n*r.uniform(.8, 1.2), 2.0, w*.62*((j+.5)/n-.5), -d/2*.98, 1.6+i*5.2) for j in range(n) if r.random() < .8]
    return q
def glass_dome(r, R=36, H=27, ribs=9, part=1.):
    """part: how much of it they have got round to"""
    o = [lathe([(R+1.4, -1), (R+1.4, 2.4), (R-.6, 3.0)], 'bulk2', 28, caps=(False, False), smooth=30, ink=60, line=.6)]
    for i in range(ribs): a = i/ribs*TAU+.2; e = math.pi/2*(1. if part >= 1 else r.uniform(.25, .95)*part*1.3); o.append(tube([(R*math.cos(a)*math.cos(t), R*math.sin(a)*math.cos(t), 2+H*math.sin(t)) for t in np.linspace(0, min(e, math.pi/2), 7)], .75, 'beam', 4, smooth=40, ink=60, line=0))
    if part >= 1: o += [torus(R*math.cos(e), .6, 'beam', 28, 4, smooth=60, ink=180).move(0, 0, 2+H*math.sin(e)).set(line=0) for e in (.45, .95)]
    return o
def moontree(x, y, s, c='cap'): return [cyl(.5*s, 3.6*s, 'pale', 4, line=0).move(x, y, 0), lathe([(2.6*s, 0), (2.9*s, .5*s), (1.6*s, 1.3*s), (0, 1.5*s)], c, 8, smooth=40, ink=60, line=0).move(x, y, 3.3*s)]

# ------------------------------------------------------------------ the neighbourhoods
def old_perigee(r):
    """nobody planned it and nobody can find the way out"""
    o = []
    for i in range(46):
        a = r.random()*TAU; q = 46*math.sqrt(r.random()); k = 1-q/50; w = r.uniform(7, 13); h = 6+k*30*r.uniform(.6, 1.2); o += [p.rot('y', r.uniform(-6, 6)).rot('z', r.uniform(-24, 24)).move(q*math.cos(a), q*math.sin(a)*.8, 0) for p in lodge(r, w, r.uniform(7, 11), h, r.choice(('farhull2', 'farhull2', 'farhull', 'stonecap')), r.choice(('fascia', 'fascia', 'clampdk', None)))]
    T = [q.rot('y', 7).move(4, 6, 0) for q in (block(8, 8, 58, 'stonecap', 'fascia', taper=.8), pane(4.2, 4.2, 0, -3.6, 45), *[pane(1.6, 2.4, x, -3.8, z) for x, z in ((-1.4, 12), (1.2, 20), (-1.0, 28), (1.0, 36))])]; return o+T+[q for x, y in ((-34, -28), (-12, -36), (22, -34), (40, -18)) for q in moontree(x, y, 1.7)]
def aurora(r):
    """every balcony has a hose, and somebody standing under it"""
    o = []; S = [(50, 0, 8), (41, 8, 8), (32, 16, 8), (22.5, 24, 8), (13, 32, 7)]
    for i, (R, z, h) in enumerate(S):
        o += [lathe([(R, z), (R, z+h-2.2), (R+1.6, z+h-1.8), (R+1.6, z+h)], 'farhull2', 26, caps=(False, False), smooth=30, ink=50, line=.6), lathe([(R+1.8, z+h-.4), (R+1.0, z+h+2.0), (R-3.0, z+h+1.6), (R-9.4, z+h)], ('fern', 'leaf', 'bush')[i % 3], 26, caps=(False, False), smooth=30, ink=70, line=0)]
        n = int(R*.62); o += [pane(2.6, 3.0, (R+.2)*math.sin(a), -(R+.2)*math.cos(a), z+1.6, math.degrees(a), out=.4) for a in np.linspace(-1.25, 1.25, n) if r.random() < .72]; o += [q for a in np.linspace(-1.2, 1.2, max(2, 7-i)) for q in moontree((R-1)*math.sin(a+i*.2), -(R-1)*math.cos(a+i*.2), 1.0, r.choice(('cap', 'cap2')))][:2*max(2, 7-i)]
    return o+[lathe([(9, 39), (8.6, 45), (5, 50), (0, 52)], 'aqua', 18, smooth=50, ink=60, glow=.4), cyl(.5, 16, 'beam', 5).move(0, 0, 50), ball(1.2, 'red', 7, 5, glow=1).move(0, 0, 66)]
def meridian_(r):
    """forty floors of people who can hear each other's kettles"""
    o = [lathe([(46, 0), (46, 5), (38, 8)], 'farhull2', 22, caps=(False, True), smooth=20, ink=40)]
    for x, y, R, h in ((0, 0, 12, 132), (-24, -10, 9, 96), (23, -12, 9, 108), (-12, 22, 9, 84), (15, 24, 8, 70), (-36, 14, 7, 58), (37, 12, 7, 66)):
        s = 8; ph = TAU/16; rg = lambda k, z: np.column_stack([R*k*np.cos(np.arange(s)/s*TAU+ph), R*k*np.sin(np.arange(s)/s*TAU+ph), np.full(s, z)]); o.append(loft([rg(1, 6), rg(.94, h), rg(.7, h+4)], ['tow1', 'tow1'], (False, True), smooth=12, ink=30, line=.7).move(x, y, 0))
        o += [loft([rg(1.05, z), rg(1.05, z+2.2)], 'mteal', (True, True), smooth=20, ink=40, line=0).move(x, y, 0) for z in np.arange(26, h, 30)]
        for z in np.arange(10, h-4, 6.2):
            for a in (-90, -45, -135): k = 1-.06*(z/h); t = math.radians(a); o += [pane(R*.42, 2.6, x+R*.925*k*math.cos(t), y+R*.925*k*math.sin(t), z, a+90, out=.7)] if r.random() < (.72 if a == -90 else .5) else []
        o += [cyl(.45, 14, 'beam', 4).move(x, y, h+3), ball(1.3, 'red', 6, 5, glow=1).move(x, y, h+17)]
    return o
def habitat_(r):
    """the houses undock. Check yours is still there before you set off home"""
    o = [cyl(3.4, 104, 'farhull2', 8, 2.4, line=.6), lathe([(18, 0), (18, 5), (10, 9)], 'farhull', 16, caps=(False, True), smooth=20)]
    for i in range(11):
        z = 14+i*8.4; a = i*2.2+.4; L = 13+5*r.random(); u = V(math.cos(a), math.sin(a)); s = r.uniform(5.2, 7.4); c = r.choice(('bone', 'coral', 'mustard', 'aqua', 'farhull2')); o.append(tube([(0, 0, z), (*(u*(L-s*.6)), z)], .8, 'beam', 4))
        o += [q.move(*(u*L), z) for q in (gball(1, c, 12, 8, sq=(s, s, s*.72)).set(line=0), torus(s*1.01, .55, 'farhull', 14, 4), pane(s*.8, s*.36, 0, -s*.93, -s*.05, out=.3))]
    for x, y, z, s, c in ((-46, -10, 40, 5.6, 'coral'), (52, -16, 74, 6.0, 'bone'), (40, 10, 118, 5.0, 'mustard')): o += [q.move(x, y, z) for q in (gball(1, c, 12, 8, sq=(s, s, s*.72)).set(line=0), torus(s*1.01, .55, 'farhull', 14, 4), pane(s*.8, s*.36, 0, -s*.93, -s*.05, out=.3), pane(1.2, .8, 0, -s*.7, -s*.6, c='red'))]
    return o
def heights(r):
    """they can see everybody. They would like you to know that"""
    o = [lathe([(56, 0), (44, 14), (30, 32), (17, 46), (9, 52)], 'farhull', 20, smooth=30, ink=60, line=.5)]; P = lambda a, k: ((56-47*k)*math.cos(a), (56-47*k)*math.sin(a), 52*k)
    for i in range(17): k = r.uniform(.15, .9); a = r.uniform(-2.8, -.35); x, y, z = P(a, k); o += [q.move(x, y, z-2) for q in lodge(r, 10, 8, 9, 'offwhite', 'mustard', 2)]
    o += [q.move(*P(a, k)) for a, k in ((-2.4, .1), (-1.9, .3), (-1.2, .22), (-.7, .4), (-1.5, .6)) for q in moontree(0, 0, 1.6, 'cap2')]
    return o+[lathe([(9, 50), (9, 57), (6, 63), (0, 66)], 'offwhite', 16, smooth=30), pane(8, 4, 0, -8.8, 51.5), *[torus(R, 1.3, 'gold', 44, 5, smooth=60, ink=180).rot('x', t).move(0, 0, 60).set(line=0) for R, t in ((62, 14), (48, -22))]]
def comet(r):
    """nearly finished"""
    o = [q.move(-4, 30, 0) for q in glass_dome(r, 38, 30, 11, .8)]; o += [q.move(x, y, 0) for x, y in ((-20, 24), (2, 14), (14, 36), (-6, 46), (24, 18)) for q in lodge(r, 11, 9, r.uniform(7, 12), 'farhull2', 'fascia')]
    o += [tube([(x, y, 0), (x, y, h)], .5, 'clamp', 4) for x, y, h in ((-46, 6, 22), (-34, 6, 22), (-46, 16, 22), (-34, 16, 22), (40, 4, 30), (52, 4, 30), (40, 14, 30), (52, 14, 30))]+[tube([(a, 6, z), (b, 6, z)], .4, 'clamp', 4) for a, b, zs in ((-46, -34, (7, 14, 21)), (40, 52, (7, 14, 21, 29))) for z in zs]
    for x, y, h, a, L in ((-28, -6, 62, 24, 46), (34, 0, 78, 158, 52), (6, 52, 54, 60, 40)):
        q = [tube([(0, 0, 0), (0, 0, h)], .9, 'mustard', 4), tube([(-12, 0, h), (L, 0, h+2)], .8, 'mustard', 4), tube([(-12, 0, h), (0, 0, h+9), (L*.7, 0, h+2)], .35, 'mustard', 3), box(6, 4, 5, 'farhull').move(-11, 0, h-5), ball(1.4, 'red', 6, 5, glow=1).move(0, 0, h+10), tube([(L*.8, 0, h+1), (L*.8, 0, h-18)], .25, 'black', 3), box(5, 5, 5, 'farhull2').move(L*.8, 0, h-23)]; o += [p.rot('z', a).move(x, y, 0) for p in q]
    return o

# ------------------------------------------------------------------ the whole thing
PLACES = [('oldperigee', old_perigee, 14., 0, 1.0), ('aurora', aurora, 24.5, 2, 1.0), ('meridian', meridian_, 36., -4, 1.0), ('habitat', habitat_, 49.5, 6, 1.0), ('heights', heights, 65., 0, 1.15), ('comet', comet, END-2.6, 0, 1.0)]
def wheel():
    """everything on it, facing us"""
    r = random.Random(17); w = W0; o = rim([(-w-12, -6), (-w-7, 10), (-w-2, 10), (-w, 0), (w, 0), (w+2, 10), (w+7, 10), (w+12, -6), (w*.8, -22), (-w*.8, -22), (-w-12, -6)], ['farhull', 'farhull2', 'farhull', None, 'farhull', 'farhull2', 'farhull', 'beamdk', 'beamdk', 'beamdk'], 8, END)
    o += rim([(-w, 0), (-9, 0)], ['bulk3'], 8, END)+rim([(9, 0), (w, 0)], ['bulk3'], 8, END)+rim([(-9, .0), (-7, 1.2), (7, 1.2), (9, .0)], ['bulk2']*3, 2.4, END)+rim([(-13, -9), (-9, 0), (9, 0), (13, -9), (-13, -9)], ['farhull', None, 'farhull', 'beamdk'], 2.4, 8)       # the first bit is only a bridge: that's us, at the end of it
    for s in (-1, 1): o += [lay(box(1.6, 7., .5, 'farlit', glow=1, line=0, hull=0), a, s*8, 1.2) for a in np.arange(3, END, 1.1)]+[lay(box(3.0, 3.4, 1.0, 'neonamber', glow=1, line=0, hull=0), a, s*(w+4.5), 10) for a in np.arange(9, END, 1.6)]
    for a in np.arange(10, END, 7.5): o += [lay(box(6, 9, 15, 'farhull2', line=.6), a, s*(w+5), -4) for s in (-1, 1)]                                                                                                       # what holds the sides up
    taken = [(p[2], 4.6) for p in PLACES]
    for i in range(210):                                # everybody in between, who lives in the sort of place that doesn't have a name
        a = 9+(r.random()**1.35)*150 if i % 4 else END-3-r.random()*60; x = r.uniform(-w+7, w-7)
        if abs(x) < 15 or any(abs(a-p) < d and abs(x) < 52 for p, d in taken): continue
        k = r.uniform(7, 15); f = 1+on(a)[2]/900; o += [lay(q.set(hull=q.hull*(a < 60 or a > 300)), a, x) for q in lodge(r, k*f, k*.8*f, r.uniform(4, 11)*f, r.choice(('farhull', 'farhull2', 'farhull2')), r.choice((None, None, 'fascia', 'mteal')), 2)]
    for a in (80, 97, 114, 133, 330, 318, 303): o += [lay(q, a, r.uniform(-8, 8)) for q in glass_dome(r, 38, 28, 8)+[plate(Polygon(circ(36, 20)), 0, 1.4, 'ferndk', ink=180, line=0)]+[p.move(26*math.cos(t), 26*math.sin(t), 1) for t in np.arange(7)*TAU/7 for p in lodge(r, 11, 9, 9)]]
    for n, f, a, x, s in PLACES: o += [lay(q.scale(s), a, x) for q in f(r)]
    # the end of it: girders, and a promise
    e = END; o += [lay(tube([(x, -L, h), (x, 6, h)], 1.1, 'clamp', 4), e) for x, h, L in ((-60, 8, 22), (60, 8, 34), (-46, -20, 40), (46, -20, 16), (0, -20, 28), (-20, -2, 12), (22, -2, 20))]+[lay(tube([(x0, -y, h0), (x1, -y, h1)], .7, 'clamp', 4), e) for x0, h0, x1, h1, y in ((-60, 8, -46, -20, 12), (60, 8, 46, -20, 12), (-46, -20, 0, -20, 10), (0, -20, 46, -20, 14), (-46, -20, -20, -2, 6), (22, -2, 46, -20, 8))]
    S = [(-w-12, -6), (-w-7, 10), (-w-2, 10), (-w, 0), (w, 0), (w+2, 10), (w+7, 10), (w+12, -6), (w*.8, -22), (-w*.8, -22)]; o += [lay(plate(Polygon(S), -.4, .4, 'bulk2', ink=30).rot('x', 90), a) for a in (8., e)]
    o += [lay(q, 8.) for x in np.arange(-w+2, w, 7.) if abs(x) > 17 for z in (-7.4, -13.6) if (abs(x) < w-10 or z > -10) and r.random() < .62 for q in [pane(3.0, 2.0, x+r.uniform(-.8, .8), 0, z, out=.55)]]   # and somebody has moved into the end wall
    return o+[lay(box(74, 1.4, 21, 'farhull', ink=40).move(0, -2.4, -20.5), e), *[lay(tube([(x, -2.4, .4), (x, -2.4, 9)], .8, 'beam', 4), e) for x in (-28, 28)]]
def soon():
    """a letter at a time, so that one of them can have a loose wire"""
    L = 'SOON'; w = [max(p[0] for st in garden.LETTERS[k] for p in st) for k in L]; x = -(sum(w)+.36*3)/2; o = {}
    for i, k in enumerate(L): o['soon%d' % i] = [lay(q.move((x+w[i]/2)*15, 0, -17.5), END) for q in garden.word(k, 15, 'neonamber', 1.15, .36, -4.4)]; x += w[i]+.36
    return o
def stops():
    """where each neighbourhood is, for telescopes: x, y, z on the wheel, and how big"""
    return {n: [round(float(v), 1) for v in on(a, x, 24)]+[50] for n, f, a, x, s in PLACES}

def far(out):
    """everything that is a long way off, in one file. The wheel goes in as slices, so that the game need only draw the ones it's looking at"""
    from props import habitat, ring_station, ship, satellite
    from scene import flat
    g = GLB(); things = {'hab0': habitat(0, 1), 'hab1': habitat(1, 5), 'hab2': habitat(0, 9), 'hab3': habitat(1, 14), 'arc': ring_station(), **{'ship%d' % i: ship(i) for i in range(4)}, 'sat': satellite(), **soon()}
    for n, q in things.items(): m = Model(); m.add(*flat(q)); m.build(4000); g.add(n, m)
    m = Model(); m.add(*flat(wheel())); m.build(4000); phi = lambda p: np.degrees(np.arctan2(p[:, 1], R0-p[:, 2])) % 360; a, b = phi(m.P.mean(1)), phi(m.L.mean(1)); cut = [0, 11, 19, 29, 43, 57, 80, 110, 150, 200, 250, 295, 325, 338, 360]
    for i, (u, v) in enumerate(zip(cut[:-1], cut[1:])): g.add('wheel%d' % i, m, (a >= u) & (a < v), (b >= u) & (b < v))
    g.save(out+'/far.glb')
