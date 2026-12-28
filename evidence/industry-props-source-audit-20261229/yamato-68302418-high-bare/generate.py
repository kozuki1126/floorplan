#!/usr/bin/env python3
"""New YAMATO bare basket stand nominal-reference Blender mesh.
Source: official item68302418 high, 516x379x546 outer, 471.5x324 inner, caster diameter50.
No basket, no actual mount/stack/load/safety claim. Observed loaded reference photos:
4 silver upright legs, bent long U rails, small transverse upper rails, 4 dark swivels.
Hidden frame/joins, tube, bracket, caster offset and support FL are modeling assumptions.
Run blender --background --factory-startup --python this.py -- /tmp/yamato-bare-stand-high-reference
No render by this script. Fresh directory only.
"""
import bpy, math, json, hashlib, pathlib, sys
from mathutils import Vector
from math import sin,cos,pi
OUT=pathlib.Path(sys.argv[sys.argv.index('--')+1])
if OUT.exists(): raise SystemExit('fresh output required')
OUT.mkdir()
DIMS=(516.,379.,546.)
INNER=(471.5,324.)
R=9.5 # inferred Ø19 mm round tube; not drawing dimension
X=INNER[0]/2+R
Y=INNER[1]/2+R
ZTOP=DIMS[2]-R
BEND=35. # inferred
END_X=INNER[0]/2+4.
END_Z=ZTOP-BEND+math.sqrt(BEND**2-(END_X-(X-BEND))**2)
WHEEL_Y=DIMS[1]/2-25.
WHEEL_Z=25.
FORK_EXT=DIMS[0]/2-X
CENTER_LEG_Z=86.
META={
 "scope":"bare high stand nominal visual reference; no manufacturer geometry certification",
 "source":"https://shop.yamato-web.com/items/68302418",
 "sourceProductItem":"68302418",
 "sourcePhotos":[
 "https://baseec-img-mng.akamaized.net/images/item/origin/c91789ba8390945b435e3ad87e75f07d.png",
 "https://baseec-img-mng.akamaized.net/images/item/origin/35c8725af772461dcff273c28c5484a4.jpg"],
 "outerMm":list(DIMS),"innerMm":list(INNER),"casterDiameterMm":50,
 "catalogCompatibleBasket":["SL-20","SB-33"],
 "basketIncluded":False,"geometryAssumed":{"longTubeDiameterMm":19,"endRailDiameterMm":8,"bendRadiusMm":35,
 "wheelWidthMm":18,"wheelCenterYOffsetMm":round(Y-WHEEL_Y,4),"endRailCenterFlMm":round(END_Z,6),
 "casterStemFlMm":[50,86],"forkThicknessMm":3,"supportPlaneFlMm":None},
 "innerSemantics":"independent nominal opposing inner spans of upper rails at their own center heights; not simultaneous common-plane support fit",
 "physicalSupportAdmission":False,"loadAdmission":False,"installationAdmission":False,"nativePlacementAdmission":False,
 "actualStockCount":None,"priceEffectYen":0,
 "variant":"high only, fixed static caster posture; regular item68301793 not substituted"
}
class Mesh:
 def __init__(self): self.v=[]; self.f=[]; self.mi=[]; self.smooth=[];self.roles={}
 def add(self,v,f,mat,role,smooth=False):
  k=len(self.v); self.v.extend(v); self.f.extend(tuple(k+i for i in x) for x in f);self.mi.extend([mat]*len(f))
  self.smooth.extend(([smooth]*len(f)) if isinstance(smooth,bool) else smooth)
  self.roles[role]=self.roles.get(role,0)+sum(len(x)-2 for x in f)
 def tube(self,points,r,segments,mat,role,ax):
  ps=[Vector(x) for x in points];a=Vector(ax);v=[]
  for i,p in enumerate(ps):
   tan=(ps[min(i+1,len(ps)-1)]-ps[max(i-1,0)]).normalized()
   e=(a-tan*a.dot(tan)).normalized();e2=tan.cross(e).normalized()
   for j in range(segments):
    th=2*pi*j/segments;v.append(tuple(p+r*(cos(th)*e+sin(th)*e2)))
  f=[];smooth=[]
  for i in range(len(ps)-1):
   for j in range(segments):
    k=i*segments+j; k2=i*segments+(j+1)%segments
    f.append((k,k2,k2+segments,k+segments));smooth.append(True)
  f.extend([tuple(reversed(range(segments))),tuple((len(ps)-1)*segments+j for j in range(segments))]);smooth.extend([False,False])
  self.add(v,f,mat,role,smooth)
 def box(self,c,size,mat,role):
  x,y,z=c;a,b,d=(q/2 for q in size)
  v=[(x+sx*a,y+sy*b,z+sz*d) for sx,sy,sz in [(-1,-1,-1),(1,-1,-1),(1,1,-1),(-1,1,-1),(-1,-1,1),(1,-1,1),(1,1,1),(-1,1,1)]]
  self.add(v,[(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)],mat,role)
def build(lod):
 # Near/Mid/Far fixed independent tessellation; div4 preserves extrema.
 tube_n,bend_n,wheel_n={"near":(16,10,24),"mid":(12,6,16),"far":(4,2,8)}[lod]
 m=Mesh()
 for y in [-Y,Y]:
  p=[(-X,y,CENTER_LEG_Z),(-X,y,ZTOP-BEND)]
  cx=-X+BEND;cz=ZTOP-BEND
  for j in range(1,bend_n+1):
   a=pi-(pi/2)*j/bend_n;p.append((cx+BEND*cos(a),y,cz+BEND*sin(a)))
  p.append((X-BEND,y,ZTOP))
  cx=X-BEND
  for j in range(1,bend_n+1):
   a=pi/2-(pi/2)*j/bend_n;p.append((cx+BEND*cos(a),y,cz+BEND*sin(a)))
  p.append((X,y,CENTER_LEG_Z))
  m.tube(p,R,tube_n,0,'long_U_rail_legs',(0,1,0))
 for x in [-END_X,END_X]:m.tube([(x,-Y,END_Z),(x,Y,END_Z)],4.,tube_n,0,'transverse_end_rail_reference',(1,0,0))
 for sx in [-1,1]:
  for sy in [-1,1]:
   x=sx*X;y=sy*Y;wy=sy*WHEEL_Y
   # Four inferred caster swivels; wheels have exact diameter50, fixed orientation.
   m.tube([(x-9,wy,WHEEL_Z),(x+9,wy,WHEEL_Z)],25.,wheel_n,1,'wheel_tread',(0,1,0))
   for side in [-1,1]:
    m.box((x+side*(FORK_EXT-1.5),wy,36.),(3.,20.,30.),0,'fork_side_reference')
   m.box((x,wy,52.),(2*FORK_EXT,20.,5.),0,'fork_bridge_reference')
   m.tube([(x,wy,54.5),(x,y,CENTER_LEG_Z)],5.,tube_n,0,'swivel_stem_reference',(1,0,0))
   if lod!='far':
    m.tube([(x-10.75,wy,WHEEL_Z),(x+10.75,wy,WHEEL_Z)],4.5,tube_n,2,'wheel_hub_reference',(0,1,0))
 return m
def mat(name,rgba,metallic,rough):
 a=bpy.data.materials.new(name);a.diffuse_color=rgba;a.use_nodes=True;b=a.node_tree.nodes.get('Principled BSDF')
 b.inputs['Base Color'].default_value=rgba;b.inputs['Metallic'].default_value=metallic;b.inputs['Roughness'].default_value=rough
 return a
def scene_for(lod):
 bpy.ops.wm.read_factory_settings(use_empty=True)
 m=build(lod); mesh=bpy.data.meshes.new('stand_bare_'+lod)
 mesh.from_pydata([(x*.001,y*.001,z*.001) for x,y,z in m.v],[],m.f);mesh.update()
 # two main materials + independent hub role. Material is CG reference, not measured.
 for a in [mat('silver metal reference',(.52,.55,.58,1),.9,.24),mat('black rubber reference',(.037,.039,.04,1),0,.67),mat('wheel hub reference',(.28,.29,.30,1),.65,.33)]:mesh.materials.append(a)
 for i,p in enumerate(mesh.polygons):p.material_index=m.mi[i];p.use_smooth=m.smooth[i]
 obj=bpy.data.objects.new('YAMATO_68302418_high_bare_'+lod,mesh);bpy.context.collection.objects.link(obj)
 bpy.context.view_layer.objects.active=obj;obj.select_set(True)
 obj['referenceSource']=META['source'];obj['referenceOnly']=True;obj['sourceRoleTriangleCounts']=json.dumps(m.roles,sort_keys=True);obj['sourceDimensionsMm']=list(DIMS)
 sc=bpy.context.scene;sc.unit_settings.system='METRIC';sc.unit_settings.scale_length=1
 return obj,m
rows=[]
for lod,budget in [('far',500),('mid',3000),('near',12000)]:
 obj,m=scene_for(lod);tris=sum(m.roles.values())
 if tris>budget:raise ValueError(f'{lod} triangle cap {tris}>{budget}')
 p=OUT/f'yamato-68302418-high-bare-{lod}.glb'
 bpy.ops.export_scene.gltf(filepath=str(p),export_format='GLB',use_selection=True,export_yup=True,export_extras=True,export_materials='EXPORT')
 b=p.read_bytes()
 if len(b)>1048576:raise ValueError('GLB size cap')
 rows.append({'lod':lod,'triangles':tris,'sourceRoleTriangles':m.roles,'bytes':len(b),'sha256':hashlib.sha256(b).hexdigest(),'path':p.name})
 if lod=='near':bpy.ops.wm.save_as_mainfile(filepath=str(OUT/'yamato-68302418-high-bare-near.blend'))
(OUT/'generation-receipt.json').write_text(json.dumps({'terminal':'GENERATED_RAW_UNVERIFIED_REFERENCE_ONLY','meta':META,'rows':rows},ensure_ascii=False,indent=2)+'\n')
