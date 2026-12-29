"""Root-only A3 worker raster-owned ImageBitmap close qualification; no native browser or deployment."""
from pathlib import Path as P
import argparse,hashlib,json,os,re,shutil,subprocess
BASE=P('/tmp/asset-validation-imagebitmap-1315-b')
PRE=P('/tmp/asset-validation-imagebitmap-1316-root-adoption-proof.json')
PREFIX=P('/tmp/a3-worker-raster-imagebitmap-1316')
PAY=P('/tmp/a3-worker-raster-imagebitmap-v1-payload')
PIN={
 'base':[1316,'4f8331a920dc5c855205d83cfa3af6dcf758c9c68b0a95c1563385a5559de8ce'],
 'a0':[1317,'b531e4a12aeea557a385a63c714839af37e477801d087a544951c0eca0d3824c'],
 'b':[1317,'08bd8f958902991d05aa199acd2b6a159af6041df92fd82e0a895096a7d5c7b5'],
 'pre':'e4abf4e995aa3e655d9daf9eb29694cbf76bb61ee455d43e752c635ee59949fb',
 'config':'57f67251a0bba70e11c72aeb8eef7a4d31059155478185754b6b1614f87f1354',
 'runtimePre':[12375,"f3381792e4d5f7893891cdd60184bd720e45c11ee504f5c5ab66792c32711a83","bd637e1f7f96f09b2b5add95ce22c5483d662d30"],
 'runtimePost':[12665,"e1802cf00cd5ead47df85df067d7d066329ca8eff811de4a8a016e9fbc00cf90","06c7f4330be59a4d5a55bf1d0c72dc34d9122c3a"],
 'test':[6081,"326954e686927a6f32ca24657c04f751c42c9da0360238d6074568c3d15a2ea1","d3de98534fc4377f6369cf1d72176a102acb23f1"],
 'oldTestSHAs':['c54711617b42235d95c34ec6ddfad26e129b5c023363cfb401ee0ef468548d30','9fbb5136cb6175a91626406053908130cfb1d3717d8921dff4deed9429d6d582'],
 'offReceipt':'78f42fb7916f70335fcc7981a8dc13164cbb980c75c79312943a269721581461',
 'ready':'b54f3298fc8ac11cf26dd1b6def512ce0b954d5084d2ec0b797f9a2b6579c175',
 'full':'d2b5f9ef78c17309ca984e80290421df91d1ce0278c1f684d2f53e051ac24e09',
}
OLD='src/lib/planSvg.worker.ts'; TEST='src/lib/planSvgRasterImageLifecycle.test.ts'; OLDTESTS=['src/lib/planSvgAsync.test.ts','src/lib/planSvgOwnTimeoutProvenance.test.ts']
GROUP='A3 worker private decoded raster owner lifecycle; mocked canvas/PDF boundary'
FAILS={n+' keeps original failure response and closes each decoded owner exactly once':(88,31) for n in ('construct','context-null','context-throw','main-throw','nonrect-main-throw')}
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
 assert p['terminal']=='ROOT_VERIFIED_ADOPTED_VALIDATION_IMAGEBITMAP_BASE' and p['commit']=='e28ddbc0e9da879f2ad949da225b880ad34903b7' and p['source']==PIN['base'] and p['fullActual']==[501,5046] and p['branchReadbackPathsExact']==11 and p['raw4ArchiveGit']=='4b57cc8f84e96f8c1212210efaa6ddc9aac4e830' and p['defaultPrivateFlagsOff']
 ready=P('/tmp/asset-validation-imagebitmap-1316-root-adoption-ready.json')
 assert sha(ready)==PIN['ready']==p['readyProofSHA']
 q=json.loads(ready.read_bytes());assert q['candidateSource']==PIN['base'] and q['targetTests']==18 and q['pureTests']==27 and q['raw4TotalBytes']==74467584 and len(q['raw4'])==8 and all(x['byteExact']for x in q['raw4'])
 assert sha(P('/tmp/asset-validation-imagebitmap-1315-b-full.json'))==PIN['full']==q['full']['receiptSHA']
 assert sha(P('/tmp/asset-validation-imagebitmap-1315-b-off-build.json'))==PIN['offReceipt']==q['offBuild']['receiptSHA']
 r=group(BASE,'src');assert fp(r)==PIN['base'] and r[OLD]==PIN['runtimePre'] and [r[x][1]for x in OLDTESTS]==PIN['oldTestSHAs'] and TEST not in r
 assert fp(group(BASE,'scripts'))==[57,'958542429e0a79d4a3d9bc5582075e2b1dadfc88e023967466082ca4e57ab1fe']
 assert fp(group(BASE,'assets'))==[301,'34ba6ef4ebdd1de247957e28ee116e575017f351dfac2ed9cb36fc0d51df1e28']
 assert sha(BASE/'vite.config.ts')==PIN['config']
 assert info(PAY/'planSvg.worker.ts')==PIN['runtimePost'] and info(PAY/'planSvgRasterImageLifecycle.test.ts')==PIN['test']
 ls=(PAY/'planSvgRasterImageLifecycle.test.ts').read_text().splitlines()
 assert ls[87][30:].startswith('toHaveBeenCalledTimes(1)') and 'expect(f.images[0].close).' in ls[87]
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
 assert rc==1 and re.search(r'Test Files\s+1 failed \(1\)',s) and re.search(r'Tests\s+5 failed \| 5 passed \(10\)',s)
 names=re.findall(r'^\s*× (.*?) [\d.]+ms$',s,re.M);assert set(names)==set(FAILS) and len(names)==5
 groups=re.findall(r'^ FAIL\s+(.+)$',s,re.M);assert len(groups)==5 and set(groups)=={f'{TEST} > {GROUP} > {n}'for n in FAILS}
 # All five have the identical first close matcher and same native-worker failure location.
 # Accept Vitest grouped or per-case formatting only via exact location and count, not reporter excerpts.
 lines=s.splitlines();errors=0;pending=[]
 for line in lines:
  if line.startswith(' FAIL'):
   pending.append(line.strip().split(None,1)[1])
  if line.startswith('AssertionError:'):
   assert line==ERR and pending
   errors+=1
   pending=[]
 assert not pending and 1<=errors<=5 and s.count(ERR)==errors
 loc=re.findall(r'❯\s+'+re.escape(TEST)+r':(\d+):(\d+)(?:\s|$)',s)
 assert len(loc)==errors and all(x==('88','31')for x in loc),loc
 assert not re.search(r'Unhandled (?:Error|Rejection)|Error: Test timed out',s)
 return {'expectedFailureNames':list(FAILS),'sourceMatcherLocation':[88,31],'failed':5,'passed':5,'otherFailures':0,'reporterFailureGroups':errors}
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
  argv=['taskset','-c','0','node','node_modules/vitest/vitest.mjs','run','--maxWorkers=1',TEST]+(OLDTESTS if a=='b'else[])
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
   assert q.returncode==0 and re.search(r'Test Files\s+3 passed \(3\)',s) and re.search(r'Tests\s+41 passed \(41\)',s)
   r['terminal']='B_TARGET_PASS_ONLY'
  elif n in ('app-tsc','node-tsc'):
   assert q.returncode==0 and not s;r['terminal']=n.upper()+'_PASS_ONLY'
  elif n=='full':
   assert q.returncode==0 and re.search(r'Test Files\s+502 passed \(502\)',s) and re.search(r'Tests\s+5056 passed \(5056\)',s)
   r['terminal']='FULL_PASS_ONLY'
  else:
   assert q.returncode==0
   old=P('/tmp/asset-validation-imagebitmap-1315-dist-b-off')
   oldrec=json.loads(P('/tmp/asset-validation-imagebitmap-1315-b-off-build.json').read_bytes());x,y=dist(old),dist(out)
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
