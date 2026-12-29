"""Root-only source rebase. Do not launch unless exact A3 1317 development adoption is independently confirmed."""
from pathlib import Path as P
import hashlib,json,os,re,shutil,subprocess,sys
BASE=P('/tmp/a3-worker-raster-imagebitmap-1316-b')
DEST=P('/tmp/compact-unresolved-facade-rail-1319-v2-private')
PAY=P('/tmp/compact-unresolved-facade-rail-1319-payload')
PFX='/tmp/compact-unresolved-facade-rail-1319-v2'
OLD=[1317,'08bd8f958902991d05aa199acd2b6a159af6041df92fd82e0a895096a7d5c7b5']
NEW=[1319,'1cca5a2f8d038589a28388b658b9b2b663e19cabf6f8018722520cf741228bc3']
H=lambda b:hashlib.sha256(b).hexdigest()
G=lambda b:hashlib.sha1(f'blob {len(b)}\0'.encode()+b).hexdigest()
ADDS={
'src/lib/compactUnresolvedFacadeRailReferenceV1.ts':(15431,'ae3fc9814e8a75135c82464cf7cbc95a0c6125416097631a31f70a8f72c9c477','429e19aa7f2f38caafa76d73fdcf1f8f0ae3b421'),
'src/lib/compactUnresolvedFacadeRailReferenceV1.test.ts':(4573,'46a71d6068e476037583690263db13a0f15623fb532acd59b47ae4eb0be4da84','cc813727995cc432ae43699eb786e13d2bdb2630')}
CFG={'vite.config.ts':'57f67251a0bba70e11c72aeb8eef7a4d31059155478185754b6b1614f87f1354','package.json':'33b31a6c080d951a017c884a384c7fb3aa26b8d8868bfeca867697dcb4599882','package-lock.json':'2fa1935afbdf4d32802e55b05903a842f7284c5221ff5027ba5d80be0291ef5d','tsconfig.app.json':'13be63b3bfc9c0ee08500ff4e46c105b2dcc59a89807d871b63afd5cddd42387','tsconfig.node.json':'7bcafaef7cb494b44fc1123b4de6bf3d99d03885d9a16c6eca31bac60bc4a586','tsconfig.json':'770b4140bbb581e2dfd9ea9946ffc9c75a1d86ba7d2db5f77c83e37cbdf9d808'}
LINKS=['node_modules','public','assets','evidence']
CORE={'src/lib/planSvg.ts':'d2ade7002559d868cdf0dadd0c29d9aef5c7a0bed1fc540b40d96ebf6fd1da04','src/lib/planSvgFacadeRailCollisionOnly.test.ts':'de50899934e9518934010f7c983cae8fa2d918032af1c1ef1d21b4d22f6e7ba3'}
def inv(root,private=False):
 a={}
 for p in (root/'src').rglob('*'):
  assert not p.is_symlink(),p
  if p.is_file():
   assert not private or p.stat().st_nlink==1,p
   b=p.read_bytes(); a[p.relative_to(root).as_posix()]=[len(b),H(b)]
 return a
def digest(a):return[len(a),H(''.join(f'{p}\0{a[p][0]}\0{a[p][1]}\n'for p in sorted(a)).encode())]
def scripts(root,private=False):
 a={}
 for p in (root/'scripts').rglob('*'):
  assert not p.is_symlink(),p
  if p.is_file():
   assert not private or p.stat().st_nlink==1,p
   assert not p.name.endswith('.actual.test.ts'),p
   b=p.read_bytes();a[p.relative_to(root).as_posix()]=[len(b),H(b)]
 assert digest(a)==[57,'958542429e0a79d4a3d9bc5582075e2b1dadfc88e023967466082ca4e57ab1fe']
 return a
def pre():
 scripts(BASE)
 a=inv(BASE);assert digest(a)==OLD
 for p,h in {**CFG,**CORE}.items():assert H((BASE/p).read_bytes())==h,p
 for p,(n,h,g) in ADDS.items():
  assert p not in a
  b=(PAY/P(p).name).read_bytes();assert (len(b),H(b),G(b))==(n,h,g),p
 assert digest(a|{p:[n,h]for p,(n,h,g)in ADDS.items()})==NEW
 return a
def verify():
 a=pre();z=inv(DEST,True);assert digest(z)==NEW
 assert z==a|{p:[n,h]for p,(n,h,g)in ADDS.items()}
 for p,h in CFG.items():assert H((DEST/p).read_bytes())==h
 for p in LINKS:assert (DEST/p).is_symlink()and(DEST/p).resolve(strict=True)==(BASE/p).resolve(strict=True)
 assert not (DEST/'dist').exists() and scripts(DEST,True)==scripts(BASE)
def write(p,o):
 with P(p).open('x')as f:json.dump(o,f,indent=2);f.write('\n')
def stage():
 pre();assert not os.path.lexists(DEST);DEST.mkdir()
 shutil.copytree(BASE/'src',DEST/'src',copy_function=shutil.copy2)
 shutil.copytree(BASE/'scripts',DEST/'scripts',copy_function=shutil.copy2)
 for p in CFG:shutil.copy2(BASE/p,DEST/p)
 for p in LINKS:(DEST/p).symlink_to((BASE/p).resolve(strict=True),target_is_directory=True)
 for p in ADDS:(DEST/p).write_bytes((PAY/P(p).name).read_bytes())
 verify();write(PFX+'-stage.json',{'terminal':'SOURCE_ADDITIONS_ONLY_PRIVATE_STAGE_EXACT','base':OLD,'candidate':NEW,'newPaths':list(ADDS),'noProductionActivation':True,'ordinaryScripts':[57,'958542429e0a79d4a3d9bc5582075e2b1dadfc88e023967466082ca4e57ab1fe'],'priorStageHOLD':'/tmp/compact-unresolved-facade-rail-1319-app-tsc.log'})
def mem(t):
 m=int(re.search(r'^MemAvailable:\s+(\d+) kB$',P('/proc/meminfo').read_text(),re.M)[1])
 if m<4194304:
  p=P(PFX+'-'+t+'-resource-hold-'+str(m)+'.json')
  if not p.exists():write(p,{'terminal':'HOLD_BEFORE_EXECUTION','task':t,'MemAvailableKiB':m,'minimumKiB':4194304})
  raise SystemExit(2)
 return m
def run(t):
 verify();assert json.loads(P(PFX+'-stage.json').read_text())['candidate']==NEW
 if t=='app-tsc':assert json.loads(P(PFX+'-target.json').read_text())['terminal']=='TARGET_PASS_ONLY'
 m=mem(t);cp=re.search(r'^Cpus_allowed_list:\s+(\S+)',P('/proc/self/status').read_text(),re.M)[1].split(',')[0].split('-')[0]
 args=['./node_modules/.bin/vitest','run','--maxWorkers=1','--exclude','evidence/**','src/lib/compactUnresolvedFacadeRailReferenceV1.test.ts','src/lib/planSvgFacadeRailCollisionOnly.test.ts']if t=='target'else['./node_modules/.bin/tsc','--noEmit','-p','tsconfig.app.json']
 e=os.environ.copy()
 for k in list(e):
  if k.startswith('VITE_')or k=='NODE_OPTIONS':e.pop(k,None)
 log=P(PFX+'-'+t+'.log')
 with log.open('xb')as f:r=subprocess.run(['taskset','-c',cp]+args,cwd=DEST,env=e,stdout=f,stderr=subprocess.STDOUT)
 raw=log.read_bytes();verify();ok=r.returncode==0;counts=None
 if t=='target':
  c=re.sub(rb'\x1b\[[0-?]*[ -/]*[@-~]',b'',raw)
  a=re.search(rb'Test Files\s+(\d+) passed \((\d+)\)',c);b=re.search(rb'Tests\s+(\d+) passed \((\d+)\)',c)
  counts=[int(a[1]),int(a[2]),int(b[1]),int(b[2])]if a and b else None
  ok=ok and counts==[2,2,8,8]
 write(PFX+'-'+t+'.json',{'terminal':('TARGET_PASS_ONLY'if t=='target'else'APP_TSC_PASS_ONLY')if ok else'HOLD','source':NEW,'returncode':r.returncode,'counts':counts,'logSHA':H(raw),'logBytes':len(raw),'MemAvailableKiB':m,'argv':args,'actualBrowser':False})
 return 0 if ok else 2
if __name__=='__main__':
 t=sys.argv[1]
 if t=='pre':pre();print('CONDITIONAL_1317_BASE_AND_TWO_ADDITIONS_EXACT')
 elif t=='stage':stage()
 elif t=='verify':verify();print('PRIVATE_1319_STAGE_EXACT')
 elif t in ('target','app-tsc'):sys.exit(run(t))
 else:raise SystemExit(2)
