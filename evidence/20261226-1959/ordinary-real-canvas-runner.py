"""Static independent real Canvas source-producer QA runner; do not run without root slot.
Requires isolated Vite dev page copied to /ordinary-floor-inspection-probe.html and installed Playwright.
No ordinary app/root source edits, no WebGL, no normal output changes. No retries."""
import argparse,hashlib,json,re
from pathlib import Path
from playwright.sync_api import sync_playwright
p=argparse.ArgumentParser()
p.add_argument('--url',required=True);p.add_argument('--input',type=Path,required=True);p.add_argument('--out',type=Path,required=True);p.add_argument('--chrome',required=True);p.add_argument('--stage',type=Path,required=True)
a=p.parse_args();assert re.fullmatch(r'http://127\.0\.0\.1:[0-9]+/ordinary-floor-inspection-probe\.html',a.url)
H=lambda b:hashlib.sha256(b).hexdigest()
expectedSourceInventory='5bde8ec313e9365b87f9244d820d61d4c5844c7f245d63e1e6a7e0d68a656525'
sourceInventory={str(x.relative_to(a.stage)):H(x.read_bytes())for x in (a.stage/'src').rglob('*')if x.is_file()}
assert len(sourceInventory)==1071 and H(json.dumps(sourceInventory,sort_keys=True).encode())==expectedSourceInventory
for name,expected in {'ordinary-floor-inspection-probe.html':'c77f0dd6dacaa6d8c090ec4e3cdd9ce59b1a406105dcb2a50ae64259b1efdc99','ordinary-floor-inspection-probe.ts':'d00ff9e87f57a6619636801bcf466ab26d285d804ce061a444780a30036aad50'}.items():assert H((a.stage/name).read_bytes())==expected
pins={'t120':'d77c926168ced4538d97d1d907be41b3f7355e50b4bc14bf703e27ba026ec482','t300':'521ee4089967d591d42b83d17430ccd2e15715c641e4c1b781a1bacd7693b24e'}
a.out.mkdir(exist_ok=False,parents=True);(a.out/'pixels').mkdir()
receipt={'status':'RUNNING','geometryAdmission':False,'scope':'independent-real-Canvas-source-producer-only','sourceInventorySha':expectedSourceInventory,'sourceFiles':1071,'lanes':[]}
try:
 with sync_playwright() as pw:
  for tag,pin in pins.items():
   src=a.input/(tag+'.native.json');assert H(src.read_bytes())==pin
   browser=pw.chromium.launch(executable_path=a.chrome,args=['--disable-gpu','--no-sandbox'],headless=True)
   errors=[]
   try:
    page=browser.new_page(viewport={'width':1120,'height':800})
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.add_init_script("""(()=>{window.ownerWebglCalls=0;for(const cls of [globalThis.HTMLCanvasElement,globalThis.OffscreenCanvas]){if(!cls)continue;const original=cls.prototype.getContext;cls.prototype.getContext=function(kind,...options){if(/^webgl/i.test(String(kind)))window.ownerWebglCalls++;return original.call(this,kind,...options);};}})()""")
    page.goto(a.url,wait_until='domcontentloaded',timeout=120000)
    page.locator('#source').set_input_files(str(src))
    page.wait_for_function("""()=>{const s=document.querySelector('#status')?.value;return s==='ready'||s?.startsWith('HOLD');}""",timeout=120000)
    state=page.locator('#status').evaluate('(e)=>e.value');assert state=='ready',state
    assert not errors,errors;assert page.evaluate('window.ownerWebglCalls')==0
    result=page.evaluate('window.ownerInspectionResult.receipt')
    assert result['tag']==tag and result['sourceSha']==pin and not result['pbrFloorProofPending'] and not result['geometryAdmission'] and not result['scratchFloorUnverified'] and not result['canvasTextureUnverified']
    hashes=page.evaluate('Object.keys(window.ownerInspectionResult.textureFiles)')
    required={t['pixelSha']for t in result['textures']};assert set(hashes)==required
    for h in hashes:
     assert re.fullmatch('[0-9a-f]{64}',h)
     data=bytes(page.evaluate('(key)=>window.ownerInspectionResult.textureFiles[key]',h))
     assert H(data)==h;dst=a.out/'pixels'/(h+'.rgba')
     if dst.exists():assert dst.read_bytes()==data
     else:dst.write_bytes(data)
    b=json.dumps(result,ensure_ascii=False,separators=(',',':')).encode();(a.out/(tag+'.json')).write_bytes(b)
    receipt['lanes'].append({'tag':tag,'status':'SOURCE_CAPTURED_RAW_AUDIT_PENDING','sourceSha':pin,'receiptSha':H(b),'uniqueRGBA':len(hashes),'webglCalls':0,'errors':errors})
   finally:browser.close()
 receipt['status']='REAL_CANVAS_SOURCE_CAPTURED_RAW_AUDIT_PENDING'
except Exception as e:
 receipt['status']='HOLD';receipt['error']=repr(e);raise
finally:(a.out/'capture-receipt.json').write_text(json.dumps(receipt,ensure_ascii=False,indent=2))
