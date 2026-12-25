"""Everything that grows, stood in a row under one lamp, to be looked at: python art/nursery.py [--fast] -> look.html?d=_lot"""
import sys
from props import *
from bake import *
import gardens as GD
from scene import pools

W = World(); W.more = lambda g: pools(W, g); W.glass = []; W.tubes = {}; W.arrow = []; D = W.dome = Dome((0, 0), (24, 24), 26); inside = Polygon(D.ring(.992)); lane = sbox(-22, -7.2, 22, -4.2).intersection(inside); I = lambda x, y, a=0: Frame(x, y, a, .13)
G = Model(); G.add(plate(lane, 0, .125, 'pave', ink=180, line=0), plate(lane.buffer(.26).difference(lane).intersection(inside), 0, .16, 'kerb', ink=180, line=0), plate(inside.difference(lane.buffer(.26)), 0, .14, 'felt', side='feltdk', ink=180, line=0))
lamp_post(W, Frame(-1.0, -3.4, 0, .12)); lamp_post(W, Frame(11.0, -3.4, 0, .12)); lamp_post(W, Frame(-12.0, -3.4, 0, .12))
GD.cushiontree(W, I(-13.5, 2), 5.2, 1); GD.cushiontree(W, I(-7.4, 2.4), 5.8, 5, ('aliena', 'alienalt', 'alienadk'), 4); GD.lanterntree(W, I(-.2, 1.6), 5.4, 2, face_=-70); GD.curltree(W, I(6.0, 2, 0), 5.2, 3); GD.bottletree(W, I(12.0, 1.4), 3.9, 4); GD.cushiontree(W, I(17.0, 3.0), 4.6, 9, ('leafylt', 'leafy', 'leafydk'), 2)
GD.tub(W, I(-4.0, -1.4), 1.0, .40, seat=(200, 340)); GD.cushiontree(W, I(-4.0, -1.4).sub(0, 0, 0, .34), 4.2, 12, arms=2); GD.tag(W, I(-3.2, -2.1, 0).sub(0, 0, 0, .34))
T = I(4.4, -2.2); b = LineString([(-1.3, 0), (-.5, .12), (.5, .12), (1.3, 0)]).buffer(.30); GD.tray(W, T, b, .34); GD.hood(W, T.sub(0, .10), 2.3, .34); [f(W, T.sub(x, .08, a, .28), s, seed=int(a)) for f, x, a, s in ((GD.lettuce, -1.15, 10, 1.), (GD.globes, -.55, 40, .85), (GD.lettuce, 0, 70, 1.1), (GD.goblet, .5, 90, .9), (GD.globes, 1.05, 200, .8))]
T = I(8.6, -2.0); GD.tray(W, T, Polygon(rrect(1.0, 1.0, .3, 6)), .30); GD.beans(W, T.sub(0, 0, 0, .24)); [GD.clump(W, I(x, y), 1., i) for i, (x, y) in enumerate(((-1.4, -3.2), (-.6, -3.5), (-10, -3.7), (2, -3.8), (14, -3.6), (11.4, -3.1)))]
[GD.goblet(W, I(-8.6+i*.42, -2.6+.2*(i % 2), i*70), 1., seed=i) for i in range(4)]
W.anchor('room6', I(-40, 40), (0, 0, 2)); print('tris', sum(len(q.P) for q in W.static.parts)); dm = Model(); dome(W, D, (999, 999), dm, (0, -80), lambda p: (999, 999))
R = (-26., -26., 52., 52.); h = lambda X, Y: np.where(np.asarray(shapely.contains_xy(lane, X, Y)), .125, .14); bake(W, G, dm, h, inside, R, '_lot_ground.png', '_lot_height.png'); export(W, G, dm, R, '_lot.glb'); describe(W, D, R, '_lot.json')
