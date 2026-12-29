"""Root grant exact 3LOD and single actual studio preflight; fail closed."""
import subprocess,sys,hashlib,json,time,shutil
from pathlib import Path
D=Path(__file__).resolve().parent;O=D/'actual-run';G=D/'actual-NEW'
assert sys.argv[1:]==['--root-granted'] and not O.exists()and not G.exists()
O.mkdir()
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
pins={'geometry.py': '4f67b7b185c9142b35c06dd2e50f6791cbf413829f9baef686f6e27d064999d4', 'generate.py': '7287a278edec68ebe8fef0d8022877bccb2e5515e98d365368af36b25ace30ab', 'verify.py': 'e46be783a35ca3379da38f71613bde6ffa6334d5e04312218de844ddc1721816', 'static-receipt.json': 'f9118ef5ae6c4fc49cfa79480b31490cdaeb2e0feca266220bdb8dcbcf8d15b4', 'synthetic-receipt.json': 'b702ff6acf20afe84ea6491197e16e1c832a84ce39ccf609c5cfbc51053c7640', 'studio.py': '41bb841a0498981c68b7546813f6ad8ef26c424ce3e559f086a4faabb030d31c', 'studio-preflight.py': '0ff8c7d4bd6ebac154d57872e29b969a81c86fd2ca75f9c3496e1c983bc6c7f5', 'studio-preflight.json': '63c676924c1f10331164d8b35e95da62d8d1a2ecdd66420483eaa786a20a1de2', 'PREREG.md': 'fed71a84dfc725625a9efc5db8e70ce91ba6feb991ecf0d0a2fac27b2eb928e1', 'test-synthetic.py': '05b993afa451567ba86fb8610ea5d7e21826f03a9df680be5b7ed6150d2134d4', 'audit-inventory.py': 'cdca58581beb12f765209f85465f5c38772e48476337d636545cf3b52e041637', 'inventory-receipt.json': 'af89845a85394f103b640069b4ba65e25212d2ba82f26fef3d4e0fd5ac55a0bc'}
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
 near=next(x for x in q['rows']if x['lod']=='near');p=G/'aichi-wtb1232-layout-only-closed-empty-UNADOPTED-near.glb';assert near['sha256']==sha(p)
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
finally:(O/'run-receipt.json').write_text(json.dumps({'status':'PASS_RAW_AND_STUDIO_REFERENCE_ONLY'if ok else'HOLD','sourcePreregGit':'58822acdd461badbfe02d3f7fb5cbbccc19b42a9','priorActualGeneration':False,'sourceSHA256':pins,'rows':rows,'hostMemGateKiB':5000000,'tmpFreeGateKiB':81920,'nativeAdmission':False,'physicalAdmission':False,'wholeVisual':'HOLD'},indent=2)+'\n')
sys.exit(0 if ok else 2)
