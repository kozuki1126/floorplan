"""Root-granted 1301 historical label test-only V2. First full HOLD is immutable.
Fresh private stage, focused target7/72, app TSC, full493/4992. No build/ordinary/browser/adoption."""
from pathlib import Path as P
import argparse,hashlib,json,os,re,shutil,subprocess,sys
BASE=P('/tmp/offline-cg-source-package-w5-normal-asset-cause-rotation-1301')
STAGE=P(str(BASE)+'-v2');PAYLOAD=P(str(STAGE)+'-payload')
GEN=P('/tmp/normal-1301-historical-label-v2-gen.py')
OLD_SHA='02c4a3ceaee07684840346838303fb757c45f0d4ed3fac51579728fa6d28458b'
NEW_SHA='3bdccea7ab5f42be2289300792fad5726a568e1ddb16d0507cc4fc8cec73983c'
GEN_SHA='d382f5a14d244b5c35c22070a46990513a884e6f0959d1beae5c040ed34c86b2';GEN_GIT='3493c6e80ee82c67cc039d1ec41e5a402a0196f0'
F='src/components/NoodlePlanningComparisonPanel.test.tsx'
OLD=(6906,'63177f99bd4327364e0a7914ec3f95c9a53767d9cdb5f7dcd1235862f328d1e1')
NEW=(7043,'6fb9d4d379ebf33d4f5de3bc8e2691280a48f4e2752e161f6bf7dd85f1d410fc');NEW_GIT='cabf80484d3667d9b7702617c2e022fff27d4438'
TESTS=['src/components/NoodlePlanningComparisonPanel.test.tsx','src/components/PlanningAssetCauseReadout.test.tsx','src/components/PlanningReservationReference.test.tsx','src/lib/planningReservationReference.test.ts','src/lib/floorPointPlacementIntentV1.test.ts','src/lib/fixtureModelStatus.test.ts','src/lib/businessSampleDocument.test.ts']
RAW={'stage.json':('73096481b294505c432ebdf774a5d728b00dfc3053f0338a7666810d562c260b','d47155c5a406572553a62f27028bf2dc62499c5d'),
'target.log':('274a25088b00c79bca514459e358df5c18344ac39d60072c8a543f2796a52770','4e1510135fc31352c2ab9e5c6de76a201a0eaa15'),
'target.json':('651d9e2164472e3b788fa2fd0cafaf6ad255306a8b152f11d1a2a2b68f95a145','ec0ae31ddab721916e2ff5064aa89f7ba5effbda'),
'app-tsc.json':('4277e96257b45f949f1a2e8a116f144a14939dd4c982064dd8f174a76015f224','706894ba25e655facc0f43aec012d7ac6e525308'),
'node-tsc.json':('4cd644348fd6872e2b8875d150f50ab0b1c3a82d03355e176208cd64d01d876f','82b96811f35166ade7492f70666a6ce04c06b36f'),
'docs.log':('d71e564612bf6cd85d1b499f1a9379d97b76170104b596a1bf4871ff4d478ef2','0abf5e68db58ec50dd6712d01b8c79dcad56213c'),
'docs.json':('31c1a8452ebf53bbedc840e154852c0ef38b8e019c43697558098ad7612da47b','f719738ed80f4cfe2ba4e77e7e49ec9727bedcea'),
'full.log':('aa75f5a4dffc84721c241611441fcf8a6c83eba9ce71d49396aee4130db2e61a','b26fd8d9b5b330065a769bc982f8aca7de4a9c81'),
'full.json':('e969d35191686fd00e25ee78d70427c87a9fcf1a1c82a01d9e4ab6d08e55744b','cf9d8f346ccc667ffc03b6875eba682aebc4e776')}
for n in ['app-tsc.log','node-tsc.log']:RAW[n]=('e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855','e69de29bb2d1d6434b8b29ae775ad8c2e48c5391')
H=lambda b:hashlib.sha256(b).hexdigest()
def sig(b):return len(b),H(b)
def git(b):return hashlib.sha1(f'blob {len(b)}\0'.encode()+b).hexdigest()
def inv(root):
 d={}
 for p in (root/'src').rglob('*'):
  assert not p.is_symlink()
  if p.is_file():d[str(p.relative_to(root))]=sig(p.read_bytes())
 return d
def invsha(d):return H(''.join(f'{k}\0{n}\0{h}\n'for k,(n,h)in sorted(d.items())).encode())
def fresh(p):assert not os.path.lexists(p),str(p)
def original():
 a=inv(BASE);assert len(a)==1301 and invsha(a)==OLD_SHA and a[F]==OLD
 for name,(sha,g) in RAW.items():
  b=P(str(BASE)+'-'+name).read_bytes();assert H(b)==sha and git(b)==g
 hold=json.loads(P(str(BASE)+'-full.json').read_bytes());log=P(str(BASE)+'-full.log').read_bytes()
 assert hold['terminal']=='HOLD'and hold['returncode']==1 and hold['source']==[1301,OLD_SHA] and hold['sourceExact']
 assert len(log)==152514 and log.count(b'src/components/NoodlePlanningComparisonPanel.test.tsx:27:18')==7
 assert b'Test Files  1 failed | 492 passed (493)' in log and b'Tests  7 failed | 4985 passed (4992)' in log
 assert 'P0　麺ゆで機・未配置'.encode() in log and 'P0　麺ゆで機・元未配置予約'.encode() in log
 b=GEN.read_bytes();assert H(b)==GEN_SHA and git(b)==GEN_GIT
 d={**a,F:NEW};assert len(d)==1301 and invsha(d)==NEW_SHA
 return a
def verify():
 a=original();b=inv(STAGE);assert len(b)==1301 and invsha(b)==NEW_SHA
 assert {k for k in a.keys()|b.keys() if a.get(k)!=b.get(k)}=={F}
 for p in (STAGE/'src').rglob('*'):
  if p.is_file():assert p.stat().st_nlink==1 and not p.is_symlink(),str(p)
 for n in ['vite.config.ts','package.json','package-lock.json','tsconfig.app.json','tsconfig.node.json','tsconfig.json','index.html']:
  assert (STAGE/n).read_bytes()==(BASE/n).read_bytes()and not (STAGE/n).is_symlink()
 for t in TESTS:assert (STAGE/t).is_file()
def stage():
 original();rec=P(str(STAGE)+'-stage.json')
 for p in [STAGE,PAYLOAD,rec]:fresh(p)
 assert shutil.disk_usage(STAGE.parent).free>=100*1024*1024
 m=json.loads(subprocess.check_output([sys.executable,'-B',str(GEN),'--base',str(BASE),'--payload',str(PAYLOAD)]))
 assert m['base']==[1301,OLD_SHA]and m['candidate']==[1301,NEW_SHA]and m['paths']==[{'path':F,'pre':list(OLD),'post':list(NEW),'git':NEW_GIT}]
 assert m['runtimeSourceUnchanged']and m['sourceInverseExact']
 STAGE.mkdir()
 for n in ['src','assets','scripts']:shutil.copytree(BASE/n,STAGE/n,symlinks=True,copy_function=shutil.copy2)
 for n in ['vite.config.ts','package.json','package-lock.json','tsconfig.app.json','tsconfig.node.json','tsconfig.json','index.html','README.md']:shutil.copy2(BASE/n,STAGE/n)
 for n in ['node_modules','public','docs','artifacts','evidence']:
  assert (BASE/n).is_symlink();(STAGE/n).symlink_to((BASE/n).resolve(strict=True),target_is_directory=True)
 raw=(PAYLOAD/F).read_bytes();dst=STAGE/F;assert sig(raw)==NEW and git(raw)==NEW_GIT and sig(dst.read_bytes())==OLD
 tmp=dst.with_name(dst.name+'.candidate-tmp');fresh(tmp);tmp.write_bytes(raw);os.replace(tmp,dst)
 verify()
 rec.write_text(json.dumps({'terminal':'NORMAL_1301_V2_TEST_ONLY_PRIVATE_STAGE_EXACT','source':[1301,NEW_SHA],'stage':str(STAGE),'runtimeSourceUnchanged':True,'originalFirstHoldManifestGit':'a0483b9a74dcf6e3e4678957bb688bd86773ccf0','originalFirstHoldFiles':RAW,'nodeTscDocsPriorPassedAndRuntimeUnchanged':True,'testOnlyDelta':F,'adoption':False},indent=2)+'\n');print(rec.read_text(),flush=True)
def memory():
 m=int(re.search(r'^MemAvailable:\s+(\d+) kB$',P('/proc/meminfo').read_text(),re.M).group(1));assert m>=4194304,('resource HOLD before execution',m)
def checkprior(task):
 tasks=['target','app-tsc','full']
 for t in tasks[:tasks.index(task)]:
  d=json.loads(P(str(STAGE)+'-'+t+'.json').read_bytes());assert d['terminal']==t.upper()+'_PASS_ONLY'and d['source']==[1301,NEW_SHA]
  assert H(P(str(STAGE)+'-'+t+'.log').read_bytes())==d['logSha256']
def execute(task):
 verify();checkprior(task);memory()
 cmd={'target':['./node_modules/.bin/vitest','run','--maxWorkers=1','--exclude','evidence/**',*TESTS],'app-tsc':['./node_modules/.bin/tsc','--noEmit','-p','tsconfig.app.json'],'full':['./node_modules/.bin/vitest','run','--maxWorkers=1','--exclude','evidence/**']}[task]
 log=P(str(STAGE)+'-'+task+'.log');rec=P(str(STAGE)+'-'+task+'.json');fresh(log);fresh(rec)
 env=os.environ.copy();env.pop('VITE_FLOOR_POINT_PLACEMENT_PILOT',None);env.pop('VITE_FICTIONAL_PROJECT_CATALOG_CANDIDATE',None)
 with log.open('xb')as f:result=subprocess.run(cmd,cwd=STAGE,env=env,stdout=f,stderr=subprocess.STDOUT)
 raw=log.read_bytes();ok=result.returncode==0;checks={}
 try:verify();checks['sourceExact']=True;checks['originalFirstHoldUntouched']=True
 except Exception as e:checks={'sourceExact':False,'sourceError':str(e)};ok=False
 if task in ('target','full'):
  m=re.search(rb'Test Files\s+(?:(\d+) failed \| )?(\d+) passed \((\d+)\)',raw);n=re.search(rb'Tests\s+(?:(\d+) failed \| )?(\d+) passed \((\d+)\)',raw)
  f,t=(7,72)if task=='target'else(493,4992)
  checks['expectedCounts']=[f,t];checks['actualCounts']=[int(m[2])if m else None,int(n[2])if n else None];checks['failedCounts']=[int(m[1]or 0)if m else None,int(n[1]or 0)if n else None]
  checks['exactCounts']=bool(m and n and not m[1]and not n[1]and int(m[2])==int(m[3])==f and int(n[2])==int(n[3])==t);ok=ok and checks['exactCounts']
 terminal=task.upper()+'_PASS_ONLY'if ok else'HOLD'
 rec.write_text(json.dumps({'terminal':terminal,'source':[1301,NEW_SHA],'argv':cmd,'returncode':result.returncode,'logSha256':H(raw),'logBytes':len(raw),**checks,'adoption':False,'ordinaryActualAdmission':False,'alternateW5Parity':False},indent=2)+'\n');print(rec.read_text(),flush=True)
 if not ok:sys.exit(result.returncode or 2)
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('action',choices=['pre','stage','target','app-tsc','full','run']);a=p.parse_args()
 if a.action=='pre':original();print('NORMAL_1301_V2_FIRST_HOLD_AND_TEST_ONLY_PRECHECK_EXACT')
 elif a.action=='stage':stage()
 elif a.action=='run':
  for t in ['target','app-tsc','full']:execute(t)
 else:execute(a.action)
