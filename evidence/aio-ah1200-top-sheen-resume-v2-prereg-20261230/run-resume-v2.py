"""Root gate runner for AH top sheen; original model immutable, no rerender on HOLD."""
import json,sys,hashlib,time,shutil,subprocess
from pathlib import Path
D=Path(__file__).resolve().parent;M=Path('/tmp/aio-ah1200-model')
A=M/'actual-NEW/aio-ah1200-serving-table-reference-UNADOPTED-near.glb';B=D/'raw-B/aio-ah1200-serving-table-reference-UNADOPTED-top-sheen-near.glb';O=D/'actual-resume-v2';H=D/'actual-ab';H2=D/'actual-resume'
assert sys.argv[1:]==['--root-granted'] and not O.exists() and B.parent.is_dir() and H.is_dir();O.mkdir()
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
pins={'RESUME-PREREG.md': '3811dd0c9a4458a3f82f91452b76b4533466376c9033a295681f78562a5119be', 'resume-preflight.json': '73c945250b6633cde80a518448265a29c78a26a051df276e8dca9fe9b4d24faf', 'hold-archive-receipt.json': '6e20f19be9a1fd72cbf4ef8668e57ea19e9cd2b693a132e17ed316bf81f3d35e', 'patch.py': 'a7d94cb83679170c448913cfeabd6c1d43690b2f04c9d25239933b3ed1effd11', 'patch-preflight.json': '8ad1400b8e045fc19ea4865d205529d5edd95cc7da3e67f5de7ac5334929e7e3', 'freeze-masks.py': '8c2b16db59faf05f7092ae8f4823f0613d6584e554bf9c1345c0d2e17c3c93ea', 'frozen-mask-receipt.json': '4b20c2be9d781575d7de3c50efd53bc9e412fd3cbca527b4637ac6927acbb08c', 'frozen-mask-archive-receipt.json': '96b0406cb272d4c40ba11ae0ee361b57cec78c190b6347dc936fa22da649570b', 'frozen-masks.b64': 'eb0a845f26aefb289bf1484a68ce44ddc695c3bdf02e5760c93d021f9fc5faf2', 'studio-ab.py': '16756683ecab9596009da843cb4fbd6c16ae304e03352788bcf823d120394e58', 'audit-visual.py': '98e2a0a9229e2ada58308e59bacdb377cfcbf08f6d92f31522752778fbebd3a7'}
pins.update({'RESUME-V2-PREREG.md':'0a3c6a37a41105a0bcf60f5234bb2418d41495b861f2c71e6d391fb454fcc3da','second-hold-independent-receipt.json':'a7eb7aa598bde1a61c578b978a9c23e9d64fc2bc4c78b9ae629fc0074f774701','second-hold-manifest.json':'678484563aa12dc5c0c6594a103337de971259fd091d4b2a22c14681e6445a67'})
assert H2.is_dir() and {f.name for f in H2.iterdir()}=={'run-receipt.json'}
assert sha(H2/'run-receipt.json')=='0f8c24a88e09334c5518d2742c49a56783209c95aa3b8a0eae3d6307c6a0504d'
h2=json.loads((H2/'run-receipt.json').read_text())
assert h2['status']=='HOLD' and h2['rows'][0]['phase']=='B-probe' and h2['rows'][0]['status']=='HOLD_RESOURCE_PRE_GATE' and h2['rows'][0]['initialMemAvailableKiB']==4979124 and len(h2['rows'])==1
assert all(sha(D/n)==v for n,v in pins.items())
hold=json.loads((D/'hold-archive-receipt.json').read_text());assert not hold['actualBRendered'] and not hold['A1Rendered']
for r in hold['members']:
 f=D/r['path'];assert f.stat().st_size==r['bytes'] and sha(f)==r['sha256']
h=json.loads((H/'run-receipt.json').read_text());assert h['status']=='HOLD' and h['rows'][-1]['status']=='HOLD_RESOURCE_PRE_GATE' and h['rows'][-1]['phase']=='B-probe' and h['rows'][-1]['initialMemAvailableKiB']==4944820
assert not (H/'B-probe').exists() and not(H/'A1-probe').exists()
assert sha(M/'actual-run/render/actual-studio.png')=='c66ede12891f79b196c1167f19b2b28b15b55fd7e6f81cfe6da370f40744d869'
assert sha(H/'A0-render/actual-studio.png')=='8371375e9b6bc56e4e8cb965ceed7b1275a83a4d59e9f8b971e0145b976d810a'
assert sha(A)=='9259061ea57173aeaaf48d517beacedc645c46931c5d6bb1933772de6d3efe20' and sha(B)=='eda4de5fb2889a9cd806d38b2932b257835fa0a551f160f51ca9138d82704ec2'
m=json.loads((D/'frozen-mask-receipt.json').read_text());assert all(sha(D/(n+'-mask.png'))==v['maskSha256']for n,v in m['rows'].items())
def mem():return int(next(l.split()[1]for l in Path('/proc/meminfo').read_text().splitlines()if l.startswith('MemAvailable:')))
def disk():return shutil.disk_usage('/tmp').free//1024
rows=[]
def run(name,cmd):
 m=mem();d=disk();r={'phase':name,'initialMemAvailableKiB':m,'tmpFreeKiB':d,'command':cmd};rows.append(r)
 if m<5000000 or d<81920:r['status']='HOLD_RESOURCE_PRE_GATE';return False
 t=time.monotonic();minimum=m
 with (O/(name+'.log')).open('w')as f:
  p=subprocess.Popen(cmd,stdout=f,stderr=subprocess.STDOUT)
  while p.poll()is None:minimum=min(minimum,mem());time.sleep(.15)
 r.update({'exitCode':p.returncode,'elapsedS':time.monotonic()-t,'minMemAvailableKiB':minimum,'finalMemAvailableKiB':mem(),'status':'PASS_PROCESS_ONLY'if p.returncode==0 else'HOLD_PROCESS'})
 print(name,r['status'],m,r['elapsedS'],flush=True)
 return p.returncode==0
def main():
 import numpy as np
 from PIL import Image
 baseline=np.asarray(Image.open(H/'A0-render/actual-studio.png').convert('RGB'));history=np.asarray(Image.open(M/'actual-run/render/actual-studio.png').convert('RGB'))
 assert np.array_equal(baseline,history)
 for var,model in [('B',B),('A1',A)]:
  for phase in ('probe','render'):
   o=O/(var+'-'+phase)
   if not run(var+'-'+phase,['blender','-b','-t','1','--python-exit-code','1','--python',str(D/'studio-ab.py'),'--',phase,str(model),str(M/'actual-run/raw-receipt.json'),var,str(o)]):return False
   q=json.loads((o/'probe.json').read_text());assert q['status']=='PASS_EXACT_SOURCE_STUDIO_FRAME_ONLY'
   if phase=='render':
    p=json.loads((O/(var+'-probe')/'probe.json').read_text());q.pop('phase');p.pop('phase');assert p==q
    r=json.loads((o/'render-receipt.json').read_text());assert r['imageSHA256']==sha(o/'actual-studio.png')
    print(var,'ACTUAL PNG',str(o/'actual-studio.png'),r['imageSHA256'],flush=True)
 if not run('audit',[sys.executable,str(D/'audit-visual.py'),str(H/'A0-render'),str(O/'B-render'),str(O/'A1-render')]):return False
 a=json.loads((O/'audit.log').read_text());print(a['status'],flush=True);return a['status']=='PASS_LOCAL_INFERRED_SHEEN_REFERENCE_ONLY'
try:ok=main()
except Exception as e:print('HOLD',type(e).__name__,str(e),flush=True);ok=False
finally:(O/'run-receipt.json').write_text(json.dumps({'status':'PASS_LOCAL_ONLY'if ok else'HOLD','rows':rows,'sourceSHA256':pins,'originalSourceGit':'15cfe1b5c8cdf81ca250c2a20a865a74ba64cc5c','priorResourceHOLDImmutable':True,'secondResourceHOLDImmutable':True,'regenerated':False,'A0Rerendered':False,'wholeVisual':'HOLD','physicalAdmission':False,'nativeAdmission':False,'noiseImprovementClaim':False,'hostMemGateKiB':5000000,'tmpGateKiB':81920},indent=2)+'\n')
sys.exit(0 if ok else 2)
