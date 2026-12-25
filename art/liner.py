"""The Long Weekend: a passenger ship. Seven decks, one funnel, no hurry.

She goes over every few minutes and never makes a sound, and the people aboard are all looking at us.   Run: python art/liner.py  ->  liner.glb
"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from props import *
from bake import *
import garden, parade
from kit import ball as gball
from scipy.interpolate import PchipInterpolator as Smooth
L = 112.; T_ = [0, .02, .06, .14, .24, .38, .55, .74, .90, 1.]
a_, b_, c_ = [Smooth(T_, q) for q in ([.25, 2.6, 5.4, 8.2, 9.5, 10.0, 9.0, 6.2, 3.1, 1.3], [.25, 2.4, 4.9, 7.2, 8.3, 8.6, 7.6, 4.9, 2.2, .9], [-1.6, -1.5, -1.2, -.5, 0, .2, .7, 1.9, 3.6, 5.0])]
def at(t, th, off=0.):
    """a point on her side: how far along, how far round (0 is starboard, 90 the top)"""
    q = lambda t, th: (lambda c, s, a, b: np.array([a*np.sign(c)*abs(c)**.86, -L/2+L*t, c_(t)+b*np.sign(s)*abs(s)**.86]))(math.cos(th), math.sin(th), float(a_(t)), float(b_(t)))
    p = q(t, th)
    if off: u, v = q(min(t+.004, 1), th)-q(max(t-.004, 0), th), q(t, th+.02)-q(t, th-.02); n = np.cross(v, u); n /= np.linalg.norm(n)+1e-9; n *= np.sign(n@(p-np.array([0, p[1], float(c_(t))]))) or 1; p = p+n*off
    return p
def hull():
    ts = np.concatenate([np.linspace(0, .18, 20)[:-1], np.linspace(.18, 1, 40)]); A = np.linspace(0, TAU, 57)[:-1]; s = fix_out(loft([np.array([at(t, a) for a in A]) for t in ts], 'frm', smooth=70, ink=180)); c = s.P.mean(1); t = np.clip((c[:, 1]+L/2)/L, 0, 1); r = (c[:, 2]-c_(t))/b_(t)
    s.paint('bump', r < -.30); s.paint('coral', (r >= -.30) & (r < -.20)); lounge = (t > .028) & (t < .150) & (r > .14) & (r < .60); return Soup(s.P[~lounge], s.c[~lounge], smooth=70, ink=180, line=0), Soup(s.P[lounge], 'window', smooth=70, ink=180, glow=1, line=0)
def pane(t, th, w=.95, h=.72, c='window'):
    """a round-cornered window with a light on behind it"""
    o = at(t, th, .10); u = at(t+.004, th, .10)-at(t-.004, th, .10); u /= np.linalg.norm(u); v = at(t, th+.02, .10)-at(t, th-.02, .10); v /= np.linalg.norm(v); k = np.linspace(0, TAU, 11)[:-1]+TAU/20; q = [o+u*w*np.sign(math.cos(a))*abs(math.cos(a))**.6+v*h*np.sign(math.sin(a))*abs(math.sin(a))**.6 for a in k]; P = np.array([[o, q[i], q[(i+1) % 10]] for i in range(10)]); n = np.cross(P[0, 1]-P[0, 0], P[0, 2]-P[0, 0]); P = P if n@(o-np.array([0, o[1], float(c_(t))])) > 0 else P[:, ::-1]; return Soup(P, c, smooth=60, ink=180, glow=1, line=0, hull=0)
def passenger(t, th, k):
    p = at(t, th, .16)-V(0, 0, .55); r = random.Random(k); h = r.uniform(.9, 1.25); o = [gball(1, 'ink', 9, 7, sq=(.42, .42, .75*h)).move(*p)]; q = p+V(0, 0, .95*h)
    o += [[gball(.44, 'ink', 9, 7).move(*q)], [gball(1, 'ink', 9, 7, sq=(.30, .30, .55)).move(*q)], [gball(.30, 'ink', 9, 7).move(*(q+V(0, d, .1))) for d in (-.42, .42)], [gball(.36, 'ink', 9, 7).move(*q), tube([q, q+V(0, .2, .8)], .05, 'ink', 5), gball(.13, 'ink', 6, 5).move(*(q+V(0, .2, .85)))]][k % 4]; return [x.set(line=0, hull=0) for x in o]
def name(side, s='THE LONG WEEKEND', h=2.5, r=.17, gap=.36):
    w = [garden.wide(k)[1] if k != ' ' else .5 for k in s]; x = -(sum(w)+gap*(len(s)-1))/2; o = []
    for i, k in enumerate(s):
        if k != ' ':
            for st in garden.LETTERS[k]:
                p = np.array([(x+q[0]-garden.wide(k)[0], q[1]) for q in st], float)*h; p = np.concatenate([np.linspace(p[j], p[j+1], 4)[:-1] for j in range(len(p)-1)]+[p[-1:]]); y = p[:, 0]*side-7.; t = (y+L/2)/L; f = np.clip((p[:, 1]-1.4)/b_(t), -.95, .95); th = np.arcsin(np.sign(f)*np.abs(f)**(1/.86)); o.append(tube(np.array([at(t_, th_ if side > 0 else math.pi-th_, .28) for t_, th_ in zip(t, th)]), r, 'lampglow', 6, smooth=80, ink=180, glow=1, hull=.4).set(line=0))
        x += w[i]+gap
    return o
def liner():
    P = [*hull()]; asin = lambda f: math.asin(f**(1/.86))
    for t in np.arange(.046, .150, .0235): P += [tube([at(t, a if s > 0 else math.pi-a, .05) for a in np.linspace(asin(.13), asin(.61), 6)], .16, 'frm', 7, smooth=80, ink=180).set(line=0) for s in (1, -1)]
    [P.extend(passenger(t, asin(.24) if s > 0 else math.pi-asin(.24), i)) for i, (t, s) in enumerate([(.055, 1), (.066, 1), (.083, 1), (.103, 1), (.112, 1), (.135, 1), (.060, -1), (.076, -1), (.090, -1), (.108, -1), (.128, -1), (.140, -1)])]
    r = random.Random(4)
    for s in (1, -1):
        for f, t0, t1 in ((.62, .20, .70), (.42, .185, .76), (-.47, .22, .64)):
            for t in np.arange(t0, t1, .0262): r.random() < .90 and P.append(pane(t, (asin(abs(f))*np.sign(f)) if s > 0 else math.pi-asin(abs(f))*np.sign(f), *((.95, .72) if f > 0 else (.62, .62))))
        P += name(s)
    # the deck you go up to when it's nice out, which it always is, or never
    y0 = -L/2+L*.36; top = lambda t: float(c_(t)+b_(t)); D = lambda k, z: np.column_stack([rrect(9.6*k, 34*k, 4.6*k, 9), np.full(40, z)])+V(0, y0+3, 0); z = top(.42)-1.1
    P += [loft([D(1, z), D(1, z+1.5), D(.985, z+1.7)], 'frm', smooth=60, ink=60), loft([D(.955, z+1.7), D(.955, z+3.2)], 'window', smooth=60, ink=180, glow=1, caps=(False, False)).set(line=0), loft([D(1.03, z+3.2), D(1.04, z+3.6), D(.95, z+4.2), D(.72, z+4.6)], 'frm', smooth=60, ink=60)]; P += [cyl(.12, 1.6, 'frmdk', 6).move(*(D(.965, 0)[i][:2]), z+1.7) for i in range(0, 40, 2)]
    F = lambda k, z_, dy: np.column_stack([rrect(4.4*k, 8.2*k, 2.15*k, 9), np.full(40, z_)])+V(0, y0+8+dy, 0); P += [loft([F(1.12, z+4.3, 0), F(1., z+5.4, .3), F(.93, z+8.0, 1.2)], 'coral', smooth=60, ink=60), loft([F(.93, z+8.0, 1.2), F(.90, z+9.4, 1.8)], 'frm', smooth=60, ink=60, caps=(False, False)), loft([F(.90, z+9.4, 1.8), F(.86, z+11.0, 2.5), F(.70, z+11.4, 2.7)], 'coral', smooth=60, ink=60)]
    hi = V(0, y0+10.7, z+11.6)
    for e, n in ((at(.03, math.pi/2, .4), 24), (at(.97, math.pi/2, .4), 30)):
        t = np.linspace(0, 1, n); q = hi+(e-hi)*t[:, None]-np.outer(np.sin(t*math.pi)*4.2, V(0, 0, 1)); P.append(tube(q, .05, 'bumpdk', 4, hull=0).set(line=0)); P += [gball(.27, ('lampglow', 'petal2', 'neonteal', 'neonpink')[i % 4], 8, 6, glow=1, hull=0).move(*p).set(line=0) for i, p in enumerate(q[1:-1])]
    # a tail, because she was drawn by somebody who liked whales
    for s in (1, -1):
        R = []; e = at(.965, 0); u = np.linspace(0, 1, 13)
        for k in u: w = 4.6*(1-k**2.6)**.5+.05; th = .75*(1-k*.6)*(1-k**6)**.5+.03; x = s*(.6+12.5*k); y = e[1]+1.0+7.5*k**1.5; a = np.linspace(0, TAU, 17)[:-1]; R.append(np.column_stack([np.full(16, x), y+w*np.cos(a)*.62, 5.0+1.4*k**2+th*np.sin(a)]))
        P.append(fix_out(loft(R, 'coral', smooth=70, ink=80)).set(line=0)); R = []
        for k in u: w = 5.0*(1-k**2.4)**.5+.05; th = .7*(1-k*.6)*(1-k**6)**.5+.03; x = s*(8.6+7.5*k); y = -L/2+L*.40+6*k**1.4; a = np.linspace(0, TAU, 17)[:-1]; R.append(np.column_stack([np.full(16, x), y+w*np.cos(a)*.7, -3.6-3.2*k+th*np.sin(a)]))
        P.append(fix_out(loft(R, 'bump', smooth=70, ink=80)).set(line=0))
        P.append(gball(.55, 'neonteal' if s > 0 else 'neonpink', 10, 8, glow=1).move(s*15.9, -L/2+L*.40+6, -6.8).set(line=0))
    P.append(gball(.9, 'neonteal', 14, 10, glow=1).move(*(at(1, 0)*V(0, 1, 1)+V(0, .3, 0))).set(line=0)); return P
if __name__ == '__main__': loose('liner.glb', dict(liner=liner()), 99); say('all aboard')
