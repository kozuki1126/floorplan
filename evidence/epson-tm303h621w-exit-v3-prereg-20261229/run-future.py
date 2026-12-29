"""Root grant required. Fresh isolated V3 derivative and A0/B/A1 studio."""
from pathlib import Path
import subprocess,sys,hashlib,json,time,shutil
D=Path(__file__).resolve().parent;O=D/'actual-v3';B=D/'raw-B'
BASE=Path('/tmp/epson-tm303h621w-model')
ASSET='epson-tm303h621w-white-upper-discharge-closed-reference-UNADOPTED'
assert sys.argv[1:]==['--root-granted'] and not O.exists() and not B.exists();O.mkdir()
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
pins={'patch.py':'bac23842aa8a9f4d92b3c94871705cddeadc2d38889fd2e449310d32f7f0db69','geometry_v3.py':'36b736a212074d5517a40e303667ce1314bfe3d3acc59346ac99f1a95441069b','verify_v3.py':'2ad65bb03c8c80a39c038153e30099807cca54c981ce28d3910c3ad6ef59376c','audit-visual.py':'42f96c5a68058625fed4be78e1227f8d36fc3be2cb6ae44fe0b725141a8f053f'}
assert all(sha(D/n)==v for n,v in pins.items())and sha(BASE/'studio.py')=='12c84191c09dba71bc6b84a6b18abafca78fa0eaad412e366a1835303cc72b1b'
old=BASE/'actual-NEW';oldraw=BASE/'actual-continuation-v2/raw-receipt.json';r=json.loads(oldraw.read_bytes());assert r['status']=='PASS_ALL_3_LOD_RAW_CLOSED_MODEL_ONLY'
for q in r['rows']:assert sha(old/(ASSET+'-'+q['lod']+'.glb'))==q['sha256']
for n,q in json.loads((D/'frozen-mask-receipt.json').read_bytes())['rows'].items():assert sha(D/(n+'-mask.png'))==q['maskSHA256']
rows=[]
def mem():return int(next(l.split()[1]for l in Path('/proc/meminfo').read_text().splitlines()if l.startswith('MemAvailable:')))
def run(name,cmd,memory=True):
 m=mem();tmp=shutil.disk_usage('/tmp').free//1024;q={'phase':name,'initialMemAvailableKiB':m,'tmpFreeKiB':tmp,'command':cmd};rows.append(q)
 if memory and(m<5000000 or tmp<81920):q['status']='HOLD_RESOURCE_PRE_GATE';return False
 t=time.monotonic();minimum=m
 with (O/(name+'.log')).open('w')as f:
  p=subprocess.Popen(cmd,stdout=f,stderr=subprocess.STDOUT)
  while p.poll()is None:minimum=min(minimum,mem());time.sleep(.15)
 q.update({'exitCode':p.returncode,'elapsedS':time.monotonic()-t,'minMemAvailableKiB':minimum,'finalMemAvailableKiB':mem(),'status':'PASS_PROCESS_ONLY'if p.returncode==0 else'HOLD_PROCESS'})
 print(name,q['status'],q['elapsedS'],flush=True);return p.returncode==0
def main():
 if not run('patch',[sys.executable,str(D/'patch.py'),'--write',str(B)]):return False
 r0=json.loads((O/'patch.log').read_text());assert r0['rows']==json.loads((D/'patch-preflight.json').read_text())['rows']
 if not run('verify',[sys.executable,str(D/'verify_v3.py'),str(B)]):return False
 q=json.loads((O/'verify.log').read_text());assert q['status']=='PASS_ALL_3_LOD_RAW_CLOSED_MODEL_ONLY'
 rawB=O/'raw-B-receipt.json';rawB.write_bytes((O/'verify.log').read_bytes())
 for var,glb,raw in [('A0',old/(ASSET+'-near.glb'),oldraw),('B',B/(ASSET+'-visual-lip-v3-near.glb'),rawB),('A1',old/(ASSET+'-near.glb'),oldraw)]:
  for phase in ['probe','render']:
   out=O/(var+'-'+phase)
   if not run(var+'-'+phase,['blender','-b','-t','1','--python-exit-code','1','--python',str(BASE/'studio.py'),'--',phase,str(glb),str(raw),sha(glb),str(out)]):return False
   p=json.loads((out/'probe.json').read_text());assert p['status']=='PASS_EXACT_SOURCE_STUDIO_FRAME_ONLY'
   if phase=='render':
    a=json.loads((O/(var+'-probe')/'probe.json').read_text());a.pop('phase');p.pop('phase');assert a==p
    r=json.loads((out/'render-receipt.json').read_text());assert r['imageSHA256']==sha(out/'actual-studio.png')
    print(var,'actual image',str(out/'actual-studio.png'),flush=True)
 if not run('audit',[sys.executable,str(D/'audit-visual.py'),*[str(O/(v+'-render'))for v in ['A0','B','A1']]],memory=False):return False
 a=json.loads((O/'audit.log').read_text());print(a['status'],flush=True);return a['status']=='PASS_LOCAL_SYMBOLIC_VISIBILITY_ONLY'
try:ok=main()
except Exception as e:print('HOLD',type(e).__name__,str(e),flush=True);ok=False
finally:(O/'run-receipt.json').write_text(json.dumps({'status':'PASS_LOCAL_SYMBOLIC_ONLY'if ok else'HOLD','sourceOriginalActualGit':'e9872b277e07df4df91cbd3925bee0fa00dab816','sourceAnalyticPlanGit':'592ba4644abcf9630a0a1d751c1b6c6effa544b2','rows':rows,'hostMemGateKiB':5000000,'tmpFreeGateKiB':81920,'geometryAdmitted':False,'physicalAdmission':False,'nativeAdmission':False,'wholeVisual':'HOLD'},indent=2)+'\n')
sys.exit(0 if ok else 2)
