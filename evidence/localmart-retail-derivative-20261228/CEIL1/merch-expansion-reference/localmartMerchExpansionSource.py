#!/usr/bin/env python3
"""LOCAL MART CEIL1, 12 explicit ceiling OFF references and analytic receiver preflight.
No native source edit, no Blender, no lighting photometry or installation certification."""
import pathlib,json,struct,hashlib,math
import numpy as np
P=pathlib.Path;H=lambda b:hashlib.sha256(b).hexdigest()
def need(v,s):
 if not v:raise ValueError(s)
def load(p,sha):
 b=P(p).read_bytes();need(H(b)==sha,'source SHA '+str(p));return b
root=P('/workspace/scratch/ccdb7c42ce26/floorplan-recovered-repo')
native=json.loads(load('/tmp/localmart-derivative-source/localmart-CEIL1.floorplan.json','ae5564a9bbc851220c07d8283f5c2d4a3c373b31be3bf3296df51cfe1d61228b'))
raw=load('/tmp/offline-cg-result-localmart-ceil1-b-v3/worker/offline-diagnostic.glb','474a85fb4431da6776193060364568b79deee5e088a0f2df55c5a90864a89283')
asset=load(root/'src/assets/builtin/panasonic-xfx450denle9-v0.1.1-near.glb','319c2fe0d1ebf6a4c6948d4c68686574d453a00af76851fa527bd85914b2919e')
catalog=json.loads(load(root/'assets/catalog/panasonic-xfx450denle9.json','c1b609c8e55d537eacb3bd22801ef45ad92dcdf0908967fe928293d056032305'))
need(len(native['ceilings'])==1 and native['ceilings'][0]['id']=='ceiling-mart-fitout-reference-ceil1' and native['ceilings'][0]['elevation']==2.64 and len(native['fixtures'])==21 and len(native['assets'])==10,'native source host')
need(catalog['dimensionsMm']=={'width':1250,'depth':230,'height':50}and catalog['placementMode']=='ceiling','source catalog')
rows=[
('stock',1650,1100,0),('chilled-west',5200,1450,0),('chilled-east',8900,1450,0),
('staff-north',1650,3650,90),('central-north',5200,3650,90),('east-north',8900,3650,90),
('staff-south',1650,5950,90),('central-south',5200,5950,90),('east-south',8900,5950,90),
('checkout',1650,8150,0),('entry',5200,8150,0),('frozen',8900,8150,0)]
def V(p):return np.array([p[0]/1000-5.4,4.8-p[1]/1000,p[2]/1000])
def world2plan(p):return [(p[0]+5.4)*1000,(4.8-p[1])*1000,p[2]*1000]
# Raw glTF parsing independent actual source vertices, no proxy source shapes.
def triangles(blob,reference=None,pos=None,rotation=0):
 n=struct.unpack_from('<I',blob,12)[0];g=json.loads(blob[20:20+n]);bb=blob[28+n:];T=[];roles=[]
 def acc(i):
  a=g['accessors'][i];v=g['bufferViews'][a['bufferView']];dt=np.dtype({5126:'<f4',5125:'<u4',5123:'<u2',5121:'u1'}[a['componentType']]);k={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}[a['type']];off=v.get('byteOffset',0)+a.get('byteOffset',0)
  return np.ndarray((a['count'],k),dtype=dt,buffer=bb,offset=off,strides=(v.get('byteStride',dt.itemsize*k),dt.itemsize)).copy()
 def rec(i,m,props):
  q=g['nodes'][i]
  need(not any(k in q for k in ('translation','rotation','scale')),'matrix-only raw scope')
  m=m@np.asarray(q.get('matrix',np.eye(4).T.ravel())).reshape(4,4).T;props={**props,**q.get('extras',{})}
  if 'mesh'in q:
   for prim in g['meshes'][q['mesh']]['primitives']:
    if prim.get('mode',4)!=4:continue
    pts=acc(prim['attributes']['POSITION']).astype(float)@m[:3,:3].T+m[:3,3];pts=pts[:,[0,2,1]];pts[:,1]*=-1
    if pos is not None:
     if rotation==90:pts[:,:2]=pts[:,[1,0]]*np.array([-1,1])
     pts+=V(pos)
    ii=acc(prim['indices']).ravel().reshape(-1,3)if 'indices'in prim else np.arange(len(pts)).reshape(-1,3)
    tr=pts[ii];T.append(tr)
    name=q.get('name','');role='cg-reference|'+reference+'|'+name if reference else str(props.get('selectableType',props.get('facadeRole','unclassified')))+'|'+str(props.get('selectableId',props.get('sourceOpeningId',props.get('sourceWallId'))))
    roles.extend([(role,name)]*len(tr))
  for j in q.get('children',[]):rec(j,m,props)
 for i in g['scenes'][g.get('scene',0)]['nodes']:rec(i,np.eye(4),{})
 return np.concatenate(T),roles
T,roles=triangles(raw);need(len(T)==86702,'actual CEIL1 source triangles')
base_count=len(T);allT=[T];allroles=list(roles);refs=[]
for role,x,y,rot in rows:
 ref='cg-only-localmart-ceil1-xfx-'+role
 dx,dy=(625,115)if rot==0 else (115,625)
 rect=[x-dx,y-dy,x+dx,y+dy]
 need(75<rect[0]<rect[2]<10725 and 75<rect[1]<rect[3]<9525,'host outer wall clear '+ref)
 def overlap(a,b):return max(0,min(a[2],b[2])-max(a[0],b[0]))*max(0,min(a[3],b[3])-max(a[1],b[1]))
 need(not any(overlap(rect,w)>0 for w in [[0,2140,3360,2260],[3240,0,3360,2260]]),'host stock partition clear '+ref)
 need(not any(overlap(rect,q['rectMm'])>0 for q in refs),'reference fixture collision')
 tr,rl=triangles(asset,ref,[x,y,2590],rot);lo=tr.reshape(-1,3).min(axis=0);hi=tr.reshape(-1,3).max(axis=0)
 need(np.allclose([min(lo[0],hi[0]),min(lo[1],hi[1]),lo[2],max(lo[0],hi[0]),max(lo[1],hi[1]),hi[2]],[V([rect[0],rect[3],2590])[0],V([rect[0],rect[3],2590])[1],2.59,V([rect[2],rect[1],2640])[0],V([rect[2],rect[1],2640])[1],2.64],atol=.0001,rtol=0),'source fixture exact envelope '+ref)
 allT.append(tr);allroles.extend(rl);refs.append({'id':ref,'sourceRole':role,'centerMm':[x,y],'rotationDeg':rot,'rectMm':rect,'hostId':'ceiling-mart-fitout-reference-ceil1','flMm':[2590,2640],'sourceAssetSha':H(asset),'fixedGeometryTriangles':len(tr),'analyticReference':{'centerMmFL':[x,y,2589],'sizeMm':[1210,76],'rotationDeg':rot,'linearRGB':[1,1,1],'illustrativeEnergyW':36,'scope':'CG reference proxy only: no photometry or real electrical load'}})
T=np.concatenate(allT);v=T[:,0];u=T[:,1]-v;w=T[:,2]-v
def hit(e,d):
 d=np.asarray(d,dtype=float);d/=np.linalg.norm(d);p=np.cross(d,w);det=np.sum(u*p,axis=1);ok=np.abs(det)>1e-10;iv=np.divide(1,det,out=np.zeros_like(det),where=ok);s=e-v;uu=iv*np.sum(s*p,axis=1);q=np.cross(s,u);ww=iv*np.sum(d*q,axis=1);dist=iv*np.sum(w*q,axis=1);ok&=(uu>=-1e-9)&(ww>=-1e-9)&(uu+ww<=1+1e-9)&(dist>1e-5);ii=np.where(ok)[0]
 if not len(ii):return None
 j=int(ii[np.argmin(dist[ii])]);return {'role':allroles[j][0],'name':allroles[j][1],'planMmFL':world2plan(e+dist[j]*d),'distanceMm':float(dist[j]*1000)}
# Extend exactly the verified MERCH1 A reference; independent branches B-can and B-PET.
ma=json.loads(load('/tmp/localmart-merch1-actual-import-NEW.json','9fe0f6df5f67903e18e6d7145638b3d24f70313f1c05907ee0a4f1f38046bd9e'))
vis=json.loads(load('/tmp/localmart-merch1-reference-actual-NEW/receipt.json','fc20212f74631316f6ef2607c39083f1b41f6e45ecbd7bd48341cbcb05b38d37'))
can=load('/tmp/merch1-can-actual-20261228/near.glb','cc1ea9141213673228d0636e0e58c61ab5529e474e48eee49d149b40b98d7009')
pet=load('/tmp/merch2-bottle-actual-20261228/near.glb','da3f85fc6e19c6a02cedc9e38991c180349c9e163393d9f7f5f27997d5eda60b')
petProof=json.loads(load('/tmp/merch2-bottle-actual-20261228-verify.log','742b93e9c9c1614c569879b2458d63e64034a1902fa57bc92662612b57a286b4'))
need(ma['terminal']=='PASS_LOCALMART_MERCH1_ACTOR_IMPORT_AND_REFRIGERATION_CAMERA_REFERENCE_ONLY'and ma['directFirstHitCount']==1976 and len(ma['actors'])==8 and ma['canSha']==H(can) and vis['terminal']=='PASS_LOCAL_MERCH1_ACTOR_VISIBILITY_ONLY_WHOLE_VISUAL_HOLD'and vis['a0a1DecodedRgbExact'],'existing 8 actual actor/visibility lineage')
need(petProof['terminal']=='PASS_RAW_NEUTRAL_CAPPED_PET_CG_ONLY_NOT_PRODUCT_OR_PLACED'and petProof['results'][0]['sha256']==H(pet)and petProof['results'][0]['triangles']==2104,'new PET source actual raw only, not placed')
def actor(ref,xyz,typ,owner):
 asset0=can if typ=='neutral-can'else pet;dia,height,tris=(66,122,860)if typ=='neutral-can'else(60,184,2104)
 tr,rl=triangles(asset0,ref,xyz,0);need(len(tr)==tris,'exact actor triangle count')
 wp=tr.reshape(-1,3);lo=wp.min(axis=0);hi=wp.max(axis=0);r=dia/2;x,y,z=xyz;a=V([x-r,y+r,z]);b=V([x+r,y-r,z+height])
 need(np.max(np.abs(np.concatenate((lo-a,hi-b))))<=.0000002,'exact actor world envelope '+ref)
 return {'id':ref,'type':typ,'owner':owner,'centerMmFL':xyz,'diameterMm':dia,'heightMm':height,'sourceAssetSha':H(asset0),'triangles':tris,'worldBoundsM':np.concatenate((lo,hi)).tolist()},tr,rl
baseline=[];BT=[T];BR=list(allroles)
for i,a in enumerate(ma['actors']):
 xyz=[5485+80*i,600,920];row,tr,rl=actor(a['id'],xyz,'neutral-can','fx-mart-chilled3')
 need(np.max(np.abs(np.array(row['worldBoundsM'])-np.array(a['boundsM'])))<=.0000002,'exact original actual actor bounds')
 baseline.append(row);BT.append(tr);BR.extend(rl)
BT=np.concatenate(BT);need(len(BT)==110286,'actual baseline source+XFX+8 can triangle count')
# update ray table per independent branch; base source geometry & old eight immutable.
def select(t,r):
 global T,allroles,v,u,w
 T=t;allroles=r;v=T[:,0];u=T[:,1]-v;w=T[:,2]-v
def proof_placement(q):
 x,y,z=q['centerMmFL'];h=q['heightMm'];rad=q['diameterMm']/2;lo=np.array(q['worldBoundsM'][:3]);hi=np.array(q['worldBoundsM'][3:]);tlo=T.min(axis=1);thi=T.max(axis=1)
 # Strictly positive 3-D AABB intersection only; excludes contact plane.
 hitcount=int(np.sum(np.all(np.minimum(thi,hi)-np.maximum(tlo,lo)>1e-5,axis=1)))
 need(hitcount==0,'no source/open volume triangle AABB overlap '+q['id'])
 rays=[]
 for dx,dy in [(0,0),(-rad,0),(rad,0),(0,-rad),(0,rad)]:
  e=V([x+dx,y+dy,z+h+.01]);g=hit(e,[0,0,-1]);a=hit(e,[0,0,1])
  need(g and g['role']=='fixture|'+q['owner'] and g['name'].startswith('Batch_trim') and abs(g['planMmFL'][2]-z)<=.02 and abs(g['distanceMm']-(h+.01))<=.02,'exact observed source shelf contact '+q['id']+str((dx,dy,g)))
  need(a and a['role']=='fixture|'+q['owner'] and a['distanceMm']>0,'actual overhead source owner '+q['id'])
  rays.append({'offsetMm':[dx,dy],'down':g,'up':a})
 return {'positiveOpenVolumeTriangleAabbOverlaps':hitcount,'sourceShelfRays':rays,'minimumOverheadAboveActorMm':min(r['up']['distanceMm']+.01 for r in rays),'supportStatus':'excluded-reference-only'}
shot=ma['refrigerationCamera'];eye=V(shot['eyeMm']);aim=V(shot['targetMm']);f=aim-eye;f/=np.linalg.norm(f);right=np.cross(f,[0,0,1]);right/=np.linalg.norm(right);up=np.cross(right,f);up/=np.linalg.norm(up);half=36/(2*28);vert=half*360/640
def projection(q):
 lo,hi=np.array(q['worldBoundsM'][:3]),np.array(q['worldBoundsM'][3:]);points=[]
 for x in (lo[0],hi[0]):
  for y in (lo[1],hi[1]):
   for z in (lo[2],hi[2]):
    d=np.array([x,y,z])-eye;depth=d@f;need(depth>.1,'actor positive camera depth');points.append([320*(1+(d@right)/(depth*half)),180*(1-(d@up)/(depth*vert))])
 p=np.array(points);return [p.min(axis=0).tolist(),p.max(axis=0).tolist()]
def focal(q):
 x,y,z=q['centerMmFL'];h=q['heightMm'];r=q['diameterMm']/2;hits=[]
 # Fixed five aim points on actor center axis, never a fabricated surface: actual nearest triangle role must be actor.
 for dx,dz in [(0,0),(-r*.35,0),(r*.35,0),(0,-h*.25),(0,h*.25)]:
  goal=V([x+dx,y,z+h/2+dz]);g=hit(eye,goal-eye);hits.append({'aimMmFL':[x+dx,y,z+h/2+dz],'actualFirstHit':g,'targetMatch':bool(g and g['role'].startswith('cg-reference|'+q['id']+'|'))})
 bbox=projection(q);return {'bboxPx':bbox,'frameMarginPx':min(bbox[0][0],bbox[0][1],640-bbox[1][0],360-bbox[1][1]),'rays':hits,'targetFirstHits':sum(x['targetMatch']for x in hits)}
select(BT,BR);oldFocus={q['id']:focal(q)for q in baseline};need(all(g['targetFirstHits']==5 for g in oldFocus.values()),'original eight can focal rays all direct')
branches=[]
for name,new_specs in [('B1-adjacent-can-rows',[(f'CG-neutral-can-{owner[-1]}-{i+1}',[5485+80*i+offset,600,920],'neutral-can',owner)for owner,offset in [('fx-mart-chilled2',-910),('fx-mart-chilled4',910)]for i in range(8)]),('B2-upper-PET-six',[(f'CG-neutral-pet-upper-{i+1}',[5485+100*i,600,1130],'neutral-pet','fx-mart-chilled3')for i in range(6)])]:
 select(BT,BR);rows0=[];newT=[BT];newRoles=list(BR)
 for spec in new_specs:
  q,t,r=actor(*spec);q['placement']=proof_placement(q);qlo,qhi=np.array(q['worldBoundsM'][:3]),np.array(q['worldBoundsM'][3:])
  need(all(not np.all(np.minimum(qhi,np.array(z['worldBoundsM'][3:]))-np.maximum(qlo,np.array(z['worldBoundsM'][:3]))>1e-5)for z in baseline+rows0),'no actor volume overlaps '+q['id'])
  rows0.append(q);newT.append(t);newRoles.extend(r)
 select(np.concatenate(newT),newRoles)
 old={q['id']:focal(q)for q in baseline};need(old==oldFocus,'existing eight old actor visibility exact')
 for q in rows0:q['camera']=focal(q)
 branches.append({'id':name,'newActors':rows0,'combinedTriangles':len(T),'oldEightCameraRaysExact':True,'totalTargetFirstHits':sum(q['camera']['targetFirstHits']for q in rows0),'minFirstHitsPerActor':min(q['camera']['targetFirstHits']for q in rows0),'minFrameMarginPx':min(q['camera']['frameMarginPx']for q in rows0),'sourceShelfRayCount':sum(len(q['placement']['sourceShelfRays'])for q in rows0),'minimumOverheadMm':min(q['placement']['minimumOverheadAboveActorMm']for q in rows0)})
print(json.dumps({'terminal':'LOCALMART_MERCH_EXPANSION_INDEPENDENT_RAW_REFERENCE_PLAN_ONLY','scope':'two mutually independent CG-only actor branches; existing eight actual neutral cans immutable; no source/native/physical support/cooling/stock/price/quantity/adoption','sourceRawSha':H(raw),'sourceXFXActualReceiptSha':'165f28626a8120703517a450ad676cc8cd6e43d2eb16de7640fe7d96c82c7a10','priorMerchActualImportSha':'9fe0f6df5f67903e18e6d7145638b3d24f70313f1c05907ee0a4f1f38046bd9e','priorMerchActualRenderSha':'fc20212f74631316f6ef2607c39083f1b41f6e45ecbd7bd48341cbcb05b38d37','canSha':H(can),'petSha':H(pet),'petRawReceiptSha':'742b93e9c9c1614c569879b2458d63e64034a1902fa57bc92662612b57a286b4','baselineActors':baseline,'baselineCameraFocus':oldFocus,'camera':shot,'branches':branches,'gondolaUpperShelves':'HOLD_UNVERIFIED_INTERFACE; no shelf or actors placed','allNativeSourceUnchanged':True},indent=2,ensure_ascii=False))
