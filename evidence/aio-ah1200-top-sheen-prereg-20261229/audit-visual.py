"""Fresh same-studio A0/B/A1 only. Objective sheen experiment, not noise/finish certification."""
import json,hashlib,sys,copy
from pathlib import Path
import numpy as np
from PIL import Image
D=Path(__file__).parent;dirs=[Path(x)for x in sys.argv[1:]];assert len(dirs)==3
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
original=Path('/tmp/aio-ah1200-model/actual-run/render/actual-studio.png');hist=Path('/tmp/aio-ah1200-model/actual-run/render/render-receipt.json')
assert sha(original)=='c66ede12891f79b196c1167f19b2b28b15b55fd7e6f81cfe6da370f40744d869'
p=json.loads((D/'patch-preflight.json').read_text());n=next(x for x in p['rows']if x['lod']=='near')
imgs=[];receipts=[]
for path,var in zip(dirs,['A0','B','A1']):
 f=path/'actual-studio.png';r=json.loads((path/'render-receipt.json').read_text())
 assert r['status']=='ACTUAL_STUDIO_REFERENCE_NOT_VISUAL_ADMISSION' and r['variant']==var and r['imageSHA256']==sha(f) and r['imageBytes']==f.stat().st_size
 assert r['resolution']==[520,520] and r['spp']==32 and r['cpuThreads']==1 and not r['denoise']
 assert r['inputGLBSHA256']==(n['B_candidateSha256']if var=='B'else n['A_sha256']) and r['originalRawSHA256']==n['A_sha256']
 im=np.array(Image.open(f).convert('RGB'));assert im.shape==(520,520,3);imgs.append(im);receipts.append(r)
def norm(r,top=False,historical=False):
 r=copy.deepcopy(r)
 for k in ('variant','inputGLBSHA256','originalRawSHA256','actualNearSHA256','imageSHA256','imageBytes'):r.pop(k,None)
 if top:
  for o in r['sceneConfig']['importedRoles']:
   if o['role']=='top':o['roughness']=None
 return r
checks={'A0_A1_RGBExact':np.array_equal(imgs[0],imgs[2]),'A0_A1_sceneExact':norm(receipts[0])==norm(receipts[2]),'A0_B_nonTargetSceneExact':norm(receipts[0],True)==norm(receipts[1],True),'historical_A0_RGBExact':np.array_equal(imgs[0],np.array(Image.open(original).convert('RGB'))),'historical_A0_sceneExact':norm(receipts[0])==norm(json.loads(hist.read_text()))}
for r in receipts:
 o=next(x for x in r['sceneConfig']['importedRoles']if x['role']=='top');assert abs(o['roughness']-(.24 if r['variant']=='B'else .34))<1e-6
w=np.array([.2126,.7152,.0722]);A,B,A1=[a.astype(float)@w for a in imgs]
mrec=json.loads((D/'frozen-mask-receipt.json').read_text());rows={};mt={}
for name,p in mrec['rows'].items():
 f=D/(name+'-mask.png');assert sha(f)==p['maskSha256'];m=np.array(Image.open(f))>0;assert m.sum()==p['pixels'];mt[name]=m
 dy=B[m]-A[m];ab=np.abs(dy)
 q={'pixels':int(m.sum()),'A0_medianDN':float(np.median(A[m])),'B_medianDN':float(np.median(B[m])),'signedMeanDeltaDN':float(dy.mean()),'meanAbsDeltaDN':float(ab.mean()),'p95AbsDeltaDN':float(np.quantile(ab,.95)),'A0_clipFracLuma245':float((A[m]>=245).mean()),'B_clipFracLuma245':float((B[m]>=245).mean()),'B_anyChannel245Frac':float((imgs[1][m].max(axis=1)>=245).mean())}
 if name in ('top_sheet','top_lips'):ok=abs(q['B_medianDN']-q['A0_medianDN'])<=20 and q['B_clipFracLuma245']<=.02 and q['B_anyChannel245Frac']<=.02
 elif name.startswith('bg_'):ok=q['meanAbsDeltaDN']<=2 and q['p95AbsDeltaDN']<=4
 else:ok=abs(q['signedMeanDeltaDN'])<=3 and q['meanAbsDeltaDN']<=5 and q['p95AbsDeltaDN']<=12
 q['pass']=ok;checks[name]=ok;rows[name]=q
blocks=mrec['blocks'];assert len(blocks)==197 and all(mt['top_sheet'][y:y+8,x:x+8].all()for y,x in blocks)
def spread(Y):
 vals=np.array([Y[y:y+8,x:x+8].mean()for y,x in blocks]);return float(np.quantile(vals,.9)-np.quantile(vals,.1))
a,b=spread(A),spread(B);assert abs(a-mrec['A0_historicalBlockP90minusP10DN'])<1e-10
checks['topSheetLargeScaleSheenSpreadIncrease']=b-a>=5
result={'status':'PASS_LOCAL_INFERRED_SHEEN_REFERENCE_ONLY'if all(checks.values())else'HOLD_LOCAL_VISUAL_GATE','checks':checks,'rows':rows,'topSheetFrozen197BlockSpread':{'A0DN':a,'BDN':b,'deltaDN':b-a,'requiredIncreaseDN':5},'noiseImprovementClaim':False,'exactManufacturerFinishCertified':False,'wholeVisual':'HOLD','physicalAdmission':False,'nativeAdmission':False}
print(json.dumps(result,indent=2))
