import json,struct,hashlib,math,collections
from pathlib import Path
import numpy as np
ROOT=Path('/tmp')
pins={
'atelier-facility-xfx6-source-v1/candidate-private-native-v2.floorplan.json':'241bb112e42ccf440687757b1dafd6045be5e379084f38249e341ad8c1df4465',
'atelier-xfx6-native-1317-v1-b-raw/offline-diagnostic.glb':'0da8929e82eaef8971205caad746eea4c17113836ab229694f3e69e6c78c85b0',
'atelier-garment-cg1-source/mesh-data.json':'229127714805e42f100a915631cb024a20533b56ad9869336e4a5d903d11ba98',
'atelier-facility-xfx6-cg-actual-v1/receipt.json':'10e712d1b445efd892b41cb8905993576548d3b7e9251b0cc908058f640cff3a'}
def read(p):
 b=(ROOT/p).read_bytes();assert hashlib.sha256(b).hexdigest()==pins[p],p;return b
native=json.loads(read(list(pins)[0])); b=read(list(pins)[1]);props=json.loads(read(list(pins)[2]));hist=json.loads(read(list(pins)[3]))
assert b[:4]==b'glTF' and struct.unpack_from('<II',b,4)==(2,len(b))
n,typ=struct.unpack_from('<II',b,12);assert typ==0x4e4f534a
g=json.loads(b[20:20+n]); bn,bt=struct.unpack_from('<II',b,20+n);assert bt==0x004e4942 and 28+n+bn==len(b);binary=memoryview(b)[28+n:]
def acc(i):
 a=g['accessors'][i];v=g['bufferViews'][a['bufferView']]
 assert 'sparse' not in a and not a.get('normalized',False) and v['buffer']==0
 dt=np.dtype({5126:'<f4',5123:'<u2'}[a['componentType']]);c={'VEC3':3,'SCALAR':1}[a['type']]
 start=v.get('byteOffset',0)+a.get('byteOffset',0);stride=v.get('byteStride',dt.itemsize*c)
 assert start+(a['count']-1)*stride+dt.itemsize*c<=v.get('byteOffset',0)+v['byteLength']
 return np.ndarray((a['count'],c),dtype=dt,buffer=binary,offset=start,strides=(stride,dt.itemsize))
tri=[];boxes=[];labels=[];lines=0;seen=set()
def append(role,p,inds):
 t=p[inds];tri.append(t);labels.extend([role]*len(t));q=t.reshape(-1,3);boxes.append((role,q.min(0),q.max(0)))
def visit(i,M,role):
 global lines
 assert i not in seen;seen.add(i);n=g['nodes'][i]
 assert not any(k in n for k in ['rotation','translation','scale','skin'])
 if 'matrix' in n:M=M@np.asarray(n['matrix']).reshape(4,4).T
 name=n.get('name','')
 if 'selectableId' in n.get('extras',{}):role=n['extras']['selectableId']
 elif name=='Shell_Floor':role=name
 if 'mesh' in n:
  assert role!='unassigned',i
  for pr in g['meshes'][n['mesh']]['primitives']:
   p=acc(pr['attributes']['POSITION']).astype(float);p=(np.c_[p,np.ones(len(p))]@M.T)[:,:3];p=p[:,[0,2,1]]*np.array([1,-1,1])
   inds=acc(pr['indices']).ravel() if 'indices'in pr else np.arange(len(p));mode=pr.get('mode',4)
   if mode==4:append(role,p,inds.reshape(-1,3))
   elif mode==1:lines+=len(inds)//2
   else:raise ValueError(mode)
 for c in n.get('children',[]):visit(c,M,role)
for i in g['scenes'][g.get('scene',0)]['nodes']:visit(i,np.eye(4),'unassigned')
nt=sum(map(len,tri));assert (nt,lines,len(seen))==(55976,192,202),(nt,lines,len(seen))
for ob in props['objects']:append(ob['name'],np.asarray(ob['verticesM'],float),np.asarray(ob['triangles'],int))
assert sum(map(len,tri))==59736 and len(props['objects'])==16
T=np.concatenate(tri);a=T[:,0];e1=T[:,1]-a;e2=T[:,2]-a
def ray(o,d):
 d=np.asarray(d,float);d/=np.linalg.norm(d);h=np.cross(d,e2);det=np.einsum('ij,ij->i',e1,h)
 ids=np.flatnonzero(abs(det)>1e-10)
 f=1/det[ids];s=np.asarray(o)-a[ids];u=f*np.einsum('ij,ij->i',s,h[ids]);q=np.cross(s,e1[ids]);v=f*(q@d);dist=f*np.einsum('ij,ij->i',e2[ids],q)
 ok=(u>=-1e-9)&(v>=-1e-9)&(u+v<=1+1e-9)&(dist>1e-7)
 if not ok.any():return None
 k=np.argmin(np.where(ok,dist,np.inf));return {'role':labels[ids[k]],'distance':float(dist[k])}
def cd(p,lo,hi):return float(np.linalg.norm(np.maximum(np.maximum(lo[:2]-p[:2],p[:2]-hi[:2]),0)))
FL=4.2;start=np.array([.35,-3.9,5.82]);end=np.array([-1.18125,-1.14375,5.82]);aim0=np.array([-2.5,1.6,5.4]);aim1=np.array([-2.223093011400463,-.8879561093313668,5.193386670549744])
assert np.max(abs(start-hist['preflight']['camera']['cameraWorldM']))<2e-6
body=[(r,lo,hi)for r,lo,hi in boxes if hi[2]>FL+.03 and lo[2]<FL+1.82]
# Swept straight segment axis-aligned rect expanded by 0.35; all other triangles outside body height band.
slo=np.minimum(start,end)[:2]-.35;shi=np.maximum(start,end)[:2]+.35
sweep=[r for r,l,h in body if np.all(l[:2]<=shi) and np.all(h[:2]>=slo)]
rows=[]
for i in range(65):
 t=i/64;p=start+(end-start)*t
 near=min((cd(p,l,h),r) for r,l,h in body)
 down=ray(p,(0,0,-1));up=ray(p,(0,0,1))
 rows.append({'arc':t,'point':p.tolist(),'nearestBodyAABB':near,'floor':down,'above':up})
# Independent canonical rectangles and walls, no portal exceptions.
plan=[]
for f in native['fixtures']:
 if f['placementMode']!='floor':continue
 assert f['rotation'] in (0,180)
 lo=np.array([f['x']-4.2,5.4-f['y']-f['depth'],FL]);hi=lo+np.array([f['width'],f['depth'],f['height']])
 plan.append((f['id'],lo,hi))
for w in native['walls']:
 u=w['start'];v=w['end'];h=w['thickness']/2
 lo=np.array([min(u['x'],v['x'])-4.2-h,5.4-max(u['y'],v['y'])-h,FL]);hi=np.array([max(u['x'],v['x'])-4.2+h,5.4-min(u['y'],v['y'])+h,FL+w['height']]);plan.append((w['id'],lo,hi))
plan_sweep=[r for r,l,h in plan if np.all(l[:2]<=shi) and np.all(h[:2]>=slo)]
plan_near=min((cd(np.array(x['point']),l,h),r)for x in rows for r,l,h in plan)
views=[]
for k in range(9):
 t=k/8;p=start+(end-start)*t;aim=aim0+(aim1-aim0)*t
 f=aim-p;f/=np.linalg.norm(f);right=np.cross(f,[0,0,1]);right/=np.linalg.norm(right);up=np.cross(right,f)
 obs=[]
 for y in [-.8,-.4,0,.4,.8]:
  for x in [-.8,-.4,0,.4,.8]:
   hit=ray(p,f+right*x*36/48+up*y*20.25/48);obs.append({'ndc':[x,y],'hit':hit})
 views.append({'arc':t,'position':p.tolist(),'aim':aim.tolist(),'rays':obs})
gates={'sweepClear':not sweep,'sampleClear':min(x['nearestBodyAABB'][0]for x in rows)>=.35,'floor':all(x['floor'] and x['floor']['role']=='Shell_Floor' and abs(x['floor']['distance']-1.62)<=2e-5 for x in rows),'head':all(x['above'] and x['above']['distance']>=.4 for x in rows),'canonicalSweepClear':not plan_sweep,'canonicalSampleClear':plan_near[0]>=.35,'viewRays':all(y['hit'] and y['hit']['distance']>=.05 for v in views for y in v['rays'])}
cloth=lambda q:q['hit'] and q['hit']['role'].startswith('CG_ONLY_ATELIER_GARMENT_') and q['hit']['role'].endswith('_cloth')
visual={'finalCenterCloth':bool(cloth(views[-1]['rays'][12])),'finalTwoClothHitCount':sum(bool(cloth(q)) for v in views[-2:] for q in v['rays']),'distinctClothRoles':sorted({q['hit']['role'] for v in views for q in v['rays'] if cloth(q)}),'counterHits':sum(q['hit'] is not None and q['hit']['role']=='fx-atelier-checkout' for v in views for q in v['rays']),'frontWallHits':sum(q['hit'] is not None and q['hit']['role']=='wall-atelier-front' for v in views for q in v['rays'])}
gates['clothComposition']=visual['finalCenterCloth'] and visual['finalTwoClothHitCount']>=3 and len(visual['distinctClothRoles'])>=2
out={'visualSourceOnly':visual,'terminal':'PASS_INTERIOR_ROUTE_STATIC_SOURCE_ONLY' if all(gates.values()) else 'HOLD_INTERIOR_ROUTE_STATIC_SOURCE_ONLY','pins':pins,'gates':gates,'plan':{'FL':FL,'eye':1.62,'duration':6,'fps':24,'frameCount':144,'motion':'smoothstep(t)=3t²−2t³; arc = smoothstep(time/6); endpoint t=1 is path boundary, 144 sampled frames t=0..143/144','start':start.tolist(),'end':end.tolist(),'aim0':aim0.tolist(),'aim1':aim1.tolist(),'lensMm':24,'sensorMm':[36,20.25],'clipNearM':.05,'sweptRadiusM':.35,'noExterior':True},'counts':{'nativeTriangles':nt,'lineSegments':lines,'propTriangles':sum(map(len,tri))-nt,'nativeNodes':len(seen),'primitiveAABBs':len(boxes),'bodyBoxes':len(body),'canonicalPlanBoxes':len(plan),'positions':len(rows),'viewRays':sum(len(v['rays'])for v in views)},'summary':{'minBodyAABB':min(x['nearestBodyAABB']for x in rows),'minHeadClearanceAboveBodyM':min(x['above']['distance']-.2 for x in rows if x['above']),'maxFloorErrorM':max(abs(x['floor']['distance']-1.62)for x in rows if x['floor']),'minViewRayM':min(y['hit']['distance']for v in views for y in v['rays'] if y['hit']),'missedViewRays':sum(y['hit'] is None for v in views for y in v['rays']),'planNearest':plan_near,'sweepConflicts':sweep,'planSweepConflicts':plan_sweep},'samples':rows,'views':views,'actualRender':False,'videoAdmission':False,'packageAdmission':False,'qualityAdmission':False,'physicalFitOrAccessibilityAdmission':False,'canonicalMutation':False}
print(json.dumps(out,separators=(',',':'),ensure_ascii=False))
