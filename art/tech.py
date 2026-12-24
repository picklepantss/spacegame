"""Machinery with manners: parcel tubes overhead, and everything on the lane that spins, blinks or carries something."""
from homes import *

def parcel_tube(W, pts, name, r=.40, every=3.2, up=8):
    """a glass pneumatic line with chrome collars. pts in world space; the runtime sends capsules along it"""
    P = crom(pts, up); d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; W.bubble.append((I, tube(P, r, 'glassblue', 14, smooth=80, ink=180).set(line=0)))
    for i, s in enumerate(np.linspace(0, d[-1], max(3, int(d[-1]/every)+1))):
        c = V(*[np.interp(s, d, P[:, j]) for j in range(3)]); c2 = V(*[np.interp(min(s+.1, d[-1]), d, P[:, j]) for j in range(3)]); c1 = V(*[np.interp(max(s-.1, 0), d, P[:, j]) for j in range(3)]); t = (c2-c1)/np.linalg.norm(c2-c1); end = i in (0, max(3, int(d[-1]/every)+1)-1); k = .26 if end else .10; W.add(I, tube([c-t*k, c+t*k], r*1.16 if not end else r*1.34, 'chrome' if not end else 'coral', 14, smooth=40, ink=60)); W.add(I, tube([c-t*.03, c+t*.03], r*1.19, 'coral', 14, smooth=40, ink=180, hull=0).set(line=0)) if not end else None
    for sg in (1, -1): W.add(I, tube(P-V(0, 0, r*1.0)+np.array([0, 0, 0]), .035, 'chromedk', 5, ink=180, hull=.6).set(line=0)) if sg > 0 else None
    W.tubes[name] = [g3(q) for q in P[::2]]
def mast(W, x, y, z, z0=.1): W.add(I, loft([ring(circ(.30, 10)+V(x, y), z0), ring(circ(.16, 10)+V(x, y), z0+.5), ring(circ(.11, 10)+V(x, y), z-.35)], ['coral', 'chrome'], smooth=30), torus(.46, .07, 'chrome', 16, 6).rot('x', 90).move(x, y, z)); W.ccyl(I, x, y, .28, 0, 4)
# ------------------------------------------------------------------ things that turn
def atom(): # three electrons, no hurry
    o = [gball(.17, 'neonamber', 12, 8, glow=1).set(line=0)]
    for i in range(3): R = torus(.62, .022, 'chrome', 26, 5, hull=.7).set(line=0); e = gball(.075, ('neonpink', 'neonteal', 'coral')[i], 8, 6, glow=int(i < 2)).move(.62*math.cos(i*2), .62*math.sin(i*2), 0).set(line=0); o += [q.rot('x', 72).rot('z', i*60) for q in (R, e)]
    return o
def burst(): # a starburst off the side of a bowling alley
    o = [gball(.17, 'mustard', 12, 8).set(line=0)]
    for i in range(12): a = i*TAU/12; L = (.82, .52)[i % 2]; d = V(math.cos(a), 0, math.sin(a)); o.append(tube([d*.12, d*L], .03, 'gold', 5, rs=[.045, .016], hull=.7, smooth=70, ink=180).set(line=0)); o.append(gball(.066 if i % 2 == 0 else .046, 'bulbon' if i % 2 == 0 else 'neonpink', 8, 6, glow=1, hull=.7).move(*(d*L)).set(line=0))
    return o
def radar(): return [cyl(.05, .5, 'chrome', 6), lathe([(.04, 0), (.42, .10), (.70, .30), (.78, .46), (.73, .47), (.38, .20), (.02, .10)], 'bone', 18, smooth=50, ink=60, caps=(False, False)).rot('x', 62).move(0, -.02, .52), tube([(0, 0, .5), (0, -.62, .84)], .02, 'chrome', 5, hull=.6), gball(.06, 'coral', 8, 6).move(0, -.62, .84)]
def capsule(k): # what goes through the tubes
    o = [lathe([(.27, -.40), (.30, -.34), (.30, -.28), (.22, -.27)], 'coral', 14, smooth=40, ink=180), lathe([(.22, .27), (.30, .28), (.30, .34), (.27, .40)], 'coral', 14, smooth=40, ink=180)]
    o += {0: [gball(.20, 'crust', 12, 8, sq=(1, 1, .5)).move(0, 0, -.02), gball(.17, 'cheese', 12, 6, sq=(1.1, 1.1, .3)).move(0, 0, .07), gball(.17, 'crust', 12, 6, sq=(1, 1, .5)).move(0, 0, .12)], 1: [box(.30, .02, .22, 'offwhite').rot('z', 20).rot('x', 20), box(.12, .025, .08, 'doorred', hull=0).rot('z', 20).rot('x', 20).move(0, -.01, .08)], 2: [q.scale(.42).move(0, 0, -.22) for q in resident(2, 'plum')], 3: [q.scale(.34).move(0, 0, -.20) for q in resident(1, 'iris')]}[k]
    return [q.rot('x', 90) if False else q for q in o]
def swimmer():
    """on the way up to the bath; nose towards +z"""
    e = lambda x: [gball(.105, 'tooth', 9, 7, hull=.6).move(x, -.17, .30).set(line=0), gball(.05, 'black', 6, 5, hull=0).move(x*1.05, -.255, .33).set(line=0)]
    return [lathe([(0, -.42), (.10, -.34), (.22, -.10), (.25, .14), (.20, .34), (.09, .46), (0, .49)], 'mustard', 14, smooth=60, ink=180).set(line=0), *e(-.12), *e(.12), *[bevel(front(np.array([(0, 0), (s*.30, -.16), (s*.26, -.30), (0, -.16)]), -.02, .02, 'coral'), .006).move(s*.20, 0, .10) for s in (1,)], *[bevel(front(np.array([(0, 0), (0, -.16), (s*.26, -.30), (s*.30, -.16)]), -.02, .02, 'coral'), .006).move(s*.20, 0, .10) for s in (-1,)], bevel(front(np.array([(-.24, -.72), (0, -.60), (.24, -.72), (.06, -.36), (-.06, -.36)]), -.025, .025, 'coral'), .006)]
GEAR = dict(atom=atom, burst=burst, radar=radar, swimmer=swimmer, cap0=lambda: capsule(0), cap1=lambda: capsule(1), cap2=lambda: capsule(2), cap3=lambda: capsule(3))
