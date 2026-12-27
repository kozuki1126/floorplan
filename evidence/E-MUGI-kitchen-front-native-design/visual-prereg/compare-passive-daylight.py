"""Independent KPA2 fictional south daylight partial response, no physical photometry."""
import pathlib,json,hashlib,sys,numpy as np
from PIL import Image
R=pathlib.Path(__file__).resolve().parent;S=R/'passive-energy-scenario.json';H=lambda p:hashlib.sha256(p.read_bytes()).hexdigest();assert H(S)=='f3ff4c742e20f5e25c2fd4ee18fe46b9fc7397c6e6ed50c9cc96ea2203378e81';s=json.loads(S.read_text());D=R.parent/'daylight-prereg/SCENARIO.json';assert H(D)=='2a1d50483ab8fb459ebc5bbc6f48e95a262f5a5ebd131747be228b5f763cb0ed';daylight=json.loads(D.read_text())
old=pathlib.Path('/tmp/E-MUGI-kitchen-front-E24-passive-B-actual');assert len(sys.argv)==2;bdir=pathlib.Path(sys.argv[1]);dirs=[old,bdir]+([pathlib.Path(sys.argv[2])] if len(sys.argv)==3 else[]);rs=[json.loads((d/'walkthrough-receipt.json').read_text())for d in dirs];hs=[r['header']for r in rs];fs=[d/'frame-000001.png'for d in dirs];assert H(fs[0])==s['controlImageSHA'] and H(old/'walkthrough-receipt.json')==s['controlReceiptSHA']
assert all(r['terminal']=='PARTIAL_CHECKPOINT' and len(r['frames'])==1 and r['frames'][0]['camera']==rs[0]['frames'][0]['camera'] and r['frames'][0]['sourceFingerprintUnchanged'] and r['frames'][0]['sha256']==H(f) for r,f in zip(rs,fs))
key_ignore={'scriptSHA','method','lighting','unchangedExternalLights','exteriorLightingScenario'}
for i,h in enumerate(hs[1:],1):
 assert {k:v for k,v in h.items()if k not in key_ignore}=={k:v for k,v in hs[0].items()if k not in key_ignore},'strict header non-target HOLD'
 assert h['scriptSHA']==H(R/'lighting-control-passive-daylight.py')
 a=h['exteriorLightingScenario'];assert a['arm']=='B-south35' and a['scenarioSHA']==H(D) and a['rawSouthRayProofSHA']==daylight['rawSouthRayProofSHA']
 assert a['baseline18WImageSHA']==s['controlImageSHA'] and a['baseline18WReceiptSHA']==s['controlReceiptSHA'] and a['removedExteriorLights']==hs[0]['unchangedExternalLights'] and h['unchangedExternalLights']==[] and len(a['removedExteriorLights'])==3
 sky=a['actualSky'];assert sky['skyType']=='NISHITA'and sky['sunDisc'] and abs(sky['sunElevationRad']-np.deg2rad(35))<1e-6 and abs(sky['sunRotationRad']-np.pi)<1e-6 and abs(sky['sunSizeRad']-.00951204)<1e-8 and all(sky[k]==1 for k in ['sunIntensity','airDensity','dustDensity','ozoneDensity','worldStrength']) and sky['altitudeM']==0
 assert np.linalg.norm(np.array(a['sceneToSunWorldXYZ'])-np.array([0,-np.cos(np.deg2rad(35)),np.sin(np.deg2rad(35))]))<1e-6
 assert h['proposedInternalLights']==hs[0]['proposedInternalLights'] and len(h['proposedInternalLights'])==9 and all(row['energyW']==18 for row in h['proposedInternalLights'])
 assert h['glbSHA']==s['sourceGLBSHA'] and h['importedPassiveCeilingEmission']['strength']==0
ims=[np.array(Image.open(f).convert('RGB'))for f in fs];assert all(x.shape==(540,960,3)for x in ims)
if len(ims)==3:assert np.array_equal(ims[0],ims[2]),'historical A0 and fresh A1 decoded RGB exact HOLD'
Y=lambda x:x.astype(float)@np.array(s['encodedLumaWeights']);a,b=map(Y,ims[:2]);
def rect(x,r):x0,y0,x1,y1=r;return x[y0:y1,x0:x1]
def stat(x):return {'meanEncodedLuma':float(x.mean()),'medianEncodedLuma':float(np.median(x)),'fractionBelow20':float((x<20).mean()),'fractionGt250':float((x>250).mean())}
def pair(x,y):p,q=stat(x),stat(y);return{'A0':p,'B':q,'meanRelativeDelta':q['meanEncodedLuma']/p['meanEncodedLuma']-1}
metrics={k:pair(rect(a,v),rect(b,v)) for k,v in s['roisXYXY'].items()};metrics['whole']=pair(a,b)
h=hs[0];masks={k:[list(map(int,row[:2]))for row in rows]for k,rows in h['kpa2NativeWallFirstHitMask']['roles'].items()};masks['nativeCheckout']=h['nativeCheckoutLowerImageFirstHitSamples'];masks['nativeOFF']=sum(h['nativeOFFUpperImageFirstHitSamples'].values(),[]);assert {k:len(v)for k,v in masks.items()}==s['maskCounts']
for k,xy in masks.items():x,y=np.array(xy).T;metrics[k]=pair(a[y,x],b[y,x])
for k,v in metrics.items():assert v['A0']==s['controlRegionMetrics'][k],('frozen A0 metric HOLD',k)
edge={};t=s['thresholds']
for k,r in s['edgeRectXYXY'].items():
 p,q=[np.diff(np.median(rect(x,r),axis=0))for x in (a,b)];i=int(np.argmax(abs(p)));j=int(np.argmax(abs(q)));assert {'locationPx':r[0]+i,'signedGradientDN':float(p[i])}==s['controlEdgeMetrics'][k] and abs(p[i])>5
 edge[k]={'A0LocationPx':r[0]+i,'BLocationPx':r[0]+j,'A0SignedGradientDN':float(p[i]),'BSignedGradientDN':float(q[j]),'ratio':float(abs(q[j]/p[i])),'pass':bool(abs(i-j)<=t['edgeMaxLocationShiftPx'] and abs(q[j]/p[i])>=t['edgeMinContrastRatio'] and p[i]*q[j]>0)}
checks={'floorMeanGain8pct':metrics['floor']['meanRelativeDelta']>=t['floorMeanGain'],'wholeDeepShadowNoIncrease':metrics['whole']['B']['fractionBelow20']<=metrics['whole']['A0']['fractionBelow20'],'clipNoMore1pctEach':all(v['B']['fractionGt250']<=t['clipFractionMax']for v in metrics.values()),'allFourEdgesFixedPositionSignContrast':all(v['pass']for v in edge.values())}
terminal='PARTIAL_KPA2_SOUTH35_DAYLIGHT_RESPONSE_PASS_ONLY_A1_PENDING'if all(checks.values())else'HOLD_KPA2_SOUTH35_DAYLIGHT_RESPONSE';result={'terminal':terminal,'A1FreshExactRGB':False,'checks':checks,'regions':metrics,'edges':edge,'scenarioSHA':H(D),'frozenROIScenarioSHA':H(S),'scope':daylight['scope'],'independentVisualReviewPending':True};print(json.dumps(result,indent=2));raise SystemExit(0 if all(checks.values())else 1)
