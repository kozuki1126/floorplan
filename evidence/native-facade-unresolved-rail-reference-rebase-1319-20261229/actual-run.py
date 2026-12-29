"""Root-only fresh isolated actual source stage and source/raster controls; requires V2 target/TSC."""
from pathlib import Path as P
import hashlib,json,os,re,shutil,subprocess,sys
BASE=P('/tmp/compact-unresolved-facade-rail-1319-v2-private')
STAGE=P('/tmp/compact-unresolved-facade-rail-1319-v2-actual-private')
PFX='/tmp/compact-unresolved-facade-rail-1319-v2-actual'
RUN=P('/tmp/compact-unresolved-facade-rail-1319-v2-run.py')
WORK=P('/tmp/compact-unresolved-facade-rail-1319.worker.ts')
RASTER=P('/tmp/compact-unresolved-facade-rail-1319-raster.py')
SRC=P('/tmp/compact-unresolved-facade-rail-1319-source-actual')
OUT=P('/tmp/compact-unresolved-facade-rail-1319-raster-actual')
EXPECTED=[1319,'1cca5a2f8d038589a28388b658b9b2b663e19cabf6f8018722520cf741228bc3']
REL='scripts/offline-cg/compactUnresolvedFacadeRail1319.worker.ts'
CONF='scripts/offline-cg/vitest.compact-unresolved-facade-rail-1319.config.ts'
CONFIG=b"""import {defineConfig,mergeConfig} from 'vitest/config';\nimport base from '../../vite.config';\nexport default mergeConfig(base,defineConfig({test:{environment:'node',include:['scripts/offline-cg/compactUnresolvedFacadeRail1319.worker.ts'],pool:'forks',maxWorkers:1,testTimeout:180000}}));\n"""
CFG=['vite.config.ts','package.json','package-lock.json','tsconfig.app.json','tsconfig.node.json','tsconfig.json']
LINKS=['src','node_modules','public','assets','evidence']
H=lambda b:hashlib.sha256(b).hexdigest()
G=lambda b:hashlib.sha1(f'blob {len(b)}\0'.encode()+b).hexdigest()
PINS={RUN:'61e2281a10f6715301f56b359c44c7d732ad2f21',WORK:'5ab43488d78daf319368218332b315eb2f48d5d2',RASTER:'9371a39c5d696c43e88946b4424fe635ccd7e5d9'}
def pre():
 for p,g in PINS.items():assert G(p.read_bytes())==g,p
 # exact existing normal runner verify: source and ordinary scripts, no actual worker in normal stage
 subprocess.run([sys.executable,'-B',str(RUN),'verify'],check=True)
 for task,terminal in [('target','TARGET_PASS_ONLY'),('app-tsc','APP_TSC_PASS_ONLY')]:
  p=P('/tmp/compact-unresolved-facade-rail-1319-v2-'+task+'.json');q=json.loads(p.read_bytes());assert q['terminal']==terminal and q['source']==EXPECTED and q['returncode']==0
  assert H(P('/tmp/compact-unresolved-facade-rail-1319-v2-'+task+'.log').read_bytes())==q['logSHA']
  if task=='target':assert q['counts']==[2,2,8,8]
def verify():
 pre()
 for p in CFG:assert (STAGE/p).read_bytes()==(BASE/p).read_bytes()
 for p in LINKS:assert (STAGE/p).is_symlink()and(STAGE/p).resolve(strict=True)==(BASE/p).resolve(strict=True)
 assert (STAGE/REL).read_bytes()==WORK.read_bytes()and(STAGE/CONF).read_bytes()==CONFIG
 assert {p.relative_to(STAGE).as_posix()for p in (STAGE/'scripts').rglob('*')if p.is_file()}=={REL,CONF}
def write(p,o):
 with P(p).open('x')as f:json.dump(o,f,indent=2);f.write('\n')
def stage():
 pre();assert not os.path.lexists(STAGE);STAGE.mkdir();(STAGE/'scripts/offline-cg').mkdir(parents=True)
 for p in CFG:shutil.copy2(BASE/p,STAGE/p)
 for p in LINKS:(STAGE/p).symlink_to((BASE/p).resolve(strict=True),target_is_directory=True)
 (STAGE/REL).write_bytes(WORK.read_bytes());(STAGE/CONF).write_bytes(CONFIG);verify()
 write(PFX+'-stage.json',{'terminal':'PRIVATE_SOURCE_ACTUAL_STAGE_EXACT','source':EXPECTED,'ordinaryStageUnchanged':True,'actualBrowser':False})
def mem(t):
 m=int(re.search(r'^MemAvailable:\s+(\d+) kB$',P('/proc/meminfo').read_text(),re.M)[1])
 if m<4194304:
  p=P(PFX+'-'+t+'-resource-hold-'+str(m)+'.json')
  if not p.exists():write(p,{'terminal':'HOLD_BEFORE_EXECUTION','task':t,'MemAvailableKiB':m,'minimumKiB':4194304})
  raise SystemExit(2)
 return m
def actual():
 verify();m=mem('source');assert not SRC.exists()
 cp=re.search(r'^Cpus_allowed_list:\s+(\S+)',P('/proc/self/status').read_text(),re.M)[1].split(',')[0].split('-')[0]
 cmd=['taskset','-c',cp,'./node_modules/.bin/vitest','run','--config',CONF,'--maxWorkers=1']
 e=os.environ.copy()
 for k in list(e):
  if k.startswith('VITE_')or k=='NODE_OPTIONS':e.pop(k,None)
 log=P(PFX+'-source.log')
 with log.open('xb')as f:r=subprocess.run(cmd,cwd=STAGE,env=e,stdout=f,stderr=subprocess.STDOUT)
 raw=log.read_bytes();verify();ok=r.returncode==0
 c=re.sub(rb'\x1b\[[0-?]*[ -/]*[@-~]',b'',raw)
 a=re.search(rb'Test Files\s+(\d+) passed \((\d+)\)',c);b=re.search(rb'Tests\s+(\d+) passed \((\d+)\)',c)
 counts=[int(a[1]),int(a[2]),int(b[1]),int(b[2])]if a and b else None
 ok=ok and counts==[1,1,1,1];receipt=None
 if ok:
  p=SRC/'receipt.json';q=json.loads(p.read_bytes());ok=q['terminal']=='COMPACT_UNRESOLVED_FACADE_REFERENCE_ACTUAL_SOURCE_PASS_ONLY'and q['source']==EXPECTED;receipt=H(p.read_bytes())
 write(PFX+'-source.json',{'terminal':'SOURCE_ACTUAL_PASS_ONLY'if ok else'HOLD','source':EXPECTED,'counts':counts,'returncode':r.returncode,'argv':cmd,'logSHA':H(raw),'logBytes':len(raw),'receiptSHA':receipt,'MemAvailableKiB':m})
 return 0 if ok else 2
def raster(task):
 verify();q=json.loads(P(PFX+'-source.json').read_bytes());assert q['terminal']=='SOURCE_ACTUAL_PASS_ONLY'and q['receiptSHA']==H((SRC/'receipt.json').read_bytes())
 return subprocess.run([sys.executable,'-B',str(RASTER),task]).returncode
if __name__=='__main__':
 t=sys.argv[1]
 if t=='pre':pre();print('PRIVATE_SOURCE_ACTUAL_PREFLIGHT_EXACT')
 elif t=='stage':stage()
 elif t=='verify':verify();print('PRIVATE_ACTUAL_STAGE_EXACT')
 elif t=='actual':sys.exit(actual())
 elif t in ('raster-pre','render','compare'):sys.exit(raster('pre'if t=='raster-pre'else t))
 else:raise SystemExit(2)
