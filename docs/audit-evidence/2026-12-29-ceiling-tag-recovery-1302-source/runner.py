"""Root-only 1302 ceiling MARK target and separately staged actual A0/B/A1.
No build/default runtime change, no root edits, no actual until grant."""
from pathlib import Path as P
import argparse,hashlib,json,os,re,shutil,subprocess,sys
BASE=P('/tmp/offline-cg-source-package-w5-normal-asset-cause-rotation-1301-v2')
B=P('/tmp/offline-cg-source-package-ceiling-mark-recovery-1302')
A_ACT=P('/tmp/offline-cg-source-package-ceiling-mark-recovery-1301-v2-actual-A')
B_ACT=P('/tmp/offline-cg-source-package-ceiling-mark-recovery-1302-actual-B')
GEN=P('/tmp/ceiling-mark-recovery-1302-gen.py')
WORKER=P('/tmp/ceiling-mark-recovery-actual.worker.ts')
COMPARE=P('/tmp/ceiling-mark-recovery-actual-compare.py')
WORKER_REL='scripts/plan-svg-ceiling-opening-tag.actual.test.ts'
OLD=(1301,'3bdccea7ab5f42be2289300792fad5726a568e1ddb16d0507cc4fc8cec73983c')
NEW=(1302,'45e16d56b052aaf9b4bbd5137ea749cd3a3b06252a616117064441c1a605ad1c')
PINS={GEN:('5869980c0691efeb3760b73db371239b7b05639f32f5c47349c9ac643c77f9ca','d55206ff4986e582c56eadf312aba3dc1962f04c'),
WORKER:('b459fafa9daff9931f8c7ef1e8ff40dcdb63bc014401b680e5766d94f89cdfcc','3f26ec633f765386d4af77125c6fee1fbe331225'),
COMPARE:('3b061a79e302d306e1614c1da995be5ce81e19324f87c3107f40a44c636b5901','67fb8910e1ebfa8df28d775b32aa200ff4134383')}
PATHS={
'src/lib/planSvg.ts':([285983,'d2ade7002559d868cdf0dadd0c29d9aef5c7a0bed1fc540b40d96ebf6fd1da04'],[288245,'34aaea3477e5d6f2ddc574652f35ed2af5793b081ac0e0f927511fccfe476c3e'],'bcc484ae5fe1e2aa1cc3e8c3fd29dc7c158ed6c7'),
'src/lib/planSvgCeilingOpeningTagRecovery.test.ts':(None,[3971,'975b32e50c40b4a4ece9d25c28a7b074e510b8fb2c626725cb8a00cf364d5fd6'],'8db0ae8a29950fc452df355b954b77f13672861d')}
TESTS=['src/lib/planSvgCeilingOpeningTagRecovery.test.ts','src/lib/planSvg.test.ts','src/lib/planSvgDenseScheduleLegibility.test.ts','src/lib/planSvgFacadeRailCollisionOnly.test.ts']
CASES={'fos6':('/tmp/localmart-fos6-variant-v1.floorplan.json','7933813b078442ffeb6623f5dcc39f2ef2f07116be09251c7de7bebbce005f25'),'wallpair':('/tmp/localmart-fos-wall-pair-variant-v2.floorplan.json','91bf8bd6fa56dcffd7c53db7d3d22ba99e2acafb739ad932712c4fbe9aec78df'),'ordinary':(str(BASE/'assets/samples/fictional-projects/localmart-original.floorplan.json'),'c386f9cf7ae453360be704bf6ed663dd489e4d9380c2030c9fa6ed41715988c0')}
H=lambda b:hashlib.sha256(b).hexdigest()
def sig(b):return [len(b),H(b)]
def git(b):return hashlib.sha1(f'blob {len(b)}\0'.encode()+b).hexdigest()
def inv(root):
 d={}
 for p in (root/'src').rglob('*'):
  assert not p.is_symlink()
  if p.is_file():d[str(p.relative_to(root))]=sig(p.read_bytes())
 return d
def invsha(d):return H(''.join(f'{k}\0{n}\0{h}\n'for k,(n,h)in sorted(d.items())).encode())
def fresh(p):assert not os.path.lexists(p),str(p)
def memory():
 m=int(re.search(r'^MemAvailable:\s+(\d+) kB$',P('/proc/meminfo').read_text(),re.M).group(1));assert m>=4194304,('resource HOLD before execution',m)
def raw_pin(path,sha,g=None):
 b=P(path).read_bytes();assert H(b)==sha,str(path)
 if g:assert git(b)==g,str(path)
 return b
def pre():
 a=inv(BASE);assert (len(a),invsha(a))==OLD
 for f,(old,new,g)in PATHS.items():assert a.get(f)==old
 d={**a,**{k:v[1]for k,v in PATHS.items()}};assert (len(d),invsha(d))==NEW
 raw_pin(GEN,*PINS[GEN])
 f=json.loads(raw_pin(str(BASE)+'-full.json','2466f923320fad187b6959ae07206ca0f13301f29274e5be6fdb6023d04a232d','41c51dd7995823bda6236283dbdb826239d6eaf1'));assert f['terminal']=='FULL_PASS_ONLY'and f['source']==list(OLD)and f['actualCounts']==[493,4992]
 raw_pin(str(BASE)+'-full.log','7d7f73a5c1dd0c408e308365f6dc79b5bdc89c139a9b3cd81c8d34f0cb36c931','1ee81e6b64a6945577ee7bad59d3a3305eac710f')
 for path,sha in CASES.values():raw_pin(path,sha)
 return a,d
def frozen(root,want,worker=False):
 a,b=pre();d=inv(root);assert d==(a if want==OLD else b)
 for p in (root/'src').rglob('*'):
  if p.is_file():assert p.stat().st_nlink==1 and not p.is_symlink(),str(p)
 for n in ['vite.config.ts','package.json','package-lock.json','tsconfig.app.json','tsconfig.node.json','tsconfig.json','index.html']:
  assert (root/n).read_bytes()==(BASE/n).read_bytes()and not(root/n).is_symlink()
 if worker:raw_pin(root/WORKER_REL,*PINS[WORKER])
 else:assert not(root/WORKER_REL).exists()
def clone(source,dest):
 fresh(dest);assert shutil.disk_usage(dest.parent).free>=100*1024*1024
 dest.mkdir()
 for n in ['src','assets','scripts']:shutil.copytree(source/n,dest/n,symlinks=True,copy_function=shutil.copy2)
 for n in ['vite.config.ts','package.json','package-lock.json','tsconfig.app.json','tsconfig.node.json','tsconfig.json','index.html','README.md']:shutil.copy2(source/n,dest/n)
 for n in ['node_modules','public','docs','artifacts','evidence']:
  assert (source/n).is_symlink();(dest/n).symlink_to((source/n).resolve(strict=True),target_is_directory=True)
def stage():
 pre();payload=P(str(B)+'-payload');receipt=P(str(B)+'-stage.json')
 for p in [B,payload,receipt]:fresh(p)
 g=json.loads(subprocess.check_output([sys.executable,'-B',str(GEN),'--base',str(BASE),'--payload',str(payload)]))
 assert g['base']==list(OLD)and g['candidate']==list(NEW)and len(g['paths'])==2
 assert {r['path']:(r['pre'],r['post'],r['git'])for r in g['paths']}==PATHS
 clone(BASE,B)
 for path,(old,new,g)in PATHS.items():
  raw=(payload/path).read_bytes();dst=B/path;assert sig(raw)==new and git(raw)==g
  assert (sig(dst.read_bytes())if dst.exists()else None)==old
  dst.parent.mkdir(parents=True,exist_ok=True);tmp=dst.with_name(dst.name+'.candidate-tmp');fresh(tmp);tmp.write_bytes(raw);os.replace(tmp,dst)
 frozen(B,NEW)
 receipt.write_text(json.dumps({'terminal':'CEILING_MARK_1302_PRIVATE_STAGE_EXACT','source':NEW,'base':OLD,'paths':[{"path":k,"pre":v[0],"post":v[1],"git":v[2]}for k,v in PATHS.items()],'generatorGit':PINS[GEN][1],'sourcePrivateInodes':True,'actual':False,'adoption':False},indent=2)+'\n');print(receipt.read_text(),flush=True)
def env():
 e=os.environ.copy();e.pop('VITE_FLOOR_POINT_PLACEMENT_PILOT',None);e.pop('VITE_FICTIONAL_PROJECT_CATALOG_CANDIDATE',None);return e
def receipt_ok(root,task,source):
 log=P(str(root)+'-'+task+'.log');rec=P(str(root)+'-'+task+'.json');d=json.loads(rec.read_bytes())
 assert d['terminal']==task.upper()+'_PASS_ONLY'and d['source']==list(source)and H(log.read_bytes())==d['logSha256']
 return d
def unit(task):
 frozen(B,NEW);memory()
 if task=='target':cmd=['./node_modules/.bin/vitest','run','--maxWorkers=1','--exclude','evidence/**',*TESTS]
 else:
  receipt_ok(B,'target',NEW)
  cmd=['./node_modules/.bin/tsc','--noEmit','-p','tsconfig.app.json']
 log=P(str(B)+'-'+task+'.log');rec=P(str(B)+'-'+task+'.json');fresh(log);fresh(rec)
 with log.open('xb')as f:r=subprocess.run(cmd,cwd=B,env=env(),stdout=f,stderr=subprocess.STDOUT)
 data=log.read_bytes();checks={}
 try:frozen(B,NEW);checks['sourceExact']=True
 except Exception as e:checks={'sourceExact':False,'sourceError':str(e)}
 ok=r.returncode==0 and checks['sourceExact']
 if task=='target':
  m=re.search(rb'Test Files\s+(?:(\d+) failed \| )?(\d+) passed \((\d+)\)',data);n=re.search(rb'Tests\s+(?:(\d+) failed \| )?(\d+) passed \((\d+)\)',data)
  checks['actualCounts']=[int(m[2])if m else None,int(n[2])if n else None];checks['expectedCounts']=[4,126];checks['failedCounts']=[int(m[1]or 0)if m else None,int(n[1]or 0)if n else None]
  checks['exactCounts']=bool(m and n and not m[1]and not n[1]and int(m[2])==int(m[3])==4 and int(n[2])==int(n[3])==126);ok=ok and checks['exactCounts']
 rec.write_text(json.dumps({'terminal':task.upper()+'_PASS_ONLY'if ok else'HOLD','source':NEW,'argv':cmd,'returncode':r.returncode,'logSha256':H(data),'logBytes':len(data),**checks,'ordinaryAdmission':False,'adoption':False},indent=2)+'\n');print(rec.read_text(),flush=True)
 if not ok:sys.exit(r.returncode or 2)
def actual_stage():
 frozen(BASE,OLD);frozen(B,NEW);receipt_ok(B,'target',NEW);receipt_ok(B,'app-tsc',NEW)
 worker=raw_pin(WORKER,*PINS[WORKER]);raw_pin(COMPARE,*PINS[COMPARE])
 for p in [A_ACT,B_ACT,P(str(B)+'-actual-stage.json')]:fresh(p)
 for source,dest,want in [(BASE,A_ACT,OLD),(B,B_ACT,NEW)]:
  clone(source,dest);p=dest/WORKER_REL;fresh(p);p.write_bytes(worker);frozen(dest,want,True)
 rec=P(str(B)+'-actual-stage.json');rec.write_text(json.dumps({'terminal':'ACTUAL_WORKER_STAGES_EXACT_ONLY','A':str(A_ACT),'B':str(B_ACT),'A_source':OLD,'B_source':NEW,'workerGit':PINS[WORKER][1],'comparatorGit':PINS[COMPARE][1],'sourceOnly':True,'adoption':False},indent=2)+'\n');print(rec.read_text(),flush=True)
def arm_out(arm):return P('/tmp/ceiling-mark-recovery-actual-'+arm)
def validate_arm(arm):
 out=arm_out(arm);d=json.loads((out/'receipt.json').read_bytes());want=NEW if arm=='B'else OLD
 assert d['terminal']=='SOURCE_ONLY_OPENING_TAG_ARTIFACTS_WRITTEN'and d['arm']==arm and d['source']==list(want)
 assert [x['id']for x in d['cases']]==list(CASES)
 for c in d['cases']:
  assert c['nativeSHA']==CASES[c['id']][1]
  for n,v in c['files'].items():
   raw=(out/c['id']/n).read_bytes();assert len(raw)==v['bytes']and H(raw)==v['sha256']
 assert not d['browser']and not d['renderer']and not d['physicalAdmission']
 return d
def prior_arm_ok(arm):
 d=validate_arm(arm);out=arm_out(arm);rec=json.loads(P(str(out)+'-driver.json').read_bytes());assert rec['terminal']=='ACTUAL_ARM_ARTIFACTS_PASS_ONLY'and rec['arm']==arm and rec['returncode']==0 and rec['workerReceiptExact'] and rec['sourceExact'] and H(P(str(out)+'.log').read_bytes())==rec['logSha256']
 return d
def actual(arm):
 order=['A0','B','A1'];root=B_ACT if arm=='B'else A_ACT;want=NEW if arm=='B'else OLD
 frozen(root,want,True);receipt_ok(B,'target',NEW);receipt_ok(B,'app-tsc',NEW)
 for prior in order[:order.index(arm)]:prior_arm_ok(prior)
 memory();out=arm_out(arm);log=P(str(out)+'.log');rec=P(str(out)+'-driver.json')
 for p in [out,log,rec]:fresh(p)
 cmd=['./node_modules/.bin/vitest','run',WORKER_REL,'--maxWorkers=1','--exclude','evidence/**'];e=env();e.update(FP_MARK_ARM=arm,FP_MARK_OUT=str(out))
 with log.open('xb')as f:r=subprocess.run(cmd,cwd=root,env=e,stdout=f,stderr=subprocess.STDOUT)
 data=log.read_bytes();checks={}
 try:frozen(root,want,True);checks['sourceExact']=True;validate_arm(arm);checks['workerReceiptExact']=True
 except Exception as x:checks.update({'workerReceiptExact':False,'error':str(x)})
 ok=r.returncode==0 and checks.get('sourceExact')and checks.get('workerReceiptExact')and re.search(rb'Test Files\s+1 passed \(1\)',data)and re.search(rb'Tests\s+1 passed \(1\)',data)
 rec.write_text(json.dumps({'terminal':'ACTUAL_ARM_ARTIFACTS_PASS_ONLY'if ok else'HOLD','arm':arm,'source':want,'argv':cmd,'returncode':r.returncode,'logSha256':H(data),'logBytes':len(data),**checks,'adoption':False},indent=2)+'\n');print(rec.read_text(),flush=True)
 if not ok:sys.exit(r.returncode or 2)
def compare():
 raw_pin(COMPARE,*PINS[COMPARE])
 for arm in ['A0','B','A1']:prior_arm_ok(arm)
 frozen(A_ACT,OLD,True);frozen(B_ACT,NEW,True)
 log=P('/tmp/ceiling-mark-recovery-actual-compare.log');rec=P('/tmp/ceiling-mark-recovery-actual-compare.json');fresh(log);fresh(rec)
 with log.open('xb')as f:r=subprocess.run([sys.executable,'-B',str(COMPARE),*[str(arm_out(x))for x in ['A0','B','A1']]],stdout=f,stderr=subprocess.STDOUT)
 data=log.read_bytes();valid=False
 if r.returncode==0:
  try:valid=json.loads(data)['terminal']=='OPENING_TAG_LAYOUT_RAW_TARGET_ONLY_PASS'
  except Exception:pass
 rec.write_text(json.dumps({'terminal':'COMPARATOR_PASS_ONLY'if valid else'HOLD','returncode':r.returncode,'logSha256':H(data),'logBytes':len(data),'adoption':False},indent=2)+'\n');print(data.decode(),flush=True)
 if not valid:sys.exit(r.returncode or 2)
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('action',choices=['pre','stage','target','app-tsc','unit','actual-stage','A0','B','A1','compare','actual-all']);a=p.parse_args().action
 if a=='pre':pre();print('CEILING_MARK_1302_SOURCE_PRECHECK_EXACT')
 elif a=='stage':stage()
 elif a=='unit':unit('target');unit('app-tsc')
 elif a in ('target','app-tsc'):unit(a)
 elif a=='actual-stage':actual_stage()
 elif a in ('A0','B','A1'):actual(a)
 elif a=='compare':compare()
 elif a=='actual-all':
  for arm in ['A0','B','A1']:actual(arm)
  compare()
