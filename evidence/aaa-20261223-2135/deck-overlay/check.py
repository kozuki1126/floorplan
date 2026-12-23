from pathlib import Path
from playwright.sync_api import sync_playwright
import json,re,os,threading,http.server,socketserver,hashlib,base64,shutil,math
out=Path('/tmp/floorplan-20261223/2135/deck-overlay');dist=out/'snapshot';dist.mkdir(exist_ok=True)
shutil.copy('/tmp/floorplan-20261223/repo/dist/index.html',dist/'index.html')
scene=out/'scene.json';x=json.load(open('/tmp/floorplan-20261223/2120/deck-support-30/added.json'));fixtureId='qa-rt120mncgml';rt=next(f for f in x['fixtures'] if f['id']==fixtureId);hmn=next(f for f in x['fixtures'] if f.get('assetPresetId')=='hoshizaki-hmn18d');sink={'id':'qa-bshd','kind':'counter','name':'BSHD誤分類検証','assetPresetId':'maruzen-bshd064h','shapeKey':'handwash-dispenser-stand','levelId':'level_ground','phase':'new','placementMode':'floor','width':.6,'depth':.45,'height':1.25,'x':.1,'y':.1,'rotation':30,'locked':False,'color':'#adb7ba'};child={'id':'qa-bshd-invalid-load','kind':'custom','name':'誤支持小型機器','supportFixtureId':sink['id'],'levelId':'level_ground','phase':'new','placementMode':'surface','width':.1,'depth':.1,'height':.05,'x':.35,'y':.275,'rotation':30,'locked':False,'color':'#dddddd'};x['fixtures']+=[sink,child];scene.write_text(json.dumps(x,ensure_ascii=False))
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
  selectFixture(fixtureId);selected=page.locator('fieldset.selected-properties');overlay=page.locator('[data-role="cold-worktable-deck-overlay"]');deck=overlay.locator('[data-role="cold-worktable-deck"]');strip=overlay.locator('[data-role="cold-worktable-handle-exclusion"]')
  session=ctx.new_cdp_session(page)
  def cap(n):(out/(n+'.png')).write_bytes(base64.b64decode(session.send('Page.captureScreenshot',{'format':'png','fromSurface':True})['data']))
  def doc(n):
   page.get_by_role('tab',name='出力').click(timeout=12000)
   with page.expect_download(timeout=15000) as d:page.get_by_role('button',name=re.compile('^JSON プロジェクト保存')).click(timeout=12000)
   d.value.save_as(str(out/(n+'.json')));d=json.loads((out/(n+'.json')).read_text());return {k:d[k] for k in ['fixtures','fixtureTypes','assets']}
  def points(el):return [[float(v) for v in p.split(',')] for p in el.get_attribute('points').split()]
  def dist(a,b):return math.hypot(a[0]-b[0],a[1]-b[1])*1000
  before=doc('before');page.get_by_role('tab',name='編集').click();selectFixture(fixtureId);overlay.wait_for();r['supportRelation']=overlay.get_attribute('data-fit-relation');r['deckPoints']=points(deck);r['stripPoints']=points(strip);cap('support-overlay');r['deckWidthMm']=dist(r['deckPoints'][0],r['deckPoints'][1]);r['deckDepthMm']=dist(r['deckPoints'][1],r['deckPoints'][2]);r['stripDepthMm']=dist(r['stripPoints'][1],r['stripPoints'][2]);r['stripJoinMm']=dist(r['stripPoints'][2],r['deckPoints'][1]);selectFixture(hmn['id']);r['childRelation']=overlay.get_attribute('data-fit-relation');r['childDeckIdentical']=points(deck)==r['deckPoints'];cap('child-overlay');selectFixture(sink['id']);r['sinkOverlayAbsent']=overlay.count()==0;status=selected.get_by_role('status',name='手洗台支持面の確認');r['sinkStatus']=status.inner_text();cap('sink-warning');selectFixture(child['id']);r['childStatus']=selected.get_by_role('status',name='卓上支持寸法の確認').inner_text();supportSelect=selected.get_by_role('combobox',name='設置先');r['sinkAbsentFromOptions']=supportSelect.locator('option[value="'+sink['id']+'"]').count()==0;r['rtAvailable']=supportSelect.locator('option[value="'+fixtureId+'"]').count()==1;cap('invalid-child');after=doc('after');storedChild=next(f for f in after['fixtures'] if f['id']==child['id']);r['storedChild']=storedChild;r['pass']=before==after and r['supportRelation']=='support' and r['childRelation']=='inside' and r['childDeckIdentical'] and all(abs(r[k]-v)<1e-8 for k,v in [('deckWidthMm',1200),('deckDepthMm',600),('stripDepthMm',26),('stripJoinMm',0)]) and r['sinkOverlayAbsent'] and '載置支持対象外' in r['sinkStatus'] and 'H850 mm' in r['sinkStatus'] and 'H1250 mm' in r['sinkStatus'] and '支持面未設定' in r['childStatus'] and r['sinkAbsentFromOptions'] and r['rtAvailable'] and 'supportFixtureId' not in storedChild and storedChild['x']==child['x'] and storedChild['y']==child['y']
 except Exception as e:r['errors'].append(str(e));page.screenshot(path=str(out/'failure.png'),timeout=10000)
 finally:browser.close();srv.shutdown()
(out/'receipt.json').write_text(json.dumps(r,ensure_ascii=False,indent=2));print(json.dumps(r,ensure_ascii=False,indent=2))
