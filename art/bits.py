"""Small hand props: fries, one fry, a pizza slice, a can, dough in flight, a ball, and a Yoohoo."""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
import kit
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'public', 'assets', '')
def fries():
    q = [loft([ring(rrect(.13, .085, .015, 1), 0), ring(rrect(.185, .115, .02, 1), .17)], 'capred', smooth=20, ink=30)]; r = np.random.default_rng(4)
    for i in range(15): x, y = r.uniform(-.07, .07), r.uniform(-.035, .035); q.append(box(.021, .021, r.uniform(.13, .20), 'fry' if i % 3 else 'gold').rot('y', x*190).rot('x', -y*220).move(x, y, .10))
    q.append(box(.07, .004, .07, 'capwhite').move(0, -.054, .05).set(hull=0)); return q
def fry(): return [box(.021, .021, .13, 'fry').move(0, 0, -.03)]
def slice_():
    o = [(-.11, .0), (0, -.26), (.11, .0)]; q = [plate(o, 0, .022, 'gold') if False else loft([ring([(-.11, .0), (0, -.27), (.11, .0)][::1], 0), ring([(-.115, .0), (0, -.28), (.115, .0)], .022)], 'fry', ink=20), tube([(-.125, .01, .015), (0, .03, .02), (.125, .01, .015)], .026, 'dough', 7, smooth=60)]
    q += [cyl(r, .006, 'pep', 8).move(x, y, .021) for x, y, r in ((-.04, -.05, .026), (.045, -.07, .024), (.0, -.15, .024))]; return q
def can(): return [cyl(.042, .12, 'doorteal' if 'doorteal' in kit.IDX else 'capred', 10, bev=.008), cyl(.043, .03, 'capwhite', 10).move(0, 0, .045).set(hull=0)]
def disc(): return [lathe([(.0, 0), (.20, .0), (.235, .012), (.235, .026), (.20, .034), (.0, .024)], 'dough', 18, smooth=50, ink=180)]
def bball(): return [kit.ball(.12, 'petal2', 14, 9)]
def yoohoo():
    """Fat, two colours, two buttons, one aerial. The front looks south, like everybody."""
    R = lambda w, d, z, x=0: ring(np.asarray(rrect(w, d, min(w, d)*.46, 3))+(x, 0), z); belly = [R(.085, .040, 0), R(.140, .070, .010), R(.166, .086, .036), R(.174, .090, .070), R(.172, .089, .092)]; top = [R(.172, .089, .092), R(.170, .088, .130), R(.163, .084, .176), R(.146, .072, .208), R(.100, .044, .224)]
    q = [loft(belly, 'doororange', smooth=50, ink=60), loft(top, 'doorteal', smooth=50, ink=60), torus(.0865, .0045, 'ink', 24, 5, ry=.0450).move(0, 0, .092).set(hull=0)]
    f = lambda w, h, r: np.asarray(rrect(w, h, r, 3)); q += [front(f(.126, .092, .022)+(0, .150), -.050, -.030, 'black', ink=30), front(f(.104, .072, .014)+(0, .150), -.0525, -.040, 'bulbwarm', ink=30).set(hull=0)]
    q += [kit.ball(.027, 'yellow', 12, 8, sq=(1.05, .55, 1)).move(-.040, -.044, .048), kit.ball(.021, 'grape', 12, 8, sq=(1, .6, 1)).move(.050, -.042, .044), cyl(.011, .030, 'capwhite', 8).rot('x', 90).move(.008, -.036, .046)]
    a = [(np.sin(i*np.pi/5)*(.034 if i % 2 == 0 else .016), np.cos(i*np.pi/5)*(.034 if i % 2 == 0 else .016)+.140) for i in range(10)]; q.append(front(np.array(a), .030, .048, 'yellow', ink=20))
    q += [tube([(-.050, 0, .205), (-.056, 0, .250), (-.063, 0, .292)], .0065, 'chrome', 6), kit.ball(.021, 'reddk' if False else 'capred', 12, 8).move(-.064, 0, .304)]; return q
if __name__ == '__main__':
    g = GLB()
    for n, q in dict(fries=fries(), fry=fry(), slice=slice_(), can=can(), disc=disc(), ball=bball(), yoohoo=yoohoo()).items(): m = Model(); [m.add(x) for x in q]; m.build(9); g.add(n, m)
    g.save(OUT+'bits.glb')
