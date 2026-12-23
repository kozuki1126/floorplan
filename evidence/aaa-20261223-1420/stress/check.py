from playwright.sync_api import sync_playwright
from pathlib import Path
import json,os,threading,http.server,socketserver,hashlib,time
out=Path('/tmp/floorplan-20261223/1420/stress');scene=out.parent/'kitchen.json';os.chdir('/tmp/floorplan-20261223/repo/dist')
srv=socketserver.TCPServer(('127.0.0.1',0),http.server.SimpleHTTPRequestHandler);threading.Thread(target=srv.serve_forever,daemon=True).start()
r={'distSha256':hashlib.sha256(Path('index.html').read_bytes()).hexdigest(),'sceneSha256':hashlib.sha256(scene.read_bytes()).hexdigest(),'errors':[],'cycles':[]}
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader'],headless=True);c=b.new_context(viewport={'width':1280,'height':720});page=c.new_page();page.on('pageerror',lambda e:r['errors'].append(str(e)))
 try:
  page.goto('http://127.0.0.1:'+str(srv.server_address[1]),wait_until='domcontentloaded');page.get_by_role('tab',name='出力').click();page.locator('input[type=file][accept*="json"]').set_input_files(str(scene));page.get_by_role('button',name='読み込んで置き換える',exact=True).click(timeout=12000);page.wait_for_timeout(1000)
  page.locator('button[data-group-value="three"]').click(timeout=15000)
  def state():
   return page.evaluate("""()=>{const c=document.querySelector('canvas[aria-label="店舗3Dプレビュー"]'),p=document.querySelector('.three-panel');return {panel:p?.dataset.qualityState,key:c?.dataset.renderedQualityKey,requested:c?.dataset.requestedQualityKey,ready:c?.dataset.fastBuiltinReadyCount,failed:c?.dataset.fastBuiltinFailedCount,tri:c?.dataset.fastBuiltinTriangles,draw:c?.dataset.drawCalls,sceneTri:c?.dataset.renderedTriangles,gl:c?.dataset.fastBuiltinProofWebglError,context:c?.dataset.fastBuiltinProofContextLost}}""")
  def wait(key,count):
   t=time.monotonic();last=None
   for _ in range(40):
    page.wait_for_timeout(250);last=state()
    if (last.get('key') or '').startswith(key) and last.get('ready')==str(count) and last.get('panel')=='ready':return {**last,'elapsedMs':round((time.monotonic()-t)*1000),'pass':True}
   return {**(last or {}),'elapsedMs':round((time.monotonic()-t)*1000),'pass':False}
  r['initialEditing']=wait('editing:',0)
  for delay in [0,100,300]:
   page.locator('button[data-group-value="viewing"]').click(timeout=10000);page.wait_for_timeout(delay);before=state()
   page.locator('button[data-group-value="editing"]').click(timeout=10000);editing=wait('editing:',0)
   page.locator('button[data-group-value="viewing"]').click(timeout=10000);viewing=wait('viewing:',4)
   page.locator('button[data-group-value="editing"]').click(timeout=10000);restored=wait('editing:',0)
   r['cycles'].append({'delayMs':delay,'beforeCancel':before,'cancelledEditing':editing,'viewing':viewing,'restored':restored})
   (out/'receipt.json').write_text(json.dumps(r,indent=2))
 except Exception as e:r['errors'].append(str(e))
 finally:b.close();srv.shutdown()
(out/'receipt.json').write_text(json.dumps(r,indent=2));print(json.dumps(r,indent=2))
