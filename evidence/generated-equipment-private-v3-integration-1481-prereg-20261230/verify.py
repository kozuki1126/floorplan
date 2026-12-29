"""Root-authorized isolated private V3 source/build/raw gates. Never edits base, never moves branch."""
import argparse,hashlib,json,os,re,shutil,subprocess
from pathlib import Path as P
D=P(__file__).resolve().parent;H=lambda b:hashlib.sha256(b).hexdigest()
def blob(p):b=p.read_bytes();return {'bytes':len(b),'sha256':H(b),'git':hashlib.sha1(f'blob {len(b)}\0'.encode()+b).hexdigest()}
def inv(r,sub):
 d={}
 for p in (r/sub).rglob('*'):
  if p.is_file()and '__pycache__'not in p.parts:
   assert not p.is_symlink();b=p.read_bytes();d[p.relative_to(r).as_posix()]=[len(b),H(b)]
 return d
def fp(d):return[len(d),H(''.join(k+'\0'+str(n)+'\0'+h+'\n'for k,(n,h)in sorted(d.items())).encode())]
def files(r):return{p.relative_to(r).as_posix():blob(p)for p in r.rglob('*')if p.is_file()and not p.is_symlink()}
def inventory(r):return{p.relative_to(r).as_posix():p for p in r.rglob('*')if p.is_file()and not p.is_symlink()}
def dual(a,b,v):
 assert a.stat().st_size==b.stat().st_size==v['bytes'];h=hashlib.sha256();g=hashlib.sha1(f'blob {v["bytes"]}\0'.encode());before=[a.stat(),b.stat()]
 with a.open('rb')as f,b.open('rb')as t:
  while True:
   x,y=f.read(1024*1024),t.read(1024*1024);assert x==y
   if not x:break
   h.update(x);g.update(x)
 assert h.hexdigest()==v['sha256'] and ('git'not in v or g.hexdigest()==v['git'])
 assert all((x.st_size,x.st_mtime_ns,x.st_ino)==(y.st_size,y.st_mtime_ns,y.st_ino)for x,y in zip(before,[a.stat(),b.stat()]))
def compare(a,b,pins,exclude=()):
 aa,bb=inventory(a),inventory(b);assert set(aa)-set(exclude)==set(bb)-set(exclude)==set(pins)-set(exclude)
 for k,v in pins.items():
  if k not in exclude:dual(aa[k],bb[k],v)
def res(work):
 m=int(re.search(r'^MemAvailable:\s+(\d+) kB$',P('/proc/meminfo').read_text(),re.M)[1]);assert m>=4194304 and shutil.disk_usage(work.parent).free>=400*1024**2,'RESOURCE_PRELAUNCH_HOLD';return m
def save(p,q):p.write_text(json.dumps(q,ensure_ascii=False,indent=2)+'\n')
V1='VITE_ARCHIVE_GENERATED_REFERENCE_PANEL_V1';V2='VITE_ARCHIVE_GENERATED_REFERENCE_PANEL_V2';V3='VITE_ARCHIVE_GENERATED_REFERENCE_PANEL_V3'
PLAN=json.loads((D/'plan.json').read_text())
ACTIVE={V1:'1',V2:'1',V3:'1'}
FLAGS={**PLAN['priorModes'],'archive-v3':ACTIVE,'v3-alone':{V3:'1'},'v3-no-v2':{V1:'1',V3:'1'},'v3-no-v1':{V2:'1',V3:'1'}}
# Test all 20 other prior active flag routes (including YORU) with full V3 prerequisites.
other=[k for k in PLAN['priorBuildOutputs'] if k not in ('off','archive','archive-v2')]
assert len(other)==22
for k in other:FLAGS['v3-conflict-'+k]={**PLAN['priorModes'][k],**ACTIVE}
NEG=set(PLAN['priorNegatives'])|{'v3-alone','v3-no-v2','v3-no-v1'}|{'v3-conflict-'+k for k in other}
assert len(FLAGS)==81 and len(NEG)==55
TARGET=['src/lib/archiveEquipmentReferenceV3.test.tsx','src/lib/archiveGeneratedPrivateBuildTransformV1.test.ts','src/lib/archiveGeneratedPrivateLoaderV1.test.ts','src/lib/archiveGeneratedReferenceSourceV1.test.ts','src/components/ArchiveGeneratedReferencePanelV1.test.tsx','src/lib/baggingArchivePanelControllerV2.test.ts','src/components/ArchiveGeneratedReferencePanelV2.test.tsx']
def env(extra={}):return{**{k:v for k,v in os.environ.items()if not k.startswith('VITE_')and k not in('NODE_OPTIONS','FLOORPLAN_EXTERNAL_BUILTIN_TRANSFORMED_TEST')},**extra}
class Gate:
 def __init__(self,a):
  self.D=D;self.W=a.work;self.P=D/'payload';p=D/'plan.json';assert H(p.read_bytes())==a.expected_plan_sha;self.m=json.loads(p.read_text());self.B=P(self.m['baseDir']);self.C=self.W/'candidate-private';assert self.m['rootAuthorizationRequired']and self.m['noBrowserClaim']
 def base(self):
  assert fp(inv(self.B,'src'))==self.m['baseSource']and fp(inv(self.B,'scripts'))==self.m['baseScripts']
  assert blob(self.B/'src/App.tsx')==self.m['baseApp']and blob(self.B/'vite.config.ts')==self.m['baseVite']
  assert len(self.m['delta'])==12 and len(self.m['transports'])==2
  for k,v in self.m['delta'].items():
   assert blob(self.P/k)==v['new']
   if v['old']is None:assert not(self.B/k).exists()
   else:assert blob(self.B/k)==v['old']and k=='vite.config.ts'
  for t in self.m['transports']:assert blob(P(t['local']))=={k:t[k]for k in ('bytes','sha256','git')}
  assert blob(D/'transformed-App-v3.tsx')==self.m['transformedApp']
  assert len(self.m['priorBuildOutputs'])==25 and len(self.m['priorNegatives'])==30
  assert H((P('/tmp/yoru-hierarchy-private-export-v1-compact1470-matrix')/'plan.json').read_bytes())==self.m['priorMatrixPlanSHA']
  assert H((self.B.parent/'matrix-final.json').read_bytes())==self.m['priorMatrixFinalSHA']
  assert H((D/'raw-worker-full.test.ts').read_bytes())==self.m['fullRawWorkerSHA']
  assert H((D/'raw-pins.json').read_bytes())==self.m['rawPinsSHA']and H((D/'raw-worker.test.ts').read_bytes())==self.m['rawWorkerSHA']
 def candidate(self):
  self.base();a=inv(self.B,'src');c=inv(self.C,'src')
  assert fp(c)==self.m['candidateSource']and fp(inv(self.C,'scripts'))==self.m['baseScripts']
  assert {k for k in set(a)|set(c)if a.get(k)!=c.get(k)}=={k for k in self.m['delta']if k.startswith('src/')}
  for k,v in self.m['delta'].items():assert blob(self.C/k)==v['new']
  for k in ('package.json','package-lock.json','tsconfig.json','tsconfig.app.json','tsconfig.node.json','index.html','README.md','src/App.tsx'):assert (self.C/k).read_bytes()==(self.B/k).read_bytes()
  for t in self.m['transports']:assert (self.C/t['path']).is_symlink()and blob(self.C/t['path'])=={k:t[k]for k in ('bytes','sha256','git')}
  return fp(c)
 def stage(self):
  self.base();assert not self.W.exists();res(self.W);self.W.mkdir();shutil.copytree(self.B,self.C,symlinks=True)
  for k,v in self.m['delta'].items():
   p=self.C/k;p.parent.mkdir(parents=True,exist_ok=True);shutil.copy2(self.P/k,p)
  # Existing isolated checkout evidence is a symlink. Replace only stage's link;
  # symlink old children and the two exact committed ZIP inputs (no binary duplication).
  e=self.C/'evidence';assert e.is_symlink();old=e.resolve();e.unlink();e.mkdir()
  excluded={P(t['path']).parts[1]for t in self.m['transports']}
  for ch in old.iterdir():
   if ch.name not in excluded:(e/ch.name).symlink_to(ch,target_is_directory=ch.is_dir())
  for t in self.m['transports']:
   dest=self.C/t['path'];dest.parent.mkdir();dest.symlink_to(P(t['local']).resolve())
  save(self.W/'stage.json',{'terminal':'SOURCE_EXACT_STAGE_ONLY','source':self.candidate(),'transportSymlinksOnlyInIsolatedStage':True,'normalRegistryUnchanged':True,'noAdoption':True})
 def run(self,name,args,mode='off',cwd=None,extra={},negative=False):
  self.candidate();m=res(self.W);log=self.W/(name+'.log');assert not log.exists()
  cpu=re.search(r'^Cpus_allowed_list:\s*(\d+)',P('/proc/self/status').read_text(),re.M)[1]
  argv=['taskset','-c',cpu,*args]
  with log.open('xb')as f:r=subprocess.run(argv,cwd=cwd or self.C,env=env({**FLAGS[mode],**extra}),stdout=f,stderr=subprocess.STDOUT,timeout=300)
  ok=r.returncode!=0 if negative else r.returncode==0
  save(self.W/(name+'.json'),{'terminal':'PASS_PROCESS_ONLY'if ok else'HOLD','actualExit':r.returncode,'mode':mode,'source':self.candidate(),'preMemKiB':m,'argv':argv,'logSHA':H(log.read_bytes()),'noBrowserClaim':True});assert ok
 def target(self,mode):
  assert mode in ('off','archive-v3');name='target-'+mode
  self.run(name,['./node_modules/.bin/vitest','run','--maxWorkers=1','--exclude','evidence/**',*TARGET],mode)
  log=(self.W/(name+'.log')).read_text();assert re.search(r'Test Files\s+7 passed \(7\)',log)and re.search(r'Tests\s+25 passed \(25\)',log),'target counts HOLD'
 def tsc(self):
  self.run('app-tsc',['./node_modules/.bin/tsc','--noEmit','-p','tsconfig.app.json'])
  self.run('node-tsc',['./node_modules/.bin/tsc','--noEmit','-p','tsconfig.node.json'])
  W=self.W/'typecheck-v3';assert not W.exists();shutil.copytree(self.C,W,symlinks=True);shutil.copy2(D/'transformed-App-v3.tsx',W/'src/App.tsx');assert fp(inv(W,'src'))==self.m['transformedAppSource']
  self.run('transformed-app-tsc',['./node_modules/.bin/tsc','--noEmit','-p','tsconfig.app.json'],cwd=W)
  assert fp(inv(W,'src'))==self.m['transformedAppSource']
 def build(self,mode):
  assert mode in FLAGS;out=self.W/('dist-'+mode);assert not out.exists()
  self.run('build-'+mode,['./node_modules/.bin/vite','build','--outDir',str(out)],mode,negative=mode in NEG)
  if mode in NEG:
   log=(self.W/('build-'+mode+'.log')).read_text();assert not out.exists(),'reject boundary HOLD'
   if mode in self.m['yoruNegatives']:assert 'Private YORU drawing reference cannot be combined with another private UI pilot.'in log
   else:assert any(t in log for t in ['Private archive V3','Private archive V2','Private generated archive reference cannot be combined','Floor point','Compact touch','IME boundary','Keyboard anchor','External builtin delivery V1 cannot combine with another pilot.','cannot be combined with another private','cannot combine with another private']),'reject message HOLD'
  elif mode in self.m['priorBuildOutputs']:
   prior=P(self.m['priorBuildDirs'][mode]);pins=self.m['priorBuildOutputs'][mode];compare(prior,out,pins)
  else:
   assert mode=='archive-v3';prior=P(self.m['priorBuildDirs']['archive-v2']);base=self.m['priorBuildOutputs']['archive-v2'];after=files(out);new={f"private-archive/{t['id']}.zip":{k:t[k]for k in('bytes','sha256','git')}for t in self.m['transports']}
   assert set(after)==set(base)|set(new)and all(after[k]==v for k,v in new.items())and all(after[k]==v for k,v in base.items()if k!='index.html')and (prior/'index.html').read_bytes()!=(out/'index.html').read_bytes()
   compare(prior,out,base,('index.html',*new));assert blob(prior/'index.html')==base['index.html'];index=(out/'index.html').read_text();assert '機器・架台 (2)'in index and '外観・設置・動作 HOLD'in index
  save(self.W/('build-'+mode+'-independent.json'),{'terminal':'PASS_BUILD_BOUNDARY_ONLY','mode':mode,'priorOutputsExact':mode in self.m['priorBuildOutputs'],'newExactlyTwoPrivateZIPs':mode=='archive-v3','rejectNoDist':mode in NEG,'noBrowserClaim':True})
 def raw(self,arm):
  assert arm in ('A0','B','A1','full');self.candidate();full=arm=='full';S=P(self.m['fullSourceDir'])if full else self.C if arm=='B'else self.B;W=self.W/('raw-stage-'+arm);out=self.W/('raw-'+arm);assert not W.exists()and not out.exists();res(self.W);shutil.copytree(S,W,symlinks=True,ignore=shutil.ignore_patterns('private-raw-worker'))
  if full:
   assert fp(inv(S,'src'))==self.m['fullBaseSource']
   for k in self.m['delta']:
    dest=W/k;dest.parent.mkdir(parents=True,exist_ok=True);shutil.copy2(self.P/k,dest)
   assert fp(inv(W,'src'))==self.m['fullCandidateSource']
  before=inv(W,'src')
  extra=W/'private-raw-worker';extra.mkdir();shutil.copy2(D/('raw-worker-full.test.ts'if full else'raw-worker.test.ts'),extra/'actual.test.ts')
  pin=D/'raw-pins.json';q=json.loads(pin.read_text());assert q['base']==self.m['baseSource']and q['transformed']==self.m['candidateSource']and len(q['raw'])==18
  self.run('raw-'+arm,['./node_modules/.bin/vitest','run','private-raw-worker/actual.test.ts','--maxWorkers=1'],cwd=W,extra={'HIBIKI_CONTINUATION_PRIVATE_RAW_ARM':'B'if full else arm,'PLACEMENT_TENANT_RAW_OUT':str(out),'PLACEMENT_TENANT_RAW_PIN_FILE':str(pin),'PLACEMENT_IME_FULL_SOURCE_SHA':self.m['fullCandidateSource'][1]})
  assert before==inv(W,'src')and inv(S,'scripts')==inv(W,'scripts')
  r=json.loads((out/'receipt.json').read_text());assert r['terminal']==('FLOOR_COMPACT_FULL_1454_RAW_B_PASS_ONLY'if full else'PLACEMENT_TENANT_ISOLATED_RAW_'+arm+'_PASS_ONLY')
  prior=P(self.m['fullRawPriorDir']if full else self.m['rawPriorDir']);pins=self.m['fullRaw']if full else q['raw'];compare(prior,out,pins,('receipt.json',))
  save(self.W/('raw-'+arm+'-independent.json'),{'terminal':'PASS_RAW22_DIRECT_EXACT_ONLY'if full else'PASS_RAW18_DIRECT_EXACT_ONLY','arm':arm,'outputFiles':len(pins),'ordinary17':True,'privateContinuationExisting1':True,'hibikiNegativeNoSvg':True})
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('--expected-plan-sha',required=True);p.add_argument('--work',type=P,required=True);p.add_argument('--root-authorized',action='store_true');p.add_argument('mode',choices=['preflight','stage','target','tsc','build','raw']);p.add_argument('--variant')
 a=p.parse_args();g=Gate(a)
 if a.mode=='preflight':g.base();print('PASS_BASE_PREFLIGHT_ONLY')
 else:
  assert a.root_authorized,'ROOT_AUTHORIZATION_REQUIRED'
  if a.mode in ('target','build','raw'):getattr(g,a.mode)(a.variant)
  else:getattr(g,a.mode)()
