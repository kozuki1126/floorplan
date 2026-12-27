"""Fresh A0/B/A1 exterior context technical comparison, no independent visual rating."""
import pathlib,hashlib,json,sys,numpy as np
from PIL import Image
H=lambda p:hashlib.sha256(p.read_bytes()).hexdigest();assert len(sys.argv)==4;dirs=[pathlib.Path(x)for x in sys.argv[1:]];rs=[json.loads((p/'EX1-receipt.json').read_text())for p in dirs];ps=[json.loads((p/'preflight.json').read_text())for p in dirs]
for mode,d,r,p in zip(('A0','B','A1'),dirs,rs,ps):
 assert r['mode']==p['mode']==mode and p['terminal']=='PASS_EX1_ACTUAL_SOURCE_CONTEXT_GEOMETRY_ONLY' and all(p['checks'].values()) and H(d/'preflight.json')==r['preflightSHA'] and H(d/r['frame']['file'])==r['frame']['sha256']
 assert r['sourceUnchanged'] and r['contextUnchanged'] and r['sourceFingerprint']=='42d98605ab2e9b2903b408a8babdc24adfaff4b4aadec3e6da26d2d02b9027f6' and p['visibilityCounts']['forbiddenSourceOcclusion']==0
 assert r['projectSHA']=='28d550e18ba202a99c0064eac0415dd5b1c18ec9110626aea927bb61039ecbdc' and r['glbSHA']=='2a4f33fdc32b8d707c63ed51b82931b21ac0a8aa3908e9bc4293e9a0105567a1'
 assert r['scriptSHA']=='4b2a05a70461d74b463aa0cb28480ea0fe5e122da40523a2f3c97e3c89b3102d' and r['descriptorSHA']=='de9c8615e0156572b339ed827fb9c03a5ed34229f232f5fac2881483c9315bbc' and r['staticSHA']=='15f7d4cfa2cf93a5e9e92611945bf6b4bef2fde02bf927911b33b4e92b641189'
 assert r['terminal']==('EX1_B_ONLY_ACTUAL_PARTIAL_DIAGNOSTIC_A0_A1_PENDING'if mode=='B'else'EX1_CONTROL_ACTUAL_STILL_ONLY')
 assert r['camera']['margin']>=.08 and r['camera']['sourceTriangles']==199574 and r['camera']['contextTriangles']==(74 if mode=='B'else 0) and r['camera']['combinedTriangles']==199574+(74 if mode=='B'else 0)
 assert all(v>=3 for v in r['sourceFirstHitCounts'].values())
 if mode=='B': assert all(r['contextFirstHitCounts'][k]>=3 for k in ('shadow-receiving-ground','entrance-approach','street')) and len(p['context']['actualContext'])==6
 else:assert not any(r['contextFirstHitCounts'].values()) and p['context']=={}
for k in ['sourceFingerprint','sourceSupplementaryFingerprint','actualSky','internalLights','nativePassiveEmission','renderSettings','projectSHA','glbSHA','descriptorSHA','staticSHA','scriptSHA']:assert rs[0][k]==rs[1][k]==rs[2][k],('non-target exact',k)
for k in ['shot','eyeWorld','targetWorld','boundsNormalizedBottomOrigin','margin','nearSourceDepthM','nearFrustumProbes','sourceTriangles']:assert rs[0]['camera'][k]==rs[1]['camera'][k]==rs[2]['camera'][k],('fixed camera source proof',k)
assert rs[0]['contextFingerprint']==rs[2]['contextFingerprint'] and rs[0]['contextFingerprint']!=rs[1]['contextFingerprint']
# Geometry first-hit masks of the native opening/entry/sign cannot be affected by context.
assert ps[0]['sourceFirstHitMasks']==ps[1]['sourceFirstHitMasks']==ps[2]['sourceFirstHitMasks']
a,b,a1=[np.array(Image.open(d/r['frame']['file']).convert('RGB'))for d,r in zip(dirs,rs)];assert a.shape==b.shape==a1.shape==(540,960,3) and np.array_equal(a,a1),'fresh no-context A0/A1 decoded RGB exact HOLD'
assert not np.array_equal(a,b),'actual context image did not change'
print(json.dumps({'terminal':'PASS_EX1_FICTIONAL_CONTEXT_TECHNICAL_ONLY','nativeMasksExact':True,'A0A1DecodedRGBExact':True,'sourceUnchanged':True,'contextTriangles74':True,'forbiddenSourceOcclusion':0,'candidateSourceFirstHitCounts':rs[1]['sourceFirstHitCounts'],'candidateContextFirstHitCounts':rs[1]['contextFirstHitCounts'],'candidateFramingMargin':rs[1]['camera']['margin'],'independentVisualReviewPending':True,'scope':'fictional context and fixed exterior native-source sightline diagnostic only; no actual site/photometry/accessibility/AAA or interior day-light gate'},indent=2))
