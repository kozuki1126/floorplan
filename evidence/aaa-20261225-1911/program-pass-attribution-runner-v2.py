"""MPR61 one ordinary cold viewing-first program pass attribution. Existing initial two proof frames only; no retry.
No export/render-policy changes, no extra render calls, no GPU until root release.
"""
import argparse,base64,hashlib,http.server,json,os,re,socketserver,sys,threading,time,collections
from pathlib import Path
from playwright.sync_api import sync_playwright
ap=argparse.ArgumentParser();ap.add_argument('dist',type=Path);ap.add_argument('--expected-build-sha',required=True);ap.add_argument('--out',type=Path,required=True);args=ap.parse_args();dist=args.dist.resolve();out=args.out.resolve();out.mkdir(parents=True,exist_ok=False)
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest();assert sha(dist/'index.html')==args.expected_build_sha
prior=Path('/tmp/mpr3-integration-plan/mixed-mpr3-viewfirst');old=json.loads((prior/'mpr3-3d-receipt.json').read_text());reference=json.loads((prior/'loaded.json').read_text());assert len(reference['fixtures'])==61
r={'buildSha256':args.expected_build_sha,'referenceSha256':sha(prior/'loaded.json'),'priorReceiptSha256':sha(prior/'mpr3-3d-receipt.json'),'scope':'Exact existing MPR61 diagnostic build; query opt-in observes actual public shadow/main hooks on ordinary already-required first two live proof frames. No extra render/compile/RAF, no source geometry or policy change; timing attribution only, SwiftShader not hardware GPU certification.','errors':[],'cdpExceptions':[],'screens':[]};preset='makitech-mpr3-c-cage-8576561700-reference';f=next(x for x in reference['fixtures']if x.get('assetPresetId')==preset)
os.chdir(dist);server=socketserver.TCPServer(('127.0.0.1',0),http.server.SimpleHTTPRequestHandler);threading.Thread(target=server.serve_forever,daemon=True).start()
with sync_playwright()as p:
 browser=p.chromium.launch(executable_path='/tmp/gk-chromium/chromium',args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'],headless=True);c=browser.new_context(viewport={'width':1440,'height':900},accept_downloads=True);page=c.new_page();page.set_default_timeout(25000);page.on('pageerror',lambda e:r['errors'].append(str(e)));diag=c.new_cdp_session(page);diag.on('Runtime.exceptionThrown',lambda e:r['cdpExceptions'].append(e));diag.send('Runtime.enable')
 page.goto('http://127.0.0.1:'+str(server.server_address[1])+'/?programPassAttribution=1');canvas=page.locator('canvas[aria-label="店舗3Dプレビュー"]')
 def cap(name):
  d=c.new_cdp_session(page);path=out/(name+'.png');path.write_bytes(base64.b64decode(d.send('Page.captureScreenshot',{'format':'png','fromSurface':True})['data']));d.detach();r['screens'].append({'name':path.name,'sha256':sha(path)})
 def doc(name):
  page.get_by_role('tab',name='出力').click()
  with page.expect_download(timeout=30000)as download:page.get_by_role('button',name=re.compile('^JSON プロジェクト保存')).click()
  path=out/name;download.value.save_as(str(path));return path,json.loads(path.read_text())
 def ds():return canvas.evaluate('(e)=>({...e.dataset})')
 def strict(d):return d.get('qualityBuildStage')=='rendered' and d.get('candidateProgramValidation')=='pass' and d.get('requestedQualityKey')==d.get('renderedQualityKey')=='viewing:fast:work' and d.get('fastBuiltinBatchState')=='committed' and d.get('fastBuiltinReadyCount')==d.get('fastBuiltinRequestedCount')=='12' and d.get('fastBuiltinBudgetSkippedCount')=='49' and d.get('fastBuiltinTriangles')=='4984' and d.get('fastBuiltinDraws')=='42' and d.get('fastBuiltinBytes')=='335252' and d.get('fastBuiltinFailedCount')=='0' and d.get('fastBuiltinProofWebglError')=='0' and d.get('fastBuiltinProofContextLost')=='false'
 try:
  page.get_by_role('tab',name='出力').click();sample=page.get_by_role('combobox',name='業態別設計サンプル');sample.select_option('mini-super-mpr3-receiving-trial');page.get_by_role('button',name='選択中の業態サンプルを読み込む').click();page.get_by_role('button',name='読み込んで置き換える',exact=True).click();page.get_by_role('tab',name='編集').click();page.locator('button[data-group-value="plan"]').click();page.get_by_role('button',name='図面全体を表示').click()
  before,q=doc('loaded.json');assert q['fixtures']==reference['fixtures'];page.get_by_role('tab',name='編集').click();page.locator('button[data-group-value="plan"]').click();target=page.locator('#floorplan-editor-fixture-'+f['id']);target.focus();target.press('Enter');cap('plan-selected');assert canvas.count()==0
  page.locator('button[data-group-value="viewing"]').click();page.wait_for_function("document.querySelector('button[data-group-value=viewing]')?.getAttribute('aria-pressed')==='true'");assert canvas.count()==0;r['viewFirstNoContext']=True;page.locator('button[data-group-value="three"]').click();canvas.wait_for()
  start=time.monotonic();d={}
  while time.monotonic()-start<45:
   page.wait_for_timeout(350);d=ds()
   if d.get('programPassAttribution') and (d.get('fastBuiltinBatchState') in ('committed','rolled-back') or d.get('qualityBuildStage')=='failed'):break
   if d.get('qualityBuildStage')=='failed' or (d.get('programPassAttributionUnavailable') and d.get('qualityBuildStage')=='rendered' and d.get('fastBuiltinBatchState') in ('committed','rolled-back')):break
  r['overviewDataset']=d;cap('overview')
  r['strictBaseline']=strict(d)
  if d.get('programPassAttribution'):
   trace=json.loads(d['programPassAttribution']);(out/'program-pass-attribution.json').write_text(json.dumps(trace,ensure_ascii=False,indent=2))
   r['observerComplete']=trace.get('complete') is True
   r['observerOutcome']=trace.get('outcome')
   r['frames']=len(trace.get('frames',[]))
   r['unknownOwnerCountPerFrame']=[sum(1 for x in (f.get('report') or {}).get('added',[]) if x.get('owner') is None) for f in trace.get('frames',[])]
   r['overheadMsPerFrame']=[(f.get('report') or {}).get('observerTotalMs') for f in trace.get('frames',[])]
   r['frameNewProgramCounts']=[len((f.get('report') or {}).get('added',[])) for f in trace.get('frames',[])]
   # Completeness of observer callback capture is separate from causal attribution.
   fs=trace.get('frames',[]);second=(fs[1].get('report') or {}).get('added',[]) if len(fs)>=2 else []
   attributed=[x for x in second if x.get('owner') and x['owner'].get('appendObservedInDraw') is True and x['owner'].get('materialCurrentProgramMatches') is True]
   shadow_variants=[x for x in attributed if x['owner'].get('pass')=='shadow' and x['owner'].get('materialType')=='MeshDepthMaterial' and any(v.get('r185DepthDirectionalShadowCount') is True for v in x.get('priorVariants',[]))]
   r['secondFrameAppendedOwnerCount']=len(attributed);r['secondFrameDepthDirectionalShadowVariantCount']=len(shadow_variants)
   r['secondFrameUnambiguousOwnerCount']=len(attributed);r['secondFrameAddedCount']=len(second)
   r['attributionVerdict']='SECOND_FRAME_SIX_DEPTH_SHADOW_VARIANTS_OBSERVED' if r['observerComplete'] and len(second)==6 and len(shadow_variants)==6 else 'PARTIAL_OR_DIFFERENT_REQUIRES_REVIEW'
   r['diagnosticOnly']=True
  else:r['observerComplete']=False;r['observerUnavailable']=d.get('programPassAttributionUnavailable','no terminal trace')
  after,_=doc('after.json');r['documentByteInvariant']=before.read_bytes()==after.read_bytes();assert r['documentByteInvariant']
  r['outcome']='DIAGNOSTIC_CAPTURE_COMPLETE' if r['observerComplete'] and not r['errors'] and not r['cdpExceptions'] else 'HOLD_OBSERVER_INCOMPLETE_OR_ERROR'
 except Exception as e:
  r['errors'].append(str(e));r['outcome']='HOLD'
  try:r['failureDataset']=ds();cap('error-observed')
  except:pass
 finally:browser.close();server.shutdown()
(out/'receipt.json').write_text(json.dumps(r,ensure_ascii=False,indent=2));print(json.dumps({k:v for k,v in r.items()if k not in ('overviewDataset','failureDataset')},ensure_ascii=False));sys.exit(1 if r['errors']or r['outcome']!='DIAGNOSTIC_CAPTURE_COMPLETE'else 0)
