"""Source-only scoped row7 internal mark correction on adopted FOS route1375; ordinary source unchanged."""
from pathlib import Path as P
import argparse,hashlib,json,os,re,subprocess,shutil,stat
ROOT=P('/tmp/a3-worker-raster-imagebitmap-1316-b');A=P('/workspace/scratch/ccdb7c42ce26/fos-private-reference-route-after-v3-1375-work/candidate-private');B=P('/workspace/scratch/ccdb7c42ce26/hibiki-row7-internal-reference-v1-route1377-work/candidate-private');PREFIX=P('/tmp/hibiki-row7-internal-reference-v1-route1377')
ROOTBASE=[1317,'08bd8f958902991d05aa199acd2b6a159af6041df92fd82e0a895096a7d5c7b5']
BASE=[1375, '6c74018f18255ddd8c349db876c907ab7df660c0166cfbe6a320c9883527d9f1']
CANDIDATE=[1377, 'f44f358e3740aa4a8d0e505158d7236ec3a653f5c4525428ed72f009f93837bf']
DELTA={'src/lib/hibikiRow7InternalReferenceV1.test.ts': {'old': None, 'new': {'bytes': 3048, 'sha256': 'bdf20a19e2c1054219b931e3f67c13da7c32833ea7d8c636a17916155f063cf3', 'git': '6d0cd21a4ecc4c4a3f09e27060a2e4ac47871407', 'mode': '100644'}}, 'src/lib/hibikiRow7InternalReferenceV1.ts': {'old': None, 'new': {'bytes': 7694, 'sha256': '3d9eb6bcff16c43cfa8ff1ce31e534a75817764d98437025d528a10985383fba', 'git': '246d99f5569201559fe52fcbfb4a2147fd96b67b', 'mode': '100644'}}}
FLAGS=['VITE_FLOOR_POINT_PLACEMENT_PILOT','VITE_FICTIONAL_PROJECT_CATALOG_CANDIDATE','VITE_WALKTHROUGH_PACKAGE_V4_PRIVATE','VITE_OPENING_LOCATION_PAIRED_DRAWING_V2_PRIVATE','VITE_GENERIC_OPENING_DETAIL_REFERENCE_V1_PRIVATE','VITE_ATELIER_DRAWING_REFERENCE_CHAIN_V1_PRIVATE','VITE_CONTINUATION_SCHEDULE_REFERENCE_PACKAGE_V1_PRIVATE','VITE_CONTINUATION_SCHEDULE_REFERENCE_PACKAGE_V2_PRIVATE','VITE_HIBIKI_LINKED_PRIMARY_REFERENCE_PACKAGE_V3_PRIVATE','VITE_FOS_DOUBLE_PRIVATE_REFERENCE_V1']
TARGET=['src/lib/continuationScheduleTableReferenceV2.test.ts','src/lib/hibikiRow7InternalReferenceV1.test.ts']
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
 srcproof=P('/workspace/scratch/ccdb7c42ce26/fos-private-reference-route-after-v3-1375-work')
 for n in ('stage','target','app-tsc','node-tsc','transformed-app-tsc'):
  r=json.loads((srcproof/(n+'.json')).read_bytes());assert r['source']==BASE and r['sourceExact']
  if n!='stage':assert r['actualExit']==0
 for n in ('off','floor','atelier','hibiki','hibiki-v3','fos','catalog','opening','generic-opening','hibiki-v1','walkthrough'):
  r=json.loads((srcproof/('build-'+n+'.json')).read_bytes());assert r['source']==BASE and r['actualExit']==0 and r['sourceExact'] and r['terminal'].endswith('_STATIC_PASS_ONLY')
 for n in ('floor','atelier','catalog','opening','generic-opening','hibiki','hibiki-v1','hibiki-v3','walkthrough'):
  r=json.loads((srcproof/('conflict-'+n+'.json')).read_bytes());assert r['source']==BASE and r['actualExit']!=0 and r['expectedRejection']
 r=json.loads((srcproof/'raw-independent.json').read_bytes());assert r['terminal']=='FOS_PRIVATE_REFERENCE_ROUTE_1375_RAW18_ABA_DIRECT_EXACT_ADOPTED1369' and r['source']==BASE and r['raw18PerArm'] and r['actualFiles54'] and not r['sourceMutation']
 # Adopted1375 static V3 is byte-identical to adopted1369. The actual V3 source session ZIP is the frozen reference.
 old=P('/tmp/hibiki-complete-ui-v3-fos1369-ninth');r=json.loads(P(str(old)+'-independent-raw.json').read_bytes());assert r['terminal']=='HIBIKI_COMPLETE_PRIVATE_UI_V3_1369_RAW_SCOPE_ONLY' and r['ordinary17EachDirectExact'] and r['inheritedV2ArchiveAllArmsDirectExact']
 assert sha(P(str(old)+'-raw-B/private-linked-primary-reference.zip'))=='c02bc90df4eb4a6f2927a5a25fdb46c1026706e6ffdfc9ba3a68146cd786227f'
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
 assert sha(B/'vite.config.ts')==sha(A/'vite.config.ts')=='878d20546d329940053bb7979e0af2a1d68d2c9d3fabcb46d36dc4389642cace'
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
 mem();assert shutil.disk_usage(B.parent.parent).free>=120*1024*1024;B.parent.mkdir(exist_ok=False)
 shutil.copytree(A,B,symlinks=True)
 for k,v in DELTA.items():shutil.copy2(PLOAD/P(k).name,B/k)
 srcgate()
 write(rec('stage'),{'terminal':'HIBIKI_ROW7_INTERNAL_REFERENCE_V1_1377_STAGE_EXACT_ONLY','base':BASE,'source':CANDIDATE,'delta':DELTA,'scriptsInventory':[66,'d88254f59773fd1f2df403b0d1cb86d86003aded2f1edd61e21b9e1a80a853d4'],'ordinaryAppPanelUnchanged':True,'sourceExact':True,'adoption':False})
def stagegate():
 srcgate();r=json.loads(rec('stage').read_bytes());assert r['terminal']=='HIBIKI_ROW7_INTERNAL_REFERENCE_V1_1377_STAGE_EXACT_ONLY' and r['source']==CANDIDATE and r['sourceExact']
def prior(n):
 r=json.loads(rec(n).read_bytes());assert r['terminal']==n.upper()+'_PASS_ONLY' and r['source']==CANDIDATE and r['sourceExact']and r['actualExit']==0 and r['logSHA']==sha(log(n))
 return r
def counts(raw,expected):
 return all(re.search(rf'{k}\s+{v} passed \({v}\)',raw)for k,v in zip(['Test Files','Tests'],expected))
def run(n):
 stagegate();want=None
 if n=='target':cmd=['./node_modules/.bin/vitest','run','--maxWorkers=1','--exclude','evidence/**',*TARGET];want=[2,7]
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
 if a.mode=='base':basegate();print('HIBIKI_ROW7_INTERNAL_REFERENCE_V1_1377_EXACT_ADOPTED_FOS_ROUTE1375_BASE')
 elif a.mode=='stage':assert a.payload;stage(a.payload)
 elif a.mode=='verify':stagegate();print('HIBIKI_ROW7_INTERNAL_REFERENCE_V1_1377_EXACT_STAGE')
 else:run(a.mode)
