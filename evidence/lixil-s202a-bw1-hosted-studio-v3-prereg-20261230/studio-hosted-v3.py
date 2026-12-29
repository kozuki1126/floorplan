"""Fixed reference-only unmounted bare ceramic; root authorized actual only."""
import bpy,sys,json,hashlib
from pathlib import Path
from mathutils import Vector
from bpy_extras.object_utils import world_to_camera_view
phase,view,g,r,sha,out=sys.argv[sys.argv.index('--')+1:]
assert phase in ('probe','render') and view in ('front','top')
G,R,O=map(Path,(g,r,out));assert not O.exists()
source=G.read_bytes();rb=R.read_bytes();raw=json.loads(rb)
assert hashlib.sha256(rb).hexdigest()=='0de426de4b88b1e6ae5bab7d74c1618d664b58f4a4fdf1fefb11485fbefe785b'
assert raw['status']=='PASS_ALTERNATE_HOSTED_V8_ALL_3_LOD_RAW_REFERENCE_ONLY' and raw['originalPythonRawVerification']=='NOT_EXECUTED_RESOURCE_GATE_HOLD_BOTH_ATTEMPTS' and raw['gateKiB']==5000000 and raw['originalPythonFirstPreGateKiB']==4979128 and raw['originalPythonSecondPreGateKiB']==4992704 and len(raw['rows'])==3
assert raw['transportSourceSHA256']=='0ce7bed7d65d73a43512f08739f938bcce5a5258a27c160ba128a77fd336ebf8' and raw['geometryVerifierSourceSHA256']=='93b38166f8f5ab0c10ae0bff8566b861d20b06088b2ddcf647c950a1852f7590'
assert all(r['sourceStaticReceiptParity'] and r['metadata']['exactMetadata'] and r['actual']['exactSourceTriangleWinding'] and len(r['actual']['rays'])==25 and len(r['actualNegativeRejects'])==8 and len(r['syntheticNegativeRejects'])==8 and r['syntheticPositive']['rays']==25 for r in raw['rows'])
assert all(raw[k] is False for k in ('nativeAdmission','visualAdmission','physicalSupport','functionalDrainage','actualStudio'))
near=next(n['actual'] for n in raw['rows'] if n['actual']['lod']=='near')
assert near['sha256']==sha==hashlib.sha256(source).hexdigest() and near['bytes']==len(source) and len(near['rays'])==25 and near['draws']==4
assert all(near[k] is False for k in ('nativeAdmission','visualAdmission','physicalSupport','functionalDrainage'))
O.mkdir()
bpy.ops.wm.read_factory_settings(use_empty=True)
s=bpy.context.scene;s.unit_settings.system='METRIC';s.unit_settings.scale_length=1
bpy.ops.import_scene.gltf(filepath=str(G))
objects=[o for o in s.objects if o.type=='MESH']
assert sorted(o.name for o in objects)==['back','basin','rim_cover','wings']
def imported():
 rows=[]
 for o in sorted(objects,key=lambda o:o.name):
  assert len(o.data.materials)==1 and o.data.materials[0].name==o.name
  b=next(n for n in o.data.materials[0].node_tree.nodes if n.type=='BSDF_PRINCIPLED')
  rows.append({'role':o.name,'tris':sum(len(p.vertices)-2 for p in o.data.polygons),'color':list(b.inputs['Base Color'].default_value),'roughness':b.inputs['Roughness'].default_value,'metallic':b.inputs['Metallic'].default_value,'boundsM':[[min((o.matrix_world@v.co)[i]for v in o.data.vertices),max((o.matrix_world@v.co)[i]for v in o.data.vertices)]for i in range(3)]})
 return rows
before=imported()
assert {q['role']:q['tris'] for q in before}==near['triangles']
pts=[o.matrix_world@v.co for o in objects for v in o.data.vertices]
bounds=[[min(v[i]for v in pts),max(v[i]for v in pts)]for i in range(3)]
assert max(abs(a-b)for x,y in zip(bounds,[[-.28,.28],[-.23,.23],[0,.63]])for a,b in zip(x,y))<1e-6
# No floor, wall, mount, faucet, hose or trap: floating product reference by intention.
s.world=bpy.data.worlds.new('studio_neutral_world') if s.world is None else s.world
s.world.use_nodes=True;bg=s.world.node_tree.nodes.get('Background');bg.inputs['Color'].default_value=(.18,.18,.18,1);bg.inputs['Strength'].default_value=.65
target=Vector((0,0,.315))
lights={'key':((-1.0,1.1,1.55),100,1.1),'fill':((1.1,.50,1.0),60,.9),'rim':((0,-.95,1.25),60,.70)}
for name,(p,w,z) in lights.items():
 l=bpy.data.lights.new(name,'AREA');l.energy=w;l.shape='DISK';l.size=z;o=bpy.data.objects.new(name,l);s.collection.objects.link(o);o.location=p;o.rotation_euler=(target-o.location).to_track_quat('-Z','Y').to_euler()
camera={'front':(.48,1.55,.72),'top':(.13,.28,2.0)}[view]
d=bpy.data.cameras.new('fixed_'+view);d.type='ORTHO';d.ortho_scale=1.12;d.clip_start=.001;d.clip_end=20
cam=bpy.data.objects.new('fixed_'+view,d);s.collection.objects.link(cam);cam.location=camera;cam.rotation_euler=(target-cam.location).to_track_quat('-Z','Y').to_euler();s.camera=cam
s.render.engine='CYCLES';s.cycles.device='CPU';s.cycles.samples=32;s.cycles.seed=202;s.cycles.use_denoising=False;s.render.threads_mode='FIXED';s.render.threads=1
s.render.resolution_x=480;s.render.resolution_y=480;s.render.resolution_percentage=100;s.render.image_settings.file_format='PNG';s.render.image_settings.color_mode='RGBA';s.render.film_transparent=False;s.view_settings.view_transform='AgX'
bpy.context.view_layer.update()
pr=[world_to_camera_view(s,cam,p)for p in pts];frame=[[min(v[i]for v in pr),max(v[i]for v in pr)]for i in range(2)]
assert all(x>=.04 and y<=.96 for x,y in frame)
# Bore line of sight is diagnostic, not physical plumbing. Exact raw rays establish open hole.
# In each view trace camera-oriented ray through channel midpoint; no source geometry hit inside the channel length.
direction=(target-cam.location).normalized(); center=Vector((0,-.214,.530) if view=='front' else (0,0,.0225));half=.016 if view=='front' else .0225;axis=1 if view=='front' else 2
length=half/abs(direction[axis]);start=center-direction*(length+.00005)
hit=s.ray_cast(bpy.context.evaluated_depsgraph_get(),start,direction,distance=2*length+.0001)
channelClear=not hit[0]
# Check visibility of front rim via projected ray to fixed center on exterior surface (front only).
landmarks={'drain':(0,0,.045),'tap_hole':(0,-.214,.530),'lip330':(0,.2,.330),'back630':(0,-.214,.630),'cover':(0,.230,.319)}
landmarks={k:list(world_to_camera_view(s,cam,Vector(p))) for k,p in landmarks.items()}
assert imported()==before and len([o for o in s.objects if o.type=='MESH'])==4
assert s.cycles.samples==32 and s.render.threads==1 and s.cycles.device=='CPU' and not s.cycles.use_denoising and s.render.resolution_x==s.render.resolution_y==480
q={'status':'PASS_EXACT_SOURCE_STUDIO_FRAME_ONLY','phase':phase,'view':view,'actualNearSHA256':sha,'rawReceiptSHA256':hashlib.sha256(rb).hexdigest(),'rawReceiptAuthority':'ALTERNATE_HOSTED_V8_RAW_REFERENCE_ONLY','originalPythonRawVerification':'NOT_EXECUTED_RESOURCE_GATE_HOLD_BOTH_ATTEMPTS','importedRoles':before,'boundsM':bounds,'projectedBounds01':frame,'landmarkProjection01NotVisibilityProof':landmarks,'boreSegmentCameraDirectionClearDiagnostic':channelClear,'boreHitRole':hit[4].name if hit[0] and hit[4] else None,'cameraPositionM':list(cam.location),'cameraTargetM':list(target),'orthoScaleM':d.ortho_scale,'cameraWorldDir':list(direction),'lightPlan':lights,'resolution':[480,480],'spp':32,'seed':202,'CPUthreads':1,'denoise':False,'worldNeutral':[.18,.18,.18,.65],'studioSceneNoMountSupport':True,'nativeAdmission':False,'visualAdmission':False,'functionalDrainage':False,'physicalSupport':False,'photoreal':False}
(O/'probe.json').write_text(json.dumps(q,indent=2)+'\n')
# No gate on diagnostic false: report occluded, not pass as visibility; scene framing and raw verification are mandatory.
if phase=='render':
 s.render.filepath=str(O/'actual-studio.png');bpy.ops.render.render(write_still=True);p=O/'actual-studio.png';q.update({'status':'ACTUAL_STUDIO_REFERENCE_NOT_VISUAL_ADMISSION','imageBytes':p.stat().st_size,'imageSHA256':hashlib.sha256(p.read_bytes()).hexdigest()});(O/'render-receipt.json').write_text(json.dumps(q,indent=2)+'\n')
