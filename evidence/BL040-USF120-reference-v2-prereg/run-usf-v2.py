#!/usr/bin/env python3
"""Root-only explicit private USF V2 stages. No ordinary source writes, no browser or raw4 launch."""
from pathlib import Path as P
import argparse,hashlib,json,os,re,shutil,subprocess,zipfile,sys
BASES={
 '1303':('/tmp/floorpoint-quarterturn-1303-private',(1303,'fcb6685f6591fca3d95ab2ce484141ede8c6428ed85138764e427ed650f99641'),(1303,'06f4f6379c71b2e4a7c5632f347897f124d53797b99d80bb03b0fe82ca3a4306'),494,5017),
 '1309':('/tmp/opening-drawing-six-quarterturn-1309-full-v2-private',(1309,'dfc3eb0e8bf34c01368612b0151bc740aebc6a08525eecf9ef2930e1c4e7e430'),(1309,'5846b10a91393be5a2c084647e352cd2caaec170e0cdf5d58729443f69006ccf'),497,5027)}
PATHS=json.loads("{\"src/lib/dimensionReferenceSidecar.ts\":{\"before\":{\"bytes\":26308,\"sha256\":\"c4326f2ead0433d05cd02336d19682d2674f034ed521595cf56c40b56cc12ed0\"},\"after\":{\"bytes\":28741,\"sha\":\"5d625628c7d261e370e02c688cbea4dc3ffc5813db6b9a6109182d02efbed6c8\",\"git\":\"cc3383d571f9f86a33d63c56b1445dd24cc9fbf5\"}},\"src/lib/dimensionReferenceSidecar.test.ts\":{\"before\":{\"bytes\":22906,\"sha256\":\"05e3f11d0426672ef220b6c16a53653e195ccee7063b657f9bd215ee1a1842b2\"},\"after\":{\"bytes\":26638,\"sha\":\"ad9d07938d507e4f129224bf3a2ab2d4b88aac797bd320644cd15ba2fdc232de\",\"git\":\"eb2cd2040cce504f371e06076f235212714d3d9b\"}},\"src/lib/dimensionReferenceWorkspaceState.ts\":{\"before\":{\"bytes\":10939,\"sha256\":\"aa7ce429d9ca529a0a2a155c3c70978f520107a0d9c69370824b5dfcf960a0fa\"},\"after\":{\"bytes\":11448,\"sha\":\"0dc7a33bf432a32e4e499fc15e53d1f7e4c699e952eafeae87427a62435229c8\",\"git\":\"def2ec11d08a5d99399bd03ce8c1581fba12d1d8\"}},\"src/lib/dimensionReferenceWorkspaceState.test.ts\":{\"before\":{\"bytes\":8483,\"sha256\":\"5af6af474b0bdf025b48bab4bde94877847804ebb7ee68dd725ec74dfe8cae9b\"},\"after\":{\"bytes\":10812,\"sha\":\"078256f23ae7ad6f0e4461ea9c32cbcfe1640c29c419802e16d4cff6c9d5d9f9\",\"git\":\"c7e3ca63764315a0f2b81a597115519472bd9d0b\"}},\"src/components/DimensionReferenceWorkspace.tsx\":{\"before\":{\"bytes\":26137,\"sha256\":\"453a8ae7383cc34628685f88027c0b887dff7bf5f52b02a40a2435a87ecbfebb\"},\"after\":{\"bytes\":28059,\"sha\":\"9208cc02d3a3864e443c4f6de702a98dd2da9319d33109f0de50d2ec86ab2dfb\",\"git\":\"ccdb4d18c52ffc072dae872a2c311acd98cc5a47\"}},\"src/components/DimensionReferenceWorkspace.test.tsx\":{\"before\":{\"bytes\":14684,\"sha256\":\"caaf9ac0dce8fe3b77add036d9a5bbc2f040f89b715a981731a97151a2c7fae8\"},\"after\":{\"bytes\":18320,\"sha\":\"05bb84decfc7fd0d12e60a582bcc93e9db6917cd0944be5616b05e1098f521ad\",\"git\":\"3488adec252e238a494ccd8ed4dc45bc0a73079f\"}}}")
WORKERS=json.loads("{\"scripts/offline-cg/usfReferenceActual.worker.ts\":{\"bytes\":7034,\"sha\":\"20e13a084bd813f3977a5cf45857d971208fbc3f29fd16e9eb2c321f46047e31\",\"git\":\"52f2796c823b252d784285d6e708ddc80528794d\"},\"scripts/offline-cg/vitest.usf-reference.config.ts\":{\"bytes\":261,\"sha\":\"079b911a0c20dc17ce02ffb3cec3879fe22d7be1d59a89e8527da151bff00e27\",\"git\":\"a2223f1d63898cafd724ec023893c7176d0d34cf\"}}")
ASSET_PINS={
 'assets/samples/business-samples-linked.json':'f02cc25d04545c9cd7658cc85e218a54cafd0b057c008221e79a7c17e6c3ce15',
 'assets/samples/convenience-open-chilled-trial.json':'e8f5be90476483cce44b9d3be847641edbed3abda8cd0fa307fa11f478308b3a',
 'assets/samples/convenience-board-gondola-trial.json':'ed330ea305667fdc95e9059fc49e746bb877ea0fc5bf53e9d68cd915bca951f8',
 'assets/samples/convenience-mrs060-closed-freezer-trial.json':'be1d94e3789073aa79e39459c2af8a7a4143e8653d75b4ffa9cea961297eca44',
 'assets/samples/mini-super-mpr3-receiving-trial.json':'bcef20ef18c0bc385049d137e475de727c5dc70aad1c73312556c1e6563b144d',
 'assets/samples/mini-super-rcs612n-bagging-trial.json':'519904ec2ef9f7aa805003a9470f38462d9dea9a234b25e90161aba16bf69e59',
 'assets/samples/mini-super-sar-es90fu-island-trial.json':'5c26d257661924e07dbd88eaf610b5b7fe0ced8e9c84ced62388946ee993f64a',
 'assets/pilots/hoshizaki-usf120at3-white-handle735-lower-closed-reference-v0.1.0-a0-candidate-visual-HOLD.zip':'edd0c193e9107cfb04b235e49bd9668e83a398f188316eff25840a6fd4c47df7'}
ARCH=[x for x in ASSET_PINS if x.endswith('.zip')][0]
NEAR='19de81c854d25ee4f95e26ec0ae2dd494fae48507170d57a759c7947d645b9b7'
CFG=('vite.config.ts','package.json','package-lock.json','tsconfig.app.json','tsconfig.node.json','tsconfig.json','index.html','README.md')
LINKS=('node_modules','public','docs','artifacts','evidence')
FLAGS=('VITE_FLOOR_POINT_PLACEMENT_PILOT','VITE_FICTIONAL_PROJECT_CATALOG_CANDIDATE','VITE_WALKTHROUGH_PACKAGE_V4_PRIVATE')
H=lambda b:hashlib.sha256(b).hexdigest()
G=lambda b:hashlib.sha1(f'blob {len(b)}\0'.encode()+b).hexdigest()
fresh=lambda p: not os.path.lexists(p)
def files(root,part,regular=True):
 d={};ii={}
 for p in (root/part).resolve(strict=True).rglob('*'):
  if regular:assert not p.is_symlink(),str(p)
  if p.is_file():
   b=p.read_bytes();k=part+'/'+str(p.relative_to((root/part).resolve()));q=p.stat()
   d[k]=(len(b),H(b));ii[k]=(q.st_dev,q.st_ino,q.st_nlink)
 return d,ii
def inv(d):return(len(d),H(''.join(f'{k}\0{n}\0{h}\n'for k,(n,h)in sorted(d.items())).encode()))
def pin(path,q):
 assert path.is_file()and not path.is_symlink()
 b=path.read_bytes();assert len(b)==q['bytes']and H(b)==q['sha']and G(b)==q['git'],path
 return b
def assetpins(root):
 for k,h in ASSET_PINS.items():assert H((root/k).read_bytes())==h,k
def pre():
 assert B.is_dir()and not B.is_symlink() and PAY.is_dir() and not PAY.is_symlink()
 src,i=files(B,'src');script,si=files(B,'scripts');assert inv(src)==OLD and not any('.actual.test.' in k for k in src)
 assert H((B/'vite.config.ts').read_bytes())=='0b8fc4ca9b052d16e043e15c717bfd8df955b142a812923ab1ffb59ad897d880'
 assetpins(B)
 for k,v in PATHS.items():
  assert src[k]==(v['before']['bytes'],v['before']['sha256']);pin(PAY/k,v['after'])
 for k,v in WORKERS.items():assert k not in script;pin(PAY/k,v)
 wanted={**src,**{k:(v['after']['bytes'],v['after']['sha'])for k,v in PATHS.items()}};assert inv(wanted)==NEW
 return src,i,script,si,wanted
def verify():
 old,oi,ss,si,wanted=pre();ns,ni=files(N,'src');xs,xi=files(X,'src');assert ns==xs==wanted and set(ns)==set(old)
 assert all(ni[k][:2]!=xi[k][:2] and ni[k][:2]!=oi[k][:2] and xi[k][:2]!=oi[k][:2] and ni[k][2]==xi[k][2]==1 for k in ns)
 nn,nsi=files(N,'scripts');xx,xsi=files(X,'scripts');assert nn==ss and xx=={**ss,**{k:(v['bytes'],v['sha'])for k,v in WORKERS.items()}}
 assert all(nsi[k][:2]!=xsi[k][:2] and nsi[k][:2]!=si[k][:2] and xsi[k][:2]!=si[k][:2] for k in nn)
 for r in N,X:
  assert not (r/'src').is_symlink() and not(r/'scripts').is_symlink()
  assetpins(r)
  for k in CFG:assert (r/k).read_bytes()==(B/k).read_bytes() and not(r/k).is_symlink()
  for k in LINKS:assert (r/k).is_symlink()and (r/k).resolve()==(B/k).resolve()
 assert not any((N/k).exists()for k in WORKERS)
def receipt(kind,data):
 p=P(str(PREFIX)+'-'+kind+'.json');assert fresh(p)
 with p.open('x')as f:json.dump(data,f,indent=2);f.write('\n')
 print(p.read_text(),flush=True)
def stage():
 old,oi,ss,si,w=pre();assert fresh(N)and fresh(X);assert shutil.disk_usage(N.parent).free>=180*1024**2,'disk capacity'
 for root,srcbase in [(N,B),(X,N)]:
  root.mkdir()
  for part in ('src','scripts'):shutil.copytree((srcbase/part).resolve(strict=True),root/part,copy_function=shutil.copy2,symlinks=False)
  # Assets may be preexisting immutable links: preserve links; never write their contents.
  shutil.copytree((srcbase/'assets').resolve(strict=True),root/'assets',copy_function=shutil.copy2,symlinks=True)
  for k in CFG:shutil.copy2(srcbase/k,root/k)
  for k in LINKS:(root/k).symlink_to((srcbase/k).resolve(strict=True),target_is_directory=True)
  if root==N:
   for k,v in PATHS.items():
    p=root/k;assert p.is_file()and not p.is_symlink()and p.stat().st_nlink==1
    q=p.with_name(p.name+'.usf-stage');assert fresh(q);q.write_bytes(pin(PAY/k,v['after']));os.replace(q,p)
  else:
   for k,v in WORKERS.items():
    p=root/k;assert fresh(p);p.parent.mkdir(parents=True,exist_ok=True);p.write_bytes(pin(PAY/k,v))
 verify();oo,ii,sss,sii,_=pre();assert (old,oi,ss,si)==(oo,ii,sss,sii)
 receipt('stage',{'terminal':'USF_V2_PRIVATE_PHYSICAL_STAGE_PAIR_EXACT_ONLY','base':OLD,'source':NEW,'normal':str(N),'actual':str(X),'normalSourcePathChanges':list(PATHS),'actualOnlyScripts':list(WORKERS),'normalAndActualSrcExactDifferentInodes':True,'noActualWorkerInNormal':True,'adoption':False})
def check_prior(k):
 q=json.loads(P(str(PREFIX)+'-'+k+'.json').read_bytes());assert q['terminal']==k.upper()+'_PASS_ONLY' and tuple(q['source'])==NEW
def env():
 e=os.environ.copy()
 for k in FLAGS:e.pop(k,None)
 return e
def mem():
 x=int(re.search(r'^MemAvailable:\s+(\d+)',P('/proc/meminfo').read_text(),re.M)[1]);assert x>=5*1024**2,'memory preflight';return x
def run(k):
 verify();m=mem();stage_root=N;want=None;e=env()
 if k=='target':
  cmd=['./node_modules/.bin/vitest','run',*[x for x in PATHS if '.test.' in x],'--maxWorkers=1','--exclude','evidence/**'];want=(3,41)
 elif k in ('app-tsc','node-tsc'):
  check_prior('target');cmd=['./node_modules/.bin/tsc','--noEmit','-p','tsconfig.app.json'if k=='app-tsc'else'tsconfig.node.json']
 elif k=='actual':
  for z in ('target','app-tsc','node-tsc'):check_prior(z)
  stage_root=X;out=P(str(PREFIX)+'-near.glb');actual_receipt=P(str(PREFIX)+'-native-sidecar.json');assert fresh(out)and fresh(actual_receipt)
  with zipfile.ZipFile(X/ARCH)as z:raw=z.read('raw/hoshizaki-usf120at3-white-handle735-lower-closed-reference-near.glb')
  assert len(raw)==279432 and H(raw)==NEAR
  with out.open('xb')as f:f.write(raw)
  e['USF_REFERENCE_ACTUAL_RECEIPT']=str(actual_receipt);e['USF_REFERENCE_NEAR_PATH']=str(out)
  cmd=['./node_modules/.bin/vitest','run','--config','scripts/offline-cg/vitest.usf-reference.config.ts','--maxWorkers=1'];want=(1,1)
 elif k=='full':
  for z in ('target','app-tsc','node-tsc','actual'):check_prior(z)
  cmd=['npm','test','--','--maxWorkers=1'];want=(FULL_FILES,FULL_TESTS)
 else:raise ValueError(k)
 log=P(str(PREFIX)+'-'+k+'.log');assert fresh(log);cpu=min(os.sched_getaffinity(0));cmd=['taskset','-c',str(cpu),*cmd]
 with log.open('xb')as f:p=subprocess.run(cmd,cwd=stage_root,env=e,stdout=f,stderr=subprocess.STDOUT)
 text=log.read_text(errors='replace');ok=p.returncode==0;extra={}
 if want:
  f=re.findall(r'Test Files\s+(\d+) passed\s*\((\d+)\)',text);t=re.findall(r'Tests\s+(\d+) passed\s*\((\d+)\)',text)
  ok=ok and bool(f and t)and f[-1]==(str(want[0]),str(want[0]))and t[-1]==(str(want[1]),str(want[1]));extra.update(expectedCounts=want,actualFiles=f[-1]if f else None,actualTests=t[-1]if t else None)
 if k=='actual':
  if actual_receipt.is_file():
   q=json.loads(actual_receipt.read_bytes());ok=ok and q.get('terminal')=='USF_EXACT_ARCHIVED_NEAR_BYTES_AND_NATIVE_SIDECAR_REFERENCE_PASS_ONLY'and len(q.get('sourceSamples',[]))==8 and H(out.read_bytes())==NEAR;extra['actualReceiptSHA']=H(actual_receipt.read_bytes())
  else:ok=False
 if k=='full':ok=ok and bool(re.search(r'Documentation links:\s+\d+ indexes checked,\s+0 broken\.',text))
 try:verify();extra['sourceExact']=True
 except Exception as ex:ok=False;extra.update(sourceExact=False,sourceError=str(ex))
 receipt(k,{'terminal':k.upper()+'_PASS_ONLY'if ok else'HOLD','source':NEW,'returncode':p.returncode,'argv':cmd,'MemAvailableKiB':m,'logSha':H(log.read_bytes()),'normalRegistryAdmission':False,'browserAdmission':False,'raw4NewAdmission':False,**extra})
 if not ok:raise SystemExit(p.returncode or 2)
a=argparse.ArgumentParser();a.add_argument('base',choices=BASES);a.add_argument('action',choices=('pre','stage','target','app-tsc','node-tsc','actual','full'));a.add_argument('--payload',required=True,type=P);z=a.parse_args();b,OLD,NEW,FULL_FILES,FULL_TESTS=BASES[z.base];B=P(b);PAY=z.payload;PREFIX=P('/tmp/usf-reference-v2-'+z.base);N=P(str(PREFIX)+'-normal');X=P(str(PREFIX)+'-actual')
if z.action=='pre':pre();print(json.dumps({'terminal':'USF_V2_PRECHECK_EXACT_ONLY','base':OLD,'candidate':NEW,'noActualWorkerInNormal':True}))
elif z.action=='stage':stage()
else:run(z.action)
