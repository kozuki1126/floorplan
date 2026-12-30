import pathlib,hashlib,json,csv,io,re,struct,collections,copy
from decimal import Decimal as D
P=pathlib.Path; SRC=P('/tmp/floorplan-combined1504-initial-actual/candidate/src')
sha=lambda p:hashlib.sha256(P(p).read_bytes()).hexdigest()
mm=lambda x:D(str(x))*1000
Z=D(0)
specs={'hoshizaki-hr120bt-handle683':dict(model='HR-120BT',dims=(1200,683,1910),rev='0.1.0',sha='53735430e5395689eca6fd531e28046a993c663cec7e5b0b499cde383439bd64',n=118700,source='https://www.epoch88.com/wp-content/item_spec/HR-120BT.pdf',openD=1191,side=58,airFront=None,kind='manufacturer_open_exterior_reference')}
reg=SRC/'lib/verifiedImportRegistry.ts';three=SRC/'components/ThreePreview.tsx'
assert sha(reg)=='ac85554e046e645436c9800f9dfba11145546da1706b48897d4000a036ed6d8b'
assert sha(three)=='b49951800164db0e76879e3b89bce0d8e46b1e9ae5195c75eac5237ab4056154'
assert 'frontAlignment.rotation.y=Math.PI' in three.read_text()
for k,v in specs.items():
 p=SRC/'assets/builtin'/f'{k}-v{v["rev"]}-near.glb'
 assert p.stat().st_size==v['n'] and sha(p)==v['sha'] and k in reg.read_text() and v['sha'] in reg.read_text()
inputs=[
 ('East34','cafe','/tmp/cafe-asset-lane/east34.floorplan.json','a856a80286ba934b400e27ede5b79500e3bd47138ad254de30087543d8f7e11c',34,'/tmp/jwe400-east34-b1-native-worker-actual-v1/output/east34-B-native.json','ccd236bb998c9998500e4eb042a3c08a1dd71d03bc3c26bd1968ba57137b402d',['fixture-fictional-cafe-morning-light-dish','fixture-fictional-cafe-morning-light-cold-table-reference']),
 ('YORU','ramen','/tmp/yoru-hierarchy-private-v1-compact1470-actual/ordinary-native.json','e85f66ab7ce5a68e66d261b12add0f8e51218c124f46802ed3e9bf2cdfc871f1',24,None,None,[]),
 ('MUGI','bakery','/tmp/mugi-flow/current30.floorplan.json','fbc1456089b1e93a2f6d0e686b2786abb4cb2ca394bd461a0540d9433307845b',30,None,None,[]),
 ('HIBIKI','mini-super','/tmp/hibiki-h1-private-export-v1-1490-actual/ordinary-native.json','4f75a0c03c8c32809a973ccb5f258bdc26f847709778c1661032c82e2081839c',28,'/tmp/mrs060-oriented-sample-candidate-v1/hibiki-mrs060-orientation-v1.floorplan.json','e74d351c967085b28ee04e85a617aaa0640c93e35276dad8a643eb388703bf2f',['fixture-fictional-mini-super-hibiki-20261227-freezer-shop']),
 ('ATELIER','apparel','/tmp/hibiki-complete-ui-v3-fos1369-ninth-raw-A0/atelier/native.json','e6ef6fea421e53931b98c337ebdab44b599c2ebeaacd1074ecf62f44a02e6bbc',13,None,None,[]),
 ('LOCAL','convenience','/tmp/floorpoint-coverage-localmart-native.json','29fd6955f3e94f915dd76383e03dd050028fd39de8c7d4cbf42217c5e850b4e7',33,'/tmp/mrs060-oriented-sample-candidate-v1/local-mart-mrs060-orientation-v1.floorplan.json','dd0b32982843184192959b3c9f47eb2148e06a387ee54ec5d02bcdc53bedaa6d',['fx-mart-freezer']),
 ('SHIORI','book-stationery','/tmp/floorpoint-coverage-shiori-native.json','19af52d43eafdd823fb705c86f57bf4bd0a8bde8314811933e0cb625a7f526bc',15,None,None,[]),
]
def area(a,b):return max(Z,min(a[0]+a[2],b[0]+b[2])-max(a[0],b[0]))*max(Z,min(a[1]+a[3],b[1]+b[3])-max(a[1],b[1]))
def box(x,y,w,d,ang,local):
 c=(x+w/2,y+d/2); xx,yy,ww,dd=local
 a,b={0:(1,0),90:(0,1),180:(-1,0),270:(0,-1)}[ang]
 pts=[(c[0]+a*q-b*r,c[1]+b*q+a*r) for q in [xx,xx+ww] for r in [yy,yy+dd]]
 xmin,xmax=min(q[0] for q in pts),max(q[0] for q in pts);ymin,ymax=min(q[1] for q in pts),max(q[1] for q in pts)
 return (xmin,ymin,xmax-xmin,ymax-ymin)
def pos(f):
 x,y,w,d=map(mm,(f['x'],f['y'],f['width'],f['depth']));return x,y,w,d,f['rotation']
def closed(f):
 x,y,w,d,ang=pos(f);return box(x,y,w,d,ang,(-w/2,-d/2,w,d))
def wallbox(w):
 x,y=map(mm,(w['start']['x'],w['start']['y']));xx,yy=map(mm,(w['end']['x'],w['end']['y']));t=mm(w['thickness'])/2
 assert (x==xx)!=(y==yy) and t>0
 return (min(x,xx)-t,min(y,yy)-t,abs(xx-x)+2*t,abs(yy-y)+2*t)
def assess(doc,f):
 k=f['assetPresetId'];s=specs[k];x,y,w,d,ang=pos(f); assert f['model']==s['model'] and f['placementMode']=='floor' and f['phase']=='new' and not f['locked']
 assert (w,d,mm(f['height']))==tuple(D(str(q)) for q in s['dims'])
 typ,=[t for t in doc['fixtureTypes'] if t['id']==f['fixtureTypeId']]; assert tuple(mm(typ[k]) for k in ('width','depth','height'))==(w,d,mm(f['height'])) 
 a,=[a for a in doc['assets'] if a['id']==typ['assetModelId']]
 token=k+'-'+s['rev']+'-near-'+s['sha'][:12];assert (a['id'],a['storageKey'],a['byteLength'])==('builtin-'+token,'builtin:'+token,s['n'])
 assert not any(q.get('supportFixtureId')==f['id'] for q in doc['fixtures'])
 assert k=='hoshizaki-rts90std-front459' or f['sourceUrl']==s['source']
 fp=doc['project']['footprint'];assert fp['schemaVersion']==4 and fp['coordinateUnit']=='m' and not fp['levelOverrides'];r,=fp['base']['regions'];assert not r['holes']
 W,H=mm(doc['project']['frontage']),mm(doc['project']['depth']); pts={(mm(p['x']),mm(p['y'])) for p in r['outer']['points']};assert pts=={(Z,Z),(W,Z),(W,H),(Z,H)} and len(r['outer']['points'])==4
 assert not doc['obstacles'] and not doc['verticalConnections']
 other=[q for q in doc['fixtures'] if q['id']!=f['id'] and q['levelId']==f['levelId'] and q.get('placementMode') in ('floor',None) and q.get('phase')!='demolish']
 walls=[q for q in doc['walls'] if q['levelId']==f['levelId'] and q.get('phase')!='demolish']
 otherBoxes=[(q['id'],closed(q)) for q in other];wallBoxes=[(q['id'],wallbox(q)) for q in walls]
 front,side=mm(typ['frontClearance']),mm(typ['sideClearance']);assert front==900 and side==100
 regions={'closed':(-w/2,-d/2,w,d)}
 if s['openD'] is not None:
  op,ext=D(s['openD']),D(s['side']);regions['manufacturer_open_reference']=(-w/2-ext,d/2-op,w+2*ext,op)
 if s['airFront'] is not None:
  air=D(s['airFront']);regions['manufacturer_air_front_band']=(-w/2,-d/2-air,w,air)
 regions['authored_front_hint']=(-w/2,-d/2-front,w,front)
 regions['authored_side_left_hint']=(-w/2-side,-d/2,side,d)
 regions['authored_side_right_hint']=(w/2,-d/2,side,d)
 out={}
 for n,b in regions.items():
  q=box(x,y,w,d,ang,b);hits=lambda bs:[{'id':i,'areaMm2':area(q,r)} for i,r in bs if area(q,r)>0]
  out[n]={'boundsMm':q,'floorOutsideMm2':q[2]*q[3]-area(q,(Z,Z,W,H)),'wallHits':hits(wallBoxes),'otherFloorHits':hits(otherBoxes)}
 return {'id':f['id'],'model':s['model'],'heading':ang,'frontDirection':{0:'north',90:'east',180:'south',270:'west'}[ang],'otherFloorCount':len(other),'wallCount':len(walls),'regions':out}

catalog=SRC/'data/fixtureAssets.ts';assert sha(catalog)=='e902d2b30a80d5d0a90e8f3e8108a624145e415d3226632cf4788597369a9dd2'
catalogText=catalog.read_text()
pairs=re.findall(r"\bid\s*:\s*['\"]([^'\"]+)['\"]\s*,\s*category\s*:\s*['\"]([^'\"]+)['\"]", catalogText)
catMap=dict(pairs);assert len(pairs)==len(catMap)
excluded={'galilei-mrs060fwsr2-15-closed-rear7435-reference','hoshizaki-rt120mncgml','hoshizaki-rts90std-front459','hoshizaki-jwe400tuc'}
groups=collections.defaultdict(list);rows=[]
for name,industry,path,want,count,cpath,chash,targets in inputs:
 assert sha(path)==want;doc=json.loads(P(path).read_bytes());assert len(doc['fixtures'])==count
 for f in doc['fixtures']:
  k=f.get('assetPresetId')
  if k in excluded:continue
  groups[k].append({'sample':name,'industry':industry,'id':f['id'],'kind':f['kind'],'model':f.get('model'),'placementMode':f.get('placementMode'),'heading':f['rotation'],'sourceUrl':f.get('sourceUrl')})
 hits=[f for f in doc['fixtures'] if f.get('assetPresetId') in specs]
 for f in hits:
  A=assess(doc,f);candidate=copy.deepcopy(doc);bf=next(q for q in candidate['fixtures'] if q['id']==f['id']);assert bf['rotation']==0;bf['rotation']=180
  B=assess(candidate,bf);bf['rotation']=0;assert candidate==doc;bf['rotation']=180
  combined=None
  if name=='HIBIKI':
   assert sha(cpath)==chash;prior=json.loads(P(cpath).read_bytes());cf=next(q for q in prior['fixtures'] if q['id']==f['id']);assert cf==f;cf['rotation']=180;combined=assess(prior,cf)
  rear=None
  if name in ('MUGI','HIBIKI'):
   ws=[w for w in doc['walls'] if 'rear' in w['id'] and w['start']['y']==w['end']['y']==0]
   w,=ws;assert mm(w['thickness'])==160 and w.get('baseOffset',0)==0 and mm(w['height'])>=1910
   assert not [o for o in doc['openings'] if o.get('hostWallId')==w['id']]
   gap=mm(f['y'])-mm(w['thickness'])/2;assert gap==270
   rear={'solidWallInnerFaceYmm':mm(w['thickness'])/2,'candidateRearClosedFaceYmm':mm(f['y']),'nominalRearAabbToWallMm':gap,'wallHostOpeningCount':0,'upperExhaustAndCeilingObstructionsNotAssessed':True,'actualAirflowRequirementUnknown':True,'trimServiceAndBaseboardUnknown':True}
  rows.append({'sample':name,'industry':industry,'nativeSHA':want,'A':A,'hypotheticalB':B,'hypotheticalBWithPriorMRSOnlyIfApplicable':combined,'candidateRearWallReference':rear})
 assert sha(path)==want
def triage(cat,k,items):
 if cat is None:return 'UNKNOWN_PRESET_HOLD'
 if cat=='lighting' or cat=='hvac':return 'separate_overhead_mount_light_ventilation_scope_HOLD'
 if cat=='furniture':return 'ordinary_furniture_use_access_scope_HOLD_not_automatic_manufacturer_door'
 if cat=='display':return 'display_loading_access_scope_HOLD_not_automatic_manufacturer_door'
 if cat in ('pos','ticketing'):return 'transaction_service_operation_scope_HOLD'
 if cat=='refrigeration':
  if k.startswith('panasonic-sar'):return 'open_display_replenishment_and_airflow_scope_HOLD'
  return 'cold_door_or_access_ventilation_source_review_HOLD'
 if cat in ('kitchen','sanitary'):return 'equipment_operation_utility_support_scope_HOLD'
 return 'UNKNOWN_CATEGORY_HOLD'
grouped=[]
for k,v in groups.items():
 cat=catMap.get(k);grouped.append({'presetId':k,'catalogCategory':cat,'count':len(v),'sampleCount':len({q['sample'] for q in v}),'samples':sorted({q['sample'] for q in v}),'actualKindSet':sorted({q['kind'] for q in v}),'modelSet':sorted({q['model'] or '' for q in v}),'triage':triage(cat,k,v),'sourceUrls':sorted({q['sourceUrl'] or '' for q in v}),'placements':v})
grouped.sort(key=lambda g:(-g['count'],g['presetId'] or ''))
assert sum(x['count'] for x in grouped)==173
catCounts=collections.Counter();triageCounts=collections.Counter()
for g in grouped:catCounts[g['catalogCategory'] or 'UNKNOWN']+=g['count'];triageCounts[g['triage']]+=g['count']
assert len(rows)==3
# Read exact HR120 Near raw POSITION bytes directly (no renderer, no guessed orientation).
p=SRC/'assets/builtin/hoshizaki-hr120bt-handle683-v0.1.0-near.glb';raw=p.read_bytes();magic,version,total,jlen,jtag=struct.unpack_from('<IIIII',raw);assert (magic,version,total,jtag)==(0x46546c67,2,len(raw),0x4e4f534a)
j=json.loads(raw[20:20+jlen]);blen,btag=struct.unpack_from('<II',raw,20+jlen);assert btag==0x004e4942 and 28+jlen+blen==len(raw);bin=raw[28+jlen:];roles={}
assert all(not any(k in n for k in ('matrix','translation','rotation','scale')) for n in j['nodes'])
for mesh in j['meshes']:
 for pr in mesh['primitives']:
  ac=j['accessors'][pr['attributes']['POSITION']];v=j['bufferViews'][ac['bufferView']];assert ac['type']=='VEC3' and ac['componentType']==5126 and not ac.get('sparse')
  pts=[struct.unpack_from('<fff',bin,v.get('byteOffset',0)+ac.get('byteOffset',0)+i*v.get('byteStride',12)) for i in range(ac['count'])]
  bounds=[[round(fn(q[k] for q in pts)*1000,6) for k in range(3)] for fn in (min,max)]
  roles[j['materials'][pr['material']]['name']]={'boundsMm':bounds,'triangles':j['accessors'][pr['indices']]['count']//3}
assert len(roles)==5 and sum(v['triangles'] for v in roles.values())==1824
door=roles['Clear coated stainless four closed doors']['boundsMm'];assert 258<door[0][2]<259 and 308<door[1][2]<309
extra=j['nodes'][-1]['extras'];assert extra['nominalBodyMm']==[1200,650,1910] and extra['closedReferenceEnvelopeMm']==[1200,683,1910] and extra['openDepthSourceOnlyMm']==1191 and extra['closedStatic'] and not extra['installationVerified']
receipt={'status':'ACTUAL_READ_ONLY_173_PRESET_GROUPS_AND_HR120BT_STATIC_SCREEN','catalogSHA':sha(catalog),'registrySHA':sha(reg),'alignmentSHA':sha(three),'priorCoveredExclusion':sorted(excluded),'unassessed173':sum(g['count'] for g in grouped),'uniquePresetCount':len(grouped),'categoryCounts':catCounts,'triageCounts':triageCounts,'groups':grouped,'selected':{'sku':'HR-120BT','sourceDrawingUrl':'https://www.epoch88.com/wp-content/item_spec/HR-120BT.pdf#page=1','manufacturerProductUrl':'https://www.hoshizaki.co.jp/p/f-refrigerator/vertical/hr-120t/','drawingNumber':'D39032','drawingCreated':'2024-09-30','manufacturerDrawingHostedByDealer':True,'directManufacturerDrawingAccess':'failed; official product confirms exact model and nominal dimensions; drawing is manufacturer-authored actual archive reference','nominalBodyMm':[1200,650,1910],'occupiedClosedMm':[1200,683,1910],'openTotalDepthRefMm':1191,'frontProjectionBeyondBodyRefMm':541,'frontExtensionBeyondClosedEnvelopeMm':508,'sideRefEachMm':58,'manufacturerOpenConservativeMm':[1316,1191],'bodyMarginApproxMm':10,'otherVentilationPipingSpaceSeparate':True,'frontIntakeTopAndRearDischargeSourceDirectionOnly':True,'notHRF120BT3NorHR120BTML':True,'rawSHA':sha(p),'rawBytes':len(raw),'roles':roles,'rows':rows},'unknownOrUnregistered':'HOLD. Catalog ID/category mapping is source membership only. Other SKU geometry, source envelope, installation, actual operations and native UI not verified. No model/fixture write.','unassessedCountAfterThisScreen':'173 historic baseline; 3 newly candidate-static-screened, 170 other direction scopes not newly processed. Not general coverage or actual native rotation.'}
for g in receipt['groups']:
 g['placementIdsBySample']={n:[p['id'] for p in g['placements'] if p['sample']==n] for n in g['samples']};del g['placements']
print(json.dumps(receipt,ensure_ascii=False,indent=2,default=float))
