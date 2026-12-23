from pathlib import Path
from playwright.sync_api import sync_playwright
import json,re,os,threading,http.server,socketserver,hashlib,base64,shutil,math
out=Path('/tmp/floorplan-20261223/1920/surface-align');dist=out/'snapshot';dist.mkdir(exist_ok=True)
shutil.copy('/tmp/floorplan-20261223/repo/dist/index.html',dist/'index.html')
scene=out/'scene.json';x=json.load(open('/tmp/floorplan-20261223/1620/ui-retry/added.json'));fixtureId='qa-hmn';parent=next(v for v in x['fixtures'] if v['id']=='qa-table2');parent.update(width=1.8,depth=.6,height=.85,rotation=30);f={'id':fixtureId,'name':'HMN-18D 業務用電子レンジ（閉扉固定）','kind':'custom','levelId':'level_ground','x':parent['x']+.9-.211,'y':parent['y']+.3-.238,'width':.422,'depth':.476,'height':.337,'rotation':30,'color':'#b6bfc0','locked':False,'phase':'new','placementMode':'surface','assetPresetId':'hoshizaki-hmn18d','shapeKey':'microwave-counter','supportFixtureId':parent['id']};x['fixtures'].append(f);sibling={**f,'id':'qa-hmn-sibling','name':'同面の機器（干渉検証）','x':f['x']+.65*math.cos(math.pi/6),'y':f['y']+.65*math.sin(math.pi/6)};x['fixtures'].append(sibling);scene.write_text(json.dumps(x,ensure_ascii=False))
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
  mode=selected.get_by_role('combobox',name='支持面上の整列方法');gap=selected.get_by_role('combobox',name='天板端余白設定');button=selected.get_by_role('button',name='支持面上で整列',exact=True)
  mode.select_option('left');gap.select_option('10');button.click();page.wait_for_timeout(100);r['left']=status.inner_text();mode.scroll_into_view_if_needed();cap('aligned-left')
  mode.select_option('right');button.click();dialog=page.get_by_role('dialog');dialog.wait_for();r['rejection']=dialog.inner_text();cap('rejected');dialog.get_by_role('button',name='閉じる').click();r['afterReject']=status.inner_text()
  def doc(n):
   page.get_by_role('tab',name='出力').click(timeout=12000)
   with page.expect_download(timeout=15000) as d:page.get_by_role('button',name=re.compile('^JSON プロジェクト保存')).click(timeout=12000)
   d.value.save_as(str(out/(n+'.json')));d=json.loads((out/(n+'.json')).read_text());return {'fixture':next(f for f in d['fixtures'] if f['id']==fixtureId),'support':next(c for c in d['fixtures'] if c['id']==parent['id']),'sibling':next(c for c in d['fixtures'] if c['id']==sibling['id'])}
  r['leftDoc']=doc('left');page.get_by_role('tab',name='編集').click();selectFixture(fixtureId);mode.select_option('center');button.click();page.wait_for_timeout(100);r['center']=status.inner_text();cap('center');r['centerDoc']=doc('center')
  for i in [1,2]:
   page.get_by_role('button',name='元に戻す').click();page.wait_for_timeout(120);r['undo'+str(i)]=doc('undo'+str(i))
  r['pass']='左 10 mm' in r['left'] and '前 62 mm' in r['left'] and '後 62 mm' in r['left'] and '機器FL下端 850 mm' in r['left'] and r['left']==r['afterReject'] and '支持面上で整列できません' in r['rejection'] and r['center']==r['grounded'] and r['undo1']==r['leftDoc'] and r['undo2']['fixture']==f and all(r[k]['support']==parent and r[k]['sibling']==sibling for k in ['leftDoc','centerDoc','undo1','undo2']) and all({k:v for k,v in r[key]['fixture'].items() if k not in ['x','y']}=={k:v for k,v in f.items() if k not in ['x','y']} for key in ['leftDoc','centerDoc','undo1','undo2'])
 except Exception as e:r['errors'].append(str(e));page.screenshot(path=str(out/'failure.png'),timeout=10000)
 finally:browser.close();srv.shutdown()
(out/'receipt.json').write_text(json.dumps(r,ensure_ascii=False,indent=2));print(json.dumps(r,ensure_ascii=False,indent=2))
