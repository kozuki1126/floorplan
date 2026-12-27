#!/usr/bin/env python3
"""Independent exact logical-image ordering diagnosis; strict raw HOLD is retained."""
import pathlib,zipfile,struct,hashlib,json,collections
d=pathlib.Path('/tmp/W5b-PASSIVE-v3-320-B-mobile-stay-three-v8/B')
direct=(d/'direct-include-registered.glb').read_bytes();zipraw=(d/'package-include-registered.zip').read_bytes();z=zipfile.ZipFile(d/'package-include-registered.zip');pack=z.read('scene.cg.glb')
H=lambda x:hashlib.sha256(x).hexdigest()
def parse(x):
 n=struct.unpack_from('<I',x,12)[0];return json.loads(x[20:20+n]),x[28+n:],H(x[20:20+n]),H(x[28+n:])
A,aa,aj,ab=parse(direct);B,bb,bj,bbh=parse(pack)
diff=[]
def cmp(x,y,p=''):
 if type(x)!=type(y):diff.append([p,x,y]);return
 if isinstance(x,dict):
  for k in sorted(x.keys()|y.keys()):
   if k not in x or k not in y:diff.append([p+'/'+k,x.get(k),y.get(k)])
   else:cmp(x[k],y[k],p+'/'+k)
 elif isinstance(x,list):
  if len(x)!=len(y):diff.append([p+'/len',len(x),len(y)])
  for i,(u,v)in enumerate(zip(x,y)):cmp(u,v,p+'/'+str(i))
 elif x!=y:diff.append([p,x,y])
cmp(A,B)
def view(j,b,i):
 v=j['bufferViews'][i];s=v.get('byteOffset',0);return b[s:s+v['byteLength']]
imageA=[H(view(A,aa,x['bufferView']))for x in A['images']];imageB=[H(view(B,bb,x['bufferView']))for x in B['images']]
accessA=[H(view(A,aa,x['bufferView']))for x in A['accessors']];accessB=[H(view(B,bb,x['bufferView']))for x in B['accessors']]
changed=[i for i,(x,y)in enumerate(zip(A['bufferViews'],B['bufferViews']))if view(A,aa,i)!=view(B,bb,i)]
changedDetails=[{'index':i,'directView':A['bufferViews'][i],'packageView':B['bufferViews'][i],'directImages':[j for j,x in enumerate(A['images'])if x['bufferView']==i],'packageImages':[j for j,x in enumerate(B['images'])if x['bufferView']==i],'accessorsA':[j for j,x in enumerate(A['accessors'])if x['bufferView']==i],'accessorsB':[j for j,x in enumerate(B['accessors'])if x['bufferView']==i]}for i in changed]
logicalImages=[{'index':i,'direct':A['images'][i],'package':B['images'][i],'samePayloadSHA':imageA[i]}for i in range(len(imageA))if A['images'][i]!=B['images'][i]]
binDeltas=[i for i,(x,y)in enumerate(zip(aa,bb))if x!=y]
manifest=json.loads(z.read('manifest.json'))
assert H(direct)!=H(pack)and len(direct)==len(pack)==10983440
assert changed==[3906,3907,3908,3909]and len(diff)==13 and all(x[0].split('/')[1]in ('bufferViews','images')for x in diff)
assert imageA==imageB and accessA==accessB and A['accessors']==B['accessors']
assert all(not x['accessorsA'] and not x['accessorsB']for x in changedDetails)
assert all(A[k]==B[k]for k in ('nodes','meshes','materials','textures','samplers','scenes','buffers'))
assert manifest['files']['scene']['sha256']==H(pack)and manifest['files']['scene']['jsonChunkSha256']==bj and manifest['files']['scene']['binChunkSha256']==bbh
assert z.testzip()is None and z.read('walkthrough.floorplan-walkthrough.json')==(d/'accepted-edited.sidecar.json').read_bytes()
assert all(i.date_time==(1980,1,1,0,0,0)for i in z.infolist())
res={'scope':'Strict raw W5 mobile320 HOLD remains, independent content-identity diagnosis only; no semantic comparator substitution','direct':{'sha':H(direct),'bytes':len(direct),'jsonSHA':aj,'binSHA':ab},'packaged':{'sha':H(pack),'bytes':len(pack),'jsonSHA':bj,'binSHA':bbh,'zipSHA':H(zipraw)},'jsonDiff':diff,'binDeltaBytes':len(binDeltas),'binDeltaRange':[binDeltas[0],binDeltas[-1]],'changedImageOnlyViews':changedDetails,'logicalImageChanges':logicalImages,'allLogicalImages':[len(imageA),H(json.dumps(imageA,separators=(',',':')).encode())],'allAccessorViewPayloads':[len(accessA),H(json.dumps(accessA,separators=(',',':')).encode())],'otherExact':{k:len(A[k])for k in ('nodes','meshes','materials','textures','samplers','scenes','buffers')},'zipCRCDateSidecarManifestHashesExact':True,'sourceMechanism':'Three r185 GLTFExporter processImage async canvas blob + FileReader processBufferViewImage appends buffer views on completion; consistent with order permutation, no actual timing trace causal proof'}
print(json.dumps(res,indent=2,ensure_ascii=False))
