"""Exact private MUGI A/B raw byte-backed subtree proof; no renderer/installation admission."""
import pathlib,hashlib,json,copy,sys,importlib.util,collections,functools,numpy as np
P=pathlib.Path
H=lambda p:hashlib.sha256(P(p).read_bytes()).hexdigest()
D=lambda o:hashlib.sha256(json.dumps(o,ensure_ascii=False,sort_keys=True,separators=(',',':')).encode()).hexdigest()
V=P('/workspace/scratch/ccdb7c42ce26/floorplan-recovered-repo/evidence/MUGI-xfx-public-prereg/rawB/verify.py')
assert H(V)=='f572729295545a0960d2bbe54b28a0f58dff3e8d96c711e815680b6199e01bc3'
spec=importlib.util.spec_from_file_location('v',V);v=importlib.util.module_from_spec(spec);spec.loader.exec_module(v)
A=P('/tmp/offline-cg-result-mugi-current1255-bl039-v1/worker/offline-diagnostic.glb')
B=P('/tmp/offline-cg-result-mugi-current1255-bl039-cg-link-v1/worker/offline-diagnostic.glb')
N=P('/tmp/mugi-bl039-link-v1.floorplan.json')
SRC=P('/tmp/offline-cg-source-package-mugi-industry-1255/src/assets/builtin/yamato-uds211w10-min168-v0.1.2-near.glb')
HOST='fixture-fictional-bakery-mugi-20261227-prep-large'
SCALE='fixture-fictional-bakery-mugi-BL039-scale-authored-reference-v1'
OUT=P('/tmp/mugi-bl039-cg-link-independent-v1.json');assert not OUT.exists()
result={'terminal':'HOLD_MUGI_BL039_CG_LINK','renderAdmission':False,'installationAdmission':False,'scope':'same native B, exact whole raw subtree except four declared metadata fields on UDS owner; no load, hygiene, ordinary, renderer or video admission'}
def canon(j,raw):
 @functools.lru_cache(None)
 def view(i):
  d=dict(j['bufferViews'][i]);assert d.pop('buffer',0)==0
  off=d.pop('byteOffset',0);length=d['byteLength'];assert 0<=off<=off+length<=len(raw)
  d['payloadSha']=hashlib.sha256(raw[off:off+length]).hexdigest();return d
 @functools.lru_cache(None)
 def ac(i):
  d=dict(j['accessors'][i]);assert 'sparse' not in d;d['bufferView']=view(d['bufferView']);return d
 @functools.lru_cache(None)
 def im(i):
  d=dict(j['images'][i]);assert 'uri' not in d;d['bufferView']=view(d['bufferView']);return d
 @functools.lru_cache(None)
 def tex(i):
  d=dict(j['textures'][i]);assert not d.get('extensions');d['source']=im(d['source'])
  if 'sampler'in d:d['sampler']=j['samplers'][d['sampler']]
  return d
 def fixmat(o):
  if isinstance(o,list):return [fixmat(x)for x in o]
  if isinstance(o,dict):
   return {k:({**fixmat(x),'index':tex(x['index'])}if k.endswith('Texture')and isinstance(x,dict)and 'index'in x else fixmat(x))for k,x in o.items()}
  return o
 @functools.lru_cache(None)
 def mat(i):return fixmat(j['materials'][i])
 @functools.lru_cache(None)
 def mesh(i):
  d=copy.deepcopy(j['meshes'][i])
  for p in d['primitives']:
   assert not p.get('targets') and not p.get('extensions')
   p['attributes']={k:ac(x) for k,x in p['attributes'].items()}
   if 'indices'in p:p['indices']=ac(p['indices'])
   if 'material'in p:p['material']=mat(p['material'])
  return d
 @functools.lru_cache(None)
 def node(i):
  d=copy.deepcopy(j['nodes'][i]);assert not d.get('skin') and not d.get('camera')
  d['children']=[node(x)for x in d.get('children',[])]
  if 'mesh'in d:d['mesh']=mesh(d['mesh'])
  return d
 return node
def owner(n):return n.get('extras',{}).get('selectableId') if n.get('extras',{}).get('importedAssetTransformAuditVersion')=='imported-fixture-transform-v1' else None
def top_hit(t,x,z):
 # projected XZ barycentric, vertical ray descending, choose highest hit.
 a=t[:,0];u=t[:,1]-a;w=t[:,2]-a;den=u[:,0]*w[:,2]-u[:,2]*w[:,0];valid=np.abs(den)>1e-12
 i=np.where(valid)[0];a,u,w,den=a[i],u[i],w[i],den[i]
 p=((x-a[:,0])*w[:,2]-(z-a[:,2])*w[:,0])/den
 q=(u[:,0]*(z-a[:,2])-u[:,2]*(x-a[:,0]))/den
 ok=(p>=-1e-9)&(q>=-1e-9)&(p+q<=1+1e-9)
 ys=a[:,1]+p*u[:,1]+q*w[:,1];assert np.any(ok)
 return float(ys[ok].max())
try:
 assert H(A)=='eafc530c986e460435454ac937c46a74f4b2ae6216576aa8263fa66276163305'
 geo=P('/tmp/mugi-bl039-independent-geometry-v2.json');assert H(geo)=='879eecb745611ba6410cd5ab9768caa22c236e296bc5fb40fc0b64d80f638ec9'
 g=json.loads(geo.read_text());assert g['terminal']=='MUGI_BL039_INDEPENDENT_SOURCE_GEOMETRY_ONLY_NO_RAW_HOST_ID' and g['sourceGLBB']==H(A)
 r=json.loads((B.parent.parent/'supervisor.json').read_text());assert r['terminal']=='MUGI_RAW_DISCOVERY_ONLY_NOT_ADMITTED' and r['outputSha']==H(B) and r['nativeSha']==H(N) and not r['rendererAdmission'] and r['sourceInventory']['sha256']=='b7e161f9421bdbd0057afbfd68c06fe47cfd8ba9431e1b225c67d4d25105a4a9'
 assert H(N)=='fbc1456089b1e93a2f6d0e686b2786abb4cb2ca394bd461a0540d9433307845b'
 assert r['workerReceiptSha']==H(B.parent/'receipt.json')
 a,ab=v.read(A);b,bb=v.read(B);na,nb=canon(a,ab),canon(b,bb)
 for j in (a,b):
  walk=list(v.walk(j,v.scene_roots(j)));assert len(walk)==len(j['nodes'])==len({i for i,*_ in walk})
 ar=v.scene_roots(a);br=v.scene_roots(b);assert len(ar)==len(br)==1
 aa=na(ar[0]);bx=nb(br[0]);ac=aa['children'];bc=bx['children']
 am={owner(x):x for x in ac if owner(x)};bm={owner(x):x for x in bc if owner(x)}
 assert len(am)==len(bm)==30 and set(am)==set(bm) and SCALE in am and HOST in am
 expect={'importedAssetSurfaceSupportId':HOST,'importedAssetSurfaceSupportVerified':True,'importedAssetSurfaceSupportScope':'authored-geometric-link-only','importedAssetSupportLoadStatus':'unverified'}
 ea=am[SCALE]['extras'];eb=bm[SCALE]['extras']
 assert all(k not in ea for k in expect) and all(eb.get(k)==val for k,val in expect.items())
 result['targetBeforeSHA']=D(am[SCALE]);result['targetAfterSHA']=D(bm[SCALE]);result['addedMetadata']={k:eb.pop(k)for k in expect}
 assert aa==bx,'whole raw subtree difference beyond exactly four authorized fields'
 # Raw-root descendants canonicalize pointer indices into resource payload hashes, never remove unknown metadata.
 result.update(terminal='MUGI_BL039_CG_LINK_METADATA_ONLY_PASS',oldNonTargetFixtureCount=29,wholeSubtreeExactAfterTargetMetadataRemoval=True,sourceA=H(A),sourceB=H(B),geometryCarryForwardReceipt=H(geo))
except Exception as ex:result['error']=str(ex)
finally:OUT.write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n')
print(result['terminal'],result.get('error',''));sys.exit(0 if result['terminal']=='MUGI_BL039_CG_LINK_METADATA_ONLY_PASS' else 2)
