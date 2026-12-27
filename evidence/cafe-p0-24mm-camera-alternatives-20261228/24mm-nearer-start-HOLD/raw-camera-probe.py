import json,hashlib,struct,sys,math,collections
from pathlib import Path
import numpy as np
F=Path(sys.argv[1]); R=Path(sys.argv[2]); raw=F.read_bytes(); sha=lambda b:hashlib.sha256(b).hexdigest(); H=sha(raw); assert H=='e77fedb4f4006d9e1fbc4d0bef5c45f73d8b9591c65eb5cfd9bb57f6ebc2aa9d'
receipt=json.loads(R.read_bytes()); assert receipt['terminal']=='OFFLINE_NODE_SKIA_SOURCE_EXPORT_DIAGNOSTIC_ONLY' and receipt['output']['fileSha']==H and receipt['nativeSha']=='6d79768dc06785927d97f591312f07176808b032731319db66b648f87de9b244' and receipt['canonicalSha']=='641ed633a374cdc409e2581ef3ec1819cd9811e68464cd37e5dd1c2f96a3826d' and len(receipt['fixtureRows'])==31 and len(receipt['assetRoster'])==13 and not any(receipt[k] for k in ('rendererAdmission','videoAdmission','packageAdmission'))
assert receipt['cgEvidence']['registeredCeilingIds']==[] and receipt['cgEvidence']['includedCeilingIds']==[] and len(receipt['cgEvidence']['removedPlanningRows'])==11
assert raw[:4]==b'glTF' and struct.unpack_from('<II',raw,4)==(2,len(raw))
l,t=struct.unpack_from('<II',raw,12);assert t==0x4e4f534a; j=json.loads(raw[20:20+l]);bl,bt=struct.unpack_from('<II',raw,20+l);assert bt==0x004e4942;buf=memoryview(raw)[28+l:28+l+bl]
assert len(j['buffers'])==1 and not j.get('animations') and not j.get('skins')
def acc(i):
 a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];assert 'sparse' not in a and v.get('buffer',0)==0 and not a.get('normalized',False)
 n={'SCALAR':1,'VEC3':3}[a['type']];dt=np.dtype({5126:'<f4',5125:'<u4',5123:'<u2',5121:'u1'}[a['componentType']]);off=v.get('byteOffset',0)+a.get('byteOffset',0);stride=v.get('byteStride',n*dt.itemsize)
 return np.ndarray((a['count'],n),dtype=dt,buffer=buf,offset=off,strides=(stride,dt.itemsize)).copy()
def mat(n):
 if 'matrix' in n:return np.asarray(n['matrix'],float).reshape((4,4),order='F')
 x,y,z,w=n.get('rotation',[0,0,0,1]);m=np.eye(4);m[:3,:3]=np.array([[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]])@np.diag(n.get('scale',[1,1,1]));m[:3,3]=n.get('translation',[0,0,0]);return m
target='fixture-fictional-cafe-service-redesign-bl005-reference'; groups=[];line_count=0;line_segments=0;visited=set(); target_nodes=[]
def visit(i,parent,props):
 global line_count,line_segments
 assert i not in visited;visited.add(i);n=j['nodes'][i];w=parent@mat(n);extras=n.get('extras',{});props={**props,**{k:v for k,v in extras.items() if k in ['selectableType','selectableId','facadeRole','sourceOpeningId','sourceWallId','importedAssetVerifiedSha256']}}
 if extras.get('selectableId')==target and extras.get('importedAssetVerifiedSha256'):target_nodes.append((i,extras))
 for k,p in enumerate(j['meshes'][n['mesh']]['primitives'] if 'mesh' in n else []):
  mode=p.get('mode',4)
  if mode==1:line_count+=1;line_segments+=(j['accessors'][p['indices']]['count'] if 'indices' in p else j['accessors'][p['attributes']['POSITION']]['count'])//2;continue
  assert mode==4 and not p.get('targets') and not p.get('extensions')
  a=acc(p['attributes']['POSITION']).astype(float);a=a@w[:3,:3].T+w[:3,3];idx=acc(p['indices']).reshape(-1).astype(int) if 'indices'in p else np.arange(len(a)); assert len(idx)%3==0
  t=a[idx.reshape(-1,3)];g={'node':i,'name':n.get('name',f'node-{i}'),'role':props.get('selectableType',props.get('facadeRole','unclassified')),'sourceId':props.get('selectableId',props.get('sourceOpeningId',props.get('sourceWallId'))),'material':j['materials'][p['material']].get('name','') if 'material' in p else '', 'tris':t}
  g['lo']=t.min((0,1));g['hi']=t.max((0,1));g['v0']=t[:,0];g['e1']=t[:,1]-t[:,0];g['e2']=t[:,2]-t[:,0];groups.append(g)
 for c in n.get('children',[]):visit(c,w,props)
for i in j['scenes'][j.get('scene',0)]['nodes']:visit(i,np.eye(4),{})
assert len(target_nodes)==1;tex=target_nodes[0][1];assert tex['importedAssetVerifiedSha256']=='aa53d4ee19006db63b0d1ab9a1fcb8885e37ad247847f936833ec7d4a878e7f2' and tex['importedAssetRotationMilliDegrees']==0 and tex['importedAssetFrontCorrectionMilliDegrees']==180000 and tex['importedAssetStaffWorktopElevationMm']==900 and tex['importedAssetCustomerSmalltopElevationMm']==1100
lo=np.array([g['lo'] for g in groups]);hi=np.array([g['hi'] for g in groups])
def unit(v):return v/np.linalg.norm(v)
def plan(v):
 x,y,z=v;return np.array([x/1000-4.5,z/1000,y/1000-5.75])
def unplan(v):return [(float(v[0])+4.5)*1000,(float(v[2])+5.75)*1000,float(v[1])*1000]
def bounds(g):return [unplan(g['lo']),unplan(g['hi'])]
def ray(o,d,maxd=100):
 d=unit(d); aa=np.empty_like(lo);bb=np.empty_like(hi); nz=np.abs(d)>1e-12
 aa[:,nz]=(lo[:,nz]-o[nz])/d[nz];bb[:,nz]=(hi[:,nz]-o[nz])/d[nz];aa[:,~nz]=-np.inf;bb[:,~nz]=np.inf
 valid=np.all((o[~nz]>=lo[:,~nz]-1e-10)&(o[~nz]<=hi[:,~nz]+1e-10),axis=1) if np.any(~nz) else np.ones(len(lo),bool)
 t0=np.maximum(np.minimum(aa,bb).max(axis=1),0);t1=np.minimum(np.maximum(aa,bb).min(axis=1),maxd)
 indices=np.where(valid&(t1+1e-10>=t0))[0];indices=indices[np.argsort(t0[indices],kind='stable')]
 best=maxd; hit=None
 for i in indices:
  if t0[i]>best+1e-10:break
  g=groups[i];v0,e1,e2=g['v0'],g['e1'],g['e2'];h=np.cross(d,e2);det=np.einsum('ij,ij->i',e1,h);valid=np.abs(det)>1e-12
  inv=np.divide(1.,det,out=np.zeros_like(det),where=valid);s=o-v0;u=inv*np.einsum('ij,ij->i',s,h);q=np.cross(s,e1);v=inv*(q@d);t=inv*np.einsum('ij,ij->i',e2,q)
  ok=valid&(u>=-1e-9)&(v>=-1e-9)&(u+v<=1+1e-9)&(t>1e-8)&(t<best)
  if np.any(ok):
   n=int(np.argmin(np.where(ok,t,np.inf)));best=float(t[n]);hit={'distanceM':best,'pointPlanMmFL':unplan(o+d*best),'node':g['node'],'mesh':g['name'],'role':g['role'],'sourceId':g['sourceId'],'material':g['material']}
 return hit
def segdist(p,a,b):
 v=b-a;v2=np.einsum('ij,ij->i',v,v);s=np.divide(np.einsum('ij,ij->i',p-a,v),v2,out=np.zeros_like(v2),where=v2>1e-20);q=a+np.clip(s,0,1)[:,None]*v;return np.einsum('ij,ij->i',p-q,p-q)
def nearest(o):
 boxdist=np.linalg.norm(np.maximum(np.maximum(lo-o,o-hi),0),axis=1);inds=np.argsort(boxdist,kind='stable');best=float('inf');w=None
 for i in inds:
  if boxdist[i]>=best:break
  g=groups[i];a,b,c=g['tris'].transpose((1,0,2));e=b-a;f=c-a;s=o-a;ee=np.einsum('ij,ij->i',e,e);ff=np.einsum('ij,ij->i',f,f);ef=np.einsum('ij,ij->i',e,f);se=np.einsum('ij,ij->i',s,e);sf=np.einsum('ij,ij->i',s,f);det=ee*ff-ef*ef;u=np.divide(se*ff-sf*ef,det,out=np.zeros_like(det),where=det>1e-20);v=np.divide(sf*ee-se*ef,det,out=np.zeros_like(det),where=det>1e-20);q=a+u[:,None]*e+v[:,None]*f;dd=np.einsum('ij,ij->i',o-q,o-q);inside=(det>1e-20)&(u>=0)&(v>=0)&(u+v<=1);dist=np.minimum(np.where(inside,dd,np.inf),np.minimum(np.minimum(segdist(o,a,b),segdist(o,b,c)),segdist(o,c,a)));val=float(np.sqrt(dist.min()))
  if val<best:best=val;w={'distanceM':best,'node':g['node'],'mesh':g['name'],'role':g['role'],'sourceId':g['sourceId']}
 return w
def lens(eye,targetp):
 f=unit(targetp-eye);r=unit(np.cross(f,[0,1,0]));u=unit(np.cross(r,f));return f,r,u
tg=[g for g in groups if g['sourceId']==target];assert sum(len(g['tris']) for g in tg)==1832 and len(tg)==5
# fixed original route-based prospective eye/aim, no observed result used to vary thresholds.
start=np.array([4600,5700,1620]);end=np.array([3550,5400,1620]);aim=np.array([3550,4050,800]);FOV=36/(2*24);VFOV=FOV*9/16
def pose(t):s=t*t*(3-2*t);return start+(end-start)*s
# New independently preregistered start; preserve 24mm HOLD and original 26mm path. 5x3 regular rays (including centre),
# separate exact near-frustum center/corners. No rendered pixel or occlusion cert.
frames=[];counts=collections.Counter();raycounts=collections.Counter();mind=float('inf');near_hits=0;center_non=0;minfit=1.; maxfit=-1.; clipall=True
for i in range(96):
 eplan=pose(i/96);assert 350<=eplan[0]<=5650 and 5150<=eplan[1]<=6350
 e=plan(eplan);ta=plan(aim);f,r,u=lens(e,ta);ne=nearest(e);mind=min(mind,ne['distanceM']);h=ray(e,f);counts[(h or {}).get('sourceId') or (h or {}).get('mesh') or 'miss']+=1;center_non+=not h or h['sourceId']!=target
 near=[]
 for xx,yy in [(0,0),(-1,-1),(-1,1),(1,-1),(1,1)]:
  nh=ray(e,f+r*(xx*FOV)+u*(yy*VFOV),.35)
  if nh:near.append(nh)
 near_hits+=len(near)
 # 15 fixed sampled projected rays, categorized by real node ancestry
 rr=[]
 for yy in [-.66,0,.66]:
  for xx in [-.8,-.4,0,.4,.8]:
   rh=ray(e,f+r*(xx*FOV)+u*(yy*VFOV)); key='checkout' if rh and rh['sourceId']==target else ((rh or {}).get('role') or 'miss');raycounts[key]+=1;rr.append({'uv':[xx,yy],'firstHit':rh})
 # exact project all source target triangles; report geometric bounding box and clip, not visible image area.
 v=np.concatenate([g['tris'].reshape(-1,3) for g in tg]);dv=v-e;d=dv@f;px=(dv@r)/(d*FOV);py=(dv@u)/(d*VFOV);clip=bool(np.all((d>.05)&(np.abs(px)<=1)&(np.abs(py)<=1)));clipall&=clip
 frame={'frame':i,'eyePlanMmFL':eplan.tolist(),'aimPlanMmFL':aim.tolist(),'nearestSurface':ne,'centerFirstHit':h,'nearFrustumHits':near,'targetProjectedNdcBounds':[float(px.min()),float(py.min()),float(px.max()),float(py.max())],'targetAllVertsInsideFrustum':clip,'fixedGridRays':rr,'targetRayCount':sum(bool(x['firstHit'] and x['firstHit']['sourceId']==target) for x in rr)}
 frames.append(frame)
# 40Hz sampled continuous path segment ray, exact end included; each step <50mm
segmentHits=[];maxstep=0
for i in range(160):
 a,b=plan(pose(i/160)),plan(pose((i+1)/160));d=b-a;length=float(np.linalg.norm(d));maxstep=max(maxstep,length);h=ray(a,d,length)
 if h:segmentHits.append({'step':i,'hit':h})
assert sha(F.read_bytes())==H
summary={'terminal':'SOURCE_STATIC_TRIANGLE_CAMERA_REFERENCE_ONLY','scope':'actual offline P0 V4 GLB static raw triangles; no renderer, visible pixels, actual customers, collision certificate, video admission','glbSha':H,'receiptSha':sha(R.read_bytes()),'sourceNativeSha':receipt['nativeSha'],'canonicalSha':receipt['canonicalSha'],'sourceNodes':len(visited),'trianglePrimitiveGroups':len(groups),'triangles':sum(len(g['tris']) for g in groups),'linePrimitivesExcludedNoSurface':line_count,'lineSegmentsExcludedNoSurface':line_segments,'checkoutNode':target_nodes[0][0],'checkoutPrimitiveRoles':[{'node':g['node'],'mesh':g['name'],'material':g['material'],'triangles':len(g['tris']),'boundsPlanMmFL':bounds(g)} for g in tg],'camera':{'startPlanMmFL':start.tolist(),'endPlanMmFL':end.tolist(),'aimPlanMmFL':aim.tolist(),'durationS':4,'fps':24,'focalLengthMm':24,'sensorWidthMm':36,'aspect':[16,9],'nearClipM':.05,'profile':'smoothstep position, fixed aim, route sidecar revised order cross only'},'metrics':{'frames':96,'centerSourceHitCounts':dict(counts),'centerOtherOrMiss':center_non,'sampledRayRoleCounts':dict(raycounts),'gridRays':1440,'minimumTargetFixedGridHitsPerFrame':min(f['targetRayCount'] for f in frames),'maximumTargetFixedGridHitsPerFrame':max(f['targetRayCount'] for f in frames),'allTargetVerticesInsideFrustum':clipall,'minEyeToTriangleM':mind,'nearFrustumProbeCount':480,'nearFrustumHits':near_hits,'continuousSegmentProbeCount':160,'maxSegmentM':maxstep,'segmentHits':segmentHits},'admission':{'renderer':False,'video':False,'package':False,'actualOperation':False},'limitations':['two-sided raw triangle tests, line primitives lack physical surface by construction','5x3 fixed angular-ray samples are not pixels/occlusion proportion','no whole-store path, real walking or camera render; source no POS, no added props, unchanged ceiling0']}
compact=[{k:f[k] for k in ('frame','eyePlanMmFL','aimPlanMmFL','nearestSurface','centerFirstHit','nearFrustumHits','targetProjectedNdcBounds','targetAllVertsInsideFrustum','targetRayCount')} | {'gridRoles':[('checkout' if r['firstHit'] and r['firstHit']['sourceId']==target else ((r['firstHit'] or {}).get('role') or 'miss')) for r in f['fixedGridRays']]} for f in frames]; margins=[(min(1+f['targetProjectedNdcBounds'][0],1+f['targetProjectedNdcBounds'][1],1-f['targetProjectedNdcBounds'][2],1-f['targetProjectedNdcBounds'][3]),f['frame']) for f in frames];marg,mi=min(margins);summary['metrics']['minimumTargetNdcEdgeMargin']=marg;summary['metrics']['minimumTargetNdcEdgeMarginFrame']=mi;summary['preregisteredGates']={'center96Target':center_non==0,'targetVerticesAllInside':clipall,'eachFrameTargetGridAtLeast3':min(f['targetRayCount'] for f in frames)>=3,'allFrameNdcEdgeMarginAtLeast008':marg>=.08,'minimumEyeAtLeast023M':mind>=.23,'nearFrustumZero':near_hits==0,'segmentsZero':not segmentHits,'segmentStepAtMost005M':maxstep<=.05};summary['terminal']='SOURCE_STATIC_24MM_NEARER_START_ALL_PREREG_GATES_PASS' if all(summary['preregisteredGates'].values()) else 'HOLD_STATIC_24MM_NEARER_START_PREREG_GATE';print(json.dumps({'summary':summary,'frames':compact,'fullFrameGridWitnessSha256':sha(json.dumps(frames,ensure_ascii=False,separators=(',',':')).encode())},ensure_ascii=False,separators=(',',':')))
