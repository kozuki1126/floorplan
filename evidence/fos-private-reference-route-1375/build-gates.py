"""Root-only exact normal static parity and isolated FOS private activation.
Prior five exact adopted1369 static artifacts reused; other existing developer
flags get fresh physical A/B static builds, including exact V3 standalone adopted output. All outputs disk-backed scratch.
"""
from pathlib import Path as P
import argparse,importlib.util,json,subprocess,shutil,base64
D=P('/tmp/fos-private-reference-route-after-v3-1375');sp=importlib.util.spec_from_file_location('gate',D/'stage.py');g=importlib.util.module_from_spec(sp);sp.loader.exec_module(g);W=g.WORK
HIST={'off','floor','atelier','hibiki','hibiki-v3'}
NORMAL=[k for k in g.FLAGS if k!='fos']
def inv(r):return {p.relative_to(r).as_posix():[p.stat().st_size,g.sha(p)]for p in r.rglob('*')if p.is_file()}
def exact(a,b):
 if a.stat().st_size!=b.stat().st_size:return False
 with a.open('rb')as f,b.open('rb')as h:
  while 1:
   x,y=f.read(1<<20),h.read(1<<20)
   if x!=y:return False
   if not x:return True
def source_token():
 original=(g.B/'src/lib/__fixtures__/fos-double-9999-8181rk1512-unadopted-near.glb').read_bytes();assert len(original)==32204 and g.H(original)=='0745b2915d4b186dfc26d07ee5c377213918470489ea6cc22481fa8ad3708efc'
 return b'data:model/gltf-binary;base64,'+base64.b64encode(original)
def pre():
 g.gate();[g.prior(n)for n in ('target','app-tsc','node-tsc','transformed-app-tsc')]
def run_build(mode,cwd,out,log):
 assert not out.exists()and not log.exists();assert shutil.disk_usage(W).free>=200*1024*1024
 pre();m=g.mem();cmd=['taskset','-c',g.cpu(),'./node_modules/.bin/vite','build','--outDir',str(out)]
 with log.open('xb')as f:r=subprocess.run(cmd,cwd=cwd,env=g.env(g.FLAGS[mode]),stdout=f,stderr=subprocess.STDOUT)
 pre();return r.returncode,m
def baseline(mode):
 if mode in HIST:
  name='complete' if mode=='hibiki-v3' else mode
  root=P(str(g.OLD)+'-dist-'+name);pr=json.loads(P(str(g.OLD)+'-build-'+name+'.json').read_bytes());assert pr['source']==g.BASE and pr['actualExit']==0 and pr['artifacts']==inv(root) and len(pr['artifacts'])==8
  if mode=='hibiki-v3':assert pr['nonIndex7DirectByteExactAdoptedFOS1360'] and pr['hibikiMarkersPresent']
  else:assert pr['all8DirectByteExactAdoptedFOS1360']
  return root
 root=W/('baseline-dist-'+mode);log=W/('baseline-build-'+mode+'.log');rec=W/('baseline-build-'+mode+'.json')
 assert not rec.exists()
 code,m=run_build(mode,g.A,root,log);out=inv(root)if root.exists()else {};ok=code==0 and len(out)==8 and b'fos-private-reference-plan-svg'not in (root/'index.html').read_bytes() and source_token()not in(root/'index.html').read_bytes()
 rec.write_text(json.dumps({'terminal':'BASELINE_'+mode.upper()+'_PASS_ONLY'if ok else'HOLD','source':g.BASE,'actualExit':code,'sourceExact':True,'artifacts':out,'logSHA':g.sha(log),'MemAvailableKiB':m,'privateV3Runtime':mode=='hibiki-v3','adoption':False},indent=2)+'\n')
 if not ok:raise SystemExit(code or 2)
 return root
def run(mode):
 pre();root=baseline('off'if mode=='fos'else mode);old=inv(root);assert len(old)==8
 out=W/('dist-'+mode);log=W/('build-'+mode+'.log');rec=W/('build-'+mode+'.json');assert not rec.exists()
 code,m=run_build(mode,g.B,out,log);art=inv(out)if out.exists()else {};same=set(art)==set(old)and all(exact(root/k,out/k)for k in old) 
 checks={}
 if code==0:
  raw=(out/'index.html').read_bytes();orig=(root/'index.html').read_bytes();token=source_token()
  if mode=='fos':
   checks={'all7NonIndexDirectExact':set(art)==set(old)and all(exact(root/k,out/k)for k in old if k!='index.html'),'indexChanged':raw!=orig,'privateSourceExactOnce':raw.count(token)==1,'originalSourceAbsentBaseline':token not in orig,'privatePlanMarker':b'fos-private-reference-plan-svg'in raw,'privateGhostMarker':b'fos-private-reference-ghost'in raw,'privateControlMarker':'原本を照合（参考）'.encode() in raw}
  else:checks={'all8DirectByteExact':same,'privateSourceAbsent':token not in raw,'privatePlanMarkerAbsent':b'fos-private-reference-plan-svg'not in raw}
 ok=code==0 and bool(checks) and all(checks.values())
 rec.write_text(json.dumps({'terminal':'FOS_PRIVATE_REFERENCE_ROUTE_1375_'+mode.upper()+'_STATIC_PASS_ONLY'if ok else'HOLD','base':g.BASE,'source':g.CAND,'actualExit':code,'sourceExact':True,'checks':checks,'artifacts':art,'baselineArtifacts':old,'MemAvailableKiB':m,'logSHA':g.sha(log),'privateFosBuild':mode=='fos','actualBrowser':False,'adoption':False},indent=2)+'\n')
 if not ok:raise SystemExit(code or 2)
def conflict(mode):
 pre();assert mode in NORMAL and g.FLAGS[mode]
 log=W/('conflict-'+mode+'.log');rec=W/('conflict-'+mode+'.json');out=W/('conflict-dist-'+mode)
 assert not log.exists()and not rec.exists()and not out.exists();m=g.mem()
 cmd=['taskset','-c',g.cpu(),'./node_modules/.bin/vite','build','--outDir',str(out)]
 with log.open('xb')as f:r=subprocess.run(cmd,cwd=g.B,env=g.env(g.FLAGS['fos'],g.FLAGS[mode]),stdout=f,stderr=subprocess.STDOUT)
 pre();ok=r.returncode!=0 and not out.exists()and (('Private HIBIKI linked primary reference cannot be combined with another private UI pilot.'if mode=='hibiki-v3'else'Private FOS reference cannot be combined with another private pilot.')in log.read_text())
 rec.write_text(json.dumps({'terminal':'FOS_PRIVATE_REFERENCE_ROUTE_1375_CONFLICT_'+mode.upper()+'_PASS_ONLY'if ok else'HOLD','source':g.CAND,'actualExit':r.returncode,'sourceExact':True,'expectedRejection':ok,'logSHA':g.sha(log),'MemAvailableKiB':m,'adoption':False},indent=2)+'\n')
 if not ok:raise SystemExit(2)
def verify():
 pre()
 for k in g.FLAGS:
  r=json.loads((W/('build-'+k+'.json')).read_bytes());assert r['source']==g.CAND and r['actualExit']==0 and r['sourceExact']and all(r['checks'].values())and r['artifacts']==inv(W/('dist-'+k))
 for k in NORMAL:
  if g.FLAGS[k]:
   r=json.loads((W/('conflict-'+k+'.json')).read_bytes());assert r['source']==g.CAND and r['expectedRejection']and r['actualExit']!=0
 print('FOS_PRIVATE_REFERENCE_ROUTE_1375_ALL_STATIC_AND_CONFLICT_GATES_PASS_ONLY')
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('mode',choices=('build','conflict','verify'));p.add_argument('flag',nargs='?',choices=tuple(g.FLAGS));q=p.parse_args()
 if q.mode=='build':run(q.flag)
 elif q.mode=='conflict':conflict(q.flag)
 else:verify()
