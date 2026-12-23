from playwright.sync_api import sync_playwright
from pathlib import Path
import json,os,threading,http.server,socketserver,hashlib,struct,base64
out=Path('/tmp/floorplan-20261223/1450/cafe-export');scene=Path('/tmp/floorplan-20261223/1450/cafe/scene.json');os.chdir('/tmp/floorplan-20261223/repo/dist')
srv=socketserver.TCPServer(('127.0.0.1',0),http.server.SimpleHTTPRequestHandler);threading.Thread(target=srv.serve_forever,daemon=True).start()
r={'distSha256':hashlib.sha256(Path('index.html').read_bytes()).hexdigest(),'sceneSha256':hashlib.sha256(scene.read_bytes()).hexdigest(),'errors':[]}
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader'],headless=True)
 c=b.new_context(viewport={'width':1280,'height':720},accept_downloads=True);page=c.new_page();page.on('pageerror',lambda e:r['errors'].append(str(e)))
 try:
  page.goto('http://127.0.0.1:'+str(srv.server_address[1]),wait_until='domcontentloaded')
  page.get_by_role('tab',name='出力').click()
  page.locator('input[type=file][accept*="json"]').set_input_files(str(scene));page.get_by_role('button',name='読み込んで置き換える',exact=True).click(timeout=12000)
  page.wait_for_timeout(2000)
  page.locator('button[data-group-value="three"]').click(timeout=15000);page.locator('button[data-group-value="viewing"]').click(timeout=15000)
  for _ in range(25):
   page.wait_for_timeout(700)
   state=page.evaluate("""()=>{const c=document.querySelector('canvas[aria-label="店舗3Dプレビュー"]');return {ready:c?.dataset.fastBuiltinReadyCount,variant:c?.dataset.fastBuiltinVariant,tri:c?.dataset.fastBuiltinTriangles,draw:c?.dataset.fastBuiltinDraws}}""")
   if state.get('ready')=='6':break
  r['fastState']=state;assert state.get('ready')=='6'
  page.get_by_role('tab',name='出力').click();btn=page.get_by_role('button',name='GLB 3Dモデル',exact=False)
  r['viewingExportEnabled']=btn.is_enabled()
  if not r['viewingExportEnabled']:page.locator('button[data-group-value="editing"]').click(timeout=15000)
  with page.expect_download(timeout=90000) as d:btn.click(timeout=15000)
  d.value.save_as(str(out/'export.glb'));raw=(out/'export.glb').read_bytes();n,typ=struct.unpack_from('<I4s',raw,12);gltf=json.loads(raw[20:20+n]);nodes=[n for n in gltf.get('nodes',[]) if n.get('extras',{}).get('importedAssetVerifiedPresetId')]
  r['nativeNodes']=[{'name':x.get('name'),'extras':x['extras']} for x in nodes];r['bytes']=len(raw);r['sha256']=hashlib.sha256(raw).hexdigest()
  r['nearPass']=len(nodes)==6 and all(x['extras']['importedAssetVerifiedLod']=='near' and x['extras']['importedAssetUniformScaleMicrounits']==1000000 for x in nodes)
  session=c.new_cdp_session(page);(out/'export-ui.png').write_bytes(base64.b64decode(session.send('Page.captureScreenshot',{'format':'png','fromSurface':True})['data']))
 except Exception as e:r['errors'].append(str(e))
 finally:b.close();srv.shutdown()
(out/'receipt.json').write_text(json.dumps(r,ensure_ascii=False,indent=2));print(json.dumps(r,ensure_ascii=False)[:7000])
