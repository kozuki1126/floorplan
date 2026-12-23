from playwright.sync_api import sync_playwright
from pathlib import Path
import json,os,threading,http.server,socketserver,hashlib,base64,re,time
root=Path(__file__).resolve().parent;scene=root/'scene.json';fixture=json.loads(scene.read_text())['fixtures'][0]
os.chdir(root/'candidate-dist')
srv=socketserver.TCPServer(('127.0.0.1',0),http.server.SimpleHTTPRequestHandler);threading.Thread(target=srv.serve_forever,daemon=True).start()
r={'distSha256':hashlib.sha256(Path('index.html').read_bytes()).hexdigest(),'sceneSha256':hashlib.sha256(scene.read_bytes()).hexdigest(),'errors':[],'captures':{}}
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader'],headless=True)
 try:
  c=b.new_context(viewport={'width':1280,'height':720},device_scale_factor=1);page=c.new_page();page.on('pageerror',lambda e:r['errors'].append(str(e)))
  page.goto('http://127.0.0.1:'+str(srv.server_address[1]),timeout=15000);page.get_by_role('tab',name='出力').click(timeout=10000);page.locator('input[type=file][accept*="json"]').set_input_files(str(scene));page.get_by_role('button',name='読み込んで置き換える',exact=True).click(timeout=10000)
  # Download authored JSON before composition toggle.
  with page.expect_download(timeout=10000) as dl:page.locator('button').filter(has_text=re.compile(r'^JSON')).first.click(timeout=10000)
  dl.value.save_as(root/'before.json')
  page.get_by_role('button',name=re.compile(r'^什器 '+re.escape(fixture['name'])+r'、')).click(timeout=10000)
  page.locator('button[data-group-value="three"]').click(timeout=10000);canvas=page.locator('canvas[aria-label="店舗3Dプレビュー"]');canvas.wait_for(timeout=10000)
  page.locator('button[data-group-value="viewing"]').click(timeout=10000)
  for _ in range(30):
   page.wait_for_timeout(250);d=canvas.evaluate('(e)=>({...e.dataset})')
   if d.get('fastBuiltinReadyCount')=='2':break
  assert d.get('fastBuiltinReadyCount')=='2',d
  focus=page.get_by_role('button',name='選択什器にフォーカス',exact=True);page.get_by_role('button',name='アイソメ表示',exact=True).click(timeout=10000)
  toggle=page.get_by_role('button',name='選択什器のみ一時表示',exact=True)
  session=c.new_cdp_session(page)
  def cap(name):
   page.wait_for_timeout(350)
   (root/(name+'.png')).write_bytes(base64.b64decode(session.send('Page.captureScreenshot',{'format':'png','fromSurface':True})['data']))
   r['captures'][name]={'dataset':canvas.evaluate('(e)=>({...e.dataset})'),'ariaPressed':toggle.get_attribute('aria-pressed') if toggle.count() else None,'focusEnabled':focus.is_enabled() if focus.count() else None}
   (root/'receipt.json').write_text(json.dumps(r,ensure_ascii=False,indent=2))
  cap('a');toggle.click();cap('b');toggle.click();cap('a2');toggle.click();cap('b2')
  page.locator('button[data-group-value="editing"]').click(timeout=10000);cap('editing')
  page.locator('button[data-group-value="viewing"]').click(timeout=10000)
  for _ in range(30):
   page.wait_for_timeout(250);d=canvas.evaluate('(e)=>({...e.dataset})')
   if d.get('fastBuiltinReadyCount')=='2':break
  cap('view-return')
  page.get_by_role('tab',name='出力').click(timeout=10000)
  with page.expect_download(timeout=10000) as dl:page.locator('button').filter(has_text=re.compile(r'^JSON')).first.click(timeout=10000)
  dl.value.save_as(root/'after.json')
 except Exception as e:r['errors'].append(str(e))
 finally:b.close();srv.shutdown()
(root/'receipt.json').write_text(json.dumps(r,ensure_ascii=False,indent=2));print(r['errors'])
