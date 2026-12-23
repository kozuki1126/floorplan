import struct,json,numpy as np,hashlib,sys
from pathlib import Path
p=Path(sys.argv[1])/'export.glb';b=p.read_bytes();n,typ=struct.unpack_from('<I4s',b,12);d=json.loads(b[20:20+n]);bn,bt=struct.unpack_from('<I4s',b,20+n);buf=b[28+n:28+n+bn]
def trans(node):
 if 'matrix' in node:return np.array(node['matrix']).reshape((4,4),order='F')
 x,y,z,w=node.get('rotation',[0,0,0,1]);s=node.get('scale',[1,1,1]);t=node.get('translation',[0,0,0]);M=np.eye(4)
 R=np.array([[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]])
 M[:3,:3]=R@np.diag(s);M[:3,3]=t;return M
def accessor(i):
 a=d['accessors'][i];v=d['bufferViews'][a['bufferView']];assert a['componentType']==5126 and a['type']=='VEC3'
 return np.ndarray((a['count'],3),dtype='<f4',buffer=buf,offset=v.get('byteOffset',0)+a.get('byteOffset',0),strides=(v.get('byteStride',12),4)).astype(float)
data={}
def walk(i,parent,active=None):
 node=d['nodes'][i];M=parent@trans(node);active=node.get('extras',{}).get('importedAssetVerifiedPresetId',active)
 if active and 'mesh' in node:
  for prim in d['meshes'][node['mesh']]['primitives']:
   v=accessor(prim['attributes']['POSITION']);a=np.c_[v,np.ones(len(v))]@M.T;count=d['accessors'][prim['indices']]['count'] if 'indices' in prim else len(v)
   data.setdefault(active,[]).append((a[:,:3],count//3,node.get('name','')))
 for j in node.get('children',[]):walk(j,M,active)
for i in d['scenes'][d.get('scene',0)]['nodes']:walk(i,np.eye(4))
expect={'maruzen-bsm1-126rn':([1200,800,600],2284,0),'hoshizaki-hr75bt3':([750,1910,650],4700,0),'hoshizaki-ssb48dt':([485,1410,450],4096,0),'tanico-tre-pr-150':([1500,1850,600],5232,0),'tanico-tre-wt180nb':([1800,850,600],3420,0),'maruzen-m822e':([600,164,320],4284,850)}
r={'sha256':hashlib.sha256(b).hexdigest(),'bytes':len(b),'models':{}}
for k,ls in data.items():
 pts=np.concatenate([x[0] for x in ls]);mi=pts.min(axis=0);ma=pts.max(axis=0);size=(ma-mi)*1000;tris=sum(x[1] for x in ls)
 target,ntri,floor=expect[k];# test orientation may rotate 90deg around vertical; use sorted horizontal spans, never scale.
 sizecheck=np.allclose(sorted([size[0],size[2]]),sorted([target[0],target[2]]),atol=.2) and abs(size[1]-target[1])<.2
 r['models'][k]={'min_mm':(mi*1000).tolist(),'max_mm':(ma*1000).tolist(),'size_xyz_mm':size.tolist(),'triangles':tris,'pass':bool(sizecheck and abs(mi[1]*1000-floor)<.2 and tris==ntri)}
r['pass']=set(r['models'])==set(expect) and all(x['pass'] for x in r['models'].values())
(p.parent/'geometry.json').write_text(json.dumps(r,indent=2));print(r)
