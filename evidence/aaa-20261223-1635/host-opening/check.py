from pathlib import Path
from playwright.sync_api import sync_playwright
import json, re, os, threading, http.server, socketserver, hashlib, base64, shutil
out=Path('/tmp/floorplan-20261223/1635/host-opening');scene=out/'scene.json';dist=out/'snapshot'
dist.mkdir(exist_ok=True)
shutil.copy('/tmp/floorplan-20261223/repo/dist/index.html',dist/'index.html')
x=json.loads(Path('/tmp/floorplan-20261223/1620/ui-retry/added.json').read_text())
x['openings']=[dict(id='qa-opening',name='検証窓',kind='window',hostWallId='qa-back-wall',offset=4.9405,width=1,height=.35,sillHeight=.5,handing='left',operation='fixed',locked=False)]
x['viewSettings']['layers']['openings']=True
scene.write_text(json.dumps(x,ensure_ascii=False))
os.chdir(dist)
srv=socketserver.TCPServer(('127.0.0.1',0),http.server.SimpleHTTPRequestHandler);threading.Thread(target=srv.serve_forever,daemon=True).start()
r={'distSha256':hashlib.sha256(Path('index.html').read_bytes()).hexdigest(),'sceneSha256':hashlib.sha256(scene.read_bytes()).hexdigest(),'errors':[]}
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path='/tmp/chromium',args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader'],headless=True)
 c=browser.new_context(viewport={'width':1280,'height':720},accept_downloads=True);page=c.new_page();page.on('pageerror',lambda e:r['errors'].append(str(e)))
 try:
  page.goto('http://127.0.0.1:'+str(srv.server_address[1]));page.get_by_role('tab',name='出力').click();page.locator('input[type=file][accept*="json"]').set_input_files(str(scene));page.get_by_role('button',name='読み込んで置き換える',exact=True).click(timeout=12000);page.wait_for_timeout(450);page.locator('button[data-group-value="plan"]').click(timeout=12000);page.get_by_role('tab',name='編集').click()
  session=c.new_cdp_session(page)
  def cap(n):(out/(n+'.png')).write_bytes(base64.b64decode(session.send('Page.captureScreenshot',{'format':'png','fromSurface':True})['data']))
  def doc(n):
   page.get_by_role('tab',name='出力').click()
   with page.expect_download(timeout=12000) as d:page.get_by_role('button',name=re.compile('^JSON プロジェクト保存')).click(timeout=10000)
   d.value.save_as(str(out/(n+'.json')));x=json.loads((out/(n+'.json')).read_text());return dict(fixture=next(f for f in x['fixtures'] if f.get('assetPresetId')=='panasonic-cslx903d2'),opening=next(o for o in x['openings'] if o['id']=='qa-opening'))
  page.locator('#floorplan-editor-opening-qa-opening').focus();page.locator('#floorplan-editor-opening-qa-opening').press('Enter')
  page.wait_for_timeout(200);cap('low-opening')
  r['before']=doc('before');page.get_by_role('tab',name='編集').click()
  page.locator('#floorplan-editor-opening-qa-opening').focus();page.locator('#floorplan-editor-opening-qa-opening').press('Enter')
  low=page.locator('fieldset.selected-properties label.field').filter(has_text='下端').locator('input')
  low.fill('2.45');low.press('Enter');page.wait_for_timeout(400);cap('high-opening')
  r['after']=doc('after')
  page.get_by_role('button',name='元に戻す').click();page.wait_for_timeout(250);r['undo']=doc('undo')
  b=r['before']['fixture'];a=r['after']['fixture'];u=r['undo']['fixture']
  r['pass']=b.get('hostWallId')=='qa-back-wall' and not a.get('hostWallId') and u.get('hostWallId')=='qa-back-wall' and r['before']['opening']['sillHeight']==.5 and r['after']['opening']['sillHeight']==2.45 and all(a[k]==b[k] for k in ['x','y','width','depth','height','rotation','fixtureTypeId'])
 except Exception as e:r['errors'].append(str(e));page.screenshot(path=str(out/'failure.png'),timeout=10000)
 finally:browser.close();srv.shutdown()
(out/'receipt.json').write_text(json.dumps(r,ensure_ascii=False,indent=2));print(json.dumps(r,ensure_ascii=False,indent=2))
