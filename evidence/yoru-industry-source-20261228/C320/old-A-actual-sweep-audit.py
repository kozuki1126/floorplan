"""Read-only actual old A raw geometry witness, virtual C320 stool translations only, no native B1 C320 actual."""
import pathlib,sys,json,hashlib,importlib.util,numpy as np
P=pathlib.Path;sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
def main(raw,source_receipt,raw_receipt):
 assert sha(raw)=='c90854a77ed1aecea150de9edd110ce649a58f59b0b1b56e711099f4bc0f3d5f'
 assert sha(source_receipt)=='8216072f6f1b552c12f812b7f45c2890b8b28ed9b7241c5100509e3f5dab31d2'
 assert sha(raw_receipt)=='bf527e510bc86a61ffa8cf4fa97bdca5481ad78bf50179836a203bba5b35fdf9'
 rr=json.loads(raw_receipt.read_text());r=json.loads(source_receipt.read_text())
 assert rr['terminal']=='PASS_YORU_PRIVATE_NATIVE_RAW_SOURCE_ONLY'and rr['sourceRawSha']==sha(raw)and rr['physicalTriangles']==130536
 assert r['terminal']=='PASS_B1_C320_NATIVE_BYTES_AND_NOMINAL_ROUTE_ONLY'and r['candidateSHA256']=='6513c22bd4ff3eac6bb87d93bc5a3c7fd03a77245c00ee6f857d2e8bd21c5cdb'
 V=P('/tmp/n180-current-raw.py');assert sha(V)=='3baa94ed94c3627828bab1b76c5890b3c828b76a74a7d13f317d875fd99ce77d'
 spec=importlib.util.spec_from_file_location('v',V);v=importlib.util.module_from_spec(spec);spec.loader.exec_module(v)
 j,b=v.read(raw);walked=list(v.walk(j,v.scene_roots(j)))
 roots={i:n['extras']['selectableId']for i,n,m,p in walked if n.get('extras',{}).get('importedAssetTransformAuditVersion')=='imported-fixture-transform-v1'}
 assert len(roots)==24 and len(set(roots.values()))==24
 moved={q['id'] for q in r['deltaFiveStools']};assert len(moved)==5 and moved.issubset(roots.values())
 assert r['plan']['routeVerticalWitnessMmFL']==[.1,1800]
 sweeps={}
 for name,s in r['plan']['nominalRouteSweeps'].items():
  x,y,X,Y=s['sweptAabbMm'];sweeps[name]=(np.array([x,y,.1]),np.array([X,Y,1800]))
 allcount=0;virtualcount={f:0 for f in sorted(moved)};hits={k:[]for k in sweeps};jamb=[];nearest={k:float('inf')for k in sweeps}
 for i,n,m,p in walked:
  if 'mesh'not in n:continue
  owner=next((roots[k]for k in reversed(p+(i,))if k in roots),None)or n.get('extras',{}).get('selectableId')or n.get('name')or str(i)
  for q in j['meshes'][n['mesh']]['primitives']:
   assert q.get('mode',4)==4
   pp=v.trans(v.accessor(j,b,q['attributes']['POSITION']).astype(float),m);ix=v.accessor(j,b,q['indices']).ravel()if 'indices'in q else np.arange(len(pp));assert len(ix)%3==0
   xyz=pp[ix].reshape(-1,3,3)[:,:,[0,2,1]]*1000+np.array([4000,5750,0]);allcount+=len(xyz)
   if owner in moved:xyz[:,:,1]+=320;virtualcount[owner]+=len(xyz)
   mn=xyz.min(1);mx=xyz.max(1)
   if i in (748,749):
    jamb.append({'node':i,'name':n.get('name'),'bboxPlanMmFL':[mn.min(0).tolist(),mx.max(0).tolist()]})
   for key,(lo,hi)in sweeps.items():
    # Inclusive triangle bounding boxes: no false negative from triangle AABB rejection.
    mask=np.all((mx>=lo)&(mn<=hi),axis=1);cnt=int(mask.sum())
    if cnt:hits[key].append({'node':i,'name':n.get('name'),'owner':owner,'triangleAabbCandidates':cnt})
    # 3D conservative min gap between sweep and any actual triangle AABB.
    # Exclude horizontal floor below FL.1 only in secondary nearest wall/object readback,
    # not from collision candidates.
    active=(mx[:,2]>=lo[2])&(mn[:,2]<=hi[2])
    if active.any():
     dist=np.maximum(np.maximum(lo[:2]-mx[active,:2],mn[active,:2]-hi[:2]),0.)
     nearest[key]=min(nearest[key],float(np.linalg.norm(dist,axis=1).min()))
 assert allcount==130536 and all(v>0 for v in virtualcount.values()) and len(jamb)==2
 assert all(abs(p['bboxPlanMmFL'][1][1]-3860.75)<=.001 for p in jamb),jamb
 x,y,X,Y=r['plan']['counterExternalPlanMm'];clo=np.array([x,y,0.]);chi=np.array([X,Y,900.])
 cb={}
 for k,(lo,hi)in sweeps.items():
  cb[k]={'inclusiveAabbIntersection':bool(np.all(chi>=lo)&np.all(clo<=hi)), 'minHorizontalGapMm':float(np.linalg.norm(np.maximum(np.maximum(lo[:2]-chi[:2],clo[:2]-hi[:2]),0)))}
 assert not any(x['inclusiveAabbIntersection']for x in cb.values())
 ok=not any(hits.values());report={'terminal':'PASS_OLD_A_ACTUAL_RAW_VIRTUAL_C320_GEOMETRIC_SWEEPS_ONLY'if ok else'HOLD_OLD_A_ACTUAL_RAW_SWEEP_CANDIDATES','actualOldRawSHA256':sha(raw),'actualOldRawReceiptSHA256':sha(raw_receipt),'sourcePlanReceiptSHA256':sha(source_receipt),'actualOldTriangles':allcount,'actualOldFixtureCount':24,'virtuallyTranslatedFiveStoolTriangleCounts':virtualcount,'sourceOldGeneratedJambBounds':jamb,'sweeps':{k:{'triAabbCandidates':hits[k],'nearestActualTriangleAabbHorizontalMm':nearest[k],'externalCounter':cb[k]}for k in sweeps},'candidateNativeB1ActualProduced':False,'counterNativePlaced':False,'floorWitnessMmFL':[.1,1800],'limitations':['Actual old fallback A raw geometry with virtual stool offsets and independent conservative external counter AABB, no new physical actual GLB or source modification. Actual B1 gate still required.','No human movement/door or actual opening/servicing/egress/accessibility/safety/installation/operation proof. Customer route begins inside closed door envelope; route ends before stools. Zone and frontClearance unresolved.']}
 print(json.dumps(report,ensure_ascii=False,indent=2));return ok
if __name__=='__main__':
 args=sys.argv[1:];assert len(args)==3;sys.exit(0 if main(*map(P,args))else 2)
