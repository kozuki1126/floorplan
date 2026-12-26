"""Strict MBCO 4E/5E source-only comparison A0/B/A1. Seven exact oven originals + three assembly/four proofer negatives, optional representative pair and legacy control probes. No product admission, fit, placement, actual joint, quantity or purchase."""
import argparse,hashlib,json,re,functools,http.server,socketserver,threading,sys,csv,io,struct
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
CASES=json.loads("{\"bakery\":[8,0,8,4,2,\"assets/samples/business-samples-linked.json\",\"f02cc25d04545c9cd7658cc85e218a54cafd0b057c008221e79a7c17e6c3ce15\",\"manifest-v1-fnv32-28bd9cd3-3935\",\"proofer\",6],\"bakery-workline-width-variants\":[10,0,8,4,3,\"assets/samples/bakery-workline-width-variants.json\",\"8339055906a3c5d183a9b6918c76276e314613d0b9685c64c87cdf13b46c16c2\",\"manifest-v1-fnv32-5ae6e35a-4709\",\"proofer\",6],\"bakery-tre-nb-width-trial\":[9,1,8,4,2,\"assets/samples/bakery-tre-nb-width-trial.json\",\"5946b4bf0d32a7b909760b4e9057f0a3a1619ab920f70aa17bf28fd0b9b7816c\",\"manifest-v1-fnv32-374b4e90-4992\",\"proofer\",6],\"bakery-nkb120-display-trial\":[11,2,8,4,2,\"assets/samples/bakery-nkb120-display-trial.json\",\"a563d11608beab1014868fd20e0e4426bb3851146f29c9ce3f4569289d44ec2b\",\"manifest-v1-fnv32-08f85599-6026\",\"proofer\",6],\"bakery-equipment-line\":[13,0,8,4,3,\"assets/samples/bakery-equipment-line.json\",\"975d1f3fc5a4d40fdf2a069175104327ec464bc45a27fb249c7503a102716ad4\",\"manifest-v1-fnv32-fc568d88-5606\",\"assembly\",5],\"bakery-mixer-line\":[14,0,7,4,3,\"assets/samples/bakery-mixer-line.json\",\"14ba2b9a652e126b7b54cb3486fbebb57ee830a2ada9fdde63b7e2000e327871\",\"manifest-v1-fnv32-742880af-5929\",\"assembly\",4],\"bakery-mbk4-stand-trial\":[15,0,7,4,3,\"assets/samples/bakery-mbk4-stand-trial.json\",\"d03c24aa4817901d81628bf4292aa880eff11207a9f4a77ebd03290aaccce26f\",\"manifest-v1-fnv32-7e559eb5-6608\",\"assembly\",4]}")
BASE_BUILD='4e66e054a5be7a6000fb9f89d8431a134a4676ff2e04924bedf41470e047841d'
CANDIDATE_BUILD='40fce80a3a5c326de1dacd22ad89be2ba29052b0211189ea4228498845be9195'
COMMON_SOURCE_SHA='4d1751645288bed46de2d3cd61eabc68b47af35972c43a07cf452367d9447de2'
BROWSER_SHA='78af8b346e62fd075f14f898754c867a217302095cac0efb5560f9307aff3121'
PINS=json.loads("{\"src/components/Mbco4ePlanningDossier.tsx\":[\"c10f7a215d7100915ff75f7266920f24e89a7537\",\"94d7a6ff20a31a62b97b1e383a84cbaff1e88988\"],\"src/components/MbcoCatalogComparison.test.tsx\":[null,\"179726850fe2b0a70d8118ac3ff01967ce05a083\"],\"src/components/MbcoCatalogComparison.tsx\":[null,\"cf2b1872f8aff92649559ee997943a568b4d4404\"],\"src/components/NkbWidthReservationComparisonPanel.test.tsx\":[null,\"a53d8247b3bd6f7e34195dda7cbbe0178c29b7fb\"],\"src/components/NkbWidthReservationComparisonPanel.tsx\":[null,\"30f7238c17f269674b8e4810649f546bc997668b\"],\"src/components/PlanningReservationReference.tsx\":[\"cda680b5f5a68eb406c74b91ce3ba1866ad466fb\",\"b65a6144fb27c5b203a84c7dde82a683f4fbf854\"]}")
P=argparse.ArgumentParser();P.add_argument('--lane',choices=['A0','B','A1'],required=True);P.add_argument('--source-root',type=Path,required=True);P.add_argument('--dist',type=Path,required=True);P.add_argument('--expected-build-sha',required=True);P.add_argument('--baseline-receipt',type=Path);P.add_argument('--baseline-receipt-sha');P.add_argument('--width',type=int,choices=[320,390,1440],required=True);P.add_argument('--case',choices=['all','representative',*CASES],default='representative');P.add_argument('--controls',action='store_true',help='additional public negative/legacy control probes; not full output proof for extra samples');P.add_argument('--out',type=Path,required=True);P.add_argument('--chrome',default='/workspace/scratch/ccdb7c42ce26/restore-browser/chromium/chromium');a=P.parse_args()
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
 return len(inv)==(1284 if a.lane=='B' else 1280) and all(inv.get(f)==hs[1 if a.lane=='B' else 0]for f,hs in PINS.items()) and hashlib.sha256(json.dumps({k:v for k,v in inv.items()if k not in PINS},sort_keys=True,separators=(',',':')).encode()).hexdigest()==COMMON_SOURCE_SHA
assert pinned()
for n,m,g,z,rr,p,hash_,ver,scope,rectcount in CASES.values():assert sha(D/p)==hash_
assert sha(D/'evidence/round14/fixtures/round14-34-zone.floorplan.json')=='b796077186cca606d0d5968a6f182a9abbb0ca2370c0b877777193a28748d501'
source_paths=re.findall(r"from '../../(assets/samples/[^']+)\?raw'",(D/'src/lib/businessSampleLibrary.ts').read_text());manifest={}
for p in source_paths:
 v=json.loads((D/p).read_text())
 for s in v.get('scenes',[v]):assert s['id']not in manifest;manifest[s['id']]=s
EXPECTED_MENU=['cafe-compact','ramen-quick','bakery','convenience','apparel','mini-super','cafe-espresso','bakery-workline-width-variants','bakery-equipment-line','bakery-mixer-line','ramen-fryer-extension','apparel-smalltop-checkout','ramen-bs096-width-trial','convenience-open-chilled-trial','convenience-board-gondola-trial','bakery-tre-nb-width-trial','ramen-hr120bt-cold-access-trial','ramen-mrycl06-fixed-trial','bakery-mbk4-stand-trial','ramen-mihl10-reference-trial','convenience-mrs060-closed-freezer-trial','mini-super-mpr3-receiving-trial','ramen-vtb20-estimated-ticket-trial','bakery-nkb120-display-trial','apparel-cutaway-checkout','mini-super-rcs612n-bagging-trial','mini-super-sar-es90fu-island-trial']
assert set(manifest)==set(EXPECTED_MENU) and len(manifest)==27
selection=list(CASES)if a.case=='all'else['bakery','bakery-mixer-line']if a.case=='representative'else[a.case]
for sid,(n,m,gcount,zcount,rcount,p,hash_,ver,scope,rectcount)in CASES.items():
 s=manifest[sid];g=next(g for g in s['gaps']if g['key']=='oven')
 assert (len(s['fixtures']),len(s['gaps']),len(s['zones']),len(s['routes']),len(s.get('planningMemos',[])),sum('requiredRectMm'in g for g in s['gaps']))==(n,gcount,zcount,rcount,m,rectcount)
 assert s['footprintMm']==[8000,12000]and s['ceilingHeightMm']==2800
 assert g['backlogIds']==['BL-024']and g['placementState']=='unplaced'and g['requiredRectMm']==[3150,250,1200,1200]and 'candidateReference'not in g
 lower=next(g for g in s['gaps']if g['key']==('oven-proofer-assembly'if scope=='assembly'else'proofer'))
 if scope=='assembly':assert lower['backlogIds']==['BL-024','BL-025']and 'requiredRectMm'not in lower
 else:assert lower['backlogIds']==['BL-025']and lower['requiredRectMm']==[4500,250,1000,850]
 assert lower['placementState']=='unplaced'and 'candidateReference'not in lower
assert not O.exists();O.mkdir(parents=True)
r={'scope':'public MBCO source comparisons inside existing dossier; 7 oven originals + 3 assembly / 4 proofer negatives, no actual fit/placement/support or cost/quantity mutation','commonSourceSha':COMMON_SOURCE_SHA,'browserSha':BROWSER_SHA,'lane':a.lane,'build':a.expected_build_sha,'width':a.width,'cases':selection,'controlProbes':a.controls,'clock':'2026-12-25T13:35:00.000Z','checks':{},'screens':{},'downloads':{},'semantic':{},'layoutMetrics':{},'captureProof':{},'errors':{}}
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
    n,m,gcount,zcount,rcount,_,_,ver,scope,rectcount=CASES[sid];source=manifest[sid];key='oven';rect=[3150,250,1200,1200]
    C=B.new_context(viewport={'width':a.width,'height':900 if a.width==1440 else 844 if a.width==390 else 680},device_scale_factor=1,accept_downloads=True,has_touch=a.width!=1440,reduced_motion='reduce')
    C.route('**/*',lambda z:z.continue_()if z.request.url.startswith(origin+'/')or z.request.url.startswith(('blob:','data:'))else z.abort())
    pg=C.new_page();pg.clock.set_fixed_time(r['clock']);pg.set_default_timeout(25000);pg.on('pageerror',lambda e:r['errors'].update({sid+':pageerror':str(e)}))
    def c(k,v):ck(sid+':'+k,v)
    def btn(t,scope=None):return(pg if scope is None else scope).get_by_role('button',name=t,exact=True)
    def capture_state():
     return pg.evaluate("""()=>{const box=(e)=>{if(!e)return null;const b=e.getBoundingClientRect(),s=getComputedStyle(e);return {shown:!!(b.width&&b.height&&s.display!=='none'&&s.visibility!=='hidden'),rect:[b.x,b.y,b.width,b.height],scrollTop:e.scrollTop,scrollLeft:e.scrollLeft}};const rp=document.querySelector('.right-panel'),lp=document.querySelector('.left-panel'),sel=document.querySelector('[data-role="planning-reservation-select"]'),f=document.activeElement;return {viewport:[innerWidth,innerHeight],visual:visualViewport?[visualViewport.width,visualViewport.height,visualViewport.scale]:null,root:[document.documentElement.clientWidth,document.documentElement.clientHeight],mobile:matchMedia('(max-width:1024px)').matches,right:box(rp),left:box(lp),rightCount:document.querySelectorAll('.right-panel').length,selected:sel?.value??null,selectedTab:rp?.querySelector('[role="tab"][aria-selected="true"]')?.textContent??null,actualOpen:document.querySelector('[data-role="mbco-catalog-comparison-details"]')?.open??null,sidecarOpen:!!document.querySelector('.drw-workspace'),active:[f?.tagName??null,f?.id??null,f?.getAttribute('role')??null,f?.getAttribute('data-role')??null]}}""")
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
      c('no-initial-selection',sel.input_value()=='' and panel.locator('[data-role="mbco-catalog-comparison"]').count()==0)
     if key is not None:sel.select_option(key);expect(sel).to_have_value(key)
     return panel
    def overflow():
     v=pg.evaluate("()=>({w:innerWidth,d:document.documentElement.scrollWidth,p:document.querySelector('.right-panel').clientWidth,ps:document.querySelector('.right-panel').scrollWidth})")
     return v['d']<=v['w']+1 and v['ps']<=v['p']+1
    def check_no_geometry(selected='oven',expected_rect=rect):
     close_drawer();svg=pg.locator('.editor2d-svg');ov=svg.locator('[data-role="planning-reservation-overlay"]');expect(ov).to_have_count(1)
     c('original-'+selected+'-rect-no-new-fit',ov.locator('[data-gap-key="'+selected+'"]').count()==(0 if expected_rect is None else 1) and (expected_rect is None or ov.locator('[data-gap-key="'+selected+'"]').get_attribute('data-rect-mm')==','.join(map(str,expected_rect))) and ov.locator('[data-role="planning-reservation-outline"]').count()==rectcount and ov.locator('[data-fit-extent]').count()==0)
    def load_sample(sample):
     p=tab('出力');menu=p.get_by_role('combobox',name='業態別設計サンプル')
     c('menu27-exact-'+sample,menu.locator('option').evaluate_all('es=>es.map(e=>e.value)')==EXPECTED_MENU)
     menu.select_option(sample);btn('選択中の業態サンプルを読み込む',p).click();btn('読み込んで置き換える').click();close_drawer();pg.locator('button[data-group-value="plan"]').click()
    def no_long_other_controls(panel):
     return all(panel.locator('[data-role="'+x+'"]').count()==0 for x in ('checkout-reservation-comparison','bakery-narrow-checkout-comparison','apparel-lg90-checkout-comparison','intrac-nsvd2680-checkout-comparison'))
    def yn(v):return f'{v:,} 円'
    def sign(v):return '−'+str(abs(v))if v<0 else '+'+str(v)if v>0 else '0'
    def old_dossier(p,k):
     d=p.locator('[data-role="mbco4e-source-dossier"]')
     expect(d).to_have_count(1);expect(d).to_have_attribute('data-scope','oven'if k=='oven'else'assembly');expect(d).to_be_visible()
     c(k+'-legacy-controls-preserved',d.locator('[data-role="mbco4e-layout-readout"]').count()==1 and d.locator('[data-role="mbco4e-combination-reference"]').count()==2 and d.locator('[data-role="mbco4e-reference-price"]').count()==1)
     c(k+'-legacy-static-residual-scope',d.locator('[data-role="mbco4e-static-residual"]').count()==(1 if k=='oven'else 0))
     return d
    def check_comparison(p,k):
     d=old_dossier(p,k);q=d.locator('[data-role="mbco-catalog-comparison"]')
     height=d.bounding_box()['height'];metric=r['layoutMetrics'][sid]
     metric[k]={'dossierClosedHeight':height}
     if a.lane!='B':
      c(k+'-baseline-no-new-disclosure',q.count()==0);cap(k+'-baseline-dossier',d.locator('strong').first);return
     oven=k=='oven';expect(q).to_have_attribute('data-state','source-arithmetic-only'if oven else'source-catalog-pairs-no-frame')
     details=q.locator('details[data-role="mbco-catalog-comparison-details"]');summary=details.locator(':scope > summary');status=q.locator('[data-role="mbco-catalog-status"]')
     c(k+'-one-default-closed',q.locator('details').count()==1 and details.get_attribute('open')is None and summary.inner_text()==('4E／5E 寸法比較（参考）'if oven else'4E／5E 組合せ比較（参考）'))
     c(k+'-critical-status-visible',status.is_visible()and status.inner_text()==('5E 保守図幅差 −200／開図奥行差 −200 mm・適合未判定'if oven else'元予約寸法なし・組合せ支持／適合未判定'))
     c(k+'-no-price-visible-closed','円'not in q.inner_text()and '資料税抜'not in q.inner_text())
     b=summary.bounding_box();c(k+'-summary-touch44',b['height']>=44 and b['width']>=44)
     delta=height-baseline['layoutMetrics'][sid][k]['dossierClosedHeight'];metric[k]['dossierClosedDelta']=delta
     c(k+'-closed-height-cap',0<delta<=(112 if a.width==320 else 100));c(k+'-closed-overflow',overflow());cap(k+'-closed',summary)
     summary.focus();summary.press('Enter');expect(details).to_have_attribute('open','')
     if oven:
      p=q.locator('[data-role="mbco-oven-original-frame"]');expect(p).to_be_visible();c('oven-original-frame-exact',p.inner_text()=='元の焼成予約 1200 × 1200 mm。差は仮枠−個別資料寸法。');cap('oven-expanded-top',p)
      expected=[('MBCO-4E','450 × 350 mm × 4枚','770 × 645 × 610','+430／+555','独立閉参考','805 × 740 × 610','+395／+460',1270,-70,150,505,1150,50,874000,'2026-12-25','独立参考モデル・未登録'),
      ('MBCO-5E','600 × 400 mm × 5枚','900 × 800 × 705','+300／+400','旧承認図の固定投影加算','925 × 900 × 705','+275／+300',1400,-200,50,600,1400,-200,990000,'2026-12-26','資料のみ・未登録、実最外未確認')]
      c('oven-exact-two-sku',q.locator('[data-mbco-oven-stock]').evaluate_all('es=>es.map(e=>e.dataset.mbcoOvenStock)')==[v[0]for v in expected])
      for model,tray,nom,nres,basis,closed,cres,mw,md,rear,front,od,orr,price,date,state in expected:
       art=q.locator('[data-mbco-oven-stock="'+model+'"]')
       c('oven-sku-'+model,art.locator('strong').inner_text()==model and art.locator('[data-role="mbco-oven-tray"]').inner_text()=='欧州天板 '+tray+'（資料）' and art.locator('[data-role="mbco-oven-nominal"]').inner_text()==f'公称 {nom} mm／差 {nres} mm' and art.locator('[data-role="mbco-oven-closed"]').inner_text()==f'{basis} {closed} mm／差 {cres} mm' and art.locator('[data-role="mbco-oven-maintenance"]').inner_text()==f'公称＋保守図 左200／右300 mm：幅{mw}・差{sign(md)} mm。後{rear} mmは別。' and art.locator('[data-role="mbco-oven-open"]').inner_text()==f'公称＋前方開図{front} mm：D{od}・差{sign(orr)} mm（別図）。' and art.locator('[data-role="mbco-oven-state"]').inner_text()==state and art.locator('[data-role="mbco-oven-price"]').inner_text()=='資料税抜 '+yn(price)+'（'+date+'）')
      c('oven-source-boundary-exact',q.locator('[data-role="mbco-oven-source-boundary"]').inner_text()=='5E投影は2017年2月図06918の右25／前65／後35 mmの加算。現型実最大・配管・作業空間・支持未確認。4E/5Eは別型番、逆扉同等未判定。台数・概算へ加算しません。')
      c('oven-no-pair-or-synthetic',q.locator('[data-mbco-pair-stock],[data-mbco-pair-synthetic]').count()==0);cap('oven-expanded-5E',q.locator('[data-mbco-oven-stock="MBCO-5E"] strong'))
      links=['https://www.maruzen-kitchen.co.jp/product/bakery-machine/bakery-oven/item-bakery_050/','https://config.artoss.jp/photo/event/user/coolland/zumen/MBCO5E.pdf#page=1']
     else:
      q0=q.locator('[data-role="mbco-pair-no-source-frame"]');expect(q0).to_be_visible();c('assembly-no-original-frame',q0.inner_text()=='元の組合せ予約：位置・寸法未確定。別の焼成予約を転用せず、元予約に対する差は算出しません。');cap('assembly-expanded-top',q0)
      c('assembly-exact-pair-rows',q.locator('[data-mbco-pair-stock]').evaluate_all('es=>es.map(e=>e.dataset.mbcoPairStock)')==['4E','5E'])
      for key_,width,dep,h,hs,tw,td,tcount,price in [('4E',770,645,1560,1610,450,350,4,1422000),('5E',900,800,1655,1705,600,400,5,1588000)]:
       art=q.locator('[data-mbco-pair-stock="'+key_+'"]')
       c('assembly-pair-'+key_,art.locator('strong').inner_text()=='MBCO-'+key_+' ＋ MBKH-'+key_ and art.locator('[data-role="mbco-pair-tray"]').inner_text()==f'欧州天板 {tw} × {td} mm：オーブン{tcount}枚／ホイロ10枚（資料）' and art.locator('[data-role="mbco-pair-nominal"]').inner_text()==f'公式組合せ公称 {width} × {dep} × {h} mm' and art.locator('[data-role="mbco-pair-height-difference"]').inner_text()==f'単体公称高和 {hs} mm／公称差 −50 mm（脚処理・支持未確認）' and art.locator('[data-role="mbco-pair-price"]').inner_text()=='資料税抜組合せ '+yn(price)+'（単体価格和 '+yn(price)+' と同額、二重加算不可）')
      c('assembly-scope-catalog-exact',q.locator('[data-role="mbco-pair-catalog-scope"]').inner_text()=='2026年7月版カタログの指定2組のみ。写真は4E組合せ、5E組合せの実写未確認。実占有・取付・給排水・荷重・開扉未確認。')
      syn=q.locator('[data-role="mbco-pair-synthetic-scope"]');c('synthetic-distinct-visible-group',syn.is_visible()and syn.get_attribute('aria-label')=='合成例・元予約とは無関係'and syn.locator(':scope > strong').inner_text()=='合成例（元予約と無関係）'and q.locator('[data-mbco-pair-synthetic]').count()==2)
      for h,v4,v5,sh4,sh5 in [(1600,40,-55,-10,-105),(1680,120,25,70,-25)]:
       art=syn.locator('[data-mbco-pair-synthetic="synthetic-'+str(h)+'"]')
       c('synthetic-'+str(h),art.locator('strong').inner_text()==f'合成枠 950 × 850 × {h} mm'and art.locator('[data-mbco-synthetic-pair="4E"]').inner_text()==f'4E：公式公称差 +180／+205／{sign(v4)} mm／単体高和との差 {sign(sh4)} mm'and art.locator('[data-mbco-synthetic-pair="5E"]').inner_text()==f'5E：公式公称差 +50／+50／{sign(v5)} mm／単体高和との差 {sign(sh5)} mm')
      c('assembly-no-oven-math',q.locator('[data-mbco-oven-stock],[data-role="mbco-oven-original-frame"]').count()==0)
      c('assembly-price-boundary',q.locator('[data-role="mbco-pair-price-boundary"]').inner_text()=='資料価格は2026-12-26照合・税抜JPY。見積・送料・施工未確認。設備数・概算・元予約へ加算しません。')
      cap('assembly-expanded-pair5',q.locator('[data-mbco-pair-stock="5E"] strong'));cap('assembly-synthetic1600',syn.locator('[data-mbco-pair-synthetic="synthetic-1600"] strong'));cap('assembly-synthetic1680',syn.locator('[data-mbco-pair-synthetic="synthetic-1680"] strong'))
      links=['https://www.maruzen-kitchen.co.jp/catalog/pdf/46001.pdf#page=26']
     c(k+'-source-links-exact',q.locator('a').evaluate_all('es=>es.map(e=>e.getAttribute("href"))')==links)
     c(k+'-source-link-touch44',all(q.locator('a').nth(i).bounding_box()['height']>=44 and q.locator('a').nth(i).bounding_box()['width']>=44 for i in range(len(links))))
     c(k+'-expanded-no-overflow',overflow());c(k+'-no-authoring-controls',q.locator('button,input,select,form').count()==0)
     summary.scroll_into_view_if_needed();summary.focus();summary.press('Tab');first=q.locator('a').first;c(k+'-keyboard-tab-source-link',first.evaluate('e=>document.activeElement===e'))
     first.press('Shift+Tab');c(k+'-keyboard-back-summary',summary.evaluate('e=>document.activeElement===e'))
     summary.press('Space');expect(details).not_to_have_attribute('open','');c(k+'-keyboard-space-close',status.is_visible()and not first.is_visible())
    try:
     pg.goto(origin+'/',wait_until='domcontentloaded');load_sample(sid)
     before=normal('before');doc=json.loads(before['json'].read_text());pr=doc['project']['planningReference'];g=next(q for q in pr['gaps']if q['key']=='oven')
     c('exact-source-identity-counts',doc['project']['id']=='business-sample-'+sid and len(doc['fixtures'])==n and len(doc['zones'])==zcount and len(pr['gaps'])==gcount and len(pr.get('planningMemos',[]))==m and pr['origin']['sourceVersion']==ver and pr['origin']['sourceLevelId']=='level_ground')
     c('no-automatic-sidecar-or-wall-work-before',pg.locator('.drw-workspace,[data-role="tenant-wall-work-reference-disclosure"],[data-role="tenant-wall-work-reference-download"]').count()==0)
     expected=[]
     for x in source['gaps']:
      y={k:x[k]for k in ('key','label','priority','reason')};y['backlogIds']=x.get('backlogIds',[]);y['state']='unplaced-reference'
      for k in ('sizeBasis','candidateReference'):
       if k in x:y[k]=x[k]
      if 'requiredRectMm'in x:y['rectMm']=x['requiredRectMm']
      expected.append(y)
     c('all-original-gap-records-exact',pr['gaps']==expected and g['backlogIds']==['BL-024']and g['rectMm']==rect and g['state']=='unplaced-reference'and 'candidateReference'not in g)
     c('CSV-quantity-exact',all(len(list(csv.DictReader(io.StringIO(before[x].read_text(encoding='utf-8-sig')))))==n for x in ('fixtures.csv','specifications.csv')))
     budget0=cost();panel=panel_select('oven',first=True);detail=panel.locator('[data-role="planning-reservation-detail"]')
     c('original-oven-frame',detail.locator('[data-role="planning-reservation-frame"]').inner_text()=='元仮枠 W 1200 × D 1200 mm（参考）'and 'P0　焼成オーブン・未配置'in detail.inner_text());r['layoutMetrics'][sid]={}
     check_comparison(panel,'oven');check_no_geometry()
     lower='oven-proofer-assembly'if scope=='assembly'else'proofer';low=next(x for x in pr['gaps']if x['key']==lower);panel=panel_select(lower);detail=panel.locator('[data-role="planning-reservation-detail"]')
     if scope=='assembly':
      c('original-assembly-no-frame',low['backlogIds']==['BL-024','BL-025']and 'rectMm'not in low and '位置・寸法未確定（図示なし）'in detail.inner_text()and detail.locator('[data-role="planning-reservation-frame"]').count()==0)
      check_comparison(panel,lower);check_no_geometry(lower,None)
     else:
      c('separate-proofer-original',low['backlogIds']==['BL-025']and low['rectMm']==[4500,250,1000,850]and detail.locator('[data-role="planning-reservation-frame"]').inner_text()=='元仮枠 W 1000 × D 850 mm（参考）')
      c('proofer-negative-no-new-dossier',panel.locator('[data-role="mbco-catalog-comparison"],[data-role="mbco4e-source-dossier"]').count()==0);cap('proofer-negative',detail.locator('strong').first);check_no_geometry(lower,[4500,250,1000,850])
     panel=panel_select('counter');c('counter-negative',panel.locator('[data-role="mbco-catalog-comparison"]').count()==0)
     panel=panel_select('oven')
     if a.lane=='B':c('return-oven-disclosure-closed',panel.locator('[data-role="mbco-catalog-comparison-details"]').get_attribute('open')is None)
     toggle=btn(f'未配置予約（{gcount}）',panel);toggle.click();c('OFF-no-mbco-comparison',panel.locator('[data-role="mbco-catalog-comparison"]').count()==0)
     after=normal('after');c('ordinary-six-exports-byte-exact',all(before[k].read_bytes()==after[k].read_bytes()for k in before))
     budget1=cost();c('ordinary-quantity-cost-summary-exact',budget1==budget0)
     r['semantic'][sid]={'budget':budget0,'gapCount':len(pr['gaps']),'fixtureCount':len(doc['fixtures']),'zoneCount':len(doc['zones']),'sourceVersion':ver}
     if baseline:
      c('cross-lane-quantity-cost-source',r['semantic'][sid]==baseline['semantic'][sid])
      c('cross-lane-six-export-byte-exact',all(r['downloads'][f'{sid}-{phase}.{k}']==baseline['downloads'][f'{sid}-{phase}.{k}']for phase in ('before','after')for k in exports))
     if sid=='bakery-mixer-line':
      close_drawer();target=doc['fixtures'][0];loc=pg.locator('#floorplan-editor-fixture-'+target['id']);loc.focus();loc.press('Enter');svg=pg.locator('.editor2d-svg');svg.focus();pg.keyboard.press('ArrowRight')
      changed=json.loads(dl('json','ordinary-changed.json').read_text());c('actual-edit-changed-existing-placement',next(v for v in changed['fixtures']if v['id']==target['id'])['x']!=target['x'])
      for key_ in ('oven','oven-proofer-assembly'):
       panel=panel_select(key_);q=panel.locator('[data-role="mbco-catalog-comparison"]')
       if a.lane=='B':expect(q).to_have_attribute('data-state','hold');c(key_+'-edit-HOLD-no-source-numbers','原本照合HOLD'in q.inner_text()and q.locator('details').count()==0 and q.locator('[data-mbco-oven-stock],[data-mbco-pair-stock],[data-mbco-pair-synthetic]').count()==0);cap(key_+'-edited-HOLD',q)
       else:c(key_+'-baseline-no-new-dossier-on-edit',q.count()==0)
      close_drawer();svg.focus();pg.keyboard.press('Control+z');rest=json.loads(dl('json','ordinary-restored.json').read_text());c('undo-exact-except-updatedAt',{k:v for k,v in rest.items()if k!='updatedAt'}=={k:v for k,v in doc.items()if k!='updatedAt'})
      for key_ in ('oven','oven-proofer-assembly'):
       panel=panel_select(key_);q=panel.locator('[data-role="mbco-catalog-comparison"]')
       if a.lane=='B':expect(q).to_have_attribute('data-state','source-arithmetic-only'if key_=='oven'else'source-catalog-pairs-no-frame');c(key_+'-source-restored-after-Undo',q.locator('[data-role="mbco-catalog-comparison-details"]').get_attribute('open')is None);cap(key_+'-restored',q.locator('summary'))
     c('no-automatic-sidecar-wall-work-after',pg.locator('.drw-workspace,[data-role="tenant-wall-work-reference-disclosure"],[data-role="tenant-wall-work-reference-download"]').count()==0)
     c('no-WebGL',pg.locator('canvas[aria-label="店舗3Dプレビュー"]').count()==0)
     if a.controls and sid==selection[-1]:
      for ctl,otherkey,role in [('ramen-quick','noodle','noodle-planning-comparison'),('ramen-quick','hood','spf120-planning-dossier'),('mini-super','frozen','mrs-high-reservation-comparison'),('bakery','counter','checkout-long-run-comparison')]:
       load_sample(ctl);panel=panel_select(otherkey,expected_gaps=len(manifest[ctl]['gaps']))
       c('legacy-control-no-mbco-'+ctl+'-'+otherkey,panel.locator('[data-role="mbco-catalog-comparison"]').count()==0)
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
