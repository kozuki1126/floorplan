"""NKB25 exact source one-shot native direct diagnostic, query only. No strict qualification.
Run only after coordinator GPU release, no camera/GLB operations.
"""
import argparse,hashlib,json,threading,http.server,socketserver,functools,time,base64,math,traceback
from pathlib import Path
from playwright.sync_api import sync_playwright
p=argparse.ArgumentParser();p.add_argument('dist',type=Path);p.add_argument('--expected-build',required=True);p.add_argument('--source-root',type=Path,required=True);p.add_argument('--reference',type=Path,required=True);p.add_argument('--reference-sha',required=True);p.add_argument('--output',type=Path,required=True);a=p.parse_args()
sha=lambda f:hashlib.sha256(f.read_bytes()).hexdigest()
dist=a.dist.resolve();out=a.output.resolve();source=a.source_root.resolve();reference=a.reference.resolve()
assert a.expected_build=='435c56832c2c1b581cc4fb2d37efaa896a2ddebd0b81e312d7dd7e6210f15257' and sha(dist/'index.html')==a.expected_build
assert sha(source/'src/components/ThreePreview.tsx')=='d8e71566f1241542475f84db6fe86cab4909abfcddb3425bf02647240e2bb1ff'
assert sha(source/'src/lib/nativeDirectImportTrace.ts')=='789534ab9d331149b27538c0c87d2fec734eec5af96dc5ecca79d9a46fb16b12'
assert sha(source/'src/lib/nativeDirectImportTrace.test.ts')=='8658911421b9556e955c2e7b00c72d9aa54d83a08091d4e0bc207314495cbc89'
assert sha(reference)==a.reference_sha and a.reference_sha in ('d12ee6e4c609ca14d21f00448295171877d7a39b6739bf57da599e5128d0036a','e5e58e0f5fb2c102c5056fc69f12846f1d1f44035853aa361e84e67166042ca7')
manifest=source/'assets/samples/bakery-nkb120-display-trial.json'
assert sha(manifest)=='a563d11608beab1014868fd20e0e4426bb3851146f29c9ce3f4569289d44ec2b'
PID='aichi-display-nkb120-back-open-box-shelf-reference'
GLBS={'near':('a5844ca1e882d5d2708710f1dfa8aeb12e9d6836f7288e1a03933b9cd8ef622a',63396),'mid':('b478a697971297e93ea00298f3ba18ba08cb1a8f26bb36405c1d18361d3eca20',50460),'far':('b231a0ab9b07b414a3a443c0cf5d0ba1c91dbf8f18cc8de9cff8ee6003646895',32452)}
for lod,(h,n) in GLBS.items():
 f=source/'src/assets/builtin'/f'{PID}-v0.1.1-{lod}.glb';assert sha(f)==h and f.stat().st_size==n
expected=json.loads(reference.read_text())
assert expected['project']['id']=='business-sample-bakery-nkb120-display-trial' and len(expected['fixtures'])==11 and len(expected['walls'])==0 and len(expected['openings'])==0 and len(expected['zones'])==4 and len(expected['project']['planningReference']['gaps'])==8
targets=sorted([f for f in expected['fixtures'] if f.get('assetPresetId')==PID],key=lambda f:f['id']);assert len(targets)==2;target=targets[0]
assert [[f[k] for k in ('x','y','width','depth','height','rotation')] for f in targets]==[[5.25,7.4,1.2,.6,1.5,180],[5.25,9.6,1.2,.6,1.5,180]] and all(f.get('placementMode')=='floor' and 'supportFixtureId' not in f for f in targets)
skip_ids=[]
expected_counts={'fastBuiltinRequestedCount':'11','fastBuiltinReadyCount':'11','fastBuiltinFailedCount':'0','fastBuiltinTriangles':'4748','fastBuiltinSourceTriangles':'4744','fastBuiltinTransparentMeshes':'2','fastBuiltinDraws':'64','fastBuiltinBytes':'336412','fastBuiltinProofWebglError':'0','fastBuiltinProofContextLost':'false','fastBuiltinBudgetSkippedCount':'0'}
out.mkdir(parents=True,exist_ok=False)
r={'lane':'native-direct-diagnostic','mode':'query-only measurement, ordinary viewing:fast:work, no extra export/camera, never strict performance qualification','build':a.expected_build,'referenceSha':a.reference_sha,'manifestSha':sha(manifest),'sourceGlbHashesAndBytes':GLBS,'errors':[],'consoleErrors':[],'cdpExceptions':[],'dataset':None,'strictAppGatePass':False,'strictIndependentBoundedPass':False,'scope':'runtime SWIFTSHADER only; separate Near GLB audit not executed; no installation, support or hardware certification'}
def canonical(d):
 # Only the established top-level save timestamp can differ from independent
 # input exported earlier. All model/project/asset/planning/view fields must match.
 return {k:v for k,v in d.items() if k!='updatedAt'}
def numeric(v):
 try:return float(v) if math.isfinite(float(v)) else None
 except (ValueError,TypeError):return None
def native_exact(ds):
 try:
  if ds.get('webglRendererClass')!='software' or ds.get('fastBuiltinVariant')!='authenticated-native-lambert' or ds.get('importedModelRequestCount')!='11' or ds.get('importedModelAcceptedCount')!='11':return False
  if not all(ds.get(k)==v for k,v in expected_counts.items()):return False
  if sorted(json.loads(ds.get('fastBuiltinBudgetSkippedFixtureIds','[]')))!=skip_ids or target['id'] in skip_ids or json.loads(ds.get('fastBuiltinDuplicateFixtureIds','[]')):return False
  # Existing mixed native admission may be direct (no batch state) or actual
  # committed batch. Neither branch bypasses positive real proof timing/GL.
  v=numeric(ds.get('fastBuiltinProofRenderMs'))
  if v is None or v<=0:return False
  state=ds.get('fastBuiltinBatchState')
  proof=json.loads(ds.get('fastBuiltinBatchProof','{}'))
  if state is None:return not proof
  return state=='committed' and proof.get('roots')==11 and proof.get('expectedMeshes')==proof.get('observedMeshes') and proof.get('expectedNativeDraws')==proof.get('observedNativeDraws')==64 and proof.get('preGlError')==proof.get('postGlError')==0 and proof.get('contextLost') is False
 except (ValueError,TypeError,KeyError):return False
def strict_app(ds):
 return native_exact(ds) and ds.get('qualityBuildStage')=='rendered' and ds.get('candidateProgramValidation')=='pass' and ds.get('requestedQualityKey')==ds.get('renderedQualityKey')=='viewing:fast:work' and ds.get('qualityFallback')!='baseline-program-stabilization'
def history(ds):
 return [h for h in json.loads(ds.get('candidateProgramAuditHistory','[]')) if h.get('key')=='viewing:fast:work' and h.get('stage')=='fast']
def sync_exact(ds):
 try:
  v=json.loads(ds.get('coldShadowLightStateSync','{}'))
  if v.get('state')!='synchronized-no-draw' or v.get('reason')!='empty-root-live-light-state' or v.get('key')!='viewing:fast:work' or v.get('stage')!='fast' or v.get('revision')!='185' or v.get('materialsPrepared')!=0:return False
  before=v.get('before');after=v.get('after')
  if before!=after or not isinstance(before,dict):return False
  if set(before)!=set(['programIds','frame','calls','triangles','lines','points','geometries','textures']):return False
  ids=before.get('programIds')
  if not isinstance(ids,list) or not all(type(n)is int and n>=0 for n in ids) or len(set(ids))!=len(ids):return False
  if not all(type(before[k])is int and before[k]>=0 for k in ('frame','calls','triangles','lines','points','geometries','textures')):return False
  elapsed=numeric(v.get('elapsedMs'));first=numeric(ds.get('candidateFirstLiveRenderMs'))
  if elapsed is None or first is None or elapsed<0 or elapsed>first:return False
  g=v.get('generation');dg=ds.get('qualityTransitionGeneration')
  if g is not None:return dg is not None and str(g)==dg
  # The existing optimistic editing→viewing requested detailed, then software
  # fallback selects fast; pending.transitionGeneration is deliberately absent
  # when its key differs from that optimistic key. Fresh one-swap receipt only.
  return isinstance(ds.get('qualityTransitionKey'),str) and ds['qualityTransitionKey'].endswith('viewing:detailed:work') and ds.get('qualityFallback')=='software-webgl-fast'
 except (ValueError,TypeError,KeyError):return False
# Record the actual DOM attributes as written by the isolated source. CDP DOM
# events are observational only; do not inject observers, cache, fake data or draws.
latest={'nativeDirectImportTrace':None,'nativeDirectImportActive':None}
last_nonnull_active=None
attr_names={'data-native-direct-import-trace':'nativeDirectImportTrace','data-native-direct-import-active':'nativeDirectImportActive'}
history_entries=0;poll_entries=0;observed_start=time.monotonic()
event_file=(out/'native-trace-events.ndjson').open('x',encoding='utf-8')
poll_file=(out/'native-trace-polls.ndjson').open('x',encoding='utf-8')
def decode(v):
 try:return json.loads(v) if isinstance(v,str) else v
 except (TypeError,ValueError):return None
def store_trace(kind, value):
 global last_nonnull_active
 if kind not in latest:return
 incoming=decode(value);previous=latest[kind]
 # DOM and polling are separate observations. Never overwrite a more complete
 # cumulative trace with an older attribute event. Raw NDJSON retains both.
 if kind=='nativeDirectImportTrace':
  if isinstance(previous,dict) and isinstance(incoming,dict):
   if previous.get('finished') and not incoming.get('finished'):return
   if len(incoming.get('rows',[]))<len(previous.get('rows',[])):return
   if len(incoming.get('rows',[]))==len(previous.get('rows',[])) and incoming.get('elapsedMs',0)<previous.get('elapsedMs',0):return
  if not isinstance(incoming,dict):return
 else:
  if isinstance(incoming,dict):
   if isinstance(last_nonnull_active,dict) and incoming.get('fixtureId')==last_nonnull_active.get('fixtureId') and len(incoming.get('events',[]))<len(last_nonnull_active.get('events',[])):return
   completed=(latest['nativeDirectImportTrace']or {}).get('rows',[])
   if incoming.get('fixtureId') in {x.get('fixtureId') for x in completed}:return
   last_nonnull_active=incoming
 latest[kind]=incoming
def persist_poll(ds):
 global poll_entries
 # Full last snapshot and capped raw trace changes. These are not timings.
 for key in latest:
  if key in ds:store_trace(key,ds[key])
 if poll_entries<128:
  poll_entries+=1
  poll_file.write(json.dumps({'hostElapsedMs':(time.monotonic()-observed_start)*1000,'dataset':ds},ensure_ascii=False,separators=(',',':'))+'\n');poll_file.flush()
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
srv=socketserver.TCPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(dist)));threading.Thread(target=srv.serve_forever,daemon=True).start()
def phase_summary(trace,active):
 expected_ids={f['id']for f in expected['fixtures']};rows=[];totals={};maxima={}
 spans={'decode':('decode-start','decoded'),'construct':('construct-start','constructed'),'prepare':('prepare-start','prepared'),'compile':('compile-start','compiled'),'attach':('attach-start','attached'),'context-before-render':('attached','context-checked'),'render':('render-start','render-returned'),'existing-gl-check':('gl-check-start','gl-check-returned'),'publish':('publish-start','published')}
 completed=(trace or {}).get('rows',[]) if isinstance(trace,dict) else []
 sources=list(completed)
 if isinstance(active,dict) and active.get('fixtureId') not in {x.get('fixtureId') for x in completed}:sources.append(active)
 for x in sources[:12]:
  events=x.get('events',[])[:24];by={e.get('phase'):e.get('atMs') for e in events};phases={};missing=[]
  for name,(first,last) in spans.items():
   lo,hi=by.get(first),by.get(last)
   if isinstance(lo,(int,float))and isinstance(hi,(int,float))and math.isfinite(lo)and math.isfinite(hi)and hi>=lo:
    dt=round(hi-lo,3);phases[name]=dt;totals[name]=totals.get(name,0)+dt
    if name not in maxima or dt>maxima[name]['ms']:maxima[name]={'ms':dt,'fixtureId':x.get('fixtureId')}
   elif first in by:missing.append(name)
  rows.append({'fixtureId':x.get('fixtureId'),'presetId':x.get('presetId'),'assetId':x.get('assetId'),'assetBytes':x.get('assetBytes'),'published':x.get('published') is True,'outcome':x.get('outcome'),'error':x.get('error'),'lastObservedPhase':events[-1].get('phase') if events else None,'lastObservedAtMs':events[-1].get('atMs') if events else None,'spansMs':phases,'startedButUnfinished':missing})
 ids=[x['fixtureId'] for x in rows];published=[x['fixtureId'] for x in rows if x['published']]
 return {'rows':rows,'sumMeasuredCompletedSpansMs':{k:round(v,3) for k,v in totals.items()},'largestMeasuredSpanByPhase':maxima,
  'expectedIds':sorted(expected_ids),'publishedIds':published,'unpublishedIds':sorted(expected_ids-set(published)),
  'uniqueExpectedIdsOnly':len(ids)==len(set(ids)) and set(ids)<=expected_ids,'traceComplete':bool(isinstance(trace,dict) and trace.get('finished') is True and set(published)==expected_ids and len(published)==11 and all(x['outcome']=='fulfilled' for x in rows) and not trace.get('truncated') and trace.get('diagnosticErrors')==0)}
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/tmp/gk-chromium/chromium',args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'],headless=True)
 c=b.new_context(viewport={'width':1440,'height':900},accept_downloads=True);page=c.new_page();page.set_default_timeout(25000)
 page.on('pageerror',lambda e:r['errors'].append(str(e)));page.on('console',lambda m:r['consoleErrors'].append(m.text) if m.type=='error' else None)
 cdp=c.new_cdp_session(page);cdp.on('Runtime.exceptionThrown',lambda e:r['cdpExceptions'].append(e));cdp.send('Runtime.enable')
 def attr(e):
  global history_entries
  k=attr_names.get(e.get('name'))
  if not k:return
  store_trace(k,e.get('value'))
  if history_entries<512:
   history_entries+=1;event_file.write(json.dumps({'hostElapsedMs':(time.monotonic()-observed_start)*1000,'nodeId':e.get('nodeId'),'attribute':e.get('name'),'value':e.get('value')},ensure_ascii=False,separators=(',',':'))+'\n');event_file.flush()
 cdp.on('DOM.attributeModified',attr);cdp.send('DOM.enable')
 def cap(name):
  f=out/(name+'.png');f.write_bytes(base64.b64decode(cdp.send('Page.captureScreenshot',{'format':'png','fromSurface':True})['data']))
  return {'name':f.name,'sha256':sha(f)}
 def doc(name):
  page.get_by_role('tab',name='出力').click()
  with page.expect_download(timeout=30000) as d:page.get_by_role('button',name='JSON プロジェクト保存',exact=False).click()
  f=out/name;d.value.save_as(str(f));return f,json.loads(f.read_text())
 try:
  print('native-direct diagnostic only',flush=True)
  page.goto('http://127.0.0.1:'+str(srv.server_address[1])+'/?diagnoseNativeImports=1')
  assert page.url.endswith('/?diagnoseNativeImports=1')
  page.get_by_role('tab',name='出力').click();menu=page.get_by_role('combobox',name='業態別設計サンプル')
  assert menu.locator('option').count()==25 and menu.locator('option[value="bakery-nkb120-display-trial"]').count()==1
  menu.select_option('bakery-nkb120-display-trial');page.get_by_role('button',name='選択中の業態サンプルを読み込む').click();page.get_by_role('button',name='読み込んで置き換える',exact=True).click()
  page.get_by_role('tab',name='編集').click();page.locator('button[data-group-value="plan"]').click();page.get_by_role('button',name='図面全体を表示').click()
  before,loaded=doc('loaded.json');r['loadedSha']=sha(before);r['loadedExactExceptTime']=canonical(loaded)==canonical(expected);assert r['loadedExactExceptTime']
  page.get_by_role('tab',name='編集').click();page.locator('button[data-group-value="plan"]').click();targetEl=page.locator('#floorplan-editor-fixture-'+target['id']);targetEl.focus();targetEl.press('Enter')
  canvas=page.locator('canvas[aria-label="店舗3Dプレビュー"]');assert canvas.count()==0
  view=page.locator('button[data-group-value="viewing"]');view.click();page.wait_for_function("document.querySelector('button[data-group-value=viewing]')?.getAttribute('aria-pressed')==='true'");assert canvas.count()==0
  r['viewFirstNoContext']=True
  root_node=cdp.send('DOM.getDocument',{'depth':0})['root']['nodeId']
  page.locator('button[data-group-value="three"]').click();canvas.wait_for();assert view.get_attribute('aria-pressed')=='true'
  # Register the live canvas node with CDP so attribute changes can be retained
  # even when a later locator evaluation is blocked. Not guaranteed if browser stalls.
  try:r['canvasDOMNodeId']=cdp.send('DOM.querySelector',{'nodeId':root_node,'selector':'canvas[aria-label="店舗3Dプレビュー"]'})['nodeId']
  except Exception as e:r['domRegistrationError']=str(e)
  start=time.monotonic()
  while time.monotonic()-start<40:
   page.wait_for_timeout(350)
   try:ds=canvas.evaluate('(e)=>({...e.dataset})',timeout=25000)
   except Exception as e:r['locatorTimeoutOrFailure']=str(e);break
   r['dataset']=ds;persist_poll(ds)
   if ds.get('candidateProgramAttribution') or ds.get('candidateProgramAttributionStatus'):raise AssertionError('shadow diagnostic also active')
   if ds.get('qualityBuildStage')=='failed' or ds.get('fastBuiltinBatchState')=='rolled-back':break
   tr=latest.get('nativeDirectImportTrace')
   if isinstance(tr,dict) and tr.get('finished') is True:break
  r['harnessWaitSeconds']=round(time.monotonic()-start,3)
  # At this same one-shot observation boundary, capture once. No re-render or
  # retry the native gate; image may be partial/HOLD.
  try:r['overview']=cap('native-direct-observed')
  except Exception as e:r['screenshotError']=str(e)
  if not r.get('locatorTimeoutOrFailure') and r.get('dataset') is not None:
   try:after,_=doc('after.json');r['documentByteInvariant']=before.read_bytes()==after.read_bytes()
   except Exception as e:r['afterExportError']=str(e)
  r['sourceByteInvariant']=sha(reference)==a.reference_sha and sha(manifest)==r['manifestSha']
 except Exception as e:
  r['errors'].append(str(e));r['exception']=traceback.format_exc()
  try:r['failureScreenshot']=cap('failure-observed')
  except Exception:pass
 finally:
  # Exiting closes the original context, not a repair/retry. Preserve latest
  # actual CDP observations even if the locator timed out.
  try:cdp.detach()
  except Exception:pass
  b.close();srv.shutdown();srv.server_close();event_file.close();poll_file.close()
r['nativeTrace']=latest['nativeDirectImportTrace'];r['nativeActive']=latest['nativeDirectImportActive'];r['lastObservedNonNullActive']=last_nonnull_active
# If an incomplete trace has a later non-null active row from either source,
# preserve it for summary; never infer completion from a cleared active field.
completed_ids={x.get('fixtureId') for x in (r['nativeTrace']or {}).get('rows',[])}
if r['nativeActive'] is None and isinstance(last_nonnull_active,dict) and last_nonnull_active.get('fixtureId') not in completed_ids:r['nativeActive']=last_nonnull_active
r['domAttributeEvents']=history_entries;r['pollSnapshotCount']=poll_entries
ds=r.get('dataset') or {};r['nativeExactObserved']=native_exact(ds);r['strictAppGateObserved']=strict_app(ds)
frames=numeric(ds.get('candidateProgramStabilizationFrameCount'));ms=numeric(ds.get('candidateProgramStabilizationMs'));stableframes=numeric(ds.get('candidateProgramStableFrameCount'))
r['boundedGateObserved']=bool(r['strictAppGateObserved'] and frames is not None and 1<=frames<=6 and ms is not None and ms<=3000 and stableframes is not None and stableframes>=2)
r['strictQualification']=False # instrumentation never qualifies timing/visual acceptance
r['coreShaderHistory']=history(ds);r['syncNoDrawObserved']=sync_exact(ds)
r['phaseSummary']=phase_summary(r['nativeTrace'],r['nativeActive'])
decision=(r['nativeTrace'] or {}).get('decision',{}) if isinstance(r['nativeTrace'],dict) else {}
r['direct11DecisionExact']=decision.get('path')=='direct' and decision.get('requested')==decision.get('accepted')==11 and decision.get('budgetModels')==12 and decision.get('budgetSkipped')==0 and decision.get('fullBudgetModelCount') is False
complete=bool(r['phaseSummary']['traceComplete'] and r['phaseSummary']['uniqueExpectedIdsOnly'] and r['direct11DecisionExact'] and r['nativeExactObserved'] and not r.get('locatorTimeoutOrFailure') and not r['errors'] and not r['cdpExceptions'])
r['outcome']='DIAGNOSTIC_COMPLETE_NOT_STRICT_QUALIFICATION' if complete else 'DIAGNOSTIC_PARTIAL_HOLD'
for name in ('native-trace-events.ndjson','native-trace-polls.ndjson'):r[name+'Sha256']=sha(out/name)
(out/'receipt.json').write_text(json.dumps(r,ensure_ascii=False,indent=2));print(json.dumps({'outcome':r['outcome'],'strictQualification':False,'decision':decision,'published':len(r['phaseSummary']['publishedIds']),'phaseTotal':r['phaseSummary']['sumMeasuredCompletedSpansMs'],'largestSpans':r['phaseSummary']['largestMeasuredSpanByPhase'],'active':r['nativeActive'],'locatorFailure':r.get('locatorTimeoutOrFailure'),'errors':r['errors']},ensure_ascii=False));raise SystemExit(0 if complete else 1)
