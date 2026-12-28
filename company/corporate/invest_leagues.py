"""Investment Empire friend leagues.

2026-12-28 Barbara: "multiplayer compete with friends' companies". Each player keeps their own empire;
a friend league (a 4-letter code) shows everyone's company side by side, ranked by net worth.
Only usernames and company numbers are shared with other players, never emails.
Routes live under /api/saves/invest/ so the site's open-path rules for game saves already cover them.
"""
import re, time, secrets
from flask import request, jsonify

LEAGUE_MAX_MEMBERS, LEAGUE_MAX_PER_USER = 20, 10
CODE_LETTERS = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"


def _tables(con):
    con.execute("CREATE TABLE IF NOT EXISTS invest_leagues(code TEXT PRIMARY KEY, name TEXT NOT NULL, owner TEXT NOT NULL, created REAL NOT NULL)")
    con.execute("CREATE TABLE IF NOT EXISTS invest_members(code TEXT NOT NULL, user_key TEXT NOT NULL, joined REAL NOT NULL, PRIMARY KEY(code, user_key))")
    con.execute("CREATE TABLE IF NOT EXISTS invest_scores(user_key TEXT PRIMARY KEY, name TEXT NOT NULL, company TEXT NOT NULL, worth REAL NOT NULL, "
                "buildings INTEGER NOT NULL, toys INTEGER NOT NULL, year INTEGER NOT NULL, updated REAL NOT NULL)")


def _view(con, who):
    out = []
    for lg in con.execute("SELECT l.code, l.name, l.owner FROM invest_leagues l JOIN invest_members m ON m.code=l.code "
                          "WHERE m.user_key=? ORDER BY m.joined", (who,)).fetchall():
        rows = con.execute("SELECT m.user_key, s.name, s.company, s.worth, s.buildings, s.toys, s.year, s.updated FROM invest_members m "
                           "LEFT JOIN invest_scores s ON s.user_key=m.user_key WHERE m.code=? "
                           "ORDER BY COALESCE(s.worth, -1e15) DESC, m.joined", (lg[0],)).fetchall()
        out.append(dict(code=lg[0], name=lg[1], mine=lg[2] == who, members=[
            dict(me=r[0] == who, player=r[1] or "New player", company=r[2] or "Just started", worth=r[3] or 0,
                 buildings=r[4] or 0, toys=r[5] or 0, year=r[6] or 1, updated=r[7] or 0) for r in rows]))
    return out


def _num(v, lo, hi):
    try:
        v = float(v)
    except (TypeError, ValueError):
        return lo
    return lo if v != v else max(lo, min(hi, v))


def register(app, visitor, public_name, db, nocache):
    @app.get("/api/saves/invest/leagues")
    def invest_leagues_get():
        who = visitor()
        if not who: return jsonify(error="Sign in to play with friends."), 401
        con = db()
        try:
            _tables(con); con.commit()
            return nocache(jsonify(leagues=_view(con, who)))
        finally:
            con.close()

    @app.post("/api/saves/invest/leagues")
    def invest_leagues_post():
        who = visitor()
        if not who: return jsonify(error="Sign in to play with friends."), 401
        x = request.get_json(silent=True) or {}
        act, code = str(x.get("action") or ""), str(x.get("code") or "").strip().upper()[:6]
        con = db()
        try:
            _tables(con)
            mine = con.execute("SELECT COUNT(*) FROM invest_members WHERE user_key=?", (who,)).fetchone()[0]
            if act == "create":
                if mine >= LEAGUE_MAX_PER_USER:
                    return jsonify(error=f"You are already in {LEAGUE_MAX_PER_USER} leagues. Leave one first."), 409
                name = re.sub(r"\s+", " ", str(x.get("name") or "")).strip()[:30] or (public_name("Friends") + "’s league")[:30]
                while True:
                    code = "".join(secrets.choice(CODE_LETTERS) for _ in range(4))
                    if not con.execute("SELECT 1 FROM invest_leagues WHERE code=?", (code,)).fetchone(): break
                now = time.time()
                con.execute("INSERT INTO invest_leagues(code, name, owner, created) VALUES(?,?,?,?)", (code, name, who, now))
                con.execute("INSERT INTO invest_members(code, user_key, joined) VALUES(?,?,?)", (code, who, now))
            elif act == "join":
                if not con.execute("SELECT 1 FROM invest_leagues WHERE code=?", (code,)).fetchone():
                    return jsonify(error="No league with that code. Check the letters with your friend."), 404
                if not con.execute("SELECT 1 FROM invest_members WHERE code=? AND user_key=?", (code, who)).fetchone():
                    if mine >= LEAGUE_MAX_PER_USER:
                        return jsonify(error=f"You are already in {LEAGUE_MAX_PER_USER} leagues. Leave one first."), 409
                    if con.execute("SELECT COUNT(*) FROM invest_members WHERE code=?", (code,)).fetchone()[0] >= LEAGUE_MAX_MEMBERS:
                        return jsonify(error=f"That league is full ({LEAGUE_MAX_MEMBERS} players)."), 409
                    con.execute("INSERT INTO invest_members(code, user_key, joined) VALUES(?,?,?)", (code, who, time.time()))
            elif act == "leave":
                con.execute("DELETE FROM invest_members WHERE code=? AND user_key=?", (code, who))
                if not con.execute("SELECT 1 FROM invest_members WHERE code=?", (code,)).fetchone():
                    con.execute("DELETE FROM invest_leagues WHERE code=?", (code,))
            else:
                return jsonify(error="Unknown action."), 400
            con.commit()
            return nocache(jsonify(ok=True, code=code, leagues=_view(con, who)))
        finally:
            con.close()

    @app.post("/api/saves/invest/score")
    def invest_score_post():
        who = visitor()
        if not who: return jsonify(error="Sign in to play with friends."), 401
        x = request.get_json(silent=True) or {}
        company = re.sub(r"\s+", " ", str(x.get("company") or "")).strip()[:40] or "My company"
        con = db()
        try:
            _tables(con)
            con.execute("INSERT INTO invest_scores(user_key, name, company, worth, buildings, toys, year, updated) VALUES(?,?,?,?,?,?,?,?) "
                        "ON CONFLICT(user_key) DO UPDATE SET name=excluded.name, company=excluded.company, worth=excluded.worth, "
                        "buildings=excluded.buildings, toys=excluded.toys, year=excluded.year, updated=excluded.updated",
                        (who, public_name("Player")[:20], company, _num(x.get("worth"), -1e12, 1e13),
                         int(_num(x.get("buildings"), 0, 10000)), int(_num(x.get("toys"), 0, 100)),
                         int(_num(x.get("year"), 1, 1000)), time.time()))
            con.commit()
            return jsonify(ok=True)
        finally:
            con.close()
