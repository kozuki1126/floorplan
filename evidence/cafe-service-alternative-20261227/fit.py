"""Read-only prior corrected actual GLB + exact manifest static revised layout comparison."""
import pathlib,json,sys,hashlib,collections
import numpy as np
from verify import read,sha,walk,scene_roots,accessor,trans
W=pathlib.Path(sys.argv[1]);glb=pathlib.Path(sys.argv[2]);out=pathlib.Path(sys.argv[3])
assert sha(glb)=='b24f5a736fa99691cc914ab06ec4eec784a7ad4e293b0f47da8daf4ab42e260a'
p=W/'fictional-cafe-ramen-1842/cafe.manifest.json';assert sha(p)=='e9e742de3be762887ea969d0b64f4f66e5a58c1a10632079e84b5a44da6df27f'
m=json.loads(p.read_text());j,b=read(glb);nodes=list(walk(j,scene_roots(j)))
prefix='fixture-fictional-cafe-morning-light-'
roots={i:n['extras']['selectableId']for i,n,_,_ in nodes if n.get('extras',{}).get('importedAssetTransformAuditVersion')=='imported-fixture-transform-v1'}
assert len(roots)==30
fixture_bounds=collections.defaultdict(list);shell=[]
for i,n,T,pa in nodes:
 if 'mesh'not in n:continue
 pts=np.vstack([trans(accessor(j,b,q['attributes']['POSITION']).astype(float),T)for q in j['meshes'][n['mesh']]['primitives']])
 pts+=np.array([4.5,0,5.75]);lo,hi=pts.min(0)*1000,pts.max(0)*1000
 owner=[roots[k]for k in pa+(i,)if k in roots]
 if owner:assert len(owner)==1;fixture_bounds[owner[0].removeprefix(prefix)].append((lo,hi))
 else:shell.append((n.get('name',''),lo,hi))
assert len(fixture_bounds)==30
fixtures={k:(np.min([p[0]for p in boxes],0),np.max([p[1]for p in boxes],0))for k,boxes in fixture_bounds.items()}
def intersection(r,box,h=(200,1600)):
 lo,hi=box;dx=max(0,min(r[0]+r[2],hi[0])-max(r[0],lo[0]));dy=max(0,min(r[1]+r[3],hi[2])-max(r[1],lo[2]));dz=max(0,min(h[1],hi[1])-max(h[0],lo[1]));return [float(dx),float(dy),float(dz)]
def hits(r,fixtures,skip=None):
 return [{'key':k,'overlapXYZmm':v}for k,box in fixtures.items()if k!=skip and min(v:=intersection(r,box))>.001]
def shellhits(r):
 return [{'node':k,'overlapXYZmm':v}for k,lo,hi in shell if min(v:=intersection(r,(lo,hi)))>.001]
def area(r,s):return max(0,min(r[0]+r[2],s[0]+s[2])-max(r[0],s[0]))*max(0,min(r[1]+r[3],s[1]+s[3])-max(r[1],s[1]))
def rectcheck(r,fs):
 return {'rectMm':r,'rawFixtureAABBHitsFL200to1600':hits(r,fs),'rawNonFixtureMeshAABBHitsFL200to1600':shellhits(r),'originalReservationOverlapMm2':[(g['key'],area(r,g['requiredRectMm']))for g in m['gaps']if g.get('requiredRectMm')and area(r,g['requiredRectMm'])]}
oldstaff=[2400,2250,1200,1200]; old=rectcheck(oldstaff,fixtures)
assert [x['node']for x in old['rawNonFixtureMeshAABBHitsFL200to1600']]==['厨房_kitchen_FrontLeftPartition','厨房_kitchen_PortalJamb']
# Explicit comparison only: shift one full dining group five fixtures together +100 planY
moved={k:(lo.copy(),hi.copy()) for k,(lo,hi)in fixtures.items()};group=[k for k in fixtures if k.startswith('seat0-')];assert len(group)==5
for k in group:moved[k][0][2]+=100;moved[k][1][2]+=100
# Independently check moved group against other actual fixture boxes, conservative raw closed AABB.
moved_hits=[]
for k in group:
 lo,hi=moved[k];r=[lo[0],lo[2],hi[0]-lo[0],hi[2]-lo[2]]
 for kk,(llo,hhi)in moved.items():
  if kk!=k and min(v:=intersection(r,(llo,hhi),(lo[1],hi[1])))>.001:moved_hits.append((k,kk,v))
# Seat/table footprints deliberately don't overlap in original; no new overlap allowed.
assert not moved_hits,moved_hits
staff_route=[0,1000,9000,1250];main_route=[4250,4200,1400,7300]
east_connector=[4250,2250,1400,1950]
new_order=[350,5150,5300,1250];new_queue=[350,6400,1450,3200]
seats=[g for g in m['routes']if g['key'] in ['guest-main','staff-back','guest-to-pickup']]
routes={r['key']:r['rectMm']for r in seats};routes['guest-to-order']=new_order;routes['order-queue']=new_queue
record={'status':'SOURCE_ONLY_STATIC_ALTERNATIVES_ACTUAL_OLD_GLB_GEOMETRY_REFERENCE_NOT_OPERATIONAL','rawGLBSHA':sha(glb),'sourceManifestSHA':sha(p),'oldB0StaffHold':old,'actualOpeningReferenceMm':{'clearX':[2935,6065],'headBottomFL2065':2065},'authoredRevisionProposal':{'moveFullWestTableGroupDeltaYmm':100,'movedKeys':sorted(group),'orderRouteMm':new_order,'queueRouteMm':new_queue,'queueZoneMm':[0,6400,2000,3400],'eastStaffConnectorMm':east_connector,'allOtherFixturesUnchanged':True},'candidateComparisons':{}}
for label,width in [('existing-BL005-W1200',1200),('source-new-61-829-91-1-W900',900)]:
 r=[3000,3450,width,600];staff=[3000,2250,width,1200];stand=[3000,4050,width,900]
 checks={k:rectcheck(rect,moved)for k,rect in {'counterClosed':r,'staffWorkingStrip':staff,'customerStandingStrip':stand,'eastStaffConnector':east_connector,'newOrderCrossRoute':new_order,'newQueueRoute':new_queue}.items()}
 for k,v in checks.items():
  # Existing GLB old architecture only; source proposal raw AABB clear at considered FL, not real path sweep.
  assert not v['rawFixtureAABBHitsFL200to1600'] and not v['rawNonFixtureMeshAABBHitsFL200to1600'],(label,k,v)
 assert all(area(r,q)==0 for q in routes.values())
 assert all(area(stand,q)==0 for q in routes.values())
 assert area(staff,new_order)==0 and area(staff,new_queue)==0
 original=m['gaps'][0]['requiredRectMm'];over=area(r,original)
 record['candidateComparisons'][label]={'checks':checks,'remainingPortalRightMm':6065-(3000+width),'portalLeftMarginMm':3000-2935,'originalCounterReservationOverlapMm2':over,'outsideOriginalCounterReservationMm2':width*600-over,'originalCounterReservationResidualMm2':original[2]*original[3]-over,'oldOrderZoneOverflowMm':max(0,3000+width-4100),'oldOrderRouteStandingOverlapMm2':area(stand,next(x['rectMm']for x in m['routes']if x['key']=='guest-to-order'))}
record['routeChecksRevised']={k:rectcheck(v,moved)for k,v in routes.items()}
# Original staff strip intersects currently known actual fixtures only by open doors in separate reference; raw closed AABBs checked here.
record['limitations']=['This is an authored revision proposal, not existing runtime or actual B layout. Actual old GLB fixture AABBs translated for full table group only; no new geometry/render/operation.','Raw non-fixture geometry uses mesh AABBs in FL200..1600. Actual head underside2065 and full swept body/door/accessibility/installation must be separately reviewed; numeric static clear is not operating or safety pass.','N180 door swing JWE241mm and RT257mm staff-route intrusions remain separately unresolved; no N180 combined.','Original four gaps remain, POS unplaced. New source SKU is not registered, no proxy/scale. Existing BL005 alternative outside original reservation explicit.']
out.write_text(json.dumps(record,ensure_ascii=False,indent=2)+'\n');print(record['status'])
