"""Root-only exact floorpoint ghost 1317 stage/target/TSC; no browser/build/native export."""
from pathlib import Path as P
import argparse,hashlib,json,os,re,subprocess,shutil,stat
A=P('/tmp/a3-worker-raster-imagebitmap-1316-b');B=P('/tmp/floor-point-ghost-precision1317-v2-private');PREFIX=P('/tmp/floor-point-ghost-precision1317-v2')
BASE=[1317,'08bd8f958902991d05aa199acd2b6a159af6041df92fd82e0a895096a7d5c7b5']
CANDIDATE=[1317,'c70aba0eb49005fb1e50b2869d450c227c74355ac690c5c11bd5f24326faa6ce']
DELTA=json.loads("{\"src/components/FloorPointPlacementPilotControls.tsx\":{\"old\":{\"bytes\":6633,\"sha256\":\"181e889fd0444933aa2dacb53f7aa153e29b244f7b006d9282fbd233b6906d7a\",\"git\":\"6294c99d0d3b2a78c98862c79adc70db9752d8ed\",\"mode\":\"100644\"},\"new\":{\"bytes\":8730,\"sha256\":\"41a7a9efc7ce2f56c5cb4a3b388bc2c70097cdb64f58f424e97ea7316055a371\",\"git\":\"d649bc902af3172ca9b137d5079f5987c5f0051d\",\"mode\":\"100644\"}},\"src/AppFloorPointPilot.test.tsx\":{\"old\":{\"bytes\":8468,\"sha256\":\"073c074605aa964e4763908df8b531c36e3a5829c6fcbb1f22fb9c5757e75d32\",\"git\":\"b479fd9a96cfabd071233fc9218a82c5291f308d\",\"mode\":\"100644\"},\"new\":{\"bytes\":15557,\"sha256\":\"935ae45f4e507090155629675c8e91356a267ddff727993a83254ca172f9304b\",\"git\":\"b17a730d54436c69abacf391dbf136b017ff248c\",\"mode\":\"100644\"}}}")
FLAGS=['VITE_FLOOR_POINT_PLACEMENT_PILOT','VITE_FICTIONAL_PROJECT_CATALOG_CANDIDATE','VITE_WALKTHROUGH_PACKAGE_V4_PRIVATE','VITE_OPENING_LOCATION_PAIRED_DRAWING_V2_PRIVATE','VITE_GENERIC_OPENING_DETAIL_REFERENCE_V1_PRIVATE']
TARGET=["src/lib/floorPointPlacementIntentV1.test.ts","src/AppFloorPointPilot.test.tsx","src/lib/fixtureAutoPlacement.test.ts","src/components/FixturePlacementModeControls.test.tsx","src/components/InspectorBasicPlacementOrder.test.tsx","src/App.test.ts","src/lib/walkthroughPrivateFlagV4.test.ts","src/components/ExportPanelWalkthroughPackageV4.test.ts","src/lib/openingPairPrivateBuildTransformV1.test.ts","src/lib/openingPairPrivateZipV2.test.tsx","src/lib/assetStoreReadLifecycle.test.ts","src/lib/assetValidationImageBitmapLifecycle.test.ts","src/lib/planSvgRasterImageLifecycle.test.ts"]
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
 p=P('/tmp/a3-raster-imagebitmap-1317-root-adoption-proof.json');assert sha(p)=='ed0ba44837e213b91522ccfaf50fea090542ae24071f3028306752b9073e3a2e';assert json.loads(p.read_bytes())['source']==BASE
 a=inv(A,'src');assert [len(a),fp(a)]==BASE
 for k,v in DELTA.items():checkblob(A/k,v['old'])
 return a
def srcgate():
 a=basegate();b=inv(B,'src');assert [len(b),fp(b)]==CANDIDATE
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
 for k,v in DELTA.items():checkblob(PLOAD/k,v['new'])
 mem();assert shutil.disk_usage('/tmp').free>=120*1024*1024
 shutil.copytree(A,B,symlinks=True)
 for k,v in DELTA.items():shutil.copy2(PLOAD/k,B/k)
 srcgate()
 write(rec('stage'),{'terminal':'FLOORPOINT_GHOST_PRECISION_1317_V2_STAGE_EXACT_ONLY','base':BASE,'source':CANDIDATE,'delta':DELTA,'ordinaryAppPanelUnchanged':True,'sourceExact':True,'adoption':False})
def stagegate():
 srcgate();r=json.loads(rec('stage').read_bytes());assert r['terminal']=='FLOORPOINT_GHOST_PRECISION_1317_V2_STAGE_EXACT_ONLY' and r['source']==CANDIDATE and r['sourceExact']
def prior(n):
 r=json.loads(rec(n).read_bytes());assert r['terminal']==n.upper()+'_PASS_ONLY' and r['source']==CANDIDATE and r['sourceExact']and r['actualExit']==0 and r['logSHA']==sha(log(n))
 return r
def counts(raw,expected):
 return all(re.search(rf'{k}\s+{v} passed \({v}\)',raw)for k,v in zip(['Test Files','Tests'],expected))
def run(n):
 stagegate();want=None
 if n=='target':cmd=['./node_modules/.bin/vitest','run','--maxWorkers=1','--exclude','evidence/**',*TARGET];want=[13,165]
 elif n in ('app-tsc','node-tsc'):
  prior('target');cmd=['./node_modules/.bin/tsc','--noEmit','-p','tsconfig.app.json'if n=='app-tsc'else'tsconfig.node.json']
 elif n=='full':
  for k in ['target','app-tsc','node-tsc']:prior(k)
  cmd=['npm','test','--','--maxWorkers=1'];want=[502,5059]
 else:raise ValueError(n)
 fresh(log(n));fresh(rec(n));cmd=['taskset','-c',cpu(),*cmd];m=mem()
 with log(n).open('xb')as f:r=subprocess.run(cmd,cwd=B,env=env(),stdout=f,stderr=subprocess.STDOUT)
 ok=r.returncode==0;extra={}
 try:stagegate();extra['sourceExact']=True
 except Exception as e:ok=False;extra.update(sourceExact=False,sourceError=str(e))
 raw=log(n).read_text()
 if want:good=counts(raw,want);ok=ok and good;extra.update(expectedCounts=want,exactCounts=good)
 if n=='full':docs='Documentation links: 610 indexes checked, 0 broken.' in raw;ok=ok and docs;extra['docsNoBroken']=docs
 write(rec(n),{'terminal':n.upper()+'_PASS_ONLY'if ok else'HOLD','source':CANDIDATE,'actualExit':r.returncode,'argv':cmd,'logSHA':sha(log(n)),'MemAvailableKiB':m,**extra,'browserActual':False,'publicActivation':False,'adoption':False})
 if not ok:raise SystemExit(r.returncode or 2)
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('mode',choices=['base','stage','verify','target','app-tsc','node-tsc','full']);p.add_argument('--payload');a=p.parse_args()
 if a.mode=='base':basegate();print('FLOORPOINT_GHOST_PRECISION_1317_V2_EXACT_ADOPTED_1316_BASE')
 elif a.mode=='stage':assert a.payload;stage(a.payload)
 elif a.mode=='verify':stagegate();print('FLOORPOINT_GHOST_PRECISION_1317_V2_EXACT_STAGE')
 else:run(a.mode)
