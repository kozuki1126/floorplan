"""Private immutable W5-1303 staging for MUGI QT-300 support arithmetic only."""
import pathlib,hashlib,os,sys,subprocess,json,shutil
P=pathlib.Path
BASE=P('/tmp/offline-cg-source-w5-default-off-1303-native-mugi')
PAY=P('/tmp/mugi-qt300-source-1303')
ST=P('/tmp/mugi-qt300-support-private-1303')
OUT=P('/tmp/mugi-qt300-support-actual-NEW.json')
LOG=P('/tmp/mugi-qt300-support-actual-NEW.log')
RESULT=P('/tmp/mugi-qt300-support-stage-NEW.json')
EXPECTED=(1303,'05bbf436c4bd5dc25f6b8826ad19ab718eb9848661ca02f0e85e7fa1cc8696f1')
H=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
def oid(p):
 b=p.read_bytes();return hashlib.sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest()
def inv(base):
 fs=sorted(f for f in (base/'src').rglob('*')if f.is_file());z=hashlib.sha256()
 for f in fs:
  b=f.read_bytes();z.update(f.relative_to(base).as_posix().encode()+b'\0'+str(len(b)).encode()+b'\0'+hashlib.sha256(b).hexdigest().encode()+b'\n')
 return len(fs),z.hexdigest()
pins={'src/lib/checkoutSupportPlanningRefV1.ts':'9dae373372e97f9aeddb1655d9a09f594a11adddb2e7958d5e7f9be51f6e2ddc','src/lib/checkoutSupportSnapshotAdapterV1.ts':'adc39b3fc7087a0f8aac7411a06b6e0eb55dca141105669cdefca3f571d2d1b7','src/assets/builtin/storeexpress-61-830-18-1-white-smalltop-open-h1100-v0.1.0-near.glb':'aa53d4ee19006db63b0d1ab9a1fcb8885e37ad247847f936833ec7d4a878e7f2','src/assets/builtin/toshibatec-qt300-15-white-max419-v0.1.1-near.glb':'d3bf40ddd50fe883c67517f370b6a185ecd5739d0d9b474795ac09681354d88c','assets/catalog/storeexpress-61-830-18-1-white-smalltop-open-h1100.json':'1ced967b2bd9c422ff3a211cef5ce7a3a47de4b89379d34b77528d5d6a32f630','assets/catalog/toshibatec-qt300-15-white-max419.json':'d8296ffa5fb91580c86f338f1786bb4d351765ff8ca84b36789d332e21490802','vite.config.ts':'0b8fc4ca9b052d16e043e15c717bfd8df955b142a812923ab1ffb59ad897d880','package.json':'33b31a6c080d951a017c884a384c7fb3aa26b8d8868bfeca867697dcb4599882'}
restore={'mugiCheckoutRefActual.worker.ts':('5f5b7d7203e5e817c055577bc78c1c848fd703bb','23df94d9b8a47014346a2311d994e53eeefc1083d614e71098cb169c3a80f232'),'vitest.mugi-checkout-reference.config.ts':('b047c8290771f57435551b307515592a8f2d35df',None),'mugi-qt300-staff-reference.json':('cc03d846c396df62906185dbb981cd1f71f13bd7','2fdd9120a45812cbdff9d60e813a4d53345213caf7dbfa4de9534bb0a975dfa0'),'mugi-qt300-lip-negative.json':('1408f899de4d5d86610a0b5d7ebf64ad1db8a844','87ad90701154688b28737bf18750cf63c841a2c47a0ff4fbec2bf734fc84ffbb'),'mugi-qt300-reference-actual.py':('5ae5dabcf689f9de72963a8d16a31991cbfd704d','0e3c3c255e0219e1ee72b30e576e88724aaa0f30eb89a5b11c52c85f56e6bf73')}
def guard():
 assert inv(BASE)==EXPECTED
 assert all(H(BASE/k)==v for k,v in pins.items())
 assert H(P('/tmp/mugi-bl039-link-v1.floorplan.json'))=='fbc1456089b1e93a2f6d0e686b2786abb4cb2ca394bd461a0540d9433307845b'
guard();assert len(sys.argv)==2 and sys.argv[1]in ('--verify','--run')
for k,(o,h)in restore.items():
 p=PAY/k;assert p.is_file()and not p.is_symlink() and oid(p)==o and (h is None or H(p)==h),(k,o)
 if k.endswith('.json') or k.endswith('.py'):
  q=P('/tmp')/k
  if q.exists():assert H(q)==H(p)and not q.is_symlink(),q
if sys.argv[1]=='--verify':
 print(json.dumps(dict(terminal='PASS_MUGI_QT300_PRIVATE_STAGE_PRECHECK_ONLY',source=EXPECTED,restored={k:H(PAY/k)for k in restore}),indent=2));sys.exit(0)
assert not any(p.exists()or p.is_symlink()for p in (ST,OUT,LOG,RESULT))
ST.mkdir();(ST/'scripts/offline-cg').mkdir(parents=True)
# Source/assets/dependencies read-through from frozen stage, never write a source file.
for n in ('src','assets','node_modules','public'):(ST/n).symlink_to(BASE/n,target_is_directory=True)
for n in ('vite.config.ts','package.json','package-lock.json','tsconfig.json','tsconfig.app.json','tsconfig.node.json','index.html'):shutil.copyfile(BASE/n,ST/n)
for n in restore:
 src=PAY/n
 if n.endswith('.ts'):q=ST/'scripts/offline-cg'/n;shutil.copyfile(src,q)
 else:
  q=P('/tmp')/n
  if not q.exists():shutil.copyfile(src,q)
 assert H(src)==H(q)
assert inv(ST)==EXPECTED and all(H(ST/n)==v for n,v in pins.items())
env=os.environ.copy()
for n in ('VITE_FLOOR_POINT_PLACEMENT_PILOT','VITE_FICTIONAL_PROJECT_CATALOG_CANDIDATE','VITE_WALKTHROUGH_PACKAGE_V4_PRIVATE'):env.pop(n,None)
env['MUGI_CHECKOUT_REF_RECEIPT']=str(OUT)
cmd=['node','node_modules/vitest/vitest.mjs','run','--config','scripts/offline-cg/vitest.mugi-checkout-reference.config.ts']
with LOG.open('xb')as f:rc=subprocess.run(cmd,cwd=ST,env=env,stdout=f,stderr=subprocess.STDOUT).returncode
guard();assert inv(ST)==EXPECTED and all(H(ST/n)==v for n,v in pins.items())
# Only a zero actual runner + fresh nonempty JSON counts as terminal. Parent independently checks literal content before CG.
r=dict(terminal='PASS_MUGI_QT300_PRIVATE_SUPPORT_WORKER_EXECUTED_RECEIPT_REVIEW_REQUIRED' if rc==0 and OUT.is_file()and OUT.stat().st_size>0 else 'HOLD_MUGI_QT300_PRIVATE_SUPPORT_WORKER',actualExit=rc,sourceInventoryBeforeAfter=EXPECTED,sourcePins=pins,workerGit=restore['mugiCheckoutRefActual.worker.ts'][0],logSha=H(LOG),receiptSha=H(OUT)if OUT.is_file()else None,privateStage=str(ST),nativeMutation=False,physicalAdmission=False)
if OUT.is_file():json.loads(OUT.read_text())
RESULT.write_text(json.dumps(r,indent=2,sort_keys=True)+'\n');print(json.dumps(r,indent=2));sys.exit(0 if r['terminal'].startswith('PASS')else 2)
