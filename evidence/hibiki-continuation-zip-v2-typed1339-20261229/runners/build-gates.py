"""Both ATELIER private and default builds must remain exact to 1337; no HIBIKI runtime wiring."""
from pathlib import Path as P
import importlib.util,json,subprocess,argparse
D=P('/tmp/hibiki-continuation-zip-v2-typed-runners');spec=importlib.util.spec_from_file_location('gate',D/'stage-target-tsc.py');g=importlib.util.module_from_spec(spec);spec.loader.exec_module(g)
FLAG='VITE_ATELIER_DRAWING_REFERENCE_CHAIN_V1_PRIVATE';CONFLICTS=['VITE_FLOOR_POINT_PLACEMENT_PILOT','VITE_FICTIONAL_PROJECT_CATALOG_CANDIDATE','VITE_WALKTHROUGH_PACKAGE_V4_PRIVATE','VITE_OPENING_LOCATION_PAIRED_DRAWING_V2_PRIVATE','VITE_GENERIC_OPENING_DETAIL_REFERENCE_V1_PRIVATE']
def inv(root):
 files={p.relative_to(root).as_posix():[p.stat().st_size,g.sha(p)]for p in root.rglob('*')if p.is_file()};assert len(files)==8;return files
def run(mode,index):
 g.stagegate();[g.prior(k)for k in ('target','app-tsc','node-tsc')]
 tag=mode if mode!='conflict' else 'conflict-'+str(index);base=P('/tmp/hibiki-atelier-composition-1337-dist-'+mode);out=P(str(g.PREFIX)+'-dist-'+tag);log=P(str(g.PREFIX)+'-build-'+tag+'.log');receipt=P(str(g.PREFIX)+'-build-'+tag+'.json')
 for p in (out,log,receipt):g.fresh(p)
 env=g.env(FLAG if mode!='default-off'else None)
 if mode=='conflict':env[CONFLICTS[index]]='1'
 mem=g.mem();cmd=['taskset','-c',g.cpu(),'./node_modules/.bin/vite','build','--outDir',str(out)]
 with log.open('xb')as f:r=subprocess.run(cmd,cwd=g.B,env=env,stdout=f,stderr=subprocess.STDOUT)
 g.stagegate()
 if mode=='conflict':
  ok=r.returncode!=0 and not out.exists() and 'Private ATELIER drawing reference cannot be combined with another private UI pilot.' in log.read_text()
  details={'conflictFlag':CONFLICTS[index],'noDist':not out.exists()}
 else:
  prior=json.loads(P('/tmp/hibiki-atelier-composition-1337-build-'+mode+'.json').read_bytes());old=inv(base);assert old==prior['artifacts']
  actual=inv(out)if out.exists() else {}
  exact=set(actual)==set(old)and all(g.exact(out/k,base/k)for k in old)
  ok=r.returncode==0 and exact;details={'all8DirectByteExact1337':exact,'artifacts':actual}
 g.write(receipt,{'terminal':'HIBIKI_CONTINUATION_ZIP_V2_1339_TYPED_'+tag.upper()+'_STATIC_PASS_ONLY'if ok else'HOLD','source':g.CANDIDATE,'actualExit':r.returncode,'sourceExact':True,'logSHA':g.sha(log),'argv':cmd,'MemAvailableKiB':mem,**details,'hibikiRuntimeWiring':False,'browserActual':False,'adoption':False,'publicDeployment':False})
 if not ok:raise SystemExit(r.returncode or 2)
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('mode',choices=['default-off','private-on','conflict']);p.add_argument('--index',type=int,choices=range(5));a=p.parse_args();assert (a.index is None)==(a.mode!='conflict');run(a.mode,a.index)
