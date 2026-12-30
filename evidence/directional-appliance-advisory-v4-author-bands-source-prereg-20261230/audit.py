import pathlib,json,hashlib
from decimal import Decimal as D
P=pathlib.Path;SRC=P('/tmp/floorplan-combined1504-initial-actual/candidate/src')
sha=lambda p:hashlib.sha256(P(p).read_bytes()).hexdigest()
mm=lambda x:D(str(x))*1000; Z=D(0)
specs={
 'panasonic-sar350tvc-open-three-shelf-glass-sides':('SAR-350TVC','パナソニック','fridge','refrigerated-open-three-shelf-glass-sides-reference','0.1.0',(890,600,1500),'69496f02330cc5f27808a25f33c0f9e914b7744b786f85cf754bbdee39b3696f',66852,'https://panasonic.co.jp/hvac-cc/biz/products/cold-chain/item/details.php?no=SAR-350TVC'),
 'maruzen-bs2-126n':('BS2-126N','マルゼン','custom','sink-double-no-backguard','0.1.1',(1200,600,800),'53d8110509d3d920663c99c653059435e277d8bb334e8db836542bd4794a1c4a',173480,'https://www.maruzen-kitchen.co.jp/pdf/syouninzu/BS2-126N.pdf'),
 'maruzen-bshd064h':('BSHD-064H','マルゼン','custom','handwash-dispenser-stand','0.1.2',(600,450,1250),'f597377f21384464bc717acb8b06ffa4144dc506487a451fd807534ac3983e06',69696,'https://www.maruzen-kitchen.co.jp/catalog/pdf/44516.pdf#page=2')}
inputs=[
 ('East34','A0','/tmp/cafe-asset-lane/east34.floorplan.json','a856a80286ba934b400e27ede5b79500e3bd47138ad254de30087543d8f7e11c'),
 ('East34','B3','/tmp/bs2-east34-b2-native-worker-actual-v1/output/east34-B-native.json','4ee6a940b6ac67c9ec916eff6241a6e1f4c877892be8cdd027873327db188add'),
 ('YORU','A0','/tmp/yoru-hierarchy-private-v1-compact1470-actual/ordinary-native.json','e85f66ab7ce5a68e66d261b12add0f8e51218c124f46802ed3e9bf2cdfc871f1'),
 ('YORU','B_bs2','/tmp/bs2-yoru-native-worker-actual-v1/output/yoru-B-native.json','d01e6b9a3580c3f9cca97c5c1cfc0f3e6f07bbd4f2373682a61121a7269b95dc'),
 ('HIBIKI','A0','/tmp/hibiki-h1-private-export-v1-1490-actual/ordinary-native.json','4f75a0c03c8c32809a973ccb5f258bdc26f847709778c1661032c82e2081839c'),
 ('HIBIKI','B3','/tmp/sar350tvc-hibiki-b2-native-worker-actual-v1/output/hibiki-B-native.json','505e0d131affad65c38056d081c84d64799442edd479c6aed32bd8d9348544ca'),
 ('LOCAL','A0','/tmp/floorpoint-coverage-localmart-native.json','29fd6955f3e94f915dd76383e03dd050028fd39de8c7d4cbf42217c5e850b4e7'),
 ('LOCAL','B_mrs','/tmp/mrs060-oriented-sample-candidate-v1/local-mart-mrs060-orientation-v1.floorplan.json','dd0b32982843184192959b3c9f47eb2148e06a387ee54ec5d02bcdc53bedaa6d'),
 ('MUGI','A0','/tmp/mugi-flow/current30.floorplan.json','fbc1456089b1e93a2f6d0e686b2786abb4cb2ca394bd461a0540d9433307845b'),
 ('MUGI','B_hr','/tmp/hr120bt-mugi-native-worker-actual-v1/output/mugi-B-native.json','5505e1c16bf0edde73fce80f63c37664fa033d644b1f292ca3a15c2d44d60846'),
]
reg=SRC/'lib/verifiedImportRegistry.ts';assert sha(reg)=='ac85554e046e645436c9800f9dfba11145546da1706b48897d4000a036ed6d8b'
for preset,s in specs.items():
 p=SRC/'assets/builtin'/f'{preset}-v{s[4]}-near.glb';assert sha(p)==s[6] and p.stat().st_size==s[7] and s[6] in reg.read_text()
def area(a,b):return max(Z,min(a[0]+a[2],b[0]+b[2])-max(a[0],b[0]))*max(Z,min(a[1]+a[3],b[1]+b[3])-max(a[1],b[1]))
def box(f,local):
 x,y,w,d=map(mm,(f['x'],f['y'],f['width'],f['depth']));c=(x+w/2,y+d/2);xx,yy,ww,dd=local
 a,b={0:(1,0),90:(0,1),180:(-1,0),270:(0,-1)}[f['rotation']]
 pts=[(c[0]+a*q-b*r,c[1]+b*q+a*r) for q in [xx,xx+ww] for r in [yy,yy+dd]]
 xmin,xmax=min(q[0] for q in pts),max(q[0] for q in pts);ymin,ymax=min(q[1] for q in pts),max(q[1] for q in pts)
 return (xmin,ymin,xmax-xmin,ymax-ymin)
def closed(f):
 w,d=mm(f['width']),mm(f['depth']);return box(f,(-w/2,-d/2,w,d))
def wallbox(w):
 x,y=map(mm,(w['start']['x'],w['start']['y']));xx,yy=map(mm,(w['end']['x'],w['end']['y']));t=mm(w['thickness'])/2;assert (x==xx)!=(y==yy)
 return (min(x,xx)-t,min(y,yy)-t,abs(xx-x)+2*t,abs(yy-y)+2*t)
rows=[]
for n,arm,p,want in inputs:
 assert sha(p)==want;doc=json.loads(P(p).read_bytes());fp=doc['project']['footprint'];assert fp['schemaVersion']==4 and fp['coordinateUnit']=='m' and not fp['levelOverrides'];rg,=fp['base']['regions'];assert not rg['holes'];W,H=mm(doc['project']['frontage']),mm(doc['project']['depth']);assert {(mm(v['x']),mm(v['y'])) for v in rg['outer']['points']}=={(Z,Z),(W,Z),(W,H),(Z,H)} and not doc['obstacles'] and not doc['verticalConnections']
 for f in doc['fixtures']:
  spec=specs.get(f.get('assetPresetId'))
  if not spec:continue
  model,maker,kind,shape,rev,dims,digest,size,url=spec
  assert (f['model'],f['manufacturer'],f['kind'],f['shapeKey'],f['sourceUrl'],f['placementMode'],f['phase'])==(model,maker,kind,shape,url,'floor','new')
  assert tuple(mm(f[k]) for k in ('width','depth','height'))==dims
  t,=[q for q in doc['fixtureTypes'] if q['id']==f['fixtureTypeId']];a,=[q for q in doc['assets'] if q['id']==t['assetModelId']]
  token=f['assetPresetId']+'-'+rev+'-near-'+digest[:12]
  assert (a['id'],a['storageKey'],a['byteLength'])==('builtin-'+token,'builtin:'+token,size)
  w,d=mm(f['width']),mm(f['depth']);front,side=mm(t['frontClearance']),mm(t['sideClearance']);assert front==900 and side==100
  body={'closed':(-w/2,-d/2,w,d),'author-front':(-w/2,-d/2-front,w,front),'author-side-left':(-w/2-side,-d/2,side,d),'author-side-right':(w/2,-d/2,side,d)}
  other=[(q['id'],closed(q)) for q in doc['fixtures'] if q['id']!=f['id'] and q['levelId']==f['levelId'] and q.get('placementMode') in (None,'floor') and q.get('phase')!='demolish']
  walls=[(q['id'],wallbox(q)) for q in doc['walls'] if q['levelId']==f['levelId'] and q.get('phase')!='demolish']
  out={}
  for name,local in body.items():
   r=box(f,local);hits=lambda bs:[{'id':i,'areaMm2':area(r,q)} for i,q in bs if area(r,q)>0]
   out[name]={'boundsMm':r,'outsideFloorMm2':r[2]*r[3]-area(r,(Z,Z,W,H)),'wallHits':hits(walls),'otherFloorHits':hits(other)}
  rows.append({'sample':n,'arm':arm,'nativeSHA':want,'id':f['id'],'model':model,'heading':f['rotation'],'otherFloorCount':len(other),'wallCount':len(walls),'regions':out,'sourceManufacturerFrontMinimum':None,'manufacturerHingedEnvelope':None,'scope':'author hint only; open-front or no-hinged-door source, not operation/hygiene/ventilation/safety'})
 assert sha(p)==want
print(json.dumps({'status':'READ_ONLY_AUTHOR_BAND_ACTUAL_NATIVE_SOURCE_ROSTER','specs':specs,'rows':rows,'scope':'exact existing native A0/candidate records; no new rotation and no broad PASS; manufacturer front minimum not established for these 3 SKUs; author 900/100 hints separate; no geometric or runtime write'},ensure_ascii=False,indent=2,default=float))
