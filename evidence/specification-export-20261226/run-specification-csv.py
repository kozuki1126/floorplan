"""Standalone specification-provenance CSV actual UI and independent CSV contract.
A/B ordinary 2D; no GLB/PNG/ZIP task or renderer, synthetic 3-floor QA document only.
Root slot only; no retries, no project/source changes.
"""
import argparse,base64,csv,copy,hashlib,io,json,math,re,traceback,threading,http.server,socketserver,functools
from decimal import Decimal
from pathlib import Path
from playwright.sync_api import sync_playwright
p=argparse.ArgumentParser();p.add_argument('dist',type=Path);p.add_argument('--expected-build-sha',required=True);p.add_argument('--source-root',type=Path,required=True);p.add_argument('--mode',choices=['baseline','candidate'],required=True);p.add_argument('--baseline',type=Path);p.add_argument('--baseline-receipt-sha');p.add_argument('--out',type=Path,required=True);p.add_argument('--widths',nargs='+',type=int,choices=[1440,390,320],default=[1440,390,320]);a=p.parse_args()
sha=lambda f:hashlib.sha256(f.read_bytes()).hexdigest()
assert sha(a.dist/'index.html')==a.expected_build_sha
pins={'src/components/ExportPanel.tsx':('c6a4104699aed4f3beb72e9d81168ce995784be979e031e784d26950172781b8','2aed2f4022bd2521765b6fe404f9392ed81a38ddc1b8b70d4de7d0fd3ff6f69b'),'src/components/ExportPanel.test.ts':('35edcca89f12a32ebac7b9b3c78051e42e838e1d528d362671ab0cdabcf09c65','43b8dee0db8c1a4c98b71a9cbb9e32777e43154774322ce09ed9708a67f7400f'),'src/lib/fixtureSpecificationAudit.ts':('f3c5b4419ca3855e544c64f3cf7c46b0d63126a479681382e9f30deb96b9f784',)*2,'src/lib/fixtureSpecificationAudit.test.ts':('d140f80fa14f57569afef1482c82bda573db65b2bdb61cb2505b00b8ff37a048',)*2}
idx=int(a.mode=='candidate');assert all(sha(a.source_root/f)==v[idx] for f,v in pins.items())
assert (a.baseline is None)==(a.baseline_receipt_sha is None)
baseline=None
if idx:
 assert a.baseline and sha(a.baseline/'receipt.json')==a.baseline_receipt_sha
 baseline=json.loads((a.baseline/'receipt.json').read_text());assert baseline['pass'] and baseline['mode']=='baseline' and baseline['widths']==a.widths
else:assert a.baseline is None
src=Path('/workspace/scratch/ccdb7c42ce26/atomic-roster-optin-proof/nkb11-A0/loaded.json');srcsha='4516dfcd68b5c8755ad24ba1551ad23632b668d0ad83a5ab4bd5545598ff5223';assert sha(src)==srcsha
doc=json.loads(src.read_text());assert len(doc['fixtures'])==11 and len(doc['levels'])==1 and len(doc['project']['planningReference']['gaps'])==8
PREFIX='fixture-bakery-nkb120-display-trial-';by={f['id'][len(PREFIX):]:f for f in doc['fixtures']};assert all(f['id'].startswith(PREFIX) for f in doc['fixtures'])
# QC-only three floors with explicit known-price, adjusted, custom filler, unknown,
# existing and demolition cases. Original source/fixture identity and assets remain saved.
doc['project']['name']='QA仕様根拠・店舗計画ではありません'
doc['project']['notes']='帳票検証用。元予約は未充足、施工・実機・見積未確認。'
doc['levels'] += [{**doc['levels'][0],'id':'level_upper','name':'2階','elevation':2.8},{**doc['levels'][0],'id':'level_empty','name':'3階','elevation':5.6}]
upper=copy.deepcopy(by['prep-90nb']);upper.update(id='qa-upper-tre90',levelId='level_upper',fixtureTypeId='type-qa-upper-tre90')
t=copy.deepcopy(next(t for t in doc['fixtureTypes'] if t['id']==by['prep-90nb']['fixtureTypeId']));t['id']=upper['fixtureTypeId'];doc['fixtureTypes'].append(t);doc['fixtures'].append(upper)
by['prep-90nb']['width']=.9005;by['prep-90nb']['unitCostYen']=0;by['prep-90nb']['adjustment']={'kind':'custom-dimension','referencePresetId':'tanico-tre-wt90nb','reason':'QA幅差0.5mm'}
by['rack']['levelId']='level_upper';by['rack']['phase']='existing'
by['cart2']['levelId']='level_upper';by['cart2']['phase']='demolish'
by['prep2']['levelId']='level_upper'
filler=by['cart1']
for k in ('assetPresetId','sourceUrl','sourceNote','manufacturer','model','shapeKey','fixtureTypeId'):filler.pop(k,None)
filler.update(name='=QAフィラー,別部材',kind='custom',width=.075,depth=.6,height=.85,rotation=0,placementMode='floor',adjustment={'kind':'gap-filler','referencePresetId':'tanico-tre-wt150nb','reason':'QA隙間75mm'})
out=a.out;out.mkdir(parents=True,exist_ok=False);inp=out/'qa-multilevel-input.json';inp.write_text(json.dumps(doc,ensure_ascii=False,indent=2))
report={'mode':a.mode,'buildSha256':a.expected_build_sha,'widths':a.widths,'originalSourceSha':srcsha,'inputSha':sha(inp),'sourcePins':{f:v[idx]for f,v in pins.items()},'clock':'2026-12-25T13:35:00.000Z','scope':'actual UI current-floor fixture audit, original project data preserved; independent price/provenance checks, not manufacturer inspection or JIS/construction approval','runs':{},'pass':False}
if baseline:assert baseline['inputSha']==report['inputSha'] and baseline['clock']==report['clock']
HEADER=['什器ID','階ID','名称','工事区分','登録製品ID','比較資料の役割','比較資料ID','資料メーカー','資料型番','寸法資料URL','資料注記','登録幅(mm)','編集幅(mm)','幅差(mm)','登録奥行(mm)','編集奥行(mm)','奥行差(mm)','登録高さ(mm)','編集高さ(mm)','高さ差(mm)','寸法比較','製品名照合','モデル台帳参照のみ','調整区分','調整参照ID','調整理由','調整状態','単価根拠','入力・登録単価(円)','種別概算参考(円)','見積確認','メーカー公表参考価格状態','メーカー公表参考単価(税抜円)','参考価格出典URL','価格資料確認日(JST)','価格資料種別','価格資料確認状況','参考対象・条件']
assert len(HEADER)==38
def canonical(path):
 d=json.loads(path.read_text());d.pop('updatedAt',None);return d
def independent_audit(path,level,live):
 raw=path.read_bytes();assert raw[:3]==b'\xef\xbb\xbf';assert b'\n' not in raw.replace(b'\r\n',b'')
 reader=csv.reader(io.StringIO(raw.decode('utf-8-sig'),newline=''));rows=list(reader)
 assert rows and rows[0]==HEADER and all(len(row)==38 for row in rows)
 actual=[dict(zip(HEADER,row))for row in rows[1:]]
 expected=[x for x in live['fixtures']if x['levelId']==level];assert [x['什器ID']for x in actual]==[f['id']for f in expected]
 assert all(x['階ID']==level for x in actual)
 R={x['什器ID']:x for x in actual}
 for f in expected:
  row=R[f['id']]
  assert row['名称']==("'"+f['name'] if re.match(r'^\s*[=+\-@]',f['name']) else f['name']) and row['工事区分']==f.get('phase','new') and row['登録製品ID']==(f.get('assetPresetId')or'') and row['見積確認']=='unverified'
  for axis,field in [('幅','width'),('奥行','depth'),('高さ','height')]:
   v=Decimal(str(f[field]))*1000;assert Decimal(row['編集'+axis+'(mm)'])==v
   if row['登録'+axis+'(mm)']:assert Decimal(row[axis+'差(mm)'])==v-Decimal(row['登録'+axis+'(mm)'])
   else:assert row[axis+'差(mm)']==''
  if f.get('phase','new')!='new':assert row['メーカー公表参考価格状態']=='phase-excluded' and row['メーカー公表参考単価(税抜円)']==''
  if row['メーカー公表参考価格状態']!='reference-listed':assert all(not row[k]for k in ('メーカー公表参考単価(税抜円)','参考価格出典URL','価格資料確認日(JST)','価格資料種別','価格資料確認状況','参考対象・条件'))
  else:
   assert row['価格資料確認日(JST)']=='2026-12-25' and row['参考価格出典URL']=='https://www.tanico.co.jp/catalog/PDF/sougou/88.pdf?20251001=#page=1' and row['価格資料種別']=='official-catalog-standard' and '現行価格保証なし'in row['参考対象・条件']
 if level=='level_ground':
  known=R[PREFIX+'prep'];assert known['メーカー公表参考価格状態']=='reference-listed' and known['メーカー公表参考単価(税抜円)']=='76000' and known['登録幅(mm)']=='1500' and known['編集幅(mm)']=='1500' and known['幅差(mm)']=='0' and known['価格資料確認状況'].startswith('公式作業機器')
  edited=R[PREFIX+'prep-90nb'];assert edited['登録幅(mm)']=='900' and edited['編集幅(mm)']=='900.5' and edited['幅差(mm)']=='0.5' and edited['調整区分']=='custom-dimension' and edited['調整理由']=='QA幅差0.5mm' and edited['単価根拠']=='individual' and edited['入力・登録単価(円)']=='0' and edited['種別概算参考(円)']=='' and edited['メーカー公表参考価格状態']=='identity-dimensions-unconfirmed'
  fill=R[PREFIX+'cart1'];assert fill['名称']=="'=QAフィラー,別部材" and fill['比較資料の役割']=='none' and fill['比較資料ID']==fill['登録製品ID']==fill['登録幅(mm)']==fill['幅差(mm)']=='' and fill['編集幅(mm)']=='75' and fill['調整区分']=='gap-filler' and fill['調整状態']=='authored-adjustment' and fill['メーカー公表参考価格状態']=='price-unconfirmed'
  unk=R[PREFIX+'nkb120-reference-1'];assert unk['メーカー公表参考価格状態']=='price-unconfirmed' and unk['モデル台帳参照のみ']=='registry-record-only'
 elif level=='level_upper':
  known=R['qa-upper-tre90'];assert known['メーカー公表参考価格状態']=='reference-listed' and known['メーカー公表参考単価(税抜円)']=='54000' and known['登録幅(mm)']=='900'
  assert R[PREFIX+'rack']['工事区分']=='existing' and R[PREFIX+'cart2']['工事区分']=='demolish'
 else:assert level=='level_empty' and not actual and b'\r\n' not in raw
 return {'columns':len(rows[0]),'rowCount':len(actual),'ids':list(R),'priceStates':{f:row['メーカー公表参考価格状態']for f,row in R.items()},'sha256':sha(path)}
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*_):pass
srv=socketserver.TCPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(a.dist.resolve())));threading.Thread(target=srv.serve_forever,daemon=True).start()
with sync_playwright()as pw:
 b=pw.chromium.launch(executable_path='/tmp/gk-chromium/chromium',headless=True,args=['--no-sandbox','--disable-gpu','--disable-webgl'])
 try:
  for w in a.widths:
   sub=out/str(w);sub.mkdir();r={'checks':{},'exports':{},'errors':[],'floors':{},'images':{}};report['runs'][str(w)]=r
   c=b.new_context(viewport={'width':w,'height':{1440:900,390:844,320:680}[w]},accept_downloads=True);page=c.new_page();page.clock.set_fixed_time(report['clock']);page.set_default_timeout(30000)
   page.on('pageerror',lambda e:r['errors'].append(str(e)));page.on('console',lambda m:r['errors'].append(m.text) if m.type=='error' else None)
   def ck(k,v):r['checks'][k]=bool(v);assert v,k
   def btn(s):return page.get_by_role('button',name=s,exact=True)
   def tab(t):
    q=page.get_by_role('dialog',name='プロジェクト条件とゾーン',exact=True)
    if q.count()and q.is_visible():q.get_by_role('button',name='条件パネルを閉じる',exact=True).click()
    q=btn('編集パネルを開く')
    if q.count()and q.is_visible():q.click()
    page.get_by_role('tab',name=t,exact=True).click()
   def save(label,name,keyboard=False):
    tab('出力');q=page.get_by_role('button',name=re.compile('^'+re.escape(label)))
    assert q.count()==1
    with page.expect_download(timeout=60000)as e:
     if keyboard:q.focus();q.press('Enter')
     else:q.click()
    f=sub/name;e.value.save_as(str(f));r['exports'][name]={'sha256':sha(f),'bytes':f.stat().st_size,'name':e.value.suggested_filename};return f
   def close_drawer():
    q=page.get_by_role('dialog',name='編集と検証',exact=True)
    if q.count()and q.is_visible():q.get_by_role('button',name='編集パネルを閉じる',exact=True).click()
   def level(name):
    tab('表示');loc=page.get_by_role('tablist',name='編集する階').get_by_role('tab',name=re.compile('^'+re.escape(name)+' · FL '))
    loc.click();assert loc.get_attribute('aria-selected')=='true'
   def normal(prefix,withpdf=False):
    labels=[('JSON プロジェクト保存','json'),('SVG図面','svg'),('DXF','dxf'),('面積表CSV','zones.csv'),('什器表CSV','fixtures.csv')]+([('A3設計図PDF','pdf')]if withpdf else [])
    return {ext:save(label,prefix+'.'+ext)for label,ext in labels}
   def image(name):
    f=sub/(name+'.png');page.screenshot(path=str(f));r['images'][name]=sha(f)
   try:
    page.goto('http://127.0.0.1:'+str(srv.server_address[1]));tab('出力');page.locator('input[type=file][accept*="json"]').set_input_files(str(inp));btn('読み込んで置き換える').click();tab('編集')
    q=page.get_by_role('dialog',name='編集と検証',exact=True)
    if q.count()and q.is_visible():q.get_by_role('button',name='編集パネルを閉じる',exact=True).click()
    page.locator('button[data-group-value="plan"]').click()
    loaded=save('JSON プロジェクト保存','loaded.json');live=json.loads(loaded.read_text())
    ck('valid 12 fixture 3 floor QA input',len(live['fixtures'])==12 and len(live['levels'])==3 and len(live['project']['planningReference']['gaps'])==8)
    ck('authored fixture IDs and geometry exact',[(f['id'],f['levelId'],f['phase'],f['width'],f['depth'],f['height'],f['x'],f['y'],f['rotation'])for f in live['fixtures']]==[(f['id'],f['levelId'],f['phase'],f['width'],f['depth'],f['height'],f['x'],f['y'],f['rotation'])for f in doc['fixtures']])
    for lid,name in [('level_ground','1階'),('level_upper','2階'),('level_empty','3階')]:
     level(name);bef=normal(lid+'-before',w==1440 and lid=='level_ground')
     tab('出力');g=page.locator('[data-role=standard-plan-exports]');q=g.get_by_role('button',name=re.compile('^仕様根拠CSV'))
     labels=g.locator('button').all_inner_texts();r['floors'][lid]={'standardLabels':labels}
     ck(lid+' explicit current floor',('単体図面の対象階: '+name) in page.locator('.export-panel').inner_text())
     ck(lid+' direct button correct presence',q.count()==idx)
     if idx:
      q.scroll_into_view_if_needed();bound=q.bounding_box();ck(lid+' touch and bounded',bound['height']>=43.5 and bound['x']>=-1 and bound['x']+bound['width']<=w+1 and page.evaluate('document.documentElement.scrollWidth<=innerWidth+1'))
      ck(lid+' readable brief reference note','現在階・登録寸法差／価格出典（参考）'in q.inner_text());image(lid+'-direct-ready')
      f=save('仕様根拠CSV',lid+'-spec.csv',keyboard=True);r['floors'][lid]['csv']=independent_audit(f,lid,live)
      ck(lid+' filename current floor',name in r['exports'][lid+'-spec.csv']['name'] and r['exports'][lid+'-spec.csv']['name'].endswith('_fixture-specification-audit.csv'))
     aft=normal(lid+'-after',w==1440 and lid=='level_ground')
     for ext in bef:ck(lid+' prior output byte '+ext,bef[ext].read_bytes()==aft[ext].read_bytes())
     ck(lid+' no 3d canvas',page.locator('canvas[aria-label="店舗3Dプレビュー"]').count()==0)
    if idx:
     level('1階');close_drawer();page.locator('button[data-group-value="viewing"]').click();page.wait_for_function("document.querySelector('button[data-group-value=viewing]')?.getAttribute('aria-pressed')==='true'")
     f=save('仕様根拠CSV','readonly-ground-spec.csv',keyboard=True);ck('readonly exact identical audit',f.read_bytes()==(sub/'level_ground-spec.csv').read_bytes());image('readonly-success')
     close_drawer();page.locator('button[data-group-value="editing"]').click()
    done=save('JSON プロジェクト保存','after.json');ck('no data changes',canonical(done)==canonical(loaded));ck('no page errors',not r['errors']);ck('no 3d after',page.locator('canvas[aria-label="店舗3Dプレビュー"]').count()==0)
    if baseline:
     br=baseline['runs'][str(w)];assert not br['errors'] and all(br['checks'].values());bp=a.baseline/str(w)
     for name,v in br['exports'].items():
      ck('baseline prior byte '+name,sha(bp/name)==v['sha256'] and sha(sub/name)==v['sha256'])
     for lid in r['floors']:
      fresh=r['floors'][lid]['standardLabels'];old=br['floors'][lid]['standardLabels'];ck(lid+' prior standard actions exact ordered', [x for x in fresh if not x.startswith('仕様根拠CSV')]==old)
   except Exception as e:r['errors'].append(str(e));r['traceback']=traceback.format_exc();image('HOLD')
   finally:c.close();(out/'receipt.json').write_text(json.dumps(report,ensure_ascii=False,indent=2))
 finally:b.close();srv.shutdown();srv.server_close()
report['pass']=len(report['runs'])==len(a.widths) and all(not r['errors']and all(r['checks'].values())for r in report['runs'].values()) and sha(src)==srcsha and all(sha(a.source_root/f)==v[idx] for f,v in pins.items())
(out/'receipt.json').write_text(json.dumps(report,ensure_ascii=False,indent=2));print(json.dumps({'pass':report['pass'],'checks':sum(len(r['checks'])for r in report['runs'].values()),'errors':{k:r['errors']for k,r in report['runs'].items()if r['errors']}},ensure_ascii=False));raise SystemExit(0 if report['pass']else 1)
