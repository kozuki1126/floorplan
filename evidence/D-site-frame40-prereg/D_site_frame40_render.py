# D+SITE1-B2+FRAME40 actual still diagnostic; fresh process each A0/B/A1.
# Blender ... -- PROJECT GLB RAW OUTPUT HIST_D_STILL D_FULL_DRAFT_RECEIPT CONTEXT STATIC_RECEIPT MODE
import bpy,sys,json,hashlib,pathlib,struct,math,time,os
from mathutils import Vector
from mathutils.bvhtree import BVHTree
PROCESS_START=time.monotonic()
HERE=pathlib.Path(__file__).resolve().parent
sys.path.insert(0,str(HERE))
import path as original_path
from path import camera,obstruction_samples,DURATION,CUT,LENS,SENSOR,H_FOV,V_FOV,EYE
import path_d_site_frame40 as candidate_path
import D_site_context as site
cli_args=sys.argv[sys.argv.index('--')+1:]
assert len(cli_args)==9
project,glb,raw,out,historical,oldDraft,descriptorFile,staticFile=map(pathlib.Path,cli_args[:8]);mode=cli_args[8]
assert mode in ("A0","B","A1") and not out.exists()
backend='cycles-preview';lighting_mode='proposed'
stage='D-site-frame40-stills'
def chosen_camera(t):return candidate_path.camera(original_path,t) if mode=="B" else camera(t)
def chosen_shots():return candidate_path.obstruction_samples(original_path) if mode=="B" else obstruction_samples()
H=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
assert bpy.app.version_string=="4.3.2"
assert H(project)=="530069e45e531c78c892612228c96b62b2c8bdaeee57dfeccb0e3ae9bbfb59d1"
assert H(glb)=="75c0f3c94d95ba598ba1bd8dbcb22a36f28d47eadf22d4cbe2e45674c293ced1"
assert H(raw)=="a6c789a67b15e36b34966742048ddb62d37afec6ebc171d743011cfb5d0796b0"
assert H(historical)=="a083581ce76c02aefe7c47ac1f0af4fecf14a0fdccc8945bd1a0136ba5b954b2"
prior=json.loads(historical.read_text());historical_header=prior['header']
assert H(oldDraft)=="3645cb948326dc2580fb6a0336b23bb12d46b577d7413e433e2bf4abfddfe3d2"
old=json.loads(oldDraft.read_text());assert old['terminal']=="ALL_EXPECTED_FRAMES_RENDERED" and old['immutableHeaderSHA']=="2455ce5f888fd3dcbc0284fd4928e07e7aba760df3440cb6f777bbfc03c57800"
assert H(descriptorFile)=="bd161974e1febcf3b7b91aa730bd5c65bfe8e2c54ea48b6d456027648accb66d"
assert H(staticFile)=="3d4c755140744409842a3bccfc1e1fb70576c5e0523b5539621cfc9d73848ce1"
assert H(HERE/'path_d_site_frame40.py')=="2084aec748c4b75a8eeb7544b5b3002a6c77bd4eb3b4d96c163d0a667f2593d8"
assert H(HERE/'D_site_context.py')=="85b583ef9f37d740fead67036dd50aad6fb1fe95bfeed667e27ef6942289150c"
descriptor=json.loads(descriptorFile.read_text());staticRef=json.loads(staticFile.read_text())
assert descriptor['source']['projectSha256']==H(project) and descriptor['source']['cgGlbSha256']==H(glb) and descriptor['source']['cgRawReceiptSha256']==H(raw)
assert staticRef['DSourceMeshBounds']==1098 and staticRef['sourceSiteAabbPenetrationCount']==0 and staticRef['proposedMinMarginFraction']>=.08
for i in [0,9,11]:assert H(oldDraft.parent/f'frame-{i:06d}.png')==old['frames'][i]['sha256']
assert old['frames'][0]['sha256']=="0be899c3e997db5f660d585ab24a438159949bcd5629b43c594a2a202fda0106"
assert H(HERE/'path.py')=="d073736898556920de0bf4877d3cac0a1b280c1f37124268574dbc7410fba41c"
lighting_plan_file=HERE/'lighting-plan.json'
lighting_plan=json.loads(lighting_plan_file.read_text())
assert len(lighting_plan['positions'])==9
assert H(lighting_plan_file)=="22e2989bcbc75ef4df2ac88b67c30b0a7dc5d85326af01e36e446e6c306b6fe8"
d=json.loads(project.read_text());r=json.loads(raw.read_text());p=d['project']
assert H(project)=='530069e45e531c78c892612228c96b62b2c8bdaeee57dfeccb0e3ae9bbfb59d1' # explicit D combined source only
assert r['terminal']=='RAW_DETAILED_EXPORT_FIXTURE_AND_AUTHORED_OPENING_PASS_ONLY'
assert r['projectSha256']==H(project) and r['glbSha256']==H(glb) and r['fixtureCount']==39 and r['allNativeNear']
assert H(glb)!='802450db1befdf8448bcc8f0aafab6ca4656645f9ef926f43c7e00f8159f05f6','original A0 HOLD GLB not eligible'
# D retains the exact previous approved illustrative analytic light plan but new actual source must have its own full terminal.
assert lighting_plan['sourceProjectSHA']=='6ecfe2f4bc02e9c2ccdaa4c9dc61aa6be6993cf356b8298d6a0e5c1d5685a602'
assert lighting_plan['sourceGLBSHA']=='b80289026718843ce8af8ad536030b8a55ff84f223612379ed5e290dd35bc394'
assert lighting_mode=='proposed' and r['uniqueSourceAssets']==13
tripletPath=raw.parent.parent/'terminal.json';assert H(tripletPath)=='2195bdb27a2dceb93fe995b22960c27ff0ea19f43d427634069cef109a9eef33'
triplet=json.loads(tripletPath.read_text());assert triplet['terminal']=='COMBINED_D_PUBLIC_CG_NATIVE39_ORIENTATION6_PASS_ONLY'
arm=triplet['arms'][1];assert arm['arm']=='B' and arm['cgSHA']==H(glb) and arm['rawProofs']['cg']['rawSHA']==H(raw)
proof=raw.parent.parent/'cg-visible-include.glb-orientation-proof.json'
assert H(proof)==triplet['cg-visible-include.glb-orientationProofSHA']=='a1f0d2ab967b9acc74b66ab701d31b02a7a2f4f4fcee7f37dd8b5514d4f8a4e8'
assert json.loads(proof.read_text())['terminal']=='SIX_ROOT_ROTATIONS_AND_ACTUAL_ROLE_RAYS_PASS_ONLY'
ceiling=raw.parent/'cg-ceiling-raw.json'
assert H(ceiling)==arm['rawProofs']['cg']['ceilingSHA']=='11f3ab6e1e610cad6a71a044a0e03a6045449032af33d827bd5cece216612946'
cr=json.loads(ceiling.read_text())
assert cr['terminal']=='ONE_SOURCE_AUTHORED_CEILING_RAW_PASS_ONLY' and cr['projectSha256']==H(project) and cr['glbSha256']==H(glb) and cr['triangles']==12
assert historical_header['cameraBvh']['meshTriangles']==199494
assert H(historical.parent/'frame-000001.png')=='6aaa6332880a49fd2d6ee8d1e2ed2f3142132c0a097431665ce08dccad625646'

# No resume / no overwrite of old D draft.
reviewGate=None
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
def canon(x):return json.dumps(x,sort_keys=True,ensure_ascii=False,allow_nan=False,separators=(",",":")).encode()
def req(ok,why):
 if not ok:raise ValueError(why)

def stable(v):
 if isinstance(v,(str,bool,int,float)) or v is None:return v
 try:return tuple(v)
 except TypeError:return str(v)

def supplementary(objects):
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
    add([node.name,node.bl_idname,[(q.name,stable(q.default_value)) for q in node.inputs if hasattr(q,"default_value")]])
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


initial=digest()
supplementaryInitial=supplementary(imported)
assert initial==historical_header['sourceFingerprint']=="a19a6fc807546e73e7c7d463aa307a59980a89837a053b234fed3651f4575007"
assert supplementaryInitial==old['header']['sourceSupplementaryFingerprint']=="5aa995a091787030118437828ebb19f0b2681aca668c233d19a3b2de268bcc5a"
contextObjects,contextReceipt=site.realize(imported,descriptor) if mode=="B" else ([],{})
contextFingerprint=supplementary(contextObjects)
assert digest()==initial and supplementary(imported)==supplementaryInitial
samplesByShot=chosen_shots()
assert len(samplesByShot[0])==201 and len(samplesByShot[1])==321
if mode=="B":
 for x,y in zip(samplesByShot[1],obstruction_samples()[1]):
  assert all(x[k]==v for k,v in y.items()) and x['lensMm']==26
pathReceipt=site.projection_and_visibility(imported,contextObjects,samplesByShot[0],[chosen_camera(t) for t in (0,4.5,5.5)],H_FOV,V_FOV,mode=="B")
assert digest()==initial and supplementary(imported)==supplementaryInitial and supplementary(contextObjects)==contextFingerprint
# All imported meshes, including glass, treated as physical camera obstacles; no hiding/cut.
verts=[];triangles=[]
for obj in imported+contextObjects:
 if obj.type!='MESH':continue
 assert not obj.hide_render,'unexpected hidden mesh in exact artifact'
 start=len(verts);mesh=obj.data;mesh.calc_loop_triangles()
 verts.extend(tuple(obj.matrix_world@v.co) for v in mesh.vertices)
 triangles.extend(tuple(start+i for i in tri.vertices)for tri in mesh.loop_triangles)
assert verts and triangles
bvh=BVHTree.FromPolygons(verts,triangles,all_triangles=True)
nearest_margin=math.inf;min_forward=math.inf;segments=0;frustum_probes=0
for shot in samplesByShot:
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
   hf,vf=site.optics(sample,H_FOV,V_FOV)
   direction=(forward+right*(h*math.tan(math.radians(hf)/2))+up*(v*math.tan(math.radians(vf)/2))).normalized()
   hit=bvh.ray_cast(pos,direction,.35)
   assert hit[0] is None,('near-frustum obstruction HOLD',sample,h,v,hit[3])
   frustum_probes+=1
  f=bvh.ray_cast(pos,forward,100)
  if f[0] is not None:min_forward=min(min_forward,f[3])
# The authored door is closed: no segment/BVH test spans the deliberate edit cut.
# No real human accessibility, operational clearance, or egress certification.
static_bvh={'terminal':'SYNTHETIC_CAMERA_BVH_PATH_PASS_ONLY','meshTriangles':len(triangles),'segments':segments,'nearFrustumProbes':frustum_probes,'minEyeToMeshSurfaceM':nearest_margin,'minForwardHitM':min_forward if math.isfinite(min_forward)else None,'hardCutSeconds':CUT,'cameraRadiusM':.20,'sampleMarginM':.23,'scope':'solid imported surfaces only, not real body/egress/door motion'}
if mode=="B":
 assert static_bvh['meshTriangles']==199568 and static_bvh['segments']==520 and static_bvh['nearFrustumProbes']==2610 and static_bvh['minEyeToMeshSurfaceM']>=.23
else:assert static_bvh==historical_header['cameraBvh']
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
  ld=bpy.data.lights.new(name,'AREA');ld.energy=spec['radiantPowerW'];ld.shape='RECTANGLE';ld.size=spec['widthM'];ld.size_y=spec['depthM'];ld.color=spec['colorLinearRGB']
  o=bpy.data.objects.new(name,ld);scene.collection.objects.link(o);o.location=(cx-W/2,-(cy-D/2),spec['planeFLM']);o.rotation_euler=(0,0,0)
  row=serial_light(o);row['sourcePlacementKey']=pos['key'];row['scope']='illustrative analytic area emitter, not installed product or calibrated photometry'
  proposal.append(row)
assert [serial_light(o) for o in sorted(old_light_objects,key=lambda x:x.name)]==existing_lights
assert len([o for o in scene.objects if o.type=='MESH'])==sum(o.type=='MESH' for o in imported)+len(contextObjects)
assert digest()==initial
assert existing_lights==historical_header['unchangedExternalLights'] and proposal==historical_header['proposedInternalLights']


camdata=bpy.data.cameras.new('DIAGNOSTIC walkthrough camera')
cam=bpy.data.objects.new('DIAGNOSTIC walkthrough camera',camdata);scene.collection.objects.link(cam);scene.camera=cam
camdata.type='PERSP';camdata.sensor_fit='HORIZONTAL';camdata.sensor_width=SENSOR;camdata.lens=LENS;camdata.clip_start=.05;camdata.clip_end=1000
# Exact draft sequence: every sample is a real render of the actual source; no interpolation.
scene.render.threads_mode='FIXED';scene.render.threads=1
scene.render.resolution_percentage=100;scene.render.image_settings.file_format='PNG';scene.render.image_settings.color_mode='RGB';scene.render.film_transparent=False
scene.view_settings.view_transform='AgX';scene.view_settings.exposure=0;scene.view_settings.gamma=1
resolution=(320,180);fps=2;timeline=[i/fps for i in range(26)]
assert timeline[9]==4.5 and timeline[10]==5 and timeline[-1]==12.5
scene.render.resolution_x,scene.render.resolution_y=resolution
scene.render.fps=fps
scene.render.engine='CYCLES';scene.cycles.device='CPU';scene.cycles.seed=17
scene.cycles.max_bounces=6;scene.cycles.diffuse_bounces=3;scene.cycles.glossy_bounces=3;scene.cycles.transmission_bounces=4
scene.cycles.use_denoising=False;scene.cycles.samples=4;scene.cycles.use_adaptive_sampling=False
samples=4;backendConfig={'engine':'CYCLES','samples':4,'device':'CPU','seed':17,'denoise':False,'adaptive':False}
indices=[0,9,11] if mode=='B' else [0]
assert len(indices)>0 and min(indices)>=0 and max(indices)<len(timeline)
out.mkdir(parents=True,exist_ok=True)
receiptPath=out/'walkthrough-receipt.json'
header={'stage':stage,'backendConfig':backendConfig,'projectSHA':H(project),'glbSHA':H(glb),'rawReceiptSHA':H(raw),'renderer':bpy.app.version_string,'scriptSHA':H(pathlib.Path(__file__)),'pathRecipeSHA':H(HERE/'path.py'),'sourceFingerprint':initial,'sourceSupplementaryFingerprint':supplementaryInitial,'resolution':resolution,'samples':samples,'denoise':False if backend=='cycles-preview' else None,'denoiseReason':'not a final-quality render; Eevee controls distinct, prior Cycles OIDN unsupported','fps':fps,'durationSeconds':DURATION,'cutSeconds':CUT,'eyeHeightM':EYE,'lensMm':LENS,'sensorMm':SENSOR,'horizontalFovDeg':H_FOV,'verticalFovDeg':V_FOV,'expectedFrameCount':len(timeline),'cameraBvh':static_bvh,'lighting':'same fixed diagnostic area lamps (2600 W/8m,1800 W/9m,1100 W/7m) and neutral world strength.45; illustrative energy settings, not lux/actual luminaire photometry','lightingPlanSHA':H(lighting_plan_file),'lightingMode':lighting_mode,'unchangedExternalLights':existing_lights,'proposedInternalLights':proposal,'addedGeometryCount':len(contextObjects),'contextDescriptorSHA':H(descriptorFile),'contextStaticReceiptSHA':H(staticFile),'contextFingerprint':contextFingerprint,'contextActual':contextReceipt,'actualPathProjectionVisibility':pathReceipt,'candidatePathSHA':H(HERE/'path_d_site_frame40.py'),'contextHelperSHA':H(HERE/'D_site_context.py'),'oldDCompleteDraftSHA':H(oldDraft),'mode':mode,'perShotOptics':{'exterior':40 if mode=="B" else 26,'interior':26},'silent':True,'priorIndependentVisualReview':None,'diagnosticSchedule':'2fps actual frames 0..25; final 24fps ideal 312 samples, not rendered','historicalCGReceiptSHA':H(historical),'DCombinedTripletSHA':H(tripletPath),'DNativeOrientationSHA':H(proof),'DAuthoredCeilingRawSHA':H(ceiling),'method':'D source unchanged, B adds six explicit fictional site mesh roles and exterior camera only. No source geometry/material mutation or hidden mesh; no real site. A0/A1 control old D.'}
assert not receiptPath.exists()
receipt={'header':header,'frames':[]}
canon=lambda x:json.dumps(x,sort_keys=True,ensure_ascii=False,separators=(',',':')).encode()
receipt['immutableHeaderSHA']=hashlib.sha256(canon(header)).hexdigest()
receipt['preflightSeconds']=round(time.monotonic()-PROCESS_START,3)
for i in indices:
 t=timeline[i];sample=chosen_camera(t);f=out/f'frame-{i:06d}.png'
 assert not f.exists(),'unmanifested frame exists; do not silently reuse'
 camdata.lens=sample.get('lensMm',LENS);cam.location=sample['blenderXYZm'];point(cam,sample['blenderTargetXYZm'])
 bpy.context.view_layer.update();assert digest()==initial and supplementary(imported)==supplementaryInitial and supplementary(contextObjects)==contextFingerprint
 pending=f.with_suffix('.partial.png');assert not pending.exists();scene.render.filepath=str(pending);start=time.monotonic();bpy.ops.render.render(write_still=True);assert pending.stat().st_size>1000;os.replace(pending,f)
 assert f.stat().st_size>1000 and digest()==initial and supplementary(imported)==supplementaryInitial and supplementary(contextObjects)==contextFingerprint
 item={'frame':i,'timeSeconds':t,'shot':sample['shot'],'camera':sample,'file':f.name,'sha256':H(f),'bytes':f.stat().st_size,'elapsedSeconds':round(time.monotonic()-start,3),'sourceFingerprintUnchanged':True,'sourceSupplementaryFingerprintUnchanged':True,'contextFingerprintUnchanged':True,'actualLensMm':camdata.lens}
 receipt['frames'].append(item);receipt['frames'].sort(key=lambda x:x['frame'])
 receipt['terminal']='PASS_D_SITE_FRAME40_TECHNICAL_STILLS_ONLY' if len(receipt['frames'])==len(indices)else 'PARTIAL_CHECKPOINT'
 temp=receiptPath.with_suffix('.tmp');temp.write_text(json.dumps(receipt,indent=2)+'\n');os.replace(temp,receiptPath)
 print('ACTUAL_FRAME',i,stage,item['elapsedSeconds'],flush=True)
print(receipt.get('terminal'),stage,len(receipt['frames']),'expected',len(indices))
