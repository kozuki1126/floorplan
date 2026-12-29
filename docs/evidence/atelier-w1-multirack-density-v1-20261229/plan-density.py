"""Source-only: projected candidate silhouettes, no actual Blender BVH/visibility."""
from pathlib import Path as P
import json,hashlib,numpy as np,itertools,collections
D=P('/tmp/atelier-w1-multirack-density-v1');K=P('/tmp/atelier-w1-rack-density-source-v1');H=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
R=P('/tmp/atelier-garment-cg1-source/mesh-data.json');S=P('/tmp/atelier-garment-cg1-source/actual.json');W=P('/tmp/atelier-right2-successor-v1/plan.json');O=K/'actual-static/owners.npz'
assert H(R)=='229127714805e42f100a915631cb024a20533b56ad9869336e4a5d903d11ba98' and H(S)=='92d39fb5af4f77e7cc7b0a8969044c04e5dc7b391bc3a43597612e75718e2152' and H(O)=='2f167f75ab3cfa312c41e8f380ce4b2a1d1f132759161a68eeec1063732cc4cb'
source=json.loads(R.read_bytes());support=json.loads(S.read_bytes());plan=json.loads(W.read_bytes());z=np.load(O,allow_pickle=False);roles=z['roles'].tolist();mask=z['candidate'];assert mask.shape==(8,180,320)
oldcodes=[i+1 for i,r in enumerate(roles)if r.endswith('_cloth')];oldmask=np.isin(mask,oldcodes);oldcount=oldmask.sum(axis=(1,2));wallcodes=[i+1 for i,r in enumerate(roles)if r=='Shell_Floor'or r.startswith('wall-atelier-')];wallmask=np.isin(mask,wallcodes)
# Base four independent silhouettes already source-derived and rail witnesses known.
base={i:[o for o in source['objects']if '_'+str(i)+'_' in o['name']]for i in range(1,5)};centers={i:support['candidateProps'][i-1]['positionWorldM'] for i in range(1,5)}
hosts={'left1':(0,2.15),'left2':(0,0),'right1':(5.15,2.15)}
# Inside native bar envelope [rack bounds], 120mm between existing 240mm centers; 115/135mm at ends.
xs=[-3.065,-2.815,-2.575,-2.335,-2.085]
variants={1:('short-top','#868B7A',1.02,1.0),2:('long-top','#B4A093',.90,.96),3:('short-jacket','#455B67',1.0,.94),4:('long-top','#8F7764',.96,1.05)}
def body(i,host,x):
 dx,dy=hosts[host];oldx,oldy,z=centers[i];rows=[]
 for o in base[i]:
  v=np.array(o['verticesM'],float);v[:,0]+=x+dx-oldx;v[:,1]+=dy
  if o['name'].endswith('_cloth'):
   _,_,ys,zs=variants[i];t=np.clip((5.22-v[:,2])/.5,0,1);y=oldy+dy;v[:,1]=y+(v[:,1]-y)*(1+(ys-1)*t);v[:,2]=np.where(v[:,2]<5.18,5.18-(5.18-v[:,2])*zs,v[:,2])
  rows.append((o,v))
 return rows
def project(v,verts):
 e=np.array(v['position']);f=np.array(v['aim'])-e;f/=np.linalg.norm(f);rr=np.cross(f,[0,0,1]);rr/=np.linalg.norm(rr);up=np.cross(rr,f);h=verts-e;d=h@f
 if d.min()<=0:return None
 return np.column_stack([(h@rr/(d*36/(2*v['lens']))+1)*160,(1-h@up/(d*20.25/(2*v['lens'])))*90])
def fill(p,tri,arr):
 q=p[np.asarray(tri)];lo=np.maximum(np.floor(q.min(0)).astype(int),0);hi=np.minimum(np.ceil(q.max(0)).astype(int),[320,180])
 if np.any(hi<=lo):return
 xx,yy=np.meshgrid(np.arange(lo[0],hi[0])+.5,np.arange(lo[1],hi[1])+.5);u=q[1]-q[0];v=q[2]-q[0];det=u[0]*v[1]-u[1]*v[0]
 if abs(det)<1e-12:return
 dx=xx-q[0,0];dy=yy-q[0,1];a=(dx*v[1]-dy*v[0])/det;b=(u[0]*dy-u[1]*dx)/det;arr[lo[1]:hi[1],lo[0]:hi[0]]|=(a>=-1e-12)&(b>=-1e-12)&(a+b<=1+1e-12)
# Only candidate cloth silhouettes; supporting mesh projections and actual visibility are future stricter gate.
C=[]
for host in hosts:
 for k,x in enumerate(xs):
  for i in range(1,5):
   o,v=next(a for a in body(i,host,x)if a[0]['name'].endswith('_cloth'));ms=[];marg=[]
   for f in plan['wide']['frames']:
    p=project(f,v);m=np.zeros((180,320),bool)
    if p is not None:
     for t in o['triangles']:fill(p,t,m)
     marg.append(float(2*min(p[:,0].min(),p[:,1].min(),320-p[:,0].max(),180-p[:,1].max())))
    else:marg.append(-1e6)
    ms.append(m)
   m=np.stack(ms);free=(m&~oldmask).sum(axis=(1,2));wall=(m&wallmask).sum(axis=(1,2));old=(m&oldmask).sum(axis=(1,2))
   C.append({'key':f'{host}-{k}-{i}','host':host,'xSource':x,'variant':i,'slot':k,'cloth':m,'proj':m.sum(axis=(1,2)),'free':free,'wall':wall,'old':old,'margin':marg})
# Conservative selection: actual owner under projected silhouettes, no visibility claim; union, not sum; no old-cloth interception >5% as upper bound where possible.
def scores(seq):
 m=np.logical_or.reduce([a['cloth']for a in seq])if seq else np.zeros_like(mask,dtype=bool)
 n=(m&~oldmask).sum(axis=(1,2));o=(m&oldmask).sum(axis=(1,2));wall=(m&wallmask).sum(axis=(1,2));return n,o,wall
remaining=C[:];chosen=[];traces=[]
for j in range(15):
 eligible=[a for a in remaining if min(a['margin'])>=1.5 and (a['proj']>0).all() and a['old'].max()<=int(.05*oldcount.min())]
 if not eligible:break
 # Pick high worst/median wall/floor signal, marginal against union, penalize interception.
 def rank(a):
  n,o,w=scores(chosen+[a]); return (min((n+oldcount)/57600)-.9*max(o/oldcount),np.median(n+oldcount)-2*np.median(o),np.median(w))
 a=max(eligible,key=rank);chosen.append(a);remaining=[q for q in remaining if(q['host'],q['slot'])!=(a['host'],a['slot'])]
 n,oc,w=scores(chosen);traces.append({'key':a['key'],'unionFree':n.tolist(),'unionOld':oc.tolist(),'unionWall':w.tolist()})
 if (n+oldcount>=3456).all()and np.median(n+oldcount)>=4032 and (oc<=.05*oldcount).all():break
n,oc,w=scores(chosen)
def plain(a):return {k:(v.tolist() if isinstance(v,np.ndarray)else v)for k,v in a.items()if k!='cloth'}
res={'terminal':'SOURCE_PROJECTION_ONLY_NOT_ACTUAL_VISIBILITY','sourceMeshSHA':H(R),'supportSHA':H(S),'currentOwnerSHA':H(O),'sourceCameraSHA':H(W),'currentSourceTriangles':73136,'currentClothPixels':oldcount.tolist(),'targetMinClothPixelsEveryFrame':3456,'targetMedianClothPixels':4032,'maxOldClothLossFraction':.05,'candidates':[plain(a)for a in C],'selection':[plain(a)for a in chosen],'selectionTrace':traces,'projectedUnionFreeNonOld':n.tolist(),'projectedUnionOldUpperBound':oc.tolist(),'projectedUnionWallFloor':w.tolist(),'optimisticClothPixels':(oldcount+n).tolist(),'optimisticMedian':float(np.median(oldcount+n)),'actualBlender':False,'actualRender':False,'nativeMutation':False,'physicalSupportAdmission':False,'stockContribution':0,'priceContribution':0}
(D/'projection-plan.json').write_text(json.dumps(res,indent=2)+'\n');print('selected',[(a['key'],a['free'].tolist(),a['old'].tolist())for a in chosen]);print('union',n.tolist(),oc.tolist(),'median',res['optimisticMedian'])
