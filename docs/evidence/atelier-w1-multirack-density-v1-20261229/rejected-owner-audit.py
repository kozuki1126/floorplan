"""Source-only per-candidate owner projection diagnosis after actual unrelated-native owner HOLD."""
from pathlib import Path as P
import json,numpy as np,hashlib
D=P('/tmp/atelier-w1-multirack-density-v1')
s=(D/'plan-density.py').read_text();s=s[:s.index('# Only candidate cloth')];ns={};exec(compile(s,'<source-prelude>','exec'),ns);globals().update(ns)
r=json.loads((D/'actual-static/receipt.json').read_text());assert r['terminal']=='HOLD_MULTIRACK_DENSITY_ACTUAL_STATIC' and 'no unrelated native owner intercept' in r['failure']
recipe=json.loads((D/'mesh-recipe.json').read_text());assert len(recipe['garments'])==13
allowedRack={'fx-atelier-left1','fx-atelier-left2','fx-atelier-right1'}
ok=lambda k:k in allowedRack or k=='Shell_Floor' or k.startswith('wall-atelier-') or (k.startswith('CG_ONLY_ATELIER_')and k.endswith(('_cloth','_hook','_hanger_left','_hanger_right')))
forbidden=[i+1 for i,k in enumerate(roles)if not ok(k)];forbidmask=np.isin(mask,forbidden)
def projected(rows,full=True):
 masks=[];clothm=[];marg=[]
 for f in plan['wide']['frames']:
  m=np.zeros((180,320),bool);cm=m.copy();bb=[]
  for o,v in rows:
   if not full and not o['name'].endswith('_cloth'):continue
   p=project(f,v)
   if p is None:continue
   bb.append(p);a=cm if o['name'].endswith('_cloth')else m
   for t in o['triangles']:fill(p,t,a)
  masks.append(m|cm);clothm.append(cm)
  if bb:
   p=np.concatenate(bb);marg.append(float(2*min(p[:,0].min(),p[:,1].min(),320-p[:,0].max(),180-p[:,1].max())))
  else:marg.append(-1e6)
 return np.stack(masks),np.stack(clothm),marg
def counts(full,cloth):
 return [{'frame':i,'clothProj':int(cloth[i].sum()),'clothNonOld':int((cloth[i]&~oldmask[i]).sum()),'forbiddenProjectedPixels':int((full[i]&forbidmask[i]).sum()),'forbiddenProjectedOwners':{roles[c-1]:int((full[i]&(mask[i]==c)).sum())for c in forbidden if (full[i]&(mask[i]==c)).any()}}for i in range(8)]
sel=[]
for g in recipe['garments']:
 rr=[(o,np.asarray(o['verticesM']))for o in recipe['objects']if o['garment']==g['id']]
 f,c,_=projected(rr);ss=counts(f,c);sel.append({'id':g['id'],'host':g['host'],'frame0ForbiddenProjection':ss[0]['forbiddenProjectedOwners'],'allFrames':ss})
# Conservative screen: current fixed-camera positions, first quick cloth silhouette then full geometry only if clean.
xs=[-3.075,-2.855,-2.775,-2.615,-2.535,-2.375,-2.295,-2.075];clean=[];total=0
for host in hosts:
 for k,x in enumerate(xs):
  for i in range(1,5):
   rr=body(i,host,x);f,c,marg=projected(rr,False);total+=1
   if min(marg)<1.5 or not(c.sum(axis=(1,2))>0).all()or (f&forbidmask).any():continue
   f,c,marg=projected(rr,True)
   if min(marg)<1.5 or (f&forbidmask).any():continue
   clean.append({'key':f'{host}-{k}-{i}','host':host,'slot':k,'x':x,'variant':i,'full':f,'cloth':c,'margin':marg,'rows':counts(f,c)})
# Absolute optimistic union of all clean variants, even mutually exclusive alternatives, bounds target opportunity in conservative screen only.
if clean:union=np.logical_or.reduce([x['cloth']for x in clean])
else:union=np.zeros_like(oldmask)
n=(union&~oldmask).sum(axis=(1,2));totalCloth=oldcount+n
def plain(a):return {k:v for k,v in a.items()if k not in ('full','cloth')}
res={'terminal':'SOURCE_ONLY_REJECTED_OWNER_PROJECTION_DIAGNOSIS','actualHoldReceiptSHA':H(D/'actual-static/receipt.json'),'actualFirstFailure':r['failure'],'geometrySupport52ActualPassed':len(r['supports'])==52,'geometryMeshOverlap52ActualReached':len(r['meshOverlap'])==52,'actualDensityOrRouteTerminalReached':False,'selected13PerCandidate':sel,'testedVariants':total,'conservativeNoForbiddenProjectedOverlapChoices':[plain(a)for a in clean],'conservativeCleanChoices':len(clean),'optimisticUnionEvenMutuallyExclusive':n.tolist(),'optimisticTotalCloth':totalCloth.tolist(),'optimisticMedianTotalCloth':float(np.median(totalCloth)),'targetMin3456':bool((totalCloth>=3456).all()),'targetMedian4032':bool(np.median(totalCloth)>=4032),'caveat':'Projected intersections are conservative (prior native depth unknown), not actual per-candidate occlusion. This upper bound pertains to the conservatively clean source screen only, not every possible model/camera scenario. No actual Blender or render.'}
(D/'rejected-owner-audit.json').write_text(json.dumps(res,indent=2)+'\n');print([(x['id'],x['frame0ForbiddenProjection'])for x in sel]);print('clean',len(clean),'union',n.tolist(),'total',totalCloth.tolist(),'median',res['optimisticMedianTotalCloth'])
