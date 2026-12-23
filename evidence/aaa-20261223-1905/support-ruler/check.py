from pathlib import Path
from playwright.sync_api import sync_playwright
import json,re,os,threading,http.server,socketserver,hashlib,base64,shutil,math
out=Path('/tmp/floorplan-20261223/1905/support-ruler');dist=out/'snapshot';dist.mkdir(exist_ok=True)
shutil.copy('/tmp/floorplan-20261223/repo/dist/index.html',dist/'index.html')
scene=out/'scene.json';x=json.load(open('/tmp/floorplan-20261223/1620/ui-retry/added.json'));fixtureId='qa-hmn';parent=next(v for v in x['fixtures'] if v['id']=='qa-table2');parent.update(width=1.8,depth=.6,height=.85,rotation=30);f={'id':fixtureId,'name':'HMN-18D 業務用電子レンジ（閉扉固定）','kind':'custom','levelId':'level_ground','x':parent['x']+.9-.211,'y':parent['y']+.3-.238,'width':.422,'depth':.476,'height':.337,'rotation':30,'color':'#b6bfc0','locked':False,'phase':'new','placementMode':'surface','assetPresetId':'hoshizaki-hmn18d','shapeKey':'microwave-counter','supportFixtureId':parent['id']};x['fixtures'].append(f);scene.write_text(json.dumps(x,ensure_ascii=False))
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
  selectFixture(fixtureId);selected=page.locator('fieldset.selected-properties');status=selected.get_by_role('status',name='卓上支持寸法の確認')
  session=ctx.new_cdp_session(page)
  def cap(n):(out/(n+'.png')).write_bytes(base64.b64decode(session.send('Page.captureScreenshot',{'format':'png','fromSurface':True})['data']))
  status.scroll_into_view_if_needed();r['grounded']=status.inner_text();cap('grounded')
  def doc(n):
   page.get_by_role('tab',name='出力').click(timeout=12000)
   with page.expect_download(timeout=15000) as d:page.get_by_role('button',name=re.compile('^JSON プロジェクト保存')).click(timeout=12000)
   d.value.save_as(str(out/(n+'.json')));d=json.loads((out/(n+'.json')).read_text());return {'fixture':next(f for f in d['fixtures'] if f['id']==fixtureId),'support':next(c for c in d['fixtures'] if c['id']==parent['id'])}
  r['before']=doc('before');page.get_by_role('tab',name='編集').click();selectFixture(fixtureId);undoBefore=page.get_by_role('button',name='元に戻す').is_disabled();selected.get_by_role('button',name=re.compile('^支持什器を選択')).click();r['supportSelected']=page.locator('#floorplan-editor-fixture-'+parent['id']).get_attribute('aria-pressed');undoAfter=page.get_by_role('button',name='元に戻す').is_disabled();r['afterNavigation']=doc('after-navigation')
  page.get_by_role('tab',name='編集').click();selectFixture(fixtureId);selected.get_by_role('combobox',name='設置先').select_option('');page.wait_for_timeout(130);status.scroll_into_view_if_needed();r['missing']=status.inner_text();cap('missing');r['detached']=doc('detached')
  page.get_by_role('button',name='元に戻す').click();page.wait_for_timeout(150);page.get_by_role('tab',name='編集').click();selectFixture(fixtureId);status.scroll_into_view_if_needed();r['restored']=status.inner_text();cap('restored');r['restoredDoc']=doc('restored')
  r['pass']=all(v in r['grounded'] for v in ['機器FL下端 850 mm','最小天板端余白 62 mm','左 689 mm','右 689 mm','前 62 mm','後 62 mm','完全包含']) and '支持面未設定・仮配置' in r['missing'] and '機器FL下端' not in r['missing'] and r['grounded']==r['restored'] and r['before']==r['afterNavigation']==r['restoredDoc'] and r['supportSelected']=='true' and undoBefore==undoAfter and r['detached']['fixture']=={k:v for k,v in r['before']['fixture'].items() if k!='supportFixtureId'}
 except Exception as e:r['errors'].append(str(e));page.screenshot(path=str(out/'failure.png'),timeout=10000)
 finally:browser.close();srv.shutdown()
(out/'receipt.json').write_text(json.dumps(r,ensure_ascii=False,indent=2));print(json.dumps(r,ensure_ascii=False,indent=2))
