"""Private combined dirty-floorpoint + IDB1315 native raw4 exact adopted1314 V3 readback. Root grant only."""
from pathlib import Path as P
import argparse,hashlib,json,os,re,subprocess,time,shutil
D=P(__file__).resolve().parent;PIN=json.loads((D/'qualification-pins.json').read_text())
BASE=P('/tmp/offline-cg-source-opening-pair-private-1314-v3-native-raw4')
STAGE=P('/tmp/offline-cg-source-combined-dirty-idb-1315-native-raw4')
CLEAN=P('/tmp/combined-dirty-idb-1315-private')
FULL=P('/tmp/combined-dirty-idb-1315-full.json')
PREFIX='/tmp/combined-dirty-idb-1315'
H=lambda b:hashlib.sha256(b).hexdigest();ALG='sorted-src-path-NUL-size-NUL-sha256-LF-v1'
CHUNK=1024*1024
# Streaming exact data gates; single-process ephemeral memo only for identical inode+stat.
# Every logical path still revalidates link/regular topology and pinned path roster.
_hash_memo={};_hash_seen={};_walk_seen={}
def statkey(s):return (s.st_dev,s.st_ino,s.st_size,s.st_mtime_ns,s.st_ctime_ns)
def sha(p):
 before=p.stat();key=statkey(before)
 if p in _hash_seen:assert _hash_seen[p]==key
 _hash_seen[p]=key
 if key in _hash_memo:
  assert statkey(p.stat())==key
  return _hash_memo[key]
 with p.open('rb')as f:
  assert statkey(os.fstat(f.fileno()))==key
  h=hashlib.sha256();n=0
  while z:=f.read(CHUNK):h.update(z);n+=len(z)
  assert n==before.st_size and statkey(os.fstat(f.fileno()))==key
 assert statkey(p.stat())==key
 value=h.hexdigest();_hash_memo[key]=value;return value
def byte_exact(a,b):
 ka,kb=statkey(a.stat()),statkey(b.stat())
 if ka[2]!=kb[2]:return False
 with a.open('rb')as f,b.open('rb')as g:
  assert statkey(os.fstat(f.fileno()))==ka and statkey(os.fstat(g.fileno()))==kb
  n=0
  while True:
   x,y=f.read(CHUNK),g.read(CHUNK)
   if x!=y:return False
   if not x:break
   n+=len(x)
  assert n==ka[2] and statkey(os.fstat(f.fileno()))==ka and statkey(os.fstat(g.fileno()))==kb
 assert statkey(a.stat())==ka and statkey(b.stat())==kb
 return True
def stream_counts(f,needles,chunk=CHUNK):
 # Equivalent to bytes.count per needle, including crossing chunk boundaries.
 counts={k:0 for k in needles};tails={k:b''for k in needles}
 while block:=f.read(chunk):
  for k in needles:
   buf=tails[k]+block;pos=0
   while True:
    i=buf.find(k,pos)
    if i<0:break
    counts[k]+=1;pos=i+len(k)
   tails[k]=buf[max(pos,len(buf)-len(k)+1):]
 return counts
def walk_snapshot(root):
 rows=[]
 for p in [root,*root.rglob('*')]:
  s=p.lstat();kind='link'if p.is_symlink()else'file'if p.is_file()else'dir'if p.is_dir()else'other'
  rows.append((str(p),kind,os.readlink(p)if kind=='link'else None,statkey(s)))
 return tuple(sorted(rows))
def mark_walk(root):
 snap=walk_snapshot(root)
 if root in _walk_seen:assert _walk_seen[root]==snap
 _walk_seen[root]=snap
def verify_snapshot():
 # During the bounded wait, fail closed if any preflight path/inode/stat/link or directory roster changes.
 assert all(statkey(p.stat())==k for p,k in _hash_seen.items())
 assert all(walk_snapshot(r)==v for r,v in _walk_seen.items())
 print('PRECHECK_PATH_INODE_STAT_TOPOLOGY_STILL_EXACT',flush=True)
def marker_counts(path,needles):
 key=statkey(path.stat())
 with path.open('rb')as f:
  assert statkey(os.fstat(f.fileno()))==key
  r=stream_counts(f,needles)
  assert statkey(os.fstat(f.fileno()))==key
 assert statkey(path.stat())==key;return r
def available():
 return int(re.search(r'^MemAvailable:\s+(\d+) kB$',P('/proc/meminfo').read_text(),re.M).group(1))
def wait_mem(limit=90):
 deadline=time.monotonic()+limit
 while True:
  m=available()
  if m>=4194304:
   print('RESOURCE_GATE_EXACT_KIB',m,flush=True);return
  if time.monotonic()>=deadline:
   print('RESOURCE_HOLD_BEFORE_EXECUTION_KIB',m,flush=True);raise SystemExit(75)
  time.sleep(min(1,max(0,deadline-time.monotonic())))

OLD={'files':PIN['sourceBefore'][0],'sha256':PIN['sourceBefore'][1],'algorithm':ALG}
NEW={'files':PIN['sourceAfter'][0],'sha256':PIN['sourceAfter'][1],'algorithm':ALG}
ARMS=PIN['prior1314Raw4'];FS=['manifest.json','supervisor.json','worker/receipt.json','worker/offline-diagnostic.glb']
def old(m):return P('/tmp/offline-cg-result-pack-opening-pair-private-1314-v3-'+m)
def out(m):return P('/tmp/offline-cg-result-pack-combined-dirty-idb-1315-'+m)
def fresh(p):assert not os.path.lexists(p),str(p)
def inv(r,k):
 mark_walk(r/k)
 d={}
 for p in (r/k).rglob('*'):
  assert not p.is_symlink()
  if p.is_file():d[str(p.relative_to(r))]=[p.stat().st_size,sha(p)]
 return d
def fp(d):return H(''.join(f'{k}\0{n}\0{h}\n'for k,(n,h)in sorted(d.items())).encode())
# Asset-only exact discovered link roster. Never use this function for src/scripts/dist.
ASSET_TARGET=P('/workspace/scratch/ccdb7c42ce26/floorplan-recovered-repo')
ASSET_BASE=P('/tmp/opening-pair-private-ui-1314-v3-private/assets')
ASSET_DIRS=['assets/blender','assets/catalog','assets/pilots','assets/reference-previews','assets/samples','assets/samples/fictional-projects']
def assetinv(r):
 root=r/'assets';mark_walk(root)
 if r==CLEAN:assert root.is_dir() and not root.is_symlink() and root.resolve(strict=True)==root
 else:
  target=ASSET_BASE if r==BASE else CLEAN/'assets'
  assert root.is_symlink() and os.readlink(root)==str(target) and root.resolve(strict=True)==target
 d={};links={};regular={};dirs=[]
 for f in root.rglob('*'):
  k=f.relative_to(r).as_posix()
  if f.is_symlink():
   target=ASSET_TARGET/k
   assert os.readlink(f)==str(target) and f.resolve(strict=True)==target and target.is_file() and not target.is_symlink() and target.resolve(strict=True)==target
   z={'size':target.stat().st_size,'sha256':sha(target)}
   links[k]={'target':str(target),**z};d[k]=[z['size'],z['sha256']]
  elif f.is_file():
   z={'size':f.stat().st_size,'sha256':sha(f)};regular[k]=z;d[k]=[z['size'],z['sha256']]
  elif f.is_dir():dirs.append(k)
  else:raise AssertionError(('unsupported asset entry',k))
 canonical=lambda v:H(json.dumps(v,sort_keys=True,separators=(',',':')).encode())
 assert sorted(dirs)==ASSET_DIRS and len(links)==289 and len(regular)==12 and len(d)==301
 assert canonical(links)=='a62e3d073ec64a8ab3470b15697c640eaa90fa0854f38e0af99a2c0ec081c9cb'
 assert canonical(regular)=='462b1ea63bdd90764af1bf16bd2ad81465ea96fa17a32a831ad00dd9e7ec98e9'
 assert [len(d),fp(d)]==PIN['assetInventory'];return d
def expected(m):
 q=old(m);assert {f:sha(q/f)for f in FS}==ARMS[m]
 l=q/'worker/offline-diagnostic.glb';r=q/'worker/receipt.json';z=PIN['prior1314RawAliases'][m];target=P(z['literalTarget'])
 assert l.is_symlink() and os.readlink(l)==str(target) and l.resolve(strict=True)==target and target.is_file() and not target.is_symlink() and target.resolve(strict=True)==target
 assert target.stat().st_size==z['bytes'] and sha(target)==z['sha256']==ARMS[m]['worker/offline-diagnostic.glb'] and not r.is_symlink()

 x=json.loads((q/FS[0]).read_bytes());r=json.loads((q/FS[1]).read_bytes())
 assert x['sourceInventory']==OLD and x['toolPins']['baseViteConfigSha256']==PIN['oldConfigSHA'] and r['sourceAfter']==OLD and r['preflight']['sourceInventory']==OLD and r['terminal']=='OFFLINE_CG_DIAGNOSTIC_PASS_ONLY'
 return q/FS[2]
def phase(n):
 p=P(PREFIX+'-'+n+'.json');l=P(PREFIX+'-'+n+'.log');r=json.loads(p.read_bytes())
 assert r['terminal']==n.upper()+'_PASS_ONLY' and r['source']==PIN['sourceAfter'] and r['returncode']==0 and r['sourceExact'] and r['logSHA']==sha(l) and not r['browserActual'] and not r.get('adoption',False)
 return r
def actual_gates():
 for n,h in PIN['actualCurrentGatePins'].items():assert sha(P(PREFIX+'-'+n+'.json'))==h
 r=json.loads(P(PREFIX+'-stage.json').read_bytes())
 assert r['terminal']=='COMBINED_DIRTY_IDB_1315_PRIVATE_STAGE_EXACT_ONLY' and r['source']==PIN['sourceAfter'] and r['base']==PIN['sourceBefore'] and r['pathsDisjoint'] and r['sourceDetached'] and r['assets301Exact'] and r['configUnchanged'] and r['scripts57NoActualWorker']
 t=phase('target');assert t['expectedCounts']==[11,145] and t['exactCounts']
 for n in ['app-tsc','node-tsc']:phase(n)
 f=phase('full');assert f['expectedCounts']==[500,5039] and f['exactCounts']
 assert 'Documentation links: 610 indexes checked, 0 broken.' in P(PREFIX+'-full.log').read_text()
 assert re.search(r'Test Files\\s+500 passed \\(500\\)',P(PREFIX+'-full.log').read_text()) and re.search(r'Tests\\s+5039 passed \\(5039\\)',P(PREFIX+'-full.log').read_text())
 modes=['idb-off','combined-off','floor-a0','floor-b','floor-a1']
 v=json.loads(P(PREFIX+'-static-build-gates.json').read_bytes())
 assert v['terminal']=='COMBINED_DIRTY_IDB_1315_STATIC_BUILD_GATES_PASS_ONLY' and v['source']==PIN['sourceAfter'] and v['priorAdoptedOffSource']==PIN['sourceBefore'] and not v['publicActivation'] and not v['browserActual'] and not v['nativeRaw4Admission'] and set(v['gates'])==set(modes)
 ds={};rs={}
 for n in modes:
  p=P(PREFIX+'-build-'+n+'.json');r=json.loads(p.read_bytes());rs[n]=r
  assert sha(p)==v['receipts'][n] and r['terminal']=='BUILD-'+n.upper()+'_PASS_ONLY' and r['combinedSource']==PIN['sourceAfter'] and r['sourceExact'] and r['returncode']==0 and r['logSHA']==sha(P(PREFIX+'-build-'+n+'.log')) and r['gates']==v['gates'][n] and all(r['gates'].values())
  assert r['source']==(v['idbSource'] if n in ['idb-off','floor-a0','floor-a1'] else PIN['sourceAfter'])
  d=P(PREFIX+'-dist-'+n);ds[n]=d;assert inv(d,'')==r['artifacts'] and len(r['artifacts'])==8
 def cross(a,b,skip=set()):
  x,y=rs[a]['artifacts'],rs[b]['artifacts'];assert set(x)==set(y) and all(x[k]==y[k] and byte_exact(ds[a]/k,ds[b]/k)for k in x if k not in skip)
 cross('idb-off','combined-off');cross('floor-a0','floor-a1');cross('floor-a0','floor-b',{'index.html'});cross('idb-off','floor-a0',{'index.html'})
 op=P('/tmp/opening-pair-private-ui-1314-v3-build-off.json');o=json.loads(op.read_bytes());sha(op);od=P('/tmp/opening-pair-private-ui-1314-v3-dist-off')
 assert o['source']==PIN['sourceBefore'] and o['all8ByteExact'] and inv(od,'')==o['artifacts']
 assert set(o['artifacts'])==set(rs['idb-off']['artifacts']) and all(o['artifacts'][k]==rs['idb-off']['artifacts'][k] and byte_exact(od/k,ds['idb-off']/k)for k in o['artifacts'] if k!='index.html')
 assert o['artifacts']['index.html']!=rs['idb-off']['artifacts']['index.html'] and rs['floor-a0']['artifacts']['index.html']!=rs['floor-b']['artifacts']['index.html']
 floor=['図面で配置（試行）','data-floor-point-ghost','data-floor-point-rotation','配置候補を90度回転、現在','90°回転'];dirty='座標未確認 · 座標確認を押す';other=['opening-pair-private-download','walkthrough-input-package-v4','CG資料・読み込み不可'];normal=['GLB 3Dモデル','ZIP一括']
 for n,d in ds.items():
  needles=[x.encode()for x in [*floor,dirty,*other,*normal]];mm=marker_counts(d/'index.html',needles);assert {k.decode():val for k,val in mm.items()}==rs[n]['markers']
  assert all(mm[k.encode()]==0 for k in other) and all(mm[k.encode()]>0 for k in normal) and all((mm[k.encode()]>0)==n.startswith('floor-')for k in floor) and mm[dirty.encode()]==int(n=='floor-b')
def pre():
 actual_gates()
 scriptsA,scriptsC=inv(BASE,'scripts'),inv(CLEAN,'scripts');assert len(scriptsA)==PIN['priorScriptFiles']and len(scriptsC)==PIN['cleanScriptFiles']
 assert {k:{'prior':scriptsA.get(k),'clean':scriptsC.get(k)}for k in set(scriptsA)|set(scriptsC)if scriptsA.get(k)!=scriptsC.get(k)}==PIN['cleanScriptsVsPrior']
 assert not any(k.endswith('.actual.test.ts')for k in scriptsC)
 a,b,c=inv(BASE,'src'),inv(STAGE,'src'),inv(CLEAN,'src');assert b==c
 assert assetinv(BASE)==assetinv(CLEAN)==assetinv(STAGE)
 assert [len(a),fp(a)]==PIN['sourceBefore']and [len(b),fp(b)]==PIN['sourceAfter']
 delta={k:{'old':a.get(k),'new':b.get(k)}for k in set(a)|set(b)if a.get(k)!=b.get(k)};assert delta==PIN['allowedSourceDelta']
 assert all(a[k]==b[k]==v for k,v in PIN['criticalSourceExact'].items())
 assert sha(BASE/'vite.config.ts')==PIN['oldConfigSHA']and sha(STAGE/'vite.config.ts')==PIN['newConfigSHA']
 assert sha(BASE/'scripts/offline-cg/contract.mjs')==PIN['privateContractOldSHA']and sha(STAGE/'scripts/offline-cg/contract.mjs')==PIN['privateContractNewSHA']
 d,e=scriptsA,inv(STAGE,'scripts');assert set(d)==set(e)and {k for k in d if d[k]!=e[k]}=={'scripts/offline-cg/contract.mjs'}
 for m in ARMS:expected(m)
 # No cross-preflight/worker hash cache: all post-worker checks read actual files freshly.
 _hash_memo.clear()
 print('COMBINED_DIRTY_IDB_1315_RAW4_PRECHECK_EXACT_ALL_CURRENT_GATES_AND_KNOWN_ASSETS',flush=True)
def run(m):
 o=out(m);fresh(o);v=json.loads((old(m)/'manifest.json').read_bytes());v['sourceRoot']=str(STAGE);v['sourceInventory']=NEW;v['outputDir']=str(o);v['toolPins']['baseViteConfigSha256']=PIN['newConfigSHA']
 if m!='historical':
  h=out('historical')/'worker/receipt.json';assert byte_exact(h,old('historical')/FS[2]) and v['controls']['serialHistoricalReceipt']['sha256']==ARMS['historical']['worker/receipt.json'];v['controls']['serialHistoricalReceipt']['path']=str(h)
 p=P('/tmp/offline-cg-pack-combined-dirty-idb-1315-'+m);mp=P(str(p)+'.manifest.json');lp=P(str(p)+'.log');vp=P(str(p)+'.verify.json')
 for q in (mp,lp,vp):fresh(q)
 env=dict(os.environ)
 for k in ('VITE_WALKTHROUGH_PACKAGE_V4_PRIVATE','VITE_FLOOR_POINT_PLACEMENT_PILOT','VITE_FICTIONAL_PROJECT_CATALOG_CANDIDATE','VITE_OPENING_LOCATION_PAIRED_DRAWING_V2_PRIVATE'):env.pop(k,None)
 env.pop('NODE_OPTIONS',None)
 cmd=['node','scripts/offline-cg/make-manifest.mjs',v['admissionId'],v['sourceRoot'],v['native']['path'],v['outputDir'],*[k+'='+x['path']for k,x in v['controls'].items()]]
 # Wait after all strict source checks, before producer/manifest. Keep the original resource threshold.
 wait_mem(90)
 verify_snapshot();assert available()>=4194304,'resource HOLD after immutable snapshot recheck'
 raw=subprocess.check_output(cmd,cwd=STAGE,env=env);assert json.loads(raw)==v and raw==(json.dumps(v,ensure_ascii=False,indent=2)+'\n').encode()
 # V3: generator has exited; let transient RSS recover at the same exact threshold.
 wait_mem(90);verify_snapshot();assert available()>=4194304,'resource HOLD immediately before worker launch';mp.write_bytes(raw)
 with lp.open('xb')as log:subprocess.run(['node','scripts/offline-cg/supervisor.mjs','--manifest',str(mp),'--sha256',H(raw)],cwd=STAGE,env=env,stdout=log,stderr=subprocess.STDOUT,check=True)
 assert (o/FS[0]).read_bytes()==raw and byte_exact(o/FS[2],expected(m))and byte_exact(o/FS[3],old(m)/FS[3])
 a=json.loads((old(m)/FS[1]).read_bytes());b=json.loads((o/FS[1]).read_bytes())
 assert b['preflight']=={**a['preflight'],'sourceInventory':NEW}and b['sourceAfter']==NEW and b['verified']==a['verified']and b['workerExit']==a['workerExit']and b['workerReceiptSha']==ARMS[m][FS[2]]and b['manifestSha']==H(raw)
 seq=0;terminal=0
 with (o/'worker/trace.jsonl').open('rb')as f:
  for line in f:
   x=json.loads(line);seq+=1;assert x['seq']==seq;terminal+=x['stage']=='terminal'
 assert terminal==1
 r={'terminal':'COMBINED_DIRTY_IDB_1315_RAW4_BYTE_EXACT_ONLY','mode':m,'rawSHA':ARMS[m][FS[3]],'workerReceiptSHA':ARMS[m][FS[2]],'sourceInventory':NEW,'rendererAdmission':False,'videoAdmission':False,'packageAdmission':False,'normalZipAdmission':False}
 vp.write_text(json.dumps(r,indent=2)+'\n');print(json.dumps(r),flush=True)
def prepare():
 actual_gates();fresh(STAGE)
 assert available()>=4194304,'resource HOLD before stage copy'
 assert [len(z:=inv(BASE,'src')),fp(z)]==PIN['sourceBefore'] and [len(z:=inv(CLEAN,'src')),fp(z)]==PIN['sourceAfter']
 assert sha(BASE/'scripts/offline-cg/contract.mjs')==PIN['privateContractOldSHA'] and sha(D/'contract.mjs')==PIN['privateContractNewSHA']
 assert assetinv(BASE)==assetinv(CLEAN)
 assert shutil.disk_usage('/tmp').free>=120*1024*1024
 STAGE.mkdir()
 for x in BASE.iterdir():
  dest=STAGE/x.name
  if x.name=='src':shutil.copytree(CLEAN/'src',dest,symlinks=False)
  elif x.name=='scripts':shutil.copytree(x,dest,symlinks=False)
  elif x.name=='assets':dest.symlink_to(CLEAN/'assets',target_is_directory=True)
  elif x.is_symlink():dest.symlink_to(x.readlink(),target_is_directory=True)
  else:assert x.is_file();shutil.copy2(x,dest)
 shutil.copy2(D/'contract.mjs',STAGE/'scripts/offline-cg/contract.mjs')
 _hash_seen.clear();_hash_memo.clear();_walk_seen.clear();pre()
 print('COMBINED_DIRTY_IDB_1315_PRIVATE_RAW_STAGE_EXACT_ONLY',flush=True)
def purecheck():
 p=P('/tmp/offline-cg-combined-dirty-idb-1315-pure.log');text=p.read_text();sha(p)
 expected=[]
 for f in ['contract.unit.mjs','repin-transition.unit.mjs']:
  expected.extend(re.findall(r"^test\\('([^']+)'",(STAGE/'scripts/offline-cg'/f).read_text(),re.M))
 actual=re.findall(r'^✔ (.*?) \\([0-9.]+ms\\)$',text,re.M)
 assert len(expected)==len(actual)==27 and expected==actual and len(set(actual))==27
 for k,v in {'tests':27,'suites':0,'pass':27,'fail':0,'cancelled':0,'skipped':0,'todo':0}.items():assert re.findall(rf'^ℹ {k} (\\d+)$',text,re.M)==[str(v)]
 assert len(text.splitlines())==35 and not any(l.startswith(('✖','✗'))for l in text.splitlines())
def pure():
 pre()
 p=P('/tmp/offline-cg-combined-dirty-idb-1315-pure.log');fresh(p)
 wait_mem(90);verify_snapshot();assert available()>=4194304
 env=dict(os.environ)
 for k in ('VITE_WALKTHROUGH_PACKAGE_V4_PRIVATE','VITE_FLOOR_POINT_PLACEMENT_PILOT','VITE_FICTIONAL_PROJECT_CATALOG_CANDIDATE','VITE_OPENING_LOCATION_PAIRED_DRAWING_V2_PRIVATE','NODE_OPTIONS'):env.pop(k,None)
 with p.open('xb')as f:subprocess.run(['node','--test','--test-reporter=spec','scripts/offline-cg/contract.unit.mjs','scripts/offline-cg/repin-transition.unit.mjs'],cwd=STAGE,env=env,stdout=f,stderr=subprocess.STDOUT,check=True)
 purecheck();print('COMBINED_DIRTY_IDB_1315_PURE_27_EXACT_PASS_ONLY',flush=True)
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('mode',choices=['prepare','pre','pure',*ARMS]);a=p.parse_args()
 if a.mode=='prepare':prepare()
 elif a.mode=='pure':pure()
 else:
  pre()
  if a.mode!='pre':purecheck();run(a.mode)
