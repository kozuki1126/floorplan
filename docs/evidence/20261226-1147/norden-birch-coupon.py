"""Independent board-space birch design coupon for IKEA 804.238.83.
Provisional material study only. No photo pixels, no Blender, no asset registration.
Input dimensions are a design coupon, not manufacturer component measurements.
Run only when authorized: python birch_board_coupon.py NEW_OUT
"""
from pathlib import Path
import argparse,hashlib,json,math
import numpy as np
from PIL import Image
p=argparse.ArgumentParser();p.add_argument('out',type=Path);a=p.parse_args()
assert not a.out.exists();a.out.mkdir(parents=True)
SEED=80423883;N=256;U=800.;V=630.;BASE=np.array([.60,.48,.34]);ROUGH=.58
rng=np.random.default_rng(SEED)
# Distinct segments observed qualitatively in manufacturer views; fixed size
# choices below are design hypotheses, NOT measured strip/component dimensions.
# U is longitudinal material coordinates (parallel to depth on folded leaf);
# V is cross-grain. Sample width/height not inferred exact panel size.
u=(np.arange(N)+.5)*U/N;v=(np.arange(N)+.5)*V/N;X,Y=np.meshgrid(u,v)
linear=np.zeros((N,N,3),float);segmap=np.full((N,N),-1,np.int16);strips=[]
# 28–62mm strip width, 120–340mm piece length; avoid periodic layout.
# Last clipped remnant is coupon boundary only.
row0=0.;idx=0;sid=0
while row0<V-1e-6:
 row1=min(V,row0+float(rng.integers(28,63)));row={'v0Mm':row0,'v1Mm':row1,'segments':[]}
 # Coupon crosses staggered ends; deterministic negative start prevents a common seam.
 start=-float(rng.integers(0,121))
 while start<U-1e-6:
  end=start+float(rng.integers(120,341))
  if end>0:
   region=(Y>=row0)&(Y<row1)&(X>=max(0,start))&(X<min(U,end))
   # Distinct board element rather than overall scalar change. Same mean
   # is enforced across whole coupon below; no groove or invented knot.
   tone=float(rng.uniform(-.045,.045));warm=float(rng.uniform(-.010,.010));phase=float(rng.uniform(0,2*math.pi));phase2=float(rng.uniform(0,2*math.pi))
   xx=X[region]-start; yy=Y[region]-row0
   # Fine elongated, nonuniform fibres; high-frequency content is subordinate
   # to the observed millimeter-scale board segmentation. No endgrain rings.
   bend=.65*np.sin(xx/38+phase)+.25*np.sin(xx/11+phase2)
   fiber=.005*np.sin(2*math.pi*(yy+bend)/8.6+phase)+.0025*np.sin(2*math.pi*(yy+bend)/4.7+phase2)
   slow=.007*np.sin(xx/83+phase2)
   linear[region]=BASE+(tone+fiber+slow)[:,None]*np.array([1.,.93,.70])+warm*np.array([.7,.1,-.8])
   segmap[region]=sid;row['segments'].append({'id':sid,'u0Mm':max(0,start),'u1Mm':min(U,end),'toneDesign':tone,'warmDesign':warm})
   sid+=1
  start=end
 strips.append(row);idx+=1;row0=row1
assert np.all(segmap>=0) and len(strips)>=10 and sid>=25
# Mean-calibrated FLAT versus topology; no brightness boost, no photo RGB fit.
# Each value remains within displayable range; reject clipping, do not clamp.
linear+=BASE-linear.mean((0,1));assert np.min(linear)>0 and np.max(linear)<1
def encode(x):return np.rint(np.where(x<=.0031308,12.92*x,1.055*x**(1/2.4)-.055)*255).astype(np.uint8)
def decode(x):
 s=x.astype(float)/255;return np.where(s<=.04045,s/12.92,((s+.055)/1.055)**2.4)
rgb=encode(linear);actual=decode(rgb);actualMean=actual.mean((0,1))
# Flat is rounded to nearest same measured mean; tolerance reflects 8-bit
# quantization. Both analytic target and encoded actual are recorded.
flat=encode(np.broadcast_to(actualMean,(N,N,3)));flatMean=decode(flat).mean((0,1))
assert np.max(abs(flatMean-actualMean))<=.005
lw=np.array([.2126,.7152,.0722]);l=actual@lw;center=l-l.mean();rms=lambda x:float(np.sqrt(np.mean(x*x)))
# Mip chain uses linear box average, not a calibrated GPU material inference.
mips=[];m=actual
while True:
 y=m@lw;mips.append({'size':list(m.shape[:2]),'linearLumaCenteredRMS':rms(y-y.mean()),'meanLinearRGB':m.mean((0,1)).tolist()})
 if len(m)==1:break
 h,w,_=m.shape;m=m.reshape(h//2,2,w//2,2,3).mean((1,3))
# Direction control measured away from artificial coupon boundary; no
# strengthening after observation. Low confidence if pattern is periodic.
lag=3;along=rms(l[:,lag:]-l[:,:-lag]);across=rms(l[lag:,:]-l[:-lag,:])
# Adjacent horizontal strips offset at least one internal joint over 10mm.
joints=[[s['u1Mm']for s in r['segments']if s['u1Mm']<U]for r in strips]
assert all(any(abs(x-y)>10 for x,y in zip(js,ks))for js,ks in zip(joints,joints[1:])if js and ks)
# No source-photo crop, no geometry or normal/postprocess; one color map only.
Image.fromarray(rgb).save(a.out/'birch-procedural-coupon.png')
Image.fromarray(flat).save(a.out/'birch-flat-control.png')
np.save(a.out/'segment-ids.npy',segmap,allow_pickle=False)
sha=lambda f:hashlib.sha256(f.read_bytes()).hexdigest()
result={'status':'CPU_DESIGN_COUPON_ONLY','scope':'independently synthesized solid-birch-inspired visual hypothesis, not exact IKEA finish, not equipment or native model','skuReference':'804.238.83','sourceURLs':['https://www.ikea.com/jp/ja/p/norden-gateleg-table-birch-80423883/','https://www.ikea.com/ph/en/p/norden-gateleg-table-birch-80423883/'],'sourcePhotoPixelsUsed':False,'seed':SEED,'sampleMm':[U,V],'sampleIsNotProductComponentDimension':True,'textureSize':[N,N],'axisMeaning':'u longitudinal; v transverse; geometry-specific mapping not yet validated','roughnessUniformUncalibrated':ROUGH,'metalness':0,'normalMap':False,'linearMeanDesign':BASE.tolist(),'actualLinearMeanRGB':actualMean.tolist(),'encodedFlatActualMean':flatMean.tolist(),'meanMismatchMax':float(np.max(abs(flatMean-actualMean))),'mipLevels':mips,'along3pxRMS':along,'across3pxRMS':across,'acrossAlongRatio':across/max(along,1e-12),'strips':strips,'estimatedColorRGBAWithMipBytes':349524,'files':{}}
for file in a.out.iterdir():result['files'][file.name]={'sha256':sha(file),'bytes':file.stat().st_size}
(a.out/'receipt.json').write_text(json.dumps(result,indent=2)+'\n');print(json.dumps({k:result[k] for k in ('status','meanMismatchMax','acrossAlongRatio','mipLevels')}))
