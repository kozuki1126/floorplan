from pathlib import Path
from playwright.sync_api import sync_playwright
import json,re,os,threading,http.server,socketserver,hashlib,base64,shutil,math
out=Path('/tmp/floorplan-20261223/0105/duplicate-thumbnail');dist=Path('/tmp/floorplan-20261223/0105/rack-snapshot');dist.mkdir(exist_ok=True)
assert (dist/'index.html').exists()
scene=out/'scene.json';x=json.load(open('/tmp/floorplan-20261223/0035/cart-isolated/scene.json'));source=x['fixtures'][0];source.update(rotation=37.125,phase='existing',x=3.0);fixtureId=source['id'];x['project']['frontage']=6;x['project']['depth']=6
for v in x['project']['footprint']['base']['regions'][0]['outer']['points']:
 v['x']*=2;v['y']*=2
refScene=json.load(open('/tmp/floorplan-20261223/2320/yg-isolated/scene.json'));ref=refScene['fixtures'][0];refScene['fixtureTypes'][0]['id']='qa-ref-type';ref.update(x=4.90,y=1.3,rotation=0,fixtureTypeId='qa-ref-type',locked=True);x['fixtures'].append(ref);x['fixtureTypes']+=refScene['fixtureTypes'];x['assets']+=refScene['assets']
basketScene=json.load(open('/tmp/floorplan-20261223/0050/basket-isolated/scene.json'));basket=next(v for v in basketScene['fixtures'] if v.get('assetPresetId')=='yamato-sl20-red-darkgray-folded');basketScene['fixtureTypes'][0]['id']='qa-basket-type';basket.update(kind='counter',fixtureTypeId='qa-basket-type'); 
for v in basketScene['fixtures']:
 v['x']+=1;v['y']+=2.5
x['fixtures']+=basketScene['fixtures'];x['fixtureTypes']+=basketScene['fixtureTypes'];x['assets']+=basketScene['assets'];invalid={'id':'qa-basket-invalid-load','kind':'custom','name':'買物かご誤支持機器','supportFixtureId':basket['id'],'levelId':source['levelId'],'phase':'new','placementMode':'surface','width':.05,'depth':.05,'height':.05,'x':basket['x']+.1,'y':basket['y']+.1,'rotation':0,'locked':False,'color':'#dddddd'};x['fixtures'].append(invalid);scene.write_text(json.dumps(x,ensure_ascii=False))
rackScene=json.load(open('/tmp/floorplan-20261223/0105/rack-isolated/scene.json'));rack=rackScene['fixtures'][0];rackScene['fixtureTypes'][0]['id']='qa-rack-type';rack.update(kind='counter',fixtureTypeId='qa-rack-type',x=4.4,y=4.4);x['fixtures'].append(rack);x['fixtureTypes']+=rackScene['fixtureTypes'];x['assets']+=rackScene['assets'];invalidRack={**invalid,'id':'qa-rack-invalid-load','supportFixtureId':rack['id'],'x':4.5,'y':4.5};x['fixtures'].append(invalidRack);scene.write_text(json.dumps(x,ensure_ascii=False))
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
  selected=page.locator('fieldset.selected-properties');status=selected.get_by_role('status',name='床置き精密複製確認');button=selected.get_by_role('button',name='指定投影間隔で3件複製',exact=True);side=selected.get_by_role('combobox',name='床置き精密複製方向');gap=selected.get_by_role('textbox',name='床置き精密複製間隔')
  def target(direction,value,count=3):selected.get_by_role('combobox',name='床置き精密複製数').select_option(str(count));side.select_option(direction);gap.fill(str(value))
  session=ctx.new_cdp_session(page)
  def cap(n):(out/(n+'.png')).write_bytes(base64.b64decode(session.send('Page.captureScreenshot',{'format':'png','fromSurface':True})['data']))
  def doc(n):
   page.get_by_role('tab',name='出力').click(timeout=12000)
   with page.expect_download(timeout=15000) as d:page.get_by_role('button',name=re.compile('^JSON プロジェクト保存')).click(timeout=12000)
   d.value.save_as(str(out/(n+'.json')));d=json.loads((out/(n+'.json')).read_text());return {k:d[k] for k in ['fixtures','fixtureTypes','assets','walls','obstacles']}
  selectFixture(basket['id']);r['basketLabel']=selected.get_by_role('status',name='買物かご支持面の確認').inner_text();r['basketFL']=selected.get_by_role('status',name='回転後図面外形とFL').inner_text();selectFixture(invalid['id']);r['basketExcluded']=selected.get_by_role('combobox',name='設置先').locator('option[value="'+basket['id']+'"]').count()==0;r['cartExcluded']=selected.get_by_role('combobox',name='設置先').locator('option[value="'+source['id']+'"]').count()==0;selectFixture(rack['id']);r['rackLabel']=selected.get_by_role('status',name='ハンガーラック支持面の確認').inner_text();selectFixture(invalidRack['id']);r['rackExcluded']=selected.get_by_role('combobox',name='設置先').locator('option[value="'+rack['id']+'"]').count()==0;before=doc('before');page.get_by_role('tab',name='編集').click();selectFixture(fixtureId)
  thumb=selected.locator('[aria-label="精密複製の図形プレビュー"]');target('x-after','123.45');r['invalidHidden']=thumb.count()==0;r['invalidInput']=status.inner_text();r['invalidDisabled']=button.is_disabled()
  target('x-after',123.4);r['blockedPreview']=status.inner_text();thumb.scroll_into_view_if_needed();r['blockedStates']=thumb.locator('[data-copy-index]').evaluate_all("(els)=>els.map(e=>e.dataset.copyState)");cap('blocked-preview');button.click();dialog=page.get_by_role('dialog');dialog.wait_for();r['blockedRejected']=dialog.inner_text();dialog.get_by_role('button',name='閉じる').click();rejected=doc('rejected')
  page.get_by_role('tab',name='編集').click();selectFixture(fixtureId);target('x-before',123.4);r['goodPreview']=status.inner_text();thumb.scroll_into_view_if_needed();r['readyStates']=thumb.locator('[data-copy-index]').evaluate_all("(els)=>els.map(e=>e.dataset.copyState)");cap('available-preview');preview=doc('preview')
  page.get_by_role('tab',name='編集').click();selectFixture(fixtureId);target('x-before',123.4);button.click();page.wait_for_timeout(200);cap('duplicated');after=doc('after');page.get_by_role('button',name='元に戻す').click();page.wait_for_timeout(150);undo=doc('undo')
  a={v['id']:v for v in before['fixtures']};b={v['id']:v for v in after['fixtures']};new=sorted([v for i,v in b.items() if i not in a],key=lambda item:-item['x']);s=a[fixtureId];r['copies']=new;rad=math.radians(s['rotation']);radius=s['width']/2*abs(math.cos(rad))+s['depth']/2*abs(math.sin(rad));row=[s]+new;r['actualGapsMm']=[((row[i-1]['x']+s['width']/2-radius)-(row[i]['x']+s['width']/2+radius))*1000 for i in range(1,len(row))];r['allFieldsPreserved']=all(all(s[k]==m[k] for k in s if k not in ['id','phase','x','y']) for m in new);r['othersUnchanged']=all(a[i]==b[i] for i in a);r['assetTypeUnchanged']=all(before[k]==after[k] for k in ['fixtureTypes','assets','walls','obstacles'])
  r['pass']=r['invalidHidden'] and r['blockedStates']==['cancelled','blocked','unchecked'] and r['readyStates']==['ready']*3 and r['rackExcluded'] and '支持対象外' in r['rackLabel'] and rejected==before==preview==undo and '支持対象外' in r['basketLabel'] and 'FL 850 ～ 1090 mm（支持面）' in r['basketFL'] and r['basketExcluded'] and r['cartExcluded'] and r['invalidDisabled'] and '小数1桁' in r['invalidInput'] and '追加2件目' in r['blockedPreview'] and '他の床置き什器' in r['blockedPreview'] and '複製は1件も追加せず' in r['blockedRejected'] and '全3件を等間隔 123.4 mm で複製可能' in r['goodPreview'] and len(new)==3 and all(m['phase']=='new' and 'supportFixtureId' not in m and s['y']==m['y'] for m in new) and all(math.isclose(v,123.4,abs_tol=1e-8) for v in r['actualGapsMm']) and r['allFieldsPreserved'] and r['othersUnchanged'] and r['assetTypeUnchanged']
 except Exception as e:r['errors'].append(str(e));page.screenshot(path=str(out/'failure.png'),timeout=10000)
 finally:browser.close();srv.shutdown()
(out/'receipt.json').write_text(json.dumps(r,ensure_ascii=False,indent=2));print(json.dumps(r,ensure_ascii=False,indent=2))
