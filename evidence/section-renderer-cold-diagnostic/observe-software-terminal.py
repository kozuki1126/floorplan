"""Diagnostic-only observation of natural software-fast candidate settling. Never activates clipping or admits strict UI smoke."""
import argparse,hashlib,json,threading,http.server,socketserver,functools,time,re,traceback
from pathlib import Path
from playwright.sync_api import sync_playwright
p=argparse.ArgumentParser();p.add_argument('dist',type=Path);p.add_argument('--source-root',type=Path,required=True);p.add_argument('--expected-build',required=True);p.add_argument('--out',type=Path,required=True);a=p.parse_args()
sha=lambda f:hashlib.sha256(f.read_bytes()).hexdigest()
assert a.expected_build=='a05c7336976918eae6adc087d71b8ead0a3f4df494df6c6f78b0ac49844b2f14'==sha(a.dist/'index.html') and a.dist.resolve()==(a.source_root/'dist').resolve()
pins={'src/components/ThreePreview.tsx':'66d7f05fd4ef0db2ecaebfb0a818697bea9ffe3bd79953621e99cd2652d2afd2','src/components/ViewPanel.tsx':'0e0868c44e66808e2cebae956c79c3ab8794b95a6cc79919dcdff01afffa8d07','src/components/ViewSectionBoxControls.tsx':'6df6229b3c60fbd22b249ba50de93800dd361cb1da7dda770cdd8ff2d1f9481c','src/components/ViewSectionBoxControls.css':'b97830ed8807fdd177ffe2434e8eb6989fc3443b1cf3755d7bc727dbbee5d627','src/App.tsx':'de302073ae66617edbd54a9ffeaf4a032d1bd1bca339d59cccd3bb5d6407e33d'}
for f,h in pins.items():assert sha(a.source_root/f)==h
inp=Path('/workspace/scratch/ccdb7c42ce26/sidebar-identity-proof/qa-inputs/default-empty.json');assert sha(inp)=='cd23272ba1583fec505d20a439aae2bfd3b2e3a9767ca7db02bf968fb3f74468'
def canon(f):d=json.loads(f.read_text());d.pop('updatedAt',None);return d
original=canon(inp);assert original['project']['frontage']==9 and original['project']['depth']==14 and all(not original[k]for k in ('fixtures','walls','openings','ceilings','assets','zones'))
initial=original['viewSettings']['sectionBox'];keys=['minX','maxX','minY','maxY','minZ','maxZ'];assert initial=={'enabled':False,'minX':-100,'maxX':100,'minY':-1,'maxY':20,'minZ':-100,'maxZ':100}
out=a.out.resolve();out.mkdir(parents=True,exist_ok=False)
report={'scope':'diagnostic-only natural software-fast program terminal observation, original strict clipping HOLD remains; no clip, no native GPU/hardware or physical certification','build':a.expected_build,'inputSha':sha(inp),'sourcePins':pins,'clock':'2026-12-25T13:35:00.000Z','viewport':[1440,900],'checks':{},'errors':[],'consoleErrors':[],'exports':{},'states':{},'timeline':[],'strictSectionAdmission':False,'clippingExecuted':False,'outcome':'DIAGNOSTIC_HOLD'}
def ck(k,v,d=None):
 report['checks'][k]=bool(v)
 assert v,(k,d)
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*_):pass
srv=socketserver.TCPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(a.dist.resolve())));threading.Thread(target=srv.serve_forever,daemon=True).start()
with sync_playwright()as pw:
 browser=pw.chromium.launch(executable_path='/tmp/gk-chromium/chromium',args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'],headless=True);ctx=browser.new_context(viewport={'width':1440,'height':900},device_scale_factor=1,accept_downloads=True,reduced_motion='reduce');page=ctx.new_page();page.clock.set_fixed_time(report['clock']);page.set_default_timeout(25000)
 page.on('pageerror',lambda e:report['errors'].append(str(e)));page.on('console',lambda m:report['consoleErrors'].append(m.text)if m.type=='error'else None)
 canvas=page.locator('canvas[aria-label="店舗3Dプレビュー"]');panel=page.locator('.three-panel')
 def btn(s):return page.get_by_role('button',name=s,exact=True)
 def tab(s):page.get_by_role('tab',name=s,exact=True).click()
 def save(label,name):
  tab('出力')
  with page.expect_download(timeout=60000)as dl:page.get_by_role('button',name=re.compile('^'+re.escape(label))).click()
  f=out/name;dl.value.save_as(str(f));report['exports'][name]={'sha256':sha(f),'bytes':f.stat().st_size};return f
 def normal(tag):return {ext:save(label,tag+'.'+ext)for label,ext in [('JSON プロジェクト保存','json'),('SVG図面','svg'),('DXF','dxf'),('什器表CSV','csv'),('面積表CSV','zones.csv'),('仕様根拠CSV','spec.csv')]}
 def ds():return canvas.evaluate('e=>({...e.dataset})')
 def strict_initial(d):
  return (d.get('qualityBuildStage')=='rendered' and d.get('candidateProgramValidation')=='pass' and d.get('requestedQualityKey')==d.get('renderedQualityKey') and bool(d.get('renderedQualityKey')) and not d.get('qualityFallback') and d.get('candidateProgramCountDelta')=='0' and d.get('candidatePreparedProgramCount')==d.get('candidateRenderedProgramCount') and 0<float(d.get('candidateProgramStabilizationMs','inf'))<=3000 and int(d.get('candidateProgramStabilizationFrameCount','999'))<=6 and int(d.get('candidateProgramStableFrameCount','0'))>=2 and int(d.get('drawCalls','0'))>0 and int(d.get('renderedTriangles','0'))>0 and int(d.get('fastBuiltinRequestedCount','0'))==0)

 def terminal(d):
  return d.get('qualityBuildStage') in ('rendered','failed','cancelled') or d.get('candidateProgramValidation') in ('fail','degraded-baseline')
 def software_pass(d):
  return (d.get('webglRendererClass')=='software' and d.get('qualityFallback')=='software-webgl-fast'
      and d.get('qualityBuildStage')=='rendered' and d.get('candidateProgramValidation')=='pass'
      and d.get('requestedQualityKey')==d.get('renderedQualityKey')=='viewing:fast:work'
      and d.get('candidateProgramCountDelta')=='0' and d.get('candidatePreparedProgramCount')==d.get('candidateRenderedProgramCount')
      and 0<float(d.get('candidateProgramStabilizationMs','inf'))<=3000
      and int(d.get('candidateProgramStabilizationFrameCount','999'))<=6
      and int(d.get('candidateProgramStableFrameCount','0'))>=2
      and int(d.get('drawCalls','0'))>0 and int(d.get('renderedTriangles','0'))>0
      and int(d.get('fastBuiltinRequestedCount','0'))==0 and panel.get_attribute('aria-busy')=='false')
 try:
  page.goto('http://127.0.0.1:'+str(srv.server_address[1]));tab('出力');page.locator('input[type=file][accept*="json"]').set_input_files(str(inp));btn('読み込んで置き換える').click();page.locator('button[data-group-value=plan]').click()
  before=normal('before');ck('initial-json-exact',canon(before['json'])==original);ck('no-early-webgl',canvas.count()==0)
  page.locator('button[data-group-value=viewing]').click();page.wait_for_function("document.querySelector('#interaction-mode-status strong')?.textContent==='編集保護'")
  page.locator('button[data-group-value=three]').click();canvas.wait_for(state='visible')
  canvas.evaluate("""e=>{window.qaSectionCanvas=e;window.qaSectionLost=0;e.addEventListener('webglcontextlost',()=>{window.qaSectionLost++})}""")

  start=time.monotonic();prev=None;last={}; terminal_seen=None
  # Outer observation deadline is identical to original smoke. Do not interrupt on software-webgl-fast
  # alone because that is a declared route, not a program-proof terminal. Never extend engine 3s/6-frame bound.
  while time.monotonic()-start<35:
   page.wait_for_timeout(150);last=ds()
   key=tuple(last.get(x)for x in ('qualityBuildStage','qualityFallback','candidateProgramValidation','candidateProgramStabilizationFrameCount','candidateProgramStableFrameCount','candidatePreparedProgramCount','candidateRenderedProgramCount','candidateProgramStabilizationMs','requestedQualityKey','renderedQualityKey','shaderProgramCount'))
   if key!=prev:
    report['timeline'].append({'observerElapsedMs':round((time.monotonic()-start)*1000,1),'dataset':last,'busy':panel.get_attribute('aria-busy')})
    prev=key
   if terminal(last):
    # For real pass wait only until pending UI state is released. Fail/cancel is terminal immediately.
    if last.get('qualityBuildStage')!='rendered' or panel.get_attribute('aria-busy')=='false':
     terminal_seen=last;break
  report['terminalDataset']=terminal_seen
  report['lastDataset']=last
  report['strictWouldPassOriginal']=bool(terminal_seen and strict_initial(terminal_seen))
  report['softwareFastProof']=bool(terminal_seen and software_pass(terminal_seen))
  report['sceneBuildIndependent']={k:last.get(k)for k in ('sceneBuildBudgetStatus','sceneBuildCpuMs','sceneBuildWallMs','sceneBuildMaximumJobMs','sceneBuildMaximumJobId','sceneBuildJobCount','sceneBuildJobProfile')}
  report['sameCanvasNoContextLoss']=canvas.evaluate('e=>window.qaSectionCanvas===e&&window.qaSectionLost===0')
  report['observerBudgetSeconds']=35;report['engineGate']={'maxFrames':6,'budgetMs':3000,'consecutiveStableFrames':2}
  page.screenshot(path=str(out/'diagnostic-terminal.png'),caret='initial');canvas.screenshot(path=str(out/'diagnostic-canvas.png'),caret='initial')
  # Do not press section control, top view, or any camera UI. No clip or changed viewSettings.
  # Return to ordinary 2D to verify normal document and all six exports after the observed terminal.
  page.locator('button[data-group-value=plan]').click();after=normal('after')
  ck('restore-json-exact',canon(after['json'])==original)
  for ext in before:ck('raw-normal-before-after-'+ext,before[ext].read_bytes()==after[ext].read_bytes())
  ck('no-runtime-errors',not report['errors']and not report['consoleErrors'],report['consoleErrors'])
  ck('same-context',report['sameCanvasNoContextLoss'])
  report['outcome']='DIAGNOSTIC_SOFTWARE_FAST_PROGRAM_PASS_ONLY' if report['softwareFastProof'] else 'DIAGNOSTIC_TERMINAL_HOLD_OR_UNOBSERVED'
 except Exception as e:
  report['errors'].append(str(e));report['traceback']=traceback.format_exc()
  try:page.screenshot(path=str(out/'diagnostic-HOLD.png'),caret='initial')
  except Exception:pass
 finally:
  ctx.close();browser.close();srv.shutdown();srv.server_close();(out/'receipt.json').write_text(json.dumps(report,ensure_ascii=False,indent=2))
print(report['outcome'],report['errors']);raise SystemExit(0 if report['outcome']=='DIAGNOSTIC_SOFTWARE_FAST_PROGRAM_PASS_ONLY'else 2)
