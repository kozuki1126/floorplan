"""East B S1 fixed service composition, source-only gate. Blender mathutils BVH; no renderer/import or native change.
blender -b -t 1 --python east-S1-gate.py -- raw.glb native.json out.json
"""
import pathlib,hashlib,json,sys,importlib.util,numpy as np,math
from mathutils.bvhtree import BVHTree
sys.dont_write_bytecode=True
P=pathlib.Path
raw,native,out=map(P,sys.argv[sys.argv.index('--')+1:]);assert not out.exists()
vpath=P('/tmp/n180-current-raw.py');assert hashlib.sha256(vpath.read_bytes()).hexdigest()=='3baa94ed94c3627828bab1b76c5890b3c828b76a74a7d13f317d875fd99ce77d'
spec=importlib.util.spec_from_file_location('raw_v',vpath);v=importlib.util.module_from_spec(spec);spec.loader.exec_module(v)
assert v.sha(raw)=='dbdc485f8c71ca4479fb4d0d4e828ca508bcd778f9abd0ab7777acaa555f5f30'
assert v.sha(native)=='a856a80286ba934b400e27ede5b79500e3bd47138ad254de30087543d8f7e11c'
j,b=v.read(raw);p=json.loads(native.read_text());assert len(p['fixtures'])==34 and len(p['assets'])==14 and len(p['walls'])==3 and len(p['openings'])==10
assert len(p['project']['planningReference']['gaps'])==4 and all(g['state']=='unplaced-reference'for g in p['project']['planningReference']['gaps'])
walked=list(v.walk(j,v.scene_roots(j)));assert len(walked)==1155
roots={i:n['extras']['selectableId'] for i,n,m,parents in walked if n.get('extras',{}).get('importedAssetTransformAuditVersion')=='imported-fixture-transform-v1'};assert len(roots)==34
allow={759:(723,182,758,722,181),761:(725,184,760,724,183),764:(727,186,763,726,185)}
rows=[];lines=[];trilist=[];ids=[]
for i,n,m,parents in walked:
 if 'mesh'not in n:continue
 owner=next((roots[k]for k in reversed(parents+(i,))if k in roots),None)or n.get('extras',{}).get('selectableId')or n.get('name')or str(i)
 for q in j['meshes'][n['mesh']]['primitives']:
  mode=q.get('mode',4)
  if mode!=4:
   assert i in allow and mode==1 and set(q['attributes'])=={'POSITION'} and 'indices'not in q
   mesh,mat,sib,sibmesh,sibmat=allow[i];sn=j['nodes'][sib];sq=j['meshes'][sibmesh]['primitives'][0]
   assert n['mesh']==mesh and q['material']==mat and sn['mesh']==sibmesh and sq['material']==sibmat and sq.get('mode',4)==4 and n.get('matrix')==sn.get('matrix')and parents[-1]==757
   assert sn['extras']['selectableId']=='wall-fictional-cafe-service-redesign-kitchen-front'
   assert j['materials'][mat]['extras']=={'gltfCompatibilitySourceMaterialType':'LineBasicMaterial','gltfCompatibilityApproximation':'unlit-basic'}
   assert j['materials'][mat]['extensions']=={'KHR_materials_unlit':{}}
   lp=v.accessor(j,b,q['attributes']['POSITION']).astype(float);sp=v.accessor(j,b,sq['attributes']['POSITION']).astype(float)
   assert lp.shape==(24,3)and all(np.min(np.linalg.norm(sp-x,axis=1))<=1e-6 for x in lp)and all(np.linalg.norm(x-y)>0 for x,y in lp.reshape(-1,2,3))
   lines.append({'node':i,'mesh':mesh,'mode':mode,'material':mat,'solidSibling':sib,'segments':12,'role':'zero-area display outline only; sibling physical triangles retained'});continue
  pp=v.trans(v.accessor(j,b,q['attributes']['POSITION']).astype(float),m);ix=v.accessor(j,b,q['indices']).ravel()if 'indices'in q else np.arange(len(pp))
  tr=pp[ix].reshape(-1,3,3);rows.append((i,n.get('name'),owner,q.get('material'),tr));trilist.append(tr);ids.extend((i,k)for k in range(len(tr)))
assert set(x['node']for x in lines)==set(allow)
tri=np.concatenate(trilist);assert len(tri)==189990
flat=tri.reshape(-1,3);bv=BVHTree.FromPolygons(flat.tolist(),[(i,i+1,i+2)for i in range(0,len(flat),3)],all_triangles=True,epsilon=0)
eye=np.array([4.55-4.5,1.62,8.7-5.75]);target=np.array([5.1-4.5,1.05,3.75-5.75]);forward=target-eye;forward/=np.linalg.norm(forward)
# glTF Y-up right-handed (unlike plan Y-down in horizontal view); right=forward cross up.
right=np.cross(forward,[0,1,0]);right/=np.linalg.norm(right);up=np.cross(right,forward)
near=bv.find_nearest(eye.tolist());assert near[2]is not None
expected=[(1150,107,'White_coated_wood','fixture-fictional-cafe-service-redesign-bl005-reference',237),(940,3,'Batch_Satin_SUS430_worktop_reference','fixture-fictional-cafe-morning-light-pickup-table-reference',219),(939,20,'Batch_Satin_steel_frame_and_round_legs','fixture-fictional-cafe-morning-light-pickup-table-reference',218)]
results=[]
for node,index,name,owner,mat in expected:
 rr=[r for r in rows if r[:4]==(node,name,owner,mat)];assert len(rr)==1
 point=rr[0][4][index].mean(0);delta=point-eye;length=np.linalg.norm(delta);direction=delta/length
 hits=[]
 for i,n,own,m,tr in rows:
  d=v.ray(tr,eye,direction)
  if math.isfinite(d)and d<=length+1e-6:hits.append((float(d),i,n,own,m))
 hits.sort();same=[h for h in hits if h[3]==owner]
 first=[h for h in hits if h[0]<=hits[0][0]+1e-6]if hits else []
 targetfirst=[h for h in same if h[0]<=same[0][0]+1e-6]if same else []
 marker=bool(first and targetfirst and all(h[1]==node for h in first)and any(h[1]==node and abs(h[0]-length)<=1e-6 for h in targetfirst))
 z=delta@forward;ndc=[float(delta@right/z*30/18),float(delta@up/z*30/(18*360/640))];pixel=[(1+ndc[0])*320,(1-ndc[1])*180]
 assert max(map(abs,ndc))<=.8
 patch=[]
 for yy in range(round(pixel[1])-1,round(pixel[1])+2):
  for xx in range(round(pixel[0])-1,round(pixel[0])+2):
   direction2=forward+right*((xx+.5)/320-1)*18/30+up*(1-(yy+.5)/180)*(18*360/640)/30
   q=bv.ray_cast(eye.tolist(),(direction2/np.linalg.norm(direction2)).tolist(),100)
   hit=ids[q[2]]if q[2]is not None else None;patch.append({'xy':[xx,yy],'nodeTriangle':hit,'exactApron':bool(hit and hit[0]==939 and 0<=hit[1]<48)})
 results.append({'node':node,'triangle':index,'owner':owner,'role':name,'pointPlanMm':[(point[0]+4.5)*1000,(point[2]+5.75)*1000,point[1]*1000],'pixelXY':pixel,'ndc':ndc,'distanceM':float(length),'fullSceneFirstHits':first,'targetOnlyFirstHits':targetfirst,'markerFirst':marker,'fixed3x3':patch,'allNineApron':all(x['exactApron']for x in patch)})
passS1=near[3]>=.175 and all(x['markerFirst'] for x in results[:2]);apron=results[2]['markerFirst']and results[2]['allNineApron']
receipt={'terminal':'PASS_EAST_S1_FIXED_CAMERA_GEOMETRY_ONLY'if passS1 else'HOLD_EAST_S1_FIXED_CAMERA_OCCLUSION_OR_DISTANCE','sourceRawSha':v.sha(raw),'sourceNativeSha':v.sha(native),'physicalTriangles':len(tri),'displayLinesExcludedFromTriangleTestOnly':lines,'nearestCameraSurfaceM':near[3],'nearestTriangle':ids[near[2]],'cameraEyePlanMm':[4550,8700,1620],'targetPlanMm':[5100,3750,1050],'lensMm':30,'witnesses':results,'sourceApronMaterialTrialEligible':bool(passS1 and apron),'limitations':['No optics, setup, operation, reach, paths, pricing or registration claim.','Camera only, native data and previous videos unchanged.','If first hit fails, preserve HOLD, no posthoc replacement.']}
out.write_text(json.dumps(receipt,ensure_ascii=False,indent=2)+'\n');print(receipt['terminal'],receipt['sourceApronMaterialTrialEligible'])
