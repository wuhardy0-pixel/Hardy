"""Private Northstar rooms. No account data, no interaction with race rooms."""
import re
import math
import secrets
import threading
import time

from flask import Blueprint, jsonify, request

meridian = Blueprint("meridian", __name__)
rooms = {}
lock = threading.Lock()
roles = ["Historian", "Analyst", "Scout", "Engineer"]
# 2026-12-25 (Barbara: "midnight museum add names"): the server sets this to give each crew member their
# hardywu.com username (never a real name) — the only account detail used here.
name_for = lambda: ""
# Consecutive junctions on the chapter district graph, rounded to metres.
CITY_GATES = {
    1: [[115,0],[213,3],[186,103],[103,186]],  # Paris
    2: [[-111,0],[-192,-13],[-307,-11],[-301,92]],  # London
    3: [[111,0],[238,-7],[348,-6],[467,-5]],  # Florence
    4: [[-111,0],[-213,9],[-243,107],[-266,214]],  # Venice
    5: [[101,33],[203,32],[142,153],[37,224]],  # Rome
    6: [[-111,0],[-251,9],[-240,109],[-199,214]],  # Cairo
    7: [[111,0],[208,21],[270,133],[305,233]],  # Istanbul
    8: [[-129,0],[-239,-3],[-219,85],[-172,147]],  # Vienna
    9: [[111,0],[277,-8],[258,96],[111,107]],  # Prague
    10: [[-111,0],[-175,2],[-265,-1],[-181,109]],  # Tokyo
    11: [[111,0],[195,17],[184,138],[195,242]],  # Athens
    12: [[-111,0],[-257,11],[-243,108],[-97,204]],  # Geneva
}
papers = [
    "HISTORY  /  In 1610 Galileo observed Io, Europa, Ganymede and Callisto around Jupiter. Count these satellites, not all those known today.",
    "CIPHER  /  The letters WXEV were shifted FORWARD through the alphabet by the number of satellites on the 1610 plate. Reverse that shift. Wrap A back to Z.",
    "COMPASS  /  The museum ticket records the sequence of beacons. Sun 1871, Moon 1874, Star 1889. Read the dispatch from earliest to latest.",
    "DISPATCH  /  Take the initial of the first word after each emblem.\nSTAR — Cold lamps burn.\nSUN — Ash keeps time.\nMOON — Rails carry echoes."
]
# Car and interaction positions are shared with the 3D interior.
stations = [(0, -2.3, -2), (1, 2.3, -2), (1, -2.3, 1), (2, -2.3, -2)]


# Each episode owns two linked deductions. Answers stay on the server.
episodes = {
 3: (("ARC","OPEN"), [
    "Printer’s proof • Three cut letters, C, A and R. Arrange them into the shape of a bow. This was the final word inside the Northstar shutter.",
    "Paper Court • The shape begins with A. The stone above the doorway traces it. Enter the three-letter word to release the mirror.",
    "Folio 1478 • The painter wrote NEPO on the back of the glass. The first letter seen in the reflection is O.",
    "Conservator’s note • Reflect the folio from right to left. Give the four-letter command that goes with the eye of Arcanum."]),
 4: (("312","ALT"), [
    "Lagoon tiles • 1 runs from a triangle to a circle. 2 runs from the circle to open sea. 3 connects the pier to the triangle.",
    "Pilots’ rule • Begin at the pier and follow matching ends to open sea. Enter the three tile numbers in travel order without spaces.",
    "The tile backs • 1 carries L. 2 carries T. 3 carries A.",
    "Wheelwright • Use the same journey you just plotted. Read one letter from each tile in route order to name the high passage."]),
 5: (("21","SOL"), [
    "Bronze spiral • Five concentric wheels carry 2, 3, 5, 8 and 13 teeth.",
    "Casting mold • Add the last two rings to make the next. Enter the number of teeth on the missing sixth wheel.",
    "Ledger • 19 Venn, 20 Reed, 21 Sol, 22 Cross. There is a burned signature beside one of these entries.",
    "The mold number is the ledger row. Enter its family name. Inez once gave this name to a child she hid aboard Northstar."]),
 6: (("ROSE","CROSS"), [
    "Invented guild signs • Reed R, boat O, eye S, sun E. This is a family shorthand, not Egyptian hieroglyphic writing.",
    "Stamp impression • Read reed, boat, eye, sun in that order. What flower seals the letter?",
    "Adoption register • Reed uses a lily. Cross uses a rose. Venn uses a thorn. Sol uses an iris.",
    "The flower on the stamp belongs to the family of two siblings, not their aunt. Enter the corresponding surname."]),
 7: (("EAR","SEVEN"), [
    "Ferry ledger • Line 1 red ASH. Line 2 EAST wind. Line 3 low blue RAIL.",
    "Rose pinholes • 2.1, 1.2, 3.3. First digit gives the line, second gives the word. Write the three initials in order.",
    "Voice register • Cantor always speaks. Glass always looks. Seven always listens. Noon always commands.",
    "Match the body part you found to the corresponding action. Which alias left a warning inside the copper horn?"]),
 8: (("DEAD","ALIVE"), [
    "The printed score • Use the rehearsal key. Lines from bottom up are E G B D F. Spaces from bottom up are F A C E.",
    "Read these notes • fourth line, first line, second space, fourth line. Enter their letter names in order.",
    "The cylinder taps a contradiction • .- / .-.. / .. / ...- / .",
    "Operator card • A .-   L .-..   I ..   V ...-   E .   D -..   S ...   T -   Each slash starts a letter. What is Theo’s real condition?"]),
 9: (("NOON","CROSS"), [
    "The four clocks • Dawn at 06, noon at 12, dusk at 18, midnight at 00. The bell rings twice as many hours after midnight as the dawn bell.",
    "Enter the four-letter alias that matches the bell. The dial is a mirror. Its name is the same read backwards.",
    "Access log • Venn used a circle, Reed used a triangle, Sol used a star, Cross used a double knot.",
    "The 00:39 outbound copy carries a double knot. Enter the surname of the courier. A copied seal alone is not proof of intent."]),
 10: (("VENN","TWO"), [
    "A negative of the chair’s seal • The chair uses an unbroken circle and signs at the hour found on the Prague dial.",
    "Register • Venn, circle at noon. Reed, triangle at dusk. Cross, double knot at dawn. Which family controls both chairs?",
    "Negative 02 • The two signatures match exactly. The knots face opposite ways. One was printed in reverse.",
    "Count the distinct offices held by one person. Meridian chair. Eclipse director. Enter the number as a word."]),
 11: (("60","FIVE"), [
    "Witness drum • Three pointers begin together. They complete a turn every 4, 6 and 10 beats respectively.",
    "Enter the smallest positive beat when all three point up again. Count whole turns only.",
    "Voice cylinders • Arcanum, Cipher, Meridian, Vanguard, Axiom, Meridian. The last groove repeats the third, down to the cough.",
    "Count distinct houses, not signatures. Give the number as an English word."]),
 12: (("2160","AGREE"), [
    "Restoration copy • Rome’s sixth ring follows 2, 3, 5, 8, 13 by addition. Athens’ drum repeats on the first common beat of 4, 6 and 10.",
    "Mount the Rome setting before the Athens setting. Type both two-digit answers together without spaces.",
    "Bindings in order • TWO / VOICES / KEEP / FIVE / TRACKS / APART / UNTIL / ALL / FIVE / HOUSES / MUST / …",
    "The clasp bears five letters. Arrange E G A E R into the verb that completes the sentence. A vote is not enough. Every house must consent."])
}


def route_for(chapter):
    return CITY_GATES[chapter]


def record_case(r):
    r["history"][str(r["chapter"])] = [r["choice"],r["photo"]]
    r["phase"]="done"


def close_to(p, station):
    car, x, z = station
    return p["car"] == car and math.hypot(p["x"]-x, p["z"]-z) < 2.65


def discard_stale():
    # Drop abandoned audio queues promptly even when the last tab closes.
    while True:
        time.sleep(3)
        now = time.monotonic()
        with lock:
            for code, room in list(rooms.items()):
                if now-room["seen"] > 7200:
                    del rooms[code]
                    continue
                for participant in room["crew"]:
                    if now-participant["seen"] > 3:
                        participant["frames"].clear()


def active(r, now):
    return [p for p in r["crew"] if now - p["seen"] < 22]


def owner(r, n, now):
    online = active(r, now)
    return next((p for p in online if p["id"] == n), online[n % len(online)])


def act(r, p, a, now):
    op, value = a.get("op"), a.get("v")
    if not op:
        return ""
    i = p["id"]
    if op == "next" and r["phase"]=="done" and r["chapter"]<12:
        if active(r, now)[0]["id"] != i:
            return "The first connected investigator can continue."
        r.update(chapter=r["chapter"]+1,phase="train",locks=[],shared=[],gate=0,
                 photo=False,links=[],pins=[[3,6],[52,6],[3,58],[52,58]],choice="")
        for member in r["crew"]:
            member.update(hand=[],vote="",car=0,x=0,z=3,foot=True)
    elif op in ("chat", "note") and isinstance(value, str) and value.strip():
        r[op].append([i, value.strip()[:280]])
        r[op] = r[op][-40:]
    elif op == "mic":
        p["mic"] = value is True
        p["frames"].clear()
    elif op == "pin" and isinstance(value, list) and len(value) == 3 and all(type(n) is int for n in value):
        n, x, y = value
        if n in r["shared"]:
            r["pins"][n] = [min(78,max(0,x)),min(80,max(0,y))]
    elif op == "link" and isinstance(value, list) and len(value)==2 and all(n in r["shared"] for n in value) and value[0]!=value[1]:
        pair = sorted(value)
        if pair in r["links"]:
            r["links"].remove(pair)
        else:
            r["links"].append(pair)
    elif op == "gate" and r["phase"] == "road" and value == r["gate"]:
        x, z = route_for(r["chapter"])[r["gate"]]
        if not p["foot"] and p["car"] == -1 and math.hypot(p["x"]-x, p["z"]-z) < 12:
            r["gate"] += 1
            if r["gate"] == len(route_for(r["chapter"])):
                record_case(r)
    elif op == "repair" and r["phase"] == "road" and type(value) is int and 0 <= value < len(r["crew"]):
        target = r["crew"][value]
        if target["foot"] and target["car"] == -1 and p["car"] == -1 and math.hypot(p["x"]-target["x"], p["z"]-target["z"]) < 16:
            target["aid"] += 1
        else:
            return "Meet within 16 m of a teammate on foot."
    elif r["phase"] == "train" and r["chapter"] == 1:
        # 2026-12-19 Midnight Museum co-op: anything one investigator finds counts for everyone.
        if op == "m_clue" and type(value) is int and 0 <= value < 3 and value not in r["mclues"]:
            r["mclues"].append(value)
        elif op == "m_link" and len(r["mclues"]) == 3:
            r["mlinked"] = True
        elif op == "m_solve" and r["mlinked"] and value == "012":
            r["msolved"] = True
        elif op == "m_take" and r["msolved"]:
            r["phase"] = "vote"
    elif r["phase"] == "train":
        if op == "read" and type(value) is int and 0 <= value < 4 and close_to(p, stations[value]):
            if value not in r["shared"] and owner(r, value, now) != p:
                return "Assigned to "+roles[owner(r,value,now)["id"]]+". Ask them to share."
            if value not in p["hand"]:
                p["hand"].append(value)
        elif op == "publish" and value in p["hand"]:
            if value not in r["shared"]:
                r["shared"].append(value)
        elif op == "photo" and close_to(p, (0,2.3,2)):
            r["photo"] = True
        elif op == "solve" and isinstance(value, str) and close_to(p, (2,2.3,-2)):
            n = len(r["locks"])
            if n >= 2:
                return ""
            if not all(j in r["shared"] for j in (2*n,2*n+1)):
                return "Publish both matching field reports first."
            if value.strip().upper() != episodes.get(r["chapter"],(("STAR","ARC"),papers))[0][n]:
                return "No match. Check the direction or the order."
            r["locks"].append(i)
        elif op == "take" and len(r["locks"]) == 2 and close_to(p,(2,2.3,-2)):
            r["phase"] = "vote"
        else:
            return "Move closer to the exhibit."
    elif r["phase"] == "vote" and op == "vote" and value in (("Inez","Seven") if r["chapter"] == 1 else ("Evelyn","Tomas")):
        p["vote"] = value
    return ""


@meridian.post("/api/siren/meridian/<op>")
def room_request(op):
    if not request.content_length or request.content_length > 18000:
        return jsonify(error="Invalid packet"), 400
    a = request.get_json(silent=True)
    if not isinstance(a,dict):
        return jsonify(error="Invalid packet"),400
    with lock:
        now = time.monotonic()
        if op == "host":
            if not getattr(room_request, "cleaner", False):
                threading.Thread(target=discard_stale, daemon=True, name="northstar-expiry").start()
                room_request.cleaner = True
            if len(rooms) >= 96:
                return jsonify(error="Rooms busy. Try later."),429
            code = secrets.token_hex(5).upper()
            chapter=a.get("chapter",2)
            if type(chapter) is not int or not 1<=chapter<=12:
                return jsonify(error="Unknown chapter."),400
            old=a.get("history")
            history={}
            if isinstance(old,dict):
                for num in range(2,chapter):
                    row=old.get(str(num))
                    if isinstance(row,list) and len(row)==2 and row[0] in ("Evelyn","Tomas"):
                        history[str(num)]=[row[0],row[1] is True]
            rooms[code] = dict(chapter=chapter,history=history,crew=[],phase="train",locks=[],shared=[],chat=[],note=[],gate=0,
                               photo=False,links=[],pins=[[3,6],[52,6],[3,58],[52,58]],choice="",seen=now,
                               mclues=[],mlinked=False,msolved=False)
        else:
            code = str(a.get("code","")).strip().upper()
        r = rooms.get(code)
        if not r:
            return jsonify(error="Room expired or invite mistyped."),404
        if op in ("host","join"):
            if len(r["crew"]) >= 4 or r["phase"] != "train":
                return jsonify(error="Full room or train departed. Reconnect with your original tab."),409
            p = dict(id=len(r["crew"]),name=re.sub(r"[<>&\"'\x00-\x1f]","",str(name_for() or ""))[:16],secret=secrets.token_hex(24),seen=now,frames=[],hand=[],vote="",
                     x=0,z=3,h=0,car=0,foot=True,mic=False,aid=0,seq=0)
            r["crew"].append(p)
        elif op == "sync":
            p = next((q for q in r["crew"] if q["secret"]==a.get("secret")),None)
            if not p:
                return jsonify(error="Rejoin using the invitation."),403
        else:
            return jsonify(error="Unknown action"),400
        if now-p["seen"]>22 or a.get("resume") is True:
            p["mic"]=False
            p["frames"].clear()
        p["seen"]=r["seen"]=now
        pos=a.get("pos")
        if isinstance(pos,list) and len(pos)==5 and all(type(n) in (float,int) and -2000<n<2000 for n in pos) and pos[0] in (-1,0,1,2):
            p["car"],p["x"],p["z"],p["h"],p["foot"]=*pos[:4],bool(pos[4])
        error=""
        if op=="sync" and type(a.get("seq")) is int and a["seq"]>p["seq"]:
            p["seq"]=a["seq"]
            error=act(r,p,a,now)
        online=active(r,now)
        if r["phase"]=="vote" and all(q["vote"] for q in online):
            a_opt,b_opt=("Inez","Seven") if r["chapter"]==1 else ("Evelyn","Tomas")
            count=sum(q["vote"]==b_opt for q in online)
            r["choice"]=online[0]["vote"] if count*2==len(online) else (b_opt if count*2>len(online) else a_opt)
            r["phase"]="road"
        frame = a.get("frame")
        if p["mic"] and isinstance(frame,str) and len(frame)==8536 and re.fullmatch(r"[A-Za-z0-9+/]{8534}==",frame):
            for listener in online:
                if listener is not p and listener["mic"]:
                    listener["frames"] = (listener["frames"]+[[p["id"],frame]])[-6:]
        view={k:v for k,v in r.items() if k not in ("crew","seen")}
        view["crew"]=[{k:v for k,v in q.items() if k not in ("secret","frames","seen","hand","seq")} for q in online]
        view["names"]=[q.get("name","") for q in r["crew"]]
        view["owners"]=[owner(r,n,now)["id"] for n in range(4)]
        view["docs"]={str(n):episodes.get(r["chapter"],(None,papers))[1][n] for n in set(p["hand"]+r["shared"])}
        frames,p["frames"]=p["frames"],[]
        return jsonify(code=code,secret=p["secret"],seat=p["id"],seq=p["seq"],view=view,
                       gates=route_for(r["chapter"]),frames=frames,notice=error)
