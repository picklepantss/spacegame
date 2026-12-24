"""Signed distance modelling for organic shapes: one seamless skin per part, with exact smooth normals."""
import math
import numpy as np
from skimage.measure import marching_cubes
import fast_simplification
from kit import Soup, rotm, V
from palette import IDX

def ball(c, r): c = V(*c); return lambda p: np.linalg.norm(p-c, axis=1)-r
def ell(c, r, rot=None):
    c, r = V(*c), V(*r); R = np.eye(3) if rot is None else _R(rot)
    def f(p): q = (p-c)@R; k0 = np.linalg.norm(q/r, axis=1); k1 = np.linalg.norm(q/(r*r), axis=1); return k0*(k0-1)/np.maximum(k1, 1e-9)
    return f
def _R(rot):
    R = np.eye(3)
    for ax, d in rot: R = rotm(ax, d)@R
    return R
def cap(a, b, ra, rb=None):
    a, b = V(*a), V(*b); rb = ra if rb is None else rb; ab = b-a; L = ab@ab
    def f(p): t = np.clip((p-a)@ab/L, 0, 1); return np.linalg.norm(p-a-t[:, None]*ab, axis=1)-(ra+(rb-ra)*t)
    return f
def chain(pts, rs, k=.02): return U(k, *[cap(pts[i], pts[i+1], rs[i], rs[i+1]) for i in range(len(pts)-1)])
def rbox(c, h, r, rot=None):
    c, h = V(*c), V(*h)-r; R = np.eye(3) if rot is None else _R(rot)
    def f(p): q = np.abs((p-c)@R)-h; return np.linalg.norm(np.maximum(q, 0), axis=1)+np.minimum(q.max(1), 0)-r
    return f
def cone(c, r0, r1, h, rd=.01):
    """vertical truncated cone from c up to c+h, elliptical radii (x,y) at both ends"""
    c = V(*c); r0, r1 = V(*r0), V(*r1)
    def f(p):
        q = p-c; t = np.clip(q[:, 2]/h, 0, 1); r = r0+(r1-r0)*t[:, None]; k = np.linalg.norm(q[:, :2]/r, axis=1); d = (k-1)*r.min(1); dz = np.maximum(-q[:, 2], q[:, 2]-h)
        return np.where((d > 0) & (dz > 0), np.hypot(d, dz), np.maximum(d, dz))-rd
    return f
def tor(c, R, r, rot=None, sq=1.):
    c = V(*c); M = np.eye(3) if rot is None else _R(rot)
    def f(p): q = (p-c)@M; return np.hypot(np.hypot(q[:, 0], q[:, 1])-R, q[:, 2]/sq)-r
    return f
def smin(a, b, k): h = np.maximum(k-np.abs(a-b), 0)/k; return np.minimum(a, b)-h*h*h*k/6
def U(k, *fs):
    def f(p):
        d = fs[0](p)
        for g in fs[1:]: d = smin(d, g(p), k) if k else np.minimum(d, g(p))
        return d
    return f
def S(k, a, b): return lambda p: -smin(-a(p), b(p), k) if k else np.maximum(a(p), -b(p))
def I(k, a, b): return lambda p: -smin(-a(p), -b(p), k) if k else np.maximum(a(p), b(p))
def mir(f): return lambda p: f(np.column_stack([np.abs(p[:, 0]), p[:, 1:]]))
def off(f, d): return lambda p: f(p)-d
def shell_cut(axis, v, sign=1):
    n = V(*axis); return lambda p: sign*(p@n-v)

def grad(f, p, e=2e-3):
    g = np.stack([f(p+V(*(e if i == j else 0 for j in range(3))))-f(p-V(*(e if i == j else 0 for j in range(3)))) for i in range(3)], 1)
    return g/np.maximum(np.linalg.norm(g, axis=1, keepdims=True), 1e-9)
def _mc(f, lo, hi, vox):
    n = np.ceil((hi-lo)/vox).astype(int)+1; ax = [lo[i]+np.arange(n[i])*vox for i in range(3)]
    G = np.stack(np.meshgrid(*ax, indexing='ij'), -1).reshape(-1, 3); d = np.concatenate([f(g) for g in np.array_split(G, max(1, len(G)//200000))]).reshape(n)
    v, t, _, _ = marching_cubes(d, 0, spacing=(vox,)*3); return v+lo, t
def _area(v, t): return np.linalg.norm(np.cross(v[t[:, 1]]-v[t[:, 0]], v[t[:, 2]]-v[t[:, 0]]), axis=1).sum()/2
def skin(f, lo, hi, vox, tris, c, fine=1.0, **k):
    """mesh an implicit surface evenly: a coarse even grid, tangential relaxation and re-projection. Even triangles keep the cel bands smooth.
    fine < 1 keeps more small detail by starting denser and collapsing edges."""
    lo, hi = V(*lo), V(*hi); v, t = _mc(f, lo, hi, vox); A = _area(v, t); cv = max(vox*.6, math.sqrt(3.1*A/tris)*fine)
    if cv > vox: v, t = _mc(f, lo-cv, hi+cv, cv)
    v, inv = np.unique(np.round(v, 6), axis=0, return_inverse=True); t = inv.reshape(-1)[t]; t = t[(t[:, 0] != t[:, 1]) & (t[:, 1] != t[:, 2]) & (t[:, 0] != t[:, 2])]
    if len(t) > tris*1.12: v, t = fast_simplification.simplify(v.astype(np.float32), t.astype(np.int32), 1-tris/len(t), agg=2); v = v.astype(float)
    from scipy.sparse import coo_matrix
    e = np.concatenate([t[:, [0, 1]], t[:, [1, 2]], t[:, [2, 0]]]); W = coo_matrix((np.ones(len(e)*2), (np.r_[e[:, 0], e[:, 1]], np.r_[e[:, 1], e[:, 0]])), shape=(len(v),)*2).tocsr(); W.data[:] = 1; deg = np.maximum(np.asarray(W.sum(1)), 1)
    for i in range(8):
        n = grad(f, v); m = W@v/deg-v; m -= n*np.einsum('ij,ij->i', m, n)[:, None]; v = v+m*.5; g = grad(f, v); v = v-g*np.clip(f(v), -cv, cv)[:, None]*.9
    P = v[t]; fn = np.cross(P[:, 1]-P[:, 0], P[:, 2]-P[:, 0]); gN = grad(f, v)
    if np.einsum('ij,ij->', fn, gN[t[:, 0]]) < 0: t = t[:, ::-1]; P = v[t]
    s = Soup(P, c, smooth=180, ink=180, **k); s.N = gN[t]; return s
def split(s, field, c_in):
    """recolour where field<0, slicing triangles so the border is a clean curve. Returns the border segments."""
    if s.N is None: from kit import shade; s.N = np.array(shade(s)[0], float)
    d = field(s.P.reshape(-1, 3)).reshape(-1, 3); P, N, C, B = [], [], [], []
    ins = d < 0; k = ins.sum(1)
    for m, col in ((k == 0, None), (k == 3, IDX[c_in])): P.append(s.P[m]); N.append(s.N[m]); C.append(s.c[m] if col is None else np.full(m.sum(), col))
    for i in np.flatnonzero((k == 1) | (k == 2)):
        lone = int(np.flatnonzero(ins[i] == (k[i] == 1))[0]); a, b, c = lone, (lone+1) % 3, (lone+2) % 3; p, n, e = s.P[i], s.N[i], d[i]
        tb, tc = e[a]/(e[a]-e[b]), e[a]/(e[a]-e[c]); ab, ac = p[a]+(p[b]-p[a])*tb, p[a]+(p[c]-p[a])*tc; nb, nc = n[a]+(n[b]-n[a])*tb, n[a]+(n[c]-n[a])*tc
        i1, i2 = (IDX[c_in], s.c[i]) if k[i] == 1 else (s.c[i], IDX[c_in])
        P.append(np.array([[p[a], ab, ac], [ab, p[b], p[c]], [ab, p[c], ac]])); N.append(np.array([[n[a], nb, nc], [nb, n[b], n[c]], [nb, n[c], nc]])); C.append(np.array([i1, i2, i2])); B.append((ab, ac))
    s.P, s.N, s.c = np.concatenate(P), np.concatenate(N), np.concatenate(C); s.N /= np.maximum(np.linalg.norm(s.N, axis=2, keepdims=True), 1e-9)
    return np.array(B).reshape(-1, 2, 3)
def clip(s, field, cap=None, lift=(0, 0, .02)):
    """remove everything where field<0 with an exact cut; optionally close the opening with a recessed dark cap"""
    b = split(s, field, 'screenpink'); k = s.c != IDX['screenpink']; s.P, s.N, s.c = s.P[k], s.N[k], s.c[k]
    if cap:
        for q in chainup(b):
            m = q.mean(0)+V(*lift); r = Soup(np.stack([np.broadcast_to(m, q[:-1].shape), q[:-1], q[1:]], 1), cap); fl = r.fn()[:, 2] > 0; r.P[fl] = r.P[fl][:, ::-1]
            s.P = np.concatenate([s.P, r.P]); s.N = np.concatenate([s.N, np.repeat(r.fn()[:, None], 3, 1)]); s.c = np.concatenate([s.c, r.c])
    return b
def chainup(seg, tol=4):
    """join loose border segments into polylines"""
    key = lambda p: tuple(np.round(p, tol)); adj = {}
    for a, b in seg:
        if key(a) == key(b): continue
        adj.setdefault(key(a), []).append(key(b)); adj.setdefault(key(b), []).append(key(a))
    out = []; seen = set()
    for st in sorted(adj, key=lambda k: len(adj[k])):
        if st in seen: continue
        path = [st]; seen.add(st)
        while True:
            nx = [q for q in adj[path[-1]] if q not in seen]
            if not nx: break
            path.append(nx[0]); seen.add(nx[0])
        if len(path) > 2:
            if path[0] in adj[path[-1]]: path.append(path[0])
            out.append(np.array(path))
    return out
def project(f, p, d, steps=60, far=1.):
    """march points along direction d onto the surface; nan where missed"""
    p = np.asarray(p, float).copy(); d = V(*d); d /= np.linalg.norm(d); t = np.zeros(len(p))
    for _ in range(steps): t += np.clip(f(p+t[:, None]*d), -far, far)*.8
    q = p+t[:, None]*d; q[np.abs(f(q)) > .01] = np.nan; return q
def seam(f, pts, w=.006, lift=.003, c='ink', n=None):
    """a drawn line hugging the surface of f: a thin flat strip, coloured ink"""
    pts = np.asarray(pts, float)
    for _ in range(3): pts = pts-grad(f, pts)*f(pts)[:, None]
    N = grad(f, pts); t = np.gradient(pts, axis=0); t /= np.maximum(np.linalg.norm(t, axis=1, keepdims=True), 1e-9); s = np.cross(N, t); s /= np.maximum(np.linalg.norm(s, axis=1, keepdims=True), 1e-9)
    ws = np.full(len(pts), w/2) if n is None else w/2*np.asarray(n); a, b = pts+s*ws[:, None]+N*lift, pts-s*ws[:, None]+N*lift
    P = np.concatenate([np.stack([a[:-1], b[:-1], b[1:]], 1), np.stack([a[:-1], b[1:], a[1:]], 1)]); NN = np.concatenate([np.stack([N[:-1], N[:-1], N[1:]], 1), np.stack([N[:-1], N[1:], N[1:]], 1)])
    fn = np.cross(P[:, 1]-P[:, 0], P[:, 2]-P[:, 0]); bad = np.einsum('ij,ij->i', fn, NN[:, 0]) < 0; P[bad] = P[bad][:, ::-1]
    r = Soup(P, c, smooth=180, ink=180, hull=0., line=0.); r.N = NN; r.glow = 1.; return r
