"""Independent raw Near GLB geometry/source/semantic audit of two real public exports.
No app/Three/Blender imports. Run offline only in root-approved CPU slot.
"""
import argparse,hashlib,json,struct,math,traceback,io,base64,collections
from pathlib import Path
from functools import lru_cache
import numpy as np
from PIL import Image
p=argparse.ArgumentParser();p.add_argument('--a-dir',type=Path,required=True);p.add_argument('--b-dir',type=Path,required=True);p.add_argument('--source-root',type=Path,required=True);p.add_argument('--sample',required=True,choices=['cafe-opaque5','convenience-open-chilled5']);p.add_argument('--expected-build',required=True);p.add_argument('--pins',type=Path,required=True);p.add_argument('--qa-doc',type=Path,required=True);p.add_argument('--qa-doc-sha',required=True);p.add_argument('--output',type=Path,required=True);a=p.parse_args();assert not a.output.exists()
source=a.source_root.resolve();N=5
sha=lambda f:hashlib.sha256(f.read_bytes()).hexdigest()
assert sha(a.pins)=='fe817b84eedcb2e7020b328428bbf95396ae832511adc32e245cbc3df44efafd' and sha(a.qa_doc)==a.qa_doc_sha
case=json.loads(a.pins.read_text())['cases'][a.sample];qa_doc=json.loads(a.qa_doc.read_text())
digest=lambda x:hashlib.sha256(json.dumps(x,ensure_ascii=False,sort_keys=True,separators=(',',':')).encode()).hexdigest()
def canon(d):return {k:v for k,v in d.items() if k!='updatedAt'}
def normalize(v):
 if isinstance(v,dict):return {k:normalize(x)for k,x in v.items()}
 if isinstance(v,list):return [normalize(x)for x in v]
 if isinstance(v,float):return round(v,6)
 return v
class GLB:
 def __init__(self,path):
  self.path=path;self.raw=path.read_bytes();magic,ver,total=struct.unpack_from('<4sII',self.raw);assert(magic,ver,total)==(b'glTF',2,len(self.raw))
  n,t=struct.unpack_from('<I4s',self.raw,12);assert t==b'JSON';self.j=json.loads(self.raw[20:20+n]);bl,bt=struct.unpack_from('<I4s',self.raw,20+n);assert bt==b'BIN\x00' and 28+n+bl==len(self.raw);self.bin=self.raw[28+n:]
  self.ns=self.j['nodes'];self.parents={}
  for i,node in enumerate(self.ns):
   for c in node.get('children',[]):
    assert type(c)is int and 0<=c<len(self.ns) and c not in self.parents and c!=i
    self.parents[c]=i
  self.root_ids=self.j['scenes'][self.j.get('scene',0)]['nodes'];assert all(i not in self.parents for i in self.root_ids)
  self.reachable=set()
  for i in self.root_ids:
   for k in self.walk(i):assert k not in self.reachable;self.reachable.add(k)
  assert all('mesh' not in n or i in self.reachable for i,n in enumerate(self.ns)),'unreachable geometry'
 def walk(self,i,trail=()):
  assert i not in trail,'node cycle';yield i
  for c in self.ns[i].get('children',[]):yield from self.walk(c,trail+(i,))
 @lru_cache(maxsize=None)
 def local(self,i):
  n=self.ns[i];assert not n.get('extensions',{}).get('EXT_mesh_gpu_instancing'),'unsupported instancing'
  if 'matrix'in n:return np.array(n['matrix'],dtype=float).reshape(4,4).T
  m=np.eye(4)
  if 'rotation'in n:
   x,y,z,w=n['rotation'];m[:3,:3]=[[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]]
  m[:3,:3]=m[:3,:3]@np.diag(n.get('scale',[1,1,1]));m[:3,3]=n.get('translation',[0,0,0]);return m
 @lru_cache(maxsize=None)
 def world(self,i):
  m=self.world(self.parents[i])@self.local(i) if i in self.parents else self.local(i)
  assert np.isfinite(m).all();return m
 def view(self,i):
  v=self.j['bufferViews'][i];assert v.get('buffer',0)==0
  lo=v.get('byteOffset',0);hi=lo+v['byteLength'];assert 0<=lo<=hi<=len(self.bin);return self.bin[lo:hi]
 @lru_cache(maxsize=None)
 def acc(self,i):
  x=self.j['accessors'][i];assert 'sparse' not in x and 'bufferView' in x
  v=self.j['bufferViews'][x['bufferView']];assert v.get('buffer',0)==0
  dt={5120:'i1',5121:'u1',5122:'<i2',5123:'<u2',5125:'<u4',5126:'<f4'}[x['componentType']]
  k={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}[x['type']];sz=np.dtype(dt).itemsize;stride=v.get('byteStride',sz*k);offset=v.get('byteOffset',0)+x.get('byteOffset',0);end=v.get('byteOffset',0)+v['byteLength'];assert x['count']>0 and stride>=sz*k and 0<=offset and offset+(x['count']-1)*stride+sz*k<=end<=len(self.bin)
  arr=np.ndarray((x['count'],k),dtype=dt,buffer=self.bin,offset=offset,strides=(stride,sz))
  if x.get('normalized',False):
   assert x['componentType']!=5126;info=np.iinfo(arr.dtype);arr=arr.astype(float)/info.max
   if info.min<0:arr=np.maximum(arr,-1)
  assert np.isfinite(arr).all();return arr
 @lru_cache(maxsize=None)
 def image_key(self,i):
  img=self.j['images'][i]
  if 'bufferView'in img:raw=self.view(img['bufferView'])
  else:
   uri=img.get('uri','');assert uri.startswith('data:') and ';base64,'in uri,'external image not fetched';raw=base64.b64decode(uri.split(';base64,',1)[1],validate=True)
  im=Image.open(io.BytesIO(raw)).convert('RGBA');return {'size':list(im.size),'rgbaSha256':hashlib.sha256(im.tobytes()).hexdigest()}
 @lru_cache(maxsize=None)
 def texture_key(self,i):
  t=self.j['textures'][i];assert 'source'in t;samplers=self.j.get('samplers',[]);s=samplers[t['sampler']] if 'sampler'in t else {}
  return {'image':self.image_key(t['source']),'sampler':normalize(s)}
 def material_full(self,i):
  m=self.j['materials'][i] if i is not None else {}
  def convert(v):
   if isinstance(v,dict):
    return {k:(self.texture_key(x) if k=='index' and 'index'in v and type(x)is int else convert(x)) for k,x in v.items() if k not in ('extras',)}
   if isinstance(v,list):return [convert(x)for x in v]
   return normalize(v)
  # Material metadata can contain unrelated index fields only in known texture
  # info objects; actual current glTF has no other indexed material data.
  return convert(m)
 def material_core(self,i):
  m=self.j['materials'][i];pb=m.get('pbrMetallicRoughness',{})
  assert not any(k.endswith('Texture') for k in m) and not any(k.endswith('Texture')for k in pb),'unexpected imported texture'
  assert not m.get('extensions'),'unexpected imported material extension'
  return normalize({'name':m.get('name',''),'baseColorFactor':pb.get('baseColorFactor',[1,1,1,1]),'metallicFactor':pb.get('metallicFactor',1),'roughnessFactor':pb.get('roughnessFactor',1),'alphaMode':m.get('alphaMode','OPAQUE'),'doubleSided':m.get('doubleSided',False),'alphaCutoff':m.get('alphaCutoff',.5)if m.get('alphaMode')=='MASK'else None,'emissiveFactor':m.get('emissiveFactor',[0,0,0])})
 def primitives(self,i):
  n=self.ns[i]
  if 'mesh'in n:
   assert 'skin'not in n and not n.get('weights')
   for pr in self.j['meshes'][n['mesh']]['primitives']:
    assert pr.get('mode',4)==4 and not pr.get('targets'),'unexpected nontriangle/morph'
    yield pr
def transformed(g,pr,M):
 x=g.acc(pr['attributes']['POSITION']).astype(float);assert x.shape[1]==3
 v=(M@np.c_[x,np.ones(len(x))].T).T[:,:3]
 idx=g.acc(pr['indices']).reshape(-1).astype(np.int64) if 'indices'in pr else np.arange(len(v),dtype=np.int64)
 assert len(idx)>0 and len(idx)%3==0 and idx.min()>=0 and idx.max()<len(v)
 norm=None
 if 'NORMAL'in pr['attributes']:
  n=g.acc(pr['attributes']['NORMAL']).astype(float);assert n.shape==x.shape
  norm=(np.linalg.inv(M[:3,:3]).T@n.T).T;ln=np.linalg.norm(norm,axis=1);assert np.all(ln>0);norm/=ln[:,None]
 uv=g.acc(pr['attributes']['TEXCOORD_0']).astype(float) if 'TEXCOORD_0'in pr['attributes'] else None
 assert uv is None or uv.shape==(len(v),2)
 return v,idx.reshape(-1,3),norm,uv
def sig_tri(v,idx,norm=None,uv=None):
 # Micrometre grid in metres; normals and UV 1e-5. Cyclic vertex rotation
 # is immaterial, but reversing triangle orientation is NOT allowed.
 parts=[np.rint(v*1e6).astype(np.int64)]
 if norm is not None:parts.append(np.rint(norm*1e5).astype(np.int64))
 if uv is not None:parts.append(np.rint(uv*1e5).astype(np.int64))
 rows=np.column_stack(parts)[idx]
 return [min(t,t[1:]+t[:1],t[2:]+t[:2]) for t in (tuple(tuple(int(x)for x in q)for q in row)for row in rows)]
def role_geometry(g,node_ids,relative_to=None):
 # Use descendant local matrices relative to the explicit alignment, rather
 # than comparing fitted AABBs or trusting imported extras.
 roles={};pts=[];primitive_count=0;tri_count=0
 inv=np.linalg.inv(g.world(relative_to)) if relative_to is not None else np.eye(4)
 for i in node_ids:
  for pr in g.primitives(i):
   v,idx,n,uv=transformed(g,pr,inv@g.world(i));assert n is not None
   mat=g.material_core(pr['material']);key=json.dumps(mat,sort_keys=True,separators=(',',':'))
   roles.setdefault(key,[]).extend(sig_tri(v,idx,n,uv));pts.append(v[idx].reshape(-1,3));primitive_count+=1;tri_count+=len(idx)
 assert pts
 allpts=np.concatenate(pts)
 return {'roleDigests':{k:{'triangles':len(v),'sha256':digest(sorted(v))}for k,v in sorted(roles.items())},'primitives':primitive_count,'triangles':tri_count,'bounds':np.vstack([allpts.min(0),allpts.max(0)])}
def expected_root(f,doc):
 p=doc['project'];ang=-math.radians(f['rotation']);c=math.cos(ang);s=math.sin(ang)
 m=np.eye(4);m[:3,:3]=[[c,0,s],[0,1,0],[-s,0,c]]
 m[:3,3]=[f['x']+f['width']/2-p['frontage']/2,0,f['y']+f['depth']/2-p['depth']/2];return m
def scene_semantics(g,excluded):
 rows=[];tri=0;primitives=0
 for i in sorted(g.reachable-excluded):
  for pr in g.primitives(i):
   v,idx,n,uv=transformed(g,pr,g.world(i));mat=g.material_full(pr.get('material'));extras=g.ns[i].get('extras',{})
   rows.append(digest({'geometry':digest(sorted(sig_tri(v,idx,n,uv))),'material':mat,'selectableType':extras.get('selectableType'),'selectableId':extras.get('selectableId'),'triangles':len(idx)}));tri+=len(idx);primitives+=1
 return {'worldPrimitiveSemanticDigest':digest(sorted(rows)),'triangles':tri,'primitives':primitives}
def audit_lane(path,lane):
 receipt=json.loads((path/'receipt.json').read_text());assert receipt['pass'] and receipt['outcome']=='PUBLIC_NEAR_METADATA_PASS_PENDING_RAW' and receipt['lane']==lane and receipt['sample']==a.sample and receipt['build']==a.expected_build and receipt['documentByteInvariant'] and receipt['sourceByteInvariant']
 docp=path/'loaded.json';assert sha(docp)==receipt['loadedSha'] and docp.read_bytes()==(path/'after.json').read_bytes()
 doc=json.loads(docp.read_text());fixtures={f['id']:f for f in doc['fixtures']};assert len(fixtures)==N and doc['project']['id']=='qa-exact-atomic-'+a.sample and 'planningReference' not in doc['project'] and canon(doc)==canon(qa_doc)
 assert receipt['qaDocSha']==a.qa_doc_sha and receipt['pinManifestSha']==sha(a.pins)
 out=path/'actual-near-export.glb';assert sha(out)==receipt['exportSha256'];g=GLB(out);pins=receipt['sourceAssetPins'];assert pins==case['assets'];cache={}
 roots=[i for i,n in enumerate(g.ns)if n.get('extras',{}).get('importedAssetVerifiedPresetId') is not None]
 assert len(roots)==N;seen=set();all_imported_nodes=set();records={}
 for i in roots:
  e=g.ns[i]['extras'];fid=e['selectableId'];assert fid not in seen and fid in fixtures and i in g.reachable;seen.add(fid);f=fixtures[fid];pid=f['assetPresetId'];pin=pins[pid]['near']
  assert e['importedAssetVerifiedPresetId']==pid and e['importedAssetVerifiedSha256']==pin['sha256'] and e['importedAssetId']==pin['id'] and e['importedAssetVerifiedLod']=='near' and e['importedAssetUniformScaleMicrounits']==1000000 and e['importedAssetScalePolicy']=='manufacturer-envelope-native' and e['importedAssetRotationMilliDegrees']==round(f['rotation']*1000) and e['importedAssetFrontCorrectionMilliDegrees']==180000 and e['importedAssetPlacementBaseElevationMm']==e['importedAssetWorldBaseElevationMm']==0
  if pid not in cache:
   original=source/'src/assets/builtin'/pin['file'];assert sha(original)==pin['sha256'] and original.stat().st_size==pin['bytes']
   sg=GLB(original);cache[pid]=role_geometry(sg,sorted(sg.reachable))
  orig=cache[pid];children=set(g.walk(i));assert not all_imported_nodes&children;all_imported_nodes|=children
  align=[k for k in children if g.ns[k].get('name')=='VerifiedNativeFrontAlignment'];assert len(align)==1
  align=align[0];assert np.allclose(np.linalg.inv(g.world(i))@g.world(align),np.diag([-1.,1.,-1.,1.]),atol=1e-7,rtol=0)
  root_matrix=expected_root(f,doc);assert np.allclose(g.world(i),root_matrix,atol=1e-7,rtol=0)
  assert all('mesh' not in g.ns[k] for k in children-set(g.walk(align)))
  actual=role_geometry(g,list(g.walk(align)),align)
  assert actual['roleDigests']==orig['roleDigests'],('source oriented triangle/material/normal/UV micron geometry mismatch',fid)
  assert actual['primitives']==orig['primitives']==e['importedAssetRenderableMeshCount']==pin['meshes'] and actual['triangles']==orig['triangles']==e['importedAssetRenderedTriangleCount']==pin['sourceTriangles']
  W,H,D=[f[k] for k in ('width','height','depth')];expected_bounds=np.array([[-W/2,0,-D/2],[W/2,H,D/2]])
  assert np.allclose(orig['bounds'],expected_bounds,atol=.00005,rtol=0) and np.allclose(actual['bounds'],expected_bounds,atol=.00005,rtol=0)
  worlds=[]
  for k in children:
   for pr in g.primitives(k):
    v,ix,_,_=transformed(g,pr,g.world(k));worlds.append(v[ix].reshape(-1,3))
  q=np.concatenate(worlds);bounds=np.vstack([q.min(0),q.max(0)])
  corners=np.array([[x,y,z,1]for x in (-W/2,W/2)for y in (0,H)for z in (-D/2,D/2)]);placed=(root_matrix@corners.T).T[:,:3];assert np.allclose(bounds,np.vstack([placed.min(0),placed.max(0)]),atol=.00005,rtol=0)
  records[fid]={'presetId':pid,'sourceSha256':pin['sha256'],'actualPrimitives':actual['primitives'],'actualTriangles':actual['triangles'],'roleDigests':actual['roleDigests'],'localBoundsMm':np.round(actual['bounds']*1000,3).tolist(),'worldBoundsMm':np.round(bounds*1000,3).tolist(),'rootTransform':np.round(g.world(i),8).tolist(),'metadata':e}
 assert seen==set(fixtures)
 for i,node in enumerate(g.ns):
  if 'mesh'in node and node.get('extras',{}).get('selectableId') in fixtures:assert i in all_imported_nodes,('visible fixture proxy outside authenticated root',i)
 architecture=scene_semantics(g,all_imported_nodes)
 return {'lane':lane,'rawSha256':sha(out),'exportBytes':out.stat().st_size,'publicExportReceiptSha256':sha(path/'receipt.json'),'loadedCanonical':canon(doc),'fixtureCount':len(records),'fixtures':records,'nonFixtureScene':architecture,'allRawFixtureGeometryAndSourceIdentityExact':True}
r={'sample':a.sample,'qaDocSha':a.qa_doc_sha,'pinManifestSha':sha(a.pins),'scope':'independent raw semantic comparison; actual Near output, not viewport/lifecycle/hardware; source approximation and installation/support/operation unverified','lanes':[],'errors':[]}
for path,lane in [(a.a_dir,'A0'),(a.b_dir,'B1')]:
 try:r['lanes'].append(audit_lane(path.resolve(),lane))
 except Exception as ex:r['errors'].append({'lane':lane,'error':str(ex),'traceback':traceback.format_exc()})
try:
 assert len(r['lanes'])==2 and not r['errors'],'raw lane incomplete'
 x,y=r['lanes'];assert x['loadedCanonical']==y['loadedCanonical'],'document semantic mismatch'
 assert x['fixtures']==y['fixtures'],'native fixture semantic mismatch'
 assert x['nonFixtureScene']==y['nonFixtureScene'],'nonfixture geometry/material/texture semantic mismatch'
 r['rawByteEqualityObserved']=x['rawSha256']==y['rawSha256'];r['semanticEquality']=True
 r['outcome']='PUBLIC_NEAR_RAW_SOURCE_AND_SCENE_SEMANTIC_PASS_NOT_VIEWPORT_CERTIFICATION'
except Exception as ex:r['errors'].append({'comparison':str(ex)});r['outcome']='PUBLIC_NEAR_RAW_COMPARISON_HOLD'
# Do not return the original loaded document content in receipt; use canonical hash.
for x in r['lanes']:
 x['loadedCanonicalSha256']=digest(x.pop('loadedCanonical'))
a.output.write_text(json.dumps(r,ensure_ascii=False,indent=2));print(json.dumps({k:v for k,v in r.items() if k!='lanes'},ensure_ascii=False))
raise SystemExit(0 if r['outcome']=='PUBLIC_NEAR_RAW_SOURCE_AND_SCENE_SEMANTIC_PASS_NOT_VIEWPORT_CERTIFICATION' else 1)
