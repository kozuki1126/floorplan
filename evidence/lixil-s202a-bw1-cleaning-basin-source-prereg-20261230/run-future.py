"""Root-only fresh actual 3LOD + independently verified BIN, no studio or native changes."""
import subprocess,sys,hashlib,json,time,shutil,re
from pathlib import Path
D=Path(__file__).resolve().parent;O=D/'actual-run';G=D/'actual-NEW'
assert sys.argv[1:]==['--root-granted']and not O.exists()and not G.exists()
pins={'geometry.py': '473e99822ac96b344dc70d3e7b29ca5a09b07b795e9a9a240f3f608f1132708f', 'generate.py': '1fae1f0e7314d8c226f2ebfc385a661990ffc0c5724c93db776ab441dfd251d5', 'verify.py': 'a4fdc498d48e8d521c3a60cc6da7decd4a37c47561a5cc65226227f3945122ab', 'test-synthetic.py': '45eb1a5e8603ff4f2ebde72c64ea325a9871d717ef2d1f20dd60f88e7d0fc0dd', 'static-receipt.json': 'e9a7843162b73acc761dce16caa04a64007ce53a52d6f7a7cd6be51c270c3fc7', 'synthetic-receipt.json': '7d3f123dd67780261b7aad7b6d97593bdb2f1c56aba8ccb96d57061643ff2af0', 'inventory.py': '5d6da40063a887c58914b3425d2b2022164802ad887511ee37702ddb893bb002', 'inventory-receipt.json': 'cc3d2d8419eabfc59fb18765b6c8f47211e29256c66818651904636c4ecfcefa', 'branch-inventory-proof.json': 'b0730fc36ccc76481a347440c22fb6ade1127b89ae312b9ad36f75cbed424f70', 'PREREG.md': '100b5640028bb97b8639b19e644a925bcbd7f71fbcede83ceae03038b5346a14'}
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
assert all(sha(D/k)==v for k,v in pins.items())
O.mkdir()
def mem():return int(next(l.split()[1]for l in Path('/proc/meminfo').read_text().splitlines()if l.startswith('MemAvailable:')))
rows=[]
def phase(name,cmd):
 m=mem();d=shutil.disk_usage('/tmp').free//1024;row={'phase':name,'initialMemAvailableKiB':m,'tmpFreeKiB':d,'argv':cmd};rows.append(row)
 if m<5000000 or d<81920:row['status']='HOLD_RESOURCE_PRE_GATE';return False
 t=time.monotonic();lo=m
 with (O/(name+'.log')).open('xb')as f:
  p=subprocess.Popen(cmd,stdout=f,stderr=subprocess.STDOUT)
  while p.poll()is None:lo=min(lo,mem());time.sleep(.15)
 row.update({'actualExit':p.returncode,'elapsedS':time.monotonic()-t,'minimumMemAvailableKiB':lo,'finalMemAvailableKiB':mem(),'status':'PASS_PROCESS_ONLY'if p.returncode==0 else'HOLD_PROCESS'})
 return p.returncode==0
try:
 ok=phase('generate',['blender','-b','-t','1','--python-exit-code','1','--python',str(D/'generate.py'),'--',str(G)])
 if ok:ok=phase('verify',[sys.executable,str(D/'verify.py'),str(G)])
 if ok:
  b=(O/'verify.log').read_bytes();q=json.loads(b);assert q['status']=='PASS_ALL_3_LOD_RAW_REFERENCE_ONLY';(O/'raw-receipt.json').write_bytes(b)
except Exception as e:print('HOLD',type(e).__name__,str(e),flush=True);ok=False
finally:(O/'run-receipt.json').write_text(json.dumps({'status':'PASS_RAW_ONLY'if ok else'HOLD','rows':rows,'sourceSHA256':pins,'hostMemGateKiB':5000000,'tmpFreeGateKiB':81920,'actualStudio':False,'nativeAdmission':False,'physicalSupport':False,'wholeVisual':'HOLD'},indent=2)+'\n')
sys.exit(0 if ok else 2)
