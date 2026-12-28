import hashlib,json,math,re
from pathlib import Path as P
H=lambda b:hashlib.sha256(b).hexdigest()
native=P('/tmp/localmart-ceil1-industry-1255.floorplan.json').read_bytes()
assert H(native)=='65ac124202139d34ff6a516cdc28ddf3b2662f7e0be87c667bfb72d0a923cc6a'
d=json.loads(native);host=d['ceilings'];assert len(host)==1 and host[0]['id']=='ceiling-mart-fitout-reference-ceil1' and host[0]['elevation']==2.64 and host[0]['thickness']==.06
old=P('/tmp/localmart-XFX12-cg-reference.source-receipt.json').read_bytes();r=json.loads(old);assert r['terminal']=='LOCALMART_CEIL1_XFX12_CG_ONLY_SOURCE_PREFLIGHT_PASS_NOT_ADMITTED' and r['sourceAssetSha']=='319c2fe0d1ebf6a4c6948d4c68686574d453a00af76851fa527bd85914b2919e'
oldActual=P('/tmp/localmart-xfx12-reference-light-actual/receipt.json').read_bytes();oa=json.loads(oldActual);assert oa['terminal']=='LOCALMART_XFX12_REFERENCE_LIGHT_LOCAL_NUMERIC_PASS_VISUAL_REVIEW_PENDING' and oa['a0a1DecodedRgbExact'] and oa['localAudit']['allLocalPass']
root=P('/workspace/scratch/ccdb7c42ce26/floorplan-recovered-repo');glb=(root/'src/assets/builtin/panasonic-xfx450denle9-v0.1.1-near.glb').read_bytes();assert H(glb)==r['sourceAssetSha'] and len(glb)==71212
source=(root/'src/data/fixtureAssets.ts').read_bytes();assert b"id: 'panasonic-xfx450denle9', category: 'lighting'" in source
template=(root/'evidence/MUGI-xfx-reference-prereg/bakery-D-xfx-OFF-reference.floorplan.json').read_bytes();m=json.loads(template);tf=next(f for f in m['fixtures']if f.get('assetPresetId')=='panasonic-xfx450denle9');tt=next(f for f in m['fixtureTypes']if f['id']==tf['fixtureTypeId']);ta=next(a for a in m['assets']if a['id']=='builtin-panasonic-xfx450denle9-0.1.1-near-319c2fe0d1eb')
assert tt['assetModelId']==ta['id'] and ta['byteLength']==len(glb) and tf['placementMode']=='ceiling' and 'unitCostYen'not in tt
newType={**tt,'id':'type-fictional-localmart-xfx-base-light-reference-v1'}
refs=[];fixtures=[]
for q in r['refs']:
 name=q['sourceRole'];cx,cy=q['centerMm'];deg=q['rotationDeg'];rect=q['rectMm'];assert deg in (0,90)
 expected=[cx-(625 if deg==0 else 115),cy-(115 if deg==0 else 625),cx+(625 if deg==0 else 115),cy+(115 if deg==0 else 625)]
 assert rect==expected and 0<=rect[0]<rect[2]<=10800 and 0<=rect[1]<rect[3]<=9600
 for w in d['walls']:
  a,b=w['start'],w['end'];half=w['thickness']*500;wr=[min(a['x'],b['x'])*1000-half,min(a['y'],b['y'])*1000-half,max(a['x'],b['x'])*1000+half,max(a['y'],b['y'])*1000+half]
  assert min(wr[2],rect[2])<=max(wr[0],rect[0]) or min(wr[3],rect[3])<=max(wr[1],rect[1])
 for prev in refs:
  z=prev['rectMm'];assert min(z[2],rect[2])<=max(z[0],rect[0])or min(z[3],rect[3])<=max(z[1],rect[1])
 f={**tf,'id':'fixture-fictional-localmart-xfx-'+name,'fixtureTypeId':newType['id'],'x':(cx-625)/1000,'y':(cy-115)/1000,'rotation':deg};fixtures.append(f);refs.append({'id':f['id'],'role':name,'centerMm':q['centerMm'],'rotationDeg':deg,'rectMm':rect,'hostId':host[0]['id'],'hostFLmm':2640,'fixtureFLmm':[2590,2640],'analyticCGOnly':{'centerMmFL':[cx,cy,2589],'sizeMm':[1210,76],'rotationDeg':deg,'illustrativeEnergyW':36,'linearRGB':[1,1,1]}})
assert len(fixtures)==12 and len(d['fixtures'])==21 and len(d['assets'])==10
# pure native proposal ONLY; preserve the base source byte slices. Insert 3 lists without changing source identity.
s=native.decode();insertions=[]
for key,nextKey,items in [('assets','ceilings',[ta]),('fixtureTypes','fixtures',[newType]),('fixtures','levels',fixtures)]:
 pat='\n  ],\n  "'+nextKey+'":';start=s.index('  "'+key+'": [');end=s.index(pat,start);origSuffix=s[end:end+len(pat)];extra=',\n'+',\n'.join('    '+json.dumps(x,ensure_ascii=False,sort_keys=True,indent=2).replace('\n','\n    ')for x in items)
 at=end;s=s[:at]+extra+s[at:];insertions.append({'nextKey':nextKey,'extra':extra})
# precise reverse by unique suffix insertion location (not arbitrary JSON normalization)
back=s
for q in reversed(insertions):
 pat=q['extra']+'\n  ],\n  "'+q['nextKey']+'":';assert back.count(pat)==1;back=back.replace(pat,'\n  ],\n  "'+q['nextKey']+'":',1)
assert back.encode()==native
b=s.encode();new=json.loads(b);assert new['assets'][-1:]==[ta] and new['fixtureTypes'][-1:]==[newType] and new['fixtures'][-12:]==fixtures
new['assets']=new['assets'][:-1];new['fixtureTypes']=new['fixtureTypes'][:-1];new['fixtures']=new['fixtures'][:-12];assert new==d
result={'terminal':'LOCALMART_1255_CEIL1_XFX12_NATIVE_OFF_PLANNING_SOURCE_ONLY','baseNativeSha':H(native),'proposedNativeSha':H(b),'proposedNativeBytes':len(b),'rawInverseExact':True,'parsedInverseExact':True,'nativeFixtureCountA':21,'nativeFixtureCountB':33,'nativeAssetCountA':10,'nativeAssetCountB':11,'nativeFixtureTypesAdded':1,'existingFixturesAndPricesUnchanged':True,'newLightingPrice':'未確認／積算外（既存asset templateに単価なし）','sourceAssetSha':H(glb),'sourceRegistryFileSha':H(source),'sourceExistingMugiTemplateSha':H(template),'sourceOfficialURL':tf['sourceUrl'],'priorCGOnlyReferenceReceiptSha':H(old),'priorCGOnlyActualReceiptSha':H(oldActual),'priorCGOnlyLightLocalGains':oa['localAudit']['groupMedianGainDN'],'priorCGOnlyActualNotNewNativeProof':True,'fixtures':refs,'sourceHostFloorFixtureResidualMm':490,'illustrativeActorsTotalW':432,'photometryScope':'12 source-anchored analytic CGlights at FL2589 only, ON/OFF CG proxy not electrical consumption, lumens/lux, IES or install/load. Native GLB luminaire OFF and no emission; separate CG renderer contract. Prior local reference actual is different source. No hidden fill, exterior rig untouched','wallsAndPairFootprintNoOverlap':True,'limits':'Host full containment static source; run actual parser xfxLightNominal/host resolver, negative missing/partial/duplicate host, source registry/AABB, 12 independent support rights, CAD/ordinary outputs, no physical ceiling certification. Native candidate not adopted.'}
canon=P('/tmp/localmart-ceil1-industry-1255-canonical.json').read_bytes()
assert H(canon)=='5c1eee47134d7ef826283c9540f33eaa2a96b1fd8a8ef1dd9f23f07aa9184d61'
cs=canon.decode()
for q in insertions:
 pat='\n  ],\n  "'+q['nextKey']+'":'; assert cs.count(pat)==1;cs=cs.replace(pat,q['extra']+pat,1)
for q in reversed(insertions):
 pat=q['extra']+'\n  ],\n  "'+q['nextKey']+'":';assert cs.count(pat)==1
rev=cs
for q in reversed(insertions):
 pat=q['extra']+'\n  ],\n  "'+q['nextKey']+'":';rev=rev.replace(pat,'\n  ],\n  "'+q['nextKey']+'":',1)
assert rev.encode()==canon
result['prospectiveCanonicalSha']=H(cs.encode());result['canonicalInverseExact']=True
print(json.dumps({'receipt':result,'candidate':s,'prospectiveCanonical':cs},ensure_ascii=False))
