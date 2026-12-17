"""Track the lower body in Shiratama008's public-domain scissors demo.
Run from game/ with the original OGV path as argument. Requires PyAV, NumPy,
SciPy and OpenCV. The single view measures two axes. Depth is reconstructed
from the support side and foot crossing order during retargeting.
"""
import sys, json
import av
import cv2
import numpy as np
from scipy.ndimage import gaussian_filter1d

# Supervised optical flow. Anchors every fourth frame prevent exchanging
# the two legs at occlusions. Coordinates in a half-scale field crop
# are hip centre, near ankle, far ankle and ball centre.
anchors = np.array([
 [154,14,166,77,147,70,126,81],
 [151,14,168,77,138,72,127,82],
 [150,14,171,74,135,76,126,83],
 [148,15,177,70,136,80,124,88],
 [151,14,178,65,140,82,123,90],
 [151,14,175,73,149,83,123,91],
 [155,14,170,80,153,82,124,92],
 [157,14,161,89,166,80,125,92],
 [158,14,163,89,160,78,128,92],
 [156,13,174,89,162,78,131,92],
 [157,13,188,88,157,82,136,93],
 [161,14,195,86,134,88,140,94],
 [162,14,195,80,112,90,142,94],
 [161,15,173,79,116,92,144,94],
 [159,16,157,83,123,93,148,96],
 [166,17,132,92,132,93,152,98],
 [169,17,131,96,141,97,156,100],
 [174,18,157,105,151,98,161,102],
 [178,18,195,117,171,97,165,105],
 [182,18,211,117,190,97,168,107],
 [185,19,217,118,204,110,170,110],
 [184,19,220,118,192,110,168,111],
 [180,19,224,118,173,110,151,111],
 [171,19,221,118,161,111,126,107],
 [161,19,210,116,151,111,107,104]
],np.float32).reshape(-1,4,2)*2+[130,80]
frames=[]
with av.open(sys.argv[1],metadata_errors='ignore') as source:
    for i,f in enumerate(source.decode(video=0)):
        if i>296:break
        if i>=200:frames.append(f.to_ndarray(format='gray'))
path=[]
for i,p in enumerate(anchors[:-1]):
    q=p.astype('float32')
    chunk=[q]
    for j in range(4*i,4*i+4):
        nxt,ok,err=cv2.calcOpticalFlowPyrLK(frames[j],frames[j+1],q,None,winSize=(25,25),maxLevel=2)
        q=np.where((ok>0)&(err<36),nxt,q)
        chunk.append(q)
    for k in range(4):
        path.append(chunk[k]+(anchors[i+1]-chunk[4])*k/4)
path.append(anchors[-1])
hip,near,far,ball=gaussian_filter1d(np.array(path),1.35,axis=0).transpose(1,0,2)
# Calibrate against the visible diameter of the regulation ball.
scale=.22/np.linspace(40,53,len(path))
tracks=[]
for ankle,bias in ((near,.035),(far,-.038)):
    advance=(hip[:,0]-ankle[:,0])*scale
    height=(ball[:,1]-ankle[:,1])*scale+bias
    tracks.extend([advance.clip(-.53,.55),height.clip(0,.29)])
tracks.append(((hip[:,0]-ball[:,0])*scale).clip(-.15,.48))
out=np.array(tracks).T
assert out.shape==(97,5) and np.isfinite(out).all()
with open('models/dribble.js','w') as file:
    file.write('// Scissors soccer, Shiratama008. See LICENSE-match.txt.\nvar DRIBBLE_CAPTURE=')
    file.write(json.dumps(out.round(5).tolist(),separators=(',',':'))+';\n')
