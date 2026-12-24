"""Props with a punchline: an empty pizza box, a full one that stacks, crusts, and the little stage where everybody rehearses."""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
from scene import flat
import kit
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'public', 'assets', '')
W2, H = .56, .075
def crust(a0=0, a1=130, r=.17, z=.028): return tube([(r*math.cos(math.radians(a)), r*math.sin(math.radians(a)), z) for a in np.linspace(a0, a1, 9)], .022, 'dough', 7, rs=np.r_[.012, .02, .024, .022, .025, .022, .024, .02, .010], smooth=60, ink=180)
def tray(c='bone'):
    t = .014; q = [box(W2, W2, t, c)]
    for a in range(4): q.append(box(W2, t, H, c).move(0, -W2/2+t/2, 0).rot('z', a*90))
    q.append(box(W2-.05, W2-.05, .003, 'offwhite').move(0, 0, t).set(hull=0)); return q
def logo(z, s=1.):   # a small ringed planet with a slice missing
    return [cyl(.105*s, .004, 'doorred', 18, ph=8).move(0, 0, z).set(hull=0), cyl(.085*s, .004, 'gold', 18, ph=8).move(0, 0, z+.003).set(hull=0, line=0), *[cyl(.017*s, .004, 'doorred', 8).move(x*s, y*s, z+.006).set(hull=0, line=0) for x, y in ((-.035, .02), (.03, .035), (.01, -.04))], sweep(np.column_stack([circ(.165*s, 26, .055*s, 0), np.zeros(26)]) if False else [(.165*s*math.cos(a), .052*s*math.sin(a), z+.006) for a in np.linspace(0, TAU, 27)][:-1], np.array([(-.008, -.002), (.008, -.002), (.008, .002), (-.008, .002)]), 'doorred', closed=True).rot('z', -18).set(hull=0, line=0)]
def boxopen():
    lid = tray(); lid = [q.rot('x', 180).move(0, 0, H) for q in lid]+[q for q in logo(H+.001)]; lid = [q.move(0, -W2/2, -H).rot('x', -112).move(0, W2/2, H) for q in lid]
    st = [cyl(r, .003, 'crust', 11).move(x, y, .016).set(hull=0, line=0) for x, y, r in ((-.10, .05, .055), (.09, -.08, .04), (.03, .13, .028), (-.05, -.13, .035))]
    return [*tray(), *lid, *st, crust(200, 300), crust(20, 88, .15), *[box(.016, .014, .012, 'dough').rot('z', i*50).move(x, y, .016).set(line=0) for i, (x, y) in enumerate(((.0, .02), (.12, .06), (-.16, -.04), (-.02, -.19), (.17, -.15), (-.18, .16)))]]
def boxshut(i=0): return [bevel(box(W2+.01, W2+.01, H+.008, 'bone' if i % 2 == 0 else 'offwhite'), .010), box(W2*.42, .008, .034, 'doorred', hull=0, line=0).move(0, -W2/2-.004, .024), *logo(H+.009)]
def stage():
    q = [lathe([(4.55, -.62), (4.70, -.50), (4.70, -.24), (4.55, -.16), (4.32, -.14)], 'mteal', 56, smooth=30, ink=30, caps=(True, False)), lathe([(4.34, -.14), (4.34, .0), (4.26, .03), (4.16, .03), (4.14, 0)], 'bone', 56, smooth=30, ink=30, caps=(False, False)), cyl(4.16, .02, 'mfloor2', 56).move(0, 0, -.02).set(hull=0)]
    q += [cyl(2.6, .004, 'carpet', 48).set(hull=0), cyl(2.38, .004, 'mteal', 48).move(0, 0, .002).set(hull=0), cyl(.62, .004, 'mustard', 30).move(0, 0, .004).set(hull=0)]
    for i in range(16): a = i/16*TAU+.1; q.append(kit.ball(.075, 'lampglow' if 'lampglow' in kit.IDX else 'gold', 9, 6).move(4.25*math.cos(a), 4.25*math.sin(a), .05).set(line=0))
    return q
def table(): return [lathe([(.0, .0), (.17, .0), (.15, .04), (.045, .07), (.04, .36), (.10, .385), (0, .385)], 'metaldk', 18, smooth=30, ink=30), lathe([(0, .385), (.27, .385), (.285, .40), (.285, .425), (.27, .44), (0, .44)], 'coral', 26, smooth=30, ink=30)]
def carton():
    import bits; q = bits.fries(); a, b = [ring(rrect(w, d, r, 1), z) for w, d, r, z in ((.172, .102, .018, .165), (.12, .075, .013, .012))]; return [q[0], q[-1], loft([b, a], 'capred', smooth=20, ink=30, caps=(True, False)).flip().set(hull=0)]
class W1:  # just enough of a world for a borrowed prop
    def __init__(s): s.q = []
    def add(s, F, *p): s.q += [x.at(F) if hasattr(x, 'at') else x for x in flat(p)]
    def cbox(s, *a, **k): pass
    def anchor(s, *a, **k): pass
def bench():
    import props; w = W1(); add = lambda F, *p: w.q.extend(flat(p)); w.add = add; props.bench(w, None, w=2.3); return w.q
if __name__ == '__main__':
    G = GLB()
    for n, f in dict(boxopen=boxopen, boxshut=boxshut, boxshut2=lambda: boxshut(1), crust=lambda: [crust(-60, 60, .13, 0).move(-.13, 0, 0)], stage=stage, stagebench=bench, table=table, carton=carton).items():
        m = Model(); m.add(*[q if n in ('stage', 'stagebench') else q for q in flat(f())]); m.build(1.2 if n == 'stage' else 9); kit.bvh_of(m.P); u, nn, iv = uniq(m.P, m.N); m.AO = np.clip(par(kit._ao_job, u, nn, 14, .5, chunks=8)[iv], .45, 1).reshape(-1, 3); G.add(n, m)
    G.save(OUT+'comedy.glb')
