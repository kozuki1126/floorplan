import argparse,base64,hashlib,json,threading,http.server,socketserver,os,time,subprocess
from pathlib import Path
from playwright.sync_api import sync_playwright
p=argparse.ArgumentParser();p.add_argument('--dist',type=Path,required=True);p.add_argument('--out',type=Path,required=True);p.add_argument('--scene',type=Path,required=True);a=p.parse_args()
out=a.out.resolve();out.mkdir(parents=True,exist_ok=True);scene=a.scene.resolve();os.chdir(a.dist)
srv=socketserver.TCPServer(('127.0.0.1',0),http.server.SimpleHTTPRequestHandler);threading.Thread(target=srv.serve_forever,daemon=True).start()
r={'distSha256':hashlib.sha256(Path('index.html').read_bytes()).hexdigest(),'sceneSha256':hashlib.sha256(scene.read_bytes()).hexdigest(),'environment':'actual app via local VM SwiftShader, synthetic occlusion fixture test; not installation','captures':[],'errors':[]};frames=[]
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader'],headless=True)
 c=b.new_context(viewport={'width':1280,'height':720},device_scale_factor=1,accept_downloads=True);page=c.new_page();page.on('pageerror',lambda e:r['errors'].append(str(e)))
 try:
  page.goto('http://127.0.0.1:'+str(srv.server_address[1]),wait_until='domcontentloaded')
  page.get_by_role('tab',name='出力').click();page.locator('input[type=file][accept*="json"]').set_input_files(str(scene));page.get_by_role('button',name='読み込んで置き換える',exact=True).click(timeout=15000);page.wait_for_timeout(1000)
  page.locator('button[data-group-value="three"]').click(timeout=15000);canvas=page.locator('canvas[aria-label="店舗3Dプレビュー"]');canvas.wait_for(timeout=15000)
  session=c.new_cdp_session(page)
  def frame(e):
   f=out/f'frame-{len(frames):05d}.jpg';f.write_bytes(base64.b64decode(e['data']));frames.append([str(f),e['metadata'].get('timestamp',time.time())])
   try:session.send('Page.screencastFrameAck',{'sessionId':e['sessionId']})
   except:pass
  session.on('Page.screencastFrame',frame);session.send('Page.startScreencast',{'format':'jpeg','quality':80,'maxWidth':1280,'maxHeight':720,'everyNthFrame':1})
  def state():return page.evaluate("""()=>{const c=document.querySelector('canvas[aria-label="店舗3Dプレビュー"]'),p=document.querySelector('.three-panel');return {panel:p?.dataset.qualityState,feedback:p?.querySelector('[data-quality-switch-feedback]')?.innerText||null,notice:p?.querySelector('[data-quality-fallback-notice]')?.innerText||null,canvasData:Object.fromEntries(Object.entries({...c?.dataset}).filter(([k])=>k.startsWith('fastBuiltin')||['renderedQualityKey','requestedQualityKey','drawCalls','renderedTriangles','cameraFrameSafe','webglRendererClass','qualityFallback'].includes(k)))}}""")
  def cap(n):data=session.send('Page.captureScreenshot',{'format':'png','captureBeyondViewport':False,'fromSurface':True});(out/(n+'.png')).write_bytes(base64.b64decode(data['data']));r['captures'].append({'name':n,**state()})
  page.wait_for_timeout(1000);page.get_by_role('button',name='正面表示',exact=True).click();page.wait_for_timeout(800)
  page.locator('button[data-group-value="viewing"]').click(timeout=15000)
  for _ in range(20):
   page.wait_for_timeout(400);now=state()
   if now['panel']=='ready' and now['canvasData'].get('renderedQualityKey','').startswith('viewing:') and not now['feedback']:
    page.wait_for_timeout(1800);break
  if state()['panel']=='retained':
   page.locator('button[data-group-value="editing"]').click(timeout=10000);page.wait_for_timeout(800)
   page.locator('button[data-group-value="viewing"]').click(timeout=10000)
   for _ in range(30):
    page.wait_for_timeout(500)
    if state()['panel']=='ready':page.wait_for_timeout(1400);break
  # Camera fit only based on identical floor shell; keep default before comparison, zoom at center for review.
  cap('front')
  bounds=canvas.bounding_box();page.mouse.move(bounds['x']+bounds['width']/2,bounds['y']+bounds['height']/2);page.mouse.wheel(0,-360);page.wait_for_timeout(1200);cap('front-close')
  page.get_by_role('button',name='アイソメ表示',exact=True).click();page.wait_for_timeout(1400);cap('iso')
  page.get_by_role('button',name='正面表示',exact=True).click();page.wait_for_timeout(800)
  page.locator('button[data-group-value="editing"]').click(timeout=10000);page.wait_for_timeout(1800);cap('editing')
  session.send('Page.stopScreencast')
 except Exception as e:r['errors'].append(str(e))
 finally:b.close();srv.shutdown()
if len(frames)>=2:
 lines=[]
 for i,(f,t) in enumerate(frames):lines.extend(["file '"+f+"'",'duration '+str(max(.04,min(2,frames[i+1][1]-t)) if i+1<len(frames) else 1)])
 lines.append("file '"+frames[-1][0]+"'");(out/'concat.txt').write_text('\n'.join(lines)+'\n')
 subprocess.run(['ffmpeg','-y','-f','concat','-safe','0','-i',str(out/'concat.txt'),'-r','20','-vf','scale=1280:720:force_original_aspect_ratio=decrease,pad=1280:720:(ow-iw)/2:(oh-ih)/2,format=yuv420p','-c:v','libx264','-crf','24','-movflags','+faststart',str(out/'actual-glass.mp4')],check=True,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
r['frames']=len(frames);(out/'receipt.json').write_text(json.dumps(r,ensure_ascii=False,indent=2));print(json.dumps(r,ensure_ascii=False)[:8000])
