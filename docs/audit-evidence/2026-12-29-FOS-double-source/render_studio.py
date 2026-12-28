#!/usr/bin/env python3
"""FOS double exact Near RAW PASS gated fixed studio. Two illustrative views only."""
import bpy,sys,json,hashlib,time,math
from pathlib import Path
from mathutils import Vector
from bpy_extras.object_utils import world_to_camera_view
args=sys.argv[sys.argv.index('--')+1:];assert len(args)==2
rawdir=Path(args[0]).resolve();out=Path(args[1]).resolve()
receipt=json.loads((rawdir/'raw-independent-receipt.json').read_text())
assert receipt['terminal']=='FOS_DOUBLE_9999_8181rk1512_RAW_REFERENCE_PASS_ONLY'
assert receipt['sourceSKU']=='9999-8181rk1512' and receipt['nominalMm']==[1200,880,1500]
assert receipt['sourcePlateMm']=={'upper':[1190,360],'base':[1190,410]}
raw=rawdir/'fos-double-near.glb'
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
pin=sha(raw);assert pin==receipt['lods']['near']['sha256']
out.mkdir(parents=True,exist_ok=False)
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
bpy.ops.import_scene.gltf(filepath=str(raw))
model=sorted((o for o in scene.objects if o.type=='MESH'),key=lambda o:o.name)
assert len(model)==5
roles={o.get('role') for o in model}
assert roles=={'frame','panel','deck','bracket','rail'},roles
for o in model:
 assert o.get('sourceSKU')=='9999-8181rk1512'
 assert len(o.data.materials)==1
 o.data.calc_loop_triangles()
tri=sum(len(o.data.loop_triangles) for o in model)
assert tri==receipt['lods']['near']['triangles'],(tri,receipt['lods']['near']['triangles'])
verts=[tuple(o.matrix_world@v.co) for o in model for v in o.data.vertices]
bounds=[min(v[i] for v in verts) for i in range(3)]+[max(v[i] for v in verts) for i in range(3)]
assert all(abs(a-b)<.000025 for a,b in zip(bounds,[-.6,-.44,0,.6,.44,1.5])),bounds
def snapshot():
 def mat(m):
  return {'name':m.name,'roughness':m.roughness,'metallic':m.metallic,'diffuse':list(m.diffuse_color),'nodes':[(n.name,n.type,[(s.name,list(s.default_value) if hasattr(s.default_value,'__len__') else s.default_value) for s in n.inputs if hasattr(s,'default_value') and (isinstance(s.default_value,(int,float,bool)) or hasattr(s.default_value,'__len__'))]) for n in m.node_tree.nodes] if m.use_nodes else [],'links':[(l.from_node.name,l.from_socket.name,l.to_node.name,l.to_socket.name) for l in m.node_tree.links] if m.use_nodes else []}
 return hashlib.sha256(json.dumps([{'name':o.name,'matrix':[list(v) for v in o.matrix_world],'vertices':[list(v.co) for v in o.data.vertices],'polygons':[list(p.vertices) for p in o.data.polygons],'materials':[mat(m) for m in o.data.materials]} for o in model],sort_keys=True,separators=(',',':')).encode()).hexdigest()
baseline=snapshot()
# Scene-only objects; no model material or geometry touched.
bpy.ops.mesh.primitive_plane_add(size=200,location=(0,0,-.001))
floor=bpy.context.object;floor.name='STUDIO_ONLY_floor'
fm=bpy.data.materials.new('STUDIO_ONLY_neutral_floor');fm.diffuse_color=(.24,.24,.24,1);fm.use_nodes=True
bs=fm.node_tree.nodes.get('Principled BSDF');bs.inputs['Base Color'].default_value=(.24,.24,.24,1);bs.inputs['Roughness'].default_value=.65
floor.data.materials.append(fm)
if scene.world is None:scene.world=bpy.data.worlds.new('STUDIO_ONLY_world')
scene.world.use_nodes=True;bg=scene.world.node_tree.nodes.get('Background');bg.inputs['Color'].default_value=(.55,.55,.55,1);bg.inputs['Strength'].default_value=.45
def area(name,pos,aim,energy,size):
 d=bpy.data.lights.new('STUDIO_ONLY_'+name,'AREA');d.shape='DISK';d.energy=energy;d.size=size
 ob=bpy.data.objects.new(d.name,d);scene.collection.objects.link(ob);ob.location=pos;ob.rotation_euler=(Vector(aim)-ob.location).to_track_quat('-Z','Y').to_euler()
area('key',(2.4,-2.8,3.2),(0,0,.8),145,2.1)
area('fill',(-2.5,-.6,2.1),(0,0,.8),90,1.7)
area('rear',(-.3,2.5,2.8),(0,0,.8),105,1.8)
scene.render.engine='CYCLES';scene.cycles.device='CPU';scene.cycles.samples=48;scene.cycles.use_denoising=False;scene.cycles.use_adaptive_sampling=False;scene.cycles.seed=17
scene.render.threads_mode='FIXED';scene.render.threads=1
scene.render.resolution_x=640;scene.render.resolution_y=640;scene.render.resolution_percentage=100
scene.render.image_settings.file_format='PNG';scene.render.image_settings.color_mode='RGB';scene.render.image_settings.color_depth='8'
scene.view_settings.view_transform='AgX';scene.view_settings.look='None';scene.view_settings.exposure=0;scene.view_settings.gamma=1
camdata=bpy.data.cameras.new('STUDIO_ONLY_camera');camdata.type='ORTHO';camdata.ortho_scale=2.35;camdata.clip_start=.01;camdata.clip_end=100
cam=bpy.data.objects.new(camdata.name,camdata);scene.collection.objects.link(cam);scene.camera=cam
shots=[('front-three-quarter',(2.4,-4.1,2.15),(0,0,.76)),('double-face-side-oblique',(4.2,2.65,2.35),(0,0,.76))]
results=[]
for label,eye,aim in shots:
 cam.location=eye;cam.rotation_euler=(Vector(aim)-cam.location).to_track_quat('-Z','Y').to_euler()
 bpy.context.view_layer.update()
 coords=[world_to_camera_view(scene,cam,Vector(v)) for v in verts]
 ext=[min(v.x for v in coords),min(v.y for v in coords),max(v.x for v in coords),max(v.y for v in coords)]
 assert min(v.z for v in coords)>.01 and ext[0]>=.075 and ext[1]>=.075 and ext[2]<=.925 and ext[3]<=.925,(label,ext)
 assert snapshot()==baseline and sha(raw)==pin
 png=out/(label+'.png');scene.render.filepath=str(png)
 start=time.monotonic();bpy.ops.render.render(write_still=True);elapsed=time.monotonic()-start
 assert png.is_file() and png.stat().st_size>1024
 assert snapshot()==baseline and sha(raw)==pin
 results.append({'id':label,'cameraEyeM':eye,'cameraAimM':aim,'orthographicScaleM':2.35,'projectedBounds01':ext,'elapsedS':elapsed,'png':png.name,'pngSha256':sha(png),'bytes':png.stat().st_size})
(out/'studio-receipt.json').write_text(json.dumps({'terminal':'FOS_DOUBLE_RAW_EXACT_STUDIO_RENDERED_HUMAN_REVIEW_PENDING','rawSha256':pin,'rawReceiptSha256':sha(rawdir/'raw-independent-receipt.json'),'sourceSKU':'9999-8181rk1512','triangles':tri,'roles':sorted(roles),'boundsM':bounds,'importedModelSnapshotSha256':baseline,'profile':'640x640,48spp,CPU1,seed17,AgX,no denoise,no adaptive','shots':results,'scope':'fixed illustrative studio only; no actual product equivalence/installed load/attachment/appearance certification','lightActors':'3 explicit area studio-only; energy illustrative not electrical or photometric'},indent=2)+'\n')
print('FOS_DOUBLE_STUDIO_RENDERED_HUMAN_REVIEW_PENDING')
