#!/usr/bin/env python3
"""Read-only MUGI/QT300 exact raw geometry sidecar witnesses. No native mutation."""
import pathlib,struct,json,hashlib
import numpy as np
P=pathlib.Path;H=lambda b:hashlib.sha256(b).hexdigest()
R=P('/workspace/scratch/ccdb7c42ce26/floorplan-recovered-repo')
N=P('/tmp/mugi-bl039-link-v1.floorplan.json');A=P('/tmp/offline-cg-result-mugi-current1255-bl039-cg-link-v1/worker/offline-diagnostic.glb')
D=R/'src/assets/builtin/toshibatec-qt300-15-white-max419-v0.1.1-near.glb'
HST=R/'src/assets/builtin/storeexpress-61-830-18-1-white-smalltop-open-h1100-v0.1.0-near.glb'
HC=R/'assets/catalog/storeexpress-61-830-18-1-white-smalltop-open-h1100.json';DC=R/'assets/catalog/toshibatec-qt300-15-white-max419.json'
pins={N:'fbc1456089b1e93a2f6d0e686b2786abb4cb2ca394bd461a0540d9433307845b',A:'c8c44ef824794604fc908ff4bee1be57892c54fe4307a571ff729ff746cc9b09',D:'d3bf40ddd50fe883c67517f370b6a185ecd5739d0d9b474795ac09681354d88c',HST:'aa53d4ee19006db63b0d1ab9a1fcb8885e37ad247847f936833ec7d4a878e7f2',HC:'1ced967b2bd9c422ff3a211cef5ce7a3a47de4b89379d34b77528d5d6a32f630',DC:'d8296ffa5fb91580c86f338f1786bb4d351765ff8ca84b36789d332e21490802'}
for p,h in pins.items():assert H(p.read_bytes())==h
native=json.loads(N.read_bytes());host='fixture-fictional-bakery-mugi-20261227-cash';f=next(f for f in native['fixtures']if f['id']==host)
assert len(native['fixtures'])==30 and len(native['assets'])==16 and f['x']==7.05 and f['y']==10.7 and f['rotation']==180 and [f[k]for k in ('width','depth','height')]==[1.2,.6,1.1]
assert not any(x.get('supportFixtureId')==host or x.get('assetPresetId')=='toshibatec-qt300-15-white-max419' for x in native['fixtures'])
def read(path):
 b=path.read_bytes();assert struct.unpack_from('<4sII',b)==(b'glTF',2,len(b));n,k=struct.unpack_from('<I4s',b,12);assert k==b'JSON';j=json.loads(b[20:20+n]);buf=b[28+n:];ns=j['nodes']
 def acc(i):
  a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];assert 'sparse'not in a and v['buffer']==0
  dt=np.dtype({5121:'u1',5123:'<u2',5125:'<u4',5126:'<f4'}[a['componentType']]);c={'SCALAR':1,'VEC3':3}[a['type']];start=v.get('byteOffset',0)+a.get('byteOffset',0);stride=v.get('byteStride',dt.itemsize*c);assert start+stride*(a['count']-1)+dt.itemsize*c<=v.get('byteOffset',0)+v['byteLength']
  return np.ndarray((a['count'],c),dtype=dt,buffer=buf,offset=start,strides=(stride,dt.itemsize))
 def local(o):
  if 'matrix'in o:return np.array(o['matrix'],dtype=float).reshape(4,4,order='F')
  x,y,z,w=o.get('rotation',[0,0,0,1]);r=np.array([[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]])
  m=np.eye(4);m[:3,:3]=r@np.diag(o.get('scale',[1,1,1]));m[:3,3]=o.get('translation',[0,0,0]);return m
 ts=[];nodes=[];lines=[]
 def tr(i,m,role=None):
  o=ns[i];M=m@local(o);u=o.get('extras',{});role=u.get('selectableId')if u.get('selectableType')=='wall'else role
  if 'mesh'in o:
   for pr in j['meshes'][o['mesh']]['primitives']:
    if pr.get('mode',4)!=4:
     assert path==A and pr.get('mode')==1 and role=='wall-fictional-bakery-mugi-20261227-partition';lines.append(i);continue
    ps=acc(pr['attributes']['POSITION']).astype(float);x=ps@M[:3,:3].T+M[:3,3];ix=acc(pr['indices']).ravel()if 'indices'in pr else np.arange(len(x));assert len(ix)%3==0 and ix.max()<len(x)
    t=x[ix.reshape(-1,3)];ts.append(t);nodes.extend([i]*len(t))
  for c in o.get('children',[]):tr(c,M,role)
 for r in j['scenes'][j['scene']]['nodes']:tr(r,np.eye(4))
 return j,np.concatenate(ts),np.array(nodes),lines
j,t,n,lines=read(A);dj,dt,dn,dl=read(D)
assert len(t)==102162 and len(dt)==1020 and sorted(lines)==[831,833,835,843,845,848]and not dl
h=j['nodes'][904]['extras'];assert h['selectableId']==host and h['importedAssetVerifiedSha256']==pins[HST] and h['importedAssetRenderedTriangleCount']==1832 and h['importedAssetSupportSurfaceStatus']=='both-tops-excluded-reference-only'
assert h['importedAssetStaffWorktopElevationMm']==900 and h['importedAssetCustomerSmalltopElevationMm']==1100 and h['importedAssetCustomerSmalltopDepthMm']==200 and j['nodes'][908]['name']=='White_melamine'
# V1 exact local projection center (0,-100) / rotation0 on host rotation180.
center=np.array([2.85,.9,4.7]);dt=dt+center
lo=dt.min(axis=(0,1));hi=dt.max(axis=(0,1));assert np.max(abs(lo-np.array([2.6705,.9,4.56])))<1e-6 and np.max(abs(hi-np.array([3.0295,1.319,4.84])))<1e-6
def ray(tri,nodes,eye,di,limit=50):
 eye=np.array(eye);d=np.array(di);d=d/np.linalg.norm(d);t0=tri[:,0];e1=tri[:,1]-t0;e2=tri[:,2]-t0;p=np.cross(d,e2);det=np.einsum('ij,ij->i',e1,p);ok=abs(det)>1e-12;inv=np.zeros_like(det);inv[ok]=1/det[ok]
 s=eye-t0;u=np.einsum('ij,ij->i',s,p)*inv;q=np.cross(s,e1);v=q@d*inv;dist=np.einsum('ij,ij->i',e2,q)*inv
 ok&=(u>=-1e-9)&(v>=-1e-9)&(u+v<=1+1e-9)&(dist>1e-7)&(dist<=limit)
 if not np.any(ok):return None
 dist[~ok]=np.inf;i=int(np.argmin(dist));return {'node':int(nodes[i]),'distanceM':float(dist[i]),'point':(eye+d*dist[i]).tolist()}
# Full authored footprint 3×3 projections, not actual load contacts.
supports=[]
for x in [lo[0]+.001,center[0],hi[0]-.001]:
 for z in [lo[2]+.001,center[2],hi[2]-.001]:
  q=ray(t,n,[x,.91,z],[0,-1,0],.02);supports.append(dict(x=float(x),z=float(z),hit=q,passGeometry=bool(q is not None and q['node']==908 and abs(q['point'][1]-.9)<1e-6)))
# Positive-volume conservative broad phase; 0 overlaps implies no source triangles
# intersect open occupied volume (contact at FL900 intentionally excluded).
l=np.array([lo[0],.9001,lo[2]]);u=hi
intersects=np.all((t.max(axis=1)>=l)&(t.min(axis=1)<=u),axis=1)
overlap=np.unique(n[intersects]).tolist()
assert all(x['passGeometry']for x in supports)and not overlap
# Idealized role witnesses: source screen front (+GLTF Z / +planY).
screen=dt[dn==1];norm=np.cross(screen[:,1]-screen[:,0],screen[:,2]-screen[:,0]);area=np.linalg.norm(norm,axis=1)
ix=[i for i in np.argsort(-area)if norm[i,2]>1e-8][:2];assert len(ix)==2
staff=np.array([2.85,1.62,5.55]);customer=np.array([-.15,1.62,1.6])
roles=[]
for i in ix:
 for w in ((.5,.25,.25),(.25,.5,.25),(.25,.25,.5)):
  pos=np.array(w)@screen[i];d=pos-staff;n0=ray(t,n,staff,d,np.linalg.norm(d)-1e-5);q=ray(dt,dn,staff,d,np.linalg.norm(d)+1e-5)
  roles.append(dict(sample=pos.tolist(),nativeOccluder=n0,deviceFirst=q,passRole=bool(n0 is None and q is not None and q['node']==1 and abs(q['distanceM']-np.linalg.norm(d))<1e-5)))
# Customer sees the existing device's rear silhouette rather than an invented screen.
shell=dt[dn==3];norm2=np.cross(shell[:,1]-shell[:,0],shell[:,2]-shell[:,0]);areas=np.linalg.norm(norm2,axis=1)
customerWitness=[]
for i in [i for i in np.argsort(-areas)if shell[i].mean(0)[1]>1.13][:20]:
 pos=shell[i].mean(0);d=pos-customer;dist=np.linalg.norm(d);n0=ray(t,n,customer,d,dist-1e-5);q=ray(dt,dn,customer,d,dist+1e-5)
 if n0 is None and q and q['node']==3 and abs(q['distanceM']-dist)<1e-5:customerWitness.append(dict(sample=pos.tolist(),deviceFirst=q))
result=dict(terminal='PASS_STATIC_MUGI_POS_STAFF_REFERENCE_GEOMETRY_ONLY'if all(x['passRole']for x in roles)and len(customerWitness)>=1 else'HOLD_STATIC_MUGI_POS_ROLE_VISIBILITY',rawNativeSHA=pins[N],rawCGSHA=pins[A],hostNearSHA=pins[HST],deviceNearSHA=pins[D],hostCatalogSHA=pins[HC],deviceCatalogSHA=pins[DC],nativeFixtureCount=30,nativeAssetCount=16,deviceAlreadyPlaced=False,rawHostOwner=host,hostRoot=904,hostTopNode=908,hostSupportStatus=h['importedAssetSupportSurfaceStatus'],deviceSourceTriangleCount=len(dt),sourceSceneTriangleCount=len(t),excludedDisplayLineNodes=sorted(lines),candidatePlanCenterMm=[7650,11100],baseFlMm=900,topFlMm=1319,deviceWorldBBoxGLTF=[lo.tolist(),hi.tolist()],devicePoseGLTFTranslation=center.tolist(),deviceRotationDeg=0,staffScreenDirectionPlan=[0,1],supportProjectionRays=supports,openVolumeBroadPhaseOverlapNodes=overlap,staffScreenRays=roles,customerRearShellWitnesses=customerWitness,staffEyePlanMmFL=[7650,11950,1620],customerEyePlanMmFL=[4650,8000,1620],scope='geometric projection/role witness only; no native placement, support/load/electrical/operation/price/physical access/renderer admission')
print(json.dumps(result,indent=2))
