from playwright.sync_api import sync_playwright
from pathlib import Path
import json,os,threading,http.server,socketserver,hashlib,base64,time,subprocess,re
out=Path(__file__).resolve().parent;scene=Path('/tmp/floorplan-20261223/2350/mbrc-isolated/scene.json')
j=json.loads(scene.read_text());fixture=next(f for f in j['fixtures'] if f.get('assetPresetId')=='maruzen-mbrc620');os.chdir('/tmp/floorplan-20261223/2350/mbrc-postproxy-snapshot')
srv=socketserver.TCPServer(('127.0.0.1',0),http.server.SimpleHTTPRequestHandler);threading.Thread(target=srv.serve_forever,daemon=True).start()
r={'distSha256':hashlib.sha256(Path('index.html').read_bytes()).hexdigest(),'sceneSha256':hashlib.sha256(scene.read_bytes()).hexdigest(),'errors':[],'captures':[],'targetFixtureId':fixture['id'],'targetName':fixture['name'],'environment':'actual VM SwiftShader, selection fit is camera-only'};frames=[]
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader'],headless=True);c=b.new_context(viewport={'width':1280,'height':720},device_scale_factor=1);page=c.new_page();page.on('pageerror',lambda e:r['errors'].append(str(e)))
 try:
  page.goto('http://127.0.0.1:'+str(srv.server_address[1]));page.get_by_role('tab',name='出力').click();page.locator('input[type=file][accept*="json"]').set_input_files(str(scene));page.get_by_role('button',name='読み込んで置き換える',exact=True).click(timeout=15000);page.wait_for_timeout(700)
  label=re.compile(r'^什器 '+re.escape(fixture['name'])+r'、')
  target=page.get_by_role('button',name=label);target.click(timeout=15000);r['selected2D']=target.get_attribute('aria-pressed')
  page.locator('button[data-group-value="three"]').click(timeout=15000);canvas=page.locator('canvas[aria-label="店舗3Dプレビュー"]');canvas.wait_for(timeout=15000);page.wait_for_timeout(400)
  page.get_by_role('button',name='アイソメ表示',exact=True).click();page.wait_for_timeout(400);page.screenshot(path=str(out/'editing-proxy.png'))
  r['datasets']=canvas.evaluate('(e)=>({...e.dataset})')
  r['pass']=r['selected2D']=='true' and (out/'editing-proxy.png').exists() and not r['errors']
 except Exception as e:r['errors'].append(str(e))
 finally:b.close();srv.shutdown()
(out/'receipt.json').write_text(json.dumps(r,ensure_ascii=False,indent=2));print(json.dumps(r,ensure_ascii=False))
