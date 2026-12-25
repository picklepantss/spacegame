"""Modelling kit: triangle soups + Blender operators (boolean, bevel), normals, ink lines, AO, GLB export.

Blender space: x right, y north (away from the opening camera), z up. Exported as glTF y-up.
"""
import json, math, struct
import bpy, bmesh
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from palette import IDX, NAMES, rgb

TAU = math.tau
def V(*a): return np.array(a, float)

# ------------------------------------------------------------------ soup
class Soup:
    """Triangles plus a palette colour each. Shading is resolved per object so neighbours never weld by accident."""
    def __init__(s, P=None, c=None, smooth=32, ink=32, sway=None, glow=0., line=1., hull=1.):
        s.P = np.zeros((0, 3, 3)) if P is None else np.asarray(P, float).reshape(-1, 3, 3)
        s.c = np.zeros(len(s.P), int) if c is None else (np.full(len(s.P), IDX[c]) if isinstance(c, str) else np.asarray(c, int))
        s.smooth, s.ink, s.sway, s.glow, s.line, s.hull = smooth, ink, sway, glow, line, hull
        s.N = None; s.win = 0; s.grp = 0
    def copy(s):
        o = Soup(s.P.copy(), s.c.copy(), s.smooth, s.ink, s.sway, s.glow, s.line, s.hull); o.N = None if s.N is None else s.N.copy(); o.win = s.win; o.grp = s.grp; return o
    def set(s, **k):
        for a, b in k.items(): setattr(s, a, b)
        return s
    def color(s, name): s.c[:] = IDX[name]; return s
    def paint(s, name, mask): s.c[mask] = IDX[name]; return s
    def cen(s): return s.P.mean(1)
    def fn(s):
        n = np.cross(s.P[:, 1]-s.P[:, 0], s.P[:, 2]-s.P[:, 0]); return n/np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-12)
    def move(s, x=0, y=0, z=0): s.P = s.P+V(x, y, z); return s
    def scale(s, x, y=None, z=None):
        k = V(x, x if y is None else y, x if z is None else z); s.P = s.P*k
        if np.prod(k) < 0: s.P = s.P[:, ::-1]
        return s
    def rot(s, axis, deg, about=(0, 0, 0)):
        R = rotm(axis, deg); s.P = (s.P-V(*about))@R.T+V(*about)
        if s.N is not None: s.N = s.N@R.T
        return s
    def map(s, f): s.P = f(s.P.reshape(-1, 3)).reshape(-1, 3, 3); return s
    def flip(s): s.P = s.P[:, ::-1]; return s
    def __add__(s, o):
        r = s.copy(); r.P = np.concatenate([s.P, o.P]); r.c = np.concatenate([s.c, o.c]); return r

def rotm(axis, deg):
    a = math.radians(deg); c, s = math.cos(a), math.sin(a)
    return np.array({'x': [[1, 0, 0], [0, c, -s], [0, s, c]], 'y': [[c, 0, s], [0, 1, 0], [-s, 0, c]], 'z': [[c, -s, 0], [s, c, 0], [0, 0, 1]]}[axis])

# ------------------------------------------------------------------ blender bridge
def to_obj(s, name='tmp', used=None):
    v, inv = np.unique(np.round(s.P.reshape(-1, 3), 5), axis=0, return_inverse=True)
    f = inv.reshape(-1, 3); ok = (f[:, 0] != f[:, 1]) & (f[:, 1] != f[:, 2]) & (f[:, 0] != f[:, 2])
    me = bpy.data.meshes.new(name); me.from_pydata(v.tolist(), [], f[ok].tolist())
    used = np.unique(s.c) if used is None else used
    lut = {u: i for i, u in enumerate(used)}
    for u in used: me.materials.append(mat(u))
    me.polygons.foreach_set('material_index', np.array([lut[x] for x in s.c[ok]], np.int32)); me.update()
    ob = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(ob); return ob
def mat(i):
    n = f'c{i}'; return bpy.data.materials.get(n) or bpy.data.materials.new(n)
def from_obj(ob, like=None):
    dg = bpy.context.evaluated_depsgraph_get(); ev = ob.evaluated_get(dg); me = ev.to_mesh(); me.calc_loop_triangles()
    v = np.empty(len(me.vertices)*3); me.vertices.foreach_get('co', v); v = v.reshape(-1, 3)
    t = np.empty(len(me.loop_triangles)*3, np.int32); me.loop_triangles.foreach_get('vertices', t)
    m = np.empty(len(me.loop_triangles), np.int32); me.loop_triangles.foreach_get('material_index', m)
    ids = np.array([int(x.name[1:]) if x else 0 for x in me.materials]+[0]); r = Soup(v[t.reshape(-1, 3)], ids[m])
    ev.to_mesh_clear()
    if like: r.set(smooth=like.smooth, ink=like.ink, sway=like.sway, glow=like.glow, line=like.line, hull=like.hull)
    me2 = ob.data; bpy.data.objects.remove(ob); bpy.data.meshes.remove(me2); return r
def bevel(s, w, seg=1, ang=30, **k):
    s.set(**k)
    ob = to_obj(s); bpy.context.view_layer.update()
    m0 = ob.modifiers.new('d', 'DECIMATE'); m0.decimate_type = 'DISSOLVE'; m0.angle_limit = math.radians(1); m0.delimit = {'MATERIAL'}
    m = ob.modifiers.new('b', 'BEVEL'); m.width = w; m.segments = seg; m.limit_method = 'ANGLE'; m.angle_limit = math.radians(ang); m.use_clamp_overlap = True
    return from_obj(ob, s)
def cut(s, *cutters):
    ob = to_obj(s); cs = []
    for c in cutters:
        co = to_obj(c, 'cut'); cs.append(co); m = ob.modifiers.new('x', 'BOOLEAN'); m.operation = 'DIFFERENCE'; m.object = co; m.solver = 'EXACT'; m.material_mode = 'TRANSFER'
    bpy.context.view_layer.update(); r = from_obj(ob, s)
    for c in cs: me = c.data; bpy.data.objects.remove(c); bpy.data.meshes.remove(me)
    return mend(r)
def volume(s): return float(np.einsum('ij,ij->i', s.P[:, 0], np.cross(s.P[:, 1], s.P[:, 2])).sum()/6)
def wound(P, q):
    """how many times a surface goes round each point: 1 inside, 0 out"""
    a, b, c = (P[None, :, i]-q[:, None] for i in range(3)); la, lb, lc = (np.linalg.norm(x, axis=2) for x in (a, b, c)); return np.arctan2(np.einsum('ijk,ijk->ij', a, np.cross(b, c)), la*lb*lc+(a*b).sum(2)*lc+(b*c).sum(2)*la+(c*a).sum(2)*lb).sum(1)/TAU
def carve(s, *cutters):
    """cut many holes in one body, checking each: the volume that goes must be the volume that was there"""
    v = volume(s); lo, hi = s.P.reshape(-1, 3).min(0), s.P.reshape(-1, 3).max(0)
    for c in cutters:
        a, b = c.P.reshape(-1, 3).min(0), c.P.reshape(-1, 3).max(0)
        if (a > hi).any() or (b < lo).any(): continue
        room = min(np.prod(np.minimum(b, hi)-np.maximum(a, lo)), volume(c))+.05; best = None; q = np.random.default_rng(5).uniform(np.maximum(a, lo), np.minimum(b, hi), (150, 3)); q = q[(wound(c.P, q) > .5)]; q = q[wound(s.P, q) > .5][:40] if len(q) else q # some of what has to go
        for solver, j in (('MANIFOLD', 0), ('EXACT', 0), ('MANIFOLD', 3e-4), ('EXACT', 7e-4), ('EXACT', 2e-3)):
            us = np.unique(np.r_[s.c, c.c]); ob = to_obj(s, used=us); co = to_obj(c.copy().move(j, -j*.7, j*.4), 'cut', us); m = ob.modifiers.new('x', 'BOOLEAN'); m.operation = 'DIFFERENCE'; m.object = co; m.solver = solver
            bpy.context.view_layer.update(); r = from_obj(ob, s); me = co.data; bpy.data.objects.remove(co); bpy.data.meshes.remove(me); w = volume(r)
            if len(r.P) and v-room <= w <= v+.02:
                left = (wound(r.P, q) > .5).mean() if len(q) else 0.
                if best is None or left < best[2]: best = (r, w, left)
                if left < .04: break
        if best is None: print('  carve: gave up on a cutter', round(v, 2), round(w, 2), round(room, 2)); continue
        if best[2] >= .04: print('  carve: only got some of it out', round(best[2], 2), 'at', np.round((a+b)/2, 1))
        s, v = best[:2]
    ob = to_obj(s); bpy.context.view_layer.update(); m = ob.modifiers.new('d', 'DECIMATE'); m.decimate_type = 'DISSOLVE'; m.angle_limit = math.radians(.6); m.delimit = {'MATERIAL'}; r = from_obj(ob, s)
    return mend(r if abs(volume(r)-v) < .05 else s)
def mend(s, eps=.004):
    """remove slivers without opening cracks: hand the sliver's apex to the triangle across its longest edge"""
    for _ in range(10):
        P = s.P; f = weld(P); same = (f[:, 0] == f[:, 1]) | (f[:, 1] == f[:, 2]) | (f[:, 0] == f[:, 2]); le = np.linalg.norm(P[:, [1, 2, 0]]-P, axis=2); alt = np.linalg.norm(np.cross(P[:, 1]-P[:, 0], P[:, 2]-P[:, 0]), axis=1)/np.maximum(le.max(1), 1e-9); thin = (alt < eps) & ~same; dead = same.copy(); used = same.copy(); em = {}; aP = []; aC = []
        for i in np.flatnonzero(~same):
            for k in range(3): em.setdefault(tuple(sorted((f[i, k], f[i, (k+1) % 3]))), []).append((i, k))
        for t in np.flatnonzero(thin):
            if used[t]: continue
            k = le[t].argmax(); c = P[t, (k+2) % 3]; nb = [(i, j) for i, j in em[tuple(sorted((f[t, k], f[t, (k+1) % 3])))] if i != t and not used[i]]
            if len(nb) != 1: continue
            i, j = nb[0]; a, b, d = P[i, j], P[i, (j+1) % 3], P[i, (j+2) % 3]; used[t] = used[i] = dead[t] = dead[i] = True; aP += [[a, c, d], [c, b, d]]; aC += [s.c[i], s.c[i]]
        if not dead.any(): break
        s.P = np.concatenate([P[~dead], np.array(aP).reshape(-1, 3, 3)]); s.c = np.concatenate([s.c[~dead], np.array(aC, s.c.dtype).reshape(-1)])
        if not aP: break
    return s

# ------------------------------------------------------------------ primitives
def _quads(rows, close=True):
    """rows: (k,n,3) rings; returns side triangles, outward for counter-clockwise rings going up."""
    rows = np.asarray(rows, float); k, n = rows.shape[:2]; T = []
    a = rows[:-1]; b = rows[1:]; j = np.arange(n if close else n-1); j2 = (j+1) % n
    A, B, C, D = a[:, j], a[:, j2], b[:, j2], b[:, j]
    return np.concatenate([np.stack([A, B, C], 2).reshape(-1, 3, 3), np.stack([A, C, D], 2).reshape(-1, 3, 3)])
def _cap(ring, up=True):
    c = ring.mean(0); r2 = np.roll(ring, -1, 0); t = np.stack([np.broadcast_to(c, ring.shape), ring, r2], 1)
    return t if up else t[:, ::-1]
def loft(rings, c, caps=(True, True), **k):
    """rings: list of (n,3). c: one colour or one per span (span colours; caps take the end spans')."""
    R = np.asarray(rings, float); n = R.shape[1]; cs = [c]*(len(R)-1) if isinstance(c, str) else list(c); P = []; C = []
    for i in range(len(R)-1): q = _quads(R[i:i+2]); P.append(q); C += [IDX[cs[i]]]*len(q)
    if caps[0]: P.append(_cap(R[0], False)); C += [IDX[cs[0]]]*n
    if caps[1]: P.append(_cap(R[-1], True)); C += [IDX[cs[-1]]]*n
    return Soup(np.concatenate(P), C, **k)
def circ(r, n=12, ph=0., ry=None):
    a = np.arange(n)/n*TAU+ph; return np.stack([np.cos(a)*r, np.sin(a)*(ry or r)], 1)
def ring(p2, z): return np.column_stack([p2, np.full(len(p2), float(z))])
def cyl(r, h, c, n=12, r2=None, bev=0., ph=0., **k):
    r2 = r if r2 is None else r2
    if bev: rs = [(r-bev, 0), (r, bev), (r2, h-bev), (r2-bev, h)]
    else: rs = [(r, 0), (r2, h)]
    return loft([ring(circ(max(a, 1e-3), n, ph), z) for a, z in rs], c, **k)
def lathe(prof, c, n=16, caps=(True, True), ph=0., **k):
    return loft([ring(circ(max(r, 1e-3), n, ph), z) for r, z in prof], c, caps, **k)
def box(w, d, h, c, bev=0., seg=1, **k):
    x, y = w/2, d/2; q = np.array([[-x, -y], [x, -y], [x, y], [-x, y]]); s = loft([ring(q, 0), ring(q, h)], c, **k)
    return bevel(s, bev, seg) if bev else s
def rrect(w, d, r, seg=4, ch=False):
    """rounded rectangle ring, counter-clockwise from the front (-y) left"""
    r = min(r, w/2-1e-3, d/2-1e-3); P = []
    for cx, cy, a0 in ((-w/2+r, -d/2+r, 180), (w/2-r, -d/2+r, 270), (w/2-r, d/2-r, 0), (-w/2+r, d/2-r, 90)):
        for i in range(seg+1): a = math.radians(a0+90*i/seg); P.append((cx+r*math.cos(a), cy+r*math.sin(a)))
    return np.array(P)
def octo(w, h, ch, chb=0.):
    """door/arch outline in the xz plane as 2D points: chamfered top corners, optional chamfered foot"""
    x = w/2; p = [(-x, chb), (-x+chb, 0), (x-chb, 0), (x, chb), (x, h-ch), (x-ch, h), (-x+ch, h), (-x, h-ch)] if chb else [(-x, 0), (x, 0), (x, h-ch), (x-ch, h), (-x+ch, h), (-x, h-ch)]
    return np.array(p, float)
def front(p2, y0, y1, c, s1=1., cy=None, **k):
    """extrude an xz outline along y, from y0 (near, -y) to y1; far end scaled by s1 about its centre"""
    p2 = np.asarray(p2, float); p2 = p2 if np.sum(p2[:, 0]*np.roll(p2[:, 1], -1)-np.roll(p2[:, 0], -1)*p2[:, 1]) >= 0 else p2[::-1]; m = p2.mean(0) if cy is None else np.array([p2[:, 0].mean(), cy]); q = (p2-m)*s1+m
    a = np.column_stack([p2[:, 0], np.full(len(p2), y0), p2[:, 1]]); b = np.column_stack([q[:, 0], np.full(len(q), y1), q[:, 1]])
    return loft([b, a], c, **k)   # counter-clockwise in xz seen from -y
def ball(r, c, n=16, m=10, sq=(1, 1, 1), **k):
    rows = [ring(circ(max(r*math.sin(t), 1e-3), n), -r*math.cos(t)) for t in np.linspace(0.02, math.pi-0.02, m)]
    return loft(rows, c, **k).scale(*sq)
def torus(R, r, c, n=24, m=8, ry=None, arc=1., **k):
    A = np.linspace(0, TAU*arc, n+1); P = []
    for i in range(n):
        q = []
        for a in (A[i], A[i+1]):
            t = np.arange(m)/m*TAU; q.append(np.stack([(R+r*np.cos(t))*math.cos(a), (R+r*np.cos(t))*math.sin(a), (ry or r)*np.sin(t)], 1))
        P.append(_quads(np.array(q))[:, ::-1])
    s = Soup(np.concatenate(P), c, **k)
    return s.flip() if False else fix_out(s)
def fix_out(s):
    """flip a closed soup if its signed volume is negative"""
    v = np.einsum('ij,ij->i', s.P[:, 0], np.cross(s.P[:, 1], s.P[:, 2])).sum()
    return s.flip() if v < 0 else s
def sweep(path, sec, c, up=(0, 0, 1), caps=(True, True), closed=False, scale=None, **k):
    """sweep a 2D section (n,2: side, up) along a 3D polyline"""
    path = np.asarray(path, float); n = len(path); sec = np.asarray(sec, float); R = []
    for i in range(n):
        a = path[i-1] if i or closed else path[0]; b = path[(i+1) % n] if i < n-1 or closed else path[-1]
        t = b-a; t /= np.linalg.norm(t); u = V(*up)
        if abs(t@u) > .97: u = V(0, 1, 0) if abs(t[1]) < .9 else V(1, 0, 0)
        s = np.cross(t, u); s /= np.linalg.norm(s); u = np.cross(s, t); k_ = 1 if scale is None else scale[i]
        R.append(path[i]+np.outer(sec[:, 0]*k_, s)+np.outer(sec[:, 1]*k_, u))
    if closed: R.append(R[0]); caps = (False, False)
    return fix_out(loft(R, c, caps, **k))
def tube(path, r, c, n=8, rs=None, **k):
    """round tube with a frame carried along the path, so it never pinches or twists"""
    p = np.asarray(path, float); m = len(p); t = np.zeros_like(p); t[1:-1] = p[2:]-p[:-2]; t[0] = p[1]-p[0]; t[-1] = p[-1]-p[-2]; t /= np.maximum(np.linalg.norm(t, axis=1, keepdims=True), 1e-9)
    u = V(0, 0, 1) if abs(t[0][2]) < .9 else V(0, 1, 0); u = u-t[0]*(u@t[0]); u /= np.linalg.norm(u); sec = circ(1, n, TAU/n/2); rs = np.full(m, r) if rs is None else np.asarray(rs, float); R = []
    for i in range(m):
        if i: u = u-t[i]*(u@t[i]); u /= max(np.linalg.norm(u), 1e-9)
        R.append(p[i]+rs[i]*(np.outer(sec[:, 0], np.cross(t[i], u))+np.outer(sec[:, 1], u)))
    return fix_out(loft(R, c, **k))
def bez(p, n=12):
    p = np.asarray(p, float); t = np.linspace(0, 1, n)[:, None]
    if len(p) == 3: return (1-t)**2*p[0]+2*t*(1-t)*p[1]+t*t*p[2]
    return (1-t)**3*p[0]+3*t*(1-t)**2*p[1]+3*t*t*(1-t)*p[2]+t**3*p[3]
def crom(p, n=8, closed=False):
    """Catmull-Rom through points"""
    p = np.asarray(p, float); m = len(p); out = []
    for i in range(m if closed else m-1):
        a, b, c, d = (p[(i+j) % m] if closed else p[min(max(i+j, 0), m-1)] for j in (-1, 0, 1, 2))
        for t in np.arange(n)/n: out.append(.5*((2*b)+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3))
    if not closed: out.append(p[-1])
    return np.array(out)
def polys(g): return [p for p in (g.geoms if hasattr(g, 'geoms') else [g]) if p.geom_type == 'Polygon' and p.area > 1e-4]
def poly_tris(poly):
    """triangulate a shapely polygon/multipolygon -> (n,3,2), counter-clockwise"""
    import mapbox_earcut as ec
    T = []
    for g in polys(poly):
        rs = [np.array(g.exterior.coords)[:-1]]+[np.array(i.coords)[:-1] for i in g.interiors]
        v = np.concatenate(rs); idx = ec.triangulate_float64(v, np.cumsum([len(r) for r in rs]).astype(np.uint32)).reshape(-1, 3); T.append(v[idx])
    if not T: return np.zeros((0, 3, 2))
    t = np.concatenate(T); a = np.cross(np.c_[t[:, 1]-t[:, 0], np.zeros(len(t))], np.c_[t[:, 2]-t[:, 0], np.zeros(len(t))])[:, 2]; t[a < 0] = t[a < 0][:, ::-1]; return t
def plate(poly, z0, z1, c, side=None, bottom=False, tol=.012, **k):
    """extrude a shapely region from z0 to z1"""
    poly = poly.simplify(tol)
    t = poly_tris(poly); P = [np.dstack([t, np.full(t.shape[:2], z1)])]; C = [IDX[c]]*len(t)
    if bottom: P.append(np.dstack([t, np.full(t.shape[:2], z0)])[:, ::-1]); C += [IDX[side or c]]*len(t)
    if z1 > z0:
        for g in polys(poly):
            for ri, r in enumerate([g.exterior, *g.interiors]):
                v = np.array(r.coords)[:-1]
                area = np.sum(v[:, 0]*np.roll(v[:, 1], -1)-np.roll(v[:, 0], -1)*v[:, 1]); ccw = area > 0
                if ccw != (ri == 0): v = v[::-1]
                q = _quads(np.array([ring(v, z0), ring(v, z1)])); P.append(q); C += [IDX[side or c]]*len(q)
    return Soup(np.concatenate(P), C, **k)

# ------------------------------------------------------------------ shading data
def weld(P, tol=4):
    _, inv = np.unique(np.round(P.reshape(-1, 3), tol), axis=0, return_inverse=True); return inv.reshape(-1, 3)
def shade(s):
    """corner normals split by angle, averaged hull normals, ink edges (crease, border or colour change)"""
    P = s.P; f = weld(P); ar = np.linalg.norm(np.cross(P[:, 1]-P[:, 0], P[:, 2]-P[:, 0]), axis=1)
    ok = (ar > 1e-9) & (f[:, 0] != f[:, 1]) & (f[:, 1] != f[:, 2]) & (f[:, 0] != f[:, 2])
    s.P = P = P[ok]; s.c = s.c[ok]; f = f[ok]
    if s.N is not None: s.N = s.N[ok]
    n = len(P); fn = s.fn(); e = P[:, [1, 2, 0]]-P; el = e/np.maximum(np.linalg.norm(e, axis=2, keepdims=True), 1e-12)
    ang = np.arccos(np.clip(-np.einsum('ijk,ijk->ij', el, el[:, [2, 0, 1]]), -1, 1)); vid = f.reshape(-1); wt = ang.reshape(-1); tri = np.repeat(np.arange(n), 3)
    o = np.argsort(vid, kind='stable'); sv = vid[o]; st = np.r_[0, np.flatnonzero(np.diff(sv))+1]; cnt = np.diff(np.r_[st, len(sv)])
    grp = np.repeat(np.arange(len(st)), cnt); csize = cnt[grp]; I = np.repeat(np.arange(len(o)), csize)
    base = np.repeat(st[grp], csize); off = np.arange(len(I))-np.repeat(np.r_[0, np.cumsum(csize)[:-1]], csize); J = base+off
    ci, cj = o[I], o[J]; Nj = fn[tri[cj]]*wt[cj, None]; dots = np.einsum('ij,ij->i', fn[tri[ci]], fn[tri[cj]])
    H = np.zeros((3*n, 3)); np.add.at(H, ci, Nj); near = dots > math.cos(math.radians(s.smooth))+0
    N = np.zeros((3*n, 3)); np.add.at(N, ci[near], Nj[near])
    nz = lambda a: a/np.maximum(np.linalg.norm(a, axis=1, keepdims=True), 1e-9)
    N = nz(N).reshape(-1, 3, 3) if s.N is None else s.N; H = nz(H).reshape(-1, 3, 3)
    L = np.zeros((0, 2, 3))
    if s.line > 0 and s.ink < 180:
        E = np.sort(np.concatenate([f[:, [0, 1]], f[:, [1, 2]], f[:, [2, 0]]]), 1); pos = np.concatenate([P[:, [0, 1]], P[:, [1, 2]], P[:, [2, 0]]]); ti = np.tile(np.arange(n), 3)
        o = np.lexsort((E[:, 1], E[:, 0])); E, pos, ti = E[o], pos[o], ti[o]; new = np.r_[True, np.any(np.diff(E, axis=0) != 0, axis=1)]
        st = np.flatnonzero(new); cnt = np.diff(np.r_[st, len(E)]); a = ti[st]; b = ti[np.minimum(st+1, len(ti)-1)]
        # slivers left by booleans have meaningless normals: borrow the neighbour's across the longest edge
        le = np.linalg.norm(P[:, [1, 2, 0]]-P, axis=2); alt = np.linalg.norm(np.cross(P[:, 1]-P[:, 0], P[:, 2]-P[:, 0]), axis=1)/np.maximum(le.max(1), 1e-9); thin = alt < .004; fi = fn.copy()
        if thin.any() and thin.mean() < .3:
            el_ = np.linalg.norm(pos[st][:, 1]-pos[st][:, 0], axis=1); best = np.zeros(n)
            for x, y in ((a, b), (b, a)):
                for i in np.flatnonzero(thin[x] & (cnt > 1) & ~thin[y]):
                    if el_[i] > best[x[i]]: best[x[i]] = el_[i]; fi[x[i]] = fn[y[i]]
        cs = math.cos(math.radians(s.ink)); dot = np.einsum('ij,ij->i', fi[a], fi[b]); keep = (cnt == 1) | (dot < cs) | (s.c[a] != s.c[b])
        # T-junctions: an open edge lying along another open edge of the same surface is not a border
        op = np.flatnonzero(cnt == 1)
        if 0 < len(op) < 1500:
            A_, B_ = pos[st][op, 0], pos[st][op, 1]; ab = B_-A_; l2 = np.maximum((ab**2).sum(1), 1e-12); mid = (A_+B_)/2
            tt = np.clip(np.einsum('ijk,jk->ij', mid[:, None]-A_[None], ab)/l2, 0, 1); dd = np.linalg.norm(mid[:, None]-(A_[None]+tt[..., None]*ab[None]), axis=2); np.fill_diagonal(dd, 9)
            keep[op[((dd < .004) & (fi[a[op]]@fi[a[op]].T > cs) & (s.c[a[op]][:, None] == s.c[a[op]][None])).any(1)]] = False
        L = pos[st][keep]
    return N, H, L
def tess(P, A, maxlen):
    """split long edges at midpoints; A: list of corner attributes (n,3,k). Neighbours agree, so no cracks."""
    for _ in range(60):
        l = np.linalg.norm(P[:, [1, 2, 0]]-P, axis=2); big = l > maxlen
        if not big.any(): break
        # split only the longest edge of each triangle when it is over the limit; consistent because ties break by length
        k = l.argmax(1); do = l.max(1) > maxlen; i = np.flatnonzero(do); kk = k[do]
        def sp(X):
            a, b, c = X[i, kk], X[i, (kk+1) % 3], X[i, (kk+2) % 3]; m = (a+b)/2
            return np.concatenate([X[~do], np.stack([a, m, c], 1), np.stack([m, b, c], 1)])
        A = [sp(x) for x in A]; P = sp(P)
    return P, A

class Model:
    """collects shaded objects into final arrays"""
    def __init__(s): s.parts = []; s.lines = []; s.extra_lines = []; s.grp = 0; s.fine = {}          # fine: how finely to cut the faces of each group
    def add(s, *soups, xf=None):
        for q in soups:
            if isinstance(q, (list, tuple)): s.add(*q, xf=xf); continue
            q = q.copy() if xf else q
            if xf: q.P = xf(q.P.reshape(-1, 3)).reshape(-1, 3, 3)
            if s.grp: q = q if xf else q.copy(); q.grp = s.grp
            s.parts.append(q)
        return s
    def line(s, pts, w=1., closed=False, sway=None):
        pts = np.asarray(pts, float); q = np.stack([pts[:-1], pts[1:]], 1)
        if closed: q = np.concatenate([q, [[pts[-1], pts[0]]]])
        s.extra_lines.append((q, w, sway, s.grp))
    def build(s, maxlen=1.0):
        P, N, S, C, F, L, LW, GP, GL, SP, SL = [], [], [], [], [], [], [], [], [], [], []          # SP, SL: how big the thing is that this is a piece of
        for q in s.parts:
            if not len(q.P): continue
            n, h, l = shade(q)
            if not len(q.P): continue
            sway = np.zeros(q.P.shape[:2]) if q.sway is None else np.clip(q.sway(q.P.reshape(-1, 3)).reshape(-1, 3), 0, 1)
            fx = np.stack([np.zeros_like(sway), sway, np.full_like(sway, q.glow), np.full_like(sway, q.hull/2)], 2)
            col = np.broadcast_to(np.array([rgb(NAMES[i]) for i in q.c], float)[:, None], (len(q.P), 3, 3))
            p, (n, h, col, fx) = tess(q.P, [n, h, col.copy(), fx], s.fine.get(q.grp, maxlen))
            P.append(p); N.append(n); S.append(h); C.append(col); F.append(fx); GP.append(np.full(len(p), q.grp)); size = np.linalg.norm(np.ptp(q.P.reshape(-1, 3), 0))+(9 if q.glow else 0); SP.append(np.full(len(p), size))
            if len(l):
                sw = 0 if q.sway is None else np.clip(q.sway(l.reshape(-1, 3)).reshape(-1, 2), 0, 1); GL.append(np.full(len(l), q.grp)); SL.append(np.full(len(l), size)); L.append(l); LW.append(np.stack([np.full(l.shape[:2], float(q.line)), np.broadcast_to(sw, l.shape[:2])], 2))
        for q, w, sw, g_ in s.extra_lines: GL.append(np.full(len(q), g_)); SL.append(np.full(len(q), np.linalg.norm(np.ptp(q.reshape(-1, 3), 0)))); L.append(q); LW.append(np.stack([np.full(q.shape[:2], w), np.zeros(q.shape[:2]) if sw is None else np.clip(sw(q.reshape(-1, 3)).reshape(-1, 2), 0, 1)], 2))
        cc = lambda x, sh: np.concatenate(x) if x else np.zeros(sh)
        s.P, s.N, s.S, s.C, s.F = cc(P, (0, 3, 3)), cc(N, (0, 3, 3)), cc(S, (0, 3, 3)), cc(C, (0, 3, 3)), cc(F, (0, 3, 4))
        s.L, s.LW = cc(L, (0, 2, 3)), cc(LW, (0, 2, 2)); s.GP, s.GL, s.SP, s.SL = cc(GP, (0,)), cc(GL, (0,)), cc(SP, (0,)), cc(SL, (0,)); s.AO = np.ones(s.P.shape[:2]); return s

# ------------------------------------------------------------------ occlusion and lamp bake
def hemi(n):
    i = np.arange(n)+.5; ph = np.arccos(np.sqrt(1-i/n)); th = math.pi*(1+5**.5)*i   # cosine weighted
    return np.stack([np.cos(th)*np.sin(ph), np.sin(th)*np.sin(ph), np.cos(ph)], 1)
_B = {}
def _ao_job(a):
    P, N, rays, far = a; bvh = _B['b']; H = hemi(rays); out = np.empty(len(P))
    for i in range(len(P)):
        n = N[i]; t = np.cross(n, (0, 0, 1) if abs(n[2]) < .9 else (1, 0, 0)); t /= np.linalg.norm(t); b = np.cross(n, t); D = H@np.array([t, b, n]); o = Vector(P[i]+n*.012); s = 0.
        for d in D:
            h = bvh.ray_cast(o, Vector(d), far)
            if h[3] is not None: s += 1-(h[3]/far)
        out[i] = 1-s/rays
    return out
def _lamp_job(a):
    P, N, lamps = a; bvh = _B['b']; out = np.zeros(len(P)); O, R2 = lamps[:, :3], lamps[:, 3]**2
    for i in range(len(P)):
        p, n = P[i], N[i]; e = O-p
        for l in lamps[np.einsum('ij,ij->i', e, e) < R2]:
            d = l[:3]-p; r = math.sqrt(d@d)
            if r > l[3]: continue
            d /= max(r, 1e-6); c = n@d
            if c < -.15: continue
            h = bvh.ray_cast(Vector(p+n*.02+d*.01), Vector(d), r-.35)
            if h[3] is None: out[i] += l[4]*(.35+.65*max(c, 0))*(1-(r/l[3])**2)**1.5
    return out
def par(job, P, N, *rest, chunks=16):
    import multiprocessing as mp
    idx = np.array_split(np.arange(len(P)), chunks)
    with mp.get_context('fork').Pool(4) as pool: return np.concatenate(pool.map(job, [(P[i], N[i], *rest) for i in idx]))
def bvh_of(P):
    f = np.arange(len(P)*3).reshape(-1, 3); _B['b'] = BVHTree.FromPolygons(P.reshape(-1, 3).tolist(), f.tolist()); return _B['b']
def uniq(P, N):
    k = np.round(np.concatenate([P.reshape(-1, 3), N.reshape(-1, 3)*.5], 1), 3); _, i, inv = np.unique(k, axis=0, return_index=True, return_inverse=True)
    return P.reshape(-1, 3)[i], N.reshape(-1, 3)[i], inv.reshape(-1)

# ------------------------------------------------------------------ GLB
def yup(a): a = np.asarray(a, float); return np.stack([a[..., 0], a[..., 2], -a[..., 1]], -1)
class GLB:
    def __init__(s): s.b = bytearray(); s.views = []; s.acc = []; s.meshes = []; s.nodes = []; s.skins = []; s.roots = []
    def buf(s, a, ct, ty, norm=False, target=34962, mm=False, stride=0):
        a = np.ascontiguousarray(a)
        while len(s.b) % 4: s.b.append(0)
        s.views.append({'buffer': 0, 'byteOffset': len(s.b), 'byteLength': a.nbytes, **({'target': target} if target else {}), **({'byteStride': stride} if stride else {})}); s.b += a.tobytes()
        d = {'bufferView': len(s.views)-1, 'componentType': ct, 'count': len(a), 'type': ty}
        if norm: d['normalized'] = True
        if mm: d['min'] = a.min(0).tolist(); d['max'] = a.max(0).tolist()
        s.acc.append(d); return len(s.acc)-1
    def prim(s, P, N, S, C, AO, F, skin=None, uv=None):
        q8 = lambda x: np.clip(np.round(x*127), -127, 127).astype(np.int8); u8 = lambda x: np.clip(np.round(x*255), 0, 255).astype(np.uint8)
        P = yup(P.reshape(-1, 3)).astype(np.float32); pad = lambda x: np.column_stack([x, np.zeros(len(x), x.dtype)])
        cols = {'p': P, 'n': pad(q8(yup(N.reshape(-1, 3)))), 's': pad(q8(yup(S.reshape(-1, 3)))), 'c': np.column_stack([np.round(C.reshape(-1, 3)).astype(np.uint8), u8(AO.reshape(-1))]), 'f': u8(F.reshape(-1, 4))}
        if skin: cols['j'] = skin[0].reshape(-1, 4).astype(np.uint8); cols['w'] = u8(skin[1].reshape(-1, 4))
        if uv is not None: cols['u'] = uv.reshape(-1, 2).astype(np.float32)
        raw = np.column_stack([np.ascontiguousarray(np.round(v, 4) if k in 'pu' else v).view(np.uint8).reshape(len(v), -1) for k, v in cols.items()])
        raw = np.ascontiguousarray(raw); void = raw.view(np.dtype((np.void, raw.shape[1]))).reshape(-1); _, i, inv = np.unique(void, return_index=True, return_inverse=True)
        inv = inv.reshape(-1, 3); inv = inv[(inv[:, 0] != inv[:, 1]) & (inv[:, 1] != inv[:, 2]) & (inv[:, 0] != inv[:, 2])]
        a = {'POSITION': s.buf(cols['p'][i], 5126, 'VEC3', mm=True), 'NORMAL': s.buf(cols['n'][i], 5120, 'VEC3', True, stride=4), '_SN': s.buf(cols['s'][i], 5120, 'VEC3', True, stride=4), 'COLOR_0': s.buf(cols['c'][i], 5121, 'VEC4', True), '_FX': s.buf(cols['f'][i], 5121, 'VEC4', True)}
        if skin: a['JOINTS_0'] = s.buf(cols['j'][i], 5121, 'VEC4'); a['WEIGHTS_0'] = s.buf(cols['w'][i], 5121, 'VEC4', True)
        if uv is not None: a['TEXCOORD_0'] = s.buf(cols['u'][i], 5126, 'VEC2')
        it = np.uint16 if len(i) < 65535 else np.uint32; s.tris = len(inv)
        return {'attributes': a, 'indices': s.buf(inv.reshape(-1).astype(it), 5123 if it is np.uint16 else 5125, 'SCALAR', target=34963)}
    def lines(s, L, LW):
        return {'mode': 1, 'attributes': {'POSITION': s.buf(yup(L.reshape(-1, 3)).astype(np.float32), 5126, 'VEC3', mm=True), '_FX': s.buf(np.column_stack([np.clip(LW.reshape(-1, 2)*[127, 255], 0, 255).astype(np.uint8), np.zeros((LW.size//2, 2), np.uint8)]), 5121, 'VEC4', True)}}
    def node(s, name, mesh=None, t=None, children=None, skin=None, root=True, extras=None):
        n = {'name': name}
        if mesh is not None: s.meshes.append({'name': name, 'primitives': mesh}); n['mesh'] = len(s.meshes)-1
        if t is not None: n['translation'] = [round(float(x), 5) for x in yup(np.array(t, float))]
        if children: n['children'] = children
        if skin is not None: n['skin'] = skin
        if extras: n['extras'] = extras
        s.nodes.append(n); i = len(s.nodes)-1
        if root: s.roots.append(i)
        return i
    def add(s, name, m, mask=None, lmask=None, t=None, extras=None, ink=True, local=True, uv=None):
        """split a built Model into a mesh node and an ink-line node"""
        k = slice(None) if mask is None else mask; off = V(0, 0, 0) if local or t is None else V(*t)
        if len(m.P[k]): s.node(name, [s.prim(m.P[k]-off, m.N[k], m.S[k], m.C[k], m.AO[k], m.F[k], uv=uv)], t=t, extras=extras)
        l = slice(None) if lmask is None else lmask
        if ink and len(m.L[l]): s.node(name+'__ink', [s.lines(m.L[l]-off, m.LW[l])], t=t)
    def save(s, path):
        while len(s.b) % 4: s.b.append(0)
        j = {'asset': {'version': '2.0', 'generator': 'cul-de-space art kit (Blender %s)' % bpy.app.version_string}, 'extensionsUsed': ['KHR_mesh_quantization'], 'extensionsRequired': ['KHR_mesh_quantization'], 'scene': 0, 'scenes': [{'nodes': s.roots}], 'nodes': s.nodes, 'meshes': s.meshes, 'accessors': s.acc, 'bufferViews': s.views, 'buffers': [{'byteLength': len(s.b)}]}
        if s.skins: j['skins'] = s.skins
        js = json.dumps(j, separators=(',', ':')).encode(); js += b' '*(-len(js) % 4)
        with open(path, 'wb') as f: f.write(struct.pack('<III', 0x46546C67, 2, 28+len(js)+len(s.b))+struct.pack('<II', len(js), 0x4E4F534A)+js+struct.pack('<II', len(s.b), 0x004E4942)+s.b)
        print('wrote', path, round((28+len(js)+len(s.b))/1e6, 2), 'MB')
