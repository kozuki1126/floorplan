"""Independent MESH-L5 source-ray, native EXR, rendered room comparison; no render."""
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
assert H(P/'prereg.json')=='26cb9204fae89814795a0ec74273d85dd771faef310bd44c3cbd578df177e47b'
p=load(P/'prereg.json');TH=p['originalThresholds'];FLAT=p['flatROIs'];EDGE=p['edgeROIs'];GLASS=p['glassROI'];VG=p['varianceGates'];diagnosis=load(Path('/tmp/mugi-diffuser-meshlight-L2-prereg/diagnosis.json'))
assert H(PREV/'receipt.json')==p['L3ReceiptSHA'] and H(PREV/'comparison.json')==p['L3ComparisonSHA']
assert load(PREV/'comparison.json')['terminal']=='HOLD_MESH_L3_STRICT_GATES'
for k,ref in [('B',p['L3PhysicalBaseline']),('A0',p['AnalyticOpticalReference'])]:
 assert H(PREV/(k+'.png'))==ref['pngSHA'] and H(PREV/(k+'.exr'))==ref['exrSHA']
assert diagnosis['sourceMasksSHA']==p['sourceRayMasksSHA']
mode=sys.argv[1];out=Path(sys.argv[2]);r=load(out/'receipt.json')
assert r['preregSHA']==H(P/'prereg.json') and r['historicalImageSHA']==p['L3PhysicalBaseline']['pngSHA'] and r['historicalReceiptSHA']==p['L3ReceiptSHA'] and r['sourceGLBSHA']=='b3ff51d1d05c8f04f1559daf1c99e697373e34ef67d6ab5007385090fbcf72b6' and r['sourceFingerprint']=='334eef9d01141e7f80a90db5386f2df4ecff6656d9126fa4290a80fb486bb7e5'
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
 result={'terminal':'PASS_MESH_L5_SOURCE_MASK_FIXED'if all(gates.values())else'HOLD_MESH_L5_SOURCE_MASK','gates':gates,'targetEmitterPixels':n,'housingPixels':h,'visibleEmitterFixtureCounts':counts,'pureCeilingOwnerMargin':True,'oldMixedCeilingDiagnosticOverlap':diagnosis['oldROIOverlap']['ceiling'],'masksSHA':{k:H(out/('A0-'+k+'.bin'))for k in('owners','emitters','housing')}}
 save(out/'A0-mask-gate.json',result);print(json.dumps(result));sys.exit(0 if all(gates.values())else 2)
gm=load(out/'A0-mask-gate.json');assert gm['terminal']=='PASS_MESH_L5_SOURCE_MASK_FIXED'and gm['masksSHA']=={k:H(out/('A0-'+k+'.bin'))for k in('owners','emitters','housing')}
if mode=='RGB0':
 x=r['arms'][0];assert x['pngSHA']==H(out/'A0.png')and x['linearEXRSHA']==H(out/'A0.exr');d=np.abs(image(out/'A0.png').astype(int)-image(PREV/'B.png').astype(int));n=int(np.any(d>0,2).sum());L=exr(out/'A0.exr');ref=exr(PREV/'B.exr');linear0=bool(np.array_equal(L,ref))
 save(out/'A0-RGB-gate.json',{'terminal':'PASS_MESH_L5_HISTORICAL_RGB0_NATIVE_EXR'if n==0 and linear0 else'HOLD_MESH_L5_RGB_OR_LINEAR_MISMATCH','changedPixels':n,'maxDN':int(d.max()),'A0SHA':H(out/'A0.png'),'linearDecodedExact':linear0,'linearRange':[float(L.min()),float(L.max())]});sys.exit(0 if n==0 and linear0 else 2)
g0=load(out/'A0-RGB-gate.json');assert g0['terminal']=='PASS_MESH_L5_HISTORICAL_RGB0_NATIVE_EXR'and g0['A0SHA']==H(out/'A0.png')
b,bem,bho=masks('B');assert np.array_equal(a,b)and np.array_equal(em,bem)and np.array_equal(ho,bho)
if mode=='maskB':
 e=r['candidateEvidence'];assert e['noDoubleCount'] and e['samePhysicalRadiance']==114.77731060085006 and e['originalOFFMaterialRestoredInB'] and e['presentationAliasOnly'] and e['priorPotentialTotal']==2544 and e['newExplicitTotal']==1344 and len(e['sourceRows'])==12
 assert len({x['owner'] for x in e['sourceRows']})==12 and all(x['emittingCount']==112 and x['offCount']==100 and len(set(x['emittingFaces']))==112 and min(x['emittingFaces'])>=0 and max(x['emittingFaces'])<212 and abs(x['areaM2']-.0998381635)<1e-6 and x['normalThresholdMinimumMargin']>.0009 for x in e['sourceRows'])
 assert e['actualPrecisionProbeSHA']==p['priorL4HOLD']['probeSHA'] and e['legacyMarginHOLDCount']==6 and e['sameSelectedWorldSourceFaces'] and sum(x['legacyWorldFloatMarginDiagnostic']<=.0009 for x in e['sourceRows'])==6
 assert all(x['exactSourceTriangleBijection'] and x['rawOrientedSourceTriangleIds']==p['priorL4HOLD']['sourceRawFaceIds'] and abs(x['legacyWorldFloatAreaM2']-p['priorL4HOLD']['sourceRawAreaM2'])<1e-6 for x in e['sourceRows'])
 assert r['independentCandidateChecks']=={'aliasGraphExactL3MinusRedundantMask':True,'originalOFFMaterialGraphExact':True,'otherMaterialsExact':True,'physicalLightsExact':True,'changedMaterialLayouts':12,'shapeUVNormalExact':True}
 save(out/'B-mask-gate.json',{'terminal':'PASS_MESH_L5_B_SOURCE_MASK_BYTE0','masksSHA':{k:H(out/('B-'+k+'.bin'))for k in('owners','emitters','housing')},'noDoubleCount':True});sys.exit()
assert load(out/'B-mask-gate.json')['terminal']=='PASS_MESH_L5_B_SOURCE_MASK_BYTE0'
c,cem,cho=masks('A1');assert np.array_equal(a,c)and np.array_equal(em,cem)and np.array_equal(ho,cho)
if mode=='maskA1':save(out/'A1-mask-gate.json',{'terminal':'PASS_MESH_L5_A1_SOURCE_MASK_BYTE0','masksSHA':{k:H(out/('A1-'+k+'.bin'))for k in('owners','emitters','housing')}});sys.exit()
assert mode=='final'and r['terminal']=='MESH_L5_ACTUAL_THREE_ARMS_COMPARE_PENDING'
assert load(out/'A1-mask-gate.json')['terminal']=='PASS_MESH_L5_A1_SOURCE_MASK_BYTE0'
for x in r['arms']:
 k=x['arm'];assert x['pngSHA']==H(out/(k+'.png'))and x['linearEXRSHA']==H(out/(k+'.exr'))and x['masksSHA']=={v:H(out/(k+'-'+v+'.bin'))for v in('owners','emitters','housing')}
assert [x['arm']for x in r['arms']]==['A0','B','A1']and r['arms'][0]['nativeDigest']==r['arms'][2]['nativeDigest']==p['L3PhysicalBaseline']['nativeDigest']and r['arms'][1]['nativeDigest'] not in (r['sourceFingerprint'],p['L3PhysicalBaseline']['nativeDigest']) and r['originalOFFRestorationExact']
assert all(x['geometrySHA']==r['nativeGeometrySHA']and x['propSHA']==r['propsSnapshotSHA']for x in r['arms'])
A,B,C=map(image,[out/'A0.png',out/'B.png',out/'A1.png']);LA,LB,LC=map(exr,[out/'A0.exr',out/'B.exr',out/'A1.exr'])
assert np.array_equal(A,C)and np.array_equal(A,image(PREV/'B.png'))and np.array_equal(LA,LC) and np.array_equal(LA,exr(PREV/'B.exr'))
physicalLinear=luma(LA);A=image(PREV/'A0.png');LA=exr(PREV/'A0.exr');la,lb=luma(A),luma(B);ella,ellb=luma(LA),luma(LB)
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
 x,y=stats(roi(physicalLinear,box)),stats(roi(ellb,box));assert x==p['physicalBaselineHDRDistribution'][k]['L3B']
 mr=y['mean']/x['mean'];cv=y['cv']/x['cv'];tail=y['top1pctEnergyFraction']/x['top1pctEnergyFraction']
 variance[k]={'L3PhysicalB':x,'L4B':y,'linearMeanRatio':mr,'spatialCVRatio':cv,'top1pctEnergyFractionRatio':tail}
 varianceGates[k+'LinearMean']=VG['roomLinearMeanRatioVsPhysicalMin']<=mr<=VG['roomLinearMeanRatioVsPhysicalMax']
 varianceGates[k+'CV']=cv<=VG['eachRoomSpatialCVRatioMax']
 varianceGates[k+'Tail']=tail<=VG['eachRoomTop1pctEnergyFractionRatioMax']
er=float(np.median(ellb[target])/np.median(physicalLinear[target]));variance['emitterLinearMedianRatio']=er
varianceGates['emitterRadiance']=VG['emitterLinearMedianRatioMin']<=er<=VG['emitterLinearMedianRatioMax']
passed=all(gates.values()) and all(varianceGates.values())
result={'terminal':'PASS_MESH_L5_LOCAL_ONLY_VISUAL_REVIEW_REQUIRED'if passed else'HOLD_MESH_L5_STRICT_GATES','oldAnalyticOpticalGates':gates,'oldAnalyticOpticalMetrics':metrics,'newPhysicalBaselineVarianceGates':varianceGates,'newPhysicalBaselineVarianceMetrics':variance,'A0A1L3PhysicalHistoricalDecodedRGB0':True,'A0A1L3PhysicalHistoricalNativeLinearRGB0':True,'allSourceRayMasksByte0':True,'originalOFFRestorationExact':True,'scope':'single-seed spatial CV/tail proxies, not temporal variance. No measured lux, physical installation certification, or AAA claim.'}
save(out/'comparison.json',result);print(json.dumps(result,indent=2));sys.exit(0 if passed else 2)
