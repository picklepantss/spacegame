"""Real light, traced once and mixed live. Run after a place has been built:  python art/light.py town [--h .5 --rays 64]
Reads <place>.glb and <place>.json, follows every lamp, screen, neon tube and lit window through the finished geometry (with two bounces, so an
orange sofa warms the wall behind it), and writes <place>.light.bin: for each group of lamps, the colour arriving at every half metre of air and
the direction most of it comes from. The game adds the groups together, so any of them can be dimmed, tinted or switched off. Needs: pip install embreex"""
import json, os, struct, sys, time
import numpy as np
from multiprocessing import get_context
from scipy.ndimage import gaussian_filter
from embreex import rtcore_scene as rtcs
from embreex.mesh_construction import TriangleMesh
A = os.environ.get('OUT') or os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'public', 'assets'); T0 = time.time()
def say(*a): print('%5.1fs' % (time.time()-T0), *a, flush=True)
def arg(k, d): return type(d)(sys.argv[sys.argv.index(k)+1]) if k in sys.argv else d
lin = lambda c: np.power(np.clip(c, 0, 1), 2.2)

GLASS = ('panes', 'shopglass', 'bubbles', 'waters', 'windows'); SKIP = ('_glass',)
def read_glb(path):
    """every triangle: position, colour, glow, and which node it came from"""
    d = open(path, 'rb').read(); n = struct.unpack('<I', d[12:16])[0]; j = json.loads(d[20:20+n]); b = d[28+n:]; V, T = j['bufferViews'], {5120: np.int8, 5121: np.uint8, 5123: np.uint16, 5125: np.uint32, 5126: np.float32}; K = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}
    def acc(i):
        a = j['accessors'][i]; v = V[a['bufferView']]; t = T[a['componentType']]; k = K[a['type']]; sz = np.dtype(t).itemsize; st = v.get('byteStride') or k*sz; o = v.get('byteOffset', 0)+a.get('byteOffset', 0)
        r = np.frombuffer(b, np.uint8, count=st*(a['count']-1)+k*sz, offset=o); r = np.lib.stride_tricks.as_strided(r, (a['count'], k*sz), (st, 1)); return np.ascontiguousarray(r).view(t).reshape(-1, k)
    P, C, G, W, N = [], [], [], [], []
    for x in j['nodes']:
        if 'mesh' not in x or x['name'].endswith('__ink') or x['name'].startswith('plant_'): continue
        for p in j['meshes'][x['mesh']]['primitives']:
            if p.get('mode', 4) != 4: continue
            at = p['attributes']; I = acc(p['indices']).reshape(-1, 3).astype(int); q = acc(at['POSITION']).astype(float); y = x.get('extras', {}).get('yaw', 0)
            if y: q = np.column_stack([q[:, 0]*np.cos(y)+q[:, 2]*np.sin(y), q[:, 1], -q[:, 0]*np.sin(y)+q[:, 2]*np.cos(y)])
            q = q+np.array(x.get('translation', (0, 0, 0))); c = acc(at['COLOR_0'])[:, :3]/255.; f = acc(at['_FX'])
            P.append(q[I]); C.append(c[I[:, 0]]); G.append(f[I[:, 0], 2] > 127); W.append(f[I[:, 0], 0]); N += [x['name']]*len(I)
    return np.concatenate(P), np.concatenate(C), np.concatenate(G), np.concatenate(W), np.array(N)

def fib(n):
    i = np.arange(n)+.5; z = 1-2*i/n; r = np.sqrt(1-z*z); a = np.pi*(1+5**.5)*i; return np.stack([r*np.cos(a), z, r*np.sin(a)], 1)
def rots(n, rng):
    q = rng.normal(size=(n, 4)); q /= np.linalg.norm(q, axis=1, keepdims=True); w, x, y, z = q.T
    return np.stack([1-2*(y*y+z*z), 2*(x*y-z*w), 2*(x*z+y*w), 2*(x*y+z*w), 1-2*(x*x+z*z), 2*(y*z-x*w), 2*(x*z-y*w), 2*(y*z+x*w), 1-2*(x*x+y*y)], 1).reshape(-1, 3, 3)

S = {}
def trace(ix):
    """first look: what each point of air can see. Which triangle, how far, and whether we are inside something"""
    X, D, sc = S['X'][ix], S['dirs'], S['scene']; R = S['rot'][ix]; d = np.einsum('nij,kj->nki', R, D).astype(np.float32); o = np.repeat(X[:, None], len(D), 1).astype(np.float32)
    h = sc.run(o.reshape(-1, 3), d.reshape(-1, 3), output=1); pr = h['primID'].reshape(len(ix), -1).astype(np.int32); t = h['tfar'].reshape(len(ix), -1).astype(np.float32); back = np.einsum('nki,nki->nk', S['ng'][np.maximum(pr, 0)], d) > 0; return pr, t, (back & (pr >= 0)).mean(1).astype(np.float32)
def direct(ix):
    """straight from the lamps, with soft shadows"""
    X = S['X'][ix]; E = np.zeros((len(ix), S['nl'], 3), np.float32); D = np.zeros((len(ix), S['nl'], 3), np.float32); rng = np.random.default_rng(ix[0]); J = 5
    for (p, r, k, g, c) in S['lamps']:
        e = p-X; d2 = (e**2).sum(1); m = np.nonzero(d2 < r*r)[0]
        if not len(m): continue
        jit = rng.normal(size=(len(m), J, 3))*.09; q = (p+jit-X[m][:, None]); l = np.linalg.norm(q, axis=2); u = q/np.maximum(l, 1e-4)[..., None]; o = np.repeat(X[m][:, None], J, 1)
        hit = S['scene'].run(o.reshape(-1, 3).astype(np.float32), u.reshape(-1, 3).astype(np.float32), dists=np.maximum(l-.32, .02).reshape(-1).astype(np.float32), query='OCCLUDED').reshape(len(m), J); vis = (hit < 0).mean(1) if hit.min() < 0 else 1-(hit != 0).mean(1)
        d = np.sqrt(d2[m]); I = k*vis*(1-(d/r)**4)**2/(1+(d/(.30*r))**2); E[m, g] += I[:, None]*c; D[m, g] += (I/np.maximum(d, .1))[:, None]*e[m]
    return E, D
def gather(ix):
    """light from everything that glows, and light that has already bounced once"""
    pr, t = S['pr'][ix], S['t'][ix]; d = np.einsum('nij,kj->nki', S['rot'][ix], S['dirs']); hit = pr >= 0; P = np.maximum(pr, 0); k = pr.shape[1]; out = np.zeros((len(ix), S['nl'], 3), np.float32); dr = np.zeros((len(ix), S['nl'], 3), np.float32); lw = np.array([.3, .59, .11])
    if S['pass'] == 0:
        e = S['emit'][P]*hit[..., None]; g = S['eg'][P]
        for l in range(S['nl']): w = e*(g == l)[..., None]; out[:, l] = w.sum(1)/k; dr[:, l] = np.einsum('nk,nki->ni', w@lw, d)/k
        return out, dr
    q = S['X'][ix][:, None]+np.where(hit, t, 0)[..., None]*d-d*.30; q[..., 1] -= (q[..., 1] > S['gap'][1])*(S['gap'][1]-S['gap'][0]); v = np.floor((q-S['o'])/S['h']).astype(int); v = np.clip(v, 0, np.array(S['dim'])-1); c = v[..., 0]*S['dim'][1]*S['dim'][2]+v[..., 1]*S['dim'][2]+v[..., 2]; al = S['alb'][P]*(hit & ~S['glow'][P])[..., None]
    for l in range(S['nl']): w = al*S['V'][c, l]; out[:, l] = w.sum(1)/k; dr[:, l] = np.einsum('nk,nki->ni', w@lw, d)/k
    return out, dr
def par(f, n, pool, m=48): r = pool.map(f, np.array_split(np.arange(n), m)); return [np.concatenate([x[i] for x in r]) for i in range(len(r[0]))]

def bake(place, layers, group, h, rays, warm, y0, y1, boost=lambda c, n: 1., rect=None, gap=(1e4, 1e4), skymax=None, also=None):
    """gap: a height nobody goes to, left out of the file. also: another place, and which parts of it to bring along"""
    J = json.load(open(f'{A}/{place}.json')); P, C, G, W, N = read_glb(f'{A}/{place}.glb')
    if 'sign' in J['anchors']: a = J['anchors']['sign']; k = np.isin(N, ('pizza', 'pizzaring')); y = a['yaw']; q = P[k]; P[k] = np.stack([q[..., 0]*np.cos(y)+q[..., 2]*np.sin(y), q[..., 1], -q[..., 0]*np.sin(y)+q[..., 2]*np.cos(y)], -1)+np.array(a['p'])       # the pizza hangs on the roof. It isn't lying in the road
    if also:
        J2 = json.load(open(f'{A}/{also[0]}.json')); T = read_glb(f'{A}/{also[0]}.glb'); k = also[1](T[0].mean(1).T); P, C, G, W, N = [np.concatenate([a, b[k]]) for a, b in zip((P, C, G, W, N), T)]; near = lambda p: bool(also[1](np.array(p[:3], float)[:, None])[0]); J['lamps'] += [l for l in J2['lamps'] if near(l)]; J['glow'] += [q for q in J2['glow'] if near(q['p'])]
    say(len(P), 'triangles,', G.sum(), 'of them glowing,', len(J['lamps']), 'lamps')
    see = np.isin(N, GLASS) | np.char.endswith(N, '_glass'); lit = (N == 'windows') & (W % 7 != 3)
    keep = ~see | lit; P, C, G, N, W = P[keep], C[keep], G[keep] | lit[keep], N[keep], W[keep]; ng = np.cross(P[:, 1]-P[:, 0], P[:, 2]-P[:, 0]); ng /= np.maximum(np.linalg.norm(ng, axis=1, keepdims=True), 1e-12); say('odd', int((~np.isfinite(ng)).sum()), int((~np.isfinite(P)).sum()))
    S['gap'] = gap; X0, Z0, SX, SZ = rect or J['rect']; dim = (int(np.ceil(SX/h)), int(np.ceil((y1-y0)/h)), int(np.ceil(SZ/h))); g = np.stack(np.meshgrid(*[np.arange(k) for k in dim], indexing='ij'), -1).reshape(-1, 3); o = np.array([X0, y0, Z0]); X = o+(g+.5)*h; X[:, 1] += (X[:, 1] > gap[0])*(gap[1]-gap[0]); rng = np.random.default_rng(5)
    sc = rtcs.EmbreeScene(); TriangleMesh(sc, P.astype(np.float32)); cen = P.mean(1); em = np.zeros((len(P), 3), np.float32); em[G] = lin(C[G])*np.array([boost(c, n) for c, n in zip(C[G], N[G])])[:, None]
    S.update(X=X, dirs=fib(rays), rot=rots(len(X), rng), scene=sc, ng=ng, nl=len(layers), emit=em, glow=G, alb=lin(C)*.92, isdome=np.char.startswith(np.asarray(N, dtype=str), 'dome'), o=o, h=h, dim=dim); say('grid', dim, len(X)); mp = get_context('fork')
    with mp.Pool(4) as pool: S['pr'], S['t'], ins = par(trace, len(X), pool); say('seen')
    P0 = np.maximum(S['pr'], 0); dy = np.einsum('ni,ki->nk', S['rot'][:, 1], S['dirs']); sky = (((S['pr'] < 0) | S['isdome'][P0]) & (dy > .05))*np.clip(dy*1.4, 0, 1); sky = sky.sum(1)/rays; sky = np.minimum(sky/(skymax or np.percentile(sky, 99.5)), 1.); sg = gaussian_filter(sky.reshape(dim), .8); del P0, dy
    def open_at(p): p = np.array(p, float); p[1] -= (p[1] > gap[1])*(gap[1]-gap[0]); i = np.clip(((p-o)/h).astype(int), 0, np.array(dim)-1); return sg[tuple(i)]
    S['eg'] = np.array([layers.index(group(c, n, col, open_at(c))) if gl else 0 for c, n, col, gl in zip(cen, N, C, G)]); at_ = lambda p: layers.index(group(np.array(p[:3], float), 'lamp', None, open_at(p[:3]))); tint = lambda c: lin(np.array([int(c[i:i+2], 16) for i in (1, 3, 5)])/255.)
    S['lamps'] = [(np.array(l[:3]), l[3], l[4], at_(l), np.array(warm[layers[at_(l)]])) for l in J['lamps']]
    S['lamps'] += [(np.array(g['p']), 4.4, .42, at_(g['p']), .7 * tint(g['c']) + .3 * tint(g['c']).mean()) for g in J['glow'] if g['s'] < .36]      # fairy lights, each in its own colour
    from collections import Counter; say('lamps in', dict(Counter(layers[l[3]] for l in S['lamps'])))
    with mp.Pool(4) as pool: E, D = par(direct, len(X), pool); say('lamps')
    ok = ins < .42; bad = ~ok; S['pass'] = 0; V = E*1.0; Dr = D.copy()
    with mp.Pool(4) as pool: v, d = par(gather, len(X), pool)
    V = V+v*5.0; Dr += d*5.0; say('glows', [int((~np.isfinite(V[:, l])).sum()) for l in range(len(layers))], [round(float(np.nanmax(E[:, l])), 2) for l in range(len(layers))])
    def fill(a):   # nobody samples the inside of a wall: give it whatever is next door, and take the grain off the rest
        s = a.reshape(*dim, -1); m = ok.reshape(dim).astype(np.float32); w = gaussian_filter(m, .7); f = np.stack([gaussian_filter(s[..., i]*m, .7) for i in range(s.shape[-1])], -1); w2 = gaussian_filter(m, 1.6); f2 = np.stack([gaussian_filter(s[..., i]*m, 1.6) for i in range(s.shape[-1])], -1)
        a1, a2 = f/np.maximum(w, 1e-4)[..., None], f2/np.maximum(w2, 1e-4)[..., None]; return np.where((w > .12)[..., None], a1, a2).reshape(len(X), -1)
    V0 = fill(V.reshape(len(X), -1)).reshape(V.shape); tot = V0.copy(); cur = V0
    for i in range(2):
        S['pass'] = 1; S['V'] = cur.astype(np.float32)
        with mp.Pool(4) as pool: b, d = par(gather, len(X), pool)
        cur = fill((b*1.9).reshape(len(X), -1)).reshape(V.shape); tot += cur; Dr += d*1.9; say('bounce', i+1)
    lum = np.maximum(tot@np.array([.3, .59, .11]), 1e-5); Dn = fill(Dr.reshape(len(X), -1)).reshape(Dr.shape)/lum[..., None]; ln = np.linalg.norm(Dn, axis=-1, keepdims=True); Dn = Dn/np.maximum(ln, 1.)
    sky = fill(sky[:, None])[:, 0]; enc = lambda a: np.clip(np.sqrt(np.clip(a, 0, 4)/4)*255, 0, 255).round().astype(np.uint8)
    head, body = dict(o=[round(float(x), 3) for x in o], h=h, dim=list(dim), layers=[], **(dict(gap=gap) if gap[0] < 999 else {})), [np.clip(sky*255, 0, 255).round().astype(np.uint8).tobytes()]
    for l, name in enumerate(layers):
        q = enc(tot[:, l]).reshape(*dim, 3); m = q.max(-1) > 9; w = np.argwhere(m)
        if not len(w): head['layers'].append(dict(name=name, lo=[0, 0, 0], n=[0, 0, 0])); continue
        lo, hi = w.min(0), w.max(0)+1; s = tuple(slice(a, b) for a, b in zip(lo, hi)); q = q[s]*m[s][..., None]; dd = ((Dn[:, l].reshape(*dim, 3)[s]*127).round()*m[s][..., None]).astype(np.int8); head['layers'].append(dict(name=name, lo=lo.tolist(), n=(hi-lo).tolist())); body += [np.moveaxis(q, -1, 0).tobytes(), np.moveaxis(dd, -1, 0).tobytes()]; print('   ', name, (hi-lo).tolist(), 'brightest', round(float(tot[:, l].max()), 2))
    hd = json.dumps(head, separators=(',', ':')).encode(); hd += b' '*(-len(hd) % 4)
    with open(f'{A}/{place}.light.bin', 'wb') as f: f.write(struct.pack('<I', len(hd))+hd+b''.join(body))
    import gzip; say('wrote', f'{place}.light.bin', round(os.path.getsize(f'{A}/{place}.light.bin')/1e6, 2), 'MB,', round(len(gzip.compress(open(f'{A}/{place}.light.bin', 'rb').read(), 6))/1e6, 2), 'MB packed')

box = lambda p, x0, x1, z0, z1, y0=-9, y1=99: x0 <= p[0] <= x1 and z0 <= p[2] <= z1 and y0 <= p[1] <= y1
cool = lambda c: c is not None and (c[2] > c[0]*.72 or (c[0] > .9 and c[1] < .62 and c[2] > .5))    # screens, neon, anything that isn't a bulb
def town(name='town'):
    a = json.load(open(f'{A}/{name}.json'))['anchors']['room6']['p']; hx, hz = a[0]+11.6, a[2]-4.2       # wherever number six has got to
    from PIL import Image
    J = json.load(open(f'{A}/{name}.json')); X0, Z0, SX, SZ = J['rect']; hm = np.asarray(Image.open(f'{A}/{"height" if name == "town" else name+"_height"}.png'))/100.; indoor = {tuple(l[:3]): l[5] if len(l) > 5 else 0 for l in J['lamps']}
    def ground(p): return float(hm[np.clip(int((p[2]-Z0)/SZ*hm.shape[0]), 0, hm.shape[0]-1), np.clip(int((p[0]-X0)/SX*hm.shape[1]), 0, hm.shape[1]-1)])
    def out(p, n): return not indoor.get(tuple(round(float(x), 2) for x in p), 0) if n == 'lamp' else not n.startswith('room')
    def group(p, n, c, sky):
        if box(p, 6.5, 16.5, -15.5, -4.6, 0, 4.2) and np.hypot(p[0]-10.9, p[2]+10.2) < 5.3: return 'shop'
        if box(p, -19.5+hx, -6.2+hx, -1.6+hz, 10.6+hz, 0, 6.8):      # number six: the big light, which nobody admits to putting on, and the lamps
            y = p[1]-(a[1]-2.12); up = y > 3.05; big = y-(3.18 if up else 0) > 2.47
            return ('bedbig' if big else 'bedlamp') if up and box(p, -13.3+hx, -6.2+hx, 2.7+hz, 7.8+hz) else 'housebig' if big else 'houselamp'
        if out(p, n) and not cool(c) and p[1]-ground(p) < 1.45: return 'low'                # bollards, tulips, anything you could trip over
        if sky < .10 and p[1] < 9: return 'homes'
        return 'signs' if cool(c) else 'street'
    warm = dict(street=(1., .80, .50), low=(1., .74, .42), signs=(.5, .8, .8), shop=(1., .86, .64), homes=(1., .82, .52), housebig=(1., .92, .78), houselamp=(1., .84, .60), bedbig=(1., .92, .78), bedlamp=(1., .82, .56))
    bake(name, list(warm), group, arg('--h', .5), arg('--rays', 64), warm, -.4, 11.6, lambda c, n: 1.6 if n == 'windows' else 7. if cool(c) else 2.2)
def meridian():
    def group(p, n, c, sky):
        if p[1] < 20: return 'lobby' if p[2] > -13.8 else 'signs' if cool(c) else 'court'
        if p[2] < -33.2: return 'wash'
        if p[2] < -5.7 and abs(p[0]) < 3.6: return 'bridge'
        return 'flat' if box(p, -5.6, 8.6, .4, 11) else 'hall'
    warm = dict(lobby=(1., .84, .60), court=(1., .80, .52), signs=(.5, .8, .8), hall=(1., .86, .64), flat=(1., .82, .56), bridge=(1., .84, .60), wash=(.98, .92, .80))
    bake('meridian', list(warm), group, arg('--h', .5), arg('--rays', 96), warm, -.4, 19.1, lambda c, n: 6. if cool(c) else 2.2, rect=(-17., -43., 34., 60.), gap=(12.1, 26.1))
def saturnino():
    """the lamp over the street, from the bulb underneath to the top of the shade, inside and out"""
    J = json.load(open(f'{A}/saturnino.json')); cx, cy, cz = J['ring']['c']; kx, _, kz = J['anchors']['kitchen']['p']
    def group(p, n, c, sky):
        r, y = np.hypot(p[0]-cx, p[2]-cz), p[1]-cy
        if y < -.25 or r > 12.5: return 'satsign' if y > 2.9 else 'satout'
        if r > 7.86 and y < 3.4: return 'satbooth'
        if y > 4.6 and r > 5: return 'satceil'
        if np.hypot(p[0]-kx, p[2]-kz) < 2.35 and (y < 2 or y > 3): return 'satoven'
        return 'sathall'
    warm = dict(sathall=(1., .80, .50), satbooth=(1., .78, .46), satceil=(1., .90, .72), satoven=(1., .62, .30), satout=(1., .82, .54), satsign=(1., .86, .55))
    bake('saturnino', list(warm), group, arg('--h', .35), arg('--rays', 80), warm, cy-4.4, cy+12.2, lambda c, n: 5. if n == 'satsign' else 2.2, rect=(cx-14.2, cz-14.2, 28.4, 28.4), skymax=.30, also=('town', lambda q: (np.hypot(q[0]-cx, q[2]-cz) < 14.6) & (q[1] > cy-4.8)))
def piece(name):
    """a piece of some other neighbourhood, on its own in the dark. No dome, and nobody to switch it off at bedtime: indoors, outdoors, and anything that isn't a bulb"""
    J = json.load(open(f'{A}/{name}.json')); indoor = {tuple(l[:3]): l[5] if len(l) > 5 else 0 for l in J['lamps']}; y0, y1 = J['span']
    def group(p, n, c, sky):
        if cool(c): return 'signs'
        if n.startswith('room') or (n == 'lamp' and indoor.get(tuple(round(float(x), 2) for x in p), 0)): return 'homes'
        return 'street'
    warm = dict(street=(1., .80, .50), signs=(.5, .8, .8), homes=(1., .82, .52)); bake(name, list(warm), group, arg('--h', .5), arg('--rays', 64), warm, y0, y1, lambda c, n: 1.6 if n == 'windows' else 6. if cool(c) else 2.2)
if __name__ == '__main__': {'town': town, 'saturnino': saturnino, 'meridian': meridian, '_lane': lambda: town('_lane'), '_lot': lambda: town('_lot'), 'roomy': lambda: town('roomy'), 'aboard': lambda: town('aboard')}.get(sys.argv[1], lambda: piece(sys.argv[1]))()
