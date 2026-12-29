"""Root-only two sequential scoped tests; no existing source stage edits/deletion."""
from pathlib import Path as P
import argparse,json,hashlib,subprocess,os,shutil,re,stat
D=P(__file__).resolve().parent; H=lambda b:hashlib.sha256(b).hexdigest();sha=lambda p:H(p.read_bytes())
BASE=P('/tmp/floorplan-combined1504-initial-actual/candidate');C=P('/workspace/scratch/ccdb7c42ce26/ah1200-reference-actual-v1/candidate')
OLD=P('/workspace/scratch/ccdb7c42ce26/combined1504-raw76-h1-v3-actual/B')
STAGE=P('/tmp/ah1200-native-raw-proof-stage-v1');OUT=P('/workspace/scratch/ccdb7c42ce26/ah1200-native-raw-proof-actual-v1');MIB=1048576
M=json.loads((D/'source-proof.json').read_text());RAW=json.loads((D/'raw-pins.json').read_text())
def inv(root):
 out={}
 for p in (root/'src').rglob('*'):
  if p.is_file():
   assert not p.is_symlink()
   out[str(p.relative_to(root))]=[p.stat().st_size,sha(p)]
 return out
def fp(r):return[len(r),H(''.join(p+'\0'+str(v[0])+'\0'+v[1]+'\n' for p,v in sorted(r.items())).encode())]
def resources(prestage=False,enforce=True):
 q={'memKiB':int(re.search(r'^MemAvailable:\s+(\d+) kB$',P('/proc/meminfo').read_text(),re.M)[1]),'workspaceFreeBytes':shutil.disk_usage(OUT.parent).free,'tmpFreeBytes':shutil.disk_usage('/tmp').free}
 if enforce:assert q['memKiB']>=4194304 and q['workspaceFreeBytes']>=400*MIB and q['tmpFreeBytes']>=(450 if prestage else 400)*MIB,'RESOURCE_HOLD'
 return q
def inventory(root):
 out={}
 for here,ds,fs in os.walk(root,followlinks=False):
  p=P(here)
  for n in ds+fs:
   q=p/n;k=q.relative_to(root).as_posix();v=q.lstat()
   if stat.S_ISLNK(v.st_mode):assert q.exists();out[k]=['link',os.readlink(q)]
   elif stat.S_ISDIR(v.st_mode):out[k]=['dir']
   elif stat.S_ISREG(v.st_mode):assert v.st_nlink==1;out[k]=['file',v.st_size,sha(q)]
   else:raise AssertionError('unexpected stage path '+k)
 return out
def ih(r):return H(json.dumps(r,sort_keys=True,separators=(',',':')).encode())
def save(p,v):
 assert not p.exists();b=(json.dumps(v,ensure_ascii=False,indent=2)+'\n').encode()
 with p.open('xb')as f:f.write(b);f.flush();os.fsync(f.fileno())
 assert p.read_bytes()==b
def check():
 a,b=inv(BASE),inv(C)
 assert fp(a)==M['base']==[1504,'f9dc0c8fd2b8bb1bd60ae8139a97b80af7035585caffbb6a77c7e61f0d3c7511']
 assert fp(b)==M['candidate']==[1507,'51cf31f3b0667b513a4fd4c549f895c91aa10736413edf91af123fcad52e56de']and b=={**a,**M['expectedSourceChanges']}
 assert sha(C/'vite.config.ts')==sha(BASE/'vite.config.ts')
 assert sha(C.parent/'vitest-ah-v2.log')==M['v2TargetLogSHA'] and sha(C.parent/'vitest-ah-regression-v2.log')==M['v2RegLogSHA']
 assert sha(D/'raw-worker.test.ts')==M['oldRawWorkerSHA256']
 assert sha(OLD/'receipt.json')==M['previous1504BReceiptSha256']and sha(OLD.parent/'B-independent.json')==M['previous1504BIndependentSha256']
 assert len(RAW['raw'])==18 and RAW['base']==M['base'] and RAW['transformed']==M['candidate']
 assert all((OLD/k).stat().st_size==v['bytes'] and sha(OLD/k)==v['sha256'] for k,v in RAW['raw'].items())
 for k,v in [('ah-serialized-worker.test.ts','e63c0e5b30edfcd316fc77d59c6793b09cdf6a0a0c3e15e048ab13235f46ee63')]:assert sha(D/k)==v
def init():
 check();pre=resources(True);assert not STAGE.exists()and not OUT.exists()
 old=inventory(C);shutil.copytree(C,STAGE,symlinks=True);assert inventory(STAGE)==old
 for n in ['raw-worker.test.ts','ah-serialized-worker.test.ts']:
  p=STAGE/'private-ah-native-worker'/n;p.parent.mkdir(exist_ok=True);shutil.copy2(D/n,p)
 new={**old,'private-ah-native-worker':['dir']}
 for n in ['raw-worker.test.ts','ah-serialized-worker.test.ts']:p=STAGE/'private-ah-native-worker'/n;new['private-ah-native-worker/'+n]=['file',p.stat().st_size,sha(p)]
 assert inventory(STAGE)==new and fp(inv(STAGE))==M['candidate']
 OUT.mkdir();save(OUT/'stage.json',{'terminal':'FRESH_SOURCE1507_STAGE_ONLY','source':M['candidate'],'inventorySHA256':ih(new),'sourceStage':str(STAGE),'preResources':pre,'afterResources':resources(),'untouchedOrigin':str(C),'noCleanup':True})
def run(arm):
 check();assert STAGE.is_dir()and OUT.is_dir();stage=json.loads((OUT/'stage.json').read_text());assert ih(inventory(STAGE))==stage['inventorySHA256'];pre=resources()
 raw=OUT/arm;log=OUT/(arm+'.log');assert not raw.exists() and not log.exists()
 cpu=re.search(r'^Cpus_allowed_list:\s*(\d+)',P('/proc/self/status').read_text(),re.M)[1]
 env={k:v for k,v in os.environ.items()if not k.startswith('VITE_') and k not in ('NODE_OPTIONS','FLOORPLAN_EXTERNAL_BUILTIN_TRANSFORMED_TEST','BL031_CARD_SSR_OUT')}
 env.update({'HIBIKI_CONTINUATION_PRIVATE_RAW_ARM':'B','PLACEMENT_TENANT_RAW_OUT':str(raw),'PLACEMENT_TENANT_RAW_PIN_FILE':str(D/'raw-pins.json'),'AH1200_NATIVE_RAW_OUT':str(raw),'AH1200_NATIVE_SOURCE_SHA':M['candidate'][1]})
 worker={'ordinary':'raw-worker.test.ts','fixture':'ah-serialized-worker.test.ts'}[arm]
 argv=['taskset','-c',cpu,'./node_modules/.bin/vitest','run','private-ah-native-worker/'+worker,'--maxWorkers=1']
 code=None;err=None
 with log.open('xb')as f:
  try:code=subprocess.run(argv,cwd=STAGE,env=env,stdout=f,stderr=subprocess.STDOUT,timeout=300).returncode
  except (OSError,subprocess.TimeoutExpired)as e:err=str(e)
  f.flush();os.fsync(f.fileno())
 post=resources(enforce=False);exact=False
 try:check();assert ih(inventory(STAGE))==stage['inventorySHA256'];exact=True
 except Exception as e:err=str(e)
 ok=code==0 and exact and err is None and post['memKiB']>=4194304 and post['workspaceFreeBytes']>=400*MIB and post['tmpFreeBytes']>=400*MIB
 save(OUT/(arm+'-process.json'),{'terminal':'PASS_SCOPED_PROCESS_ONLY'if ok else'HOLD','source':M['candidate'],'actualExit':code,'argv':argv,'pre':pre,'post':post,'error':err,'sourceExactAfter':exact,'logSHA':sha(log),'browserActual':False});assert ok
 assert re.search(r'Test Files\s+1 passed \(1\)',log.read_text())and re.search(r'Tests\s+1 passed \(1\)',log.read_text())
 proof={}
 actual={p.relative_to(raw).as_posix():p for p in raw.rglob('*') if p.is_file() and p.name!='receipt.json'}
 receipt=json.loads((raw/'receipt.json').read_text())
 if arm=='ordinary':
  assert receipt['terminal']=='PLACEMENT_TENANT_ISOLATED_RAW_B_PASS_ONLY'and set(actual)==set(RAW['raw'])
  for k,p in actual.items():assert p.read_bytes()==(OLD/k).read_bytes();proof[k]={'bytes':p.stat().st_size,'sha256':sha(p)}
  result='PASS_CURRENT_AH_SOURCE_ORDINARY_18_DIRECT_EXACT_NO_AH_SELECTED'
 else:
  assert receipt['terminal']=='PASS_NATIVE_AUTHORED_TRANSACTION_AND_ISOLATED_FIXTURE_GLB_ONLY'
  assert set(actual)=={'isolated-native.json','isolated-fixtures.csv','isolated-plan.dxf','isolated-plan.svg','isolated-ah1200.glb'}
  for k,p in actual.items():assert receipt['files'][k]=={'bytes':p.stat().st_size,'sha256':sha(p)};proof[k]=receipt['files'][k]
  assert receipt['serializedFixture']['triangles']==844 and receipt['serializedFixture']['draws']==5 and receipt['serializedFixture']['images']==0
  result='PASS_AH_NATIVE_ADD_REOPEN_AND_FIXTURE_ONLY_SERIALIZATION'
 save(OUT/(arm+'-independent.json'),{'terminal':result,'source':M['candidate'],'proof':proof,'receiptSHA256':sha(raw/'receipt.json'),'noAdoption':True,'noBrowser':True,'fullStoreGLB':False})
if __name__=='__main__':
 a=argparse.ArgumentParser();a.add_argument('phase',choices=['preflight','init','ordinary','fixture']);a.add_argument('--root-authorized',action='store_true');opt=a.parse_args();check()
 if opt.phase=='preflight':print('PASS_AH1507_SCOPED_SOURCE_PREFLIGHT_ONLY')
 else:
  assert opt.root_authorized
  if opt.phase=='init':init()
  else:run(opt.phase)
