"""What people in Meridian Towers have in their hands."""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
from merfit import *
from scene import flat
import kit
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'public', 'assets', '')
fl = lambda q, z=0: [p.rot('x', -90).move(0, 0, z) for p in q]   # drawn facing the front, then laid on its back
def handheld():
    """two people, four thumbs, one high score"""
    b = bevel(front(crect(-.17, .17, -.085, .085, .035), -.022, .022, 'coral', ink=34), .010, 2); return [b, front(crect(-.085, .085, -.058, .058, .012), -.027, -.018, 'mribdk', hull=0), front(crect(-.074, .074, -.048, .048, .008), -.031, -.024, 'screen', glow=1, hull=0), *[box(.030, .012, .010, 'cream3', hull=0, line=.5).rot('y', a).move(-.125, -.028, .004) for a in (0, 90)], *[cyl(.013, .012, c, 9, hull=0).rot('x', 90).move(.112+.028*i, -.022, -.012+.028*i) for i, c in enumerate(('mustard', 'mteal'))], tube([(.10, 0, .08), (.12, 0, .13), (.16, .01, .15)], .006, 'mribdk', 5), kit.ball(.014, 'neonamber', 7, 5, glow=1).move(.16, .01, .155)]
def parcel(w=.42, d=.32, h=.28, c='wood', t='cream3'): return [bevel(box(w, d, h, c), .012), box(w+.006, .06, h+.004, t, hull=.3, line=0), box(.13, .10, .006, 'paper', hull=0, line=.5).rot('z', 9).move(.10, -.02, h+.004), *[box(.05, .012, .007, 'coral', hull=0, line=0).rot('z', 9).move(.10, -.03+.022*i, h+.005) for i in range(2)]]
def ladle(): return [tube([(0, 0, 0), (0, -.01, .20), (0, -.02, .40)], .013, 'chrome', 7), lathe([(.01, -.075), (.055, -.055), (.075, 0), (.066, 0), (.045, -.045)], 'chrome', 14, smooth=40, ink=60).move(0, -.045, 0), cyl(.062, .004, 'cheese', 12, hull=0).move(0, -.045, -.012), kit.ball(.022, 'coral', 8, 6).move(0, -.02, .41)]
def mug(c='mteal'): return [lathe([(.058, 0), (.066, .01), (.066, .12), (.056, .12), (.056, .10)], c, 16, smooth=40, ink=60), cyl(.056, .004, 'wood', 14, hull=0).move(0, 0, .098), torus(.038, .012, c, 12, 6, arc=.52).rot('x', 90).rot('z', -90).move(.066, 0, .062)]
def soup(): return [lathe([(.05, 0), (.06, .012), (.105, .06), (.115, .085), (.105, .085), (.05, .03)], 'coral', 18, smooth=40, ink=60), cyl(.099, .004, 'cheese', 16, hull=0).move(0, 0, .072), *[kit.ball(.020, c, 7, 5, sq=(1, 1, .6), hull=.4).move(x, y, .077).set(line=0) for x, y, c in ((-.04, .02, 'lime'), (.035, .04, 'petal'), (.02, -.045, 'cream3'))]]
def starpatch(z, n=5, s=1.): 
    q = []; r = random.Random(4)
    for i in range(n): a = i*2.4; d = .17*math.sqrt(i/n)*s; q += [front(star2p(.045*s, ph=r.uniform(0, 72)), 0, .006, 'mustard', hull=0, line=.5).rot('x', -90).move(d*math.cos(a)*1.35, d*math.sin(a), z)]
    return q
def blanket():
    """folded, warm, and exactly the right number of stars"""
    q = [bevel(box(.46-.02*i, .32-.015*i, .062, ('navy', 'skydk', 'navy')[i]), .024, 2).move(.006*(i % 2), 0, .062*i) for i in range(3)]; return q+starpatch(.187, 6)+[box(.462, .02, .19, 'mustard', hull=0, line=0).move(0, -.150, 0).set(line=0)] if False else q+starpatch(.187, 6)
def spread():
    """the same blanket, doing its job. Somebody small fits underneath"""
    n, m = 14, 18; w, l = 1.02, 1.30; f = lambda u, v: (u*w/2*(1+.05*math.sin(v*5)), v*l/2, .075+.13*math.exp(-(u*2.1)**2)*(1-max(0, v)**2*.35)-.20*max(0, abs(u)-.80)*1.0+.012*math.sin(u*9+v*4)); g = np.array([[f(-1+2*i/n, -1+2*j/m) for i in range(n+1)] for j in range(m+1)]); T = []
    for j in range(m):
        for i in range(n): a, b, c, d = g[j, i], g[j, i+1], g[j+1, i+1], g[j+1, i]; T += [(a, b, c), (a, c, d)]
    top = Soup(np.array(T), 'navy', smooth=60, ink=180, line=0); r = random.Random(7); st = []
    for i in range(13): u, v = -.72+.36*(i % 5)+r.uniform(-.06, .06), -.75+.58*(i//5)+r.uniform(-.08, .08)+.12*(i % 2); p = f(u, v); st.append(front(star2p(.055, ph=r.uniform(0, 72)), 0, .012, 'mustard', hull=0, line=.4).rot('x', -90).move(p[0], p[1], p[2]+.004))
    rim = [sweep([tuple(g[0, i]) for i in range(n+1)], np.array([(-.02, -.02), (.02, -.02), (.02, .02), (-.02, .02)]), 'skydk', smooth=60, ink=180, hull=.5)]
    return [top, *st, *rim]
def hamper(): return [lathe([(.19, 0), (.21, .02), (.25, .28), (.27, .30), (.24, .30), (.19, .03)], ['aqua', 'aqua', 'aqua', 'mustard', 'aqua'], 18, smooth=36, ink=46), *[kit.ball(1, c, 10, 7, sq=(.13, .11, .07), smooth=60, ink=180, line=0).rot('z', a).move(.09*math.cos(a), .09*math.sin(a), .28+z) for a, c, z in ((0, 'coral', .02), (2, 'cream3', .03), (4, 'sky', .0), (5.2, 'mustard', .05))]]
def groceries(): return [bevel(box(.30, .20, .34, 'cream3'), .012), front(star2p(.06)+V(0, .17), -.108, -.098, 'coral', hull=0, line=.5), *[tube([(x, 0, .32), (x*1.25, .01, .50), (x*1.6+.03, 0, .60)], .014, 'lime', 6, rs=np.linspace(.018, .008, 9)[:3] if False else None) for x in (-.08, -.02)], kit.ball(.065, 'petal', 10, 7).move(.07, 0, .36), tube([(.02, .05, .30), (.03, .05, .52)], .034, 'dough', 8, smooth=60, ink=180)]
def toy(): return [kit.ball(.13, 'mustard', 16, 11), torus(.131, .012, 'coral', 24, 6), *[kit.ball(.02, 'cream3', 7, 5).move(.12*math.cos(a), .12*math.sin(a), .055).set(line=0) for a in np.arange(5)*1.257]]
def slate(): return [bevel(front(crect(-.12, .12, 0, .32, .03), -.012, .012, 'mteal', ink=34), .006), front(crect(-.098, .098, .03, .29, .02), -.018, -.010, 'screen', glow=1, hull=0)]
if __name__ == '__main__':
    G = GLB()
    for n, f in dict(handheld=handheld, parcel=parcel, parcel2=lambda: parcel(.30, .26, .20, 'cloth5', 'coral'), ladle=ladle, mug=mug, mug2=lambda: mug('mustard'), soup=soup, blanket=blanket, spread=spread, hamper=hamper, groceries=groceries, toy=toy, slate=slate).items():
        m = Model(); m.add(*flat(f())); m.build(9); kit.bvh_of(m.P); u, nn, iv = uniq(m.P, m.N); m.AO = np.clip(par(kit._ao_job, u, nn, 14, .5, chunks=8)[iv], .45, 1).reshape(-1, 3); G.add(n, m); print(n, len(m.P)//3 if m.P.ndim == 2 else len(m.P))
    G.save(OUT+'towerbits.glb')
