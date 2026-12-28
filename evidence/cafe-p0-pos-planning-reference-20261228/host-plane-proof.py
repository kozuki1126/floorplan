import json,hashlib,struct,numpy as np
p='/tmp/offline-cg-result-pack-1208-p0/worker/offline-diagnostic.glb';raw=open(p,'rb').read();assert hashlib.sha256(raw).hexdigest()=='e77fedb4f4006d9e1fbc4d0bef5c45f73d8b9591c65eb5cfd9bb57f6ebc2aa9d'
n=struct.unpack_from('<I',raw,12)[0];j=json.loads(raw[20:20+n]);bin=raw[28+n:]
nodes=j['nodes'];idx=next(i for i,x in enumerate(nodes) if x.get('name','').startswith('Imported_') and x.get('extras',{}).get('selectableId')=='fixture-fictional-cafe-service-redesign-bl005-reference')
parents={c:i for i,x in enumerate(nodes) for c in x.get('children',[])}
cache={}
def local(x):
 if 'matrix'in x:return np.array(x['matrix']).reshape((4,4),order='F')
 m=np.eye(4);t=np.array(x.get('translation',[0,0,0]));s=np.array(x.get('scale',[1,1,1]));a,b,c,d=x.get('rotation',[0,0,0,1]);m[:3,:3]=np.array([[1-2*b*b-2*c*c,2*a*b-2*c*d,2*a*c+2*b*d],[2*a*b+2*c*d,1-2*a*a-2*c*c,2*b*c-2*a*d],[2*a*c-2*b*d,2*b*c+2*a*d,1-2*a*a-2*b*b]])@np.diag(s);m[:3,3]=t;return m
def world(i):
 if i not in cache:cache[i]=(world(parents[i]) if i in parents else np.eye(4))@local(nodes[i])
 return cache[i]
def accessor(i):
 a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];typ={5126:'<f4',5125:'<u4',5123:'<u2',5121:'u1'}[a['componentType']];num={'SCALAR':1,'VEC3':3}[a['type']];dt=np.dtype(typ);off=v.get('byteOffset',0)+a.get('byteOffset',0);stride=v.get('byteStride',dt.itemsize*num);return np.ndarray((a['count'],num),dtype=dt,buffer=bin,offset=off,strides=(stride,dt.itemsize)).copy()
def children(i):
 yield i
 for c in nodes[i].get('children',[]):yield from children(c)
for y in [.9,1.07,1.1]:
 hits=[]
 for i in children(idx):
  x=nodes[i]
  if 'mesh' not in x:continue
  for pr in j['meshes'][x['mesh']]['primitives']:
   if pr.get('mode',4)!=4:continue
   pos=accessor(pr['attributes']['POSITION']);v=(world(i)@np.c_[pos,np.ones(len(pos))].T).T[:,:3];iv=accessor(pr['indices']).reshape(-1,3)
   t=v[iv];mask=(np.max(np.abs(t[:,:,1]-y),axis=1)<1e-6)
   if mask.any():hits.extend(t[mask].reshape(-1,3))
 z=np.array(hits);print('FL',y,'triangle count',len(z)//3,'glTF bounds',z.min(0),z.max(0),'plan bounds mm',np.array([(z[:,0].min()+4.5)*1000,(z[:,2].min()+5.75)*1000,(z[:,0].max()+4.5)*1000,(z[:,2].max()+5.75)*1000]))
print('root',nodes[idx]['name'],nodes[idx].get('extras',{}).get('importedAssetVerifiedSha256'))
