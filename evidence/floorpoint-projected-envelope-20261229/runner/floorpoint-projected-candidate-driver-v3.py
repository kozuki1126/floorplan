"""Floor-point projected-axis candidate source-only driver, root grant each step."""
import pathlib,hashlib,json,os,sys,re,shutil,subprocess,argparse
P=pathlib.Path;H=lambda b:hashlib.sha256(b).hexdigest();sha=lambda p:H(p.read_bytes())
G=lambda b:hashlib.sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest()
PAY=P('/tmp/floorpoint-projected-candidate-payload')
MODEL={
 '1309':dict(base='/tmp/opening-drawing-six-quarterturn-1309-full-v2-private',old=[1309,'dfc3eb0e8bf34c01368612b0151bc740aebc6a08525eecf9ef2930e1c4e7e430'],new=[1310,'c01a823dd2ce919b4d9952d873a33317d2dc8468f0d672698ce79c2801d83e84'],config='0b8fc4ca9b052d16e043e15c717bfd8df955b142a812923ab1ffb59ad897d880',full=[498,5024],baseFull=[497,5021],commit='f09af787e580883ed0a3805552b20eaba297c405'),
 '1314':dict(base='/tmp/opening-pair-private-ui-1314-v3-private',old=[1314,'7fbb0ac2030a53a36052f594c5d1fcc62d0485fe9f94f49fdd611e9d93632795'],new=[1315,'9fdc91709de699e6046da402bb586a35e2ff4eb5dee11e7bfa591302ca735b44'],config='57f67251a0bba70e11c72aeb8eef7a4d31059155478185754b6b1614f87f1354',full=[500,5031],baseFull=[499,5028],commit=None)}
FILES={
 'src/components/FloorPointPlacementPilotControls.tsx':([6138,'d3f3011ef2e97bc54d40a9060fb40f18f838f8a22607f9c34ca43cacc93ceddc','561fa722cbc917b1b78a3c482047b12865b9a8b1'],[8132,'be2f968b984201f915883e56a3036206214351ddb2b5c1ec2c381361af3333e9','3b9b90893ae7bf4e88ae6297426182dc1a58afd0']),
 'src/components/FloorPointProjectedEnvelope.test.tsx':(None,[9126,'15af46e139e7309a325487b0c3cbe04c2eb697de97f5323f8cfd01c369a9eab8','e154ef647cf3d3d6b76c7c903ba442f301515619'])}
WORK={'floorPointProjectedActual.worker.ts':[7266,'45e5f67141ac4f7ddf415fe2ab9b44ffefe6a39d9f58d635ae5a430fa93e99a0','e5b0ba0efa503e54e785f12252cfed84e4631037'],'vitest.floorpoint-projected-actual.config.ts':[268,'65e96c24315403e3d4d1f7d191e8c422a01de65682a0c2ff80a5ad3b4f70f30b','1a312abe1371899879df3c1dc8a3d0af877970a2']}
CFG=['vite.config.ts','package.json','package-lock.json','tsconfig.json','tsconfig.app.json','tsconfig.node.json','index.html','README.md']
LINKS=['node_modules','public','evidence','docs','artifacts']
ARMS=['historical','p0','active','passive']
p=argparse.ArgumentParser();p.add_argument('base',choices=['1314']);p.add_argument('step',choices=['verify','stage','target','app-tsc','node-tsc','docs','full','off','floor-on','native']);p.add_argument('--adoption-proof');a=p.parse_args()
M=MODEL[a.base];B=P(M['base']);PREFIX=P('/tmp/floorpoint-projected-'+str(M['new'][0])+'-v3');S=P(str(PREFIX)+'-normal');ACT=P(str(PREFIX)+'-native-private')
def fresh(p):assert not os.path.lexists(p),str(p)
def info(p):
 b=p.read_bytes();return [len(b),H(b),G(b)]
def rows(r,k):
 return {f.relative_to(r).as_posix():[f.stat().st_size,sha(f)]for f in (r/k).rglob('*')if f.is_file()}
def fp(d):return [len(d),H(''.join(f'{k}\0{v[0]}\0{v[1]}\n'for k,v in sorted(d.items())).encode())]
def inv(r,k):return fp(rows(r,k))
def checkbase():
 assert inv(B,'src')==M['old'] and sha(B/'vite.config.ts')==M['config']
 assert inv(B,'scripts')==[57,'958542429e0a79d4a3d9bc5582075e2b1dadfc88e023967466082ca4e57ab1fe'] and not any(x.endswith('.actual.test.ts')for x in rows(B,'scripts'))
 assert inv(B,'assets')==[301,'34ba6ef4ebdd1de247957e28ee116e575017f351dfac2ed9cb36fc0d51df1e28']
 assert sha(B/'evidence/fictional-bakery-foodretail-20261227/food-retail.project.json')=='1b7fec7027a4beaf35c559b470f0f95e8a6090404cdaffeedb02930ed58a7ddd'
 virtual=rows(B,'src')
 for n,(pre,post)in FILES.items():
  assert not (B/n).exists()if pre is None else info(B/n)==pre
  z=PAY/P(n).name;assert z.is_file()and not z.is_symlink()and info(z)==post
  virtual[n]=post[:2]
 assert fp(virtual)==M['new'];return virtual
def approval():
 if a.base=='1309':return {'commit':M['commit'],'source':M['old'],'rootGrantedCurrentBase':True}
 assert a.adoption_proof,'1314 conditional source may only be verified read-only before real adoption'
 q=P(a.adoption_proof);j=json.loads(q.read_text())
 assert j['terminal']=='ROOT_VERIFIED_ADOPTED_BASE'and j['source']==M['old']and re.fullmatch('[0-9a-f]{40}',j['commit']) and j['branch']=='work/aaa-foundation-20261223'
 assert j['raw4Verified'] is True and j['defaultOff8Exact'] is True
 f=P(j['fullProofPath']);assert sha(f)==j['fullProofSHA'];v=json.loads(f.read_text());assert v['source']==M['old']and v['terminal']=='FULL_PASS_ONLY'and v['actualCounts']==M['baseFull']and v['returncode']==0
 return {'commit':j['commit'],'source':M['old'],'rootAdoptionProofSHA':sha(q)}
def checkstage():
 base=checkbase();assert rows(S,'src')==base and inv(S,'src')==M['new'] and rows(S,'assets')==rows(B,'assets')and rows(S,'scripts')==rows(B,'scripts')
 assert not any(x.endswith('.actual.test.ts')for x in rows(S,'scripts'))
 assert all((S/n).read_bytes()==(B/n).read_bytes()for n in CFG)
 assert all((S/n).is_symlink()and (S/n).resolve(strict=True)==(B/n).resolve(strict=True)for n in LINKS)
 assert all(x.is_file() and not x.is_symlink() and x.resolve().is_relative_to(S.resolve()) for x in(S/'src').rglob('*')if x.is_file())
 for n in FILES:assert info(S/n)==FILES[n][1]
def rec(k):return P(str(PREFIX)+'-'+k+'.json')
def log(k):return P(str(PREFIX)+'-'+k+'.log')
def write(k,v):
 q=rec(k);fresh(q);q.write_text(json.dumps(v,indent=2,sort_keys=True)+'\n');print(json.dumps(v,indent=2),flush=True)
def prev(k):
 q=rec(k);v=json.loads(q.read_text());assert v['terminal']==k.upper()+'_PASS_ONLY' and v['source']==M['new'] and v['returncode']==0 and v['sourceExact'] and sha(log(k))==v['logSHA'];return v
def mem():
 n=int(re.search(r'^MemAvailable:\s+(\d+) kB$',P('/proc/meminfo').read_text(),re.M).group(1));assert n>=4194304,('memory gate',n);return n
def env(mode='off'):
 e=os.environ.copy()
 for n in ('VITE_WALKTHROUGH_PACKAGE_V4_PRIVATE','VITE_FLOOR_POINT_PLACEMENT_PILOT','VITE_FICTIONAL_PROJECT_CATALOG_CANDIDATE','VITE_OPENING_LOCATION_PAIRED_DRAWING_V2_PRIVATE','NODE_OPTIONS'):e.pop(n,None)
 if mode=='floor-on':e['VITE_FLOOR_POINT_PLACEMENT_PILOT']='1'
 return e
def counts(raw):
 r=re.sub(rb'\x1b\[[0-?]*[ -/]*[@-~]',b'',raw)
 m=[]
 for k in (b'Test Files',b'Tests'):
  hits=re.findall(k+rb'\s+(\d+) passed \((\d+)\)',r);assert len(hits)==1,hits
  x,y=map(int,hits[0]);assert x==y;m.append(x)
 return m
def artifacts(d):return {p.relative_to(d).as_posix():[p.stat().st_size,sha(p)]for p in d.rglob('*')if p.is_file()}
def reference(mode):
 proof=P('/tmp/opening-drawing-six-quarterturn-1309-build-'+mode+'.json')
 assert sha(proof)=={'off':'05a95b75f8dc37d26499d8e1eec5012361fe737f7aebb6fb14df1270aa007325','floor-on':'4b80c19eeff9d2d0cdf6f726e6fb804045b314269e5012dec64a506cdb30a82b'}[mode]
 j=json.loads(proof.read_text());assert j['terminal']=='BUILD-'+mode.upper()+'_PASS_ONLY'and j['all8ByteExactToSelectedPredecessor'];r=P(j['dist']);v=artifacts(r);assert len(v)==8 and v==j['artifacts'];return r,v
def run(k,cmd,cwd=S,e=None,expected=None,post=None):
 fresh(rec(k));fresh(log(k));n=mem();rc=None;checks={};cpu=str(min(os.sched_getaffinity(0)))
 argv=['taskset','-c',cpu]+cmd
 with log(k).open('xb')as f:rc=subprocess.run(argv,cwd=cwd,env=e or env(),stdout=f,stderr=subprocess.STDOUT).returncode
 raw=log(k).read_bytes();ok=rc==0
 try:
  checkstage();checks['sourceExact']=True
  if expected is not None:got=counts(raw);checks.update(actualCounts=got,expectedCounts=expected);assert got==expected
  if k in ('docs','full'):assert re.search(rb'Documentation links:\s+\d+ indexes checked,\s+0 broken\.',raw);checks['docsNoBroken']=True
  if post:checks.update(post())
 except Exception as ex:ok=False;checks['gateError']=repr(ex)
 write(k,dict(terminal=k.upper()+'_PASS_ONLY'if ok else'HOLD',source=M['new'],sourceBase=M['old'],stage=str(cwd),returncode=rc,argv=argv,MemAvailableKiBBefore=n,logSHA=H(raw),logBytes=len(raw),adoption=False,publicActivation=False,**checks))
 if not ok:sys.exit(rc or 2)
checkbase()
if a.step=='verify':
 print(json.dumps(dict(terminal='SOURCE_VIRTUAL_OVERLAY_EXACT_ONLY',base=M['old'],candidate=M['new'],paths=FILES,config=M['config'],fullExpected=M['full'],conditionalBaseNotExecuted=a.base=='1314'),indent=2));sys.exit(0)
adopt=approval()
if a.step=='stage':
 fresh(S);fresh(rec('stage'));assert shutil.disk_usage('/tmp').free>=120*1024*1024
 S.mkdir()
 for n in ('src','assets','scripts'):shutil.copytree(B/n,S/n,symlinks=True,copy_function=shutil.copy2)
 for n in CFG:shutil.copy2(B/n,S/n)
 for n in LINKS:(S/n).symlink_to((B/n).resolve(strict=True),target_is_directory=True)
 for n,(pre,post)in FILES.items():
  q=S/n;assert not q.exists()if pre is None else info(q)==pre
  assert q.parent.resolve().is_relative_to(S.resolve());shutil.copyfile(PAY/P(n).name,q)
 checkstage();write('stage',dict(terminal='STAGE_SOURCE_EXACT_ONLY',source=M['new'],base=M['old'],adoptedBase=adopt,normalScripts57Exact=True,noActualWorker=True,paths=FILES,config=M['config']));sys.exit(0)
checkstage();assert json.loads(rec('stage').read_text())['adoptedBase']==adopt
if a.step=='target':run('target',['node','node_modules/vitest/vitest.mjs','run','--maxWorkers=1','src/lib/floorPointPlacementIntentV1.test.ts','src/AppFloorPointPilot.test.tsx','src/components/FloorPointProjectedEnvelope.test.tsx'],expected=[3,19])
elif a.step in ('app-tsc','node-tsc'):
 prev('target');run(a.step,['./node_modules/.bin/tsc','--noEmit','-p','tsconfig.'+a.step.split('-')[0]+'.json'])
elif a.step=='docs':prev('target');run('docs',['node','scripts/check-doc-links.mjs'])
elif a.step=='full':
 for k in ('target','app-tsc','node-tsc','docs'):prev(k)
 run('full',['npm','test','--','--maxWorkers=1'],expected=M['full'])
elif a.step in ('off','floor-on'):
 prev('full')
 if a.step=='floor-on':prev('off')
 ref,expected=reference(a.step);d=P(str(PREFIX)+'-dist-'+a.step);fresh(d);assert shutil.disk_usage('/tmp').free>=120*1024*1024
 def post():
  v=artifacts(d);assert set(v)==set(expected)
  if a.step=='off':assert v==expected and all((d/k).read_bytes()==(ref/k).read_bytes()for k in v)
  else:
   assert all(v[k]==expected[k]and(d/k).read_bytes()==(ref/k).read_bytes()for k in v if k!='index.html')
   assert v['index.html']!=expected['index.html']and b'data-floor-point-projected-envelope' in (d/'index.html').read_bytes()and b'data-floor-point-projected-envelope'not in(ref/'index.html').read_bytes()
  return dict(artifacts=v,referenceArtifacts=expected,normalEightExact=a.step=='off',privateFloorOnly=a.step=='floor-on')
 run(a.step,['./node_modules/.bin/vite','build','--outDir',str(d)],e=env(a.step),post=post)
elif a.step=='native':
 for k in ('target','app-tsc','node-tsc','docs','full','off','floor-on'):prev(k)
 fresh(ACT);fresh(rec('native'));fresh(log('native'));out=P(str(PREFIX)+'-native-output');fresh(out)
 ACT.mkdir();(ACT/'scripts/offline-cg').mkdir(parents=True)
 for n in ('src','assets','node_modules','public','evidence'):(ACT/n).symlink_to(S/n,target_is_directory=True)
 for n in CFG:shutil.copyfile(S/n,ACT/n)
 for n,v in WORK.items():
  q=PAY/n;assert info(q)==v and not q.is_symlink();shutil.copyfile(q,ACT/'scripts/offline-cg'/n)
 assert inv(ACT,'src')==M['new'] and inv(ACT,'assets')==inv(S,'assets')
 e=env();e['FLOORPOINT_PROJECTED_ACTUAL_OUT']=str(out)
 def post():
  r=json.loads((out/'receipt.json').read_text());assert r['terminal']=='PASS_FLOORPOINT_PROJECTED_REAL_HIBIKI_NATIVE_REFERENCE_AND_DRAWING_ONLY'and all(r[k]for k in ('nativeUnchanged','oneCommit','A0A1SixOutputsByteExact','BB1SixOutputsByteExact','ordinaryDefaultVsV2OnlyMetadata'))
  assert r['actualBrowser']is False and r['physicalAdmission']is False and r['requirementFulfilled']is False
  assert all([p.stat().st_size,sha(p)]==[v['bytes'],v['sha256']]for k,v in r['files'].items()for p in [out/k])
  assert inv(ACT,'src')==M['new']and sha(ACT/'vite.config.ts')==M['config']
  return dict(actualReceiptSHA=sha(out/'receipt.json'),actualOutput=str(out),actualWorkerSeparate=True,actualBrowser=False)
 run('native',['node','node_modules/vitest/vitest.mjs','run','--config','scripts/offline-cg/vitest.floorpoint-projected-actual.config.ts'],cwd=ACT,e=e,expected=[1,1],post=post)
