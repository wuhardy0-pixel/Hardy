"""Open the print files and prove they are closed solids with the right volume.
usage: python3 check_mesh.py <print folder> <name> '{"Body": volume}'"""
import sys, os, json, zipfile
import xml.etree.ElementTree as ET
import numpy as np

def stl(p):
    b = open(p, 'rb').read(); n = int.from_bytes(b[80:84], 'little')
    assert len(b) == 84 + 50 * n, p + ' is not a complete STL'
    return np.frombuffer(b[84:], np.dtype([('n', '<3f4'), ('v', '<9f4'), ('a', '<u2')]))['v'].reshape(-1, 3, 3).astype(float)
def check(T, what, want):
    q = np.round(T.reshape(-1, 3), 4); _, idx = np.unique(q, axis=0, return_inverse=True); F = idx.reshape(-1, 3)
    F = F[(F[:, 0] != F[:, 1]) & (F[:, 1] != F[:, 2]) & (F[:, 0] != F[:, 2])]
    e = np.vstack([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]]); d = {}
    for a, b in e: d[(a, b)] = d.get((a, b), 0) + 1
    open_edges = sum(1 for (a, b), k in d.items() if d.get((b, a), 0) != k)
    par = list(range(idx.max() + 1))
    def root(x):
        while par[x] != x: par[x] = par[par[x]]; x = par[x]
        return x
    for a, b in e: par[root(a)] = root(b)
    pieces = len({root(x) for x in F.ravel()}); vol = float(np.einsum('ij,ij->i', T[:, 0], np.cross(T[:, 1], T[:, 2])).sum() / 6); size = np.ptp(T.reshape(-1, 3), axis=0)
    off = abs(vol - want) / want * 100; ok = open_edges == 0 and pieces == 1 and off < 0.6
    print(f"{what}: {len(T)} triangles, {'closed' if open_edges == 0 else str(open_edges) + ' open edges'}, {pieces} piece(s), volume {off:.2f}% off, {size[0]:.1f} x {size[1]:.1f} x {size[2]:.1f} mm")
    return ok
folder, name, want = sys.argv[1], sys.argv[2], json.loads(sys.argv[3]); good = True
for body, v in want.items(): good &= check(stl(os.path.join(folder, f"{name} - {body}.stl")), body, v)
with zipfile.ZipFile(os.path.join(folder, name + '.3mf')) as z:
    models = [ET.fromstring(z.read(n)) for n in z.namelist() if n.endswith('.model')]
ns = '{http://schemas.microsoft.com/3dmanufacturing/core/2015/02}'; scale = {'millimeter': 1, 'centimeter': 10, 'meter': 1000, 'inch': 25.4, 'micron': .001}; total = 0.0; parts = 0
for m in models:
    k = scale[m.get('unit', 'millimeter')]
    for mesh in m.iter(ns + 'mesh'):
        P = np.array([[float(v.get(a)) for a in 'xyz'] for v in mesh.iter(ns + 'vertex')]) * k; F = np.array([[int(t.get(a)) for a in ('v1', 'v2', 'v3')] for t in mesh.iter(ns + 'triangle')]); T = P[F]; total += float(np.einsum('ij,ij->i', T[:, 0], np.cross(T[:, 1], T[:, 2])).sum() / 6); parts += 1
off = abs(total - sum(want.values())) / sum(want.values()) * 100; print(f"3MF: {parts} part(s), volume {off:.2f}% off"); good &= off < 0.6 and parts == len(want)
sys.exit(0 if good else 'the solids do not match')
