"""Memory-only GLB schema fixture and negative verifier tests; no model artifact."""
import struct,json,copy,math
from geometry import ASSET,SKU,LODS,MATS,geometry
from verify import parse_actual,bnds,cross,sub,dot
def glb_json_bin(j,bin):
 a=json.dumps(j,separators=(',',':')).encode();a+=b' '*((-len(a))%4);bin+=b'\0'*((-len(bin))%4)
 c=struct.pack('<I4s',len(a),b'JSON')+a+struct.pack('<I4s',len(bin),b'BIN\0')+bin
 return struct.pack('<4sII',b'glTF',2,len(c)+12)+c
def synthetic(lod):
 g=geometry(lod);j={'asset':{'version':'2.0'},'scene':0,'scenes':[{'nodes':[5]}],'nodes':[],'meshes':[],'materials':[],'bufferViews':[],'accessors':[],'buffers':[]};buf=bytearray()
 def append(values,typ,component):
  fmt={5126:'f',5123:'H'}[component];n=3 if typ=='VEC3'else 1
  b=b''.join(struct.pack('<'+fmt*n,*v)for v in values);buf.extend(b'\0'*((-len(buf))%4));off=len(buf);buf.extend(b);v=len(j['bufferViews'])
  j['bufferViews'].append({'buffer':0,'byteOffset':off,'byteLength':len(b)})
  a={'bufferView':v,'componentType':component,'count':len(values),'type':typ}
  if typ=='VEC3':
   packed=[struct.unpack_from('<fff',b,i)for i in range(0,len(b),12)];bounds=bnds(packed);a['min']=[x[0]for x in bounds];a['max']=[x[1]for x in bounds]
  j['accessors'].append(a);return len(j['accessors'])-1
 for i,(name,m)in enumerate(g.items()):
  pos=[];normal=[];ix=[]
  for f in m.tris:
   t=[(m.vertices[k][0]*.001,m.vertices[k][2]*.001,-m.vertices[k][1]*.001)for k in f]
   n=cross(sub(t[1],t[0]),sub(t[2],t[0]));z=math.sqrt(dot(n,n));n=tuple(x/z for x in n)
   for p in t:ix.append((len(pos),));pos.append(p);normal.append(n)
  a=append(pos,'VEC3',5126);b=append(normal,'VEC3',5126);c=append(ix,'SCALAR',5123)
  j['meshes'].append({'name':name,'primitives':[{'attributes':{'POSITION':a,'NORMAL':b},'indices':c,'material':i}]})
  color,rough,metal=MATS[name];j['materials'].append({'name':name,'pbrMetallicRoughness':{'baseColorFactor':[*color,1],'roughnessFactor':rough,'metallicFactor':metal}})
  j['nodes'].append({'name':name,'mesh':i,'extras':{'referenceRole':name}})
 j['nodes'].append({'name':ASSET,'children':list(range(5)),'extras':{'assetId':ASSET,'model':SKU,'lod':lod,'pose':'upright-off-detached-cable-static','sourceTiltForwardDeg':60,'sourceTiltBackwardDeg':15,'sourceCableLengthMm':2100,'functionalOptics':False,'physicalSupport':False,'nativeAdmission':False}})
 buf.extend(b'\0'*((-len(buf))%4));j['buffers']=[{'byteLength':len(buf)}];return j,bytes(buf)
def reject(lod,j,b,name,results):
 try:parse_actual(glb_json_bin(j,b),lod)
 except Exception as e:results.append({'case':name,'lod':lod,'rejected':True,'reasonType':type(e).__name__});return
 raise AssertionError('accepted '+name)
results=[]
for lod in LODS:
 j,b=synthetic(lod);r=parse_actual(glb_json_bin(j,b),lod)
 results.append({'case':'synthetic_valid_fixture_not_blender','lod':lod,'accepted':True,'triangles':sum(r['triangles'].values()),'rays':len(r['rays'])})
 for name,mod in [
  ('wrongSku',lambda x:x['nodes'][-1]['extras'].__setitem__('model','wrong')),
  ('wrongRole',lambda x:x['nodes'][0]['extras'].__setitem__('referenceRole','wrong')),
  ('hiddenTransform',lambda x:x['nodes'][0].__setitem__('translation',[0.0001,0,0])),
  ('externalURI',lambda x:x['buffers'][0].__setitem__('uri','outside.bin')),
  ('wrongMaterial',lambda x:x['materials'][1].__setitem__('name','wrong')),
  ('wrongTilt',lambda x:x['nodes'][-1]['extras'].__setitem__('sourceTiltForwardDeg',15)),
  ('wrongCableLength',lambda x:x['nodes'][-1]['extras'].__setitem__('sourceCableLengthMm',0)),
  ('wrongOpticsAdmission',lambda x:x['nodes'][-1]['extras'].__setitem__('functionalOptics',True)),
  ('wrongSupportAdmission',lambda x:x['nodes'][-1]['extras'].__setitem__('physicalSupport',True)),
  ('nativeFlag',lambda x:x['nodes'][-1]['extras'].__setitem__('nativeAdmission',True)),
  ('metadataBoundsTamper',lambda x:x['accessors'][0]['max'].__setitem__(0,1)),
  ('unexpectedExtraPrimitive',lambda x:x['meshes'][0]['primitives'].append(copy.deepcopy(x['meshes'][0]['primitives'][0]))) ]:
  q=copy.deepcopy(j);mod(q);reject(lod,q,b,name,results)
 altered=bytearray(b);struct.pack_into('<f',altered,0,.8);reject(lod,j,bytes(altered),'numericBINTamper',results)
 altered=bytearray(b);off=j['bufferViews'][j['accessors'][1]['bufferView']]['byteOffset'];struct.pack_into('<fff',altered,off,0,0,0);reject(lod,j,bytes(altered),'normalTamper',results)
 altered=bytearray(b);off=j['bufferViews'][j['accessors'][2]['bufferView']]['byteOffset'];struct.pack_into('<H',altered,off,65535);reject(lod,j,bytes(altered),'outOfRangeIndex',results)
print(json.dumps({'status':'PASS_SYNTHETIC_VERIFIER_TESTS_ONLY','checks':len(results),'rows':results,'actualBlender':False},indent=2))
