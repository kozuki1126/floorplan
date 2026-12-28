"""Independent same-lane B1 actual raw A0/B/A1 C320 virtual sweep. No native placement/render."""
import pathlib,sys,json,hashlib,importlib.util,numpy as np
P=pathlib.Path;sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
PIN={'A0':'207ce83f32e6387bf7673358997844918133181e46243b7b72a9d071b4b245a1','B':'8f75858bdbfe1bc4deebf58dc781d4f38b1b8b11e21a85008287283a35cffcd6','A1':'207ce83f32e6387bf7673358997844918133181e46243b7b72a9d071b4b245a1'}
def inspect(raw,arm,plan,reader):
 assert sha(raw)==PIN[arm]
 j,b=reader.read(raw);W=list(reader.walk(j,reader.scene_roots(j)))
 roots={i:n['extras']['selectableId']for i,n,m,p in W if n.get('extras',{}).get('importedAssetTransformAuditVersion')=='imported-fixture-transform-v1'}
 assert len(roots)==24 and len(set(roots.values()))==24 and len(W)==(967 if arm=='B'else 964)
 moved={q['id']for q in plan['deltaFiveStools']};assert len(moved)==5 and moved.issubset(roots.values())
 assert plan['plan']['routeVerticalWitnessMmFL']==[.1,1800]
 sweeps={}
 for name,s in plan['plan']['nominalRouteSweeps'].items():
  x,y,X,Y=s['sweptAabbMm'];sweeps[name]=(np.array([x,y,.1]),np.array([X,Y,1800]))
 total=0;virtual={f:0 for f in sorted(moved)};hits={k:[]for k in sweeps};nearest={k:float('inf')for k in sweeps};wall=[];lines=[]
 for i,n,m,p in W:
  if 'mesh'not in n:continue
  owner=next((roots[k]for k in reversed(p+(i,))if k in roots),None)or n.get('extras',{}).get('selectableId')or n.get('name')or str(i)
  for q in j['meshes'][n['mesh']]['primitives']:
   mode=q.get('mode',4)
   if mode!=4:
    mat=j['materials'][q['material']]
    assert arm=='B' and mode==1 and (i,q['material'])in ((744,178),(746,180),(749,182))and tuple(p)==(0,1,742)and mat.get('extras',{}).get('gltfCompatibilitySourceMaterialType')=='LineBasicMaterial'and 'KHR_materials_unlit'in mat.get('extensions',{})
    lines.append({'node':i,'mesh':n['mesh'],'material':q['material'],'mode':mode,'count':j['accessors'][q.get('indices',q['attributes']['POSITION'])]['count'],'parents':list(p),'classification':'explicit authored wall display line only, not solid triangle surface'});continue
   pp=reader.trans(reader.accessor(j,b,q['attributes']['POSITION']).astype(float),m);ix=reader.accessor(j,b,q['indices']).ravel()if 'indices'in q else np.arange(len(pp));assert len(ix)%3==0
   xyz=pp[ix].reshape(-1,3,3)[:,:,[0,2,1]]*1000+np.array([4000,5750,0]);total+=len(xyz)
   if owner in moved:xyz[:,:,1]+=320;virtual[owner]+=len(xyz)
   mn=xyz.min(1);mx=xyz.max(1)
   if (arm=='B' and i in (743,745,748))or (arm!='B'and i in (745,746,747,748,749)):
    wall.append({'node':i,'name':n.get('name'),'owner':owner,'bboxPlanMmFL':[mn.min(0).tolist(),mx.max(0).tolist()]})
   for key,(lo,hi)in sweeps.items():
    mask=np.all((mx>=lo)&(mn<=hi),axis=1);cnt=int(mask.sum())
    if cnt:hits[key].append({'node':i,'owner':owner,'triangleAabbCandidates':cnt})
    active=(mx[:,2]>=lo[2])&(mn[:,2]<=hi[2])
    if active.any():
     dd=np.maximum(np.maximum(lo[:2]-mx[active,:2],mn[active,:2]-hi[:2]),0.)
     nearest[key]=min(nearest[key],float(np.linalg.norm(dd,axis=1).min()))
 assert total==(128772 if arm=='B'else 130524)and set(virtual.values())=={1864}
 assert len(lines)==(3 if arm=='B'else 0)and sum(q['count']for q in lines)==(72 if arm=='B'else 0)
 assert len(wall)==(3 if arm=='B'else 5)
 if arm=='B':
  assert all(w['owner']=='wall-fictional-ramen-yoru-b1-kitchen-front'and abs(w['bboxPlanMmFL'][1][1]-3845)<.001 for w in wall)
  assert min(w['bboxPlanMmFL'][0][2]for w in wall if w['node']==745)>2119.99
 else:
  assert all(abs(w['bboxPlanMmFL'][1][1]-3860.75)<.001 for w in wall if w['node']in(747,748))
 x,y,X,Y=plan['plan']['counterExternalPlanMm'];clo=np.array([x,y,0.]);chi=np.array([X,Y,900.]);cb={}
 for k,(lo,hi)in sweeps.items():
  cb[k]={'inclusiveAabbIntersection':bool(np.all(chi>=lo)&np.all(clo<=hi)), 'minHorizontalGapMm':float(np.linalg.norm(np.maximum(np.maximum(lo[:2]-chi[:2],clo[:2]-hi[:2]),0)))}
 assert not any(x['inclusiveAabbIntersection']for x in cb.values())
 return {'arm':arm,'rawSHA256':sha(raw),'actualTriangles':total,'actualFixtureCount':24,'virtualFiveStoolTriangleCounts':virtual,'authoredOrLegacyWallGeometry':wall,'excludedDisplayLines':lines,'sweeps':{k:{'triAabbCandidates':hits[k],'nearestActualTriangleAabbHorizontalMm':nearest[k],'externalCounter':cb[k]}for k in sweeps}}
def main(A0,B,A1,plan_path,b1_receipt):
 assert sha(plan_path)=='8216072f6f1b552c12f812b7f45c2890b8b28ed9b7241c5100509e3f5dab31d2'
 assert sha(b1_receipt)=='56d7e48de2d56553f91e46334a90ecaf749b74a0ea713717a2da914124b2c383'
 plan=json.loads(plan_path.read_text());r=json.loads(b1_receipt.read_text())
 assert plan['terminal']=='PASS_B1_C320_NATIVE_BYTES_AND_NOMINAL_ROUTE_ONLY'and plan['candidateSHA256']=='6513c22bd4ff3eac6bb87d93bc5a3c7fd03a77245c00ee6f857d2e8bd21c5cdb'
 assert r['terminal']=='YORU_B1_CG_RAW_TARGET_ONLY_PASS_DIAGNOSTIC'and r['restorationByteExact']and r['fixtureRowsExact']==24 and r['assetRosterExact']==12 and r['ceilingCount']==0 and r['rawSha']==list(PIN.values())
 V=P('/tmp/n180-current-raw.py');assert sha(V)=='3baa94ed94c3627828bab1b76c5890b3c828b76a74a7d13f317d875fd99ce77d'
 spec=importlib.util.spec_from_file_location('reader',V);reader=importlib.util.module_from_spec(spec);spec.loader.exec_module(reader)
 arms=[inspect(p,k,plan,reader)for p,k in zip((A0,B,A1),PIN)]
 a,b,c=arms;assert A0.read_bytes()==A1.read_bytes()and dict(a,arm='A1')==c
 ok=all(not w['triAabbCandidates']for q in arms for w in q['sweeps'].values())
 result={'terminal':'PASS_B1_ACTUAL_A0_B_A1_VIRTUAL_C320_GEOMETRIC_SWEEPS_ONLY'if ok else'HOLD_B1_ACTUAL_VIRTUAL_C320_SWEEP_CANDIDATES','sourceB1IndependentReceiptSHA256':sha(b1_receipt),'sourcePlanSHA256':sha(plan_path),'arms':arms,'sameLaneA0A1ByteExact':True,'nativeC320ActualProduced':False,'counterNativePlaced':False,'sameLaneCeilingCount':0,'scope':'actual A0/B/A1 raw no-ceiling B1 comparison, virtual five stools + external counter only, no native candidate actual or placement/operation/egress/load approval; customer route starts inside closed door, service zone semantic overrun unresolved'}
 print(json.dumps(result,ensure_ascii=False,indent=2));return ok
if __name__=='__main__':
 a=sys.argv[1:];assert len(a)==5;sys.exit(0 if main(*map(P,a))else 2)
