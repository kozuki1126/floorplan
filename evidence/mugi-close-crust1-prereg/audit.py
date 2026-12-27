"""Independent source-first-hit masks and closeup quality comparator, no rendering."""
import sys,json,hashlib
from pathlib import Path
import numpy as np
from PIL import Image
H=lambda p:hashlib.sha256(Path(p).read_bytes()).hexdigest()
P=Path(__file__).resolve().parent;OLD=Path('/tmp/mugi-shelf-dressing-close-actual-NEW/B.png')
assert H(OLD)=='c9b430ff3e6bb5277ad5e680152396ddb2810f71daffc86752de61a72a59a9f3'
TARGET='CG_ONLY_BAKERY_PROP_2_1_1_4'
CONTROLS=['CG_ONLY_BAKERY_PROP_2_1_2_2','CG_ONLY_BAKERY_PROP_2_1_2_4','CG_ONLY_BAKERY_PROP_2_1_2_3']
EXPECTED=[722,710,687,1039]
EDGE={'leftUprightInner':[140,140,153,192,'x'],'rightUprightInner':[454,135,473,188,'x'],'leftProductSilhouette':[198,194,224,223,'y'],'rightProductSilhouette':[403,211,431,242,'y']}
FAR={'window':[220,35,310,65],'wall':[180,170,230,193]}
TH={'targetSlot1Min':200,'targetCoreMin':100,'targetScoreMin':20,'targetAbsMeanMaxDN':3,'targetChangedMinFraction':.2,'targetChangedAbsDN':3,'targetPatchMedianAbsMinDN':2,'targetClipMax':.01,'controlAbsMeanMaxDN':1,'controlP95AbsMaxDN':3,'edgeRatioMin':.8,'edgeShiftMaxPx':1}
def load(p):return json.loads(p.read_text())
def save(p,d):assert not p.exists();p.write_text(json.dumps(d,indent=2)+'\n')
def img(p):
 a=np.asarray(Image.open(p).convert('RGB'));assert a.shape==(360,640,3);return a
def luma(a):return a.astype(np.float64)@np.array([.2126,.7152,.0722])
def roi(a,b):x,y,X,Y=b;return a[y:Y,x:X]
def edge(a,b):
 *box,axis=b;d=np.diff(roi(a,box).mean(axis=0 if axis=='x'else 1));i=int(np.argmax(abs(d)));return {'coordinate':box[0 if axis=='x'else 1]+i,'gradient':float(d[i])}
def erode(a):
 z=np.zeros_like(a);h,w=a.shape
 z[1:-1,1:-1]=np.logical_and.reduce([a[1+i:h-1+i,1+j:w-1+j]for i in(-1,0,1)for j in(-1,0,1)])
 return z
def hashmask(a):return hashlib.sha256(a.astype('uint8').tobytes()).hexdigest()
if sys.argv[1]=='--prereg':
 a=luma(img(OLD));print(json.dumps({'terminal':'PREREG_CRUST1_SINGLE_MATERIAL_NO_RENDER_YET','historicalImageSHA':H(OLD),'historicalReceiptSHA':'e4170c1f5cbe7ca62769632a91757e19261c5aeaddfaf016451dfed290ca390c','candidateSHA':H(P/'candidate.py'),'target':TARGET,'controls':CONTROLS,'expectedCounts':EXPECTED,'slot1':1,'scoreSlot2':2,'edges':EDGE,'far':FAR,'thresholds':TH,'historicalEdges':{k:edge(a,b)for k,b in EDGE.items()},'historicalFarMeans':{k:float(roi(a,b).mean())for k,b in FAR.items()},'maskRule':'all 230400 rays exact source+prop reconstructed, nearest source or object; target material1 erode 3x3, material2 separate untouched; independent masks computed from geometry before candidate, unchanged raw bytes all 3 arms; no image-selected ROI','historicalSourceScope':'original exact props and source, no app/SKU/stock claims'},indent=2));sys.exit()
mode=sys.argv[1];out=Path(sys.argv[2]);pin=load(P/'mask-prereg.json');r=load(out/'receipt.json')
assert pin['target']==TARGET and pin['controls']==CONTROLS and pin['thresholds']==TH and pin['edges']==EDGE and pin['far']==FAR and pin['historicalImageSHA']==H(OLD) and r['preregSHA']==H(P/'mask-prereg.json') and r['candidateSHA']==pin['candidateSHA']==H(P/'candidate.py')
assert r['sourceGLBSHA']=='b3ff51d1d05c8f04f1559daf1c99e697373e34ef67d6ab5007385090fbcf72b6' and r['sourceFingerprint']=='334eef9d01141e7f80a90db5386f2df4ecff6656d9126fa4290a80fb486bb7e5' and r['propEvidence']['objects']==48 and r['propEvidence']['triangles']==6208 and r['propEvidence']['targetFirstHitPixels']==6819 and len(r['priorRig'])==15
ids=r['propIds'];assert ids==sorted(set(ids)) and len(ids)==48
def maps(arm):
 own=np.frombuffer((out/(arm+'-owners.bin')).read_bytes(),dtype='uint8').reshape(360,640);mat=np.frombuffer((out/(arm+'-materials.bin')).read_bytes(),dtype='uint8').reshape(360,640)
 assert own.max()<=48 and np.array_equal(own==0,mat==255) and np.all(mat[own>0]<=4)
 counts={k:int((own==i+1).sum())for i,k in enumerate(ids)if (own==i+1).any()}
 assert counts==r['maskCounts']==r['propEvidence']['allFirstPropHits']
 return own,mat
own,mat=maps('A0')
selected={k:own==(ids.index(k)+1)for k in [TARGET]+CONTROLS};assert [int(selected[k].sum())for k in selected]==EXPECTED
slot=selected[TARGET]&(mat==1);score=selected[TARGET]&(mat==2);core=erode(slot)
controlMasks={k:selected[k]for k in CONTROLS};controlMasks['scoreSlot2']=score
if mode=='mask':
 assert r['terminal']=='CRUST1_MASK_GATE_PENDING'
 counts={'targetAll':int(selected[TARGET].sum()),'targetSlot1':int(slot.sum()),'targetCore':int(core.sum()),'targetScore':int(score.sum()),**{k:int(v.sum())for k,v in controlMasks.items()}}
 y,x=np.where(selected[TARGET]);bounds=[int(x.min()),int(y.min()),int(x.max()+1),int(y.max()+1)]
 # Actual projected full geometry bbox source [388.768,218.288]–[457.354,249.322]; ray-pixel bounds enclosed with <=1 pixel quantization.
 assert bounds[0]>=387 and bounds[1]>=217 and bounds[2]<=459 and bounds[3]<=251
 gates={'slot1':counts['targetSlot1']>=TH['targetSlot1Min'],'core':counts['targetCore']>=TH['targetCoreMin'],'score':counts['targetScore']>=TH['targetScoreMin']}
 result={'terminal':'PASS_CRUST1_SOURCE_MASK_FIXED'if all(gates.values())else'HOLD_CRUST1_SOURCE_MASK_INSUFFICIENT','counts':counts,'bounds':bounds,'gates':gates,'preregSHA':r['preregSHA'],'ownersSHA':H(out/'A0-owners.bin'),'materialsSHA':H(out/'A0-materials.bin'),'coreSHA':hashmask(core),'slot1SHA':hashmask(slot),'scoreSHA':hashmask(score)}
 save(out/'mask-gate.json',result);print(json.dumps(result));sys.exit(0 if all(gates.values())else 2)
g=load(out/'mask-gate.json');assert g['terminal']=='PASS_CRUST1_SOURCE_MASK_FIXED' and g['ownersSHA']==H(out/'A0-owners.bin') and g['materialsSHA']==H(out/'A0-materials.bin') and g['coreSHA']==hashmask(core) and g['scoreSHA']==hashmask(score) and g['preregSHA']==r['preregSHA']
if mode=='A0':
 assert r['arms'][0]['arm']=='A0' and r['arms'][0]['pngSHA']==H(out/'A0.png')
 a=img(out/'A0.png');b=img(OLD);delta=np.abs(a.astype(int)-b.astype(int));n=int((delta>0).any(2).sum())
 save(out/'A0-gate.json',{'terminal':'PASS_CRUST1_HISTORICAL_RGB0'if n==0 else'HOLD_CRUST1_HISTORICAL_RGB_MISMATCH','changedPixels':n,'maxDN':int(delta.max()),'historicalSHA':H(OLD),'A0SHA':H(out/'A0.png'),'maskGateSHA':H(out/'mask-gate.json')});sys.exit(0 if n==0 else 2)
assert mode=='final' and r['terminal']=='CRUST1_ACTUAL_THREE_ARMS_COMPARE_PENDING'
a0gate=load(out/'A0-gate.json');assert a0gate['terminal']=='PASS_CRUST1_HISTORICAL_RGB0' and a0gate['A0SHA']==H(out/'A0.png') and a0gate['maskGateSHA']==H(out/'mask-gate.json')
assert [x['arm']for x in r['arms']]==['A0','B','A1']
for x in r['arms']:
 k=x['arm'];o,m=maps(k);assert np.array_equal(o,own)and np.array_equal(m,mat) and x['ownerMaskSHA']==H(out/(k+'-owners.bin')) and x['materialMaskSHA']==H(out/(k+'-materials.bin')) and x['pngSHA']==H(out/(k+'.png'))
a,b,c=[img(out/(k+'.png'))for k in('A0','B','A1')];assert np.array_equal(a,c)and np.array_equal(a,img(OLD))
assert r['arms'][0]['snapshotSHA']==r['arms'][2]['snapshotSHA']==r['propSnapshotSHA']==r['candidateEvidence']['A0SnapshotSHA'] and r['arms'][1]['snapshotSHA']==r['candidateEvidence']['BSnapshotSHA']!=r['propSnapshotSHA']
la,lb=luma(a),luma(b);delta=lb-la;v=delta[core];patch=(delta[:-2,:-2]+delta[:-2,1:-1]+delta[:-2,2:]+delta[1:-1,:-2]+delta[1:-1,1:-1]+delta[1:-1,2:]+delta[2:,:-2]+delta[2:,1:-1]+delta[2:,2:])/9
full=erode(core)[1:-1,1:-1];assert full.sum()>0
metrics={'targetCoreMeanDeltaDN':float(v.mean()),'targetCoreChangedAbs3Fraction':float((abs(v)>=TH['targetChangedAbsDN']).mean()),'targetPatchMedianAbsMeanDN':float(np.median(abs(patch[full]))),'targetClipFraction':float((lb[core]>250).mean()),'changedPixelsOutsideTarget':int((np.any(a!=b,2)&~selected[TARGET]).sum())}
gates={'targetMean':abs(metrics['targetCoreMeanDeltaDN'])<=TH['targetAbsMeanMaxDN'],'targetDelta':metrics['targetCoreChangedAbs3Fraction']>=TH['targetChangedMinFraction'],'targetCoherentPatch':metrics['targetPatchMedianAbsMeanDN']>=TH['targetPatchMedianAbsMinDN'],'targetClip':metrics['targetClipFraction']<TH['targetClipMax']}
def control(k,q):
 v=q;metrics[k]={'meanDeltaDN':float(v.mean()),'p95AbsDeltaDN':float(np.percentile(abs(v),95))};gates[k]=abs(metrics[k]['meanDeltaDN'])<=TH['controlAbsMeanMaxDN']and metrics[k]['p95AbsDeltaDN']<=TH['controlP95AbsMaxDN']
for k,m in controlMasks.items():control(k,delta[m])
for k,rect in FAR.items():control(k,roi(delta,rect))
for k,box in EDGE.items():
 x,y=edge(la,box),edge(lb,box);ratio=y['gradient']/x['gradient'];shift=y['coordinate']-x['coordinate'];metrics[k]={'signedRatio':ratio,'shiftPx':shift};gates[k]=ratio>=TH['edgeRatioMin'] and abs(shift)<=TH['edgeShiftMaxPx']
result={'terminal':'PASS_CRUST1_LOCAL_MATERIAL_ONLY_VISUAL_REVIEW_REQUIRED'if all(gates.values())else'HOLD_CRUST1_STRICT_GATES','gates':gates,'metrics':metrics,'A0A1HistoricalDecodedRGB0':True,'sourceMasksAllArmsExact':True,'scope':'single procedural Base Color; source geometry and inventory unchanged; whole appearance HOLD until independent review'}
save(out/'comparison.json',result);print(json.dumps(result,indent=2));sys.exit(0 if all(gates.values())else 2)
