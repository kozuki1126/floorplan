#!/usr/bin/env python3
"""Independent source/ROI/actual CPU cost audit for 32spp minimum-bounce-only pilot."""
import json,sys,hashlib
from pathlib import Path as P
from PIL import Image
import numpy as np
H=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
A,B,PA,PB,O=map(P,sys.argv[1:]);assert not O.exists()
r={'terminal':'HOLD_LOCALMART_MIN_BOUNCE32_LOCAL_DIAGNOSTIC','scope':'same source 32spp min nontransparent bounce only; no filter/denoise/source/material/light change; local quality and actual CPU/RSS not whole/physical/video certification'}
def rgb(p):
 with Image.open(p)as im:assert im.mode=='RGB'and im.size==(640,360);return np.asarray(im)
def luma(a):return a.astype(float)@np.array([.2126,.7152,.0722])
def noise(v):return float(np.median(np.abs(np.r_[np.diff(v,axis=0).ravel(),np.diff(v,axis=1).ravel()])))
def met(v,q):
 x,X=q['xSpan'];pre=q['preRows'];post=q['postRows'];window=q['crossingWindow'];prof=np.median(v[:,x:X],axis=1);lo=float(np.median(prof[pre[0]:pre[1]+1]));hi=float(np.median(prof[post[0]:post[1]+1]));c=abs(hi-lo);assert c>0;norm=(prof-lo)/(hi-lo);cross=[]
 for level in (.1,.5,.9):
  hits=[k+(level-norm[k])/(norm[k+1]-norm[k])for k in range(*window)if norm[k]<=level<=norm[k+1]and norm[k+1]>norm[k]];assert hits;cross.append(min(hits,key=lambda x:abs(x-sum(window)/2)))
 assert cross[2]>=cross[0];return c,cross[1],cross[2]-cross[0]
try:
 M=P('/tmp/localmart-close-96-rois.json');assert H(M)=='4a6d7a96f23a61d2004fcf89f955a8b37f1784c20d29a5ccb6d705c9752e6d76';m=json.loads(M.read_text())
 h32=P('/tmp/localmart-close-cold-actual-v2');assert H(h32/'receipt.json')=='adeb91a64ef6bc6da6f4cd055a95493aca9ecbbaa547d376ffe65f0acf10cba9';x32=json.loads((h32/'receipt.json').read_text());p32=h32/'B-LOCALMART-cold-bank-close.png';assert H(p32)==m['baselineImageSha'];old32=rgb(p32);assert hashlib.sha256(old32.tobytes()).hexdigest()==m['baselineDecodedSha']
 h96=P('/tmp/localmart-close-96-actual-v1');assert H(h96/'receipt.json')=='b3187b37e08596c7f4e538e76a16f418414b2fc0aa83b098b2510fd98fa9ea84';x96=json.loads((h96/'receipt.json').read_text());p96=h96/x96['frames'][0]['file'];assert H(p96)==x96['frames'][0]['sha256']=='7387ad740a3576a9a186ebe31cc4558639f9db7a935ab035bce63bb5b2d68710';old96=rgb(p96)
 assert hashlib.sha256(old96.tobytes()).hexdigest()==x96['frames'][0]['decodedRGBSHA']
 rr=[];imgs=[]
 for arm,p in [('A0',A),('B',B)]:
  q=json.loads((p/'receipt.json').read_text());s=q['rrStudyScope'];f=q['frames'][0];assert q['driverSHA']=='08dc6999a1709edeaaa80a90ea765dc9ae2416998aa4d2d51e029ac8f0680f76';assert q['terminal']=='LOCALMART_MIN_BOUNCE32_PRIVATE_CAPTURE_REVIEW_PENDING'and len(q['frames'])==1 and s['arm']==arm and f['phase']=='B32'
  assert not any(q[k]for k in ('nativeAdmission','rendererAdmission','qualityAdmission','videoAdmission'))
  for k in ('planSHA','import','cameraProof','lighting','profile','sourceGeometryUnchanged','actorScope'):assert q[k]==x96[k],('non-target source changed',k)
  ss,hs=q['stockScope'],x96['stockScope'];assert {k:v for k,v in ss.items()if k!='phaseRows'}=={k:v for k,v in hs.items()if k!='phaseRows'}
  sp,hp=ss['phaseRows'],hs['phaseRows'];assert len(sp)==len(hp)==1 and sp[0]['phase']=='B32'and hp[0]['phase']=='B96'and {k:v for k,v in sp[0].items()if k!='phase'}=={k:v for k,v in hp[0].items()if k!='phase'}
  assert q['cameraOnlyScope']['phaseCameraSignatures'][0]['signature']==x32['cameraOnlyScope']['phaseCameraSignatures'][1]['signature']
  assert s['fixed32Cfg']==x96['samplingScope']['cfg32']and s['oneVariableOnly']and s['noCompositorGuideFilterChange']and s['pathEventCountsNotMeasured']and s['singleChangedField']=='minLightBounces'
  pre,act=s['samplerPreimage'],s['samplerActual'];assert pre['minLightBounces']==0 and act['minLightBounces']==(2 if arm=='B'else 0)
  assert {k:v for k,v in pre.items()if k!='minLightBounces'}=={k:v for k,v in act.items()if k!='minLightBounces'}
  assert act['samples']==32 and [act[k]for k in ('maxBounces','diffuse','glossy','transmission')]==[6,3,3,4]and act['seed']==17 and act['pattern']=='AUTOMATIC' and act['lightTree'] and not any(act[k]for k in ('adaptive','guiding','denoise','animatedSeed','useFastGI','compositor','compositing'))and act['offset']==0 and act['timeLimit']==0
  fpath=p/f['file'];assert H(fpath)==f['sha256'];im=rgb(fpath);assert hashlib.sha256(im.tobytes()).hexdigest()==f['decodedRGBSHA']
  if arm=='A0':assert s['historicalDecodedExact']and np.array_equal(im,old32)
  else:assert s['freshA0ReceiptSHA']==H(A/'receipt.json')and pre==rr[0]['rrStudyScope']['samplerActual']
  rr.append(q);imgs.append(im)
 r['freshA0Historical32Exact']=True
 aa,bb,zz=map(luma,[*imgs,old96]);flats=[];edges=[]
 for q in m['selectedFlatRegions']:
  x,y,X,Y=q['boxXYXY'];v=[i[y:Y,x:X]for i in (aa,bb,zz)];n=list(map(noise,v));md=[float(np.median(z))for z in v];assert n[0]==q['baselineNoiseDN']and n[2]>0
  gain=1-n[1]/n[0];flats.append({'owner':q['owner'],'noiseA0_B_Historical96DN':n,'medianDN':md,'gainVs32':gain,'noiseRatioVsHistorical96':n[1]/n[2],'medianShiftVs32':abs(md[1]-md[0]),'medianShiftVs96':abs(md[1]-md[2]),'passVs32':bool(gain>=.25 and abs(md[1]-md[0])<=10),'passVs96':bool(n[1]/n[2]<=1.15 and abs(md[1]-md[2])<=3)})
 for q in m['edgeRegions']:
  v0,vb,v96=[met(v,q)for v in (aa,bb,zz)];assert v0==(q['baselineContrastDN'],q['baselineLocationPx'],q['baselineWidthPx'])
  edges.append({'id':q['id'],'edge32':v0,'edgeB':vb,'edge96Historical':v96,'passVs32':bool(vb[0]/v0[0]>=.75 and vb[0]>=15 and abs(vb[1]-v0[1])<=2 and vb[2]-v0[2]<=2),'passVs96':bool(vb[0]/v96[0]>=.8 and abs(vb[1]-v96[1])<=1 and vb[2]-v96[2]<=1)})
 clip=[float(np.all(v>=250,axis=2).mean())for v in imgs];r.update(flatRegions=flats,edgeRegions=edges,clipFractions=clip)
 quality=all(q['passVs32']for q in flats+edges)and sum(q['gainVs32']>=.35 for q in flats)>=2 and clip[1]<=clip[0]+.01
 equivalent96=all(q['passVs96']for q in flats+edges)
 r['localNoiseEdgePass']=bool(quality);r['historical96LocalComparable']=bool(equivalent96)
 monitors=[json.loads((p/'rss-summary.json').read_text())for p in (PA,PB)];assert all(m['terminal']=='PROCESS_RSS_MEASURED_ONLY'and m['exitCode']==0 and m['stopReason']is None for m in monitors)
 times=[float(q['frames'][0]['secondsObserved'])for q in rr];wall=[float(m['elapsedS'])for m in monitors];assert min(times+wall)>0
 cost=times[1]<=times[0]*1.25 and wall[1]<=wall[0]*1.25
 r['actualSeconds']={'render':times,'childWall':wall,'renderCostRatio':times[1]/times[0],'wallCostRatio':wall[1]/wall[0],'maxAllowedCostRatio':1.25,'costGatePass':cost,'historical96RenderSecondsReferenceOnly':x96['frames'][0]['secondsObserved']}
 rss={}
 for k in ('ruMaxRSSChildrenKiB','maxObservedVmHWMKiB','maxSampleRSSKiB'):
  x,y=[int(m[k])for m in monitors];assert x>0 and y>0
  rss[k]={'A0':x,'B':y,'deltaKiB':y-x,'nonregression':y<=1.1*x and y-x<=20480,'meaningfulReduction':y<=.95*x and x-y>=20480}
 r['rssSeparateMetrics']=rss;r['memoryNonregressionPass']=all(x['nonregression']for x in rss.values());r['measuredMemoryReduction']=all(x['meaningfulReduction']for x in rss.values());r['sourceReceipts']=[H(q/'receipt.json')for q in (A,B)]
 r['terminal']='PASS_LOCAL_MIN_BOUNCE32_NOISE_COST_HUMAN_REVIEW_PENDING'if quality and equivalent96 and cost and r['memoryNonregressionPass']else'HOLD_LOCALMART_MIN_BOUNCE32_NOISE_OR_COST'
except Exception as e:r['error']=repr(e)
O.write_text(json.dumps(r,ensure_ascii=False,indent=2,default=lambda x:x.item()if isinstance(x,np.generic)else(_ for _ in ()).throw(TypeError(type(x).__name__)))+'\n');print(r['terminal']);raise SystemExit(0 if r['terminal'].startswith('PASS')else 2)
