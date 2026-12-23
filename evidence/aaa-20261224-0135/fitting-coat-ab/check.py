from playwright.sync_api import sync_playwright
from pathlib import Path
import json,os,threading,http.server,socketserver,hashlib,base64,time,re
root=Path(__file__).resolve().parent;os.chdir(root);fixture=json.loads((root/'scene.json').read_text())['fixtures'][0];label=re.compile(r'^什器 '+re.escape(fixture['name'])+r'、')
srv=socketserver.TCPServer(('127.0.0.1',0),http.server.SimpleHTTPRequestHandler);threading.Thread(target=srv.serve_forever,daemon=True).start()
r={'sceneSha256':hashlib.sha256((root/'scene.json').read_bytes()).hexdigest(),'captures':{},'errors':[]}
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader'],headless=True)
 try:
  for variant,dist in [('a','baseline-dist'),('b','candidate-dist'),('a2','baseline-dist')]:
   c=b.new_context(viewport={'width':1280,'height':720},device_scale_factor=1);page=c.new_page();page.on('pageerror',lambda e:r['errors'].append(str(e)))
   page.goto('http://127.0.0.1:'+str(srv.server_address[1])+'/'+dist+'/index.html',timeout=15000)
   page.get_by_role('tab',name='出力').click(timeout=10000);page.locator('input[type=file][accept*="json"]').set_input_files(str(root/'scene.json'));page.get_by_role('button',name='読み込んで置き換える',exact=True).click(timeout=10000)
   page.get_by_role('button',name=label).click(timeout=10000);page.locator('button[data-group-value="three"]').click(timeout=10000)
   canvas=page.locator('canvas[aria-label="店舗3Dプレビュー"]');canvas.wait_for(timeout=10000)
   page.locator('button[data-group-value="viewing"]').click(timeout=10000)
   for i in range(25):
    page.wait_for_timeout(250);d=canvas.evaluate('(e)=>({...e.dataset})')
    if d.get('fastBuiltinReadyCount')=='1':break
   assert d.get('fastBuiltinReadyCount')=='1',d
   page.get_by_role('button',name='選択什器にフォーカス',exact=True).click(timeout=10000)
   page.wait_for_timeout(500)
   session=c.new_cdp_session(page)
   item={'distSha256':hashlib.sha256((root/dist/'index.html').read_bytes()).hexdigest(),'camera':{}}
   for name in ['iso','front']:
    if name=='front':page.get_by_role('button',name='選択什器の正面にフォーカス',exact=True).click(timeout=10000)
    page.wait_for_timeout(350);(root/(variant+'-'+name+'.png')).write_bytes(base64.b64decode(session.send('Page.captureScreenshot',{'format':'png','fromSurface':True})['data']));item['camera'][name]=canvas.evaluate('(e)=>({...e.dataset})')
   r['captures'][variant]=item;(root/'receipt.json').write_text(json.dumps(r,ensure_ascii=False,indent=2));c.close()
 except Exception as e:r['errors'].append(str(e))
 finally:b.close();srv.shutdown()
(root/'receipt.json').write_text(json.dumps(r,ensure_ascii=False,indent=2));print(r['errors'])
