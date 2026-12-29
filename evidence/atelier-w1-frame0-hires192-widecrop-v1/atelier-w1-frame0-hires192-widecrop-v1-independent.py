"""Independent true spatial resolution crop, no denoise; source detail and cost separate."""
from pathlib import Path as P
import hashlib,json,numpy as np,importlib.util
from PIL import Image
H=lambda b:hashlib.sha256(b).hexdigest()
O=P('/tmp/atelier-w1-frame0-hires192-widecrop-v1-actual');REF=P('/tmp/atelier-w1-frame0-linear192-v2-actual')
def exact(p,h):b=p.read_bytes();assert H(b)==h;return b
def module(p,h,n):
 exact(p,h);sp=importlib.util.spec_from_file_location(n,p);m=importlib.util.module_from_spec(sp);sp.loader.exec_module(m);return m
out=O/'independent.json';assert not out.exists()
r=json.loads((O/'receipt.json').read_bytes());assert r['terminal']=='CAPTURED_W1_FRAME0_HIRES192_WIDECROP_ABA_PENDING_INDEPENDENT'and r['sourceTriangleCount']==71516 and r['sampleSequence']==[192,192,192] and r['resolutionSequence']==[[320,180],[1280,720],[320,180]]and r['cropXYXY']==[1080,360,1280,630]and r['cropOutput']==[200,270]and not r['nativeMutation']and r['noDenoise']and r['noAdaptive']
assert [x['arm']for x in r['frames']]==['A0','B-hires','A1']and [x['highResolutionCrop']for x in r['frames']]==[False,True,False]and len({x['stateDigest']for x in r['frames']})==1
a0,b0,a1=r['frames'];assert a0['armStateDigest']==a1['armStateDigest']!=b0['armStateDigest'] and all(x['sourceImagesExact']and x['sourceFingerprintUnchanged']and x['exrSameRenderResult']for x in r['frames'])
s=module(P('/tmp/atelier-c2-frame3-linear192-v1-exr.py'),'95fac9fbd162e91bea24c21be80241b7d84502afa7fabe91a9b91db9b9e04f4f','low');t=module(P('/tmp/atelier-w1-frame0-hires192-widecrop-v1-exr.py'),'9623b6255f3f962f2a12f8400b1aefa54cdb78a7785b3e1d149555599ab7040f','high')
def png(p,size):
 with Image.open(p)as im:assert im.mode=='RGB'and im.size==size;return np.asarray(im)
L={};F={};raw={}
for x in r['frames']:
 arm=x['arm'];p=O/x['file'];b=exact(p,x['sha256']);assert len(b)==x['bytes'];L[arm]=png(p,(200,270)if arm=='B-hires'else(320,180))
 b=exact(O/x['exrFile'],x['exrSHA']);assert len(b)==x['exrBytes'];F[arm],h=(t if arm=='B-hires'else s).decode(b);assert F[arm].shape==L[arm].shape and np.isfinite(F[arm]).all()and F[arm].min()>=0
 raw[arm]={'PNG':x['sha256'],'EXR':x['exrSHA'],'decodedPNG':H(L[arm].tobytes()),'decodedFloat':H(F[arm].tobytes()),'exrHeader':h}
hp='05926710f5e748d091e9cd2b63cb77fdb092c4af011541bbb76b9e07af328739';he='80d3fea4808cc1cf26198b7e67bf614f34ef6fd2b2aa529722b297da5d920714';exact(REF/'B192.png',hp);hf,_=s.decode(exact(REF/'B192.exr',he))
g={'A0A1Historical192DecodedExact':L['A0'].tobytes()==L['A1'].tobytes()==png(REF/'B192.png',(320,180)).tobytes(),'A0A1Historical192FloatBitExact':F['A0'].tobytes()==F['A1'].tobytes()==hf.tobytes()}
z=np.load(O/'successor-owners.npz',allow_pickle=False);assert H((O/'successor-owners.npz').read_bytes())=='12aea56c927905b94eab4315db5980228f9d675a1a4df80ed42fd04cde1632f1';m=z['wideOwner'][0];roles=z['roles'].tolist();assert H(m.tobytes())==a0['ownerDigest'];h=r['hiresOwner'];hm=np.load(O/'hires-crop-owner.npy',allow_pickle=False);assert hm.shape==(270,200) and H(hm.tobytes())==h['rawDigest'] and H((O/'hires-crop-owner.npy').read_bytes())==h['sha256']and not np.any(hm==0)and h['sameFrustum']
OLD=P('/tmp/atelier-w1-frame0-hires192-crop-v1-actual')
assert json.loads(exact(OLD/'independent.json','24d408fbdcffafae860b633b4af03ef5c5924765ec338840eef0c36c6d3f9b29'))['terminal']=='HOLD_W1_FRAME0_HIRES192_CROP_LOCAL_DETAIL'
oldmask=np.load(OLD/'hires-crop-owner.npy',allow_pickle=False);exact(OLD/'hires-crop-owner.npy','767623da348d19366c3bd93704aa0ecad5dd5c1185b07e58140066401afaa17e')
g['priorHOLDSourceCropMaskSubsetExact']=oldmask.shape==(270,160)and np.array_equal(oldmask,hm[:,:160])
coverage={}
for i,k in enumerate(roles,1):
 if not k.startswith('CG_ONLY_ATELIER_RIGHT2_'):continue
 low=int(np.sum(m==i));hi=int(np.sum(hm==i));assert {'lowFull320':low,'highCrop1280':hi}==h['sourceSubjectCounts'][k]
 assert int(np.sum(m[90:158,270:310]==i))==low # entire low-res rich garment role region is in fixed crop footprint
 coverage[k]={'low320Pixels':low,'high1280CropPixels':hi,'normalizedAreaRatio':hi/(16*low)if low else None}
 if k.endswith('_cloth'):g[k+'NormalizedArea85to115']=low>0 and .85<=hi/(16*low)<=1.15
 elif low>0:g[k+'VisibleSupportAtLeast4xPixelCount']=hi>=4*low
# Native high-res output remains intact. 4x4 means below are analytical radiance correspondence only.
lowY=np.array(L['A0'],float)@np.array([.2126,.7152,.0722]);highY=np.array(L['B-hires'],float)@np.array([.2126,.7152,.0722]);lowF=F['A0'].astype(float)@np.array([.2126,.7152,.0722]);highF=F['B-hires'].astype(float)@np.array([.2126,.7152,.0722])
def avg4(v):return v[:268].reshape(67,4,50,4).mean((1,3))
hy=avg4(highY);hf2=avg4(highF);roi={}
for name,(x0,y0,x1,y1),role in [('rightCoat',(294,104,299,114),'CG_ONLY_ATELIER_RIGHT2_COAT_cloth'),('rightJacket',(282,104,288,112),'CG_ONLY_ATELIER_RIGHT2_JACKET_cloth'),('eastWall',(304,98,308,104),'wall-atelier-facility-east-reference'),('floor',(283,138,293,144),'Shell_Floor')]:
 code=roles.index(role)+1;needLow=np.all(m[y0:y1,x0:x1]==code);cx0,cx1=x0-270,x1-270;cy0,cy1=y0-90,y1-90
 g[name+'BothPureOwner']=bool(needLow and np.all(hm[cy0*4:cy1*4,cx0*4:cx1*4]==code))
 a,b=lowY[y0:y1,x0:x1],hy[cy0:cy1,cx0:cx1];f,ff=lowF[y0:y1,x0:x1],hf2[cy0:cy1,cx0:cx1]
 dn=float(b.mean()-a.mean());lm=float(abs(ff.mean()-f.mean())/max(abs(f.mean()),1e-30));med=float(abs(np.median(ff)-np.median(f))/max(abs(np.median(f)),1e-30))
 g[name+'MeanDN5']=abs(dn)<=5;g[name+'LinearMean5pct']=lm<=.05;g[name+'LinearMedian10pct']=med<=.1;roi[name]={'box': [x0,y0,x1,y1],'sourceOwner':role,'meanDeltaDN':dn,'linearMeanRelativeAbsDrift':lm,'linearMedianRelativeAbsDrift':med}
# Native high-resolution coat silhouette, compare edge spread in original320 pixel units.
coat=roles.index('CG_ONLY_ATELIER_RIGHT2_COAT_cloth')+1;east=roles.index('wall-atelier-facility-east-reference')+1
lo=[];hi=[]
for y in range(100,120):
 xs=np.where(m[y]==coat)[0];assert len(xs);x=int(xs[-1])+1;assert m[y,x]==east;lo.append((y,x))
for y in range(40,120):
 xs=np.where(hm[y]==coat)[0]
 if len(xs):
  x=int(xs[-1])+1
  if x+28<hm.shape[1]and x>=28 and hm[y,x]==east:hi.append((y,x))
g['highResCoatEdgeSourceRowsAtLeast60']=len(hi)>=60;g['sourcePreflightRowsMatchIndependent']=r['wideCropOwnerPreflight']['validRows']==[y for y,x in hi]and r['wideCropOwnerPreflight']['minCount']==60 and r['wideCropOwnerPreflight']['horizontalSampleMarginPx']==28
def edge(v,coords,step):
 d=np.arange(-7*step,7*step+1);p=-np.array([[v[y,x+j]for j in d]for y,x in coords]).mean(0);w=4*step;c=float(p[:w].mean()-p[-w:].mean());assert c>0;q=(p-p[-w:].mean())/c
 def cross(t):
  ids=[i for i in range(3*step,11*step)if q[i]>=t and q[i+1]<t];assert ids;i=min(ids,key=lambda j:abs(d[j]+.5));return (d[i]+(q[i]-t)/(q[i]-q[i+1]))/step
 pos=float(cross(.5));width=float(cross(.1)-cross(.9));assert width>0;return {'contrastDN':c,'positionLowPixel':pos,'widthLowPixel':width}
try:
 ea,eb=edge(lowY,lo,1),edge(highY,hi,4);ratio=eb['contrastDN']/ea['contrastDN'];shift=abs(eb['positionLowPixel']-ea['positionLowPixel']);reduction=ea['widthLowPixel']-eb['widthLowPixel'];g['coatContrast80to125']=.8<=ratio<=1.25;g['coatEdgeShiftLowPx1']=shift<=1;g['coatEdgeWidthReductionAtLeastQuarterLowPx']=reduction>=.25;edgeResult={'low320':ea,'highCrop1280':eb,'contrastRatio':ratio,'shiftLowPx':shift,'widthReductionLowPx':reduction,'highRows':len(hi)}
except Exception as e:g['coatEdgeMeasurable']=False;edgeResult={'failure':str(e)}
g['preArmAvailable4GiB']=all(x['memAvailableBeforeKiB']>=4194304 for x in(a0,b0,a1));g['minDuringArm3GiB']=all(x['memAvailableMinKiB']>=3145728 for x in(a0,b0,a1));g['BpeakRSSBound']=b0['rssPeakKiB']<=max(a0['rssPeakKiB']*1.15,a0['rssPeakKiB']+131072);g['A1retentionBound']=a1['rssBeforeKiB']<=max(a0['rssPeakKiB']*1.15,a0['rssPeakKiB']+131072);g['cropTimeWithin4xFull320']=b0['seconds']<=4*max(a0['seconds'],a1['seconds'])
g={k:bool(v)for k,v in g.items()};ok=all(g.values());record={'terminal':'W1_FRAME0_HIRES192_WIDECROP_LOCAL_DETAIL_PASS_ONLY'if ok else'HOLD_W1_FRAME0_HIRES192_WIDECROP_LOCAL_DETAIL','gates':g,'raw':raw,'sourceOwnerCoverage':coverage,'analytical4xAreaAverageROI':roi,'coatEdge':edgeResult,'costSeparate':{x['arm']:{k:x[k]for k in ('seconds','rssPeakKiB','memAvailableMinKiB')}for x in r['frames']},'sourceScope':'B true high-res fixed camera crop only, source rays/no denoise. A0/A1 full320 exact historical. Area means analytical only. No full1280 render, no video temporal or AAA, no source/material adoption.','qualityAdmission':False,'videoAdmission':False,'wholeVisualAdmission':False,'nativeMutation':False}
with out.open('x')as f:json.dump(record,f,ensure_ascii=False,indent=2);f.write('\n')
print(record['terminal']);raise SystemExit(0 if ok else 2)
