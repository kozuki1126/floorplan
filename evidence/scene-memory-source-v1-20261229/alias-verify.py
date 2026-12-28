#!/usr/bin/env python3
"""Independent private image alias GLB audit: exact BIN, graph, sampler roles and texture source resolution."""
import sys,struct,json,hashlib,collections,copy
from pathlib import Path as P
H=lambda b:hashlib.sha256(b).hexdigest()
kind,source,directory=sys.argv[1:];source=P(source);d=P(directory);dest=d/'alias-independent.json';assert not dest.exists()
expected={'FOS6':('e0e6c771c985589e845892a1890be1322af66cb3f22c5751eedb506c5800232d',345,351,99710,48,92553216,6307840),'MUGI':('8d6ad1d2b52ec053a34c5eaedf9a1449e653539560ec17e8328da1bd8075f69a',365,367,100902,72,98041856,6553600)}
rawSha,n0,nt,tcount,lcount,logicalRGBA,semanticRGBA=expected[kind]
def read(p):
 b=p.read_bytes();magic,ver,length=struct.unpack_from('<III',b);assert(magic,ver,length)==(0x46546c67,2,len(b))
 jn,jt=struct.unpack_from('<II',b,12);assert jt==0x4e4f534a
 obj=json.loads(b[20:20+jn]);bn,bt=struct.unpack_from('<II',b,20+jn);assert bt==0x004e4942 and 28+jn+bn==len(b)
 return b,obj,b[28+jn:]
a,ja,ba=read(source);b,jb,bb=read(d/'private-import-only-image-alias.glb')
assert H(a)==rawSha and ba==bb
assert len(ja['images'])==n0 and len(jb['images'])==16 and len(ja['textures'])==len(jb['textures'])==nt
def usage(j):
 roles=collections.defaultdict(set);tex=collections.defaultdict(set)
 # This independently enumerates the complete observed source material texture paths; extension texture or unknown index fails closed.
 def walk(o,path):
  if isinstance(o,dict):
   for k,v in o.items():
    if k=='index':
     assert isinstance(v,int) and path in('m.pbrMetallicRoughness.baseColorTexture','m.pbrMetallicRoughness.metallicRoughnessTexture','m.normalTexture')and 0<=v<len(j['textures'])
     tex[v].add(path)
    else:walk(v,path+'.'+k)
  elif isinstance(o,list):
   for v in o:walk(v,path+'[]')
 for m in j['materials']:walk(m,'m')
 assert set(tex)==set(range(len(j['textures'])))
 for i,t in enumerate(j['textures']):
  assert 0<=t['source']<len(j['images'])and 0<=t['sampler']<len(j['samplers']);roles[t['source']].update(tex[i])
 assert set(roles)==set(range(len(j['images'])))
 return roles,tex
ra,ta=usage(ja);rb,tb=usage(jb);assert ta==tb
def png(j,bin,i):
 im=j['images'][i];assert set(im)=={'bufferView','mimeType'}and im['mimeType']=='image/png';v=j['bufferViews'][im['bufferView']];assert v.get('buffer')==0
 start=v.get('byteOffset',0);stop=start+v['byteLength'];assert 0<=start<stop<=len(bin)
 p=bin[start:stop];assert p[:8]==b'\x89PNG\r\n\x1a\n'and p[12:16]==b'IHDR';w,h=struct.unpack_from('>II',p,16);return p,(w,h)
mapping={};sourceGroups=collections.defaultdict(list);row=[]
for i,(x,y)in enumerate(zip(ja['textures'],jb['textures'])):
 assert {k:v for k,v in x.items()if k!='source'}=={k:v for k,v in y.items()if k!='source'}
 ai,bi=x['source'],y['source'];assert ja['images'][ai]==jb['images'][bi]and ra[ai]==rb[bi]
 pa,sa=png(ja,ba,ai);pb,sb=png(jb,bb,bi);assert pa==pb and sa==sb
 assert ai not in mapping or mapping[ai]==bi;mapping[ai]=bi
 row.append({'textureIndex':i,'oldImage':ai,'newImage':bi,'sourceView':ja['images'][ai]['bufferView'],'rolePaths':sorted(ta[i]),'encodedSha256':H(pa),'size':list(sa)})
assert len(mapping)==n0 and set(mapping.values())==set(range(16))
for ai,bi in mapping.items():sourceGroups[bi].append(ai)
for bi,aa in sourceGroups.items():
 assert len({ja['images'][i]['bufferView']for i in aa})==1 and len({tuple(sorted(ra[i]))for i in aa})==1
# Undo only declared image-list aliasing and texture.source remap; every other JSON object/array field structurally identical.
recon=copy.deepcopy(jb);recon['images']=copy.deepcopy(ja['images'])
for i,t in enumerate(recon['textures']):t['source']=ja['textures'][i]['source']
assert recon==ja
def counts(j):
 c=collections.Counter()
 for node in j['nodes']:
  if 'mesh'not in node:continue
  for p in j['meshes'][node['mesh']]['primitives']:
   m=p.get('mode',4);assert m in (1,4)
   i=p['indices']if 'indices'in p else p['attributes']['POSITION'];v=j['accessors'][i]['count'];assert v%(3 if m==4 else 2)==0;c[m]+=v//(3 if m==4 else 2)
 return c[4],c[1]
assert counts(ja)==counts(jb)==(tcount,lcount)
sumA=sum(w*h*4 for _,(w,h) in (png(ja,ba,i)for i in range(n0)))
sumB=sum(w*h*4 for _,(w,h) in (png(jb,bb,i)for i in range(16)))
assert (sumA,sumB)==(logicalRGBA,semanticRGBA)
assert H(source.read_bytes())==rawSha
report={'terminal':'PRIVATE_IMAGE_ALIAS_EXACT_IMPORT_DERIVATIVE_PASS_ONLY','kind':kind,'rawSourceSha256':rawSha,'derivativeSha256':H(b),'originalBinSha256':H(ba),'binaryChunkByteExact':True,'fullOtherJsonStructuralExact':True,'allTextureIndicesSamplerTransformAndSourcePngBytesExact':True,'allSourceRoleSetsExact':True,'geometryRestoredCount':0,'physicalTriangles':tcount,'rawLineSegments':lcount,'logicalOriginalImageCount':n0,'canonicalImageCount':16,'textureCountUnchanged':nt,'nominalLogicalRGBABytes':sumA,'nominalCanonicalRGBABytes':sumB,'actualRSSNotMeasured':True,'mapping':row,'sourceRawUnchanged':True,'noGeometryMaterialCameraOrImageEncodingChange':True,'rendererAdmission':False,'memoryAdmission':False}
dest.write_text(json.dumps(report,indent=2)+'\n');print(report['terminal'])
