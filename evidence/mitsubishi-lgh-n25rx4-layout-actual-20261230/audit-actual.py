"""Independent exact archive/scene receipt and post-actual projection audit.
Diagnostic metrics only, not after-the-fact visual admission or product claims.
"""
import json,hashlib,struct,math,copy
from pathlib import Path
import numpy as np
from PIL import Image
from geometry import ASSET,geometry
D=Path(__file__).parent;O=D/'actual-run';G=D/'actual-NEW';sha=lambda b:hashlib.sha256(b).hexdigest()
raw=json.loads((O/'raw-receipt.json').read_bytes());run=json.loads((O/'run-receipt.json').read_bytes())
assert raw['status']=='PASS_ALL_3_LOD_RAW_NOMINAL_REFERENCE_ONLY' and run['status']=='PASS_RAW_AND_STUDIO_REFERENCE_ONLY'
for q in raw['rows']:
 assert q['status']=='PASS_ACTUAL_RAW_NOMINAL_REFERENCE_ONLY'and q['draws']==5 and len(q['rays'])==23
 b=(G/(ASSET+'-'+q['lod']+'.glb')).read_bytes();assert len(b)==q['bytes']and sha(b)==q['sha256']
 assert q['sourceTriangleWindingExactAt0p001Mm']and q['noExternalResources'] and q['nativeAdmission']==False
 assert max(abs(x-y)for b,a in zip(q['actualBoundsMm'],[[-454,454],[-446.75,446.75],[0,289]])for x,y in zip(a,b))<.001
assert all(x['exitCode']==0 and x['initialMemAvailableKiB']>=5000000 and x['tmpFreeKiB']>=81920 for x in run['rows'])
a=json.loads((O/'probe/probe.json').read_bytes());p=json.loads((O/'render/probe.json').read_bytes());a.pop('phase');p.pop('phase');assert a==p
r=json.loads((O/'render/render-receipt.json').read_bytes());pimg=O/'render/actual-studio.png';assert r['imageSHA256']==sha(pimg.read_bytes()) and r['imageBytes']==pimg.stat().st_size
assert r['actualNearSHA256']==raw['rows'][0]['sha256'] and r['rawReceiptSHA256']==sha((O/'raw-receipt.json').read_bytes())
assert r['resolution']==[480,480]and r['spp']==32 and r['cpuThreads']==1 and not r['denoise']
# Geometry ownership projection: independent analytic z-buffer from actual BIN, then
# identify subparts by disjoint source AABB (only after exact raw geometry verification).
b=(G/(ASSET+'-near.glb')).read_bytes();l=struct.unpack_from('<I',b,12)[0];j=json.loads(b[20:20+l]);B=b[28+l:]
def access(i):
 a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];fmt={5126:'f',5123:'H',5125:'I'}[a['componentType']];cnt={'SCALAR':1,'VEC3':3}[a['type']]
 st=struct.Struct('<'+fmt*cnt);o=v.get('byteOffset',0)+a.get('byteOffset',0);step=v.get('byteStride',st.size)
 return np.array([st.unpack_from(B,o+k*step)for k in range(a['count'])])
N=480;SS=2;Z=np.full((N*SS,N*SS),np.inf,dtype=np.float32);Id=np.zeros(Z.shape,dtype=np.uint8)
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
assert tri==888 and len(names)==14
im=np.asarray(Image.open(pimg).convert('RGB'),dtype=float);assert im.shape==(480,480,3);Y=im@np.array([.2126,.7152,.0722])
vis=[]
def info(n,ids):
 coverage=np.isin(Id,ids).reshape(N,SS,N,SS).mean(axis=(1,3));mask=coverage>=.75;sample=Y[mask]
 return {'name':n,'visibleCoveredEquivalentPixels':float(coverage.sum()),'highCoveragePixels':int(mask.sum()),'medianLumaDN':float(np.median(sample))if len(sample)else None,'fractionDNge245':float((sample>=245).mean())if len(sample)else None,'p05':float(np.quantile(sample,.05))if len(sample)else None,'p95':float(np.quantile(sample,.95))if len(sample)else None}
for i,n in enumerate(names,1):vis.append(info(n,[i]))
for k in ['case','cover','port','bracket','detail']:
 vis.append(info('group:'+k,[i for i,n in enumerate(names,1)if n.startswith(k+'/')]))
print(json.dumps({'status':'PASS_EXACT_ACTUAL_SOURCE_SCENE_AND_VISUAL_DIAGNOSTIC_ONLY','rawSHA256':raw['rows'][0]['sha256'],'actualPNG':r['imageSHA256'],'actualRawAll3Exact':True,'probeRenderSceneExact':True,'runMemoryGatesPass':True,'analyticProjectionSamplesPerPixel':SS**2,'partStats':vis,'wholeVisual':'HOLD','sourceColorCalibrated':False,'visualAdmission':False,'nativeAdmission':False},indent=2))
