"""Official OIDN 2.5.1 guided HDR actual, only after passive true guide + route gates."""
import pathlib,json,hashlib,subprocess,time,sys,os,numpy as np
from pathlib import Path
root=Path(sys.argv[1]);cap=Path(sys.argv[2]);pin=Path(sys.argv[3]);pr=json.loads(pin.read_text());rounddir=root/'ROUNDTRIP';out=root/'B-beauty-only-oidn.pfm';receipt=root/'oidn-beauty-only-receipt.json';log=root/'oidn-beauty-only.log'
assert not any(p.exists()for p in (out,receipt,log))
H=lambda p:hashlib.sha256(Path(p).read_bytes()).hexdigest()
g=json.loads((rounddir/'roundtrip-exact-gate.json').read_bytes());r=json.loads((rounddir/'roundtrip-receipt.json').read_bytes());rg=json.loads((cap/'guide-range.json').read_bytes())
assert g['terminal']=='PASS_MUGI_B64_BEAUTY_DIRECT_EXR_PFM_ROUTE_EXACT_RGB' and g['roundtripReceiptSHA']==H(rounddir/'roundtrip-receipt.json') and g['rangeReceiptSHA']==H(cap/'guide-range.json') and g['preregSHA']==H(pin) and pr['terminal']=='PREREG_MUGI_B64_BEAUTY_ONLY_NO_OUTPUT_YET' and pr['captureReceiptSHA']==H(cap/'guide-receipt.json') and pr['rawImageSHA']==H(cap/'B64.png')
assert rg['terminal']=='HOLD_MUGI_XFX12_B64_TRUE_GUIDE_RANGE' and rg['guide']['beauty']['pass'] is True and rg['guide']['albedo']['pass'] is False and rg['guide']['albedo']['outOfRangeComponents']==696 and r['rangeReceiptSHA']==H(cap/'guide-range.json') and rg['sourceGLBSHA']=='b3ff51d1d05c8f04f1559daf1c99e697373e34ef67d6ab5007385090fbcf72b6'
assert all(r[k]['independentFFmpegTopDownRGBExact'] is True and H(rounddir/(k+'.pfm'))==r[k]['PFMSHA']for k in ('beauty',))
def pfm(p):
 with p.open('rb')as f:
  assert f.readline().strip()==b'PF' and f.readline().split()==[b'960',b'540'] and float(f.readline())==-1
  raw=f.read()
 assert len(raw)==960*540*3*4
 q=np.frombuffer(raw,dtype='<f4');assert np.isfinite(q).all();return q
for k,lo,hi in [('beauty',0,float('inf'))]:
 q=pfm(rounddir/(k+'.pfm'));assert q.min()>=lo and q.max()<=hi
exe=Path('/tmp/oidn-v2.5.1-isolated/unpacked/oidn-2.5.1.x86_64.linux/bin/oidnDenoise');lib=exe.parent.parent/'lib';pins={exe:'1cb3a28ebc99b90d7548b0b8b16f70c163cb59abe8582458a254aa303338269c',lib/'libOpenImageDenoise.so.2.5.1':'8f8b88740eb4bec96c0d0aa84ad54758b3732ed4529ee77af7892e7df618ef79',lib/'libOpenImageDenoise_core.so.2.5.1':'34282521f0456c67e1005a1b2c29b65845223af354f173c0e7993c545cab033e',lib/'libOpenImageDenoise_device_cpu.so.2.5.1':'9d43cabeaba31afe9d571c449625d76cf35b72398b7138204c41a688fbb50d11'}
assert all(H(p)==h for p,h in pins.items())
cmd=[str(exe),'--device','cpu','--filter','RT','--hdr',str(rounddir/'beauty.pfm'),'--quality','high','--threads','1','--affinity','0','--type','float','--output',str(out)]
assert all(flag not in cmd for flag in ('--clean_aux','--alb','--nrm')) # official false default, true guides still noisy
state={'terminal':'HOLD_MUGI_B64_BEAUTY_ONLY_OIDN','preregSHA':H(pin),'command':cmd,'device':'CPU','cleanAux':False,'quality':'high','filter':'RT','beautyOnly':True,'albedoAndNormalAccessed':False,'type':'float','acquisitionGit':'551c2d9f231e944bd570ab32b549ee476860e3d3','sourceGLBSHA':rg['sourceGLBSHA'],'gateSHA':H(rounddir/'roundtrip-exact-gate.json'),'inputPFM':{k:r[k]['PFMSHA']for k in ('beauty',)}}
t=time.monotonic()
with log.open('xb')as f:proc=subprocess.run(cmd,stdout=f,stderr=subprocess.STDOUT)
state['exit']=proc.returncode;state['wallSeconds']=round(time.monotonic()-t,3);state['logSHA']=H(log)
try:
 assert proc.returncode==0 and out.is_file()
 q=pfm(out);assert q.min()>=0
 assert all(H(rounddir/(k+'.pfm'))==r[k]['PFMSHA']for k in ('beauty',))
 state.update({'terminal':'PASS_OFFICIAL_MUGI_B64_BEAUTY_ONLY_OIDN_FLOAT_OUTPUT_ONLY','outputSHA':H(out),'range':[float(q.min()),float(q.max())]})
finally:receipt.write_text(json.dumps(state,indent=2)+'\n')
print(json.dumps(state,indent=2));sys.exit(0 if state['terminal'].startswith('PASS')else 2)
