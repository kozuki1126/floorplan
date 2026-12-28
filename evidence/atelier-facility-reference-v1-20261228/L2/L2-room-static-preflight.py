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
def room_reference_main():
 t,ids,rows,mode=load();s=SHOTS[1];e=V(s['eye']);f,rt,u=basis(e,V(s['aim']));scale=18/s['lens'];lights=[];patches=[]
 for id,pos,W,D,zone in [
 ('sales-west',[2350,5850,2590],2100,5600,'zone-fiction-atelier-3'),
 ('sales-east',[6050,5850,2590],2100,5600,'zone-fiction-atelier-3'),
 ('front',[4200,9650,2590],4600,1400,'zone-fiction-atelier-7'),
 ('rear',[6200,1600,2590],3100,1400,'zone-fiction-atelier-2'),
 ('stock',[1400,1300,2590],1900,1500,'zone-fiction-atelier-1')]:
  o=V(pos);lx=o[0]-W/2000;hx=o[0]+W/2000;ly=o[1]-D/2000;hy=o[1]+D/2000;z=o[2]
  need(pos[0]-W/2>60 and pos[0]+W/2<8340 and pos[1]-D/2>60 and pos[1]+D/2<10740,'explicit authored lease interior')
  for rr in rows:
   lo,hi=rr['worldBounds'];need(not(lo[2]<=z<=hi[2] and min(hi[0],hx)>=max(lo[0],lx) and min(hi[1],hy)>=max(lo[1],ly)),'no source mesh AABB intersect virtual emitter plane '+id)
  samples=[]
  for dx,dy in [(0,0),(-W/2,-D/2),(W/2,-D/2),(-W/2,D/2),(W/2,D/2)]:
   v=V([pos[0]+dx,pos[1]+dy,pos[2]]);up=ray(t,ids,rows,v,np.array([0,0,1]));dn=ray(t,ids,rows,v,np.array([0,0,-1]));need(up and up['owner']=='ceiling-atelier-facility-fitout-reference' and abs(up['distanceM']-.15)<2e-5 and dn and dn['distanceM']>=.49,'source physical registered ceiling and receiver ray '+id);samples.append(dict(worldPositionM=v.tolist(),above=up,below=dn))
  lights.append(dict(id=id,nativePositionMm=pos,sizeMm=[W,D],worldLocationM=o.tolist(),CGPowerIllustrativeW=round(W*D/1e6*55,2),registerFixture=False,planningZoneReference=zone,sourceReceiverSamples=samples,virtualBoundsM=[lx,hx,ly,hy,z]))
 for i,a in enumerate(lights):
  x1,x2,y1,y2,z=a['virtualBoundsM']
  for b in lights[i+1:]:
   X1,X2,Y1,Y2,Z=b['virtualBoundsM'];need(not(min(x2,X2)>max(x1,X1)and min(y2,Y2)>max(y1,Y1)),'no overlapping virtual emitters')
 lm={l['id']:l for l in lights}
 for cx,cy,id,role in [(80,150,'sales-west','wall-atelier-facility-west-reference'),(540,205,'rear','wall-atelier-facility-rear-reference'),(350,90,'sales-west','wall-atelier-stock-front'),(400,280,'sales-east','Shell_Floor'),(570,320,'front','Shell_Floor'),(120,300,'front','Shell_Floor')]:
  orig=np.array(lm[id]['worldLocationM']);rr=[]
  for dx in [-4,0,4]:
   for dy in [-4,0,4]:
    x,y=cx+dx,cy+dy;d=f+(((x+.5)/320-1)*scale)*rt+(1-(y+.5)/180)*scale*9/16*u;q=ray(t,ids,rows,e,d);need(q and q['owner']==role,'exact visible source receiver role');w=np.array(q['pointM']);h=ray(t,ids,rows,orig,w-orig);need(h and h['owner']==role and np.linalg.norm(np.array(h['pointM'])-w)<1e-5,'room direct center-to-receiver source ray');rr.append(dict(pixelXY=[x,y],role=role,worldPointM=w.tolist(),cameraDistanceM=q['distanceM'],lightDistanceM=h['distanceM']))
  patches.append(dict(pixelCenterXY=[cx,cy],sizePx=9,role=role,light=id,rays=rr))
 print(json.dumps(dict(terminal='PASS_STATIC_ATELIER_ROOM_DIFFUSE_REFERENCE_GEOMETRY_ONLY',scope='Virtual room-wide CG-only area references. No actual light geometry, product installation, photometry, or power demand. Center rays not complete area distribution.',source={'glb':GS,'native':NS,'rawReceipt':RS},lights=lights,totalIllustrativeW=sum(l['CGPowerIllustrativeW']for l in lights),camera=s,patches=patches),indent=2))
if __name__=='__main__':room_reference_main()

