"""Build Football Sim scan rigs and stride tracks. Run from game/ with the
source directory as argv[1]. See models/LICENSE-match.txt for inputs.
Requires numpy and c3d 0.6.0. Place LeePerrySmith.glb and 09_01.c3d
from the sources in the credits file in the source directory.
"""
import json, struct, sys
from pathlib import Path
import numpy as np
import c3d
source = Path(sys.argv[1])

def load(path):
    with open(path,'rb') as f:
        f.seek(12)
        info=json.loads(f.read(struct.unpack('<II',f.read(8))[0]))
        f.read(8)
        return info, f.read()

def read(doc, data, index):
    a=doc['accessors'][index]
    v=doc['bufferViews'][a['bufferView']]
    dtype={5121:'u1',5123:'<u2',5125:'<u4',5126:'<f4'}[a['componentType']]
    return np.frombuffer(data,dtype,offset=v.get('byteOffset',0),count=v['byteLength']//np.dtype(dtype).itemsize).reshape(a['count'],-1)

scan,raw=load(source/'LeePerrySmith.glb')
face=read(scan,raw,1)
uv=read(scan,raw,3)
tri=read(scan,raw,0).reshape(-1,3)
for name,width,depth,chin in [('striker',.047,.046,.002),('pivot',.049,.044,-.002),('winger',.048,.045,.001)]:
    doc,buf=load('models/'+name+'.glb')
    pos=read(doc,buf,1).copy()
    body=read(doc,buf,6).reshape(-1,3)
    body=body[pos[body,1].max(axis=1)<1.589]
    blend=np.clip((pos[:,1]-1.55)/.025,0,1)
    pos[:,0]*=1-.45*blend
    pos[:,2]=(pos[:,2]+.033)*(1-.5*blend)-.033
    x,y,z=face.T
    head=np.stack(((x+.083)*width,1.612+y*.048,z*depth-.025),axis=1)
    head[:,1]+=chin*np.exp(-((y+.4)**2))
    # Tuck the lower edge of the scan inside the jersey collar.
    a=np.clip((1.577-head[:,1])/.053,0,1)
    head[:,0]*=1-.44*a
    head[:,2]=(head[:,2]+.032)*(1-.46*a)-.032
    triangles=tri[head[tri,1].min(axis=1)>1.525]
    joint=doc['skins'][0]['joints'].index(0)
    neck=doc['skins'][0]['joints'].index(next(i for i,n in enumerate(doc['nodes']) if n.get('name')=='neck_01'))
    joints=np.zeros((len(head),4),'u1');joints[:,0]=joint;joints[:,1]=neck
    weights=np.zeros((len(head),4),'<f4')
    weights[:,0]=np.clip((head[:,1]-1.545)/.062,0,1);weights[:,1]=1-weights[:,0]
    arrays=[read(doc,buf,i) for i in range(6)]+[body.reshape(-1,1),head,read(scan,raw,2),joints,weights,uv,triangles.reshape(-1,1)]
    arrays[1]=pos
    doc['accessors'][11]=dict(doc['accessors'][5],bufferView=11)
    doc['meshes'][1]['primitives'][0]['attributes']['TEXCOORD_0']=doc['meshes'][1]['primitives'][0]['attributes'].pop('COLOR_0')
    for group in ('meshes','materials'):doc[group][1]['name']='Scan'
    doc['nodes'][66]['name']='Scan'
    doc['asset']['copyright']='Adapted Infinite, 3D Head Scan by Lee Perry-Smith, CC BY 3.0. See LICENSE-match.txt'
    out=bytearray()
    for i,arr in enumerate(arrays):
        acc=doc['accessors'][i];view=doc['bufferViews'][acc['bufferView']]
        acc['count']=len(arr)
        if i in (1,7) or 'min' in acc:
            acc['min']=arr.min(0).tolist();acc['max']=arr.max(0).tolist()
        view.update(byteOffset=len(out),byteLength=arr.nbytes)
        out.extend(arr.tobytes());out.extend(bytes(-len(out)%4))
    doc['buffers'][0]['byteLength']=len(out)
    desc=json.dumps(doc,separators=(',',':')).encode();desc+=b' '*(-len(desc)%4)
    Path('models/'+name+'-scan.glb').write_bytes(struct.pack('<4sIII4s',b'glTF',2,len(desc)+len(out)+28,len(desc),b'JSON')+desc+struct.pack('<I4s',len(out),b'BIN\0')+out)

# 120 Hz marker data. X is downfield, Y is left, Z is up.
class PointReader(c3d.Reader):
    def _check_metadata(self):
        # The trial has zero analog channels but stale analog samples/frame.
        if self.analog_used == 0:
            self.header.analog_per_frame = int(self.analog_rate / self.point_rate)
        super()._check_metadata()

def markers(trial, count, first):
    with (source / (trial + '.c3d')).open('rb') as f:
        reader = PointReader(f)
        if reader.point_rate != 120 or reader.point_used != count or not reader.point_labels[0].strip().endswith(first):
            raise ValueError('Unexpected marker layout for ' + trial)
        return np.array([points[:, :3] for _, points, _ in reader.read_frames()]) / 1000

run=markers('09_01',330,'LFHD')
hip=run[:,23:27].mean(1)
def unit(a):return a/np.linalg.norm(a,axis=1)[:,None]
# Mirror left-side marker paths half a cycle apart in the runtime rig.
def side(k):
    i=np.arange(89)+k
    a=run[i];ank=a[:,30]-hip[i]
    pitch=np.arctan2(a[:,31,2]-a[:,32,2],a[:,32,0]-a[:,31,0])
    upper=unit(a[:,11]-a[:,9]);lower=unit(a[:,13:15].mean(1)-a[:,11])
    return np.column_stack([ank[:,0]/2.72,a[:,30,2]-.074,pitch,hip[i,2]-1.02,upper[:,[1,2,0]],lower[:,[1,2,0]]])
cycle=side(4)
# Remove drift over the seam of the single left-foot cycle.
cycle-=np.linspace(0,1,len(cycle))[:,None]*(cycle[-1]-cycle[0])
cycle=cycle[:-1]
cycle=(np.roll(cycle,1,0)+2*cycle+np.roll(cycle,-1,0))/4
def emit(a):return json.dumps(a.astype(float).round(5).tolist(),separators=(',',':'))
Path('models/movement.js').write_text('// CMU 09_01. See LICENSE-match.txt.\nvar RUN_CAPTURE='+emit(cycle)+';\n')
