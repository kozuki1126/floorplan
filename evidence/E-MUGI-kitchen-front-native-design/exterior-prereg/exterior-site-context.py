"""KPA2 EX1 context actual realization; exact prior geometry roles, no source edits."""
import bpy,itertools,math,json,hashlib
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
def req(ok,why):
 if not ok:raise ValueError(why)
def lin(c):return c/12.92 if c<=.04045 else ((c+.055)/1.055)**2.4

def pos(p):return (p[0]/1000,-p[2]/1000,p[1]/1000)

def make_mesh(role,parts,shape):
 verts=[];faces=[]
 for lo,hi in parts:
  i=len(verts);x,y,z=lo;X,Y,Z=hi
  if shape=="plane":
   verts += [pos(p) for p in [(x,y,z),(x,y,Z),(X,y,Z),(X,y,z)]]
   faces += [[i+j for j in (0,1,2,3)]]
  else:
   verts += [pos(p) for p in [(x,y,z),(X,y,z),(X,Y,z),(x,Y,z),(x,y,Z),(X,y,Z),(X,Y,Z),(x,Y,Z)]]
   faces += [[i+j for j in f] for f in [(0,1,5,4),(3,7,6,2),(0,3,2,1),(4,5,6,7),(0,4,7,3),(1,2,6,5)]]
 mesh=bpy.data.meshes.new("KPA2_EX1_"+role+"__mesh")
 mesh.from_pydata(verts,[],faces);mesh.update();mesh.calc_loop_triangles()
 return mesh

def mmbounds(vertices):
 # Reverse actual Blender world realization to source glTF mm.
 q=[(v[0]*1000,v[2]*1000,-v[1]*1000) for v in vertices]
 return [[min(v[i] for v in q) for i in range(3)],[max(v[i] for v in q) for i in range(3)]]

def overlap(a,b):return [min(a[1][i],b[1][i])-max(a[0][i],b[0][i]) for i in range(3)]


def realize(imported,descriptor):
 req(len(descriptor['roles'])==6 and descriptor['geometryBudget']['triangles']==74,"context schema")
 col=bpy.data.collections.new("KPA2_EX1_FICTIONAL_CG_ONLY");bpy.context.scene.collection.children.link(col);objs=[]
 for row in descriptor['roles']:
  role=row['role'];name="KPA2_EX1_"+role
  req(bpy.data.objects.get(name) is None and bpy.data.materials.get(name+"__mat") is None,"name collision")
  mesh=make_mesh(role,row["boundsMm"],row["shape"]);o=bpy.data.objects.new(name,mesh);col.objects.link(o)
  o["presentationContextOnly"]=True;o["sourceRole"]=role
  mat=bpy.data.materials.new(name+"__mat");mat.use_nodes=True;p=mat.node_tree.nodes.get("Principled BSDF");m=row["materialInheritedFromB1"]
  rgb=tuple(lin(int(m["baseColorSRGB"][i:i+2],16)/255) for i in (1,3,5))
  p.inputs["Base Color"].default_value=(*rgb,1);p.inputs["Metallic"].default_value=m["metalness"];p.inputs["Roughness"].default_value=m["roughness"]
  mat.diffuse_color=(*rgb,1);mat["sourceEnvMapIntensityReference"]=m["sourceEnvMapIntensity"];mesh.materials.append(mat);objs.append(o)
 bpy.context.view_layer.update()
 req(len(objs)==6 and len(col.objects)==6,"context 6")
 sourceBounds=[(o.name,mmbounds([o.matrix_world@v.co for v in o.data.vertices])) for o in imported if o.type=="MESH"]
 req(len(sourceBounds)==1104,"actual E KPA2 source mesh-bearing node count")
 floors=[b for n,b in sourceBounds if n=="Shell_Floor"];req(len(floors)==1,"source floor")
 floor=floors[0];req(all(abs(a-b)<.01 for a,b in zip(floor[0]+floor[1],[-4500,-160,-5750,4500,0,5750])),"actual slab")
 boxparts=[];contextRows=[]
 for o,row in zip(objs,descriptor['roles']):
  mesh=o.data;num=4 if row["shape"]=="plane" else 8
  req(len(mesh.vertices)==num*len(row["boundsMm"]),"actual context vertices");parts=[]
  for j,b in enumerate(row["boundsMm"]):
   q=mmbounds([o.matrix_world@mesh.vertices[k].co for k in range(j*num,(j+1)*num)])
   req(all(abs(a-b)<.01 for a,b in zip(q[0]+q[1],b[0]+b[1])),"context actual exact position numeric .01mm")
   parts.append(q)
   if num==8:boxparts.append((row["role"],q))
  req(len(mesh.materials)==1 and mesh.materials[0].name==o.name+"__mat","context material identity")
  mesh.calc_loop_triangles();p=mesh.materials[0].node_tree.nodes.get("Principled BSDF");m=row["materialInheritedFromB1"];rgb=tuple(lin(int(m["baseColorSRGB"][i:i+2],16)/255) for i in (1,3,5))
  req(all(abs(a-b)<1e-6 for a,b in zip(p.inputs["Base Color"].default_value,(*rgb,1))) and abs(p.inputs["Roughness"].default_value-m["roughness"])<1e-6 and abs(p.inputs["Metallic"].default_value-m["metalness"])<1e-6,"context PBR source readback")
  req(not o.hide_render and not o.hide_viewport and (not hasattr(o,"visible_shadow") or o.visible_shadow),"context render/shadow visible")
  if row["shape"]=="plane":req(all(t.normal.z>.9999 for t in mesh.loop_triangles),"ground normals")
  else:req(all(abs(p.normal.x)+abs(p.normal.y)+abs(p.normal.z)>.9999 for p in mesh.polygons),"box normals")
  contextRows.append(dict(role=row["role"],actualPartsMm=parts,triangles=len(mesh.loop_triangles),material=mesh.materials[0].name,actualLinearBaseColor=list(p.inputs["Base Color"].default_value),actualRoughness=p.inputs["Roughness"].default_value,actualMetallic=p.inputs["Metallic"].default_value,shadowVisibility=True))
 contacts=[]
 for n,s in sourceBounds:
  for role,q in boxparts:
   o=overlap(s,q)
   if all(x>0 for x in o):
    allowed=n=="Shell_Floor" and ((role=="site-apron" and o[1]<.01) or (role in ("sidewalk","entrance-approach") and o[2]<.01))
    req(allowed,("source penetrating context",n,role,o));contacts.append([n,role,o])
 req(all(not all(x>0 for x in overlap(a[1],b[1])) for a,b in itertools.combinations(boxparts,2)),"site solid overlap")
 req(sum(r["triangles"] for r in contextRows)==74 and len({o.data.materials[0].name for o in objs})==6,"context count")
 apron=next(q for r,q in boxparts if r=="site-apron");approach=next(q for r,q in boxparts if r=="entrance-approach")
 contact=[floor[0][1]-apron[1][1],approach[0][2]-floor[1][2]]
 req(all(abs(v)<.01 for v in contact),"slab seam")
 return objs,{"actualContext":contextRows,"sourceAabbPairChecks":len(sourceBounds)*len(boxparts),"numericDeclaredSeamOverlapsOnly":contacts,"signedSlabSupportAndApproachGapMm":contact}
