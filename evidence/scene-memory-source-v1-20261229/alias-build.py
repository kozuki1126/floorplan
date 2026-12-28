#!/usr/bin/env python3
"""Private GLB alias-normalization only, no source/geometry/pixel/render admission.
No decoding or re-encoding PNG. Keeps original BIN bytes and texture sampler/material semantics."""
import sys,json,struct,hashlib,collections,copy
from pathlib import Path as P
H=lambda b:hashlib.sha256(b).hexdigest()
EXPECTED={'FOS6':('e0e6c771c985589e845892a1890be1322af66cb3f22c5751eedb506c5800232d',345,351,99710),'MUGI':('8d6ad1d2b52ec053a34c5eaedf9a1449e653539560ec17e8328da1bd8075f69a',365,367,100902)}
kind,source,out=sys.argv[1:];source=P(source);out=P(out);assert not out.exists()and source.is_file()and not source.is_symlink()and source.resolve()==source
b=source.read_bytes();expected,numImages,numTextures,ntri=EXPECTED[kind];assert H(b)==expected
magic,ver,size=struct.unpack_from('<III',b);assert magic==0x46546c67 and ver==2 and size==len(b)
jn,jt=struct.unpack_from('<II',b,12);assert jt==0x4e4f534a and jn%4==0
j=json.loads(b[20:20+jn]);binaryHeader=20+jn;bn,bt=struct.unpack_from('<II',b,binaryHeader);assert bt==0x004e4942 and binaryHeader+8+bn==len(b)
raw=b[binaryHeader+8:];assert len(j['images'])==numImages and len(j['textures'])==numTextures and len(j['buffers'])==1 and j['buffers'][0]['byteLength']<=len(raw)
uses=collections.defaultdict(set)
allowed={'material/pbrMetallicRoughness/baseColorTexture','material/pbrMetallicRoughness/metallicRoughnessTexture','material/normalTexture'}
def walk(x,path):
 if isinstance(x,dict):
  if 'index'in x:
   i=x['index'];assert path in allowed and isinstance(i,int) and 0<=i<numTextures,(path,i)
   uses[i].add(path)
  for k,v in x.items():walk(v,path+'/'+k)
 elif isinstance(x,list):
  for v in x:walk(v,path+'[]')
for m in j['materials']:walk(m,'material')
assert set(uses)==set(range(numTextures))
roles=collections.defaultdict(set)
for i,t in enumerate(j['textures']):
 assert set(t)in({'sampler','source'},{'name','sampler','source'})and 0<=t['source']<numImages
 assert 0<=t['sampler']<len(j['samplers']);roles[t['source']].update(uses[i])
assert set(roles)==set(range(numImages))
groups={};oldToNew=[];ims=[];rows=[]
for i,im in enumerate(j['images']):
 assert set(im)=={'mimeType','bufferView'}and im['mimeType']=='image/png'
 vi=im['bufferView'];view=j['bufferViews'][vi];assert view.get('buffer')==0
 st=view.get('byteOffset',0);end=st+view['byteLength'];assert 0<=st<end<=len(raw)
 png=raw[st:end];assert png[:8]==b'\x89PNG\r\n\x1a\n'and png[12:16]==b'IHDR';w,h=struct.unpack_from('>II',png,16)
 key=(vi,H(png),tuple(sorted(roles[i])),im['mimeType'])
 if key not in groups:
  groups[key]=len(ims);ims.append(copy.deepcopy(im))
 oldToNew.append(groups[key]);rows.append({'sourceImage':i,'canonicalImage':groups[key],'sourceView':vi,'encodedSha256':H(png),'encodedBytes':len(png),'size':[w,h],'exactRolePaths':list(key[2])})
assert len(ims)==16 and len(oldToNew)==numImages
# Only replace image index aliases; preserve every source texture index, sampler/name, original binary and all other JSON.
d=copy.deepcopy(j);d['images']=ims
for t in d['textures']:t['source']=oldToNew[t['source']]
txt=json.dumps(d,ensure_ascii=False,separators=(',',':'),allow_nan=False).encode();txt+=b' '*(-len(txt)%4)
payload=struct.pack('<III',magic,ver,28+len(txt)+len(raw))+struct.pack('<II',len(txt),jt)+txt+struct.pack('<II',bn,bt)+raw
assert H(source.read_bytes())==expected
out.mkdir(parents=True,exist_ok=False)
f=out/'private-import-only-image-alias.glb';f.write_bytes(payload)
(out/'alias-build.json').write_text(json.dumps({'terminal':'PRIVATE_IMAGE_ALIAS_DERIVATIVE_BUILT_INDEPENDENT_AUDIT_REQUIRED','kind':kind,'rawSourceSha256':expected,'derivativeSha256':H(payload),'originalBinSha256':H(raw),'originalEncodedImages':numImages,'canonicalImages':len(ims),'textureCountUnchanged':numTextures,'physicalTrianglesExpected':ntri,'mapping':rows,'noImagePixelReencode':True,'noSourceMutation':True,'rendererAdmission':False},indent=2)+'\n')
print('PRIVATE_IMAGE_ALIAS_DERIVATIVE_BUILT_INDEPENDENT_AUDIT_REQUIRED')
