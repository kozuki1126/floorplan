from pathlib import Path
from playwright.sync_api import sync_playwright
import json,re,os,threading,http.server,socketserver,hashlib,base64,shutil,math
out=Path('/tmp/floorplan-20261223/1805/reference-align');dist=out/'snapshot';dist.mkdir(exist_ok=True)
shutil.copy('/tmp/floorplan-20261223/repo/dist/index.html',dist/'index.html')
scene=out/'scene.json';x=json.load(open('/tmp/floorplan-20261223/1620/ui-retry/added.json')); fixtureId='qa-table1'; f=next(v for v in x['fixtures'] if v['id']==fixtureId);f.update(x=4.1235,y=4.2235,rotation=30); ref=next(v for v in x['fixtures'] if v['id']=='qa-table2');ref.update(width=.8,depth=.5,rotation=60,locked=True);scene.write_text(json.dumps(x,ensure_ascii=False))
os.chdir(dist);srv=socketserver.TCPServer(('127.0.0.1',0),http.server.SimpleHTTPRequestHandler);threading.Thread(target=srv.serve_forever,daemon=True).start()
r={'distSha256':hashlib.sha256(Path('index.html').read_bytes()).hexdigest(),'sceneSha256':hashlib.sha256(scene.read_bytes()).hexdigest(),'errors':[]}
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path='/tmp/chromium',args=['--no-sandbox','--disable-gpu'],headless=True)
 ctx=browser.new_context(viewport={'width':1280,'height':720},accept_downloads=True);page=ctx.new_page();page.on('pageerror',lambda e:r['errors'].append(str(e)))
 try:
  page.goto('http://127.0.0.1:'+str(srv.server_address[1]));page.get_by_role('tab',name='出力').click(timeout=12000);page.locator('input[type=file][accept*="json"]').set_input_files(str(scene));page.get_by_role('button',name='読み込んで置き換える',exact=True).click(timeout=12000)
  page.wait_for_timeout(350);page.locator('button[data-group-value="plan"]').click(timeout=12000);page.get_by_role('tab',name='編集').click()
  el=page.locator('#floorplan-editor-fixture-'+fixtureId);el.focus(timeout=12000);el.press('Enter')
  selected=page.locator('fieldset.selected-properties');selected.get_by_role('combobox',name='什器寸法の入力単位').select_option('mm');
  field=lambda name:selected.locator('label.field').filter(has_text=re.compile('^'+name)).locator('input')
  xx=field('X');yy=field('Y'); r['beforeInput']={'x':xx.input_value(),'y':yy.input_value()}
  reference=selected.get_by_role('combobox',name='整列基準什器');datum=selected.get_by_role('combobox',name='什器整列方法');button=selected.get_by_role('button',name='基準什器に整列',exact=True)
  assert reference.locator('option[value="qa-table1"]').count()==0 and reference.locator('option[value="fix_mxzt58el_1hngvh"]').count()==0
  reference.select_option('qa-table2');datum.select_option('x-min');button.click();page.wait_for_timeout(120)
  r['edgeInput']={'x':xx.input_value(),'y':yy.input_value()}
  session=ctx.new_cdp_session(page)
  def cap(n):(out/(n+'.png')).write_bytes(base64.b64decode(session.send('Page.captureScreenshot',{'format':'png','fromSurface':True})['data']))
  datum.scroll_into_view_if_needed();cap('edge-aligned')
  button.click();page.wait_for_timeout(80);datum.select_option('x-center');button.click();page.wait_for_timeout(120);r['centerInput']={'x':xx.input_value(),'y':yy.input_value()};cap('center-aligned')
  def doc(n):
   page.get_by_role('tab',name='出力').click(timeout=12000)
   with page.expect_download(timeout=15000) as d:page.get_by_role('button',name=re.compile('^JSON プロジェクト保存')).click(timeout=12000)
   d.value.save_as(str(out/(n+'.json'))); fixtures=json.loads((out/(n+'.json')).read_text())['fixtures'];r[n+'Reference']=next(f for f in fixtures if f['id']=='qa-table2');return next(f for f in fixtures if f['id']==fixtureId)
  r['saved']=doc('saved')
  for i in range(1,3):
   page.get_by_role('button',name='元に戻す').click();page.wait_for_timeout(160);r['undo'+str(i)]=doc('undo'+str(i))
  radiusTarget=.4*math.cos(math.pi/3)+.25*math.sin(math.pi/3);radiusItem=.6*math.cos(math.pi/6)+.4*math.sin(math.pi/6)
  r['edgeDeltaMm']=(r['undo1']['x']+.6-radiusItem-(ref['x']+.4-radiusTarget))*1000
  r['centerDeltaMm']=(r['saved']['x']+.6-(ref['x']+.4))*1000
  r['pass']=r['beforeInput']=={'x':'4123.5','y':'4223.5'} and abs(r['edgeDeltaMm'])<1e-8 and abs(r['centerDeltaMm'])<1e-8 and math.isclose(r['undo2']['x'],4.1235) and all(math.isclose(r[k]['y'],4.2235) and r[k]['rotation']==30 and r[k]['width']==f['width'] and r[k]['depth']==f['depth'] for k in ['saved','undo1','undo2']) and all(r[k+'Reference']==ref for k in ['saved','undo1','undo2'])
 except Exception as e:r['errors'].append(str(e));page.screenshot(path=str(out/'failure.png'),timeout=10000)
 finally:browser.close();srv.shutdown()
(out/'receipt.json').write_text(json.dumps(r,ensure_ascii=False,indent=2));print(json.dumps(r,ensure_ascii=False,indent=2))
