"""MRN-only extension inside existing BL008 disclosure, A0/B/A1; frozen 9 original gaps and ordinary seven outputs."""
import argparse,hashlib,json,re,functools,http.server,socketserver,threading,sys,csv,io,struct
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
P=argparse.ArgumentParser();P.add_argument('--lane',choices=['A0','B','A1'],required=True);P.add_argument('--source-pin',type=Path,required=True);P.add_argument('--source-root',type=Path,required=True);P.add_argument('--dist',type=Path,required=True);P.add_argument('--expected-build-sha',required=True);P.add_argument('--width',type=int,choices=[320,390,768,1440],required=True);P.add_argument('--case',choices=['all','representative','convenience','mini-super','mini-super-mpr3-receiving-trial','mini-super-rcs612n-bagging-trial','mini-super-sar-es90fu-island-trial'],default='representative');P.add_argument('--out',type=Path,required=True);P.add_argument('--chrome',default='/workspace/scratch/ccdb7c42ce26/restore-browser/chromium/chromium');a=P.parse_args()
D=a.source_root.resolve();dist=a.dist.resolve();O=a.out.resolve()
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
pin=json.loads(a.source_pin.read_text());b=a.lane=='B';assert D==Path(pin['candidate'if b else'base']) and dist.parent==D and sha(dist/'index.html')==a.expected_build_sha==pin['candidateBuild'if b else'baseBuild']
BROWSER_SHA='78af8b346e62fd075f14f898754c867a217302095cac0efb5560f9307aff3121';assert sha(Path(a.chrome))==BROWSER_SHA
def pinned():
 inv={str(f.relative_to(D)):sha(f)for k in ('src','assets','scripts','public')for f in (D/k).rglob('*')if f.is_file()}
 return inv==pin['candidateFiles' if b else 'baselineFiles'] and {str(f.relative_to(D)):sha(f) for f in dist.rglob('*') if f.is_file()}==pin['candidateDist' if b else 'baselineDist']
assert pinned()
CASES={'convenience':(30,5,'manifest-v1-fnv32-216d5a91-8477'),'mini-super':(60,9,'manifest-v1-fnv32-fd562651-16065'),'mini-super-mpr3-receiving-trial':(61,9,'manifest-v1-fnv32-dc4acaab-17037'),'mini-super-rcs612n-bagging-trial':(63,9,'manifest-v1-fnv32-20d2fe7c-18169'),'mini-super-sar-es90fu-island-trial':(65,9,'manifest-v1-fnv32-990182d5-19351')}
def keys(sid):return ('chilled',)if sid=='convenience'else('deli','chilled')
def frame(sid,k):return [3300,250,8400,850]if sid=='convenience'else [400,4050,4200,1000]if k=='deli'else[4900,4050,8500,950]
source_paths=re.findall(r"from '../../(assets/samples/[^']+)\?raw'",(D/'src/lib/businessSampleLibrary.ts').read_text());manifest={}
for p in source_paths:
 v=json.loads((D/p).read_text())
 for s in v.get('scenes',[v]):assert s['id']not in manifest;manifest[s['id']]=s
EXPECTED_MENU=['cafe-compact','ramen-quick','bakery','convenience','apparel','mini-super','cafe-espresso','bakery-workline-width-variants','bakery-equipment-line','bakery-mixer-line','ramen-fryer-extension','apparel-smalltop-checkout','ramen-bs096-width-trial','convenience-open-chilled-trial','convenience-board-gondola-trial','bakery-tre-nb-width-trial','ramen-hr120bt-cold-access-trial','ramen-mrycl06-fixed-trial','bakery-mbk4-stand-trial','ramen-mihl10-reference-trial','convenience-mrs060-closed-freezer-trial','mini-super-mpr3-receiving-trial','ramen-vtb20-estimated-ticket-trial','bakery-nkb120-display-trial','apparel-cutaway-checkout','mini-super-rcs612n-bagging-trial','mini-super-sar-es90fu-island-trial']
assert set(manifest)==set(EXPECTED_MENU) and len(manifest)==27
selection=list(CASES)if a.case=='all'else['convenience','mini-super-sar-es90fu-island-trial']if a.case=='representative'else[a.case]
for sid,(n,gcount,ver) in CASES.items():
 s=manifest[sid];cvs=sid=='convenience';assert len(s['fixtures'])==n and len(s['gaps'])==gcount and s['footprintMm']==([12000,10000]if cvs else[18000,20000]) and s['ceilingHeightMm']==(2600 if cvs else 3500)
 for k in keys(sid):
  g=[x for x in s['gaps']if x['key']==k];assert len(g)==1 and g[0]['requiredRectMm']==frame(sid,k) and g[0]['backlogIds']==['BL-008']and g[0]['placementState']=='unplaced'and g[0]['priority']=='P0'
assert not O.exists();O.mkdir(parents=True)
r={'scope':'2D public source arithmetic only; no placement, motion, model, price, fit, physical certification or WebGL','sourcePinSHA256':sha(a.source_pin),'runnerSHA256':sha(Path(__file__)),'lane':a.lane,'build':a.expected_build_sha,'width':a.width,'cases':selection,'clock':'2026-12-26T04:32:00.000Z','checks':{},'screens':{},'downloads':{},'semantic':{},'layoutMetrics':{},'captureProof':{},'errors':{}}
def ck(k,v):r['checks'][k]=bool(v);assert v,k
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*_):pass
srv=socketserver.TCPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(dist)));threading.Thread(target=srv.serve_forever,daemon=True).start();origin=f'http://127.0.0.1:{srv.server_address[1]}'
exports={'json':('JSON','プロジェクト保存・再読込用'),'svg':('SVG図面','A3・標準尺度・mm寸法'),'dxf':('DXF','R12・1単位=1m／取込時にm指定・自動倍率非保証'),'fixtures.csv':('什器表CSV','階ID・階名付き什器一覧'),'zones.csv':('面積表CSV','階ID・階名付きゾーン一覧'),'specifications.csv':('仕様根拠CSV','現在階・登録寸法差／価格出典（参考）'),'pdf':('A3設計図PDF','標準尺度・100%印刷用（規格適合未認証）')}
try:
 with sync_playwright()as pw:
  B=pw.chromium.launch(executable_path=a.chrome,headless=True,args=['--no-sandbox','--disable-gpu','--disable-webgl','--disable-dev-shm-usage'])
  assert B.version=='158.0.8127.0';r['browserVersion']=B.version
  try:
   for sid in selection:
    n,gcount,ver=CASES[sid];source=manifest[sid];rectcount=sum('requiredRectMm'in x for x in source['gaps']);zcount=len(source['zones']);m=len(source.get('planningMemos',[]))
    C=B.new_context(viewport={'width':a.width,'height':900 if a.width==1440 else 844 if a.width==390 else 1024 if a.width==768 else 680},device_scale_factor=1,accept_downloads=True,has_touch=a.width!=1440,reduced_motion='reduce')
    C.route('**/*',lambda z:z.continue_()if z.request.url.startswith(origin+'/')or z.request.url.startswith(('blob:','data:'))else z.abort())
    pg=C.new_page();pg.clock.set_fixed_time(r['clock']);pg.set_default_timeout(25000);pg.on('pageerror',lambda e:r['errors'].update({sid+':pageerror':str(e)}))
    def c(k,v):ck(sid+':'+k,v)
    def btn(t,scope=None):return(pg if scope is None else scope).get_by_role('button',name=t,exact=True)
    def capture_state():
     return pg.evaluate("""()=>{const box=(e)=>{if(!e)return null;const b=e.getBoundingClientRect(),s=getComputedStyle(e);return {shown:!!(b.width&&b.height&&s.display!=='none'&&s.visibility!=='hidden'),rect:[b.x,b.y,b.width,b.height],scrollTop:e.scrollTop,scrollLeft:e.scrollLeft}};const rp=document.querySelector('.right-panel'),lp=document.querySelector('.left-panel'),sel=document.querySelector('[data-role="planning-reservation-select"]'),f=document.activeElement;return {viewport:[innerWidth,innerHeight],visual:visualViewport?[visualViewport.width,visualViewport.height,visualViewport.scale]:null,root:[document.documentElement.clientWidth,document.documentElement.clientHeight],mobile:matchMedia('(max-width:1024px)').matches,right:box(rp),left:box(lp),rightCount:document.querySelectorAll('.right-panel').length,selected:sel?.value??null,selectedTab:rp?.querySelector('[role="tab"][aria-selected="true"]')?.textContent??null,actualOpen:document.querySelector('[data-role="bl008-chilled-comparison"]')?.open??null,syntheticOpen:document.querySelector('[data-role="long-checkout-alternatives"]')?.open??null,active:[f?.tagName??null,f?.id??null,f?.getAttribute('role')??null,f?.getAttribute('data-role')??null]}}""")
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
      expected=[a.width,900 if a.width==1440 else 844 if a.width==390 else 1024 if a.width==768 else 680]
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
    def normal(stage):return {k:dl(k,stage+'.'+k)for k in exports}
    def cost():
     p=tab('指標');pg.wait_for_timeout(300);budget=p.locator('[data-role="manufacturer-reference-budget"]');estimate=p.locator('[data-role="fixture-estimate-disclosure"] > summary')
     expect(budget).to_be_visible();expect(estimate).to_be_visible();return {'manufacturer':budget.inner_text(),'estimate':estimate.get_attribute('aria-label'),'subtotal':budget.locator('[data-role="manufacturer-reference-subtotal"]').inner_text()}
    def panel_select(key=None,first=False,expected_gaps=None):
     p=tab('表示');panel=p.locator('[data-role="planning-reservation-panel"]');expect(panel).to_be_visible()
     toggle=btn(f'未配置予約（{gcount if expected_gaps is None else expected_gaps}）',panel)
     if toggle.get_attribute('aria-pressed')!='true':toggle.click()
     sel=panel.locator('select[data-role="planning-reservation-select"]');expect(sel).to_have_count(1)
     if first:
      c('no-initial-selection',sel.input_value()=='' and panel.locator('[data-role="bl008-chilled-comparison"]').count()==0)
     if key is not None:sel.select_option(key);expect(sel).to_have_value(key)
     return panel
    def overflow():
     v=pg.evaluate("()=>({w:innerWidth,d:document.documentElement.scrollWidth,p:document.querySelector('.right-panel').clientWidth,ps:document.querySelector('.right-panel').scrollWidth})")
     return v['d']<=v['w']+1 and v['ps']<=v['p']+1
    def check_no_geometry():
     close_drawer();svg=pg.locator('.editor2d-svg');ov=svg.locator('[data-role="planning-reservation-overlay"]');expect(ov).to_have_count(1)
     c('original-BL008-rect-no-new-fit',all(ov.locator('[data-gap-key="'+k+'"]').count()==1 and ov.locator('[data-gap-key="'+k+'"]').get_attribute('data-rect-mm')==','.join(map(str,frame(sid,k)))for k in keys(sid)) and ov.locator('[data-role="planning-reservation-outline"]').count()==rectcount and ov.locator('[data-fit-extent]').count()==0)
    def load_sample(sample):
     p=tab('出力');menu=p.get_by_role('combobox',name='業態別設計サンプル')
     c('menu27-exact-'+sample,menu.locator('option').evaluate_all('es=>es.map(e=>e.value)')==EXPECTED_MENU)
     menu.select_option(sample);btn('選択中の業態サンプルを読み込む',p).click();btn('読み込んで置き換える').click();close_drawer();pg.locator('button[data-group-value="plan"]').click()
    try:
     pg.goto(origin+'/',wait_until='domcontentloaded');load_sample(sid)
     before=normal('before');doc=json.loads(before['json'].read_text());pr=doc['project']['planningReference']
     c('exact-source-identity-counts',doc['project']['id']=='business-sample-'+sid and len(doc['fixtures'])==n and len(doc['zones'])==zcount and len(pr['gaps'])==gcount and len(pr.get('planningMemos',[]))==m and pr['origin']['sourceVersion']==ver and pr['origin']['sourceLevelId']=='level_ground')
     expected=[]
     for x in source['gaps']:
      y={k:x[k]for k in ('key','label','priority','reason')};y['backlogIds']=x.get('backlogIds',[]);y['state']='unplaced-reference'
      for k in ('sizeBasis','candidateReference'):
       if k in x:y[k]=x[k]
      if 'requiredRectMm'in x:y['rectMm']=x['requiredRectMm']
      expected.append(y)
     c('all-original-gap-records-exact',pr['gaps']==expected)
     c('CSV-quantity-exact',all(len(list(csv.DictReader(io.StringIO(before[x].read_text(encoding='utf-8-sig')))))==n for x in ('fixtures.csv','specifications.csv')))
     before_models=[(f.get('model'),f.get('assetPresetId'))for f in doc['fixtures']]
     c('no-new-MRN-AFC450',not any(m in ('MRN-63RGBSPS','AFC-61ROBTXSR','SAR-450TVC')for m,_ in before_models))
     budget0=cost();panel=panel_select(keys(sid)[0],first=True);r['layoutMetrics'][sid]={}
     for k in keys(sid):
      panel=panel_select(k);detail=panel.locator('[data-role="planning-reservation-detail"]');q=panel.locator('details[data-role="bl008-chilled-comparison"]');fr=frame(sid,k);deli=k=='deli';cvs=sid=='convenience'
      c(k+'-original-frame-label',detail.locator('[data-role="planning-reservation-frame"]').inner_text()==f'元仮枠 W {fr[2]} × D {fr[3]} mm（参考）')
      c(k+'-other-comparison-absent',panel.locator('[data-role="mrs-high-details"],[data-role="checkout-long-run-comparison"]').count()==0)
      r['layoutMetrics'][sid][k]={'selectedClosedHeight':detail.bounding_box()['height']}
      if True:
       expect(q).to_have_count(1);expect(q).to_have_attribute('data-state','source-arithmetic-only');summary=q.locator(':scope > summary')
       c(k+'-default-closed-one-summary',q.get_attribute('open')is None and summary.inner_text()==('冷蔵ケース（寸法比較）'if b and deli else'既登録冷蔵ケース（寸法比較）')and summary.bounding_box()['height']>=44 and q.locator('summary').count()==1 and not q.locator('[data-role="bl008-row"]').first.is_visible())
       c(k+'-closed-overflow',overflow());cap(k+'-closed',summary)
       if a.width in (1440,768):summary.focus();summary.press('Enter')
       else:summary.tap()
       expect(q).to_have_attribute('open','');c(k+'-focus-retained',summary.evaluate('e=>e===document.activeElement'))
       rows=q.locator('[data-role="bl008-row"]');expect(rows).to_have_count(3 if deli else 2)
       def trow(row,role):
        e=row.locator('[data-role="'+role+'"]');return e.inner_text()if e.count()==1 else None
       got=[[trow(row,role)for role in ('bl008-math','bl008-total-dim','bl008-nominal-difference','bl008-hypothetical-difference','bl008-price')]for row in rows.all()]
       if deli:expected=[['SAR-ES120FU × 2 ＋ SAR-ES90FU × 2','幅和 4080 × 最大D870 × 最大H830 mm','公称差（W / D） +120 / +130 mm','仮20mm間隔 × 3：+60 / +130 mm','メーカー税抜参考和 ¥3,864,000'],['SAR-ES120FU × 3','幅和 3510 × 最大D870 × 最大H830 mm','公称差（W / D） +690 / +130 mm','仮20mm間隔 × 2：+650 / +130 mm','メーカー税抜参考和 ¥3,045,000'],['SAR-ES90FU × 4','幅和 3480 × 最大D870 × 最大H830 mm','公称差（W / D） +720 / +130 mm','仮20mm間隔 × 3：+660 / +130 mm','メーカー税抜参考和 ¥3,668,000']]
       else:expected=[['SAR-350TVC × 9','幅和 8010 × 最大D600 × 最大H1500 mm',f'公称差（W / D） +{fr[2]-8010} / +{fr[3]-600} mm',f'仮20mm間隔 × 8：+{fr[2]-8170} / +{fr[3]-600} mm','メーカー税抜参考和 ¥12,357,000'],['SAR-350TVC × 1','幅和 890 × 最大D600 × 最大H1500 mm',f'公称差（W / D） +{fr[2]-890} / +{fr[3]-600} mm',None,'メーカー税抜参考和 ¥1,373,000']]
       r['semantic'].setdefault(sid,{})[k]={'actualRows':got,'expectedRows':expected}
       c(k+'-exact-source-arithmetic',got==expected)
       links=q.locator('[data-role="bl008-source"]');urls=[e.get_attribute('href')for e in links.all()]
       c(k+'-source-warning-link-and-no-actions',q.locator('[data-role="bl008-warning"]').count()==1 and q.locator('[data-role="bl008-warning"]').inner_text()=='幅加算の比較のみ。台数・配置・冷却・用途・離隔・施工は未確認。見積・要求充足には反映しません。' and urls==['https://panasonic.co.jp/hvac-cc/biz/products/cold-chain/item/details.php?no='+x for x in (['SAR-ES90FU','SAR-ES120FU']if deli else['SAR-350TVC'])] and all(e.bounding_box()['height']>=44 for e in links.all()) and q.locator('button,input,select,form,textarea').count()==0 and 'MRS-'not in q.inner_text())
       mrn=q.locator('[data-role="bl062-deli-source"]')
       c(k+'-mrn-exact-scope',mrn.count()==int(b and deli))
       if b and deli:
        expect(mrn).to_be_visible()
        facts=mrn.inner_text()
        c(k+'-MRN-source-facts',all(x in facts for x in ('MRN-63RGBSPS','惣菜用・未登録','公称 W1790 × D900 × H890 mm','+2410 / +100 mm','幅和 3580 mm','仮20mm間隔込み 3600 mm','+600 / +100 mm','メーカー税抜単価参考 ¥702,000（2026-12-26）')))
        warning=mrn.locator('[data-role="bl062-warning"]');expect(warning).to_be_visible()
        c(k+'-MRN-critical-warning',warning.inner_text()=='メーカー指定：本体連結不可。後方排熱50mm以上は原図記載、実離隔・最大占有・設置・冷却は未確認。外観HOLD、配置・必要台数・見積には反映しません。')
        ml=mrn.get_by_role('link')
        c(k+'-MRN-three-exact-source-links',[x.get_attribute('href')for x in ml.all()]==['https://www.galilei.co.jp/products/syosai/?daibunrui_id=2&seihin_id=11304&syobunrui_id=49&tyubunrui_id=5','https://www.galilei.co.jp/Files/siyozu/MRN-63RGBSPS.pdf','https://www.galilei.co.jp/products/search/?daibunrui_id=2&syobunrui_id=49&tyubunrui_id=5'] and [x.inner_text()for x in ml.all()]==['製品仕様','原図','価格一覧'] and all(x.bounding_box()['height']>=44 and int(float(x.evaluate('e=>getComputedStyle(e).fontSize').replace('px','')))>=12 for x in ml.all()))
        c(k+'-MRN-contained',mrn.evaluate('e=>e.scrollWidth<=e.clientWidth+1') and overflow())
        r['semantic'][sid][k]['mrnFacts']=facts
        cap(k+'-MRN-facts',mrn.locator('strong').first);cap(k+'-MRN-warning',warning)
       else:c(k+'-MRN-not-in-visible-copy','MRN-63RGBSPS'not in q.inner_text())
       # SAR stock DOM exact is compared byte-for-byte across A0/B/A1.
       r['semantic'][sid][k]['oldSarHTML']=q.locator('[data-role="bl008-rows"]').evaluate('e=>e.outerHTML')
       r['semantic'][sid][k]['oldSarWarningHTML']=q.locator('[data-role="bl008-warning"]').evaluate('e=>e.outerHTML')
       r['semantic'][sid][k]['oldSarSourceHTML']=links.evaluate_all('es=>es.map(e=>e.outerHTML)')
       sar450=panel.locator('[data-role="sar450-reference-panel"],[data-role="sar450-planning-reference"]')
       r['semantic'][sid][k]['sar450HTML']=sar450.evaluate_all('es=>es.map(e=>e.outerHTML)')
       c(k+'-open-overflow',overflow()and q.evaluate('e=>e.scrollWidth<=e.clientWidth+1'))
       r['layoutMetrics'][sid][k]['expandedHeight']=q.bounding_box()['height']
       cap(k+'-open-top',summary);cap(k+'-open-warning',q.locator('[data-role="bl008-warning"]'))
       summary.focus();summary.press('Tab');link=mrn.get_by_role('link').first if b and deli else links.first;c(k+'-keyboard-link',link.evaluate('e=>e===document.activeElement'));link.press('Shift+Tab');c(k+'-keyboard-return',summary.evaluate('e=>e===document.activeElement'))
       if k==keys(sid)[-1]:summary.press('Space');expect(q).not_to_have_attribute('open','')

     check_no_geometry()
     panel=panel_select('freezer'if sid=='convenience'else'frozen');c('frozen-not-BL008',panel.locator('[data-role="bl008-chilled-comparison"]').count()==0)
     c('existing-MRS-control',panel.locator('[data-role="mrs-high-details"]').count()==1)
     panel=panel_select(keys(sid)[0])
     if True:c('return-selection-closed',panel.locator('[data-role="bl008-chilled-comparison"]').get_attribute('open')is None)
     btn(f'未配置予約（{gcount}）',panel).click();c('OFF-no-BL008',panel.locator('[data-role="bl008-chilled-comparison"]').count()==0)
     after=normal('after');c('ordinary-seven-exports-byte-exact',all(before[k].read_bytes()==after[k].read_bytes()for k in before));c('price-and-quantity-exact',cost()==budget0)
     r['semantic'].setdefault(sid,{})['normal']={'budget':budget0,'gapCount':gcount,'fixtureCount':n,'zoneCount':zcount,'sourceVersion':ver}
     if sid in ('convenience','mini-super-sar-es90fu-island-trial'):
      close_drawer();target=doc['fixtures'][0];loc=pg.locator('#floorplan-editor-fixture-'+target['id']);loc.focus();loc.press('Enter');svg=pg.locator('.editor2d-svg');svg.focus();pg.clock.set_fixed_time('2026-12-26T04:32:01.000Z');pg.keyboard.press('ArrowRight')
      changed=json.loads(dl('json','ordinary-changed.json').read_text());c('actual-edit-existing-fixture',next(f for f in changed['fixtures']if f['id']==target['id'])['x']!=target['x'])
      panel=panel_select(keys(sid)[0]);q=panel.locator('[data-role="bl008-chilled-comparison"]')
      if True:
       expect(q).to_have_attribute('data-state','hold');c('edited-HOLD-collapsed-no-source-numbers',q.get_attribute('open')is None and q.locator('[data-role="bl008-row"]').count()==0 and q.locator('[data-role="bl062-deli-source"]').count()==0)
       summary=q.locator(':scope > summary');summary.focus();summary.press('Enter');expect(q.locator('[data-role="bl008-hold"]')).to_be_visible();c('edited-HOLD-warning',q.locator('[data-role="bl008-hold"]').inner_text()=='原本照合HOLD。寸法差を表示しません。');cap('edited-HOLD',summary)

      close_drawer();svg.focus();pg.clock.set_fixed_time('2026-12-26T04:32:02.000Z');pg.keyboard.press('Control+z');rest=json.loads(dl('json','ordinary-restored.json').read_text());c('undo-original-doc-except-generated-time',{k:v for k,v in rest.items()if k!='updatedAt'}=={k:v for k,v in doc.items()if k!='updatedAt'})
      panel=panel_select(keys(sid)[0]);q=panel.locator('[data-role="bl008-chilled-comparison"]')
      expect(q).to_have_attribute('data-state','source-arithmetic-only');c('undo-restores-closed',q.get_attribute('open')is None)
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
r['sourcePinPreserved']=pinned() and sha(dist/'index.html')==a.expected_build_sha and sha(Path(a.chrome))==BROWSER_SHA
r['pass']=not r['errors']and r['sourcePinPreserved']and set(r['semantic'])==set(selection)and bool(r['checks'])and all(r['checks'].values())
(O/'receipt.json').write_text(json.dumps(r,ensure_ascii=False,indent=2)+'\n');print('PASS'if r['pass']else'HOLD',len(r['checks']));sys.exit(0 if r['pass']else 1)
