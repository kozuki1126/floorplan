"""Private validation ImageBitmap candidate1316 native raw4 exact adopted1315 readback. Root grant only."""
from pathlib import Path as P
import argparse,hashlib,json,os,re,subprocess,time,shutil
D=P(__file__).resolve().parent;PIN=json.loads((D/'qualification-pins.json').read_text())
BASE=P('/tmp/offline-cg-source-combined-dirty-idb-1315-native-raw4')
STAGE=P('/tmp/offline-cg-source-validation-imagebitmap-1316-native-raw4')
CLEAN=P('/tmp/asset-validation-imagebitmap-1315-b')
FULL=P('/tmp/asset-validation-imagebitmap-1315-b-full.json')
PREFIX='/tmp/asset-validation-imagebitmap-1315-b'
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
ARMS=PIN['prior1315Raw4'];FS=['manifest.json','supervisor.json','worker/receipt.json','worker/offline-diagnostic.glb']
def old(m):return P('/tmp/offline-cg-result-pack-combined-dirty-idb-1315-'+m)
def out(m):return P('/tmp/offline-cg-result-pack-validation-imagebitmap-1316-'+m)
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
ASSET_BASE=P('/tmp/combined-dirty-idb-1315-private/assets')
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
 l=q/'worker/offline-diagnostic.glb';r=q/'worker/receipt.json';z=PIN['prior1315RawAliases'][m];target=P(z['literalTarget'])
 assert l.is_symlink() and os.readlink(l)==str(target) and l.resolve(strict=True)==target and target.is_file() and not target.is_symlink() and target.resolve(strict=True)==target
 assert target.stat().st_size==z['bytes'] and sha(target)==z['sha256']==ARMS[m]['worker/offline-diagnostic.glb'] and not r.is_symlink()

 x=json.loads((q/FS[0]).read_bytes());r=json.loads((q/FS[1]).read_bytes())
 assert x['sourceInventory']==OLD and x['toolPins']['baseViteConfigSha256']==PIN['oldConfigSHA'] and r['sourceAfter']==OLD and r['preflight']['sourceInventory']==OLD and r['terminal']=='OFFLINE_CG_DIAGNOSTIC_PASS_ONLY'
 return q/FS[2]
def actual_gates():
 # Root passes independent terminal full and OFF receipt hashes explicitly. No claim or run on pending logs.
 assert re.fullmatch(r'[0-9a-f]{64}',FULL_EXPECTED_SHA) and re.fullmatch(r'[0-9a-f]{64}',OFF_EXPECTED_SHA)
 for path,h in PIN['actualTargetGatePins'].items():assert sha(P(path))==h,path
 ap=P('/tmp/combined-dirty-idb-1315-root-adoption-proof.json');assert sha(ap)==PIN['adoptionProofSHA']
 adop=json.loads(ap.read_bytes());assert adop['terminal']=='ROOT_VERIFIED_ADOPTED_COMBINED_BASE' and adop['source']==PIN['sourceBefore'] and adop['commit']=='c5115491ae553656e3a093a03183fd5f33b8b6c0' and adop['actualRaw4AndReceiptsAll8ByteExact'] and adop['fullActual']==[500,5039]
 for f,h in adop['proofs'].items():assert sha(P(f))==h
 a0=P('/tmp/asset-validation-imagebitmap-1315-a0-target.json');a=json.loads(a0.read_bytes())
 assert a['terminal']=='A0_EXPECTED_CLOSE_FAILURES_PASS_ONLY' and a['source']==PIN['sourceA0'] and a['failed']==3 and a['passed']==4 and a['otherFailures']==0 and a['actualExit']==1 and a['sourceExact'] and not a['actualBrowser'] and not a['adoption']
 assert a['logSHA']==sha(a0.with_suffix('.log'))
 st=P(PREFIX+'-stage.json');r=json.loads(st.read_bytes());assert r['terminal']=='SOURCE_STAGE_EXACT_ONLY' and r['source']==PIN['sourceAfter'] and r['base']==PIN['sourceBefore'] and r['sourceDetached'] and not r['actualTestExecuted']
 for n,term in [('target','B_TARGET_PASS_ONLY'),('app-tsc','APP-TSC_PASS_ONLY'),('node-tsc','NODE-TSC_PASS_ONLY'),('full','FULL_PASS_ONLY'),('off-build','OFF_BUILD_7_STATIC_EXACT_INDEX_CHANGED_ONLY')]:
  p=P(PREFIX+'-'+n+'.json');l=p.with_suffix('.log');r=json.loads(p.read_bytes())
  if n=='full':assert sha(p)==FULL_EXPECTED_SHA
  if n=='off-build':assert sha(p)==OFF_EXPECTED_SHA
  assert r['terminal']==term and r['source']==PIN['sourceAfter'] and r['actualExit']==0 and r['sourceExact'] and r['logSHA']==sha(l) and not r['actualBrowser'] and not r['adoption']
  if n=='target':
   s=l.read_text();assert re.search(r'Test Files\s+2 passed \(2\)',s) and re.search(r'Tests\s+18 passed \(18\)',s)
  elif n.endswith('tsc'):assert l.stat().st_size==0
  elif n=='full':
   s=l.read_text();assert re.search(r'Test Files\s+501 passed \(501\)',s) and re.search(r'Tests\s+5046 passed \(5046\)',s)
  else:off=r
 oldp=P('/tmp/combined-dirty-idb-1315-build-combined-off.json');assert sha(oldp)==PIN['priorOffReceiptSHA']
 oldrec=json.loads(oldp.read_bytes());od=P('/tmp/combined-dirty-idb-1315-dist-combined-off');nd=P('/tmp/asset-validation-imagebitmap-1315-dist-b-off')
 assert oldrec['source']==PIN['sourceBefore'] and oldrec['terminal']=='BUILD-COMBINED-OFF_PASS_ONLY' and inv(od,'')==oldrec['artifacts'] and inv(nd,'')==off['artifacts']
 assert off['allNonIndexExact'] and off['defaultPilotsOff'] and len(off['artifacts'])==8 and set(off['artifacts'])==set(oldrec['artifacts'])
 assert all(off['artifacts'][k]==oldrec['artifacts'][k] and byte_exact(od/k,nd/k)for k in off['artifacts'] if k!='index.html')
 assert off['artifacts']['index.html']!=oldrec['artifacts']['index.html']
 needles=[k.encode()for k in oldrec['markers']]
 for d in (od,nd):assert {k.decode():val for k,val in marker_counts(d/'index.html',needles).items()}==oldrec['markers']
 assert off['markers']==oldrec['markers']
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
 print('VALIDATION_IMAGEBITMAP_1316_RAW4_PRECHECK_EXACT_ALL_CURRENT_GATES_AND_KNOWN_ASSETS',flush=True)
def run(m):
 o=out(m);fresh(o);v=json.loads((old(m)/'manifest.json').read_bytes());v['sourceRoot']=str(STAGE);v['sourceInventory']=NEW;v['outputDir']=str(o);v['toolPins']['baseViteConfigSha256']=PIN['newConfigSHA']
 if m!='historical':
  h=out('historical')/'worker/receipt.json';assert byte_exact(h,old('historical')/FS[2]) and v['controls']['serialHistoricalReceipt']['sha256']==ARMS['historical']['worker/receipt.json'];v['controls']['serialHistoricalReceipt']['path']=str(h)
 p=P('/tmp/offline-cg-pack-validation-imagebitmap-1316-'+m);mp=P(str(p)+'.manifest.json');lp=P(str(p)+'.log');vp=P(str(p)+'.verify.json')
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
 r={'terminal':'VALIDATION_IMAGEBITMAP_1316_RAW4_BYTE_EXACT_ONLY','mode':m,'rawSHA':ARMS[m][FS[3]],'workerReceiptSHA':ARMS[m][FS[2]],'sourceInventory':NEW,'rendererAdmission':False,'videoAdmission':False,'packageAdmission':False,'normalZipAdmission':False}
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
 print('VALIDATION_IMAGEBITMAP_1316_PRIVATE_RAW_STAGE_EXACT_ONLY',flush=True)
def purecheck():
 p=P('/tmp/offline-cg-validation-imagebitmap-1316-pure.log');text=p.read_text();sha(p)
 expected=[]
 for f in ['contract.unit.mjs','repin-transition.unit.mjs']:
  expected.extend(re.findall(r"^test\('([^']+)'",(STAGE/'scripts/offline-cg'/f).read_text(),re.M))
 actual=re.findall(r'^✔ (.*?) \([0-9.]+ms\)$',text,re.M)
 assert len(expected)==len(actual)==27 and expected==actual and len(set(actual))==27
 for k,v in {'tests':27,'suites':0,'pass':27,'fail':0,'cancelled':0,'skipped':0,'todo':0}.items():assert re.findall(rf'^ℹ {k} (\d+)$',text,re.M)==[str(v)]
 assert len(text.splitlines())==35 and not any(l.startswith(('✖','✗'))for l in text.splitlines())
def pure():
 pre()
 p=P('/tmp/offline-cg-validation-imagebitmap-1316-pure.log');fresh(p)
 wait_mem(90);verify_snapshot();assert available()>=4194304
 env=dict(os.environ)
 for k in ('VITE_WALKTHROUGH_PACKAGE_V4_PRIVATE','VITE_FLOOR_POINT_PLACEMENT_PILOT','VITE_FICTIONAL_PROJECT_CATALOG_CANDIDATE','VITE_OPENING_LOCATION_PAIRED_DRAWING_V2_PRIVATE','NODE_OPTIONS'):env.pop(k,None)
 with p.open('xb')as f:subprocess.run(['node','--test','--test-reporter=spec','scripts/offline-cg/contract.unit.mjs','scripts/offline-cg/repin-transition.unit.mjs'],cwd=STAGE,env=env,stdout=f,stderr=subprocess.STDOUT,check=True)
 purecheck();print('VALIDATION_IMAGEBITMAP_1316_PURE_27_EXACT_PASS_ONLY',flush=True)
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('mode',choices=['prepare','pre','pure',*ARMS]);p.add_argument('--full-receipt-sha',required=True);p.add_argument('--off-receipt-sha',required=True);a=p.parse_args();FULL_EXPECTED_SHA=a.full_receipt_sha;OFF_EXPECTED_SHA=a.off_receipt_sha
 if a.mode=='prepare':prepare()
 elif a.mode=='pure':pure()
 else:
  pre()
  if a.mode!='pre':purecheck();run(a.mode)
