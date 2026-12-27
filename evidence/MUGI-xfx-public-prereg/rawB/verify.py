"""Independent GLB raw fixture audit. Actual export ONLY; no substitute or generated architecture."""
import argparse,hashlib,json,math,struct,pathlib,collections
import numpy as np
P=pathlib.Path(__file__).resolve().parent
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def assert_near(a,b,tol,ctx):
 assert np.max(np.abs(np.array(a)-np.array(b)))<=tol,(ctx,a,b,tol)
def read(p):
 b=p.read_bytes(); magic,v,total=struct.unpack_from('<4sII',b,0);assert (magic,v,total)==(b'glTF',2,len(b)),p
 o=12; chunks={}
 while o<len(b):
  n,typ=struct.unpack_from('<I4s',b,o);o+=8; assert n%4==0 and o+n<=len(b) and typ not in chunks
  chunks[typ]=b[o:o+n];o+=n
 j=json.loads(chunks[b'JSON']);raw=chunks[b'BIN\0'];assert len(j['buffers'])==1 and 'uri' not in j['buffers'][0];return j,raw
def matrix(n):
 if 'matrix' in n:return np.array(n['matrix'],float).reshape((4,4),order='F')
 x,y,z,w=n.get('rotation',[0,0,0,1]);t=n.get('translation',[0,0,0]);s=n.get('scale',[1,1,1])
 m=np.array([[1-2*y*y-2*z*z,2*x*y-2*z*w,2*x*z+2*y*w,0],[2*x*y+2*z*w,1-2*x*x-2*z*z,2*y*z-2*x*w,0],[2*x*z-2*y*w,2*y*z+2*x*w,1-2*x*x-2*y*y,0],[0,0,0,1]],float)
 m[:3,:3]*=s;m[:3,3]=t;return m
def trans(points,m):
 return points@m[:3,:3].T+m[:3,3]
def ry(a):
 c,s=math.cos(a),math.sin(a);return np.array([[c,0,s,0],[0,1,0,0],[-s,0,c,0],[0,0,0,1]],float)
def scene_roots(j):return j['scenes'][j.get('scene',0)]['nodes']
def walk(j,ids,m=None,parents=()):
 if m is None:m=np.eye(4)
 for i in ids:
  assert i not in parents,'node cycle'
  n=j['nodes'][i];a=m@matrix(n);yield i,n,a,parents
  yield from walk(j,n.get('children',[]),a,parents+(i,))
def accessor(j,raw,i):
 a=j['accessors'][i];assert 'sparse' not in a and not a.get('normalized',False)
 v=j['bufferViews'][a['bufferView']];assert v.get('buffer',0)==0
 dt={5126:'<f4',5125:'<u4',5123:'<u2',5121:'u1'}[a['componentType']];nc={'SCALAR':1,'VEC3':3}[a['type']]
 d=np.dtype(dt);stride=v.get('byteStride',d.itemsize*nc);off=v.get('byteOffset',0)+a.get('byteOffset',0)
 assert off+max(0,a['count']-1)*stride+d.itemsize*nc<=v.get('byteOffset',0)+v['byteLength']<=len(raw)
 return np.ndarray((a['count'],nc),dtype=d,buffer=raw,offset=off,strides=(stride,d.itemsize))
def tris(j,raw,subtree,root_transform=None):
 ts=[];materials=[];meshes=0
 for i,n,m,p in walk(j,subtree,root_transform):
  if 'mesh' not in n:continue
  meshes+=1
  for q in j['meshes'][n['mesh']]['primitives']:
   assert q.get('mode',4)==4,'nontriangle source fixture primitive'
   points=accessor(j,raw,q['attributes']['POSITION']).astype(float)
   idx=accessor(j,raw,q['indices']).ravel() if 'indices' in q else np.arange(len(points))
   assert len(idx)%3==0 and len(idx)>0 and idx.max()<len(points)
   a=trans(points,m)[idx].reshape((-1,3,3));assert np.isfinite(a).all()
   ts.append(a)
   mat=j.get('materials',[])[q['material']] if 'material' in q else {}
   pbr=mat.get('pbrMetallicRoughness',{});materials.append({'name':mat.get('name'), 'baseColorFactor':pbr.get('baseColorFactor',[1,1,1,1]),'metallicFactor':pbr.get('metallicFactor',1),'roughnessFactor':pbr.get('roughnessFactor',1),'alphaMode':mat.get('alphaMode','OPAQUE'),'extensions':sorted(mat.get('extensions',{})),'triangles':len(a)})
 assert ts,'empty fixture'
 return np.concatenate(ts),materials,meshes
def bbox(t):return np.min(t.reshape(-1,3),0),np.max(t.reshape(-1,3),0)
def sig(t): # invariant to triangle order or index/winding reordering, 0.01mm grid
 a=np.rint(t*1e5).astype(np.int64)
 return collections.Counter(tuple(sorted(tuple(v) for v in tri)) for tri in a)
def exact_triangles_with_tolerance(a,b):
 # Only if quantization differs (boundary tie). Match triangle multiset by centroid
 # candidates then explicit corner permutations. Each output triangle used once.
 if sig(a)==sig(b):return '0.01mm-grid-multiset'
 from scipy.spatial import cKDTree
 import itertools
 tree=cKDTree(b.mean(axis=1));candidates=tree.query_ball_point(a.mean(axis=1),1e-6)
 used=set()
 for i,cs in enumerate(candidates):
  ok=False
  for j in sorted(cs):
   if j in used:continue
   if any(np.max(np.abs(a[i]-b[j,list(p)]))<=1e-6 for p in itertools.permutations(range(3))):
    used.add(j);ok=True;break
  if not ok:raise AssertionError(('raw triangle mismatch',i,len(cs)))
 assert len(used)==len(b)
 return '1micrometer-exhaustive-corner-match'
def main():
 ap=argparse.ArgumentParser();ap.add_argument('project',type=pathlib.Path);ap.add_argument('glb',type=pathlib.Path);ap.add_argument('source_repo',type=pathlib.Path);ap.add_argument('output',type=pathlib.Path);args=ap.parse_args()
 pin=json.loads((P/'pins.json').read_text()); d=json.loads(args.project.read_text())
 name=d['project']['id'];ticket=pin['projects'][name];assert sha(args.project)==ticket['sha256'],'input source project SHA exact'
 assert d['app']=='floorplan' and d['version']==4 and len(d['fixtures'])==ticket['fixtures'];assert len(d['levels'])==1 and d['levels'][0]['elevation']==0
 for p,h in pin['sourceFiles'].items():assert sha(args.source_repo/p)==h,'source code pin '+p
 j,raw=read(args.glb);walked=list(walk(j,scene_roots(j)));assert len(set(i for i,*_ in walked))==len(walked)
 fx={f['id']:f for f in d['fixtures']};types={x['id']:x for x in d['fixtureTypes']};assets={x['id']:x for x in d['assets']}
 metadata=[n.get('extras',{}) for _,n,_,_ in walked if n.get('extras',{}).get('exportQuality')=='detailed' and n.get('extras',{}).get('viewportIndependent')==True]
 assert len(metadata)==1 and metadata[0].get('units')=='meters' and metadata[0].get('projectName')==d['project']['name'] and metadata[0].get('importedFixtureCount')==len(fx),'detailed export root metadata'
 imported=[(i,n,m) for i,n,m,p in walked if n.get('extras',{}).get('importedAssetTransformAuditVersion')=='imported-fixture-transform-v1']
 assert len(imported)==len(fx),'native fixture count mismatch'
 assert sorted(n['extras']['selectableId'] for _,n,_ in imported)==sorted(fx),'missing, duplicate, extra fixture IDs'
 # any fixture-tagged geometry not descending from its sole import root is a hidden/proxy leak.
 import_ids={i:n['extras']['selectableId'] for i,n,m in imported}
 for i,n,m,parents in walked:
  if n.get('extras',{}).get('selectableType')=='fixture' and 'mesh' in n:
   assert any(import_ids.get(k)==n['extras']['selectableId'] for k in parents+(i,)),('reachable fixture proxy leak',i,n.get('name'))
 file_by_sha={sha(p):p for p in (args.source_repo/'src/assets/builtin').glob('*.glb')}
 source_cache={};rows=[]
 for i,n,m in imported:
  e=n['extras']; f=fx[e['selectableId']];asset=assets[types[f['fixtureTypeId']]['assetModelId']]; srcsha=e['importedAssetVerifiedSha256'];src=file_by_sha[srcsha]
  assert e['importedAssetId']==asset['id'] and e['importedAssetVerifiedPresetId']==f['assetPresetId'] and e['importedAssetVerifiedLod']=='near'
  assert asset['id'].endswith('-near-'+srcsha[:12]) and asset['byteLength']==src.stat().st_size and e['importedAssetUniformScaleMicrounits']==1000000 and e['importedAssetScalePolicy']=='manufacturer-envelope-native'
  assert e['importedAssetFrontCorrectionMilliDegrees']==180000 and e['importedAssetRotationMilliDegrees']==round(f['rotation']*1000)
  dims=[f['width'],f['height'],f['depth']];target=e['importedAssetTargetEnvelopeMm'];assert_near([target['width'],target['height'],target['depth']],np.array(dims)*1000,1e-5,'metadata dimensions')
  base=0
  if f.get('supportFixtureId'):
   host=fx[f['supportFixtureId']];base=host['height'];assert e['importedAssetSurfaceSupportId']==host['id']
  if f.get('assetPresetId')=='panasonic-xfx450denle9':
   assert f['placementMode']=='ceiling' and f['levelId']=='level_ground' and not f.get('supportFixtureId')
   assert f['id'].startswith('fixture-fictional-bakery-mugi-xfx-') and dims==[1.25,.05,.23] and f['rotation']==0
   assert srcsha=='319c2fe0d1ebf6a4c6948d4c68686574d453a00af76851fa527bd85914b2919e'
   # Native full-cover unique direct-ceiling source host, independent geometry test.
   hosts=[c for c in d['ceilings'] if c['levelId']==f['levelId'] and c['x']<=f['x'] and c['y']<=f['y'] and c['x']+c['width']>=f['x']+f['width'] and c['y']+c['depth']>=f['y']+f['depth']]
   assert len(hosts)==1 and hosts[0]['id']=='ceiling-fictional-bakery-mugi-reference-v1'
   assert hosts[0]['elevation']==2.94 and hosts[0]['thickness']==.06
   base=hosts[0]['elevation']-f['height']
   assert e['importedAssetDirectCeilingHostVerified'] is True and e['importedAssetDirectCeilingTopElevationMm']==2940
   assert e['importedAssetPlacementBaseElevationMm']==2890 and e['importedAssetLightState']=='off' and e['importedAssetInstallationStatus']=='unverified'
  assert abs(e['importedAssetWorldBaseElevationMm']-base*1000)<1e-5
  expected=ry(-math.radians(f['rotation']));expected[:3,3]=[f['x']+f['width']/2-d['project']['frontage']/2,base,f['y']+f['depth']/2-d['project']['depth']/2]
  assert_near(m,expected,1e-6,'exact root pose')
  if srcsha not in source_cache:
   sj,sb=read(src);source_cache[srcsha]=tris(sj,sb,scene_roots(sj))
  st,sm,nm=source_cache[srcsha];actual,am,actual_meshes=tris(j,raw,n.get('children',[]),ry(-math.pi))
  assert len(st)==len(actual)==e['importedAssetRenderedTriangleCount'],('triangle counts',f['id'],len(st),len(actual))
  proof=exact_triangles_with_tolerance(st,actual)
  b0,b1=bbox(actual);assert_near(b1-b0,dims,.001000001,'registered occupied envelope raw <=1mm native source rule')
  assert_near([.5*(b0[0]+b1[0]),b0[1],.5*(b0[2]+b1[2])],[0,0,0],.001000001,'raw support-centered')
  world=trans(actual.reshape(-1,3),expected@ry(math.pi));lo,hi=world.min(0),world.max(0)
  if f.get('assetPresetId')=='panasonic-xfx450denle9':
   assert_near([lo[1],hi[1]],[2.89,2.94],1e-6,'actual source OFF fixture FL span')
   assert e['importedAssetRenderableMeshCount']==actual_meshes
   for _,node,_,_ in walk(j,[i]):
    assert not node.get('extensions',{}).get('KHR_lights_punctual'),'OFF node cannot contain emitted light'
    if 'mesh' in node:
     for q in j['meshes'][node['mesh']]['primitives']:
      mat=j['materials'][q['material']]
      assert mat.get('emissiveFactor',[0,0,0])==[0,0,0] and 'emissiveTexture' not in mat
   assert sorted(sm,key=lambda x:str(x))==sorted(am,key=lambda x:str(x)),('source OFF material factor delta',f['id'])
  rows.append({'fixtureId':f['id'],'assetId':asset['id'],'sourcePath':str(src.relative_to(args.source_repo)),'sourceSha256':srcsha,'sourceTriangles':len(st),'actualTriangles':len(actual),'triangleMultisetProof':proof,'sourceMeshCount':nm,'actualMeshCount':actual_meshes,'rawWorldBboxMeters':[lo.tolist(),hi.tolist()],'rawEnvelopeMm':((b1-b0)*1000).tolist(),'expectedSourceEnvelopeMm':(np.array(dims)*1000).tolist(),'sourceMaterials':sm,'exportMaterials':am})
 # exact source wall and opening references; app-generated additional exterior geometry is separately counted, not authorized construction.
 openids={o['id']:o for o in d['openings']};wallids={w['id'] for w in d['walls']};portals=[]
 for _,n,m,_ in walked:
  e=n.get('extras',{})
  if e.get('exteriorOpeningPlan') is True and e.get('sourceOpeningId') in openids:
   o=openids[e['sourceOpeningId']];assert e['sourceWallId']==o['hostWallId'] and e['sourceWallId'] in wallids;assert (e['openingWidthMm'],e['openingHeightMm'])==(round(o['width']*1000),round(o['height']*1000));portals.append(e['sourceOpeningId'])
 expectedExterior=sorted(k for k,o in openids.items() if not o['hostWallId'].endswith('-partition'));assert len(expectedExterior)==4 and sorted(portals)==expectedExterior,'exact 4 authored exterior opening roster'
 all_mesh_nodes=[(i,n) for i,n,m,p in walked if 'mesh' in n]
 assert not any(n.get('extras',{}).get('visualizationOnly') for i,n in all_mesh_nodes),'visualization-only node leak'
 result={'terminal':'RAW_DETAILED_EXPORT_FIXTURE_AND_AUTHORED_OPENING_PASS_ONLY','projectSha256':sha(args.project),'glbSha256':sha(args.glb),'glbBytes':args.glb.stat().st_size,'sourceBase':pin['base'],'fixtureCount':len(rows),'uniqueSourceAssets':len(source_cache),'allNativeNear':True,'authoredExteriorOpeningIds':sorted(portals),'authoredInteriorOpeningIds':sorted(set(openids)-set(portals)),'authoredWalls':sorted(wallids),'reachableMeshNodes':len(all_mesh_nodes),'nodeCount':len(walked),'geometryScope':'all fixture triangle multiset, pose and authored opening metadata; not architecture mesh dimension/physical certification; auto façade proposals retained','rows':rows}
 args.output.write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n')
 print(result['terminal'],len(rows),'fixtures',len(source_cache),'distinct source assets')
if __name__=='__main__':main()
