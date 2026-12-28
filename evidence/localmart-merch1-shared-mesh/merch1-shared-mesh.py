"""Pure optional standalone CG presentation reference GLB: eight nodes, one exact neutral can mesh.
No native/ordinary export, GPU extension, product stock or performance claim.
"""
import argparse,base64,copy,hashlib,json,pathlib,struct
P=pathlib.Path
SRC='cc1ea9141213673228d0636e0e58c61ab5529e474e48eee49d149b40b98d7009'
MAN='e16998322b214f3a14c8e63551b14c91407275703af260ebc1ed980a503ca4d3'
SCOPE='Standalone CG presentation reference only; no design/native placement/registry, product SKU, content, stock, quantity, price, support/cooling/operation, GPU instancing extension, or performance admission.'
def H(b):return hashlib.sha256(b).hexdigest()
def read(p,h):b=p.read_bytes();assert H(b)==h,(str(p),H(b),h);return b
def parse(b):
 assert struct.unpack_from('<4sII',b)==(b'glTF',2,len(b));i=12;cs={}
 while i<len(b):
  n,k=struct.unpack_from('<I4s',b,i);i+=8;assert k not in cs and n%4==0 and i+n<=len(b);cs[k]=b[i:i+n];i+=n
 assert i==len(b) and set(cs)=={b'JSON',b'BIN\0'}
 return json.loads(cs[b'JSON']),cs[b'BIN\0']
def emit(j,b):
 x=json.dumps(j,separators=(',',':'),ensure_ascii=False).encode();x+=b' '*(-len(x)%4);assert len(b)%4==0
 return struct.pack('<4sII',b'glTF',2,28+len(x)+len(b))+struct.pack('<I4s',len(x),b'JSON')+x+struct.pack('<I4s',len(b),b'BIN\0')+b
def generate(raw,manifest):
 old,bin0=parse(raw);m=json.loads(manifest);assert m['terminal']=='PASS_LOCALMART_MERCH1_CG_ONLY_ACTOR_MANIFEST_NO_RENDER'and m['canNearSHA256']==SRC and m['actorCount']==8 and m['meshReuseCount']==1 and m['actualSourceShelfRayCount']==40 and m['sourceSupportStatus']=='excluded-reference-only'
 assert len(old['nodes'])==len(old['scenes'])==len(old['meshes'])==len(old['materials'])==1 and old['scenes'][0]['nodes']==[0] and old['nodes'][0]['mesh']==0
 assert len(old['accessors'])==3 and old['meshes'][0]['primitives']==[dict(attributes=dict(POSITION=0,NORMAL=1),indices=2,material=0)]
 assert old['accessors'][2]['count']==2580 and old['buffers']==[dict(byteLength=len(bin0))]
 for k in ('extensions','extensionsUsed','extensionsRequired','animations','images','textures','skins','cameras'):assert k not in old
 j=copy.deepcopy(old)
 j['asset']['generator']='floorplan standalone CG reference actor assembler v1';j['asset']['extras']=dict(scope=SCOPE,sourceMeshGenerator=old['asset']['generator'],sourceNearSha256=SRC,actorManifestSha256=MAN)
 j['scenes']=[dict(name='CG ONLY LOCAL MART MERCH1 reference actors',nodes=list(range(8)),extras=dict(scope=SCOPE))];j['nodes']=[]
 for i,z in enumerate(m['actors']):
  assert z['actorId']=='CG-neutral-can-'+str(i+1) and z['sourceNearSHA256']==SRC and z['cgOnly'] is True and z['notActualProduct'] is True and z['scale']==[1,1,1]and z['rotationDegrees']==0 and z['nativeFixtureId']is None and z['inventory']is None and z['quantity']is None and z['price']is None and not z['supportVerified'] and not z['coolingVerified']
  tr=z['rawGltfTranslationMeters'];assert tr==[(85+80*i)/1000,.92,-4.2]
  q=copy.deepcopy(old['nodes'][0]);q['name']=z['actorId'];q['translation']=tr;q['extras']['cgReferenceActorId']=z['actorId'];q['extras']['cgOnly']=True;q['extras']['sourceNearSha256']=SRC
  j['nodes'].append(q)
 out=emit(j,bin0);new,bin1=parse(out)
 assert bin0==bin1 and new==j
 for k in ('materials','meshes','accessors','bufferViews','buffers','scene'):assert new[k]==old[k]
 assert set(new)==set(old) and [n['mesh']for n in new['nodes']]==[0]*8 and len({q['name']for q in new['nodes']})==len({tuple(q['translation'])for q in new['nodes']})==8
 assert all('extensions'not in q and 'scale'not in q and 'rotation'not in q and 'matrix'not in q and 'children'not in q and 'selectableId'not in q['extras'] and 'sku'not in q['extras'] for q in new['nodes'])
 assert set(new['asset']['extras'])=={'scope','sourceMeshGenerator','sourceNearSha256','actorManifestSha256'}
 receipt=dict(terminal='PASS_PURE_STANDALONE_CG_REFERENCE_GLB_SHARED_MESH_ONLY_NOT_NATIVE_OR_RENDERED',sourceCanSHA256=SRC,sourceActorManifestSHA256=MAN,sourceRawBytes=len(raw),candidateRawBytes=len(out),candidateSHA256=H(out),exactRawBINBytes=len(bin0),rawBINSHA256=H(bin0),meshCount=1,primitiveCount=1,materialCount=1,accessorCount=len(old['accessors']),bufferViewCount=len(old['bufferViews']),actorNodes=8,nodeNames=[q['name']for q in new['nodes']],translationsGltfMeters=[q['translation']for q in new['nodes']],sourceMeshAccessorMaterialBufferExact=True,triangleCountOneMesh=old['accessors'][2]['count']//3,geometricInstanceTriangleEquivalent=8*old['accessors'][2]['count']//3,noGpuInstancingExtension=True,rendered=False,scope=SCOPE)
 return out,receipt
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('--can',type=P,required=True);p.add_argument('--manifest',type=P,required=True);p.add_argument('--format',choices=('proof','base64'),default='proof');a=p.parse_args()
 out,r=generate(read(a.can,SRC),read(a.manifest,MAN))
 print(json.dumps(r,ensure_ascii=False,indent=2)if a.format=='proof' else base64.b64encode(out).decode())
