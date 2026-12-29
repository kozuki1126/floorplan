"""Root-only private validation ImageBitmap close A0/B qualification; no native/public browser, no source deployment."""
from pathlib import Path as P
import argparse,hashlib,json,os,re,shutil,subprocess
BASE=P('/tmp/combined-dirty-idb-1315-private')
PRE=P('/tmp/combined-dirty-idb-1315-root-adoption-proof.json')
PREFIX=P('/tmp/asset-validation-imagebitmap-1315')
PAY=P('/tmp/asset-validation-imagebitmap-v1-payload')
PIN={
 'base':[1315,'c01b962b22f2072d2ec10016ba40e9bd8f771bd1fa6e41a350565e9b92a3c1ad'],
 'a0':[1316,'c1a47eef42b5e77b3d86dbbb5af4c45d33e31c23125596a01c4ba8e8a6890e90'],
 'b':[1316,'4f8331a920dc5c855205d83cfa3af6dcf758c9c68b0a95c1563385a5559de8ce'],
 'pre':'ccc77b0b3938ed909bfa052f47e43efcfb268280c29c23f2b79e8f647dcc88f6',
 'config':'57f67251a0bba70e11c72aeb8eef7a4d31059155478185754b6b1614f87f1354',
 'runtimePre':[12481,'f6c6e96268ec90b047b465cdf05c8818496a0ae72367cf20ca5cd14889770206','efbbdd704adb683422c751649bd622998447ff7b'],
 'runtimePost':[13595,'1bdbf911e81410a4444194cc1b6532bee1e46c873dba956f1970b17cef947ca3','d14dd28630c095ecfdc8053c7275186a65c7e30c'],
 'test':[6539,'e41fa3e3b2651e7c63c7be525f957f01b67e1081b3897a798f6720fb757ba200','0b4da233ee420b274345bc084b07a5a7281bbb3f'],
 'oldTest':[11002,'c05435a48b29ce4d1e47a45e02263089ea4cdac5522c0835d6eb1c8ed87725fc'],
 'offReceipt':'7523eadfca9165920e47435c0018a59c7e70563d7696f8c69ea137ca9aac99c1',
 'raw4':'c95da57b84dc8a5792b07c1abde47450d70c7e9d876b22b98a31e0d14311ef05',
}
OLD='src/lib/assetValidation.ts'; TEST='src/lib/assetValidationImageBitmapLifecycle.test.ts'; OLDTEST='src/lib/assetValidation.test.ts'
GROUP='validation-owned GLTF ImageBitmap lifecycle; no real browser or GPU'
FAILS={
 'closes unique native-class images once across all returned scenes before exact original Blob store':(57,27),
 'late successful native parse after abort still closes unique returned images; never stores':(74,25),
 'late successful native parse after timeout still closes unique returned images; original timeout preserved':(85,25)
}
ERR='AssertionError: expected "vi.fn()" to be called 1 times, but got 0 times'
H=lambda b:hashlib.sha256(b).hexdigest()
sha=lambda p:hashlib.file_digest(p.open('rb'),'sha256').hexdigest()
def info(p):
 b=p.read_bytes();return [len(b),H(b),hashlib.sha1(f'blob {len(b)}\0'.encode()+b).hexdigest()]
def group(r,k):
 d={}
 for f in (r/k).rglob('*'):
  if k=='src':assert not f.is_symlink(),f
  if f.is_file():d[f.relative_to(r).as_posix()]=info(f)
 return d
def fp(d):return [len(d),H(''.join(f'{k}\0{n}\0{h}\n'for k,(n,h,*_)in sorted(d.items())).encode())]
def fresh(p):assert not os.path.lexists(p),str(p)
def record(p,d):
 fresh(p);p.write_text(json.dumps(d,ensure_ascii=False,indent=2)+'\n');print(p.read_text(),flush=True)
def armroot(a):return P(f'{PREFIX}-{a}')
def rec(a,n):return P(f'{PREFIX}-{a}-{n}.json')
def log(a,n):return P(f'{PREFIX}-{a}-{n}.log')
def checkbase():
 assert sha(PRE)==PIN['pre']
 p=json.loads(PRE.read_bytes())
 assert p['terminal']=='ROOT_VERIFIED_ADOPTED_COMBINED_BASE' and p['commit']=='c5115491ae553656e3a093a03183fd5f33b8b6c0' and p['source']==PIN['base'] and p['fullActual']==[500,5039] and p['staticBuilds5Pass'] and p['actualRaw4AndReceiptsAll8ByteExact']
 for f,h in p['proofs'].items():assert sha(P(f))==h,f
 assert sha(P('/tmp/combined-dirty-idb-1315-build-combined-off.json'))==PIN['offReceipt']
 assert sha(P('/tmp/combined-dirty-idb-1315-root-raw4-crossproof.json'))==PIN['raw4']
 r=group(BASE,'src');assert fp(r)==PIN['base'] and r[OLD]==PIN['runtimePre'] and r[OLDTEST][:2]==PIN['oldTest'] and TEST not in r
 assert fp(group(BASE,'scripts'))==[57,'958542429e0a79d4a3d9bc5582075e2b1dadfc88e023967466082ca4e57ab1fe']
 assert fp(group(BASE,'assets'))==[301,'34ba6ef4ebdd1de247957e28ee116e575017f351dfac2ed9cb36fc0d51df1e28']
 assert sha(BASE/'vite.config.ts')==PIN['config']
 deps={'examples/jsm/loaders/GLTFLoader.js':'97642d720f16cc9a0c9844934198e4d0c023bea8e89576d0f7545d03b2d103d2','src/loaders/ImageBitmapLoader.js':'e549af8e615e28094d89d9a262802eb8f662bf314567d8d8c76204695238e351','src/loaders/Cache.js':'e07792536bda2efe6ba985ff8b0fd4c33635bfebc283fece85125218d66fa653'}
 for k,h in deps.items():assert sha(BASE/'node_modules/three'/k)==h
 assert json.loads((BASE/'node_modules/three/package.json').read_bytes())['version']=='0.185.1'
 assert info(PAY/'assetValidation.ts')==PIN['runtimePost'] and info(PAY/'assetValidationImageBitmapLifecycle.test.ts')==PIN['test']
 ls=(PAY/'assetValidationImageBitmapLifecycle.test.ts').read_text().splitlines()
 for l,c in FAILS.values():assert ls[l-1][c-1:].startswith('toHaveBeenCalledTimes(1)') and 'expect(first.close).' in ls[l-1]
 a0={**r,TEST:PIN['test']};b={**a0,OLD:PIN['runtimePost']}
 assert fp(a0)==PIN['a0'] and fp(b)==PIN['b'];return r,a0,b
CFG=('vite.config.ts','package.json','package-lock.json','index.html','tsconfig.app.json','tsconfig.node.json','tsconfig.json','README.md')
LINK=('node_modules','docs','evidence','artifacts','public')
def stage(a):
 _,x,y=checkbase();expected=x if a=='a0' else y
 dst=armroot(a);fresh(dst);fresh(rec(a,'stage'));assert shutil.disk_usage(dst.parent).free>=100*1024*1024
 dst.mkdir()
 for k in ('src','scripts','assets'):shutil.copytree(BASE/k,dst/k,symlinks=True,copy_function=shutil.copy2)
 for k in CFG:shutil.copy2(BASE/k,dst/k)
 for k in LINK:assert (BASE/k).is_symlink();(dst/k).symlink_to((BASE/k).resolve(strict=True),target_is_directory=True)
 for f in [TEST]+([OLD]if a=='b'else[]):
  q=dst/f
  if f==TEST:fresh(q)
  else:assert info(q)==PIN['runtimePre']
  shutil.copy2(PAY/P(f).name,q)
 assert group(dst,'src')==expected
 checkstage(a)
 record(rec(a,'stage'),{'terminal':'SOURCE_STAGE_EXACT_ONLY','arm':a,'source':PIN[a],'sourceDetached':True,'base':PIN['base'],'stage':str(dst),'actualTestExecuted':False,'adoption':False})
def checkstage(a):
 _,x,y=checkbase();expected=x if a=='a0' else y;d=armroot(a)
 assert group(d,'src')==expected
 assert all((d/k).stat().st_ino!=(BASE/k).stat().st_ino for k in expected if (BASE/k).is_file())
 for k in CFG:assert not(d/k).is_symlink() and (d/k).read_bytes()==(BASE/k).read_bytes()
 for k in ('scripts','assets'):
  assert group(d,k)==group(BASE,k)
  assert {str(f.relative_to(BASE/k)):os.readlink(f)for f in (BASE/k).rglob('*')if f.is_symlink()}=={str(f.relative_to(d/k)):os.readlink(f)for f in (d/k).rglob('*')if f.is_symlink()}
 for k in LINK:assert (d/k).is_symlink() and (d/k).resolve(strict=True)==(BASE/k).resolve(strict=True)
 return d
def prior(a,n,term):
 p=json.loads(rec(a,n).read_bytes())
 assert p['terminal']==term and p['arm']==a and p['source']==PIN[a] and p['sourceExact'] and p['logSHA']==sha(log(a,n))
 return p
def memory():
 return int(re.search(r'^MemAvailable:\s+(\d+) kB$',P('/proc/meminfo').read_text(),re.M).group(1))
def check_a0(s,rc,a):
 assert rc==1 and re.search(r'Test Files\s+1 failed \(1\)',s) and re.search(r'Tests\s+3 failed \| 4 passed \(7\)',s)
 names=re.findall(r'^\s*× (.*?) [\d.]+ms$',s,re.M);assert set(names)==set(FAILS) and len(names)==3
 groups=re.findall(r'^ FAIL\s+(.+)$',s,re.M);assert len(groups)==3 and set(groups)=={f'{TEST} > {GROUP} > {n}'for n in FAILS}
 # Validate exact failure grouping using locations against frozen source, not optional reporter excerpts.
 lines=s.splitlines()
 for name,(ln,col) in FAILS.items():
  target=f'{TEST} > {GROUP} > {name}'
  pos=next(i for i,line in enumerate(lines)if line.startswith(' FAIL')and line.strip().split(None,1)[1]==target)
  end=next((i for i in range(pos+1,len(lines))if lines[i].startswith(' FAIL')),len(lines))
  segment='\n'.join(lines[pos:end])
  assert segment.count(ERR)==1 and re.search(r'❯\s+'+re.escape(TEST)+f':{ln}:{col}'+r'(?:\s|$)',segment),(name,segment)
 assert s.count(ERR)==3 and len(re.findall(r'^AssertionError:',s,re.M))==3 and not re.search(r'Unhandled (?:Error|Rejection)|Error: Test timed out',s)
 return {'expectedFailureNames':list(FAILS),'sourceMatcherLocations':FAILS,'failed':3,'passed':4,'otherFailures':0}
def dist(p):
 d={}
 for f in p.rglob('*'):
  assert not f.is_symlink()
  if f.is_file():d[f.relative_to(p).as_posix()]=[f.stat().st_size,sha(f)]
 return d
def run(a,n):
 d=checkstage(a);st=json.loads(rec(a,'stage').read_bytes());assert st['terminal']=='SOURCE_STAGE_EXACT_ONLY' and st['source']==PIN[a]
 fresh(rec(a,n));fresh(log(a,n))
 if a=='b':prior('a0','target','A0_EXPECTED_CLOSE_FAILURES_PASS_ONLY')
 if n=='target':
  argv=['taskset','-c','0','node','node_modules/vitest/vitest.mjs','run','--maxWorkers=1',TEST]+([OLDTEST]if a=='b'else[])
 elif n in ('app-tsc','node-tsc'):
  assert a=='b';prior(a,'target','B_TARGET_PASS_ONLY')
  argv=['taskset','-c','0','./node_modules/.bin/tsc','--noEmit','-p',f'tsconfig.{n.split("-")[0]}.json']
 elif n=='full':
  assert a=='b';prior(a,'target','B_TARGET_PASS_ONLY')
  for k in ('app-tsc','node-tsc'):prior(a,k,k.upper()+'_PASS_ONLY')
  argv=['taskset','-c','0','npm','test','--','--maxWorkers=1']
 else:
  assert a=='b' and n=='off-build';prior(a,'full','FULL_PASS_ONLY')
  out=P(f'{PREFIX}-dist-b-off');fresh(out)
  assert shutil.disk_usage(out.parent).free>=80*1024*1024
  argv=['taskset','-c','0','./node_modules/.bin/vite','build','--outDir',str(out)]
 env={k:v for k,v in os.environ.items()if not k.startswith('VITE_') and k!='NODE_OPTIONS'}
 env.update({'NO_COLOR':'1','FORCE_COLOR':'0'})
 avail=memory()
 if avail<4194304:
  # Original resource refusal must remain immutable across a later authorized rerun.
  p=P(f'{PREFIX}-{a}-{n}-resource-hold-{avail}.json')
  record(p,{'terminal':'RESOURCE_HOLD_BEFORE_LAUNCH','arm':a,'step':n,'memAvailableKiB':avail,'gateKiB':4194304,'actualExecuted':False})
  raise SystemExit(2)
 with log(a,n).open('xb')as f:
  q=subprocess.run(argv,cwd=d,env=env,stdout=f,stderr=subprocess.STDOUT)
 s=log(a,n).read_text(errors='strict');r={'terminal':'HOLD','arm':a,'step':n,'source':PIN[a],'argv':argv,'cwd':str(d),'MemAvailableKiB':avail,'actualExit':q.returncode,'logSHA':sha(log(a,n)),'logBytes':log(a,n).stat().st_size,'adoption':False,'actualBrowser':False}
 try:
  checkstage(a);r['sourceExact']=True
  if a=='a0':
   assert n=='target';r.update(check_a0(s,q.returncode,a));r['terminal']='A0_EXPECTED_CLOSE_FAILURES_PASS_ONLY'
  elif n=='target':
   assert q.returncode==0 and re.search(r'Test Files\s+2 passed \(2\)',s) and re.search(r'Tests\s+18 passed \(18\)',s)
   r['terminal']='B_TARGET_PASS_ONLY'
  elif n in ('app-tsc','node-tsc'):
   assert q.returncode==0 and not s;r['terminal']=n.upper()+'_PASS_ONLY'
  elif n=='full':
   assert q.returncode==0 and re.search(r'Test Files\s+501 passed \(501\)',s) and re.search(r'Tests\s+5046 passed \(5046\)',s)
   r['terminal']='FULL_PASS_ONLY'
  else:
   assert q.returncode==0
   old=P('/tmp/combined-dirty-idb-1315-dist-combined-off')
   oldrec=json.loads(P('/tmp/combined-dirty-idb-1315-build-combined-off.json').read_bytes());x,y=dist(old),dist(out)
   assert x==oldrec['artifacts'] and len(x)==len(y)==8 and set(x)==set(y)
   assert all(x[k]==y[k] and (old/k).read_bytes()==(out/k).read_bytes() for k in x if k!='index.html')
   assert x['index.html']!=y['index.html']
   marker=oldrec['markers'];actual=(out/'index.html').read_bytes()
   assert {k:actual.count(k.encode()) for k in marker}==marker
   r.update({'terminal':'OFF_BUILD_7_STATIC_EXACT_INDEX_CHANGED_ONLY','artifacts':y,'markers':marker,'allNonIndexExact':True,'defaultPilotsOff':True})
 except Exception as ex:
  r['reason']=repr(ex);record(rec(a,n),r);raise
 record(rec(a,n),r)
def main():
 p=argparse.ArgumentParser();p.add_argument('command',choices=['verify','stage','target','app-tsc','node-tsc','full','off-build']);p.add_argument('--arm',choices=['a0','b']);q=p.parse_args()
 if q.command=='verify':
  checkbase();print(json.dumps({'terminal':'STATIC_ONLY_EXACT','pins':PIN,'actual':False}))
 else:
  assert q.arm
  if q.command=='stage':stage(q.arm)
  else:run(q.arm,q.command)
if __name__=='__main__':main()
