from playwright.sync_api import sync_playwright
from pathlib import Path
import os,threading,http.server,socketserver,json,re,hashlib,time
out=Path('/tmp/floorplan-20261223/1620/pdf');os.chdir('/tmp/floorplan-20261223/repo/dist')
srv=socketserver.TCPServer(('127.0.0.1',0),http.server.SimpleHTTPRequestHandler);threading.Thread(target=srv.serve_forever,daemon=True).start()
r={'distSha256':hashlib.sha256(Path('index.html').read_bytes()).hexdigest(),'environment':'VM Chromium actual export buttons; physical print not verified'}
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader'],headless=True)
 c=b.new_context(viewport={'width':1280,'height':720},accept_downloads=True);page=c.new_page()
 try:
  page.goto('http://127.0.0.1:'+str(srv.server_address[1]),wait_until='domcontentloaded')
  page.get_by_role('tab',name='出力').click(timeout=20000)
  page.locator('input[type=file][accept*="json"]').set_input_files('/tmp/floorplan-20261223/1620/hvac/scene.json')
  page.get_by_role('button',name='読み込んで置き換える',exact=True).click(timeout=12000)
  page.wait_for_timeout(700)
  with page.expect_download(timeout=40000) as d:page.get_by_role('button',name=re.compile('^SVG図面')).click(timeout=15000)
  d.value.save_as(str(out/'actual.svg'))
  with page.expect_download(timeout=40000) as d:page.get_by_role('button',name=re.compile('^什器表CSV')).click(timeout=15000)
  d.value.save_as(str(out/'fixtures.csv'))
  for key,label in [('regular','A3設計図PDF'),('hybrid','A3寸法線ベクターPDF（試作）'),('gray','灰色A3 PDF（試作）')]:
   with page.expect_download(timeout=40000) as d:page.get_by_role('button',name=re.compile('^'+re.escape(label))).click(timeout=15000)
   d.value.save_as(str(out/(key+'.pdf')))
   r[key]={'filename':d.value.suggested_filename,'bytes':(out/(key+'.pdf')).stat().st_size,'sha256':hashlib.sha256((out/(key+'.pdf')).read_bytes()).hexdigest()}
   page.wait_for_timeout(200)
 except Exception as e:r['error']=str(e);page.screenshot(path=str(out/'failure.png'))
 finally:(out/'receipt.json').write_text(json.dumps(r,ensure_ascii=False,indent=2));b.close();srv.shutdown();print(r)
