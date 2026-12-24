"""Who lives here and what they drive. (The houses themselves are in street.py and ham.py.)"""
from arch import *
from kit import ball as gball

def resident(kind=0, c='iris'):
    """someone at home, seen from the pavement"""
    e = lambda x, z, r=.10: [gball(r, 'tooth', 9, 7, sq=(1, .6, 1), hull=.6).move(x, -.20, z).set(line=0), gball(r*.42, 'black', 6, 5, hull=0).move(x, -.20-r*.55, z).set(line=0)]
    if kind == 0: return [lathe([(.26, 0), (.30, .2), (.22, .55), (.14, .66)], c, 11, smooth=60, ink=180).set(line=0), gball(.27, c, 12, 9, sq=(1, .9, .95)).move(0, 0, .86).set(line=0), *e(-.10, .92), *e(.11, .92), box(.52, .03, .36, 'offwhite').rot('x', -14).move(0, -.34, .28), *[box(.40, .01, .03, 'greydk', hull=0, line=0).rot('x', -14).move(0, -.365-.02*i, .56-.08*i) for i in range(3)]]
    if kind == 1: return [lathe([(.20, 0), (.24, .3), (.12, .62)], c, 10, smooth=60, ink=180).set(line=0), lathe([(.10, .6), (.22, .80), (.24, 1.02), (.12, 1.20), (0, 1.24)], c, 12, smooth=60, ink=180).set(line=0), *e(0, .98, .14), *[tube([(x*.4, 0, 1.2), (x, 0, 1.42)], .014, 'black', 5, hull=.4).set(line=0) for x in (-.14, .14)], *[gball(.035, 'black', 6, 5, hull=.4).move(x, 0, 1.43).set(line=0) for x in (-.14, .14)]]
    return [gball(.42, c, 13, 9, sq=(1, .9, .86)).move(0, 0, .36).set(line=0), *[gball(.10, 'tooth', 9, 7, sq=(1, .6, 1), hull=.6).move(x, -.30, .52).set(line=0) for x in (-.13, .0, .13)], *[gball(.042, 'black', 6, 5, hull=0).move(x, -.355, .52).set(line=0) for x in (-.13, .0, .13)]]
def hovercar(c='doorred', ck='reddk'):
    """chrome, fins, nowhere to be. nose towards -y; floats at z = 0"""
    k = lambda w, y0, y1, z, r: np.column_stack([rrect(w, y1-y0, r, 5)+V(0, (y0+y1)/2), np.full(len(rrect(w, y1-y0, r, 5)), z)]); q = [loft([k(1.35, -1.9, 1.8, .30, .60), k(1.86, -2.25, 2.1, .44, .85), k(2.0, -2.38, 2.2, .62, .92), k(1.94, -2.3, 2.16, .78, .88), k(1.66, -2.0, 1.95, .90, .72)], [ck, 'chrome', c, c], smooth=40, ink=60), loft([k(1.50, -.75, 1.15, .88, .55), k(1.18, -.40, .80, 1.24, .45), k(.8, -.15, .5, 1.34, .32)], ['glassblue', c], smooth=40, ink=60)]
    q += [torus(.40, .05, 'neonteal', 18, 6, glow=1, hull=.3).move(0, y, .27).set(line=0) for y in (-1.1, 1.1)]+[ball(.13, 'lampglow', 10, 8, sq=(1, .6, .8), glow=1).move(sx*.62, -2.12, .64).set(line=0) for sx in (-1, 1)]+[torus(.15, .03, 'chrome', 14, 6).rot('x', 78).move(sx*.62, -2.13, .64) for sx in (-1, 1)]
    for sx in (-1, 1): q += [bevel(front(np.array([(.7, .74), (2.1, .70), (2.62, 1.34), (2.42, 1.38), (1.9, 1.02), (.9, .90)]), -.05, .05, c), .02).rot('z', 90).move(sx*.80, 0, 0), *[lathe([(.07, 0), (.06, .10), (0, .16)], 'neonamber', 9, glow=1).rot('x', -90).move(sx*.80, 2.42, z).set(line=0) for z in (.98, 1.14)], tube([(sx*1.0, -1.5, .70), (sx*1.02, 0, .72), (sx*.98, 1.7, .74)], .022, 'chrome', 5, hull=.4)]
    return q+[tube([(-.75, -2.22, .50), (0, -2.44, .50), (.75, -2.22, .50)], .06, 'chrome', 8), tube([(0, -2.3, .82), (0, -1.6, .96)], .03, 'chrome', 6)]
