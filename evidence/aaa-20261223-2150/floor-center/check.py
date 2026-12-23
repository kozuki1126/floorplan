from pathlib import Path
from playwright.sync_api import sync_playwright
import json,re,os,threading,http.server,socketserver,hashlib,base64,shutil,math
out=Path('/tmp/floorplan-20261223/2150/floor-center');dist=out/'snapshot';dist.mkdir(exist_ok=True)
shutil.copy('/tmp/floorplan-20261223/repo/dist/index.html',dist/'index.html')
scene=out/'scene.json';x=json.load(open('/tmp/floorplan-20261223/2150/yw-isolated/scene.json'));fixtureId='qa-yw';f=next(v for v in x['fixtures'] if v['id']==fixtureId);f.update(kind='counter',rotation=30);block={'id':'qa-floor-block','kind':'custom','name':'既存什器','levelId':f['levelId'],'phase':'new','placementMode':'floor','width':.4,'depth':.4,'height':.7,'x':2.4,'y':1.1,'rotation':0,'locked':False,'color':'#dddddd'};invalid={'id':'qa-bin-invalid-load','kind':'custom','name':'ごみ箱誤支持機器','supportFixtureId':fixtureId,'levelId':f['levelId'],'phase':'new','placementMode':'surface','width':.1,'depth':.1,'height':.05,'x':1.45,'y':1.45,'rotation':30,'locked':False,'color':'#dddddd'};x['fixtures']+=[block,invalid];x['walls']=[{'id':'qa-test-wall','name':'検証壁','levelId':f['levelId'],'start':{'x':.5,'y':.8},'end':{'x':2.5,'y':.8},'thickness':.1,'height':2.5,'baseOffset':0,'phase':'new','locked':False}];x['obstacles']=[{'id':'qa-test-column','name':'検証柱','kind':'column','levelId':f['levelId'],'x':.3,'y':1.9,'width':.3,'depth':.3,'locked':False}];scene.write_text(json.dumps(x,ensure_ascii=False))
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
  selectFixture(fixtureId);selected=page.locator('fieldset.selected-properties');status=selected.get_by_role('status',name='床置き移動先確認');button=selected.get_by_role('button',name='指定中心へ移動',exact=True)
  def setCenter(x,y):
   selected.get_by_role('combobox',name='什器寸法の入力単位').select_option('mm');
   for key,val in [('X',x),('Y',y)]:
    target=selected.locator('label.field').filter(has_text='移動先中心'+key).locator('input');target.fill(str(val));target.press('Enter')
  session=ctx.new_cdp_session(page)
  def cap(n):(out/(n+'.png')).write_bytes(base64.b64decode(session.send('Page.captureScreenshot',{'format':'png','fromSurface':True})['data']))
  def doc(n):
   page.get_by_role('tab',name='出力').click(timeout=12000)
   with page.expect_download(timeout=15000) as d:page.get_by_role('button',name=re.compile('^JSON プロジェクト保存')).click(timeout=12000)
   d.value.save_as(str(out/(n+'.json')));d=json.loads((out/(n+'.json')).read_text());return {k:d[k] for k in ['fixtures','fixtureTypes','assets','walls','obstacles']}
  r['binLabel']=selected.get_by_role('status',name='ごみ箱支持面の確認').inner_text();cap('bin-support-excluded');selectFixture(invalid['id']);r['invalidStatus']=selected.get_by_role('status',name='卓上支持寸法の確認').inner_text();r['binExcluded']=selected.get_by_role('combobox',name='設置先').locator('option[value="'+fixtureId+'"]').count()==0;before=doc('before');page.get_by_role('tab',name='編集').click();selectFixture(fixtureId)
  for name,cx,cy in [('fixture',2600,1300),('wall',1500,800),('obstacle',450,2050),('outside',100,100)]:
   setCenter(cx,cy);r[name+'Preview']=status.inner_text();status.scroll_into_view_if_needed();cap(name+'-preview');button.click();dialog=page.get_by_role('dialog');dialog.wait_for();r[name+'Rejected']=dialog.inner_text();dialog.get_by_role('button',name='閉じる').click()
  rejected=doc('rejected');page.get_by_role('tab',name='編集').click();selectFixture(fixtureId);setCenter(2123.5,2234.5);r['goodPreview']=status.inner_text();status.scroll_into_view_if_needed();cap('available-preview');preview=doc('preview');page.get_by_role('tab',name='編集').click();selectFixture(fixtureId);setCenter(2123.5,2234.5);button.click();page.wait_for_timeout(160);status.scroll_into_view_if_needed();cap('moved');after=doc('moved')
  page.get_by_role('button',name='元に戻す').click();page.wait_for_timeout(150);undo=doc('undo');source=next(v for v in before['fixtures'] if v['id']==fixtureId);moved=next(v for v in after['fixtures'] if v['id']==fixtureId);r['source']=source;r['moved']=moved;r['othersUnchanged']=[v for v in after['fixtures'] if v['id']!=fixtureId]==[v for v in before['fixtures'] if v['id']!=fixtureId];r['typeAndAssetUnchanged']=all(before[k]==after[k] for k in ['fixtureTypes','assets','walls','obstacles']);r['pass']=rejected==before==preview==undo and '支持対象外' in r['binLabel'] and r['binExcluded'] and '支持面未設定' in r['invalidStatus'] and all(s in r[k+'Preview'] for k,s in [('fixture','他の床置き什器'),('wall','壁外形'),('obstacle','障害物'),('outside','建物外形')]) and all('指定中心へ移動できません' in r[k+'Rejected'] for k in ['fixture','wall','obstacle','outside']) and '指定中心に外形配置可能' in r['goodPreview'] and math.isclose(moved['x']+.25,2.1235,abs_tol=1e-12) and math.isclose(moved['y']+.25,2.2345,abs_tol=1e-12) and all(moved[k]==source[k] for k in source if k not in ['x','y']) and r['othersUnchanged'] and r['typeAndAssetUnchanged']
 except Exception as e:r['errors'].append(str(e));page.screenshot(path=str(out/'failure.png'),timeout=10000)
 finally:browser.close();srv.shutdown()
(out/'receipt.json').write_text(json.dumps(r,ensure_ascii=False,indent=2));print(json.dumps(r,ensure_ascii=False,indent=2))
