"""Actual public app UI E2E. No renderer hooks/shims, forced policy, fixed clock,
fixture mutation, fake proof, source override, or native GPU claim."""
from pathlib import Path
import argparse,json,re,hashlib,http.server,socketserver,threading,time,base64,traceback,struct
from functools import partial
import numpy as np
from playwright.sync_api import sync_playwright
from PIL import Image
pa=argparse.ArgumentParser();pa.add_argument('dist',type=Path);pa.add_argument('--index-sha',required=True);pa.add_argument('--fixtures',required=True,type=Path);pa.add_argument('--out',required=True,type=Path);pa.add_argument('--width',type=int,choices=[1440,1281,390,320],required=True);pa.add_argument('--case',choices=['A-empty','B-empty','A-pair','B-pair','C-wall-pair','D-fixture-pair'],required=True);pa.add_argument('--glb',action='store_true');pa.add_argument('--checkout-glb',type=Path,required=True);pa.add_argument('--board-glb',type=Path,required=True);a=pa.parse_args()
dist=a.dist.resolve();out=a.out.resolve();out.mkdir(parents=True,exist_ok=False);sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest();assert sha(dist/'index.html')==a.index_sha
pins={'A-empty': '7ce3f95945496d4294ade2fcbd5c9c305adf921f5395318e22f78b2266188638', 'A-pair': '37403ad3b724d9d1215e4c2f455176d6d8be8d70c04b0bbd3b5b36706b89f2ac', 'B-empty': '5226ed17ebb574612fb2bf24b2b21313571f5c251b8b64b958fb2edf1c2e4255', 'B-pair': '15359b4a1ef83edd951e516daceb4496f341cfbf95b6e5edbb1938ba1053ded3', 'C-wall-pair': 'f82f6ee0a471dc083f91ffab85d17bf24533c3b2f2a2388494d537668a19b527', 'D-fixture-pair': '51843e11192abefcb62315973819afa3d1d747147afd840c507753955c16791a'}
fixture=a.fixtures/('m10-'+a.case+'.json');assert sha(fixture)==pins[a.case];src=json.loads(fixture.read_text());assert sha(a.checkout_glb)=='7c017e1125ccaf7f0e663d959675a641accf9cbfc354e3693bc18832323e83c1' and sha(a.board_glb)=='f48ddae2314eb708f4b21d6e6efef4bae4f31b1bb3c8fa9894f8363ff3b70bba';pair=a.case.endswith('-pair');negative=a.case.startswith(('C-','D-'));width=a.width;height={1440:900,1281:900,390:844,320:680}[width]
srv=socketserver.TCPServer(('127.0.0.1',0),partial(http.server.SimpleHTTPRequestHandler,directory=str(dist)));server_thread=threading.Thread(target=srv.serve_forever,daemon=True);server_thread.start()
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
 return last.get('key')==key and last.get('outcome')=='pass'and last.get('valid')is True and last.get('delta')==0 and last.get('prepared')==p and last.get('rendered')==q and num(d,'fastBuiltinRequestedCount',True)==num(d,'fastBuiltinReadyCount',True)==len(src['fixtures']) and num(d,'fastBuiltinFailedCount',True)==0 and num(d,'fastBuiltinBudgetSkippedCount',True)==0 and d.get('fastBuiltinBatchState') is None and (num(d,'drawCalls',True)or 0)>0 and (num(d,'renderedTriangles',True)or 0)>0 and (num(d,'shaderProgramCount',True)or 0)>0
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
def inspect_pair_raster(a0,b1,l0,l1,detail):
 level=src['levels'][0];wall=src['walls'][0];ctx=src['project']['tenantContext'];facade=src['project']['tenantFrontageLayouts'][0];entry=next(e for e in facade['elements']if e['id']=='entry')['rect']
 assert level['elevation']==1.2345 and wall['start']['y']==wall['end']['y']==9 and wall['thickness']==.12
 assert [(v['x'],v['y'])for v in ctx['vertices']]==[(0,0),(8,0),(8,12),(0,12)]
 c0,c1=l0['canvas'],l1['canvas'];assert all(abs(c0[k]-c1[k])<.01 for k in ('left','top','width','height'))
 x0,x1=int(np.ceil(c0['left'])),int(np.floor(c0['right']));y0,y1=int(np.ceil(c0['top'])),int(np.floor(c0['bottom']));W,H=c0['width'],c0['height'];w,h=x1-x0,y1-y0
 ox=x0+.5-c0['left'];oy=y0+.5-c0['top'];eye=np.array([5.2,level['elevation']+1.6,15.9]);cam=detail['viewpoint']['camera'];assert np.max(np.abs(np.array(cam['eyeM'])-eye))<1e-8 and cam['verticalFovDeg']==60
 aspect=cam['aspect'];assert abs(aspect-detail['actualCanvasAspect'])<1e-12;tan=np.tan(np.pi/6)
 originals=[(a.checkout_glb,'7c017e1125ccaf7f0e663d959675a641accf9cbfc354e3693bc18832323e83c1',30564,'authored-bl007',496),(a.board_glb,'f48ddae2314eb708f4b21d6e6efef4bae4f31b1bb3c8fa9894f8363ff3b70bba',22296,'authored-bl004',340)]
 triangles=[];roles=[];sku=[0];hashes={}
 for k,(path,expected,bsize,fixture_id,ntri)in enumerate(originals,1):
  g=path.read_bytes();assert hashlib.sha256(g).hexdigest()==expected and len(g)==bsize;hashes[fixture_id]=expected
  assert pair and not negative
  f=next(x for x in src['fixtures']if x['id']==fixture_id);assert len(src['fixtures'])==2
  expectedPose=(4.2,10,0)if k==1 else (5.65,9.35,0)
  assert (f['x'],f['y'],f['rotation'])==expectedPose and (f['width'],f['depth'],f['height'])==((1.2,.6,.9)if k==1 else(.926,.478,1.2))
  jl=struct.unpack_from('<I',g,12)[0];j=json.loads(g[20:20+jl]);bin=g[28+jl:];assert len(j['meshes'])==4 and all(not any(key in node for key in ['translation','rotation','scale','matrix'])for node in j['nodes'])
  def read(i,kind,fmt):
   q=j['accessors'][i];v=j['bufferViews'][q['bufferView']];n=struct.calcsize(fmt);assert q['type']==kind and v.get('byteStride',n)==n
   start=v.get('byteOffset',0)+q.get('byteOffset',0);return np.array([struct.unpack_from(fmt,bin,start+k*n)for k in range(q['count'])])
  total=0;c,s=[(1,0),(0,1),(-1,0),(0,-1)][f['rotation']//90];cx,cz=f['x']+f['width']/2,f['y']+f['depth']/2
  for m in j['meshes']:
   q=m['primitives'][0];v=read(q['attributes']['POSITION'],'VEC3','<fff').astype(np.float64);world=np.column_stack((cx+c*v[:,0]-s*v[:,2],level['elevation']+v[:,1],cz+s*v[:,0]+c*v[:,2]));idx=read(q['indices'],'SCALAR','<H').ravel().reshape(-1,3)
   roles.append(fixture_id+':'+m['name']);sku.append(k);triangles.extend((len(roles),t)for t in world[idx]);total+=len(idx)
  assert total==ntri
 if pair and not negative:assert len(triangles)==836 and min(t[:,2].min()for _,t in triangles)>9.06 and max(t[:,2].max()for _,t in triangles)<12
 sku=np.array(sku,dtype=np.uint8)
 def classified(dx,dy):
  nearest=np.full((h,w),np.inf);role=np.zeros((h,w),dtype=np.uint8)
  for k,t in triangles:
   d=eye[2]-t[:,2];assert np.all(d>0)
   u=W/2+(t[:,0]-eye[0])/d/(tan*aspect)*W/2;v=H/2-(t[:,1]-eye[1])/d/tan*H/2
   x0=max(0,int(np.floor(u.min()-dx-ox)));x1=min(w,int(np.ceil(u.max()-dx-ox))+1);y0=max(0,int(np.floor(v.min()-dy-oy)));y1=min(h,int(np.ceil(v.max()-dy-oy))+1)
   if x0>=x1 or y0>=y1:continue
   x,y=np.meshgrid(np.arange(x0,x1)+ox+dx,np.arange(y0,y1)+oy+dy)
   den=(v[1]-v[2])*(u[0]-u[2])+(u[2]-u[1])*(v[0]-v[2])
   if abs(den)<1e-12:continue
   b0=((v[1]-v[2])*(x-u[2])+(u[2]-u[1])*(y-v[2]))/den;b1=((v[2]-v[0])*(x-u[2])+(u[0]-u[2])*(y-v[2]))/den;b2=1-b0-b1
   with np.errstate(divide='ignore',invalid='ignore'):
    dep=1/(b0/d[0]+b1/d[1]+b2/d[2]);sy=(1-2*y/H)*tan;floor=(level['elevation']-eye[1])/sy
   sx=(2*x/W-1)*tan*aspect;frontD=eye[2]-12;fx=eye[0]+sx*frontD;fy=eye[1]+sy*frontD
   aperture=(fx>8-entry['endStationMm']/1000)&(fx<8-entry['startStationMm']/1000)&(fy>level['elevation'])&(fy<level['elevation']+entry['topFlMm']/1000)
   zbuf=nearest[y0:y1,x0:x1];rbuf=role[y0:y1,x0:x1];hit=(np.minimum(np.minimum(b0,b1),b2)>=0)&(dep>frontD)&aperture&((sy>=0)|(dep<=floor+1e-8))&(dep<zbuf);zbuf[hit]=dep[hit];rbuf[hit]=k
  return role
 vis=np.ones((h,w),bool);xx,yy=np.meshgrid(np.arange(x0,x1)+.5,np.arange(y0,y1)+.5)
 for q in l0['overlays']+l1['overlays']:vis&=~((xx>=q['left']-2)&(xx<=q['right']+2)&(yy>=q['top']-2)&(yy<=q['bottom']+2))
 A=np.asarray(Image.open(a0).convert('RGB'))[y0:y1,x0:x1];B=np.asarray(Image.open(b1).convert('RGB'))[y0:y1,x0:x1]
 central=classified(0,0);centerSku=sku[central];stableInside=centerSku>0;stableOutside=centerSku==0;stableRole=np.ones((h,w),bool);stableSku=np.ones((h,w),bool)
 for dx in (-1.5,0,1.5):
  for dy in (-1.5,0,1.5):
   q=classified(dx,dy);stableInside&=q>0;stableOutside&=q==0;stableRole&=q==central;stableSku&=sku[q]==centerSku
 changed=np.any(A!=B,axis=-1);outside=int((stableOutside&vis&changed).sum())
 counts={name:{'stableFirstHitPixels':int((stableRole&vis&(central==k)).sum()),'changedPixels':int((stableRole&vis&(central==k)&changed).sum())}for k,name in enumerate(roles,1)}
 checks={'no actual changed pixels outside stable silhouette':outside==0};bySku={}
 for k,name in [(1,'authored-bl007'),(2,'authored-bl004')]:
  mask=stableSku&vis&(centerSku==k);total=int(mask.sum());n=int((mask&changed).sum())
  white=sum(v['stableFirstHitPixels']for role,v in counts.items()if role.startswith(name+':')and not any(token in role for token in ('dark_fittings','silver_lock','Dark slit marks')))
  bySku[name]={'stableFirstHitPixels':total,'changedPixels':n,'meaningfulSurfacePixels':white}
  checks[name+' visible silhouette >=250']=total>=250;checks[name+' >=98% actual changed stable silhouette']=n>=.98*total;checks[name+' meaningful source surface >=100']=white>=100
 report={'scope':'both raw authenticated SKU triangles pair first hit through authored opening; inter-fixture occlusion; stable 1.5px silhouette masks, not physical visibility','checks':checks,'bySku':bySku,'outsideChanged':outside,'uncertainSilhouettePixels':int((~(stableInside|stableOutside)).sum()),'roles':counts,'pass':all(checks.values())}
 mask=np.zeros((h,w,3),np.uint8);mask[~(stableInside|stableOutside)]=[110,110,110];mask[stableSku&(centerSku==1)]=[20,205,220];mask[stableSku&(centerSku==2)]=[230,190,20];Image.fromarray(mask).save(out/'native-first-hit-mask.png')
 return report
def inspect_ceiling_raster(a0,b1,l0,l1,detail):
 c=src['ceilings'][0];level=src['levels'][0];fl=level['elevation'];wall=src['walls'][0]
 assert c['y']>wall['start']['y']+wall['thickness']/2 and c['y']+c['depth']<12 and all(f['height']<c['elevation'] for f in src['fixtures'])
 mat=next(m for m in src['materials']if m['id']==c['materialId']);assert mat['baseColor']=='#f5f3ed'
 c0,c1=l0['canvas'],l1['canvas'];assert all(abs(c0[k]-c1[k])<.01 for k in ('left','top','width','height'))
 x0,x1=int(np.ceil(c0['left'])),int(np.floor(c0['right']));y0,y1=int(np.ceil(c0['top'])),int(np.floor(c0['bottom']));W,H=c0['width'],c0['height'];w,h=x1-x0,y1-y0
 ox=x0+.5-c0['left'];oy=y0+.5-c0['top'];xx,yy=np.meshgrid(np.arange(w)+ox,np.arange(h)+oy)
 eye=np.array([5.2,fl+1.6,15.9]);cam=detail['viewpoint']['camera'];assert np.max(np.abs(np.array(cam['eyeM'])-eye))<1e-8 and cam['verticalFovDeg']==60
 aspect=cam['aspect'];assert abs(aspect-detail['actualCanvasAspect'])<1e-12;tan=np.tan(np.pi/6)
 lo=[c['x'],fl+c['elevation'],c['y']];hi=[c['x']+c['width'],fl+c['elevation']+c['thickness'],c['y']+c['depth']]
 def classify(dx,dy):
  sx=(2*(xx+dx)/W-1)*tan*aspect;sy=(1-2*(yy+dy)/H)*tan;sz=-np.ones_like(sx);near=[];far=[]
  for k,slope in enumerate((sx,sy,sz)):
   with np.errstate(divide='ignore',invalid='ignore'):v0=(lo[k]-eye[k])/slope;v1=(hi[k]-eye[k])/slope
   inside=lo[k]<=eye[k]<=hi[k]
   near.append(np.where(slope==0,-np.inf if inside else np.inf,np.minimum(v0,v1)));far.append(np.where(slope==0,np.inf if inside else -np.inf,np.maximum(v0,v1)))
  first=np.max(near,axis=0);last=np.min(far,axis=0);axis=np.argmax(near,axis=0)
  front=eye[2]-12;fx=eye[0]+sx*front;fy=eye[1]+sy*front;aperture=(fx>4.4)&(fx<6)&(fy>fl)&(fy<fl+2.1)
  valid=aperture&(first>front)&(first<=last)&np.isfinite(first)
  return np.where(valid,np.where(axis==1,np.where(sy>0,1,2),np.where(axis==0,3,4)),0).astype(np.uint8)
 center=classify(0,0);stable=np.ones((h,w),bool);outside=center==0
 for dx in (-1.5,0,1.5):
  for dy in (-1.5,0,1.5):
   q=classify(dx,dy);stable&=q==center;outside&=q==0
 vis=np.ones((h,w),bool);gx,gy=np.meshgrid(np.arange(x0,x1)+.5,np.arange(y0,y1)+.5)
 for q in l0['overlays']+l1['overlays']:vis&=~((gx>=q['left']-2)&(gx<=q['right']+2)&(gy>=q['top']-2)&(gy<=q['bottom']+2))
 A=np.asarray(Image.open(a0).convert('RGB'))[y0:y1,x0:x1];B=np.asarray(Image.open(b1).convert('RGB'))[y0:y1,x0:x1]
 changed=np.any(A!=B,axis=-1);color=np.all(B==[245,243,237],axis=-1);outsideN=int((outside&vis&changed).sum())
 counts={}
 for code,name in [(1,'underside'),(2,'top'),(3,'x-side'),(4,'z-side')]:
  k=stable&vis&(center==code);counts[name]={'stableFirstHitPixels':int(k.sum()),'exactDesignColorPixels':int((k&color).sum()),'changedPixels':int((k&changed).sum())}
 k=stable&vis&(center>0);checks={'underside-visible>=100':counts['underside']['stableFirstHitPixels']>=100,'all-stable-ceiling-exact-source-design-color':int((k&color).sum())==int(k.sum()),'at-least-98%-stable-ceiling-changed':int((k&changed).sum())>=.98*int(k.sum()),'outside-stable-pixel-change0':outsideN==0}
 mask=np.zeros((h,w,3),np.uint8);mask[~stable]=[100,100,100];mask[stable&vis&(center==1)]=[20,195,220];mask[stable&vis&(center>=2)]=[230,180,30];Image.fromarray(mask).save(out/'ceiling-first-hit-mask.png')
 return {'scope':'CSS pixels source AABB first hit through authored entrance, exact design colour, 1.5px boundary, measured visible controls only; not physical sightline','faces':counts,'outsideChanged':outsideN,'checks':checks,'overlayExcluded':int((~vis).sum()),'pass':all(checks.values())}
# all flows normal real-time clock; don't force internal state.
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
  labels={'json':'JSON','svg':'SVG図面','dxf':'DXF','csv':'什器表CSV','spec':'仕様根拠CSV'}
  before={ext:dl(label,'before.'+ext)for ext,label in labels.items()};loaded=json.loads(before['json'].read_text());ck('source actually imported',loaded['project']['tenantContext']==src['project']['tenantContext']and loaded['project']['tenantFrontageLayouts']==src['project']['tenantFrontageLayouts']and loaded['walls']==src['walls']and len(loaded['openings'])==len(src['openings'])and all(all(k in got and got[k]==v for k,v in want.items())for got,want in zip(loaded['openings'],src['openings'])));ck('exact authored ceiling source',loaded['ceilings']==src['ceilings']);ck('all authored fixtures exact',len(loaded['fixtures'])==len(src['fixtures']) and all(all(got.get(k)==v for k,v in want.items())for got,want in zip(loaded['fixtures'],src['fixtures'])));ck('exact authored canonical Near links',loaded['fixtureTypes']==src['fixtureTypes'] and loaded['assets']==src['assets'] and all(any(t['id']==f['fixtureTypeId'] and any(a['id']==t['assetModelId'] and a['byteLength'] in (184804,42424) for a in src['assets']) for t in src['fixtureTypes']) for f in src['fixtures']))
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
  if pair:ck('ordinary native Far original exact budget',num(normal,'fastBuiltinTriangles',True)==836 and num(normal,'fastBuiltinSourceTriangles',True)==836 and num(normal,'fastBuiltinDraws',True)==8 and num(normal,'fastBuiltinBytes',True)==52860,normal)
  # First preserve and exercise old fitted concept on desktop positive only.
  if width>=1281 and not negative:
   n0=settle();l0=layout();p0=cap('old-default-normal-before');observe();control().get_by_role('button',name='実WebGL概念検証を開始',exact=True).click();st,d1,txt=outcome();ck('old fitted still pass',st=='pass'and d1.get('tenantConceptView')=='front'and not d1.get('tenantDepthConcept'));m=json.loads(d1['tenantConceptMetrics']);ck('old fitted exact counts no depth roles',m['metrics']['draws']==3 and m['metrics']['triangles']==8 and 'actualRoleIds'not in m['metrics']);cap('old-default-concept');normal=rollback('old-default',n0,p0,l0)
  depth().locator(':scope > summary').click();ck('explicit controls blank',all(depth().get_by_label(k,exact=True).input_value()==''for k in ['内装参考 共用資料','内装参考 正面負開口','内装参考 登録内装壁・通路','内装参考 station mm','内装参考 共用側距離 mm','内装参考 垂直視野']))
  start=depth().get_by_role('button',name='内装奥行き実WebGL検証を開始',exact=True);ck('blank start disabled',not start.is_enabled());cap('depth-blank')
  if a.case not in pins:
   ck('missing/closed explicit HOLD no scene','HOLD'in depth().inner_text()and not start.is_enabled()and not ds().get('tenantConceptState'));cap(a.case+'-source-HOLD');r['status']='PASS_EXPECTED_SOURCE_HOLD'
  else:
   for label,val in [('内装参考 共用資料','common'),('内装参考 正面負開口','entry'),('内装参考 登録内装壁・通路','passage'),('内装参考 垂直視野','60')]:depth().get_by_label(label,exact=True).select_option(val)
   depth().get_by_label('内装参考 station mm',exact=True).fill('2800');depth().get_by_label('内装参考 共用側距離 mm',exact=True).fill('3900')
   ck('explicit start available',start.is_enabled());ck('no horizontal overflow',layout()['docWidth']<=width+2);cap('depth-explicit-selected')
   if width<=360:
    bounds=layout();card=bounds['overlays'][0];ck('idle depth card stays inside canvas',card['top']>=bounds['canvas']['top']-1 and card['bottom']<=bounds['canvas']['bottom']+1,bounds)
    scroll=depth().evaluate("e=>({nested:getComputedStyle(e).overflowY,owner:getComputedStyle(e.closest('[data-role=tenant-native-concept-control]')).overflowY})");ck('one bounded scroll owner',scroll['nested']=='visible' and scroll['owner']in('auto','scroll'),scroll)
   if not negative:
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
    ck('M7 old depth actual baseline pass',r['status']=='PASS_ACTUAL_APP_DEPTH_AND_ROLLBACK');M7shot=shot;M7layout=activeLayout;M7metrics=m
   if not negative:
    M10baseShot=M7shot;M10baseLayout=M7layout;M10baseMetrics=M7metrics
   if pair and not negative:
    fx=depth().locator('[data-role="tenant-roster-reference-controls"]');ck('M9 nested control default collapsed',fx.get_attribute('open')is None);fx.locator(':scope > summary').click()
    opt1=fx.get_by_label('2点実什器参考 対象登録什器 1',exact=True);opt2=fx.get_by_label('2点実什器参考 対象登録什器 2',exact=True);ck('M9 both choices blank',opt1.input_value()==opt2.input_value()=='')
    prep=fx.get_by_role('button',name='2点実什器参考を準備',exact=True);go=fx.get_by_role('button',name='2点実什器実WebGL検証を開始',exact=True)
    opt1.select_option('authored-bl007');opt2.select_option('authored-bl007');ck('duplicate choice cannot prepare',not prep.is_enabled()and not go.is_enabled());opt2.select_option('authored-bl004')
    ck('M9 explicit prep required',prep.is_enabled()and not go.is_enabled())
    prep.focus();pg.keyboard.press('Shift+Tab');pg.keyboard.press('Tab');ck('M9 keyboard target baseline',pg.evaluate("()=>document.activeElement?.textContent?.includes('2点実什器参考を準備')"))
    n0=settle();l0=layout();p0=cap('m9-normal-before');r['m9IdleText']=control().inner_text();observe()
    prep.click();pg.wait_for_function("()=>['2点準備済み・未描画','HOLD','実証できません','変更されました','確認できません'].some(x=>document.querySelector('[data-role=tenant-roster-reference-controls]')?.innerText.includes(x))",timeout=20000);r['m9PreparationText']=fx.inner_text();cap('m9-prepared')
    ck('M9 normal owned DFG prepare',go.is_enabled()and '2点準備済み・未描画'in fx.inner_text()and not ds().get('tenantConceptState') and strict(ds()) and subset(n0)==subset(ds()),r['m9PreparationText'])
    fx.get_by_role('button',name='2点参考準備を取消',exact=True).click();ck('M9 cancel ready requires prepare again',not go.is_enabled()and prep.is_enabled()and not ds().get('tenantConceptState'));cap('m9-preparation-cancelled')
    prep.click();pg.wait_for_function("()=>document.querySelector('[data-role=tenant-roster-reference-controls]')?.innerText.includes('2点準備済み・未描画')",timeout=20000);ck('M9 second explicit prepare',go.is_enabled()and not ds().get('tenantConceptState'))
    go.click();st,d1,txt=outcome();r['m9Outcome']={'state':st,'dataset':d1,'text':txt,'observer':records()};m9shot=cap('m9-'+st)
    ck('M9 actual pair lease',st=='pass'and d1.get('tenantConceptView')=='depth-roster-explicit')
    desc=json.loads(d1['tenantDepthConcept']);obs=records();first=next(x['metrics']for x in obs['records']if x['metrics']and x['metrics']['state']=='pass');m=first['metrics'];manifest=desc['rosterReference'];dfg=desc['dfg'];rows=manifest['roster']
    expected=roles|{'fixture-reference:authored-bl007:'+k for k in ('dark_fittings','silver_lock','white_melamine','white_paper')}|{'fixture-reference:authored-bl004:'+k for k in ('Dark slit marks and static adjusters','Opaque solid resin board','Powder coated steel frame and stages','Stage edge and panel retainer')}
    ck('M9 both originals current and DFG scope',[(f['fixtureId'],f['far']['sha256'],f['rotationDeg'],f['scale'],f['flMm'])for f in rows]==[('authored-bl007','7c017e1125ccaf7f0e663d959675a641accf9cbfc354e3693bc18832323e83c1',0,1,0),('authored-bl004','f48ddae2314eb708f4b21d6e6efef4bae4f31b1bb3c8fa9894f8363ff3b70bba',0,1,0)]and dfg['scope']=='existing-normal-renderer-dfg-only'and dfg['sha256']=='b41ba8e2bd29fa007dfbf034d4d58b853f378062183847846b1f6d228f2c7e79')
    ck('M9 sixteen actual roles / 884tri no added texture strict',m['draws']==16 and m['triangles']==884 and len(m['actualRoleIds'])==16 and set(m['actualRoleIds'])==expected and m['textures']==dfg['textureCount']and m['glError']==0 and not m['contextLost']and first['frames']<=6 and first['stableFrames']>=2 and first['elapsedMs']<=3000 and not first['hardwareCertification'])
    ck('M9 ordinary controls blocked / same canvas',subset(n0)==subset(d1)and obs['distinctCanvases']==1 and obs['currentSame']and pg.locator('.three-tools').evaluate('e=>e.inert')and pg.locator('.app-header').evaluate('e=>e.inert'))
    m9layout=layout();r['m9ActiveLayout']=m9layout;desc['actualCanvasAspect']=d1['width']/d1['height'];r['m9IndependentRawRaster']=inspect_pair_raster(M7shot,m9shot,M7layout,m9layout,desc)
    after=rollback('m9',n0,p0,l0,'escape');ck('M9 focus restored to prepare',pg.evaluate("()=>document.activeElement?.textContent?.includes('2点実什器参考を準備')"))
    ck('M9 idle control exact and reprepare',control().inner_text()==r['m9IdleText']and prep.is_enabled()and not go.is_enabled())
    ck('M9 independent both original triangle visibility',r['m9IndependentRawRaster']['pass'],r['m9IndependentRawRaster'])
    r['status']='PASS_M9_ACTUAL_APP_PAIR_AND_ROLLBACK'
    fx.locator(':scope > summary').click();ck('M9 disclosure closed before ceiling',fx.get_attribute('open')is None);cap('m9-disclosure-closed');M10baseShot=m9shot;M10baseLayout=m9layout;M10baseMetrics=m
   cx=depth().locator('[data-role="tenant-ceiling-reference-controls"]');ck('M10 nested control default collapsed',cx.get_attribute('open')is None);cx.locator(':scope > summary').click()
   opt=cx.get_by_label('登録天井参考 対象天井',exact=True);ck('M10 ceiling choice blank',opt.input_value()=='');prep=cx.get_by_role('button',name='登録天井参考を準備',exact=True);go=cx.get_by_role('button',name='登録天井実WebGL検証を開始',exact=True);ck('M10 default blank disabled',not prep.is_enabled()and not go.is_enabled())
   opt.select_option('authored-ceiling')
   if pair:
    o1=cx.get_by_label('登録天井参考 対象登録什器 1',exact=True);o2=cx.get_by_label('登録天井参考 対象登録什器 2',exact=True);ck('M10 explicit two choices blank',o1.input_value()==o2.input_value()==''and not prep.is_enabled())
    o1.select_option('authored-bl007');o2.select_option('authored-bl007');ck('M10 duplicate pair disabled',not prep.is_enabled());o2.select_option('authored-bl004')
   ck('M10 explicit prep only',prep.is_enabled()and not go.is_enabled())
   prep.focus();pg.keyboard.press('Shift+Tab');pg.keyboard.press('Tab');ck('M10 keyboard target baseline',pg.evaluate("()=>document.activeElement?.textContent?.includes('登録天井参考を準備')"))
   n0=settle();l0=layout();p0=cap('m10-normal-before');r['m10IdleText']=control().inner_text();observe()
   prep.click();pg.wait_for_function("()=>['登録天井準備済み・未描画','HOLD','実証できません','変更されました','確認できません'].some(x=>document.querySelector('[data-role=tenant-ceiling-reference-controls]')?.innerText.includes(x))",timeout=20000);r['m10PreparationText']=cx.inner_text();cap('m10-prepared')
   if negative:
    why='ceiling-common-or-wall-hold'if a.case.startswith('C')else'ceiling-fixture-volume-hold'
    ck('M10 source rejection exact pre-candidate',why in cx.inner_text()and not go.is_enabled()and not ds().get('tenantConceptState')and strict(ds())and subset(n0)==subset(ds()))
    r['status']='PASS_EXPECTED_SOURCE_HOLD'
   else:
    ck('M10 normal prep no scene',go.is_enabled()and '登録天井準備済み・未描画'in cx.inner_text()and not ds().get('tenantConceptState')and strict(ds())and subset(n0)==subset(ds()),r['m10PreparationText'])
    cx.get_by_role('button',name='登録天井参考準備を取消',exact=True).click();ck('M10 cancel ready requires reprepare',not go.is_enabled()and prep.is_enabled()and not ds().get('tenantConceptState'));cap('m10-cancelled')
    prep.click();pg.wait_for_function("()=>document.querySelector('[data-role=tenant-ceiling-reference-controls]')?.innerText.includes('登録天井準備済み・未描画')",timeout=20000);ck('M10 second explicit prep',go.is_enabled()and not ds().get('tenantConceptState'))
    go.click();st,d1,txt=outcome();r['m10Outcome']={'state':st,'dataset':d1,'text':txt,'observer':records()};shot=cap('m10-'+st);ck('M10 actual explicit ceiling lease',st=='pass'and d1.get('tenantConceptView')=='depth-ceiling-explicit')
    desc=json.loads(d1['tenantDepthConcept']);obs=records();first=next(x['metrics']for x in obs['records']if x['metrics']and x['metrics']['state']=='pass');m=first['metrics'];c=desc['ceilingReference'];f=src['ceilings'][0]
    ck('M10 exact source geometry and dimensions',c['ceilingId']==f['id']and c['source']=={'xMm':3800,'zMm':9150,'widthMm':2900,'depthMm':2450,'undersideFlMm':f['elevation']*1000,'topFlMm':round((f['elevation']+.12)*1000),'thicknessMm':120,'levelDatumMm':1234.5}and c['material']['id']==f['materialId']and c['material']['baseColor']=='#f5f3ed'and c['expectedTriangles']==12)
    expected=set(M10baseMetrics['actualRoleIds'])|{'tenant-authored-ceiling-reference:'+f['id']}
    ck('M10 all exact old + slab role/draw/tri/texture',m['draws']==(17 if pair else 9)and m['triangles']==(896 if pair else 60)and len(m['actualRoleIds'])==len(expected)and set(m['actualRoleIds'])==expected and m['textures']==M10baseMetrics['textures']and m['glError']==0 and not m['contextLost']and first['frames']<=6 and first['stableFrames']>=2 and first['elapsedMs']<=3000 and not first['hardwareCertification'])
    if pair:ck('M10 exact existing normal DFG for both originals',desc['dfg']['scope']=='existing-normal-renderer-dfg-only'and desc['dfg']['sha256']=='b41ba8e2bd29fa007dfbf034d4d58b853f378062183847846b1f6d228f2c7e79'and desc['dfg']['textureCount']==m['textures']and [x['fixtureId']for x in c['roster']['roster']]==['authored-bl007','authored-bl004'])
    else:ck('M10 empty no added pair/DFG acquisition',c['roster']is None and 'dfg'not in desc)
    ck('M10 ordinary tools blocked/same canvas',subset(n0)==subset(d1)and obs['distinctCanvases']==1 and obs['currentSame']and pg.locator('.three-tools').evaluate('e=>e.inert')and pg.locator('.app-header').evaluate('e=>e.inert'))
    readout=control().locator('[data-role=tenant-depth-concept-readout] details');readout.locator('summary').click();ck('M10 visible source dimensions and limitations','登録天井：'in readout.inner_text()and str(int(f['elevation']*1000))in readout.inner_text()and '実材・施工・測光未認証'in readout.inner_text());cap('m10-readout');readout.locator('summary').click()
    shot=cap('m10-actual-pass');desc['actualCanvasAspect']=d1['width']/d1['height'];m10layout=layout();r['m10ActiveLayout']=m10layout;r['m10IndependentRawRaster']=inspect_ceiling_raster(M10baseShot,shot,M10baseLayout,m10layout,desc)
    after=rollback('m10',n0,p0,l0,'escape');ck('M10 focus restored to prepare',pg.evaluate("()=>document.activeElement?.textContent?.includes('登録天井参考を準備')"));ck('M10 idle control exact reprepare',control().inner_text()==r['m10IdleText']and prep.is_enabled()and not go.is_enabled())
    ck('M10 independent ceiling visible source color/ray and outside0',r['m10IndependentRawRaster']['pass'],r['m10IndependentRawRaster']);r['status']='PASS_M10_ACTUAL_APP_CEILING_AND_ROLLBACK'
   cx.locator(':scope > summary').click();depth().locator(':scope > summary').click();ck('M10 disclosure closed',depth().get_attribute('open')is None);cap('m10-disclosure-closed')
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
  (out/'receipt.json').write_text(json.dumps(r,ensure_ascii=False,indent=2)+'\n')
  cleanup={'scope':'runner-only resource shutdown, actual receipt unchanged','errors':[]}
  try:
   browser_context.close();cleanup['contextPagesClosed']=pg.is_closed() and len(browser_context.pages)==0
  except Exception as e:cleanup['errors'].append('context: '+repr(e))
  try:
   b.close();cleanup['browserDisconnected']=not b.is_connected()
  except Exception as e:cleanup['errors'].append('browser: '+repr(e))
  try:
   srv.shutdown();srv.server_close();server_thread.join(timeout=3);cleanup['serverStopped']=not server_thread.is_alive() and srv.socket.fileno()==-1
  except Exception as e:cleanup['errors'].append('server: '+repr(e))
  cleanup['pass']=not cleanup['errors']and all(cleanup.get(k) is True for k in ('contextPagesClosed','browserDisconnected','serverStopped'))
  (out/'cleanup.json').write_text(json.dumps(cleanup,ensure_ascii=False,indent=2)+'\n')
  assert cleanup['pass'],cleanup
print(json.dumps({'case':a.case,'width':width,'status':r['status'],'checks':len(r['checks']),'failure':r.get('failure')},ensure_ascii=False))
raise SystemExit(0 if r['status'].startswith('PASS_')and 'failure'not in r else 2)
