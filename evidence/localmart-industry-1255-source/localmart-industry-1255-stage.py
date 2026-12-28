#!/usr/bin/env python3
"""LOCAL MART 1255 source-only requalification staging. No worker/build/render."""
import pathlib,hashlib,json,sys,shutil
P=pathlib.Path;R=P('/workspace/scratch/ccdb7c42ce26/floorplan-recovered-repo');OLD=P('/tmp/offline-cg-source-localmart-1226-raw');OUT=P('/tmp/offline-cg-source-localmart-industry-1255')
N=R/'evidence/fictional-retail-tenant-convenience-20261227/localmart.floorplan.json';NATIVE='c386f9cf7ae453360be704bf6ed663dd489e4d9380c2030c9fa6ed41715988c0';CAN='71c0b53f8dfe0a62960cdffbc367381b9b32fcc7e16e83951a697e21097ac068'
OLDPIN='7e1015248c99e6cfac7ca9e8b62042c447e33e1e5d850673be0eeea2a579aa07';PIN='f128aef2c3f0b6df2e03bab15e7899454b630177875e9ac5304a76b509d0d1eb';ALG='sorted-src-path-NUL-size-NUL-sha256-LF-v1'
P0=P('/tmp/offline-cg-result-localmart-phase0-industry-1255');RAW=P('/tmp/offline-cg-result-localmart-raw-industry-1255');OP0=P('/tmp/offline-cg-result-localmart-phase0-v1');ORAW=P('/tmp/offline-cg-result-localmart-raw-a0-v1')
H=lambda b:hashlib.sha256(b).hexdigest()
def inv(r):
 h=hashlib.sha256();n=0
 for p in sorted((r/'src').rglob('*'),key=lambda p:p.relative_to(r).as_posix()):
  assert not p.is_symlink()
  if p.is_file():
   b=p.read_bytes();n+=1;h.update((p.relative_to(r).as_posix()+chr(0)+str(len(b))+chr(0)+H(b)+chr(10)).encode())
 return {'files':n,'sha256':h.hexdigest(),'algorithm':ALG}
I={'files':1255,'sha256':PIN,'algorithm':ALG};OI={'files':1226,'sha256':OLDPIN,'algorithm':ALG}
assert inv(R)==I and inv(OLD)==OI and len(N.read_bytes())==40326 and H(N.read_bytes())==NATIVE
S='scripts/offline-cg/'
names={'localmartPhase0Import.worker.ts':'bb6dce178062060785ebc607b6bc5274ce6738a193cbabb272881497790dd162','localmartPhase0Supervisor.mjs':'c37734840c053c089993aabf1efb77f15e34a97ea20cd034060d4334edff728d','localmartRawDiscovery.worker.ts':'0537e58b2c86c8ba32bbbf85dc6146496bf0578f5dfce71791a7cdbaf8a77781','localmartRawSupervisor.mjs':'5827047928793a198f5b94f27ee20d015ae728e1c16cf05fcbd83f23d6c99c5a','vitest.localmart-phase0.config.ts':'3e2db8c328b31e04e37a80d1046b99e8621a3716cc1c1a703fa95272b09d398a','vitest.localmart-raw.config.ts':'e583a2067dab396a0dcc5394338aa35448099b51eb4ce73ffb2171195c013353'}
def old(n):
 b=(OLD/S/n).read_bytes();assert H(b)==names[n];return b.decode()
def rep(t,a,b):
 assert t.count(a)==1,(a,t.count(a));return t.replace(a,b)
def base(t,root):
 return rep(rep(rep(t,root,str(OUT)),OLDPIN,PIN),'sourceInventory.files===1226','sourceInventory.files===1255')
def write(n,t):
 p=OUT/S/n;assert not p.exists();p.write_bytes(t.encode());return H(p.read_bytes())
def phase0check():
 m=json.loads((P0/'manifest.json').read_bytes());mh=H((P0/'manifest.json').read_bytes());r=(P0/'worker/receipt.json').read_bytes();a=(OP0/'worker/receipt.json').read_bytes()
 assert H(a)=='217cb93ad25025d2dd92f4b1b40bce816b8939ef67a0d78343ea878124a68e34'
 assert m['sourceRoot']==str(OUT) and m['sourceInventory']==I and m['nativeSha']==NATIVE and m['native']==str(N) and m['outputDir']==str(P0)
 assert m['workerSha']==H((OUT/S/'localmartPhase0Import.worker.ts').read_bytes()) and m['configSha']==names['vitest.localmart-phase0.config.ts']
 x=json.loads(a);y=json.loads(r);assert x['sourceInventory']==OI and x['manifestSha']==H((OP0/'manifest.json').read_bytes())
 x['sourceInventory']=I;x['manifestSha']=mh
 assert x==y and y['terminal']=='LOCALMART_PHASE0_NATIVE_IMPORT_PASS_ONLY' and y['canonicalSha']==CAN and y['importPass']==21 and y['fixtureTriangles']==46066
 # Also require exact raw receipt bytes after only three literal source/manifest substitutions.
 t=a.decode();t=rep(t,'"files": 1226','"files": 1255');t=rep(t,OLDPIN,PIN);t=rep(t,json.loads(a)['manifestSha'],mh);assert r==t.encode()
 assert (P0/'worker/canonical-source.json').read_bytes()==(OP0/'worker/canonical-source.json').read_bytes() and H((P0/'worker/canonical-source.json').read_bytes())==CAN
 sp=(P0/'supervisor.json').read_bytes();su=json.loads(sp);assert su['terminal']=='LOCALMART_PHASE0_SUPERVISOR_PASS_ONLY' and su['workerReceiptSha']==H(r) and su['sourceInventory']==su['sourceAfter']==I and su['manifestSha']==mh and su['workerExit']=={'code':0,'signal':None,'interrupted':None}
 return H(r),H(sp)
mode=sys.argv[1];assert len(sys.argv)==2
if mode=='stage':
 assert not OUT.exists()
 OUT.mkdir()
 for n in ('README.md','index.html','package.json','package-lock.json','tsconfig.app.json','tsconfig.json','tsconfig.node.json','vite.config.ts'):shutil.copy2(R/n,OUT/n)
 for n in ('assets','artifacts','docs','evidence','node_modules','public'):(OUT/n).symlink_to((OLD/n).resolve(),target_is_directory=True)
 shutil.copytree(R/'src',OUT/'src',symlinks=True);shutil.copytree(R/'scripts',OUT/'scripts',symlinks=True)
 assert not (OUT/'dist').exists() and inv(OUT)==I
 w=base(old('localmartPhase0Import.worker.ts'),'/tmp/offline-cg-source-localmart-1226-compact');wh=write('localmartPhase0Import.worker.ts',w)
 su=base(old('localmartPhase0Supervisor.mjs'),'/tmp/offline-cg-source-localmart-1226-compact');su=rep(su,names['localmartPhase0Import.worker.ts'],wh);sh=write('localmartPhase0Supervisor.mjs',su)
 cfg=write('vitest.localmart-phase0.config.ts',old('vitest.localmart-phase0.config.ts'));assert cfg==names['vitest.localmart-phase0.config.ts']
 print(json.dumps({'terminal':'SOURCE_1255_LOCALMART_PHASE0_STAGE_ONLY','source':I,'stage':str(OUT),'workerSha':wh,'supervisorSha':sh,'configSha':cfg,'phase0Output':str(P0),'actualWorkerRun':False},indent=2))
elif mode=='bind-phase1':
 assert inv(OUT)==I;rh,sh=phase0check()
 w=base(old('localmartRawDiscovery.worker.ts'),'/tmp/offline-cg-source-localmart-1226-raw')
 w=rep(rep(w,'217cb93ad25025d2dd92f4b1b40bce816b8939ef67a0d78343ea878124a68e34',rh),'21d04e8b322a5b0fd556e1d8ab2bee03c2331a25eac4f327f88a5b52e4fecac0',sh);wh=write('localmartRawDiscovery.worker.ts',w)
 su=base(old('localmartRawSupervisor.mjs'),'/tmp/offline-cg-source-localmart-1226-raw')
 su=rep(rep(rep(rep(su,'/tmp/offline-cg-result-localmart-phase0-v1',str(P0)),names['localmartRawDiscovery.worker.ts'],wh),'217cb93ad25025d2dd92f4b1b40bce816b8939ef67a0d78343ea878124a68e34',rh),'21d04e8b322a5b0fd556e1d8ab2bee03c2331a25eac4f327f88a5b52e4fecac0',sh);suh=write('localmartRawSupervisor.mjs',su)
 cfg=write('vitest.localmart-raw.config.ts',old('vitest.localmart-raw.config.ts'));assert cfg==names['vitest.localmart-raw.config.ts']
 print(json.dumps({'terminal':'SOURCE_1255_LOCALMART_PHASE1_BOUND_AFTER_EXACT_PHASE0','source':I,'phase0ReceiptSha':rh,'phase0SupervisorSha':sh,'workerSha':wh,'supervisorSha':suh,'configSha':cfg,'rawOutput':str(RAW),'actualRawRun':False},indent=2))
elif mode=='compare':
 assert inv(OUT)==I;rh,sh=phase0check()
 s=json.loads((RAW/'supervisor.json').read_bytes());a=(ORAW/'worker/receipt.json').read_bytes();b=(RAW/'worker/receipt.json').read_bytes();x=json.loads(a);y=json.loads(b);m=(RAW/'manifest.json').read_bytes();mm=json.loads(m)
 assert mm['sourceRoot']==str(OUT) and mm['sourceInventory']==I and mm['phase0ReceiptSha']==rh and mm['phase0SupervisorSha']==sh and mm['outputDir']==str(RAW) and mm['nativeSha']==NATIVE and mm['arm']=='A0'
 assert s['terminal']=='LOCALMART_PHASE1_SUPERVISOR_RAW_DISCOVERY_ONLY' and s['sourceInventory']==s['sourceAfter']==I and s['workerReceiptSha']==H(b) and s['manifestSha']==H(m) and s['workerExit']=={'code':0,'signal':None,'interrupted':None}
 assert x['sourceInventory']==OI and x['phase0ReceiptSha']=='217cb93ad25025d2dd92f4b1b40bce816b8939ef67a0d78343ea878124a68e34'
 oldmh=x['manifestSha'];x['sourceInventory']=I;x['phase0ReceiptSha']=rh;x['manifestSha']=H(m)
 assert x==y and y['terminal']=='LOCALMART_PHASE1_RAW_DISCOVERY_ONLY_NOT_ADMITTED'
 t=a.decode();t=rep(t,'"files": 1226','"files": 1255');t=rep(t,OLDPIN,PIN);t=rep(t,oldmh,H(m));t=rep(t,'217cb93ad25025d2dd92f4b1b40bce816b8939ef67a0d78343ea878124a68e34',rh);assert b==t.encode()
 g=(RAW/'worker/offline-diagnostic.glb').read_bytes();assert g==(ORAW/'worker/offline-diagnostic.glb').read_bytes() and H(g)=='5158e3c69ebd9ab2c08adc28e720efc1a5e73ed304c815fc4c4737d6619c468b'
 print(json.dumps({'terminal':'LOCALMART_1255_CURRENT_RAW_REQUALIFICATION_PASS_ONLY','source':I,'nativeSha':NATIVE,'canonicalSha':CAN,'glbSha256':H(g),'glbBytes':len(g),'priorReceiptSha':H(a),'newReceiptSha':H(b),'phase0ReceiptSha':rh,'phase0SupervisorSha':sh,'onlyReceiptDifferences':['manifestSha','sourceInventory','phase0ReceiptSha'],'fixtures':21,'assets':10,'rendererAdmission':False,'browserAdmission':False,'videoAdmission':False},indent=2))
else:raise ValueError(mode)
