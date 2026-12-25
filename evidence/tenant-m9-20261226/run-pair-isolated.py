"""M9 isolated actual two-authored-original Far proof. Distinct A/B
layouts and C/D expected source HOLD. Not app, hardware, optical or safety."""
from pathlib import Path
import argparse,json,base64,hashlib,traceback,struct,urllib.request
import numpy as np
from PIL import Image
from playwright.sync_api import sync_playwright
p=argparse.ArgumentParser();p.add_argument('url');p.add_argument('--out',type=Path,required=True);p.add_argument('--mode',choices=['cold','warm'],required=True);p.add_argument('--layout',choices=['A','B','C','D'],required=True);p.add_argument('--checkout-glb',type=Path,required=True);p.add_argument('--board-glb',type=Path,required=True);a=p.parse_args();out=a.out;out.mkdir(parents=True,exist_ok=False)
sha=lambda b:hashlib.sha256(b).hexdigest()
pins={'A':'a36450b7c03e32c498bd964fbfb992acb7a532252f333e4963a041af01ed7c5c','B':'d5671e18f6cbd2db9532a174624f0278ca2f6593311028821ceca16cf50c8152','C':'0c48b61e9750d7282fdf8adda5dd4ca00bd9319834ce7b09774153a2a7b6ed4a','D':'c0b8e17a1df7510ba89938c838860487d941ae9b9bd7aaa2d05a98f7b8125434'}
raw=urllib.request.urlopen(a.url.rstrip('/')+'/m9-source-fixtures/m9-'+a.layout+'.json',timeout=15).read();assert sha(raw)==pins[a.layout]
source=json.loads(raw);level=source['levels'][0];wall=source['walls'][0];ctx=source['project']['tenantContext'];facade=source['project']['tenantFrontageLayouts'][0];entry=next(e for e in facade['elements']if e['id']=='entry')['rect']
assert level['elevation']==1.2345 and wall['start']['y']==wall['end']['y']==9 and wall['thickness']==.12
assert [(v['x'],v['y'])for v in ctx['vertices']]==[(0,0),(8,0),(8,12),(0,12)]and entry=={'startStationMm':2000,'endStationMm':3600,'bottomFlMm':0,'topFlMm':2100}
originals=[(a.checkout_glb,'7c017e1125ccaf7f0e663d959675a641accf9cbfc354e3693bc18832323e83c1',30564,'authored-bl007',496),(a.board_glb,'f48ddae2314eb708f4b21d6e6efef4bae4f31b1bb3c8fa9894f8363ff3b70bba',22296,'authored-bl004',340)]
triangles=[];roles=[];sku=[0];hashes={}
for k,(path,expected,bsize,fixture_id,ntri)in enumerate(originals,1):
 g=path.read_bytes();assert sha(g)==expected and len(g)==bsize;hashes[fixture_id]=expected
 if a.layout in ('C','D'):continue
 f=next(x for x in source['fixtures']if x['id']==fixture_id);assert len(source['fixtures'])==2
 expectedPose=(4.2,10,0)if k==1 else (5.65,9.35,0)if a.layout=='A' else (5.55,9.48,90)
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
if a.layout in ('A','B'):assert len(triangles)==836 and min(t[:,2].min()for _,t in triangles)>9.06 and max(t[:,2].max()for _,t in triangles)<12
w,h=960,540;eye=np.array([5.2,level['elevation']+1.6,15.9]);tan=np.tan(np.pi/6);sku=np.array(sku,dtype=np.uint8)
# No camera auto-fit. Independent perspective rasterization of authenticated
# triangle projection, clip through exact authored opening and floor depth.
def classified(dx,dy):
 nearest=np.full((h,w),np.inf);role=np.zeros((h,w),dtype=np.uint8)
 for k,t in triangles:
  d=eye[2]-t[:,2];assert np.all(d>0)
  u=w/2+(t[:,0]-eye[0])/d/(tan*w/h)*w/2;v=h/2-(t[:,1]-eye[1])/d/tan*h/2
  x0=max(0,int(np.floor(u.min()-dx-.5)));x1=min(w,int(np.ceil(u.max()-dx-.5))+1);y0=max(0,int(np.floor(v.min()-dy-.5)));y1=min(h,int(np.ceil(v.max()-dy-.5))+1)
  if x0>=x1 or y0>=y1:continue
  x,y=np.meshgrid(np.arange(x0,x1)+.5+dx,np.arange(y0,y1)+.5+dy)
  den=(v[1]-v[2])*(u[0]-u[2])+(u[2]-u[1])*(v[0]-v[2])
  if abs(den)<1e-12:continue
  b0=((v[1]-v[2])*(x-u[2])+(u[2]-u[1])*(y-v[2]))/den;b1=((v[2]-v[0])*(x-u[2])+(u[0]-u[2])*(y-v[2]))/den;b2=1-b0-b1
  with np.errstate(divide='ignore',invalid='ignore'):
   dep=1/(b0/d[0]+b1/d[1]+b2/d[2]);sy=(1-2*y/h)*tan;floor=(level['elevation']-eye[1])/sy
  sx=(2*x/w-1)*tan*w/h;frontD=eye[2]-12;fx=eye[0]+sx*frontD;fy=eye[1]+sy*frontD
  aperture=(fx>8-entry['endStationMm']/1000)&(fx<8-entry['startStationMm']/1000)&(fy>level['elevation'])&(fy<level['elevation']+entry['topFlMm']/1000)
  zbuf=nearest[y0:y1,x0:x1];rbuf=role[y0:y1,x0:x1];hit=(np.minimum(np.minimum(b0,b1),b2)>=0)&(dep>frontD)&aperture&((sy>=0)|(dep<=floor+1e-8))&(dep<zbuf);zbuf[hit]=dep[hit];rbuf[hit]=k
 return role
r={'scope':'isolated actual SwiftShader, two exact authored Far references only','driverSha256':sha(Path(__file__).read_bytes()),'sourceSha256':sha(raw),'glbSha256':hashes,'layout':a.layout,'pass':False,'mode':a.mode}
errors=[];r['errors']=errors
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/tmp/gk-chromium/chromium',headless=True,args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']);c=b.new_context(viewport={'width':w+20,'height':h+150});page=c.new_page();page.on('pageerror',lambda e:errors.append(str(e)))
 def capture():
  files={}
  for k,v in (page.evaluate('window.__m8Pixels')or{}).items():
   buf=base64.b64decode(v.split(',',1)[1]);(out/(k+'-canvas.png')).write_bytes(buf);files[k]={'sha256':sha(buf),'bytes':len(buf)}
  return files
 try:
  page.goto(a.url.rstrip('/')+'/m9-pair-proof.html?mode='+a.mode+'&layout='+a.layout);page.wait_for_function("['PASS','HOLD','EXPECTED-SOURCE-HOLD'].includes(document.querySelector('#proof-canvas')?.dataset.proofState)",timeout=45000);state=page.locator('#proof-canvas').get_attribute('data-proof-state');r['initialState']=state;r['proof']=page.evaluate('window.__m8Proof');r['files']=capture();page.screenshot(path=str(out/'actual-before-rollback.png'))
  if a.layout in ('C','D'):
   proof=r['proof'];assert state=='EXPECTED-SOURCE-HOLD'and proof['pass']and proof['result']=='PASS_EXPECTED_SOURCE_HOLD'and proof['sourceExact']and proof['nativeParseCount']==0 and not proof['rendererAllocated'] and proof['reason']==('roster-fixture-overlap-or-contact-hold'if a.layout=='C'else'roster-current-level-complete-pair-hold')and not errors
   r['finalState']=state;r['pass']=True;r['negativeSourceAdmissionPass']=True
  else:
   proof=r['proof'];assert proof['mode']==a.mode and proof['layout']==a.layout and proof['baseSourceExact'] and proof['sourceExact']
   assert np.max(np.abs(np.array(proof['camera']['eye'])-eye))<1e-9 and proof['camera']['fov']==60 and proof['camera']['aspect']==w/h
   fp=proof['BTextureFingerprint'];assert fp['sourceExact'] and fp['liveHandle'] and fp['sha256']=='b41ba8e2bd29fa007dfbf034d4d58b853f378062183847846b1f6d228f2c7e79' and fp['byteLength']==1024
   assert proof['BFirstTextureObservation']['allEightMaterialUniformsSame'] and proof['BFirstTextureObservation']['sourceMaterialsTextureFree']
   fields=['draws','triangles','lines','points','programs','textures','geometries','glError','contextLost']
   if a.mode=='cold':
    last=proof['frames'][-1];assert state=='HOLD'and not proof['pass']and not proof['rollbackExact']and not last['countOk']and last['hookOk']and last['draws']==16 and last['triangles']==884 and last['textures']==1 and last['geometries']==24 and last['glError']==0 and not last['contextLost']
    assert proof['A0']['textures']==0 and proof['A1']['textures']==1 and all(proof['A0'][k]==proof['A1'][k]for k in fields if k!='textures') and r['files']['A0']==r['files']['A1'] and proof['A1TextureProvenance']['sameHandleAlive'] and not errors
    r['finalState']='HOLD';r['coldDiagnosticProvenancePass']=True;r['submissionRollbackPass']=False
   else:
    assert state=='PASS'and proof['result']=='PROVISIONAL_SUBMISSION_ONLY'and not proof['pass']and proof['warmPreflight']['fingerprint']['sourceExact'] and proof['warmAfterTemporaryDisposal']['sameLiveHandle'] and proof['BFirstTextureObservation']['warmIdentityExact']
    assert proof['A0']['draws']==8 and proof['A0']['triangles']==48 and proof['B']['draws']==16 and proof['B']['triangles']==884 and proof['B']['glError']==0 and not proof['B']['contextLost'] and proof['A0']['textures']==proof['B']['textures']==1
    page.get_by_role('button',name='什器なし参考へ戻る（通常アプリではない）',exact=True).click();page.wait_for_function("['ROLLED-BACK','HOLD'].includes(document.querySelector('#proof-canvas')?.dataset.proofState)");r['finalState']=page.locator('#proof-canvas').get_attribute('data-proof-state');r['proof']=page.evaluate('window.__m8Proof');r['files']=capture();page.screenshot(path=str(out/'actual-after-rollback.png'))
    assert r['finalState']=='ROLLED-BACK'and r['proof']['pass'] and r['proof']['rollbackExact'] and all(r['proof']['A0'][k]==r['proof']['A1'][k]for k in fields) and r['files']['A0']==r['files']['A1'] and r['proof']['A1TextureProvenance']['sameWarmHandle'] and not errors
    r['submissionRollbackPass']=True
   A=np.asarray(Image.open(out/'A0-canvas.png').convert('RGB'));B=np.asarray(Image.open(out/'B-canvas.png').convert('RGB'));assert A.shape==B.shape==(h,w,3)
   central=classified(0,0);centerSku=sku[central];stableInside=centerSku>0;stableOutside=centerSku==0;stableRole=np.ones((h,w),bool);stableSku=np.ones((h,w),bool)
   for dx in (-1.5,0,1.5):
    for dy in (-1.5,0,1.5):
     q=classified(dx,dy);stableInside&=q>0;stableOutside&=q==0;stableRole&=q==central;stableSku&=sku[q]==centerSku
   changed=np.any(A!=B,axis=-1);outside=int((stableOutside&changed).sum())
   counts={name:{'stableFirstHitPixels':int((stableRole&(central==k)).sum()),'changedPixels':int((stableRole&(central==k)&changed).sum())}for k,name in enumerate(roles,1)}
   checks={'no actual changed pixels outside stable silhouette':outside==0};bySku={}
   for k,name in [(1,'authored-bl007'),(2,'authored-bl004')]:
    mask=stableSku&(centerSku==k);total=int(mask.sum());n=int((mask&changed).sum())
    white=sum(v['stableFirstHitPixels']for role,v in counts.items()if role.startswith(name+':')and not any(token in role for token in ('dark_fittings','silver_lock','Dark slit marks')))
    bySku[name]={'stableFirstHitPixels':total,'changedPixels':n,'meaningfulSurfacePixels':white}
    checks[name+' visible silhouette >=250']=total>=250;checks[name+' >=98% actual changed stable silhouette']=n>=.98*total;checks[name+' meaningful source surface >=100']=white>=100
   r['independentRasterAudit']={'scope':'both raw authenticated SKU triangles pair first hit through authored opening; inter-fixture occlusion; stable 1.5px silhouette masks, not physical visibility','checks':checks,'bySku':bySku,'outsideChanged':outside,'uncertainSilhouettePixels':int((~(stableInside|stableOutside)).sum()),'roles':counts,'pass':all(checks.values())}
   mask=np.zeros((h,w,3),np.uint8);mask[~(stableInside|stableOutside)]=[110,110,110];mask[stableSku&(centerSku==1)]=[20,205,220];mask[stableSku&(centerSku==2)]=[230,190,20];Image.fromarray(mask).save(out/'native-first-hit-mask.png')
   assert all(checks.values()),'VISUAL HOLD; native submission/rollback alone do not prove both meaningful sources'
   r['pass']=a.mode=='warm'
   if a.mode=='cold':r['failure']='EXPECTED COLD RESOURCE HOLD: valid DFG provenance; baseline texture0→1 remains strict failure'
 except Exception as e:r['failure']=repr(e);r['traceback']=traceback.format_exc()
 finally:c.close();b.close()
(out/'receipt.json').write_text(json.dumps(r,ensure_ascii=False,indent=2));print(json.dumps({'pass':r['pass'],'state':r.get('finalState',r.get('initialState')),'failure':r.get('failure')},ensure_ascii=False));raise SystemExit(0 if r['pass']else 2)
