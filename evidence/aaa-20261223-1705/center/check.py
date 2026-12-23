from pathlib import Path
from playwright.sync_api import sync_playwright
import json,re,os,threading,http.server,socketserver,hashlib,base64,shutil,math
out=Path('/tmp/floorplan-20261223/1705/coordinate-center');dist=out/'snapshot';dist.mkdir(exist_ok=True)
shutil.copy('/tmp/floorplan-20261223/repo/dist/index.html',dist/'index.html')
scene=out/'scene.json';x=json.load(open('/tmp/floorplan-20261223/1620/ui-retry/added.json'));scene.write_text(json.dumps(x,ensure_ascii=False))
fixtureId='qa-table1';os.chdir(dist);srv=socketserver.TCPServer(('127.0.0.1',0),http.server.SimpleHTTPRequestHandler);threading.Thread(target=srv.serve_forever,daemon=True).start()
r={'distSha256':hashlib.sha256(Path('index.html').read_bytes()).hexdigest(),'sceneSha256':hashlib.sha256(scene.read_bytes()).hexdigest(),'errors':[]}
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path='/tmp/chromium',args=['--no-sandbox','--disable-gpu'],headless=True)
 ctx=browser.new_context(viewport={'width':1280,'height':720},accept_downloads=True);page=ctx.new_page();page.on('pageerror',lambda e:r['errors'].append(str(e)))
 try:
  page.goto('http://127.0.0.1:'+str(srv.server_address[1]));page.get_by_role('tab',name='出力').click(timeout=12000);page.locator('input[type=file][accept*="json"]').set_input_files(str(scene));page.get_by_role('button',name='読み込んで置き換える',exact=True).click(timeout=12000)
  page.wait_for_timeout(350);page.locator('button[data-group-value="plan"]').click(timeout=12000);page.get_by_role('tab',name='編集').click()
  el=page.locator('#floorplan-editor-fixture-'+fixtureId);el.focus(timeout=12000);el.press('Enter')
  selected=page.locator('fieldset.selected-properties'); select=selected.get_by_role('combobox',name='什器寸法の入力単位')
  field=lambda name:selected.locator('label.field').filter(has_text=re.compile('^'+name)).locator('input')
  xx=field('X');ww=field('幅')
  anchor=selected.get_by_role('combobox',name='什器座標基準')
  r['beforeInput']={'unit':select.input_value(),'anchor':anchor.input_value(),'x':xx.input_value(),'width':ww.input_value()}
  select.select_option('mm');anchor.select_option('center');page.wait_for_timeout(150)
  r['centerInput']={'anchor':anchor.input_value(),'x':xx.input_value(),'width':ww.input_value()}
  xx.fill('5123.5');xx.press('Enter')
  ww.fill('1200+25');ww.press('Enter');page.wait_for_timeout(300)
  r['centerEdited']={'x':xx.input_value(),'width':ww.input_value()}
  session=ctx.new_cdp_session(page)
  def cap(n):(out/(n+'.png')).write_bytes(base64.b64decode(session.send('Page.captureScreenshot',{'format':'png','fromSurface':True})['data']))
  selected.locator('label.field').filter(has_text='座標基準').scroll_into_view_if_needed();cap('center-edited')
  anchor.select_option('corner');page.wait_for_timeout(120);r['cornerEdited']={'x':xx.input_value(),'width':ww.input_value()};cap('corner-edited')
  def doc(n):
   page.get_by_role('tab',name='出力').click(timeout=12000)
   with page.expect_download(timeout=15000) as d:page.get_by_role('button',name=re.compile('^JSON プロジェクト保存')).click(timeout=12000)
   d.value.save_as(str(out/(n+'.json')));return next(f for f in json.loads((out/(n+'.json')).read_text())['fixtures'] if f['id']==fixtureId)
  r['saved']=doc('saved')
  page.get_by_role('button',name='元に戻す').click();page.wait_for_timeout(180);r['undoWidth']=doc('undo-width')
  page.get_by_role('button',name='元に戻す').click();page.wait_for_timeout(180);r['undoX']=doc('undo-x')
  r['pass']=r['beforeInput']=={'unit':'m','anchor':'corner','x':'4','width':'1.2'} and r['centerInput']=={'anchor':'center','x':'4600','width':'1200'} and r['centerEdited']=={'x':'5123.5','width':'1225'} and r['cornerEdited']=={'x':'4511','width':'1225'} and math.isclose(r['saved']['x'],4.511) and math.isclose(r['saved']['width'],1.225) and math.isclose(r['saved']['x']+r['saved']['width']/2,5.1235) and math.isclose(r['undoWidth']['x'],4.5235) and math.isclose(r['undoWidth']['width'],1.2) and math.isclose(r['undoX']['x'],4) and math.isclose(r['undoX']['width'],1.2)
 except Exception as e:r['errors'].append(str(e));page.screenshot(path=str(out/'failure.png'),timeout=10000)
 finally:browser.close();srv.shutdown()
(out/'receipt.json').write_text(json.dumps(r,ensure_ascii=False,indent=2));print(json.dumps(r,ensure_ascii=False,indent=2))
