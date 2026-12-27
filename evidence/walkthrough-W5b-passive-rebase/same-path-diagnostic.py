#!/usr/bin/env python3
"""Distinct fixed-path diagnostic for inherited ThreePreview timeout, not an adoption gate."""
import pathlib,hashlib,json,shutil,os,subprocess,time,sys
A=pathlib.Path('/tmp/cg-passive-ceiling-MUGI-v2-source');B=pathlib.Path('/tmp/W5b-PASSIVE-v3-source')
ROOT=pathlib.Path('/tmp/W5b-PASSIVE-inherited-fixed-path-diagnostic')
OUT=pathlib.Path('/tmp/W5b-PASSIVE-inherited-fixed-path-receipt')
HA='6f2ef1edd080a0a4385aeff54539e2bc668b3094592c4c0e504666fdc330a6d2';HB='ec4d5fa2a9db52244a6b1faa088a9d647b6592c92cf006514ad508e573d1868c';DATA='7f054abdbcabb0e3f5ac7cb02081b0e17832f07088fea8a8676c894384c2b168'
TEST='CG removes exactly trusted generated planning leaves and preserves all other mesh identity, ordinary artifact untouched|passive opt-in changes only known registered white ceiling emissive values and leaves unknown ceiling materials and legacy repeat exact'
def h(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def inv(r,groups):return {str(p.relative_to(r)):h(p)for g in groups.split('/')for p in(r/g).rglob('*')if p.is_file()}
def d(m):return hashlib.sha256(json.dumps(m,sort_keys=True,separators=(',',':')).encode()).hexdigest()
def text(f):
 try:return pathlib.Path(f).read_text()
 except OSError:return None
def host():
 cpu=text('/proc/stat');mem=text('/proc/meminfo')
 return {'monotonicNs':time.monotonic_ns(),'cpuStat':cpu.splitlines()[0]if cpu else None,'loadavg':text('/proc/loadavg'),'memAvailable':next((s for s in mem.splitlines()if s.startswith('MemAvailable:')),None)if mem else None,'affinity':sorted(os.sched_getaffinity(0))}
def write(r): (OUT/'receipt.json').write_text(json.dumps(r,indent=2,ensure_ascii=False)+'\n')
assert sys.argv[1:]==['--run-private-diagnostic'];assert not ROOT.exists()and not OUT.exists()
a,b=inv(A,'src'),inv(B,'src');data=inv(A,'assets/public/scripts')
assert (len(a),d(a),len(b),d(b),len(data),d(data))==(1189,HA,1195,HB,318,DATA)and inv(B,'assets/public/scripts')==data
changes={k for k in a.keys()|b.keys()if a.get(k)!=b.get(k)};assert len(changes)==10
files=['index.html','package.json','package-lock.json','tsconfig.app.json','tsconfig.json','tsconfig.node.json','vite.config.ts'];links=['assets','public','scripts','docs','evidence','node_modules']
assert all(h(A/f)==h(B/f)for f in files)
assert all((A/f).resolve()==(B/f).resolve()for f in links)
ROOT.mkdir();OUT.mkdir();shutil.copytree(A/'src',ROOT/'src',copy_function=shutil.copy2)
for f in files:shutil.copy2(A/f,ROOT/f)
for f in links:(ROOT/f).symlink_to((A/f).resolve(),target_is_directory=True)
assert not (ROOT/'dist').exists()
r={'scope':'fixed private path diagnostic only; original 5s full/isolated HOLD preserved; no source test changes, no browser build or adoption','sourceA':HA,'sourceB':HB,'test':TEST,'timeoutMs':5000,'arms':{},'terminal':'PENDING'};write(r)
for label,source,target in [('A0',A,a),('B',B,b),('A1',A,a)]:
 for k in sorted(changes):
  dst=ROOT/k
  if k in target:
   dst.parent.mkdir(parents=True,exist_ok=True);shutil.copy2(source/k,dst)
  elif dst.exists():dst.unlink()
 current=inv(ROOT,'src');assert current==target and inv(ROOT,'assets/public/scripts')==data and not(ROOT/'dist').exists()
 before=host();start=time.monotonic_ns();path=OUT/(label+'.log')
 cmd=['./node_modules/.bin/vitest','run','src/components/ThreePreview.test.ts','--maxWorkers=1','--testTimeout=5000','-t',TEST]
 with path.open('wb') as f:
  run=subprocess.Popen(cmd,cwd=ROOT,stdout=f,stderr=subprocess.STDOUT)
  pid,status,usage=os.wait4(run.pid,0);run.returncode=os.waitstatus_to_exitcode(status)
 after=host();wall=(time.monotonic_ns()-start)/1e9
 assert inv(ROOT,'src')==target and inv(ROOT,'assets/public/scripts')==data
 r['arms'][label]={'code':run.returncode,'sourceSHA':d(target),'cmd':cmd,'logSHA':h(path),'wallSeconds':wall,'rusage':{'user':usage.ru_utime,'sys':usage.ru_stime,'rssKiB':usage.ru_maxrss,'majorFaults':usage.ru_majflt,'minorFaults':usage.ru_minflt,'voluntaryContextSwitches':usage.ru_nvcsw,'involuntaryContextSwitches':usage.ru_nivcsw,'inputBlocks':usage.ru_inblock,'outputBlocks':usage.ru_oublock},'hostBefore':before,'hostAfter':after};write(r)
# Always retain all three independent results; do not interpret pass as adoption.
assert inv(A,'src')==a and inv(B,'src')==b
r['terminal']='FIXED_PATH_DIAGNOSTIC_COMPLETE';write(r)
print(json.dumps(r,indent=2,ensure_ascii=False))
