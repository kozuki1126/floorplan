from playwright.sync_api import sync_playwright
from pathlib import Path
import json,re,os,threading,http.server,socketserver,hashlib,base64
out=Path('/tmp/floorplan-20261223/1535/ux');scene=out/'scene.json';os.chdir('/tmp/floorplan-20261223/repo/dist')
srv=socketserver.TCPServer(('127.0.0.1',0),http.server.SimpleHTTPRequestHandler);threading.Thread(target=srv.serve_forever,daemon=True).start()
r={'distSha256':hashlib.sha256(Path('index.html').read_bytes()).hexdigest(),'sceneSha256':hashlib.sha256(scene.read_bytes()).hexdigest(),'errors':[]}
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader'],headless=True);c=b.new_context(viewport={'width':1280,'height':720},accept_downloads=True);page=c.new_page();page.on('pageerror',lambda e:r['errors'].append(str(e)))
 try:
  page.goto('http://127.0.0.1:'+str(srv.server_address[1]));page.get_by_role('tab',name='出力').click();page.locator('input[type=file][accept*="json"]').set_input_files(str(scene));page.get_by_role('button',name='読み込んで置き換える',exact=True).click(timeout=12000);page.wait_for_timeout(500)
  page.locator('button[data-group-value="plan"]').click(timeout=12000)
  session=c.new_cdp_session(page)
  def cap(n):(out/(n+'.png')).write_bytes(base64.b64decode(session.send('Page.captureScreenshot',{'format':'png','fromSurface':True})['data']))
  def doc(n):
   page.get_by_role('tab',name='出力').click()
   with page.expect_download(timeout=20000) as d:page.get_by_role('button',name=re.compile('^JSON プロジェクト保存')).click(timeout=15000)
   d.value.save_as(str(out/(n+'.json')));x=json.loads((out/(n+'.json')).read_text());return {'fixtures':[{k:f.get(k) for k in ['id','fixtureTypeId','assetPresetId','x','y','width','depth','height','rotation']} for f in x['fixtures']], 'assets':[a['id'] for a in x['assets']], 'types':[a['id'] for a in x['fixtureTypes']]}
  r['before']=doc('before');page.get_by_role('tab',name='編集').click()
  page.get_by_role('button',name=re.compile('^什器 スタッキングチェア')).click(timeout=8000)
  page.get_by_role('combobox',name='追加複製数').select_option('3');cap('before')
  page.get_by_role('button',name='まとめて複製（+3件）').click(timeout=10000);page.wait_for_timeout(500);cap('after')
  r['after']=doc('after')
  page.get_by_role('button',name='元に戻す').click(timeout=10000);page.wait_for_timeout(250);r['undo']=doc('undo')
  page.get_by_role('button',name='やり直す').click(timeout=10000);page.wait_for_timeout(250);r['redo']=doc('redo')
  r['pass']=len(r['before']['fixtures'])==1 and len(r['after']['fixtures'])==4 and r['before']['assets']==r['after']['assets'] and r['before']['types']==r['after']['types'] and r['undo']==r['before'] and r['redo']==r['after'] and all(f['fixtureTypeId']==r['before']['fixtures'][0]['fixtureTypeId'] and [f['width'],f['depth'],f['height']]==[.39,.47,.77] for f in r['after']['fixtures'])
 except Exception as e:r['errors'].append(str(e))
 finally:b.close();srv.shutdown()
(out/'receipt.json').write_text(json.dumps(r,ensure_ascii=False,indent=2));print(json.dumps(r,ensure_ascii=False,indent=2))
