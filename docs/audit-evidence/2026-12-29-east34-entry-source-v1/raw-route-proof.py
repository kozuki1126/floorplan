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

LO=np.stack([x['lo']for x in geom]);HI=np.stack([x['hi']for x in geom])
LO=np.stack([x['lo']for x in geom]);HI=np.stack([x['hi']for x in geom])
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
door='opening-fictional-cafe-morning-light-entry'
for x in (.05,1.05):print('closed',cast([x,1.62,6.15],[0,0,-1],.8))
for pos in ([0,1.45,14.15],[.35,1.45,14.15],[.35,1.475,7.85],[.75,1.475,7.85]):
 print('door pos',pos)
 for k in ('doorLeaf0','doorLeaf1'):
  q=groups[k];lo=q.min(0);hi=q.max(0);point=np.array([(lo[0]+hi[0])/2,1.2,hi[2]]);h=cast(pos,point-np.array(pos),float(np.linalg.norm(point-np.array(pos)))+.05);print(k,h)
 for k in ('frontSign',):
  # role band center upper front surface; exact nearest source role recorded
  q=groups[k];point=np.array([0,2.6,6.17]);h=cast(pos,point-np.array(pos),float(np.linalg.norm(point-np.array(pos)))+.1);print(k,h)
for z in (5.25,4.8):
 pos=np.array([.25,1.62,z]);print('interior',pos,'floor',cast(pos,[0,-1,0]),'head',cast(pos,[0,1,0]))
 for k in ('fixture-fictional-cafe-morning-light-seat0-t','fixture-fictional-cafe-morning-light-seat1-t','fixture-fictional-cafe-service-redesign-bl005-reference','fixture-fictional-cafe-morning-light-pickup-table-reference'):
  q=groups[k];lo=q.min(0);hi=q.max(0);point=np.array([(lo[0]+hi[0])/2,hi[1],(lo[2]+hi[2])/2]);h=cast(pos,point-pos,float(np.linalg.norm(point-pos))+.1);print(k,h)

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

S=P('/tmp/east34-entry-source-v1');sr=(S/'sidecar.json').read_bytes();assert H(sr)=='a4d0d171014493759189e400bd281a776d83617550733f1798feef65267b6e14'
side=json.loads(sr);receipt=json.loads((S/'camera-math.json').read_bytes());assert receipt['terminal']=='SOURCE_CAMERA_MATH_PASS_NO_PACKAGE_ADMISSION' and len(receipt['frames'])==18
def worldEye(k,h):return np.array([k['xMm']/1000-4.5,h/1000,k['yMm']/1000-5.75])
def rangeDist(p,lo,hi):return float(np.linalg.norm(np.maximum(0,np.maximum(np.array(lo)-p,p-np.array(hi)))))
targets=('fixture-fictional-cafe-morning-light-seat0-t','fixture-fictional-cafe-morning-light-seat1-t','fixture-fictional-cafe-service-redesign-bl005-reference','fixture-fictional-cafe-morning-light-pickup-table-reference')
floorFixtures=[f for f in doc['fixtures'] if f.get('placementMode')!='ceiling']
assert len(doc['fixtures'])==34 and len(floorFixtures)==31 and all(f['rotation'] in (0,180) for f in floorFixtures)
bounds=[(f['id'],[f['x'],f['y']],[f['x']+f['width'],f['y']+f['depth']])for f in floorFixtures]
for w in doc['walls']:
 lo=np.minimum([w['start']['x'],w['start']['y']],[w['end']['x'],w['end']['y']])-w['thickness']/2;hi=np.maximum([w['start']['x'],w['start']['y']],[w['end']['x'],w['end']['y']])+w['thickness']/2;bounds.append((w['id'],lo,hi))
witness={'doorLeaf0':np.array([.21236,1.2,5.8042]),'doorLeaf1':np.array([.88764,1.2,5.7338]),'frontSign':np.array([-1.1055552638187802,2.756800001859665,6.118664285021524])}
for k in targets:
 q=groups[k];lo=q.min(0);hi=q.max(0);witness[k]=np.array([(lo[0]+hi[0])/2,hi[1],(lo[2]+hi[2])/2])
witness[targets[2]]=np.array([-.9468333334351576,.7953999837239584,-1.8400000035762787])
result={'terminal':'PENDING','nativeSha256':H(native),'glbSha256':H(b),'sidecarSha256':H(sr),'cameraMathSha256':H((S/'camera-math.json').read_bytes()),'triangles':totalTri,'groups':len(groups),'scope':'Raw GLTF source triangle ray/projection; native AABB conservative interior physical envelope; fictional site context exterior mathematical support; no rendering/no actual import/no motion across closed threshold','shots':[],'closedDoorRays':[]}
for x in (.05,1.05):
 hit=cast([x,1.62,6.15],[0,0,-1],.8);assert hit and hit['node'] in (162,163);result['closedDoorRays'].append(hit)
for si,shot in enumerate(side['shots']):
 ks=shot['position']['keys'];start=worldEye(ks[0],shot['eyeHeightMm']);end=worldEye(ks[1],shot['eyeHeightMm']);aimK=shot['aim']['track']['keys'][0];aim=worldEye(aimK,aimK['flMm']);lens=shot['lens']['focalLengthMm']
 owns=('frontFacade','doorLeaf0','doorLeaf1') if si==0 else ('doorLeaf0','doorLeaf1') if si==1 else targets
 margins={k:1000 for k in owns};clear=1000.;nearHits=[];points=[];rawProbes=[]
 for ti in range(61):
  t=ti/40;u=min(1,t/1.25);u=u*u*(3-2*u);pos=start+(end-start)*u
  if si==0: body=min(pos[2]-8.45,14.85-pos[2],pos[0]+4.5,4.5-pos[0]);grade=-.170
  elif si==1:body=min(pos[0]+.25,1.35-pos[0],pos[2]-5.75,8.25-pos[2]);grade=-.012-(pos[2]-5.75)*.0592
  else:
   pp=np.array([pos[0]+4.5,pos[2]+5.75]);body=min([rangeDist(pp,lo,hi) for _,lo,hi in bounds]+[pp[0],9-pp[0],pp[1],11.5-pp[1]]);grade=0
  assert body>=.35,(si,ti,body)
  clear=min(clear,body)
  for k in owns:
   z=project(pos,aim,lens,groups[k]);assert z and z['margin']>=12,(si,ti,k,z);margins[k]=min(margins[k],z['margin'])
  f=unit(aim-pos);r=unit(np.cross(f,np.array([0,1.,0])));up=np.cross(r,f)
  for dx,dy in ((0,0),(-1,-1),(-1,1),(1,-1),(1,1)):
   d=f+dx*r*18/lens+dy*up*10.125/lens;h=cast(pos,d,.35)
   if h:nearHits.append((ti,dx,dy,h))
  points.append({'time':t,'eye':pos.tolist(),'bodyBoundaryOrAabbM':body,'fictionalGroundFL':grade,'eyeAboveGroundM':float(pos[1]-grade)})
  if ti in (0,25,50):
   wk=('doorLeaf0','doorLeaf1','frontSign') if si==0 else ('doorLeaf0','doorLeaf1') if si==1 else targets
   for k in wk:
    v=witness[k];h=cast(pos,v-pos,float(np.linalg.norm(v-pos))+.1)
    good=(h is not None and (h['node']==(162 if k=='doorLeaf0'else 163) if k.startswith('doorLeaf') else h['role']=='signage-glyph' if k=='frontSign' else h['owner']==k))
    assert good,(si,ti,k,h)
    rawProbes.append({'time':t,'target':k,'point':v.tolist(),'first':h})
   if si==2:
    for name,d in [('floor',[0,-1,0]),('head',[0,1,0])]:
     h=cast(pos,d);assert h and (h['node']==2 if name=='floor' else h['node']==765),(name,h)
     rawProbes.append({'time':t,'target':name,'first':h})
 assert not nearHits,(si,nearHits)
 result['shots'].append({'id':shot['id'],'samples':len(points),'bodyRadiusM':.35,'minBoundaryOrAabbClearanceM':clear,'nearRays':305,'nearHitCount':len(nearHits),'minProjectionMarginsPx':margins,'rawFirstHits':rawProbes,'samplesDetail':points})
result['terminal']='SOURCE_RAW_GLTF_ROUTE_SCOPED_PASS_NO_RENDERER_ADMISSION'
(S/'raw-route-proof.json').write_text(json.dumps(result,ensure_ascii=False,sort_keys=True,separators=(',',':')))
print(json.dumps({k:v for k,v in result.items() if k!='shots'}));print(json.dumps([{k:v for k,v in a.items()if k not in ('samplesDetail','rawFirstHits')}for a in result['shots']]))
