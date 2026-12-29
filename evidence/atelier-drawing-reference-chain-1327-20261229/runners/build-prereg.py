"""Root-only optional static build checks for dormant pure chain. No UI activation or actual normal export claim."""
from pathlib import Path as P
import importlib.util,json,hashlib,os,subprocess,shutil,sys,argparse
D=P('/tmp/atelier-drawing-chain-1327-runners');BASE=P('/tmp/floor-point-ghost-precision1317-v2-resource-retry-dist-off')
spec=importlib.util.spec_from_file_location('stage_gate',D/'stage-target-tsc.py');g=importlib.util.module_from_spec(spec);spec.loader.exec_module(g)
PREFIX='/tmp/atelier-drawing-chain-1327-'
FLAG='VITE_ATELIER_DRAWING_REFERENCE_CHAIN_V1_PRIVATE'
def inventory(root):
 m={p.relative_to(root).as_posix():[p.stat().st_size,g.sha(p)]for p in root.rglob('*')if p.is_file()}
 assert len(m)==8
 return m
def run(mode):
 g.stagegate()
 for x in ('target','app-tsc','node-tsc'):g.prior(x)
 receipt=json.loads(P('/tmp/floor-point-ghost-precision1317-v2-resource-retry-build-off.json').read_bytes())
 assert receipt['source']==g.BASE and receipt['actualExit']==0 and receipt['gates']['all8DirectExactAdopted']
 baseInv=inventory(BASE);assert baseInv==receipt['artifacts']
 if mode=='flag-on-unwired':
  p=P(PREFIX+'build-default-off.json');q=json.loads(p.read_bytes());assert q['terminal']=='CHAIN_DORMANT_DEFAULT_OFF_STATIC_EXACT_ONLY' and q['all8ByteExact']
  assert inventory(P(PREFIX+'dist-default-off'))==baseInv
 out=P(PREFIX+'dist-'+mode);log=P(PREFIX+'build-'+mode+'.log');record=P(PREFIX+'build-'+mode+'.json')
 for p in (out,log,record):g.fresh(p)
 assert shutil.disk_usage('/tmp').free>=140*1024*1024
 mem=g.mem();env=g.env(FLAG if mode=='flag-on-unwired' else None)
 cmd=['taskset','-c',g.cpu(),'./node_modules/.bin/vite','build','--outDir',str(out)]
 with log.open('xb')as f:cp=subprocess.run(cmd,cwd=g.B,env=env,stdout=f,stderr=subprocess.STDOUT)
 try:
  g.stagegate();observed=inventory(out)
  exact=observed==baseInv and all(g.exact(out/k,BASE/k)for k in baseInv)
  html=(out/'index.html').read_bytes()
  markersAbsent=all(x not in html for x in [b'ATELIER_PRIVATE_DRAWING_CHAIN_REFERENCE_ONLY',b'ATELIER-FP-01-private-japanese-reference.svg',b'atelier-japanese-label-reference-v1',b'VITE_ATELIER_DRAWING_REFERENCE_CHAIN_V1_PRIVATE'])
  ok=cp.returncode==0 and exact and markersAbsent
 except Exception as e:
  observed={};exact=False;markersAbsent=False;ok=False
 terminal=('CHAIN_DORMANT_DEFAULT_OFF_STATIC_EXACT_ONLY'if mode=='default-off'else'CHAIN_FLAG_ON_UNWIRED_STATIC_EXACT_ONLY')if ok else'HOLD'
 g.write(record,{'terminal':terminal,'source':g.CANDIDATE,'base':g.BASE,'actualExit':cp.returncode,'argv':cmd,'memAvailableKiB':mem,'logSHA':g.sha(log),'all8ByteExact':exact,'privateMarkersAbsent':markersAbsent,'sourceExact':True if ok else False,'artifacts':observed,'newFlagOn':mode=='flag-on-unwired','runtimeWiring':False,'actualNormalExports':False,'browserActual':False,'adoption':False,'publicDeployment':False})
 if not ok:raise SystemExit(cp.returncode or 2)
if __name__=='__main__':
 a=argparse.ArgumentParser();a.add_argument('mode',choices=['default-off','flag-on-unwired']);run(a.parse_args().mode)
