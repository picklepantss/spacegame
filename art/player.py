"""Ham: hammer-headed teenager in a yellow hoodie. Faces -y, stands 1.52 m to the top of the head."""
from char import *

def head_f():
    bar = chain([(-.31, .01, 1.345), (-.16, .012, 1.368), (0, .015, 1.374), (.16, .012, 1.368), (.31, .01, 1.345)], [.122, .130, .138, .130, .122], .03)
    face = U(.06, cap((0, .02, 1.05), (0, .008, 1.20), .056, .088), cap((0, .0, 1.215), (0, -.012, 1.30), .104, .132))
    sock = mir(ell((.262, -.045, 1.352), (.118, .104, .128), [('z', 32)]))
    return U(.09, U(.05, bar, sock), face)
def fin_f(): return mir(U(.03, ell((.33, .01, 1.345), (.10, .098, .112)), chain([(.325, .012, 1.352), (.408, .022, 1.316), (.444, .03, 1.232), (.440, .028, 1.130)], [.103, .082, .067, .037], .03)))

def build(out):
    c = Char('ham'); H = 1.52
    for n, p, q in [('hips', None, (0, 0, .565)), ('spine', 'hips', (0, 0, .66)), ('chest', 'spine', (0, 0, .82)), ('neck', 'chest', (0, .01, 1.04)), ('head', 'neck', (0, .01, 1.13)),
                    ('pack', 'chest', (0, .12, .94)), ('hood', 'chest', (0, .06, 1.03)), ('spikes', 'head', (0, .02, 1.48))]: c.bone(n, p, q)
    for s, g in (('L', 1), ('R', -1)):
        for n, p, q in [('arm', 'chest', (.118, .005, .985)), ('fore', 'arm', (.225, .0, .815)), ('hand', 'fore', (.318, -.012, .655)), ('leg', 'hips', (.072, 0, .55)), ('shin', 'leg', (.082, -.006, .335)), ('foot', 'shin', (.088, .015, .105)), ('toe', 'foot', (.092, -.085, .03)),
                        ('fin1', 'head', (.35, .012, 1.345)), ('fin2', 'fin1', (.437, .025, 1.25))]:
            c.bone(n+s, p if p in ('hips', 'chest', 'head') else p+s, (q[0]*g, q[1], q[2]))
    # head and fins are one skin; navy tips are sliced in so the border stays crisp
    f = U(.045, head_f(), fin_f()); h = skin(f, (-.62, -.24, 1.0), (.62, .24, 1.56), .0115, 4200, 'skin')
    tip = lambda p: np.maximum(p[:, 2]-(1.222-.35*(np.abs(p[:, 0])-.43)), .36-np.abs(p[:, 0]))
    b = split(h, tip, 'navy')
    def hw(P):
        o = {}; tot = np.zeros(len(P))
        for s, g in (('L', 1), ('R', -1)):
            x = P[:, 0]*g; a = sm(.32, .415, x+np.clip(1.33-P[:, 2], 0, .1)*.5); b_ = sm(1.29, 1.20, P[:, 2])*a; o['fin1'+s] = a-b_; o['fin2'+s] = b_; tot += a
        n = sm(1.17, 1.07, P[:, 2]); o['neck'] = n*(1-tot); o['head'] = (1-n)*(1-tot); return o
    c.add(h, hw)
    for q in chainup(b): c.add(seam(f, q, .007), hw)
    for x in (.017, -.017): c.add(seam(f, [(x, -.2, 1.338), (x*1.25, -.2, 1.331), (x*1.35, -.2, 1.322)], .009), 'head')
    # three soft spikes in a mohawk row, front one tallest
    for i, (x, y, a, l, r, t) in enumerate(((.012, -.05, 6, .165, .036, -9), (.0, .025, 34, .160, .036, 0), (-.012, .085, 62, .125, .033, 9))):
        base = V(x, y, 1.462); c.bone('spk%d' % i, 'spikes', base); d = rotm('y', -t)@rotm('x', -a)@V(0, 0, 1); bend = V(0, .035, -.012)
        sf = chain([base-d*.03, base+d*l*.5, base+d*l+bend], [r*1.05, r*1.05, r*.62], .02); c.add(skin(sf, base-.12, base+.24, .008, 640, 'spike'), 'spk%d' % i)
    # eyes sit in the ends of the hammer, turned outwards: readable from front, side and (head turned) from behind
    for s, g in (('L', 1), ('R', -1)): c.eye('head', (g*.290, -.090, 1.358), (.100, .114, .074), yaw=g*34, pitch=0, pupil=.40, lid='skin', head=f)
    c.mouth_on(f, 'head', (0, 0, 1.252), .20, .124, (0, 1, 0))
    # hoodie: torso and sleeves in one skin
    tor_ = U(.05, cone((0, .0, .58), (.166, .124), (.10, .082), .415, .02), ell((0, .0, .985), (.125, .088, .07)), ell((0, -.03, .74), (.13, .10, .11)))
    def sleeve(g): A, E, W_ = V(.10*g, .005, .985), c.pos('foreL')*V(g, 1, 1), c.pos('handL')*V(g, 1, 1); return U(.025, chain([A, E, W_+(E-W_)*.22], [.060, .072, .070], .04), cap(W_+(E-W_)*.24, W_+(E-W_)*.02, .056, .044))
    slv = U(0, sleeve(1), sleeve(-1)); hf = U(.035, tor_, slv); hw_ = bodyw(c, .60, .70, .88, fields=(tor_, slv))
    hs = skin(hf, (-.45, -.24, .50), (.45, .24, 1.13), .0115, 3000, 'hoodie'); clip(hs, lambda p: np.where(np.abs(p[:, 0]) > .26, 1., p[:, 2]-.628-.016*np.cos(p[:, 0]*16)*(p[:, 1] > 0)), 'ink'); c.add(hs, hw_)
    for s, g in (('L', 1), ('R', -1)):   # cuff lines
        E, W_ = c.pos('fore'+s), c.pos('hand'+s); d = (W_-E)/np.linalg.norm(W_-E); u = np.cross(d, (0, 1, 0)); u /= np.linalg.norm(u); v = np.cross(d, u); m = W_-d*.045
        c.add(seam(hf, [m+(u*math.cos(a)+v*math.sin(a))*.055 for a in np.linspace(0, TAU, 20)], .006), 'fore'+s)
    c.add(seam(hf, [(x, -.18, .665) for x in np.linspace(-.17, .17, 20)], .0055), hw_)                       # hem rib
    pk = [(-.115, .70), (-.075, .80), (.075, .80), (.115, .70)]; c.add(seam(hf, np.array([(x, -.2, z) for x, z in np.concatenate([np.linspace(pk[i], pk[i+1], 7) for i in range(3)])]), .0055), hw_)   # kangaroo pocket
    # hood lying on the shoulders, with a soft bag behind
    hd = U(.05, tor((0, .012, 1.055), .098, .040, [('x', -9)], 1.05), ell((0, .105, 1.035), (.112, .058, .062)), tor((0, .0, 1.02), .092, .036, None, 1.)); hd = S(.015, hd, cap((0, .008, .95), (0, .0, 1.30), .062, .10))
    c.add(skin(hd, (-.24, -.2, .90), (.24, .24, 1.17), .0105, 1100, 'hoodie'), lambda P: {'hood': sm(.0, .06, P[:, 1]), 'chest': 1-sm(.0, .06, P[:, 1])})
    for g in (1, -1):
        s_ = [(.034*g, -.138, 1.012), (.036*g, -.139, .985), (.037*g, -.128, .93), (.040*g, -.132, .885)]; pr = crom(s_, 4); c.add(tube(pr, .0075, 'string', 6, smooth=80, ink=180, hull=.7), 'chest'); c.add(cyl(.011, .026, 'orange' if False else 'shoeo', 7, smooth=80, hull=.7).move(*(V(*s_[-1])-V(0, 0, .02))), 'chest')
    # shorts
    lg = lambda g: chain([(.066*g, .0, .60), (.088*g, .0, .47), (.108*g, -.004, .34), (.112*g, -.004, .28)], [.090, .094, .097, .098], .03)
    sf = U(.014, cone((0, 0, .53), (.132, .106), (.122, .098), .13, .02), lg(1), lg(-1))
    L, R = legw(c, 'L', .05), legw(c, 'R', .05)
    def sw(P): a = sm(-.02, .02, P[:, 0]); l, r = L(P), R(P); o = {k: v*a for k, v in l.items()}; [o.__setitem__(k, o.get(k, 0)+v*(1-a)) for k, v in r.items()]; return o
    q = skin(sf, (-.26, -.17, .15), (.26, .17, .71), .0105, 2000, 'shorts'); clip(q, lambda p: p[:, 2]-.338-.10*(np.abs(p[:, 0])-.11), 'ink', (0, 0, .03)); c.add(q, sw)
    for g in (1, -1): c.add(seam(sf, np.array([(.22*g, y, z) for y, z in np.concatenate([np.linspace(a, b_, 6) for a, b_ in (((.052, .50), (.058, .405)), ((.058, .405), (-.02, .40)), ((-.02, .40), (-.014, .495)), ((-.014, .495), (.052, .50)))])]), .0045), sw)
    c.add(seam(sf, [(0, -.16, z) for z in np.linspace(.60, .47, 8)], .0045), sw)
    legs(c, .036, 'skin', .47)
    for s in 'LR': shoe(c, s, x=.092 if s == 'L' else -.092); hand(c, s, .125, 'skin', tris=760)
    # backpack with a front pocket, white star and shoulder straps that follow the hoodie
    b0 = rrect(.255, .125, .035, 3); z0 = .665
    pk = loft([ring(b0*(.90, .86), z0), ring(b0, z0+.03), ring(b0*(1, 1), z0+.20), ring(b0*(.92, .88), z0+.285), ring(b0*(.70, .60), z0+.318)], 'pack', smooth=40, ink=180).move(0, .182); c.add(pk, 'pack')
    p2 = rrect(.205, .055, .022, 3); c.add(loft([ring(p2*(.9, .8), z0+.022), ring(p2, z0+.04), ring(p2, z0+.205), ring(p2*(.9, .7), z0+.225)], 'packdk', smooth=40, ink=180).move(0, .250), 'pack')
    st = star2(.062)+V(0, z0+.128); st = st[::-1]*V(-1, 1); c.add(front(st[::-1] if False else star2(.062)+V(0, z0+.128), -.004, .004, 'white', smooth=30, hull=.6).move(0, .281), 'pack')
    c.add(tube(bez([(-.035, .175, z0+.31), (0, .175, z0+.375), (.035, .175, z0+.31)], 8), .010, 'packdk', 6, smooth=80, ink=180), 'pack')
    pz = z0+.232; c.add(sweep([(-.118, .196, pz), (-.10, .243, pz), (0, .249, pz), (.10, .243, pz), (.118, .196, pz)], np.array([(-.005, -.005), (.005, -.005), (.005, .005), (-.005, .005)]), 'ink', hull=0, line=0), 'pack')
    for g in (1, -1): strap(c, hf, [(.078*g, .13, .955), (.086*g, .05, 1.06), (.090*g, -.06, 1.03), (.098*g, -.15, .93), (.112*g, -.14, .83), (.150*g, -.07, .755), (.150*g, .06, .72), (.10*g, .13, .705)], .046, .012, 'pack', hw_, 28)
    c.meta = dict(height=1.52, hipY=.565, foot=.088); c.save(out)
if __name__ == '__main__': build('public/assets/ham.glb')
