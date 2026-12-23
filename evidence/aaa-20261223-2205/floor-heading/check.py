from pathlib import Path
from playwright.sync_api import sync_playwright
import json,re,os,threading,http.server,socketserver,hashlib,base64,shutil,math
out=Path('/tmp/floorplan-20261223/2205/floor-heading');dist=out/'snapshot';dist.mkdir(exist_ok=True)
assert (dist/'index.html').exists()
scene=out/'scene.json';x=json.load(open('/tmp/floorplan-20261223/2205/pte-isolated/scene.json'));pte=next(v for v in x['fixtures'] if v.get('assetPresetId')=='hoshizaki-pte100h3wb-wh-min840');pte['kind']='counter';rtScene=json.load(open('/tmp/floorplan-20261223/2120/rt-isolated/scene.json'));f=rtScene['fixtures'][0];f.update(x=.2,y=2,rotation=0);fixtureId=f['id'];x['fixtures'].append(f);x['fixtureTypes']+=rtScene['fixtureTypes'];x['assets']+=rtScene['assets'];invalid={'id':'qa-tea-invalid-load','kind':'custom','name':'給茶機誤支持機器','supportFixtureId':pte['id'],'levelId':f['levelId'],'phase':'new','placementMode':'surface','width':.1,'depth':.1,'height':.05,'x':pte['x']+.1,'y':pte['y']+.1,'rotation':30,'locked':False,'color':'#dddddd'};x['fixtures'].append(invalid);scene.write_text(json.dumps(x,ensure_ascii=False))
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
  selected=page.locator('fieldset.selected-properties');status=selected.get_by_role('status',name='床置き回転確認');button=selected.get_by_role('button',name='中心固定で指定角へ回転',exact=True);angle=selected.get_by_role('combobox',name='床置き指定回転角')
  session=ctx.new_cdp_session(page)
  def cap(n):(out/(n+'.png')).write_bytes(base64.b64decode(session.send('Page.captureScreenshot',{'format':'png','fromSurface':True})['data']))
  def doc(n):
   page.get_by_role('tab',name='出力').click(timeout=12000)
   with page.expect_download(timeout=15000) as d:page.get_by_role('button',name=re.compile('^JSON プロジェクト保存')).click(timeout=12000)
   d.value.save_as(str(out/(n+'.json')));d=json.loads((out/(n+'.json')).read_text());return {k:d[k] for k in ['fixtures','fixtureTypes','assets','walls','obstacles']}
  selectFixture(pte['id']);r['pteLabel']=selected.get_by_role('status',name='給茶機支持面の確認').inner_text();r['pteSupport']=selected.get_by_role('status',name='卓上支持寸法の確認').inner_text();cap('pte-support');selectFixture(invalid['id']);r['invalidStatus']=selected.get_by_role('status',name='卓上支持寸法の確認').inner_text();r['pteExcluded']=selected.get_by_role('combobox',name='設置先').locator('option[value="'+pte['id']+'"]').count()==0;before=doc('before');page.get_by_role('tab',name='編集').click();selectFixture(fixtureId);angle.select_option('90');r['blockedPreview']=status.inner_text();status.scroll_into_view_if_needed();cap('blocked-preview');button.click();dialog=page.get_by_role('dialog');dialog.wait_for();r['blockedRejected']=dialog.inner_text();dialog.get_by_role('button',name='閉じる').click();rejected=doc('rejected')
  page.get_by_role('tab',name='編集').click();selectFixture(fixtureId);angle.select_option('180');r['goodPreview']=status.inner_text();status.scroll_into_view_if_needed();cap('available-preview');preview=doc('preview');page.get_by_role('tab',name='編集').click();selectFixture(fixtureId);angle.select_option('180');button.click();page.wait_for_timeout(160);status.scroll_into_view_if_needed();cap('rotated');after=doc('rotated')
  page.get_by_role('button',name='元に戻す').click();page.wait_for_timeout(150);undo=doc('undo');source=next(v for v in before['fixtures'] if v['id']==fixtureId);moved=next(v for v in after['fixtures'] if v['id']==fixtureId);r['source']=source;r['rotated']=moved;r['othersUnchanged']=[v for v in after['fixtures'] if v['id']!=fixtureId]==[v for v in before['fixtures'] if v['id']!=fixtureId];r['typeAndAssetUnchanged']=all(before[k]==after[k] for k in ['fixtureTypes','assets','walls','obstacles']);r['pass']=rejected==before==preview==undo and '自身は載置先対象外' in r['pteLabel'] and '機器FL下端 850 mm' in r['pteSupport'] and r['pteExcluded'] and '支持面未設定' in r['invalidStatus'] and '他の床置き什器' in r['blockedPreview'] and '指定角へ床置き回転できません' in r['blockedRejected'] and '指定角に外形配置可能' in r['goodPreview'] and moved['rotation']==180 and all(moved[k]==source[k] for k in source if k!='rotation') and r['othersUnchanged'] and r['typeAndAssetUnchanged']
 except Exception as e:r['errors'].append(str(e));page.screenshot(path=str(out/'failure.png'),timeout=10000)
 finally:browser.close();srv.shutdown()
(out/'receipt.json').write_text(json.dumps(r,ensure_ascii=False,indent=2));print(json.dumps(r,ensure_ascii=False,indent=2))
