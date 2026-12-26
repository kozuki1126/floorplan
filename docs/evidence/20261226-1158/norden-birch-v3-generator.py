"""Independent NORDEN 804.238.83 birch static one-leaf reference.
Source product nominal W890 x D800 x H740; details estimated.
No original white mesh, catalog geometry/pixels, texture, render, app or ref changes.
blender -b -t1 --python-exit-code 1 --python generate_norden_birch.py -- NEW_OUT
"""
import bpy,bmesh,math,json,hashlib,struct,sys
from pathlib import Path
args=sys.argv[sys.argv.index('--')+1:];assert len(args)==1
OUT=Path(args[0]).resolve();assert not OUT.exists();OUT.mkdir(parents=True)
ASSET='ikea-norden-80423883-birch-one-leaf-reference';REV='0.1.0'
# One pose only: T26, seam2, fixed204, extension656 are independently
# estimated consistent with nominal min/one/max, not component figures.
# Coordinates mm, x open-right, y depth, z FL. No hinge simulation.
TARGET=[890,800,740]
LIM={'near':12000,'mid':3000,'far':500}
source={'sku':'804.238.83','product':'https://www.ikea.com/jp/ja/p/norden-gateleg-table-birch-80423883/','sameSkuOfficialGallery':'https://www.ikea.com/ph/en/p/norden-gateleg-table-birch-80423883/','assembly':'https://www.ikea.com/jp/ja/assembly_instructions/norden-gateleg-table-birch__AA-2580705-1-2.pdf','assemblySHA256':'96a038a898d8ac52e7f1df1777f96fdf166054987811cbfe2217db4b99dd4138','nominalOtherStatesMm':[260,1520],'nominalOneLeafMm':TARGET,'componentDimensions':'estimated, no independent component drawing','material':'birch solid tinted acrylic clear lacquer top/leaf/underframe/drawer fronts and backs; plywood drawer sides; fiberboard drawer bottoms; hardware appearance proxy','geometryScope':'one leaf static, six closed drawers, no mechanical movement/support/load/installation/physical finish or public-use certification','sourceImagePixelsUsed':False,'oldWhiteMeshUsed':False}
def m(v):return tuple(float(x)/1000 for x in v)
def mat(name,col,metal,rough):
 x=bpy.data.materials.new(name);x.use_nodes=True;x.diffuse_color=(*col,1)
 p=x.node_tree.nodes.get('Principled BSDF');p.inputs['Base Color'].default_value=(*col,1);p.inputs['Metallic'].default_value=metal;p.inputs['Roughness'].default_value=rough;return x
def build(lod):
 bpy.ops.wm.read_factory_settings(use_empty=True);sc=bpy.context.scene;sc.unit_settings.system='METRIC';sc.unit_settings.scale_length=1
 root=bpy.data.objects.new(ASSET,None);sc.collection.objects.link(root);root['assetId']=ASSET;root['revision']=REV;root['lod']=lod;root['state']='right-leaf-open-left-folded-six-drawers-closed';root['sourceScope']='nominal exterior, approximate component geometry';root['manufacturerEndorsement']=False
 mats={'boards':mat('solid_birch_panel_proxy',(.60,.48,.34),0,.58),'solid':mat('solid_birch_underframe_drawer_proxy',(.60,.48,.34),0,.58),'ply':mat('birch_plywood_side_proxy',(.59,.47,.34),0,.62),'fiber':mat('fiberboard_bottom_proxy',(.43,.34,.24),0,.72),'hardware':mat('hardware_neutral_proxy',(.31,.31,.29),.2,.55)}
 parts=[]
 def box(name,role,bounds,material,bevel=0):
  lo=bounds[:3];hi=bounds[3:];assert all(a<b for a,b in zip(lo,hi))
  bpy.ops.mesh.primitive_cube_add(size=1,location=m([(a+b)/2 for a,b in zip(lo,hi)]));o=bpy.context.object;o.name=name;o.dimensions=m([b-a for a,b in zip(lo,hi)]);bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
  o.data.materials.append(mats[material]);o['sourcePart']=role;o.parent=root
  # Near/Mid eased edges illustrative. No extrusion or texture geometry.
  if bevel and lod!='far':
   v=o.modifiers.new('estimated eased edge','BEVEL');v.width=bevel/1000;v.segments=2 if lod=='near'else 1
   # Mid triangle budget: no bevel except 3 principal slabs.
   if lod=='mid' and role not in ('fixed-top','open-leaf','folded-leaf'):o.modifiers.remove(v)
   else:o.modifiers.new('weighted normals','WEIGHTED_NORMAL')
  parts.append({'name':name,'role':role,'materialClass':material,'bboxMm':list(bounds),'estimate':True})
 def notch(name,side,z0):
  # Actual top-edge negative opening (official image PE992562).
  # True concave extruded front; no black rectangular decal. Dimensions estimated.
  x=-310.;w=100.;h=178.;t=16.;half=13.;dep=22.;r=4.
  if lod=='far':poly=[(-w/2,0),(w/2,0),(w/2,h),(half,h),(half,h-dep),(-half,h-dep),(-half,h),(-w/2,h)]
  else:poly=[(-w/2,0),(w/2,0),(w/2,h),(half,h),(half,h-dep+r),(half-r,h-dep),(-half+r,h-dep),(-half,h-dep+r),(-half,h),(-w/2,h)]
  y0,y1=sorted([side*331,side*347]);n=len(poly);vert=[m((x+u,y,z0+v))for y in (y0,y1)for u,v in poly]
  faces=[tuple(range(n)),tuple(reversed(range(n,2*n)))]+[(j,i,i+n,j+n)for i in range(n)for j in [(i+1)%n]]
  mesh=bpy.data.meshes.new(name);mesh.from_pydata(vert,[],faces);mesh.update()
  bm=bmesh.new();bm.from_mesh(mesh);bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces));bmesh.ops.triangulate(bm,faces=list(bm.faces));bm.to_mesh(mesh);bm.free()
  o=bpy.data.objects.new(name,mesh);sc.collection.objects.link(o);o.parent=root;o['sourcePart']='drawer-front-true-notch';o.data.materials.append(mats['solid'])
  parts.append({'name':name,'role':'drawer-front-true-notch','materialClass':'solid','bboxMm':[x-w/2,y0,z0,x+w/2,y1,z0+h],'estimate':True,'negativeOpeningMm':{'width':2*half,'depthFromTop':dep,'cornerChamfer':0 if lod=='far'else r}})
 # Exact nominal static envelope; only estimated thickness/hinge offset.
 box('Fixed central top','fixed-top',(-417,-400,714,-213,400,740),'boards',1.5)
 box('Right leaf open','open-leaf',(-211,-400,714,445,400,740),'boards',1.5)
 box('Left leaf folded','folded-leaf',(-445,-400,58,-419,400,714),'boards',1.5)
 # Four primary legs and real open-sided longitudinal frame. Unlike prior
 # white candidate, do not fill sides with generic solid cabinet wall.
 for sx in (-376,-244):
  for sy in (-350,350):
   box(f'Fixed leg {sx} {sy}','primary-leg',(sx-14,sy-14,0,sx+14,sy+14,714),'solid',.7)
 for sx in (-376,-244):
  for z in (85,275,465,655):
   box(f'Drawer runner {sx} {z}','side-frame-runner',(sx-12,-336,z,sx+12,336,z+15),'solid',.35)
 for sy in (-350,350):
  box(f'Top end member {sy}','central-end-member',(-362,sy-14,672,-258,sy+14,714),'solid',.5)
  if lod!='far':box(f'Bottom end tie {sy}','central-end-member',(-362,sy-14,52,-258,sy+14,78),'solid',.5)
 # Independent rectangular deployed/stowed gate frames, no mechanism,
 # orientation/placement estimated from assembly and product imagery.
 box('Right gate outer leg','deployed-gate-leg',(306,336,0,334,364,690),'solid',.7)
 box('Right upper gate member','deployed-gate-rail',(-230,336,666,306,364,690),'solid',.4)
 box('Right lower gate member','deployed-gate-rail',(-230,336,93,306,364,119),'solid',.4)
 box('Left gate stowed leg','stowed-gate-leg',(-418,170,0,-392,196,690),'solid',.7)
 box('Left upper gate rail','stowed-gate-rail',(-418,-336,666,-392,170,690),'solid',.4)
 box('Left lower gate rail','stowed-gate-rail',(-418,-336,93,-392,170,119),'solid',.4)
 # Source birch underside battens (two per wing) and one stop per wing.
 # Orientation/section locations are reference estimates, not strength design.
 for sy in (-230,230):
  box(f'Right underside batten {sy}','open-leaf-batten',(-134,sy-12,698,382,sy+12,714),'solid',.3)
  box(f'Left underside batten {sy}','folded-leaf-batten',(-419,sy-12,121,-403,sy+12,637),'solid',.3)
 if lod!='far':
  box('Right stop','open-leaf-stop',(306,336,690,334,364,714),'solid',.3)
  box('Left stop','folded-leaf-stop',(-419,336,306,-403,364,334),'solid',.3)
 # Six independent drawer faces and accurate recess shape; closed state.
 # Drawer side/backs/floors modeled near/mid; Far deliberately omits hidden
 # drawer interiors and tiny hardware, retains true U opening and facing.
 for side in (-1,1):
  for k,z in enumerate((96,286,476)):
   name=f'Drawer {side} {k}';notch(name+' front',side,z)
   if lod=='far':continue
   ya,yb=sorted([side*51,side*331]);backlo,backhi=sorted([side*35,side*51])
   box(name+' left side','drawer-plywood-side',(-360,ya,z+2,-350,yb,z+167),'ply',.3)
   box(name+' right side','drawer-plywood-side',(-270,ya,z+2,-260,yb,z+167),'ply',.3)
   box(name+' back','drawer-solid-back',(-350,backlo,z+2,-270,backhi,z+167),'solid',.3)
   box(name+' bottom','drawer-fiberboard-bottom',(-350,ya,z+2,-270,yb,z+8),'fiber',0)
 if lod!='far':
  # Small hinges under seam and glides are generic reference details only.
  for sy in (-245,245):
   # One active-leaf underside hinge and a split folded-leaf reference
   # so no metal proxy is buried in the vertical folded wooden slab.
   box(f'Open hinge {sy}','hinge-reference',(-224,sy-16,710,-200,sy+16,714),'hardware',.2)
   box(f'Folded hinge seam {sy}','hinge-reference',(-419,sy-16,710,-417,sy+16,714),'hardware',.1)
   box(f'Folded hinge fixed plate {sy}','hinge-reference',(-417,sy-16,710,-405,sy+16,714),'hardware',.2)
 # Apply modifiers and bake all transforms before grouping materials.
 groups={}
 for o in [o for o in sc.objects if o.type=='MESH']:
  bpy.ops.object.select_all(action='DESELECT');o.select_set(True);bpy.context.view_layer.objects.active=o
  for mod in list(o.modifiers):bpy.ops.object.modifier_apply(modifier=mod.name)
  mw=o.matrix_world.copy();o.parent=None;o.matrix_world=mw;bpy.ops.object.transform_apply(location=True,rotation=True,scale=True);o.parent=root
  groups.setdefault(o.data.materials[0].name,[]).append(o)
 for name,objects in groups.items():
  bpy.ops.object.select_all(action='DESELECT')
  for o in objects:o.select_set(True)
  bpy.context.view_layer.objects.active=objects[0]
  if len(objects)>1:bpy.ops.object.join()
  bpy.context.view_layer.objects.active.name=name
 return parts
def measure():
 dg=bpy.context.evaluated_depsgraph_get();pts=[];tris=0
 for o in bpy.context.scene.objects:
  if o.type!='MESH':continue
  e=o.evaluated_get(dg);g=e.to_mesh();g.calc_loop_triangles();tris+=len(g.loop_triangles);pts.extend(e.matrix_world@v.co for v in g.vertices);e.to_mesh_clear()
 lo=[min(v[i]for v in pts)*1000 for i in range(3)];hi=[max(v[i]for v in pts)*1000 for i in range(3)];return {'minMm':lo,'maxMm':hi,'envelopeMm':[hi[i]-lo[i]for i in range(3)],'triangles':tris}
report=[]
for lod in ('near','mid','far'):
 parts=build(lod);before=measure();name=ASSET+'-'+lod
 if lod=='near':bpy.ops.wm.save_as_mainfile(filepath=str(OUT/(ASSET+'.blend')))
 path=OUT/(name+'.glb');bpy.ops.export_scene.gltf(filepath=str(path),export_format='GLB',export_apply=True,export_extras=True,export_texcoords=False)
 b=path.read_bytes();magic,ver,total,n,typ=struct.unpack_from('<5I',b);assert(magic,ver,total,typ)==(0x46546c67,2,len(b),0x4e4f534a);j=json.loads(b[20:20+n]);draws=sum(len(mesh['primitives'])for mesh in j['meshes'])
 bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath=str(path));after=measure()
 eq=lambda a,b: all(abs(x-y)<=.1 for x,y in zip(a,b))
 checks={'nominalEnvelope':eq(before['envelopeMm'],TARGET)and eq(after['envelopeMm'],TARGET),'anchor':eq(after['minMm'],[-445,-400,0]),'triangles':after['triangles']<=LIM[lod],'draws':draws<=5,'materialCount':len(j['materials'])<=5,'noTexture':not j.get('images')and not j.get('textures'),'byteLimit':len(b)<=1048576,'identity':all(not any(k in node for k in ('translation','rotation','scale','matrix'))for node in j['nodes'])}
 row={'lod':lod,'sha256':hashlib.sha256(b).hexdigest(),'bytes':len(b),'rawDraws':draws,'before':before,'after':after,'parts':parts,'checks':checks};report.append(row)
 (OUT/'generator-receipt.json').write_text(json.dumps({'assetId':ASSET,'revision':REV,'source':source,'rows':report,'status':'GENERATOR_PASS_PENDING_INDEPENDENT_RAW'if all(all(r['checks'].values())for r in report)and len(report)==3 else 'INCOMPLETE_OR_HOLD'},indent=2)+'\n')
 if not all(checks.values()):raise RuntimeError(str(checks))
