"""Strict BL040 MRS source-only comparison A0/B/A1. 8 exact originals, optional representative pair and legacy control probes. No product admission, fit, placement, actual joint, quantity or purchase."""
import argparse,hashlib,json,re,functools,http.server,socketserver,threading,sys,csv,io,struct
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
CASES=json.loads("{\"convenience\":[30,0,5,5,4,\"assets/samples/business-samples-linked.json\",\"f02cc25d04545c9cd7658cc85e218a54cafd0b057c008221e79a7c17e6c3ce15\",\"manifest-v1-fnv32-216d5a91-8477\",\"cvs-rotated-long-axis\",3],\"convenience-open-chilled-trial\":[39,1,4,5,4,\"assets/samples/convenience-open-chilled-trial.json\",\"e8f5be90476483cce44b9d3be847641edbed3abda8cd0fa307fa11f478308b3a\",\"manifest-v1-fnv32-541cc0b7-11275\",\"cvs-rotated-long-axis\",2],\"convenience-board-gondola-trial\":[33,2,4,5,4,\"assets/samples/convenience-board-gondola-trial.json\",\"ed330ea305667fdc95e9059fc49e746bb877ea0fc5bf53e9d68cd915bca951f8\",\"manifest-v1-fnv32-865d7740-10883\",\"cvs-rotated-long-axis\",2],\"convenience-mrs060-closed-freezer-trial\":[34,3,4,5,4,\"assets/samples/convenience-mrs060-closed-freezer-trial.json\",\"be1d94e3789073aa79e39459c2af8a7a4143e8653d75b4ffa9cea961297eca44\",\"manifest-v1-fnv32-4ddd69f1-11961\",\"cvs-rotated-long-axis\",2],\"mini-super\":[60,0,9,8,5,\"assets/samples/business-samples-linked.json\",\"f02cc25d04545c9cd7658cc85e218a54cafd0b057c008221e79a7c17e6c3ce15\",\"manifest-v1-fnv32-fd562651-16065\",\"mini-super-long-axis\",7],\"mini-super-mpr3-receiving-trial\":[61,1,9,8,5,\"assets/samples/mini-super-mpr3-receiving-trial.json\",\"bcef20ef18c0bc385049d137e475de727c5dc70aad1c73312556c1e6563b144d\",\"manifest-v1-fnv32-dc4acaab-17037\",\"mini-super-long-axis\",7],\"mini-super-rcs612n-bagging-trial\":[63,2,9,8,5,\"assets/samples/mini-super-rcs612n-bagging-trial.json\",\"519904ec2ef9f7aa805003a9470f38462d9dea9a234b25e90161aba16bf69e59\",\"manifest-v1-fnv32-20d2fe7c-18169\",\"mini-super-long-axis\",7],\"mini-super-sar-es90fu-island-trial\":[65,3,9,8,5,\"assets/samples/mini-super-sar-es90fu-island-trial.json\",\"5c26d257661924e07dbd88eaf610b5b7fe0ced8e9c84ced62388946ee993f64a\",\"manifest-v1-fnv32-990182d5-19351\",\"mini-super-long-axis\",7]}")
BASE_BUILD='34130f70bd1c21cc09fde7dae9a81c44bd6df760f40c0129722902b5128cbed7'
CANDIDATE_BUILD='5a19370d71ff8628b67f50ebc6a5818c37c52357410eb4254647d9e4670aeaa3'
COMMON_SOURCE_SHA='a398b83c3c17e72d339eac14be5a43fb44d7daee0587c6a2c29e1b984a170494'
BROWSER_SHA='78af8b346e62fd075f14f898754c867a217302095cac0efb5560f9307aff3121'
PINS=json.loads("{\"src/components/DimensionReferenceWorkspace.test.tsx\":[\"71e6e9361c1862a58716fd1bc301d151ffcc167d\",\"9b81d108eaf5622521e43d5149c00a5f94cd438b\"],\"src/components/DimensionReferenceWorkspace.tsx\":[\"6ec4f0cead5ce16f471246052190e0414ce1716f\",\"ec32754e19b127c6e5731f5bd36e14dfda12db1f\"],\"src/components/MrsHighReservationComparisonPanel.test.tsx\":[null,\"104d508ec33b81f4acbebf31c1281f66bacc46de\"],\"src/components/MrsHighReservationComparisonPanel.tsx\":[null,\"157e2d2617ee0a21b617dd2f62cf3111e331ad1b\"],\"src/components/PlanningReservationReference.tsx\":[\"4b8a88d31bd05693956af4caa1f4d10cd148df3b\",\"cda680b5f5a68eb406c74b91ce3ba1866ad466fb\"],\"src/lib/dimensionReferenceSidecar.test.ts\":[\"162dad89ffb1a545589b7c06c69662ec5f72451a\",\"41b8e5a00a11a8fd2971afb1de31398959e09402\"],\"src/lib/dimensionReferenceSidecar.ts\":[\"ee188a1690e10ad63211957d04f5a599dec0db8b\",\"43ecc745d2479965fc4db22d513a0df68be79c23\"],\"src/lib/dimensionReferenceWorkspaceState.test.ts\":[\"c21a695c0ed7a268b78f5818c261d12ffbb8c8c8\",\"2dbf29506c5829d6c070f65a7963fcf9f1a46763\"],\"src/lib/dimensionReferenceWorkspaceState.ts\":[\"19937fa475b711cb79590fabfab06231a59e1523\",\"f6aa65b1b3b3d3baad0eb2b7201bbf72612fe9c4\"],\"src/lib/mrsHighReservationComparison.test.ts\":[null,\"7cd87a721c6dba6e0b588d2aba434eb1dc608432\"],\"src/lib/mrsHighReservationComparison.ts\":[null,\"be01c4c7fd1c6d429439b4f86fcf4748c5bc0256\"]}")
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
 return len(inv)==(1262 if a.lane=='B' else 1258) and all(inv.get(f)==hs[1 if a.lane=='B' else 0]for f,hs in PINS.items()) and hashlib.sha256(json.dumps({k:v for k,v in inv.items()if k not in PINS},sort_keys=True,separators=(',',':')).encode()).hexdigest()==COMMON_SOURCE_SHA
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
 s=manifest[sid];cvs=scope=='cvs-rotated-long-axis';key='freezer'if cvs else'frozen';g=next(g for g in s['gaps']if g['key']==key)
 assert (len(s['fixtures']),len(s['gaps']),len(s['zones']),len(s['routes']),len(s.get('planningMemos',[])),sum('requiredRectMm'in g for g in s['gaps']))==(n,gcount,zcount,rcount,m,rectcount)
 assert s['footprintMm']==([12000,10000]if cvs else[18000,20000])and s['ceilingHeightMm']==(2600 if cvs else 3500)
 assert g['backlogIds']==['BL-040']and g['placementState']=='unplaced'and g['requiredRectMm']==([10900,2550,850,3400]if cvs else[13800,4050,3800,1000])and 'candidateReference'not in g
assert not O.exists();O.mkdir(parents=True)
r={'scope':'public 2D BL040 high MRS source-only comparison; 8 originals; sidecar NOT invoked; selected cases only; no actual fit/placement/opening/cost/quantity mutation','commonSourceSha':COMMON_SOURCE_SHA,'browserSha':BROWSER_SHA,'lane':a.lane,'build':a.expected_build_sha,'width':a.width,'cases':selection,'controlProbes':a.controls,'clock':'2026-12-25T13:35:00.000Z','checks':{},'screens':{},'downloads':{},'semantic':{},'layoutMetrics':{},'captureProof':{},'errors':{}}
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
    n,m,gcount,zcount,rcount,_,_,ver,scope,rectcount=CASES[sid];source=manifest[sid];cvs=scope=='cvs-rotated-long-axis';key='freezer'if cvs else'frozen';rect=[10900,2550,850,3400]if cvs else[13800,4050,3800,1000]
    C=B.new_context(viewport={'width':a.width,'height':900 if a.width==1440 else 844 if a.width==390 else 680},device_scale_factor=1,accept_downloads=True,has_touch=a.width!=1440,reduced_motion='reduce')
    C.route('**/*',lambda z:z.continue_()if z.request.url.startswith(origin+'/')or z.request.url.startswith(('blob:','data:'))else z.abort())
    pg=C.new_page();pg.clock.set_fixed_time(r['clock']);pg.set_default_timeout(25000);pg.on('pageerror',lambda e:r['errors'].update({sid+':pageerror':str(e)}))
    def c(k,v):ck(sid+':'+k,v)
    def btn(t,scope=None):return(pg if scope is None else scope).get_by_role('button',name=t,exact=True)
    def capture_state():
     return pg.evaluate("""()=>{const box=(e)=>{if(!e)return null;const b=e.getBoundingClientRect(),s=getComputedStyle(e);return {shown:!!(b.width&&b.height&&s.display!=='none'&&s.visibility!=='hidden'),rect:[b.x,b.y,b.width,b.height],scrollTop:e.scrollTop,scrollLeft:e.scrollLeft}};const rp=document.querySelector('.right-panel'),lp=document.querySelector('.left-panel'),sel=document.querySelector('[data-role="planning-reservation-select"]'),f=document.activeElement;return {viewport:[innerWidth,innerHeight],visual:visualViewport?[visualViewport.width,visualViewport.height,visualViewport.scale]:null,root:[document.documentElement.clientWidth,document.documentElement.clientHeight],mobile:matchMedia('(max-width:1024px)').matches,right:box(rp),left:box(lp),rightCount:document.querySelectorAll('.right-panel').length,selected:sel?.value??null,selectedTab:rp?.querySelector('[role="tab"][aria-selected="true"]')?.textContent??null,actualOpen:document.querySelector('[data-role="mrs-high-details"]')?.open??null,sidecarOpen:!!document.querySelector('.drw-workspace'),active:[f?.tagName??null,f?.id??null,f?.getAttribute('role')??null,f?.getAttribute('data-role')??null]}}""")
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
      c('no-initial-selection',sel.input_value()=='' and panel.locator('[data-role="mrs-high-reservation-comparison"]').count()==0)
     if key is not None:sel.select_option(key);expect(sel).to_have_value(key)
     return panel
    def overflow():
     v=pg.evaluate("()=>({w:innerWidth,d:document.documentElement.scrollWidth,p:document.querySelector('.right-panel').clientWidth,ps:document.querySelector('.right-panel').scrollWidth})")
     return v['d']<=v['w']+1 and v['ps']<=v['p']+1
    def check_no_geometry():
     close_drawer();svg=pg.locator('.editor2d-svg');ov=svg.locator('[data-role="planning-reservation-overlay"]');expect(ov).to_have_count(1)
     c('original-freezer-rect-no-new-fit',ov.locator('[data-gap-key="'+key+'"]').count()==1 and ov.locator('[data-gap-key="'+key+'"]').get_attribute('data-rect-mm')==','.join(map(str,rect)) and ov.locator('[data-role="planning-reservation-outline"]').count()==rectcount and ov.locator('[data-fit-extent]').count()==0)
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
     c('no-automatic-sidecar-or-wall-work-before',pg.locator('.drw-workspace,[data-role="tenant-wall-work-reference-disclosure"],[data-role="tenant-wall-work-reference-download"]').count()==0)
     expected=[]
     for x in source['gaps']:
      y={k:x[k]for k in ('key','label','priority','reason')};y['backlogIds']=x.get('backlogIds',[]);y['state']='unplaced-reference'
      for k in ('sizeBasis','candidateReference'):
       if k in x:y[k]=x[k]
      if 'requiredRectMm'in x:y['rectMm']=x['requiredRectMm']
      expected.append(y)
     c('all-original-gap-records-exact',pr['gaps']==expected and g['backlogIds']==['BL-040']and g['rectMm']==rect and g['state']=='unplaced-reference'and 'candidateReference'not in g)
     c('CSV-quantity-exact',all(len(list(csv.DictReader(io.StringIO(before[x].read_text(encoding='utf-8-sig')))))==n for x in ('fixtures.csv','specifications.csv')))
     budget0=cost();panel=panel_select(key,first=True);detail=panel.locator('[data-role="planning-reservation-detail"]')
     c('original-frame-label',detail.locator('[data-role="planning-reservation-frame"]').inner_text()==f'元仮枠 W {rect[2]} × D {rect[3]} mm（参考）'and ('P1　リーチイン冷凍・未配置'if cvs else'P1　冷凍リーチイン・未配置')in detail.inner_text())
     c('no-unrelated-comparisons-on-freezer-gap',no_long_other_controls(panel)and panel.locator('[data-role="checkout-long-run-comparison"],[data-role="noodle-planning-comparison"],[data-role="spf120-planning-dossier"]').count()==0)
     q=panel.locator('[data-role="mrs-high-reservation-comparison"]');height=detail.bounding_box()['height'];r['layoutMetrics'][sid]={'selectedClosedHeight':height}
     if a.lane=='B':
      expect(q).to_have_attribute('data-state','source-arithmetic-only')
      details=q.locator('details[data-role="mrs-high-details"]');summary=details.locator(':scope > summary');status=q.locator('[data-role="mrs-high-status"]')
      primary=q.locator('[data-role="mrs-high-primary-arithmetic"]');stocks=q.locator('[data-role="mrs-high-stocks"]')
      c('default-one-disclosure-closed',details.count()==1 and q.locator('details').count()==1 and details.get_attribute('open')is None and not primary.is_visible()and not stocks.is_visible()and summary.inner_text()=='冷凍リーチイン比較（参考）')
      c('required-status-visible',status.is_visible()and status.inner_text()==('閉図差 長手 +400／奥行 +106.5 mm\n開図奥行差 −412 mm・適合／開閉未判定'if cvs else'閉図差 長手 +200／奥行 +256.5 mm\n開図奥行差 −262 mm・適合／開閉未判定'))
      c('no-price-visible-when-closed','円'not in q.inner_text()and '資料税抜'not in q.inner_text())
      b=summary.bounding_box();c('summary-touch-min44',b['height']>=44 and b['width']>=44)
      c('closed-no-overflow',overflow())
      delta=height-baseline['layoutMetrics'][sid]['selectedClosedHeight'];r['layoutMetrics'][sid]['closedDelta']=delta
      c('closed-added-height-cap',0<delta<=(112 if a.width==320 else 100))
      cap('closed',summary)
      summary.focus();summary.press('Enter');expect(details).to_have_attribute('open','')
      c('keyboard-enter-open',primary.is_visible()and stocks.is_visible());cap('expanded-primary',q.locator('[data-role="mrs-high-original-scope"]'))
      c('actual-source-axis-exact',q.locator('[data-role="mrs-high-original-scope"]').inner_text()==(f'元の仮予約 W 850 × D 3400 mm\n比較の長手 × 奥行 3400 × 850 mm（原本の軸を90°読み替えた算術のみ、配置回転ではない）。'if cvs else'元の仮予約 W 3800 × D 1000 mm\n比較の長手 × 奥行 3800 × 1000 mm（原本の軸）。'))
      c('closed-envelope-nominal-different',q.locator('[data-role="mrs-high-envelope-boundary"]').inner_text()=='公称D 650／閉図D 743.5 mm（本体600＋背50＋前93.5）。H1900 mm、資料の調整範囲 1895–1910 mm。')
      c('open-schematic-not-clearance',q.locator('[data-role="mrs-high-open-boundary"]').inner_text()==('右扉開図110°：D 1262／横 227 mm。閉図との差ではなく仮枠の奥行差 '+('−412'if cvs else'−262')+' mm。扉軌跡・必要空間・開閉安全は未判定。'))
      run=3400 if cvs else 3800;depth=850 if cvs else 1000
      combos=[('180+120'if cvs else'180+180',3000 if cvs else 3600,4069000 if cvs else 4628000),('060',600,1044000),('120',1200,1755000),('180',1800,2314000)]
      c('exact-four-arithmetic-combinations',q.locator('[data-mrs-high-combination]').evaluate_all('es=>es.map(e=>e.dataset.mrsHighCombination)')==[v[0]for v in combos])
      for ix,(k,w,price)in enumerate(combos):
       art=q.locator('[data-mrs-high-combination="'+k+'"]')
       c('combination-'+k,art.locator('strong').inner_text()==k.replace('+',' + ')+'（寸法加算のみ）'and art.locator('[data-role="mrs-high-combined-width"]').inner_text()==f'幅合計 {w} mm' and art.locator('[data-role="mrs-high-nominal-residual"]').inner_text()==f'公称差 長手 {sign(run-w)}／奥行 {sign(depth-650)} mm' and art.locator('[data-role="mrs-high-closed-residual"]').inner_text()==f'閉図差 長手 {sign(run-w)}／奥行 {sign(depth-743.5)} mm' and art.locator('[data-role="mrs-high-price-sum"]').inner_text()=='資料税抜価格の算術計 '+yn(price))
       if ix==0:c('hypothetical-distance-not-maker',art.locator('[data-role="mrs-high-hypothetical-gap"]').inner_text()==f'仮の間隔 20 mm（メーカー指定ではない）／長手差 {sign(run-w-20)} mm')
       else:c('no-single-cabinet-joint-'+k,art.locator('[data-role="mrs-high-hypothetical-gap"]').count()==0)
      source_rows=[('060','MRS-060FWSR2',600,276,1,6,1044000,12651),('120','MRS-120FWTR2',1200,616,2,12,1755000,12653),('180','MRS-180FWTR2',1800,955,3,18,2314000,12654)]
      c('three-independent-stocks-ordered',stocks.locator('[data-mrs-high-stock]').evaluate_all('es=>es.map(e=>e.dataset.mrsHighStock)')==['060','120','180'])
      for k,sku,w,litre,doors,shelves,price,productid in source_rows:
       art=stocks.locator('[data-mrs-high-stock="'+k+'"]')
       c('stock-'+k,art.locator('strong').inner_text()==sku and art.locator('[data-role="mrs-high-stock-nominal"]').inner_text()==f'公称 {w} × 650 × 1900 mm' and art.locator('[data-role="mrs-high-stock-closed"]').inner_text()==f'閉図 {w} × 743.5 × 1900 mm' and f'資料上 {doors}扉・{shelves}棚・{litre} L'in art.inner_text()and art.locator('[data-role="mrs-high-stock-price"]').inner_text()=='資料税抜 '+yn(price)and art.locator('[data-role="mrs-high-stock-state"]').inner_text()==('未登録・形状検証PASS／外観HOLD'if k=='180'else'資料のみ・未登録'))
       links=art.locator('a');c('source-links-exact-'+k,links.evaluate_all('es=>es.map(e=>e.getAttribute("href"))')==['https://www.galilei.co.jp/products/syosai/?daibunrui_id=2&seihin_id='+str(productid)+'&syobunrui_id=50&tyubunrui_id=5','https://www.galilei.co.jp/Files/siyozu/'+sku+'.pdf'])
       c('source-links-touch-'+k,all(links.nth(i).bounding_box()['height']>=44 and links.nth(i).bounding_box()['width']>=44 for i in range(2)))
      c('distinct-low-model',q.locator('[data-role="mrs-high-low-separate"]').inner_text()=='既存参考登録 MRS-060FWSR2-15（閉参考 602 × 743.5 × 1500 mm）は低型の別SKU。同等・置換未判定。')
      c('caveats-exact',q.locator('[data-role="mrs-high-source-caveats"]').inner_text()=='図面 2025-03-28 R2。180型写真はR2ページに関連付けられたR1名画像で、実機外観は未確証。ケーブル等は閉図外形に含めない。設置・電源・冷却・容量要件は未確認。')
      c('price-not-normal-budget',q.locator('[data-role="mrs-high-price-boundary"]').inner_text()=='資料価格は2026-12-26の税抜表示。見積・送料・設置条件は未確認。現図の数量・費用・設計変更への加算なし。')
      c('expanded-no-overflow',overflow());cap('expanded-stocks',stocks.locator('[data-mrs-high-stock="060"] strong'));cap('expanded-180',stocks.locator('[data-mrs-high-stock="180"] strong'));cap('expanded-price-boundary',q.locator('[data-role="mrs-high-price-boundary"]'))
      summary.scroll_into_view_if_needed();summary.focus();summary.press('Tab');first=stocks.locator('a').first
      c('keyboard-tab-first-source-link',first.evaluate('e=>document.activeElement===e'))
      first.press('Shift+Tab');c('keyboard-back-summary',summary.evaluate('e=>document.activeElement===e'))
      summary.press('Space');expect(details).not_to_have_attribute('open','')
      c('keyboard-space-close',not primary.is_visible()and not stocks.is_visible()and status.is_visible());c('no-authoring-controls',q.locator('button,input,select,form').count()==0)
     else:
      c('baseline-no-mrs-high',q.count()==0);cap('baseline-card',detail)
     check_no_geometry()
     panel=panel_select('cash'if cvs else'checkout');c('other-gap-no-mrs-high',panel.locator('[data-role="mrs-high-reservation-comparison"]').count()==0)
     legacy=panel.locator('[data-role="'+('checkout-reservation-comparison'if cvs else'intrac-nsvd2680-checkout-comparison')+'"]')
     expect(legacy).to_have_attribute('data-state','source-arithmetic-only');c('existing-checkout-independent',legacy.is_visible())
     panel=panel_select(key)
     if a.lane=='B':c('reopen-original-closed',panel.locator('[data-role="mrs-high-details"]').get_attribute('open')is None)
     toggle=btn(f'未配置予約（{gcount}）',panel);toggle.click();c('OFF-no-mrs-high',panel.locator('[data-role="mrs-high-reservation-comparison"]').count()==0)
     after=normal('after');c('ordinary-six-exports-byte-exact',all(before[k].read_bytes()==after[k].read_bytes()for k in before))
     budget1=cost();c('ordinary-quantity-cost-summary-exact',budget1==budget0)
     r['semantic'][sid]={'budget':budget0,'gapCount':len(pr['gaps']),'fixtureCount':len(doc['fixtures']),'zoneCount':len(doc['zones']),'sourceVersion':ver}
     if baseline:
      c('cross-lane-quantity-cost-source',r['semantic'][sid]==baseline['semantic'][sid])
      c('cross-lane-six-export-byte-exact',all(r['downloads'][f'{sid}-{phase}.{k}']==baseline['downloads'][f'{sid}-{phase}.{k}']for phase in ('before','after')for k in exports))
     if sid=='convenience-mrs060-closed-freezer-trial':
      close_drawer();target=doc['fixtures'][0];loc=pg.locator('#floorplan-editor-fixture-'+target['id']);loc.focus();loc.press('Enter');svg=pg.locator('.editor2d-svg');svg.focus();pg.keyboard.press('ArrowRight')
      changed=json.loads(dl('json','ordinary-changed.json').read_text());c('actual-edit-changed-existing-placement',next(v for v in changed['fixtures']if v['id']==target['id'])['x']!=target['x'])
      panel=panel_select(key);q=panel.locator('[data-role="mrs-high-reservation-comparison"]')
      if a.lane=='B':expect(q).to_have_attribute('data-state','hold');c('edited-origin-HOLD-no-source-numbers','原本照合HOLD'in q.inner_text()and q.locator('details').count()==0 and q.locator('[data-mrs-high-stock]').count()==0);cap('edited-HOLD',q)
      else:c('baseline-no-dossier-on-edit',q.count()==0)
      close_drawer();svg.focus();pg.keyboard.press('Control+z');rest=json.loads(dl('json','ordinary-restored.json').read_text());c('undo-exact-except-updatedAt',{k:v for k,v in rest.items()if k!='updatedAt'}=={k:v for k,v in doc.items()if k!='updatedAt'})
      panel=panel_select(key);q=panel.locator('[data-role="mrs-high-reservation-comparison"]')
      if a.lane=='B':expect(q).to_have_attribute('data-state','source-arithmetic-only');c('source-reference-restored-after-Undo',q.locator('[data-role="mrs-high-details"]').get_attribute('open')is None);cap('restored',q)
     c('no-automatic-sidecar-wall-work-after',pg.locator('.drw-workspace,[data-role="tenant-wall-work-reference-disclosure"],[data-role="tenant-wall-work-reference-download"]').count()==0)
     c('no-WebGL',pg.locator('canvas[aria-label="店舗3Dプレビュー"]').count()==0)
     if a.controls and sid==selection[-1]:
      for ctl,otherkey,role in [('ramen-quick','noodle','noodle-planning-comparison'),('ramen-quick','hood','spf120-planning-dossier'),('bakery','counter','checkout-long-run-comparison'),('apparel-cutaway-checkout','cash','apparel-lg90-checkout-comparison')]:
       load_sample(ctl);panel=panel_select(otherkey,expected_gaps=len(manifest[ctl]['gaps']))
       c('legacy-control-no-mrs-'+ctl+'-'+otherkey,panel.locator('[data-role="mrs-high-reservation-comparison"]').count()==0)
       other=panel.locator('[data-role="'+role+'"]');expect(other).to_be_visible();c('legacy-control-'+ctl+'-'+otherkey,other.is_visible());cap('control-'+ctl+'-'+otherkey,other.locator('strong').first)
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
