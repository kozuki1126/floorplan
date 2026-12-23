from playwright.sync_api import sync_playwright
from pathlib import Path
import json,re,os,threading,http.server,socketserver,hashlib,base64,math
out=Path('/tmp/floorplan-20261223/2005/catalog');scene=out/'scene.json';os.chdir('/tmp/floorplan-20261223/repo/dist')
srv=socketserver.TCPServer(('127.0.0.1',0),http.server.SimpleHTTPRequestHandler);threading.Thread(target=srv.serve_forever,daemon=True).start()
r={'distSha256':hashlib.sha256(Path('index.html').read_bytes()).hexdigest(),'sceneSha256':hashlib.sha256(scene.read_bytes()).hexdigest(),'errors':[]};pid='yamato-uds211w10-min168'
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
  search=page.get_by_role('searchbox',name='実寸プリセットを検索')
  if not search.is_visible():page.get_by_text('実寸プリセット',exact=True).click()
  search.fill('UDS-211W-10');page.get_by_role('combobox',name='卓上設置先').select_option('qa-hmn-support');page.locator('button[data-asset-preset="'+pid+'"]').click(timeout=15000);page.wait_for_timeout(400)
  cap('catalog-added');r['added']=doc('added')
  raw=json.loads((out/'added.json').read_text());fixture=r['added'][0];ft=next(x for x in raw['fixtureTypes'] if x['id']==fixture['fixtureTypeId'])
  asset=next(x for x in raw['assets'] if x['id']==ft['assetModelId'])
  r['type']=ft;r['asset']=asset
  page.get_by_role('button',name='元に戻す').click();page.wait_for_timeout(250);r['undo']=doc('undo')
  r['pass']=len(r['added'])==1 and [fixture['width'],fixture['depth'],fixture['height']]==[.248,.27,.168] and fixture['manufacturer']=='大和製衡' and fixture['model']=='UDS-211W-10' and fixture['supportFixtureId']=='qa-hmn-support' and asset['storageKey']=='builtin:yamato-uds211w10-min168-0.1.2-near-7327b6714950' and len(r['undo'])==0
 except Exception as e:r['errors'].append(str(e));page.screenshot(path=str(out/'failure.png'),timeout=10000)
 finally:browser.close();srv.shutdown()
(out/'receipt.json').write_text(json.dumps(r,ensure_ascii=False,indent=2));print(json.dumps(r,ensure_ascii=False,indent=2))
