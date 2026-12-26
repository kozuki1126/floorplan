"""Actual isolated producer B original raw vs exact ordinary A0 and prior isolated raw.
New test-only Blender visualization; no model/material/GLB changes, old byte HOLD remains.
No normal native-GPU/installation/physical-material certification."""
import sys,argparse,json,hashlib,time
from pathlib import Path
import bpy
from mathutils import Vector
p=argparse.ArgumentParser();p.add_argument('--actual',type=Path,required=True);p.add_argument('--prior',type=Path,required=True);p.add_argument('--out',type=Path,required=True);p.add_argument('--views',choices=['overview-B','detail-ABA','all'],required=True);a=p.parse_args(sys.argv[sys.argv.index('--')+1:]);a.out.mkdir(exist_ok=False)
H=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
pins={'ordinary-A0':(a.actual/'A0/raw.glb','5a307cc36b3ac1c744d65dd03f8cb38f90a1065213fd1d695aac3bc6eefab38b',708),'actual-B':(a.actual/'B/raw.glb','c08d896f270eb071c48a208e8b111ff1fe77486421e426d745b35296a687ece5',638),'prior-offline-reference':(a.prior,'e729bf8439088d81d07e44d61467a8617a18cd709157b0282e8b1bb7a8dbd8c3',638)}
for f,h,n in pins.values():assert H(f)==h
assert bpy.app.version_string=='4.3.2'
def aim(obj,target):obj.rotation_euler=(Vector(target)-obj.location).to_track_quat('-Z','Y').to_euler()
def light(scene,name,loc,target,energy,size):
 data=bpy.data.lights.new(name,'AREA');data.energy=energy;data.shape='DISK';data.size=size;o=bpy.data.objects.new(name,data);scene.collection.objects.link(o);o.location=loc;aim(o,target)
# Existing overview pin identical to previously rendered A0 and prior isolated proof.
# Detail is independent, fixed across all three sources; explicit source owner boundary S1000
# => Blender X3, front Y-6, actual retention trim outward Y-6.31. No clipping or hide roles.
views={'overview':{'camera':[6.5,-14,5.6],'target':[0,-6,2.8],'orthoScale':11.6,'resolution':[1120,800]},
 'boundary-detail':{'camera':[5.8,-10.7,3.9],'target':[2.75,-6.1,3.0],'orthoScale':4.4,'resolution':[900,900]}}
runs=[('actual-B','overview')] if a.views=='overview-B'else[(tag,'boundary-detail')for tag in ['ordinary-A0','actual-B','prior-offline-reference']] if a.views=='detail-ABA'else[('actual-B','overview')]+[(tag,'boundary-detail')for tag in ['ordinary-A0','actual-B','prior-offline-reference']]
q={'status':'RUNNING','geometryAdmission':False,'originalA0A1RawGateStillHold':True,'actualM12HoldUnchanged':True,'t300ContactHoldUnchanged':True,'views':views,'sourcePins':{k:v[1]for k,v in pins.items()},'frames':[],'sceneUsesNoAddedMesh':True,'commonLighting':{'key':[[1,-12,8],[0,-6,2.6],1700,7],'fill':[[-8,-10,5],[0,-6,2.6],750,5],'worldColor':[.22,.22,.22]},'commonRender':{'cyclesSamples':24,'denoise':False,'adaptiveSampling':False,'seed':0,'threads':1,'viewTransform':'AgX'}}
def persist():(a.out/'render-receipt.json').write_text(json.dumps(q,indent=2))
persist()
try:
 for tag,view in runs:
  path,h,count=pins[tag];assert H(path)==h
  bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath=str(path));scene=bpy.context.scene
  meshes=[o for o in scene.objects if o.type=='MESH'];assert len(meshes)==count and all(not x.hide_render for x in meshes)
  pts=[o.matrix_world@v.co for o in meshes for v in o.data.vertices];bounds=[(min(p[k]for p in pts),max(p[k]for p in pts))for k in range(3)]
  # Capture source mesh identity + transform + mesh/material assignment before camera/light only.
  snapshot=lambda:[(o.name,[list(r)for r in o.matrix_world],len(o.data.vertices),len(o.data.polygons),[m.name if m else None for m in o.data.materials],o.hide_render)for o in sorted(meshes,key=lambda o:o.name)]
  state=snapshot()
  cfg=views[view];cam=bpy.data.cameras.new('RawPublicNearProofCamera' if view=='overview'else'OwnershipBoundaryDetailCamera');cam.type='ORTHO';cam.ortho_scale=cfg['orthoScale'];cam.lens=50
  o=bpy.data.objects.new(cam.name,cam);scene.collection.objects.link(o);scene.camera=o;o.location=cfg['camera'];aim(o,cfg['target'])
  light(scene,'Key',(1,-12,8),(0,-6,2.6),1700,7);light(scene,'Fill',(-8,-10,5),(0,-6,2.6),750,5)
  if scene.world is None:scene.world=bpy.data.worlds.new('RawPublicNearProofWorld')
  scene.world.color=(.22,.22,.22)
  scene.render.engine='CYCLES';scene.cycles.device='CPU';scene.cycles.samples=24;scene.cycles.use_denoising=False;scene.cycles.use_adaptive_sampling=False;scene.cycles.seed=0;scene.cycles.use_animated_seed=False
  scene.render.threads_mode='FIXED';scene.render.threads=1;scene.view_settings.view_transform='AgX'
  scene.render.resolution_x,scene.render.resolution_y=cfg['resolution'];scene.render.resolution_percentage=100;scene.render.image_settings.file_format='PNG'
  dest=a.out/(tag+'-'+view+'.png');scene.render.filepath=str(dest);start=time.monotonic();bpy.ops.render.render(write_still=True);assert dest.is_file()
  assert len([o for o in scene.objects if o.type=='MESH'])==count and state==snapshot()and H(path)==h
  q['frames'].append({'tag':tag,'view':view,'sourceSha':h,'imageSha':H(dest),'meshCount':count,'vertexCount':len(pts),'worldBounds':bounds,'settingsExact':True,'sourceUnchanged':True,'seconds':time.monotonic()-start});persist()
 q['status']='CAPTURED_B_RAW_VISUAL_COMPLETE_INDEPENDENT_REVIEW_PENDING';persist()
except Exception as e:q['status']='HOLD';q['error']=repr(e);persist();raise
