from playwright.sync_api import sync_playwright
from pathlib import Path
import json,os,threading,http.server,socketserver,hashlib,base64,time,sys,re
root=Path(__file__).resolve().parent;out=root/sys.argv[1];out.mkdir(exist_ok=True)
scene=root/'scene.json'
j=json.loads(scene.read_text());fixture=next(f for f in j['fixtures'] if f.get('assetPresetId')=='hoshizaki-rt120mncgml')
os.chdir(str(root/'baseline-dist') if sys.argv[1].startswith('a') else str(root/'candidate-dist'))
srv=socketserver.TCPServer(('127.0.0.1',0),http.server.SimpleHTTPRequestHandler);threading.Thread(target=srv.serve_forever,daemon=True).start()
r={'distSha256':hashlib.sha256(Path('index.html').read_bytes()).hexdigest(),'sceneSha256':hashlib.sha256(scene.read_bytes()).hexdigest(),'errors':[],'captures':{},'environment':'actual VM SwiftShader'}
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader'],headless=True);c=b.new_context(viewport={'width':1280,'height':720},device_scale_factor=1);page=c.new_page();page.on('pageerror',lambda e:r['errors'].append(str(e)))
 try:
  page.goto('http://127.0.0.1:'+str(srv.server_address[1]));page.get_by_role('tab',name='出力').click();page.locator('input[type=file][accept*="json"]').set_input_files(str(scene));page.get_by_role('button',name='読み込んで置き換える',exact=True).click(timeout=15000)
  label=re.compile(r'^什器 '+re.escape(fixture['name'])+r'、');page.get_by_role('button',name=label).click(timeout=15000)
  page.locator('button[data-group-value="three"]').click(timeout=15000);canvas=page.locator('canvas[aria-label="店舗3Dプレビュー"]');canvas.wait_for(timeout=15000)
  page.locator('button[data-group-value="viewing"]').click(timeout=15000)
  for i in range(45):
   page.wait_for_timeout(400);d=canvas.evaluate('(e)=>({...e.dataset})')
   if d.get('fastBuiltinReadyCount')=='2':break
  assert d.get('fastBuiltinReadyCount')=='2',d
  page.get_by_role('button',name='アイソメ表示',exact=True).click()
  focus=page.get_by_role('button',name='選択什器にフォーカス',exact=True)
  if not focus.is_enabled():
   page.locator('button[data-group-value="split"]').click();page.get_by_role('button',name=label).click(timeout=10000);page.locator('button[data-group-value="three"]').click();page.wait_for_timeout(700)
  session=c.new_cdp_session(page)
  def cap(n):
   page.wait_for_timeout(500);(out/(n+'.png')).write_bytes(base64.b64decode(session.send('Page.captureScreenshot',{'format':'png','fromSurface':True})['data']))
   r['captures'][n]=canvas.evaluate('(e)=>({...e.dataset})')
  cap('far');focus.click();cap('rt-iso');page.get_by_role('button',name='選択什器の正面にフォーカス',exact=True).click();cap('rt-front')
  page.locator('button[data-group-value="split"]').click();bds=next(f for f in j['fixtures'] if f.get('assetPresetId')=='maruzen-bds156');page.get_by_role('button',name=re.compile(r'^什器 '+re.escape(bds['name'])+r'、')).click(timeout=10000)
  page.locator('button[data-group-value="three"]').click();page.wait_for_timeout(600)
  page.get_by_role('button',name='アイソメ表示',exact=True).click();page.get_by_role('button',name='選択什器にフォーカス',exact=True).click();cap('bds-iso');page.get_by_role('button',name='選択什器の正面にフォーカス',exact=True).click();cap('bds-front')
  page.get_by_role('button',name='アイソメ表示',exact=True).click();cap('far-return')
 except Exception as e:r['errors'].append(str(e))
 finally:b.close();srv.shutdown()
(out/'receipt.json').write_text(json.dumps(r,ensure_ascii=False,indent=2)); print(json.dumps({k:v for k,v in r.items() if k!='captures'}))
