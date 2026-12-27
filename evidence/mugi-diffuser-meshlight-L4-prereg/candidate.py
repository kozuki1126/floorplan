"""L4 source-only adapter: same physical L3 radiance/geometry, explicit emitting-face shader."""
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
  selected=[];area=0.;margin=1.
  for p in me.polygons:
   a,b,c=[o.matrix_world@me.vertices[i].co for i in p.vertices];ng=(b-a).cross(c-a)
   nz=-ng.normalized().z;margin=min(margin,abs(nz-.5))
   if nz>.5:selected.append(p.index);area+=ng.length/2
  assert len(selected)==112 and abs(area-l3.R['emittingAreaM2Each'])<1e-6 and margin>.0009
  if me in meshes:assert meshes[me]==selected
  else:meshes[me]=selected
  rows.append({'owner':ancestor(o,'selectableId'),'mesh':me.name,'emittingFaces':selected,'emittingCount':112,'offCount':100,'areaM2':area,'normalThresholdMinimumMargin':margin})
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
 return emitter,meshes,proxies,shape0,layout0,matL3,lightL3,off,lightOFF,rows,{'samePhysicalRadiance':l3.R['candidateMeshRadianceNominal'],'sourceShapeUVNormalSHA':shape0,'sourceRows':rows,'L3PotentialEmitterTrianglesPerFixture':212,'L4EmitterTrianglesPerFixture':112,'L4OffTrianglesPerFixture':100,'priorPotentialTotal':2544,'newExplicitTotal':1344,'noDoubleCount':True,'originalOFFMaterialRestoredInB':True,'presentationAliasOnly':True}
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
