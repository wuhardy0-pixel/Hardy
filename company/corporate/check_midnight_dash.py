"""Isolated multiplayer checks. No live accounts, rooms or database."""
from flask import Flask
from unittest.mock import patch
from midnight_dash import register, rooms, COURSES

app = Flask(__name__)
register(app, lambda: "Test racer")
client = app.test_client()


def post(op, p=None, status=200, **data):
    if p:
        data.update({k:p[k] for k in ('id','code','token')})
    res = client.post('/api/siren/dash/'+op,json=data)
    assert res.status_code == status, (op, res.status_code, res.json)
    return res.json


with patch('midnight_dash.time.monotonic') as clock:
    for city,(name,limit,z,gates) in enumerate(COURSES):
        clock.return_value = 1000
        host = post('host',city=city,car='noir')
        racers = [host]+[post('join',code=host['code']) for _ in range(3)]
        post('join',code=host['code'],status=409)
        post('tick',dict(host,token='bad'),status=403)
        post('start',host,status=409)
        for p in racers:
            assert post('tick',p)['city']==city
        post('start',racers[1],status=409)
        assert post('start',host)['elapsed']==-4
        post('join',code=host['code'],status=409)
        assert post('tick',host,lap=1,pose=[0,0,0])['players'][0]['gate']==0
        for tick in range(1,56):
            clock.return_value=1004+tick*.1
            for seat,p in enumerate(racers):
                x=(-2,2,-6,6)[seat]
                v=post('tick',p,lap=1,pose=[x,z,3.14])
                assert len(v['patrols'])==4
                unit=v['patrols'][seat]
                assert unit['target']==seat
                if tick<=24: assert unit['z']==z+21
        assert all(u['tags']==1 and u['release']>5.5 for u in v['patrols'])
        assert post('tick',host)['patrols']==v['patrols']
        for k,(x,zz) in enumerate(gates):
            clock.return_value=1010+6*(k+1)
            for i,p in enumerate(racers):
                clock.return_value += .05
                v=post('tick',p,lap=1,pose=[x,zz,0])
                assert next(q for q in v['players'] if q['id']==p['id'])['gate']==k+1
                assert all('token' not in q for q in v['players'])
        assert v['phase']=='results' and v['players'][0]['id']==host['id']
        post('start',host,status=409)
        for p in racers: assert post('tick',p)['phase']=='results'
        again=post('start',host)
        assert again['lap']==2 and all(u['tags']==0 for u in again['patrols'])
        clock.return_value+=6
        post('leave',host)
        v=post('tick',racers[1],lap=1,pose=[0,0,0])
        assert v['host']==racers[1]['id'] and not any(q['gate'] for q in v['players'])
        for p in racers[1:]:
            post('leave',p)
        assert not rooms
        print('PASS', name, len(gates), 'gates, four drivers, countdown, finish, rematch and host migration')
