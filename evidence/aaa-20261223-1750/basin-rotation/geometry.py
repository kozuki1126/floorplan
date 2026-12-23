import struct,json,numpy as np,hashlib
from pathlib import Path
p=Path(__file__).parent/'export.glb';b=p.read_bytes();n,typ=struct.unpack_from('<I4s',b,12);d=json.loads(b[20:20+n]);bn,bt=struct.unpack_from('<I4s',b,20+n);buf=b[28+n:28+n+bn]
def trans(node):
 if 'matrix' in node:return np.array(node['matrix']).reshape((4,4),order='F')
 x,y,z,w=node.get('rotation',[0,0,0,1]);s=node.get('scale',[1,1,1]);t=node.get('translation',[0,0,0]);M=np.eye(4);R=np.array([[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]])
 M[:3,:3]=R@np.diag(s);M[:3,3]=t;return M
def accessor(i):
 a=d['accessors'][i];v=d['bufferViews'][a['bufferView']];dtype={5126:'<f4',5123:'<u2',5125:'<u4',5121:'u1'}[a['componentType']];n={'SCALAR':1,'VEC3':3}[a['type']];k=np.dtype(dtype).itemsize
 return np.ndarray((a['count'],n),dtype=dtype,buffer=buf,offset=v.get('byteOffset',0)+a.get('byteOffset',0),strides=(v.get('byteStride',k*n),k))
roots={}
def walk(i,parent,active=None):
 node=d['nodes'][i];M=parent@trans(node);e=node.get('extras',{})
 if e.get('importedAssetVerifiedPresetId')=='toto-ls705-nw1':
  active=e['selectableId'];roots[active]={'e':e,'v':[],'tri':0}
 if active and 'mesh' in node:
  for prim in d['meshes'][node['mesh']]['primitives']:
   v=accessor(prim['attributes']['POSITION']).astype(float);idx=accessor(prim['indices']).reshape(-1).astype(int) if 'indices' in prim else np.arange(len(v));a=(np.c_[v[idx],np.ones(len(idx))]@M.T)[:,:3];roots[active]['v'].append(a);roots[active]['tri']+=len(idx)//3
 for j in node.get('children',[]):walk(j,M,active)
for i in d['scenes'][d.get('scene',0)]['nodes']:walk(i,np.eye(4))
result=[]; clouds={}
for identity,q in roots.items():
 v=np.concatenate(q['v']);mi=v.min(axis=0);ma=v.max(axis=0);center=(mi+ma)/2;rot=q['e']['importedAssetRotationMilliDegrees']
 v=v-np.array([center[0],mi[1],center[2]])
 clouds[rot]=np.unique(np.round(v*10000).astype(int),axis=0)
 result.append({'id':identity,'rotationMilliDegrees':rot,'sizeXYZMm':((ma-mi)*1000).tolist(),'baseMm':mi[1]*1000,'triangles':q['tri']})
a,b=clouds[0],clouds[180000]
bb=np.unique(b*np.array([-1,1,-1]),axis=0)
A=set(map(tuple,a));B=set(map(tuple,b));C=set(map(tuple,bb))
r={'sha256':hashlib.sha256(b0).hexdigest() if False else hashlib.sha256(p.read_bytes()).hexdigest(),'models':result,'zeroPoseUnique':len(A),'oppositePoseUnique':len(B),'orientationSensitivePoints':len(A.symmetric_difference(B)),'inverseRotatedMismatch':len(A.symmetric_difference(C)),'pass':len(result)==2 and all(abs(q['baseMm']-850)<.2 and q['triangles']==2784 and np.allclose(q['sizeXYZMm'],[400,125,400],atol=.2) for q in result) and len(A.symmetric_difference(B))>0 and len(A.symmetric_difference(C))==0}
(p.parent/'rotation-audit.json').write_text(json.dumps(r,indent=2));print(json.dumps(r,indent=2))
