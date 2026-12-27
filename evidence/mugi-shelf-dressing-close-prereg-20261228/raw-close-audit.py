"""Read-only MUGI D independent close shelf shot projection and source collision audit.
No Blender. Run with Python from restored exact source evidence paths; stdout JSON.
"""
from pathlib import Path
import hashlib,json,math,numpy as np
from itertools import product
p=Path('/tmp/mugi-shelf-dressing-prereg-20261228/raw_support.py')
s=p.read_text();assert hashlib.sha256(p.read_bytes()).hexdigest()=='7cd6d768da2deb8cd02ef22735a4f755897b852c3f9ddb51d54457df16408d0a'
# Exact raw parser only. Canonical D project is independently restored; actual
# baseline JSON absent in new VM. Source project value isn't used by parser.
s=s.split('# Exactly two broad')[0].replace('/tmp/mugi-xfx-reference-actual/B/baseline.json','/tmp/mugi-xfx-reference-prereg/bakery-D-xfx-OFF-reference.floorplan.json').replace('bad7ed5d20438214a35db27a425ebd98553eeeab3359f0d36d87ab9b50cf6db2','1d57f37ae36c3cf6a0f8a26932e0cef24deb93e8782f796ce6f1c6e45050f858')
exec(compile(s,'source_only_raw','exec'))
S=Path('/tmp/mugi-shelf-dressing-prereg-20261228/static-receipt.json');assert hashlib.sha256(S.read_bytes()).hexdigest()=='691d9652572e72a4cc73e37d3c791312a6f4d5f117bf4547ab595692da1eb203';props=json.loads(S.read_text())['props']
A=Path('/tmp/mugi-shelf-dressing-HD-actual-NEW/receipt.json');assert hashlib.sha256(A.read_bytes()).hexdigest()=='18eed732d09bfeb38a3356cdd57d2e4726711d5368748fd256990dc864a9cb92';receipt=json.loads(A.read_text());rows=receipt['propEvidence']['rows'];assert len(rows)==len(props)==48
for p,q in zip(props,rows):
 assert p['id']==q['id'] and p['host']==q['host'] and p['role']==q['role'];a,b=p['boxGlTF'];e=[[a[0],-b[2],a[1]],[b[0],-a[2],b[1]]];assert np.max(abs(np.array(e)-np.array(q['bbox'])))<2e-6
# Euclidean point-triangle distance via plane projection if within face, else
# each finite edge; all source triangles, no floor/ceiling/object filtering.
def dist_source(x):
 a=t[:,0];b=t[:,1];c=t[:,2];ab=b-a;ac=c-a;n=np.cross(ab,ac);nn=(n*n).sum(1);assert np.isfinite(nn).all();good=nn>1e-20
 ar=x-a;dv=(ar*n).sum(1);proj=np.zeros_like(ar);proj[good]=ar[good]-n[good]*(dv[good]/nn[good])[:,None]
 d00=(ab*ab).sum(1);d01=(ab*ac).sum(1);d11=(ac*ac).sum(1);d20=(proj*ab).sum(1);d21=(proj*ac).sum(1);den=d00*d11-d01*d01;ok=np.abs(den)>1e-20
 u=np.zeros(len(t));v=np.zeros(len(t));u[ok]=(d11[ok]*d20[ok]-d01[ok]*d21[ok])/den[ok];v[ok]=(d00[ok]*d21[ok]-d01[ok]*d20[ok])/den[ok]
 d=np.full(len(t),np.inf);mask=good&ok&(u>=-1e-10)&(v>=-1e-10)&(u+v<=1+1e-10);d[mask]=dv[mask]*dv[mask]/nn[mask]
 for a,b in ((a,b),(b,c),(c,a)):
  q=b-a;den=(q*q).sum(1);s=np.zeros(len(t));m=den>1e-20;s[m]=np.clip(((x-a[m])*q[m]).sum(1)/den[m],0,1);d=np.minimum(d,((x-(a+s[:,None]*q))**2).sum(1))
 i=int(np.argmin(d));return dict(distance=float(np.sqrt(d[i])),triangle=i,owner=owners[i],mesh=mats[i])
def plan_to_gltf(p):return np.array([p[0]-4.8,p[2],p[1]-6.4])
def raybox(o,dir_,a,b):
 low,high=0.,float('inf')
 for i in range(3):
  if abs(dir_[i])<1e-12:
   if o[i]<a[i]or o[i]>b[i]:return None
  else:
   u,v=sorted(((a[i]-o[i])/dir_[i],(b[i]-o[i])/dir_[i]));low=max(low,u);high=min(high,v)
   if high<low:return None
 return low
def cam_audit(eye,target,lens):
 eye=plan_to_gltf(eye);target=plan_to_gltf(target);f=(target-eye)/np.linalg.norm(target-eye);r=np.cross(f,(0,1,0));r/=np.linalg.norm(r);u=np.cross(r,f);tanH=36/(2*lens);tanV=tanH*9/16
 def px(x):
  v=x-eye;dep=v@f;assert dep>0;return np.array([320+320*(v@r)/(dep*tanH),180-180*(v@u)/(dep*tanV),dep])
 result=dict(eye=eye.tolist(),target=target.tolist(),lens=lens,nearestSource=dist_source(eye),nearSource=[],nearProp=[],nearestPropAABB=min(float(np.linalg.norm(np.maximum(np.maximum(np.array(p['boxGlTF'][0])-eye,eye-np.array(p['boxGlTF'][1])),0)))for p in props))
 for h,v in ((0,0),(-1,-1),(-1,1),(1,-1),(1,1)):
  d=f+r*h*tanH+u*v*tanV;d/=np.linalg.norm(d);a=first(eye,d,.35);b=[p['id']for p in props if (zz:=raybox(eye,d,*p['boxGlTF']))is not None and zz<=.35];result['nearSource'].append(a);result['nearProp'].append(b)
 B=[p for p in props if p['host'].endswith('bread-b')];out=[]
 for p in B:
  a,b=np.array(p['boxGlTF']);corn=np.array([px(np.array(c))for c in product(*zip(a,b))]);box=[corn[:,:2].min(0).tolist(),corn[:,:2].max(0).tolist()]
  c=(a+b)/2;c[2]=b[2];d=c-eye;D=np.linalg.norm(d);d/=D;hit=first(eye,d,D-.003);occ=[q['id']for q in props if p['id']!=q['id']and (zz:=raybox(eye,d,*q['boxGlTF']))is not None and zz<D-.003]
  out.append(dict(id=p['id'],role=p['role'],box=box,pxWH=(corn[:,:2].max(0)-corn[:,:2].min(0)).tolist(),allCornersInFrame=bool(np.all(corn[:,0]>=0)&np.all(corn[:,0]<=640)&np.all(corn[:,1]>=0)&np.all(corn[:,1]<=360)),sourceHit=hit,propAABBOcclusion=occ))
 result['targetProps']=out;result['targetShelfProjectedBounds']=[np.min([p['box'][0]for p in out],axis=0).tolist(),np.max([p['box'][1]for p in out],axis=0).tolist()]
 box=[[-1.8,.6,.6],[-.6,1.5,1.2]];corn=np.array([px(np.array(c))for c in product(*zip(*box))]);result['upperShelfEnvelopePx']=[corn[:,:2].min(0).tolist(),corn[:,:2].max(0).tolist()]
 result['sourceClear']=sum(p['sourceHit']is None for p in out);result['conservativelyClear']=sum(p['sourceHit']is None and not p['propAABBOcclusion'] for p in out);result['fullFrameProps']=sum(p['allCornersInFrame']for p in out);result['medianPropWHpx']=np.median([p['pxWH']for p in out],axis=0).tolist();return result
base=cam_audit([4.85,11.725454097148024,1.62],[4.85,7.6,1.45],26.)
cand=cam_audit([4.45,9.25,1.55],[3.6,7.3,1.18],35.)
assert abs(cand['nearestSource']['distance']-1.39)<1e-6 and cand['nearestPropAABB']>1.79
assert all(q is None for q in cand['nearSource']) and all(not q for q in cand['nearProp'])
assert cand['sourceClear']==14 and cand['conservativelyClear']==8 and cand['fullFrameProps']==16
assert all(x>=y for x,y in zip(cand['medianPropWHpx'],[50,20]))
print(json.dumps(dict(terminal='PASS_STATIC_SOURCE_CLOSE_SHOT_PROJECTION_ONLY_NOT_ACTUAL',sourceGLBSHA=SHA,priorHDReceiptSHA=hashlib.sha256(A.read_bytes()).hexdigest(),previous=base,candidate=cand,scope='Raw triangle/box geometric static diagnostic, not actual Blender image, no path/safety/stock/registry'),indent=2))
