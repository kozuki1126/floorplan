from pathlib import Path
from playwright.sync_api import sync_playwright
import json,re,os,threading,http.server,socketserver,hashlib,base64,math
out=Path('/tmp/floorplan-20261223/0150/front-projection');dist=Path('/tmp/floorplan-20261223/0150/signage-snapshot')
scene=out/'scene.json';x=json.load(open('/tmp/floorplan-20261223/0150/signage-isolated/scene.json'));source=x['fixtures'][0];source.update(rotation=37.125,kind='counter',x=3-source['width']/2,y=3-source['depth']/2);fixtureId=source['id'];x['project']['frontage']=6;x['project']['depth']=6
for v in x['project']['footprint']['base']['regions'][0]['outer']['points']:v['x']*=2;v['y']*=2
rad=math.radians(source['rotation']);c=math.cos(rad);s=math.sin(rad)
def peer(id,dx,dy,**kwargs):return {'id':id,'name':id,'kind':'custom','levelId':source['levelId'],'phase':'new','placementMode':'floor','width':.2,'depth':.2,'height':.2,'x':3+dx*c-dy*s-.1,'y':3+dx*s+dy*c-.1,'rotation':37.125,'locked':False,'color':'#8c8c8c',**kwargs}
x['fixtures'] += [peer('正面基準',0,-source['depth']/2-.2234,locked=True),peer('背面近接',0,source['depth']/2+.15),peer('帯外近接',source['width']/2+.25,-source['depth']/2-.11),peer('撤去対象',0,-source['depth']/2-.11,phase='demolish')]
invalid=peer('qa-invalid-load',0,0,placementMode='surface',supportFixtureId=fixtureId,width=.05,depth=.05,height=.05);x['fixtures'].append(invalid);scene.write_text(json.dumps(x,ensure_ascii=False))
os.chdir(dist);srv=socketserver.TCPServer(('127.0.0.1',0),http.server.SimpleHTTPRequestHandler);threading.Thread(target=srv.serve_forever,daemon=True).start()
r={'distSha256':hashlib.sha256(Path('index.html').read_bytes()).hexdigest(),'sceneSha256':hashlib.sha256(scene.read_bytes()).hexdigest(),'errors':[]}
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',args=['--no-sandbox','--disable-gpu'],headless=True);ctx=b.new_context(viewport={'width':1280,'height':720},accept_downloads=True);page=ctx.new_page();page.on('pageerror',lambda e:r['errors'].append(str(e)));session=ctx.new_cdp_session(page)
 try:
  page.goto('http://127.0.0.1:'+str(srv.server_address[1]));page.get_by_role('tab',name='出力').click(timeout=12000);page.locator('input[type=file][accept*="json"]').set_input_files(str(scene));page.get_by_role('button',name='読み込んで置き換える',exact=True).click(timeout=12000)
  page.wait_for_timeout(350)
  def doc(n):
   page.get_by_role('tab',name='出力').click(timeout=12000)
   with page.expect_download(timeout=15000) as d:page.get_by_role('button',name=re.compile('^JSON プロジェクト保存')).click(timeout=12000)
   d.value.save_as(str(out/(n+'.json')));d=json.loads((out/(n+'.json')).read_text());return {k:d[k] for k in ['fixtures','fixtureTypes','assets','walls','obstacles']}
  before=doc('before');page.locator('button[data-group-value="plan"]').click(timeout=12000);page.get_by_role('tab',name='編集').click()
  def select(id):
   el=page.locator('#floorplan-editor-fixture-'+id);el.focus(timeout=12000);el.press('Enter')
  selected=page.locator('fieldset.selected-properties');select(fixtureId);r['support']=selected.get_by_role('status',name='デジタルサイネージ支持面の確認').inner_text()
  ends=selected.get_by_role('status',name='画面正面の向きと図面距離');ends.scroll_into_view_if_needed();r['ends']=ends.inner_text();(out/'front-projection.png').write_bytes(base64.b64decode(session.send('Page.captureScreenshot',{'format':'png','fromSurface':True})['data']))
  select(invalid['id']);r['excluded']=selected.get_by_role('combobox',name='設置先').locator('option[value="'+fixtureId+'"]').count()==0;after=doc('after')
  r['expectedFrontPointMm']=[(3+s*source['depth']/2)*1000,(3-c*source['depth']/2)*1000]
  r['docEqual']=before==after;r['detached']=not next(v for v in before['fixtures'] if v['id']==invalid['id']).get('supportFixtureId')
  def point(text):return [float(n) for n in re.search(r'外形正面中央 X ([\d.]+) / Y ([\d.]+)',text).groups()]
  r['pass']=r['excluded'] and r['detached'] and r['docEqual'] and '支持対象外' in r['support'] and '307.125°' in r['ends'] and '端から 123.4 mm：正面基準' in r['ends'] and '背面近接' not in r['ends'] and '帯外近接' not in r['ends'] and all(abs(a-b)<=.0500001 for a,b in zip(point(r['ends']),r['expectedFrontPointMm']))
 except Exception as e:r['errors'].append(str(e));page.screenshot(path=str(out/'failure.png'),timeout=10000)
 finally:b.close();srv.shutdown()
(out/'receipt.json').write_text(json.dumps(r,ensure_ascii=False,indent=2));print(json.dumps(r,ensure_ascii=False,indent=2))
