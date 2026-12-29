"""Independent receipt-level readback of actual source preflight, no new render."""
from pathlib import Path
import json,hashlib,collections,sys,struct
import numpy as np
D=Path(__file__).resolve().parent;Q=D/'actual-preflight/receipt.json';R=D/'restore/tmp/localmart-fos6-merch-inner-v1-B/receipt.json';C=D/'exact-raw-camera.json'
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
r=json.loads(Q.read_bytes());p=json.loads(R.read_bytes());c=json.loads(C.read_bytes())
assert r['terminal']=='PASS_ACTUAL_BLENDER_E5C_FULL_PRIVATE_FOS6_SOURCE_PREFLIGHT_ONLY'
assert r['sourceOriginalRawSHA']==c['sourceRawSha256']==p['merchScope']['sourceRawSha']
assert r['sourceOriginalMeshSignatureExact']==p['merchScope']['sourceMeshSignatureAfter'] and r['sourceInner204MeshSignatureExact']==p['merchScope']['merchMeshSignature']
assert r['sourceOriginalTriangles']==99710 and r['priorInnerTriangles']==4128 and r['newOuterTriangles']==4968 and r['totalTriangles']==108806
assert r['sourceImportedNodes']==1018 and r['originalFixtures']==33 and r['newProps']==34 and r['unexpectedBvhOverlapCount']==0 and r['previousFixedCameraActualGridChecks']==120
old=collections.defaultdict(list)
for v in p['merchScope']['supportWitnesses']:old[v['propId']].append(v)
n=collections.Counter()
for pid,pt,owner,role,dd,bd in r['newActualSupportRows']:
 assert owner=='fx-mart-gondola1-1'and role.split('.')[0]=='deck' and abs(dd-.001)<2e-5 and abs(bd-.001)<2e-5
 assert any(np.max(abs(np.array(v['worldContactM'])-pt))<2e-6 for v in old[pid])
 n[pid]+=1
assert len(n)==34 and set(n.values())=={5}
assert len(r['actualE5CGridRows'])==len(c['exactGridWitnesses']);hits=collections.Counter();max_error=0
for a,b in zip(r['actualE5CGridRows'],c['exactGridWitnesses']):
 assert a[:2]==b['grid'] and bool(a[-1])==b['newFirstHitStrict']
 if a[-1]:
  assert a[2]==b['candidate'][0];max_error=max(max_error,abs(a[3]-b['candidate'][1]));hits[a[2]]+=1
assert len(hits)==32 and sum(hits.values())==130 and max_error<2e-5
assert r['lightCount']==15 and r['newPropTextureImages']==0 and r['existingImages']==345
assert r['renderProfile']=={'640x360':True,'fixed96CPU1':True,'seed':17,'denoise':False,'rendered':False}
assert r['noNativeMutation'] and not r['physicalSupportAdmission'] and not r['actualRouteVerified'] and not r['wholeQualityAdmission']
o={'terminal':'INDEPENDENT_ACTUAL_BLENDER_E5C_FULL_PRIVATE_FOS6_PREFLIGHT_PASS_ONLY','receiptSHA256':sha(Q),'originalSourceAndPriorInnerSignaturesExact':True,'sourceTriangles':99710,'preservedPriorInnerTriangles':4128,'newOuterTriangles':4968,'totalTriangles':108806,'newActualSupportRows':170,'actualGridCrosscheck120':True,'newVisibleProps':32,'newFirstHitSamples':130,'maxSampleDistanceErrorM':max_error,'sourceExistingImages345':True,'newPropImageTextures0':True,'lightCount15':True,'actualRender':False,'wholeQualityAdmission':False,'nativeMutation':False,'physicalSupportAdmission':False}
f=D/'actual-preflight/independent.json';assert not f.exists();f.write_text(json.dumps(o,indent=2)+'\n');print(o['terminal'],max_error)
