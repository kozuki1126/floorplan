"""L5 source-provenance precision adapter: same physical L3 radiance/geometry, explicit emitting-face shader."""
import bpy,sys,hashlib,json,struct
from pathlib import Path
from mathutils import Vector
P=Path(__file__).resolve().parent;L3=Path('/tmp/mugi-diffuser-meshlight-L3-prereg')
H=lambda p:hashlib.sha256(Path(p).read_bytes()).hexdigest()
assert H(L3/'candidate.py')=='453c53ffa7382ff8521d89c5a0c924c005996f87f2b60166f7026e32e4441550'
import importlib.util
sp=importlib.util.spec_from_file_location('l3_meshlight',L3/'candidate.py');l3=importlib.util.module_from_spec(sp);sp.loader.exec_module(l3)
ORIG=l3.MATERIAL
def canon(x):return json.dumps(x,ensure_ascii=False,sort_keys=True,separators=(',',':'))
def shape_digest(imported):
 # Material slot indices deliberately excluded here; exact changed assignments checked separately.
 h=hashlib.sha256()
 for o in sorted(imported,key=lambda x:x.name):
  h.update(canon([o.name,o.type,[list(x)for x in o.matrix_world],o.hide_render]).encode())
  if o.type!='MESH':continue
  m=o.data;h.update(canon([m.name,m.has_custom_normals,m.normals_domain]).encode())
  for v in m.vertices:h.update(struct.pack('<3d',*v.co))
  for e in m.edges:h.update(canon(list(e.vertices)).encode())
  for p in m.polygons:h.update(canon([list(p.vertices),p.use_smooth]).encode())
  for n in m.corner_normals:h.update(struct.pack('<3d',*n.vector))
  for uv in m.uv_layers:
   h.update(uv.name.encode())
   for x in uv.data:h.update(struct.pack('<2d',*x.uv))
 return h.hexdigest()
def material_layout(imported):
 return {o.name:([s.material.name for s in o.material_slots],[p.material_index for p in o.data.polygons])for o in imported if o.type=='MESH'}
# Exact independently observed source coordinate mapping; no threshold change.
import numpy as np
from collections import Counter
PROBE=Path('/tmp/mugi-diffuser-meshlight-L4-face-probe-actual.json')
assert H(PROBE)=='4571c022a345baea7aef60c9606f0376946738526fb66209a3e44ad090efc63e'
PR=json.loads(PROBE.read_text());ROWS={x['owner']:x for x in PR['rows']}
G=Path('/tmp/mugi-xfx-reference-actual/B/cg-passive.glb');assert H(G)=='b3ff51d1d05c8f04f1559daf1c99e697373e34ef67d6ab5007385090fbcf72b6'
with G.open('rb') as f:
 assert struct.unpack('<4sII',f.read(12))[:2]==(b'glTF',2)
 n,k=struct.unpack('<II',f.read(8));J=json.loads(f.read(n));n,k=struct.unpack('<II',f.read(8));RAW=f.read(n)
Q=J['meshes'][1007]['primitives'][0];assert Q['material']==266 and Q['mode']==4
def acc(i):
 a=J['accessors'][i];v=J['bufferViews'][a['bufferView']];dt={5126:'<f4',5123:'<u2',5125:'<u4'}[a['componentType']];nc={'VEC3':3,'SCALAR':1}[a['type']];ofs=v.get('byteOffset',0)+a.get('byteOffset',0)
 assert v.get('byteStride',np.dtype(dt).itemsize*nc)==np.dtype(dt).itemsize*nc
 return np.frombuffer(RAW,dtype=dt,count=a['count']*nc,offset=ofs).reshape(-1,nc)
v=acc(Q['attributes']['POSITION']).astype(float);ix=acc(Q['indices']).ravel().reshape(-1,3);v=v[:,[0,2,1]];v[:,1]*=-1;TRIS=v[ix]
def key(t):
 a=tuple(tuple(float(y) for y in x) for x in t);return min(a[i:]+a[:i] for i in range(3))
RAWKEYS=[key(t) for t in TRIS];assert len(RAWKEYS)==212 and len(set(RAWKEYS))==212
KEYINDEX={k:i for i,k in enumerate(RAWKEYS)}
def stable_metric(t):
 cr=np.cross(t[:,1]-t[:,0],t[:,2]-t[:,0]);L=np.linalg.norm(cr,axis=1);assert np.all(L>0);nz=-cr[:,2]/L;selected=np.flatnonzero(nz>.5).tolist()
 return selected,float((L[nz>.5]/2).sum()),float(np.min(abs(nz-.5)))
RS,RA,RM=stable_metric(TRIS);assert RS==l3.R['emittingTriangleIndices']==PR['raw']['selectedIndices'] and len(RS)==112 and abs(RA-l3.R['emittingAreaM2Each'])<1e-6 and RM>.0009
def prove_faces(o,me,owner):
 # Use exact raw oriented coordinate identity and translation-free transform, not a relaxed margin.
 loc=np.array([[list(me.vertices[i].co) for i in p.vertices]for p in me.polygons],dtype=float)
 keys=[key(t) for t in loc];assert Counter(keys)==Counter(RAWKEYS)
 M=np.array(o.matrix_world,dtype=float);w=ROWS[owner];assert M.tolist()==w['matrix']
 selected,area,margin=stable_metric(np.einsum('ij,tkj->tki',M[:3,:3],loc));rawSelected=sorted(KEYINDEX[keys[i]] for i in selected)
 assert len(selected)==112 and rawSelected==RS and selected==w['stableLinearTransform']['selectedIndices'] and abs(area-l3.R['emittingAreaM2Each'])<1e-6 and margin>.0009
 # Preserve original count/area and require its selected geometry identical. Report its margin verbatim.
 orig=[];origArea=0.;origMargin=1.
 for p in me.polygons:
  a,b,c=[o.matrix_world@me.vertices[i].co for i in p.vertices];ng=(b-a).cross(c-a);nz=-ng.normalized().z
  origMargin=min(origMargin,abs(nz-.5))
  if nz>.5:orig.append(p.index);origArea+=ng.length/2
 assert orig==selected and abs(origArea-l3.R['emittingAreaM2Each'])<1e-6
 assert orig==w['originalPolyWorldFloat']['selectedIndices'] and origArea==w['originalPolyWorldFloat']['areaM2'] and origMargin==w['originalPolyWorldFloat']['margin']
 return selected,area,margin,rawSelected,origArea,origMargin
def attach(scene,imported,ancestor,l3state):
 # Called only after exact L3 physical B baseline is established in memory and rendered A0.
 mat=l3state[0];assert mat.name==ORIG and mat.cycles.emission_sampling=='FRONT'
 shape0=shape_digest(imported);layout0=material_layout(imported);matL3=l3.material_snapshot(imported);lightL3=l3.light_snapshot(scene)
 targets=[o for o in imported if o.type=='MESH'and any(s.material==mat for s in o.material_slots)]
 assert len(targets)==12 and {ancestor(o,'selectableId')for o in targets}=={x['owner']for x in l3.R['users']}
 # Copy the already successful L3 physical shader before restoring original OFF.
 emitter=mat.copy();emitter.name='MESH_L4_PRESENTATION_EMITTER_ALIAS_OF_NATIVE_MILKY_DIFFUSER'
 nt=emitter.node_tree;assert nt is not mat.node_tree
 # On explicitly selected downward triangles, L3 spatial normal mask is identically 1.
 # Remove only that redundant mask; retain front-side Backfacing and exact radiance node.
 front=nt.nodes['MESH_L1 front side only'];scale=nt.nodes['MESH_L1 matched nominal radiance']
 for name in ['MESH_L1 world down dot','MESH_L1 outward down face predicate','MESH_L1 mask product']:nt.nodes.remove(nt.nodes[name])
 nt.links.new(front.outputs[0],scale.inputs[0])
 assert emitter.cycles.emission_sampling=='FRONT'and abs(scale.inputs[1].default_value-l3.R['candidateMeshRadianceNominal'])<1e-4
 assert len([l for l in nt.links if l.from_node.name==front.name and l.to_node.name==scale.name])==1
 # Restore original source graph & proxy powers with no render between; B keeps original OFF graph.
 l3.detach(scene,imported,l3state);off=l3.material_snapshot(imported);lightOFF=l3.light_snapshot(scene)
 assert mat.cycles.emission_sampling=='AUTO'and mat.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value==0.
 proxies=[o for o in scene.objects if o.type=='LIGHT'and o.name.startswith('PRESENTATION_ONLY__')];assert len(proxies)==12 and all(o.data.energy==36 for o in proxies)
 for o in proxies:o.data.energy=0.
 meshes={}
 rows=[]
 for o in sorted(targets,key=lambda x:x.name):
  me=o.data;me.calc_loop_triangles();assert len(me.polygons)==len(me.loop_triangles)==212 and all(len(p.vertices)==3 for p in me.polygons)
  assert len(me.materials)==1 and me.materials[0]==mat and all(p.material_index==0 for p in me.polygons)
  selected,area,margin,rawSelected,origArea,origMargin=prove_faces(o,me,ancestor(o,'selectableId'))
  if me in meshes:assert meshes[me]==selected
  else:meshes[me]=selected
  rows.append({'owner':ancestor(o,'selectableId'),'mesh':me.name,'emittingFaces':selected,'emittingCount':112,'offCount':100,'areaM2':area,'normalThresholdMinimumMargin':margin,'rawOrientedSourceTriangleIds':rawSelected,'legacyWorldFloatAreaM2':origArea,'legacyWorldFloatMarginDiagnostic':origMargin,'exactSourceTriangleBijection':True})
 # All mesh users must be exactly the target fixture objects, no collateral material assignment.
 for me,ids in meshes.items():
  assert {o.name for o in bpy.context.scene.objects if o.type=='MESH'and o.data==me}=={o.name for o in targets if o.data==me}
  me.materials.append(emitter);assert len(me.materials)==2 and me.materials[1]==emitter
  for i in ids:me.polygons[i].material_index=1
  assert sum(p.material_index==1 for p in me.polygons)==112 and sum(p.material_index==0 for p in me.polygons)==100
 assert shape_digest(imported)==shape0
 layoutB=material_layout(imported);names={o.name for o in targets}
 assert all(layoutB[k]==layout0[k]for k in layout0 if k not in names)
 B=l3.material_snapshot(imported);assert all(B[k]==v for k,v in off.items())and len(B)==len(off)+1
 assert l3.light_snapshot(scene)==lightL3
 # Original PBR sockets unchanged on the clone, all L3 original links except removed redundant normal mask.
 origP=off[ORIG]['nodes']['Principled BSDF'];newP=B[emitter.name]['nodes']['Principled BSDF']
 assert all(x==y for x,y in zip(origP[1],newP[1])if x[0]not in ('Emission Color','Emission Strength'))
 return emitter,meshes,proxies,shape0,layout0,matL3,lightL3,off,lightOFF,rows,{'samePhysicalRadiance':l3.R['candidateMeshRadianceNominal'],'sourceShapeUVNormalSHA':shape0,'sourceRows':rows,'L3PotentialEmitterTrianglesPerFixture':212,'L4EmitterTrianglesPerFixture':112,'L4OffTrianglesPerFixture':100,'priorPotentialTotal':2544,'newExplicitTotal':1344,'noDoubleCount':True,'originalOFFMaterialRestoredInB':True,'presentationAliasOnly':True,'actualPrecisionProbeSHA':H(PROBE),'legacyMarginHOLDCount':6,'sameSelectedWorldSourceFaces':True}
def detach_and_restore_L3(scene,imported,ancestor,state):
 emitter,meshes,proxies,shape0,layout0,matL3,lightL3,off,lightOFF,rows,_=state
 for me,ids in meshes.items():
  for i in ids:me.polygons[i].material_index=0
  me.materials.pop(index=1);assert len(me.materials)==1 and all(p.material_index==0 for p in me.polygons)
 assert emitter.users==0;bpy.data.materials.remove(emitter)
 for o in proxies:o.data.energy=36.
 assert shape_digest(imported)==shape0 and material_layout(imported)==layout0 and l3.material_snapshot(imported)==off and l3.light_snapshot(scene)==lightOFF
 restored=l3.attach(scene,imported,ancestor)
 assert shape_digest(imported)==shape0 and material_layout(imported)==layout0 and l3.material_snapshot(imported)==matL3 and l3.light_snapshot(scene)==lightL3
 return restored
