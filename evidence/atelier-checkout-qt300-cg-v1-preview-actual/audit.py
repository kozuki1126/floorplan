# QT300 actual A0/B/A1 independent read-only audit; no rendering.
import json,hashlib,pathlib
from PIL import Image
import numpy as np
from numpy.lib.stride_tricks import sliding_window_view
P=pathlib.Path('/tmp/atelier-checkout-qt300-cg-v1-preview-actual')
H=lambda b:hashlib.sha256(b).hexdigest()
receipt=(P/'receipt.json').read_bytes();j=json.loads(receipt);p=j['preflight']
def gitread(q,expected):
 b=pathlib.Path(q).read_bytes();assert hashlib.sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest()==expected;return json.loads(b)
raw=gitread('/tmp/atelier-checkout-qt300-cg-v1/actual.json','7e78a1765e61afe2db4b33e97e90ca854d9d98e3')
v6=gitread('/tmp/atelier-facility-entry-checkout-v6/actual.json','f252b26804131b9bd30b03c065dd97280e6a78b1')
out={'terminal':'PROVISIONAL_INCOMPLETE' if not j['terminal'].startswith('CAPTURED') else 'MEASURED_THREE_ACTUAL_STILLS_PENDING_VISUAL_REVIEW','sourceTerminal':j['terminal'],'receiptSHA256':H(receipt),'frames':[],'masks':[],'qualityAdmission':False,'videoAdmission':False,'method':'RGB8 decoded exact A0/A1. Owner NPZ full role counts independently recomputed. Single-image luma high-frequency residual vs 3x3 median in eroded owner masks is descriptive, not noise variance; B difference outside candidate may include physical shading and sampling.'}
roles=None;M={}
def mask(name,w):
 global roles
 mb=(P/(name+'-owner.npz')).read_bytes();assert H(mb)==w['maskSHA']
 with np.load(P/(name+'-owner.npz'),allow_pickle=False)as z:m=z['owner'];labels=z['roles'].tolist()
 assert m.shape==(360,640) and m.dtype==np.uint16 and len(set(labels))==len(labels)
 if roles is None:roles=labels
 assert roles==labels
 count={r:int(np.count_nonzero(m==k+1))for k,r in enumerate(roles)}
 assert count==w['perRole'] and sum(count.values())+int((m==0).sum())==230400
 groups={'floor':count.get('Shell_Floor',0),'wall':sum(v for k,v in count.items()if k.startswith('wall-atelier-')),'checkout':count.get('fx-atelier-checkout',0),'device':sum(v for k,v in count.items()if k.startswith('CG_ONLY_QT300::')),'screen':count.get('CG_ONLY_QT300::Inactive touch screen surface',0),'outerGlass':sum(count.get(k,0)for k in('opening-atelier-left-glass','opening-atelier-right-glass')),'unknown':int((m==0).sum())}
 assert groups['floor']>=1000 and groups['wall']>=1000 and groups['outerGlass']==groups['unknown']==0
 M[name]=m
 out['masks'].append(dict(name=name,sha256=H(mb),groups=groups,groupPct={k:v/230400*100 for k,v in groups.items()},perRole=count))
for name,key in [('A0','A0'),('B','B'),('A3-control','A3'),('B3-control','B3')]:mask(name,p[key])
if 'A1Mask'in j:mask('A1',j['A1Mask'])
A=M['A0'];B=M['B'];changed=A!=B
deviceids=[i+1 for i,k in enumerate(roles)if k.startswith('CG_ONLY_QT300::')];dev=np.isin(B,deviceids);screen=B==(roles.index('CG_ONLY_QT300::Inactive touch screen surface')+1)
assert np.array_equal(M['A3-control'],M['B3-control']) and np.array_equal(changed,dev) and int(dev.sum())==p['devicePixels']>=2000 and int(screen.sum())==p['screenPixels']>=500 and int((B==roles.index('fx-atelier-checkout')+1).sum())>=11520
if 'A1'in M:assert np.array_equal(A,M['A1'])
out['maskGate']=dict(A3NegativeExact=True,changedPixels=int(changed.sum()),devicePixels=int(dev.sum()),screenPixels=int(screen.sum()),A1Exact=None if 'A1'not in M else True)
dist=[];n=0
for arm in ('A','B'):
 for ident in ('A3','C1'):
  src=next(x for x in v6['rows']if x['id']==ident);new=next(x for x in raw['views']if x['id']==ident)
  delta={x['index']:x['after']for x in new['changes']}if arm=='B'else {}
  hits=p['actualSourceRays'+arm][ident];assert len(hits)==531
  for i,(h,q)in enumerate(zip(hits,src['rays'])):
   expect=delta.get(i,q['hit']);assert h['owner']==expect['role'];dist.append(abs(h['distanceM']-expect['distance']));n+=1
assert n==2124 and max(dist)<=2e-5
sd=[]
for a,b in zip(p['support'],raw['supportProbes']):
 assert a['down']['owner']==b['down']['role']=='fx-atelier-checkout' and a['up']['owner']==b['up']['role']
 sd.extend([abs(a['down']['distanceM']-b['down']['distance']),abs(a['up']['distanceM']-b['up']['distance'])])
assert len(sd)==18 and max(sd)<=2e-5
bounds=np.asarray(p['device']['worldBounds']);expect=np.asarray(raw['projection']['worldBounds']);assert p['device']['triangles']==1020 and np.max(abs(bounds-expect))<=2e-5
for k in ('front','back'):
 q=p['device'][k];w=raw['frontBack'][k];assert q['owner']==w['role'] and abs(q['distanceM']-w['distance'])<=2e-5
out['sourceCross']=dict(rayCount=n,maxRayDistanceErrorM=max(dist),supportRayCount=len(sd),maxSupportDistanceErrorM=max(sd),deviceTriangles=p['device']['triangles'],maxBoundsErrorM=float(np.max(abs(bounds-expect))),screenFrontBackOwnerExact=True)
def descr(v):return {'n':int(v.size),'median':float(np.median(v)),'mean':float(np.mean(v)),'p90':float(np.quantile(v,.9))}
def erode(m,k=2):
 a=np.pad(m,k,constant_values=False)
 return np.logical_and.reduce([a[y:y+360,x:x+640]for y in range(2*k+1)for x in range(2*k+1)])
imgs={}
for f in j['frames']:
 name=f['name'];b=(P/f['path']).read_bytes();assert H(b)==f['sha256']
 im=Image.open(P/f['path']);im.verify();a=np.asarray(Image.open(P/f['path']).convert('RGB'));assert a.shape==(360,640,3);imgs[name]=a
 m=M[name]if name in M else A
 luma=a.astype(float)@np.array([.2126,.7152,.0722]);med=np.median(sliding_window_view(np.pad(luma,1,mode='edge'),(3,3)),axis=(-2,-1));hf=np.abs(luma-med);metrics={}
 for k in ['Shell_Floor','wall-atelier-facility-east-reference','fx-atelier-checkout','CG_ONLY_QT300::Inactive touch screen surface','CG_ONLY_QT300::Pure white molded base and screen shell']:
  if k not in roles:continue
  core=erode(m==roles.index(k)+1)
  if int(core.sum())<100:continue
  metrics[k]={'lumaDN':descr(luma[core]),'absolute3x3MedianResidualDN':descr(hf[core])}
 out['frames'].append(dict(name=name,fileSHA256=H(b),decodedRGBSHA256=H(a.tobytes()),renderSeconds=f['seconds'],bytes=len(b),metrics=metrics))
if 'A0'in imgs and 'B'in imgs:
 a=imgs['A0'].astype(float)@np.array([.2126,.7152,.0722]);b=imgs['B'].astype(float)@np.array([.2126,.7152,.0722]);D=np.abs(b-a)
 out['Bdifference']={'deviceROI':descr(D[dev]),'screenROI':descr(D[screen]),'sameOwnerNonTargetROI':descr(D[erode(~changed)]),'screenMeanA0':float(a[screen].mean()),'screenMeanB':float(b[screen].mean()),'deviceDelta20DNShare':float(np.mean(D[dev]>=20))}
if 'A0'in imgs and 'A1'in imgs:
 ar=imgs['A0'];a1=imgs['A1'];D=np.abs(ar.astype(int)-a1.astype(int));exact=np.array_equal(ar,a1);out['restoration']=dict(decodedRGBExact=bool(exact),changedPixels=int(np.count_nonzero(np.any(ar!=a1,axis=2))),maxAbsRGB=int(D.max()),meanAbsRGB=float(D.mean()),fileSHAExact=(next(x for x in out['frames']if x['name']=='A0')['fileSHA256']==next(x for x in out['frames']if x['name']=='A1')['fileSHA256']))
 if not exact:out['terminal']='HOLD_QT300_RESTORATION_PIXEL_DIFFERENCE'
print(json.dumps(out,ensure_ascii=False,indent=2))
