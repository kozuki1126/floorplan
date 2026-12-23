from pathlib import Path
from playwright.sync_api import sync_playwright
import json,re,os,threading,http.server,socketserver,hashlib,base64,shutil,math
out=Path('/tmp/floorplan-20261223/2035/cart-support');dist=out/'snapshot';dist.mkdir(exist_ok=True)
shutil.copy('/tmp/floorplan-20261223/repo/dist/index.html',dist/'index.html')
scene=out/'scene.json';x=json.load(open('/tmp/floorplan-20261223/1905/hmn-isolated-final/before.json'));fixtureId='qa-visual-cart';cart={'id':fixtureId,'kind':'counter','name':'CR-44 台車（誤分類検証）','assetPresetId':'maruzen-cr44','shapeKey':'rice-cart-low','levelId':'level_ground','phase':'new','placementMode':'floor','width':.45,'depth':.45,'height':.15,'x':.15,'y':.15,'rotation':0,'locked':False,'color':'#999999'};child={'id':'qa-cart-invalid-load','kind':'custom','name':'小型卓上機器（支持誤参照検証）','supportFixtureId':fixtureId,'levelId':'level_ground','phase':'new','placementMode':'surface','width':.2,'depth':.2,'height':.2,'x':.25,'y':.25,'rotation':0,'locked':False,'color':'#dddddd'};x['fixtures']+=[cart,child];scene.write_text(json.dumps(x,ensure_ascii=False))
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
  selectFixture(fixtureId);selected=page.locator('fieldset.selected-properties');status=selected.get_by_role('status',name='台車支持面の確認')
  session=ctx.new_cdp_session(page)
  def cap(n):(out/(n+'.png')).write_bytes(base64.b64decode(session.send('Page.captureScreenshot',{'format':'png','fromSurface':True})['data']))
  def doc(n):
   page.get_by_role('tab',name='出力').click(timeout=12000)
   with page.expect_download(timeout=15000) as d:page.get_by_role('button',name=re.compile('^JSON プロジェクト保存')).click(timeout=12000)
   d.value.save_as(str(out/(n+'.json')));d=json.loads((out/(n+'.json')).read_text());return {k:d[k] for k in ['fixtures','fixtureTypes','assets']}
  status.scroll_into_view_if_needed();r['cartLabel']=status.inner_text();cap('cart-warning');before=doc('before');page.get_by_role('tab',name='編集').click();selectFixture(child['id']);supportSelect=selected.get_by_role('combobox',name='設置先');r['cartAbsentFromSupportOptions']=supportSelect.locator('option[value="'+fixtureId+'"]').count()==0;r['validCounterAvailable']=supportSelect.locator('option[value="qa-hmn-support"]').count()==1;r['childStatus']=selected.get_by_role('status',name='卓上支持寸法の確認').inner_text();cap('child-unmounted');selectFixture('qa-hmn');r['validChildStatus']=selected.get_by_role('status',name='卓上支持寸法の確認').inner_text();cap('valid-support');
  search=page.get_by_role('searchbox',name='実寸プリセットを検索');
  if not search.is_visible():page.get_by_text('実寸プリセット',exact=True).click()
  search.fill('CR-44');card=page.locator('button[data-asset-preset="maruzen-cr44"]');card.scroll_into_view_if_needed();r['catalogLabel']=card.inner_text();cap('catalog-warning');after=doc('after');storedCart=next(v for v in after['fixtures'] if v['id']==fixtureId);storedChild=next(v for v in after['fixtures'] if v['id']==child['id']);r['storedCart']=storedCart;r['storedChild']=storedChild;r['pass']=all(s in r['cartLabel'] for s in ['載置支持対象外','H100 mm','H150 mm']) and r['cartAbsentFromSupportOptions'] and r['validCounterAvailable'] and '支持面未設定' in r['childStatus'] and '機器FL下端' not in r['childStatus'] and '機器FL下端 850 mm' in r['validChildStatus'] and '支持対象外' in r['catalogLabel'] and 'supportFixtureId' not in storedChild and storedCart['height']==.15 and storedChild['x']==.25 and storedChild['y']==.25 and before==after
 except Exception as e:r['errors'].append(str(e));page.screenshot(path=str(out/'failure.png'),timeout=10000)
 finally:browser.close();srv.shutdown()
(out/'receipt.json').write_text(json.dumps(r,ensure_ascii=False,indent=2));print(json.dumps(r,ensure_ascii=False,indent=2))
