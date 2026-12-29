"""Root-only private 1317 generic opening reference candidate. Never run full/build automatically."""
from pathlib import Path as P
import argparse,hashlib,json,os,re,shutil,subprocess,sys
BASE=P('/tmp/combined-dirty-idb-1315-private')
B=P('/tmp/generic-opening-detail-1317-v2-private')
A=P('/tmp/generic-opening-detail-1317-v3-actual-private')
PAY=P('/tmp/generic-opening-detail-1317-v2-payload')
WORK=P('/tmp/generic-opening-detail-1317-v3.worker.ts')
PREFIX=P('/tmp/generic-opening-detail-1317-v3')
PRIOR=P('/tmp/generic-opening-detail-1317-v2')
REL='scripts/generic-opening-detail-1317-v3.actual.test.ts'
OLD=(1315,'c01b962b22f2072d2ec10016ba40e9bd8f771bd1fa6e41a350565e9b92a3c1ad')
NEW=(1317,'6ebd063197bf6faedeb4486d15b3860bcbf26472dad92441e0d9bdb2b6955d86')
FILES={'src/lib/genericOpeningDetailReferenceV1.ts':(16822,'ccad900223ab25fcab182a06081f670e7a6b4f8f3a7bf471f1908b211012d0d4','5e68d586adba623721435f4bbacc76153955ad16'),'src/lib/genericOpeningDetailReferenceV1.test.ts':(5367,'e108619256372e528014013855edff2dcb858d592443a7a502183df2e565ff67','cbcbe2ccddaa481a1f36277ea56a1c8002281278')}
WORKG='eecccc50569f65981d0d659b41c37c0c977a7bdd'
H=lambda b:hashlib.sha256(b).hexdigest()
G=lambda b:hashlib.sha1(f'blob {len(b)}\0'.encode()+b).hexdigest()
CFG=['vite.config.ts','package.json','package-lock.json','tsconfig.app.json','tsconfig.node.json','tsconfig.json','index.html','README.md']
LINKS=['node_modules','public','docs','artifacts','evidence']
NATIVES={'atelier-facility':'464a7b04ab0bf52c01ceee51754f0df447aa7769435de5c328759fb6e8ab4dc0','mugi-xfx-off':'1d57f37ae36c3cf6a0f8a26932e0cef24deb93e8782f796ce6f1c6e45050f858','hibiki-original':'1b7fec7027a4beaf35c559b470f0f95e8a6090404cdaffeedb02930ed58a7ddd'}
def sig(b):return (len(b),H(b))
def fresh(p):assert not os.path.lexists(p),str(p)
def source(root,private=False):
 d={};i={}
 for p in(root/'src').rglob('*'):
  assert not p.is_symlink(),str(p)
  if p.is_file():
   k=str(p.relative_to(root));st=p.stat();d[k]=sig(p.read_bytes());i[k]=(st.st_dev,st.st_ino,st.st_nlink)
   if private:assert st.st_nlink==1,str(p)
 return d,i
def inv(d):return len(d),H(''.join(f'{k}\0{n}\0{h}\n'for k,(n,h)in sorted(d.items())).encode())
def scripts(r):
 return {f.relative_to(r/'scripts').as_posix():sig(f.read_bytes())for f in(r/'scripts').rglob('*')if f.is_file()}
def payload(k):
 n,h,g=FILES[k];b=(PAY/P(k).name).read_bytes();assert sig(b)==(n,h)and G(b)==g,k;return b
def samplepins(r):
 for n,h in NATIVES.items():assert H((r/'assets/samples/fictional-projects'/(n+'.floorplan.json')).read_bytes())==h,n
def pre():
 a,i=source(BASE);assert inv(a)==OLD
 assert len(scripts(BASE))==57 and not any((BASE/'scripts').rglob('*.actual.test.ts'))
 f=P('/tmp/combined-dirty-idb-1315-full.json');raw=f.read_bytes();assert H(raw)=='82779e8ca561d864395166df30786ffcf19d6c43080e9a8be71e5b6a8d742186'
 q=json.loads(raw);assert q['terminal']=='FULL_PASS_ONLY'and q['source']==list(OLD)and q['sourceExact']and q['expectedCounts']==[500,5039]and q['exactCounts']and H(P('/tmp/combined-dirty-idb-1315-full.log').read_bytes())==q['logSHA']
 r=P('/tmp/combined-dirty-idb-1315-root-adoption-proof.json');assert H(r.read_bytes())=='ccc77b0b3938ed909bfa052f47e43efcfb268280c29c23f2b79e8f647dcc88f6';v=json.loads(r.read_bytes());assert v['terminal']=='ROOT_VERIFIED_ADOPTED_COMBINED_BASE'and v['source']==list(OLD)and v['commit']=='c5115491ae553656e3a093a03183fd5f33b8b6c0'
 assert H((BASE/'vite.config.ts').read_bytes())=='57f67251a0bba70e11c72aeb8eef7a4d31059155478185754b6b1614f87f1354'
 assert H((BASE/'src/lib/openingGeometry2D.test.ts').read_bytes())=='658ffbc59c8d832bbb3f6d2f5fb3a5beb579e69278674906e884272aaa125801'
 assert H((BASE/'src/lib/openingLocationPairedDrawingSetV2.test.ts').read_bytes())=='a4b397021f2823deebe7470a729e65388f70107400cc204f9b5846bd58a0f933'
 assert H((BASE/'src/lib/planSvg.ts').read_bytes())=='d2ade7002559d868cdf0dadd0c29d9aef5c7a0bed1fc540b40d96ebf6fd1da04'
 for p,h in [('/tmp/generic-opening-detail-1317-source-actual/receipt.json','c809c78e7c0860619f762c02c8034eb0c3985331b55cd1f896fe51132023c101'),('/tmp/generic-opening-detail-1317-raster-actual/independent-compare.json','88cb0466d0d31aca0afeb0d4fd0e21a8e3d354a40d040ae1e020a6d2bb43cbd6'),('/tmp/generic-opening-detail-1317-target.json','5963cc80a45267f83091250a102c5197a2edae4bda7476dc2d473872a0ab55a0'),('/tmp/generic-opening-detail-1317-actual.json','42dd8163b889724796caabc16b7709e83c59bc0e6192c0af2130d7ddf6c9cae7')]:assert H(P(p).read_bytes())==h,p
 samplepins(BASE)
 for k in FILES:assert k not in a;payload(k)
 d={**a,**{k:sig(payload(k))for k in FILES}};assert inv(d)==NEW
 return a,i,d
def verify(r,actual=False):
 a,i,d=pre();b,j=source(r,True);assert b==d and inv(b)==NEW and all(i[k][:2]!=j[k][:2]for k in a)
 assert all((r/n).read_bytes()==(BASE/n).read_bytes()and not(r/n).is_symlink()for n in CFG)
 assert all((r/n).is_symlink()and (r/n).resolve(strict=True)==(BASE/n).resolve(strict=True)for n in LINKS)
 samplepins(r);sc=scripts(BASE)
 if actual:
  w=WORK.read_bytes();assert G(w)==WORKG and (r/REL).stat().st_nlink==1 and (r/REL).read_bytes()==w
  sc={**sc,REL.removeprefix('scripts/'):sig(w)}
 assert scripts(r)==sc
 assert (len(list((r/'scripts').rglob('*.actual.test.ts')))==1 if actual else not any((r/'scripts').rglob('*.actual.test.ts')))
def rec(t):return P(str(PREFIX)+'-'+t+'.json')
def log(t):return P(str(PREFIX)+'-'+t+'.log')
def write(p,d):
 fresh(p);p.write_text(json.dumps(d,ensure_ascii=False,indent=2)+'\n');print(p.read_text(),flush=True)
def copy(r,actual=False):
 a,i,d=pre();fresh(r);assert shutil.disk_usage(r.parent).free>=100*1024*1024
 r.mkdir()
 for n in ('src','assets','scripts'):shutil.copytree(BASE/n,r/n,symlinks=True,copy_function=shutil.copy2)
 for n in CFG:shutil.copy2(BASE/n,r/n)
 for n in LINKS:assert (BASE/n).is_symlink();(r/n).symlink_to((BASE/n).resolve(strict=True),target_is_directory=True)
 for k in FILES:fresh(r/k);(r/k).write_bytes(payload(k))
 if actual:
  w=WORK.read_bytes();assert G(w)==WORKG;fresh(r/REL);(r/REL).write_bytes(w)
 verify(r,actual);assert source(BASE)==(a,i)
 write(rec('actual-stage'if actual else'stage'),{'terminal':'GENERIC_OPENING_ACTUAL_ISOLATED_STAGE_EXACT'if actual else'GENERIC_OPENING_NORMAL_PRIVATE_STAGE_EXACT','source':NEW,'base':OLD,'paths':FILES,'normalScripts57Untouched':True,'privateWorkerOnlyActualStage':actual,'ordinarySourceUnchanged':True,'publicActivation':False,'adoption':False})
def mem(t):
 m=int(re.search(r'^MemAvailable:\s+(\d+) kB$',P('/proc/meminfo').read_text(),re.M).group(1))
 if m<4194304:
  p=rec(t+'-resource-first-hold')
  if not p.exists():write(p,{'terminal':'HOLD_BEFORE_EXECUTION','task':t,'MemAvailableKiB':m,'minimumKiB':4194304})
  raise SystemExit(f'resource HOLD {t} {m} KiB')
 return m
def cpu():return re.search(r'^Cpus_allowed_list:\s+(\S+)',P('/proc/self/status').read_text(),re.M)[1].split(',')[0].split('-')[0]
def env():
 e=os.environ.copy()
 for k in list(e):
  if k.startswith('VITE_')or k=='NODE_OPTIONS':e.pop(k,None)
 e['FP_GENERIC_OPENING_OUT']='/tmp/generic-opening-detail-1317-v3-source-actual';return e
def prior(t):
 p=P(str(PRIOR)+'-'+t+'.json');l=P(str(PRIOR)+'-'+t+'.log');q=json.loads(p.read_bytes());assert q['terminal']==t.upper()+'_PASS_ONLY'and q['source']==list(NEW)and q['sourceExact']and H(l.read_bytes())==q['logSHA'];return q
def actualstage():
 verify(B)
 for t in ('target','app-tsc','node-tsc'):prior(t)
 assert H(P('/tmp/generic-opening-detail-1317-v2-actual.log').read_bytes())=='5ecf3aafdea26d0f67affae0c4e223c97f637c8e4d08b6f00de2d37713eedac7'
 assert H(P('/tmp/generic-opening-detail-1317-v2-actual.json').read_bytes())=='32e447aa133e0987952a9d3809ffb73e090894d32a057a75da71a8947d9cfeab'
 assert not P('/tmp/generic-opening-detail-1317-v2-source-actual').exists()
 fresh(rec('actual-stage'));copy(A,True)
def run(t):
 r=A if t=='actual'else B;verify(r,t=='actual')
 if t!='target':prior('target')
 if t in ('node-tsc','actual'):prior('app-tsc')
 if t=='actual':prior('node-tsc')
 if t=='target':cmd=['./node_modules/.bin/vitest','run','src/lib/genericOpeningDetailReferenceV1.test.ts','src/lib/openingGeometry2D.test.ts','src/lib/openingLocationPairedDrawingSetV2.test.ts','--maxWorkers=1','--exclude','evidence/**'];expected=[3,28]
 elif t=='actual':
  for p in ['/tmp/generic-opening-detail-1317-v3-source-actual','/tmp/generic-opening-detail-1317-v3-identity-actual']:fresh(P(p))
  cmd=['./node_modules/.bin/vitest','run',REL,'--maxWorkers=1','--exclude','evidence/**'];expected=[1,1]
 else:cmd=['./node_modules/.bin/tsc','--noEmit','-p','tsconfig.'+('app'if t=='app-tsc'else'node')+'.json'];expected=None
 m=mem(t);fresh(log(t));fresh(rec(t));cmd=['taskset','-c',cpu(),*cmd]
 with log(t).open('xb')as f:p=subprocess.run(cmd,cwd=r,env=env(),stdout=f,stderr=subprocess.STDOUT)
 raw=log(t).read_bytes();ok=p.returncode==0;checks={}
 try:verify(r,t=='actual');checks['sourceExact']=True
 except Exception as ex:ok=False;checks.update(sourceExact=False,sourceError=str(ex))
 if expected:
  clean=re.sub(rb'\x1b\[[0-?]*[ -/]*[@-~]',b'',raw);a=re.search(rb'Test Files\s+(\d+) passed \((\d+)\)',clean);b=re.search(rb'Tests\s+(\d+) passed \((\d+)\)',clean)
  got=[int(a[1])if a else None,int(b[1])if b else None];valid=bool(a and b and got==expected and int(a[2])==expected[0]and int(b[2])==expected[1]);checks.update(actualCounts=got,expectedCounts=expected,exactCounts=valid);ok=ok and valid
 if t=='actual'and ok:
  try:
   z=P('/tmp/generic-opening-detail-1317-v3-source-actual/receipt.json');q=json.loads(z.read_bytes());assert q['terminal']=='GENERIC_OPENING_REFERENCE_TWO_CASE_SOURCE_PASS_ONLY'and q['source']==list(NEW)and q['negativeNoArtifact']==6 and q['ordinaryBeforeAfterExact']and q['priorV1ExactInverseExceptRowLayout']and q['oldOrdinaryBytesExact']and not q['primaryPlanRendered'];checks['workerReceiptSHA']=H(z.read_bytes())
  except Exception as ex:ok=False;checks['workerReceiptHold']=str(ex)
 write(rec(t),{'terminal':t.upper()+'_PASS_ONLY'if ok else'HOLD','source':NEW,'argv':cmd,'returncode':p.returncode,'logSHA':H(raw),'logBytes':len(raw),'MemAvailableKiB':m,**checks,'publicActivation':False,'adoption':False})
 return 0 if ok else 2
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('task',choices=['pre','verify','prepare-actual','actual']);t=p.parse_args().task
 if t=='pre':pre();print('GENERIC_OPENING_1317_PRE_EXACT')
 elif t=='verify':verify(B);print('GENERIC_OPENING_1317_STAGE_EXACT')
 elif t=='prepare-actual':actualstage()
 else:sys.exit(run(t))
