import pathlib,hashlib,json,csv,io
from decimal import Decimal as D
P=pathlib.Path; SRC=P('/tmp/floorplan-combined1504-initial-actual/candidate/src')
sha=lambda p:hashlib.sha256(P(p).read_bytes()).hexdigest()
mm=lambda x:D(str(x))*1000
Z=D(0)
specs={
 'galilei-mrs060fwsr2-15-closed-rear7435-reference':dict(model='MRS-060FWSR2-15',dims=(602,'743.5',1500),rev='0.1.0',sha='c2494bf24e7d745aeb8c8f8ee2dc00d6f93c964263335c87efbb760f443703ff',n=41032,source='https://www.galilei.co.jp/Files/siyozu/MRS-060FWSR2-15.pdf',openD=1262,side=227,airFront=None,kind='manufacturer_open_exterior_reference'),
 'hoshizaki-rt120mncgml':dict(model='RT-120MNCG-ML',dims=(1200,626,800),rev='0.1.2',sha='807cd04e8f52a852620196042e3b391fbf087951faaf7ab3d270c92e98778921',n=104100,source='https://www.hoshizaki.co.jp/dimensions/RT-120MNCG-ML_D22287.PDF#page=1',openD=1007,side=146,airFront=None,kind='manufacturer_open_exterior_reference'),
 'hoshizaki-rts90std-front459':dict(model='RTS-90STD',dims=(900,459,800),rev='0.1.2',sha='e1e1e298b2189ca1edc0df56f2ef1a33ba174ea2bd3c51304c6aabeb847bcbfb',n=108428,source='https://pro-chubo.com/cps/manual/m/55201.pdf#page=33',openD=None,side=None,airFront=500,kind='manufacturer_front_intake_and_outlet_band'),
 'hoshizaki-jwe400tuc':dict(model='JWE-400TUC',dims=(600,600,800),rev='0.1.2',sha='0a858b39a2e29f69df2eb4868697a1fd8f1f13d2fd0075dcf180779221399cb6',n=106360,source='https://www.hoshizaki.co.jp/dimensions/JWE-400TUC_D33654.PDF',openD=991,side=0,airFront=None,kind='manufacturer_open_exterior_reference'),
}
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
rows=[];matrix=[]
for n,industry,path,hash0,count,cpath,chash,targets in inputs:
 assert sha(path)==hash0;A=json.loads(P(path).read_bytes());assert len(A['fixtures'])==count
 hits=[f for f in A['fixtures'] if f.get('assetPresetId') in specs]
 assert {f['id'] for f in hits}==set(targets)
 if cpath:
  assert sha(cpath)==chash;B=json.loads(P(cpath).read_bytes());compare=json.loads(P(path).read_bytes())
  for f in compare['fixtures']:
   if f['id'] in targets:f['rotation']=(f['rotation']+180)%360
  assert B==compare
 else:B=None
 scope=[{'A':assess(A,f),'B':assess(B,next(q for q in B['fixtures'] if q['id']==f['id']))} for f in hits] if B else []
 def risk(items,region):
  return sum(any((v['floorOutsideMm2']>0 or v['wallHits'] or v['otherFloorHits']) for k,v in item['regions'].items() if region(k)) for item in items)
 mk=lambda r:r.startswith('manufacturer_')
 au=lambda r:r.startswith('authored_')
 a=[q['A'] for q in scope];b=[q['B'] for q in scope]
 other=A['fixtures'];without_ids=[q['id'] for q in other if not q.get('assetPresetId')]
 counts={v['model']:sum(q['assetPresetId']==k for q in hits) for k,v in specs.items()}
 row={'industry':industry,'sample':n,'total':count,'known_assessed':len(hits),'unknown_not_assessed_HOLD':count-len(hits),'missing_preset_id_HOLD':len(without_ids),'original_manufacturer_region_flagged':risk(a,mk) if scope else None,'candidate_manufacturer_region_flagged':risk(b,mk) if scope else None,'original_authored_hint_flagged':risk(a,au) if scope else None,'candidate_authored_hint_flagged':risk(b,au) if scope else None,**counts}
 matrix.append(row);rows.append({'matrix':row,'originalSha256':hash0,'candidateSha256':chash,'noPresetIdFixtureIds':without_ids,'actualKnownCandidateRotationOnly':bool(B) if B else None,'scope':scope,'unknownScope':'HOLD; no assessed known SKU means not assessed, not clear; other IDs not proven unregistered'})
 assert sha(path)==hash0 and (not cpath or sha(cpath)==chash)
assert sum(r['total'] for r in matrix)==177 and sum(r['known_assessed'] for r in matrix)==4
assert sum(r['RTS-90STD'] for r in matrix)==0
receipt={'status':'ACTUAL_READ_ONLY_7_NATIVE_4_SKU_SCOPE_ONLY','sourceAlignmentSHA':sha(three),'sourceRegistrySHA':sha(reg),'sourceSpecs':specs,'rows':rows,'registeredButUnplaced':'RTS-90STD exists as exact verified registry/asset Near but zero placed in seven originals; previous optional East34 provisional [6900,250,900,459] rot180 + manual 500mm front band [6900,709,900,500] not native placement; manufacturer open travel unknown, not zero','outsideEast34HibikiLocal':'No placement of any of these four exact SKUs in other four samples; no confirmed additional candidate within this scope. Other fixture kinds not assessed or ruled out.','unknownOrUnregistered':'HOLD. Missing id counted separately; presence does not itself prove registration or manufacturer envelope. No installation, operation, airflow, route, public or actual app claim.','nativeMutation':False}
print(json.dumps(receipt,ensure_ascii=False,indent=2,default=float))
