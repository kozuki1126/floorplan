from playwright.sync_api import sync_playwright
from pathlib import Path
import json,os,threading,http.server,socketserver,hashlib,base64,re
out=Path(__file__).resolve().parent;scene=out/'scene.json';j=json.loads(scene.read_text());fixture=next(f for f in j['fixtures'] if f.get('assetPresetId')=='hoshizaki-hmn18d');os.chdir(out/'snapshot');srv=socketserver.TCPServer(('127.0.0.1',0),http.server.SimpleHTTPRequestHandler);threading.Thread(target=srv.serve_forever,daemon=True).start();r={'distSha256':hashlib.sha256(Path('index.html').read_bytes()).hexdigest(),'sceneSha256':hashlib.sha256(scene.read_bytes()).hexdigest(),'errors':[]}
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader'],headless=True);c=b.new_context(viewport={'width':1280,'height':720},device_scale_factor=1);page=c.new_page();page.on('pageerror',lambda e:r['errors'].append(str(e)))
 try:
  page.goto('http://127.0.0.1:'+str(srv.server_address[1]));page.get_by_role('tab',name='出力').click();page.locator('input[type=file][accept*="json"]').set_input_files(str(scene));page.get_by_role('button',name='読み込んで置き換える',exact=True).click(timeout=15000);page.wait_for_timeout(300)
  def doc(n):
   page.get_by_role('tab',name='出力').click()
   with page.expect_download(timeout=20000) as dl:page.get_by_role('button',name=re.compile('^JSON プロジェクト保存')).click(timeout=15000)
   dl.value.save_as(str(out/(n+'.json')));return json.loads((out/(n+'.json')).read_text())
  before=doc('before');el=page.locator('#floorplan-editor-fixture-'+fixture['id']);el.focus(timeout=15000);el.press('Enter');r['selected2D']=el.get_attribute('aria-pressed');page.locator('button[data-group-value="three"]').click(timeout=15000);page.locator('button[data-group-value="viewing"]').click(timeout=15000);canvas=page.locator('canvas[aria-label="店舗3Dプレビュー"]')
  for i in range(45):
   page.wait_for_timeout(600);d=canvas.evaluate('(e)=>({...e.dataset})')
   if d.get('fastBuiltinReadyCount')=='2':break
  r['native']=d.get('fastBuiltinReadyCount');page.get_by_role('button',name='アイソメ表示',exact=True).click();page.wait_for_timeout(400);session=c.new_cdp_session(page)
  def cap(n):(out/(n+'.png')).write_bytes(base64.b64decode(session.send('Page.captureScreenshot',{'format':'png','fromSurface':True})['data']))
  cap('combined');focus=page.get_by_role('button',name='選択什器にフォーカス',exact=True)
  if focus.is_enabled():focus.click();page.wait_for_timeout(500);cap('focused-hmn')
  r['documentEqual']=before==doc('after')
  with page.expect_download(timeout=65000) as dl:page.get_by_role('button',name='GLB 3Dモデル',exact=False).click(timeout=15000)
  dl.value.save_as(str(out/'export.glb'));raw=(out/'export.glb').read_bytes();n=int.from_bytes(raw[12:16],'little');model=json.loads(raw[20:20+n]);nodes=[node for node in model['nodes'] if node.get('extras',{}).get('importedAssetVerifiedPresetId')];r['nativeExport']=[node['extras'] for node in nodes];r['exportSha256']=hashlib.sha256(raw).hexdigest();r['pass']=r['native']=='2' and r['documentEqual'] and len(nodes)==2 and {node['extras']['importedAssetVerifiedPresetId'] for node in nodes}=={'hoshizaki-rt120mncgml','hoshizaki-hmn18d'} and all(node['extras']['importedAssetVerifiedLod']=='near' for node in nodes)
 except Exception as e:r['errors'].append(str(e))
 finally:b.close();srv.shutdown()
(out/'receipt.json').write_text(json.dumps(r,ensure_ascii=False,indent=2));print(json.dumps(r,ensure_ascii=False))
