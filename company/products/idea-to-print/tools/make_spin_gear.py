#!/usr/bin/env python3
"""Writes designs/spin-gear/design.json: a 48-tooth gear with an 8-tooth gear on top, one piece.
Involute teeth, 20 degree pressure angle. The 8-tooth gear has fattened teeth (profile shift X) and trimmed tips
so they are not pointed; the gears then sit a little further apart than the textbook spacing.
Every tooth face is cut back GAP mm (an involute moved GAP along its normal = turned GAP/base radius)."""
import json, math, os
A = math.radians(20); inv = lambda t: math.tan(t) - t
NB, NS, X = 48, 8, 0.45
def aw():
    tgt = 2 * X * math.tan(A) / (NB + NS) + inv(A); lo, hi = A, 0.6
    for _ in range(80):
        m = (lo + hi) / 2; lo, hi = (m, hi) if inv(m) < tgt else (lo, m)
    return lo
CW = (NB + NS) / 2 * math.cos(A) / math.cos(aw())            # centre distance, in M
RB_B, RB_S = NB / 2 * math.cos(A), NS / 2 * math.cos(A)
RA_B, RF_B = NB / 2 + 1, NB / 2 - 1.25
def th(z, x, p):
    r = z / 2; rb = r * math.cos(A); psi = (math.pi / 2 + 2 * x * math.tan(A)) / (2 * r); return psi + inv(A) - inv(math.acos(rb / p))
RA_S = NS / 2 + 1 + X
while 2 * RA_S * (th(NS, X, RA_S) - 0.15 / RB_S) < 0.45: RA_S -= 0.001          # tip at least 0.45 mm wide at M=1
RA_S = min(RA_S, CW - RF_B - 0.25)
RF_S = min(NS / 2 - 1.25 + X, CW - RA_B - 0.25)
def tooth(z, x, ra, rf, n=6):
    """one tooth centred on +x: list of (r, angle_rad, side) from the root on the -side, over the tip, to the root on the +side"""
    rb = z / 2 * math.cos(A); r0 = max(rb, rf); pts = []
    if rf < rb: pts.append((rf, th(z, x, rb)))                     # straight radial piece below the base circle
    for i in range(n + 1):
        p = r0 + (ra - r0) * i / n; pts.append((p, th(z, x, p)))
    lower = [(r, -t, -1) for r, t in pts]; upper = [(r, t, 1) for r, t in reversed(pts)]
    return lower + upper, rb
def ex(r, ang, side, rb, turn_deg=0.0, off=''):
    K = f'({-side}*GAP*57.29578/(M*{rb:.5f}))'
    a, b = r * math.cos(ang + math.radians(turn_deg)), r * math.sin(ang + math.radians(turn_deg))
    return [f'M*{a:.5f}*cos{K}-M*{b:.5f}*sin{K}' + off, f'M*{a:.5f}*sin{K}+M*{b:.5f}*cos{K}']
def solid_path(z, x, ra, rf):
    pts, rb = tooth(z, x, ra, rf); d = []
    half = abs(pts[0][1]) + math.radians(2)
    d.append(['M', f'M*{(rf - 0.4) * math.cos(-half):.5f}', f'M*{(rf - 0.4) * math.sin(-half):.5f}'])   # buried in the disc
    for r, t, s in pts: d.append(['L'] + ex(r, t, s, rb))
    d.append(['L', f'M*{(rf - 0.4) * math.cos(half):.5f}', f'M*{(rf - 0.4) * math.sin(half):.5f}']); d.append(['Z'])
    return d
def outline(z, x, ra, rf, off=''):
    pts, rb = tooth(z, x, ra, rf); d = []
    for k in range(z):
        for r, t, s in pts: d.append(['L' if d else 'M'] + ex(r, t, s, rb, 360 * k / z, off))
    d.append(['Z']); return d
c = lambda v: f'M*{v:.5f}'
D = {
 'id': 'SPIN-001', 'title': '48-tooth gear spinner', 'master': 'OD',
 'purpose': "Barbara's Untitled Fusion gear made printable at 50 mm across: a 48-tooth gear with an 8-tooth gear on top (6 to 1), so a press button or lever can make the big gear spin.",
 'picture': None,
 'sizes': [
  {'code': 'OD', 'name': 'width across tooth tips', 'source': 'choice', 'value': 50, 'min': 40, 'max': 120, 'said': '50 mm',
   'reason': 'Barbara chose 50 mm across; every other size follows it.'},
  {'code': 'M', 'name': 'tooth size (module)', 'source': 'formula', 'formula': 'OD/50', 'reason': 'A standard 48-tooth gear is one module wider than its 48-module meshing circle on each side, so the tips span 50 modules.'},
  {'code': 'C', 'name': 'shaft spacing, gear to gear', 'source': 'formula', 'formula': f'M*{CW:.4f}',
   'reason': 'The 8-tooth gear has fattened teeth, so two gears in a tower sit this far apart, a little more than the textbook 28 modules.'},
  {'code': 'SOD', 'name': 'small gear tips', 'source': 'formula', 'formula': f'M*{2 * RA_S:.4f}', 'reason': 'Fattened teeth with the tips trimmed so they are at least 0.45 mm wide, not pointed.'},
  {'code': 'T', 'name': 'big gear thickness', 'source': 'choice', 'value': 4, 'reason': 'Thick enough to print solid teeth and stay flat; in the Untitled design the big gear was as thick as the tall small gear, so both are the same here.'},
  {'code': 'HUB', 'name': 'small gear above meshing, for the press', 'source': 'choice', 'value': 6, 'reason': 'The press-to-spin cup grips the 8-tooth gear here, above the next gear in the tower, so it never touches that gear.'},
  {'code': 'SH', 'name': 'small gear height', 'source': 'formula', 'formula': 'T+HUB', 'reason': 'T meshes with the next big gear (same width as a big gear, like the Untitled design); HUB above it is gripped by the press cup.'},
  {'code': 'BO', 'name': '608 bearing outside', 'source': 'choice', 'value': 22, 'said': 'we have 608 bearings', 'reason': 'A 608 bearing is 22 mm across, 8 mm hole, 7 mm thick (bought part).'},
  {'code': 'BW', 'name': '608 bearing thickness', 'source': 'choice', 'value': 7, 'said': 'we have 608 bearings', 'reason': 'A 608 bearing is 7 mm thick (bought part).'},
  {'code': 'BP', 'name': 'bearing pocket', 'source': 'formula', 'formula': 'BO+0.1', 'reason': '0.1 mm over the bearing so it presses in firmly and does not turn in the plastic.'},
  {'code': 'HB', 'name': 'hub height', 'source': 'formula', 'formula': 'BW+2', 'reason': 'Holds the whole 7 mm bearing with a 2 mm solid roof between the bearing and the small gear.'},
  {'code': 'HW', 'name': 'hub wall around the bearing', 'source': 'choice', 'value': 3, 'reason': 'Three printed walls round the bearing, stiff enough that the press fit does not crack it.'},
  {'code': 'GAP', 'name': 'gap on each tooth face', 'source': 'choice', 'value': 0.15, 'reason': 'Every tooth face is cut back 0.15 mm so a print that comes out slightly fat still turns freely (proven on the 108-tooth gear).'},
 ],
 'notes': [
  'One piece: the 48-tooth gear, a round hub in the middle, and the 8-tooth gear on top of the hub. Print big gear down; the bearing pocket roof bridges 22 mm, no supports.',
  'A 608 bearing presses into the pocket from below; the gear spins on it around a fixed 8 mm shaft or bolt that comes up from a base and stops inside the bearing.',
  'The press-to-spin unit (separate parts) grips the top HUB of the 8-tooth gear. Press, then lift it off.',
  '48 and 8 teeth: the big gear turns once for every 6 turns of a small gear it drives, or the small gear turns 6 times for each turn of the big gear.',
  '20 degree teeth. The 8-tooth gear has fattened teeth (profile shift 0.45) and trimmed tips, so two gears sit C apart, not the textbook 28 modules.',
  'The gap is cut into every tooth face (GAP). In a tower each gear sits HB higher than the one it drives, so its small gear meets that big gear.',
 ],
 'checks': [
  {'name': 'Hub fits inside the big gear teeth', 'left': f'M*{RF_B:.4f}-BP/2-HW', 'right': '1.0', 'say': 'The bearing hub is wider than the big gear body.'},
  {'name': 'Solid roof above the bearing', 'left': 'HB-BW', 'right': '1.5', 'say': 'The roof above the bearing is too thin.'},
  {'name': 'Small gear tooth tips are wide enough to print', 'left': f'M*{2 * RA_S * th(NS, X, RA_S):.4f}-GAP*{2 * RA_S / RB_S:.4f}', 'right': '0.4', 'say': 'The small gear tooth tips are too pointed for a 0.4 mm nozzle.'},
  {'name': 'Big gear tooth tips are wide enough to print', 'left': f'M*{2 * RA_B * th(NB, 0, RA_B):.4f}-GAP*{2 * RA_B / RB_B:.4f}', 'right': '0.4', 'say': 'The big gear tooth tips are too thin for a 0.4 mm nozzle.'},
  {'name': 'Fits the 300 mm printer bed', 'left': '300', 'right': 'OD', 'say': 'Too big for the printer.'},
 ],
 'views': [
  {'place': 'front', 'title': 'Front view', 'shapes': [
    {'type': 'path', 'style': 'solid', 'd': outline(NB, 0, RA_B, RF_B)},
    {'type': 'path', 'style': 'shade', 'd': outline(NS, X, RA_S, RF_S)},
    {'type': 'circle', 'style': 'line', 'x': 0, 'y': 0, 'r': 'BP/2+HW'},
    {'type': 'circle', 'style': 'hidden', 'x': 0, 'y': 0, 'r': 'BP/2'},
    {'type': 'circle', 'style': 'center', 'x': 0, 'y': 0, 'r': 'M*24'}],
   'dims': [{'type': 'h', 'x1': '-OD/2', 'x2': 'OD/2', 'y1': '-OD/2', 'side': 'bottom', 'row': 1, 'size': 'OD'},
            {'type': 'point', 'x': '-(BP/2)*0.7071', 'y': '-(BP/2)*0.7071', 'dx': -60, 'dy': 80, 'mark': 'Ø ', 'size': 'BP'},
            {'type': 'point', 'x': '(BP/2+HW/2)*0.7071', 'y': '(BP/2+HW/2)*0.7071', 'dx': 80, 'dy': -60, 'size': 'HW'}]},
  {'place': 'right', 'title': 'Side view', 'shapes': [
    {'type': 'rect', 'style': 'solid', 'x': 0, 'y': '-OD/2', 'w': 'T', 'h': 'OD'},
    {'type': 'rect', 'style': 'solid', 'x': 0, 'y': '-(BP/2+HW)', 'w': 'HB', 'h': 'BP+2*HW'},
    {'type': 'rect', 'style': 'solid', 'x': 'HB', 'y': '-SOD/2', 'w': 'SH', 'h': 'SOD'},
    {'type': 'rect', 'style': 'hidden', 'x': 0, 'y': '-BP/2', 'w': 'BW', 'h': 'BP'},
    {'type': 'line', 'style': 'hidden', 'x1': 'HB+T', 'y1': '-SOD/2', 'x2': 'HB+T', 'y2': 'SOD/2'}],
   'dims': [{'type': 'h', 'x1': 0, 'x2': 'T', 'y1': 'OD/2', 'side': 'top', 'row': 1, 'size': 'T'},
            {'type': 'h', 'x1': 0, 'x2': 'HB', 'y1': 'OD/2', 'side': 'top', 'row': 2, 'size': 'HB'},
            {'type': 'h', 'x1': 'HB', 'x2': 'HB+SH', 'y1': 'SOD/2', 'side': 'top', 'row': 3, 'size': 'SH'},
            {'type': 'h', 'x1': 'HB+T', 'x2': 'HB+SH', 'y1': '-SOD/2', 'side': 'bottom', 'row': 1, 'size': 'HUB'},
            {'type': 'h', 'x1': 0, 'x2': 'BW', 'y1': '-BP/2', 'side': 'bottom', 'row': 2, 'size': 'BW'}]},
  {'place': 'detail', 'title': 'Small gear', 'shapes': [
    {'type': 'path', 'style': 'solid', 'd': outline(NS, X, RA_S, RF_S)},
    {'type': 'circle', 'style': 'center', 'x': 0, 'y': 0, 'r': 'M*4'}],
   'dims': [{'type': 'h', 'x1': '-SOD/2', 'x2': 'SOD/2', 'y1': '-SOD/2', 'side': 'bottom', 'row': 1, 'size': 'SOD'},
            {'type': 'point', 'x': f'M*{4.4 * math.cos(th(NS, X, 4.4)):.4f}', 'y': f'M*{4.4 * math.sin(th(NS, X, 4.4)):.4f}', 'dx': 70, 'dy': -50, 'size': 'GAP'}]},
 ],
 'solids': [
  {'body': 'Gear', 'op': 'new', 'shape': {'type': 'circle', 'x': 0, 'y': 0, 'r': c(RF_B)}, 'depth': 'T'},
  {'body': 'Gear', 'op': 'join', 'shape': {'type': 'path', 'd': solid_path(NB, 0, RA_B, RF_B)}, 'depth': 'T', 'repeat': NB},
  {'body': 'Gear', 'op': 'join', 'shape': {'type': 'circle', 'x': 0, 'y': 0, 'r': 'BP/2+HW'}, 'depth': 'HB'},
  {'body': 'Gear', 'op': 'join', 'shape': {'type': 'circle', 'x': 0, 'y': 0, 'r': c(RF_S)}, 'from': 'HB', 'depth': 'SH'},
  {'body': 'Gear', 'op': 'join', 'shape': {'type': 'path', 'd': solid_path(NS, X, RA_S, RF_S)}, 'from': 'HB', 'depth': 'SH', 'repeat': NS},
  {'body': 'Gear', 'op': 'cut', 'shape': {'type': 'circle', 'x': 0, 'y': 0, 'r': 'BP/2'}, 'depth': 'BW'},
 ],
 '_gen': {'CW': CW, 'RA_S': RA_S, 'RF_S': RF_S, 'RA_B': RA_B, 'RF_B': RF_B, 'X': X},
}
P = 'designs/spin-gear/design.json'; old = json.load(open(P)) if os.path.exists(P) else {}
D['picture'] = old.get('picture'); D.pop('_gen'); json.dump(D, open(P, 'w'), indent=1)
print(f'centre distance {CW:.4f} M, small tip r {RA_S:.3f}, small root r {RF_S:.3f}')
