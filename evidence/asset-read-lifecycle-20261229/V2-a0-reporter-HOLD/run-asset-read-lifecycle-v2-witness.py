"""Exact adopted V3 asset-read candidate actual target runner; root-only grant."""
import argparse,pathlib,hashlib,json,re,os,subprocess,shutil,sys
P=pathlib.Path;sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest();H=lambda b:hashlib.sha256(b).hexdigest()
p=argparse.ArgumentParser();p.add_argument('arm',choices=['a0','b']);p.add_argument('step',choices=['target','builtin16','app-tsc','node-tsc','full','off']);a=p.parse_args()
prefix='/tmp/asset-read-lifecycle-1314-v3-v2-'+a.arm;S=P(prefix);A=P('/tmp/1314-v3-root-adoption-proof.json')
assert sha(A)=='4df113f8cb2569d1ac389529a72267036aaba62e7bbca2f162cfd4bd792abb84'
ad=json.loads(A.read_text());assert ad['commit']=='678b209bb9f852fb5be57e1ad158ec31a4aefcff' and ad['raw4Verified']and ad['defaultOff8Exact']
expected=[1315,'dc07dc169e075719485d64b93f3859b18b555e65c98b248bb7beae924104874e'if a.arm=='a0'else'12e35f988ccd4ede145d4f9e2975e16696185446fb17f2669dade5dbdb17c6fe']
def inv(root,k):
 rows={f.relative_to(root).as_posix():[f.stat().st_size,sha(f)]for f in(root/k).rglob('*')if f.is_file()}
 return [len(rows),H(''.join(f'{k}\0{v[0]}\0{v[1]}\n'for k,v in sorted(rows.items())).encode())]
# Preserve prior genuine V1 oracle HOLD and original runtime candidate pins.
assert sha(P('/tmp/asset-read-lifecycle-1314-v3-a0-target.json'))=='3a092232ba4af2ba1fe8da1f7e4dc38d695fef097796cbc5e66851927505ea9b'
assert sha(P('/tmp/asset-read-lifecycle-1314-v3-a0-target.log'))=='22cf6b49f66267db817003401ccaee179d0c00210b17de0b81148325e48d6de6'
def check():
 v=json.loads(P(prefix+'-stage.json').read_text());assert v['terminal']=='SOURCE_STAGE_EXACT_ONLY'and v['source']==expected and v['sourceExact'] and v['adoption']is False
 assert inv(S,'src')==expected and inv(S,'scripts')==[57,'958542429e0a79d4a3d9bc5582075e2b1dadfc88e023967466082ca4e57ab1fe']and inv(S,'assets')==[301,'34ba6ef4ebdd1de247957e28ee116e575017f351dfac2ed9cb36fc0d51df1e28']
 assert sha(S/'vite.config.ts')=='57f67251a0bba70e11c72aeb8eef7a4d31059155478185754b6b1614f87f1354'
 assert sha(S/'src/lib/assetStore.ts')==('361ae5c36aaf245aba70b9d8df5758989c671d7659746f508fb1aac371deaca9'if a.arm=='a0'else'fcf8743d02ecc1ddb889acdbf227f705d287f559ba8650dc1412decdd0f639e4')and sha(S/'src/lib/assetStoreReadLifecycle.test.ts')=='b746a3b84449dc74befd9956353462ef870100470240a0f27329d80a9d9eff7d'
def fresh(x):assert not os.path.lexists(x),str(x)
def rec(step):return P(prefix+'-'+step+'.json')
def log(step):return P(prefix+'-'+step+'.log')
def prev(step,term):
 q=json.loads(rec(step).read_text());assert q['terminal']==term and q['source']==expected and q['sourceExact']and sha(log(step))==q['logSHA'];return q
def mem():
 n=int(re.search(r'^MemAvailable:\s+(\d+) kB$',P('/proc/meminfo').read_text(),re.M).group(1));assert n>=4194304,('memory gate',n);return n
def env():
 e=os.environ.copy()
 for k in('VITE_WALKTHROUGH_PACKAGE_V4_PRIVATE','VITE_FLOOR_POINT_PLACEMENT_PILOT','VITE_FICTIONAL_PROJECT_CATALOG_CANDIDATE','VITE_OPENING_LOCATION_PAIRED_DRAWING_V2_PRIVATE','NODE_OPTIONS'):e.pop(k,None)
 return e
def expected_a0_witness():
 # Preserve original V2 runner HOLD. Independent read-only witness ties grouped
 # omitted reporter excerpt to exact source line/column and all six close failures.
 w=P('/tmp/asset-read-v2-a0-independent.json');q=P('/tmp/asset-read-lifecycle-1314-v3-v2-a0')
 assert sha(w)=='fef3f6a60ec91d82fb7ca3e3c0387618f2b5a4149cb6d7bf40ed0ef2780c0bbe'
 v=json.loads(w.read_text());assert v['terminal']=='PASS_EXPECTED_A0_CLOSE_WITNESS_ONLY_ORIGINAL_RUNNER_HOLD_PRESERVED'and v['source']==[1315,'dc07dc169e075719485d64b93f3859b18b555e65c98b248bb7beae924104874e']
 assert sha(P(str(q)+'-target.json'))==v['actualTargetHoldSHA']=='0bfcdb09deb6ec5761ea2502743342d01c31d21f96930218266e6e752a3f971d'
 assert sha(P(str(q)+'-target.log'))==v['actualTargetLogSHA']=='13ea7781cc8f8ef82adb7efc73392f0302669408fa18ce466e89c045958defcd'
 assert sha(P(str(q)+'-stage.json'))==v['actualStageSHA'] and sha(q/'src/lib/assetStoreReadLifecycle.test.ts')==v['testSourceSHA'] and sha(q/'src/lib/assetStore.ts')==v['oldRuntimeSHA']
 assert inv(q,'src')==v['source'] and v['failedCount']==6 and len(v['failed'])==6 and v['passedCount']==4 and v['otherFailures']==0 and v['actualExit']==1 and v['location']['line']==48 and v['location']['column']==133 and v['location']['closeExpectColumn']==117 and v['originalRunnerHoldPreserved'] and v['actualTestRerun']is False
 return sha(w)
# No A0 rerun; only the independent witness handles this deliberate expected baseline.
assert not (a.arm=='a0'and a.step=='target'),'V2 original A0 target already captured; no rerun'
witnessSHA=expected_a0_witness()
check();n=mem();fresh(rec(a.step));fresh(log(a.step));cwd=S;e=env();post=None
if a.step=='target':
 cmd=['node','node_modules/vitest/vitest.mjs','run','--maxWorkers=1','src/lib/assetStoreReadLifecycle.test.ts']
elif a.step=='builtin16':
 if a.arm=='b':prev('target','TARGET_PASS_ONLY')
 else:assert expected_a0_witness()==witnessSHA
 D=P('/tmp/asset-read-lifecycle-builtin16-payload');cwd=P(prefix+'-builtin16-private');o=P(prefix+'-builtin16-actual.json');fresh(cwd);fresh(o);cwd.mkdir();(cwd/'scripts/offline-cg').mkdir(parents=True)
 for k in ('src','assets','node_modules','public'):(cwd/k).symlink_to(S/k,target_is_directory=True)
 for k in('vite.config.ts','package.json','package-lock.json','tsconfig.json','tsconfig.app.json','tsconfig.node.json','index.html'):shutil.copyfile(S/k,cwd/k)
 for k,h in {'assetReadBuiltin16Actual.worker.ts':'b426fd0ad007c4e49b91496afdc69b2c81e703cc1973460647175fa8cc7df630','vitest.asset-read-builtin16.config.ts':'4c9b6c8ffc8ad1d4c743f0e7390f5209441a0f1c297e84ba1cf2e05d9152d3ce'}.items():
  assert sha(D/k)==h;shutil.copyfile(D/k,cwd/'scripts/offline-cg'/k)
 e['ASSET_READ_BUILTIN16_RECEIPT']=str(o);cmd=['node','node_modules/vitest/vitest.mjs','run','--config','scripts/offline-cg/vitest.asset-read-builtin16.config.ts']
 def post():
  q=json.loads(o.read_text());assert q['terminal']=='PASS_MUGI_BUILTIN16_EXACT_READ_ONLY'and q['assets']==16 and len(q['receipts'])==16 and q['dataURLFetches']==16 and q['IDBOpens']==q['networkFetches']==0 and q['nativeUnchanged']
  if a.arm=='b':assert o.read_bytes()==P('/tmp/asset-read-lifecycle-1314-v3-v2-a0-builtin16-actual.json').read_bytes()
  return dict(actualReceiptSHA=sha(o),actualAssets=16,A0BExact=a.arm=='b')
elif a.step in ('app-tsc','node-tsc'):
 assert a.arm=='b';prev('target','TARGET_PASS_ONLY');cmd=['./node_modules/.bin/tsc','--noEmit','-p','tsconfig.'+a.step.split('-')[0]+'.json']
elif a.step=='full':
 assert a.arm=='b'
 for k in ('target','builtin16','app-tsc','node-tsc'):prev(k,k.upper()+'_PASS_ONLY')
 cmd=['npm','test','--','--maxWorkers=1']
elif a.step=='off':
 assert a.arm=='b';prev('full','FULL_PASS_ONLY');d=P(prefix+'-dist-off');fresh(d);assert shutil.disk_usage('/tmp').free>=120*1024*1024;cmd=['./node_modules/.bin/vite','build','--outDir',str(d)]
 def post():
  ref=P('/tmp/opening-pair-private-ui-1314-v3-dist-off');keys={f.relative_to(ref).as_posix()for f in ref.rglob('*')if f.is_file()};now={f.relative_to(d).as_posix()for f in d.rglob('*')if f.is_file()};assert keys==now and len(keys)==8
  assert all((d/k).read_bytes()==(ref/k).read_bytes()for k in keys if k!='index.html')and(d/'index.html').read_bytes()!=(ref/'index.html').read_bytes()
  return dict(sevenStaticExact=True,runtimeIndexChanged=True,dist=str(d),files={k:[(d/k).stat().st_size,sha(d/k)]for k in sorted(keys)})
argv=['taskset','-c',str(min(os.sched_getaffinity(0)))]+cmd
with log(a.step).open('xb')as f:rc=subprocess.run(argv,cwd=cwd,env=e,stdout=f,stderr=subprocess.STDOUT).returncode
raw=log(a.step).read_bytes();plain=re.sub(rb'\x1b\[[0-?]*[ -/]*[@-~]',b'',raw);ok=rc==0;term=a.step.upper()+'_PASS_ONLY';checks={}
try:
 check();checks['sourceExact']=True
 if a.step=='target':
  if a.arm=='a0':
   names=['request-error','transaction-abort','transaction-throw','store-throw','get-throw','request-error-then-abort']
   assert rc!=0 and re.search(rb'Tests\s+6 failed \| 4 passed \(10\)',plain)and re.search(rb'Test Files\s+(?:1 failed)\s*\(1\)',plain)
   assert all((k+' preserves original rejection identity').encode()in plain for k in names)
   assert b'f.close).toHaveBeenCalledTimes(1)'in plain
   term='EXPECTED_BASELINE_CLOSE_HOLD';ok=True
  else:assert rc==0 and re.search(rb'Test Files\s+1 passed \(1\)',plain)and re.search(rb'Tests\s+10 passed \(10\)',plain)
 elif a.step=='builtin16':assert rc==0 and re.search(rb'Tests\s+1 passed \(1\)',plain)
 elif a.step=='full':assert rc==0 and re.search(rb'Test Files\s+500 passed \(500\)',plain)and re.search(rb'Tests\s+5038 passed \(5038\)',plain)and re.search(rb'Documentation links:\s+\d+ indexes checked,\s+0 broken\.',plain)
 if post:checks.update(post())
except Exception as ex:ok=False;checks['gateError']=repr(ex)
r=dict(terminal=term if ok else'HOLD',source=expected,arm=a.arm,actualExit=rc,argv=argv,cwd=str(cwd),MemAvailableKiB=n,logSHA=H(raw),logBytes=len(raw),**checks,adoption=False,actualBrowser=False,A0IndependentWitnessSHA=witnessSHA,A0OriginalRunnerHoldPreserved=True)
rec(a.step).write_text(json.dumps(r,indent=2,sort_keys=True)+'\n');print(json.dumps(r,indent=2));sys.exit(0 if ok else 2)
