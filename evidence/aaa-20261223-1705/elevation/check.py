from playwright.sync_api import sync_playwright
from pathlib import Path
import os,threading,http.server,socketserver,json,re,hashlib,zipfile,xml.etree.ElementTree as ET
out=Path('/tmp/floorplan-20261223/1705/elevation');os.chdir('/tmp/floorplan-20261223/repo/dist')
srv=socketserver.TCPServer(('127.0.0.1',0),http.server.SimpleHTTPRequestHandler);threading.Thread(target=srv.serve_forever,daemon=True).start()
r={'distSha256':hashlib.sha256(Path('index.html').read_bytes()).hexdigest(),'environment':'VM Chromium actual export button, conceptual elevation, not physical print or JIS certification','errors':[]}
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',args=['--no-sandbox'],headless=True)
 c=b.new_context(viewport={'width':1280,'height':720},accept_downloads=True);page=c.new_page();page.on('pageerror',lambda e:r['errors'].append(str(e)))
 try:
  page.goto('http://127.0.0.1:'+str(srv.server_address[1]),wait_until='domcontentloaded')
  page.get_by_role('tab',name='出力').click(timeout=20000)
  page.locator('input[type=file][accept*="json"]').set_input_files(str(out/'scene.json'))
  page.get_by_role('button',name='読み込んで置き換える',exact=True).click(timeout=12000)
  page.wait_for_timeout(700)
  with page.expect_download(timeout=40000) as d:page.get_by_role('button',name=re.compile('^壁展開図ZIP')).click(timeout=15000)
  d.value.save_as(str(out/'walls.zip'))
  r['file']={'filename':d.value.suggested_filename,'bytes':(out/'walls.zip').stat().st_size,'sha256':hashlib.sha256((out/'walls.zip').read_bytes()).hexdigest()}
  ns={'s':'http://www.w3.org/2000/svg'};r['sheets']=[]
  with zipfile.ZipFile(out/'walls.zip') as z:
   for n in z.namelist():
    assert '/' not in n;data=z.read(n);(out/n).write_bytes(data);e=ET.fromstring(data);meta=json.loads(e.find('s:metadata',ns).text)
    r['sheets'].append({'filename':n,'metadata':meta,'size':[e.attrib['width'],e.attrib['height']],'face':[q.attrib for q in e.findall(".//s:rect[@data-role='wall-face']",ns)],'openings':[q.attrib for q in e.findall(".//s:rect[@data-role='wall-opening']",ns)],'mounts':[q.attrib for q in e.findall(".//s:rect[@data-role='wall-mounted-reference']",ns)]})
  pos=next(q for q in r['sheets'] if q['metadata']['wallId']=='qa-back-wall' and q['metadata']['side']==1);neg=next(q for q in r['sheets'] if q['metadata']['wallId']=='qa-back-wall' and q['metadata']['side']==-1)
  r['pass']=len(r['sheets'])==6 and all(q['size']==['420mm','297mm'] for q in r['sheets']) and pos['metadata']['lengthMm']==9880 and len(pos['openings'])==1 and len(neg['openings'])==1 and len(pos['mounts'])==1 and not neg['mounts'] and pos['mounts'][0]['data-reference-fl-base-mm']=='2485' and pos['openings'][0]['data-width-mm']=='1200' and pos['openings'][0]['data-height-mm']=='1050'
  page.screenshot(path=str(out/'export-ui.png'))
 except Exception as e:r['errors'].append(str(e));page.screenshot(path=str(out/'failure.png'))
 finally:b.close();srv.shutdown()
(out/'receipt.json').write_text(json.dumps(r,ensure_ascii=False,indent=2));print(json.dumps(r,ensure_ascii=False)[:7000])
