"""Independent CPU Canvas attribution only, no app, no WebGL, no source modifications."""
import argparse,base64,hashlib,http.server,socketserver,functools,threading,json,statistics,zipfile,traceback
from pathlib import Path
from playwright.sync_api import sync_playwright
p=argparse.ArgumentParser();p.add_argument('prepared',type=Path);p.add_argument('--chromium',type=Path,required=True);p.add_argument('--out',type=Path,required=True);a=p.parse_args()
out=a.out.resolve();out.mkdir(parents=True,exist_ok=False)
assert hashlib.sha256(a.chromium.resolve().read_bytes()).hexdigest()=='78af8b346e62fd075f14f898754c867a217302095cac0efb5560f9307aff3121'
sha=lambda x:hashlib.sha256(x).hexdigest()
m=json.loads((a.prepared/'manifest.json').read_text())
assert m['status']=='SOURCE_EXTRACTED_NOT_RUN' and m['sourceSha256']=='6660f1d71038fb67189fd12ccdcb01620e92cf29e240d77213d8e245bafc4bfb' and m['reversibleInstrumentation'] and m['markBound']==40
for arm in ('A','B'):assert sha((a.prepared/(arm+'.mjs')).read_bytes())==m['code'][arm]['sha256']
assert sha((a.prepared/'index.html').read_bytes())==m['htmlSha256']
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*_):pass
srv=socketserver.TCPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(a.prepared.resolve())))
threading.Thread(target=srv.serve_forever,daemon=True).start()
report={'scope':'standalone exact Canvas attribution only. Not app scene timing, no native/GL/clip proof','source':m,'browserLauncher':str(a.chromium.resolve()),'browserLauncherSha256':sha(a.chromium.resolve().read_bytes()),'cases':[],'outcome':'DIAGNOSTIC_HOLD'}
def durations(marks):
 d={}
 for mark in marks:
  assert mark['name'] not in d
  d[mark['name']]=float(mark['ms'])
 assert len(d)==38,sorted(d)
 vals=list(d.values());assert vals==sorted(vals)
 pairs={'cacheCheck':('cache.check.begin','cache.check.end'),'canvasSetup':('floor.canvas.setup.begin','floor.canvas.setup.end'),'paintAllocate':('paint.image.allocate.begin','paint.image.allocate.end'),'seedPixels':('paint.seed.pixels.begin','paint.seed.pixels.end'),'put3':('paint.put3.begin','paint.put3.end'),'gradient46':('paint.gradient46.begin','paint.gradient46.end'),'normalRead':('normal.read.begin','normal.read.end'),'normalAllocate':('normal.allocate.begin','normal.allocate.end'),'normalPixels':('normal.pixels.begin','normal.pixels.end'),'normalPut':('normal.put.begin','normal.put.end'),'cacheCommit':('cache.commit.begin','cache.commit.end')}
 for i,role in enumerate(('color','height','roughness','normal')):
  pairs[role+'SeamRead']=(f'seam.{i}.read.begin',f'seam.{i}.read.end-blend.begin')
  pairs[role+'SeamBlend']=(f'seam.{i}.read.end-blend.begin',f'seam.{i}.blend.end-put.begin')
  pairs[role+'SeamPut']=(f'seam.{i}.blend.end-put.begin',f'seam.{i}.put.end')
 return {name:d[end]-d[start] for name,(start,end) in pairs.items()}
try:
 with zipfile.ZipFile(out/'raw-rgba.zip','w',compression=zipfile.ZIP_DEFLATED,compresslevel=4)as z:
  with sync_playwright()as pw:
   for pair in range(3):
    for arm in ('A0','B','A1'):
     browser=pw.chromium.launch(executable_path=str(a.chromium.resolve()),headless=True,args=['--no-sandbox','--disable-dev-shm-usage'])
     try:
      ctx=browser.new_context(viewport={'width':1440,'height':900},device_scale_factor=1)
      page=ctx.new_page();errors=[]
      page.on('pageerror',lambda e:errors.append(str(e)))
      page.goto(f'http://127.0.0.1:{srv.server_address[1]}/?arm='+('B'if arm=='B'else'A'))
      page.wait_for_function('typeof window.runCold==="function"',timeout=15000)
      result=page.evaluate('window.runCold()')
      assert not errors,errors
      assert result['marking']==(arm=='B') and result['seamCount']==(4 if arm=='B'else 0)
      assert result['cacheSize']==1 and result['cacheIdentity'] and result['worldSize']==2.4 and result['bumpScale']==.008 and result['normalScale']==.2
      assert set(result['maps'])=={'color','height','roughness','normal'}
      for role,meta in result['maps'].items():
       rgba=base64.b64decode(meta.pop('b64'),validate=True);assert meta['width']==meta['height']==512 and len(rgba)==512*512*4 and sha(rgba)==meta['sha256']
       z.writestr(f'{pair+1}/{arm}/{role}.rgba',rgba)
      phases=durations(result['marks']) if arm=='B'else {}
      case={**result,'pair':pair+1,'arm':arm,'browserVersion':browser.version,'phaseDurationsMs':phases}
      if phases:case['unattributedMs']=result['elapsedMs']-sum(phases.values())
      report['cases'].append(case)
     finally:
      browser.close()
     (out/'receipt.json').write_text(json.dumps(report,ensure_ascii=False,indent=2))
 assert len(report['cases'])==9 and len({c['browserVersion']for c in report['cases']})==1
 baseline=[c for c in report['cases']if c['arm']!='B'];obs=[c for c in report['cases']if c['arm']=='B']
 first=report['cases'][0]['maps'];report['allMapBytesExact']=all(c['maps']==first for c in report['cases'])
 assert report['allMapBytesExact'],'RGBA hash mismatch'
 ma=statistics.median(c['elapsedMs']for c in baseline);mb=statistics.median(c['elapsedMs']for c in obs)
 report['wholeMedianMs']={'A':ma,'B':mb};report['observerCalibrationPass']=mb<=1.10*ma+5
 report['phaseMediansMs']={k:statistics.median(c['phaseDurationsMs'][k]for c in obs)for k in obs[0]['phaseDurationsMs']}
 ranked=[max(c['phaseDurationsMs'],key=c['phaseDurationsMs'].get)for c in obs]
 report['topPhaseByPair']=ranked;report['pureDominantSelection']=None
 if len(set(ranked))==1 and ranked[0]in ('seedPixels','normalPixels'):
  v=report['phaseMediansMs'][ranked[0]]
  if report['observerCalibrationPass'] and (v>=50 or (mb>0 and v/mb>=.30)):report['pureDominantSelection']=ranked[0]
 report['outcome']='DIAGNOSTIC_MAP_PARITY_ONLY'if report['observerCalibrationPass']else'DIAGNOSTIC_HOLD_OBSERVER_OVERHEAD'
 # Even when attribution meets bounds no production change is approved; program/scene gate not tested.
except Exception:
 report['error']=traceback.format_exc()
finally:
 srv.shutdown();srv.server_close();(out/'receipt.json').write_text(json.dumps(report,ensure_ascii=False,indent=2))
print(report['outcome']);raise SystemExit(0 if report['outcome']=='DIAGNOSTIC_MAP_PARITY_ONLY'else 2)
