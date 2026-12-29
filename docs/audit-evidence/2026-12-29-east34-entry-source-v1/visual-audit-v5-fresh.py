"""Independent East34 fresh V5 .blend anchor-still audit. Historical V3 masks only static overlays, stage1 materialization exact, no route/mask repeat or fresh pane rollback. No renderer."""
import os,sys,json,hashlib
from pathlib import Path as P
import numpy as np
from PIL import Image
S=P('/tmp/east34-entry-source-v1');V5_ROOT=P('/workspace/scratch/ccdb7c42ce26/east34-v5-snapshot');H=lambda p:hashlib.sha256(P(p).read_bytes()).hexdigest()
accepted=S/'actual-static-v3/receipt.json';expected=os.environ.get('EAST34_ENTRY_STATIC_SHA')
assert expected and len(expected)==64 and H(accepted)==expected
r=json.loads(accepted.read_bytes());assert r['terminal']=='PASS_EAST34_ENTRY_ACTUAL_STATIC_ONLY'and r['privatePrecisionA1Exact']and r['gates'].get('sourceRigGeometryExact')is True and all(r['gates'].values())
mp=accepted.parent/'anchor-masks.npz';assert H(mp)==r['anchorMaskSha256'];m=np.load(mp,allow_pickle=False);names=m['ownerNames'].tolist()
material=V5_ROOT/'materialized-scene/receipt.json';snapshot=material.parent/'east34-accepted-v5.blend'
materialSHA=os.environ.get('EAST34_ENTRY_V5_MATERIALIZED_SHA');assert materialSHA=='12bac38291e924b733b24c256d81a00d5d41eb85f4bb0b75025f73e346ea3e89' and H(material)==materialSHA
mr=json.loads(material.read_bytes());assert mr['terminal']=='MATERIALIZED_EAST34_V5_SNAPSHOT_PENDING_FRESH_REOPEN'and mr['privatePrecisionA1Exact']and mr['preSaveSourceCameraRigExact']and mr['postSaveSourceCameraRigExact']and mr['perNodeGeometryMaterialExact']and mr['all18CameraTransformsExact']and not mr['frames']
assert H(snapshot)==mr['snapshot']['sha256']=='07b935657149c55cb247a61aa0218014f8c4ccbd3c070c572bbf1bfaf33176d3' and snapshot.stat().st_size==mr['snapshot']['bytes']==4284153
assert mr['historicalStaticReceiptSHA']==expected and mr['historicalStaticMaskSHA']==r['anchorMaskSha256']
assert all(mr[k]==r[k]for k in ('actualTriangleRoster','sourceFingerprint','priorContextFingerprint','newContextFingerprint','combinedSourceFingerprint','sourceSupplementalFingerprint','rig','settings','cameraTransforms'))
v4path=S/'actual-stills-v4-lean-14/receipt.json';assert H(v4path)=='57489badb474a40b16b030a22958cfec4ab6652da83296199420542e86f00837';v4=json.loads(v4path.read_bytes());assert v4['terminal']=='HOLD_EAST34_ENTRY_LEAN_V4_STILL' and not v4['frames'] and v4['resourceBeforeRender']['MemAvailableKiB']==4247136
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
 assert p.name=='receipt.json'and p.parent.name.startswith('render-')and p.parent.parent==V5_ROOT
 a=json.loads(p.read_bytes());assert a['historicalStaticReceiptSHA']==expected and a['materializationReceiptSHA']==materialSHA and a['snapshotSHA']==mr['snapshot']['sha256']
 assert a['combinedSourceFingerprint']==r['combinedSourceFingerprint']and a['sourceSupplementalFingerprint']==r['sourceSupplementalFingerprint']and a['rig']==r['rig']and a['settings']==r['settings']
 assert a['historicalStaticReceiptSHA']==expected and a['historicalStaticMaskSHA']==r['anchorMaskSha256'] and a['routeBodyNearMasksRepeated']is False and a['sourcePerNodeGeometryMaterialExactFromMaterialization'] and a['snapshotSourceOwnerRosterExact'] and a['snapshotPackedImageClosureExact'] and a['privatePrecisionA1ExactFromMaterialization'] and a['loadedAcceptedPaneFingerprintExact'] and a['all18CameraTransformsExact'] and a['freshLoadedSourceCameraRigExact'] and a['freshPreRenderSourceCameraRigExact'] and a['freshPostRenderSourceCameraRigExact'] and a['snapshotReadOnlyExact'] and a['cameraTransforms']==r['cameraTransforms']
 complete=a['terminal']=='CAPTURED_EAST34_V5_FRESH_REOPEN_STILL_PENDING_INDEPENDENT_VISUAL_REVIEW'
 assert complete and [x['frameIndex']for x in a['frames']]==[a['actualFixedFrameIndex']]
 assert a['resourceAtFreshOpen']['MemAvailableKiB']>=4500000 and a['resourceBeforeRender']['MemAvailableKiB']>=4500000 and min(a['resourceBeforeRender']['tmpFreeBytes'],a['resourceBeforeRender']['stageFreeBytes'])>=300*1024**2
 for x in a['frames']:
  i=x['frameIndex'];assert i in (2,8,14)and i not in seen;seen.add(i)
  assert x['file']==f'anchor-{i:02d}.png'and x['actualCamera']==next(z['actual']for z in r['cameraTransforms']if z['index']==i)
  f=p.parent/x['file'];assert H(f)==x['rawSHA256']and f.stat().st_size==x['bytes'];im=Image.open(f);assert im.mode=='RGB' and im.size==(640,360) and im.format=='PNG';im.verify();rgb=np.asarray(Image.open(f));assert rgb.shape==(360,640,3)and rgb.dtype==np.uint8 and hashlib.sha256(rgb.tobytes()).hexdigest()==x['decodedRgbSHA256']
  arr=m['owner'+str(i)];feat=m['feature'+str(i)];hist=np.bincount(arr.ravel(),minlength=len(names));maskr=next(v for v in r['representativeMasks']if v['frame']==i);assert {k:int(hist[j])for j,k in enumerate(names)if hist[j]}==maskr['counts'];assert {str(j):int((feat==j).sum())for j in range(1,6)}==maskr['featureCounts']
  roles={'whole':np.ones((360,640),bool),'doorLeaf0':feat==1,'doorLeaf1':feat==2,'glyphFirstHit':feat==3,'fictionalSite':feat==4,'nativeFloor':feat==5}
  for j in ['fixture-fictional-cafe-morning-light-seat0-t','fixture-fictional-cafe-morning-light-seat1-t','fixture-fictional-cafe-service-redesign-bl005-reference','fixture-fictional-cafe-morning-light-pickup-table-reference','ceiling-fictional-cafe-P0-service-reference-v1']:
   if j in names:roles[j]=arr==names.index(j)
  results.append({'frameIndex':i,'shot':x['shot'],'rawPngSHA256':H(f),'bytes':f.stat().st_size,'captureReceiptSHA256':H(p),'captureProcessComplete':complete,'historicalV3OwnerFeatureCountsExact':True,'routeBodyNearMasksRepeated':False,'sourceRigCameraExactFromReceipt':True,'materializationPaneRollbackExactNotFreshMutation':True,'resourceObserved':{'freshOpenKiB':a['resourceAtFreshOpen']['MemAvailableKiB'],'preRenderKiB':a['resourceBeforeRender']['MemAvailableKiB'],'preRenderRSSKiB':a['resourceBeforeRender']['processRSSKiB'],'historicalV4PreRenderKiB':v4['resourceBeforeRender']['MemAvailableKiB'],'historicalV4RSSKiB':v4['resourceBeforeRender']['processRSSKiB'],'descriptiveOnly':True},'metrics':{k:metrics(rgb,v)for k,v in roles.items()},'visualReview':'PENDING separate human eyes at native 640×360; no quality or legibility claims from owner pixels/texture residual'})
print(json.dumps({'terminal':'TECHNICAL_IMAGE_AUDIT_CAPTURED_COMPLETE_3_VISUAL_PENDING'if len(seen)==3 and all(q['captureProcessComplete']for q in results)else'TECHNICAL_IMAGE_AUDIT_PARTIAL_CAPTURE_VISUAL_PENDING','sourceStaticSHA':expected,'materializationSHA':materialSHA,'snapshotSHA':mr['snapshot']['sha256'],'frames':sorted(results,key=lambda q:q['frameIndex']),'scope':'Technical fresh V5 source/PNG and historical V3 owner-mask overlay only, no repeated route/mask proof or fresh pane mutation, no new rendering. Resource observations are descriptive across different process/shell conditions, not controlled causal memory savings. Local high-pass includes material texture and shading, NOT isolated noise. Straight first-hit masks do not imply opacity, actual visual quality/legibility or accessibility. No video or AAA admission.'},ensure_ascii=False,indent=2))
