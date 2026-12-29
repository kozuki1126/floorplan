"""Root-only actual after existing independently verified raw; no regeneration."""
import sys,subprocess,hashlib,json,shutil,time
from pathlib import Path
D=Path(__file__).resolve().parent;B=Path('/tmp/lixil-s202a-source');O=D/'actual-continuation'
assert sys.argv[1:]==['--root-granted'] and not O.exists()
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
pins={'studio.py':'9d0b6130198146ddc792256729a0f736a16d89d24c6dab85773841f1e9335e72'}
assert all(sha(D/k)==v for k,v in pins.items())
assert sha(B/'run-future.py')=='3ce8d2fd3527bdce030d72275faeafe401029bf4ca76247acac92ba703eec7c1'
R=B/'actual-continuation/raw-receipt.json';R0=B/'actual-continuation/run-receipt.json';rr=json.loads(R.read_text());r0=json.loads(R0.read_text())
assert r0['status']=='PASS_RAW_ONLY' and rr['status']=='PASS_ALL_3_LOD_RAW_REFERENCE_ONLY' and len(rr['rows'])==3
a='lixil-s202a-bw1-bare-ceramic-reference-UNADOPTED';G=B/'actual-NEW'/(a+'-near.glb')
for p in rr['rows']:
 assert p['sha256']==sha(B/'actual-NEW'/(a+'-'+p['lod']+'.glb'))
gsha=sha(G);rsha=sha(R);O.mkdir();rows=[]
def mem():return int(next(l.split()[1]for l in Path('/proc/meminfo').read_text().splitlines()if l.startswith('MemAvailable:')))
def phase(view,phase):
 m=mem();d=shutil.disk_usage('/tmp').free//1024;row={'view':view,'phase':phase,'initialMemAvailableKiB':m,'tmpFreeKiB':d};rows.append(row)
 if m<5000000 or d<81920:row['status']='HOLD_RESOURCE_PRE_GATE';return False
 assert sha(G)==gsha and sha(R)==rsha
 out=O/(view+'-'+phase);cmd=['blender','-b','-t','1','--python-exit-code','1','--python',str(D/'studio.py'),'--',phase,view,str(G),str(R),gsha,str(out)]
 t=time.monotonic();lo=m
 with (O/(view+'-'+phase+'.log')).open('xb')as f:
  p=subprocess.Popen(cmd,stdout=f,stderr=subprocess.STDOUT)
  while p.poll()is None:lo=min(lo,mem());time.sleep(.15)
 row.update({'exit':p.returncode,'elapsedS':time.monotonic()-t,'minimumMemAvailableKiB':lo,'finalMemAvailableKiB':mem(),'status':'PASS_PROCESS_ONLY'if p.returncode==0 else'HOLD_PROCESS'})
 if p.returncode:return False
 q=json.loads((out/'probe.json').read_text());assert q['status']=='PASS_EXACT_SOURCE_STUDIO_FRAME_ONLY'
 if phase=='render':
  pq=json.loads((O/(view+'-probe')/'probe.json').read_text());pq['phase']='render';assert q==pq
  rq=json.loads((out/'render-receipt.json').read_text());img=out/'actual-studio.png';assert rq['imageSHA256']==sha(img) and rq['imageBytes']==img.stat().st_size
 return True
try:
 ok=True
 for view in ('front','top'):
  if not phase(view,'probe') or not phase(view,'render'):ok=False;break
except Exception as e:ok=False;print('HOLD',repr(e),flush=True)
finally:(O/'receipt.json').write_text(json.dumps({'status':'PASS_TWO_ACTUAL_FRAMES_REFERENCE_ONLY'if ok else'HOLD','rows':rows,'actualNearSHA256':gsha,'rawReceiptSHA256':rsha,'hostMemGateKiB':5000000,'tmpFreeGateKiB':81920,'wholeVisual':'HOLD','nativeAdmission':False,'physicalSupport':False},indent=2)+'\n')
sys.exit(0 if ok else 2)
