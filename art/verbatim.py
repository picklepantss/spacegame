"""Verbatim. A butler under a dish cover, on a wheel. He does exactly what you say, which is not at all the same as what you want.
Rigid parts, each drawn round its own hinge; the game does the bending. Run: python art/verbatim.py"""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from npcs import *
gball = kit.ball
A_ = os.environ.get('OUT', OUT); g_ = lambda q: q.set(line=0)
def wheel():
    """hinge: the axle, .23 up"""
    q = [torus(.180, .050, 'rubber', 22, 8, smooth=60, ink=80).rot('y', 90), *[cyl(.125, .012, 'satcream', 18, bev=.003, smooth=30, ink=50).rot('y', 90).move(s*.030-.006, 0, 0) for s in (-1, 1)], *[gball(.042, 'satbrass', 10, 7, sq=(.7, 1, 1)).move(s*.045, 0, 0) for s in (-1, 1)]]
    return q+[cyl(.018, .010, 'satred', 7, hull=0).rot('y', 90).move(s*.040-.005, .078*math.cos(a), .078*math.sin(a)) for s in (-1, 1) for a in np.arange(5)*TAU/5]
def body():
    """hinge: the axle"""
    q = [g_(tube([(s*.030, 0, .40), (s*.088, .0, .30), (s*.092, 0, .0)], .019, 'satbrass', 7, smooth=80, ink=180)) for s in (-1, 1)]
    prof = lambda k: lathe([(.050, .335), (.105, .355), (.150, .43), (.176, .56), (.182, .68), (.150, .785), (.075, .815)], k, 20, smooth=60, ink=180, caps=(True, True)).scale(1, .82, 1)
    w = prof('satteal'); front_ = np.array([(math.atan2(p[0], -p[1])) for p in w.cen()]); z = w.cen()[:, 2]; w.c = np.where(np.abs(front_) < .30+.55*np.clip((z-.56)/.22, 0, 1), IDX['satcream'], w.c); q.append(w)
    q += [torus(.150, .010, 'satbrass', 20, 4, ink=180).scale(1, .82, 1).move(0, 0, .43), *[g_(gball(.013, 'satbrass', 7, 5)).move(0, -.146-.004*i, .50+.075*i) for i in range(3)]]
    for s in (1, -1): q.append(loft([np.column_stack([circ(a, 6)[:, 0]*.45, circ(a, 6)[:, 1], np.full(6, b)]) for a, b in ((.012, 0), (.046, .052), (.038, .078))], 'satred', smooth=40, ink=180).rot('y', 90*s).move(0, -.112, .792))
    q += [gball(.019, 'satreddk', 7, 5).move(0, -.114, .792), *[gball(.050, 'satteallt', 10, 7).move(s*.176, 0, .725) for s in (-1, 1)]]
    return q+[torus(.033+.004*(i % 2), .008, 'chrome', 12, 4, ink=180).move(0, 0, .822+.022*i) for i in range(4)]
def head():
    """hinge: the neck. A dish cover, with somebody under it"""
    q = [lathe([(.185, .030), (.196, .044), (.186, .058), (.178, .120), (.142, .200), (.080, .250), (.004, .262)], 'chrome', 24, smooth=50, ink=60, caps=(False, False)), g_(lathe([(.183, .034), (.150, .070), (.02, .080)], 'chromedk', 20, caps=(False, False), hull=0).flip()), cyl(.013, .024, 'satbrass', 8).move(0, 0, .258), gball(.027, 'satbrass', 10, 7).move(0, 0, .300)]
    q += [g_(lathe([(.030, -.012), (.110, .000), (.142, .038), (.146, .080)], 'edgedk', 18, smooth=60, ink=180, caps=(True, False))), torus(.148, .008, 'satbrass', 22, 4, ink=180).move(0, 0, .034)]
    return q
def eye():
    """a lamp each. Hinge: its own middle"""
    return [cyl(.047, .030, 'edgedk', 14).rot('x', 90).move(0, .020, 0), g_(gball(1, 'satglow', 13, 8, sq=(.040, .016, .040), glow=1, hull=.4)).move(0, -.010, 0)]
def lid(): return [g_(front(np.array([(-.049, 0), *[(-.049*math.cos(a), .053*math.sin(a)) for a in np.linspace(.25, math.pi-.25, 9)], (.049, 0)]), -.030, -.020, 'chrome', ink=60))]
def arm():
    """hinge: the shoulder. Hangs"""
    return [g_(tube([(0, 0, 0), (0, 0, -.225)], .017, 'satbrass', 7, ink=180)), gball(.029, 'satteallt', 9, 6).move(0, 0, -.225)]
def fore():
    """hinge: the elbow. Hangs"""
    q = [g_(tube([(0, 0, 0), (0, 0, -.170)], .015, 'satbrass', 7, ink=180)), lathe([(.024, -.205), (.037, -.195), (.034, -.165), (.022, -.160)], 'satcream', 10, smooth=40, ink=50), gball(1, 'glove', 10, 7, sq=(.040, .030, .044)).move(0, 0, -.235)]
    return q+[g_(tube([(x*.6, 0, -.255), (x*1.15, -.006, -.295), (x, -.014, -.315)], .0125, 'glove', 6, smooth=80, ink=180)) for x in (-.030, 0, .030)]+[g_(tube([(.030, -.008, -.225), (.056, -.018, -.250)], .0125, 'glove', 6, smooth=80, ink=180))]
if __name__ == '__main__':
    G = GLB()
    for n, f in dict(wheel=wheel, body=body, head=head, eye=eye, lid=lid, arm=arm, fore=fore).items():
        m = Model(); m.add(*[x for x in f()]); m.build(9); kit.bvh_of(m.P); u, nn, iv = uniq(m.P, m.N); m.AO = np.clip(par(kit._ao_job, u, nn, 14, .4, chunks=8)[iv], .5, 1).reshape(-1, 3); G.add(n, m); print(n, len(m.P), end='  ')
    G.save(A_+('' if A_.endswith('/') else '/')+'verbatim.glb')
