"""Promise Lab: say what you need -> exact promises -> model built from bricks -> model measured -> print -> real print measured.

Local only: listens on 127.0.0.1:8770. Nothing here is part of the website.
Run:  ./start.sh   then open http://localhost:8770
"""
import json, os, re, shutil, subprocess, time, urllib.request, uuid, traceback
from http.server import ThreadingHTTPServer, BaseHTTPRequestHandler
from urllib.parse import urlparse

import bricks as B
import drawing as D

HERE = os.path.dirname(os.path.abspath(__file__))
DESIGNS = os.path.join(HERE, "designs")
STATIC = os.path.join(HERE, "static")
PRINTER = os.path.join(HERE, "printer.json")
PORT = 8770
GCLOUD = shutil.which("gcloud") or "/opt/homebrew/share/google-cloud-sdk/bin/gcloud"
AI_MODELS = ("gemini-3-flash-preview", "gemini-3.1-flash-lite")
AI_URL = "https://aiplatform.googleapis.com/v1/projects/hardywu-site-758a/locations/global/publishers/google/models/{}:generateContent"
os.makedirs(DESIGNS, exist_ok=True)


# ---------------------------------------------------------------- printer correction
def printer():
    try:
        return json.load(open(PRINTER))
    except Exception:
        return dict(hole_add=0.0, xy_scale=1.0, measured=None, when=None, fit_gap=None, fit_when=None)


# ---------------------------------------------------------------- AI: words -> promises (it may only copy what was said)
_tok = {"t": None, "until": 0}


def _token():
    if _tok["t"] and time.time() < _tok["until"]:
        return _tok["t"]
    t = subprocess.run([GCLOUD, "auth", "print-access-token"], capture_output=True, text=True, timeout=30).stdout.strip()
    if not t:
        raise RuntimeError("no Google Cloud sign-in on this Mac")
    _tok.update(t=t, until=time.time() + 3000)
    return t


def _catalogue():
    lines = []
    for k, b in B.BRICKS.items():
        if k in ("coupon", "fittest"):
            continue
        lines.append(f'brick "{k}": {b["name"]}. {b["say"]} Can do: {"; ".join(b["can"])}. Cannot do: {"; ".join(b["cannot"])}.')
        for p in b["params"]:
            extra = f' choices {p["choices"]}' if p["choices"] else f' ({p["unit"]})'
            lines.append(f'   {p["code"]} = {p["name"]}{extra}')
    return "\n".join(lines)


PROMPT = """You turn a person's description of a thing to 3D print into exact promises.
Bricks you can use:
{cat}

The person wrote:
<<<{text}>>>

Rules:
- Pick the one brick that fits, or "none".
- For "values", include ONLY sizes and choices the person actually stated. Never guess, never fill defaults, never infer a size from the kind of object.
- Each value has "quote": one unbroken piece copied character for character from their text that states it (for example "30 cm tall"). Never use "..." or join pieces. When one unit covers several numbers, quote the whole run, for example "12 by 8 cm" for both length and width. "value" is in millimetres (or the choice word, or the count).
- "wants": every feature they asked for, each with "brick_can": true or false (false when the brick's "Cannot do" list covers it or it is not in "Can do").
Reply as JSON: {{"brick": "...", "values": {{"CODE": {{"value": ..., "quote": "..."}}}}, "wants": [{{"feature": "...", "brick_can": true}}], "why": "one sentence"}}"""

UNITS = {"mm": 1, "millimeter": 1, "millimetre": 1, "cm": 10, "centimeter": 10, "centimetre": 10,
         "m": 1000, "meter": 1000, "metre": 1000, "in": 25.4, "inch": 25.4, '"': 25.4, "ft": 304.8, "foot": 304.8, "feet": 304.8}
NUM = re.compile(r'(\d+(?:\.\d+)?)\s*(millimet(?:er|re)s?|centimet(?:er|re)s?|met(?:er|re)s?|inch(?:es)?|feet|foot|mm|cm|ft|in\b|m\b|")?', re.I)


def _unit(u):
    if not u:
        return None
    u = u.lower().rstrip("s") if u != '"' else u
    for k, f in UNITS.items():
        if u == k or u.startswith(k) and len(k) > 2:
            return f
    return UNITS.get(u)


SCREW_HOLE = B.SCREW_HOLE


def vet(text, brick, raw):
    """Keep only AI values whose quote really is in the text and really says that number."""
    low = " ".join(text.lower().split())
    keep, thrown = {}, []
    params = {p["code"]: p for p in B.BRICKS[brick]["params"]}
    for code, item in (raw or {}).items():
        p = params.get(code)
        q = " ".join(str(item.get("quote", "")).lower().split())
        val = item.get("value")
        if not p or not q or q not in low:
            thrown.append(f"{code}: the AI's quote \"{item.get('quote')}\" is not in what you wrote")
            continue
        if p["unit"] == "choice":
            if str(val).lower() in p["choices"]:
                keep[code] = dict(value=str(val).lower(), source="said", said=item["quote"])
            else:
                thrown.append(f"{code}: \"{val}\" is not one of {p['choices']}")
            continue
        try:
            val = float(val)
        except Exception:
            thrown.append(f"{code}: \"{val}\" is not a number"); continue
        scr = re.search(r"\bm(\d+(?:\.5)?)\b", q) if code in ("HD", "ID") else None
        if scr and scr.group(1) in SCREW_HOLE:
            keep[code] = dict(value=SCREW_HOLE[scr.group(1)], source="said", said=item["quote"],
                              note=f"M{scr.group(1)} screw: standard clearance hole {SCREW_HOLE[scr.group(1)]} mm")
            continue
        ok, unit_said = False, True
        for m in NUM.finditer(q):
            n = float(m.group(1))
            f = _unit(m.group(2)) if p["unit"] == "mm" else 1
            shared = None
            if f is None:       # "12 by 8 cm": the unit after the last number counts for all of them
                for chain in re.finditer(r'((?:\d+(?:\.\d+)?\s*(?:by|x|×|\*)\s*)*\d+(?:\.\d+)?)\s*'
                                         r'(millimet(?:er|re)s?|centimet(?:er|re)s?|met(?:er|re)s?|inch(?:es)?|mm|cm|in\b|m\b|")', low):
                    if m.group(1) in re.findall(r'\d+(?:\.\d+)?', chain.group(1)):
                        f2 = _unit(chain.group(2))
                        if f2 and abs(n * f2 - val) <= 0.01 * max(abs(val), 1e-6) + 1e-6:
                            f, shared = f2, chain.group(0)
                            break
            said_unit = f is not None
            if f is None:
                f = 1
            elif shared and abs(n * f - val) <= 0.01 * max(abs(val), 1e-6) + 1e-6:
                keep[code] = dict(value=val, source="said", said=item["quote"], note=f'unit taken from "{shared}"')
                ok = "done"; break
            if abs(n * f - val) <= 0.01 * max(abs(val), 1e-6) + 1e-6:
                ok, unit_said = True, said_unit or p["unit"] != "mm"; break
        if p["unit"] == "count" and not ok:
            words = {"one": 1, "two": 2, "three": 3, "four": 4, "five": 5, "six": 6, "seven": 7, "eight": 8, "nine": 9, "ten": 10}
            ok = any(w in q.split() and n == val for w, n in words.items())
        if ok == "done":
            continue
        if not ok:
            thrown.append(f"{code}: \"{item['quote']}\" does not say {val:g}")
            continue
        keep[code] = dict(value=val, source="said", said=item["quote"],
                          note=None if unit_said else "no unit said, read as mm: check")
    return keep, thrown


def understand(text):
    body = {"contents": [{"role": "user", "parts": [{"text": PROMPT.format(cat=_catalogue(), text=text)}]}],
            "generationConfig": {"temperature": 0, "responseMimeType": "application/json"}}
    err = None
    for model in AI_MODELS:
        try:
            req = urllib.request.Request(AI_URL.format(model), json.dumps(body).encode(),
                                         {"Authorization": "Bearer " + _token(), "Content-Type": "application/json"})
            out = json.load(urllib.request.urlopen(req, timeout=60))
            txt = out["candidates"][0]["content"]["parts"][0]["text"]
            ans = json.loads(txt[txt.find("{"): txt.rfind("}") + 1])
            break
        except Exception as e:
            err = e
    else:
        return dict(ok=False, error=f"The AI could not be reached ({err}). Pick a brick by hand below.")
    brick = ans.get("brick")
    if brick not in B.BRICKS or brick in ("coupon", "fittest"):
        return dict(ok=True, brick=None, why=ans.get("why"), wants=ans.get("wants", []))
    vals, thrown = vet(text, brick, ans.get("values"))
    return dict(ok=True, brick=brick, values=vals, thrown=thrown, wants=ans.get("wants", []), why=ans.get("why"))


# ---------------------------------------------------------------- designs
def _plain(values):
    return {k: v["value"] for k, v in values.items() if v.get("value") not in (None, "")}


def missing(brick, values):
    v = _plain(values)
    return [p for p in B.active(brick, v) if p["code"] not in v]


def build_design(d):
    brick, v = d["brick"], _plain(d["values"])
    miss = missing(brick, d["values"])
    if miss:
        return dict(ok=False, ask=[dict(code=p["code"], name=p["name"], ask=p["ask"]) for p in miss])
    act = B.active(brick, v)
    for p in act:
        x = v[p["code"]]
        if p["unit"] in ("mm", "count"):
            if p["lo"] is not None and not (p["lo"] <= float(x) <= p["hi"]):
                return dict(ok=False, broken=[f"{p['name']} {x:g} is outside {p['lo']:g} to {p['hi']:g} {p['unit']}."])
    if p_bad := B.rules(brick, v):
        return dict(ok=False, broken=p_bad)
    # allowances: the brick's default unless the person changed it
    tol = {}
    for p in act:
        t = d["values"][p["code"]].get("tol")
        tol[p["code"]] = float(t) if t not in (None, "") else p["tol"]
    folder = os.path.join(DESIGNS, d["id"]); os.makedirs(folder, exist_ok=True)
    title = d.get("title") or B.BRICKS[brick]["name"]
    when = time.strftime("%Y-%m-%d %H:%M")

    parts = B.build(brick, v)                               # pure design
    rows, extra = B.check(brick, v, parts)
    pr = printer()
    pparts = B.build(brick, v, pr)                           # corrected for this printer
    files = []
    fn = f"{d['id']}-print.stl"
    B.write_stl(pparts, os.path.join(folder, fn)); files.append(dict(file=fn, what="Print file (all parts, drawn for your printer)"))
    tp, tp_msg = B.test_piece(brick, v, pr)
    if tp:
        fn = f"{d['id']}-test-piece.stl"
        B.write_stl(tp, os.path.join(folder, fn)); files.append(dict(file=fn, what="Test piece: print this first. " + tp_msg))
    fn = f"{d['id']}.scad"
    open(os.path.join(folder, fn), "w").write(B.scad(brick, v, tol, title)); files.append(dict(file=fn, what="Text instructions (OpenSCAD, free): your promises at the top, the shape below"))
    svg, codes = D.sheet(brick, v, tol, title, when)
    fn = f"{d['id']}-drawing.svg"
    open(os.path.join(folder, fn), "w").write(svg); files.append(dict(file=fn, what="Engineering drawing"))
    need = {p["code"] for p in act}
    defined = dict(ok=need <= codes, missing=[p["name"] for p in act if p["code"] not in codes], count=len(need & codes), of=len(need))
    # resize test: the whole object at 50% and 150%; fixed promises must not move
    resize = []
    for s in (0.5, 1.5):
        vs = B.scaled(brick, v, s)
        bad = B.rules(brick, vs)
        if bad:
            resize.append(dict(s=s, ok=False, rows=[], broken=bad))
            continue
        r2, _ = B.check(brick, vs, B.build(brick, vs))
        resize.append(dict(s=s, ok=all(r["ok"] for r in r2), rows=r2, broken=[]))
    defs = {p["code"]: p for p in act}
    promises, checks = [], []
    for r in rows:
        if r["code"] == "AXH":
            promises.append(dict(r, tol=0.15, unit="mm", measure="Inside jaws across the wheel's hole (or: the rod slides in and the wheel spins without wobbling).",
                                 why="", source="follows", said=None, note=None, drawn=round(r["want"] + pr["hole_add"], 3) if pr["hole_add"] else None))
            continue
        if r["code"] not in defs:
            checks.append(r)
            continue
        p = defs[r["code"]]
        src = d["values"][r["code"]]
        drawn = None
        if pr["hole_add"] and r["code"] in ("HD", "ID"):
            drawn = round(v[r["code"]] + pr["hole_add"], 3)
        promises.append(dict(r, tol=tol[r["code"]], unit=p["unit"], measure=p["measure"], why=p["why"], source=src.get("source"),
                             said=src.get("said"), note=src.get("note"), drawn=drawn))
    der = [dict(code=c, name=n, formula=f, value=round(val, 3), unit=u) for c, n, f, val, u in B.derived(brick, v)]
    d["result"] = dict(when=when, promises=promises, checks=checks, extra=extra, resize=resize, files=files, printer=pr,
                       mesh=B.mesh_arrays(pparts), derived=der, fits=B.fits(brick, v, tol), defined=defined,
                       svg=svg, all_ok=all(r["ok"] for r in rows))
    d["result"]["mesh"] = B.mesh_arrays(B.assembled(brick, v, pparts))
    save(d)
    return dict(ok=True, design=d)


def save(d):
    folder = os.path.join(DESIGNS, d["id"]); os.makedirs(folder, exist_ok=True)
    json.dump(d, open(os.path.join(folder, "design.json"), "w"), indent=1)


def load(i):
    return json.load(open(os.path.join(DESIGNS, re.sub(r"[^\w-]", "", i), "design.json")))


def listing():
    out = []
    for i in sorted(os.listdir(DESIGNS), reverse=True):
        try:
            d = load(i)
            out.append(dict(id=d["id"], title=d.get("title"), brick=d["brick"],
                            state=("measured" if d.get("real") else "built" if d.get("result") else "promises")))
        except Exception:
            pass
    return out


# ---------------------------------------------------------------- real print measured
def judge(d, readings, scale_used):
    pr = d["result"]["printer"]
    rows, fails = [], []
    for p in d["result"]["promises"]:
        c = p["code"]
        if c not in readings or readings[c] in ("", None) or p["unit"] == "choice":
            continue
        got = float(readings[c]); want = float(p["want"])
        diff = got - want
        ok = abs(diff) <= p["tol"] + 1e-9
        why = ""
        if not ok:
            s = float(scale_used or 1)
            if abs(s - 1) > 0.01 and abs(got - want * s) <= max(p["tol"], 0.01):
                why = (f"It measures {s:.0%} of the promise because the slicer resized the whole file. "
                       + ("This size is fixed and was never allowed to change. " if p["kind"] == "fixed" else "")
                       + "Print at 100%, and change the size here instead, so fixed sizes stay put.")
            elif c in ("HD", "ID") and diff < 0:
                why = ("Still small even with the printer correction: print the test strip again and re-learn." if pr.get("hole_add")
                       else "Holes print smaller than drawn on most printers. Print the test strip (step 4) so the app can draw holes bigger for your printer.")
            elif p["unit"] == "count":
                why = "Wrong number: something broke off or merged. Look at the part."
            else:
                why = f"Off by {diff:+.2f} mm. Measure again exactly like this: {p['measure']}"
            fails.append(p["name"])
        rows.append(dict(code=c, name=p["name"], want=want, got=got, diff=round(diff, 3), tol=p["tol"], ok=ok, why=why))
    sized = [r for r in rows if r["code"] not in ("HD", "ID", "N")]
    note = ""
    if len(sized) >= 2 and all(not r["ok"] for r in sized):
        ratios = [r["got"] / r["want"] for r in sized if r["want"]]
        if max(ratios) - min(ratios) < 0.01:
            note = f"Every size is {sum(ratios) / len(ratios):.1%} of its promise: the printer or slicer is scaling. Fix the slicer scale or print the test strip."
    if not rows:
        verdict = "nothing measured yet"
    elif not fails:
        verdict = "PASS: every promise measured within its allowance."
    else:
        verdict = "FAIL: " + ", ".join(fails)
    d["real"] = dict(when=time.strftime("%Y-%m-%d %H:%M"), rows=rows, verdict=verdict, note=note, scale_used=scale_used)
    save(d)
    return d["real"]


def learn_fit(n):
    """Fit test: n = the first hole (1..5) the peg slides into by hand."""
    n = int(n)
    if not 1 <= n <= len(B.FIT_GAPS):
        raise ValueError("Pick the hole the peg first slides into (1 to 5 dots).")
    pr = printer()
    pr.update(fit_gap=B.FIT_GAPS[n - 1], fit_when=time.strftime("%Y-%m-%d %H:%M"))
    json.dump(pr, open(PRINTER, "w"), indent=1)
    return pr


def learn_printer(readings):
    """Test strip readings: holes 3..8 and the 80 mm length -> hole_add and xy_scale."""
    holes = [(h, float(readings[f"h{int(h)}"])) for h in B.COUPON_HOLES if readings.get(f"h{int(h)}") not in (None, "")]
    if len(holes) < 3 or not readings.get("length"):
        raise ValueError("Please fill in the length and at least three holes.")
    xy = B.COUPON_L / float(readings["length"])
    # the strip is always drawn at true size, so shrink = drawn - measured
    shrink = sum(h - m for h, m in holes) / len(holes)
    pr = printer()
    pr.update(hole_add=round(max(0.0, shrink), 3), xy_scale=round(xy, 4), measured=readings, when=time.strftime("%Y-%m-%d %H:%M"),
              note=f"Holes came out {shrink:.2f} mm smaller on average; length {float(readings['length']):.2f} of 80.")
    json.dump(pr, open(PRINTER, "w"), indent=1)
    return pr


# ---------------------------------------------------------------- web
class H(BaseHTTPRequestHandler):
    def log_message(self, *a):
        pass

    def _send(self, code, body, ctype="application/json"):
        if not isinstance(body, (bytes, bytearray)):
            body = json.dumps(body).encode()
        self.send_response(code)
        self.send_header("Content-Type", ctype)
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        path = urlparse(self.path).path
        try:
            if path == "/":
                return self._send(200, open(os.path.join(STATIC, "index.html"), "rb").read(), "text/html; charset=utf-8")
            if path.startswith("/static/"):
                fn = os.path.join(STATIC, os.path.basename(path))
                return self._send(200, open(fn, "rb").read(), "text/javascript" if fn.endswith(".js") else "text/css")
            if path == "/api/bricks":
                cat = {k: dict(name=b["name"], say=b["say"], can=b["can"], cannot=b["cannot"],
                               params=[{x: p[x] for x in p if x != "when"} for p in b["params"]]) for k, b in B.BRICKS.items()}
                return self._send(200, dict(bricks=cat, printer=printer(), designs=listing()))
            if path.startswith("/drawing/"):
                return self._send(200, load(path.rsplit("/", 1)[1])["result"]["svg"].encode(), "image/svg+xml")
            if path.startswith("/api/design/"):
                return self._send(200, load(path.rsplit("/", 1)[1]))
            if path.startswith("/files/"):
                _, _, i, fn = path.split("/", 3)
                fp = os.path.join(DESIGNS, re.sub(r"[^\w-]", "", i), os.path.basename(fn))
                self.send_response(200)
                data = open(fp, "rb").read()
                self.send_header("Content-Type", "model/stl" if fn.endswith(".stl") else "image/svg+xml" if fn.endswith(".svg") else "text/plain")
                self.send_header("Content-Disposition", f'attachment; filename="{os.path.basename(fn)}"')
                self.send_header("Content-Length", str(len(data)))
                self.end_headers(); self.wfile.write(data); return
            self._send(404, dict(error="not found"))
        except Exception as e:
            self._send(500, dict(error=str(e)))

    def do_POST(self):
        path = urlparse(self.path).path
        try:
            n = int(self.headers.get("Content-Length") or 0)
            q = json.loads(self.rfile.read(n) or b"{}")
            if path == "/api/understand":
                return self._send(200, understand(q.get("text", "")))
            if path == "/api/build":
                d = q["design"]
                if d.get("brick") not in B.BRICKS or d["brick"] in ("coupon", "fittest"):
                    return self._send(200, dict(ok=False, broken=["Pick a brick first."]))
                d["id"] = re.sub(r"[^\w-]", "", d.get("id") or "") or time.strftime("%Y%m%d-%H%M%S-") + uuid.uuid4().hex[:4]
                d.pop("real", None)
                return self._send(200, build_design(d))
            if path == "/api/real":
                d = load(q["id"])
                return self._send(200, dict(ok=True, real=judge(d, q.get("readings", {}), q.get("scale", 1))))
            if path == "/api/coupon":
                d = dict(id="test-strip", title="Printer test strip", brick="coupon", values={})
                folder = os.path.join(DESIGNS, d["id"]); os.makedirs(folder, exist_ok=True)
                pr = printer()
                parts = B.build("coupon", {}, None)    # always drawn true size, so it measures the raw printer
                B.write_stl(parts, os.path.join(folder, "test-strip.stl"))
                got = B.measure("coupon", parts, {})
                return self._send(200, dict(ok=True, file="/files/test-strip/test-strip.stl", model=got["_each_hole"], printer=pr))
            if path == "/api/fittest":
                folder = os.path.join(DESIGNS, "test-strip"); os.makedirs(folder, exist_ok=True)
                parts = B.build("fittest", {}, None)
                B.write_stl(parts, os.path.join(folder, "fit-test.stl"))
                got = B.measure("fittest", parts, {})
                return self._send(200, dict(ok=True, file="/files/test-strip/fit-test.stl", holes=got["_each_hole"], peg=got["_peg"]))
            if path == "/api/fit":
                return self._send(200, dict(ok=True, printer=learn_fit(q.get("n"))))
            if path == "/api/printer":
                if q.get("reset"):
                    if os.path.exists(PRINTER):
                        os.remove(PRINTER)
                    return self._send(200, dict(ok=True, printer=printer()))
                return self._send(200, dict(ok=True, printer=learn_printer(q.get("readings", {}))))
            self._send(404, dict(error="not found"))
        except Exception as e:
            traceback.print_exc()
            self._send(200, dict(ok=False, error=str(e)))


if __name__ == "__main__":
    print(f"Promise Lab on http://localhost:{PORT}")
    ThreadingHTTPServer(("127.0.0.1", PORT), H).serve_forever()
