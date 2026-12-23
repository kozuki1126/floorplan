import argparse,base64,hashlib,json,threading,http.server,socketserver,os,time,subprocess
from pathlib import Path
from playwright.sync_api import sync_playwright
p=argparse.ArgumentParser();p.add_argument('--dist',type=Path,required=True);p.add_argument('--out',type=Path,required=True);p.add_argument('--scene',type=Path,required=True);p.add_argument('--chromium',required=True);a=p.parse_args()
out=a.out.resolve();out.mkdir(parents=True,exist_ok=True);scene=a.scene.resolve();os.chdir(a.dist)
srv=socketserver.TCPServer(('127.0.0.1',0),http.server.SimpleHTTPRequestHandler);threading.Thread(target=srv.serve_forever,daemon=True).start()
r={'distSha256':hashlib.sha256(Path('index.html').read_bytes()).hexdigest(),'sceneSha256':hashlib.sha256(scene.read_bytes()).hexdigest(),'environment':'VM Chromium SwiftShader; synthetic QA layout via actual JSON import','captures':[],'polls':[],'errors':[]};frames=[]
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=a.chromium,args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader'],headless=True)
 c=b.new_context(viewport={'width':1280,'height':720},device_scale_factor=1,accept_downloads=True);page=c.new_page()
 page.on('pageerror',lambda e:r['errors'].append(str(e)))
 try:
  page.goto('http://127.0.0.1:'+str(srv.server_address[1]),wait_until='domcontentloaded')
  page.get_by_role('tab',name='出力').click(timeout=20000)
  page.locator('input[type=file][accept*="json"]').set_input_files(str(scene))
  page.wait_for_timeout(1000)
  if page.get_by_role('dialog').count():
   r['dialog']=page.get_by_role('dialog').inner_text()
   print(r['dialog'],flush=True)
   for btn in page.get_by_role('dialog').get_by_role('button').all(): print('BUTTON',btn.inner_text(),flush=True)
   btn=page.get_by_role('dialog').get_by_role('button',name='読み込んで置き換える',exact=True)
   if btn.count():btn.click()
  page.wait_for_timeout(1200)
  # Export back through app, confirms imported document independently.
  with page.expect_download(timeout=20000) as d:page.get_by_role('button',name='JSON プロジェクト保存',exact=False).click(timeout=15000)
  d.value.save_as(str(out/'roundtrip.json'));doc=json.loads((out/'roundtrip.json').read_text());r['imported']={'name':doc['project']['name'],'fixtures':[(x['name'],x.get('assetPresetId'),x['x'],x['y'],x['rotation']) for x in doc['fixtures']]}
  assert doc['project']['name']=='カフェ厨房・客席 UI検証プラン',r['imported']
  page.locator('button[data-group-value="three"]').click(timeout=20000)
  canvas=page.locator('canvas[aria-label="店舗3Dプレビュー"]');canvas.wait_for(timeout=20000)
  def state():return page.evaluate("""() => {const c=document.querySelector('canvas[aria-label="店舗3Dプレビュー"]'),p=document.querySelector('.three-panel');return {panel:p?.dataset.qualityState,feedback:p?.querySelector('[data-quality-switch-feedback]')?.innerText||null,notice:p?.querySelector('[data-quality-fallback-notice]')?.innerText||null,retained:p?.querySelector('[data-quality-retained-notice]')?.innerText||null,canvasData:{...c?.dataset},rect:c?.getBoundingClientRect().toJSON()}}""")
  session=c.new_cdp_session(page)
  def frame(e):
   f=out/f'frame-{len(frames):05d}.jpg';f.write_bytes(base64.b64decode(e['data']));frames.append([str(f),e['metadata'].get('timestamp',time.time())])
   try:session.send('Page.screencastFrameAck',{'sessionId':e['sessionId']})
   except:pass
  session.on('Page.screencastFrame',frame);session.send('Page.startScreencast',{'format':'jpeg','quality':80,'maxWidth':1280,'maxHeight':720,'everyNthFrame':1})
  page.wait_for_timeout(1000);page.get_by_role('button',name='正面表示',exact=True).click(timeout=15000);page.wait_for_timeout(1000);r['captures'].append({'name':'editing',**state()})
  def cap(n):
   data=session.send('Page.captureScreenshot',{'format':'png','captureBeyondViewport':False,'fromSurface':True});(out/(n+'.png')).write_bytes(base64.b64decode(data['data']))
  cap('editing')
  page.locator('button[data-group-value="viewing"]').click(timeout=15000)
  for _ in range(20):
   page.wait_for_timeout(1000);now=state();r['polls'].append(now)
   data=now['canvasData'];(out/'receipt.json').write_text(json.dumps(r,ensure_ascii=False,indent=2))
   if now['panel']=='retained':break
   if data.get('renderedQualityKey','').startswith('viewing:') and now['panel']=='ready' and not now['feedback']:
    page.wait_for_timeout(3500);break
  cap('viewing');r['captures'].append({'name':'viewing',**state()})
  page.get_by_role('button',name='上面表示',exact=True).click(timeout=10000);page.wait_for_timeout(1200);cap('viewing-top');r['captures'].append({'name':'viewing-top',**state()})
  page.get_by_role('button',name='アイソメ表示',exact=True).click(timeout=10000);page.wait_for_timeout(1200);cap('viewing-iso');r['captures'].append({'name':'viewing-iso',**state()})
  page.get_by_role('button',name='正面壁のみ一時非表示',exact=True).click();page.wait_for_timeout(800);cap('cutaway-front');r['captures'].append({'name':'cutaway-front',**state()})
  page.mouse.move(475,190);page.mouse.wheel(0,-1000);page.wait_for_timeout(1200);cap('viewing-close');r['captures'].append({'name':'viewing-close',**state()})
  page.get_by_role('button',name='正面表示',exact=True).click(timeout=10000);page.wait_for_timeout(1200)
  page.locator('button[data-group-value="editing"]').click(timeout=10000)
  page.wait_for_timeout(1800);cap('back-editing');r['captures'].append({'name':'back-editing',**state()})
  session.send('Page.stopScreencast')
 except Exception as e:
  r['errors'].append(str(e));print(str(e),flush=True)
  try:page.screenshot(path=str(out/'failure.png'),timeout=5000)
  except:pass
 finally:b.close();srv.shutdown()
if len(frames)>=2:
 lines=[]
 for i,(f,t) in enumerate(frames):
  lines.extend(["file '"+f+"'",'duration '+str(max(.04,min(2,frames[i+1][1]-t)) if i+1<len(frames) else 1)])
 lines.append("file '"+frames[-1][0]+"'");(out/'concat.txt').write_text('\n'.join(lines)+'\n')
 subprocess.run(['ffmpeg','-y','-f','concat','-safe','0','-i',str(out/'concat.txt'),'-r','20','-vf','scale=1280:720:force_original_aspect_ratio=decrease,pad=1280:720:(ow-iw)/2:(oh-ih)/2,format=yuv420p','-c:v','libx264','-crf','24','-movflags','+faststart',str(out/'kitchen-actual.mp4')],check=True,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
r['frames']=len(frames);(out/'receipt.json').write_text(json.dumps(r,ensure_ascii=False,indent=2));print(json.dumps({k:v for k,v in r.items() if k!='polls'},ensure_ascii=False)[:6500])
