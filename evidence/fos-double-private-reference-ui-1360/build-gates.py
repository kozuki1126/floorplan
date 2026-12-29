"""Pure FOS candidate builds must be byte-exact against adopted1356 four configurations."""
from pathlib import Path as P
import argparse,importlib.util,json,subprocess,shutil
D=P('/tmp/fos-private-reference-ui-after-search1360');sp=importlib.util.spec_from_file_location('gate',D/'stage.py');g=importlib.util.module_from_spec(sp);sp.loader.exec_module(g)
FLAGS={'off':None,'floor':'VITE_FLOOR_POINT_PLACEMENT_PILOT','atelier':'VITE_ATELIER_DRAWING_REFERENCE_CHAIN_V1_PRIVATE','hibiki':'VITE_CONTINUATION_SCHEDULE_REFERENCE_PACKAGE_V2_PRIVATE'}
def inv(r):
 return {p.relative_to(r).as_posix():[p.stat().st_size,g.sha(p)]for p in r.rglob('*')if p.is_file()}
def exact(a,b):
 if a.stat().st_size!=b.stat().st_size:return False
 with a.open('rb')as f,b.open('rb')as h:
  while 1:
   x,y=f.read(1<<20),h.read(1<<20)
   if x!=y:return False
   if not x:return True
def run(mode):
 g.gate();[g.prior(n)for n in ('target','app-tsc','node-tsc')]
 base=P('/tmp/catalog-reset1356-dist-'+mode);pr=json.loads(P('/tmp/catalog-reset1356-build-'+mode+'.json').read_bytes())
 old=inv(base);assert old==pr['artifacts'] and len(old)==8 and pr['source']==g.BASE and pr['terminal']=='CATALOG_RESET_1356_'+mode.upper()+'_STATIC_PASS_ONLY' and all(pr['gates'].values())
 out=D/('dist-'+mode);log=D/('build-'+mode+'.log');receipt=D/('build-'+mode+'.json')
 for p in (out,log,receipt):assert not p.exists()
 assert shutil.disk_usage('/tmp').free>=140*1024*1024;m=g.mem();cmd=['taskset','-c',g.cpu(),'./node_modules/.bin/vite','build','--outDir',str(out)]
 with log.open('xb')as f:r=subprocess.run(cmd,cwd=g.B,env=g.env(FLAGS[mode]),stdout=f,stderr=subprocess.STDOUT)
 g.gate();new=inv(out)if out.exists()else {};same=set(new)==set(old) and all(exact(base/k,out/k)for k in old)
 ok=r.returncode==0 and same
 receipt.write_text(json.dumps({'terminal':'FOS_DOUBLE_PRIVATE_REFERENCE_UI_1360_'+mode.upper()+'_STATIC_PASS_ONLY'if ok else'HOLD','base':g.BASE,'source':g.candidate_inventory(),'actualExit':r.returncode,'sourceExact':True,'all8DirectByteExactAdopted1356':same,'artifacts':new,'MemAvailableKiB':m,'logSHA':g.sha(log),'runtimePrivateFosActive':False,'adoption':False},indent=2)+'\n')
 if not ok:raise SystemExit(r.returncode or 2)
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('mode',choices=tuple(FLAGS));run(p.parse_args().mode)
