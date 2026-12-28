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
assert H(P/'render-prereg.json')=='f27c8e332e8f5d2f9ab3d9dc5d66f0f881d726b3fd46dfb96a01e98604bf8ce2'
p=load(P/'render-prereg.json');TH=p['oldAnalyticOpticalThresholds'];FLAT=p['flatROIs'];EDGE=p['edgeROIs'];GLASS=p['glassROI'];VG=p['fixedLocalGates'];diagnosis=load(Path('/tmp/mugi-diffuser-meshlight-L2-prereg/diagnosis.json'));H1=Path('/tmp/mugi-diffuser-hybrid-H1-actual');S64=Path('/tmp/mugi-diffuser-hybrid-H1-S64-actual');A64=Path('/tmp/mugi-diffuser-hybrid-H1-A64-match-actual');PROBE=Path('/tmp/mugi-production-glass-COVER1-V2-probe-actual/probe.json')
assert H(PROBE)==p['actualProbeSHA'];probe=load(PROBE);assert probe['terminal']=='PASS_COVER1_V2_ACTUAL_SOCKET_CONTINUOUS_PANE_RAYS_ONLY'and all(probe['gates'].values())
assert H(H1/'receipt.json')==p['H1ActualReceiptSHA'] and H(H1/'comparison.json')==p['H1ActualComparisonSHA'] and H(S64/'receipt.json')==p['H1B64ReceiptSHA'] and H(S64/'comparison.json')==p['H1B64ComparisonSHA'] and H(A64/'receipt.json')==p['analyticA64ReceiptSHA'] and H(A64/'comparison.json')==p['analyticA64ComparisonSHA']
assert load(H1/'comparison.json')['terminal']=='HOLD_HYBRID_H1_STRICT_GATES' and load(S64/'comparison.json')['terminal']=='HOLD_H1_S64_STRICT_GATES' and load(A64/'comparison.json')['terminal']=='HOLD_H1_MATCH_A64_STRICT_OPTICAL_GATES'
assert H(S64/'B.png')==p['H1B64']['pngSHA'] and H(S64/'B.exr')==p['H1B64']['exrSHA'] and H(A64/'A.png')==p['analyticA64PNG'] and H(A64/'A.exr')==p['analyticA64EXR']
mode=sys.argv[1];out=Path(sys.argv[2]);r=load(out/'receipt.json');old=load(S64/'receipt.json')
assert r['preregSHA']==H(P/'render-prereg.json') and r['historicalImageSHA']==p['H1B64']['pngSHA'] and r['historicalReceiptSHA']==p['H1B64ReceiptSHA'] and r['sourceGLBSHA']==p['sourceGLBSHA'] and r['sourceFingerprint']==old['sourceFingerprint']
assert r['config']==p['config']==old['config'] and r['samples']==64 and r['historicalB64ExactSource'] and r['propEvidence']==old['propEvidence'] and r['nativeGeometrySHA']==old['nativeGeometrySHA'] and r['propsSnapshotSHA']==old['propsSnapshotSHA']
assert r['candidateEvidence']==old['candidateEvidence'] and r['actualEnergyWitness']==old['actualEnergyWitness'] and r['independentCandidateChecks']==old['independentCandidateChecks']
def masks(k):
 ow=np.frombuffer((out/(k+'-owners.bin')).read_bytes(),dtype='<u2').reshape(360,640);em=np.frombuffer((out/(k+'-emitters.bin')).read_bytes(),dtype='uint8').reshape(360,640);ho=np.frombuffer((out/(k+'-housing.bin')).read_bytes(),dtype='uint8').reshape(360,640)
 assert ow.max()<=len(r['ownerLabels'])and em.max()<=12 and ho.max()<=12 and not ((em>0)&(ho>0)).any()and np.all(ow[(em>0)|(ho>0)]>0)
 return ow,em,ho
a,em,ho=masks('A0');target=em>0;housing=ho>0;pane=a==p['actualOwnerLabel'];pure=p['pureGlassROI']
assert {k:H(out/('A0-'+k+'.bin'))for k in ('owners','emitters','housing')}==p['sourceMasksSHA'] and r['ownerLabels']==old['ownerLabels'] and r['fixtureLabels']==old['fixtureLabels']
assert r['ownerLabels'][p['actualOwnerLabel']-1]==p['actualOwnerName'] and int(pane.sum())==p['allSourceFirstHitPixels'] and np.all(roi(pane,pure)) and int(roi(pane,pure).sum())==p['pureGlassPixels']
assert int(target.sum())>=TH['directEmitterMinPixels'] and len(set(em[target]))>=TH['directEmitterFixtureMin'] and int(housing.sum())>=TH['housingMinPixels'] and all(not roi(target|housing,b).any()for b in list(FLAT.values())+list(EDGE.values())+[GLASS,pure])
if mode=='maskA0':
 save(out/'A0-mask-gate.json',{'terminal':'PASS_COVER1_V2_SOURCE_MASK_EXACT','sourceMasksSHA':p['sourceMasksSHA'],'nativeH1B64SourceEnergyExact':True,'panePixels':int(pane.sum()),'pureGlassPixels':p['pureGlassPixels']});sys.exit()
assert load(out/'A0-mask-gate.json')['terminal']=='PASS_COVER1_V2_SOURCE_MASK_EXACT'
if mode=='RGB0':
 z=r['arms'][0];assert z['arm']=='A0' and z['nativeDigest']==p['H1B64']['nativeDigest'] and z['pngSHA']==H(out/'A0.png') and z['linearEXRSHA']==H(out/'A0.exr')
 rgb=bool(np.array_equal(image(out/'A0.png'),image(S64/'B.png')));lin=bool(np.array_equal(exr(out/'A0.exr'),exr(S64/'B.exr')))
 save(out/'A0-RGB-gate.json',{'terminal':'PASS_COVER1_V2_H1_B64_RGB0_LINEAR0'if rgb and lin else'HOLD_COVER1_V2_H1_B64_MISMATCH','rgbExact':rgb,'linearExact':lin});sys.exit(0 if rgb and lin else 2)
assert load(out/'A0-RGB-gate.json')['terminal']=='PASS_COVER1_V2_H1_B64_RGB0_LINEAR0'
b,bem,bho=masks('B');assert np.array_equal(a,b)and np.array_equal(em,bem)and np.array_equal(ho,bho)
if mode=='maskB':
 e=r['coverEvidence'];w=r['independentAlphaOnlyCheck']
 assert e['material']==p['actualTargetImportedMaterial'] and e['object']==p['actualOwnerName'] and e['owner']==p['owner'] and e['alphaBefore']==p['actualSocket']['alpha'] and e['alphaAfter']==1. and e['transmissionUnchanged']==p['actualSocket']['transmission'] and e['roughnessUnchanged']==p['actualSocket']['roughness'] and e['iorUnchanged']==p['actualSocket']['ior']
 assert all(e[k]for k in ('nodesLinksExceptAlphaExact','otherMaterialsExact','geometryUVNormalExact','lightsExact','nativeSourceGLBUnchanged'))
 assert w=={'targetMaterial':p['actualTargetImportedMaterial'],'targetOwner':p['owner'],'changedSocket':'Alpha','alphaBefore':p['actualSocket']['alpha'],'alphaAfter':1.,'allOtherMaterialsExact':True,'allOtherNodesSocketValuesLinksExact':True,'sourceGeometryAndUVNormalExact':True,'lightsEnergyExact':True}
 save(out/'B-mask-gate.json',{'terminal':'PASS_COVER1_V2_ALPHA_ONLY_SOURCE_MASK_EXACT','sourceMasksSHA':p['sourceMasksSHA']});sys.exit()
assert load(out/'B-mask-gate.json')['terminal']=='PASS_COVER1_V2_ALPHA_ONLY_SOURCE_MASK_EXACT'
c,cem,cho=masks('A1');assert np.array_equal(a,c)and np.array_equal(em,cem)and np.array_equal(ho,cho)
if mode=='maskA1':
 save(out/'A1-mask-gate.json',{'terminal':'PASS_COVER1_V2_A1_MASK_EXACT','sourceMasksSHA':p['sourceMasksSHA']});sys.exit()
assert mode=='final' and r['terminal']=='COVER1_V2_ACTUAL_THREE_ARMS_COMPARE_PENDING' and r['originalOFFRestorationExact'] and load(out/'A1-mask-gate.json')['terminal']=='PASS_COVER1_V2_A1_MASK_EXACT'
assert [z['arm']for z in r['arms']]==['A0','B','A1'] and r['arms'][0]['nativeDigest']==r['arms'][2]['nativeDigest']==p['H1B64']['nativeDigest'] and r['arms'][1]['nativeDigest']!=p['H1B64']['nativeDigest']
for z in r['arms']:
 k=z['arm'];assert z['pngSHA']==H(out/(k+'.png'))and z['linearEXRSHA']==H(out/(k+'.exr'))and z['masksSHA']==p['sourceMasksSHA']
A0,B,A1=map(image,[out/'A0.png',out/'B.png',out/'A1.png']);L0,LB,L1=map(exr,[out/'A0.exr',out/'B.exr',out/'A1.exr']);assert np.array_equal(A0,A1)and np.array_equal(A0,image(S64/'B.png'))and np.array_equal(L0,L1)and np.array_equal(L0,exr(S64/'B.exr'))
A=image(A64/'A.png');LA=exr(A64/'A.exr');la,lb=luma(A),luma(B);ella,ellb=luma(LA),luma(LB);l0=luma(A0);ell0=luma(L0)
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
local={};lg={}
for k,box in FLAT.items():
 x,y=flat(roi(l0,box)),flat(roi(lb,box));ratio=float(roi(ellb,box).mean()/roi(ell0,box).mean());delta=y['mean']-x['mean'];mad=y['mad']/x['mad'];local[k]={'meanDeltaDN':delta,'linearMeanRatio':ratio,'highPassMADRatio':mad,'clipFraction':y['fractionAbove250']}
 lg[k]=abs(delta)<=VG['nonTargetRoomMeanAbsMaxDN'] and VG['nonTargetRoomLinearMeanRatioMin']<=ratio<=VG['nonTargetRoomLinearMeanRatioMax'] and mad<=VG['nonTargetRoomMADRatioMax'] and y['fractionAbove250']<VG['nonTargetRoomClipMax']
for k,box in EDGE.items():
 x,g=edge(l0,box);y,h=edge(lb,box);local[k]={'signedRatio':h/g,'shiftPx':y-x};lg[k]=h/g>=VG['edgeRatioMin'] and abs(y-x)<=VG['edgeShiftMaxPx']
er=float(np.median(ellb[target])/np.median(ell0[target]));local['emitterLinearMedianRatio']=er;lg['emitterRadiance']=VG['emitterMedianLinearRatioMin']<=er<=VG['emitterMedianLinearRatioMax'];lg['housingClip']=metrics['housingClipFraction']<VG['housingClipMax']
x,y=roi(l0,pure),roi(lb,pure);L=roi(ellb,pure);delta=float(np.mean(abs(y-x)));clip=float((y>250).mean());local['pureGlass']={'meanAbsoluteChangeDN':delta,'meanSignedDeltaDN':float(y.mean()-x.mean()),'clipFraction':clip,'linearRange':[float(L.min()),float(L.max())],'A0':flat(x),'B':flat(y)}
lg['pureGlassChanged']=delta>=VG['targetPureROIMeanAbsChangeMinDN'];lg['pureGlassClip']=clip<VG['targetPureROIClipMax'];lg['pureGlassFiniteNonnegative']=bool(np.isfinite(L).all() and (L>=0).all())
# Geometric background role partitions only, not actual refracted-path labels. Preserve 5,250 probe rays and descriptive changes.
groups={}
for xx,yy,name,owner,dist in probe['backgroundRayRows']:groups.setdefault((name,str(owner)),[]).append((xx,yy))
assert sum(len(v)for v in groups.values())==p['pureGlassPixels']
local['backgroundStraightRayRolesUnscored']=[{'name':k[0],'owner':k[1],'pixels':len(v),'meanDNChange':float(np.mean([lb[y,x]-l0[y,x]for x,y in v])),'meanAbsDNChange':float(np.mean([abs(lb[y,x]-l0[y,x])for x,y in v]))}for k,v in sorted(groups.items())]
lp=all(lg.values());op=all(gates.values());result={'terminal':'PASS_COVER1_V2_LOCAL_AND_MATCHED_OPTICAL_VISUAL_REVIEW_REQUIRED'if lp and op else'HOLD_COVER1_V2_STRICT_GATES','localCoverageGates':lg,'localMetrics':local,'matched64OriginalOpticalGates':gates,'matched64OriginalOpticalMetrics':metrics,'A0A1HistoricalH1B64DecodedRGB0Linear0':True,'allSourceRayMasksByte0':True,'originalOFFRestorationExact':True,'scope':'one coverage scalar, continuous fictional pane; manual transmitted background/reflection optical review still required; no source product/physical installation/AAA claim, prior HOLD remains.'}
save(out/'comparison.json',result);print(json.dumps(result,indent=2));sys.exit(0 if lp and op else 2)
