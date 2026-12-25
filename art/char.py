"""Character assembly: bones with identity rest axes, analytic skin weights, eye sockets, mouth patch, GLB."""
import numpy as np
from kit import *
import sdf
from sdf import *
from palette import IDX, NAMES, rgb

def sm(a, b, x): t = np.clip((x-a)/(b-a), 0, 1); return t*t*(3-2*t)

class Char:
    def __init__(s, name): s.name = name; s.bones = {}; s.parts = []; s.eyes = []; s.mouth = None; s.meta = {}; s.mscale = 1; s.acc = {}; s.slots = []; s.face = None
    def bone(s, n, parent, pos): s.bones[n] = (parent, V(*pos)); return s
    def pos(s, n): return s.bones[n][1]
    def add(s, soup, w): s.parts.append((soup, w)); return soup
    def eye(s, bone, pos, r, yaw=0, pitch=0, pupil=.42, lid='skin', white='tooth', rest=.0, head=None, brow=None):
        """pos: eyeball centre; r: (half width, half height, depth); yaw to the character's left, degrees"""
        p = yup(V(*pos)-s.pos(bone)); s.eyes.append(dict(bone=bone, pos=[round(float(x), 4) for x in p], r=[float(x) for x in r], yaw=float(yaw), pitch=float(pitch), pupil=pupil, lid='#%02x%02x%02x' % rgb(lid), white='#%02x%02x%02x' % rgb(white), rest=rest, rim=s._rim(head, pos, r, yaw, pitch) if head else None, **(dict(brow='#%02x%02x%02x' % rgb(brow)) if brow else {})))
    def _rim(s, f, pos, r, yaw, pitch, w=28, h=20):
        """distance of each eyeball vertex to the head skin (mm), so the runtime can ink an even rim where they meet"""
        u, v = np.meshgrid(np.arange(w+1)/w, np.arange(h+1)/h); ph, th = u.ravel()*TAU, v.ravel()*math.pi
        q = np.stack([-np.cos(ph)*np.sin(th)*r[0], np.cos(th)*r[1], np.sin(ph)*np.sin(th)*r[2]], 1); a, b = math.radians(yaw), math.radians(-pitch)
        Ry = np.array([[math.cos(a), 0, math.sin(a)], [0, 1, 0], [-math.sin(a), 0, math.cos(a)]]); Rx = np.array([[1, 0, 0], [0, math.cos(b), -math.sin(b)], [0, math.sin(b), math.cos(b)]])
        q = q@(Ry@Rx).T; q = np.stack([q[:, 0], -q[:, 2], q[:, 1]], 1)+V(*pos); return np.clip(np.round(f(q)*1000), -60, 60).astype(int).tolist()
    def mouth_on(s, f, bone, c, w, h, d=(0, 1, 0), n=(25, 19), lift=.004, grow=1.3, tall=1.5):
        """project a grid along d onto the surface f; the runtime draws mouth shapes on it. w is the design width; the patch is bigger, so a mouth can gape"""
        s.mscale = grow; w0 = w; h = w*tall; w = w*grow; c = V(*c); d = V(*d); d = d/np.linalg.norm(d); r = np.cross(V(0, 0, 1), d); r = r/np.linalg.norm(r); r = -r; u = np.cross(d, r); u = u*(1 if u[2] > 0 else -1); s.mframe = [[round(float(x), 5) for x in yup(q)] for q in (c, r, u, d)]+[round(w0/2, 5)]
        U_, V_ = np.meshgrid(np.linspace(0, 1, n[0]), np.linspace(0, 1, n[1])); g = c-d*.4+np.outer(U_.ravel()-.5, r)*w+np.outer(V_.ravel()-.5, u)*h
        q = project(f, g, d); bad = np.isnan(q[:, 0])
        if bad.any():   # past the edge of the head: tuck it round the side, out of sight
            ok = np.flatnonzero(~bad); near = ok[((g[bad][:, None]-g[ok][None])**2).sum(2).argmin(1)]; q[bad] = g[bad]+d*(((q[near]-g[near])@d)+.05)[:, None]
        N = grad(f, q); q = q+N*lift; i = np.arange(n[0]*n[1]).reshape(n[1], n[0]); a, b, e, k = i[:-1, :-1].ravel(), i[:-1, 1:].ravel(), i[1:, 1:].ravel(), i[1:, :-1].ravel()
        t = np.concatenate([np.stack([a, b, e], 1), np.stack([a, e, k], 1)]); fn = np.cross(q[t[0, 1]]-q[t[0, 0]], q[t[0, 2]]-q[t[0, 0]])
        if fn@d > 0: t = t[:, ::-1]
        s.mouth = (q[t], N[t], np.stack([U_.ravel(), V_.ravel()], 1)[t], bone)
    def weights(s, P, w):
        names = list(s.bones); W = np.zeros((len(P), max(4, len(names))))
        if isinstance(w, str): W[:, names.index(w)] = 1
        else:
            for k, v in w(P).items(): W[:, names.index(k)] += v
        o = np.argsort(-W, 1)[:, :4]; v = np.take_along_axis(W, o, 1); v = np.maximum(v, 0); return o, v/np.maximum(v.sum(1, keepdims=True), 1e-9)
    def save(s, path, rays=40, far=.35, aomin=.35):
        P, N, S_, C, F, J, W = [], [], [], [], [], [], []; sl = {n: i+1 for i, n in enumerate(s.slots)}; look = np.zeros(len(NAMES), int)
        for n, i in sl.items(): look[IDX[n]] = i
        if s.slots: s.meta.update(slots=['#%02x%02x%02x' % rgb(n) for n in s.slots], mouthAt=getattr(s, 'mframe', None))
        for q, w in s.parts:
            n, h, _ = shade(q)
            if q.N is not None: h = q.N
            col = np.broadcast_to(np.array([rgb(NAMES[i]) for i in q.c], float)[:, None], (len(q.P), 3, 3)); fx = np.zeros((len(q.P), 3, 4)); fx[..., 2] = q.glow; fx[..., 3] = q.hull/2; fx[..., 0] = ((16 if q is s.face else 0)+look[q.c][:, None])/255 if sl else 0
            j, ww = s.weights(q.P.reshape(-1, 3), w); P.append(q.P); N.append(n); S_.append(h); C.append(col); F.append(fx); J.append(j.reshape(-1, 3, 4)); W.append(ww.reshape(-1, 3, 4))
        P, N, S_, C, F, J, W = map(np.concatenate, (P, N, S_, C, F, J, W))
        bvh_of(P); up, un, inv = uniq(P, N); ao = par(job=__import__('kit')._ao_job, P=up, N=un, chunks=8) if False else par(__import__('kit')._ao_job, up, un, rays, far, chunks=8)
        AO = np.clip(1-(1-ao[inv])*1.1, aomin, 1).reshape(-1, 3)
        g = GLB(); names = list(s.bones); root = g.node(s.name, extras=dict(eyes=s.eyes, mouthBone=s.mouth[3] if s.mouth else None, mouthScale=s.mscale, bones=names, **s.meta)); ids = {}
        for n in names: ids[n] = g.node(n, t=s.pos(n)-(s.pos(s.bones[n][0]) if s.bones[n][0] else 0), root=False)
        for n in names: ch = [ids[m] for m in names if s.bones[m][0] == n]; ch and g.nodes[ids[n]].update(children=ch)
        g.nodes[root]['children'] = [ids[n] for n in names if not s.bones[n][0]]
        ibm = np.array([np.r_[np.eye(4)[:3].ravel(), np.r_[-yup(s.pos(n)), 1]] for n in names], np.float32)
        g.skins.append({'joints': [ids[n] for n in names], 'inverseBindMatrices': g.buf(ibm, 5126, 'MAT4', target=None)})
        k = g.node('body', [g.prim(P, N, S_, C, AO, F, skin=(J, W))], skin=0, root=False); t = g.tris; g.nodes[root]['children'].append(k)
        for a, ps in s.acc.items():   # things they may or may not be wearing: one node each
            A = [[], [], [], [], [], [], []]
            for q, w in ps:
                n, h, _ = shade(q); h = n if q.N is not None else h; col = np.broadcast_to(np.array([rgb(NAMES[i]) for i in q.c], float)[:, None], (len(q.P), 3, 3)); fx = np.zeros((len(q.P), 3, 4)); fx[..., 2] = q.glow; fx[..., 3] = q.hull/2; fx[..., 0] = look[q.c][:, None]/255; j, ww = s.weights(q.P.reshape(-1, 3), w)
                for k, v in zip(A, (q.P, n, h, col, fx, j.reshape(-1, 3, 4), ww.reshape(-1, 3, 4))): k.append(v)
            p, n, h, col, fx, j, ww = map(np.concatenate, A); k = g.node('acc_'+a, [g.prim(p, n, h, col, np.ones(p.shape[:2]), fx, skin=(j, ww))], skin=0, root=False); g.nodes[root]['children'].append(k)
        if s.mouth:
            q, n, uv, b = s.mouth; j = np.zeros((len(q), 3, 4), int); j[..., 0] = names.index(b); w = np.zeros((len(q), 3, 4)); w[..., 0] = 1
            k = g.node('mouth', [g.prim(q, n, n, np.full(q.shape, 255.), np.ones(q.shape[:2]), np.zeros((len(q), 3, 4)), skin=(j, w), uv=uv)], skin=0, root=False); g.nodes[root]['children'].append(k)
        g.save(path); print(' ', s.name, t, 'tris')

# ------------------------------------------------------------------ shared body parts
def armw(c, side, soft=.045, chest='chest', fields=None, inner=(-.045, .05)):
    """weights for a sleeve joined to a torso"""
    A, E, H = (c.pos(n+side) for n in ('arm', 'fore', 'hand')); d1 = (E-A)/np.linalg.norm(E-A); d2 = (H-E)/np.linalg.norm(H-E); m = (d1+d2); m /= np.linalg.norm(m); sg = 1 if side == 'L' else -1
    def f(P):
        a = sm(*inner, (P-A)@d1)*sm(-.02, .03, P[:, 0]*sg-abs(A[0])*.35)
        if fields: a = a*sm(-.012, .022, fields[0](P)-fields[1](P))
        lo = sm(-soft, soft, (P-E)@m); ha = sm(-.02, .02, (P-H)@d2)
        return a, lo, ha
    def arm_only(P): _, lo, ha = f(P); return {'arm'+side: 1-lo, 'fore'+side: lo*(1-ha), 'hand'+side: lo*ha}
    arm_only.f = f; return arm_only
def bodyw(c, z0, z1, z2, torso=('hips', 'spine', 'chest'), arms=True, **k):
    """hips below z0, spine around z1, chest above z2, with both sleeves"""
    L, R = (armw(c, s, **k) for s in 'LR') if arms else (None, None)
    def f(P):
        a = sm(z0, z1, P[:, 2]); b = sm(z1, z2, P[:, 2]); o = {torso[0]: 1-a, torso[1]: a*(1-b), torso[2]: a*b}
        if arms:
            for s, w in (('L', L), ('R', R)):
                x, lo, ha = w.f(P); o = {q: v*(1-x) for q, v in o.items()}; o['arm'+s] = x*(1-lo); o['fore'+s] = x*lo
        return o
    return f
def legw(c, side, soft=.04, hip=.05):
    H, K, A = (c.pos(n+side) for n in ('leg', 'shin', 'foot'))
    def f(P): k = sm(-soft, soft, K[2]-P[:, 2]); h = sm(-hip, hip, H[2]+.0-P[:, 2]); return {'hips': 1-h, 'leg'+side: h*(1-k), 'shin'+side: h*k}
    return f
def hand(c, side, size, col, d=None, fingers=3, curl=.5, tris=520, thumb=True, splay=.26):
    """a four-fingered cartoon hand hanging along the forearm; palm faces the body"""
    sg = 1 if side == 'L' else -1; E, H = c.pos('fore'+side), c.pos('hand'+side); d = (H-E)/np.linalg.norm(H-E) if d is None else V(*d)
    fw = V(0, -1, 0); inn = np.cross(d, fw)*sg; inn /= np.linalg.norm(inn); inn = inn*(1 if inn[0]*sg < 0 else -1); q = size
    P0 = H+d*.38*q; fs = [cap(H-d*.25*q, H+d*.2*q, .17*q, .2*q), ell(P0, (.24*q, .3*q, .34*q))]
    for i in range(fingers):
        o = (i-(fingers-1)/2); b = P0+fw*o*.2*q+d*.2*q; k = b+(d+fw*o*splay)*.3*q; e = k+(d*(1-curl)+inn*curl+fw*o*.1)*.26*q; fs.append(chain([b, k, e], [.115*q, .11*q, .095*q], .02*q))
    if thumb: b = P0+fw*.16*q-d*.05*q; k = b+(fw*.75+d*.45+inn*.25)*.26*q; fs.append(chain([b, k, k+(d*.8+fw*.2+inn*.2)*.18*q], [.12*q, .11*q, .095*q], .02*q))
    f = U(.07*q, *fs); r = 1.05*q; s = skin(f, H+d*.25*q-r, H+d*.25*q+r, .035*q, tris, col); c.add(s, 'hand'+side); return f, P0
def shoe(c, side, L=.27, W=.082, h=.055, upper='shoew', patch='shoeo', sole='sole', x=None, top=.17, ty=-.02, tris=700, laces='white', tread=True):
    """chunky trainer: lofted sole plus sculpted upper, toe towards -y"""
    from shapely.geometry import Point, MultiPoint
    A = c.pos('foot'+side); x = A[0] if x is None else x; ya = A[1]; y0 = ya+L*.30; y1 = ya-L*.44
    foot = Point(x, y1+W*.75).buffer(W, 7).union(Point(x, y0-W*.55).buffer(W*.80, 7)).convex_hull; o = np.array(foot.exterior.coords)[:-1]; o = o if np.sum(o[:, 0]*np.roll(o[:, 1], -1)-np.roll(o[:, 0], -1)*o[:, 1]) > 0 else o[::-1]
    m = o.mean(0); R = lambda k, z, lift=0.: np.column_stack([(o-m)*k+m, z+lift*np.clip((ya-.06-o[:, 1])/L, 0, 1)**2*4])
    s = loft([R(.93, 0, .02), R(1.0, .010, .02), R(1.03, h*.55), R(1.0, h)], sole, smooth=50); s.paint('tread', (s.fn()[:, 2] < -.8)); c.add(s, lambda P: {'foot'+side: 1-sm(ya-.075, ya-.105, P[:, 1])*1., 'toe'+side: sm(ya-.075, ya-.105, P[:, 1])} if 'toe'+side in c.bones else {'foot'+side: np.ones(len(P))})
    toe = ell((x, y1+W*.95, h+.018), (W*.93, W*1.12, .072)); mid = ell((x, ya-.02, h+.035), (W*.80, L*.33, .085)); ank = cap((x, ya+.012, h+.01), (x, ya+.012, top-.02), W*.80, W*.66)
    f = I(.0, U(.045, toe, mid, ank), lambda p: h-.004-p[:, 2]); f = I(.012, f, lambda p: p[:, 2]-top)
    u = skin(f, (x-W*1.4, y1-.05, h-.03), (x+W*1.4, y0+.06, top+.03), .008, int(tris*1.35), upper)
    if patch:
        # wrap-around heel panel and a side flash, as in the concept
        fl = lambda p: np.minimum(np.maximum(p[:, 2]-(h+.030+.35*np.clip(p[:, 1]-ya+.03, 0, 1)), ya-.115-p[:, 1]), np.maximum(np.abs(p[:, 1]-(ya-.045)+(p[:, 2]-h)*.45)-.026, p[:, 2]-(h+.082)))
        b = split(u, fl, patch)
        for q in chainup(b): c.add(seam(f, q, .0045), 'foot'+side)
    if laces:
        for i in range(3): yy = ya-.062-i*.026; zz = .3; g = np.array([[x+t*W*.42, yy+abs(t)*.004, zz] for t in np.linspace(-1, 1, 7)]); q = project(f, g, (0, 0, -1)); q = q[~np.isnan(q[:, 0])]; len(q) > 2 and c.add(tube(q+V(0, 0, .002), .0075, laces, 5, smooth=60, ink=180, hull=.55), 'foot'+side)
    w = (lambda P: {'foot'+side: 1-sm(ya-.07, ya-.115, P[:, 1]), 'toe'+side: sm(ya-.07, ya-.115, P[:, 1])}) if 'toe'+side in c.bones else 'foot'+side
    c.add(u, w); c.add(cyl(W*.52, .006, 'black', 12, smooth=60).move(x, ya+.012, top-.004).set(hull=0), 'foot'+side)
    if tread:
        for i in range(4):
            yy = ya+L*.2-i*L*.155; c.add(box(W*1.5, .008, .003, 'ink').move(x, yy, -.0015+.02*4*max((ya-.06-yy)/L, 0)**2).set(hull=0), 'foot'+side if yy > ya-.09 else ('toe'+side if 'toe'+side in c.bones else 'foot'+side))
    return f
def legs(c, r=.038, col='skin', top=.46, sock=None):
    for s in 'LR':
        K, A = c.pos('shin'+s), c.pos('foot'+s); H = c.pos('leg'+s); a = K+(H-K)*min(1, (top-K[2])/max(H[2]-K[2], 1e-6))
        path = np.array([a+(K-a)*t for t in np.linspace(0, 1, 5)][:-1]+[K+(A+V(0, .012, .03)-K)*t for t in np.linspace(0, 1, 6)]); c.add(tube(path, r, col, 10, smooth=80, ink=180), legw(c, s, .045))
        if sock: c.add(tube(np.array([A+V(0, .012, .07), A+V(0, .012, .13)]), r*1.28, sock, 10, smooth=60, ink=180), 'shin'+s)
def strap(c, f, pts, w, th, col, weight, n=22):
    """a flat band hugging the surface f"""
    p = crom(pts, max(2, n//(len(pts)-1)))
    for _ in range(4): p = p-grad(f, p)*f(p)[:, None]
    N = grad(f, p); t = np.gradient(p, axis=0); t /= np.linalg.norm(t, axis=1, keepdims=True); sd = np.cross(t, N); sd /= np.linalg.norm(sd, axis=1, keepdims=True)
    R = [np.array([p[i]-sd[i]*w/2-N[i]*th*.6, p[i]+sd[i]*w/2-N[i]*th*.6, p[i]+sd[i]*w/2+N[i]*th*.7, p[i]+sd[i]*w*.4+N[i]*th, p[i]-sd[i]*w*.4+N[i]*th, p[i]-sd[i]*w/2+N[i]*th*.7]) for i in range(len(p))]
    return c.add(fix_out(loft(R, col, smooth=50, ink=180)), weight)
def star2(r, r2=.45, n=5, ph=90): a = np.radians(ph+np.arange(2*n)*180/n); k = np.where(np.arange(2*n) % 2, r*r2, r); return np.stack([np.cos(a)*k, np.sin(a)*k], 1)
