"""Root-only independent raw continuation, never regenerates. Original resource HOLD immutable."""
import sys,subprocess,time,json,hashlib,shutil
from pathlib import Path
B=Path(__file__).resolve().parent.parent;O=B/'actual-continuation';G=B/'actual-NEW'
assert sys.argv[1:]==['--root-granted'] and not O.exists()
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
assert sha(B/'verify.py')=='a4fdc498d48e8d521c3a60cc6da7decd4a37c47561a5cc65226227f3945122ab'
assert sha(B/'geometry.py')=='473e99822ac96b344dc70d3e7b29ca5a09b07b795e9a9a240f3f608f1132708f'
p=json.loads((B/'actual-run/run-receipt.json').read_text());assert p['status']=='HOLD' and p['rows'][0]['actualExit']==0 and p['rows'][1]['status']=='HOLD_RESOURCE_PRE_GATE'
A='lixil-s202a-bw1-bare-ceramic-reference-UNADOPTED'
pins={'-far.glb':'dd7d5f490430a38c0752c40cfeab154f4767d7442d9bf500f1af185a40bebe6c','-mid.glb':'abcd72019bd2dc240fa707b7989058e78a89b52751a850977ff4fff763665914','-near.glb':'f92970ccb1971eb3818f1ac13321585ca188daa50bd0773e7b0b2f484e0110cf','-far.json':'bff75b7b611517a7812d02aff06bba29ed22be4c421b511a63f9d1b8e94afa45','-mid.json':'cd17999a40bbbb87dc4fc99fffd1cf2d86cbce617062a8fcfd0b0a6a4e989618','-near.json':'573e0acd4ef3b9a1fd7ec48586fe61455af2ac167d8acc361b093bcc334a59ba','.blend':'598815e929160a4a1cc311aefd2ce3e4e4f26e3de8e1de20afc72ead028160a4'}
assert {x.name for x in G.iterdir()}=={A+x for x in pins} and all(sha(G/(A+x))==h for x,h in pins.items())
holdsha=sha(B/'actual-run/run-receipt.json')
def mem():return int(next(l.split()[1]for l in Path('/proc/meminfo').read_text().splitlines()if l.startswith('MemAvailable:')))
O.mkdir();m=mem();d=shutil.disk_usage('/tmp').free//1024
r={'phase':'verify-only','initialMemAvailableKiB':m,'tmpFreeKiB':d}
ok=False
try:
 if m<5000000 or d<81920:r['status']='HOLD_RESOURCE_PRE_GATE'
 else:
  t=time.monotonic();lo=m
  with (O/'verify.log').open('xb')as f:
   q=subprocess.Popen([sys.executable,str(B/'verify.py'),str(G)],stdout=f,stderr=subprocess.STDOUT)
   while q.poll() is None:lo=min(lo,mem());time.sleep(.15)
  r.update({'exit':q.returncode,'elapsedSeconds':time.monotonic()-t,'minimumMemAvailableKiB':lo,'finalMemAvailableKiB':mem(),'status':'PASS_PROCESS_ONLY'if q.returncode==0 else'HOLD_PROCESS'})
  if q.returncode==0:
   rb=(O/'verify.log').read_bytes();a=json.loads(rb);assert a['status']=='PASS_ALL_3_LOD_RAW_REFERENCE_ONLY' and len(a['rows'])==3
   assert all(sha(G/(A+'-'+x['lod']+'.glb'))==x['sha256'] for x in a['rows']);assert all(sha(G/(A+x))==h for x,h in pins.items()) and sha(B/'actual-run/run-receipt.json')==holdsha
   (O/'raw-receipt.json').write_bytes(rb);ok=True
except Exception as e:r['status']='HOLD_EXCEPTION';r['error']=repr(e)
finally:(O/'run-receipt.json').write_text(json.dumps({'status':'PASS_RAW_ONLY'if ok else'HOLD','originalGeneratedResourceHoldSHA256':holdsha,'originalGeneratedFilesSHA256':pins,'rows':[r],'hostMemGateKiB':5000000,'tmpFreeGateKiB':81920,'regenerated':False,'nativeAdmission':False,'physicalSupport':False,'wholeVisual':'HOLD'},indent=2)+'\n')
sys.exit(0 if ok else 2)
