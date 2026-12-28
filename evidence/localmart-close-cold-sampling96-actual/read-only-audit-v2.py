#!/usr/bin/env python3
"""Independent 32→96 sample-only fixed local noise/edge audit. No image retone, no native admission."""
import json,sys,hashlib
from pathlib import Path as P
from PIL import Image
import numpy as np
H=lambda b:hashlib.sha256(b).hexdigest()
def need(x,m):
 if not x:raise ValueError(m)
D,M,O=map(P,sys.argv[1:]);need(not O.exists(),'fresh audit')
r={'terminal':'HOLD_LOCALMART_CLOSE_96_SAMPLE_NOISE_EDGE','qualityAdmission':False,'nativeAdmission':False}
def rgb(p):
 a=np.array(Image.open(p).convert('RGB'));need(a.shape==(360,640,3),'RGB profile');return a
def luma(v):return v.astype(float)@np.array([.2126,.7152,.0722])
def noise(v):return float(np.median(np.abs(np.r_[np.diff(v,axis=0).ravel(),np.diff(v,axis=1).ravel()])))
try:
 raw=M.read_bytes();need(hashlib.sha1(b'blob '+str(len(raw)).encode()+b'\0'+raw).hexdigest()=='8bb43f4c3cbe651e2de08b6d40de747b1c02f5c7','exact frozen source ROI prereg')
 m=json.loads(raw);need(m['terminal']=='LOCALMART_CLOSE_32_BASELINE_SOURCE_ROI_FREEZE_PASS_ONLY','source ROI prereg pass')
 p=json.loads((D/'receipt.json').read_bytes());need(p['terminal']=='LOCALMART_CLOSE_96SAMPLE_ONLY_ACTUAL_REVIEW_PENDING'and len(p['frames'])==1 and p['frames'][0]['phase']=='B96','one actual sample-only rendering')
 s=p['samplingScope'];need(s['onlySampleCount32to96']and s['cfg32'][2]==32 and s['cfg96'][2]==96 and s['cfg32'][:2]+s['cfg32'][3:]==s['cfg96'][:2]+s['cfg96'][3:] and s['nativeDenoiseOff']and s['allGeometryLightCameraExact'],'only sample count changed')
 need(p['import']['sourceFingerprint']=='5b7c871fb788d7977e2f216d32c168aabb9821dbc50b902e73b781f562023d92'and p['stockScope']['actualTriangles']==10920 and len(p['stockScope']['actualRows'])==126 and p['stockScope']['phaseRows'][0]['stockMeshCount']==18 and p['stockScope']['phaseRows'][0]['sourceActorsExact'],'source stock and lights exact')
 P0=P('/tmp/localmart-close-cold-actual-v2/receipt.json');need(H(P0.read_bytes())==s['baselineActualReceiptSHA'],'exact prior actual receipt')
 before=json.loads(P0.read_bytes());need(before['stockScope']['actualRows']==p['stockScope']['actualRows']and before['cameraOnlyScope']['phaseCameraSignatures'][1]['signature']==p['cameraOnlyScope']['phaseCameraSignatures'][0]['signature'],'exact prior camera/stock')
 A=P('/tmp/localmart-close-cold-actual-v2/B-LOCALMART-cold-bank-close.png');B=D/p['frames'][0]['file'];need(H(A.read_bytes())==m['baselineImageSha']and H(B.read_bytes())==p['frames'][0]['sha256'],'actual images bytes exact');a=rgb(A);b=rgb(B);need(H(a.tobytes())==m['baselineDecodedSha']and H(b.tobytes())==p['frames'][0]['decodedRGBSHA']and not np.array_equal(a,b),'exact baseline and changed 96 image')
 aa,bb=luma(a),luma(b);flats=[];edges=[]
 for q in m['selectedFlatRegions']:
  x,y,X,Y=q['boxXYXY'];va=aa[y:Y,x:X];vb=bb[y:Y,x:X];na=noise(va);nb=noise(vb);need(na==q['baselineNoiseDN'],'exact frozen baseline ROI noise');gain=1-nb/na;shift=abs(float(np.median(vb)-np.median(va)));flats.append({'owner':q['owner'],'box':q['boxXYXY'],'noise32DN':na,'noise96DN':nb,'gain':gain,'medianShiftDN':shift,'strong':gain>=.35,'pass':gain>=.25 and shift<=10})
 for q in m['edgeRegions']:
  x,X=q['xSpan'];pre=q['preRows'];post=q['postRows'];window=q['crossingWindow']
  def met(v):
   prof=np.median(v[:,x:X],axis=1);lo=float(np.median(prof[pre[0]:pre[1]+1]));hi=float(np.median(prof[post[0]:post[1]+1]));contrast=abs(hi-lo);need(contrast>0,'nonzero edge contrast');norm=(prof-lo)/(hi-lo);cc=[]
   for level in (.1,.5,.9):
    hits=[k+(level-norm[k])/(norm[k+1]-norm[k])for k in range(*window)if norm[k]<=level<=norm[k+1]and norm[k+1]>norm[k]]
    need(bool(hits),'fixed edge crossing '+q['id']);cc.append(min(hits,key=lambda x:abs(x-sum(window)/2)))
   need(cc[2]>=cc[0],'edge width');return contrast,cc[1],cc[2]-cc[0]
  v0=met(aa);v1=met(bb);need(v0==(q['baselineContrastDN'],q['baselineLocationPx'],q['baselineWidthPx']),'exact baseline source edge values')
  ratio=v1[0]/v0[0];shift=abs(v1[1]-v0[1]);growth=v1[2]-v0[2];edges.append({'id':q['id'],'contrast32':v0[0],'contrast96':v1[0],'ratio':ratio,'shiftPx':shift,'widthGrowthPx':growth,'pass':ratio>=.75 and v1[0]>=15 and shift<=2 and growth<=2})
 r.update(flatRegions=flats,edgeRegions=edges,samplingSecondsObserved=p['frames'][0]['secondsObserved'],sourceNoChange=True,scope='fixed local source plane noise and fascia edge retention only; human whole image visual review required, no whole CG, electrical or physical status')
 need(len(flats)>=3 and all(q['pass']for q in flats)and sum(q['strong']for q in flats)>=2 and all(q['pass']for q in edges),'fixed sample-only local noise/edge gates')
 r['terminal']='LOCALMART_CLOSE_96_SAMPLE_ONLY_LOCAL_NOISE_EDGE_PASS_HUMAN_REVIEW_PENDING'
except Exception as e:r['error']=str(e)
O.write_text(json.dumps(r,indent=2,default=lambda v:v.item() if isinstance(v,np.generic) else (_ for _ in ()).throw(TypeError(type(v).__name__)))+'\n');print(r['terminal']);raise SystemExit(0 if r['terminal'].endswith('HUMAN_REVIEW_PENDING')else 2)
