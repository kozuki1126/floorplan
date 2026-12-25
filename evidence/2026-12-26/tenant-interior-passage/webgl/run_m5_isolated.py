"""Actual standalone WebGL harness only. A0/B/A1 canvas snapshots with original strict program/time policy, no app guarantee or hardware GPU."""
from pathlib import Path
import argparse,json,base64,hashlib,traceback,io,urllib.request
import numpy as np
from PIL import Image
from playwright.sync_api import sync_playwright
p=argparse.ArgumentParser();p.add_argument('url');p.add_argument('--out',type=Path,required=True);p.add_argument('--cases',nargs='+',choices=['m5-openfront-depth'],default=['m5-openfront-depth']);a=p.parse_args();out=a.out;out.mkdir(parents=True,exist_ok=False);sha=lambda b:hashlib.sha256(b).hexdigest();PIN='659f1f3a018ff0e6e9c01dbb0e90c5e46b3e49433c992a3927f6739f46f886d4'
served=urllib.request.urlopen(a.url.rstrip('/')+'/m5-proof-input.json',timeout=15).read();assert sha(served)==PIN,'served numeric input mismatch'
r={'scope':'independent standalone actual WebGL; no app strict normal scene or native hardware certification, source concept only; preserve HOLD','driverSHA256':sha(Path(__file__).read_bytes()),'servedNumericInputSha256':sha(served),'visualPolicy':'Independent source pixel rays through authored facade aperture: each wall solid stable interior exact source color, true interior passage void unchanged, outside aperture control exact, A1 exact.','cases':{},'pass':True}
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/tmp/gk-chromium/chromium',headless=True,args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 for name in a.cases:
  sub=out/name;sub.mkdir();w,h=(320,720)if 'mobile'in name else(960,540);c=b.new_context(viewport={'width':w+20,'height':h+150});page=c.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)));rr={'case':name,'errors':errors};r['cases'][name]=rr
  try:
   page.goto(a.url.rstrip('/')+'/m5-proof.html?case='+name+f'&width={w}&height={h}');page.wait_for_function("['PASS','HOLD','EXPECTED-SOURCE-HOLD'].includes(document.querySelector('#proof-canvas')?.dataset.proofState)",timeout=45000);state=page.locator('#proof-canvas').get_attribute('data-proof-state');detail=page.evaluate('window.__corridorProof');rr['initialState']=state;rr['proof']=detail
   page.screenshot(path=str(sub/'actual-before-rollback.png'));raw=page.evaluate('window.__corridorPixels');files={}
   for k,v in (raw or {}).items():
    buf=base64.b64decode(v.split(',',1)[1]);(sub/(k+'-canvas.png')).write_bytes(buf);files[k]={'sha256':sha(buf),'bytes':len(buf)}
   rr['canvas']=files
   assert state=='PASS'and detail['result']=='PROVISIONAL_ISOLATED_CORRIDOR_SUBMISSION_ONLY'and detail['submissionPass']and not detail['pass']and detail['servedNumericInputSha256']==PIN and detail['frozenFacadeFloorCameraExact']and detail['allocatedRoleProofExact']and not errors,(state,detail.get('failure'),errors)
   # Do not apply a visual gate until after exact rollback, including HOLD.
   try:
    actualA=np.asarray(Image.open(sub/'A0-canvas.png').convert('RGB'));actualB=np.asarray(Image.open(sub/'B-canvas.png').convert('RGB'))
    assert actualA.shape==actualB.shape==(h,w,3)
    source=json.loads(served)['input'];doc=source['source'];wall=doc['walls'][0];opening=doc['openings'][0];level=doc['levels'][0];ctx=doc['project']['tenantContext'];layout=doc['project']['tenantFrontageLayouts'][0]
    assert wall['start']=={'x':1,'y':9}and wall['end']=={'x':7,'y':9}and wall['thickness']==.12 and wall['baseOffset']==0 and wall['height']==2.6 and opening['width']==1.4 and opening['height']==2.1 and opening['offset']==4.2 and opening['sillHeight']==0
    assert layout['id']=='demo-open-front'and all(e['kind']!='security-shutter'for e in layout['elements'])
    edge=next(e for e in ctx['edges']if e['id']==source['edgeId']);verts={v['id']:v for v in ctx['vertices']};start=verts[edge['startVertexId']];end=verts[edge['endVertexId']]
    assert start['x']==8 and end['x']==0 and start['y']==end['y']==12
    ent=next(e for e in layout['elements']if e['id']==source['frontEntranceId']);er=ent['rect'];assert ent['kind']=='entrance'
    ex0,ex1=8-er['endStationMm']/1000,8-er['startStationMm']/1000;fy0,fy1=level['elevation']+er['bottomFlMm']/1000,level['elevation']+er['topFlMm']/1000
    eye=np.array([5.2,level['elevation']+1.6,15.9]);camera=detail['camera']['camera'];assert np.max(np.abs(np.array(camera['eyeM'])-eye))<1e-9 and camera['verticalFovDeg']==60 and camera['aspect']==w/h and camera['stationMm']==2800
    assert detail['baselineManifest']['cameraProjectionMatrix']==detail['frozenFacadeFloorManifest']['cameraProjectionMatrix']and detail['baselineManifest']['cameraWorldMatrix']==detail['frozenFacadeFloorManifest']['cameraWorldMatrix']
    assert detail['A0']['draws']==4 and detail['A0']['triangles']==10 and detail['B']['draws']==7 and detail['B']['triangles']==46
    # Independent ray slab classification. Ray parameter = forward distance along -Z.
    # Explicit axis-aligned source only (no optical or real visibility assertion).
    tan=np.tan(np.pi/6);xx,yy=np.meshgrid(np.arange(w)+.5,np.arange(h)+.5);fl=level['elevation'];zfront=wall['start']['y']+wall['thickness']/2;zrear=wall['start']['y']-wall['thickness']/2
    xleft=wall['start']['x']+opening['offset']-opening['width']/2;xright=xleft+opening['width'];cells=[('left-jamb-wall',1,xleft,fl,fl+wall['height']),('right-jamb-wall',xright,7,fl,fl+wall['height']),('lintel-wall',xleft,xright,fl+opening['height'],fl+wall['height'])]
    def slab(slope,origin,lo,hi):
     with np.errstate(divide='ignore',invalid='ignore'):
      a=(lo-origin)/slope;b=(hi-origin)/slope
     return np.where(slope==0,np.where(lo<=origin<=hi,-np.inf,np.inf),np.minimum(a,b)),np.where(slope==0,np.where(lo<=origin<=hi,np.inf,-np.inf),np.maximum(a,b))
    def classify(dx,dy):
     sx=(2*(xx+dx)/w-1)*tan*(w/h);sy=(1-2*(yy+dy)/h)*tan
     df=eye[2]-12;xf,yf=eye[0]+sx*df,eye[1]+sy*df;front=(xf>ex0)&(xf<ex1)&(yf>fy0)&(yf<fy1)
     nearest=np.full((h,w),np.inf);roles=np.zeros((h,w),dtype=np.uint8)
     for j,(_,lo,hi,bt,top)in enumerate(cells,1):
      lx,hx=slab(sx,eye[0],lo,hi);ly,hy=slab(sy,eye[1],bt,top);enter=np.maximum(np.maximum(lx,ly),eye[2]-zfront);leave=np.minimum(np.minimum(hx,hy),eye[2]-zrear);valid=front&(enter<=leave)&(enter<nearest);nearest[valid]=enter[valid];roles[valid]=j
     a=eye[2]-zfront;b=eye[2]-zrear;aperture=front&(roles==0)
     for t in (a,b):
      x,y=eye[0]+sx*t,eye[1]+sy*t;aperture &= (x>xleft)&(x<xright)&(y>fl)&(y<fl+opening['height'])
     # 0 stable outside front, 1/2/3 positive solids, 4 true passage void,
     # 5 other source entrance rays not intersecting wall (e.g. below wall).
     return np.where(front,np.where(roles>0,roles,np.where(aperture,4,5)),0)
    center=classify(0,0);stable=np.ones((h,w),dtype=bool)
    # conservative 1.5px neighborhood excludes raster AA and source edge ties.
    for dx in (-1.5,0,1.5):
     for dy in (-1.5,0,1.5):stable &= classify(dx,dy)==center
    unchanged=np.all(actualA==actualB,axis=-1);color=tuple(bytes.fromhex(doc['materials'][0]['baseColor'][1:]));wallColor=np.all(actualB==color,axis=-1)
    checks={};counts={}
    for j,(role,*_) in enumerate(cells,1):
     mask=stable&(center==j);n=int(mask.sum());counts[role]={'stableRayPixels':n,'exactSourceColorPixels':int((mask&wallColor).sum()),'changedPixels':int((mask&~unchanged).sum())};checks[role]=n>=100 and bool(np.all(wallColor[mask]))and bool(np.all(~unchanged[mask]))
    for j,role in [(0,'outside-aperture-control'),(4,'true-passage-void'),(5,'other-aperture-rays')]:
     mask=stable&(center==j);n=int(mask.sum());counts[role]={'stableRayPixels':n,'unchangedPixels':int((mask&unchanged).sum())};checks[role]=n>=100 and bool(np.all(unchanged[mask]))
    # No source-color pixel outside any conservative predicted source-wall class,
    # except <=1.5px ambiguous edges. Verify whole output and explicit void.
    checks['no-source-color-outside-stable-wall']=not bool(np.any(wallColor&stable&np.isin(center,[0,4,5])))
    rr['independentRasterAudit']={'policy':'all stable source rays exact, 1.5px ambiguity band excluded only; local authored geometry not physical LOS','checks':checks,'counts':counts,'uncertainEdgePixels':int((~stable).sum()),'wallColor':color,'pass':all(checks.values())}
    visual=all(checks.values());rr['submissionOnlyProvisional']=True
   except Exception as rasterError:
    visual=False;rr["independentRasterAudit"]={"pass":False,"error":repr(rasterError),"traceback":traceback.format_exc()}

   # Always attempt rollback even if visual criterion fails; preserve B evidence.
   page.get_by_role('button',name='元の開口参考へ戻る（通常アプリではない）',exact=True).click();page.wait_for_function("['ROLLED-BACK','HOLD'].includes(document.querySelector('#proof-canvas')?.dataset.proofState)");detail=page.evaluate('window.__corridorProof');rr['proof']=detail;rr['finalState']=page.locator('#proof-canvas').get_attribute('data-proof-state');page.screenshot(path=str(sub/'actual-after-rollback.png'));v=page.evaluate('window.__corridorPixels.A1');buf=base64.b64decode(v.split(',',1)[1]);(sub/'A1-canvas.png').write_bytes(buf);files['A1']={'sha256':sha(buf),'bytes':len(buf)};fields=['draws','triangles','lines','points','programs','textures','geometries','glError','contextLost'];exact=all(detail['A0'][k]==detail['A1'][k]for k in fields);rr['independentA1Exact']=exact
   assert rr['finalState']=='ROLLED-BACK'and detail['result']=='PASS_ISOLATED_CORRIDOR_SUBMISSION_AND_ROLLBACK_ONLY'and detail['rollback']=='PASS_ISOLATED_EXACT'and detail['pass']and exact and detail['A1']['glError']==0 and not detail['A1']['contextLost'] and files['A0']==files['A1']and not errors;rr['submissionAndRollbackPass']=True;assert visual,'VISUAL HOLD: independent depth/aperture raster disagrees; submission+rollback only';rr['pass']=True
  except Exception as e:rr['pass']=False;r['pass']=False;rr['failure']=repr(e);rr['traceback']=traceback.format_exc();
  finally:(sub/'receipt.json').write_text(json.dumps(rr,ensure_ascii=False,indent=2));c.close()
 b.close()
(out/'isolated-actual-receipt.json').write_text(json.dumps(r,ensure_ascii=False,indent=2));print(json.dumps({'pass':r['pass'],'cases':{k:{'pass':v['pass'],'state':v.get('initialState'),'failure':v.get('failure')}for k,v in r['cases'].items()}},ensure_ascii=False));raise SystemExit(0 if r['pass']else 2)
