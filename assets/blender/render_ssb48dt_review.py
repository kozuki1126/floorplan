"""Render the independently authored display model, not manufacturer photography."""
import bpy, sys
from pathlib import Path
from mathutils import Vector
out=Path(sys.argv[sys.argv.index('--')+1]).resolve()
sc=bpy.context.scene
sc.world=bpy.data.worlds.new('ReviewWorld');sc.world.color=(.25,.25,.25)
sc.render.engine='BLENDER_EEVEE_NEXT'
sc.view_settings.exposure=-.65
# Studio-only support surface, not exported/modeled asset geometry.
bpy.ops.mesh.primitive_plane_add(size=200, location=(0,0,-.003))
floor=bpy.context.object;floor.name='Review floor (excluded from GLB)'
m=bpy.data.materials.new('Neutral studio floor');m.diffuse_color=(.22,.23,.24,1);floor.data.materials.append(m)
def aim(ob,target):
    ob.rotation_euler=(Vector(target)-ob.location).to_track_quat('-Z','Y').to_euler()
bpy.ops.object.camera_add(location=(2.1,-3.4,1.9))
cam=bpy.context.object;aim(cam,(0,0,.71));cam.data.type='ORTHO';cam.data.ortho_scale=1.78;sc.camera=cam
for name,loc,power,size in [('Key',(.8,-3,3.3),500, 2),('Fill',(-2.0,-1.4,1.5),140,1.8),('Rim',(1.6,1.3,2.8),350,1.6)]:
    bpy.ops.object.light_add(type='AREA',location=loc);ob=bpy.context.object;ob.name=name;ob.data.energy=power;ob.data.shape='DISK';ob.data.size=size;aim(ob,(0,0,.71))
sc.render.resolution_x=800;sc.render.resolution_y=800;sc.render.resolution_percentage=100
sc.render.image_settings.file_format='PNG';sc.render.filepath=str(out)
bpy.ops.render.render(write_still=True)
