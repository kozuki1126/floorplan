#!/usr/bin/env python3
"""FOS6 linear region independent readback; no render/filter and no prior HOLD waiver."""
from pathlib import Path as P
import sys,json,hashlib,importlib.util
import numpy as np
from PIL import Image
from scipy.ndimage import median_filter
H=lambda p:hashlib.sha256(P(p).read_bytes()).hexdigest()
T=P('/tmp');A=T/'localmart-fos6-still-v1-B';F=T/'fos6-fixed96-v1';N='LOCALMART-central-six-reference.png'
assert H(A/N)=='28bb509d3103163d6f188081b5dfa217b54bbf5bfb0782b78a77d53da3205038'
assert H(A/'receipt.json')=='db8f050b711ab3339c8277e9de8d0ab052fa74e489c15355910159eba507ddbb'
assert H(F/N)=='3bb85a158af81ca7cd6c18e0d0fbc3b32f1f02580c4c313473fe6d2f4e09fcf2'
assert H(F/'receipt.json')=='193e7419ec4dd4c90c3a3741ef40acdc1c6be4ee4c679dab55dc2d4820b3447c'
prior=T/'fos6-adaptive-audit-v1.json';assert H(prior)=='515e8905cd78babfa37d853459d327147b1545a5daa7a168b930e45c35d0f720'
assert json.loads(prior.read_bytes())['terminal']=='HOLD_ADAPTIVE_SAMPLING_STRICT'
decoder=T/'cafe-p0-guide-source-plan/exr32.py';assert H(decoder)=='8f54653e519204a24ef7115f8eac0ab92af944b47b464b1edad14429082b0fd1'
sys.dont_write_bytecode=True
spec=importlib.util.spec_from_file_location('prior_strict_float_exr_reader',decoder);exr=importlib.util.module_from_spec(spec);spec.loader.exec_module(exr)
PROF={'map96':(96,17),'map32':(32,17),'ref17':(256,17),'ref31':(256,31),'ref43':(256,43)}
BOX=[200,0,420,315]
FLAT={'ceiling':[265,6,370,40],'partition':[267,63,378,101],'centerFloor':[248,276,392,315]}
EDGE={'coldTop':[244,104,400,135,'y'],'coldLeft':[215,130,239,190,'x'],'coldMiddle':[262,125,288,183,'x']}
R0=json.loads((A/'receipt.json').read_bytes());WK='b316f86946e09017046c29393dc9caced8f7f6461b582dca45ed21f207cf941e'
LUMA=np.array([.2126,.7152,.0722]);mask=np.zeros((360,640),bool);mask[0:315,200:420]=True
def rgb(p):
 im=Image.open(p);assert im.mode=='RGB'and im.size==(640,360);return np.asarray(im,dtype=np.uint8)
def roi(a,b):return a[b[1]:b[3],b[0]:b[2]]
def capture(mode):
 p=T/('fos6-linear-region-v1-'+mode);r=json.loads((p/'receipt.json').read_bytes());q=r['referenceSampling'];sp,sd=PROF[mode]
 assert r['terminal']=='INDUSTRY_SOURCE_BOUND_DIAGNOSTIC_STILLS_CAPTURED_VISUAL_REVIEW_PENDING' and len(r['frames'])==1 and not r['qualityAdmission'] and not r['rendererAdmission'] and not r['videoAdmission']
 assert all(r[k]==R0[k] for k in ('planSHA','import','cameraProof','lighting','actorScope','sourceGeometryUnchanged'))
 assert q['mode']==mode and q['samples']==sp and q['seed']==sd and not q['adaptive']and not q['denoise']and q['threads']==1 and q['regionXYTopHalfOpen']==BOX and q['fullFrameDimensions']==[640,360] and not q['cropToBorder'] and q['actualBorderNormalizedXY']==[.3125,.125,.65625,1.] and q['viewTransform']=='AgX' and q['look']=='None' and q['exposure']==0 and q['gamma']==1 and q['wrapperSHA']==WK and q['noFilterOrGuides']
 assert r['frames'][0]['sha256']==H(p/N)
 e=r['linearEXR'];assert e['file']=='Combined-linear.exr' and e['sha256']==H(p/e['file']) and e['fileFormat']=='OPEN_EXR' and e['channels']=='RGB' and e['depth']=='32' and e['compression']=='ZIP' and e['colorManagement']=='FOLLOW_SCENE' and e['viewTransform']=='AgX' and e['noFilterOrGuides']
 x=rgb(p/N);b,h=exr.read(p/e['file'],'RGB')
 assert b.shape==(360,640,3) and np.isfinite(b).all() and b.min()>=0 and h['float32'] and h['width']==640 and h['height']==360
 # Fixed border and full original camera pixel map, no cropped/rescaled image or inferred outside data.
 assert np.all(b[~mask]==0) and np.max(b[mask])>0 and np.all(np.isfinite(b[mask]))
 return r,x,b,{'receipt.json':H(p/'receipt.json'),N:H(p/N),e['file']:H(p/e['file'])},h
def one_mapping(mode):
 r,x,b,sha,h=capture(mode);d=A if mode=='map32'else F;old=rgb(d/N)
 dif=np.abs(x.astype(np.int16)-old.astype(np.int16));inside=dif[mask];ok=np.all(inside==0)
 return {'terminal':'FOS6_LINEAR_REGION_SINGLE_MAPPING_PASS_ONLY' if ok else 'HOLD_FOS6_LINEAR_REGION_PIXEL_MAPPING','mode':mode,'sourceReceiptSHA':H(d/'receipt.json'),'mappingRegion':BOX,'regionPixelCount':int(mask.sum()),'sourceGeometryExact':True,'rgbRegionExact':bool(ok),'regionChangedPixels':int(np.any(inside,axis=1).sum()),'regionMaxDN':int(inside.max()),'wholeFrameAdmission':False,'captureSHA':sha,'exrHeader':h,'linearRangeRegion':[float(b[mask].min()),float(b[mask].max())]}
def read_mapping():
 p=T/'fos6-linear-region-v1-mapping-proof.json';m=json.loads(p.read_bytes())
 assert m['terminal']=='FOS6_LINEAR_REGION_BOTH_MAPPING_PASS_ONLY' and m['mappingRegion']==BOX and m['allSourceControlsExact']and m['historicalAdaptiveHoldPreserved']
 for mode in ('map32','map96'):
  assert m[mode]==one_mapping(mode) and m[mode]['rgbRegionExact']
 return m
def met(x,b):
 y=x.astype(np.float64)@LUMA;lin=b.astype(np.float64)
 result={'flat':{},'edges':{}}
 for k,box in FLAT.items():
  v=roi(y,box);z=roi(lin,box)
  result['flat'][k]={'displayMeanDN':float(v.mean()),'displayNoiseMedianDN':float(np.median(abs(v-median_filter(v,size=3,mode='nearest')))),'linearMeanRGB':list(map(float,z.mean(axis=(0,1)))),'linearMeanLuma':float((z@LUMA).mean())}
 for k,(*box,axis) in EDGE.items():
  dd=np.diff(roi(y,box).mean(axis=0 if axis=='x'else 1));i=int(np.argmax(abs(dd)))
  result['edges'][k]={'position':box[0 if axis=='x'else 1]+i,'gradientDN':float(dd[i])}
 return result
def save(path,o):
 with path.open('x')as f:json.dump(o,f,indent=2,allow_nan=False);f.write('\n')
mode=sys.argv[1];assert len(sys.argv)==2
if mode in ('map32','map96'):
 r=one_mapping(mode);out=T/('fos6-linear-region-v1-'+mode+'-proof.json');save(out,r);print(r['terminal']);sys.exit(0 if r['rgbRegionExact']else 2)
if mode=='mapping':
 a,c=[one_mapping(k)for k in ('map32','map96')];ok=a['rgbRegionExact']and c['rgbRegionExact']
 r={'terminal':'FOS6_LINEAR_REGION_BOTH_MAPPING_PASS_ONLY'if ok else 'HOLD_FOS6_LINEAR_REGION_MAPPING','mappingRegion':BOX,'historicalAdaptiveHoldPreserved':True,'allSourceControlsExact':True,'map32':a,'map96':c,'wholeFrameAdmission':False}
 save(T/'fos6-linear-region-v1-mapping-proof.json',r);print(r['terminal']);sys.exit(0 if ok else 2)
assert mode=='final';read_mapping()
metrics={};captureSHA={}
for kind in PROF:
 r,x,b,sha,h=capture(kind);metrics[kind]=met(x,b);captureSHA[kind]=sha
seedGates={};controls=metrics['ref17']
for ref in ('ref31','ref43'):
 for k,z in metrics[ref]['flat'].items():
  c=controls['flat'][k];a=np.array(z['linearMeanRGB']);b=np.array(c['linearMeanRGB'])
  rel=float(np.max(abs(a-b)/np.maximum(abs(b),1e-6)));drift=abs(z['displayMeanDN']-c['displayMeanDN'])
  seedGates[ref+'-'+k]={'linearMaxChannelMeanRelative':rel,'displayMeanAbsDN':drift,'pass':rel<=.05 and drift<=2}
 for k,z in metrics[ref]['edges'].items():
  c=controls['edges'][k];assert c['gradientDN']!=0;ratio=z['gradientDN']/c['gradientDN'];shift=abs(z['position']-c['position'])
  seedGates[ref+'-'+k]={'edgeGradientRatio':ratio,'edgeShiftPx':shift,'pass':.9<=ratio<=1.1 and shift<=1}
# Reference stability and lower noise versus mapped96 are independent screening; no true/whole image admission.
noiseGates={ref+'-'+k:{'ratioVsMapped96':z['displayNoiseMedianDN']/metrics['map96']['flat'][k]['displayNoiseMedianDN'],'pass':z['displayNoiseMedianDN']<=.8*metrics['map96']['flat'][k]['displayNoiseMedianDN']}for ref in ('ref17','ref31','ref43')for k,z in metrics[ref]['flat'].items()}
stable=all(q['pass'] for q in seedGates.values())and all(q['pass']for q in noiseGates.values())
low=[]
for k in FLAT:
 ref=[metrics[a]['flat'][k]for a in ('ref17','ref31','ref43')]
 lin=float(np.mean([z['linearMeanLuma']for z in ref]));disp=float(np.mean([z['displayMeanDN']for z in ref]))
 for a in ('map32','map96'):
  q=metrics[a]['flat'][k];low.append({'roi':k,'arm':a,'linearMeanLumaDeltaVsSeedAverage':q['linearMeanLuma']-lin,'linearMeanLumaRelative':(q['linearMeanLuma']-lin)/max(abs(lin),1e-6),'displayMeanDNDeltaVsSeedAverage':q['displayMeanDN']-disp})
r={'terminal':'FOS6_LOCAL_LINEAR_REFERENCE_STABILITY_PASS_ONLY'if stable else'HOLD_FOS6_LOCAL_LINEAR_REFERENCE_UNSTABLE','scope':'Full original 640x360 camera, fixed 69,300px region only; actual genuine scene-linear HDR and same render PNG; all source controls exact; three seed comparison, reference not ground truth, not whole-image quality, photometry, speed or rendering admission. Prior adaptive 7/10 HOLD retained.', 'mappingProofSHA':H(T/'fos6-linear-region-v1-mapping-proof.json'),'captureSHA':captureSHA,'metrics':metrics,'seedGates':seedGates,'noiseGates':noiseGates,'lowSampleMeanDiagnostics':low,'referenceNotTruth':True,'wholeFrameAdmission':False,'qualityAdmission':False,'priorAdaptiveHoldPreserved':True}
save(T/'fos6-linear-region-v1-final.json',r);print(r['terminal']);sys.exit(0 if stable else 2)
