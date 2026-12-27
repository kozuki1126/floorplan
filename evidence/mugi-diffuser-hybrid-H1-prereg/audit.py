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
assert H(P/'prereg.json')=='f4068cfce6d72f175919196783dc63b2c34601914bb7355ee5690558b89d253e'
p=load(P/'prereg.json');TH=p['oldAnalyticOpticalThresholds'];FLAT=p['flatROIs'];EDGE=p['edgeROIs'];GLASS=p['glassROI'];VG=p['newPhysicalComparatorThresholds'];diagnosis=load(Path('/tmp/mugi-diffuser-meshlight-L2-prereg/diagnosis.json'));L5=Path('/tmp/mugi-diffuser-meshlight-L5-actual')
assert H(PREV/'receipt.json')=='896a11025ae98c43e1cfbe6380b405b910d0b5b665d9d974407f5576d7999dfc' and H(PREV/'comparison.json')=='e93d20111d5a9a3ddf7be6306aa2916f33b3db96edc4ca8b4faa4573b72e292b'
assert H(L5/'receipt.json')==p['L5ActualReceiptSHA'] and H(L5/'comparison.json')==p['L5ActualComparisonSHA'];l5=load(L5/'comparison.json');assert l5['terminal']=='HOLD_MESH_L5_STRICT_GATES'
for path,ref in [(L5/'B',p['L5ActualB']),(PREV/'A0',p['historicalAnalyticA0'])]:
 assert H(path.with_suffix('.png'))==ref['pngSHA'] and H(path.with_suffix('.exr'))==ref['exrSHA']
assert diagnosis['sourceMasksSHA']==p['sourceRayMasksSHA']
mode=sys.argv[1];out=Path(sys.argv[2]);r=load(out/'receipt.json')
assert r['preregSHA']==H(P/'prereg.json') and r['historicalImageSHA']==p['historicalAnalyticA0']['pngSHA'] and r['historicalReceiptSHA']==p['L5ActualReceiptSHA'] and r['sourceGLBSHA']==p['sourceGLBSHA'] and r['sourceFingerprint']==p['historicalAnalyticA0']['nativeDigest']
assert r['propEvidence']['objects']==48 and len(r['priorRig'])==15 and len(r['fixtureLabels'])==12
def masks(k):
 ow=np.frombuffer((out/(k+'-owners.bin')).read_bytes(),dtype='<u2').reshape(360,640);em=np.frombuffer((out/(k+'-emitters.bin')).read_bytes(),dtype='uint8').reshape(360,640);ho=np.frombuffer((out/(k+'-housing.bin')).read_bytes(),dtype='uint8').reshape(360,640)
 assert ow.max()<=len(r['ownerLabels'])and em.max()<=12 and ho.max()<=12 and not ((em>0)&(ho>0)).any()and np.all(ow[(em>0)|(ho>0)]>0)
 return ow,em,ho
a,em,ho=masks('A0');target=em>0;housing=ho>0
if mode=='maskA0':
 n=int(target.sum());h=int(housing.sum());counts={k:int((em==i+1).sum())for i,k in enumerate(r['fixtureLabels'])if (em==i+1).any()}
 assert {k:H(out/('A0-'+k+'.bin'))for k in ('owners','emitters','housing')}==diagnosis['sourceMasksSHA']
 assert r['ownerLabels'][diagnosis['ceilingOwnerLabel']-1]==diagnosis['ceilingOwnerName'] and np.all(a[28:62,271:368]==diagnosis['ceilingOwnerLabel'])
 gates={'emitterPixels':n>=TH['directEmitterMinPixels'],'visibleFixtureCount':len(counts)>=TH['directEmitterFixtureMin'],'housingPixels':h>=TH['housingMinPixels'],'roomROINoEmitter':all(not roi(target|housing,b).any()for b in list(FLAT.values())+list(EDGE.values())+[GLASS])}
 result={'terminal':'PASS_HYBRID_H1_SOURCE_MASK_FIXED'if all(gates.values())else'HOLD_HYBRID_H1_SOURCE_MASK','gates':gates,'targetEmitterPixels':n,'housingPixels':h,'visibleEmitterFixtureCounts':counts,'pureCeilingOwnerMargin':True,'oldMixedCeilingDiagnosticOverlap':diagnosis['oldROIOverlap']['ceiling'],'masksSHA':{k:H(out/('A0-'+k+'.bin'))for k in('owners','emitters','housing')}}
 save(out/'A0-mask-gate.json',result);print(json.dumps(result));sys.exit(0 if all(gates.values())else 2)
gm=load(out/'A0-mask-gate.json');assert gm['terminal']=='PASS_HYBRID_H1_SOURCE_MASK_FIXED'and gm['masksSHA']=={k:H(out/('A0-'+k+'.bin'))for k in('owners','emitters','housing')}
if mode=='RGB0':
 x=r['arms'][0];assert x['pngSHA']==H(out/'A0.png')and x['linearEXRSHA']==H(out/'A0.exr');d=np.abs(image(out/'A0.png').astype(int)-image(PREV/'A0.png').astype(int));n=int(np.any(d>0,2).sum());L=exr(out/'A0.exr');ref=exr(PREV/'A0.exr');linear0=bool(np.array_equal(L,ref))
 save(out/'A0-RGB-gate.json',{'terminal':'PASS_HYBRID_H1_HISTORICAL_RGB0_NATIVE_EXR'if n==0 and linear0 else'HOLD_HYBRID_H1_RGB_OR_LINEAR_MISMATCH','changedPixels':n,'maxDN':int(d.max()),'A0SHA':H(out/'A0.png'),'linearDecodedExact':linear0,'linearRange':[float(L.min()),float(L.max())]});sys.exit(0 if n==0 and linear0 else 2)
g0=load(out/'A0-RGB-gate.json');assert g0['terminal']=='PASS_HYBRID_H1_HISTORICAL_RGB0_NATIVE_EXR'and g0['A0SHA']==H(out/'A0.png')
b,bem,bho=masks('B');assert np.array_equal(a,b)and np.array_equal(em,bem)and np.array_equal(ho,bho)
if mode=='maskB':
 e=r['candidateEvidence'];f=e['sourceFaceEvidence'];b=p['fixedBudget']
 assert e['nativeOFFSourceExact'] and e['sameGeometry'] and e['noDuplicateFullEnergy'] and e['bothPhysicalTransport'] and not e['cameraOnly'] and e['otherLightsExact'] and e['materialOnlyRadianceChanged']
 assert e['nominalMeshFlux']==3.6 and e['nominalProxyFlux']==32.4 and e['totalNominalBudget']==432. and e['nominalMeshFlux']+e['nominalProxyFlux']==36.
 assert f==load(L5/'receipt.json')['candidateEvidence'] and f['sameSelectedWorldSourceFaces'] and f['L4EmitterTrianglesPerFixture']==112 and f['L4OffTrianglesPerFixture']==100
 import math
 w=r['actualEnergyWitness'];assert w['proxyCount']==12 and w['proxyEnergies']==[b['storedFloat32ProxyEnergy']]*12 and w['storedMeshRadiance']==b['storedFloat32MeshRadiance'] and w['sourceAreaM2']==b['sourceDownwardAreaM2']
 actual=w['storedMeshRadiance']*math.pi*w['sourceAreaM2']+w['proxyEnergies'][0]
 assert actual==e['representedPerFixtureBudget'] and abs(actual-36.)<=b['actualRepresentedPerFixtureBudgetToleranceW']
 assert r['independentCandidateChecks']=={'aliasGraphExactL5ButRadiance':True,'originalOFFMaterialGraphExact':True,'otherMaterialsExact':True,'proxyPowerOnlyChanged':True,'changedMaterialLayouts':12,'shapeUVNormalExact':True,'priorL5SourceFaceEvidenceExact':True}
 save(out/'B-mask-gate.json',{'terminal':'PASS_HYBRID_H1_B_SOURCE_MASK_BYTE0','masksSHA':{k:H(out/('B-'+k+'.bin'))for k in('owners','emitters','housing')},'noDoubleCount':True});sys.exit()
assert load(out/'B-mask-gate.json')['terminal']=='PASS_HYBRID_H1_B_SOURCE_MASK_BYTE0'
c,cem,cho=masks('A1');assert np.array_equal(a,c)and np.array_equal(em,cem)and np.array_equal(ho,cho)
if mode=='maskA1':save(out/'A1-mask-gate.json',{'terminal':'PASS_HYBRID_H1_A1_SOURCE_MASK_BYTE0','masksSHA':{k:H(out/('A1-'+k+'.bin'))for k in('owners','emitters','housing')}});sys.exit()
assert mode=='final'and r['terminal']=='HYBRID_H1_ACTUAL_THREE_ARMS_COMPARE_PENDING'
assert load(out/'A1-mask-gate.json')['terminal']=='PASS_HYBRID_H1_A1_SOURCE_MASK_BYTE0'
for x in r['arms']:
 k=x['arm'];assert x['pngSHA']==H(out/(k+'.png'))and x['linearEXRSHA']==H(out/(k+'.exr'))and x['masksSHA']=={v:H(out/(k+'-'+v+'.bin'))for v in('owners','emitters','housing')}
assert [x['arm']for x in r['arms']]==['A0','B','A1']and r['arms'][0]['nativeDigest']==r['arms'][2]['nativeDigest']==p['historicalAnalyticA0']['nativeDigest']and r['arms'][1]['nativeDigest'] not in (r['sourceFingerprint'],p['L5ActualB']['nativeDigest']) and r['originalOFFRestorationExact']
assert all(x['geometrySHA']==r['nativeGeometrySHA']and x['propSHA']==r['propsSnapshotSHA']for x in r['arms'])
A,B,C=map(image,[out/'A0.png',out/'B.png',out/'A1.png']);LA,LB,LC=map(exr,[out/'A0.exr',out/'B.exr',out/'A1.exr'])
assert np.array_equal(A,C)and np.array_equal(A,image(PREV/'A0.png'))and np.array_equal(LA,LC) and np.array_equal(LA,exr(PREV/'A0.exr'))
physicalLinear=luma(exr(L5/'B.exr'));la,lb=luma(A),luma(B);ella,ellb=luma(LA),luma(LB)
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
 x,y=stats(roi(physicalLinear,box)),stats(roi(ellb,box));assert x==l5['newPhysicalBaselineVarianceMetrics'][k]['L4B']
 mr=y['mean']/x['mean'];cv=y['cv']/x['cv'];tail=y['top1pctEnergyFraction']/x['top1pctEnergyFraction']
 variance[k]={'L5PhysicalB':x,'H1B':y,'linearMeanRatio':mr,'spatialCVRatio':cv,'top1pctEnergyFractionRatio':tail}
 varianceGates[k+'LinearMean']=VG['roomLinearMeanRatioVsL5Min']<=mr<=VG['roomLinearMeanRatioVsL5Max']
 varianceGates[k+'CV']=cv<=VG['eachRoomCVRatioVsL5Max']
 varianceGates[k+'Tail']=tail<=VG['eachRoomTailRatioVsL5Max']
er=float(np.median(ellb[target])/np.median(physicalLinear[target]));variance['emitterLinearMedianRatio']=er
varianceGates['emitterRadiance']=VG['directEmitterLinearMedianRatioVsL5Min']<=er<=VG['directEmitterLinearMedianRatioVsL5Max']
passed=all(gates.values()) and all(varianceGates.values())
result={'terminal':'PASS_HYBRID_H1_LOCAL_ONLY_VISUAL_REVIEW_REQUIRED'if passed else'HOLD_HYBRID_H1_STRICT_GATES','oldAnalyticOpticalGates':gates,'oldAnalyticOpticalMetrics':metrics,'newPhysicalBaselineVarianceGates':varianceGates,'newPhysicalBaselineVarianceMetrics':variance,'A0A1AnalyticHistoricalDecodedRGB0':True,'A0A1AnalyticHistoricalNativeLinearRGB0':True,'allSourceRayMasksByte0':True,'originalOFFRestorationExact':True,'scope':'single fixed 10% physical mesh /90% analytic proxy illustrative budget; spatial CV/tail proxies, not temporal variance; no measured lux or AAA claim.'}
save(out/'comparison.json',result);print(json.dumps(result,indent=2));sys.exit(0 if passed else 2)
