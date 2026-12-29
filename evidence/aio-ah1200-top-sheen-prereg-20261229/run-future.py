"""Root gate runner for AH top sheen; original model immutable, no rerender on HOLD."""
import json,sys,hashlib,time,shutil,subprocess
from pathlib import Path
D=Path(__file__).resolve().parent;M=Path('/tmp/aio-ah1200-model')
A=M/'actual-NEW/aio-ah1200-serving-table-reference-UNADOPTED-near.glb';B=D/'raw-B/aio-ah1200-serving-table-reference-UNADOPTED-top-sheen-near.glb';O=D/'actual-ab'
assert sys.argv[1:]==['--root-granted'] and not O.exists() and not B.parent.exists();O.mkdir()
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
pins={'PREREG.md': '85a4ecbdae390e50284a4e421614212e8c1b40c3c70a62f210aa8485cfbd6a91', 'patch.py': 'a7d94cb83679170c448913cfeabd6c1d43690b2f04c9d25239933b3ed1effd11', 'patch-preflight.json': '8ad1400b8e045fc19ea4865d205529d5edd95cc7da3e67f5de7ac5334929e7e3', 'freeze-masks.py': '8c2b16db59faf05f7092ae8f4823f0613d6584e554bf9c1345c0d2e17c3c93ea', 'frozen-mask-receipt.json': '4b20c2be9d781575d7de3c50efd53bc9e412fd3cbca527b4637ac6927acbb08c', 'frozen-mask-archive-receipt.json': '96b0406cb272d4c40ba11ae0ee361b57cec78c190b6347dc936fa22da649570b', 'frozen-masks.b64': 'eb0a845f26aefb289bf1484a68ce44ddc695c3bdf02e5760c93d021f9fc5faf2', 'studio-ab.py': '16756683ecab9596009da843cb4fbd6c16ae304e03352788bcf823d120394e58', 'audit-visual.py': '98e2a0a9229e2ada58308e59bacdb377cfcbf08f6d92f31522752778fbebd3a7'}
assert all(sha(D/n)==v for n,v in pins.items())
assert sha(M/'actual-run/render/actual-studio.png')=='c66ede12891f79b196c1167f19b2b28b15b55fd7e6f81cfe6da370f40744d869'
assert sha(A)=='9259061ea57173aeaaf48d517beacedc645c46931c5d6bb1933772de6d3efe20'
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
 if not run('patch',[sys.executable,str(D/'patch.py'),'--write',str(B.parent)]):return False
 r=json.loads((B.parent/'material-derivative-receipt.json').read_text());assert r['status']=='PASS_TOP_ROUGHNESS_CANDIDATE_BYTES'
 assert r['rows']==json.loads((D/'patch-preflight.json').read_text())['rows']
 for var,model in [('A0',A),('B',B),('A1',A)]:
  for phase in ('probe','render'):
   o=O/(var+'-'+phase)
   if not run(var+'-'+phase,['blender','-b','-t','1','--python-exit-code','1','--python',str(D/'studio-ab.py'),'--',phase,str(model),str(M/'actual-run/raw-receipt.json'),var,str(o)]):return False
   q=json.loads((o/'probe.json').read_text());assert q['status']=='PASS_EXACT_SOURCE_STUDIO_FRAME_ONLY'
   if phase=='render':
    p=json.loads((O/(var+'-probe')/'probe.json').read_text());q.pop('phase');p.pop('phase');assert p==q
    r=json.loads((o/'render-receipt.json').read_text());assert r['imageSHA256']==sha(o/'actual-studio.png')
    print(var,'ACTUAL PNG',str(o/'actual-studio.png'),r['imageSHA256'],flush=True)
 if not run('audit',[sys.executable,str(D/'audit-visual.py'),*[str(O/(v+'-render'))for v in ('A0','B','A1')]]):return False
 a=json.loads((O/'audit.log').read_text());print(a['status'],flush=True);return a['status']=='PASS_LOCAL_INFERRED_SHEEN_REFERENCE_ONLY'
try:ok=main()
except Exception as e:print('HOLD',type(e).__name__,str(e),flush=True);ok=False
finally:(O/'run-receipt.json').write_text(json.dumps({'status':'PASS_LOCAL_ONLY'if ok else'HOLD','rows':rows,'sourceSHA256':pins,'originalSourceGit':'15cfe1b5c8cdf81ca250c2a20a865a74ba64cc5c','wholeVisual':'HOLD','physicalAdmission':False,'nativeAdmission':False,'noiseImprovementClaim':False,'hostMemGateKiB':5000000,'tmpGateKiB':81920},indent=2)+'\n')
sys.exit(0 if ok else 2)
