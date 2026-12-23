import argparse, base64, hashlib, json, threading, http.server, socketserver, os, time, subprocess
from pathlib import Path
from playwright.sync_api import sync_playwright
p=argparse.ArgumentParser();p.add_argument('--dist',type=Path,required=True);p.add_argument('--out',type=Path,required=True);p.add_argument('--chromium',required=True);a=p.parse_args()
out=a.out.resolve();out.mkdir(parents=True,exist_ok=True);os.chdir(a.dist)
srv=socketserver.TCPServer(('127.0.0.1',0),http.server.SimpleHTTPRequestHandler);threading.Thread(target=srv.serve_forever,daemon=True).start()
r={'distSha256':hashlib.sha256(Path('index.html').read_bytes()).hexdigest(),'environment':'VM Chromium SwiftShader; no native GPU claim','captures':[],'polls':[],'errors':[]};frames=[]
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=a.chromium,args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader'],headless=True)
 c=b.new_context(viewport={'width':1280,'height':720},device_scale_factor=1);page=c.new_page()
 page.on('pageerror',lambda e:r['errors'].append(str(e)))
 try:
  page.goto('http://127.0.0.1:'+str(srv.server_address[1]),wait_until='domcontentloaded')
  page.locator('button[data-group-value="three"]').click(timeout=20000)
  canvas=page.locator('canvas[aria-label="店舗3Dプレビュー"]');canvas.wait_for(timeout=30000)
  def state():
   return page.evaluate("""() => {const c=document.querySelector('canvas[aria-label="店舗3Dプレビュー"]'),p=document.querySelector('.three-panel');return {panel:p?.dataset.qualityState,feedback:p?.querySelector('[data-quality-switch-feedback]')?.innerText||null,notice:p?.querySelector('[data-quality-fallback-notice]')?.innerText||null,retained:p?.querySelector('[data-quality-retained-notice]')?.innerText||null,requested:c?.dataset.requestedQualityKey,rendered:c?.dataset.renderedQualityKey,fallback:c?.dataset.qualityFallback,frameSafe:c?.dataset.cameraFrameSafe,drawCalls:c?.dataset.drawCalls,triangles:c?.dataset.renderedTriangles,programValidation:c?.dataset.candidateProgramValidation,firstRenderMs:c?.dataset.candidateFirstLiveRenderMs,buildStage:c?.dataset.qualityBuildStage}}""")
  session=c.new_cdp_session(page)
  def frame(e):
   f=out/f'frame-{len(frames):05d}.jpg';f.write_bytes(base64.b64decode(e['data']));frames.append([str(f),e['metadata'].get('timestamp',time.time())])
   try:session.send('Page.screencastFrameAck',{'sessionId':e['sessionId']})
   except:pass
  session.on('Page.screencastFrame',frame)
  session.send('Page.startScreencast',{'format':'jpeg','quality':80,'maxWidth':1280,'maxHeight':720,'everyNthFrame':1})
  page.wait_for_timeout(1200);page.screenshot(path=str(out/'editing.png'),timeout=15000);r['captures'].append({'name':'editing',**state()})
  t=time.monotonic();page.locator('button[data-group-value="viewing"]').click(timeout=15000)
  for _ in range(32):
   page.wait_for_timeout(1000)
   now=state();now['elapsedMs']=round(1000*(time.monotonic()-t));r['polls'].append(now)
   (out/'receipt.json').write_text(json.dumps(r,ensure_ascii=False,indent=2))
   if now['panel']=='retained':break
   if now['rendered']==now['requested'] and now['requested'] and now['requested'].startswith('viewing:') and now['panel']=='ready' and not now['feedback']:break
  for n,label in [('ghost','他の階をゴースト表示'),('active','アクティブ階のみ表示'),('all','全階を通常表示')]:
   if n!='ghost':page.get_by_role('button',name=label,exact=True).click(timeout=10000);page.wait_for_timeout(1600)
   page.screenshot(path=str(out/(n+'.png')),timeout=15000);r['captures'].append({'name':n,**state()})
  session.send('Page.stopScreencast')
 except Exception as e:r['errors'].append(str(e))
 finally:b.close();srv.shutdown()
if len(frames)>=2:
 lines=[]
 for i,(f,t) in enumerate(frames):
  lines.extend(["file '"+f+"'",'duration '+str(max(.04,min(2,frames[i+1][1]-t)) if i+1<len(frames) else 1)])
 lines.append("file '"+frames[-1][0]+"'")
 (out/'concat.txt').write_text('\n'.join(lines)+'\n')
 subprocess.run(['ffmpeg','-y','-f','concat','-safe','0','-i',str(out/'concat.txt'),'-r','20','-vf','scale=1280:720:force_original_aspect_ratio=decrease,pad=1280:720:(ow-iw)/2:(oh-ih)/2,format=yuv420p','-c:v','libx264','-crf','24','-movflags','+faststart',str(out/'actual-visual.mp4')],check=True,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
r['frames']=len(frames);(out/'receipt.json').write_text(json.dumps(r,ensure_ascii=False,indent=2));print(json.dumps(r,ensure_ascii=False)[:10000])
