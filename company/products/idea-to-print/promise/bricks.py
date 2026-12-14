"""Bricks: exact shapes made only from numbers, plus a tape measure that reads the finished mesh.

Ideas behind it (see the "Ideas behind this" card in the app):
  * engineering drawing: one drawing = exactly one object  -> drawing.py, every promise dimensioned
  * tolerances / GD&T: "5 mm, allowed off by 0.1"          -> every promise has an editable allowance
  * fits and stacks: will the lid jam?                       -> FITS, worst-case and statistical (RSS)
  * design intent: chosen sizes vs sizes that follow         -> params (chosen) vs DERIVED (formulas)
  * CAD as text (OpenSCAD / CadQuery)                        -> scad()
  * print accuracy, holes print small                        -> printer test strip + fit test (server.py)
Every size is a promise:
  kind "size"  grows and shrinks when the whole object is resized
  kind "fixed" never changes (screw holes, walls, gaps, hole-to-hole spacing that must match a part)
measure() reads only the mesh, never the numbers it was built from.
"""
import math
import numpy as np
from manifold3d import Manifold, CrossSection

SEG = 128          # circle smoothness: a 128-sided polygon, so sizes measure exactly
BED = 300.0        # printer bed, mm
SCREW_HOLE = {"2": 2.4, "2.5": 2.9, "3": 3.4, "4": 4.5, "5": 5.5, "6": 6.6, "8": 9.0, "10": 11.0}   # ISO 273 medium clearance


def screw_for(hd):
    for m, h in SCREW_HOLE.items():
        if abs(h - hd) < 0.051:
            return float(m)
    return None


def P(code, name, kind, tol, ask, measure, unit="mm", default=None, choices=None, lo=None, hi=None, when=None, why=""):
    return dict(code=code, name=name, kind=kind, tol=tol, ask=ask, measure=measure, unit=unit,
                default=default, choices=choices, lo=lo, hi=hi, when=when, why=why)


LID = lambda v: v.get("LID") == "yes"
WHEELS = lambda v: v.get("WHL") == "yes"
LUG_T, WHEEL_SIDE_GAP, LUG_WALL = 6.0, 0.5, 3.5     # lug thickness, gap wheel-to-lug, plastic around the axle hole
AXLES = ["M4", "M5", "M6"]
MANY = lambda v: v.get("N", 1) > 1


def _container_params(rect):
    out = [P("SH", "Shape", "fixed", 0, "Round or square?", "Look at it.", unit="choice", choices=["round", "square"])] if not rect else []
    if rect:
        out += [P("L", "Outside length", "size", 0.5, "How long on the outside?", "Calipers across the outside, long way.", lo=20, hi=BED),
                P("W", "Outside width", "size", 0.5, "How wide on the outside?", "Calipers across the outside, short way.", lo=20, hi=BED)]
    else:
        out += [P("D", "Outside width", "size", 0.5, "How wide across the outside?", "Calipers across the outside, near the top.", lo=20, hi=BED)]
    out += [
        P("H", "Height", "size", 0.5, "How tall, floor to rim?", "Stand it on a table, measure up to the rim.", lo=10, hi=BED),
        P("WT", "Wall thickness", "fixed", 0.2, "How thick are the walls? (2 mm is sturdy)", "Calipers on the rim.", default=2.0, lo=0.8, hi=10,
          why="Strength comes from wall thickness, so it must not thin out when the thing is made smaller."),
        P("BT", "Bottom thickness", "fixed", 0.2, "How thick is the bottom? (2.4 mm is sturdy)", "Depth gauge: rim to inside bottom, take that from the height.", default=2.4, lo=0.8, hi=10),
        P("LID", "Lid", "fixed", 0, "Does it need a lid?", "Look at it.", unit="choice", choices=["no", "yes"]),
        P("GAP", "Lid fitting gap", "fixed", 0.1, "Gap between lid lip and can wall, each side (0.4 mm = snug, 0.8 = loose; step 4 can learn yours)", "Inside width of the can minus the lip's outside width, halved.", default=0.4, lo=0.1, hi=3, when=LID,
          why="A fit depends on the gap, not on the size of the box, so the gap stays the same at any size."),
        P("LH", "Lid lip depth", "fixed", 0.3, "How far does the lid lip reach into the can?", "Depth gauge from lid top to lip end, minus the wall.", default=8.0, lo=2, hi=40, when=LID),
    ]
    if not rect:
        out += [
            P("WHL", "Wheels", "fixed", 0, "Does it need wheels? (two at the back on one axle; tilt it back to roll, like a wheelie bin)", "Look at it.", unit="choice", choices=["no", "yes"]),
            P("WD", "Wheel size", "size", 0.3, "How big are the wheels across? (40 mm suits a 25 cm can)", "Calipers across the wheel.", default=40.0, lo=20, hi=150, when=WHEELS),
            P("WW", "Wheel width", "fixed", 0.2, "How wide is each wheel? (10 mm is sturdy)", "Calipers across the wheel's two flat faces.", default=10.0, lo=5, hi=30, when=WHEELS),
            P("AX", "Axle", "fixed", 0, "Which metal axle? A threaded rod or long bolt: M4, M5 or M6 (M5 is usual)", "Read the bag it came in.", unit="choice", choices=AXLES, default="M5", when=WHEELS,
              why="A bought metal rod does not change size, so the holes for it never scale."),
        ]
    return out


BRICKS = {
    "plate": dict(
        name="Mounting plate with screw holes",
        say="A flat plate with a row of screw holes, for fixing something to a wall or another part.",
        can=["length, width, thickness", "any number of holes in one row", "screw hole size", "hole-to-hole spacing"],
        cannot=["countersunk or threaded holes", "rounded corners", "more than one row of holes", "bends or slots"],
        params=[
            P("L", "Length", "size", 0.3, "How long is the plate?", "Calipers across the two short ends.", lo=10, hi=BED),
            P("W", "Width", "size", 0.3, "How wide is the plate?", "Calipers across the two long sides.", lo=8, hi=BED),
            P("T", "Thickness", "fixed", 0.2, "How thick? (3 to 5 mm is strong for most jobs)", "Calipers on the flat faces, away from holes.", default=4.0, lo=1.2, hi=30),
            P("N", "Number of holes", "fixed", 0, "How many screw holes?", "Count them.", unit="count", lo=1, hi=20),
            P("HD", "Screw hole size", "fixed", 0.15, "Which screw goes through? (M3 needs 3.4 mm, M4 needs 4.5 mm, M5 needs 5.5 mm)", "Inside jaws of the calipers, across the middle of the hole.", lo=1, hi=40,
              why="The screw does not change size when the plate does."),
            P("HH", "Hole to hole", "fixed", 0.15, "Distance from the centre of one hole to the centre of the next?", "Calipers from the left edge of one hole to the left edge of the next.", lo=2, hi=BED, when=MANY,
              why="It must match the holes in the part it screws onto."),
        ]),
    "spacer": dict(
        name="Round spacer (standoff)",
        say="A short tube a screw goes through, to hold two parts apart at an exact distance.",
        can=["outside width", "hole size (or screw name)", "height"],
        cannot=["threads", "hexagon outside", "flanges"],
        params=[
            P("OD", "Outside width", "size", 0.2, "How wide on the outside? (about twice the screw is strong)", "Calipers across the outside.", lo=3, hi=BED),
            P("ID", "Screw hole size", "fixed", 0.15, "Which screw goes through? (M3 needs 3.4 mm, M4 needs 4.5 mm)", "Inside jaws across the hole.", lo=1, hi=BED),
            P("H", "Height", "fixed", 0.1, "How far apart must it hold the two parts?", "Calipers across the two flat ends.", lo=1, hi=BED,
              why="This is the spacing the spacer exists to keep, so it never scales."),
        ]),
    "trashcan": dict(
        name="Trash can (round or square), lid optional",
        say="An open-top bin with a flat bottom; can have a drop-on lid with a lip that fits inside.",
        can=["round or square", "height and width", "wall and bottom thickness", "drop-on lid with a set fitting gap",
             "two wheels at the back on one metal axle (tilt to roll)"],
        cannot=["pedal or hinged lid", "four wheels or swivel castors", "handles", "tapered sides", "rounded corners", "patterns or text"],
        params=_container_params(False)),
    "box": dict(
        name="Box (rectangular), lid optional",
        say="A rectangular open box with a flat bottom; can have a drop-on lid with a lip that fits inside.",
        can=["length, width, height", "wall and bottom thickness", "drop-on lid with a set fitting gap"],
        cannot=["hinges", "dividers", "rounded corners", "snap clips", "text"],
        params=_container_params(True)),
    "coupon": dict(name="Printer test strip", say="", can=[], cannot=[], params=[]),
    "fittest": dict(name="Fit test", say="", can=[], cannot=[], params=[]),
}
COUPON_HOLES = [3.0, 4.0, 5.0, 6.0, 7.0, 8.0]
COUPON_L, COUPON_W, COUPON_T = 80.0, 16.0, 4.0
FIT_PEG = 8.0
FIT_GAPS = [0.1, 0.2, 0.3, 0.4, 0.5]          # hole = peg + 2*gap


def _xy(brick, v):
    if brick == "box":
        return v["L"], v["W"]
    return v["D"], v["D"]


def wheel_geom(v, sx=1.0):
    """Where the lugs, axle and wheels go. Everything follows from D, WT, SH, WD, WW, AX."""
    R, WT = v["D"] * sx / 2, v["WT"]
    rnd = v.get("SH") == "round"
    WR, WW = v["WD"] / 2, v["WW"]
    ad = float(v["AX"][1:]); ah = SCREW_HOLE[v["AX"][1:]]
    boss = ah / 2 + LUG_WALL
    xs = max(LUG_T, 0.3 * 2 * R)                        # lug centres at ±xs
    xin = xs + LUG_T / 2 + WHEEL_SIDE_GAP                # wheel inner face
    xout = xin + WW
    wall_y = lambda x: -math.sqrt(max(R * R - x * x, 0.0)) if rnd else -R
    ya = min(wall_y(xin) - WR - 1.5,                     # wheel clears the can by 1.5 mm
             -R - max(ah / 2 + 2.0, 0.5 * WR))           # axle passes behind the can, far enough to tilt
    lug_in = wall_y(xs + LUG_T / 2) + WT * 0.5           # lug reaches half into the wall
    nut = 0.8 * ad + 1.5
    rod = 2 * xout + 2 * nut
    return dict(R=R, WR=WR, WW=WW, ad=ad, ah=ah, boss=boss, xs=xs, xin=xin, xout=xout, ya=ya, za=WR, lug_in=lug_in,
                rod=rod, rod_buy=int(math.ceil(rod / 10.0) * 10), depth=R - (ya - max(boss, WR)))


# ---------------------------------------------------------------- design intent: sizes that follow
def derived(brick, v):
    """[(code, name, formula text, value, unit)] - never typed, always worked out from the promises."""
    d = []
    if brick == "plate":
        n = int(v["N"])
        d.append(("EM", "Centre of end hole to plate end", "(L - (N-1)×HH) / 2", (v["L"] - (n - 1) * v.get("HH", 0)) / 2, "mm"))
        if n > 1:
            d.append(("BR", "Plastic between holes", "HH - HD", v["HH"] - v["HD"], "mm"))
        s = screw_for(v["HD"])
        if s:
            d.append(("SD", "Screw that fits", "from the standard table", s, f"M{s:g}"))
    elif brick == "spacer":
        d.append(("SW", "Spacer wall", "(OD - ID) / 2", (v["OD"] - v["ID"]) / 2, "mm"))
        s = screw_for(v["ID"])
        if s:
            d.append(("SD", "Screw that fits", "from the standard table", s, f"M{s:g}"))
    elif brick in ("trashcan", "box"):
        X, Y = _xy(brick, v)
        ix, iy, depth = X - 2 * v["WT"], Y - 2 * v["WT"], v["H"] - v["BT"]
        if brick == "box":
            d.append(("IL", "Inside length", "L - 2×WT", ix, "mm"))
            d.append(("IW", "Inside width", "W - 2×WT", iy, "mm"))
        else:
            d.append(("IN", "Inside width", "D - 2×WT", ix, "mm"))
        d.append(("ID_", "Inside depth", "H - BT", depth, "mm"))
        area = math.pi * ix * ix / 4 if (brick == "trashcan" and v.get("SH") == "round") else ix * iy
        d.append(("VOL", "Holds", "inside area × depth", area * depth / 1e6, "litres"))
        if LID(v):
            d.append(("LIP", "Lid lip outside", ("D" if brick == "trashcan" else "L") + " - 2×WT - 2×GAP", ix - 2 * v["GAP"], "mm"))
        if brick == "trashcan" and WHEELS(v):
            g = wheel_geom(v)
            d.append(("AXH", "Hole for the axle (wheels and lugs)", f"standard clearance for {v['AX']}", g["ah"], "mm"))
            d.append(("TRK", "Wheel track, outside to outside", "2 × (0.3×D + lug + gap + WW)", 2 * g["xout"], "mm"))
            d.append(("ROD", "Axle to buy", f"{v['AX']} threaded rod (or bolt) at least this long, with 2 lock nuts", g["rod_buy"], "mm"))
    return d


def _dv(brick, v, code):
    for c, _, _, val, _ in derived(brick, v):
        if c == code:
            return val
    return None


# ---------------------------------------------------------------- fits (tolerance stack)
def fits(brick, v, tol):
    """Things that must go together. nominal clearance, the allowances that eat into it, worst case and statistical."""
    out = []
    t = lambda c: float(tol.get(c, 0))
    if brick in ("plate", "spacer"):
        hc = "HD" if brick == "plate" else "ID"
        s = screw_for(v[hc])
        if s:
            out.append(dict(name=f"M{s:g} screw goes through the hole", nominal=v[hc] - s, eats=[(f"hole size ±{t(hc)}", t(hc))],
                            need="space around the screw"))
            if brick == "plate" and int(v["N"]) > 1:
                n = int(v["N"])
                out.append(dict(name="All screws line up with the other part", nominal=(v[hc] - s) / 2,
                                eats=[(f"hole-to-hole ±{t('HH')} × {n - 1} gaps, added end to end", (n - 1) * t("HH"))],
                                rss_eats=math.sqrt(n - 1) * t("HH"),
                                need="each hole may sit off by half its spare room",
                                fix="Measure every hole from the first one (not hole to hole), or tighten the hole-to-hole allowance, or make the holes a little bigger."))
    if brick == "trashcan" and WHEELS(v):
        g = wheel_geom(v)
        out.append(dict(name=f"Wheels spin on the {v['AX']} axle", nominal=g["ah"] - g["ad"], eats=[("wheel hole ±0.15", 0.15)],
                        need="room around the axle", fix="Print the fit test (step 4); holes may need to be bigger on your printer."))
        out.append(dict(name="Wheels do not rub the lugs", nominal=WHEEL_SIDE_GAP, eats=[(f"wheel width ±{t('WW')}", t("WW") / 2)],
                        need="gap each side of the lug", fix="Make the wheels a little narrower or tighten the width allowance."))
    if brick in ("trashcan", "box") and LID(v):
        out.append(dict(name="Lid drops into the can", nominal=v["GAP"],
                        eats=[(f"can wall ±{t('WT')}", t("WT")), (f"lid gap ±{t('GAP')}", t("GAP"))],
                        need="gap on each side",
                        fix="Make the lid gap bigger, or print the fit test (step 4) and use the gap your printer needs."))
    for f in out:
        worst = round(f["nominal"] - sum(e[1] for e in f["eats"]), 6) + 0.0
        rss = f["nominal"] - f.get("rss_eats", math.sqrt(sum(e[1] ** 2 for e in f["eats"])))
        f.update(worst=round(worst, 3), rss=round(rss, 3), nominal=round(f["nominal"], 3),
                 verdict="always fits" if worst >= 0 else ("fits almost every time; the very worst case would rub" if rss >= 0 else "will often jam"),
                 ok=worst >= 0, eats=[e[0] for e in f["eats"]])
        f.pop("rss_eats", None)
    return out


def active(brick, v):
    return [p for p in BRICKS[brick]["params"] if p["when"] is None or p["when"](v)]


def scaled(brick, v, s):
    """Resize the object: only 'size' promises change; 'fixed' ones never do."""
    out = dict(v)
    for p in active(brick, v):
        if p["kind"] == "size" and p["code"] in out:
            out[p["code"]] = out[p["code"]] * s
    return out


def rules(brick, v):
    """Plain-language checks that the promises can all be kept at once."""
    bad = []
    if brick == "plate":
        n = int(v["N"]); hh = v.get("HH", 0)
        span = (n - 1) * hh + v["HD"]
        if span + 2 * 2.0 > v["L"]:
            bad.append(f"The holes need {span + 4:.1f} mm of length (with 2 mm of plate at each end) but the plate is {v['L']:.1f} mm.")
        if v["HD"] + 2 * 2.0 > v["W"]:
            bad.append(f"A {v['HD']} mm hole needs the plate at least {v['HD'] + 4:.1f} mm wide.")
        if n > 1 and hh < v["HD"] + 1.2:
            bad.append(f"Holes {hh} mm apart would leave less than 1.2 mm of plastic between {v['HD']} mm holes.")
        if v["L"] > BED or v["W"] > BED:
            bad.append(f"Bigger than the {BED:.0f} mm printer bed.")
    if brick == "spacer":
        if v["OD"] < v["ID"] + 1.6:
            bad.append(f"The wall would be thinner than 0.8 mm: outside width must be at least {v['ID'] + 1.6:.1f} mm.")
        if v["OD"] > BED or v["H"] > BED:
            bad.append(f"Bigger than the {BED:.0f} mm printer bed.")
    if brick in ("trashcan", "box"):
        X, Y = _xy(brick, v)
        if 2 * v["WT"] + 2 > min(X, Y):
            bad.append("Walls are thicker than the can is wide.")
        if v["BT"] + 1 > v["H"]:
            bad.append("Bottom is thicker than the can is tall.")
        if v["H"] > BED or X > BED or Y > BED:
            bad.append(f"Bigger than the {BED:.0f} mm printer bed; it would have to be printed in pieces, which this brick cannot do yet.")
        if LID(v) and v["LH"] + 0.5 > v["H"] - v["BT"]:
            bad.append("The lid lip is deeper than the inside of the can.")
        if LID(v) and X - 2 * v["WT"] - 2 * v["GAP"] - 2 * v["WT"] < 2:
            bad.append("The lid lip would have no room inside the can.")
        if brick == "trashcan" and WHEELS(v):
            g = wheel_geom(v)
            if g["xout"] > g["R"] * 1.15:
                bad.append(f"The wheels would stick out {g['xout'] - g['R']:.0f} mm past the sides of the can: make the can wider or the wheels narrower.")
            if g["depth"] > BED:
                bad.append(f"With the wheel lugs the can is {g['depth']:.0f} mm deep: bigger than the {BED:.0f} mm printer bed.")
            if v["WD"] > v["H"] * 0.6:
                bad.append("Wheels taller than 60% of the can look and work oddly: make them smaller.")
    return bad


# ---------------------------------------------------------------- build
def _cyl(h, r, x=0, y=0, z=0):
    return Manifold.cylinder(h, r, r, SEG).translate((x, y, z))


def _box(x, y, z, cx=0, cy=0, cz=0):
    return Manifold.cube((x, y, z)).translate((-x / 2 + cx, -y / 2 + cy, cz))


def _prism(round_, x, y, h, z=0):
    return _cyl(h, x / 2, 0, 0, z) if round_ else _box(x, y, h, cz=z)


def build(brick, v, comp=None):
    """Return {part name: Manifold}. comp = printer correction (hole_add mm, xy scale) or None for the pure design."""
    ha = comp["hole_add"] if comp else 0.0
    sx = comp["xy_scale"] if comp else 1.0
    if brick == "plate":
        L, W, T, n, HD = v["L"] * sx, v["W"] * sx, v["T"], int(v["N"]), v["HD"]
        hh = v.get("HH", 0) * sx
        m = _box(L, W, T)
        for i in range(n):
            m = m - _cyl(T + 2, (HD + ha) / 2, (i - (n - 1) / 2) * hh, 0, -1)
        return {"plate": m}
    if brick == "spacer":
        return {"spacer": _cyl(v["H"], v["OD"] * sx / 2) - _cyl(v["H"] + 2, (v["ID"] + ha) / 2, 0, 0, -1)}
    if brick in ("trashcan", "box"):
        X, Y = _xy(brick, v)
        X, Y = X * sx, Y * sx
        rnd = brick == "trashcan" and v["SH"] == "round"
        H, WT, BT = v["H"], v["WT"], v["BT"]
        parts = {"can": _prism(rnd, X, Y, H) - _prism(rnd, X - 2 * WT, Y - 2 * WT, H, BT)}
        if brick == "trashcan" and WHEELS(v):
            g = wheel_geom(v, sx)
            ah = g["ah"] + ha
            axis = lambda r, length, x0: Manifold.cylinder(length, r, r, SEG).rotate((0, 90, 0)).translate((x0, g["ya"], g["za"]))
            lugs = Manifold()
            for sgn in (-1, 1):
                x0 = sgn * g["xs"] - LUG_T / 2
                block = Manifold.cube((LUG_T, g["lug_in"] - g["ya"], g["za"] + g["boss"])).translate((x0, g["ya"], 0))
                # 45° slope under the lug, just below the axle boss: prints without support, clears the floor when tilted
                c0 = g["ya"] + g["za"] - g["boss"] * math.sqrt(2)
                tri = CrossSection([[(g["ya"] - 300, -1), (c0 + 1, -1), (g["ya"] - 300, c0 + 1 - (g["ya"] - 300))]])
                cut = Manifold.extrude(tri, LUG_T + 2).rotate((90, 0, 90)).translate((x0 - 1, 0, 0))
                lugs = lugs + ((block + axis(g["boss"], LUG_T, x0)) - cut)
            lugs = lugs - _prism(rnd, X - 2 * WT, Y - 2 * WT, H, BT)            # never reach inside the can
            parts["can"] = (parts["can"] + lugs) - axis(ah / 2, 2 * g["xs"] + LUG_T + 2, -g["xs"] - LUG_T / 2 - 1)
            wheel = _cyl(g["WW"], g["WR"]) - _cyl(g["WW"] + 2, ah / 2, 0, 0, -1)
            wy = Y / 2 + g["WR"] + 10                                            # printed flat in front of the can
            parts["wheel 1"] = wheel.translate((-(g["WR"] + 5), wy, 0))
            parts["wheel 2"] = wheel.translate((g["WR"] + 5, wy, 0))
        if LID(v):
            g, LH = v["GAP"], v["LH"]
            lx, ly = X - 2 * WT - 2 * g, Y - 2 * WT - 2 * g
            lid = _prism(rnd, X, Y, WT) + (_prism(rnd, lx, ly, LH, WT) - _prism(rnd, lx - 2 * WT, ly - 2 * WT, LH + 1, WT))
            parts["lid"] = lid.translate((X + 10, 0, 0))   # printed upside down beside the can
        return parts
    if brick == "coupon":
        m = _box(COUPON_L, COUPON_W, COUPON_T)
        xs = np.linspace(-COUPON_L / 2 + 8, COUPON_L / 2 - 9, len(COUPON_HOLES))
        for x, d in zip(xs, COUPON_HOLES):
            m = m - _cyl(COUPON_T + 2, d / 2, x, 0, -1)
        m = m - _box(1.2, 4, 1.2, -COUPON_L / 2 + 2, 0, COUPON_T - 1.2)   # notch marks the 3 mm end
        return {"strip": m}
    if brick == "fittest":
        n = len(FIT_GAPS); L = n * 15 + 6
        m = _box(L, 18, 4)
        for i, g in enumerate(FIT_GAPS):
            x = -L / 2 + 10.5 + i * 15
            m = m - _cyl(6, (FIT_PEG + 2 * g) / 2, x, 0, -1)
            for k in range(i + 1):                                   # 1..5 dots tell the holes apart
                m = m - _cyl(1, 0.7, x + (k - i / 2) * 2.0, 7.2, 3.4)
        peg = _cyl(14, FIT_PEG / 2, 0, 0, 0) + _cyl(3, FIT_PEG / 2 + 4, 0, 0, 0)   # 8 mm peg with a grip
        return {"strip": m, "peg": peg.translate((L / 2 + 14, 0, 0))}
    raise ValueError(brick)


def assembled(brick, v, parts):
    """Wheels moved onto the axle (for the picture and the checks). Other parts stay where they print."""
    if not (brick == "trashcan" and WHEELS(v)):
        return parts
    g = wheel_geom(v)
    out = {k: m for k, m in parts.items() if not k.startswith("wheel")}
    for k, sgn in (("wheel 1", -1), ("wheel 2", 1)):
        w = _cyl(g["WW"], g["WR"]) - _cyl(g["WW"] + 2, g["ah"] / 2, 0, 0, -1)            # axis along z, faces at z=0..WW
        w = w.rotate((0, 90, 0))                                                          # axis along x, from x=0 to x=-WW
        x0 = g["xin"] if sgn > 0 else -g["xout"]          # wheel spans x0 .. x0 + WW
        out[k] = w.translate((x0, g["ya"], g["za"]))
    return out


def test_piece(brick, v, comp=None):
    """A small, quick print that checks the fit before the big print. None when the part itself is small."""
    parts = build(brick, v, comp)
    if brick == "plate":
        vt = dict(v, T=2.0)
        return build(brick, vt, comp), "A 2 mm thin copy of the plate (same holes, same spacing). Hold it against the other part and push the screws through."
    if brick in ("trashcan", "box"):
        X, Y = _xy(brick, v)
        sx = comp["xy_scale"] if comp else 1.0
        rnd = brick == "trashcan" and v["SH"] == "round"
        H, WT = v["H"], v["WT"]
        ring_h = min(12.0, H - v["BT"])
        can = parts["can"] ^ _prism(rnd, X * sx + 2, Y * sx + 2, ring_h, H - ring_h)
        out = {"can top ring": can.translate((0, 0, -(H - ring_h)))}
        msg = f"Only the top {ring_h:g} mm of the can wall"
        if LID(v):
            g = v["GAP"]
            lx, ly = (X - 2 * WT - 2 * g) * sx, (Y - 2 * WT - 2 * g) * sx
            lid = parts["lid"].translate((-(X * sx + 10), 0, 0))
            hole = _prism(rnd, lx - 2 * WT, ly - 2 * WT, WT + 2, -1)
            out["lid edge"] = (lid - hole).translate((X * sx + 10, 0, 0))
            msg += " and the edge of the lid (centre cut out). Drop the lid edge into the ring: it should slide in without forcing and not rattle."
        else:
            msg += ". Check the wall thickness before the long print."
        if brick == "trashcan" and WHEELS(v):
            out["wheel"] = parts["wheel 1"]
            msg += f" Also one wheel: push your {v['AX']} rod through it, it should spin freely without wobbling."
        return out, msg
    return None, "The part itself is small and quick: print it as the test."


# ---------------------------------------------------------------- tape measure (reads only the mesh)
def _loops(m, z):
    out = []
    for poly in m.slice(z).to_polygons():
        p = np.asarray(poly, float)
        x, y = p[:, 0], p[:, 1]
        cr = x * np.roll(y, -1) - np.roll(x, -1) * y
        a = 0.5 * np.sum(cr)
        c = np.array([np.sum((x + np.roll(x, -1)) * cr), np.sum((y + np.roll(y, -1)) * cr)]) / (6 * a)   # area centre
        r = float(np.hypot(x - c[0], y - c[1]).max())          # polygon corners sit on the true circle
        out.append(dict(area=float(a), c=c, r=r, wx=float(x.max() - x.min()), wy=float(y.max() - y.min())))
    return out


def _holes(m, z):
    return [l for l in _loops(m, z) if l["area"] < 0]


def _outer(m, z):
    return [l for l in _loops(m, z) if l["area"] > 0]


def _box_of(m):
    b = m.bounding_box()
    return b[3] - b[0], b[4] - b[1], b[5] - b[2]


def _floor(m, top):
    lo, hi = 0.0, top               # lowest height where the cut shows an inside
    for _ in range(40):
        z = (lo + hi) / 2
        if _holes(m, z):
            hi = z
        else:
            lo = z
    return hi


def _is_round(l):
    return abs(l["wx"] * l["wy"] - abs(l["area"])) > 0.05 * abs(l["area"])


def measure(brick, parts, v):
    """{code: (number, how it was measured)}."""
    r = {}
    if brick == "plate":
        m = parts["plate"]
        lx, ly, lz = _box_of(m)
        r["L"] = (lx, "bounding box, long side")
        r["W"] = (ly, "bounding box, short side")
        r["T"] = (lz, "bounding box, height")
        hs = sorted(_holes(m, lz / 2), key=lambda h: h["c"][0])
        r["N"] = (len(hs), "holes found in a cut through the middle")
        if hs:
            r["HD"] = (max(2 * h["r"] for h in hs), "largest hole, cut through the middle")
            r["_each_hole"] = [round(2 * h["r"], 3) for h in hs]
        if len(hs) > 1:
            gaps = [float(np.hypot(*(b["c"] - a["c"]))) for a, b in zip(hs, hs[1:])]
            r["HH"] = (max(gaps, key=lambda g: abs(g - v.get("HH", g))), "centre to centre, worst pair of neighbours")
            r["_each_gap"] = [round(g, 3) for g in gaps]
    elif brick == "spacer":
        m = parts["spacer"]
        lx, ly, lz = _box_of(m)
        o, i = _outer(m, lz / 2), _holes(m, lz / 2)
        r["OD"] = (2 * o[0]["r"], "outside circle, cut at half height") if o else (lx, "bounding box")
        if i:
            r["ID"] = (2 * i[0]["r"], "hole circle, cut at half height")
        r["H"] = (lz, "bounding box, height")
    elif brick in ("trashcan", "box"):
        can = parts["can"]
        lx, ly, lz = _box_of(can)
        r["H"] = (lz, "bounding box, height")
        if brick == "trashcan" and WHEELS(v):     # lugs stick out at the bottom: measure the can above them
            g = wheel_geom(v)
            zc = min(lz - 1, max(lz / 2, g["za"] + g["boss"] + 2))
            oc = _outer(can, zc)[0]
            lx = ly = (2 * oc["r"]) if _is_round(oc) else oc["wx"]
        if brick == "box":
            r["L"] = (lx, "bounding box, long side")
            r["W"] = (ly, "bounding box, short side")
        else:
            r["D"] = (max(lx, ly), "widest, above the wheel lugs" if WHEELS(v) else "bounding box, widest")
        o, i = _outer(can, lz / 2), _holes(can, lz / 2)
        rnd = bool(o and _is_round(o[0]))
        if o and i:
            r["WT"] = ((o[0]["r"] - i[0]["r"]) if rnd else (o[0]["wx"] - i[0]["wx"]) / 2,
                       "outer minus inner, cut at half height")
        r["BT"] = (_floor(can, lz), "lowest height where the cut shows an inside")
        if brick == "trashcan":
            r["SH"] = ("round" if rnd else "square", "shape of the outside cut")
        r["LID"] = ("yes" if "lid" in parts else "no", "parts in the file")
        if "lid" in parts:
            lid = parts["lid"]
            lzl = _box_of(lid)[2]
            lip = _outer(lid, lzl - 0.5)
            if lip and i:
                r["GAP"] = ((i[0]["r"] - lip[0]["r"]) if rnd else (i[0]["wx"] - lip[0]["wx"]) / 2,
                            "can inside minus lid lip outside, each side")
            r["LH"] = (lzl - _floor(lid, lzl), "lid height minus its solid top")
        if brick == "trashcan":
            wheels = [parts[k] for k in parts if k.startswith("wheel")]
            r["WHL"] = ("yes" if wheels else "no", "parts in the file")
            if wheels:
                w = wheels[0]
                wz = _box_of(w)[2]
                o2, h2 = _outer(w, wz / 2), _holes(w, wz / 2)
                r["WD"] = (2 * o2[0]["r"], "wheel outside circle, cut at half width")
                r["WW"] = (wz, "wheel thickness lying flat")
                if h2:
                    hole = 2 * h2[0]["r"]
                    r["AXH"] = (hole, "wheel hole circle")
                    s_ = screw_for(hole)
                    r["AX"] = (f"M{s_:g}" if s_ else "?", "the axle that fits the wheel hole")
                # lug holes: turn the can on its side and cut through each lug
                g = wheel_geom(v)
                side = can.rotate((0, 90, 0))                    # model x becomes -z
                lug_holes = []
                for sgn in (-1, 1):
                    hs = [h for h in _holes(side, -sgn * g["xs"]) if h["r"] < g["boss"]]
                    lug_holes += [2 * h["r"] for h in hs]
                r["_lug_holes"] = [round(x, 3) for x in lug_holes]
                # wheels on their axle: clear of the can, and only the wheels touch the floor when tilted
                asm = assembled(brick, v, parts)
                body = asm["can"]
                gap_vol = 0.0
                for x0 in (g["xin"], -g["xout"]):            # each wheel made 1 mm bigger all round
                    grown = Manifold.cylinder(g["WW"], g["WR"] + 1.0, g["WR"] + 1.0, SEG).rotate((0, 90, 0)).translate((x0, g["ya"], g["za"]))
                    gap_vol += (grown ^ body).volume()
                r["_wheel_clear"] = round(gap_vol, 3)
                tilt = []
                for a in (5, 10, 20, 30, 40, 50):
                    b2 = body.translate((0, -g["ya"], -g["za"])).rotate((a, 0, 0)).translate((0, g["ya"], g["za"]))
                    tilt.append((a, round(b2.bounding_box()[2], 2)))
                r["_tilt"] = tilt
    elif brick == "coupon":
        m = parts["strip"]
        lx, ly, lz = _box_of(m)
        r["length"] = (lx, "bounding box")
        r["_each_hole"] = [round(2 * h["r"], 3) for h in sorted(_holes(m, lz / 2), key=lambda h: h["c"][0])]
    elif brick == "fittest":
        m = parts["strip"]
        r["_each_hole"] = [round(2 * h["r"], 3) for h in sorted(_holes(m, 2.0), key=lambda h: h["c"][0]) if h["r"] > 2]
        r["_peg"] = round(2 * _outer(parts["peg"], 10)[0]["r"], 3)
    return r


def check(brick, v, parts, s=1.0):
    got = measure(brick, parts, v)
    rows = []
    for p in active(brick, v):
        c = p["code"]
        want = v[c] * s if p["kind"] == "size" else v[c]
        if c not in got:
            rows.append(dict(code=c, name=p["name"], kind=p["kind"], want=want, got=None, ok=False, how="not found in the model"))
            continue
        g, how = got[c]
        ok = (g == want) if p["unit"] == "choice" else abs(float(g) - float(want)) <= 0.01
        rows.append(dict(code=c, name=p["name"], kind=p["kind"], want=want, got=g if isinstance(g, str) else round(float(g), 3), ok=bool(ok), how=how))
    for c, name, f, val, unit in derived(brick, v):           # sizes that follow, where the mesh can show them
        if c in got and unit == "mm":
            g, how = got[c]
            rows.append(dict(code=c, name=name, kind="follows", want=round(val, 3), got=round(float(g), 3), ok=abs(float(g) - val) <= 0.01, how=how))
    if "_lug_holes" in got:
        ah = wheel_geom(v)["ah"]
        lh = got["_lug_holes"]
        rows.append(dict(code="LUGH", name="Axle holes in the lugs", kind="follows", want=ah, got=max(lh, key=lambda x: abs(x - ah)) if lh else None,
                         ok=len(lh) == 2 and all(abs(x - ah) <= 0.01 for x in lh), how=f"can turned on its side, cut through each lug: {lh}"))
    if "_wheel_clear" in got:
        rows.append(dict(code="CLR", name="Wheels at least 1 mm from the can", kind="follows", want=0, got=got["_wheel_clear"],
                         ok=got["_wheel_clear"] < 1e-6, how="wheels made 1 mm bigger, overlap with the can (mm³)"))
    if "_tilt" in got:
        low = min(z for _, z in got["_tilt"])
        rows.append(dict(code="ROLL", name="Tilted back 5° to 50°, only the wheels touch the floor", kind="follows", want=0, got=low,
                         ok=low > 0, how="lowest point of the can above the floor at each tilt: " + ", ".join(f"{a}° {z:g}" for a, z in got["_tilt"])))
    return rows, {k: val for k, val in got.items() if k.startswith("_")}


# ---------------------------------------------------------------- CAD as text (OpenSCAD)
def scad(brick, v, tol, title):
    ps = active(brick, v)
    lines = [f"// {title}", "// Made by Promise Lab. Open in OpenSCAD (free). Change the promises at the top only;",
             "// everything below follows from them.", "", "// ---- PROMISES (chosen sizes, mm)"]
    for p in ps:
        val = v[p["code"]]
        val = f'"{val}"' if p["unit"] == "choice" else f"{float(val):g}"
        allow = f"±{tol.get(p['code'], p['tol'])} " if p["unit"] == "mm" else ""
        lines.append(f"{p['code']} = {val};".ljust(16) + f"// {p['name']}, {allow}{'fixed: never scales' if p['kind'] == 'fixed' else 'grows with the size'}")
    lines += ["", "// ---- SIZES THAT FOLLOW (never type these)", "$fn = 128;"]
    if brick == "plate":
        lines += ["EM = (L - (N-1)*HH) / 2;  // centre of end hole to plate end" if MANY(v) else "HH = 0;", "",
                  "difference() {", "  translate([-L/2, -W/2, 0]) cube([L, W, T]);",
                  "  for (i = [0 : N-1]) translate([(i - (N-1)/2) * HH, 0, -1]) cylinder(h = T + 2, d = HD);", "}"]
    elif brick == "spacer":
        lines += ["", "difference() {", "  cylinder(h = H, d = OD);", "  translate([0, 0, -1]) cylinder(h = H + 2, d = ID);", "}"]
    else:
        if brick == "box":
            lines += ["X = L; Y = W;", "module shape(x, y, h) { translate([-x/2, -y/2, 0]) cube([x, y, h]); }"]
        else:
            lines += ["X = D; Y = D;", 'module shape(x, y, h) { if (SH == "round") cylinder(h = h, d = x); else translate([-x/2, -y/2, 0]) cube([x, y, h]); }']
        lines += ["", "// can", "difference() { shape(X, Y, H); translate([0, 0, BT]) shape(X - 2*WT, Y - 2*WT, H); }"]
        if LID(v):
            lines += ["", "// lid, printed upside down beside the can", "LX = X - 2*WT - 2*GAP;  LY = Y - 2*WT - 2*GAP;",
                      "translate([X + 10, 0, 0]) {", "  shape(X, Y, WT);",
                      "  translate([0, 0, WT]) difference() { shape(LX, LY, LH); translate([0, 0, -0.5]) shape(LX - 2*WT, LY - 2*WT, LH + 1); }", "}"]
        if brick == "trashcan" and WHEELS(v):
            g = wheel_geom(v)
            lines += ["", "// wheels: worked out by Promise Lab from D, WT, SH, WD, WW and AX",
                      f"AXH = {g['ah']:g};  // hole for the {v['AX']} axle", f"XS = {g['xs']:g};  YA = {g['ya']:.3f};  ZA = WD/2;  LUG = {LUG_T:g};  BOSS = AXH/2 + {LUG_WALL:g};  LUGIN = {g['lug_in']:.3f};",
                      "difference() {", "  for (s = [-1, 1]) translate([s*XS - LUG/2, 0, 0]) union() {",
                      "    difference() {", "      union() { translate([0, YA, 0]) cube([LUG, LUGIN - YA, ZA + BOSS]); translate([0, YA, ZA]) rotate([0, 90, 0]) cylinder(h = LUG, r = BOSS); }",
                      "      C0 = YA + ZA - BOSS*sqrt(2);  // 45° slope under the lug",
                      "      translate([-1, 0, 0]) rotate([90, 0, 90]) linear_extrude(LUG + 2) polygon([[YA - 300, -1], [C0 + 1, -1], [YA - 300, C0 + 1 - (YA - 300)]]);",
                      "    }", "  }",
                      "  translate([0, 0, BT]) shape(X - 2*WT, Y - 2*WT, H);",
                      "  translate([-XS - LUG, YA, ZA]) rotate([0, 90, 0]) cylinder(h = 2*XS + 2*LUG, d = AXH);", "}",
                      "for (s = [-1, 1]) translate([s*(WD/2 + 5), Y/2 + WD/2 + 10, 0]) difference() { cylinder(h = WW, d = WD); translate([0, 0, -1]) cylinder(h = WW + 2, d = AXH); }"]
    return "\n".join(lines) + "\n"


# ---------------------------------------------------------------- files
def mesh_arrays(parts):
    out = []
    for name, m in parts.items():
        me = m.to_mesh()
        out.append(dict(name=name, pos=np.asarray(me.vert_properties)[:, :3].round(3).ravel().tolist(),
                        idx=np.asarray(me.tri_verts).ravel().tolist()))
    return out


def write_stl(parts, path):
    """One STL holding every part given (a Manifold or a dict of them)."""
    ms = list(parts.values()) if isinstance(parts, dict) else [parts]
    tris = []
    for m in ms:
        me = m.to_mesh()
        vp = np.asarray(me.vert_properties)[:, :3].astype(np.float32)
        tris.append(vp[np.asarray(me.tri_verts)])
    tri = np.concatenate(tris)
    n = np.cross(tri[:, 1] - tri[:, 0], tri[:, 2] - tri[:, 0])
    n /= np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-12)
    rec = np.zeros(len(tri), dtype=[("n", "<f4", 3), ("v", "<f4", (3, 3)), ("a", "<u2")])
    rec["n"], rec["v"] = n, tri
    with open(path, "wb") as f:
        f.write(b"promise-lab binary STL".ljust(80, b" "))
        f.write(np.uint32(len(tri)).tobytes())
        f.write(rec.tobytes())
