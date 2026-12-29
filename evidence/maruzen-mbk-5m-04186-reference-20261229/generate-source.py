"""Source 04186 MBK-5M closed/static empty stand reference; dimensional model, not structural design.
All undocumented detail is a drawing-relative proxy documented in source.json. Not global scaling; depth members and feet have explicit source-specific coordinates.
No oven assembly, no tray load, no fit or mounting claim."""
import bpy,sys,pathlib,json,math
from mathutils import Vector
import bmesh
p=pathlib.Path(sys.argv[sys.argv.index('--')+1]);src=json.load(open('/tmp/mbk5m-ref/source.json'));assert src['identity'].startswith('MARUZEN MBK-5M') and src['sourceDrawing']['number']=='04186';assert src['sourceDrawing']['nominalMm']==[700,800,850]
p.mkdir(parents=True,exist_ok=True)
def mm(x):return x/1000
def material(name,color,metal,rough):
 m=bpy.data.materials.new(name);m.use_nodes=True;p=m.node_tree.nodes.get('Principled BSDF');p.inputs['Base Color'].default_value=(*color,1);p.inputs['Metallic'].default_value=metal;p.inputs['Roughness'].default_value=rough; m.diffuse_color=(*color,1);return m
def box(name,c,d,m,role):
 bpy.ops.mesh.primitive_cube_add(size=1,location=tuple(map(mm,c)));o=bpy.context.object;o.name=name;o.dimensions=tuple(map(mm,d));bpy.ops.object.transform_apply(location=False,rotation=False,scale=True);o.data.materials.append(m);o['partRole']=role
def frustum(name,x,y,z0,z1,r0,r1,N,m,role):
 bpy.ops.mesh.primitive_cone_add(vertices=N,radius1=mm(r0),radius2=mm(r1),depth=mm(z1-z0),location=(mm(x),mm(y),mm((z0+z1)/2)),end_fill_type='NGON')
 o=bpy.context.object;o.name=name;o.data.materials.append(m);o['partRole']=role
def solid_mesh(name,vertices,faces,mat,role):
 mesh=bpy.data.meshes.new(name);mesh.from_pydata([tuple(map(mm,v)) for v in vertices],[],faces);mesh.update()
 b=bmesh.new();b.from_mesh(mesh);bmesh.ops.recalc_face_normals(b,faces=b.faces);b.to_mesh(mesh);b.free()
 obj=bpy.data.objects.new(name,mesh);bpy.context.scene.collection.objects.link(obj);obj.data.materials.append(mat);obj['partRole']=role
def top_cap(mat):
 # Closed shell geometry, open underside cavity; exactly 1.2 mm material and 40 mm envelope.
 def ring(rx,ry,z):return [(-rx,-ry,z),(rx,-ry,z),(rx,ry,z),(-rx,ry,z)]
 vs=ring(350,400,810)+ring(350,400,850)+ring(348.8,398.8,810)+ring(348.8,398.8,848.8)
 faces=[(4,5,6,7),(15,14,13,12)]
 for i in range(4):
  j=(i+1)%4;faces.extend([(i,j,j+4,i+4),(i+8,i+12,j+12,j+8),(i,i+8,j+8,j)])
 solid_mesh('formed_top_cap_t1p2_exact40mm',vs,faces,mat,'top')
def rail_angle(name,sideX,sign,z,mat):
 # Uniform t1.2 L section; continuous extruded closed material, not two edge-touching cubes.
 sec=[(0,-1.2),(45,-1.2),(45,0),(1.2,0),(1.2,18.8),(0,18.8)]
 vs=[(sideX+sign*x,y,z+h) for y in (-370,350) for x,h in sec]
 faces=[tuple(range(6)),tuple(range(11,5,-1))]
 for i in range(6):j=(i+1)%6;faces.append((i,j,j+6,i+6))
 solid_mesh(name,vs,faces,mat,'rail_angle')
def run(lod,N):
 bpy.ops.wm.read_factory_settings(use_empty=True)
 mtop=material('SUS430_No4_top_reference',(.56,.59,.61),.78,.34)
 mbody=material('SUS430_No4_body_reference',(.56,.59,.61),.78,.34)
 minner=material('SUS430_inner_reference',(.39,.42,.44),.78,.40)
 mrail=material('SUS430_rail_1p2mm_reference',(.56,.59,.61),.84,.33)
 mfoot=material('SUS304_adjuster_reference',(.40,.42,.44),.84,.37)
 # Independent 04186 700x800 formed cap, source t1.2 unchanged; shared fabrication logic, no geometry scaling.
 top_cap(mtop)
 # Body's full height 660 spans FL150-810; source side/front inset is estimated from drawing.
 for v in [-1,1]:
  box(f'body_outer_side_{v}',(v*349.5,6,480),(1.0,788,660),mbody,'body')
 box('body_rear_skin',(0,399.5,480),(697.9,1.0,660),mbody,'body')
 box('body_left_front_lintel',(-322.975,-387.5,480),(51.95,1.0,660),mbody,'body')
 box('body_right_closed_fascia',(237.475,-387.5,480),(222.95,1.0,660),mbody,'body')
 # Opening x=-296...+126 (inferred), with inner side panels not source-certified.
 box('rack_left_inner_panel',(-296.5,5.5,480),(1.0,786,660),minner,'body')
 box('rack_right_inner_partition',(126.5,5.5,480),(1.0,786,660),minner,'body')
 box('bottom_skin_t1p2',(0,5.5,150.6),(698,786,1.2),minner,'bottom')
 # Paired open-angle rails, each horizontal45 x inferred720 x1.2; 7 stages, exact pitch85.
 # Vertical leg is t1.2 x inferred720 x18.8, joins horizontal lip at its lower edge. FL220 inferred.
 for k in range(7):
  z=220+85*k
  for v,sideX in [('left',-296),('right',126)]:
   sign=1 if v=='left' else -1
   rail_angle(f'rail_{k+1:02d}_{v}_continuous_angle',sideX,sign,z,mrail)
 # Feet are tapered drawing-relative proportions; exact source centers and 150mm height.
 for x in [-298,298]:
  for y in [-334,348]:
   frustum(f'foot_body_{x}_{y}',x,y,24,150,17.5,38,N,mfoot,'foot_body')
   frustum(f'foot_adjust_stem_{x}_{y}',x,y,8,24,10,10,N,mfoot,'foot_stem')
   frustum(f'foot_floor_pad_{x}_{y}',x,y,0,8,18,18,N,mfoot,'foot_pad')
 # Raw semantic part list before export. Material batches keep independent mesh components.
 rows=[]
 for ob in sorted(bpy.context.scene.objects,key=lambda o:o.name):
  if ob.type!='MESH':continue
  v=[ob.matrix_world@a.co for a in ob.data.vertices];rows.append({'name':ob.name,'role':ob['partRole'],'boundsMm':[[min(q[i]for q in v)*1000,max(q[i]for q in v)*1000]for i in range(3)]})
 (p/(lod+'-parts.json')).write_text(json.dumps(rows,indent=2)+'\n')
 for m in [mtop,mbody,minner,mrail,mfoot]:
  obs=[o for o in bpy.context.scene.objects if o.type=='MESH' and o.data.materials and o.data.materials[0]==m]
  bpy.ops.object.select_all(action='DESELECT')
  for o in obs:o.select_set(True)
  bpy.context.view_layer.objects.active=obs[0];bpy.ops.object.join();bpy.context.object.name=m.name
 bpy.ops.object.select_all(action='DESELECT')
 root='maruzen-mbk-5m-04186-empty-stand-reference-UNADOPTED-'+lod
 bpy.ops.wm.save_as_mainfile(filepath=str(p/(root+'.blend')))
 bpy.ops.export_scene.gltf(filepath=str(p/(root+'.glb')),export_format='GLB',export_apply=True,export_extras=False)
for lod,n in [('near',24),('mid',12),('far',8)]:run(lod,n)
