"""Alternate actual A0/B/A1: adopted25 apparel-cutaway-checkout, previous stable exact11/6.
The failed apparel26 imported A0 is retained separately and must not be rerun.
No fake runtime state or budget admission/gate modifications. Native strict proof separate."""
import argparse,hashlib,json,re,threading,http.server,socketserver,functools,time,traceback,base64
from pathlib import Path
from PIL import Image,ImageChops
from playwright.sync_api import sync_playwright
a=argparse.ArgumentParser();a.add_argument('dist',type=Path);a.add_argument('--expected-build',required=True);a.add_argument('--source-root',type=Path,required=True);a.add_argument('--lane',choices=['A0','B','A1'],required=True);a.add_argument('--baseline-receipt',type=Path);a.add_argument('--out',type=Path,required=True);a.add_argument('--widths',nargs='+',type=int,choices=[1440,390,320],default=[1440]);a.add_argument('--cases',nargs='+',choices=['apparel','nkb'],default=['apparel']);args=a.parse_args()
out=args.out.resolve();out.mkdir(parents=True,exist_ok=False)
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
expected_build='ae3ff628ea42417d98800b625092abd2ad5ff77eea3cb312189936d88367065b' if args.lane=='B'else'620bda3205ce80149b6e6f18259cba29a3a7a998db9343ddea19e4fa6f0bff95'
assert sha(args.dist/'index.html')==args.expected_build==expected_build
manifest=args.source_root/'assets/samples/apparel-cutaway-checkout.json';assert sha(manifest)=='e48025c6805d1660712685e26a1334e0f66bf512faa904890c2f9098999c1d16'
root=Path('/workspace/scratch/ccdb7c42ce26')
sources={'apparel':Path('/tmp/bl007-next/actual/price-b1440-v2/1440/before-plan.json'),'nkb':root/'nkb-cold-shadow-proof/uuid25-B2/loaded.json'}
expectedsha={'apparel':'53b3685882451da7b95f69101746bc0cf5fff5ee1ce0fae4542d8100d6a9034b','nkb':'c80b55dffb1652339b2ddcc9731abcc4038dae09e95dce3bca113f75f830cef9'}
docs={k:json.loads(p.read_text())for k,p in sources.items()};assert all(sha(sources[k])==v for k,v in expectedsha.items())
assert docs['apparel']['project']['id']=='business-sample-apparel-cutaway-checkout' and [len(docs['apparel'][k])for k in ('fixtures','walls','openings','zones')]==[17,0,0,6]
prior=root/'bl007-final-price-proof/mixed-final/cutaway-3d-receipt.json';proof=json.loads(prior.read_text())
prior_loaded=root/'bl007-final-price-proof/mixed-final/loaded.json'
assert sha(prior_loaded)=='8ea95a39e3d7defb413a86d9009a89d6582251e8b474a4479f4c10e1c7c50793'
canon_source=lambda d:{k:v for k,v in d.items()if k!='updatedAt'}
assert canon_source(json.loads(prior_loaded.read_text()))==canon_source(docs['apparel'])
assert proof['referenceProof']['loadedSha256']==expectedsha['apparel'] and proof['referenceProof']['manifestSha256']==sha(manifest) and proof['referenceProof']['independent2DReceipt']['loadedShaMatched'] and proof['strictSoftwareExpectedNative'] and proof['documentByteInvariant'] and not proof['errors']
assert sha(Path(proof['referenceProof']['independent2DReceipt']['name']))==proof['referenceProof']['independent2DReceipt']['sha256']=='a3f09f7fb891f3447f8a2a07da9a65173bd8975b1031cfc09b85ba02c947c8f2'
assert docs['nkb']['project']['id']=='business-sample-bakery-nkb120-display-trial' and [len(docs['nkb'][k])for k in ('fixtures','walls','openings','zones')]==[11,0,0,4]
ids={'apparel':sorted(f'fixture-apparel-cutaway-checkout-rack{r}-{k}'for r in [1,2]for k in [0,1,2]),'nkb':[]}
native={'apparel':{'fastBuiltinTriangles':'4880','fastBuiltinSourceTriangles':'4880','fastBuiltinTransparentMeshes':'3','fastBuiltinDraws':'39','fastBuiltinBytes':'297960'},'nkb':{'fastBuiltinTriangles':'4748','fastBuiltinSourceTriangles':'4744','fastBuiltinTransparentMeshes':'2','fastBuiltinDraws':'64','fastBuiltinBytes':'336412'}}
common={'webglRendererClass':'software','qualityBuildStage':'rendered','requestedQualityKey':'viewing:fast:work','renderedQualityKey':'viewing:fast:work','fastBuiltinVariant':'authenticated-native-lambert','fastBuiltinRequestedCount':'11','fastBuiltinReadyCount':'11','fastBuiltinFailedCount':'0','fastBuiltinProofWebglError':'0','fastBuiltinProofContextLost':'false','importedModelRequestCount':'11','importedModelAcceptedCount':'11','importedModelBudgetSkippedCount':'0'}
assert proof['expectedBudgetSkippedIds']==ids['apparel'] and json.loads(proof['overviewDataset']['fastBuiltinBudgetSkippedFixtureIds'])==ids['apparel'] and all(proof['overviewDataset'].get(k)==v for k,v in (common|native['apparel']).items())
targets={'apparel':'storeexpress-61-830-2-1-white-cutaway-h900-reference','nkb':'aichi-display-nkb120-back-open-box-shelf-reference'}
report={'lane':args.lane,'build':args.expected_build,'widths':args.widths,'cases':args.cases,'inputs':expectedsha,'priorReceiptSha256':sha(prior),'priorLoadedSha256':sha(prior_loaded),'manifestSha256':sha(manifest),'preservedFailedRoomEastA0Receipt':str(root/'corner-proxy-budget-badge-proof/actual1440-apparel-A0/receipt.json'),'preservedFailedScreenshotA0Receipt':str(root/'corner-proxy-budget-badge-proof/actual25-1440-A0/receipt.json'),'captureMethod':'CDP Page.captureScreenshot direct fromSurface; one call per named state, no Playwright animation/font screenshot preflight and no retry','clock':'2026-12-25T13:35:00.000Z','scope':'Chromium SwiftShader SOFTWARE only. Cosmetic UI gate separate from strict native gate; degraded baseline not native PASS. No real device, Windows, GPU, installation, legal certification. Badge count/IDs strictly genuine; no private runtime mutation.','runs':{},'pass':False}
base=json.loads(args.baseline_receipt.read_text())if args.baseline_receipt else None
if args.lane!='A0':assert base and base['pass'] and all(base[k]==report[k]for k in ('widths','cases','inputs','clock'))
if args.lane=='A1':assert base['build']==report['build']
def canon(p):d=json.loads(p.read_text());d.pop('updatedAt',None);return d
def fingerprint(d):
 # Exclude only volatile timing/driver audit IDs; record entire dataset separately.
 keep=set(common)|set(native['apparel'])|{'fastBuiltinBudgetSkippedCount','fastBuiltinBudgetSkippedFixtureIds','fastBuiltinDuplicateFixtureIds','fastBuiltinBatchState','qualityFallback','candidateProgramValidation','cameraFrameSafe','cameraFramed','cameraUserAdjusted','cameraFrameReason','cameraFrameHorizontalMarginNdc','cameraFrameVerticalMarginNdc','selectionFocusEye','selectionFocusTarget','selectionFrontFocusStatus','drawCalls','renderedTriangles','renderedLines','shaderProgramCount','pixelRatio','fastBuiltinDarkFillMaterials'}
 return {k:d[k]for k in sorted(keep)if k in d}
def native_ready(d,tag):
 if not (all(d.get(k)==v for k,v in (common|native[tag]).items()) and sorted(json.loads(d.get('fastBuiltinBudgetSkippedFixtureIds','[]')))==ids[tag] and d.get('fastBuiltinBudgetSkippedCount')==str(len(ids[tag])) and not json.loads(d.get('fastBuiltinDuplicateFixtureIds','[]')) and d.get('candidateProgramValidation')in('pass','degraded-baseline')):return False
 try:
  if float(d.get('fastBuiltinProofRenderMs','0'))<=0:return False
  state=d.get('fastBuiltinBatchState');proof=json.loads(d.get('fastBuiltinBatchProof','{}'))
  if state is None:return not proof
  return state=='committed' and proof.get('roots')==11 and proof.get('expectedMeshes')==proof.get('observedMeshes') and proof.get('expectedNativeDraws')==proof.get('observedNativeDraws')==int(native[tag]['fastBuiltinDraws']) and proof.get('preGlError')==proof.get('postGlError')==0 and proof.get('contextLost') is False
 except (TypeError,ValueError):return False
def compare_pixels(a,b,rects):
 aa=Image.open(a).convert('RGB');bb=Image.open(b).convert('RGB');assert aa.size==bb.size
 # Compare every non-toolbar pixel; mask the exact union of actual toolbar rectangles
 # only, no rescale/threshold/smoothing. DeviceScaleFactor is fixed 1.
 from PIL import ImageDraw
 delta=ImageChops.difference(aa,bb);draw=ImageDraw.Draw(delta)
 for r in rects:draw.rectangle((int(r['left'])-1,int(r['top'])-1,int(r['right']+.999)+1,int(r['bottom']+.999)+1),fill=(0,0,0))
 return delta.getbbox() is None
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*_):pass
srv=socketserver.TCPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(args.dist.resolve())));threading.Thread(target=srv.serve_forever,daemon=True).start()
with sync_playwright()as pw:
 browser=pw.chromium.launch(executable_path='/tmp/gk-chromium/chromium',headless=True,args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 try:
  for tag in args.cases:
   for w in args.widths:
    h={1440:900,390:844,320:720}[w];key=f'{tag}/{w}';sub=out/tag/str(w);sub.mkdir(parents=True);r={'checks':{},'errors':[],'exports':{},'datasets':{},'screens':{},'runtimeCandidateReportedPass':False};report['runs'][key]=r
    ctx=browser.new_context(viewport={'width':w,'height':h},device_scale_factor=1,accept_downloads=True);page=ctx.new_page();page.clock.set_fixed_time(report['clock']);page.set_default_timeout(25000);page.on('pageerror',lambda e:r['errors'].append(str(e)))
    cdp=ctx.new_cdp_session(page);r['cdpExceptions']=[];cdp.on('Runtime.exceptionThrown',lambda e:r['cdpExceptions'].append(e));cdp.send('Runtime.enable')
    canvas=page.locator('canvas[aria-label="店舗3Dプレビュー"]');tools=page.get_by_role('toolbar',name='3D表示と編集ツール',exact=True);badge=tools.locator('[data-fast-builtin-budget-notice="true"]')
    def ck(k,v,detail=None):
     r['checks'][k]=bool(v)
     if detail is not None:r.setdefault('details',{})[k]=detail
     assert v,(k,detail)
    def btn(s):return page.get_by_role('button',name=s,exact=True)
    def right(tab):
     q=page.get_by_role('dialog',name='プロジェクト条件とゾーン',exact=True)
     if q.count()and q.is_visible():q.get_by_role('button',name='条件パネルを閉じる',exact=True).click()
     q=btn('編集パネルを開く')
     if q.count()and q.is_visible():q.click()
     page.get_by_role('tab',name=tab,exact=True).click()
    def close_right():
     # Desktop panel stays open to match historical screenshot; mobile overlay must close.
     if w<1280:
      drawer=page.locator('.right-panel[role="dialog"]')
      if drawer.count() and drawer.is_visible():drawer.get_by_role('button',name='編集パネルを閉じる',exact=True).click()
      drawer.wait_for(state='hidden');page.locator('.panel-scrim').wait_for(state='hidden')
    def history_state():
     return {k:btn(k).is_enabled()for k in ('元に戻す','やり直す') if btn(k).count()==1}
    def save(prefix):
     right('出力');p={}
     for label,ext in [('JSON プロジェクト保存','json'),('SVG図面','svg'),('DXF','dxf'),('什器表CSV','csv')]:
      with page.expect_download(timeout=45000)as d:page.get_by_role('button',name=re.compile('^'+re.escape(label))).click()
      f=sub/(prefix+'.'+ext);d.value.save_as(str(f));r['exports'][f.name]={'sha256':sha(f),'bytes':f.stat().st_size};p[ext]=f
     return p
    def ds():return canvas.evaluate('(e)=>({...e.dataset})')
    def cap(name):
     # Distinct from failed Playwright screenshot preflight. Capture a single
     # existing viewport frame directly through CDP; no JS/renderer state writes.
     # Persist pre-capture state first so a harness timeout retains evidence.
     assert name not in r['screens'],'duplicate capture forbidden'
     before_ds=ds();before_measure=measure()
     if name=='overview':
      ck('capture-overview-pre-native-complete',native_ready(before_ds,tag))
      ck('capture-overview-pre-snapshot-exact',fingerprint(before_ds)==r['runtimeFingerprint'] and before_measure==r['overview'])
     r['screens'][name]={'status':'pending-single-CDP','preRenderer':fingerprint(before_ds),'preDom':before_measure}
     (out/'receipt.json').write_text(json.dumps(report,ensure_ascii=False,indent=2))
     start=time.monotonic()
     data=cdp.send('Page.captureScreenshot',{'format':'png','fromSurface':True,'captureBeyondViewport':False})
     p=sub/(name+'.png');p.write_bytes(base64.b64decode(data['data']));elapsed=time.monotonic()-start
     r['screens'][name].update(status='captured',sha=sha(p),name=p.name,elapsedSeconds=round(elapsed,3))
     with Image.open(p)as im:ck('capture-dimensions:'+name,im.size==(w,h),list(im.size))
     after_ds=ds();after_measure=measure();r['screens'][name]['postRenderer']=fingerprint(after_ds);r['screens'][name]['postDom']=after_measure
     ck('capture-renderer-invariant:'+name,fingerprint(before_ds)==fingerprint(after_ds))
     ck('capture-DOM-invariant:'+name,before_measure==after_measure)
     if name=='overview':ck('capture-overview-post-native-complete',native_ready(after_ds,tag))
     (out/'receipt.json').write_text(json.dumps(report,ensure_ascii=False,indent=2));return p
    def measure():
     return tools.evaluate("""t=>{
      const br=e=>{const r=e.getBoundingClientRect();return {left:r.left,top:r.top,right:r.right,bottom:r.bottom,width:r.width,height:r.height}};
      const b=t.querySelector('[data-fast-builtin-budget-notice]'),buttons=[...t.querySelectorAll('button')].filter(e=>e.getClientRects().length&&getComputedStyle(e).visibility!=='hidden').map(e=>({label:e.getAttribute('aria-label')||e.innerText,disabled:e.disabled,pressed:e.getAttribute('aria-pressed'),...br(e)}));
      const firstTop=Math.min(...buttons.map(x=>x.top)),first=buttons.filter(x=>Math.abs(x.top-firstTop)<=8).map(x=>x.label);
      return {toolbar:br(t),badge:b?br(b):null,badgeScroll:b?{client:b.clientWidth,scroll:b.scrollWidth}:null,buttons,firstRowButtons:first,
       otherStatuses:[...t.querySelectorAll('[role=status]')].filter(e=>e!==b).map(e=>({text:e.innerText,role:e.getAttribute('role'),title:e.getAttribute('title'),...br(e)})),
       scrollWidth:t.scrollWidth,clientWidth:t.clientWidth,pageWidth:document.documentElement.scrollWidth,
       canvas:br(document.querySelector('canvas[aria-label="店舗3Dプレビュー"]'))};
     }""")
    def bounds(m,k):
     b=m['toolbar'];ck(k+'-bounds',b['left']>=-1 and b['right']<=w+1 and m['scrollWidth']<=m['clientWidth']+1 and m['pageWidth']<=w+1 and all(x['left']>=b['left']-1 and x['right']<=b['right']+1 for x in m['buttons']),m)
     if w<1280:ck(k+'-touch44',all(x['width']>=43.5 and x['height']>=43.5 for x in m['buttons']))
     if tag=='apparel':
      bb=m['badge'];ck(k+'-badge-visible',bb and bb['height']>0 and bb['left']>=b['left']-1 and bb['right']<=b['right']+1 and m['badgeScroll']['scroll']<=m['badgeScroll']['client']+1)
    try:
     page.goto('http://127.0.0.1:'+str(srv.server_address[1]));right('出力')
     ck('adopted-library25',page.get_by_role('combobox',name='業態別設計サンプル').locator('option').count()==25)
     menu=page.get_by_role('combobox',name='業態別設計サンプル')
     menu.select_option('apparel-cutaway-checkout' if tag=='apparel' else 'bakery-nkb120-display-trial')
     btn('選択中の業態サンプルを読み込む').click()
     btn('読み込んで置き換える').click();right('編集');close_right();page.locator('button[data-group-value="plan"]').click();btn('図面全体を表示').click()
     before=save('before');r['historyBefore']=history_state();loaded=canon(before['json']);expected={k:v for k,v in docs[tag].items()if k!='updatedAt'}
     ck('loaded-exact-document',loaded==expected)
     right('編集');close_right();page.locator('button[data-group-value="plan"]').click();target=sorted([f for f in expected['fixtures']if f.get('assetPresetId')==targets[tag]],key=lambda f:f['id'])[0]
     fixture=page.locator('#floorplan-editor-fixture-'+target['id']);fixture.focus();fixture.press('Enter')
     ck('no-context-before-view',canvas.count()==0)
     view=page.locator('button[data-group-value="viewing"]');view.click();page.wait_for_function("document.querySelector('button[data-group-value=viewing]')?.getAttribute('aria-pressed')==='true'")
     ck('no-context-until-three',canvas.count()==0);page.locator('button[data-group-value="three"]').click();canvas.wait_for();ck('viewing-mode',view.get_attribute('aria-pressed')=='true')
     # Existing readiness observation limit; do not promote degraded to strict PASS.
     start=time.monotonic();prev=None;stable=0;d={}
     while time.monotonic()-start<40:
      page.wait_for_timeout(350);d=ds();k=fingerprint(d);stable=stable+1 if k==prev else 0;prev=k
      if d.get('qualityBuildStage')=='failed' or d.get('fastBuiltinBatchState')=='rolled-back':break
      if stable>=2 and native_ready(d,tag):break
     r['datasets']['overview']=d;r['runtimeCandidateReportedPass']=native_ready(d,tag) and d.get('candidateProgramValidation')=='pass' and d.get('qualityFallback')!='baseline-program-stabilization'
     ck('genuine-model-and-proxy-counts',native_ready(d,tag),fingerprint(d))
     ck('no-diagnostic-trace',not d.get('candidateProgramAttribution')and not d.get('candidateProgramAttributionStatus'))
     m=measure();r['overview']=m;r['runtimeFingerprint']=fingerprint(d);bounds(m,'overview')
     screenshot=cap('overview')
     if tag=='apparel':
      ck('single-budget-status',badge.count()==1)
      ck('live-status-contract',badge.get_attribute('role')=='status' and badge.get_attribute('aria-live')=='polite' and badge.get_attribute('aria-atomic')=='true' and badge.get_attribute('title')=='軽量表示の合計資源予算を超えたため、モデルの代わりに登録寸法のプロキシを表示しています')
      full='軽量表示予算により6件を実寸プロキシ表示';short='予算超過：実寸プロキシ6件'
      ax=badge.aria_snapshot();r['AX']=ax
      ck('AX-full-single',ax.count(full)==1 and short not in ax,ax)
      if args.lane=='B':
       ck('compact-visible-exact',badge.locator('[aria-hidden=true]').inner_text()==short and badge.locator('.sr-only').inner_text()==full and badge.locator('.sr-only').evaluate('e=>getComputedStyle(e).position')=='absolute')
      else:ck('baseline-full-visible',badge.inner_text()==full and badge.locator('.sr-only').count()==0)
     else:ck('no-proxy-status',badge.count()==0)
     if base:
      br=base['runs'][key];bm=br['overview'];ck('renderer-camera-fingerprint-exact',r['runtimeFingerprint']==br['runtimeFingerprint'])
      # Compare same accessible labels/order/state, not coordinates when shorter badge reflows buttons.
      ctrl=lambda m:[{k:x[k]for k in ('label','disabled','pressed')}for x in m['buttons']]
      ck('controls-contract-exact',ctrl(m)==ctrl(bm))
      status=lambda m:[{k:x[k]for k in ('text','role','title')}for x in m['otherStatuses']]
      ck('other-statuses-exact',status(m)==status(bm))
      baseline_screen=args.baseline_receipt.parent/tag/str(w)/'overview.png'
      if tag=='nkb':
       ck('no-proxy-layout-exact',m==bm);ck('no-proxy-full-pixel-exact',compare_pixels(screenshot,baseline_screen,[]))
      elif args.lane=='B':
       reduction=1-m['badge']['width']/bm['badge']['width'];extra=len(m['firstRowButtons'])-len(bm['firstRowButtons']);r['badgeReduction']=reduction;r['firstRowExtraButtons']=extra
       ck('toolbar-height-no-increase',m['toolbar']['height']<=bm['toolbar']['height']+.5)
       if w==1440:ck('badge-width-at-least25pct',reduction>=.25,reduction);ck('first-row-plus-one',extra>=1,extra)
       ck('outside-toolbar-pixels-exact',compare_pixels(screenshot,baseline_screen,[m['toolbar'],bm['toolbar']]))
      else:ck('baseline-repeat-layout',m==bm);ck('baseline-repeat-pixels',compare_pixels(screenshot,baseline_screen,[]))
     # Public camera control smoke + mobile disclosure keyboard; no hidden control activation.
     if w<=480:
      disc=tools.get_by_role('button',name='視点・編集ツールを開く',exact=True);ck('mobile-default-tools-closed',disc.is_visible()and disc.get_attribute('aria-expanded')=='false')
      disc.focus();page.keyboard.press('Enter');close=tools.get_by_role('button',name='視点・編集ツールを閉じる',exact=True);ck('keyboard-open',close.is_visible()and close.get_attribute('aria-expanded')=='true');bounds(measure(),'expanded')
     # Existing camera button semantics and actual preset transition, preserve selection and view-only state.
     top=tools.get_by_role('button',name='上面表示',exact=True);top.focus();page.keyboard.press('Enter');ck('top-preset',top.get_attribute('aria-pressed')=='true')
     page.wait_for_timeout(550);r['datasets']['top']=ds();cap('top')
     iso=tools.get_by_role('button',name='アイソメ表示',exact=True);iso.focus();page.keyboard.press('Space');ck('iso-preset',iso.get_attribute('aria-pressed')=='true')
     page.wait_for_timeout(550);r['datasets']['restored']=ds()
     if w<=480:
      close=tools.get_by_role('button',name='視点・編集ツールを閉じる',exact=True);close.focus();page.keyboard.press('Space');ck('keyboard-close',tools.get_by_role('button',name='視点・編集ツールを開く',exact=True).get_attribute('aria-expanded')=='false')
     # Restore ordinary plan and editing mode before normal export comparison.
     page.locator('button[data-group-value="plan"]').click();page.locator('button[data-group-value="editing"]').click()
     after=save('after');r['historyAfter']=history_state();ck('undo-redo-availability-unchanged',r['historyAfter']==r['historyBefore'])
     for ext in before:ck('normal-byte-invariant:'+ext,before[ext].read_bytes()==after[ext].read_bytes())
     ck('input-source-unchanged',sha(sources[tag])==expectedsha[tag]);ck('no-errors',not r['errors']and not r['cdpExceptions'])
     if base:
      for name,z in r['exports'].items():ck('baseline-export-byte:'+name,base['runs'][key]['exports'][name]==z)
    except Exception as e:
     r['errors'].append(str(e));r['traceback']=traceback.format_exc()
     # No retry or error-handler screenshot after a failed capture. Preserve
     # earlier completed frames and the last pre/post checkpoint; this case HOLDs.
     (out/'receipt.json').write_text(json.dumps(report,ensure_ascii=False,indent=2))
    finally:ctx.close();(out/'receipt.json').write_text(json.dumps(report,ensure_ascii=False,indent=2))
 finally:browser.close();srv.shutdown();srv.server_close()
report['pass']=len(report['runs'])==len(args.cases)*len(args.widths)and all(not r['errors']and all(r['checks'].values())for r in report['runs'].values())
(out/'receipt.json').write_text(json.dumps(report,ensure_ascii=False,indent=2));print(json.dumps({'cosmeticUIPass':report['pass'],'checks':sum(len(r['checks'])for r in report['runs'].values()),'runtimeCandidateReportedPass':{k:r['runtimeCandidateReportedPass']for k,r in report['runs'].items()},'errors':{k:r['errors']for k,r in report['runs'].items()if r['errors']}},ensure_ascii=False));raise SystemExit(0 if report['pass']else 1)
