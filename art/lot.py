"""A building plot for trying out homes: python art/lot.py ham [--draft|--fast] -> look.html?d=_lot"""
import sys, importlib
from props import *
from bake import *
import rooms, shell

def main(name, k=''):
    T = '_lot' if '--as' not in sys.argv else '_lot'+sys.argv[sys.argv.index('--as')+1]
    W = World(); W.glass = []; W.tubes = {}; D = W.dome = Dome((0, -20), (34, 34), 30); F = Frame(0, 0, 0, .12)
    if name == 'ham': import ham; ham.ham_home(W, F)
    else: import street; f, col, dx, num = street.HOMES[name]; f(W, F, num, col, dx)
    inside = Polygon(D.ring(.992)); road = sbox(-40, -13.4, 40, -7.6).intersection(inside); px = 2.75 if name == 'ham' else dx; path = sbox(px-1.1, -7.6, px+1.1, -2.3)
    G = Model(); G.add(plate(road, 0, 0, 'road', ink=180, line=0), plate(road.buffer(.3).difference(road).intersection(inside), 0, .15, 'curb', ink=40), plate(path, 0, .125, 'walk', ink=40), plate(inside.difference(road.buffer(.3)).difference(path), 0, .14, 'lawn', side='lawndk', ink=40))
    for x, y, s, sd, k_ in ((-8, -5.5, 1.1, 1, 'bush'), (9.6, -5.0, 1.0, 2, 'plum'), (-9.4, 2, 1.2, 3, 'fern'), (12, 6, 1.2, 0, 'bush')): bush(W, Frame(x, y, sd*47, .13), s, sd, k_)
    lamp_post(W, Frame(-5.2, -8.2, 180, .12)); say('built parts', len(W.static.parts))
    dm = Model(); dome(W, D, (999, 999), dm, (0, -80), lambda p: (999, 999))
    def height(X, Y): h = np.where(np.asarray(shapely.contains_xy(road, X, Y)), 0., .14); [h.__setitem__(shapely.contains_xy(Polygon(f(ring(p, 0))[:, :2]), X, Y), .19) for f, p, z0, _ in W.floors if z0 < 1]; return h
    R = (-36., -56., 72., 72.); bake(W, G, dm, height, inside, R, T+'_ground.png', T+'_height.png'); export(W, G, dm, R, T+'.glb'); describe(W, D, R, T+'.json')
main(sys.argv[1])
