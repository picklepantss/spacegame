"""The Hamiltons. Same hammer-shaped head, four different ideas about what to do with it."""
from npcs import *
from player import head_f, fin_f

def kin(c, k, z, col='skin', tipc='navy', fin=1.0, eyes=(.100, .114, .074), pupil=.40, mouth=(.20, .124), tris=3000, rest=0.):
    """the family head, k times Ham's, with its neck joint at height z; returns (field, place) where place maps Ham's coordinates to this head"""
    o, n = V(0, .01, 1.13), V(0, .01, z); to = lambda p: (np.atleast_2d(p)-o)*k+n; back = lambda p: (p-n)/k+o; base = U(.045, head_f(), fin_f()); f = lambda p: base(back(p))*k
    for s, g in (('L', 1), ('R', -1)):
        for b, p, q in (('fin1', 'head', (.35, .012, 1.345)), ('fin2', 'fin1', (.437, .025, 1.25))): c.bone(b+s, p if p == 'head' else p+s, to(V(q[0]*g, q[1], q[2]))[0])
    h = skin(f, to((-.62, -.24, 1.0))[0], to((.62, .24, 1.56))[0], .0125*k, tris, col); tip = lambda P: (lambda p: np.maximum(p[:, 2]-(1.222-.35*(np.abs(p[:, 0])-.43)), .36-np.abs(p[:, 0])))(back(P)); b = split(h, tip, tipc)
    def hw(P):
        P = back(P); o_ = {}; tot = np.zeros(len(P))
        for s, g in (('L', 1), ('R', -1)): x = P[:, 0]*g; a = sm(.32, .415, x+np.clip(1.33-P[:, 2], 0, .1)*.5); b_ = sm(1.29, 1.20, P[:, 2])*a; o_['fin1'+s] = a-b_; o_['fin2'+s] = b_; tot += a
        n_ = sm(1.17, 1.07, P[:, 2]); o_['neck'] = n_*(1-tot); o_['head'] = (1-n_)*(1-tot); return o_
    c.add(h, hw); [c.add(seam(f, q, .007), hw) for q in chainup(b)]; [c.add(seam(f, to([(x, -.2, 1.338), (x*1.25, -.2, 1.331), (x*1.35, -.2, 1.322)]), .008*k), 'head') for x in (.017, -.017)]
    for g in (1, -1): c.eye('head', tuple(to((g*.290, -.090, 1.358))[0]), tuple(np.array(eyes)*k), yaw=g*34, pupil=pupil, lid=col, head=f, rest=rest)
    c.mouth_on(f, 'head', tuple(to((0, 0, 1.252))[0]), mouth[0]*k, mouth[1]*k); return f, to
def lash(c, f, to, k, col='navy'):
    for g in (1, -1):
        for a in (-24, 2, 28): t = math.radians(34*g+a*g); d = V(math.sin(t), -math.cos(t), 0); p = to((g*.290, -.090, 1.358))[0]+(d*.096+V(0, 0, .088))*k; c.add(tube(bez([p, p+(d*.02+V(0, 0, .03))*k, p+(d*.05+V(0, 0, .045))*k], 4), .008*k, col, 5, rs=[.009*k, .008*k, .006*k, .003*k], hull=.4, ink=180), 'head')
def on(f, pts): return project(f, [(x, -.7, z) for x, z in pts], (0, 1, 0))
def twolegs(c):
    L, R = legw(c, 'L', .06), legw(c, 'R', .06)
    def sw(P): a = sm(-.02, .02, P[:, 0]); l, r = L(P), R(P); o = {k: v*a for k, v in l.items()}; [o.__setitem__(k, o.get(k, 0)+v*(1-a)) for k, v in r.items()]; return o
    return sw

def mum():
    """a beehive with a flight path, and an apron that has seen things"""
    c = Char('mum'); human(c, .84, .49, .105, (.120, 0, 1.275), (.215, .0, 1.055), (.285, -.03, .855), .94, 1.11, 1.345, 1.43, lx=.070); c.bone('spikes', 'head', (0, .03, 1.76)); k = .96
    f, to = kin(c, k, 1.43, 'mumskin', 'plum', tris=3000, eyes=(.098, .110, .072), rest=.10); lash(c, f, to, k)
    # the beehive: one confident swirl, lit from within by pride
    hp = [lathe([(.155, 0), (.172, .05), (.165, .10)], 'petal', 18, smooth=70, ink=180), lathe([(.150, .085), (.162, .135), (.145, .185)], 'petallt', 18, smooth=70, ink=180), lathe([(.128, .170), (.136, .215), (.112, .262)], 'petal', 18, smooth=70, ink=180), lathe([(.090, .250), (.096, .285), (.066, .325), (.012, .345)], 'petallt', 16, smooth=70, ink=180)]
    for i, q in enumerate(hp): c.add(q.scale(1, .92, 1).rot('x', -9).move(0, .030+.006*i, 1.735), 'spikes')
    c.add(tube(crom([(-.02, .06, 2.06), (.05, .06, 2.13), (.13, .05, 2.10), (.12, .04, 2.03), (.07, .035, 2.05)], 5), .02, 'petallt', 7, rs=np.linspace(.030, .012, 21), smooth=80, ink=180), 'spikes')
    # dress
    bod = U(.05, cone((0, 0, .90), (.112, .092), (.098, .080), .36, .02), ell((0, 0, 1.265), (.130, .088, .070)), ell((0, -.028, 1.16), (.122, .096, .075))); sk = cone((0, 0, .46), (.275, .245), (.108, .090), .50, .02); tor_ = U(.06, bod, sk)
    sl = lambda g: cap(c.pos('armL')*V(.85*g, 1, 1), c.pos('armL')*V(g, 1, 1)+(c.pos('foreL')-c.pos('armL'))*V(g, 1, 1)*.55, .060, .066); sv = U(0, sl(1), sl(-1)); df = U(.03, tor_, sv); w = bodyw(c, .66, .90, 1.10, fields=(tor_, sv)); q = skin(df, (-.42, -.34, .36), (.42, .34, 1.38), .0135, 2600, 'dressmum'); clip(q, lambda p: np.where((np.abs(p[:, 0]) > .20) & (p[:, 2] > 1.0), 1., p[:, 2]-.52), 'ink')
    ap = lambda p: np.maximum(np.maximum(p[:, 1]+.012, np.abs(p[:, 0])-(.080+.13*sm(1.00, .72, p[:, 2]))), np.maximum(p[:, 2]-1.225, .575-p[:, 2])); own = lambda p: np.where(tor_(p) < sv(p), ap(p), 1.); b = split(q, own, 'apron'); c.add(q, w); [c.add(seam(df, e, .0055), w) for e in chainup(b)]
    pk = [(-.085, .82), (-.075, .70), (.075, .70), (.085, .82)]; c.add(seam(df, on(df, np.concatenate([np.linspace(pk[i], pk[(i+1) % 4], 7) for i in range(4)])), .0055), w); st = star2(.032)+V(0, .755); c.add(seam(df, on(df, np.vstack([st, st[:1]])), .009, .004, c='petal'), w)
    c.add(sweep(np.column_stack([circ(1, 22)*V(.116, .097), np.full(22, .985)]), rrect(.012, .050, .004, 1), 'aprondk', closed=True, smooth=60, ink=180), 'spine')
    for g in (1, -1): c.add(gb(.062, 'apron', 9, 6, sq=(1.1, .5, .75)).rot('y', g*24).move(g*.062, .118, 1.00), 'spine'); c.add(tube(bez([(0, .115, .99), (g*.05, .17, .90), (g*.07, .20, .78)], 6), .02, 'apron', 6, rs=[.016, .02, .024, .026, .026, .02], ink=180), 'hips'); c.add(seam(df, [(g*(.045+.02*t), -.4, 1.225+.075*t) for t in np.linspace(0, 1, 6)], .013, c='apron'), 'chest')
    c.add(gb(.030, 'aprondk', 7, 5).move(0, .125, 1.0), 'spine'); [c.add(gb(.017, 'pearl', 7, 5, hull=.6).move(*p), 'chest') for p in [(lambda a: (math.cos(a)*.070, math.sin(a)*.064+.002, 1.350+.028*math.sin(a)))(TAU*i/15) for i in range(15)]]
    arms(c, .030, 'mumskin'); [hand(c, s, .108, 'mumskin', tris=440) for s in 'LR']; legs(c, .030, 'mumskin', .62, sock='petallt'); [shoe(c, s, L=.25, W=.066, h=.040, upper='petal', patch=None, top=.125, tris=380, laces=None, tread=False) for s in 'LR']; c.meta = dict(height=1.85); c.save(OUT+'mum.glb')

def dad():
    """built like a sofa; hums"""
    c = Char('dad'); human(c, .56, .33, .11, (.270, .0, 1.215), (.405, -.02, .985), (.440, -.10, .775), .72, .95, 1.335, 1.42, lx=.135); c.bone('spikes', 'head', (0, .03, 1.80)); k = 1.06
    f, to = kin(c, k, 1.42, 'dadskin', 'navy', tris=3000, eyes=(.092, .100, .070), rest=.16)
    for x, a, t, l in ((-.035, 30, -14, .10), (.0, 14, 4, .125), (.03, 48, 18, .085)): base = to((x, .02, 1.49))[0]; d = rotm('y', t)@rotm('x', -a)@V(0, 0, 1); c.add(tube(bez([base-d*.02, base+d*l*.6, base+d*l+V(0, .03, -.01)], 6), .02, 'spike', 7, rs=[.026, .026, .023, .019, .014, .006], smooth=80, ink=180), 'spikes')
    for g in (1, -1):   # the moustache does most of his talking
        m = to(np.array([(.004*g, -.128, 1.306), (.060*g, -.150, 1.304), (.120*g, -.140, 1.278), (.168*g, -.112, 1.236), (.196*g, -.092, 1.252)])); m = m-grad(f, m)*(f(m)[:, None]-.010); c.add(tube(crom(m, 4), .03, 'spike', 9, rs=np.interp(np.linspace(0, 1, 17), [0, .25, .6, 1], [.022, .038, .030, .006]), smooth=80, ink=180), 'head')
    belly = ell((0, -.045, .86), (.335, .325, .32)); tor_ = U(.12, belly, ell((0, .0, 1.17), (.285, .215, .20)), cone((0, 0, .56), (.27, .235), (.29, .25), .20, .05)); sl = lambda g: chain([c.pos('armL')*V(.92*g, 1, 1), c.pos('foreL')*V(g, 1, 1), c.pos('foreL')*V(g, 1, 1)*.18+c.pos('handL')*V(g, 1, 1)*.82], [.098, .092, .080], .04); sv = U(0, sl(1), sl(-1)); df = U(.05, tor_, sv); w = bodyw(c, .66, .84, 1.06, fields=(tor_, sv)); q = skin(df, (-.62, -.46, .44), (.62, .36, 1.44), .0165, 3200, 'cardig'); clip(q, lambda p: np.where(np.abs(p[:, 0]) > .36, 1., p[:, 2]-.585), 'ink')
    vee = lambda p: np.maximum(p[:, 1]+.03, np.abs(p[:, 0])-(.035+.16*sm(.92, 1.30, p[:, 2])+.07*sm(.80, .60, p[:, 2]))); b = split(q, lambda p: np.where(tor_(p) < sv(p), vee(p), 1.), 'shirtdad'); c.add(q, w); [c.add(seam(df, e, .0065), w) for e in chainup(b)]
    c.add(sweep(np.column_stack([circ(.112, 16, 0, .100), 1.335+.012*np.sin(np.arange(16)/16*TAU)]), circ(.026, 6), 'cardidk', closed=True, smooth=80, ink=180), 'chest')
    for z in (.74, .86, .98): p = project(df, [(.075+.05*sm(.92, 1.3, z), -.6, z)], (0, 1, 0))[0]; c.add(cyl(.020, .016, 'mustard', 9).rot('x', 90).move(*p), w)
    pk = [(-.24, .80), (-.235, .69), (-.12, .68), (-.115, .79)]; c.add(seam(df, on(df, np.concatenate([np.linspace(pk[i], pk[(i+1) % 4], 7) for i in range(4)])), .0060), w); p = project(df, [(-.19, -.6, .80)], (0, 1, 0))[0]; [c.add(cyl(.011, .12, k_, 6).rot('y', a).move(*(p+V(x, -.004, .0))), w) for x, a, k_ in ((-.01, -8, 'mustard'), (.022, 6, 'coral'))]
    sf = U(.02, cone((0, 0, .50), (.265, .230), (.255, .225), .12, .03), *[chain([(.125*g, 0, .56), (.145*g, 0, .34), (.150*g, .01, .15)], [.128, .104, .094], .03) for g in (1, -1)]); q = skin(sf, (-.36, -.3, .04), (.36, .3, .70), .0145, 1000, 'slacksdad'); clip(q, lambda p: p[:, 2]-.125, 'ink'); c.add(q, twolegs(c))
    [shoe(c, s, L=.32, W=.094, h=.034, upper='cushion', patch=None, sole='bonedk', top=.120, tris=420, laces=None, tread=False) for s in 'LR']; [hand(c, s, .150, 'dadskin', d=(0, -.6, -.6), tris=480) for s in 'LR']; c.meta = dict(height=1.86); c.save(OUT+'dad.glb')

def nib():
    """four years old. in charge."""
    c = Char('nib'); human(c, .215, .135, .06, (.088, .0, .375), (.150, -.01, .290), (.190, -.045, .215), .26, .32, .405, .435, lx=.055); c.bone('spikes', 'head', (0, .03, .735)); k = .80
    f, to = kin(c, k, .435, 'skin', 'navy', tris=2600, eyes=(.112, .128, .080), pupil=.46)
    base = to((0, .0, 1.485))[0]; c.add(tube(bez([base-V(0, 0, .02), base+V(-.01, 0, .10), base+V(.05, .01, .155)], 7), .02, 'spike', 8, rs=[.030, .030, .028, .024, .020, .015, .006], smooth=80, ink=180), 'spikes'); c.add(torus(.031, .013, 'aqualt', 10, 6, hull=.6).move(*(base+V(-.004, 0, .035))), 'spikes'); [c.add(gb(.036, 'aqualt', 8, 5, sq=(1.1, .55, .8)).rot('y', g*18).move(*(base+V(-.004+g*.050, -.012, .045))), 'spikes') for g in (1, -1)]
    # a romper with feet, because the floor is cold and so is space
    tor_ = U(.05, ell((0, -.008, .285), (.128, .118, .115)), ell((0, 0, .375), (.100, .080, .055))); sl = lambda g: chain([c.pos(n+'L')*V(g, 1, 1) for n in ('arm', 'fore', 'hand')], [.046, .048, .044], .02); sv = U(0, sl(1), sl(-1)); df = U(.025, tor_, sv); w = bodyw(c, .22, .28, .335, fields=(tor_, sv)); q = skin(df, (-.30, -.2, .12), (.30, .2, .46), .0095, 1500, 'romper'); c.add(q, w)
    c.add(seam(df, on(df, [(0, z) for z in np.linspace(.385, .22, 9)]), .0045), w); lf = U(.02, *[chain([(.045*g, 0, .24), (.060*g, 0, .13), (.064*g, .0, .055)], [.060, .054, .050], .02) for g in (1, -1)], *[ell((.066*g, -.035, .035), (.046, .072, .036)) for g in (1, -1)]); lf = S(.004, lf, lambda p: p[:, 2]-.003); c.add(skin(lf, (-.16, -.15, -.01), (.16, .1, .32), .0085, 900, 'romper'), twolegs(c))
    for x, z, r in ((-.055, .33, .022), (.058, .27, .024), (-.045, .225, .017)): st = star2(r)+V(x, z); c.add(seam(df, on(df, np.vstack([st, st[:1]])), .0075, .003, c='hoodie'), w)
    c.add(sweep(np.column_stack([circ(.066, 14, 0, .060), np.full(14, .412)]), circ(.017, 6), 'romperdk', closed=True, smooth=80, ink=180), 'chest'); [hand(c, s, .072, 'skin', tris=300) for s in 'LR']; c.meta = dict(height=.80); c.save(OUT+'nib.glb')
if __name__ == '__main__':
    for n in (sys.argv[1:] or ['mum', 'dad', 'nib']): globals()[n]()
