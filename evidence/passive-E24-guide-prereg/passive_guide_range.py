"""Independent true EXR float audit and old-active vs passive raw image measurement. Never clamps."""
from pathlib import Path
import hashlib,json,sys,subprocess,numpy as np
from PIL import Image
H=lambda p:hashlib.sha256(Path(p).read_bytes()).hexdigest()
CAP=Path(sys.argv[1]);OUT=Path(sys.argv[2]);assert not OUT.exists()
r=json.loads((CAP/'guide-receipt.json').read_bytes())
assert r['terminal']=='PASS_PASSIVE_TRUE_GUIDE_CAPTURE_TECHNICAL_RANGE_PENDING' and r['sourceGLBSHA']=='1593ccd952fce728b85a55b1a26e87dd313da276b97ef4587b5687a7375e6ffc' and r['publicTerminalSHA']=='c3f404fbe3f5bd8b66f17adee5e8d8e6880f2942277e35f39b95f03ff0ba88ff'
assert r['legacyNormalizedFingerprint']==r['passiveNormalizedFingerprint'] and r['sourceSupplementaryInitial']==r['sourceSupplementaryFinal'] and r['passiveNativeEmission']['effectiveRGB']==[0,0,0]
assert r['actualImageSHA']==H(CAP/'frame-000001.png')
ff=Path('/usr/bin/ffmpeg');assert H(ff)=='51ed6e2755d9e0a99607670e0783784be02bde417c933e7fc41ec5693b450983'
W,Ht=960,540
flat={'ceiling':[330,40,430,100],'greenWall':[100,180,220,290],'floor':[400,420,540,500]}
old=Path('/tmp/cafe-E-checkout-actual-W900/studio/frame-000001.png')
assert H(old)=='57c9b3a1d0716ac60a14e6bdbb112a2d0e1b34364586897679a15455bc035d13'
def image(p):
 a=np.asarray(Image.open(p).convert('RGB'));assert a.shape==(Ht,W,3);return a
a=image(old);b=image(CAP/'frame-000001.png');delta=b.astype(np.int16)-a.astype(np.int16);l=lambda x:x.astype(np.float64)@np.array([.2126,.7152,.0722])
def raw(p):
 v=subprocess.run([str(ff),'-v','error','-threads','1','-i',str(p),'-frames:v','1','-f','rawvideo','-pix_fmt','gbrpf32le','-'],stdout=subprocess.PIPE,stderr=subprocess.PIPE,check=True)
 assert len(v.stdout)==W*Ht*3*4 and not v.stderr
 return np.frombuffer(v.stdout,dtype='<f4').reshape(3,Ht,W)[[2,0,1]].transpose(1,2,0).copy()
result={'status':'HOLD_TRUE_GUIDE_RANGE','captureReceiptSHA':H(CAP/'guide-receipt.json'),'sourceGLBSHA':r['sourceGLBSHA'],'activeHistoricalImageSHA':H(old),'passiveRawImageSHA':H(CAP/'frame-000001.png'),'physicalImageDifference':{'changedPixels':int(np.any(delta!=0,axis=2).sum()),'maxAbsChannelDN':int(abs(delta).max()),'meanAbsChannelDN':float(abs(delta).mean()),'signedMeanChannelDN':float(delta.mean()),'ROI':{k:{'legacyMeanLuma':float(l(a)[y0:y1,x0:x1].mean()),'passiveMeanLuma':float(l(b)[y0:y1,x0:x1].mean())}for k,(x0,y0,x1,y1)in flat.items()}},'guide':{},'noClamping':True,'visualQuality':'unscored; raw physically changed ceiling, not denoised'}
for kind,lo,hi in [('beauty',0,float('inf')),('albedo',0,1),('normal',-1,1)]:
 rec=r['guideEXR'][kind];p=CAP/rec['file'];assert H(p)==rec['sha256'] and p.stat().st_size==rec['bytes']
 q=raw(p);finite=bool(np.isfinite(q).all());outside=(q<lo)|(q>hi)|~np.isfinite(q)
 info={'EXRSHA':H(p),'topDownRGBSHA':hashlib.sha256(q.astype('<f4',copy=False).tobytes()).hexdigest(),'finite':finite,'min':float(q.min())if finite else None,'max':float(q.max())if finite else None,'std':float(q.std())if finite else None,'outOfRangeComponents':int(outside.sum()),'outOfRangePixels':int(np.any(outside,axis=2).sum())}
 info['pass']=finite and not outside.any() and (kind=='beauty'or info['std']>.01)
 info['ceilingROI']={'min':float(q[40:100,330:430].min())if finite else None,'max':float(q[40:100,330:430].max())if finite else None,'outOfRangeComponents':int(outside[40:100,330:430].sum())}
 result['guide'][kind]=info
if all(x['pass']for x in result['guide'].values()):result['status']='PASS_PASSIVE_TRUE_GUIDE_RANGE_ONLY'
OUT.write_text(json.dumps(result,indent=2,allow_nan=False)+'\n');print(json.dumps(result,indent=2,allow_nan=False));sys.exit(0 if result['status'].startswith('PASS')else 2)
