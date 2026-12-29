"""Root-only explicit alternate-hosted raw prerequisite; no regeneration or original Python admission."""
import sys,subprocess,hashlib,json,shutil,time
from pathlib import Path
D=Path(__file__).resolve().parent;B=Path('/tmp/lixil-s202a-source');O=D/'actual-hosted-prereq-v3'
assert sys.argv[1:]==['--root-granted'] and not O.exists()
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
pins={'studio-hosted-v3.py':'46ddc0bdd32ec2073bc83b8a2bd2fa4aa0154cd6f36754667b2dca5ed3521330'}
assert all(sha(D/k)==v for k,v in pins.items())
assert sha(B/'run-future.py')=='3ce8d2fd3527bdce030d72275faeafe401029bf4ca76247acac92ba703eec7c1'
R=Path('/tmp/lixil-s202a-hosted/hosted-raw-receipt.json');H1=B/'actual-run/run-receipt.json';H2=B/'actual-continuation/run-receipt.json'
assert sha(R)=='0de426de4b88b1e6ae5bab7d74c1618d664b58f4a4fdf1fefb11485fbefe785b'
assert sha(H1)=='1c761c381192fe5e368ab5ed24e2495d49ad6f4786f503a906da934e28fa307a' and sha(H2)=='52306d961aa2c6a20305f814e66e7a635735196cf0ade53139e03edc148b1aa0'
rr=json.loads(R.read_text());r1=json.loads(H1.read_text());r2=json.loads(H2.read_text())
assert r1['status']=='HOLD' and r1['rows'][1]['status']=='HOLD_RESOURCE_PRE_GATE' and r2['status']=='HOLD' and r2['rows'][0]['status']=='HOLD_RESOURCE_PRE_GATE'
assert rr['status']=='PASS_ALTERNATE_HOSTED_V8_ALL_3_LOD_RAW_REFERENCE_ONLY' and rr['originalPythonRawVerification']=='NOT_EXECUTED_RESOURCE_GATE_HOLD_BOTH_ATTEMPTS' and len(rr['rows'])==3
a='lixil-s202a-bw1-bare-ceramic-reference-UNADOPTED';G=B/'actual-NEW'/(a+'-near.glb')
assert set(p.name for p in G.parent.iterdir())=={a+x for x in r2['originalGeneratedFilesSHA256']}
assert all(sha(G.parent/(a+x))==h for x,h in r2['originalGeneratedFilesSHA256'].items())
for row in rr['rows']:
 p=row['actual'];assert p['sha256']==sha(G.parent/(a+'-'+p['lod']+'.glb')) and row['metadata']['sha256']==sha(G.parent/(a+'-'+p['lod']+'.json'))
gsha=sha(G);rsha=sha(R);O.mkdir();rows=[]
def mem():return int(next(l.split()[1]for l in Path('/proc/meminfo').read_text().splitlines()if l.startswith('MemAvailable:')))
def phase(view,phase):
 m=mem();d=shutil.disk_usage('/tmp').free//1024;row={'view':view,'phase':phase,'initialMemAvailableKiB':m,'tmpFreeKiB':d};rows.append(row)
 if m<5000000 or d<81920:row['status']='HOLD_RESOURCE_PRE_GATE';return False
 assert sha(G)==gsha and sha(R)==rsha and sha(H1)=='1c761c381192fe5e368ab5ed24e2495d49ad6f4786f503a906da934e28fa307a' and sha(H2)=='52306d961aa2c6a20305f814e66e7a635735196cf0ade53139e03edc148b1aa0'
 out=O/(view+'-'+phase);cmd=['blender','-b','-t','1','--python-exit-code','1','--python',str(D/'studio-hosted-v3.py'),'--',phase,view,str(G),str(R),gsha,str(out)]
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
finally:(O/'receipt.json').write_text(json.dumps({'status':'PASS_TWO_ACTUAL_FRAMES_REFERENCE_ONLY'if ok else'HOLD','rows':rows,'actualNearSHA256':gsha,'rawReceiptSHA256':rsha,'hostMemGateKiB':5000000,'tmpFreeGateKiB':81920,'rawReceiptAuthority':'ALTERNATE_HOSTED_V8_RAW_REFERENCE_ONLY','originalPythonRawVerification':'NOT_EXECUTED_RESOURCE_GATE_HOLD_BOTH_ATTEMPTS','wholeVisual':'HOLD','nativeAdmission':False,'physicalSupport':False},indent=2)+'\n')
sys.exit(0 if ok else 2)
