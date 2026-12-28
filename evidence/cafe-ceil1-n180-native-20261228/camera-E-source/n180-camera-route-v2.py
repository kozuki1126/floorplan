"""Independent N180 fixed camera/route geometry preflight; Blender background mathutils only, no rendering.
blender -b -t 1 --python n180-camera-route.py -- A0.glb B.glb current-triplet.json fullscene-v2.json A0-native.json B-native.json OUT.json
"""
import sys,pathlib,json,hashlib,importlib.util,numpy as np,math,bisect,gc
from mathutils.bvhtree import BVHTree
V=pathlib.Path('/tmp/n180-current-raw.py')
assert hashlib.sha256(V.read_bytes()).hexdigest()=='3baa94ed94c3627828bab1b76c5890b3c828b76a74a7d13f317d875fd99ce77d'
spec=importlib.util.spec_from_file_location('n180',V);v=importlib.util.module_from_spec(spec);spec.loader.exec_module(v)
A,B,P,F,NA,NB,OUT=map(pathlib.Path,sys.argv[sys.argv.index('--')+1:]);assert not OUT.exists()
proof=json.loads(P.read_text());full=json.loads(F.read_text())
assert v.sha(P)=='115dda77f721d1c15f32692f9a816e53b08ac80fed126dd35277d459a34e16cf'
assert v.sha(F)=='d9f5ffb1f600b20aa6fcb4731322dee8628ca8d12a3e13fa1643fd7047bef12c'
assert full['visibilityGate']=='PASS_FIXED_FOUR_FRONT_ROLE_GEOMETRIC_ONLY'
assert v.sha(A)==proof['A0SHA']==proof['A1SHA']==v.BASEGLB
assert v.sha(B)==proof['BSHA']=='d27032d6fa8dbd3d5fb9d6dd5827b1c20da0a20a62bc6aa8ac060f4aec16ac7e'
project=v.projectcheck(NA,NB)
def groups(path):
 j,b=v.read(path);rows=[];walked=list(v.walk(j,v.scene_roots(j)))
 assert len(walked)==1245
 allowed={849:(831,182,848,830,181),851:(833,184,850,832,183),854:(835,186,853,834,185)}
 excluded=[]
 stage=pathlib.Path('/workspace/scratch/ccdb7c42ce26/ceil1-n180-native-proof-1242-private/src/components/ThreePreview.tsx')
 assert v.sha(stage)=='e8f8ab567fec2ba893812d7b3c0294bbffebad400bc83c100b3d0978bd88e878'
 src=stage.read_text();assert "new THREE.LineSegments(new THREE.EdgesGeometry(mesh.geometry), new THREE.LineBasicMaterial({ color: '#43504b', transparent: true, opacity: 0.36 }))" in src
 roots={i:n['extras']['selectableId'] for i,n,m,p in walked if n.get('extras',{}).get('importedAssetTransformAuditVersion')=='imported-fixture-transform-v1'}
 assert len(roots)==34
 for i,n,m,p in walked:
  if 'mesh' not in n:continue
  ex=n.get('extras',{});own=next((roots[k] for k in reversed(p+(i,)) if k in roots),None)
  own=own or ex.get('selectableId') or n.get('name') or str(i)
  for q in j['meshes'][n['mesh']]['primitives']:
   mode=q.get('mode',4)
   if mode!=4:
    assert i in allowed and mode==1 and len(j['meshes'][n['mesh']]['primitives'])==1
    mesh,mat,sib,sibmesh,sibmat=allowed[i]
    assert n['mesh']==mesh and q['material']==mat and set(q['attributes'])=={'POSITION'} and 'indices' not in q and len(p)>0 and p[-1]==847
    parent=j['nodes'][847];wall='wall-fictional-cafe-service-redesign-kitchen-front'
    assert parent['extras']['selectableType']=='wall' and parent['extras']['selectableId']==wall
    sn=j['nodes'][sib];sq=j['meshes'][sibmesh]['primitives'][0]
    assert sn['mesh']==sibmesh and sq.get('mode',4)==4 and sq['material']==sibmat and sn['extras']['selectableId']==wall
    assert n.get('matrix')==sn.get('matrix')
    material=j['materials'][mat]
    assert material['extras']=={'gltfCompatibilitySourceMaterialType':'LineBasicMaterial','gltfCompatibilityApproximation':'unlit-basic'}
    assert material['extensions']=={'KHR_materials_unlit':{}} and material['alphaMode']=='BLEND'
    lp=v.accessor(j,b,q['attributes']['POSITION']).astype(float)
    sp=v.accessor(j,b,sq['attributes']['POSITION']).astype(float)
    assert lp.shape==(24,3) and len(lp)%2==0
    assert all(np.min(np.linalg.norm(sp-x,axis=1))<=1e-6 for x in lp)
    assert all(np.linalg.norm(x-y)>0 for x,y in lp.reshape(-1,2,3))
    excluded.append({'node':i,'mesh':mesh,'mode':mode,'material':mat,'owner':wall,'lineVertexCount':len(lp),'solidSiblingNode':sib,'solidSiblingMesh':sibmesh,'solidSiblingMaterial':sibmat,'role':'source EdgesGeometry LineBasicMaterial zero-area display outline; physical sibling triangles retained'})
    continue
   pp=v.trans(v.accessor(j,b,q['attributes']['POSITION']).astype(float),m)
   ix=v.accessor(j,b,q['indices']).ravel() if 'indices' in q else np.arange(len(pp))
   tr=pp[ix].reshape((-1,3,3));assert np.isfinite(tr).all()
   rows.append((i,n.get('name'),own,q.get('material'),tr))
 assert {r['node'] for r in excluded}==set(allowed) and len(excluded)==3
 return rows,excluded

SHOTS={'W':([.88,2.15,1.62],[1.07,.55,1.12],26,['fridge','sink']),
 'C':([3.4,2.15,1.62],[3.4,.55,.95],28,['dish','wash']),
 'E':([5.75,2.15,1.62],[5.75,.55,.92],28,['cold-table-reference','display']),
 'P':([4.4325,4.5,1.62],[4.4325,1,1.15],35,[])}
PORTAL=[4.4325,3.25,1.62];JUNCTION=[4.4325,2.15,1.62];START=SHOTS['P'][0]
def gl(p):return np.array([p[0]-4.5,p[2],p[1]-5.75])
def plan(p):return [float(p[0]+4.5),float(p[2]+5.75),float(p[1])]
def witness(arm,k):
 w=proof[arm][k];t,role=w['rawFirstHits'][0]
 return np.array(w['targetOnlyRayWorldOrigin'])+np.array(w['targetOnlyRayWorldDirection'])*t,role
def projection(e,t,p,lens):
 e=np.asarray(e);t=np.asarray(t);delta=np.asarray(p)-e
 f=t-e;f/=np.linalg.norm(f);r=-np.cross(f,[0,0,1]);r/=np.linalg.norm(r);u=-np.cross(r,f);z=delta@f
 assert z>0
 return [float(delta@r/z*lens/18),float(delta@u/z*lens/(18*360/640)),float(z)]
def native_outside(p):
 x,y,z=p
 for f in project['fixtures']:
  if f.get('baseElevation',0)>0 or f.get('placementKind')=='ceiling':continue
  # Plan rectangle only, conservative for same unchanged closed envelopes; actual BVH controls all surfaces.
  if f['x']<=x<=f['x']+f['width'] and f['y']<=y<=f['y']+f['depth'] and z<=f.get('height',0):return False,f['id']
 # No interior of wall; authored portal exception is exact opening with width & height.
 for w in project['walls']:
  xx0,yy0=w['start']['x'],w['start']['y'];xx1,yy1=w['end']['x'],w['end']['y']
  assert yy0==yy1
  if min(xx0,xx1)<=x<=max(xx0,xx1) and abs(y-yy0)<=w['thickness']/2 and 0<=z<=w['height']:
   valid=any(op.get('hostWallId')==w['id'] and xx0+op['offset']-op['width']/2<x<xx0+op['offset']+op['width']/2 and op['sillHeight']<z<op['sillHeight']+op['height'] and op['kind']=='passage' for op in project['openings'])
   if not valid:return False,w['id']
 return True,None
def inspect(path,arm):
 g,excluded=groups(path);tri=np.concatenate([r[-1]for r in g]);assert len(tri)==191286 and len(g)==1083
 flat=tri.reshape(-1,3)
 bv=BVHTree.FromPolygons(flat.tolist(),[(i,i+1,i+2)for i in range(0,len(flat),3)],all_triangles=True,epsilon=0)
 stops=np.cumsum([len(r[-1])for r in g]).tolist()
 def owner(idx):return g[bisect.bisect_right(stops,idx)][2]
 def route(points):
  rows=[]
  for a,b in zip(points,points[1:]):
   a=np.asarray(a,float);b=np.asarray(b,float);n=int(math.ceil(np.linalg.norm(b-a)/.05))
   assert n>=1
   for i in range(n+1):
    q=a+(b-a)*i/n
    loc,norm,ix,dist=bv.find_nearest(gl(q).tolist());assert ix is not None and dist is not None
    ok,blocked=native_outside(q.tolist())
    rows.append({'planXYZm':q.tolist(),'distanceM':dist,'nearestOwner':owner(ix),'nativeClosedEnvelopeOutside':ok,'nativeClosedEnvelopeBlockedBy':blocked})
  return {'samples':rows,'minimumM':min(r['distanceM']for r in rows),'pass':all(r['nativeClosedEnvelopeOutside'] and r['distanceM']>=.175 for r in rows)}
 results={}
 for key,(e,t,lens,keys) in SHOTS.items():
  route_result=route([START,PORTAL,JUNCTION,e]if key!='P'else [START,PORTAL,JUNCTION])
  out=[]
  for k in keys:
   point,role=witness(arm,k);origin=gl(e);delta=point-origin;length=np.linalg.norm(delta);direction=delta/length
   hits=[]
   for i,name,own,material,tr in g:
    distance=v.ray(tr,origin,direction)
    if math.isfinite(distance)and distance<=length+1e-6:hits.append((float(distance),i,name,own,material))
   hits.sort();target=v.PREFIX+k
   near=[h for h in hits if h[0]<=hits[0][0]+1e-6]if hits else []
   targethits=[h for h in hits if h[3]==target]
   nearown=[h for h in targethits if h[0]<=targethits[0][0]+1e-6]if targethits else []
   marker=bool(near and nearown and all(h[3]==target for h in near)and abs(near[0][0]-nearown[0][0])<=1e-6 and any(h[2]==role and abs(h[0]-length)<=1e-6 for h in nearown))
   ndc=projection(e,t,plan(point),lens)
   out.append({'fixture':k,'role':role,'projectionNdc':ndc,'screenMarginPass':max(abs(ndc[0]),abs(ndc[1]))<=.8,
    'markerFirst':marker,'targetOnlyFirstHits':nearown,'fullSceneFirstHits':near,'aimPointPlanM':plan(point),'lengthM':float(length)})
  results[key]={'eyePlanM':e,'targetPlanM':t,'lensMm':lens,'route':route_result,'witnesses':out,
    'requiredMarkersPass':None if not keys else all(w['markerFirst']and w['screenMarginPass']for w in out)}
 return {'shots':results,'triangles':len(tri),'primitiveCount':len(g),'excludedDisplayLines':excluded}
ar=inspect(A,'A0');gc.collect();br=inspect(B,'B')
report={'terminal':'N180_FIXED_CAMERA_ROUTE_GEOMETRY_ONLY_NOT_OPERATION_OR_RENDER','A0':ar,'B':br}
for shot in ('W','C','E'):
 a=ar['shots'][shot];b=br['shots'][shot]
 report['B']['shots'][shot]['eligibleForSeparateRestoredRender']=a['route']['pass']and b['route']['pass']and all(w['screenMarginPass'] for w in a['witnesses'])and b['requiredMarkersPass']
report['primaryE']='PASS_E_GEOMETRIC_CAMERA_ONLY' if br['shots']['E']['eligibleForSeparateRestoredRender']else'HOLD_E_FIXED_CAMERA_ROUTE_OR_MARKER'
OUT.write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n');print(report['primaryE'])
