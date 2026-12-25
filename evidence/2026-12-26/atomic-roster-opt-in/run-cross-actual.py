"""Cross-industry, QA-only exact imported document actual A0/B1/B2. One cold ordinary arm; stop on A HOLD. Root slot only."""
import argparse,hashlib,json,threading,http.server,socketserver,functools,time,base64,math,traceback
from pathlib import Path
from playwright.sync_api import sync_playwright
p=argparse.ArgumentParser();p.add_argument('dist',type=Path);p.add_argument('--lane',required=True,choices=['A0','B1','B2']);p.add_argument('--sample',required=True,choices=['cafe-opaque5','convenience-open-chilled5']);p.add_argument('--expected-build',required=True);p.add_argument('--source-root',type=Path,required=True);p.add_argument('--reference',type=Path);p.add_argument('--reference-sha');p.add_argument('--output',type=Path,required=True);p.add_argument('--pins',type=Path,required=True);p.add_argument('--qa-doc',type=Path,required=True);p.add_argument('--qa-doc-sha',required=True);p.add_argument('--qa-receipt',type=Path,required=True);p.add_argument('--qa-receipt-sha',required=True);p.add_argument('--full-receipt',type=Path,required=True);p.add_argument('--full-receipt-sha',required=True);p.add_argument('--inspector-git-sha',required=True,choices=['b02ff9c5deb0b54d5cd2ad78641e1dc330a0be84','897d6fc02ec69c6a6187478d762d9a2a4da99394']);a=p.parse_args()
sha=lambda f:hashlib.sha256(f.read_bytes()).hexdigest()
dist=a.dist.resolve();out=a.output.resolve();source=a.source_root.resolve();reference=a.reference.resolve() if a.reference else None
assert sha(dist/'index.html')==a.expected_build
assert sha(a.pins)=='fe817b84eedcb2e7020b328428bbf95396ae832511adc32e245cbc3df44efafd'
assert sha(a.qa_doc)==a.qa_doc_sha and sha(a.qa_receipt)==a.qa_receipt_sha and sha(a.full_receipt)==a.full_receipt_sha
pin_document=json.loads(a.pins.read_text());case=pin_document['cases'][a.sample]
qa_doc=json.loads(a.qa_doc.read_text());qa_receipt=json.loads(a.qa_receipt.read_text());full_receipt=json.loads(a.full_receipt.read_text())
assert qa_receipt['case']==full_receipt['case']==a.sample and qa_receipt['qaDocSha']==a.qa_doc_sha and qa_receipt['sourceSha']==full_receipt['fullSha256'] and full_receipt['outcome']=='FULL_SOURCE_SAMPLE_SAVE_PASS' and not full_receipt['errors'] and not full_receipt['consoleErrors'] and full_receipt['sourceInvariant'] and full_receipt['documentByteInvariant']
assert qa_receipt['sourceSha']==sha(Path(qa_receipt['source'])) and qa_receipt['inputUnchanged'] and qa_receipt['pinManifestSha']==sha(a.pins)
assert qa_receipt['newProjectId']=='qa-exact-atomic-'+a.sample and qa_doc['project']['id']==qa_receipt['newProjectId'] and 'planningReference' not in qa_doc['project']
N=5;counts=case['expectedFar'];BYTES,RENDER_TRI,SOURCE_TRI,DRAWS,MESHES,BLEND=[counts[k] for k in ('bytes','renderTriangles','sourceTriangles','draws','meshes','transparentMeshes')]
source_hashes={'src/components/ThreePreview.tsx':'81b3791b381af666628d93bd28d730c4777b3a2d06ede7b25686630b2403a0b6','src/lib/exactAtomicRosterPilot.ts':'17b1a06e020f735ed02673fa9564bcfd7291518f83b9a219b365c26fa9647aa7','src/lib/atomicRosterExperiment.ts':'83d6522fd6133bce14443cd38fbc065a78cff2f2b79be80728821c5cb68d9279'}
def git_hash(f):
 b=f.read_bytes();return hashlib.sha1(b'blob '+str(len(b)).encode()+bytes([0])+b).hexdigest()
git_pins={'src/lib/atomicNativePreview.ts':'9325aa14b054c4df33c4ca508d72d4ccf8534877','src/lib/verifiedImportRegistry.ts':'6abf5e4edfbac837f8071ae4c49a299c526ac9db','src/lib/businessSampleLibrary.ts':'aa9cf362d69f446cf0f9b5a87d9c60202956a536','src/data/fixtureAssets.ts':'c80f640e6c1a31a0520ed865fa29aa57f4716fd6','src/components/Inspector.tsx':a.inspector_git_sha}
for name,h in source_hashes.items():assert sha(source/name)==h,(name,'source changed')
for name,h in git_pins.items():assert git_hash(source/name)==h,(name,'base pin changed')
manifest_name=case['sourceManifest'];manifest_sha=pin_document['sourceFiles'][manifest_name]
manifest=source/manifest_name;assert sha(manifest)==manifest_sha
raw=json.loads(manifest.read_text());sample=next(x for x in raw['scenes'] if x['id']==case['sourceSampleId']) if 'scenes' in raw else raw
assert len(sample['fixtures'])==case['sourceSampleCount']
asset_pins=case['assets']
for spec in asset_pins.values():
 for lod in ('near','far'):
  meta=spec[lod];f=source/'src/assets/builtin'/meta['file'];assert sha(f)==meta['sha256'] and f.stat().st_size==meta['bytes']
assert sum(asset_pins[f['presetId']]['far']['bytes'] for f in case['selectedFixtureRows'])==BYTES
assert (a.reference is None)==(a.reference_sha is None)
if a.lane!='A0':assert reference is not None,'candidate cannot run before pinned A reference'
if reference is not None:assert sha(reference)==a.reference_sha
expected=json.loads(reference.read_text()) if reference is not None else None
MODE='direct' if a.lane=='A0' else 'atomic'
skip_ids=[]
expected_counts={'fastBuiltinRequestedCount':str(N),'fastBuiltinReadyCount':str(N),'fastBuiltinFailedCount':'0','fastBuiltinTriangles':str(RENDER_TRI),'fastBuiltinSourceTriangles':str(SOURCE_TRI),'fastBuiltinTransparentMeshes':str(BLEND),'fastBuiltinDraws':str(DRAWS),'fastBuiltinBytes':str(BYTES),'fastBuiltinProofWebglError':'0','fastBuiltinProofContextLost':'false','fastBuiltinBudgetSkippedCount':'0'}
def normalize_js_numbers(x):
 if isinstance(x,list):return [normalize_js_numbers(v) for v in x]
 if isinstance(x,dict):return {k:normalize_js_numbers(v) for k,v in x.items()}
 if isinstance(x,float) and x.is_integer():return int(x)
 return x
def source_version(x):
 s=json.dumps(normalize_js_numbers(x),sort_keys=True,ensure_ascii=False,separators=(',',':'));u=s.encode('utf-16-le');h=2166136261
 for i in range(0,len(u),2):h=((h^(u[i]+256*u[i+1]))*16777619)&0xffffffff
 return f'manifest-v1-fnv32-{h:08x}-{len(u)//2}'
def authored_source_exact(d):
 p=d['project'];assert p['id']=='qa-exact-atomic-'+a.sample and [p['frontage'],p['depth']]==[x/1000 for x in case['footprintMm']] and p['ceilingHeight']==case['ceilingHeightMm']/1000 and 'planningReference' not in p
 assert len(d['levels'])==1 and d['levels'][0]['id']=='level_ground' and len(d['fixtures'])==N and len(d['walls'])==len(d['openings'])==len(d['obstacles'])==len(d['ceilings'])==len(d['verticalConnections'])==0
 assert len(d['zones'])==len(sample['zones'])
 zones={z['id']:z for z in d['zones']}
 for z in sample['zones']:
  live=zones['zone-'+sample['id']+'-'+z['key']];assert live['kind']==z['kind'] and live['levelId']=='level_ground' and [live[k] for k in ('x','y','width','depth')]==[v/1000 for v in z['rectMm']]
 fs={f['id']:f for f in d['fixtures']};ts={t['id']:t for t in d['fixtureTypes']};assets={v['id']:v for v in d['assets']}
 assert len(fs)==len(ts)==N and len(assets)==len(asset_pins)
 for src in case['selectedFixtureRows']:
  fid='fixture-'+sample['id']+'-'+src['key'];f=fs[fid];t=ts[f['fixtureTypeId']];pin=asset_pins[src['presetId']];near=pin['near']
  assert f['fixtureTypeId']=='type-'+fid and f['assetPresetId']==src['presetId'] and f['levelId']=='level_ground' and f['phase']=='new' and f['placementMode']=='floor'
  assert not any(k in f for k in ('supportFixtureId','hostWallId','hostWallSide','wallMountBaseElevation','adjustment'))
  assert [f[k] for k in ('x','y','rotation')]==[src['xMm']/1000,src['yMm']/1000,src['rotationDeg']] and [f[k] for k in ('width','depth','height')]==[x/1000 for x in src['nominalMm']]
  for k,v in pin['fields'].items():assert f['name' if k=='label' else k]==v,(fid,k)
  assert [t[k] for k in ('manufacturer','model','width','depth','height')]==[f[k] for k in ('manufacturer','model','width','depth','height')]
  assert t['assetModelId']==near['id'];asset=assets[near['id']]
  assert asset['id']==near['id'] and asset['storageKey']==near['storageKey'] and asset['byteLength']==near['bytes'] and asset['mimeType']=='model/gltf-binary'
 assert canonical(d)==canonical(qa_doc),'QA ordinary imported document differs'
 return True
out.mkdir(parents=True,exist_ok=False)
r={'lane':a.lane,'sample':a.sample,'mode':'isolated compile/query opt-in '+MODE+', no selection, no diagnostic/shadow-sync/extra export/camera','experimentMode':MODE,'build':a.expected_build,'referenceSha':a.reference_sha,'qaDocSha':a.qa_doc_sha,'qaReceiptSha':a.qa_receipt_sha,'fullReceiptSha':a.full_receipt_sha,'fullSourceSha':qa_receipt['sourceSha'],'pinManifestSha':sha(a.pins),'manifestSha':sha(manifest),'manifestOriginVersion':source_version(sample),'sourceAssetPins':asset_pins,'sourceHashes':source_hashes,'baseGitPins':git_pins,'expectedNative':{'roots':N,'bytes':BYTES,'renderTriangles':RENDER_TRI,'sourceTriangles':SOURCE_TRI,'draws':DRAWS,'meshes':MESHES,'transparentMeshes':BLEND},'errors':[],'consoleErrors':[],'cdpExceptions':[],'dataset':None,'strictAppGatePass':False,'strictIndependentBoundedPass':False,'scope':'runtime SWIFTSHADER only; separate Near GLB audit not executed; no installation, support or hardware certification'}
def canonical(d):
 # Only the established top-level save timestamp can differ from independent
 # input exported earlier. All model/project/asset/planning/view fields must match.
 return {k:v for k,v in d.items() if k!='updatedAt'}
def numeric(v):
 try:return float(v) if math.isfinite(float(v)) else None
 except (ValueError,TypeError):return None
def native_exact(ds):
 try:
  if ds.get('webglRendererClass')!='software' or ds.get('fastBuiltinVariant')!='authenticated-native-lambert' or ds.get('importedModelRequestCount')!=str(N) or ds.get('importedModelAcceptedCount')!=str(N):return False
  if not all(ds.get(k)==v for k,v in expected_counts.items()):return False
  if sorted(json.loads(ds.get('fastBuiltinBudgetSkippedFixtureIds','[]')))!=skip_ids or json.loads(ds.get('fastBuiltinDuplicateFixtureIds','[]')):return False
  # Existing mixed native admission may be direct (no batch state) or actual
  # committed batch. Neither branch bypasses positive real proof timing/GL.
  v=numeric(ds.get('fastBuiltinProofRenderMs'))
  if v is None or v<=0:return False
  state=ds.get('fastBuiltinBatchState')
  proof=json.loads(ds.get('fastBuiltinBatchProof','{}'))
  if a.lane=='A0':return state is None and not proof
  return state=='committed' and proof.get('roots')==N and type(proof.get('expectedMeshes')) is int and proof.get('expectedMeshes')==proof.get('observedMeshes')==MESHES and proof.get('expectedNativeDraws')==proof.get('observedNativeDraws')==DRAWS and type(proof.get('sceneCalls')) is int and proof['sceneCalls']>=DRAWS and proof.get('preGlError')==proof.get('postGlError')==0 and proof.get('contextLost') is False and all(numeric(proof.get(k)) is not None and numeric(proof.get(k))>=0 for k in ('preMs','renderMs','postMs')) and numeric(proof.get('renderMs'))>0
 except (ValueError,TypeError,KeyError):return False
def exact_timing(ds):
 try:
  q=json.loads(ds.get('exactAtomicRosterPilotTiming','{}'))
  start,finish,elapsed=[numeric(q.get(k)) for k in ('startedAtMs','finishedAtMs','elapsedMs')]
  return q.get('version')==1 and q.get('scope')=='isolated-native-lifecycle' and q.get('mode')==MODE and q.get('state')=='complete' and q.get('requestedCount')==q.get('publishedCount')==N and start is not None and finish is not None and elapsed is not None and 0<=start<=finish and abs(elapsed-(finish-start))<=1e-6 and elapsed>=0
 except (ValueError,TypeError,KeyError):return False
def strict_app(ds):
 return native_exact(ds) and ds.get('qualityBuildStage')=='rendered' and ds.get('candidateProgramValidation')=='pass' and ds.get('requestedQualityKey')==ds.get('renderedQualityKey')=='viewing:fast:work' and ds.get('qualityFallback')!='baseline-program-stabilization'
def history(ds):
 return [h for h in json.loads(ds.get('candidateProgramAuditHistory','[]')) if h.get('key')=='viewing:fast:work' and h.get('stage')=='fast']
def bounded(ds):
 frames=numeric(ds.get('candidateProgramStabilizationFrameCount'));ms=numeric(ds.get('candidateProgramStabilizationMs'));stable=numeric(ds.get('candidateProgramStableFrameCount'));prepared=numeric(ds.get('candidatePreparedProgramCount'));rendered=numeric(ds.get('candidateRenderedProgramCount'))
 h=history(ds);last=h[-1] if h else {}
 return bool(strict_app(ds) and frames is not None and frames.is_integer() and 3<=frames<=6 and ms is not None and 0<=ms<=3000 and stable is not None and stable.is_integer() and 2<=stable<=frames-1 and prepared is not None and prepared.is_integer() and prepared>0 and prepared==rendered and ds.get('candidateProgramCountDelta')=='0' and last.get('outcome')=='pass' and last.get('valid') is True and last.get('delta')==0 and last.get('prepared')==last.get('rendered')==prepared)
# Host timestamps are observations, not app elapsed time. Each completed poll
# brackets when its dataset snapshot could have been read. Use conservative
# bounds; never substitute CDP delivery latency for a precise app timing.
clock0=time.monotonic()
hostms=lambda:round((time.monotonic()-clock0)*1000,3)
polls=[];events=[];switch_sent=None
pollfile=(out/'ordinary-polls.ndjson').open('x',encoding='utf-8')
eventfile=(out/'ordinary-events.ndjson').open('x',encoding='utf-8')
def capture_poll(sent,returned,ds):
 row={'sendMs':sent,'returnMs':returned,'dataset':ds}
 if len(polls)<128:
  polls.append(row);pollfile.write(json.dumps(row,ensure_ascii=False,separators=(',',':'))+'\n');pollfile.flush()
def timing_bounds():
 completed=next((x for x in polls if native_exact(x['dataset'])),None)
 if not completed or switch_sent is None:return {'completeObserved':False,'qualification':'unavailable'}
 first=completed['returnMs'];end_before=max([switch_sent]+[x['sendMs'] for x in polls if x['returnMs']<=first and not native_exact(x['dataset'])])
 result={'completeObserved':True,'switchToAllNativeReadyHostBoundMs':[max(0,end_before-switch_sent),max(0,first-switch_sent)],'scope':'host 3D switch send to first all-native exact snapshot; includes core, browser and observation overhead'}
 if a.lane!='A0':
  staged=next((x for x in polls if x['dataset'].get('fastBuiltinBatchState')=='staging'),None)
  if staged is None or staged['returnMs']>first:
   result['stageToAllReadyBoundMs']=[0,max(0,first-switch_sent)]
   result['stageObserved']=False
  else:
   prior=max([switch_sent]+[x['sendMs'] for x in polls if x['returnMs']<=staged['returnMs'] and x['dataset'].get('fastBuiltinBatchState') not in ('staging','committed')])
   result['stageToAllReadyBoundMs']=[max(0,end_before-staged['returnMs']),max(0,first-prior)]
   result['stageObserved']=True
  result['stageBoundScope']='atomic staging through all-native ready; conservative host polling interval, not app timing'
  result['experimental5sGoalProven']=result['stageToAllReadyBoundMs'][1]<=5000
  result['experimental5sGoalDisproven']=result['stageToAllReadyBoundMs'][0]>5000
 result['cdpAttributeReceiptTimes']=[e for e in events if e['attribute']=='data-fast-builtin-batch-state' and e['nodeId']==r.get('canvasDOMNodeId')]
 return result
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
srv=socketserver.TCPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(dist)));threading.Thread(target=srv.serve_forever,daemon=True).start()
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/tmp/gk-chromium/chromium',args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'],headless=True)
 c=b.new_context(viewport={'width':1440,'height':900},accept_downloads=True);page=c.new_page();page.set_default_timeout(25000)
 page.on('pageerror',lambda e:r['errors'].append(str(e)))
 page.on('console',lambda m:r['consoleErrors'].append(m.text) if m.type=='error' else None)
 cdp=c.new_cdp_session(page);cdp.on('Runtime.exceptionThrown',lambda e:r['cdpExceptions'].append(e));cdp.send('Runtime.enable')
 def attr(e):
  name=e.get('name')
  if name not in ('data-fast-builtin-batch-state','data-fast-builtin-batch-proof','data-fast-builtin-ready-count','data-fast-builtin-failed-count','data-exact-atomic-roster-pilot-timing'):return
  if len(events)<256:
   row={'hostReceiptMs':hostms(),'nodeId':e.get('nodeId'),'attribute':name,'value':e.get('value')}
   events.append(row);eventfile.write(json.dumps(row,ensure_ascii=False,separators=(',',':'))+'\n');eventfile.flush()
 cdp.on('DOM.attributeModified',attr);cdp.send('DOM.enable')
 def cap(name):
  f=out/(name+'.png');f.write_bytes(base64.b64decode(cdp.send('Page.captureScreenshot',{'format':'png','fromSurface':True})['data']))
  return {'name':f.name,'sha256':sha(f)}
 def doc(name):
  page.get_by_role('tab',name='出力').click()
  with page.expect_download(timeout=30000) as d:page.get_by_role('button',name='JSON プロジェクト保存',exact=False).click()
  f=out/name;d.value.save_as(str(f));return f,json.loads(f.read_text())
 try:
  print('ordinary lane',a.lane,flush=True)
  page.goto('http://127.0.0.1:'+str(srv.server_address[1])+'/?exactAtomicRosterPilot='+MODE);assert page.url.endswith('/?exactAtomicRosterPilot='+MODE)
  page.get_by_role('tab',name='出力').click();menu=page.get_by_role('combobox',name='業態別設計サンプル')
  assert menu.locator('option').count()==25
  assert menu.locator('option[value="'+case['sourceSampleId']+'"]').count()==1
  page.locator('input[type=file][accept=".json,application/json"]').set_input_files(str(a.qa_doc));page.get_by_role('button',name='読み込んで置き換える',exact=True).click()
  page.get_by_role('tab',name='編集').click();page.locator('button[data-group-value="plan"]').click();page.get_by_role('button',name='図面全体を表示').click()
  before,loaded=doc('loaded.json');r['loadedSha']=sha(before);r['authoredSourceExact']=authored_source_exact(loaded);r['loadedExactExceptTime']=expected is None or canonical(loaded)==canonical(expected);assert r['loadedExactExceptTime'] and r['authoredSourceExact']
  page.get_by_role('tab',name='編集').click();page.locator('button[data-group-value="plan"]').click()
  # Deliberately no fixture selection in ANY lane: exact isolated pilot requires no selection.
  canvas=page.locator('canvas[aria-label="店舗3Dプレビュー"]');assert canvas.count()==0
  view=page.locator('button[data-group-value="viewing"]');view.click();page.wait_for_function("document.querySelector('button[data-group-value=viewing]')?.getAttribute('aria-pressed')==='true'");assert canvas.count()==0
  r['viewFirstNoContext']=True
  root_node=cdp.send('DOM.getDocument',{'depth':0})['root']['nodeId']
  switch_sent=hostms()
  page.locator('button[data-group-value="three"]').click();canvas.wait_for();assert view.get_attribute('aria-pressed')=='true'
  try:r['canvasDOMNodeId']=cdp.send('DOM.querySelector',{'nodeId':root_node,'selector':'canvas[aria-label="店舗3Dプレビュー"]'})['nodeId']
  except Exception as e:r['domRegistrationError']=str(e)
  start=time.monotonic();prev=None;stable=0
  while time.monotonic()-start<40:
   page.wait_for_timeout(350);sent=hostms()
   try:ds=canvas.evaluate('(e)=>({...e.dataset})',timeout=25000)
   except Exception as e:r['locatorTimeoutOrFailure']=str(e);raise
   capture_poll(sent,hostms(),ds);r['dataset']=ds
   if any(k in ds for k in ('candidateProgramAttribution','candidateProgramAttributionStatus','nativeDirectImportTrace','nativeDirectImportActive','coldShadowLightStateSync')):raise AssertionError('separate diagnostic or shadow sync unexpectedly active')
   timing_state=json.loads(ds.get('exactAtomicRosterPilotTiming','{}')).get('state')
   if ds.get('qualityBuildStage')=='rendered' and ds.get('candidateProgramValidation')=='degraded-baseline':
    r['earlyCoreHold']='existing strict core degraded-baseline; no further waiting for native qualification';break
   if ds.get('qualityBuildStage')=='failed' or ds.get('fastBuiltinBatchState')=='rolled-back' or timing_state=='failed':break
   k=(ds.get('qualityBuildStage'),ds.get('candidateProgramValidation'),ds.get('renderedQualityKey'),ds.get('fastBuiltinReadyCount'),ds.get('fastBuiltinRequestedCount'),ds.get('fastBuiltinProofWebglError'))
   stable=stable+1 if k==prev else 0;prev=k
   if stable>=2 and native_exact(ds) and ds.get('qualityBuildStage')=='rendered' and timing_state is None:
    r['earlyTimingHold']='native complete but isolated timing absent after stable observation';break
   if stable>=2 and native_exact(ds) and exact_timing(ds) and ds.get('qualityBuildStage')=='rendered' and ds.get('candidateProgramValidation')=='pass':break
  r['harnessWaitSeconds']=round(time.monotonic()-start,3);assert r['dataset'] is not None
  ds=r['dataset'];r['nativeExact']=native_exact(ds);r['nativeTimingExact']=exact_timing(ds);r['strictAppGatePass']=strict_app(ds)
  frames=numeric(ds.get('candidateProgramStabilizationFrameCount'));ms=numeric(ds.get('candidateProgramStabilizationMs'));stableframes=numeric(ds.get('candidateProgramStableFrameCount'))
  r['strictIndependentBoundedPass']=bounded(ds)
  h=history(ds);r['candidateProgramHistory']=h;r['firstSecondProgramAuditPresent']=len(h)>=2 and h[0].get('outcome')=='checkpoint' and sum(x.get('outcome')=='checkpoint' for x in h)==1
  r['secondFrameDelta']=h[1].get('delta') if r['firstSecondProgramAuditPresent'] else None
  r['secondFrameUnexpected']=h[1].get('unexpected') if r['firstSecondProgramAuditPresent'] else None
  r['secondFrameNoGrowth']=r['firstSecondProgramAuditPresent'] and r['secondFrameDelta']==0 and r['secondFrameUnexpected']==[]
  r['batchProof']=json.loads(ds.get('fastBuiltinBatchProof','{}'));r['batchState']=ds.get('fastBuiltinBatchState');r['nativeTimingBounds']=timing_bounds()
  r['viewportBounds']=canvas.bounding_box()
  r['canvasPixelSize']=canvas.evaluate('(e)=>({width:e.width,height:e.height,dpr:window.devicePixelRatio})')
  r['canvasOverlayBounds']=canvas.evaluate("""(e)=>{
    const panel=e.closest('.three-panel'); if(!panel) return null;
    return [...panel.children].filter(x=>!x.classList.contains('three-canvas')).flatMap(x=>{
      const b=x.getBoundingClientRect(),s=getComputedStyle(x);
      return b.width>0&&b.height>0&&s.display!=='none'&&s.visibility!=='hidden'?[{tag:x.tagName,role:x.getAttribute('role'),className:String(x.className),x:b.x,y:b.y,width:b.width,height:b.height}]:[];
    });
  }""")
  r['cameraEvidence']={k:v for k,v in ds.items() if k.startswith('camera') or k.startswith('selectionFocus') or k in ('drawCalls','renderedTriangles','renderedLines','shaderProgramCount','pixelRatio','requestedQualityKey','renderedQualityKey')}
  r['overview']=cap('ordinary-overview')
  after,_=doc('after.json');r['documentByteInvariant']=before.read_bytes()==after.read_bytes();r['sourceByteInvariant']=sha(a.qa_doc)==a.qa_doc_sha and sha(a.qa_receipt)==a.qa_receipt_sha and sha(a.full_receipt)==a.full_receipt_sha and sha(a.pins)==r['pinManifestSha'] and sha(Path(qa_receipt['source']))==qa_receipt['sourceSha'] and (reference is None or sha(reference)==a.reference_sha) and sha(manifest)==r['manifestSha'] and all(sha(source/name)==h for name,h in source_hashes.items()) and all(git_hash(source/name)==h for name,h in git_pins.items()) and all(sha(source/'src/assets/builtin'/pin[lod]['file'])==pin[lod]['sha256'] and (source/'src/assets/builtin'/pin[lod]['file']).stat().st_size==pin[lod]['bytes'] for pin in asset_pins.values() for lod in ('near','far'))
  assert r['documentByteInvariant'] and r['sourceByteInvariant']
  r['captureCompleted']=True
 except Exception as e:
  r['errors'].append(str(e));r['exception']=traceback.format_exc()
  try:r['failureScreenshot']=cap('failure-observed')
  except Exception:pass
 finally:
  try:cdp.detach()
  except Exception:pass
  b.close();srv.shutdown();srv.server_close();pollfile.close();eventfile.close()
# Retain the last complete poll and actual partial observation even after timeout.
r['nativeTimingBounds']=timing_bounds()
r['pollCount']=len(polls);r['domEventCount']=len(events)
for name in ('ordinary-polls.ndjson','ordinary-events.ndjson'):r[name+'Sha256']=sha(out/name)
ds=r.get('dataset')or{}
r.setdefault('nativeExact',native_exact(ds))
r.setdefault('batchProof',json.loads(ds.get('fastBuiltinBatchProof','{}')))
r.setdefault('batchState',ds.get('fastBuiltinBatchState'))
r.setdefault('candidateProgramHistory',history(ds))
h=r['candidateProgramHistory']
r.setdefault('firstSecondProgramAuditPresent',len(h)>=2 and h[0].get('outcome')=='checkpoint' and sum(x.get('outcome')=='checkpoint' for x in h)==1)
r.setdefault('secondFrameDelta',h[1].get('delta') if r['firstSecondProgramAuditPresent'] else None)
r['strictAppGateObserved']=strict_app(ds);r['strictBoundedGateObserved']=bounded(ds)
r['unexpectedConsoleErrors']=[e for e in r['consoleErrors'] if not (a.lane=='A0' and '3D fast baseline exceeded the bounded program stabilization gate' in e)]
common=bool(r.get('captureCompleted') and not r['errors'] and not r['cdpExceptions'] and not r['unexpectedConsoleErrors'] and r.get('nativeExact') and isinstance(r.get('canvasOverlayBounds'),list) and r.get('viewportBounds') and r.get('canvasPixelSize') and r.get('sourceByteInvariant') and r.get('documentByteInvariant') and r.get('firstSecondProgramAuditPresent'))
r['nativeTimingReceipt']=json.loads(ds.get('exactAtomicRosterPilotTiming','{}'));r['nativeTimingExact']=exact_timing(ds)
r['experimentalAppNative5sGoalProven']=bool(r['nativeTimingExact'] and r['nativeTimingReceipt']['elapsedMs']<=5000)
qualified=bool(common and r['strictAppGatePass'] and r['strictIndependentBoundedPass'] and r.get('authoredSourceExact') and r['nativeTimingExact'] and (a.lane=='A0' or r['experimentalAppNative5sGoalProven']))
if a.lane in ('B1','B2'):
 r['outcome']='B_EXACT_ROSTER_ATOMIC_STRICT_PASS_PENDING_VISUAL' if qualified else 'B_HOLD'
else:
 r['outcome']='A_DIRECT_STRICT_PASS' if qualified else 'A_DIRECT_STRICT_HOLD' if common else 'A_DIRECT_CAPTURE_HOLD'
r['visualABBPending']=True;r['nearExportIndependentPending']=True
(out/'receipt.json').write_text(json.dumps(r,ensure_ascii=False,indent=2));print(json.dumps({k:v for k,v in r.items() if k not in ('dataset','consoleErrors','candidateProgramHistory','exception')},ensure_ascii=False),flush=True)
raise SystemExit(0 if qualified else 1)
