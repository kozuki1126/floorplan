"""Root-only physical ABA worker copies; 18 raw current outputs/arm all equal
adopted1354 exact historical B. No browser, public action or private FOS runtime output."""
from pathlib import Path as P
import argparse,importlib.util,json,subprocess,shutil,os,re,hashlib
D=P('/tmp/fos-private-reference-ui-next');sp=importlib.util.spec_from_file_location('gate',D/'stage.py');g=importlib.util.module_from_spec(sp);sp.loader.exec_module(g)
W=D/'raw.worker.ts';ARMS=('A0','B','A1');old=P('/tmp/fos-near-reuse-rebase-20261229-typed/raw-B')
EX={'yoru':{'ordinary-plan.svg','plan.dxf','native.json','fixtures.csv','zones.csv','specification.csv'},'atelier':{'ordinary-plan.svg','plan.dxf','native.json','fixtures.csv','zones.csv','specification.csv'},'hibiki':{'plan.dxf','native.json','fixtures.csv','zones.csv','specification.csv'}}
def actual(mode):
 out=D/('raw-'+mode);r=json.loads((out/'receipt.json').read_bytes())
 assert r['terminal']=='FOS_DOUBLE_PRIVATE_REFERENCE_UI_1358_RAW_'+mode+'_PASS_ONLY'and r['source']==(g.candidate_inventory()if mode=='B'else g.BASE)
 assert len(r['cases'])==3 and r['privateActionSimulated'] and r['privateRawArchiveProduced'] and r['privateArchiveSHA']=='555ae7f236df1ddbe1cdda1806076badce754add8a592093fd953ae695df1fef'
 assert all(not r[k]for k in ('actualBrowser','realDownload','pdfActual','glbActual','zipActual','adoption'))
 assert {p.name for p in out.iterdir()}==set(EX)|{'receipt.json','private-continuation-reference.zip'}
 assert (out/'private-continuation-reference.zip').read_bytes()==(old/'private-continuation-reference.zip').read_bytes()
 for x in r['cases']:
  n=x['case'];assert set(x['filesHash'])==EX[n] and x['negativeNoSvg']==(n=='hibiki')
  assert {p.name for p in(out/n).iterdir()}==EX[n]
  for k,m in x['filesHash'].items():
   p=out/n/k;assert p.read_bytes()==(old/n/k).read_bytes() and g.sha(p)==m['sha256']and p.stat().st_size==m['bytes']
 assert sum(len(v['filesHash'])for v in r['cases'])==17
 return r
def pre():
 g.gate();[g.prior(n)for n in ('target','app-tsc','node-tsc')]
 for k in ('off','floor','atelier','hibiki'):
  r=json.loads((D/('build-'+k+'.json')).read_bytes());assert r['source']==g.candidate_inventory()and r['sourceExact']and r['actualExit']==0 and r['all8DirectByteExactAdopted1354']
def run(mode):
 pre();[actual(x)for x in ARMS[:ARMS.index(mode)]]
 S=g.B if mode=='B'else g.A;src=g.candidate_inventory()if mode=='B'else g.BASE
 w=D/('raw-stage-'+mode);out=D/('raw-'+mode);log=D/('raw-'+mode+'.log');rec=D/('raw-launcher-'+mode+'.json')
 for p in (w,out,log,rec):assert not p.exists()
 assert shutil.disk_usage('/tmp').free>=140*1024*1024;m=g.mem();shutil.copytree(S,w,symlinks=True)
 def gate():
  a=g.inv(S);b=g.inv(w);assert a==b and [len(b),g.fp(b)]==src and all(not os.path.samefile(S/k,w/k)for k in a)
  assert g.inv(S,'scripts')==g.inv(w,'scripts') and g.assets(S)==g.assets(w) and g.sha(S/'vite.config.ts')==g.sha(w/'vite.config.ts')
 gate();x=w/'private-raw-worker';x.mkdir();shutil.copy2(W,x/'actual.test.ts');assert (x/'actual.test.ts').read_bytes()==W.read_bytes()
 env=g.env();env['FOS_PRIVATE_RAW_ARM']=mode;cmd=['taskset','-c',g.cpu(),'./node_modules/.bin/vitest','run','private-raw-worker/actual.test.ts','--maxWorkers=1']
 with log.open('xb')as f:r=subprocess.run(cmd,cwd=w,env=env,stdout=f,stderr=subprocess.STDOUT)
 gate();ok=r.returncode==0;err=None
 try:
  if ok:actual(mode);assert re.search(r'Test Files\s+1 passed \(1\)',log.read_text())and re.search(r'Tests\s+1 passed \(1\)',log.read_text())
 except Exception as e:ok=False;err=str(e)
 rec.write_text(json.dumps({'terminal':'FOS_DOUBLE_PRIVATE_REFERENCE_UI_1358_RAW_LAUNCHER_'+mode+'_PASS_ONLY'if ok else'HOLD','source':src,'actualExit':r.returncode,'sourceExact':True,'workerSHA':g.sha(W),'MemAvailableKiB':m,'logSHA':g.sha(log),'raw18DirectExactAdopted1354':ok,'error':err,'actualBrowser':False,'adoption':False},indent=2)+'\n')
 if not ok:raise SystemExit(r.returncode or 2)
def verify():
 pre();[actual(x)for x in ARMS]
 r={'terminal':'FOS_DOUBLE_PRIVATE_REFERENCE_UI_1358_RAW18_ABA_DIRECT_EXACT_ADOPTED1354','source':g.candidate_inventory(),'raw18PerArm':True,'actualFiles54':True,'sourceMutation':False,'browserActual':False,'adoption':False}
 p=D/'raw-independent.json';assert not p.exists();p.write_text(json.dumps(r,indent=2)+'\n');print(r['terminal'])
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('mode',choices=(*ARMS,'verify'));q=p.parse_args().mode
 if q=='verify':verify()
 else:run(q)
