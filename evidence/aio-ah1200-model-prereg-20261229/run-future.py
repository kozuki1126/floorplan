"""Root grant exact 3LOD and single actual studio preflight; fail closed."""
import subprocess,sys,hashlib,json,time,shutil
from pathlib import Path
D=Path(__file__).resolve().parent;O=D/'actual-run';G=D/'actual-NEW'
assert sys.argv[1:]==['--root-granted'] and not O.exists()and not G.exists()
O.mkdir()
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
pins={'geometry.py': '04b2cbd35502e13d602f58b86c11b1b1d1cb27d9ff0c6efe44075781241db381', 'generate.py': '17744839233538aa06955d1b53090f190d4b28dd7aa806f87d35ea6bd67b02c4', 'verify.py': '8eca756fdaffc6912bf4775821bd29de1b0acfe7456ed38bfe7ca45a3dff170a', 'static-receipt.json': 'ae4f92b1f3e58b2f07b1387408d7e7b839bc165c77d643d1bf961f9700eade77', 'synthetic-receipt.json': '417211ab95d5409bf79cc76cff9fa315e872b7fc2897ed7c0e5cb8f59fe73183', 'studio.py': 'f10769db9b090cb37cfc54dd5c6a90aa28fdf61469f1a1b018b0bc114699d533', 'studio-preflight.py': 'c19626c12f51e5a1ebe145119ceaaf0657ac40900cb5c5ff3b5e1218cb5c28fc', 'studio-preflight.json': '24ad22bd2927e43a576c7d9517d5c7ffffdd09d832d30ea5b0322a975a96eeff', 'PREREG.md': '3f608587cf0978087218fb286a499513e007ff390c8de89c2fc9a724b9e1580d', 'test-synthetic.py': '4a09ce62c07170b72b6b39530c9afc19aa27648fad545af924b42c03eb8dee19'}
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
 near=next(x for x in q['rows']if x['lod']=='near');p=G/'aio-ah1200-serving-table-reference-UNADOPTED-near.glb';assert near['sha256']==sha(p)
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
finally:(O/'run-receipt.json').write_text(json.dumps({'status':'PASS_RAW_AND_STUDIO_REFERENCE_ONLY'if ok else'HOLD','sourcePreregGit':'2995b84e681da879c01e3117f4f2c61c87b84e7b','priorActualGeneration':False,'sourceSHA256':pins,'rows':rows,'hostMemGateKiB':5000000,'tmpFreeGateKiB':81920,'nativeAdmission':False,'physicalAdmission':False,'wholeVisual':'HOLD'},indent=2)+'\n')
sys.exit(0 if ok else 2)
