"""No render: strict independent HD crop mask/visibility comparator."""
import sys,json,hashlib
from pathlib import Path
import numpy as np
from PIL import Image
H=lambda p:hashlib.sha256(Path(p).read_bytes()).hexdigest()
P=Path(__file__).resolve().parent;BASE=Path('/tmp/mugi-close-shape1-prereg')
T='CG_ONLY_BAKERY_PROP_2_1_1_4';ROLL='CG_ONLY_BAKERY_PROP_2_1_2_4';W,Ht=168,90
# Local crop coordinates; top/low original source-native background controls.
RECT={'topWall':[8,2,160,10],'lowerShelf':[20,78,150,88]}
TH={'priorAngularCountConsistencyMin':.85,'priorAngularCountConsistencyMax':1.15,'newTargetRatioMin':.9,'newTargetRatioMax':1.2,'bboxShiftMaxPx':4,'grooveTotalMin':160,'grooveEachMin':40,'rollRetainedFractionMin':.9,'rollControlMin':100,'nativeControlMin':40,'coreMin':400,'targetMeanAbsMaxDN':3,'targetChangedMinFraction':.2,'targetCoherentMedianMinDN':2,'clipMax':.01,'controlMeanAbsMaxDN':1,'controlP95AbsMaxDN':3,'grooveChangedFractionMin':.2,'grooveDeltaMedianMinDN':2,'grooveLocalContrastMedianMinDN':8,'grooveLocalContrast6DNMinFraction':.5,'grooveMatchedSampleMin':40,'grooveContrastCentroidShiftMaxPx':3,'grooveCollarRadiusPx':6}
def load(p):return json.loads(p.read_text())
def save(p,d):assert not p.exists();p.write_text(json.dumps(d,indent=2)+'\n')
def image(p):
 a=np.asarray(Image.open(p).convert('RGB'));assert a.shape==(Ht,W,3),('unexpected native crop dimensions',a.shape);return a
def luma(a):return a.astype(float)@np.array([.2126,.7152,.0722])
def erode(a):
 z=np.zeros_like(a);h,w=a.shape;z[1:-1,1:-1]=np.logical_and.reduce([a[1+i:h-1+i,1+j:w-1+j]for i in(-1,0,1)for j in(-1,0,1)]);return z
def bounds(a):y,x=np.where(a);return [int(x.min()),int(y.min()),int(x.max()+1),int(y.max()+1)]
def hm(a):return hashlib.sha256(a.astype('uint8').tobytes()).hexdigest()
def rectmask(rect):
 x,y,X,Y=rect;a=np.zeros((Ht,W),bool);a[y:Y,x:X]=True;return a
def paired_collar(group,bg,bm,bt):
 # Pure source geometry only: fixed same-material non-groove target neighborhood
 # within six pixels of each source groove pixel, excluding the opposite groove.
 pairs=[];radius=TH['grooveCollarRadiusPx']
 for y,x in zip(*np.where(bg==group)):
  coords=[]
  for yy in range(max(0,y-radius),min(Ht,y+radius+1)):
   for xx in range(max(0,x-radius),min(W,x+radius+1)):
    if (yy-y)**2+(xx-x)**2<=radius*radius and bg[yy,xx]==0 and bt[yy,xx] and bm[yy,xx]==bm[y,x]:coords.append((yy,xx))
  if len(coords)>=4:pairs.append((int(y),int(x),coords))
 return pairs
def pairs_hash(p):return hashlib.sha256(json.dumps(p,separators=(',',':')).encode()).hexdigest()
if sys.argv[1]=='--prereg':
 print(json.dumps({'terminal':'PREREG_SHAPE1_HDCROP_NO_RENDER','virtualResolution':[1280,720],'cropTopDown':[760,420,928,510],'nativeSize':[168,90],'samples':256,'lens':35,'seed':17,'noDenoise':True,'AgXUnchanged':True,'oldShapeCandidateSHA':H(BASE/'blender_candidate.py'),'oldGeometrySHA':H(BASE/'shape1.py'),'target':T,'rollControl':ROLL,'nativeRectControls':RECT,'thresholds':TH,'oldAngularProjectionCounts':{'A0Target':722,'BTarget':751,'BGrooves':[40,41]},'newTargetOnlyProjectionUpperBound':load(P/'projection-static-receipt.json'),'a0a1Rule':'new crop raw decoded RGB0; different sampling/resolution so no historic RGB0 claim','grooveContrastRule':'per source groove pixel, median same-material non-groove target collar within radius6px; local contrast magnitude, median>=8DN and >=50% >=6DN; contrast-weighted centroid within3px source matched groove centroid. Both groove groups independently; no image-selected ROI. Source geometry before render. Explicit source delta corroboration B vs A0.','wholeVisualClaim':'independent close crop only, no full frame/video/AAA or photo realism claim'},indent=2));sys.exit()
mode=sys.argv[1];out=Path(sys.argv[2]);r=load(out/'receipt.json');pin=load(P/'mask-prereg.json')
assert pin['thresholds']==TH and pin['nativeRectControls']==RECT and pin['target']==T and pin['rollControl']==ROLL and r['preregSHA']==H(P/'mask-prereg.json')
assert r['virtualResolution']==[1280,720] and r['cropTopDown']==[760,420,928,510] and r['cropSize']==[168,90] and r['config']['samples']==256 and r['config']['resolution']==[1280,720,100]
assert r['sourceGLBSHA']=='b3ff51d1d05c8f04f1559daf1c99e697373e34ef67d6ab5007385090fbcf72b6' and r['sourceFingerprint']=='334eef9d01141e7f80a90db5386f2df4ecff6656d9126fa4290a80fb486bb7e5' and r['propEvidence']['objects']==48 and len(r['priorRig'])==15
ids=r['propIds'];assert len(ids)==48 and ids==sorted(set(ids));ti=ids.index(T)+1;ri=ids.index(ROLL)+1
def maps(k):
 a,m,g=[np.frombuffer((out/(k+'-'+x+'.bin')).read_bytes(),dtype='uint8').reshape(Ht,W)for x in('owners','materials','grooves')]
 assert a.max()<=48 and np.array_equal(a==0,m==255)and np.all(m[a>0]<=4) and g.max()<=2 and np.all(a[g>0]==ti)
 count={n:int((a==i+1).sum())for i,n in enumerate(ids)if (a==i+1).any()};assert count==r[k+'Counts']
 return a,m,g
a,am,ag=maps('A0');at=a==ti;ar=a==ri;assert not ag.any()
if mode=='maskA0':
 ratio=int(at.sum())/(722*4);gates={'targetDensity':TH['priorAngularCountConsistencyMin']<=ratio<=TH['priorAngularCountConsistencyMax'],'rollMin':int(ar.sum())>=TH['rollControlMin']}
 result={'terminal':'PASS_HDCROP_A0_SOURCE_MASK'if all(gates.values())else'HOLD_HDCROP_A0_SOURCE_MASK','gates':gates,'targetCount':int(at.sum()),'rollCount':int(ar.sum()),'bounds':bounds(at),'densityRatio':ratio,'ownerSHA':H(out/'A0-owners.bin'),'materialSHA':H(out/'A0-materials.bin')};save(out/'A0-mask-gate.json',result);print(json.dumps(result));sys.exit(0 if all(gates.values())else 2)
ga=load(out/'A0-mask-gate.json');assert ga['terminal']=='PASS_HDCROP_A0_SOURCE_MASK' and ga['ownerSHA']==H(out/'A0-owners.bin') and ga['materialSHA']==H(out/'A0-materials.bin')
if mode=='RGB0':
 # Historical resolution differs, only actual native crop dimensions and pinned config.
 assert r['arms'][0]['pngSHA']==H(out/'A0.png');im=image(out/'A0.png')
 save(out/'A0-RGB-gate.json',{'terminal':'PASS_HDCROP_NEW_A0_DIMENSIONS_ONLY','A0SHA':H(out/'A0.png'),'size':[W,Ht],'historicDecodedComparisonNotApplicable':True});sys.exit()
g0=load(out/'A0-RGB-gate.json');assert g0['terminal']=='PASS_HDCROP_NEW_A0_DIMENSIONS_ONLY'and g0['A0SHA']==H(out/'A0.png')
b,bm,bg=maps('B');bt=b==ti;union=at|bt;outside=~union;core=erode(union);roll=ar&(b==ri)
native={k:rectmask(v)&(a==0)&(b==0) for k,v in RECT.items()}
pairs=[paired_collar(i,bg,bm,bt)for i in(1,2)]
if mode=='maskB':
 ad=int(at.sum());bd=int(bt.sum());shift=max(abs(x-y)for x,y in zip(bounds(at),bounds(bt)));gc=[int((bg==i).sum())for i in(1,2)]
 gates={'targetCount':TH['newTargetRatioMin']<=bd/ad<=TH['newTargetRatioMax'],'targetBBox':shift<=TH['bboxShiftMaxPx'],'outsideOwnerMaterialExact':np.array_equal(a[outside],b[outside])and np.array_equal(am[outside],bm[outside]),'grooveTotal':sum(gc)>=TH['grooveTotalMin'],'grooveBoth':min(gc)>=TH['grooveEachMin'],'core':int(core.sum())>=TH['coreMin'],'rollRetention':int(roll.sum())>=TH['rollRetainedFractionMin']*int(ar.sum()) and int(roll.sum())>=TH['rollControlMin'],'nativeControls':min(int(x.sum())for x in native.values())>=TH['nativeControlMin'],'matchedCollars':min(map(len,pairs))>=TH['grooveMatchedSampleMin']}
 result={'terminal':'PASS_HDCROP_B_SOURCE_MASK_FIXED'if all(gates.values())else'HOLD_HDCROP_B_SOURCE_MASK','gates':gates,'targetA0':ad,'targetB':bd,'boundsA0':bounds(at),'boundsB':bounds(bt),'bboxShiftPx':shift,'grooveCounts':gc,'matchedCollarCounts':list(map(len,pairs)),'rollIntersection':int(roll.sum()),'nativeCounts':{k:int(v.sum())for k,v in native.items()},'coreSHA':hm(core),'unionSHA':hm(union),'grooveSHA':H(out/'B-grooves.bin'),'pairSHAs':list(map(pairs_hash,pairs)),'ownerSHA':H(out/'B-owners.bin'),'materialSHA':H(out/'B-materials.bin')}
 save(out/'B-mask-gate.json',result);print(json.dumps(result));sys.exit(0 if all(gates.values())else 2)
gb=load(out/'B-mask-gate.json');assert gb['terminal']=='PASS_HDCROP_B_SOURCE_MASK_FIXED'and gb['grooveSHA']==H(out/'B-grooves.bin')and gb['coreSHA']==hm(core)and gb['unionSHA']==hm(union)and gb['pairSHAs']==list(map(pairs_hash,pairs))and gb['ownerSHA']==H(out/'B-owners.bin')and gb['materialSHA']==H(out/'B-materials.bin')
c,cm,cg=maps('A1');assert np.array_equal(c,a)and np.array_equal(cm,am)and not cg.any()
if mode=='maskA1':save(out/'A1-mask-gate.json',{'terminal':'PASS_HDCROP_A1_SOURCE_MASK_BYTE0','ownerSHA':H(out/'A1-owners.bin'),'materialSHA':H(out/'A1-materials.bin')});sys.exit()
assert mode=='final'and r['terminal']=='SHAPE1_HDCROP_ACTUAL_THREE_ARMS_COMPARE_PENDING'
assert load(out/'A1-mask-gate.json')['terminal']=='PASS_HDCROP_A1_SOURCE_MASK_BYTE0'
for x in r['arms']:
 k=x['arm'];assert x['pngSHA']==H(out/(k+'.png'))and x['masksSHA']=={v:H(out/(k+'-'+v+'.bin'))for v in('owners','materials','grooves')}
assert [x['arm']for x in r['arms']]==['A0','B','A1']and r['arms'][0]['snapshotSHA']==r['arms'][2]['snapshotSHA']==r['baseSnapshotSHA']and r['arms'][1]['snapshotSHA']==r['candidateSnapshotSHA']!=r['baseSnapshotSHA']
A,B,C=map(image,[out/'A0.png',out/'B.png',out/'A1.png']);assert np.array_equal(A,C)
la,lb=luma(A),luma(B);delta=lb-la;v=delta[core];patch=sum(delta[i:i+Ht-2,j:j+W-2]for i in range(3)for j in range(3))/9;full=erode(core)[1:-1,1:-1];assert full.sum()>0
metrics={'targetMeanDeltaDN':float(v.mean()),'targetChangedFraction':float((abs(v)>=3).mean()),'targetCoherentMedianDN':float(np.median(abs(patch[full]))),'targetClipFraction':float((lb[core]>250).mean()),'outsideUnionChangedPixels':int((np.any(A!=B,2)&outside).sum())}
gates={'targetMean':abs(metrics['targetMeanDeltaDN'])<=TH['targetMeanAbsMaxDN'],'targetDelta':metrics['targetChangedFraction']>=TH['targetChangedMinFraction'],'targetCoherent':metrics['targetCoherentMedianDN']>=TH['targetCoherentMedianMinDN'],'targetClip':metrics['targetClipFraction']<TH['clipMax']}
for i,pp in enumerate(pairs,1):
 coords=np.array([(y,x)for y,x,_ in pp],float)
 contrast=np.array([abs(lb[y,x]-np.median([lb[yy,xx]for yy,xx in zz]))for y,x,zz in pp])
 oldcontrast=np.array([abs(la[y,x]-np.median([la[yy,xx]for yy,xx in zz]))for y,x,zz in pp])
 ctr=coords.mean(axis=0);wgt=np.maximum(contrast-6,0);shift=float(np.linalg.norm((coords*wgt[:,None]).sum(axis=0)/wgt.sum()-ctr))if wgt.sum()>0 else float('inf')
 q=abs(delta[bg==i]);name='groove'+str(i);m={'sourceMatchedPixels':len(pp),'BContrastMedianDN':float(np.median(contrast)),'A0SamePositionsContrastMedianDN':float(np.median(oldcontrast)),'BContrast6Fraction':float((contrast>=6).mean()),'centroidShiftPx':shift,'changedFraction':float((q>=3).mean()),'deltaMedianDN':float(np.median(q))}
 metrics[name]=m;gates[name+'Visibility']=m['BContrastMedianDN']>=TH['grooveLocalContrastMedianMinDN']and m['BContrast6Fraction']>=TH['grooveLocalContrast6DNMinFraction']and shift<=TH['grooveContrastCentroidShiftMaxPx'];gates[name+'Delta']=m['changedFraction']>=TH['grooveChangedFractionMin']and m['deltaMedianDN']>=TH['grooveDeltaMedianMinDN']
def control(k,values):
 metrics[k]={'meanDeltaDN':float(values.mean()),'p95AbsDeltaDN':float(np.percentile(abs(values),95))};gates[k]=abs(metrics[k]['meanDeltaDN'])<=TH['controlMeanAbsMaxDN']and metrics[k]['p95AbsDeltaDN']<=TH['controlP95AbsMaxDN']
control('roll',delta[roll])
for k,m in native.items():control(k,delta[m])
result={'terminal':'PASS_HDCROP_SHAPE_VISIBILITY_LOCAL_ONLY_REVIEW_REQUIRED'if all(gates.values())else'HOLD_HDCROP_SHAPE_VISIBILITY_STRICT','gates':gates,'metrics':metrics,'newA0A1DecodedRGB0':True,'newA0A1SourceMask0':True,'historicalAngularRGBNotCompared':True,'scope':'actual 168x90 raw high-density crop only; no fullframe/AAA/real product claim; visual review required'}
save(out/'comparison.json',result);print(json.dumps(result,indent=2));sys.exit(0 if all(gates.values())else 2)
