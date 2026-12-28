#!/usr/bin/env python3
"""Separate exact true HDR East guide filter and independent encoded image audit. No rendering."""
import sys,hashlib,json,subprocess,time,importlib.util
from pathlib import Path
import numpy as np
from PIL import Image
P=Path
H=lambda p:hashlib.sha256(P(p).read_bytes()).hexdigest()
def need(x,m):
 if not x:raise ValueError(m)
def exact(p,h):
 p=P(p);need(H(p)==h,'pin '+str(p));return p.read_bytes()
def save(p,v):
 with p.open('x')as f:json.dump(v,f,indent=2,allow_nan=False);f.write('\n')
mode,caparg,sha,outarg=sys.argv[1:];C=P(caparg);O=P(outarg)
c=json.loads(exact(C/'receipt.json',sha));need(c['terminal']=='EAST_COURT_LINEAR_GUIDES_CAPTURE_PASS_ONLY' and c['A0A1DecodedRgbExact']and c['priorRawExact']and c['privatePrecisionA1Exact']and c['sourceContextControlExact'],'actual capture accepted')
need(c['profile']['context']=='East current B'and c['profile']['referenceSamples']==128 and c['profile']['referenceSeed']==37,'source scope')
frames={x['arm']:x for x in c['frames']}
for q in frames.values():exact(C/q['file'],q['pngSha256'])
def rgb(p):
 a=np.asarray(Image.open(p));need(a.shape==(360,640,3)and a.dtype==np.uint8,'RGB image');return a
def raw_rgb(arm):
 q=frames[arm];a=rgb(C/q['file']);need(hashlib.sha256(a.tobytes()).hexdigest()==q['decodedRgbSha256'],'PNG decoded hash');return a
A0=raw_rgb('A0-raw');A1=raw_rgb('A1-raw');R=raw_rgb('R-raw128')
need(np.array_equal(A0,A1)and hashlib.sha256(A0.tobytes()).hexdigest()=='9b1bc8664b79b2802557a274149cb27038373ca17ce43774983a12a0db500c75','prior B/A0/A1 strict')
def pfm(p):
 with p.open('rb')as f:
  need(f.readline().strip()==b'PF'and f.readline().split()==[b'640',b'360']and float(f.readline())==-1,'PFM header');b=f.read()
 need(len(b)==640*360*3*4,'PFM exact size');a=np.frombuffer(b,dtype='<f4').reshape(360,640,3)
 need(np.isfinite(a).all(),'PFM finite');return a
if mode=='filter':
 need(O.parent==P('/tmp')and O.resolve()==O and not O.exists(),'fresh private output');O.mkdir()
 report={'terminal':'HOLD_EAST_OFFLINE_GUIDED_FILTER','captureReceiptSHA':sha,'rendererAdmission':False,'qualityAdmission':False,'videoAdmission':False,'noSyntheticGuides':True}
 try:
  q=P('/tmp/cafe-p0-guide-source-plan/exr32.py');exact(q,'8f54653e519204a24ef7115f8eac0ab92af944b47b464b1edad14429082b0fd1')
  spec=importlib.util.spec_from_file_location('independent_prior_exr32',q);m=importlib.util.module_from_spec(spec);sys.dont_write_bytecode=True;spec.loader.exec_module(m)
  inp={}
  for b in c['actualLinearBuffers']:
   kind=b['kind'];p=C/b['file'];exact(p,b['sha256']);order='XYZ'if kind=='normal'else'RGB'
   a,h=m.read(p,order);a=np.ascontiguousarray(a,dtype='<f4')
   need(a.shape==(360,640,3) and np.isfinite(a).all() and hashlib.sha256(a.tobytes()).hexdigest()==b['decodedFloatSha256'],'independent EXR exact '+kind)
   need(a.min()>=(-1 if kind=='normal'else 0)and (kind=='beauty' or a.max()<=1),'genuine input range')
   p=O/(kind+'.pfm')
   with p.open('xb')as f:f.write(b'PF\n640 360\n-1.0\n');f.write(a[::-1].tobytes())
   need(np.array_equal(pfm(p)[::-1],a),'PFM exact float orientation')
   inp[kind]=H(p)
  need(set(inp)=={'beauty','albedo','normal'},'three actual buffers')
  exe=P('/tmp/oidn-v2.5.1-isolated/unpacked/oidn-2.5.1.x86_64.linux/bin/oidnDenoise');lib=exe.parent.parent/'lib'
  pins={exe:'1cb3a28ebc99b90d7548b0b8b16f70c163cb59abe8582458a254aa303338269c',lib/'libOpenImageDenoise.so.2.5.1':'8f8b88740eb4bec96c0d0aa84ad54758b3732ed4529ee77af7892e7df618ef79',lib/'libOpenImageDenoise_core.so.2.5.1':'34282521f0456c67e1005a1b2c29b65845223af354f173c0e7993c545cab033e',lib/'libOpenImageDenoise_device_cpu.so.2.5.1':'9d43cabeaba31afe9d571c449625d76cf35b72398b7138204c41a688fbb50d11'}
  for p,h in pins.items():exact(p,h)
  dest=O/'guided.pfm';cmd=[str(exe),'--device','cpu','--filter','RT','--hdr',str(O/'beauty.pfm'),'--alb',str(O/'albedo.pfm'),'--nrm',str(O/'normal.pfm'),'--quality','high','--threads','1','--affinity','0','--type','float','--output',str(dest)]
  t=time.monotonic()
  with (O/'oidn-guided.log').open('xb')as f:rc=subprocess.run(cmd,stdout=f,stderr=subprocess.STDOUT).returncode
  need(rc==0 and all(H(O/(k+'.pfm'))==h for k,h in inp.items()),'official filter exit/input exact')
  z=pfm(dest);need(float(z.min())>=0 and not np.array_equal(z,pfm(O/'beauty.pfm')),'actual guided output differs from raw, unclamped')
  report.update(terminal='EAST_OFFLINE_TRUE_GUIDED_FLOAT_PASS_ONLY',inputSHA=inp,outputSHA=H(dest),range=[float(z.min()),float(z.max())],seconds=time.monotonic()-t,command=cmd,pins={str(k):v for k,v in pins.items()},noClamp=True,cleanAuxFalse=True)
 except Exception as e:report['error']=str(e)
 save(O/'filter-receipt.json',report);print(report['terminal']);sys.exit(0 if report['terminal']=='EAST_OFFLINE_TRUE_GUIDED_FLOAT_PASS_ONLY'else 2)
elif mode=='final':
 f=json.loads((O/'filter-receipt.json').read_bytes());d=json.loads((O/'display-receipt.json').read_bytes())
 need(f['terminal']=='EAST_OFFLINE_TRUE_GUIDED_FLOAT_PASS_ONLY'and f['captureReceiptSHA']==sha and d['terminal']=='EAST_OFFLINE_TRUE_GUIDED_DISPLAY_READY'and d['filterReceiptSHA']==H(O/'filter-receipt.json'),'filter/display lineage')
 for k,h in f['inputSHA'].items():exact(O/(k+'.pfm'),h)
 exact(O/'guided.pfm',f['outputSHA'])
 for k,h in d['imagesSHA'].items():exact(O/k,h)
 A=rgb(O/'A0.png');B=rgb(O/'B-guided.png');A1d=rgb(O/'A1.png')
 need(np.array_equal(A,A1d)and np.array_equal(A,A0)and not np.array_equal(A,B),'AgX bridge raw original RGB exact and B changes')
 A,B,R=(x.astype(np.float64)for x in [A,B,R])
 pre=c['preregisteredROIs'];need(pre['wholeFrameMAERatioMax']==.8 and pre['flatRMSErrorRatioMax']==.75 and pre['flatMeanEncodedChannelDriftMax']==5 and pre['edgeSmoothedEnergyRatioMinMax']==[.75,1.25]and pre['edgeMAERatioMax']==1 and pre['windowPatchMeanErrorRatioMax']==1,'frozen thresholds exact')
 def roi(v,box):
  x0,y0,x1,y1=box;return v[y0:y1,x0:x1]
 def mae(v,r):return float(np.mean(np.abs(v-r)))
 def rms(v,r):return float(np.sqrt(np.mean((v-r)**2)))
 def blur(v):return sum(v[y:y+v.shape[0]-2,x:x+v.shape[1]-2]for x in range(3)for y in range(3))/9
 def edge(v):
  q=blur(v)@np.array([.2126,.7152,.0722]);return float(np.mean(np.abs(np.diff(q,axis=0)))+np.mean(np.abs(np.diff(q,axis=1))))
 whole={'A0MAE':mae(A,R),'BMAE':mae(B,R)};whole['pass']=whole['BMAE']<=.8*whole['A0MAE'];flat={};edges={};windows=[]
 for name,box in pre['flatHalfOpenXY'].items():
  a0,bb,rr=[roi(v,box)for v in [A,B,R]];x=rms(a0,rr);y=rms(bb,rr);drift=float(np.max(np.abs(bb.mean(axis=(0,1))-rr.mean(axis=(0,1)))))
  flat[name]={'A0RMSE':x,'BRMSE':y,'meanChannelDriftVsR':drift,'pass':y<=.75*x and drift<=5}
 for name,box in pre['edgeHalfOpenXY'].items():
  a0,bb,rr=[roi(v,box)for v in [A,B,R]];e=edge(rr);need(e>0,'reference edge signal');ratio=edge(bb)/e
  edges[name]={'referenceEdgeEnergy':e,'BEdgeEnergy':edge(bb),'ratio':ratio,'A0MAE':mae(a0,rr),'BMAE':mae(bb,rr),'pass':.75<=ratio<=1.25 and mae(bb,rr)<=mae(a0,rr)}
 for q in c['fixedPreRenderLowresMasks']:
  if not q['eligible']:continue
  x,y=q['center'];a0,bb,rr=[roi(v,[x-1,y-1,x+2,y+2])for v in [A,B,R]]
  ea=float(np.max(np.abs(a0.mean(axis=(0,1))-rr.mean(axis=(0,1)))));eb=float(np.max(np.abs(bb.mean(axis=(0,1))-rr.mean(axis=(0,1)))))
  windows.append({'center':[x,y],'role':q['contextRole'],'A0MeanError':ea,'BMeanError':eb,'pass':eb<=ea})
 success=whole['pass']and all(v['pass']for v in flat.values())and all(v['pass']for v in edges.values())and all(v['pass']for v in windows)
 result={'terminal':'EAST_OFFLINE_TRUE_GUIDED_NOISE_SCREENING_PASS_VISUAL_REVIEW_PENDING'if success else'HOLD_EAST_OFFLINE_TRUE_GUIDED_NOISE','captureReceiptSHA':sha,'filterReceiptSHA':H(O/'filter-receipt.json'),'displayReceiptSHA':H(O/'display-receipt.json'),'A0A1DecodedRgbExact':True,'priorRawExact':True,'wholeFrameNoiseError':whole,'flatROI':flat,'edgeROI':edges,'windowControls':windows,'qualityAdmission':False,'rendererAdmission':False,'videoAdmission':False,'referenceNotTruth':True}
 save(O/'comparison.json',result);print(result['terminal']);sys.exit(0 if success else 2)
else:raise ValueError(mode)
