"""Final B-only noodle planning source comparison: same original A0 receipts, dark select and test-only package pin. No placement, operational, utility or installation approval."""
import argparse,hashlib,json,re,functools,http.server,socketserver,threading,sys,csv,io,struct
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
CASES={"ramen-quick":[21,0,"assets/samples/business-samples-linked.json","f02cc25d04545c9cd7658cc85e218a54cafd0b057c008221e79a7c17e6c3ce15","manifest-v1-fnv32-e07a92d1-6258"],"ramen-bs096-width-trial":[23,1,"assets/samples/ramen-bs096-width-trial.json","5e709f996033a1399940d5b1e963b6f42584ba9d86cdf5202cb6157ad4fe0c44","manifest-v1-fnv32-13877d85-7893"],"ramen-fryer-extension":[22,0,"assets/samples/ramen-fryer-extension.json","e9d07b2aa0a6d23de359ab67a8bca2e8844828ccf38f8e41b0742f7335020c74","manifest-v1-fnv32-67a38de0-6947"],"ramen-hr120bt-cold-access-trial":[22,1,"assets/samples/ramen-hr120bt-cold-access-trial.json","50babc7971c3399dac3c78ce9c612c45aea0a0bdb519187e8614d96c832ab552","manifest-v1-fnv32-c1fb556d-7864"],"ramen-mihl10-reference-trial":[24,2,"assets/samples/ramen-mihl10-reference-trial.json","d46538b9dbc1096f0a43d951ffb99d2293d84004e6ca63ceb7f3354eed5b0207","manifest-v1-fnv32-f38ee6fe-9520"],"ramen-mrycl06-fixed-trial":[23,1,"assets/samples/ramen-mrycl06-fixed-trial.json","d4839228140dd3e3535e35037ba7ad128728ca826e8cdcf0edd85e5daf569562","manifest-v1-fnv32-9cbbdac5-8532"],"ramen-vtb20-estimated-ticket-trial":[25,3,"assets/samples/ramen-vtb20-estimated-ticket-trial.json","be7a66b74c9c3d643e42af173a5da4ee0c03b6975187f084b800985f9c95adbb","manifest-v1-fnv32-d92f4d38-10800"]}
BASE_BUILD='76af39149fdc525222384fd7bae262eb04e539e8ddf75a26fd40a17e6921fec6'
FINAL_BUILD='f54ec7f1903280ab9e052ed49dfb919ae78e550922161921c572170fad04147d'
COMMON_SOURCE_SHA='a53e7c237f4a323bd29707049b2da6fa772e7a7949c0b208f2811470067b45c6'
FINAL_COMMON_WITHOUT_PACKAGE_SHA='d6f3b7e8d59ba41dbdd06d215a9188458085180550b32b9a08a7ca8ab52f598a'
BROWSER_SHA='78af8b346e62fd075f14f898754c867a217302095cac0efb5560f9307aff3121'
OLD_PINS=json.loads("{\"src/components/NoodlePlanningComparisonPanel.test.tsx\":[null,\"7e2722383a52eb262434188fbecfe3240c27e6d0\"],\"src/components/NoodlePlanningComparisonPanel.tsx\":[null,\"440319c5e50586086e2309a1aee73483d9013b8a\"],\"src/components/PlanningReservationReference.tsx\":[\"d3be644d3ea74eb8b4a77a153c410f532a3a33c8\",\"1510d7e7c265f1c51302dc90404788ee34debc11\"],\"src/components/TenantConstraintAuditPanel.css\":[\"55a9085799dcf8270da0d8d719c2084321aec178\",\"451416c08f5dfefe2b1f7fc25c1d1e011a9f40ae\"],\"src/components/TenantConstraintAuditPanel.test.tsx\":[\"84c473bf8fad65dfb036514629628304429dccc9\",\"595e1314f00b264a73d46a6fd3f2dee1483de47c\"],\"src/components/TenantConstraintAuditPanel.tsx\":[\"05528191e39c78baf1e0e3cc347e0f977a8c1883\",\"3e6e1d56b4b640adbaf1ef930b9a558df1b9941e\"],\"src/lib/noodlePlanningComparison.test.ts\":[null,\"13b0a103e5590edb06c3c56cc4efc4351916e60a\"],\"src/lib/noodlePlanningComparison.ts\":[null,\"194c16c506e4ac4b95377f1375abe58d8f0c661b\"]}")
PINS=json.loads("{\"src/components/NoodlePlanningComparisonPanel.test.tsx\":[null,\"7e2722383a52eb262434188fbecfe3240c27e6d0\"],\"src/components/NoodlePlanningComparisonPanel.tsx\":[null,\"440319c5e50586086e2309a1aee73483d9013b8a\"],\"src/components/PlanningReservationReference.tsx\":[\"d3be644d3ea74eb8b4a77a153c410f532a3a33c8\",\"3de1bfd6784c9a3a5ae0c5adf914d0086024846f\"],\"src/components/TenantConstraintAuditPanel.css\":[\"55a9085799dcf8270da0d8d719c2084321aec178\",\"451416c08f5dfefe2b1f7fc25c1d1e011a9f40ae\"],\"src/components/TenantConstraintAuditPanel.test.tsx\":[\"84c473bf8fad65dfb036514629628304429dccc9\",\"595e1314f00b264a73d46a6fd3f2dee1483de47c\"],\"src/components/TenantConstraintAuditPanel.tsx\":[\"05528191e39c78baf1e0e3cc347e0f977a8c1883\",\"3e6e1d56b4b640adbaf1ef930b9a558df1b9941e\"],\"src/lib/noodlePlanningComparison.test.ts\":[null,\"13b0a103e5590edb06c3c56cc4efc4351916e60a\"],\"src/lib/noodlePlanningComparison.ts\":[null,\"194c16c506e4ac4b95377f1375abe58d8f0c661b\"],\"package.json\":[\"3462cbad807148f5fd24d4904f9ab8bacf8f007d\",\"762c521eaa19dc7a832dfa18a1bb92398c9d07f7\"]}")
P=argparse.ArgumentParser();P.add_argument('--lane',choices=['B'],required=True);P.add_argument('--source-root',type=Path,required=True);P.add_argument('--dist',type=Path,required=True);P.add_argument('--expected-build-sha',required=True);P.add_argument('--baseline-source-root',type=Path,required=True);P.add_argument('--baseline-receipt',type=Path,required=True);P.add_argument('--baseline-receipt-sha',required=True);P.add_argument('--width',type=int,choices=[320,390,1440],required=True);P.add_argument('--case',choices=['all',*CASES],default='all');P.add_argument('--out',type=Path,required=True);P.add_argument('--chrome',default='/workspace/scratch/ccdb7c42ce26/restore-browser/chromium/chromium');a=P.parse_args()
D=a.source_root.resolve();dist=a.dist.resolve();O=a.out.resolve();A0=a.baseline_source_root.resolve()
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
git=lambda p:hashlib.sha1(b'blob '+str(len(b:=p.read_bytes())).encode()+b'\0'+b).hexdigest()
assert dist.parent==D and sha(dist/'index.html')==a.expected_build_sha==FINAL_BUILD
assert A0!=D and sha(A0/'dist/index.html')==BASE_BUILD
assert sha(Path(a.chrome))==BROWSER_SHA
assert re.fullmatch('[0-9a-f]{64}',a.baseline_receipt_sha) and sha(a.baseline_receipt)==a.baseline_receipt_sha
def inventory(root):
 paths=[f for k in ('src','assets')for f in (root/k).rglob('*')if f.is_file() and not f.is_symlink()]
 paths.extend(root/n for n in ('index.html','package.json','package-lock.json','tsconfig.app.json','tsconfig.json','tsconfig.node.json','vite.config.ts') if (root/n).is_file())
 return {str(x.relative_to(root)):git(x)for x in paths}
def common(inv,pins):
 return hashlib.sha256(json.dumps({k:v for k,v in inv.items()if k not in pins},sort_keys=True,separators=(',',':')).encode()).hexdigest()
def pinned():
 old,new=inventory(A0),inventory(D)
 if len(old)!=1240 or len(new)!=1244:return False
 if not all(old.get(f)==hs[0]for f,hs in OLD_PINS.items())or common(old,OLD_PINS)!=COMMON_SOURCE_SHA:return False
 if not all(old.get(f)==hs[0] and new.get(f)==hs[1]for f,hs in PINS.items()):return False
 if common(new,PINS)!=FINAL_COMMON_WITHOUT_PACKAGE_SHA:return False
 return {k for k in old.keys()|new.keys()if old.get(k)!=new.get(k)}==set(PINS)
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
 s=manifest[sid];g=next(g for g in s['gaps']if g['key']=='noodle')
 assert (len(s['fixtures']),len(s['gaps']),len(s['zones']),len(s['routes']),len(s.get('planningMemos',[])))==(n,5,5,1,m)and s['footprintMm']==[7000,11000]and s['ceilingHeightMm']==2700
 assert g['backlogIds']==['BL-022']and g['placementState']=='unplaced'and g['requiredRectMm']==[1550,250,900,650]
 assert ('candidateReference'not in g) if sid=='ramen-quick' else g['candidateReference']=={'label':'MREY参考・未登録','state':'unregistered-reference'}
assert not O.exists();O.mkdir(parents=True)
r={'scope':'final B-only public 2D noodle source comparison; dark select and package script hygiene; original A0 receipt reused, new B actual separate; synthetic is not plan','commonSourceSha':COMMON_SOURCE_SHA,'finalCommonWithoutPackageSha':FINAL_COMMON_WITHOUT_PACKAGE_SHA,'browserSha':BROWSER_SHA,'baselineReceiptSha':a.baseline_receipt_sha,'baselineBuild':BASE_BUILD,'lane':a.lane,'build':a.expected_build_sha,'width':a.width,'cases':selection,'clock':'2026-12-25T13:35:00.000Z','checks':{},'screens':{},'downloads':{},'semantic':{},'layoutMetrics':{},'captureProof':{},'errors':{}}
baseline=json.loads(a.baseline_receipt.read_text())
assert baseline['lane']=='A0'and baseline['commonSourceSha']==COMMON_SOURCE_SHA and baseline['build']==BASE_BUILD and baseline['pass']and baseline['sourcePinPreserved'] and bool(baseline['checks']) and all(baseline['checks'].values())and not baseline['errors'] and all(baseline[k]==r[k]for k in ('width','cases','clock'))
for sid in selection:
 assert sid in baseline['semantic'] and sid in baseline['layoutMetrics']
 for phase in ('before','after'):
  for ext in ('json','svg','dxf','fixtures.csv','zones.csv','specifications.csv'):
   name=f'{sid}-{phase}.{ext}';p=a.baseline_receipt.parent/name;meta=baseline['downloads'][name]
   assert p.is_file() and {'sha256':sha(p),'bytes':p.stat().st_size}==meta,(name,'A0 artifact pin')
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
     return pg.evaluate("""()=>{const box=(e)=>{if(!e)return null;const b=e.getBoundingClientRect(),s=getComputedStyle(e);return {shown:!!(b.width&&b.height&&s.display!=='none'&&s.visibility!=='hidden'),rect:[b.x,b.y,b.width,b.height],scrollTop:e.scrollTop,scrollLeft:e.scrollLeft}};const rp=document.querySelector('.right-panel'),lp=document.querySelector('.left-panel'),sel=document.querySelector('[data-role="planning-reservation-select"]'),f=document.activeElement;return {viewport:[innerWidth,innerHeight],visual:visualViewport?[visualViewport.width,visualViewport.height,visualViewport.scale]:null,root:[document.documentElement.clientWidth,document.documentElement.clientHeight],mobile:matchMedia('(max-width:1024px)').matches,right:box(rp),left:box(lp),rightCount:document.querySelectorAll('.right-panel').length,selected:sel?.value??null,selectedTab:rp?.querySelector('[role="tab"][aria-selected="true"]')?.textContent??null,actualOpen:document.querySelector('[data-role="noodle-comparison-details"]')?.open??null,syntheticOpen:document.querySelector('[data-role="noodle-synthetic-details"]')?.open??null,active:[f?.tagName??null,f?.id??null,f?.getAttribute('role')??null,f?.getAttribute('data-role')??null]}}""")
    def cap(name,loc=None):
     # Viewport-only capture: never invoke locator.screenshot or full_page mode.
     # The original tall locator capture produced a displaced canvas instead of
     # the card. Scroll a short visible anchor legitimately before imaging.
     f=O/f'{sid}-{name}.png';anchor=None
     if loc is not None:
      expect(loc).to_be_visible();loc.scroll_into_view_if_needed();anchor=loc.bounding_box()
      c('capture-'+name+'-anchor-visible',anchor is not None and anchor['height']>0 and anchor['width']>0 and anchor['y']<pg.viewport_size['height'] and anchor['y']+anchor['height']>0 and anchor['x']<pg.viewport_size['width'] and anchor['x']+anchor['width']>0)
     pre=capture_state()
     pg.screenshot(path=str(f),full_page=False)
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
      c('no-initial-selection',sel.input_value()=='' and panel.locator('[data-role="noodle-planning-comparison"]').count()==0)
     if key is not None:sel.select_option(key);expect(sel).to_have_value(key)
     return panel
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
     c('no-new-electric-noodle-placement',not any(f.get('model')in ['MREY-L06','MREY-L04W','MREY-L04','MREY-06']for f in doc['fixtures']))
     c('CSV-quantity-exact',all(len(list(csv.DictReader(io.StringIO(before[x].read_text(encoding='utf-8-sig')))))==n for x in ('fixtures.csv','specifications.csv')))
     budget0=cost();panel=panel_select('noodle',first=True)
     detail=panel.locator('[data-role="planning-reservation-detail"]')
     c('unplaced-original-frame','P0　麺ゆで機・未配置'in detail.inner_text() and detail.locator('[data-role="planning-reservation-frame"]').inner_text()=='元仮枠 W 900 × D 650 mm（参考）')
     if sid!='ramen-quick':c('candidate-label-retained','参考候補：MREY参考・未登録（登録・配置なし）'in detail.inner_text())
     q=panel.locator('[data-role="noodle-planning-comparison"]')
     old_card_height=detail.bounding_box()['height'];r['layoutMetrics'][sid]={'selectedClosedHeight':old_card_height}
     if a.lane=='B':
      expect(q).to_have_attribute('data-state','source-comparison-only')
      details=q.locator('details[data-role="noodle-comparison-details"]');summary=details.locator(':scope > summary')
      synth=q.locator('details[data-role="noodle-synthetic-details"]');synth_summary=synth.locator(':scope > summary')
      rows=q.locator('[data-role="noodle-actual-source-rows"]');example=q.locator('[data-role="noodle-synthetic-scenario"]')
      c('default-closed-compact',details.get_attribute('open')is None and summary.inner_text()=='麺ゆで機：寸法・方式比較（5機種）' and q.locator('[data-role="noodle-comparison-status"]').inner_text()=='比較のみ・未配置／適合未判定')
      c('summary-target44',summary.bounding_box()['height']>=44 and summary.bounding_box()['width']>=44)
      c('closed-no-source-or-virtual-visible',not rows.is_visible() and not example.is_visible()and not synth_summary.is_visible())
      c('closed-no-horizontal-overflow',overflow())
      r['layoutMetrics'][sid]['closedIncreasePx']=old_card_height-baseline['layoutMetrics'][sid]['selectedClosedHeight']
      c('closed-height-delta-at-most100',0<=r['layoutMetrics'][sid]['closedIncreasePx']<=100)
      cap('closed-viewport');cap('closed-card',summary)
      if a.width==1440:summary.focus();summary.press('Enter')
      else:summary.tap()
      expect(details).to_have_attribute('open','')
      c('expanded-actual-not-synthetic',rows.is_visible()and synth.get_attribute('open')is None and not example.is_visible())
      c('actual-reservation-only',all(t in q.locator('[data-role="noodle-actual-scenario"]').inner_text()for t in ['元の設計仮予約 900 × 650 mm','元枠−公称','設置余裕ではありません','現要求は未設定']))
      facts=[
       ('MREY-L06','600 × 600 × 800 mm','電気／自動・側面リフト／6籠・40 L','公称差 W +300／D +50 mm','図示リフト上端 1215 mm','430 mm','原寸参考形状合格／外観HOLD・未登録','06787'),
       ('MREY-L04W','400 × 600 × 800 mm','電気／自動・2籠同時／4籠・28 L','公称差 W +500／D +50 mm','図示リフト上端 未寸法','380 mm','資料のみ・未登録','06800'),
       ('MREY-L04','600 × 450 × 800 mm','電気／自動・側面リフト／4籠・28 L','公称差 W +300／D +200 mm','図示リフト上端 1215 mm','430 mm','資料のみ・未登録','06786'),
       ('MREY-06','450 × 600 × 800 mm','電気／手動・自動なし／6籠・40 L','公称差 W +450／D +50 mm','リフトなし・給水管上端未確認','430 mm','独立参考候補・登録HOLD','06782'),
       ('MRY-CL06','600 × 700 × 800 mm','ガス／自動・側面リフト／6籠・48 L','公称差 W +300／D −50 mm','図示リフト上端 1190 mm／排気筒 1145 mm','未確認','既存参考登録・同等未判定','06797')]
      c('actual-five-exact-order',rows.locator('[data-noodle-sku]').evaluate_all('es=>es.map(e=>e.dataset.noodleSku)')==[x[0]for x in facts])
      for sku,nominal,func,diff,raised,door,state,drawing in facts:
       row=rows.locator('[data-noodle-sku="'+sku+'"]')
       c('actual-facts-'+sku,row.locator('[data-role="noodle-source-nominal"]').inner_text()==nominal and row.locator('[data-role="noodle-source-function"]').inner_text()==func and row.locator('[data-role="noodle-actual-difference"]').inner_text()==diff and raised in row.locator('[data-role="noodle-reference-heights"]').inner_text()and ('扉前開き '+door) in row.locator('[data-role="noodle-reference-heights"]').inner_text() and row.locator('[data-role="noodle-model-state"]').inner_text()==state)
       link=row.get_by_role('link',name='図面 '+drawing,exact=True)
       c('source-link-'+sku,link.get_attribute('href')=='https://www.maruzen-kitchen.co.jp/pdf/syouninzu/'+sku+'.pdf' and link.bounding_box()['height']>=44)
       if sku!='MRY-CL06':
        expect(row.get_by_role('link',name='メーカー製品',exact=True)).to_have_count(1)
       c('actual-no-price-or-placement-'+sku,not any(v in row.inner_text()for v in ['価格','円','設置可能','適合済']))
      c('actual-expanded-no-overflow',overflow());cap('actual-expanded-card',summary)
      # Native Tab sequence from primary summary, no external link activation.
      summary.focus();summary.press('Tab');firstlink=rows.locator('[data-noodle-sku="MREY-L06"]').get_by_role('link',name='図面 06787',exact=True)
      c('keyboard-first-source-link',firstlink.evaluate('(e)=>document.activeElement===e'))
      firstlink.press('Shift+Tab');c('keyboard-return-summary',summary.evaluate('(e)=>document.activeElement===e'))
      cap('actual-expanded-tail',rows.locator('[data-noodle-sku="MRY-CL06"]').locator('strong'))
      synth_summary.scroll_into_view_if_needed();c('synthetic-summary-target44',synth_summary.bounding_box()['height']>=44 and synth_summary.bounding_box()['width']>=44)
      synth_summary.focus();synth_summary.press('Space');expect(synth).to_have_attribute('open','')
      c('synthetic-explicit-separate',synth_summary.inner_text()=='合成例：500 × 650 mm・自動6籠以上' and '現図の条件ではない仮想例'in example.inner_text())
      synfacts=[('MREY-L06','W −100／D +50','籠数差 0／自動（製品分類）'),('MREY-L04W','W +100／D +50','2籠不足／自動（製品分類）・2籠同時'),('MREY-L04','W −100／D +200','2籠不足／自動（製品分類）'),('MREY-06','W +50／D +50','籠数差 0／手動・自動条件不足'),('MRY-CL06','W −100／D −50','籠数差 0／自動（製品分類）')]
      c('synthetic-five-exact-order',synth.locator('[data-noodle-example-sku]').evaluate_all('es=>es.map(e=>e.dataset.noodleExampleSku)')==[x[0]for x in synfacts])
      for sku,diff,fn in synfacts:
       row=synth.locator('[data-noodle-example-sku="'+sku+'"]')
       c('synthetic-facts-'+sku,'公称差 '+diff+' mm'in row.inner_text()and row.locator('[data-role="noodle-synthetic-requirement"]').inner_text()==fn)
      c('synthetic-open-no-horizontal-overflow',overflow());cap('synthetic-expanded-card',synth_summary)
      cap('synthetic-expanded-tail',synth.locator('[data-noodle-example-sku="MRY-CL06"]').locator('strong'));synth_summary.scroll_into_view_if_needed()
      synth_summary.press('Enter');expect(synth).not_to_have_attribute('open','')
      summary.scroll_into_view_if_needed();summary.focus();summary.press('Space');expect(details).not_to_have_attribute('open','')
      c('keyboard-close-both',not rows.is_visible() and not example.is_visible())
      c('no-authoring-control',q.locator('button,input,select,form').count()==0)
     else:
      c('baseline-no-new-dossier',q.count()==0);cap('baseline-card',detail)
     check_no_geometry();panel=panel_select('hood')
     c('other-gap-no-noodle-and-SPF-independent',panel.locator('[data-role="noodle-planning-comparison"]').count()==0 and panel.locator('[data-role="spf120-planning-dossier"]').get_attribute('data-state')=='source-reference-only')
     panel=panel_select('noodle');toggle=btn('未配置予約（5）',panel);toggle.click()
     c('OFF-no-noodle',panel.locator('[data-role="noodle-planning-comparison"]').count()==0)
     after=normal('after');c('ordinary-six-exports-byte-exact',all(before[k].read_bytes()==after[k].read_bytes()for k in before))
     budget1=cost();c('ordinary-quantity-cost-summary-exact',budget1==budget0);r['semantic'][sid]={'budget':budget0,'gapCount':len(pr['gaps']),'fixtureCount':len(doc['fixtures']),'zoneCount':len(doc['zones']),'sourceVersion':ver}
     if baseline:
      c('cross-lane-quantity-cost-source',r['semantic'][sid]==baseline['semantic'][sid])
      c('cross-lane-six-export-byte-exact',all(r['downloads'][f'{sid}-{phase}.{k}']==baseline['downloads'][f'{sid}-{phase}.{k}']for phase in ('before','after')for k in exports))
     if sid=='ramen-fryer-extension':
      close_drawer();target=doc['fixtures'][0];loc=pg.locator('#floorplan-editor-fixture-'+target['id']);loc.focus();loc.press('Enter');svg=pg.locator('.editor2d-svg');svg.focus();pg.keyboard.press('ArrowRight')
      changed=json.loads(dl('json','ordinary-changed.json').read_text());c('actual-edit-changed-existing-placement',next(v for v in changed['fixtures']if v['id']==target['id'])['x']!=target['x'])
      panel=panel_select('noodle');q=panel.locator('[data-role="noodle-planning-comparison"]')
      if a.lane=='B':expect(q).to_have_attribute('data-state','hold');c('edited-origin-HOLD-no-source-numbers','原本照合HOLD'in q.inner_text()and q.locator('details').count()==0 and '500 × 650'not in q.inner_text() and q.locator('[data-noodle-sku]').count()==0);cap('edited-HOLD',q)
      else:c('baseline-no-dossier-on-edit',q.count()==0)
      close_drawer();svg.focus();pg.keyboard.press('Control+z');rest=json.loads(dl('json','ordinary-restored.json').read_text());c('undo-exact-except-updatedAt',{k:v for k,v in rest.items()if k!='updatedAt'}=={k:v for k,v in doc.items()if k!='updatedAt'})
      panel=panel_select('noodle');q=panel.locator('[data-role="noodle-planning-comparison"]')
      if a.lane=='B':expect(q).to_have_attribute('data-state','source-comparison-only');c('source-reference-restored-after-Undo',q.locator('[data-role="noodle-comparison-details"]').get_attribute('open')is None);cap('restored',q)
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
r['sourcePinPreserved']=pinned()and sha(dist/'index.html')==FINAL_BUILD and sha(A0/'dist/index.html')==BASE_BUILD and sha(Path(a.chrome))==BROWSER_SHA and sha(a.baseline_receipt)==a.baseline_receipt_sha;r['pass']=not r['errors']and r['sourcePinPreserved']and set(r['semantic'])==set(selection)and bool(r['checks'])and all(r['checks'].values())
(O/'receipt.json').write_text(json.dumps(r,ensure_ascii=False,indent=2)+'\n');print('PASS'if r['pass']else'HOLD',len(r['checks']));sys.exit(0 if r['pass']else 1)
