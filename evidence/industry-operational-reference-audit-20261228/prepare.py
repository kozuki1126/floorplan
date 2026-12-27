import json,hashlib,pathlib,zipfile,sys,re,math
REPO=pathlib.Path(sys.argv[1]).resolve()
STAGE=pathlib.Path(sys.argv[2]).resolve()
def sha(b):return hashlib.sha256(b).hexdigest()
def read(p):b=(REPO/p).read_bytes();return b,json.loads(b)
def pin(p,expected):b,d=read(p);assert sha(b)==expected,(p,sha(b));return b,d
def mm(v):n=round(v*1000);assert abs(v*1000-n)<1e-6;return n
srcfiles={str(p.relative_to(STAGE)):sha(p.read_bytes())for p in(STAGE/'src').rglob('*')if p.is_file()}
srcdigest=sha(json.dumps(srcfiles,sort_keys=True,separators=(',',':')).encode())
assert len(srcfiles)==1196 and srcdigest=='4b9111c3cf807cc9ebc3b43975676c5876b478aa2d7f0203b61b482eb7aaa74a'
assert srcfiles['src/lib/operationalReferenceAuditV1.ts']=='b6a3f43233cf37b0d151ef0d46e6c84f0a418b192fe824846aa50393cfaf1c3d'
plansp='evidence/fictional-bakery-foodretail-20261227/plans.json'
pb,plans=pin(plansp,'49aa1d696dccf34d2e49cc11db0f589f3eac3e823ba2412a4d1c246ef4a2b77b')
sources={};hints={};queries=[];holds=[];fronts=[]
for alias,file,h in [('MUGI','bakery.project.json','4817aac8ebdeb3add9cfdbe627c9c5989e481426449cdad2589774adf5c223b6'),('HIBIKI','food-retail.project.json','1b7fec7027a4beaf35c559b470f0f95e8a6090404cdaffeedb02930ed58a7ddd')]:
 p='evidence/fictional-bakery-foodretail-20261227/'+file
 b,d=pin(p,h);plan=plans['plans']['bakery'if alias=='MUGI'else'retail']
 assert d['version']==4 and d['project']['id']==plan['id'] and [mm(d['project'][k])for k in ('frontage','depth','ceilingHeight')]==[plan['W'],plan['D'],plan['H']]
 assert len(d['walls'])==len(plan['walls']) and len(d['openings'])==len(plan['openings'])
 for w in plan['walls']:
  x=next(k for k in d['walls']if k['id']=='wall-'+plan['id']+'-'+w[0])
  assert [mm(x[k][c])for k in ('start','end')for c in ('x','y')]+[mm(x['thickness'])]==w[2:]
 for o in plan['openings']:
  x=next(k for k in d['openings']if k['id']=='opening-'+plan['id']+'-'+o[0])
  assert x['hostWallId']=='wall-'+plan['id']+'-'+o[2] and x['kind']==o[3] and [mm(x[k])for k in ('offset','width','height','sillHeight')]==o[4:8] and x['operation']==o[8] and x.get('leafCount')==o[9]
 sources[alias]={'doc':d,'rawSHA256':h,'sourcePath':p,'routeSource':plansp,'routeSourceSHA256':sha(pb),'routeMetadata':{r[0]:{'label':r[1],'rectMm':r[2],'designMinMm':r[3]}for r in plan['routes']}}
# Archived derivative of old apparel sample; not one of current 27 selections.
ap='evidence/2026-12-25/apparel-room-east-trial-candidate/apparel-cutaway-room-east-trial.json';ab,aplan=pin(ap,'a2f538cadb03babc71009332d5a9d94d3a96d9db2620200ba25b1f4269c346e8')
zp='evidence/2026-12-26/proxy-badge-actual-apparel-A0-native-HOLD.zip';zb=(REPO/zp).read_bytes();assert sha(zb)=='d703b98a8db60ef0fe5c700a2e8e65e41a9cd96b44896d2286230cca16fb6b50'
member='actual1440-apparel-A0/apparel/1440/before.json';native=zipfile.ZipFile(REPO/zp).read(member);assert sha(native)=='e138b16106ad25956b171b68e42679def62fc181132a7264ff8c91e31245573d'
ad=json.loads(native);assert ad['version']==4 and ad['project']['planningReference']['origin']['sampleId']==aplan['id']=='apparel-cutaway-room-east-trial'
for w in aplan['roomAccessTrial']['walls']:
 x=next(k for k in ad['walls']if k['id']=='wall-'+aplan['id']+'-'+w['key'])
 assert [mm(x[k][c])for k in ('start','end')for c in ('x','y')]==w['startMm']+w['endMm'] and mm(x['thickness'])==w['thicknessMm']
for o in aplan['roomAccessTrial']['openings']:
 x=next(k for k in ad['openings']if k['id']=='opening-'+aplan['id']+'-'+o['key'])
 assert x['hostWallId']=='wall-'+aplan['id']+'-'+o['hostWallKey'] and [mm(x[k])for k in ('offset','width','height','sillHeight')]==[o[k]for k in ('offsetMm','widthMm','heightMm','sillMm')]
 assert x['kind']==o['kind'] and x['operation']==o['operation'] and x['handing']==o['handing']
sources['APPAREL-ROOM-EAST']={'doc':ad,'rawSHA256':sha(native),'sourcePath':zp+'!/'+member,'archiveSHA256':sha(zb),'routeSource':ap,'routeSourceSHA256':sha(ab),'routeMetadata':{r['key']:{'label':r['label'],'rectMm':r['rectMm'],'designMinMm':r['designMinMm'],'source':r['source']}for r in aplan['routes']}}
assert not next(o for o in ad['openings']if o['id'].endswith('stock-east-door')).get('leafCount')
# Derive projection exactly from a documented route which reaches selected centreline or face
# and covers the whole nominal cut on its tangential axis. No extrapolation through a gap.
def derive(alias,openingKey,routeKey,toward,relationship,run=True):
 s=sources[alias];d=s['doc'];o=next(o for o in d['openings']if o['id'].endswith('-'+openingKey));w=next(w for w in d['walls']if w['id']==o['hostWallId'])
 assert o['kind'] in ('door','passage') and mm(o['sillHeight'])==0 and mm(w['baseOffset'])==0
 a=[mm(w['start'][k])for k in ('x','y')];b=[mm(w['end'][k])for k in ('x','y')]
 dx,dy=b[0]-a[0],b[1]-a[1];assert bool(dx)!=bool(dy)
 tangent=0 if dx else 1;normal=1-tangent;ts=1 if b[tangent]>a[tangent]else-1
 ns=(ts if tangent==0 else -ts)*(1 if toward=='positive-normal'else-1)
 station=mm(o['offset']);width=mm(o['width']);cut=sorted([a[tangent]+ts*(station-width/2),a[tangent]+ts*(station+width/2)])
 face=a[normal]+ns*mm(w['thickness'])/2
 rr=s['routeMetadata'][routeKey]['rectMm'];lo=rr[:2];hi=[rr[0]+rr[2],rr[1]+rr[3]]
 gap=max(0,(lo[normal]-face)if ns==1 else(face-hi[normal]))
 missing=max(0,lo[tangent]-cut[0])+max(0,cut[1]-hi[tangent])
 far=hi[normal]if ns==1 else lo[normal]
 depth=(far-face)*ns
 record={'sample':alias,'openingId':o['id'],'hostWallId':w['id'],'routeKey':routeKey,'routeRectMm':rr,'relationship':relationship,'toward':toward,'worldDirection':('+'if ns==1 else'-')+('X'if normal==0 else'Y'),'cutTangentMm':cut,'wallFaceNormalMm':face,'unreservedNormalGapMm':gap,'missingTangentialCoverageMm':missing,'derivedDepthMmIfConnected':depth,'leafCountRaw':o.get('leafCount'),'operation':o['operation']}
 if gap or missing or depth<=0:
  record['status']='HOLD_ROUTE_SOURCE_NOT_CONTIGUOUS_FULL_CUT';holds.append(record);assert not run;return
 assert run
 record['request']={'levelId':w['levelId'],'openingId':o['id'],'toward':toward,'depthMm':depth,'basis':'nominal-opening-cut-from-wall-face'}
 record['status']='QUERY_NOMINAL_SOURCE_ONLY';queries.append(record)
derive('MUGI','replenish','kitchen-to-sales','negative-normal','manufacturing-to-refill route explicitly ends at partition centreline; clip to inner face')
derive('MUGI','replenish','stock-to-display','positive-normal','positive side refill band has unreserved gap from nominal face',False)
derive('MUGI','staff-door','kitchen-cross','negative-normal','side staff receiving opening and matching tangent route but face-to-route gap unreserved',False)
derive('HIBIKI','refill','back-to-floor','negative-normal','explicit replenishment route ends at partition centreline')
derive('HIBIKI','cold-refill','cold-back-to-floor','negative-normal','explicit cold replenishment route ends at partition centreline')
derive('HIBIKI','refill','rear-shop-cross','positive-normal','sales side cross route separated by gap',False)
derive('HIBIKI','cold-refill','rear-shop-cross','positive-normal','sales side cross route separated by gap',False)
derive('HIBIKI','receiving','back-cross','negative-normal','side receiving route narrower than nominal cut and not touching face',False)
stock=next(o for o in aplan['roomAccessTrial']['openings']if o['key']=='stock-east-door');assert stock['interiorRouteKey']=='stock-inner'and stock['exteriorRouteKey']=='stock-outer'
derive('APPAREL-ROOM-EAST','stock-east-door','stock-inner','positive-normal','explicit interior route key, reaches wall face; no leafCount in native archive')
derive('APPAREL-ROOM-EAST','stock-east-door','stock-outer','negative-normal','explicit exterior route key, projection subset of route rectangle; no leafCount in native archive')
# Other fictional samples are held, no inferred service opening or route.
for alias,p in [('CAFE','evidence/fictional-store-audit-20261227/cafe.floorplan.json'),('RAMEN','evidence/fictional-store-audit-20261227/ramen.floorplan.json')]:
 b,d=read(p);assert len([o for o in d['openings']if o['kind']=='door'])==1 and all(o['id'].endswith('-entry')or o['kind']=='window'for o in d['openings'])
 holds.append({'sample':alias,'sourcePath':p,'sourceSHA256':sha(b),'status':'HOLD_NO_AUTHORED_SERVICE_OR_RECEIVING_OPENING','sourceOpeningIds':[o['id']for o in d['openings']]})
p='evidence/fictional-retail-tenant-convenience-20261227/atelier-v2.floorplan.json';b,d=read(p)
rpath='evidence/fictional-retail-tenant-convenience-20261227/static-design-audit-v2.json';rb,audit=read(rpath);a=audit['stores']['atelier'];assert a['fileSha256']==sha(b)
o=next(o for o in d['openings']if o['id']=='opening-atelier-stock');w=next(w for w in d['walls']if w['id']==o['hostWallId'])
assert [mm(w['start']['y']),mm(w['thickness']),mm(o['offset']),mm(o['width'])]==[2500,120,1650,1100]
rr=next(r for r in a['routes']if r['name']=='在庫口から売場');assert rr['rectM']==[1.1,2.6,1.1,1.1]
holds.append({'sample':'ATELIER','sourcePath':p,'sourceSHA256':sha(b),'routeSource':rpath,'routeSourceSHA256':sha(rb),'openingId':o['id'],'wallFaceMm':2560,'routeRectMm':[1100,2600,1100,1100],'unreservedNormalGapMm':40,'status':'HOLD_ROUTE_SOURCE_NOT_CONTIGUOUS_FULL_CUT'})
# Old current 27 business sample descriptors only. Their explicit entryMm/source route data is
# not native hosted openings; no generation/synthetic source used.
lib=STAGE/'src/lib/businessSampleLibrary.ts';paths=re.findall(r"assets/samples/([^?]+)\?raw",lib.read_text());rows=[]
for f in paths:
 p=STAGE/'assets/samples'/f;q=json.loads(p.read_bytes());rows.extend(q['scenes']if 'scenes'in q else[q])
assert len(rows)==27 and all(not d.get('walls')and not d.get('openings')and not d.get('roomAccessTrial')for d in rows)
holds.append({'sample':'CURRENT_27_BUILTIN_BUSINESS_SAMPLE_DESCRIPTORS','sourceLibrarySHA256':sha(lib.read_bytes()),'descriptorCount':27,'ids':[r['id']for r in rows],'status':'HOLD_NO_AUTHORED_OPENING_SOURCE','note':'entryMm/route descriptors alone, do not invent native wall/opening.'})
# Explicit native front reference queries. These known product front conventions are selected only
# to ask if the two source positions oppose; do not infer an actual operating face from unrelated models.
def pair(alias,keys,revisions,role):
 d=sources[alias]['doc'];refs=[]
 for k,rev in zip(keys,revisions):
  f=next(f for f in d['fixtures']if f['id'].endswith('-'+k));t=next(t for t in d['fixtureTypes']if t['id']==f['fixtureTypeId'])
  assert t['assetModelId'].startswith('builtin-'+f['assetPresetId']+'-'+rev+'-near-')
  refs.append({'fixtureId':f['id'],'presetId':f['assetPresetId'],'revision':rev,'basis':'registered-native-plan-negative-y-reference'})
 fronts.append({'sample':alias,'sourceRole':role,'request':{'levelId':'level_ground','first':refs[0],'second':refs[1]}})
pair('MUGI',['fridge','proofer'],['0.1.0','0.1.2'],'closed service-face reference HR-120BT/MBKH-4E; old rotations both0, no opposite front inferred')
pair('HIBIKI',['freezer-shop','chilled-1'],['0.1.0','0.1.0'],'closed frost/cold merchandising front references MRS060/SAR350, old rotations both90; no opposed pair inferred')
holds.append({'sample':'MUGI','status':'HOLD_NO_CONFIRMED_OPPOSING_SINGLE_FRONT_PAIR','note':'prep worktable vs NKB geometric directions may oppose across registered partition; worktable no single operating front basis, wall separation, do not select for area comparison'})
holds.append({'sample':'HIBIKI','status':'HOLD_OTHER_FRONT_BASIS','note':'double-sided KZ gondolas/island and NKB backing/merchandising reference do not define a unique opposing operational front. No invented pair.'})
holds.append({'sample':'APPAREL-ROOM-EAST','status':'HOLD_NO_CONFIRMED_OPPOSING_SINGLE_FRONT_PAIR','note':'stock shelves original same direction and multi-sided storage items; no selected opposing front.'})
# Independent orientation source reference, separate from pure opposing module output.
def b(f):
 x,y,w,d=(f[k]*1000 for k in ('x','y','width','depth'));return [x,y,x+w,y+d]if f['rotation']%180==0 else[x+(w-d)/2,y+(d-w)/2,x+(w+d)/2,y+(d+w)/2]
def clean(x):return round(x,6)
orientation=[]
for alias,k,expected,wall,route in [('MUGI','fridge',0,80,None),('MUGI','proofer',0,80,None),('HIBIKI','freezer-shop',90,12720,'cold-front'),('HIBIKI','chilled-1',90,12720,'cold-front'),('HIBIKI','chilled-2',90,12720,'cold-front')]:
 s=sources[alias];d=s['doc'];f=next(f for f in d['fixtures']if f['id'].endswith('-'+k));t=next(t for t in d['fixtureTypes']if t['id']==f['fixtureTypeId']);assert f['rotation']==expected and t['frontClearance']==.9
 box=b(f);gap=box[1]-wall if expected==0 else wall-box[2];row={'sample':alias,'fixtureId':f['id'],'model':f['model'],'closedAabbMm':list(map(clean,box)),'rotation':expected,'sourceNativeFrontDirection':'-Y'if expected==0 else'+X','frontToInnerWallMm':clean(gap),'genericFrontReferenceMm':900,'shortfallToGenericFrontMm':clean(900-gap),'scope':'independent authored reference orientation and box geometry, not real operation/installation. Not opposing module area result.'}
 if route:
  rr=s['routeMetadata'][route]['rectMm'];row['routeRectMm']=rr;row['routeAtRearSideGapMm']=clean(box[0]-(rr[0]+rr[2]))
 if k=='freezer-shop':
  assert clean(gap)==326.5;row['MRSOpenPoseSameRearDatumExtensionMm']=518.5;row['conditionalPenetrationPastInnerWallMm']=clean(518.5-gap);row['sourceReference']='official MRS-060FWSR2-15 2025-03-28 drawing closed50+600+93.5; open50+600+612, not actual swing; earlier LOCAL MART observation independent.'
 orientation.append(row)
print(json.dumps({'sourcePin':{'count':len(srcfiles),'digest':srcdigest,'moduleSHA256':srcfiles['src/lib/operationalReferenceAuditV1.ts']},'sources':sources,'projectionQueries':queries,'holds':holds,'frontQueries':fronts,'orientationReferences':orientation},ensure_ascii=False))
