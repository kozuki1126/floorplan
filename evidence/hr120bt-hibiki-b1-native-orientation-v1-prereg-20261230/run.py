import os,sys,pathlib,hashlib,json,shutil,subprocess,time,resource
P=pathlib.Path(__file__).resolve().parent;EXPECTED=pathlib.Path('/tmp/hr120bt-hibiki-b1-native-worker-prereg-v1');assert P==EXPECTED
SRC=pathlib.Path('/tmp/floorplan-combined1504-initial-actual/candidate');DEPS=pathlib.Path('/workspace/scratch/ccdb7c42ce26/floorplan-restored/node_modules');STAGE=pathlib.Path('/tmp/hr120bt-hibiki-b1-native-worker-actual-v1');OUT=STAGE/'output';SOURCE='f9dc0c8fd2b8bb1bd60ae8139a97b80af7035585caffbb6a77c7e61f0d3c7511'
NATIVE=pathlib.Path('/tmp/mrs060-oriented-sample-candidate-v1/hibiki-mrs060-orientation-v1.floorplan.json');NATIVE_SHA='e74d351c967085b28ee04e85a617aaa0640c93e35276dad8a643eb388703bf2f'
HISTORICAL=pathlib.Path('/tmp/hibiki-h1-private-export-v1-1490-actual/ordinary-native.json');HISTORICAL_SHA='4f75a0c03c8c32809a973ccb5f258bdc26f847709778c1661032c82e2081839c'
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
def inv():
 rows=[]
 for p in (SRC/'src').rglob('*'):
  if p.is_dir():continue
  assert p.is_file() and not p.is_symlink();rows.append((p.relative_to(SRC).as_posix(),p.stat().st_size,sha(p)))
 rows.sort();v=''.join(f'{p}\0{n}\0{h}\n' for p,n,h in rows).encode();return [len(rows),hashlib.sha256(v).hexdigest()]
def resources():return {'MemAvailableKiB':int(next(l for l in pathlib.Path('/proc/meminfo').read_text().splitlines() if l.startswith('MemAvailable:')).split()[1]),'tmpFreeBytes':shutil.disk_usage('/tmp').free,'workspaceFreeBytes':shutil.disk_usage('/workspace/scratch/ccdb7c42ce26').free}
def gate(r):return r['MemAvailableKiB']>=4194304 and r['tmpFreeBytes']>=400*1024**2
# Read-only source and dependencies. This distinct worker has zero workspace output/cache by design.
# Workspace free below 400 remains HOLD for prior true-copy/full-stage workflows.
def cache_state():
 ans={}
 for root in [DEPS/'.vite',DEPS/'.vite-temp',DEPS/'.cache',SRC/'node_modules/.vite',SRC/'node_modules/.vite-temp',SRC/'node_modules/.cache',SRC/'.vitest',SRC/'node_modules/.vitest']:
  rows=[]
  if root.exists():
   for p in root.rglob('*'):
    if p.is_file():rows.append((str(p.relative_to(root)),p.stat().st_size,p.stat().st_mtime_ns))
  ans[str(root)]=sorted(rows) if root.exists() else None
 return ans
assert sys.argv==[str(P/'run.py'),'--root-authorized']; assert not STAGE.exists();pre=resources();assert gate(pre);assert inv()==[1504,SOURCE];assert sha(NATIVE)==NATIVE_SHA;assert sha(HISTORICAL)==HISTORICAL_SHA
auth=json.loads((P/'prereg.json').read_bytes());assert all(sha(P/n)==h for n,h in auth['files'].items());assert sha(SRC/'vite.config.ts')==auth['sourceViteSha256'];assert sha(SRC/'package-lock.json')==auth['sourceLockSha256'];assert (SRC/'node_modules').resolve()==DEPS.resolve();before=cache_state()
STAGE.mkdir();OUT.mkdir();(STAGE/'home').mkdir();(STAGE/'cache').mkdir();(STAGE/'runtime-tmp').mkdir();(STAGE/'node_modules').symlink_to(DEPS,target_is_directory=True)
for n in ['orientation.test.ts','vitest.config.mts']:shutil.copyfile(P/n,STAGE/n)
env={k:v for k,v in os.environ.items() if not k.startswith('VITE_')};env.update({'HOME':str(STAGE/'home'),'XDG_CACHE_HOME':str(STAGE/'cache'),'TMPDIR':str(STAGE/'runtime-tmp'),'HR120_HIBIKI_NATIVE_OUT':str(OUT),'CI':'1','NODE_OPTIONS':'--max-old-space-size=1536','UV_THREADPOOL_SIZE':'1','RAYON_NUM_THREADS':'1'})
cpu=min(os.sched_getaffinity(0));cmd=['taskset','-c',str(cpu),str(DEPS/'.bin/vitest'),'run','--configLoader','runner','--config',str(STAGE/'vitest.config.mts'),'--maxWorkers','1','--no-cache','--reporter=verbose']
receipt={'state':'RUNNING','source':[1504,SOURCE],'before':pre,'rootAuthorized':True,'workspaceFullStageGateStillHOLD':pre['workspaceFreeBytes']<400*1024**2,'command':cmd,'guard':{'memAvailableKiBMin':4194304,'tmpFreeBytesMin':400*1024**2,'workspaceWrite':False,'cacheDir':str(STAGE/'vite-cache')},'actualBrowser':False,'originalNativeWrite':False,'appAdoption':False}
def save():(STAGE/'run-receipt.json').write_text(json.dumps(receipt,ensure_ascii=False,indent=2)+'\n')
save();start=time.monotonic()
with (STAGE/'vitest.log').open('w') as log:
 try:rc=subprocess.run(cmd,env=env,cwd=STAGE,stdout=log,stderr=subprocess.STDOUT,timeout=210).returncode
 except subprocess.TimeoutExpired:rc=124
post=resources();same_native=sha(NATIVE)==NATIVE_SHA and sha(HISTORICAL)==HISTORICAL_SHA;same_source=inv()==[1504,SOURCE];same_cache=cache_state()==before;receipt.update({'exitCode':rc,'after':post,'seconds':time.monotonic()-start,'childMaxRssKiB':resource.getrusage(resource.RUSAGE_CHILDREN).ru_maxrss,'sourceFingerprintUnchanged':same_source,'originalNativeRawUnchanged':same_native,'namedExternalCacheStatesUnchanged':same_cache,'rawLogSha256':sha(STAGE/'vitest.log'),'postResourceGate':gate(post),'state':'PASS' if rc==0 and gate(post) and same_source and same_cache and same_native else 'HOLD'});save();print(json.dumps(receipt,ensure_ascii=False));sys.exit(0 if receipt['state']=='PASS' else 2)
