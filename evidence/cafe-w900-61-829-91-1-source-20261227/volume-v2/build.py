# SPDX-License-Identifier: MIT
# Independent closed flat W900 product reconstruction from official exact SKU facts.
# Blender not run until parent grant. No existing SKU geometry scaling or source images.
import bpy,bmesh,math,os,sys
from math import cos,sin,pi
OUT=sys.argv[sys.argv.index('--')+1]; assert not os.path.exists(OUT);os.makedirs(OUT)
ID='storeexpress-61-829-91-1-white-flat-open-w900-h900-reference'
MAT={'White_coated_wood':((.81,.82,.80,1),.02,.60),'White_melamine':((.88,.88,.85,1),.02,.38),'Dark_static_markers':((.018,.020,.019,1),.05,.65),'Satin_hardware':((.50,.52,.53,1),.75,.32),'White_adjuster':((.65,.67,.63,1),.03,.58)}
class Batch:
 def __init__(self):self.v=[];self.f=[]
 def add(self,v,f):
  k=len(self.v);self.v.extend(tuple(float(x)*.001 for x in p) for p in v);self.f.extend(tuple(k+i for i in face) for face in f)
def build(lod):
 bpy.ops.wm.read_factory_settings(use_empty=True)
 near=lod=='near';far=lod=='far';g={k:Batch()for k in MAT};W,T,D,S,A=MAT.keys()
 def box(m,x0,x1,y0,y1,z0,z1):
  assert x1>x0 and y1>y0 and z1>z0
  v=[(x0,y0,z0),(x1,y0,z0),(x1,y1,z0),(x0,y1,z0),(x0,y0,z1),(x1,y0,z1),(x1,y1,z1),(x0,y1,z1)]
  g[m].add(v,[(0,3,2,1),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7),(4,5,6,7)])
 def cyl(m,axis,lo,hi,u0,v0,r,n):
  assert hi>lo and r>0
  def point(z,u,v):
   if axis=='z':return u,v,z
   if axis=='x':return z,u,v
   if axis=='y':return v,z,u
   raise ValueError(axis)
  vs=[point(z,u0+r*cos(2*pi*i/n),v0+r*sin(2*pi*i/n))for z in (lo,hi)for i in range(n)]
  vs.extend([point(lo,u0,v0),point(hi,u0,v0)])
  faces=[(i,(i+1)%n,(i+1)%n+n,i+n)for i in range(n)]+[(2*n,(i+1)%n,i)for i in range(n)]+[(2*n+1,i+n,(i+1)%n+n)for i in range(n)]
  g[m].add(vs,faces)
 # Exact top thickness30 and W900 D600. Two source-observed top caps with estimated
 # diameter/positions, cut separately; no upper smalltop, no support approval.
 bpy.ops.mesh.primitive_cube_add(size=1,location=(0,0,.885));top=bpy.context.object;top.dimensions=(.9,.6,.03)
 bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
 n={'near':24,'mid':12,'far':8}[lod]
 for x in (-.397,.397):
  bpy.ops.mesh.primitive_cylinder_add(vertices=n,radius=.015,depth=.06,location=(x,.250,.885))
  cut=bpy.context.object;bpy.context.view_layer.objects.active=top
  mod=top.modifiers.new('Static cable-cap seat','BOOLEAN');mod.operation='DIFFERENCE';mod.solver='EXACT';mod.object=cut
  bpy.ops.object.modifier_apply(modifier=mod.name);bpy.data.objects.remove(cut,do_unlink=True)
 g[T].add([tuple(v*1000 for v in (top.matrix_world@x.co))for x in top.data.vertices],[tuple(p.vertices)for p in top.data.polygons])
 bpy.data.objects.remove(top,do_unlink=True)
 for x in (-397,397):
  cyl(A,'z',898.4,899.8,x,250,14.7,n)
  box(D,x-4,x+4,248,252,899.8,899.95)
 # Plinth assembly W894 D556 H70 (outer assembly includes inferred inset feet).
 # 4mm skirt gap is illustrative, no adjuster projection/range claim.
 box(W,-447,447,-278,-260,4,70);box(W,-447,447,260,278,4,70)
 for x0,x1 in [(-447,-429),(429,447)]:box(W,x0,x1,-259.8,259.8,4,70)
 for x in (-405,405):
  for y in (-237,237):
   cyl(A,'z',0,11.8,x,y,14,12 if near else 8 if not far else 4)
   if not far:cyl(S,'z',12,45,x,y,5,8 if near else 6)
 # Published storage855 wide, 577 deep, 647 high. Vertical datum FL90..737
 # is independent estimate derived from source drawing, not an extra dimension claim.
 box(W,-427.3,427.3,-300,276.8,70.2,90)
 for x0,x1 in [(-450,-427.5),(427.5,450)]:box(W,x0,x1,-300,276.8,70.2,869.8)
 box(W,-450,450,277,300,70.2,869.8)
 # Fixed drawer underside band, not movable shelf, no lower divider.
 box(W,-427.3,427.3,-300,276.8,737,757)
 box(W,-9.5,9.5,-279.8,160,757.2,869.8)
 # Closed drawer fronts exterior guessed from exact source front drawing.
 # Published drawer interior355x375x77 documented, but slides/inside not modeled.
 box(W,-426,-1.5,-298,-280,759,868.5);box(W,1.5,426,-298,-280,759,868.5)
 # Staff front -Y, staff's right +X. Lock/keyway independent static cue.
 cyl(S,'y',-299.35,-298.2,814,205,6,12 if near else 8 if not far else 6)
 cyl(D,'y',-299.6,-299.45,814,205,2.2,8 if near else 6 if not far else 4)
 # Single right-side bottom grommet visible in the exact open staff photo.
 cyl(D,'z',90.2,90.8,355,225,12,12 if near else 8 if not far else 6)
 # Published hole count/pitch; position/count of rows inferred. Static markers,
 # not physical bores or supporting shelves. Far omits small marks.
 if not far:
  for x0,x1 in [(-427.4,-427.2),(427.2,427.4)]:
   for y in (-245,225):
    for q in range(9):cyl(D,'x',x0,x1,y,130+q*60,1.6,8 if near else 4)
 # Material batches remain editable; validate individual components structurally.
 for key,bat in g.items():
  assert bat.f, key
  mat=bpy.data.materials.new(key);mat.diffuse_color=MAT[key][0];mat.use_nodes=True
  bs=mat.node_tree.nodes.get('Principled BSDF');bs.inputs['Base Color'].default_value=MAT[key][0];bs.inputs['Metallic'].default_value=MAT[key][1];bs.inputs['Roughness'].default_value=MAT[key][2]
  mesh=bpy.data.meshes.new(key);mesh.from_pydata(bat.v,[],bat.f);mesh.update();assert not mesh.validate(verbose=False,clean_customdata=False),key
  bm=bmesh.new();bm.from_mesh(mesh);bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces));assert all(e.is_manifold and e.is_contiguous for e in bm.edges), (key,'non-manifold or inconsistent winding edge')
  seen=set();marker_count=0;marker_volumes=[]
  for seed in bm.faces:
   if seed in seen:continue
   component=set();stack=[seed]
   while stack:
    f=stack.pop()
    if f in component:continue
    component.add(f);stack.extend(q for e in f.edges for q in e.link_faces if q not in component)
   seen|=component
   # Translation-invariant signed volume, local reference + Python binary64.
   # The original Float32 origin-based dot/cross cancelled tiny marker volumes.
   # No geometry, normals, faces or >0 gate changes. Never reverse or drop a
   # component merely to pass this audit.
   verts={v for f in component for v in f.verts}
   ref=tuple(math.fsum(float(v.co[i]) for v in verts)/len(verts) for i in range(3))
   terms=[]
   for f in component:
    vv=[tuple(float(v.co[i])-ref[i] for i in range(3)) for v in f.verts]
    ax,ay,az=vv[0]
    for a in range(1,len(vv)-1):
     bx,by,bz=vv[a];cx,cy,cz=vv[a+1]
     terms.append(ax*(by*cz-bz*cy)+ay*(bz*cx-bx*cz)+az*(bx*cy-by*cx))
   vol=math.fsum(terms)/6.
   assert vol>0,(key,'nonpositive component volume local binary64',vol,ref)
   # Independently verify all 36 authored 0.2mm-thick, diameter3.2mm marker
   # cylinders, not other decorative Dark components. Regular n-gon volume.
   ext=tuple(max(float(v.co[i])for v in verts)-min(float(v.co[i])for v in verts)for i in range(3))
   if key==D and abs(ext[0]-.0002)<1e-7 and abs(ext[1]-.0032)<1e-7 and abs(ext[2]-.0032)<1e-7:
    assert not far
    ns=8 if near else 4
    expected=.0002*.5*ns*(.0016**2)*math.sin(2*pi/ns)
    assert abs(vol-expected)/expected<=.005,(key,'marker volume mismatch',vol,expected,ext,ref)
    marker_count+=1;marker_volumes.append(vol)
  if key==D:
   assert marker_count==(0 if far else 36),(lod,'marker count',marker_count)
   print(ID,lod,'closed_marker_count',marker_count,'marker_volumes_m3',marker_volumes,flush=True)
  bm.to_mesh(mesh);bm.free();mesh.update()
  o=bpy.data.objects.new(key,mesh);bpy.context.collection.objects.link(o);o.data.materials.append(mat)
  o['assetId']=ID;o['lod']=lod;o['scope']='independent closed reference, no support or operation certification';o.select_set(True)
 bpy.context.scene.unit_settings.system='METRIC';bpy.context.scene['source']='Store Express exact 61-829-91-1 staff/customer photos/open drawing; independent authored geometry'
 tri=sum(sum(len(p.vertices)-2 for p in o.data.polygons)for o in bpy.context.scene.objects if o.type=='MESH');caps={'near':12000,'mid':3000,'far':500};assert tri<=caps[lod],(lod,tri)
 bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT,ID+'-'+lod+'.blend'))
 path=os.path.join(OUT,ID+'-'+lod+'.glb');bpy.ops.export_scene.gltf(filepath=path,export_format='GLB',export_yup=True,export_apply=True,export_animations=False)
 assert os.path.getsize(path)<=1048576
 print(ID,lod,'triangles',tri,'materials',len(g),flush=True)
for lod in ('near','mid','far'):build(lod)
