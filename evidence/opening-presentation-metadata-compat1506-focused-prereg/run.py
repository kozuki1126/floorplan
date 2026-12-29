from pathlib import Path as P
import hashlib,json,os,re,shutil,subprocess,sys,importlib.util
D=P(__file__).resolve().parent;W=P('/tmp/opening-presentation-metadata-compat1506-focused-actual');B=P('/tmp/floorplan-combined1504-initial-actual/candidate');Q=P('/tmp/opening-presentation-metadata-compat1504-prereg');H=lambda p:hashlib.sha256(p.read_bytes()).hexdigest();M=json.loads((D/'plan.json').read_text());G=json.loads((Q/'plan.json').read_text());N=P('/opt/codex/runtimes/codex-primary-runtime/dependencies/node/bin/node');BB=P('/usr/bin/bwrap');sys.dont_write_bytecode=True
I=P('/tmp/floorplan-combined1490-source-prereg/run-initial.py');s=importlib.util.spec_from_file_location('base1504',I);R=importlib.util.module_from_spec(s);s.loader.exec_module(R)
def check(staged=False):
 for path,h in M['pins'].items():assert H(P(path))==h,path
 R.candidate();a=R.inv(B,'src');assert R.fp(a)==G['baseSource'];x={**a,**{k:[v['bytes'],v['newSHA256']]for k,v in G['delta'].items()}};assert R.fp(x)==G['candidateSource']
 if staged:assert R.inv(W,'src')==x and R.meta(W/'vite.config.ts')==R.meta(B/'vite.config.ts')
 return {'source':R.fp(x),'memKiB':int(re.search(r'^MemAvailable:\s+(\d+) kB$',P('/proc/meminfo').read_text(),re.M)[1]),'workspaceObservedFreeBytes':shutil.disk_usage('/workspace').free,'tmpFreeBytes':shutil.disk_usage('/tmp').free}
def rec(path,v):
 with path.open('xb')as f:f.write((json.dumps(v,ensure_ascii=False,indent=2)+'\n').encode());f.flush();os.fsync(f.fileno())
if sys.argv[1:]==['preflight']:print(json.dumps(check()));sys.exit(0)
assert sys.argv[1:]==['--root-authorized'];before=check();assert before['memKiB']>=4194304 and before['tmpFreeBytes']>=450*1024**2 and not W.exists();W.mkdir(mode=0o700)
shutil.copytree(B/'src',W/'src',symlinks=False)
for k in G['delta']:shutil.copyfile(Q/'payload'/k,W/k)
for name in ['vite.config.ts','tsconfig.json','tsconfig.app.json','tsconfig.node.json','package.json'] :shutil.copyfile(B/name,W/name)
for name in ['assets','node_modules','public','scripts','docs']:(W/name).symlink_to(B/name)
for name in ['home','cache','temp']:(W/name).mkdir()
shutil.copyfile(D/'focused.config.mjs',W/'focused.config.mjs');assert H(W/'focused.config.mjs')==H(D/'focused.config.mjs')
staged=check(True);assert staged['memKiB']>=4194304 and staged['tmpFreeBytes']>=400*1024**2;rec(W/'stage.json',{'terminal':'EXACT_TEMP_FOCUSED_SOURCE_ONLY','before':before,'staged':staged,'fullStageActual':False,'sourceFilesCopied':1506,'sourceInventoryExact':True})
env={'PATH':'/usr/bin:/bin','HOME':str(W/'home'),'XDG_CACHE_HOME':str(W/'cache'),'TMPDIR':str(W/'temp'),'NODE_DISABLE_COMPILE_CACHE':'1','LANG':'C.UTF-8','CI':'1','NO_COLOR':'1'}
argv=[str(BB),'--die-with-parent','--ro-bind','/','/','--dev-bind','/dev','/dev','--proc','/proc','--bind',str(W),str(W),'--chdir',str(W),str(N),str(B/'node_modules/vitest/vitest.mjs'),'run','--root',str(W),'--config',str(W/'focused.config.mjs'),'--configLoader','runner','--no-cache','--maxWorkers=1','--no-color','src/lib/openingPresentationMetadataCompatibilityV1.test.ts']
with (W/'actual.log').open('xb')as f:r=subprocess.run(argv,cwd=W,env=env,stdout=f,stderr=subprocess.STDOUT,timeout=180);f.flush();os.fsync(f.fileno())
after=check(True);l=(W/'actual.log').read_text();clean,n=re.subn(r'\x1b\[[0-9;]*m','',l);ok=bool(r.returncode==0 and '\x1b' not in clean and re.search(r'^\s*Test Files\s+1 passed \(1\)\s*$',clean,re.M) and re.search(r'^\s*Tests\s+5 passed \(5\)\s*$',clean,re.M) and after['memKiB']>=4194304 and after['tmpFreeBytes']>=400*1024**2)
rec(W/'receipt.json',{'terminal':'PASS_FOCUSED_METADATA_COMPATIBILITY_TARGET_ONLY' if ok else'HOLD_FOCUSED_METADATA_COMPATIBILITY_TARGET_ONLY','actualExit':r.returncode,'before':before,'stage':staged,'after':after,'argv':argv,'ansiSgrStrippedOnly':n,'logSHA256':H(W/'actual.log'),'planSHA256':H(D/'plan.json'),'fullOriginal400MiBGateUnchanged':True,'workspaceReadOnlyMount':True,'noRuntimeMutation':True,'visualPrivateDefaultOff':True,'fullRegressionActual':False,'appTscActual':False,'ordinaryRawActual':False,'browserActual':False,'noAdoption':True});print('PASS_FOCUSED_METADATA_COMPATIBILITY_TARGET_ONLY'if ok else'HOLD_FOCUSED_METADATA_COMPATIBILITY_TARGET_ONLY');assert ok
