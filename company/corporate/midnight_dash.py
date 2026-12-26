"""Private, in-memory Midnight Dash races. Times and progress belong to the room."""
import math
import secrets
import threading
import time

from flask import Blueprint, jsonify, request

dash = Blueprint("midnight_dash", __name__)
rooms = {}
lock = threading.Lock()
# Generated from city-drive.js layout and dashCourse. Metres, seconds, launch Z.
COURSES = [
    ['Paris', 81, 115, [[0, 0], [102.991, 186.445], [99.593, 57.5], [212.98, 2.897], [107.825, -183.692], [57.5, -99.593]]],
    ['London', 81, 107, [[0, 0], [-192.24, -12.554], [-111, -107], [-14.94, -214], [202.849, -214], [189.215, -319.072]]],
    ['Florence', 85, 107, [[0, 0], [-198.294, -2.081], [-111, -107], [8.841, -214], [-217.24, -214], [-235.058, -323.616]]],
    ['Venice', 80, 107, [[0, 0], [-212.777, 9.33], [-309.897, -107], [-321.329, -2.019], [-474.983, 107], [-361.975, 107]]],
    ['Rome', 72, 115, [[0, 0], [142.273, 152.615], [-93.968, 180.229], [-112.375, 36.513], [-69.657, 95.875]]],
    ['Cairo', 88, 107, [[0, 0], [-251.311, 8.991], [-371.032, -96.39], [-440.888, -193.234], [-220.6, -204.482], [-304.441, -303.426]]],
    ['Istanbul', 84, 107, [[0, 0], [-233.657, -8.674], [-294.019, 109.371], [-356.675, 225.543], [-142.851, 195.995], [-127.251, 303.638]]],
    ['Vienna', 84, 115, [[0, 0], [87.107, 198.293], [7.917, 310.92], [172.339, 378.951], [252.315, 214.404], [171.435, 148.12]]],
    ['Prague', 83, 107, [[0, 0], [-181.745, -6.538], [-111, -107], [7.012, -214], [-224.811, -214], [-338.908, -214]]],
    ['Tokyo', 78, 107, [[0, 0], [-174.615, 1.752], [-262.626, -109.01], [-350.566, -214], [-172.444, -214], [-177.911, -321]]],
    ['Athens', 92, 107, [[0, 0], [-242.667, -7.335], [-330.902, -113.89], [-417.391, -214.902], [-182.539, -219.856], [-305.65, -339.268]]],
    ['Geneva', 89, 107, [[0, 0], [-256.74, 10.74], [-353.975, -88.161], [-436.525, -196.987], [-209.561, -197.991], [-189.699, -318.291]]],
]
LANES = (-2, 2, -6, 6)


def start_patrol(p):
    # Follow a short history of actual positions so the unit can turn through
    # junctions, tunnels and bridges without cutting straight through buildings.
    p['patrol'] = dict(x=p['x'], z=p['z']+21, h=math.pi, tags=0, release=0)
    p['pursuit'] = dict(path=[(p['x'],p['z'])], time=0, speed=0, contact=0)


def chase(p, elapsed):
    car, ai = p['patrol'], p['pursuit']
    path = ai['path']
    x,z = p['x'],p['z']
    if not path or math.hypot(path[-1][0]-x,path[-1][1]-z)>1.4:
        path.append((x,z))
    if len(path)>160:
        del path[:-160]
    dt = max(0, min(.45, elapsed-ai['time']))
    ai['time'] = elapsed
    if elapsed<2.5 or elapsed<car['release']:
        return
    gap = math.hypot(x-car['x'],z-car['z'])
    # Faster pursuit at later gates. A nitro sprint can still open a gap.
    target = min(47, 20 + p['gate']*2.3 + max(0,gap-26)*.24)
    ai['speed'] = min(target, ai['speed']+dt*12)
    remaining = dt*ai['speed']
    # At most one iteration per path point. Stop on partial moves even when
    # floating point rounding leaves a tiny positive gap at bumper distance.
    for _ in range(len(path)):
        if remaining<.001:
            break
        dx,dz=path[0][0]-car['x'],path[0][1]-car['z']
        distance=math.hypot(dx,dz)
        if distance<.05:
            path.pop(0)
            continue
        # Hold a bumper's length when the target stops.
        travel=min(remaining,distance,max(0,gap-3.7))
        if travel<.001:
            break
        car['x']+=dx*travel/distance
        car['z']+=dz*travel/distance
        car['h']=math.atan2(dx,dz)
        remaining-=travel
        gap=math.hypot(x-car['x'],z-car['z'])
        if travel<distance:
            break
        path.pop(0)
    ai['contact'] = ai['contact']+dt if gap<6.5 else 0
    if ai['contact']>=.55:
        car['tags']+=1
        car['release']=elapsed+4.5
        ai.update(contact=0,speed=0)


def register(app, username):
    @dash.post('/api/siren/dash/<op>')
    def race(op):
        data = request.get_json(silent=True)
        if not isinstance(data, dict):
            return jsonify(error='Invalid race request.'), 400
        name = username() if op in ('host','join') else ''
        with lock:
            return update(op, data, name, time.monotonic())
    app.register_blueprint(dash)


def update(op, data, name, now):
    for code, room in list(rooms.items()):
        if all(now-p['seen'] > 60 for p in room['players'].values()):
            del rooms[code]
    code = str(data.get('code','')).upper().strip()
    if op == 'host':
        city = data.get('city')
        if type(city) is not int or not 0 <= city < len(COURSES):
            return jsonify(error='Choose a city.'), 400
        if len(rooms) >= 120:
            return jsonify(error='Rooms busy. Try again shortly.'), 429
        while True:
            code = ''.join(secrets.choice('ABCDEFGHJKMNPQRSTUVWXYZ23456789') for _ in range(6))
            if code not in rooms:
                break
        rooms[code] = dict(city=city, phase='lobby', players={}, start=0, lap=0, host=0)
    room = rooms.get(code)
    if not room:
        return jsonify(error='Room expired or code incorrect.'), 404
    players = room['players']
    for i in list(players):
        if now-players[i]['seen'] > 30:
            del players[i]
    if not players and op != 'host':
        del rooms[code]
        return jsonify(error='Room closed.'), 404
    if players and room['host'] not in players:
        room['host'] = next(iter(players))
    _, limit, z, gates = COURSES[room['city']]
    if op in ('host','join'):
        if room['phase'] != 'lobby' or len(players) >= 4:
            return jsonify(error='Race started or room full.'), 409
        seat = next(i for i in range(4) if i not in players)
        players[seat] = dict(id=seat, car=str(data.get('car','noir'))[:20], token=secrets.token_urlsafe(20), seen=now,
                             name=(name or 'Driver '+str(seat+1))[:16], ready=False,
                             gate=0, finish=None, x=LANES[seat], z=z, h=math.pi)
    else:
        seat = data.get('id')
        if type(seat) is not int or seat not in players or players[seat]['token'] != data.get('token'):
            return jsonify(error='Seat expired. Join again.'), 403
    me = players[seat]
    me['seen'] = now
    if op == 'leave':
        del players[seat]
        if not players:
            del rooms[code]
        elif seat == room['host']:
            room['host'] = next(iter(players))
        return jsonify(ok=True)
    if op == 'tick':
        me['ready'] = True
    if op == 'start':
        if seat != room['host'] or room['phase'] == 'race':
            return jsonify(error='Only the host can start between races.'), 409
        if len(players)<2 or not all(p['ready'] and now-p['seen']<8 for p in players.values()):
            return jsonify(error='Wait for at least two connected racers.'), 409
        if room['phase']=='results' and not all(p.get('result')==room['lap'] for p in players.values()):
            return jsonify(error='Waiting for the other racers to see results.'), 409
        room.update(phase='race', start=now+4, lap=room['lap']+1)
        for i,p in players.items():
            p.update(gate=0, finish=None, x=LANES[i], z=z, h=math.pi, last=0)
            start_patrol(p)
    elapsed = now-room['start']
    if room['phase']=='race':
        if op=='tick' and data.get('lap')==room['lap'] and 0<=elapsed<=limit and me['finish'] is None:
            pose = data.get('pose')
            if isinstance(pose,list) and len(pose)==3 and all(type(n) in (float,int) and -2000<n<2000 for n in pose):
                x,zz,h = pose
                # Allow for packet jitter but reject jumps between distant junctions.
                if math.hypot(x-me['x'],zz-me['z']) <= 14+115*(elapsed-me['last']):
                    me.update(x=x,z=zz,h=h,last=elapsed)
                    chase(me,elapsed)
                    gx,gz = gates[me['gate']]
                    if math.hypot(x-gx,zz-gz)<10:
                        me['gate'] += 1
                        if me['gate']==len(gates):
                            me['finish'] = round(elapsed,3)
        if elapsed>=limit or all(p['finish'] is not None for p in players.values()):
            room['phase']='results'
    if room['phase']=='results':
        me['result']=room['lap']
    def rank(p):
        if p['finish'] is not None:
            return (-len(gates),p['finish'])
        gx,gz = gates[p['gate']]
        return (-p['gate'],math.hypot(p['x']-gx,p['z']-gz))
    fields = ('id','name','car','ready','gate','finish','x','z','h')
    standings = [{k:p[k] for k in fields} for p in sorted(players.values(),key=rank)]
    if room['phase']=='results':
        # Keep the podium intact when someone leaves the room after the finish.
        if room.get('podium_lap')!=room['lap']:
            room.update(podium_lap=room['lap'],podium=standings)
        standings = room['podium']
    patrols = [dict(p['patrol'],target=p['id']) for p in players.values()
               if room['phase']=='race' and p['finish'] is None]
    return jsonify(patrols=patrols,count=len(players),code=code,id=seat,token=me['token'],city=room['city'],phase=room['phase'],
                   host=room['host'],lap=room['lap'],elapsed=elapsed if room['lap'] else 0,limit=limit,
                   players=standings)
