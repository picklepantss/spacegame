"""What Meridian Towers is made of on the inside: curved corridors, door pods, glass bridges, lifts."""
from mtower import *
from kit import _quads as _q, ball as gball

class ArcWay:
    """walk along s; u is metres to your right; z up. The middle of the curve is on your left"""
    def __init__(s, C, R, a0): s.C, s.R, s.a0 = V(*C), R, math.radians(a0)
    def P(s, Q): Q = np.asarray(Q, float).reshape(-1, 3); a = s.a0+Q[:, 0]/s.R; r = s.R+Q[:, 1]; return np.column_stack([s.C[0]+r*np.cos(a), s.C[1]+r*np.sin(a), Q[:, 2]])
    def yaw(s, q): return math.degrees(s.a0+q/s.R)+90
    ds = 1.0
class LineWay:
    def __init__(s, O, deg): s.O = V(*O); a = math.radians(deg); s.d = V(math.cos(a), math.sin(a)); s.n = V(s.d[1], -s.d[0]); s.deg = deg
    def P(s, Q): Q = np.asarray(Q, float).reshape(-1, 3); return np.column_stack([s.O+Q[:, :1]*s.d+Q[:, 1:2]*s.n, Q[:, 2]])
    def yaw(s, q): return s.deg
    ds = 2.0
def fr(M, s, u=0., z=0., turn=0.):
    """a frame standing on the way. turn 0: its front looks back at whoever is walking towards it; 90: at the left-hand wall; -90: at the right"""
    p = M.P([(s, u, z)])[0]; return Frame(p[0], p[1], M.yaw(s)-90+turn, p[2])
RIGHT, LEFT = -90, 90       # an object on the right-hand wall faces left, and so on
def onwall(M, s, u, z=0.): return fr(M, s, u, z, RIGHT if u > 0 else LEFT)
def cuts(M, a, b): n = max(1, int(math.ceil((b-a)/M.ds-1e-6))); return np.linspace(a, b, n+1)
def skin_(M, a, b, prof, c, inward=True, **k):
    """a stretch of wall and ceiling: prof is a line of (u, z) from the left foot over the top to the right foot"""
    S = cuts(M, a, b); pr = np.asarray(prof, float); G = np.array([M.P(np.column_stack([np.full(len(pr), s), pr])) for s in S]); T = _q(G, close=False); q = Soup(T, c, **{'smooth': 40, 'ink': 60, 'hull': 0, **k})
    m = M.P([((a+b)/2, 0, 1.4)])[0]; f = q.fn(); inn = ((m-q.cen())*f).sum(1) > 0; return q if inn.mean() > .5 == inward else q.flip()
def pin(prof, d):
    """the same line, d metres further in"""
    p = np.asarray(prof, float); e = np.gradient(p, axis=0); e /= np.linalg.norm(e, axis=1, keepdims=True); return p+np.stack([e[:, 1], -e[:, 0]], 1)*d
def hoop(M, s, w, prof, d0, d1, c, **k):
    """a rib that follows the wall: from d0 (behind it) to d1 (proud of it)"""
    A, B = pin(prof, d0), pin(prof, d1); h = w/2; b = min(.05, w*.2); R = []
    for i in range(len(A)): a, q = A[i], B[i]; R.append(M.P([(s-h, *a), (s-h, *(q+(a-q)*b*3)), (s-h+b, *q), (s+h-b, *q), (s+h, *(q+(a-q)*b*3)), (s+h, *a)]))
    return fix_out(loft(R, c, **{'smooth': 30, 'ink': 40, **k}))
def tprof(w=2.3, h=3.5, n=9, foot=.10):
    """the section of a corridor: walls that become a ceiling without telling you when"""
    a = np.linspace(math.pi, 0, n); c, s = np.cos(a), np.sin(a); k = 2.7; m = (np.abs(c)**k+np.abs(s)**k)**(-1/k); z0 = .9; return np.array([(-w+foot, 0), (-w, .35), *zip(c*m*w, z0+s*m*(h-z0)), (w, .35), (w-foot, 0)])
def floor_(M, a, b, us, cols, z=0., **k):
    """long strips of floor: us are the edges, left to right"""
    o = []
    for u0, u1, c in zip(us[:-1], us[1:], cols):
        n = max(1, int(math.ceil(abs(u1-u0)/1.1))); g = np.linspace(u0, u1, n+1); S = cuts(M, a, b); G = np.array([M.P(np.column_stack([np.full(len(g), s), g, np.full(len(g), z)])) for s in S]); q = Soup(_q(G, close=False), c, smooth=60, ink=180, hull=0, line=0); q = q if q.fn()[0, 2] > 0 else q.flip(); o.append(q)
    return o
def wayline(W, M, a, b, u, z, w=.7): W.line(I, M.P(np.column_stack([cuts(M, a, b), np.full(len(cuts(M, a, b)), u), np.full(len(cuts(M, a, b)), z)])), w)
def waywall(W, M, a, b, u, z0, z1, th=.4, tag='wall'):
    """solid wall along the way, from u outwards"""
    S = cuts(M, a, b); g = 1 if u > 0 else -1
    for p, q in zip(S[:-1], S[1:]): W.col(I, M.P([(p, u, 0), (q, u, 0), (q, u+g*th, 0), (p, u+g*th, 0)])[:, :2], z0, z1, tag)
def waydeck(W, M, a, b, u0, u1, z0, z1, tag='wall'):
    S = cuts(M, a, b)
    for p, q in zip(S[:-1], S[1:]): W.col(I, M.P([(p, u0, 0), (q, u0, 0), (q, u1, 0), (p, u1, 0)])[:, :2], z0, z1, tag)
def pill(W, F, L=1.1, w=.42, k=.85, r=5.2, c='lampglow', drop=.0, lamp=True):
    """a soft-ended light let into whatever is overhead"""
    o = rrect(L, w, w*.49, 4); W.add(F, loft([ring(o*V(1.10, 1.24), -.015), ring(o*V(1.10, 1.24), .06)], 'mribdk', smooth=30, hull=.5, line=.6), loft([ring(o, -.045), ring(o, .0)], c, glow=1, line=.7, hull=.3)); W.glowat(F, (0, 0, -.10), .8)
    if lamp: W.lamp(F, (0, 0, -.32), r, k)
def stripe(W, F, L=.9, w=.15, k=.5, r=4., lamp=True):
    """a long light set in a rib; F's front is where it shines"""
    o = rrect(w, L, w*.49, 3); f = lambda p, y0, y1, c, **q: front(np.asarray(p)+V(0, 0), y0, y1, c, **q); W.add(F, f(o*V(1.6, 1.14), -.03, .04, 'mribdk', smooth=30, hull=.5, line=.6), f(o, -.055, -.02, 'lampglow', glow=1, hull=.2, line=.6)); W.glowat(F, (0, -.1, 0), .55)
    if lamp: W.lamp(F, (0, -.35, 0), r, k)
def sidelight(W, G, x, z=1.25, h=.62): W.add(G, bevel(box(.15, .12, h+.18, 'mribdk'), .04).move(x, -.02, z-h/2-.09), bevel(box(.095, .10, h*.78, 'clamp'), .03).move(x, -.06, z-h*.39))
DIGIT = {'0': [(0, 0), (1, 0), (1, 2), (0, 2), (0, 0)], '1': [(.2, 1.5), (.6, 2), (.6, 0)], '2': [(0, 1.7), (.3, 2), (.8, 2), (1, 1.6), (0, 0), (1, 0)], '3': [(0, 2), (1, 2), (.45, 1.15), (1, .7), (.7, 0), (0, .1)], '4': [(.8, 0), (.8, 2), (0, .6), (1.05, .6)], '5': [(1, 2), (.1, 2), (.1, 1.15), (.8, 1.2), (1, .6), (.7, 0), (0, .1)], '6': [(.9, 2), (.1, 1), (0, .4), (.4, 0), (1, .35), (.8, 1), (.1, .9)], '7': [(0, 2), (1, 2), (.4, 0)], '9': [(.1, 0), (.9, 1), (1, 1.6), (.6, 2), (0, 1.65), (.2, 1), (.9, 1.1)], '8': [(.5, 1.02), (.12, 1.2), (.08, 1.7), (.3, 2), (.7, 2), (.92, 1.7), (.88, 1.2), (.5, 1.02), (.06, .8), (0, .3), (.25, 0), (.75, 0), (1, .3), (.94, .8), (.5, 1.02)], 'L': [(0, 2), (0, 0), (.9, 0)]}
def digits(t, h, c='black', r=.018, gap=1.5, y=0.):
    k = h/2; w = (len(t)-1)*gap*k+k; return [plate(LineString([(-w/2+i*gap*k+x*k*.95, z*k) for x, z in DIGIT[d]]).buffer(r, quad_segs=2), 0, .008, c, hull=0, line=0).rot('x', 90).move(0, y+.008, 0) for i, d in enumerate(t)]
def pod(W, G, num, col='coral', name=None, w=1.75, h=2.32, depth=.80, W_=1.92, H_=3.05, lock=True, dark=False, open_=None):
    """a front door with its own porch: a thick chamfered hood, a light in the soffit, teal frame, two sliding leaves.
    G: on the floor at the line of the wall, front (-y) facing the corridor"""
    o = np.array([(-W_, 0), (W_, 0), (W_, H_-.62), (W_-.55, H_), (-W_+.55, H_), (-W_, H_-.62)]); i = crect(-w/2-.34, w/2+.34, -.2, h+.40, (.001, .62)); body = bevel(cut(front(o, -depth, .16, 'mwall'), front(i, -depth-.5, -.06, 'mwalllt')), .10, 1, ang=40, ink=34); f = body.fn(); body.paint('mwalllt', (body.cen()[:, 1] < -depth+.02)); W.add(G, cut(body, front(octway(w+.06, h+.03), -1, 1, 'mwalldk')))
    O = octway(w+.44, h+.24); W.add(G, frame2(O, octway(w, h), -.14, .22, 'mteal', back=True, ink=34)); W.add(G, front(at(crect(-w/2, w/2, -.02, .02, .005)), -.2, .2, 'mribdk', hull=0))
    if name: leaves(w, h, col, name, W, G, lock=lock); W.node_zone[name+'L'] = W.node_zone[name+'R'] = W.zone
    for g in (-1, 1): sidelight(W, G.sub(0, -.09), g*(w/2+.13))
    W.add(G, bevel(box(.62, .42, .05, 'mribdk'), .02).move(0, -.50, h+.36)); pill(W, G.sub(0, -.46, 0, h+.42), .78, .30, .35 if dark else .75, 3.6, lamp=not dark, c='mwalldk' if dark else 'lampglow')
    if num:
        P = G.sub(w/2+.62, -depth-.0, 0, 1.92); W.add(P, front(crect(-.27, .27, 0, .30, .07), -.05, .02, 'mribdk', ink=40), front(crect(-.235, .235, .035, .265, .05), -.068, -.03, 'mwalldk' if dark else 'cream3', glow=0 if dark else 1, hull=0), *[q.move(0, 0, .07) for q in digits(num, .15, r=.017, y=-.076)])
        P = G.sub(w/2+.62, -depth, 0, 1.28); W.add(P, bevel(front(crect(-.16, .16, 0, .46, .06), -.09, .02, 'mwalldk', ink=34), .02), *[cyl(.018, .02, 'mribdk', 6, hull=0, line=0).rot('x', 90).move(-.06+.04*(k % 4), -.088, .30+.04*(k//4)) for k in range(8)], cyl(.062, .05, 'mribdk', 12).rot('x', 90).move(0, -.06, .14), cyl(.044, .05, 'neonamber', 12, glow=1, hull=0).rot('x', 90).move(0, -.075, .14)); W.anchor('bell'+num, G, (w/2+.62, -depth-.45, 1.42))
        W.anchor('door'+num, G, (0, -depth-.1, 1.5))
    # solid cheeks, and the lintel
    for g in (-1, 1): W.cbox(G, g*(w/2+.34+W_)/2, -depth/2+.05, W_-w/2-.30, depth+.1, 0, H_, 'wall'); W.cbox(G, g*(w/2+.17), .02, .34, .36, 0, H_, 'wall')
    W.cbox(G, 0, .02, w, .36, h, H_, 'wall'); return G
def parcelpipe(W, G, x, h=3.0, name=None):
    """the pneumatic post, and its little hatch"""
    glass_(W, G, tube(crom([(x, -.16, .92), (x, -.16, 1.35), (x+.10, -.16, 1.7), (x+.10, -.16, 2.2), (x, -.14, 2.7), (x-.10, .1, h)], 4), .155, 'glassblue', 10, smooth=80, ink=180, line=0)); W.add(G, bevel(front(crect(x-.27, x+.27, .52, .98, .09), -.36, .02, 'mwalldk', ink=34), .03), bevel(box(.32, .10, .16, 'clamp'), .03).move(x, -.37, .66), *[cyl(.20, .12, 'clamp', 12, bev=.02).move(x+d, -.16, z) for d, z in ((0, .98), (.10, 1.95))], *[cyl(.19, .06, 'mriblt', 12).move(x+d, -.16, z) for d, z in ((.10, 1.7), (.06, 2.42))])
    W.cbox(G, x, -.16, .5, .4, 0, 1.0, 'low')
def bollard2(W, F, h=.82): W.add(F, cyl(.165, h-.36, 'mriblt', 12, bev=.02), cyl(.15, .24, 'lampglow', 12, glow=1).move(0, 0, h-.36), lathe([(.17, h-.12), (.18, h-.08), (.165, h), (.10, h+.05)], 'mrib', 12, smooth=40)); W.ccyl(F, 0, 0, .17, 0, h, 'low'); W.lamp(F, (0, 0, h-.24), 3.0, .50); W.glowat(F, (0, 0, h-.24), .8)
def tubplant(W, F, L=1.8, w=.75, h=.46, kinds=(0, 1), seed=0, c='mwalllt'):
    """a soft-cornered planter with something in it that is doing well"""
    o = rrect(L, w, min(w, L)*.42, 3); W.add(F, loft([ring(o*V(.90, .86), 0), ring(o*V(.92, .88), .07), ring(o, .12), ring(o, h-.05), ring(o*V(.985, .97), h), ring(o*V(.90, .82), h), ring(o*V(.89, .80), h-.09)], ['mribdk', 'mribdk', c, c, c, c], caps=(False, False), smooth=40, ink=46), plate(Polygon(o*V(.9, .82)), h-.1, h-.09, 'soil', hull=0, line=0)); W.cbox(F, 0, 0, L, w, 0, h, 'low'); n = max(1, int(L/.62))
    for i in range(n):
        x = (i-(n-1)/2)*L*.80/max(n, 1); K = F.sub(x, 0, seed*50+i*97, h-.12); k = kinds[(i+seed) % len(kinds)]
        (leafy(W, K, .62, 'leaf', 7, seed+i, 'leafblue') if k == 0 else curl_plant(W, K, .58, 'fern', 'coral', seed+i) if k == 1 else leafy(W, K, .8, 'leafblue', 6, seed+i, 'fern') if k == 2 else bulb_plant(W, K, .6, 'leafblue', 'petal', 3, seed+i))
def handrail(W, M, a, b, u, z, h=1.02, c='mustard', posts=2.1, glass=True, hc=.045, pc='mriblt'):
    S = cuts(M, a, b); L = lambda dz: M.P(np.column_stack([S, np.full(len(S), u), np.full(len(S), z+dz)])); W.add(I, tube(L(h), hc, c, 8, smooth=70, ink=180), tube(L(.10), .025, pc, 6, smooth=70, ink=180)); n = max(1, int(round((b-a)/posts)))
    for i in range(n+1): p = M.P([(a+(b-a)*i/n, u, z)])[0]; W.add(I, cyl(.028, h, pc, 6).move(*p))
    if glass: G = np.array([L(.12), L(h-.07)]).transpose(1, 0, 2); glass_(W, I, Soup(_q(G, close=False), 'window', smooth=70, ink=180, line=0, hull=0))
    waywall(W, M, a, b, u, z, z+h, .06*(1 if u > 0 else 1), 'low')
def octface(w, h, z=0., ch=.5): return crect(-w/2, w/2, z, z+h, ch)
def armchair(W, F, c='rust', ck='rustdk'): W.add(F, soft_(.86, .80, .30, ck, .08).move(0, 0, .10), soft_(.62, .62, .16, c, .06).move(0, -.06, .36), soft_(.86, .22, .56, c, .09).move(0, .30, .36), *[soft_(.17, .74, .36, c, .07).move(g*.36, -.02, .30) for g in (-1, 1)]); W.cbox(F, 0, 0, .86, .8, 0, .45, 'low'); W.cbox(F, 0, .3, .86, .24, 0, .92, 'low')

def moonlamp(W, F, x, y, z, R=1.5, k=1.):
    """the round light over the big sofa: half the ceiling, all of the evening. z: the ceiling"""
    n = 36; W.add(F, lathe([(R-.42, -.06), (R-.36, -.24), (R-.06, -.26), (R+.08, -.12), (R+.10, .0)], ['mwall', 'mwalllt', 'mwalllt', 'mwalldk'], n, caps=(False, False), smooth=30, ink=40).move(x, y, z), plate(Polygon(circ(R-.40, n)), -.13, -.06, 'lampglow', bottom=True, glow=1, line=0, hull=0).move(x, y, z), lathe([(R+.10, -.03), (R+.42, -.03), (R+.46, .0)], 'mribdk', n, caps=(False, False), smooth=30, ink=60, hull=.5).move(x, y, z))
    W.lamp(F, (x, y, z-.5), 7.2, .95*k); W.glowat(F, (x, y, z-.3), 2.4)
