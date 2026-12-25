"""Early, who is not. Lives in the box room at number one, on the roof. Long neck, frog eyes, floppy ears, bed hair, and the pyjama bottoms
nobody is supposed to have noticed. His left shoe is on its own bone, so it can be somewhere else when it matters. Run: python art/early.py"""
from npcs import *
import kit

def early():
    c = Char('early'); human(c, .63, .37, .10, (.112, .0, 1.045), (.232, .012, .845), (.335, -.02, .672), .73, .89, 1.115, 1.475, lx=.074)
    for s, g in (('L', 1), ('R', -1)): c.bone('flop1'+s, 'head', (.150*g, .035, 1.625)); c.bone('flop2'+s, 'flop1'+s, (.215*g, .055, 1.545))
    c.bone('pack', 'chest', (0, .13, .98)); c.bone('wearL', 'footL', tuple(c.pos('footL'))); c.bone('weartL', 'wearL', tuple(c.pos('toeL'))); c.bone('sockL', 'footL', tuple(c.pos('footL'))); c.bone('socktL', 'sockL', tuple(c.pos('toeL')))
    # neck and head are one skin. The muzzle is wide, because most of what he does is explain
    hz = 1.62; H = U(.07, ell((0, .005, hz), (.158, .140, .118)), ell((0, -.075, hz-.045), (.142, .098, .078)), mir(ell((.098, -.045, hz+.082), (.075, .070, .070)))); nk = chain([(0, .005, 1.02), (0, .010, 1.16), (0, .004, 1.32), (0, .0, 1.47), (0, 0, 1.56)], [.062, .050, .044, .050, .075], .04); f = U(.05, H, nk)
    s = skin(f, (-.3, -.3, .95), (.3, .3, 1.84), .0112, 3000, 'early'); wn = lambda P: {'neck': 1-sm(1.24, 1.50, P[:, 2]), 'head': sm(1.24, 1.50, P[:, 2])}
    for q, r in (((.075, .13, 1.66), .030), ((-.04, .15, 1.60), .038), ((-.11, .10, 1.69), .026), ((.045, .06, 1.38), .022), ((-.045, .02, 1.30), .026), ((.02, .06, 1.24), .020), ((.115, -.10, 1.565), .013), ((.137, -.075, 1.590), .010), ((-.115, -.10, 1.565), .013), ((-.137, -.075, 1.590), .010)):
        q = V(*q); q = q-grad(f, q[None])[0]*f(q[None])[0]; split(s, lambda P, q=q, r=r: np.linalg.norm(P-q, axis=1)-r, 'earlydk')
    c.add(s, wn)
    for x in (.020, -.020): c.add(seam(f, [(x, -.3, hz-.012), (x*1.2, -.3, hz-.018), (x*1.35, -.3, hz-.027)], .008), 'head')
    for sd, g in (('L', 1), ('R', -1)):   # ears: a lot of ear, no opinions
        p = bez([(g*.128, .032, 1.640), (g*.225, .05, 1.665), (g*.262, .075, 1.520), (g*.236, .070, 1.425)], 11); w_ = lambda P, sd=sd: (lambda a: {'flop1'+sd: 1-a, 'flop2'+sd: a})(sm(1.60, 1.52, P[:, 2])*sm(.17, .21, np.abs(P[:, 0])))
        ef = chain([tuple(q) for q in p[::2]], [.030, .044, .056, .060, .050, .030], .02); e = skin(lambda P, ef=ef: ef(P*V(1, 1, 1)), (min(p[:, 0])-.1, -.08, 1.33), (max(p[:, 0])+.1, .2, 1.75), .0105, 520, 'early'); split(e, lambda P: P[:, 2]-1.462-.02*np.sin(P[:, 0]*60), 'earlydk'); c.add(e, w_)
    for i, (x, y, dx, dy, h, k) in enumerate(((-.030, -.010, -.10, -.05, .115, .034), (.010, .02, .02, .03, .160, .038), (.045, -.01, .115, .0, .100, .031), (-.01, .065, -.05, .12, .085, .033))):   # slept on, and it shows
        b = V(x, y, hz+.108); p = bez([b, b+V(dx*.1, dy*.2, h*.8), b+V(dx, dy, h)], 7); n = 'hair%d' % i; c.bone(n, 'head', b); c.bone(n+'b', n, p[3]); hw = lambda P, z=p[3][2], n=n: {n: 1-sm(z-.03, z+.03, P[:, 2]), n+'b': sm(z-.03, z+.03, P[:, 2])}
        c.add(skin(chain([tuple(q) for q in p], np.linspace(k, .010, 7), .012), p.min(0)-.06, p.max(0)+.06, .0085, 300, 'earlyhair'), hw)
    for g in (1, -1): c.eye('head', (g*.104, -.074, hz+.086), (.079, .088, .060), yaw=g*17, pitch=2, pupil=.38, lid='early', head=f, brow='earlydk')
    c.mouth_on(f, 'head', (0, 0, hz-.072), .205, .13, (0, 1, .02))
    # a jacket he found on the way out, over a shirt he found on the floor
    tor_ = U(.05, cone((0, 0, .665), (.142, .110), (.098, .080), .37, .02), ell((0, 0, 1.045), (.122, .084, .058))); arm = lambda g: chain([V(.098*g, 0, 1.040), c.pos('foreL')*V(g, 1, 1), c.pos('handL')*V(g, 1, 1)+(c.pos('foreL')-c.pos('handL'))*V(g, 1, 1)*.16], [.056, .064, .058], .03); sv = U(0, arm(1), arm(-1)); jf = U(.03, tor_, sv); w = bodyw(c, .69, .78, .95, fields=(tor_, sv))
    j = skin(jf, (-.46, -.22, .58), (.46, .22, 1.14), .0112, 2900, 'earlyjkt'); clip(j, lambda p: np.where(np.abs(p[:, 0]) > .24, 1., p[:, 2]-.705), 'ink')
    split(j, lambda p: np.where((p[:, 1] < 0) & (np.abs(p[:, 0]) < .16), np.abs(p[:, 0]-.012)-.030-(p[:, 2]-.70)*.085, 1.), 'white')
    split(j, lambda p: np.maximum(sv(p)-tor_(p)+.006, .085-np.abs(p[:, 0])), 'earlyslv')
    c.add(j, w)
    for s_, g in (('L', 1), ('R', -1)):
        E, W_ = c.pos('fore'+s_), c.pos('hand'+s_); d = (W_-E)/np.linalg.norm(W_-E); c.add(tube([W_-d*.052, W_-d*.022], .060, 'earlyjkt', 12, smooth=60, ink=60), 'fore'+s_)
        c.add(seam(jf, [(.012+g*(.032+(z-.70)*.085), -.3, z) for z in np.linspace(.712, 1.04, 14)], .006), w)
    c.add(tube(np.array([(.135*math.cos(a), .108*math.sin(a)+.0, .715) for a in np.linspace(-1.35, TAU-1.75, 26)]), .020, 'earlyslv', 7, smooth=60, ink=180), w)
    for g in (1, -1): c.add(fix_out(loft([ring(q, z) for q, z in ((circ(.080, 13)[:7]*V(1, .9), 1.055), (circ(.108, 13)[:7]*V(1, .92), 1.120))], 'earlyjkt', smooth=60, ink=40)).move(0, 0, 0), 'chest') if False else None
    col = lathe([(.082, 1.050), (.088, 1.075), (.118, 1.120), (.106, 1.124), (.074, 1.080)], 'earlyjkt', 18, caps=(False, False), smooth=50, ink=60); clip(col, lambda p: p[:, 1]+.060+(np.abs(p[:, 0])*-.35)); c.add(col, 'chest')
    st = star2(.030); c.add(seam(jf, [(x-.078, -.3, .945+z) for x, z in np.vstack([st, st[:1]])], .010, c='earlyslv'), w)
    # pyjamas. Stripes
    lg = lambda g: chain([(.056*g, 0, .66), (.080*g, 0, .50), (.090*g, -.004, .34), (.092*g, .004, .17)], [.086, .074, .070, .078], .03); sf = U(.012, cone((0, 0, .60), (.128, .104), (.122, .098), .12, .02), lg(1), lg(-1)); L, R = legw(c, 'L', .055), legw(c, 'R', .055)
    def sw(P): a = sm(-.02, .02, P[:, 0]); l, r = L(P), R(P); o = {k: v*a for k, v in l.items()}; [o.__setitem__(k, o.get(k, 0)+v*(1-a)) for k, v in r.items()]; return o
    q = skin(sf, (-.24, -.17, .04), (.24, .17, .78), .0108, 2100, 'earlypj')
    for z in np.arange(.215, .72, .072)[::-1]: split(q, lambda p, h=z+.014: p[:, 2]-h, 'earlypj2'); split(q, lambda p, h=z-.014: p[:, 2]-h, 'earlypj')
    clip(q, lambda p: p[:, 2]-.155-.045*(p[:, 0] > 0), 'ink', (0, 0, .03))
    c.add(q, sw); legs(c, .034, 'early', .30, sock='earlysock'); 
    # the left foot is a sock with a hole in it; the shoe that belongs there has its own bone
    A = c.pos('footL'); sk = U(.03, ell((A[0], A[1]-.062, .046), (.050, .098, .044)), cap((A[0], A[1]+.012, .055), (A[0], A[1]+.012, .15), .044, .040)); q = skin(I(.01, sk, lambda p: .004-p[:, 2]), (A[0]-.1, A[1]-.22, -.02), (A[0]+.1, A[1]+.12, .22), .0095, 420, 'earlysock'); split(q, lambda p: np.linalg.norm(p-V(A[0]+.014, A[1]-.158, .050), axis=1)-.020, 'early'); c.add(q, lambda P: {'sockL': 1-sm(A[1]-.07, A[1]-.115, P[:, 1]), 'socktL': sm(A[1]-.07, A[1]-.115, P[:, 1])})
    n0 = len(c.parts); sneaker(c, 'L'); mp = {'footL': 'wearL', 'toeL': 'weartL', 'shinL': 'wearL'}
    for i in range(n0, len(c.parts)): p, ww = c.parts[i]; c.parts[i] = (p, mp[ww] if isinstance(ww, str) else (lambda P, ww=ww: {mp[k]: v for k, v in ww(P).items()}))
    sneaker(c, 'R'); [hand(c, s, .122, 'early', tris=640) for s in 'LR']
    # and a bag that has not been shut since he was nine
    b0 = rrect(.225, .120, .035, 3); z0 = .70; mv = lambda q: q.move(0, .185); c.add(mv(loft([ring(b0*(.9, .86), z0), ring(b0, z0+.03), ring(b0*1.02, z0+.20), ring(b0*(1.05, 1.10), z0+.275)], 'earlypack', smooth=40, ink=180, caps=(True, False))), 'pack'); c.add(mv(loft([ring(b0*(1.0, 1.0), z0+.272), ring(b0*(.86, .80), z0+.12)], 'ink', caps=(False, True)).flip().set(hull=0, line=0)), 'pack')
    p2 = rrect(.165, .05, .02, 3); c.add(loft([ring(p2*(.9, .8), z0+.03), ring(p2, z0+.045), ring(p2, z0+.155), ring(p2*(.9, .7), z0+.17)], 'earlypack2', smooth=40, ink=180).move(0, .262), 'pack')
    fl = bevel(box(.215, .135, .022, 'earlypack2'), .008).move(0, .0675, 0).rot('x', -52).move(0, .243, z0+.272); c.add(fl, 'pack')
    for t in (box(.050, .010, .30, 'mustard').rot('y', 9).move(.052, .175, z0+.12), cyl(.020, .22, 'aqua', 8).rot('y', -14).move(-.045, .19, z0+.14), box(.12, .02, .16, 'paper').rot('y', -8).move(-.01, .155, z0+.18), gb(.040, 'doorred', 9, 6).move(-.035, .215, z0+.29)): c.add(t.set(line=0), 'pack')
    for g in (1, -1): strap(c, jf, [(.074*g, .125, 1.000), (.084*g, .04, 1.095), (.086*g, -.05, 1.070), (.092*g, -.13, .965), (.106*g, -.12, .87), (.140*g, -.05, .795), (.138*g, .06, .765), (.09*g, .125, .755)], .040, .011, 'earlypack', w, 28)
    c.meta = dict(height=1.76); c.save(OUT+'early.glb')
def sneaker(c, s, x=None):
    """turquoise, a size too big, and nobody has ever seen the laces done up"""
    shoe(c, s, L=.285, W=.076, h=.052, upper='earlyshoe', patch='white', top=.150, tris=620, x=x); A = c.pos('foot'+s); x = A[0] if x is None else x; g = 1 if s == 'L' else -1
    for sg, l in ((1, 1.), (-1, .8)): c.add(tube(crom([(x+sg*.022, A[1]-.075, .128), (x+sg*.060, A[1]-.085, .120), (x+sg*.092*l, A[1]-.060, .055), (x+sg*.100*l, A[1]-.030, .012), (x+sg*.130*l, A[1]+.010, .008)], 4), .0068, 'white', 5, smooth=80, ink=180, hull=.5), 'foot'+s)
ALL2 = dict(early=early)
if __name__ == '__main__': early()
