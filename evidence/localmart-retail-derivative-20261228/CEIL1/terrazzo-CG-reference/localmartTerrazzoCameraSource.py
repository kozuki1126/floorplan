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
receivers=[]
for ref in refs:
 x,y=ref['centerMm'];rot=ref['rotationDeg'];hits=[]
 for d in [-450,0,450]:
  xx,yy=(x+d,y)if rot==0 else (x,y+d)
  e=V([xx,yy,2589]);up=hit(e,[0,0,1]);down=hit(e,[0,0,-1])
  need(up and up['name']=='Material batch Milky polycarbonate inactive diffuser' and up['role'].startswith('cg-reference|'+ref['id']+'|') and abs(up['planMmFL'][2]-2590)<=.1,'up source inactive diffuser bound '+ref['id'])
  need(down and down['distanceMm']>0,'actual receiver ray '+ref['id'])
  hits.append({'offsetMm':d,'up':up,'down':down})
 receivers.append({'id':ref['id'],'sourceRaySamples':hits})
# Source object receiver rays: exact AABB center aiming is test geometry, not light distribution.
targetAssignments={'chilled-west':['fx-mart-chilled1','fx-mart-chilled2','fx-mart-chilled3'],'chilled-east':['fx-mart-chilled4','fx-mart-chilled5','fx-mart-chilled6'],'central-north':['fx-mart-gondola1-1','fx-mart-gondola2-1'],'central-south':['fx-mart-gondola1-2','fx-mart-gondola1-3','fx-mart-gondola2-2','fx-mart-gondola2-3'],'east-north':['fx-mart-wall-single1','fx-mart-wall-single2'],'frozen':['fx-mart-island','fx-mart-freezer'],'checkout':['fx-mart-pos']}
objectReceivers=[]
for role,ids in targetAssignments.items():
 ref=next(q for q in refs if q['sourceRole']==role);x,y=ref['centerMm'];e=V([x,y,2589])
 for fid in ids:
  ii=[i for i,(label,name)in enumerate(allroles[:base_count])if label=='fixture|'+fid]
  need(ii,'exact source fixture triangles '+fid);xyz=T[ii].reshape(-1,3);target=(xyz.min(axis=0)+xyz.max(axis=0))/2
  got=hit(e,target-e);objectReceivers.append({'refId':ref['id'],'sourceFixtureId':fid,'sourceAabbCenterMmFL':world2plan(target),'firstHit':got,'directSourceFirstHit':bool(got and got['role']=='fixture|'+fid)})
need(sum(s['directSourceFirstHit'] for s in objectReceivers)==16 and [s['sourceFixtureId'] for s in objectReceivers if not s['directSourceFirstHit']]==['fx-mart-chilled4'],'16/17 direct target rays; chilled4 blocked by adjacent chilled5 explicitly retained')
need(all(s['directSourceFirstHit'] for s in objectReceivers if s['sourceFixtureId']in ['fx-mart-chilled3','fx-mart-gondola1-1','fx-mart-gondola2-1','fx-mart-pos','fx-mart-island']),'essential target roles direct source first hit')
# Separate floor-material camera/ROI planning, no renderer.
plans=[{'id':'medium-existing-central','eyeMm':[5213,7600,1620],'targetMm':[5765,550,1130],'lensMm':28,'width':640,'height':360,'floorRoi':[185,280,395,345],'nonTargetRois':{'chilled':[160,164,205,248],'gondola':[24,230,76,294],'ceiling':[180,10,300,30]}}, {'id':'close-material-inspection','eyeMm':[5200,6000,1000],'targetMm':[5200,5000,0],'lensMm':40,'width':512,'height':512,'floorRoi':[120,100,392,410],'nonTargetRois':{}}]
def camera(shot):
 eye=V(shot['eyeMm']);aim=V(shot['targetMm']);f=aim-eye;f/=np.linalg.norm(f);rr=np.cross(f,[0,0,1]);rr/=np.linalg.norm(rr);up=np.cross(rr,f);up/=np.linalg.norm(up)
 h=36/(2*shot['lensMm']);vv=h*shot['height']/shot['width']
 def sample(x,y):
  return hit(eye,f+rr*((x+.5)/(shot['width']/2)-1)*h+up*(1-(y+.5)/(shot['height']/2))*vv)
 return sample,eye,f,rr,up,h,vv
proof=[]
for shot in plans:
 sample,eye,f,rr,up,h,vv=camera(shot);rows=[]
 def roi_grid(rect,kind,N):
  x1,y1,x2,y2=rect;out=[]
  for x in np.linspace(x1,x2,N):
   for y in np.linspace(y1,y2,N):
    x,y=round(x),round(y);q=sample(x,y);need(q,'camera ray source '+kind)
    if kind=='floor':need(q['name']=='Shell_Floor' and abs(q['planMmFL'][2])<=.02,'exact floor top target '+str((shot['id'],x,y,q)))
    elif kind=='chilled':need(q['role'].startswith('fixture|fx-mart-chilled'),'exact chilled control')
    elif kind=='gondola':need(q['role'].startswith('fixture|fx-mart-gondola'),'exact gondola control')
    elif kind=='ceiling':need(q['role']=='ceiling|ceiling-mart-fitout-reference-ceil1','exact physical ceiling control')
    out.append({'pixelXY':[x,y],'hit':q})
  return out
 floor=roi_grid(shot['floorRoi'],'floor',7)
 for k,r in shot['nonTargetRois'].items():rows.extend([{'group':k,'sample':q}for q in roi_grid(r,k,3)])
 x1,y1,x2,y2=shot['floorRoi'];cx,cy=(x1+x2)//2,(y1+y2)//2
 q=[sample(cx,cy),sample(cx+1,cy),sample(cx,cy+1)]
 mm=[math.dist(q[0]['planMmFL'],x['planMmFL'])for x in q[1:]]
 # Confirm source camera near frustum clear and not embedded in closed native geometry by test rays.
 for x,y in [(shot['width']//2,shot['height']//2),(0,0),(0,shot['height']-1),(shot['width']-1,0),(shot['width']-1,shot['height']-1)]:
  g=sample(x,y);need(g and g['distanceMm']>100,'camera near 100mm clear '+shot['id'])
 proof.append({'camera':shot,'floorSamples':floor,'controlSamples':rows,'centerFloorPlanMmFL':q[0]['planMmFL'],'centerMmPerPixel':mm,'chipDiameter7_5to15mmAtCenterPixelsRange':[7.5/max(mm),15/min(mm)]})
print(json.dumps({'terminal':'LOCALMART_TERRAZZO_CG_CAMERA_SOURCE_REFERENCE_PASS_ONLY','sourceRawSha':H(raw),'sourceActorReceiptSha':'876eaa401126420186b08e1fb510d9b6caa42c59f13470956b6e0a498c95fe0d','sourceMaterialOwner':'Shell_Floor','sourceMaterialIndex':0,'sourceLightingReferenceActualSha':'165f28626a8120703517a450ad676cc8cd6e43d2eb16de7640fe7d96c82c7a10','scope':'camera geometry only, no render, no new design/physical finishes','cameraProofs':proof},ensure_ascii=False,indent=2))
