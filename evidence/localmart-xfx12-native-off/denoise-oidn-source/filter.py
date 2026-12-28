"""True source EXR range and official CPU OIDN 2.5.1 guided filter; no Blender, no clamp, no substitution."""
import sys,hashlib,json,subprocess,importlib.util,time
import numpy as np
from pathlib import Path
P=Path
H=lambda p:hashlib.sha256(P(p).read_bytes()).hexdigest()
def need(x,m):
 if not x:raise ValueError(m)
def exact(p,h):
 need(H(p)==h,'exact pin '+str(p));return P(p).read_bytes()
def save(p,v):
 with p.open('x')as f:json.dump(v,f,indent=2,allow_nan=False);f.write('\n')
C=P(sys.argv[1]);sha=sys.argv[2];O=P(sys.argv[3]);need(O.parent==P('/tmp')and not O.exists(),'fresh private filter output')
c=json.loads(exact(C/'receipt.json',sha));need(c['terminal']=='LOCALMART_XFX12_TRUE_LINEAR_GUIDES_CAPTURE_ONLY_RANGE_PENDING' and c['import']['sourceFingerprint']=='5b7c871fb788d7977e2f216d32c168aabb9821dbc50b902e73b781f562023d92','true exact source capture')
need(len(c['sourceActorSignature'])==12 and c['captureColorConfig']['viewTransform']=='AgX'and c['captureColorConfig']['exposure']==0,'source actors/AgX exact');need(c['frames'][0]['decodedRGBSHA']=='3b533057e062f5739949c6a7b984dbe6defb0fb9179db4636ff30e99242defd9','historical A0 decoded gate');exact(C/c['frames'][0]['file'],c['frames'][0]['sha256'])
O.mkdir();r={'terminal':'HOLD_LOCALMART_XFX12_OFFICIAL_GUIDED','captureReceiptSHA':sha,'qualityAdmission':False,'rendererAdmission':False,'videoAdmission':False,'noClamp':True,'range':[]}
def pfm(p):
 with p.open('rb')as f:
  need(f.readline().strip()==b'PF'and f.readline().split()==[b'640',b'360']and float(f.readline())==-1,'PFM header');b=f.read()
 need(len(b)==640*360*3*4,'PFM size');a=np.frombuffer(b,dtype='<f4').reshape(360,640,3);need(np.isfinite(a).all(),'finite PFM');return a
try:
 parser=P('/tmp/cafe-p0-guide-source-plan/exr32.py');exact(parser,'8f54653e519204a24ef7115f8eac0ab92af944b47b464b1edad14429082b0fd1')
 spec=importlib.util.spec_from_file_location('prior_exact_exr32',parser);m=importlib.util.module_from_spec(spec);sys.dont_write_bytecode=True;spec.loader.exec_module(m)
 allv={}
 for row in c['actualLinearBuffers']:
  k=row['kind'];p=C/row['file'];exact(p,row['sha256']);v,_=m.read(p,'XYZ'if k=='normal'else'RGB');v=np.ascontiguousarray(v,dtype='<f4');need(v.shape==(360,640,3)and np.isfinite(v).all(),'true full float guide')
  lo=-1 if k=='normal'else 0;hi=None if k=='beauty'else 1;bad=(v<lo)if hi is None else ((v<lo)|(v>hi));r['range'].append({'role':k,'min':float(v.min()),'max':float(v.max()),'invalidComponents':int(bad.sum()),'floatSHA':hashlib.sha256(v.tobytes()).hexdigest(),'valid':not bool(bad.any())});allv[k]=v
 need(set(allv)=={'beauty','albedo','normal'}and all(z['valid']for z in r['range']),'actual valid OIDN HDR/Albedo/Normal range; no clamp or guide manufacture')
 inp={}
 for k,v in allv.items():
  p=O/(k+'.pfm')
  with p.open('xb')as f:f.write(b'PF\n640 360\n-1.0\n');f.write(v[::-1].tobytes())
  need(np.array_equal(pfm(p)[::-1],v),'exact float PFM orientation');inp[k]=H(p)
 exe=P('/tmp/oidn-v2.5.1-isolated/unpacked/oidn-2.5.1.x86_64.linux/bin/oidnDenoise');lib=exe.parent.parent/'lib'
 pins={exe:'1cb3a28ebc99b90d7548b0b8b16f70c163cb59abe8582458a254aa303338269c',lib/'libOpenImageDenoise.so.2.5.1':'8f8b88740eb4bec96c0d0aa84ad54758b3732ed4529ee77af7892e7df618ef79',lib/'libOpenImageDenoise_core.so.2.5.1':'34282521f0456c67e1005a1b2c29b65845223af354f173c0e7993c545cab033e',lib/'libOpenImageDenoise_device_cpu.so.2.5.1':'9d43cabeaba31afe9d571c449625d76cf35b72398b7138204c41a688fbb50d11'}
 for p,h in pins.items():exact(p,h)
 dest=O/'guided.pfm';cmd=[str(exe),'--device','cpu','--filter','RT','--hdr',str(O/'beauty.pfm'),'--alb',str(O/'albedo.pfm'),'--nrm',str(O/'normal.pfm'),'--quality','high','--threads','1','--affinity','0','--type','float','--output',str(dest)]
 t=time.monotonic()
 with (O/'oidn-guided.log').open('xb')as f:rc=subprocess.run(cmd,stdout=f,stderr=subprocess.STDOUT).returncode
 need(rc==0 and all(H(O/(k+'.pfm'))==h for k,h in inp.items()),'official filter plus immutable inputs')
 z=pfm(dest);need(float(z.min())>=0 and not np.array_equal(z,pfm(O/'beauty.pfm')),'actual changed valid HDR')
 r.update(terminal='LOCALMART_XFX12_TRUE_OFFICIAL_GUIDED_FLOAT_ONLY',inputSHA=inp,outputSHA=H(dest),seconds=time.monotonic()-t,command=cmd,pins={str(k):v for k,v in pins.items()},cleanAuxFalse=True)
except Exception as e:r['error']=str(e)
save(O/'filter-receipt.json',r);print(r['terminal']);sys.exit(0 if r['terminal']=='LOCALMART_XFX12_TRUE_OFFICIAL_GUIDED_FLOAT_ONLY'else 2)
