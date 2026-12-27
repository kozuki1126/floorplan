"""Fixed independent Blender studio diagnostic. No source geometry/material or raw GLB edits."""
import bpy,sys,pathlib,json,hashlib
from mathutils import Vector
def hashbytes(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def digest(x):return hashlib.sha256(json.dumps(x,sort_keys=True,separators=(',',':')).encode()).hexdigest()
args=sys.argv[sys.argv.index('--')+1:];out=pathlib.Path(args[0]);old=pathlib.Path(args[1]);assert not out.exists() and out.resolve().is_relative_to(pathlib.Path('/tmp'));out.mkdir()
assert hashbytes(old)=='9648edb2aceaef5bb874e7bd465b2c5066cd048f3f9eb9f46534c7d9cc7597bb'
source=pathlib.Path(bpy.data.filepath);assert source.is_file() and source.name.endswith('-near.blend')
ID='storeexpress-61-829-91-1-white-flat-open-w900-h900-reference'
scene=bpy.context.scene
asset=[o for o in scene.objects if o.get('assetId')==ID];assert len(asset)==5 and all(o.type=='MESH' for o in asset)
def fp():
 rows=[]
 for o in sorted(asset,key=lambda x:x.name):
  mats=[]
  for m in o.data.materials:
   bs=m.node_tree.nodes.get('Principled BSDF');mats.append({'name':m.name,'baseColor':list(bs.inputs['Base Color'].default_value),'metal':bs.inputs['Metallic'].default_value,'rough':bs.inputs['Roughness'].default_value,'nodes':sorted((n.name,n.bl_idname)for n in m.node_tree.nodes),'links':sorted((l.from_node.name,l.from_socket.name,l.to_node.name,l.to_socket.name)for l in m.node_tree.links)})
  rows.append({'name':o.name,'matrix':[list(x)for x in o.matrix_world],'hide_render':o.hide_render,'vertices':[list(v.co)for v in o.data.vertices],'faces':[list(p.vertices)for p in o.data.polygons],'mats':mats})
 return digest(rows)
base=fp()
assert hashbytes(source)=='47047cd0a9ea69c2b8ec4ec70c6955ffa32f6372af4d3543657314de7362d56a' and base=='6f6271288176df71b8026547ab78d030ece23124f485a4870736c552115049fd'
# Only diagnostic stage floor/camera/lights. No model object is changed; no new .blend save.
bpy.ops.mesh.primitive_plane_add(size=200,location=(0,0,-.0008));floor=bpy.context.object;floor.name='DIAGNOSTIC_FLOOR_ONLY'
m=bpy.data.materials.new('Studio gray floor only');m.use_nodes=True;bs=m.node_tree.nodes.get('Principled BSDF');bs.inputs['Base Color'].default_value=(.24,.26,.28,1);bs.inputs['Roughness'].default_value=.82;floor.data.materials.append(m)
world=bpy.data.worlds.new('Independent neutral studio');scene.world=world;world.use_nodes=True;w=world.node_tree.nodes.get('Background');w.inputs['Color'].default_value=(.72,.77,.86,1);w.inputs['Strength'].default_value=.35
def area(name,loc,power,size):
 data=bpy.data.lights.new(name,'AREA');data.energy=power;data.shape='DISK';data.size=size;o=bpy.data.objects.new(name,data);scene.collection.objects.link(o);o.location=loc;o.rotation_euler=(Vector((0,0,.5))-o.location).to_track_quat('-Z','Y').to_euler();return o
lights=[area('Studio key',(-2,-3,4),700,3),area('Studio fill',(2,2,3),400,2.5),area('Studio top',(0,0,4),300,2)]
camdata=bpy.data.cameras.new('Fixed orthographic diagnostic');camdata.type='ORTHO';cam=bpy.data.objects.new('Fixed orthographic diagnostic',camdata);scene.collection.objects.link(cam);scene.camera=cam
scene.render.engine='CYCLES';scene.cycles.device='CPU';scene.cycles.samples=24;scene.cycles.use_denoising=False;scene.render.threads_mode='FIXED';scene.render.threads=1
scene.render.resolution_x=768;scene.render.resolution_y=768;scene.render.resolution_percentage=100
scene.render.image_settings.file_format='PNG';scene.render.image_settings.color_mode='RGB'
scene.view_settings.view_transform='AgX';scene.view_settings.exposure=0;scene.view_settings.gamma=1

# Only samples changes; settings inherited unchanged from the frozen studio.
loc=(1.5,-2.4,1.45);target=(0,0,.45);scale=1.55
cam.location=loc;cam.rotation_euler=(Vector(target)-cam.location).to_track_quat('-Z','Y').to_euler();camdata.ortho_scale=scale
def stage():
 return {'cameraMatrix':[list(x)for x in cam.matrix_world],'cameraLocation':list(cam.location),'cameraRotation':list(cam.rotation_euler),'orthographicScale':camdata.ortho_scale,'lights':[{'name':o.name,'loc':list(o.location),'rotation':list(o.rotation_euler),'energy':o.data.energy,'size':o.data.size,'shape':o.data.shape}for o in lights],'worldColor':list(w.inputs['Color'].default_value),'worldStrength':w.inputs['Strength'].default_value,'floorMatrix':[list(x)for x in floor.matrix_world],'floorColor':list(bs.inputs['Base Color'].default_value),'floorRoughness':bs.inputs['Roughness'].default_value,'resolution':[scene.render.resolution_x,scene.render.resolution_y,scene.render.resolution_percentage],'depth':scene.render.image_settings.color_depth,'view':[scene.view_settings.view_transform,scene.view_settings.look,scene.view_settings.exposure,scene.view_settings.gamma],'seed':scene.cycles.seed,'animatedSeed':scene.cycles.use_animated_seed,'adaptive':scene.cycles.use_adaptive_sampling,'adaptiveThreshold':scene.cycles.adaptive_threshold,'denoise':scene.cycles.use_denoising,'frame':scene.frame_current,'threads':scene.render.threads,'backend':scene.cycles.device,'blender':bpy.app.version_string}
bpy.context.view_layer.update()
frozen=stage();assert not frozen['denoise'] and frozen['seed']==0 and not frozen['animatedSeed']
r={'terminal':'HOLD','sourceSHA':hashbytes(source),'assetFingerprint':base,'stage':frozen,'stageSHA':digest(frozen),'previousImageSHA':hashbytes(old),'arms':[],'scope':'fixed staff-oblique only; samples changed 24/64/24; no denoise, geometry/material/lighting/camera change or visual PASS'}
def persist():(out/'receipt.json').write_text(json.dumps(r,indent=2)+'\n')
try:
 for name,spp in [('A0',24),('B',64),('A1',24)]:
  assert fp()==base and stage()==frozen
  scene.cycles.samples=spp
  p=out/(name+'.png');scene.render.filepath=str(p);bpy.ops.render.render(write_still=True)
  assert p.is_file() and p.stat().st_size>0
  assert fp()==base and stage()==frozen and scene.cycles.samples==spp
  r['arms'].append({'name':name,'samples':spp,'sha256':hashbytes(p),'bytes':p.stat().st_size});persist()
  if name=='A0':
   # No replay drift tolerance; if this exact historical anchor fails, stop not B.
   assert hashbytes(p)==hashbytes(old),'historical fixed-camera A0 raw exact mismatch; preserve HOLD'
  if name=='A1':
   assert hashbytes(p)==r['arms'][0]['sha256'],'fresh A0/A1 raw repeat mismatch; preserve HOLD'
 r['terminal']='W900_SAMPLING_ONLY_RAW_TRIPLET_READY_FOR_VISUAL_REVIEW'
finally:persist()
assert r['terminal'].endswith('VISUAL_REVIEW')
