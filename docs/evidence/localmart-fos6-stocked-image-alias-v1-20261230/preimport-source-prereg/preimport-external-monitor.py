"""Root-only serial one-arm external /proc RSS monitor. No alias or renderer implementation."""
from pathlib import Path as P
import os,sys,json,subprocess,time,hashlib,shutil
D=P('/tmp/fos6-stocked-alias-snapshot-v1');ROOT=P('/workspace/scratch/ccdb7c42ce26/fos6-stocked-preimport-alias-v1')
orig=P('/workspace/scratch/ccdb7c42ce26/fos6-carton-material-snapshot-v3/materialized-scene/fos6-204-carton-B-reference.blend');alias=ROOT/'materialized-alias/fos6-stocked-B-alias-only.blend';mrp=ROOT/'materialized-alias/receipt.json';runner=D/'preimport-fresh-render.py'
H=lambda p:hashlib.sha256(p.read_bytes()).hexdigest();J=lambda p:json.loads(p.read_bytes())
assert H(runner)=='462c0e66c7d5a08e1f2c4cd2a5c38ee3719fb96ee83d41ebe5fed556fcdd38dd'
assert len(sys.argv)==2 and sys.argv[1]in('A0','B','A1');arm=sys.argv[1];dest=ROOT/('render-'+arm);assert not dest.exists()
log=D/('preimport-actual-'+arm+'-root.log');report=D/('preimport-external-memory-'+arm+'.json');assert not log.exists() and not report.exists()
m=J(mrp);assert m['terminal']=='MATERIALIZED_FOS6_STOCKED_ALIAS_SNAPSHOT_PENDING_FRESH_REOPEN'and H(mrp)==os.environ.get('FOS6_ALIAS_MATERIALIZATION_SHA') and H(alias)==m['snapshot']['sha256']
source=alias if arm=='B'else orig;sha=H(source);assert sha==(m['snapshot']['sha256']if arm=='B'else m['originalSnapshotSHA'])
avail=int(next(x.split()[1]for x in P('/proc/meminfo').read_text().splitlines()if x.startswith('MemAvailable:')))
r={'terminal':'HOLD_EXTERNAL_ALIAS_ARM_'+arm,'arm':arm,'snapshotSHA':sha,'resourceBeforeLaunchKiB':avail,'sampleIntervalS':.05,'samples':[],'rawLog':log.name,'sameFixedCPU1Profile':True}
def put():report.write_text(json.dumps(r,indent=2,allow_nan=False)+'\n')
if avail<4500000 or min(shutil.disk_usage('/tmp').free,shutil.disk_usage(ROOT).free)<300*1024**2:
 r.update(reason='PRELAUNCH_RESOURCE_HOLD',exitCode=None);put();raise SystemExit(2)
with log.open('xb')as f:
 t=time.monotonic();p=subprocess.Popen(['blender','-b',str(source),'-t','1','--python-exit-code','23','--python',str(runner),'--',arm],stdout=f,stderr=subprocess.STDOUT,env=os.environ.copy())
 status=P('/proc')/str(p.pid)/'status'
 while p.poll() is None:
  try:
   d={x.split(':',1)[0]:int(x.split()[1])for x in status.read_text().splitlines()if x.startswith(('VmRSS:','VmHWM:'))};phase='STARTING'
   if (dest/'receipt.json').is_file():phase=J(dest/'receipt.json').get('stage','UNKNOWN')
   if 'VmRSS'in d and 'VmHWM'in d:r['samples'].append({'elapsedS':time.monotonic()-t,'phase':phase,'VmRSSKiB':d['VmRSS'],'VmHWMKiB':d['VmHWM']})
  except (FileNotFoundError,ProcessLookupError,json.JSONDecodeError):pass
  time.sleep(.05)
 code=p.wait();r['exitCode']=code;r['elapsedS']=time.monotonic()-t
r['rawLogSHA']=H(log)
if (dest/'receipt.json').is_file():
 a=J(dest/'receipt.json');r['armReceiptSHA']=H(dest/'receipt.json');r['armTerminal']=a['terminal'];r['internalKernelMaxRSSKiB']=a.get('internalKernelMaxRSSKiB')
 if r['samples']:
  r['sampleWholePeakRSSKiB']=max(x['VmRSSKiB']for x in r['samples']);r['kernelObservedVmHWMKiB']=max(x['VmHWMKiB']for x in r['samples']);phase=[x for x in r['samples']if x['phase']=='RENDER']
  r['renderPhaseSampleCount']=len(phase);r['renderPhaseSamplePeakKiB']=max((x['VmRSSKiB']for x in phase),default=None)
  if code==0 and a['terminal']=='CAPTURED_FOS6_STOCKED_ALIAS_ARM_PENDING_INDEPENDENT'and a['freshPostRenderExact']and len(phase)>=20 and r['internalKernelMaxRSSKiB']:
   r['terminal']='CAPTURED_FOS6_STOCKED_ALIAS_EXTERNAL_MEMORY_ARM_PENDING_INDEPENDENT'
put();print(r['terminal'],flush=True);sys.exit(0 if r['terminal'].startswith('CAPTURED_')else 2)
