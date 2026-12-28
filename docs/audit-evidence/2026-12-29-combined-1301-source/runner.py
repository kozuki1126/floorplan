"""Conditional normal W5+1290+rotationV2 1301 private combined stage and full tests.
Root grant only. No ordinary output/CG/browser/adoption/alternate W5 claim."""
from pathlib import Path as P
import argparse,hashlib,json,os,re,shutil,subprocess,sys
BASE=P('/tmp/offline-cg-source-package-combined-final-1287')
W5=P('/tmp/w5-v4-app-1296-v3-actual')
ASSET=P('/tmp/offline-cg-source-package-planning-asset-cause-1290')
ROT=P('/tmp/offline-cg-source-package-surface-quick-rotation-1289-v2')
STAGE=P('/tmp/offline-cg-source-package-w5-normal-asset-cause-rotation-1301')
PINS={BASE:(1287,'cb5735dc4843102efa78d20a476dae45be90b6575db68f209afe230944688012'),W5:(1296,'c2041baa4033ae9bb332b021a99487b6169c5d3c5a150f41c0d510dde4fda540'),ASSET:(1290,'947b83ebe3a7478bf7ecdf36ebe7691c717cf1dd6b713219bfb1cb6704695ebf'),ROT:(1289,'b1a63d1f794488fcde150a08e25e97368445dbe915ca2dbf3a22b1d9c16b5adc')}
FINAL=(1301,'02c4a3ceaee07684840346838303fb757c45f0d4ed3fac51579728fa6d28458b')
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
def pinned(path,sha):
 b=path.read_bytes();assert H(b)==sha,str(path)
 return b
def actual(root,targetSha,tscSha,stageSha,tests):
 target=json.loads(pinned(P(str(root)+'-target.json'),targetSha));tsc=json.loads(pinned(P(str(root)+'-tsc.json'),tscSha));stage=json.loads(pinned(P(str(root)+'-stage.json'),stageSha))
 assert target['terminal']=='TARGET_PASS_ONLY'and target['testCount']==tests and target['source']==list(PINS[root]) and target['sourceExact'] and target['returncode']==0
 assert tsc['terminal']=='APP_TSC_PASS_ONLY'and tsc['source']==list(PINS[root])and tsc['sourceExact']and tsc['returncode']==0
 pinned(P(str(root)+'-target.log'),target['logSha256']);pinned(P(str(root)+'-tsc.log'),tsc['logSha256'])
 return target,tsc,stage
def pre():
 inventories={r:inv(r)for r in PINS}
 for r,i in inventories.items():assert (len(i),invsha(i))==PINS[r]
 a=inventories[BASE];deltas=[]
 for r in (W5,ASSET,ROT):
  i=inventories[r];assert set(a)<=set(i);deltas.append({k:i[k]for k in i if i[k]!=a.get(k)})
 assert [len(d)for d in deltas]==[12,4,4] and len(set().union(*map(set,deltas)))==20
 final={**a,**deltas[0],**deltas[1],**deltas[2]};assert (len(final),invsha(final))==FINAL
 w=json.loads(pinned(W5/'w5-v4-result.json','d6f514cf897acaba0ef703e188303aa366e9d9ed42d1d6908b781e4b29666736'));assert w['terminal']=='W5_V4_APP_V3_TARGET_TSC_PASS_ONLY'and w['targetCounts']=={'files':12,'tests':123}and w['sourceInventoryBefore']==w['sourceInventoryAfter']=={'files':1296,'sha256':PINS[W5][1]}
 for step in w['steps']:assert step['exitCode']==0;pinned(W5/step['log'],step['sha256'])
 x,xt,xs=actual(ASSET,'ddf8e13aa2d45c0533732c1cdcfac557691a9e385bfadec7ffa480676870901d','57d440c37a8121b24fc43d3b56c9b186b053663694b6e1beef79c956e5490ebc','0ef43b88f70e711a4b81a50dccf7bbf86ddff1a86dd645d4f960d7e82340958d',63)
 y,yt,ys=actual(ROT,'747015487a218776fc2b89b85931b4d8681f785befafea45013cf3a5fad9163c','da958a5cc7e0c65f004d7bbbf633177167ef97c3bdf53d0cc230cd47af0c7b73','23f7b6422888e578f6b2af35fab59575bd1b4f8a74b0e2e72a9194ccfb80a10d',195)
 assert ys['runtimeSourceUnchanged']and ys['originalSourceUntouched']and yt['originalFirstHoldUntouched']
 for name,(sha,g) in ys['originalFirstHoldFiles'].items():
  data=pinned(P(str(ROT).removesuffix('-v2')+'-'+name),sha);assert git(data)==g
 targets=list(dict.fromkeys([v for v in x['argv']+y['argv']+w['steps'][0]['command']if v.startswith('src/')]));assert len(targets)==22
 for r in (W5,ASSET,ROT):assert (r/'vite.config.ts').read_bytes()==(BASE/'vite.config.ts').read_bytes()
 assert H((BASE/'vite.config.ts').read_bytes())=='d0e2d0e8481220e5b1213c0d55b0002178d28b74154c58615a11d7fe03b4b9f6'
 return final,targets,[(r,k,i)for r,d in zip((W5,ASSET,ROT),deltas)for k,i in sorted(d.items())]
def verify():
 final,targets,rows=pre();actual=inv(STAGE);assert actual==final
 for p in (STAGE/'src').rglob('*'):
  if p.is_file():assert p.stat().st_nlink==1 and not p.is_symlink(),str(p)
 for n in ['vite.config.ts','package.json','package-lock.json','tsconfig.app.json','tsconfig.node.json','tsconfig.json','index.html']:
  assert (STAGE/n).read_bytes()==(BASE/n).read_bytes()and not(STAGE/n).is_symlink()
 return targets
def stage():
 final,targets,rows=pre();receipt=P(str(STAGE)+'-stage.json');fresh(STAGE);fresh(receipt)
 assert shutil.disk_usage(STAGE.parent).free>=100*1024*1024
 STAGE.mkdir()
 for n in ['src','assets','scripts']:shutil.copytree(BASE/n,STAGE/n,symlinks=True,copy_function=shutil.copy2)
 for n in ['vite.config.ts','package.json','package-lock.json','tsconfig.app.json','tsconfig.node.json','tsconfig.json','index.html','README.md']:shutil.copy2(BASE/n,STAGE/n)
 for n in ['node_modules','public','docs','artifacts','evidence']:
  assert (BASE/n).is_symlink();(STAGE/n).symlink_to((BASE/n).resolve(strict=True),target_is_directory=True)
 a=inv(BASE);out=[]
 for r,k,i in rows:
  raw=(r/k).read_bytes();assert sig(raw)==i
  dst=STAGE/k;assert (sig(dst.read_bytes())if dst.exists()else None)==a.get(k)
  dst.parent.mkdir(parents=True,exist_ok=True);tmp=dst.with_name(dst.name+'.candidate-tmp');fresh(tmp);tmp.write_bytes(raw);os.replace(tmp,dst)
  out.append({'path':k,'pre':a.get(k),'post':i,'git':git(raw),'source':str(r)})
 verify();receipt.write_text(json.dumps({'terminal':'NORMAL_1301_PRIVATE_SOURCE_STAGE_EXACT','source':FINAL,'paths':out,'targetUnion':targets,'sourcePrivateInodes':True,'allThreeIndependentTargetsPassed':True,'oldRotationHoldUntouched':True,'ordinaryActualAdmission':False,'alternateW5Parity':False,'browserAdmission':False,'adoption':False},indent=2)+'\n');print(receipt.read_text(),flush=True)
def memory():
 m=int(re.search(r'^MemAvailable:\s+(\d+) kB$',P('/proc/meminfo').read_text(),re.M).group(1));assert m>=4194304,('resource HOLD before execution',m)
def checkprior(task):
 tasks=['target','app-tsc','node-tsc','docs','full']
 for t in tasks[:tasks.index(task)]:
  d=json.loads(P(str(STAGE)+'-'+t+'.json').read_bytes());assert d['terminal']==t.upper()+'_PASS_ONLY'and d['source']==list(FINAL)
  pinned(P(str(STAGE)+'-'+t+'.log'),d['logSha256'])
def execute(task):
 targets=verify();checkprior(task);memory()
 commands={'target':['./node_modules/.bin/vitest','run','--maxWorkers=1','--exclude','evidence/**',*targets],
 'app-tsc':['./node_modules/.bin/tsc','--noEmit','-p','tsconfig.app.json'],
 'node-tsc':['./node_modules/.bin/tsc','--noEmit','-p','tsconfig.node.json'],
 'docs':['node','scripts/check-doc-links.mjs'],
 'full':['./node_modules/.bin/vitest','run','--maxWorkers=1','--exclude','evidence/**']}
 log=P(str(STAGE)+'-'+task+'.log');receipt=P(str(STAGE)+'-'+task+'.json');fresh(log);fresh(receipt)
 env=os.environ.copy();env.pop('VITE_FLOOR_POINT_PLACEMENT_PILOT',None);env.pop('VITE_FICTIONAL_PROJECT_CATALOG_CANDIDATE',None)
 with log.open('xb')as f:result=subprocess.run(commands[task],cwd=STAGE,env=env,stdout=f,stderr=subprocess.STDOUT)
 raw=log.read_bytes();ok=result.returncode==0;checks={}
 try:verify();checks['sourceExact']=True
 except Exception as e:checks={'sourceExact':False,'sourceError':str(e)};ok=False
 if task in ('target','full'):
  m=re.search(rb'Test Files\s+(\d+) passed \((\d+)\)',raw);n=re.search(rb'Tests\s+(\d+) passed \((\d+)\)',raw)
  f,t=(22,374) if task=='target'else(493,4992)
  checks['expectedCounts']=[f,t];checks['actualCounts']=[int(m[1])if m else None,int(n[1])if n else None]
  checks['exactCounts']=bool(m and n and int(m[1])==int(m[2])==f and int(n[1])==int(n[2])==t);ok=ok and checks['exactCounts']
 terminal=task.upper()+'_PASS_ONLY'if ok else'HOLD'
 receipt.write_text(json.dumps({'terminal':terminal,'source':FINAL,'argv':commands[task],'returncode':result.returncode,'logSha256':H(raw),'logBytes':len(raw),**checks,'adoption':False,'ordinaryActualAdmission':False,'alternateW5Parity':False},indent=2)+'\n');print(receipt.read_text(),flush=True)
 if not ok:sys.exit(result.returncode or 2)
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('action',choices=['pre','stage','target','app-tsc','node-tsc','docs','full','run']);a=p.parse_args()
 if a.action=='pre':
  f,t,r=pre();print(json.dumps({'terminal':'NORMAL_1301_PRECHECK_EXACT_ONLY','source':[len(f),invsha(f)],'paths':len(r),'targets':len(t),'expectedTarget':[22,374],'expectedFull':[493,4992],'adoption':False}))
 elif a.action=='stage':stage()
 elif a.action=='run':
  for task in ['target','app-tsc','node-tsc','docs','full']:execute(task)
 else:execute(a.action)
