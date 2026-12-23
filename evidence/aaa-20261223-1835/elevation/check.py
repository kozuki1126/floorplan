from playwright.sync_api import sync_playwright
from pathlib import Path
import os,threading,http.server,socketserver,json,re,hashlib
out=Path('/tmp/floorplan-20261223/1835/elevation');os.chdir('/tmp/floorplan-20261223/repo/dist')
srv=socketserver.TCPServer(('127.0.0.1',0),http.server.SimpleHTTPRequestHandler);threading.Thread(target=srv.serve_forever,daemon=True).start()
r={'distSha256':hashlib.sha256(Path('index.html').read_bytes()).hexdigest(),'environment':'actual browser A3 wall-elevation PDF export; raster not vector or certified physical print','errors':[]}
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',args=['--no-sandbox'],headless=True)
 c=b.new_context(viewport={'width':1280,'height':720},accept_downloads=True);page=c.new_page();page.on('pageerror',lambda e:r['errors'].append(str(e)))
 try:
  page.goto('http://127.0.0.1:'+str(srv.server_address[1]),wait_until='domcontentloaded')
  page.get_by_role('tab',name='出力').click(timeout=20000)
  page.locator('input[type=file][accept*="json"]').set_input_files(str(out/'scene.json'))
  page.get_by_role('button',name='読み込んで置き換える',exact=True).click(timeout=12000)
  page.wait_for_timeout(500)
  with page.expect_download(timeout=65000) as d:page.get_by_role('button',name=re.compile('^壁展開図 Hybrid PDF')).click(timeout=15000)
  d.value.save_as(str(out/'elevation.pdf'))
  r['file']={'filename':d.value.suggested_filename,'bytes':(out/'elevation.pdf').stat().st_size,'sha256':hashlib.sha256((out/'elevation.pdf').read_bytes()).hexdigest()}
  page.screenshot(path=str(out/'export-ui.png'))
 except Exception as e:r['errors'].append(str(e));page.screenshot(path=str(out/'failure.png'))
 finally:b.close();srv.shutdown()
(out/'receipt.json').write_text(json.dumps(r,ensure_ascii=False,indent=2));print(json.dumps(r,ensure_ascii=False))
