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
pixels={'counter-body-center':(125,265),'counter-body-left':(70,270),'counter-smalltop-front':(120,212),'counter-smalltop-top':(160,208),'counter-side':(210,250),'counter-plinth-low':(120,343),'counter-lower-front':(120,335),'pickup-front':(480,258),'pickup-top':(500,234),'pickup-undershelf':(490,306),'floor-control':(300,306),'wall-control':(350,128)}
im=np.asarray(Image.open(frame).convert('RGB'),dtype=np.float64);Y=im@np.array([.2126,.7152,.0722])
def stats(x,y):
 a=im[y-6:y+7,x-6:x+7];v=Y[y-6:y+7,x-6:x+7];# high-frequency observed roughness, not independent noise estimate
 hp=np.abs(v[1:-1,1:-1]-(v[:-2,1:-1]+v[2:,1:-1]+v[1:-1,:-2]+v[1:-1,2:])/4)
 return dict(medianRGB=np.median(a,axis=(0,1)).tolist(),medianLuma=float(np.median(v)),lumaMedianAbsLocalLaplacian=float(np.median(hp)),p90LocalLaplacian=float(np.percentile(hp,90)),blueMinusRedMedian=float(np.median(a[:,:,2]-a[:,:,0])))
out={}
for name,(x,y)in pixels.items():
 ray=hits(x,y);out[name]=dict(pixel=[x,y],centerHits=ray,oldImagePatchStats=stats(x,y))
def project(p):
 d=np.asarray(p)-E;z=d@F;return [320*(1+float(d@R)/(HF*z)),180*(1-float(d@U)/(VF*z))]
# Component-level source projection; weld vertices within same raw role by exact float32 world positions (rounded 1nm for numerical duplicates).
components=[]
for part_index,part in enumerate(parts):
 if part['owner'] not in ('fixture-fictional-cafe-service-redesign-bl005-reference','fixture-fictional-cafe-morning-light-pickup-table-reference') or part['material']not in (237,238,219,218,217):continue
 tt=tri[ii==part_index];parent=list(range(len(tt)));seen={}
 def rep(i):
  while parent[i]!=i:parent[i]=parent[parent[i]];i=parent[i]
  return i
 for i,t in enumerate(tt):
  for p0 in t:
   k=tuple(np.round(p0,9))
   if k in seen:parent[rep(i)]=rep(seen[k])
   else:seen[k]=i
 groups={}
 for i in range(len(tt)):groups.setdefault(rep(i),[]).append(i)
 for ix in groups.values():
  pp=tt[ix].reshape(-1,3);pv=np.array([project(a)for a in pp]);lo=pp.min(0);hi=pp.max(0)
  components.append(dict(owner=part['owner'],node=part['node'],name=part['name'],material=part['material'],triangles=len(ix),boundsM=[lo.tolist(),hi.tolist()],projectedBoundsPx=[pv.min(0).tolist(),pv.max(0).tolist()]))
# Exact 48 target apron triangles; every selected source vertex lies in original z810..848.6, four distinct source boxes.
selected=[]
for i,q in enumerate(parts):
 if q['node']!=1029:continue
 tt=tri[ii==i];need(len(tt)==808,'exact source 808 frame triangles')
 for k,z in enumerate(tt):
  lo=z.min(0);hi=z.max(0)
  if lo[2]>=.809999 and hi[2]<=.848601:selected.append(k)
need(len(selected)==48,'four twelve-triangle apron parts only')
patches=[]
for x in [440,470,500,530,560,580]:
 row={}
 for key,y,node,mi in [('target',244,1029,218),('topControl',238,1030,219)]:
  samples=[]
  for yy in range(y-1,y+2):
   for xx in range(x-1,x+2):
    h=hits(xx,yy);need(h and h[0]['node']==node and h[0]['material']==mi,'exact apron/top ray')
    if key=='target':need(h[0]['triangleBoundsM'][0][2]>=.809999 and h[0]['triangleBoundsM'][1][2]<=.848601,'target actual apron not leg')
    samples.append(dict(pixel=[xx,yy],node=h[0]['node'],material=h[0]['material'],pointM=h[0]['pointM'],distanceM=h[0]['distanceM']))
  row[key]=dict(center=[x,y],rays=samples,medianLuma=float(np.median(Y[y-1:y+2,x-1:x+2])))
 patches.append(row)
result=dict(apronSourceTriangleIndices=selected,apronCandidateTriangleCount=48,frameOtherTriangles=760,apronTopFixedPatches=patches,terminal='SOURCE_RAW_FRAME228_COUNTER_GEOMETRY_MATERIAL_AUDIT_ONLY',sourceSceneSha=SCENE,sourceNativeSha=NATIVE,imageSha=PNG,frameReceiptSha=REC,triangleCount=len(tri),fixtures=[q for q in doc['fixtures']if q['id'] in ('fixture-fictional-cafe-service-redesign-bl005-reference','fixture-fictional-cafe-morning-light-pickup-table-reference')],sourceMaterials={str(i):j['materials'][i]for i in (216,217,218,219,237,238,239,240,241)},sourceParts=[q for q in parts if q['owner'] in ('fixture-fictional-cafe-service-redesign-bl005-reference','fixture-fictional-cafe-morning-light-pickup-table-reference')],sourceComponents=[q for q in components if q['material'] in (237,238,219) or (q['material']==218 and q['boundsM'][0][2]>.8)],fixedWitnesses={k:dict(pixel=v['pixel'],centerHits=v['centerHits'][:2],oldImagePatchStats=v['oldImagePatchStats'])for k,v in out.items()},scope='Double-sided raw geometry first-hit only; no renderer/optical/physical installation claim.')
print(json.dumps(result,ensure_ascii=False,separators=(',',':')))
