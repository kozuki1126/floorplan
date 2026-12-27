"""E grain prereg pin and actual comparison. No image edits. 
python E_grain_audit.py pin HIST_RECEIPT OUT_PIN  # after exact old E24 still completes, before B
python E_grain_audit.py compare PIN A0 [B [A1]]
"""
import sys,json,hashlib,numpy as np
from pathlib import Path
from PIL import Image
H=lambda p:hashlib.sha256(Path(p).read_bytes()).hexdigest()
P="56557e6d7ec132e4b7744a74bdb7d9809b0d6b497296b19385f3abde2b19d8e7";G="6782ae7ed6a2d078a909d5c4643b121db113d3b051bd04253dc61006e9e5a663";R="289606bb20c70222c0e6f9483f55e2410cb81e82c2301d217f0b5feb8dfe3805";S="5f91919a1f521f278ffd1884312b42e60b7ec61443425ece92e3ef1e1335075c"
FLAT={"ceiling":[330,40,430,100],"greenWall":[100,180,220,290],"floor":[400,420,540,500]}
EDGE={"leftGreenInner":[288,150,318,270],"rightGreenInner":[580,145,610,300],"leftWindowFrame":[10,235,45,330],"checkoutRightSilhouette":[365,310,397,390]}
THRESH={"madRatioMax":.8,"meanDeltaAbsMax":3,"highlightsGt250Max":.01,"edgeLocationDeltaPxMax":1,"edgeSignedGradientMagnitudeRatioMin":.8}
def pixels(p):
 x=np.asarray(Image.open(p).convert('RGB'));assert x.shape==(540,960,3);return x
def stats(im):
 l=im.astype(np.float64)@np.array([.2126,.7152,.0722]);flat={};edge={}
 for k,(x0,y0,x1,y1) in FLAT.items():
  q=l[y0:y1,x0:x1];hp=q[1:-1,1:-1]-(q[:-2,1:-1]+q[2:,1:-1]+q[1:-1,:-2]+q[1:-1,2:])/4
  median=np.median(hp);flat[k]={'mean':float(q.mean()),'highPassRobustMAD':float(1.4826*np.median(abs(hp-median))),'highlightsGt250Fraction':float((q>250).mean())}
 for k,(x0,y0,x1,y1) in EDGE.items():
  q=np.median(l[y0:y1,x0:x1],axis=0);d=np.diff(q);i=int(np.argmax(abs(d)))
  edge[k]={'locationPx':x0+i,'signedGradientDN':float(d[i]),'profile':q.tolist()}
 return {'flat':flat,'edge':edge}
def old_receipt(hist):
 r=json.load(open(hist));h=r['header'];assert r['terminal']=='PARTIAL_CHECKPOINT' and len(r['frames'])==1 and r['frames'][0]['frame']==1
 assert [h[k] for k in ('projectSHA','glbSHA','rawReceiptSHA','scriptSHA')]==[P,G,R,S]
 assert h['samples']==24 and h['resolution']==[960,540] and h['denoise'] is False and h['renderer']=='4.3.2'
 f=r['frames'][0];assert f['timeSeconds']==5.4 and f['sourceFingerprintUnchanged'] and H(hist.parent/f['file'])==f['sha256']
 return r
def pin():
 hist=Path(sys.argv[2]).resolve();out=Path(sys.argv[3]);assert not out.exists()
 r=old_receipt(hist);h=r['header'];f=hist.parent/r['frames'][0]['file'];x=pixels(f);v=stats(x)
 # No checkout silhouette is permitted to contaminate inherited flat patch or edge controls.
 hits=h['nativeCheckoutLowerImageFirstHitSamples']
 for xx,yy in hits:
  assert not any(x0<=xx<x1 and y0<=yy<y1 for x0,y0,x1,y1 in list(FLAT.values())+[v for k,v in EDGE.items() if k!='checkoutRightSilhouette']),("E checkout intersects prereg ROI HOLD",xx,yy)
 assert all(q['highPassRobustMAD']>0 for q in v['flat'].values())
 assert all(abs(q['signedGradientDN'])>5 for q in v['edge'].values())
 p={"scope":"E_GRAIN24_64_FIXED_SAMPLE_ONLY_PREREG","historicalReceiptPath":str(hist),"historicalReceiptSHA":H(hist),"historicalImageSHA":H(f),"historicalProjectSHA":P,"historicalGLBSHA":G,"historicalRawSHA":R,"historicalSourceFingerprint":h['sourceFingerprint'],"historicalRawTimingSeconds":r['frames'][0]['elapsedSeconds'],"flatROIs":FLAT,"edgeROIs":EDGE,"thresholds":THRESH,"historicalStats":v,"visualReviewOfFlatROIsRequiredBeforeB":True}
 out.write_text(json.dumps(p,indent=2)+'\n');print(json.dumps(p,indent=2))
def compare():
 p=Path(sys.argv[2]);d=json.load(open(p));hist=Path(d['historicalReceiptPath']);r=old_receipt(hist);old=pixels(hist.parent/r['frames'][0]['file'])
 assert d['historicalReceiptSHA']==H(hist) and d['historicalImageSHA']==r['frames'][0]['sha256'] and d['flatROIs']==FLAT and d['edgeROIs']==EDGE and d['thresholds']==THRESH and d['historicalStats']==stats(old)
 dirs=[Path(x) for x in sys.argv[3:]];assert 1<=len(dirs)<=3
 ims=[];arms=[]
 for i,q in enumerate(dirs):
  a=json.load(open(q/'grain-receipt.json'));w=json.load(open(q/'walkthrough-receipt.json'));h=w['header'];f=q/'frame-000001.png'
  assert a['terminal']=='PASS_E_GRAIN_TECHNICAL_SINGLE_ARM' and a['mode']==['A0','B','A1'][i] and a['targetSamples']==[24,64,24][i] and a['historicalPinSHA']==H(p)
  assert H(f)==a['actualImageSHA']==w['frames'][0]['sha256'] and H(q/'walkthrough-receipt.json')==a['actualReceiptSHA']
  assert a['sourceSupplementaryInitial']==a['sourceSupplementaryFinal'] and a['sourceGLBSHA']==G
  for k,v in r['header'].items():
   if k!='samples':assert h[k]==v,k
  assert w['frames'][0]['camera']==r['frames'][0]['camera'];ims.append(pixels(f));arms.append(a)
 assert np.array_equal(ims[0],old),"old E/A0 decoded RGB mismatch"
 out={"terminal":"PASS_INTERMEDIATE","oldA0ExactRGB":True,"sourceGLBSHA":G,"timingsSeconds":[a['frameElapsedSeconds'] for a in arms],"visualReview":"PENDING"}
 if len(ims)>=2:
  assert arms[0]['sourceSupplementaryInitial']==arms[1]['sourceSupplementaryInitial']
  b=stats(ims[1]);x=d['historicalStats'];checks={}
  for k,q in x['flat'].items():
   z=b['flat'][k];ratio=z['highPassRobustMAD']/q['highPassRobustMAD'];mean=z['mean']-q['mean']
   checks[k]={"A0":q,"B64":z,"MADRatio":ratio,"meanDelta":mean,"pass":ratio<=THRESH['madRatioMax'] and abs(mean)<=THRESH['meanDeltaAbsMax'] and z['highlightsGt250Fraction']<THRESH['highlightsGt250Max']}
  edge={}
  for k,q in x['edge'].items():
   z=b['edge'][k];ratio=abs(z['signedGradientDN']/q['signedGradientDN']);delta=z['locationPx']-q['locationPx']
   edge[k]={"A0":q,"B64":z,"gradientRatio":ratio,"locationDelta":delta,"pass":ratio>=THRESH['edgeSignedGradientMagnitudeRatioMin'] and abs(delta)<=THRESH['edgeLocationDeltaPxMax'] and z['signedGradientDN']*q['signedGradientDN']>0}
  out.update({"flat":checks,"edge":edge,"noiseEdgePass":all(v['pass'] for v in list(checks.values())+list(edge.values()))})
  if not out['noiseEdgePass']:out['terminal']='HOLD_E_GRAIN_NOISE_OR_EDGE';print(json.dumps(out,indent=2));sys.exit(2)
 if len(ims)==3:
  assert arms[0]['sourceSupplementaryInitial']==arms[2]['sourceSupplementaryInitial'] and np.array_equal(ims[0],ims[2]),"A0/A1 source or RGB restoration HOLD"
  out.update({"A0A1ExactRGB":True,"terminal":"PASS_E_64SPP_GRAIN_DIAGNOSTIC_ONLY","scope":"sampling only, encoded luma proxies, no photometry or overall quality approval"})
 print(json.dumps(out,indent=2))
def compare_historical():
 p=Path(sys.argv[2]);assert H(p)=="32d2fcc0ea89f6561683fca7792b5414bdbe978b0abd4e931712acfd1e5faf45";d=json.load(open(p));hist=Path(d['historicalReceiptPath']);r=old_receipt(hist);old=pixels(hist.parent/r['frames'][0]['file'])
 assert d['historicalReceiptSHA']==H(hist) and d['historicalImageSHA']==r['frames'][0]['sha256'] and d['flatROIs']==FLAT and d['edgeROIs']==EDGE and d['thresholds']==THRESH and d['historicalStats']==stats(old)
 dirs=[Path(x) for x in sys.argv[3:]];assert 1<=len(dirs)<=2
 ims=[];arms=[]
 for i,q in enumerate(dirs):
  a=json.load(open(q/'grain-receipt.json'));w=json.load(open(q/'walkthrough-receipt.json'));h=w['header'];f=q/'frame-000001.png'
  assert a['terminal']=='PASS_E_GRAIN_TECHNICAL_SINGLE_ARM' and a['mode']==['B','A1'][i] and a['targetSamples']==[64,24][i] and a['historicalPinSHA']==H(p)
  assert H(f)==a['actualImageSHA']==w['frames'][0]['sha256'] and H(q/'walkthrough-receipt.json')==a['actualReceiptSHA']
  assert a['sourceSupplementaryInitial']==a['sourceSupplementaryFinal'] and a['sourceGLBSHA']==G
  for k,v in r['header'].items():
   if k!='samples':assert h[k]==v,k
  assert w['frames'][0]['camera']==r['frames'][0]['camera'];ims.append(pixels(f));arms.append(a)
 b=stats(ims[0]);x=d['historicalStats'];checks={}
 for k,q in x['flat'].items():
  z=b['flat'][k];ratio=z['highPassRobustMAD']/q['highPassRobustMAD'];mean=z['mean']-q['mean']
  checks[k]={"A0":q,"B64":z,"MADRatio":ratio,"meanDelta":mean,"pass":ratio<=THRESH['madRatioMax'] and abs(mean)<=THRESH['meanDeltaAbsMax'] and z['highlightsGt250Fraction']<THRESH['highlightsGt250Max']}
 edge={}
 for k,q in x['edge'].items():
  z=b['edge'][k];ratio=abs(z['signedGradientDN']/q['signedGradientDN']);delta=z['locationPx']-q['locationPx']
  edge[k]={"A0":q,"B64":z,"gradientRatio":ratio,"locationDelta":delta,"pass":ratio>=THRESH['edgeSignedGradientMagnitudeRatioMin'] and abs(delta)<=THRESH['edgeLocationDeltaPxMax'] and z['signedGradientDN']*q['signedGradientDN']>0}
 out={"terminal":"PASS_B64_HISTORICAL_COMPARISON_RESTORATION_PENDING","A0":"pinned historical actual E24 (not freshly rendered)","sourceGLBSHA":G,"flat":checks,"edge":edge,"noiseEdgePass":all(v['pass'] for v in list(checks.values())+list(edge.values())),"timingsSeconds":[r['frames'][0]['elapsedSeconds']]+[a['frameElapsedSeconds'] for a in arms],"visualReview":"PENDING"}
 if not out['noiseEdgePass']:out['terminal']='HOLD_E_GRAIN_NOISE_OR_EDGE';print(json.dumps(out,indent=2));sys.exit(2)
 if len(ims)==2:
  assert arms[0]['sourceSupplementaryInitial']==arms[1]['sourceSupplementaryInitial'] and np.array_equal(old,ims[1]),"historical A0/A1 source or RGB restoration HOLD"
  out.update({"historicalA0A1ExactRGB":True,"terminal":"PASS_E_64SPP_GRAIN_DIAGNOSTIC_ONLY","scope":"sampling only, encoded luma proxies, no physical or overall quality approval"})
 print(json.dumps(out,indent=2))
if sys.argv[1]=='pin':pin()
elif sys.argv[1]=='compare-historical':compare_historical()
else:assert sys.argv[1]=='compare';compare()
