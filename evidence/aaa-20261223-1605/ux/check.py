from playwright.sync_api import sync_playwright
from pathlib import Path
import json,re,os,threading,http.server,socketserver,hashlib,base64
out=Path('/tmp/floorplan-20261223/1605/ux-final');scene=out/'scene.json';q=json.loads((out/'target.json').read_text());os.chdir('/tmp/floorplan-20261223/repo/dist')
srv=socketserver.TCPServer(('127.0.0.1',0),http.server.SimpleHTTPRequestHandler);threading.Thread(target=srv.serve_forever,daemon=True).start()
r={'distSha256':hashlib.sha256(Path('index.html').read_bytes()).hexdigest(),'sceneSha256':hashlib.sha256(scene.read_bytes()).hexdigest(),'errors':[]}
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path='/tmp/chromium',args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader'],headless=True);c=browser.new_context(viewport={'width':1280,'height':720},accept_downloads=True);page=c.new_page();page.on('pageerror',lambda e:r['errors'].append(str(e)))
 try:
  page.goto('http://127.0.0.1:'+str(srv.server_address[1]));page.get_by_role('tab',name='出力').click();page.locator('input[type=file][accept*="json"]').set_input_files(str(scene));page.get_by_role('button',name='読み込んで置き換える',exact=True).click(timeout=12000);page.wait_for_timeout(800);page.locator('button[data-group-value="plan"]').click(timeout=12000)
  session=c.new_cdp_session(page)
  def cap(n):(out/(n+'.png')).write_bytes(base64.b64decode(session.send('Page.captureScreenshot',{'format':'png','fromSurface':True})['data']))
  def doc(n):
   page.get_by_role('tab',name='出力').click()
   with page.expect_download(timeout=20000) as d:page.get_by_role('button',name=re.compile('^JSON プロジェクト保存')).click(timeout=15000)
   d.value.save_as(str(out/(n+'.json')));x=json.loads((out/(n+'.json')).read_text());return next(f for f in x['fixtures'] if f['id']==q['id'])
  def selectChild():
   page.get_by_role('tab',name='編集').click();page.get_by_role('button',name=re.compile('^什器 POS移動対象')).click(timeout=10000)
  r['before']=doc('before');selectChild()
  sel=page.get_by_role('combobox',name='設置先');r['labels']=[o.inner_text() for o in sel.locator('option').all()];sel.scroll_into_view_if_needed();cap('before')
  sel.select_option(q['targetSupport']);page.wait_for_timeout(400);cap('after');r['after']=doc('after')
  selectChild();sel=page.get_by_role('combobox',name='設置先');sel.select_option(q['tiny']);page.wait_for_timeout(400);cap('rejected')
  if page.get_by_role('dialog').count():
   r['rejection']=page.get_by_role('dialog').inner_text();page.get_by_role('dialog').get_by_role('button',name='閉じる').click(timeout=8000)
  r['rejected']=doc('rejected')
  page.get_by_role('button',name='元に戻す').click(timeout=10000);page.wait_for_timeout(250);r['undo']=doc('undo')
  page.get_by_role('button',name='やり直す').click(timeout=10000);page.wait_for_timeout(250);r['redo']=doc('redo')
  a=r['after'];b=next(f for f in json.loads(scene.read_text())['fixtures'] if f['id']=='qa-occupied-pos');overlap=max(0,min(a['x']+a['width'],b['x']+b['width'])-max(a['x'],b['x']))*max(0,min(a['y']+a['depth'],b['y']+b['depth'])-max(a['y'],b['y']))
  r['overlapM2']=overlap;r['pass']=a['supportFixtureId']==q['targetSupport'] and overlap==0 and r['rejected']==a and r['undo']==r['before'] and r['redo']==a and all(a.get(k)==r['before'].get(k) for k in ['id','width','depth','height','fixtureTypeId','assetPresetId'])
 except Exception as e:r['errors'].append(str(e));page.screenshot(path=str(out/'failure.png'),timeout=10000)
 finally:browser.close();srv.shutdown()
(out/'receipt.json').write_text(json.dumps(r,ensure_ascii=False,indent=2));print(json.dumps(r,ensure_ascii=False,indent=2))
