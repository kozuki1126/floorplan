"""Raw source model ROI first-hit screening of seven previously fixed positions. No Blender/render."""
from pathlib import Path as P
import json,numpy as np,hashlib,collections,time
D=P('/tmp/mugi-checkout-pos-reference-v1');s=(D/'source-support.py').read_text();s=s[:s.index('# Same 61-830')];ns={};exec(compile(s,'<exact source prelude>','exec'),ns);globals().update(ns)
old=np.load(D/'actual-static/masks.npz',allow_pickle=False);oldr=json.loads((D/'actual-static/receipt.json').read_bytes());assert oldr['terminal']=='HOLD_MUGI_POS_STATIC' and oldr['sourceChecks']['glassBefore']==1786 and oldr['sourceChecks']['glassIntercept']==104
a=np.load(B/'source-owner-masks.npz',allow_pickle=False);assert np.array_equal(a['nativeOwner'],old['native'])and np.array_equal(a['propIndex'],old['bread'])
GLASS='facade-element:facade-elevation-1n3rokf1y6pyga:facade-cell:facade-elevation-1n3rokf1y6pyga:facade-bay-0aoiws31i0lmkw:9955-0-1422-3000:glazing:vision-glass'
eye=np.array([1.2-4.8,6.4-12.1,1.62]);aim=np.array([5.2-4.8,6.4-9.1,1.15]);F=aim-eye;F/=np.linalg.norm(F);RR=np.cross(F,[0,0,1]);RR/=np.linalg.norm(RR);U=np.cross(RR,F);tanH=18/24;tanV=tanH*9/16
def projection(t):
 v=t-eye;dep=v@F;good=dep>1e-5;dp=np.where(good,dep,1e-5)
 x=(1+v@RR/(dp*tanH))*320;y=(1-v@U/(dp*tanV))*180
 lo=np.stack((x.min(1),y.min(1)),axis=-1);hi=np.stack((x.max(1),y.max(1)),axis=-1)
 # Camera-plane-crossing triangles are intentionally not culled in either axis.
 lo=np.where(good.all(1)[:,None],lo,-np.inf);hi=np.where(good.all(1)[:,None],hi,np.inf)
 visible=good.any(1);return lo,hi,visible
def hproj(px,py,t,labels,project):
 lo,hi,vis=project;inds=np.flatnonzero(vis&(px>=lo[:,0]-1e-6)&(px<=hi[:,0]+1e-6)&(py>=lo[:,1]-1e-6)&(py<=hi[:,1]+1e-6))
 if not len(inds):return None
 d=F+RR*(px*2/640-1)*tanH+U*(1-py*2/360)*tanV;d/=np.linalg.norm(d)
 return hit(eye,d,data(t[inds],np.asarray(labels)[inds]))
poses=[2.55,2.65,2.75,2.85,2.95,3.05,3.15];rawproj=projection(raw)
union=[]
for x in poses:
 t=dev+np.array([x,-4.7,.9]);pr=projection(t);lo=np.floor(pr[0].min(0)).astype(int);hi=np.ceil(pr[1].max(0)).astype(int)
 union.append((lo,hi,t,pr))
umin=np.min([x[0]for x in union],axis=0);umax=np.max([x[1]for x in union],axis=0);assert 0<=umin[0]<umax[0]<640 and 0<=umin[1]<umax[1]<360
# Tight per-pixel projected triangle cull; screen all candidates at actual pixel centers.
hits={};t0=time.monotonic()
for y in range(umin[1],umax[1]+1):
 for x in range(umin[0],umax[0]+1):
  hits[(x,y)]=hproj(x+.5,y+.5,raw,labels,rawproj)
print('source ROI',len(hits),'sec',time.monotonic()-t0,flush=True)
sr=json.loads((D/'location-screen.json').read_bytes());res=[]
for pose,(lo,hi,t,pr) in zip(poses,union):
 m=np.zeros((360,640),bool);scr=m.copy();owners=collections.Counter();unc=0
 for y in range(lo[1],hi[1]+1):
  for x in range(lo[0],hi[0]+1):
   v=hproj(x+.5,y+.5,t,devlab,pr);q=hits[x,y]
   if not v or(q and v[1]>=q[1]-1e-6):continue
   prev=q[0]if q else'world';m[y,x]=True;scr[y,x]='Inactive touch screen' in v[0];owners[prev]+=1
   # Require the existing actual Blender owner identity for exact allowed facade/cash on each source candidate ray.
   if (old['cash'][y,x] and prev!=own)or(old['glass'][y,x] and prev!=GLASS)or(prev==own and not old['cash'][y,x])or(prev==GLASS and not old['glass'][y,x]):unc+=1
 values={'device':int(m.sum()),'screen':int(scr.sum()),'cash':int((m&old['cash']).sum()),'glass':int((m&old['glass']).sum()),'other':int((m&~(old['cash']|old['glass'])).sum()),'oldBread':int((m&(old['bread']>=0)).sum()),'floor':int((m&old['floor']).sum()),'sourceOwnerMismatch':unc}
 sparse=next(k for k in sr['candidates']if k['pos'][0]==pose)
 ok=values['device']>=150 and values['screen']>=30 and values['cash']<=.05*int(old['cash'].sum()) and values['glass']<=min(250,.05*int(old['glass'].sum())) and all(values[k]==0 for k in ['other','oldBread','floor','sourceOwnerMismatch'])and sparse['support9'] and sparse['conflicts']==0
 res.append({'pos':pose,'localXmm':round((2.85-pose)*1000),'values':values,'rawPreviousOwners':dict(owners),'support9':sparse['support9'],'sourceAabbConflicts':sparse['conflicts'],'sourceEligible':bool(ok)})
 if pose==2.55:
  print('v1 predicted',values,'actual add',oldr['sourceChecks']['devicePixels'],oldr['sourceChecks']['screenPixels'],oldr['sourceChecks']['glassIntercept'],'mask differing pixels',int((m!=old['device']).sum()),flush=True)
  res[-1]['v1ActualDeviceMaskDiff']=int((m!=old['device']).sum());res[-1]['v1ActualScreenMaskDiff']=int((scr!=old['screen']).sum())
 print(res[-1],flush=True)
oldx=res[0];assert oldx['v1ActualDeviceMaskDiff']<=2 and oldx['v1ActualScreenMaskDiff']<=2,'source vs Blender unresolved'
eligible=[x for x in res[1:]if x['sourceEligible']]
pick=min(eligible,key=lambda x:(x['values']['glass'],-x['values']['screen'],-x['values']['device']))if eligible else None
out={'terminal':'SOURCE_ONLY_DENSE_ALTERNATE_SCREEN','originalActualHoldSHA':H(D/'actual-static/receipt.json'),'originalActualOwnerMaskSHA':H(D/'actual-static/masks.npz'),'sourceGLB':H(R),'exactDeviceSHA':H(A),'allSeven':res,'selected':pick,'noNativeMutation':True,'actualBlender':False,'actualRender':False,'sameGates':True}
(D/'dense-source-alternative.json').write_text(json.dumps(out,indent=2)+'\n');print('selected',pick)
