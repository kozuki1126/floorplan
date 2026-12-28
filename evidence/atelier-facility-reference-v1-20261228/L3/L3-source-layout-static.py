"""Independent raw GLB geometry/source ray diagnostic; no Blender import or rendering."""
import hashlib,json,struct,pathlib,math,collections
import numpy as np
P=pathlib.Path;H=lambda b:hashlib.sha256(b).hexdigest()
GLB=P('/tmp/atelier-facility-raw-ref/offline-diagnostic.glb');NATIVE=P('/tmp/atelier-facility-raw-source/atelier-facility-reference-v1.floorplan.json');RAW=P('/tmp/atelier-facility-raw-ref/receipt.json')
GS='044d20fdfb298eff643519a5ca1d686860ffb363ae8ab87cb95dd3c8bd93e5ba';NS='464a7b04ab0bf52c01ceee51754f0df447aa7769435de5c328759fb6e8ab4dc0';RS='35b9c8a3fade50a4f1ed2cd49fb47d7ff0c4b1be82c54f65cfb640d38308cb89'
def need(x,m):
 if not x:raise ValueError(m)
def raw():
 b=GLB.read_bytes();need(H(b)==GS,'GLB');n=NATIVE.read_bytes();need(H(n)==NS,'native');rr=RAW.read_bytes();need(H(rr)==RS,'receipt');d=json.loads(n);r=json.loads(rr);need(r['terminal']=='OFFLINE_ATELIER_FICTIONAL_FACILITY_RAW_ARM_PASS_ONLY'and not r['roleAudit']['ordinaryAuthorityHold'] and r['roleAudit']['genericGlazingByOrientation']=={'north':0,'east':0,'south':0,'west':0}and len(r['roleAudit']['canopy'])==0 and len(r['fixtureRows'])==13,'source HOLD/roles exact')
 nn=struct.unpack_from('<I',b,12)[0];g=json.loads(b[20:20+nn]);bb=b[28+nn:];need(len(g['nodes'])==160 and len(g['meshes'])==77 and len(g['materials'])==67,'source raw counts')
 return d,r,g,bb
def load():
 d,r,g,b=raw();nodes=g['nodes'];T=[];owners=[];rows=[];fixtures=collections.defaultdict(list);mode=collections.Counter()
 def acc(i):
  a=g['accessors'][i];v=g['bufferViews'][a['bufferView']];dtype=np.dtype({5126:'<f4',5125:'<u4',5123:'<u2',5121:'u1'}[a['componentType']]);k={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}[a['type']];sz=dtype.itemsize*k;off=v.get('byteOffset',0)+a.get('byteOffset',0);stride=v.get('byteStride',sz);return np.ndarray((a['count'],k),dtype=dtype,buffer=b,offset=off,strides=(stride,dtype.itemsize)).copy()
 def recurse(i,m,props):
  n=nodes[i];need(not any(k in n for k in ('translation','rotation','scale')),'source all matrix transform');m=m@np.asarray(n.get('matrix',np.eye(4).T.ravel())).reshape(4,4).T;props={**props,**n.get('extras',{})}
  if 'mesh'in n:
   for pr in g['meshes'][n['mesh']]['primitives']:
    pm=pr.get('mode',4);mode[pm]+=1
    if pm!=4:continue
    v=acc(pr['attributes']['POSITION']).astype(float);v=v@m[:3,:3].T+m[:3,3];v=v[:,[0,2,1]];v[:,1]*=-1;ii=acc(pr['indices']).ravel().reshape(-1,3)if 'indices'in pr else np.arange(len(v)).reshape(-1,3);t=v[ii];T.append(t);owner=props.get('selectableId')or props.get('facadeElementId')or props.get('facadeRole')or n.get('name','');owners.extend([len(rows)]*len(t));rows.append(dict(node=i,name=n.get('name',''),owner=owner,props={k:props[k]for k in ('selectableType','selectableId','facadeElementId','facadeRole','facadeEdgeId','sourceOpeningId','exteriorShellSolid','shellEdgeIndex','shellSegmentRole','footprintSlab','footprintRegionId')if k in props},triangles=len(t),worldBounds=[v.min(0).tolist(),v.max(0).tolist()]))
    if props.get('selectableType')=='fixture':fixtures[props['selectableId']].append(v)
  for c in n.get('children',[]):recurse(c,m,props)
 for root in g['scenes'][g.get('scene',0)]['nodes']:recurse(root,np.eye(4),{})
 tri=np.concatenate(T);ids=np.asarray(owners);need(len(fixtures)==13,'exact fixture owners')
 for q in r['fixtureRows']:
  v=np.concatenate(fixtures[q['id']]);a=np.asarray(q['worldAabbM']['min']);z=np.asarray(q['worldAabbM']['max']);lo=[a[0],-z[2],a[1]];hi=[z[0],-a[2],z[1]];need(np.max(np.abs(np.array([v.min(0),v.max(0)])-np.array([lo,hi])))<=2e-5,'fixture raw envelope '+q['id'])
 return tri,ids,rows,mode
def V(p):return np.array([p[0]/1000-4.2,5.4-p[1]/1000,4.2+p[2]/1000])
def unit(a):return a/np.linalg.norm(a)
def basis(e,t):
 f=unit(t-e);rt=unit(np.cross(f,[0,0,1]));u=unit(np.cross(rt,f));return f,rt,u
def ray(t,ids,rows,e,d):
 d=unit(d);v=t[:,0];a=t[:,1]-v;b=t[:,2]-v;p=np.cross(d,b);det=np.sum(a*p,axis=1);ok=np.abs(det)>1e-10;inv=np.divide(1.,det,out=np.zeros_like(det),where=ok);s=e-v;u=inv*np.sum(s*p,axis=1);q=np.cross(s,a);w=inv*np.sum(d*q,axis=1);dist=inv*np.sum(b*q,axis=1);ok &= (u>=-1e-9)&(w>=-1e-9)&(u+w<=1+1e-9)&(dist>=.00001)
 ii=np.where(ok)[0]
 if not len(ii):return None
 i=ii[np.argmin(dist[ii])];r=rows[ids[i]];return dict(node=r['node'],name=r['name'],owner=r['owner'],props=r['props'],distanceM=float(dist[i]),pointM=(e+dist[i]*d).tolist())
SHOTS=[dict(id='corridor-front-partial',eye=[4200,13700,1620],aim=[4200,10800,1450],lens=18),dict(id='interior-side-and-sales',eye=[4550,9300,1620],aim=[1700,3800,1200],lens=24)]

def main():
 t,ids,rows,mode=load();res=[]
 old_path=P('/tmp/atelier-v2-authority-B-diagnostic-source/static-receipt.json');ob=old_path.read_bytes();need(H(ob)=='95ae45e6c62a72f6274e0b29d9535700bc746d02dc35e6028350693d25c77a73','old B raw camera proof');old=json.loads(ob)
 cmpb=P('/tmp/atelier-facility-raw-compare.log').read_bytes();need(H(cmpb)=='9178fcbf7c52e5e61c3c87d32c95e225890490512eb4de2b5ec61b568ea20310','facility raw comparator');cmp=json.loads(cmpb);need(cmp['terminal']=='ATELIER_FICTIONAL_FACILITY_RAW_COMPARISON_PASS_ONLY'and cmp['referenceRawSha']==GS,'exact raw geometry')
 changes=[]
 for s,oldShot in zip(SHOTS,old['shots']):
  e=V(s['eye']);a=V(s['aim']);f,rt,u=basis(e,a);scale=18/s['lens'];grid=[]
  need(e.tolist()==oldShot['cameraWorldM']and a.tolist()==oldShot['aimWorldM']and s['lens']==oldShot['lens'],'same camera')
  for y in [-.8,-.4,0,.4,.8]:
   for x in [-.8,-.4,0,.4,.8]:
    q=ray(t,ids,rows,e,f+x*scale*rt+y*scale*9/16*u);grid.append(dict(ndc=[x,y],hit=q))
  near=[ray(t,ids,rows,e,d)for d in [f,f-scale*rt-scale*9/16*u,f+scale*rt-scale*9/16*u,f-scale*rt+scale*9/16*u,f+scale*rt+scale*9/16*u]]
  need(all(q is None or q['distanceM']>.35 for q in near),'near camera ray')
  foot=ray(t,ids,rows,e,np.array([0,0,-1]));prev=oldShot['floorBelow'];need((foot is None and prev is None)or(foot and prev and abs(foot['distanceM']-prev['distanceM'])<=2e-5),'same source floor below / corridor remains unmodeled')
  shot=[]
  for g,pg in zip(grid,oldShot['grid']):
   need(g['ndc']==pg['ndc'],'fixed ray grid')
   a0,b0=pg['hit'],g['hit'];same=(a0 is None and b0 is None)or(a0 and b0 and a0['owner']==b0['owner'] and abs(a0['distanceM']-b0['distanceM'])<=2e-5)
   if not same:
    role=b0['owner']if b0 else None;oldrole=a0['owner']if a0 else None
    need(role in ['wall-atelier-facility-east-reference','wall-atelier-facility-west-reference','wall-atelier-facility-rear-reference','ceiling-atelier-facility-fitout-reference','fx-atelier-mirror','wall-atelier-front','wall-atelier-stock-front','wall-atelier-stock-side'] or oldrole=='fx-atelier-mirror','raw changed ray source attribution '+str([role,oldrole,g['ndc']]))
    shot.append(dict(ndc=g['ndc'],old=oldrole,new=role,oldDistance=a0['distanceM']if a0 else None,newDistance=b0['distanceM']if b0 else None))
  changes+=shot
  res.append(dict(**s,cameraWorldM=e.tolist(),aimWorldM=a.tolist(),floorBelow=foot,grid=grid,nearClear=True,changedRays=shot))
 out=dict(terminal='PASS_RAW_ATELIER_FICTIONAL_FACILITY_FIXED_CAMERA_RAYS_ONLY',scope='Explicit fictional facility geometry, same previous camera. Corridor floor/actual facility still not modeled; no render or installation claim.',glbSha=GS,nativeSha=NS,rawReceiptSha=RS,priorBStaticSha=H(ob),comparisonSha=H(cmpb),triangles=len(t),meshModeCounts=dict(mode),geometryRows=len(rows),sourceFloorBounds=[q for q in rows if q['name']=='Shell_Floor'],shots=res,changes=changes)
 print(json.dumps(out,indent=2,ensure_ascii=False))
def l3_plan_main():
 import io
 from PIL import Image
 d,r,g,bb=raw();t,ids,rows,mode=load();lights=[]
 base=[('west-base-1',3550,4000,'Y'),('east-base-1',4850,4000,'Y'),('west-base-2',3550,7000,'Y'),('east-base-2',4850,7000,'Y'),('front-base',4200,9650,'X'),('fitting-base',6900,1650,'X'),('stock-base',1400,1500,'X')]
 spots=[('west-accent-1',2550,3985,3985,[1625,3985,1160],'fx-atelier-left1'),('west-accent-2',2550,6135,6135,[1625,6135,1160],'fx-atelier-left2'),('west-accent-3',2550,8190,8135,[1625,8135,1160],'fx-atelier-left3'),('east-accent-1',5850,3985,3985,[6775,3985,1160],'fx-atelier-right1'),('east-accent-2',5850,6135,6135,[6775,6135,1160],'fx-atelier-right2'),('checkout-accent',5850,8950,8950,[6950,8950,1100],'fx-atelier-checkout')]
 def rail(id,x,y,axis):
  a,b=(1000,16.5)if axis=='X'else(16.5,1000);rect=[x-a,y-b,x+a,y+b];need(rect[0]>60 and rect[1]>60 and rect[2]<8340 and rect[3]<10740,'rail inside source fictional authority')
  return dict(id=id,SKU='DH0222',centerNativeMm=[x,y],axis=axis,nominalLengthMm=2000,nominalWidthMm=33,nominalHeightMm=19,planRectMm=rect,hostMountConfirmed=False,sourceOnly=True)
 for id,x,y,axis in base:
  R=rail(id,x,y,axis);o=V([x,y,2640]);up=ray(t,ids,rows,o,np.array([0,0,1]));dn=ray(t,ids,rows,o,np.array([0,0,-1]));need(up and up['owner']=='ceiling-atelier-facility-fitout-reference'and abs(up['distanceM']-.1)<2e-5 and dn and dn['owner']=='Shell_Floor','line reference center ray source floor/ceiling')
  lights.append(dict(id=id,role='base',SKU='NNN35002B LE1',rail=R,nominalFixtureSizeMm=[1200,44,64],nominalLengthResidualMm=800,planFixtureCenterMm=[x,y],illustrativeEmitterMm=[x,y,2640],centerRayUp=up,centerRayDown=dn,photometryOrMountConfirmed=False))
 for id,x,c,y,aim,role in spots:
  R=rail(id,x,c,'Y');need(abs(y-c)<1000,'spot reference inside rail segment')
  o=V([x,y,2500]);up=ray(t,ids,rows,o,np.array([0,0,1]));h=ray(t,ids,rows,o,V(aim)-o);need(up and up['owner']=='ceiling-atelier-facility-fitout-reference' and abs(up['distanceM']-.24)<2e-5 and h and h['owner']==role and h['distanceM']>.3,'actual source target visible ray')
  lights.append(dict(id=id,role='accent',SKU='NTS00207B LE1',rail=R,nominalHeadDiameterMm=75,nominalHeadLengthMm=149,planFixtureCenterMm=[x,y],illustrativeEmitterMm=[x,y,2500],aimNativeMm=aim,beamReferenceDeg=32,centerRayUp=up,centerRayTarget=h,photometryOrMountConfirmed=False))
 for i,A in enumerate(lights):
  x1,y1,x2,y2=A['rail']['planRectMm']
  for B in lights[i+1:]:
   X1,Y1,X2,Y2=B['rail']['planRectMm'];need(not(min(x2,X2)>max(x1,X1)and min(y2,Y2)>max(y1,Y1)),'no positive rail planar overlap')
 mat=g['materials'][0];need(g['nodes'][2]['name']=='Shell_Floor' and d['project']['floorFinish']=='oak' and mat['extras']['architecturalFloorPbrPreserved'] and mat['extras']['architecturalMacroResponseProfile']=='floor-mineral','actual floor source profile')
 textures=[]
 for k in [0,1,2]:
  tx=g['textures'][k];vv=g['bufferViews'][g['images'][tx['source']]['bufferView']];data=bb[vv.get('byteOffset',0):vv.get('byteOffset',0)+vv['byteLength']];a=np.asarray(Image.open(io.BytesIO(data)).convert('RGB'));need(a.shape==(512,512,3),'source actual texture size');textures.append(dict(index=k,sha256=H(data),median=np.median(a,axis=(0,1)).tolist(),p05p95=np.percentile(a,[5,95],axis=(0,1)).tolist(),std=a.std(axis=(0,1)).tolist()))
 print(json.dumps(dict(terminal='PASS_STATIC_ATELIER_L3_MANUFACTURER_REFERENCE_LAYOUT_ONLY',scope='Fictional plan references; no register/place, MEP/installation, physical photometry, full fixture envelope, rail attachment, electrical demand or CG render. Point rays are illustrative source geometry only.',source={'glb':GS,'native':NS,'rawReceipt':RS},roomReferenceRailCount=13,baseCount=7,accentCount=6,referenceFluxSumLm=7*2340+6*940,referenceNameplateSumW=round(7*30.6+6*15.7,2),referenceIncompleteCatalogSubtotalTaxExcludedYen=13*6600+7*63000+6*36700,lights=lights,materialEvidence={'nativeFloorFinish':'oak','nativeFloorMaterial':next(x for x in d['materials']if x['id']=='mat_floor_oak'),'rawFloorMaterial':mat,'rawFloorTextures':textures,'rawBlackRackPipeMaterial':g['materials'][52],'rawWallMaterial':g['materials'][33]}),indent=2,ensure_ascii=False))
if __name__=='__main__':l3_plan_main()

