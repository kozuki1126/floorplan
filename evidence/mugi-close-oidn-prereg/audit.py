"""Independent top-down EXR/PFM and frozen closeup quality gates; never renders."""
import sys,hashlib,json,subprocess,time
from pathlib import Path
import numpy as np
from PIL import Image
H=lambda p:hashlib.sha256(Path(p).read_bytes()).hexdigest()
RR=Path('/tmp/mugi-HD-RR3-prereg/compare.py');assert H(RR)=='c1f0ac67343edbeb602507d06b113569a86438451dee9477596c91ae98d39917';sys.path.insert(0,str(RR.parent))
from compare import exr,flat,roi,luma,image
OLD=Path('/tmp/mugi-shelf-dressing-close-actual-NEW/B.png');assert H(OLD)=='c9b430ff3e6bb5277ad5e680152396ddb2810f71daffc86752de61a72a59a9f3'
FLAT={'wall':[180,170,230,193],'window':[220,35,310,65],'wood':[130,150,139,180]}
MEAN={'paper':[275,211,292,216],'bread':[201,215,217,223],'window':[220,35,310,65],'wood':[130,150,139,180],'wall':[180,170,230,193]}
EDGE={'leftUprightInner':[140,140,153,192,'x'],'rightUprightInner':[454,135,473,188,'x'],'leftProductSilhouette':[198,194,224,223,'y'],'rightProductSilhouette':[403,211,431,242,'y']}
def metrics(a):
 L=luma(a);e={}
 for k,(*b,axis) in EDGE.items():
  d=np.diff(roi(L,b).mean(axis=0 if axis=='x'else 1));i=int(np.argmax(abs(d)));e[k]={'coordinate':b[0 if axis=='x'else 1]+i,'gradient':float(d[i])}
 return {'flat':{k:flat(roi(L,b))for k,b in FLAT.items()},'mean':{k:{'mean':float(roi(L,b).mean()),'highlights':float((roi(L,b)>250).mean())}for k,b in MEAN.items()},'edge':e,'fullHighlights':float((L>250).mean())}
def readpfm(p):
 with p.open('rb') as f:
  assert f.readline().strip()==b'PF' and f.readline().split()==[b'640',b'360'] and float(f.readline())==-1
  r=f.read()
 assert len(r)==640*360*3*4
 a=np.frombuffer(r,dtype='<f4').reshape(360,640,3);assert np.isfinite(a).all() and a.min()>=0;return a
def save(p,d):p.write_text(json.dumps(d,indent=2)+'\n')
def load(p):return json.loads(p.read_text())
if sys.argv[1]=='--historical':
 print(json.dumps({'terminal':'PREREG_CLOSE_BEAUTY_ONLY_NO_FILTER_YET','historicalSHA':H(OLD),'flatROIs':FLAT,'meanROIs':MEAN,'edgeROIs':EDGE,'historicalMetrics':metrics(image(OLD)),'thresholds':{'madRatioMax':.8,'meanDeltaAbsMaxDN':3,'whiteFractionMax':.01,'edgeRatioMin':.8,'edgeCoordinateDeltaPxMax':1,'sameSign':True}},indent=2));sys.exit()
mode=sys.argv[1];out=Path(sys.argv[2]);cap=out/'CAPTURE';rd=out/'ROUNDTRIP';dd=out/'DISPLAY';p=Path(__file__).parent/'prereg.json';pin=load(p);r=load(cap/'receipt.json')
assert pin['historicalSHA']==H(OLD) and pin['flatROIs']==FLAT and pin['edgeROIs']==EDGE and pin['meanROIs']==MEAN
assert r['terminal']=='MUGI_CLOSE_TRUE_BEAUTY_CAPTURE_PENDING_RGB_GATE' and r['historicalImageSHA']==H(OLD) and r['actualImageSHA']==H(cap/'B.png') and r['beautyEXR']['sha256']==H(cap/'beauty.exr')
assert r['sourceFingerprint']=='334eef9d01141e7f80a90db5386f2df4ecff6656d9126fa4290a80fb486bb7e5' and r['sourceGLBSHA']=='b3ff51d1d05c8f04f1559daf1c99e697373e34ef67d6ab5007385090fbcf72b6' and r['propEvidence']['targetVisibleObjects']==16 and r['propEvidence']['targetFirstHitPixels']==6819
assert np.array_equal(image(cap/'B.png'),image(OLD)), 'HOLD historical decoded RGB mismatch'
if mode=='capture':
 a=exr(cap/'beauty.exr');assert not (out/'capture-gate.json').exists()
 save(out/'capture-gate.json',{'terminal':'PASS_CLOSE_NATIVE_HDR_HISTORICAL_RGB0','captureReceiptSHA':H(cap/'receipt.json'),'topDownFloatRGBSHA':hashlib.sha256(a.astype('<f4').tobytes()).hexdigest(),'min':float(a.min()),'max':float(a.max()),'preregSHA':H(p)})
elif mode=='filter':
 g=load(out/'capture-gate.json');q=load(rd/'receipt.json');assert g['terminal']=='PASS_CLOSE_NATIVE_HDR_HISTORICAL_RGB0' and g['captureReceiptSHA']==H(cap/'receipt.json') and q['captureGateSHA']==H(out/'capture-gate.json')
 assert g['preregSHA']==H(p) and q['PFMSHA']==H(rd/'beauty.pfm')
 assert hashlib.sha256(readpfm(rd/'beauty.pfm')[::-1].copy().tobytes()).hexdigest()==g['topDownFloatRGBSHA']
 assert np.array_equal(image(rd/'A0-direct.png'),image(rd/'A0-PFM.png'))
 delta=np.abs(image(rd/'A0-PFM.png').astype(int)-image(OLD).astype(int));assert delta.max()<=2,'HOLD AgX route drift >2DN'
 exe=Path('/tmp/oidn-v2.5.1-isolated/unpacked/oidn-2.5.1.x86_64.linux/bin/oidnDenoise');lib=exe.parent.parent/'lib'
 pins={exe:'1cb3a28ebc99b90d7548b0b8b16f70c163cb59abe8582458a254aa303338269c',lib/'libOpenImageDenoise.so.2.5.1':'8f8b88740eb4bec96c0d0aa84ad54758b3732ed4529ee77af7892e7df618ef79',lib/'libOpenImageDenoise_core.so.2.5.1':'34282521f0456c67e1005a1b2c29b65845223af354f173c0e7993c545cab033e',lib/'libOpenImageDenoise_device_cpu.so.2.5.1':'9d43cabeaba31afe9d571c449625d76cf35b72398b7138204c41a688fbb50d11'}
 assert all(H(k)==v for k,v in pins.items())
 b=out/'B-filtered.pfm';log=out/'oidn.log';assert not b.exists() and not log.exists()
 cmd=[str(exe),'--device','cpu','--filter','RT','--hdr',str(rd/'beauty.pfm'),'--quality','high','--threads','1','--affinity','0','--type','float','--output',str(b)]
 t=time.monotonic()
 with log.open('xb')as f:rc=subprocess.run(cmd,stdout=f,stderr=subprocess.STDOUT).returncode
 assert rc==0 and q['PFMSHA']==H(rd/'beauty.pfm');z=readpfm(b)
 save(out/'filter-receipt.json',{'terminal':'PASS_CLOSE_OFFICIAL_BEAUTY_ONLY_FLOAT_OUTPUT_ONLY','command':cmd,'inputSHA':q['PFMSHA'],'outputSHA':H(b),'range':[float(z.min()),float(z.max())],'seconds':time.monotonic()-t,'captureGateSHA':H(out/'capture-gate.json'),'routeReceiptSHA':H(rd/'receipt.json'),'historicalRouteMaxDN':int(delta.max()),'historicalRouteChangedPixels':int((delta>0).any(2).sum()),'noGuidesNoClamp':True})
elif mode=='final':
 g=load(out/'filter-receipt.json');d=load(dd/'receipt.json');assert g['terminal']=='PASS_CLOSE_OFFICIAL_BEAUTY_ONLY_FLOAT_OUTPUT_ONLY' and d['filterReceiptSHA']==H(out/'filter-receipt.json') and g['outputSHA']==H(out/'B-filtered.pfm')
 A,B,C=map(image,[rd/'A0-PFM.png',dd/'B-OIDN.png',dd/'A1-raw.png'])
 assert np.array_equal(A,C) and not np.array_equal(A,B)
 a,b=metrics(A),metrics(B);gates={};rows={}
 for k in FLAT:
  x=b['flat'][k]['mad']/a['flat'][k]['mad'];rows[k+'NoiseMADRatio']=x;gates[k+'Noise']=x<=.8
 for k in MEAN:
  x=b['mean'][k]['mean']-a['mean'][k]['mean'];rows[k+'MeanDeltaDN']=x;gates[k+'MeanClip']=abs(x)<=3 and b['mean'][k]['highlights']<.01
 for k in EDGE:
  x,y=a['edge'][k],b['edge'][k];ratio=y['gradient']/x['gradient'];shift=y['coordinate']-x['coordinate'];rows[k]={'ratio':ratio,'shiftPx':shift};gates[k]=ratio>=.8 and abs(shift)<=1
 gates['wholeImageClip']=b['fullHighlights']<.01
 result={'terminal':'PASS_CLOSE_LOCAL_DENOISE_ONLY_VISUAL_REVIEW_REQUIRED'if all(gates.values())else'HOLD_CLOSE_BEAUTY_ONLY_STRICT','gates':gates,'rows':rows,'A0':a,'B':b,'A0A1DecodedRGBExact':True,'noSourceChange':True,'scope':'closeup diagnostic only; product shapes/textures/stock remain unknown; whole shop prior HOLD unchanged'}
 save(out/'comparison.json',result);print(json.dumps(result,indent=2));sys.exit(0 if all(gates.values())else 2)
else:raise ValueError(mode)
