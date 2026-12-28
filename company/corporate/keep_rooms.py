"""Lantern Keep multiplayer rooms.

2026-12-29 Barbara: "also make lantern keep multiplayer". One player hosts: their browser runs the whole kingdom game.
Friends join with a 4-letter code and each takes over one of the rival kingdoms. The host's browser sends the game
picture (a snapshot) a few times a second; friends fetch it and send their orders (build here, train that…), which the
host's game carries out. Everything is in memory only and a room disappears a couple of minutes after the host leaves.
Names shown to others: the username of a signed-in player (public_name), otherwise "Friend" / "Host" — never emails.
Routes live under /api/saves/keep/ so the site's open-path rules for game saves already cover them.
"""
import gzip, json, re, secrets, threading, time
from flask import request, jsonify

CODE_LETTERS = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"
MAX_ROOMS, MAX_SNAP, MAX_CMDS, SEATS = 60, 900_000, 40, (1, 2)
HOST_GONE, GUEST_GONE = 120, 25   # seconds

ROOMS, _lock = {}, threading.Lock()


def _clean_name(public_name, typed, fallback):
    n = public_name("") or re.sub(r"[^A-Za-z0-9 _'-]", "", str(typed or "")).strip()
    return (n or fallback)[:16]


def _sweep(now):
    for code in [c for c, r in ROOMS.items() if now - r["host_seen"] > HOST_GONE]:
        del ROOMS[code]


def _seats(r, now):
    return [dict(seat=s, name=g["name"], online=now - g["seen"] < GUEST_GONE) for s, g in sorted(r["guests"].items())]


def register(app, public_name, nocache):
    @app.post("/api/saves/keep/room/new")
    def keep_room_new():
        x = request.get_json(silent=True) or {}
        now = time.time()
        with _lock:
            _sweep(now)
            if len(ROOMS) >= MAX_ROOMS:
                return jsonify(error="Too many games are being hosted right now. Try again in a few minutes."), 503
            code = "".join(secrets.choice(CODE_LETTERS) for _ in range(4))
            while code in ROOMS:
                code = "".join(secrets.choice(CODE_LETTERS) for _ in range(4))
            token = secrets.token_urlsafe(16)
            ROOMS[code] = dict(token=token, host=_clean_name(public_name, x.get("name"), "Host"), host_seen=now,
                               snap="", v=0, guests={}, cmds=[], created=now)
        return nocache(jsonify(code=code, token=token, name=ROOMS[code]["host"]))

    @app.post("/api/saves/keep/room/join")
    def keep_room_join():
        x = request.get_json(silent=True) or {}
        code = re.sub(r"[^A-Z0-9]", "", str(x.get("code") or "").upper())[:4]
        now = time.time()
        with _lock:
            _sweep(now)
            r = ROOMS.get(code)
            if not r:
                return jsonify(error="No game with that code. Check the letters with your friend."), 404
            old = str(x.get("token") or "")
            for s, g in r["guests"].items():   # coming back after a reload keeps the same kingdom
                if old and secrets.compare_digest(g["token"], old):
                    g["seen"] = now
                    return nocache(jsonify(seat=s, token=old, name=g["name"], host=r["host"]))
            free = [s for s in SEATS if s not in r["guests"] or now - r["guests"][s]["seen"] > GUEST_GONE]
            if not free:
                return jsonify(error="That game is full (3 kings already)."), 409
            s, token = free[0], secrets.token_urlsafe(16)
            r["guests"][s] = dict(token=token, name=_clean_name(public_name, x.get("name"), "Friend"), seen=now)
            return nocache(jsonify(seat=s, token=token, name=r["guests"][s]["name"], host=r["host"]))

    @app.post("/api/saves/keep/room/host")
    def keep_room_host():
        """The host sends the latest snapshot (gzip, base JSON) and gets the friends' orders back."""
        code = re.sub(r"[^A-Z0-9]", "", str(request.args.get("code") or "").upper())[:4]
        token = str(request.args.get("token") or "")
        body = request.get_data(cache=False) or b""
        if len(body) > MAX_SNAP:
            return jsonify(error="too big"), 413
        try:
            snap = gzip.decompress(body) if request.headers.get("X-Gz") == "1" else body
        except OSError:
            return jsonify(error="bad data"), 400
        if len(snap) > MAX_SNAP * 4:
            return jsonify(error="too big"), 413
        if snap:
            try:
                if not isinstance(json.loads(snap), dict):
                    raise ValueError
            except ValueError:
                return jsonify(error="bad data"), 400
        now = time.time()
        with _lock:
            r = ROOMS.get(code)
            if not r or not secrets.compare_digest(r["token"], token):
                return jsonify(error="This game room has closed."), 404
            r["host_seen"] = now
            if snap:
                r["snap"], r["v"] = snap.decode("utf-8", "replace"), r["v"] + 1
            cmds, r["cmds"] = r["cmds"], []
            return nocache(jsonify(cmds=cmds, seats=_seats(r, now)))

    @app.post("/api/saves/keep/room/guest")
    def keep_room_guest():
        """A friend sends their orders and gets the newest snapshot (if it changed since `v`)."""
        x = request.get_json(silent=True) or {}
        code = re.sub(r"[^A-Z0-9]", "", str(x.get("code") or "").upper())[:4]
        token, since = str(x.get("token") or ""), int(x.get("v") or 0)
        now = time.time()
        with _lock:
            r = ROOMS.get(code)
            if not r:
                return jsonify(error="The host has closed this game.", gone=True), 404
            seat = next((s for s, g in r["guests"].items() if secrets.compare_digest(g["token"], token)), None)
            if seat is None:
                return jsonify(error="You are not in this game any more.", gone=True), 403
            r["guests"][seat]["seen"] = now
            cmds = x.get("cmds") or []
            if isinstance(cmds, list):
                for c in cmds[:MAX_CMDS]:
                    if isinstance(c, dict) and len(str(c)) < 600:
                        r["cmds"].append(dict(seat=seat, c=c))
                r["cmds"] = r["cmds"][-400:]
            out = dict(v=r["v"], seat=seat, seats=_seats(r, now), host=r["host"], host_online=now - r["host_seen"] < 15)
            snap = r["snap"] if r["v"] != since else ""
        resp = jsonify(out) if not snap else app.response_class('{"snap":' + snap + "," + jsonify(out).get_data(as_text=True)[1:], mimetype="application/json")
        return nocache(resp)

    @app.post("/api/saves/keep/room/leave")
    def keep_room_leave():
        x = request.get_json(silent=True) or {}
        code = re.sub(r"[^A-Z0-9]", "", str(x.get("code") or "").upper())[:4]
        token = str(x.get("token") or "")
        with _lock:
            r = ROOMS.get(code)
            if r:
                if secrets.compare_digest(r["token"], token):
                    del ROOMS[code]
                else:
                    for s, g in list(r["guests"].items()):
                        if secrets.compare_digest(g["token"], token):
                            del r["guests"][s]
        return nocache(jsonify(ok=True))
