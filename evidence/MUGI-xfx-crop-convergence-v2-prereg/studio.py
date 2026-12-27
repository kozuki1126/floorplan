# Native D OFF fixtures and separate analytic presentation lights; no model-state mutation.
import bpy,sys,json,hashlib,pathlib,struct,math,time,os
from mathutils import Vector
from mathutils.bvhtree import BVHTree
def canon(x):return json.dumps(x,sort_keys=True,ensure_ascii=False,allow_nan=False,separators=(",",":")).encode()
def req(ok,why):
 if not ok:raise ValueError(why)

def stable(v):
 if isinstance(v,(str,bool,int,float)) or v is None:return v
 try:return tuple(v)
 except TypeError:return str(v)

def supplementary(objects,normalize_target=False):
 """Independent imported source fingerprint, including UVs/colors/packed images and visibility."""
 h=hashlib.sha256()
 def add(x):h.update(canon(x));h.update(b"\n")
 mats=set();images=set()
 for o in sorted(objects,key=lambda x:x.name):
  add([o.name,o.type,o.parent.name if o.parent else None,o.hide_render,o.hide_viewport,o.hide_get(),list(o.users_collection[i].name for i in range(len(o.users_collection))),[[float(v) for v in r] for r in o.matrix_world]])
  if o.type!="MESH":continue
  m=o.data
  add([m.name,len(m.vertices),len(m.polygons),len(m.edges),len(m.loops),m.uv_layers.active.name if m.uv_layers.active else None])
  for v in m.vertices:h.update(struct.pack("<3d",*v.co))
  for p in m.polygons:add([list(p.vertices),p.material_index,p.use_smooth])
  for uv in m.uv_layers:
   add([uv.name,uv.active_render,len(uv.data)])
   for q in uv.data:h.update(struct.pack("<2d",*q.uv))
  for a in m.color_attributes:
   add([a.name,a.domain,a.data_type,len(a.data)])
   for q in a.data:h.update(struct.pack("<4d",*q.color))
  for s in o.material_slots:
   add([s.link,s.material.name if s.material else None])
   if s.material:mats.add(s.material)
 for mat in sorted(mats,key=lambda x:x.name):
  add([mat.name,mat.use_nodes,list(mat.diffuse_color),mat.metallic,mat.roughness])
  if mat.node_tree:
   for node in sorted(mat.node_tree.nodes,key=lambda x:x.name):
    add([node.name,node.bl_idname,[(q.name,("exact-target-emission-socket" if normalize_target and mat.name=="天井・白" and node.bl_idname=="ShaderNodeBsdfPrincipled" and q.name in {"Emission Color","Emission Strength"} else stable(q.default_value))) for q in node.inputs if hasattr(q,"default_value")]])
    im=getattr(node,"image",None)
    if im:images.add(im);add([node.name,im.name])
   add(sorted([(q.from_node.name,q.from_socket.name,q.to_node.name,q.to_socket.name) for q in mat.node_tree.links]))
 for im in sorted(images,key=lambda x:x.name):
  add([im.name,im.source,list(im.size),im.colorspace_settings.name,im.alpha_mode,len(im.packed_files)])
  # GLB's embedded textures must remain packed: no external lookup or replacement.
  req(len(im.packed_files)>0,"unpacked source texture HOLD "+im.name)
  for p in im.packed_files:
   h.update(hashlib.sha256(p.packed_file.data).digest())
 return h.hexdigest()

HERE=pathlib.Path(__file__).resolve().parent;sys.path.insert(0,str(HERE))
from path import camera,obstruction_samples,DURATION,CUT,CUTS,STILLS,LENS,SENSOR,H_FOV,V_FOV,EYE
args=sys.argv[sys.argv.index('--')+1:];assert len(args)==12
project,glb,raw,arch_path,ceiling_path,terminal_path,plan_path,prior_c_path,prior,priorB,prior64,out=map(pathlib.Path,args)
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
assert H(priorB/'receipt.json')=='7683dc5ef2e24fc64238a299ef70a3b93bc95b17c96d03388f27112caab1d6da' and H(priorB/'comparison.json')=='944f9bf90e76b0e544112a3bba14f7c338050d3b47b9654ce88466c7dc862848' and H(priorB/'B.png')=='dd1dc5c2c791ce8e5e0c8f2e843c2b5672ac74ebf5b70b5208bed3c7843457ac'
priorBrec=json.loads((priorB/'receipt.json').read_text());priorBcmp=json.loads((priorB/'comparison.json').read_text())
assert priorBcmp['terminal']=='MUGI_XFX12_PRESENTATION_ANALYTIC_LIGHT_RESPONSE_DIAGNOSTIC_PASS_ONLY' and priorBrec['sourceFingerprint']=='334eef9d01141e7f80a90db5386f2df4ecff6656d9126fa4290a80fb486bb7e5' and priorBrec['camera']==camera(6.5) and priorBrec['resolution']==[320,180] and priorBrec['samples']==4 and priorBrec['seed']==17 and priorBrec['denoise'] is False
assert H(prior64/'guide-receipt.json')=='0bd039d98365f81e33f6e9d3bd307745cf1eb84f7779db9934e3774d78ed8753' and H(prior64/'guide-range.json')=='ad435f243dac7271d33e8d60d0150dd95a28880f93c6a45e03a94f86e479a93b' and H(prior64/'B64.png')=='9ab85a9fd5958cfd7c2c93bcd436224daa2ce3e63a0e65d86a6a3dc356e2ec35'
prior64r=json.loads((prior64/'guide-receipt.json').read_text());prior64range=json.loads((prior64/'guide-range.json').read_text())
assert prior64r['terminal']=='MUGI_XFX12_B64_TRUE_GUIDE_TECHNICAL_CAPTURE_RANGE_PENDING' and prior64range['terminal']=='HOLD_MUGI_XFX12_B64_TRUE_GUIDE_RANGE' and prior64range['guide']['albedo']['outOfRangeComponents']==696 and prior64range['guide']['albedo']['outOfRangePixels']==233
assert prior64r['sourceFingerprint']==priorBrec['sourceFingerprint'] and prior64r['camera']==priorBrec['camera'] and prior64r['resolution']==[960,540] and prior64r['samples']==64 and prior64r['denoise'] is False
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
initial=digest();assert initial=='334eef9d01141e7f80a90db5386f2df4ecff6656d9126fa4290a80fb486bb7e5' and initial!=prior_c['sourceFingerprint'];supp_initial=supplementary(imported);assert supp_initial==prior64r['sourceSupplementaryInitial']==prior64r['sourceSupplementaryFinal']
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


scene.render.resolution_x=960;scene.render.resolution_y=540;scene.cycles.samples=64;scene.cycles.use_adaptive_sampling=False;scene.cycles.adaptive_threshold=.01;scene.render.fps=8
assert bpy.app.version_string==original_receipt['header']['renderer'] and scene.cycles.seed==17 and not scene.cycles.use_denoising and scene.cycles.device=='CPU' and scene.render.threads==1
assert [scene.cycles.max_bounces,scene.cycles.diffuse_bounces,scene.cycles.glossy_bounces,scene.cycles.transmission_bounces]==[6,3,3,4]
assert scene.view_settings.view_transform=='AgX' and scene.view_settings.exposure==0 and scene.view_settings.gamma==1 and not scene.render.film_transparent
assert json.loads(json.dumps(static_bvh))==priorBrec['cameraBvh'] and transitions==priorBrec['nativeGeometryRayTransitions'] and actual_fx==priorBrec['originalFloorFixtureHits'] and lamp_hits==priorBrec['visibleNativeLightHits'] and light_rows==priorBrec['perLightSourceAndRayProof']
assert not out.exists();out.mkdir(parents=True)
cam.location=sample['blenderXYZm'];point(cam,sample['blenderTargetXYZm']);bpy.context.view_layer.update();assert digest()==initial and supplementary(imported)==supp_initial
def scene_lights():
 return sorted([{'name':o.name,'loc':list(o.location),'rot':list(o.rotation_euler),'energy':o.data.energy,'shape':o.data.shape,'size':o.data.size,'sizeY':o.data.size_y,'color':list(o.data.color)}for o in scene.objects if o.type=='LIGHT'],key=lambda x:x['name'])
rig=scene_lights();assert rig==priorBrec['priorRig'] and len(rig)==3
for row in light_rows:
 ld=bpy.data.lights.new('PRESENTATION_ONLY__'+row['id'],'AREA');ld.energy=36;ld.shape='RECTANGLE';ld.size=1.210;ld.size_y=.076;ld.color=(1,1,1)
 o=bpy.data.objects.new(ld.name,ld);scene.collection.objects.link(o);o.location=row['centerBlenderM'];o.rotation_euler=(0,0,0)
actual_rig=scene_lights();assert actual_rig==priorBrec['arms'][1]['sceneLights'] and len(actual_rig)==15
# Same full camera and render extent. Genuine Blender border/crop; only crop bounds and samples differ.
WPIX,HPIX=960,540
assert H(pathlib.Path('/tmp/mugi-xfx-crop-convergence-actual-render.log'))=='4fdc8a971da7dcee17e42007c5e0e324fe9655509ddf7963c0a83e425cde00d2'
diagnosis=pathlib.Path('/tmp/mugi-xfx-crop-roi-diagnosis/receipt.json');assert H(diagnosis)=='b54a8c6dd24397b8b798d50f9a01385acee8cef3616375efaacc677db5e69ef1'
dg=json.loads(diagnosis.read_text());assert dg['regions']['original']['counts']=={'ceiling':4480,'source-light':1820} and dg['regions']['candidate2']['bounds']==[410,44,550,89] and dg['regions']['candidate2']['counts']=={'ceiling':6300}
regions={'glass':(240,155,360,190),'ceiling':(410,44,550,89)}
assert scene.render.resolution_x==WPIX and scene.render.resolution_y==HPIX
assert scene_lights()==prior64r['sceneLightsExactHistoricalB'] and digest()==initial and supplementary(imported)==supp_initial
assert json.loads(json.dumps(static_bvh))==prior64r['cameraBvh'] and transitions==prior64r['nativeGeometryRayTransitions']
# Measure actual source-solid first-hit by full-frame pixel coordinates, using the
# same camera axes. This is a geometry witness, not reflected transport/guide correction.
sample=camera(6.5);pos,forward,right,up=camera_axes(sample)
assert H(HERE/'invalid-albedo-pixels.json')=='1aacbf63d19c558508a918e9b9d47de5ddb7f93bc7c934c41f8229e07a00fbb2';invalid=json.loads((HERE/'invalid-albedo-pixels.json').read_text());assert invalid['count']==233 and invalid['outOfRangeComponents']==696
assert H(prior64/'guide/albedo-0001.exr')==invalid['sourceAlbedoSHA']
def first(x,y):
 h=(x+.5)/WPIX*2-1;v=1-(y+.5)/HPIX*2;direc=(forward+right*(h*math.tan(math.radians(H_FOV)/2))+up*(v*math.tan(math.radians(V_FOV)/2))).normalized();ray=bvh.ray_cast(pos,direc,100)
 if ray[2] is None:return ['world',None,None]
 obj=triangle_owners[ray[2]];sid=ancestor_value(obj,'selectableId')
 kind='registered-window'if sid==window_id else 'ceiling'if obj==co else 'source-light'if sid in lid else 'source-fixture'if sid in fixture_ids else 'other-source'
 return [kind,sid,obj.name]
region_rays={}
for key,(x0,y0,x1,y1) in regions.items():
 rows=[];counts={}
 for y in range(y0,y1):
  for x in range(x0,x1):
   r0=first(x,y);rows.append([x,y,*r0]);counts[r0[0]]=counts.get(r0[0],0)+1
 assert len(rows)==(x1-x0)*(y1-y0)
 if key=='glass':assert counts.get('registered-window',0)>=len(rows)*.5
 else:assert counts.get('ceiling',0)>=len(rows)*.95
 region_rays[key]={'fullFrameBoundsXY':[x0,y0,x1,y1],'firstHitCounts':counts,'pixels':rows}
invalid_hits=[[x,y,*first(x,y)]for x,y in invalid['pixelsTopDownXY']]
assert len(invalid_hits)==233 and all(x[2]=='registered-window' for x in invalid_hits)
# Keep same data-pass collection and identity display compositor as historical B64,
# but no actual guide files are emitted or altered, and no denoise.
assert len(scene.view_layers)==1;vl=scene.view_layers[0];vl.cycles.denoising_store_passes=True
assert vl.cycles.denoising_store_passes is True and scene.cycles.use_denoising is False
scene.use_nodes=True;scene.render.use_compositing=True;tree=scene.node_tree;tree.nodes.clear()
rl=tree.nodes.new('CompositorNodeRLayers');rl.layer=vl.name;comp=tree.nodes.new('CompositorNodeComposite')
tree.links.new(rl.outputs['Image'],comp.inputs['Image']);assert comp.inputs['Image'].is_linked
scene.render.use_border=True;scene.render.use_crop_to_border=True
proof={'terminal':'MUGI_XFX_RAW_CROP_CONVERGENCE_CAPTURE_PENDING','sourceGLBSHA':H(glb),'sourceFingerprint':initial,'sourceSupplementaryInitial':supp_initial,'priorB64ReceiptSHA':H(prior64/'guide-receipt.json'),'priorFullB64ImageSHA':H(prior64/'B64.png'),'originalGuideRangeHoldSHA':H(prior64/'guide-range.json'),'camera':sample,'fullCameraResolution':[960,540],'regions':{k:list(v)for k,v in regions.items()},'actualSourcePixelRoleCounts':{k:v['firstHitCounts']for k,v in region_rays.items()},'invalidGuideFirstHitRegisteredWindowCount':len(invalid_hits),'sceneLightsExactHistoricalB':actual_rig,'seed':17,'denoise':False,'adaptive':False,'originalRoiGuardHOLDLogSHA':H(pathlib.Path('/tmp/mugi-xfx-crop-convergence-actual-render.log')),'independentSourceRoiDiagnosisSHA':H(diagnosis),'scope':'separate source-identified ROI candidate; original ROI source guard HOLD kept; single-variable 64/512 spp per fixed actual crop, separate from full B64 control unless decoded exact; no OIDN or guide correction','arms':[]}
(out/'source-ray-pixels.json').write_text(json.dumps({'regions':region_rays,'historicInvalidAlbedoPixels':invalid_hits},ensure_ascii=False,separators=(',',':'))+'\n');proof['sourceRayPixelsSHA']=H(out/'source-ray-pixels.json')
def save():(out/'receipt.json').write_text(json.dumps(proof,ensure_ascii=False,indent=2)+'\n')
save()
# Integer-safe border locations: a quarter pixel inside each intended integer bin
# to survive Float32 RNA roundoff, floor and nearest rounding. Actual decoded crop
# dimensions checked independently; full-image coordinate equality never assumed.
for name,(x0,y0,x1,y1) in regions.items():
 scene.render.border_min_x=(x0+.25)/WPIX;scene.render.border_max_x=(x1+.25)/WPIX
 scene.render.border_min_y=(HPIX-y1+.25)/HPIX;scene.render.border_max_y=(HPIX-y0+.25)/HPIX
 values=[scene.render.border_min_x,scene.render.border_min_y,scene.render.border_max_x,scene.render.border_max_y]
 assert [math.floor(values[0]*WPIX),math.floor(values[1]*HPIX),math.floor(values[2]*WPIX),math.floor(values[3]*HPIX)]==[x0,HPIX-y1,x1,HPIX-y0]
 for arm,sp in [('A0',64),('B',512),('A1',64)]:
  scene.cycles.samples=sp;assert scene.cycles.seed==17 and not scene.cycles.use_denoising and not scene.cycles.use_adaptive_sampling
  bpy.context.view_layer.update();assert digest()==initial and supplementary(imported)==supp_initial and scene_lights()==actual_rig
  f=out/(name+'-'+arm+'.png');scene.render.filepath=str(f);start=time.monotonic();bpy.ops.render.render(write_still=True)
  assert f.stat().st_size>100 and digest()==initial and supplementary(imported)==supp_initial and scene_lights()==actual_rig
  with f.open('rb')as ff:
   h=ff.read(24);assert h[:8]==b'\x89PNG\r\n\x1a\n' and struct.unpack('>2I',h[16:24])==(x1-x0,y1-y0),'actual PNG crop dimensions HOLD'
  proof['arms'].append({'region':name,'arm':arm,'samples':sp,'file':f.name,'sha256':H(f),'renderSeconds':round(time.monotonic()-start,3),'actualCropDimensions':[x1-x0,y1-y0],'renderBorderReadback':values,'sourceUnchanged':True});save();print('ACTUAL_CROP',name,arm,sp,proof['arms'][-1]['renderSeconds'],flush=True)
proof.update(terminal='MUGI_XFX_RAW_CROP_CONVERGENCE_ACTUAL_COMPARE_PENDING',sourceSupplementaryFinal=supplementary(imported));save();print(proof['terminal'],flush=True)
