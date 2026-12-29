"""Root grant exact 3LOD and single actual studio preflight; fail closed."""
import subprocess,sys,hashlib,json,time,shutil
from pathlib import Path
D=Path(__file__).resolve().parent;O=D/'actual-run';G=D/'actual-NEW'
assert sys.argv[1:]==['--root-granted'] and not O.exists()and not G.exists()
O.mkdir()
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
pins={'geometry.py': '98adcb5089677e0361be345221f7b00a6ec437ad379f531351372962fb6c8de2', 'generate.py': '837cdc75963a2215c124d07f07d0f5d34c79ecdc9f9e159f8b4737e6f4dfcda6', 'verify.py': 'c85b724726e33649d204560cffcc697580ced94c62c627c2562cf3cb9dc3ff8e', 'static-receipt.json': '8636c398bba9f879598de328ecf82e5abd53587d8a7c2a8a2997fb0aae9461ca', 'synthetic-receipt.json': '84613b344345ec810302ec941f30e53a33a6be1ad58690c174e8626e44b3e474', 'studio.py': '5ee1401941159e7a046ac0d6fe993e530445c6b1d61747916a1df7ed5222c727', 'studio-preflight.py': 'b89d1b875e34fed8a783112f07c42c89b5b181c83f0aa04074548850239b0f18', 'studio-preflight.json': '0e894a8cc9598872e9670c7bbfa9c8c628bcd12c0d723d66032882daf4bc4f02', 'PREREG.md': '933050ea3ccef2a9c9e06072d259c5096e0dab7d5832bd60821be2bfc587db2e', 'test-synthetic.py': 'd80a8b6eba1ae2daf47359283906c7f90f919295fb871729277a7726c29d910a', 'inventory.py': '72d3fefeabc4281df28d11557d002da3034c1770a4322a1fa4d41be11bc4021d', 'inventory-receipt.json': '395b8cca75088531c9ed246b06e956bf66a1bcff9bde26ddc9f544fda1bc41bd', 'source-visibility.py': '00092bbba94755d08ce2d56be4a11bd8384ee0a6cab206b3f753c92285abce68', 'source-visibility-receipt.json': '40e60d171127e62f4110d1a90e276d7fb6636c22b02cbb60def3c82df60268b5'}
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
 near=next(x for x in q['rows']if x['lod']=='near');p=G/'opticon-m10-usb-wht-upright-off-reference-UNADOPTED-near.glb';assert near['sha256']==sha(p)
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
finally:(O/'run-receipt.json').write_text(json.dumps({'status':'PASS_RAW_AND_STUDIO_REFERENCE_ONLY'if ok else'HOLD','sourcePreregGit':'bf352743dba87b6d869f3773b7e5667640adf803','priorActualGeneration':False,'sourceSHA256':pins,'rows':rows,'hostMemGateKiB':5000000,'tmpFreeGateKiB':81920,'nativeAdmission':False,'physicalAdmission':False,'wholeVisual':'HOLD'},indent=2)+'\n')
sys.exit(0 if ok else 2)
