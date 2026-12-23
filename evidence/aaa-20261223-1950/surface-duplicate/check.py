from pathlib import Path
from playwright.sync_api import sync_playwright
import json,re,os,threading,http.server,socketserver,hashlib,base64,shutil,math
out=Path('/tmp/floorplan-20261223/1950/surface-duplicate');dist=out/'snapshot';dist.mkdir(exist_ok=True)
shutil.copy('/tmp/floorplan-20261223/repo/dist/index.html',dist/'index.html')
scene=out/'scene.json';x=json.load(open('/tmp/floorplan-20261223/1905/hmn-isolated-final/before.json'));fixtureId='qa-hmn';f=next(v for v in x['fixtures'] if v['id']==fixtureId);parent=next(v for v in x['fixtures'] if v['id']==f['supportFixtureId']);parent.update(width=1.8,depth=.6,rotation=30);f.update(rotation=30,x=parent['x']+.9-.211,y=parent['y']+.3-.238);sibling={**f,'id':'qa-blocking-peer','name':'左側既存機器','x':f['x']-.472*math.cos(math.pi/6),'y':f['y']-.472*math.sin(math.pi/6)};x['fixtures'].append(sibling);scene.write_text(json.dumps(x,ensure_ascii=False))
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
  selectFixture(fixtureId);selected=page.locator('fieldset.selected-properties');side=selected.get_by_role('combobox',name='同面複製方向');gap=selected.get_by_role('combobox',name='同面複製間隔');button=selected.get_by_role('button',name='同じ天板へ1台複製',exact=True)
  session=ctx.new_cdp_session(page)
  def cap(n):(out/(n+'.png')).write_bytes(base64.b64decode(session.send('Page.captureScreenshot',{'format':'png','fromSurface':True})['data']))
  def doc(n):
   page.get_by_role('tab',name='出力').click(timeout=12000)
   with page.expect_download(timeout=15000) as d:page.get_by_role('button',name=re.compile('^JSON プロジェクト保存')).click(timeout=12000)
   d.value.save_as(str(out/(n+'.json')));d=json.loads((out/(n+'.json')).read_text());return {k:d[k] for k in ['fixtures','fixtureTypes','assets']}
  before=doc('before');page.get_by_role('tab',name='編集').click();selectFixture(fixtureId);side.select_option('left');gap.select_option('50');button.click();dialog=page.get_by_role('dialog');dialog.wait_for();r['leftRejected']=dialog.inner_text();cap('left-rejected');dialog.get_by_role('button',name='閉じる').click();left=doc('left-rejected')
  page.get_by_role('tab',name='編集').click();selectFixture(fixtureId);side.select_option('right');button.click();page.wait_for_timeout(200)
  status=selected.get_by_role('status',name='卓上支持寸法の確認');status.scroll_into_view_if_needed();r['copyStatus']=status.inner_text();cap('duplicated');after=doc('duplicated');new=[v for v in after['fixtures'] if v['id'] not in {u['id'] for u in before['fixtures']}];r['copies']=new;assert len(new)==1;copy=new[0]
  page.get_by_role('tab',name='編集').click();r['copySelected']=page.locator('#floorplan-editor-fixture-'+copy['id']).get_attribute('aria-pressed');selectFixture(copy['id']);side.select_option('right');button.click();dialog.wait_for();r['outRejected']=dialog.inner_text();cap('out-rejected');dialog.get_by_role('button',name='閉じる').click();outdoc=doc('out-rejected');page.get_by_role('button',name='元に戻す').click();page.wait_for_timeout(150);undo=doc('undo')
  source=next(v for v in before['fixtures'] if v['id']==fixtureId);r['typeAndAssetUnchanged']=before['fixtureTypes']==after['fixtureTypes'] and before['assets']==after['assets'];r['originalsUnchanged']=[v for v in after['fixtures'] if v['id']!=copy['id']]==before['fixtures'];r['copyGapMm']=(math.hypot(copy['x']-source['x'],copy['y']-source['y'])-.422)*1000
  r['pass']=left==before and outdoc==after and undo==before and r['copySelected']=='true' and '指定位置へ同面複製できません' in r['leftRejected'] and '指定位置へ同面複製できません' in r['outRejected'] and '機器FL下端 850 mm' in r['copyStatus'] and r['typeAndAssetUnchanged'] and r['originalsUnchanged'] and abs(r['copyGapMm']-50)<1e-8 and {k:v for k,v in copy.items() if k not in ['id','x','y']}=={k:v for k,v in source.items() if k not in ['id','x','y']}
 except Exception as e:r['errors'].append(str(e));page.screenshot(path=str(out/'failure.png'),timeout=10000)
 finally:browser.close();srv.shutdown()
(out/'receipt.json').write_text(json.dumps(r,ensure_ascii=False,indent=2));print(json.dumps(r,ensure_ascii=False,indent=2))
