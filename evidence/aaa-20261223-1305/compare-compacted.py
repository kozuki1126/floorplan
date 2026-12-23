"""Audit compacted GLB with exact payload and semantic reference comparison."""
import argparse,json,struct,hashlib
from pathlib import Path
p=argparse.ArgumentParser();p.add_argument('before',type=Path);p.add_argument('after',type=Path);a=p.parse_args()
def read(path):
 b=path.read_bytes();magic,ver,ln=struct.unpack_from('<4sII',b);assert(magic,ver,ln)==(b'glTF',2,len(b))
 n,t=struct.unpack_from('<I4s',b,12);assert t==b'JSON'
 j=json.loads(b[20:20+n]);bn,bt=struct.unpack_from('<I4s',b,20+n);assert bt==b'BIN\0'
 raw=memoryview(b)[28+n:28+n+bn];views=[]
 for v in j['bufferViews']:
  o=v.get('byteOffset',0);sz=v['byteLength'];assert 0<=o<=o+sz<=len(raw) and o%4==0
  views.append({'sha256':hashlib.sha256(raw[o:o+sz]).hexdigest(),'meta':{k:x for k,x in v.items() if k!='byteOffset'}})
 def norm(v):
  if isinstance(v,dict):return {k:(views[x] if k=='bufferView' else x if k=='extras' else norm(x)) for k,x in v.items() if k not in ('bufferViews','buffers')}
  if isinstance(v,list):return [norm(x) for x in v]
  return v
 ranges=sorted((v.get('byteOffset',0),v['byteLength']) for v in j['bufferViews'])
 return {'bytes':len(b),'sha256':hashlib.sha256(b).hexdigest(),'viewCount':len(views),'images':len(j.get('images',[])),'textures':len(j.get('textures',[])),'materials':len(j.get('materials',[])),'meshes':len(j.get('meshes',[])),'accessors':len(j.get('accessors',[])),'overlap':sum(x[0]+x[1]>y[0] for x,y in zip(ranges,ranges[1:]))},norm(j)
before,b=read(a.before);after,c=read(a.after)
report={'before':before,'after':after,'semanticAndReferencedBytesEqual':b==c,'savedBytes':before['bytes']-after['bytes'],'savedFraction':1-after['bytes']/before['bytes']}
print(json.dumps(report,indent=2));assert b==c and after['overlap']==0 and after['bytes']<before['bytes']
