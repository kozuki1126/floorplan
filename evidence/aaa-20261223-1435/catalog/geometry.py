import struct,json,numpy as np,hashlib
from pathlib import Path
p=Path(__file__).parent/'export.glb';b=p.read_bytes();n,typ=struct.unpack_from('<I4s',b,12);d=json.loads(b[20:20+n]);bn,bt=struct.unpack_from('<I4s',b,20+n);buf=b[28+n:28+n+bn]
def trans(node):
 if 'matrix' in node:return np.array(node['matrix']).reshape((4,4),order='F')
 x,y,z,w=node.get('rotation',[0,0,0,1]);s=node.get('scale',[1,1,1]);t=node.get('translation',[0,0,0]);M=np.eye(4);R=np.array([[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]])
 M[:3,:3]=R@np.diag(s);M[:3,3]=t;return M
def accessor(i):
 a=d['accessors'][i];v=d['bufferViews'][a['bufferView']];typ=a['type'];dtype={5126:'<f4',5123:'<u2',5125:'<u4',5121:'u1'}[a['componentType']];n={'SCALAR':1,'VEC3':3}[typ];k=np.dtype(dtype).itemsize
 return np.ndarray((a['count'],n),dtype=dtype,buffer=buf,offset=v.get('byteOffset',0)+a.get('byteOffset',0),strides=(v.get('byteStride',k*n),k))
pts=[];tris=[]
def walk(i,parent,active=False):
 node=d['nodes'][i];M=parent@trans(node);active=active or node.get('extras',{}).get('importedAssetVerifiedPresetId')=='maruzen-bsm1-126rn'
 if active and 'mesh' in node:
  for prim in d['meshes'][node['mesh']]['primitives']:
   v=accessor(prim['attributes']['POSITION']).astype(float);a=(np.c_[v,np.ones(len(v))]@M.T)[:,:3];idx=accessor(prim['indices']).reshape(-1).astype(int) if 'indices' in prim else np.arange(len(v));pts.append(a);tris.extend(a[idx].reshape((-1,3,3)))
 for j in node.get('children',[]):walk(j,M,active)
for i in d['scenes'][d.get('scene',0)]['nodes']:walk(i,np.eye(4))
v=np.concatenate(pts);mi=v.min(axis=0);ma=v.max(axis=0);size=(ma-mi)*1000;center=(mi+ma)/2
def ray(x,z):
 hits=[]
 for t in tris:
  a,b,c=t;den=(b[2]-c[2])*(a[0]-c[0])+(c[0]-b[0])*(a[2]-c[2])
  if abs(den)<1e-12:continue
  u=((b[2]-c[2])*(x-c[0])+(c[0]-b[0])*(z-c[2]))/den
  w=((c[2]-a[2])*(x-c[0])+(a[0]-c[0])*(z-c[2]))/den
  if u>=-1e-8 and w>=-1e-8 and u+w<=1+1e-8:hits.append(float(u*a[1]+w*b[1]+(1-u-w)*c[1]))
 return max(hits) if hits else None
# Actual app front correction pi, fixture yaw0. Source Blender x−.28/y−.08 -> GLTF x−.28/z+.08 -> world x+.28/z−.08.
left=ray(center[0]+.28,center[2]-.08);right=ray(center[0]-.28,center[2]-.08)
r={'sha256':hashlib.sha256(b).hexdigest(),'bytes':len(b),'min_mm':(mi*1000).tolist(),'max_mm':(ma*1000).tolist(),'size_xyz_mm':size.tolist(),'triangles':len(tris),'left_basin_hit_mm':left*1000 if left else None,'right_drainboard_hit_mm':right*1000 if right else None,'pass':bool(np.allclose(size,[1200,800,600],atol=.2) and abs(mi[1])<.0002 and len(tris)==2284 and left and right and .54<left<.57 and .77<right<.80)}
(p.parent/'geometry.json').write_text(json.dumps(r,indent=2));print(r)
