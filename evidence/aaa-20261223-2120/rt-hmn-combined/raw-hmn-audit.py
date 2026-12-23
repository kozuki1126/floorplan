import numpy as np,struct,json,hashlib,sys
from pathlib import Path
p=Path(sys.argv[1] if len(sys.argv)>1 else 'export.glb');raw=p.read_bytes();n=struct.unpack_from('<I',raw,12)[0];j=json.loads(raw[20:20+n]);b=raw[20+n+8:]
typ={5121:'u1',5123:'<u2',5125:'<u4',5126:'<f4'}
def acc(i):
 a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];dt=np.dtype(typ[a['componentType']]);nc={'SCALAR':1,'VEC3':3}[a['type']];off=v.get('byteOffset',0)+a.get('byteOffset',0)
 return np.ndarray((a['count'],nc),dtype=dt,buffer=b,offset=off,strides=(v.get('byteStride',dt.itemsize*nc),dt.itemsize)).copy()
nodes=j['nodes'];parents={child:i for i,node in enumerate(nodes) for child in node.get('children',[])}
def local(n):
 if 'matrix'in n:return np.array(n['matrix']).reshape(4,4).T
 assert not n.get('rotation') and not n.get('translation') and not n.get('scale'),n
 return np.eye(4)
def world(i):
 m=local(nodes[i]);return world(parents[i])@m if i in parents else m
root=next(i for i,node in enumerate(nodes) if node.get('extras',{}).get('importedAssetVerifiedPresetId')=='hoshizaki-hmn18d')
sel=nodes[root]['extras']['selectableId'];meshids=[i for i,node in enumerate(nodes) if node.get('extras',{}).get('selectableId')==sel and 'mesh' in node]
pts=[];localpts=[];tri=0;darkFrontArea=0.;darkBackArea=0.;darkMaterials=[]
for i in meshids:
 for prim in j['meshes'][nodes[i]['mesh']]['primitives']:
  xyz=acc(prim['attributes']['POSITION']).astype(float);ind=acc(prim['indices']).ravel() if 'indices'in prim else np.arange(len(xyz));xyz=xyz[ind];tri+=len(xyz)//3
  wp=(world(i)@np.c_[xyz,np.ones(len(xyz))].T).T[:,:3]
  lp=(np.linalg.inv(world(root))@np.c_[wp,np.ones(len(wp))].T).T[:,:3]
  pts.append(wp*1000);localpts.append(lp*1000)
  name=j['materials'][prim['material']].get('name','') if 'material'in prim else ''
  if 'control' in name.lower() or 'window' in name.lower():
   darkMaterials.append(name);ts=lp.reshape(-1,3,3);mid=ts.mean(axis=1);normal=np.cross(ts[:,1]-ts[:,0],ts[:,2]-ts[:,0])
   darkFrontArea+=float(np.abs(normal[mid[:,2]<-.20,2]).sum()/2);darkBackArea+=float(np.abs(normal[mid[:,2]>.20,2]).sum()/2)
w=np.concatenate(pts);l=np.concatenate(localpts);size=l.max(0)-l.min(0);base=nodes[root]['extras']['importedAssetWorldBaseElevationMm']
result={'sha256':hashlib.sha256(raw).hexdigest(),'rootNode':root,'meshNodes':meshids,'triangles':tri,'worldMinMm':w.min(0).tolist(),'worldMaxMm':w.max(0).tolist(),'localSizeMm':size.tolist(),'floorExpectedMm':base,'darkMaterials':darkMaterials,'darkFrontProjectedAreaM2':darkFrontArea,'darkBackProjectedAreaM2':darkBackArea,'orientationProof':'Opaque window/control primitive projected area on authored local -Z front vs +Z rear after native yaw adapter','pass':bool(tri==2880 and np.max(abs(size-np.array([422,337,476])))<1 and abs(w[:,1].min()-base)<1 and abs(w[:,1].max()-(base+337))<1 and abs(base-800)<1 and darkFrontArea>darkBackArea)}
Path('raw-hmn-audit.json').write_text(json.dumps(result,indent=2));print(result)
