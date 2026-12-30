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

specs.update({
 'hoshizaki-hr120bt-handle683':dict(model='HR-120BT',dims=(1200,683,1910),rev='0.1.0',sha='53735430e5395689eca6fd531e28046a993c663cec7e5b0b499cde383439bd64',n=118700,source='https://www.epoch88.com/wp-content/item_spec/HR-120BT.pdf',openD=1191,side=58,airFront=None,kind='manufacturer_open_exterior_reference'),
 'panasonic-sar350tvc-open-three-shelf-glass-sides':dict(model='SAR-350TVC',dims=(890,600,1500),rev='0.1.0',sha='69496f02330cc5f27808a25f33c0f9e914b7744b786f85cf754bbdee39b3696f',n=66852,source='https://panasonic.co.jp/hvac-cc/biz/products/cold-chain/item/details.php?no=SAR-350TVC',openD=None,side=None,airFront=None,kind='author_only_open_front'),
 'maruzen-bs2-126n':dict(model='BS2-126N',dims=(1200,600,800),rev='0.1.1',sha='53d8110509d3d920663c99c653059435e277d8bb334e8db836542bd4794a1c4a',n=173480,source='https://www.maruzen-kitchen.co.jp/pdf/syouninzu/BS2-126N.pdf',openD=None,side=None,airFront=None,kind='author_only_no_hinged_door'),
 'maruzen-bshd064h':dict(model='BSHD-064H',dims=(600,450,1250),rev='0.1.2',sha='f597377f21384464bc717acb8b06ffa4144dc506487a451fd807534ac3983e06',n=69696,source='https://www.maruzen-kitchen.co.jp/catalog/pdf/44516.pdf#page=2',openD=None,side=None,airFront=None,kind='author_only_no_hinged_door')})
import re,collections,copy,html
reg=SRC/'lib/verifiedImportRegistry.ts';three=SRC/'components/ThreePreview.tsx'
assert sha(reg)=='ac85554e046e645436c9800f9dfba11145546da1706b48897d4000a036ed6d8b'
assert sha(three)=='b49951800164db0e76879e3b89bce0d8e46b1e9ae5195c75eac5237ab4056154'
assert 'frontAlignment.rotation.y=Math.PI' in three.read_text()
regtext=reg.read_text()
for k,v in specs.items():
 p=SRC/'assets/builtin'/f'{k}-v{v["rev"]}-near.glb'
 assert p.stat().st_size==v['n'] and sha(p)==v['sha'] and k in regtext and v['sha'] in regtext
inputs=[
 ('East34','cafe','/tmp/cafe-asset-lane/east34.floorplan.json','a856a80286ba934b400e27ede5b79500e3bd47138ad254de30087543d8f7e11c',34,'/tmp/bs2-east34-b2-native-worker-actual-v1/output/east34-B-native.json','4ee6a940b6ac67c9ec916eff6241a6e1f4c877892be8cdd027873327db188add','B3',3,'east34'),
 ('YORU','ramen','/tmp/yoru-hierarchy-private-v1-compact1470-actual/ordinary-native.json','e85f66ab7ce5a68e66d261b12add0f8e51218c124f46802ed3e9bf2cdfc871f1',24,'/tmp/bshd-yoru-b-native-worker-actual-v1/output/yoru-B-native.json','e900b88d2b555f2ff839643c12a481e1e00ec99c6b947d2743e66e7f58104b4d','B2',2,'yoru'),
 ('MUGI','bakery','/tmp/mugi-flow/current30.floorplan.json','fbc1456089b1e93a2f6d0e686b2786abb4cb2ca394bd461a0540d9433307845b',30,'/tmp/bs2-mugi-b1-native-worker-actual-v1/output/mugi-B-native.json','fab9561a9c2053862c034472dc97d44b25b4c4ba1d0eac68b5c41fb41724e278','B2',2,'mugi'),
 ('HIBIKI','mini-super','/tmp/hibiki-h1-private-export-v1-1490-actual/ordinary-native.json','4f75a0c03c8c32809a973ccb5f258bdc26f847709778c1661032c82e2081839c',28,'/tmp/bs2-hibiki-b3-native-worker-actual-v1/output/hibiki-B-native.json','eb8d0bba8fab2c306473ddf923fc269cc9d0254387e2fd24ce0fdf25a4d713be','B4',5,'hibiki'),
 ('ATELIER','apparel','/tmp/hibiki-complete-ui-v3-fos1369-ninth-raw-A0/atelier/native.json','e6ef6fea421e53931b98c337ebdab44b599c2ebeaacd1074ecf62f44a02e6bbc',13,None,None,'current',0,None),
 ('LOCAL','convenience','/tmp/floorpoint-coverage-localmart-native.json','29fd6955f3e94f915dd76383e03dd050028fd39de8c7d4cbf42217c5e850b4e7',33,'/tmp/mrs060-native-worker-actual-v2/output/local-B-native.json','dd0b32982843184192959b3c9f47eb2148e06a387ee54ec5d02bcdc53bedaa6d','B_MRS',1,'local'),
 ('SHIORI','book-stationery','/tmp/floorpoint-coverage-shiori-native.json','19af52d43eafdd823fb705c86f57bf4bd0a8bde8314811933e0cb625a7f526bc',15,None,None,'current',0,None)]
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
catalogText=catalog.read_text();pairs=re.findall(r"\bid\s*:\s*['\"]([^'\"]+)['\"]\s*,\s*category\s*:\s*['\"]([^'\"]+)['\"]",catalogText);catMap=dict(pairs);assert len(catMap)==len(pairs)
ledger=SRC.parent/'assets/catalog/asset-ledger.csv';backlog=SRC.parent/'assets/catalog/business-asset-backlog.csv'
assert sha(ledger)=='000e405b6db84dd77c8b966c7c4c92d5ad164e8ff5a6692c9dd9e90df83ec369'
assert sha(backlog)=='06bf447fdd420629d9db9b0798da4c5fe2843cedb20a3cb805d6a9ba39fd0da0'
led={r['preset_id']:r for r in csv.DictReader(ledger.open())};bl={r['backlog_id']:r for r in csv.DictReader(backlog.open())};assert len(led)==157 and len(bl)==64
models={}
def links(d):
 tmap={t['id']:t for t in d['fixtureTypes']}; amap={a['id']:a for a in d['assets']};assert len(tmap)==len(d['fixtureTypes']) and len(amap)==len(d['assets'])
 count=collections.Counter();missing=[];unregistered=[]
 for f in d['fixtures']:
  preset=f.get('assetPresetId');t=tmap.get(f.get('fixtureTypeId'));a=amap.get(t.get('assetModelId')) if t else None
  if preset not in catMap or preset not in led:unregistered.append(f['id'])
  if not a or a.get('mimeType')!='model/gltf-binary':missing.append(f['id']);continue
  key=a['id'];token=re.fullmatch(r'builtin:(.+)-(\d+\.\d+\.\d+)-(near|mid|far)-([0-9a-f]{12})',a['storageKey']);assert token
  sku,rev,lod,short=token.groups();assert sku==preset and key=='builtin-'+sku+'-'+rev+'-'+lod+'-'+short
  if key not in models:
   p=SRC/'assets/builtin'/f'{sku}-v{rev}-{lod}.glb'
   if not p.exists() and (sku,rev,lod)==('storeexpress-lateral-showcase-90-180','0.1.2','near'):
    assert "import lateralNearUrl from '../assets/builtin/storeexpress-61-830-39-2-v0.1.2-near.glb?inline'" in (SRC/'lib/builtinAssets.ts').read_text();p=SRC/'assets/builtin/storeexpress-61-830-39-2-v0.1.2-near.glb'
   digest=sha(p);assert p.stat().st_size==a['byteLength'] and digest.startswith(short) and digest in regtext
   models[key]={'preset':sku,'revision':rev,'lod':lod,'sha256':digest,'path':str(p),'bytes':a['byteLength'],'storageKey':a['storageKey']}
  assert models[key]['storageKey']==a['storageKey'] and models[key]['bytes']==a['byteLength'];count[key]+=1
 return {'linked':sum(count.values()),'missingLinks':missing,'notInPinnedCatalogOrLedger':unregistered,'uniqueRawAssets':len(count),'assetGroups':dict(count)}
def risk(items,region,criterion):
 return sum(any(criterion(v) for k,v in item['regions'].items() if region(k)) for item in items)
def flag(v):return bool(v['floorOutsideMm2'] or v['wallHits'] or v['otherFloorHits'])
def counts(items):
 if not items:return None
 return dict(authorFrontFixtureFlags=risk(items,lambda k:k=='authored_front_hint',flag),authorSideFixtureFlags=risk(items,lambda k:k.startswith('authored_side'),flag),authorSideIndirectHitPairs=sum(len(v['otherFloorHits']) for q in items for k,v in q['regions'].items() if k.startswith('authored_side')),wallFixtureFlags=risk(items,lambda k:True,lambda v:bool(v['wallHits'])),floorOutsideFixtureFlags=risk(items,lambda k:True,lambda v:v['floorOutsideMm2']>0),manufacturerRegionFixtureFlags=risk(items,lambda k:k.startswith('manufacturer_'),flag) if any(k.startswith('manufacturer_') for q in items for k in q['regions']) else None,closedFixtureFlags=risk(items,lambda k:k=='closed',flag),anyStaticReferenceFlagged=risk(items,lambda k:True,flag))

def author_regions(d,f):
 t=next(q for q in d['fixtureTypes'] if q['id']==f['fixtureTypeId']);front,side=mm(t['frontClearance']),mm(t['sideClearance']);assert (front,side)==(900,100)
 x,y,w,z,ang=pos(f)
 return [box(x,y,w,z,ang,loc) for loc in [(-w/2,-z/2,w,z),(-w/2,-z/2-front,w,front),(-w/2-side,-z/2,side,z),(w/2,-z/2,side,z)]]
def retained_author_holds(name,d):
 fs={f['id']:f for f in d['fixtures']}
 ends=lambda suffix:next(f for f in d['fixtures'] if f['id'].endswith(suffix))
 if name=='East34':
  a,b=ends('-sink'),ends('-dish');pairs=[(i,j,area(u,v)) for i,u in enumerate(author_regions(d,a)) for j,v in enumerate(author_regions(d,b)) if area(u,v)>0]
  assert len(pairs)==1 and pairs[0][0] in (2,3) and pairs[0][1] in (2,3)
  assert pairs[0][2]==30000
  return {'kind':'author-band-to-band (not closed body)','ids':[a['id'],b['id']],'pairs':pairs}
 if name=='YORU':
  a,b=ends('-sink'),ends('-prep');pairs=[(i,j,area(u,v)) for i,u in enumerate(author_regions(d,a)) for j,v in enumerate(author_regions(d,b)) if area(u,v)>0]
  assert len(pairs)==1 and pairs[0][2]==30000
  return {'kind':'author-band-to-band (not closed body)','ids':[a['id'],b['id']],'pairs':pairs}
 if name=='MUGI':
  a,b=ends('-cart-a'),ends('-cart-b');pairs=[(i,j,area(u,v)) for i,u in enumerate(author_regions(d,a)) for j,v in enumerate(author_regions(d,b)) if area(u,v)>0]
  assert sorted(p[2] for p in pairs)==[99000,306900]
  return {'kind':'generic cart authored-reference-only (not manufacturer)','ids':[a['id'],b['id']],'pairs':pairs}
 if name=='HIBIKI':
  W,H=mm(d['project']['frontage']),mm(d['project']['depth']);out=[]
  for suffix in ('-cage-a','-stock-a','-stock-b','-freezer-back','-prep'):
   f=ends(suffix);q=author_regions(d,f)[1];outside=q[2]*q[3]-area(q,(Z,Z,W,H));ws=[(w['id'],area(q,wallbox(w))) for w in d['walls'] if w['levelId']==f['levelId'] and w.get('phase')!='demolish' and area(q,wallbox(w))>0]
   assert outside>0 and len(ws)==1
   out.append({'id':f['id'],'frontOutsideMm2':outside,'wallHits':ws})
  assert [r['frontOutsideMm2'] for r in out]==[471350,825000,825000,607200,825000]
  return {'kind':'five unassessed SKU author hint only (not manufacturer)','items':out}
 return None

def point(f,xmm,ymm):
 x,y,w,d,ang=pos(f);c=(x+w/2,y+d/2);a,b={0:(1,0),90:(0,1),180:(-1,0),270:(0,-1)}[ang];u,v=D(xmm)-w/2,D(ymm)-d/2
 return [c[0]+a*u-b*v,c[1]+b*u+a*v]
def utility(d):
 result=[]
 for f in d['fixtures']:
  model=f.get('model');t=next(t for t in d['fixtureTypes'] if t['id']==f['fixtureTypeId'])
  # Only explicitly verified manufacturer reference point sets, no actual plumbing.
  if model=='JWE-400TUC': pts=[('A hot water',135,131,None),('B drain',457,131,None)];source='D33654 2025-03-10';note='Z unknown; actual source/connection/route unknown'
  elif model=='BS2-126N':pts=[('D-left',310,355,325),('D-right',890,355,325)];source='07276 2018.8';note='CG proxy 30mm forward vs drawing; supply unknown'
  elif model=='BSHD-064H':pts=[('D',300,245,215)];source='09299 2020.7';note='official table25A vs drawing/catalog50A; no selected diameter; supply localX300 FL970 planY unknown, no supply point'
  else:continue
  assert f['assetPresetId'] in specs
  result.append({'id':f['id'],'model':model,'rotation':f['rotation'],'source':source,'points':[{'id':k,'officialXYmm':point(f,x,y),'cgProxyXYmm':point(f,x,gy) if gy is not None else None,'connectionId':None,'sourceZ':None,'doNotAutoConnect':True} for k,x,y,gy in pts],'typeUtilityMetadata':t.get('utilities'),'physicalConnectionProven':False,'note':note})
 return result
rows=[];matrix=[]
for name,industry,path,hash0,n,cpath,chash,arm,num,receiptName in inputs:
 assert sha(path)==hash0;A=json.loads(P(path).read_bytes());assert len(A['fixtures'])==n
 B=json.loads(P(cpath).read_bytes()) if cpath else A;assert not cpath or sha(cpath)==chash
 assert A['project']['id']==B['project']['id'];assert len(B['fixtures'])==n
 reconstructed=copy.deepcopy(B);changes=[]
 for a,b,inv in zip(A['fixtures'],B['fixtures'],reconstructed['fixtures']):
  assert a['id']==b['id']==inv['id']
  if a!=b:
   assert (a['rotation']+180)%360==b['rotation'];inv['rotation']=a['rotation'];assert inv==a
   changes.append({'id':a['id'],'model':a.get('model'),'before':a['rotation'],'after':b['rotation']})
 assert reconstructed==A and len(changes)==num
 la,lb=links(A),links(B);assert la==lb
 assert la['linked']==n and not la['missingLinks'] and not la['notInPinnedCatalogOrLedger']
 aa=[assess(A,f) for f in A['fixtures'] if f.get('assetPresetId') in specs];bb=[assess(B,f) for f in B['fixtures'] if f.get('assetPresetId') in specs];assert [q['id'] for q in aa]==[q['id'] for q in bb]
 ua,ub=utility(A),utility(B)
 assert [q['id'] for q in ua]==[q['id'] for q in ub]
 proof=None
 if receiptName:
  p=P(cpath).parent/(receiptName+'-receipt.json');r=json.loads(p.read_bytes());files=r['files']
  for f,info in files.items():
   q=p.parent/f;assert q.stat().st_size==info['bytes'] and sha(q)==info['sha256'],q
  assert files[receiptName+'-B-native.json']['sha256']==chash
  for f,info in files.items():
   if '-A0-' in f:
    k=f.replace('-A0-','-A1-');assert files[k]==info
  proof={'receiptPath':str(p),'receiptSHA256':sha(p),'status':r['status'],'verifiedFileCount':len(files),'scopeOnly':True,'jis':r.get('jisSvg',{}).get('status'),'fit':r.get('fitSvg',{}).get('status'),'onePlanSvgOnly':r.get('svg') is not None,'native':r['native'],'isolatedGlb':r['glb'],'previousAggregateScope':{k:v for k,v in r.get('aggregateStatic',{}).items() if k!='arms'},'privateHistoricalWitness':{k:r[k] for k in ('w5','privateH1','privateReference') if k in r}}
  if name in ['East34','YORU','MUGI']:assert proof['jis']=='PASS_JIS_SYMBOL_ONLY' and proof['fit']=='PASS_FIT_SYMBOL_ONLY'
  if name=='HIBIKI':assert proof['jis']==proof['fit']=='HOLD' and not (p.parent/'hibiki-B-jis.svg').exists() and not (p.parent/'hibiki-B-fit.svg').exists()
 planning=A['project'].get('planningReference')
 reservations=[]
 for g in planning.get('gaps',[]) if planning else []:
  assert g['state']=='unplaced-reference'
  reservations.append({'key':g['key'],'label':g['label'],'priority':g['priority'],'state':g['state'],'backlogIds':g['backlogIds'],'candidateReference':g.get('candidateReference'),'pinned1504LedgerRows':[{'id':bid,'modelStatus':bl[bid]['model_status'],'candidateModel':bl[bid]['candidate_model'],'relatedExistingPreset':bl[bid]['related_existing_preset'],'integrationStatus':bl[bid]['integration_status']} for bid in g['backlogIds']]})
 before,after=counts(aa),counts(bb)
 retainedA,retainedB=retained_author_holds(name,A),retained_author_holds(name,B)
 if retainedA and name in ('MUGI','HIBIKI'):assert retainedA==retainedB
 if retainedA and name in ('East34','YORU'):assert [p[2] for p in retainedA['pairs']]==[p[2] for p in retainedB['pairs']]
 row={'sample':name,'industry':industry,'arm':arm,'fixtures':n,'rotationChanges':len(changes),'verifiedRawLinks':la['linked'],'uniqueRawAssets':la['uniqueRawAssets'],'knownScoped':len(aa),'notAssessedHOLD':n-len(aa),'originalFrontFlags':None if before is None else before['authorFrontFixtureFlags'],'candidateFrontFlags':None if after is None else after['authorFrontFixtureFlags'],'originalWallFlags':None if before is None else before['wallFixtureFlags'],'candidateWallFlags':None if after is None else after['wallFixtureFlags'],'originalSideFlags':None if before is None else before['authorSideFixtureFlags'],'candidateSideFlags':None if after is None else after['authorSideFixtureFlags'],'originalManufacturerFlags':None if before is None else before['manufacturerRegionFixtureFlags'],'candidateManufacturerFlags':None if after is None else after['manufacturerRegionFixtureFlags'],'utilityPointCount':sum(len(q['points']) for q in ub),'nativeGapRecords':len(reservations) if planning else None,'JIS':proof['jis'] if proof else None,'fit':proof['fit'] if proof else None,'singlePlanSvgProof':proof['onePlanSvgOnly'] if proof else None}
 matrix.append(row);rows.append({'matrix':row,'originalPath':path,'originalRawSHA256':hash0,'candidatePath':cpath,'candidateRawSHA256':chash,'sameProjectId':A['project']['id'],'semanticInverseExact':True,'byteInverseNotClaimed':True,'changes':changes,'links':la,'staticBefore':before,'staticAfter':after,'retainedTargetedAuthorOnlyBefore':retainedA,'retainedTargetedAuthorOnlyAfter':retainedB,'scopedFixtures':[{'original':a,'candidate':b} for a,b in zip(aa,bb)],'sourceUtilityBefore':ua,'sourceUtilityAfter':ub,'nativePlanningReferencePresent':planning is not None,'historicalUnplacedReferences':reservations,'historicalMemos':planning.get('planningMemos',[]) if planning else [],'actualProofReadback':proof})

 # Independently prove the YORU V1 -> V2 source chain. Verify original and predecessor all artifacts,
 # not just a copied prior summary; no native or output file written.
 if name=='YORU':
  prev=P('/tmp/bs2-yoru-native-worker-actual-v1/output/yoru-B-native.json');ph='d01e6b9a3580c3f9cca97c5c1cfc0f3e6f07bbd4f2373682a61121a7269b95dc'
  assert sha(prev)==ph;P1=json.loads(prev.read_bytes());rev=copy.deepcopy(B);diff=[]
  for x,y,z in zip(P1['fixtures'],B['fixtures'],rev['fixtures']):
   assert x['id']==y['id']==z['id']
   if x!=y:
    assert x['assetPresetId']=='maruzen-bshd064h' and x['rotation']==0 and y['rotation']==180
    z['rotation']=x['rotation'];assert z==x
    diff.append(y['id'])
  assert rev==P1 and len(diff)==1
  oldr=prev.parent/'yoru-receipt.json';old=json.loads(oldr.read_bytes())
  for f,info in old['files'].items():
   q=prev.parent/f;assert q.stat().st_size==info['bytes'] and sha(q)==info['sha256']
  assert len(old['files'])==24 and old['files']['yoru-B-native.json']['sha256']==ph
  assert r['sourceNativeSha256']==ph and r['files']['yoru-A0-native.json']['sha256']==r['files']['yoru-A1-native.json']['sha256']==ph
  oldua=utility(P1);newua=utility(B);oldwash=next(q for q in oldua if q['model']=='BSHD-064H');newwash=next(q for q in newua if q['model']=='BSHD-064H')
  assert oldwash['points'][0]['officialXYmm']==[6300,495] and newwash['points'][0]['officialXYmm']==[6300,455] and oldwash['points'][0]['cgProxyXYmm']==[6300,465] and newwash['points'][0]['cgProxyXYmm']==[6300,485]
  assert next(q for q in oldua if q['model']=='BS2-126N')==next(q for q in newua if q['model']=='BS2-126N')
  assert not r['utilityReference']['pipeConnected'] and not r['utilityReference']['sourceDiameterResolved'] and not r['utilityReference']['BSHDUtilityV3Adopted']
  v1scoped=[assess(P1,f) for f in P1['fixtures'] if f.get('assetPresetId') in specs]
  v1counts=counts(v1scoped);assert v1counts['authorFrontFixtureFlags']==1 and after['authorFrontFixtureFlags']==0
  assert retained_author_holds(name,P1)==retainedB
  rows[-1]['yoruV1ToV2Chain']={'v1CandidatePath':str(prev),'v1CandidateRawSHA256':ph,'v1ReceiptSHA256':sha(oldr),'v1ArtifactReadback24':True,'v2CandidateRawSHA256':chash,'v2ReceiptSHA256':sha(p),'v2ArtifactReadback24':True,'oneAdditionalFixture':diff,'semanticInverseToV1Exact':True,'historicalV1ANDV2ArtifactsVerified':48,'oldStaticSummary':v1counts,'newStaticSummary':after,'oldUtilitySource':oldwash,'newUtilitySource':newwash,'BS2UtilityUnchanged':True,'manufacturerDiameterConflictUnresolved':True,'oldY1H1RefusalPreserved':r['privateReference']}
  assert sha(prev)==ph

 assert sha(path)==hash0 and (not cpath or sha(cpath)==chash)
assert sum(r['fixtures'] for r in matrix)==177 and sum(r['rotationChanges'] for r in matrix)==13 and len(models)==53
receipt={'status':'ACTUAL_LIGHTWEIGHT_EXACT_READ_ONLY_SEVEN_INDUSTRY_CANDIDATE_INDEX','assetsSourceRegistrySHA':sha(reg),'alignmentSourceThreeSHA':sha(three),'catalogSourceSHA':sha(catalog),'pinned1504Ledger':{'assetLedgerSHA':sha(ledger),'backlogSHA':sha(backlog),'assetRows':len(led),'backlogRows':len(bl),'notLatestBranchLedger':True},'scope':'Seven native originals plus five separate actual candidates; current ATELIER/SHIORI unchanged. No new native generation. All exact native raw source hashes before/after unchanged. Semantic inverse only; do not override original with same project ID or import as new project without explicit care. Author front900/side100 from exact types; manufacturer bounding reference versus actual swept path/required clearance separate. Conservative full rectangular wall AABB includes end caps; no physical install/airflow/route/hygiene/operation/safety or public/project change. Unknown scope HOLD. No new render/TS/browser.','sourceSpecs':specs,'matrix':matrix,'rows':rows,'globalExactRawAssets':models,'knownNoPlaced':'RTS-90STD exact asset registered, zero placed; no actual placement/fulfillment','cgOnly':'Native asset links are raw model identity only. Presentation dressing, camera, visibility and whole-scene rendering are independent; historical FOS6 inner204, ATELIER garments/route, MUGI W5 and LOCAL proxy dressing evidence not a proof for these new candidates. No old W5/H1/Y1 reused as current candidate authority. No new CG render/candidate sample stock or fulfillment asserted.'}
import sys
selector=sys.argv[1] if len(sys.argv)>1 else 'all'
if selector=='header':out={k:v for k,v in receipt.items() if k!='rows'}
elif selector=='all':out=receipt
else:out=next(r for r in rows if r['matrix']['sample']==selector)
if selector in ('header','all'):
 p=P('/tmp/fos6-inner204-material-v1/historical-stock-B-receipt.json');assert sha(p)=='ee444c022927516d0fc9fccb848a6ab6c69d3ee7a12e308d9dc013dfaeb0056f'
 q=json.loads(p.read_bytes());m=q['merchScope'];assert m['sourceNativeSha']=='7933813b078442ffeb6623f5dcc39f2ef2f07116be09251c7de7bebbce005f25' and m['sourceNativeSha'] not in [r['originalRawSHA256'] for r in rows]+[r['candidateRawSHA256'] for r in rows];assert m['actualSelectedInnerInstances']==204 and m['notStockOrSKU'] and not m['nativeMutation']
 a=P('/tmp/atelier-b2-frame4-full96-v1-actual/independent.json');assert sha(a)=='399eacd0830e44a879141a4d45c0500a0bd872dbdffa0a19cbda3d3a5a00d5f0';ar=json.loads(a.read_bytes());assert not ar['wholeQualityAdmission'] and not ar['videoAdmission'] and not ar['nativeMutation']
 arpath=P('/tmp/atelier-b2-frame4-full96-v1-actual/receipt.json');assert sha(arpath)=='ae7d0b33bb59dafe29ae587e1276d2b2a7aed81d08df82e2fad99f3db53f64e9';q2=json.loads(arpath.read_bytes());assert q2['canonicalSemanticSourceSHA']=='48951e1154206eebe98909d6b9c88cebbd54e6845fe524f685b628a105dc1066'
 out['historicalCGProofOnly']={'LOCAL':{'receiptSHA':sha(p),'sourceNativeSHA':m['sourceNativeSha'],'actualCGOnlyProps':204,'triangles':m['actualTriangleCount'],'stockOrSKU':False,'geometrySourceNotIndexedNative':True,'qualityAdmission':q['qualityAdmission']},'ATELIER':{'receiptSHA':sha(arpath),'independentSHA':sha(a),'canonicalSemanticSourceSHA':q2['canonicalSemanticSourceSHA'],'terminal':ar['terminal'],'wholeQualityAdmission':False,'videoAdmission':False,'noNewCurrentNativeBinding':True},'MUGI':next(r['actualProofReadback']['privateHistoricalWitness']['w5'] for r in rows if r['matrix']['sample']=='MUGI'),'otherSamples':'No CG-current-source qualification asserted. An absent historical render here is not evidence of no CG or missing assets.'}
 out['snapshotScope']='Pinned 2026-12-30 including verified YORU BSHD B2 e900b88...; supersedes V1 comparison row only, V1 source/receipts retained separately.'
 out['aggregate']={'priorWorkerArtifactsReadbackLatest':sum(r['actualProofReadback']['verifiedFileCount'] for r in rows if r['actualProofReadback']),'priorYoruV1WorkerArtifactsReadbackAdditional':24,'fixtures':sum(r['fixtures'] for r in matrix),'rotations':sum(r['rotationChanges'] for r in matrix),'knownPlacedScope':sum(r['knownScoped'] for r in matrix),'unassessed':sum(r['notAssessedHOLD'] for r in matrix),'manufacturerEnvelopeApplicablePlaced':sum(any(k.startswith('manufacturer_') for k in f['regions']) for r in rows for f in [q['original'] for q in r['scopedFixtures']]),'authorFrontFlaggedBeforeAfter':[sum(r[k] or 0 for r in matrix) for k in ('originalFrontFlags','candidateFrontFlags')],'wallFlaggedBeforeAfter':[sum(r[k] or 0 for r in matrix) for k in ('originalWallFlags','candidateWallFlags')],'manufacturerRegionFlaggedBeforeAfter':[sum(r[k] or 0 for r in matrix) for k in ('originalManufacturerFlags','candidateManufacturerFlags')],'sourceUtilityPoints':sum(r['utilityPointCount'] for r in matrix)}
print(json.dumps(out,ensure_ascii=False,separators=(',',':'),default=float))
