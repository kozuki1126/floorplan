"""Independent tiny Node native-TS helper check. Full 1508 V2 gate untouched; no Vitest/cache/workspace writes."""
from pathlib import Path as P
import hashlib, tempfile, subprocess, json, os, re, shutil, sys
D=P(__file__).resolve().parent; C=P('/tmp/atelier-zone3-indexed-app1508-work/candidate'); V=P('/tmp/atelier-zone3-indexed-app1504-v2-prereg'); A=P('/tmp/atelier-zone3-indexed-reference-v1-actual'); W=P('/tmp/atelier-zone3-indexed-app1508-v2-focused-actual'); N=P('/opt/codex/runtimes/codex-primary-runtime/dependencies/node/bin/node')
H=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
M=json.loads((D/'plan.json').read_text()); assert M['fullV2Unchanged'] and not M['fullV2Actual']
def check():
 for path,h in M['pins'].items():assert H(P(path))==h,(path,'SOURCE_HOLD')
 old=(C/'src/lib/atelierZone3IndexedReferenceV1.ts').read_bytes(); new=(V/'payload/src/lib/atelierZone3IndexedReferenceV1.ts').read_bytes()
 x=b"d.updatedAt!=='2026-12-27T09:40:00.000Z'";y=b"d.updatedAt!=='1970-01-01T00:00:00.000Z'"
 assert old.count(x)==1 and y not in old and old.replace(x,y,1)==new
 return {'pinsExact':len(M['pins']),'tmpFreeBytes':shutil.disk_usage('/tmp').free,'workspaceObservedFreeBytes':shutil.disk_usage('/workspace').free,'memAvailableKiB':int(re.search(r'^MemAvailable:\s+(\d+) kB$',P('/proc/meminfo').read_text(),re.M)[1])}
def write(p,b):
 with p.open('xb') as f:f.write(b);f.flush();os.fsync(f.fileno())
if sys.argv[1:]!=['--root-authorized']:
 assert sys.argv[1:]==['preflight']; print(json.dumps(check()));sys.exit(0)
before=check();assert before['tmpFreeBytes']>=400*1024**2 and before['memAvailableKiB']>=4194304 and not W.exists()
W.mkdir(mode=0o700)
for variant,source in [('v1',C/'src/lib/atelierZone3IndexedReferenceV1.ts'),('v2',V/'payload/src/lib/atelierZone3IndexedReferenceV1.ts')]:
 dest=W/variant;dest.mkdir();shutil.copyfile(source,dest/source.name);shutil.copyfile(C/'src/lib/a3RecoveryCanonicalSource.ts',dest/'a3RecoveryCanonicalSource.ts');assert H(dest/source.name)==H(source);assert H(dest/'a3RecoveryCanonicalSource.ts')==H(C/'src/lib/a3RecoveryCanonicalSource.ts')
shutil.copyfile(D/'focused.test.mjs',W/'focused.test.mjs');assert H(W/'focused.test.mjs')==H(D/'focused.test.mjs')
for name in ['home','cache','temp']:(W/name).mkdir()
env={'PATH':'/usr/bin:/bin','HOME':str(W/'home'),'XDG_CACHE_HOME':str(W/'cache'),'TMPDIR':str(W/'temp'),'NODE_DISABLE_COMPILE_CACHE':'1','LANG':'C.UTF-8'}
argv=[str(N),'--experimental-strip-types','--test','--test-concurrency=1','--test-reporter=tap','focused.test.mjs']
with (W/'actual.log').open('xb') as f:
 result=subprocess.run(argv,cwd=W,env=env,stdout=f,stderr=subprocess.STDOUT,timeout=30);f.flush();os.fsync(f.fileno())
after=check();log=(W/'actual.log').read_text();ok=result.returncode==0 and re.search(r'^# tests 3$',log,re.M) and re.search(r'^# pass 3$',log,re.M) and re.search(r'^# fail 0$',log,re.M) and after['tmpFreeBytes']>=400*1024**2 and after['memAvailableKiB']>=4194304
receipt={'terminal':'PASS_FOCUSED_NATIVE_TS_HELPER_ONLY' if ok else 'HOLD_FOCUSED_NATIVE_TS_HELPER_ONLY','exit':result.returncode,'argv':argv,'before':before,'after':after,'logSHA256':H(W/'actual.log'),'planSHA256':H(D/'plan.json'),'fullV2GateUnchanged':True,'fullV2Actual':False,'vitestActual':False,'appTscActual':False,'controllerActual':False,'ordinaryExportActual':False,'noWorkspaceWritesByRunner':True,'noAdoption':True}
write(W/'receipt.json',(json.dumps(receipt,indent=2)+'\n').encode());print(receipt['terminal']);assert ok
