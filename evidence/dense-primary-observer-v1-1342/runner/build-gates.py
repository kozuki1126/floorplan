"""Default and two supported private builds exactly match exact 1341; no runtime HIBIKI hookup."""
from pathlib import Path as P
import importlib.util,json,subprocess,argparse
D=P('/tmp/dense-primary-observer-v1-runners');spec=importlib.util.spec_from_file_location('gate',D/'stage-target-tsc.py');g=importlib.util.module_from_spec(spec);spec.loader.exec_module(g)
FLAGS={'off':None,'floor':'VITE_FLOOR_POINT_PLACEMENT_PILOT','atelier':'VITE_ATELIER_DRAWING_REFERENCE_CHAIN_V1_PRIVATE'}
def inv(root):
 files={p.relative_to(root).as_posix():[p.stat().st_size,g.sha(p)]for p in root.rglob('*')if p.is_file()};assert len(files)==8;return files
def run(mode):
 g.stagegate();[g.prior(k)for k in ('target','app-tsc','node-tsc')]
 base=P('/tmp/hibiki-zip-v2-compact-1341-dist-'+mode);out=P(str(g.PREFIX)+'-dist-'+mode);log=P(str(g.PREFIX)+'-build-'+mode+'.log');receipt=P(str(g.PREFIX)+'-build-'+mode+'.json')
 for p in (out,log,receipt):g.fresh(p)
 env=g.env(FLAGS[mode]);mem=g.mem();cmd=['taskset','-c',g.cpu(),'./node_modules/.bin/vite','build','--outDir',str(out)]
 with log.open('xb')as f:r=subprocess.run(cmd,cwd=g.B,env=env,stdout=f,stderr=subprocess.STDOUT)
 g.stagegate()
 prior=json.loads(P('/tmp/hibiki-zip-v2-compact-1341-build-'+mode+'.json').read_bytes());old=inv(base);assert old==prior['artifacts']
 actual=inv(out)if out.exists() else {}
 exact=set(actual)==set(old)and all(g.exact(out/k,base/k)for k in old)
 ok=r.returncode==0 and exact
 g.write(receipt,{'terminal':'DENSE_PRIMARY_OBSERVER_V1_1342_'+mode.upper()+'_STATIC_PASS_ONLY'if ok else'HOLD','source':g.CANDIDATE,'actualExit':r.returncode,'sourceExact':True,'logSHA':g.sha(log),'argv':cmd,'MemAvailableKiB':mem,'all8DirectByteExact1341':exact,'artifacts':actual,'hibikiRuntimeWiring':False,'browserActual':False,'adoption':False,'publicDeployment':False})
 if not ok:raise SystemExit(r.returncode or 2)
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('mode',choices=tuple(FLAGS));a=p.parse_args();run(a.mode)
