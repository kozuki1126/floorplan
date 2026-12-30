from pathlib import Path as P
import hashlib,json,os,re,shutil,subprocess,sys
sys.dont_write_bytecode=True
D=P(__file__).resolve().parent; W=P('/tmp/hibiki-b-tables-focused-v1-actual'); O=W/'overlay'; B=P('/tmp/floorplan-combined1504-initial-actual/candidate')
M=json.loads((D/'plan.json').read_text()); N=P('/opt/codex/runtimes/codex-primary-runtime/dependencies/node/bin/node'); BB=P('/usr/bin/bwrap')
H=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
def info(p):return [p.stat().st_size,H(p)]
def inv(base):return {p.relative_to(base).as_posix():info(p) for p in (base/'src').rglob('*') if p.is_file()}
def fp(inventory):
 h=hashlib.sha256()
 for k,(n,s) in sorted(inventory.items()):h.update((k+'\0'+str(n)+'\0'+s+'\n').encode())
 return [len(inventory),h.hexdigest()]
def resource():
 m=re.search(r'^MemAvailable:\s+(\d+) kB$',P('/proc/meminfo').read_text(),re.M)
 assert m,'MEMINFO_HOLD'
 return {'memKiB':int(m[1]),'tmpFreeBytes':shutil.disk_usage('/tmp').free,'workspaceObservedFreeBytes':shutil.disk_usage('/workspace').free}
def gate(r,pre=True):assert r['memKiB']>=4500000 and r['tmpFreeBytes']>=(450 if pre else 400)*1024**2,'RESOURCE_HOLD_FOCUSED_4_5M'
def rec(p,v):
 with p.open('x',encoding='utf-8') as f:f.write(json.dumps(v,ensure_ascii=False,indent=2)+'\n');f.flush();os.fsync(f.fileno())
def snapshot(staged=False):
 # Independent exact source + original artifacts; gate before and after run.
 for path,pin in M['externalPins'].items():assert H(P(path))==pin,path
 for path,pin in M['localPins'].items():assert H(D/path)==pin,path
 initial=inv(B);assert fp(initial)==M['baseSource']
 add={k:info(D/v) for k,v in M['overlaySources'].items()};assert not set(add)&set(initial)
 final={**initial,**add};assert fp(final)==M['candidateSource']
 if staged:
  for k,v in final.items():assert (O/k).is_file() and info(O/k)==v,k
  assert {p.relative_to(O).as_posix() for p in (O/'src').rglob('*') if p.is_file() and not p.is_symlink()}==set(add)
  for area in ['src','src/lib']:
   for p in(O/area).iterdir():
    if p.is_symlink():assert p.resolve()==(B/p.relative_to(O)).resolve(),p
  assert {p.name for p in(O/'src').iterdir()}=={p.name for p in(B/'src').iterdir()}
  assert {p.name for p in(O/'src/lib').iterdir()}=={p.name for p in(B/'src/lib').iterdir()}|{P(k).name for k in add}
 return {**resource(),'baseSource':fp(initial),'candidateSource':fp(final)}
def stage():
 pre=snapshot();gate(pre);assert not W.exists()
 (O/'src/lib').mkdir(parents=True)
 for p in(B/'src').iterdir():
  if p.name!='lib':(O/'src'/p.name).symlink_to(p)
 for p in(B/'src/lib').iterdir():(O/'src/lib'/p.name).symlink_to(p)
 for k,v in M['overlaySources'].items():
  with (O/k).open('xb') as f:f.write((D/v).read_bytes())
 post=snapshot(True);gate(post,False)
 rec(W/'stage.json',{'terminal':'EXACT_TWO_SOURCE_SYMLINK_STAGE','before':pre,'after':post,'noFullCopy':True,'workspaceReadOnlyMountOnRun':True,'fullOriginal400MiBGateUnchanged':True})
def run():
 assert (W/'stage.json').is_file()
 pre=snapshot(True);gate(pre)
 a=W/'actual';assert not a.exists();(a/'private-worker').mkdir(parents=True)
 for name in ['assets','node_modules','public','package.json']:(a/name).symlink_to(B/name)
 (a/'src').symlink_to(O/'src')
 for name in ['home','cache','temp']:(a/name).mkdir()
 for k,v in [('actual.test.ts','private-worker/actual.test.ts'),('focused.config.mjs','focused.config.mjs'),('independent.py','independent.py')]:
  with(a/v).open('xb') as f:f.write((D/k).read_bytes())
  assert H(a/v)==M['localPins'][k]
 ts=json.loads((B/'tsconfig.app.json').read_text());ts['include']=['private-worker/actual.test.ts'];rec(a/'tsconfig.json',ts)
 env={'PATH':'/usr/bin:/bin','HOME':str(a/'home'),'XDG_CACHE_HOME':str(a/'cache'),'TMPDIR':str(a/'temp'),'NODE_DISABLE_COMPILE_CACHE':'1','PYTHONDONTWRITEBYTECODE':'1','LANG':'C.UTF-8','CI':'1','NO_COLOR':'1',**M['inputEnv']}
 for k,v in M['outputEnv'].items():env[k]=str(a/v)
 mount=[str(BB),'--die-with-parent','--ro-bind','/','/','--dev-bind','/dev','/dev','--proc','/proc','--bind',str(a),str(a),'--chdir',str(a)]
 argv=mount+[str(N),str(B/'node_modules/vitest/vitest.mjs'),'run','--root',str(a),'--config',str(a/'focused.config.mjs'),'--configLoader','runner','--no-cache','--maxWorkers=1','--no-color','private-worker/actual.test.ts']
 code=-999
 with(a/'actual.log').open('xb') as f:
  try:code=subprocess.run(argv,cwd=a,env=env,stdout=f,stderr=subprocess.STDOUT,timeout=120).returncode
  except subprocess.TimeoutExpired:code=-124
  f.flush();os.fsync(f.fileno())
 after=snapshot(True);out=(a/'actual.log').read_text(errors='replace');clean=re.sub(r'\x1b\[[0-9;]*m','',out)
 files=M['outputEnv'].values();output={k:info(a/k) if (a/k).is_file() else None for k in files}
 ok=bool(code==0 and '\x1b' not in clean and re.search(r'^\s*Test Files\s+1 passed \(1\)\s*$',clean,re.M) and re.search(r'^\s*Tests\s+3 passed \(3\)\s*$',clean,re.M) and all(output.values()) and after['memKiB']>=4500000 and after['tmpFreeBytes']>=400*1024**2)
 independent_exit=None
 if ok:
  # Independent structural/ZIP tests are separate from the TS producer and
  # executed only with the same current pre/post gates, never a raster claim.
  try:gate(after)
  except AssertionError:ok=False
 if ok:
  with(a/'independent.log').open('xb') as f:
   try:independent_exit=subprocess.run(mount+[sys.executable,str(a/'independent.py'),str(a)],cwd=a,env=env,stdout=f,stderr=subprocess.STDOUT,timeout=30).returncode
   except subprocess.TimeoutExpired:independent_exit=-124
   f.flush();os.fsync(f.fileno())
  after=snapshot(True);ok=bool(independent_exit==0 and (a/'independent.json').is_file() and after['memKiB']>=4500000 and after['tmpFreeBytes']>=400*1024**2)
 rec(a/'run-receipt.json',{'terminal':'PASS_ACTUAL_B_TABLES_FOCUSED_NATIVE_ONLY' if ok else 'HOLD_ACTUAL_B_TABLES_FOCUSED_NATIVE_ONLY','actualExit':code,'independentExit':independent_exit,'before':pre,'after':after,'argv':argv,'logSHA256':H(a/'actual.log'),'outputs':output,'independentSHA256':H(a/'independent.json') if (a/'independent.json').is_file() else None,'planSHA256':H(D/'plan.json'),'workspaceReadOnlyMount':True,'fullOriginal400MiBGateUnchanged':True,'noFullSourceCopy':True,'rasterActual':False,'browserActual':False,'noAdoption':True})
 print('PASS_ACTUAL_B_TABLES_FOCUSED_NATIVE_ONLY' if ok else 'HOLD_ACTUAL_B_TABLES_FOCUSED_NATIVE_ONLY');assert ok
if sys.argv[1:]==['preflight']:
 s=snapshot();print(json.dumps(s));gate(s);sys.exit(0)
assert sys.argv[1:]==['--root-authorized'], 'parent explicit permission required'
stage();run()
