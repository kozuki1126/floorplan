import argparse,base64,hashlib,json,threading,http.server,socketserver,os,time,subprocess,re,struct
from pathlib import Path
from playwright.sync_api import sync_playwright
p=argparse.ArgumentParser();p.add_argument('--dist',type=Path,required=True);p.add_argument('--out',type=Path,required=True);p.add_argument('--chromium',required=True);p.add_argument('--asset',type=Path,required=True);a=p.parse_args()
out=a.out.resolve();out.mkdir(parents=True,exist_ok=True);asset=a.asset.resolve();os.chdir(a.dist)
srv=socketserver.TCPServer(('127.0.0.1',0),http.server.SimpleHTTPRequestHandler);threading.Thread(target=srv.serve_forever,daemon=True).start()
frames=[];errors=[];result={'distSha256':hashlib.sha256(Path('index.html').read_bytes()).hexdigest(),'assetSha256':hashlib.sha256(asset.read_bytes()).hexdigest(),'environment':'VM Chromium SwiftShader, actual UI and GLB export; no native GPU quality claim'}
def read_glb(f):
 b=f.read_bytes();magic,version,size=struct.unpack_from('<4sII',b);assert (magic,version,size)==(b'glTF',2,len(b))
 n,typ=struct.unpack_from('<I4s',b,12);assert typ==b'JSON'
 return json.loads(b[20:20+n])
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=a.chromium,args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader'],headless=True)
 c=b.new_context(viewport={'width':1280,'height':720},device_scale_factor=1,accept_downloads=True);page=c.new_page()
 page.on('pageerror',lambda e:errors.append(str(e)))
 try:
  page.goto('http://127.0.0.1:'+str(srv.server_address[1]),wait_until='domcontentloaded')
  page.locator('button[data-group-value="three"]').wait_for(timeout=20000)
  session=c.new_cdp_session(page)
  def frame(e):
   f=out/f'frame-{len(frames):05d}.jpg';f.write_bytes(base64.b64decode(e['data']));frames.append([str(f),e['metadata'].get('timestamp',time.time())]);session.send('Page.screencastFrameAck',{'sessionId':e['sessionId']})
  session.on('Page.screencastFrame',frame)
  session.send('Page.startScreencast',{'format':'jpeg','quality':80,'maxWidth':1280,'maxHeight':720,'everyNthFrame':1})
  # First attempt to attach the known bytes to a different-sized existing fixture.
  page.mouse.click(492,328)
  page.wait_for_timeout(350)
  page.get_by_role('tab',name='表示').click()
  page.locator('input[accept=".glb,model/gltf-binary"]').set_input_files(str(asset))
  status=page.locator('#asset-import-status');status.wait_for(timeout=20000)
  for _ in range(30):
   page.wait_for_timeout(400)
   cls=status.get_attribute('class') or ''
   if 'success' in cls or 'error' in cls:break
  result['mismatchStatus']=status.inner_text()
  result['mismatchRejected']='一致しません' in result['mismatchStatus']
  status.scroll_into_view_if_needed();page.screenshot(path=str(out/'mismatch.png'))
  if not result['mismatchRejected']: raise RuntimeError('expected mismatch refusal')
  page.get_by_role('tab',name='編集').click()
  page.mouse.click(720,400);page.wait_for_timeout(400)
  result['unselectedBeforeImport']='操作ガイド' in page.locator('body').inner_text()
  page.get_by_role('tab',name='表示').click()
  page.locator('input[accept=".glb,model/gltf-binary"]').set_input_files(str(asset))
  status=page.locator('#asset-import-status');status.wait_for(timeout=30000)
  for i in range(30):
   page.wait_for_timeout(500)
   cls=status.get_attribute('class') or ''
   if 'success' in cls or 'error' in cls:break
  result['assetImportStatus']=status.inner_text();status.scroll_into_view_if_needed()
  page.screenshot(path=str(out/'import.png'))
  page.get_by_role('tab',name='出力').click()
  with page.expect_download(timeout=20000) as d:page.get_by_role('button',name=re.compile('^JSON プロジェクト保存')).click()
  d.value.save_as(str(out/'authored.json'))
  doc=json.loads((out/'authored.json').read_text());doc=doc.get('document',doc)
  matches=[f for f in doc.get('fixtures',[]) if f.get('assetPresetId')=='hoshizaki-hr75bt3']
  result['authoredFixtures']=matches
  result['nativeAuthoredPass']=len(matches)==1 and all(abs(matches[0][k]-v)<1e-9 for k,v in [('width',.75),('depth',.65),('height',1.91)])
  result['assetCount']=len(doc.get('assets',[]))
  with page.expect_download(timeout=90000) as d:
   page.get_by_role('button',name=re.compile('^GLB 3Dモデル')).click(timeout=15000)
  d.value.save_as(str(out/'export.glb'))
  gltf=read_glb(out/'export.glb');nodes=[n for n in gltf.get('nodes',[]) if n.get('extras',{}).get('importedAssetScalePolicy')]
  result['nativeNodes']=[{'name':n.get('name'),'extras':n.get('extras',{})} for n in nodes]
  result['nativePass']=any(n['extras'].get('importedAssetVerifiedPresetId')=='hoshizaki-hr75bt3' and n['extras'].get('importedAssetUniformScaleMicrounits')==1000000 and n['extras'].get('importedAssetFittedSizeMm')=={'width':750,'height':1910,'depth':650} for n in result['nativeNodes'])
  result['exportBytes']=(out/'export.glb').stat().st_size
  page.wait_for_timeout(600);page.screenshot(path=str(out/'export.png'));session.send('Page.stopScreencast')
 except Exception as e:
  errors.append(str(e))
  try:page.screenshot(path=str(out/'failure.png'),timeout=5000)
  except Exception:pass
 finally: b.close();srv.shutdown()
if len(frames)>=2:
 lines=[]
 for i,(f,t) in enumerate(frames): lines.extend(["file '"+f+"'",'duration '+str(max(.04,min(2,frames[i+1][1]-t)) if i+1<len(frames) else 1)])
 lines.append("file '"+frames[-1][0]+"'")
 (out/'concat.txt').write_text('\n'.join(lines)+'\n')
 subprocess.run(['ffmpeg','-y','-f','concat','-safe','0','-i',str(out/'concat.txt'),'-r','20','-vf','scale=1280:720:force_original_aspect_ratio=decrease,pad=1280:720:(ow-iw)/2:(oh-ih)/2,format=yuv420p','-c:v','libx264','-crf','24','-movflags','+faststart',str(out/'native-import-actual.mp4')],check=True,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
result['recordedFrames']=len(frames);result['errors']=errors
(out/'receipt.json').write_text(json.dumps(result,ensure_ascii=False,indent=2));print(json.dumps(result,ensure_ascii=False)[:13000])
