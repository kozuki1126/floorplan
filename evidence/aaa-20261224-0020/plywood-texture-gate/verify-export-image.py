import struct,json,io,hashlib,sys
from pathlib import Path
from PIL import Image
import numpy as np
def get(p):
 b=Path(p).read_bytes();n=struct.unpack_from('<I',b,12)[0];j=json.loads(b[20:20+n]);raw=b[28+n:]
 mi=next(i for i,x in enumerate(j['materials']) if x.get('name','')=='Warm brown molded plywood face')
 m=j['materials'][mi];tex=m['pbrMetallicRoughness']['baseColorTexture']['index'];im=j['images'][j['textures'][tex]['source']];v=j['bufferViews'][im['bufferView']];o=v.get('byteOffset',0);data=raw[o:o+v['byteLength']]
 def acc(i):
  a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];dt=np.dtype({5121:'u1',5123:'<u2',5125:'<u4',5126:'<f4'}[a['componentType']]);nc={'SCALAR':1,'VEC2':2,'VEC3':3}[a['type']];off=v.get('byteOffset',0)+a.get('byteOffset',0)
  return np.ndarray((a['count'],nc),dtype=dt,buffer=raw,offset=off,strides=(v.get('byteStride',dt.itemsize*nc),dt.itemsize)).copy()
 uv=[]
 for mesh in j['meshes']:
  for prim in mesh['primitives']:
   if prim.get('material')!=mi:continue
   u=acc(prim['attributes']['TEXCOORD_0']);ind=acc(prim['indices']).ravel() if 'indices'in prim else np.arange(len(u))
   uv.extend(u[ind].reshape(-1,2))
 return Image.open(io.BytesIO(data)).convert('RGB'),data,np.array(uv),hashlib.sha256(b).hexdigest()
a,ab,au,ash=get(sys.argv[1]);out=[]
def sorted_uv(x):
 q=np.round(x*1000000).astype(np.int64);return q[np.lexsort((q[:,1],q[:,0]))]
for p in sys.argv[2:]:
 b,bb,bu,bsh=get(p);x=np.array(a,dtype=int);y=np.array(b,dtype=int);d=np.abs(x-y)
 uv_same=np.array_equal(sorted_uv(au),sorted_uv(bu))
 out.append({'file':Path(p).parent.name,'sourceGLBSha256':ash,'exportGLBSha256':bsh,'sourcePNGBytes':len(ab),'exportPNGBytes':len(bb),'sourcePNGSha256':hashlib.sha256(ab).hexdigest(),'exportPNGSha256':hashlib.sha256(bb).hexdigest(),'dimensions':list(a.size),'rgbChannelsCompared':x.size,'allRGBExact':bool(np.array_equal(x,y)),'maxRGBDifference':int(d.max()),'sourceIndexedUVCount':len(au),'exportIndexedUVCount':len(bu),'uvMultiset1e6Exact':bool(uv_same),'pass':bool(np.array_equal(x,y) and uv_same)})
print(json.dumps(out,indent=2));assert all(x['pass'] for x in out)
