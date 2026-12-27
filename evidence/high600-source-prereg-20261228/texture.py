"""Deterministic original procedural print approximating rustic paper, not manufacturer color.
No source photos sampled or used. 2x2 atlas, 512x512 near; 256x256 mid.
"""
import io,hashlib,json
import numpy as np
from PIL import Image
N=256
def val_noise(rng,nx,ny,u,v):
 g=rng.uniform(-1,1,(ny+1,nx+1));xx=np.clip(u,0,1)*nx;yy=np.clip(v,0,1)*ny
 ix=np.minimum(np.floor(xx).astype(int),nx-1);iy=np.minimum(np.floor(yy).astype(int),ny-1);fx=xx-ix;fy=yy-iy
 a=fx*fx*(3-2*fx);b=fy*fy*(3-2*fy)
 return (g[iy,ix]*(1-a)+g[iy,ix+1]*a)*(1-b)+(g[iy+1,ix]*(1-a)+g[iy+1,ix+1]*a)*b
def tile(seed,inner=False,edge=False):
 rng=np.random.default_rng(seed);u,v=np.meshgrid(np.linspace(0,1,N),np.linspace(1,0,N))
 warp=.018*val_noise(rng,3,4,u,v)+.006*val_noise(rng,8,5,u,v);uw=np.clip(u+warp,0,1)
 field=.42*val_noise(rng,11,2,uw,v)+.31*val_noise(rng,27,4,uw,v)+.17*val_noise(rng,64,9,uw,v)+.10*val_noise(rng,110,14,uw,v)
 field=(field-float(field.mean()))/max(float(field.std()),1e-8)
 field=np.clip(field,-2.25,2.25)
 col=np.array([164.,112.,76.]) if not edge else np.array([181.,134.,95.])
 amp=np.array([11.,10.,7.]) if not edge else np.array([7.,6.,5.])
 rgb=col+field[:,:,None]*amp
 if inner:
  px,py=np.meshgrid(np.arange(N),np.arange(N))
  for y in (-210,210):
   for z in [124+96*i for i in range(8)]:
    cx=4+248*(y+300)/600-.5;cy=255-(4+248*z/1012-.5)
    # Cues only, not bores. Authored diameter and absolute height positions unverified.
    rr=((px-cx)**2+(py-cy)**2)/(.72**2);rgb-=np.exp(-rr/2)[:,:,None]*np.array([58.,52.,42.])
 return np.uint8(np.clip(np.round(rgb/2)*2,0,255))
def atlas(lod):
 assert lod in ('near','mid')
 t0=tile(8288240);t1=tile(8288241,inner=True);t2=tile(8288242);t3=tile(8288243,edge=True)
 a=np.vstack((np.hstack((t2,t3)),np.hstack((t0,t1))))
 im=Image.fromarray(a,'RGB')
 if lod=='mid':im=im.resize((256,256),Image.Resampling.LANCZOS)
 b=io.BytesIO();im.save(b,format='PNG',compress_level=9)
 return b.getvalue()
def stats():
 o={}
 for lod in ('near','mid'):
  b=atlas(lod);im=np.asarray(Image.open(io.BytesIO(b)),float);n=im.shape[0]//2
  tiles=[im[n:,:n],im[n:,n:],im[:n,:n],im[:n,n:]]
  metrics=[]
  for t in tiles:
   g=t@np.array([.2126,.7152,.0722]);cross=float(np.mean(abs(np.diff(g,axis=1))));along=float(np.mean(abs(np.diff(g,axis=0))))
   corr=float(np.corrcoef(g[:-16].ravel(),g[16:].ravel())[0,1]);period=max(abs(float(np.corrcoef(g[:,:-lag].ravel(),g[:,lag:].ravel())[0,1]))for lag in (n//4,n//3,n//2))
   metrics.append(dict(crossDN=cross,alongDN=along,anisotropy=cross/max(along,1e-9),lag16LongitudinalCorrelation=corr,absCrossLagQuarterThirdHalfMax=period))
  assert all(x['anisotropy']>=2 and x['lag16LongitudinalCorrelation']>=.45 and x['absCrossLagQuarterThirdHalfMax']<=.55 for x in metrics)
  assert len(b)<480000,(lod,len(b))
  o[lod]=dict(bytes=len(b),sha256=hashlib.sha256(b).hexdigest(),size=[len(im),len(im)],tileMetrics=metrics,source='original sRGB encoded warm rustic laminate, not sampled from manufacturer')
 return o
if __name__=='__main__':print(json.dumps(stats(),indent=2))
