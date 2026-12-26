"""Public ordinary 3D smoke of adopted section controls, empty exact authored floor; software WebGL only."""
import argparse,hashlib,json,copy,threading,http.server,socketserver,functools,time,re,traceback
from pathlib import Path
from PIL import Image
import numpy as np
from playwright.sync_api import sync_playwright,expect
p=argparse.ArgumentParser();p.add_argument('dist',type=Path);p.add_argument('--source-root',type=Path,required=True);p.add_argument('--expected-build',required=True);p.add_argument('--out',type=Path,required=True);a=p.parse_args()
sha=lambda f:hashlib.sha256(f.read_bytes()).hexdigest()
assert a.expected_build=='a05c7336976918eae6adc087d71b8ead0a3f4df494df6c6f78b0ac49844b2f14'==sha(a.dist/'index.html') and a.dist.resolve()==(a.source_root/'dist').resolve()
pins={'src/components/ThreePreview.tsx':'66d7f05fd4ef0db2ecaebfb0a818697bea9ffe3bd79953621e99cd2652d2afd2','src/components/ViewPanel.tsx':'0e0868c44e66808e2cebae956c79c3ab8794b95a6cc79919dcdff01afffa8d07','src/components/ViewSectionBoxControls.tsx':'6df6229b3c60fbd22b249ba50de93800dd361cb1da7dda770cdd8ff2d1f9481c','src/components/ViewSectionBoxControls.css':'b97830ed8807fdd177ffe2434e8eb6989fc3443b1cf3755d7bc727dbbee5d627','src/App.tsx':'de302073ae66617edbd54a9ffeaf4a032d1bd1bca339d59cccd3bb5d6407e33d'}
for f,h in pins.items():assert sha(a.source_root/f)==h
inp=Path('/workspace/scratch/ccdb7c42ce26/sidebar-identity-proof/qa-inputs/default-empty.json');assert sha(inp)=='cd23272ba1583fec505d20a439aae2bfd3b2e3a9767ca7db02bf968fb3f74468'
def canon(f):d=json.loads(f.read_text());d.pop('updatedAt',None);return d
original=canon(inp);assert original['project']['frontage']==9 and original['project']['depth']==14 and all(not original[k]for k in ('fixtures','walls','openings','ceilings','assets','zones'))
initial=original['viewSettings']['sectionBox'];keys=['minX','maxX','minY','maxY','minZ','maxZ'];assert initial=={'enabled':False,'minX':-100,'maxX':100,'minY':-1,'maxY':20,'minZ':-100,'maxZ':100}
configured={**initial,'maxX':4.5};cut={**configured,'enabled':True}
out=a.out.resolve();out.mkdir(parents=True,exist_ok=False)
report={'scope':'ordinary adopted section UI clipping smoke only; initial strict candidate renderer gate and retained-frame observation separate; no hardware/native model, GPU or installation certification','build':a.expected_build,'inputSha':sha(inp),'sourcePins':pins,'clock':'2026-12-25T13:35:00.000Z','viewport':[1440,900],'checks':{},'errors':[],'consoleErrors':[],'exports':{},'states':{},'outcome':'HOLD'}
def ck(k,v,d=None):
 report['checks'][k]=bool(v)
 assert v,(k,d)
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*_):pass
srv=socketserver.TCPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(a.dist.resolve())));threading.Thread(target=srv.serve_forever,daemon=True).start()
with sync_playwright()as pw:
 browser=pw.chromium.launch(executable_path='/tmp/gk-chromium/chromium',args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'],headless=True);ctx=browser.new_context(viewport={'width':1440,'height':900},device_scale_factor=1,accept_downloads=True,reduced_motion='reduce');page=ctx.new_page();page.clock.set_fixed_time(report['clock']);page.set_default_timeout(25000)
 page.on('pageerror',lambda e:report['errors'].append(str(e)));page.on('console',lambda m:report['consoleErrors'].append(m.text)if m.type=='error'else None)
 canvas=page.locator('canvas[aria-label="店舗3Dプレビュー"]');panel=page.locator('.three-panel');card=page.locator('[data-role=view-section-box-controls]');enable=card.get_by_role('checkbox',name='断面を有効化',exact=True);summary=card.locator('summary');numbers=card.locator('input[type=number]')
 def btn(s):return page.get_by_role('button',name=s,exact=True)
 def tab(s):page.get_by_role('tab',name=s,exact=True).click()
 def save(label,name):
  tab('出力')
  with page.expect_download(timeout=60000)as dl:page.get_by_role('button',name=re.compile('^'+re.escape(label))).click()
  f=out/name;dl.value.save_as(str(f));report['exports'][name]={'sha256':sha(f),'bytes':f.stat().st_size};return f
 def normal(tag):return {ext:save(label,tag+'.'+ext)for label,ext in [('JSON プロジェクト保存','json'),('SVG図面','svg'),('DXF','dxf'),('什器表CSV','csv'),('面積表CSV','zones.csv'),('仕様根拠CSV','spec.csv')]}
 def verify_doc(tag,box):
  f=save('JSON プロジェクト保存',tag+'.json');want=copy.deepcopy(original);want['viewSettings']['sectionBox']=dict(box)
  ck(tag+'-canonical-exact',canon(f)==want);tab('表示');card.wait_for(state='visible')
 def scroll_to(q):
  for _ in range(10):
   m=q.evaluate("""e=>{const p=document.querySelector('#right-tabpanel'),r=e.getBoundingClientRect(),b=p.getBoundingClientRect();return {top:r.top,bottom:r.bottom,pTop:b.top,pBottom:b.bottom,pX:b.x,pW:b.width,pH:b.height,scroll:p.scrollTop,max:p.scrollHeight-p.clientHeight}}""")
   if m['top']>=m['pTop']and m['bottom']<=m['pBottom']:break
   delta=m['top']-m['pTop']-8 if m['top']<m['pTop']else m['bottom']-m['pBottom']+8
   delta=round(max(0,min(m['max'],m['scroll']+delta))-m['scroll'])
   if not delta:break
   page.mouse.move(m['pX']+m['pW']/2,m['pTop']+min(100,m['pH']/2));page.mouse.wheel(0,delta);page.wait_for_timeout(180)
  m=q.evaluate("""e=>{const p=document.querySelector('#right-tabpanel'),r=e.getBoundingClientRect(),b=p.getBoundingClientRect();return r.top>=b.top-.5&&r.bottom<=b.bottom+.5}""");assert m,'actual control not reachable by ordinary wheel'
 def click(q):
  scroll_to(q);q.click()
 def open_off():
  if summary.count()and not summary.locator('xpath=..').evaluate('e=>e.open'):click(summary)
 def all_values(tag,box):
  if box['enabled']:expect(enable).to_be_checked();ck(tag+'-all-active-visible',summary.count()==0)
  else:expect(enable).not_to_be_checked();open_off()
  expect(numbers).to_have_count(6)
  for i,k in enumerate(keys):
   expect(numbers.nth(i)).to_be_visible();expect(numbers.nth(i)).to_have_value(str(box[k]))
  ck(tag+'-six-exact',[float(numbers.nth(i).input_value())for i in range(6)]==[float(box[k])for k in keys])
 def ds():return canvas.evaluate('e=>({...e.dataset})')
 def strict_initial(d):
  return (d.get('qualityBuildStage')=='rendered' and d.get('candidateProgramValidation')=='pass' and d.get('requestedQualityKey')==d.get('renderedQualityKey') and bool(d.get('renderedQualityKey')) and not d.get('qualityFallback') and d.get('candidateProgramCountDelta')=='0' and d.get('candidatePreparedProgramCount')==d.get('candidateRenderedProgramCount') and 0<float(d.get('candidateProgramStabilizationMs','inf'))<=3000 and int(d.get('candidateProgramStabilizationFrameCount','999'))<=6 and int(d.get('candidateProgramStableFrameCount','0'))>=2 and int(d.get('drawCalls','0'))>0 and int(d.get('renderedTriangles','0'))>0 and int(d.get('fastBuiltinRequestedCount','0'))==0)
 def stable_ready(initial_gate=False):
  prev=None;stable=0;last={};start=time.monotonic()
  while time.monotonic()-start<35:
   page.wait_for_timeout(350);last=ds()
   if last.get('qualityBuildStage')=='failed' or last.get('qualityFallback') or last.get('candidateProgramValidation')in ('fail','degraded-baseline'):break
   ready=last.get('qualityBuildStage')=='rendered'and last.get('requestedQualityKey')==last.get('renderedQualityKey')and panel.get_attribute('aria-busy')=='false' and not last.get('qualityFallback')
   k=(last.get('qualityBuildStage'),last.get('renderedQualityKey'),last.get('shaderProgramCount'),last.get('drawCalls'),last.get('renderedTriangles'),last.get('cameraFrameSafe'),last.get('cameraFrameReason'),last.get('cameraFrameHorizontalMarginNdc'),last.get('cameraFrameVerticalMarginNdc'))
   stable=stable+1 if k==prev else 0;prev=k
   if ready and stable>=2 and (not initial_gate or strict_initial(last)):return last
  report['lastUnsettledDataset']=last
  raise AssertionError(('ordinary strict readiness unavailable',initial_gate,last))
 def camera_state(d):
  return {k:d.get(k)for k in ('cameraFramed','cameraFrameSafe','cameraFrameHorizontalMarginNdc','cameraFrameVerticalMarginNdc','cameraFrameReason','cameraUserAdjusted','cameraOverviewLock')}
 def capture(tag,box,anchor=None):
  all_values(tag,box);d=stable_ready();state=camera_state(d);rect=canvas.bounding_box()
  ck(tag+'-same-context',canvas.evaluate('e=>window.qaSectionCanvas===e&&window.qaSectionLost===0'))
  ck(tag+'-safe-frame',state['cameraFrameSafe']=='true'and state['cameraFramed']=='true'and btn('上面表示').get_attribute('aria-pressed')=='true')
  if anchor:
   ck(tag+'-public-camera-audit-exact',state==anchor['cameraAudit'] and rect==anchor['canvasRect'])
  page.mouse.move(4,4);page.wait_for_timeout(200)
  full=out/(tag+'-full.png');shot=out/(tag+'-canvas.png');page.screenshot(path=str(full),caret='initial');canvas.screenshot(path=str(shot),caret='initial')
  after=ds();ck(tag+'-capture-audit-exact',camera_state(after)==state and canvas.bounding_box()==rect)
  report['states'][tag]={'dataset':d,'cameraAudit':state,'canvasRect':rect,'fullSha256':sha(full),'canvasSha256':sha(shot),'sectionBox':dict(box),'scope':'retained ordinary frame; no fresh candidate shader proof claimed'}
  return report['states'][tag]
 try:
  page.goto('http://127.0.0.1:'+str(srv.server_address[1]));tab('出力');page.locator('input[type=file][accept*="json"]').set_input_files(str(inp));btn('読み込んで置き換える').click();page.locator('button[data-group-value=plan]').click()
  before=normal('before');ck('initial-json-exact',canon(before['json'])==original);ck('no-early-webgl',canvas.count()==0)
  page.locator('button[data-group-value=viewing]').click();page.wait_for_function("document.querySelector('#interaction-mode-status strong')?.textContent==='編集保護'")
  page.locator('button[data-group-value=three]').click();canvas.wait_for(state='visible')
  canvas.evaluate("""e=>{window.qaSectionCanvas=e;window.qaSectionLost=0;e.addEventListener('webglcontextlost',()=>{window.qaSectionLost++})}""")
  start=stable_ready(True);report['strictInitialDataset']=start;ck('strict-initial-ordinary-render',strict_initial(start))
  btn('上面表示').click();tab('表示');card.wait_for(state='visible');anchor=capture('A0-off-original',initial)
  # Actual public off preconfiguration, no clip while disabled.
  q=numbers.nth(1);scroll_to(q);q.fill('4.5');q.blur()
  capture('A-preconfigured-off',configured,anchor);verify_doc('A-preconfigured-off',configured)
  # Enable by existing native checkbox. No camera change or private render.
  click(enable.locator('xpath=..'));capture('B-on',cut,anchor);verify_doc('B-on',cut)
  click(enable.locator('xpath=..'));capture('A1-disabled',configured,anchor);verify_doc('A1-disabled',configured)
  open_off();q=numbers.nth(1);scroll_to(q);q.fill('100');q.blur()
  capture('A2-restored',initial,anchor);verify_doc('A2-restored',initial)
  a0=out/'A0-off-original-canvas.png'
  for tag in ('A-preconfigured-off','A1-disabled','A2-restored'):
   ck(tag+'-full-canvas-byte-exact',a0.read_bytes()==(out/(tag+'-canvas.png')).read_bytes())
  A=np.asarray(Image.open(a0).convert('RGB'));B=np.asarray(Image.open(out/'B-on-canvas.png').convert('RGB'));ck('canvas-shape-exact',A.shape==B.shape)
  h,w=A.shape[:2];dy0,dy1=round(.40*h),round(.60*h);left=(round(.35*w),round(.45*w));right=(round(.55*w),round(.65*w))
  LA=A[dy0:dy1,left[0]:left[1]];LB=B[dy0:dy1,left[0]:left[1]];RA=A[dy0:dy1,right[0]:right[1]];RB=B[dy0:dy1,right[0]:right[1]]
  # Before execution, source top camera points down with up=-Z and screen right=+X.
  # These full rectangles are fixed fractional canvas landmarks, not diff-chosen masks.
  changes=float(np.mean(np.any(RA!=RB,axis=2)));report['clipImageOracle']={'leftFixedRect':[left[0],dy0,left[1],dy1],'rightFixedRect':[right[0],dy0,right[1],dy1],'rightChangedFraction':changes,'leftExact':bool(np.array_equal(LA,LB)),'sourceTopOrientation':'screen right=+X; maxX4.5 in 9m empty centered floor'}
  ck('left-retained-landmark-nonblank',len(np.unique(LA.reshape(-1,3),axis=0))>=4);ck('right-clipped-landmark-nonblank',len(np.unique(RA.reshape(-1,3),axis=0))>=4)
  ck('left-retained-landmark-pixel-exact',np.array_equal(LA,LB));ck('right-half-clip-meaningful-change',changes>=.50)
  page.locator('button[data-group-value=plan]').click();after=normal('after')
  ck('restore-json-exact',canon(after['json'])==original)
  for ext in before:ck('raw-normal-before-after-'+ext,before[ext].read_bytes()==after[ext].read_bytes())
  ck('no-runtime-errors',not report['errors']and not report['consoleErrors'],report['consoleErrors'])
  report['outcome']='STRICT_INITIAL_AND_RETAINED_SECTION_SMOKE_PASS'
 except Exception as e:
  report['errors'].append(str(e));report['traceback']=traceback.format_exc()
  try:page.screenshot(path=str(out/'HOLD.png'),caret='initial')
  except Exception:pass
 finally:
  ctx.close();browser.close();srv.shutdown();srv.server_close();(out/'receipt.json').write_text(json.dumps(report,ensure_ascii=False,indent=2))
print(report['outcome'],report['errors']);raise SystemExit(0 if report['outcome']!='HOLD'else 2)
