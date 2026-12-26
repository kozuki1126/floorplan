# Blender visual proof from actual synthetic combined GLBs only; no normal app claim.
# blender --background --factory-startup -t 2 --python render.py -- --input DIR --output NEW_DIR
import argparse,sys,hashlib,json
from pathlib import Path
import bpy
from mathutils import Vector
args=sys.argv[sys.argv.index('--')+1:];p=argparse.ArgumentParser();p.add_argument('--input',type=Path,required=True);p.add_argument('--output',type=Path,required=True);a=p.parse_args(args);a.output.mkdir(exist_ok=False)
def aim(obj,target):obj.rotation_euler=(Vector(target)-obj.location).to_track_quat('-Z','Y').to_euler()
def light(name,loc,target,energy,size):
 data=bpy.data.lights.new(name,'AREA');data.energy=energy;data.shape='DISK';data.size=size;o=bpy.data.objects.new(name,data);bpy.context.scene.collection.objects.link(o);o.location=loc;aim(o,target)
for tag in ('t120','t300'):
 bpy.ops.wm.read_factory_settings(use_empty=True)
 src=a.input/(tag+'.reference.glb');m=json.loads((a.input/(tag+'.manifest.json')).read_text());assert hashlib.sha256(src.read_bytes()).hexdigest()==m['glbSha'] and m['syntheticOnly'] and m['combinedRolesMustRemainVisible']
 bpy.ops.import_scene.gltf(filepath=str(src));scene=bpy.context.scene
 meshes=[o for o in scene.objects if o.type=='MESH'];assert len(meshes)==m['expectedMeshes']
 assert all(not o.hide_render for o in meshes)
 # GLTF world x,y,z -> Blender x,-z,y. All roles remain visible; no synthetic base or extra geometry.
 camera=bpy.data.cameras.new('ProofCamera');camera.type='ORTHO';o=bpy.data.objects.new('ProofCamera',camera);scene.collection.objects.link(o);scene.camera=o
 light('Key',(5,-13,7),(5,-8,1),1600,6);light('Fill',(1,-5,5),(5,-8,1),1100,5)
 if scene.world is None:scene.world=bpy.data.worlds.new('ProofWorld')
 scene.world.color=(.22,.22,.22)
 scene.render.engine='CYCLES';scene.cycles.samples=32;scene.cycles.use_denoising=False;scene.render.threads_mode='FIXED';scene.render.threads=2
 scene.view_settings.view_transform='AgX';scene.render.resolution_percentage=100;scene.render.image_settings.file_format='PNG'
 for label,loc,target,scale,w,h in (
  ('overview',(10,-18,6),(6,-8,1.3),13.5,1200,700),
  ('jamb',(8,-12,3.2),(5.2,-8,1.25),4.6,1000,800)):
  o.location=loc;aim(o,target);camera.ortho_scale=scale;scene.render.resolution_x=w;scene.render.resolution_y=h
  dst=a.output/(tag+'-'+label+'.png');scene.render.filepath=str(dst);bpy.ops.render.render(write_still=True);assert dst.is_file()
 print(tag,src,m['glbSha'],len(meshes),'both roles unchanged')
