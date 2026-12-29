import pathlib,json,hashlib,struct,math,numpy as np
P=pathlib.Path;H=lambda b:hashlib.sha256(b).hexdigest();root=P('/tmp/cafe-tabletop-context-v1/east-current');native=P('/tmp/cafe-asset-lane/east34.floorplan.json').read_bytes();assert H(native)=='a856a80286ba934b400e27ede5b79500e3bd47138ad254de30087543d8f7e11c';doc=json.loads(native)
path=root/'offline-cg-result-east-court-b-v1/worker/offline-diagnostic.glb';b=path.read_bytes();assert H(b)=='dbdc485f8c71ca4479fb4d0d4e828ca508bcd778f9abd0ab7777acaa555f5f30'
ln,typ=struct.unpack_from('<II',b,12);assert typ==0x4e4f534a;J=json.loads(b[20:20+ln]);off=20+ln;bn,bt=struct.unpack_from('<II',b,off);assert bt==0x004e4942;buf=memoryview(b)[off+8:off+8+bn]
N=J['nodes'];parents={ch:i for i,n in enumerate(N)for ch in n.get('children',[])};WM={}
def world(i):
 if i not in WM:
  n=N[i];assert not any(k in n for k in ('translation','rotation','scale'));m=np.array(n.get('matrix',np.eye(4).flatten()),float).reshape(4,4).T;WM[i]=world(parents[i])@m if i in parents else m
 return WM[i]
def prop(i,k):
 while True:
  e=N[i].get('extras',{})
  if k in e:return e[k]
  if i not in parents:return None
  i=parents[i]
types={5126:'<f4',5123:'<u2',5125:'<u4',5121:'u1',5122:'<i2',5120:'i1'}
shape={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}
def acc(i):
 a=J['accessors'][i];assert 'sparse'not in a;v=J['bufferViews'][a['bufferView']];assert v['buffer']==0;t=np.dtype(types[a['componentType']]);n=shape[a['type']];offset=v.get('byteOffset',0)+a.get('byteOffset',0);stride=v.get('byteStride',t.itemsize*n);return np.ndarray((a['count'],n),dtype=t,buffer=buf,offset=offset,strides=(stride,t.itemsize))
geom=[];cache={};groups={};totalTri=0
def group(k,q):groups.setdefault(k,[]).append(q)
for i,n in enumerate(N):
 if 'mesh'not in n:continue
 mi=n['mesh']
 if mi not in cache:
  pp=[]
  for z in J['meshes'][mi]['primitives']:
   if z.get('mode',4)==1:continue
   assert z.get('mode',4)==4
   v=acc(z['attributes']['POSITION']).astype(float);idx=acc(z['indices']).ravel() if 'indices'in z else np.arange(len(v));assert len(idx)%3==0;pp.append((v,idx.reshape(-1,3)))
  cache[mi]=pp
 owner=prop(i,'selectableId')or prop(i,'sourceOpeningId')or prop(i,'sourceWallId')or n.get('name')or 'node:'+str(i)
 role=prop(i,'facadeRole');leaf=prop(i,'openingDoorLeaf');li=prop(i,'leafIndex')
 for v,ix in cache[mi]:
  q=(world(i)@np.c_[v,np.ones(len(v))].T).T[:,:3];t=q[ix];totalTri+=len(t);lo=q.min(0);hi=q.max(0);geom.append(dict(node=i,owner=owner,role=role,leaf=li if leaf else None,lo=lo,hi=hi,tri=t))
  group(owner,q)
  if prop(i,'primaryFacade')is True:group('frontFacade',q)
  if role in ('signage-glyph','signage-glyph-return','sign-band','sign-reveal'):group('frontSign',q)
  if leaf:group('doorLeaf'+str(li),q)
  if prop(i,'sourceOpeningId')=='opening-fictional-cafe-morning-light-entry':group('entryPortal',q)
groups={k:np.concatenate(v)for k,v in groups.items()}
def aabb(q):return [q.min(0).tolist(),q.max(0).tolist()]
def unit(x):return x/np.linalg.norm(x)
def project(pos,aim,lens,q):
 e=np.array(pos);f=unit(np.array(aim)-e);r=unit(np.cross(f,np.array([0,1.,0])));u=np.cross(r,f);d=q-e;z=d@f
 if z.min()<=.05:return None
 xx=320+640*(d@r)/z*lens/36;yy=180-360*(d@u)/z*lens/20.25;bb=[float(xx.min()),float(yy.min()),float(xx.max()),float(yy.max())];return dict(bbox=bb,margin=min(bb[0],bb[1],640-bb[2],360-bb[3]),minDepth=float(z.min()))

# Exact old and current external CG context included from already recorded source mesh; no Blender.
S=P('/tmp/east34-entry-source-v1');D=P('/tmp/cafe-tabletop-context-v1')
assert H((root/'site3-descriptor.json').read_bytes())=='9124a88799e6c1dd6aba4ce0d332c083b5f1d17d5f16224920e4815db670f501'
assert H((root/'site3-context-geometry.json').read_bytes())=='071e02564f8274cd61dcddc3cdc9f8464b8554ea4de05a8eaa4ee0473698c72a'
assert H((root/'east-court-context-source-v1.json').read_bytes())=='dd1c7422c4a74daa7bf6f1eb6f91b00e100bbeeacfae5bf2f24b0635af679559'
site=json.loads((root/'site3-descriptor.json').read_bytes());court=json.loads((root/'east-court-context-source-v1.json').read_bytes())
nativeTri=totalTri;assert nativeTri==189990
def addcontext(role,v,faces,i):
 global totalTri
 q=np.asarray(v,float)/1000;t=[]
 for f in faces:
  assert len(f)in(3,4)
  t.append([f[0],f[1],f[2]])
  if len(f)==4:t.append([f[0],f[2],f[3]])
 t=q[np.asarray(t,int)];geom.append(dict(node=-100-i,owner='context:'+role,role=None,leaf=None,lo=q.min(0),hi=q.max(0),tri=t));totalTri+=len(t)
for i,r in enumerate(site['roles']):
 v=[];f=[]
 if r['shape']=='closed-graded-approach-mesh':v=r['meshMm']['vertices'];f=r['meshMm']['triangles']
 else:
  for lo,hi in r['boundsMm']:
   j=len(v);x,y,z0=lo;X,Y,Z=hi
   if r['shape']=='plane':v += [(x,y,z0),(x,y,Z),(X,y,Z),(X,y,z0)];f+=[[j+k for k in (0,1,2,3)]]
   else:
    assert r['shape']=='closed-box-parts';v += [(x,y,z0),(X,y,z0),(X,Y,z0),(x,Y,z0),(x,y,Z),(X,y,Z),(X,Y,Z),(x,Y,Z)]
    f += [[j+k for k in d]for d in [(0,1,5,4),(3,7,6,2),(0,3,2,1),(4,5,6,7),(0,4,7,3),(1,2,6,5)]]
 addcontext(r['role'],v,f,i)
assert totalTri-nativeTri==90
for i,r in enumerate(court['newRoleSourceMesh']):addcontext(r['id'],r['verticesGltfMm'],r['triangles'],i+6)
assert totalTri==190800
LO=np.stack([q['lo']for q in geom]);HI=np.stack([q['hi']for q in geom])
def cast(o,d,limit=100):
 o=np.array(o,float);d=unit(np.array(d,float));a=np.full_like(LO,-np.inf);bb=np.full_like(HI,np.inf);valid=np.ones(len(geom),bool)
 for k in range(3):
  if abs(d[k])<1e-12:valid&=(o[k]>=LO[:,k])&(o[k]<=HI[:,k])
  else:
   aa=(LO[:,k]-o[k])/d[k];zz=(HI[:,k]-o[k])/d[k];a[:,k]=np.minimum(aa,zz);bb[:,k]=np.maximum(aa,zz)
 en=a.max(1);ex=bb.min(1);cands=np.flatnonzero(valid&(ex>=np.maximum(en,0))&(en<=limit));best=None;dist=limit
 for idx in cands:
  q=geom[idx];t=q['tri'];v0=t[:,0];e1=t[:,1]-v0;e2=t[:,2]-v0;p=np.cross(d,e2);de=np.einsum('ij,ij->i',e1,p);ok=np.abs(de)>1e-12
  inv=np.divide(1,de,out=np.zeros_like(de),where=ok);ss=o-v0;u=np.einsum('ij,ij->i',ss,p)*inv;qq=np.cross(ss,e1);v=np.einsum('j,ij->i',d,qq)*inv;dd=np.einsum('ij,ij->i',e2,qq)*inv
  hit=ok&(u>=-1e-9)&(v>=-1e-9)&(u+v<=1+1e-9)&(dd>1e-7)&(dd<=dist)
  if np.any(hit):
   k=np.argmin(np.where(hit,dd,np.inf));dist=float(dd[k]);best=dict(owner=q['owner'],node=q['node'],role=q['role'],leaf=q['leaf'],distanceM=dist,point=(o+d*dist).tolist())
 return best


# Registered-but-unplaced QT300 on the existing exact checkout planning-only staff plane.
Repo=P('/workspace/scratch/ccdb7c42ce26/floorplan-restored');hostId='fixture-fictional-cafe-service-redesign-bl005-reference';deviceId='toshibatec-qt300-15-white-max419'
pins={Repo/'src/lib/checkoutSupportPlanningRefV1.ts':'9dae373372e97f9aeddb1655d9a09f594a11adddb2e7958d5e7f9be51f6e2ddc',Repo/'assets/catalog/storeexpress-61-830-18-1-white-smalltop-open-h1100.json':'1ced967b2bd9c422ff3a211cef5ce7a3a47de4b89379d34b77528d5d6a32f630',Repo/'assets/catalog/toshibatec-qt300-15-white-max419.json':'d8296ffa5fb91580c86f338f1786bb4d351765ff8ca84b36789d332e21490802',Repo/'src/assets/builtin/storeexpress-61-830-18-1-white-smalltop-open-h1100-v0.1.0-near.glb':'aa53d4ee19006db63b0d1ab9a1fcb8885e37ad247847f936833ec7d4a878e7f2',Repo/'src/assets/builtin/toshibatec-qt300-15-white-max419-v0.1.1-near.glb':'d3bf40ddd50fe883c67517f370b6a185ecd5739d0d9b474795ac09681354d88c',Repo/'assets/pilots/toshibatec-qt300-15-white-max419-v0.1.1-candidate.zip':'75f09c18baacd2d669938d4821e023187e96b0b30443e459bcc2ed77f4c286b7',S/'camera-math.json':'c763a710f40fba476b2feee60b41d74496810b218eab86523cbcb4a0aa20df5a',S/'sidecar.json':'a4d0d171014493759189e400bd281a776d83617550733f1798feef65267b6e14',S/'actual-static-v3/receipt.json':'9d791cfb907d9266353a29b9985338c7acd9098253eff447ac9cb0c32ba37c43',S/'actual-static-v3/anchor-masks.npz':'91c16797a7ad92c3cc91a14a8caa3b36031b25af47aeabc0eb1944a951b9d5bb',S/'raw-route-proof.json':'207babb15bfe643acf0a89c9678527ee5791b128a243bc21745daee13acbd31a'}
for p,h in pins.items():assert H(p.read_bytes())==h
f=next(q for q in doc['fixtures']if q['id']==hostId)
assert len(doc['fixtures'])==34 and [f[k]for k in ('x','y','width','depth','height','rotation')]==[2.95,3.45,1.2,.6,1.1,0]and f['assetPresetId']=='storeexpress-61-830-18-1-white-smalltop-open-h1100'
assert f['placementMode']=='floor'and not any(q.get('supportFixtureId')==hostId or q.get('assetPresetId')==deviceId or q.get('kind')=='register' for q in doc['fixtures'])
assert deviceId not in json.dumps(doc['assets']) and deviceId in (Repo/'src/data/fixtureAssets.ts').read_text() and deviceId in (Repo/'src/lib/builtinAssets.ts').read_text()
code=(Repo/'src/lib/checkoutSupportPlanningRefV1.ts').read_text();assert "[-577.8,-300,577.8,100]"in code and "[-600,100,600,300]"in code and "nativeAdmission:false,supportAdmission:false" in code and "p.rotationDeg)%360" in code
plane=[-577.8,-300,577.8,100];nominal=[-179.5,-240,179.5,40];margins=[nominal[0]-plane[0],plane[2]-nominal[2],nominal[1]-plane[1],plane[3]-nominal[3]];assert min(margins)==60
center=np.array([3.55-4.5,.9,3.65-5.75]);screenDirection=np.array([0.,0.,-1.]);allowed={hostId,'wall-fictional-cafe-service-redesign-kitchen-front'}
# Exact registered near GLB bytes read in memory, source asset +Z front rotated Y180 to staff plan -Y.
import zipfile
dpath=Repo/'src/assets/builtin/toshibatec-qt300-15-white-max419-v0.1.1-near.glb';db=dpath.read_bytes()
with zipfile.ZipFile(Repo/'assets/pilots/toshibatec-qt300-15-white-max419-v0.1.1-candidate.zip')as zip0:assert zip0.read('toshibatec-qt300-15-white-max419-near.glb')==db
ln,ty=struct.unpack_from('<II',db,12);assert ty==0x4e4f534a;dj=json.loads(db[20:20+ln]);off=20+ln;bn,bt=struct.unpack_from('<II',db,off);assert bt==0x004e4942;dBuf=memoryview(db)[off+8:off+8+bn]
assert not dj.get('images') and not dj.get('textures') and all(not any(k in n for k in ('matrix','translation','rotation','scale'))for n in dj['nodes'])
def devacc(i):
 a=dj['accessors'][i];assert 'sparse'not in a;v=dj['bufferViews'][a['bufferView']];assert v['buffer']==0;t=np.dtype(types[a['componentType']]);n=shape[a['type']];offset=v.get('byteOffset',0)+a.get('byteOffset',0);stride=v.get('byteStride',t.itemsize*n);return np.ndarray((a['count'],n),dtype=t,buffer=dBuf,offset=offset,strides=(stride,t.itemsize))
names=[x['name']for x in dj['materials']];assert len(names)==4 and all(x.get('alphaMode','OPAQUE')=='OPAQUE' and float(x.get('emissiveFactor',[0,0,0])[0])==0 and not any(x.get('emissiveFactor',[0,0,0]))for x in dj['materials'])
pt=[];labels=[]
for n in dj['nodes']:
 if 'mesh'not in n:continue
 for p in dj['meshes'][n['mesh']]['primitives']:
  v=devacc(p['attributes']['POSITION']).astype(float);ix=devacc(p['indices']).ravel().reshape(-1,3);t=(v*np.array([-1.,1.,-1.])+center)[ix];pt.append(t);labels.extend([p['material']]*len(t))
pt=np.concatenate(pt);labels=np.asarray(labels);assert len(pt)==1020
lo,hi=pt.min((0,1)),pt.max((0,1));assert np.max(abs((hi-lo)*1000-[359,419,280]))<=.1 and abs(lo[1]-.9)<1e-5 and abs(hi[1]-1.319)<1e-5
def propcast(o,d,limit=100):
 o=np.asarray(o,float);d=unit(np.asarray(d,float));v0=pt[:,0];e1=pt[:,1]-v0;e2=pt[:,2]-v0;p=np.cross(d,e2);de=np.einsum('ij,ij->i',e1,p);ok=np.abs(de)>1e-12;inv=np.divide(1,de,out=np.zeros_like(de),where=ok);ss=o-v0;u=np.einsum('ij,ij->i',ss,p)*inv;qq=np.cross(ss,e1);v=np.einsum('j,ij->i',d,qq)*inv;dd=np.einsum('ij,ij->i',e2,qq)*inv
 hit=ok&(u>=-1e-9)&(v>=-1e-9)&(u+v<=1+1e-9)&(dd>1e-7)&(dd<=limit)
 if not np.any(hit):return None
 k=np.argmin(np.where(hit,dd,np.inf));dist=float(dd[k]);return {'owner':names[labels[k]],'index':int(labels[k]),'distanceM':dist,'point':(o+d*dist).tolist()}
def bg(v):
 a=np.asarray(v,float);return np.stack((a[...,0],a[...,2],-a[...,1]),axis=-1)
support=[]
for x in (-.1795,0,.1795):
 for z0 in (-.14,0,.14):
  o=center+[x,.65,z0];down=cast(o,[0,-1,0],1.5);up=cast(center+[x,.0001,z0],[0,1,0],3)
  good=down is not None and down['owner']==hostId and abs(down['point'][1]-.9)<=2e-5 and abs(down['distanceM']-.65)<=2e-5 and up is not None and up['distanceM']>.419
  support.append({'nominalOffsetM':[x,z0],'down':down,'up':up,'pass':bool(good)})
positive=[];touch=[]
for q in geom:
 if np.any(np.minimum(q['hi'],hi)-np.maximum(q['lo'],lo)<-2e-5):continue
 t=q['tri'];tl=t.min(1);th=t.max(1);ov=np.minimum(th,hi)-np.maximum(tl,lo);pos=np.all(ov>1e-6,axis=1);contact=np.all(ov>=-2e-5,axis=1)
 if np.any(pos):positive.append({'owner':q['owner'],'node':q['node'],'triangles':int(pos.sum())})
 if np.any(contact):
  cop=bool(q['owner']==hostId and np.max(abs(t[contact,:,1]-.9))<=2e-5 and lo[1]>=.9-2e-5);touch.append({'owner':q['owner'],'node':q['node'],'candidateEnvelopeTriangles':int(contact.sum()),'allCoplanarHostMainTop':cop})
screenIndex=names.index('Inactive touch screen surface');shellIndex=names.index('Pure white molded base and screen shell');sVerts=pt[labels==screenIndex].reshape(-1,3);mid=sVerts.mean(0);front=propcast(mid+screenDirection*1,-screenDirection,2);back=propcast(mid-screenDirection*1,screenDirection,2)
assert len(names)==4
# Candidate-only route checks, same historical source poses and direct closed-door hard edit.
pr=json.loads((S/'raw-route-proof.json').read_bytes());mathdoc=json.loads((S/'camera-math.json').read_bytes());side=json.loads((S/'sidecar.json').read_bytes());act=json.loads((S/'actual-static-v3/receipt.json').read_bytes())
route=[];witness=[];door=[]
for sh,rsh in zip(side['shots'],pr['shots']):
 k=sh['aim']['track']['keys'][0];aim=np.array([k['xMm']/1000-4.5,k['flMm']/1000,k['yMm']/1000-5.75]);lens=sh['lens']['focalLengthMm']
 for q in rsh['samplesDetail']:
  e=np.asarray(q['eye']);fwd=unit(aim-e);right=unit(np.cross(fwd,[0,1,0]));up=np.cross(right,fwd);grade=q['fictionalGroundFL'];lower=[]
  for h in (.5,1.,e[1]-grade):
   x=np.array([e[0],grade+h,e[2]]);lower.append(float(np.linalg.norm(np.maximum(0,np.maximum(lo-x,x-hi)))))
  nr=[propcast(e,fwd+dx*right*18/lens+dy*up*10.125/lens,.35)for dx,dy in ((0,0),(-1,-1),(-1,1),(1,-1),(1,1))]
  route.append({'shot':sh['id'],'time':q['time'],'candidateBodyLowerBoundM':min(lower),'nearCandidateHits':sum(h is not None for h in nr),'pass':min(lower)>=.35 and all(h is None for h in nr)})
for q in act['actualOwnerWitnesses']:
 ob=next(v['eyeBlenderM']for v in act['actualSamples']if v['shot']==q['shot']and v['time']==q['time']);e=bg(ob);p0=bg(q['actual']['pointBlenderM']);h=propcast(e,p0-e,max(0,q['actual']['distanceM']-1e-6));witness.append({'shot':q['shot'],'target':q['target'],'time':q['time'],'candidateBeforeOriginal':h})
for x,q in zip((.05,1.05),act['closedDoor']):
 h=propcast([x,1.62,6.15],[0,0,-1],max(0,q['actual']['distanceM']-1e-6));door.append({'candidateBeforeOriginal':h})
p=mathdoc['frames'][14];eye=np.asarray(p['gltfEyeM']);aim=np.asarray(p['aim']['gltfTargetM']);F=unit(aim-eye);R=unit(np.cross(F,[0,1,0]));U=np.cross(R,F);vv=pt.reshape(-1,3)-eye;dep=vv@F;assert dep.min()>.05
xy=np.column_stack(((1+vv@R/(dep*(18/22)))*320,(1-vv@U/(dep*(10.125/22)))*180));B0=xy.min(0);B1=xy.max(0);margin=float(min(B0[0],B0[1],640-B1[0],360-B1[1]))
x0=max(0,int(math.floor(B0[0]))-1);x1=min(640,int(math.ceil(B1[0]))+1);y0=max(0,int(math.floor(B0[1]))-1);y1=min(360,int(math.ceil(B1[1]))+1)
m=np.load(S/'actual-static-v3/anchor-masks.npz',allow_pickle=False);owner=m['owner14'];ownerNames=m['ownerNames'].tolist();hostCount=int((owner==ownerNames.index(hostId)).sum());assert hostCount==4465
rawOwnerIntercept={};histOwnerIntercept={};counts={k:0 for k in names};rawMismatch=0;candidateProjectionHits=0;records=[];blocked={}
for y in range(y0,y1):
 for x in range(x0,x1):
  d=unit(F+R*((x+.5)/320-1)*(18/22)+U*(1-(y+.5)/180)*(10.125/22));h=propcast(eye,d)
  if not h:continue
  candidateProjectionHits+=1;baseh=cast(eye,d);rawOwner=baseh['owner']if baseh else'world';histowner=ownerNames[int(owner[y,x])]
  if h['distanceM']<(baseh['distanceM'] if baseh else 100)-1e-6:
   counts[h['owner']]+=1;rawOwnerIntercept[rawOwner]=rawOwnerIntercept.get(rawOwner,0)+1;histOwnerIntercept[histowner]=histOwnerIntercept.get(histowner,0)+1;rawMismatch+=rawOwner!=histowner;records.append({'xy':[x,y],'candidateRole':h['owner'],'candidateDistanceM':h['distanceM'],'rawOriginalOwner':rawOwner,'rawOriginalDistanceM':baseh['distanceM']if baseh else None,'historicalActualOwner':histowner})
  else:blocked[rawOwner]=blocked.get(rawOwner,0)+1
ret=100*(hostCount-histOwnerIntercept.get(hostId,0))/hostCount
gates={'registeredExactUnplaced':True,'staffProjectionMarginsContained':min(margins)>=0,'support9RawAndUpClearance':len(support)==9 and all(q['pass']for q in support),'rawVolumeOverlap0':not positive,'rawEnvelopeContactHostCoplanarOnly':bool(touch)and all(q['allCoplanarHostMainTop']for q in touch),'screenFacingStaffFrontBack':front is not None and front['index']==screenIndex and back is not None and back['index']==shellIndex,'candidateBody183Near915':len(route)==183 and all(q['pass']for q in route),'candidate33AcceptedWitnessesRetained':len(witness)==33 and all(q['candidateBeforeOriginal']is None for q in witness),'candidateBothClosedDoorsNoNewHit':len(door)==2 and all(q['candidateBeforeOriginal']is None for q in door),'frameMargin12':margin>=12,'onlyCounterOrPrecisePartitionRawAndHistorical':set(rawOwnerIntercept)<=allowed and set(histOwnerIntercept)<=allowed and rawMismatch==0 and len(records)>0,'hostRetain90':ret>=90,'visibleMin100':len(records)>=100,'shellVisibleMin60':counts[names[shellIndex]]>=60}
res={'terminal':'PASS_EAST34_QT300_STAFF_SOURCE_RAW_CG_CANDIDATE_ONLY'if all(gates.values())else'HOLD_EAST34_QT300_STAFF_SOURCE_RAW_CG_CANDIDATE_ONLY','scope':'Fresh cheap raw source geometry, exact registered but unplaced existing OFF QT300, planning-only staff plane. NOT native placement/support, physical support/load/install/operations/cabling/price, or actual Blender render/visual. Existing generic support remains null; no actual candidate introduced to project. Historical actual V3 source owner mask compared only candidate visible pixels; no dense actual repeat, no optics. No flip/offset adjustment after result.','repoPins':{str(k):v for k,v in pins.items()},'nativeSha256':H(native),'sourceGLBSha256':H(b),'baseTriangles':totalTri,'host':f,'nativeFixtureCount':len(doc['fixtures']),'nativePOSCount':0,'classification':'registered-but-unplaced, exact P0 planning reference staff exposed plane; no missing model claim','device':{'presetId':deviceId,'nearSHA':H(db),'triangles':1020,'materialRoles':names,'boundsGltfM':[lo.tolist(),hi.tolist()],'sourceScreenFacingPlan':[0,-1],'projectedEnvelopeMm':nominal,'staffPlaneLocalMm':plane,'marginsMm':margins,'baseFLmm':900,'topFLmm':1319,'customerSmallTopDepthOverhangMm':[40,40],'centerGltfM':center.tolist()},'support':support,'positiveVolumeOverlap':positive,'envelopeContacts':touch,'frontBack':{'front':front,'back':back},'routeCandidateChecks':route,'witness':witness,'closedDoorCandidateChecks':door,'frame14':{'projectionBoundsPx':[B0.tolist(),B1.tolist()],'marginPx':margin,'candidateProjectedRayHits':candidateProjectionHits,'rawDepthVisiblePixels':len(records),'rawOwnerIntercept':rawOwnerIntercept,'historicalActualOwnerIntercept':histOwnerIntercept,'rawVsHistoricalOwnerMismatchVisiblePixels':rawMismatch,'sourceVisibleByMaterial':counts,'candidateBlockedByRawOwner':blocked,'historicalHostPixels':hostCount,'hostRetainedPct':ret,'visibleRecords':records,'candidateROIBox':[x0,y0,x1,y1],'screenLegibility':'None claimed. Staff-facing OFF screen orientation preserved; viewer on customer side.'},'gates':{k:bool(v)for k,v in gates.items()}}
print(json.dumps(res,ensure_ascii=False,indent=2,allow_nan=False))
