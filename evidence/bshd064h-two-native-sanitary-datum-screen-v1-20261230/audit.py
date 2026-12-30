import pathlib,hashlib,json,struct,zipfile
from decimal import Decimal as D
P=pathlib.Path;SRC=P('/tmp/floorplan-combined1504-initial-actual/candidate/src')
PRESET='maruzen-bshd064h';SHA='f597377f21384464bc717acb8b06ffa4144dc506487a451fd807534ac3983e06'
H=lambda b:hashlib.sha256(b).hexdigest()
PINS={'lib/verifiedImportRegistry.ts':'ac85554e046e645436c9800f9dfba11145546da1706b48897d4000a036ed6d8b','data/fixtureAssets.ts':'e902d2b30a80d5d0a90e8f3e8108a624145e415d3226632cf4788597369a9dd2','components/ThreePreview.tsx':'b49951800164db0e76879e3b89bce0d8e46b1e9ae5195c75eac5237ab4056154','assets/builtin/'+PRESET+'-v0.1.2-near.glb':SHA,'types.ts':'5cf60daaa63e0397cf852f844057a41d8df94afa6eefa5f13665ffad76022d60'}
for n,v in PINS.items():assert H((SRC/n).read_bytes())==v
assert 'frontAlignment.rotation.y=Math.PI' in (SRC/'components/ThreePreview.tsx').read_text()
r=(SRC/'lib/verifiedImportRegistry.ts').read_text();assert PRESET in r and SHA in r
types=(SRC/'types.ts').read_bytes();assert b"export type UtilityKind = 'power' | 'water' | 'drain'" in types and b'utilities: UtilityRequirement[];' in types
b=(SRC/('assets/builtin/'+PRESET+'-v0.1.2-near.glb')).read_bytes();assert len(b)==69696
magic,version,total,n,chunk=struct.unpack_from('<4sIIII',b);assert magic==b'glTF' and version==2 and total==len(b) and chunk==0x4e4f534a
g=json.loads(b[20:20+n]);assert len(g['meshes'])==4 and len(g['materials'])==4
extras=g['nodes'][g['scenes'][g['scene']]['nodes'][0]]['extras'];assert extras['assetId']==PRESET and extras['placementMode']=='floor' and extras['deckHeightMm']==850 and extras['backGuardHeightMm']==400
meshes=[]
for mesh in g['meshes']:
 for p in mesh['primitives']:
  a=g['accessors'][p['attributes']['POSITION']];meshes.append({'mesh':mesh['name'],'material':g['materials'][p['material']]['name'],'triangles':g['accessors'][p['indices']]['count']//3,'min':a['min'],'max':a['max']})
assert sum(x['triangles']for x in meshes)==1408
zpath=P('floorplan-restored/assets/pilots/maruzen-bshd064h-v0.1.2-candidate.zip');assert H(zpath.read_bytes())=='b5c4935938a846df745617761914ba3a336a0aeee25332844fbde67868fb10cc'
with zipfile.ZipFile(zpath)as z:
 generator=z.read('generate_bshd064h.py');assert H(generator)=='72de1f62b30ce1a7e9f868c9709b351c4ce4e24850588b5651235c451a637e01'
 for literal in [b"rounded(.510,.350,.025,.850,-.010)",b"rounded(.440,.280,.030,.690,-.010)",b"Sealed under-bowl visible stub',(0,-.010,.621),.027,.108",b"Dry drain visible disk',(0,-.010,.693),.032,.006",b"Downward faucet terminal',(0,.107,.989),(.034,.030,.035)",b"Raised stainless backguard',(0,.214,1.050),(.600,.022,.400)",b"outer.append((r*co,r*si));inner.append((.048*co,.048*si))"]:
  assert literal in generator,literal
 md=z.read('maruzen-bshd064h.json');assert H(md)=='152ed3007b53af49ae9d18d37c9f4aa32ceec849372e85488674453b7a0a13ae';assert json.loads(md)['axes']=='glTF +Y up +Z front'
 strict=z.read('strict-validation.json');assert H(strict)=='e27f81a61fa41cbedc21cf9a4c4cd752db771df98a24079fe3c584ef2276fb92';st=json.loads(strict);assert all(x['pass']for x in st)and st[0]['sha256']==SHA
 geo=z.read('geometry-validation.json');assert H(geo)=='722537baba00ff1218e346b89e003c78a878a5ba1b363a1d2e50cceb6e832fdc'
# official exact manufacturer drawing 09299 / 2020.7, visually read: drain X0 rear205 => rear-positive local y+20; basin 520x320 depth150, front/rear lips40/90 => mouth center local y-25. Supply connection centered X, FL970; exact plan Y not claimed. 
mm=lambda x:D(str(x))*1000
Z=D(0)
rot={0:(1,0),90:(0,1),180:(-1,0),270:(0,-1)}
def area(a,b):return max(Z,min(a[2],b[2])-max(a[0],b[0]))*max(Z,min(a[3],b[3])-max(a[1],b[1]))
def bounds(f,local,ang=None):
 x,y,w,d=map(mm,(f['x'],f['y'],f['width'],f['depth']));cx=x+w/2;cy=y+d/2
 a,b=rot[f['rotation'] if ang is None else ang];x0,y0,x1,y1=local
 pts=[(cx+a*u-b*v,cy+b*u+a*v) for u in (x0,x1) for v in (y0,y1)]
 return min(q[0]for q in pts),min(q[1]for q in pts),max(q[0]for q in pts),max(q[1]for q in pts)
def closed(f):
 w,d=map(mm,(f['width'],f['depth']));return bounds(f,(-w/2,-d/2,w/2,d/2))
def wallbox(w):
 x,y=map(mm,(w['start']['x'],w['start']['y']));a,b=map(mm,(w['end']['x'],w['end']['y']));t=mm(w['thickness'])/2
 assert (x==a)!=(y==b)
 return min(x,a)-t,min(y,b)-t,max(x,a)+t,max(y,b)+t
def front_dist(box,b,ang):
 # nearest axis-directed longitudinal distance over positive width projection only
 x,y,X,Y=box;a,c,A,C=b
 if ang in (90,270):
  if min(Y,C)<=max(y,c):return None
  if ang==90 and A>X:return max(Z,a-X)
  if ang==270 and a<x:return max(Z,x-A)
 else:
  if min(X,A)<=max(x,a):return None
  if ang==180 and C>Y:return max(Z,c-Y)
  if ang==0 and c<y:return max(Z,y-C)
 return None


inputs=[
('East34','original','/tmp/cafe-asset-lane/east34.floorplan.json','a856a80286ba934b400e27ede5b79500e3bd47138ad254de30087543d8f7e11c',34),
('YORU','original','/tmp/yoru-hierarchy-private-v1-compact1470-actual/ordinary-native.json','e85f66ab7ce5a68e66d261b12add0f8e51218c124f46802ed3e9bf2cdfc871f1',24),
('East34','RT120 B separate candidate','/tmp/rt120-east34-native-worker-actual-v1/output/east34-B-native.json','337639f9bb03423173e04f0e304136856af0965ac4fc975c4affad610b005009',34),
('East34','RT120+JWE B2 separate candidate','/tmp/jwe400-east34-b2-native-report-v1/east34-rt120-jwe400-orientation-v2.floorplan.json','ccd236bb998c9998500e4eb042a3c08a1dd71d03bc3c26bd1968ba57137b402d',34),
('YORU','drawing source alias','/tmp/yoru-hierarchy-reference-v1-compact1462-actual/source-native.json','e85f66ab7ce5a68e66d261b12add0f8e51218c124f46802ed3e9bf2cdfc871f1',24)]
originals={};rows=[]
for sample,scope,path,pin,n in inputs:
 raw=P(path).read_bytes();assert H(raw)==pin;doc=json.loads(raw);assert len(doc['fixtures'])==n and not doc['obstacles']and not doc['verticalConnections']
 W,T=mm(doc['project']['frontage']),mm(doc['project']['depth']);fp=doc['project']['footprint'];r,=fp['base']['regions'];assert fp['schemaVersion']==4 and fp['coordinateUnit']=='m' and not fp['levelOverrides'] and not r['holes'] and {(mm(p['x']),mm(p['y'])) for p in r['outer']['points']}=={(Z,Z),(W,Z),(W,T),(Z,T)}
 fixture,=[q for q in doc['fixtures']if q.get('assetPresetId')==PRESET];x,y,w,d,h=map(mm,(fixture['x'],fixture['y'],fixture['width'],fixture['depth'],fixture['height']));assert (w,d,h)==(600,450,1250) and fixture['model']=='BSHD-064H'and fixture['rotation']==0 and fixture['placementMode']=='floor'
 typ,=[q for q in doc['fixtureTypes'] if q['id']==fixture['fixtureTypeId']];asset,=[q for q in doc['assets'] if q['id']==typ['assetModelId']]
 token=PRESET+'-0.1.2-near-'+SHA[:12];assert (asset['id'],asset['storageKey'],asset['byteLength'])==('builtin-'+token,'builtin:'+token,69696)
 assert tuple(mm(typ[q])for q in ('width','depth','height'))==(w,d,h)and typ['utilities']==[]and mm(typ['frontClearance'])==900 and mm(typ['sideClearance'])==100
 sourceLink={'fixture':fixture,'type':typ,'asset':asset}
 if scope=='original':originals[sample]=sourceLink
 else:assert sourceLink==originals[sample]
 floor=[(q['id'],closed(q))for q in doc['fixtures']if q['id']!=fixture['id'] and q['levelId']==fixture['levelId']and q.get('placementMode')in('floor',None)and q.get('phase')!='demolish']
 walls=[(q['id'],wallbox(q))for q in doc['walls']if q['levelId']==fixture['levelId']and q.get('phase')!='demolish']
 boxes={'closed':closed(fixture),'authoredFront900':bounds(fixture,(-w/2,-d/2-900,w/2,-d/2)),'authoredSideLeft100':bounds(fixture,(-w/2-100,-d/2,-w/2,d/2)),'authoredSideRight100':bounds(fixture,(w/2,-d/2,w/2+100,d/2))}
 regions={}
 for label,q in boxes.items():regions[label]={'boundsMm':q,'outsidePlanMm2':(q[2]-q[0])*(q[3]-q[1])-area(q,(Z,Z,W,T)),'wallHits':{i:area(q,b)for i,b in walls if area(q,b)>0},'fixtureHits':{i:area(q,b)for i,b in floor if area(q,b)>0}}
 center=[x+w/2,y+d/2];sourceDrain=[center[0],center[1]+20];modelDrain=[center[0],center[1]-10]
 rows.append({'sample':sample,'scope':scope,'nativeSHA':pin,'id':fixture['id'],'utilitiesNativeType':typ['utilities'],'fixtureTypeAssetExactlyOriginal':True,'frontLocalMinusY':True,'regions':regions,'realSourceVerticalDrainReferenceXYmm':sourceDrain,'modelSealedStubApproxVisualCenterXYmm':modelDrain,'modelShelfHoleApproxVisualCenterXYmm':center,'manufacturerWaterConnectionRef':{'centerXmm':center[0],'FLmm':970,'Ymm':None,'reason':'actual supply-stub plan offset not unambiguously dimensioned; no fabricated point'},'modelFaucetOutletProxyXYZmm':[center[0],center[1]+107,D('971.5')],'siteSupplyDrainLinkVerified':False,'otherFloorCount':len(floor),'wallCount':len(walls)})
 assert H(P(path).read_bytes())==pin
assert len(originals)==2 and len(rows)==5
out={'terminal':'PASS_BSHD064H_LINKS_AND_SOURCE_DRY_DATUM_AUDIT_ONLY','sourcePins':PINS,'manufacturerSources':{'site':'https://www.maruzen-kitchen.co.jp/product/cleaning-all/automatic-hand-wash/item-bshd_010/','catalog':'https://www.maruzen-kitchen.co.jp/catalog/pdf/44516.pdf#page=2','drawing':'https://www.epoch88.com/wp-content/item_spec/BSHD-064H.pdf#page=1','drawingNo':'09299 / 2020.7','drainNominalDrawingAndCatalog':'50A','drainNominalCurrentSiteTable':'25A','status':'CONFLICT_REQUIRES_MANUFACTURER_CONFIRMATION','waterNominalSiteCatalog':'15A','waterDrawingThread':'G1/2','actualSupplyKind':'unverified','warmWaterConditionalMaxC':42,'noNumericFrontClearance':True},'rawSource':{'nearSHA':SHA,'bytes':69696,'meshRoles':meshes,'rootExtras':extras},'archivedStrict':st,'datumComparison':{'bodyNominalMm':[600,450,1250],'deckFL850AndBack400':True,'mouthSourceMm':[520,320,150],'mouthModelApproxMm':[510,350,160],'mouthSourceLocalYmm':-25,'mouthModelLocalYmm':-10,'sourceFrontRearLipMm':[40,90],'modelFrontRearLipMm':[40,60],'sourceDrainCenterLocalYmm':20,'modelInertDrainDiskAndStubCenterLocalYmm':-10,'modelShelfHoleCenterLocalYmm':0,'sourceDrainFittingODmm':114,'modelDiskODmm':64,'modelSealedStubODmm':54,'sourceShelfFLmm':200,'modelShelfTopFLmm':265,'sourceWaterInletFLmm':970,'modelWaterInletGeometryPresent':False,'sourceFaucetOutletApproxDatumFLmm':985,'modelDownwardTerminalNominalLowerFLmm':'971.5','faucetDatumCompareCaveat':'side view 850+135 outlet lower datum interpretation; model box nominal not measured connector or actual flow','sourceBackguardPlanDepthMm':60,'modelBackguardApproxDepthMm':22},'rows':rows,'scope':'read-only source and prior proof; no model/rotation changes, no new raw array/ray/render, no certified sink/water/drain capacity, no health or operation assertion, no supply type or connection guessed.'}
print(json.dumps(out,indent=2,default=str))
