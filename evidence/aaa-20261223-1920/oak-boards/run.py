from playwright.sync_api import sync_playwright
from pathlib import Path
import json,threading,http.server,socketserver,os,hashlib
out=Path(__file__).resolve().parent;os.chdir(out)
srv=socketserver.TCPServer(('127.0.0.1',0),http.server.SimpleHTTPRequestHandler);threading.Thread(target=srv.serve_forever,daemon=True).start()
r={'bundleSha':hashlib.sha256(Path('bundle.js').read_bytes()).hexdigest(),'errors':[],'cases':[]}
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader'],headless=True);page=b.new_page(viewport={'width':960,'height':540},device_scale_factor=1);page.on('pageerror',lambda e:r['errors'].append(str(e)))
 try:
  page.goto('http://127.0.0.1:'+str(srv.server_address[1]));page.wait_for_function('window.ready===true',timeout=25000);r['meta']=page.evaluate('window.meta')
  for distance in ['near','far']:
   page.evaluate('(key)=>window.setDistance(key)',distance)
   for mode in ['rebuilt','quietBoards','clearBoards','rebuilt']:
    x=page.evaluate('(mode)=>window.renderMode(mode)',mode);suffix='-restore' if any(v.get('distance')==distance and v['mode']==mode for v in r['cases']) else '';page.locator('canvas').screenshot(path=str(out/(distance+'-'+mode+suffix+'.png')));x['distance']=distance;r['cases'].append(x)
 except Exception as e:r['errors'].append(str(e))
 finally:b.close();srv.shutdown()
(out/'receipt.json').write_text(json.dumps(r,indent=2));print(json.dumps(r))
