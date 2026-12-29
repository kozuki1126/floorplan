"""Fixed-source single front-oblique studio probe/render after actual raw PASS.
No run until root authorization, no actual source material color/UA operation.
"""
import bpy,sys,json,hashlib,math
from pathlib import Path
from mathutils import Vector
from bpy_extras.object_utils import world_to_camera_view
args=sys.argv[sys.argv.index('--')+1:];assert len(args)==5
phase,glb,raw_receipt,expected_sha,out=args;assert phase in ('probe','render')
G=Path(glb);R=Path(raw_receipt);O=Path(out);assert not O.exists()
source=G.read_bytes();rs=R.read_bytes();r=json.loads(rs);assert r['status']=='PASS_ALL_3_LOD_RAW_NOMINAL_REFERENCE_ONLY'and len(r['rows'])==3
near=next(q for q in r['rows']if q['lod']=='near')
assert near['status']=='PASS_ACTUAL_RAW_NOMINAL_REFERENCE_ONLY' and near['nativeAdmission']==False and near['visualAdmission']==False and near['sha256']==expected_sha==hashlib.sha256(source).hexdigest() and near['bytes']==len(source)
assert near['triangles']=={'body':84,'tray':144,'doors':264,'metal':96,'wheel':368}and near['draws']==5
O.mkdir(parents=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
s=bpy.context.scene;s.unit_settings.system='METRIC';s.unit_settings.scale_length=1
bpy.ops.import_scene.gltf(filepath=str(G))
objects=[o for o in s.objects if o.type=='MESH'];assert sorted(o.name for o in objects)==['body','doors','metal','tray','wheel']
def imported_receipt():
 result=[]
 for o in sorted(objects,key=lambda x:x.name):
  p=o.data.materials[0];assert len(o.data.materials)==1 and p.name==o.name
  b=next(n for n in p.node_tree.nodes if n.type=='BSDF_PRINCIPLED')
  result.append({'role':o.name,'material':p.name,'triangles':sum(len(x.vertices)-2 for x in o.data.polygons),'baseColor':list(b.inputs['Base Color'].default_value),'roughness':b.inputs['Roughness'].default_value,'metallic':b.inputs['Metallic'].default_value,'emissionStrength':b.inputs['Emission Strength'].default_value,'emissionColor':list(b.inputs['Emission Color'].default_value),'boundsM':[[min((o.matrix_world@Vector(c))[i]for c in o.bound_box),max((o.matrix_world@Vector(c))[i]for c in o.bound_box)]for i in range(3)]})
 return result
before=imported_receipt();assert {x['role']:x['triangles']for x in before}==near['triangles'] and all(x['emissionStrength']==0 or max(abs(v)for v in x['emissionColor'][:3])<1e-7 for x in before)
corners=[o.matrix_world@Vector(c)for o in objects for c in o.bound_box];bounds=[[min(v[i]for v in corners),max(v[i]for v in corners)]for i in range(3)]
assert max(abs(a-b)for x,y in zip(bounds,[[-.6,.6],[-.3,.3],[0,.65]])for a,b in zip(x,y))<=.000001
s.world=bpy.data.worlds.new('studio_neutral_world') if s.world is None else s.world;s.world.color=(.25,.25,.25)
bpy.ops.mesh.primitive_plane_add(size=20,location=(0,0,-.00005))
ground=bpy.context.object;ground.name='studio_ground_only';m=bpy.data.materials.new('neutral slate');m.use_nodes=True;bs=m.node_tree.nodes.get('Principled BSDF');bs.inputs['Base Color'].default_value=(.24,.27,.28,1);bs.inputs['Roughness'].default_value=.75;ground.data.materials.append(m)
target=Vector((0,0,.325))
expected={'key':((-1.8,-2.0,2.6),320,1.8),'fill':((2.2,-.4,2.1),180,1.4),'rim':((0,2.0,2.5),260,1.5)}
for name,(p,w,sz)in expected.items():
 l=bpy.data.lights.new(name,'AREA');l.energy=w;l.shape='DISK';l.size=sz;o=bpy.data.objects.new(name,l);s.collection.objects.link(o);o.location=p;o.rotation_euler=(target-o.location).to_track_quat('-Z','Y').to_euler()
d=bpy.data.cameras.new('fixed_front_oblique');d.type='ORTHO';d.ortho_scale=1.70;d.clip_start=.001;d.clip_end=30
cam=bpy.data.objects.new('fixed_front_oblique',d);s.collection.objects.link(cam);cam.location=(1.5,-2.4,1.6);cam.rotation_euler=(target-cam.location).to_track_quat('-Z','Y').to_euler();s.camera=cam
s.render.engine='CYCLES';s.cycles.device='CPU';s.cycles.samples=32;s.cycles.seed=1232;s.cycles.use_denoising=False;s.render.threads_mode='FIXED';s.render.threads=1
s.render.resolution_x=520;s.render.resolution_y=520;s.render.resolution_percentage=100;s.render.image_settings.file_format='PNG';s.view_settings.view_transform='AgX';s.render.film_transparent=False
bpy.context.view_layer.update()
pro=[world_to_camera_view(s,cam,v)for v in corners];frame=[[min(v[i]for v in pro),max(v[i]for v in pro)]for i in range(2)]
assert all(x>=.04 and y<=.96 for x,y in frame)
landmark={'tray_open_center':(.1,0,.59),'front_rim':(0,-.3,.65),'left_leaf':(-.3,-.275,.3),'right_leaf':(.3,-.275,.3),'front_handle_left':(-.020,-.290,.31),'front_handle_right':(.020,-.290,.31),'front_caster_left':(-.520,-.230,.025),'front_caster_right':(.520,-.230,.025)}
landmark={k:list(world_to_camera_view(s,cam,Vector(v)))for k,v in landmark.items()};assert all(.04<=p[0]<=.96 and .04<=p[1]<=.96 for p in landmark.values())
# Projection checks do not claim actual visibility. Import must not be altered by setup.
assert imported_receipt()==before
lights={o.name:{'location':list(o.location),'energy':float(o.data.energy),'size':float(o.data.size),'shape':o.data.shape}for o in s.objects if o.type=='LIGHT'}
assert set(lights)==set(expected)
for k,(p,w,z)in expected.items():
 q=lights[k];assert max(abs(a-b)for a,b in zip(p,q['location']))<1e-6 and abs(q['energy']-w)<1e-6 and abs(q['size']-z)<1e-6 and q['shape']=='DISK'
assert list(s.world.color)==[.25,.25,.25] and s.cycles.samples==32 and s.render.threads==1 and s.cycles.device=='CPU' and not s.cycles.use_denoising and s.view_settings.view_transform=='AgX'
receipt={'status':'PASS_EXACT_SOURCE_STUDIO_FRAME_ONLY','phase':phase,'actualNearSHA256':expected_sha,'rawReceiptSHA256':hashlib.sha256(rs).hexdigest(),'sourceBytes':len(source),'actualImportedBoundsM':bounds,'projectedBounds01':frame,'landmarkProjection01NotVisibilityProof':landmark,'resolution':[520,520],'spp':32,'cpuThreads':1,'denoise':False,'sceneConfig':{'cameraPositionM':list(cam.location),'targetM':list(target),'cameraOrthoScaleM':d.ortho_scale,'worldColor':list(s.world.color),'worldUsesNodes':s.world.use_nodes,'lights':lights,'groundHeightM':ground.location.z,'renderer':s.render.engine,'device':s.cycles.device,'seed':s.cycles.seed,'viewTransform':s.view_settings.view_transform,'importedRoles':before},'nativeAdmission':False,'visualAdmission':False,'manufacturerExactLikeness':False,'physicalFit':None}
(O/'probe.json').write_text(json.dumps(receipt,indent=2)+'\n')
if phase=='render':
 s.render.filepath=str(O/'actual-studio.png');bpy.ops.render.render(write_still=True);p=O/'actual-studio.png';receipt.update({'status':'ACTUAL_STUDIO_REFERENCE_NOT_VISUAL_ADMISSION','imageBytes':p.stat().st_size,'imageSHA256':hashlib.sha256(p.read_bytes()).hexdigest()})
 (O/'render-receipt.json').write_text(json.dumps(receipt,indent=2)+'\n')
