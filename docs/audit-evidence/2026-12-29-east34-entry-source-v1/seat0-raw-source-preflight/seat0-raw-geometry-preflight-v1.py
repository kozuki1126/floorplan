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

# Exact frozen single-table candidate; no offset tuning after this source run.
delta=S/'seat0-cg-only-source-delta-v1.json';recipeP=D/'fictional-tabletop-recipe.json';proofP=S/'raw-route-proof.json';mathP=S/'camera-math.json';sideP=S/'sidecar.json';actualP=S/'actual-static-v3/receipt.json';maskP=S/'actual-static-v3/anchor-masks.npz'
pins={delta:'927ea2be95c7e32a1670ba8e1b01a7688af10e2c2b54cc1cd6968154b5e818ff',recipeP:'08d0c77383d8dcd6d9d054c28a183628cce491eabc6d6f9490922cf9e7ec16f4',proofP:'207babb15bfe643acf0a89c9678527ee5791b128a243bc21745daee13acbd31a',mathP:'c763a710f40fba476b2feee60b41d74496810b218eab86523cbcb4a0aa20df5a',sideP:'a4d0d171014493759189e400bd281a776d83617550733f1798feef65267b6e14',actualP:'9d791cfb907d9266353a29b9985338c7acd9098253eff447ac9cb0c32ba37c43',maskP:'91c16797a7ad92c3cc91a14a8caa3b36031b25af47aeabc0eb1944a951b9d5bb'}
for p,h in pins.items():assert H(p.read_bytes())==h
ds=json.loads(delta.read_bytes());recipe=json.loads(recipeP.read_bytes());pr=json.loads(proofP.read_bytes());mathdoc=json.loads(mathP.read_bytes());side=json.loads(sideP.read_bytes());act=json.loads(actualP.read_bytes());assert act['terminal']=='PASS_EAST34_ENTRY_ACTUAL_STATIC_ONLY'and all(act['gates'].values())
target=ds['host']['id'];assert target=='fixture-fictional-cafe-morning-light-seat0-t';centerB=np.array(ds['placement']['transformBlenderM']['translation']);assert np.max(abs(centerB-[-1.73,-1.655,.75]))<1e-9
def bg(v):
 a=np.asarray(v,float);return np.stack((a[...,0],a[...,2],-a[...,1]),axis=-1)
center=bg(centerB);names=[q['name']for q in recipe['props']];pt=[];labels=[]
for i,p in enumerate(recipe['props']):
 v=bg(np.asarray(p['verticesLocalM'])+centerB);t=v[np.asarray(p['faces'],int)];assert len(t)==p['triangleCount'];pt.append(t);labels.extend([i]*len(t))
pt=np.concatenate(pt);labels=np.asarray(labels);assert len(pt)==1344
lo,hi=pt.min((0,1)),pt.max((0,1))
# Pure candidate ray intersection (double-sided, same tolerances as source).
def propcast(o,d,limit=100):
 o=np.asarray(o,float);d=unit(np.asarray(d,float));v0=pt[:,0];e1=pt[:,1]-v0;e2=pt[:,2]-v0;p=np.cross(d,e2);de=np.einsum('ij,ij->i',e1,p);ok=np.abs(de)>1e-12
 inv=np.divide(1,de,out=np.zeros_like(de),where=ok);ss=o-v0;u=np.einsum('ij,ij->i',ss,p)*inv;qq=np.cross(ss,e1);v=np.einsum('j,ij->i',d,qq)*inv;dd=np.einsum('ij,ij->i',e2,qq)*inv
 hit=ok&(u>=-1e-9)&(v>=-1e-9)&(u+v<=1+1e-9)&(dd>1e-7)&(dd<=limit)
 if not np.any(hit):return None
 k=np.argmin(np.where(hit,dd,np.inf));dist=float(dd[k]);return {'owner':names[labels[k]],'index':int(labels[k]),'distanceM':dist,'point':(o+d*dist).tolist()}
support=[]
for x in (-.10,0,.10):
 for y in (-.06,0,.06):
  o=bg(centerB+[x,y,.10]);h=cast(o,[0,-1,0],.2);good=h is not None and h['owner']==target and abs(h['point'][1]-.75)<=2e-5 and abs(h['distanceM']-.10)<=2e-5
  support.append({'offsetBlenderM':[x,y,.10],'hit':h,'pass':bool(good)})
# Conservative raw triangle AABB overlap with candidate envelope; coplanar-only contact region, no Blender BVH physical collision claim.
positive=[];touch=[]
for q in geom:
 if np.any(np.minimum(q['hi'],hi)-np.maximum(q['lo'],lo)<-2e-5):continue
 t=q['tri'];tl=t.min(1);th=t.max(1);ov=np.minimum(th,hi)-np.maximum(tl,lo);pos=np.all(ov>1e-6,axis=1);contact=np.all(ov>=-2e-5,axis=1)
 if np.any(pos):positive.append({'owner':q['owner'],'node':q['node'],'triangles':int(pos.sum())})
 if np.any(contact):
  cop=bool(q['owner']==target and np.max(abs(t[contact,:,1]-.75))<=2e-5 and lo[1]>=.75-2e-5)
  touch.append({'owner':q['owner'],'node':q['node'],'candidateEnvelopeTriangles':int(contact.sum()),'allCoplanarHostTop':cop})
# Existing exact raw route source, new candidate-only rays and conservative AABB lower bound.
route=[];witness=[];door=[]
for sh,rsh in zip(side['shots'],pr['shots']):
 k=sh['aim']['track']['keys'][0];aim=np.array([k['xMm']/1000-4.5,k['flMm']/1000,k['yMm']/1000-5.75]);lens=sh['lens']['focalLengthMm']
 for q in rsh['samplesDetail']:
  e=np.asarray(q['eye']);fwd=unit(aim-e);right=unit(np.cross(fwd,[0,1,0]));up=np.cross(right,fwd);grade=q['fictionalGroundFL']
  lower=[]
  for h in (.5,1.,e[1]-grade):
   x=np.array([e[0],grade+h,e[2]]);lower.append(float(np.linalg.norm(np.maximum(0,np.maximum(lo-x,x-hi)))))
  nr=[propcast(e,fwd+dx*right*18/lens+dy*up*10.125/lens,.35)for dx,dy in ((0,0),(-1,-1),(-1,1),(1,-1),(1,1))]
  route.append({'shot':sh['id'],'time':q['time'],'candidateBodyLowerBoundM':min(lower),'nearCandidateHits':sum(h is not None for h in nr),'pass':min(lower)>=.35 and all(h is None for h in nr)})
for q in act['actualOwnerWitnesses']:
 ob=next(v['eyeBlenderM']for v in act['actualSamples']if v['shot']==q['shot']and v['time']==q['time']);e=bg(ob);p0=bg(q['actual']['pointBlenderM']);dist=q['actual']['distanceM'];h=propcast(e,p0-e,max(0,dist-1e-6));witness.append({'shot':q['shot'],'target':q['target'],'time':q['time'],'candidateBeforeOriginal':h})
for x,q in zip((.05,1.05),act['closedDoor']):
 h=propcast([x,1.62,6.15],[0,0,-1],max(0,q['actual']['distanceM']-1e-6));door.append({'candidateBeforeOriginal':h})
# Depth-aware candidate-only pixel ROI rays vs exact raw base incl context; compare historical V3 actual first-hit owner at same pixel.
p=mathdoc['frames'][14];eye=np.asarray(p['gltfEyeM']);aim=np.asarray(p['aim']['gltfTargetM']);F=unit(aim-eye);R=unit(np.cross(F,[0,1,0]));U=np.cross(R,F);vv=pt.reshape(-1,3)-eye;dep=vv@F;assert dep.min()>.05
xy=np.column_stack(((1+vv@R/(dep*(18/22)))*320,(1-vv@U/(dep*(10.125/22)))*180));B0=xy.min(0);B1=xy.max(0);margin=float(min(B0[0],B0[1],640-B1[0],360-B1[1]))
x0=max(0,int(math.floor(B0[0]))-1);x1=min(640,int(math.ceil(B1[0]))+1);y0=max(0,int(math.floor(B0[1]))-1);y1=min(360,int(math.ceil(B1[1]))+1)
m=np.load(maskP,allow_pickle=False);owner=m['owner14'];ownerNames=m['ownerNames'].tolist();hostCount=int((owner==ownerNames.index(target)).sum());assert hostCount==3386
actualVisible=[];rawOwnerIntercept={};histOwnerIntercept={};counts={k:0 for k in names};rawMismatch=0;candidateProjectionHits=0;records=[]
for y in range(y0,y1):
 for x in range(x0,x1):
  d=unit(F+R*((x+.5)/320-1)*(18/22)+U*(1-(y+.5)/180)*(10.125/22))
  h=propcast(eye,d); 
  if not h:continue
  candidateProjectionHits+=1;baseh=cast(eye,d);rawOwner=baseh['owner']if baseh else'world';histowner=ownerNames[int(owner[y,x])]
  if h['distanceM']<(baseh['distanceM'] if baseh else 100)-1e-6:
   counts[h['owner']]+=1;rawOwnerIntercept[rawOwner]=rawOwnerIntercept.get(rawOwner,0)+1;histOwnerIntercept[histowner]=histOwnerIntercept.get(histowner,0)+1;rawMismatch+=rawOwner!=histowner;actualVisible.append((y,x,h['index']));records.append({'xy':[x,y],'candidateRole':h['owner'],'candidateDistanceM':h['distanceM'],'rawOriginalOwner':rawOwner,'rawOriginalDistanceM':baseh['distanceM']if baseh else None,'historicalActualOwner':histowner})
ret=100*(hostCount-histOwnerIntercept.get(target,0))/hostCount
gates={'support9Raw':len(support)==9 and all(q['pass']for q in support),'rawVolumeOverlap0':not positive,'rawEnvelopeContactHostCoplanarOnly':bool(touch)and all(q['allCoplanarHostTop']for q in touch),'candidateBody183Near915':len(route)==183 and all(q['pass']for q in route),'candidate33AcceptedWitnessesRetained':len(witness)==33 and all(q['candidateBeforeOriginal']is None for q in witness),'candidateBothClosedDoorsNoNewHit':len(door)==2 and all(q['candidateBeforeOriginal']is None for q in door),'frameMargin12':margin>=12,'sameTableOnlyRawAndHistorical':set(rawOwnerIntercept)==set(histOwnerIntercept)=={target}and rawMismatch==0,'hostRetain90':ret>=90,'newMin100':len(actualVisible)>=100,'trayMin30':counts[names[0]]>=30,'saucerMin10':counts[names[1]]>=10,'cupMin20':counts[names[2]]>=20,'napkinMin8':counts[names[3]]>=8}
result={'terminal':'PASS_SEAT0_RAW_GEOMETRY_LOCAL_PREFLIGHT_SOURCE_ONLY'if all(gates.values())else'HOLD_SEAT0_RAW_GEOMETRY_LOCAL_PREFLIGHT_SOURCE_ONLY','scope':'Source raw native GLB189990+source context810 triangles; source candidate only, no Blender reimport/render, no current support/load/installation/physical or visual admission. Historic V3 actual owner mask only comparison at candidate visible pixels. No full base raster repeat, no route physical proof, no tuning or threshold change. Planar context quads triangulated fan (same planar surface, no claim of Blender diagonal order).','pins':{str(k):v for k,v in pins.items()},'rawNativeGlbSHA':H(b),'rawNativeTriangles':nativeTri,'rawContextTriangles':totalTri-nativeTri,'rawSceneTriangles':totalTri,'candidateTriangles':len(pt),'candidateCenterBlenderM':centerB.tolist(),'candidateBoundsGltfM':[lo.tolist(),hi.tolist()],'support':support,'rawPositiveVolumeOverlap':positive,'rawEnvelopeContact':touch,'routeCandidateChecks':route,'witness':witness,'closedDoorCandidateChecks':door,'frame14':{'sourceProjectionBoundsPx':[B0.tolist(),B1.tolist()],'sourceMarginPx':margin,'candidateProjectedRayHits':candidateProjectionHits,'rawDepthVisiblePixels':len(actualVisible),'rawOwnerIntercept':rawOwnerIntercept,'historicalActualOwnerIntercept':histOwnerIntercept,'rawVsHistoricalOwnerMismatchVisiblePixels':rawMismatch,'sourceVisibleByProp':counts,'historicalHostPixels':hostCount,'hostRetainedPct':ret,'visibleRecords':records,'candidateROIBox':[x0,y0,x1,y1]},'gates':{k:bool(v)for k,v in gates.items()}}
print(json.dumps(result,ensure_ascii=False,indent=2,allow_nan=False))
