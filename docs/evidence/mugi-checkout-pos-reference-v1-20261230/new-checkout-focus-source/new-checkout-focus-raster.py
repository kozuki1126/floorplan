"""Source-only exact triangle projection; validate masks vs real V1 Blender before new goal."""
from pathlib import Path as P
import json,numpy as np,hashlib,collections,time
D=P('/tmp/mugi-checkout-pos-reference-v1');s=(D/'source-support.py').read_text();s=s[:s.index('# Same 61-830')];ns={};exec(compile(s,'<source prelude>','exec'),ns);globals().update(ns)
old=np.load(D/'actual-static/masks.npz',allow_pickle=False);GLASS='facade-element:facade-elevation-1n3rokf1y6pyga:facade-cell:facade-elevation-1n3rokf1y6pyga:facade-bay-0aoiws31i0lmkw:9955-0-1422-3000:glazing:vision-glass';SCREEN='Material batch Inactive touch screen surface';devtri=dev+np.array([2.55,-4.7,.9]);assert len(devtri)==1020
pre=json.loads((D/'separate-camera-source-screen.json').read_bytes());q=pre['candidateCameras'][-1];assert q['cameraPlan']==[7.2,12.1,1.62]and q['routeSyntheticClearance23cm'] and all(q['nearFive35cm'])and set(q['sourcePriorOwners'])=={own,'Shell_Floor'}
route=json.loads((D/'separate-camera-bread-route-audit.json').read_bytes());assert route['rows'][-1]['threshold23cmPass']
W,Ht=640,360;tanH=18/24;tanV=tanH*9/16
roles=sorted(set(labels));ids={k:i+1 for i,k in enumerate(roles)};dr=sorted(set(devlab));di={k:i+1 for i,k in enumerate(dr)}
def raster(t,roles,eye,aim):
 F=aim-eye;F/=np.linalg.norm(F);RR=np.cross(F,[0,0,1]);RR/=np.linalg.norm(RR);U=np.cross(RR,F)
 a=t-eye;v=np.stack([a@RR,a@U,a@F],axis=-1)
 Z=np.zeros((Ht,W),np.float64);M=np.zeros((Ht,W),np.int32);clip=.05
 # For near-plane crossing polygons, clip exactly to same camera plane; no blind cull.
 def cliptri(ts):
  poly=[];p=ts[-1];inside=p[2]>=clip
  for x in ts:
   cur=x[2]>=clip
   if cur!=inside:
    k=(clip-p[2])/(x[2]-p[2]);poly.append(p+k*(x-p))
   if cur:poly.append(x)
   p=x;inside=cur
  if len(poly)<3:return []
  return [np.asarray([poly[0],poly[i],poly[i+1]])for i in range(1,len(poly)-1)]
 def draw(ts,code):
  dep=ts[:,2];p=np.column_stack(((1+ts[:,0]/(dep*tanH))*W*.5,(1-ts[:,1]/(dep*tanV))*Ht*.5))
  lo=np.maximum(np.floor(p.min(0)).astype(int),0);hi=np.minimum(np.ceil(p.max(0)).astype(int),[W,Ht])
  if np.any(hi<=lo):return
  xx,yy=np.meshgrid(np.arange(lo[0],hi[0])+.5,np.arange(lo[1],hi[1])+.5);u=p[1]-p[0];w=p[2]-p[0];det=u[0]*w[1]-u[1]*w[0]
  if abs(det)<1e-12:return
  dx=xx-p[0,0];dy=yy-p[0,1];a=(dx*w[1]-dy*w[0])/det;b=(u[0]*dy-u[1]*dx)/det;c=1-a-b;ok=(a>=-1e-12)&(b>=-1e-12)&(c>=-1e-12);iv=c/dep[0]+a/dep[1]+b/dep[2]
  zz=Z[lo[1]:hi[1],lo[0]:hi[0]];win=ok&(iv>zz);zz[win]=iv[win];M[lo[1]:hi[1],lo[0]:hi[0]][win]=code
 allfront=(v[:,:,2]>=clip).all(1);some=(v[:,:,2]>=clip).any(1)
 vv=v[allfront];d=vv[:,:,2];x=(1+vv[:,:,0]/(d*tanH))*W*.5;y=(1-vv[:,:,1]/(d*tanV))*Ht*.5
 visible=(x.max(1)>=0)&(x.min(1)<=W)&(y.max(1)>=0)&(y.min(1)<=Ht)
 idx=np.flatnonzero(allfront)[visible];cross=np.flatnonzero(some&~allfront)
 for i in idx:draw(v[i],int(roles[i]))
 for i in cross:
  for ts in cliptri(v[i]):draw(ts,int(roles[i]))
 return Z,M
rawcodes=np.array([ids[k]for k in labels]);devcodes=np.array([di[k]for k in devlab])
def run(eye,aim):
 t=time.monotonic();z,m=raster(raw,rawcodes,np.asarray(eye),np.asarray(aim));dz,dm=raster(devtri,devcodes,np.asarray(eye),np.asarray(aim));new=(dz>z+1e-10)&(dm>0);screen=new&(dm==di[SCREEN]);print('raster seconds',time.monotonic()-t,'device',int(new.sum()),flush=True);return m,new,screen,z,dz
m,p,sc,z,dz=run([-3.6,-5.7,1.62],[.4,-2.7,1.15])
v1={'deviceDiff':int((p!=old['device']).sum()),'screenDiff':int((sc!=old['screen']).sum()),'cashDiff':int(((m==ids[own])!=old['cash']).sum()),'glassDiff':int(((m==ids[GLASS])!=old['glass']).sum())}
print('V1 exact source baseline validation',v1,flush=True)
out={'terminal':'HOLD_NEW_CHECKOUT_RASTER_VALIDATION','originalStaticHOLD':H(D/'actual-static/receipt.json'),'priorCamera4ScreenSHA':H(D/'separate-camera-source-screen.json'),'preregSHA':H(D/'NEW-CHECKOUT-FOCUS-PREREG.md'),'v1ActualSourceMaskValidation':v1,'nativeMutation':False,'actualBlender':False,'actualRender':False,'physicalSupportAdmission':False,'oldHOLDUnchanged':True}
if any(x>2 for x in v1.values()):
 (D/'new-checkout-focus-raster.json').write_text(json.dumps(out,indent=2)+'\n');raise SystemExit(2)
m,p,sc,z,dz=run(q['cameraWorld'],q['aimWorld']);glassIDs=[i for k,i in ids.items()if k.endswith('glazing:vision-glass') or 'glass' in k.lower() and k.startswith('opening-')]
cash=m==ids[own];floor=m==ids['Shell_Floor'];glass=np.isin(m,glassIDs);others=p&~(cash|floor)
counts={roles[k-1]if k else'world':int((m[p]==k).sum())for k in np.unique(m[p])}
# Existing CG bread envelopes: conservative candidate-before-bread check along exact view ray and route.
FOLD=REPO/'docs/audit-evidence/2026-12-29-mugi-bread1-source';bb=np.asarray([([a[0],-b[2],a[1]],[b[0],-a[2],b[1]])for x in json.loads((FOLD/'static-V2-receipt.json').read_bytes())['props']for a,b in [x['boxGlTF']]])
eye=np.asarray(q['cameraWorld']);aim=np.asarray(q['aimWorld']);F=aim-eye;F/=np.linalg.norm(F);RR=np.cross(F,[0,0,1]);RR/=np.linalg.norm(RR);U=np.cross(RR,F)
by,bx=np.where(p);breadHit=0
for y,x in zip(by,bx):
 d=F+RR*((x+.5)*2/W-1)*tanH+U*(1-(y+.5)*2/Ht)*tanV;d/=np.linalg.norm(d);distance=1/dz[y,x]/float(d@F)
 safe=np.where(abs(d)>1e-14,d,1e-14);a=(bb[:,0,:]-eye)/safe;b=(bb[:,1,:]-eye)/safe;near=np.maximum(np.minimum(a,b).max(1),0);far=np.minimum(np.maximum(a,b).min(1),distance)
 breadHit+=int(np.any(far>=near))
vals={'devicePixels':int(p.sum()),'screenPixels':int(sc.sum()),'cashBefore':int(cash.sum()),'cashIntercept':int((p&cash).sum()),'glassBefore':int(glass.sum()),'glassIntercept':int((p&glass).sum()),'floorBefore':int(floor.sum()),'floorIntercept':int((p&floor).sum()),'otherIntercept':int(others.sum()),'breadConservativeRay':breadHit,'sourcePriorOwnerCounts':counts}
g={'deviceMin150':vals['devicePixels']>=150,'screenMin30':vals['screenPixels']>=30,'cashRetain95':vals['cashBefore']>0 and vals['cashIntercept']<=.05*vals['cashBefore'],'allGlazingRetained':vals['glassIntercept']==0,'onlySameCashBlankFloor':vals['otherIntercept']==0,'oldBreadZero':breadHit==0,'cameraAndRouteSource':q['frameMargin12']and q['routeSyntheticClearance23cm']and all(q['nearFive35cm'])and route['rows'][-1]['threshold23cmPass']}
out.update(terminal='PASS_NEW_CHECKOUT_FOCUS_SOURCE_SCREEN_ONLY'if all(g.values())else'HOLD_NEW_CHECKOUT_FOCUS_SOURCE_SCREEN',newCamera=q['cameraPlan'],fixedReferencePose=[2.55,-4.7,.9],values=vals,gates=g,blankFloorInterceptPct=100*vals['floorIntercept']/vals['floorBefore']if vals['floorBefore']else None)
(D/'new-checkout-focus-raster.json').write_text(json.dumps(out,indent=2)+'\n');np.savez_compressed(D/'new-checkout-focus-raster-masks.npz',sourceOwner=m,device=p,screen=sc,cash=cash,floor=floor,glass=glass,roles=np.asarray(roles));print(json.dumps(out,indent=2))
