"""Light bake and export, shared by every district. A district builds a World, a ground Model and a dome Model, then calls bake() and export()."""
import os, sys, time, json
import shapely, kit
from PIL import Image
from scene import *
from arch import *
OUT = os.environ.get('OUT') or os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'public', 'assets'); DRAFT = '--draft' in sys.argv; FAST = DRAFT or '--fast' in sys.argv; T0 = time.time()
KEY = V(.50, -.22, .80); KEY /= np.linalg.norm(KEY)
def say(*a): print('%5.1fs' % (time.time()-T0), *a, flush=True)

def _shade_job(a):
    P, _ = a; b = kit._B['b']; o = np.empty(len(P)); k = Vector(KEY); far = kit._B.get('reach', 30)
    for i in range(len(P)): o[i] = b.ray_cast(Vector(P[i]), k, far)[3] is None
    return o
def bake(W, G, dm, height, inside, rect, ground='ground.png', heights='height.png'):
    """vertex occlusion and lamp warmth, the ground light map (warmth, key light, occlusion) and the height map (centimetres, 0 to 2.55 m)"""
    from scipy.ndimage import gaussian_filter
    W.static.build(1.4); G.build(3.0); dm.build(9.0)
    if '--stats' in sys.argv:
        from collections import Counter
        n0, n1 = Counter(), Counter()
        for q in W.static.parts: k = NAMES[q.c[0]]; n0[k] += len(q.P); n1[k] += 1
        print([(k, v, n1[k]) for k, v in n0.most_common(40)]); print('sum before tess', sum(n0.values()))
    say('built', len(W.static.P), 'static tris', len(W.static.L), 'lines', len(G.P), 'ground', len(dm.P), 'dome')
    ALL = np.concatenate([W.static.P[W.static.F[:, 0, 2] < .5], G.P]); kit.bvh_of(ALL); kit._B['reach'] = getattr(W, 'reach_', 30); LM = np.array([l[:5] for l in W.lamps])
    up, un, inv = uniq(W.static.P, W.static.N); say(len(up), 'unique verts'); rays = 10 if FAST else 30
    ao = np.ones(len(up)) if DRAFT else par(kit._ao_job, up, un, rays, 1.5); W.static.AO = np.clip(1-(1-ao[inv])*1.05, .22, 1).reshape(-1, 3); say('ao')
    wm = np.zeros(len(up)) if DRAFT else par(kit._lamp_job, up, un, LM); W.static.F[..., 0] = np.clip(wm[inv], 0, 1).reshape(-1, 3); say('lamps', len(LM))
    X0, Y0, SX, SY = rect; N = 512 if FAST else 1536; gx, gy = np.meshgrid(X0+(np.arange(N)+.5)/N*SX, Y0+(np.arange(N)+.5)/N*SY); hh = height(gx, gy)
    if not DRAFT:
        pts = np.stack([gx, gy, hh+.03], -1).reshape(-1, 3); ins = shapely.contains_xy(inside.buffer(.5), pts[:, 0], pts[:, 1]); nn = np.tile(V(0, 0, 1), (len(pts), 1)); sun = np.ones(len(pts)); sun[ins] = par(_shade_job, pts[ins], nn[ins], chunks=32); say('key shadow')
        # warmth and occlusion are soft: every other texel will do
        sub = np.zeros((N, N), bool); sub[::2, ::2] = True; sb = sub.reshape(-1) & ins; w2 = np.zeros(len(pts)); a2 = np.ones(len(pts)); w2[sb] = par(kit._lamp_job, pts[sb], nn[sb], LM, chunks=32); say('ground lamps'); a2[sb] = par(kit._ao_job, pts[sb], nn[sb], 10 if FAST else 22, 1.3, chunks=32); say('ground ao')
        upz = lambda a, s: gaussian_filter(np.repeat(np.repeat(a.reshape(N, N)[::2, ::2], 2, 0), 2, 1), s)
        img = np.stack([np.clip(upz(w2, 1.6), 0, 1), gaussian_filter(sun.reshape(N, N), .8), np.clip(upz(a2, 1.3), .25, 1)], -1); Image.fromarray((img[::-1]*255).round().astype(np.uint8)).save(OUT+'/'+ground, optimize=True)    # row 0 = far north = smallest z
    elif not os.path.exists(OUT+'/'+ground): Image.fromarray(np.tile(np.array([[[60, 255, 255]]], np.uint8), (8, 8, 1))).save(OUT+'/'+ground)
    hs = height(*np.meshgrid(X0+(np.arange(1024)+.5)/1024*SX, Y0+(np.arange(1024)+.5)/1024*SY)); Image.fromarray((np.clip(hs, 0, 2.55)*100).round().astype(np.uint8)[::-1]).save(OUT+'/'+heights, optimize=True); say('maps')

def selfao(m, floor=None, far=.9):
    """occlusion for something that moves: only its own shape, and a floor if it has one"""
    P = m.P if floor is None else np.concatenate([m.P, np.array([[(-9, -9, floor), (9, -9, floor), (9, 9, floor)], [(-9, -9, floor), (9, 9, floor), (-9, 9, floor)]], float)]); kit.bvh_of(P); u, n_, iv = uniq(m.P, m.N); a = par(kit._ao_job, u, n_, 12 if FAST else 28, far, chunks=8); m.AO = np.clip(1-(1-a[iv]), .3, 1).reshape(-1, 3)
def loose(path, parts, tess=9, floor={}):
    """a file of named movable models: {name: list of soups}"""
    g = GLB()
    for n, q in parts.items(): m = Model(); m.add(*flat(q)); m.build(tess); selfao(m, *floor.get(n, ())); g.add(n, m)
    g.save(OUT+'/'+path)
def export(W, G, dm, rect, glb):
    """static geometry in chunks, windows, clear glass and the district's own moving nodes"""
    X0, Y0 = rect[:2]
    def chunks(m, name, g, size=20.):
        c = m.P.mean(1)[:, :2]; k = np.floor((c-V(X0, Y0))/size).astype(int); l = m.L.mean(1)[:, :2]; kl = np.floor((l-V(X0, Y0))/size).astype(int)
        fine = .75 if name == 'town' else -1          # handles, taps, flowerpots, letterbox flags: kept apart, so that from the far end of the street they needn't be drawn
        for i, j in sorted({tuple(x) for x in k[m.GP == 0]}):
            at, al = (k == (i, j)).all(1) & (m.GP == 0), (kl == (i, j)).all(1) & (m.GL == 0); g.add('%s_%d_%d' % (name, i, j), m, at & (m.SP >= fine), al & (m.SL >= fine))
            if (at & (m.SP < fine)).any(): g.add('town_bits_%d_%d' % (i, j), m, at & (m.SP < fine), al & (m.SL < fine))
        for r in sorted(set(m.GP[m.GP > 0].astype(int))): g.add('room_%d' % r, m, m.GP == r, m.GL == r)
    g = GLB(); chunks(W.static, 'town', g, 15.); chunks(G, 'ground', g, 24.); chunks(dm, 'dome', g, 24.)
    P, N_, S_, C, F_, A_ = [], [], [], [], [], []
    if not W.win.parts: W.window(Frame(0, 0, 0, -60), panel(rectp(.1, .1), 0, 'window'))
    for q in W.win.parts: m = Model(); m.add(q); m.build(9); m.F[..., 0] = q.win/255; P.append(m.P); N_.append(m.N); S_.append(m.S); C.append(m.C); F_.append(m.F); A_.append(m.AO)
    w = Model(); w.P, w.N, w.S, w.C, w.F, w.AO = map(np.concatenate, (P, N_, S_, C, F_, A_)); w.L = np.zeros((0, 2, 3)); w.LW = np.zeros((0, 2, 2)); g.add('windows', w)
    if any(len(q) == 2 for q in W.glass): sg = Model(); [sg.add(q[1], xf=q[0]) for q in W.glass if len(q) == 2]; sg.build(9); g.add('shopglass', sg, ink=False)
    if W.panes:
        # smart glass: uv is metres from the middle of the pane; colour carries number, half width, half height and kind
        m = Model(); n = [len(q[0]) for q in W.panes]; m.P = np.concatenate([q[0] for q in W.panes]); f = np.cross(m.P[:, 1]-m.P[:, 0], m.P[:, 2]-m.P[:, 0]); f /= np.linalg.norm(f, axis=1, keepdims=True); m.N = np.repeat(f[:, None], 3, 1); m.S = m.N.copy(); m.AO = np.repeat([q[4]*20/255 for q in W.panes], n)[:, None].repeat(3, 1)
        m.C = np.repeat(np.array([[q[2], min(q[3][0]*30, 255), min(q[3][1]*60, 255)] for q in W.panes], float), n, 0)[:, None].repeat(3, 1); m.F = np.zeros((len(m.P), 3, 4)); m.L = np.zeros((0, 2, 3)); m.LW = np.zeros((0, 2, 2)); g.add('panes', m, uv=np.concatenate([q[1] for q in W.panes]), ink=False)
    if W.bubble: bb = Model(); [bb.add(q, xf=F) for F, q in W.bubble]; bb.build(9); g.add('bubbles', bb, ink=False)
    if W.water: ww = Model(); [ww.add(q, xf=F) for F, q in W.water]; ww.build(9); g.add('waters', ww, ink=False)
    if hasattr(W, 'more'): W.more(g)
    for i, (key, (made, k, h, at)) in enumerate(W.inst.items()):       # everything that grows, modelled once; the game puts it wherever it was planted
        m = Model(); f = lambda q, k=k, h=h: np.clip(q[:, 2]/h, 0, 1)**1.6*k
        for q in made[0]: q = q.copy(); q.sway = f; m.add(q)
        for l in made[1]: m.line(np.asarray(l), 1.25, sway=f)
        m.build(9); selfao(m, 0.); g.add('plant_%d' % i, m)
    for n, (m, piv, yaw) in W.dyn.items(): m.build(1.2); selfao(m); m.F[..., 0] = getattr(W, 'warmth', {}).get(n, 0); g.add(n, m, t=tuple(piv), extras={'yaw': math.radians(yaw)})
    for q in W.glass:
        if len(q) == 3: m = Model(); m.add(q[1]); m.build(9); g.add(q[2]+'_glass', m, t=tuple(W.dyn[q[2]][1]), extras={'yaw': math.radians(W.dyn[q[2]][2])}, ink=False)
    g.save(OUT+'/'+glb); say('town')
def describe(W, D, rect, path, **more):
    """everything the game needs to know that isn't a triangle"""
    X0, Y0, SX, SY = rect; json.dump(dict(cols=W.cols, anchors=W.anch, glow=W.glow, windows=W.nwin, rect=[X0, -(Y0+SY), SX, SY], dome=dict(c=[D.c[0], -D.c[1]], r=D.r.tolist(), h=D.h), **more, indoors=[dict(p=[g3((*q[:2], 0))[::2] for q in f(np.column_stack([p, np.zeros(len(p))]))], y0=round(z0-.2, 2), y1=round(z1, 2)) for f, p, z0, z1 in W.floors], tubes=W.tubes, **({'plants': [q[3] for q in W.inst.values()]} if W.inst else {}), **({'swim': [g3(q) for q in W.swim]} if hasattr(W, 'swim') else {}), **({'arrow': W.arrow} if hasattr(W, 'arrow') else {}), lamps=[[round(float(x), 2) for x in (l[0], l[2], -l[1], l[3], l[4], *l[5:])] for l in W.lamps]), open(OUT+'/'+path, 'w'), separators=(',', ':')); say('done', len(W.cols), 'colliders', W.nwin, 'windows')
