# SPDX-License-Identifier: MIT
# Exact 61-142-6-3 nominal reference, independent from previous checkout geometry.
# Run only in new output after approval: blender -b -t 1 -P generate_6114263.py -- OUT
import bpy,math,sys,json,hashlib
from pathlib import Path
from math import sin,cos,pi
OUT=Path(sys.argv[sys.argv.index('--')+1]);OUT.mkdir(parents=True,exist_ok=False)
ID='storeexpress-61-142-6-3-dark-brown-wide-showcase-closed-reference'
SOURCE='37d1737c64ae03bd7b66329ccb1fbc786d174f3c'
MAT={
 'Dark_brown_coated_wood':((.074,.050,.036,1),.02,.58),
 'Dark_brown_melamine':((.090,.063,.046,1),.02,.39),
 'Dark_brown_inner_shelves':((.050,.036,.028,1),.02,.62),
 'Glass_clear_visual_proxy':((.78,.89,.87,.23),.0,.12),
 'Satin_metal_reference':((.48,.49,.47,1),.65,.30),
}
class Batch:
 def __init__(self):self.v=[];self.f=[]
 def add(self,v,f):
  k=len(self.v);self.v.extend(tuple(float(x)*.001 for x in p)for p in v)
  self.f.extend(tuple(k+i for i in face)for face in f)
def build(lod):
 bpy.ops.wm.read_factory_settings(use_empty=True)
 near=lod=='near';far=lod=='far'
 g={k:Batch()for k in MAT};parts=[]
 W='Dark_brown_coated_wood';T='Dark_brown_melamine';D='Dark_brown_inner_shelves';G='Glass_clear_visual_proxy';S='Satin_metal_reference'
 def note(role,m,v):
  parts.append({'role':role,'material':m,'boundsMm':[[min(p[i]for p in v),max(p[i]for p in v)]for i in range(3)]})
 def box(role,m,x0,x1,y0,y1,z0,z1):
  assert x1>x0 and y1>y0 and z1>z0
  v=[(x0,y0,z0),(x1,y0,z0),(x1,y1,z0),(x0,y1,z0),(x0,y0,z1),(x1,y0,z1),(x1,y1,z1),(x0,y1,z1)]
  g[m].add(v,[(0,3,2,1),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7),(4,5,6,7)]);note(role,m,v)
 def cylinder(role,m,axis,lo,hi,u0,v0,r,n):
  def point(z,u,v):return (u,v,z)if axis=='z'else(v,z,u)
  v=[point(z,u0+r*cos(2*pi*i/n),v0+r*sin(2*pi*i/n))for z in (lo,hi)for i in range(n)]
  # Polygon end caps preserve closed volume, fewer triangles than center fans.
  f=[tuple(reversed(range(n))),tuple(range(n,2*n))]
  f.extend((i,(i+1)%n,(i+1)%n+n,i+n)for i in range(n));g[m].add(v,f);note(role,m,v)
 # STAFF=-Y; customer=+Y. X+ right from staff. Exact closed nominal W1675 D600 H900.
 # Source plinth/adjuster existence, approximate plinth H60 and four static feet.
 box('plinth-staff',W,-827.5,827.5,-285,-267,4,59.8)
 box('plinth-customer',W,-827.5,827.5,267,285,4,59.8)
 box('plinth-left',W,-827.5,-809.5,-266.8,266.8,4,59.8)
 box('plinth-right',W,809.5,827.5,-266.8,266.8,4,59.8)
 for ix,x in enumerate((-760,760)):
  for iy,y in enumerate((-230,230)):
   if far:box(f'foot-{ix}-{iy}',S,x-9,x+9,y-9,y+9,0,10)
   else:cylinder(f'foot-{ix}-{iy}',S,'z',0,10,x,y,11,16 if near else 8)
 # Exact left display clear W680. Board thickness23 (shelf source, shell estimate).
 # Clear wide chain: 23+680+23+450+23+453+23=1675.
 for name,x0,x1 in [('left',-837.5,-814.5),('divider-left',-134.5,-111.5),('divider-right',338.5,361.5),('right',814.5,837.5)]:
  box(name,W,x0,x1,-300,300,60,900)
 bays=[('display',-814.5,-134.5),('center',-111.5,338.5),('register',361.5,814.5)]
 for name,x0,x1 in bays:
  box('bottom-'+name,W,x0+.2,x1-.2,-299.8,276.8,60.2,83.2)
 # Customer face below glass; no overlap with upper display floor/center top.
 box('customer-display-lower',W,-814.3,-134.7,277,300,60.2,680.8)
 box('customer-center',W,-111.3,338.3,277,300,60.2,876.8)
 box('customer-register',W,361.7,814.3,277,300,60.2,900)
 # Display clear source W680, D535, H191. Glass top t5. Front glass t5 PROXY.
 # FL704 = nominal upper900 - glass t5 - source clear191.
 box('display-floor',D,-814.3,-134.7,-299.8,299.8,681,704)
 box('display-customer-glass',G,-814.3,-134.7,295,300,704.2,894.8)
 box('display-top-glass',G,-814.3,-134.7,-299.8,299.8,895,900)
 # Sliding staff opaque wood doors. Actual leaf thickness/depth and overlap are inferred;
 # rearward interior face y=-240 yields model cavity clear D535 to glass inner +295.
 box('closed-slide-inner',W,-814.3,-464.5,-262.8,-240,704.2,894.8)
 box('closed-slide-outer',W,-484.5,-134.7,-286,-263,704.2,894.8)
 # Center flat top; separate lower register, FL750 approximate from orthographic proportions.
 box('center-top',T,-111.3,338.3,-299.8,299.8,877,900)
 box('register-recessed-top',T,361.7,814.3,-299.8,276.8,727,750)
 # Three actual shelf boards: left large/right small adjustable T23, center fixed T23 reference.
 # Pose absolute FL inferred, source pitch60×3 for adjustable only.
 for role,x0,x1,z0 in [('adjustable-display',-814.3,-134.7,370),('fixed-center',-111.3,338.3,470),('adjustable-register',361.7,814.3,370)]:
  box(role,D,x0,x1,-297.8,276.8,z0,z0+23)
 # Closed single register drawer. Interior W400 D380 H75 source, local reference pose:
 # X388..788; Y-270..110; lower FL630, side top705. Absolute coordinates estimated.
 box('drawer-front',W,363.5,812.5,-298,-282,602,726.8)
 box('drawer-bottom',D,376,800,-281.8,121.8,618,630)
 box('drawer-side-left',D,376,388,-281.8,121.8,630.2,705)
 box('drawer-side-right',D,788,800,-281.8,121.8,630.2,705)
 box('drawer-inner-front',D,388.2,787.8,-281.8,-270,630.2,705)
 box('drawer-inner-rear',D,388.2,787.8,110,121.8,630.2,705)
 # Static visible hardware markers only, actual lock/knob geometry and clearances inferred.
 def disc(role,x,z,ylo,yhi,r):
  if far:box(role,S,x-r,x+r,ylo,yhi,z-r,z+r)
  else:cylinder(role,S,'y',ylo,yhi,z,x,r,20 if near else 8)
 disc('display-inner-pull',-784,804,-265,-263,13)
 disc('display-outer-pull',-165,804,-288,-286.2,13)
 disc('display-lock',-476,804,-288,-286.2,5)
 disc('drawer-lock',588,660,-300,-298.2,5)
 # Near/Mid adjustable shelf positions as shallow independent marks; no structural holes.
 # Four faces (two per adjustable bay), two Y columns, three positions, source pitch60.
 if not far:
  for i,(x0,x1) in enumerate([(-814.48,-814.36),(-134.64,-134.52),(361.52,361.64),(814.36,814.48)]):
   for j,y in enumerate((-230,230)):
    for k,z in enumerate((330,390,450)):
     # draw on clear inside face, keep independent nonintersection
     box(f'pitch-marker-{i}-{j}-{k}',S,x0,x1,y-1.4,y+1.4,z-1.4,z+1.4)
 # All components use separate small inferred seams; no physical joint/load/operation claim.
 assert len(parts)==len({p['role']for p in parts})
 for key,b in g.items():
  if not b.f:continue
  rgba,metal,rough=MAT[key]
  mat=bpy.data.materials.new(key);mat.diffuse_color=rgba;mat.use_nodes=True
  bs=mat.node_tree.nodes.get('Principled BSDF');bs.inputs['Base Color'].default_value=(*rgba[:3],1);bs.inputs['Metallic'].default_value=metal;bs.inputs['Roughness'].default_value=rough;bs.inputs['Alpha'].default_value=rgba[3]
  if key==G:
   if hasattr(mat,'surface_render_method'):mat.surface_render_method='BLENDED'
   elif hasattr(mat,'blend_method'):mat.blend_method='BLEND'
   else:raise RuntimeError('No transparent export material API')
  mesh=bpy.data.meshes.new(key);mesh.from_pydata(b.v,[],b.f);mesh.update()
  assert not mesh.validate(verbose=False,clean_customdata=False)
  obj=bpy.data.objects.new(key,mesh);bpy.context.collection.objects.link(obj);obj.data.materials.append(mat)
  obj['assetId']=ID;obj['lod']=lod;obj['scope']='independent closed nominal showcase; source dims and inferred details separated; not support or operation'
 bpy.context.scene.unit_settings.system='METRIC';bpy.context.scene['sourceDossierGitBlob']=SOURCE
 caps={'near':12000,'mid':3000,'far':500}
 tri=sum(sum(len(p.vertices)-2 for p in o.data.polygons)for o in bpy.context.scene.objects if o.type=='MESH')
 assert tri<=caps[lod],(lod,tri);assert len([b for b in g.values()if b.f])==5
 glb=OUT/(ID+'-'+lod+'.glb')
 bpy.ops.wm.save_as_mainfile(filepath=str(OUT/(ID+'-'+lod+'.blend')))
 bpy.ops.export_scene.gltf(filepath=str(glb),export_format='GLB',export_yup=True,export_apply=True,export_animations=False,export_extras=True)
 record={'assetId':ID,'lod':lod,'triangles':tri,'draws':5,'sha256':hashlib.sha256(glb.read_bytes()).hexdigest(),'bytes':glb.stat().st_size,'parts':parts,'sourceDossierGitBlob':SOURCE,
 'officialNominalMm':[1675,600,900],'actualMaximumEnvelopeVerified':False,
 'sourceConfirmed':{'displayClearMm':[680,535,191],'glassTopT':5,'drawerClearMm':[400,380,75],'shelfT':23,'adjustableShelfCount':2,'fixedShelfCount':1,'sourceAdjustablePitchMm':60,'closedSlidingLeaves':2,'drawerCount':1,'twoLocks':True},
 'inferred':{'shellT':23,'bayClearWidthsMm':[680,450,453],'plinthHeightMm':60,'registerTopFlMm':750,'displayFloorFlMm':704,'frontGlassProxyT':5,'glassOptics':False,'drawerPosition':True,'feetCount':4,'hardwareShape':True,'colorCalibrated':False,'sourceReferenceSeams':True},
 'operationVerified':False,'physicalSupportVerified':False,'installationVerified':False,'electricalVerified':False,'actualDemandFulfilled':False}
 (OUT/(lod+'-parts.json')).write_text(json.dumps(record,indent=2));print(json.dumps({k:v for k,v in record.items()if k!='parts'}))
for lod in ('near','mid','far'):build(lod)
