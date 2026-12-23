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
 if e.get('importedAssetVerifiedPresetId')=='hoshizaki-rts120std':
  active=e['selectableId'];roots[active]={'e':e,'v':[],'tri':0,'panes':[]}
 if active and 'mesh' in node:
  for prim in d['meshes'][node['mesh']]['primitives']:
   v=accessor(prim['attributes']['POSITION']).astype(float);idx=accessor(prim['indices']).reshape(-1).astype(int) if 'indices' in prim else np.arange(len(v));a=(np.c_[v[idx],np.ones(len(idx))]@M.T)[:,:3];roots[active]['v'].append(a);roots[active]['tri']+=len(idx)//3;mat=d['materials'][prim['material']];
   if mat.get('alphaMode')=='BLEND':roots[active]['panes'].append({'name':node.get('name'),'triangles':len(idx)//3,'alpha':mat['pbrMetallicRoughness']['baseColorFactor'][3],'doubleSided':mat.get('doubleSided',False)})
 for j in node.get('children',[]):walk(j,M,active)
for i in d['scenes'][d.get('scene',0)]['nodes']:walk(i,np.eye(4))
result=[]
for identity,q in roots.items():
 v=np.concatenate(q['v']);mi=v.min(axis=0);ma=v.max(axis=0);size=(ma-mi)*1000;center=(mi+ma)/2;rot=q['e']['importedAssetRotationMilliDegrees'];target=[1200,800,450] if rot%180000==0 else [450,800,1200]
 result.append({'id':identity,'rotationMilliDegrees':rot,'minMm':(mi*1000).tolist(),'maxMm':(ma*1000).tolist(),'sizeXYZMm':size.tolist(),'centerXYZMm':(center*1000).tolist(),'triangles':q['tri'],'panes':q['panes'],'pass':bool(np.allclose(size,target,atol=.2) and abs(mi[1])<.0002 and q['tri']==4312 and len(q['panes'])==2 and all(p['doubleSided'] and abs(p['alpha']-.15)<1e-6 for p in q['panes']) and q['e']['importedAssetVerifiedSha256']=='3bd7ec16ccb22a82d1ad1f3895ce6d2933549f211ad61bd8daec112424c63e83')})
r={'sha256':hashlib.sha256(b).hexdigest(),'bytes':len(b),'RTS':result,'pass':len(result)==1 and all(q['pass'] for q in result)}
(p.parent/'geometry.json').write_text(json.dumps(r,indent=2));print(json.dumps(r,indent=2))
