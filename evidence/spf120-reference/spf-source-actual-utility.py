"""Actual source-only SPF120 reference, seven exact ramen samples. A0/B ordinary public UI. No model, mounting, HVAC or safety certification."""
import argparse,hashlib,json,re,functools,http.server,socketserver,threading,sys,csv,io
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
CASES={"ramen-quick":[21,0,"assets/samples/business-samples-linked.json","f02cc25d04545c9cd7658cc85e218a54cafd0b057c008221e79a7c17e6c3ce15","manifest-v1-fnv32-e07a92d1-6258"],"ramen-bs096-width-trial":[23,1,"assets/samples/ramen-bs096-width-trial.json","5e709f996033a1399940d5b1e963b6f42584ba9d86cdf5202cb6157ad4fe0c44","manifest-v1-fnv32-13877d85-7893"],"ramen-fryer-extension":[22,0,"assets/samples/ramen-fryer-extension.json","e9d07b2aa0a6d23de359ab67a8bca2e8844828ccf38f8e41b0742f7335020c74","manifest-v1-fnv32-67a38de0-6947"],"ramen-hr120bt-cold-access-trial":[22,1,"assets/samples/ramen-hr120bt-cold-access-trial.json","50babc7971c3399dac3c78ce9c612c45aea0a0bdb519187e8614d96c832ab552","manifest-v1-fnv32-c1fb556d-7864"],"ramen-mihl10-reference-trial":[24,2,"assets/samples/ramen-mihl10-reference-trial.json","d46538b9dbc1096f0a43d951ffb99d2293d84004e6ca63ceb7f3354eed5b0207","manifest-v1-fnv32-f38ee6fe-9520"],"ramen-mrycl06-fixed-trial":[23,1,"assets/samples/ramen-mrycl06-fixed-trial.json","d4839228140dd3e3535e35037ba7ad128728ca826e8cdcf0edd85e5daf569562","manifest-v1-fnv32-9cbbdac5-8532"],"ramen-vtb20-estimated-ticket-trial":[25,3,"assets/samples/ramen-vtb20-estimated-ticket-trial.json","be7a66b74c9c3d643e42af173a5da4ee0c03b6975187f084b800985f9c95adbb","manifest-v1-fnv32-d92f4d38-10800"]}
BASE_BUILDS={'blacklg':'4f7c6730f6cf620c42feea121178b27b3b541a00349b07c42eb9824c235224ac','detail':'d0df0e6d0126b0b05b61e20650750d79bb9c8f1dcbc49b193e8ea86a53915797','section':'a05c7336976918eae6adc087d71b8ead0a3f4df494df6c6f78b0ac49844b2f14','price':'d057305060da1b655f6637faaa8b5599a373aab891ad13dcce2884d61d3552d4','utility-price':'54ae54efbcdd956acce0bea83f01dfa9bfa999a7ab72e5e363c94694f1f0ec6f'}
PINS=json.loads("{\"src/components/PlanningReservationReference.tsx\":[\"cee65288877ac2a776e2c6fd4a19979e503caf11\",\"d3be644d3ea74eb8b4a77a153c410f532a3a33c8\"],\"src/lib/spf120PlanningReadout.ts\":[null,\"e456be63bfd39cb6a93d331e0f17116b4f4dc6f8\"],\"src/components/Spf120PlanningDossier.tsx\":[null,\"a0e0793a0f5fa7e106ffa111e8571126458b6ad8\"],\"src/components/Spf120PlanningDossier.test.tsx\":[null,\"83bff85bf7665c6f8644847e9dac3b8936abc6c7\"]}")
P=argparse.ArgumentParser();P.add_argument('--base',choices=['blacklg','detail','section','price','utility-price'],required=True);P.add_argument('--lane',choices=['A0','B','A1'],required=True);P.add_argument('--source-root',type=Path,required=True);P.add_argument('--dist',type=Path,required=True);P.add_argument('--expected-build-sha',required=True);P.add_argument('--baseline-receipt',type=Path);P.add_argument('--width',type=int,choices=[320,390,1440],required=True);P.add_argument('--case',choices=['all',*CASES],default='all');P.add_argument('--out',type=Path,required=True);P.add_argument('--chrome',default='/tmp/gk-chromium/chromium');a=P.parse_args()
D=a.source_root.resolve();dist=a.dist.resolve();O=a.out.resolve()
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
git=lambda p:hashlib.sha1(b'blob '+str(len(b:=p.read_bytes())).encode()+b'\0'+b).hexdigest()
assert dist.parent==D and sha(dist/'index.html')==a.expected_build_sha
if a.lane!='B':assert a.expected_build_sha==BASE_BUILDS[a.base]
def pinned():
 for f,hs in PINS.items():
  want=hs[1 if a.lane=='B' else 0]
  if want is None:
   if (D/f).exists():return False
  elif not(D/f).is_file()or git(D/f)!=want:return False
 for f,h in {"src/components/ApparelLg90CheckoutComparison.test.tsx":"072bfe3e2b8fc11c45c2b4d9ff50da691f118013","src/components/ApparelLg90CheckoutComparison.tsx":"3f0e58a9dce4d7b54ca9780917f67997daa297c9","src/components/BakeryNarrowCheckoutComparison.test.tsx":"a62e39f4a73c39cc58af0d33c94f9631c64fe1da","src/components/BakeryNarrowCheckoutComparison.tsx":"cfc0d92694f63424bef1f9f901cbbd438ad18b62","src/lib/apparelLg90CheckoutComparison.ts":"183bed6ed9a4c05279000f76b5f2f849caab7a0c","src/lib/bakeryNarrowCheckoutComparison.ts":"d47b933e4b9a5b6c75fff95ec0b4fb0de84b549d"}.items():
  if git(D/f)!=h:return False
 if a.base in ('detail','section','price','utility-price'):
  for f,h in {"src/App.tsx":"d7f392f9f81a6b0075371c3798ecc575ee44e661","src/components/TenantEntranceRevealDetailDownload.test.tsx":"7c92766f40bbfd655d227d18766ef1722d3391d9","src/components/TenantEntranceRevealDetailDownload.tsx":"fa4e67534c3f2ecd536a47dab21862e4c2f04726","src/lib/tenantEntranceRevealDetailSvg.test.ts":"4263e858bce3586fc91149e48d8d634a29063aec","src/lib/tenantEntranceRevealDetailSvg.ts":"7a202b6a13f9fde3033da6a3343d4f5f413007d5"}.items():
   if git(D/f)!=h:return False
 if a.base in ('section','price','utility-price'):
  for f,h in {"src/components/ViewPanel.tsx":"168d533bcd287abe77fbef2d04ceb14cf7c99aef","src/components/ViewSectionBoxControls.css":"f3eed79aae3ab26dbf1710e01c6062b9e389b2da","src/components/ViewSectionBoxControls.test.tsx":"b8a9b1b01265671d29cc159e1ead9e40e5c75de4","src/components/ViewSectionBoxControls.tsx":"a1066b99dc529c896d745d1a78aaf53caf535444"}.items():
   if git(D/f)!=h:return False
 if a.base in ('price','utility-price'):
  for f,h in {"src/components/ManufacturerReferenceBudgetSummary.css":"49cd06656d85fa649f957d9a896a0abd54d62780","src/components/ManufacturerReferenceBudgetSummary.test.tsx":"52c2dd813389271f2068e29d142ea5a83876f918","src/components/ManufacturerReferenceBudgetSummary.tsx":"3daaac08de10ec6b635d1d714c1fe74adc7b2e09","src/components/MetricsPanel.tsx":"89dbcf613efac056cf21892f2e057e48f2dfbba8"}.items():
   if git(D/f)!=h:return False
 if a.base=='utility-price':
  for f,h in {"src/lib/tenantServiceReferenceAuditCsv.test.ts":"56cfd492a4cbab735eb638ed49db4a142a9e73b8","src/lib/tenantServiceReferenceAuditCsv.ts":"98de40e821b53b752dd481ee5352dbb994b3c4db","src/components/TenantServiceReferencePanel.test.tsx":"ddb5a02b91ea0f59e6c03bc11f5e873d3ad107e8","src/components/TenantServiceReferencePanel.tsx":"d7f34418de8fed9a99c4f1fe195c15f80ae29a26"}.items():
   if git(D/f)!=h:return False
 return git(D/'src/lib/spf120HoodReference.ts')=='2e3e8b18a851de3dd9c7cca2f34e61beea79d40a'and git(D/'src/lib/gvfrMountReferenceV1.ts')=='8c05bc1ce68c8575ca60c45eb77a52ace48993b8'
assert pinned()
for _,_,p,hash_,_ in CASES.values():assert sha(D/p)==hash_
assert sha(D/'evidence/round14/fixtures/round14-34-zone.floorplan.json')=='b796077186cca606d0d5968a6f182a9abbb0ca2370c0b877777193a28748d501'
source_paths=re.findall(r"from '../../(assets/samples/[^']+)\?raw'",(D/'src/lib/businessSampleLibrary.ts').read_text());manifest={}
for p in source_paths:
 v=json.loads((D/p).read_text())
 for s in v.get('scenes',[v]):assert s['id']not in manifest;manifest[s['id']]=s
EXPECTED_MENU=['cafe-compact','ramen-quick','bakery','convenience','apparel','mini-super','cafe-espresso','bakery-workline-width-variants','bakery-equipment-line','bakery-mixer-line','ramen-fryer-extension','apparel-smalltop-checkout','ramen-bs096-width-trial','convenience-open-chilled-trial','convenience-board-gondola-trial','bakery-tre-nb-width-trial','ramen-hr120bt-cold-access-trial','ramen-mrycl06-fixed-trial','bakery-mbk4-stand-trial','ramen-mihl10-reference-trial','convenience-mrs060-closed-freezer-trial','mini-super-mpr3-receiving-trial','ramen-vtb20-estimated-ticket-trial','bakery-nkb120-display-trial','apparel-cutaway-checkout','mini-super-rcs612n-bagging-trial','mini-super-sar-es90fu-island-trial']
assert set(manifest)==set(EXPECTED_MENU) and len(manifest)==27
selection=list(CASES)if a.case=='all'else[a.case]
for sid,(n,m,_,_,ver)in CASES.items():
 s=manifest[sid];g=next(g for g in s['gaps']if g['key']=='hood')
 assert (len(s['fixtures']),len(s['gaps']),len(s['zones']),len(s['routes']),len(s.get('planningMemos',[])))==(n,5,5,1,m)and s['footprintMm']==[7000,11000]and s['ceilingHeightMm']==2700
 assert g['backlogIds']==['BL-026']and g['placementState']=='unplaced'and 'requiredRectMm'not in g and g['candidateReference']['state']=='unregistered-reference'
assert not O.exists();O.mkdir(parents=True)
r={'scope':'public 2D source-only SPF120 reference; original gaps and ordinary outputs unchanged; no actual ventilation or installation assessment','base':a.base,'lane':a.lane,'build':a.expected_build_sha,'width':a.width,'cases':selection,'clock':'2026-12-25T13:35:00.000Z','checks':{},'screens':{},'downloads':{},'semantic':{},'errors':{}}
baseline=json.loads(a.baseline_receipt.read_text())if a.baseline_receipt else None
if a.lane!='A0':assert baseline and baseline['lane']=='A0'and baseline['base']==a.base and baseline['build']==BASE_BUILDS[a.base]and baseline['pass']and all(baseline[k]==r[k]for k in ('width','cases','clock'))
def ck(k,v):r['checks'][k]=bool(v);assert v,k
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*_):pass
srv=socketserver.TCPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(dist)));threading.Thread(target=srv.serve_forever,daemon=True).start();origin=f'http://127.0.0.1:{srv.server_address[1]}'
exports={'json':('JSON','プロジェクト保存・再読込用'),'svg':('SVG図面','A3・標準尺度・mm寸法'),'dxf':('DXF','R12・1単位=1m／取込時にm指定・自動倍率非保証'),'fixtures.csv':('什器表CSV','階ID・階名付き什器一覧'),'zones.csv':('面積表CSV','階ID・階名付きゾーン一覧'),'specifications.csv':('仕様根拠CSV','現在階・登録寸法差／価格出典（参考）')}
try:
 with sync_playwright()as pw:
  B=pw.chromium.launch(executable_path=a.chrome,headless=True,args=['--no-sandbox','--disable-gpu','--disable-webgl','--disable-dev-shm-usage'])
  try:
   for sid in selection:
    n,m,_,_,ver=CASES[sid];source=manifest[sid]
    C=B.new_context(viewport={'width':a.width,'height':900 if a.width==1440 else 844 if a.width==390 else 680},device_scale_factor=1,accept_downloads=True,has_touch=a.width!=1440,reduced_motion='reduce')
    C.route('**/*',lambda z:z.continue_()if z.request.url.startswith(origin+'/')or z.request.url.startswith(('blob:','data:'))else z.abort())
    pg=C.new_page();pg.clock.set_fixed_time(r['clock']);pg.set_default_timeout(25000);pg.on('pageerror',lambda e:r['errors'].update({sid+':pageerror':str(e)}))
    def c(k,v):ck(sid+':'+k,v)
    def btn(t,scope=None):return(pg if scope is None else scope).get_by_role('button',name=t,exact=True)
    def cap(name,loc=None):
     f=O/f'{sid}-{name}.png'
     (pg if loc is None else loc).screenshot(path=str(f));r['screens'][f.name]=sha(f)
    def close_drawer():
     scrim=pg.locator('.panel-scrim')
     if scrim.count()and scrim.is_visible():
      drawer=pg.locator('.right-panel[role="dialog"]')
      if drawer.count()and drawer.is_visible():btn('編集パネルを閉じる',drawer).click()
      else:pg.keyboard.press('Escape')
      scrim.wait_for(state='hidden');pg.wait_for_function("()=>!document.querySelector('.app-header')?.inert")
    def right():
     p=pg.locator('.right-panel')
     if p.count()and p.is_visible():return p
     if a.width!=1440:close_drawer()
     btn('編集パネルを開く').click();expect(p).to_be_visible();return p
    def tab(t):
     p=right();p.get_by_role('tab',name=t,exact=True).click();return p
    def dl(kind,name):
     p=tab('出力').locator('[data-role="standard-plan-exports"]');title,note=exports[kind]
     loc=p.get_by_role('button',name=re.compile('^'+re.escape(title)+r'\s*'+re.escape(note)+'$'));expect(loc).to_have_count(1)
     with pg.expect_download(timeout=60000)as ev:loc.click()
     f=O/f'{sid}-{name}';ev.value.save_as(str(f));r['downloads'][f.name]={'sha256':sha(f),'bytes':f.stat().st_size};return f
    def normal(stage):return {k:dl(k,stage+'.'+k)for k in exports}
    def cost():
     p=tab('指標');pg.wait_for_timeout(300);budget=p.locator('[data-role="manufacturer-reference-budget"]');estimate=p.locator('[data-role="fixture-estimate-disclosure"] > summary')
     expect(budget).to_be_visible();expect(estimate).to_be_visible();return {'manufacturer':budget.inner_text(),'estimate':estimate.get_attribute('aria-label'),'subtotal':budget.locator('[data-role="manufacturer-reference-subtotal"]').inner_text()}
    def panel_select(key=None,first=False):
     p=tab('表示');panel=p.locator('[data-role="planning-reservation-panel"]');expect(panel).to_be_visible()
     toggle=btn('未配置予約（5）',panel)
     if toggle.get_attribute('aria-pressed')!='true':toggle.click()
     sel=panel.locator('select[data-role="planning-reservation-select"]');expect(sel).to_have_count(1)
     if first:
      c('no-initial-selection',sel.input_value()=='' and panel.locator('[data-role="spf120-planning-dossier"]').count()==0)
     if key is not None:sel.select_option(key);expect(sel).to_have_value(key)
     return panel
    def overflow():
     v=pg.evaluate("()=>({w:innerWidth,d:document.documentElement.scrollWidth,p:document.querySelector('.right-panel').clientWidth,ps:document.querySelector('.right-panel').scrollWidth})")
     return v['d']<=v['w']+1 and v['ps']<=v['p']+1
    def check_no_geometry():
     close_drawer();svg=pg.locator('.editor2d-svg');ov=svg.locator('[data-role="planning-reservation-overlay"]');expect(ov).to_have_count(1)
     c('hood-no-rect-or-fit-extent',ov.locator('[data-gap-key="hood"]').count()==0 and ov.locator('[data-role="planning-reservation-outline"]').count()==3 and ov.locator('[data-fit-extent]').count()==0)
    try:
     pg.goto(origin+'/',wait_until='domcontentloaded');p=tab('出力');menu=p.get_by_role('combobox',name='業態別設計サンプル')
     c('menu27-exact',menu.locator('option').evaluate_all('es=>es.map(e=>e.value)')==EXPECTED_MENU)
     menu.select_option(sid);btn('選択中の業態サンプルを読み込む',p).click();btn('読み込んで置き換える').click();close_drawer();pg.locator('button[data-group-value="plan"]').click()
     before=normal('before');doc=json.loads(before['json'].read_text());pr=doc['project']['planningReference'];g=next(q for q in pr['gaps']if q['key']=='hood')
     c('exact-source-identity-counts',doc['project']['id']=='business-sample-'+sid and len(doc['fixtures'])==n and len(doc['zones'])==5 and len(pr['gaps'])==5 and len(pr.get('planningMemos',[]))==m and pr['origin']['sourceVersion']==ver and pr['origin']['sourceLevelId']=='level_ground')
     expected=[]
     for x in source['gaps']:
      y={k:x[k]for k in ('key','label','priority','reason')};y['backlogIds']=x.get('backlogIds',[]);y['state']='unplaced-reference'
      for k in ('sizeBasis','candidateReference'):
       if k in x:y[k]=x[k]
      if 'requiredRectMm'in x:y['rectMm']=x['requiredRectMm']
      expected.append(y)
     c('all-original-gap-records-exact',pr['gaps']==expected and g['backlogIds']==['BL-026']and 'rectMm'not in g and g['state']=='unplaced-reference')
     c('no-SPF-or-FO-model-placement',not any(f.get('model')in ['SPF-120','FO-150','FO-250']for f in doc['fixtures']))
     c('CSV-quantity-exact',all(len(list(csv.DictReader(io.StringIO(before[x].read_text(encoding='utf-8-sig')))))==n for x in ('fixtures.csv','specifications.csv')))
     budget0=cost();panel=panel_select('hood',first=True);c('unplaced-no-rect-label','位置・寸法未確定（図示なし）'in panel.locator('[data-role="planning-reservation-detail"]').inner_text())
     q=panel.locator('[data-role="spf120-planning-dossier"]')
     if a.lane=='B':
      expect(q).to_have_attribute('data-state','source-reference-only');details=q.locator('details[data-role="spf120-source-details"]');summary=details.locator(':scope > summary')
      c('default-closed-compact',details.get_attribute('open')is None and 'SPF-120 · 1200 × 700 × 850 mm'in summary.inner_text()and '取付・風量未確認'in q.locator('[data-role="spf120-placement-status"]').inner_text())
      c('summary-target44',summary.bounding_box()['height']>=44 and summary.bounding_box()['width']>=44)
      c('hidden-long-source-default',not q.locator('[data-role="spf120-source-mount-example"]').is_visible());c('closed-no-horizontal-overflow',overflow());cap('closed-viewport');cap('closed-card',q)
      if a.width==1440:summary.focus();summary.press('Enter')
      else:summary.tap()
      expect(details).to_have_attribute('open','');c('expanded-no-horizontal-overflow',overflow());txt=details.inner_text()
      c('source-examples-and-actual-unset',all(t in txt for t in ['メーカー断面の図示例（現場値ではない）','天井 2300／前幕下 FL 2000／後部下端 FL 1450 mm','2150 mm','1000 mm以上','現図の位置・取付FL・固定先・開口・実風量・離隔：未確定','施工・消防・法令・機能を判定しません']))
      c('FO-distinct-source-only',all(t in txt for t in ['FO-150：500 × 150 × 8 mm','440 × 110 mm','FO-250：500 × 250 × 8 mm','440 × 210 mm','GV-FR一般吸込とは別製品','未採用']))
      for label,url in [('メーカー製品','https://no1-santa.com/products/chubo.html'),('取付例PDF','https://no1-santa.com/pdf/santa-hood.pdf#page=2'),('寸法表PDF','https://no1-santa.com/pdf/santa-hood.pdf#page=3'),('別売品PDF','https://no1-santa.com/pdf/santa-hood.pdf#page=4')]:
       link=details.get_by_role('link',name=label,exact=True);c('source-link-'+label,link.get_attribute('href')==url and link.bounding_box()['height']>=44)
      cap('expanded-card',details);summary.focus();summary.press('Space');expect(details).not_to_have_attribute('open','');c('keyboard-close',details.get_attribute('open')is None)
     else:
      c('baseline-original-candidate-no-new-dossier',q.count()==0 and 'SPF-120 D700/H850 未加工単体参考・未登録'in panel.locator('[data-role="planning-reservation-detail"]').inner_text());cap('baseline-card',panel.locator('[data-role="planning-reservation-detail"]'))
     check_no_geometry();panel=panel_select('noodle');c('other-gap-no-SPF',panel.locator('[data-role="spf120-planning-dossier"]').count()==0)
     panel=panel_select('hood');toggle=btn('未配置予約（5）',panel);toggle.click();c('OFF-no-SPF',panel.locator('[data-role="spf120-planning-dossier"]').count()==0)
     after=normal('after');c('ordinary-six-exports-byte-exact',all(before[k].read_bytes()==after[k].read_bytes()for k in before))
     budget1=cost();c('ordinary-quantity-cost-summary-exact',budget1==budget0);r['semantic'][sid]={'budget':budget0,'gapCount':len(pr['gaps']),'fixtureCount':len(doc['fixtures']),'zoneCount':len(doc['zones']),'sourceVersion':ver}
     if baseline:
      c('cross-lane-quantity-cost-source',r['semantic'][sid]==baseline['semantic'][sid])
      c('cross-lane-six-export-byte-exact',all(r['downloads'][f'{sid}-{phase}.{k}']==baseline['downloads'][f'{sid}-{phase}.{k}']for phase in ('before','after')for k in exports))
     if sid=='ramen-fryer-extension':
      close_drawer();target=doc['fixtures'][0];loc=pg.locator('#floorplan-editor-fixture-'+target['id']);loc.focus();loc.press('Enter');svg=pg.locator('.editor2d-svg');svg.focus();pg.keyboard.press('ArrowRight')
      changed=json.loads(dl('json','ordinary-changed.json').read_text());c('actual-edit-changed-existing-placement',next(v for v in changed['fixtures']if v['id']==target['id'])['x']!=target['x'])
      panel=panel_select('hood');q=panel.locator('[data-role="spf120-planning-dossier"]')
      if a.lane=='B':expect(q).to_have_attribute('data-state','hold');c('edited-origin-HOLD-no-source-numbers','原本照合HOLD'in q.inner_text()and q.locator('details').count()==0 and 'FO-150'not in q.inner_text());cap('edited-HOLD',q)
      else:c('baseline-no-dossier-on-edit',q.count()==0)
      close_drawer();svg.focus();pg.keyboard.press('Control+z');rest=json.loads(dl('json','ordinary-restored.json').read_text());c('undo-exact-except-updatedAt',{k:v for k,v in rest.items()if k!='updatedAt'}=={k:v for k,v in doc.items()if k!='updatedAt'})
      panel=panel_select('hood');q=panel.locator('[data-role="spf120-planning-dossier"]')
      if a.lane=='B':expect(q).to_have_attribute('data-state','source-reference-only');c('source-reference-restored-after-Undo',q.locator('details').get_attribute('open')is None);cap('restored',q)
     c('no-WebGL',pg.locator('canvas[aria-label="店舗3Dプレビュー"]').count()==0)
    except Exception as e:
     r['errors'][sid]=str(e)
     try:cap('HOLD-observed')
     except Exception:pass
     raise
    finally:C.close()
  finally:B.close()
except Exception as e:r['errors']['fatal']=str(e)
finally:srv.shutdown();srv.server_close()
r['sourcePinPreserved']=pinned();r['pass']=not r['errors']and r['sourcePinPreserved']and set(r['semantic'])==set(selection)and bool(r['checks'])and all(r['checks'].values())
(O/'receipt.json').write_text(json.dumps(r,ensure_ascii=False,indent=2)+'\n');print('PASS'if r['pass']else'HOLD',len(r['checks']));sys.exit(0 if r['pass']else 1)
