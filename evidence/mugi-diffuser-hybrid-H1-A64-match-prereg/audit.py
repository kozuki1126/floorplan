"""Independent HYBRID-H1 source-ray, native EXR, rendered room comparison; no render."""
import sys,json,hashlib
from pathlib import Path
import numpy as np
from PIL import Image
H=lambda p:hashlib.sha256(Path(p).read_bytes()).hexdigest()
P=Path(__file__).resolve().parent;PREV=Path('/tmp/mugi-diffuser-meshlight-L3-actual')
E=Path('/tmp/mugi-HD-RR3-prereg/compare.py');assert H(E)=='c1f0ac67343edbeb602507d06b113569a86438451dee9477596c91ae98d39917';sys.path.insert(0,str(E.parent))
from compare import exr,flat,roi,luma,image
def load(p):return json.loads(p.read_text())
def save(p,d):assert not p.exists();p.write_text(json.dumps(d,indent=2)+'\n')
assert H(P/'prereg.json')=='f48dece7855ad22509faa98ac7acff7a676211d2c2c966f0172091fd7e398d37'
p=load(P/'prereg.json');TH=p['oldAnalyticOpticalThresholds'];FLAT=p['flatROIs'];EDGE=p['edgeROIs'];GLASS=p['glassROI'];diagnosis=load(Path('/tmp/mugi-diffuser-meshlight-L2-prereg/diagnosis.json'));H1=Path('/tmp/mugi-diffuser-hybrid-H1-actual');S64=Path('/tmp/mugi-diffuser-hybrid-H1-S64-actual')
assert H(H1/'receipt.json')==p['H1ActualReceiptSHA'] and H(H1/'comparison.json')==p['H1ActualComparisonSHA'] and H(S64/'receipt.json')==p['S64ActualReceiptSHA'] and H(S64/'comparison.json')==p['S64ActualComparisonSHA']
assert load(H1/'comparison.json')['terminal']=='HOLD_HYBRID_H1_STRICT_GATES' and load(S64/'comparison.json')['terminal']=='HOLD_H1_S64_STRICT_GATES'
for path,ref in [(S64/'B',p['H1B64']),(PREV/'A0',p['historicalAnalyticA16'])]:
 assert H(path.with_suffix('.png'))==ref['pngSHA'] and H(path.with_suffix('.exr'))==ref['exrSHA']
assert diagnosis['sourceMasksSHA']==p['sourceRayMasksSHA']
mode=sys.argv[1];out=Path(sys.argv[2]);r=load(out/'receipt.json');old=load(H1/'receipt.json');b64=load(S64/'receipt.json')
assert r['preregSHA']==H(P/'prereg.json') and r['historicalImageSHA']==p['historicalAnalyticA16']['pngSHA'] and r['historicalReceiptSHA']==p['S64ActualReceiptSHA'] and r['sourceGLBSHA']==p['sourceGLBSHA'] and r['sourceFingerprint']==p['historicalAnalyticA16']['nativeDigest']
assert r['config']==p['config64']==b64['config'] and r['samples']==64 and r['propEvidence']==old['propEvidence']==b64['propEvidence'] and r['nativeGeometrySHA']==old['nativeGeometrySHA']==b64['nativeGeometrySHA'] and r['propsSnapshotSHA']==old['propsSnapshotSHA']==b64['propsSnapshotSHA']
def masks(k):
 ow=np.frombuffer((out/(k+'-owners.bin')).read_bytes(),dtype='<u2').reshape(360,640);em=np.frombuffer((out/(k+'-emitters.bin')).read_bytes(),dtype='uint8').reshape(360,640);ho=np.frombuffer((out/(k+'-housing.bin')).read_bytes(),dtype='uint8').reshape(360,640)
 assert ow.max()<=len(r['ownerLabels'])and em.max()<=12 and ho.max()<=12 and not ((em>0)&(ho>0)).any()and np.all(ow[(em>0)|(ho>0)]>0)
 return ow,em,ho
a,em,ho=masks('A');target=em>0;housing=ho>0
assert {k:H(out/('A-'+k+'.bin'))for k in ('owners','emitters','housing')}==p['sourceRayMasksSHA'] and r['ownerLabels']==old['ownerLabels']==b64['ownerLabels'] and r['fixtureLabels']==old['fixtureLabels']==b64['fixtureLabels']
assert r['analyticSourceWitness']=={'proxyCount':12,'proxyEnergies':[36.]*12,'nativeOFFSourceExact':True,'noHybridAlias':True,'sourceDigest':p['historicalAnalyticA16']['nativeDigest']}
assert r['ownerLabels'][diagnosis['ceilingOwnerLabel']-1]==diagnosis['ceilingOwnerName'] and np.all(a[28:62,271:368]==diagnosis['ceilingOwnerLabel'])
assert r['ownerLabels'][p['woodOwner']['label']-1]==p['woodOwner']['name'] and np.all(roi(a,p['woodROI'])==p['woodOwner']['label'])
assert int(target.sum())>=TH['directEmitterMinPixels'] and len(set(em[target]))>=TH['directEmitterFixtureMin'] and int(housing.sum())>=TH['housingMinPixels'] and all(not roi(target|housing,b).any()for b in list(FLAT.values())+list(EDGE.values())+[GLASS,p['woodROI']])
if mode=='maskA':
 save(out/'A-mask-gate.json',{'terminal':'PASS_MATCH_A64_SOURCE_EXACT','sourceMasksSHA':p['sourceRayMasksSHA'],'analyticSourceExact':True,'onlySampling64':True});sys.exit()
assert mode=='final' and load(out/'A-mask-gate.json')['terminal']=='PASS_MATCH_A64_SOURCE_EXACT' and r['terminal']=='H1_MATCH_A64_ACTUAL_SINGLE_A_COMPARE_PENDING' and r['originalOFFSourceStillExact']
assert len(r['arms'])==1;z=r['arms'][0];assert z['arm']=='A' and z['nativeDigest']==p['historicalAnalyticA16']['nativeDigest'] and z['pngSHA']==H(out/'A.png') and z['linearEXRSHA']==H(out/'A.exr') and z['masksSHA']==p['sourceRayMasksSHA']
A=image(out/'A.png');B=image(S64/'B.png');LA=exr(out/'A.exr');LB=exr(S64/'B.exr');A16=image(PREV/'A0.png');L16=exr(PREV/'A0.exr');l16=luma(A16);physicalLinear=luma(L16);la,lb=luma(A),luma(B);ella,ellb=luma(LA),luma(LB)
metrics={'emitterA0MedianDN':float(np.median(la[target])),'emitterBMedianDN':float(np.median(lb[target])),'emitterB200Frac':float((lb[target]>=200).mean()),'emitterA0LinearMedian':float(np.median(ella[target])),'emitterBLinearMedian':float(np.median(ellb[target])),'housingClipFraction':float((lb[housing]>250).mean()),'outsideEmitterChangedPixels':int((np.any(A!=B,2)&~target).sum())}
metrics['emitterMedianGainDN']=metrics['emitterBMedianDN']-metrics['emitterA0MedianDN'];gates={'emitterVisibility':metrics['emitterMedianGainDN']>=TH['emitterMedianGainMinDN']and metrics['emitterBMedianDN']>=TH['emitterMedianMinDN']and metrics['emitterB200Frac']>=TH['emitter200FracMin'],'housingClip':metrics['housingClipFraction']<TH['housingClipMax']}
for k,box in FLAT.items():
 x,y=flat(roi(la,box)),flat(roi(lb,box));ratio=float(roi(ellb,box).mean()/roi(ella,box).mean());delta=y['mean']-x['mean'];mr=y['mad']/x['mad'];metrics[k]={'A0':x,'B':y,'meanDeltaDN':delta,'linearMeanRatio':ratio,'highPassMADRatio':mr}
 gates[k]=abs(delta)<=TH['roomMeanAbsMaxDN']and TH['roomLinearMeanRatioMin']<=ratio<=TH['roomLinearMeanRatioMax']and mr<=TH['roomMADRatioMax']and y['fractionAbove250']<TH['roomClipMax']
def edge(a,b):
 d=np.diff(roi(a,b).mean(axis=0));i=int(np.argmax(abs(d)));return b[0]+i,float(d[i])
for k,box in EDGE.items():
 x,g=edge(la,box);y,h=edge(lb,box);metrics[k]={'signedRatio':h/g,'shiftPx':y-x};gates[k]=h/g>=TH['edgeRatioMin']and abs(y-x)<=TH['edgeShiftMaxPx']
metrics['glassMeanDeltaDN']=float(roi(lb,GLASS).mean()-roi(la,GLASS).mean());gates['glass']=abs(metrics['glassMeanDeltaDN'])<=TH['glassMeanAbsMaxDN']
oldbox=p['mixedCeilingUnscored'];metrics['oldMixedCeilingDiagnosticUnscored']={'rect':oldbox,'overlap':diagnosis['oldROIOverlap']['ceiling'],'A0':flat(roi(la,oldbox)),'B':flat(roi(lb,oldbox)),'linearMeanRatio':float(roi(ellb,oldbox).mean()/roi(ella,oldbox).mean()),'unscored':True}
def stats(v):
 v=v.ravel();s=np.sort(v);q=s[-max(1,int(.01*len(v))):]
 return {'mean':float(v.mean()),'median':float(np.median(v)),'cv':float(v.std()/v.mean()),'p10p90p99p100':np.percentile(v,[10,90,99,100]).tolist(),'zeroFraction':float((v==0).mean()),'top1pctEnergyFraction':float(q.sum()/v.sum())}
diagnostic={}
for k,box in {**FLAT,'glass':GLASS,'wood':p['woodROI']}.items():
 x,y=stats(roi(physicalLinear,box)),stats(roi(ella,box));xx,yy=flat(roi(l16,box)),flat(roi(la,box))
 diagnostic[k]={'A16Linear':x,'A64Linear':y,'A16Encoded':xx,'A64Encoded':yy,'linearMeanRatio':y['mean']/x['mean'],'spatialCVRatio':y['cv']/x['cv'],'top1pctEnergyFractionRatio':y['top1pctEnergyFraction']/x['top1pctEnergyFraction'],'meanDeltaDN':yy['mean']-xx['mean'],'highPassMADRatio':yy['mad']/xx['mad']}
for k,box in EDGE.items():
 x,g=edge(l16,box);y,h=edge(la,box);diagnostic[k]={'signedRatio':h/g,'shiftPx':y-x}
passed=all(gates.values())
result={'terminal':'PASS_H1_MATCH_A64_LOCAL_OPTICAL_ONLY'if passed else'HOLD_H1_MATCH_A64_STRICT_OPTICAL_GATES','matched64OriginalOpticalGates':gates,'matched64OriginalOpticalMetrics':metrics,'analyticSamplingA16A64DiagnosticsUnscored':diagnostic,'allSourceRayMasksByte0':True,'originalOFFSourceStillExact':True,'scope':'separate matched sample-count optical comparison, new analytic A64 only vs pinned actual H1 B64; prior H1/S64 HOLDs unchanged, not acceptance or source integration.'}
save(out/'comparison.json',result);print(json.dumps(result,indent=2));sys.exit(0 if passed else 2)
