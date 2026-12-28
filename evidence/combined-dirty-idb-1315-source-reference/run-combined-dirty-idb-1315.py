"""Root-only exact combined dirty floor-point + IDB V2 source qualification.
Separate full regression once; no worker/browser/public activation."""
from pathlib import Path as P
import argparse,hashlib,json,os,re,shutil,subprocess,sys
PIN=json.loads("{\"base\":[1314,\"7fbb0ac2030a53a36052f594c5d1fcc62d0485fe9f94f49fdd611e9d93632795\"],\"combined\":[1315,\"c01b962b22f2072d2ec10016ba40e9bd8f771bd1fa6e41a350565e9b92a3c1ad\"],\"configSHA\":\"57f67251a0bba70e11c72aeb8eef7a4d31059155478185754b6b1614f87f1354\",\"dirty\":[1314,\"1f33cf367d409f0be273e1fcf2c5d46b073581bdb5862663ca7d6485b668f083\"],\"dirtyDelta\":{\"src/AppFloorPointPilot.test.tsx\":[[7042,\"6e4b676b878a39da44119729f564f0aa2f459938b524da74647b8feb8a997f7b\",\"3707c02c638a5739734f6891059be9540608cd6e\"],[8468,\"073c074605aa964e4763908df8b531c36e3a5829c6fcbb1f22fb9c5757e75d32\",\"b479fd9a96cfabd071233fc9218a82c5291f308d\"]],\"src/AppFloorPointPilot.tsx\":[[276055,\"cb0edda791e4cb01a800876727167f019e54415ba29f25fc69aa044beac1b24e\",\"80a6e56bb629a53e2cb8ca45d0cae59b42168e2c\"],[276711,\"92cb7fb12896b800a9b58b4947e500b562e0339512bd64a0d20cdbd7d56e7bbc\",\"d0c1ea427a93d3b024ea4748de70dc0bdafea67a\"]],\"src/components/Editor2DFloorPointPilot.tsx\":[[322097,\"817804b89555dad547c0169654ba49f9f878a378ef886167d2c9451a56d444f0\",\"d84239655e542f454f98a1158bba1cd5e57ed2ab\"],[322263,\"12b8555f63455e8e5e5e99d37f97baadb4e0f0697387e1fede7e71b3c8498735\",\"c22b4c4dc0c476d3792a7a37b38204f1bd44a7e2\"]],\"src/components/FloorPointPlacementPilotControls.tsx\":[[6138,\"d3f3011ef2e97bc54d40a9060fb40f18f838f8a22607f9c34ca43cacc93ceddc\",\"561fa722cbc917b1b78a3c482047b12865b9a8b1\"],[6633,\"181e889fd0444933aa2dacb53f7aa153e29b244f7b006d9282fbd233b6906d7a\",\"6294c99d0d3b2a78c98862c79adc70db9752d8ed\"]]},\"gates\":{\"asset-read-lifecycle-1314-v3-v2-a0-builtin16-actual.json\":\"3e9b9f5536068c619628f6446b3693f273b60f2f5f4d7854940143a889aa7a2f\",\"asset-read-lifecycle-1314-v3-v2-a0-builtin16.json\":\"282240e551bd3e5b0d3adcc5d82596eee191984225bd3c9cd5b1ecb818063839\",\"asset-read-lifecycle-1314-v3-v2-a0-builtin16.log\":\"c1628dfec4e37641a9f4c390171c5c127f559231f6f8e13b2ea412873c67941b\",\"asset-read-lifecycle-1314-v3-v2-b-app-tsc.json\":\"784e7e0bedc9d5bda0836c632c3d9a8d98a11c7de7bf9de270260f2ea8c4bfc3\",\"asset-read-lifecycle-1314-v3-v2-b-app-tsc.log\":\"e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855\",\"asset-read-lifecycle-1314-v3-v2-b-builtin16-actual.json\":\"3e9b9f5536068c619628f6446b3693f273b60f2f5f4d7854940143a889aa7a2f\",\"asset-read-lifecycle-1314-v3-v2-b-builtin16.json\":\"365828253e5435bc74467ba947f6ca7aecfbf147ebf6222a71c0c0347f7fe50f\",\"asset-read-lifecycle-1314-v3-v2-b-builtin16.log\":\"1ee8ef86474b3d4dc7c545cd4850e50135801de5104daa5dcaea18c9508b8c52\",\"asset-read-lifecycle-1314-v3-v2-b-node-tsc.json\":\"849f70ba9b30aec62ee1e511310ceea5856e411792cc3fe7a50ee77ff3259de5\",\"asset-read-lifecycle-1314-v3-v2-b-node-tsc.log\":\"e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855\",\"asset-read-lifecycle-1314-v3-v2-b-stage.json\":\"d1323546d50a568abe5146bd10e41d3a5ba19a2ff9edd5c43c67ed55893c9a9f\",\"asset-read-lifecycle-1314-v3-v2-b-target.json\":\"1f686e4498558ea499a17f44300edb1fe9a62614045f6e8ce6318e7dac99095b\",\"asset-read-lifecycle-1314-v3-v2-b-target.log\":\"e4d15bf72b991f3ce659c29e4e8d8653f88318299d070148b4e106a60691c672\",\"asset-read-v2-a0-independent.json\":\"fef3f6a60ec91d82fb7ca3e3c0387618f2b5a4149cb6d7bf40ed0ef2780c0bbe\",\"floorpoint-dirty-1314-app-tsc.log\":\"e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855\",\"floorpoint-dirty-1314-build-off-proof.json\":\"384a9c4b364876ca555d7500185529da77fa56f64e1120bcf24cb42ba396ace9\",\"floorpoint-dirty-1314-build-off.log\":\"518bfd507391986d66ba1ed8a743d1e149f139711e69292b378c41df6b257878\",\"floorpoint-dirty-1314-node-tsc.log\":\"e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855\",\"floorpoint-dirty-1314-pre.json\":\"ff4e0ead229a830951fa35ae26345c8b046f4c6f33bf283268bb0e79f113f5c8\",\"floorpoint-dirty-1314-stage.json\":\"c766fd85fc886c4fed9e98c91f1cd870226b02bd01f321cdc8f465684dc88710\",\"floorpoint-dirty-1314-target.log\":\"844a0f63ce50e0b1dbd1f4fe68f3c0664b7011e45ae79a935a03c48d501a22cf\",\"opening-pair-private-ui-1314-v3-build-off.json\":\"50621cecb61a8966ad15991c715d353abe4826d6bedf9d5166822248e0d75a8c\",\"opening-pair-private-ui-1314-v3-full.json\":\"d327f25bec07ede8b4f0c76258e858dfcb0035baccc188255309d4608c398b9f\",\"opening-pair-private-ui-1314-v3-full.log\":\"abf6f2402beb56c0f407b2355401ae2e6b4d629c6bcd001b0a9d0809c8faec01\"},\"idb\":[1315,\"12e35f988ccd4ede145d4f9e2975e16696185446fb17f2669dade5dbdb17c6fe\"],\"idbDelta\":{\"src/lib/assetStore.ts\":[[2433,\"361ae5c36aaf245aba70b9d8df5758989c671d7659746f508fb1aac371deaca9\",\"a63be8167dc304396a3e555d01b5bde123775e5a\"],[2542,\"fcf8743d02ecc1ddb889acdbf227f705d287f559ba8650dc1412decdd0f639e4\",\"6760630babfea2f10229ead78f3330934e209719\"]],\"src/lib/assetStoreReadLifecycle.test.ts\":[null,[4112,\"b746a3b84449dc74befd9956353462ef870100470240a0f27329d80a9d9eff7d\",\"5e813add0c59425b235253bc8753747271a8718b\"]]}}")
A=P('/tmp/opening-pair-private-ui-1314-v3-private');D=P('/tmp/floorpoint-dirty-1314-private');I=P('/tmp/asset-read-lifecycle-1314-v3-v2-b');C=P('/tmp/combined-dirty-idb-1315-private')
PREFIX=P('/tmp/combined-dirty-idb-1315')
H=lambda b:hashlib.sha256(b).hexdigest();G=lambda b:hashlib.sha1(f'blob {len(b)}\0'.encode()+b).hexdigest()
sha=lambda p:hashlib.file_digest(p.open('rb'),'sha256').hexdigest()
def info(p):
 b=p.read_bytes();return [len(b),H(b),G(b)]
def inv(r):
 d={}
 for f in (r/'src').rglob('*'):
  assert not f.is_symlink()
  if f.is_file():d[f.relative_to(r).as_posix()]=info(f)
 return d
def fp(d):return [len(d),H(''.join(f'{k}\0{n}\0{h}\n'for k,(n,h,*_)in sorted(d.items())).encode())]
def group(r,k):return {f.relative_to(r).as_posix():[f.stat().st_size,sha(f)]for f in(r/k).rglob('*')if f.is_file()}
def exactbyte(a,b):
 if a.stat().st_size!=b.stat().st_size:return False
 with a.open('rb')as x,b.open('rb')as y:
  while z:=x.read(1048576):
   if z!=y.read(1048576):return False
  return not y.read(1)
def fresh(p):assert not os.path.lexists(p),str(p)
def rec(t):return P(str(PREFIX)+'-'+t+'.json')
def log(t):return P(str(PREFIX)+'-'+t+'.log')
def write(p,d):fresh(p);p.write_text(json.dumps(d,ensure_ascii=False,indent=2)+'\n');print(p.read_text(),flush=True)
def check_sources(check_c=False):
 # Source sets and byte/Git identities, no mutation in either predecessor.
 a,d,i=map(inv,(A,D,I));assert [fp(a),fp(d),fp(i)]==[PIN['base'],PIN['dirty'],PIN['idb']]
 dd={k:[a.get(k),d.get(k)]for k in set(a)|set(d)if a.get(k)!=d.get(k)};di={k:[a.get(k),i.get(k)]for k in set(a)|set(i)if a.get(k)!=i.get(k)}
 assert dd==PIN['dirtyDelta'] and di==PIN['idbDelta'] and len(dd)==4 and len(di)==2 and not set(dd)&set(di)
 expect={**i,**{k:v[1]for k,v in dd.items()}};assert fp(expect)==PIN['combined']
 cfg=['vite.config.ts','package.json','package-lock.json','index.html','tsconfig.app.json','tsconfig.node.json','tsconfig.json','README.md']
 roots=[A,D,I]+([C]if check_c else [])
 for n in cfg:
  assert all((r/n).is_file()and not(r/n).is_symlink()and (r/n).read_bytes()==(A/n).read_bytes()for r in roots)
 assert sha(A/'vite.config.ts')==PIN['configSHA']
 for g in ['scripts','assets']:
  x=group(A,g);assert all(group(r,g)==x for r in roots[1:])
  assert fp(x)==([57,'958542429e0a79d4a3d9bc5582075e2b1dadfc88e023967466082ca4e57ab1fe']if g=='scripts'else[301,'34ba6ef4ebdd1de247957e28ee116e575017f351dfac2ed9cb36fc0d51df1e28'])
  if g=='scripts':assert not any(k.endswith('.actual.test.ts')for k in x)
 if check_c:
  c=inv(C);assert c==expect and fp(c)==PIN['combined']
  assert all((C/k).stat().st_ino!=(I/k).stat().st_ino for k in c if k in i)
  assert all((C/k).stat().st_ino!=(D/k).stat().st_ino for k in dd)
 return a,d,i,expect
def predecessor_gates():
 for n,h in PIN['gates'].items():assert sha(P('/tmp')/n)==h,n
 def j(n):return json.loads((P('/tmp')/n).read_bytes())
 def l(n):return(P('/tmp')/n).read_text()
 old=j('opening-pair-private-ui-1314-v3-full.json');assert old['terminal']=='FULL_PASS_ONLY'and old['source']==PIN['base']and old['actualCounts']==[499,5028]and old['returncode']==0
 d=j('floorpoint-dirty-1314-stage.json');assert d['sourceWritten']and d['after']==PIN['dirty']and d['before']==PIN['base']
 t=l('floorpoint-dirty-1314-target.log');assert re.search(r'Test Files\s+10 passed \(10\)',t)and re.search(r'Tests\s+135 passed \(135\)',t)
 assert not l('floorpoint-dirty-1314-app-tsc.log')and not l('floorpoint-dirty-1314-node-tsc.log')
 f=j('floorpoint-dirty-1314-build-off-proof.json');assert f['terminal']=='OFF_BUILD_8_DIRECT_EXACT_ONLY'and f['source']==PIN['dirty']and f['normalDefaultExact']and len(f['files'])==8
 a=j('asset-read-v2-a0-independent.json');assert a['terminal']=='PASS_EXPECTED_A0_CLOSE_WITNESS_ONLY_ORIGINAL_RUNNER_HOLD_PRESERVED'and a['failedCount']==6 and a['passedCount']==4 and a['otherFailures']==0 and a['originalRunnerHoldPreserved']
 b=j('asset-read-lifecycle-1314-v3-v2-b-stage.json');assert b['terminal']=='SOURCE_STAGE_EXACT_ONLY'and b['source']==PIN['idb']and b['base']==PIN['base']
 q=j('asset-read-lifecycle-1314-v3-v2-b-target.json');assert q['terminal']=='TARGET_PASS_ONLY'and q['actualExit']==0 and q['source']==PIN['idb']
 t=l('asset-read-lifecycle-1314-v3-v2-b-target.log');assert re.search(r'Test Files\s+1 passed \(1\)',t)and re.search(r'Tests\s+10 passed \(10\)',t)
 for kind in ('app-tsc','node-tsc'):
  p=j('asset-read-lifecycle-1314-v3-v2-b-'+kind+'.json');assert p['terminal']==kind.upper()+'_PASS_ONLY'and p['actualExit']==0 and p['source']==PIN['idb']
 for arm in ('a0','b'):
  p=j('asset-read-lifecycle-1314-v3-v2-'+arm+'-builtin16.json');assert p['terminal']=='BUILTIN16_PASS_ONLY'and p['actualExit']==0 and p['actualAssets']==16 and p['A0OriginalRunnerHoldPreserved']
  if arm=='b':assert p['A0BExact']and p['source']==PIN['idb']
  v=P('/tmp/asset-read-lifecycle-1314-v3-v2-'+arm+'-builtin16-actual.json');assert sha(v)==p['actualReceiptSHA'];k=json.loads(v.read_bytes());assert k['terminal']=='PASS_MUGI_BUILTIN16_EXACT_READ_ONLY'and k['assets']==16 and k['dataURLFetches']==16 and k['networkFetches']==k['IDBOpens']==0 and k['nativeUnchanged']
 assert exactbyte(P('/tmp/asset-read-lifecycle-1314-v3-v2-a0-builtin16-actual.json'),P('/tmp/asset-read-lifecycle-1314-v3-v2-b-builtin16-actual.json'))
 # Root separately observed dirty App/Node TSC actual exit0; literal logs exact pinned above.
 return True
def stage():
 predecessor_gates();_,_,i,expect=check_sources();fresh(C);fresh(rec('stage'));assert shutil.disk_usage(C.parent).free>=120*1024*1024
 C.mkdir()
 for k in ('src','assets','scripts'):shutil.copytree(I/k,C/k,symlinks=True,copy_function=shutil.copy2)
 for k in ('vite.config.ts','package.json','package-lock.json','index.html','tsconfig.app.json','tsconfig.node.json','tsconfig.json','README.md'):shutil.copy2(I/k,C/k)
 for k in ('node_modules','docs','evidence','artifacts','public'):
  assert (I/k).is_symlink();(C/k).symlink_to((I/k).resolve(strict=True),target_is_directory=True)
 for k,(old,new)in PIN['dirtyDelta'].items():
  q=C/k;assert q.is_file()and not q.is_symlink()and q.resolve().is_relative_to(C.resolve())and info(q)==old and info(D/k)==new
  q.write_bytes((D/k).read_bytes())
 assert check_sources(True)[3]==expect;predecessor_gates()
 write(rec('stage'),{'terminal':'COMBINED_DIRTY_IDB_1315_PRIVATE_STAGE_EXACT_ONLY','source':PIN['combined'],'base':PIN['base'],'dirty':PIN['dirty'],'idb':PIN['idb'],'pathsDisjoint':True,'sourceDetached':True,'scripts57NoActualWorker':True,'assets301Exact':True,'configUnchanged':True,'adoption':False,'browserActual':False})
def cpu():
 return re.search(r'^Cpus_allowed_list:\s+(\S+)',P('/proc/self/status').read_text(),re.M).group(1).split(',')[0].split('-')[0]
def mem():
 m=int(re.search(r'^MemAvailable:\s+(\d+) kB$',P('/proc/meminfo').read_text(),re.M).group(1));assert m>=4194304,('RESOURCE_HOLD_BEFORE_EXECUTION',m);return m
FLAGS=['VITE_FLOOR_POINT_PLACEMENT_PILOT','VITE_FICTIONAL_PROJECT_CATALOG_CANDIDATE','VITE_WALKTHROUGH_PACKAGE_V4_PRIVATE','VITE_OPENING_LOCATION_PAIRED_DRAWING_V2_PRIVATE']
def env(on=False):
 e=os.environ.copy()
 for k in FLAGS:e.pop(k,None)
 if on:
  for k in FLAGS:e[k]='0'
  e[FLAGS[0]]='1'
 return e
TARGET=['src/lib/floorPointPlacementIntentV1.test.ts','src/AppFloorPointPilot.test.tsx','src/lib/fixtureAutoPlacement.test.ts','src/components/FixturePlacementModeControls.test.tsx','src/components/InspectorBasicPlacementOrder.test.tsx','src/App.test.ts','src/lib/walkthroughPrivateFlagV4.test.ts','src/components/ExportPanelWalkthroughPackageV4.test.ts','src/lib/openingPairPrivateBuildTransformV1.test.ts','src/lib/openingPairPrivateZipV2.test.tsx','src/lib/assetStoreReadLifecycle.test.ts']
def counts(b,w):
 x=re.search(rb'Test Files\s+(\d+) passed \((\d+)\)',b);y=re.search(rb'Tests\s+(\d+) passed \((\d+)\)',b)
 return bool(x and y and int(x[1])==int(x[2])==w[0]and int(y[1])==int(y[2])==w[1])
def prior(t):
 r=json.loads(rec(t).read_bytes());assert r['terminal']==t.upper()+'_PASS_ONLY'and r['source']==PIN['combined']and r['returncode']==0 and r['sourceExact']and r['logSHA']==sha(log(t));return r
def stage_gate():
 predecessor_gates();check_sources(True);r=json.loads(rec('stage').read_bytes());assert r['terminal']=='COMBINED_DIRTY_IDB_1315_PRIVATE_STAGE_EXACT_ONLY'and r['source']==PIN['combined']
def run(t):
 stage_gate()
 want=None
 if t=='target':cmd=['./node_modules/.bin/vitest','run','--maxWorkers=1','--exclude','evidence/**',*TARGET];want=[11,145]
 elif t in ('app-tsc','node-tsc'):prior('target');cmd=['./node_modules/.bin/tsc','--noEmit','-p','tsconfig.app.json'if t=='app-tsc'else'tsconfig.node.json']
 elif t=='full':
  for n in ('target','app-tsc','node-tsc'):prior(n)
  cmd=['npm','test','--','--maxWorkers=1'];want=[500,5039]
 else:raise ValueError(t)
 fresh(log(t));fresh(rec(t));m=mem();cmd=['taskset','-c',cpu(),*cmd]
 with log(t).open('xb')as f:r=subprocess.run(cmd,cwd=C,env=env(),stdout=f,stderr=subprocess.STDOUT)
 raw=log(t).read_bytes();ok=r.returncode==0;checks={}
 try:stage_gate();checks['sourceExact']=True
 except Exception as e:ok=False;checks.update(sourceExact=False,sourceError=str(e))
 if want:good=counts(raw,want);checks.update(expectedCounts=want,exactCounts=good);ok=ok and good
 if t=='full':good=bool(re.search(rb'Documentation links:\s+\d+ indexes checked,\s+0 broken\.',raw));checks['docsNoBroken']=good;ok=ok and good
 write(rec(t),{'terminal':t.upper()+'_PASS_ONLY'if ok else'HOLD','source':PIN['combined'],'returncode':r.returncode,'argv':cmd,'logSHA':H(raw),'MemAvailableKiB':m,**checks,'browserActual':False,'adoption':False})
 if not ok:raise SystemExit(r.returncode or 2)
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('mode',choices=['verify','stage','target','app-tsc','node-tsc','full']);n=p.parse_args().mode
 if n=='verify':
  predecessor_gates();check_sources();print(json.dumps({'terminal':'COMBINED_DIRTY_IDB_1315_VIRTUAL_SOURCE_ONLY','source':PIN['combined'],'dirtyDelta':PIN['dirtyDelta'],'idbDelta':PIN['idbDelta'],'adoption':False},indent=2))
 elif n=='stage':stage()
 else:run(n)
