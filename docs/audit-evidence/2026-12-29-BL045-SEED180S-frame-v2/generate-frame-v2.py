"""SEED-180S closed-empty source-reference only; no registered model or mount."""
import bpy, math, sys, pathlib, json, hashlib
O=pathlib.Path(sys.argv[sys.argv.index('--')+1])
if O.exists():raise SystemExit('fresh output required')
O.mkdir(parents=True)
# Manufacturer product and 2024 catalog printed p45, H700/900 datums unresolved.
# This is an estimated static bounded geometry, not an official section.
# Blender metres: X width, Y depth rising from -Y front, Z up.
theta=math.atan2(200,780);c=math.cos(theta);s=math.sin(theta)
Z0=900-362*s-80*c;Y0=40*s
def slope(y):return Z0+(y-Y0)*s/c
def xb(x,u,h):return(x,Y0+u*c-h*s,Z0+u*s+h*c)
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
MATS=[('SEED_natural_brown_wood_estimate',(.41,.235,.105),.58),
      ('SEED_box_light_wood_estimate',(.56,.35,.16),.62),
      ('SEED_caster_metal_estimate',(.23,.24,.23),.42),
      ('SEED_caster_dark_rubber_estimate',(.036,.037,.033),.72)]
mats=[]
for name,col,rough in MATS:
 m=bpy.data.materials.new(name);m.diffuse_color=(*col,1);m.use_nodes=True
 b=m.node_tree.nodes.get('Principled BSDF');b.inputs['Base Color'].default_value=(*col,1);b.inputs['Roughness'].default_value=rough
 mats.append(m)
class Bucket:
 def __init__(self):self.v=[];self.f=[]
 def append(self,v,f):
  n=len(self.v);self.v += [tuple(t/1000 for t in p) for p in v]; self.f += [tuple(i+n for i in face) for face in f]
 def object(self,name,mat):
  if not self.v:return None
  mesh=bpy.data.meshes.new(name);mesh.from_pydata(self.v,[],self.f);mesh.update()
  if mesh.validate(verbose=True):raise RuntimeError('unexpected mesh repair')
  obj=bpy.data.objects.new(name,mesh);bpy.context.collection.objects.link(obj);mesh.materials.append(mat);return obj
def cube(b,x0,x1,y0,y1,z0,z1):
 v=[(x,y,z) for z in (z0,z1) for x,y in ((x0,y0),(x1,y0),(x1,y1),(x0,y1))]
 f=[(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)]
 b.append(v,f)
def framed_door(b,x0,x1,yfront,yback,z0,z1):
 # Manufacturer p45 clearly shows a framed door field, but no section.
 # 36mm surround and 6mm recess are CG profile estimates, not maker dimensions.
 # Keep the original exact outer door bounds and back contact plane.
 fwidth=36;recess=6
 v=[]
 for xlo,xhi,y,zlo,zhi in [(x0,x1,yback,z0,z1),(x0,x1,yfront,z0,z1),
  (x0+fwidth,x1-fwidth,yfront,z0+fwidth,z1-fwidth),
  (x0+fwidth,x1-fwidth,yfront+recess,z0+fwidth,z1-fwidth)]:
  v += [(x,y,z) for x,z in ((xlo,zlo),(xhi,zlo),(xhi,zhi),(xlo,zhi))]
 f=[(3,2,1,0)]
 for k in range(3):
  for j in range(4):f.append((4*k+j,4*k+(j+1)%4,4*(k+1)+(j+1)%4,4*(k+1)+j))
 f.append((12,13,14,15));b.append(v,f)
def carcass(b,lod):
 # Closed-only visual storage envelope. Sloping top is precisely a contact
 # plane of boxes, no hidden shelving or functional rail; front y=-376 so
 # two distinct projected sliding leaves can contact without overlap.
 x0,x1,y0,y1=-900,900,-376,390
 v=[(x,y,65) for x,y in ((x0,y0),(x1,y0),(x1,y1),(x0,y1))]
 v += [(x,y,slope(y)) for x,y in ((x0,y0),(x1,y0),(x1,y1),(x0,y1))]
 b.append(v,[(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)])
 # Two visible closed panel faces. Thickness/track/number are photo-based
 # estimates; adjacent nonoverlapping planes and 4mm central seam.
 if lod=='far':
  cube(b,-826,-2,-390,-376,105,565)
  cube(b,2,826,-388,-376,105,565)
 else:
  framed_door(b,-826,-2,-390,-376,105,565)
  framed_door(b,2,826,-388,-376,105,565)
def tray(b,x,u):
 # Four closed ring loops: outside bottom/top, inside top/floor.
 # True empty volume, intrinsic published dimensions240x360x80;
 # wall10 and base8 are estimates. Canonical box transform independent.
 v=[]
 for hw,hd,h in [(120,180,0),(120,180,80),(110,170,80),(110,170,8)]:
  v += [xb(x+dx,u+du,h) for dx,du in ((-hw,-hd),(hw,-hd),(hw,hd),(-hw,hd))]
 f=[(3,2,1,0)]
 for k in range(3):
  for j in range(4):f.append((4*k+j,4*k+(j+1)%4,4*(k+1)+(j+1)%4,4*(k+1)+j))
 f.append((12,13,14,15));b.append(v,f)
def wheel(b,x,y,n):
 v=[(xx,y+25*math.cos(2*math.pi*j/n),25+25*math.sin(2*math.pi*j/n)) for xx in (x-10,x+10) for j in range(n)]
 # YZ ring CCW viewed from +X. Cap and sides explicitly oriented.
 f=[tuple(reversed(range(n))),tuple(range(n,2*n))]
 for j in range(n):f.append((j,(j+1)%n,n+(j+1)%n,n+j))
 b.append(v,f)
roles=['SEED_closed_cabinet_and_panels','SEED_14_open_boxes','SEED_caster_forks_reference','SEED_four_casters_reference']
stem='aichi-seed180s-naturalbrown-closed-empty-reference'
rows=[]
for lod,n,cap in [('near',16,4000),('mid',8,1800),('far',0,500)]:
 bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
 # Delete orphan meshes only; material names stable across LOD.
 for me in list(bpy.data.meshes):
  if me.users==0:bpy.data.meshes.remove(me)
 b=[Bucket() for _ in roles];carcass(b[0],lod)
 for u in (-182,182):
  for j in range(7):tray(b[1],(j-3)*244,u)
 for x in (-790,790):
  for y in (-315,315):
   if n:
    wheel(b[3],x,y,n);cube(b[2],x-14,x+14,y-13,y+13,50,65)
   else:cube(b[3],x-14,x+14,y-25,y+25,0,65)
 objs=[o for k in range(4) if (o:=b[k].object(roles[k],mats[k])) is not None]
 bpy.ops.object.select_all(action='DESELECT')
 for o in objs:
  o.select_set(True);o['sourceScope']='SEED-180S closed-empty reference, body heights 700/900 datums unknown; no support/load/installation'
 bpy.context.view_layer.objects.active=objs[0]
 p=O/(stem+'-'+lod+'.glb')
 for o in objs:o.data.calc_loop_triangles()
 tri=sum(len(o.data.loop_triangles) for o in objs);assert tri<=cap
 bpy.ops.export_scene.gltf(filepath=str(p),export_format='GLB',use_selection=True,export_yup=True,export_apply=False,export_extras=True,export_materials='EXPORT')
 assert p.stat().st_size<=1048576
 rows.append(dict(lod=lod,triangles=tri,draws=len(objs),bytes=p.stat().st_size,sha256=sha(p),file=p.name))
 if lod=='near':bpy.ops.wm.save_as_mainfile(filepath=str(O/(stem+'-near.blend')))
(O/'generation.json').write_text(json.dumps({'terminal':'SEED180S_CLOSED_EMPTY_FRAME_V2_GEOMETRY_REFERENCE_ONLY','doorFrameCgEstimateMm':36,'doorPanelRecessCgEstimateMm':6,'farDoorGeometryUnchanged':True,'generatorSha256':sha(pathlib.Path(__file__)),'sourceProduct':'https://www.aichi-display.co.jp/item/seed-ryoumenkatamenjaseikahanbaidai','sourceCatalog':'https://www.aichi-display.co.jp/digital_book/2024/catalog.pdf#page=48','sourceHeightsMm':[700,900],'heightDatumsVerified':False,'staticReferenceEnvelopeMm':[1800,780,900],'boxOuterMm':[240,360,80],'boxCount':14,'modeledSlopeDegreesEstimate':math.degrees(theta),'woodFinish':'natural brown source class; numeric color estimate, no source texture','doorMechanismVerified':False,'casterGeometryVerified':False,'physicalAdmission':False,'nativeAdmission':False,'registration':False,'rows':rows},indent=2)+'\n')
