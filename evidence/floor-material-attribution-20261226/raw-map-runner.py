"""Pure actual Canvas 2D A/B/A. Root-approved quiet CPU slot only, no Vite/WebGL."""
from pathlib import Path
import json,hashlib,sys,threading,http.server,socketserver,statistics,os
from functools import partial
from playwright.sync_api import sync_playwright
root=Path(sys.argv[1]).resolve();out=Path(sys.argv[2]).resolve();out.mkdir(parents=True,exist_ok=False)
manifest=json.loads((root/'manifest.json').read_text())
sourceProof={key:hashlib.sha256((root/(key+'.js')).read_bytes()).hexdigest()==manifest[key]['jsSha256']for key in ('A','B')};assert all(sourceProof.values())
class Silent(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
srv=socketserver.TCPServer(('127.0.0.1',0),partial(Silent,directory=str(root)))
threading.Thread(target=srv.serve_forever,daemon=True).start()
r={'scope':'Actual CPU Canvas 2D maps only; no WebGL, no app scene, no render gate certification','sourceManifest':manifest,'errors':[],'cases':[]}
finishList=['concrete'];repeats=1
try:
 with sync_playwright() as p:
  for phase,key in [('A1','A'),('B','B'),('A2','A')]:
   for rep in range(repeats):
    # Fresh browser/process for each cold round, maps hashed after timer. No previous cache.
    b=p.chromium.launch(executable_path='/tmp/gk-chromium/chromium',args=['--no-sandbox','--disable-gpu','--disable-webgl','--disable-dev-shm-usage'],headless=True)
    try:
     c=b.new_context(viewport={'width':1100,'height':1150})
     for finish in finishList:
      pg=c.new_page();errors=[];pg.on('pageerror',lambda e:errors.append(str(e)))
      # Document-local cache is cold per new tab; GPU disabled and check no WebGL probe requested.
      pg.goto('http://127.0.0.1:'+str(srv.server_address[1])+'/'+key+'.html')
      data=pg.evaluate('(finish)=>window.canvasProbe(finish)',finish)
      assert not errors and data['cacheIdentity']
      assert (len(data['stages'])==28 if key=='B' else not data['stages']),'candidate marks missing or unexpected'
      case={'phase':phase,'repeat':rep,'source':key,'browser':b.version,'result':data}
      if rep==0:
       img=out/f'{phase}-{finish}.png';pg.screenshot(path=str(img));case['mapImageSha256']=hashlib.sha256(img.read_bytes()).hexdigest()
      r['cases'].append(case);pg.close()
     c.close()
    finally:b.close()
 for finish in finishList:
  cases=[c['result']for c in r['cases']if c['result']['finish']==finish]
  expected=(cases[0]['rgba'],cases[0]['worldSize'],cases[0]['bumpScale'],cases[0]['normalScale'])
  assert all((c['rgba'],c['worldSize'],c['bumpScale'],c['normalScale'])==expected for c in cases),finish
 r['byteExactAll']=True
 r['timingNotQualified']='No performance claim; separate raw map byte equality only; app timing uses original calls without new readback.'
except Exception as e:r['errors'].append(repr(e));r['byteExactAll']=False
finally:srv.shutdown();srv.server_close()
(out/'receipt.json').write_text(json.dumps(r,indent=2))
if r['errors']:raise SystemExit(1)
