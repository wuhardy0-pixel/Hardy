import sys, json, time
sys.path.insert(0, sys.argv[1]); import fx
mode = sys.argv[2]; args = sys.argv[3:]
HEAD = '''
import math, time
tm = adsk.fusion.TemporaryBRepManager.get(); des = adsk.fusion.Design.cast(app.activeProduct); root = des.rootComponent
B = {b.name: b for b in root.bRepBodies}
vols = {k: round(v.volume*1000, 1) for k, v in B.items()}
assert abs(vols.get('Big gear', 0) - 240400.5) < 2 and abs(vols.get('Small gear', 0) - 5978.8) < 2, vols
M = 216/110/10; A = M*63; SX = M*68                      # cm
Z = adsk.core.Vector3D.create(0, 0, 1); P = adsk.core.Point3D.create
def rot(b, deg, cx=0, cy=0):
    m = adsk.core.Matrix3D.create(); m.setToRotation(math.radians(deg), Z, P(cx, cy, 0)); tm.transform(b, m); return b
def move(b, dx, dy=0, dz=0):
    m = adsk.core.Matrix3D.create(); m.translation = adsk.core.Vector3D.create(dx, dy, dz); tm.transform(b, m); return b
def inter(a, b):
    a = tm.copy(a); ok = tm.booleanOperation(a, b, adsk.fusion.BooleanTypes.IntersectionBooleanType)
    try: return a.volume*1000
    except Exception: return 0.0
box = tm.createBox(adsk.core.OrientedBoundingBox3D.create(P(A - 1.4, 0, 0.4), adsk.core.Vector3D.create(1,0,0), adsk.core.Vector3D.create(0,1,0), 3.2, 8, 2))
big = tm.copy(B['Big gear']); tm.booleanOperation(big, box, adsk.fusion.BooleanTypes.IntersectionBooleanType)
sm = move(tm.copy(B['Small gear']), A - SX)               # second copy's 18-tooth gear, now meshing
def pose(th, extra=0):
    return rot(tm.copy(big), th), rot(tm.copy(sm), -6*th + 10 + extra, A, 0)
'''
if mode == 'sweep':
    a0, a1, n = float(args[0]), float(args[1]), int(args[2])
    body = HEAD + f'''
out = []; t0 = time.time()
for i in range({n}):
    th = {a0} + ({a1}-{a0})*i/{n}
    g, s = pose(th); out.append((round(th, 4), round(inter(g, s), 4)))
print('R', json.dumps(out), round(time.time()-t0, 1))
'''
elif mode == 'play':
    th = float(args[0])
    body = HEAD + f'''
def first_hit(sign):
    lo, hi = 0.0, 10.0
    for _ in range(22):
        mid = (lo+hi)/2; g, s = pose({th}, sign*mid)
        if inter(g, s) > 1e-6: hi = mid
        else: lo = mid
    return lo
g, s = pose({th}); d = app.measureManager.measureMinimumDistance(g, s).value*10
print('R', json.dumps({{'th': {th}, 'gap_mm': round(d, 4), 'free_plus_deg': round(first_hit(1), 4), 'free_minus_deg': round(first_hit(-1), 4)}}))
'''
elif mode == 'hex':
    body = HEAD + '''
s = move(tm.copy(B['Small gear']), -SX, 0, 0.8)           # slid onto the peg, sitting on the big gear's face
g = tm.copy(B['Big gear'])
v = inter(g, s)
def first_hit(sign):
    lo, hi = 0.0, 20.0
    for _ in range(22):
        mid = (lo+hi)/2; q = rot(tm.copy(s), sign*mid)
        if inter(g, q) > 1e-6: hi = mid
        else: lo = mid
    return lo
d = app.measureManager.measureMinimumDistance(g, s).value*10
print('R', json.dumps({'overlap_mm3': round(v, 4), 'gap_mm': round(d, 4), 'turn_plus_deg': round(first_hit(1), 3), 'turn_minus_deg': round(first_hit(-1), 3)}))
'''
t = time.time(); r = fx.call('/execute', {'script': 'import json\n' + body}); print(r.get('result') or r, round(time.time()-t, 1))
