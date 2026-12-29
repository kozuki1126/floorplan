"""Root-only exact ordinary/existing pilot static parity, HIBIKI V2 isolated private build, seven conflict failures."""
from pathlib import Path as P
import importlib.util,json,subprocess,argparse
D=P('/tmp/hibiki-complete-ui-v3-fos1369-ninth-runners');spec=importlib.util.spec_from_file_location('gate',D/'stage-target-tsc.py');g=importlib.util.module_from_spec(spec);spec.loader.exec_module(g)
FLAG='VITE_HIBIKI_LINKED_PRIMARY_REFERENCE_PACKAGE_V3_PRIVATE'
EXISTING={'off':None,'floor':'VITE_FLOOR_POINT_PLACEMENT_PILOT','atelier':'VITE_ATELIER_DRAWING_REFERENCE_CHAIN_V1_PRIVATE','hibiki':'VITE_CONTINUATION_SCHEDULE_REFERENCE_PACKAGE_V2_PRIVATE'}
CONFLICTS=['VITE_FLOOR_POINT_PLACEMENT_PILOT','VITE_FICTIONAL_PROJECT_CATALOG_CANDIDATE','VITE_WALKTHROUGH_PACKAGE_V4_PRIVATE','VITE_OPENING_LOCATION_PAIRED_DRAWING_V2_PRIVATE','VITE_GENERIC_OPENING_DETAIL_REFERENCE_V1_PRIVATE','VITE_ATELIER_DRAWING_REFERENCE_CHAIN_V1_PRIVATE','VITE_CONTINUATION_SCHEDULE_REFERENCE_PACKAGE_V1_PRIVATE','VITE_CONTINUATION_SCHEDULE_REFERENCE_PACKAGE_V2_PRIVATE','VITE_FOS_DOUBLE_PRIVATE_REFERENCE_V1']
def inv(root):
 files={p.relative_to(root).as_posix():[p.stat().st_size,g.sha(p)]for p in root.rglob('*')if p.is_file()};assert len(files)==8;return files
def run(mode,index):
 g.stagegate();[g.prior(k)for k in ('target','app-tsc','node-tsc')]
 t=json.loads(P(str(g.PREFIX)+'-transformed-tsc.json').read_bytes());assert t['terminal']=='TRANSFORMED_APP_TSC_PASS_ONLY' and t['source']==g.CANDIDATE and t['sourceExact']
 tag=mode if mode!='conflict'else 'conflict-'+str(index);baseMode=mode if mode in EXISTING else'off';base=P('/tmp/fos-private-reference-ui-after-search1360/dist-'+baseMode);out=P(str(g.PREFIX)+'-dist-'+tag);log=P(str(g.PREFIX)+'-build-'+tag+'.log');receipt=P(str(g.PREFIX)+'-build-'+tag+'.json')
 for p in (out,log,receipt):g.fresh(p)
 env=g.env(EXISTING[mode]if mode in EXISTING else FLAG)
 if mode=='conflict':env[CONFLICTS[index]]='1'
 mem=g.mem();cmd=['taskset','-c',g.cpu(),'./node_modules/.bin/vite','build','--outDir',str(out)]
 with log.open('xb')as f:r=subprocess.run(cmd,cwd=g.B,env=env,stdout=f,stderr=subprocess.STDOUT)
 g.stagegate()
 if mode=='conflict':
  ok=r.returncode!=0 and not out.exists() and 'Private HIBIKI linked primary reference cannot be combined with another private UI pilot.' in log.read_text()
  details={'conflictFlag':CONFLICTS[index],'noDist':not out.exists()}
 else:
  prior=json.loads(P('/tmp/fos-private-reference-ui-after-search1360/build-'+baseMode+'.json').read_bytes());old=inv(base);assert old==prior['artifacts']
  actual=inv(out)if out.exists() else {};same=set(actual)==set(old);indexBytes=(out/'index.html').read_bytes()if out.exists()else b''
  markers=[b'hibiki-linked-primary-private-reference-action','FP-01-平面図・続き表-参考.zip'.encode()]
  if mode in EXISTING:
   exact=same and all(g.exact(out/k,base/k)for k in old);ok=r.returncode==0 and exact and all(m not in indexBytes for m in markers)
   details={'all8DirectByteExactAdoptedFOS1360':exact,'hibikiMarkersAbsent':all(m not in indexBytes for m in markers),'artifacts':actual}
  else:
   seven=same and all(g.exact(out/k,base/k)for k in old if k!='index.html')
   labels=all(k.encode()in indexBytes for k in ('SVG図面','PNG画像','DXF','A3設計図PDF','ZIP一括'))
   ok=r.returncode==0 and seven and actual.get('index.html')!=old['index.html'] and all(m in indexBytes for m in markers) and labels and b'hibiki-continuation-private-reference-action' in indexBytes and b'atelier-private-reference-action'not in indexBytes
   details={'nonIndex7DirectByteExactAdoptedFOS1360':seven,'hibikiMarkersPresent':all(m in indexBytes for m in markers),'normalLabelsPresent':labels,'indexChanged':actual.get('index.html')!=old['index.html'],'atelierMarkersAbsent':b'atelier-private-reference-action'not in indexBytes,'artifacts':actual}
 g.write(receipt,{'terminal':'HIBIKI_LINKED_COMPLETE_UI_V3_1369_'+tag.upper()+'_STATIC_PASS_ONLY'if ok else'HOLD','source':g.CANDIDATE,'actualExit':r.returncode,'sourceExact':True,'logSHA':g.sha(log),'argv':cmd,'MemAvailableKiB':mem,**details,'browserActual':False,'adoption':False,'publicDeployment':False})
 if not ok:raise SystemExit(r.returncode or 2)
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('mode',choices=[*EXISTING,'complete','conflict']);p.add_argument('--index',type=int,choices=range(9));a=p.parse_args();assert (a.index is None)==(a.mode!='conflict');run(a.mode,a.index)
