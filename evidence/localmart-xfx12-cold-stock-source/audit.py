#!/usr/bin/env python3
"""Independent read-only local CG stock diagnostic. Does not establish actual inventory, load, refrigeration, or AAA."""
import json,hashlib,sys
from pathlib import Path as P
from PIL import Image
import numpy as np
H=lambda b:hashlib.sha256(b).hexdigest()
def need(x,m):
 if not x:raise ValueError(m)
D,M,O=map(P,sys.argv[1:]);need(not O.exists(),'fresh audit')
r={'terminal':'HOLD_LOCALMART_COLD_STOCK_LOCAL','qualityAdmission':False,'nativeAdmission':False,'physicalAdmission':False}
try:
 b=M.read_bytes();need(hashlib.sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest()=='35bab94ec7faffe59e5ca324d2dd72908e29de70','manifest exact')
 spec=json.loads(b);receipt=json.loads((D/'receipt.json').read_bytes());need(receipt['terminal']=='LOCALMART_XFX12_FICTIONAL_COLD_STOCK_LOCAL_RENDER_ONLY_REVIEW_PENDING','actual render terminal')
 stock=receipt['stockScope'];need(stock['manifestGit']=='35bab94ec7faffe59e5ca324d2dd72908e29de70'and stock['actualTriangles']==10920 and len(stock['actualRows'])==126 and stock['sourceSupportWitnessCount']==630 and stock['sourceGeometryUnchanged']and stock['sameLightingAllArms']and not stock['nativeStockCountChanged']and not stock['nativePriceChanged'],'scope proof')
 need([v['stockMeshCount']for v in stock['phaseRows']]==[0,18,0]and all(v['sourceActorsExact']for v in stock['phaseRows']),'only B explicit new stock')
 expected={q['id']:q for q in spec['props']}
 for q in stock['actualRows']:
  v=expected.pop(q['id']);need(q['ownerFixtureId']==v['ownerFixtureId']and q['tier']==v['tier']and q['shape']==v['shape']and q['labelSRGB']==v['labelSRGB']and np.max(np.abs(np.array(q['actualBoundsM'])-np.array([v['minM'],v['maxM']])))<2e-6,'actual source-owned prop identity/bounds')
 need(not expected,'complete prop roster')
 frames={}
 for f in receipt['frames']:
  p=D/f['file'];need(H(p.read_bytes())==f['sha256'],'actual PNG exact');a=np.array(Image.open(p).convert('RGB'));need(a.shape==(360,640,3)and H(a.tobytes())==f['decodedRGBSHA'],'exact RGB frame profile');frames[f['phase']]=a
 a,b,z=[frames[k]for k in ('A0','B','A1')];need(np.array_equal(a,z)and H(a.tobytes())=='3b533057e062f5739949c6a7b984dbe6defb0fb9179db4636ff30e99242defd9','historical ON and rollback exact')
 # source projection only: fixed camera 640x360, horizontal sensor width36 lens28; no B-derived targeting.
 e=np.array([-.187,-2.8,1.620]);f=np.array([.365,4.25,1.130])-e;f/=np.linalg.norm(f);right=np.cross(f,[0,0,1]);right/=np.linalg.norm(right);up=np.cross(right,f)
 def project(p):
  v=np.array(p)-e;return np.array([320+320*(v@right)/(v@f)/(18/28),180-320*(v@up)/(v@f)/(18/28)])
 changed=np.max(np.abs(a.astype(int)-b.astype(int)),axis=2);c0=np.ptp(a.astype(int),axis=2);c1=np.ptp(b.astype(int),axis=2)
 stats=[]
 for owner in sorted({q['ownerFixtureId']for q in spec['props']}):
  mask=np.zeros((360,640),bool)
  for q in spec['props']:
   if q['ownerFixtureId']!=owner or q['id']not in spec['rawVisibleCenterIds']:continue
   lo,hi=q['minM'],q['maxM'];ps=np.array([project([x,y,z])for x in (lo[0],hi[0])for y in (lo[1],hi[1])for z in (lo[2],hi[2])]);x0,y0=np.floor(ps.min(axis=0)).astype(int);x1,y1=np.ceil(ps.max(axis=0)).astype(int);need(0<=x0<x1<=640 and 0<=y0<y1<=360,'source projected box viewport')
   mask[y0:y1,x0:x1]=True
  n=int(mask.sum());need(n>=40,'owner projected visual eligibility');signal=float(np.mean(changed[mask]>=20));gain=float(np.mean(c1[mask]>=25)-np.mean(c0[mask]>=25))
  stats.append({'owner':owner,'sourceProjectedPixels':n,'changedAtLeast20DNFraction':signal,'chroma25DNFractionGain':gain,'pass':signal>=.25 and gain>=.05})
 r.update(sourceProjectedOwnerMetrics=stats,A0A1Exact=True,actualStockTriangles=10920,stockCount=126,scope='coarse source-projected visible color/identity signal only; no pixel-exact claim outside stock for shadows/indirect light, no denoise or retune; independent human appearance review required')
 need(sum(q['pass']for q in stats)>=4,'4/6 source owners coarse merchandise signal')
 r['terminal']='LOCALMART_COLD_STOCK_SOURCE_PROJECTED_LOCAL_SIGNAL_PASS_HUMAN_REVIEW_PENDING'
except Exception as e:r['error']=str(e)
O.write_text(json.dumps(r,indent=2)+'\n');print(r['terminal']);raise SystemExit(0 if r['terminal'].endswith('HUMAN_REVIEW_PENDING')else 2)
