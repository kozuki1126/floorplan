"""Root-only isolated focused O01 panel V2 requalification on adopted quarterturn1309. No public/default change."""
from pathlib import Path as P
import argparse,hashlib,importlib.util,json,os,re,struct,subprocess,sys
B=P('/tmp/opening-drawing-six-quarterturn-1309-private')
OUT=P('/tmp/opening-location-panel-actual-quarter1309')
STAGE=P('/tmp/opening-drawing-six-quarterturn-1309.py')
WORKER=P('/tmp/opening-location-panel-quarter1309.worker.ts')
CMP=P('/tmp/opening-location-panel-quarter1309-compare.py')
REL='scripts/opening-location-panel-quarter1309.actual.test.ts'
NEW=(1309,'dfc3eb0e8bf34c01368612b0151bc740aebc6a08525eecf9ef2930e1c4e7e430')
PINS={STAGE:'61c28d468a09e274765adacca16f66d47d0ce6bc',WORKER:'945f489a316abdf00981696d2ac460fdcebd24f5',CMP:'95c9c4bdeab81be04046c9e6d9c637bc970da643'}
H=lambda b:hashlib.sha256(b).hexdigest()
G=lambda b:hashlib.sha1(f'blob {len(b)}\0'.encode()+b).hexdigest()
def pin(p,g):b=p.read_bytes();assert G(b)==g,str(p);return b
def fresh(p):assert not os.path.lexists(p),str(p)
def rec(t):return P(str(OUT)+'-'+t+'.json')
def log(t):return P(str(OUT)+'-'+t+'.log')
def write(p,d):fresh(p);p.write_text(json.dumps(d,ensure_ascii=False,indent=2)+'\n');print(p.read_text(),flush=True)
for p,g in PINS.items():pin(p,g)
spec=importlib.util.spec_from_file_location('opening_pair_stage_exact',STAGE);stage=importlib.util.module_from_spec(spec);spec.loader.exec_module(stage)
def pre(requireWorker=False):
 assert stage.NEW==NEW and stage.B==B and stage.verify()
 d=json.loads(stage.rec('target').read_bytes());assert d['terminal']=='TARGET_PASS_ONLY'and d['source']==list(NEW)and d['actualCounts']==[3,10]and d['expectedCounts']==[3,10]and d['exactCounts']and d['returncode']==0 and d['sourceExact']and H(stage.log('target').read_bytes())==d['logSha256']
 d=json.loads(stage.rec('app-tsc').read_bytes());assert d['terminal']=='APP-TSC_PASS_ONLY'and d['source']==list(NEW)and d['returncode']==0 and d['sourceExact']and H(stage.log('app-tsc').read_bytes())==d['logSha256']
 if requireWorker:pin(B/REL,PINS[WORKER]);assert not(B/REL).is_symlink() and (B/REL).stat().st_nlink==1
 return True
def prepare():
 pre();fresh(B/REL);fresh(rec('stage'));fresh(OUT)
 (B/REL).write_bytes(pin(WORKER,PINS[WORKER]));pre(True)
 write(rec('stage'),{'terminal':'PRIVATE_ACTUAL_WORKER_STAGED_EXACT_ONLY','source':NEW,'stage':str(B),'workerGit':PINS[WORKER],'comparatorGit':PINS[CMP],'priorPairedV1ActualArchiveGit':'1f22770f4ef96a99f10ad227d82b1baa8c16a173','priorPanelV2ActualArchiveGit':'b177661a39c024f5f47cdee29aa4bd93b290bf88','target':[3,10],'appTsc':True,'noProductionMutation':True,'adoption':False})
def mem(t):
 m=int(re.search(r'^MemAvailable:\s+(\d+) kB$',P('/proc/meminfo').read_text(),re.M).group(1))
 if m<4194304:
  p=rec(t+'-resource-first-hold')
  if not p.exists():write(p,{'terminal':'HOLD_BEFORE_EXECUTION','task':t,'MemAvailableKiB':m,'minimumKiB':4194304})
  raise SystemExit(f'resource HOLD {t}: {m} KiB')
 return m
def prior(t):
 d=json.loads(rec(t).read_bytes());assert d['terminal']==t.upper()+'_PASS_ONLY'and d['source']==list(NEW)and H(log(t).read_bytes())==d['logSha256']and d['sourceExact'];return d
def verify_actual():
 d=json.loads((OUT/'receipt.json').read_bytes());assert d['terminal']=='OPENING_LOCATION_PANEL_V2_ACTUAL_WRITTEN_ONLY'and d['source']==list(NEW)and d['atomicBatchRename']and d['pairComplete']and not d['drawingSetComplete']
 assert [x['id']for x in d['cases']]==['fos6','wallpair']and len(d['negative'])==16 and all(x['outputFiles']==0 for x in d['negative'])
 for c in d['cases']:
  for n,v in c['files'].items():
   p=OUT/'atomic-pairs'/c['id']/n;b=p.read_bytes();assert len(b)==v['bytes']and H(b)==v['sha256']
 return H((OUT/'receipt.json').read_bytes())
def run(t,cmd,extra=None):
 pre(True);m=mem(t);fresh(log(t));fresh(rec(t))
 e=os.environ.copy();e.pop('VITE_FLOOR_POINT_PLACEMENT_PILOT',None);e.pop('VITE_FICTIONAL_PROJECT_CATALOG_CANDIDATE',None);e.update(extra or {})
 cmd=['taskset','-c',stage.cpu(),*cmd]
 with log(t).open('xb')as f:r=subprocess.run(cmd,cwd=B,env=e,stdout=f,stderr=subprocess.STDOUT)
 raw=log(t).read_bytes();ok=r.returncode==0;checks={}
 try:pre(True);checks['sourceExact']=True
 except Exception as ex:ok=False;checks.update(sourceExact=False,sourceError=str(ex))
 try:
  if t=='actual':
   clean=re.sub(rb'\x1b\[[0-?]*[ -/]*[@-~]',b'',raw);a=re.search(rb'Test Files\s+(\d+) passed \((\d+)\)',clean);b=re.search(rb'Tests\s+(\d+) passed \((\d+)\)',clean)
   assert a and b and [int(a[1]),int(a[2]),int(b[1]),int(b[2])]==[1,1,1,1]
   checks['actualCounts']=[1,1];checks['workerReceiptSHA256']=verify_actual()
  else:
   q=prior('actual');assert verify_actual()==q['workerReceiptSHA256']
   d=json.loads(raw);assert d['terminal']=='OPENING_LOCATION_PANEL_V2_QUARTERTURN1309_RAW_REQUALIFICATION_PASS'and d['source']==list(NEW)and d['pairComplete']and not d['drawingSetComplete']and not d['physicalAdmission']and not d['jisCertification']
   checks['compareTerminal']=d['terminal']
 except Exception as ex:ok=False;checks['actualGateError']=str(ex)
 write(rec(t),{'terminal':t.upper()+'_PASS_ONLY'if ok else'HOLD','source':NEW,'argv':cmd,'returncode':r.returncode,'logSha256':H(raw),'logBytes':len(raw),'MemAvailableKiBBefore':m,**checks,'adoption':False,'ordinaryPublicAdmission':False})
 if not ok:raise SystemExit(r.returncode or 2)
def actual():
 pre(True);d=json.loads(rec('stage').read_bytes());assert d['terminal']=='PRIVATE_ACTUAL_WORKER_STAGED_EXACT_ONLY'and d['source']==list(NEW)
 fresh(OUT);run('actual',['./node_modules/.bin/vitest','run',REL,'--maxWorkers=1','--exclude','evidence/**'],{'FP_OPENING_PANEL_OUT':str(OUT)})
def compare():
 pre(True);p=prior('actual');assert verify_actual()==p['workerReceiptSHA256'];pin(CMP,PINS[CMP])
 run('compare',[sys.executable,'-B',str(CMP),str(OUT)])
def preview():
 pre(True);prior('compare');p=prior('actual');assert verify_actual()==p['workerReceiptSHA256'];m=mem('preview')
 dest=P(str(OUT)+'-preview');fresh(dest);dest.mkdir();rows=[]
 try:
  for tag in ('fos6','wallpair'):
   for name in ('FP-01','FP-01-O01'):
    mem('preview-'+tag+'-'+name);src=OUT/'atomic-pairs'/tag/(name+'.svg');png=dest/(tag+'-'+name+'.png');l=dest/(tag+'-'+name+'.log')
    cmd=['taskset','-c',stage.cpu(),'inkscape',str(src),'--export-type=png','--export-width=1680','--export-filename='+str(png)]
    fresh(png);fresh(l)
    with l.open('xb')as f:r=subprocess.run(cmd,stdout=f,stderr=subprocess.STDOUT,env={**os.environ,'OMP_NUM_THREADS':'1'})
    assert r.returncode==0,(tag,name,r.returncode)
    b=png.read_bytes();assert b[:8]==b'\x89PNG\r\n\x1a\n'and b[12:16]==b'IHDR'
    w,h=struct.unpack('>II',b[16:24]);assert [w,h]==[1680,1188]
    prior_png=P('/tmp/opening-location-panel-actual-v2-preview')/(tag+'-'+name+'.png');assert b==prior_png.read_bytes(),'fresh PNG prior V2 exact'
    rows.append({'case':tag,'name':name,'svgSHA256':H(src.read_bytes()),'pngBytes':len(b),'pngSHA256':H(b),'dimensions':[w,h],'logSHA256':H(l.read_bytes())})
  pre(True);assert verify_actual()==p['workerReceiptSHA256']
  write(dest/'receipt.json',{'terminal':'ACTUAL_PANEL_V2_QUARTERTURN1309_RASTER_REQUALIFICATION_EXACT','source':NEW,'images':rows,'manualVisualReviewPending':True,'wholeDrawingSetComplete':False,'jisCertification':False,'adoption':False})
 except BaseException as ex:
  write(dest/'receipt.json',{'terminal':'HOLD','source':NEW,'images':rows,'error':str(ex),'adoption':False});raise
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('action',choices=['pre','prepare','actual','compare','preview','all']);t=p.parse_args().action
 if t=='pre':pre();print(json.dumps({'terminal':'PRIVATE_ACTUAL_PRECHECK_EXACT_ONLY','source':NEW,'target':[3,10],'appTsc':True},indent=2))
 elif t=='prepare':prepare()
 elif t=='actual':actual()
 elif t=='compare':compare()
 elif t=='preview':preview()
 else:prepare();actual();compare();preview()
