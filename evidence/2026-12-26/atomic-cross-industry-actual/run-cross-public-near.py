"""Ordinary public GLB Near output comparison, independent of cold lifecycle qualification.
Root slot only. A0 vs predeclared B1 from completed actual roster triad, same build, no viewport forcing.
"""
import argparse,hashlib,json,threading,http.server,socketserver,functools,re,traceback
from pathlib import Path
from playwright.sync_api import sync_playwright
p=argparse.ArgumentParser()
p.add_argument('--dist',type=Path,required=True);p.add_argument('--expected-build',required=True);p.add_argument('--source-root',type=Path,required=True)
p.add_argument('--sample',required=True,choices=['cafe-opaque5','convenience-open-chilled5']);p.add_argument('--lane',required=True,choices=['A0','B1'])
p.add_argument('--prior-dir',type=Path,required=True);p.add_argument('--prior-receipt-sha',required=True);p.add_argument('--comparison',type=Path,required=True);p.add_argument('--comparison-sha',required=True)
p.add_argument('--pins',type=Path,required=True);p.add_argument('--qa-doc',type=Path,required=True);p.add_argument('--qa-doc-sha',required=True);p.add_argument('--output',type=Path,required=True);a=p.parse_args()
sha=lambda f:hashlib.sha256(f.read_bytes()).hexdigest()
def git_hash(f):
 b=f.read_bytes();return hashlib.sha1(b'blob '+str(len(b)).encode()+bytes([0])+b).hexdigest()
source=a.source_root.resolve();dist=a.dist.resolve();out=a.output.resolve()
assert sha(dist/'index.html')==a.expected_build
assert sha(a.pins)=='fe817b84eedcb2e7020b328428bbf95396ae832511adc32e245cbc3df44efafd' and sha(a.qa_doc)==a.qa_doc_sha
case=json.loads(a.pins.read_text())['cases'][a.sample];qa_doc=json.loads(a.qa_doc.read_text())
prior=a.prior_dir.resolve()/'receipt.json';assert sha(prior)==a.prior_receipt_sha
c=a.comparison.resolve();assert sha(c)==a.comparison_sha
cr=json.loads(c.read_text());q=json.loads(prior.read_text())
assert cr['sample']==a.sample and cr['outcome']=='ROSTER_INCREMENTAL_ACTUAL_PASS_PENDING_OTHER_ROSTERS_NEAR_FULL_AND_SCOPE_NOT_ADOPTION' and not cr['errors'] and cr['fullViewportExact']
assert any(x['lane']==a.lane and x['receiptSha256']==a.prior_receipt_sha and x['build']==a.expected_build for x in cr['lanes'])
assert q['sample']==a.sample and q['lane']==a.lane and q['build']==a.expected_build and q['strictAppGatePass'] and q['strictIndependentBoundedPass'] and q['nativeExact'] and q['nativeTimingExact'] and q['documentByteInvariant'] and q['sourceByteInvariant']
assert q['outcome']==('A_DIRECT_STRICT_PASS' if a.lane=='A0' else 'B_EXACT_ROSTER_ATOMIC_STRICT_PASS_PENDING_VISUAL')
MODE='direct' if a.lane=='A0' else 'atomic'
assert q['experimentMode']==MODE
for f,h in q['sourceHashes'].items():assert sha(source/f)==h
for f,h in q['baseGitPins'].items():assert git_hash(source/f)==h
assert q['qaDocSha']==a.qa_doc_sha and q['pinManifestSha']==sha(a.pins)
pins=q['sourceAssetPins'];assert pins==case['assets']
for pin in pins.values():
 for lod in ('near','far'):
  m=pin[lod];f=source/'src/assets/builtin'/m['file'];assert sha(f)==m['sha256'] and f.stat().st_size==m['bytes']
docp=a.prior_dir.resolve()/'loaded.json';assert sha(docp)==q['loadedSha'];doc=json.loads(docp.read_text());assert docp.read_bytes()==(a.prior_dir/'after.json').read_bytes()
N=5
assert doc['project']['id']=='qa-exact-atomic-'+a.sample and len(doc['fixtures'])==N and 'planningReference' not in doc['project']
assert {k:v for k,v in doc.items() if k!='updatedAt'}=={k:v for k,v in qa_doc.items() if k!='updatedAt'}
fixtures={f['id']:f for f in doc['fixtures']};assert len(fixtures)==N
for f in fixtures.values():assert f['placementMode']=='floor' and f['assetPresetId'] in pins and not f.get('supportFixtureId')
out.mkdir(parents=True,exist_ok=False)
r={'scope':'public ordinary 2D GLB Near export only; independent raw audit pending; not cold lifecycle or viewport hardware certification','sample':a.sample,'lane':a.lane,'experimentMode':MODE,'build':a.expected_build,'priorReceiptSha256':a.prior_receipt_sha,'comparisonSha256':a.comparison_sha,'inputDocumentSha256':sha(docp),'qaDocSha':a.qa_doc_sha,'pinManifestSha':sha(a.pins),'qaReceiptSha':q['qaReceiptSha'],'fullReceiptSha':q['fullReceiptSha'],'fullSourceSha':q['fullSourceSha'],'sourceAssetPins':pins,'sourceHashes':q['sourceHashes'],'baseGitPins':q['baseGitPins'],'errors':[],'consoleErrors':[],'screens':[]}
def canon(d):return {k:v for k,v in d.items() if k!='updatedAt'}
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*_):pass
srv=socketserver.TCPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(dist)));threading.Thread(target=srv.serve_forever,daemon=True).start()
try:
 with sync_playwright() as pw:
  b=pw.chromium.launch(executable_path='/tmp/gk-chromium/chromium',headless=True,args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
  ctx=b.new_context(viewport={'width':1440,'height':900},accept_downloads=True);page=ctx.new_page();page.set_default_timeout(25000)
  page.on('pageerror',lambda e:r['errors'].append(str(e)));page.on('console',lambda m:r['consoleErrors'].append(m.text) if m.type=='error' else None)
  def btn(name):return page.get_by_role('button',name=name,exact=True)
  def right(tab):
   q=btn('編集パネルを開く')
   if q.count() and q.is_visible():q.click()
   page.get_by_role('tab',name=tab,exact=True).click()
  def cap(name):
   f=out/(name+'.png');page.screenshot(path=str(f));r['screens'].append({'name':f.name,'sha256':sha(f)})
  def download(label,name,timeout=60000):
   right('出力')
   with page.expect_download(timeout=timeout) as dl:page.get_by_role('button',name=re.compile('^'+re.escape(label))).click()
   f=out/name;dl.value.save_as(str(f));return f
  try:
   page.goto('http://127.0.0.1:'+str(srv.server_address[1])+'/?exactAtomicRosterPilot='+MODE);assert page.url.endswith('/?exactAtomicRosterPilot='+MODE)
   right('出力')
   menu=page.get_by_role('combobox',name='業態別設計サンプル');assert menu.locator('option').count()==25
   page.locator('input[type=file][accept=".json,application/json"]').set_input_files(str(docp));btn('読み込んで置き換える').click()
   before=download('JSON プロジェクト保存','loaded.json');assert canon(json.loads(before.read_text()))==canon(doc);r['loadedSha']=sha(before);r['loadedCanonicalExact']=True
   right('編集');page.locator('button[data-group-value="plan"]').click();btn('図面全体を表示').click()
   # No explicit 3D view, renderer override, quality override, selection, or camera edit.
   canvas=page.locator('canvas[aria-label="店舗3Dプレビュー"]');assert canvas.count()==0;r['planOnlyBeforeExport']=True
   cap('actual-plan-before-public-export')
   f=download('GLB 3Dモデル','actual-near-export.glb',timeout=120000)
   raw=f.read_bytes();assert raw[:4]==b'glTF' and int.from_bytes(raw[4:8],'little')==2 and int.from_bytes(raw[8:12],'little')==len(raw)
   n=int.from_bytes(raw[12:16],'little');assert raw[16:20]==b'JSON';j=json.loads(raw[20:20+n])
   roots=[x.get('extras',{}) for x in j['nodes'] if x.get('extras',{}).get('importedAssetVerifiedPresetId') is not None]
   assert len(roots)==N and {e.get('selectableId') for e in roots}==set(fixtures)
   seen=set()
   for e in roots:
    ident=e['selectableId'];assert ident not in seen;seen.add(ident)
    fx=fixtures[ident];pin=pins[fx['assetPresetId']]['near'];dims={'width':round(fx['width']*1000),'depth':round(fx['depth']*1000),'height':round(fx['height']*1000)}
    expected={'importedAssetVerifiedPresetId':fx['assetPresetId'],'importedAssetId':pin['id'],'importedAssetVerifiedSha256':pin['sha256'],'importedAssetVerifiedLod':'near','importedAssetUniformScaleMicrounits':1000000,'importedAssetScalePolicy':'manufacturer-envelope-native','importedAssetSourceSizeMm':dims,'importedAssetTargetEnvelopeMm':dims,'importedAssetFittedSizeMm':dims,'importedAssetRotationMilliDegrees':round(fx['rotation']*1000),'importedAssetFrontCorrectionMilliDegrees':180000,'importedAssetPlacementBaseElevationMm':0,'importedAssetWorldBaseElevationMm':0,'importedAssetInstallationStatus':'unverified','importedAssetAppearanceStatus':'illustrative-unverified'}
    assert all(e.get(k)==v for k,v in expected.items()),(ident,[(k,e.get(k),v)for k,v in expected.items()if e.get(k)!=v])
   r['exportedNativeRoots']=len(roots);r['exportedNearMetadata']=roots;r['exportSha256']=sha(f);r['exportBytes']=len(raw)
   after=download('JSON プロジェクト保存','after.json');r['documentByteInvariant']=before.read_bytes()==after.read_bytes();assert r['documentByteInvariant']
   assert all(sha(source/f)==h for f,h in q['sourceHashes'].items()) and all(git_hash(source/f)==h for f,h in q['baseGitPins'].items())
   assert all(sha(source/'src/assets/builtin'/v[lod]['file'])==v[lod]['sha256'] for v in pins.values() for lod in ('near','far'))
   assert sha(a.pins)==r['pinManifestSha'] and sha(a.qa_doc)==r['qaDocSha'] and sha(prior)==a.prior_receipt_sha and sha(a.comparison)==a.comparison_sha
   r['sourceByteInvariant']=True;cap('actual-plan-after-public-export')
   r['pass']=True
  except Exception as ex:
   r['errors'].append(str(ex));r['exception']=traceback.format_exc();r['pass']=False
   try:cap('HOLD-observed')
   except Exception:pass
  finally:b.close()
finally:srv.shutdown();srv.server_close()
r['pass']=bool(r.get('pass') and not r['errors'] and not r['consoleErrors']);r['outcome']='PUBLIC_NEAR_METADATA_PASS_PENDING_RAW' if r['pass'] else 'PUBLIC_NEAR_HOLD'
(out/'receipt.json').write_text(json.dumps(r,ensure_ascii=False,indent=2));print(json.dumps({k:v for k,v in r.items() if k not in ('exportedNearMetadata','sourceAssetPins','exception')},ensure_ascii=False))
raise SystemExit(0 if r['pass'] else 1)
