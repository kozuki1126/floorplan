from pathlib import Path
from playwright.sync_api import sync_playwright
import json,re,os,threading,http.server,socketserver,hashlib,base64,shutil,math
out=Path('/tmp/floorplan-20261223/2120/deck-support-30');dist=out/'snapshot';dist.mkdir(exist_ok=True)
shutil.copy('/tmp/floorplan-20261223/repo/dist/index.html',dist/'index.html')
scene=out/'scene.json';x=json.load(open('/tmp/floorplan-20261223/2120/rt-isolated/scene.json'));fixtureId='qa-rt120mncgml';rt=next(f for f in x['fixtures'] if f['id']==fixtureId);rt['rotation']=30;angle=math.pi/6;cx=rt['x']+.6;cy=rt['y']+.313;child={'id':'qa-handle-overhang','kind':'custom','name':'取手張出し誤支持検証','supportFixtureId':fixtureId,'levelId':'level_ground','phase':'new','placementMode':'surface','width':.02,'depth':.018,'height':.05,'x':cx+.3*math.sin(angle)-.01,'y':cy-.3*math.cos(angle)-.009,'rotation':30,'locked':False,'color':'#dddddd'};x['fixtures'].append(child);scene.write_text(json.dumps(x,ensure_ascii=False))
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
  selectFixture(fixtureId);selected=page.locator('fieldset.selected-properties');status=selected.get_by_role('status',name='冷蔵作業台支持面の確認')
  session=ctx.new_cdp_session(page)
  def cap(n):(out/(n+'.png')).write_bytes(base64.b64decode(session.send('Page.captureScreenshot',{'format':'png','fromSurface':True})['data']))
  def doc(n):
   page.get_by_role('tab',name='出力').click(timeout=12000)
   with page.expect_download(timeout=15000) as d:page.get_by_role('button',name=re.compile('^JSON プロジェクト保存')).click(timeout=12000)
   d.value.save_as(str(out/(n+'.json')));d=json.loads((out/(n+'.json')).read_text());return {k:d[k] for k in ['fixtures','fixtureTypes','assets']}
  status.scroll_into_view_if_needed();r['deckLabel']=status.inner_text();cap('deck-valid');before=doc('before');page.get_by_role('tab',name='編集').click();selectFixture(child['id']);r['overhangStatus']=selected.get_by_role('status',name='卓上支持寸法の確認').inner_text();cap('overhang-rejected');selectFixture(fixtureId)
  search=page.get_by_role('searchbox',name='実寸プリセットを検索');
  if not search.is_visible():page.get_by_text('実寸プリセット',exact=True).click()
  search.fill('HMN-18D');page.get_by_role('combobox',name='卓上設置先').select_option(fixtureId);page.locator('button[data-asset-preset="hoshizaki-hmn18d"]').click(timeout=15000);page.wait_for_timeout(150);measure=selected.get_by_role('status',name='卓上支持寸法の確認');r['placedStatus']=measure.inner_text();measure.scroll_into_view_if_needed();cap('placed');added=doc('added');hmn=next(v for v in added['fixtures'] if v.get('assetPresetId')=='hoshizaki-hmn18d');r['addedHmn']=hmn
  page.get_by_role('tab',name='編集').click();selectFixture(fixtureId);depth=selected.locator('label.field').filter(has_text=re.compile('^奥行')).locator('input');depth.fill('0.6');depth.press('Enter');page.wait_for_timeout(150);r['resizedLabel']=status.inner_text();cap('deck-invalid');selectFixture(hmn['id']);r['detachedStatus']=measure.inner_text();cap('detached');resized=doc('resized')
  page.get_by_role('button',name='元に戻す').click();page.wait_for_timeout(150);restored=doc('restored');overhang=next(f for f in before['fixtures'] if f['id']==child['id']);r['overhangStored']=overhang;r['resizedHmn']=next(f for f in resized['fixtures'] if f['id']==hmn['id']);r['pass']='天板支持面（幾何確認）' in r['deckLabel'] and '支持面未設定' in r['overhangStatus'] and 'supportFixtureId' not in overhang and overhang['x']==child['x'] and overhang['y']==child['y'] and hmn['supportFixtureId']==fixtureId and '機器FL下端 800 mm' in r['placedStatus'] and '前 62 mm' in r['placedStatus'] and '後 62 mm' in r['placedStatus'] and hmn['rotation']==30 and math.isclose(hmn['x']+.211,cx-.013*math.sin(angle),abs_tol=1e-10) and math.isclose(hmn['y']+.238,cy+.013*math.cos(angle),abs_tol=1e-10) and '支持面未確認' in r['resizedLabel'] and '支持面未設定' in r['detachedStatus'] and 'supportFixtureId' not in r['resizedHmn'] and r['resizedHmn']['x']==hmn['x'] and r['resizedHmn']['y']==hmn['y'] and restored==added
 except Exception as e:r['errors'].append(str(e));page.screenshot(path=str(out/'failure.png'),timeout=10000)
 finally:browser.close();srv.shutdown()
(out/'receipt.json').write_text(json.dumps(r,ensure_ascii=False,indent=2));print(json.dumps(r,ensure_ascii=False,indent=2))
