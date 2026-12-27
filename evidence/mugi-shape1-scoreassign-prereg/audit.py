"""Independent SCOREASSIGN V3 same-SHAPE1 HDcrop source masks and raw image comparator."""
import sys,json,hashlib
from pathlib import Path
import numpy as np
from PIL import Image
H=lambda p:hashlib.sha256(Path(p).read_bytes()).hexdigest()
P=Path(__file__).resolve().parent;HIST=Path('/tmp/mugi-shape1-HDcrop-actual')
assert H(HIST/'B.png')=='f1433b6bb5c9510e0a0f40c5766e773054e9490960ac5bf6a1cd3966a034f911'
assert H(HIST/'receipt.json')=='e17b62f2a4618b69a314ad9aba0944393879d9ae259c0a514a1a4298267c7a57'
T='CG_ONLY_BAKERY_PROP_2_1_1_4';ROLL='CG_ONLY_BAKERY_PROP_2_1_2_4';W,Ht=168,90
RECT={'topWall':[8,2,160,10],'lowerShelf':[20,78,150,88]}
TH={'targetMeanAbsMaxDN':3,'targetClipMax':.01,'changedFracMin':.6,'changedAbsMinDN':3,'changedMedianAbsMinDN':6,'removedSignedMedianMaxDN':-3,'addedSignedMedianMinDN':3,'pairRadiusPx':6,'pairMinSamples':40,'grooveSignedMedianMinDN':8,'grooveSigned6FracMin':.5,'grooveCentroidShiftMaxPx':3,'unchangedCoreMin':40,'controlMeanAbsMaxDN':1,'controlP95AbsMaxDN':3,'rollCountMin':100,'nativeCountMin':40}
def load(p):return json.loads(p.read_text())
def save(p,d):assert not p.exists();p.write_text(json.dumps(d,indent=2)+'\n')
def image(p):
 a=np.asarray(Image.open(p).convert('RGB'));assert a.shape==(Ht,W,3);return a
def luma(a):return a.astype(float)@np.array([.2126,.7152,.0722])
def erode(a):
 z=np.zeros_like(a);h,w=a.shape;z[1:-1,1:-1]=np.logical_and.reduce([a[1+i:h-1+i,1+j:w-1+j]for i in(-1,0,1)for j in(-1,0,1)]);return z
def hm(a):return hashlib.sha256(a.astype('uint8').tobytes()).hexdigest()
def rectmask(rect):
 x,y,X,Y=rect;a=np.zeros((Ht,W),bool);a[y:Y,x:X]=True;return a
def pairs_sha(p):return hashlib.sha256(json.dumps(p,separators=(',',':')).encode()).hexdigest()
def pairs(g,s,bm,target):
 out=[];radius=TH['pairRadiusPx']
 for y,x in zip(*np.where(s==g)):
  coords=[]
  for yy in range(max(0,y-radius),min(Ht,y+radius+1)):
   for xx in range(max(0,x-radius),min(W,x+radius+1)):
    if (yy-y)**2+(xx-x)**2<=radius**2 and s[yy,xx]==0 and target[yy,xx] and bm[yy,xx]==1:coords.append((yy,xx))
  if len(coords)>=4:out.append((int(y),int(x),coords))
 return out
if sys.argv[1]=='--prereg':
 print(json.dumps({'terminal':'PREREG_SCOREASSIGN_V3_MATERIAL_INDEX_ONLY','historyImageSHA':H(HIST/'B.png'),'historyReceiptSHA':H(HIST/'receipt.json'),'predictionSHA':H(P/'mask-prediction.json'),'candidateSHA':H(P/'blender_candidate.py'),'sourceSHA':H(P/'full_support_score.py'),'virtualResolution':[1280,720],'crop':[760,420,928,510],'samples':256,'target':T,'roll':ROLL,'nativeControls':RECT,'thresholds':TH,'regionRule':'fixed exact predicted material field and source owner map. Remove obsolete pale 342px; add physical 273px; retained pale234; groups247/260. No image driven ROI. Same target unmodified-material core erode1. Groove source support pixels pair to median neighboring crust slot1 within6px (>=4 neighbors), matched>=40 each; signed contrast and weighted centroid.','scope':'independent HDcrop only, all geometry/source/5 PBR values unchanged, prior visual HOLD retained'},indent=2));sys.exit()
mode=sys.argv[1];out=Path(sys.argv[2]);r=load(out/'receipt.json');pin=load(P/'mask-prereg.json');pred=load(P/'mask-prediction.json');static=load(P/'static-roi-receipt.json')
assert static['terminal']=='PASS_STATIC_SCOREASSIGN_ROI_CAPACITY_SOURCE_ONLY'
assert pin['thresholds']==TH and pin['nativeControls']==RECT and pin['target']==T and pin['roll']==ROLL and r['preregSHA']==H(P/'mask-prereg.json')and pin['predictionSHA']==H(P/'mask-prediction.json')
assert r['historicHDcropReceiptSHA']==H(HIST/'receipt.json') and r['historicHDcropImageSHA']==H(HIST/'B.png') and r['config']==load(HIST/'receipt.json')['config'] and r['sourceFingerprint']=='334eef9d01141e7f80a90db5386f2df4ecff6656d9126fa4290a80fb486bb7e5' and r['sourceGLBSHA']=='b3ff51d1d05c8f04f1559daf1c99e697373e34ef67d6ab5007385090fbcf72b6'
ids=r['propIds'];assert ids==load(HIST/'receipt.json')['propIds']and len(ids)==48
ti=ids.index(T)+1;ri=ids.index(ROLL)+1
def maps(k):
 a,m,g,s=[np.frombuffer((out/(k+'-'+x+'.bin')).read_bytes(),dtype='uint8').reshape(Ht,W)for x in('owners','materials','grooves','support')]
 assert a.max()<=48 and np.array_equal(a==0,m==255) and np.all(m[a>0]<=4) and g.max()<=2 and s.max()<=2 and np.all(a[g>0]==ti)and np.all(a[s>0]==ti)
 count={n:int((a==i+1).sum())for i,n in enumerate(ids)if (a==i+1).any()};assert count==r[k+'Counts']
 assert hm(a)==pred['priorActualOwnerSHA']and hm(g)==pred['oldDeepCoreSHA']and hm(s)==pred['expectedSupportGroupMapSHA']
 return a,m,g,s
a,am,ag,s=maps('A0');target=a==ti;assert int(target.sum())==2974 and hm(am)==pred['priorActualMaterialSHA']
if mode=='maskA0':
 save(out/'A0-mask-gate.json',{'terminal':'PASS_SCOREASSIGN_HISTORY_MASK_EXACT','ownerSHA':hm(a),'materialSHA':hm(am),'deepSHA':hm(ag),'supportSHA':hm(s),'targetCount':2974});sys.exit()
g0=load(out/'A0-mask-gate.json');assert g0['terminal']=='PASS_SCOREASSIGN_HISTORY_MASK_EXACT' and g0['ownerSHA']==hm(a)and g0['materialSHA']==hm(am)
if mode=='RGB0':
 assert r['arms'][0]['pngSHA']==H(out/'A0.png')
 d=np.abs(image(out/'A0.png').astype(int)-image(HIST/'B.png').astype(int));n=int(np.any(d>0,2).sum())
 save(out/'A0-RGB-gate.json',{'terminal':'PASS_SCOREASSIGN_HISTORICAL_HD_B_RGB0'if n==0 else'HOLD_SCOREASSIGN_HISTORY_RGB_MISMATCH','changedPixels':n,'maxDN':int(d.max()),'A0SHA':H(out/'A0.png'),'historySHA':H(HIST/'B.png')});sys.exit(0 if n==0 else 2)
rg=load(out/'A0-RGB-gate.json');assert rg['terminal']=='PASS_SCOREASSIGN_HISTORICAL_HD_B_RGB0'and rg['A0SHA']==H(out/'A0.png')
b,bm,bg,bs=maps('B');assert np.array_equal(a,b)and np.array_equal(ag,bg)and np.array_equal(s,bs)and hm(bm)==pred['expectedNewMaterialMapSHA']
changed=am!=bm;removed=target&(am==2)&(bm==1);added=target&(am==1)&(bm==2);retained=target&(am==2)&(bm==2)
assert int(changed.sum())==615 and int(removed.sum())==342 and int(added.sum())==273 and int(retained.sum())==234 and np.array_equal(changed,removed|added)
assert np.array_equal((bm==2)&target,s>0)and [int((s==i).sum())for i in(1,2)]==[247,260]
unchanged=erode(target&~changed);roll=a==ri;native={k:rectmask(v)&(a==0)for k,v in RECT.items()};pp=[pairs(i,s,bm,target)for i in(1,2)]
if mode=='maskB':
 assert hm(unchanged)==static['unchangedCoreSHA'] and list(map(pairs_sha,pp))==static['pairHashes'] and list(map(len,pp))==static['matchedCollars']
 gates={'unchangedCoreMin':int(unchanged.sum())>=TH['unchangedCoreMin'],'rollMin':int(roll.sum())>=TH['rollCountMin'],'nativeMins':min(int(x.sum())for x in native.values())>=TH['nativeCountMin'],'collars':min(map(len,pp))>=TH['pairMinSamples']}
 result={'terminal':'PASS_SCOREASSIGN_B_MATERIAL_POSITION_FIXED'if all(gates.values())else'HOLD_SCOREASSIGN_B_SOURCE_ROI','gates':gates,'changedMaterialPixels':int(changed.sum()),'removed':int(removed.sum()),'added':int(added.sum()),'retained':int(retained.sum()),'supportGroups':[int((s==i).sum())for i in(1,2)],'pairCounts':list(map(len,pp)),'pairHashes':list(map(pairs_sha,pp)),'unchangedCore':int(unchanged.sum()),'roll':int(roll.sum()),'nativeCounts':{k:int(v.sum())for k,v in native.items()},'materialsSHA':hm(bm),'ownerSHA':hm(b),'unchangedCoreSHA':hm(unchanged),'removeSHA':hm(removed),'addSHA':hm(added)}
 save(out/'B-mask-gate.json',result);print(json.dumps(result));sys.exit(0 if all(gates.values())else 2)
gb=load(out/'B-mask-gate.json');assert gb['terminal']=='PASS_SCOREASSIGN_B_MATERIAL_POSITION_FIXED'and gb['materialsSHA']==hm(bm)and gb['ownerSHA']==hm(b)and gb['pairHashes']==list(map(pairs_sha,pp))and gb['unchangedCoreSHA']==hm(unchanged)and gb['removeSHA']==hm(removed)and gb['addSHA']==hm(added)
c,cm,cg,ss=maps('A1');assert np.array_equal(c,a)and np.array_equal(cm,am)and np.array_equal(cg,ag)and np.array_equal(ss,s)
if mode=='maskA1':
 save(out/'A1-mask-gate.json',{'terminal':'PASS_SCOREASSIGN_A1_ALL_MASK_BYTE0','ownerSHA':hm(c),'materialSHA':hm(cm),'supportSHA':hm(ss)});sys.exit()
assert mode=='final'and r['terminal']=='SCOREASSIGN_V3_ACTUAL_THREE_ARMS_COMPARE_PENDING'
assert load(out/'A1-mask-gate.json')['terminal']=='PASS_SCOREASSIGN_A1_ALL_MASK_BYTE0'
for x in r['arms']:
 k=x['arm'];assert x['pngSHA']==H(out/(k+'.png')) and x['masksSHA']=={v:H(out/(k+'-'+v+'.bin'))for v in('owners','materials','grooves','support')}
assert [x['arm']for x in r['arms']]==['A0','B','A1']and r['arms'][0]['snapshotSHA']==r['arms'][2]['snapshotSHA']==r['baseSnapshotSHA'] and r['arms'][1]['snapshotSHA']==r['candidateSnapshotSHA']!=r['baseSnapshotSHA']
A,B,C=map(image,[out/'A0.png',out/'B.png',out/'A1.png']);assert np.array_equal(A,C)and np.array_equal(A,image(HIST/'B.png'))
la,lb=luma(A),luma(B);delta=lb-la
metrics={'targetMeanDeltaDN':float(delta[target].mean()),'targetClipFraction':float((lb[target]>250).mean()),'outsideTargetChangedPixels':int((np.any(A!=B,2)&~target).sum())}
gates={'targetMean':abs(metrics['targetMeanDeltaDN'])<=TH['targetMeanAbsMaxDN'],'targetClip':metrics['targetClipFraction']<TH['targetClipMax']}
for k,m in [('remove',removed),('add',added)]:
 q=delta[m];x={'changedFraction':float((abs(q)>=TH['changedAbsMinDN']).mean()),'medianAbsDN':float(np.median(abs(q))),'signedMedianDN':float(np.median(q))}
 metrics[k]=x;gates[k]=x['changedFraction']>=TH['changedFracMin'] and x['medianAbsDN']>=TH['changedMedianAbsMinDN'] and (x['signedMedianDN']<TH['removedSignedMedianMaxDN']if k=='remove'else x['signedMedianDN']>TH['addedSignedMedianMinDN'])
for i,ps in enumerate(pp,1):
 coords=np.array([(y,x)for y,x,_ in ps],float);contrast=np.array([lb[y,x]-np.median([lb[yy,xx]for yy,xx in z])for y,x,z in ps]);old=np.array([la[y,x]-np.median([la[yy,xx]for yy,xx in z])for y,x,z in ps])
 ctr=coords.mean(0);wgt=np.maximum(contrast-6,0);shift=float(np.linalg.norm((coords*wgt[:,None]).sum(0)/wgt.sum()-ctr))if wgt.sum()>0 else 1e9
 k='groove'+str(i);x={'matchedPixels':len(ps),'BContrastMedianDN':float(np.median(contrast)),'A0SamePositionMedianDN':float(np.median(old)),'BContrast6Frac':float((contrast>=6).mean()),'centroidShiftPx':shift};metrics[k]=x;gates[k]=x['BContrastMedianDN']>=TH['grooveSignedMedianMinDN']and x['BContrast6Frac']>=TH['grooveSigned6FracMin']and shift<=TH['grooveCentroidShiftMaxPx']
def control(k,v):
 x={'meanDeltaDN':float(v.mean()),'p95AbsDeltaDN':float(np.percentile(abs(v),95))};metrics[k]=x;gates[k]=abs(x['meanDeltaDN'])<=TH['controlMeanAbsMaxDN']and x['p95AbsDeltaDN']<=TH['controlP95AbsMaxDN']
control('unchangedTargetCore',delta[unchanged]);control('roll',delta[roll])
for k,m in native.items():control(k,delta[m])
result={'terminal':'PASS_SCOREASSIGN_LOCAL_MATERIAL_POSITION_ONLY_VISUAL_REVIEW_REQUIRED'if all(gates.values())else'HOLD_SCOREASSIGN_STRICT','gates':gates,'metrics':metrics,'historyAndA0A1DecodedRGB0':True,'allOwnerGeometrySupportMasksByte0':True,'materialMaskExactPrediction':True,'scope':'one SHAPE1 fictional baton, material index only, actual cropped presentation not fullframe/AAA'}
save(out/'comparison.json',result);print(json.dumps(result,indent=2));sys.exit(0 if all(gates.values())else 2)
