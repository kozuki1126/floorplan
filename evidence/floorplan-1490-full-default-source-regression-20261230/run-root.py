"""Root-run default-off full source Vitest regression on exact adopted source1490."""
import os,re,json,hashlib,pathlib,subprocess,time,shutil
P=pathlib.Path;C=P('/workspace/scratch/ccdb7c42ce26/hibiki-h1-private-export-v1-1490-work/candidate');D=P('/tmp/floorplan-1490-full-default-regression');H=lambda b:hashlib.sha256(b).hexdigest()
def source():
 a={p.relative_to(C).as_posix():[p.stat().st_size,H(p.read_bytes())] for p in (C/'src').rglob('*') if p.is_file() and '__pycache__' not in p.parts};return [len(a),H(''.join(k+'\0'+str(n)+'\0'+h+'\n' for k,(n,h) in sorted(a.items())).encode())]
def mem():return int(next(x.split()[1] for x in P('/proc/meminfo').read_text().splitlines() if x.startswith('MemAvailable:')))
assert not D.exists() and source()==[1490,'ea17acde35c89824d353ea64f852ba20e5059807c33d40ca2f989f2c9678ba0c'] and H((C/'vite.config.ts').read_bytes())=='21f12af3fe6bf2167722dc82f9b752b0e48088e872e03c052c4d30cb0cecd9eb';assert mem()>=4194304 and shutil.disk_usage(C).free>=400*1024**2 and shutil.disk_usage(D.parent).free>=400*1024**2
D.mkdir();env={k:v for k,v in os.environ.items() if not k.startswith('VITE_') and k not in ('NODE_OPTIONS','FLOORPLAN_EXTERNAL_BUILTIN_TRANSFORMED_TEST')};cpu=re.search(r'^Cpus_allowed_list:\s*(\d+)',P('/proc/self/status').read_text(),re.M)[1];args=['taskset','-c',cpu,'./node_modules/.bin/vitest','run','--exclude','evidence/**','--maxWorkers=1'];start=time.monotonic();initial=mem();lo=initial
with (D/'actual.log').open('xb')as f:
 p=subprocess.Popen(args,cwd=C,env=env,stdout=f,stderr=subprocess.STDOUT)
 while p.poll() is None:lo=min(lo,mem());time.sleep(1)
 f.flush();os.fsync(f.fileno())
assert source()==[1490,'ea17acde35c89824d353ea64f852ba20e5059807c33d40ca2f989f2c9678ba0c'] and H((C/'vite.config.ts').read_bytes())=='21f12af3fe6bf2167722dc82f9b752b0e48088e872e03c052c4d30cb0cecd9eb'
log=(D/'actual.log').read_text();r={'terminal':'PASS_DEFAULT_FULL_SOURCE_VITEST_ONLY' if p.returncode==0 else 'HOLD_DEFAULT_FULL_SOURCE_VITEST','actualExit':p.returncode,'source':source(),'runtimeCommit':'0f4076bd9673c22459366ba7c28fa31f3b5e690a','argv':args,'initialMemAvailableKiB':initial,'minimumMemAvailableKiB':lo,'elapsedSeconds':time.monotonic()-start,'logSHA':H((D/'actual.log').read_bytes()),'summaryLines':[x for x in log.splitlines() if 'Test Files ' in x or 'Tests ' in x],'docLinkScriptNotRun':True,'browserNotRun':True,'defaultPrivateFlagsOff':True,'sourceUnchanged':True}
(D/'receipt.json').write_text(json.dumps(r,indent=2)+'\n');print(json.dumps(r,indent=2));raise SystemExit(p.returncode)
