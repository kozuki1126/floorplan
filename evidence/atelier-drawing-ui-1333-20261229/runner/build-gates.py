"""Root-only sequential build gates: default exact, private-on-only, all five configured conflicts."""
from pathlib import Path as P
import importlib.util,json,subprocess,shutil,sys,argparse
D=P('/tmp/atelier-drawing-ui-1333-runners');spec=importlib.util.spec_from_file_location('gate',D/'stage-target-tsc.py');g=importlib.util.module_from_spec(spec);spec.loader.exec_module(g)
BASE=P('/tmp/atelier-drawing-chain-1327-dist-default-off');PREFIX='/tmp/atelier-drawing-ui-1333-'
FLAG='VITE_ATELIER_DRAWING_REFERENCE_CHAIN_V1_PRIVATE'
CONFLICTS=['VITE_FLOOR_POINT_PLACEMENT_PILOT','VITE_FICTIONAL_PROJECT_CATALOG_CANDIDATE','VITE_WALKTHROUGH_PACKAGE_V4_PRIVATE','VITE_OPENING_LOCATION_PAIRED_DRAWING_V2_PRIVATE','VITE_GENERIC_OPENING_DETAIL_REFERENCE_V1_PRIVATE']
def inv(root):
 m={p.relative_to(root).as_posix():[p.stat().st_size,g.sha(p)]for p in root.rglob('*')if p.is_file()};assert len(m)==8;return m
def run(mode,index):
 g.stagegate();[g.prior(k)for k in ('target','app-tsc','node-tsc')]
 t=json.loads(P(PREFIX+'transformed-tsc.json').read_bytes());assert t['terminal']=='TRANSFORMED_APP_TSC_PASS_ONLY' and t['source']==g.CANDIDATE and t['sourceExact']
 prior=json.loads(P('/tmp/atelier-drawing-chain-1327-build-default-off.json').read_bytes());bi=inv(BASE);assert prior['terminal']=='CHAIN_DORMANT_DEFAULT_OFF_STATIC_EXACT_ONLY' and prior['all8ByteExact'] and bi==prior['artifacts']
 name=mode if mode!='conflict' else 'conflict-'+str(index);out=P(PREFIX+'dist-'+name);log=P(PREFIX+'build-'+name+'.log');q=P(PREFIX+'build-'+name+'.json')
 for p in (out,log,q):g.fresh(p)
 if mode!='default-off':assert json.loads(P(PREFIX+'build-default-off.json').read_bytes())['terminal']=='ATELIER_UI_DEFAULT_OFF_STATIC_EXACT_ONLY'
 assert shutil.disk_usage('/tmp').free>=140*1024*1024
 mem=g.mem();env=g.env(FLAG if mode!='default-off'else None)
 if mode=='conflict':env[CONFLICTS[index]]='1'
 cmd=['taskset','-c',g.cpu(),'./node_modules/.bin/vite','build','--outDir',str(out)]
 with log.open('xb')as f:r=subprocess.run(cmd,cwd=g.B,env=env,stdout=f,stderr=subprocess.STDOUT)
 g.stagegate()
 if mode=='conflict':
  ok=r.returncode!=0 and 'Private ATELIER drawing reference cannot be combined with another private UI pilot.' in log.read_text() and not out.exists()
  terminal='ATELIER_UI_FLAG_CONFLICT_FAIL_CLOSED_ONLY' if ok else'HOLD';art={};extra={'conflictFlag':CONFLICTS[index],'noDist':not out.exists()}
 else:
  art=inv(out)if out.exists()else{};same=set(art)==set(bi);m=(out/'index.html').read_bytes()if out.exists()else b''
  markers=[b'atelier-private-reference-action',b'ATELIER-FP-01-private-japanese-reference.svg',b'source-ordinary-not-pinned']
  if mode=='default-off':
   exact=same and all(g.exact(out/k,BASE/k)for k in bi);ok=r.returncode==0 and exact and all(k not in m for k in markers)
   terminal='ATELIER_UI_DEFAULT_OFF_STATIC_EXACT_ONLY'if ok else'HOLD';extra={'all8DirectByteExact':exact,'privateMarkersAbsent':all(k not in m for k in markers)}
  else:
   seven=same and all(g.exact(out/k,BASE/k)for k in bi if k!='index.html')
   labels=all(k.encode()in m for k in ('SVG図面','PNG画像','DXF','A3設計図PDF','ZIP一括'))
   ok=r.returncode==0 and seven and art.get('index.html')!=bi['index.html'] and all(k in m for k in markers) and labels
   terminal='ATELIER_UI_PRIVATE_ON_STATIC_BUILD_ONLY'if ok else'HOLD';extra={'nonIndex7DirectByteExact':seven,'privateMarkersPresent':all(k in m for k in markers),'normalLabelsPresent':labels,'indexChanged':art.get('index.html')!=bi['index.html']}
 g.write(q,{'terminal':terminal,'source':g.CANDIDATE,'actualExit':r.returncode,'sourceExact':True,'logSHA':g.sha(log),'argv':cmd,'MemAvailableKiB':mem,'artifacts':art,**extra,'actualRawExports':False,'browserActual':False,'adoption':False,'publicDeployment':False})
 if not ok:raise SystemExit(r.returncode or 2)
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('mode',choices=('default-off','private-on','conflict'));p.add_argument('--index',type=int,choices=range(5));a=p.parse_args();assert (a.index is not None)==(a.mode=='conflict');run(a.mode,a.index)
