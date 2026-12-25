"""Actual public app UI E2E. No renderer hooks/shims, forced policy, fixed clock,
fixture mutation, fake proof, source override, or native GPU claim."""
from pathlib import Path
import argparse,json,re,hashlib,http.server,socketserver,threading,time,base64,traceback,struct
from functools import partial
import numpy as np
from playwright.sync_api import sync_playwright
from PIL import Image
pa=argparse.ArgumentParser();pa.add_argument('dist',type=Path);pa.add_argument('--index-sha',required=True);pa.add_argument('--fixtures',required=True,type=Path);pa.add_argument('--out',required=True,type=Path);pa.add_argument('--width',type=int,choices=[1440,1281,390,320],required=True);pa.add_argument('--case',choices=['openfront','closed','missing-wall'],required=True);pa.add_argument('--glb',action='store_true');pa.add_argument('--source-root',type=Path,required=True);a=pa.parse_args()
dist=a.dist.resolve();out=a.out.resolve();out.mkdir(parents=True,exist_ok=False);sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest();assert sha(dist/'index.html')==a.index_sha
assert sha(a.source_root/'src/components/ThreePreview.tsx')=='1727f9646d3b5510bcc7a25cb07a293b8edce23e85471ee87b38d6b93ac9c5e3'
assert sha(a.source_root/'src/lib/exactAtomicRosterPilot.ts')=='17b1a06e020f735ed02673fa9564bcfd7291518f83b9a219b365c26fa9647aa7' and sha(a.source_root/'src/lib/atomicRosterExperiment.ts')=='83d6522fd6133bce14443cd38fbc065a78cff2f2b79be80728821c5cb68d9279'
names={'openfront':'m7-openfront-interior-reference.json','closed':'m7-closed-front-control.json','missing-wall':'m7-missing-wall-control.json'};assert sha(a.fixtures/'fixture-manifest.json')=='09745615efbf2a94a7108c454181a795ecbd0db8b172724ce81c42dfd2434ccd';manifest=json.loads((a.fixtures/'fixture-manifest.json').read_text());fixture=a.fixtures/names[a.case];assert sha(fixture)==manifest['files'][fixture.name];src=json.loads(fixture.read_text());width=a.width;height={1440:900,1281:900,390:844,320:680}[width]
srv=socketserver.TCPServer(('127.0.0.1',0),partial(http.server.SimpleHTTPRequestHandler,directory=str(dist)));threading.Thread(target=srv.serve_forever,daemon=True).start()
r={'scope':'actual public app existing-renderer lease, SwiftShader only; synthetic source, no actual material/physical sightline/installation approval or hardware GPU certification','case':a.case,'viewport':[width,height],'indexSha256':a.index_sha,'driverSha256':sha(Path(__file__)),'fixtureSha256':sha(fixture),'status':'HOLD_UNVERIFIED','errors':[],'checks':{},'screens':{},'downloads':{},'runs':[]}
def ck(k,v,detail=None):r['checks'][k]=bool(v);assert v,(k,detail)
def num(d,k,integer=False):
 v=d.get(k)
 if not isinstance(v,str)or not re.fullmatch(r'\d+(?:\.\d+)?',v):return None
 n=float(v);return int(n)if integer and n.is_integer()else None if integer else n
def strict(d):
 key=d.get('requestedQualityKey');frame=num(d,'candidateProgramStabilizationFrameCount',True);stable=num(d,'candidateProgramStableFrameCount',True);ms=num(d,'candidateProgramStabilizationMs');p=num(d,'candidatePreparedProgramCount',True);q=num(d,'candidateRenderedProgramCount',True)
 if not (d.get('qualityBuildStage')=='rendered'and d.get('candidateProgramValidation')=='pass'and d.get('renderedQualityKey')==key and isinstance(key,str)and key.startswith('viewing:fast:')and d.get('renderingIntent')=='viewing'and d.get('renderLod')=='fast'and d.get('webglRendererClass')=='software'and d.get('qualityFallback') in(None,'software-webgl-fast')and frame is not None and 3<=frame<=6 and stable is not None and 2<=stable<=frame-1 and ms is not None and ms<=3000 and p is not None and p>0 and p==q and d.get('candidateProgramCountDelta')=='0'and d.get('canvasAriaBusy')!='true'):return False
 try:last=json.loads(d['candidateProgramAuditHistory'])[-1]
 except (KeyError,ValueError,TypeError,IndexError):return False
 return last.get('key')==key and last.get('outcome')=='pass'and last.get('valid')is True and last.get('delta')==0 and last.get('prepared')==p and last.get('rendered')==q and num(d,'fastBuiltinRequestedCount',True)==num(d,'fastBuiltinReadyCount',True)==num(d,'fastBuiltinFailedCount',True)==0 and d.get('fastBuiltinBatchState') is None and (num(d,'drawCalls',True)or 0)>0 and (num(d,'renderedTriangles',True)or 0)>0 and (num(d,'shaderProgramCount',True)or 0)>0
keys=['qualityBuildStage','candidateProgramValidation','requestedQualityKey','renderedQualityKey','qualityFallback','fastBuiltinRequestedCount','fastBuiltinReadyCount','fastBuiltinFailedCount','drawCalls','renderedTriangles','renderedLines','shaderProgramCount','cameraFrameReason','cameraUserAdjusted','webglRendererClass','renderingIntent','renderLod']
def subset(d):return {k:d.get(k)for k in keys}
OBSERVE="""()=>{const canvas=document.querySelector('.three-canvas > canvas[aria-label]'),q={canvas,records:[],seen:new Set([canvas]),last:null};function record(){const all=[...document.querySelectorAll('.three-canvas > canvas[aria-label]')];for(const x of all)q.seen.add(x);const d=canvas.dataset,v={state:d.tenantConceptState??null,view:d.tenantConceptView??null,metrics:d.tenantConceptMetrics?JSON.parse(d.tenantConceptMetrics):null,depth:d.tenantDepthConcept?JSON.parse(d.tenantDepthConcept):null,same:all.length===1&&all[0]===canvas};const k=JSON.stringify(v);if(k!==q.last){q.last=k;q.records.push(v)}}q.observer=new MutationObserver(record);q.observer.observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['data-tenant-concept-state','data-tenant-concept-view','data-tenant-concept-metrics','data-tenant-depth-concept','aria-label']});record();window.__m7Audit=q}"""
def inspect_pixel_depth(impath,layout,detail):
 # Actual CSS screenshot pixels; independent source ray and wall slab/plane
 # classification. Explicit camera fixed source and actual canvas aspect only.
 img=np.asarray(Image.open(impath).convert('RGB'));can=layout['canvas'];x0=int(np.ceil(can['left']));x1=int(np.floor(can['right']));y0=int(np.ceil(can['top']));y1=int(np.floor(can['bottom']));W=can['width'];H=can['height'];assert x1>x0 and y1>y0
 xx,yy=np.meshgrid(np.arange(x0,x1)+.5-can['left'],np.arange(y0,y1)+.5-can['top'])
 w=src['walls'][0];o=src['openings'][0];fl=src['levels'][0]['elevation'];eye=np.array([5.2,fl+1.6,15.9]);v=detail['viewpoint']['camera'];assert np.max(np.abs(np.array(v['eyeM'])-eye))<1e-8 and v['verticalFovDeg']==60
 aspect=v['aspect'];assert abs(aspect-detail['actualCanvasAspect'])<1e-12
 tan=np.tan(np.pi/6);zfront=w['start']['y']+w['thickness']/2;zrear=w['start']['y']-w['thickness']/2;xl=w['start']['x']+o['offset']-o['width']/2;xr=xl+o['width'];cells=[(1,xl,fl,fl+w['height']),(xr,7,fl,fl+w['height']),(xl,xr,fl+o['height'],fl+w['height'])]
 def slab(slope,origin,lo,hi):
  with np.errstate(divide='ignore',invalid='ignore'):a=(lo-origin)/slope;b=(hi-origin)/slope
  return np.where(slope==0,np.where(lo<=origin<=hi,-np.inf,np.inf),np.minimum(a,b)),np.where(slope==0,np.where(lo<=origin<=hi,np.inf,-np.inf),np.maximum(a,b))
 def classify(dx,dy):
  sx=(2*(xx+dx)/W-1)*tan*aspect;sy=(1-2*(yy+dy)/H)*tan;df=eye[2]-12;fx,fy=eye[0]+sx*df,eye[1]+sy*df;front=(fx>4.4)&(fx<6)&(fy>fl)&(fy<fl+2.1)
  nearest=np.full(xx.shape,np.inf);role=np.zeros(xx.shape,dtype=np.uint8)
  for j,(lo,hi,bt,top)in enumerate(cells,1):
   lx,hx=slab(sx,eye[0],lo,hi);ly,hy=slab(sy,eye[1],bt,top);enter=np.maximum(np.maximum(lx,ly),eye[2]-zfront);leave=np.minimum(np.minimum(hx,hy),eye[2]-zrear);valid=front&(enter<=leave)&(enter<nearest);nearest[valid]=enter[valid];role[valid]=j
  with np.errstate(divide='ignore',invalid='ignore'):t=(fl-eye[1])/sy;qx=eye[0]+sx*t;qz=eye[2]-t
  floor=front&(sy<0)&(t>df)&(qx>0)&(qx<8)&(qz>0)&(qz<12)&(t<nearest)
  through=front.copy()
  for td in (eye[2]-zfront,eye[2]-zrear):
   x,y=eye[0]+sx*td,eye[1]+sy*td;through&=(x>xl)&(x<xr)&(y>fl)&(y<fl+o['height'])
  return np.where(floor,np.where(qz>zfront,4,np.where((qz<zrear)&through,5,6)),role)
 center=classify(0,0);stable=np.ones(xx.shape,dtype=bool)
 for dx in(-1.5,0,1.5):
  for dy in(-1.5,0,1.5):stable &= classify(dx,dy)==center
 # Actual visible HTML control overlays excluded explicitly, not arbitrary ROI.
 visible=np.ones(xx.shape,dtype=bool);gx=xx+can['left'];gy=yy+can['top']
 for q in layout['overlays']:
  visible &= ~((gx>=q['left']-2)&(gx<=q['right']+2)&(gy>=q['top']-2)&(gy<=q['bottom']+2))
 region=img[y0:y1,x0:x1];wall=np.all(region==[222,216,197],axis=-1);floor=np.all(region==[103,117,109],axis=-1);report={};allok=True
 for j,n in [(1,'left-wall'),(2,'right-wall'),(3,'lintel'),(4,'floor-before'),(5,'floor-through'),(6,'other-floor')]:
  m=stable&visible&(center==j);actual=wall if j<=3 else floor;npx=int(m.sum());match=int((m&actual).sum());ok=(npx>=100 if j<=5 else True)and match==npx;report[n]={'predictedStableVisiblePixels':npx,'sourceColorPixels':match,'pass':ok};allok&=ok
 report['no-wall-or-floor-color-outside-predicted-visible']=not bool(np.any(stable&visible&(((center==0)&(wall|floor))|((center>=4)&wall)|((center>0)&(center<=3)&floor))))
 return {'scope':'actual screenshot source plane/wall rays under explicit view, not physical sightline','classes':report,'pass':bool(allok and report['no-wall-or-floor-color-outside-predicted-visible']),'ambiguousExcluded':int((~stable).sum()),'overlayExcluded':int((~visible).sum())}
# all flows normal real-time clock; don't force internal state.
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/tmp/gk-chromium/chromium',args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'],headless=True)
 c=b.new_context(viewport={'width':width,'height':height},device_scale_factor=1,accept_downloads=True);pg=c.new_page();pg.set_default_timeout(18000);pg.on('pageerror',lambda e:r['errors'].append(str(e)));cdp=c.new_cdp_session(pg)
 pg.add_init_script("""(() => {
 const watched=['data-exact-atomic-roster-pilot-timing','data-fast-builtin-batch-state','data-fast-builtin-batch-proof','data-fast-builtin-batch-failure-reason'];
 const rows=[],push=(name,value)=>{if(rows.length<32)rows.push({name,value});};
 const inspect=n=>{if(n.nodeType!==1)return;for(const name of watched){if(n.hasAttribute(name))push(name,n.getAttribute(name));}for(const child of n.querySelectorAll(watched.map(a=>'['+a+']').join(',')))inspect(child);};
 new MutationObserver(ms=>{for(const m of ms){if(m.type==='attributes')push(m.attributeName,{old:m.oldValue,now:m.target.getAttribute(m.attributeName)});else for(const n of m.addedNodes)inspect(n);}}).observe(document,{subtree:true,childList:true,attributes:true,attributeFilter:watched,attributeOldValue:true});
 Object.defineProperty(window,'__qaDefaultOffMutations',{value:rows});
 })()""")
 def cap(name):
  f=out/(name+'.png');f.write_bytes(base64.b64decode(cdp.send('Page.captureScreenshot',{'format':'png','fromSurface':True})['data']));r['screens'][name]=sha(f);return f
 def close_drawer():
  scrim=pg.locator('.panel-scrim')
  if not scrim.count()or not scrim.is_visible():return
  drawer=pg.get_by_role('dialog',name='編集と検証',exact=True)
  if drawer.count()==1 and drawer.is_visible():drawer.get_by_role('button',name='編集パネルを閉じる',exact=True).click()
  else:pg.keyboard.press('Escape')
  scrim.wait_for(state='hidden');pg.wait_for_function("()=>!document.querySelector('.app-header')?.inert")
 def right():
  panel=pg.locator('.right-panel')
  if panel.count()==1 and panel.is_visible():return
  if width<700:close_drawer()
  pg.get_by_role('button',name='編集パネルを開く',exact=True).click();panel.wait_for(state='visible')
 def tab(name):
  right();pg.locator('.right-panel').get_by_role('tab',name=name,exact=True).click()
 def dl(label,name):
  tab('出力');panel=pg.locator('.right-panel')
  with pg.expect_download(timeout=60000)as ev:panel.get_by_role('button',name=re.compile('^'+re.escape(label)+r'(?:\s|$)')).click()
  p=out/name;ev.value.save_as(str(p));r['downloads'][name]={'sha':sha(p),'bytes':p.stat().st_size};return p
 def canvas():return pg.locator('.three-canvas > canvas[aria-label]')
 def ds():
  d=canvas().evaluate("e=>({...e.dataset,canvasAriaBusy:e.getAttribute('aria-busy'),aria:e.getAttribute('aria-label'),role:e.getAttribute('role'),width:e.width,height:e.height})")
  assert not any(k in d for k in ('exactAtomicRosterPilotTiming','fastBuiltinBatchState','fastBuiltinBatchProof','fastBuiltinBatchFailureReason')),'unexpected atomic pilot fields on ordinary M7'
  return d
 def control():return pg.locator('[data-role="tenant-native-concept-control"]')
 def depth():return control().locator('[data-role="tenant-depth-concept-controls"]')
 def settle(timeout=55):
  begin=time.monotonic();prev=None;stable=0;d={}
  while time.monotonic()-begin<timeout:
   pg.wait_for_timeout(350);d=ds();k=subset(d);stable=stable+1 if k==prev else 0;prev=k
   if strict(d)and stable>=2:return d
   if d.get('qualityBuildStage')in ('failed','fallback-rendered','fallback-software-webgl')and stable>=5:return d
  return d
 def observe():
  pg.evaluate("()=>{window.__m7Audit?.observer.disconnect();delete window.__m7Audit}");pg.evaluate(OBSERVE)
 def records():return pg.evaluate("()=>({records:window.__m7Audit.records,distinctCanvases:window.__m7Audit.seen.size,currentSame:document.querySelector('.three-canvas > canvas[aria-label]')===window.__m7Audit.canvas})")
 def outcome():
  begin=time.monotonic()
  while time.monotonic()-begin<18:
   d=ds();txt=control().inner_text()
   if d.get('tenantConceptState')=='pass':return 'pass',d,txt
   if 'HOLD'in txt and not d.get('tenantConceptState'):return 'hold',d,txt
   pg.wait_for_timeout(70)
  return 'timeout',ds(),control().inner_text()
 def layout():
  return pg.evaluate("""()=>{const box=e=>e.getBoundingClientRect().toJSON(),canvas=document.querySelector('.three-canvas > canvas[aria-label]'),nodes=[...document.querySelectorAll('[data-role="tenant-native-concept-control"],[data-role="tenant-native-concept-legend"],.three-tools,#three-keyboard-help')].filter(e=>getComputedStyle(e).visibility!=='hidden'&&e.getBoundingClientRect().width>0);return {canvas:box(canvas),overlays:nodes.map(box),docWidth:document.documentElement.scrollWidth,viewport:innerWidth};}""")
 def normal_pixel_exact(a0,a1,l0,l1):
  c0,c1=l0['canvas'],l1['canvas'];assert all(abs(c0[k]-c1[k])<.01 for k in ('left','top','width','height'))
  im0=np.asarray(Image.open(a0).convert('RGB'));im1=np.asarray(Image.open(a1).convert('RGB'));x0,y0=int(np.ceil(c0['left'])),int(np.ceil(c0['top']));x1,y1=int(np.floor(c0['right'])),int(np.floor(c0['bottom']));xx,yy=np.meshgrid(np.arange(x0,x1)+.5,np.arange(y0,y1)+.5);mask=np.ones(xx.shape,dtype=bool)
  for q in l0['overlays']+l1['overlays']:mask&=~((xx>=q['left']-2)&(xx<=q['right']+2)&(yy>=q['top']-2)&(yy<=q['bottom']+2))
  changed=np.any(im0[y0:y1,x0:x1]!=im1[y0:y1,x0:x1],axis=-1);return {'checked':int(mask.sum()),'changed':int((changed&mask).sum()),'pass':bool(mask.sum()>100 and not np.any(changed&mask))}
 def rollback(label,prior,pre,lay,method='button'):
  button=control().get_by_role('button',name='通常3Dに戻る',exact=True)
  if method=='escape':button.focus();pg.keyboard.press('Escape')
  else:button.click()
  pg.wait_for_function("()=>!document.querySelector('canvas[data-tenant-concept-state]')");after=settle(20);postLayout=layout();shot=cap(label+'-normal-restored');audit=json.loads(after.get('tenantConceptLastRollbackAudit','{}'));r[label+'Rollback']={'status':after.get('tenantConceptLastRollback'),'audit':audit,'visual':normal_pixel_exact(pre,shot,lay,postLayout),'beforeLayout':lay,'afterLayout':postLayout,'observed':records()}
  result=r[label+'Rollback'];ck(label+':strict normal restore',strict(after)and subset(prior)==subset(after));ck(label+':actual GL/resources restore',result['status']=='pass'and audit['before']==audit['after']and audit['glError']==0 and audit['contextLost']is False);ck(label+':normal pixel exact outside overlay',result['visual']['pass'],result['visual']);ck(label+':same canvas',result['observed']['distinctCanvases']==1 and result['observed']['currentSame']);return after
 try:
  pg.goto('http://127.0.0.1:'+str(srv.server_address[1]));tab('出力');pg.locator('input[type=file][accept*="json"]').set_input_files(str(fixture));pg.get_by_role('button',name='読み込んで置き換える',exact=True).click()
  labels={'json':'JSON','svg':'SVG図面','dxf':'DXF','csv':'什器表CSV'}
  before={ext:dl(label,'before.'+ext)for ext,label in labels.items()};loaded=json.loads(before['json'].read_text());ck('source actually imported',loaded['project']['tenantContext']==src['project']['tenantContext']and loaded['project']['tenantFrontageLayouts']==src['project']['tenantFrontageLayouts']and loaded['walls']==src['walls']and len(loaded['openings'])==len(src['openings'])and all(all(k in got and got[k]==v for k,v in want.items())for got,want in zip(loaded['openings'],src['openings'])));ck('zero invented fixtures',not loaded['fixtures'])
  if a.glb:before['glb']=dl('GLB 3Dモデル','before.glb')
  tab('表示');panel=pg.locator('[data-role="tenant-context-panel"]');panel.get_by_role('button',name='施設内テナント参照を表示',exact=True).click();panel.get_by_role('button',name=re.compile('^境界辺 e2、')).click()
  launch=pg.locator('[data-role="tenant-frontage-reference"]').get_by_role('button',name='既存3Dで選択辺を概念検証（試験）',exact=True)
  if width<700:close_drawer()
  pg.locator('button[data-group-value="viewing"]').click()
  if width<700:tab('表示')
  ck('viewing no canvas before launch',canvas().count()==0);launch.click();pg.locator('.panel-scrim').wait_for(state='hidden');canvas().wait_for();control().wait_for()
  quality=pg.get_by_role('button',name='3D描画品質',exact=True)
  if quality.count()==1 and quality.is_visible()and quality.is_enabled()and quality.get_attribute('aria-pressed')=='true':quality.click()
  normal=settle();r['normalBaseline']=normal;cap('normal-baseline')
  ck('new depth default collapsed',depth().get_attribute('open')is None)
  if not strict(normal):
   r['status']='HOLD_NORMAL_BASELINE';cap('normal-baseline-HOLD');raise RuntimeError('normal strict baseline absent; no concept attempt')
  # First preserve and exercise old fitted concept on desktop positive only.
  if width>=1281 and a.case=='openfront':
   n0=settle();l0=layout();p0=cap('old-default-normal-before');observe();control().get_by_role('button',name='実WebGL概念検証を開始',exact=True).click();st,d1,txt=outcome();ck('old fitted still pass',st=='pass'and d1.get('tenantConceptView')=='front'and not d1.get('tenantDepthConcept'));m=json.loads(d1['tenantConceptMetrics']);ck('old fitted exact counts no depth roles',m['metrics']['draws']==3 and m['metrics']['triangles']==8 and 'actualRoleIds'not in m['metrics']);cap('old-default-concept');normal=rollback('old-default',n0,p0,l0)
  depth().locator('summary').click();ck('explicit controls blank',all(depth().get_by_label(k,exact=True).input_value()==''for k in ['内装参考 共用資料','内装参考 正面負開口','内装参考 登録内装壁・通路','内装参考 station mm','内装参考 共用側距離 mm','内装参考 垂直視野']))
  start=depth().get_by_role('button',name='内装奥行き実WebGL検証を開始',exact=True);ck('blank start disabled',not start.is_enabled());cap('depth-blank')
  if a.case!='openfront':
   ck('missing/closed explicit HOLD no scene','HOLD'in depth().inner_text()and not start.is_enabled()and not ds().get('tenantConceptState'));cap(a.case+'-source-HOLD');r['status']='PASS_EXPECTED_SOURCE_HOLD'
  else:
   for label,val in [('内装参考 共用資料','common'),('内装参考 正面負開口','entry'),('内装参考 登録内装壁・通路','passage'),('内装参考 垂直視野','60')]:depth().get_by_label(label,exact=True).select_option(val)
   depth().get_by_label('内装参考 station mm',exact=True).fill('2800');depth().get_by_label('内装参考 共用側距離 mm',exact=True).fill('3900')
   ck('explicit start available',start.is_enabled());ck('no horizontal overflow',layout()['docWidth']<=width+2);cap('depth-explicit-selected')
   if width<=360:
    bounds=layout();card=bounds['overlays'][0];ck('idle depth card stays inside canvas',card['top']>=bounds['canvas']['top']-1 and card['bottom']<=bounds['canvas']['bottom']+1,bounds)
    scroll=depth().evaluate("e=>({nested:getComputedStyle(e).overflowY,owner:getComputedStyle(e.closest('[data-role=tenant-native-concept-control]')).overflowY})");ck('one bounded scroll owner',scroll['nested']=='visible' and scroll['owner']in('auto','scroll'),scroll)
   # Before/after normal screenshot requires the same actual UI state, not
   # an invalid/HOLD message on one and idle confirmation on the other.
   # Use keyboard focus on actual depth opener, as Escape restores it.
   start.focus();pg.keyboard.press('Shift+Tab');pg.keyboard.press('Tab');ck('depth opener keyboard focused before baseline',pg.evaluate("()=>document.activeElement?.textContent?.includes('内装奥行き実WebGL検証を開始')"))
   n0=settle();ck('normal strict pre-depth',strict(n0));l0=layout();r['depthBaselineControlText']=control().inner_text();p0=cap('depth-normal-before');observe();start.click();st,d1,txt=outcome();r['depthOutcome']={'state':st,'dataset':d1,'text':txt,'observer':records()};cap('depth-'+st)
   if st!='pass':
    ck('depth HOLD no candidate',st=='hold'and not ds().get('tenantConceptState'));r['status']='HOLD_DEPTH_EXPLICIT';r['holdCouldBeCrop']=('cropped-role-budget-hold'in txt or 'frustum-hold'in txt)
   else:
    desc=json.loads(d1['tenantDepthConcept']);obs=records();first=next(x['metrics']for x in obs['records']if x['metrics']and x['metrics']['state']=='pass')
    m=first['metrics'];roles={'panel-opaque','panel-glass-schematic','sign-overlay','common-floor-reference','left-jamb-wall','right-jamb-wall','lintel-wall','tenant-interior-floor-reference'}
    ck('actual all role hook and budgets',d1.get('tenantConceptView')=='depth-explicit'and m['draws']==8 and m['triangles']==48 and set(m['actualRoleIds'])==roles and len(m['actualRoleIds'])==8 and m['glError']==0 and m['contextLost']is False and first['frames']<=6 and first['stableFrames']>=2 and first['elapsedMs']<=3000 and first['hardwareCertification']is False)
    ck('same normal metrics and one canvas',subset(n0)==subset(d1)and obs['distinctCanvases']==1 and obs['currentSame'])
    ck('ordinary tools and header inert while depth active',pg.locator('.three-tools').evaluate('e=>e.inert')and pg.locator('.app-header').evaluate('e=>e.inert')and canvas().evaluate("e=>getComputedStyle(e).pointerEvents")=='none')
    ck('readout actual source and warnings',control().locator('[data-role="tenant-depth-concept-readout"]').count()==1 and '内装奥行き'in control().inner_text()and '施工' in control().inner_text())
    shot=cap('depth-actual-pass');desc['actualCanvasAspect']=d1['width']/d1['height'];activeLayout=layout();r['depthActiveLayout']=activeLayout
    if width<=360:
     card=activeLayout['overlays'][0];ck('compact depth active panel',card['height']<=150 and card['top']>=activeLayout['canvas']['top']-1,card)
     ck('depth panel no source shading shadow',control().evaluate("e=>getComputedStyle(e).boxShadow")=='none')
     ck('native close and detail hit targets',control().get_by_role('button',name='通常3Dに戻る',exact=True).bounding_box()['height']>=44 and control().locator('[data-role=tenant-depth-concept-readout] summary').bounding_box()['height']>=44)
    r['actualIndependentRay']=inspect_pixel_depth(shot,activeLayout,desc)
    after=rollback('depth',n0,p0,l0,'escape');ck('depth opener keyboard focus restored',pg.evaluate("()=>document.activeElement?.textContent?.includes('内装奥行き実WebGL検証を開始')"))
    ck('same public idle control text before and after rollback',control().inner_text()==r['depthBaselineControlText'])
    r['status']='PASS_ACTUAL_APP_DEPTH_AND_ROLLBACK'if r['actualIndependentRay']['pass']else 'HOLD_DEPTH_VISUAL_ROI'
   # Run the source-negative trial AFTER positive rollback; do not compare
   # its changed HOLD text/shadow to the ordinary-idle baseline.
   depth().get_by_label('内装参考 共用側距離 mm',exact=True).fill('4000');observe();start.click()
   pg.wait_for_function("()=>document.querySelector('[data-role=tenant-native-concept-control]')?.innerText.includes('viewpoint-eye-not-in-common')")
   st,hold,txt=outcome();ck('boundary station HOLD real UI',st=='hold'and not hold.get('tenantConceptState')and 'viewpoint-eye-not-in-common'in txt);cap('invalid-distance-HOLD')
   if width<=360:
    bounds=layout();card=bounds['overlays'][0];ck('negative HOLD card preserves header boundary',card['top']>=bounds['canvas']['top']-1,bounds)
   # Explicitly close disclosure through the actual UI before leaving workspace,
   # never force click through a card. Header must be publicly actionable.
   depth().locator('summary').click();ck('depth disclosure closed before leaving',depth().get_attribute('open')is None);cap('depth-disclosure-closed')
  # Restore normal workspace; only actual public exports (never forced click).
  if width<700:close_drawer()
  pg.locator('button[data-group-value="editing"]').click();pg.locator('button[data-group-value="plan"]').click();after={ext:dl(label,'after.'+ext)for ext,label in labels.items()}
  jb,ja=json.loads(before['json'].read_text()),json.loads(after['json'].read_text());ub,ua=jb.pop('updatedAt',None),ja.pop('updatedAt',None);r['jsonTimestampComparison']={'before':ub,'after':ua,'rawByteExact':before['json'].read_bytes()==after['json'].read_bytes()};ck('normal JSON except exact timestamp same',jb==ja)
  for ext in ('svg','dxf','csv'):ck('normal '+ext+' raw byte same',before[ext].read_bytes()==after[ext].read_bytes())
  if a.glb:
   glb=dl('GLB 3Dモデル','after.glb');raw=glb.read_bytes();n=struct.unpack_from('<I',raw,12)[0];j=json.loads(raw[20:20+n]);ck('normal GLB no concept nodes',not any('TenantConcept_'in x.get('name','')or 'TenantDepth_'in x.get('name','')or x.get('extras',{}).get('tenantConceptOnly') for x in j['nodes']));ck('normal GLB raw exact',before['glb'].read_bytes()==raw)
  r['defaultOffMutations']=pg.evaluate('window.__qaDefaultOffMutations.slice()');ck('no atomic pilot or batch mutation in ordinary M7',r['defaultOffMutations']==[]);ck('no pageerrors',not r['errors'],r['errors'])
 except Exception as e:
  r['failure']=repr(e);r['traceback']=traceback.format_exc()
  if not r['status'].startswith('HOLD_')or r['status']=='HOLD_UNVERIFIED':r['status']='HOLD_TEST_OR_RUNTIME_FAILURE'
  try:cap('failure')
  except Exception:pass
 finally:
  (out/'receipt.json').write_text(json.dumps(r,ensure_ascii=False,indent=2)+'\n');c.close();b.close();srv.shutdown();srv.server_close()
print(json.dumps({'case':a.case,'width':width,'status':r['status'],'checks':len(r['checks']),'failure':r.get('failure')},ensure_ascii=False))
raise SystemExit(0 if r['status'].startswith('PASS_')and 'failure'not in r else 2)
