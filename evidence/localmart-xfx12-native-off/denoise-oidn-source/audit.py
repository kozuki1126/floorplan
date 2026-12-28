#!/usr/bin/env python3
"""Independent guided-OIDN display/noise/detail diagnostic. No whole CG, lux or application admission."""
import json,hashlib,sys
from pathlib import Path as P
from PIL import Image
import numpy as np
H=lambda p:hashlib.sha256(P(p).read_bytes()).hexdigest()
def need(x,m):
 if not x:raise ValueError(m)
hist=P('/tmp/localmart-xfx12-actor-actual-v2/B-LOCALMART-sales-whole.png');HISTPNG='fe42e1f63cddcc516ce4c5c9cc52487efe2ee855f67d61783ad0ebd041c774ac';HISTRGB='3b533057e062f5739949c6a7b984dbe6defb0fb9179db4636ff30e99242defd9'
C,D,O=map(P,sys.argv[1:]);need(not O.exists(),'fresh audit output')
r={'terminal':'HOLD_LOCALMART_XFX12_GUIDED_NOISE_EDGE','scope':'single unfiltered source guide capture, filter/display A0/B/A1 only; not three full renderer runs. Prior whole CG HOLD retained.','qualityAdmission':False,'rendererAdmission':False,'physicalLuxAdmission':False,'visualHumanReviewRequired':True}
def rgb(p):
 im=Image.open(p);need(im.size==(640,360)and im.mode=='RGB','fixed PNG RGB8 profile');return np.array(im)
def rgbsha(a):return hashlib.sha256(a.tobytes()).hexdigest()
def luma(a):return a.astype(float)@np.array([.2126,.7152,.0722])
try:
 c=json.loads((C/'receipt.json').read_bytes());f=json.loads((D/'filter-receipt.json').read_bytes());d=json.loads((D/'display-receipt.json').read_bytes())
 need(c['terminal']=='LOCALMART_XFX12_TRUE_LINEAR_GUIDES_CAPTURE_ONLY_RANGE_PENDING'and c['historicalNoisyOnDecodedSHA']==HISTRGB and c['import']['sourceFingerprint']=='5b7c871fb788d7977e2f216d32c168aabb9821dbc50b902e73b781f562023d92'and len(c['sourceActorSignature'])==12,'exact source capture')
 need(H(hist)==HISTPNG and rgbsha(rgb(hist))==HISTRGB and rgbsha(rgb(C/'A0-noisy.png'))==HISTRGB,'prior actual native ON and guide A0 exact')
 need(f['terminal']=='LOCALMART_XFX12_TRUE_OFFICIAL_GUIDED_FLOAT_ONLY'and f['captureReceiptSHA']==H(C/'receipt.json')and f['noClamp'] and f['cleanAuxFalse'] and all(z['valid'] and z['invalidComponents']==0 for z in f['range']),'official OIDN true HDR guides range valid, no clamp')
 need(d['terminal']=='LOCALMART_XFX12_TRUE_OFFICIAL_GUIDED_DISPLAY_READY'and d['filterReceiptSHA']==H(D/'filter-receipt.json')and d['captureReceiptSHA']==H(C/'receipt.json')and d['noRender'] and d['colorConfig']==c['captureColorConfig'],'exact display transform, no render')
 for name,h in d['imagesSHA'].items():need(H(D/name)==h,'actual PNG hash '+name)
 a,b,z=map(rgb,[D/'A0.png',D/'B-guided.png',D/'A1.png']);need(rgbsha(a)==HISTRGB and np.array_equal(a,z),'raw A0 prior exact and A1 pixel exact, no tolerance');need(not np.array_equal(a,b),'actual changed filtered RGB')
 A,B=map(luma,[a,b])
 flats={'ceiling':[280,15,390,54],'rearWall':[270,100,380,140],'floor':[280,295,375,345],'gondola':[520,240,595,285]}
 def noise(v):
  d0=np.r_[np.diff(v,axis=0).ravel(),np.diff(v,axis=1).ravel()];return float(np.median(np.abs(d0)))
 flat=[]
 for id,box in flats.items():
  x,y,X,Y=box;aa=A[y:Y,x:X];bb=B[y:Y,x:X];na,nb=noise(aa),noise(bb);need(na>=8,'predeclared noisy ROI eligibility')
  gain=1-nb/na;shift=abs(float(np.median(bb)-np.median(aa)));flat.append({'id':id,'boxXYXY':box,'A0NoiseDN':na,'BNoiseDN':nb,'reduction':gain,'medianLumaShiftDN':shift,'minimumReduction':.30,'strongReduction':gain>=.50,'pass':gain>=.30 and shift<=10})
 # Fixed fascia profile across same visible refrigerator bank detected from prior noisy B only.
 # Median across 240px rejects sampling noise while preserving horizontal geometric edges.
 edges=[]
 for id,pre,post,window in [('fridge-top-outer',[143,150],[156,162],[151,157]),('fridge-top-to-opening',[157,163],[167,172],[162,170])]:
  def metric(img):
   prof=np.median(img[:,170:410],axis=1);low=float(np.median(prof[pre[0]:pre[1]+1]));high=float(np.median(prof[post[0]:post[1]+1]));contrast=abs(high-low);need(contrast>0,'edge nonzero contrast')
   norm=(prof-low)/(high-low);w0,w1=window
   def cross(level):
    crosses=[]
    for k in range(w0,w1):
     if norm[k]<=level<=norm[k+1] and norm[k+1]>norm[k]:crosses.append(k+(level-norm[k])/(norm[k+1]-norm[k]))
    need(bool(crosses),'source edge threshold crossing available '+id)
    return min(crosses,key=lambda x:abs(x-(w0+w1)/2))
   c10,c50,c90=[cross(v)for v in (.1,.5,.9)];need(c90>=c10,'monotone endpoint edge width')
   return {'contrastDN':contrast,'locationPx':float(c50),'widthPx':float(c90-c10),'plateauDN':[low,high]}
  aa,bb=metric(A),metric(B);need(aa['contrastDN']>=15,'original edge eligible')
  shift=abs(aa['locationPx']-bb['locationPx']);ratio=bb['contrastDN']/aa['contrastDN'];growth=bb['widthPx']-aa['widthPx']
  edges.append({'id':id,'xSpan':[170,410],'preRows':pre,'postRows':post,'crossingWindow':window,'A0':aa,'B':bb,'contrastRatio':ratio,'edgeShiftPx':shift,'edgeWidthGrowthPx':growth,'pass':ratio>=.75 and bb['contrastDN']>=15 and shift<=2 and growth<=2})
 r.update(A0PriorExact=True,A0A1DecodedExact=True,filterReceiptSha=H(D/'filter-receipt.json'),captureReceiptSha=H(C/'receipt.json'),displayReceiptSha=H(D/'display-receipt.json'),flatRegions=flat,objectEdges=edges,minimumEachNoiseReduction=.30,minimumThreeNoiseReduction=.50,maxFlatMedianShiftDN=10,minimumEdgeContrastRetention=.75,maxEdgeShiftPx=2,maxEdgeWidthIncreasePx=2)
 need(all(q['pass']for q in flat) and sum(q['strongReduction']for q in flat)>=3 and all(q['pass']for q in edges),'fixed noise/edge/display preservation gates')
 r['terminal']='LOCALMART_XFX12_OFFICIAL_GUIDED_LOCAL_NOISE_EDGE_PASS_HUMAN_REVIEW_PENDING'
except Exception as e:r['error']=str(e)
O.write_text(json.dumps(r,indent=2)+'\n');print(r['terminal']);raise SystemExit(0 if r['terminal'].endswith('HUMAN_REVIEW_PENDING')else 2)
