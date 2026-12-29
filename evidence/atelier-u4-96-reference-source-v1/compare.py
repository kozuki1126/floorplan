"""Compare already completed matched raw/filter against independent same-source96; HOLD never overridden."""
import json,hashlib
import numpy as np
from PIL import Image
from pathlib import Path as P
O=P('/tmp/atelier-u4-96-reference-actual-v1');M=P('/tmp/atelier-u4-guided-matched-actual-v1');G=P('/tmp/atelier-u4-guide-actual-v1');F=P('/tmp/atelier-u4-guide-source-v1/roi-freeze.json')
H=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
old=json.loads((M/'local-audit.json').read_text());assert old['terminal']=='HOLD_U4_GUIDED_LOCAL_GATE'
assert H(F)=='d2f1988212f8bb28d2015ce591679a6b7b246ce68719203f3f537c05478b5218'
d=json.loads((O/'display-reference.json').read_text());assert d['terminal']=='CAPTURED_SAME_MATCHED_PATH_FIXED96_REFERENCE_ONLY'and d['pngSHA']==H(O/'reference96-replay.png')and d['config']==json.loads((M/'display-B-A1.json').read_text())['config']
def png(p):
 q=Image.open(p);assert q.size==(640,360)and q.mode=='RGB';return np.asarray(q).astype(float)
def pfm(p):
 b=p.read_bytes().split(b'\n',3);assert b[:3]==[b'PF',b'640 360',b'-1.0'];return np.frombuffer(b[3],dtype='<f4').reshape(360,640,3)[::-1].astype(float)
pa,pb,pr=map(png,(M/'A0-replay.png',M/'B-guided.png',O/'reference96-replay.png'))
la,lb,lr=map(pfm,(M/'beauty.pfm',M/'B-guided.pfm',O/'reference96.pfm'))
f=json.loads(F.read_text());z=np.load(G/'U4-B-owners.npz',allow_pickle=False);owner=z['candidate'];roles=z['roles'].tolist();assert hashlib.sha256(owner.tobytes()).hexdigest()==f['ownerSha']
def rmse(a,b):return float(np.sqrt(np.mean((a-b)**2)))
def result(m):
 v={}
 for k,a,b,r in [('displayRGB',pa,pb,pr),('linearRGB',la,lb,lr)]:
  x,y=rmse(a[m],r[m]),rmse(b[m],r[m]);v[k]={'A0RMSE':x,'BRMSE':y,'ratioBtoA0':y/x if x else None,'A0MeanDelta':float((a[m]-r[m]).mean()),'BMeanDelta':float((b[m]-r[m]).mean())}
 return v
rois={}
for k,r in f['roi'].items():
 x0,y0,x1,y1=r['rect'];m=np.zeros((360,640),bool);m[y0:y1,x0:x1]=True;rois[k]=result(m)
controls={}
for k,pred in [('floor',lambda r:r=='Shell_Floor'),('ceiling',lambda r:r.startswith('ceiling-')),('wall',lambda r:r.startswith('wall-')),('mirror',lambda r:r=='fx-atelier-mirror'),('cloth',lambda r:r.startswith('CG_ONLY_ATELIER_')and r.endswith('_cloth')),('rack',lambda r:r.startswith('fx-atelier-')and ('left'in r or'right'in r))]:
 m=np.isin(owner,[i+1 for i,r in enumerate(roles)if pred(r)]);controls[k]=result(m)
g={'allROIReferenceRMSEImproves':all(v['displayRGB']['ratioBtoA0'] is not None and v['displayRGB']['ratioBtoA0']<=1 for v in rois.values()),'allControlsReferenceRMSEWithin5pct':all(v['displayRGB']['ratioBtoA0'] is not None and v['displayRGB']['ratioBtoA0']<=1.05 for v in controls.values())}
r={'terminal':'REFERENCE_ONLY_COMPARISON_PRIOR_LOCAL_HOLD_RETAINED','gates':g,'rois':rois,'controls':controls,'priorLocalHOLD':True,'noQualityAdmission':True,'singleSeed96ReferenceNotGroundTruth':True,'historicalRenderParityHOLD':True}
(O/'reference-comparison.json').write_text(json.dumps(r,indent=2)+'\n');print(json.dumps(r,indent=2))
