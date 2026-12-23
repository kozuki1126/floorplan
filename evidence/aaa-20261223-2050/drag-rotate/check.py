from pathlib import Path
from playwright.sync_api import sync_playwright
import json,re,os,threading,http.server,socketserver,hashlib,base64,shutil,math
out=Path('/tmp/floorplan-20261223/2050/drag-rotate-retry');dist=out/'snapshot';dist.mkdir(exist_ok=True)
shutil.copy('/tmp/floorplan-20261223/repo/dist/index.html',dist/'index.html')
scene=out/'scene.json';x=json.load(open('/tmp/floorplan-20261223/2020/surface-rotate/scene.json'));fixtureId='qa-hmn';f=next(v for v in x['fixtures'] if v['id']==fixtureId);scene.write_text(json.dumps(x,ensure_ascii=False))
os.chdir(dist);srv=socketserver.TCPServer(('127.0.0.1',0),http.server.SimpleHTTPRequestHandler);threading.Thread(target=srv.serve_forever,daemon=True).start()
r={'distSha256':hashlib.sha256(Path('index.html').read_bytes()).hexdigest(),'sceneSha256':hashlib.sha256(scene.read_bytes()).hexdigest(),'errors':[]}
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path='/tmp/chromium',args=['--no-sandbox','--disable-gpu'],headless=True)
 ctx=browser.new_context(viewport={'width':1280,'height':720},accept_downloads=True);page=ctx.new_page();page.on('pageerror',lambda e:r['errors'].append(str(e)))
 try:
  page.goto('http://127.0.0.1:'+str(srv.server_address[1]));page.get_by_role('tab',name='出力').click(timeout=12000);page.locator('input[type=file][accept*="json"]').set_input_files(str(scene));page.get_by_role('button',name='読み込んで置き換える',exact=True).click(timeout=12000)
  page.wait_for_timeout(350);page.locator('button[data-group-value="plan"]').click(timeout=12000);page.get_by_role('tab',name='編集').click()
  def selectFixture(id):
   el=page.locator('#floorplan-editor-fixture-'+id);el.focus(timeout=12000);el.press('Enter')
  selectFixture(fixtureId);fixtureEl=page.locator('#floorplan-editor-fixture-'+fixtureId);ring=page.locator('[data-rotation-guide="ring"]');
  def ensureRotate():
   if not ring.is_visible():fixtureEl.dblclick(timeout=12000);ring.wait_for(timeout=12000)
  def drag(dx,finish=True):
   ensureRotate();box=fixtureEl.bounding_box();cx=box['x']+box['width']/2;cy=box['y']+box['height']/2;page.mouse.move(cx,cy);page.mouse.down();page.mouse.move(cx+dx,cy,steps=10);page.wait_for_timeout(120)
   if finish:page.mouse.up();page.wait_for_timeout(150)
  session=ctx.new_cdp_session(page)
  def cap(n):(out/(n+'.png')).write_bytes(base64.b64decode(session.send('Page.captureScreenshot',{'format':'png','fromSurface':True})['data']))
  def doc(n):
   page.get_by_role('tab',name='出力').click(timeout=12000)
   with page.expect_download(timeout=15000) as d:page.get_by_role('button',name=re.compile('^JSON プロジェクト保存')).click(timeout=12000)
   d.value.save_as(str(out/(n+'.json')));d=json.loads((out/(n+'.json')).read_text());return {k:d[k] for k in ['fixtures','fixtureTypes','assets']}
  before=doc('before');page.get_by_role('tab',name='編集').click();selectFixture(fixtureId);ensureRotate();cap('rotation-mode');drag(42);dialog=page.get_by_role('dialog');dialog.wait_for(timeout=12000);r['blockedRejected']=dialog.inner_text();cap('drag-rejected');dialog.get_by_role('button',name='閉じる').click();afterReject=doc('blocked')
  page.get_by_role('tab',name='編集').click();selectFixture(fixtureId);drag(250,finish=False);cap('drag-valid-preview');page.mouse.up();page.wait_for_timeout(150);cap('drag-valid');after=doc('rotated')
  page.get_by_role('button',name='元に戻す').click();page.wait_for_timeout(150);undo=doc('undo');source=next(v for v in before['fixtures'] if v['id']==fixtureId);rotated=next(v for v in after['fixtures'] if v['id']==fixtureId);r['source']=source;r['rotated']=rotated;r['othersUnchanged']=[v for v in after['fixtures'] if v['id']!=fixtureId]==[v for v in before['fixtures'] if v['id']!=fixtureId];r['typeAndAssetUnchanged']=before['fixtureTypes']==after['fixtureTypes'] and before['assets']==after['assets'];r['pass']=afterReject==before==undo and '指定角で台上回転できません' in r['blockedRejected'] and 'ドラッグ前の中心' in r['blockedRejected'] and rotated['rotation']==210 and all(rotated[k]==source[k] for k in source if k!='rotation') and r['othersUnchanged'] and r['typeAndAssetUnchanged']
 except Exception as e:r['errors'].append(str(e));page.screenshot(path=str(out/'failure.png'),timeout=10000)
 finally:browser.close();srv.shutdown()
(out/'receipt.json').write_text(json.dumps(r,ensure_ascii=False,indent=2));print(json.dumps(r,ensure_ascii=False,indent=2))
