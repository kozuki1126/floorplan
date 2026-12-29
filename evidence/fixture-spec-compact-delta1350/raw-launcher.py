"""Root-only physical raw A0/B/A1 copies for fixture compact delta1350. No browser or branch changes."""
from pathlib import Path as P
import argparse,hashlib,importlib.util,json,os,re,shutil,subprocess
R=P('/tmp/run-fixture-spec-compact-delta1350.py')
assert hashlib.sha256(R.read_bytes()).hexdigest()=='3d8f8726181feee1101aeb81cc2789d0a426dce14b0106278f890975b40a17a5'
spec=importlib.util.spec_from_file_location('delta1350',R);s=importlib.util.module_from_spec(spec);spec.loader.exec_module(s);g=s.g
WORKER=P('/tmp/fixture-spec-compact-delta1350-raw.worker.ts')
WORKER_SHA='a029fb8a103247b2802616f0693095ce989435663beab7057e1581e0b022f734'
WORKER_GIT='fcc33a6fffeba62fadea1783fdcfd1abe00fa4d3'
ZIP_SHA='555ae7f236df1ddbe1cdda1806076badce754add8a592093fd953ae695df1fef'
H=lambda b:hashlib.sha256(b).hexdigest()
FOUR={'plan.dxf','native.json','fixtures.csv','zones.csv','specification.csv'}
EXPECTED={'yoru':FOUR|{'ordinary-plan.svg'},'atelier':FOUR|{'ordinary-plan.svg'},'hibiki':FOUR}
ARMS=['A0','B','A1']
def paths(mode):
 return (P(str(s.PREFIX)+'-raw-stage-'+mode),P(str(s.PREFIX)+'-raw-'+mode),P(str(s.PREFIX)+'-raw-'+mode+'.log'),P(str(s.PREFIX)+'-raw-'+mode+'-launcher.json'))
def workerGate():
 b=WORKER.read_bytes();assert not WORKER.is_symlink() and H(b)==WORKER_SHA and hashlib.sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest()==WORKER_GIT
 return b
def priorArm(mode):
 _,out,log,q=paths(mode);r=json.loads((out/'receipt.json').read_bytes())
 assert r['terminal']=='FIXTURE_SPEC_COMPACT_DELTA_1350_RAW_'+mode+'_PASS_ONLY' and r['source']==(s.CANDIDATE if mode=='B'else s.BASE)
 assert r['privateActionSimulated'] and r['privateRawArchiveProduced'] and r['privateArchiveSHA']==ZIP_SHA
 assert not any(r[k]for k in ['actualBrowser','realDownload','pdfActual','glbActual','zipActual','adoption'])
 assert re.search(r'Test Files\s+1 passed \(1\)',log.read_text())and re.search(r'Tests\s+1 passed \(1\)',log.read_text())
 assert {x.name for x in out.iterdir()}==set(EXPECTED)|{'receipt.json','private-continuation-reference.zip'}
 assert [x['case']for x in r['cases']]==list(EXPECTED);assert g.sha(out/'private-continuation-reference.zip')==ZIP_SHA
 assert g.exact(out/'private-continuation-reference.zip',P('/tmp/hibiki-continuation-ui-v2-nudge-1349-raw-B/private-continuation-reference.zip'))
 for x in r['cases']:
  case=x['case'];assert x['negativeNoSvg']==(case=='hibiki') and x['directHistoricalRawExact']
  assert set(x['filesHash'])==EXPECTED[case]and {p.name for p in (out/case).iterdir()}==EXPECTED[case]
  for k,v in x['filesHash'].items():
   p=out/case/k;assert p.is_file()and not p.is_symlink()and p.stat().st_size==v['bytes']and g.sha(p)==v['sha256']
   if mode!='A0':assert g.exact(p,paths('A0')[1]/case/k)
   if k!='specification.csv':assert g.exact(p,P('/tmp/hibiki-continuation-ui-v2-nudge-1349-raw-B')/case/k)
 assert sum(len(x['filesHash'])for x in r['cases'])==17
 if mode!='A0':assert g.exact(out/'private-continuation-reference.zip',paths('A0')[1]/'private-continuation-reference.zip')
 return r
def pre(mode=None,staged=False):
 s.basegate();workerGate()
 if staged:
  s.stagegate();[s.prior(n)for n in ['target','app-tsc','node-tsc']]
  for n in ['off','floor','atelier','hibiki']:
   q=s.rec('build-'+n);r=json.loads(q.read_bytes());assert r['terminal']=='FIXTURE_SPEC_COMPACT_DELTA_1350_'+n.upper()+'_STATIC_PASS_ONLY' and r['source']==s.CANDIDATE and r['sourceExact'] and r['actualExit']==0 and all(r['gates'].values()) and r['logSHA']==g.sha(s.log('build-'+n))
  if mode:
   for a in ARMS[:ARMS.index(mode)]:
    priorArm(a);q=paths(a)[3];r=json.loads(q.read_bytes());assert r['terminal']=='FIXTURE_SPEC_COMPACT_DELTA_1350_RAW_LAUNCHER_'+a+'_PASS_ONLY'
def gates(S,W,source,worker=True):
 s.stagegate();a,b=g.inv(S,'src'),g.inv(W,'src')
 assert a==b and [len(b),g.fp(b)]==source
 assert all(not os.path.samefile(S/k,W/k)for k in a)
 a,b=g.inv(S,'scripts'),g.inv(W,'scripts');assert a==b and all(not os.path.samefile(S/k,W/k)for k in a)
 assert g.assets(S)==g.assets(W)
 for k in ['package.json','package-lock.json','tsconfig.json','tsconfig.app.json','tsconfig.node.json','index.html','README.md','vite.config.ts']:assert g.sha(S/k)==g.sha(W/k)
 for k in ['public','node_modules','docs','evidence','artifacts']:assert os.readlink(S/k)==os.readlink(W/k)
 if worker:assert (W/'private-raw-worker'/'actual.test.ts').read_bytes()==workerGate()
def run(mode):
 pre(mode,True);S=s.B if mode=='B'else s.A;source=s.CANDIDATE if mode=='B'else s.BASE
 W,OUT,LOG,Q=paths(mode)
 for p in (W,OUT,LOG,Q):g.fresh(p)
 mm=g.mem();assert shutil.disk_usage('/tmp').free>=140*1024*1024
 shutil.copytree(S,W,symlinks=True);gates(S,W,source,False)
 extra=W/'private-raw-worker';extra.mkdir();shutil.copy2(WORKER,extra/'actual.test.ts');gates(S,W,source)
 e=g.env();e['HIBIKI_CONTINUATION_PRIVATE_RAW_ARM']=mode;assert all(k not in e for k in g.FLAGS)
 cmd=['taskset','-c',g.cpu(),'./node_modules/.bin/vitest','run','private-raw-worker/actual.test.ts','--maxWorkers=1']
 with LOG.open('xb')as f:r=subprocess.run(cmd,cwd=W,env=e,stdout=f,stderr=subprocess.STDOUT)
 ok=r.returncode==0;detail={}
 try:
  gates(S,W,source);detail['sourceExact']=True
  if ok:
   priorArm(mode);detail['raw18ExactGate']=True
 except Exception as err:ok=False;detail.update(gateError=str(err))
 g.write(Q,{'terminal':'FIXTURE_SPEC_COMPACT_DELTA_1350_RAW_LAUNCHER_'+mode+'_PASS_ONLY'if ok else'HOLD','source':source,'workerGit':WORKER_GIT,'workerSHA':WORKER_SHA,'actualExit':r.returncode,'logSHA':g.sha(LOG),'MemAvailableKiB':mm,'actualBrowser':False,'realDownload':False,'privateControllerConsentStubOnly':True,'adoption':False,**detail})
 if not ok:raise SystemExit(r.returncode or 2)
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('mode',choices=['pre','A0','B','A1']);a=p.parse_args().mode
 if a=='pre':pre();print('FIXTURE_SPEC_COMPACT_DELTA_1350_RAW_SOURCE_PRECHECK_ONLY')
 else:run(a)
