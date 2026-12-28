import hashlib,json,math,struct,sys
from pathlib import Path
import numpy as np
from PIL import Image
SCENE='88ba7c09f2f5820cac7f1ffb84ff758eb904099a9132c6bcd7a6124c9d8defc0';NATIVE='c6a7a620c9a3081c91dd5becc7720b82d54da035b1cfee9a50133730572029e8';PNG='2db4ed65e6d3987160730800f0a1f6e3ba502f8b6133d42e0bb788faf658e8c9';REC='8b1010a6ed76db7a1cf55df0a641aac5c9e52ff07c8a85d55dff946530ed6964'
P=Path;H=lambda b:hashlib.sha256(b).hexdigest()
def need(x,m):
 if not x:raise ValueError(m)
raw=P('/tmp/offline-cg-result-xfx3-off-passive-v1/worker/offline-diagnostic.glb');native=P('/tmp/cafe-p0-ceil1-xfx3-native-source/cafe-P0-CEIL1-XFX3-off-reference.floorplan.json');frame=P('/tmp/cafe-xfx3-cinematic264-representative-stills-actual/candidate-frame-000228.png');receipt=P('/tmp/cafe-xfx3-cinematic264-representative-stills-actual/receipt.json')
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
p=next(x['pose']for x in json.loads(receipt.read_bytes())['frames']if x['index']==228);need(p['index']==228 and p['shotId']=='checkout-medium','frame228 fixed')
E=np.array(p['blenderEyeM']);F=np.array(p['blenderForward']);U=np.array(p['blenderUp']);R=np.cross(F,U);HF=math.tan(math.radians(p['lens']['horizontalFovDeg'])/2);VF=math.tan(math.radians(p['lens']['verticalFovDeg'])/2)
def hits(x,y):
 direction=F+R*((x+.5)/320-1)*HF+U*(1-(y+.5)/180)*VF;direction/=np.linalg.norm(direction)
 q=np.cross(direction,e2);det=np.einsum('ij,ij->i',e1,q);good=np.abs(det)>1e-10;inv=np.divide(1,det,out=np.zeros_like(det),where=good);tv=E-v0;u=np.einsum('ij,ij->i',tv,q)*inv;z=np.cross(tv,e1);w=(z@direction)*inv;t=np.einsum('ij,ij->i',e2,z)*inv;valid=good&(u>=-1e-9)&(w>=-1e-9)&(u+w<=1+1e-9)&(t>1e-6)
 seen=set();out=[]
 for k in np.where(valid)[0][np.argsort(t[valid])]:
  a=parts[ii[k]]
  if a['node']in seen:continue
  seen.add(a['node']);out.append(dict(node=a['node'],name=a['name'],owner=a['owner'],role=a['role'],material=a['material'],distanceM=float(t[k]),pointM=(E+t[k]*direction).tolist(),triangleBoundsM=[tri[k].min(0).tolist(),tri[k].max(0).tolist()]))
  if len(out)==6:break
 return out
def project(q):
 d=np.asarray(q)-E;z=float(d@F);return [320*(1+float(d@R)/(HF*z)),180*(1-float(d@U)/(VF*z))]
im=np.asarray(Image.open(frame).convert('RGB'),dtype=float);Y=im@np.array([.2126,.7152,.0722])
rows=[]
# 150-mm authored horizontal plank source seams on fixed world grid.
for x in [.1,.5,.9]:
 for k in range(8,65):
  y=-5.75+.15*k
  a=project([x,y,0]);b=project([x,y+.15,0]);c=project([x,y+.00439453125,0])
  if not (235<=a[0]<=400 and 260<=a[1]<=345):continue
  pix=[int(round(q-.5))for q in a];h=hits(*pix)
  if not h or h[0]['node']!=2:continue
  # Geometric first hit at seam sample & horizontal offset actual floor; no B image inspected.
  hs=[hits(pix[0]+dx,pix[1]+dy)for dx,dy in [(0,-1),(0,0),(0,1)]]
  if any(not q or q[0]['node']!=2 for q in hs):continue
  rows.append(dict(worldSeamM=[x,y,0],projectedPixel=a,pixel=pix,projectedBoardPitchPx=float(np.linalg.norm(np.array(b)-a)),projectedStrokeWidthPx=float(np.linalg.norm(np.array(c)-a)),centerFloorPointM=h[0]['pointM'],firstHitAll3Floor=True))
print(json.dumps(dict(terminal='STATIC_RAW_OAK_PLANK_SEAM_PROJECTION_ONLY',rawSceneSHA=SCENE,nativeSHA=NATIVE,framePNG=PNG,sourceBoardPitchM=.15,sourceSeamStrokeM=1.25/512*1.8,rows=rows,boardPitchRangePx=[min(q['projectedBoardPitchPx']for q in rows),max(q['projectedBoardPitchPx']for q in rows)],strokeWidthRangePx=[min(q['projectedStrokeWidthPx']for q in rows),max(q['projectedStrokeWidthPx']for q in rows)],scope='Original raw double-sided first-hit; source geometry and camera only, not image contrast or actual optical quality.'),separators=(',',':')))