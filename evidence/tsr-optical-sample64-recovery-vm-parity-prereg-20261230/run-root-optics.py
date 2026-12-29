"""Root-only recovered exact TSR prereg, separate historical G32 parity and original 64spp run."""
import sys,subprocess,time,json,hashlib,shutil
from pathlib import Path
D=Path(__file__).resolve().parent;P=Path('/tmp/tsr-optical-prereg-20261228');Q=Path('/tmp/tsr-optical-sample-prereg-20261228');S=Path('/tmp/tsr-glass-split-actual-1630');A=Path('/tmp/tsr-optical-actual-1820')
assert len(sys.argv)==3 and sys.argv[1]=='--root-granted' and sys.argv[2] in ('parity','samples');mode=sys.argv[2]
O=D/('actual-'+mode);assert not O.exists()
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
pins={P/'studio.py':'2c0e67dd20c8c478d7cf89f3d0d73f9162ac66eae9a7330d453db6e6ce68d5b7',P/'static-rays.json':'129082645877759dc2101b7380ac62042c39aab5c1d6b230ba6bc065d5ee3340',Q/'studio64.py':'abd1f43fd2f4926b1c772271b3646e850d8ace86f1fdec44b4fc210c2dc40458',Q/'compare64.py':'d4bce6dfe623bcbb1518f1e7ef0d25c40ab048073ea15a08364442c547025bfa',S/'tsr-b090xb-near.blend':'e5f3412573f46d62a0c824feb7ac0da61f3df72a976b74197789f9242cfcc201',S/'tsr-b090xb-near.glb':'89a9cda3185da37fea0fde4b8edce6d74617839c5cfb1e558c9b302996e06e6a',A/'A0.png':'ec5c9e0ed486ecac815ffa53b555bf7dd36bcbb817296e8762c1cbc41a4c21b3',A/'G.png':'2724e88a48f14d259f47dc980fcd386c082890d5680de9b62a50e6ef8a66b90b',A/'A0.json':'5b4b19726660ffc2ac4139070c4bbd3512b704dd646fc355fcea13762b7c70bc',A/'G.json':'55cc8122b321b0f1dfdca813f37d7688e58bb17c9a3aa232fc3a3bfbd53f3626',A/'compare-receipt.json':'22d88b59977b36df37da95811af7958cd3e0b670eb0287c33e25a397c79df664'}
assert all(sha(p)==v for p,v in pins.items())
assert (Q/'studio64.py').read_bytes()==(P/'studio.py').read_bytes().replace(b's.cycles.samples=32;',b's.cycles.samples=64;').replace(b',samples=32,seed=',b',samples=64,seed=')
if mode=='samples':
 r=D/'actual-parity/receipt.json';q=json.loads(r.read_text());assert q['status']=='PASS_HISTORICAL_G32_EXACT_CONTENT_PARITY_GATE'
 j=json.loads((D/'actual-parity/parity-result.json').read_text());assert j['status']=='PASS_HISTORICAL_G32_EXACT_CONTENT_PARITY' and j['freshPNG_SHA256']==sha(D/'actual-parity/G32-fresh.png') and q['parityResultSHA256']==sha(D/'actual-parity/parity-result.json')
O.mkdir();rows=[]
def mem():return int(next(l.split()[1]for l in Path('/proc/meminfo').read_text().splitlines()if l.startswith('MemAvailable:')))
def phase(name,cmd):
 m=mem();d=shutil.disk_usage('/tmp').free//1024;row={'phase':name,'initialMemAvailableKiB':m,'tmpFreeKiB':d,'argv':cmd};rows.append(row)
 if m<5000000 or d<81920:row['status']='HOLD_RESOURCE_PRE_GATE';return False
 assert all(sha(p)==v for p,v in pins.items())
 t=time.monotonic();lo=m
 with (O/(name+'.log')).open('xb')as f:
  p=subprocess.Popen(cmd,stdout=f,stderr=subprocess.STDOUT)
  while p.poll()is None:lo=min(lo,mem());time.sleep(.2)
 row.update({'exit':p.returncode,'elapsedS':time.monotonic()-t,'minimumMemAvailableKiB':lo,'finalMemAvailableKiB':mem(),'status':'PASS_PROCESS_ONLY'if p.returncode==0 else'HOLD_PROCESS'})
 assert all(sha(p)==v for p,v in pins.items());return p.returncode==0
def render(name,material,script):
 return phase(name,['blender','-b','-t','1','--python-exit-code','1','--python',str(script),'--',material,str(S/'tsr-b090xb-near.blend'),str(O/(name+'.png'))])
def result(name,out):
 p=O/(name+'.log');b=p.read_bytes();q=json.loads(b);(O/out).write_bytes(b);return q
ok=False;extra={}
try:
 if mode=='parity':
  ok=render('G32-fresh','G',P/'studio.py')
  if ok:
   ok=phase('parity-compare',[sys.executable,str(D/'compare-g32-vm-parity.py'),str(O/'G32-fresh.png')])
   if (O/'parity-compare.log').exists():
    q=result('parity-compare','parity-result.json');extra['parityResultSHA256']=sha(O/'parity-result.json');ok=ok and q['status']=='PASS_HISTORICAL_G32_EXACT_CONTENT_PARITY'
 else:
  ok=render('A64','A',Q/'studio64.py')
  if ok:ok=render('G64','G',Q/'studio64.py')
  if ok:ok=render('G64repeat','G',Q/'studio64.py')
  if ok:
   ok=phase('compare64',[sys.executable,str(Q/'compare64.py'),str(O/'A64.png'),str(O/'G64.png'),str(O/'G64repeat.png')])
   if (O/'compare64.log').exists():
    q=result('compare64','compare64-receipt.json');extra['compare64ReceiptSHA256']=sha(O/'compare64-receipt.json');ok=ok and q['terminal']=='PASS_HIGH_SAMPLE_SCOPED_METRICS_SOURCE_VISUAL_HOLD'
except Exception as e:ok=False;extra['error']=repr(e)
finally:
 status=('PASS_HISTORICAL_G32_EXACT_CONTENT_PARITY_GATE'if mode=='parity'else'PASS_EXACT_PRIOR_HIGH_SAMPLE_SCOPED_METRICS_VISUAL_HOLD')if ok else'HOLD'
 (O/'receipt.json').write_text(json.dumps({'status':status,'phaseGroup':mode,'rows':rows,'hostMemGateKiB':5000000,'tmpFreeGateKiB':81920,'sourceOpticsMaterialUnchangedAcrossSampleCount':True,'wholeVisual':'HOLD','nativeAdmission':False,'physicalOptics':False,**extra},indent=2)+'\n')
sys.exit(0 if ok else 2)
