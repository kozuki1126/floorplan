import bpy,math,json
from pathlib import Path
from mathutils import Vector
p=Path('/tmp/floorplan-20261223/1405/catalog-retry/export.glb');out=Path('/tmp/floorplan-20261223/1405/blender-export')
bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath=str(p))
ids={'tanico-tre-pr-150','tanico-tre-wt180nb','maruzen-m822e'}
roots=[obj for obj in bpy.data.objects if obj.get('importedAssetVerifiedPresetId') in ids]
print('roots',[(o.name,o.get('importedAssetVerifiedPresetId')) for o in roots],flush=True);assert len(roots)==3
keep=set()
def walk(o):
 keep.add(o)
 for c in o.children:walk(c)
for root in roots:walk(root)
for o in list(bpy.data.objects):
 if o not in keep:o.hide_render=True
pts=[o.matrix_world @ Vector(v) for o in keep if o.type=='MESH' for v in o.bound_box]
mi=Vector([min(v[k] for v in pts) for k in range(3)]);ma=Vector([max(v[k] for v in pts) for k in range(3)]);center=(mi+ma)/2
# Keep placements exactly as exported. Only add studio plane/background, no changes to model geometry/material.
s=bpy.context.scene;s.render.engine='CYCLES';s.cycles.device='CPU';s.cycles.samples=24;s.cycles.use_denoising=False
s.render.resolution_x=1000;s.render.resolution_y=750;s.render.resolution_percentage=100
s.world=bpy.data.worlds.new('QA studio');s.world.use_nodes=True;s.world.node_tree.nodes['Background'].inputs[0].default_value=(0.35,0.39,0.43,1);s.world.node_tree.nodes['Background'].inputs[1].default_value=.5
bpy.ops.mesh.primitive_plane_add(size=100,location=(center.x,center.y,-.005));plane=bpy.context.object
m=bpy.data.materials.new('QA stage');m.diffuse_color=(.18,.19,.19,1);plane.data.materials.append(m)
def aim(o,t):o.rotation_euler=(Vector(t)-o.location).to_track_quat('-Z','Y').to_euler()
for name,offset,energy,size in [('Key',(2,-4,5),1200,4),('Fill',(-4,-1,3),800,4),('Rim',(1,4,4),1000,3)]:
 bpy.ops.object.light_add(type='AREA',location=center+Vector(offset));o=bpy.context.object;o.name=name;o.data.energy=energy;o.data.shape='DISK';o.data.size=size;aim(o,center)
bpy.ops.object.camera_add(location=center+Vector((5,-8,4.8)));cam=bpy.context.object;aim(cam,center);cam.data.type='ORTHO';cam.data.ortho_scale=max((ma-mi).x,(ma-mi).y)*1.55;s.camera=cam
s.render.filepath=str(out/'native-export-review.png');bpy.ops.render.render(write_still=True)
(out/'receipt.json').write_text(json.dumps({'source':str(p.name),'selectedRoots':[{'name':o.name,'preset':o.get('importedAssetVerifiedPresetId')} for o in roots],'bounds':{'min':list(mi),'max':list(ma)},'samples':24,'engine':'Cycles CPU','limits':'Diagnostic isolated export model set; camera and stage only, not actual app viewport or validated room.'},indent=2))
