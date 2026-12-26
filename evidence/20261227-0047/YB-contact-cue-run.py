#!/usr/bin/env python3
"""Isolated YB contact cue actual runner; root executes only in approved quiet GPU slot."""
import argparse,base64,hashlib,json,threading,http.server,socketserver,traceback
from pathlib import Path
from playwright.sync_api import sync_playwright
from PIL import Image
import numpy as np
P=argparse.ArgumentParser()
for k in ['html','js','three-root','near','chrome','out']:P.add_argument('--'+k,type=Path,required=True)
a=P.parse_args()
SHA=lambda b:hashlib.sha256(b).hexdigest()
sha=lambda f:SHA(f.read_bytes())
oid=lambda f:hashlib.sha1(f'blob {f.stat().st_size}\0'.encode()+f.read_bytes()).hexdigest()
SRC='2eafdc5f791ed71ac67e884b9954a4efa012caa645047cfe9ea2b44af509769b'
DEPS={'build/three.module.js':'bbf5ed13fe4373f5bd38b14ea8e62e9f157327da5638edc6d3863e08b167c9c7','build/three.core.js':'3718df126d69c125362a03340913204470d8c50238605150e57f808840fb7759','examples/jsm/loaders/GLTFLoader.js':'97642d720f16cc9a0c9844934198e4d0c023bea8e89576d0f7545d03b2d103d2','examples/jsm/utils/BufferGeometryUtils.js':'5c552223a9309883743b80538d6e9cdb45e3227f30d3ec56fb2c39b46e78d595','examples/jsm/utils/SkeletonUtils.js':'b1632a703206c3d830de9fcbe515696770d04b71a15ee6b50afa6d2c3298c86f'}
assert oid(a.html)=='97e40f6fd261752efd10b1cfd94fe7a78a739863' and oid(a.js)=='837a19cfa3c17d24434bbe78b1de87b34efcfc2b'
assert sha(a.near)==SRC and a.near.stat().st_size==162232 and sha(a.chrome)=='78af8b346e62fd075f14f898754c867a217302095cac0efb5560f9307aff3121'
assert json.loads((a.three_root/'package.json').read_text())['version']=='0.185.1'
paths={'/':(a.html,'text/html; charset=utf-8'),'/harness.mjs':(a.js,'text/javascript; charset=utf-8'),'/raw/near.glb':(a.near,'model/gltf-binary')};pins={f:sha(f)for f in (a.html,a.js,a.near)}
for p,h in DEPS.items():
 f=a.three_root/p;assert sha(f)==h;paths['/deps/'+p]=(f,'text/javascript; charset=utf-8');pins[f]=h
O=a.out.resolve();O.mkdir(parents=True,exist_ok=False)
r={'scope':'isolated presentation contact cue only; source geometry and default Work unchanged; whole visual HOLD not reclassified','sourceSHA256':SRC,'browserSHA256':sha(a.chrome),'dependencies':DEPS,'checks':{},'actual':{},'requests':[],'errors':[],'pass':False}
def ck(k,v):
 assert k not in r['checks'];r['checks'][k]=bool(v);assert v,k
class Handler(http.server.BaseHTTPRequestHandler):
 def log_message(self,*_):pass
 def do_GET(self):
  r['requests'].append(self.path)
  if self.path=='/favicon.ico':self.send_response(204);self.end_headers();return
  q=paths.get(self.path)
  if not q:self.send_error(404);return
  f,m=q;b=f.read_bytes();self.send_response(200);self.send_header('Content-Type',m);self.send_header('Content-Length',str(len(b)));self.send_header('Cache-Control','no-store');self.end_headers();self.wfile.write(b)
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),Handler);threading.Thread(target=srv.serve_forever,daemon=True).start();origin='http://127.0.0.1:'+str(srv.server_address[1])
def load_img(p):return np.asarray(Image.open(p).convert('RGBA'),dtype=np.uint8)
def compare():
 A,B,C=[load_img(O/(k+'-gl.png'))for k in ('A0','B','A1')]
 ck('actual-shape-640-rgba',A.shape==B.shape==C.shape==(640,640,4))
 for k,img in zip(('A0','B','A1'),(A,B,C)):
  ck(k+'-raw-framebuffer-PNG-match',SHA(np.ascontiguousarray(img[::-1]).tobytes())==r['actual'][k]['framebufferSHA'])
 ck('A0-A1-full-decoded-exact',np.array_equal(A,C))
 pre=json.loads((O/'preflight.json').read_text());maskraw=(O/'pre-B-visible-floor.mask').read_bytes();ck('pre-B-mask-receipt-exact',SHA(maskraw)==pre['maskSHA']and len(maskraw)==640*640)
 mask=np.frombuffer(maskraw,dtype=np.uint8).reshape(640,640).astype(bool)
 diff=np.any(A!=B,axis=2);
 # Encoded luma proxy, not photometry. Positive means a more readable local contact ring.
 L=lambda z:np.dot(z[:,:,:3].astype(np.float64),[.2126,.7152,.0722])
 la,lb=L(A),L(B);probe=[]
 for i,g in enumerate(pre['groups']):
  pairs=g['pairs'];assert len(pairs)>=12
  ga=[];gb=[]
  for q in pairs:
   nx,ny=q['near'];ox,oy=q['outer']
   assert mask[ny,nx] and mask[oy,ox]
   ga.append(float(la[oy,ox]-la[ny,nx]));gb.append(float(lb[oy,ox]-lb[ny,nx]))
  gains=np.asarray(gb)-np.asarray(ga);gain=float(np.median(gains))
  probe.append({'centre':g['centre'],'pairs':len(pairs),'medianA0':float(np.median(ga)),'medianB':float(np.median(gb)),'medianGain':gain})
 # Preserve full metrics even if any visual criterion fails.
 middle=[float(lb[y,x]-la[y,x])for x,y in pre['middle']]
 oldClip=np.any((A[:,:,:3]<=1)|(A[:,:,:3]>=254),axis=2);newClip=np.any((B[:,:,:3]<=1)|(B[:,:,:3]>=254),axis=2)
 newClipping=int(np.count_nonzero(newClip&~oldClip&mask))
 r['pixelAudit']={'changedPixels':int(diff.sum()),'outsideChangedPixels':int((diff&~mask).sum()),'groups':probe,'middleMedianGain':float(np.median(middle)),'newClippedPixels':newClipping,'luma':'encoded RGB proxy'}
 (O/'pixel-audit.json').write_text(json.dumps(r['pixelAudit'],indent=2)+'\n')
 ck('local-pixel-change',int(diff.sum())>0)
 ck('strict-non-target-exact',not np.any(diff&~mask))
 ck('all-four-contact-ring-median-gain-at-least2',all(g['medianGain']>=2 for g in probe))
 ck('middle-floor-not-darkened',r['pixelAudit']['middleMedianGain']>=0)
 ck('no-new-clipping',newClipping==0)
with sync_playwright()as pw:
 browser=None;ctx=None;page=None
 try:
  browser=pw.chromium.launch(executable_path=str(a.chrome),headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-background-networking'])
  ck('exact-browser',browser.version=='158.0.8127.0');ctx=browser.new_context(viewport={'width':1080,'height':900},device_scale_factor=1,reduced_motion='reduce')
  page=ctx.new_page();page.set_default_timeout(90000);page.on('pageerror',lambda e:r['errors'].append(str(e)))
  page.route('**/*',lambda route:route.continue_()if route.request.url.startswith(origin+'/')else route.abort())
  page.goto(origin+'/');page.wait_for_function('()=>window.qa?.ready===true');ck('initial-no-context',page.locator('canvas').count()==0)
  storage=page.evaluate('()=>({local:Object.keys(localStorage),session:Object.keys(sessionStorage)})')
  def wait(expression):
   page.wait_for_function('()=>window.qa.error!==null||('+expression+')',timeout=90000)
   err=page.evaluate('()=>window.qa.error');assert err is None,err
  def frame(k):
   f=page.evaluate('(k)=>window.qa.frames[k]',k);data=base64.b64decode(f.pop('image').split(',',1)[1],validate=True)
   alphaRaw=base64.b64decode(f['texture'].pop('rgbaBase64'),validate=True)
   (O/(k+'-contact-map.rgba')).write_bytes(alphaRaw)
   ck(k+'-contact-map-readback-exact',SHA(alphaRaw)==f['texture']['rgbaSHA'] and len(alphaRaw)==f['texture']['width']*f['texture']['height']*4)
   (O/(k+'-gl.png')).write_bytes(data);page.screenshot(path=str(O/(k+'-viewport.png')),full_page=False,caret='initial')
   r['actual'][k]={**f,'actualPNG':SHA(data)}
   ck(k+'-source-and-render-proof',f['render']=={'calls':7,'triangles':3246,'lines':0,'points':0}and f['glError']==0 and f['memory']['geometries']==6)
  page.locator('#a0').click();wait('window.qa.phase==="A0" && window.qa.preflight!==null')
  frame('A0');pre=page.evaluate('()=>window.qa.preflight');raw=base64.b64decode(pre.pop('maskBase64'),validate=True);(O/'pre-B-visible-floor.mask').write_bytes(raw)
  (O/'preflight.json').write_text(json.dumps(pre,indent=2)+'\n')
  ck('ROI-frozen-before-B',SHA(raw)==pre['maskSHA']and len(raw)==640*640 and len(pre['groups'])==4 and all(len(g['pairs'])>=12 for g in pre['groups'])and pre['activePixels']>0)
  r['preflightSHA256']=sha(O/'preflight.json');r['preflightMaskSHA256']=sha(O/'pre-B-visible-floor.mask')
  r['frozen']=page.evaluate('()=>({source:window.qa.source,plane:window.qa.plane,padProof:window.qa.padProof,camera:window.qa.camera,scene:window.qa.scene,context:window.qa.context,sourceGeometryBefore:window.qa.sourceGeometryBefore})')
  ck('raw-source-pad-proof',r['frozen']['source']['sha']==SRC and [g['centre']for g in r['frozen']['padProof']]==[[-.668,0,-.155],[-.668,0,.155],[.668,0,-.155],[.668,0,.155]]and all(g['groundVertices']==12 and g['groundWidth']==g['groundDepth']==.039 for g in r['frozen']['padProof']))
  (O/'receipt.json').write_text(json.dumps(r,ensure_ascii=False,indent=2)+'\n')
  page.locator('#b').click();wait('window.qa.phase==="B"');frame('B')
  page.locator('#a1').click();wait('window.qa.phase==="A1"');frame('A1')
  A,B,C=[r['actual'][k]for k in ('A0','B','A1')]
  ck('source-geometry-material-world-exact',A['sourceGeometry']==B['sourceGeometry']==C['sourceGeometry']==r['frozen']['sourceGeometryBefore'])
  ck('same-shader-program-and-draw',A['memory']['programs']==B['memory']['programs']==C['memory']['programs']and A['render']==B['render']==C['render'])
  ck('one-temporary-map-budget',A['memory']['textures']==3 and B['memory']['textures']==C['memory']['textures']==4 and A['texture']['width']==A['texture']['height']==128 and B['texture']['width']==256 and B['texture']['height']==128 and B['texture']['maxAlpha']<=A['texture']['maxAlpha'] and C['texture']==A['texture'])
  # Independent alpha map content audit; physical UV support checked with a predeclared single texel edge allowance only.
  ar=np.frombuffer((O/'A0-contact-map.rgba').read_bytes(),dtype=np.uint8).reshape(128,128,4)
  br=np.frombuffer((O/'B-contact-map.rgba').read_bytes(),dtype=np.uint8).reshape(128,256,4)
  cr=np.frombuffer((O/'A1-contact-map.rgba').read_bytes(),dtype=np.uint8).reshape(128,128,4)
  ck('A0-A1-alpha-map-byte-exact',np.array_equal(ar,cr))
  ck('alpha-only-white-RGB',all(np.all(z[:,:,:3][z[:,:,3]>0]==255)for z in (ar,br)))
  pw,pd=r['frozen']['plane']['width'],r['frozen']['plane']['depth']; yy,xx=np.indices((128,256)); X=(xx+.5)/256*pw-pw/2; Z=(yy+.5)/128*pd-pd/2
  allowance=float(np.hypot(pw/256,pd/128)); radii=[np.hypot(X-x,Z-z)for x,z in r['frozen']['plane']['centres']]
  union=np.min(np.stack(radii),axis=0);alpha=br[:,:,3]
  ck('four-alpha-lobes-source-centres-and-single-texel-edge',all(np.max(alpha[t<.018])>0 for t in radii)and not np.any((alpha>0)&(union>.145/2+allowance)))
  ck('preflight-files-immutable',sha(O/'preflight.json')==r['preflightSHA256']and sha(O/'pre-B-visible-floor.mask')==r['preflightMaskSHA256'])
  page.locator('#close').click();wait('window.qa.phase==="closed"')
  final=page.evaluate('()=>({final:window.qa.final,scope:window.qa.scope,wholeAppearanceHOLD:window.qa.wholeAppearanceHOLD,normalRegistry:window.qa.normalRegistry,workChanged:window.qa.workChanged})');r['final']=final
  ck('actual-one-context-released-to-zero',final['final']['created']==final['final']['contextLost']==1 and final['final']['after']=={'geometries':0,'textures':0,'programs':0}and final['final']['canvasRemoved']and page.locator('canvas').count()==0)
  ck('normal-scope-no-storage-or-network-mutation',storage==page.evaluate('()=>({local:Object.keys(localStorage),session:Object.keys(sessionStorage)})')and final['wholeAppearanceHOLD']is True and final['normalRegistry']is False and final['workChanged']is False and all(sha(f)==h for f,h in pins.items())and all(s in paths or s=='/favicon.ico'for s in r['requests']))
  compare()
 except Exception as e:
  r['errors'].append(str(e));r['traceback']=traceback.format_exc()
  if page:
   try:page.screenshot(path=str(O/'HOLD.png'),full_page=False,caret='initial');r['observedState']=page.evaluate('()=>({error:window.qa?.error,phase:window.qa?.phase,context:window.qa?.context,final:window.qa?.final})')
   except Exception:pass
 finally:
  if ctx:ctx.close()
  if browser:browser.close()
  srv.shutdown();srv.server_close()
r['pass']=not r['errors']and bool(r['checks'])and all(r['checks'].values());r['terminal']='LOCAL_CONTACT_CUE_VISUAL_PASS_ONLY'if r['pass']else'HOLD'
(O/'receipt.json').write_text(json.dumps(r,indent=2,ensure_ascii=False)+'\n');print(r['terminal'],len(r['checks']),r['errors']);raise SystemExit(0 if r['pass']else 1)
