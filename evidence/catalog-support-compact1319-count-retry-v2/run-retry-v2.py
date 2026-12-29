"""Count-only retry of exact catalog support compact1319. Candidate, tests and
resource constraints unchanged. Original first terminal HOLD preserved verbatim."""
from pathlib import Path as P
import argparse,hashlib,importlib.util,json,re,os,subprocess
ROOT=P('/tmp/run-catalog-support-compact1319.py')
assert hashlib.sha256(ROOT.read_bytes()).hexdigest()=='3d2cdbbcf8d5125200fdd0a90f05816d780f47b3e8aa4c979145a6dbd456473b'
spec=importlib.util.spec_from_file_location('catalogsupport1319original',ROOT);original=importlib.util.module_from_spec(spec);spec.loader.exec_module(original)
A,B,BASE,CANDIDATE=original.A,original.B,original.BASE,original.CANDIDATE
FLAGS,TARGET=original.FLAGS,original.TARGET
sha,inv,exact,fp,assets,env,mem,cpu,fresh,write,counts=(getattr(original,k)for k in ['sha','inv','exact','fp','assets','env','mem','cpu','fresh','write','counts'])
PREFIX=P('/tmp/catalog-support-compact1319-count-retry-v2')
PROOF=P('/tmp/catalog-support-compact1319-test-registration-count-proof.json');PROOF_SHA='a8eda1235f2c27b9f29db5b8d8211f01608369549e3997b7610d34b3f448c708';PROOF_GIT='10c536af676f05fee3ce6ee9126edd996ec5e344'
H=lambda b:hashlib.sha256(b).hexdigest()
oid=lambda b:hashlib.sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest()
ORIGINALS=json.loads("[{\"path\":\"/tmp/catalog-support-compact1319-target.json\",\"bytes\":913,\"sha256\":\"628477746fd4c1723184062fc75e25517091a96c9b3925d6088d7f774abf4c2c\",\"git\":\"1beef17bc969c274aa0c975461cdeba87490aef3\"},{\"path\":\"/tmp/catalog-support-compact1319-target.log\",\"bytes\":232,\"sha256\":\"e18014127ff5880642607412bd1e24d1d57bc21080d9203e4efe387ff7673244\",\"git\":\"5af1e8d362149cb92f6dec5defc283fea9256b05\"},{\"path\":\"/tmp/catalog-support-compact1319-stage.json\",\"bytes\":1954,\"sha256\":\"5f9b75b737ed6d99c2948d61bf49380fd271317bbb05b9629b5e0ded62752079\",\"git\":\"2c8519c9999f4407548a9c75a2dba29275853439\"}]")
old_rec,old_log,old_stagegate=original.rec,original.log,original.stagegate
def rec(n):return old_rec(n)if n=='stage'else P(str(PREFIX)+'-'+n+'.json')
def log(n):return old_log(n)if n=='stage'else P(str(PREFIX)+'-'+n+'.log')
def oldhold():
 assert H(P('/tmp/run-catalog-support-compact1319-count-retry.py').read_bytes())=='a225ef1fe534df1cc45f664a8acf5ef5620df3c761cbafb2b9be1b7b7c9cee3f'
 for x in ORIGINALS:
  b=P(x['path']).read_bytes();assert len(b)==x['bytes'] and H(b)==x['sha256'] and oid(b)==x['git']
 r=json.loads(old_rec('target').read_bytes());lograw=old_log('target').read_text()
 assert r['terminal']=='HOLD' and r['source']==CANDIDATE and r['expectedCounts']==[7,134] and r['actualExit']==0 and r['sourceExact'] and not r['exactCounts']
 assert r['logSHA']==sha(old_log('target'))
 assert re.search(r'Test Files\s+7 passed \(7\)',lograw) and re.search(r'Tests\s+137 passed \(137\)',lograw)
def countgate():
 oldhold();b=PROOF.read_bytes();assert H(b)==PROOF_SHA and oid(b)==PROOF_GIT
 q=json.loads(b)
 assert q['terminal']=='CATALOG_SUPPORT_COMPACT_1319_STATIC_TEST_REGISTRATION_COUNT_PROOF_ONLY'and q['base']==BASE and q['candidate']==CANDIDATE
 assert q['correctedCounts']==[7,137] and q['baselineExistingSixTotal']==134 and q['candidateNewTests']==3
 assert not q['actualTestExecution'] and not q['vitestListExecution']
 assert [x['path']for x in q['files']]==TARGET
 assert sum(x['discoveredCount']for x in q['files'])==137
 assert sum(x['discoveredCount']for x in q['files']if x['base']is not None)==134
 for x in q['files']:
  c=(B/x['path']).read_bytes();v=x['candidate'];assert len(c)==v['bytes'] and H(c)==v['sha256']and oid(c)==v['git']
  if x['base']is None:assert not(A/x['path']).exists()
  else:assert (A/x['path']).read_bytes()==c and x['unchangedFromBase']
  assert len(re.findall(r'\bit\s*\(',c.decode()))==x['plainItCalls'] and len(re.findall(r'\bit\.each\s*\(',c.decode()))==len(x['each'])
  assert x['discoveredCount']==x['plainItCalls']+sum(e['rows']for e in x['each'])+sum(e['extraOverSyntacticCount']for e in x['topLevelRegistrationLoops'])
 p=next(x for x in q['files']if x['path'].endswith('InspectorBasicPlacementOrder.test.tsx'))
 s=(B/p['path']).read_text()
 loop=re.search(r'for\(const \[readOnly,locked\] of (\[\[false,false\],\[true,false\],\[false,true\],\[true,true\]\]) as const\)\{',s)
 calls=list(re.finditer(r'\bit\s*\(',s))
 assert loop and len(calls)==1 and calls[0].start()>loop.end()
 registration=p['topLevelRegistrationLoops'][0]
 assert s.count('\n',0,loop.start())+1==registration['line'] and s.count('\n',0,calls[0].start())+1==registration['plainCallLine']
 assert H(loop.group(1).encode())==p['topLevelRegistrationLoops'][0]['arraySHA256'] and p['discoveredCount']==4
 return {'terminal':'CATALOG_SUPPORT_COMPACT_1319_COUNT_RETRY_V2_PRECHECK_ONLY','base':BASE,'source':CANDIDATE,'oldHold':ORIGINALS,'countProofSHA':PROOF_SHA,'countProofGit':PROOF_GIT,'oldExpectedCounts':[7,134],'correctedCounts':[7,137],'existingBaselineTests':134,'newTests':3,'reason':'unchanged InspectorBasicPlacementOrder has four registration-loop cases, previously counted one syntactic it; +3 correction','sourceOrTestChanged':False,'browserActual':False,'adoption':False}
def stagegate():
 old_stagegate();assert json.loads(rec('precheck').read_bytes())==countgate()
original.rec=rec;original.log=log;original.stagegate=stagegate
prior=original.prior
def pre():
 old_stagegate();fresh(rec('precheck'));write(rec('precheck'),countgate());stagegate();print('CATALOG_SUPPORT_COMPACT_1319_COUNT_RETRY_V2_PRECHECK_ONLY',flush=True)
def run(n):
 stagegate();want=None
 if n=='target':cmd=['./node_modules/.bin/vitest','run','--maxWorkers=1','--exclude','evidence/**',*TARGET];want=[7,137]
 elif n in ('app-tsc','node-tsc'):
  prior('target');cmd=['./node_modules/.bin/tsc','--noEmit','-p','tsconfig.app.json'if n=='app-tsc'else'tsconfig.node.json']
 elif n=='full':
  for k in ['target','app-tsc','node-tsc']:prior(k)
  cmd=['npm','test','--','--maxWorkers=1'];want=[503,5059]
 else:raise ValueError(n)
 fresh(log(n));fresh(rec(n));cmd=['taskset','-c',cpu(),*cmd];mm=mem()
 with log(n).open('xb')as f:r=subprocess.run(cmd,cwd=B,env=env(),stdout=f,stderr=subprocess.STDOUT)
 ok=r.returncode==0;extra={}
 try:stagegate();extra['sourceExact']=True
 except Exception as e:ok=False;extra.update(sourceExact=False,sourceError=str(e))
 raw=log(n).read_text()
 if want:good=counts(raw,want);ok=ok and good;extra.update(expectedCounts=want,exactCounts=good)
 if n=='full':docs='Documentation links: 610 indexes checked, 0 broken.' in raw;ok=ok and docs;extra['docsNoBroken']=docs
 write(rec(n),{'terminal':n.upper()+'_PASS_ONLY'if ok else'HOLD','source':CANDIDATE,'actualExit':r.returncode,'argv':cmd,'logSHA':sha(log(n)),'MemAvailableKiB':mm,'countProofSHA':PROOF_SHA,'priorCountHoldPreserved':True,**extra,'browserActual':False,'publicActivation':False,'adoption':False})
 if not ok:raise SystemExit(r.returncode or 2)
if __name__=='__main__':
 a=argparse.ArgumentParser();a.add_argument('mode',choices=['pre','verify','target','app-tsc','node-tsc','full']);n=a.parse_args().mode
 if n=='pre':pre()
 elif n=='verify':stagegate();print('EXACT_COUNT_RETRY_V2_STAGE_AND_PROOF',flush=True)
 else:run(n)
