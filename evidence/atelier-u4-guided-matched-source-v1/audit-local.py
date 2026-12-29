"""Independent prereg local image gate; no final quality admission without fixed96 reference."""
import numpy as np,json,hashlib
from PIL import Image
from pathlib import Path as P
O=P('/tmp/atelier-u4-guided-matched-actual-v1');G=P('/tmp/atelier-u4-guide-actual-v1');F=P('/tmp/atelier-u4-guide-source-v1/roi-freeze.json')
H=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
assert H(F)=='d2f1988212f8bb28d2015ce591679a6b7b246ce68719203f3f537c05478b5218'
def read(p):
 im=Image.open(p);assert im.size==(640,360)and im.mode=='RGB';return np.asarray(im)
def luma(v):return v.astype(float)@np.array([.2126,.7152,.0722])
A,B,C=[read(O/p)for p in ('A0-replay.png','B-guided.png','A1-replay.png')]
d=json.loads((O/'display-B-A1.json').read_text());assert d['BSHA']==H(O/'B-guided.png') and d['A1SHA']==H(O/'A1-replay.png')
m=json.loads((O/'a0-matched.json').read_text());assert m['terminal']=='PASS_U4_MATCHED_REPLAY_QUALIFICATION_ONLY' and m['A0SHA']==H(O/'A0-replay.png') and m['samePathConfig']==d['config'] and all(m['gates'].values())
g={'matchedA0Qualification':True,'historicalMismatchRetained':not np.array_equal(A,read(G/'U4-B.png')),'A1ReplayExact':np.array_equal(A,C)}
a,b=map(luma,(A,B));f=json.loads(F.read_text())
z=np.load(G/'U4-B-owners.npz',allow_pickle=False);owner=z['candidate'];roles=z['roles'].tolist()
assert hashlib.sha256(owner.tobytes()).hexdigest()==f['ownerSha'] and roles==f['roles']
def mask(pred):return np.isin(owner,[i+1 for i,r in enumerate(roles)if pred(r)])
def erode(m):
 a=np.pad(m,2,constant_values=False);return np.logical_and.reduce([a[j:j+360,k:k+640]for j in range(5)for k in range(5)])
def mad(q):
 core=q[1:-1,1:-1]-np.mean([q[j:j+len(q)-2,k:k+q.shape[1]-2]for j in range(3)for k in range(3)],axis=0);return float(np.median(abs(core-np.median(core))))
def stats(x,y):
 return {'meanDeltaDN':float(y.mean()-x.mean()),'medianDeltaDN':float(np.median(y)-np.median(x)),'highlightFractionIncrease':float(np.mean(y>250)-np.mean(x>250))}
def bright(s):return abs(s['meanDeltaDN'])<=3 and abs(s['medianDeltaDN'])<=3 and s['highlightFractionIncrease']<=.005
rois={}
for k,r in f['roi'].items():
 x0,y0,x1,y1=r['rect'];x=a[y0:y1,x0:x1];y=b[y0:y1,x0:x1];s=stats(x,y);s['madA0']=mad(x);s['madB']=mad(y);s['madRatio']=s['madB']/s['madA0']if s['madA0']>0 else None;rois[k]=s
g['noiseAtLeast5of6']=sum(v['madRatio'] is not None and v['madRatio']<=.8 for v in rois.values())>=5
g['noiseNoneRegressAbove105pct']=all(v['madRatio']is not None and v['madRatio']<=1.05 for v in rois.values())
g['allROIColorStable']=all(bright(v)for v in rois.values())
controls={'floor':lambda r:r=='Shell_Floor','ceiling':lambda r:r.startswith('ceiling-'),'wall':lambda r:r.startswith('wall-'),'mirror':lambda r:r=='fx-atelier-mirror'}
for r in roles:
 if r.startswith('CG_ONLY_ATELIER_')and r.endswith('_cloth'):controls[r]=lambda q,r=r:q==r
cs={}
for k,pred in controls.items():
 m=erode(mask(pred));count=int(m.sum());s={'pixels':count}
 if count:s.update(stats(a[m],b[m]))
 if k=='mirror':
  m=mask(pred);s['p99DeltaDN']=float(np.percentile(b[m],99)-np.percentile(a[m],99))
 cs[k]=s
g['sourceOwnerBrightnessStable']=all(v['pixels']>0 and bright(v)for v in cs.values());g['mirrorP99Stable']=abs(cs['mirror']['p99DeltaDN'])<=5
preds={'cloth':lambda r:r.startswith('CG_ONLY_ATELIER_')and r.endswith('_cloth'),'mirror':lambda r:r=='fx-atelier-mirror','rack':lambda r:r.startswith('fx-atelier-')and ('left'in r or'right'in r)}
es={}
for name,pairs in f['edges'].items():
 p=preds[name];x=[];y=[];locA=[];locB=[]
 for row,col,ida,idb in pairs:
  xa=a[row,col-3:col+3];yb=b[row,col-3:col+3]
  if p(roles[ida-1]):xa=xa[::-1];yb=yb[::-1]
  x.append(float(xa[3:].mean()-xa[:3].mean()));y.append(float(yb[3:].mean()-yb[:3].mean()));locA.append(int(np.argmax(abs(np.diff(xa)))));locB.append(int(np.argmax(abs(np.diff(yb)))))
 ma,mb=float(np.median(x)),float(np.median(y));ds=float(np.median(locB)-np.median(locA));ratio=abs(mb/ma)if ma else None
 es[name]={'pairs':len(pairs),'signedMedianContrastA0':ma,'signedMedianContrastB':mb,'absContrastRatio':ratio,'peakMedianLocationDeltaPx':ds,'pass':abs(ma)>=5 and ma*mb>0 and ratio is not None and .8<=ratio<=1.2 and abs(ds)<=1}
g['sourceEdgeContrastLocationStable']=all(v['pass']for v in es.values())
r={'terminal':'LOCAL_U4_GUIDED_GATE_PASS_REFERENCE_AND_VISUAL_PENDING'if all(g.values())else'HOLD_U4_GUIDED_LOCAL_GATE','gates':g,'rois':rois,'controls':cs,'edges':es,'independent96ReferencePending':True,'visualReviewPending':True,'historicalRenderParity':False,'historicalParityHOLDretained':True,'qualityAdmission':False,'nativeMutation':False,'noTemporalClaim':True}
(O/'local-audit.json').write_text(json.dumps(r,indent=2)+'\n');print(r);raise SystemExit(0 if all(g.values())else 2)
