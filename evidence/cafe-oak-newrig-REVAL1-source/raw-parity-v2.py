"""Raw GLB floor source equivalence, no renderer or inferred material."""
import json,struct,hashlib,pathlib
P=pathlib.Path;H=lambda b:hashlib.sha256(b).hexdigest()
old=P('/tmp/offline-skia-cafe-p0-v4-serial/offline-diagnostic.glb');new=P('/tmp/offline-cg-result-xfx3-off-passive-v1/worker/offline-diagnostic.glb')
def load(p,h):
 assert H(p.read_bytes())==h
 with p.open('rb')as f:
  assert f.read(4)==b'glTF';f.read(8);n,t=struct.unpack('<II',f.read(8));assert t==0x4e4f534a;j=json.loads(f.read(n));n,t=struct.unpack('<II',f.read(8));assert t==0x004e4942;b=f.read(n)
 return j,b
A,a=load(old,'e77fedb4f4006d9e1fbc4d0bef5c45f73d8b9591c65eb5cfd9bb57f6ebc2aa9d');B,b=load(new,'88ba7c09f2f5820cac7f1ffb84ff758eb904099a9132c6bcd7a6124c9d8defc0')
def floor(j,bin):
 ids=[i for i,x in enumerate(j['nodes'])if x.get('name')=='Shell_Floor'];assert len(ids)==1;i=ids[0];n=j['nodes'][i];m=j['meshes'][n['mesh']];assert len(m['primitives'])==1;p=m['primitives'][0];mat=j['materials'][p['material']];assert sum(z['material']==p['material']for q in j['meshes']for z in q['primitives']if 'material'in z)==1
 def view(v):
  x=j['bufferViews'][v];o=x.get('byteOffset',0);return {'record':x,'sha256':H(bin[o:o+x['byteLength']])}
 def acc(q):
  x=j['accessors'][q];return {'record':x,'buffer':view(x['bufferView'])}
 def tex(info):
  x=j['textures'][info['index']];im=j['images'][x['source']];return {'record':x,'sampler':j['samplers'][x['sampler']]if 'sampler'in x else None,'image':im,'buffer':view(im['bufferView'])}
 # Parent graph exact (direct parent root and transforms).
 chain=[];ii=i
 while True:
  par=[k for k,z in enumerate(j['nodes'])if ii in z.get('children',[])];assert len(par)<=1
  if not par:break
  ii=par[0];q=j['nodes'][ii];chain.append({k:v for k,v in q.items()if k!='children'})
 return {'nodeIndex':i,'node':n,'parentChain':chain,'mesh':m,'mat':mat,'attributes':{k:acc(v)for k,v in p['attributes'].items()},'indices':acc(p['indices']),'textures':{k:tex(v)for k,v in [('albedo',mat['pbrMetallicRoughness']['baseColorTexture']),('MR',mat['pbrMetallicRoughness']['metallicRoughnessTexture']),('normal',mat['normalTexture'])]}}
x,y=floor(A,a),floor(B,b)
# Static V1 full-record equality HOLD retained separately. v2 distinguishes resolved source bytes/transform from expected unrelated metadata/index relocation.
g={k:x[k]==y[k]for k in ('nodeIndex','node','mesh','mat','attributes','indices')}
assert len(x['parentChain'])==len(y['parentChain'])==2 and x['parentChain'][0]==y['parentChain'][0]
p0,p1=x['parentChain'][1],y['parentChain'][1]
assert {k:v for k,v in p0.items()if k!='extras'}=={k:v for k,v in p1.items()if k!='extras'}
e0,e1=p0['extras'],p1['extras'];assert e0['importedFixtureCount']==31 and e1['importedFixtureCount']==34
assert e1['cgExport']=={**e0['cgExport'],'registeredCeilingIds':['ceiling-fictional-cafe-P0-service-reference-v1'],'includedCeilingIds':['ceiling-fictional-cafe-P0-service-reference-v1'],'passiveCeiling':{'policy':'passive-registered-white','changedCeilingIds':['ceiling-fictional-cafe-P0-service-reference-v1'],'untouchedCeilingIds':[]}}
assert all(e0[k]==e1[k]for k in e0 if k not in ('importedFixtureCount','cgExport')) and set(e0)==set(e1)
g['exactWorldTransformExpectedUnrelatedRootExtras']=True
relocation={}
for k in x['textures']:
 a,b=x['textures'][k],y['textures'][k];assert a['record']==b['record'] and a['sampler']==b['sampler'] and a['image']['mimeType']==b['image']['mimeType']=='image/png' and a['buffer']['sha256']==b['buffer']['sha256']
 assert {k:v for k,v in a['buffer']['record'].items()if k!='byteOffset'}=={k:v for k,v in b['buffer']['record'].items()if k!='byteOffset'}
 relocation[k]={'oldImageView':a['image']['bufferView'],'newImageView':b['image']['bufferView'],'oldByteOffset':a['buffer']['record']['byteOffset'],'newByteOffset':b['buffer']['record']['byteOffset'],'resolvedBytesSHA':a['buffer']['sha256']}
g['exactResolvedTextureBytesAndSampler']=True;assert all(g.values())
n0=P('/tmp/cafe-P0-service-redesign-source.floorplan.json');n1=P('/tmp/cafe-p0-ceil1-xfx3-native-source/cafe-P0-CEIL1-XFX3-off-reference.floorplan.json')
assert H(n0.read_bytes())=='6d79768dc06785927d97f591312f07176808b032731319db66b648f87de9b244';assert H(n1.read_bytes())=='c6a7a620c9a3081c91dd5becc7720b82d54da035b1cfee9a50133730572029e8'
print(json.dumps({'terminal':'PASS_REVAL1_RAW_FLOOR_EXACT_SOURCE_ONLY','gates':g,'oldGLB':H(old.read_bytes()),'newGLB':H(new.read_bytes()),'oldNative':H(n0.read_bytes()),'newNative':H(n1.read_bytes()),'floor':y,'textureRelocations':relocation,'priorV1HOLD':'full parent extras and embedded absolute buffer index/offset equality false; prior log retained','scope':'raw sole same floor owner, parent chain, material and all buffer views exact; native import graph and current camera first hits require separate actual nonrender proof'},indent=2))
