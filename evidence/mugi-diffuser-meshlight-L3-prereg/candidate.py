"""MESH-L1: source-only explicit presentation lighting representation, no render."""
import bpy,hashlib,json,math,struct
from pathlib import Path
from mathutils import Vector
P=Path(__file__).resolve().parent;BASE=Path('/tmp/mugi-diffuser-meshlight-prereg')
PROBE=Path('/tmp/mugi-diffuser-meshlight-L3-probe-actual.json')
assert hashlib.sha256(PROBE.read_bytes()).hexdigest()=='32dc9d3e97e0bc8854227b27c2605a89d2257689950a99c5567f3b36ad6b0c56'
V=json.loads(PROBE.read_text());assert V['terminal']=='PASS_ACTUAL_GLTF_IMPORTED_EFFECTIVE_OFF_SOCKET_EXACT'and all(V['gates'].values())
R=json.loads((BASE/'source-receipt.json').read_text())
MATERIAL='Milky polycarbonate inactive diffuser'
def canon(x):return json.dumps(x,sort_keys=True,ensure_ascii=False,separators=(',',':'))
def geometry_digest(imported):
 h=hashlib.sha256()
 for o in sorted(imported,key=lambda x:x.name):
  h.update(canon([o.name,o.type,[list(x)for x in o.matrix_world],o.hide_render]).encode())
  if o.type=='MESH':
   m=o.data;h.update(canon([m.name,[[s.material.name,s.link]for s in o.material_slots]]).encode())
   for v in m.vertices:h.update(struct.pack('<3d',*v.co))
   for p in m.polygons:h.update(canon([list(p.vertices),p.material_index,p.use_smooth]).encode())
 return h.hexdigest()
def material_snapshot(imported):
 mats={s.material for o in imported if o.type=='MESH'for s in o.material_slots if s.material}
 def value(v):
  if hasattr(v,'__len__') and not isinstance(v,str):return list(v)
  return v
 return {m.name:{'base':[m.name,m.use_nodes,list(m.diffuse_color),m.cycles.emission_sampling],'nodes':{n.name:[n.bl_idname,[[s.name,value(s.default_value)]for s in n.inputs if hasattr(s,'default_value')],getattr(getattr(n,'image',None),'name',None)]for n in sorted(m.node_tree.nodes,key=lambda x:x.name)}if m.node_tree else{},'links':sorted([[l.from_node.name,l.from_socket.name,l.to_node.name,l.to_socket.name]for l in m.node_tree.links])if m.node_tree else[]}for m in mats}
def light_snapshot(scene):
 return {o.name:[o.type,[list(x)for x in o.matrix_world],o.hide_render,o.data.energy,list(o.data.color),o.data.shape,o.data.size,o.data.size_y,float(o.data.spread),bool(o.data.use_nodes),bool(o.data.use_shadow),bool(o.data.cycles.use_multiple_importance_sampling),bool(o.data.cycles.is_portal),'Cycles4.3.2 implicit normalize true']for o in scene.objects if o.type=='LIGHT'}
def attach(scene,imported,ancestor):
 assert bpy.app.version_string=='4.3.2' and R['terminal']=='PASS_STATIC_DIFFUSER_SOURCE_ROLE_AND_RADIANCE_MODEL_ONLY'
 mat=bpy.data.materials.get(MATERIAL);assert mat is not None and mat.use_nodes
 owners={x['owner']for x in R['users']};diff=[o for o in imported if o.type=='MESH'and any(s.material==mat for s in o.material_slots)]
 assert len(diff)==12 and {ancestor(o,'selectableId')for o in diff}==owners and all(len(o.material_slots)==1 and o.material_slots[0].material==mat for o in diff)
 assert {o.name for o in scene.objects if o.type=='MESH'and any(s.material==mat for s in o.material_slots)}=={o.name for o in diff}
 stats=[]
 for o in sorted(diff,key=lambda x:x.name):
  o.data.calc_loop_triangles();assert len(o.data.loop_triangles)==212
  area=0.;count=0
  for t in o.data.loop_triangles:
   a,b,c=[o.matrix_world@o.data.vertices[i].co for i in t.vertices];v=(b-a).cross(c-a)
   if -v.normalized().z>.5:count+=1;area+=v.length/2
  assert count==112 and abs(area-R['emittingAreaM2Each'])<1e-6
  stats.append({'owner':ancestor(o,'selectableId'),'triangleCount':212,'emittingTriangles':count,'areaM2':area})
 geom=geometry_digest(imported);base=material_snapshot(imported);rig=light_snapshot(scene)
 proxies=[o for o in scene.objects if o.type=='LIGHT'and o.name.startswith('PRESENTATION_ONLY__')]
 assert len(proxies)==12 and {o.name.removeprefix('PRESENTATION_ONLY__')for o in proxies}==owners and len(rig)==15
 for o in proxies:
  q=o.data;assert q.energy==36 and list(q.color)==[1,1,1]and q.shape=='RECTANGLE'and abs(q.size-1.21)<1e-6 and abs(q.size_y-.076)<1e-6 and not q.use_nodes and q.use_shadow and not q.cycles.is_portal and abs(q.spread-math.pi)<1e-6
 nt=mat.node_tree;n=nt.nodes['Principled BSDF'];ec=n.inputs['Emission Color'];es=n.inputs['Emission Strength']
 assert not ec.is_linked and not es.is_linked and list(ec.default_value)==V['emissionColor']==[1.,1.,1.,1.] and float(es.default_value)==V['emissionStrength']==0. and [float(x)*float(es.default_value)for x in ec.default_value[:3]]==V['effectiveRGB']==[0.,0.,0.]
 assert mat.cycles.emission_sampling==V['emissionSampling']=='AUTO' and list(n.inputs['Base Color'].default_value)==V['baseColor'] and float(n.inputs['Roughness'].default_value)==V['roughness'] and float(n.inputs['Metallic'].default_value)==V['metallic']
 assert sorted([[l.from_node.name,l.from_socket.name,l.to_node.name,l.to_socket.name]for l in nt.links])==V['links']
 old=(tuple(ec.default_value),float(es.default_value),mat.cycles.emission_sampling)
 ec.default_value=(1.,1.,1.,1.);mat.cycles.emission_sampling='FRONT'
 g=nt.nodes.new('ShaderNodeNewGeometry');g.name='MESH_L1 geometric normal and side'
 dot=nt.nodes.new('ShaderNodeVectorMath');dot.name='MESH_L1 world down dot';dot.operation='DOT_PRODUCT';dot.inputs[1].default_value=(0,0,-1)
 mask=nt.nodes.new('ShaderNodeMath');mask.name='MESH_L1 outward down face predicate';mask.operation='GREATER_THAN';mask.inputs[1].default_value=.5
 front=nt.nodes.new('ShaderNodeMath');front.name='MESH_L1 front side only';front.operation='SUBTRACT';front.inputs[0].default_value=1
 mul=nt.nodes.new('ShaderNodeMath');mul.name='MESH_L1 mask product';mul.operation='MULTIPLY'
 scale=nt.nodes.new('ShaderNodeMath');scale.name='MESH_L1 matched nominal radiance';scale.operation='MULTIPLY';scale.inputs[1].default_value=R['candidateMeshRadianceNominal']
 nt.links.new(g.outputs['True Normal'],dot.inputs[0]);nt.links.new(dot.outputs['Value'],mask.inputs[0]);nt.links.new(g.outputs['Backfacing'],front.inputs[1]);nt.links.new(mask.outputs[0],mul.inputs[0]);nt.links.new(front.outputs[0],mul.inputs[1]);nt.links.new(mul.outputs[0],scale.inputs[0]);nt.links.new(scale.outputs[0],es)
 for o in proxies:o.data.energy=0.
 assert geometry_digest(imported)==geom
 B=material_snapshot(imported);assert all(B[k]==base[k]for k in base if k!=MATERIAL)
 a,b=base[MATERIAL],B[MATERIAL];assert a['base'][:3]==b['base'][:3]and b['base'][3]=='FRONT'
 for key,q in a['nodes'].items():
  if key!='Principled BSDF':assert q==b['nodes'][key]
  else:
   assert q[0]==b['nodes'][key][0]and all(x==y for x,y in zip(q[1],b['nodes'][key][1])if x[0]!='Emission Color')
 assert len(b['nodes'])==len(a['nodes'])+6 and len(b['links'])==len(a['links'])+7 and all(x in b['links']for x in a['links'])
 L=light_snapshot(scene)
 for k,v in rig.items():assert L[k]==([*v[:3],0.,*v[4:]]if k.startswith('PRESENTATION_ONLY__')else v)
 return mat,old,(g,dot,mask,front,mul,scale),proxies,geom,base,rig,{'geometrySHA':geom,'nativeMaterialIdentity':mat.name,'sourceDiffuserStats':stats,'sourceAreaProxyPowerOld':432,'oldProxyPowerAfter':0,'nominalMeshFrontFlux':432,'nominalRadiance':R['candidateMeshRadianceNominal'],'noDoubleCount':True,'cameraOnly':False,'nativeSourceGLBOffUnchanged':True,'otherMaterialsExact':True,'actualProbeSHA':hashlib.sha256(PROBE.read_bytes()).hexdigest(),'originalOffSocketColor':list(old[0]),'originalOffSocketStrength':old[1],'originalOffEffectiveRGB':[x*old[1]for x in old[0][:3]]}
def detach(scene,imported,state):
 mat,old,nodes,proxies,geom,base,rig,_=state;nt=mat.node_tree;n=nt.nodes['Principled BSDF']
 for x in nodes:nt.nodes.remove(x)
 n.inputs['Emission Color'].default_value=old[0];n.inputs['Emission Strength'].default_value=old[1];mat.cycles.emission_sampling=old[2]
 for o in proxies:o.data.energy=36.
 assert geometry_digest(imported)==geom and material_snapshot(imported)==base and light_snapshot(scene)==rig
