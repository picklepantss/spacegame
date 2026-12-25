"""A row of the soft houses on plain ground, to judge the shapes: OUT=dir python art/lineup.py [--draft] name name ... -> look.html?d=_lineup"""
import sys, math
from props import *
from bake import *
import loaf

names = [a for a in sys.argv[1:] if not a.startswith('--')] or list(loaf.HOMES)
W = World(); W.glass = []; W.tubes = {}; W.live = '--live' in sys.argv; D = W.dome = Dome((0, 0), (400, 400), 300); gap = 14.5; n = len(names)
for i, k in enumerate(names):
    f, col, dx, num = loaf.HOMES[k]; f(W, Frame((i-(n-1)/2)*gap, 0, 0, .12), num, col, dx)
R = (-n*gap/2-8, -26., n*gap+16, 44.); inside = sbox(R[0], R[1], R[0]+R[2], R[1]+R[3]); road = sbox(R[0], -13.4, R[0]+R[2], -7.6); G = Model(); G.add(plate(road, 0, 0, 'street', ink=180, line=0), plate(road.buffer(.35).difference(road).intersection(inside), 0, .14, 'kerb', ink=40), plate(inside.difference(road.buffer(.35)), 0, .13, 'felt', ink=40)); say('built parts', len(W.static.parts))
height = lambda X, Y: np.where(np.asarray(shapely.contains_xy(road, X, Y)), 0., .13); dm = Model(); dm.add(box(.1, .1, .1, 'spar').move(0, 0, 200)); bake(W, G, dm, height, inside, R, '_lineup_ground.png', '_lineup_height.png'); export(W, G, dm, R, '_lineup.glb'); describe(W, D, R, '_lineup.json')
