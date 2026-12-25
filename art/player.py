"""Ham: hammer-headed teenager in a yellow hoodie. Faces -y, stands 1.52 m to the top of the head."""
from char import *
import kit
gball = kit.ball

def head_f():
    bar = chain([(-.31, .01, 1.345), (-.16, .012, 1.368), (0, .015, 1.374), (.16, .012, 1.368), (.31, .01, 1.345)], [.122, .130, .138, .130, .122], .03)
    face = U(.06, cap((0, .02, 1.05), (0, .008, 1.20), .056, .088), cap((0, .0, 1.215), (0, -.012, 1.30), .104, .132))
    sock = mir(ell((.262, -.045, 1.352), (.118, .104, .128), [('z', 32)]))
    return U(.09, U(.05, bar, sock), face)
def fin_f(): return mir(U(.03, ell((.33, .01, 1.345), (.10, .098, .112)), chain([(.325, .012, 1.352), (.408, .022, 1.316), (.444, .03, 1.232), (.440, .028, 1.130)], [.103, .082, .067, .037], .03)))


def torso(c, sleeve=.055, hem=.628, col='hoodie', puff=0., cut=True):
    """a top: body and both sleeves in one skin"""
    tor_ = U(.05, cone((0, .0, .58), (.166+puff, .124+puff), (.10, .082), .415, .02), ell((0, .0, .985), (.125, .088, .07)), ell((0, -.03, .74), (.13+puff, .10+puff, .11)))
    def slv_(g): A, E, W_ = V(.10*g, .005, .985), c.pos('foreL')*V(g, 1, 1), c.pos('handL')*V(g, 1, 1); return U(.025, chain([A, E, W_+(E-W_)*.22], [.060+puff, .072+puff, .070+puff], .04), cap(W_+(E-W_)*.24, W_+(E-W_)*.02, sleeve, sleeve*.8))
    slv = U(0, slv_(1), slv_(-1)); hf = U(.035, tor_, slv); w = bodyw(c, .60, .70, .88, fields=(tor_, slv)); hs = skin(hf, (-.47, -.25, .48), (.47, .25, 1.13), .0115, 3000, col); return hf, hs, w
def bands(q, f, cols):
    """crisp stripes: f counts them"""
    n = len(cols)
    def saw(p): return .25-np.abs((f(p) % 1.)-.5)
    split(q, saw, cols[1]); return q
def two(c):
    L, R = legw(c, 'L', .05), legw(c, 'R', .05)
    def sw(P): a = sm(-.02, .02, P[:, 0]); l, r = L(P), R(P); o = {k: v*a for k, v in l.items()}; [o.__setitem__(k, o.get(k, 0)+v*(1-a)) for k, v in r.items()]; return o
    return sw
def button(c, x, y, z, col, w, r=.013): c.add(cyl(r, .008, col, 9, smooth=60, hull=.6).rot('x', 90).move(x, y, z), w)
def surf_y(f, x, z): # where the cloth is, looking from the front
    ys = np.linspace(-.24, 0, 160); v = f(np.column_stack([np.full(160, x), ys, np.full(160, z)])); i = np.argmax(v < 0); return ys[i]

def slipper(c, s):
    """bought by somebody who had been told he liked faces"""
    x = .092 if s == 'L' else -.092; A = c.pos('foot'+s); g = 1 if s == 'L' else -1
    f = I(.012, U(.045, ell((x, A[1]-.105, .055), (.085, .100, .070)), ell((x, A[1]+.02, .060), (.070, .085, .068)), cap((x, A[1]+.012, .06), (x, A[1]+.010, .135), .066, .054)), lambda p: .004-p[:, 2]); q = skin(f, (x-.12, -.26, -.01), (x+.12, .14, .15), .0085, 900, 'petal3'); split(q, lambda p: p[:, 2]-.022, 'bone')
    w = lambda P: {'foot'+s: 1-sm(A[1]-.075, A[1]-.115, P[:, 1]), 'toe'+s: sm(A[1]-.075, A[1]-.115, P[:, 1])}; c.add(q, w); t = 'toe'+s
    for e in (-1, 1): c.add(gball(.023, 'white', 9, 7).move(x+e*.031, A[1]-.150, .112).set(line=0), t); c.add(gball(.010, 'ink', 7, 5, hull=0).move(x+e*.031+g*.004, A[1]-.170, .114+e*g*.004).set(line=0), t); c.add(gball(1, 'petal3', 8, 6, sq=(.022, .016, .050)).rot('y', e*24).move(x+e*.052, A[1]-.095, .135).set(line=0), t)
    c.add(gball(.012, 'coral', 7, 5).move(x, A[1]-.203, .078).set(line=0), t)

def pj(c):
    # the trousers fitted in the spring
    hf, hs, w = torso(c, .066, puff=.006, col='aqualt'); z0 = .600; cr = clip(hs, lambda p: np.where(np.abs(p[:, 0]) > .26, 1., p[:, 2]-z0), 'ink'); bands(hs, lambda p: np.where(np.abs(p[:, 0]) < .185+.10*np.clip((.99-p[:, 2])*0, 0, 1), p[:, 0]*13.0+.25, (np.abs(p[:, 0])*.80+(1.-p[:, 2])*.62)*13.0+.10), ('aqualt', 'bone')); c.add(hs, w)
    c.add(seam(hf, [(0, -.2, z) for z in np.linspace(.62, .97, 16)], .0055), w)
    for z in (.68, .76, .84, .92): button(c, 0, surf_y(hf, 0, z)+.002, z, 'coral', w)
    for g in (1, -1): # a wide collar, one side of it up
        col_ = np.array([(.012*g, -.105, .985), (.075*g, -.128, .930), (.130*g, -.098, .985), (.105*g, -.02, 1.045), (.055*g, -.078, 1.045)]); m = V(.062*g, -.115, 1.005); lift = V(0, 0, .0) if g > 0 else V(-.012, -.014, .030); col_[2] += lift; col_[1] += lift*.6
        T = [[m+V(0, -.012, 0), a, b] for a, b in zip(col_, np.roll(col_, -1, 0))]; q = Soup(np.array(T), 'coral', smooth=30, ink=180); q = q if (q.fn()[:, 1].mean() < 0) else q.flip(); bk = q.copy().flip().move(0, .012, 0); c.add(q, 'chest'); c.add(bk, 'chest')
    c.add(skin(S(.012, U(.03, tor((0, .010, 1.035), .088, .026, [('x', -9)], 1.05), tor((0, .02, 1.055), .086, .020, [('x', -14)], 1.05)), cap((0, .008, .95), (0, .0, 1.30), .060, .092)), (-.2, -.2, .95), (.2, .2, 1.14), .0105, 700, 'coral'), lambda P: {'hood': sm(.0, .06, P[:, 1]), 'chest': 1-sm(.0, .06, P[:, 1])})
    for s, g in (('L', 1), ('R', -1)):
        E, W_ = c.pos('fore'+s), c.pos('hand'+s); d = (W_-E)/np.linalg.norm(W_-E); u = np.cross(d, (0, 1, 0)); u /= np.linalg.norm(u); v = np.cross(d, u); m = W_-d*.040; c.add(tube(np.array([m+(u*math.cos(a)+v*math.sin(a))*.063 for a in np.linspace(0, TAU, 15)]), .011, 'coral', 6, smooth=80, ink=180), 'fore'+s)
    lg = lambda g: chain([(.066*g, .0, .60), (.084*g, .0, .47), (.090*g, -.002, .34), (.092*g, .004, .215)], [.090, .090, .080, .076], .03); sf = U(.014, cone((0, 0, .53), (.134, .108), (.122, .098), .13, .02), lg(1), lg(-1))
    q = skin(sf, (-.26, -.17, .10), (.26, .17, .71), .0105, 2300, 'aqualt'); clip(q, lambda p: p[:, 2]-.195-.05*(p[:, 0] > 0), 'ink', (0, 0, .03)); bands(q, lambda p: (np.abs(p[:, 0])-.09)*13.0+.5, ('aqualt', 'bone')); c.add(q, two(c)); legs(c, .036, 'skin', .47)
    for s in 'LR': hand(c, s, .125, 'skin', tris=760); slipper(c, s)
    pc = [(-.115, -.2, .80), (-.115, -.2, .73), (-.05, -.2, .73), (-.05, -.2, .80), (-.115, -.2, .80)]; c.add(seam(hf, np.concatenate([np.linspace(pc[i], pc[i+1], 6) for i in range(4)]), .005), w)

def gran(c):
    # there is room to grow into it. There is room for a friend
    hf, hs, w = torso(c, .080, puff=.020, col='moss'); clip(hs, lambda p: np.where(np.abs(p[:, 0]) > .29, 1., p[:, 2]-.545-.010*np.cos(p[:, 0]*22)), 'ink')
    zig = lambda p, n, a: a*2*np.abs(((np.where(np.abs(p[:, 0]) < .22, np.arctan2(p[:, 0], -p[:, 1]+.03)*.17, p[:, 0]*0+.0)*n) % 1.)-.5); arm = lambda p: np.abs(p[:, 0]) > .215
    split(hs, lambda p: -(np.where(arm(p), -1, .030-np.abs(p[:, 2]-.90-zig(p, 16, .03)+.015))), 'mustard'); split(hs, lambda p: -(np.where(arm(p), -1, .014-np.abs(p[:, 2]-.835))), 'coral'); split(hs, lambda p: -(np.where(arm(p), -1, .012-np.abs(p[:, 2]-.968))), 'bone'); split(hs, lambda p: -(np.where(arm(p), -1, .605-p[:, 2])), 'coral')
    split(hs, lambda p: -(np.where(arm(p), .016-np.abs((np.abs(p[:, 0])*.62-p[:, 2]*.80)+.52), -1)), 'mustard'); split(hs, lambda p: -(np.where(arm(p), .010-np.abs((np.abs(p[:, 0])*.62-p[:, 2]*.80)+.46), -1)), 'bone'); c.add(hs, w)
    # the animal on the front. Nobody has asked which animal
    fr = lambda P, col, k=.6, lift=.004: c.add(sticker(hf, P, col, lift), w); fr(np.array([(-.062, .672), (.050, .672), (.066, .700), (.060, .745), (.02, .762), (-.045, .756), (-.070, .73)]), 'bone'); fr(np.array([(.048, .735), (.095, .745), (.104, .775), (.078, .800), (.046, .782)]), 'bone', lift=.006); [fr(np.array([(x-.008, .645), (x+.008, .645), (x+.008, .678), (x-.008, .678)]), 'bone', lift=.003) for x in (-.050, -.022, .012, .038)]; fr(np.array([(.088, .776), (.096, .776), (.096, .784), (.088, .784)]), 'ink', lift=.010); fr(np.array([(.056, .795), (.066, .797), (.050, .828)]), 'coral', lift=.007); fr(np.array([(.070, .799), (.080, .797), (.084, .829)]), 'coral', lift=.007)
    c.add(skin(S(.010, U(.035, tor((0, .006, 1.045), .100, .046, [('x', -6)], 1.03), tor((0, .010, 1.090), .094, .036, [('x', -9)], 1.03)), cap((0, .008, .95), (0, .0, 1.30), .060, .098)), (-.22, -.22, .93), (.22, .24, 1.18), .0105, 1000, 'coral'), lambda P: {'hood': sm(.0, .06, P[:, 1]), 'chest': 1-sm(.0, .06, P[:, 1])})
    for s, g in (('L', 1), ('R', -1)): # cuffs he will never see the end of
        E, W_ = c.pos('fore'+s), c.pos('hand'+s); d = (W_-E)/np.linalg.norm(W_-E); c.add(skin(U(.02, chain([W_-d*.05, W_, W_+d*.045], [.074, .076, .066], .02)), W_-.15, W_+.15, .010, 420, 'coral'), 'fore'+s); hand(c, s, .125, 'skin', tris=760)
    shorts(c)
def sticker(f, P, col, lift=.004):
    """a knitted shape lying on the front of a top"""
    d = np.concatenate([P[i]+(np.roll(P, -1, 0)[i]-P[i])*np.linspace(0, 1, 4)[:3, None] for i in range(len(P))]); m = P.mean(0); R_ = [m+(d-m)*k for k in (.02, .35, .7, 1.)]; at_ = lambda q: np.array([(x, surf_y(f, x, z)-lift, z) for x, z in q]); L = [at_(r) for r in R_]; T = []
    for a, b in zip(L[:-1], L[1:]): a2, b2 = np.roll(a, -1, 0), np.roll(b, -1, 0); T += [np.stack([a, b, b2], 1), np.stack([a, b2, a2], 1)]
    q = Soup(np.concatenate(T), col, smooth=80, ink=180, hull=0); return q if q.fn()[:, 1].mean() < 0 else q.flip()

def shorts(c):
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

def day(c):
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
    shorts(c)
    # backpack with a front pocket, white star and shoulder straps that follow the hoodie
    b0 = rrect(.255, .125, .035, 3); z0 = .665
    pk = loft([ring(b0*(.90, .86), z0), ring(b0, z0+.03), ring(b0*(1, 1), z0+.20), ring(b0*(.92, .88), z0+.285), ring(b0*(.70, .60), z0+.318)], 'pack', smooth=40, ink=180).move(0, .182); c.add(pk, 'pack')
    p2 = rrect(.205, .055, .022, 3); c.add(loft([ring(p2*(.9, .8), z0+.022), ring(p2, z0+.04), ring(p2, z0+.205), ring(p2*(.9, .7), z0+.225)], 'packdk', smooth=40, ink=180).move(0, .250), 'pack')
    st = star2(.062)+V(0, z0+.128); st = st[::-1]*V(-1, 1); c.add(front(st[::-1] if False else star2(.062)+V(0, z0+.128), -.004, .004, 'white', smooth=30, hull=.6).move(0, .281), 'pack')
    c.add(tube(bez([(-.035, .175, z0+.31), (0, .175, z0+.375), (.035, .175, z0+.31)], 8), .010, 'packdk', 6, smooth=80, ink=180), 'pack')
    pz = z0+.232; c.add(sweep([(-.118, .196, pz), (-.10, .243, pz), (0, .249, pz), (.10, .243, pz), (.118, .196, pz)], np.array([(-.005, -.005), (.005, -.005), (.005, .005), (-.005, .005)]), 'ink', hull=0, line=0), 'pack')
    for g in (1, -1): strap(c, hf, [(.078*g, .13, .955), (.086*g, .05, 1.06), (.090*g, -.06, 1.03), (.098*g, -.15, .93), (.112*g, -.14, .83), (.150*g, -.07, .755), (.150*g, .06, .72), (.10*g, .13, .705)], .046, .012, 'pack', hw_, 28)

def build(out, wear='day'):
    """wear: day (the hoodie), pj (pyjamas and the slippers), gran (she knitted it; it is a present)"""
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
    dict(day=day, pj=pj, gran=gran)[wear](c)
    c.meta = dict(height=1.52, hipY=.565, foot=.088); c.save(out)
if __name__ == '__main__':
    import sys; w = sys.argv[1] if len(sys.argv) > 1 else 'day'; build('public/assets/ham%s.glb' % ('' if w == 'day' else '_'+w), w)
