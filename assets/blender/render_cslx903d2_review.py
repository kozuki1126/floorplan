"""Render the independently authored display model, not manufacturer photography."""
import bpy, sys
from pathlib import Path
from mathutils import Vector
out=Path(sys.argv[sys.argv.index('--')+1]).resolve()
sc=bpy.context.scene
sc.world=bpy.data.worlds.new('ReviewWorld');sc.world.color=(.25,.25,.25)
sc.render.engine='BLENDER_EEVEE_NEXT'
sc.view_settings.exposure=-0.5
def aim(ob,target):
    ob.rotation_euler=(Vector(target)-ob.location).to_track_quat('-Z','Y').to_euler()
bpy.ops.object.camera_add(location=(.8,-1.3,.45))
cam=bpy.context.object;aim(cam,(0,0,.14));cam.data.type='ORTHO';cam.data.ortho_scale=1.05;sc.camera=cam
for name,loc,power,size in [('Key',(.1,-.6,1.0),80, .65),('Fill',(-.65,-.15,.55),45,.50),('Rim',(.4,.55,.7),65,.7)]:
    bpy.ops.object.light_add(type='AREA',location=loc);ob=bpy.context.object;ob.name=name;ob.data.energy=power;ob.data.shape='DISK';ob.data.size=size;aim(ob,(0,0,.14))
sc.render.resolution_x=800;sc.render.resolution_y=800;sc.render.resolution_percentage=100
sc.render.image_settings.file_format='PNG';sc.render.filepath=str(out)
bpy.ops.render.render(write_still=True)
