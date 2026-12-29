import bpy,sys,pathlib,math
from mathutils import Vector
args=sys.argv[sys.argv.index('--')+1:]; path=pathlib.Path(args[0]); out=pathlib.Path(args[1]);out.mkdir(exist_ok=True)
bpy.ops.wm.open_mainfile(filepath=str(path));s=bpy.context.scene
s.render.engine='CYCLES';s.cycles.device='CPU';s.cycles.samples=24;s.cycles.use_denoising=False;s.render.threads_mode='FIXED';s.render.threads=1
s.render.resolution_x=560;s.render.resolution_y=560;s.render.resolution_percentage=100;s.render.image_settings.file_format='PNG'
s.world.use_nodes=True;s.world.node_tree.nodes['Background'].inputs[0].default_value=(.38,.38,.38,1);s.world.node_tree.nodes['Background'].inputs[1].default_value=.35
s.view_settings.view_transform='AgX'
bpy.ops.mesh.primitive_plane_add(size=200,location=(0,0,-.001));floor=bpy.context.object;m=bpy.data.materials.new('studio floor');m.diffuse_color=(.20,.22,.24,1);m.use_nodes=True;m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value=(.20,.22,.24,1);m.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value=.55;floor.data.materials.append(m)
def point(ob,p):ob.rotation_euler=(Vector(p)-ob.location).to_track_quat('-Z','Y').to_euler()
for n,p,power,size in [('soft key',(-1.7,-2,2.0),160,2.1),('fill',(1.8,-1.0,1.6),90,1.5),('rear rim',(0,1.5,1.9),130,1.8)]:
 bpy.ops.object.light_add(type='AREA',location=p);l=bpy.context.object;l.name=n;l.data.energy=power;l.data.shape='DISK';l.data.size=size;point(l,(0,0,.3))
bpy.ops.object.camera_add();cam=bpy.context.object;cam.data.type='ORTHO';cam.data.ortho_scale=.9;s.camera=cam
for n,p in [('front-oblique',(1.35,-1.8,1.02)),('rear-oblique',(-1.25,1.7,1.0))]:
 cam.location=p;point(cam,(0,0,.31));s.render.filepath=str(out/(n+'.png'));bpy.ops.render.render(write_still=True)
