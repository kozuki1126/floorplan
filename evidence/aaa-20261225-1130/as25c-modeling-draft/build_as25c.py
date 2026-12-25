# SPDX-License-Identifier: MIT
# Independent AS25C closed/empty planning proxy, dimensions millimeters.
# blender -b -t 2 -P build_as25c.py -- /tmp/as25c-next
import bpy, math, sys, os, json
from mathutils import Vector
from math import sin,cos,pi
OUT=sys.argv[sys.argv.index('--')+1] if '--' in sys.argv else '/tmp/as25c-next'
os.makedirs(OUT,exist_ok=True)
MAT={'ivory':((.79,.79,.70,1),.05,.42),'steel':((.54,.57,.59,1),.88,.27),'dark':((.025,.029,.028,1),.12,.48),'red':((.55,.035,.025,1),.08,.45),'yellow':((.84,.55,.035,1),.03,.48)}
class Mesh:
 def __init__(self): self.v=[]; self.f=[]; self.s=[]
 def part(self,verts,faces,smooth=False):
  k=len(self.v);self.v.extend(tuple(float(a)*.001 for a in p) for p in verts)
  for f in faces: self.f.append(tuple(k+i for i in f));self.s.append(smooth)
def build(lod):
 bpy.ops.wm.read_factory_settings(use_empty=True)
 far=lod=='far';near=lod=='near'; n=12 if far else (32 if near else 20)
 m={k:Mesh() for k in MAT}
 def box(mat,x0,x1,y0,y1,z0,z1):
  v=[(x0,y0,z0),(x1,y0,z0),(x1,y1,z0),(x0,y1,z0),(x0,y0,z1),(x1,y0,z1),(x1,y1,z1),(x0,y1,z1)]
  m[mat].part(v,[(0,3,2,1),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7),(4,5,6,7)])
 def body(mat,levels,cut):
  # z,x half extents, front y, rear y; bevel/chamfer decorative, dimensions estimated.
  v=[];q=4 if not cut else 8
  for z,x,a,b in levels:
   if cut: v += [(-x+cut,a,z),(x-cut,a,z),(x,a+cut,z),(x,b-cut,z),(x-cut,b,z),(-x+cut,b,z),(-x,b-cut,z),(-x,a+cut,z)]
   else: v += [(-x,a,z),(x,a,z),(x,b,z),(-x,b,z)]
  f=[tuple(reversed(range(q)))]
  for j in range(len(levels)-1):
   for i in range(q): f.append((j*q+i,j*q+(i+1)%q,(j+1)*q+(i+1)%q,(j+1)*q+i))
  f.append(tuple(range((len(levels)-1)*q,len(levels)*q)));m[mat].part(v,f)
 def lathe(mat,cx,cy,prof,sides,cap0=True,cap1=True,smooth=True):
  v=[(cx+r*cos(i*2*pi/sides),cy+r*sin(i*2*pi/sides),z) for r,z in prof for i in range(sides)]
  f=[]
  for j in range(len(prof)-1):
   for i in range(sides):f.append((j*sides+i,j*sides+(i+1)%sides,(j+1)*sides+(i+1)%sides,(j+1)*sides+i))
  if cap0:
   a=len(v);v.append((cx,cy,prof[0][1]));f.extend((a,(i+1)%sides,i) for i in range(sides))
  if cap1:
   a=len(v);v.append((cx,cy,prof[-1][1]));k=(len(prof)-1)*sides;f.extend((a,k+i,k+(i+1)%sides) for i in range(sides))
  m[mat].part(v,f,smooth and not far)
 def tube(mat,points,r,sides,closed=False):
  v=[]
  P=list(map(Vector,points))
  for i,p in enumerate(P):
   tangent=(P[(i+1)%len(P)]-P[(i-1)%len(P)]) if closed else (P[min(i+1,len(P)-1)]-P[max(i-1,0)])
   tangent.normalize();ref=Vector((0,0,1))
   if abs(tangent.dot(ref))>.95:ref=Vector((1,0,0))
   a=tangent.cross(ref).normalized();b=tangent.cross(a).normalized()
   for k in range(sides): v.append(tuple(p+r*(a*cos(2*pi*k/sides)+b*sin(2*pi*k/sides))))
  f=[];q=len(P)
  for j in range(q if closed else q-1):
   for i in range(sides):f.append((j*sides+i,j*sides+(i+1)%sides,((j+1)%q)*sides+(i+1)%sides,((j+1)%q)*sides+i))
  if not closed:f.extend([tuple(reversed(range(sides))),tuple(range((q-1)*sides,q*sides))])
  m[mat].part(v,f,not far)
 CY=-183.5
 # Source N.T.S.; side silhouette/base dimensions independent estimated interpretation.
 body('ivory',[(44,177,-358,391),(391,174,-294,391)],0 if far else 13)
 body('ivory',[(391,154,63,396),(827,154,63,396)],0 if far else 10)
 body('ivory',[(825,155,-130,423.5),(924,155,-145,423.5),(1055,133,-77,380)] if far else [(825,155,-130,423.5),(902,155,-145,423.5),(924,155,-145,421),(1037,138,-91,387),(1055,119,-73,370)],0 if far else 17)
 # Exact bowl outer diameter 480, body 446, total H300.
 # Profile is hollow with independently estimated thickness and curved bottom.
 prof=[(175,420),(223,460),(223,714),(240,720),(218,720),(218,460),(175,440)] if far else [(150,420),(185,421),(209,430),(220,445),(223,466),(223,711),(238,712),(240,716),(240,720),(225,720),(221,715),(218,470),(211,452),(195,441),(150,437)]
 lathe('steel',0,CY,prof,n)
 if not far:
  lathe('steel',0,CY,[(52,391),(52,411),(90,411),(90,419)],n)
  lathe('steel',0,CY,[(40,438),(35,451),(12,465)],n,False,True)
 # Mesh guard in closed posture, approximated conical front and sides.
 # True gap geometry at all LODs, no protective rating implied. Guard rises toward head.
 outer=(234,728);inner=(137,823)
 if far:
  lathe('steel',0,CY,[(232,728),(236,728)],n,False,False,False)
  lathe('steel',0,CY,[(135,823),(139,823)],n,False,False,False)
 else:
  for radius,z in (outer,inner,(189,773)):
   tube('steel',[(radius*cos(i*2*pi/n),CY+radius*sin(i*2*pi/n),z) for i in range(n)],3.4 if near else 3.7,6 if near else 4,True)
 # Far full spokes approximate through open triangular bar silhouette; separate hoops.
 spokes=6 if far else 40 if near else 22
 for i in range(spokes):
  a=2*pi*i/spokes
  tube('steel',[(outer[0]*cos(a),CY+outer[0]*sin(a),outer[1]),(inner[0]*cos(a),CY+inner[0]*sin(a),inner[1])],2.3 if near else 3.2 if not far else 5,3 if far else 5 if near else 4)
 if not far:
  for x in (-146,146):
   tube('steel',[(x,56,837),(x,90,837)],10,8 if near else 5)
 # Fixed hook silhouette inside empty bowl; estimated diameter/pitch, not an operating mixer.
 q=3 if far else 22 if near else 12
 points=[(60,CY,824),(60,CY,748)]
 for i in range(q+1):
  a=-pi/3+1.15*2*pi*i/q
  points.append((60+45*cos(a),CY+45*sin(a),739-230*i/q))
 if far:points=points[2:] # coarse static helix only
 tube('steel',points,11 if not far else 14,3 if far else 8 if near else 5)
 # OFF black panel: slab follows estimated slope, no operating state or source image.
 def fascia(mat,x0,x1,z0,z1,offset,thick):
  y=lambda z:-145+(z-924)*(68/131)+offset
  v=[(x0,y(z0),z0),(x1,y(z0),z0),(x1,y(z1),z1),(x0,y(z1),z1),(x0,y(z0)+thick,z0),(x1,y(z0)+thick,z0),(x1,y(z1)+thick,z1),(x0,y(z1)+thick,z1)]
  m[mat].part(v,[(0,1,2,3),(0,4,5,1),(1,5,6,2),(2,6,7,3),(3,7,4,0),(4,7,6,5)])
 fascia('dark',-101,101,948,1022,-6,7)
 if not far:
  fascia('steel',-87,87,957,1013,-8,2)
  fascia('dark',-78,78,984,1005,-10,2)
  for ix in range(5):
   a=-70+29*ix;fascia('dark',a,a+18,965,978,-10,2)
  for x in (-1,1):
   tube('yellow',[(x*155,32,983),(x*161,32,983)],25,12 if near else 8)
   tube('red',[(x*162,32,983),(x*174,32,983)],17,12 if near else 8)
 # Body-fixing adjusters and rolling casters are static proxies.
 # W566 exact from ±238 centres and radius45. Foot positions/sizes inferred.
 for x in (-238,238):
  for y in (-214,337):
   if far:
    lathe('dark',x,y,[(45,0),(45,10),(12,78)],4)
    # Square caster proxy, offset inboard to avoid foot overlap.
    xx=x*.64;box('dark',xx-15,xx+15,y-22,y+22,0,44)
   else:
    N=12 if near else 8
    lathe('dark',x,y,[(45,0),(45,7),(37,13),(15,19)],N)
    lathe('steel',x,y,[(9,19),(9,151)],N)
    lathe('dark',x,y,[(24,151),(24,161)],N)
    u=1 if x>0 else -1
    box('steel',min(x-12*u,175*u),max(x+12*u,175*u),y-17,y+17,70,85)
    xx=x*.64
    tube('dark',[(xx-16,y,26),(xx+16,y,26)],26,12 if near else 8)
    box('steel',xx-17,xx+17,y-12,y+12,39,44)
 # No external textures or logo. Part batches each independently editable.
 for name,g in m.items():
  if not g.f:continue
  material=bpy.data.materials.new(name);material.diffuse_color=MAT[name][0];material.use_nodes=True
  p=material.node_tree.nodes.get('Principled BSDF');p.inputs['Base Color'].default_value=MAT[name][0];p.inputs['Metallic'].default_value=MAT[name][1];p.inputs['Roughness'].default_value=MAT[name][2]
  mesh=bpy.data.meshes.new('AS25C_'+name);mesh.from_pydata(g.v,[],g.f);mesh.update()
  for f,s in zip(mesh.polygons,g.s): f.use_smooth=s
  ob=bpy.data.objects.new('AS25C_'+name,mesh);bpy.context.collection.objects.link(ob);ob.data.materials.append(material)
  ob['asset']='aicohsha-as25c-closed';ob['lod']=lod
  ob.select_set(True)
 bpy.context.scene.unit_settings.system='METRIC'
 bpy.context.scene['reference']='Aicohsha P-88093F 2026.08.27; independent static planning proxy'
 bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT,'AS25C-'+lod+'.blend'))
 bpy.ops.export_scene.gltf(filepath=os.path.join(OUT,'AS25C-'+lod+'.glb'),export_format='GLB',export_yup=True,export_apply=True,export_animations=False)
 print('BLENDER_TRIANGLES',lod,sum(sum(len(f.vertices)-2 for f in o.data.polygons) for o in bpy.context.scene.objects if o.type=='MESH'))
for lod in ('near','mid','far'):build(lod)
