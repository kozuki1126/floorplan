"""Exact private MUGI A/B raw byte-backed subtree proof; no renderer/installation admission."""
import pathlib,hashlib,json,copy,sys,importlib.util,collections,functools,numpy as np
P=pathlib.Path
H=lambda p:hashlib.sha256(P(p).read_bytes()).hexdigest()
D=lambda o:hashlib.sha256(json.dumps(o,ensure_ascii=False,sort_keys=True,separators=(',',':')).encode()).hexdigest()
V=P('/workspace/scratch/ccdb7c42ce26/floorplan-recovered-repo/evidence/MUGI-xfx-public-prereg/rawB/verify.py')
assert H(V)=='f572729295545a0960d2bbe54b28a0f58dff3e8d96c711e815680b6199e01bc3'
spec=importlib.util.spec_from_file_location('v',V);v=importlib.util.module_from_spec(spec);spec.loader.exec_module(v)
A=P('/tmp/offline-cg-result-mugi-current1255-v1/worker/offline-diagnostic.glb')
B=P('/tmp/offline-cg-result-mugi-current1255-bl039-v1/worker/offline-diagnostic.glb')
N=P('/tmp/mugi-bl039-link-v1.floorplan.json')
SRC=P('/tmp/offline-cg-source-package-mugi-industry-1255/src/assets/builtin/yamato-uds211w10-min168-v0.1.2-near.glb')
HOST='fixture-fictional-bakery-mugi-20261227-prep-large'
SCALE='fixture-fictional-bakery-mugi-BL039-scale-authored-reference-v1'
OUT=P('/tmp/mugi-bl039-independent-geometry-v2.json');assert not OUT.exists()
result={'terminal':'HOLD_MUGI_BL039_INDEPENDENT','renderAdmission':False,'installationAdmission':False,'scope':'exact original GLB subtree transforms, indices, accessor byte views, material/image/sampler payload; physical host geometry ray only; no load, hygiene or render admission'}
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
 assert H(A)=='8d6ad1d2b52ec053a34c5eaedf9a1449e653539560ec17e8328da1bd8075f69a'
 assert H(N)=='fbc1456089b1e93a2f6d0e686b2786abb4cb2ca394bd461a0540d9433307845b'
 assert H(SRC)=='7327b6714950bd1367b15df35515a2dd875ae757ec32f4a800c2344d7fc8e924'
 r=json.loads((B.parent.parent/'supervisor.json').read_text());assert r['terminal']=='MUGI_RAW_DISCOVERY_ONLY_NOT_ADMITTED' and r['outputSha']==H(B) and r['nativeSha']==H(N) and not r['rendererAdmission']
 assert r['workerReceiptSha']==H(B.parent/'receipt.json')
 a,ab=v.read(A);b,bb=v.read(B);na,nb=canon(a,ab),canon(b,bb)
 for j in (a,b):
  walk=list(v.walk(j,v.scene_roots(j)));assert len(walk)==len(j['nodes'])==len({i for i,*_ in walk})
 ar=v.scene_roots(a);br=v.scene_roots(b);assert len(ar)==len(br)==1
 aa=na(ar[0]);bx=nb(br[0]);aa=copy.copy(aa);bx=copy.copy(bx)
 ac=aa.pop('children');bc=bx.pop('children');ae=copy.copy(aa['extras']);be=copy.copy(bx['extras']);aa['extras']=ae;bx['extras']=be
 assert ae.pop('importedFixtureCount')==29 and be.pop('importedFixtureCount')==30 and aa==bx
 am={owner(x):x for x in ac if owner(x)};bm={owner(x):x for x in bc if owner(x)}
 assert len(am)==29 and len(bm)==30 and set(bm)-set(am)=={SCALE} and not set(am)-set(bm)
 result['oldFixtureRows']=[{'id':k,'a':D(am[k]),'b':D(bm[k]),'exact':am[k]==bm[k]}for k in sorted(am)]
 assert all(x['exact']for x in result['oldFixtureRows']),'old fixture full byte-backed subtree mismatch'
 aarch=[x for x in ac if not owner(x)];barch=[x for x in bc if not owner(x)]
 result['architectureA']=D(aarch);result['architectureB']=D(barch);assert aarch==barch,'architecture full byte-backed subtree mismatch'
 assert [owner(x)for x in ac]==[owner(x)for x in bc if owner(x)!=SCALE],'old root child order unchanged'
 by={owner(n):(i,n,m)for i,n,m,_ in v.walk(b,br)if owner(n)}
 hi,hn,hm=by[HOST];si,sn,sm=by[SCALE];e=sn['extras']
 # New independent source+geometry-only scope: legacy UDS export has no host-ID field.
 # Preserve V1 metadata HOLD; never infer raw host identity from overlap.
 assert 'importedAssetSurfaceSupportId' not in e and 'importedAssetSurfaceSupportVerified' not in e
 CAD=P('/tmp/mugi-current1255-cad-bl039-v1/receipt.json')
 assert H(CAD)=='1c76a20ec5129d58b0f09e46cbe81c5c5afd6b5254693f9d8868d8dcdc8a0cb1'
 cad=json.loads(CAD.read_text());native=json.loads(N.read_text())
 child=next(f for f in native['fixtures'] if f['id']==SCALE)
 assert child['supportFixtureId']==HOST and child['placementMode']=='surface'
 assert cad['nativeSha']==H(N) and cad['semanticSourceExact'] and cad['support']['supportId']==HOST and cad['support']['status']=='grounded' and cad['support']['bottomElevation']==.85 and cad['negativeSupportCases']==3
 result['rawHostIdentity']='ABSENT_EXPLICIT_V1_HOLD';result['nativeCadHostIdentity']=HOST
 assert e['importedAssetWorldBaseElevationMm']==850 and e['importedAssetVerifiedSha256']==H(SRC) and e['importedAssetVerifiedLod']=='near' and e['importedAssetUniformScaleMicrounits']==1000000
 st,sbuf=v.read(SRC);t0,_,_=v.tris(st,sbuf,v.scene_roots(st));t1,_,_=v.tris(b,bb,sn['children'],v.ry(-np.pi));assert len(t0)==len(t1)==1260
 result['newScaleSourceTriangleProof']=v.exact_triangles_with_tolerance(t0,t1)
 tw,_,_=v.tris(b,bb,[si],sm@np.linalg.inv(v.matrix(sn)));lo,hiw=v.bbox(tw)
 v.assert_near(lo,[-2.374,.85,-2.585],1e-6,'scale world lower');v.assert_near(hiw,[-2.126,1.018,-2.315],1e-6,'scale world upper')
 ht,_,_=v.tris(b,bb,[hi],hm@np.linalg.inv(v.matrix(hn)))
 rays=[(x,z)for x in [-2.373,-2.25,-2.127]for z in [-2.584,-2.45,-2.316]]
 result['hostRayTopY']=[{'xz':[x,z],'topY':top_hit(ht,x,z)}for x,z in rays]
 assert all(abs(x['topY']-.85)<=1e-6 for x in result['hostRayTopY']),'actual modeled host top not FL850'
 result.update(terminal='MUGI_BL039_INDEPENDENT_SOURCE_GEOMETRY_ONLY_NO_RAW_HOST_ID',oldFixtureExactCount=29,scaleTriangles=1260,scaleWorldBounds=[lo.tolist(),hiw.tolist()],sourceGLBA=H(A),sourceGLBB=H(B),hostRayCount=9)
except Exception as ex:result['error']=str(ex)
finally:OUT.write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n')
print(result['terminal'],result.get('error',''));sys.exit(0 if result['terminal']=='MUGI_BL039_INDEPENDENT_SOURCE_GEOMETRY_ONLY_NO_RAW_HOST_ID' else 2)
