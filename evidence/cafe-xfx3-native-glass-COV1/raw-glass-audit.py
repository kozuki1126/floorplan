import hashlib,json,math,struct,sys
from pathlib import Path
import numpy as np
from PIL import Image
SCENE='88ba7c09f2f5820cac7f1ffb84ff758eb904099a9132c6bcd7a6124c9d8defc0';NATIVE='c6a7a620c9a3081c91dd5becc7720b82d54da035b1cfee9a50133730572029e8';PNG='186745b38d7915b38a105e3f30e5d02a74f5a452a4da980cca66b84fe366281e';REC='a5a38d6b148aeff2246530d6b0e83a5ab67114e71b1df8802fb897d22bc9edb6'
P=Path;H=lambda b:hashlib.sha256(b).hexdigest()
def need(x,m):
 if not x:raise ValueError(m)
raw=P('/tmp/offline-cg-result-xfx3-off-passive-v1/worker/offline-diagnostic.glb');native=P('/tmp/cafe-p0-ceil1-xfx3-native-source/cafe-P0-CEIL1-XFX3-off-reference.floorplan.json');frame=P('/tmp/cafe-xfx3-cinematic264-stills-v1/frame48-checkpoint/candidate-frame-000048.png');receipt=P('/tmp/cafe-xfx3-cinematic264-stills-v1/frame48-checkpoint/receipt-checkpoint.json')
r=raw.read_bytes();n=native.read_bytes();need(H(r)==SCENE and H(n)==NATIVE and H(frame.read_bytes())==PNG and H(receipt.read_bytes())==REC,'input SHA')
j=json.loads(r[20:20+struct.unpack_from('<I',r,12)[0]]);buf=r[28+struct.unpack_from('<I',r,12)[0]:];doc=json.loads(n);nodes=j['nodes'];parents={ch:i for i,nd in enumerate(nodes)for ch in nd.get('children',[])};wm={};C=np.array([[1,0,0],[0,0,-1],[0,1,0]],dtype=np.float64)
def matrix(i):
 if i not in wm:
  nd=nodes[i];need(not any(k in nd for k in ('translation','rotation','scale')),'TRS');m=np.array(nd.get('matrix',np.eye(4).T.ravel()),dtype=np.float64).reshape(4,4).T;wm[i]=matrix(parents[i])@m if i in parents else m
 return wm[i]
def prop(i,k):
 while True:
  x=nodes[i].get('extras',{})
  if k in x:return x[k]
  if i not in parents:return None
  i=parents[i]
def arr(i):
 a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];need(not a.get('sparse')and v['buffer']==0,'accessor');dt={5123:'<u2',5126:'<f4',5125:'<u4'}[a['componentType']];cnt={'SCALAR':1,'VEC3':3}[a['type']];item=np.dtype(dt).itemsize;return np.ndarray((a['count'],cnt),dtype=dt,buffer=buf,offset=v.get('byteOffset',0)+a.get('byteOffset',0),strides=(v.get('byteStride',item*cnt),item))
verts=[];roles=[];parts=[]
for i,nd in enumerate(nodes):
 if 'mesh'not in nd:continue
 for pr in j['meshes'][nd['mesh']]['primitives']:
  if pr.get('mode',4)!=4:continue
  vv=arr(pr['attributes']['POSITION']).astype(float);ix=arr(pr['indices']).ravel()if 'indices'in pr else np.arange(len(vv));t=vv[ix].reshape(-1,3,3);m=matrix(i);v=(t@m[:3,:3].T+m[:3,3])@C.T;mi=pr['material'];owner=prop(i,'selectableId')or prop(i,'sourceOpeningId')or prop(i,'sourceWallId')or None;role=prop(i,'selectableType')or prop(i,'facadeRole')or 'unclassified';verts.append(v);parts.append(dict(node=i,name=nd.get('name'),owner=owner,role=role,material=mi,primaryFacade=prop(i,'primaryFacade'),triangles=len(v),boundsM=[v.reshape(-1,3).min(0).tolist(),v.reshape(-1,3).max(0).tolist()]));roles.extend([len(parts)-1]*len(v))
tri=np.concatenate(verts);need(len(tri)==191286,'exact raw triangle count');ii=np.array(roles);v0=tri[:,0];e1=tri[:,1]-v0;e2=tri[:,2]-v0
p=json.loads(receipt.read_bytes())['frames'][0]['pose'];need(p['index']==48 and p['shotId']=='whole-facade','frame48 fixed')
E=np.array(p['blenderEyeM']);F=np.array(p['blenderForward']);U=np.array(p['blenderUp']);R=np.cross(F,U);HF=math.tan(math.radians(p['lens']['horizontalFovDeg'])/2);VF=math.tan(math.radians(p['lens']['verticalFovDeg'])/2)
def hits(x,y):
 direction=F+R*((x+.5)/320-1)*HF+U*(1-(y+.5)/180)*VF;direction/=np.linalg.norm(direction)
 q=np.cross(direction,e2);det=np.einsum('ij,ij->i',e1,q);good=np.abs(det)>1e-10;inv=np.divide(1,det,out=np.zeros_like(det),where=good);tv=E-v0;u=np.einsum('ij,ij->i',tv,q)*inv;z=np.cross(tv,e1);w=(z@direction)*inv;t=np.einsum('ij,ij->i',e2,z)*inv;valid=good&(u>=-1e-9)&(w>=-1e-9)&(u+w<=1+1e-9)&(t>1e-6)
 seen=set();out=[]
 for k in np.where(valid)[0][np.argsort(t[valid])]:
  a=parts[ii[k]]
  if a['node']in seen:continue
  seen.add(a['node']);out.append(dict(node=a['node'],name=a['name'],owner=a['owner'],role=a['role'],material=a['material'],distanceM=float(t[k]),pointM=(E+t[k]*direction).tolist()))
  if len(out)==6:break
 return out
pixels={'left-main-a':(145,150),'left-main-b':(200,185),'right-main-a':(450,150),'right-main-b':(490,190),'small-glass-left':(90,170),'small-glass-between':(280,175),'small-glass-right':(550,170),'lower-glass-left':(138,227),'door-left':(330,196),'door-right':(370,195),'door-seam':(350,196),'wood-control':(180,245),'sign-band-control':(280,115),'world-control':(30,30)}
im=np.asarray(Image.open(frame).convert('RGB'),dtype=np.float64);Y=im@np.array([.2126,.7152,.0722])
def stats(x,y):
 a=im[y-6:y+7,x-6:x+7];v=Y[y-6:y+7,x-6:x+7];# high-frequency observed roughness, not independent noise estimate
 hp=np.abs(v[1:-1,1:-1]-(v[:-2,1:-1]+v[2:,1:-1]+v[1:-1,:-2]+v[1:-1,2:])/4)
 return dict(medianRGB=np.median(a,axis=(0,1)).tolist(),medianLuma=float(np.median(v)),lumaMedianAbsLocalLaplacian=float(np.median(hp)),p90LocalLaplacian=float(np.percentile(hp,90)),blueMinusRedMedian=float(np.median(a[:,:,2]-a[:,:,0])))
out={}
for name,(x,y)in pixels.items():
 ray=hits(x,y);out[name]=dict(pixel=[x,y],centerHits=ray,oldImagePatchStats=stats(x,y))
proof=[]
for name,expected in [('left-main-a',168),('left-main-b',168),('right-main-a',170),('right-main-b',170)]:
 x,y=pixels[name];rows=[]
 for dx,dy in [(0,0),(-6,-6),(-6,6),(6,-6),(6,6)]:
  h=hits(x+dx,y+dy);need(h and h[0]['material']==expected and h[0]['node']==(179 if expected==168 else 187),'ROI source pane five-point gate');rows.append(dict(pixel=[x+dx,y+dy],firstHit=h[0]))
 proof.append(dict(name=name,material=expected,roi13x13=[x-6,y-6,x+6,y+6],samples=rows))
result=dict(roiSourceWitnesses=proof,terminal='SOURCE_RAW_FRAME48_FACADE_MATERIAL_CAUSE_AUDIT_ONLY',sourceSceneSha=SCENE,sourceNativeSha=NATIVE,imageSha=PNG,frameReceiptSha=REC,triangleCount=len(tri),sourceOpening=next(o for o in doc['openings']if o['id']=='opening-fictional-cafe-morning-light-entry'),sourceFacade=doc['project']['facade'],rawMaterials={str(i):j['materials'][i]for i in (166,167,168,170,177)},rawRelevantNodes=[x for x in parts if x['material']in (167,168,170,177)],fixedWitnesses=out,scope='Double-sided raw surface intersections not physical optical path, no rendered material isolation or geometry/operation/adoption.')
print(json.dumps(result,ensure_ascii=False,indent=2))
