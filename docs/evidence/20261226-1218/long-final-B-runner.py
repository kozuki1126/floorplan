"""Strict long checkout source-only comparison A0/B/A1. 11 exact originals, optional representative pair and legacy control probes. No product admission, fit, placement, actual joint, quantity or purchase."""
import argparse,hashlib,json,re,functools,http.server,socketserver,threading,sys,csv,io,struct
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
CASES=json.loads("{\"ramen-quick\":[21,0,5,5,1,\"assets/samples/business-samples-linked.json\",\"f02cc25d04545c9cd7658cc85e218a54cafd0b057c008221e79a7c17e6c3ce15\",\"manifest-v1-fnv32-e07a92d1-6258\",\"ramen-3300\",3],\"bakery\":[8,0,8,4,2,\"assets/samples/business-samples-linked.json\",\"f02cc25d04545c9cd7658cc85e218a54cafd0b057c008221e79a7c17e6c3ce15\",\"manifest-v1-fnv32-28bd9cd3-3935\",\"bakery-3500\",6],\"bakery-nkb120-display-trial\":[11,2,8,4,2,\"assets/samples/bakery-nkb120-display-trial.json\",\"a563d11608beab1014868fd20e0e4426bb3851146f29c9ce3f4569289d44ec2b\",\"manifest-v1-fnv32-08f85599-6026\",\"bakery-3500\",6],\"ramen-vtb20-estimated-ticket-trial\":[25,3,5,5,1,\"assets/samples/ramen-vtb20-estimated-ticket-trial.json\",\"be7a66b74c9c3d643e42af173a5da4ee0c03b6975187f084b800985f9c95adbb\",\"manifest-v1-fnv32-d92f4d38-10800\",\"ramen-3300\",3],\"bakery-workline-width-variants\":[10,0,8,4,3,\"assets/samples/bakery-workline-width-variants.json\",\"8339055906a3c5d183a9b6918c76276e314613d0b9685c64c87cdf13b46c16c2\",\"manifest-v1-fnv32-5ae6e35a-4709\",\"bakery-3500\",6],\"ramen-fryer-extension\":[22,0,5,5,1,\"assets/samples/ramen-fryer-extension.json\",\"e9d07b2aa0a6d23de359ab67a8bca2e8844828ccf38f8e41b0742f7335020c74\",\"manifest-v1-fnv32-67a38de0-6947\",\"ramen-3300\",3],\"ramen-bs096-width-trial\":[23,1,5,5,1,\"assets/samples/ramen-bs096-width-trial.json\",\"5e709f996033a1399940d5b1e963b6f42584ba9d86cdf5202cb6157ad4fe0c44\",\"manifest-v1-fnv32-13877d85-7893\",\"ramen-3300\",3],\"bakery-tre-nb-width-trial\":[9,1,8,4,2,\"assets/samples/bakery-tre-nb-width-trial.json\",\"5946b4bf0d32a7b909760b4e9057f0a3a1619ab920f70aa17bf28fd0b9b7816c\",\"manifest-v1-fnv32-374b4e90-4992\",\"bakery-3500\",6],\"ramen-hr120bt-cold-access-trial\":[22,1,5,5,1,\"assets/samples/ramen-hr120bt-cold-access-trial.json\",\"50babc7971c3399dac3c78ce9c612c45aea0a0bdb519187e8614d96c832ab552\",\"manifest-v1-fnv32-c1fb556d-7864\",\"ramen-3300\",3],\"ramen-mrycl06-fixed-trial\":[23,1,5,5,1,\"assets/samples/ramen-mrycl06-fixed-trial.json\",\"d4839228140dd3e3535e35037ba7ad128728ca826e8cdcf0edd85e5daf569562\",\"manifest-v1-fnv32-9cbbdac5-8532\",\"ramen-3300\",3],\"ramen-mihl10-reference-trial\":[24,2,5,5,1,\"assets/samples/ramen-mihl10-reference-trial.json\",\"d46538b9dbc1096f0a43d951ffb99d2293d84004e6ca63ceb7f3354eed5b0207\",\"manifest-v1-fnv32-f38ee6fe-9520\",\"ramen-3300\",3]}")
BASE_BUILD='6710a536807361dae883df4619dbd17993fe3ee1d16affdfe7077a97e0285c12'
CANDIDATE_BUILD='34130f70bd1c21cc09fde7dae9a81c44bd6df760f40c0129722902b5128cbed7'
COMMON_SOURCE_SHA='c1acc6142a804de41a5979e60435a1b49ea46757d987c7b454f4c5b5334ba603'
BROWSER_SHA='78af8b346e62fd075f14f898754c867a217302095cac0efb5560f9307aff3121'
PINS=json.loads("{\"src/App.tsx\":[\"d7f392f9f81a6b0075371c3798ecc575ee44e661\",\"a6d12e93439bd9d88331e19acc87b0dd453f8ef5\"],\"src/components/CheckoutLongRunComparisonPanel.test.tsx\":[null,\"f0cd53a22bf6be2e83f03adbb798f697f1f5f5fa\"],\"src/components/CheckoutLongRunComparisonPanel.tsx\":[null,\"5af603346d1b6869f98a6625ca779ad665bb716f\"],\"src/components/DimensionReferenceWorkspace.tsx\":[\"daed4858ae658b53ce462f429b76cba81c487c6c\",\"6ec4f0cead5ce16f471246052190e0414ce1716f\"],\"src/components/Inspector.tsx\":[\"a9bcedcfa82c0edbb9e494d1cdd66b1c84af2a2f\",\"d025c412c12f8d1ca7f90bf4fb3450d0c89b5132\"],\"src/components/IntracNsvd2680CheckoutComparison.test.tsx\":[null,\"55e80104ebadff4f53bf4653ee73245e73b3f4b7\"],\"src/components/IntracNsvd2680CheckoutComparison.tsx\":[null,\"7337c18bfa52837f36baaa2e9c1ec7a73f51a7a3\"],\"src/components/PlanningReservationReference.tsx\":[\"3de1bfd6784c9a3a5ae0c5adf914d0086024846f\",\"4b8a88d31bd05693956af4caa1f4d10cd148df3b\"],\"src/components/TenantFrontageConceptPreview.tsx\":[\"49055fbe082e50bd293f22bb5634fbff4925368e\",\"8389148e5df139853df2fa251a9d2b7705e4a181\"],\"src/components/TenantFrontageReference.tsx\":[\"d25471d242e16f20074d03439dab34b834bb4568\",\"faecaa8d2f6ed3412e6750484b1b0f3a58416577\"],\"src/components/TenantWallWorkReferenceDownload.test.tsx\":[null,\"471d9645dd679aa23857023568beb20566e290cb\"],\"src/components/TenantWallWorkReferenceDownload.tsx\":[null,\"ba567993f6069eede1c4e16d3bff9e81aaa10749\"],\"src/lib/checkoutLongRunComparison.test.ts\":[null,\"830e5e04909cdf9047da901e983d3208d4f64446\"],\"src/lib/checkoutLongRunComparison.ts\":[null,\"1d3f753c279b62bec476763e55fc41749c5b5ad6\"],\"src/lib/intracNsvd2680CheckoutComparison.ts\":[null,\"f5374605c42beca57515674dfba897a1eb872d18\"],\"src/lib/tenantConstraintAuditV1.ts\":[\"fe7f6d579692aed75abeeee97f08ca8c782b657c\",\"3c48452cc855bf52f78d0b219bd2eda1284e1277\"],\"src/lib/tenantWallWorkAuditV1.test.ts\":[null,\"f40b5736d96f6a834a95943ec40fd5930a291498\"],\"src/lib/tenantWallWorkFixedReferenceSvg.test.ts\":[null,\"af87bc9fe5a15244422b428177b0f700f882781c\"],\"src/lib/tenantWallWorkFixedReferenceSvg.ts\":[null,\"7c2c14f3997e3a76f49f2f51315c225e77f5ae2c\"],\"src/lib/tenantWallWorkReferenceDimensions.test.ts\":[null,\"22b9ad57a0267bc950530204fef0a56b5d608fea\"],\"src/lib/tenantWallWorkReferenceDimensions.ts\":[null,\"42dd93fdb01dea57ccac674dfec54f1415ae531e\"]}")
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
 return len(inv)==(1258 if a.lane=='B' else 1244) and all(inv.get(f)==hs[1 if a.lane=='B' else 0]for f,hs in PINS.items()) and hashlib.sha256(json.dumps({k:v for k,v in inv.items()if k not in PINS},sort_keys=True,separators=(',',':')).encode()).hexdigest()==COMMON_SOURCE_SHA
assert pinned()
for n,m,g,z,rr,p,hash_,ver,scope,rectcount in CASES.values():assert sha(D/p)==hash_
assert sha(D/'evidence/round14/fixtures/round14-34-zone.floorplan.json')=='b796077186cca606d0d5968a6f182a9abbb0ca2370c0b877777193a28748d501'
source_paths=re.findall(r"from '../../(assets/samples/[^']+)\?raw'",(D/'src/lib/businessSampleLibrary.ts').read_text());manifest={}
for p in source_paths:
 v=json.loads((D/p).read_text())
 for s in v.get('scenes',[v]):assert s['id']not in manifest;manifest[s['id']]=s
EXPECTED_MENU=['cafe-compact','ramen-quick','bakery','convenience','apparel','mini-super','cafe-espresso','bakery-workline-width-variants','bakery-equipment-line','bakery-mixer-line','ramen-fryer-extension','apparel-smalltop-checkout','ramen-bs096-width-trial','convenience-open-chilled-trial','convenience-board-gondola-trial','bakery-tre-nb-width-trial','ramen-hr120bt-cold-access-trial','ramen-mrycl06-fixed-trial','bakery-mbk4-stand-trial','ramen-mihl10-reference-trial','convenience-mrs060-closed-freezer-trial','mini-super-mpr3-receiving-trial','ramen-vtb20-estimated-ticket-trial','bakery-nkb120-display-trial','apparel-cutaway-checkout','mini-super-rcs612n-bagging-trial','mini-super-sar-es90fu-island-trial']
assert set(manifest)==set(EXPECTED_MENU) and len(manifest)==27
selection=list(CASES)if a.case=='all'else['ramen-quick','bakery']if a.case=='representative'else[a.case]
for sid,(n,m,gcount,zcount,rcount,p,hash_,ver,scope,rectcount)in CASES.items():
 s=manifest[sid];g=next(g for g in s['gaps']if g['key']=='counter');ramen=scope=='ramen-3300'
 assert (len(s['fixtures']),len(s['gaps']),len(s['zones']),len(s['routes']),len(s.get('planningMemos',[])),sum('requiredRectMm'in g for g in s['gaps']))==(n,gcount,zcount,rcount,m,rectcount)
 assert s['footprintMm']==([7000,11000]if ramen else[8000,12000])and s['ceilingHeightMm']==(2700 if ramen else 2800)
 assert g['backlogIds']==(['BL-005','BL-006']if ramen else['BL-005']) and g['placementState']=='unplaced'and g['requiredRectMm']==([300,3000,3300,600]if ramen else[350,5200,3500,650])and 'candidateReference'not in g
assert not O.exists();O.mkdir(parents=True)
r={'scope':'public 2D source-only long checkout comparison in final wall/title + BL029 combined stage; 11 original source pins; scope is selected cases only; no physical fit/placement/cost/quantity mutation','commonSourceSha':COMMON_SOURCE_SHA,'browserSha':BROWSER_SHA,'lane':a.lane,'build':a.expected_build_sha,'width':a.width,'cases':selection,'controlProbes':a.controls,'clock':'2026-12-25T13:35:00.000Z','checks':{},'screens':{},'downloads':{},'semantic':{},'layoutMetrics':{},'captureProof':{},'errors':{}}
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
    n,m,gcount,zcount,rcount,_,_,ver,scope,rectcount=CASES[sid];source=manifest[sid];ramen=scope=='ramen-3300';rect=[300,3000,3300,600]if ramen else[350,5200,3500,650]
    C=B.new_context(viewport={'width':a.width,'height':900 if a.width==1440 else 844 if a.width==390 else 680},device_scale_factor=1,accept_downloads=True,has_touch=a.width!=1440,reduced_motion='reduce')
    C.route('**/*',lambda z:z.continue_()if z.request.url.startswith(origin+'/')or z.request.url.startswith(('blob:','data:'))else z.abort())
    pg=C.new_page();pg.clock.set_fixed_time(r['clock']);pg.set_default_timeout(25000);pg.on('pageerror',lambda e:r['errors'].update({sid+':pageerror':str(e)}))
    def c(k,v):ck(sid+':'+k,v)
    def btn(t,scope=None):return(pg if scope is None else scope).get_by_role('button',name=t,exact=True)
    def capture_state():
     return pg.evaluate("""()=>{const box=(e)=>{if(!e)return null;const b=e.getBoundingClientRect(),s=getComputedStyle(e);return {shown:!!(b.width&&b.height&&s.display!=='none'&&s.visibility!=='hidden'),rect:[b.x,b.y,b.width,b.height],scrollTop:e.scrollTop,scrollLeft:e.scrollLeft}};const rp=document.querySelector('.right-panel'),lp=document.querySelector('.left-panel'),sel=document.querySelector('[data-role="planning-reservation-select"]'),f=document.activeElement;return {viewport:[innerWidth,innerHeight],visual:visualViewport?[visualViewport.width,visualViewport.height,visualViewport.scale]:null,root:[document.documentElement.clientWidth,document.documentElement.clientHeight],mobile:matchMedia('(max-width:1024px)').matches,right:box(rp),left:box(lp),rightCount:document.querySelectorAll('.right-panel').length,selected:sel?.value??null,selectedTab:rp?.querySelector('[role="tab"][aria-selected="true"]')?.textContent??null,actualOpen:document.querySelector('[data-role="checkout-long-run-details"]')?.open??null,syntheticOpen:document.querySelector('[data-role="long-checkout-alternatives"]')?.open??null,active:[f?.tagName??null,f?.id??null,f?.getAttribute('role')??null,f?.getAttribute('data-role')??null]}}""")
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
      c('no-initial-selection',sel.input_value()=='' and panel.locator('[data-role="checkout-long-run-comparison"]').count()==0)
     if key is not None:sel.select_option(key);expect(sel).to_have_value(key)
     return panel
    def overflow():
     v=pg.evaluate("()=>({w:innerWidth,d:document.documentElement.scrollWidth,p:document.querySelector('.right-panel').clientWidth,ps:document.querySelector('.right-panel').scrollWidth})")
     return v['d']<=v['w']+1 and v['ps']<=v['p']+1
    def check_no_geometry():
     close_drawer();svg=pg.locator('.editor2d-svg');ov=svg.locator('[data-role="planning-reservation-overlay"]');expect(ov).to_have_count(1)
     c('original-counter-rect-no-new-fit',ov.locator('[data-gap-key="counter"]').count()==1 and ov.locator('[data-gap-key="counter"]').get_attribute('data-rect-mm')==','.join(map(str,rect)) and ov.locator('[data-role="planning-reservation-outline"]').count()==rectcount and ov.locator('[data-fit-extent]').count()==0)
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
     before=normal('before');doc=json.loads(before['json'].read_text());pr=doc['project']['planningReference'];g=next(q for q in pr['gaps']if q['key']=='counter')
     c('exact-source-identity-counts',doc['project']['id']=='business-sample-'+sid and len(doc['fixtures'])==n and len(doc['zones'])==zcount and len(pr['gaps'])==gcount and len(pr.get('planningMemos',[]))==m and pr['origin']['sourceVersion']==ver and pr['origin']['sourceLevelId']=='level_ground')
     c('wall-work-reference-not-applicable-before',pg.locator('[data-role="tenant-wall-work-reference-disclosure"], [data-role="tenant-wall-work-reference-download"]').count()==0)
     expected=[]
     for x in source['gaps']:
      y={k:x[k]for k in ('key','label','priority','reason')};y['backlogIds']=x.get('backlogIds',[]);y['state']='unplaced-reference'
      for k in ('sizeBasis','candidateReference'):
       if k in x:y[k]=x[k]
      if 'requiredRectMm'in x:y['rectMm']=x['requiredRectMm']
      expected.append(y)
     c('all-original-gap-records-exact',pr['gaps']==expected and g['backlogIds']==(['BL-005','BL-006']if ramen else['BL-005'])and g['rectMm']==rect and g['state']=='unplaced-reference' and 'candidateReference'not in g)
     c('CSV-quantity-exact',all(len(list(csv.DictReader(io.StringIO(before[x].read_text(encoding='utf-8-sig')))))==n for x in ('fixtures.csv','specifications.csv')))
     budget0=cost();panel=panel_select('counter',first=True);detail=panel.locator('[data-role="planning-reservation-detail"]')
     c('original-frame-label',detail.locator('[data-role="planning-reservation-frame"]').inner_text()==f'元仮枠 W {rect[2]} × D {rect[3]} mm（参考）' and ('P0　提供カウンター・未配置'if ramen else'P0　販売カウンター・未配置')in detail.inner_text())
     c('no-unrelated-checkout-comparison-on-long-gap',no_long_other_controls(panel))
     q=panel.locator('[data-role="checkout-long-run-comparison"]');height=detail.bounding_box()['height'];r['layoutMetrics'][sid]={'selectedClosedHeight':height}
     if a.lane=='B':
      expect(q).to_have_attribute('data-state','source-arithmetic-only')
      details=q.locator('details[data-role="checkout-long-run-details"]');summary=details.locator(':scope > summary')
      alternate=q.locator('details[data-role="long-checkout-alternatives"]');alt_summary=alternate.locator(':scope > summary')
      primary=q.locator('[data-role="long-checkout-primary-arithmetic"]');stocks=q.locator('[data-role="long-checkout-primary-stock"]')
      c('default-closed-compact',details.get_attribute('open')is None and summary.inner_text()=='長尺カウンター比較（参考）' and q.locator('[data-role="checkout-long-run-status"]').inner_text()=='寸法比較のみ・連結／適合未判定')
      c('summary-target44',summary.bounding_box()['height']>=44 and summary.bounding_box()['width']>=44)
      c('closed-no-stock-price-or-arithmetic-visible',not primary.is_visible()and not stocks.is_visible()and not alt_summary.is_visible())
      c('closed-no-horizontal-overflow',overflow())
      r['layoutMetrics'][sid]['closedIncreasePx']=height-baseline['layoutMetrics'][sid]['selectedClosedHeight']
      c('closed-height-delta-at-most100',0<=r['layoutMetrics'][sid]['closedIncreasePx']<=100)
      cap('closed-viewport');cap('closed-card',summary)
      if a.width==1440:summary.focus();summary.press('Enter')
      else:summary.tap()
      expect(details).to_have_attribute('open','')
      c('actual-open-alternatives-closed',primary.is_visible()and stocks.is_visible() and alternate.get_attribute('open')is None and not q.locator('[data-role="long-checkout-alternative-stock"]').is_visible())
      c('original-frame-vs-source',all(t in q.locator('[data-role="long-checkout-original-scope"]').inner_text()for t in [f'元の仮予約 W {rect[2]} × D {rect[3]} mm','差は仮予約−製品公称','連結・端部・作業空間は未確認']))
      c('joint-source-boundary',all(t in q.locator('[data-role="long-checkout-joint-boundary"]').inner_text()for t in ['メーカー指定ではありません','0の差も設置可能を意味しません']))
      combos=[('ABC',3300,1100,2,245000),('AB',2400,1100,1,173000),('ABB',3600,1100,2,253000),('BBC',3300,900,2,232000),('AAC',3300,1100,2,258000),('ABD',3000,1100,2,240200),('ECF',3300,1100,2,272200)]
      def combo(ident,w,h,j,price):
       row=q.locator('[data-long-checkout-combination="'+ident+'"]')
       c('combo-'+ident+'-source-arithmetic',row.locator('strong').inner_text()==' + '.join(ident)+'（寸法加算のみ）' and row.locator('[data-role="long-checkout-combined-nominal"]').inner_text()==f'公称合計W {w}／最大D 600 mm' and f'最大公称H {h} mm（連続天板高ではない）'in row.inner_text()and row.locator('[data-role="long-checkout-zero-joint"]').inner_text()==f'継ぎ目0の差 W {sign(rect[2]-w)}／D {sign(rect[3]-600)} mm'and row.locator('[data-role="long-checkout-hypothetical-joint"]').inner_text()==f'仮の継ぎ目 10 mm × {j}（計{j*10} mm）／想定W {w+j*10} mm・幅差 {sign(rect[2]-w-j*10)} mm'and row.locator('[data-role="long-checkout-price-sum"]').inner_text()=='資料税抜価格の算術計 '+yn(price))
      combo(*combos[0])
      stockfacts=[('A','61-830-18-1','1200 × 600 × 1100 mm','作業天板H 900 mm／客側小天板D 200 mm','既存参考登録／登録参考・外観制約あり',93000),('B','61-838-6-1','1200 × 600 × 900 mm','参考モデルH 910 mm（公称差 +10 mm、実調整ではない）','既存参考登録／外観HOLD',80000),('C','61-838-5-1','900 × 600 × 900 mm','作業天板H 900 mm','未登録の独立候補／外観HOLD',72000),('D','61-830-26-2','600 × 600 × 900 mm','作業天板H 900 mm','未登録の独立候補／外観HOLD',67200),('E','61-838-12-1','1800 × 600 × 1100 mm','作業天板H 未確認／客側小天板D 200 mm','未登録／資料のみ',133000),('F','61-830-26-11','600 × 600 × 900 mm','作業天板H 900 mm','未登録／資料のみ',67200)]
      def stock(letter,sku,nominal,height,state,price):
       card=q.locator('[data-long-checkout-stock="'+letter+'"]');link=card.get_by_role('link',name='製品資料 '+sku,exact=True)
       c('stock-'+letter+'-source-facts',sku in card.locator('strong').inner_text()and card.locator('[data-role="long-checkout-nominal"]').inner_text()=='公称 '+nominal and height in card.locator('[data-role="long-checkout-heights"]').inner_text()and card.locator('[data-role="long-checkout-source-state"]').inner_text()==state and card.locator('[data-role="long-checkout-source-price"]').inner_text()=='資料税抜 '+yn(price))
       c('stock-'+letter+'-source-link44',link.get_attribute('href')=='https://www.store-express.com/shop/g/g'+sku+'/'and link.bounding_box()['height']>=44)
      c('exact-primary-three',stocks.locator('[data-long-checkout-stock]').evaluate_all('es=>es.map(e=>e.dataset.longCheckoutStock)')==['A','B','C'])
      for f in stockfacts[:3]:stock(*f)
      c('source-price-boundary',all(t in q.locator('[data-role="long-checkout-price-boundary"]').inner_text()for t in ['2026-12-26','税抜表示','現図の数量・費用・設計変更への加算なし']))
      c('expanded-no-overflow',overflow());cap('actual-primary-top',summary)
      summary.focus();summary.press('Tab');firstlink=stocks.locator('[data-long-checkout-stock="A"]').get_by_role('link',name='製品資料 61-830-18-1',exact=True)
      c('keyboard-first-source-link',firstlink.evaluate('(e)=>document.activeElement===e'));firstlink.press('Shift+Tab');c('keyboard-return-summary',summary.evaluate('(e)=>document.activeElement===e'))
      cap('actual-primary-tail',stocks.locator('[data-long-checkout-stock="C"]').locator('strong'))
      alt_summary.scroll_into_view_if_needed();c('alternative-summary44',alt_summary.bounding_box()['height']>=44 and alt_summary.bounding_box()['width']>=44)
      alt_summary.focus();alt_summary.press('Space');expect(alternate).to_have_attribute('open','')
      c('exact-alternative-order',alternate.locator('[data-long-checkout-combination]').evaluate_all('es=>es.map(e=>e.dataset.longCheckoutCombination)')==['AB','ABB','BBC','AAC','ABD','ECF'])
      for f in combos[1:]:combo(*f)
      c('all-flat-not-equivalent','小天板なし・同等未判定'in q.locator('[data-long-checkout-combination="BBC"]').inner_text())
      for f in stockfacts[3:]:stock(*f)
      c('alternative-exact-three',alternate.locator('[data-long-checkout-stock]').evaluate_all('es=>es.map(e=>e.dataset.longCheckoutStock)')==['D','E','F'])
      c('alternative-no-overflow',overflow());cap('alternative-top',alt_summary);cap('alternative-tail',alternate.locator('[data-long-checkout-stock="F"]').locator('strong'))
      alt_summary.scroll_into_view_if_needed();alt_summary.press('Enter');expect(alternate).not_to_have_attribute('open','')
      summary.scroll_into_view_if_needed();summary.focus();summary.press('Space');expect(details).not_to_have_attribute('open','')
      c('keyboard-close-both',not primary.is_visible()and not stocks.is_visible());c('no-authoring-controls',q.locator('button,input,select,form').count()==0)
     else:
      c('baseline-no-long-checkout',q.count()==0);cap('baseline-card',detail)
     check_no_geometry()
     if ramen:
      panel=panel_select('noodle');c('noodle-independent',panel.locator('[data-role="checkout-long-run-comparison"]').count()==0 and panel.locator('[data-role="noodle-planning-comparison"]').get_attribute('data-state')=='source-comparison-only')
      panel=panel_select('hood');c('SPF-independent',panel.locator('[data-role="checkout-long-run-comparison"]').count()==0 and panel.locator('[data-role="spf120-planning-dossier"]').get_attribute('data-state')=='source-reference-only')
     else:
      panel=panel_select('oven');c('bakery-other-gap-no-long',panel.locator('[data-role="checkout-long-run-comparison"]').count()==0)
     panel=panel_select('counter');toggle=btn(f'未配置予約（{gcount}）',panel);toggle.click();c('OFF-no-long',panel.locator('[data-role="checkout-long-run-comparison"]').count()==0)
     after=normal('after');c('ordinary-six-exports-byte-exact',all(before[k].read_bytes()==after[k].read_bytes()for k in before))
     budget1=cost();c('ordinary-quantity-cost-summary-exact',budget1==budget0)
     r['semantic'][sid]={'budget':budget0,'gapCount':len(pr['gaps']),'fixtureCount':len(doc['fixtures']),'zoneCount':len(doc['zones']),'sourceVersion':ver}
     if baseline:
      c('cross-lane-quantity-cost-source',r['semantic'][sid]==baseline['semantic'][sid])
      c('cross-lane-six-export-byte-exact',all(r['downloads'][f'{sid}-{phase}.{k}']==baseline['downloads'][f'{sid}-{phase}.{k}']for phase in ('before','after')for k in exports))
     if sid=='ramen-fryer-extension':
      close_drawer();target=doc['fixtures'][0];loc=pg.locator('#floorplan-editor-fixture-'+target['id']);loc.focus();loc.press('Enter');svg=pg.locator('.editor2d-svg');svg.focus();pg.keyboard.press('ArrowRight')
      changed=json.loads(dl('json','ordinary-changed.json').read_text());c('actual-edit-changed-existing-placement',next(v for v in changed['fixtures']if v['id']==target['id'])['x']!=target['x'])
      panel=panel_select('counter');q=panel.locator('[data-role="checkout-long-run-comparison"]')
      if a.lane=='B':expect(q).to_have_attribute('data-state','hold');c('edited-origin-HOLD-no-source-numbers','原本照合HOLD'in q.inner_text()and q.locator('details').count()==0 and q.locator('[data-long-checkout-stock]').count()==0);cap('edited-HOLD',q)
      else:c('baseline-no-dossier-on-edit',q.count()==0)
      close_drawer();svg.focus();pg.keyboard.press('Control+z');rest=json.loads(dl('json','ordinary-restored.json').read_text());c('undo-exact-except-updatedAt',{k:v for k,v in rest.items()if k!='updatedAt'}=={k:v for k,v in doc.items()if k!='updatedAt'})
      panel=panel_select('counter');q=panel.locator('[data-role="checkout-long-run-comparison"]')
      if a.lane=='B':expect(q).to_have_attribute('data-state','source-arithmetic-only');c('source-reference-restored-after-Undo',q.locator('[data-role="checkout-long-run-details"]').get_attribute('open')is None);cap('restored',q)
     c('wall-work-reference-not-applicable-after',pg.locator('[data-role="tenant-wall-work-reference-disclosure"], [data-role="tenant-wall-work-reference-download"]').count()==0)
     c('no-WebGL',pg.locator('canvas[aria-label="店舗3Dプレビュー"]').count()==0)
     if a.controls and sid==selection[-1]:
      # Additional control scopes are public visibility probes, not six-export QA for those scenes.
      for ctl,key,role in [('convenience','cash','checkout-reservation-comparison'),('bakery-mixer-line','counter','bakery-narrow-checkout-comparison'),('apparel-cutaway-checkout','cash','apparel-lg90-checkout-comparison'),('mini-super','checkout','intrac-nsvd2680-checkout-comparison')]:
       load_sample(ctl);panel=panel_select(key,expected_gaps=len(manifest[ctl]['gaps']))
       c('legacy-control-no-long-'+ctl,panel.locator('[data-role="checkout-long-run-comparison"]').count()==0)
       q=panel.locator('[data-role="'+role+'"]')
       if ctl=='mini-super'and a.lane!='B':c('BL029-baseline-not-yet-present',q.count()==0)
       else:expect(q).to_have_attribute('data-state','source-arithmetic-only');c('legacy-control-'+ctl,q.is_visible());cap('control-'+ctl,q.locator('strong').first)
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
