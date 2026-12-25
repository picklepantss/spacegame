"""Number 6 on its own bit of lane, where it really stands, for trying things out: python art/plot6.py [--draft|--fast] -> look.html?d=_lot"""
import sys
from props import *
from bake import *
import number6
from scene import pools
from shell import offs

W = World(); W.more = lambda g: pools(W, g); W.glass = []; W.tubes = {}; W.arrow = []; D = W.dome = Dome((-50, 4), (24, 24), 26); F = Frame(-51.6, 6.0, 90, .12)
inside = Polygon(D.ring(.992)); lane = sbox(-45.2, -22, -41.6, 30).intersection(inside); s = number6.home(W, F); K = Polygon(F(np.array([(1.55, -6.4, 0), (3.95, -6.4, 0), (3.95, -2.2, 0), (1.55, -2.2, 0)]))[:, :2])
G = Model(); G.add(plate(lane, 0, .125, 'pave', ink=180, line=0), plate(lane.buffer(.26).difference(lane).difference(K).intersection(inside), 0, .16, 'kerb', ink=180, line=0), plate(K, 0, .128, 'pave', ink=180, line=0), plate(inside.difference(lane.buffer(.26)).difference(K), 0, .14, 'felt', side='feltdk', ink=180, line=0))
lamp_post(W, Frame(-46.4, 16.0, 90, .12)); lamp_post(W, Frame(-40.6, -2.0, -90, .12)); print('built', len(W.static.parts), 'parts', W.nwin, 'windows')
dm = Model(); dome(W, D, (999, 999), dm, (0, -80), lambda p: (999, 999))
def height(X, Y): h = np.where(np.asarray(shapely.contains_xy(unary_union([lane, K]), X, Y)), .125, .14); [h.__setitem__(shapely.contains_xy(Polygon(f(ring(offs(p, -.2), 0))[:, :2]), X, Y), .192) for f, p, z0, _ in W.floors if z0 < 1]; return h
R = (-76., -26., 52., 58.); bake(W, G, dm, height, inside, R, '_lot_ground.png', '_lot_height.png'); export(W, G, dm, R, '_lot.glb'); W.anchor('room6', F, (0, 0, 2)); describe(W, D, R, '_lot.json')
