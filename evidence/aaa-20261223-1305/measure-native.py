"""Independently read actual exported native-asset POSITION buffers, not just extras."""
import argparse, hashlib, json, struct
from pathlib import Path
import numpy as np
p=argparse.ArgumentParser();p.add_argument('file',type=Path);a=p.parse_args()
b=a.file.read_bytes();magic,ver,n=struct.unpack_from('<4sII',b);assert (magic,ver,n)==(b'glTF',2,len(b))
jlen,jtype=struct.unpack_from('<I4s',b,12);assert jtype==b'JSON';doc=json.loads(b[20:20+jlen])
blen,btype=struct.unpack_from('<I4s',b,20+jlen);assert btype==b'BIN\x00';raw=memoryview(b)[28+jlen:28+jlen+blen]
nodes=doc['nodes']
def matrix(node):
 if 'matrix' in node:return np.array(node['matrix'],dtype=float).reshape((4,4),order='F')
 x,y,z,w=node.get('rotation',[0,0,0,1])
 rot=np.array([[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]])
 m=np.eye(4);m[:3,:3]=rot @ np.diag(node.get('scale',[1,1,1]));m[:3,3]=node.get('translation',[0,0,0]);return m
def positions(accessor_id):
 ac=doc['accessors'][accessor_id];assert ac['type']=='VEC3' and ac['componentType']==5126 and 'sparse' not in ac
 bv=doc['bufferViews'][ac['bufferView']];assert bv['buffer']==0
 return np.ndarray((ac['count'],3),dtype='<f4',buffer=raw,offset=bv.get('byteOffset',0)+ac.get('byteOffset',0),strides=(bv.get('byteStride',12),4))
out=[]
for i,node in enumerate(nodes):
 if node.get('extras',{}).get('importedAssetScalePolicy')!='manufacturer-envelope-native':continue
 points=[];tris=[0]
 def visit(idx,mat):
  item=nodes[idx];local=mat @ matrix(item)
  if 'mesh' in item:
   for prim in doc['meshes'][item['mesh']]['primitives']:
    if prim.get('mode',4)!=4:continue
    pos=positions(prim['attributes']['POSITION'])
    points.append(pos @ local[:3,:3].T + local[:3,3])
    tris[0]+=(doc['accessors'][prim['indices']]['count'] if 'indices' in prim else len(pos))//3
  for child in item.get('children',[]):visit(child,local)
 # Start beneath placed wrapper: root local placement transform is excluded.
 for c in node.get('children',[]):visit(c,np.eye(4))
 pts=np.concatenate(points);lo=pts.min(0)*1000;hi=pts.max(0)*1000;size=hi-lo
 model=node['extras']['importedAssetVerifiedPresetId']
 expected,expected_min,expected_tris,base=({'hoshizaki-hr75bt3':([750,1910,650],[-375,0,-325],4700,0),'maruzen-m822e':([600,164,320],[-300,0,-160],4284,850)})[model]
 root_world=matrix(node)
 parent_map={child:idx for idx,n in enumerate(nodes) for child in n.get('children',[])}
 at=i
 while at in parent_map:
  at=parent_map[at];root_world=matrix(nodes[at]) @ root_world
 world_pts=pts @ root_world[:3,:3].T + root_world[:3,3]
 min_world_y=float(world_pts[:,1].min()*1000)
 out.append({'model':model,'actualLocalMinMm':lo.tolist(),'actualLocalMaxMm':hi.tolist(),'actualLocalEnvelopeMm':size.tolist(),'actualWorldMinYmm':min_world_y,'actualTriangleCount':tris[0],'pass':bool(np.max(np.abs(size-np.array(expected)))<=1 and np.max(np.abs(lo-np.array(expected_min)))<=1 and tris[0]==expected_tris and abs(min_world_y-base)<=1)})
print(json.dumps({'sha256':hashlib.sha256(b).hexdigest(),'bytes':len(b),'nativeGeometry':out},indent=2))
assert out and all(x['pass'] for x in out)
