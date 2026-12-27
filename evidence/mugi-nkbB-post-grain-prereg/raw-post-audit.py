"""Read-only NKB-120 shelf B post role/raw UV/material/ROI ownership audit."""
from pathlib import Path
import json,struct,numpy as np,hashlib,zipfile
P=Path('floorplan-recovered-repo/assets/pilots/BL028-NKB120-v0.1.1-candidate.zip');assert hashlib.sha256(P.read_bytes()).hexdigest()=='b6c4c70956778a62b9afd0323678bf3cf85215d07dbfd3a464d1fafdb8cc7123'
z=zipfile.ZipFile(P);a=z.read('v011/aichi-display-nkb120-back-open-box-shelf-reference-near.glb');assert hashlib.sha256(a).hexdigest()=='a5844ca1e882d5d2708710f1dfa8aeb12e9d6836f7288e1a03933b9cd8ef622a'
b=Path('/tmp/mugi-xfx-reference-actual/B/cg-passive.glb').read_bytes();assert hashlib.sha256(b).hexdigest()=='b3ff51d1d05c8f04f1559daf1c99e697373e34ef67d6ab5007385090fbcf72b6'
def parse(b):
 n=struct.unpack_from('<I',b,12)[0];j=json.loads(b[20:20+n]);raw=b[28+n:]
 def acc(i):
  a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];dt=np.dtype({5126:'<f4',5123:'<u2',5125:'<u4',5121:'u1'}[a['componentType']]);nn={'SCALAR':1,'VEC3':3}[a['type']];o=v.get('byteOffset',0)+a.get('byteOffset',0)
  return np.ndarray((a['count'],nn),dtype=dt,buffer=raw,offset=o,strides=(v.get('byteStride',dt.itemsize*nn),dt.itemsize)).copy()
 return j,acc
ja,aa=parse(a);jb,ab=parse(b);nodeA=next(q for q in ja['nodes']if q.get('name')=='frame');nodeB=jb['nodes'][875];pa=ja['meshes'][nodeA['mesh']]['primitives'][0];pb=jb['meshes'][nodeB['mesh']]['primitives'][0]
assert nodeB['mesh']==jb['nodes'][866]['mesh']==jb['nodes'][884]['mesh']==835
assert set(pa['attributes'])==set(pb['attributes'])=={'POSITION','NORMAL'} and not ja.get('images') and not ja.get('textures')
hashes={}
for k in ('POSITION','NORMAL'):
 x=aa(pa['attributes'][k]);y=ab(pb['attributes'][k]);assert x.shape==y.shape==(456,3) and np.array_equal(x,y);hashes[k]=hashlib.sha256(x.tobytes()).hexdigest()
ix1=aa(pa['indices']);ix2=ab(pb['indices']);assert len(ix1)==len(ix2)==684 and np.array_equal(ix1,ix2);hashes['indices']=hashlib.sha256(ix1.tobytes()).hexdigest()
m1=ja['materials'][pa['material']];m2=jb['materials'][pb['material']];assert m1['pbrMetallicRoughness']==m2['pbrMetallicRoughness'] and not any('Texture'in k for k in m1['pbrMetallicRoughness'])
p=aa(pa['attributes']['POSITION']);v=np.c_[p[:,0],-p[:,2],p[:,1]];tri=v[ix1.reshape(-1,3)]
local=[]
for sx in (-1,1):
 x=sx*.570;lo=np.array([x-.026,.241,.6005]);hi=np.array([x+.026,.290,1.5]);m=np.all((tri>=lo-2e-6)&(tri<=hi+2e-6),axis=(1,2));tt=tri[m];assert len(tt)==12;local.append(dict(sign=sx,triangles=np.flatnonzero(m).tolist(),bbox=[tt.reshape(-1,3).min(0).tolist(),tt.reshape(-1,3).max(0).tolist()]))
# Restore exact raw parser prior to shelf planning; only canonical D project
# is substituted for absent exported baseline (project variable unused).
s=Path('/tmp/mugi-shelf-dressing-prereg-20261228/raw_support.py');assert hashlib.sha256(s.read_bytes()).hexdigest()=='7cd6d768da2deb8cd02ef22735a4f755897b852c3f9ddb51d54457df16408d0a'
code=s.read_text().split('# Exactly two broad')[0].replace('/tmp/mugi-xfx-reference-actual/B/baseline.json','/tmp/mugi-xfx-reference-prereg/bakery-D-xfx-OFF-reference.floorplan.json').replace('bad7ed5d20438214a35db27a425ebd98553eeeab3359f0d36d87ab9b50cf6db2','1d57f37ae36c3cf6a0f8a26932e0cef24deb93e8782f796ce6f1c6e45050f858')
exec(code)
eye=np.array([-.35,1.55,2.85]);target=np.array([-1.2,1.18,.9]);d=target-eye;f=d/np.linalg.norm(d);r=np.cross(f,(0,1,0));r/=np.linalg.norm(r);u=np.cross(r,f);th=36/(2*35);tv=th*9/16
B='fixture-fictional-bakery-mugi-20261227-bread-b';mask=(owners==B)&(mats=='frame');pt={}
for x in [-1.77,-.63]:
 post_lo=np.array([x-.026,.6005,1.141]);post_hi=np.array([x+.026,1.5,1.19]);m=mask&np.all((t>=post_lo-2e-6)&(t<=post_hi+2e-6),axis=(1,2));assert m.sum()==12;pt[x]=set(np.flatnonzero(m).tolist())
rois={'left':([130,145,138,185],1,'postL'),'right':([473,145,480,185],1,'postR'),'woodCounter':([260,315,340,335],3,B+'/wood'),'frameHorizontal':([250,97,365,105],3,B+'/frame'),'wall':([545,120,590,200],5,'wall-fictional-bakery-mugi-20261227-partition/'),'window':([300,142,390,153],5,'opening-fictional-bakery-mugi-20261227-production-view/'),'floor':([25,300,75,340],5,'None/Shell_Floor')}
result={}
for n,(box,step,want) in rois.items():
 x0,y0,x1,y1=box;counts={}
 for y in range(y0,y1,step):
  for x in range(x0,x1,step):
   d=f+r*((x+.5)/640*2-1)*th+u*(1-(y+.5)/360*2)*tv;d/=np.linalg.norm(d);h=first(eye,d,100)
   k='none'if h is None else ('postL'if h['triangle']in pt[-1.77]else 'postR'if h['triangle']in pt[-.63]else str(h['owner'])+'/'+h['mesh']);counts[k]=counts.get(k,0)+1
 assert set(counts)=={want},(n,counts)
 result[n]=dict(rect=box,step=step,rawFirstHit=counts)
print(json.dumps(dict(terminal='PASS_SOURCE_NKB120_POST_AXES_AND_RAW_ROI_ONLY_NOT_RENDERED',sourceMeshNode=875,originalNearSHA='a5844ca1e882d5d2708710f1dfa8aeb12e9d6836f7288e1a03933b9cd8ef622a',sourceDGLB=SHA,accessors=hashes,material=m1,localPosts=local,rawGlobalTriangleIDs={str(k):sorted(v)for k,v in pt.items()},rois=result,scope='No UV, raw source wood role only; no manufacturer grain/color inference, no actual renderer, no source edits'),indent=2))
