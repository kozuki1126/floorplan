# Native D OFF fixtures and separate analytic presentation lights; no model-state mutation.
import bpy,sys,json,hashlib,pathlib,struct,math,time,os
from mathutils import Vector
from mathutils.bvhtree import BVHTree
HERE=pathlib.Path(__file__).resolve().parent;sys.path.insert(0,str(HERE))
from path import camera,obstruction_samples,DURATION,CUT,CUTS,STILLS,LENS,SENSOR,H_FOV,V_FOV,EYE
args=sys.argv[sys.argv.index('--')+1:];assert len(args)==10
project,glb,raw,arch_path,ceiling_path,terminal_path,plan_path,prior_c_path,prior,out=map(pathlib.Path,args)
H=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
d=json.loads(project.read_text());r=json.loads(raw.read_text());p=d['project'];plan=json.loads(plan_path.read_text());prior_c=json.loads(prior_c_path.read_text())
assert H(project)=='1d57f37ae36c3cf6a0f8a26932e0cef24deb93e8782f796ce6f1c6e45050f858' and H(glb)=='b3ff51d1d05c8f04f1559daf1c99e697373e34ef67d6ab5007385090fbcf72b6'
assert H(raw)=='ee1c5738ae9374f6bc4afdf54ece1a3710adb1078ea6c3e2592c0d0a982bc80d' and H(arch_path)=='977552fdc3af9b33605b5447ef499be4bc4aeb5ec359d7075784513a2d834c25' and H(ceiling_path)=='806baff7afb9a70167ae2601f77f0d106935b4e2885fe6f15c8300e1500ad65c'
assert H(prior_c_path)=='5d0befc14eeb9a0a756cc5ebef27cbe2ca27edcb8aa651cf727c714dc68d6b44' and prior_c['terminal']=='MUGI_PASSIVE_CEILING_FIXED_FRAME_DIAGNOSTIC_PASS_ONLY'
assert H(prior/'walkthrough-receipt.json')=='a596de87dfca27f14342915acc14279e3a723c5a303f2a228797a7f10e5a196f' and H(prior/'camera-source-rays.json')=='e037c41a8c20f66395720e0efe1134e210afb929fa26844ae2b7a63b588cfc45'
original_receipt=json.loads((prior/'walkthrough-receipt.json').read_text());original_rays=json.loads((prior/'camera-source-rays.json').read_text());term=json.loads(terminal_path.read_text());arch=json.loads(arch_path.read_text());ceil=json.loads(ceiling_path.read_text())
assert H(terminal_path)=='5e44d448630b319390fad2ca75c6a53981890145716aeb2efe081919cc6b9b6e' and term['terminal']=='MUGI_XFX12_OFF_NATIVE_CAD_CG_SCALE_AWARE_ALTERNATE_PASS_ONLY' and term['candidatePassiveSHA']==H(glb) and term['publicChecks']==[85,76,85] and term['originalStrictTerminalSHA']=='ba50ab6d7ae150d52bb7c69160a4a56630fbfddf4f1040b74b39d2b7410c9508' and term['alternateCadSHA']=='26eeeacb8ec8ea0379bcbc21944518147fc0d2634e4f225bfe45f613f200fac3'
assert r['terminal']=='RAW_DETAILED_EXPORT_FIXTURE_AND_AUTHORED_OPENING_PASS_ONLY' and r['projectSha256']==H(project) and r['glbSha256']==H(glb) and r['fixtureCount']==29 and r['allNativeNear'] and r['uniqueSourceAssets']==15
assert len(r['authoredExteriorOpeningIds'])==4 and len(r['authoredInteriorOpeningIds'])==2 and len(r['authoredWalls'])==5 and len(d['ceilings'])==1
assert arch['terminal']=='MUGI_AUTHORED_INTERNAL_GAPS_PASS_NO_LEGACY_RAY_HIT' and all(x['legacyProjectedHitCount']==x['hostSolidHitCount']==0 for x in arch['openingRows'])
assert ceil['terminal']=='ONE_SOURCE_AUTHORED_CEILING_RAW_PASS_ONLY' and ceil['passivePolicy'] is True and ceil['triangles']==12
assert H(plan_path)=='08ac21328cc3adaa42d66c19d01945cfb0a48611387d891f339f6f154edf280c' and plan['terminal']=='MUGI_XFX12_SOURCE_LAYOUT_STATIC_ONLY' and plan['candidateD_SHA']==H(project)
assert original_receipt['header']['resolution']==[320,180] and original_receipt['header']['samples']==4 and original_receipt['header']['denoise'] is False and original_receipt['frames'][0]['camera']==camera(6.5)==prior_c['camera']
CLIP_START=6.5;CLIP_FPS=8;CLIP_COUNT=20;CLIP_TIMES=[CLIP_START+i/CLIP_FPS for i in range(CLIP_COUNT)]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(glb))
scene=bpy.context.scene
imported=list(scene.objects)
assert any(o.type=='MESH' for o in imported)
assert not any(o.type in {'LIGHT','CAMERA'} for o in imported)
scene.unit_settings.system='METRIC';scene.unit_settings.scale_length=1
W,D,Ht=p['frontage'],p['depth'],p['ceilingHeight']
assert (W,D,Ht)==(9.6,12.8,3)
def digest():
 h=hashlib.sha256()
 for o in sorted(imported,key=lambda x:x.name):
  h.update(o.name.encode());h.update(o.type.encode());h.update(struct.pack('<16d',*(v for row in o.matrix_world for v in row)))
  h.update(str(o.hide_render).encode())
  if o.type=='MESH':
   h.update(o.data.name.encode());h.update(str(len(o.data.vertices)).encode());h.update(str(len(o.data.polygons)).encode())
   for v in o.data.vertices:h.update(struct.pack('<3d',*v.co))
   for poly in o.data.polygons:h.update(struct.pack('<II',poly.material_index,len(poly.vertices)));h.update(struct.pack('<'+'I'*len(poly.vertices),*poly.vertices))
   for s in o.material_slots:h.update((s.material.name if s.material else '').encode())
 for mat in sorted({s.material for o in imported if o.type=='MESH' for s in o.material_slots if s.material},key=lambda x:x.name):
  h.update(mat.name.encode());h.update(bytes([mat.use_nodes]))
  if mat.node_tree:
   for node in sorted(mat.node_tree.nodes,key=lambda x:x.name):
    h.update((node.name+'|'+node.bl_idname).encode())
    for s in node.inputs:
     if hasattr(s,'default_value'):
      v=s.default_value;h.update(str(tuple(v) if hasattr(v,'__len__') and not isinstance(v,str) else v).encode())
    if getattr(node,'image',None):h.update(node.image.name.encode())
   for l in sorted(mat.node_tree.links,key=lambda x:(x.from_node.name,x.from_socket.name,x.to_node.name,x.to_socket.name)):
    h.update((l.from_node.name+'|'+l.from_socket.name+'|'+l.to_node.name+'|'+l.to_socket.name).encode())
 return h.hexdigest()

bpy.context.view_layer.update()
initial=digest();assert initial!=prior_c['sourceFingerprint'] and initial!=original_receipt['header']['sourceFingerprint']
# All imported meshes, including glass, treated as physical camera obstacles; no hiding/cut.
verts=[];triangles=[];triangle_owners=[]
for obj in imported:
 if obj.type!='MESH':continue
 assert not obj.hide_render,'unexpected hidden mesh in exact artifact'
 start=len(verts);mesh=obj.data;mesh.calc_loop_triangles()
 verts.extend(tuple(obj.matrix_world@v.co) for v in mesh.vertices)
 triangles.extend(tuple(start+i for i in tri.vertices)for tri in mesh.loop_triangles)
 triangle_owners.extend([obj]*len(mesh.loop_triangles))
assert verts and triangles and len(triangles)==100902
bvh=BVHTree.FromPolygons(verts,triangles,all_triangles=True)
nearest_margin=math.inf;min_forward=math.inf;segments=0;frustum_probes=0
for shot in [[camera(CLIP_START+i/40)for i in range(101)]]:
 for a,b in zip(shot,shot[1:]):
  x,y=Vector(a['blenderXYZm']),Vector(b['blenderXYZm']);length=(y-x).length
  assert length<=.05
  if length>0:
   hit=bvh.ray_cast(x,(y-x).normalized(),length)[0]
   assert hit is None,('continuous camera segment mesh intersection',a['seconds'],b['seconds'])
  segments+=1
 for sample in shot:
  pos=Vector(sample['blenderXYZm']);target=Vector(sample['blenderTargetXYZm'])
  hit=bvh.find_nearest(pos)
  assert hit[0] is not None and hit[3]>=.23,('camera sample clearance HOLD',sample,hit[3])
  nearest_margin=min(nearest_margin,hit[3])
  # camera sphere .20m + half max step .025m < .23m static mesh margin.
  forward=(target-pos).normalized();right=forward.cross(Vector((0,0,1))).normalized();up=right.cross(forward).normalized()
  for h,v in [(0,0),(-1,-1),(-1,1),(1,-1),(1,1)]:
   direction=(forward+right*(h*math.tan(math.radians(H_FOV)/2))+up*(v*math.tan(math.radians(V_FOV)/2))).normalized()
   hit=bvh.ray_cast(pos,direction,.35)
   assert hit[0] is None,('near-frustum obstruction HOLD',sample,h,v,hit[3])
   frustum_probes+=1
  f=bvh.ray_cast(pos,forward,100)
  if f[0] is not None:min_forward=min(min_forward,f[3])
# The authored door is closed: no segment/BVH test spans the deliberate edit cut.
# No real human accessibility, operational clearance, or egress certification.
static_bvh={'terminal':'SYNTHETIC_CAMERA_BVH_PATH_PASS_ONLY','meshTriangles':len(triangles),'segments':segments,'nearFrustumProbes':frustum_probes,'minEyeToMeshSurfaceM':nearest_margin,'minForwardHitM':min_forward if math.isfinite(min_forward)else None,'hardCutSeconds':[],'narrativeSourceCutsSeconds':CUTS,'cameraRadiusM':.20,'sampleMarginM':.23,'scope':'solid imported surfaces only, not real body/egress/door motion'}
assert segments==100 and frustum_probes==505 and nearest_margin>=.23
# Imported physical source only, no hidden legacy front meshes (actual B raw gate independently confirms 5 removed).
legacy_names={'厨房_production_FrontLeftPartition','厨房_production_FrontRightPartition','厨房_production_PortalJamb','厨房_production_PortalHead'}
def base_name(obj):
 v=obj.name.rsplit('.',1);return v[0] if len(v)==2 and v[1].isdigit() else obj.name
assert not any(o.type=='MESH' and base_name(o) in legacy_names for o in imported)
def ancestor_value(obj,key):
 while obj:
  v=obj.get(key)
  if v is not None:return v
  obj=obj.parent
 return None
fixture_ids={f['id']for f in d['fixtures']};window_id='opening-fictional-bakery-mugi-20261227-production-view'
front=[];front_objs=[]
for obj in imported:
 if obj.type!='MESH' or ancestor_value(obj,'facadeRole') is None:continue
 pts=[obj.matrix_world@v.co for v in obj.data.vertices];selected=[v for v in pts if -v.y>=6.38]
 if selected:front.extend(selected);front_objs.append(obj.name)
assert front and len(front_objs)>=30
actual_bbox=[[min(v.x for v in front)+4.8,min(-v.y for v in front)+6.4,min(v.z for v in front)],[max(v.x for v in front)+4.8,max(-v.y for v in front)+6.4,max(v.z for v in front)]]
assert all(abs(x-y)<1e-5 for a,b in zip(actual_bbox,original_receipt['header']['cameraBvh']['actualFrontFacadeBBoxPlanM'])for x,y in zip(a,b)),('actual imported front bbox drift',actual_bbox,original_receipt['header']['cameraBvh']['actualFrontFacadeBBoxPlanM'])
aperture=[Vector((x-4.8,-(5.3-6.4),z))for x in [1.1,4.1]for z in [.95,2.35]]
def camera_axes(s):
 pos=Vector(s['blenderXYZm']);target=Vector(s['blenderTargetXYZm']);forward=(target-pos).normalized();right=forward.cross(Vector((0,0,1))).normalized();up=right.cross(forward).normalized();return pos,forward,right,up
def margin(s,points):
 pos,f,right,up=camera_axes(s);m=1.
 for v in points:
  q=v-pos;depth=q.dot(f);assert depth>0
  h=q.dot(right)/(depth*math.tan(math.radians(H_FOV)/2));vv=q.dot(up)/(depth*math.tan(math.radians(V_FOV)/2));m=min(m,(1-abs(h))/2,(1-abs(vv))/2)
 return m
# Front source bbox is a provenance check only. No unexecuted exterior/window actual-path claim for this aisle excerpt.
static_bvh['actualFrontFacadeBBoxPlanM']=actual_bbox
# Fixed 4px camera ray sampling; source ownership, not glass transmission or operations.
ray_rows=[]
for t in [8.0]:
 s=camera(t);pos,forward,right,up=camera_axes(s);counts={};sources={};window_aperture=0;window_hits=0
 for yy in range(2,180,4):
  for xx in range(2,320,4):
   h=(xx+.5)/320*2-1;v=1-(yy+.5)/180*2;direction=(forward+right*(h*math.tan(math.radians(H_FOV)/2))+up*(v*math.tan(math.radians(V_FOV)/2))).normalized()
   ray=bvh.ray_cast(pos,direction,100)
   if ray[2]is not None:
    obj=triangle_owners[ray[2]];sid=ancestor_value(obj,'selectableId');role=ancestor_value(obj,'facadeRole');kind='source-fixture'if sid in fixture_ids else 'registered-window'if sid==window_id else 'facade-role'if role is not None else 'other-source-mesh';counts[kind]=counts.get(kind,0)+1
    if sid is not None:sources[sid]=sources.get(sid,0)+1
   else:counts['world-no-hit']=counts.get('world-no-hit',0)+1
   if t==13.5 and direction.y>0:
    depth=(1.1-pos.y)/direction.y;q=pos+direction*depth
    if depth>0 and -3.7+.05<q.x<-.7-.05 and .95+.05<q.z<2.35-.05:
     window_aperture+=1
     if ray[2]is not None and ancestor_value(triangle_owners[ray[2]],'selectableId')==window_id:window_hits+=1
 assert sum(counts.values())==3600
 if t==2.5:assert counts.get('facade-role',0)>=100,('front source-role visibility HOLD',counts)
 if t==8.0:assert counts.get('source-fixture',0)>=30 and len(set(sources)&fixture_ids)>=2,('customer source fixture first hit HOLD',counts,sources)
 if t==13.5:assert window_aperture>=1000 and window_hits>=100,('authored window first hit HOLD',window_aperture,window_hits,counts)
 ray_rows.append({'seconds':t,'shot':s['shot'],'counts':counts,'sourceIdHitCounts':sources,'windowProjectionRays':window_aperture,'registeredWindowFirstHits':window_hits,'legacyFrontObjectsPresent':0})
# Each actual output camera pose has its own independent near clearance and source-ray receipt.
clip_frames=[]
for index,t in enumerate(CLIP_TIMES):
 sample=camera(t);pos,forward,right,up=camera_axes(sample);hit=bvh.find_nearest(pos);assert hit[0]is not None and hit[3]>=.23,('clip frame eye HOLD',index,hit[3]);near=0
 for hh,vv in [(0,0),(-1,-1),(-1,1),(1,-1),(1,1)]:
  direction=(forward+right*(hh*math.tan(math.radians(H_FOV)/2))+up*(vv*math.tan(math.radians(V_FOV)/2))).normalized();assert bvh.ray_cast(pos,direction,.35)[0]is None,('clip frame near-frustum HOLD',index,hh,vv);near+=1
 hit_ids={};counts={}
 for yy in range(2,180,4):
  for xx in range(2,320,4):
   h=(xx+.5)/320*2-1;v=1-(yy+.5)/180*2;direction=(forward+right*(h*math.tan(math.radians(H_FOV)/2))+up*(v*math.tan(math.radians(V_FOV)/2))).normalized();ray=bvh.ray_cast(pos,direction,100)
   if ray[2]is None:counts['world']=counts.get('world',0)+1;continue
   obj=triangle_owners[ray[2]];sid=ancestor_value(obj,'selectableId');kind='source-fixture'if sid in fixture_ids else 'source-mesh';counts[kind]=counts.get(kind,0)+1
   if sid in fixture_ids:hit_ids[sid]=hit_ids.get(sid,0)+1
 assert sum(counts.values())==3600 and counts.get('source-fixture',0)>=30 and len(hit_ids)>=2,('per clip frame source fixture visibility HOLD',index,counts,hit_ids)
 clip_frames.append({'frame':index,'sceneSeconds':t,'camera':sample,'eyeToMeshSurfaceM':hit[3],'nearFrustumProbes':near,'firstHitCounts':counts,'sourceFixtureFirstHits':hit_ids})
assert len(clip_frames)==20 and sum(x['nearFrustumProbes']for x in clip_frames)==100


ceiling_id=ceil['ceilingId'];lid={z['id']for z in plan['rows']};assert len(lid)==12
ceiling_objects=[o for o in imported if o.type=='MESH' and ancestor_value(o,'selectableId')==ceiling_id];assert len(ceiling_objects)==1;co=ceiling_objects[0];co.data.calc_loop_triangles();assert len(co.data.loop_triangles)==12
def passive_material(obj):
 for slot in obj.material_slots:
  mat=slot.material;assert mat and mat.use_nodes
  for node in mat.node_tree.nodes:
   if node.type=='BSDF_PRINCIPLED':
    c=node.inputs.get('Emission Color');s=node.inputs.get('Emission Strength')
    assert c is not None and s is not None and ((not c.is_linked and all(abs(float(v))<1e-8 for v in c.default_value[:3])) or (not s.is_linked and abs(float(s.default_value))<1e-8))
passive_material(co)
new_objects=[o for o in imported if o.type=='MESH' and ancestor_value(o,'selectableId')in lid];assert len(new_objects)==36
light_rows=[]
for row in plan['rows']:
 id=row['id'];objs=[o for o in new_objects if ancestor_value(o,'selectableId')==id];assert len(objs)==3
 for o in objs:o.data.calc_loop_triangles();passive_material(o)
 assert sum(len(o.data.loop_triangles)for o in objs)==1392
 diff=[o for o in objs if 'inactive_diffuser' in o.name];assert len(diff)==1;diff=diff[0];assert len(diff.data.loop_triangles)==212
 pts=[diff.matrix_world@v.co for v in diff.data.vertices];lo=[min(v[i]for v in pts)for i in range(3)];hi=[max(v[i]for v in pts)for i in range(3)]
 loc=row['presentationOnlyAreaLightPlan']['centerBlenderM'];assert all(abs(a-b)<1e-5 for a,b in zip(lo,[loc[0]-.605,loc[1]-.038,2.89])) and all(abs(a-b)<1e-5 for a,b in zip(hi,[loc[0]+.605,loc[1]+.038,2.911]))
 probes=[]
 for dx in (-.35,0,.35):
  for dy in (-.025,0,.025):
   pt=Vector((loc[0]+dx,loc[1]+dy,loc[2]));up=bvh.ray_cast(pt,Vector((0,0,1)),.008);down=bvh.ray_cast(pt,Vector((0,0,-1)),.05)
   assert up[2]is not None and triangle_owners[up[2]]==diff and .0009<=up[3]<=.007 and down[0]is None,('diffuser ray/near downward HOLD',id,dx,dy,up,down)
   probes.append({'dx':dx,'dy':dy,'upHitMm':up[3]*1000,'downClearMm':50})
 light_rows.append({'id':id,'centerBlenderM':loc,'diffuserBBoxM':[lo,hi],'sourceMeshes':3,'sourceTriangles':1392,'diffuserTriangles':212,'poseProbes':probes,'proxyAreaSizeM':[1.210,.076],'proxyPowerW':36,'nativeState':'OFF'})
# Baseline C minus added fixture subtrees for geometric measurement only; full native D is rendered unchanged.
old_tris=[t for t,o in zip(triangles,triangle_owners)if o not in new_objects];old_owners=[o for o in triangle_owners if o not in new_objects];assert len(old_tris)==84198
old_bvh=BVHTree.FromPolygons(verts,old_tris,all_triangles=True)
sample=camera(6.5);pos,f,right,up=camera_axes(sample)
counts={};old_counts={};transitions={};old_fx={};actual_fx={};lamp_hits={}
for yy in range(2,180,4):
 for xx in range(2,320,4):
  h=(xx+.5)/320*2-1;v=1-(yy+.5)/180*2;direction=(f+right*(h*math.tan(math.radians(H_FOV)/2))+up*(v*math.tan(math.radians(V_FOV)/2))).normalized()
  def role(ray,owners):
   if ray[2]is None:return 'world',None
   obj=owners[ray[2]];sid=ancestor_value(obj,'selectableId')
   return ('source-light',sid)if sid in lid else ('source-fixture',sid)if sid in fixture_ids else ('ceiling',sid)if obj==co else ('source-mesh',sid)
  a=old_bvh.ray_cast(pos,direction,100);b=bvh.ray_cast(pos,direction,100);ar,asid=role(a,old_owners);br,bsid=role(b,triangle_owners)
  old_counts[ar]=old_counts.get(ar,0)+1;counts[br]=counts.get(br,0)+1
  if ar=='source-fixture':old_fx[asid]=old_fx.get(asid,0)+1
  if br=='source-fixture':actual_fx[bsid]=actual_fx.get(bsid,0)+1
  if br=='source-light':
   assert ar=='ceiling' and b[3]<a[3];lamp_hits[bsid]=lamp_hits.get(bsid,0)+1
  else:assert (ar,asid)==(br,bsid) and (a[3] is None and b[3] is None or abs(a[3]-b[3])<1e-6)
  k=ar+'->'+br;transitions[k]=transitions.get(k,0)+1
assert old_counts==prior_c['newCounts'] and old_fx==actual_fx==prior_c['fixtureHitsExact'] and counts.get('world',0)==0 and counts.get('source-light',0)>0
def point(obj,target):obj.rotation_euler=(Vector(target)-obj.location).to_track_quat('-Z','Y').to_euler()
def light(name,loc,power,size,target):
 ld=bpy.data.lights.new(name,'AREA');ld.energy=power;ld.shape='DISK';ld.size=size
 o=bpy.data.objects.new(name,ld);scene.collection.objects.link(o);o.location=loc;point(o,target)
world=bpy.data.worlds.new('DIAGNOSTIC neutral environment');world.use_nodes=True
world.node_tree.nodes['Background'].inputs[0].default_value=(.65,.65,.65,1);world.node_tree.nodes['Background'].inputs[1].default_value=.45;scene.world=world
light('DIAGNOSTIC exterior key',(W*.5,-D*.85,Ht*2.1),2600,8,(0,0,1))
light('DIAGNOSTIC overhead fill',(-W*.35,D*.2,Ht*3),1800,9,(0,0,0))
light('DIAGNOSTIC rear fill',(W*.4,D*.7,Ht*2),1100,7,(0,0,1))

camdata=bpy.data.cameras.new('DIAGNOSTIC walkthrough camera')
cam=bpy.data.objects.new('DIAGNOSTIC walkthrough camera',camdata);scene.collection.objects.link(cam);scene.camera=cam
camdata.type='PERSP';camdata.sensor_fit='HORIZONTAL';camdata.sensor_width=SENSOR;camdata.lens=LENS;camdata.clip_start=.05;camdata.clip_end=1000
scene.render.engine='CYCLES';scene.cycles.device='CPU';scene.cycles.seed=17
scene.cycles.max_bounces=6;scene.cycles.diffuse_bounces=3;scene.cycles.glossy_bounces=3;scene.cycles.transmission_bounces=4
scene.cycles.use_denoising=False;scene.render.threads_mode='FIXED';scene.render.threads=1
scene.render.resolution_percentage=100;scene.render.image_settings.file_format='PNG';scene.render.image_settings.color_mode='RGB';scene.render.film_transparent=False
scene.view_settings.view_transform='AgX';scene.view_settings.exposure=0;scene.view_settings.gamma=1


scene.render.resolution_x=640;scene.render.resolution_y=360;scene.cycles.samples=16;scene.cycles.use_adaptive_sampling=False;scene.cycles.adaptive_threshold=.01;scene.render.fps=8
assert bpy.app.version_string==original_receipt['header']['renderer'] and scene.cycles.seed==17 and not scene.cycles.use_denoising
assert not out.exists();out.mkdir(parents=True)
cam.location=sample['blenderXYZm'];point(cam,sample['blenderTargetXYZm']);bpy.context.view_layer.update();assert digest()==initial
def scene_lights():
 return sorted([{'name':o.name,'loc':list(o.location),'rot':list(o.rotation_euler),'energy':o.data.energy,'shape':o.data.shape,'size':o.data.size,'sizeY':o.data.size_y,'color':list(o.data.color)}for o in scene.objects if o.type=='LIGHT'],key=lambda x:x['name'])
# Exact prior approved diagnostic light rig B held constant in ALL arms, only CGI props change.
from props import build as build_props,remove as remove_props
rig0=scene_lights();assert len(rig0)==3
for row in light_rows:
 ld=bpy.data.lights.new('PRESENTATION_ONLY__'+row['id'],'AREA');ld.energy=36;ld.shape='RECTANGLE';ld.size=1.210;ld.size_y=.076;ld.color=(1,1,1)
 o=bpy.data.objects.new(ld.name,ld);scene.collection.objects.link(o);o.location=row['centerBlenderM'];o.rotation_euler=(0,0,0)
rig=scene_lights();assert len(rig)==15 and [x for x in rig if not x['name'].startswith('PRESENTATION_ONLY__')]==rig0
prior_actual=json.loads(pathlib.Path('/tmp/mugi-xfx-presentation-actual/receipt.json').read_text());B0=next(x for x in prior_actual['arms'] if x['arm']=='B')
assert rig==B0['sceneLights'] and initial==prior_actual['sourceFingerprint']
# Independent close still: original timeline and all prior geometry proofs above
# remain exact. Do not replace original t6.5 camera or edit path.py.
from bpy_extras.object_utils import world_to_camera_view
from itertools import product
static_path=HERE/'static-close-receipt.json'
assert H(static_path)=='fa77b58fe85e290ff77e43939269cde8d7d09cfa927c4f232fabdb311cf7445e' and H(HERE/'props.py')=='0dcc28bef864f9ef48ac5a385a2d04408d4d891b80afe53a6fa4a4d1d5ad5bb8' and H(HERE/'static-receipt.json')=='691d9652572e72a4cc73e37d3c791312a6f4d5f117bf4547ab595692da1eb203' and H(HERE/'path.py')=='f5f7f7d883492ec605619fb745216199c46825722adf6d9d87ccde58aedf8e86'
static=json.loads(static_path.read_text());assert static['terminal']=='PASS_STATIC_SOURCE_CLOSE_SHOT_PROJECTION_ONLY_NOT_ACTUAL' and static['sourceGLBSHA']==H(glb)
oldhd=pathlib.Path('/tmp/mugi-shelf-dressing-HD-actual-NEW/receipt.json')
assert H(oldhd)=='18eed732d09bfeb38a3356cdd57d2e4726711d5368748fd256990dc864a9cb92'
old_hd=json.loads(oldhd.read_text());assert static['priorHDReceiptSHA']==H(oldhd) and old_hd['sourceFingerprint']==initial and old_hd['priorRig']==rig
assert H(pathlib.Path('/tmp/mugi-shelf-dressing-HD-actual-NEW/B.png'))=='ec930c2fd43e3169079c522198a51bb7e31d2f9ab63c0deb3048c2d1b5f7eb52'
# Fixed camera plan x4.45,y9.25,z1.55m; target shelf B x3.6,y7.3,z1.18m.
# Independent shot; no time/route/safety claim.
close={'name':'independent-shelf-b-oblique-detail','planXYZm':[4.45,9.25,1.55],'planTargetXYZm':[3.6,7.3,1.18],'blenderXYZm':[-.35,-2.85,1.55],'blenderTargetXYZm':[-1.2,-.9,1.18]}
cam.location=close['blenderXYZm'];point(cam,close['blenderTargetXYZm']);camdata.lens=35.
scene.cycles.samples=32;assert scene.render.resolution_x==640 and scene.render.resolution_y==360 and scene.cycles.seed==17 and not scene.cycles.use_denoising and scene.render.threads==1
bpy.context.view_layer.update();assert digest()==initial and scene_lights()==rig
pos,forward,right,up=camera_axes(close);th=36/(2*35.);tv=th*9/16
nh=bvh.find_nearest(pos);assert nh[0]is not None and nh[3]>=.23 and abs(nh[3]-static['candidate']['nearestSource']['distance'])<.002
source_near=[]
for h,v in [(0,0),(-1,-1),(-1,1),(1,-1),(1,1)]:
 d=(forward+right*h*th+up*v*tv).normalized();q=bvh.ray_cast(pos,d,.35);assert q[0]is None;source_near.append([h,v])
collection,objects,rows=build_props(scene,bvh,triangle_owners,ancestor_value)
assert rows==old_hd['propEvidence']['rows'],'same source 48 actual prop shape/pose/support row changed HOLD'
vv=[];tt=[];oo=[]
for obj in objects:
 me=obj.data;me.calc_loop_triangles();start=len(vv);vv.extend(tuple(obj.matrix_world@v.co)for v in me.vertices);tt.extend(tuple(start+i for i in tri.vertices)for tri in me.loop_triangles);oo.extend([obj]*len(me.loop_triangles))
assert len(tt)==6208 and len(objects)==48
pbvh=BVHTree.FromPolygons(vv,tt,all_triangles=True);pn=pbvh.find_nearest(pos);assert pn[0]is not None and pn[3]>=1.79
for h,v in source_near:assert pbvh.ray_cast(pos,(forward+right*h*th+up*v*tv).normalized(),.35)[0]is None
TARGET='fixture-fictional-bakery-mugi-20261227-bread-b';focus=[o for o in objects if o['visualHostReference']==TARGET];assert len(focus)==16
staticp={x['id']:x for x in static['candidate']['targetProps']};assert set(staticp)=={o.name for o in focus}
from statistics import median
projrows=[];clear=0
for o in sorted(focus,key=lambda x:x.name):
 corners=[o.matrix_world@v.co for v in o.data.vertices];lo=[min(v[i]for v in corners)for i in range(3)];hi=[max(v[i]for v in corners)for i in range(3)]
 q=[world_to_camera_view(scene,cam,Vector(v))for v in product(*zip(lo,hi))]
 assert all(v.z>0 for v in q)
 box=[[min(v.x for v in q)*640,(1-max(v.y for v in q))*360],[max(v.x for v in q)*640,(1-min(v.y for v in q))*360]]
 expected=staticp[o.name]['box'];assert all(abs(a-b)<.1 for i in (0,1) for a,b in zip(box[i],expected[i])),(o.name,box,expected)
 assert box[0][0]>=64 and box[0][1]>=64 and box[1][0]<=576 and box[1][1]<=296
 front=Vector(((lo[0]+hi[0])/2,lo[1],(lo[2]+hi[2])/2));delta=front-pos;rr=bvh.ray_cast(pos,delta.normalized(),delta.length-.003)
 actual_owner=ancestor_value(triangle_owners[rr[2]],'selectableId') if rr[2] is not None else None
 expected_hit=staticp[o.name]['sourceHit'];assert (rr[2] is None)==(expected_hit is None)
 if expected_hit:assert actual_owner==expected_hit['owner']
 else:clear+=1
 projrows.append({'id':o.name,'role':o['authoredRole'],'bboxPx':box,'sizePx':[box[1][0]-box[0][0],box[1][1]-box[0][1]],'sourceCenterHitOwner':actual_owner})
assert clear==14 and median([x['sizePx'][0]for x in projrows])>=50 and median([x['sizePx'][1]for x in projrows])>=20
# Full actual HD pixel-center source+prop BVH. No claim first-hit pixel equals
# appearance, no source transparency hidden or glass removed.
hits={};sourceTransitions={};all_pixels=0;sourceCounts={}
for yy in range(360):
 for xx in range(640):
  h=(xx+.5)/640*2-1;v=1-(yy+.5)/360*2;direction=(forward+right*h*th+up*v*tv).normalized()
  a=bvh.ray_cast(pos,direction,100);p=pbvh.ray_cast(pos,direction,100)
  owner=ancestor_value(triangle_owners[a[2]],'selectableId') if a[2] is not None else None
  sid=str(owner);sourceCounts[sid]=sourceCounts.get(sid,0)+1
  if p[2] is not None and (a[2] is None or p[3]<a[3]):
   o=oo[p[2]];hits[o.name]=hits.get(o.name,0)+1
   k=sid+'->'+str(o['visualHostReference']);sourceTransitions[k]=sourceTransitions.get(k,0)+1
  all_pixels+=1
assert all_pixels==230400
fh={o.name:hits[o.name]for o in focus if o.name in hits}
tiers={tier:sum(id.startswith('CG_ONLY_BAKERY_PROP_2_'+str(tier)+'_') for id in fh)for tier in (1,2)}
roles={o['authoredRole']for o in focus if o.name in fh}
assert len(fh)>=8 and sum(fh.values())>=1000 and min(tiers.values())>=3 and roles=={'roll','baton','wrapped'},('target visible detail HOLD',fh,tiers,roles)
assert digest()==initial and scene_lights()==rig
# Independent wood-post material diagnostic. Close source geometry and sightline
# checks above all exact; original close B32 image is frozen A0 historical proof.
from post_grain import find_target,apply as apply_grain,assert_after as assert_grain,restore as restore_grain
post_receipt=HERE/'raw-post-receipt.json';assert H(post_receipt)=='6902a32f9d2829984208a14dfd908f02edb4998a2a93aea6320627c80361af93' and H(HERE/'post_grain.py')=='d30926ef9074670c4a9cbb9aebbad933884f81a825e235cb621882836b66b960'
rp=json.loads(post_receipt.read_text());assert rp['terminal']=='PASS_SOURCE_NKB120_POST_AXES_AND_RAW_ROI_ONLY_NOT_RENDERED' and rp['sourceDGLB']==H(glb)
prior_close=pathlib.Path('/tmp/mugi-shelf-dressing-close-actual-NEW');assert H(prior_close/'receipt.json')=='e4170c1f5cbe7ca62769632a91757e19261c5aeaddfaf016451dfed290ca390c' and H(prior_close/'B.png')=='c9b430ff3e6bb5277ad5e680152396ddb2810f71daffc86752de61a72a59a9f3'
pc=json.loads((prior_close/'receipt.json').read_text());assert pc['sourceFingerprint']==initial and pc['priorRig']==rig and pc['propEvidence']['rows']==rows and pc['independentCamera']==close and pc['propEvidence']['targetFirstHitPixels']==sum(fh.values())==6819
targetObj,targetIds=find_target(imported,ancestor_value);targetObj.data.calc_loop_triangles();owned=[i for i,o in enumerate(triangle_owners)if o==targetObj];assert len(owned)==228
postHits={}
for ix,tr in zip(owned,targetObj.data.loop_triangles):
 if tr.polygon_index in targetIds:
  cx=sum((targetObj.matrix_world@targetObj.data.vertices[i].co).x for i in tr.vertices)/3
  postHits[ix]='postL'if cx<-1.2 else'postR'
assert len(postHits)==24
roi_actual={}
for name,rec in rp['rois'].items():
 x0,y0,x1,y1=rec['rect'];step=rec['step'];stats={}
 for yy in range(y0,y1,step):
  for xx in range(x0,x1,step):
   h=(xx+.5)/640*2-1;v=1-(yy+.5)/360*2;direction=(forward+right*h*th+up*v*tv).normalized()
   sr=bvh.ray_cast(pos,direction,100);pr=pbvh.ray_cast(pos,direction,100)
   assert sr[2]is not None and (pr[2]is None or pr[3]>=sr[3]),('fixed ROI source ownership/prop occlusion HOLD',name,xx,yy)
   o=triangle_owners[sr[2]];own=ancestor_value(o,'selectableId')
   if sr[2]in postHits:k=postHits[sr[2]]
   elif name=='woodCounter'and own==TARGET and any(.29<sl.material.node_tree.nodes.get('Principled BSDF').inputs['Base Color'].default_value[0]<.31 for sl in o.material_slots):k=TARGET+'/wood'
   elif name=='frameHorizontal'and o==targetObj:k=TARGET+'/frame'
   elif name in ('wall','window'):k=str(own)+'/'
   elif name=='floor'and own is None and 'Shell_Floor' in o.name:k='None/Shell_Floor'
   else:k='unexpected:'+str(own)+'/'+o.name
   stats[k]=stats.get(k,0)+1
 assert stats==rec['rawFirstHit'],(name,stats,rec['rawFirstHit'])
 roi_actual[name]=stats
# Prop control explicitly fixed before actual. Probe 7×7; report identity
# and only admit same wrapped role if all rays agree.
wrapped='CG_ONLY_BAKERY_PROP_2_1_2_3';propROI=[332,226,339,233];wrapHits=0
for yy in range(propROI[1],propROI[3]):
 for xx in range(propROI[0],propROI[2]):
  h=(xx+.5)/640*2-1;v=1-(yy+.5)/360*2;direction=(forward+right*h*th+up*v*tv).normalized()
  sr=bvh.ray_cast(pos,direction,100);pr=pbvh.ray_cast(pos,direction,100)
  if pr[2]is not None and (sr[2]is None or pr[3]<sr[3]) and oo[pr[2]].name==wrapped:wrapHits+=1
# Fixed optional diagnostic only, not a gate weakened after observation.
# Non-target source controls and full props graph are mandatory regardless.
proof={'terminal':'MUGI_D_NKB_B_POST_GRAIN_ACTUAL_PENDING','sourceGLBSHA':H(glb),'sourceFingerprint':initial,'priorCloseSHA':H(prior_close/'B.png'),'priorCloseReceiptSHA':H(prior_close/'receipt.json'),'sourcePostReceiptSHA':H(post_receipt),'camera':close,'lensMm':35,'resolution':[640,360],'samples':32,'seed':17,'denoise':False,'rig':rig,'propsExactRows':rows,'propFirstHitPixels':sum(fh.values()),'actualTargetTriangles':24,'roiActualRawSourceOwnership':roi_actual,'propControl':{'bbox':propROI,'expectedWrappedFirstHitPixels':wrapHits,'total':49,'scope':'fixed diagnostic only; not a gate or posthoc ROI selection'},'arms':[]}
def save():(out/'receipt.json').write_text(json.dumps(proof,ensure_ascii=False,indent=2)+'\n')
save()
for arm in ('A0','B','A1'):
 assert digest()==initial and scene_lights()==rig
 h=None
 if arm=='B':
  h=apply_grain(imported,objects,ancestor_value);proof['grainScope']=h['proof'];assert_grain(h);assert digest()!=initial;save()
 file=out/(arm+'.png');scene.render.filepath=str(file);start=time.monotonic();bpy.ops.render.render(write_still=True);assert file.stat().st_size>1000 and scene_lights()==rig
 if h is not None:assert_grain(h);restore_grain(h)
 assert digest()==initial and scene_lights()==rig
 proof['arms'].append(dict(arm=arm,sha256=H(file),elapsedSeconds=round(time.monotonic()-start,3),nativeFingerprintRestoredExact=True));save()
proof['terminal']='MUGI_D_NKB_B_POST_GRAIN_ACTUAL_IMAGES_COMPARE_PENDING';save()
remove_props(scene,collection,objects);assert digest()==initial and scene_lights()==rig
