from pathlib import Path
import json,zipfile,copy,hashlib,re,math
from decimal import Decimal as D
W=Path(__file__).resolve().parent.parent; ROOT=W/'floorplan-recovered-repo'; OUT=Path(__file__).resolve().parent
sha=lambda b:hashlib.sha256(b).hexdigest()
src={str(p.relative_to(ROOT)):sha(p.read_bytes())for p in (ROOT/'src').rglob('*')if p.is_file()}
inventory=sha(json.dumps(src,sort_keys=True,separators=(',',':')).encode()); assert len(src)==1163 and inventory=='b2e0c386c0e58869438dec10c1e69314abec7b4dc452214a27aa7ab7d1a7b545'
assert sha((ROOT/'dist/index.html').read_bytes())=='5453847ca9eaddec4d1bf05d3a5700bae6b7049048a3308acb192d7b66795bdc'
with zipfile.ZipFile(W/'checkout1800-actual-apparel-controls-desktop-proof.zip') as z: abr=z.read('raw/c4bf8b647ade1a3c026225f1ab45f6af2d32367dc90ee5d9b53c2a09cd286b85')
assert sha(abr)=='c4bf8b647ade1a3c026225f1ab45f6af2d32367dc90ee5d9b53c2a09cd286b85'
cpath=W/'kz-both-reference-actual-v3-1901/B-1440/convenience-mrs060-closed-freezer-trial-before.json'; cbr=cpath.read_bytes()
a0=json.loads(abr);c0=json.loads(cbr)
registry=(ROOT/'src/lib/builtinAssets.ts').read_text();preset_src=(ROOT/'src/data/fixtureAssets.ts').read_text()
imports=dict(re.findall(r"import (\w+) from '(../assets/builtin/[^']+)\?inline';",registry))
registered={m[0]:m[1] for m in re.findall(r"record\('([^']+)','near','[^']*',(\w+)(?:,'[^']+')?\)",registry)}
zones={'storage':'#a8a29a','fitting':'#b79ccb','checkout':'#8fa9d8','sales':'#e9c46a','display':'#f1d9a0','entrance':'#7fb7a8','queue':'#d5d8d4','staff':'#b5b8ac','dairy':'#a9cede','frozen':'#8db7d9','receiving':'#9aa5a1'}
def pts(x,y,w,h):return [{'x':x,'y':y},{'x':x+w,'y':y},{'x':x+w,'y':y+h},{'x':x,'y':y+h}]
def init(doc,sid,name,w,d,h,levelname,elev,finish,notes,sign,budget,customers,staff):
 q=copy.deepcopy(doc);p=q['project']
 for k in ['planningReference','tenantContext','tenantFrontageLayouts','tenantAirReturnHandoffReferencesV1','tenantServiceReferenceLinksV1','ventilationMountReferencesV1']:p.pop(k,None)
 p.update(id='fiction-'+sid,name=name,frontage=w,depth=d,ceilingHeight=h,floorFinish=finish,notes=notes,budgetYen=budget,expectedCustomers=customers,staffCount=staff,aisleWidth=1.3)
 p['facade'].update(signText=sign,accentColor='#a48c67' if sid=='atelier' else '#6c8c85',panelColor='#eee9df' if sid=='atelier' else '#e3e9e4',frameColor='#303932',targetGlazingRatio=.68 if sid=='atelier' else .60)
 p['footprint']={'schemaVersion':4,'coordinateUnit':'m','base':{'id':'shell-'+sid,'regions':[{'id':'region-'+sid,'outer':{'id':'ring-'+sid,'points':pts(0,0,w,d)},'holes':[]}]},'levelOverrides':[]}
 q['levels']=[{'id':'level_ground','name':levelname,'elevation':elev,'height':h,'locked':False}]
 for k in ['zones','walls','openings','ceilings','fixtures','fixtureTypes','assets','obstacles','verticalConnections','underlays']:q[k]=[]
 q['updatedAt']='2026-12-27T09:40:00.000Z';return q
def zone(doc,k,name,x,y,w,d):
 doc['zones'].append({'id':'zone-'+doc['project']['id']+'-'+str(len(doc['zones'])+1),'name':name,'kind':k,'levelId':'level_ground','x':x,'y':y,'width':w,'depth':d,'color':zones[k],'locked':False,'required':False,'notes':'架空設計条件・法令/面積/施工未確認'})
def wall(doc,key,name,a,b,th=.12):
 id='wall-'+key;doc['walls'].append({'id':id,'name':name,'levelId':'level_ground','start':{'x':a[0],'y':a[1]},'end':{'x':b[0],'y':b[1]},'thickness':th,'height':doc['levels'][0]['height'],'baseOffset':0,'materialId':'mat_wall_white','phase':'new','locked':False});return id
def opening(doc,wallid,key,name,kind,offset,width,h,sill=0,op='none',leaf=1):
 doc['openings'].append({'id':'opening-'+key,'name':name,'kind':kind,'hostWallId':wallid,'offset':offset,'width':width,'height':h,'sillHeight':sill,'handing':'left','operation':op,'leafCount':leaf,'locked':False})
def clone_fixture(doc,base,prefix,preset,key,bx,by,rot=0):
 f=copy.deepcopy(next(f for f in base['fixtures'] if f['assetPresetId']==preset))
 assert f['placementMode']=='floor' and not f.get('supportFixtureId') and not f.get('hostWallId') and preset in preset_src
 t=copy.deepcopy(next(t for t in base['fixtureTypes'] if t['id']==f['fixtureTypeId']))
 w,d=f['width'],f['depth'];bw,bd=(d,w) if rot in (90,270) else (w,d)
 # input bbox left/top -> unrotated origin (app rotates around centre).
 fid='fx-'+prefix+'-'+key;tid='type-'+fid
 f.update(id=fid,fixtureTypeId=tid,x=round(bx+(bw-w)/2,7),y=round(by+(bd-d)/2,7),rotation=rot)
 t['id']=tid
 doc['fixtures'].append(f);doc['fixtureTypes'].append(t)
 if t.get('assetModelId'):
  a=copy.deepcopy(next(a for a in base['assets'] if a['id']==t['assetModelId']))
  if a['id']not in {a['id']for a in doc['assets']}:doc['assets'].append(a)
 return f
def fx(doc,base,prefix,rows):
 for key,short,x,y,*r in rows:
  found={f['assetPresetId'] for f in base['fixtures'] if short in f['assetPresetId']};assert len(found)==1,(short,found)
  clone_fixture(doc,base,prefix,found.pop(),key,x,y,r[0] if r else 0)
def ev(label,ref):return {'state':'reference','label':label,'documentRef':ref}
def bbox(f):
 w,d=D(str(f['width'])),D(str(f['depth']));x,y=D(str(f['x'])),D(str(f['y']));bw,bd=(d,w) if f['rotation']in (90,270) else (w,d);return (x+(w-bw)/2,y+(d-bd)/2,bw,bd)
def overlap(a,b):return min(a[0]+a[2],b[0]+b[2])>max(a[0],b[0]) and min(a[1]+a[3],b[1]+b[3])>max(a[1],b[1])
A=init(a0,'atelier','ATELIER 8.4 ／ 駅ビル2F・架空アパレル',8.4,10.8,2.8,'2F（架空）',4.2,'oak','架空の駅ビル2階セレクトショップ。90.72m²の賃貸仮区画。共用通路/貸主資料は仮定、実施設・法令・契約・施工・貸主承認・荷重未確認。商品陳列、試着、会計、スタッフ在庫動線を比較する。費用予算は設計仮定。','ATELIER 8.4',9500000,180,3)
fx(A,a0,'atelier',[
 ('stock','63y6am',.25,.25),('kallax','20351884',1.72,.25),
 ('fitting1','61-427-34-1',6.15,.3),('fitting2','61-427-34-1',7.22,.3),('mirror','61-139-7-1',7.6,2.24),
 ('left1','61-818-91-2',1.0,3.75),('left2','61-818-91-2',1.0,5.9),('left3','61-818-91-2',1.0,7.9),
 ('right1','61-818-91-2',6.15,3.75),('right2','61-818-91-2',6.15,5.9),
 ('windowdisplay','lateral-showcase',.35,9.35),('sign','cm691',1.8,9.7),('checkout','61-830-18-1',6.35,8.65,180)])
for z in [('storage','在庫・梱包',0,0,2.8,2.5),('fitting','試着2室・鏡',5.8,0,2.6,2.7),('sales','主売場・回遊',.75,2.8,6.9,4.4),('display','入口左・季節展示',.15,7.4,2.6,3.15),('checkout','会計・スタッフ',6.05,8.4,2.1,2.15),('queue','会計待ち',5.9,7.3,2.3,1.0),('entrance','共用通路側入口',3.0,9,2.4,1.8)]:zone(A,*z)
ws=wall(A,'atelier-stock-front','在庫間仕切り（設計）',(0,2.5),(2.8,2.5));wall(A,'atelier-stock-side','在庫側壁（設計）',(2.8,0),(2.8,2.5));opening(A,ws,'atelier-stock','スタッフ在庫口','door',1.65,1.1,2.1,op='sliding')
wf=wall(A,'atelier-front','計画テナント正面・躯体所有未確認',(0,10.8),(8.4,10.8));opening(A,wf,'atelier-entry','計画正面入口','passage',4.2,2.4,2.25)
opening(A,wf,'atelier-left-glass','左ショーウインドウ','window',1.5,2.4,2.05,.2,op='fixed');opening(A,wf,'atelier-right-glass','右ショーウインドウ','window',6.9,2.4,2.05,.2,op='fixed')
e=ev('架空区画計画','FIC-A-01');vert=[{**p,'id':f'atelier-v{i}'}for i,p in enumerate(pts(0,0,8.4,10.8))]
ctx={'schemaVersion':1,'coordinateUnit':'m','mode':'commercial-tenant','id':'tenant-atelier','levelId':'level_ground','facilityName':'架空駅ビル','unitName':'2F A-08','evidence':e,'vertices':vert,'edges':[{'id':f'atelier-e{i}','startVertexId':vert[i]['id'],'endVertexId':vert[(i+1)%4]['id'],'role':['service','party-wall','mall-front','party-wall'][i],'owner':'unknown','evidence':e}for i in range(4)],'primaryFrontEdgeId':'atelier-e2','commonAreas':[{'id':'atelier-common','name':'共用通路（仮定）','polygon':pts(0,10.8,8.4,3.2),'evidence':ev('架空共用資料','FIC-A-02')}],'fixedReferences':[{'id':'atelier-column','name':'貸主柱（仮定）','kind':'column','owner':'landlord','polygon':pts(.15,5.0,.45,.45),'bottomFlM':0,'topFlM':2.8,'evidence':ev('架空貸主資料','FIC-A-03')}],'heightLimits':[{'id':'atelier-height','name':'正面上部の高さ資料未確認','polygon':pts(0,9.9,8.4,.9),'maxFlM':None,'evidence':{'state':'unknown'}}],'utilityHandoffs':[{'id':'atelier-power','name':'電気引渡し未確認','kind':'power','location':None,'capacity':None,'evidence':{'state':'unknown'}}]}
A['project']['tenantContext']=ctx
def el(id,kind,s,t,b,h,**extra):return {'id':id,'kind':kind,'rect':{'startStationMm':s,'endStationMm':t,'bottomFlMm':b,'topFlMm':h},'evidence':ev('架空正面計画','FIC-A-04'),**extra}
A['project']['tenantFrontageLayouts']=[{'schemaVersion':1,'coordinateUnit':'mm','id':'frontage-atelier','tenantId':ctx['id'],'levelId':'level_ground','edgeId':ctx['primaryFrontEdgeId'],'heightMm':2800,'evidence':ev('架空正面計画','FIC-A-04'),'elements':[el('atelier-glass-right','panel',300,2700,200,2250,panelKind='glass'),el('atelier-entry-concept','entrance',3000,5400,0,2250),el('atelier-glass-left','panel',5700,8100,200,2250,panelKind='glass'),el('atelier-sign-concept','sign',3000,5400,2380,2700)]}]
C=init(c0,'localmart','LOCAL MART 10.8 ／ 架空路面コンビニ',10.8,9.6,2.7,'1F',0,'terrazzo','架空住宅地コンビニ103.68m²。夜間視認性、短時間購入、チルド/冷凍、レジ待ち、搬入在庫を検証。設計仮定、営業許可・衛生・電気/放熱・冷媒・施工・搬入・法令・寸法実測未確認。予算は仮定。','LOCAL MART',18000000,450,4)
fx(C,c0,'mart',[
 ('stock','63y6am',.25,.25),('receiving-rack','tre-pr-150',1.65,.25),
 *[(f'chilled{i+1}','sar350tvc',3.5+.91*i,.25,180)for i in range(6)],
 *[(f'gondola{j+1}-{i+1}','61-535-29-1',x,y,90)for j,x in enumerate([3.2,6.35])for i,y in enumerate([3.0,4.3,5.6])],
 ('wall-single1','61-26-5-1',9.82,3.0,90),('wall-single2','61-26-5-1',9.82,4.1,90),
 ('freezer','mrs060fwsr2',9.45,5.8,90),('island','sar-es120fu',8.3,7.35),
 ('pos','webspeeza',.35,7.4),('basket','61-778-61-2',3.25,8.6),('cart','pvn901ec100',2.35,3.0)])
for z in [('storage','搬入・バックヤード',0,0,3.3,2.2),('dairy','冷蔵チルド',3.35,0,7.1,2.6),('sales','日用品・常温棚',2.9,2.7,4.7,4.2),('frozen','冷凍・特売',8.1,5.65,2.5,2.7),('checkout','POS・会計仮配置',0,7.2,2.35,2.2),('queue','レジ待ち',2.4,7.15,1.6,1.25),('entrance','街路側主入口',4.2,8.2,2.4,1.4),('staff','在庫補充通路',1.1,2.3,1.0,4.8)]:zone(C,*z)
for key,a,b in [('back',(0,0),(10.8,0)),('left',(0,0),(0,9.6)),('right',(10.8,0),(10.8,9.6)),('front',(0,9.6),(10.8,9.6))]:wall(C,'mart-'+key,'外周計画 '+key,a,b,.15)
opening(C,'wall-mart-back','mart-receiving','搬入口（仮計画）','door',1.65,1.1,2.2,op='sliding');opening(C,'wall-mart-front','mart-entry','主入口（仮計画）','door',5.4,2.4,2.25,op='sliding',leaf=2)
opening(C,'wall-mart-front','mart-glass-left','街路側ガラス左','window',2.1,1.8,1.8,.35,op='fixed');opening(C,'wall-mart-front','mart-glass-right','街路側ガラス右','window',8.7,2.2,1.8,.35,op='fixed')
w=wall(C,'mart-stock-front','在庫間仕切り（仮計画）',(0,2.2),(3.3,2.2));wall(C,'mart-stock-side','在庫側間仕切り（仮計画）',(3.3,0),(3.3,2.2));opening(C,w,'mart-stock','補充口','door',1.6,1.1,2.1,op='sliding')
routesA=[('正面→中央主動線',(3.0,2.6,2.4,8.15),2.4),('在庫口から売場',(1.1,2.6,1.1,1.1),1.1),('在庫→中央横連絡',(1.1,2.6,4.3,1.1),1.1),('会計待ち',(5.9,7.3,2.3,1.0),1.0),('試着前',(5.9,1.23,2.3,1.0),1.0),('中央→試着横連絡',(5.4,2.60,2.8,1.1),1.1),('会計スタッフ背面',(6.1,9.35,2.0,1.1),1.1)]
routesC=[('入口→中央主動線',(4.35,2.6,1.55,6.9),1.55),('冷蔵陳列前',(3.45,.95,6.85,1.55),1.55),('補充スタッフ区間',(1.1,2.3,1,4.8),1),('右側回遊',(7.4,2.8,1.85,3.95),1.85),('前方クロス動線',(2.5,7.05,5.6,1.15),1.15)]
def audit(doc,routes):
 p=doc['project'];W,Dd=D(str(p['frontage'])),D(str(p['depth']));fixtures=doc['fixtures']; boxes={f['id']:bbox(f)for f in fixtures}
 for f,b in boxes.items():assert b[0]>=0 and b[1]>=0 and b[0]+b[2]<=W and b[1]+b[3]<=Dd,(f,b)
 conflicts=[(a,b)for i,a in enumerate(boxes)for b in list(boxes)[i+1:]if overlap(boxes[a],boxes[b])];assert not conflicts,conflicts
 rs=[]
 for name,r,minw in routes:
  box=tuple(map(lambda x:D(str(x)),r));ob=[id for id,b in boxes.items()if overlap(b,box)];assert not ob,(name,ob)
  assert min(box[2:])>=D(str(minw));rs.append({'name':name,'rectM':r,'narrowDimensionMm':float(min(box[2:])*1000),'fixtureAabbIntersections':ob})
 assetproof=[];native=0
 for f,t in zip(fixtures,doc['fixtureTypes']):
  assert f['fixtureTypeId']==t['id'] and [f[k]for k in ('width','depth','height')]==[t[k]for k in ('width','depth','height')]
  if t.get('assetModelId'):
   native+=1;aid=t['assetModelId'];model=next(a for a in doc['assets']if a['id']==aid);path=ROOT/'src/lib'/imports[registered[f['assetPresetId']]];b=path.read_bytes();h=sha(b);assert aid.endswith(h[:12]) and model['byteLength']==len(b),(f['id'],aid,h)
   if not any(x['assetId']==aid for x in assetproof):assetproof.append({'assetId':aid,'preset':f['assetPresetId'],'source':str(path.resolve().relative_to(ROOT.resolve())),'sha256':h,'bytes':len(b)})
 # Axis-aligned wall strips excluding host openings, check fixture geometric footprint only.
 for wall in doc['walls']:
  a,b=wall['start'],wall['end'];th=D(str(wall['thickness']));L=D(str(math.hypot(b['x']-a['x'],b['y']-a['y'])));gaps=sorted([(D(str(o['offset']))-D(str(o['width']))/2,D(str(o['offset']))+D(str(o['width']))/2) for o in doc['openings']if o['hostWallId']==wall['id']]); cursor=D(0)
  for s,e in gaps+[(L,L)]:
   assert s>=cursor and e<=L
   if s>cursor:
    xx,yy=D(str(a['x'])),D(str(a['y']))
    box=(xx+cursor,yy-th/2,s-cursor,th)if a['y']==b['y']else(xx-th/2,yy+cursor,th,s-cursor)
    hits=[i for i,f in boxes.items()if overlap(box,f)];assert not hits,(wall['id'],hits)
   cursor=e
 return {'footprintM2':float(W*Dd),'fixtures':len(fixtures),'nativeMetadataReferences':native,'distinctNativeAssets':len(doc['assets']),'walls':len(doc['walls']),'openings':len(doc['openings']),'zones':len(doc['zones']),'pairAabbOverlaps':conflicts,'routes':rs,'registeredNearRawProof':assetproof,'scope':'static exact closed occupied AABB/current model files only; no actual app parse, native rendering, operation/swing/capacity/thermal/load/installation/legal validation'}
receipt={'base':{'commit':'f8670119f6a3668be695e69186d0dd5fc892ed2f','sourceInventory':inventory,'apparelActualExportSha':sha(abr),'convenienceActualExportSha':sha(cbr)},'stores':{}}
for sid,doc,routes in [('atelier',A,routesA),('localmart',C,routesC)]:
 result=audit(doc,routes);path=OUT/(sid+('-v2' if sid=='atelier' else '')+'.floorplan.json');raw=json.dumps(doc,ensure_ascii=False,sort_keys=True,indent=2)+'\n';
 if sid=='atelier':path.write_text(raw)
 else:assert path.read_text()==raw
 result['fileSha256']=sha(path.read_bytes());receipt['stores'][sid]=result
(OUT/'static-design-audit-v2.json').write_text(json.dumps(receipt,ensure_ascii=False,sort_keys=True,indent=2)+'\n');print(json.dumps({k:{x:v[x]for x in ('fixtures','nativeMetadataReferences','walls','openings','zones','fileSha256')} for k,v in receipt['stores'].items()},ensure_ascii=False))
