import json,os,threading,http.server,socketserver,hashlib,re,base64
from pathlib import Path
from playwright.sync_api import sync_playwright
out=Path('/tmp/floorplan-20261223/1520/seats');scene=Path('/tmp/floorplan-20261223/1520/eight/scene.json');os.chdir('/tmp/floorplan-20261223/repo/dist')
srv=socketserver.TCPServer(('127.0.0.1',0),http.server.SimpleHTTPRequestHandler);threading.Thread(target=srv.serve_forever,daemon=True).start()
r={'distSha256':hashlib.sha256(Path('index.html').read_bytes()).hexdigest(),'sceneSha256':hashlib.sha256(scene.read_bytes()).hexdigest(),'errors':[]}
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader'],headless=True);c=b.new_context(viewport={'width':1280,'height':720},accept_downloads=True);page=c.new_page();page.on('pageerror',lambda e:r['errors'].append(str(e)))
 try:
  page.goto('http://127.0.0.1:'+str(srv.server_address[1]));page.get_by_role('tab',name='出力').click();page.locator('input[type=file][accept*="json"]').set_input_files(str(scene));page.get_by_role('button',name='読み込んで置き換える',exact=True).click(timeout=12000);page.wait_for_timeout(700)
  page.locator('button[data-group-value="plan"]').click(timeout=12000);page.get_by_role('tab',name='指標').click();page.wait_for_timeout(500);r['metricText']=page.get_by_text('明示椅子',exact=False).first.inner_text(timeout=10000)
  r['pass']='明示椅子 4席' in r['metricText'] and 'その他推計 12席' in r['metricText']
  page.screenshot(path=str(out/'seats.png'))
  page.get_by_role('tab',name='編集').click();page.get_by_role('button',name=re.compile('^什器 スタッキングチェア')).click(timeout=8000);page.wait_for_timeout(250);page.screenshot(path=str(out/'chair-selection.png'))
  page.get_by_role('tab',name='出力').click()
  with page.expect_download(timeout=20000) as d:page.get_by_role('button',name=re.compile('^JSON プロジェクト保存')).click(timeout=15000)
  d.value.save_as(str(out/'roundtrip.json'));doc=json.loads((out/'roundtrip.json').read_text())
  r['chairFixtures']=[(f['id'],f.get('assetPresetId'),f['width'],f['depth'],f['height']) for f in doc['fixtures'] if f['kind']=='chair']
  r['roundtripPass']=len(r['chairFixtures'])==4 and any(f[1]=='ikea-sandsberg-chair-80605430-black' and f[2:]==(.39,.47,.77) for f in r['chairFixtures'])
 except Exception as e:r['errors'].append(str(e));page.screenshot(path=str(out/'failure.png'))
 finally:b.close();srv.shutdown()
(out/'receipt.json').write_text(json.dumps(r,ensure_ascii=False,indent=2));print(json.dumps(r,ensure_ascii=False,indent=2))
