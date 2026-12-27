"""Independent source masks and raw crop comparator, no renderer."""
import sys,json,hashlib
from pathlib import Path
import numpy as np
from PIL import Image
H=lambda p:hashlib.sha256(Path(p).read_bytes()).hexdigest()
P=Path(__file__).resolve().parent;T='CG_ONLY_BAKERY_PROP_2_1_2_3';ROLL='CG_ONLY_BAKERY_PROP_2_1_1_3';W,Ht=160,110
RECT={'topNative':[10,4,150,14],'lowerNative':[10,96,150,106]}
TH={'oldAngularDensityMin':.85,'oldAngularDensityMax':1.15,'foldVisibleMin':40,'matchedCollarMin':20,'collarRadiusPx':6,'targetMeanAbsMaxDN':3,'clipMax':.01,'foldChangedFractionMin':.2,'foldDeltaMedianMinDN':2,'foldContrastMedianMinDN':6,'foldContrastGainMinDN':2,'foldContrast4FracMin':.5,'foldCentroidShiftMaxPx':3,'unchangedCoreMin':100,'rollMin':100,'nativeMin':40,'controlMeanAbsMaxDN':1,'controlP95AbsMaxDN':3}
def load(p):return json.loads(p.read_text())
def save(p,d):assert not p.exists();p.write_text(json.dumps(d,indent=2)+'\n')
def image(p):
 a=np.asarray(Image.open(p).convert('RGB'));assert a.shape==(Ht,W,3),a.shape;return a
def luma(a):return a.astype(float)@np.array([.2126,.7152,.0722])
def erode(a):
 z=np.zeros_like(a);h,w=a.shape;z[1:-1,1:-1]=np.logical_and.reduce([a[1+i:h-1+i,1+j:w-1+j]for i in(-1,0,1)for j in(-1,0,1)]);return z
def hm(a):return hashlib.sha256(a.astype('uint8').tobytes()).hexdigest()
def rectmask(r):
 x,y,X,Y=r;z=np.zeros((Ht,W),bool);z[y:Y,x:X]=True;return z
def pairs(fold,m,target):
 out=[];radius=TH['collarRadiusPx']
 for y,x in zip(*np.where(fold)):
  q=[]
  for yy in range(max(0,y-radius),min(Ht,y+radius+1)):
   for xx in range(max(0,x-radius),min(W,x+radius+1)):
    if (yy-y)**2+(xx-x)**2<=radius**2 and not fold[yy,xx] and target[yy,xx]and m[yy,xx]==4:q.append((yy,xx))
  if len(q)>=4:out.append((int(y),int(x),q))
 return out
def ph(p):return hashlib.sha256(json.dumps(p,separators=(',',':')).encode()).hexdigest()
if sys.argv[1]=='--prereg':
 print(json.dumps({'terminal':'PREREG_WRAP_FOLD1_SINGLE_TOP_GEOMETRY_NO_RENDER','sourceCandidateSHA':H(P/'blender_candidate.py'),'geometrySHA':H(P/'fold1.py'),'target':T,'rollControl':ROLL,'nativeControls':RECT,'thresholds':TH,'virtualResolution':[1280,720],'crop':[600,410,760,520],'nativeSize':[160,110],'samples':256,'lens':35,'seed':17,'originalTargetFullCloseCount':1039,'targetOnlyProjectionUpperBound':load(P/'projection-static-receipt.json'),'sourceMaskRule':'same target silhouette outer cap and side geometry unchanged; full owner/material byte0 required all arms. B fold source triangle any vertex depression>=.5mm; paper slot4 only. Fixed source same-paper collar before render. No image-based ROI.','scope':'generic original unbranded paper wrap, independent close crop only; no real packaging, SKU, stock, budget, app, AAA claim'},indent=2));sys.exit()
mode=sys.argv[1];out=Path(sys.argv[2]);r=load(out/'receipt.json');pin=load(P/'mask-prereg.json')
assert pin['thresholds']==TH and pin['nativeControls']==RECT and pin['target']==T and pin['rollControl']==ROLL and r['preregSHA']==H(P/'mask-prereg.json')
assert r['virtualResolution']==[1280,720]and r['cropTopDown']==[600,410,760,520]and r['cropSize']==[160,110]and r['config']['samples']==256 and r['config']['resolution']==[1280,720,100]
assert r['sourceGLBSHA']=='b3ff51d1d05c8f04f1559daf1c99e697373e34ef67d6ab5007385090fbcf72b6'and r['sourceFingerprint']=='334eef9d01141e7f80a90db5386f2df4ecff6656d9126fa4290a80fb486bb7e5'and r['propEvidence']['objects']==48 and len(r['priorRig'])==15
ids=r['propIds'];assert len(ids)==48 and ids==sorted(set(ids));ti=ids.index(T)+1;ri=ids.index(ROLL)+1
def maps(k):
 a,m,g=[np.frombuffer((out/(k+'-'+x+'.bin')).read_bytes(),dtype='uint8').reshape(Ht,W)for x in('owners','materials','grooves')]
 assert a.max()<=48 and np.array_equal(a==0,m==255)and np.all(m[a>0]<=4)and g.max()<=1 and np.all((a[g>0]==ti)&(m[g>0]==4))
 count={n:int((a==i+1).sum())for i,n in enumerate(ids)if (a==i+1).any()};assert count==r[k+'Counts']
 return a,m,g
a,am,ag=maps('A0');target=a==ti;roll=a==ri;assert not ag.any()
if mode=='maskA0':
 n=int(target.sum());ratio=n/(1039*4);gates={'targetDensity':TH['oldAngularDensityMin']<=ratio<=TH['oldAngularDensityMax'],'rollMin':int(roll.sum())>=TH['rollMin']}
 result={'terminal':'PASS_WRAP_FOLD1_A0_SOURCE_MASK'if all(gates.values())else'HOLD_WRAP_FOLD1_A0_SOURCE_MASK','gates':gates,'targetCount':n,'densityRatio':ratio,'rollCount':int(roll.sum()),'ownerSHA':hm(a),'materialSHA':hm(am)};save(out/'A0-mask-gate.json',result);print(json.dumps(result));sys.exit(0 if all(gates.values())else 2)
ga=load(out/'A0-mask-gate.json');assert ga['terminal']=='PASS_WRAP_FOLD1_A0_SOURCE_MASK'and ga['ownerSHA']==hm(a)and ga['materialSHA']==hm(am)
if mode=='RGB0':
 assert r['arms'][0]['pngSHA']==H(out/'A0.png');image(out/'A0.png');save(out/'A0-RGB-gate.json',{'terminal':'PASS_WRAP_FOLD1_NEW_CROP_NATIVE_SIZE_ONLY','A0SHA':H(out/'A0.png'),'size':[W,Ht],'historicalDifferentDensityNotCompared':True});sys.exit()
g0=load(out/'A0-RGB-gate.json');assert g0['terminal']=='PASS_WRAP_FOLD1_NEW_CROP_NATIVE_SIZE_ONLY'and g0['A0SHA']==H(out/'A0.png')
b,bm,bg=maps('B');fold=bg==1;unchanged=erode(target&~fold);native={k:rectmask(v)&(a==0)&(b==0)for k,v in RECT.items()};pp=pairs(fold,bm,b==ti)
if mode=='maskB':
 gates={'ownerMaterialAllExact':np.array_equal(a,b)and np.array_equal(am,bm),'foldVisible':int(fold.sum())>=TH['foldVisibleMin'],'matchedCollar':len(pp)>=TH['matchedCollarMin'],'unchangedCore':int(unchanged.sum())>=TH['unchangedCoreMin'],'rollMin':int(roll.sum())>=TH['rollMin'],'nativeMin':min(int(x.sum())for x in native.values())>=TH['nativeMin']}
 result={'terminal':'PASS_WRAP_FOLD1_B_SOURCE_FOLD_FIXED'if all(gates.values())else'HOLD_WRAP_FOLD1_B_SOURCE_FOLD','gates':gates,'targetA0':int(target.sum()),'targetB':int((b==ti).sum()),'foldVisible':int(fold.sum()),'matchedCollar':len(pp),'pairSHA':ph(pp),'foldSHA':hm(fold),'unchangedCore':int(unchanged.sum()),'unchangedCoreSHA':hm(unchanged),'rollCount':int(roll.sum()),'nativeCounts':{k:int(v.sum())for k,v in native.items()},'ownerSHA':hm(b),'materialSHA':hm(bm)}
 save(out/'B-mask-gate.json',result);print(json.dumps(result));sys.exit(0 if all(gates.values())else 2)
gb=load(out/'B-mask-gate.json');assert gb['terminal']=='PASS_WRAP_FOLD1_B_SOURCE_FOLD_FIXED'and gb['pairSHA']==ph(pp)and gb['foldSHA']==hm(fold)and gb['ownerSHA']==hm(b)and gb['materialSHA']==hm(bm)and gb['unchangedCoreSHA']==hm(unchanged)
c,cm,cg=maps('A1');assert np.array_equal(c,a)and np.array_equal(cm,am)and not cg.any()
if mode=='maskA1':save(out/'A1-mask-gate.json',{'terminal':'PASS_WRAP_FOLD1_A1_SOURCE_MASK_BYTE0','ownerSHA':hm(c),'materialSHA':hm(cm)});sys.exit()
assert mode=='final'and r['terminal']=='WRAP_FOLD1_ACTUAL_THREE_ARMS_COMPARE_PENDING'
assert load(out/'A1-mask-gate.json')['terminal']=='PASS_WRAP_FOLD1_A1_SOURCE_MASK_BYTE0'
for x in r['arms']:
 k=x['arm'];assert x['pngSHA']==H(out/(k+'.png'))and x['masksSHA']=={j:H(out/(k+'-'+j+'.bin'))for j in('owners','materials','grooves')}
assert [x['arm']for x in r['arms']]==['A0','B','A1']and r['arms'][0]['snapshotSHA']==r['arms'][2]['snapshotSHA']==r['baseSnapshotSHA']and r['arms'][1]['snapshotSHA']==r['candidateSnapshotSHA']!=r['baseSnapshotSHA']
A,B,C=map(image,[out/'A0.png',out/'B.png',out/'A1.png']);assert np.array_equal(A,C)
la,lb=luma(A),luma(B);delta=lb-la;q=abs(delta[fold]);coords=np.array([(y,x)for y,x,_ in pp],float)
cb=np.array([abs(lb[y,x]-np.median([lb[yy,xx]for yy,xx in z]))for y,x,z in pp]);ca=np.array([abs(la[y,x]-np.median([la[yy,xx]for yy,xx in z]))for y,x,z in pp]);wgt=np.maximum(cb-4,0);shift=float(np.linalg.norm((coords*wgt[:,None]).sum(0)/wgt.sum()-coords.mean(0)))if wgt.sum()>0 else 1e9
metrics={'targetMeanDeltaDN':float(delta[target].mean()),'targetClipFraction':float((lb[target]>250).mean()),'foldChangedFraction':float((q>=3).mean()),'foldDeltaMedianDN':float(np.median(q)),'foldBContrastMedianDN':float(np.median(cb)),'foldA0ContrastMedianDN':float(np.median(ca)),'foldContrastGainDN':float(np.median(cb)-np.median(ca)),'foldBContrast4Frac':float((cb>=4).mean()),'foldCentroidShiftPx':shift,'outsideTargetChangedPixels':int((np.any(A!=B,2)&~target).sum())}
gates={'targetMean':abs(metrics['targetMeanDeltaDN'])<=TH['targetMeanAbsMaxDN'],'targetClip':metrics['targetClipFraction']<TH['clipMax'],'foldDelta':metrics['foldChangedFraction']>=TH['foldChangedFractionMin']and metrics['foldDeltaMedianDN']>=TH['foldDeltaMedianMinDN'],'foldVisibility':metrics['foldBContrastMedianDN']>=TH['foldContrastMedianMinDN']and metrics['foldContrastGainDN']>=TH['foldContrastGainMinDN']and metrics['foldBContrast4Frac']>=TH['foldContrast4FracMin']and shift<=TH['foldCentroidShiftMaxPx']}
def control(k,v):
 x={'meanDeltaDN':float(v.mean()),'p95AbsDeltaDN':float(np.percentile(abs(v),95))};metrics[k]=x;gates[k]=abs(x['meanDeltaDN'])<=TH['controlMeanAbsMaxDN']and x['p95AbsDeltaDN']<=TH['controlP95AbsMaxDN']
control('unchangedPackageCore',delta[unchanged]);control('roll',delta[roll])
for k,m in native.items():control(k,delta[m])
result={'terminal':'PASS_WRAP_FOLD1_LOCAL_GEOMETRY_ONLY_VISUAL_REVIEW_REQUIRED'if all(gates.values())else'HOLD_WRAP_FOLD1_STRICT','gates':gates,'metrics':metrics,'A0A1DecodedRGB0':True,'allOwnerMaterialMasksByte0':True,'scope':'one unbranded presentation-only paper wrap, native independent crop, no physical packaging certification or fullframe AAA'}
save(out/'comparison.json',result);print(json.dumps(result,indent=2));sys.exit(0 if all(gates.values())else 2)
