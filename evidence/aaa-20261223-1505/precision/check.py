from playwright.sync_api import sync_playwright
from pathlib import Path
import json,re,os,threading,http.server,socketserver,hashlib,base64
out=Path('/tmp/floorplan-20261223/1505/precision');scene=Path('/tmp/floorplan-20261223/1450/cafe/scene.json');os.chdir('/tmp/floorplan-20261223/repo/dist')
srv=socketserver.TCPServer(('127.0.0.1',0),http.server.SimpleHTTPRequestHandler);threading.Thread(target=srv.serve_forever,daemon=True).start()
r={'distSha256':hashlib.sha256(Path('index.html').read_bytes()).hexdigest(),'sceneSha256':hashlib.sha256(scene.read_bytes()).hexdigest(),'errors':[]}
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader'],headless=True);c=b.new_context(viewport={'width':1280,'height':720},accept_downloads=True);page=c.new_page();page.on('pageerror',lambda e:r['errors'].append(str(e)))
 try:
  page.goto('http://127.0.0.1:'+str(srv.server_address[1]));page.get_by_role('tab',name='出力').click();page.locator('input[type=file][accept*="json"]').set_input_files(str(scene));page.get_by_role('button',name='読み込んで置き換える',exact=True).click(timeout=12000);page.wait_for_timeout(1000)
  page.locator('button[data-group-value="plan"]').click(timeout=12000);page.get_by_role('tab',name='編集').click()
  session=c.new_cdp_session(page)
  def cap(n):(out/(n+'.png')).write_bytes(base64.b64decode(session.send('Page.captureScreenshot',{'format':'png','fromSurface':True})['data']))
  def doc(n):
   page.get_by_role('tab',name='出力').click()
   with page.expect_download(timeout=20000) as d:page.get_by_role('button',name=re.compile('^JSON プロジェクト保存')).click(timeout=15000)
   d.value.save_as(str(out/(n+'.json')));x=json.loads((out/(n+'.json')).read_text());a=next(f for f in x['fixtures'] if f.get('assetPresetId')=='tanico-tre-wt180nb');b=next(f for f in x['fixtures'] if f.get('assetPresetId')=='maruzen-m822e');return {'table':{'id':a['id'],'x':a['x'],'y':a['y'],'width':a['width'],'height':a['height']},'stove':{'id':b['id'],'x':b['x'],'y':b['y'],'support':b['supportFixtureId']}}
  r['before']=doc('before');page.get_by_role('tab',name='編集').click()
  # Keyboard focus via visible 2D SVG fixture, exact metrological input.
  f=page.get_by_role('button',name=re.compile('^什器 2口ガステーブルコンロ'));f.click(timeout=8000)
  cap('stove-selected');page.get_by_role('button',name=re.compile('支持什器を選択')).click(timeout=8000);cap('support-selected')
  field=page.locator('fieldset.property-fields label.field').filter(has_text=re.compile(r'^X')).locator('input')
  field.wait_for(timeout=10000);field.scroll_into_view_if_needed();r['oldInput']=field.input_value();cap('before-edit')
  field.fill('3350mm+125mm');field.press('Enter');page.wait_for_timeout(500);r['newInput']=field.input_value();cap('after-edit')
  r['after']=doc('after')
  page.get_by_role('button',name='元に戻す').click(timeout=10000);page.wait_for_timeout(500);r['undo']=doc('undo')
  page.get_by_role('button',name='やり直す').click(timeout=10000);page.wait_for_timeout(500);r['redo']=doc('redo')
  r['pass']=abs(r['after']['table']['x']-3.475)<1e-9 and abs(r['after']['stove']['x']-(r['before']['stove']['x']+.125))<1e-9 and r['undo']==r['before'] and r['redo']==r['after'] and r['after']['stove']['support']==r['after']['table']['id']
 except Exception as e:r['errors'].append(str(e))
 finally:b.close();srv.shutdown()
(out/'receipt.json').write_text(json.dumps(r,ensure_ascii=False,indent=2));print(json.dumps(r,ensure_ascii=False,indent=2))
