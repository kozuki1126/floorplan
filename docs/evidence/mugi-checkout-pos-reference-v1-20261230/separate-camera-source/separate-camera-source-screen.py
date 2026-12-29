"""Source-only alternative checkout camera. Never changes prior pose or renders."""
from pathlib import Path as P
import json,numpy as np,hashlib,collections,math,time
D=P('/tmp/mugi-checkout-pos-reference-v1');s=(D/'source-support.py').read_text();s=s[:s.index('# Same 61-830')];ns={};exec(compile(s,'<source prelude>','exec'),ns);globals().update(ns)
GLASS='facade-element:facade-elevation-1n3rokf1y6pyga:facade-cell:facade-elevation-1n3rokf1y6pyga:facade-bay-0aoiws31i0lmkw:9955-0-1422-3000:glazing:vision-glass'
assert json.loads((D/'dense-source-alternative.json').read_bytes())['selected']is None
prior=json.loads((D/'actual-static/receipt.json').read_bytes());assert prior['terminal']=='HOLD_MUGI_POS_STATIC'
FOLD=REPO/'docs/audit-evidence/2026-12-29-mugi-bread1-source';st=FOLD/'static-V2-receipt.json';assert H(st)=='2e74d78c9ab4d7d85f1943eced41d361df5e0a07134a98be975136b620d3d475'
bread=json.loads(st.read_bytes())['props'];assert len(bread)==32
bboxes=[]
for b0 in bread:
 a,b=b0['boxGlTF'];bboxes.append(([a[0],-b[2],a[1]],[b[0],-a[2],b[1]]))
bb=np.asarray(bboxes);devpos=np.array([2.55,-4.7,.9]);device=dev+devpos
aim=np.array([2.55,-4.7,1.12]);tanH=18/24;tanV=tanH*9/16
cameraPlan=[(5.4,12.1),(6.0,12.1),(6.6,12.1),(7.2,12.1)]
alltri=np.concatenate([raw,device],axis=0);mn=alltri.min(1);mx=alltri.max(1)
def nearest_guard(p,R=.23):
 p=np.asarray(p);d=np.maximum(np.maximum(mn-p,p-mx),0);ii=np.flatnonzero((d*d).sum(1)<R*R)
 # Exact segment/triangle projection within broad conservative AABB.
 if not len(ii):return True,R
 t=alltri[ii];a,b,c=t[:,0],t[:,1],t[:,2];e0=b-a;e1=c-a;n=np.cross(e0,e1);n2=(n*n).sum(1);valid=n2>1e-24
 bt=(p-a);w=np.divide(np.einsum('ij,ij->i',bt,n),n2,out=np.zeros_like(n2),where=valid);proj=p-w[:,None]*n;v=proj-a
 d00=(e0*e0).sum(1);d01=(e0*e1).sum(1);d11=(e1*e1).sum(1);d20=(v*e0).sum(1);d21=(v*e1).sum(1);det=d00*d11-d01*d01
 u=np.divide(d11*d20-d01*d21,det,out=np.zeros_like(det),where=abs(det)>1e-24);vv=np.divide(d00*d21-d01*d20,det,out=np.zeros_like(det),where=abs(det)>1e-24)
 dist=np.where(valid&(u>=0)&(vv>=0)&(u+vv<=1),w*w*n2,np.inf)
 for x,y in [(a,b),(b,c),(c,a)]:
  e=y-x;nn=(e*e).sum(1);k=np.clip(np.divide(np.einsum('ij,ij->i',p-x,e),nn,out=np.zeros_like(nn),where=nn>0),0,1);q=p-x-k[:,None]*e;dist=np.minimum(dist,(q*q).sum(1))
 dd=float(np.sqrt(dist.min()));return dd>=R-1e-9,min(dd,R)
def bread_hit(o,d,dist):
 safe=np.where(abs(d)>1e-14,d,1e-14);a=(bb[:,0,:]-o)/safe;b=(bb[:,1,:]-o)/safe;n=np.maximum(np.minimum(a,b).max(1),0);f=np.minimum(np.maximum(a,b).min(1),dist)
 return bool(np.any(f>=n))
res=[]
for xp,yp in cameraPlan:
 eye=np.array([xp-4.8,6.4-yp,1.62]);F=aim-eye;F/=np.linalg.norm(F);RR=np.cross(F,[0,0,1]);RR/=np.linalg.norm(RR);U=np.cross(RR,F)
 def proj(t):
  v=t-eye;dep=v@F;good=dep>1e-5;dp=np.where(good,dep,1e-5);x=(1+v@RR/(dp*tanH))*320;y=(1-v@U/(dp*tanV))*180
  lo=np.stack((x.min(1),y.min(1)),axis=-1);hi=np.stack((x.max(1),y.max(1)),axis=-1)
  return np.where(good.all(1)[:,None],lo,-np.inf),np.where(good.all(1)[:,None],hi,np.inf),good.any(1)
 rawproj=proj(raw);devproj=proj(device);lo=np.floor(devproj[0].min(0)).astype(int);hi=np.ceil(devproj[1].max(0)).astype(int);inside=12<=lo[0]<hi[0]<=628 and 12<=lo[1]<hi[1]<=348
 route=[];start=np.array([1.2-4.8,6.4-12.1]);end=eye[:2];count=int(math.ceil(np.linalg.norm(end-start)/.18))+1
 for point in np.linspace(start,end,count):
  for z in (.30,.80,1.20,1.62,1.80):
   ok,d=nearest_guard([point[0],point[1],z]);route.append((ok,d))
 near=[]
 for d in [F,*[(F+sx*RR*tanH+sy*U*tanV)/np.linalg.norm(F+sx*RR*tanH+sy*U*tanV)for sx in(-1,1)for sy in(-1,1)]]:
  near.append(hit(eye,d,data(alltri,list(labels)+list(devlab)),.35)is None)
 def ray(px,py,t,labels,project):
  lo0,hi0,vis=project;ix=np.flatnonzero(vis&(px>=lo0[:,0]-1e-6)&(px<=hi0[:,0]+1e-6)&(py>=lo0[:,1]-1e-6)&(py<=hi0[:,1]+1e-6))
  d=F+RR*(px*2/640-1)*tanH+U*(1-py*2/360)*tanV;d/=np.linalg.norm(d)
  return (hit(eye,d,data(t[ix],np.asarray(labels)[ix]))if len(ix)else None),d
 counts=collections.Counter();screen=0;boxBread=0;vis=0
 if inside:
  for py in np.linspace(lo[1]+.5,hi[1]-.5,11):
   for px in np.linspace(lo[0]+.5,hi[0]-.5,11):
    q,d=ray(px,py,device,devlab,devproj);b0,_=ray(px,py,raw,labels,rawproj)
    if not q or(b0 and q[1]>=b0[1]-1e-6):continue
    prev=b0[0]if b0 else'world';counts[prev]+=1;vis+=1;screen+=int('Inactive touch screen'in q[0]);boxBread+=int(bread_hit(eye,d,q[1]))
 good=inside and all(x[0]for x in route) and all(near) and vis>=10 and screen>=3 and boxBread==0 and set(counts)<=set([own,GLASS]) and counts.get(GLASS,0)==0
 q={'cameraPlan':[xp,yp,1.62],'aimPlan':[7.35,11.1,1.12],'cameraWorld':eye.tolist(),'aimWorld':aim.tolist(),'lensMm':24,'projectionBoundsPx':[lo.tolist(),hi.tolist()],'frameMargin12':bool(inside),'routeSamples':len(route),'routeSyntheticClearance23cm':bool(all(x[0]for x in route)),'routeMinCappedM':min(x[1]for x in route),'nearFive35cm':near,'sourceVisibleSamples':vis,'sourceScreenSamples':screen,'sourcePriorOwners':dict(counts),'sourceOldBreadBoxRayBeforeDevice':boxBread,'candidateZeroOtherAndGlassSparse':bool(good),'denseSourceScreen':None}
 # Only after sparse admissibility, evaluate full local ROI exact source pixel centers. No full render.
 if good:
  dense=collections.Counter();sc=0;oldp=0;v=0
  for y in range(lo[1],hi[1]+1):
   for x in range(lo[0],hi[0]+1):
    h,d=ray(x+.5,y+.5,device,devlab,devproj);b0,_=ray(x+.5,y+.5,raw,labels,rawproj)
    if not h or(b0 and h[1]>=b0[1]-1e-6):continue
    dense[b0[0]if b0 else'world']+=1;v+=1;sc+=int('Inactive touch screen'in h[0]);oldp+=int(bread_hit(eye,d,h[1]))
  q['denseSourceScreen']={'devicePixels':v,'screenPixels':sc,'sourcePriorOwners':dict(dense),'breadBoxRayBeforeDevice':oldp,'eligibleOnlySameCashNoGlass':bool(v>=150 and sc>=30 and set(dense)=={own} and oldp==0)}
 res.append(q);print(q,flush=True)
eligible=[x for x in res if x['denseSourceScreen']and x['denseSourceScreen']['eligibleOnlySameCashNoGlass']]
out={'terminal':'SOURCE_ONLY_NEW_CHECKOUT_CAMERA_SCREEN_SEPARATE_PRIOR_HOLD','fixedReferencePoseWorld':devpos.tolist(),'oldStaticHoldSHA':H(D/'actual-static/receipt.json'),'oldCameraNotSuperseded':True,'sameSourceGLB':H(R),'candidateCameras':res,'selected':max(eligible,key=lambda q:q['denseSourceScreen']['screenPixels'])if eligible else None,'syntheticCollisionNotPhysicalOrPublicRoute':True,'nativeMutation':False,'actualBlender':False,'actualRender':False}
(D/'separate-camera-source-screen.json').write_text(json.dumps(out,indent=2)+'\n');print('selected',out['selected'])
