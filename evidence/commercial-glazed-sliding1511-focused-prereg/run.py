"""Root-only, no workspace writes. Separate exact physical ThreePreview focused scope; full official worker remains gated."""
from pathlib import Path as P
import hashlib,json,os,re,shutil,subprocess,sys,importlib.util
D=P(__file__).resolve().parent;W=P('/tmp/commercial-glazed-sliding1511-focused-actual');T=P('/tmp/commercial-glazed-sliding-presentation1511-work/physical');V=P('/tmp/commercial-glazed-sliding-presentation1504-prereg');M=json.loads((D/'plan.json').read_text());H=lambda p:hashlib.sha256(p.read_bytes()).hexdigest();sys.dont_write_bytecode=True
N=P('/opt/codex/runtimes/codex-primary-runtime/dependencies/node/bin/node');B=P('/usr/bin/bwrap')
def check():
 for path,h in M['pins'].items():assert H(P(path))==h,(path,'PIN_HOLD')
 s=importlib.util.spec_from_file_location('original_full_prereg',V/'stage.py');m=importlib.util.module_from_spec(s);s.loader.exec_module(m);assert m.check(T,True)==M['physicalSource']
 return {'source':M['physicalSource'],'memKiB':int(re.search(r'^MemAvailable:\s+(\d+) kB$',P('/proc/meminfo').read_text(),re.M)[1]),'workspaceObservedFreeBytes':shutil.disk_usage('/workspace').free,'tmpFreeBytes':shutil.disk_usage('/tmp').free}
def write(p,d):
 with p.open('xb') as f:f.write((json.dumps(d,ensure_ascii=False,indent=2)+'\n').encode());f.flush();os.fsync(f.fileno())
if sys.argv[1:]==['preflight']:
 print(json.dumps(check()));sys.exit(0)
assert sys.argv[1:]==['--root-authorized'];before=check();assert before['memKiB']>=4194304 and before['tmpFreeBytes']>=400*1024**2 and not W.exists();W.mkdir(mode=0o700)
for name in ['home','cache','temp']:(W/name).mkdir()
for name in ['focused.test.ts','focused.config.ts']:shutil.copyfile(D/name,W/name);assert H(D/name)==H(W/name)
for name in ['src','node_modules','assets','tsconfig.json','tsconfig.app.json','package.json']:(W/name).symlink_to(T/name)
env={'PATH':'/usr/bin:/bin','HOME':str(W/'home'),'XDG_CACHE_HOME':str(W/'cache'),'TMPDIR':str(W/'temp'),'NODE_DISABLE_COMPILE_CACHE':'1','LANG':'C.UTF-8','CI':'1'}
# Read-only entire filesystem including workspace and existing source; only fresh W writable.
# No bwrap fallback, no cache outside W. Keep inherited original full prereg unchanged.
argv=[str(B),'--die-with-parent','--ro-bind','/','/','--dev-bind','/dev','/dev','--proc','/proc','--bind',str(W),str(W),'--chdir',str(W),str(N),str(T/'node_modules/vitest/vitest.mjs'),'run','--root',str(W),'--config',str(W/'focused.config.ts'),'--configLoader','runner','--no-cache','--maxWorkers=1','focused.test.ts']
with (W/'actual.log').open('xb') as f:r=subprocess.run(argv,cwd=W,env=env,stdout=f,stderr=subprocess.STDOUT,timeout=180);f.flush();os.fsync(f.fileno())
after=check();log=(W/'actual.log').read_text();g=W/'geometry.json';ok=bool(r.returncode==0 and re.search(r'Test Files\s+1 passed \(1\)',log) and re.search(r'Tests\s+1 passed \(1\)',log) and g.is_file() and after['memKiB']>=4194304 and after['tmpFreeBytes']>=400*1024**2)
if ok:
 d=json.loads(g.read_text());assert d['terminal']=='EAST34_FOCUSED_PHYSICAL_THREEPREVIEW_ONLY' and len(d['geometry'])==2 and all(len(x['meshes'])==7 for x in d['geometry']) and d['closedOpeningPlanGeometryExact'] and d['authoredExteriorGapExact'] and d['legacyAbsentAndClearedExact'] and not d['fullWorkerActual']
write(W/'receipt.json',{'terminal':'PASS_FOCUSED_PHYSICAL_THREEPREVIEW_ONLY' if ok else 'HOLD_FOCUSED_PHYSICAL_THREEPREVIEW_ONLY','actualExit':r.returncode,'argv':argv,'before':before,'after':after,'logSHA256':H(W/'actual.log'),'geometrySHA256':H(g) if g.exists()else None,'planSHA256':H(D/'plan.json'),'workspaceReadOnlyMount':True,'fullOriginal400MiBGateUnchanged':True,'fullWorkerActual':False,'ordinaryRawActual':False,'collisionSimulationActual':False,'browserActual':False,'glbActual':False,'blenderActual':False,'noAdoption':True});print('PASS_FOCUSED_PHYSICAL_THREEPREVIEW_ONLY'if ok else'HOLD_FOCUSED_PHYSICAL_THREEPREVIEW_ONLY');assert ok
