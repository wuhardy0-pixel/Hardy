"""Engineering drawing: one drawing = exactly one object.

Every promise is written on the drawing with its allowance; fixed sizes carry a ◆.
Returns (svg text, set of promise codes that appear on it) so the server can prove the drawing is fully defined.
"""
import math
from bricks import LID, WHEELS, active, derived, _xy, wheel_geom

W_, H_ = 1100, 800
INK, MUTE, CUT = "#1d1d1b", "#7a7870", "#3b6fd1"


class Sheet:
    def __init__(self):
        self.o = []
        self.codes = set()

    def add(self, s):
        self.o.append(s)

    def line(self, x1, y1, x2, y2, cls="vis"):
        self.add(f'<line class="{cls}" x1="{x1:.1f}" y1="{y1:.1f}" x2="{x2:.1f}" y2="{y2:.1f}"/>')

    def rect(self, x, y, w, h, cls="vis"):
        self.add(f'<rect class="{cls}" x="{min(x, x + w):.1f}" y="{min(y, y + h):.1f}" width="{abs(w):.1f}" height="{abs(h):.1f}"/>')

    def circle(self, x, y, r, cls="vis"):
        self.add(f'<circle class="{cls}" cx="{x:.1f}" cy="{y:.1f}" r="{r:.1f}"/>')

    def text(self, x, y, s, size=13, anchor="middle", rot=0, cls="t"):
        tr = f' transform="rotate({rot} {x:.1f} {y:.1f})"' if rot else ""
        self.add(f'<text class="{cls}" x="{x:.1f}" y="{y:.1f}" font-size="{size}" text-anchor="{anchor}"{tr}>{s}</text>')

    def poly(self, pts, cls="vis"):
        self.add(f'<polygon class="{cls}" points="{" ".join(f"{x:.1f},{y:.1f}" for x, y in pts)}"/>')


def label(v, tol, kinds, code, prefix="", value=None):
    val = v[code] if value is None else value
    t = tol.get(code)
    s = f"{prefix}{float(val):g}"
    if t:
        s += f" ±{float(t):g}"
    if kinds.get(code) == "fixed":
        s += " ◆"
    return s


def dim_h(S, x1, x2, yf, yd, text, code=None):
    a = -6 if yd < yf else 6
    S.line(x1, yf + (a / 2), x1, yd + a / 2, "thin"); S.line(x2, yf + (a / 2), x2, yd + a / 2, "thin")
    S.line(x1, yd, x2, yd, "dim")
    S.text((x1 + x2) / 2, yd - 5, text)
    if code: S.codes.add(code)


def dim_v(S, y1, y2, xf, xd, text, code=None):
    a = -6 if xd < xf else 6
    S.line(xf + a / 2, y1, xd + a / 2, y1, "thin"); S.line(xf + a / 2, y2, xd + a / 2, y2, "thin")
    S.line(xd, y1, xd, y2, "dim")
    if abs(y2 - y1) < 80:          # short: write it level, beside the line
        S.text(xd + (8 if xd >= xf else -8), (y1 + y2) / 2 + 4, text, anchor="start" if xd >= xf else "end")
    else:
        S.text(xd - 5, (y1 + y2) / 2, text, rot=-90)
    if code: S.codes.add(code)


def leader(S, x, y, tx, ty, text, codes=()):
    S.add(f'<line class="dim1" x1="{tx:.1f}" y1="{ty:.1f}" x2="{x:.1f}" y2="{y:.1f}"/>')
    right = tx >= x
    S.line(tx, ty, tx + (70 if right else -70), ty, "thin")
    S.text(tx + (4 if right else -4), ty - 4, text, anchor="start" if right else "end")
    S.codes.update(codes)


def view_title(S, x, y, s):
    S.text(x, y, s, size=12, cls="vt")


def sheet(brick, v, tol, title, when, note=""):
    kinds = {p["code"]: p["kind"] for p in active(brick, v)}
    S = Sheet()
    L = lambda c, **k: label(v, tol, kinds, c, **k)
    top, avail_w, avail_h = 70, W_ - 160, H_ - 70 - 180

    if brick in ("plate", "spacer"):
        if brick == "plate":
            X, Y, T = v["L"], v["W"], v["T"]
        else:
            X = Y = v["OD"]; T = v["H"]
        s = min(avail_w * 0.8 / X, (avail_h - 170) / (Y + T))
        cx = W_ / 2
        ty = top + 40 + Y * s / 2                  # top view centre
        fy = ty + Y * s / 2 + 90 + T * s           # front view baseline
        view_title(S, cx, top + 10, "TOP VIEW")
        if brick == "plate":
            n, HD, hh = int(v["N"]), v["HD"], v.get("HH", 0)
            S.rect(cx - X * s / 2, ty - Y * s / 2, X * s, Y * s)
            xs = [cx + (i - (n - 1) / 2) * hh * s for i in range(n)]
            for x in xs:
                S.circle(x, ty, HD * s / 2)
                S.line(x - HD * s / 2 - 6, ty, x + HD * s / 2 + 6, ty, "center"); S.line(x, ty - HD * s / 2 - 6, x, ty + HD * s / 2 + 6, "center")
            dim_h(S, cx - X * s / 2, cx + X * s / 2, ty + Y * s / 2, ty + Y * s / 2 + 34, L("L"), "L")
            dim_v(S, ty - Y * s / 2, ty + Y * s / 2, cx + X * s / 2, cx + X * s / 2 + 34, L("W"), "W")
            if n > 1:
                dim_h(S, xs[0], xs[1], ty - HD * s / 2, ty - Y * s / 2 - 22, L("HH") + (f"  ({n - 1}× equal)" if n > 2 else ""), "HH")
            a = math.radians(-45)
            leader(S, xs[-1] + HD * s / 2 * math.cos(a), ty + HD * s / 2 * math.sin(a), xs[-1] + 40, ty - Y * s / 2 - 30,
                   f"{n}× " + L("HD", prefix="Ø") + " THRU", codes=("HD", "N"))
            view_title(S, cx, fy - T * s - 22, "FRONT VIEW")
            S.rect(cx - X * s / 2, fy - T * s, X * s, T * s)
            for x in xs:
                S.line(x - HD * s / 2, fy - T * s, x - HD * s / 2, fy, "hidden"); S.line(x + HD * s / 2, fy - T * s, x + HD * s / 2, fy, "hidden")
            dim_v(S, fy - T * s, fy, cx + X * s / 2, cx + X * s / 2 + 34, L("T"), "T")
        else:
            S.circle(cx, ty, X * s / 2); S.circle(cx, ty, v["ID"] * s / 2)
            S.line(cx - X * s / 2 - 8, ty, cx + X * s / 2 + 8, ty, "center"); S.line(cx, ty - X * s / 2 - 8, cx, ty + X * s / 2 + 8, "center")
            leader(S, cx + X * s / 2 * 0.707, ty - X * s / 2 * 0.707, cx + X * s / 2 + 30, ty - X * s / 2 - 10, L("OD", prefix="Ø"), ("OD",))
            leader(S, cx - v["ID"] * s / 2 * 0.707, ty + v["ID"] * s / 2 * 0.707, cx - X * s / 2 - 30, ty + X * s / 2 + 10, L("ID", prefix="Ø") + " THRU", ("ID",))
            view_title(S, cx, fy - T * s - 22, "SECTION A-A")
            w2, i2 = X * s / 2, v["ID"] * s / 2
            S.rect(cx - w2, fy - T * s, w2 - i2, T * s, "cut"); S.rect(cx + i2, fy - T * s, w2 - i2, T * s, "cut")
            S.line(cx, fy - T * s - 8, cx, fy + 8, "center")
            dim_v(S, fy - T * s, fy, cx + w2, cx + w2 + 34, L("H"), "H")

    else:   # trashcan, box
        X, Y = _xy(brick, v)
        H, WT, BT = v["H"], v["WT"], v["BT"]
        rnd = brick == "trashcan" and v.get("SH") == "round"
        lid = LID(v)
        LH, G = (v["LH"], v["GAP"]) if lid else (0, 0)
        stack = H + ((WT + LH) * 1.0 + 0.25 * H if lid else 0)
        floor_y = H_ - 200                         # keep clear of the notes and title block
        s = min((W_ - 170 - 240 - 110) / (2 * X), (floor_y - top - 60) / stack, (H_ - 180 - top - 80) / Y)
        wheels = brick == "trashcan" and WHEELS(v)
        if wheels:
            s = min(s, 260 / Y)
        lx0 = 170; base = floor_y - 20
        cx = lx0 + X * s / 2
        view_title(S, cx, base + 56, "SECTION A-A (cut through the middle)")
        # can walls (cut) and bottom
        S.rect(lx0, base - H * s, WT * s, H * s, "cut"); S.rect(lx0 + (X - WT) * s, base - H * s, WT * s, H * s, "cut")
        S.rect(lx0 + WT * s, base - BT * s, (X - 2 * WT) * s, BT * s, "cut")
        S.line(cx, base + 10, cx, base - H * s - 10, "center")
        dim_v(S, base - H * s, base, lx0, lx0 - 40, L("H"), "H")
        dim_h(S, lx0, lx0 + X * s, base, base + 28, L("L" if brick == "box" else "D", prefix="" if brick == "box" or not rnd else "Ø"), "L" if brick == "box" else "D")
        leader(S, lx0 + (X - WT / 2) * s, base - H * s * 0.55, lx0 + X * s + 30, base - H * s * 0.55, L("WT") + " wall", ("WT",))
        leader(S, cx + X * s * 0.2, base - BT * s / 2, lx0 + X * s + 30, base - BT * s / 2 - 16, L("BT") + " bottom", ("BT",))
        if lid:
            ly = base - H * s - 0.25 * H * s           # lid top surface line (lid drawn above, lip down)
            lip_x = X - 2 * WT - 2 * G
            l0 = cx - lip_x * s / 2
            S.rect(lx0, ly - WT * s, X * s, WT * s, "cut")
            S.rect(l0, ly, WT * s, LH * s, "cut"); S.rect(l0 + (lip_x - WT) * s, ly, WT * s, LH * s, "cut")
            view_title(S, cx, ly - WT * s - 14, "LID (lifted off, same cut)")
            dim_v(S, ly, ly + LH * s, l0, lx0 - 40, L("LH") + " lip", "LH")
            gx = lx0 + (X - WT) * s
            leader(S, l0 + lip_x * s, ly + LH * s * 0.6, lx0 + X * s + 30, ly + LH * s * 0.6,
                   L("GAP") + " gap each side", ("GAP",))
            S.line(gx, ly + LH * s, gx, base - H * s, "phantom")
        # top view
        tx0 = lx0 + X * s + 240; tyc = top + 40 + Y * s / 2 + 20
        tcx = tx0 + X * s / 2
        view_title(S, tcx, top + 30, "TOP VIEW (without lid)")
        if rnd:
            S.circle(tcx, tyc, X * s / 2); S.circle(tcx, tyc, (X - 2 * WT) * s / 2)
        else:
            S.rect(tx0, tyc - Y * s / 2, X * s, Y * s); S.rect(tx0 + WT * s, tyc - Y * s / 2 + WT * s, (X - 2 * WT) * s, (Y - 2 * WT) * s)
        S.line(tcx - X * s / 2 - 10, tyc, tcx + X * s / 2 + 10, tyc, "center"); S.line(tcx, tyc - Y * s / 2 - 10, tcx, tyc + Y * s / 2 + 10, "center")
        S.text(tcx - X * s / 2 - 14, tyc + 4, "A", size=14, cls="vt"); S.text(tcx + X * s / 2 + 14, tyc + 4, "A", size=14, cls="vt")
        if brick == "box":
            dim_v(S, tyc - Y * s / 2, tyc + Y * s / 2, tx0 + X * s, tx0 + X * s + 56, L("W"), "W")
        if brick == "trashcan":
            S.codes.add("SH")
            if not wheels:
                S.text(tcx, tyc + Y * s / 2 + 30, "ROUND" if rnd else "SQUARE", size=12, cls="vt")
            else:
                S.text(tcx + X * s / 2 + 8, tyc - Y * s / 2 + 4, "ROUND" if rnd else "SQUARE", size=12, anchor="start", cls="vt")
        S.codes.add("LID")
        if wheels:
            g = wheel_geom(v)
            S.codes.add("WHL")
            # where the wheels sit, seen from above (behind the can = lower on the page)
            for sgn in (-1, 1):
                S.rect(tcx + (sgn * g["xs"] - 3) * s, tyc - g["ya"] * s, 6 * s, (g["ya"] - g["lug_in"]) * s, "vis")
                xw = g["xin"] if sgn > 0 else -g["xout"]
                S.rect(tcx + xw * s, tyc - (g["ya"] - g["WR"]) * s, g["WW"] * s, -2 * g["WR"] * s, "vis")
            S.line(tcx - g["xout"] * s - 8, tyc - g["ya"] * s, tcx + g["xout"] * s + 8, tyc - g["ya"] * s, "center")
            # wheel detail at its own, larger scale
            ds = min(45 / g["WR"], 4.0)
            dcx = tcx - 90
            dcy = tyc - (g["ya"] - g["WR"]) * s + 25 + g["WR"] * ds + 18
            view_title(S, tcx - 20, dcy - g["WR"] * ds - 18, f"WHEEL ×2 (larger scale)")
            S.circle(dcx, dcy, g["WR"] * ds); S.circle(dcx, dcy, g["ah"] / 2 * ds)
            S.line(dcx - g["WR"] * ds - 6, dcy, dcx + g["WR"] * ds + 6, dcy, "center"); S.line(dcx, dcy - g["WR"] * ds - 6, dcx, dcy + g["WR"] * ds + 6, "center")
            leader(S, dcx - g["WR"] * ds * 0.707, dcy + g["WR"] * ds * 0.707, dcx - g["WR"] * ds - 20, dcy + g["WR"] * ds + 14, L("WD", prefix="Ø"), ("WD",))
            leader(S, dcx + g["ah"] / 2 * ds * 0.707, dcy - g["ah"] / 2 * ds * 0.707, dcx + g["WR"] * ds + 20, dcy - g["WR"] * ds + 4, f"Ø{g['ah']:g} for {v['AX']} axle", ("AX",))
            sx0 = dcx + g["WR"] * ds + 100
            S.rect(sx0, dcy - g["WR"] * ds, g["WW"] * ds, 2 * g["WR"] * ds, "vis")
            dim_h(S, sx0, sx0 + g["WW"] * ds, dcy + g["WR"] * ds, dcy + g["WR"] * ds + 22, L("WW"), "WW")
            S.text(sx0 + g["WW"] * ds + 14, dcy - 8, f"Axle: {v['AX']} rod ≥ {g['rod_buy']} mm", size=12, anchor="start", cls="tm")
            S.text(sx0 + g["WW"] * ds + 14, dcy + 10, "with 2 lock nuts", size=12, anchor="start", cls="tm")

    # title block and notes
    bx, by, bw, bh = W_ - 420, H_ - 150, 400, 130
    S.rect(bx, by, bw, bh, "frame")
    S.line(bx, by + 40, bx + bw, by + 40, "thin")
    S.text(bx + 12, by + 27, title, size=17, anchor="start", cls="tb")
    rows = [f"Promise Lab drawing · {when}", "Units: mm · Third-angle views · Not to scale on screen",
            "◆ fixed: never changes when the whole thing is resized", "± is how far off the print may be and still pass"]
    for k, r in enumerate(rows):
        S.text(bx + 12, by + 60 + k * 19, r, size=12, anchor="start", cls="tm")
    der = derived(brick, v)
    S.text(30, H_ - 132, "SIZES THAT FOLLOW (not chosen; worked out from the promises)", size=12, anchor="start", cls="vt")
    for k, (_, name, f, val, unit) in enumerate(der[:5]):
        u = "" if unit.startswith("M") else unit
        val_s = unit if unit.startswith("M") else f"{val:.3g}" if unit == "litres" else f"{val:g}"
        S.text(30, H_ - 110 + k * 18, f"{name} = {f} = {val_s} {u}".strip(), size=12, anchor="start", cls="tm")
    if note:
        S.text(30, H_ - 14, note, size=11, anchor="start", cls="tm")

    css = (f".vis{{fill:none;stroke:{INK};stroke-width:2}} .cut{{fill:url(#hatch);stroke:{INK};stroke-width:2}} "
           f".thin{{stroke:{MUTE};stroke-width:.8}} .dim{{stroke:{MUTE};stroke-width:.9;marker-start:url(#ar);marker-end:url(#ar)}} "
           f".dim1{{stroke:{MUTE};stroke-width:.9;marker-end:url(#ar)}} "
           f".hidden{{stroke:{INK};stroke-width:1;stroke-dasharray:6 4}} .phantom{{stroke:{CUT};stroke-width:1;stroke-dasharray:10 3 2 3}} "
           f".center{{stroke:{CUT};stroke-width:.8;stroke-dasharray:14 3 3 3}} .frame{{fill:none;stroke:{INK};stroke-width:1.5}} "
           f"text{{font-family:-apple-system,Helvetica,Arial,sans-serif;fill:{INK}}} .vt{{font-weight:600;letter-spacing:.04em}} "
           f".tb{{font-weight:700}} .tm{{fill:#555}}")
    svg = (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W_} {H_}" width="{W_}" height="{H_}">'
           f'<defs><pattern id="hatch" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">'
           f'<line x1="0" y1="0" x2="0" y2="7" stroke="{INK}" stroke-width="1"/></pattern>'
           f'<marker id="ar" viewBox="0 0 10 10" refX="10" refY="5" markerWidth="9" markerHeight="9" orient="auto-start-reverse">'
           f'<path d="M0,1.5 L10,5 L0,8.5 z" fill="{MUTE}"/></marker><style>{css}</style></defs>'
           f'<rect width="{W_}" height="{H_}" fill="#fff"/><rect class="frame" x="10" y="10" width="{W_ - 20}" height="{H_ - 20}"/>'
           + "".join(S.o) + "</svg>")
    return svg, S.codes
