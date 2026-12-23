import struct,json,numpy as np,hashlib
from pathlib import Path
p=Path(__file__).parent/'export.glb';b=p.read_bytes()
n,typ=struct.unpack_from('<I4s',b,12);d=json.loads(b[20:20+n]);bn,bt=struct.unpack_from('<I4s',b,20+n);buf=b[28+n:28+n+bn]
def trans(node):
 if 'matrix' in node:return np.array(node['matrix']).reshape((4,4),order='F')
 x,y,z,w=node.get('rotation',[0,0,0,1]);s=node.get('scale',[1,1,1]);t=node.get('translation',[0,0,0]);M=np.eye(4)
 R=np.array([[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]])
 M[:3,:3]=R@np.diag(s);M[:3,3]=t;return M
def accessor(i):
 a=d['accessors'][i];v=d['bufferViews'][a['bufferView']];assert a['componentType']==5126 and a['type']=='VEC3'
 return np.ndarray((a['count'],3),dtype='<f4',buffer=buf,offset=v.get('byteOffset',0)+a.get('byteOffset',0),strides=(v.get('byteStride',12),4)).astype(float)
data=[]
def walk(i,parent,active=False):
 node=d['nodes'][i];M=parent@trans(node);active=active or node.get('extras',{}).get('importedAssetVerifiedPresetId')=='hoshizaki-ssb48dt'
 if active and 'mesh' in node:
  for prim in d['meshes'][node['mesh']]['primitives']:
   v=accessor(prim['attributes']['POSITION']);a=np.c_[v,np.ones(len(v))]@M.T;mat=d['materials'][prim['material']] if 'material' in prim else {};count=d['accessors'][prim['indices']]['count'] if 'indices' in prim else len(v);data.append((a[:,:3],mat.get('name'),mat.get('alphaMode'),count//3))
 for j in node.get('children',[]):walk(j,M,active)
for i in d['scenes'][d.get('scene',0)]['nodes']:walk(i,np.eye(4))
pts=np.concatenate([x[0] for x in data]);mi=pts.min(axis=0);ma=pts.max(axis=0);size=(ma-mi)*1000;glass=np.concatenate([x[0] for x in data if x[2]=='BLEND'])
r={'sha256':hashlib.sha256(b).hexdigest(),'min_mm':(mi*1000).tolist(),'max_mm':(ma*1000).tolist(),'size_xyz_mm':size.tolist(),'triangles':sum(x[3] for x in data),'glass_primitives':sum(x[2]=='BLEND' for x in data),'glass_z_range_mm':(np.array([glass[:,2].min(),glass[:,2].max()])*1000).tolist(),'glass_center_relative_z_mm':float((glass[:,2].mean()-(mi[2]+ma[2])/2)*1000),'pass':bool(np.allclose(size,[485,1410,450],atol=.2) and abs(mi[1])<.0002 and sum(x[3] for x in data)==4096 and len(glass)>0)}
(Path(__file__).parent/'geometry.json').write_text(json.dumps(r,indent=2));print(r)
