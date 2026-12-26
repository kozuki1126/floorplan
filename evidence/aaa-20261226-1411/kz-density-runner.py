"""Strict KZ linked source-only comparison A0/B/A1. 8 exact originals, optional representative pair and legacy control probes. No product admission, fit, placement, actual joint, quantity or purchase."""
import argparse,hashlib,json,re,functools,http.server,socketserver,threading,sys,csv,io,struct
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
CASES=json.loads("{\"convenience\":[30,0,5,5,4,\"assets/samples/business-samples-linked.json\",\"f02cc25d04545c9cd7658cc85e218a54cafd0b057c008221e79a7c17e6c3ce15\",\"manifest-v1-fnv32-216d5a91-8477\",\"cvs-gondola-no-frame\",3],\"convenience-open-chilled-trial\":[39,1,4,5,4,\"assets/samples/convenience-open-chilled-trial.json\",\"e8f5be90476483cce44b9d3be847641edbed3abda8cd0fa307fa11f478308b3a\",\"manifest-v1-fnv32-541cc0b7-11275\",\"cvs-gondola-no-frame\",2],\"convenience-board-gondola-trial\":[33,2,4,5,4,\"assets/samples/convenience-board-gondola-trial.json\",\"ed330ea305667fdc95e9059fc49e746bb877ea0fc5bf53e9d68cd915bca951f8\",\"manifest-v1-fnv32-865d7740-10883\",\"cvs-gondola-no-frame\",2],\"convenience-mrs060-closed-freezer-trial\":[34,3,4,5,4,\"assets/samples/convenience-mrs060-closed-freezer-trial.json\",\"be1d94e3789073aa79e39459c2af8a7a4143e8653d75b4ffa9cea961297eca44\",\"manifest-v1-fnv32-4ddd69f1-11961\",\"cvs-gondola-no-frame\",2],\"mini-super\":[60,0,9,8,5,\"assets/samples/business-samples-linked.json\",\"f02cc25d04545c9cd7658cc85e218a54cafd0b057c008221e79a7c17e6c3ce15\",\"manifest-v1-fnv32-fd562651-16065\",\"mini-endcap-no-frame\",7],\"mini-super-mpr3-receiving-trial\":[61,1,9,8,5,\"assets/samples/mini-super-mpr3-receiving-trial.json\",\"bcef20ef18c0bc385049d137e475de727c5dc70aad1c73312556c1e6563b144d\",\"manifest-v1-fnv32-dc4acaab-17037\",\"mini-endcap-no-frame\",7],\"mini-super-rcs612n-bagging-trial\":[63,2,9,8,5,\"assets/samples/mini-super-rcs612n-bagging-trial.json\",\"519904ec2ef9f7aa805003a9470f38462d9dea9a234b25e90161aba16bf69e59\",\"manifest-v1-fnv32-20d2fe7c-18169\",\"mini-endcap-no-frame\",7],\"mini-super-sar-es90fu-island-trial\":[65,3,9,8,5,\"assets/samples/mini-super-sar-es90fu-island-trial.json\",\"5c26d257661924e07dbd88eaf610b5b7fe0ced8e9c84ced62388946ee993f64a\",\"manifest-v1-fnv32-990182d5-19351\",\"mini-endcap-no-frame\",7]}")
BASE_BUILD='a2e1af2019d4ca5acd77a30b4bd1a3785da35f5076737fa51da488d23c23740b'
CANDIDATE_BUILD='82643e3b2e701e2e9efc7b1d44eb62a34583a27c3127b2eaa881f8680c393c63'
COMMON_SOURCE_SHA='77b1466051efb687ade6fdc6cacbbf4abd7fd7850eec6d10d044263170a614d7'
BROWSER_SHA='78af8b346e62fd075f14f898754c867a217302095cac0efb5560f9307aff3121'
PINS=json.loads("{\"src/components/Bl008ChilledReservationComparisonPanel.test.tsx\":[null,\"2167fdc8624c16f08d7387f3aebe2bca055084e7\"],\"src/components/Bl008ChilledReservationComparisonPanel.tsx\":[null,\"f018ca337378dce5f0c711aa863755d0752b3485\"],\"src/components/KzLinkedReservationComparisonPanel.test.tsx\":[\"e4dcef6278497ddd847be3c7676e5d9a09b44af0\",\"8479628a0a57ddf2484d2b487fc297e2c91c06c5\"],\"src/components/KzLinkedReservationComparisonPanel.tsx\":[\"f8a1bc4bbe3354b76aba5008cd260bdfa5d493bd\",\"dfb406a1cd2033686ad57c0497c55bbfb962e708\"],\"src/components/PlanningReservationReference.tsx\":[\"d0982b560e05cf4ee972f389f5fa9a79321231d5\",\"f1c58e792aa18d62d263dee96a9fce6d395dd159\"],\"src/lib/bl008ChilledReservationComparison.test.ts\":[null,\"048a43b5ed4d9aff0352885ae6bbd4508212e91e\"],\"src/lib/bl008ChilledReservationComparison.ts\":[null,\"5f69642815123f10315809479f0840f7a2db1243\"]}")
P=argparse.ArgumentParser();P.add_argument('--lane',choices=['A0','B','A1'],required=True);P.add_argument('--source-root',type=Path,required=True);P.add_argument('--dist',type=Path,required=True);P.add_argument('--expected-build-sha',required=True);P.add_argument('--baseline-receipt',type=Path);P.add_argument('--baseline-receipt-sha');P.add_argument('--width',type=int,choices=[320,390,1440],required=True);P.add_argument('--case',choices=['all','representative',*CASES],default='representative');P.add_argument('--controls',action='store_true',help='additional public negative/legacy control probes; not full output proof for these four extra samples');P.add_argument('--out',type=Path,required=True);P.add_argument('--chrome',default='/workspace/scratch/ccdb7c42ce26/restore-browser/chromium/chromium');a=P.parse_args()
D=a.source_root.resolve();dist=a.dist.resolve();O=a.out.resolve()
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
git=lambda p:hashlib.sha1(b'blob '+str(len(b:=p.read_bytes())).encode()+b'\0'+b).hexdigest()
build=CANDIDATE_BUILD if a.lane=='B' else BASE_BUILD
assert dist.parent==D and sha(dist/'index.html')==a.expected_build_sha==build
assert sha(Path(a.chrome))==BROWSER_SHA
def inventory(root):
 paths=[f for k in ('src','assets')for f in (root/k).rglob('*')if f.is_file() and not f.is_symlink()]
 paths.extend(root/n for n in ('index.html','package.json','package-lock.json','tsconfig.app.json','tsconfig.json','tsconfig.node.json','vite.config.ts') if (root/n).is_file())
 return {str(x.relative_to(root)):git(x)for x in paths}
def pinned():
 inv=inventory(D)
 return len(inv)==(1291 if a.lane=='B' else 1287) and all(inv.get(f)==hs[1 if a.lane=='B' else 0]for f,hs in PINS.items()) and hashlib.sha256(json.dumps({k:v for k,v in inv.items()if k not in PINS},sort_keys=True,separators=(',',':')).encode()).hexdigest()==COMMON_SOURCE_SHA
assert pinned()
for n,m,g,z,rr,p,hash_,ver,scope,rectcount in CASES.values():assert sha(D/p)==hash_
assert sha(D/'evidence/round14/fixtures/round14-34-zone.floorplan.json')=='b796077186cca606d0d5968a6f182a9abbb0ca2370c0b877777193a28748d501'
source_paths=re.findall(r"from '../../(assets/samples/[^']+)\?raw'",(D/'src/lib/businessSampleLibrary.ts').read_text());manifest={}
for p in source_paths:
 v=json.loads((D/p).read_text())
 for s in v.get('scenes',[v]):assert s['id']not in manifest;manifest[s['id']]=s
EXPECTED_MENU=['cafe-compact','ramen-quick','bakery','convenience','apparel','mini-super','cafe-espresso','bakery-workline-width-variants','bakery-equipment-line','bakery-mixer-line','ramen-fryer-extension','apparel-smalltop-checkout','ramen-bs096-width-trial','convenience-open-chilled-trial','convenience-board-gondola-trial','bakery-tre-nb-width-trial','ramen-hr120bt-cold-access-trial','ramen-mrycl06-fixed-trial','bakery-mbk4-stand-trial','ramen-mihl10-reference-trial','convenience-mrs060-closed-freezer-trial','mini-super-mpr3-receiving-trial','ramen-vtb20-estimated-ticket-trial','bakery-nkb120-display-trial','apparel-cutaway-checkout','mini-super-rcs612n-bagging-trial','mini-super-sar-es90fu-island-trial']
assert set(manifest)==set(EXPECTED_MENU) and len(manifest)==27
selection=list(CASES)if a.case=='all'else['convenience','mini-super']if a.case=='representative'else[a.case]
for sid,(n,m,gcount,zcount,rcount,p,hash_,ver,scope,rectcount)in CASES.items():
 s=manifest[sid];cvs=scope=='cvs-gondola-no-frame';key='gondola'if cvs else'endcap';g=next(g for g in s['gaps']if g['key']==key)
 assert (len(s['fixtures']),len(s['gaps']),len(s['zones']),len(s['routes']),len(s.get('planningMemos',[])),sum('requiredRectMm'in g for g in s['gaps']))==(n,gcount,zcount,rcount,m,rectcount)
 assert s['footprintMm']==([12000,10000]if cvs else[18000,20000])and s['ceilingHeightMm']==(2600 if cvs else 3500)
 assert g['backlogIds']==['BL-001','BL-002','BL-003','BL-027']and g['placementState']=='unplaced'and 'requiredRectMm'not in g and 'candidateReference'not in g
assert not O.exists();O.mkdir(parents=True)
r={'scope':'public compact KZ metric tables vs verified source panel, exact no-frame 8 originals, mini endcap unresolved, no data/fit/placement mutation','commonSourceSha':COMMON_SOURCE_SHA,'browserSha':BROWSER_SHA,'lane':a.lane,'build':a.expected_build_sha,'width':a.width,'cases':selection,'controlProbes':a.controls,'clock':'2026-12-25T13:35:00.000Z','checks':{},'screens':{},'downloads':{},'semantic':{},'layoutMetrics':{},'captureProof':{},'errors':{}}
baseline=None
if a.lane!='A0':
 assert a.baseline_receipt and a.baseline_receipt_sha and re.fullmatch('[0-9a-f]{64}',a.baseline_receipt_sha)and sha(a.baseline_receipt)==a.baseline_receipt_sha
 baseline=json.loads(a.baseline_receipt.read_text());r['baselineReceiptSha']=a.baseline_receipt_sha
 assert baseline['lane']=='A0'and baseline['commonSourceSha']==COMMON_SOURCE_SHA and baseline['build']==BASE_BUILD and baseline['browserSha']==BROWSER_SHA and baseline['pass']and baseline['sourcePinPreserved'] and bool(baseline['checks']) and all(baseline['checks'].values())and not baseline['errors'] and all(baseline[k]==r[k]for k in ('width','cases','clock','controlProbes'))
 for sid in selection:
  assert sid in baseline['semantic'] and sid in baseline['layoutMetrics']
  for phase in ('before','after'):
   for ext in ('json','svg','dxf','fixtures.csv','zones.csv','specifications.csv'):
    name=f'{sid}-{phase}.{ext}';p=a.baseline_receipt.parent/name;meta=baseline['downloads'][name]
    assert p.is_file() and {'sha256':sha(p),'bytes':p.stat().st_size}==meta,(name,'A0 artifact pin')
else:assert a.baseline_receipt is None and a.baseline_receipt_sha is None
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
    n,m,gcount,zcount,rcount,_,_,ver,scope,rectcount=CASES[sid];source=manifest[sid];cvs=scope=='cvs-gondola-no-frame';key='gondola'if cvs else'endcap';rect=None
    C=B.new_context(viewport={'width':a.width,'height':900 if a.width==1440 else 844 if a.width==390 else 680},device_scale_factor=1,accept_downloads=True,has_touch=a.width!=1440,reduced_motion='reduce')
    C.route('**/*',lambda z:z.continue_()if z.request.url.startswith(origin+'/')or z.request.url.startswith(('blob:','data:'))else z.abort())
    pg=C.new_page();pg.clock.set_fixed_time(r['clock']);pg.set_default_timeout(25000);pg.on('pageerror',lambda e:r['errors'].update({sid+':pageerror':str(e)}))
    def c(k,v):ck(sid+':'+k,v)
    def btn(t,scope=None):return(pg if scope is None else scope).get_by_role('button',name=t,exact=True)
    def capture_state():
     return pg.evaluate("""()=>{const box=(e)=>{if(!e)return null;const b=e.getBoundingClientRect(),s=getComputedStyle(e);return {shown:!!(b.width&&b.height&&s.display!=='none'&&s.visibility!=='hidden'),rect:[b.x,b.y,b.width,b.height],scrollTop:e.scrollTop,scrollLeft:e.scrollLeft}};const rp=document.querySelector('.right-panel'),lp=document.querySelector('.left-panel'),sel=document.querySelector('[data-role="planning-reservation-select"]'),f=document.activeElement;return {viewport:[innerWidth,innerHeight],visual:visualViewport?[visualViewport.width,visualViewport.height,visualViewport.scale]:null,root:[document.documentElement.clientWidth,document.documentElement.clientHeight],mobile:matchMedia('(max-width:1024px)').matches,right:box(rp),left:box(lp),rightCount:document.querySelectorAll('.right-panel').length,selected:sel?.value??null,selectedTab:rp?.querySelector('[role="tab"][aria-selected="true"]')?.textContent??null,actualOpen:document.querySelector('[data-role="kz-linked-details"]')?.open??null,secondaryOpen:document.querySelector('[data-role="kz-link-source-details"]')?.open??null,sidecarOpen:!!document.querySelector('.drw-workspace'),active:[f?.tagName??null,f?.id??null,f?.getAttribute('role')??null,f?.getAttribute('data-role')??null]}}""")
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
    def panel_select(key=None,first=False,expected_gaps=None):
     p=tab('表示');panel=p.locator('[data-role="planning-reservation-panel"]');expect(panel).to_be_visible()
     toggle=btn(f'未配置予約（{gcount if expected_gaps is None else expected_gaps}）',panel)
     if toggle.get_attribute('aria-pressed')!='true':toggle.click()
     sel=panel.locator('select[data-role="planning-reservation-select"]');expect(sel).to_have_count(1)
     if first:
      c('no-initial-selection',sel.input_value()=='' and panel.locator('[data-role="kz-linked-comparison"]').count()==0)
     if key is not None:sel.select_option(key);expect(sel).to_have_value(key)
     return panel
    def overflow():
     v=pg.evaluate("()=>({w:innerWidth,d:document.documentElement.scrollWidth,p:document.querySelector('.right-panel').clientWidth,ps:document.querySelector('.right-panel').scrollWidth})")
     return v['d']<=v['w']+1 and v['ps']<=v['p']+1
    def check_no_geometry():
     close_drawer();svg=pg.locator('.editor2d-svg');ov=svg.locator('[data-role="planning-reservation-overlay"]');expect(ov).to_have_count(1)
     c('original-no-frame-no-new-fit',ov.locator('[data-gap-key="'+key+'"]').count()==0 and ov.locator('[data-role="planning-reservation-outline"]').count()==rectcount and ov.locator('[data-fit-extent]').count()==0)
    def load_sample(sample):
     p=tab('出力');menu=p.get_by_role('combobox',name='業態別設計サンプル')
     c('menu27-exact-'+sample,menu.locator('option').evaluate_all('es=>es.map(e=>e.value)')==EXPECTED_MENU)
     menu.select_option(sample);btn('選択中の業態サンプルを読み込む',p).click();btn('読み込んで置き換える').click();close_drawer();pg.locator('button[data-group-value="plan"]').click()
    def no_long_other_controls(panel):
     return all(panel.locator('[data-role="'+x+'"]').count()==0 for x in ('checkout-reservation-comparison','bakery-narrow-checkout-comparison','apparel-lg90-checkout-comparison','intrac-nsvd2680-checkout-comparison'))
    def yn(v):return f'{v:,} 円'
    def sign(v):return '−'+str(abs(v))if v<0 else '+'+str(v)if v>0 else '0'
    try:
     pg.goto(origin+'/',wait_until='domcontentloaded');load_sample(sid)
     before=normal('before');doc=json.loads(before['json'].read_text());pr=doc['project']['planningReference'];g=next(q for q in pr['gaps']if q['key']==key)
     c('exact-source-identity-counts',doc['project']['id']=='business-sample-'+sid and len(doc['fixtures'])==n and len(doc['zones'])==zcount and len(pr['gaps'])==gcount and len(pr.get('planningMemos',[]))==m and pr['origin']['sourceVersion']==ver and pr['origin']['sourceLevelId']=='level_ground')
     c('no-automatic-sidecar-wall-work-before',pg.locator('.drw-workspace,[data-role="tenant-wall-work-reference-disclosure"],[data-role="tenant-wall-work-reference-download"]').count()==0)
     expected=[]
     for x in source['gaps']:
      y={k:x[k]for k in ('key','label','priority','reason')};y['backlogIds']=x.get('backlogIds',[]);y['state']='unplaced-reference'
      for k in ('sizeBasis','candidateReference'):
       if k in x:y[k]=x[k]
      if 'requiredRectMm'in x:y['rectMm']=x['requiredRectMm']
      expected.append(y)
     c('all-original-gap-records-exact',pr['gaps']==expected and g['backlogIds']==['BL-001','BL-002','BL-003','BL-027']and 'rectMm'not in g and g['state']=='unplaced-reference'and 'candidateReference'not in g)
     c('CSV-quantity-exact',all(len(list(csv.DictReader(io.StringIO(before[x].read_text(encoding='utf-8-sig')))))==n for x in ('fixtures.csv','specifications.csv')))
     budget0=cost();panel=panel_select(key,first=True);detail=panel.locator('[data-role="planning-reservation-detail"]')
     c('original-no-frame-label',detail.locator('[data-role="planning-reservation-frame"]').count()==0 and '位置・寸法未確定（図示なし）'in detail.inner_text()and ('P0　両面ゴンドラ・連結部材（既存片面組合せは代替参考）・未配置'if cvs else'P0　両面ゴンドラ・エンド部材・未配置')in detail.inner_text())
     c('unrelated-comparisons-absent',no_long_other_controls(panel)and panel.locator('[data-role="checkout-long-run-comparison"],[data-role="mrs-high-reservation-comparison"],[data-role="mbco-catalog-comparison"],[data-role="nkb-width-comparison"]').count()==0)
     q=panel.locator('[data-role="kz-linked-comparison"]');height=detail.bounding_box()['height'];r['layoutMetrics'][sid]={'selectedClosedHeight':height}
     if a.lane!='B':
      expect(q).to_have_attribute('data-state','source-arithmetic-no-frame');details=q.locator('details[data-role="kz-linked-details"]');summary=details.locator(':scope > summary');status=q.locator('[data-role="kz-linked-status"]')
      c('single-default-closed',q.locator('details').count()==1 and details.get_attribute('open')is None and summary.inner_text()=='KZ 連結寸法比較（参考）');c('warning-visible-exact',status.is_visible()and status.inner_text()==('実接合・設置適合未判定'if cvs else'実接合未確認・エンド未解決'))
      c('closed-no-prices','円'not in q.inner_text()and '資料税抜'not in q.inner_text()and '1826'not in q.inner_text())
      b=summary.bounding_box();c('summary-touch44',b['height']>=44 and b['width']>=44);c('closed-no-overflow',overflow())
      metrics=r['layoutMetrics'][sid];metrics['comparisonClosedHeight']=q.bounding_box()['height'];cap('closed',summary)
      summary.focus();summary.press('Enter');expect(details).to_have_attribute('open','');p=q.locator('[data-role="kz-linked-no-frame"]');expect(p).to_be_visible()
      metrics['expandedHeight']=q.bounding_box()['height'];metrics['firstLevelAddedHeight']=metrics['expandedHeight']-metrics['comparisonClosedHeight'];sb=summary.bounding_box();metrics['secondHeightPriceOffset']=q.locator('[data-kz-link-height="1650"] [data-role="kz-link-price-difference"]').bounding_box()['y']-sb['y']-sb['height']
      c('source-no-frame-exact',p.inner_text()==('元予約は位置・寸法未確定。'+('両面ゴンドラ・連結部材の資料参考。'if cvs else'エンド部材は別要求で未解決。')+'仮枠への適合差は算出しません。'))
      c('family-scope',q.locator('[data-role="kz-linked-family"]').inner_text()=='ストア・エキスプレス KZ両面ネット黒 W90cm。同一高さの指定型番の資料算術のみ。連結単独では使用できない旨が公式資料に記載。');cap('expanded-top',p)
      c('exact-two-height-rows',q.locator('[data-kz-link-height]').evaluate_all('es=>es.map(e=>e.dataset.kzLinkHeight)')==['1200','1650'])
      for h,b,l,bp,lp,total,two,pricedelta in [(1200,'61-651-3-1','61-651-4-1',25970,20380,46350,51940,'−5,590'),(1650,'61-651-3-4','61-651-4-4',27960,21900,49860,55920,'−6,060')]:
       art=q.locator('[data-kz-link-height="'+str(h)+'"]')
       c('exact-height-row-'+str(h),art.locator('strong').inner_text()==f'H{h} mm・同一高さ'and art.locator('[data-role="kz-link-body"]').inner_text()==f'本体 {b}：926 × 876 × {h} mm／資料税抜 '+yn(bp)and art.locator('[data-role="kz-link-component"]').inner_text()==f'連結 {l}：900 × 876 × {h} mm／資料税抜 '+yn(lp)+'（未登録・単独不可）'and art.locator('[data-role="kz-link-joined-nominal"]').inner_text()==f'本体＋連結 公称加算 1826 × 876 × {h} mm'and art.locator('[data-role="kz-link-two-body-nominal"]').inner_text()==f'独立本体2つ 公称加算 1852 × 876 × {h} mm'and art.locator('[data-role="kz-link-width-difference"]').inner_text()=='公称幅差 −26 mm（実連結寸法ではない）'and art.locator('[data-role="kz-link-price-difference"]').inner_text()=='資料税抜価格の算術計：本体＋連結 '+yn(total)+'／独立本体2つ '+yn(two)+'・差 '+pricedelta+' 円')
       c('exact-source-links-'+str(h),art.locator('a').evaluate_all('es=>es.map(e=>e.getAttribute("href"))')==['https://www.store-express.com/shop/g/g'+b+'/','https://www.store-express.com/shop/g/g'+l+'/'])
       cap('expanded-H'+str(h),art.locator('strong'))
      c('source-unknown-boundary',q.locator('[data-role="kz-link-source-boundary"]').inner_text()=='資料：床板D400×2、ネットピッチ50、スリット芯888 mm。組立模式図あり（p3–4）。接合爪・開口・板厚・締結実寸は未確認。混高・ボード・エンドの適合は対象外。')
      c('BL049-HOLD-preserved',q.locator('[data-role="kz-link-shelf-hold"]').inner_text()=='別棚BL-049（61-27-11-6）は既存柱参考形状との干渉HOLD（6 mm）。実取付・荷重未認証、比較に含めません。')
      c('document-source-links',q.locator('a').evaluate_all('es=>es.map(e=>e.getAttribute("href"))')[-2:]==['https://www.store-express.com/img/goods/D2/61-651-4_d2.jpg','https://www.store-express.com/pdf/KZKS_assembly-instructions.pdf#page=4'])
      c('source-links-touch44',q.locator('a').count()==6 and all(q.locator('a').nth(i).bounding_box()['height']>=44 and q.locator('a').nth(i).bounding_box()['width']>=44 for i in range(6)))
      c('no-price-mutation-boundary',q.locator('[data-role="kz-link-price-boundary"]').inner_text()=='資料価格は2026-12-26照合・税抜。数量例は算術のみ、送料・施工・見積未確認。現図の数量・概算・予約へ加算なし。')
      c('expanded-overflow',overflow());cap('expanded-source-HOLD',q.locator('[data-role="kz-link-shelf-hold"]'))
      summary.scroll_into_view_if_needed();summary.focus();summary.press('Tab');first=q.locator('a').first;c('keyboard-first-source-link',first.evaluate('e=>document.activeElement===e'))
      first.press('Shift+Tab');c('keyboard-back-summary',summary.evaluate('e=>document.activeElement===e'));summary.press('Space');expect(details).not_to_have_attribute('open','');c('keyboard-space-close',status.is_visible()and not first.is_visible())
      c('no-authoring-controls',q.locator('button,input,select,form').count()==0)
      if a.lane=='A1':c('A1-layout-exact',metrics==baseline['layoutMetrics'][sid])
     else:
      expect(q).to_have_attribute('data-state','source-arithmetic-no-frame');details=q.locator('details[data-role="kz-linked-details"]');summary=details.locator(':scope > summary');status=q.locator('[data-role="kz-linked-status"]');sub=q.locator('details[data-role="kz-link-source-details"]');subsum=sub.locator(':scope > summary')
      metrics=r['layoutMetrics'][sid];metrics['comparisonClosedHeight']=q.bounding_box()['height'];old=baseline['layoutMetrics'][sid]
      c('two-default-closed',q.locator('details').count()==2 and details.get_attribute('open')is None and sub.get_attribute('open')is None and summary.inner_text()=='KZ 連結寸法比較（参考）')
      c('warning-visible-exact',status.is_visible()and status.inner_text()==('実接合・設置適合未判定'if cvs else'実接合未確認・エンド未解決'))
      c('warning-before-details',status.evaluate('e=>!!(e.compareDocumentPosition(e.parentNode.querySelector("details"))&Node.DOCUMENT_POSITION_FOLLOWING)'))
      c('closed-no-prices','円'not in q.inner_text()and '資料税抜'not in q.inner_text()and '1826'not in q.inner_text())
      sb=summary.bounding_box();c('summary-touch44',sb['height']>=44 and sb['width']>=44);c('closed-no-overflow',overflow());cap('closed',summary)
      metrics['closedHeightDelta']=height-old['selectedClosedHeight']
      summary.focus();summary.press('Enter');expect(details).to_have_attribute('open','');expect(sub).not_to_have_attribute('open','')
      p=q.locator('[data-role="kz-linked-no-frame"]');c('no-frame-exact',p.inner_text()==('元予約は位置・寸法未確定。'+('両面ゴンドラ・連結部材の資料参考。'if cvs else'エンド部材は別要求で未解決。')+'仮枠への適合差は算出しません。'))
      c('same-height-secondary-scope-visible',q.locator('[data-role="kz-link-visible-scope"]').inner_text()=='KZ両面ネット黒 W90cm、同一H1200／1650 mmのみ。連結単独不可。')
      c('two-metric-tables',q.locator('table[data-role="kz-link-metric-grid"]').count()==2)
      def metric(role,values):
       loc=q.locator('tr[data-role="'+role+'"]');c(role+'-exact-cells',loc.count()==1 and loc.locator('td').all_inner_texts()==values)
       c(role+'-numeric-nowrap-12px',loc.locator('td').evaluate_all("""es=>es.every(e=>{const r=document.createRange();r.selectNodeContents(e);const b=e.getBoundingClientRect(),a=Array.from(r.getClientRects());return getComputedStyle(e).whiteSpace==='nowrap'&&parseFloat(getComputedStyle(e).fontSize)>=12&&a.length===1&&a[0].left>=b.left-.5&&a[0].right<=b.right+.5&&e.scrollWidth<=e.clientWidth+1})"""))
      metric('kz-link-joined-nominal',['1826','876']);metric('kz-link-two-body-nominal',['1852','876'])
      c('individual-width-common-exact',q.locator('[data-role="kz-link-common-stock-dimensions"]').inner_text()=='本体 W926／連結 W900 mm')
      c('nominal-width-delta',q.locator('[data-role="kz-link-width-difference"]').inner_text()=='公称幅差 −26 mm（実連結寸法ではない）')
      metric('kz-link-source-price-joined',['46,350','49,860']);metric('kz-link-source-price-independent',['51,940','55,920']);metric('kz-link-source-price-difference',['−5,590','−6,060'])
      c('price-columns-exact',q.locator('tr[data-role="kz-link-source-price-difference"] td').evaluate_all('es=>es.map(e=>e.dataset.kzMetricColumn)')==['H1200','H1650'])
      c('source-price-not-budget',q.locator('[data-role="kz-link-visible-price-boundary"]').inner_text()=='算術例のみ・数量／概算へ加算なし。')
      c('BL049-HOLD-preserved-visible',q.locator('[data-role="kz-link-shelf-hold"]').is_visible()and q.locator('[data-role="kz-link-shelf-hold"]').inner_text()=='別棚BL-049（61-27-11-6）は既存柱参考形状との干渉HOLD（6 mm）。実取付・荷重未認証、比較に含めません。')
      c('connection-unknown-visible',q.locator('[data-role="kz-link-visible-uncertainty"]').is_visible()and q.locator('[data-role="kz-link-visible-uncertainty"]').inner_text()=='接合爪・締結・設置未確認。混高／ボード／エンド対象外。')
      c('primary-no-links-until-explicit-detail',q.locator('a:visible').count()==0 and subsum.is_visible()and subsum.inner_text()=='型番・出典・詳細条件')
      b=subsum.bounding_box();c('source-summary-touch44',b['height']>=44 and b['width']>=44);c('primary-overflow',overflow())
      metrics['expandedHeight']=q.bounding_box()['height'];metrics['firstLevelAddedHeight']=metrics['expandedHeight']-metrics['comparisonClosedHeight'];sb=summary.bounding_box();metrics['secondHeightPriceOffset']=q.locator('tr[data-role="kz-link-source-price-difference"] td[data-kz-metric-column="H1650"]').bounding_box()['y']-sb['y']-sb['height']
      metrics['heightReduction']=old['firstLevelAddedHeight']-metrics['firstLevelAddedHeight'];metrics['heightReductionPct']=100*metrics['heightReduction']/old['firstLevelAddedHeight'];metrics['secondHeightPriceEarlier']=old['secondHeightPriceOffset']-metrics['secondHeightPriceOffset']
      c('closed-no-height-increase',metrics['closedHeightDelta']<=0);c('primary-height-and-price-reach-no-worse',metrics['heightReduction']>=0 and metrics['secondHeightPriceEarlier']>=0)
      c('density-improvement-threshold',metrics['heightReductionPct']>=20 or (a.width in(320,390)and metrics['secondHeightPriceEarlier']>=100))
      cap('expanded-common-dimensions',q.locator('[data-role="kz-link-common-stock-dimensions"]'));cap('expanded-price-comparison',q.locator('tr[data-role="kz-link-source-price-difference"]'));cap('expanded-warning',q.locator('[data-role="kz-link-shelf-hold"]'))
      c('no-authoring-controls',q.locator('button,input,select,form').count()==0)
      summary.scroll_into_view_if_needed();summary.focus();summary.press('Tab');c('keyboard-tab-source-summary',subsum.evaluate('e=>document.activeElement===e'))
      subsum.press('Enter');expect(sub).to_have_attribute('open','')
      c('detailed-family-scope',sub.locator('[data-role="kz-linked-family"]').inner_text()=='ストア・エキスプレス KZ両面ネット黒 W90cm。同一高さの指定型番の資料算術のみ。連結単独では使用できない旨が公式資料に記載。')
      c('detailed-two-height-rows',sub.locator('[data-kz-link-height]').evaluate_all('es=>es.map(e=>e.dataset.kzLinkHeight)')==['1200','1650'])
      for h,b,l,bp,lp in [(1200,'61-651-3-1','61-651-4-1',25970,20380),(1650,'61-651-3-4','61-651-4-4',27960,21900)]:
       art=sub.locator('[data-kz-link-height="'+str(h)+'"]')
       c('detailed-exact-height-'+str(h),art.locator('strong').inner_text()==f'H{h} mm・同一高さ'and art.locator('[data-role="kz-link-body"]').inner_text()==f'本体 {b}：926 × 876 × {h} mm／資料税抜 '+yn(bp)and art.locator('[data-role="kz-link-component"]').inner_text()==f'連結 {l}：900 × 876 × {h} mm／資料税抜 '+yn(lp)+'（未登録・単独不可）')
       c('exact-source-links-'+str(h),art.locator('a').evaluate_all('es=>es.map(e=>e.getAttribute("href"))')==['https://www.store-express.com/shop/g/g'+b+'/','https://www.store-express.com/shop/g/g'+l+'/']);cap('details-H'+str(h),art.locator('strong'))
      c('detailed-source-boundary',sub.locator('[data-role="kz-link-source-boundary"]').inner_text()=='資料：床板D400×2、ネットピッチ50、スリット芯888 mm。組立模式図あり（p3–4）。接合爪・開口・板厚・締結実寸は未確認。混高・ボード・エンドの適合は対象外。')
      c('manual-source-links',sub.locator('a').evaluate_all('es=>es.map(e=>e.getAttribute("href"))')[-2:]==['https://www.store-express.com/img/goods/D2/61-651-4_d2.jpg','https://www.store-express.com/pdf/KZKS_assembly-instructions.pdf#page=4'])
      c('source-link-touch44',sub.locator('a').count()==6 and all(sub.locator('a').nth(i).bounding_box()['height']>=44 and sub.locator('a').nth(i).bounding_box()['width']>=44 for i in range(6)))
      c('detailed-price-boundary',sub.locator('[data-role="kz-link-price-boundary"]').inner_text()=='資料価格は2026-12-26照合・税抜。数量例は算術のみ、送料・施工・見積未確認。現図の数量・概算・予約へ加算なし。')
      c('expanded-details-no-overflow',overflow());cap('expanded-source-detail',sub.locator('[data-role="kz-link-source-boundary"]'))
      subsum.scroll_into_view_if_needed();subsum.focus();subsum.press('Tab');first=sub.locator('a').first;c('keyboard-first-source-link',first.evaluate('e=>document.activeElement===e'))
      first.press('Shift+Tab');c('keyboard-back-source-summary',subsum.evaluate('e=>document.activeElement===e'));subsum.press('Space');expect(sub).not_to_have_attribute('open','')
      subsum.press('Shift+Tab');c('keyboard-back-original-summary',summary.evaluate('e=>document.activeElement===e'));summary.press('Space');expect(details).not_to_have_attribute('open','');c('keyboard-both-closed',status.is_visible()and not first.is_visible())
     check_no_geometry()
     panel=panel_select('freezer'if cvs else'frozen');c('other-gap-no-kz',panel.locator('[data-role="kz-linked-comparison"]').count()==0)
     legacy=panel.locator('[data-role="mrs-high-reservation-comparison"]');expect(legacy).to_have_attribute('data-state','source-arithmetic-only');c('MRS-independent',legacy.is_visible())
     panel=panel_select('cash'if cvs else'checkout');c('checkout-other-gap-no-kz',panel.locator('[data-role="kz-linked-comparison"]').count()==0)
     legacy=panel.locator('[data-role="'+('checkout-reservation-comparison'if cvs else'intrac-nsvd2680-checkout-comparison')+'"]');expect(legacy).to_have_attribute('data-state','source-arithmetic-only');c('existing-checkout-independent',legacy.is_visible())
     panel=panel_select(key)
     if a.lane in ('A0','B','A1'):c('return-original-closed',panel.locator('[data-role="kz-linked-details"]').get_attribute('open')is None)
     toggle=btn(f'未配置予約（{gcount}）',panel);toggle.click();c('OFF-no-kz',panel.locator('[data-role="kz-linked-comparison"]').count()==0)
     after=normal('after');c('ordinary-six-exports-byte-exact',all(before[k].read_bytes()==after[k].read_bytes()for k in before))
     budget1=cost();c('ordinary-quantity-cost-summary-exact',budget1==budget0)
     r['semantic'][sid]={'budget':budget0,'gapCount':len(pr['gaps']),'fixtureCount':len(doc['fixtures']),'zoneCount':len(doc['zones']),'sourceVersion':ver}
     if baseline:
      c('cross-lane-quantity-cost-source',r['semantic'][sid]==baseline['semantic'][sid])
      c('cross-lane-six-export-byte-exact',all(r['downloads'][f'{sid}-{phase}.{k}']==baseline['downloads'][f'{sid}-{phase}.{k}']for phase in ('before','after')for k in exports))
     if sid=='convenience-mrs060-closed-freezer-trial':
      close_drawer();target=doc['fixtures'][0];loc=pg.locator('#floorplan-editor-fixture-'+target['id']);loc.focus();loc.press('Enter');svg=pg.locator('.editor2d-svg');svg.focus();pg.keyboard.press('ArrowRight')
      changed=json.loads(dl('json','ordinary-changed.json').read_text());c('actual-edit-changed-existing-placement',next(v for v in changed['fixtures']if v['id']==target['id'])['x']!=target['x'])
      panel=panel_select(key);q=panel.locator('[data-role="kz-linked-comparison"]')
      expect(q).to_have_attribute('data-state','hold');c('edited-origin-HOLD-no-source-numbers','原本照合HOLD'in q.inner_text()and q.locator('details,a,[data-kz-link-height]').count()==0);cap('edited-HOLD',q)
      close_drawer();svg.focus();pg.keyboard.press('Control+z');rest=json.loads(dl('json','ordinary-restored.json').read_text());c('undo-exact-except-updatedAt',{k:v for k,v in rest.items()if k!='updatedAt'}=={k:v for k,v in doc.items()if k!='updatedAt'})
      panel=panel_select(key);q=panel.locator('[data-role="kz-linked-comparison"]')
      expect(q).to_have_attribute('data-state','source-arithmetic-no-frame');c('source-reference-restored-after-Undo',q.locator('[data-role="kz-linked-details"]').get_attribute('open')is None);cap('restored',q)
     c('no-automatic-sidecar-wall-work-after',pg.locator('.drw-workspace,[data-role="tenant-wall-work-reference-disclosure"],[data-role="tenant-wall-work-reference-download"]').count()==0)
     c('no-WebGL',pg.locator('canvas[aria-label="店舗3Dプレビュー"]').count()==0)
     if a.controls and sid==selection[-1]:
      for ctl,otherkey,role in [('ramen-quick','noodle','noodle-planning-comparison'),('ramen-quick','hood','spf120-planning-dossier'),('bakery','oven','mbco-catalog-comparison'),('bakery','bread1','nkb-width-comparison')]:
       load_sample(ctl);panel=panel_select(otherkey,expected_gaps=len(manifest[ctl]['gaps']))
       c('legacy-control-no-kz-'+ctl+'-'+otherkey,panel.locator('[data-role="kz-linked-comparison"]').count()==0)
       other=panel.locator('[data-role="'+role+'"]');expect(other).to_be_visible();c('legacy-control-'+ctl+'-'+otherkey,other.is_visible());cap('control-'+ctl+'-'+otherkey,other.locator('strong').first if role!='nkb-width-comparison' else other.locator('summary'))
    except Exception as e:
     r['errors'][sid]=str(e)
     try:cap('HOLD-observed')
     except Exception:pass
     raise
    finally:C.close()
  finally:B.close()
except Exception as e:r['errors']['fatal']=str(e)
finally:srv.shutdown();srv.server_close()
r['sourcePinPreserved']=pinned()and sha(dist/'index.html')==build and sha(Path(a.chrome))==BROWSER_SHA and (a.lane=='A0'or sha(a.baseline_receipt)==a.baseline_receipt_sha)
r['pass']=not r['errors']and r['sourcePinPreserved']and set(r['semantic'])==set(selection)and bool(r['checks'])and all(r['checks'].values())
(O/'receipt.json').write_text(json.dumps(r,ensure_ascii=False,indent=2)+'\n');print('PASS'if r['pass']else'HOLD',len(r['checks']));sys.exit(0 if r['pass']else 1)
