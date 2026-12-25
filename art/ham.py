"""Number 6: the Hamiltons'. A family home, planned from the rooms outwards.

 ground floor   living room with the round booth | hall with the stairs | kitchen and laundry corner
 upstairs       Ham's room (and its unofficial balcony) | parents' room | bathroom | landing
 on top         the observatory, where Dad goes to be alone with the telescope
"""
from rooms import *
from homely import *
from flora import mushroom, tuft

UP = 3.24          # upstairs floor
ZU = 2.92          # where the upper shells start
def ham_home(W, F, num=6, col='coral', dx=2.75, beds=True):
    H1, H2, f = 3.2, 3.4, UP-ZU; W.static.grp = 0
    brow = [(0, -.42), (.42, -.04), (.70, 0), (2.42, 0), (2.56, .34), (2.82, .34), (3.02, -.10), (3.16, -.95)]
    A = Shell(W, F, rect(-5.8, -5.0, 1.1, 1.4, (1.55, 1.35, .5, .9)), 0, 3.16, prof=brow, cl=.28, inside=('livfloor', 'livwall', 'livceil'))                                                          # living room
    B = Shell(W, F, rect(.6, -2.3, 5.4, 6.9, (.4, .55, 1.1, .4)), 0, H1, inside=('hallfloor', 'hallwall', 'hallceil'))                                                                                   # hall
    C = Shell(W, F, rect(-5.2, .9, 1.1, 6.9, (.6, .4, .4, 1.3)), 0, H1, inside=('kitfloor', 'kitwall', 'kitceil'))                                        # kitchen
    D = Shell(W, F, rect(-3.3, -4.0, 1.35, 1.5, (1.15, 1.0, .4, .7)), ZU, H2-.1, fl=f, lean=.055, inside=('bedfloor', 'bedwall', 'bedceil'))               # Ham
    P = Shell(W, F, rect(.85, -4.5, 5.9, 1.5, (1.05, 1.35, .9, .4)), ZU, H2+.25, fl=f, lean=.055, inside=('parfloor', 'parwall', 'parceil'))               # parents
    E = Shell(W, F, rect(-2.9, 1.0, 5.4, 6.9, (.6, .4, 1.3, 1.3)), ZU, H2-.1, fl=f, inside=('hallfloor', 'hallwall', 'hallceil'))                                                                        # landing, bathroom
    T = Shell(W, F, rect(1.0, -2.3, 5.3, 3.5, (1.1, 1.1, 1.1, 1.1)), 6.34, 2.6, hollow=False, lean=.05)                                                    # observatory
    # ---------------------------------------------------------------- windows and doors
    A.window(A.on(7, -1.75)-A.Lt, A.on(2, -.72), .92, 2.36, .42)
    W.anchor('door%d' % num, door(B, B.on(1, dx-1.12), 1.9, 2.5, col, 'front%d' % num), (0, -.55, 0))
    B.window(B.on(3, .9), B.on(3, 2.6), 1.05, 2.25, .36); [B.window(B.on(3, 3.45+i*.95), B.on(3, 4.05+i*.95), 1.15+i*.24, 1.85+i*.24, .16) for i in range(3)]; B.window(B.on(5, 1.0), B.on(5, 2.9), 1.05, 2.3, .36)
    C.window(C.on(7, 1.1), C.on(7, 3.1), 1.12, 2.3, .34); C.window(C.on(5, 2.9), C.on(5, 4.45), 1.16, 2.3, .34)
    D.window(D.on(0, .75), D.on(2, -.70), f+.70, f+2.06, .46, 1); door(D, D.on(7, 2.5), 1.25, 1.95, 'gasket', 'hatch', plates=False, glass=True)
    P.window(P.on(0, .85), P.on(2, -.95), f+.66, f+2.08, .5); P.window(P.on(3, 1.2), P.on(3, 3.2), f+.72, f+2.1, .4, 2)
    E.window(E.on(6, .35), E.on(7, 1.4), f+.8, f+2.1, .38, 2); E.window(E.on(3, 1.8), E.on(3, 3.9), f+.7, f+2.1, .4); E.window(E.on(5, 3.9), E.on(5, 5.4), f+1.1, f+2.1, .34, 3)
    T.window(T.on(0, .5), T.on(2, -.5), .85, 1.85, .34, 3)
    # ---------------------------------------------------------------- ways through
    lb = Way(.85, -.75, 1.9, 2.42, .06, 90); lk = Way(-1.1, 1.15, 2.4, 2.42, .06); kb = Way(.85, 2.7, 1.3, 2.3, .06, 90); hd = Way(.15, 1.25, 1.15, 2.25, UP); pd = Way(2.45, 1.25, 1.15, 2.25, UP); bd = Way(1.95, 4.5, 1.1, 2.25, UP, 90)
    lb.through(A, B); lk.through(A, C); kb.through(B, C); hd.through(D, E); pd.through(P, E)
    well = box(1.42, 3.95, .9, 'hallwall').move(4.30, 3.475, 2.62); ca, cb, cc, cd, cp, ce = (q.cavity(.03) for q in (A, B, C, D, P, E)); L = lambda *w: [q.cutter() for q in w]
    A.raise_(cb, cc, *L(lb, lk)); B.raise_(ca, cc, well, *L(lb, kb)); C.raise_(ca, cb, *L(lk, kb)); D.raise_(cp, ce, *L(hd)); P.raise_(cd, ce, *L(pd)); E.raise_(cd, cp, well, *L(hd, pd)); T.raise_()
    [w.line(W, F, .46) for w in (lb, lk, kb, hd, pd)]
    [q.walls() for q in (A, B, C)]; [q.walls(UP-.1) for q in (D, P, E)]; [q.roof() for q in (A, C, D, P, E)]; T.col()      # the hall's ceiling is the upstairs floor
    for x0, y0, x1, y1 in ((-3.2, -4.1, 5.8, 1.5), (-2.8, 1.5, 3.55, 6.8), (3.55, 5.45, 5.3, 6.8), (5.0, 1.5, 5.3, 5.45)): W.cbox(F, (x0+x1)/2, (y0+y1)/2, x1-x0, y1-y0, ZU, UP, 'floor')
    W.floors += [(F, q.p, q.z, q.z+q.H) for q in (A, B, C, D, P, E)]
    # ---------------------------------------------------------------- the outside of it
    for q, k in ((A, (A.on(1, 1.25), A.on(1, 2.95), A.on(3, 1.2))), (P, (P.on(1, 1.3), P.on(3, .5), P.on(3, 4.0))), (D, (D.on(1, 1.3), D.on(7, .55))), (E, (E.on(3, 1.2), E.on(5, 1.2), E.on(5, 5.6))), (C, (C.on(5, 4.1), C.on(7, .5))), (B, (B.on(3, .5), B.on(3, 4.4))), (T, (T.on(1, 1.0), T.on(3, 1.2)))): q.seams(*k)
    collar(W, F, offs(D.p, -.10), 3.0, 3.36, 'gasketdk'); collar(W, F, offs(E.p, -.12), 3.0, 3.34); collar(W, F, offs(T.p, -.16), 6.34, 6.86, 'gasketdk')
    soffit(W, F, 2.15, -3.35, ZU+.02); soffit(W, F, 3.75, -3.35, ZU+.02); intercom(W, F.sub(4.45, -2.32, 0, 1.15))
    for q, u, z, w, h in ((C, C.on(7, .55), .55, .6, .5), (E, E.on(5, 1.7), ZU+1.0, .7, .5), (B, B.on(3, 5.6), .5, .7, .55)): hatchplate(W, q.frm(u, z-q.z), w, h)
    W.goalwall = C.frm(C.on(5, 1.0), 0); vent(W, B.frm(B.on(5, 3.3), .45), 1.0, .36); vent(W, C.frm(C.on(5, 1.0), .45), 1.0, .36); vent(W, E.frm(E.on(3, 5.0), .9), .8, .32); heatpump(W, B.frm(B.on(5, 1.6), 0).sub(0, -.42))
    # the rib it is clamped to
    R = crom([(7.5, -4.9, -.5), (7.55, -3.4, 2.4), (7.35, -1.2, 5.4), (6.2, 1.2, 7.9), (4.4, 3.9, 9.6), (2.4, 7.0, 10.4), *into(W, F, .6, 10.0, 10.9)], 7); at_, fr, RL = rib(W, F, R, 1.35, .85, up=(.85, .50, .20), flare=1.5); ribcol(W, F, R, .62); riblight(W, F, at_, fr, (2.2, 5.2, 8.6, 12.0))
    for x, y, z, w, d, h in ((6.25, -1.9, 4.35, .95, .8, 1.3), (6.22, .5, 5.5, 1.0, .8, 1.0), (5.2, 2.3, 7.95, .9, .9, .9)): clampon(W, F, (x, y, z+h/2), w, d, h)
    receiver(W, F.sub(5.0, -2.36, 0), 'tube6'); glasstube(W, F, crom([(5.0, -2.5, 1.36), (5.0, -2.52, 2.1), (5.25, -2.75, 2.75), (6.05, -3.15, 3.3), (6.25, -2.9, 4.2), (6.35, -2.2, 4.9)], 7), .19, (.03, .36, .98))
    # beds under the window: tall ones at the ends, so nobody grows across the view
    if beds: planter(W, F, [(-5.6, -6.1), (1.2, -6.1), (1.2, -4.4), (-5.6, -4.4)])
    rg = random.Random(6)
    for x, y, k, s_ in () if not beds else ((-4.95, -5.5, 0, .95), (-4.2, -5.7, 1, .75), (-3.5, -5.35, 0, .50), (-2.7, -5.65, 1, .6), (-2.0, -5.35, 2, .55), (-1.3, -5.65, 1, .65), (-.6, -5.4, 0, .55), (.1, -5.65, 1, .8), (.7, -5.35, 0, 1.0)): G = F.sub(x, y, rg.uniform(0, 360), .26); (curl_plant(W, G, s_, 'fern', 'coral', int(x*7) % 5) if k == 0 else leafy(W, G, s_*.8, 'leafblue', 7, int(x*5) % 7) if k == 1 else bulb_plant(W, G, s_, 'leafblue', 'petal', 3, 2))
    if beds: bollard(W, F.sub(1.45, -6.6)); bollard(W, F.sub(4.05, -6.6))
    # ================================================================ rooms
    W.static.grp = num; inn = lambda q: Polygon(offs(q.p, -q.t+.01)); G = F.sub(0, 0, 0, .06); U = F.sub(0, 0, 0, UP)
    boards(W, G, inn(A), c='livfloor'); boards(W, G, inn(B), c='hallfloor', along='y'); boards(W, U, inn(D), c='bedfloor'); boards(W, U, inn(P), c='parfloor'); boards(W, U, Polygon(offs(E.p, -.33)).difference(sbox(3.59, 1.50, 6, 5.45)), c='hallfloor')
    # living room
    S = G.sub(-2.35, -2.05); rug(W, S, circ(2.35, 26), 'rugblue', 'sheet'); arcsofa(W, S, 1.75, 5, 175); roundtable(W, S, 1.0, at=(58, 90, 121)); BK = S.sub(1.50*math.cos(math.radians(121)), 1.50*math.sin(math.radians(121)), 31, .445); W.add(BK, bevel(box(.40, .30, .055, 'coral'), .01), bevel(box(.36, .32, .05, 'bone'), .01).rot('z', 8).move(0, 0, .057), bevel(box(.38, .30, .06, 'teal'), .01).rot('z', -5).move(0, 0, .109)); ringlamp(W, S, 0, 0, 2.48, 1.15)
    shelves(W, G.sub(-4.0, .84), 1.9, 2.1, 4, 3); goggle(W, G.sub(-4.74, -3.88, 146)); picture(W, G.sub(-5.46, -1.0, 90, 1.12), 'photo3', 1.10, .78); pot(W, G.sub(.15, -3.55, 20), 'teal', leafy, .8); spot(W, G, -4.3, .1, 2.82); spot(W, G, -.3, -.2, 2.82)
    # hall
    stairs(W, G.sub(4.30, 1.45), 12, .265, .33); coats(W, G.sub(5.04, .15, -90)); rug(W, G.sub(dx, -1.1), rrect(1.9, 1.0, .25, 2), 'cushiondk', 'cushion'); spot(W, G, 2.6, -1.0, 2.82, .9, 5.2); spot(W, G, 2.0, 1.9, 2.82, .8, 5.); spot(W, G, 2.4, 5.0, 2.82, .8, 5.); poster(W, G.sub(.96, .95, 90, 1.25), 1); shelves(W, G.sub(2.2, 6.36), 1.7, 1.0, 2, 8)
    den(W, G.sub(4.25, 3.42, -90)); W.add(G.sub(-3.95, -2.95, 0), soft_(.46, .42, .12, 'mustard', .06)); W.ccyl(G.sub(-3.95, -2.95), 0, 0, .19, 0, .11, 'low'); W.anchor('tvspot', G, (-3.95, -2.95, .12))
    # kitchen
    kitchen(W, G.sub(-2.0, 6.20), 4.4, window=(-1.8, -.2)); cold(W, G.sub(.26, 5.55, -78)); elbow(W, G.sub(-2.0, 6.20)); I_ = G.sub(-2.0, 3.35); W.add(I_, bevel(box(2.3, .9, .82, 'sage'), .06, 1).move(0, 0, .04), bevel(box(2.5, 1.1, .08, 'bone'), .03, 1).move(0, 0, .86)); W.cbox(I_, 0, 0, 2.5, 1.1, 0, .94, 'low')
    for x in (-.8, 0, .8): W.add(I_, *[q.move(x, -.85, 0) for q in seat(.62, 'mustard')]); W.ccyl(I_, x, -.85, .2, 0, .62, 'low')
    W.add(I_, *[q.move(-.6, .05, .94) for q in bowl('coral', .22)], *[gball(.07, c, 8, 6).move(-.6+x, .05+y, 1.02).set(line=0) for x, y, c in ((-.07, 0, 'lime'), (.07, .04, 'pep'), (0, -.07, 'mustard'))], box(.55, .36, .03, 'wood').move(.5, .0, .94), cyl(.09, .10, 'crust', 12, .075).move(.42, 0, .97)); spot(W, G, -2.0, 3.3, 2.82, 1., 5.6); spot(W, G, -4.0, 4.6, 2.82, .7); washball(W, G.sub(-4.50, 2.55, 90)); W.add(G.sub(-1.02, 6.02, 8, .94), *jar()); W.node('jarlid', G.sub(-1.02, 6.02, 8, 1.14), *jarlid()); W.anchor('jar', G, (-1.02, 6.02, .94)); W.anchor('boxes', G, (-1.05, 3.40, .94)); W.add(I_.sub(.92, .12, -14, .94), *boxofbits()); W.add(I_.sub(1.02, -.16, 22, .94), *boxofbits('coral', 'aqua'))
    # Ham's room
    bunk(W, U.sub(.30, -2.15)); desk(W, U.sub(-1.75, .74, 0), 1.45); thinkbox(W, U.sub(-1.44, .84, -6, .74)); W.add(U.sub(-1.75, .12, 180), *flat(chair('sheet'))); W.ccyl(U.sub(-1.75, .12), 0, 0, .22, 0, .46, 'low')
    wardrobe(W, U.sub(.79, -.12, -90)); treasures(W, U.sub(-2.83, -.38, 90)); playset(W, U.sub(-1.02, -3.26, 180)); beanbag(W, U.sub(-1.42, -1.66, 0)); W.add(U.sub(-.74, -1.92, 0), soft_(.52, .48, .16, 'coral', .07)); W.ccyl(U.sub(-.74, -1.92), 0, 0, .24, 0, .16, 'low'); rug(W, U.sub(-1.15, -2.05), circ(1.05, 22), 'mustard', 'cushion'); mess(W, U); mobile(W, U.sub(.20, -2.75, 0, 2.70), .68); ceilingstars(W, U.sub(.05, -1.75), 2.665)
    spot(W, U, -1.15, -.85, 2.67, 1.15, 5.6); [paper_(W, U.sub(x, y, a, z), 'print%d' % n, w, h, t) for n, x, y, a, z, w, h, t in ((0, .985, -2.66, -90, 1.32, .62, .86, -2), (1, .985, -1.76, -90, 1.42, .54, .74, 3), (2, -.80, 1.14, 0, 1.46, .44, .60, 4), (3, -2.46, 1.10, 40, 1.40, .42, .58, -5), (4, -1.62, 1.14, 0, 1.36, .46, .34, -3))]
    # parents' room
    bed(W, U.sub(4.2, -.08), 1.7, 2.1, 'petal3', 'plumlt', star=False); W.add(U.sub(2.0, -2.95, 200), *flat(chair('mustard'))); shelves(W, U.sub(1.40, -1.2, 90), 1.6, 2.0, 4, 21); rug(W, U.sub(3.4, -2.2), rrect(2.4, 1.6, .3, 3), 'sage', 'mint'); spot(W, U, 3.4, -1.9, 3.02, 1.1, 5.8); pot(W, U.sub(5.0, -2.9, 0), 'coral', curl_plant, .75)
    # landing and bathroom
    partition(W, F, 1.95, 2.95, 1.95, 6.6, UP, UP+2.7, [bd]); partition(W, F, -2.6, 2.95, 1.95, 2.95, UP, UP+2.7); terrace_rail(W, U, [(3.52, 5.40), (3.52, 1.47), (5.05, 1.47)], 0, .92); spot(W, U, 2.6, 4.0, 2.66, .9, 5.4); spot(W, U, -.6, 2.1, 2.66, .8, 4.6); pot(W, U.sub(-2.0, 2.2, 0), 'mustard', bulb_plant, .75); poster(W, U.sub(2.05, 3.4, 90, 1.2), 3); [picture(W, U.sub(x, 2.865, 0, z), 'photo%d' % n, w, h, c) for n, x, z, w, h, c in ((0, .30, 1.24, .74, .54, 'wood'), (1, 1.14, 1.36, .40, .50, 'gasket'), (2, -.52, 1.30, .44, .44, 'coraldk'))]
    W.add(U, plate(sbox(-2.5, 3.04, 1.86, 6.54).intersection(Polygon(offs(E.p, -.33))), .012, .03, 'tile', ink=180, hull=0, line=0)); [W.line(U, [(x, 3.05, .034), (x, 6.5, .034)], .4) for x in np.arange(-1.9, 1.8, .6)]; [W.line(U, [(-2.0, y, .034), (1.85, y, .034)], .4) for y in np.arange(3.6, 6.4, .6)]; bathroom(W, U.sub(-.35, 6.5)); spot(W, U, -.2, 4.7, 2.66, .9, 5.)
    W.static.grp = 0; W.anchor('home', F, (dx, -.6, .06)); W.anchor('room%d' % num, F, (0, 0, 2)); W.anchor('homekitchen', F, (-2.0, 5.48, .06), 180); W.anchor('homeseat', S, (0, 1.6, .46)); W.warmth = {**getattr(W, 'warmth', {}), **{k: .5 for k in ('coldshut', 'coldring', 'washing', 'elbase', 'elarm', 'elfore', 'elhand', 'elspoon', 'earL', 'earR', 'duvetout', 'duvetin', 'paddle0', 'paddle1', 'wardL', 'wardR', 'jarlid')}}; [W.anchor(n_, S, (r_*math.cos(math.radians(a_)), r_*math.sin(math.radians(a_)), 0), a_-90) for n_, a_, r_ in (('homedad', 58, 1.50), ('homenib', 121, 1.46))]; W.anchor('homemum', F, (dx+.66, -2.62, .06)); W.anchor('homefridge', G, (.28, 5.6, 0), -90); W.anchor('homebed', U, (.30, -2.15, 0)); W.anchor('homewin', U, (-1.98, -3.42, 0)); W.anchor('homebean', U, (-1.42, -1.66, 0), 0); W.anchor('homecush', U, (-.74, -1.92, 0), 0); W.anchor('homehall', F, (2.6, -.9, .06)); W.anchor('homedesk', U, (-1.75, .12, 0)); W.anchor('homelanding', U, (2.6, 4.2, 0))
