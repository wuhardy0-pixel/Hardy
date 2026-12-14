#!/usr/bin/env python3
"""Writes designs/motor-spinner/design.json: a TT motor spins a 48-tooth gear (double-D hole on the motor shaft),
which drives the 8-tooth gear of a second piece (8-tooth gear below, 48-tooth gear above, one piece) 6 times faster.
A stand holds the motor (lying flat, shaft up) in a cradle and the second piece's metal axle in a tower.
Tooth shapes come from tools/make_spin_gear.py (same 48 and 8 teeth, same centre distance)."""
import json, math, os
HERE = os.path.dirname(os.path.abspath(__file__))
exec(open(os.path.join(HERE, 'make_spin_gear.py')).read().split('c = lambda')[0])   # gear maths only: NB NS X CW RA_* RF_* tooth th

def pt(r, ang, side, rb, turn=0.0, ox='', oy=''):
    """one tooth-flank point, cut back GAP along its face, turned by `turn` degrees, then moved to (ox, oy)"""
    K = f'({-side}*GAP*57.29578/(M*{rb:.5f}))'
    a, b = r * math.cos(ang + math.radians(turn)), r * math.sin(ang + math.radians(turn))
    return [f'M*{a:.5f}*cos{K}-M*{b:.5f}*sin{K}' + ox, f'M*{a:.5f}*sin{K}+M*{b:.5f}*cos{K}' + oy]
def one_tooth(z, x, ra, rf, turn=0.0, ox='', oy=''):
    pts, rb = tooth(z, x, ra, rf); half = abs(pts[0][1]) + math.radians(2); t = math.radians(turn)
    d = [['M', f'M*{(rf - 0.4) * math.cos(t - half):.5f}' + ox, f'M*{(rf - 0.4) * math.sin(t - half):.5f}' + oy]]   # starts buried in the disc
    for r, a, s in pts: d.append(['L'] + pt(r, a, s, rb, turn, ox, oy))
    d += [['L', f'M*{(rf - 0.4) * math.cos(t + half):.5f}' + ox, f'M*{(rf - 0.4) * math.sin(t + half):.5f}' + oy], ['Z']]
    return d
def ring_of_teeth(z, x, ra, rf, turn=0.0, ox='', oy=''):
    pts, rb = tooth(z, x, ra, rf); d = []
    for k in range(z):
        for r, a, s in pts: d.append(['L' if d else 'M'] + pt(r, a, s, rb, turn + 360 * k / z, ox, oy))
    return d + [['Z']]

TURN_S = 180 / NS               # the small gear's line to the motor shaft points -x: a gap there, between two teeth
TURN_B = 0                       # the motor gear has a tooth pointing +x, at the small gear
c = lambda v: f'M*{v:.5f}'
OX = '+C'                        # the second piece sits C to the right (+x) of the motor shaft

def ask(code, name, sketch, ask_, letter, reason):
    return {'code': code, 'name': name, 'source': 'tbd', 'sketchOnly': sketch, 'letter': letter, 'ask': ask_, 'reason': reason}
choice = lambda code, name, v, reason, **k: dict({'code': code, 'name': name, 'source': 'choice', 'value': v, 'reason': reason}, **k)
form = lambda code, name, f, reason: {'code': code, 'name': name, 'source': 'formula', 'formula': f, 'reason': reason}

sizes = [
 choice('OD', 'gear width across tooth tips', 50, 'Both 48-tooth gears are this wide, like Barbara\'s Fusion gears; every gear size follows it.', min=40, max=120),
 form('M', 'tooth size (module)', 'OD/50', 'A 48-tooth gear spans 50 modules across its tips.'),
 form('C', 'motor shaft to axle', f'M*{CW:.4f}', 'The 8-tooth gear has fattened teeth, so it meshes with the motor gear this far from the motor shaft.'),
 form('SOD', 'small gear tips', f'M*{2 * RA_S:.4f}', 'Fattened teeth with tips trimmed to at least 0.45 mm wide.'),
 choice('GAP', 'gap on each tooth face', 0.15, 'Each tooth face is cut back 0.15 mm so slightly fat prints still turn freely (proven on the 108-tooth gear).'),
 choice('G', 'motor gear thickness', 10, 'Same as Barbara\'s Fusion motor gear: long enough to grip the motor shaft.'),
 choice('T2', 'top gear thickness', 4, 'The top 48-tooth gear only spins; 4 mm prints flat and solid and keeps it light for the motor.'),
 ask('GL', 'motor gearbox length', 37, 'Lay the TT motor flat. Length of the plastic gearbox only (not the round metal motor), end to end.', 'A',
     'The cradle wraps the gearbox with a little room.'),
 ask('GW', 'motor gearbox width', 22.5, 'Width of the gearbox across, side to side.', 'B', 'The cradle wraps the gearbox with a little room.'),
 ask('GT', 'motor gearbox thickness', 18.8, 'Lying flat: from the table to the top face of the gearbox (not the shaft).', 'C',
     'Sets how high the motor gear sits, so the axle tower is made the same height.'),
 ask('SX', 'shaft from gearbox end', 11.3, 'From the centre of the white shaft to the end of the gearbox furthest from the metal motor.', 'D',
     'Puts the shaft hole and the axle tower in the right place.'),
 ask('SL', 'shaft sticks out', 9, 'How far the white shaft sticks out of the top face.', 'E',
     'The motor gear goes on this; the bottom stub sits in a hole in the base.'),
 ask('SR', 'shaft round width', 5.4, 'Calipers across the round sides of the white shaft.', 'F', 'Makes the double-D hole in the motor gear fit.'),
 ask('SF', 'shaft width at flats', 3.7, 'Calipers across the two flat sides of the white shaft.', 'F', 'Makes the double-D hole in the motor gear fit.'),
 form('SRH', 'hole round width', 'SR+0.2', 'Printed holes come out a little small; 0.2 mm more slides on snugly.'),
 form('SFH', 'hole width at flats', 'SF+0.2', 'Printed holes come out a little small; 0.2 mm more slides on snugly.'),
 choice('RD', 'axle rod', 3, 'A 3 mm metal rod or M3 screw is the axle of the second piece (bought part).'),
 form('RH', 'hole for the axle', 'RD+0.3', '0.15 mm of room all round so the second piece spins freely on the rod.'),
 choice('MG', 'motor gear above gearbox', 1, 'A 1 mm gap so the motor gear never rubs the gearbox.'),
 choice('CG', 'collar under small gear', 1, 'The second piece rests on the tower on this collar, so the motor gear passes over the tower without touching it.'),
 form('SH', 'small gear height', 'max(G, SL-MG)+1.5', 'Taller than the motor gear (and the shaft tip), so the top gear passes 1.5 mm above both.'),
 choice('WALL', 'stand wall', 2.4, 'Six printed lines: stiff enough to hold the motor.'),
 choice('CLR', 'room around the motor', 0.3, 'The gearbox drops into the cradle without forcing.'),
 form('BASE', 'base thickness', 'SL+1', 'The motor\'s lower shaft stub fits in a hole in the base and stays 1 mm off the table.'),
 form('TR', 'tower radius', 'RD/2+3', 'A 3 mm wall around the axle rod.'),
 form('ZG', 'motor gear bottom', 'BASE+GT+MG', 'Base, then the gearbox, then the gap.'),
 form('ZT', 'tower top', 'ZG-CG', 'The collar makes up the rest, so the small gear starts level with the motor gear.'),
 form('X0', 'stand front end', 'GL-SX+CLR+WALL', 'The cradle wraps the gearbox end next to the metal motor.'),
 form('X1', 'stand back end', 'SX+CLR+WALL', 'The cradle wraps the far gearbox end.'),
 form('Y0', 'stand left edge', 'GW/2+CLR+WALL', 'The cradle wraps the gearbox side.'),
 form('YT', 'stand right edge', 'C+TR+WALL', 'The base reaches past the tower.'),
]
for s in sizes:
    if s['code'] in ('OD', 'G', 'T2', 'GAP', 'RD', 'MG', 'CG', 'WALL', 'CLR'): s['important'] = True
tt = lambda ox='', oy='': [   # double-D hole: round sides SRH, flats SFH apart, flats up and down the page
 ['M', 'SFH/2', '-sqrt((SRH/2)*(SRH/2)-(SFH/2)*(SFH/2))'], ['L', 'SFH/2', 'sqrt((SRH/2)*(SRH/2)-(SFH/2)*(SFH/2))'],
 ['A', 'SRH/2', 0, 1, '-SFH/2', 'sqrt((SRH/2)*(SRH/2)-(SFH/2)*(SFH/2))'], ['L', '-SFH/2', '-sqrt((SRH/2)*(SRH/2)-(SFH/2)*(SFH/2))'],
 ['A', 'SRH/2', 0, 1, 'SFH/2', '-sqrt((SRH/2)*(SRH/2)-(SFH/2)*(SFH/2))'], ['Z']]
cradle = [  # a U around the gearbox, open at the metal-motor end (toward the front, -y)
 ['M', 'Y0', '-X0'], ['L', 'Y0', 'X1'], ['L', '-Y0', 'X1'], ['L', '-Y0', '-X0'], ['L', '-(Y0-WALL)', '-X0'],
 ['L', '-(Y0-WALL)', 'X1-WALL'], ['L', 'Y0-WALL', 'X1-WALL'], ['L', 'Y0-WALL', '-X0'], ['Z']]

D = {
 'id': 'MSPIN-001', 'title': 'Motor gear spinner', 'master': 'OD',
 'purpose': 'A TT motor turns a 48-tooth gear, which turns the 8-tooth gear of a second piece (48 and 8 teeth in one piece) 6 times faster; a stand holds the motor and the second piece\'s axle.',
 'picture': None, 'sizes': sizes,
 'notes': [
  'Three printed parts: the motor gear, the spin gear (8-tooth gear below, 48-tooth gear above, one piece) and the stand. Plus a TT motor and a 3 mm metal rod.',
  'The motor lies flat in the stand\'s cradle with its shaft pointing up; the lower shaft stub goes into the hole in the base. The motor gear pushes onto the top of the shaft.',
  'The rod stands in the tower; the spin gear drops onto it. Its 8-tooth gear meshes with the motor gear, and its big gear passes above the motor gear.',
  '48 to 8 teeth: the spin gear turns 6 times for every turn of the motor gear.',
  'Printing: the three parts are printed apart, side by side. The stand and the motor gear print as drawn; the spin gear prints upside down, big gear on the bed. No supports.',
 ],
 'checks': [
  {'name': 'Plastic around the axle in the small gear', 'left': f'M*{RF_S:.4f}-RH/2', 'right': '1.2', 'say': 'The small gear is too thin around its axle hole.'},
  {'name': 'Top gear passes over the motor gear', 'left': 'SH-G', 'right': '1', 'say': 'The top gear would rub the motor gear.'},
  {'name': 'Top gear passes over the motor shaft tip', 'left': 'MG+SH-SL', 'right': '1', 'say': 'The top gear would hit the end of the motor shaft.'},
  {'name': 'Tower clear of the cradle', 'left': 'C-TR-Y0', 'right': '1', 'say': 'The axle tower runs into the motor cradle.'},
  {'name': 'Plastic between the motor hole and the gear teeth', 'left': f'M*{RF_B:.4f}-SRH/2', 'right': '3', 'say': 'The motor gear is too thin around the shaft hole.'},
  {'name': 'Small gear tooth tips wide enough to print', 'left': f'M*{2 * RA_S * th(NS, X, RA_S):.4f}-GAP*{2 * RA_S / RB_S:.4f}', 'right': '0.4', 'say': 'The small gear tooth tips are too pointed.'},
  {'name': 'All three parts fit the 300 mm printer bed side by side', 'left': '300', 'right': 'Y0+YT+2*OD+16', 'say': 'The three parts do not fit on the bed together.'},
 ],
 'views': [
  {'place': 'top', 'title': 'From above', 'shapes': [
    {'type': 'rect', 'style': 'shade', 'x': '-Y0', 'y': '-X0', 'w': 'Y0+YT', 'h': 'X0+X1'},
    {'type': 'path', 'style': 'solid', 'd': cradle},
    {'type': 'rect', 'style': 'hidden', 'x': '-GW/2', 'y': '-(GL-SX)', 'w': 'GW', 'h': 'GL'},
    {'type': 'circle', 'style': 'solid', 'x': 'C', 'y': 0, 'r': 'TR'},
    {'type': 'path', 'style': 'line', 'd': ring_of_teeth(NB, 0, RA_B, RF_B, TURN_B)},
    {'type': 'path', 'style': 'hole', 'd': tt()},
    {'type': 'path', 'style': 'line', 'd': ring_of_teeth(NB, 0, RA_B, RF_B, 0, OX, '')},
    {'type': 'path', 'style': 'hidden', 'd': ring_of_teeth(NS, X, RA_S, RF_S, TURN_S, OX, '')},
    {'type': 'circle', 'style': 'hole', 'x': 'C', 'y': 0, 'r': 'RH/2'}],
   'dims': [
    {'type': 'h', 'x1': 0, 'x2': 'C', 'y1': 'X1', 'side': 'top', 'row': 1, 'size': 'C'},
    {'type': 'h', 'x1': '-Y0', 'x2': 'YT', 'y1': 'X1', 'side': 'top', 'row': 2, 'size': 'Y0+YT'},
    {'type': 'h', 'x1': '-GW/2', 'x2': 'GW/2', 'y1': '-X0', 'side': 'bottom', 'row': 1, 'size': 'GW'},
    {'type': 'v', 'y1': '-X0', 'y2': 'X1', 'x1': '-Y0', 'side': 'left', 'row': 2, 'size': 'X0+X1'},
    {'type': 'v', 'y1': '-(GL-SX)', 'y2': 'SX', 'x1': 'GW/2', 'side': 'right', 'row': 2, 'size': 'GL'},
    {'type': 'v', 'y1': 0, 'y2': 'SX', 'x1': 'GW/2', 'side': 'right', 'row': 1, 'size': 'SX'},
    {'type': 'point', 'x': 'C', 'y': 'RH/2', 'dx': 90, 'dy': -60, 'size': 'RH', 'mark': 'Ø '},
    {'type': 'point', 'x': 'C+TR*0.7', 'y': '-TR*0.7', 'dx': 80, 'dy': 70, 'size': 'TR', 'mark': 'R '},
    {'type': 'point', 'x': 'Y0-WALL/2', 'y': 'X1-WALL/2', 'dx': -90, 'dy': -70, 'size': 'WALL'}]},
  {'place': 'front', 'title': 'Side', 'shapes': [
    {'type': 'rect', 'style': 'shade', 'x': '-Y0', 'y': 0, 'w': 'Y0+YT', 'h': 'BASE'},
    {'type': 'rect', 'style': 'hidden', 'x': '-GW/2', 'y': 'BASE', 'w': 'GW', 'h': 'GT'},
    {'type': 'rect', 'style': 'solid', 'x': 'Y0-WALL', 'y': 'BASE', 'w': 'WALL', 'h': 'GT/2'},
    {'type': 'rect', 'style': 'solid', 'x': '-Y0', 'y': 'BASE', 'w': 'WALL', 'h': 'GT/2'},
    {'type': 'rect', 'style': 'shade', 'x': 'C-TR', 'y': 'BASE', 'w': '2*TR', 'h': 'ZT-BASE'},
    {'type': 'rect', 'style': 'solid', 'x': '-OD/2', 'y': 'ZG', 'w': 'OD', 'h': 'G'},
    {'type': 'rect', 'style': 'solid', 'x': 'C-SOD/2', 'y': 'ZG', 'w': 'SOD', 'h': 'SH'},
    {'type': 'rect', 'style': 'solid', 'x': f'C-M*{RF_S:.4f}', 'y': 'ZT', 'w': f'2*M*{RF_S:.4f}', 'h': 'CG'},
    {'type': 'rect', 'style': 'solid', 'x': 'C-OD/2', 'y': 'ZG+SH', 'w': 'OD', 'h': 'T2'},
    {'type': 'rect', 'style': 'hidden', 'x': 'C-RD/2', 'y': 1, 'w': 'RD', 'h': 'ZG+SH+T2+1'},
    {'type': 'rect', 'style': 'hidden', 'x': '-SR/2', 'y': 'BASE-SL', 'w': 'SR', 'h': 'GT+2*SL'},
    {'type': 'line', 'style': 'center', 'x1': 0, 'y1': -3, 'x2': 0, 'y2': 'ZG+SH+T2+4'},
    {'type': 'line', 'style': 'center', 'x1': 'C', 'y1': -3, 'x2': 'C', 'y2': 'ZG+SH+T2+4'}],
   'dims': [
    {'type': 'h', 'x1': '-OD/2', 'x2': 'OD/2', 'y1': 0, 'side': 'bottom', 'row': 1, 'size': 'OD'},
    {'type': 'h', 'x1': 'C-RD/2', 'x2': 'C+RD/2', 'y1': 0, 'side': 'bottom', 'row': 2, 'size': 'RD'},
    {'type': 'v', 'y1': 0, 'y2': 'BASE', 'x1': '-OD/2', 'side': 'left', 'row': 1, 'size': 'BASE'},
    {'type': 'v', 'y1': 'BASE', 'y2': 'BASE+GT', 'x1': '-OD/2', 'side': 'left', 'row': 2, 'size': 'GT'},
    {'type': 'v', 'y1': 'BASE+GT', 'y2': 'ZG', 'x1': '-OD/2', 'side': 'left', 'row': 3, 'size': 'MG'},
    {'type': 'v', 'y1': 'ZG', 'y2': 'ZG+G', 'x1': '-OD/2', 'side': 'left', 'row': 4, 'size': 'G'},
    {'type': 'point', 'x': 0, 'y': 'BASE+GT+SL', 'dx': 60, 'dy': -110, 'size': 'SL'},
    {'type': 'v', 'y1': 0, 'y2': 'ZG', 'x1': '-OD/2', 'side': 'left', 'row': 6, 'size': 'ZG'},
    {'type': 'v', 'y1': 'ZT', 'y2': 'ZG', 'x1': 'C+OD/2', 'side': 'right', 'row': 1, 'size': 'CG'},
    {'type': 'v', 'y1': 'ZG', 'y2': 'ZG+SH', 'x1': 'C+OD/2', 'side': 'right', 'row': 2, 'size': 'SH'},
    {'type': 'v', 'y1': 'ZG+SH', 'y2': 'ZG+SH+T2', 'x1': 'C+OD/2', 'side': 'right', 'row': 3, 'size': 'T2'},
    {'type': 'v', 'y1': 0, 'y2': 'ZT', 'x1': 'C+OD/2', 'side': 'right', 'row': 4, 'size': 'ZT'},
    {'type': 'h', 'x1': 'C-SOD/2', 'x2': 'C+SOD/2', 'y1': 'ZG+SH+T2', 'side': 'top', 'row': 1, 'size': 'SOD'}]},
  {'place': 'detail', 'title': 'Motor gear hole', 'shapes': [
    {'type': 'path', 'style': 'hole', 'd': tt()},
    {'type': 'circle', 'style': 'center', 'x': 0, 'y': 0, 'r': 'SRH/2'}],
   'dims': [
    {'type': 'h', 'x1': '-SFH/2', 'x2': 'SFH/2', 'y1': '-SRH/2', 'side': 'bottom', 'row': 1, 'size': 'SFH'},
    {'type': 'v', 'y1': '-SRH/2', 'y2': 'SRH/2', 'x1': 'SFH/2', 'side': 'right', 'row': 1, 'size': 'SRH'},
    {'type': 'note', 'x': 0, 'y': '-SRH/2-5', 'n': 'GAP 0.15 mm cut into every tooth face; CLR room around the motor'}]},
 ],
 'printLayout': [   # for the print file only: apart, flat on the bed, spin gear turned over
  {'body': 'Stand', 'x': 0, 'y': 0},
  {'body': 'Motor gear', 'x': '-((Y0+YT)/2+OD/2+8)', 'y': 0},
  {'body': 'Spin gear', 'flip': True, 'x': '(Y0+YT)/2+OD/2+8', 'y': 0}],
 'solids': [
  # the motor gear, on the shaft
  {'body': 'Motor gear', 'op': 'new', 'shape': {'type': 'circle', 'x': 0, 'y': 0, 'r': c(RF_B)}, 'from': 'ZG', 'depth': 'G'},
  {'body': 'Motor gear', 'op': 'join', 'shape': {'type': 'path', 'd': one_tooth(NB, 0, RA_B, RF_B, TURN_B)}, 'from': 'ZG', 'depth': 'G', 'repeat': NB},
  {'body': 'Motor gear', 'op': 'cut', 'shape': {'type': 'path', 'd': tt()}, 'from': 'ZG', 'depth': 'G'},
  # the spin gear: collar, 8-tooth gear, 48-tooth gear, axle hole
  {'body': 'Spin gear', 'op': 'new', 'shape': {'type': 'circle', 'x': 'C', 'y': 0, 'r': c(RF_S)}, 'from': 'ZT', 'depth': 'CG+SH'},
  {'body': 'Spin gear', 'op': 'join', 'shape': {'type': 'path', 'd': one_tooth(NS, X, RA_S, RF_S, TURN_S, OX, '')}, 'from': 'ZG', 'depth': 'SH', 'repeat': NS, 'about': ['C', 0]},
  {'body': 'Spin gear', 'op': 'join', 'shape': {'type': 'circle', 'x': 'C', 'y': 0, 'r': c(RF_B)}, 'from': 'ZG+SH', 'depth': 'T2'},
  {'body': 'Spin gear', 'op': 'join', 'shape': {'type': 'path', 'd': one_tooth(NB, 0, RA_B, RF_B, 0, OX, '')}, 'from': 'ZG+SH', 'depth': 'T2', 'repeat': NB, 'about': ['C', 0]},
  {'body': 'Spin gear', 'op': 'cut', 'shape': {'type': 'circle', 'x': 'C', 'y': 0, 'r': 'RH/2'}, 'from': 'ZT', 'depth': 'CG+SH+T2'},
  # the stand: base, cradle, tower, holes
  {'body': 'Stand', 'op': 'new', 'shape': {'type': 'rect', 'x': '-Y0', 'y': '-X0', 'w': 'Y0+YT', 'h': 'X0+X1'}, 'depth': 'BASE'},
  {'body': 'Stand', 'op': 'join', 'shape': {'type': 'path', 'd': cradle}, 'from': 'BASE', 'depth': 'GT/2'},
  {'body': 'Stand', 'op': 'join', 'shape': {'type': 'circle', 'x': 'C', 'y': 0, 'r': 'TR'}, 'from': 'BASE', 'depth': 'ZT-BASE'},
  {'body': 'Stand', 'op': 'cut', 'shape': {'type': 'circle', 'x': 0, 'y': 0, 'r': 'SR/2+1.5'}, 'depth': 'BASE'},
  {'body': 'Stand', 'op': 'cut', 'shape': {'type': 'circle', 'x': 'C', 'y': 0, 'r': 'RD/2'}, 'from': 1, 'depth': 'ZT-1'},
 ],
}
P = os.path.join(HERE, '..', 'designs', 'motor-spinner', 'design.json')
json.dump(D, open(P, 'w'), indent=1)
print(f'centre distance {CW:.4f} M; small gear tips {2 * RA_S:.3f} M, root r {RF_S:.3f} M')
