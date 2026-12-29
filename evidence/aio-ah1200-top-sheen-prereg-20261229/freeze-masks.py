"""Independent exact archive/scene receipt and post-actual projection audit.
Diagnostic metrics only, not after-the-fact visual admission or product claims.
"""
import json,hashlib,struct,math,copy
from pathlib import Path
import numpy as np
from PIL import Image
import sys
sys.path.insert(0,"/tmp/aio-ah1200-model")
from geometry import ASSET,geometry
import sys
D=Path(__file__).parent;MODEL=Path('/tmp/aio-ah1200-model');sys.path.insert(0,str(MODEL))
O=MODEL/'actual-run';G=MODEL/'actual-NEW';sha=lambda b:hashlib.sha256(b).hexdigest()
raw=json.loads((O/'raw-receipt.json').read_bytes());r=json.loads((O/'render/render-receipt.json').read_bytes());pimg=O/'render/actual-studio.png'
assert raw['status']=='PASS_ALL_3_LOD_RAW_NOMINAL_REFERENCE_ONLY' and r['actualNearSHA256']=='9259061ea57173aeaaf48d517beacedc645c46931c5d6bb1933772de6d3efe20' and r['imageSHA256']==sha(pimg.read_bytes())=='c66ede12891f79b196c1167f19b2b28b15b55fd7e6f81cfe6da370f40744d869'
# Geometry ownership projection: independent analytic z-buffer from actual BIN, then
# identify subparts by disjoint source AABB (only after exact raw geometry verification).
b=(G/(ASSET+'-near.glb')).read_bytes();l=struct.unpack_from('<I',b,12)[0];j=json.loads(b[20:20+l]);B=b[28+l:]
def access(i):
 a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];fmt={5126:'f',5123:'H',5125:'I'}[a['componentType']];cnt={'SCALAR':1,'VEC3':3}[a['type']]
 st=struct.Struct('<'+fmt*cnt);o=v.get('byteOffset',0)+a.get('byteOffset',0);step=v.get('byteStride',st.size)
 return np.array([st.unpack_from(B,o+k*step)for k in range(a['count'])])
N=520;SS=2;Z=np.full((N*SS,N*SS),np.inf,dtype=np.float32);Id=np.zeros(Z.shape,dtype=np.uint8)
C=np.array(r['sceneConfig']['cameraPositionM']);T=np.array(r['sceneConfig']['targetM']);S=r['sceneConfig']['cameraOrthoScaleM']
F=T-C;F/=np.linalg.norm(F);R=np.cross(F,[0,0,1]);R/=np.linalg.norm(R);U=np.cross(R,F)
src=geometry('near');names=[];counts={};tri=0
for m in j['meshes']:
 role=m['name'];parts=src[role].parts
 for p in m['primitives']:
  q=access(p['attributes']['POSITION']);v=np.stack([q[:,0],-q[:,2],q[:,1]],axis=1);d=v-T;screen=np.stack([(0.5+d@R/S)*N*SS,(0.5-d@U/S)*N*SS,(v-C)@F],axis=1);ix=access(p['indices']).reshape(-1,3)
  for ids in ix:
   points=v[ids]*1000;lo=points.min(axis=0);hi=points.max(axis=0)
   cand=[q for q in parts if all(lo[k]>=q['boundsMm'][k][0]-.001 and hi[k]<=q['boundsMm'][k][1]+.001 for k in range(3))];assert len(cand)==1
   name=role+'/'+cand[0]['name'];tri+=1;counts[name]=counts.get(name,0)+1
   if name not in names:names.append(name)
   roleid=names.index(name)+1
   a,bb,c=screen[ids];x0=max(0,math.floor(min(a[0],bb[0],c[0])));x1=min(N*SS-1,math.ceil(max(a[0],bb[0],c[0])));y0=max(0,math.floor(min(a[1],bb[1],c[1])));y1=min(N*SS-1,math.ceil(max(a[1],bb[1],c[1])))
   if x1<x0 or y1<y0:continue
   X,Y=np.meshgrid(np.arange(x0,x1+1)+.5,np.arange(y0,y1+1)+.5)
   den=(bb[1]-c[1])*(a[0]-c[0])+(c[0]-bb[0])*(a[1]-c[1])
   if abs(den)<1e-8:continue
   u=((bb[1]-c[1])*(X-c[0])+(c[0]-bb[0])*(Y-c[1]))/den;vv=((c[1]-a[1])*(X-c[0])+(a[0]-c[0])*(Y-c[1]))/den;w=1-u-vv;dep=u*a[2]+vv*bb[2]+w*c[2]
   z=Z[y0:y1+1,x0:x1+1];i=Id[y0:y1+1,x0:x1+1];better=(u>=-1e-9)&(vv>=-1e-9)&(w>=-1e-9)&(dep<z);z[better]=dep[better];i[better]=roleid
assert tri==844 and len(names)==33
im=np.asarray(Image.open(pimg).convert('RGB'),dtype=float);assert im.shape==(520,520,3);Y=im@np.array([.2126,.7152,.0722])
def coverage(ids):return np.isin(Id,ids).reshape(N,SS,N,SS).mean(axis=(1,3))
def select(prefix):return [i for i,n in enumerate(names,1)if n.startswith(prefix)]
def shrink(m,k=2):
 out=m.copy()
 for y in range(-k,k+1):
  for x in range(-k,k+1):out &=np.roll(np.roll(m,y,axis=0),x,axis=1)
 out[:k]=False;out[-k:]=False;out[:,:k]=False;out[:,-k:]=False
 return out
masks={'top_sheet':shrink(coverage(select('top/top_sheet'))>=.95),'top_lips':coverage(select('top/lip_'))>=.95,'shelf':coverage(select('shelf/'))>=.95,'legs':coverage(select('legs/'))>=.95,'rails':coverage(select('rails/'))>=.95,'adjusters':coverage(select('adjusters/'))>=.95}
for name,(x0,y0,x1,y1) in [('bg_left',(0,0,90,70)),('bg_right',(430,0,520,70))]:
 m=np.zeros((N,N),bool);m[y0:y1,x0:x1]=True;assert np.all(coverage([0])[m]==1);masks[name]=m
blocks=[]
for y in range(0,N-7,8):
 for x in range(0,N-7,8):
  if masks['top_sheet'][y:y+8,x:x+8].all():blocks.append([y,x])
assert len(blocks)>150
values=np.array([Y[y:y+8,x:x+8].mean()for y,x in blocks])
rows={}
for n,m in masks.items():
 assert m.sum()>50,n
 y=Y[m];f=D/(n+'-mask.png');Image.fromarray(m.astype(np.uint8)*255).save(f)
 rows[n]={'pixels':int(m.sum()),'A0_historicalMeanDN':float(y.mean()),'A0_historicalMedianDN':float(np.median(y)),'A0_historicalClipFrac245':float((y>=245).mean()),'maskSha256':sha(f.read_bytes())}
result={'status':'PASS_MASKS_AND_BLOCKS_FROZEN_SOURCE_ONLY','sourceRawSHA256':r['actualNearSHA256'],'sourceHistoricalA0SHA256':r['imageSHA256'],'sourceCamera':r['sceneConfig']['cameraPositionM'],'samplePerPixel':SS**2,'triangles':tri,'targetCoverageMin':.95,'topSheetErodePx':2,'blockSize':8,'blocks':blocks,'A0_historicalBlockP90minusP10DN':float(np.quantile(values,.9)-np.quantile(values,.1)),'rows':rows,'actualVisualDerivative':False}
print(json.dumps(result,indent=2))
