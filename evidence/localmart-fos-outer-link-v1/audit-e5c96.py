"""Independent one-shot E5C fixed96 actual output: exact preflight receipt reuse,
decoded PNG basic signal, no A/B causal or visual admission."""
from pathlib import Path
import json,hashlib,collections
import numpy as np
from PIL import Image
D=Path(__file__).resolve().parent;Q=D/'actual-E5C96/receipt.json';A=D/'actual-preflight/receipt.json';C=D/'exact-raw-camera.json';P=D/'actual-E5C96/E5C.png'
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
assert sha(A)=='7534db8e09d2b3398c4b72f099683e98188ca3b64aa1c29237a24d5853d53eb3' and sha(C)=='e80c722a4e43aafa76ee89da2bfe1977e164e6264c9fb4b879a415c5fa465e9c'
r=json.loads(Q.read_bytes());a=json.loads(A.read_bytes());c=json.loads(C.read_bytes())
assert r['terminal']=='CAPTURED_E5C_ACTUAL_PRIVATE_SOURCE_REFERENCE_ONLY_HUMAN_REVIEW_PENDING'
# All actual source/preflight records reproduced identically in the fresh render process.
skip={'terminal','renderProfile','imageSHA','renderSeconds'}
assert {k:v for k,v in r.items()if k not in skip}=={k:v for k,v in a.items()if k not in skip}
assert r['renderProfile']=={'640x360':True,'fixed96CPU1':True,'seed':17,'denoise':False,'rendered':True}
assert r['imageSHA']==sha(P)
im=np.asarray(Image.open(P).convert('RGB'),int);assert im.shape==(360,640,3)
samples=[]
for g,w in zip(r['actualE5CGridRows'],c['exactGridWitnesses']):
 x,y=g[:2];assert [x,y]==w['grid'] and g[-1]==w['newFirstHitStrict']
 if g[-1]:samples.append(im[y*10+5,x*10+5])
assert len(samples)==130
v=np.asarray(samples,float);luma=v@np.array([.2126,.7152,.0722]);chroma=v.max(1)-v.min(1)
# Diagnostic signal only (not quality, no comparator; no ROI postselection).
assert np.ptp(im)>50 and np.std(luma)>2 and np.ptp(luma)>10
out={'terminal':'PASS_E5C96_SINGLE_CAPTURE_TECHNICAL_VISUAL_HOLD_REVIEW_PENDING','actualReceiptSHA':sha(Q),'preflightExactAllRecordsExceptRenderFields':True,
 'sourceRawSHA':r['sourceOriginalRawSHA'],'sourceMeshSignatureExact':r['sourceOriginalMeshSignatureExact'],'oldInner204MeshSignatureExact':r['sourceInner204MeshSignatureExact'],
 'newProps':34,'actualSupport170':True,'actualVisibleProps32':True,'actualPropGridFirstHits130':True,
 'sourceImages345NoNewPropTextureImages':True,'totalTriangles108806':True,'originalLights15':True,
 'imageSHA':sha(P),'imageSize':[640,360],'bytes':P.stat().st_size,'samples':96,'renderSeconds':r['renderSeconds'],'actualGridSamples':len(samples),'newPropMaskLumaStdDN':float(luma.std()),'newPropMaskLumaRangeDN':float(np.ptp(luma)),'newPropMaskChromaMedianDN':float(np.median(chroma)),
 'differentCameraThanHistoricalCentralB':True,'noComparisonCausalClaim':True,'wholeVisualAdmission':False,'nativeMutation':False,'physicalSupportAdmission':False,'actualRouteVerified':False}
p=D/'actual-E5C96/independent.json';assert not p.exists();p.write_text(json.dumps(out,indent=2)+'\n');print(out['terminal'])
