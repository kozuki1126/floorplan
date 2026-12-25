"""Independent isolated actual M8 A0/B/A1. Native original Far ray mask;
not app, not hardware, not physical visibility or optical approval."""
from pathlib import Path
import argparse,json,base64,hashlib,traceback,struct,urllib.request
import numpy as np
from PIL import Image
from playwright.sync_api import sync_playwright
p=argparse.ArgumentParser();p.add_argument('url');p.add_argument('--out',type=Path,required=True);p.add_argument('--mode',choices=['cold','warm'],required=True);p.add_argument('--glb',type=Path,required=True);a=p.parse_args();out=a.out;out.mkdir(parents=True,exist_ok=False)
sha=lambda b:hashlib.sha256(b).hexdigest()
PIN='3246968ab5317d6ea188c9235cec3335a7b53dbb94659109d0660f310f981afc'
raw=urllib.request.urlopen(a.url.rstrip('/')+'/m8-proof-input.json',timeout=15).read();assert sha(raw)==PIN
g=a.glb.read_bytes();assert sha(g)=='7c017e1125ccaf7f0e663d959675a641accf9cbfc354e3693bc18832323e83c1' and len(g)==30564
jlen=struct.unpack_from('<I',g,12)[0];j=json.loads(g[20:20+jlen]);bin=g[28+jlen:];doc=json.loads(raw)
source=doc['source'];f=source['fixtures'][0];level=source['levels'][0];wall=source['walls'][0];ctx=source['project']['tenantContext'];layout=source['project']['tenantFrontageLayouts'][0];entry=next(e for e in layout['elements']if e['id']=='entry')['rect']
assert len(source['fixtures'])==1 and f['id']==doc['fixtureId'] and f['rotation']==0 and (f['x'],f['y'],f['width'],f['depth'],f['height'])==(4.2,10,1.2,.6,.9)
assert level['elevation']==1.2345 and wall['start']['y']==wall['end']['y']==9 and wall['thickness']==.12
assert [(v['x'],v['y']) for v in ctx['vertices']]==[(0,0),(8,0),(8,12),(0,12)] and entry=={'startStationMm':2000,'endStationMm':3600,'bottomFlMm':0,'topFlMm':2100}
assert len(j['meshes'])==4 and all(not any(k in node for k in ['translation','rotation','scale','matrix']) for node in j['nodes'])
def read(i,kind,fmt):
 q=j['accessors'][i];v=j['bufferViews'][q['bufferView']];n=struct.calcsize(fmt);assert q['type']==kind and v.get('byteStride',n)==n
 start=v.get('byteOffset',0)+q.get('byteOffset',0);return np.array([struct.unpack_from(fmt,bin,start+k*n) for k in range(q['count'])])
triangles=[];roles=[]
for k,m in enumerate(j['meshes'],1):
 q=m['primitives'][0];v=read(q['attributes']['POSITION'],'VEC3','<fff').astype(np.float64)+np.array([f['x']+f['width']/2,level['elevation'],f['y']+f['depth']/2]);idx=read(q['indices'],'SCALAR','<H').ravel().reshape(-1,3)
 roles.append(m['name']);triangles.extend((k,t) for t in v[idx])
assert len(triangles)==496 and min(t[:,2].min()for _,t in triangles)>9.06 and max(t[:,2].max()for _,t in triangles)<12
w,h=960,540;eye=np.array([5.2,level['elevation']+1.6,15.9]);tan=np.tan(np.pi/6)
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
r={'scope':'isolated actual SwiftShader, native Far single selected fixture reference only','driverSha256':sha(Path(__file__).read_bytes()),'sourceSha256':sha(raw),'glbSha256':sha(g),'pass':False,'mode':a.mode}
errors=[];r['errors']=errors
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/tmp/gk-chromium/chromium',headless=True,args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']);c=b.new_context(viewport={'width':w+20,'height':h+150});page=c.new_page();page.on('pageerror',lambda e:errors.append(str(e)))
 def capture():
  files={}
  for k,v in (page.evaluate('window.__m8Pixels')or{}).items():
   buf=base64.b64decode(v.split(',',1)[1]);(out/(k+'-canvas.png')).write_bytes(buf);files[k]={'sha256':sha(buf),'bytes':len(buf)}
  return files
 try:
  page.goto(a.url.rstrip('/')+'/m8-lut-proof.html?mode='+a.mode);page.wait_for_function("['PASS','HOLD'].includes(document.querySelector('#proof-canvas')?.dataset.proofState)",timeout=45000);state=page.locator('#proof-canvas').get_attribute('data-proof-state');r['initialState']=state;r['proof']=page.evaluate('window.__m8Proof');r['files']=capture();page.screenshot(path=str(out/'actual-before-rollback.png'))
  proof=r['proof'];assert proof['mode']==a.mode and proof['baseSourceExact'] and proof['sourceExact']
  assert np.max(np.abs(np.array(proof['camera']['eye'])-eye))<1e-9 and proof['camera']['fov']==60 and proof['camera']['aspect']==w/h
  fp=proof['BTextureFingerprint'];assert fp['sourceExact'] and fp['liveHandle'] and fp['sha256']=='b41ba8e2bd29fa007dfbf034d4d58b853f378062183847846b1f6d228f2c7e79' and fp['byteLength']==1024
  assert proof['BFirstTextureObservation']['allFourMaterialUniformsSame'] and proof['BFirstTextureObservation']['sourceMaterialsTextureFree']
  fields=['draws','triangles','lines','points','programs','textures','geometries','glError','contextLost']
  if a.mode=='cold':
   last=proof['frames'][-1];assert state=='HOLD'and not proof['pass']and not proof['rollbackExact']and not last['countOk']and last['hookOk']and last['draws']==12 and last['triangles']==544 and last['textures']==1 and last['geometries']==20 and last['glError']==0 and not last['contextLost']
   assert proof['A0']['textures']==0 and proof['A1']['textures']==1 and all(proof['A0'][k]==proof['A1'][k]for k in fields if k!='textures') and r['files']['A0']==r['files']['A1'] and proof['A1TextureProvenance']['sameHandleAlive'] and not errors
   r['finalState']='HOLD';r['coldDiagnosticProvenancePass']=True;r['submissionRollbackPass']=False
  else:
   assert state=='PASS'and proof['result']=='PROVISIONAL_SUBMISSION_ONLY'and not proof['pass']and proof['warmPreflight']['fingerprint']['sourceExact'] and proof['warmAfterTemporaryDisposal']['sameLiveHandle'] and proof['BFirstTextureObservation']['warmIdentityExact']
   assert proof['A0']['draws']==8 and proof['A0']['triangles']==48 and proof['B']['draws']==12 and proof['B']['triangles']==544 and proof['B']['glError']==0 and not proof['B']['contextLost'] and proof['A0']['textures']==proof['B']['textures']==1
   page.get_by_role('button',name='什器なし参考へ戻る（通常アプリではない）',exact=True).click();page.wait_for_function("['ROLLED-BACK','HOLD'].includes(document.querySelector('#proof-canvas')?.dataset.proofState)");r['finalState']=page.locator('#proof-canvas').get_attribute('data-proof-state');r['proof']=page.evaluate('window.__m8Proof');r['files']=capture();page.screenshot(path=str(out/'actual-after-rollback.png'))
   assert r['finalState']=='ROLLED-BACK'and r['proof']['pass'] and r['proof']['rollbackExact'] and all(r['proof']['A0'][k]==r['proof']['A1'][k]for k in fields) and r['files']['A0']==r['files']['A1'] and r['proof']['A1TextureProvenance']['sameWarmHandle'] and not errors
   r['submissionRollbackPass']=True
  A=np.asarray(Image.open(out/'A0-canvas.png').convert('RGB'));B=np.asarray(Image.open(out/'B-canvas.png').convert('RGB'));assert A.shape==B.shape==(h,w,3)
  central=classified(0,0);stableInside=central>0;stableOutside=central==0;stableRole=np.ones((h,w),dtype=bool)
  for dx in (-1.5,0,1.5):
   for dy in (-1.5,0,1.5):
    q=classified(dx,dy);stableInside&=q>0;stableOutside&=q==0;stableRole&=q==central
  changed=np.any(A!=B,axis=-1);total=int(stableInside.sum());n=int((stableInside&changed).sum());outside=int((stableOutside&changed).sum())
  counts={name:{'stableFirstHitPixels':int((stableRole&(central==k)).sum()),'changedPixels':int((stableRole&(central==k)&changed).sum())}for k,name in enumerate(roles,1)}
  checks={'meaningful native silhouette >=250 stable visible pixels':total>=250,'at least 98% actual changed within stable silhouette':n>=.98*total,'no actual changed pixels outside stable silhouette':outside==0,'native white surface visible':sum(counts[x]['stableFirstHitPixels']for x in ('white_melamine','white_paper'))>=100}
  r['independentRasterAudit']={'scope':'raw authenticated native triangles first hit through authored aperture; boundary 1.5px stable masks; not physical visibility','checks':checks,'insideStable':total,'insideChanged':n,'outsideChanged':outside,'uncertainSilhouettePixels':int((~(stableInside|stableOutside)).sum()),'roles':counts,'pass':all(checks.values())}
  Image.fromarray(np.where(stableInside,255,np.where(stableOutside,0,110)).astype(np.uint8)).save(out/'native-first-hit-mask.png')
  assert all(checks.values()),'VISUAL HOLD; native submission/rollback alone do not prove meaningful view'
  r['pass']=a.mode=='warm'
  if a.mode=='cold':r['failure']='EXPECTED COLD RESOURCE HOLD: valid DFG provenance; baseline texture0→1 remains strict failure'
 except Exception as e:r['failure']=repr(e);r['traceback']=traceback.format_exc()
 finally:c.close();b.close()
(out/'receipt.json').write_text(json.dumps(r,ensure_ascii=False,indent=2));print(json.dumps({'pass':r['pass'],'state':r.get('finalState',r.get('initialState')),'failure':r.get('failure')},ensure_ascii=False));raise SystemExit(0 if r['pass']else 2)
