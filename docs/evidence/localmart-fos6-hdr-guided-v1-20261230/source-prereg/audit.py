"""Independent fixed display ROI and raw scene-linear drift. R96 convergence prerequisite remains separate."""
import json,hashlib,sys,numpy as np
from pathlib import Path as P
from PIL import Image
D=P('/tmp/fos6-hdr-guided-v1/actual');Q=D/'qualified';F=D/'filtered';O=D/'display';R=P('/tmp/fos6-oidn-ldr-blend45-v1/roi.json');H=lambda b:hashlib.sha256(b).hexdigest();assert H(R.read_bytes())=='44ed125e28ff45f8a1afece768632478c82cc498289c136cc81eb275c48ee425';roi=json.loads(R.read_bytes())
def png(p):
 with Image.open(p)as x:assert x.mode=='RGB'and x.size==(640,360);return np.asarray(x)
def pfm(p):
 b=p.read_bytes();assert b.startswith(b'PF\n640 360\n-1.0\n');a=np.frombuffer(b[16:],dtype='<f4').reshape(360,640,3)[::-1].copy();assert np.isfinite(a).all()and a.min()>=0;return a
def hp(a):return float(np.std(a[1:-1,1:-1]-(a[1:-1,:-2]+a[1:-1,2:]+a[:-2,1:-1]+a[2:,1:-1])/4))
def edge(y,s,pol=None):
 ax=s['axis'];sg=s['sign'];p=np.mean([[y[r+d*sg,c]if ax=='v'else y[r,c+d*sg]for d in range(-6,6)]for r,c in s['coords']],axis=0);con=float(p[:3].mean()-p[-3:].mean());pol0=1 if con>0 else -1;assert abs(con)>10 and (pol is None or pol0==pol);v=(p-p[-3:].mean())/con
 def cross(t):
  ids=[i for i in range(len(v)-1)if v[i]>=t and v[i+1]<t];assert ids;i=min(ids,key=lambda i:abs(i-5.5));return float(i-6+(v[i]-t)/(v[i]-v[i+1]))
 mid=cross(.5);width=cross(.1)-cross(.9);assert width>0;return dict(contrast=abs(con),polarity=pol0,position=mid,width=width)
assert sys.argv[1:]==['root-authorized-fos6-hdr-guided-v1'];q=json.loads((Q/'receipt.json').read_bytes());f=json.loads((F/'receipt.json').read_bytes());d=json.loads((O/'receipt.json').read_bytes());assert q['terminal']=='PASS_FOS6_GENUINE_HDR_GUIDE_INPUTS_ONLY'and f['terminal']=='CAPTURED_FOS6_HDR_GUIDED_AND_BEAUTY_ONLY_FILTERS_PENDING_DISPLAY'and d['terminal']=='CAPTURED_FOS6_HDR_GUIDE_DISPLAY_PENDING_AUDIT';g={};out={'terminal':'HOLD_FOS6_HDR_GUIDE_LOCAL','reference96NotCaptured':True,'wholeQualityAdmission':False,'noRenderInAudit':True,'videoAdmission':False}
try:
 for row in d['frames']:assert H((O/(row['arm']+'.png')).read_bytes())==row['pngSHA']
 a=png(D/'A0/A0.png');g['ExactAgXReplayAndIndependentFreshControls']=all(np.array_equal(a,png(p))for p in (D/'G/G.png',D/'A1/A1.png',O/'referenceReplay.png'));assert g['ExactAgXReplayAndIndependentFreshControls']
 A=pfm(Q/'beauty.pfm');assert H((Q/'beauty.pfm').read_bytes())==q['inputPFM']['beauty.pfm']['sha256'];Y=a.astype(float)@np.array([.2126,.7152,.0722]);L=A.astype(float)@np.array([.2126,.7152,.0722]);reports={};aedge={s['kind']:edge(Y,s)for s in roi['edges']}
 for arm in ('C','B'):
  b=png(O/(arm+'.png'));B=pfm(F/(arm+'.pfm'));assert H((F/(arm+'.pfm')).read_bytes())==f['outputs'][arm]['pfmSHA'];Z=b.astype(float)@np.array([.2126,.7152,.0722]);T=B.astype(float)@np.array([.2126,.7152,.0722]);rg={};m={}
  for s in roi['rectangles']:
   k=s['name'];x,y,X,Yy=s['box'];aa=Y[y:Yy,x:X];bb=Z[y:Yy,x:X];ll=L[y:Yy,x:X];tt=T[y:Yy,x:X];n0,n1=hp(aa),hp(bb);assert n0>0 and ll.mean()>0;md=float(bb.mean()-aa.mean());med=float(np.median(bb)-np.median(aa));lr=float(tt.mean()/ll.mean()-1);lmed=float(np.median(tt)/np.median(ll)-1)if np.median(ll)>0 else None
   rg[k+'Residual35pct']=n1<=.65*n0;rg[k+'DisplayMean3DN']=abs(md)<=3;rg[k+'DisplayMedian5DN']=abs(med)<=5;rg[k+'SceneLinearMean5pct']=abs(lr)<=.05;rg[k+'SceneLinearMedian10pct']=lmed is not None and abs(lmed)<=.10;m[k]=dict(residualReduction=1-n1/n0,displayMeanDN=md,displayMedianDN=med,sceneLinearMeanRelative=lr,sceneLinearMedianRelative=lmed)
  ed={}
  for s in roi['edges']:
   k=s['kind'];aa=aedge[k];bb=edge(Z,s,aa['polarity']);ratio=bb['contrast']/aa['contrast'];shift=abs(bb['position']-aa['position']);wid=bb['width']-aa['width'];rg[k+'Contrast85to115pct']=.85<=ratio<=1.15;rg[k+'ShiftMax0p75']=shift<=.75;rg[k+'WidthGrowthMax0p5']=wid<=.5;ed[k]=dict(before=aa,after=bb,contrastRatio=ratio,shiftPx=shift,widthGrowthPx=wid)
  delta=np.mean(b.astype(float)-a.astype(float),axis=(0,1));clip=float(np.mean(np.max(b,axis=2)>=250)-np.mean(np.max(a,axis=2)>=250));rg['GlobalChannelMean3DN']=np.max(abs(delta))<=3;rg['NearWhiteClipIncrease0p1pp']=clip<=.001;reports[arm]=dict(roi=m,edges=ed,globalRGBDelta=delta.tolist(),nearWhiteClipIncrease=clip,gates={k:bool(v)for k,v in rg.items()});
  if arm=='B':g.update(rg)
 out['comparisons']=reports;out['guideVersusBeautyOnlyNotGeneralClaim']=True
except Exception as e:out['error']=repr(e);g['CompleteActualAudit']=False
out['gates']={k:bool(v)for k,v in g.items()};out['terminal']='FOS6_HDR_GUIDED_LOCAL_METRICS_PASS_PENDING_R96_AND_VISUAL'if g and all(g.values())else'HOLD_FOS6_HDR_GUIDE_LOCAL';p=D/'independent.json';assert not p.exists();p.write_text(json.dumps(out,indent=2,allow_nan=False)+'\n');print(out['terminal']);sys.exit(0 if 'PASS' in out['terminal'] else 2)
