"""Source-only localized symbolic dark inner lip, no new GLB/Blender/render.
Use actual Near source, same camera; compare analytic visibility before proposed edit.
"""
import json,hashlib,math,struct
from pathlib import Path
import numpy as np
from PIL import Image
import sys
sys.path.insert(0,'/tmp/epson-tm303h621w-model')
from geometry import ASSET,geometry
OUT=Path(__file__).parent;D=Path('/tmp/epson-tm303h621w-model');O=D/'actual-continuation-v2';G=D/'actual-NEW';sha=lambda b:hashlib.sha256(b).hexdigest()
p=G/(ASSET+'-near.glb');b=p.read_bytes();assert sha(b)=='a8cb868fff1fcea76f3f7c0c4c4eb7225a43eebe352fec9737affcc36ffce98b'
r=json.loads((O/'render/render-receipt.json').read_text());assert r['imageSHA256']==sha((O/'render/actual-studio.png').read_bytes())
n=struct.unpack_from('<I',b,12)[0];j=json.loads(b[20:20+n]);B=b[28+n:]
def access(i):
 a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];fmt={5126:'f',5123:'H',5125:'I'}[a['componentType']];cnt={'SCALAR':1,'VEC3':3}[a['type']];st=struct.Struct('<'+fmt*cnt);off=v.get('byteOffset',0)+a.get('byteOffset',0);return np.array([st.unpack_from(B,off+k*st.size)for k in range(a['count'])])
src=geometry('near');names=[];triangles=[]
for m in j['meshes']:
 role=m['name']
 for q in m['primitives']:
  pos=access(q['attributes']['POSITION']);v=np.stack([pos[:,0],-pos[:,2],pos[:,1]],axis=1);ix=access(q['indices']).reshape(-1,3)
  for ids in ix:
   vv=v[ids];lo=vv.min(axis=0)*1000;hi=vv.max(axis=0)*1000
   candidates=[p for p in src[role].parts if all(lo[k]>=p['boundsMm'][k][0]-.001 and hi[k]<=p['boundsMm'][k][1]+.001 for k in range(3))];assert len(candidates)==1
   name=role+'/'+candidates[0]['name']
   if name not in names:names.append(name)
   triangles.append((names.index(name)+1,vv))
assert len(triangles)==736
t=names.index('recess/paper_exit_recess')+1
C=np.array(r['sceneConfig']['cameraPositionM']);T=np.array(r['sceneConfig']['targetM']);S=r['sceneConfig']['cameraOrthoScaleM'];F=T-C;F/=np.linalg.norm(F);R=np.cross(F,[0,0,1]);R/=np.linalg.norm(R);U=np.cross(R,F)
N=480;SS=3
def proj(delta):
 Z=np.full((N*SS,N*SS),np.inf,dtype=np.float32);Id=np.zeros(Z.shape,dtype=np.uint8)
 for k,v in triangles:
  v=v.copy()
  if k==t:v[:,2]+=delta/1000
  d=v-T;screen=np.stack([(0.5+d@R/S)*N*SS,(0.5-d@U/S)*N*SS,(v-C)@F],axis=1)
  a,bb,c=screen;x0=max(0,math.floor(min(a[0],bb[0],c[0])));x1=min(N*SS-1,math.ceil(max(a[0],bb[0],c[0])));y0=max(0,math.floor(min(a[1],bb[1],c[1])));y1=min(N*SS-1,math.ceil(max(a[1],bb[1],c[1])))
  if x1<x0 or y1<y0:continue
  X,Y=np.meshgrid(np.arange(x0,x1+1)+.5,np.arange(y0,y1+1)+.5);den=(bb[1]-c[1])*(a[0]-c[0])+(c[0]-bb[0])*(a[1]-c[1])
  if abs(den)<1e-8:continue
  u=((bb[1]-c[1])*(X-c[0])+(c[0]-bb[0])*(Y-c[1]))/den;v0=((c[1]-a[1])*(X-c[0])+(a[0]-c[0])*(Y-c[1]))/den;w=1-u-v0;dep=u*a[2]+v0*bb[2]+w*c[2];z=Z[y0:y1+1,x0:x1+1];i=Id[y0:y1+1,x0:x1+1];m=(u>=-1e-9)&(v0>=-1e-9)&(w>=-1e-9)&(dep<z);z[m]=dep[m];i[m]=k
 return Id
A=proj(0);B1=proj(5.09)
cov=lambda a,k:(a==k).reshape(N,SS,N,SS).mean(axis=(1,3))
ac=cov(A,t);bc=cov(B1,t)
assert ac.sum()==0 and bc.sum()>0
assert np.all((A==B1)|(B1==t)|(A==t)) # source-only visibility changes confined to target replacement, no non-target ownership swaps
m=bc>=2/3;assert m.sum()>60
im=np.asarray(Image.open(O/'render/actual-studio.png').convert('RGB'),dtype=float);Y=im@np.array([.2126,.7152,.0722])

# Fixed source geometric ownership; controls selected before actual B.
target=m
expanded=target.copy()
for dy in range(-4,5):
 for dx in range(-4,5):
  shifted=np.roll(np.roll(target,dy,axis=0),dx,axis=1)
  if dy<0:shifted[dy:,:]=False
  elif dy>0:shifted[:dy,:]=False
  if dx<0:shifted[:,dx:]=False
  elif dx>0:shifted[:,:dx]=False
  expanded|=shifted
mask={'target':target}
def group(name,ids,c=.95):
 a=np.isin(A,ids).reshape(N,SS,N,SS).mean(axis=(1,3));b=np.isin(B1,ids).reshape(N,SS,N,SS).mean(axis=(1,3))
 z=(a>=c)&(b>=c)&~expanded
 assert z.sum()>50,(name,z.sum());mask[name]=z
group('cover_control',[names.index('cover/lid_main')+1])
group('shell_control',[i for i,n in enumerate(names,1)if n.startswith('shell/')])
group('LED_control',[i for i,n in enumerate(names,1)if 'led_off_'in n],2/3)
group('fascia_control',[names.index('cover/front_fascia')+1])
group('controls_control',[i for i,n in enumerate(names,1)if n.startswith('controls/')],2/3)
bg=np.zeros((N,N),bool);bg[:60,:75]=True;bg[:60,-75:]=True
assert (np.isin(A,[0]).reshape(N,SS,N,SS).mean(axis=(1,3))[bg]==1).all() and (np.isin(B1,[0]).reshape(N,SS,N,SS).mean(axis=(1,3))[bg]==1).all()
mask['background_control']=bg
rows={}
for n,m in mask.items():
 p=OUT/(n+'-mask.png');Image.fromarray(m.astype('uint8')*255).save(p)
 Y0=Y[m];rows[n]={'pixels':int(m.sum()),'maskSHA256':sha(p.read_bytes()),'historicalA0MedianDN':float(np.median(Y0))}
assert rows['target']['maskSHA256']==sha((D/'exit-target-mask.png').read_bytes())
print(json.dumps({'status':'PASS_SOURCE_ANALYTIC_FROZEN_TARGET_AND_CONTROLS','sourceActualImageSHA':r['imageSHA256'],'sourceNearSHA':sha(b'') if False else 'a8cb868fff1fcea76f3f7c0c4c4eb7225a43eebe352fec9737affcc36ffce98b','rows':rows,'actualBRendered':False,'targetCoverageThreshold':2/3,'controlsExcludedTargetMarginPx':4,'geometryProposalOnly':True},indent=2))
