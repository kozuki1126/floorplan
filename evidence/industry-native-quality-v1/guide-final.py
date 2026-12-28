"""Separate YORU actual guided quality diagnostic. Strict A0/A1 and source-owner controls; no general quality adoption."""
import sys,hashlib,json
import numpy as np
from PIL import Image
from pathlib import Path
C,O,S=map(Path,sys.argv[1:4]);capsha,s64sha=sys.argv[4:];H=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
def need(v,m):
 if not v:raise ValueError(m)
def read(p,h=None):
 if h:need(H(p)==h,'exact receipt/file '+str(p))
 return json.loads(p.read_text())
def rgb(p,h=None):
 if h:need(H(p)==h,'PNG hash '+str(p))
 a=np.asarray(Image.open(p));need(a.shape==(360,640,3)and a.dtype==np.uint8,'true RGB8 image');return a
r={'terminal':'HOLD_YORU_OFFICIAL_GUIDED_VISUAL_SCREEN','qualityAdmission':False,'rendererAdmission':False,'videoAdmission':False,'captureReceiptSHA':capsha,'samplingReceiptSHA':s64sha,'referenceScope':'source-identical native raw64 seed17, correlated higher-sample reference only, not physical truth or independent variance'}
try:
 c=read(C/'receipt.json',capsha);s=read(S/'receipt.json',s64sha);f=read(O/'filter-receipt.json');d=read(O/'display-receipt.json')
 need(c['terminal']=='YORU_TRUE_LINEAR_GUIDES_CAPTURE_ONLY_RANGE_PENDING'and s['terminal']=='YORU_NATIVE_S64_PREVIEW_CONTROL_PASS_NO_NOISE_ADMISSION'and s['A0A1DecodedExact']and c['import']['sourceFingerprint']==s['import']['sourceFingerprint']=='ac378e46d980fcd6f18669ed293490a4551edc7eafec28ddfa072595f3ba29e3','source + controls exact')
 need(f['terminal']=='YORU_TRUE_OFFICIAL_GUIDED_FLOAT_ONLY'and f['captureReceiptSHA']==capsha and d['terminal']=='YORU_TRUE_OFFICIAL_GUIDED_DISPLAY_READY'and d['filterReceiptSHA']==H(O/'filter-receipt.json')and d['captureReceiptSHA']==capsha,'official filter/display lineage')
 A,B,A1=[rgb(O/x,d['imagesSHA'][x])for x in ('A0.png','B-guided.png','A1.png')]
 direct=rgb(C/'A0-raw.png',c['frames'][0]['sha256']);need(hashlib.sha256(direct.tobytes()).hexdigest()=='12e92e15594e3226896cd640dc2c4c1011d838700a04f4947f5a67d8160d4300','historical direct raw exact')
 need(np.array_equal(A,A1)and not np.array_equal(A,B),'same AgX bridge A0/A1 decoded exact and candidate actual changed')
 diff=np.abs(A.astype(np.int16)-direct.astype(np.int16));r['sameRouteHistoricalDifference']={'maxDN':int(diff.max()),'changedComponents':int((diff>0).sum()),'meanAbsDN':float(diff.mean()),'historicalExactClaim':False}
 # Separate experiment, predeclared quantized display bridge bound; original East/café strict HOLD unchanged.
 need(diff.max()<=2,'AgX display bridge bounded <=2DN, independent route')
 row=next(z for z in s['frames']if z['id']=='B64-raw-seed17-preview');R=rgb(S/row['file'],row['sha256'])
 masks=s['samplingSourceMasks'];need(set(masks)==set(c['fixedROIs'])and all(masks[k]['box']==p['box']and masks[k]['kind']==p['kind'] for k,p in c['fixedROIs'].items()),'fixed source masks exact')
 A,B,R=(x.astype(float)for x in (A,B,R))
 def mae(a,b):return float(np.mean(abs(a-b)))
 def rms(a,b):return float(np.sqrt(np.mean((a-b)**2)))
 def energy(v):
  z=sum(v[y:y+v.shape[0]-2,x:x+v.shape[1]-2]for y in range(3)for x in range(3))/9
  l=z@np.array([.2126,.7152,.0722]);return float(np.mean(abs(np.diff(l,axis=0)))+np.mean(abs(np.diff(l,axis=1))))
 thresholds={'wholeMAEratioMax':.8,'flatRMSEratioMax':.75,'meanDNmax':3,'edgeEnergyRatioMinMax':[.8,1.25],'edgeMAEratioMax':1,'highlightP95DriftDNmax':3,'clipFractionIncreaseMax':0.001}
 r['thresholds']=thresholds;r['whole']={'A0MAE':mae(A,R),'BMAE':mae(B,R),'pass':mae(B,R)<=.8*mae(A,R)}
 rows={}
 for k,p in masks.items():
  x0,y0,x1,y1=p['box'];a,b,ref=[v[y0:y1,x0:x1]for v in (A,B,R)]
  drift=float(max(abs(b.mean((0,1))-ref.mean((0,1)))));clip=float(((b>=250).all(2)).mean()-((ref>=250).all(2)).mean());ea,eb,er=energy(a),energy(b),energy(ref);ratio=eb/max(er,1e-9)
  z={'sourceOwnerEligible':p['pass'],'kind':p['kind'],'meanDriftMaxDN':drift,'clipIncrease':clip,'A0RMSE':rms(a,ref),'BRMSE':rms(b,ref),'edgeEnergyBRefRatio':ratio,'A0MAE':mae(a,ref),'BMAE':mae(b,ref)}
  ok=p['pass']and drift<=3 and clip<=.001
  if p['kind']=='flat':ok=ok and z['BRMSE']<=.75*z['A0RMSE']
  if p['kind'] in ('edge','detail'):ok=ok and .8<=ratio<=1.25 and z['BMAE']<=z['A0MAE']
  if p['kind']=='highlight':
   z['highlightP95DriftDN']=float(max(abs(np.percentile(b,95,axis=(0,1))-np.percentile(ref,95,axis=(0,1)))));ok=ok and z['highlightP95DriftDN']<=3
  z['pass']=bool(ok);rows[k]=z
 r['roles']=rows
 if r['whole']['pass'] and all(z['pass']for z in rows.values()):r['terminal']='YORU_OFFICIAL_GUIDED_LOCAL_SCREEN_PASS_WHOLE_VISUAL_HOLD'
except Exception as e:r['error']=str(e)
with (O/'final-comparison.json').open('x')as f:json.dump(r,f,indent=2,allow_nan=False);f.write('\n')
print(r['terminal']);sys.exit(0 if r['terminal'].startswith('YORU_')else 2)
