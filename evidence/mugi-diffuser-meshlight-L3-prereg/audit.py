"""Independent MESH-L1 source-ray, native EXR, rendered room comparison; no render."""
import sys,json,hashlib
from pathlib import Path
import numpy as np
from PIL import Image
H=lambda p:hashlib.sha256(Path(p).read_bytes()).hexdigest()
P=Path(__file__).resolve().parent;OLD=Path('/tmp/mugi-shelf-dressing-HD-actual-NEW/B.png')
assert H(OLD)=='ec930c2fd43e3169079c522198a51bb7e31d2f9ab63c0deb3048c2d1b5f7eb52'
E=Path('/tmp/mugi-HD-RR3-prereg/compare.py');assert H(E)=='c1f0ac67343edbeb602507d06b113569a86438451dee9477596c91ae98d39917';sys.path.insert(0,str(E.parent))
from compare import exr,flat,roi,luma,image
def load(p):return json.loads(p.read_text())
def save(p,d):assert not p.exists();p.write_text(json.dumps(d,indent=2)+'\n')
p=load(P/'roi-prereg.json');TH=p['thresholds'];FLAT=p['flatROIs'];EDGE=p['edgeROIs'];GLASS=p['glassROI'];diagnosis=load(Path('/tmp/mugi-diffuser-meshlight-L2-prereg/diagnosis.json'))
assert p['actualProbeSHA']==H(Path('/tmp/mugi-diffuser-meshlight-L3-probe-actual.json')) and p['terminal']=='PREREG_MESH_L3_EFFECTIVE_OFF_SOCKET_NO_RENDER' and p['diagnosisSHA']==H(Path('/tmp/mugi-diffuser-meshlight-L2-prereg/diagnosis.json')) and FLAT['ceiling']==[273,30,366,60]
mode=sys.argv[1];out=Path(sys.argv[2]);r=load(out/'receipt.json')
assert r['preregSHA']==H(P/'roi-prereg.json')and r['historicalImageSHA']==H(OLD)and r['historicalReceiptSHA']==p['historicalReceiptSHA']and r['sourceGLBSHA']=='b3ff51d1d05c8f04f1559daf1c99e697373e34ef67d6ab5007385090fbcf72b6'and r['sourceFingerprint']=='334eef9d01141e7f80a90db5386f2df4ecff6656d9126fa4290a80fb486bb7e5'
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
 result={'terminal':'PASS_MESH_L3_SOURCE_MASK_FIXED'if all(gates.values())else'HOLD_MESH_L3_SOURCE_MASK','gates':gates,'targetEmitterPixels':n,'housingPixels':h,'visibleEmitterFixtureCounts':counts,'pureCeilingOwnerMargin':True,'oldMixedCeilingDiagnosticOverlap':diagnosis['oldROIOverlap']['ceiling'],'masksSHA':{k:H(out/('A0-'+k+'.bin'))for k in('owners','emitters','housing')}}
 save(out/'A0-mask-gate.json',result);print(json.dumps(result));sys.exit(0 if all(gates.values())else 2)
gm=load(out/'A0-mask-gate.json');assert gm['terminal']=='PASS_MESH_L3_SOURCE_MASK_FIXED'and gm['masksSHA']=={k:H(out/('A0-'+k+'.bin'))for k in('owners','emitters','housing')}
if mode=='RGB0':
 x=r['arms'][0];assert x['pngSHA']==H(out/'A0.png')and x['linearEXRSHA']==H(out/'A0.exr');d=np.abs(image(out/'A0.png').astype(int)-image(OLD).astype(int));n=int(np.any(d>0,2).sum());L=exr(out/'A0.exr')
 save(out/'A0-RGB-gate.json',{'terminal':'PASS_MESH_L3_HISTORICAL_RGB0_NATIVE_EXR'if n==0 else'HOLD_MESH_L3_RGB_MISMATCH','changedPixels':n,'maxDN':int(d.max()),'A0SHA':H(out/'A0.png'),'linearRange':[float(L.min()),float(L.max())]});sys.exit(0 if n==0 else 2)
g0=load(out/'A0-RGB-gate.json');assert g0['terminal']=='PASS_MESH_L3_HISTORICAL_RGB0_NATIVE_EXR'and g0['A0SHA']==H(out/'A0.png')
b,bem,bho=masks('B');assert np.array_equal(a,b)and np.array_equal(em,bem)and np.array_equal(ho,bho)
if mode=='maskB':
 e=r['candidateEvidence'];assert e['actualProbeSHA']==p['actualProbeSHA']and e['originalOffSocketColor']==[1.,1.,1.,1.]and e['originalOffSocketStrength']==0. and e['originalOffEffectiveRGB']==[0.,0.,0.]
 assert e['noDoubleCount']and e['oldProxyPowerAfter']==0 and e['nativeSourceGLBOffUnchanged']and e['nativeMaterialIdentity']=='Milky polycarbonate inactive diffuser'and len(e['sourceDiffuserStats'])==12 and all(x['emittingTriangles']==112 for x in e['sourceDiffuserStats'])
 save(out/'B-mask-gate.json',{'terminal':'PASS_MESH_L3_B_SOURCE_MASK_BYTE0','masksSHA':{k:H(out/('B-'+k+'.bin'))for k in('owners','emitters','housing')},'noDoubleCount':True});sys.exit()
assert load(out/'B-mask-gate.json')['terminal']=='PASS_MESH_L3_B_SOURCE_MASK_BYTE0'
c,cem,cho=masks('A1');assert np.array_equal(a,c)and np.array_equal(em,cem)and np.array_equal(ho,cho)
if mode=='maskA1':save(out/'A1-mask-gate.json',{'terminal':'PASS_MESH_L3_A1_SOURCE_MASK_BYTE0','masksSHA':{k:H(out/('A1-'+k+'.bin'))for k in('owners','emitters','housing')}});sys.exit()
assert mode=='final'and r['terminal']=='MESH_L3_ACTUAL_THREE_ARMS_COMPARE_PENDING'
assert load(out/'A1-mask-gate.json')['terminal']=='PASS_MESH_L3_A1_SOURCE_MASK_BYTE0'
for x in r['arms']:
 k=x['arm'];assert x['pngSHA']==H(out/(k+'.png'))and x['linearEXRSHA']==H(out/(k+'.exr'))and x['masksSHA']=={v:H(out/(k+'-'+v+'.bin'))for v in('owners','emitters','housing')}
assert [x['arm']for x in r['arms']]==['A0','B','A1']and r['arms'][0]['nativeDigest']==r['arms'][2]['nativeDigest']==r['sourceFingerprint']and r['arms'][1]['nativeDigest']!=r['sourceFingerprint']
assert all(x['geometrySHA']==r['nativeGeometrySHA']and x['propSHA']==r['propsSnapshotSHA']for x in r['arms'])
A,B,C=map(image,[out/'A0.png',out/'B.png',out/'A1.png']);LA,LB,LC=map(exr,[out/'A0.exr',out/'B.exr',out/'A1.exr'])
assert np.array_equal(A,C)and np.array_equal(A,image(OLD))and np.array_equal(LA,LC)
la,lb=luma(A),luma(B);ella,ellb=luma(LA),luma(LB)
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
oldbox=p['oldMixedCeilingROIUnscored'];metrics['oldMixedCeilingDiagnosticUnscored']={'rect':oldbox,'overlap':diagnosis['oldROIOverlap']['ceiling'],'A0':flat(roi(la,oldbox)),'B':flat(roi(lb,oldbox)),'linearMeanRatio':float(roi(ellb,oldbox).mean()/roi(ella,oldbox).mean()),'unscored':True}
result={'terminal':'PASS_MESH_L3_LOCAL_RENDERER_LIGHT_SOURCE_ONLY_VISUAL_REVIEW_REQUIRED'if all(gates.values())else'HOLD_MESH_L3_STRICT_GATES','gates':gates,'metrics':metrics,'A0A1HistoricalDecodedRGB0':True,'A0A1NativeLinearRGB0':True,'allSourceRayMasksByte0':True,'scope':'fictional presentation mesh-emitter equivalent illustrative flux, no measured lux/physical certification/AAA'}
save(out/'comparison.json',result);print(json.dumps(result,indent=2));sys.exit(0 if all(gates.values())else 2)
