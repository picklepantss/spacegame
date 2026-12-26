"""Doormats. You can tell nearly everything you need to know about a family from what they've put down for other people's feet.

One each, along the lane, flat on the path in front of the door, meant to be read by whoever's arriving. Nobody consulted anybody.
"""
import math
import numpy as np
from shapely.geometry import LineString, Point, Polygon
from shapely.ops import unary_union
from shapely import affinity
from kit import plate, rrect, crom
from scene import Frame, I
import garden

TAU = 2*math.pi
def lettered(s, h, w=.23, gap=.32, y=0.):
    """painted on with a stencil"""
    ws = [garden.wide(k)[1] for k in s]; x = -(sum(ws)+gap*(len(s)-1))/2; o = []
    for k, b in zip(s, ws):
        if k != ' ': a = garden.wide(k)[0]; o += [LineString([((x+p[0]-a)*h, y+p[1]*h) for p in st]).buffer(h*w/2, quad_segs=3) for st in garden.LETTERS[k]]
        x += b+gap
    return unary_union(o)
def line(P, w): return LineString(P).buffer(w/2, quad_segs=3)
def slabby(w, d, r=.10): return Polygon(rrect(w, d, r, 6))
def shoe(x, y, a, k=1., s=1):
    """the bottom of a left one (s 1) or a right one"""
    q = unary_union([affinity.scale(Point(0, .055).buffer(1, 10), .052, .082), affinity.scale(Point(-.006*s, -.075).buffer(1, 8), .036, .044)]); return affinity.translate(affinity.rotate(affinity.scale(q, k, k, origin=(0, 0)), a, origin=(0, 0)), x, y)
def arrow(P, w=.022):
    P = np.array(P, float); d = P[-1]-P[-2]; d /= np.linalg.norm(d); n = np.array([-d[1], d[0]]); e = P[-1]; return unary_union([line(P[i:i+2], w) for i in range(0, len(P)-1, 2)]+[Polygon([e+d*.06, e+n*.042, e-n*.042])])
def cog(r, k, n, m=96): t = np.arange(m)/m*TAU; q = r+k*np.abs(np.sin(n*t/2)); return Polygon(np.stack([q*np.cos(t), q*np.sin(t)], 1))

# ------------------------------------------------------------------ (how far out, [(shape, colour), ...] from the bottom up)
def number6():
    """Mum's"""
    g = slabby(1.34, .80); return .98, [(g, 'enam'), (g.buffer(-.055), 'bentlt'), (unary_union([lettered('WIPE', .25, y=.015), lettered('ALL OF THEM', .118, .22, y=-.245)]), 'seal')]
def number10():
    """nine of them, and everybody's got friends"""
    g = slabby(1.72, .92); return .78, [(g, 'plusht'), (g.buffer(-.055), 'plushc'), (unary_union([lettered("THAT'S", .23, y=.07), lettered('PLENTY', .23, y=-.29)]), 'skpeach')]
def number13():
    """it was the smallest size they had"""
    g = slabby(2.5, 1.36, .16); return .74, [(g, 'plushy'), (g.buffer(-.085), 'plushc'), (unary_union([lettered('HELLO', .36, .22, y=.10), lettered('DOWN THERE', .205, .21, y=-.36)]), 'skpista')]
def number1():
    """she crocheted it. He holds the wool"""
    return .60, [(cog(.42, .050, 14), 'plushc'), (cog(.335, .040, 12), 'plush'), (cog(.245, .035, 10), 'plushy'), (cog(.150, .030, 8), 'plushc'), (Point(0, 0).buffer(.075), 'plusht')]
def number11():
    """somebody comes home faster than you're supposed to"""
    g = slabby(1.16, .74); P = lambda x: crom([(x-.34, -.52), (x-.16, -.18), (x+.02, .14), (x+.26, .52)], 6); t = [line(P(x), .085) for x in (.02, .17)]
    return .60, [(g, 'plushb'), (g.buffer(-.050), 'plushc'), (unary_union([q.difference(unary_union([line([(-.6, y), (.6, y+.05)], .020) for y in np.arange(-.6, .6, .075)])) for q in t]).intersection(g.buffer(-.012)), 'seal')]
def number12():
    """do not disturb"""
    g = affinity.scale(Point(0, 0).buffer(1, 24), .62, .37); a = np.radians(np.linspace(200, 340, 15)); lid = [(.36*math.cos(t), .06+.21*math.sin(t)) for t in a]; q = [line(lid, .042)]
    for i in (1, 4, 7, 10, 13): p = np.array(lid[i]); d = p-np.array([0, .10]); d /= np.linalg.norm(d); q.append(line([p, p+d*.095], .034))
    return .56, [(g, 'plushl'), (g.buffer(-.045), 'plushc'), (unary_union(q), 'sklilac')]
def number14():
    """the one they do. It starts with the left"""
    g = slabby(1.42, .96); a = [shoe(-.50, -.24, -8, 1.05, 1), shoe(-.36, -.24, 8, 1.05, -1), shoe(-.06, .20, -30, 1.05, 1), shoe(.09, .13, -14, 1.05, -1), shoe(.40, -.20, 24, 1.05, 1), shoe(.54, -.16, 40, 1.05, -1)]
    return .60, [(g, 'plush'), (g.buffer(-.055), 'plushc'), (unary_union(a[::2]), 'skrose'), (unary_union(a[1::2]), 'plushb'), (unary_union([arrow([(-.34, -.08), (-.29, .02), (-.25, .08), (-.17, .15)]), arrow([(.18, .06), (.24, .0), (.27, -.04), (.32, -.10)])]), 'seal')]
def mats(W, laid):
    """laid: whatever makes a thing lie on a hill"""
    for n, f in ((1, number1), (6, number6), (10, number10), (11, number11), (12, number12), (13, number13), (14, number14)):
        a = W.anch['auto_front%d' % n]; out, L = f(); d = np.ptp(np.array(L[0][0].exterior.coords)[:, 1]); F = Frame(a['p'][0], -a['p'][2], math.degrees(a['yaw']), 0).sub(0, -out-d/2); z = .120
        for i, (g, c) in enumerate(L):
            t = (.034, .010, .004, .003, .003)[i]; q = plate(g, z, z+t, c, ink=180, line=0, hull=0, tol=.002); q.P = F(q.P.reshape(-1, 3)).reshape(-1, 3, 3); W.add(I, laid(q)); z += t
