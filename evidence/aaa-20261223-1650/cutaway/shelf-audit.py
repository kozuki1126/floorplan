import numpy as np
import struct,json,hashlib,sys
from pathlib import Path
p=Path(sys.argv[1] if len(sys.argv)>1 else 'before.glb');b=p.read_bytes();n=struct.unpack_from('<I',b,12)[0];j=json.loads(b[20:20+n]);bn=20+n+8;raw=b[bn:]
types={5121:'u1',5123:'<u2',5125:'<u4',5126:'<f4'};dims={'SCALAR':1,'VEC3':3}
def acc(i):
 a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];dt=np.dtype(types[a['componentType']]);nc=dims[a['type']];off=v.get('byteOffset',0)+a.get('byteOffset',0);stride=v.get('byteStride',dt.itemsize*nc)
 return np.ndarray((a['count'],nc),dtype=dt,buffer=raw,offset=off,strides=(stride,dt.itemsize)).copy()
def mat(node):
 if 'matrix' in node:return np.array(node['matrix']).reshape(4,4).T
 assert not node.get('rotation') and not node.get('translation') and not node.get('scale'),node
 return np.eye(4)
parents={child:i for i,n in enumerate(j['nodes']) for child in n.get('children',[])}
def world(i):
 m=mat(j['nodes'][i]);return world(parents[i])@m if i in parents else m
ids=[i for i,n in enumerate(j['nodes']) if n.get('extras',{}).get('selectableId')=='qa-okamura' and 'mesh' in n]
v=[];ts=[];count=0
for i in ids:
 for prim in j['meshes'][j['nodes'][i]['mesh']]['primitives']:
  xyz=acc(prim['attributes']['POSITION']).astype(float);indices=acc(prim['indices']).ravel() if 'indices'in prim else np.arange(len(xyz))
  xyz=(world(i)@np.c_[xyz,np.ones(len(xyz))].T).T[:,:3]*1000
  tri=xyz[indices].reshape(-1,3,3);v.append(xyz[indices]);ts.append(tri);count+=len(tri)
v=np.concatenate(v);t=np.concatenate(ts);lo=v.min(0);hi=v.max(0);size=hi-lo
# Count broad horizontal planes from actual indexed triangles (not manufacturer claims).
flat=t[np.ptp(t[:,:,1],axis=1)<.01];ys=np.round(flat[:,:,1].mean(1),2)
planes=[]
for y in np.unique(ys):
 h=flat[ys==y];span=np.ptp(h.reshape(-1,3),axis=0)
 # Board plane must span substantial width and depth, using individual triangles to reject separated post ends.
 l=(np.ptp(h[:,:,0],axis=1)>200)&(np.ptp(h[:,:,2],axis=1)>600)
 if l.any():planes.append({'heightMm':float(y),'broadTriangles':int(l.sum()),'totalTriangles':len(h),'spanXZmm':[float(span[0]),float(span[2])]})
a={'sha256':hashlib.sha256(b).hexdigest(),'model':'okamura-63y6am-za75','sourceRevision':'0.1.2 near','meshNodeIds':ids,'indexedTriangles':count,'minXYZmm':lo.tolist(),'maxXYZmm':hi.tolist(),'sizeXYZmm':size.tolist(),'floorMinMm':float(lo[1]),'broadHorizontalPlanes':planes,'geometryPass':bool(count==3896 and np.max(abs(size-np.array([450,2100,1200])))<1 and abs(lo[1])<.01)}
Path('shelf-audit.json').write_text(json.dumps(a,indent=2));print(json.dumps(a))
