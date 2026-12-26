"""Trivet belongs to number ten. He was built to stand under hot dishes, and he's very good at it. Between suppers he's where the coats go. Run: python art/trivet.py"""
from robots import *

COATS = ('sky', 'coral', 'sage', 'mustard', 'petal2', 'aqua', 'corallt', 'mint', 'cushion')
def hem(r, z, wob, n, k, ph, a0, a1, m):
    """one edge of something thrown over something else"""
    a = np.linspace(a0, a1, m); q = r*(1+wob*np.sin(a*n+ph)); return np.column_stack([q*np.cos(a), q*np.sin(a), z+k*np.cos(a*n+ph)])
def drape(c, a0, a1, rows, wob=.05, n=7, ph=0., out=0., m=26):
    """most of a coat, over most of a robot. rows: (radius, height), from the bottom"""
    H = len(rows)-1; R = [hem(r+out, z, wob*(1-i/H), n, .018*(1-i/H), ph, math.radians(a0), math.radians(a1), m) for i, (r, z) in enumerate(rows)]; inn = [hem(r+out-.022, z+.004, wob*(1-i/H), n, .018*(1-i/H), ph, math.radians(a0), math.radians(a1), m) for i, (r, z) in enumerate(rows[:2])][::-1]
    g = np.array(inn+R); T = []
    for i in range(len(g)-1):
        for j in range(m-1): a, b, d, e = g[i, j], g[i, j+1], g[i+1, j+1], g[i+1, j]; T += [(a, b, d), (a, d, e)]
    q = Soup(np.array(T), c, smooth=70, ink=180); k = q.cen(); return q
def sleeve(a, z, c, cuff, long=.30, out=.13, bend=0.):
    """it's got nobody in it"""
    a = math.radians(a); u = V(math.cos(a), math.sin(a), 0); s = V(-u[1], u[0], 0); P = crom([u*.20+V(0, 0, z+.05), u*(.20+out)+V(0, 0, z), u*(.21+out)+s*bend*.5+V(0, 0, z-long*.55), u*(.17+out)+s*bend+V(0, 0, z-long)], 4); d = P[-1]-P[-2]; d /= np.linalg.norm(d)
    return [tube(P, .058, c, 10, smooth=70, ink=180, rs=np.linspace(.066, .052, len(P))), tube([P[-1]-d*.030, P[-1]+d*.012], .062, cuff, 10, smooth=50, ink=90), tube([P[-1]+d*.006, P[-1]+d*.016], .046, 'seal', 10, hull=0)]
def trivet():
    C = Char('trivet'); C.bone('trunk', None, (0, 0, .10)).bone('sock', 'trunk', (0, -.33, .40)).bone('eye', 'sock', (0, -.352, .40)).bone('pile', 'trunk', (0, 0, .42)).bone('arm', 'pile', (.03, -.02, .90)).bone('hat', 'pile', (.03, -.02, .95)).bone('scarf', 'pile', (.10, .26, .62)); a = lambda w, *q: [C.add(x.set(line=0), w) for x in flat(q)]
    # him. You don't often see this much
    a('trunk', lathe([(.12, .13), (.22, .16), (.24, .24), (.235, .36), (.20, .42), (.25, .44), (.25, .47)], ['chromedk', 'mustard', 'bone', 'bone', 'chrome', 'chromedk'], 22, smooth=50, ink=180))
    for i in range(3):
        t = math.radians(-90+i*120); p = V(math.cos(t), math.sin(t), 0)*.205; a('trunk', g(.092, 'rubber', 14, 10).move(p[0], p[1], .092), *[cyl(.046, .012, 'mustard', 12).rot('y', 90).move(s*.084-.006, 0, 0).rot('z', math.degrees(t)+90).move(p[0], p[1], .092) for s in (-1, 1)])
    a('trunk', tube([(0, -.20, .36), (0, -.31, .40)], .040, 'chromedk', 9)); E_ = eyelamp(.088, 0, -.352, .40); a('sock', E_[0]); a('eye', E_[1:])
    # nine coats. The bottom ones are the big ones
    low, mid, top = [(.375, .165), (.350, .30), (.325, .45), (.24, .60)], [(.350, .44), (.335, .56), (.285, .70), (.17, .82)], [(.285, .68), (.262, .79), (.20, .90), (.05, .985)]
    a('pile', drape('sky', -72, 58, low, ph=.4), drape('coral', 46, 166, low, ph=.4, out=.020), drape('sage', 154, 252, low, ph=.4), drape('mustard', -118, 74, mid, n=6, ph=.9), drape('petal2', 64, 252, mid, n=6, ph=.9, out=.020), drape('aqua', -150, 40, top, n=5, ph=0.), drape('corallt', 30, 220, top, n=5, ph=0., out=.018))
    a('pile', g(.12, 'corallt', 14, 9).scale(1, 1, .4).move(.02, 0, .965))
    a('hat', g(1, 'mint', 16, 11, sq=(.185, .165, .115)).rot('x', 12).move(.03, -.02, .985), torus(.150, .040, 'bone', 22, 8).rot('x', 12).move(.03, -.02, .945), g(.052, 'bone', 10, 7).move(.045, .0, 1.115))        # the hat's Nan's
    a('pile', sleeve(-28, .52, 'sky', 'bone', .30, .14, .03), sleeve(100, .50, 'coral', 'corallt', .31, .14, -.04), sleeve(196, .53, 'sage', 'mustard', .30, .13, .02), sleeve(-148, .76, 'mustard', 'bone', .34, .10, -.05), sleeve(20, .80, 'aqua', 'bone', .30, .09, .05), sleeve(148, .74, 'petal2', 'bone', .33, .12, .03))
    a('pile', *[g(1, 'bone', 9, 6, sq=(.024, .012, .024)).move(.352*math.cos(math.radians(d)), .352*math.sin(math.radians(d)), z) for d, z in ((-60, .28), (-60, .38))], *[g(1, 'wood', 9, 6, sq=(.022, .012, .022)).move(.300*math.cos(math.radians(-101)), .300*math.sin(math.radians(-101)), z) for z in (.60, .68)])
    sc = crom([(.06, .16, .86), (.10, .29, .70), (.12, .37, .46), (.13, .41, .20), (.15, .50, .055), (.20, .74, .030)], 5); n = len(sc); w = .062; T = []
    for i in range(n-1):
        for s in (1, -1):
            o = V(0, .010*s, .010*s); p, q_ = sc[i]+o, sc[i+1]+o; x = V(w, 0, 0); b = [(p-x, p+x, q_+x), (p-x, q_+x, q_-x)]; T += [((t if s > 0 else t[::-1]), i) for t in b]
    q = Soup(np.array([t for t, _ in T]), 'cushion', smooth=60, ink=180); q.c[np.array([i % 4 > 1 for _, i in T])] = IDX['bone']; a('scarf', q)
    # and how he'd ring a bell, if it was lower. It comes up under the hat, which is as far as anybody's ever thought it through
    a('arm', tube([(.03, -.02, .78), (.03, -.02, 1.22)], .030, 'chromedk', 9), tube([(.03, -.02, 1.20), (.03, -.02, 1.235)], .037, 'mustard', 10), tube([(.03, -.02, 1.18), (.03, -.02, 1.54)], .020, 'chrome', 8), g(.042, 'coral', 10, 7).move(.03, -.02, 1.55)); C.meta = dict(height=1.1); return C
if __name__ == '__main__': c = trivet(); c.save((os.environ.get('OUT') or OUT)+'/trivet.glb')
