from playwright.sync_api import sync_playwright
from pathlib import Path
import json,os,threading,http.server,socketserver,hashlib,base64,time,subprocess,re
out=Path(__file__).resolve().parent;scene=out/'scene.json'
j=json.loads(scene.read_text());fixture=next(f for f in j['fixtures'] if f.get('assetPresetId')=='yamato-uds211w10-min168');os.chdir(out/'dist')
srv=socketserver.TCPServer(('127.0.0.1',0),http.server.SimpleHTTPRequestHandler);threading.Thread(target=srv.serve_forever,daemon=True).start()
r={'distSha256':hashlib.sha256(Path('index.html').read_bytes()).hexdigest(),'sceneSha256':hashlib.sha256(scene.read_bytes()).hexdigest(),'errors':[],'captures':[],'targetFixtureId':fixture['id'],'targetName':fixture['name'],'environment':'actual VM SwiftShader, selection fit is camera-only'};frames=[]
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader'],headless=True);c=b.new_context(viewport={'width':1280,'height':720},device_scale_factor=1);page=c.new_page();page.on('pageerror',lambda e:r['errors'].append(str(e)))
 try:
  page.goto('http://127.0.0.1:'+str(srv.server_address[1]));page.get_by_role('tab',name='出力').click();page.locator('input[type=file][accept*="json"]').set_input_files(str(scene));page.get_by_role('button',name='読み込んで置き換える',exact=True).click(timeout=15000);page.wait_for_timeout(700)
  label=re.compile(r'^什器 '+re.escape(fixture['name'])+r'、')
  target=page.get_by_role('button',name=label);target.click(timeout=15000);r['selected2D']=target.get_attribute('aria-pressed')
  page.locator('button[data-group-value="three"]').click(timeout=15000);canvas=page.locator('canvas[aria-label="店舗3Dプレビュー"]');canvas.wait_for(timeout=15000);page.wait_for_timeout(400)
  page.get_by_role('button',name='アイソメ表示',exact=True).click();page.wait_for_timeout(400);page.screenshot(path=str(out/'editing-proxy.png'))
  page.locator('button[data-group-value="viewing"]').click(timeout=15000)
  for i in range(45):
   page.wait_for_timeout(600);d=canvas.evaluate('(e)=>({...e.dataset})')
   if d.get('fastBuiltinReadyCount')=='1':break
  r['native']=d.get('fastBuiltinReadyCount');page.get_by_role('button',name='アイソメ表示',exact=True).click();page.wait_for_timeout(600)
  focus=page.get_by_role('button',name='選択什器にフォーカス',exact=True);lock=page.get_by_role('button',name='全景保持',exact=True)
  if not focus.is_enabled():
   page.locator('button[data-group-value="split"]').click();target=page.get_by_role('button',name=label);target.click(timeout=10000);r['selectedViewing2D']=target.get_attribute('aria-pressed');page.locator('button[data-group-value="three"]').click();page.wait_for_timeout(700)
  session=c.new_cdp_session(page)
  def frame(e):
   f=out/f'frame-{len(frames):05d}.jpg';f.write_bytes(base64.b64decode(e['data']));frames.append([str(f),e['metadata'].get('timestamp',time.time())]);session.send('Page.screencastFrameAck',{'sessionId':e['sessionId']})
  session.on('Page.screencastFrame',frame);session.send('Page.startScreencast',{'format':'jpeg','quality':80,'maxWidth':1280,'maxHeight':720,'everyNthFrame':1})
  def cap(n):
   (out/(n+'.png')).write_bytes(base64.b64decode(session.send('Page.captureScreenshot',{'format':'png','fromSurface':True})['data']))
   d=canvas.evaluate('(e)=>({...e.dataset})');r['captures'].append({'name':n,'status':page.locator('[data-focus-near-status]').get_attribute('data-focus-near-status') if page.locator('[data-focus-near-status]').count() else None,'lod':d.get('focusNativeLod'),'nearId':d.get('focusNativeFixtureId'),'nativeTriangles':d.get('fastBuiltinTriangles'),'nativeDraws':d.get('fastBuiltinDraws'),'nativeBytes':d.get('fastBuiltinBytes'),'direction':d.get('selectionFitDirection'),'draws':d.get('drawCalls'),'triangles':d.get('renderedTriangles'),'textures':d.get('enhancementUploadTextureCount'),'focusEnabled':focus.is_enabled() if focus.count() else False,'lock':lock.get_attribute('aria-pressed') if lock.count() else None,'wholeSafe':d.get('cameraFrameSafe'),'selectedFitId':d.get('selectionFitFixtureId'),'selectedSafe':d.get('selectionFitContainsBounds'),'reason':d.get('cameraFrameReason'),'native':d.get('fastBuiltinReadyCount')})
  def doc(n):
   page.get_by_role('tab',name='出力').click()
   with page.expect_download(timeout=20000) as dl:page.get_by_role('button',name=re.compile('^JSON プロジェクト保存')).click(timeout=15000)
   dl.value.save_as(str(out/(n+'.json')));return json.loads((out/(n+'.json')).read_text())
  before=doc('before');cap('overview-selected')
  detail=page.get_by_role('button',name='選択はかりの近景詳細',exact=True)
  def status(x):page.wait_for_function('(s)=>document.querySelector("[data-focus-near-status]")?.dataset.focusNearStatus===s',arg=x,timeout=20000)
  def natives(x):page.wait_for_function('''(s)=>document.querySelector('canvas[aria-label="店舗3Dプレビュー"]')?.dataset.fastBuiltinReadyCount===s''',arg=x,timeout=20000)
  def chooseScale():
   page.locator('button[data-group-value="split"]').click()
   page.get_by_role('button',name=label).click(timeout=10000)
   page.locator('button[data-group-value="three"]').click()
   page.wait_for_timeout(300)
  detail.click();status('near');cap('near-before-edit')
  page.locator('button[data-group-value="editing"]').click();natives('0');cap('editing-far')
  page.locator('button[data-group-value="viewing"]').click();natives('1');cap('viewing-restored-far')
  if not detail.count():chooseScale()
  detail.click();status('near');cap('near-before-level')
  page.get_by_role('tab',name='表示',exact=True).click()
  page.get_by_role('tab',name=re.compile('^検証2階')).click();natives('0');cap('level-upper')
  page.get_by_role('tab',name=re.compile('^1階')).click();natives('1');cap('ground-restored-far')
  after=doc('after');r['documentEqual']=before==after;r['documentEqualApartFromTimestamp']={k:v for k,v in before.items() if k!='updatedAt'}=={k:v for k,v in after.items() if k!='updatedAt'};session.send('Page.stopScreencast')
  x={c['name']:c for c in r['captures']};r['pass']=x['near-before-edit']['nativeTriangles']=='1260' and x['editing-far']['native']=='0' and x['viewing-restored-far']['nativeTriangles']=='308' and x['near-before-level']['nativeTriangles']=='1260' and x['level-upper']['native']=='0' and x['ground-restored-far']['nativeTriangles']=='308' and r['documentEqualApartFromTimestamp']
 except Exception as e:r['errors'].append(str(e))
 finally:b.close();srv.shutdown()
if len(frames)>=2:
 ds=[max(.04,min(2,frames[i+1][1]-t)) if i+1<len(frames) else 1 for i,(f,t) in enumerate(frames)];lines=[]
 for (f,t),dt in zip(frames,ds):lines.extend(["file '"+f+"'",'duration '+str(dt)])
 lines.append("file '"+frames[-1][0]+"'");(out/'concat.txt').write_text('\n'.join(lines)+'\n');r['frameDurationsSeconds']=ds
 subprocess.run(['ffmpeg','-y','-f','concat','-safe','0','-i',str(out/'concat.txt'),'-r','20','-vf','format=yuv420p','-c:v','libx264','-crf','24','-movflags','+faststart',str(out/'actual.mp4')],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
r['frames']=len(frames);(out/'receipt.json').write_text(json.dumps(r,ensure_ascii=False,indent=2));print(json.dumps(r,ensure_ascii=False))
