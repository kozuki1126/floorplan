"""Read-only source inspection of actual N180 candidate, not physical accessibility.
A0/B exact frozen full scene, independent new fixed staff and customer ray witnesses.
Usage: python n180-fullscene-rays.py A0.glb B.glb triplet.json out.json
"""
import sys,pathlib,json,hashlib,importlib.util,numpy as np,math
V=pathlib.Path('/tmp/n180-current-raw.py')
assert hashlib.sha256(V.read_bytes()).hexdigest()=='3baa94ed94c3627828bab1b76c5890b3c828b76a74a7d13f317d875fd99ce77d'
spec=importlib.util.spec_from_file_location('n180',V);v=importlib.util.module_from_spec(spec);spec.loader.exec_module(v)
A,B,P,OUT=map(pathlib.Path,sys.argv[1:]);assert not OUT.exists()
proof=json.loads(P.read_text())
assert proof['terminal']=='CEIL1_N180_ACTUAL_RAW_ORIENTATION_TRIPLET_PASS_ONLY_NOT_OPERATIONAL'
assert v.sha(A)==proof['A0SHA']==proof['A1SHA']==v.BASEGLB
assert v.sha(B)==proof['BSHA']=='d27032d6fa8dbd3d5fb9d6dd5827b1c20da0a20a62bc6aa8ac060f4aec16ac7e'
assert proof['exactGraphNodesExceptSixRootMatricesAndRotation']==1245
# Fix eye x at source fixture center; Y=1.75m staff strip; Y=4.50m customer-side diagnostic.
# No clearance/use/reach certification; geometric ray intersection only, all triangles including glass opaque intersections.
def groups(path):
 j,b=v.read(path);rows=[];walked=list(v.walk(j,v.scene_roots(j)))
 assert len(walked)==1245
 roots={i:n['extras']['selectableId'] for i,n,m,p in walked if n.get('extras',{}).get('importedAssetTransformAuditVersion')=='imported-fixture-transform-v1'}
 assert len(roots)==34
 for i,n,m,p in walked:
  if 'mesh' not in n:continue
  ex=n.get('extras',{});own=next((roots[k] for k in reversed(p+(i,)) if k in roots),None)
  own=own or ex.get('selectableId') or n.get('name') or str(i)
  for q in j['meshes'][n['mesh']]['primitives']:
   assert q.get('mode',4)==4
   pp=v.trans(v.accessor(j,b,q['attributes']['POSITION']).astype(float),m)
   ix=v.accessor(j,b,q['indices']).ravel() if 'indices' in q else np.arange(len(pp))
   tr=pp[ix].reshape((-1,3,3));assert np.isfinite(tr).all()
   rows.append((i,n.get('name'),own,q.get('material'),tr))
 return rows
# Same staff/customer world eye for A/B, but named role sample follows its source-owned actual transform.
def inspect(path,key):
 g=groups(path);alltri=np.concatenate([r[-1] for r in g]);assert len(alltri)>146778
 out={}
 for k,w in sorted(proof[key].items()):
  target=v.PREFIX+k
  center=np.asarray(w['worldBboxMeters']).mean(0)
  oo=np.asarray(w['targetOnlyRayWorldOrigin']);dd=np.asarray(w['targetOnlyRayWorldDirection'])
  # Include the sink's first basin and second dark drain/overflow sample separately; no conflation with front control.
  samples=[]
  for ordinal,(dist,role) in enumerate(w['rawFirstHits']):
   point=oo+dd*dist
   lines={}
   for side,y in [('staff',1.75),('customer',4.5)]:
    eye=np.array([center[0],1.62,y-5.75])
    delta=point-eye;length=np.linalg.norm(delta);direction=delta/length
    hits=[]
    for i,name,owner,mat,tr in g:
     t=v.ray(tr,eye,direction)
     if math.isfinite(t) and t<=length+1e-6:
      hits.append((float(t),i,name,owner,mat))
    hits.sort();own=[h for h in hits if h[3]==target]
    near=[h for h in hits if h[0]<=hits[0][0]+1e-6] if hits else []
    nearOwn=[h for h in own if h[0]<=own[0][0]+1e-6] if own else []
    same=bool(near and nearOwn and all(h[3]==target for h in near) and abs(near[0][0]-nearOwn[0][0])<=1e-6)
    marker=bool(same and any(h[2]==role and abs(h[0]-length)<=1e-6 for h in nearOwn))
    lines[side]={'eyePlanMm':[round((eye[0]+4.5)*1000,5),round((eye[2]+5.75)*1000,5),1620],
      'intendedDistanceM':float(length),'fullSceneFirstHits':near,'targetOnlyFirstHits':nearOwn,
      'targetFirstWithoutInterveningGeometry':same,'exactNamedMarkerFirstAtWitness':marker,
      'status':'NAMED_MARKER_FIRST' if marker else 'OWN_GEOMETRY_FIRST_MARKER_OCCLUDED' if same else 'INTERVENING_GEOMETRY_OR_NO_HIT'}
   samples.append({'sourceRole':role,'ordinal':ordinal,'witnessPlanMm':[round((point[0]+4.5)*1000,5),round((point[2]+5.75)*1000,5),round(point[1]*1000,5)],'lines':lines})
  out[k]=samples
 assert set(out)==v.TARGET
 return {'wholeSceneTriangleCount':len(alltri),'primitiveCount':len(g),'witnesses':out}
result={'terminal':'FULL_SCENE_GEOMETRIC_RAY_DIAGNOSTIC_NOT_OPERATION_OR_ADMISSION','A0':inspect(A,'A0'),'B':inspect(B,'B'),'priorTripletSha':v.sha(P),'A0Sha':v.sha(A),'BSha':v.sha(B)}
for arm in ('A0','B'):
 result[arm]['staffNamedFirstCount']=sum(w['lines']['staff']['exactNamedMarkerFirstAtWitness'] for ws in result[arm]['witnesses'].values() for w in ws)
 result[arm]['staffTargetFirstCount']=sum(w['lines']['staff']['targetFirstWithoutInterveningGeometry'] for ws in result[arm]['witnesses'].values() for w in ws)
# A physically useful marker must hit from a fixed staff position with no occlusion; no changed marker/eye after observation.
# Sink dark marker is not a front access witness; wash backguard does not imply an accessible tap.
required=['cold-table-reference','dish','display','fridge']
result['B']['fourFrontRolesAllExactNamedFirst']=all(result['B']['witnesses'][k][0]['lines']['staff']['exactNamedMarkerFirstAtWitness'] for k in required)
result['visibilityGate']='PASS_FIXED_FOUR_FRONT_ROLE_GEOMETRIC_ONLY' if result['B']['fourFrontRolesAllExactNamedFirst'] else 'HOLD_FIXED_FRONT_ROLE_OCCLUSION_OR_UNOBSERVABLE'
OUT.write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n');print(result['visibilityGate'])
