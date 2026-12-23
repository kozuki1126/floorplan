import bpy,json,hashlib
from mathutils import Vector
from pathlib import Path
p=Path('/tmp/floorplan-20261223/1535/export-retry/export.glb');out=Path('/tmp/floorplan-20261223/1535/render-export')
bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath=str(p))
roots=[o for o in bpy.data.objects if o.get('importedAssetVerifiedPresetId')]
chairs=[o for o in roots if o.get('importedAssetVerifiedPresetId')=='ikea-sandsberg-chair-80605430-black']
assert len(roots)==11 and len(chairs)==4
s=bpy.context.scene;s.render.engine='CYCLES';s.cycles.device='CPU';s.cycles.samples=32;s.cycles.use_denoising=False;s.render.threads_mode='FIXED';s.render.threads=2;s.render.resolution_x=1000;s.render.resolution_y=750;s.render.resolution_percentage=100
s.world=bpy.data.worlds.new('QA World');s.world.use_nodes=True;s.world.node_tree.nodes['Background'].inputs[0].default_value=(.24,.27,.31,1);s.world.node_tree.nodes['Background'].inputs[1].default_value=.55
center=Vector((-3.4,-.85,.55))
def aim(o,t):o.rotation_euler=(Vector(t)-o.location).to_track_quat('-Z','Y').to_euler()
for name,pos,energy,size,temp in [('Key',(-1.8,-4.4,4.5),900,3,0),('Fill',(-6.0,-.5,3.2),650,3,0),('Rim',(-3.2,1.1,3.8),850,3,0)]:
 bpy.ops.object.light_add(type='AREA',location=pos);o=bpy.context.object;o.name=name;o.data.energy=energy;o.data.shape='DISK';o.data.size=size;aim(o,center)
bpy.ops.object.camera_add(location=(-.8,-4.4,2.8));cam=bpy.context.object;aim(cam,center);cam.data.type='PERSP';cam.data.lens=39;s.camera=cam
s.view_settings.exposure=-.15;s.render.filepath=str(out/'export-close.png');bpy.ops.render.render(write_still=True)
(out/'receipt.json').write_text(json.dumps({'sourceSha256':hashlib.sha256(p.read_bytes()).hexdigest(),'modelRoots':[(o.name,o.get('importedAssetVerifiedPresetId'),o.get('importedAssetVerifiedSha256')) for o in roots],'samples':32,'engine':'Cycles CPU, diagnostic camera and lights ONLY','limits':'all source geometry/materials kept; not live app GPU/lighting feature'},indent=2))
