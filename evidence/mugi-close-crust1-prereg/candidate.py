"""Source-only: one generic baton instance, Base Color only. No render."""
import bpy,hashlib,json
TARGET='CG_ONLY_BAKERY_PROP_2_1_1_4'
CONTROLS=('CG_ONLY_BAKERY_PROP_2_1_2_2','CG_ONLY_BAKERY_PROP_2_1_2_4','CG_ONLY_BAKERY_PROP_2_1_2_3')
ROLE='baton';SLOT=1;OLD='CG_PROP_crust_brown'
BASE=(.29,.083,.022,1.);LOW=(.21,.060,.016,1.);HIGH=(.37,.106,.028,1.)
def canon(x):return json.dumps(x,sort_keys=True,ensure_ascii=False,separators=(',',':'))
def snapshot(props):
 meshes={o.data for o in props};mats={s.material for o in props for s in o.material_slots}
 def geom(m):return [m.name,[list(v.co)for v in m.vertices],[[list(p.vertices),p.material_index,p.use_smooth]for p in m.polygons]]
 def material(m):
  return [m.name,list(m.diffuse_color),m.use_nodes,[[n.name,n.bl_idname,[[s.name,list(s.default_value)if hasattr(s.default_value,'__len__')and not isinstance(s.default_value,str)else s.default_value]for s in n.inputs if hasattr(s,'default_value')]]for n in sorted(m.node_tree.nodes,key=lambda n:n.name)],sorted([[l.from_node.name,l.from_socket.name,l.to_node.name,l.to_socket.name]for l in m.node_tree.links])]
 def obj(o):return [o.name,[list(r)for r in o.matrix_world],o.data.name,o.get('scope'),o.get('visualHostReference'),o.get('authoredRole'),o.get('selectableId'),o.get('importedAssetId'),[[s.link,s.material.name]for s in o.material_slots]]
 return {'geometry':sorted([geom(m)for m in meshes],key=lambda v:v[0]),'materials':sorted([material(m)for m in mats],key=lambda v:v[0]),'objects':sorted([obj(o)for o in props],key=lambda v:v[0])}
def digest(state):return hashlib.sha256(canon(state).encode()).hexdigest()
def attach(props):
 assert len(props)==48
 o=next(x for x in props if x.name==TARGET);assert o['authoredRole']==ROLE and o['visualHostReference']=='fixture-fictional-bakery-mugi-20261227-bread-b' and o.get('selectableId')is None and o.get('importedAssetId')is None
 old=o.material_slots[SLOT].material;assert old.name==OLD and o.material_slots[SLOT].link=='DATA'
 n=old.node_tree.nodes['Principled BSDF'];assert all(abs(a-b)<1e-6 for a,b in zip(n.inputs['Base Color'].default_value,BASE)) and not n.inputs['Base Color'].is_linked and abs(n.inputs['Roughness'].default_value-.72)<1e-6 and n.inputs['Emission Strength'].default_value==0.
 A=snapshot(props);m=old.copy();m.name='CG_ONLY_CRUST1_BATON_COLOR_VARIATION'
 nt=m.node_tree;n=nt.nodes['Principled BSDF'];tex=nt.nodes.new('ShaderNodeTexCoord');tex.name='CRUST1 local metres'
 noise=nt.nodes.new('ShaderNodeTexNoise');noise.name='CRUST1 browning field';noise.noise_dimensions='3D';noise.inputs['Scale'].default_value=80.;noise.inputs['Detail'].default_value=1.;noise.inputs['Roughness'].default_value=.5;noise.inputs['Distortion'].default_value=0.
 ramp=nt.nodes.new('ShaderNodeValToRGB');ramp.name='CRUST1 bounded linear reflectance';ramp.color_ramp.interpolation='LINEAR';es=ramp.color_ramp.elements;es[0].position=.15;es[0].color=LOW;es[1].position=.85;es[1].color=HIGH;mid=es.new(.5);mid.color=BASE
 nt.links.new(tex.outputs['Object'],noise.inputs['Vector']);nt.links.new(noise.outputs['Fac'],ramp.inputs['Fac']);nt.links.new(ramp.outputs['Color'],n.inputs['Base Color'])
 o.material_slots[SLOT].link='OBJECT';o.material_slots[SLOT].material=m
 B=snapshot(props);assert B['geometry']==A['geometry']
 expected=json.loads(canon(A['objects']));target=next(x for x in expected if x[0]==TARGET);target[-1][SLOT]=['OBJECT',m.name]
 assert B['objects']==expected and [x for x in B['materials']if x[0]!=m.name]==A['materials'] and len(B['materials'])==len(A['materials'])+1
 assert abs(n.inputs['Roughness'].default_value-.72)<1e-6 and n.inputs['Metallic'].default_value==0 and n.inputs['Emission Strength'].default_value==0
 assert len([l for l in nt.links if l.to_node==n and l.to_socket.name=='Base Color'])==1
 prior=next(x for x in A['materials']if x[0]==OLD);new=next(x for x in B['materials']if x[0]==m.name)
 assert new[1:3]==prior[1:3] and [x for x in new[3]if x[0]in {y[0]for y in prior[3]}]==prior[3]
 assert len(new[3])==len(prior[3])+3 and len(new[4])==len(prior[4])+3 and all(x in new[4]for x in prior[4])
 return o,m,A,{'A0SnapshotSHA':digest(A),'BSnapshotSHA':digest(B),'target':TARGET,'slot':SLOT,'original':OLD,'new':m.name,'baseColor':BASE,'lowColor':LOW,'highColor':HIGH,'noiseScalePerLocalM':80,'normalRoughnessGeometryUnchanged':True}
def detach(props,state):
 o,m,A,_=state;o.material_slots[SLOT].material=bpy.data.materials[OLD];o.material_slots[SLOT].link='DATA';assert o.material_slots[SLOT].material.name==OLD and m.users==0
 bpy.data.materials.remove(m);assert snapshot(props)==A
