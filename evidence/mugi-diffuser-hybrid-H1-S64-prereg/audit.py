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
assert H(P/'prereg.json')=='398364d8fbf28ae0ed5f3624cf51017e185b4a30723d10246274f99c61263f80'
p=load(P/'prereg.json');TH=p['oldAnalyticOpticalThresholds'];FLAT=p['flatROIs'];EDGE=p['edgeROIs'];GLASS=p['glassROI'];VG=p['newB16Controls'];diagnosis=load(Path('/tmp/mugi-diffuser-meshlight-L2-prereg/diagnosis.json'));H1=Path('/tmp/mugi-diffuser-hybrid-H1-actual')
assert H(H1/'receipt.json')==p['H1ActualReceiptSHA'] and H(H1/'comparison.json')==p['H1ActualComparisonSHA'];h1=load(H1/'comparison.json');assert h1['terminal']=='HOLD_HYBRID_H1_STRICT_GATES'
for path,ref in [(H1/'B',p['H1B16']),(PREV/'A0',p['historicalAnalyticA0'])]:
 assert H(path.with_suffix('.png'))==ref['pngSHA'] and H(path.with_suffix('.exr'))==ref['exrSHA']
assert diagnosis['sourceMasksSHA']==p['sourceRayMasksSHA']
mode=sys.argv[1];out=Path(sys.argv[2]);r=load(out/'receipt.json');old=load(H1/'receipt.json')
assert r['preregSHA']==H(P/'prereg.json') and r['historicalImageSHA']==p['historicalAnalyticA0']['pngSHA'] and r['historicalReceiptSHA']==p['H1ActualReceiptSHA'] and r['sourceGLBSHA']==p['sourceGLBSHA'] and r['sourceFingerprint']==p['historicalAnalyticA0']['nativeDigest']
assert r['config']==p['config64'] and r['samples']==64 and r['historicalB16ExactSource'] and r['propEvidence']==old['propEvidence'] and r['nativeGeometrySHA']==old['nativeGeometrySHA'] and r['propsSnapshotSHA']==old['propsSnapshotSHA']
def masks(k):
 ow=np.frombuffer((out/(k+'-owners.bin')).read_bytes(),dtype='<u2').reshape(360,640);em=np.frombuffer((out/(k+'-emitters.bin')).read_bytes(),dtype='uint8').reshape(360,640);ho=np.frombuffer((out/(k+'-housing.bin')).read_bytes(),dtype='uint8').reshape(360,640)
 assert ow.max()<=len(r['ownerLabels'])and em.max()<=12 and ho.max()<=12 and not ((em>0)&(ho>0)).any()and np.all(ow[(em>0)|(ho>0)]>0)
 return ow,em,ho
a,em,ho=masks('B');target=em>0;housing=ho>0
assert {k:H(out/('B-'+k+'.bin'))for k in ('owners','emitters','housing')}==p['sourceRayMasksSHA'] and r['ownerLabels']==old['ownerLabels'] and r['fixtureLabels']==old['fixtureLabels']
assert r['candidateEvidence']==old['candidateEvidence'] and r['actualEnergyWitness']==old['actualEnergyWitness'] and r['independentCandidateChecks']==old['independentCandidateChecks']
assert r['ownerLabels'][diagnosis['ceilingOwnerLabel']-1]==diagnosis['ceilingOwnerName'] and np.all(a[28:62,271:368]==diagnosis['ceilingOwnerLabel'])
assert r['ownerLabels'][p['woodOwner']['label']-1]==p['woodOwner']['name'] and np.all(roi(a,p['woodROI'])==p['woodOwner']['label'])
assert int(target.sum())>=TH['directEmitterMinPixels'] and len(set(em[target]))>=TH['directEmitterFixtureMin'] and int(housing.sum())>=TH['housingMinPixels'] and all(not roi(target|housing,b).any()for b in list(FLAT.values())+list(EDGE.values())+[GLASS,p['woodROI']])
if mode=='maskB':
 save(out/'B-mask-gate.json',{'terminal':'PASS_H1_S64_SOURCE_B16_EXACT','sourceMasksSHA':p['sourceRayMasksSHA'],'nativeSourceAndEnergyExact':True,'woodOwner':p['woodOwner'],'onlySampling64':True});sys.exit()
assert mode=='final' and load(out/'B-mask-gate.json')['terminal']=='PASS_H1_S64_SOURCE_B16_EXACT' and r['terminal']=='H1_S64_ACTUAL_SINGLE_B_COMPARE_PENDING' and r['originalOFFRestorationExact']
assert len(r['arms'])==1;z=r['arms'][0];assert z['arm']=='B' and z['nativeDigest']==p['H1B16']['nativeDigest'] and z['pngSHA']==H(out/'B.png') and z['linearEXRSHA']==H(out/'B.exr') and z['masksSHA']==p['sourceRayMasksSHA']
A=image(PREV/'A0.png');B=image(out/'B.png');LA=exr(PREV/'A0.exr');LB=exr(out/'B.exr');B16=image(H1/'B.png');L16=exr(H1/'B.exr');l16=luma(B16);physicalLinear=luma(L16);la,lb=luma(A),luma(B);ella,ellb=luma(LA),luma(LB)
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
variance={};varianceGates={}
for k,box in FLAT.items():
 x,y=stats(roi(physicalLinear,box)),stats(roi(ellb,box));xx,yy=flat(roi(l16,box)),flat(roi(lb,box));assert x==h1['newPhysicalBaselineVarianceMetrics'][k]['H1B']
 mr=y['mean']/x['mean'];cv=y['cv']/x['cv'];tail=y['top1pctEnergyFraction']/x['top1pctEnergyFraction'];delta=yy['mean']-xx['mean'];mad=yy['mad']/xx['mad']
 variance[k]={'B16Linear':x,'B64Linear':y,'B16Encoded':xx,'B64Encoded':yy,'linearMeanRatio':mr,'spatialCVRatio':cv,'top1pctEnergyFractionRatio':tail,'meanDeltaDN':delta,'highPassMADRatio':mad}
 varianceGates[k+'LinearMean']=VG['roomLinearMeanRatioMin']<=mr<=VG['roomLinearMeanRatioMax']
 varianceGates[k+'CV']=cv<=VG['roomSpatialCVRatioMax'];varianceGates[k+'Tail']=tail<=VG['roomTop1pctEnergyFractionRatioMax'];varianceGates[k+'MeanDN']=abs(delta)<=VG['roomMeanAbsMaxDN'];varianceGates[k+'Clip']=yy['fractionAbove250']<VG['roomClipMax'];varianceGates[k+'MAD']=mad<=VG['roomHighPassMADRatioMax']
for k,box in EDGE.items():
 x,g=edge(l16,box);y,h=edge(lb,box);variance[k]={'signedRatio':h/g,'shiftPx':y-x};varianceGates[k]=h/g>=VG['edgeRatioMin'] and abs(y-x)<=VG['edgeShiftMaxPx']
er=float(np.median(ellb[target])/np.median(physicalLinear[target]));variance['emitterLinearMedianRatio']=er;varianceGates['emitterRadiance']=VG['emitterLinearMedianRatioMin']<=er<=VG['emitterLinearMedianRatioMax']
variance['glassMeanDeltaDN']=float(roi(lb,GLASS).mean()-roi(l16,GLASS).mean());varianceGates['glass']=abs(variance['glassMeanDeltaDN'])<=VG['glassMeanAbsMaxDN'];varianceGates['housingClip']=metrics['housingClipFraction']<VG['housingClipMax']
wood=p['woodROI'];x,y=flat(roi(l16,wood)),flat(roi(lb,wood));ratio=float(roi(ellb,wood).mean()/roi(physicalLinear,wood).mean());delta=y['mean']-x['mean']
def gradients(v):return {'horizontalAbsMean':float(abs(np.diff(v,axis=1)).mean()),'verticalAbsMean':float(abs(np.diff(v,axis=0)).mean())}
variance['wood']={'sourceOwner':p['woodOwner'],'B16':x,'B64':y,'meanDeltaDN':delta,'linearMeanRatio':ratio,'B16Gradients':gradients(roi(l16,wood)),'B64Gradients':gradients(roi(lb,wood)),'textureScope':'descriptive spatial gradients, not isolated grain or material realism proof'}
varianceGates['woodMean']=abs(delta)<=VG['woodMeanAbsMaxDN'];varianceGates['woodLinear']=VG['woodLinearMeanRatioMin']<=ratio<=VG['woodLinearMeanRatioMax'];varianceGates['woodClip']=y['fractionAbove250']<VG['woodClipMax']
passed=all(gates.values()) and all(varianceGates.values())
result={'terminal':'PASS_H1_S64_LOCAL_VISUAL_REVIEW_REQUIRED'if passed else'HOLD_H1_S64_STRICT_GATES','oldAnalyticOpticalGates':gates,'oldAnalyticOpticalMetrics':metrics,'B16ControlsGates':varianceGates,'B16ControlMetrics':variance,'allSourceRayMasksByte0':True,'originalOFFRestorationExact':True,'scope':'single B64 raw capture versus pinned prior H1 B16 and analytic A0; only samples changed, spatial noise proxies not temporal variance. Previous H1 HOLD unchanged, no adoption or AAA.'}
save(out/'comparison.json',result);print(json.dumps(result,indent=2));sys.exit(0 if passed else 2)
