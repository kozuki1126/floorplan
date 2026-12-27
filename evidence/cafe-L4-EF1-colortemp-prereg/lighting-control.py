# Blender -b -t 1 --python-exit-code 23 --python walkthrough.py -- PROJECT GLB RAW_JSON OUTPUT STAGE [START END]
# Actual only after adopted authored-entry P0 fix + original strict full raw PASS.
import bpy,sys,json,hashlib,pathlib,struct,math,time,os
from mathutils import Vector
from mathutils.bvhtree import BVHTree
HERE=pathlib.Path(__file__).resolve().parent
sys.path.insert(0,str(HERE))
from path import camera,obstruction_samples,DURATION,CUT,LENS,SENSOR,H_FOV,V_FOV,EYE
cli_args=sys.argv[sys.argv.index('--')+1:]
assert len(cli_args)==9
scenario_mode=cli_args.pop();assert scenario_mode in ('neutral-reference','D50-illustrative')
scenario_file=HERE/'scenario.json';scenario=json.loads(scenario_file.read_text())
lighting_mode=cli_args.pop()
assert lighting_mode in ('control','proposed')
assert len(cli_args)==7 and cli_args[4:] == ['stills','1','1']
lighting_plan_file=HERE/'lighting-plan.json'
lighting_plan=json.loads(lighting_plan_file.read_text())
assert len(lighting_plan['positions'])==9
assert len(cli_args) in (5,7)
project,glb,raw,out=map(pathlib.Path,cli_args[:4]);stage=cli_args[4]
assert stage in ('stills','preview','final')
H=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
d=json.loads(project.read_text());r=json.loads(raw.read_text());p=d['project']
assert H(project)=='c620934407d40e2fb8a1a50345a115cf5d7edff507323480f6f88d1027e8e275' # exact E-F1 source
assert r['terminal']=='RAW_DETAILED_EXPORT_FIXTURE_AND_AUTHORED_OPENING_PASS_ONLY'
assert r['projectSha256']==H(project) and r['glbSha256']==H(glb) and r['fixtureCount']==40 and r['allNativeNear']
assert H(glb)!='802450db1befdf8448bcc8f0aafab6ca4656645f9ef926f43c7e00f8159f05f6','original A0 HOLD GLB not eligible'
# Source B light settings unchanged; actual L2 public C GLB permitted only when whole triplet terminal PASS.
assert lighting_plan['sourceProjectSHA']=='6ecfe2f4bc02e9c2ccdaa4c9dc61aa6be6993cf356b8298d6a0e5c1d5685a602'
assert lighting_plan['sourceGLBSHA']=='b80289026718843ce8af8ad536030b8a55ff84f223612379ed5e290dd35bc394'
assert lighting_mode=='proposed'
# Exact independent public/raw and source controls; historical E24 A0 is actual, not regenerated.
receipt_file=pathlib.Path('/tmp/ef1-raw-receipt.json');old_root=pathlib.Path('/tmp/cafe-E-checkout-actual-W900');oldraw=old_root/'B/cg-direct-raw.json';oldstill=old_root/'studio/frame-000001.png';oldreceipt=old_root/'studio/walkthrough-receipt.json';ceiling=raw.parent/'cg-ceiling-raw.json'
assert H(receipt_file)=='83448a23222bf8a61ae416f80b3924135de37db275bab7c94293825945cdd060'
assert H(glb)=='2cb1d8612c2a149942794105faf51ace19d196e18bec1f2b74d4d033e3b0b9b1' and H(raw)=='36338cef0c56a499a35171c7c18e3abad66fe1150a63482d5241efcfc45e0b67'
assert H(ceiling)=='ada2dbcc739de2d2d3759b4fcaaaf6ffe36295c8990aea45ddd6d8608e22d3f4'
assert H(oldraw)=='289606bb20c70222c0e6f9483f55e2410cb81e82c2301d217f0b5feb8dfe3805' and H(oldstill)=='57c9b3a1d0716ac60a14e6bdbb112a2d0e1b34364586897679a15455bc035d13' and H(oldreceipt)=='cd9e333f4613ec710af66ee12720848d1865b967a68095a4076b836267eb5fe9'
q=json.loads(receipt_file.read_text());o=json.loads(oldraw.read_text());c=json.loads(ceiling.read_text());prev=json.loads(oldreceipt.read_text())
assert q['terminal']=='PASS_E_F1_RAW_PHYSICAL_PARTITION_AND_COHERENT_LEGACY_EXACT' and q['CcgIncludeSHA']==H(glb) and q['EF1sourceSHA']==H(project) and q['legacyPreviousExact']['cg-include']==o['glbSha256'] and q['nonFloorRawRows']==1294 and q['physical']['ownerAreasM2']==[74.25,29.25]
assert r['rows']==o['rows'] and r['authoredOpeningIds']==o['authoredOpeningIds'] and r['authoredWalls']==o['authoredWalls'] and r['uniqueSourceAssets']==14
assert c['terminal']=='ONE_SOURCE_AUTHORED_CEILING_RAW_PASS_ONLY' and c['projectSha256']==H(project) and c['glbSha256']==H(glb) and c['triangles']==12 and abs(c['bboxMeters'][0][1]-2.740)<1e-6 and abs(c['bboxMeters'][1][1]-2.800)<1e-6
assert prev['terminal']=='PARTIAL_CHECKPOINT' and prev['frames'][0]['sha256']==H(oldstill) and prev['frames'][0]['timeSeconds']==5.4
assert prev['header']['sourceFingerprint']=='d36ab5ad50c3b3c0d13be17782b01704e0effc7558e12d7ac0b2b4402b010dc1'

# Require separately recorded review of actual previous stage before any larger render.
reviewGate=None
if stage!='stills':
 previous='stills' if stage=='preview' else 'preview'
 previousDir=out.parent/previous
 previousReceipt=previousDir/'walkthrough-receipt.json'
 gate=previousDir/'quality-gate.json'
 reviewGate=json.loads(gate.read_text())
 prev=json.loads(previousReceipt.read_text())
 assert prev['terminal']=='ALL_EXPECTED_FRAMES_RENDERED'
 assert prev['header']['glbSHA']==H(glb) and prev['header']['projectSHA']==H(project)
 assert reviewGate['stage']==previous and reviewGate['glbSHA']==H(glb)
 assert reviewGate['receiptSHA']==H(previousReceipt)
 assert reviewGate['decision']=='PASS_CONTROL_TO_NEXT_STAGE_NOT_AAA'
 assert reviewGate['reviewer'] and isinstance(reviewGate['residualIssues'],list)
 if stage=='final':
  videoAudit=previousDir/'video-audit.json';va=json.loads(videoAudit.read_text())
  assert va['terminal']=='ACTUAL_SILENT_VIDEO_SEQUENCE_INTEGRITY_PASS_ONLY' and va['sourceGLBSHA']==H(glb)
  assert va['frames']==104 and va['noAudio'] and va['mp4SHA']==H(previousDir/'preview-silent.mp4')
  assert reviewGate['decodedVideoAuditSHA']==H(videoAudit)
 reviewGate['gateSHA']=H(gate)

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(glb))
scene=bpy.context.scene
imported=list(scene.objects)
assert any(o.type=='MESH' for o in imported)
assert not any(o.type in {'LIGHT','CAMERA'} for o in imported)
scene.unit_settings.system='METRIC';scene.unit_settings.scale_length=1
W,D,Ht=p['frontage'],p['depth'],p['ceilingHeight']
assert (W,D,Ht)==(9,11.5,2.8)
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
initial=digest()
# All imported meshes, including glass, treated as physical camera obstacles; no hiding/cut.
verts=[];triangles=[];triangle_owners=[]
for obj in imported:
 if obj.type!='MESH':continue
 assert not obj.hide_render,'unexpected hidden mesh in exact artifact'
 start=len(verts);mesh=obj.data;mesh.calc_loop_triangles()
 verts.extend(tuple(obj.matrix_world@v.co) for v in mesh.vertices)
 triangles.extend(tuple(start+i for i in tri.vertices)for tri in mesh.loop_triangles)
 triangle_owners.extend([obj]*len(mesh.loop_triangles))
assert verts and triangles
bvh=BVHTree.FromPolygons(verts,triangles,all_triangles=True)
nearest_margin=math.inf;min_forward=math.inf;segments=0;frustum_probes=0
for shot in obstruction_samples():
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
static_bvh={'terminal':'SYNTHETIC_CAMERA_BVH_PATH_PASS_ONLY','meshTriangles':len(triangles),'segments':segments,'nearFrustumProbes':frustum_probes,'minEyeToMeshSurfaceM':nearest_margin,'minForwardHitM':min_forward if math.isfinite(min_forward)else None,'hardCutSeconds':CUT,'cameraRadiusM':.20,'sampleMarginM':.23,'scope':'solid imported surfaces only, not real body/egress/door motion'}
def point(obj,target):obj.rotation_euler=(Vector(target)-obj.location).to_track_quat('-Z','Y').to_euler()
def light(name,loc,power,size,target):
 ld=bpy.data.lights.new(name,'AREA');ld.energy=power;ld.shape='DISK';ld.size=size
 o=bpy.data.objects.new(name,ld);scene.collection.objects.link(o);o.location=loc;point(o,target)
world=bpy.data.worlds.new('DIAGNOSTIC neutral environment');world.use_nodes=True
world.node_tree.nodes['Background'].inputs[0].default_value=(.65,.65,.65,1);world.node_tree.nodes['Background'].inputs[1].default_value=.45;scene.world=world
light('DIAGNOSTIC exterior key',(W*.5,-D*.85,Ht*2.1),2600,8,(0,0,1))
light('DIAGNOSTIC overhead fill',(-W*.35,D*.2,Ht*3),1800,9,(0,0,0))
light('DIAGNOSTIC rear fill',(W*.4,D*.7,Ht*2),1100,7,(0,0,1))
# Sole B factor: proposed internal downward analytic light rig. No light-body meshes,
# no ceiling emissive change, no imported mesh transform/material mutation.
def serial_light(o):
 return {'name':o.name,'type':o.data.type,'position':list(o.location),'rotationEuler':list(o.rotation_euler),'energyW':o.data.energy,'colorLinearRGB':list(o.data.color),'shape':o.data.shape,'sizeM':o.data.size,'sizeYM':o.data.size_y}
old_light_objects=[o for o in scene.objects if o.type=='LIGHT']
existing_lights=[serial_light(o) for o in sorted(old_light_objects,key=lambda x:x.name)]
proposal=[]
if lighting_mode=='proposed':
 spec=lighting_plan['proxyLight']
 for pos in lighting_plan['positions']:
  cx,cy=pos['centerXYm'];name='DIAGNOSTIC XFX position '+pos['key']
  ld=bpy.data.lights.new(name,'AREA');ld.energy=spec['radiantPowerW'];ld.shape='RECTANGLE';ld.size=spec['widthM'];ld.size_y=spec['depthM'];ld.color=spec['colorLinearRGB'] if scenario_mode=='neutral-reference' else scenario['colorStudy']['linearRGBMaxNormalized']
  o=bpy.data.objects.new(name,ld);scene.collection.objects.link(o);o.location=(cx-W/2,-(cy-D/2),spec['planeFLM']);o.rotation_euler=(0,0,0)
  row=serial_light(o);row['sourcePlacementKey']=pos['key'];row['scope']='illustrative analytic area emitter, not installed product or calibrated photometry'
  proposal.append(row)
assert [serial_light(o) for o in sorted(old_light_objects,key=lambda x:x.name)]==existing_lights
assert len([o for o in scene.objects if o.type=='MESH'])==sum(o.type=='MESH' for o in imported)
assert digest()==initial
fixture_by_id={f['id']:f for f in d['fixtures']}
bind={x['fixtureId']:x for x in scenario['emitters']};assert len(bind)==9
def emitter_id(key):return 'fixture-fictional-cafe-light-reference-'+key
assert set(bind)=={emitter_id(q['key'])for q in lighting_plan['positions']}
for row in proposal:
 key=row['sourcePlacementKey'];fid=emitter_id(key);info=bind[fid];f=fixture_by_id[fid]
 assert info['presetId']==f['assetPresetId']=='panasonic-xfx450denle9'
 assert info['planCenterMm']==[round((f['x']+f['width']/2)*1000),round((f['y']+f['depth']/2)*1000)]
 assert info['sourceBaseFLMm']==2690 and info['hostCeilingId']==d['ceilings'][0]['id']
 obj=bpy.data.objects[row['name']];obj['visualizationFixtureId']=fid
 assert obj.data.energy==18 and obj.data.shape=='RECTANGLE'
# Identify exact diffuser mesh role on all 9 source fixture roots, not housing or seams.
def owner(o):
 while o:
  k=o.get('selectableId')
  if k in bind:return k
  for k in bind:
   if o.name.endswith(k):return k
  o=o.parent
 return None
role_objects={}
for obj in imported:
 if obj.type!='MESH' or not owner(obj):continue
 if len(obj.data.materials)!=1:continue
 mat=obj.data.materials[0]
 if not mat or not mat.name.startswith('Milky polycarbonate inactive diffuser'):continue
 fid=owner(obj);assert fid not in role_objects
 mesh=obj.data;mesh.calc_loop_triangles();assert len(mesh.loop_triangles)==212
 coords=[tuple(obj.matrix_world@v.co)for v in mesh.vertices]
 lo=[min(v[i]for v in coords)for i in range(3)];hi=[max(v[i]for v in coords)for i in range(3)]
 cx,cy=[v/1000 for v in bind[fid]['planCenterMm']]
 expectlo=[cx-W/2-.605,-(cy-D/2)-.038,2.69];expecthi=[cx-W/2+.605,-(cy-D/2)+.038,2.711]
 assert all(abs(a-b)<1e-6 for a,b in zip(lo,expectlo)) and all(abs(a-b)<1e-6 for a,b in zip(hi,expecthi)),(fid,lo,hi)
 assert len(obj.material_slots)==1 and obj.material_slots[0].material==mat
 role_objects[fid]=obj
assert set(role_objects)==set(bind)
# Explicit scenario bindings only; OFF geometry and every material slot unchanged.
assert len(proposal)==9 and sum(row['energyW']for row in proposal)==162
assert scenario['sourceProjectSHA']==H(project) and scenario['sourceGLBSHA']==H(glb)
assert all(row['position'][2]<2.69 and abs(row['position'][2]-2.689)<1e-6 for row in proposal)
assert digest()==initial



camdata=bpy.data.cameras.new('DIAGNOSTIC walkthrough camera')
cam=bpy.data.objects.new('DIAGNOSTIC walkthrough camera',camdata);scene.collection.objects.link(cam);scene.camera=cam
camdata.type='PERSP';camdata.sensor_fit='HORIZONTAL';camdata.sensor_width=SENSOR;camdata.lens=LENS;camdata.clip_start=.05;camdata.clip_end=1000
scene.render.engine='CYCLES';scene.cycles.device='CPU';scene.cycles.seed=17
scene.cycles.max_bounces=6;scene.cycles.diffuse_bounces=3;scene.cycles.glossy_bounces=3;scene.cycles.transmission_bounces=4
scene.cycles.use_denoising=False;scene.render.threads_mode='FIXED';scene.render.threads=1
scene.render.resolution_percentage=100;scene.render.image_settings.file_format='PNG';scene.render.image_settings.color_mode='RGB';scene.render.film_transparent=False
scene.view_settings.view_transform='AgX';scene.view_settings.exposure=0;scene.view_settings.gamma=1
if stage=='stills':
 resolution=(960,540);samples=24;fps=None;timeline=[0,5.4,12.6]
elif stage=='preview':
 resolution=(320,180);samples=4;fps=8;timeline=[i/fps for i in range(int(DURATION*fps))]
else:
 resolution=(1920,1080);samples=64;fps=24;timeline=[i/fps for i in range(int(DURATION*fps))]
scene.render.resolution_x,scene.render.resolution_y=resolution;scene.cycles.samples=samples
scene.cycles.use_adaptive_sampling=(stage=='final');scene.cycles.adaptive_threshold=.01
if fps:scene.render.fps=fps
indices=range(len(timeline)) if len(cli_args)==5 else range(int(cli_args[5]),int(cli_args[6])+1)
assert len(indices)>0 and min(indices)>=0 and max(indices)<len(timeline)
out.mkdir(parents=True,exist_ok=True)
receiptPath=out/'walkthrough-receipt.json'
header={'stage':stage,'projectSHA':H(project),'glbSHA':H(glb),'rawReceiptSHA':H(raw),'renderer':bpy.app.version_string,'scriptSHA':H(pathlib.Path(__file__)),'pathRecipeSHA':H(HERE/'path.py'),'sourceFingerprint':initial,'resolution':resolution,'samples':samples,'denoise':False,'denoiseReason':'actual Blender 4.3.2 build has no OpenImageDenoise support; root authorized single-variable OFF fallback','fps':fps,'durationSeconds':DURATION,'cutSeconds':CUT,'eyeHeightM':EYE,'lensMm':LENS,'sensorMm':SENSOR,'horizontalFovDeg':H_FOV,'verticalFovDeg':V_FOV,'expectedFrameCount':len(timeline),'cameraBvh':static_bvh,'lighting':'same fixed diagnostic area lamps (2600 W/8m,1800 W/9m,1100 W/7m) and neutral world strength.45; illustrative energy settings, not lux/actual luminaire photometry','lightingPlanSHA':H(lighting_plan_file),'lightingMode':lighting_mode,'unchangedExternalLights':existing_lights,'proposedInternalLights':proposal,'addedGeometryCount':0,'silent':True,'priorIndependentVisualReview':reviewGate,'method':'unchanged actual exported GLB geometry/material/transforms, camera/light only, no architecture or product additions, no hidden mesh'}
assert not receiptPath.exists(),'new L2 diagnostic only'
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
 cam.location=sample['blenderXYZm'];point(cam,sample['blenderTargetXYZm'])
 # deterministic sparse camera ray grid before rendering: identify visible native
 # XFX source OFF fixture triangle first hits, not analytic emitters or ceiling.
 pos=Vector(sample['blenderXYZm']);target=Vector(sample['blenderTargetXYZm']);forward=(target-pos).normalized();right=forward.cross(Vector((0,0,1))).normalized();up=right.cross(forward).normalized()
 def target_owner(obj):
  while obj:
   value=obj.get('selectableId')
   if isinstance(value,str) and value.startswith('fixture-fictional-cafe-light-reference-'):return value
   # glTF import may preserve root name even if extras absent; exact authored ID suffix.
   for f in d['fixtures']:
    if not f['id'].startswith('fixture-fictional-cafe-light-reference-'):continue
    if obj.name.endswith(f['id']):return f['id']
   obj=obj.parent
  return None
 hits={}
 for y in range(4,180,4):
  for x in range(4,960,4):
   h=(x+.5)/960*2-1;v=1-(y+.5)/540*2
   direction=(forward+right*(h*math.tan(math.radians(H_FOV)/2))+up*(v*math.tan(math.radians(V_FOV)/2))).normalized()
   ray=bvh.ray_cast(pos,direction,100)
   if ray[2] is None:continue
   owner=target_owner(triangle_owners[ray[2]])
   if owner:hits.setdefault(owner,[]).append([x,y])
 assert len(hits)>=1 and sum(len(v)for v in hits.values())>=3,('actual XFX first-hit visible upper image ray HOLD',hits)
 header['nativeOFFUpperImageFirstHitSamples']=hits
 def is_checkout(obj):
  key='fixture-fictional-cafe-checkout-only-reference-v1'
  while obj:
   if obj.get('selectableId')==key or obj.name.endswith(key):return True
   obj=obj.parent
  return False
 checkout_hits=[]
 for y in range(180,540,4):
  for x in range(4,960,4):
   h=(x+.5)/960*2-1;v=1-(y+.5)/540*2
   direction=(forward+right*(h*math.tan(math.radians(H_FOV)/2))+up*(v*math.tan(math.radians(V_FOV)/2))).normalized()
   ray=bvh.ray_cast(pos,direction,100)
   if ray[2] is not None and is_checkout(triangle_owners[ray[2]]):checkout_hits.append([x,y])
 assert len(checkout_hits)>=3,('checkout visible target first-hit HOLD',len(checkout_hits))
 header['nativeCheckoutLowerImageFirstHitSamples']=checkout_hits
 # Exact source physical floor owner metadata and fixed sparse first-hit ray grid.
 floor_names={'global':'Shell_Floor_Top_0','authored:finish-fictional-cafe-kitchen-reference-v1':'Shell_Floor_Top_1'}
 floor_objs={}
 for obj in imported:
  if obj.type!='MESH' or obj.name not in floor_names.values():continue
  k=obj.get('physicalFloorOwnerKey');assert k in floor_names and obj.name==floor_names[k] and bool(obj.get('physicalFloorTopV1'))
  assert k not in floor_objs;floor_objs[k]=obj
 assert set(floor_objs)==set(floor_names)
 floor_hits={k:[] for k in floor_names}
 for sy in range(4,540,4):
  for sx in range(4,960,4):
   h=(sx+.5)/960*2-1;v=1-(sy+.5)/540*2
   direction=(forward+right*(h*math.tan(math.radians(H_FOV)/2))+up*(v*math.tan(math.radians(V_FOV)/2))).normalized()
   ray=bvh.ray_cast(pos,direction,100)
   if ray[2] is None:continue
   obj=triangle_owners[ray[2]]
   for k,fo in floor_objs.items():
    if obj==fo:floor_hits[k].append([sx,sy,round(ray[3],6)])
 assert floor_hits['global'], 'existing global floor visibility HOLD'
 header['physicalFloorFirstHitSampleCounts']={k:len(v)for k,v in floor_hits.items()}
 (out/'physical-floor-rays.json').write_text(json.dumps({'sourceGLBSHA':H(glb),'camera':sample,'gridStepPx':4,'ownerName':floor_names,'samples':floor_hits},indent=2)+'\n')
 header['scenarioMode']=scenario_mode;header['scenarioSHA']=H(scenario_file);header['fixtureLightIDs']=sorted(bind);header['analyticEnergySettingTotalW']=sum(row['energyW']for row in proposal);header['sourceDiffuseRolesUnmodified']=True;header['floorRawReceiptSHA']=H(receipt_file);header['ceilingRawReceiptSHA']=H(ceiling);header['historicalE24ImageSHA']=H(oldstill)
 for key in ['lightingPlanSHA','unchangedExternalLights','resolution','samples','denoise','pathRecipeSHA','lensMm','sensorMm','lighting']:
  assert json.loads(json.dumps(header[key]))==prev['header'][key],('historical E24 control HOLD',key)
 # Compare exact new source against prior actual E-F1, not old E24 (the latter only shares camera/geometry controls).
 efprior_file=pathlib.Path('/tmp/ef1-E24-visual-actual/walkthrough-receipt.json');efprior=json.loads(efprior_file.read_text());assert efprior['frames'][0]['sha256']=='45843c79ee20f7ff1ed47e45e528aa661b94c76b64a1b21b8f2b9058a2cc497d' and efprior['header']['sourceFingerprint']==initial
 for x,y in zip(proposal,efprior['header']['proposedInternalLights']):
  assert {k:v for k,v in x.items()if k!='colorLinearRGB'}=={k:v for k,v in y.items()if k!='colorLinearRGB'}
  assert x['colorLinearRGB']==y['colorLinearRGB'] if scenario_mode=='neutral-reference'else all(abs(a-b)<1e-6 for a,b in zip(x['colorLinearRGB'],scenario['colorStudy']['linearRGBMaxNormalized']))
 assert header['physicalFloorFirstHitSampleCounts']==efprior['header']['physicalFloorFirstHitSampleCounts'] and H(out/'physical-floor-rays.json')==efprior['header'].get('physicalFloorFirstHitSHA', H(pathlib.Path('/tmp/ef1-E24-visual-actual/physical-floor-rays.json')))
 assert json.loads(json.dumps(sample))==prev['frames'][0]['camera']
 assert checkout_hits==prev['header']['nativeCheckoutLowerImageFirstHitSamples'] and hits==prev['header']['nativeOFFUpperImageFirstHitSamples']
 print('PRE_RENDER_FLOOR_FIRST_HITS',header['physicalFloorFirstHitSampleCounts'], 'camera BVH',static_bvh,flush=True)



 bpy.context.view_layer.update();assert digest()==initial
 scene.render.filepath=str(f);start=time.monotonic();bpy.ops.render.render(write_still=True)
 assert f.stat().st_size>1000 and digest()==initial
 item={'frame':i,'timeSeconds':t,'shot':sample['shot'],'camera':sample,'file':f.name,'sha256':H(f),'bytes':f.stat().st_size,'elapsedSeconds':round(time.monotonic()-start,3),'sourceFingerprintUnchanged':True}
 receipt['frames'].append(item);receipt['frames'].sort(key=lambda x:x['frame'])
 receipt['terminal']='ALL_EXPECTED_FRAMES_RENDERED' if len(receipt['frames'])==len(timeline)else 'PARTIAL_CHECKPOINT'
 temp=receiptPath.with_suffix('.tmp');temp.write_text(json.dumps(receipt,indent=2)+'\n');os.replace(temp,receiptPath)
 print('ACTUAL_FRAME',i,stage,item['elapsedSeconds'],flush=True)
print(receipt.get('terminal'),stage,len(receipt['frames']),'expected',len(timeline))
