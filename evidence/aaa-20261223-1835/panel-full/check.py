from playwright.sync_api import sync_playwright
from pathlib import Path
import json,os,threading,http.server,socketserver,hashlib,base64,time,subprocess,re,struct,sys
out=Path(sys.argv[1] if len(sys.argv)>1 else Path(__file__).resolve().parent).resolve();scene=out/'scene.json';expected='1' if out.name=='panel-isolated' else '12';os.chdir('/tmp/floorplan-20261223/repo/dist')
srv=socketserver.TCPServer(('127.0.0.1',0),http.server.SimpleHTTPRequestHandler);threading.Thread(target=srv.serve_forever,daemon=True).start()
r={'distSha256':hashlib.sha256(Path('index.html').read_bytes()).hexdigest(),'sceneSha256':hashlib.sha256(scene.read_bytes()).hexdigest(),'errors':[],'captures':[],'environment':'actual VM SwiftShader, panel-only geometric host; no clearance, installation or hidden body certificate'};frames=[]
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader'],headless=True);c=b.new_context(viewport={'width':1280,'height':720},device_scale_factor=1);page=c.new_page();page.on('pageerror',lambda e:r['errors'].append(str(e)))
 try:
  page.goto('http://127.0.0.1:'+str(srv.server_address[1]));page.get_by_role('tab',name='出力').click();page.locator('input[type=file][accept*="json"]').set_input_files(str(scene));page.get_by_role('button',name='読み込んで置き換える',exact=True).click(timeout=15000)
  page.wait_for_timeout(500);target=page.get_by_role('button',name=re.compile('^什器 PLP-P160EWF 天井化粧パネルのみ、'));target.focus();target.press('Enter');r['selected2D']=target.get_attribute('aria-pressed')
  page.locator('button[data-group-value="three"]').click(timeout=15000);canvas=page.locator('canvas[aria-label="店舗3Dプレビュー"]');canvas.wait_for(timeout=15000)
  if expected=='1':
   page.get_by_role('button',name='アイソメ表示',exact=True).click();page.wait_for_timeout(500);page.screenshot(path=str(out/'editing-proxy.png'))
  page.locator('button[data-group-value="viewing"]').click(timeout=15000)
  for i in range(45):
   page.wait_for_timeout(500);d=canvas.evaluate('(e)=>({...e.dataset})')
   if d.get('fastBuiltinReadyCount')==expected:break
  r['native']=d.get('fastBuiltinReadyCount');r['nativeMetrics']=d
  session=c.new_cdp_session(page)
  def frame(e):
   f=out/f'frame-{len(frames):05d}.jpg';f.write_bytes(base64.b64decode(e['data']));frames.append([str(f),e['metadata'].get('timestamp',time.time())]);session.send('Page.screencastFrameAck',{'sessionId':e['sessionId']})
  session.on('Page.screencastFrame',frame);session.send('Page.startScreencast',{'format':'jpeg','quality':80,'maxWidth':1280,'maxHeight':720,'everyNthFrame':1})
  def cap(n):
   (out/(n+'.png')).write_bytes(base64.b64decode(session.send('Page.captureScreenshot',{'format':'png','fromSurface':True})['data']))
   d=canvas.evaluate('(e)=>({...e.dataset})');r['captures'].append({'name':n,'native':d.get('fastBuiltinReadyCount'),'selectedFitId':d.get('selectionFitFixtureId'),'selectedSafe':d.get('selectionFitContainsBounds'),'cameraReason':d.get('cameraFrameReason'),'quality':d.get('renderedQualityKey')})
  page.get_by_role('button',name='アイソメ表示',exact=True).click();page.wait_for_timeout(500);cap('iso-cutaway')
  focus=page.get_by_role('button',name='選択什器にフォーカス',exact=True);focus.click(timeout=12000);page.wait_for_timeout(500);cap('panel-close')
  page.get_by_role('button',name='正面表示',exact=True).click();page.wait_for_timeout(500);cap('front-ceiling')
  if expected=='1':
   focus.click();page.wait_for_timeout(350);rect=canvas.bounding_box()
   page.mouse.move(rect['x']+rect['width']/2,rect['y']+rect['height']/2);page.mouse.down(button='right');page.mouse.move(rect['x']+rect['width']/2,rect['y']+rect['height']/2-115,steps=4);page.mouse.up(button='right');page.wait_for_timeout(650);cap('front-under-panel')
   page.get_by_role('button',name='ウォークスルー表示',exact=True).click();page.wait_for_timeout(500);cap('walk-room')
  session.send('Page.stopScreencast')
  page.get_by_role('tab',name='出力').click()
  with page.expect_download(timeout=70000) as dl:page.get_by_role('button',name='GLB 3Dモデル',exact=False).click(timeout=15000)
  dl.value.save_as(str(out/'export.glb'));raw=(out/'export.glb').read_bytes();n=struct.unpack_from('<I',raw,12)[0];j=json.loads(raw[20:20+n]);nodes=[node for node in j['nodes'] if node.get('extras',{}).get('importedAssetVerifiedPresetId')]
  panel=next(node for node in nodes if node['extras']['importedAssetVerifiedPresetId']=='mitsubishi-pl-zrp80ea-plp-p160ewf-panel')
  r['export']={'bytes':len(raw),'sha256':hashlib.sha256(raw).hexdigest(),'nativeCount':len(nodes),'panel':panel['extras'],'panelRootMatrix':panel.get('matrix'),'allNear':all(node['extras']['importedAssetVerifiedLod']=='near' for node in nodes)}
  r['pass']=r['native']==expected and len(nodes)==int(expected) and panel['extras']['importedAssetUniformScaleMicrounits']==1000000 and panel['extras']['importedAssetCeilingPanelHostVerified']==True
 except Exception as e:r['errors'].append(str(e))
 finally:b.close();srv.shutdown()
if len(frames)>=2:
 ds=[max(.04,min(2,frames[i+1][1]-t)) if i+1<len(frames) else 1 for i,(f,t) in enumerate(frames)];lines=[]
 for (f,t),dt in zip(frames,ds):lines.extend(["file '"+f+"'",'duration '+str(dt)])
 lines.append("file '"+frames[-1][0]+"'");(out/'concat.txt').write_text('\n'.join(lines)+'\n');r['frameDurationsSeconds']=ds
 subprocess.run(['ffmpeg','-y','-f','concat','-safe','0','-i',str(out/'concat.txt'),'-r','20','-vf','format=yuv420p','-c:v','libx264','-crf','24','-movflags','+faststart',str(out/'actual.mp4')],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
r['frames']=len(frames);(out/'receipt.json').write_text(json.dumps(r,ensure_ascii=False,indent=2));print(json.dumps(r,ensure_ascii=False)[:4000])
