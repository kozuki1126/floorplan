"""Isolated full primary+linked continuation reference candidate. No ordinary adoption or public runtime."""
from pathlib import Path as P
import argparse,hashlib,json,os,re,subprocess,shutil,stat
ROOT=P('/tmp/a3-worker-raster-imagebitmap-1316-b');A=P('/tmp/fos-near-reuse-rebase-20261229-typed/candidate-private');B=P('/tmp/hibiki-linked-primary-v3-fos-1356-private');PREFIX=P('/tmp/hibiki-linked-primary-v3-fos-1356')
ROOTBASE=[1317,'08bd8f958902991d05aa199acd2b6a159af6041df92fd82e0a895096a7d5c7b5']
BASE=[1354, '899f43cfe71e1294070febee9f68548d687528a3c58b1e711ec046046f967374']
CANDIDATE=[1356, 'e257c759e4d1acf39448448b980350a2d585189517487d081d024e94fbf167f7']
DELTA={'src/lib/hibikiLinkedPrimaryReferenceV3.test.ts': {'old': None, 'new': {'bytes': 6155, 'sha256': '29e6de2415b363833a576d6c965e34677fc71e39a118828db71ce2ce3bcd6d32', 'git': '19b3a03bd4028ed6641642a96765699a7e6f9907', 'mode': '100644'}}, 'src/lib/hibikiLinkedPrimaryReferenceV3.ts': {'old': None, 'new': {'bytes': 17228, 'sha256': 'b4cbfe180d7e3a2a5d8191f3eb0a2c0f5b3715ea772deb5c4dc221c17a815189', 'git': '5502844f5bf4da2faf07593db8b1839d001d0d86', 'mode': '100644'}}, 'src/lib/planSvg.ts': {'old': {'bytes': 285983, 'sha256': 'd2ade7002559d868cdf0dadd0c29d9aef5c7a0bed1fc540b40d96ebf6fd1da04', 'git': '81fe0df2f0667d0be922e0c7feb375858a18dcce', 'mode': '100644'}, 'new': {'bytes': 292832, 'sha256': 'ccb1b261052c6f0c389f4566f83a5528ad086ca1ae7ad49870718b23b49fe3f5', 'git': '9db208a41755cac93a0d2a91df7e3cc7f7b82a69', 'mode': '100644'}}}
FLAGS=['VITE_FLOOR_POINT_PLACEMENT_PILOT','VITE_FICTIONAL_PROJECT_CATALOG_CANDIDATE','VITE_WALKTHROUGH_PACKAGE_V4_PRIVATE','VITE_OPENING_LOCATION_PAIRED_DRAWING_V2_PRIVATE','VITE_GENERIC_OPENING_DETAIL_REFERENCE_V1_PRIVATE','VITE_ATELIER_DRAWING_REFERENCE_CHAIN_V1_PRIVATE','VITE_CONTINUATION_SCHEDULE_REFERENCE_PACKAGE_V1_PRIVATE','VITE_CONTINUATION_SCHEDULE_REFERENCE_PACKAGE_V2_PRIVATE']
TARGET=['src/lib/continuationDrawingSetPreflightV1.test.ts','src/lib/continuationDrawingSetScheduleSvgV1.test.ts','src/lib/continuationScheduleReferenceZipV1.test.ts','src/lib/continuationScheduleTableReferenceV2.test.ts','src/lib/continuationScheduleReferenceZipV2.test.ts','src/lib/hibikiLinkedPrimaryReferenceV3.test.ts']
H=lambda b:hashlib.sha256(b).hexdigest()
def sha(p):
 h=hashlib.sha256()
 with p.open('rb')as f:
  while z:=f.read(1048576):h.update(z)
 return h.hexdigest()
def exact(a,b):
 if a.stat().st_size!=b.stat().st_size:return False
 with a.open('rb')as f,b.open('rb')as g:
  while True:
   x,y=f.read(1048576),g.read(1048576)
   if x!=y:return False
   if not x:return True
def inv(r,sub=''):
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
  if f.is_symlink():
   assert f.is_file();d[k]=['link',os.readlink(f),f.stat().st_size,sha(f)]
  elif f.is_file():d[k]=['file',f.stat().st_size,sha(f)]
  else:assert f.is_dir();d[k]=['dir']
 return d
def checkblob(p,v):
 if v is None:assert not os.path.lexists(p);return
 assert p.is_file()and not p.is_symlink()and stat.S_IMODE(p.stat().st_mode)==0o644
 b=p.read_bytes();assert len(b)==v['bytes'] and H(b)==v['sha256'] and hashlib.sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest()==v['git']
def basegate():
 p=P('/tmp/a3-raster-imagebitmap-1317-root-adoption-proof.json');assert sha(p)=='ed0ba44837e213b91522ccfaf50fea090542ae24071f3028306752b9073e3a2e';assert json.loads(p.read_bytes())['source']==ROOTBASE
 root=inv(ROOT,'src');assert [len(root),fp(root)]==ROOTBASE
 for n in ['stage','target','app-tsc','node-tsc']:
  r=json.loads(P('/tmp/fos-near-reuse-rebase-20261229-typed/'+n+'.json').read_bytes());assert r['source']==BASE and r['sourceExact']
  if n!='stage':assert r['actualExit']==0
 for n in ['off','floor','atelier','hibiki']:
  r=json.loads(P('/tmp/fos-near-reuse-rebase-20261229-typed/build-'+n+'.json').read_bytes());assert r['source']==BASE and r['actualExit']==0 and r['sourceExact'] and r['all8DirectByteExactAdopted1350']
 r=json.loads(P('/tmp/fos-near-reuse-rebase-20261229-typed/raw-independent.json').read_bytes());assert r['terminal']=='FOS_DOUBLE_PRIVATE_NEAR_TYPED_1354_RAW18_ABA_DIRECT_EXACT_ADOPTED1350' and r['source']==BASE and r['actualFiles54']
 q=json.loads(P('/tmp/hibiki-linked-primary-v3-1352-archive/independent.json').read_bytes());assert q['terminal']=='HIBIKI_LINKED_PRIMARY_REFERENCE_V3_1352_INDEPENDENT_ACTUAL_COMPLETE_REFERENCE_PAGES_SCOPE_ONLY' and q['archiveSHA256']=='c02bc90df4eb4a6f2927a5a25fdb46c1026706e6ffdfc9ba3a68146cd786227f'
 h=json.loads(P('/tmp/dense-primary-observer-v1-1350-archive/independent.json').read_bytes());assert h['terminal']=='DENSE_PRIMARY_OBSERVER_V1_1350_INDEPENDENT_ACTUAL_HOLD_MISSING_ZONE6_MARK' and h['actualMissingZoneMarks']==[6]
 assert sha(P('/tmp/dense-primary-observer-v1-1350-actual/primary-common-prefix.fragment.txt'))=='809783d0938725dfc7542c4f35f29ad9171c48ff7a0e0830cd4d3dbf54859af4'
 assert sha(P('/tmp/dense-primary-observer-v1-1350-actual/observation.json'))=='325839179bb3820a9b1e118d8d2d40b874c407e15e1b331fcd1a11fcfd5f6943'
 q=json.loads(P('/tmp/hibiki-zone6-boundary-mark-v1-direct-1352-archive/independent.json').read_bytes());assert q['terminal']=='HIBIKI_ZONE6_BOUNDARY_MARK_V1_DIRECT_1352_INDEPENDENT_ACTUAL_CROP_SCOPE_ONLY' and q['actualOutsideChangedPixels']==0 and q['rawSourceAndOriginalEightExact']
 assert sha(P('/tmp/hibiki-zone6-boundary-mark-v1-direct-1352-actual/b.fragment.txt'))=='5c6f81648ad242492044f58bf9eeca55428476f607238a6035a04b833358baa4'
 a=inv(A,'src');assert [len(a),fp(a)]==BASE
 assert not any(k.endswith('.actual.test.ts') for k in a)
 scripts=inv(A,'scripts');assert len(scripts)==66 and fp(scripts)=='d88254f59773fd1f2df403b0d1cb86d86003aded2f1edd61e21b9e1a80a853d4' and not any(k.endswith('.actual.test.ts')for k in scripts)
 for k,v in DELTA.items():checkblob(A/k,v['old'])
 return a
def srcgate():
 a=basegate();b=inv(B,'src');assert [len(b),fp(b)]==CANDIDATE and not any(k.endswith('.actual.test.ts') for k in b)
 assert {k for k in set(a)|set(b)if a.get(k)!=b.get(k)}=={k for k in DELTA if k.startswith('src/')}
 for k,v in DELTA.items():checkblob(B/k,v['new'])
 for k in a:assert not os.path.samefile(A/k,B/k)
 a,b=inv(A,'scripts'),inv(B,'scripts');assert a==b and len(a)==66 and fp(a)=='d88254f59773fd1f2df403b0d1cb86d86003aded2f1edd61e21b9e1a80a853d4' and not any(k.endswith('.actual.test.ts')for k in a)
 a,b=assets(A),assets(B);assert a==b and len([v for v in a.values()if v[0]!='dir'])==301
 for k in ['package.json','package-lock.json','tsconfig.json','tsconfig.app.json','tsconfig.node.json','index.html','README.md']:assert sha(A/k)==sha(B/k)
 for k in ['public','node_modules','docs','evidence','artifacts']:assert (A/k).is_symlink()and (B/k).is_symlink()and os.readlink(A/k)==os.readlink(B/k)
 assert sha(B/'vite.config.ts')==sha(A/'vite.config.ts')=='b2a65d987bfef70924b4eac0db4a25bf3d2706a5d68d94d9d4e2bce4c89483c5'
 assert sha(B/'src/App.tsx')=='cd8da255c69ba9b52154ab36572d6972724e5e61ba2eac42a0bface2bcc37601' and sha(B/'src/components/ExportPanel.tsx')=='19de773c9aad4946147498a586233bb33485f872dcd792f3942c41748af7aecd'
def fresh(p):assert not os.path.lexists(p),str(p)
def rec(n):return P(str(PREFIX)+'-'+n+'.json')
def log(n):return P(str(PREFIX)+'-'+n+'.log')
def write(p,v):
 with p.open('x')as f:json.dump(v,f,ensure_ascii=False,indent=2);f.write('\n')
def cpu():return re.search(r'^Cpus_allowed_list:\s*(\d+)',P('/proc/self/status').read_text(),re.M).group(1)
def mem():
 m=int(re.search(r'^MemAvailable:\s+(\d+) kB$',P('/proc/meminfo').read_text(),re.M).group(1));print('MEM_GATE_AVAILABLE_KIB',m,flush=True);assert m>=4194304,'HOLD_BEFORE_EXECUTION';return m
def env(flag=None):
 e=dict(os.environ)
 for k in FLAGS:e.pop(k,None)
 e.pop('NODE_OPTIONS',None)
 if flag:e[flag]='1'
 return e
def stage(payload):
 basegate();fresh(B);fresh(rec('stage'))
 PLOAD=P(payload);assert PLOAD.is_dir()
 for k,v in DELTA.items():checkblob(PLOAD/P(k).name,v['new'])
 mem();assert shutil.disk_usage('/tmp').free>=120*1024*1024
 shutil.copytree(A,B,symlinks=True)
 for k,v in DELTA.items():shutil.copy2(PLOAD/P(k).name,B/k)
 srcgate()
 write(rec('stage'),{'terminal':'HIBIKI_LINKED_PRIMARY_REFERENCE_V3_FOS_1356_STAGE_EXACT_ONLY','base':BASE,'source':CANDIDATE,'delta':DELTA,'scriptsInventory':[66,'d88254f59773fd1f2df403b0d1cb86d86003aded2f1edd61e21b9e1a80a853d4'],'ordinaryAppPanelUnchanged':True,'sourceExact':True,'adoption':False})
def stagegate():
 srcgate();r=json.loads(rec('stage').read_bytes());assert r['terminal']=='HIBIKI_LINKED_PRIMARY_REFERENCE_V3_FOS_1356_STAGE_EXACT_ONLY' and r['source']==CANDIDATE and r['sourceExact']
def prior(n):
 r=json.loads(rec(n).read_bytes());assert r['terminal']==n.upper()+'_PASS_ONLY' and r['source']==CANDIDATE and r['sourceExact']and r['actualExit']==0 and r['logSHA']==sha(log(n))
 return r
def counts(raw,expected):
 return all(re.search(rf'{k}\s+{v} passed \({v}\)',raw)for k,v in zip(['Test Files','Tests'],expected))
def run(n):
 stagegate();want=None
 if n=='target':cmd=['./node_modules/.bin/vitest','run','--maxWorkers=1','--exclude','evidence/**',*TARGET];want=[6,21]
 elif n in ('app-tsc','node-tsc'):
  prior('target');cmd=['./node_modules/.bin/tsc','--noEmit','-p','tsconfig.app.json'if n=='app-tsc'else'tsconfig.node.json']
 else:raise ValueError(n)
 fresh(log(n));fresh(rec(n));cmd=['taskset','-c',cpu(),*cmd];m=mem()
 with log(n).open('xb')as f:r=subprocess.run(cmd,cwd=B,env=env(),stdout=f,stderr=subprocess.STDOUT)
 ok=r.returncode==0;extra={}
 try:stagegate();extra['sourceExact']=True
 except Exception as e:ok=False;extra.update(sourceExact=False,sourceError=str(e))
 raw=log(n).read_text()
 if want:good=counts(raw,want);ok=ok and good;extra.update(expectedCounts=want,exactCounts=good)
 write(rec(n),{'terminal':n.upper()+'_PASS_ONLY'if ok else'HOLD','source':CANDIDATE,'actualExit':r.returncode,'argv':cmd,'logSHA':sha(log(n)),'MemAvailableKiB':m,**extra,'browserActual':False,'publicActivation':False,'adoption':False})
 if not ok:raise SystemExit(r.returncode or 2)
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('mode',choices=['base','stage','verify','target','app-tsc','node-tsc']);p.add_argument('--payload');a=p.parse_args()
 if a.mode=='base':basegate();print('HIBIKI_LINKED_PRIMARY_REFERENCE_V3_FOS_1356_EXACT_ADOPTED_FOS_1354_BASE')
 elif a.mode=='stage':assert a.payload;stage(a.payload)
 elif a.mode=='verify':stagegate();print('HIBIKI_LINKED_PRIMARY_REFERENCE_V3_FOS_1356_EXACT_STAGE')
 else:run(a.mode)
