"""Root-granted only: fresh 1289 V2 test-only correction; original target/TSC HOLD untouched."""
from pathlib import Path as P
import argparse,hashlib,json,os,re,shutil,subprocess,sys
BASE=P('/tmp/offline-cg-source-package-surface-quick-rotation-1289')
STAGE=P('/tmp/offline-cg-source-package-surface-quick-rotation-1289-v2')
PAYLOAD=P(str(STAGE)+'-payload')
GEN=P('/tmp/surface-quick-rotation-1289-v2-gen.py')
BASE_SHA='b32ef5b4b527d0c989a4fc69b57c7260a7a5c3c9e16caa9e6c8befde2b6d1692'
NEW_SHA='b1a63d1f794488fcde150a08e25e97368445dbe915ca2dbf3a22b1d9c16b5adc'
GEN_SHA='083d799450a546326950a4e093c6b1ce090c9a824225523e8145569a4643e5d5'
GEN_GIT='c42ad4f6163e3c9fccb2784251920ba89bb61922'
F='src/components/SurfaceQuickRotationControls.test.tsx'
OLD=(4717,'2fc63efaf33fe61836df991f6eb327de97883254418e3a4df7a784bd12a13ca0')
NEW=(4791,'794b8065f16ec8dfd4bbb114259375db6e34b827c32da46ef31389edc1145431')
NEW_GIT='b91d0f0e4d6c60cba4afd4f3dc10b77f67548fcc'
TESTS=['src/components/SurfaceQuickRotationControls.test.tsx','src/components/Inspector.test.tsx','src/components/InspectorBasicPlacementOrder.test.tsx','src/lib/fixturePlacement.test.ts','src/lib/floorPointPlacementIntentV1.test.ts']
ORIGINAL_RAW={
 'stage.json':('c8f7bed9fa69bf98157865ff1424d2f32cff0a19a19f10d08ea2e833a91681a6','cf992b410afe8d40edba82e489a4f7501f94f4df'),
 'target.log':('fa67b2d13f1ab03ab78e9c59695abff50057c17591413789fce2fd222decff12','57d9729e1c60f76a32af26e76d5402ae97835ff3'),
 'target.json':('92ab50c0e2b0e68bf7b8785994b7c6815e51a97390793a17202557e18acb8f86','a51547a3cc39340eb082b14dfd9130900829f5b3'),
 'tsc.log':('058035c1f57be05cfa793210f3664403e3910ed59efb839c307025970deda6f3','f8de638e4c88dbe898f9ee8da4f6e4540826fa7b'),
 'tsc.json':('4d68fa0563f16a34e6a8f75ac8f4f5227e3f7eb815d8ed1b5b9a8da589f7d8ba','0b17550381d0073b4333bc7dc7e83ffd563be114')}
H=lambda b:hashlib.sha256(b).hexdigest()
def sig(b):return len(b),H(b)
def git(b):return hashlib.sha1(f'blob {len(b)}\0'.encode()+b).hexdigest()
def inv(root):
 d={}
 for p in (root/'src').rglob('*'):
  assert not p.is_symlink()
  if p.is_file():d[str(p.relative_to(root))]=sig(p.read_bytes())
 return d
def invsha(d):return H(''.join(f'{k}\0{n}\0{h}\n' for k,(n,h) in sorted(d.items())).encode())
def fresh(p):assert not os.path.lexists(p),str(p)
def original():
 a=inv(BASE);assert len(a)==1289 and invsha(a)==BASE_SHA and a[F]==OLD
 for name,(sha,g) in ORIGINAL_RAW.items():
  b=P(str(BASE)+'-'+name).read_bytes();assert H(b)==sha and git(b)==g
 target=json.loads(P(str(BASE)+'-target.json').read_bytes());hold=json.loads(P(str(BASE)+'-tsc.json').read_bytes())
 assert target['terminal']=='TARGET_PASS_ONLY' and target['testCount']==195 and target['returncode']==0 and hold['terminal']=='HOLD' and hold['returncode']==1
 assert b"TS18048: 'child.height' is possibly 'undefined'" in P(str(BASE)+'-tsc.log').read_bytes()
 v=GEN.read_bytes();assert H(v)==GEN_SHA and git(v)==GEN_GIT
 d={**a,F:NEW};assert len(d)==1289 and invsha(d)==NEW_SHA
 return a
def memory():
 m=int(re.search(r'^MemAvailable:\s+(\d+) kB$',P('/proc/meminfo').read_text(),re.M).group(1));assert m>=4194304,('resource HOLD before execution',m)
def verify():
 a=original();b=inv(STAGE);assert len(b)==1289 and invsha(b)==NEW_SHA
 assert {k for k in a.keys()|b.keys() if a.get(k)!=b.get(k)}=={F}
 for p in (STAGE/'src').rglob('*'):
  if p.is_file():assert p.stat().st_nlink==1 and not p.is_symlink(),str(p)
 for p in ['vite.config.ts','package.json','package-lock.json','tsconfig.app.json','tsconfig.node.json','tsconfig.json','index.html']:
  assert (STAGE/p).read_bytes()==(BASE/p).read_bytes() and not (STAGE/p).is_symlink()
 for p in TESTS:assert (STAGE/p).is_file()
def stage():
 original();receipt=P(str(STAGE)+'-stage.json')
 for p in [STAGE,PAYLOAD,receipt]:fresh(p)
 assert shutil.disk_usage(STAGE.parent).free>=100*1024*1024
 output=json.loads(subprocess.check_output([sys.executable,'-B',str(GEN),'--base',str(BASE),'--payload',str(PAYLOAD)]))
 assert output['base']==[1289,BASE_SHA] and output['candidate']==[1289,NEW_SHA] and output['paths']==[{'path':F,'pre':list(OLD),'post':list(NEW),'git':NEW_GIT}] and output['runtimeSourceUnchanged']
 STAGE.mkdir()
 for name in ['src','assets','scripts']:shutil.copytree(BASE/name,STAGE/name,symlinks=True,copy_function=shutil.copy2)
 for name in ['vite.config.ts','package.json','package-lock.json','tsconfig.app.json','tsconfig.node.json','tsconfig.json','index.html','README.md']:shutil.copy2(BASE/name,STAGE/name)
 for name in ['node_modules','public','docs','artifacts','evidence']:
  p=BASE/name;assert p.is_symlink();(STAGE/name).symlink_to(p.resolve(strict=True),target_is_directory=True)
 dst=STAGE/F;raw=(PAYLOAD/F).read_bytes();assert sig(dst.read_bytes())==OLD and sig(raw)==NEW and git(raw)==NEW_GIT
 tmp=dst.with_name(dst.name+'.candidate-tmp');fresh(tmp);tmp.write_bytes(raw);os.replace(tmp,dst)
 verify()
 d={'terminal':'SOURCE_ONLY_PRIVATE_TEST_V2_STAGE_EXACT','source':[1289,NEW_SHA],'runtimeSourceUnchanged':True,'originalFirstHoldManifestGit':'50e058b02e22fc044c477444dcd10ac4241e25af','originalFirstHoldFiles':ORIGINAL_RAW,'originalSourceUntouched':True,'stage':str(STAGE)}
 receipt.write_text(json.dumps(d,indent=2)+'\n');print(receipt.read_text(),flush=True)
def execute(task):
 verify();memory()
 if task=='target':cmd=['./node_modules/.bin/vitest','run','--maxWorkers=1','--exclude','evidence/**',*TESTS]
 else:
  d=json.loads(P(str(STAGE)+'-target.json').read_bytes());assert d['terminal']=='TARGET_PASS_ONLY' and d['source']==[1289,NEW_SHA] and d['testCount']==195 and H(P(str(STAGE)+'-target.log').read_bytes())==d['logSha256']
  cmd=['./node_modules/.bin/tsc','--noEmit','-p','tsconfig.app.json']
 log=P(str(STAGE)+'-'+task+'.log');receipt=P(str(STAGE)+'-'+task+'.json');fresh(log);fresh(receipt)
 env=os.environ.copy();env.pop('VITE_FLOOR_POINT_PLACEMENT_PILOT',None);env.pop('VITE_FICTIONAL_PROJECT_CATALOG_CANDIDATE',None)
 with log.open('xb')as f:result=subprocess.run(cmd,cwd=STAGE,env=env,stdout=f,stderr=subprocess.STDOUT)
 raw=log.read_bytes();checks={}
 try:verify();checks['sourceExact']=True;checks['originalFirstHoldUntouched']=True
 except Exception as e:checks={'sourceExact':False,'sourceError':str(e)}
 if task=='target':
  m=re.search(rb'Test Files\s+(\d+) passed \((\d+)\)',raw);n=re.search(rb'Tests\s+(\d+) passed \((\d+)\)',raw)
  checks['targetFilesExact']=bool(m and int(m[1])==int(m[2])==5);checks['testsExact195']=bool(n and int(n[1])==int(n[2])==195);checks['testCount']=int(n[1]) if n else None
 ok=result.returncode==0 and checks['sourceExact'] and (task!='target' or checks['targetFilesExact'] and checks['testsExact195'])
 terminal=('TARGET_PASS_ONLY' if task=='target' else 'APP_TSC_PASS_ONLY') if ok else 'HOLD'
 receipt.write_text(json.dumps({"terminal":terminal,"task":task,"source":[1289,NEW_SHA],"argv":cmd,"returncode":result.returncode,"logSha256":H(raw),"logBytes":len(raw),**checks},indent=2)+'\n')
 print(receipt.read_text(),flush=True)
 if not ok:sys.exit(result.returncode or 2)
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('action',choices=['pre','stage','target','tsc','run']);a=p.parse_args()
 if a.action=='pre':original();print('V2_TEST_ONLY_SOURCE_PRECHECK_EXACT')
 elif a.action=='stage':stage()
 elif a.action=='run':execute('target');execute('tsc')
 else:execute(a.action)
