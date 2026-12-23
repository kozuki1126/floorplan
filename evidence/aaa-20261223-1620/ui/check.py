from playwright.sync_api import sync_playwright
from pathlib import Path
import json,re,os,threading,http.server,socketserver,hashlib,base64,math
out=Path('/tmp/floorplan-20261223/1620/ui-retry');scene=out/'scene.json';os.chdir('/tmp/floorplan-20261223/repo/dist')
srv=socketserver.TCPServer(('127.0.0.1',0),http.server.SimpleHTTPRequestHandler);threading.Thread(target=srv.serve_forever,daemon=True).start()
r={'distSha256':hashlib.sha256(Path('index.html').read_bytes()).hexdigest(),'sceneSha256':hashlib.sha256(scene.read_bytes()).hexdigest(),'errors':[]};pid='panasonic-cslx903d2'
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path='/tmp/chromium',args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader'],headless=True);c=browser.new_context(viewport={'width':1280,'height':720},accept_downloads=True);page=c.new_page();page.on('pageerror',lambda e:r['errors'].append(str(e)))
 try:
  page.goto('http://127.0.0.1:'+str(srv.server_address[1]));page.get_by_role('tab',name='出力').click();page.locator('input[type=file][accept*="json"]').set_input_files(str(scene));page.get_by_role('button',name='読み込んで置き換える',exact=True).click(timeout=12000);page.wait_for_timeout(700);page.locator('button[data-group-value="plan"]').click(timeout=12000);page.get_by_role('tab',name='編集').click()
  session=c.new_cdp_session(page)
  def cap(n):(out/(n+'.png')).write_bytes(base64.b64decode(session.send('Page.captureScreenshot',{'format':'png','fromSurface':True})['data']))
  def doc(n):
   page.get_by_role('tab',name='出力').click()
   with page.expect_download(timeout=20000) as d:page.get_by_role('button',name=re.compile('^JSON プロジェクト保存')).click(timeout=15000)
   d.value.save_as(str(out/(n+'.json')));x=json.loads((out/(n+'.json')).read_text());return [f for f in x['fixtures'] if f.get('assetPresetId')==pid]
  # Wall SVG path bounding box has zero height; use its observed actual hit stroke center.
  hit=page.get_by_role('button',name=re.compile('^壁 背面壁')).evaluate('(el)=>{const r=el.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}}');page.mouse.click(hit['x'],hit['y']);page.wait_for_timeout(150)
  search=page.get_by_role('searchbox',name='実寸プリセットを検索')
  if not search.is_visible():page.get_by_text('実寸プリセット',exact=True).click()
  search.fill('CS-LX903D2');page.locator('button[data-asset-preset="'+pid+'"]').click(timeout=15000);page.wait_for_timeout(400)
  sel=page.get_by_role('combobox',name='設置壁');sel.scroll_into_view_if_needed();r['initialUIHost']=sel.input_value();
  if r['initialUIHost']!='qa-back-wall':sel.select_option('qa-back-wall');page.wait_for_timeout(300)
  cap('back-wall');r['added']=doc('added')
  page.get_by_role('tab',name='編集').click();sel=page.get_by_role('combobox',name='設置壁');sel.select_option('qa-left-wall');page.wait_for_timeout(400);cap('left-wall');r['moved']=doc('moved')
  page.get_by_role('tab',name='編集').click();sel=page.get_by_role('combobox',name='設置壁');sel.select_option('qa-short-wall');page.wait_for_timeout(400);cap('invalid');dialog=page.get_by_role('dialog')
  if dialog.count():r['rejection']=dialog.inner_text();dialog.get_by_role('button',name='閉じる').click(timeout=10000)
  r['rejected']=doc('rejected');page.get_by_role('button',name='元に戻す').click();page.wait_for_timeout(250);r['undo']=doc('undo')
  page.get_by_role('button',name='やり直す').click();page.wait_for_timeout(250);r['redo']=doc('redo')
  r['pass']=len(r['added'])==1 and r['added'][0].get('hostWallId')=='qa-back-wall' and r['moved'][0].get('hostWallId')=='qa-left-wall' and r['rejected']==r['moved'] and r['undo']==r['added'] and r['redo']==r['moved'] and all([x[0]['width'],x[0]['depth'],x[0]['height']]==[.799,.385,.295] for x in [r['added'],r['moved']])
 except Exception as e:r['errors'].append(str(e));page.screenshot(path=str(out/'failure.png'),timeout=10000)
 finally:browser.close();srv.shutdown()
(out/'receipt.json').write_text(json.dumps(r,ensure_ascii=False,indent=2));print(json.dumps(r,ensure_ascii=False,indent=2))
