"""Original source-authored procedural FOH albedo figure, static source signal proof. No renderer, no atlas outputs."""
import json,math,struct,hashlib,io
from pathlib import Path
import numpy as np
from PIL import Image
H=lambda b:hashlib.sha256(b).hexdigest()
G=Path('/tmp/offline-skia-cafe-p0-v4-serial/offline-diagnostic.glb');R=Path('/tmp/cafe-oak-FOH-ROWPHASE1-prereg/prereg.json');A=Path('/tmp/cafe-oak-FOH-ROWPHASE1-actual')
assert H(G.read_bytes())=='e77fedb4f4006d9e1fbc4d0bef5c45f73d8b9591c65eb5cfd9bb57f6ebc2aa9d' and H(R.read_bytes())=='0579ced70f1d704155ef1133115baf1fab09b6b921a62c5dea020fe9c773c69e' and H((A/'comparison.json').read_bytes())=='6df07ab3ecb52d3b4a723132d890a0bf0309b2c94b220f97ac36abc5f2bd0b2b'
r=json.loads(R.read_text());a=json.loads((A/'comparison.json').read_text());assert a['terminal']=='PASS_ROWPHASE1_LOCAL_ONLY_VISUAL_REVIEW_REQUIRED'and all(a['gates'].values())
with G.open('rb')as f:
 f.read(12);n,_=struct.unpack('<II',f.read(8));j=json.loads(f.read(n));n,_=struct.unpack('<II',f.read(8));raw=f.read(n)
m=j['materials'][0];fac=np.array(m['pbrMetallicRoughness']['baseColorFactor'][:3]);maps={}
def texture(i):
 im=j['images'][j['textures'][i]['source']];b=j['bufferViews'][im['bufferView']];z=raw[b.get('byteOffset',0):b.get('byteOffset',0)+b['byteLength']];return z,np.asarray(Image.open(io.BytesIO(z)).convert('RGB'))
for role,i in [('albedo',1),('metalRough',0),('normal',2)]:
 data,im=texture(i);assert H(data)==r['maps'][role]['pngSHA'];maps[role]=im
def linear(a):return np.where(a<=.04045,a/12.92,((a+.055)/1.055)**2.4)
def srgb(a):return np.where(a<=.0031308,a*12.92,1.055*a**(1/2.4)-.055)
source=linear(maps['albedo']/255.)*fac;L=np.array([.2126,.7152,.0722]);rows={x['logicalGltfRow']:x for x in r['rowPhaseTable']}
def seeds(row,board):
 # independent deterministic board-local phases; no photographs and no real SKU data
 b=hashlib.sha256(f'cafe-fictional-oak-figure-v1:{row}:{board}'.encode()).digest();return np.frombuffer(b,dtype='<u2').astype(float)/65535.
def modulator(xs,ys,row):
 # X across 9m, Y measured from front plan y=11.5 toward kitchen seam.
 # Source ROWPHASE1 exact short joint phase retained; each board has separate longitudinal figure.
 seam=rows[row]['targetSeamPx']/512*1.8
 n=np.floor((xs-seam)/1.8).astype(int);u=(xs-seam)-n*1.8;v=ys-row*.15
 out=np.ones((len(ys),len(xs),3),dtype=float)
 for board in np.unique(n):
  use=n==board;z=seeds(row,int(board));x=u[use][None,:];y=v[:,None]
  # 30–65mm broad growth-ring figure scales are authored visual envelopes, not measured annual-ring pitch.
  # elongated varying phase along .36–.90m, cross-grain warped by a small source-local curvature.
  f1=.045+.020*z[2];f2=.030+.012*z[3];f3=.021+.007*z[4]
  warp=.007*np.sin(2*np.pi*(x/(.55+.35*z[5])+z[6]))+.003*np.sin(2*np.pi*(x/(.36+.22*z[7])+z[8]))
  g=.55*np.sin(2*np.pi*((y+warp)/f1+z[9]))+.30*np.sin(2*np.pi*((y-.6*warp)/f2+z[10]))+.15*np.sin(2*np.pi*((y+.3*warp)/f3+z[11]))
  # Smooth low-frequency material reflectance, not stylized seams, physical pitch or actual scanned grain.
  tone=(z[0]-.5)*.20;warm=(z[1]-.5)*.08
  rgb=(1+tone+.105*g)[...,None]*np.array([1+.45*warm,1-.05*warm,1-.70*warm])
  out[:,use,:]=rgb
 return out
def original(xs,ys,row):
 # exact source mapped U shift, glTF image row orientation (Linear repeat in linearized color).
 U=(xs/1.8+rows[row]['sampleUOffsetTexels']/512)*512-.5;V=ys/1.8*512-.5
 x=np.floor(U).astype(int);y=np.floor(V).astype(int);tx=U-x;ty=V-y
 a=source[y[:,None]%512,x[None,:]%512];b=source[y[:,None]%512,(x+1)[None,:]%512];c=source[(y+1)[:,None]%512,x[None,:]%512];d=source[(y+1)[:,None]%512,(x+1)[None,:]%512]
 return (1-ty[:,None,None])*((1-tx[None,:,None])*a+tx[None,:,None]*b)+ty[:,None,None]*((1-tx[None,:,None])*c+tx[None,:,None]*d)
# Exact commissioning grid 5mm world texels = 1800×1650, row-local bounded memory.
xs=(np.arange(1800)+.5)*.005;ys=(np.arange(1650)+.5)*.005
oldsum=np.zeros(3);newsum=np.zeros(3);N=0
for row in range(55):
 y=ys[row*30:(row+1)*30];old=original(xs,y,row);f=modulator(xs,y,row);oldsum+=old.sum((0,1));newsum+=(old*f).sum((0,1));N+=old.shape[0]*old.shape[1]
gain=oldsum/newsum;assert N==2970000
sums=np.zeros(3);oldL=[];newL=[];mods=[];minM=9.;maxM=-9.;minC=9.;maxC=-9.;diffx=[];diffy=[];boardMeans=[]
for row in range(55):
 y=ys[row*30:(row+1)*30];old=original(xs,y,row);f=modulator(xs,y,row)*gain;new=old*f;sums+=new.sum((0,1));minM=min(minM,float(f.min()));maxM=max(maxM,float(f.max()));minC=min(minC,float(new.min()));maxC=max(maxC,float(new.max()))
 ol=old@L;nl=new@L;oldL.append(ol[::3,::3].ravel());newL.append(nl[::3,::3].ravel());z=f@L;mods.append(z[::3,::3].ravel())
 # directional figure texture comparisons only within board interiors; exclude source short joints.
 seam=rows[row]['targetSeamPx']/512*1.8;n=np.floor((xs-seam)/1.8).astype(int)
 for board in np.unique(n):
  ix=np.flatnonzero(n==board)
  if len(ix)<12:continue
  q=z[2:-2,ix[3:-3]]
  diffx.append(float(abs(np.diff(q,axis=1)).mean()));diffy.append(float(abs(np.diff(q,axis=0)).mean()));boardMeans.append(float(q.mean()))
OL=np.concatenate(oldL);NL=np.concatenate(newL);M=np.concatenate(mods);mean0=oldsum/N;mean1=sums/N
cv0=float(OL.std()/OL.mean());cv1=float(NL.std()/NL.mean());anis=float(np.mean(diffy)/np.mean(diffx));assert np.max(abs(mean1/mean0-1))<1e-10
assert .70<=minM<=1 and 1<=maxM<=1.30 and minC>0 and maxC<.8
# Conservative signal commissioning gates fixed before any native renderer.
gates={'sameOverallLinearReflectance':bool(np.max(abs(mean1/mean0-1))<1e-10),'boundedNoClipOrArbitraryDarkening':bool(minM>=.70 and maxM<=1.30 and minC>0 and maxC<.8),'visibleBroadLumaVariation':bool(cv1>=cv0*1.25 and .08<=cv1<=.20),'longitudinalFigureAnisotropy':bool(anis>=2.5),'boardToneVariation':bool(np.std(boardMeans)>.035)}
# Exact actual stationary camera projection calculus for physical frequency choice, independently prior source mask.
receipt=json.loads((A/'receipt.json').read_text());pose=receipt['all48BlenderBvhBeforeRender'][0];q=pose['cameraQuatWXYZ'];pos=np.array(pose['cameraLocation']);w,x,y,z=q;rot=np.array([[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]]);f=rot@np.array([0,0,-1]);u=rot@np.array([0,1,0]);right=np.cross(f,u);xx,yy=np.meshgrid(np.arange(640),np.arange(360));d=f+((2*(xx+.5)/640-1)*.75)[...,None]*right+((1-2*(yy+.5)/360)*.421875)[...,None]*u;P=pos+d*(-pos[2]/d[:,:,2])[...,None]
mask=np.frombuffer((A/'source-mask.bin').read_bytes(),'u1').reshape(360,640);t=(mask&1)>0;assert H((A/'source-mask.bin').read_bytes())=='13856210146c29c1a1fa960e6c716997cd09f930ca7c6f8c9ed9ba3bfce8dc9a' and t.sum()==60214
dx=np.linalg.norm(np.diff(P,axis=1),axis=2);dy=np.linalg.norm(np.diff(P,axis=0),axis=2)
# Target projection masks are from deterministic world field only, not rendered candidate pixels.
vals=np.zeros((360,640));rp=np.floor((5.75+P[:,:,1])/.15).astype(int)
for row in range(55):
 sy,sx=np.where(t&(rp==row));assert len(sy)>=0
 if not len(sy):continue
 # arbitrary individual world ray points paired, evaluate same function per board; no texture/image feedback
 xw=P[sy,sx,0]+4.5;yw=P[sy,sx,1]+5.75;seam=rows[row]['targetSeamPx']/512*1.8;n=np.floor((xw-seam)/1.8).astype(int);ux=xw-seam-n*1.8;vy=yw-row*.15
 for board in np.unique(n):
  sel=n==board;z=seeds(row,int(board));x=ux[sel];y=vy[sel];f1=.045+.020*z[2];f2=.030+.012*z[3];f3=.021+.007*z[4]
  warp=.007*np.sin(2*np.pi*(x/(.55+.35*z[5])+z[6]))+.003*np.sin(2*np.pi*(x/(.36+.22*z[7])+z[8]));g=.55*np.sin(2*np.pi*((y+warp)/f1+z[9]))+.30*np.sin(2*np.pi*((y-.6*warp)/f2+z[10]))+.15*np.sin(2*np.pi*((y+.3*warp)/f3+z[11]));tone=(z[0]-.5)*.20;warm=(z[1]-.5)*.08;rgb=(1+tone+.105*g)[:,None]*np.array([1+.45*warm,1-.05*warm,1-.70*warm])*gain;vals[sy[sel],sx[sel]]=rgb@L
# Exact future atlas sampling contract: linear Non-Color float atlas 1800×1650 at 5mm,
# EXTEND edges; per-world-point interpolation of four fixed texel centers.
def pointfield(xw,yw):
 rr=np.floor(yw/.15).astype(int);rgb=np.empty((len(xw),3));gs=np.empty(len(xw));ids=np.empty((len(xw),2),int);uu=np.empty(len(xw));vv=np.empty(len(xw))
 for row in np.unique(rr):
  ix=np.flatnonzero(rr==row);seam=rows[int(row)]['targetSeamPx']/512*1.8;n=np.floor((xw[ix]-seam)/1.8).astype(int);ux=xw[ix]-seam-n*1.8;vy=yw[ix]-row*.15
  for board in np.unique(n):
   k=n==board;z=seeds(int(row),int(board));x=ux[k];y=vy[k];f1=.045+.020*z[2];f2=.030+.012*z[3];f3=.021+.007*z[4]
   warp=.007*np.sin(2*np.pi*(x/(.55+.35*z[5])+z[6]))+.003*np.sin(2*np.pi*(x/(.36+.22*z[7])+z[8]))
   g=.55*np.sin(2*np.pi*((y+warp)/f1+z[9]))+.30*np.sin(2*np.pi*((y-.6*warp)/f2+z[10]))+.15*np.sin(2*np.pi*((y+.3*warp)/f3+z[11]));tone=(z[0]-.5)*.20;warm=(z[1]-.5)*.08
   rgb[ix[k]]=(1+tone+.105*g)[:,None]*np.array([1+.45*warm,1-.05*warm,1-.70*warm])*gain;gs[ix[k]]=g;ids[ix[k],0]=row;ids[ix[k],1]=board;uu[ix[k]]=x;vv[ix[k]]=y
 return rgb,gs,ids,uu,vv
sy,sx=np.where(t);xw=P[sy,sx,0]+4.5;yw=P[sy,sx,1]+5.75
fx=xw/.005-.5;fy=yw/.005-.5;ix=np.floor(fx).astype(int);iy=np.floor(fy).astype(int);tx=fx-ix;ty=fy-iy
def at(dx,dy):return pointfield((np.clip(ix+dx,0,1799)+.5)*.005,(np.clip(iy+dy,0,1649)+.5)*.005)[0]
bil=(1-ty[:,None])*((1-tx[:,None])*at(0,0)+tx[:,None]*at(1,0))+ty[:,None]*((1-tx[:,None])*at(0,1)+tx[:,None]*at(1,1))
analytic,gr,ids,uu,vv=pointfield(np.clip(xw,.000001,8.999999),np.clip(yw,.000001,8.249999))
vals[:]=0;vals[sy,sx]=bil@L
# Source-only within-board figure signal groups, excluding original/new physical seams and row borders.
interior=(uu>=.020)&(uu<=1.780)&(vv>=.010)&(vv<=.140);groups=[]
for row,board in np.unique(ids,axis=0):
 k=(ids[:,0]==row)&(ids[:,1]==board)&interior
 hi=k&(gr>=.45);lo=k&(gr<=-.45)
 if hi.sum()>=40 and lo.sum()>=40:
  h=np.zeros((360,640),dtype='u1');l=h.copy();h[sy[hi],sx[hi]]=1;l[sy[lo],sx[lo]]=1
  groups.append({'row':int(row),'board':int(board),'highPixels':int(hi.sum()),'lowPixels':int(lo.sum()),'highMaskSHA':H(h.tobytes()),'lowMaskSHA':H(l.tobytes())})
gates['withinBoardProjectedFigureSupport']=len(groups)>=8
bright=t&(vals>=1.06);dark=t&(vals<=.94);gates['projectedContextSignalSupport']=bool(bright.sum()>=1000 and dark.sum()>=1000)
out={'terminal':'PASS_STATIC_OAK_FIGURE1_SOURCE_SIGNAL_ONLY'if all(gates.values())else'HOLD_STATIC_OAK_FIGURE1_SOURCE_SIGNAL','sourceGLBSHA':H(G.read_bytes()),'rowphasePreregSHA':H(R.read_bytes()),'rowphaseActualComparisonSHA':H((A/'comparison.json').read_bytes()),'priorRawBPNG':H((A/'B.png').read_bytes()),'priorRawBEXR':H((A/'B.exr').read_bytes()),'priorRowphaseReceiptSHA':H((A/'rowphase-receipt.json').read_bytes()),'priorSourceMaskSHA':H((A/'source-mask.bin').read_bytes()),'sourceAlbedoMapSHA':r['maps']['albedo']['pngSHA'],'sourceMRNormalUnchanged':[r['maps'][k]['pngSHA']for k in ('metalRough','normal')],'actualAuthoredTile':{'worldM':1.8,'boardWidthM':.15,'sourceRoughnessPercentiles':np.percentile(maps['metalRough'][:,:,1]/255.,[0,5,50,95,100]).tolist(),'normalScale':m['normalTexture']['scale']},'commissioningGrid':{'worldStepM':.005,'width':1800,'height':1650,'targetRows':55,'pixels':N,'sourceMeanRGBLinear':mean0.tolist(),'candidateMeanRGBLinear':mean1.tolist(),'normalizationGainRGB':gain.tolist(),'sourceMeanSrgbEquivalent255':(srgb(mean0)*255).tolist(),'sourceLumaCV':cv0,'candidateLumaCV':cv1,'candidateVsSourceCV':cv1/cv0,'sourceLumaPercentiles':np.percentile(OL,[5,50,95]).tolist(),'candidateLumaPercentiles':np.percentile(NL,[5,50,95]).tolist(),'multiplierRange':[minM,maxM],'effectiveLinearRange':[minC,maxC],'directionalCrossAlongRatio':anis,'boardToneStd':float(np.std(boardMeans))},'contextPixelFootprintMMP05P50P95':{'horizontal':np.percentile(dx[t[:,:-1]&t[:,1:]]*1000,[5,50,95]).tolist(),'vertical':np.percentile(dy[t[:-1,:]&t[1:,:]]*1000,[5,50,95]).tolist()},'contextSourceProjectedBands':{'brightMinMultiplier':1.06,'darkMaxMultiplier':.94,'brightPixels':int(bright.sum()),'darkPixels':int(dark.sum()),'brightMaskSHA':H(bright.astype('u1').tobytes()),'darkMaskSHA':H(dark.astype('u1').tobytes()),'sampling':'exact planned 5mm atlas bilinear EXTEND at source native ray plane points','withinBoardGroups':groups,'withinBoardGroupsCount':len(groups)},'gates':gates,'scope':'source-authored albedo factor only; no actual native render or copied manufacturer textures, no calibrated reflectance claim. Mean reflectance preserved over authored FOH region, raw MR/normal and stagger source stay exact. Broad grain authored illustrative bands not measured real oak ring dimensions.'}
print(json.dumps(out,indent=2))
