from playwright.sync_api import sync_playwright
from pathlib import Path
import json,re,os,threading,http.server,socketserver,hashlib,base64
out=Path('/tmp/floorplan-20261223/1550/ui');scene=out/'scene.json';os.chdir('/tmp/floorplan-20261223/repo/dist')
srv=socketserver.TCPServer(('127.0.0.1',0),http.server.SimpleHTTPRequestHandler);threading.Thread(target=srv.serve_forever,daemon=True).start()
r={'distSha256':hashlib.sha256(Path('index.html').read_bytes()).hexdigest(),'sceneSha256':hashlib.sha256(scene.read_bytes()).hexdigest(),'errors':[]}
pid='teraoka-web3800p-g3-customer104'
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader'],headless=True);c=b.new_context(viewport={'width':1280,'height':720},accept_downloads=True);page=c.new_page();page.on('pageerror',lambda e:r['errors'].append(str(e)))
 try:
  page.goto('http://127.0.0.1:'+str(srv.server_address[1]));page.get_by_role('tab',name='出力').click();page.locator('input[type=file][accept*="json"]').set_input_files(str(scene));page.get_by_role('button',name='読み込んで置き換える',exact=True).click(timeout=12000);page.wait_for_timeout(800);page.locator('button[data-group-value="plan"]').click(timeout=12000)
  session=c.new_cdp_session(page)
  def cap(n):(out/(n+'.png')).write_bytes(base64.b64decode(session.send('Page.captureScreenshot',{'format':'png','fromSurface':True})['data']))
  def doc(n):
   page.get_by_role('tab',name='出力').click()
   with page.expect_download(timeout=20000) as d:page.get_by_role('button',name=re.compile('^JSON プロジェクト保存')).click(timeout=15000)
   d.value.save_as(str(out/(n+'.json')));x=json.loads((out/(n+'.json')).read_text());return {'POS':[{k:f.get(k) for k in ['id','fixtureTypeId','assetPresetId','supportFixtureId','placementMode','x','y','width','depth','height','rotation']} for f in x['fixtures'] if f.get('assetPresetId')==pid], 'assets':[a['id'] for a in x['assets']], 'types':[a['id'] for a in x['fixtureTypes']]}
  r['before']=doc('before');page.get_by_role('tab',name='編集').click()
  search=page.get_by_role('searchbox',name='実寸プリセットを検索')
  if not search.is_visible():page.get_by_text('実寸プリセット',exact=True).click()
  search.fill('10.4');sel=page.get_by_role('combobox',name='卓上設置先');sel.select_option('qa-service-table');r['supportLabel']=sel.locator('option:checked').inner_text();cap('chosen-support')
  card=page.locator('button[data-asset-preset="'+pid+'"]')
  card.click(timeout=15000);page.wait_for_timeout(400);cap('one')
  # selection remains explicit after new child is selected. If panel closed reopen.
  if not search.is_visible():page.get_by_text('実寸プリセット',exact=True).click()
  search.fill('10.4');r['secondSupport']=page.get_by_role('combobox',name='卓上設置先').input_value();card.click(timeout=15000);page.wait_for_timeout(400);cap('two')
  r['after']=doc('after')
  page.get_by_role('button',name='元に戻す').click();page.wait_for_timeout(250);r['undo']=doc('undo')
  page.get_by_role('button',name='やり直す').click();page.wait_for_timeout(250);r['redo']=doc('redo')
  fs=r['after']['POS'];overlap=None
  if len(fs)==2:
   a,other=fs;overlap=max(0,min(a['x']+a['width'],other['x']+other['width'])-max(a['x'],other['x']))*max(0,min(a['y']+a['depth'],other['y']+other['depth'])-max(a['y'],other['y']))
  r['overlapM2']=overlap
  r['pass']=len(fs)==2 and len(r['undo']['POS'])==1 and r['redo']==r['after'] and overlap==0 and r['secondSupport']=='qa-service-table' and all(f['supportFixtureId']=='qa-service-table' and [f['width'],f['depth'],f['height']]==[.36,.368,.332] for f in fs) and len(r['after']['assets'])==len(r['before']['assets'])+1
 except Exception as e:r['errors'].append(str(e));page.screenshot(path=str(out/'failure.png'),timeout=10000)
 finally:b.close();srv.shutdown()
(out/'receipt.json').write_text(json.dumps(r,ensure_ascii=False,indent=2));print(json.dumps(r,ensure_ascii=False,indent=2))
