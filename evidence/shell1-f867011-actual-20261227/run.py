"""SHELL1 exact source-linked harness pin and one-case actual runner.
No root/stage writes, no app deployment. Run only under an exclusive root grant.
Commands:
  python run.py pin --chrome /exact/chromium
  node node_modules/vite/bin/vite.js build --config vite.config.ts
  python run.py dist --chrome /exact/chromium --source-pin SHA
  python run.py actual --chrome /exact/chromium --source-pin SHA --dist-pin SHA --case KEY --out /new/dir
"""
from pathlib import Path
import argparse,base64,functools,hashlib,http.server,json,os,psutil,re,shutil,socketserver,subprocess,sys,threading,traceback
D=Path(__file__).resolve().parent;W=D.parent
C=W/'shell1-diagnostic-private-f239db7';A=W/'floorplan-recovered-repo'
H=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
def gitblob(p):
 b=p.read_bytes();return hashlib.sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest()
def files(root):return {str(p.relative_to(root)):H(p) for p in sorted(root.rglob('*')) if p.is_file()}
def req(v,m):
 if not v:raise AssertionError(m)
def save(p,obj):p.write_text(json.dumps(obj,ensure_ascii=False,indent=2,sort_keys=True)+'\n')
ADD={'lib/shell1NativeDiagnostic.ts':'e4632423173108844b154620e2c25e7a1e009476','lib/shell1NativeDiagnostic.test.ts':'e47c2a76df33016ad372987fa13fe9601796ec88'}
HFILE=['index.html','src/main.ts','vite.config.ts','audit.py','run.py']
# BL022 adopted root vs frozen f239db7+2 diagnostic stage. No stage writes.
LATEST='f8670119f6a3668be695e69186d0dd5fc892ed2f'
LATEST_TREE='2fcf57084b06a937f6091515d51ab3c0b7821d75'
LATEST_DIST='5453847ca9eaddec4d1bf05d3a5700bae6b7049048a3308acb192d7b66795bdc'
ROOT_ONLY={
 'components/NoodleCombustibleReferencePanel.test.tsx':'3c390376d0214f6d8efa975413e9e5b9fe25bb808224f9cf69e3f5f8b9800b1e',
 'components/NoodleCombustibleReferencePanel.tsx':'94c003d2256e89a258bbcd71ea86b56e00733ea9644698dccc150a6cb1915f7d',
 'lib/noodleCombustibleReference.ts':'321e2ed1db89e28e0f29cada3fb25ae3e56f472e9e65b0ad4c9e7b358a756115'}
CHANGED={'components/NoodlePlanningComparisonPanel.tsx':['efa0d603c370264f18b2021d1ccc4e06c9ddbb54c3b1d6806bf11096adf3f7db','d92581f0f33c1ba6d9a13f5f4912a4b12923131f185964755a47988265989195']}
CLOSURE_SHA='2ca4554ec8917801f4d7fd9ac4778bba37e0b5ccf004b61d1dd3c73d8712686c'
LOCK='2fa1935afbdf4d32802e55b05903a842f7284c5221ff5027ba5d80be0291ef5d'
def literal_relative_closure():
 # Conservative literal relative imports/reexports incl type imports; no source globs
 # or unresolved relative imports found in this predeclared source closure.
 root=(C/'src').resolve()
 starts=['types.ts','data/templates.ts','lib/storage.ts','lib/planSvg.ts','lib/planPdfWorker.ts','lib/svgCanvasRenderer.ts','lib/shell1NativeDiagnostic.ts','lib/openingMarkDiagnosticFixtures/dwp-50.json','lib/openingMarkDiagnosticFixtures/dwp-100.json','lib/openingMarkDiagnosticFixtures/e01.json']
 seen=set();pending=[root/x for x in starts]
 while pending:
  p=pending.pop().resolve();name=p.relative_to(root).as_posix()
  if name in seen:continue
  seen.add(name)
  if p.suffix not in {'.ts','.tsx','.js','.jsx'}:continue
  src=p.read_text();req(not re.search(r'import\.meta\.glob\(',src),'source glob changed: '+name)
  for v in re.findall(r'''(?:\bfrom\s*|\bimport\s*\(\s*|\bimport\s*)['"](\.[^'"\n]+)['"]''',src):
   b=p.parent/v.split('?')[0]
   opts=[b,*[Path(str(b)+ext) for ext in ['.ts','.tsx','.js','.jsx','.json']],*[b/('index'+ext) for ext in ['.ts','.tsx','.js','.jsx']]]
   found=next((z for z in opts if z.is_file()),None);req(found is not None,'unresolved literal relative import '+name+' '+v)
   if found.resolve().is_relative_to(root):pending.append(found)
 names=sorted(seen);req(len(names)==407 and hashlib.sha256(('\n'.join(names)+'\n').encode()).hexdigest()==CLOSURE_SHA,'predeclared source closure drift')
 return names
def parity():
 base=files(A/'src');stage=files(C/'src')
 req(len(base)==1163 and len(stage)==1162,'adopted f867011 source count changed; explicit new pin/rebase required')
 req({k:base[k] for k in base.keys()-stage.keys()}==ROOT_ONLY,'latest BL022 exact root-only paths')
 req(set(stage)-set(base)==set(ADD),'exact SHELL1 added paths')
 req({k:[stage[k],base[k]] for k in stage.keys()&base.keys() if stage[k]!=base[k]}==CHANGED,'exact BL022 modified path only')
 req(all(gitblob(C/'src'/n)==v for n,v in ADD.items()),'exact diagnostic source blobs')
 names=literal_relative_closure();req(all(n=='lib/shell1NativeDiagnostic.ts' or stage[n]==base.get(n) for n in names),'latest root core dependency bytes')
 req(H(A/'dist/index.html')==LATEST_DIST,'current adopted root exact build; if changed explicitly repin')
 req(H(C/'package-lock.json')==H(A/'package-lock.json')==LOCK,'shared package lock exact')
 req(C.joinpath('node_modules').resolve()==D.joinpath('node_modules').resolve()==W.joinpath('restore-deps/node_modules').resolve(),'exact shared dependency install')
 return {'adoptedRemoteCommit':LATEST,'adoptedRemoteTree':LATEST_TREE,'adoptedDistIndexSha':LATEST_DIST,'frozenDiagnosticSourceParent':'f239db7aa7719abb3003f90fabcb6907bbc15394','baseSource':base,'candidateSource':stage,'added':ADD,'latestRootOnly':ROOT_ONLY,'latestChanged':CHANGED,'literalRelativeClosure':names,'literalClosureSha':CLOSURE_SHA,'harness':{n:H(D/n) for n in HFILE},'packageLock':LOCK}
def verify_source(sha,chrome):
 req(H(D/'source-pins.json')==sha,'source pin SHA')
 v=json.loads((D/'source-pins.json').read_text());current=parity();req(all(v[k]==x for k,x in current.items()) and v['chrome']==H(chrome),'source/harness/chrome digest changed')
 return v
P=argparse.ArgumentParser();P.add_argument('mode',choices=['pin','dist','actual']);P.add_argument('--chrome',type=Path,required=True);P.add_argument('--source-pin');P.add_argument('--dist-pin')
P.add_argument('--case',choices=['negative-dwp-50','dwp-50','negative-dwp-100','dwp-100','oblique','negative-e01']);P.add_argument('--out',type=Path);a=P.parse_args()
if a.mode=='pin':
 req(not (D/'source-pins.json').exists(),'pin exists; preserve previous run or use new harness dir');v=parity();v['chrome']=H(a.chrome);save(D/'source-pins.json',v);print(H(D/'source-pins.json'));sys.exit()
req(a.source_pin is not None,'source pin required');pin=verify_source(a.source_pin,a.chrome)
if a.mode=='dist':
 req(not (D/'dist-manifest.json').exists(),'dist manifest already exists');v=files(D/'dist')
 req('index.html' in v and all(n=='index.html' or n.startswith('assets/') for n in v),'no public/asset tree cloning')
 size=sum(p.stat().st_size for p in (D/'dist').rglob('*') if p.is_file());req(size<=8*1024**2,'small harness bundle exceeds 8MiB')
 save(D/'dist-manifest.json',{'sourcePinSha':a.source_pin,'dist':v,'bytes':size});print(H(D/'dist-manifest.json'));sys.exit()
req(a.dist_pin and a.case and a.out,'actual required arguments')
req(H(D/'dist-manifest.json')==a.dist_pin,'dist manifest SHA')
m=json.loads((D/'dist-manifest.json').read_text());req(m['sourcePinSha']==a.source_pin and m['dist']==files(D/'dist'),'exact dist pin')
req(shutil.disk_usage(a.out.parent).free>=20*1024**2 and psutil.virtual_memory().available>=3*1024**3,'safe actual disk/RAM preflight')
from playwright.sync_api import sync_playwright
a.out.mkdir(parents=False,exist_ok=False)
R={'case':a.case,'scope':'SHELL1 isolated reference diagnostic; no public or ordinary/AOP3 claim','sourcePinSha':a.source_pin,'distPinSha':a.dist_pin,'outcome':'HOLD','browserClosed':False,'pageErrors':[],'requests':[]}
def persist():save(a.out/'receipt.json',R)
persist()
class Server(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*_):pass
srv=socketserver.TCPServer(('127.0.0.1',0),functools.partial(Server,directory=str(D/'dist')))
threading.Thread(target=srv.serve_forever,daemon=True).start();url='http://127.0.0.1:'+str(srv.server_address[1])
stop=threading.Event();guard=threading.Event()
def monitor():
 while not stop.wait(.2):
  if psutil.virtual_memory().available<2*1024**3:
   guard.set()
   for p in psutil.Process(os.getpid()).children(recursive=True):
    try:
     if p.name()=='chromium' and not any(x.startswith('--type=') for x in p.cmdline()):p.terminate()
    except(psutil.NoSuchProcess,psutil.AccessDenied):pass
   return
watch=threading.Thread(target=monitor,daemon=True)
try:
 with sync_playwright() as pw:
  browser=pw.chromium.launch(executable_path=str(a.chrome),headless=True,args=['--no-sandbox','--disable-dev-shm-usage'])
  R['chromiumVersion']=browser.version;page=None;watch.start()
  try:
   page=browser.new_page(viewport={'width':1440,'height':900},device_scale_factor=1)
   page.on('pageerror',lambda err:R['pageErrors'].append(str(err)))
   page.on('request',lambda req:R['requests'].append(req.url))
   page.goto(url,wait_until='networkidle');page.wait_for_function('()=>!!window.shell1Diagnostic')
   prep=page.evaluate('k=>window.shell1Diagnostic.prepare(k)',a.case)
   (a.out/'prepared-source.json').write_bytes(prep['sourceJson'].encode('utf-8'));(a.out/'prepared-source.svg').write_bytes(prep['sourceSvg'].encode('utf-8'));persist()
   result=page.evaluate('k=>window.shell1Diagnostic.run(k)',a.case)
   save(a.out/'evidence.json',result['evidence'])
   for name,raw in result['artifacts'].items():
    req(name in {'source.json','source.svg','original-source.json','control.pdf','candidate.pdf','control.rgb.zlib','candidate.rgb.zlib','mask.zlib','late.rgba.zlib'},'unexpected artifact name')
    (a.out/name).write_bytes(base64.b64decode(raw,validate=True))
   R['nativeObservation']=result['evidence'];persist()
   req(not R['pageErrors'] and not guard.is_set() and all(x.startswith(url+'/') for x in R['requests']),'browser isolated, no errors/network')
   page.screenshot(path=str(a.out/'actual-status.png'))
  except Exception:
   if page:
    try:page.screenshot(path=str(a.out/'terminal-HOLD.png'))
    except Exception:pass
   raise
  finally:
   stop.set();watch.join();browser.close();R['browserClosed']=True;persist()
 # No browser remains during heavy independent 300/600dpi parser.
 cmd=[sys.executable,str(D/'audit.py'),str(a.out),a.case]
 q=subprocess.run(cmd,capture_output=True,text=True);(a.out/'audit.log').write_text(q.stdout+q.stderr);R['auditReturn']=q.returncode;persist()
 req(q.returncode==0,q.stdout+q.stderr)
 result=json.loads((a.out/'audit.json').read_text());expected=('PASS_EXPECTED_SEGMENTED_HOLD' if a.case=='negative-e01' else 'PASS_EXPECTED_LATE_ALPHA_HOLD') if a.case.startswith('negative-') else 'PASS_SHELL1_M1_INDEPENDENT_ACTUAL'
 req(result['outcome']==expected,'independent terminal expected scope')
 R['outcome']=expected;R['audit']=result;R['files']={n:v for n,v in files(a.out).items() if n!='receipt.json'}
except Exception:
 R['failure']=traceback.format_exc();raise
finally:
 srv.shutdown();srv.server_close();persist()
