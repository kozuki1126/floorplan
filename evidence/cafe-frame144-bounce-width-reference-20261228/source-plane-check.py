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
# Expanded virtual ceiling bounce plane, no renderer. One parameter: short side 250 -> 1500mm.
p=P('/tmp/cafe-frame144-color-actual/receipt.json');assert H(p.read_bytes())=='f71ae25e66a7cbc917b1dd7ff551138f3374a8ec502800310098e919b6ab7817';r=json.loads(p.read_bytes());assert r['terminal']=='FRAME144_COLOR_REFERENCE_LOCAL_PASS_VISUAL_REVIEW_PENDING' and all(r['colorAudit']['newGates'].values())and all(r['colorAudit']['unchangedOldLighting10Gates'].values())
src=P('/tmp/cafe-frame144-light-reference/source-preflight.receipt.json');assert H(src.read_bytes())=='af5654eaacb49684fa5d69b236896308ab7c0b28e6a87d8d6d23a7fc25f8893a';pf=json.loads(src.read_bytes())
assert len(T)==191286
def clipseg(a,b,lo,hi):
 t0,t1=0.,1.
 for i in range(2):
  d=b[i]-a[i]
  if abs(d)<1e-12:
   if a[i]<lo[i] or a[i]>hi[i]:return False
  else:
   z=sorted([(lo[i]-a[i])/d,(hi[i]-a[i])/d]);t0=max(t0,z[0]);t1=min(t1,z[1])
   if t0>t1:return False
 return True
out=[]
for q in pf['newVirtualLights'][-2:]:
 assert q['kind']=='ceiling-bounce' and q['sizeMm']==[1200,250]and q['illustrativeEnergyW']==18
 e=V(q['centerMmFL']);assert abs(e[2]-2.2)<1e-12
 lo=e[:2]-[.6,.75];hi=e[:2]+[.6,.75];maybe=np.where((T[:,:,2].min(axis=1)<=e[2])&(T[:,:,2].max(axis=1)>=e[2]) & (T[:,:,:2].max(axis=1)>=lo).all(axis=1)&(T[:,:,:2].min(axis=1)<=hi).all(axis=1))[0];intersect=[]
 for i in maybe:
  t=T[i];pts=[]
  for a0,b0 in zip(t,np.roll(t,-1,axis=0)):
   aZ=a0[2]-e[2];bZ=b0[2]-e[2]
   if abs(aZ)<1e-10:pts.append(a0[:2])
   if aZ*bZ<0:pts.append((a0+(-aZ/(bZ-aZ))*(b0-a0))[:2])
  if len(pts)>=1 and any(clipseg(a,b,lo,hi)for a in pts for b in pts):intersect.append(int(i))
  # Coplanar triangles may enclose the rectangle even without edge intersection; fail closed.
  if all(abs(t[:,2]-e[2])<1e-10):intersect.append(int(i))
 assert not intersect,(q['id'],intersect)
 rays=[]
 for u in [-.5,-.25,0,.25,.5]:
  for w in [-.5,-.25,0,.25,.5]:
   origin=e+[u*1.2,w*1.5,0];g=hit(origin,[0,0,1]);assert g and g['role']=='ceiling|ceiling-fictional-cafe-P0-service-reference-v1'and abs(g['pointM'][2]-2.74)<=.00002,(q['id'],g)
   rays.append({'offset':[u,w],'originM':origin.tolist(),'up':g})
 out.append({'id':q['id'],'centerMmFL':q['centerMmFL'],'aimMmFL':q['aimMmFL'],'sizeBeforeMm':[1200,250],'sizeAfterMm':[1200,1500],'temperatureK':4500,'illustrativeEnergyW':18,'planeXYM':[lo.tolist(),hi.tolist()],'candidateTriangleBoundsCrossPlane':len(maybe),'actualSourcePlaneIntersections':intersect,'sourceUpRays':rays})
assert out[0]['planeXYM'][0][1]-out[1]['planeXYM'][1][1]>.99
print(json.dumps({'terminal':'FRAME144_BOUNCE_WIDTH_SOURCE_ONLY_PASS','sourceRawSha':pf['sourceRawSha'],'acceptedColorReceiptSha':H(p.read_bytes()),'sourceTriangleCount':len(T),'unchangedOriginalLightRaysProofSha':H(src.read_bytes()),'scope':'raw source plane and upward rays only; never render/light/installation claim','expanded':out},indent=2))
