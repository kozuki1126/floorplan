"""Private complete reference V3 UI; ordinary App/Panel/planSvg source untouched."""
from pathlib import Path as P
import argparse,hashlib,json,os,re,subprocess,shutil,stat
ROOT=P('/tmp/a3-worker-raster-imagebitmap-1316-b');A=P('/tmp/fos-private-reference-ui-after-search1360/candidate-private');B=P('/tmp/hibiki-complete-ui-v3-fos1369-ninth-private');PREFIX=P('/tmp/hibiki-complete-ui-v3-fos1369-ninth')
ROOTBASE=[1317,'08bd8f958902991d05aa199acd2b6a159af6041df92fd82e0a895096a7d5c7b5']
BASE=[1360, '1ef20f2fa005acf79f0e16ed64868994900cce0c5abb98e5aa408fca4d8d179b']
CANDIDATE=[1369, '06189158eae86d80517bf5d297a1590e294ba8d40dfdc0da7dcf7c61c1d35896']
DELTA={'src/lib/hibikiLinkedPrimaryPrivateTransformsV3.test.ts': {'old': None, 'new': {'bytes': 3512, 'sha256': 'ea4ae61bb60b5ac16962229910030111a61a2f4d1186f1bd9889978b11adba97', 'git': '09f633bdc98fbad4b111135e79b5fc5f29e0bebf', 'mode': '100644'}}, 'src/components/useHibikiLinkedPrimaryReferenceAppActionV3.test.tsx': {'old': None, 'new': {'bytes': 1635, 'sha256': 'f8b428ea8eb8ca974df5c068c4c1c81aceec8edebe98a102c232de78388d421d', 'git': '5f9eb6f85d1ff24f3593a808dbd0e02b3fba710d', 'mode': '100644'}}, 'src/lib/hibikiLinkedPrimaryReferenceSessionV3.test.ts': {'old': None, 'new': {'bytes': 4017, 'sha256': 'aea1b758ceac181a3466f2591ea0fb2f1c627411022ed9e09d7ed66879f6f948', 'git': '57129f786f0c51686df8ed4637afa68ca4a8dc14', 'mode': '100644'}}, 'src/lib/hibikiLinkedPrimaryReferenceV3.test.ts': {'old': None, 'new': {'bytes': 2197, 'sha256': '90dc9baec4bbfdff33e9c75150147e5e8a93ae5d91592d92f7df1db5dec9e68a', 'git': 'e9a3cba968a947ac0dcf382ab5fc502515e03993', 'mode': '100644'}}, 'src/lib/hibikiLinkedPrimaryPrivateAppTransformV3.ts': {'old': None, 'new': {'bytes': 26648, 'sha256': '5d30a25f3e9451dc55cf933f7688d7c7430ca49395a98da98b54411375adae85', 'git': '0447128cbd0dc5de8429c87e4652259a4718270c', 'mode': '100644'}}, 'src/components/useHibikiLinkedPrimaryReferenceAppActionV3.tsx': {'old': None, 'new': {'bytes': 4335, 'sha256': '57fb09647c1c1b4087da16929ab3c7f5b327e695f40d7fa38fc4d1113bc96573', 'git': '753c5ba4cc13f4744315b07bac869ac9505186c2', 'mode': '100644'}}, 'src/lib/hibikiLinkedPrimaryReferenceSessionV3.ts': {'old': None, 'new': {'bytes': 7278, 'sha256': '002656b68b2c0032d4a74919e427e2d4fb7b38606f4d660c0cfdbc7b8abbe27f', 'git': '63320b08effa42241a740387e7d046e9070efea1', 'mode': '100644'}}, 'src/lib/hibikiLinkedPrimaryReferenceV3.ts': {'old': None, 'new': {'bytes': 20237, 'sha256': '8431a6ec45f0a03be45e20972704b3b1fd6ec31704257e4c7502950ff6afa48d', 'git': '6a420d6f0e47c09267ac7b134df7feefda387eb3', 'mode': '100644'}}, 'src/lib/hibikiLinkedPrimaryPrivatePlanTransformV3.ts': {'old': None, 'new': {'bytes': 21149, 'sha256': 'da10fd3c80c477090dd631ff87b456bd174bcd5473ce05df1b1fba2b0880d6d7', 'git': 'e11a983ee18b1549fe939ad454820defd68d6864', 'mode': '100644'}}}
CONFIG={'old': {'bytes': 4260, 'sha256': 'b2a65d987bfef70924b4eac0db4a25bf3d2706a5d68d94d9d4e2bce4c89483c5', 'git': 'acf2be6af04624cb8a029ff99ee26f14f3df1902', 'mode': '100644'}, 'new': {'bytes': 5624, 'sha256': '621241a5c28b1d1a5ce3fae783afbc9819e19aa563927354e8c9d203db52393e', 'git': '2cfa1c992bf4c23794951dff532aa450e6d154b0', 'mode': '100644'}}
FLAGS=['VITE_FLOOR_POINT_PLACEMENT_PILOT','VITE_FICTIONAL_PROJECT_CATALOG_CANDIDATE','VITE_WALKTHROUGH_PACKAGE_V4_PRIVATE','VITE_OPENING_LOCATION_PAIRED_DRAWING_V2_PRIVATE','VITE_GENERIC_OPENING_DETAIL_REFERENCE_V1_PRIVATE','VITE_ATELIER_DRAWING_REFERENCE_CHAIN_V1_PRIVATE','VITE_CONTINUATION_SCHEDULE_REFERENCE_PACKAGE_V1_PRIVATE','VITE_CONTINUATION_SCHEDULE_REFERENCE_PACKAGE_V2_PRIVATE','VITE_HIBIKI_LINKED_PRIMARY_REFERENCE_PACKAGE_V3_PRIVATE','VITE_FOS_DOUBLE_PRIVATE_REFERENCE_V1']
TARGET=['src/lib/continuationDrawingSetPreflightV1.test.ts', 'src/lib/continuationDrawingSetScheduleSvgV1.test.ts', 'src/lib/continuationScheduleReferenceZipV1.test.ts', 'src/lib/continuationScheduleTableReferenceV2.test.ts', 'src/lib/continuationScheduleReferenceZipV2.test.ts', 'src/lib/hibikiContinuationReferenceSessionV2.test.ts', 'src/lib/hibikiContinuationReferencePrivateBuildTransformV2.test.ts', 'src/components/useHibikiContinuationDrawingReferenceAppActionV2.test.tsx', 'src/lib/hibikiLinkedPrimaryReferenceV3.test.ts', 'src/lib/hibikiLinkedPrimaryReferenceSessionV3.test.ts', 'src/lib/hibikiLinkedPrimaryPrivateTransformsV3.test.ts', 'src/components/useHibikiLinkedPrimaryReferenceAppActionV3.test.tsx']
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
  j=json.loads(P('/tmp/fos-private-reference-ui-after-search1360/'+n+'.json').read_bytes());assert j['source']==BASE and j['sourceExact']
  if n!='stage':assert j['actualExit']==0
 for n in ('off','floor','atelier','hibiki'):
  j=json.loads(P('/tmp/fos-private-reference-ui-after-search1360/build-'+n+'.json').read_bytes());assert j['source']==BASE and j['actualExit']==0 and j['sourceExact'] and j['all8DirectByteExactAdopted1356']
 raw=json.loads(P('/tmp/fos-private-reference-ui-after-search1360/raw-independent.json').read_bytes());assert raw['source']==BASE and raw['terminal']=='FOS_DOUBLE_PRIVATE_REFERENCE_UI_1360_RAW18_ABA_DIRECT_EXACT_ADOPTED1356' and raw['raw18PerArm'] and raw['actualFiles54'] and not raw['sourceMutation']
 j=json.loads(P('/tmp/hibiki-linked-primary-v3-1352-archive/independent.json').read_bytes());assert j['terminal']=='HIBIKI_LINKED_PRIMARY_REFERENCE_V3_1352_INDEPENDENT_ACTUAL_COMPLETE_REFERENCE_PAGES_SCOPE_ONLY' and j['archiveSHA256']=='c02bc90df4eb4a6f2927a5a25fdb46c1026706e6ffdfc9ba3a68146cd786227f'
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
 write(rec('stage'),{'terminal':'HIBIKI_COMPLETE_UI_V3_1369_STAGE_EXACT_ONLY','base':BASE,'source':CANDIDATE,'delta':DELTA,'configDelta':CONFIG,'scriptsInventory':[66,'d88254f59773fd1f2df403b0d1cb86d86003aded2f1edd61e21b9e1a80a853d4'],'ordinaryAppPanelUnchanged':True,'sourceExact':True,'adoption':False})
def stagegate():
 srcgate();r=json.loads(rec('stage').read_bytes());assert r['terminal']=='HIBIKI_COMPLETE_UI_V3_1369_STAGE_EXACT_ONLY' and r['source']==CANDIDATE and r['sourceExact']
def prior(n):
 r=json.loads(rec(n).read_bytes());assert r['terminal']==n.upper()+'_PASS_ONLY' and r['source']==CANDIDATE and r['sourceExact']and r['actualExit']==0 and r['logSHA']==sha(log(n))
 return r
def counts(raw,expected):
 return all(re.search(rf'{k}\s+{v} passed \({v}\)',raw)for k,v in zip(['Test Files','Tests'],expected))
def run(n):
 stagegate();want=None
 if n=='target':cmd=['./node_modules/.bin/vitest','run','--maxWorkers=1','--exclude','evidence/**',*TARGET];want=[12,37]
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
 if a.mode=='base':basegate();print('HIBIKI_COMPLETE_UI_V3_1369_EXACT_ADOPTED_FOS_1360_BASE')
 elif a.mode=='stage':assert a.payload;stage(a.payload)
 elif a.mode=='verify':stagegate();print('HIBIKI_COMPLETE_UI_V3_1369_EXACT_STAGE')
 else:run(a.mode)
