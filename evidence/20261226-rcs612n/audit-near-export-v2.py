# Independent actual exported Near accessor audit, no app/Blender imports.
from pathlib import Path
import json,struct,numpy as np,hashlib,math,sys
p=Path(sys.argv[1]).resolve()
def read(path):
 b=Path(path).read_bytes();magic,ver,total=struct.unpack_from('<4sII',b);assert(magic,ver,total)==(b'glTF',2,len(b));n,tag=struct.unpack_from('<I4s',b,12);assert tag==b'JSON';j=json.loads(b[20:20+n]);bl,bt=struct.unpack_from('<I4s',b,20+n);assert bt==b'BIN\x00' and 28+n+bl==len(b);raw=b[28+n:];nodes=j['nodes'];parents={c:i for i,x in enumerate(nodes)for c in x.get('children',[])}
 def local(n):
  if 'matrix'in n:return np.array(n['matrix']).reshape(4,4).T
  m=np.eye(4)
  if 'rotation'in n:
   x,y,z,w=n['rotation'];m[:3,:3]=[[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]]
  m[:3,:3]=m[:3,:3]@np.diag(n.get('scale',[1,1,1]));m[:3,3]=n.get('translation',[0,0,0]);return m
 def world(i):return world(parents[i])@local(nodes[i])if i in parents else local(nodes[i])
 def ac(i):
  x=j['accessors'][i];v=j['bufferViews'][x['bufferView']];dt={5126:'<f4',5123:'<u2',5125:'<u4',5121:'u1'}[x['componentType']];k={'SCALAR':1,'VEC3':3,'VEC4':4}[x['type']];sz=np.dtype(dt).itemsize;stride=v.get('byteStride',sz*k);offset=v.get('byteOffset',0)+x.get('byteOffset',0);assert offset+(x['count']-1)*stride+sz*k<=v.get('byteOffset',0)+v['byteLength']<=len(raw)
  return np.ndarray((x['count'],k),dtype=dt,buffer=raw,offset=offset,strides=(stride,sz))
 def walk(i):
  yield i
  for c in nodes[i].get('children',[]):yield from walk(c)
 return b,j,nodes,world,ac,walk

PID='sanyoss-rcs612n-white-open-cart-in-reference';SHA='8abbdce6dfc6aaee9305d93e6c56acd0c58845e8b35e1e573ca3ed2158e45f35'
assert len(sys.argv)==4
doc=json.loads(Path(sys.argv[2]).read_text());source=Path(sys.argv[3]);assert hashlib.sha256(source.read_bytes()).hexdigest()==SHA
raw,j,ns,w,ac,walk=read(p)
original,jo,no,wo,aco,walko=read(source)
MATS={'white':([.82,.83,.81,1],.53,.03),'edge':([.065,.064,.060,1],.5,.02)}
COUNTS={('white',144),('white',24),('white',70),('edge',2520),('edge',70)}
def digest(ts):return sorted(tuple(sorted(tuple(round(float(x),6)for x in vertex)for vertex in tri))for tri in ts)
orig={}
for k,n in enumerate(no):
 if 'mesh'not in n:continue
 for pr in jo['meshes'][n['mesh']]['primitives']:
  v=aco(pr['attributes']['POSITION']).astype(float);ix=aco(pr['indices']).reshape(-1,3);v=(wo(k)@np.c_[v,np.ones(len(v))].T).T[:,:3];role=(jo['materials'][pr['material']]['name'],len(ix))
  assert role not in orig;orig[role]=digest(v[ix])
assert set(orig)==COUNTS
targets=[f for f in doc['fixtures']if f.get('assetPresetId')==PID];assert len(targets)==2 and len(doc['fixtures'])==63 and doc['project']['frontage']==18 and doc['project']['depth']==20
assert [[f[k]for k in ('x','y','width','depth','height','rotation')]for f in targets]==[[3.1,18.075,1.825,.6,1.2,0],[5.275,18.075,1.825,.6,1.2,0]]
found=[i for i,n in enumerate(ns)if n.get('extras',{}).get('importedAssetVerifiedPresetId')==PID];assert len(found)==2 and set(ns[i]['extras']['selectableId']for i in found)==set(f['id']for f in targets)
results=[]
for i in found:
 e=ns[i]['extras'];f=next(f for f in targets if f['id']==e['selectableId'])
 assert e['importedAssetVerifiedSha256']==SHA and e['importedAssetVerifiedLod']=='near' and e['importedAssetUniformScaleMicrounits']==1000000 and e['importedAssetRotationMilliDegrees']==0
 assert not f.get('supportFixtureId') and not any(x.get('supportFixtureId')==f['id']for x in doc['fixtures'])
 align=[k for k in walk(i)if ns[k].get('name','').startswith('VerifiedNativeFrontAlignment')];assert len(align)==1;A=np.linalg.inv(w(i))@w(align[0]);assert np.allclose(A,np.diag([-1.,1.,-1.,1.]),atol=1e-7)
 roles={};worldpts=[];mins=[]
 for k in walk(i):
  n=ns[k]
  if 'mesh'not in n:continue
  for pr in j['meshes'][n['mesh']]['primitives']:
   assert pr.get('mode',4)==4;v=ac(pr['attributes']['POSITION']).astype(float);assert np.isfinite(v).all()
   world=(w(k)@np.c_[v,np.ones(len(v))].T).T[:,:3];M=np.linalg.inv(w(align[0]))@w(k);loc=(M@np.c_[v,np.ones(len(v))].T).T[:,:3];worldpts.extend(world*1000)
   ix=ac(pr['indices']).reshape(-1,3);assert ix.min()>=0 and ix.max()<len(loc);tri=loc[ix]
   nn=(np.linalg.inv(M[:3,:3]).T@ac(pr['attributes']['NORMAL']).astype(float).T).T;nn/=np.linalg.norm(nn,axis=1)[:,None]
   face=np.cross(tri[:,1]-tri[:,0],tri[:,2]-tri[:,0]);ln=np.linalg.norm(face,axis=1);assert np.all(ln>1e-12);face/=ln[:,None];dots=np.sum(face[:,None,:]*nn[ix],axis=2);assert min(dots.ravel())>.99;mins.append(float(min(dots.ravel())))
   mat=j['materials'][pr['material']];role=(mat['name'],len(ix));assert role not in roles and role in orig
   rgba,rough,metal=MATS[role[0]];pb=mat['pbrMetallicRoughness'];assert np.allclose(pb.get('baseColorFactor',[1]*4),rgba,atol=1e-5)and abs(pb.get('metallicFactor',1)-metal)<1e-5 and abs(pb.get('roughnessFactor',1)-rough)<1e-5 and mat.get('alphaMode','OPAQUE')=='OPAQUE'and mat.get('doubleSided')is True
   assert not mat.get('normalTexture')and not pb.get('baseColorTexture')and np.allclose(mat.get('emissiveFactor',[0,0,0]),[0,0,0],atol=1e-8)
   assert digest(tri)==orig[role],('decoded raw triangle geometry mismatch',role);roles[role]=len(ix)
 assert set(roles)==COUNTS and sum(roles.values())==2828
 worldpts=np.array(worldpts);xmin=(f['x']-9)*1000;zmin=(f['y']-10)*1000
 assert np.allclose(worldpts.min(0),[xmin,0,zmin],atol=.05)and np.allclose(worldpts.max(0),[xmin+1825,1200,zmin+600],atol=.05)
 results.append({'fixtureId':f['id'],'worldBoundsMm':[worldpts.min(0).tolist(),worldpts.max(0).tolist()],'draws':5,'triangles':2828,'normalDotMinimum':min(mins),'roleTriangles':{str(k):v for k,v in roles.items()},'allUnorientedTriangleGeometryMatchesSourceTo1Micron':True})
receipt={'status':'ACTUAL_EXPORTED_PAIR_RAW_PASS_ONLY','sourceSHA':SHA,'exportSHA':hashlib.sha256(raw).hexdigest(),'pair':results,'totalCandidateTriangles':5656,'scope':'Exact existing source raw geometry verified, no whole-room public Detailed, camera, physical cart passage, load, installation or AAA claim'}
p.with_name('raw-audit-receipt.json').write_text(json.dumps(receipt,indent=2));print(json.dumps(receipt,indent=2))
