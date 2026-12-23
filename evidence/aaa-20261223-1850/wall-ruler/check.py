from pathlib import Path
from playwright.sync_api import sync_playwright
import json,re,os,threading,http.server,socketserver,hashlib,base64,shutil,math
out=Path('/tmp/floorplan-20261223/1850/wall-ruler');dist=out/'snapshot';dist.mkdir(exist_ok=True)
shutil.copy('/tmp/floorplan-20261223/repo/dist/index.html',dist/'index.html')
scene=out/'scene.json';x=json.load(open('/tmp/floorplan-20261223/1620/ui-retry/added.json')); fixtureId='qa-table1'; f=next(v for v in x['fixtures'] if v['id']==fixtureId);f.update(x=4.1235,y=4.2235,rotation=30,locked=True); radiusX=.6*math.cos(math.pi/6)+.4*math.sin(math.pi/6);radiusY=.6*math.sin(math.pi/6)+.4*math.cos(math.pi/6);left=f['x']+.6-radiusX;lowest=f['y']+.4-radiusY;leftCornerY=f['y']+.4-.6*math.sin(math.pi/6)+.4*math.cos(math.pi/6);base={'levelId':'level_ground','height':2.8,'thickness':.12,'baseOffset':0,'phase':'new','locked':False}; wall=lambda id,name,sx,sy,ex,ey:{**base,'id':id,'name':name,'start':{'x':sx,'y':sy},'end':{'x':ex,'y':ey}};x['walls']+= [wall('qa-wall-end','端距離測定',2.5,leftCornerY,3.5,leftCornerY),wall('qa-wall-touch','接触測定',3,lowest-.06,6,lowest-.06),wall('qa-wall-overlap','重なり測定',3,lowest-.03,6,lowest-.03),{**wall('qa-wall-floating','浮壁',3,2,5,2),'baseOffset':.2}];scene.write_text(json.dumps(x,ensure_ascii=False))
os.chdir(dist);srv=socketserver.TCPServer(('127.0.0.1',0),http.server.SimpleHTTPRequestHandler);threading.Thread(target=srv.serve_forever,daemon=True).start()
r={'distSha256':hashlib.sha256(Path('index.html').read_bytes()).hexdigest(),'sceneSha256':hashlib.sha256(scene.read_bytes()).hexdigest(),'errors':[]}
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path='/tmp/chromium',args=['--no-sandbox','--disable-gpu'],headless=True)
 ctx=browser.new_context(viewport={'width':1280,'height':720},accept_downloads=True);page=ctx.new_page();page.on('pageerror',lambda e:r['errors'].append(str(e)))
 try:
  page.goto('http://127.0.0.1:'+str(srv.server_address[1]));page.get_by_role('tab',name='出力').click(timeout=12000);page.locator('input[type=file][accept*="json"]').set_input_files(str(scene));page.get_by_role('button',name='読み込んで置き換える',exact=True).click(timeout=12000)
  page.wait_for_timeout(350);page.locator('button[data-group-value="plan"]').click(timeout=12000);page.get_by_role('tab',name='編集').click()
  el=page.locator('#floorplan-editor-fixture-'+fixtureId);el.focus(timeout=12000);el.press('Enter')
  selected=page.locator('fieldset.selected-properties');measure=selected.get_by_role('combobox',name='測定対象壁');result=selected.get_by_role('status',name='壁什器測定結果')
  assert measure.locator('option[value="qa-wall-floating"]').count()==0
  session=ctx.new_cdp_session(page)
  def cap(n):(out/(n+'.png')).write_bytes(base64.b64decode(session.send('Page.captureScreenshot',{'format':'png','fromSurface':True})['data']))
  def doc(n):
   page.get_by_role('tab',name='出力').click(timeout=12000)
   with page.expect_download(timeout=15000) as d:page.get_by_role('button',name=re.compile('^JSON プロジェクト保存')).click(timeout=12000)
   d.value.save_as(str(out/(n+'.json')));d=json.loads((out/(n+'.json')).read_text());return {'fixtures':d['fixtures'],'walls':d['walls']}
  before=doc('before');page.get_by_role('tab',name='編集').click();undoDisabledBefore=page.get_by_role('button',name='元に戻す').is_disabled()
  for key,target in [('separated','qa-back-wall'),('wallEnd','qa-wall-end'),('touching','qa-wall-touch'),('overlapping','qa-wall-overlap')]:
   measure.select_option(target);result.scroll_into_view_if_needed();r[key]=result.inner_text();cap(key)
  undoDisabledAfter=page.get_by_role('button',name='元に戻す').is_disabled();after=doc('after');r['fixtureArrayUnchanged']=before==after;r['undoAvailabilityUnchanged']=undoDisabledBefore==undoDisabledAfter
  r['independentGapMm']=(lowest-.12)*1000;r['independentEndMm']=(left-3.5)*1000;r['pass']=f'{r["independentGapMm"]:.1f} mm' in r['separated'].replace(',','') and f'{r["independentEndMm"]:.1f} mm' in r['wallEnd'].replace(',','') and '離隔あり' in r['separated'] and '接触' in r['touching'] and '0 mm' in r['touching'] and '重なり' in r['overlapping'] and r['fixtureArrayUnchanged'] and r['undoAvailabilityUnchanged']
 except Exception as e:r['errors'].append(str(e));page.screenshot(path=str(out/'failure.png'),timeout=10000)
 finally:browser.close();srv.shutdown()
(out/'receipt.json').write_text(json.dumps(r,ensure_ascii=False,indent=2));print(json.dumps(r,ensure_ascii=False,indent=2))
