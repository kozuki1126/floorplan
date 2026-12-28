#!/usr/bin/env python3
"""Read-only already captured East offline guided image diagnostics after strict final HOLD. No admission."""
import json,hashlib,numpy as np
from pathlib import Path
from PIL import Image
P=Path;C=P('/tmp/east-court-linear-guide-capture-v1');O=P('/tmp/east-court-offline-guided-v1')
def sha(b):return hashlib.sha256(b).hexdigest()
def exact(p,h):
 b=p.read_bytes();assert sha(b)==h,p;return b
c=json.loads(exact(C/'receipt.json','e29fa536680b556a6805f43153d5ff63eddc02530d7830653921e49154dc1880'))
f=json.loads(exact(O/'filter-receipt.json','c6ae310c39cc92676d29921c4650a70b48d76ef681aadc89d2b580e6f3a3d4d7'))
d=json.loads(exact(O/'display-receipt.json','3990c31c406903db3e76b37ddc82aab626262d867c443e854bf6e9ee5c547816'))
err=exact(P('/tmp/east-court-offline-guided-final-v1.log'),'e8848db3396e5cb44d70a82abb6856f940609799002c0bb5c446937369f87f82')
assert b'AgX bridge raw original RGB exact and B changes'in err and c['terminal']=='EAST_COURT_LINEAR_GUIDES_CAPTURE_PASS_ONLY'and f['terminal']=='EAST_OFFLINE_TRUE_GUIDED_FLOAT_PASS_ONLY'and d['terminal']=='EAST_OFFLINE_TRUE_GUIDED_DISPLAY_READY'
source=exact(P('/tmp/render_east_court_linear_guides_v1.py'),'f76ab7258d46a6fec0c5de0c3e31ed0de93309b01dd0359f03b03ba9dfe63369')
assert b"return 0 if report['terminal']=='EAST_COURT_NATIVE_OIDN_NOISE_SCREENING_PASS_VISUAL_REVIEW_PENDING'else 2"in source
def im(p,h):
 exact(p,h);a=np.asarray(Image.open(p));assert a.shape==(360,640,3)and a.dtype==np.uint8;return a.astype(np.float64)
frames={v['arm']:v for v in c['frames']}
A=im(C/'A0-raw.png',frames['A0-raw']['pngSha256']);A1=im(C/'A1-raw.png',frames['A1-raw']['pngSha256']);R=im(C/'R-raw128.png',frames['R-raw128']['pngSha256'])
Q=im(O/'A0.png',d['imagesSHA']['A0.png']);Q1=im(O/'A1.png',d['imagesSHA']['A1.png']);B=im(O/'B-guided.png',d['imagesSHA']['B-guided.png'])
assert np.array_equal(A,A1)and np.array_equal(Q,Q1)and not np.array_equal(A,Q)and not np.array_equal(Q,B)
def diff(x,y):
 z=x-y;u,n=np.unique(z,return_counts=True);return {'changedPixels':int(np.any(z!=0,axis=2).sum()),'maxAbsDN':float(np.abs(z).max()),'MAE':float(np.abs(z).mean()),'signedChannelMean':z.mean((0,1)).tolist(),'signedChannelHistogram':{str(int(k)):int(v)for k,v in zip(u,n)}}
def roi(v,b):x,y,X,Y=b;return v[y:Y,x:X]
def mae(v,r):return float(np.abs(v-r).mean())
def rms(v,r):return float(np.sqrt(np.mean((v-r)**2)))
def blur(v):return sum(v[y:y+v.shape[0]-2,x:x+v.shape[1]-2]for x in range(3)for y in range(3))/9
def edge(v):q=blur(v)@np.array([.2126,.7152,.0722]);return float(np.abs(np.diff(q,axis=0)).mean()+np.abs(np.diff(q,axis=1)).mean())
result={}
for label,AA in [('renderRaw',A),('displayBridgeRaw',Q)]:
 o={'wholeFrame':{'A0MAE':mae(AA,R),'BMAE':mae(B,R),'ratio':mae(B,R)/mae(AA,R)},'flat':{},'edge':{},'window':[]}
 for k,box in c['preregisteredROIs']['flatHalfOpenXY'].items():
  v,w,r=[roi(x,box)for x in [AA,B,R]];o['flat'][k]={'RMSEratio':rms(w,r)/rms(v,r),'meanDrift':float(max(abs(w.mean((0,1))-r.mean((0,1)))))}
 for k,box in c['preregisteredROIs']['edgeHalfOpenXY'].items():
  v,w,r=[roi(x,box)for x in [AA,B,R]];o['edge'][k]={'edgeEnergyRatio':edge(w)/edge(r),'MAEratio':mae(w,r)/mae(v,r)}
 for q in c['fixedPreRenderLowresMasks']:
  if not q['eligible']:continue
  x,y=q['center'];v,w,r=[roi(z,[x-1,y-1,x+2,y+2])for z in [AA,B,R]]
  old=float(max(abs(v.mean((0,1))-r.mean((0,1)))));new=float(max(abs(w.mean((0,1))-r.mean((0,1)))))
  o['window'].append({'center':[x,y],'role':q['contextRole'],'A0MaxMeanError':old,'BMaxMeanError':new,'nonWorseObservation':new<=old})
 result[label]=o
out={'terminal':'EAST_OFFLINE_TRUE_GUIDED_STRICT_HOLD_DIAGNOSTIC_ONLY','originalFinalFailureExact':True,'captureTerminalExitDisagreementStaticReturnLabel':True,'captureExitObservedByParent':2,'filterExitObservedByParent':0,'finalExitObservedByParent':1,'bridgeA0A1Exact':True,'captureA0A1Exact':True,'bridgeRawVsActualRaw':diff(Q,A),'BVsBridgeRaw':diff(B,Q),'unchangedROIObservations':result,'noNewRender':True,'noFilter':True,'noThresholdChange':True,'referenceNotGroundTruth':True,'qualityAdmission':False,'opticalAdmission':False,'videoAdmission':False,'note':'Read-only diagnostic after failed upstream exact RGB route. No final admission or gate reclassification. Window errors remain worse in multiple fixed low-wall samples even when using original render raw.'}
print(json.dumps(out,indent=2,allow_nan=False))
