import pathlib,json,math,hashlib
import numpy as np
P=pathlib.Path;D=P(__file__).parent;h=lambda p:hashlib.sha256(P(p).read_bytes()).hexdigest()
s=json.loads((D/'static.json').read_text());c=json.loads((D/'descriptor.json').read_text());poses=P('/tmp/cafe-xfx3-cinematography-v3/source-camera-math.json');assert h(poses)==s['source']['poses'] and s['terminal'].startswith('PASS_')
F=json.loads(poses.read_text())['frames'];source=np.array(s['rawAllBoundsMm']);C=np.array([[1,0,0],[0,0,1],[0,-1,0]],float)
def box(eye,d,b):
 lo,hi=np.array(b,float);zero=abs(d)<1e-12
 if np.any(zero&((eye<lo)|(eye>hi))):return np.inf
 x=np.divide(lo-eye,d,out=np.zeros(3),where=~zero);y=np.divide(hi-eye,d,out=np.zeros(3),where=~zero);mn=np.where(zero,-np.inf,np.minimum(x,y));mx=np.where(zero,np.inf,np.maximum(x,y));t0=max(0,np.max(mn));t1=np.min(mx);return float(t0)if t1>=t0 and t1>0 else np.inf
rows=[]
for idx in [0,48,95]:
 f=F[idx];eye=np.array(f['gltfEyeM'])*1000;fw=np.array(f['blenderForward'])@C.T;up=np.array(f['blenderUp'])@C.T;right=np.cross(np.array(f['blenderForward']),np.array(f['blenderUp']))@C.T
 ht=math.tan(math.radians(f['lens']['horizontalFovDeg'])/2);vt=math.tan(math.radians(f['lens']['verticalFovDeg'])/2)
 votes={r['role']:0 for r in c['roles']};uncertain=0;empty=0
 for y in range(45):
  for x in range(80):
   d=fw+right*((x+.5)/40-1)*ht+up*(1-(y+.5)/22.5)*vt;d=d/np.linalg.norm(d)
   hits=[(box(eye,d,b),r['role'])for r in c['roles']for b in r['boundsMm']];t,role=min(hits)
   b=box(eye,d,source)
   if not math.isfinite(t):empty+=1
   elif t+0.01<b:votes[role]+=1
   else:uncertain+=1
 rows.append({'frame':idx,'guaranteedContextFirstBeforeWholeSourceAABB':votes,'contextSourcePotentialOverlapUnverified':uncertain,'noContextIntersection':empty,'rayCount':3600})
 assert sum(votes.values())+uncertain+empty==3600
r={'terminal':'PASS_SITE2_ANALYTIC_FOREGROUND_REFERENCE_ONLY','sourceStaticSHA':h(D/'static.json'),'descriptorSHA':h(D/'descriptor.json'),'rows':rows,'scope':'80×45 finite analytical context rays and conservative whole-source AABB, not actual pixel raster/BVH or occlusion of source behind exact source AABB; no hidden source or renderer claims'}
assert all(x['guaranteedContextFirstBeforeWholeSourceAABB']['street']>0 and x['guaranteedContextFirstBeforeWholeSourceAABB']['shadow-receiving-ground']>0 for x in rows)
(D/'visibility.json').write_text(json.dumps(r,indent=2)+'\n'); print(json.dumps(rows,indent=2))
