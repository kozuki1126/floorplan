from pathlib import Path
import json,re,hashlib,struct,copy,math
root=Path('/workspace/scratch/ccdb7c42ce26/floorplan-recovered-repo')
orig=root/'evidence/fictional-bakery-foodretail-20261227/food-retail.project.json'
raw=orig.read_bytes();assert hashlib.sha256(raw).hexdigest()=='1b7fec7027a4beaf35c559b470f0f95e8a6090404cdaffeedb02930ed58a7ddd'
d=json.loads(raw);source=(root/'src/data/fixtureAssets.ts').read_text();builtin=(root/'src/lib/builtinAssets.ts').read_text()
W,D,H=7200,9600,2800
slug='fictional-retail-shiori-margin-20261228'; mm=lambda x:x/1000
# name, preset identity, occupied lower-left plan mm, rotation; all axis-aligned static stock.
rows=[
('stock-1','okamura-6h75lg-za75-single1240',400,300,180),
('stock-2','okamura-6h75lg-za75-single1240',1900,300,180),
('packing-table','ikea-norden-70422394-white-one-leaf',3500,300,0),
('books-left-1','ikea-billy-80-202',130,3000,90),
('books-left-2','ikea-billy-80-202',130,3900,90),
('books-left-3','ikea-billy-80-202',130,4800,90),
('books-left-4','ikea-billy-80-202',130,5700,90),
('stationery-right-1','ikea-kallax-20351884-white-upright',6680,3000,270),
('stationery-right-2','ikea-kallax-20351884-white-upright',6680,3900,270),
('pen-case','storeexpress-lateral-showcase-90-180',6651,4700,270),
('books-right','ikea-billy-80-202',6790,5700,270),
('new-books-table','ikea-norden-70422394-white-one-leaf',2850,4000,0),
('stationery-table','ikea-norden-70422394-white-one-leaf',2850,5400,0),
('checkout','storeexpress-61-830-18-1-white-smalltop-open-h1100',1600,7800,0),
('small-items','storeexpress-61-778-61-2-black-net-basket-three-tier',3500,8000,0)]
walls=[('rear','背面外壁',0,0,W,0,160),('left','左外壁・固定下地未確認',0,0,0,D,160),('right','右外壁・固定下地未確認',W,0,W,D,160),('front','正面外壁',0,D,W,D,160),('partition','バックヤード間仕切',0,2600,W,2600,120)]
openings=[('main-entry','主入口', 'front','door',5500,1800,2200,0,'sliding',2),('glass-left','左ショーウインドウ','front','window',1900,2200,1900,400,'fixed',1),('glass-right','右ショーウインドウ','front','window',6800,600,1900,400,'fixed',1),('stock-door','搬入補充開口','partition','passage',6000,1200,2100,0,'none',1),('receiving-door','側面搬入口','right','door',1300,1200,2100,0,'sliding',2)]
zones=[('stock','storage','在庫・包装作業',200,200,6800,2300,'#a8a29a'),('sales','sales','書籍・文具売場',200,2800,6800,3700,'#e9c46a'),('queue','queue','会計待ち',1300,6500,1800,1200,'#d5d8cf'),('checkout','checkout','会計・スタッフ側',1100,7700,2200,1700,'#8fa9d8'),('small-items','display','小物陳列（空）',3400,7700,800,1100,'#f1d9a0'),('entrance','entrance','入口・退店',4300,7600,2700,1800,'#7fb7a8')]
routes=[('back-cross',[200,1350,6800,1150],1000),('stock-door',[5400,1300,1200,1600],1200),('rear-cross',[500,2800,6000,1100],1000),('west-reading',[500,3900,2200,2600],1200),('east-reading',[4000,3900,2500,2600],1200),('front-cross',[3300,6500,3700,1100],1000),('entry',[4600,7600,1800,1950],1200),('queue',[1500,6500,1400,1200],1200),('staff',[1100,8400,2200,1000],900)]
# Physical geometry only; no operation/clearance certification.
rect=lambda x,y,w,h:[x,y,w,h]
def inter(a,b):return max(0,min(a[0]+a[2],b[0]+b[2])-max(a[0],b[0]))*max(0,min(a[1]+a[3],b[1]+b[3])-max(a[1],b[1]))
def inside(a,b):return a[0]>=b[0] and a[1]>=b[1] and a[0]+a[2]<=b[0]+b[2] and a[1]+a[3]<=b[1]+b[3]
def field(block,key):
 m=re.search(r"\b"+key+r":\s*'([^']*)'",block);assert m,(key,block);return m.group(1)
def number(block,key):
 m=re.search(r"\b"+key+r":\s*(\d+)",block);assert m,(key,block);return int(m.group(1))
pinned={}
for pid in sorted({x[1] for x in rows}):
 # Exact quoted preset identity in list object, not profile/map; block has source note.
 m=re.search(r"\{\s*id:\s*'"+re.escape(pid)+r"'[\s\S]*?sourceNote:\s*'[^']*'\s*,?\s*\}",source);assert m,pid
 block=m.group(0)
 profile=re.search(r"'"+re.escape(pid)+r"':\s*\{\s*shapeKey:\s*'([^']+)',\s*placementMode:\s*'([^']+)'",source);assert profile and profile.group(2)=='floor'
 rec=re.search(r"record\('"+re.escape(pid)+r"','near','([^']+)',(\w+)(?:,'([^']+)')?\)",builtin);assert rec,pid
 imp=re.search(r"import "+rec.group(2)+r" from '\.\./assets/builtin/([^']+)\?inline'",builtin);assert imp,pid
 fn=imp.group(1);p=root/'src/assets/builtin'/fn;blob=p.read_bytes();sha=hashlib.sha256(blob).hexdigest()
 rev=re.search(r'-v(\d+\.\d+\.\d+)-near\.glb$',fn).group(1);assert not rec.group(3) or rec.group(3)==rev
 token=f'{pid}-{rev}-near-{sha[:12]}';j=json.loads(blob[20:20+struct.unpack_from('<I',blob,12)[0]])
 assert not j.get('images') and not j.get('textures'),pid
 tris=sum(j['accessors'][q.get('indices',q['attributes']['POSITION'])]['count']//3 for m in j['meshes'] for q in m['primitives'] if q.get('mode',4)==4)
 info={k:field(block,k) for k in ['label','manufacturer','model','kind','color','sourceUrl','sourceNote']};whd=[number(block,k) for k in ['widthMm','depthMm','heightMm']]
 asset={'id':'builtin-'+token,'name':rec.group(1),'mimeType':'model/gltf-binary','storageKey':'builtin:'+token,'byteLength':len(blob),'updatedAt':'2026-12-23T00:00:00.000Z'}
 pinned[pid]={'presetId':pid,'source':info,'wdhMm':whd,'shapeKey':profile.group(1),'asset':asset,'nearSha256':sha,'nearPath':str(p.relative_to(root)),'triangles':tris}
fixtures=[];types=[];audit=[]
for key,pid,rx,ry,ro in rows:
 p=pinned[pid];w,de,h=p['wdhMm'];rw,rd=(de,w) if ro%180 else (w,de);r=[rx,ry,rw,rd]
 assert inside(r,[80,80,W-160,D-160]),key
 x=rx+(rw-w)/2;y=ry+(rd-de)/2
 id='fixture-'+slug+'-'+key;t='type-'+id;v=p['source']
 f={'id':id,'name':v['label'],'kind':v['kind'],'levelId':'level_ground','assetPresetId':pid,'manufacturer':v['manufacturer'],'model':v['model'],'sourceUrl':v['sourceUrl'],'shapeKey':p['shapeKey'],'placementMode':'floor','x':mm(x),'y':mm(y),'width':mm(w),'depth':mm(de),'height':mm(h),'rotation':ro,'color':v['color'],'fixtureTypeId':t,'phase':'new','locked':False}
 fixtures.append(f);types.append({'id':t,'name':v['label'],'manufacturer':v['manufacturer'],'model':v['model'],'width':mm(w),'depth':mm(de),'height':mm(h),'assetModelId':p['asset']['id'],'frontClearance':0.9,'sideClearance':0.1,'utilities':[]})
 audit.append({'id':id,'key':key,'presetId':pid,'rectMm':r,'nominalMm':[w,de,h],'rotation':ro,'sourceAssetId':p['asset']['id'],'nearSha256':p['nearSha256'],'rawTriangles':p['triangles']})
for i,a in enumerate(audit):
 for b in audit[i+1:]:assert inter(a['rectMm'],b['rectMm'])==0,(a['key'],b['key'])
wr=[]
for key,name,x1,y1,x2,y2,t in walls:
 r=[x1-t/2,min(y1,y2),t,abs(y2-y1)] if x1==x2 else [min(x1,x2),y1-t/2,abs(x2-x1),t]
 wr.append((key,r))
 for a in audit:assert inter(a['rectMm'],r)==0,(a['key'],key)
for i,z in enumerate(zones):
 for b in zones[i+1:]:assert inter(list(z[3:7]),list(b[3:7]))==0,(z[0],b[0])
for key,r,target in routes:
 assert inside(r,[80,80,W-160,D-120]) and min(r[2:])>=target,(key,r,target)
 for a in audit:assert inter(a['rectMm'],r)==0,(a['key'],key)
for wall in walls:
 o=sorted([x for x in openings if x[2]==wall[0]],key=lambda x:x[4]);length=math.hypot(wall[4]-wall[2],wall[5]-wall[3])
 for i,x in enumerate(o):
  assert x[4]-x[5]/2>=0 and x[4]+x[5]/2<=length and x[6]+x[7]<=H,x
  if i:assert o[i-1][4]+o[i-1][5]/2<=x[4]-x[5]/2,(o[i-1],x)
# Canonical v4 shape authored from existing schema, no claim of native parser actual yet.
d['project']={
 'id':slug,'name':'栞と余白 SHIORI & MARGIN｜書籍・文具専門店','storeType':'retail','frontage':mm(W),'depth':mm(D),
 'footprint':{'schemaVersion':4,'coordinateUnit':'m','base':{'id':'fps-shiori-20261228','regions':[{'id':'fpr-shiori-20261228','outer':{'id':'ring-shiori-20261228','points':[{'x':0,'y':0},{'x':mm(W),'y':0},{'x':mm(W),'y':mm(D)},{'x':0,'y':mm(D)}]},'holes':[]}]},'levelOverrides':[]},
 'ceilingHeight':mm(H),'floorElevation':0,'floorFinish':'oak',
 'facade':{**d['project']['facade'],'style':'heritage','materialPreset':'timber','preferredBayWidth':1.2,'maximumBayWidth':1.5,'awningProjection':0.3,'signBandHeight':0.5,'signText':'SHIORI & MARGIN','signIllumination':'none','signLetterHeight':0.26,'targetGlazingRatio':0.48,'frameColor':'#31433e','panelColor':'#e8dfcf','accentColor':'#57715e','glassTint':'#b8c8c2'},
 'expectedCustomers':60,'staffCount':2,'budgetYen':6500000,'aisleWidth':1.2,
 'notes':'架空の書籍・文具専門店。販売点数・予算・スタッフは計画仮定、実店舗や施工認証なし。商品無し・既登録静止SKUのみ。BILLY 5台/KALLAX 2台はメーカー壁固定必須、固定状態/下地/商用荷重未確認。本棚合計の実冊数、紙重量、耐震/転倒防止、文具陳列、閉扉ガラス・錠、陳列台の載置支持、会計POS/包装、搬入/避難/照明/電気/空調・トイレ未確定。天井形状・照明設備未登録、CG演出は別。通路矩形は幾何計画目標のみ、法適合/実移動/作業を認証しない。価格未確認をゼロにしない。'}
d['levels']=[{'id':'level_ground','name':'1階','elevation':0,'height':mm(H),'locked':False}];d['verticalConnections']=[]
d['zones']=[{'id':'zone-'+slug+'-'+k,'name':name,'kind':kind,'levelId':'level_ground','x':mm(x),'y':mm(y),'width':mm(w),'depth':mm(h),'color':color,'locked':False,'required':False,'notes':'架空用途・物理認証なし'} for k,kind,name,x,y,w,h,color in zones]
d['walls']=[{'id':'wall-'+slug+'-'+k,'name':n,'levelId':'level_ground','start':{'x':mm(x1),'y':mm(y1)},'end':{'x':mm(x2),'y':mm(y2)},'thickness':mm(t),'height':mm(H),'baseOffset':0,'materialId':'mat_wall_white','phase':'new','locked':False} for k,n,x1,y1,x2,y2,t in walls]
d['openings']=[{'id':'opening-'+slug+'-'+k,'name':n,'kind':kind,'hostWallId':'wall-'+slug+'-'+host,'offset':mm(off),'width':mm(w),'height':mm(h),'sillHeight':mm(sill),'handing':'left','operation':op,'leafCount':leaves,'locked':False} for k,n,host,kind,off,w,h,sill,op,leaves in openings]
d['ceilings']=[];d['fixtures']=fixtures;d['fixtureTypes']=types;d['obstacles']=[];d['assets']=[pinned[pid]['asset'] for pid in dict.fromkeys(x[1] for x in rows)];d['underlays']=[];d['updatedAt']='2026-12-28T12:00:00.000Z'
assert len(fixtures)==15 and len(d['assets'])==7
gaps=[
 {'key':'book-shelf-fixed','priority':'P0','requirement':'BILLY5/KALLAX2 mandatory wall anchoring and commercial load/anti-tip design','state':'unverified-not-fulfilled','fixtureRefs':['books-left-1','books-left-2','books-left-3','books-left-4','books-right','stationery-right-1','stationery-right-2'],'source':'manufacturer existing SKU; no anchor modeled'},
 {'key':'book-capacity','priority':'P0','requirement':'book-format/spine/accommodated widths and shelf load/capacity, book-front display','state':'unplaced-no-stock-quantity','source':'not sourced'},
 {'key':'stationery-planogram','priority':'P0','requirement':'peg/slatwall, pen compartments, stationery stock and labels','state':'unplaced-no-product','source':'not sourced; generic basket/cube not equivalent'},
 {'key':'checkout-pos-wrapping','priority':'P0','requirement':'POS, barcode, label/receipt printer, packaging work and cable support','state':'unplaced-no-support-certified','source':'BL005/029 counter body only; no device on top'},
 {'key':'lighting-ceiling','priority':'P1','requirement':'ceiling, display color rendition, signage/lighting/switching and electrical','state':'unplaced-no-host/photometry','source':'no ceiling mount inference'},
 {'key':'glass-lock-stock','priority':'P1','requirement':'glass showcase door swing/key operation/security and staff replenishment capacity','state':'unverified','source':'closed registered glass case only'},
 {'key':'operations-sanitary','priority':'P1','requirement':'receiving rolling cart/stock handling, staff lavatory, ventilation and accessible routes','state':'unplaced-or-unverified','source':'physical operation/safety not assessed'}]
report={'scope':'static independent proposed fictional specialty store native-v4 JSON not yet parsed by actual native app','sourceTemplateSha':hashlib.sha256(raw).hexdigest(),'sourceInventory':'1255 f128aef2c3f0b6df2e03bab15e7899454b630177875e9ac5304a76b509d0d1eb','storeId':slug,'fixtureAudit':audit,'assetRoster':list(pinned.values()),'uniqueRawAssetBytes':sum(x['asset']['byteLength'] for x in pinned.values()),'rawFixtureTriangles':sum(a['rawTriangles'] for a in audit),'routeAudit':[{'key':key,'rectMm':r,'targetMm':target,'rectOverlapMm2':0} for key,r,target in routes],'zoneAudit':{'pairOverlapMm2':0},'wallFixtureOverlapMm2':0,'fixturePairOverlapMm2':0,'openingHostBoundsAndNonOverlap':True,'gapLedger':gaps,'pricing':'Project budget6.5M JPY fictional, no unitCostYen assigned to placed products, source manufacturer prices unknown/ledger separate; no quantity fulfillment','fixtureOperatingFit':'not assessed','physicalInstallation':'not assessed','actualNativeParse':False,'actualCAD':False,'actualRawGLB':False,'actualRenderedImage':False}
print(json.dumps({'document':d,'report':report},ensure_ascii=False,separators=(',',':')))
