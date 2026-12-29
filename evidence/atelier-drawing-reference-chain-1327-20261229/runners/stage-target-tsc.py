"""Private P01 leader detour 1323 appended to exact zone7 1321 stage; root source1317, scripts66; no browser/build/native export."""
from pathlib import Path as P
import argparse,hashlib,json,os,re,subprocess,shutil,stat
ROOT=P('/tmp/a3-worker-raster-imagebitmap-1316-b');A=P('/tmp/floor-point-ghost-precision1317-v2-private');B=P('/tmp/atelier-drawing-chain-1327-private');PREFIX=P('/tmp/atelier-drawing-chain-1327')
ROOTBASE=[1317,'08bd8f958902991d05aa199acd2b6a159af6041df92fd82e0a895096a7d5c7b5']
BASE=[1317,'c70aba0eb49005fb1e50b2869d450c227c74355ac690c5c11bd5f24326faa6ce']
CANDIDATE=[1327,'ac2eb0d36dba155b2d612796e79b199d9b83db8b4c27e01385b40cebf4c5f3e7']
DELTA={'src/lib/atelierDrawingReferenceChainV1.test.ts': {'old': None, 'new': {'bytes': 12372, 'sha256': 'bb1a34cd75985cb62cb9c670d8c3b819f1e513a77a1e102cbdba13e68c07a5ba', 'git': '1c434a7c8d5a105369cbd81b9c9e371629829ce2', 'mode': '100644'}}, 'src/lib/atelierDrawingReferenceChainV1.ts': {'old': None, 'new': {'bytes': 8134, 'sha256': '6d6fd548208096f642e200da2a54d1df49ee47cd9968cd5f6b7aa88d60832dab', 'git': '00d1af2580640fdc9347d2d9b6664e76f0bba70c', 'mode': '100644'}}, 'src/lib/atelierJapaneseLabelReferenceV1.test.ts': {'old': None, 'new': {'bytes': 4331, 'sha256': 'a88feb299e8f48a775e58c7cea6a32651ddb11d37f531708091bda36e3009414', 'git': '1d2c8909a4c167aa2cd22a72ec272c2641576cd3', 'mode': '100644'}}, 'src/lib/atelierJapaneseLabelReferenceV1.ts': {'old': None, 'new': {'bytes': 13654, 'sha256': 'cdd259ac313a21d5e564963a7cab8cfa79fa18b97a5e10dcf59b6ebf3d1e5e09', 'git': 'dea89c1778c0a60339639c6caa9c497b4c1cc816', 'mode': '100644'}}, 'src/lib/atelierP01NearbyTagReferenceV1.test.ts': {'old': None, 'new': {'bytes': 3627, 'sha256': '271989eb311fc997f2153bb766529b0497e36c834bce6a291043321ec98da527', 'git': '628698875f1d92447dee15d551e260c42e367b74', 'mode': '100644'}}, 'src/lib/atelierP01NearbyTagReferenceV1.ts': {'old': None, 'new': {'bytes': 6897, 'sha256': '675da33fd1b8ac3cd121a61d7602940d9d99cb2bcf6033292d60a78e863fdcc5', 'git': 'b9d9916d4092f7dbbec2011fd9a9de89812f6926', 'mode': '100644'}}, 'src/lib/atelierSchedulePanelReferenceV2.test.ts': {'old': None, 'new': {'bytes': 4507, 'sha256': '228be02ceb0d33a7633e55485392b43dd97c83d7c2af577b1e21a54fa2085189', 'git': '2ee073b83427cf5427ca417614b04af789b0c043', 'mode': '100644'}}, 'src/lib/atelierSchedulePanelReferenceV2.ts': {'old': None, 'new': {'bytes': 8394, 'sha256': '4ea541760c65d381520868c020864b2950acba891fa36762fe96658896521abb', 'git': 'fbf67976e23c1f82b7f10178ead29ff04de45609', 'mode': '100644'}}, 'src/lib/atelierZone7RailReferenceV1.test.ts': {'old': None, 'new': {'bytes': 3253, 'sha256': '4fa7977635b54efc0f7496259c71d927e7542720c585dab4799b597cb2975f96', 'git': '3d6aea69a0cdc257fdad05f25aa4c3ddb7843bc0', 'mode': '100644'}}, 'src/lib/atelierZone7RailReferenceV1.ts': {'old': None, 'new': {'bytes': 7826, 'sha256': '0ca2a0816249cf1d75a653a5b58dbddac9daf9f58f89b4c4856106aa77b4db9c', 'git': 'e6dce78989e76c9072b8e09491be0f199c1195b1', 'mode': '100644'}}}
FLAGS=['VITE_FLOOR_POINT_PLACEMENT_PILOT','VITE_FICTIONAL_PROJECT_CATALOG_CANDIDATE','VITE_WALKTHROUGH_PACKAGE_V4_PRIVATE','VITE_OPENING_LOCATION_PAIRED_DRAWING_V2_PRIVATE','VITE_GENERIC_OPENING_DETAIL_REFERENCE_V1_PRIVATE','VITE_ATELIER_DRAWING_REFERENCE_CHAIN_V1_PRIVATE']
TARGET=['src/lib/atelierSchedulePanelReferenceV2.test.ts','src/lib/atelierZone7RailReferenceV1.test.ts','src/lib/atelierP01NearbyTagReferenceV1.test.ts','src/lib/atelierJapaneseLabelReferenceV1.test.ts','src/lib/atelierDrawingReferenceChainV1.test.ts']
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
 ghost=json.loads(P('/tmp/floor-point-ghost-precision1317-v2-stage.json').read_bytes());assert ghost['source']==BASE and ghost['base']==ROOTBASE and ghost['sourceExact']
 full=json.loads(P('/tmp/floor-point-ghost-precision1317-v2-direct-vitest-full-only.json').read_bytes());assert full['source']==BASE and full['actualExit']==0 and full['expectedCounts']==[502,5059] and full['exactCounts']
 off=json.loads(P('/tmp/floor-point-ghost-precision1317-v2-resource-retry-build-off.json').read_bytes());assert off['source']==BASE and off['actualExit']==0 and off['gates']['fileCount8'] and off['gates']['all8DirectExactAdopted']
 a=inv(A,'src');assert [len(a),fp(a)]==BASE
 assert {k for k in set(root)|set(a)if root.get(k)!=a.get(k)}=={'src/components/FloorPointPlacementPilotControls.tsx','src/AppFloorPointPilot.test.tsx'}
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
 assert sha(B/'vite.config.ts')==sha(A/'vite.config.ts')=='57f67251a0bba70e11c72aeb8eef7a4d31059155478185754b6b1614f87f1354'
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
 write(rec('stage'),{'terminal':'ATELIER_DRAWING_CHAIN_1327_STAGE_EXACT_ONLY','base':BASE,'source':CANDIDATE,'delta':DELTA,'scriptsInventory':[66,'d88254f59773fd1f2df403b0d1cb86d86003aded2f1edd61e21b9e1a80a853d4'],'ordinaryAppPanelUnchanged':True,'sourceExact':True,'adoption':False})
def stagegate():
 srcgate();r=json.loads(rec('stage').read_bytes());assert r['terminal']=='ATELIER_DRAWING_CHAIN_1327_STAGE_EXACT_ONLY' and r['source']==CANDIDATE and r['sourceExact']
def prior(n):
 r=json.loads(rec(n).read_bytes());assert r['terminal']==n.upper()+'_PASS_ONLY' and r['source']==CANDIDATE and r['sourceExact']and r['actualExit']==0 and r['logSHA']==sha(log(n))
 return r
def counts(raw,expected):
 return all(re.search(rf'{k}\s+{v} passed \({v}\)',raw)for k,v in zip(['Test Files','Tests'],expected))
def run(n):
 stagegate();want=None
 if n=='target':cmd=['./node_modules/.bin/vitest','run','--maxWorkers=1','--exclude','evidence/**',*TARGET];want=[5,13]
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
 if a.mode=='base':basegate();print('ATELIER_DRAWING_CHAIN_1327_EXACT_NEW_GHOST_1317_BASE')
 elif a.mode=='stage':assert a.payload;stage(a.payload)
 elif a.mode=='verify':stagegate();print('ATELIER_DRAWING_CHAIN_1327_EXACT_STAGE')
 else:run(a.mode)
