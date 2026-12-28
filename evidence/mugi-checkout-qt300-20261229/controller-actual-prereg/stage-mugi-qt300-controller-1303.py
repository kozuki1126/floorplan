"""Private real-MUGI controller actual worker stage, exact adopted quarter-turn source."""
import pathlib,hashlib,sys,os,subprocess,json,shutil
P=pathlib.Path
B=P('/tmp/floorpoint-quarterturn-1303-private')
S=P('/tmp/mugi-qt300-controller-private-1303')
D=P('/tmp/mugi-qt300-controller-source-1303')
R=P('/tmp/mugi-qt300-controller-actual-NEW.json')
L=P('/tmp/mugi-qt300-controller-actual-NEW.log')
M=P('/tmp/mugi-qt300-controller-stage-NEW.json')
H=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
def oid(p):
 b=p.read_bytes();return hashlib.sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest()
def inv(base):
 fs=sorted(f for f in(base/'src').rglob('*')if f.is_file());z=hashlib.sha256()
 for f in fs:
  b=f.read_bytes();z.update(f.relative_to(base).as_posix().encode()+b'\0'+str(len(b)).encode()+b'\0'+hashlib.sha256(b).hexdigest().encode()+b'\n')
 return [len(fs),z.hexdigest()]
expected=[1303,'fcb6685f6591fca3d95ab2ce484141ede8c6428ed85138764e427ed650f99641']
pins={'src/App.tsx':'cd8da255c69ba9b52154ab36572d6972724e5e61ba2eac42a0bface2bcc37601','src/lib/checkoutSupportPlanningRefV1.ts':'9dae373372e97f9aeddb1655d9a09f594a11adddb2e7958d5e7f9be51f6e2ddc','src/lib/checkoutSupportSnapshotAdapterV1.ts':'adc39b3fc7087a0f8aac7411a06b6e0eb55dca141105669cdefca3f571d2d1b7','src/components/CheckoutSupportReferenceSession.tsx':'9ac16f5cfccb8a6a6a88b716d3fbcbc6df039b7a4006684972b7b3ea02682537','src/components/CheckoutSupportPlanningReferencePanel.tsx':'1941fb0a3c773fbf0b3bbcd1d7e00ef1cb6bd590e00245c1373593df96a279fb','src/lib/builtinAssets.ts':'379bd089d9e70086f924d68a82351277479cddc68f0323b985f28848d2f1c733','src/lib/exporters.ts':'62ee292e9acf79429ff202af4dfd98e4ebde30bf8df4d444a5edb27c32c2047d','src/assets/builtin/storeexpress-61-830-18-1-white-smalltop-open-h1100-v0.1.0-near.glb':'aa53d4ee19006db63b0d1ab9a1fcb8885e37ad247847f936833ec7d4a878e7f2','src/assets/builtin/toshibatec-qt300-15-white-max419-v0.1.1-near.glb':'d3bf40ddd50fe883c67517f370b6a185ecd5739d0d9b474795ac09681354d88c','assets/catalog/storeexpress-61-830-18-1-white-smalltop-open-h1100.json':'1ced967b2bd9c422ff3a211cef5ce7a3a47de4b89379d34b77528d5d6a32f630','assets/catalog/toshibatec-qt300-15-white-max419.json':'d8296ffa5fb91580c86f338f1786bb4d351765ff8ca84b36789d332e21490802','vite.config.ts':'0b8fc4ca9b052d16e043e15c717bfd8df955b142a812923ab1ffb59ad897d880','package.json':'33b31a6c080d951a017c884a384c7fb3aa26b8d8868bfeca867697dcb4599882'}
src={'mugiQt300ControllerActual.worker.ts':('b7939a93076f6b833ae61874018c62812232d522','101279c083846efd4b2b0aec8bfacd2c2e7634eb9b082e250a92a8457d54db58'),'vitest.mugi-qt300-controller.config.ts':('d63ff150015c4abf1b1e26e3e6db41344a9fff49','2f34e7d6c8189f1bbe527c94fdff2683b01c9e5b1470b5ad302cc1553d93b74c')}
def guard(r):
 assert inv(r)==expected,(r,inv(r))
 assert all(H(r/k)==v for k,v in pins.items())
 assert H(P('/tmp/mugi-bl039-link-v1.floorplan.json'))=='fbc1456089b1e93a2f6d0e686b2786abb4cb2ca394bd461a0540d9433307845b'
guard(B)
assert len(sys.argv)==2 and sys.argv[1]in('--verify','--run')
for n,(o,h)in src.items():assert (D/n).is_file() and not(D/n).is_symlink()and oid(D/n)==o and H(D/n)==h
if sys.argv[1]=='--verify':
 print(json.dumps(dict(terminal='PASS_MUGI_QT300_CONTROLLER_PRIVATE_PRECHECK_ONLY',source=expected,pins=pins,worker=src),indent=2));sys.exit(0)
assert not any(x.exists()or x.is_symlink()for x in(S,R,L,M))
S.mkdir();(S/'scripts/offline-cg').mkdir(parents=True)
for n in ('src','assets','node_modules','public'):(S/n).symlink_to(B/n,target_is_directory=True)
for n in ('vite.config.ts','package.json','package-lock.json','tsconfig.json','tsconfig.app.json','tsconfig.node.json','index.html'):shutil.copyfile(B/n,S/n)
for n,(_,h)in src.items():
 shutil.copyfile(D/n,S/'scripts/offline-cg'/n);assert H(S/'scripts/offline-cg'/n)==h
guard(S)
env=os.environ.copy()
for n in ('VITE_FLOOR_POINT_PLACEMENT_PILOT','VITE_FICTIONAL_PROJECT_CATALOG_CANDIDATE','VITE_WALKTHROUGH_PACKAGE_V4_PRIVATE'):env.pop(n,None)
env['MUGI_QT300_CONTROLLER_RECEIPT']=str(R)
cmd=['node','node_modules/vitest/vitest.mjs','run','--config','scripts/offline-cg/vitest.mugi-qt300-controller.config.ts']
with L.open('xb')as f:rc=subprocess.run(cmd,cwd=S,env=env,stdout=f,stderr=subprocess.STDOUT).returncode
guard(B);guard(S)
actual=None
if R.is_file():actual=json.loads(R.read_text())
ok=rc==0 and actual is not None and actual['terminal']=='PASS_MUGI_QT300_CURRENT_SNAPSHOT_CONTROLLER_REAL_BUILTIN_REFERENCE_ONLY'
m=dict(terminal='PASS_MUGI_QT300_PRIVATE_CONTROLLER_EXECUTED'if ok else'HOLD_MUGI_QT300_PRIVATE_CONTROLLER',actualExit=rc,sourceBeforeAfter=expected,pins=pins,worker=src,receiptSHA=H(R)if actual else None,logSHA=H(L),privateStage=str(S),actualBrowser=False,nativeMutation=False)
M.write_text(json.dumps(m,indent=2,sort_keys=True)+'\n');print(json.dumps(m,indent=2));sys.exit(0 if ok else 2)
