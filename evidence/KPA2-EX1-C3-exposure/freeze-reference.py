"""Source-only C3 meter reference; never open new display images or evaluate candidate pixels."""
import json,hashlib,pathlib,math,numpy as np
from exr import read
D=pathlib.Path(__file__).parent;R=pathlib.Path('/tmp/ex1-accent-hdr-actual');C2=pathlib.Path('/tmp/ex1-accent-C2-display-source');H=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
pins={'preflight.json':'c01cccc238e4ae9c61172d26f97bdb55dd13dce8038f85d40d5abfdec6de9677','HDR-pass-manifest.json':'1a210c758ee88b44f8b1c85a5551ca9f9961f13cafc75b2c0e88117698a3bdb0','HDR-analysis.json':'acc74c053c7fb4652d0c994348f889f1ae17c047049aadabdbb96c510a8dedd3','HDR-capture-receipt.json':'a3e7c9a87a147079593c5c5542b54d800d2a4507a68086ef720b5e774ca814d8'}
for k,v in pins.items():assert H(R/k)==v
assert H(C2/'frozen-mask.json')=='4b35893968f1a7748d7756faf7801ecd22b7a37775cebda81a0a3b888cae7612'
assert H(pathlib.Path('/tmp/ex1-accent-C2-display-actual/comparison.json'))=='21edfba68c1c6cb9853e20589b7b736611524ba9b6f52c0c94dc52f75d113fae'
pre=json.loads((R/'preflight.json').read_bytes());receipt=json.loads((R/'HDR-capture-receipt.json').read_bytes());assert pre['sourceFingerprint']==receipt['sourceFingerprint']=='1e180ba22787bce13f00391979589e7b7b7fb3dcb929405b3b7c2bfbdaf99fbd' and pre['contextFingerprint']==receipt['contextFingerprint']=='57bcda9001bf59ed3928df58f2375d77b77840ed349f71ef3d34d8b35727ac14'
P={};passpins={}
for row in json.loads((R/'HDR-pass-manifest.json').read_bytes()):
 if row['name'] not in ('Combined','DiffCol','DiffDir','DiffInd'):continue
 q=R/'linear-passes'/row['path'];assert H(q)==row['sha256'];P[row['name']]=read(q)[0].astype(float);passpins[row['name']]=row['sha256'];assert P[row['name']].shape==(540,960,3) and np.all(np.isfinite(P[row['name']]))
Y=lambda a:a@np.array([.2126,.7152,.0722]);c=json.loads((C2/'frozen-mask.json').read_bytes());context={k:[r[:2]for r in v]for k,v in pre['contextFirstHitMasks'].items()};mats={m['role']:m for m in pre['context']['actualContext']};assert set(context)==set(mats)=={'shadow-receiving-ground','site-apron','sidewalk','entrance-approach','curb','street'}
stats={}
for k,pts in context.items():
 assert len(set(map(tuple,pts)))==len(pts) and all(0<=x<960 and 0<=y<540 for x,y in pts);x,y=np.array(pts).T;at=lambda a:a[y,x];b=np.array(mats[k]['actualLinearBaseColor'][:3]);rgb=at(P['Combined']);dc=at(P['DiffCol']);dd=at(P['DiffCol']*P['DiffDir']);di=at(P['DiffCol']*P['DiffInd']);cy=Y(rgb)
 stats[k]={'n':len(pts),'material':mats[k]['material'],'baseRGB':b.tolist(),'baseY':float(Y(b)),'nearNeutralSpreadOverY':float((b.max()-b.min())/Y(b)),'roughness':mats[k]['actualRoughness'],'metallic':mats[k]['actualMetallic'],'CombinedYp10Medianp90':np.percentile(cy,[10,50,90]).tolist(),'DiffColMedianRGB':np.median(dc,axis=0).tolist(),'DiffColOverBase':(np.median(dc,axis=0)/b).tolist(),'directDiffuseShareMedian':float(np.median(Y(dd)/np.maximum(cy,1e-8))),'totalDiffuseShareMedian':float(np.median(Y(dd+di)/np.maximum(cy,1e-8)))}
ref=stats['site-apron'];low,mid,high=ref['CombinedYp10Medianp90'];checks={'referenceExplicitSourceOwned':ref['material']=='KPA2_EX1_site-apron__mat','sampleCount':ref['n']==604,'neutralSpreadLe10pct':ref['nearNeutralSpreadOverY']<=.10,'roughnessGe90pct':ref['roughness']>=.9,'metallicLe02pct':ref['metallic']<=.02,'stableExposureReference':high/low<=1.2,'directDiffuseDominant':ref['directDiffuseShareMedian']>=.75,'diffuseColorConsistent':all(.85<=x<=1.0 for x in ref['DiffColOverBase'])}
assert all(checks.values()),checks
raw=math.log2(ref['baseY']/mid);ev=round(raw,2);assert ev==-4.80 and abs(mid*2**ev/ref['baseY']-1)<=.01
# Authored/material colour direction proxy only: actual C1 DiffCol region median, exact source analysis, not measured product colour.
orig=json.loads((R/'HDR-analysis.json').read_bytes());design_proxy=orig['regions']['accentStable']['diffuseColorMedianRGB']
result={'schemaVersion':1,'terminal':'PASS_C3_SOURCE_REFERENCE_ONLY','scope':'fixed relative photographic normalization from actual fictional near-neutral matte apron; not real camera exposure/lux/colour match','pins':pins,'passPins':passpins,'c2MaskSHA':H(C2/'frozen-mask.json'),'c2OriginalHOLDComparisonSHA':'21edfba68c1c6cb9853e20589b7b736611524ba9b6f52c0c94dc52f75d113fae','checks':checks,'referenceRole':'site-apron','referenceStats':stats,'exposureEVRaw':raw,'exposureEVFixed':ev,'displayScale':2**ev,'normalizedReferenceY':mid*2**ev,'designColorDirectionProxyActualDiffuseColorMedianRGB':design_proxy,'regions':{**c['regions'],**context,'glyphReturn':c['returnPixels'],'farBand':c['farBandPixels']},'glyphPairs':c['glyphPairs'],'size':[960,540],'origin':'top-left'}
(D/'frozen-reference.json').write_text(json.dumps(result,sort_keys=True,separators=(',',':'))+'\n');print(json.dumps({k:result[k]for k in ('terminal','checks','referenceRole','exposureEVRaw','exposureEVFixed','displayScale','normalizedReferenceY','designColorDirectionProxyActualDiffuseColorMedianRGB')},indent=2));print(H(D/'frozen-reference.json'))
