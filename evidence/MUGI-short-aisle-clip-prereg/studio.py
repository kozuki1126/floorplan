# Blender -b -t 1 --python-exit-code 23 --python walkthrough.py -- PROJECT GLB RAW_JSON OUTPUT STAGE [START END]
# Actual only after adopted authored-entry P0 fix + original strict full raw PASS.
import bpy,sys,json,hashlib,pathlib,struct,math,time,os
from mathutils import Vector
from mathutils.bvhtree import BVHTree
HERE=pathlib.Path(__file__).resolve().parent
sys.path.insert(0,str(HERE))
from path import camera,obstruction_samples,DURATION,CUT,CUTS,STILLS,LENS,SENSOR,H_FOV,V_FOV,EYE
cli_args=sys.argv[sys.argv.index('--')+1:]
assert len(cli_args)==5
project,glb,raw,out=map(pathlib.Path,cli_args[:4]);stage=cli_args[4]
assert stage=='diagnostic-clip'
H=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
d=json.loads(project.read_text());r=json.loads(raw.read_text());p=d['project']
assert H(project)=='6797b597624eada75073e365fcacd65c68613f3198b0dbdb7b49be205ac6cb0d' and H(glb)=='506b16f0f378f2d768696cf068c32c9adae980cbfab2e1d8974fc31f81158459' and H(raw)=='7399864c6c2b85e300268cc5d68b0f06510c2281301cee2c8f38b3274ad91664'
assert r['terminal']=='RAW_DETAILED_EXPORT_FIXTURE_AND_AUTHORED_OPENING_PASS_ONLY'
assert r['projectSha256']==H(project) and r['glbSha256']==H(glb) and r['fixtureCount']==17 and r['allNativeNear']
terminal_file=raw.parent.parent/'terminal.json';architecture=raw.parent/'cg-architecture-raw.json';sourceaudit=HERE/'audit.json';old=pathlib.Path('/tmp/mugi-front-preview-actual/B/walkthrough-receipt.json')
assert H(terminal_file)=='bf4b07a74416506be61ebff1e04af1a48a0c9996e121fb65bfbdccd75fc98308' and H(architecture)=='4f528c0471e0ff5629315e2f5d35a2a4fcf76fcd2302994bff4b523ecefe9b12' and H(sourceaudit)=='f90e7f00bd4667ec6e1870545f1243a68c77c12e9812e4d5119473bdb69be5d0' and H(old)=='0ae009d35d012077459d03a2ce6393b347e5cf7a49fb5369f13cf5e2c2519150'
terminal=json.loads(terminal_file.read_text());arch=json.loads(architecture.read_text());audit=json.loads(sourceaudit.read_text());oldproof=json.loads(old.read_text())
assert terminal['terminal']=='MUGI_EXPLICIT_FRONT_AUTHORITY_PUBLIC_CAD_CG_RAW_TARGET_ONLY_PASS' and terminal['arms'][2]['arm']=='B' and terminal['arms'][2]['proofs']['cg']['glbSHA']==H(glb) and terminal['arms'][2]['proofs']['cg']['rawSHA']==H(raw)
assert arch['terminal']=='MUGI_AUTHORED_INTERNAL_GAPS_PASS_NO_LEGACY_RAY_HIT' and all(x['legacyProjectedHitCount']==x['hostSolidHitCount']==0 for x in arch['openingRows']) and len(arch['openingRows'])==2 and arch['glbSHA']==H(glb)
assert audit['terminal']=='MUGI_NARRATIVE_SOURCE_PROJECTION_PASS_ONLY' and audit['projectSHA']==H(project) and audit['actualGLBSHA']==H(glb) and audit['pathSegments']==640 and audit['cutsSeconds']==list(CUTS)
assert r['uniqueSourceAssets']==14 and len(r['authoredExteriorOpeningIds'])==4 and len(r['authoredInteriorOpeningIds'])==2 and len(r['authoredWalls'])==5 and not d['ceilings']
assert oldproof['header']['sourceFingerprint']=='2cd9fc4e5e286eddd3a4eeb073eb0bbdb231a032c43f2aad1076fe364637a01e' and oldproof['header']['glbSHA']==H(glb)

# Independent short diagnostic clip only; no permission for final preview/feature movie.
reviewGate=None
CLIP_START=6.5;CLIP_FPS=8;CLIP_COUNT=20;CLIP_TIMES=[CLIP_START+i/CLIP_FPS for i in range(CLIP_COUNT)]
assert all(camera(t)['shot']=='customer-sales-aisle' for t in CLIP_TIMES)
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
initial=digest();assert initial==oldproof['header']['sourceFingerprint']
# All imported meshes, including glass, treated as physical camera obstacles; no hiding/cut.
verts=[];triangles=[];triangle_owners=[]
for obj in imported:
 if obj.type!='MESH':continue
 assert not obj.hide_render,'unexpected hidden mesh in exact artifact'
 start=len(verts);mesh=obj.data;mesh.calc_loop_triangles()
 verts.extend(tuple(obj.matrix_world@v.co) for v in mesh.vertices)
 triangles.extend(tuple(start+i for i in tri.vertices)for tri in mesh.loop_triangles)
 triangle_owners.extend([obj]*len(mesh.loop_triangles))
assert verts and triangles and len(triangles)==84186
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
assert all(abs(x-y)<1e-5 for a,b in zip(actual_bbox,audit['actualFrontPlanBBox'])for x,y in zip(a,b)),('actual imported front bbox drift',actual_bbox,audit['actualFrontPlanBBox'])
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
resolution=(320,180);samples=4;fps=CLIP_FPS;timeline=CLIP_TIMES
scene.render.resolution_x,scene.render.resolution_y=resolution;scene.cycles.samples=samples;scene.cycles.use_adaptive_sampling=False;scene.cycles.adaptive_threshold=.01;scene.render.fps=fps
indices=range(len(timeline));assert len(indices)==20
out.mkdir(parents=True,exist_ok=True)
receiptPath=out/'walkthrough-receipt.json'
assert not receiptPath.exists()
(out/'camera-source-rays.json').write_text(json.dumps({'scope':'actual imported solid mesh first-hit source identity, no glass transmission or operation','sourceGLBSHA':H(glb),'rows':ray_rows,'clipFrames':clip_frames,'cameraBvh':static_bvh},ensure_ascii=False,indent=2)+'\n')
header={'stage':stage,'diagnosticMode':'single 2.5s native-rendered 8fps aisle diagnostic; no interpolation or final quality','clipStartSceneSeconds':CLIP_START,'clipEndSceneSecondsExclusive':CLIP_START+CLIP_COUNT/CLIP_FPS,'clipDurationSeconds':CLIP_COUNT/CLIP_FPS,'sourceProjectionAuditSHA':H(sourceaudit),'cameraSourceRaysSHA':H(out/'camera-source-rays.json'),'projectSHA':H(project),'glbSHA':H(glb),'rawReceiptSHA':H(raw),'renderer':bpy.app.version_string,'scriptSHA':H(pathlib.Path(__file__)),'pathRecipeSHA':H(HERE/'path.py'),'sourceFingerprint':initial,'resolution':resolution,'samples':samples,'denoise':False,'denoiseReason':'actual Blender 4.3.2 build has no OpenImageDenoise support; root authorized single-variable OFF fallback','fps':fps,'durationSeconds':DURATION,'cutSeconds':CUTS,'eyeHeightM':EYE,'lensMm':LENS,'sensorMm':SENSOR,'horizontalFovDeg':H_FOV,'verticalFovDeg':V_FOV,'expectedFrameCount':len(timeline),'cameraBvh':static_bvh,'lighting':'same fixed diagnostic area lamps (2600 W/8m,1800 W/9m,1100 W/7m) and neutral world strength.45; illustrative energy settings, not lux/actual luminaire photometry','silent':True,'priorIndependentVisualReview':reviewGate,'method':'actual corrected MUGI source only; no legacy front geometry, no authored ceiling or exterior site context added; immutable source and neutral diagnostic lights; one contiguous customer aisle excerpt, native-rendered all frames, no door crossing/cut or hidden geometry in excerpt'}
if receiptPath.exists():
 receipt=json.loads(receiptPath.read_text());assert receipt['header']==json.loads(json.dumps(header)),'resume config/source mismatch'
else:receipt={'header':header,'frames':[]}
saved={x['frame']:x for x in receipt['frames']};assert len(saved)==len(receipt['frames'])
for i in indices:
 t=timeline[i];sample=camera(t);f=out/f'frame-{i:06d}.png'
 if i in saved:
  assert f.exists() and H(f)==saved[i]['sha256'] and json.loads(json.dumps(sample))==saved[i]['camera'] # exact source/path camera
  continue
 assert not f.exists(),'unmanifested frame exists; do not silently reuse'
 assert clip_frames[i]['camera']==sample and clip_frames[i]['frame']==i
 cam.location=sample['blenderXYZm'];point(cam,sample['blenderTargetXYZm'])
 bpy.context.view_layer.update();assert digest()==initial
 scene.render.filepath=str(f);start=time.monotonic();bpy.ops.render.render(write_still=True)
 assert f.stat().st_size>1000 and digest()==initial
 item={'frame':i,'timeSeconds':t,'shot':sample['shot'],'camera':sample,'file':f.name,'sha256':H(f),'bytes':f.stat().st_size,'elapsedSeconds':round(time.monotonic()-start,3),'sourceFingerprintUnchanged':True}
 receipt['frames'].append(item);receipt['frames'].sort(key=lambda x:x['frame'])
 receipt['terminal']='ALL_EXPECTED_FRAMES_RENDERED' if len(receipt['frames'])==len(timeline)else 'PARTIAL_CHECKPOINT'
 temp=receiptPath.with_suffix('.tmp');temp.write_text(json.dumps(receipt,indent=2)+'\n');os.replace(temp,receiptPath)
 print('ACTUAL_FRAME',i,stage,item['elapsedSeconds'],flush=True)
print(receipt.get('terminal'),stage,len(receipt['frames']),'expected',len(timeline))
