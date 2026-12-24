"""The Saturday Club shuttle, and the eleven people on it who should be sitting down."""
from arch import *
from kit import ball as gball
from char import Char
B_W, B_L = 2.12, 5.6
WIN_Y = (-1.22, -.34, .54, 1.42); SILL, HEAD = 1.40, 2.24
STROKES = dict(S=[[(.6, .9), (.45, 1), (.12, 1), (0, .86), (.02, .62), (.58, .40), (.6, .14), (.46, 0), (.12, 0), (0, .12)]], C=[[(.6, .82), (.46, 1), (.14, 1), (0, .8), (0, .2), (.14, 0), (.46, 0), (.6, .18)]], H=[[(0, 0), (0, 1)], [(.6, 0), (.6, 1)], [(0, .5), (.6, .5)]], O=[[(.14, 0), (0, .2), (0, .8), (.14, 1), (.46, 1), (.6, .8), (.6, .2), (.46, 0), (.14, 0)]], L=[[(0, 1), (0, 0), (.55, 0)]])

def skin_x(z): return np.interp(z, [.60, 1.32, 2.30, 2.60], [B_W/2, B_W/2, B_W/2*.94, B_W/2*.76])
def bus_body():
    w, L = B_W, B_L; rr_ = lambda kx, ky, r, z, d=0.: ring(rrect(w*kx-d, L*ky-d, r, 5), z)
    out = loft([rr_(.80, .90, .5, .40), rr_(.96, .985, .60, .50), rr_(1, 1, .62, .62), rr_(1, 1, .62, 1.32), rr_(.94, .95, .60, 2.30), rr_(.76, .82, .50, 2.60), rr_(.44, .58, .30, 2.72)], 'bus', smooth=40, ink=60)
    c = out.cen(); out.paint('bone', c[:, 2] > 2.31); out.paint('busdk', c[:, 2] < .61)
    inn = loft([rr_(.96, .985, .58, .78, .16), rr_(1, 1, .58, 1.32, .16), rr_(.94, .95, .56, 2.28, .16), rr_(.76, .82, .46, 2.52, .16)], 'creamwarm', smooth=40)
    win = lambda y: front(rrect(.76, HEAD-SILL, .20, 4)+V(0, (SILL+HEAD)/2), -2, 2, 'creamwarm').rot('z', 90).move(0, y, 0)
    ws = front(rrect(1.66, .86, .22, 4)+V(0, 1.80), -L/2-.4, -L/2+.62, 'creamwarm'); rw = front(rrect(1.12, .70, .24, 4)+V(0, 1.84), L/2-.6, L/2+.4, 'creamwarm')
    b = [mend(cut(out, inn, *[win(y) for y in WIN_Y], ws, rw)).set(smooth=40, ink=50)]
    # rubber round every opening, following the lean of the wall
    for sx in (-1, 1):
        for y in WIN_Y: o = rrect(.76, HEAD-SILL, .20, 4); b.append(sweep(np.array([(sx*(skin_x(q[1]+(SILL+HEAD)/2)+.004), y+q[0]*sx, q[1]+(SILL+HEAD)/2) for q in o]), circ(.036, 6), 'framedk', up=(1, 0, 0), closed=True, smooth=70, ink=180, hull=.7).set(line=0))
    for z0, z1, c_, g in ((.92, .98, 'black', .02), (1.18, 1.24, 'black', .02), (.60, .74, 'chrome', .06)): b.append(loft([ring(rrect(w+g, L+g, .63, 5), z0), ring(rrect(w+g, L+g, .63, 5), z1)], c_, smooth=40, ink=60))
    for sx in (-1, 1):
        for i, ch in enumerate('SCHOOL'):
            for st in STROKES[ch]: P = [(sx*(w/2+.014), (i-2.5)*.235*sx+(p-.3)*.20*sx, 1.02+q*.13) for p, q in st]; b.append(tube(P, .0165, 'black', 5, hull=0, smooth=60, ink=180).set(line=0))
        fin = front(np.array([(1.55, 1.0), (2.72, .95), (3.12, 2.02), (2.92, 2.10), (2.40, 1.42), (1.6, 1.24)]), -.06, .06, 'busdk', ink=40); b.append(bevel(fin, .025).rot('z', 90).move(sx*(w/2+.03), 0, 0)); b += [lathe([(.11, 0), (.10, .10), (0, .16)], 'doorred', 10, glow=1).rot('x', -90).move(sx*(w/2+.03), 2.98, 1.96).set(line=0)]
        b += [cyl(.19, .16, 'chrome', 16, .23).rot('x', 90).move(sx*.62, -L/2+.09, .82), cyl(.16, .03, 'lampglow', 14, glow=1).rot('x', 90).move(sx*.62, -L/2-.07, .82), gball(.10, 'neonamber', 9, 6, glow=1).move(sx*.55, -L/2+.62, 2.62).set(line=0), cyl(.13, .05, 'chrome', 12).move(sx*.55, -L/2+.62, 2.52), tube(bez([(sx*(w/2-.10), -L/2+.42, 1.55), (sx*(w/2+.22), -L/2+.18, 1.62), (sx*(w/2+.20), -L/2+.10, 1.80)], 5), .025, 'chrome', 6, hull=.7), cyl(.13, .05, 'chrome', 12).rot('x', 78).move(sx*(w/2+.20), -L/2+.10, 1.88)]
        # hover pods where the wheels used to be
        for y in (-1.72, 1.66): b += [lathe([(.20, .02), (.44, .10), (.50, .24), (.42, .42), (.20, .50)], ['chromedk', 'chrome', 'chrome', 'chrome'], 18, smooth=40, ink=60).move(sx*(w/2-.34), y, .04), torus(.31, .05, 'neonteal', 18, 6, glow=1, hull=.4).move(sx*(w/2-.34), y, .06).set(line=0)]
        b += [cyl(.15, .5, 'chrome', 12, .20).rot('x', -90).move(sx*.46, L/2-.20, .62), cyl(.15, .04, 'neonamber', 12, glow=1).rot('x', -90).move(sx*.46, L/2+.27, .62).set(line=0)]
    b += [box(.9, .07, .22, 'black').move(0, -L/2-.02, .80), *[box(.86, .04, .03, 'chrome', hull=.3).move(0, -L/2-.07, .83+.05*i) for i in range(3)], tube([(-.95, -L/2-.02, .55), (0, -L/2-.10, .55), (.95, -L/2-.02, .55)], .07, 'chrome', 8, smooth=60)]
    # what a field trip takes with it
    b += [tube([(sx*.42, -1.2, 2.80), (sx*.42, 1.5, 2.80)], .025, 'chrome', 6, hull=.7) for sx in (-1, 1)]+[tube([(-.42, y, 2.80), (.42, y, 2.80)], .02, 'chrome', 6, hull=.7) for y in (-1.2, -.5, .3, 1.0, 1.5)]
    b += [bevel(box(.62, .44, .24, 'doorred'), .04).rot('z', 8).move(-.05, -.95, 2.81), bevel(box(.54, .40, .20, 'aquadk'), .04).rot('z', -10).move(.02, -.92, 3.05), box(.10, .46, .25, 'mustard', hull=.3).rot('z', 8).move(-.05, -.95, 2.81), gball(.25, 'coral', 14, 10).move(.05, -.22, 3.05).set(line=0), torus(.245, .02, 'bone', 16, 5, hull=0).rot('x', 60).move(.05, -.22, 3.05).set(line=0), cyl(.13, .74, 'mint', 10).rot('y', 90).move(-.37, .34, 2.95), cyl(.13, .74, 'petal', 10).rot('y', 90).move(-.37, .62, 2.95), cyl(.24, .28, 'mustarddk', 12, .27).move(.12, 1.18, 2.80), *[tube([(.12+.05*x, 1.18+.05*y, 3.0), (.12+.14*x, 1.18+.12*y, 3.52)], .012, 'wood', 5, hull=.6) for x, y in ((-1, 0), (1, 1))], torus(.13, .018, 'bone', 14, 5, hull=.6).rot('x', 90).move(-.02, 1.18, 3.64).set(line=0)]
    # inside: benches, a wheel, a pole nobody holds on to
    for y in WIN_Y:
        for sx in (-1, 1): b += [bevel(box(.74, .40, .16, 'doorteal'), .04, smooth=40).move(sx*.55, y+.12, .92), bevel(box(.74, .11, .56, 'doorteal'), .04, smooth=40).rot('x', -8).move(sx*.55, y+.36, 1.0)]
    b += [bevel(box(1.7, .36, .16, 'doorteal'), .04).move(0, 2.18, .98), tube([(.30, -2.02, 1.42), (.30, -2.22, 1.28)], .03, 'chrome', 6), box(1.6, .32, .10, 'fascia').move(0, -2.36, 1.26), *[cyl(.02, 1.5, 'chrome', 6, hull=.6).move(0, y, .8) for y in (-1.6, 1.0)], bevel(box(.5, .4, .14, 'black'), .03).move(-.45, -1.86, .92)]
    b += [torus(.20, .025, 'black', 18, 6).rot('x', 62).move(-.45, -2.16, 1.44)]
    return b
def bus_glass():
    w, L = B_W, B_L; o = rrect(1.66, .86, .22, 4)+V(0, 1.80); q = []
    ys = lambda x, z: -(L/2)*np.interp(z, [1.32, 2.30], [1, .95])+.04+(max(0, abs(x)-.44)**2)*.62
    n = 12; g = np.array([[(x, ys(x, z), z) for z in np.linspace(1.37, 2.23, 5)] for x in np.linspace(-.83, .83, n)]); a = np.concatenate([np.stack([g[:-1, :-1], g[1:, :-1], g[1:, 1:]], 2).reshape(-1, 3, 3), np.stack([g[:-1, :-1], g[1:, 1:], g[:-1, 1:]], 2).reshape(-1, 3, 3)]); q.append(Soup(a, 'glassblue', smooth=80, ink=180, line=0))
    return q
def warm_inside(m):
    c = m.P.mean(1); i = (np.abs(c[:, 0]) < np.array([skin_x(z) for z in c[:, 2]])-.035) & (np.abs(c[:, 1]) < B_L/2-.10) & (c[:, 2] > .76) & ((c[:, 2] < 2.28) | ((c[:, 2] < 2.55) & (m.N[:, :, 2].mean(1) < -.3))); m.F[i, :, 0] = .92
# ------------------------------------------------------------------ passengers
def eyeball(r, x, y, z, look=(0, 0), white='tooth', p=.45):
    d = V(look[0], 0, look[1])*r; return [gball(r, white, 10, 7, sq=(1, .62, 1), hull=.8).move(x, y, z).set(line=0), gball(r*p, 'black', 7, 5, sq=(1, .5, 1), hull=0).move(x+d[0], y-r*.50, z+d[2]).set(line=0), gball(r*.13, 'tooth', 5, 4, hull=0).move(x+d[0]-r*.12, y-r*.70, z+d[2]+r*.14).set(line=0)]
def lips(w, h, y, z, c='mouthdk', tongue=True, teeth=False): return [gball(1, c, 12, 5, sq=(w, .028, h), hull=.25).move(0, y+.012, z).set(line=0), *([gball(1, 'petal', 8, 4, sq=(w*.6, .022, h*.4), hull=0).move(0, y-.002, z-h*.45).set(line=0)] if tongue else []), *([box(w*1.0, .05, h*.36, 'tooth', hull=0, line=0).move(0, y+.006, z+h*.50)] if teeth else [])]
def kid(C, k, p, skin, shirt, head, eyes, mouth, hz=.50, tummy=(.17, .21, .13), arm=.045, stripe=None, hand=None, sleeve=True):
    """a small person from the seat up. every part hangs off its own bone: body, head, eyes, mouth, arms"""
    p = V(*p); a, b, c = tummy; C.bone(k, None, p); C.bone(k+'_head', k, p+V(0, 0, hz)); C.bone(k+'_eyes', k+'_head', p+V(0, 0, hz)+V(*eyes[0])); C.bone(k+'_mouth', k+'_head', p+V(0, 0, hz)+V(*mouth[0]))
    prof = [(a, 0), (b, .08), (b*.98, .20), (c*1.15, .36), (c*.7, .42), (c*.55, hz+.04)]; q = lathe(prof, [shirt, stripe or shirt, shirt, shirt, skin], 11, smooth=70, ink=180).set(line=0).move(*p); C.add(q, k)
    for s, sx in (('aL', 1), ('aR', -1)):
        sh = p+V(sx*c*1.25, 0, .30); C.bone(k+'_'+s, k, sh); e = V(sx*.09, -.03, -.15); h = V(sx*.11, -.11, -.25); C.add(tube(crom([(0, 0, 0), e*.6, e, h], 2), arm, shirt if sleeve else skin, 6, smooth=70, ink=180).set(line=0).move(*sh), k+'_'+s); C.add(gball(arm*1.45, hand or skin, 7, 5).move(*(sh+h)).set(line=0), k+'_'+s)
    for q in flat(head): C.add(q.move(*(p+V(0, 0, hz))).set(line=0), k+'_head')
    for q in flat(eyes[1]): C.add(q.move(*(p+V(0, 0, hz))).set(line=0), k+'_eyes')
    for q in flat(mouth[1]): C.add(q.move(*(p+V(0, 0, hz))).set(line=0), k+'_mouth')
def crew():
    C = Char('crew'); sx, seat = .56, 1.06; Y = WIN_Y; g = gball
    # 1 & 2: a conversation that started on Monday
    kid(C, 'bun', (-sx, Y[0]+.02, seat), 'petal', 'mustard', [g(.225, 'petal', 13, 9, sq=(1.12, .95, .92)).move(0, 0, .15), *[q for s in (-1, 1) for q in (tube([(s*.16, 0, .28), (s*.25, 0, .36)], .03, 'petal', 7), g(.095, 'petal2', 11, 8).move(s*.29, 0, .40), torus(.05, .018, 'aqua', 10, 5).rot('y', 50*s).move(s*.235, 0, .345))]], ((0, -.16, .20), [eyeball(.068, x, -.18+abs(x)*.25, .20+.03*(x == 0)) for x in (-.13, 0, .13)]), ((0, -.20, .06), lips(.07, .045, -.205, .06)), hz=.40, stripe='bone')
    kid(C, 'neck', (sx, Y[0]+.02, seat), 'iris', 'coral', [tube([(0, 0, -.12), (0, -.02, .02), (0, 0, .14)], .062, 'iris', 9, smooth=70, ink=180), g(.175, 'iris', 15, 11, sq=(1, .95, 1.02)).move(0, 0, .26), *[tube(bez([(0, 0, .42), (x*.5, 0, .50), (x, -.02, .55)], 4), .018, 'irisdk' if 'irisdk' in IDX else 'moss', 5, rs=[.02, .017, .014, .010]) for x in (-.09, 0, .09)]], ((0, -.13, .28), [eyeball(.105, 0, -.125, .28)]), ((0, -.15, .13), lips(.055, .035, -.150, .13)), hz=.44, tummy=(.13, .15, .09), arm=.036)
    # 3: has been told
    kid(C, 'horn', (-sx, Y[1]+.02, seat), 'peach', 'aqua', [g(.25, 'peach', 16, 12, sq=(1, .92, .94)).move(0, 0, .15), *[tube(bez([(s*.13, 0, .32), (s*.22, 0, .40), (s*.17, -.02, .52)], 5), .05, 'bone', 8, rs=[.055, .046, .036, .024, .008]) for s in (-1, 1)], g(.05, 'coral', 8, 6).move(0, -.24, .13)], ((0, -.18, .22), [eyeball(.075, x, -.185, .23) for x in (-.09, .09)]), ((0, -.21, .02), lips(.115, .065, -.205, .025, teeth=True)), hz=.38, stripe='bone', tummy=(.19, .23, .14))
    # 4: hangs out of the window, as is traditional
    kid(C, 'ears', (sx+.05, Y[1]+.02, seat+.05), 'skydk', 'petal2', [g(.215, 'sky', 13, 9, sq=(1, .95, 1)).move(0, 0, .15), *[tube(bez([(s*.15, .02, .28), (s*.36, .04, .32), (s*.38, .02, .02)], 6), .06, 'skydk', 8, rs=[.04, .055, .07, .08, .085, .06]) for s in (-1, 1)], g(.09, 'bone', 10, 8, sq=(1.3, .9, .9)).move(0, -.18, .07), g(.036, 'black', 7, 5).move(0, -.26, .11)], ((0, -.15, .22), [eyeball(.070, x, -.165, .23) for x in (-.085, .085)]), ((0, -.22, .02), lips(.055, .035, -.225, .015)), hz=.42)
    # 5: agrees with themself about nothing
    P = (-sx, Y[2]+.02, seat); kid(C, 'twin', P, 'grape', 'lime', [tube([(0, 0, -.14), (-.10, 0, .0), (-.17, 0, .08)], .06, 'grape', 9), g(.165, 'grape', 14, 10, sq=(1, .95, 1.05)).move(-.18, 0, .20), tube([(-.18, 0, .36), (-.18, 0, .43)], .02, 'grape', 6), g(.05, 'mustard', 8, 6).move(-.18, 0, .45)], ((-.18, -.12, .24), [eyeball(.056, -.18+x, -.125, .24) for x in (-.065, .065)]), ((-.18, -.14, .11), [q.move(-.18, 0, 0) for q in lips(.055, .035, -.145, .11)]), hz=.40)
    H = V(*P)+V(0, 0, .40); C.bone('twin_head2', 'twin', H); C.bone('twin_eyes2', 'twin_head2', H+V(.18, -.12, .30)); C.bone('twin_mouth2', 'twin_head2', H+V(.18, -.14, .17))
    for q, w in ([(tube([(0, 0, -.14), (.11, 0, .02), (.17, 0, .14)], .06, 'grape', 9), 'twin_head2'), (g(.165, 'grape', 14, 10, sq=(1.05, .95, 1)).move(.18, 0, .26), 'twin_head2'), (torus(.12, .03, 'aqua', 14, 6).move(.18, 0, .37), 'twin_head2'), (g(.115, 'aqua', 12, 8, sq=(1, 1, .7)).move(.18, 0, .38), 'twin_head2')]+[(e, 'twin_eyes2') for x in (-.065, .065) for e in eyeball(.056, .18+x, -.125, .30)]+[(m.move(.18, 0, 0), 'twin_mouth2') for m in lips(.055, .035, -.145, .17)]): C.add(q.move(*H).set(line=0, smooth=70, ink=180), w)
    # 6: peaked too early
    kid(C, 'nap', (sx, Y[2]+.02, seat), 'mint', 'plum', [g(.215, 'mint', 15, 11, sq=(1.1, .95, .85)).move(0, 0, .12), lathe([(.21, .16), (.20, .22), (.10, .38), (.03, .46)], ['bone', 'coral', 'coral'], 14, smooth=60, ink=180), g(.05, 'bone', 8, 6).move(0, 0, .48), *[tube(bez([(s*.045, -.205, .125), (s*.10, -.215, .085), (s*.155, -.18, .125)], 5), .012, 'black', 5, hull=0) for s in (-1, 1)]], ((0, -.1, .1), []), ((0, -.20, .03), lips(.035, .024, -.196, .03, tongue=False)), hz=.38)
    n = V(sx, Y[2]+.02, seat)+V(.0, -.20, .46); C.bone('nap_snooze', 'nap_head', n); C.add(g(.085, 'foam', 12, 9).move(*(n+V(.05, -.06, -.02))).set(line=0), 'nap_snooze')
    # 7: engineer
    kid(C, 'plane', (-sx, Y[3]+.02, seat), 'mustard', 'doorpurple', [bevel(box(.40, .36, .34, 'mustard'), .09, 3, smooth=60).move(0, 0, -.01), *[tube([(0, .10-.10*i, .30), (0, .12-.10*i, .44-.02*abs(i-1))], .045, 'coral', 6, rs=[.05, .008]) for i in range(3)], *[torus(.075, .014, 'black', 14, 5, hull=.4).rot('x', 90).move(x, -.205, .19) for x in (-.085, .085)]], ((0, -.17, .19), [eyeball(.062, x, -.165, .19) for x in (-.085, .085)]), ((0, -.19, .05), lips(.06, .032, -.18, .05)), hz=.40, stripe='mustard')
    # 8: maintains the bubble supply
    kid(C, 'cap', (sx, Y[3]+.02, seat), 'bone', 'moss', [g(.18, 'bone', 14, 10).move(0, 0, .10), lathe([(.12, .25), (.32, .23), (.31, .30), (.19, .43), (0, .48)], ['bonedk', 'coral', 'coral', 'coral'], 18, smooth=60, ink=180), *[g(.045, 'bone', 8, 6, sq=(1, 1, .5), hull=0).move(r*math.cos(a), r*math.sin(a), z) for r, a, z in ((.24, -1.7, .365), (.24, -.4, .360), (.24, 2.6, .360), (.12, 1.2, .455), (.24, -2.8, .360))]], ((0, -.14, .13), [eyeball(.058, x, -.145, .13) for x in (-.07, .07)]), ((0, -.17, .02), lips(.035, .035, -.17, .02, tongue=False)), hz=.38)
    h = V(sx, Y[3]+.02, seat)+V(-.13*1.25-.11, -.11, .05); C.add(tube([(0, 0, 0), (0, -.10, .12)], .010, 'aqua', 5).move(*h).set(line=0), 'cap_aR'); C.add(torus(.045, .010, 'aqua', 12, 5).rot('x', 60).move(0, -.12, .15).move(*h).set(line=0), 'cap_aR')
    # 9: rear gunner of rude faces
    kid(C, 'imp', (0, 2.10, seat+.10), 'limedk', 'doorred', [g(.23, 'lime', 13, 9, sq=(1.15, .95, .90)).move(0, 0, .13), *[tube(bez([(s*.22, 0, .18), (s*.40, 0, .28), (s*.46, 0, .36)], 5), .05, 'limedk', 7, rs=[.07, .06, .045, .025, .006]) for s in (-1, 1)]], ((0, -.17, .22), [eyeball(.072, x, -.175, .22, look=(-.18*x/.09, 0)) for x in (-.09, .09)]), ((0, -.20, .05), [*lips(.13, .06, -.195, .05, teeth=True), g(1, 'petal', 10, 7, sq=(.05, .055, .075), hull=.6).move(.02, -.225, .0)]), hz=.36)
    # the driver, who has eight arms and could use nine
    p = V(-.45, -1.84, 1.04); C.bone('dri', None, p); C.bone('dri_head', 'dri', p+V(0, 0, .22)); C.bone('dri_eyes', 'dri_head', p+V(0, -.2, .50)); C.bone('dri_mouth', 'dri_head', p+V(0, -.22, .34)); C.bone('dri_mug', 'dri', p+V(.16, -.06, .18)); C.bone('dri_bell', 'dri', p+V(-.16, 0, .20)); a = lambda q, w: C.add(q.move(*p).set(line=0), w)
    a(lathe([(.26, 0), (.24, .12), (.14, .26), (.13, .30)], 'coraldk', 14, smooth=70, ink=180), 'dri'); a(g(.27, 'coral', 17, 12, sq=(1, .95, 1.14)).move(0, .02, .52), 'dri_head'); a(lathe([(.285, .66), (.29, .72), (.20, .80), (.26, .88), (.10, .92), (0, .92)], ['black', 'busdk', 'busdk', 'busdk', 'busdk'], 16, smooth=40, ink=180), 'dri_head'); a(box(.34, .20, .025, 'black').rot('x', 12).move(0, -.32, .66), 'dri_head'); [a(q, 'dri_eyes') for x in (-.10, .10) for q in eyeball(.085, x, -.20, .50)]
    [a(q, 'dri_head') for x in (-.10, .10) for q in (g(.092, 'coraldk', 11, 8, sq=(1.05, .7, .62)).move(x, -.205, .555),)]; [a(q, 'dri_mouth') for q in lips(.05, .014, -.235, .345, tongue=False)]
    for P, w, r in (([(.14, -.06, .20), (.20, -.22, .28), (.16, -.34, .44)], 'dri', .05), ([(-.14, -.06, .20), (-.22, -.22, .30), (-.17, -.34, .46)], 'dri', .05), ([(.16, -.06, .18), (.36, -.04, .16), (.44, -.12, .30)], 'dri_mug', .045), ([(-.16, 0, .20), (-.34, 0, .30), (-.40, -.06, .52)], 'dri_bell', .045)): a(tube(crom(P, 5), r, 'coral', 6, rs=np.linspace(r, r*.45, 11), smooth=70, ink=180), w)
    a(cyl(.055, .11, 'bone', 10).move(.45, -.14, .30), 'dri_mug')
    return C
