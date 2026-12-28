"""Source-only exact D raw shelf platform / product envelope / camera ray audit."""
import json,hashlib,struct,math
from pathlib import Path
import numpy as np
P=Path('/tmp/offline-cg-result-mugi-current1255-bl039-cg-link-v1/worker/offline-diagnostic.glb');J=Path('/tmp/mugi-bl039-link-v1.floorplan.json')
SHA='c8c44ef824794604fc908ff4bee1be57892c54fe4307a571ff729ff746cc9b09';JSHA='fbc1456089b1e93a2f6d0e686b2786abb4cb2ca394bd461a0540d9433307845b'
assert hashlib.sha256(P.read_bytes()).hexdigest()==SHA and hashlib.sha256(J.read_bytes()).hexdigest()==JSHA
assert hashlib.sha256(Path('/tmp/mugi-rimg-fixed-sales-render-A0-v1/receipt.json').read_bytes()).hexdigest()=='f62601f9bf461077360d3291754eb2395459d3a1ab174b20820d6163d5d63921'
assert hashlib.sha256(Path('/tmp/mugi-bl039-independent-geometry-v2.json').read_bytes()).hexdigest()=='879eecb745611ba6410cd5ab9768caa22c236e296bc5fb40fc0b64d80f638ec9'
b=P.read_bytes();assert b[:4]==b'glTF';n,t=struct.unpack_from('<II',b,12);j=json.loads(b[20:20+n]);raw=b[28+n:];N=j['nodes'];project=json.loads(J.read_text())
def acc(i):
 a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];dt=np.dtype({5126:'<f4',5123:'<u2',5125:'<u4',5121:'u1'}[a['componentType']]);nn={'SCALAR':1,'VEC3':3}[a['type']];o=v.get('byteOffset',0)+a.get('byteOffset',0)
 return np.ndarray((a['count'],nn),dtype=dt,buffer=raw,offset=o,strides=(v.get('byteStride',dt.itemsize*nn),dt.itemsize)).copy()
def matrix(q):
 if 'matrix'in q:return np.array(q['matrix']).reshape(4,4).T
 a=np.eye(4);x,y,z,w=q.get('rotation',[0,0,0,1]);a[:3,:3]=np.array([[1-2*y*y-2*z*z,2*x*y-2*z*w,2*x*z+2*y*w],[2*x*y+2*z*w,1-2*x*x-2*z*z,2*y*z-2*x*w],[2*x*z-2*y*w,2*y*z+2*x*w,1-2*x*x-2*y*y]])@np.diag(q.get('scale',[1,1,1]));a[:3,3]=q.get('translation',[0,0,0]);return a
T=[];owners=[];mats=[];shelves={};lines=[];ids=[f'fixture-fictional-bakery-mugi-20261227-bread-{k}'for k in 'abc']
def walk(i,M,owner=None):
 q=N[i];M=M@matrix(q);e=q.get('extras',{});owner=e.get('selectableId',owner)
 if q.get('name','').startswith('Imported_NKB'):
  assert owner in ids and e['importedAssetVerifiedSha256']=='a5844ca1e882d5d2708710f1dfa8aeb12e9d6836f7288e1a03933b9cd8ef622a'
  assert e['importedAssetUniformScaleMicrounits']==1000000 and e['importedAssetShelfModeledElevationsMm']==[1000,1400]
  shelves[owner]=dict(centerX=float(M[0,3]),centerZ=float(M[2,3]),sourceNode=i,sourceEnvelope=e['importedAssetModeledReferenceEnvelopeMm'],sourceSupportStatus=e['importedAssetSupportSurfaceStatus'])
 if 'mesh'in q:
  for pr in j['meshes'][q['mesh']]['primitives']:
   if pr.get('mode',4)!=4:
    assert pr['mode']==1 and q['mesh'] in (810,812,814,821,823,825) and j['accessors'][pr['attributes']['POSITION']]['count']==24;lines.append(dict(node=i,mesh=q['mesh'],mode=1,positions=24));continue
   p=acc(pr['attributes']['POSITION']);ix=(acc(pr['indices']).reshape(-1,3)if 'indices'in pr else np.arange(len(p)).reshape(-1,3));v=(np.c_[p,np.ones(len(p))]@M.T)[:,:3];tt=v[ix]
   T.extend(tt);owners.extend([owner]*len(tt));mats.extend([q.get('name','')]*len(tt))
 for k in q.get('children',[]):walk(k,M,owner)
for r in j['scenes'][0]['nodes']:walk(r,np.eye(4))
t=np.array(T);assert len(t)==102162 and set(shelves)==set(ids) and len(lines)==6;owners=np.array(owners,dtype=object);mats=np.array(mats,dtype=object)
lo=t.min(1);hi=t.max(1);e1=t[:,1]-t[:,0];e2=t[:,2]-t[:,0]
def first(origin,direction,maxdist):
 direction=np.asarray(direction,float);direction=direction/np.linalg.norm(direction);origin=np.asarray(origin,float)
 end=origin+direction*maxdist;mask=np.all((hi>=np.minimum(origin,end)-1e-8)&(lo<=np.maximum(origin,end)+1e-8),axis=1);ii=np.flatnonzero(mask)
 if not len(ii):return None
 h=np.cross(np.broadcast_to(direction,e2[ii].shape),e2[ii]);det=(e1[ii]*h).sum(1);ok=np.abs(det)>1e-12;inv=np.zeros_like(det);inv[ok]=1/det[ok];s=origin-t[ii,0];u=(s*h).sum(1)*inv;q=np.cross(s,e1[ii]);v=q@direction*inv;d=(e2[ii]*q).sum(1)*inv
 good=np.flatnonzero(ok&(u>=-1e-8)&(v>=-1e-8)&(u+v<=1+1e-8)&(d>=0)&(d<=maxdist))
 if not len(good):return None
 k=good[np.argmin(d[good])];idx=int(ii[k]);return dict(triangle=idx,owner=owners[idx],mesh=mats[idx],distance=float(d[k]),xyz=(origin+d[k]*direction).tolist())
# Exactly two broad top surface triangles each shelf; source bounds and support FL.
for owner,s in shelves.items():
 for face in (1.,1.4):
  m=(owners==owner)&(mats=='wood')&(np.ptp(t[:,:,1],axis=1)<1e-6)&(abs(t[:,0,1]-face)<1e-6)&(np.cross(e1,e2)[:,1]>0)
  tt=t[m];assert len(tt)==2;area=np.linalg.norm(np.cross(tt[:,1]-tt[:,0],tt[:,2]-tt[:,0]),axis=1).sum()/2
  assert abs(area-.3584)<1e-6;box=[tt.reshape(-1,3).min(0).tolist(),tt.reshape(-1,3).max(0).tolist()]
  s.setdefault('platforms',[]).append(dict(height=face,areaM2=float(area),box=box,triangleIndices=np.flatnonzero(m).tolist()))
# 2 rows ×4 individually original non-SKU props per shelf. Bounds under 1.5, no route/floor mutation.
# Bread outer geometry authored plan only; no claim of retail sale, actual food or support.
specs={'round_roll':(.180,.125,.085),'elongated_loaf':(.218,.115,.088),'paper_sleeve':(.190,.115,.080)}
props=[]
for k,owner in enumerate(ids[1:]):
 s=shelves[owner]
 for level in range(2):
  platform=s['platforms'][level];f=platform['height']
  for row,zz in enumerate((0.005,.145)): # actual shelf center offset +.08; both inside, front row +Z faces customer
   for col,xx in enumerate((-.37,-.125,.125,.37)):
    role=('round_roll','elongated_loaf','paper_sleeve')[(col+row*2+k+level)%3];w,d,h=specs[role]
    x=s['centerX']+xx;z=s['centerZ']+zz;Y=f+.001
    low=np.array([x-w/2,Y,z-d/2]);high=np.array([x+w/2,Y+h,z+d/2])
    a,b=np.array(platform['box']);assert low[0]>=a[0]+.018 and high[0]<=b[0]-.018 and low[2]>=a[2]+.018 and high[2]<=b[2]-.018
    assert high[1]<=1.5-.01 and (level==1 or high[1]<1.37)
    # Conservative full source triangle AABB non-overlap; no SAT relaxation needed.
    mask=np.all((hi>=low+1e-6)&(lo<=high-1e-6),axis=1);assert not mask.any(),(owner,level,row,col,np.flatnonzero(mask).tolist())
    hits=[]
    for u in (-.4,0,.4):
     for v in (-.4,0,.4):
      q=first((x+w*u,Y+.001,z+d*v),(0,-1,0),.005);assert q and q['owner']==owner and q['mesh']=='wood' and abs(q['xyz'][1]-f)<1e-6,q;hits.append(q)
    props.append(dict(id=f'CG_ONLY_BREAD_REFERENCE_{k+1}_{level+1}_{row+1}_{col+1}',host=owner,role=role,platformFL=f,centerXYZglTF=[x,Y+h/2,z],boxGlTF=[low.tolist(),high.tolist()],worldBlenderCenter=[x,-z,Y+h/2],widthDepthHeight=[w,d,h],supportRays=hits))
assert len(props)==32
for i,p in enumerate(props):
 a,b=np.array(p['boxGlTF'])
 for q in props[:i]:
  c,d=np.array(q['boxGlTF']);assert not np.all(np.minimum(b,d)-np.maximum(a,c)>1e-7)
# Frozen prior D t6.5 actual source camera; raw first-hit to front-face center and viewport.
cam=json.loads(Path('/tmp/mugi-rimg-fixed-sales-render-A0-v1/receipt.json').read_text())['pose'];eye=np.array([cam['blenderEyeM'][0],cam['blenderEyeM'][2],-cam['blenderEyeM'][1]]);target=np.array([cam['blenderTargetM'][0],cam['blenderTargetM'][2],-cam['blenderTargetM'][1]])
direction=(target-eye)/np.linalg.norm(target-eye);right=np.cross(direction,(0,1,0));right=right/np.linalg.norm(right);up=np.cross(right,direction);tanH=36/(2*24);tanV=tanH*9/16
for p in props:
 a,b=np.array(p['boxGlTF']);c=(a+b)/2;c[2]=b[2];v=c-eye;r=np.linalg.norm(v);z=v@direction;x=v@right/(z*tanH);y=v@up/(z*tanV);hit=first(eye,v,r-.003)
 p['cameraEvidence']=dict(ndc=[float(x),float(y)],sourceBeforeCenter=hit,sourceRayClear=hit is None,onscreen=bool(abs(x)<=1 and abs(y)<=1))
print(json.dumps(dict(terminal='PASS_STATIC_BREAD1_ENVELOPES_RAW_SUPPORT_ONLY_NOT_ACTUAL',sourceGLBSHA=SHA,sourceProjectSHA=JSHA,sourceTriangles=len(t),sourceLinePrimitives=lines,shelves=shelves,props=props,visibility=dict(rawSourceRayClear=sum(p['cameraEvidence']['sourceRayClear'] for p in props),onscreen=sum(p['cameraEvidence']['onscreen']for p in props),visibleSourceClear=sum(p['cameraEvidence']['sourceRayClear']and p['cameraEvidence']['onscreen']for p in props),camera=cam),scope='original fictional generic bread silhouette illustrations, not actual edible product or hygiene design, CG-only; 288 exact downward source support rays, no new shelves or loose food, no SKU/stock/price/hygiene/operation/loading claim'),indent=2))
