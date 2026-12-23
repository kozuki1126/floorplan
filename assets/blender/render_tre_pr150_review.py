from pathlib import Path
from types import SimpleNamespace
import bpy
from mathutils import Vector
a=SimpleNamespace(out=Path('.'))
m={'assetId':'tanico-tre-pr-150'}
bpy.ops.wm.open_mainfile(filepath=str((a.out/(m['assetId']+'.blend')).resolve()))
sc=bpy.context.scene
sc.render.engine='CYCLES';sc.cycles.samples=64;sc.cycles.use_denoising=False;sc.cycles.device='CPU'
sc.view_settings.exposure=-0.6;sc.render.resolution_x=900;sc.render.resolution_y=850;sc.render.resolution_percentage=100
sc.world=bpy.data.worlds.new('Studio');sc.world.use_nodes=True;sc.world.node_tree.nodes.get('Background').inputs[0].default_value=(.35,.39,.43,1);sc.world.node_tree.nodes.get('Background').inputs[1].default_value=.5
def aim(o,target):o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler()
def light(name,pos,energy,size):
    bpy.ops.object.light_add(type='AREA',location=pos);o=bpy.context.object;o.name=name;o.data.energy=energy;o.data.shape='DISK';o.data.size=size;aim(o,(0,0,.9))
light('Key',(2,-3,3.6),600,3);light('Fill',(-3,-1,2.5),500,3);light('Rim',(0,2,3),500,2)
bpy.ops.mesh.primitive_plane_add(size=200,location=(0,0,-.004));o=bpy.context.object
floor=bpy.data.materials.new('Backdrop');floor.diffuse_color=(.18,.20,.22,1);o.data.materials.append(floor)
bpy.ops.object.camera_add(location=(3,-4,2.6));cam=bpy.context.object;aim(cam,(0,0,.9));cam.data.type='ORTHO';cam.data.ortho_scale=2.65;sc.camera=cam
sc.render.filepath=str((a.out/'studio.png').resolve());bpy.ops.render.render(write_still=True)
