from pathlib import Path
from playwright.sync_api import sync_playwright
import json,re,os,threading,http.server,socketserver,hashlib,base64,shutil,math
out=Path('/tmp/floorplan-20261223/1820/fixture-ruler');dist=out/'snapshot';dist.mkdir(exist_ok=True)
shutil.copy('/tmp/floorplan-20261223/repo/dist/index.html',dist/'index.html')
scene=out/'scene.json';x=json.load(open('/tmp/floorplan-20261223/1620/ui-retry/added.json')); fixtureId='qa-table1'; f=next(v for v in x['fixtures'] if v['id']==fixtureId);f.update(x=4.1235,y=4.2235,rotation=30,locked=True); sep=next(v for v in x['fixtures'] if v['id']=='qa-table2');sep.update(x=7,y=4.1,width=1,depth=2,rotation=0);over=next(v for v in x['fixtures'] if v['id']=='qa-table3');over.update(x=4.4,y=4.3,rotation=0); right=f['x']+.6+.6*math.cos(math.pi/6)+.4*math.sin(math.pi/6);touch={**sep,'id':'qa-touch','name':'接触測定対象','x':right};x['fixtures'].append(touch);scene.write_text(json.dumps(x,ensure_ascii=False))
os.chdir(dist);srv=socketserver.TCPServer(('127.0.0.1',0),http.server.SimpleHTTPRequestHandler);threading.Thread(target=srv.serve_forever,daemon=True).start()
r={'distSha256':hashlib.sha256(Path('index.html').read_bytes()).hexdigest(),'sceneSha256':hashlib.sha256(scene.read_bytes()).hexdigest(),'errors':[]}
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path='/tmp/chromium',args=['--no-sandbox','--disable-gpu'],headless=True)
 ctx=browser.new_context(viewport={'width':1280,'height':720},accept_downloads=True);page=ctx.new_page();page.on('pageerror',lambda e:r['errors'].append(str(e)))
 try:
  page.goto('http://127.0.0.1:'+str(srv.server_address[1]));page.get_by_role('tab',name='出力').click(timeout=12000);page.locator('input[type=file][accept*="json"]').set_input_files(str(scene));page.get_by_role('button',name='読み込んで置き換える',exact=True).click(timeout=12000)
  page.wait_for_timeout(350);page.locator('button[data-group-value="plan"]').click(timeout=12000);page.get_by_role('tab',name='編集').click()
  el=page.locator('#floorplan-editor-fixture-'+fixtureId);el.focus(timeout=12000);el.press('Enter')
  selected=page.locator('fieldset.selected-properties');measure=selected.get_by_role('combobox',name='測定対象什器');result=selected.get_by_role('status',name='什器間測定結果')
  assert measure.locator('option[value="qa-table1"]').count()==0 and measure.locator('option[value="fix_mxzt58el_1hngvh"]').count()==0
  session=ctx.new_cdp_session(page)
  def cap(n):(out/(n+'.png')).write_bytes(base64.b64decode(session.send('Page.captureScreenshot',{'format':'png','fromSurface':True})['data']))
  def doc(n):
   page.get_by_role('tab',name='出力').click(timeout=12000)
   with page.expect_download(timeout=15000) as d:page.get_by_role('button',name=re.compile('^JSON プロジェクト保存')).click(timeout=12000)
   d.value.save_as(str(out/(n+'.json')));return json.loads((out/(n+'.json')).read_text())['fixtures']
  before=doc('before');page.get_by_role('tab',name='編集').click();undoDisabledBefore=page.get_by_role('button',name='元に戻す').is_disabled()
  for key,target in [('separated','qa-table2'),('touching','qa-touch'),('overlapping','qa-table3')]:
   measure.select_option(target);result.scroll_into_view_if_needed();r[key]=result.inner_text();cap(key)
  undoDisabledAfter=page.get_by_role('button',name='元に戻す').is_disabled();after=doc('after');r['fixtureArrayUnchanged']=before==after;r['undoAvailabilityUnchanged']=undoDisabledBefore==undoDisabledAfter
  r['independentGapMm']=(sep['x']-right)*1000;r['pass']=f'{r["independentGapMm"]:.1f} mm' in r['separated'].replace(',','') and '離隔あり' in r['separated'] and '接触' in r['touching'] and '0 mm' in r['touching'] and '重なり' in r['overlapping'] and r['fixtureArrayUnchanged'] and r['undoAvailabilityUnchanged']
 except Exception as e:r['errors'].append(str(e));page.screenshot(path=str(out/'failure.png'),timeout=10000)
 finally:browser.close();srv.shutdown()
(out/'receipt.json').write_text(json.dumps(r,ensure_ascii=False,indent=2));print(json.dumps(r,ensure_ascii=False,indent=2))
