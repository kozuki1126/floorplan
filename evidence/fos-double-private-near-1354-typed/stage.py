"""Four unadopted FOS Near-only historical source files exactly composed on adopted 1350.
No existing source, registry, Vite, App, Inspector, normal exports or placement changes.
"""
from pathlib import Path as P
import hashlib,json,os,re,shutil,stat,argparse,subprocess
D=P('/tmp/fos-near-reuse-rebase-20261229-typed');A=P('/tmp/fixture-spec-compact-delta1350-private');B=D/'candidate-private'
BASE=[1350,'984185870579f946522b7089caaf0991e348b54f679b8b778529a1fccd61e025']
BASECOMMIT='86492f33eda8ab3da9a9085f59d031610f2a8e97'
FILES={
 'src/lib/__fixtures__/fos-double-9999-8181rk1512-unadopted-near.glb':('0745b2915d4b186dfc26d07ee5c377213918470489ea6cc22481fa8ad3708efc','1fc4a60e200c52f7c969e2ed102f8e18052831eb',32204),
 'src/lib/fosDoublePrivateNear.test.ts':('1b08bedd1064e2a592e6dd9b5dcaae2826ef9ffc9b310d5e89443248c353f98c','e9e227ab2ca676166355132037009644db762bfa',7304),
 'src/lib/fosDoublePrivateNear.ts':('e2c29f55533252961b31bd0825b2d2ec1c8b9a55129d103f4388cd7eefcaa40e','21ee9a73ac2af31af0ae3cd84326f738d65ed885',6967),
 'src/lib/fosDoublePrivateTrialDescriptor.ts':('a2f2c23b09763a737a557e33d8e1c931472f4e7c9f568008782436c9d240668f','a48ac4b116dfa10e5b3621d78bf7f8d239e74df0',6946)}
DEPS={
 'src/types.ts':'5cf60daaa63e0397cf852f844057a41d8df94afa6eefa5f13665ffad76022d60',
 'src/lib/storage.ts':'8309b764476f6fa84c4b67c09d9d7e78d522e1a8960d750a69b63fd0df4d6d62',
 'src/lib/rcs612nTrialContract.ts':'785c7be3f4ecd0524081f193b7ebc5778b275cfb0abeb8c151ab92bf01deb4d1',
 'src/lib/rcs612nTrialRoles.ts':'44cbcd26416fd761f5c41652ad665b203f9cedeb659ee346fb6eba7eaaa9a271',
 'src/lib/verifiedImportRegistry.ts':'ac85554e046e645436c9800f9dfba11145546da1706b48897d4000a036ed6d8b',
 'src/lib/builtinAssets.ts':'379bd089d9e70086f924d68a82351277479cddc68f0323b985f28848d2f1c733',
 'src/data/fixtureAssets.ts':'e902d2b30a80d5d0a90e8f3e8108a624145e415d3226632cf4788597369a9dd2',
 'src/lib/fixturePlacement.ts':'fa76545635a18c5a1e03800e0ec31c0a0b7f599ae927a3630a36330ff20eb599'}
TARGET=['src/lib/fosDoublePrivateNear.test.ts','src/lib/rcs612nTrialContract.test.ts','src/lib/rcs612nCatalogTrial.test.ts','src/lib/rcs612nAppTrial.test.ts','src/lib/w900AppTrial.test.ts']
VITE='b2a65d987bfef70924b4eac0db4a25bf3d2706a5d68d94d9d4e2bce4c89483c5'
H=lambda b:hashlib.sha256(b).hexdigest()
def sha(p):
 h=hashlib.sha256()
 with p.open('rb')as f:
  while b:=f.read(1<<20):h.update(b)
 return h.hexdigest()
def inv(r,sub='src'):
 d={}
 for f in (r/sub).rglob('*'):
  assert not f.is_symlink()
  if f.is_file():d[f.relative_to(r).as_posix()]=[f.stat().st_size,sha(f)]
 return d
def fp(d):return H(''.join(f'{k}\0{n}\0{h}\n'for k,(n,h)in sorted(d.items())).encode())
def assets(r):
 d={}
 for f in (r/'assets').rglob('*'):
  k=f.relative_to(r).as_posix()
  if f.is_symlink():assert f.is_file();d[k]=['link',os.readlink(f),f.stat().st_size,sha(f)]
  elif f.is_file():d[k]=['file',f.stat().st_size,sha(f)]
  else:assert f.is_dir();d[k]=['dir']
 return d
def blob(p,v):
 assert p.is_file()and not p.is_symlink()and stat.S_IMODE(p.stat().st_mode)==0o644
 b=p.read_bytes();assert (H(b),hashlib.sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest(),len(b))==v
def basegate():
 prev=json.loads(P('/tmp/fos-near-reuse-rebase-20261229/app-tsc.json').read_bytes());assert prev['terminal']=='HOLD'and prev['actualExit']==1 and prev['source']==[1354,'cbd6590a1e1101b6e66ffa71232f8723de8850deca82f6be3320bf4089b81ab0'] and prev['sourceExact']
 tp=json.loads((D/'type-only-proof.json').read_bytes());assert tp['terminal']=='FOS_DOUBLE_PRIVATE_NEAR_TEST_LITERAL_TYPE_ONLY_EMITTED_JS_EXACT'and tp['emittedJavaScriptByteExact']
 a=inv(A);assert [len(a),fp(a)]==BASE and not any(k.endswith('.actual.test.ts')for k in a)
 for k in FILES:assert not os.path.lexists(A/k);blob(D/'payload'/P(k).relative_to('src/lib'),FILES[k])
 for k,h in DEPS.items():assert sha(A/k)==h,k
 assert sha(A/'vite.config.ts')==VITE
 assert len(inv(A,'scripts'))==66
 for n in ['stage','target','app-tsc','node-tsc','build-off','build-floor','build-atelier','build-hibiki']:
  r=json.loads(P('/tmp/fixture-spec-compact-delta1350-'+n+'.json').read_bytes());assert r['source']==BASE and r['sourceExact']
  if n!='stage':assert r['actualExit']==0
 r=json.loads(P('/tmp/fixture-spec-compact-delta1350-raw-independent.json').read_bytes());assert r['source']==BASE and r['terminal']=='FIXTURE_SPEC_COMPACT_DELTA_1350_RAW14_SPEC3_PRIVATE_ZIP1_ABA_PASS_ONLY'
 return a
def candidate_inventory():
 a=basegate();b=dict(a)
 for k,v in FILES.items():b[k]=[v[2],v[0]]
 return [len(b),fp(b)]
def gate():
 a=basegate();b=inv(B);assert [len(b),fp(b)]==candidate_inventory() and {k for k in set(a)|set(b)if a.get(k)!=b.get(k)}==set(FILES)
 for k,v in FILES.items():blob(B/k,v)
 for k in a:assert not os.path.samefile(A/k,B/k)
 assert inv(A,'scripts')==inv(B,'scripts') and assets(A)==assets(B)
 for k in ('package.json','package-lock.json','tsconfig.json','tsconfig.app.json','tsconfig.node.json','index.html','README.md','vite.config.ts'):
  assert sha(A/k)==sha(B/k)
 for k in ('public','node_modules','docs','evidence','artifacts'):assert (A/k).is_symlink()and (B/k).is_symlink()and os.readlink(A/k)==os.readlink(B/k)
def stage():
 basegate();assert not B.exists()and not(D/'stage.json').exists();assert shutil.disk_usage('/tmp').free>=120*1024*1024
 shutil.copytree(A,B,symlinks=True)
 for k,v in FILES.items():shutil.copy2(D/'payload'/P(k).relative_to('src/lib'),B/k)
 gate();r={'terminal':'FOS_DOUBLE_PRIVATE_NEAR_TYPED_1354_STAGED_EXACT_FOUR_ADDITIONS_ONLY','base':BASE,'baseCommit':BASECOMMIT,'source':candidate_inventory(),'sourceExact':True,'delta':{k:{'old':None,'new':{'sha256':v[0],'git':v[1],'bytes':v[2],'mode':'100644'}}for k,v in FILES.items()},'existingEightDependencyHashesExactHistorical':DEPS,'viteUnchangedSHA':VITE,'allExistingSourcePathsExact':True,'privateMeasurementContractOnly':True,'normalCatalogOrRegistryAdmission':False,'applicationRuntimeImport':False,'placementAdmission':False,'actualBrowser':False,'targetFiles':TARGET,'expectedTargetCounts':[5,23],'adoption':False}
 (D/'stage.json').write_text(json.dumps(r,indent=2)+'\n');print(r['terminal'],r['source'])
def mem():
 m=int(re.search(r'^MemAvailable:\s+(\d+) kB$',P('/proc/meminfo').read_text(),re.M).group(1));print('MEM_GATE_AVAILABLE_KIB',m,flush=True);assert m>=4194304,'HOLD_BEFORE_EXECUTION';return m
def cpu():return re.search(r'^Cpus_allowed_list:\s*(\d+)',P('/proc/self/status').read_text(),re.M).group(1)
FLAGS=['VITE_FLOOR_POINT_PLACEMENT_PILOT','VITE_FICTIONAL_PROJECT_CATALOG_CANDIDATE','VITE_WALKTHROUGH_PACKAGE_V4_PRIVATE','VITE_OPENING_LOCATION_PAIRED_DRAWING_V2_PRIVATE','VITE_GENERIC_OPENING_DETAIL_REFERENCE_V1_PRIVATE','VITE_ATELIER_DRAWING_REFERENCE_CHAIN_V1_PRIVATE','VITE_CONTINUATION_SCHEDULE_REFERENCE_PACKAGE_V1_PRIVATE','VITE_CONTINUATION_SCHEDULE_REFERENCE_PACKAGE_V2_PRIVATE']
def env(flag=None):
 e=dict(os.environ)
 for k in FLAGS:e.pop(k,None)
 e.pop('NODE_OPTIONS',None)
 if flag:e[flag]='1'
 return e
def prior(n):
 p=D/(n+'.json');r=json.loads(p.read_bytes());assert r['terminal']==n.upper()+'_PASS_ONLY' and r['actualExit']==0 and r['source']==candidate_inventory() and r['sourceExact']
def run(n):
 gate();m=mem();want=None
 if n=='target':cmd=['./node_modules/.bin/vitest','run','--maxWorkers=1','--exclude','evidence/**',*TARGET];want=[5,23]
 elif n in ('app-tsc','node-tsc'):
  prior('target');cmd=['./node_modules/.bin/tsc','--noEmit','-p','tsconfig.app.json'if n=='app-tsc'else'tsconfig.node.json']
 else:raise ValueError(n)
 p=D/(n+'.json');log=D/(n+'.log');assert not p.exists()and not log.exists();cmd=['taskset','-c',cpu(),*cmd]
 with log.open('xb')as f:r=subprocess.run(cmd,cwd=B,env=env(),stdout=f,stderr=subprocess.STDOUT)
 gate();ok=r.returncode==0;detail={}
 if want:
  raw=log.read_text();got=all(re.search(rf'{k}\s+{v} passed \({v}\)',raw)for k,v in zip(['Test Files','Tests'],want));ok=ok and got;detail={'expectedCounts':want,'exactCounts':got}
 p.write_text(json.dumps({'terminal':n.upper()+'_PASS_ONLY'if ok else'HOLD','source':candidate_inventory(),'actualExit':r.returncode,'sourceExact':True,'logSHA':sha(log),'MemAvailableKiB':m,**detail,'adoption':False,'runtimeAdmission':False},indent=2)+'\n')
 if not ok:raise SystemExit(r.returncode or 2)
if __name__=='__main__':
 a=argparse.ArgumentParser();a.add_argument('mode',choices=['base','stage','verify','target','app-tsc','node-tsc']);q=a.parse_args()
 if q.mode=='base':print(candidate_inventory())
 elif q.mode=='stage':stage()
 elif q.mode=='verify':gate();print('FOS_DOUBLE_PRIVATE_NEAR_TYPED_1354_EXACT_STAGE')
 else:run(q.mode)
