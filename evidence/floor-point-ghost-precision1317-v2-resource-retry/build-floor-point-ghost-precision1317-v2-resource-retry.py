"""Root-only static builds for exactly ghost1317; no browser, no native admission."""
from pathlib import Path as P
import argparse,hashlib,json,os,re,subprocess,shutil,stat,importlib.util
A=P('/tmp/a3-worker-raster-imagebitmap-1316-b')
B=P('/tmp/floor-point-ghost-precision1317-v2-private')
PREFIX=P('/tmp/floor-point-ghost-precision1317-v2-resource-retry')
ADOPTED=P('/tmp/a3-worker-raster-imagebitmap-1316-dist-b-off')
BASE=[1317,'08bd8f958902991d05aa199acd2b6a159af6041df92fd82e0a895096a7d5c7b5']
CANDIDATE=[1317,'c70aba0eb49005fb1e50b2869d450c227c74355ac690c5c11bd5f24326faa6ce']
DELTA=json.loads("{\"src/components/FloorPointPlacementPilotControls.tsx\":{\"old\":{\"bytes\":6633,\"sha256\":\"181e889fd0444933aa2dacb53f7aa153e29b244f7b006d9282fbd233b6906d7a\",\"git\":\"6294c99d0d3b2a78c98862c79adc70db9752d8ed\",\"mode\":\"100644\"},\"new\":{\"bytes\":8730,\"sha256\":\"41a7a9efc7ce2f56c5cb4a3b388bc2c70097cdb64f58f424e97ea7316055a371\",\"git\":\"d649bc902af3172ca9b137d5079f5987c5f0051d\",\"mode\":\"100644\"}},\"src/AppFloorPointPilot.test.tsx\":{\"old\":{\"bytes\":8468,\"sha256\":\"073c074605aa964e4763908df8b531c36e3a5829c6fcbb1f22fb9c5757e75d32\",\"git\":\"b479fd9a96cfabd071233fc9218a82c5291f308d\",\"mode\":\"100644\"},\"new\":{\"bytes\":15557,\"sha256\":\"935ae45f4e507090155629675c8e91356a267ddff727993a83254ca172f9304b\",\"git\":\"b17a730d54436c69abacf391dbf136b017ff248c\",\"mode\":\"100644\"}}}")
MODES=['off','floor-a0','floor-b','floor-a1']
FLAGS=['VITE_FLOOR_POINT_PLACEMENT_PILOT','VITE_FICTIONAL_PROJECT_CATALOG_CANDIDATE','VITE_WALKTHROUGH_PACKAGE_V4_PRIVATE','VITE_OPENING_LOCATION_PAIRED_DRAWING_V2_PRIVATE','VITE_GENERIC_OPENING_DETAIL_REFERENCE_V1_PRIVATE']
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
def inv(root,sub=''):
 d={}
 for f in (root/sub).rglob('*'):
  assert not f.is_symlink()
  if f.is_file():d[f.relative_to(root).as_posix()]=[f.stat().st_size,sha(f)]
 return d
def fp(d):return H(''.join(f'{k}\0{n}\0{h}\n'for k,(n,h)in sorted(d.items())).encode())
def assets(root):
 d={}
 for f in (root/'assets').rglob('*'):
  k=f.relative_to(root).as_posix()
  if f.is_symlink():
   assert f.is_file();d[k]=['link',os.readlink(f),f.stat().st_size,sha(f)]
  elif f.is_file():d[k]=['file',f.stat().st_size,sha(f)]
  else:assert f.is_dir();d[k]=['dir']
 return d
ROOT=P('/tmp/run-floor-point-ghost-precision1317-v2-resource-retry.py')
assert sha(ROOT)=='627bd63e1dafecb87abbb25253bb6b98a40399f3123e11d1194b409190b47666'
spec=importlib.util.spec_from_file_location('ghost1317stage',ROOT);m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)
def srcgate():
 m.stagegate()
 for n in ['target','app-tsc','node-tsc']:m.prior(n)
 assert m.prior('target')['expectedCounts']==[13,165] and m.prior('target')['exactCounts']
 p=P('/tmp/a3-worker-raster-imagebitmap-1316-b-off-build.json');assert sha(p)=='4b3e5c7ae7a3a7d145ecfaac91c7a3758525f1a1a2b26d12568a1c5ebf7d7423'
 r=json.loads(p.read_bytes());assert r['source']==BASE and r['actualExit']==0 and r['sourceExact'] and len(r['artifacts'])==8 and r['artifacts']==inv(ADOPTED)
 return r['artifacts']
def out(n):return P(str(PREFIX)+'-dist-'+n)
def rec(n):return P(str(PREFIX)+'-build-'+n+'.json')
def log(n):return P(str(PREFIX)+'-build-'+n+'.log')
def write(p,v):
 with p.open('x')as f:json.dump(v,f,ensure_ascii=False,indent=2);f.write('\n')
def fresh(p):assert not os.path.lexists(p),str(p)
def cpu():return re.search(r'^Cpus_allowed_list:\s*(\d+)',P('/proc/self/status').read_text(),re.M).group(1)
def mem():
 m=int(re.search(r'^MemAvailable:\s+(\d+) kB$',P('/proc/meminfo').read_text(),re.M).group(1));print('MEM_GATE_AVAILABLE_KIB',m,flush=True);assert m>=4194304,'HOLD_BEFORE_EXECUTION';return m
FLOOR=['図面で配置（試行）','data-floor-point-ghost','data-floor-point-rotation','配置候補を90度回転、現在','90°回転','座標未確認 · 座標確認を押す']
NEW=['data-floor-point-commit-state','候補点をクリック・タップ','点を選択済み・未配置']
OLD=['閉形状の位置候補']
OTHER=['opening-pair-private-download','walkthrough-input-package-v4','CG資料・読み込み不可','generic-opening-detail-private-download']
ORDINARY=['GLB 3Dモデル','ZIP一括']
def markers(r):
 b=(r/'index.html').read_bytes();return {k:b.count(k.encode())for k in [*FLOOR,*NEW,*OLD,*OTHER,*ORDINARY]}
def modeSource(n):return BASE if n in ('floor-a0','floor-a1')else CANDIDATE
def cross(a,b,exclude=set()):
 x,y=inv(a),inv(b);return len(x)==len(y)==8 and set(x)==set(y) and all(x[k]==y[k] and exact(a/k,b/k)for k in x if k not in exclude)
def prior(n):
 r=json.loads(rec(n).read_bytes());assert r['terminal']=='GHOST_PRECISION_1317_V2_RESOURCE_RETRY_'+n.upper()+'_PASS_ONLY' and r['source']==modeSource(n) and r['actualExit']==0 and r['sourceExact']and r['logSHA']==sha(log(n))and r['artifacts']==inv(out(n))and all(r['gates'].values())
 return r
def checks(n,adopted):
 d=inv(out(n));mm=markers(out(n));g={'fileCount8':len(d)==8,'otherPilotsAbsent':all(mm[k]==0 for k in OTHER),'ordinaryLabelsPresent':all(mm[k]>0 for k in ORDINARY)}
 if n=='off':
  g.update(all8DirectExactAdopted=cross(ADOPTED,out(n)),allMarkersAbsent=all(mm[k]==0 for k in [*FLOOR,*NEW,*OLD]))
 else:
  prior('off');g.update(nonIndex7ExactAdopted=cross(ADOPTED,out(n),{'index.html'}),floorIndexChanged=d['index.html']!=adopted['index.html'],floorAllExistingMarkers=all(mm[k]>0 for k in FLOOR))
  if n=='floor-a0':g.update(newAbsent=all(mm[k]==0 for k in NEW),oldStatusPresent=mm[OLD[0]]==1)
  elif n=='floor-b':
   a=prior('floor-a0');g.update(nonIndex7ExactA0=cross(out('floor-a0'),out(n),{'index.html'}),indexChangedFromA0=d['index.html']!=a['artifacts']['index.html'],newMarkersExactlyOnce=all(mm[k]==1 for k in NEW),oldStatusAbsent=mm[OLD[0]]==0)
  else:
   prior('floor-a0');prior('floor-b');g.update(all8DirectExactA0=cross(out('floor-a0'),out(n)),newAbsent=all(mm[k]==0 for k in NEW),oldStatusPresent=mm[OLD[0]]==1)
 return g,d,mm
def build(n):
 a=srcgate()
 if n!='off':prior('off')
 if n in ('floor-b','floor-a1'):prior('floor-a0')
 if n=='floor-a1':prior('floor-b')
 for p in (out(n),rec(n),log(n)):fresh(p)
 assert shutil.disk_usage('/tmp').free>=120*1024*1024
 root=A if n in ['floor-a0','floor-a1']else B
 env=dict(os.environ);enabled=n.startswith('floor-')
 for f in FLAGS:env.pop(f,None)
 if enabled:env[FLAGS[0]]='1'
 env.pop('NODE_OPTIONS',None);cmd=['taskset','-c',cpu(),'./node_modules/.bin/vite','build','--outDir',str(out(n))]
 m=mem()
 with log(n).open('xb')as f:r=subprocess.run(cmd,cwd=root,env=env,stdout=f,stderr=subprocess.STDOUT)
 ok=r.returncode==0;extra={}
 try:srcgate();extra['sourceExact']=True
 except Exception as e:ok=False;extra.update(sourceExact=False,sourceError=str(e))
 try:g,d,mm=checks(n,a);ok=ok and all(g.values());extra.update(gates=g,artifacts=d,markers=mm)
 except Exception as e:ok=False;extra.update(checkError=str(e))
 write(rec(n),{'terminal':'GHOST_PRECISION_1317_V2_RESOURCE_RETRY_'+n.upper()+'_PASS_ONLY'if ok else'HOLD','source':modeSource(n),'candidate':CANDIDATE,'argv':cmd,'root':str(root),'actualExit':r.returncode,'logSHA':sha(log(n)),'MemAvailableKiB':m,'flags':{k:enabled and k==FLAGS[0] for k in FLAGS},**extra,'browserActual':False,'publicActivation':False,'nativeAdmission':False,'adoption':False})
 if not ok:raise SystemExit(r.returncode or 2)
def final():
 a=srcgate();rs={n:prior(n)for n in MODES};g={n:checks(n,a)[0]for n in MODES};assert all(all(v.values())for v in g.values());p=P(str(PREFIX)+'-static-build-gates.json');fresh(p);write(p,{'terminal':'GHOST_PRECISION_1317_V2_RESOURCE_RETRY_OFF_AND_FLOOR_ABA_STATIC_BUILD_GATES_PASS_ONLY','source':CANDIDATE,'base':BASE,'receipts':{n:sha(rec(n))for n in MODES},'gates':g,'browserActual':False,'publicActivation':False,'nativeAdmission':False,'adoption':False})
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('mode',choices=['pre',*MODES,'final']);n=p.parse_args().mode
 if n=='pre':srcgate();print('GHOST_PRECISION_1317_V2_RESOURCE_RETRY_EXACT_PRECHECK_SOURCE_TARGET_TSC_ADOPTED_OFF_ONLY')
 elif n=='final':final()
 else:build(n)
