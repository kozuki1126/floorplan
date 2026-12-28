"""Separate exact static build gates, only after combined target/TSC/full actual PASS."""
from pathlib import Path as P
import argparse,hashlib,importlib.util,json,os,shutil,subprocess
ROOT=P('/tmp/run-combined-dirty-idb-1315.py')
assert hashlib.sha256(ROOT.read_bytes()).hexdigest()=='5adf1be33a6de132fc9a89083577320f2e85d20b59af63b2689a9acbfc8de4e0'
spec=importlib.util.spec_from_file_location('combined_dirty_idb',ROOT);m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)
A,I,C=m.A,m.I,m.C;PREFIX=m.PREFIX
MODES=['idb-off','combined-off','floor-a0','floor-b','floor-a1']
def out(n):return P(str(PREFIX)+'-dist-'+n)
def buildrec(n):return m.rec('build-'+n)
def buildlog(n):return m.log('build-'+n)
def inv(r):
 assert r.is_dir()
 d={}
 for p in r.rglob('*'):
  assert not p.is_symlink()
  if p.is_file():d[p.relative_to(r).as_posix()]=[p.stat().st_size,m.sha(p)]
 return d
def equal(a,b,exclude=set()):
 x,y=inv(a),inv(b);return len(x)==len(y)==8 and set(x)==set(y)and all(x[k]==y[k]and m.exactbyte(a/k,b/k)for k in x if k not in exclude)
FLOOR=['図面で配置（試行）','data-floor-point-ghost','data-floor-point-rotation','配置候補を90度回転、現在','90°回転'];DIRTY='座標未確認 · 座標確認を押す'
OTHER=['opening-pair-private-download','walkthrough-input-package-v4','CG資料・読み込み不可']
NORMAL=['GLB 3Dモデル','ZIP一括']
def markers(r):
 b=(r/'index.html').read_bytes();return {k:b.count(k.encode())for k in [*FLOOR,DIRTY,*OTHER,*NORMAL]}
def mode_source(n):return m.PIN['idb']if n in ('idb-off','floor-a0','floor-a1')else m.PIN['combined']
def prior(n):
 r=json.loads(buildrec(n).read_bytes());assert r['terminal']=='BUILD-'+n.upper()+'_PASS_ONLY' and r['source']==mode_source(n) and r['sourceExact']and r['returncode']==0 and r['logSHA']==m.sha(buildlog(n)) and r['artifacts']==inv(out(n)) and all(r['gates'].values())
 return r
def full_gate():
 m.stage_gate()
 for n in ('target','app-tsc','node-tsc','full'):m.prior(n)
 assert m.prior('full')['expectedCounts']==[500,5039]
def checks(n):
 adopted=P('/tmp/opening-pair-private-ui-1314-v3-dist-off');proof=json.loads(P('/tmp/opening-pair-private-ui-1314-v3-build-off.json').read_bytes())
 assert proof['source']==m.PIN['base'] and proof['all8ByteExact']and inv(adopted)==proof['artifacts']
 v=inv(out(n));mm=markers(out(n));g={'fileCount8':len(v)==8,'otherPilotsAbsent':all(mm[k]==0 for k in OTHER),'ordinaryLabelsPresent':all(mm[k]>0 for k in NORMAL)}
 if n=='idb-off':
  g.update(nonIndex7Exact=equal(adopted,out(n),{'index.html'}),indexChanged=v['index.html']!=proof['artifacts']['index.html'],floorMarkerAbsent=all(mm[k]==0 for k in [*FLOOR,DIRTY]))
 elif n=='combined-off':
  p=prior('idb-off');g.update(all8ExactToIdbOnly=equal(out('idb-off'),out(n)),sameIndexAsIdbOnly=v['index.html']==p['artifacts']['index.html'],floorMarkerAbsent=all(mm[k]==0 for k in [*FLOOR,DIRTY]))
 else:
  p=prior('idb-off');g.update(nonIndex7ExactToIdbOff=equal(out('idb-off'),out(n),{'index.html'}),floorIndexChanged=v['index.html']!=p['artifacts']['index.html'],floorMarkersPresent=all(mm[k]>0 for k in FLOOR))
  if n=='floor-a0':g['dirtyMarkerAbsent']=mm[DIRTY]==0
  elif n=='floor-b':
   a=prior('floor-a0');g.update(nonIndex7ExactToFloorA0=equal(out('floor-a0'),out(n),{'index.html'}),indexChangedFromFloorA0=v['index.html']!=a['artifacts']['index.html'],oneDirtyMarker=mm[DIRTY]==1)
  else:
   a=prior('floor-a0');prior('floor-b');g.update(all8DirectExactToFloorA0=equal(out('floor-a0'),out(n)),dirtyMarkerAbsent=mm[DIRTY]==0)
 return g,v,mm
def run(n):
 full_gate()
 if n=='combined-off':prior('idb-off')
 elif n in ['floor-a0','floor-b','floor-a1']:
  prior('idb-off');prior('combined-off')
  if n!='floor-a0':prior('floor-a0')
  if n=='floor-a1':prior('floor-b')
 for p in [out(n),buildrec(n),buildlog(n)]:m.fresh(p)
 assert shutil.disk_usage('/tmp').free>=120*1024*1024
 root=I if n in ('idb-off','floor-a0','floor-a1')else C;on=n.startswith('floor-');mem=m.mem()
 cmd=['taskset','-c',m.cpu(),'./node_modules/.bin/vite','build','--outDir',str(out(n))]
 with buildlog(n).open('xb')as f:r=subprocess.run(cmd,cwd=root,env=m.env(on),stdout=f,stderr=subprocess.STDOUT)
 ok=r.returncode==0;extra={}
 try:full_gate();extra['sourceExact']=True
 except Exception as ex:ok=False;extra.update(sourceExact=False,sourceError=str(ex))
 try:g,v,mm=checks(n);ok=ok and all(g.values());extra.update(gates=g,artifacts=v,markers=mm)
 except Exception as ex:ok=False;extra['buildGateError']=str(ex)
 m.write(buildrec(n),{'terminal':'BUILD-'+n.upper()+'_PASS_ONLY'if ok else'HOLD','source':mode_source(n),'combinedSource':m.PIN['combined'],'root':str(root),'argv':cmd,'returncode':r.returncode,'logSHA':m.sha(buildlog(n)),'MemAvailableKiB':mem,'flags':{k:(k==m.FLAGS[0]and on)for k in m.FLAGS},**extra,'browserActual':False,'publicActivation':False,'adoption':False})
 if not ok:raise SystemExit(r.returncode or 2)
def final():
 full_gate();r={n:prior(n)for n in MODES};g={n:checks(n)[0]for n in MODES};assert all(all(x.values())for x in g.values())
 m.write(m.rec('static-build-gates'),{'terminal':'COMBINED_DIRTY_IDB_1315_STATIC_BUILD_GATES_PASS_ONLY','source':m.PIN['combined'],'idbSource':m.PIN['idb'],'priorAdoptedOffSource':m.PIN['base'],'receipts':{n:m.sha(buildrec(n))for n in MODES},'gates':g,'browserActual':False,'publicActivation':False,'nativeRaw4Admission':False,'adoption':False})
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('mode',choices=[*MODES,'final']);n=p.parse_args().mode
 if n=='final':final()
 else:run(n)
