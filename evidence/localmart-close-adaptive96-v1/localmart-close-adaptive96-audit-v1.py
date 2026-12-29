#!/usr/bin/env python3
"""Exact LOCAL MART cold-close adaptive-96 local quality and actual process efficiency diagnostic."""
import json,sys,hashlib
from pathlib import Path as P
from PIL import Image
import numpy as np
H=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
A,B,PA,PB,O=map(P,sys.argv[1:]);assert not O.exists()
report={'terminal':'HOLD_LOCALMART_ADAPTIVE96_LOCAL_DIAGNOSTIC','scope':'same original source/camera/stock/lighting, no postfilter/denoise or guides; local ROI, actual CPU timing/RSS only, no whole visual/physical/adoption/throughput certification'}
def rgb(p):
 with Image.open(p)as im:assert im.mode=='RGB'and im.size==(640,360);return np.asarray(im)
def luma(v):return v.astype(float)@np.array([.2126,.7152,.0722])
def noise(v):return float(np.median(np.abs(np.r_[np.diff(v,axis=0).ravel(),np.diff(v,axis=1).ravel()])))
def met(v,q):
 x,X=q['xSpan'];pre=q['preRows'];post=q['postRows'];window=q['crossingWindow'];prof=np.median(v[:,x:X],axis=1);lo=float(np.median(prof[pre[0]:pre[1]+1]));hi=float(np.median(prof[post[0]:post[1]+1]));contrast=abs(hi-lo);assert contrast>0;norm=(prof-lo)/(hi-lo);cc=[]
 for level in (.1,.5,.9):
  hits=[k+(level-norm[k])/(norm[k+1]-norm[k])for k in range(*window)if norm[k]<=level<=norm[k+1]and norm[k+1]>norm[k]];assert hits;cc.append(min(hits,key=lambda x:abs(x-sum(window)/2)))
 assert cc[2]>=cc[0];return contrast,cc[1],cc[2]-cc[0]
try:
 m=P('/tmp/localmart-close-96-rois.json');assert H(m)=='4a6d7a96f23a61d2004fcf89f955a8b37f1784c20d29a5ccb6d705c9752e6d76';roi=json.loads(m.read_text())
 h=P('/tmp/localmart-close-96-actual-v1');assert H(h/'receipt.json')=='b3187b37e08596c7f4e538e76a16f418414b2fc0aa83b098b2510fd98fa9ea84';hist=json.loads((h/'receipt.json').read_text());hi=h/hist['frames'][0]['file'];assert H(hi)==hist['frames'][0]['sha256']=='7387ad740a3576a9a186ebe31cc4558639f9db7a935ab035bce63bb5b2d68710'
 p32=P('/tmp/localmart-close-cold-actual-v2');assert H(p32/'receipt.json')=='adeb91a64ef6bc6da6f4cd055a95493aca9ecbbaa547d376ffe65f0acf10cba9'
 i32=p32/'B-LOCALMART-cold-bank-close.png';assert H(i32)==roi['baselineImageSha']=='e2fe9a6eb52cd3827de739049202d9757b72469c2f903b16a96c21cbbc308c2e';u=rgb(i32);assert hashlib.sha256(u.tobytes()).hexdigest()==roi['baselineDecodedSha']
 rs=[];imgs=[]
 for arm,p in [('A0',A),('B',B)]:
  r=json.loads((p/'receipt.json').read_text());s=r['adaptiveStudyScope'];f=r['frames'][0]
  assert r['driverSHA']=='f0d2d6cfbb41c456c6957022cecab4ef75e15c802eebba8d38447b3bd0ab0e61'
  assert r['terminal']=='LOCALMART_ADAPTIVE96_PRIVATE_CAPTURE_REVIEW_PENDING' and len(r['frames'])==1 and s['arm']==arm and f['phase']=='B96'
  assert not any(r[k]for k in ('nativeAdmission','rendererAdmission','videoAdmission','qualityAdmission'))
  for k in ('planSHA','import','cameraProof','lighting','profile','sourceGeometryUnchanged','actorScope','stockScope','cameraOnlyScope'):
   assert r[k]==hist[k],('non-target receipt mismatch',k)
  assert s['historicalFixed96ReceiptSHA']==H(h/'receipt.json')and s['historicalFixed96ImageSHA']==H(hi)
  assert s['fixedPreimageCfg']==hist['samplingScope']['cfg96']and s['actualCfg'][:15]+s['actualCfg'][16:]==s['fixedPreimageCfg'][:15]+s['fixedPreimageCfg'][16:] and s['actualCfg'][15]==(arm=='B')
  q=s['sampler'];assert q['cap']==96 and q['adaptive']==(arm=='B') and q['minSamples']==32 and abs(q['threshold']-.05)<1e-7 and q['seed']==17 and q['pattern']=='AUTOMATIC' and q['offset']==0 and not q['animatedSeed'] and q['timeLimit']==0 and not q['guiding'] and not q['denoise']
  assert s['onlyActiveToggleAdaptive']and s['noCompositorOrGuideChange']and s['perPixelSamplesNotMeasured']
  ff=p/f['file'];assert H(ff)==f['sha256'];v=rgb(ff);assert hashlib.sha256(v.tobytes()).hexdigest()==f['decodedRGBSHA']
  if arm=='A0':assert s['historicalDecodedExact'] and np.array_equal(v,rgb(hi))
  else:assert s['freshA0ReceiptSHA']==H(A/'receipt.json')and {k:v for k,v in q.items()if k!='adaptive'}=={k:v for k,v in rs[0]['adaptiveStudyScope']['sampler'].items()if k!='adaptive'}
  rs.append(r);imgs.append(v)
 report['historicalFixed96FreshDecodedExact']=True
 aa,ff,bb=map(luma,[u,*imgs]);flats=[];edges=[]
 for q in roi['selectedFlatRegions']:
  x,y,X,Y=q['boxXYXY'];z=[v[y:Y,x:X]for v in (aa,ff,bb)];ns=list(map(noise,z));med=list(map(lambda v:float(np.median(v)),z));assert ns[0]==q['baselineNoiseDN']and ns[1]>0
  gf=1-ns[1]/ns[0];gb=1-ns[2]/ns[0]
  flats.append({'owner':q['owner'],'noise32Fixed96Adaptive96DN':ns,'median32Fixed96Adaptive96DN':med,'fixedGain':gf,'adaptiveGain':gb,'adaptiveOverFixedNoise':ns[2]/ns[1],'medianShiftVsFixed':abs(med[2]-med[1]),'fixedOldPass':gf>=.25 and abs(med[1]-med[0])<=10,'adaptiveOldPass':gb>=.25 and abs(med[2]-med[0])<=10,'adaptiveVsFixedPass':ns[2]/ns[1]<=1.15 and abs(med[2]-med[1])<=3})
 for q in roi['edgeRegions']:
  v0,vf,vb=[met(v,q)for v in (aa,ff,bb)];assert v0==(q['baselineContrastDN'],q['baselineLocationPx'],q['baselineWidthPx'])
  def old(v):return v[0]/v0[0]>=.75 and v[0]>=15 and abs(v[1]-v0[1])<=2 and v[2]-v0[2]<=2
  edges.append({'id':q['id'],'edge32':v0,'edgeFixed96':vf,'edgeAdaptive96':vb,'adaptiveOverFixedContrast':vb[0]/vf[0],'adaptiveShiftVsFixedPx':abs(vb[1]-vf[1]),'adaptiveWidthGrowthVsFixedPx':vb[2]-vf[2],'fixedOldPass':old(vf),'adaptiveOldPass':old(vb),'adaptiveVsFixedPass':vb[0]/vf[0]>=.8 and abs(vb[1]-vf[1])<=1 and vb[2]-vf[2]<=1})
 clip=[float((np.all(v>=250,axis=2)).mean())for v in imgs];report['flatRegions']=flats;report['edgeRegions']=edges;report['clipFractionsFixedAdaptive']=clip
 oldpass=lambda k:all(q[k]for q in flats+edges)
 quality=oldpass('fixedOldPass')and oldpass('adaptiveOldPass')and sum(q['fixedGain']>=.35 for q in flats)>=2 and sum(q['adaptiveGain']>=.35 for q in flats)>=2 and oldpass('adaptiveVsFixedPass')and clip[1]<=clip[0]+.01
 report['localQualityPass']=quality
 m0,m1=[json.loads((p/'rss-summary.json').read_text())for p in (PA,PB)]
 assert all(x['terminal']=='PROCESS_RSS_MEASURED_ONLY'and x['exitCode']==0 and x['stopReason']is None for x in (m0,m1))
 times=[float(r['frames'][0]['secondsObserved'])for r in rs];wall=[float(x['elapsedS'])for x in (m0,m1)];assert min(times+wall)>0
 speed=times[1]<=.85*times[0] and wall[1]<=.90*wall[0]
 report['actualSeconds']={'render':times,'childWall':wall,'renderGain':1-times[1]/times[0],'childWallGain':1-wall[1]/wall[0],'pass':speed}
 rss={}
 for k in ('ruMaxRSSChildrenKiB','maxObservedVmHWMKiB','maxSampleRSSKiB'):
  x,y=int(m0[k]),int(m1[k]);assert x>0 and y>0
  rss[k]={'fixed':x,'adaptive':y,'deltaKiB':y-x,'gain':1-y/x,'nonregression':y<=x*1.10 and y-x<=20480,'meaningfulReduction':y<=.95*x and x-y>=20480}
 report['rssSeparateMetrics']=rss
 report['memoryNonregressionPass']=all(x['nonregression']for x in rss.values());report['measuredMeaningfulMemoryReduction']=all(x['meaningfulReduction']for x in rss.values())
 report['sourceReceipts']=[H(p/'receipt.json')for p in (A,B)];report['processReceipts']=[H(p/'rss-summary.json')for p in (PA,PB)]
 report['terminal']='PASS_LOCAL_ADAPTIVE96_QUALITY_AND_EFFICIENCY_HUMAN_REVIEW_PENDING'if quality and speed and report['memoryNonregressionPass']else'HOLD_LOCALMART_ADAPTIVE96_QUALITY_OR_EFFICIENCY'
except Exception as e:report['error']=repr(e)
O.write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n');print(report['terminal']);raise SystemExit(0 if report['terminal'].startswith('PASS')else 2)
