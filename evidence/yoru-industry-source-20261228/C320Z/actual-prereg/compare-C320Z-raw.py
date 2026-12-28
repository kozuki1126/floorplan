"""Independent C320Z actual raw strict identity after five root-z translations. No render/native counter."""
import pathlib,sys,json,hashlib,importlib.util,numpy as np,copy,math
P=pathlib.Path;sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest();digest=lambda b:hashlib.sha256(b).hexdigest()
AS='c8e4ed06dac2d9359ba38334a6ed7566be57b48a7025e56abf874b447a6d6bd7';BS='5c2c65b3460bf744fcb75ca1079c71e564c68bc832960e2148cadee1feffb53c'
PRIOR='8f75858bdbfe1bc4deebf58dc781d4f38b1b8b11e21a85008287283a35cffcd6'
EXPECTED={'files':1255,'sha256':'f128aef2c3f0b6df2e03bab15e7899454b630177875e9ac5304a76b509d0d1eb','algorithm':'sorted-src-path-NUL-size-NUL-sha256-LF-v1'}
TARGET={'fixture-fictional-ramen-yoru-stool'+str(i)for i in range(5)}
V=P('/tmp/n180-current-raw.py');assert sha(V)=='3baa94ed94c3627828bab1b76c5890b3c828b76a74a7d13f317d875fd99ce77d'
spec=importlib.util.spec_from_file_location('reader',V);h=importlib.util.module_from_spec(spec);spec.loader.exec_module(h)
def load_arm(directory,arm,cad,cp):
 rp=directory/'worker/receipt.json';gp=directory/'worker/offline-diagnostic.glb';sp=directory/'supervisor.json';r=json.loads(rp.read_text());s=json.loads(sp.read_text())
 assert r['terminal']==s['terminal']=='YORU_C320Z_RAW_DISCOVERY_ONLY_NOT_ADMITTED' and s['workerExit']['code']==0 and s['workerReceiptSha']==sha(rp)
 assert r['nativeSha']==s['nativeSha']==(BS if arm=='B'else AS)and r['canonicalSha']==s['canonicalSha']==cad['canonicalB'if arm=='B'else'canonicalA0']
 assert r['discovery']['cadReceiptSha']==sha(cp) and r['output']['fileSha']==s['outputSha']==sha(gp) and r['discovery']['arm']==s['arm']==arm
 assert s['sourceInventory']==s['sourceAfter']==EXPECTED and not any(r[k]or s[k]for k in('rendererAdmission','videoAdmission','packageAdmission'))
 assert r['cgEvidence']['registeredCeilingIds']==r['cgEvidence']['includedCeilingIds']==[]and 'passiveCeiling'not in r['cgEvidence']
 assert len(r['fixtureRows'])==24 and len(r['assetRoster'])==12
 return gp,r,s
def raw_roots(j):
 W=list(h.walk(j,h.scene_roots(j)));assert len(W)==967
 roots={i:n['extras']['selectableId']for i,n,m,p in W if n.get('extras',{}).get('importedAssetTransformAuditVersion')=='imported-fixture-transform-v1'}
 assert len(roots)==24 and TARGET.issubset(roots.values());return W,roots
def raw_sweeps(j,bin,plan):
 W,roots=raw_roots(j);S={}
 for key,s in plan['plan']['nominalRouteSweeps'].items():
  x,y,X,Y=s['sweptAabbMm'];S[key]=(np.array([x,y,.1]),np.array([X,Y,1800]))
 hits={k:[]for k in S};nearest={k:float('inf')for k in S};lines=[];total=0;guard=[];zone=[]
 for i,n,m,p in W:
  e=n.get('extras',{});name=n.get('name','');owner=next((roots[k]for k in reversed(p+(i,))if k in roots),None)or e.get('selectableId')or name or str(i)
  if name.startswith('Service_'):guard.append((i,name))
  if e.get('selectableId')=='zone-fictional-ramen-yoru-service' or e.get('zoneId')=='zone-fictional-ramen-yoru-service':zone.append((i,name))
  if 'mesh'not in n:continue
  for q in j['meshes'][n['mesh']]['primitives']:
   mode=q.get('mode',4)
   if mode!=4:
    mat=j['materials'][q['material']]
    assert mode==1 and(i,q['material'])in((744,178),(746,180),(749,182))and tuple(p)==(0,1,742)and mat.get('extras',{}).get('gltfCompatibilitySourceMaterialType')=='LineBasicMaterial'and 'KHR_materials_unlit'in mat.get('extensions',{})
    lines.append({'node':i,'material':q['material'],'mode':mode,'count':j['accessors'][q.get('indices',q['attributes']['POSITION'])]['count']});continue
   pp=h.trans(h.accessor(j,bin,q['attributes']['POSITION']).astype(float),m);ix=h.accessor(j,bin,q['indices']).ravel()if 'indices'in q else np.arange(len(pp));assert len(ix)%3==0
   xyz=pp[ix].reshape(-1,3,3)[:,:,[0,2,1]]*1000+np.array([4000,5750,0]);total+=len(xyz);mn=xyz.min(1);mx=xyz.max(1)
   for key,(lo,hi)in S.items():
    mask=np.all((mx>=lo)&(mn<=hi),axis=1);cnt=int(mask.sum())
    if cnt:hits[key].append({'node':i,'owner':owner,'triangleAabbCandidates':cnt})
    active=(mx[:,2]>=lo[2])&(mn[:,2]<=hi[2])
    if active.any():
     d=np.maximum(np.maximum(lo[:2]-mx[active,:2],mn[active,:2]-hi[:2]),0.)
     nearest[key]=min(nearest[key],float(np.linalg.norm(d,axis=1).min()))
 assert total==128772 and len(lines)==3 and sum(x['count']for x in lines)==72
 assert guard==zone==[],('unexpected source-derived service guard or zone physical geometry',guard,zone)
 x,y,X,Y=plan['plan']['counterExternalPlanMm'];clo=np.array([x,y,0.]);chi=np.array([X,Y,900.]);cb={}
 for k,(lo,hi)in S.items():
  cb[k]={'inclusiveAabbIntersection':bool(np.all(chi>=lo)&np.all(clo<=hi)),'minHorizontalGapMm':float(np.linalg.norm(np.maximum(np.maximum(lo[:2]-chi[:2],clo[:2]-hi[:2]),0)))}
 assert not any(q['inclusiveAabbIntersection']for q in cb.values()) and not any(hits.values()),(hits,cb)
 return {'actualTriangles':total,'displayLines':lines,'serviceGuardNodesAbsent':True,'sourceZoneOwnedSolidAbsent':True,'sweeps':{k:{'triAabbCandidates':hits[k],'nearestActualTriangleAabbHorizontalMm':nearest[k],'externalCounter':cb[k]}for k in S}}
def main():
 A0,B,A1,CP,PLAN,OUT=map(P,sys.argv[1:]);assert not OUT.exists()
 cad=json.loads(CP.read_text());assert cad['terminal']=='YORU_C320Z_NATIVE_CAD_PASS_ONLY'and cad['canonicalA0']=='42aab78e7dff1e0b136af9d234eeb862b32121c1962212031da5e120ac4c03d6'
 assert sha(PLAN)=='8216072f6f1b552c12f812b7f45c2890b8b28ed9b7241c5100509e3f5dab31d2';p=json.loads(PLAN.read_text())
 a,b,c=[load_arm(d,k,cad,CP)for d,k in zip((A0,B,A1),('A0','B','A1'))]
 assert sha(a[0])==sha(c[0])==PRIOR and a[0].read_bytes()==c[0].read_bytes(),'prior B1 exact A0/A1 raw'
 assert a[1]['fixtureRows']==c[1]['fixtureRows'] and a[1]['assetRoster']==b[1]['assetRoster']==c[1]['assetRoster']
 assert a[1]['cgEvidence']==b[1]['cgEvidence']==c[1]['cgEvidence']
 removed=[q for q in b[1]['cgEvidence']['removedPlanningRows']if q['zoneId']=='zone-fictional-ramen-yoru-service'];assert removed==[{'zoneId':'zone-fictional-ramen-yoru-service','role':'kind-surface'},{'zoneId':'zone-fictional-ramen-yoru-service','role':'tint'}]
 f0={r['id']:r for r in a[1]['fixtureRows']};f1={r['id']:r for r in b[1]['fixtureRows']};assert set(f0)==set(f1)
 rows=[]
 for id in f0:
  x,y=f0[id],copy.deepcopy(f1[id])
  if id in TARGET:
   assert x['authored']['y']==5.5 and y['authored']['y']==5.82;y['authored']['y']=5.5
   assert abs(y['position'][2]-x['position'][2]-.32)<1e-9;y['position'][2]=x['position'][2]
   for k in ('min','max'):
    assert abs(y['worldAabbM'][k][2]-x['worldAabbM'][k][2]-.32)<1e-7;y['worldAabbM'][k][2]=x['worldAabbM'][k][2]
   assert abs(y['worldAabbSizeM'][2]-x['worldAabbSizeM'][2])<1e-7;y['worldAabbSizeM'][2]=x['worldAabbSizeM'][2]
   rows.append(id)
  assert x==y,(id,'non-translation fixture receipt')
 assert set(rows)==TARGET
 ja,ba=h.read(a[0]);jb,bb=h.read(b[0]);wa,ra=raw_roots(ja);wb,rb=raw_roots(jb);assert ra==rb
 assert ba==bb,'raw BIN accessor/texture bytes changed'
 rev=copy.deepcopy(jb);delta=[]
 for i,id in ra.items():
  if id not in TARGET:continue
  x=ja['nodes'][i];y=rev['nodes'][i];assert 'matrix'in x and 'matrix'in y and len(x['matrix'])==len(y['matrix'])==16
  assert abs(y['matrix'][14]-x['matrix'][14]-.32)<1e-9;delta.append({'node':i,'owner':id,'deltaGlTFZ_M':y['matrix'][14]-x['matrix'][14]})
  y['matrix'][14]=x['matrix'][14]
 assert len(delta)==5
 assert rev==ja,'raw non-target path/material/accessor/texture/metadata JSON differs beyond five root matrix-z positions'
 for (i,n,m,pa),(I,N,M,pb)in zip(wa,wb):
  assert i==I and pa==pb
  isTarget=any(ra.get(k)in TARGET for k in pa+(i,))
  wanted=m.copy()
  if isTarget:wanted[2,3]+=.32
  if isTarget:assert np.max(np.abs(wanted-M))<1e-9
  else:assert np.array_equal(wanted,M)
 sweep=raw_sweeps(jb,bb,p)
 out={'terminal':'PASS_ACTUAL_C320Z_NATIVE_CG_RAW_FIVE_STOOL_TRANSLATIONS_ONLY','sourceCadSHA256':sha(CP),'sourceC320PlanSHA256':sha(PLAN),'nativeSha':[AS,BS,AS],'rawSha':[sha(x[0])for x in(a,b,c)],'priorB1RawExactA0A1':True,'rawBINExact':True,'rawJsonExactAfterFiveRoots':True,'exactOtherNodes':962,'fiveRootDelta':delta,'fixtureRowsExactExceptFiveY':True,'removedServicePlanningRowsExact':removed,'actualCandidateRawRouteGate':sweep,'counterPlaced':False,'nativeGapFulfilled':False,'scope':'CG include-registered no ceiling; actual five translated chairs and source service-zone semantic change only. No counter native placement, visual/operation/installation/physical compliance. Customer route starts inside closed door. Actual normal/design mode guard or annotation appearance remains separate.'}
 OUT.write_text(json.dumps(out,ensure_ascii=False,indent=2)+'\n');print(out['terminal'])
if __name__=='__main__':main()
