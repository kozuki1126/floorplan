import argparse,base64,hashlib,json,threading,http.server,socketserver,os,time,subprocess,re,struct
from pathlib import Path
from playwright.sync_api import sync_playwright
p=argparse.ArgumentParser();p.add_argument('--dist',type=Path,required=True);p.add_argument('--out',type=Path,required=True);p.add_argument('--chromium',required=True);p.add_argument('--file',action='store_true');a=p.parse_args()
out=a.out.resolve();out.mkdir(parents=True,exist_ok=True);dist=a.dist.resolve();os.chdir(dist)
srv=socketserver.TCPServer(('127.0.0.1',0),http.server.SimpleHTTPRequestHandler);threading.Thread(target=srv.serve_forever,daemon=True).start()
url=(dist/'index.html').as_uri() if a.file else 'http://127.0.0.1:'+str(srv.server_address[1])
frames=[];errors=[];r={'distSha256':hashlib.sha256(Path('index.html').read_bytes()).hexdigest(),'environment':'VM Chromium SwiftShader; actual offline-file or local web UI and GLB export','urlType':'file' if a.file else 'local-http'}
def read_glb(f):
 b=f.read_bytes();magic,version,size=struct.unpack_from('<4sII',b);assert (magic,version,size)==(b'glTF',2,len(b))
 n,typ=struct.unpack_from('<I4s',b,12);assert typ==b'JSON'
 return json.loads(b[20:20+n])
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=a.chromium,args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader'],headless=True)
 c=b.new_context(viewport={'width':1280,'height':720},device_scale_factor=1,accept_downloads=True,offline=a.file);page=c.new_page()
 page.on('pageerror',lambda e:errors.append(str(e)))
 try:
  page.goto(url,wait_until='domcontentloaded')
  page.locator('button[data-group-value="three"]').wait_for(timeout=20000)
  session=c.new_cdp_session(page)
  def frame(e):
   f=out/f'frame-{len(frames):05d}.jpg';f.write_bytes(base64.b64decode(e['data']));frames.append([str(f),e['metadata'].get('timestamp',time.time())])
   try:session.send('Page.screencastFrameAck',{'sessionId':e['sessionId']})
   except:pass
  session.on('Page.screencastFrame',frame);session.send('Page.startScreencast',{'format':'jpeg','quality':80,'maxWidth':1280,'maxHeight':720,'everyNthFrame':1})
  def draw(preset,query):
   page.get_by_role('tab',name='編集').click()
   search=page.get_by_role('searchbox',name='実寸プリセットを検索')
   if not search.is_visible():page.get_by_text('実寸プリセット',exact=True).click()
   search.fill(query);page.locator('button[data-asset-preset="'+preset+'"]').click(timeout=15000)
   if page.get_by_role('dialog').count():page.get_by_role('dialog').get_by_role('button',name='閉じる').click(timeout=6000)
   page.wait_for_timeout(500)
  def download_json(key):
   page.get_by_role('tab',name='出力').click()
   with page.expect_download(timeout=20000) as d:page.get_by_role('button',name=re.compile('^JSON プロジェクト保存')).click()
   d.value.save_as(str(out/(key+'.json')))
   doc=json.loads((out/(key+'.json')).read_text());return doc.get('document',doc)
  def summary(doc):
   fs=[f for f in doc['fixtures'] if f.get('assetPresetId')=='hoshizaki-hr75bt3'];ts=[t for t in doc['fixtureTypes'] if t['id'] in [f.get('fixtureTypeId') for f in fs]]
   return {'fridges':len(fs),'assetCount':len(doc['assets']),'assetIds':[a['id'] for a in doc['assets']], 'fridgeAssetIds':[t.get('assetModelId') for t in ts]}
  draw('tanico-tre-pr-150','TRE-PR-150')
  draw('tanico-tre-wt180nb','TRE-WT-180NB');draw('maruzen-m822e','M-822E')
  doc=download_json('authored');r['finalDocAssets']=doc['assets'];ids=['tanico-tre-pr-150','tanico-tre-wt180nb','maruzen-m822e'];f=[x for x in doc['fixtures'] if x.get('assetPresetId') in ids];r['fixtures']=f;r['fixtureTypes']=[t for t in doc['fixtureTypes'] if t['id'] in [x['fixtureTypeId'] for x in f]]
  st=next((x for x in f if x['assetPresetId']=='maruzen-m822e'),{});wt=next((x for x in f if x['assetPresetId']=='tanico-tre-wt180nb'),{})
  r['directAttachPass']=len(f)==3 and len(doc['assets'])==3 and st.get('supportFixtureId')==wt.get('id') and all(t.get('assetModelId') for t in r['fixtureTypes'])
  page.get_by_role('tab',name='表示').click();page.get_by_text('内蔵参照:',exact=False).last.scroll_into_view_if_needed();(out/'builtin-library.png').write_bytes(base64.b64decode(session.send('Page.captureScreenshot',{'format':'png','fromSurface':True})['data']))
  page.get_by_role('tab',name='出力').click()
  with page.expect_download(timeout=90000) as d:page.get_by_role('button',name=re.compile('^GLB 3Dモデル')).click(timeout=15000)
  d.value.save_as(str(out/'export.glb'))
  gltf=read_glb(out/'export.glb');nodes=[n for n in gltf.get('nodes',[]) if n.get('extras',{}).get('importedAssetScalePolicy')]
  r['nativeNodes']=[{'name':n.get('name'),'extras':n['extras']} for n in nodes]
  r['nativePass']=len(nodes)==3 and all(n['extras'].get('importedAssetUniformScaleMicrounits')==1000000 and n['extras'].get('importedAssetFrontCorrectionMilliDegrees')==180000 for n in nodes)
  r['exportBytes']=(out/'export.glb').stat().st_size
  page.wait_for_timeout(500);(out/'export.png').write_bytes(base64.b64decode(session.send('Page.captureScreenshot',{'format':'png','fromSurface':True})['data']));session.send('Page.stopScreencast')
 except Exception as e:
  errors.append(str(e))
  try:page.screenshot(path=str(out/'failure.png'),timeout=5000)
  except Exception:pass
 finally:b.close();srv.shutdown()
if len(frames)>=2:
 lines=[]
 for i,(f,t) in enumerate(frames):lines.extend(["file '"+f+"'",'duration '+str(max(.04,min(2,frames[i+1][1]-t)) if i+1<len(frames) else 1)])
 lines.append("file '"+frames[-1][0]+"'");(out/'concat.txt').write_text('\n'.join(lines)+'\n')
 subprocess.run(['ffmpeg','-y','-f','concat','-safe','0','-i',str(out/'concat.txt'),'-r','20','-vf','scale=1280:720:force_original_aspect_ratio=decrease,pad=1280:720:(ow-iw)/2:(oh-ih)/2,format=yuv420p','-c:v','libx264','-crf','24','-movflags','+faststart',str(out/'direct-preset-actual.mp4')],check=True,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
r['recordedFrames']=len(frames);r['errors']=errors;(out/'receipt.json').write_text(json.dumps(r,ensure_ascii=False,indent=2));print(json.dumps(r,ensure_ascii=False)[:13000])
