"""RCS-512N independent source-only generator, unexecuted.
blender -b -t 1 --python-exit-code 1 --python generate.py -- NEW_RAW_DIR
Uses same parametric construction primitives as separate RCS-612N source, not global scaling/import of old geometry. No production registration or render.
"""
from pathlib import Path
import bpy,math,sys,json
out=Path(sys.argv[sys.argv.index('--')+1]);assert not out.exists(),'new output dir required';out.mkdir(parents=True)
ID='sanyoss-rcs512n-white-open-cart-in-reference';SKU='RCS-512N'
MAT={'white':(.82,.83,.81,.53,.03),'edge':(.065,.064,.060,.50,.02)}
SOURCE=dict(assetId=ID,model=SKU,maker='三洋スーパースタンド株式会社',prior612NSourceDossierGitBlob='44618590490e3d4d12aa6c3fa72cfb08b39497a7',
 officialSource='https://www.sanyoss.jp/products/register/checker/checker-sacker/cart-in.html',
 familyPhoto='https://www.sanyoss.jp/archives/002/202001/49c3ddb65d4c0c847de85b08b6eba899.jpg',
 familyDiagram='https://www.sanyoss.jp/archives/002/202001/461042b2a9414058012b034fb01df8e3.png',
 sideDiagram='https://www.sanyoss.jp/archives/002/202001/82528e0376e57c3ff0983e16f0e62d3c.png',
 sourceExactMm=[1525,600,1200],sourceTopDepth=550,sourceTopThicknessFamily=30,sourcePitch=25,sourceTwoBayDiagram=True,
 referenceTopFL=800,referenceTopRadius=12,referenceSlotMarks='Near only opaque thin 2-column indicators, not actual holes or mounting proof',
 referencePostCentersX=[-745,0,745],referencePostWidth=35,referencePostDepth=49.99,referenceFootHeight=45,
 referenceGround='FL0 nominal',manufacturerPrice='unknown',retailerTaxInc=None,
 scope='Official outer and top depth/pitch; family diagram T30/2 bays. Top FL800 and all individual part geometry estimated. No claim supporting cart, fixing, load, install, accessibility, JIS, worktop adjustment range, fulfilled reservation, final model, source CAD, app admission or price estimate.')
class Surface:
 def __init__(self):self.points=[];self.faces=[];self.mat=[];self.parts=[]
 def add(self,polygon,material):
  assert len(polygon)>=3;i=len(self.points);self.points += [tuple(v*.001 for v in p)for p in polygon];self.faces.append(tuple(range(i,i+len(polygon))));self.mat.append(material)
 def rectangle(self,tag,x0,x1,y0,y1,z0,z1,material='white'):
  assert x0<x1 and y0<y1 and z0<z1
  base=[(x0,y0),(x1,y0),(x1,y1),(x0,y1)]
  self.cap(base,z0,material,False);self.cap(base,z1,material,True);self.band(base,z0,base,z1,material)
  self.parts.append({'tag':tag,'boundsMm':[x0,x1,y0,y1,z0,z1],'referenceEstimate':True})
 def cap(self,xy,z,mat,up):
  p=[(x,y,z)for x,y in xy];self.add(p if up else p[::-1],mat)
 def band(self,lo,z0,hi,z1,mat,inside=False):
  assert len(lo)==len(hi)
  for i,a in enumerate(lo):
   j=(i+1)%len(lo);b=lo[j];c=hi[j];d=hi[i]
   f=[(*a,z0),(*b,z0),(*c,z1),(*d,z1)]
   self.add(f[::-1] if inside else f,mat)
 def horizontal_rim(self,outer,inner,z,mat):
  for i,a in enumerate(outer):
   j=(i+1)%len(outer);self.add([(*a,z),(*outer[j],z),(*inner[j],z),(*inner[i],z)],mat)
 def emit(self,role,root,materials):
  mesh=bpy.data.meshes.new(role);mesh.from_pydata(self.points,[],self.faces);mesh.update();assert mesh.validate(verbose=False)==False
  o=bpy.data.objects.new(role,mesh);bpy.context.collection.objects.link(o);o.parent=root;o['referenceRole']=role
  keys=sorted(set(self.mat))
  for k in keys:o.data.materials.append(materials[k])
  for f,k in zip(mesh.polygons,self.mat):f.material_index=keys.index(k);f.use_smooth=False
  return {k:sum(len(f)-2 for f,m in zip(self.faces,self.mat)if m==k)for k in keys}
def rounded(w,d,r,segments,centre=(0,0)):
 # Direct independent rounded rectangle in local XY CCW, exact full W/D.
 cx,cy=centre;pts=[]
 for sx,sy,start in [(1,1,0),(-1,1,90),(-1,-1,180),(1,-1,270)]:
  x=cx+sx*(w/2-r);y=cy+sy*(d/2-r)
  for j in range(segments+1):
   a=math.radians(start+j*90/segments);pts.append((x+r*math.cos(a),y+r*math.sin(a)))
 return pts
def worktop(lod):
 g=Surface();p=rounded(1525,550,12,{'near':5,'mid':2,'far':1}[lod],(0,-25))
 g.cap(p,770,'edge',False);g.band(p,770,p,795,'edge');g.band(p,795,p,800,'white');g.cap(p,800,'white',True)
 g.parts.append({'tag':'rounded_white_worktop_dark_edge','boundsMm':[-762.5,762.5,-300,250,770,800],'sourceDepth':550,'familyT':30,'referenceFL':800});return g
def bracket(g,x):
 # Fresh triangular closed prism: approximate bracket contour, no structural inference.
 x0,x1=x-10,x+10; yz=[(15,769.98),(249.99,620),(249.99,769.98)]
 # (y,z) CCW => +X cap. Endcaps plus consistently wound edge band.
 lo=[(x0,y,z)for y,z in yz];hi=[(x1,y,z)for y,z in yz]
 g.add(lo[::-1],'white');g.add(hi,'white')
 for i,a in enumerate(lo):
  j=(i+1)%len(lo);g.add([a,lo[j],hi[j],hi[i]],'white')
 g.parts.append({'tag':'reference_support_bracket','boundsMm':[x0,x1,15,249.99,620,769.98],'referenceEstimate':True})
def frame(lod):
 g=Surface()
 for i,x in enumerate([-745,0,745]):
  g.rectangle('foot_'+str(i),x-17.5,x+17.5,-300,300,0,45)
  g.rectangle('upright_'+str(i),x-17.5,x+17.5,250.01,300,45.01,1200)
  bracket(g,x)
  if lod=='near':
   # Indicators visibly separate from the post by 0.01mm; not measured openings.
   # Keep base/top support zones clear; 25mm pitch is a known source value.
   for dx in (-8,8):
    for z in range(75,1200,25):
     if 600<=z<=825:continue
     g.rectangle('slot_indicator',x+dx-2,x+dx+2,249.50,250.00,z-5,z+5,'edge')
 for j,(l,r) in enumerate([(-727.49,-17.51),(17.51,727.49)]):
  g.rectangle('lower_back_rail_'+str(j),l,r,274,292,45.01,60)
  g.rectangle('upper_back_rail_'+str(j),l,r,274,292,1180,1197)
 return g
def panels(lod):
 g=Surface()
 for j,(l,r) in enumerate([(-727.49,-17.51),(17.51,727.49)]):
  g.rectangle('rear_panel_'+str(j),l,r,274,285,60.01,1179.99)
 return g
def execute(lod):
 bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
 for datablocks in (bpy.data.meshes,bpy.data.materials):
  for m in list(datablocks):
   if not m.users:datablocks.remove(m)
 root=bpy.data.objects.new(ID,None);bpy.context.collection.objects.link(root);root['assetId']=ID;root['model']=SKU;root['lod']=lod;root['sourceScope']='RCS-512N family reference, source outer envelope, estimated FL800 all LOD'
 materials={}
 for name,(r,g,b,rough,metal) in MAT.items():
  m=bpy.data.materials.new(name);m.use_nodes=True;bs=m.node_tree.nodes.get('Principled BSDF');bs.inputs['Base Color'].default_value=(r,g,b,1);bs.inputs['Metallic'].default_value=metal;bs.inputs['Roughness'].default_value=rough;m.diffuse_color=(r,g,b,1);materials[name]=m
 counts={};parts={}
 for role,shape in [('worktop',worktop(lod)),('frame',frame(lod)),('rear_panels',panels(lod))]:
  counts[role]=shape.emit(role,root,materials);parts[role]=shape.parts
 tris=sum(sum(q.values())for q in counts.values());draw=sum(len(q)for q in counts.values());assert tris<={'near':12000,'mid':3000,'far':500}[lod]and draw<=5
 bpy.context.scene.unit_settings.system='METRIC';bpy.context.scene.unit_settings.scale_length=1
 bpy.ops.object.select_all(action='DESELECT');root.select_set(True);bpy.context.view_layer.objects.active=root
 for o in root.children:o.select_set(True)
 if lod=='near':bpy.ops.wm.save_as_mainfile(filepath=str(out/(ID+'.blend')))
 bpy.ops.export_scene.gltf(filepath=str(out/(ID+'-'+lod+'.glb')),export_format='GLB',use_selection=True,export_yup=True,export_apply=True,export_extras=True,export_animations=False,export_materials='EXPORT',export_normals=True)
 (out/(ID+'-'+lod+'.json')).write_text(json.dumps({**SOURCE,'lod':lod,'drawsReference':draw,'trianglesReference':counts,'parts':parts,'sameStaticPoseAllLods':True,'farDetail':'omit near-only slot marks; preserve three posts/feet, two rear panels and two open bays, same top pose'},ensure_ascii=False,indent=2));print(SKU,lod,tris,draw)
for lod in ('near','mid','far'):execute(lod)
