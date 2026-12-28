#!/usr/bin/env python3
"""Independent FOS double 9999-8181rk1512 reference; Blender only. No registry."""
import bpy, sys, json, math
from pathlib import Path
from mathutils import Vector
ARGS=sys.argv[sys.argv.index("--")+1:]
assert len(ARGS)==1
out=Path(ARGS[0]).resolve(); out.mkdir(parents=True,exist_ok=False)
SKU='9999-8181rk1512'
ROLES={'frame':(0.74,0.74,0.72),'panel':(0.83,0.83,0.81),'deck':(0.81,0.81,0.79),'bracket':(0.69,0.69,0.67),'rail':(0.55,0.55,0.53)}
# Linear display-proxy colour, no source texture or literal paint match.
def build(lod):
 bpy.ops.object.select_all(action='SELECT'); bpy.ops.object.delete(use_global=False)
 for mat in list(bpy.data.materials):
  if not mat.users: bpy.data.materials.remove(mat)
 parts={r:[] for r in ROLES}
 def prism(name,role,x0,x1,poly):
  # A closed polygon extruded along x; independently outward orient each face.
  vertices=[(x,y,z) for x in (x0,x1) for y,z in poly]; n=len(poly)
  faces=[list(range(n)),list(range(n,2*n))]+[[i,(i+1)%n,(i+1)%n+n,i+n] for i in range(n)]
  avg=Vector(tuple(sum(v[i] for v in vertices)/len(vertices) for i in range(3)))
  for f in faces:
   a,b,c=(Vector(vertices[i]) for i in f[:3]); mid=sum((Vector(vertices[i]) for i in f),Vector((0,0,0)))/len(f)
   if (b-a).cross(c-a).dot(mid-avg)<0:f.reverse()
  parts[role].append((name,vertices,faces))
 def box(name,role,x0,x1,y0,y1,z0,z1):
  assert x1>x0 and y1>y0 and z1>z0
  prism(name,role,x0,x1,[(y0,z0),(y1,z0),(y1,z1),(y0,z1)])
 def side_box(s,name,role,x0,x1,y0,y1,z0,z1):
  a,b=sorted((s*y0,s*y1));box(name,role,x0,x1,a,b,z0,z1)
 for x in (-590,590): box('upright','frame',x-10,x+10,-30,30,0,1500)
 # Pair of abstract closed opposed foot connectors, not mount interfaces.
 for x in (-560,560):box('double_joint_proxy','frame',x-9,x+9,-28,28,12,35)
 box('fixing_cover_proxy','frame',-550,550,-18,18,54,65)
 for x in (-560,560):box('joint_cover_proxy','frame',x-9,x+9,-16,16,36,52)
 for s in (-1,1):
  # panel height/positions illustrative, count from the exact set. Far retains skins only.
  if lod=='far':
   side_box(s,'back_skin','panel',-579,579,20,24,100.5,1499.5)
  else:
   h=100
   for k,t in enumerate((200,300,300,300,300)):
    side_box(s,'panel_'+str(k),'panel',-579,579,20,24,h+.5,h+t-.5);h+=t
  side_box(s,'base1190x410','deck',-595,595,30,440,80,100)
  side_box(s,'fascia_proxy','frame',-595,595,432,440,15,79.5)
  for h in (650,1200):
   side_box(s,'upper1190x360','deck',-595,595,30,390,h-18,h)
   for x in (-540,540):
    if lod=='near':
     poly=[(s*y,z) for y,z in [(35,h-80),(380,h-26),(380,h-18.5),(35,h-18.5)]]
     prism('taper_support_proxy','bracket',x-2,x+2,poly)
    else: side_box(s,'support_proxy','bracket',x-2,x+2,35,380,h-80,h-18.5)
  for h,d in ((100,440),(650,390),(1200,390)):
   if lod=='near':
    poly=[(s*y,z) for y,z in [(d-5,h+.5),(d,h+.5),(d,h+9),(d-1,h+13),(d-5,h+13)]]
    prism('price_rail_proxy','rail',-590,590,poly)
   else: side_box(s,'price_rail_proxy','rail',-590,590,d-5,d,h+.5,h+13)
 root=bpy.data.objects.new('FOS_DOUBLE_REFERENCE_9999-8181rk1512',None);bpy.context.collection.objects.link(root)
 root['sku']=SKU;root['scope']='catalogue nominal reference; no mounting, load, adjustment or support verified';root['lod']=lod
 root['nominalMm']=[1200,880,1500]
 for role,rows in parts.items():
  coords=[]; faces=[]
  for _,v,f in rows:
   n=len(coords);coords.extend([(x*.001,y*.001,z*.001) for x,y,z in v]);faces.extend([[i+n for i in p] for p in f])
  mesh=bpy.data.meshes.new(role);mesh.from_pydata(coords,[],faces);mesh.update()
  ob=bpy.data.objects.new(role,mesh);bpy.context.collection.objects.link(ob);ob.parent=root
  ob['role']=role;ob['componentNamesJSON']=json.dumps([p[0] for p in rows],separators=(',',':'));ob['sourceSKU']=SKU
  mat=bpy.data.materials.new('fos_white_'+role);mat.diffuse_color=(*ROLES[role],1);mat.use_nodes=True
  bs=mat.node_tree.nodes.get('Principled BSDF');bs.inputs['Base Color'].default_value=(*ROLES[role],1);bs.inputs['Metallic'].default_value=.08;bs.inputs['Roughness'].default_value=.42
  mesh.materials.append(mat)
  for p in mesh.polygons:p.use_smooth=False
 bpy.ops.wm.save_as_mainfile(filepath=str(out/('fos-double-'+lod+'.blend')))
 bpy.ops.export_scene.gltf(filepath=str(out/('fos-double-'+lod+'.glb')), export_format='GLB', export_extras=True, export_yup=True, export_materials='EXPORT',export_texcoords=False,export_normals=True)
for lod in ('near','mid','far'):build(lod)
