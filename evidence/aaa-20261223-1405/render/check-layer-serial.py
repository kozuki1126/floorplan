import argparse,base64,hashlib,json,threading,http.server,socketserver,os,time,subprocess
from pathlib import Path
from playwright.sync_api import sync_playwright
p=argparse.ArgumentParser();p.add_argument('--dist',type=Path,required=True);p.add_argument('--out',type=Path,required=True);p.add_argument('--scene',type=Path,required=True);p.add_argument('--chromium',required=True);a=p.parse_args()
out=a.out.resolve();out.mkdir(parents=True,exist_ok=True);scene=a.scene.resolve();os.chdir(a.dist)
srv=socketserver.TCPServer(('127.0.0.1',0),http.server.SimpleHTTPRequestHandler);threading.Thread(target=srv.serve_forever,daemon=True).start()
r={'distSha256':hashlib.sha256(Path('index.html').read_bytes()).hexdigest(),'sceneSha256':hashlib.sha256(scene.read_bytes()).hexdigest(),'environment':'VM Chromium SwiftShader; actual JSON import and layer toggle','captures':[],'errors':[]};frames=[]
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=a.chromium,args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader'],headless=True)
 c=b.new_context(viewport={'width':1280,'height':720},device_scale_factor=1,accept_downloads=True);page=c.new_page();page.on('pageerror',lambda e:r['errors'].append(str(e)))
 try:
  page.goto('http://127.0.0.1:'+str(srv.server_address[1]),wait_until='domcontentloaded');page.get_by_role('tab',name='出力').click(timeout=20000)
  page.locator('input[type=file][accept*="json"]').set_input_files(str(scene));page.get_by_role('button',name='読み込んで置き換える',exact=True).click(timeout=10000);page.wait_for_timeout(1000)
  page.locator('button[data-group-value="three"]').click(timeout=20000);page.locator('canvas[aria-label="店舗3Dプレビュー"]').wait_for(timeout=20000)
  session=c.new_cdp_session(page)
  def frame(e):
   f=out/f'frame-{len(frames):05d}.jpg';f.write_bytes(base64.b64decode(e['data']));frames.append([str(f),e['metadata'].get('timestamp',time.time())])
   try:session.send('Page.screencastFrameAck',{'sessionId':e['sessionId']})
   except:pass
  session.on('Page.screencastFrame',frame);session.send('Page.startScreencast',{'format':'jpeg','quality':80,'maxWidth':1280,'maxHeight':720,'everyNthFrame':1})
  def state():return page.evaluate("""() => {const c=document.querySelector('canvas[aria-label="店舗3Dプレビュー"]'),p=document.querySelector('.three-panel');return {panel:p?.dataset.qualityState,feedback:p?.querySelector('[data-quality-switch-feedback]')?.innerText||null,notice:p?.querySelector('[data-quality-fallback-notice]')?.innerText||null,canvasData:Object.fromEntries(Object.entries({...c?.dataset}).filter(([k])=>k.startsWith('fastBuiltin')||['renderedQualityKey','requestedQualityKey','drawCalls','renderedTriangles','visibleRenderableProfile','visibleTriangleProfile','cameraFrameSafe','webglRendererClass','qualityFallback'].includes(k)))}}""")
  def cap(n):
   data=session.send('Page.captureScreenshot',{'format':'png','captureBeyondViewport':False,'fromSurface':True});(out/(n+'.png')).write_bytes(base64.b64decode(data['data']));r['captures'].append({'name':n,**state()})
  page.wait_for_timeout(1000);page.get_by_role('button',name='正面表示',exact=True).click(timeout=15000);page.wait_for_timeout(1000)
  page.locator('button[data-group-value="viewing"]').click(timeout=15000)
  def ready():
   for _ in range(20):
    page.wait_for_timeout(700);a=state();d=a['canvasData']
    if a['panel']=='retained' and _>6:return
    if a['panel']=='ready' and d.get('renderedQualityKey','').startswith('viewing:') and not a['feedback']:page.wait_for_timeout(2000);return
  ready()
  page.get_by_role('tab',name='表示').click();wall=page.get_by_label('壁',exact=True);wall.scroll_into_view_if_needed(timeout=10000);r['initialWall']=wall.is_checked();r['initialZone']=page.get_by_label('空間・ゾーン',exact=True).is_checked()
  cap('wall-on')
  wall.uncheck(timeout=10000);ready();page.wait_for_timeout(1500);page.get_by_label('扉・窓・開口',exact=True).uncheck(timeout=10000);ready()
  r['wallOff']=not wall.is_checked();r['zoneStillOn']=page.get_by_label('空間・ゾーン',exact=True).is_checked();cap('wall-off')
  page.get_by_role('button',name='アイソメ表示',exact=True).click(timeout=10000);page.wait_for_timeout(1000);cap('wall-off-iso')
  page.get_by_role('button',name='正面表示',exact=True).click(timeout=10000);page.wait_for_timeout(800)
  wall.check(timeout=10000);ready();page.wait_for_timeout(1500);page.get_by_label('扉・窓・開口',exact=True).check(timeout=10000);ready();cap('wall-restored')
  session.send('Page.stopScreencast')
 except Exception as e:r['errors'].append(str(e));print(str(e),flush=True)
 finally:b.close();srv.shutdown()
if len(frames)>=2:
 lines=[]
 for i,(f,t) in enumerate(frames):lines.extend(["file '"+f+"'",'duration '+str(max(.04,min(2,frames[i+1][1]-t)) if i+1<len(frames) else 1)])
 lines.append("file '"+frames[-1][0]+"'");(out/'concat.txt').write_text('\n'.join(lines)+'\n')
 subprocess.run(['ffmpeg','-y','-f','concat','-safe','0','-i',str(out/'concat.txt'),'-r','20','-vf','scale=1280:720:force_original_aspect_ratio=decrease,pad=1280:720:(ow-iw)/2:(oh-ih)/2,format=yuv420p','-c:v','libx264','-crf','24','-movflags','+faststart',str(out/'layer-actual.mp4')],check=True,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
r['frames']=len(frames);(out/'receipt.json').write_text(json.dumps(r,ensure_ascii=False,indent=2));print(json.dumps(r,ensure_ascii=False)[:5000])
