"""How this civilisation builds. Every home is made of thick chamfered shells round real rooms, clamped to a rib of the station.

A Shell is a convex plan with its corners cut off, extruded through a chamfered profile and hollowed out. Everything set into a wall
(windows, doors, frames, shutters) is drawn in wall coordinates: s metres along the outline, z metres up, off metres out from the face.
So a window can run round a corner, and what you see through it is the room that is actually there.
"""
from arch import *
from kit import _quads as _q, ball as gball
from shapely.geometry import Polygon, Point, LineString, box as sbox

T_ = .34                    # wall thickness
def plan(cs, ch=.9):
    """corners (x, y[, chamfer]) counter-clockwise from front left -> outline with the corners taken off"""
    out = []; n = len(cs)
    for i, q in enumerate(cs):
        P, A, B = (V(*cs[j % n][:2]) for j in (i, i-1, i+1)); c = q[2] if len(q) > 2 else ch; a, b = A-P, B-P
        out += [P+a/np.linalg.norm(a)*c, P+b/np.linalg.norm(b)*c]
    return np.array(out)
def rect(x0, y0, x1, y1, ch=(.9, .9, .9, .9)): return [(x0, y0, ch[0]), (x1, y0, ch[1]), (x1, y1, ch[2]), (x0, y1, ch[3])]
def normals(p): e = np.roll(p, -1, 0)-p; e = e/np.maximum(np.linalg.norm(e, axis=1, keepdims=True), 1e-9); return e, np.stack([e[:, 1], -e[:, 0]], 1)
def mitre(p): _, n = normals(p); m = np.roll(n, 1, 0); return (n+m)/np.maximum(1+(n*m).sum(1, keepdims=True), .3)
def offs(p, d): return p+mitre(p)*d
def crect(s0, s1, z0, z1, ch=.4):
    """a rectangle with its corners cut off, in wall coordinates; ch: one size, or (bottom, top)"""
    a, b = ch if isinstance(ch, tuple) else (ch, ch); q = [(s0, z0+a), (s0+a, z0), (s1-a, z0), (s1, z0+a), (s1, z1-b), (s1-b, z1), (s0+b, z1), (s0, z1-b)]; o = []
    for v in q:
        if not o or abs(v[0]-o[-1][0])+abs(v[1]-o[-1][1]) > 1e-6: o.append(v)
    return np.array(o, float)

class Shell:
    def __init__(s, W, F, cs, z, H, c=('hulldk', 'hull', 'hulllt'), prof=None, lean=0., t=T_, fl=.06, cl=.30, ch=.9, inside=('floorin', 'wallin', 'ceilin'), hollow=True, bat=0.):
        s.bat = bat; s.W, s.F, s.z, s.H, s.t, s.lean, s.c, s.ins = W, F, z, H, t, lean, c, inside; s.p = plan([(*q[:2], max(q[2], .52)) if len(q) > 2 and hollow else q for q in cs], ch); s.e, s.n = normals(s.p); s.mi = mitre(s.p); s.L = np.linalg.norm(np.roll(s.p, -1, 0)-s.p, axis=1); s.S = np.r_[0, np.cumsum(s.L)]; s.Lt = s.S[-1]
        s.prof = prof or [(0, -.34), (.34, 0), (H-.62, 0), (H-.12, -.46), (H, -.78)]; s.fl, s.cl = fl, cl; s.cuts = []; s.gaps = []; s.hollow = hollow; s.y0, s.y1 = s.p[:, 1].min(), s.p[:, 1].max(); s.mc, s.mh = (s.p.max(0)+s.p.min(0))/2, np.ptp(s.p, axis=0)/2
    def warp(s, P):
        P = np.array(P, float)
        if s.bat: P[:, :2] -= np.clip((P[:, :2]-s.mc)/s.mh, -1.15, 1.15)*(s.bat*np.clip(P[:, 2:3], 0, None))       # battered: thick at the foot, like anything that means to stay
        P[:, 1] -= s.lean*np.clip(P[:, 2], 0, None)*(s.y1-P[:, 1])/(s.y1-s.y0); P[:, 2] += s.z; return P
    def inset(s, z): return np.interp(z, [a for a, _ in s.prof], [b for _, b in s.prof])
    def m(s, Q):
        Q = np.asarray(Q, float).reshape(-1, 3); t = Q[:, 0] % s.Lt; k = np.clip(np.searchsorted(s.S, t+1e-5, 'right')-1, 0, len(s.p)-1); d = t-s.S[k]; N = np.where((np.abs(d) < 2e-5)[:, None], s.mi[k], s.n[k]); xy = s.p[k]+s.e[k]*d[:, None]+N*Q[:, 2:3]; return s.warp(np.column_stack([xy, Q[:, 1]]))
    def on(s, k, u=.5):
        """s of a point on edge k; u is metres from its left end, or from its right end if negative"""
        return s.S[k]+(u if u >= 0 else s.L[k]+u)
    def mid(s, k): return s.S[k]+s.L[k]/2
    def kinks(s, a, b): return sorted(x for m in (-1, 0, 1) for x in s.S[:-1]+m*s.Lt if a+1e-4 < x < b-1e-4)
    def rings(s, P, gs):
        """an outline grown by several amounts. Every copy gets a point wherever any of them turns a corner of the building, so that whatever is made of them closes"""
        P = np.asarray(P, float); G = [s.grow(P, g) for g in gs]; n = len(P); O = [[] for _ in gs]; f = lambda q, i: (q[i], q[(i+1) % n])
        for i in range(n):
            t = sorted({(k-a[0])/(b[0]-a[0]) for a, b in (f(q, i) for q in G) for k in s.kinks(min(a[0], b[0]), max(a[0], b[0]))}); t = [x for h, x in enumerate(t) if h == 0 or x-t[h-1] > 1e-6]
            for q, o in zip(G, O): a, b = f(q, i); o.append(a); o += [a+(b-a)*x for x in t]
        return [np.array(o) for o in O], s.kinks(min(q[:, 0].min() for q in G), max(q[:, 0].max() for q in G))
    def fan(s, P, off, K, flip=False):
        E = [P[:, 0].min()-1, *K, P[:, 0].max()+1]; T = []
        for a, b in zip(E[:-1], E[1:]):
            q = P[(P[:, 0] > a-1e-6) & (P[:, 0] < b+1e-6)]
            for i in range(1, len(q)-1): T.append([q[0], q[i+1], q[i]] if flip else [q[0], q[i], q[i+1]])
        T = np.array(T); return s.m(np.concatenate([T, np.full((*T.shape[:2], 1), off)], 2)).reshape(-1, 3, 3)
    def grow(s, P, g): e = np.roll(P, -1, 0)-P; e /= np.maximum(np.linalg.norm(e, axis=1, keepdims=True), 1e-9); n = np.stack([e[:, 1], -e[:, 0]], 1); m = np.roll(n, 1, 0); return P+(n+m)/np.maximum(1+(n*m).sum(1, keepdims=True), .3)*g
    def solid(s, P, rings, c, caps=True, **k):
        """a plug through the wall. rings: (off, grow), innermost first"""
        G, K = s.rings(P, [g for _, g in rings]); R = [s.m(np.column_stack([g, np.full(len(g), o)])) for g, (o, _) in zip(G, rings)]; T = [_q(R)]
        if caps: T += [s.fan(G[0], rings[0][0], K, True), s.fan(G[-1], rings[-1][0], K)]
        return Soup(np.concatenate(T), c, **k)
    def frame(s, P, o0, o1, wide, c, grow=0., **k):
        """a rim round an opening: from o0 (inner face) to o1 (outer face)"""
        (A, B), K = s.rings(P, (grow, grow-wide)); f = lambda q, o: s.m(np.column_stack([q, np.full(len(q), o)])); return Soup(_q([f(B, o0), f(A, o0), f(A, o1), f(B, o1), f(B, o0)]), c, **{'smooth': 20, 'ink': 34, **k})
    def trim(s, P, c='gasket', g=.15, w=.26, d=.13, b=.05, **k):
        """a thick band round an opening, standing proud of the wall. It's what you see of a window from the far end of the street"""
        (A, B, C, D), K = s.rings(P, (g, g+w, g+w-b, g+b*.5)); f = lambda q, o: s.m(np.column_stack([q, np.full(len(q), o)])); return Soup(_q([f(A, -.10), f(B, -.10), f(B, d-b), f(C, d), f(D, d), f(A, d-b*.5), f(A, -.10)]), c, **{'smooth': 20, 'ink': 34, **k})
    def sheet(s, P, off, c, grow=0., back=False, **k): (P,), K = s.rings(P, (grow,)); return Soup(s.fan(P, off, K, back), c, **{'ink': 180, 'hull': 0, 'line': 0, **k})
    # ---------------------------------------------------------------- what goes in a wall
    def window(s, s0, s1, z0, z1, ch=.4, kind=0, deep=.15, rim='gasket', sill=True, open_=None, wide=.10, trim=None, edge=None, splay=None):
        """a recessed picture window. kind: 0 glass that fogs over for privacy, 1 an iris, 2 slats. Returns its number"""
        W, F = s.W, s.F; P = crect(s0, s1, z0, z1, ch); d = deep; trim = (kind != 5 and s1-s0 > .85 and z1-z0 > .75) if trim is None else trim; s.cuts.append(s.solid(P, [(-s.t-.6, 0), (-d, 0), (-.0, d*.95), (.45, d*.95+.45*.95)], splay or ('edgedk' if trim else 'hulllt'))); W.add(F, s.frame(P, -s.t-.02, -d+.05, wide, rim, .03))
        (G,), K = s.rings(P, (-wide+.05,)); T = s.fan(G, -d-.08, K).reshape(-1, 3); c, h = G.mean(0), np.ptp(G, axis=0)/2; c = (G.max(0)+G.min(0))/2; Q = s.uvof(G, K); i = W.nwin; W.nwin += 1
        if trim: big = min((s1-s0)*(z1-z0)/4., 1.); W.add(F, s.trim(P, edge or {'gasket': 'edge'}.get(rim, rim), d*.95, .17+.11*big, .10+.04*big))
        W.panes.append((F(T).reshape(-1, 3, 3), Q-c, i, h, kind)); return i
    def uvof(s, P, K):
        E = [P[:, 0].min()-1, *K, P[:, 0].max()+1]; T = []
        for a, b in zip(E[:-1], E[1:]):
            q = P[(P[:, 0] > a-1e-6) & (P[:, 0] < b+1e-6)]; T += [[q[0], q[i], q[i+1]] for i in range(1, len(q)-1)]
        return np.array(T)
    def gap(s, s0, s1, z1=2.6): s.gaps.append((s0, s1, z1)); return s
    def roof(s, d=.5, lo=.32): s.W.col(s.F, s.warpxy(offs(s.p, -d), s.H), s.z+s.H-lo, s.z+s.H, 'roof')
    def seams(s, *at_, z=(None, None), w=.75):
        """joints between shell plates: s positions"""
        zs = [a for a, _ in s.prof if (z[0] is None or a >= z[0]) and (z[1] is None or a <= z[1])]
        for q in at_: s.W.line(s.F, s.m([(q, a, s.inset(a)+.005) for a in zs]), w)
    def frm(s, q, z=0., off=0.):
        """an ordinary frame on the wall, front facing out"""
        P = s.m([(q, z, off)])[0]; t = q % s.Lt; k = min(int(np.searchsorted(s.S, t+1e-5, 'right'))-1, len(s.p)-1); return s.F.sub(P[0], P[1], math.degrees(math.atan2(s.n[k][0], -s.n[k][1])), P[2])
    # ---------------------------------------------------------------- raising it
    def cavity(s, g=0.):
        """the room itself; a little bigger when it is taken out of a neighbour, so no two walls share a plane"""
        q = offs(s.p, -s.t+g); zs = [(s.fl-g, 0), (s.H-s.cl-.35, 0), (s.H-s.cl+g, -.35)]; C = loft([s.warp(ring(offs(q, d), z)) for z, d in zs], [s.ins[1]]*2, smooth=14, ink=40); n = C.fn()[:, 2]; C.paint(s.ins[0], n < -.9); C.paint(s.ins[2], n > .9); return C
    def body(s):
        n = len(s.prof); cols = [s.c[0]]+[s.c[1]]*(n-3)+[s.c[2]] if n > 3 else [s.c[1]]*(n-1); return loft([s.warp(ring(offs(s.p, d), z)) for z, d in s.prof], cols, smooth=16, ink=22)
    def raise_(s, *more):
        """more: extra cutters shared with the neighbours (doorways, stair wells), in the house frame"""
        b = s.body()
        b = carve(b, *([s.cavity()] if s.hollow else []), *s.cuts, *more); s.shell = b; s.W.add(s.F, b); return s
    # ---------------------------------------------------------------- solid things
    def col(s, top=True, tag='wall'):
        """nobody has to go inside: one block"""
        W, F, p = s.W, s.F, s.warpxy(s.p); W.col(F, p, s.z+.1 if s.z > 1 else 0, s.z+s.H-.35, tag)
        if top: W.col(F, s.warpxy(offs(s.p, -.72)), s.z+s.H-.6, s.z+s.H, tag)
    def warpxy(s, p, z=1.4): return s.warp(ring(p, z))[:, :2]
    def walls(s, lo=None, hi=None, tag='wall'):
        """walls you can be on either side of, with the gaps left open"""
        W, F = s.W, s.F; o, q = s.warpxy(offs(s.p, .02)), s.warpxy(offs(s.p, -s.t)); z0, z1 = s.z if lo is None else lo, s.z+s.H-.3 if hi is None else hi; n = len(o)
        for k in range(n):
            j = (k+1) % n; cu = sorted([(max(a-s.S[k]-m*s.Lt, 0), min(b-s.S[k]-m*s.Lt, s.L[k]), h) for a, b, h in s.gaps for m in (-1, 0, 1) if a-m*s.Lt < s.S[k+1]-1e-3 and b-m*s.Lt > s.S[k]+1e-3]); at_ = lambda A, t, k=k, j=j: A[k]+(A[j]-A[k])*t/s.L[k]; u = 0.
            for a, b, h in cu+[(s.L[k], s.L[k], 0)]:
                if a-u > .02: W.col(F, [at_(o, u), at_(o, a), at_(q, a), at_(q, u)], z0, z1, tag)
                if h: W.col(F, [at_(o, a), at_(o, b), at_(q, b), at_(q, a)], s.z+h, z1, tag)
                u = b

def leaves(w, h, col, name, W, G, glass=False, y=(.13, .21), lock=False):
    """two halves of an automatic door; G on the floor in the doorway, front facing out"""
    L = np.array([(-w/2+.05, .32), (-w/2+.35, .02), (0, .02), (0, h-.05), (-w/2+.47, h-.05), (-w/2+.05, h-.47)]); a, b = y
    for sx, n in ((-1, 'L'), (1, 'R')):
        l = L if sx < 0 else (L*V(-1, 1))[::-1]; m = l.mean(0); i = (l-m)*V(.62, .74)+m
        fr = [bevel(front(l, a, b, col, ink=40), .012), front(i, a-.015, a+.01, col, ink=30, hull=0), front(i, b-.01, b+.015, col, ink=30, hull=0)] if not glass else [frame2(l, (l-m)*V(.74, .84)+m, a, b, col, back=True, ink=34)]
        fr += [box(.045, .05, min(.62, h*.3), 'gasketdk').move(sx*.085, y_, h*.37) for y_ in (a-.01, b+.01)]; W.node(name+n, G, fr, pivot=(0, (a+b)/2, 0))
        if glass: W.glass.append((G, panel((l-m)*V(.76, .86)+m, 0, 'window'), name+n))
    W.anchor('auto_'+name, G, (0, (a+b)/2, 0), w=w, **({'lock': 1} if lock else {}))
def door(sh, q, w=1.9, h=2.5, col='coral', name=None, z=None, plates=True, rim='gasket', glass=False, lock=False, y=(.13, .21), reveal='hulllt'):
    """an automatic front door: two leaves that slide into the thickness of the wall. Returns its frame (front facing out, on the floor)"""
    W, F = sh.W, sh.F; z = sh.fl if z is None else z; P = crect(q-w/2, q+w/2, z, z+h, (.34, .46)); sh.cuts.append(sh.solid(P, [(-sh.t-.6, 0), (-.12, 0), (.45, .54)], reveal)); W.add(F, sh.frame(P, -sh.t-.03, -.02, .11, rim, .035), *([sh.trim(crect(q-w/2, q+w/2, z-.7, z+h, (.01, .46)), {'gasket': 'edge'}.get(rim, rim), .11, .30, .17, .06)] if plates else ())); sh.gap(q-w/2+.08, q+w/2-.08, z+h); G = sh.frm(q, z); name and leaves(w, h, col, name, W, G, glass, y, lock=lock)
    if plates:                                            # touch plates: the only orange that means anything
        for sx in (-1, 1): W.add(G.sub(sx*(w/2+.26), -.13, 0, 1.18-z), bevel(box(.17, .10, .50, 'ribdk'), .035).move(0, -.02, -.25), bevel(box(.10, .10, .30, 'clamp'), .03).move(0, -.055, -.15))
    return G
# ------------------------------------------------------------------ inside
def octway(w, h): return np.array([(-w/2, 0), (w/2, 0), (w/2, h-.30), (w/2-.30, h), (-w/2+.30, h), (-w/2, h-.30)])
class Way:
    """a doorway between rooms. yaw 0: you walk through it along y"""
    def __init__(s, x, y, w=1.25, h=2.3, z=0., yaw=0, d=.5, rim='gasketdk'): s.x, s.y, s.w, s.h, s.z, s.yaw, s.d, s.rim = x, y, w, h, z, yaw, d, rim
    def cutter(s): return front(octway(s.w, s.h), -s.d, s.d, 'trimin').rot('z', s.yaw).move(s.x, s.y, s.z)
    def line(s, W, F, th): i = octway(s.w-.05, s.h-.025); i[:2, 1] = .022; W.add(F.sub(s.x, s.y, s.yaw, s.z), frame2(octway(s.w+.2, s.h+.1), i, -th/2, th/2, s.rim, back=True, ink=34))   # with a sill you can see, a finger proud of the boards
    def through(s, *shells):
        """leave a gap in the solid walls of these shells"""
        for q in shells:
            e = [np.clip((V(s.x, s.y)-q.p[k])@q.e[k], 0, q.L[k]) for k in range(len(q.p))]; k = min(range(len(q.p)), key=lambda k: np.linalg.norm(q.p[k]+q.e[k]*e[k]-V(s.x, s.y))); t = q.S[k]+e[k]; q.gap(t-s.w/2, t+s.w/2, s.z+s.h-q.z)
def partition(W, F, x0, y0, x1, y1, z0, z1, ways=(), c='wallin', th=.16):
    """an inside wall from (x0, y0) to (x1, y1)"""
    a, b = V(x0, y0), V(x1, y1); L = np.linalg.norm(b-a); d = (b-a)/L; yaw = math.degrees(math.atan2(d[1], d[0])); G = F.sub(x0, y0, yaw); q = box(L, th, z1-z0, c, ink=40).move(L/2, 0, z0); T = sorted(((V(w.x, w.y)-a)@d, w) for w in ways)
    if T: q = cut(q, *[(front(w.out(), -1, 1, c) if hasattr(w, 'out') else front(octway(w.w, w.h), -1, 1, 'trimin')).move(t, 0, w.z) for t, w in T])
    W.add(G, q); u = 0.
    for t, w in T: w.line(W, F, th+.10); W.cbox(G, (u+t-w.w/2)/2, 0, t-w.w/2-u, th, z0, z1, 'wall'); W.cbox(G, t, 0, w.w, th, w.z+w.h, z1, 'wall'); u = t+w.w/2
    W.cbox(G, (u+L)/2, 0, L-u, th, z0, z1, 'wall')
# ------------------------------------------------------------------ outside
def soffit(W, F, x, y, z, r=.20, k=1.): W.add(F, cyl(r+.05, .05, 'hulldk', 14).move(x, y, z-.03), cyl(r, .03, 'lampglow', 14, glow=1).move(x, y, z-.05).set(line=0)); W.lamp(F, (x, y, z-.35), 4.6, .8*k); W.glowat(F, (x, y, z-.12), .55)
def into(W, F, x, y, z):
    """the nearest point of the dome's own frame, so a rib ends in something"""
    D = W.dome; p = F.pt(x, y, z); u = p[:2]-V(*D.c); a = math.atan2(u[1]/D.r[1], u[0]/D.r[0]); e = math.asin(min(p[2]/D.h, .95)); q = D.p(a, e, .3); return [tuple((q-F.pt(0, 0, 0))@F.R), tuple((D.p(a, e+.05, 1.2)-F.pt(0, 0, 0))@F.R)]
def rib(W, F, P, w=1.5, d=1.0, c='rib', up=(1, 0, 0), step=1.5, flare=1.):
    """a piece of the station that happens to run past the house. P: its centre line in the house frame"""
    b = .22; sec = np.array([(-w/2+b, -d/2), (w/2-b, -d/2), (w/2, -d/2+b), (w/2, d/2-b), (w/2-b, d/2), (-w/2+b, d/2), (-w/2, d/2-b), (-w/2, -d/2+b)]); P = np.asarray(P, float); L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; ks = 1+(flare-1)*np.clip(1-L/4.5, 0, 1)**1.6; W.add(F, sweep(P, sec, c, up=up, smooth=26, ink=34, scale=ks))
    at_ = lambda s: V(*[np.interp(s, L, P[:, j]) for j in range(3)])
    def fr(s):
        t = at_(s+.05)-at_(s-.05); t /= np.linalg.norm(t); u = V(*up); a = np.cross(t, u); a /= np.linalg.norm(a); return a, np.cross(a, t)
    for s in np.arange(step*.6, L[-1], step): a, u = fr(s); k = 1.004*np.interp(s, L, ks); W.line(F, [at_(s)+a*q[0]*k+u*q[1]*k for q in sec], .8, True)
    return at_, fr, L[-1]
def ribcol(W, F, R, r, top=6.):
    """solid where somebody might walk into it"""
    for a, b in zip(R[:-1], R[1:]):
        lo, hi = min(a[2], b[2])-.6, max(a[2], b[2])+.6
        if lo < top and hi > 0: d = V(b[0]-a[0], b[1]-a[1]); d /= max(np.linalg.norm(d), 1e-6); n = V(-d[1], d[0])*r; e = d*.35; p, q = a[:2]-e, b[:2]+e; W.col(F, [p-n, q-n, q+n, p+n], max(lo, 0), hi)
def riblight(W, F, at_, fr, S, off=.44, L=.9):
    """long warm lights let into the outside of a rib"""
    for s in S:
        a, u = fr(s); t = at_(s+.05)-at_(s-.05); t /= np.linalg.norm(t); n = u*(1 if u[2] > 0 or abs(u[2]) < .2 and u[1] < 0 else -1); c = at_(s); p = crect(-L/2, L/2, -.13, .13, .08)
        for k, z0, z1, col, gl in ((1.18, off-.02, off+.035, 'ribdk', 0), (1., off, off+.06, 'lampglow', 1)):
            r = [np.array([c+t*x*k+a*y*k+n*z for x, y in p]) for z in (z0, z1)]; W.add(F, fix_out(loft(r, col, glow=gl, ink=50, hull=.6)))
        W.glowat(F, c+n*(off+.1), .7)
def clampon(W, F, p, w=.95, d=.8, h=1.3, yaw=0):
    """what holds the house up, in the only colour the safety inspector can see"""
    G = F.sub(p[0], p[1], yaw, p[2]); W.add(G, bevel(box(w, d, h, 'clamp'), .12, 1).move(0, 0, -h/2), bevel(box(w+.14, d*.62, h*.34, 'ribdk'), .05, 1).move(0, 0, h*.08), bevel(box(w+.14, d*.62, h*.12, 'ribdk'), .03, 1).move(0, 0, -h*.34))
def receiver(W, F, name='tube', c='clamp'):
    """where the parcels land: a hatch at waist height with a tube going up"""
    W.add(F, bevel(box(.62, .34, .62, 'hulllt'), .10, 1).move(0, -.10, .72), front(crect(-.19, .19, .92, 1.16, .07), -.30, -.26, 'ribdk'), front(crect(-.15, .15, .955, 1.125, .05), -.325, -.29, c), gball(.03, 'neonteal', 7, 5, glow=1).move(.22, -.27, 1.24).set(line=0)); W.anchor(name, F, (0, -.5, 1.0))
def glasstube(W, F, P, r=.20, rings=(.0, .5, 1.), c='clamp'):
    """a clear parcel tube along points in the house frame, with orange couplings"""
    P = np.asarray(P, float); q = tube(P, r, 'glassblue', 12, smooth=80, ink=180, line=0); W.bubble.append((F, q)); L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]
    for k in rings:
        s = np.clip(k*L[-1], .08, L[-1]-.08); a = V(*[np.interp(s-.07, L, P[:, j]) for j in range(3)]); b = V(*[np.interp(s+.07, L, P[:, j]) for j in range(3)]); W.add(F, tube([a, b], r*1.28, c, 12, smooth=60, ink=40))
def terrace_rail(W, F, pts, z, h=.95, c='gasket', col=True):
    W.add(F, tube([(*p, z+h) for p in pts], .045, c, 7, smooth=60, ink=180), tube([(*p, z+h*.52) for p in pts], .025, c, 6, smooth=60, ink=180), *[cyl(.03, h, 'gasketdk', 6).move(p[0], p[1], z) for p in pts])
    if col:
        for a, b in zip(pts[:-1], pts[1:]): d = V(*b)-V(*a); d /= np.linalg.norm(d); n = V(-d[1], d[0])*.05; W.col(F, [V(*a)-n, V(*b)-n, V(*b)+n, V(*a)+n], z, z+h, 'low')
def collar(W, F, p, z0, z1, c='gasketdk', t=.2): W.add(F, plate(Polygon(p).difference(Polygon(offs(p, -t))), z0, z1, c, ink=30, bottom=True))
def lozenge(W, F, L=.9, w=.24, glow='lampglow'): p = crect(-L/2, L/2, -w/2, w/2, w*.36); W.add(F, front(p*V(1.10, 1.3), -.04, .06, 'ribdk', ink=40), front(p, -.065, -.03, glow, glow=1, ink=60, hull=.6))
def planter(W, F, pts, h=.34, kerb=.22, soil='soil', c='hulllt', r=.5):
    """a low bed with a thick pale kerb"""
    g = Polygon(plan([(*q, r) if len(q) == 2 else q for q in pts])); i = g.buffer(-kerb, join_style='mitre'); W.add(F, bevel(plate(g.difference(i), 0, h, c, ink=34, bottom=True), .035), plate(i, 0, h-.08, soil, ink=60)); o = np.array(g.exterior.coords)[:-1]; W.col(F, o if Polygon(o).exterior.is_ccw else o[::-1], 0, h, 'low'); return i
def bollard(W, F, h=.86): W.add(F, cyl(.17, h-.36, 'rib', 12, bev=.02), cyl(.155, .24, 'lampglow', 12, glow=1).move(0, 0, h-.36), lathe([(.175, h-.12), (.185, h-.08), (.17, h), (.10, h+.05)], 'rib', 12, smooth=40), box(.36, .36, .05, 'curb')); W.ccyl(F, 0, 0, .18, 0, h, 'low'); W.lamp(F, (0, 0, h-.24), 3.2, .55); W.glowat(F, (0, 0, h-.24), .8)
def vent(W, F, w=.9, h=.34, n=3, c='hulldk'): W.add(F, front(crect(-w/2, w/2, 0, h, .08), -.03, .05, c, ink=34), *[box(w-.24, .02, .035, 'framedk', hull=0, line=.5).move(0, -.035, h*(i+1)/(n+1)-.02) for i in range(n)])
def hatchplate(W, F, w=.7, h=.55, c='hulllt'): W.add(F, front(crect(-w/2, w/2, 0, h, .10), -.02, .05, c, ink=34, line=.8, hull=.5), box(.18, .03, .05, 'clamp', hull=.5).move(w*.24, -.03, h*.44))
def heatpump(W, F):
    """round the back, where all homes keep the bit that hums"""
    W.add(F, bevel(box(1.3, .56, .95, 'hulldk'), .08, 1).move(0, 0, .12), box(1.1, .4, .12, 'ribdk'), frame2(at(circ(.33, 18), -.25, .60), at(circ(.27, 18), -.25, .60), -.33, -.26, 'gasket', smooth=30), front(at(circ(.28, 18), -.25, .60), -.29, -.27, 'ribdk', ink=180), *[front(np.array([(-.03, .03), (.03, .03), (.10, .25), (-.04, .25)]), -.31, -.295, 'hulllt', line=.6, hull=0).rot('y', a).move(-.25, 0, .60) for a in (0, 90, 180, 270)], *[box(.30, .02, .03, 'framedk', hull=0, line=.5).move(.38, -.285, .42+i*.10) for i in range(4)], tube([(.45, .1, 1.07), (.45, .1, 1.35), (.45, .42, 1.40)], .06, 'clamp', 8, smooth=60, ink=60)); W.cbox(F, 0, 0, 1.3, .56, 0, 1.05)
