"""Root-only offline source ZIP actual; no browser, download or public activation."""
from pathlib import Path as P
import argparse,hashlib,importlib.util,json,os,re,shutil,subprocess,sys
B=P('/tmp/opening-pair-private-ui-1314-v3-private')
ACTUAL_B=P('/tmp/opening-pair-private-ui-1314-v3-actual-private')
OUT=P('/tmp/opening-pair-private-zip-actual-1314-v3')
STAGE=P('/tmp/opening-pair-private-ui-1314-v3-clean-v2.py')
WORKER=P('/tmp/opening-pair-private-zip-1314-v3.worker.ts')
CMP=P('/tmp/opening-pair-private-zip-1314-v3-compare.py')
REL='scripts/opening-pair-private-zip-1314-v3.actual.test.ts'
NEW=(1314,'7fbb0ac2030a53a36052f594c5d1fcc62d0485fe9f94f49fdd611e9d93632795')
PINS={STAGE:'962c38c79b38c64f6bf44df4c6e52c2c7334a395',WORKER:'d8627474c20c6d9b131580f821a55b27a1d345a9',CMP:'233e907c4e6e8bf9859524682ba85da057423a9d'}
H=lambda b:hashlib.sha256(b).hexdigest()
G=lambda b:hashlib.sha1(f'blob {len(b)}\0'.encode()+b).hexdigest()
def pin(p,g):b=p.read_bytes();assert G(b)==g,str(p);return b
def fresh(p):assert not os.path.lexists(p),str(p)
def rec(t):return P(str(OUT)+'-'+t+'.json')
def log(t):return P(str(OUT)+'-'+t+'.log')
def write(p,d):fresh(p);p.write_text(json.dumps(d,ensure_ascii=False,indent=2)+'\n');print(p.read_text(),flush=True)
for p,g in PINS.items():pin(p,g)
spec=importlib.util.spec_from_file_location('opening_pair_private_stage_exact',STAGE);stage=importlib.util.module_from_spec(spec);spec.loader.exec_module(stage)
def pre(requireWorker=False):
 assert stage.NEW==NEW and stage.B==B and stage.verify()
 assert stage.prior('target')['actualCounts']==[6,21]
 assert stage.prior('app-tsc')['returncode']==0 and stage.prior('node-tsc')['returncode']==0
 assert stage.prior('build-off')['all8ByteExact']
 a=stage.prior('build-on');assert a['same7NonIndex']and a['onePrivateActionMarker']
 assert stage.prior('build-conflict')['explicitCombinedFlagRejectedBeforeOutput']
 if requireWorker:
  a,i=stage.source(B);b,j=stage.source(ACTUAL_B,True);assert a==b and stage.inv(b)==NEW and all(i[k][:2]!=j[k][:2]for k in a)
  for n in stage.CFG:assert (B/n).read_bytes()==(ACTUAL_B/n).read_bytes()
  for n in stage.LINKS:assert (ACTUAL_B/n).is_symlink() and (ACTUAL_B/n).resolve(strict=True)==(B/n).resolve(strict=True)
  scripts=lambda q:{f.relative_to(q/'scripts').as_posix():stage.sig(f.read_bytes())for f in(q/'scripts').rglob('*')if f.is_file()}
  assert scripts(ACTUAL_B)=={**scripts(B),REL.removeprefix('scripts/'):stage.sig(pin(WORKER,PINS[WORKER]))}
  pin(ACTUAL_B/REL,PINS[WORKER]);assert not(ACTUAL_B/REL).is_symlink()and(ACTUAL_B/REL).stat().st_nlink==1
  assert not(B/REL).exists()
 return True
def prepare():
 pre();fresh(B/REL);fresh(ACTUAL_B);fresh(rec('stage'));fresh(OUT);assert shutil.disk_usage(ACTUAL_B.parent).free>=100*1024*1024
 before=stage.source(B);ACTUAL_B.mkdir()
 for n in ('src','assets','scripts'):shutil.copytree(B/n,ACTUAL_B/n,symlinks=True,copy_function=shutil.copy2)
 for n in stage.CFG:shutil.copy2(B/n,ACTUAL_B/n)
 for n in stage.LINKS:assert (B/n).is_symlink();(ACTUAL_B/n).symlink_to((B/n).resolve(strict=True),target_is_directory=True)
 (ACTUAL_B/REL).write_bytes(pin(WORKER,PINS[WORKER]));pre(True);assert stage.source(B)==before
 write(rec('stage'),{'terminal':'PRIVATE_ZIP_ACTUAL_WORKER_STAGED_EXACT_ONLY','source':NEW,'actualStage':str(ACTUAL_B),'ordinaryCandidateStageUnchanged':True,'workerGit':PINS[WORKER],'comparatorGit':PINS[CMP],'basePairActualArchiveGit':'28942402b58b7b1e0d5102b0a453d57d557d5ef8','target':[6,21],'appNodeTsc':True,'off8Exact':True,'on7ExactOneMarker':True,'combinedFlagRejected':True,'browserAdmission':False,'adoption':False})
def mem(t):
 m=int(re.search(r'^MemAvailable:\s+(\d+) kB$',P('/proc/meminfo').read_text(),re.M).group(1))
 if m<4194304:
  p=rec(t+'-resource-first-hold')
  if not p.exists():write(p,{'terminal':'HOLD_BEFORE_EXECUTION','task':t,'MemAvailableKiB':m,'minimumKiB':4194304})
  raise SystemExit(f'resource HOLD {t}: {m} KiB')
 return m
def prior(t):
 d=json.loads(rec(t).read_bytes());assert d['terminal']==t.upper()+'_PASS_ONLY'and d['source']==list(NEW)and H(log(t).read_bytes())==d['logSha256']and d['sourceExact'];return d
def verify_actual():
 d=json.loads((OUT/'receipt.json').read_bytes());assert d['terminal']=='OPENING_PAIR_PRIVATE_ZIP_ACTUAL_SOURCE_WRITTEN_ONLY'and d['source']==list(NEW)and d['atomicBatchRename']and d['oneArchiveArtifactPerCase']
 assert not d['browser']and d['actualDownloadCount']is None and [x['id']for x in d['cases']]==['fos6','wallpair']and len(d['negative'])==24 and all(x['outputFiles']==0 for x in d['negative'])
 for c in d['cases']:
  for n,v in c['files'].items():
   b=(OUT/'atomic-archives'/c['id']/n).read_bytes();assert len(b)==v['bytes']and H(b)==v['sha256']
 return H((OUT/'receipt.json').read_bytes())
def run(t,cmd,extra=None):
 pre(True);m=mem(t);fresh(log(t));fresh(rec(t));e=stage.env('off');e.update(extra or {});cmd=['taskset','-c',stage.cpu(),*cmd]
 with log(t).open('xb')as f:r=subprocess.run(cmd,cwd=ACTUAL_B,env=e,stdout=f,stderr=subprocess.STDOUT)
 raw=log(t).read_bytes();ok=r.returncode==0;checks={}
 try:pre(True);checks['sourceExact']=True
 except Exception as ex:ok=False;checks.update(sourceExact=False,sourceError=str(ex))
 try:
  if t=='actual':
   clean=re.sub(rb'\x1b\[[0-?]*[ -/]*[@-~]',b'',raw);a=re.search(rb'Test Files\s+(\d+) passed \((\d+)\)',clean);b=re.search(rb'Tests\s+(\d+) passed \((\d+)\)',clean)
   assert a and b and [int(a[1]),int(a[2]),int(b[1]),int(b[2])]==[1,1,1,1]
   checks['actualCounts']=[1,1];checks['workerReceiptSHA256']=verify_actual()
  else:
   q=prior('actual');assert verify_actual()==q['workerReceiptSHA256']
   d=json.loads(raw);assert d['terminal']=='OPENING_PAIR_PRIVATE_ZIP_ACTUAL_SOURCE_RAW_TARGET_ONLY_PASS'and d['source']==list(NEW)and d['oneArchiveArtifactPerCase']and d['negativeNoArchive']==24 and not d['browser']and d['actualDownloadCount']is None
   checks['compareTerminal']=d['terminal']
 except Exception as ex:ok=False;checks['actualGateError']=str(ex)
 write(rec(t),{'terminal':t.upper()+'_PASS_ONLY'if ok else'HOLD','source':NEW,'argv':cmd,'returncode':r.returncode,'logSha256':H(raw),'logBytes':len(raw),'MemAvailableKiBBefore':m,**checks,'publicActivation':False,'browserAdmission':False,'adoption':False})
 if not ok:raise SystemExit(r.returncode or 2)
def actual():
 pre(True);d=json.loads(rec('stage').read_bytes());assert d['terminal']=='PRIVATE_ZIP_ACTUAL_WORKER_STAGED_EXACT_ONLY'and d['source']==list(NEW)
 fresh(OUT);run('actual',['./node_modules/.bin/vitest','run',REL,'--maxWorkers=1','--exclude','evidence/**'],{'FP_OPENING_PAIR_ZIP_OUT':str(OUT)})
def compare():
 pre(True);p=prior('actual');assert verify_actual()==p['workerReceiptSHA256'];pin(CMP,PINS[CMP]);run('compare',[sys.executable,'-B',str(CMP),str(OUT)])
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('action',choices=['pre','prepare','actual','compare','all']);t=p.parse_args().action
 if t=='pre':pre();print(json.dumps({'terminal':'PRIVATE_ZIP_ACTUAL_PRECHECK_EXACT_ONLY','source':NEW,'target':[6,21],'offOnConflictGates':True},indent=2))
 elif t=='prepare':prepare()
 elif t=='actual':actual()
 elif t=='compare':compare()
 else:prepare();actual();compare()
