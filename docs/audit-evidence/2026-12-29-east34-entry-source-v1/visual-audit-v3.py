"""Independent East34 anchor-still technical and descriptive visual metrics audit. Source-only until actual PNGs exist; no renderer."""
import os,sys,json,hashlib
from pathlib import Path as P
import numpy as np
from PIL import Image
S=P('/tmp/east34-entry-source-v1');H=lambda p:hashlib.sha256(P(p).read_bytes()).hexdigest()
accepted=S/'actual-static-v3/receipt.json';expected=os.environ.get('EAST34_ENTRY_STATIC_SHA')
assert expected and len(expected)==64 and H(accepted)==expected
r=json.loads(accepted.read_bytes());assert r['terminal']=='PASS_EAST34_ENTRY_ACTUAL_STATIC_ONLY'and r['privatePrecisionA1Exact']and r['gates'].get('sourceRigGeometryExact')is True and all(r['gates'].values())
mp=accepted.parent/'anchor-masks.npz';assert H(mp)==r['anchorMaskSha256'];m=np.load(mp,allow_pickle=False);names=m['ownerNames'].tolist()
def metrics(rgb,mask):
 n=int(mask.sum())
 if not n:return {'pixels':0}
 q=rgb[mask];l=(rgb[:,:,0]*0.2126+rgb[:,:,1]*0.7152+rgb[:,:,2]*0.0722)
 # Erode semantic mask one pixel in all eight directions. Metric includes texture, shading and MC noise; not causal noise measurement.
 interior=mask[1:-1,1:-1].copy()
 near=[]
 for dy in (0,1,2):
  for dx in (0,1,2):interior&=mask[dy:dy+358,dx:dx+638];near.append(l[dy:dy+358,dx:dx+638])
 h=np.abs(l[1:-1,1:-1]-np.median(np.stack(near),axis=0))[interior]
 return {'pixels':n,'nearWhiteAllChannels250Fraction':float(np.mean(np.all(q>=250,axis=1))),'nearBlackAllChannels5Fraction':float(np.mean(np.all(q<=5,axis=1))),'lumaP05P50P95DN':np.percentile(l[mask],[5,50,95]).tolist(),'medianRGB':np.median(q,axis=0).tolist(),'erodedInteriorPixels':int(interior.sum()),'median3x3LocalAbsResidualDN':float(np.median(h))if len(h)else None,'p90LocalAbsResidualDN':float(np.percentile(h,90))if len(h)else None}
results=[];seen=set()
for p in map(P,sys.argv[1:]):
 assert p.name=='receipt.json'and p.parent.name.startswith('actual-stills-v3-guarded-')and p.parent.parent==S
 a=json.loads(p.read_bytes());assert a['actualStillAcceptedStaticVersion']=='actual-static-v3'and a['actualStillStaticProofSHA']==expected
 assert a['combinedSourceFingerprint']==r['combinedSourceFingerprint']and a['sourceSupplementalFingerprint']==r['sourceSupplementalFingerprint']and a['rig']==r['rig']and a['settings']==r['settings']
 assert a['anchorMaskSha256']==r['anchorMaskSha256'] and H(p.parent/'anchor-masks.npz')==r['anchorMaskSha256']
 complete=a['terminal']=='CAPTURED_EAST34_ENTRY_ANCHOR_STILLS_PENDING_INDEPENDENT_VISUAL_REVIEW'
 if complete:assert a['privatePrecisionA1Exact']and [x['frameIndex']for x in a['frames']]==a['actualStillRequest']
 else:assert a['terminal'].startswith('HOLD_EAST34_ENTRY_') and a['frames']
 for x in a['frames']:
  i=x['frameIndex'];assert i in (2,8,14)and i not in seen;seen.add(i)
  assert x['file']==f'anchor-{i:02d}.png'and x['actualCamera']==next(z['actual']for z in r['cameraTransforms']if z['index']==i)
  f=p.parent/x['file'];assert H(f)==x['rawSHA256']and f.stat().st_size==x['bytes'];im=Image.open(f);assert im.mode=='RGB' and im.size==(640,360) and im.format=='PNG';im.verify();rgb=np.asarray(Image.open(f));assert rgb.shape==(360,640,3)and rgb.dtype==np.uint8 and hashlib.sha256(rgb.tobytes()).hexdigest()==x['decodedRgbSHA256']
  arr=m['owner'+str(i)];feat=m['feature'+str(i)];hist=np.bincount(arr.ravel(),minlength=len(names));maskr=next(v for v in r['representativeMasks']if v['frame']==i);assert {k:int(hist[j])for j,k in enumerate(names)if hist[j]}==maskr['counts'];assert {str(j):int((feat==j).sum())for j in range(1,6)}==maskr['featureCounts']
  roles={'whole':np.ones((360,640),bool),'doorLeaf0':feat==1,'doorLeaf1':feat==2,'glyphFirstHit':feat==3,'fictionalSite':feat==4,'nativeFloor':feat==5}
  for j in ['fixture-fictional-cafe-morning-light-seat0-t','fixture-fictional-cafe-morning-light-seat1-t','fixture-fictional-cafe-service-redesign-bl005-reference','fixture-fictional-cafe-morning-light-pickup-table-reference','ceiling-fictional-cafe-P0-service-reference-v1']:
   if j in names:roles[j]=arr==names.index(j)
  results.append({'frameIndex':i,'shot':x['shot'],'rawPngSHA256':H(f),'bytes':f.stat().st_size,'captureReceiptSHA256':H(p),'captureProcessComplete':complete,'ownerFeatureCountsExact':True,'sourceRigCameraExactFromReceipt':True,'metrics':{k:metrics(rgb,v)for k,v in roles.items()},'visualReview':'PENDING separate human eyes at native 640×360; no quality or legibility claims from owner pixels/texture residual'})
print(json.dumps({'terminal':'TECHNICAL_IMAGE_AUDIT_CAPTURED_COMPLETE_3_VISUAL_PENDING'if len(seen)==3 and all(q['captureProcessComplete']for q in results)else'TECHNICAL_IMAGE_AUDIT_PARTIAL_CAPTURE_VISUAL_PENDING','sourceStaticSHA':expected,'frames':sorted(results,key=lambda q:q['frameIndex']),'scope':'Technical source/PNG/owner masks, no new rendering. Local high-pass includes material texture and shading, NOT isolated noise. Straight first-hit masks do not imply opacity, actual visual quality/legibility or accessibility. No video or AAA admission.'},ensure_ascii=False,indent=2))
