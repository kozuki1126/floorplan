#!/usr/bin/env python3
"""Generate exact source-bound YORU interior still plan only after actual directed import gate; stdout JSON."""
import hashlib,json,sys
from pathlib import Path
P=Path;H=lambda b:hashlib.sha256(b).hexdigest()
def exact(p,h):
 b=P(p).read_bytes();assert H(b)==h,p;return b
N='be3b084033232eb9ff953c89eaea35964f5f0bb9707fea36b7c40e6a5a302660';C='89cf0653f05c833c63ef7082f816dcb3e9884e7030f7a95bbe50f7489d2105d8';G='c90854a77ed1aecea150de9edd110ce649a58f59b0b1b56e711099f4bc0f3d5f';R='929f5d7918f239f926e16ad4f5945ed06476c466290834a0fadb97cfef2903c3';I='bf527e510bc86a61ffa8cf4fa97bdca5481ad78bf50179836a203bba5b35fdf9';K='f3d8c2c77d628f332966f98673f76f57ff779ae4a8cb58daf05f8cc9cec77599'
native=json.loads(exact('/tmp/yoru-private-ceiling.floorplan.json',N));exact('/tmp/yoru-cad-1255/canonical-B.json',C);exact('/tmp/offline-cg-result-yoru-passive-v1/worker/offline-diagnostic.glb',G);raw=json.loads(exact('/tmp/offline-cg-result-yoru-passive-v1/worker/receipt.json',R));audit=json.loads(exact('/tmp/yoru-raw-independent-v1.json',I));cam=json.loads(exact('/tmp/yoru-camera-interior-v1.json',K))
assert raw['terminal']=='YORU_RAW_DISCOVERY_ONLY_NOT_ADMITTED'and raw['nativeSha']==N and raw['canonicalSha']==C and raw['output']['fileSha']==G and len(raw['fixtureRows'])==24
assert audit['terminal']=='PASS_YORU_PRIVATE_NATIVE_RAW_SOURCE_ONLY'and audit['physicalTriangles']==130536 and audit['sourceRawSha']==G
assert cam['terminal']=='PASS_YORU_I_FIXED_CAMERA_RAW_WITNESSES_ONLY'and cam['sourceRawSha']==G and cam['sourceIndependentReceiptSha']==I
assert len(sys.argv)==3,'explicit derivative and actual audit receipt paths'
der=P(sys.argv[1]);irP=P(sys.argv[2]);ir=json.loads(irP.read_bytes());dh=H(der.read_bytes());rh=H(irP.read_bytes())
assert ir['terminal']=='YORU_DIRECTED_IMPORT_GEOMETRY_PASS_ONLY'and ir['rawSourceSha256']==G and ir['privateDerivativeSha256']==dh and ir['A']==130504 and ir['B']==130536 and ir['restoredFaces']==32 and ir['lineSegments']==0 and len(ir['rows'])==848
assert native['project']['id']=='business-sample-fictional-ramen-yoru'and native['project']['frontage']==8 and native['project']['depth']==11.5 and len(native['fixtures'])==24
targets=[{'ownerId':z['owner'],'pointPlanMmFL':z['targetPlanMmFL']}for z in cam['witnesses']if z['required']and z['screenMarginPass']and z['firstMarkerPass']]
assert [z['ownerId']for z in targets]==['fixture-fictional-ramen-yoru-stool2','fixture-fictional-ramen-yoru-seat0-t']
assert cam['eyePlanMmFL']==[4100,10600,1620]and cam['targetPlanMmFL']==[4400,4500,1050]and cam['lensMm']==24
lights=[]
for i,(x,y)in enumerate([(-2,-3.25),(2,-3.25),(0,-.25),(0,3.25)],1):
 lights.append({'id':'CG-reference-indoor-neutral-'+str(i),'shape':'DISK','locationWorldM':[x,y,2.65],'targetWorldM':[x,y,.75],'illustrativeEnergyW':45,'sizeM':1.2,'colorRGB':[1,1,1]})
# Single interior first; independent exterior target evidence not assumed, no kitchen marker claim.
plan={'schema':'industry-source-bound-still-plan-v1','sourceAuthority':'fictional-native-reference-only','projectId':native['project']['id'],'fixtureCount':24,'expectedRawTriangleCount':130536,'source':{'nativeSha256':N,'canonicalSha256':C,'glbSha256':G,'rawReceiptSha256':R,'expectedRawTerminal':raw['terminal'],'sourcePins':raw['sourcePins'],'independentRaw':{'sha256':I,'terminal':audit['terminal']},'cameraProof':{'sha256':K,'terminal':cam['terminal']},'privateImport':{'derivativeSha256':dh,'auditReceiptSha256':rh,'terminal':ir['terminal'],'rawField':'rawSourceSha256','derivativeField':'privateDerivativeSha256','triangleCountField':'B','restoredCountField':'restoredFaces','expectedRestoredCount':32}},'shots':[{'id':'YORU-customer-interior','label':'夜凪麺房 customer view, fictional interior; cooking equipment optional occluded by generated zone partition; no operation claim','levelId':'level_ground','eyePlanMmFL':cam['eyePlanMmFL'],'aimPlanMmFL':cam['targetPlanMmFL'],'lensMm':cam['lensMm'],'sourceCameraContext':'fixed proposed customer eye, stool/table source first hit; optional kitchen occlusion documented and unresolved','targets':targets}],'lighting':{'scope':'illustrative-neutral-CG-only-not-photometry','worldColor':[.65,.65,.65],'worldStrength':.45,'areaLights':lights},'profile':{'resolution':[640,360],'samples':32},'limitations':['Original 24 fixtures/12 assets and 5 unplaced requirements retained; all source dimensions exact; private import restores 32 source inverse faces only, no source edits.','Generated kitchen portal/partition blocks optional cooking markers; no hidden walls or fake kitchen view.','Illustrative area lights only; no actual installed lighting, lux, operation, safety or video certification.','Exterior requires separate exact source camera/target evidence before inclusion.']}
print(json.dumps(plan,indent=2,ensure_ascii=False,allow_nan=False))
