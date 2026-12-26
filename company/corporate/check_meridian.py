from flask import Flask
from meridian import meridian
app = Flask(__name__)
app.register_blueprint(meridian)
from meridian import rooms
c=app.test_client()
def req(path,**data):
 res=c.post('/api/siren/meridian/'+path,json=data)
 assert res.status_code==200,res.data
 return res.json
j=req('host',mode='train')
code=j['code']
members=[j]+[req('join',code=code) for _ in range(3)]
def tick(i,op=None,v=None,pos=None,**more):
 p=members[i]
 p['seq']+=1
 return req('sync',code=code,secret=p['secret'],seq=p['seq'],pos=pos,op=op,v=v,**more)
assert c.post('/api/siren/meridian/join',json={'code':code}).status_code==409
assert c.post('/api/siren/meridian/sync',json={'code':code,'secret':'wrong'}).status_code==403
pts=[[0,-1.8,-2,0,1],[1,1.8,-2,0,1],[1,-1.8,1,0,1],[2,-1.8,-2,0,1]]
assert tick(0,'read',1,pts[1])['notice']
for n,pos in enumerate(pts):
 assert list(tick(n,'read',n,pos)['view']['docs'])==[str(n)]
for n in range(4):tick(n,'publish',n)
assert len(tick(2)['view']['docs'])==4
tick(3,'chat','test');tick(0,'note','A');tick(1,'link',[0,1]);tick(2,'pin',[0,13,41])
tick(0,'mic',True);tick(2,'mic',True);frame='A'*8534+'==';tick(0,frame=frame)
assert not tick(3)['frames']
reply=tick(2)
assert reply['frames']==[[0,frame]]
v=reply['view']
assert v['chat']==[[3,'test']] and v['note']==[[0,'A']] and v['pins'][0]==[13,41] and v['links']==[[0,1]]
rooms[code]['crew'][2]['seen']-=24
assert 2 not in tick(1)['view']['owners']
assert tick(2)['view']['owners']==[0,1,2,3]
vault=[2,1.9,-2,0,1]
assert tick(0,'solve','zz',vault)['notice']
tick(0,'solve','star',vault);tick(3,'solve','arc',vault);tick(1,'take',None,vault)
for i in range(4):v=tick(i,'vote','Evelyn' if i%2==0 else 'Tomas')['view']
assert v['phase']=='road' and v['choice']=='Evelyn'
tick(1,pos=[-1,400,324,0,1]);tick(3,'repair',1,[-1,402,325,0,0]);assert tick(1)['view']['crew'][1]['aid']==1
for i,(x,z) in enumerate(j['gates']):
 v=tick(i,'gate',i,[-1,x,z,0,0])['view']
 assert v['gate']==i+1
assert all(tick(i)['view']['phase']=='done' for i in range(4))
print('PASS 4 players, capacity, auth, split clues, reconnect, chat, pins, links, opt-in audio, ballots, repairs, gates')

# Keep all four independent seats from the train through the council.
pairs = ['ARC OPEN','312 ALT','21 SOL','ROSE CROSS','EAR SEVEN',
         'DEAD ALIVE','NOON CROSS','VENN TWO','60 FIVE','2160 AGREE']
for chapter, pair in enumerate(pairs, 3):
    assert tick(2,'next')['notice']
    tick(0,'next')
    for seat in range(4):
        snapshot = tick(seat)['view']
        assert snapshot['chapter']==chapter and snapshot['phase']=='train'
        assert not snapshot['docs'] and not snapshot['locks'] and not snapshot['shared']
        assert str(chapter-1) in snapshot['history']
        assert snapshot['note']==[[0,'A']]
    for seat, pos in enumerate(pts):
        private = tick(seat,'read',seat,pos)['view']['docs']
        assert len(private)==1 and str(seat) in private
    for seat in range(4):
        tick(seat,'publish',seat)
    assert tick(1,'solve','wrong',vault)['notice']
    for index, answer in enumerate(pair.split()):
        assert len(tick(index,'solve',answer,vault)['view']['locks'])==index+1
    assert tick(3,'take',None,vault)['view']['phase']=='vote'
    for seat in range(4):
        result=tick(seat,'vote','Tomas')
    assert result['view']['choice']=='Tomas'
    assert result['view']['phase']=='road'
    assert tick(0,'gate',0,[-1,999,999,0,0])['view']['gate']==0
    for seat,(x,z) in enumerate(result['gates']):
        assert tick(seat,'gate',seat,[-1,x,z,0,0])['view']['gate']==seat+1
    assert all(tick(i)['view']['phase']=='done' for i in range(4))
assert len(tick(3)['view']['history'])==11
print('PASS 4 investigators from Northstar through Geneva, all 20 new locks, 10 relay routes, journals and ballots')

j=req('host',chapter=1)
code=j['code']
members=[j]+[req('join',code=code) for _ in range(3)]
for seat in range(3):
    assert tick(seat,'m_clue',seat)['view']['mclues']==list(range(seat+1))
assert tick(3,'m_link')['view']['mlinked']
assert tick(0,'m_solve','012')['view']['msolved']
assert tick(1,'m_take')['view']['phase']=='vote'
for seat in range(4):
    result=tick(seat,'vote','Inez')
assert result['view']['phase']=='road'
for seat,(x,z) in enumerate(result['gates']):
    assert tick(seat,'gate',seat,[-1,x,z,0,1])['view']['gate']==seat
    assert tick(seat,'gate',seat,[-1,x,z,0,0])['view']['gate']==seat+1
assert tick(0)['view']['phase']=='done'
print('PASS shared museum clues, vote and Paris relay')
