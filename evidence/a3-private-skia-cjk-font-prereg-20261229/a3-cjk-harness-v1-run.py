"""Root-only private actual Skia CJK harness stage and one-arm runner."""
from pathlib import Path as P
import argparse,hashlib,json,os,re,shutil,subprocess,sys
BASE=P('/tmp/a3-worker-raster-parity-v2-stage-b')
STAGE=P('/tmp/a3-cjk-harness-v1-private-stage')
WORK=P('/tmp/a3-cjk-harness-v1.worker.ts')
COMPARE=P('/tmp/a3-cjk-harness-v1-compare.py')
PREFIX=P('/tmp/a3-cjk-harness-v1')
REL='scripts/offline-cg/a3CjkHarnessV1.worker.ts'
CONF='scripts/offline-cg/vitest.a3-cjk-harness-v1.config.ts'
SOURCE=[1317,'08bd8f958902991d05aa199acd2b6a159af6041df92fd82e0a895096a7d5c7b5']
CONFIG=b"""import {defineConfig,mergeConfig} from 'vitest/config';
import base from '../../vite.config';
export default mergeConfig(base,defineConfig({test:{environment:'node',include:['scripts/offline-cg/a3CjkHarnessV1.worker.ts'],pool:'forks',maxWorkers:1,testTimeout:120000}}));
"""
H=lambda b:hashlib.sha256(b).hexdigest()
G=lambda b:hashlib.sha1(f'blob {len(b)}\0'.encode()+b).hexdigest()
CFG=['vite.config.ts','package.json','package-lock.json','tsconfig.app.json','tsconfig.node.json','tsconfig.json']
LINKS=['src','public','node_modules']
PINS={WORK:'c0b0731518f86db108c5eb6e137835a2366feedf',COMPARE:'712ec87cdae40248943e8ec37d844d127aff8c7b'}
def fresh(p):assert not os.path.lexists(p),str(p)
def source(root):
 rows=[]
 for p in (root/'src').rglob('*'):
  assert not p.is_symlink(),str(p)
  if p.is_file():b=p.read_bytes();rows.append(f'{p.relative_to(root)}\0{len(b)}\0{H(b)}\n')
 return [len(rows),H(''.join(sorted(rows)).encode())]
def pre():
 assert source(BASE)==SOURCE
 for p,g in PINS.items():assert G(p.read_bytes())==g,str(p)
 assert H((BASE/'vite.config.ts').read_bytes())=='57f67251a0bba70e11c72aeb8eef7a4d31059155478185754b6b1614f87f1354'
 for p,h in [('/tmp/a3-worker-raster-parity-v2-b/receipt.json','f8803f1371f5971de2a3f22cb01f42b6243c35bca8328332ec488ed4eacd4785'),('/tmp/a3-worker-raster-parity-v2-b/ordinary.pdf','94df8a7890d4e0fe64ebf06fd8a4efe60716c8b6431d5536835670f305c69c7c'),('/tmp/a3-worker-raster-parity-v2-b/ordinary.svg','3c536890bbe0119392a9e2751ff5190966967b6564a0b0cf46e436f7c6f855a1'),('/tmp/a3-worker-raster-parity-v2-independent.json','42cf7df8db3fd8c44607bdf2e990bd84936f6e7e9b115d9c7531b1ddddb30fcc'),('/tmp/MUGI-A3-actual-normal-PDF-preview.png','cb647b9c3035f35f8ae906ed36599e59f7597c93abddbd32b17383a1b85a4c50')]:assert H(P(p).read_bytes())==h,p
def verify():
 pre();assert source(STAGE)==SOURCE
 for n in CFG:assert (BASE/n).read_bytes()==(STAGE/n).read_bytes()
 for n in LINKS:assert (STAGE/n).is_symlink()and (STAGE/n).resolve(strict=True)==(BASE/n).resolve(strict=True)
 assert (STAGE/REL).read_bytes()==WORK.read_bytes()and (STAGE/CONF).read_bytes()==CONFIG
 assert {p.relative_to(STAGE).as_posix()for p in (STAGE/'scripts').rglob('*')if p.is_file()}=={REL,CONF}
def rec(t):return P(str(PREFIX)+'-'+t+'-root.json')
def log(t):return P(str(PREFIX)+'-'+t+'-root.log')
def write(p,d):fresh(p);p.write_text(json.dumps(d,indent=2)+'\n');print(p.read_text(),flush=True)
def stage():
 pre();fresh(STAGE);fresh(rec('stage'));STAGE.mkdir();(STAGE/'scripts/offline-cg').mkdir(parents=True)
 for n in CFG:shutil.copy2(BASE/n,STAGE/n)
 for n in LINKS:(STAGE/n).symlink_to((BASE/n).resolve(strict=True),target_is_directory=True)
 (STAGE/REL).write_bytes(WORK.read_bytes());(STAGE/CONF).write_bytes(CONFIG)
 verify();write(rec('stage'),{'terminal':'HISTORICAL_SOURCE_EXACT_PRIVATE_HARNESS_STAGE_ONLY','source':SOURCE,'sourceReadOnlyLink':True,'ordinaryProductionFilesChanged':False,'actualBrowser':False})
def mem(t):
 m=int(re.search(r'^MemAvailable:\s+(\d+) kB$',P('/proc/meminfo').read_text(),re.M)[1])
 if m<4194304:
  p=rec(t+'-resource-first-hold')
  if not p.exists():write(p,{'terminal':'HOLD_BEFORE_EXECUTION','task':t,'MemAvailableKiB':m,'minimumKiB':4194304})
  raise SystemExit(f'resource HOLD {t}: {m} KiB')
 return m
def cpu():return re.search(r'^Cpus_allowed_list:\s+(\S+)',P('/proc/self/status').read_text(),re.M)[1].split(',')[0].split('-')[0]
def prior(t):
 q=json.loads(rec(t).read_bytes());assert q['terminal']=='ARM_PASS_ONLY'and q['source']==SOURCE and H(log(t).read_bytes())==q['logSHA'];return q
def run(t):
 verify();assert json.loads(rec('stage').read_bytes())['terminal']=='HISTORICAL_SOURCE_EXACT_PRIVATE_HARNESS_STAGE_ONLY'
 if t in ['b','a1']:prior('a0')
 if t=='a1':prior('b')
 m=mem(t);out=P(str(PREFIX)+'-'+t);fresh(out);fresh(log(t));fresh(rec(t));out.mkdir()
 e=os.environ.copy()
 for k in list(e):
  if k.startswith('VITE_')or k=='NODE_OPTIONS':e.pop(k,None)
 e['NODE_PATH']='/opt/codex/runtimes/codex-primary-runtime/dependencies/node/node_modules';e['FLOORPLAN_A3_CJK_ARM']=t;e['FLOORPLAN_A3_CJK_OUT']=str(out)
 cmd=['taskset','-c',cpu(),'./node_modules/.bin/vitest','run','--config',CONF,'--maxWorkers=1']
 with log(t).open('xb')as f:p=subprocess.run(cmd,cwd=STAGE,env=e,stdout=f,stderr=subprocess.STDOUT)
 raw=log(t).read_bytes();ok=p.returncode==0;checks={}
 try:verify();checks['sourceExact']=True
 except Exception as x:ok=False;checks['sourceHold']=str(x)
 clean=re.sub(rb'\x1b\[[0-?]*[ -/]*[@-~]',b'',raw);a=re.search(rb'Test Files\s+(\d+) passed \((\d+)\)',clean);b=re.search(rb'Tests\s+(\d+) passed \((\d+)\)',clean);valid=bool(a and b and int(a[1])==int(a[2])==int(b[1])==int(b[2])==1);ok=ok and valid
 if ok:
  try:
   rb=(out/'receipt.json').read_bytes();r=json.loads(rb);assert r['terminal']=='PRIVATE_SKIA_FONT_SELECTION_ARM_PASS_ONLY'and r['arm']==t and r['source']==SOURCE and r['originalPDFExact']==(t!='b');checks['receiptSHA']=H(rb)
  except Exception as x:ok=False;checks['receiptHold']=str(x)
 write(rec(t),{'terminal':'ARM_PASS_ONLY'if ok else'HOLD','source':SOURCE,'arm':t,'returncode':p.returncode,'argv':cmd,'logSHA':H(raw),'logBytes':len(raw),'MemAvailableKiB':m,'exactOneTest':valid,'actualBrowser':False,**checks});return 0 if ok else 2
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('task',choices=['pre','stage','verify','a0','b','a1','compare']);t=p.parse_args().task
 if t=='pre':pre();print('PRIVATE_A3_CJK_SOURCE_PRECHECK_EXACT')
 elif t=='stage':stage()
 elif t=='verify':verify();print('PRIVATE_A3_CJK_STAGE_EXACT')
 elif t=='compare':
  verify();[prior(a)for a in ('a0','b','a1')];sys.exit(subprocess.run([sys.executable,'-B',str(COMPARE)]).returncode)
 else:sys.exit(run(t))
