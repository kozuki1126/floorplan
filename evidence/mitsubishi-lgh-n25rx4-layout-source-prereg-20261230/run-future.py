"""Root grant exact 3LOD and single actual studio preflight; fail closed."""
import subprocess,sys,hashlib,json,time,shutil
from pathlib import Path
D=Path(__file__).resolve().parent;O=D/'actual-run';G=D/'actual-NEW'
assert sys.argv[1:]==['--root-granted'] and not O.exists()and not G.exists()
O.mkdir()
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
pins={'geometry.py': '0547549c6e2687d834d3f7c4e77204552d1f4b59cd97b509f376aa26c54f8388', 'generate.py': '473a36621994fceb91b4c37c0195a4ce149df4efd33bebf5883eb17c17c22a3a', 'verify.py': 'd1cb2beb02099e46145dbcf33d600b009fe770b207a359bcef06e053c8985dfa', 'static-receipt.json': '9936897dc2ba5775f752ea481e05308a1493e5fae194ea825bb0388ea2493db4', 'synthetic-receipt.json': '3fb798a3ed51c033b0f539a664e352f8f61fdb132bddc2122ed714a654674a85', 'studio.py': '8ae8dda1306e91aacd03c32f0407b209e3bd1fc24c7e563a0c76eff81e8111f9', 'studio-preflight.py': '5ff398fc3b27ff4e917dc8011aec8b5e6713f928da922d64b9c4d26f8d8cfd90', 'studio-preflight.json': '00fdb6bb13b1d467f51d7c3a956d2cceab0e2b1b4f743b6e7b00c2d13a818236', 'PREREG.md': 'ee6b896b3d0fda6b51419c2c97968b7bb42c257f8d9a45fb7b557e18b5648005', 'test-synthetic.py': 'fb6a368ef968810fbf18a06edeec6df21977b72c464a1e0aea6b69bc76656b36', 'inventory.py': '45a57b1ef8626070a09b7c8fe51dd6b7728a28a75cad6efbf2bf7bdad4ea599a', 'inventory-receipt.json': '1d4ead269877d67cb1495ebf23cb8515814c1740db7fa5a050fc26542047b0f2', 'source-visibility.py': '7d5d59e147e4e3e9ac7b64c3629e70e6eee4808fec0721b28a7a281964a63ef8', 'source-visibility-receipt.json': '0daaa6a4415e19f62d744f7332540342993d16678bb9ff1a69669d824c80e251'}
assert all(sha(D/n)==v for n,v in pins.items())
def mem():return int(next(l.split()[1]for l in Path('/proc/meminfo').read_text().splitlines()if l.startswith('MemAvailable:')))
def disk():return shutil.disk_usage('/tmp').free//1024
rows=[]
def run(name,cmd):
 m=mem();d=disk();row={'name':name,'initialMemAvailableKiB':m,'tmpFreeKiB':d,'command':cmd};rows.append(row)
 if m<5000000 or d<81920:row['status']='HOLD_RESOURCE_PRE_GATE';return False
 t=time.monotonic();minimum=m
 with (O/(name+'.log')).open('w')as f:
  p=subprocess.Popen(cmd,stdout=f,stderr=subprocess.STDOUT)
  while p.poll()is None:minimum=min(minimum,mem());time.sleep(.15)
 row.update({'exitCode':p.returncode,'elapsedS':time.monotonic()-t,'minMemAvailableKiB':minimum,'finalMemAvailableKiB':mem(),'status':'PASS_PROCESS_ONLY'if p.returncode==0 else'HOLD_PROCESS'})
 print(name,row['status'],row['initialMemAvailableKiB'],row['elapsedS'],flush=True)
 return p.returncode==0
def main():
 if not run('generate',['blender','-b','-t','1','--python-exit-code','1','--python',str(D/'generate.py'),'--',str(G)]):return False
 if not run('verify',[sys.executable,str(D/'verify.py'),str(G)]):return False
 raw=O/'verify.log';q=json.loads(raw.read_text());assert q['status']=='PASS_ALL_3_LOD_RAW_NOMINAL_REFERENCE_ONLY'
 near=next(x for x in q['rows']if x['lod']=='near');p=G/'mitsubishi-lgh-n25rx4-closed-layout-reference-UNADOPTED-near.glb';assert near['sha256']==sha(p)
 (O/'raw-receipt.json').write_bytes(raw.read_bytes())
 print('RAW_PASS',near['sha256'],near['triangles'],flush=True)
 for phase in ['probe','render']:
  target=O/phase
  if not run('studio-'+phase,['blender','-b','-t','1','--python-exit-code','1','--python',str(D/'studio.py'),'--',phase,str(p),str(O/'raw-receipt.json'),near['sha256'],str(target)]):return False
  probe=json.loads((target/'probe.json').read_text());assert probe['status']=='PASS_EXACT_SOURCE_STUDIO_FRAME_ONLY'
  if phase=='render':
   old=json.loads((O/'probe'/'probe.json').read_text());old.pop('phase');probe.pop('phase');assert old==probe
   r=json.loads((target/'render-receipt.json').read_text());assert r['imageSHA256']==sha(target/'actual-studio.png')
   print('ACTUAL IMAGE',str(target/'actual-studio.png'),r['imageSHA256'],flush=True)
 return True
try:ok=main()
except Exception as e:print('HOLD',type(e).__name__,str(e),flush=True);ok=False
finally:(O/'run-receipt.json').write_text(json.dumps({'status':'PASS_RAW_AND_STUDIO_REFERENCE_ONLY'if ok else'HOLD','sourceScope':'LGH-N25RX4 standalone nominal layout reference; datum unresolved','priorActualGeneration':False,'sourceSHA256':pins,'rows':rows,'hostMemGateKiB':5000000,'tmpFreeGateKiB':81920,'nativeAdmission':False,'physicalAdmission':False,'wholeVisual':'HOLD'},indent=2)+'\n')
sys.exit(0 if ok else 2)
