#!/usr/bin/env python3
"""Physics test for a gear pair (MuJoCo): gear A's big teeth drive gear B's small teeth.

Gear B is a second copy of the same part: its small gear sits on its big gear's six-sided peg
(with the peg's measured play) and its big gear is heavy, as in a real gear tower.
Teeth are the exact outlines from design.json, one convex solid per tooth.

usage: python gear_physics_test.py designs/gear-108   (needs: pip install mujoco numpy)
"""
import json, math, os, subprocess, sys
import numpy as np
import mujoco

HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
folder = sys.argv[1] if len(sys.argv) > 1 else 'designs/gear-108'

# ---------- exact tooth outlines from the design (mm) ----------
js = r"""
const E=require('./engine/engine.js'),D=JSON.parse(require('fs').readFileSync(process.argv[1]+'/design.json')),V=E.resolve(D),S=E.solids(D);
const big=S.findIndex(q=>q.body==='Big gear'&&q.op==='join'&&q.repeat), sm=S.findIndex(q=>q.body==='Small gear'&&q.op==='join'&&q.repeat);
const g=k=>V.get(k);
console.log(JSON.stringify({GAP:g('GAP'),M:g('M'),T:g('T'),HEX:g('HEX'),big:E.flat(S[big].loops[0],V,12),nbig:S[big].repeat,small:E.flat(S[sm].loops[0],V,12),nsmall:S[sm].repeat,sabout:S[sm].about.map(e=>E.ev(V,e)),vol:[...E.volumes(D)]}));
"""
G = json.loads(subprocess.check_output(['node', '-e', js, os.path.join(ROOT, folder)], cwd=ROOT))
M, T = G['M'], G['T']; NB, NS = G['nbig'], G['nsmall']
SC = np.array(G['sabout'])
TEXT = M * (NB + NS) / 2                       # textbook centre distance, mm

def offset(poly, d):
    """grow a closed outline outward by d mm (a print that comes out fat)"""
    p = np.array(poly, float); n = len(p)
    if d == 0: return p
    s = sum(p[i, 0] * p[(i + 1) % n, 1] - p[(i + 1) % n, 0] * p[i, 1] for i in range(n))
    out = []
    for i in range(n):
        a, b, c = p[i - 1], p[i], p[(i + 1) % n]
        def nrm(u, v):
            t = v - u; t = t / (np.linalg.norm(t) + 1e-12); q = np.array([t[1], -t[0]]); return q if s > 0 else -q
        m = nrm(a, b) + nrm(b, c); m = m / (np.linalg.norm(m) + 1e-12)
        cosh = max(0.3, float(np.dot(m, nrm(b, c))))
        out.append(b + m * d / cosh)
    return np.array(out)

def prism(poly, z0, z1):
    v = [(x / 1000, y / 1000, z0 / 1000) for x, y in poly] + [(x / 1000, y / 1000, z1 / 1000) for x, y in poly]
    return ' '.join(f'{a:.7f} {b:.7f} {c:.7f}' for a, b, c in v)

def rot(poly, deg, about=(0, 0)):
    a = math.radians(deg); c, s = math.cos(a), math.sin(a); ox, oy = about
    return [(ox + (x - ox) * c - (y - oy) * s, oy + (x - ox) * s + (y - oy) * c) for x, y in poly]

# ---------- build the scene ----------
def scene(spacing, crank=None, fat=0.0, mu=0.35, sideways=False, hex_play_deg=2.2, shaft_play_mm=0.1, bearing=0.002):
    big = offset(G['big'], fat)
    small = offset([(x - SC[0], y - SC[1]) for x, y in G['small']], fat)
    rho = 600                                   # kg/m3: PLA at about 25% infill with solid walls
    mesh, geomA, geomB = [], [], []
    for k in range(NB):
        mesh.append(f'<mesh name="a{k}" vertex="{prism(rot(big, 360 * k / NB), 0, T)}"/>')
        geomA.append(f'<geom type="mesh" mesh="a{k}" class="tooth"/>')
    for k in range(NS):
        mesh.append(f'<mesh name="b{k}" vertex="{prism(rot(small, 360 * k / NS + 180 / NS), 0, T)}"/>')
        geomB.append(f'<geom type="mesh" mesh="b{k}" class="tooth"/>')
    rA = M * 52.3 / 1000; rB = M * 7.3 / 1000   # disc under the teeth (mass only, no contact)
    grav = '0 -9.81 0' if sideways else '0 0 -9.81'
    play = shaft_play_mm / 1000
    xml = f"""
<mujoco>
 <option timestep="0.00005" gravity="{grav}" integrator="implicitfast" cone="elliptic" impratio="5"/>
 <default>
  <default class="tooth"><geom density="{rho}" friction="{mu} 0.005 0.0001" condim="3" solref="0.0004 1" solimp="0.95 0.99 0.0002" margin="0.00001" contype="1" conaffinity="2"/></default>
  <default class="disc"><geom density="{rho}" contype="0" conaffinity="0"/></default>
 </default>
 <asset>{''.join(mesh)}</asset>
 <worldbody>
  <body name="A" pos="0 0 0">
   <joint name="Ax" type="slide" axis="1 0 0" range="{-play} {play}" limited="true" damping="2"/>
   <joint name="Ay" type="slide" axis="0 1 0" range="{-play} {play}" limited="true" damping="2"/>
   <joint name="A" type="hinge" axis="0 0 1" frictionloss="{bearing}"/>
   <geom class="disc" type="cylinder" size="{rA} {T / 2000}" pos="0 0 {T / 2000}"/>
   {''.join(geomA).replace('class="tooth"', 'class="tooth" contype="1" conaffinity="2"')}
  </body>
  <body name="Bbig" pos="{spacing / 1000} 0 0">
   <joint name="Bx" type="slide" axis="1 0 0" range="{-play} {play}" limited="true" damping="2"/>
   <joint name="By" type="slide" axis="0 1 0" range="{-play} {play}" limited="true" damping="2"/>
   <joint name="B" type="hinge" axis="0 0 1" frictionloss="{bearing}"/>
   <geom class="disc" type="cylinder" size="{rA} {T / 2000}" pos="0 0 {-T / 2000}"/>
   <body name="Bsmall">
    <joint name="hex" type="hinge" axis="0 0 1" range="{-hex_play_deg} {hex_play_deg}" limited="true" damping="0.0005"/>
    <geom class="disc" type="cylinder" size="{rB} {T / 2000}" pos="0 0 {T / 2000}"/>
    {''.join(geomB).replace('class="tooth"', 'class="tooth" contype="2" conaffinity="1"')}
   </body>
  </body>
 </worldbody>
 {'<actuator><velocity joint="' + crank + '" kv="3"/></actuator>' if crank else ''}
</mujoco>"""
    return mujoco.MjModel.from_xml_string(xml)

def run(name, spacing, rps, drive='A', secs=2.0, crank=False, **kw):
    """flick: give one gear a spin and let go.  crank: turn one gear at a steady speed, like a hand, and measure the effort."""
    m = scene(spacing, crank=drive if crank else None, **kw); d = mujoco.MjData(m)
    ja, jb, jh = (m.joint(n).qposadr[0] for n in ('A', 'B', 'hex')); va, vb, vh = (m.joint(n).dofadr[0] for n in ('A', 'B', 'hex'))
    mujoco.mj_forward(m, d)
    pen0 = min([d.contact[i].dist for i in range(d.ncon)] or [0]) * 1000
    w0 = rps * 2 * math.pi
    if crank: d.ctrl[0] = w0
    elif drive == 'A': d.qvel[va] = w0
    else: d.qvel[vb] = w0
    n = int(secs / m.opt.timestep); t, wa, wb, tq, pen, force = [], [], [], [], [], 0; f6 = np.zeros(6); start = None
    for i in range(n):
        mujoco.mj_step(m, d)
        if i % 20 == 0:
            tt = (i + 1) * m.opt.timestep; t.append(tt); wa.append(d.qvel[va]); wb.append(d.qvel[vb])   # B's own shaft (the small gear can rattle on its peg)
            if crank: tq.append(abs(d.actuator_force[0]))
            if d.ncon: pen.append(min(d.contact[k].dist for k in range(d.ncon)) * 1000)
            for k in range(d.ncon):
                mujoco.mj_contactForce(m, d, k, f6); force = max(force, abs(f6[0]))
            if start is None and tt >= 0.3: start = (d.qpos[ja], d.qpos[jb] + d.qpos[jh])
    t = np.array(t); wa = np.array(wa) / (2 * math.pi); wb = np.array(wb) / (2 * math.pi)
    dA, dB = d.qpos[ja] - start[0], d.qpos[jb] + d.qpos[jh] - start[1]
    ratio = (dB / dA) if abs(dA) > 1e-3 else float('nan')        # B's small gear turns per turn of A's big gear: should be -6
    r = dict(test=name, spacing_mm=round(spacing, 2), turned=drive + (' (crank)' if crank else ' (flick)'), rps=rps, ratio=round(ratio, 3),
             start_overlap_mm=round(-min(pen0, 0), 3), worst_overlap_mm=round(-min(min(pen or [0]), 0), 3), peak_tooth_force_N=round(force, 2))
    if crank:
        q = np.array(tq)[t >= 0.3]; r.update(effort_mean_Nm=round(float(q.mean()), 4), effort_peak_Nm=round(float(q.max()), 4))
    else:
        lead = wa if drive == 'A' else wb; low = np.abs(lead) < 0.02 * abs(rps)
        r.update(speed_after_hit_pct=round(float(np.max(np.abs(lead)[t > 0.02][:50])) / abs(rps) * 100, 1),
                 spins_for_s=round(float(t[np.argmax(low)]), 3) if low.any() else f'>{secs}')
    print(json.dumps(r)); sys.stdout.flush(); return r

if __name__ == '__main__':
    good = TEXT   # normal spacing: the gap is cut into the teeth (GAP in design.json)
    print(f'# {NB} and {NS} teeth, module {M:.4f} mm, gap per tooth face {G["GAP"]} mm, spacing {good:.2f} mm (textbook)')
    R = []
    # turning by hand at a steady speed: the small gear side (B) at 2 turns a second, the big gear (A) at 1/3 turn a second
    R.append(run('crank small gear, perfect print', good, 2.0, drive='B', crank=True))
    R.append(run('crank small gear, other way', good, -2.0, drive='B', crank=True))
    R.append(run('crank big gear', good, 1 / 3, drive='A', crank=True))
    R.append(run('crank small gear, held sideways', good, 2.0, drive='B', crank=True, sideways=True))
    R.append(run('crank small gear, sticky plastic (0.6)', good, 2.0, drive='B', crank=True, mu=0.6))
    R.append(run('crank small gear, print 0.1 mm fat', good, 2.0, drive='B', crank=True, fat=0.1))
    R.append(run('crank small gear, print 0.15 mm fat', good, 2.0, drive='B', crank=True, fat=0.15))
    R.append(run('crank small gear, print 0.2 mm fat', good, 2.0, drive='B', crank=True, fat=0.2))
    R.append(run('crank small gear, 0.1 mm fat, shafts 0.3 mm too close', TEXT - 0.3, 2.0, drive='B', crank=True, fat=0.1))
    # flicks: one push, then let go
    R.append(run('flick small gear side, gentle', good, 2.0, drive='B', secs=4))
    R.append(run('flick small gear side, strong', good, 8.0, drive='B'))
    R.append(run('flick small gear side, strong, other way', good, -8.0, drive='B'))
    R.append(run('flick big gear', good, 1.0, drive='A'))
    json.dump(R, open(os.path.join(ROOT, folder, 'physics-test.json'), 'w'), indent=1)
