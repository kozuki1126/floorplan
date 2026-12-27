"""Independent SHAPE1 source mask and image comparison. No render."""
import sys,json,hashlib
from pathlib import Path
import numpy as np
from PIL import Image
H=lambda p:hashlib.sha256(Path(p).read_bytes()).hexdigest()
P=Path(__file__).resolve().parent;OLD=Path('/tmp/mugi-shelf-dressing-close-actual-NEW/B.png')
assert H(OLD)=='c9b430ff3e6bb5277ad5e680152396ddb2810f71daffc86752de61a72a59a9f3'
T='CG_ONLY_BAKERY_PROP_2_1_1_4';CONTROLS=['CG_ONLY_BAKERY_PROP_2_1_2_2','CG_ONLY_BAKERY_PROP_2_1_2_4','CG_ONLY_BAKERY_PROP_2_1_2_3']
EDGE={'leftUprightInner':[140,140,153,192,'x'],'rightUprightInner':[454,135,473,188,'x'],'leftProductSilhouette':[198,194,224,223,'y'],'rightProductSilhouette':[403,211,431,242,'y']}
FAR={'window':[220,35,310,65],'wall':[180,170,230,193]}
TH={'oldTargetCount':722,'newTargetRatioMin':.9,'newTargetRatioMax':1.2,'bboxShiftMaxPx':2,'grooveVisibleTotalMin':40,'grooveEachMin':10,'controlRetainedFractionMin':.9,'coreMin':100,'targetMeanAbsMaxDN':3,'targetChangedAbsMinDN':3,'targetChangedFractionMin':.2,'targetCoherentPatchMedianMinDN':2,'grooveEachChangedFractionMin':.2,'grooveEachMedianAbsMinDN':2,'targetClipMax':.01,'controlMeanAbsMaxDN':1,'controlP95AbsMaxDN':3,'edgeRatioMin':.8,'edgeShiftMaxPx':1}
def load(p):return json.loads(p.read_text())
def save(p,d):assert not p.exists();p.write_text(json.dumps(d,indent=2)+'\n')
def image(p):
 a=np.asarray(Image.open(p).convert('RGB'));assert a.shape==(360,640,3);return a
def luma(a):return a.astype(float)@np.array([.2126,.7152,.0722])
def roi(a,r):x,y,X,Y=r;return a[y:Y,x:X]
def edge(a,b):
 *rect,axis=b;d=np.diff(roi(a,rect).mean(axis=0 if axis=='x'else 1));i=int(np.argmax(abs(d)));return {'coordinate':rect[0 if axis=='x'else 1]+i,'gradient':float(d[i])}
def erode(a):
 z=np.zeros_like(a);h,w=a.shape;z[1:-1,1:-1]=np.logical_and.reduce([a[1+i:h-1+i,1+j:w-1+j]for i in(-1,0,1)for j in(-1,0,1)]);return z
def bounds(a):y,x=np.where(a);return [int(x.min()),int(y.min()),int(x.max()+1),int(y.max()+1)]
def hm(a):return hashlib.sha256(a.astype('uint8').tobytes()).hexdigest()
if sys.argv[1]=='--prereg':
 a=luma(image(OLD));print(json.dumps({'terminal':'PREREG_SHAPE1_GEOMETRY_ONLY_NO_ACTUAL','oldImageSHA':H(OLD),'oldReceiptSHA':'e4170c1f5cbe7ca62769632a91757e19261c5aeaddfaf016451dfed290ca390c','geometrySourceSHA':H(P/'shape1.py'),'candidateSHA':H(P/'blender_candidate.py'),'target':T,'controls':CONTROLS,'controlOldCounts':[710,687,1039],'edges':EDGE,'farControls':FAR,'thresholds':TH,'oldEdges':{k:edge(a,v)for k,v in EDGE.items()},'oldFarMeans':{k:float(roi(a,v).mean())for k,v in FAR.items()},'grooveMaskRule':'actual B nearest target surface triangle where any vertex depress>=0.5mm, group sign of triangle local x. Two groups; no image-selected ROI. Target-only analytic projection (ignores all other/source occlusion) 1068 total, 40/41 groove-group pixels upper bound only.','sourceChangeMaskRule':'A0/B target union; non-target owner AND material byte maps exact outside union; three control intersection masks >=90% prior count; A0/A1 all owner/material maps exact'},indent=2));sys.exit()
mode=sys.argv[1];out=Path(sys.argv[2]);r=load(out/'receipt.json');pin=load(P/'mask-prereg.json')
assert pin['thresholds']==TH and pin['edges']==EDGE and pin['farControls']==FAR and pin['target']==T and pin['controls']==CONTROLS and pin['oldImageSHA']==H(OLD) and r['preregSHA']==H(P/'mask-prereg.json')
assert r['sourceGLBSHA']=='b3ff51d1d05c8f04f1559daf1c99e697373e34ef67d6ab5007385090fbcf72b6' and r['sourceFingerprint']=='334eef9d01141e7f80a90db5386f2df4ecff6656d9126fa4290a80fb486bb7e5' and r['propEvidence']['objects']==48 and len(r['priorRig'])==15
ids=r['propIds'];assert len(ids)==48 and ids==sorted(set(ids));ti=ids.index(T)+1
def maps(k):
 a,m,g=[np.frombuffer((out/(k+'-'+x+'.bin')).read_bytes(),dtype='uint8').reshape(360,640)for x in('owners','materials','grooves')]
 assert a.max()<=48 and np.array_equal(a==0,m==255) and np.all(m[a>0]<=4) and g.max()<=2 and np.all(a[g>0]==ti)
 count={n:int((a==i+1).sum())for i,n in enumerate(ids)if (a==i+1).any()};assert count==r[k+'Counts']
 return a,m,g
a,am,ag=maps('A0');at=a==ti
assert not ag.any() and int(at.sum())==722 and r['A0Counts']==r['propEvidence']['allFirstPropHits']
if mode=='maskA0':
 assert [r['A0Counts'][k]for k in CONTROLS]==[710,687,1039]
 save(out/'A0-mask-gate.json',{'terminal':'PASS_SHAPE1_ORIGINAL_MASK','bounds':bounds(at),'targetCount':int(at.sum()),'ownerSHA':H(out/'A0-owners.bin'),'materialSHA':H(out/'A0-materials.bin')});sys.exit()
a0=load(out/'A0-mask-gate.json');assert a0['terminal']=='PASS_SHAPE1_ORIGINAL_MASK' and a0['ownerSHA']==H(out/'A0-owners.bin') and a0['materialSHA']==H(out/'A0-materials.bin')
if mode=='RGB0':
 assert r['arms'][0]['pngSHA']==H(out/'A0.png');d=np.abs(image(out/'A0.png').astype(int)-image(OLD).astype(int));n=int(np.any(d>0,2).sum());save(out/'A0-RGB-gate.json',{'terminal':'PASS_SHAPE1_HISTORICAL_RGB0'if not n else'HOLD_SHAPE1_HISTORICAL_RGB_MISMATCH','changedPixels':n,'maxDN':int(d.max()),'A0SHA':H(out/'A0.png'),'historicalSHA':H(OLD)});sys.exit(0 if not n else 2)
g0=load(out/'A0-RGB-gate.json');assert g0['terminal']=='PASS_SHAPE1_HISTORICAL_RGB0' and g0['A0SHA']==H(out/'A0.png')
b,bm,bg=maps('B');bt=b==ti;union=at|bt;core=erode(union);outside=~union
cg={k:(a==(ids.index(k)+1))&(b==(ids.index(k)+1))for k in CONTROLS}
if mode=='maskB':
 ad=int(at.sum());bd=int(bt.sum());shift=max(abs(x-y)for x,y in zip(bounds(at),bounds(bt)));counts=[int((bg==i).sum())for i in(1,2)]
 gates={'targetCount':TH['newTargetRatioMin']<=bd/ad<=TH['newTargetRatioMax'],'targetBBox':shift<=TH['bboxShiftMaxPx'],'outsideOwnerMaterialExact':np.array_equal(a[outside],b[outside])and np.array_equal(am[outside],bm[outside]),'grooveTotal':sum(counts)>=TH['grooveVisibleTotalMin'],'grooveBoth':min(counts)>=TH['grooveEachMin'],'core':int(core.sum())>=TH['coreMin'],'controlRetention':all(int(m.sum())>=TH['controlRetainedFractionMin']*r['A0Counts'][k]for k,m in cg.items())}
 result={'terminal':'PASS_SHAPE1_B_SOURCE_MASK_FIXED'if all(gates.values())else'HOLD_SHAPE1_B_SOURCE_MASK','gates':gates,'targetA0':ad,'targetB':bd,'boundsA0':bounds(at),'boundsB':bounds(bt),'bboxShiftPx':shift,'grooveGroupCounts':counts,'controlIntersectionCounts':{k:int(m.sum())for k,m in cg.items()},'unionSHA':hm(union),'coreSHA':hm(core),'grooveSHA':H(out/'B-grooves.bin'),'ownerSHA':H(out/'B-owners.bin'),'materialSHA':H(out/'B-materials.bin')}
 save(out/'B-mask-gate.json',result);print(json.dumps(result));sys.exit(0 if all(gates.values())else 2)
gb=load(out/'B-mask-gate.json');assert gb['terminal']=='PASS_SHAPE1_B_SOURCE_MASK_FIXED' and gb['unionSHA']==hm(union) and gb['coreSHA']==hm(core) and gb['grooveSHA']==H(out/'B-grooves.bin') and gb['ownerSHA']==H(out/'B-owners.bin') and gb['materialSHA']==H(out/'B-materials.bin')
c,cm,cg0=maps('A1');assert np.array_equal(c,a)and np.array_equal(cm,am)and not cg0.any()
if mode=='maskA1':
 save(out/'A1-mask-gate.json',{'terminal':'PASS_SHAPE1_A1_MASK_BYTE0','ownerSHA':H(out/'A1-owners.bin'),'materialSHA':H(out/'A1-materials.bin')});sys.exit()
assert mode=='final' and r['terminal']=='SHAPE1_ACTUAL_THREE_ARMS_COMPARE_PENDING'
assert load(out/'A1-mask-gate.json')['terminal']=='PASS_SHAPE1_A1_MASK_BYTE0'
for x in r['arms']:
 k=x['arm'];assert x['pngSHA']==H(out/(k+'.png')) and x['masksSHA']=={v:H(out/(k+'-'+v+'.bin'))for v in('owners','materials','grooves')}
assert [x['arm']for x in r['arms']]==['A0','B','A1'] and r['arms'][0]['snapshotSHA']==r['arms'][2]['snapshotSHA']==r['baseSnapshotSHA'] and r['arms'][1]['snapshotSHA']==r['candidateSnapshotSHA']!=r['baseSnapshotSHA']
A,B,C=map(image,[out/'A0.png',out/'B.png',out/'A1.png']);assert np.array_equal(A,C)and np.array_equal(A,image(OLD))
la,lb=luma(A),luma(B);delta=lb-la;v=delta[core];patch=sum(delta[i:i+358,j:j+638]for i in range(3)for j in range(3))/9;full=erode(core)[1:-1,1:-1];assert full.sum()>0
metrics={'targetMeanDeltaDN':float(v.mean()),'targetChangedFraction':float((abs(v)>=TH['targetChangedAbsMinDN']).mean()),'targetCoherentPatchMedianDN':float(np.median(abs(patch[full]))),'targetClipFraction':float((lb[core]>250).mean()),'outsideUnionChangedPixels':int((np.any(A!=B,2)&outside).sum())}
gates={'targetMean':abs(metrics['targetMeanDeltaDN'])<=TH['targetMeanAbsMaxDN'],'targetChanged':metrics['targetChangedFraction']>=TH['targetChangedFractionMin'],'targetCoherent':metrics['targetCoherentPatchMedianDN']>=TH['targetCoherentPatchMedianMinDN'],'targetClip':metrics['targetClipFraction']<TH['targetClipMax']}
for i in (1,2):
 q=abs(delta[bg==i]);k='groove'+str(i);metrics[k]={'changedFraction':float((q>=3).mean()),'medianAbs':float(np.median(q))};gates[k]=metrics[k]['changedFraction']>=TH['grooveEachChangedFractionMin'] and metrics[k]['medianAbs']>=TH['grooveEachMedianAbsMinDN']
def control(k,v):
 metrics[k]={'meanDeltaDN':float(v.mean()),'p95AbsDeltaDN':float(np.percentile(abs(v),95))};gates[k]=abs(metrics[k]['meanDeltaDN'])<=TH['controlMeanAbsMaxDN']and metrics[k]['p95AbsDeltaDN']<=TH['controlP95AbsMaxDN']
for k,m in cg.items():control(k,delta[m])
for k,box in FAR.items():control(k,roi(delta,box))
for k,box in EDGE.items():
 x,y=edge(la,box),edge(lb,box);ratio=y['gradient']/x['gradient'];shift=y['coordinate']-x['coordinate'];metrics[k]={'signedRatio':ratio,'shiftPx':shift};gates[k]=ratio>=TH['edgeRatioMin'] and abs(shift)<=TH['edgeShiftMaxPx']
result={'terminal':'PASS_SHAPE1_LOCAL_GEOMETRY_ONLY_VISUAL_REVIEW_REQUIRED'if all(gates.values())else'HOLD_SHAPE1_STRICT_GATES','gates':gates,'metrics':metrics,'A0A1HistoricalDecoded0':True,'A0A1MaskByte0':True,'nonTargetOutsideUnionSourceExact':True,'scope':'one fictional near-only mesh; old material field and native design unchanged; visual review required'}
save(out/'comparison.json',result);print(json.dumps(result,indent=2));sys.exit(0 if all(gates.values())else 2)
