from playwright.sync_api import sync_playwright
from pathlib import Path
import json,os,threading,http.server,socketserver,hashlib,base64,subprocess,re,time
out=Path('/tmp/floorplan-20261223/1720/wall-coalesce');scene=out/'scene.json';os.chdir('/tmp/floorplan-20261223/repo/dist')
srv=socketserver.TCPServer(('127.0.0.1',0),http.server.SimpleHTTPRequestHandler);threading.Thread(target=srv.serve_forever,daemon=True).start()
r={'distSha256':hashlib.sha256(Path('index.html').read_bytes()).hexdigest(),'sceneSha256':hashlib.sha256(scene.read_bytes()).hexdigest(),'errors':[]};frames=[]
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader'],headless=True);c=b.new_context(viewport={'width':1280,'height':720},accept_downloads=True);page=c.new_page();page.on('pageerror',lambda e:r['errors'].append(str(e)))
 try:
  page.goto('http://127.0.0.1:'+str(srv.server_address[1]));page.get_by_role('tab',name='出力').click();page.locator('input[type=file][accept*="json"]').set_input_files(str(scene));page.get_by_role('button',name='読み込んで置き換える',exact=True).click(timeout=12000);page.wait_for_timeout(700)
  page.locator('button[data-group-value="three"]').click(timeout=15000);page.locator('button[data-group-value="viewing"]').click(timeout=15000);canvas=page.locator('canvas[aria-label="店舗3Dプレビュー"]')
  for i in range(45):
   page.wait_for_timeout(600);d=canvas.evaluate('(e)=>({...e.dataset})')
   if d.get('fastBuiltinReadyCount')=='12':break
  r['beforeNative']=d.get('fastBuiltinReadyCount');r['beforeQuality']=d.get('renderedQualityKey');r['beforeRendererClass']=d.get('webglRendererClass');r['beforeCanvas']=d
  page.get_by_role('button',name='アイソメ表示',exact=True).click();page.wait_for_timeout(700);session=c.new_cdp_session(page)
  def frame(e):
   f=out/f'frame-{len(frames):05d}.jpg';f.write_bytes(base64.b64decode(e['data']));frames.append([str(f),e['metadata'].get('timestamp',time.time())]);session.send('Page.screencastFrameAck',{'sessionId':e['sessionId']})
  session.on('Page.screencastFrame',frame);session.send('Page.startScreencast',{'format':'jpeg','quality':82,'maxWidth':1280,'maxHeight':720,'everyNthFrame':1})
  def cap(n):(out/(n+'.png')).write_bytes(base64.b64decode(session.send('Page.captureScreenshot',{'format':'png','fromSurface':True})['data']))
  def doc(n):
   page.get_by_role('tab',name='出力').click()
   with page.expect_download(timeout=20000) as dl:page.get_by_role('button',name=re.compile('^JSON プロジェクト保存')).click(timeout=15000)
   dl.value.save_as(str(out/(n+'.json')));j=json.loads((out/(n+'.json')).read_text());return {k:j[k] for k in ['project','fixtures','walls','openings','viewSettings']}
  def glb(n):
   with page.expect_download(timeout=65000) as dl:page.get_by_role('button',name='GLB 3Dモデル',exact=False).click(timeout=15000)
   dl.value.save_as(str(out/(n+'.glb')))
   return hashlib.sha256((out/(n+'.glb')).read_bytes()).hexdigest()
  r['before']={};btn=page.get_by_role('button',name='正面・右側壁のみ一時非表示',exact=True);r['toggleBefore']=btn.get_attribute('aria-pressed');cap('before')
  btn.click();page.wait_for_timeout(850);r['toggleOn']=btn.get_attribute('aria-pressed');cap('after');r['onCanvas']=canvas.evaluate('(e)=>({...e.dataset})')
  r['on']={};r['otherPressed']=[page.get_by_role('button',name=n,exact=True).get_attribute('aria-pressed') for n in ['正面壁のみ一時非表示','右側壁のみ一時非表示','左側壁のみ一時非表示']];btn.click();page.wait_for_timeout(850);r['toggleOff']=btn.get_attribute('aria-pressed');cap('restored');r['after']={};session.send('Page.stopScreencast')
  r['pass']=r['toggleBefore']=='false' and r['toggleOn']=='true' and r['toggleOff']=='false' and r['before']==r['on']==r['after'] and r['otherPressed']==['false','false','false'] and r['beforeQuality']=='viewing:fast:work' and r['beforeNative']=='12'
 except Exception as e:r['errors'].append(str(e))
 finally:b.close();srv.shutdown()
if len(frames)>=2:
 lines=[]
 for i,(f,t) in enumerate(frames):lines.extend(["file '"+f+"'",'duration '+str(max(.04,min(2,frames[i+1][1]-t)) if i+1<len(frames) else 1)])
 lines.append("file '"+frames[-1][0]+"'");(out/'concat.txt').write_text('\n'.join(lines)+'\n')
 subprocess.run(['ffmpeg','-y','-f','concat','-safe','0','-i',str(out/'concat.txt'),'-r','20','-vf','format=yuv420p','-c:v','libx264','-crf','24','-movflags','+faststart',str(out/'cutaway-actual.mp4')],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
r['frames']=len(frames);(out/'receipt.json').write_text(json.dumps(r,ensure_ascii=False,indent=2));print({k:v for k,v in r.items() if k not in ['before','on','after']})
