import pathlib,json,struct,hashlib,math,collections
import numpy as np
P=pathlib.Path;H=lambda b:hashlib.sha256(b).hexdigest()

def V(p):return np.asarray([p[0]/1000-4.5,5.75-p[1]/1000,p[2]/1000])
def unit(a):return a/np.linalg.norm(a)
T=[];ids=[];rows=[]
def add(path,pin,reference=None,pos=None,rotate=False):
 b=P(path).read_bytes();assert H(b)==pin;n=struct.unpack_from('<I',b,12)[0];g=json.loads(b[20:20+n]);bb=b[28+n:]
 def acc(i):
  a=g['accessors'][i];v=g['bufferViews'][a['bufferView']];dt=np.dtype({5126:'<f4',5125:'<u4',5123:'<u2',5121:'u1'}[a['componentType']]);k={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}[a['type']];off=v.get('byteOffset',0)+a.get('byteOffset',0);return np.ndarray((a['count'],k),dtype=dt,buffer=bb,offset=off,strides=(v.get('byteStride',dt.itemsize*k),dt.itemsize)).copy()
 def rec(i,m,props):
  n=g['nodes'][i];assert not any(k in n for k in ('translation','rotation','scale'));m=m@np.asarray(n.get('matrix',np.eye(4).T.ravel())).reshape(4,4).T;props={**props,**n.get('extras',{})}
  if 'mesh'in n:
   for p in g['meshes'][n['mesh']]['primitives']:
    if p.get('mode',4)!=4:continue
    a=acc(p['attributes']['POSITION']).astype(float)@m[:3,:3].T+m[:3,3];a=a[:,[0,2,1]];a[:,1]*=-1
    if rotate:a[:,:2]*=-1
    if pos is not None:a+=V(pos)
    ii=acc(p['indices']).ravel().reshape(-1,3) if 'indices'in p else np.arange(len(a)).reshape(-1,3);t=a[ii];T.append(t);ids.extend([len(rows)]*len(t));name=n.get('name','');role=('cg-reference|'+reference+'|'+name)if reference else str(props.get('selectableType',props.get('facadeRole','unclassified')))+'|'+str(props.get('selectableId',props.get('sourceOpeningId',props.get('sourceWallId'))));rows.append({'node':i,'name':name,'role':role})
  for c in n.get('children',[]):rec(c,m,props)
 for root in g['scenes'][g.get('scene',0)]['nodes']:rec(root,np.eye(4),{})
add('/tmp/offline-cg-result-xfx3-off-passive-v1/worker/offline-diagnostic.glb','88ba7c09f2f5820cac7f1ffb84ff758eb904099a9132c6bcd7a6124c9d8defc0')
T=np.concatenate(T);ids=np.asarray(ids);v=T[:,0];a=T[:,1]-v;b=T[:,2]-v
def hit(e,d):
 d=unit(d);p=np.cross(d,b);det=np.sum(a*p,axis=1);ok=np.abs(det)>1e-10;inv=np.divide(1.,det,out=np.zeros_like(det),where=ok);s=e-v;u=inv*np.sum(s*p,axis=1);q=np.cross(s,a);w=inv*np.sum(d*q,axis=1);dist=inv*np.sum(b*q,axis=1);ok&=(u>=-1e-9)&(w>=-1e-9)&(u+w<=1+1e-9)&(dist>1e-5);ii=np.where(ok)[0]
 if not len(ii):return None
 j=ii[np.argmin(dist[ii])];return {**rows[ids[j]],'distanceM':float(dist[j]),'pointM':(e+dist[j]*d).tolist()}
# Fictional design option: two source-backed FYY56024K body reservations, not placement or geometry.
p=P('/tmp/cafe-frame144-color-actual/receipt.json');assert H(p.read_bytes())=='f71ae25e66a7cbc917b1dd7ff551138f3374a8ec502800310098e919b6ab7817';rr=json.loads(p.read_bytes());pose=rr['frames'][1]['pose']
native=P('/tmp/cafe-p0-ceil1-xfx3-native-source/cafe-P0-CEIL1-XFX3-off-reference.floorplan.json');assert H(native.read_bytes())=='c6a7a620c9a3081c91dd5becc7720b82d54da035b1cfee9a50133730572029e8';j=json.loads(native.read_bytes());assert len(j['ceilings'])==1;ce=j['ceilings'][0]
assert ce['elevation']==2.74

ey=np.array(pose['blenderEyeM']);f=np.array(pose['blenderForward']);up=np.array(pose['blenderUp']);right=unit(np.cross(f,up))
res=[]
for y in [7000,9500]:
 center=V([4500,y,2270.5]);lo=center-np.array([.578,.134,.0305]);hi=center+np.array([.578,.134,.0305])
 cand=np.where((T.max(axis=1)>=lo).all(axis=1)&(T.min(axis=1)<=hi).all(axis=1))[0];assert len(cand)==0,(y,len(cand))
 corners=[np.array([a,b,c])for a in (lo[0],hi[0])for b in (lo[1],hi[1])for c in (lo[2],hi[2])];ndc=[];rays=[]
 for v0 in [center,*corners]:
  d=v0-ey;z=f@d;assert z>0;ndc.append([float((right@d)/(z*.75)),float((up@d)/(z*.75*360/640))]);g=hit(ey,d);rays.append({'pointM':v0.tolist(),'sourceBeforeBody':bool(g and g['distanceM']<np.linalg.norm(d)-.00002),'firstSourceHit':g})
 res.append({'centerMmFL':[4500,y,2270.5],'bodyBoundsM':[lo.tolist(),hi.tolist()],'rawTriangleAabbOverlap':len(cand),'ndcBounds':[np.min(ndc,axis=0).tolist(),np.max(ndc,axis=0).tolist()],'sourceCameraRays':rays,'cameraVisibleAll9':not any(x['sourceBeforeBody']for x in rays)})
print(json.dumps({'terminal':'FYY56024K_FICTIONAL_BODY_RESERVED_SOURCE_ONLY','sourceSHA':H(native.read_bytes()),'colorReceiptSHA':H(p.read_bytes()),'sourceRawSHA':'88ba7c09f2f5820cac7f1ffb84ff758eb904099a9132c6bcd7a6124c9d8defc0','sourceTriangleCount':len(T),'bodyReservation':[1156,268,61],'dropReferenceMm':500,'ceilingFLmm':2740,'bodyBottomFLmm':2240,'bodyTopFLmm':2301,'ceilingAboveBodyGapMm':439,'ceilingSource':ce,'sourceBodyReservations':res,'scope':'body envelope / camera source rays only; no fixture geometry, registration, support, clearance, photometry or installation admission'},indent=2))
