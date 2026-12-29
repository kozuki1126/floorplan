"""Scoped HIBIKI V2 private UI transform, exact 1341 baseline; ordinary App/Panel source unchanged."""
from pathlib import Path as P
import argparse,hashlib,json,os,re,subprocess,shutil,stat
ROOT=P('/tmp/a3-worker-raster-imagebitmap-1316-b');A=P('/tmp/floor-point-nudge1343-private');B=P('/tmp/hibiki-continuation-ui-v2-nudge-1349-private');PREFIX=P('/tmp/hibiki-continuation-ui-v2-nudge-1349')
ROOTBASE=[1317,'08bd8f958902991d05aa199acd2b6a159af6041df92fd82e0a895096a7d5c7b5']
BASE=[1343, 'e7a6a73353749f239ee17a3200c39fa7a97445e4f91597219e979d8933d4b9d0']
CANDIDATE=[1349, 'bd1642a479598b93e63b049448d8f24bc1074ed19765672bb86a40c6d37b32cd']
DELTA={'src/components/useHibikiContinuationDrawingReferenceAppActionV2.test.tsx': {'old': None, 'new': {'bytes': 1813, 'sha256': 'df719ab5eb8242fe38ad7a24a82f16c1172d1fb77325ade3eb5f1de9b8d540be', 'git': '3a4456920ba7862fd437b30a1bee242720a97cb4', 'mode': '100644'}}, 'src/lib/hibikiContinuationReferencePrivateBuildTransformV2.test.ts': {'old': None, 'new': {'bytes': 3466, 'sha256': '30b91e5436b11da23cacd5a4408b3c6ff1b2266bac5ce0e41d253089f2003b58', 'git': 'e4a7be2d48c7a5ad9f0e6643689cf2eb351a96e2', 'mode': '100644'}}, 'src/lib/hibikiContinuationReferenceSessionV2.test.ts': {'old': None, 'new': {'bytes': 9149, 'sha256': '607f10618ce179138056389b843a3417f87913257d247b05451a72d1d47cfc28', 'git': 'ad4964077d7220184a564e7ce8c82ecc9916c154', 'mode': '100644'}}, 'src/lib/hibikiContinuationReferencePrivateBuildTransformV2.ts': {'old': None, 'new': {'bytes': 11568, 'sha256': 'cd274e371baf43485cf2281e42da3d0c1aba25f978a58fd5604cd1d7d3aca566', 'git': 'f7018dc70650cfbb34104c7c94068bf884d7c771', 'mode': '100644'}}, 'src/components/useHibikiContinuationDrawingReferenceAppActionV2.tsx': {'old': None, 'new': {'bytes': 4543, 'sha256': 'a6b674a920725f42c7d363f14e7a3d8637453b14b2a74fbaed7f5fd2cc990bdc', 'git': 'f18d2b2dec92ba42c78378a7c218fe0a81ccb905', 'mode': '100644'}}, 'src/lib/hibikiContinuationReferenceSessionV2.ts': {'old': None, 'new': {'bytes': 11532, 'sha256': '5ddd2ef8019866fcf4fff023af5f0609ffac62769c26cbb21938fd5398dddf70', 'git': '15e8c91d50bf4642f440ea6da7646be359d8dd79', 'mode': '100644'}}}
CONFIG={'old': {'bytes': 3234, 'sha256': 'edf8b35b9a2935199937591456c740175d4fde25f060fb24fc88acf4396dc389', 'git': '9e4560bc8762b5bc6b8fff34c4b711c9a511014c', 'mode': '100644'}, 'new': {'bytes': 4260, 'sha256': 'b2a65d987bfef70924b4eac0db4a25bf3d2706a5d68d94d9d4e2bce4c89483c5', 'git': 'acf2be6af04624cb8a029ff99ee26f14f3df1902', 'mode': '100644'}}
FLAGS=['VITE_FLOOR_POINT_PLACEMENT_PILOT','VITE_FICTIONAL_PROJECT_CATALOG_CANDIDATE','VITE_WALKTHROUGH_PACKAGE_V4_PRIVATE','VITE_OPENING_LOCATION_PAIRED_DRAWING_V2_PRIVATE','VITE_GENERIC_OPENING_DETAIL_REFERENCE_V1_PRIVATE','VITE_ATELIER_DRAWING_REFERENCE_CHAIN_V1_PRIVATE','VITE_CONTINUATION_SCHEDULE_REFERENCE_PACKAGE_V1_PRIVATE','VITE_CONTINUATION_SCHEDULE_REFERENCE_PACKAGE_V2_PRIVATE']
TARGET=['src/lib/continuationDrawingSetPreflightV1.test.ts', 'src/lib/continuationDrawingSetScheduleSvgV1.test.ts', 'src/lib/continuationScheduleReferenceZipV1.test.ts', 'src/lib/continuationScheduleTableReferenceV2.test.ts', 'src/lib/continuationScheduleReferenceZipV2.test.ts', 'src/lib/hibikiContinuationReferenceSessionV2.test.ts', 'src/lib/hibikiContinuationReferencePrivateBuildTransformV2.test.ts', 'src/components/useHibikiContinuationDrawingReferenceAppActionV2.test.tsx','src/lib/floorPointNudgeIntentV1.test.tsx']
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
 for n in ('stage','target','app-tsc','node-tsc'):
  j=json.loads(P('/tmp/floor-point-nudge1343-'+n+'.json').read_bytes());assert j['source']==BASE and j['sourceExact']
  if n!='stage':assert j['actualExit']==0
 for n in ('off','floor','atelier'):
  j=json.loads(P('/tmp/floor-point-nudge1343-build-'+n+'.json').read_bytes());assert j['source']==BASE and j['actualExit']==0 and j['sourceExact']
  assert j['terminal']=='FLOOR_POINT_NUDGE_1343_'+n.upper()+'_STATIC_PASS_ONLY'
 j=json.loads(P('/tmp/hibiki-zip-v2-compact-1341-actual/independent-zip.json').read_bytes());assert j['terminal']=='HIBIKI_FULL_WIDTH_V2_ZIP_INDEPENDENT_RAW_REFERENCE_ONLY' and j['typed1339ArchiveDirectExact']
 checkblob(A/'vite.config.ts',CONFIG['old'])
 a=inv(A,'src');assert [len(a),fp(a)]==BASE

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
 checkblob(B/'vite.config.ts',CONFIG['new']);checkblob(A/'vite.config.ts',CONFIG['old'])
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
 checkblob(PLOAD/'vite.config.ts',CONFIG['new'])
 mem();assert shutil.disk_usage('/tmp').free>=120*1024*1024
 shutil.copytree(A,B,symlinks=True)
 for k,v in DELTA.items():shutil.copy2(PLOAD/P(k).name,B/k)
 shutil.copy2(PLOAD/'vite.config.ts',B/'vite.config.ts')
 srcgate()
 write(rec('stage'),{'terminal':'HIBIKI_CONTINUATION_UI_V2_NUDGE_1349_STAGE_EXACT_ONLY','base':BASE,'source':CANDIDATE,'delta':DELTA,'configDelta':CONFIG,'scriptsInventory':[66,'d88254f59773fd1f2df403b0d1cb86d86003aded2f1edd61e21b9e1a80a853d4'],'ordinaryAppPanelUnchanged':True,'sourceExact':True,'adoption':False})
def stagegate():
 srcgate();r=json.loads(rec('stage').read_bytes());assert r['terminal']=='HIBIKI_CONTINUATION_UI_V2_NUDGE_1349_STAGE_EXACT_ONLY' and r['source']==CANDIDATE and r['sourceExact']
def prior(n):
 r=json.loads(rec(n).read_bytes());assert r['terminal']==n.upper()+'_PASS_ONLY' and r['source']==CANDIDATE and r['sourceExact']and r['actualExit']==0 and r['logSHA']==sha(log(n))
 return r
def counts(raw,expected):
 return all(re.search(rf'{k}\s+{v} passed \({v}\)',raw)for k,v in zip(['Test Files','Tests'],expected))
def run(n):
 stagegate();want=None
 if n=='target':cmd=['./node_modules/.bin/vitest','run','--maxWorkers=1','--exclude','evidence/**',*TARGET];want=[9,34]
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
 if a.mode=='base':basegate();print('HIBIKI_CONTINUATION_UI_V2_NUDGE_1349_EXACT_ADOPTED_NUDGE_1343_BASE')
 elif a.mode=='stage':assert a.payload;stage(a.payload)
 elif a.mode=='verify':stagegate();print('HIBIKI_CONTINUATION_UI_V2_NUDGE_1349_EXACT_STAGE')
 else:run(a.mode)
