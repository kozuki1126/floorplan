from pathlib import Path
from playwright.sync_api import sync_playwright
import json,re,os,threading,http.server,socketserver,hashlib,base64,shutil,math
out=Path('/tmp/floorplan-20261223/2105/surface-nudge');dist=out/'snapshot';dist.mkdir(exist_ok=True)
shutil.copy('/tmp/floorplan-20261223/repo/dist/index.html',dist/'index.html')
scene=out/'scene.json';x=json.load(open('/tmp/floorplan-20261223/2020/surface-rotate/scene.json'));fixtureId='qa-hmn';f=next(v for v in x['fixtures'] if v['id']==fixtureId);parent=next(v for v in x['fixtures'] if v['id']==f['supportFixtureId']);parent.update(depth=.6,y=parent['y']+.1);scene.write_text(json.dumps(x,ensure_ascii=False))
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
  selectFixture(fixtureId);selected=page.locator('fieldset.selected-properties');step=selected.get_by_role('combobox',name='台上微調整間隔');btn=lambda side,mm:selected.get_by_role('button',name=f'台上{side}へ{mm}mm移動',exact=True);status=selected.get_by_role('status',name='卓上支持寸法の確認')
  session=ctx.new_cdp_session(page)
  def cap(n):(out/(n+'.png')).write_bytes(base64.b64decode(session.send('Page.captureScreenshot',{'format':'png','fromSurface':True})['data']))
  def doc(n):
   page.get_by_role('tab',name='出力').click(timeout=12000)
   with page.expect_download(timeout=15000) as d:page.get_by_role('button',name=re.compile('^JSON プロジェクト保存')).click(timeout=12000)
   d.value.save_as(str(out/(n+'.json')));d=json.loads((out/(n+'.json')).read_text());return {k:d[k] for k in ['fixtures','fixtureTypes','assets']}
  before=doc('before');page.get_by_role('tab',name='編集').click();selectFixture(fixtureId);step.select_option('1');r['leftPreview']=btn('左',1).inner_text();btn('左',1).click();page.wait_for_timeout(100);r['leftStatus']=status.inner_text();step.select_option('100');r['rightBlockedPreview']=btn('右',100).inner_text();r['frontBlockedPreview']=btn('前',100).inner_text();step.scroll_into_view_if_needed();cap('nudge-preview')
  for side in ['右','前']:
   btn(side,100).click();dialog=page.get_by_role('dialog');dialog.wait_for();r[side+'Rejected']=dialog.inner_text();cap(side+'-rejected');dialog.get_by_role('button',name='閉じる').click()
  afterReject=doc('left-after-reject');page.get_by_role('tab',name='編集').click();selectFixture(fixtureId);step.select_option('10');r['rightPreview']=btn('右',10).inner_text();btn('右',10).click();page.wait_for_timeout(120);r['rightStatus']=status.inner_text();status.scroll_into_view_if_needed();cap('nudge-right');after=doc('right')
  for i in [1,2]:
   page.get_by_role('button',name='元に戻す').click();page.wait_for_timeout(120);r['undo'+str(i)]=doc('undo'+str(i))
  source=next(v for v in before['fixtures'] if v['id']==fixtureId);left=next(v for v in afterReject['fixtures'] if v['id']==fixtureId);right=next(v for v in after['fixtures'] if v['id']==fixtureId);r['leftDeltaMm']=[(left['x']-source['x'])*1000,(left['y']-source['y'])*1000];r['rightDeltaMm']=[(right['x']-left['x'])*1000,(right['y']-left['y'])*1000];r['othersUnchanged']=[v for v in after['fixtures'] if v['id']!=fixtureId]==[v for v in before['fixtures'] if v['id']!=fixtureId];r['typeAndAssetUnchanged']=before['fixtureTypes']==after['fixtureTypes'] and before['assets']==after['assets'];r['pass']=r['undo1']==afterReject and r['undo2']==before and '不可' in r['rightBlockedPreview'] and '不可' in r['frontBlockedPreview'] and '不可' not in r['leftPreview'] and '不可' not in r['rightPreview'] and all('指定方向へ台上移動できません' in r[side+'Rejected'] for side in ['右','前']) and '機器FL下端 850 mm' in r['rightStatus'] and all(abs(v-e)<1e-8 for v,e in zip(r['leftDeltaMm'],[-math.cos(math.pi/6),-.5])) and all(abs(v-e)<1e-8 for v,e in zip(r['rightDeltaMm'],[10*math.cos(math.pi/6),5])) and all(right[k]==source[k] for k in source if k not in ['x','y']) and r['othersUnchanged'] and r['typeAndAssetUnchanged']
 except Exception as e:r['errors'].append(str(e));page.screenshot(path=str(out/'failure.png'),timeout=10000)
 finally:browser.close();srv.shutdown()
(out/'receipt.json').write_text(json.dumps(r,ensure_ascii=False,indent=2));print(json.dumps(r,ensure_ascii=False,indent=2))
