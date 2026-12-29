"""Source projection with perspective inverse-depth against exact prior textile geometry; not actual BVH."""
from pathlib import Path as P
import ast,json,hashlib,numpy as np
D=P('/tmp/atelier-w1-multirack-density-v1');s=(D/'plan-density.py').read_text();s=s[:s.index('# Only candidate cloth')];ns={};exec(compile(s,'<source-prelude>','exec'),ns);globals().update(ns)
R2=P('/tmp/atelier-right2-rich-v1/mesh-recipe.json');KN=K/'mesh-recipe.json';assert hashlib.sha1(b'blob '+str(R2.stat().st_size).encode()+b'\0'+R2.read_bytes()).hexdigest()=='a2a47f730c0257b397bfa59abdcea2bd1d176a3c';assert hashlib.sha1(b'blob '+str(KN.stat().st_size).encode()+b'\0'+KN.read_bytes()).hexdigest()=='114e6a82f7a4737b707b282dc5d5dff80cd29808'
def proj(v,verts):
 e=np.array(v['position']);f=np.array(v['aim'])-e;f/=np.linalg.norm(f);rr=np.cross(f,[0,0,1]);rr/=np.linalg.norm(rr);up=np.cross(rr,f);h=verts-e;d=h@f
 if d.min()<=0:return None
 return np.column_stack([(h@rr/(d*36/(2*v['lens']))+1)*160,(1-h@up/(d*20.25/(2*v['lens'])))*90,1/d])
def put(p,tri,a):
 q=p[np.asarray(tri)];pts=q[:,:2];lo=np.maximum(np.floor(pts.min(0)).astype(int),0);hi=np.minimum(np.ceil(pts.max(0)).astype(int),[320,180])
 if np.any(hi<=lo):return
 xx,yy=np.meshgrid(np.arange(lo[0],hi[0])+.5,np.arange(lo[1],hi[1])+.5);u=pts[1]-pts[0];v=pts[2]-pts[0];det=u[0]*v[1]-u[1]*v[0]
 if abs(det)<1e-12:return
 dx=xx-pts[0,0];dy=yy-pts[0,1];t=(dx*v[1]-dy*v[0])/det;u=(u[0]*dy-u[1]*dx)/det;w=1-t-u;ok=(t>=-1e-12)&(u>=-1e-12)&(w>=-1e-12);depth=np.where(ok,w*q[0,2]+t*q[1,2]+u*q[2,2],0);view=a[lo[1]:hi[1],lo[0]:hi[0]];np.maximum(view,depth,out=view)
def depths(v,mesh):
 p=proj(v,mesh[1]);arr=np.zeros((180,320),np.float32)
 if p is not None:
  for t in mesh[0]['triangles']:put(p,t,arr)
 return arr,p
oldgeom=[]
for host,(dx,dy)in hosts.items():
 for i in range(1,5):
  o=next(x for x in base[i]if x['name'].endswith('_cloth'));v=np.asarray(o['verticesM'])+np.array([dx,dy,0]);name=o['name'] if host=='left2'else o['name'].replace('ATELIER_GARMENT_',f'ATELIER_{host.upper()}_GARMENT_');oldgeom.append((o,v,name))
for f in [R2,KN]:
 for o in json.loads(f.read_text())['objects']:
  if o['name'].endswith('_cloth'):oldgeom.append((o,np.array(o['verticesM']),o['name']))
assert len(oldgeom)==15
oldD=np.zeros_like(mask,dtype=np.float32);known=np.zeros_like(mask,dtype=bool)
for o,v,name in oldgeom:
 c=roles.index(name)+1
 for f in plan['wide']['frames']:
  i=f['frame'];dep,_=depths(f,(o,v));match=(mask[i]==c)&(dep>0);oldD[i][match]=dep[match];known[i]|=match
counts=oldmask.sum(axis=(1,2));kc=known.sum(axis=(1,2));print('old depth mapping',kc.tolist(),counts.tolist())
assert (kc>=.95*counts).all()
# Source gap variants; candidate depth against currently visible prior cloth. Count unknown old depth as potential occlusion.
xs=[-3.075,-2.855,-2.775,-2.615,-2.535,-2.375,-2.295,-2.075]
C=[]
for host in hosts:
 for k,x in enumerate(xs):
  for i in range(1,5):
   cloth=next(a for a in body(i,host,x)if a[0]['name'].endswith('_cloth'));ds=[];marg=[]
   for f in plan['wide']['frames']:
    dep,p=depths(f,cloth);ds.append(dep)
    marg.append(float(2*min(p[:,0].min(),p[:,1].min(),320-p[:,0].max(),180-p[:,1].max()))if p is not None else -1e6)
   dep=np.stack(ds);projected=dep>0;free=projected&~oldmask;oc=projected&oldmask&((dep>oldD+1e-7)|~known)
   C.append({'key':f'{host}-{k}-{i}','host':host,'xSource':x,'variant':i,'slot':k,'dep':dep,'margin':marg,'free':free.sum(axis=(1,2)),'oldPossibleOcclusion':oc.sum(axis=(1,2)),'proj':projected.sum(axis=(1,2))})
def evalset(seq):
 d=np.maximum.reduce([a['dep']for a in seq])if seq else np.zeros_like(oldD);p=d>0;n=(p&~oldmask).sum(axis=(1,2));o=(p&oldmask&((d>oldD+1e-7)|~known)).sum(axis=(1,2));return n,o
audit=json.loads((D/'rejected-owner-audit.json').read_text());assert audit['terminal']=='SOURCE_ONLY_REJECTED_OWNER_PROJECTION_DIAGNOSIS'
cleankeys={a['key']for a in audit['conservativeNoForbiddenProjectedOverlapChoices']};assert len(cleankeys)==44
C=[a for a in C if a['key']in cleankeys];assert len(C)==44
# Beam search over slots, preserve variant variety and host diversity, and avoid more than 5% old loss estimate.
slots=sorted({(a['host'],a['slot'])for a in C});beam=[([],np.zeros_like(oldD))];limits=np.floor(.04*counts)
def rank(n,o,num,diversity):
 return float(min((counts+n)/3456)+.35*np.median((counts+n)/4032)-.015*max(o/limits)-.0005*num+.012*diversity)
for host,k in slots:
 choices=[a for a in C if a['host']==host and a['slot']==k and min(a['margin'])>=1.5 and min(a['proj'])>0]
 nxt=[]
 for seq,d in beam:
  for a in [None]+choices:
   dd=d if a is None else np.maximum(d,a['dep']);p=dd>0;n=(p&~oldmask).sum(axis=(1,2));o=(p&oldmask&((dd>oldD+1e-7)|~known)).sum(axis=(1,2))
   if (o>limits).any():continue
   ss=seq if a is None else seq+[a];di=len({x['variant']for x in ss});nxt.append((rank(n,o,len(ss),di),ss,dd))
 nxt.sort(key=lambda x:x[0],reverse=True);beam=[(ss,dd)for _,ss,dd in nxt[:16]]
best=None
for ss,dd in beam:
 n,o=evalset(ss); score=rank(n,o,len(ss),len({x['variant']for x in ss}))
 if best is None or score>best[0]:best=(score,ss,n,o)
_,chosen,n,o=best
plain=lambda a:{k:v.tolist()if isinstance(v,np.ndarray)else v for k,v in a.items()if k!='dep'}
result={'terminal':'SOURCE_SAFE_LEFT_PROJECTED_SCOPE_ONLY_NOT_ADMISSION','parentDensityTargetHOLD':True,'originalUnrelatedOwnerGuardPreserved':True,'priorOwnerDepthMatchedCounts':kc.tolist(),'priorClothPixels':counts.tolist(),'selected':[plain(a)for a in chosen],'projectedNonOldUnion':n.tolist(),'projectedOldOcclusionUpperEstimate':o.tolist(),'optimisticTotalCloth':(counts+n).tolist(),'optimisticMedian':float(np.median(counts+n)),'minTarget':3456,'medianTarget':4032,'targetFeasibilityProjectionOnly':bool((counts+n>=3456).all()and np.median(counts+n)>=4032),'actualRender':False,'actualBlender':False,'nativeMutation':False,'physicalSupportAdmission':False,'stockContribution':0,'priceContribution':0}
(P('/tmp/atelier-w1-multirack-safe-left-v2/depth-plan.json')).write_text(json.dumps(result,indent=2)+'\n');print([(a['key'],a['free'].tolist(),a['oldPossibleOcclusion'].tolist())for a in chosen]);print(n.tolist(),o.tolist(),result['optimisticMedian'],result['targetFeasibilityProjectionOnly'])
