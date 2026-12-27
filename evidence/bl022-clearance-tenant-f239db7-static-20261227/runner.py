"""BL022 independent conditional drawing arithmetic. Current adopted six rows preserved, no actual clearance, placement, heat-source, installation or utility approval."""
import argparse,hashlib,json,re,functools,http.server,socketserver,threading,sys,csv,io,struct,time
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
CASES={"ramen-quick":[21,0,"assets/samples/business-samples-linked.json","f02cc25d04545c9cd7658cc85e218a54cafd0b057c008221e79a7c17e6c3ce15","manifest-v1-fnv32-e07a92d1-6258"],"ramen-bs096-width-trial":[23,1,"assets/samples/ramen-bs096-width-trial.json","5e709f996033a1399940d5b1e963b6f42584ba9d86cdf5202cb6157ad4fe0c44","manifest-v1-fnv32-13877d85-7893"],"ramen-fryer-extension":[22,0,"assets/samples/ramen-fryer-extension.json","e9d07b2aa0a6d23de359ab67a8bca2e8844828ccf38f8e41b0742f7335020c74","manifest-v1-fnv32-67a38de0-6947"],"ramen-hr120bt-cold-access-trial":[22,1,"assets/samples/ramen-hr120bt-cold-access-trial.json","50babc7971c3399dac3c78ce9c612c45aea0a0bdb519187e8614d96c832ab552","manifest-v1-fnv32-c1fb556d-7864"],"ramen-mihl10-reference-trial":[24,2,"assets/samples/ramen-mihl10-reference-trial.json","d46538b9dbc1096f0a43d951ffb99d2293d84004e6ca63ceb7f3354eed5b0207","manifest-v1-fnv32-f38ee6fe-9520"],"ramen-mrycl06-fixed-trial":[23,1,"assets/samples/ramen-mrycl06-fixed-trial.json","d4839228140dd3e3535e35037ba7ad128728ca826e8cdcf0edd85e5daf569562","manifest-v1-fnv32-9cbbdac5-8532"],"ramen-vtb20-estimated-ticket-trial":[25,3,"assets/samples/ramen-vtb20-estimated-ticket-trial.json","be7a66b74c9c3d643e42af173a5da4ee0c03b6975187f084b800985f9c95adbb","manifest-v1-fnv32-d92f4d38-10800"]}
BROWSER_SHA='78af8b346e62fd075f14f898754c867a217302095cac0efb5560f9307aff3121'
P=argparse.ArgumentParser();P.add_argument('--lane',choices=['A0','B','A1'],required=True);P.add_argument('--source-root',type=Path,required=True);P.add_argument('--dist',type=Path,required=True);P.add_argument('--expected-build-sha',required=True);P.add_argument('--source-pin',type=Path,required=True);P.add_argument('--source-pin-sha',required=True);P.add_argument('--baseline-receipt',type=Path);P.add_argument('--baseline-receipt-sha');P.add_argument('--width',type=int,choices=[320,390,1440],required=True);P.add_argument('--case',choices=['all','representative',*CASES],default='all');P.add_argument('--out',type=Path,required=True);P.add_argument('--chrome',default='/workspace/scratch/ccdb7c42ce26/restore-browser/chromium/chromium');a=P.parse_args()
D=a.source_root.resolve();dist=a.dist.resolve();O=a.out.resolve();b=a.lane=='B'
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
assert re.fullmatch('[0-9a-f]{64}',a.source_pin_sha) and sha(a.source_pin)==a.source_pin_sha
pin=json.loads(a.source_pin.read_text())
assert pin['baseCommit']=='f239db7aa7719abb3003f90fabcb6907bbc15394' and pin['baseBuild']=='2725c7b20bdc58d6d76605c6ca2acd100c8229aea575c22a3924313aeda30f70'
assert all(isinstance(pin[k],str) and re.fullmatch('[0-9a-f]{64}',pin[k])for k in ('baseBuild','candidateBuild','runnerSHA')) and pin['baseBuild']!=pin['candidateBuild']
assert sha(Path(__file__))==pin['runnerSHA']
assert D==Path(pin['candidate' if b else 'base']).resolve() and dist.parent==D and dist.is_dir() and sha(dist/'index.html')==a.expected_build_sha==pin['candidateBuild' if b else 'baseBuild']
assert sha(Path(a.chrome))==BROWSER_SHA
assert pin['expectedChangedPaths']==['src/components/NoodleCombustibleReferencePanel.test.tsx','src/components/NoodleCombustibleReferencePanel.tsx','src/components/NoodlePlanningComparisonPanel.tsx','src/lib/noodleCombustibleReference.ts']
assert sorted(k for k in set(pin['baselineFiles'])|set(pin['candidateFiles'])if pin['baselineFiles'].get(k)!=pin['candidateFiles'].get(k))==pin['expectedChangedPaths']
def inv(dirs):return {str(f.relative_to(D)):sha(f)for d in dirs for f in (D/d).rglob('*')if f.is_file()}
def pinned():
 files=inv(('src','assets','public','scripts','docs'))
 files.update({k:sha(D/k)for k in ('package.json','package-lock.json','index.html','vite.config.ts','tsconfig.app.json','tsconfig.json','tsconfig.node.json')})
 return files==pin['candidateFiles' if b else 'baselineFiles'] and inv(('dist',))==pin['candidateDist' if b else 'baselineDist'] and sum(k.startswith('src/')for k in files)==(1163 if b else 1160)
assert pinned()
for _,_,p,hash_,_ in CASES.values():assert sha(D/p)==hash_
source_paths=re.findall(r"from '../../(assets/samples/[^']+)\?raw'",(D/'src/lib/businessSampleLibrary.ts').read_text());manifest={}
for p in source_paths:
 v=json.loads((D/p).read_text())
 for s in v.get('scenes',[v]):assert s['id']not in manifest;manifest[s['id']]=s
EXPECTED_MENU=['cafe-compact','ramen-quick','bakery','convenience','apparel','mini-super','cafe-espresso','bakery-workline-width-variants','bakery-equipment-line','bakery-mixer-line','ramen-fryer-extension','apparel-smalltop-checkout','ramen-bs096-width-trial','convenience-open-chilled-trial','convenience-board-gondola-trial','bakery-tre-nb-width-trial','ramen-hr120bt-cold-access-trial','ramen-mrycl06-fixed-trial','bakery-mbk4-stand-trial','ramen-mihl10-reference-trial','convenience-mrs060-closed-freezer-trial','mini-super-mpr3-receiving-trial','ramen-vtb20-estimated-ticket-trial','bakery-nkb120-display-trial','apparel-cutaway-checkout','mini-super-rcs612n-bagging-trial','mini-super-sar-es90fu-island-trial']
assert set(manifest)==set(EXPECTED_MENU) and len(manifest)==27
selection=list(CASES)if a.case=='all'else['ramen-fryer-extension']if a.case=='representative'else[a.case]
for sid,(n,m,_,_,ver)in CASES.items():
 s=manifest[sid];g=next(g for g in s['gaps']if g['key']=='noodle')
 assert (len(s['fixtures']),len(s['gaps']),len(s['zones']),len(s['routes']),len(s.get('planningMemos',[])))==(n,5,5,1,m)and s['footprintMm']==[7000,11000]and s['ceilingHeightMm']==2700
 assert g['backlogIds']==['BL-022']and g['placementState']=='unplaced'and g['requiredRectMm']==[1550,250,900,650]
 assert ('candidateReference'not in g) if sid=='ramen-quick' else g['candidateReference']=={'label':'MREY参考・未登録','state':'unregistered-reference'}
assert not O.exists()
r={'scope':'BL022 independent source-only hypothetical combustible-material drawing arithmetic nested disclosure; existing six rows unchanged; no placement, demand, price, actual wall/heat conditions or geometry admission','sourcePinSHA256':sha(a.source_pin),'runnerSHA256':sha(Path(__file__)),'browserSha':BROWSER_SHA,'lane':a.lane,'build':a.expected_build_sha,'width':a.width,'cases':selection,'clock':'2026-12-27T04:07:00.000Z','checks':{},'screens':{},'downloads':{},'semantic':{},'layoutMetrics':{},'captureProof':{},'errors':{}}
baseline=None
if a.lane!='A0':
 assert a.baseline_receipt and a.baseline_receipt_sha and re.fullmatch('[0-9a-f]{64}',a.baseline_receipt_sha) and sha(a.baseline_receipt)==a.baseline_receipt_sha
 baseline=json.loads(a.baseline_receipt.read_text());r['baselineReceiptSha']=a.baseline_receipt_sha
 assert baseline['lane']=='A0' and baseline['sourcePinSHA256']==r['sourcePinSHA256'] and baseline['runnerSHA256']==r['runnerSHA256'] and baseline['build']==pin['baseBuild'] and baseline['browserSha']==BROWSER_SHA and baseline['pass'] and baseline['sourcePinPreserved'] and bool(baseline['checks']) and all(baseline['checks'].values()) and not baseline['errors'] and all(baseline[k]==r[k]for k in ('width','cases','clock'))
 for sid in selection:
  for phase in ('before','after'):
   for ext in ('json','svg','dxf','fixtures.csv','zones.csv','specifications.csv'):
    name=f'{sid}-{phase}.{ext}';p=a.baseline_receipt.parent/name
    assert p.is_file() and baseline['downloads'][name]=={'sha256':sha(p),'bytes':p.stat().st_size}
else:assert not a.baseline_receipt and not a.baseline_receipt_sha
O.mkdir(parents=True)
def ck(k,v):r['checks'][k]=bool(v);assert v,k
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*_):pass
srv=socketserver.TCPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(dist)));threading.Thread(target=srv.serve_forever,daemon=True).start();origin=f'http://127.0.0.1:{srv.server_address[1]}'
exports={'json':('JSON','プロジェクト保存・再読込用'),'svg':('SVG図面','A3・標準尺度・mm寸法'),'dxf':('DXF','R12・1単位=1m／取込時にm指定・自動倍率非保証'),'fixtures.csv':('什器表CSV','階ID・階名付き什器一覧'),'zones.csv':('面積表CSV','階ID・階名付きゾーン一覧'),'specifications.csv':('仕様根拠CSV','現在階・登録寸法差／価格出典（参考）')}
try:
 with sync_playwright()as pw:
  B=pw.chromium.launch(executable_path=a.chrome,headless=True,args=['--no-sandbox','--disable-gpu','--disable-webgl','--disable-dev-shm-usage'])
  assert B.version=='158.0.8127.0';r['browserVersion']=B.version
  try:
   for sid in selection:
    n,m,_,_,ver=CASES[sid];source=manifest[sid]
    C=B.new_context(viewport={'width':a.width,'height':900 if a.width==1440 else 844 if a.width==390 else 680},device_scale_factor=1,accept_downloads=True,has_touch=a.width!=1440,reduced_motion='reduce')
    C.route('**/*',lambda z:z.continue_()if z.request.url.startswith(origin+'/')or z.request.url.startswith(('blob:','data:'))else z.abort())
    pg=C.new_page();pg.clock.set_fixed_time(r['clock']);pg.set_default_timeout(25000);pg.on('pageerror',lambda e:r['errors'].update({sid+':pageerror':str(e)}))
    def c(k,v):ck(sid+':'+k,v)
    def btn(t,scope=None):return(pg if scope is None else scope).get_by_role('button',name=t,exact=True)
    def capture_state():
     return pg.evaluate("""()=>{const box=(e)=>{if(!e)return null;const b=e.getBoundingClientRect(),s=getComputedStyle(e);return {shown:!!(b.width&&b.height&&s.display!=='none'&&s.visibility!=='hidden'),rect:[b.x,b.y,b.width,b.height],scrollTop:e.scrollTop,scrollLeft:e.scrollLeft}};const rp=document.querySelector('.right-panel'),lp=document.querySelector('.left-panel'),sel=document.querySelector('[data-role="planning-reservation-select"]'),f=document.activeElement;return {viewport:[innerWidth,innerHeight],visual:visualViewport?[visualViewport.width,visualViewport.height,visualViewport.scale]:null,root:[document.documentElement.clientWidth,document.documentElement.clientHeight],mobile:matchMedia('(max-width:1024px)').matches,right:box(rp),left:box(lp),rightCount:document.querySelectorAll('.right-panel').length,selected:sel?.value??null,selectedTab:rp?.querySelector('[role="tab"][aria-selected="true"]')?.textContent??null,actualOpen:document.querySelector('[data-role="noodle-comparison-details"]')?.open??null,syntheticOpen:document.querySelector('[data-role="noodle-synthetic-details"]')?.open??null,conditionalOpen:document.querySelector('[data-role="noodle-combustible-reference"]')?.open??null,active:[f?.tagName??null,f?.id??null,f?.getAttribute('role')??null,f?.getAttribute('data-role')??null]}}""")
    def cap(name,loc=None):
     # Viewport-only capture: never invoke locator.screenshot or full_page mode.
     # The original tall locator capture produced a displaced canvas instead of
     # the card. Scroll a short visible anchor legitimately before imaging.
     f=O/f'{sid}-{name}.png';anchor=None
     if loc is not None:
      expect(loc).to_be_visible();loc.scroll_into_view_if_needed();anchor=loc.bounding_box()
      c('capture-'+name+'-anchor-visible',anchor is not None and anchor['height']>0 and anchor['width']>0 and anchor['y']<pg.viewport_size['height'] and anchor['y']+anchor['height']>0 and anchor['x']<pg.viewport_size['width'] and anchor['x']+anchor['width']>0)
     pre=capture_state()
     pg.screenshot(path=str(f),full_page=False,caret='initial')
     post=capture_state();png=f.read_bytes();assert png[:8]==b'\x89PNG\r\n\x1a\n';image_size=list(struct.unpack('>II',png[16:24]))
     r['screens'][f.name]=sha(f);r['captureProof'][f.name]={'mode':'viewport-only','imageSize':image_size,'anchorRect':anchor,'before':pre,'after':post}
     if name!='HOLD-observed':
      expected=[a.width,900 if a.width==1440 else 844 if a.width==390 else 680]
      c('capture-'+name+'-viewport-panel-invariant',pre==post and image_size==expected and pre['viewport']==expected and pre['rightCount']==1 and pre['right'] is not None and pre['right']['shown'])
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
    def normal(stage):
     result={k:dl(k,stage+'.'+k)for k in exports}
     if baseline:
      for k,p in result.items():c(stage+'-A0-file-byte-exact-'+k,p.read_bytes()==(a.baseline_receipt.parent/p.name).read_bytes())
     return result
    def cost():
     p=tab('指標');pg.wait_for_timeout(300);budget=p.locator('[data-role="manufacturer-reference-budget"]');estimate=p.locator('[data-role="fixture-estimate-disclosure"] > summary')
     expect(budget).to_be_visible();expect(estimate).to_be_visible();return {'manufacturer':budget.inner_text(),'estimate':estimate.get_attribute('aria-label'),'subtotal':budget.locator('[data-role="manufacturer-reference-subtotal"]').inner_text()}
    def panel_select(key=None,first=False):
     p=tab('表示');panel=p.locator('[data-role="planning-reservation-panel"]');expect(panel).to_be_visible()
     toggle=btn('未配置予約（5）',panel)
     if toggle.get_attribute('aria-pressed')!='true':toggle.click()
     sel=panel.locator('select[data-role="planning-reservation-select"]');expect(sel).to_have_count(1)
     if first:
      c('no-initial-selection',sel.input_value()=='' and panel.locator('[data-role="noodle-planning-comparison"]').count()==0)
     if key is not None:sel.select_option(key);expect(sel).to_have_value(key)
     return panel
    def fit_pose(tag,invoke):
     close_drawer()
     if invoke:btn('図面全体を表示').click()
     pg.mouse.move(1,1);pg.evaluate('async()=>{await document.fonts.ready;return document.fonts.status}')
     start=time.monotonic();obs=[]
     for off in (2500,4000,5000):
      delay=off-1000*(time.monotonic()-start)
      if delay>0:pg.wait_for_timeout(delay)
      obs.append(pg.evaluate("""()=>{const svg=document.querySelector('svg.editor2d-svg'),g=svg?.querySelector(':scope > g[transform]');if(!g)return null;const m=z=>[z.a,z.b,z.c,z.d,z.e,z.f],rect=e=>{const q=e.getBoundingClientRect();return[q.x,q.y,q.width,q.height,q.right,q.bottom]};const ext=[...svg.querySelectorAll('[data-fit-extent=true]')].map(rect).filter(q=>q[2]>0&&q[3]>0),editor=svg.parentElement;return {transform:g.getAttribute('transform'),ctm:m(g.getCTM()),screen:m(g.getScreenCTM()),svgScreen:m(svg.getScreenCTM()),svgRect:rect(svg),extentCount:ext.length,extentUnion:[Math.min(...ext.map(z=>z[0])),Math.min(...ext.map(z=>z[1])),Math.max(...ext.map(z=>z[4])),Math.max(...ext.map(z=>z[5]))],selection:[...svg.querySelectorAll('[data-editor-entity][aria-pressed=true]')].map(z=>z.id),container:[editor.clientWidth,editor.clientHeight],font:document.fonts.status};}"""))
     c(tag+'-fit-observations-available',all(x and x['font']=='loaded' and x['extentCount']>0 for x in obs))
     pose=obs[-1];c(tag+'-fit-settled-exact',all(x==pose for x in obs));r.setdefault('fit',{}).setdefault(sid,{})[tag]={'raw':obs,'fixedOffsetsMs':[2500,4000,5000],'pose':pose};return pose
    def overflow():
     v=pg.evaluate("()=>({w:innerWidth,d:document.documentElement.scrollWidth,p:document.querySelector('.right-panel').clientWidth,ps:document.querySelector('.right-panel').scrollWidth})")
     return v['d']<=v['w']+1 and v['ps']<=v['p']+1
    def check_no_geometry():
     close_drawer();svg=pg.locator('.editor2d-svg');ov=svg.locator('[data-role="planning-reservation-overlay"]');expect(ov).to_have_count(1)
     c('original-noodle-rect-no-new-fit',ov.locator('[data-gap-key="noodle"]').count()==1 and ov.locator('[data-gap-key="noodle"]').get_attribute('data-rect-mm')=='1550,250,900,650' and ov.locator('[data-role="planning-reservation-outline"]').count()==3 and ov.locator('[data-fit-extent]').count()==0)
    try:
     pg.goto(origin+'/',wait_until='domcontentloaded');p=tab('出力');menu=p.get_by_role('combobox',name='業態別設計サンプル')
     c('menu27-exact',menu.locator('option').evaluate_all('es=>es.map(e=>e.value)')==EXPECTED_MENU)
     menu.select_option(sid);btn('選択中の業態サンプルを読み込む',p).click();btn('読み込んで置き換える').click();close_drawer();pg.locator('button[data-group-value="plan"]').click()
     before=normal('before');doc=json.loads(before['json'].read_text());pr=doc['project']['planningReference'];g=next(q for q in pr['gaps']if q['key']=='noodle')
     c('exact-source-identity-counts',doc['project']['id']=='business-sample-'+sid and len(doc['fixtures'])==n and len(doc['zones'])==5 and len(pr['gaps'])==5 and len(pr.get('planningMemos',[]))==m and pr['origin']['sourceVersion']==ver and pr['origin']['sourceLevelId']=='level_ground')
     expected=[]
     for x in source['gaps']:
      y={k:x[k]for k in ('key','label','priority','reason')};y['backlogIds']=x.get('backlogIds',[]);y['state']='unplaced-reference'
      for k in ('sizeBasis','candidateReference'):
       if k in x:y[k]=x[k]
      if 'requiredRectMm'in x:y['rectMm']=x['requiredRectMm']
      expected.append(y)
     c('all-original-gap-records-exact',pr['gaps']==expected and g['backlogIds']==['BL-022']and g['rectMm']==[1550,250,900,650] and g['state']=='unplaced-reference')
     c('no-new-electric-noodle-placement',not any(f.get('model')in ['MREY-L06','MREY-L04W','MREY-L04','MREY-06','MRY-CL04']for f in doc['fixtures']))
     c('CSV-quantity-exact',all(len(list(csv.DictReader(io.StringIO(before[x].read_text(encoding='utf-8-sig')))))==n for x in ('fixtures.csv','specifications.csv')))
     budget0=cost();pose0=fit_pose('before-reference',True);panel=panel_select('noodle',first=True)
     detail=panel.locator('[data-role="planning-reservation-detail"]')
     c('unplaced-original-frame','P0　麺ゆで機・未配置'in detail.inner_text() and detail.locator('[data-role="planning-reservation-frame"]').inner_text()=='元仮枠 W 900 × D 650 mm（参考）')
     if sid!='ramen-quick':c('candidate-label-retained','参考候補：MREY参考・未登録（登録・配置なし）'in detail.inner_text())
     q=panel.locator('[data-role="noodle-planning-comparison"]')
     old_card_height=detail.bounding_box()['height'];r['layoutMetrics'][sid]={'selectedClosedHeight':old_card_height}
     expect(q).to_have_count(1)
     if q.count()==1:
      expect(q).to_have_attribute('data-state','source-comparison-only')
      details=q.locator('details[data-role="noodle-comparison-details"]');summary=details.locator(':scope > summary')
      synth=q.locator('details[data-role="noodle-synthetic-details"]');synth_summary=synth.locator(':scope > summary')
      rows=q.locator('[data-role="noodle-actual-source-rows"]');example=q.locator('[data-role="noodle-synthetic-scenario"]')
      c('default-closed-compact',details.get_attribute('open')is None and summary.inner_text()=='麺ゆで機：寸法・方式比較（6機種）' and q.locator('[data-role="noodle-comparison-status"]').inner_text()=='比較のみ・未配置／適合未判定')
      c('summary-target44',summary.bounding_box()['height']>=44 and summary.bounding_box()['width']>=44)
      c('closed-no-source-or-virtual-visible',not rows.is_visible() and not example.is_visible()and not synth_summary.is_visible())
      c('closed-no-horizontal-overflow',overflow())
      if baseline:c('closed-height-exact-A0',old_card_height==baseline['layoutMetrics'][sid]['selectedClosedHeight'])
      cap('closed-viewport');cap('closed-card',summary)
      if a.width==1440:summary.focus();summary.press('Enter')
      else:summary.tap()
      expect(details).to_have_attribute('open','')
      c('expanded-actual-not-synthetic',rows.is_visible()and synth.get_attribute('open')is None and not example.is_visible())
      c('actual-reservation-only',all(t in q.locator('[data-role="noodle-actual-scenario"]').inner_text()for t in ['元の設計仮予約 900 × 650 mm','元枠−公称','設置余裕ではありません','現要求は未設定']))
      facts=[
       ('MREY-L06','600 × 600 × 800 mm','電気／自動・側面リフト／6籠・40 L','公称差 W +300／D +50 mm','図示リフト上端 1215 mm','430 mm','原寸参考形状合格／外観HOLD・未登録','06787'),
       ('MREY-L04W','400 × 600 × 800 mm','電気／自動・2籠同時／4籠・28 L','公称差 W +500／D +50 mm','図示リフト上端 未寸法','380 mm','原寸参考形状合格／外観HOLD・未登録','06800'),
       ('MREY-L04','600 × 450 × 800 mm','電気／自動・側面リフト／4籠・28 L','公称差 W +300／D +200 mm','図示リフト上端 1215 mm','430 mm','資料のみ・未登録','06786'),
       ('MREY-06','450 × 600 × 800 mm','電気／手動・自動なし／6籠・40 L','公称差 W +450／D +50 mm','リフトなし・給水管上端未確認','430 mm','独立参考候補・登録HOLD','06782'),
       ('MRY-CL06','600 × 700 × 800 mm','ガス／自動・側面リフト／6籠・48 L','公称差 W +300／D −50 mm','図示リフト上端 1190 mm／排気筒 1145 mm','未確認','既存参考登録・同等未判定','06797')]
      facts.append(('MRY-CL04','600 × 600 × 800 mm','ガス／自動・側面リフト／4籠・36 L','公称差 W +300／D +50 mm','図示リフト上端 1190 mm／排気筒 1145 mm','未確認','原寸参考形状合格／外観HOLD・未登録','06796'))
      c('actual-exact-order',rows.locator('[data-noodle-sku]').evaluate_all('es=>es.map(e=>e.dataset.noodleSku)')==[x[0]for x in facts])
      for sku,nominal,func,diff,raised,door,state,drawing in facts:
       row=rows.locator('[data-noodle-sku="'+sku+'"]')
       c('actual-facts-'+sku,row.locator('[data-role="noodle-source-nominal"]').inner_text()==nominal and row.locator('[data-role="noodle-source-function"]').inner_text()==func and row.locator('[data-role="noodle-actual-difference"]').inner_text()==diff and raised in row.locator('[data-role="noodle-reference-heights"]').inner_text()and ('扉前開き '+door) in row.locator('[data-role="noodle-reference-heights"]').inner_text() and row.locator('[data-role="noodle-model-state"]').inner_text()==state)
       link=row.get_by_role('link',name='図面 '+drawing,exact=True)
       c('source-link-'+sku,link.get_attribute('href')=='https://www.maruzen-kitchen.co.jp/pdf/syouninzu/'+sku+'.pdf' and link.bounding_box()['height']>=44)
       if sku!='MRY-CL06':
        expect(row.get_by_role('link',name='メーカー製品',exact=True)).to_have_count(1)
       if sku=='MRY-CL04':c('CL04-product-source-exact',row.get_by_role('link',name='メーカー製品',exact=True).get_attribute('href')=='https://www.maruzen-kitchen.co.jp/product/warmer-all/boiled-noodle-machine/item-noodle_rmn_030/')
       c('actual-no-price-or-placement-'+sku,not any(v in row.inner_text()for v in ['価格','円','設置可能','適合済']))
      oldrows=rows.locator('[data-noodle-sku]').evaluate_all('es=>es.map(e=>e.outerHTML)')
      r['layoutMetrics'][sid]['oldSixRowsExactDOM']=oldrows
      if baseline:c('old-six-exact-DOM',oldrows==baseline['layoutMetrics'][sid]['oldSixRowsExactDOM'])
      cond=q.locator('details[data-role="noodle-combustible-reference"]')
      c('conditional-panel-lane-scope',cond.count()==int(b))
      if b:
       expect(cond).to_have_attribute('data-state','conditional-drawing-arithmetic')
       condsum=cond.locator(':scope > summary');c('conditional-default-closed-summary44',cond.get_attribute('open')is None and condsum.inner_text()=='図面の離隔条件（壁材未確認）' and condsum.bounding_box()['height']>=44 and condsum.bounding_box()['width']>=44 and not cond.locator('[data-role="noodle-combustible-rows"]').is_visible())
       cap('conditional-closed',condsum)
      c('old-main-card-no-authoring',q.locator('button,input,select,form').count()==0)
      c('actual-expanded-no-overflow',overflow());r['layoutMetrics'][sid]['expandedHeight']=details.bounding_box()['height'];cap('actual-expanded-card',summary)
      if baseline:
       delta=details.bounding_box()['height']-baseline['layoutMetrics'][sid]['expandedHeight'];c('conditional-closed-added-height-only',0<=delta<=75 if b else delta==0)
      # Native Tab sequence from primary summary, no external link activation.
      summary.focus();summary.press('Tab');firstlink=rows.locator('[data-noodle-sku="MREY-L06"]').get_by_role('link',name='図面 06787',exact=True)
      if b:
       c('keyboard-conditional-summary',condsum.evaluate('(e)=>document.activeElement===e'))
       if a.width==1440:condsum.press('Enter')
       else:condsum.tap()
       expect(cond).to_have_attribute('open','')
       c('condition-unknown-actual-not-permission',cond.locator('[data-role="noodle-combustible-assumption"]').inner_text()=='両側・後方が図面の可燃物等条件と仮定。現壁材・熱源・接続未確認。正差・0も設置可ではない。' and '前開き・上方フード・実施工条件は別。実離隔・運転・設置を認証しない。' in cond.inner_text())
       f=[('MRY-CL04','側各200／後150 mm','W1000 × D750 mm','−100 / −100 mm','06796'),('MRY-CL06','側各200／後150 mm','W1000 × D850 mm','−100 / −200 mm','06797'),('MREY-L06','側各0／後50 mm','W600 × D650 mm','+300 / 0 mm','06787'),('MREY-L04W','側各0／後50 mm','W400 × D650 mm','+500 / 0 mm','06800')]
       c('conditional-four-exact-order',cond.locator('[data-noodle-combustible-sku]').evaluate_all('es=>es.map(e=>e.dataset.noodleCombustibleSku)')==[v[0]for v in f])
       for sku,material,body,diff,draw in f:
        row=cond.locator('[data-noodle-combustible-sku="'+sku+'"]');link=row.locator('[data-role="noodle-combustible-source"]')
        c('conditional-facts-'+sku,row.locator('[data-role="noodle-combustible-material-mm"]').inner_text()==material and row.locator('[data-role="noodle-combustible-body-mm"]').inner_text()==body and row.locator('[data-role="noodle-combustible-difference"]').inner_text()==diff and link.inner_text()=='図面 '+draw and link.get_attribute('href')=='https://www.maruzen-kitchen.co.jp/pdf/syouninzu/'+sku+'.pdf' and link.get_attribute('target')=='_blank' and link.get_attribute('rel')=='noreferrer' and link.bounding_box()['height']>=44)
       c('conditional-no-overflow',overflow())
       cap('conditional-unknown-and-first',cond.locator('[data-role="noodle-combustible-assumption"]'))
       cap('conditional-last-row',cond.locator('[data-noodle-combustible-sku="MREY-L04W"]').locator('[data-role="noodle-combustible-difference"]'))
       condsum.focus();condsum.press('Tab');clink=cond.locator('[data-noodle-combustible-sku="MRY-CL04"]').locator('[data-role="noodle-combustible-source"]');c('conditional-first-link-keyboard',clink.evaluate('(e)=>document.activeElement===e'))
       clink.press('Shift+Tab');c('conditional-return-summary',condsum.evaluate('(e)=>document.activeElement===e'));condsum.press('Space');expect(cond).not_to_have_attribute('open','')
       condsum.press('Tab')
      c('keyboard-first-source-link',firstlink.evaluate('(e)=>document.activeElement===e'))
      firstlink.press('Shift+Tab')
      if b:c('keyboard-return-conditional-summary',condsum.evaluate('(e)=>document.activeElement===e'));condsum.press('Shift+Tab')
      c('keyboard-return-summary',summary.evaluate('(e)=>document.activeElement===e'))
      cap('actual-expanded-tail',rows.locator('[data-noodle-sku="MRY-CL04"]').locator('strong'))
      cl04=rows.locator('[data-noodle-sku="MRY-CL04"]');cap('CL04-source',cl04.locator('[data-role="noodle-model-state"]'));cl06link=rows.locator('[data-noodle-sku="MRY-CL06"]').get_by_role('link',name='図面 06797',exact=True);cl06link.focus();cl06link.press('Tab');c('CL04-keyboard-link',cl04.get_by_role('link',name='図面 06796',exact=True).evaluate('(e)=>document.activeElement===e'))
      synth_summary.scroll_into_view_if_needed();c('synthetic-summary-target44',synth_summary.bounding_box()['height']>=44 and synth_summary.bounding_box()['width']>=44)
      synth_summary.focus();synth_summary.press('Space');expect(synth).to_have_attribute('open','')
      c('synthetic-explicit-separate',synth_summary.inner_text()=='合成例：500 × 650 mm・自動6籠以上' and '現図の条件ではない仮想例'in example.inner_text())
      synfacts=[('MREY-L06','W −100／D +50','籠数差 0／自動（製品分類）'),('MREY-L04W','W +100／D +50','2籠不足／自動（製品分類）・2籠同時'),('MREY-L04','W −100／D +200','2籠不足／自動（製品分類）'),('MREY-06','W +50／D +50','籠数差 0／手動・自動条件不足'),('MRY-CL06','W −100／D −50','籠数差 0／自動（製品分類）')]
      synfacts.append(('MRY-CL04','W −100／D +50','2籠不足／自動（製品分類）'))
      c('synthetic-exact-order',synth.locator('[data-noodle-example-sku]').evaluate_all('es=>es.map(e=>e.dataset.noodleExampleSku)')==[x[0]for x in synfacts])
      for sku,diff,fn in synfacts:
       row=synth.locator('[data-noodle-example-sku="'+sku+'"]')
       c('synthetic-facts-'+sku,'公称差 '+diff+' mm'in row.inner_text()and row.locator('[data-role="noodle-synthetic-requirement"]').inner_text()==fn)
      oldsyn=synth.locator('[data-noodle-example-sku]').evaluate_all('es=>es.map(e=>e.outerHTML)')
      r['layoutMetrics'][sid]['oldSixSyntheticRows']=oldsyn
      if baseline:c('old-six-synthetic-exact-DOM',oldsyn==baseline['layoutMetrics'][sid]['oldSixSyntheticRows'])
      c('synthetic-open-no-horizontal-overflow',overflow());cap('synthetic-expanded-card',synth_summary)
      cap('synthetic-expanded-tail',synth.locator('[data-noodle-example-sku="MRY-CL04"]').locator('strong'));synth_summary.scroll_into_view_if_needed()
      synth_summary.press('Enter');expect(synth).not_to_have_attribute('open','')
      summary.scroll_into_view_if_needed();summary.focus();summary.press('Space');expect(details).not_to_have_attribute('open','')
      c('keyboard-close-both',not rows.is_visible() and not example.is_visible())
      c('no-authoring-control',q.locator('button,input,select,form').count()==0)
     check_no_geometry();pose1=fit_pose('after-reference-no-fit-invoke',False);c('fit-camera-extent-exact',pose0==pose1)
     if baseline:c('fit-A0-exact',r['fit'][sid]==baseline['fit'][sid])
     panel=panel_select('hood')
     c('other-gap-no-noodle-and-SPF-independent',panel.locator('[data-role="noodle-planning-comparison"]').count()==0 and panel.locator('[data-role="spf120-planning-dossier"]').get_attribute('data-state')=='source-reference-only')
     panel=panel_select('noodle');toggle=btn('未配置予約（5）',panel);toggle.click()
     c('OFF-no-noodle',panel.locator('[data-role="noodle-planning-comparison"]').count()==0)
     after=normal('after');c('ordinary-six-exports-byte-exact',all(before[k].read_bytes()==after[k].read_bytes()for k in before))
     budget1=cost();c('ordinary-quantity-cost-summary-exact',budget1==budget0);r['semantic'][sid]={'budget':budget0,'gapCount':len(pr['gaps']),'fixtureCount':len(doc['fixtures']),'zoneCount':len(doc['zones']),'sourceVersion':ver}
     if baseline:
      c('cross-lane-quantity-cost-source',r['semantic'][sid]==baseline['semantic'][sid])
      c('cross-lane-six-export-byte-exact',all(r['downloads'][f'{sid}-{phase}.{k}']==baseline['downloads'][f'{sid}-{phase}.{k}']for phase in ('before','after')for k in exports))
     if sid=='ramen-fryer-extension':
      close_drawer();target=doc['fixtures'][0];loc=pg.locator('#floorplan-editor-fixture-'+target['id']);loc.focus();loc.press('Enter');svg=pg.locator('.editor2d-svg');svg.focus();pg.clock.set_fixed_time('2026-12-27T04:07:01.000Z');pg.keyboard.press('ArrowRight')
      changed=json.loads(dl('json','ordinary-changed.json').read_text());c('actual-edit-changed-existing-placement',next(v for v in changed['fixtures']if v['id']==target['id'])['x']!=target['x'] and changed['project']['planningReference']==pr and len(changed['fixtures'])==n)
      panel=panel_select('noodle');q=panel.locator('[data-role="noodle-planning-comparison"]')
      expect(q).to_have_attribute('data-state','hold');c('edited-origin-HOLD-no-source-numbers','原本照合HOLD'in q.inner_text()and q.locator('details').count()==0 and '500 × 650'not in q.inner_text() and q.locator('[data-noodle-sku],[data-role="noodle-combustible-reference"]').count()==0);cap('edited-HOLD',q)
      close_drawer();svg.focus();pg.clock.set_fixed_time('2026-12-27T04:07:02.000Z');pg.keyboard.press('Control+z');rest=json.loads(dl('json','ordinary-restored.json').read_text());c('undo-exact-except-updatedAt',{k:v for k,v in rest.items()if k!='updatedAt'}=={k:v for k,v in doc.items()if k!='updatedAt'})
      panel=panel_select('noodle');q=panel.locator('[data-role="noodle-planning-comparison"]')
      expect(q).to_have_attribute('data-state','source-comparison-only');c('source-reference-restored-after-Undo',q.locator('[data-role="noodle-comparison-details"]').get_attribute('open')is None);cap('restored',q)
     if sid=='ramen-fryer-extension' and a.width==1440:
      p=tab('出力');menu=p.get_by_role('combobox',name='業態別設計サンプル');menu.select_option('convenience');btn('選択中の業態サンプルを読み込む',p).click();btn('読み込んで置き換える').click();close_drawer();pg.locator('button[data-group-value="plan"]').click()
      panel=panel_select('cash');c('unrelated-convenience-cash-no-noodle',panel.locator('[data-role="noodle-planning-comparison"]').count()==0)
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
r['sourcePinPreserved']=pinned() and sha(dist/'index.html')==a.expected_build_sha and sha(Path(a.chrome))==BROWSER_SHA and sha(a.source_pin)==a.source_pin_sha and (not baseline or sha(a.baseline_receipt)==a.baseline_receipt_sha);r['pass']=not r['errors']and r['sourcePinPreserved']and set(r['semantic'])==set(selection)and bool(r['checks'])and all(r['checks'].values())
(O/'receipt.json').write_text(json.dumps(r,ensure_ascii=False,indent=2)+'\n');print('PASS'if r['pass']else'HOLD',len(r['checks']));sys.exit(0 if r['pass']else 1)
