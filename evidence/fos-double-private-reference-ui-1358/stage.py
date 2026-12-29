"""Four unadopted private reference session source files exactly composed on adopted 1354.
No existing source, registry, Vite, App, Inspector, normal exports or placement changes.
"""
from pathlib import Path as P
import hashlib,json,os,re,shutil,stat,argparse,subprocess
D=P('/tmp/fos-private-reference-ui-next');A=P('/tmp/fos-near-reuse-rebase-20261229-typed/candidate-private');B=D/'candidate-private'
BASE=[1354,'899f43cfe71e1294070febee9f68548d687528a3c58b1e711ec046046f967374']
BASECOMMIT='ec17638bf55e94405656c945bdb384dad113097c'
FILES={'src/components/FosDoublePrivateReferencePlacementSession.test.tsx': ('38cc8dd8e4eeea4e46c3688fd733ee6733eeaf89a43fd14e4065975f08c357be', '6d03b0c4d4a4df6527fa4025d6f57a5149f0dd10', 5969), 'src/components/FosDoublePrivateReferencePlacementSession.tsx': ('10be2c341efef2396b7f9cca23506a136c230d98d8f8bdf7ab6eec829ffd4710', '60f892c53a1c622baf557e324971f4324436aa47', 15978), 'src/lib/fosDoublePrivateReferencePlacementIntentV1.test.ts': ('9cdb447747b09ca9e4559487e72a6954995e26002c67c066849fa3badc970558', 'bec11b708403b162187c7e9115caf34a66f8b3e6', 7449), 'src/lib/fosDoublePrivateReferencePlacementIntentV1.ts': ('bc808c0757568d0abd5084a3dabb2ecb0c0ace6f01089d825b18fda1f79e70b2', '22bf067eee7047b71a0bffddd849e795ffb971e6', 10728)}
DEPS={'src/types.ts': '5cf60daaa63e0397cf852f844057a41d8df94afa6eefa5f13665ffad76022d60', 'src/lib/fosDoublePrivateNear.ts': 'e2c29f55533252961b31bd0825b2d2ec1c8b9a55129d103f4388cd7eefcaa40e', 'src/lib/fosDoublePrivateTrialDescriptor.ts': 'a2f2c23b09763a737a557e33d8e1c931472f4e7c9f568008782436c9d240668f', 'src/lib/floorPointPlacementIntentV1.ts': '7aef8e639fd51b45c71f61ae25bc3e4bbcde8bca115e07cb8ef47256ddc2b6fa', 'src/lib/fixtureAutoPlacement.ts': 'c180886009dc09d664a448c8cfd9ce5bac456d5ec49bdfab64942ce5f2549f9f', 'src/lib/geometry.ts': '2b0874297ad6ae5859498393ee31dfb15fd45afb3d1862bc37dc3468e8123653', 'src/lib/walkthroughPlanV1.ts': '4d2d0fe6537a09cb2057f70a00891c1065eea97ae86cfe1d9246ea22db1ee1e5', 'src/lib/rcs612nTrialRoles.ts': '44cbcd26416fd761f5c41652ad665b203f9cedeb659ee346fb6eba7eaaa9a271', 'src/lib/storage.ts': '8309b764476f6fa84c4b67c09d9d7e78d522e1a8960d750a69b63fd0df4d6d62'}
TARGET=['src/lib/fosDoublePrivateReferencePlacementIntentV1.test.ts','src/components/FosDoublePrivateReferencePlacementSession.test.tsx','src/lib/fosDoublePrivateNear.test.ts','src/lib/rcs612nTrialContract.test.ts','src/lib/rcs612nCatalogTrial.test.ts','src/lib/rcs612nAppTrial.test.ts','src/lib/w900AppTrial.test.ts']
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
 a=inv(A);assert [len(a),fp(a)]==BASE and not any(k.endswith('.actual.test.ts')for k in a)
 for k in FILES:assert not os.path.lexists(A/k);blob(D/'payload'/P(k),FILES[k])
 for k,h in DEPS.items():assert sha(A/k)==h,k
 assert sha(A/'vite.config.ts')==VITE
 assert len(inv(A,'scripts'))==66
 for n in ['stage','target','app-tsc','node-tsc','build-off','build-floor','build-atelier','build-hibiki']:
  r=json.loads(P('/tmp/fos-near-reuse-rebase-20261229-typed/'+n+'.json').read_bytes());assert r['source']==BASE and r['sourceExact']
  if n!='stage':assert r['actualExit']==0
 r=json.loads(P('/tmp/fos-near-reuse-rebase-20261229-typed/raw-independent.json').read_bytes());assert r['source']==BASE and r['terminal']=='FOS_DOUBLE_PRIVATE_NEAR_TYPED_1354_RAW18_ABA_DIRECT_EXACT_ADOPTED1350'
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
 for k,v in FILES.items():shutil.copy2(D/'payload'/P(k),B/k)
 gate();r={'terminal':'FOS_DOUBLE_PRIVATE_REFERENCE_UI_1358_STAGED_EXACT_FOUR_ADDITIONS_ONLY','base':BASE,'baseCommit':BASECOMMIT,'source':candidate_inventory(),'sourceExact':True,'delta':{k:{'old':None,'new':{'sha256':v[0],'git':v[1],'bytes':v[2],'mode':'100644'}}for k,v in FILES.items()},'existingDependencyHashesExactCurrent':DEPS,'viteUnchangedSHA':VITE,'allExistingSourcePathsExact':True,'privateReferenceSessionSourceOnly':True,'normalCatalogOrRegistryAdmission':False,'applicationRuntimeImport':False,'placementAdmission':False,'actualBrowser':False,'targetFiles':TARGET,'expectedTargetCounts':[7,34],'adoption':False}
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
 if n=='target':cmd=['./node_modules/.bin/vitest','run','--maxWorkers=1','--exclude','evidence/**',*TARGET];want=[7,34]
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
 elif q.mode=='verify':gate();print('FOS_DOUBLE_PRIVATE_REFERENCE_UI_1358_EXACT_STAGE')
 else:run(q.mode)
