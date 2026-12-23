import bpy,json,hashlib
from mathutils import Vector
from pathlib import Path
p=Path('/tmp/floorplan-20261223/1450/cafe-export/export.glb');out=Path('/tmp/floorplan-20261223/1450/cafe-render')
bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath=str(p))
ids={'hoshizaki-hr75bt3','hoshizaki-ssb48dt','tanico-tre-pr-150','tanico-tre-wt180nb','maruzen-m822e','maruzen-bsm1-126rn'}
roots=[o for o in bpy.data.objects if o.get('importedAssetVerifiedPresetId') in ids];assert len(roots)==6
# Keep all actual scene geometry, surfaces, placement and source materials; only diagnostic lighting and camera.
s=bpy.context.scene;s.render.engine='CYCLES';s.cycles.device='CPU';s.cycles.samples=32;s.cycles.use_denoising=False
s.render.resolution_x=1200;s.render.resolution_y=800;s.render.resolution_percentage=100
s.world=bpy.data.worlds.new('QA World');s.world.use_nodes=True;s.world.node_tree.nodes['Background'].inputs[0].default_value=(.18,.21,.24,1);s.world.node_tree.nodes['Background'].inputs[1].default_value=.6
center=Vector((0,0,.65))
def aim(o,t):o.rotation_euler=(Vector(t)-o.location).to_track_quat('-Z','Y').to_euler()
for name,pos,energy,size in [('Key',(0,-4,5),1400,5),('Fill',(-5,0,4),900,4),('Rim',(2,4,4),1100,5)]:
 bpy.ops.object.light_add(type='AREA',location=pos);o=bpy.context.object;o.name=name;o.data.energy=energy;o.data.shape='DISK';o.data.size=size;aim(o,center)
bpy.ops.object.camera_add(location=(8,-12,9));cam=bpy.context.object;aim(cam,center);cam.data.type='ORTHO';cam.data.ortho_scale=13.5;s.camera=cam
s.view_settings.exposure=-.3;s.render.filepath=str(out/'export-review.png');bpy.ops.render.render(write_still=True)
(out/'receipt.json').write_text(json.dumps({'sourceSha256':hashlib.sha256(p.read_bytes()).hexdigest(),'modelRoots':[(o.name,o.get('importedAssetVerifiedPresetId'),o.get('importedAssetVerifiedLod')) for o in roots],'samples':32,'camera':'orthographic diagnostic; all original geometry/materials kept','engine':'Cycles CPU','limits':'not actual app viewport; new diagnostic lights/camera only'},indent=2))
