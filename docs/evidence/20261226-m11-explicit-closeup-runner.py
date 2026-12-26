"""Actual public app UI E2E. No renderer hooks/shims, forced policy, fixed clock,
fixture mutation, fake proof, source override, or native GPU claim."""
from pathlib import Path
import argparse,json,re,hashlib,http.server,socketserver,threading,time,base64,traceback,struct
from functools import partial
import numpy as np
from playwright.sync_api import sync_playwright
from PIL import Image
pa=argparse.ArgumentParser();pa.add_argument('dist',type=Path);pa.add_argument('--index-sha',required=True);pa.add_argument('--fixtures',required=True,type=Path);pa.add_argument('--out',required=True,type=Path);pa.add_argument('--width',type=int,choices=[2160,1440,1281,390,320],required=True);pa.add_argument('--case',choices=['A-t120','B-t300','C-old-glass','D-sign-overlap','E-offset-centerline','F-opening-mismatch'],required=True);pa.add_argument('--glb',action='store_true');pa.add_argument('--explicit-closeup',action='store_true',help='Separate authored A120/320 trial: station2800 distance3500 FOV45. No auto-fit.');a=pa.parse_args();assert not a.explicit_closeup or (a.case=='A-t120' and a.width==320);distance_mm=3500 if a.explicit_closeup else 3900;vertical_fov=45 if a.explicit_closeup else 60
dist=a.dist.resolve();out=a.out.resolve();out.mkdir(parents=True,exist_ok=False);sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest();assert sha(dist/'index.html')==a.index_sha
pins={"A-t120":"beb714961632db71e4df04f8519f0727226c91bf67e6e6ba36b1b2ea9e030174","B-t300":"3dfd7cc2e8d92839b4df95b5cfe8a51e72c8b6146edf5cefd1aa31c2846931c6","C-old-glass":"4424f81000d34f5c1153eac0d54eb88edf5381b42f47be5024705e70a5738d5e","D-sign-overlap":"5ba0c9b83b922cb4b3fee23066dd1cc38829be20b021f7bd2a4a52aa396ef83c","E-offset-centerline":"af1126431d047ca92a00aa78b3c00d68bf16dd10d62facb1ff779e607d603350","F-opening-mismatch":"1ee9c7adf5d4e67348de7ca54d74fe4bb69d0f98cc6ace9ff296eae9b3004aaf"}
fixture=a.fixtures/('m11-'+a.case+'.json');assert sha(fixture)==pins[a.case];src=json.loads(fixture.read_text());width=a.width;height={2160:1500,1440:900,1281:900,390:844,320:680}[width]
negative={'C-old-glass':'reveal-opaque-partition-conflict','D-sign-overlap':'reveal-opaque-partition-conflict','E-offset-centerline':'reveal-wall-centerline-hold','F-opening-mismatch':'reveal-opening-frontage-rect-mismatch'}
srv=socketserver.TCPServer(('127.0.0.1',0),partial(http.server.SimpleHTTPRequestHandler,directory=str(dist)));threading.Thread(target=srv.serve_forever,daemon=True).start()
r={'explicitView':{'stationMm':2800,'normalOffsetMm':distance_mm,'verticalFovDeg':vertical_fov,'separateCloseupTrial':a.explicit_closeup,'autoFit':False},'scope':'actual public app existing-renderer lease, SwiftShader only; synthetic source, no actual material/physical sightline/installation approval or hardware GPU certification','case':a.case,'viewport':[width,height],'indexSha256':a.index_sha,'driverSha256':sha(Path(__file__)),'fixtureSha256':sha(fixture),'status':'HOLD_UNVERIFIED','errors':[],'checks':{},'screens':{},'downloads':{},'runs':[]}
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
 return last.get('key')==key and last.get('outcome')=='pass'and last.get('valid')is True and last.get('delta')==0 and last.get('prepared')==p and last.get('rendered')==q and num(d,'fastBuiltinRequestedCount',True)==num(d,'fastBuiltinReadyCount',True)==len(src['fixtures']) and num(d,'fastBuiltinFailedCount',True)==0 and num(d,'fastBuiltinBudgetSkippedCount',True)==0 and d.get('fastBuiltinBatchState') is None and (num(d,'drawCalls',True)or 0)>0 and (num(d,'renderedTriangles',True)or 0)>0 and (num(d,'shaderProgramCount',True)or 0)>0
keys=['qualityBuildStage','candidateProgramValidation','requestedQualityKey','renderedQualityKey','qualityFallback','fastBuiltinRequestedCount','fastBuiltinReadyCount','fastBuiltinFailedCount','drawCalls','renderedTriangles','renderedLines','shaderProgramCount','cameraFrameReason','cameraUserAdjusted','webglRendererClass','renderingIntent','renderLod']
def subset(d):return {k:d.get(k)for k in keys}
OBSERVE="""()=>{const canvas=document.querySelector('.three-canvas > canvas[aria-label]'),q={canvas,records:[],seen:new Set([canvas]),last:null};function record(){const all=[...document.querySelectorAll('.three-canvas > canvas[aria-label]')];for(const x of all)q.seen.add(x);const d=canvas.dataset,v={state:d.tenantConceptState??null,view:d.tenantConceptView??null,metrics:d.tenantConceptMetrics?JSON.parse(d.tenantConceptMetrics):null,depth:d.tenantDepthConcept?JSON.parse(d.tenantDepthConcept):null,same:all.length===1&&all[0]===canvas};const k=JSON.stringify(v);if(k!==q.last){q.last=k;q.records.push(v)}}q.observer=new MutationObserver(record);q.observer.observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['data-tenant-concept-state','data-tenant-concept-view','data-tenant-concept-metrics','data-tenant-depth-concept','aria-label']});record();window.__m7Audit=q}"""
def inspect_reveal_raster(shot,lay,detail):
 im=np.asarray(Image.open(shot).convert('RGB'));can=lay['canvas'];x0,x1=int(np.ceil(can['left'])),int(np.floor(can['right']));y0,y1=int(np.ceil(can['top'])),int(np.floor(can['bottom']));w,h=can['width'],can['height'];pixel_w,pixel_h=x1-x0,y1-y0;assert pixel_w>0 and pixel_h>0
 fl=src['levels'][0]['elevation'];eye=np.array([5.2,fl+1.6,12+distance_mm/1000]);t=next(v['thickness']for v in src['walls']if v['id']=='front-wall-authored');z0,z1=12-t/2,12+t/2;tan=np.tan(np.pi*vertical_fov/360)
 camera=detail['viewpoint']['camera'];assert np.max(np.abs(np.array(camera['eyeM'])-eye))<1e-8 and camera['verticalFovDeg']==vertical_fov and camera['stationMm']==2800 and camera['normalOffsetMm']==distance_mm and camera['cameraAutoFit'] is False
 aspect=camera['aspect'];assert abs(aspect-detail['actualCanvasAspect'])<1e-12
 xx=np.arange(x0,x1)[None,:]+.5-can['left'];yy=np.arange(y0,y1)[:,None]+.5-can['top']
 boxes=[('front-wall-station-start-jamb',(6,fl,z0),(6.2,fl+2.6,z1)),('front-wall-station-end-jamb',(4.2,fl,z0),(4.4,fl+2.6,z1)),('front-wall-lintel',(4.4,fl+2.1,z0),(6,fl+2.6,z1))]
 def slab(s,origin,lo,hi):
  with np.errstate(divide='ignore',invalid='ignore'):a=(lo-origin)/s;b=(hi-origin)/s
  inside=lo<=origin<=hi
  return np.where(s==0,-np.inf if inside else np.inf,np.minimum(a,b)),np.where(s==0,np.inf if inside else -np.inf,np.maximum(a,b))
 def classify(dx,dy):
  sx=(2*(xx+dx)/w-1)*tan*aspect;sy=(1-2*(yy+dy)/h)*tan;front=eye[2]-12;fx=eye[0]+sx*front;fy=eye[1]+sy*front
  portal=(fx>4.4)&(fx<6)&(fy>fl)&(fy<fl+2.1)
  panel=(fx>=0)&(fx<=8)&(fy>=fl)&(fy<=fl+2.6)&~portal
  with np.errstate(divide='ignore',invalid='ignore'):floor=(fl-eye[1])/sy
  floor_x=eye[0]+sx*floor;floor_z=eye[2]-floor
  floor_hit=(sy<0)&(floor>0)&(floor_x>=0)&(floor_x<=8)&(floor_z>=0)&(floor_z<=16)
  nearest=np.full((pixel_h,pixel_w),np.inf);role=np.zeros((pixel_h,pixel_w),np.uint8)
  for j,(_,lo,hi)in enumerate(boxes):
   nx,hx=slab(sx,eye[0],lo[0],hi[0]);ny,hy=slab(sy,eye[1],lo[1],hi[1]);nz,hz=eye[2]-hi[2],eye[2]-lo[2]
   first=np.maximum(np.maximum(nx,ny),nz);last=np.minimum(np.minimum(hx,hy),hz)
   # Original facade center-plane surfaces/floor can occlude the far half.
   # Later interior wall/ceiling are strictly behind all target boxes.
   valid=(first>0)&(first<=last)&(first<nearest)&(~panel|(first<=front))&(~floor_hit|(first<=floor))
   if j==0:face=np.where((first==nx)&(sx>0),1,4)
   elif j==1:face=np.where((first==nx)&(sx<0),2,4)
   else:face=np.where((first==ny)&(sy>0),3,4)
   nearest[valid]=first[valid];role[valid]=face[valid]
  return role
 center=classify(0,0);stable=np.ones((pixel_h,pixel_w),dtype=bool)
 for dx in (-1.5,0,1.5):
  for dy in (-1.5,0,1.5):stable &= classify(dx,dy)==center
 vis=np.ones((pixel_h,pixel_w),dtype=bool)
 for q in lay['overlays']:
  vis &= ~((xx+can['left']>=q['left']-2)&(xx+can['left']<=q['right']+2)&(yy+can['top']>=q['top']-2)&(yy+can['top']<=q['bottom']+2))
 region=im[y0:y1,x0:x1];wall=np.all(region==[238,233,221],axis=-1);counts={}
 for j,n in [(1,'start-jamb'),(2,'end-jamb'),(3,'lintel')]:
  sel=stable&vis&(center==j);N=int(sel.sum());matches=int((sel&wall).sum());counts[n]={'stable':N,'colorExact':matches,'pass':N>=100 and N==matches}
 roi=stable&vis&(center>0);outside=int((stable&vis&(center==0)&wall).sum())
 mask=np.zeros((pixel_h,pixel_w,3),np.uint8);mask[stable&vis&(center==1)]=[220,20,20];mask[stable&vis&(center==2)]=[20,220,20];mask[stable&vis&(center==3)]=[20,20,220];Image.fromarray(mask).save(out/'source-first-hit-mask.png')
 return {'scope':'public CSS screenshot source first-hit; no physical line of sight; normal camera differs from explicit concept, no B-vs-normal outside comparison claim','classes':counts,'pass':all(v['pass']for v in counts.values()) and outside==0,'outsideSourceColor':outside,'stableTarget':int(roi.sum())}
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/tmp/gk-chromium/chromium',args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'],headless=True)
 browser_context=b.new_context(viewport={'width':width,'height':height},device_scale_factor=1,accept_downloads=True);pg=browser_context.new_page();pg.set_default_timeout(18000);pg.on('pageerror',lambda e:r['errors'].append(str(e)));cdp=browser_context.new_cdp_session(pg)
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
 def ds():return canvas().evaluate("e=>({...e.dataset,canvasAriaBusy:e.getAttribute('aria-busy'),aria:e.getAttribute('aria-label'),role:e.getAttribute('role'),width:e.width,height:e.height})")
 def control():return pg.locator('[data-role="tenant-native-concept-control"]')
 def depth():return control().locator('[data-role="tenant-entrance-reveal-controls"]')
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
  labels={'json':'JSON','svg':'SVG図面','dxf':'DXF','csv':'什器表CSV','spec':'仕様根拠CSV'}
  before={ext:dl(label,'before.'+ext)for ext,label in labels.items()};loaded=json.loads(before['json'].read_text());ck('source actually imported',loaded['project']['tenantContext']==src['project']['tenantContext']and loaded['project']['tenantFrontageLayouts']==src['project']['tenantFrontageLayouts']and loaded['walls']==src['walls']and len(loaded['openings'])==len(src['openings'])and all(all(k in got and got[k]==v for k,v in want.items())for got,want in zip(loaded['openings'],src['openings'])));ck('exact authored ceiling source',loaded['ceilings']==src['ceilings']);ck('all authored fixtures exact',len(loaded['fixtures'])==len(src['fixtures']) and all(all(got.get(k)==v for k,v in want.items())for got,want in zip(loaded['fixtures'],src['fixtures'])));ck('exact authored canonical Near links',loaded['fixtureTypes']==src['fixtureTypes'] and loaded['assets']==src['assets'] and all(any(t['id']==f['fixtureTypeId'] and any(a['id']==t['assetModelId'] and a['byteLength'] in (184804,42424) for a in src['assets']) for t in src['fixtureTypes']) for f in src['fixtures']))
  if a.glb:before['glb']=dl('GLB 3Dモデル','before.glb')
  # Actual imported workspace can be split. Public tenant reference is plan-only.
  # Explicitly select the real 2D control and verify the canvas unmount and panel.
  if width<700:close_drawer()
  plan=pg.locator('button[data-group-value="plan"]');plan.click()
  tab('表示');panel=pg.locator('[data-role="tenant-context-panel"]');panel.wait_for(state='visible')
  ck('public plan reference reachable',canvas().count()==0 and panel.is_visible())
  toggle=panel.get_by_role('button',name='施設内テナント参照を表示',exact=True)
  if toggle.get_attribute('aria-pressed')=='false':toggle.click()
  ck('tenant reference publicly enabled',toggle.get_attribute('aria-pressed')=='true')
  panel.get_by_role('button',name=re.compile('^境界辺 e2、')).click()
  launch=pg.locator('[data-role="tenant-frontage-reference"]').get_by_role('button',name='既存3Dで選択辺を概念検証（試験）',exact=True)
  if width<700:close_drawer()
  pg.locator('button[data-group-value="viewing"]').click()
  if width<700:tab('表示')
  ck('viewing no canvas before launch',canvas().count()==0);launch.click();pg.locator('.panel-scrim').wait_for(state='hidden');canvas().wait_for();control().wait_for()
  quality=pg.get_by_role('button',name='3D描画品質',exact=True)
  if quality.count()==1 and quality.is_visible()and quality.is_enabled()and quality.get_attribute('aria-pressed')=='true':quality.click()
  normal=settle();r['normalBaseline']=normal;cap('normal-baseline')

  ck('old depth separate collapsed',control().locator('[data-role=tenant-depth-concept-controls]').get_attribute('open')is None)
  ck('M11 explicit default collapsed',depth().get_attribute('open')is None)
  if not strict(normal):r['status']='HOLD_NORMAL_BASELINE';raise RuntimeError('normal baseline absent; no concept attempt')
  depth().locator(':scope > summary').click();prep=depth().get_by_role('button',name='登録入口壁参考を準備',exact=True);go=depth().get_by_role('button',name='登録入口壁実WebGL検証を開始',exact=True)
  fields=['共用資料','正面負開口','登録入口壁・通路','登録内壁・通路','登録天井','station mm','共用側距離 mm','垂直視野']
  ck('all explicit blank and disabled',all(depth().get_by_label('入口壁参考 '+f,exact=True).input_value()==''for f in fields)and not prep.is_enabled()and not go.is_enabled());cap('blank')
  for f,v in zip(fields,['common','entry','front-passage-authored','passage','authored-ceiling','2800',str(distance_mm),str(vertical_fov)]):
   e=depth().get_by_label('入口壁参考 '+f,exact=True)
   if f in ('station mm','共用側距離 mm'):e.fill(v)
   else:e.select_option(v)
  ck('prepare explicit only',prep.is_enabled()and not go.is_enabled());ck('bounded horizontal',layout()['docWidth']<=width+2)
  cap('selected');prep.focus();pg.keyboard.press('Shift+Tab');pg.keyboard.press('Tab');n0=settle();ck('strict prior',strict(n0));l0=layout();p0=cap('normal-before');observe()
  prep.click();pg.wait_for_function("()=>['入口壁準備済み・未描画','HOLD','変更されました','確認できません'].some(x=>document.querySelector('[data-role=tenant-entrance-reveal-controls]')?.innerText.includes(x))",timeout=20000);cap('prepared');r['prepareText']=depth().inner_text()
  if a.case in negative:
   ck('negative source reason',negative[a.case] in r['prepareText'] and not go.is_enabled()and not ds().get('tenantConceptState') and subset(ds())==subset(n0));ck('negative no candidate submission',all(not x['state'] for x in records()['records']));r['status']='PASS_EXPECTED_SOURCE_HOLD'
  else:
   ck('prepared CPU only',go.is_enabled()and not ds().get('tenantConceptState'))
   depth().get_by_role('button',name='入口壁参考準備を取消',exact=True).click();ck('cancel explicit reprepare',not go.is_enabled()and prep.is_enabled()and not ds().get('tenantConceptState'))
   prep.click();pg.wait_for_function("()=>document.querySelector('[data-role=tenant-entrance-reveal-controls]')?.innerText.includes('入口壁準備済み・未描画')",timeout=20000)
   go.click();st,d1,txt=outcome();r['outcome']={'state':st,'dataset':d1,'text':txt,'observer':records()};cap('actual-'+st)
   if st!='pass':
    ck('runtime HOLD returned normal',st=='hold'and not ds().get('tenantConceptState') and strict(settle()));r['status']='HOLD_M11_RENDER'
   else:
    detail=json.loads(d1['tenantDepthConcept']);m11=json.loads(d1['tenantEntranceReveal']);m=m11['reference'];clip=m11['opaqueClip'];t=next(w['thickness']for w in src['walls']if w['id']=='front-wall-authored')
    ck('exact source dimensions and clip',m['frontWallId']=='front-wall-authored' and m['frontOpeningId']=='front-passage-authored' and m['wallThicknessMm']==round(t*1000) and m['aperture']=={'stationStartMm':2000,'stationEndMm':3600,'widthMm':1600,'heightMm':2100,'sillMm':0,'depthMm':round(t*1000),'mesh':None} and abs(m['netVolumeM3']-1.84*t)<1e-10 and [clip[k]for k in ('originalAreaMm2','removedAreaMm2','residualAreaMm2','oldTriangles','newTriangles')]==[12760000,1840000,10920000,6,2] and m['ceiling']['ceilingId']=='authored-ceiling')
    proof=json.loads(d1['tenantConceptMetrics']);q=proof['metrics'];roles=set(detail['expectedRoleIds']);ck('actual all role budget',d1.get('tenantConceptView')=='depth-entrance-reveal-explicit' and q['draws']==11 and q['triangles']==92 and len(roles)==11 and set(q['actualRoleIds'])==roles and {'front-wall-station-start-jamb','front-wall-station-end-jamb','front-wall-lintel','tenant-authored-ceiling-reference:authored-ceiling'}<=roles and q['glError']==0 and not q['contextLost'] and proof['frames']<=6 and proof['stableFrames']>=2 and proof['elapsedMs']<=3000 and not proof['hardwareCertification'])
    ck('normal source still same metrics and one canvas',subset(n0)==subset(d1)and records()['distinctCanvases']==1)
    ck('ordinary tools inert',pg.locator('.three-tools').evaluate('e=>e.inert')and pg.locator('.app-header').evaluate('e=>e.inert'))
    readout=control().locator('[data-role=tenant-depth-concept-readout] details');readout.locator('summary').click();ck('readout exact source thickness and limits',str(round(t*1000)) in readout.inner_text() and '実通行幅' in readout.inner_text());cap('readout');readout.locator('summary').click()
    shot=cap('actual-reference');detail['actualCanvasAspect']=d1['width']/d1['height'];r['activeRasterLayout']=layout();r['raster']=inspect_reveal_raster(shot,r['activeRasterLayout'],detail)
    rollback('m11',n0,p0,l0,'escape');ck('focus returned and no candidate metadata',pg.evaluate("()=>document.activeElement?.textContent?.includes('登録入口壁参考を準備')") and not ds().get('tenantEntranceReveal') and not go.is_enabled());r['status']='PASS_M11_PUBLIC_APP' if r['raster']['pass'] else 'HOLD_M11_VISUAL_ROI';cap('rollback')
  depth().locator(':scope > summary').click()
  # Restore normal workspace; only actual public exports (never forced click).
  if width<700:close_drawer()
  pg.locator('button[data-group-value="editing"]').click();pg.locator('button[data-group-value="plan"]').click();after={ext:dl(label,'after.'+ext)for ext,label in labels.items()}
  jb,ja=json.loads(before['json'].read_text()),json.loads(after['json'].read_text());ub,ua=jb.pop('updatedAt',None),ja.pop('updatedAt',None);r['jsonTimestampComparison']={'before':ub,'after':ua,'rawByteExact':before['json'].read_bytes()==after['json'].read_bytes()};ck('normal JSON except exact timestamp same',jb==ja)
  for ext in ('svg','dxf','csv','spec'):ck('normal '+ext+' raw byte same',before[ext].read_bytes()==after[ext].read_bytes())
  if a.glb:
   glb=dl('GLB 3Dモデル','after.glb');raw=glb.read_bytes();n=struct.unpack_from('<I',raw,12)[0];j=json.loads(raw[20:20+n]);ck('normal GLB no concept nodes',not any('TenantConcept_'in x.get('name','')or 'TenantDepth_'in x.get('name','')or x.get('extras',{}).get('tenantConceptOnly') for x in j['nodes']));ck('normal GLB raw exact',before['glb'].read_bytes()==raw)
  ck('no pageerrors',not r['errors'],r['errors'])
 except Exception as e:
  r['failure']=repr(e);r['traceback']=traceback.format_exc()
  if not r['status'].startswith('HOLD_')or r['status']=='HOLD_UNVERIFIED':r['status']='HOLD_TEST_OR_RUNTIME_FAILURE'
  try:cap('failure')
  except Exception:pass
 finally:
  (out/'receipt.json').write_text(json.dumps(r,ensure_ascii=False,indent=2)+'\n');browser_context.close();b.close();srv.shutdown();srv.server_close()
print(json.dumps({'case':a.case,'width':width,'status':r['status'],'checks':len(r['checks']),'failure':r.get('failure')},ensure_ascii=False))
raise SystemExit(0 if r['status'].startswith('PASS_')and 'failure'not in r else 2)
