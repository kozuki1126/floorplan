"""CG-only independent NKB shelf B vertical post base-color grain. No source writes."""
import bpy,hashlib,json,struct
TARGET='fixture-fictional-bakery-mugi-20261227-bread-b'
BASE=(.23000000417232513,.07100000232458115,.02500000037252903,1.)
BOXES=(((-1.796,-1.190,.6005),(-1.744,-1.141,1.5)),((-.656,-1.190,.6005),(-.604,-1.141,1.5)))
def vec(v):
 try:return tuple(v)
 except TypeError:return v
def mat_signature(mat):
 n=mat.node_tree
 return (mat.name,tuple(mat.diffuse_color),mat.use_nodes,mat.surface_render_method,mat.use_backface_culling,
  tuple((q.name,q.bl_idname,tuple((s.name,str(vec(s.default_value)))for s in q.inputs if hasattr(s,'default_value')),getattr(getattr(q,'image',None),'name',None))for q in sorted(n.nodes,key=lambda x:x.name)),
  tuple(sorted((l.from_node.name,l.from_socket.name,l.to_node.name,l.to_socket.name)for l in n.links)))
def geometry_signature(obj):
 me=obj.data
 return (obj.name,tuple(v for r in obj.matrix_world for v in r),tuple((tuple(v.co),tuple(v.normal))for v in me.vertices),tuple((tuple(p.vertices),tuple(p.normal),p.use_smooth)for p in me.polygons))
def all_nontarget_signature(objs,target):
 rows=[]
 for o in sorted(objs,key=lambda x:x.name):
  if o==target or o.type!='MESH':continue
  rows.append((geometry_signature(o),o.data.name,tuple(p.material_index for p in o.data.polygons),tuple(mat_signature(s.material)for s in o.material_slots if s.material)))
 return hashlib.sha256(repr(rows).encode()).hexdigest()
def find_target(imported,ancestor_value):
 candidates=[]
 for o in imported:
  if o.type!='MESH' or ancestor_value(o,'selectableId')!=TARGET or len(o.material_slots)!=1:continue
  m=o.material_slots[0].material
  if not m or not m.use_nodes:continue
  n=next((n for n in m.node_tree.nodes if n.type=='BSDF_PRINCIPLED'),None)
  if n and all(abs(a-b)<1e-6 for a,b in zip(n.inputs['Base Color'].default_value,BASE)) and abs(n.inputs['Roughness'].default_value-.5)<1e-6 and n.inputs['Metallic'].default_value==0:
   candidates.append(o)
 assert len(candidates)==1,candidates;o=candidates[0];me=o.data;me.calc_loop_triangles()
 assert len(me.loop_triangles)==228 and len(me.uv_layers)==0 and all(len(p.vertices)==3 for p in me.polygons)
 ids=[]
 for lo,hi in BOXES:
  hit=[]
  for p in me.polygons:
   vs=[o.matrix_world@me.vertices[k].co for k in p.vertices]
   if all(lo[i]-2e-6<=v[i]<=hi[i]+2e-6 for v in vs for i in range(3)):hit.append(p.index)
  assert len(hit)==12 and not set(hit)&set(ids),(o.name,hit);ids.extend(hit)
 assert len(ids)==24
 return o,ids
def apply(imported,props,ancestor_value):
 obj,ids=find_target(imported,ancestor_value);allobjs=list(imported)+list(props)
 geo=geometry_signature(obj);others=all_nontarget_signature(allobjs,obj);orig=obj.data;old=orig.materials[0];orig_indices=tuple(p.material_index for p in orig.polygons);orig_material=mat_signature(old);bs=next(n for n in old.node_tree.nodes if n.type=='BSDF_PRINCIPLED')
 assert not bs.inputs['Base Color'].is_linked and all(abs(a-b)<1e-6 for a,b in zip(bs.inputs['Base Color'].default_value,BASE))
 assert abs(bs.inputs['Roughness'].default_value-.5)<1e-6 and bs.inputs['Metallic'].default_value==0
 # Actual original mesh and material may be shared by other instances. Copy
 # object mesh data, then append one distinct scoped material. No GLB edit.
 users=orig.users;me=orig.copy();me.name='CG_ONLY_NKB_B_POSTS_FRAME_DATA';obj.data=me
 mat=old.copy();mat.name='CG_ONLY_NKB_B_VERTICAL_POST_COLOR_GRAIN';assert mat.node_tree!=old.node_tree
 me.materials.append(mat);assert len(me.materials)==2 and me.materials[0]==old
 for i in ids:me.polygons[i].material_index=1
 assert tuple(p.material_index for p in orig.polygons)==orig_indices
 assert {p.index for p in me.polygons if p.material_index==1}==set(ids) and all(p.material_index==orig_indices[p.index]for p in me.polygons if p.index not in ids)
 n=next(q for q in mat.node_tree.nodes if q.type=='BSDF_PRINCIPLED');beforeSockets=tuple((q.name,str(vec(q.default_value)))for q in n.inputs if hasattr(q,'default_value'))
 tree=mat.node_tree;g=tree.nodes.new('ShaderNodeNewGeometry');g.name='CG_POST_WORLD_METRES'
 scale=tree.nodes.new('ShaderNodeVectorMath');scale.operation='MULTIPLY';scale.inputs[1].default_value=(125.,125.,5.);scale.name='CG_POST_TRANSVERSE_8MM_LONG_200MM'
 tree.links.new(g.outputs['Position'],scale.inputs[0])
 noise=tree.nodes.new('ShaderNodeTexNoise');noise.name='CG_POST_NONPERIODIC_NOISE';noise.noise_dimensions='3D';noise.inputs['Scale'].default_value=1.;noise.inputs['Detail'].default_value=2.;noise.inputs['Roughness'].default_value=.5;noise.inputs['Distortion'].default_value=0.
 if 'Lacunarity' in noise.inputs:noise.inputs['Lacunarity'].default_value=2.
 tree.links.new(scale.outputs['Vector'],noise.inputs['Vector'])
 bounded=tree.nodes.new('ShaderNodeMapRange');bounded.name='CG_POST_BOUNDED_LINEAR_RGB_MULTIPLIER';bounded.clamp=True;bounded.inputs['From Min'].default_value=0.;bounded.inputs['From Max'].default_value=1.;bounded.inputs['To Min'].default_value=.88;bounded.inputs['To Max'].default_value=1.12
 tree.links.new(noise.outputs['Fac'],bounded.inputs['Value'])
 mix=tree.nodes.new('ShaderNodeMixRGB');mix.name='CG_POST_BASE_RGB_ONLY';mix.blend_type='MULTIPLY';mix.use_clamp=False;mix.inputs[0].default_value=1.;mix.inputs[1].default_value=tuple(bs.inputs['Base Color'].default_value)
 tree.links.new(bounded.outputs['Result'],mix.inputs[2]);tree.links.new(mix.outputs['Color'],n.inputs['Base Color'])
 assert tuple((q.name,str(vec(q.default_value)))for q in n.inputs if hasattr(q,'default_value'))==beforeSockets
 assert n.inputs['Base Color'].is_linked and not any(x.is_linked and x.name in ('Roughness','Metallic','Normal')for x in n.inputs)
 assert mat_signature(old)==orig_material and geometry_signature(obj)==geo and all_nontarget_signature(allobjs,obj)==others
 proof=dict(targetObject=obj.name,targetFaces=ids,targetTriangles=24,sourceMeshUsers=users,copyMeshOnly=True,allGeometryExact=True,nonTargetObjectMaterialGraphExact=True,baseColorOriginal=list(bs.inputs['Base Color'].default_value),roughnessOriginal=.5,metallicOriginal=0.,worldInverseMetres=[125,125,5],nominalScaleMm=[8,8,200],boundedMultiplier=[.88,1.12],noUVOrImage=True,scope='one CG-only base-color modulation of two vertical wood posts, not product color calibration')
 return dict(obj=obj,originalMesh=orig,copiedMesh=me,oldMaterial=old,newMaterial=mat,geo=geo,others=others,oldMaterialSig=orig_material,newMaterialSig=mat_signature(mat),copiedIndices=tuple(p.material_index for p in me.polygons),allobjs=allobjs,proof=proof)
def assert_after(h):
 o=h['obj'];assert o.data==h['copiedMesh'] and geometry_signature(o)==h['geo'] and all_nontarget_signature(h['allobjs'],o)==h['others'] and mat_signature(h['oldMaterial'])==h['oldMaterialSig'] and mat_signature(h['newMaterial'])==h['newMaterialSig'] and tuple(p.material_index for p in o.data.polygons)==h['copiedIndices']
def restore(h):
 assert_after(h);o=h['obj'];o.data=h['originalMesh']
 assert h['copiedMesh'].users==0;bpy.data.meshes.remove(h['copiedMesh'])
 assert h['newMaterial'].users==0;bpy.data.materials.remove(h['newMaterial'])
 assert geometry_signature(o)==h['geo'] and all_nontarget_signature(h['allobjs'],o)==h['others'] and mat_signature(h['oldMaterial'])==h['oldMaterialSig']
