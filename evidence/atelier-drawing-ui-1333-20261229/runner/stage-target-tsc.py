"""Private P01 leader detour 1323 appended to exact zone7 1321 stage; root source1317, scripts66; no browser/build/native export."""
from pathlib import Path as P
import argparse,hashlib,json,os,re,subprocess,shutil,stat
ROOT=P('/tmp/a3-worker-raster-imagebitmap-1316-b');A=P('/tmp/atelier-drawing-chain-1327-private');B=P('/tmp/atelier-drawing-ui-1333-private');PREFIX=P('/tmp/atelier-drawing-ui-1333')
ROOTBASE=[1317,'08bd8f958902991d05aa199acd2b6a159af6041df92fd82e0a895096a7d5c7b5']
BASE=[1327,'ac2eb0d36dba155b2d612796e79b199d9b83db8b4c27e01385b40cebf4c5f3e7']
CANDIDATE=[1333,'af7fad9a1c91d27b8fdf519ec91331c8b9dd0e2d3ab72a57294e7860469bcd44']
DELTA={'src/lib/atelierDrawingReferencePrivateBuildTransformV1.test.ts': {'old': None, 'new': {'bytes': 3066, 'sha256': 'b008e790d315a3cff2ddd9b8062295282b7b338e2562cccc60483e5e7f425795', 'git': 'd536c950074f71a642afba1c71400d2e28b4ee62', 'mode': '100644'}}, 'src/lib/atelierDrawingReferencePrivateBuildTransformV1.ts': {'old': None, 'new': {'bytes': 10578, 'sha256': 'eab4e0499d21d59a4a6f4747c2b38b5179a8e328cadee7959e3018d9951df219', 'git': 'dd7dbf82c6840de1b4d0a120e38ef88443238dc1', 'mode': '100644'}}, 'src/lib/atelierDrawingReferenceSessionV1.test.ts': {'old': None, 'new': {'bytes': 7853, 'sha256': 'a1bd4848ee677ca739a38025b7141c7001d8723853e5ba5e1a67028e351e3ee7', 'git': '35234aaed294a38fb2784457b83abe15fbfc2599', 'mode': '100644'}}, 'src/lib/atelierDrawingReferenceSessionV1.ts': {'old': None, 'new': {'bytes': 9909, 'sha256': 'f40efc9345d67396d507f838c979a0dc4c8f5806cadd6cf79b4f4b380aac1d3d', 'git': 'c502ca8e00c5cb483d84bbf0dfea472218e8bc9c', 'mode': '100644'}}, 'src/components/useAtelierDrawingReferenceAppActionV1.test.tsx': {'old': None, 'new': {'bytes': 1698, 'sha256': '11b877825f3ebcb33a02559a2d3ac4c51fcdba3f206a4bde94e6951238c93bf4', 'git': '579cfe9611493631c1fcb6fbe0064ff0f392af5b', 'mode': '100644'}}, 'src/components/useAtelierDrawingReferenceAppActionV1.tsx': {'old': None, 'new': {'bytes': 4231, 'sha256': '7541fefa0115b6e11c53c932fbe0a1f6dd9512bb8d23331891218c3b0b7fcbdf', 'git': '92616d9e5370688c937869b6b0397c37f99e64c5', 'mode': '100644'}}}
CONFIG={'old': {'bytes': 2296, 'sha256': '57f67251a0bba70e11c72aeb8eef7a4d31059155478185754b6b1614f87f1354', 'git': 'b670aee987cbf29e90bbad1c366224c227c2870a', 'mode': '100644'}, 'new': {'bytes': 3234, 'sha256': 'edf8b35b9a2935199937591456c740175d4fde25f060fb24fc88acf4396dc389', 'git': '9e4560bc8762b5bc6b8fff34c4b711c9a511014c', 'mode': '100644'}}
FLAGS=['VITE_FLOOR_POINT_PLACEMENT_PILOT','VITE_FICTIONAL_PROJECT_CATALOG_CANDIDATE','VITE_WALKTHROUGH_PACKAGE_V4_PRIVATE','VITE_OPENING_LOCATION_PAIRED_DRAWING_V2_PRIVATE','VITE_GENERIC_OPENING_DETAIL_REFERENCE_V1_PRIVATE','VITE_ATELIER_DRAWING_REFERENCE_CHAIN_V1_PRIVATE']
TARGET=['src/lib/atelierSchedulePanelReferenceV2.test.ts','src/lib/atelierZone7RailReferenceV1.test.ts','src/lib/atelierP01NearbyTagReferenceV1.test.ts','src/lib/atelierJapaneseLabelReferenceV1.test.ts','src/lib/atelierDrawingReferenceChainV1.test.ts','src/lib/atelierDrawingReferenceSessionV1.test.ts','src/lib/atelierDrawingReferencePrivateBuildTransformV1.test.ts','src/components/useAtelierDrawingReferenceAppActionV1.test.tsx']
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
 ghost=json.loads(P('/tmp/floor-point-ghost-precision1317-v2-stage.json').read_bytes());assert ghost['source']==[1317,'c70aba0eb49005fb1e50b2869d450c227c74355ac690c5c11bd5f24326faa6ce'] and ghost['base']==ROOTBASE and ghost['sourceExact']
 chain=json.loads(P('/tmp/atelier-drawing-chain-1327-stage.json').read_bytes());assert chain['source']==BASE and chain['sourceExact'] and not chain['adoption']
 for n in ('target','app-tsc','node-tsc'):
  j=json.loads(P('/tmp/atelier-drawing-chain-1327-'+n+'.json').read_bytes());assert j['source']==BASE and j['actualExit']==0 and j['sourceExact']
 for n in ('default-off','flag-on-unwired'):
  j=json.loads(P('/tmp/atelier-drawing-chain-1327-build-'+n+'.json').read_bytes());assert j['source']==BASE and j['actualExit']==0 and j['all8ByteExact'] and j['privateMarkersAbsent']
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
 write(rec('stage'),{'terminal':'ATELIER_DRAWING_UI_1333_STAGE_EXACT_ONLY','base':BASE,'source':CANDIDATE,'delta':DELTA,'configDelta':CONFIG,'scriptsInventory':[66,'d88254f59773fd1f2df403b0d1cb86d86003aded2f1edd61e21b9e1a80a853d4'],'ordinaryAppPanelUnchanged':True,'sourceExact':True,'adoption':False})
def stagegate():
 srcgate();r=json.loads(rec('stage').read_bytes());assert r['terminal']=='ATELIER_DRAWING_UI_1333_STAGE_EXACT_ONLY' and r['source']==CANDIDATE and r['sourceExact']
def prior(n):
 r=json.loads(rec(n).read_bytes());assert r['terminal']==n.upper()+'_PASS_ONLY' and r['source']==CANDIDATE and r['sourceExact']and r['actualExit']==0 and r['logSHA']==sha(log(n))
 return r
def counts(raw,expected):
 return all(re.search(rf'{k}\s+{v} passed \({v}\)',raw)for k,v in zip(['Test Files','Tests'],expected))
def run(n):
 stagegate();want=None
 if n=='target':cmd=['./node_modules/.bin/vitest','run','--maxWorkers=1','--exclude','evidence/**',*TARGET];want=[8,22]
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
 if a.mode=='base':basegate();print('ATELIER_DRAWING_UI_1333_EXACT_CHAIN_1327_BASE')
 elif a.mode=='stage':assert a.payload;stage(a.payload)
 elif a.mode=='verify':stagegate();print('ATELIER_DRAWING_UI_1333_EXACT_STAGE')
 else:run(a.mode)
