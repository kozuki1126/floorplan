"""Standalone FS-63BT3 native GLTFLoader proof, no application source/registry changes."""
import argparse,hashlib,json,threading,http.server,socketserver,base64,traceback,re,struct
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
p=argparse.ArgumentParser();p.add_argument('--html',type=Path,required=True);p.add_argument('--js',type=Path,required=True);p.add_argument('--three-root',type=Path,required=True);p.add_argument('--old',type=Path,required=True);p.add_argument('--new',type=Path,required=True);p.add_argument('--chrome',type=Path,required=True);p.add_argument('--out',type=Path,required=True);a=p.parse_args()
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
ID='hoshizaki-fs63bt3-handle685-reference'
SOURCE={"old":{"near":[122956,"3f9cd38c495ce0cda43a57eda1bef9f29dabcfd526bfd526be5db926321d64b5",2208],"mid":[39904,"20fac9f13045569dc7f8f23b75d452e7e305c97fbad02233429ba4b8da19a341",656],"far":[28552,"6bec50dbcc39a525ab218bc4d466c7fe9de974def6a3553d7b4d82b48d0a8d95",426]},"new":{"near":[122848,"e0b344a8d2e7acd9d41b172d25fb6336ee464533a948f31f55fde6cf2fff3a0b",2206],"mid":[39796,"59f58a9e129ac4cb2c3b34aec12fdc5838f3a9c1cfbd701b8b60bcce322e3ac0",654],"far":[28552,"6bec50dbcc39a525ab218bc4d466c7fe9de974def6a3553d7b4d82b48d0a8d95",426]}}
DEPS={'build/three.module.js':'bbf5ed13fe4373f5bd38b14ea8e62e9f157327da5638edc6d3863e08b167c9c7','build/three.core.js':'3718df126d69c125362a03340913204470d8c50238605150e57f808840fb7759','examples/jsm/loaders/GLTFLoader.js':'97642d720f16cc9a0c9844934198e4d0c023bea8e89576d0f7545d03b2d103d2','examples/jsm/utils/BufferGeometryUtils.js':'5c552223a9309883743b80538d6e9cdb45e3227f30d3ec56fb2c39b46e78d595','examples/jsm/utils/SkeletonUtils.js':'b1632a703206c3d830de9fcbe515696770d04b71a15ee6b50afa6d2c3298c86f'}
assert json.loads((a.three_root/'package.json').read_text())['version']=='0.185.1'
assert sha(a.chrome)=='78af8b346e62fd075f14f898754c867a217302095cac0efb5560f9307aff3121'
def gitblob(p):
 b=p.read_bytes();return hashlib.sha1(f'blob {len(b)}\0'.encode()+b).hexdigest()
assert gitblob(a.html)=='19de931c5ccb6f2245933784d7a18b9654d5ce39' and gitblob(a.js)=='3a00a25527d095f5665b4a09bc78df76c6d7f966'
paths={'/':(a.html,'text/html; charset=utf-8'),'/harness.mjs':(a.js,'text/javascript; charset=utf-8')};pins={a.html:sha(a.html),a.js:sha(a.js)}
for path,h in DEPS.items():
 f=a.three_root/path;assert sha(f)==h;paths['/deps/'+path]=(f,'text/javascript; charset=utf-8');pins[f]=h
for key,rows in SOURCE.items():
 root=getattr(a,key)
 audit=json.loads((root/'raw-verification.json').read_text());assert audit['status']=='PASS raw static closed visual reference only; no operation installation/app certification'
 ar={q['lod']:q for q in audit['records']}
 if key=='new':
  delta=json.loads((root/'display-delta-audit.json').read_text());assert delta['status']=='PASS exact raw display correction only' and delta['wholeVisualHOLD'] is True and delta['registered'] is False
  pins[root/'display-delta-audit.json']=sha(root/'display-delta-audit.json')
 for lod,(n,h,t)in rows.items():
  f=root/(ID+'-'+lod+'.glb');assert f.stat().st_size==n and sha(f)==h and ar[lod]['sha256']==h and ar[lod]['triangles']==t and ar[lod]['draws']==5;paths[f'/raw/{key}/{lod}.glb']=(f,'model/gltf-binary');pins[f]=h
 pins[root/'raw-verification.json']=sha(root/'raw-verification.json')
O=a.out.resolve();O.mkdir(parents=True,exist_ok=False)
r={'scope':'isolated native GLTFLoader software WebGL actual source-only; old visual HOLD unchanged; no app, registry, placement, whole room or production certification','checks':{},'actual':{},'errors':[],'requests':[],'dependencies':DEPS,'source':SOURCE,'browserSha':sha(a.chrome),'pass':False,'resourceOracle':'v2 exact renderer-owned DFG LUT separate from zero source textures; previous texture0 HOLD retained'}
def ck(k,v):r['checks'][k]=bool(v);assert v,k
class Handler(http.server.BaseHTTPRequestHandler):
 def log_message(self,*_):pass
 def do_GET(self):
  r['requests'].append(self.path)
  if self.path=='/favicon.ico':self.send_response(204);self.end_headers();return
  q=paths.get(self.path)
  if not q:self.send_error(404);return
  f,m=q;b=f.read_bytes();self.send_response(200);self.send_header('Content-Type',m);self.send_header('Content-Length',str(len(b)));self.send_header('Cache-Control','no-store');self.end_headers();self.wfile.write(b)
srv=socketserver.ThreadingTCPServer(('127.0.0.1',0),Handler);threading.Thread(target=srv.serve_forever,daemon=True).start();origin='http://127.0.0.1:'+str(srv.server_address[1])
with sync_playwright()as pw:
 browser=None;ctx=None;page=None
 try:
  browser=pw.chromium.launch(executable_path=str(a.chrome),headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-background-networking'])
  r['browserVersion']=browser.version;ck('browser-version',browser.version=='158.0.8127.0')
  ctx=browser.new_context(viewport={'width':1080,'height':900},device_scale_factor=1,reduced_motion='reduce');page=ctx.new_page();page.set_default_timeout(30000);page.on('pageerror',lambda e:r['errors'].append(str(e)))
  page.route('**/*',lambda route:route.continue_()if route.request.url.startswith(origin+'/')else route.abort())
  page.goto(origin+'/');page.wait_for_function('()=>window.qa?.ready===true')
  ck('initial-no-context-no-canvas',page.locator('canvas').count()==0 and page.evaluate('()=>!window.qa.context&&window.qa.threeRevision==="185"'))
  storage0=page.evaluate('()=>({local:Object.keys(localStorage),session:Object.keys(sessionStorage)})')
  def wait(expr,args=None):
   page.wait_for_function('(p)=>window.qa.error!==null||('+expr+')',arg=args)
   err=page.evaluate('()=>window.qa.error');assert err is None,err
  for lane,key in [('A0','old'),('B','new'),('A1','old')]:
   for lod in ('near','mid','far'):
    tag=lane+'-'+lod;row={};r['actual'][tag]=row;sub=O/tag;sub.mkdir()
    page.get_by_label('モデル版',exact=True).select_option(key);page.get_by_label('LOD',exact=True).select_option(lod)
    page.get_by_role('button',name='参照GLBを読み込む',exact=True).click()
    wait('window.qa.active?.key===p.key&&window.qa.active?.lod===p.lod',{'key':key,'lod':lod})
    active=page.evaluate('()=>window.qa.active');row['load']=active;n,h,t=SOURCE[key][lod]
    ck(tag+'-actual-source-and-role-proof',active['sourceSHA']==h and active['bytes']==n and active['rawTris']==t and active['meshCount']==5 and len(active['displayRays'])==9 and active['closedWDH']==[625,685,1910] and active['nominalWDH']==[625,650,1910] and active['sourceOpenD']==1196 and active['sourceHandleBeyondDoor']==35)
    ck(tag+'-single-context',page.locator('canvas').count()==1 and page.evaluate('()=>window.qa.context.created')==1)
    for view,label in [('front','正面')]:
     page.get_by_role('button',name=label,exact=True).click()
     wait('window.qa.lastFrame?.key===p.key&&window.qa.lastFrame?.lod===p.lod&&window.qa.lastFrame?.view===p.view',{'key':key,'lod':lod,'view':view})
     frame=page.evaluate('()=>window.qa.lastFrame');data=base64.b64decode(frame.pop('dataURL').split(',',1)[1],validate=True);f=sub/(view+'-gl-readback.png');f.write_bytes(data)
     ck(tag+'-'+view+'-actual-metrics',frame['render']=={'calls':6,'triangles':t+2,'points':0,'lines':0}and frame['glError']==0 and frame['nonUniformPixels']>1000 and frame['memory']['geometries']==5 and frame['memory']['textures']==1 and frame['resource']['sameObject'] and frame['resource']['liveWebGLTexture'] and frame['resource']['uniformRoles']==['DFG_LUT']*5 and frame['resource']['texture']['dataSHA']=='b41ba8e2bd29fa007dfbf034d4d58b853f378062183847846b1f6d228f2c7e79')
     ck(tag+'-'+view+'-actual-PNG',data[:8]==b'\x89PNG\r\n\x1a\n'and struct.unpack('>II',data[16:24])==(1200,1200))
     viewfile=sub/(view+'-viewport.png');page.screenshot(path=str(viewfile),full_page=False,caret='initial')
     row[view]={**frame,'readbackPNG':sha(f),'viewportPNG':sha(viewfile),'readbackBytes':len(data)}
    page.get_by_role('button',name='モデルを解放',exact=True).click()
    wait('window.qa.disposal?.key===p.key&&window.qa.disposal?.lod===p.lod',{'key':key,'lod':lod})
    d=page.evaluate('()=>window.qa.disposal');row['disposal']=d;ck(tag+'-disposal-exact',d['geometryDisposes']==d['materialDisposes']==5 and d['after']=={'geometries':0,'textures':1,'programs':0}and d['rendererDFGRetained'] and d['liveContextCount']==1 and d['glError']==0)
    (O/'receipt.json').write_text(json.dumps(r,indent=2,ensure_ascii=False)+'\n')
  page.get_by_role('button',name='描画を終了',exact=True).click();wait('window.qa.final!==null')
  full=page.evaluate('()=>({context:window.qa.context,final:window.qa.final,events:window.qa.events,scope:window.qa.scope,wholeVisualHOLD:window.qa.wholeVisualHOLD,normalRegistry:window.qa.normalRegistry,roomNative:window.qa.roomNative})')
  r['final']=full
  ck('actual-one-context-observed-loss-release',full['final']['created']==full['final']['contextLost']==1 and full['final']['engineTextureBefore']=={'geometries':0,'textures':1,'programs':0} and full['final']['resourcesBeforeClose']=={'geometries':0,'textures':0,'programs':0} and full['final']['engineTextureDisposes']==1 and full['final']['engineTextureGLReleased'] and full['final']['liveContextCount']==0 and full['final']['canvasRemoved']and full['final']['observedContextLost']and page.locator('canvas').count()==0)
  ck('all-nine-source-loads-nine-views-nine-disposals-one-close',len(full['events'])==28 and sum(e['event']=='load'for e in full['events'])==9 and sum(e['event']=='render'for e in full['events'])==9 and sum(e['event']=='dispose'for e in full['events'])==9 and sum(e['event']=='close'for e in full['events'])==1)
  ck('all-source-storage-and-app-scope-invariant',storage0==page.evaluate('()=>({local:Object.keys(localStorage),session:Object.keys(sessionStorage)})')and all(sha(f)==h for f,h in pins.items())and full['wholeVisualHOLD'] is True and full['normalRegistry'] is False and full['roomNative'] is False)
  ck('exact-local-requests-no-page-errors',all(s in paths or s=='/favicon.ico'for s in r['requests'])and not r['errors'])
 except Exception as e:
  r['errors'].append(str(e));r['traceback']=traceback.format_exc()
  if page:
   try:page.screenshot(path=str(O/'HOLD.png'),full_page=False,caret='initial');r['observedState']=page.evaluate('()=>({error:window.qa?.error,context:window.qa?.context,active:window.qa?.active,disposal:window.qa?.disposal,final:window.qa?.final,events:window.qa?.events,resourceProbe:window.qa?.resourceProbe})')
   except Exception:pass
 finally:
  if ctx:ctx.close()
  if browser:browser.close()
  srv.shutdown();srv.server_close()
r['pass']=not r['errors']and bool(r['checks'])and all(r['checks'].values());(O/'receipt.json').write_text(json.dumps(r,indent=2,ensure_ascii=False)+'\n');print('ISOLATED_NATIVE_TECHNICAL_PASS_LOCAL_COMPARE_PENDING'if r['pass']else'HOLD',len(r['checks']),r['errors']);raise SystemExit(0 if r['pass']else 1)
