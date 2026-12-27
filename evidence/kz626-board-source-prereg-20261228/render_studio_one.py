"""Single KZ626 diagnostic still after raw verification, explicit CPU grant. Not visual adoption."""
import bpy,sys,json,hashlib
from pathlib import Path
from mathutils import Vector
from bpy_extras.object_utils import world_to_camera_view
a=sys.argv[sys.argv.index('--')+1:];assert len(a)==4
view,glb,receipt,out=a;assert view in ('front','rear');glb,rec,out=map(Path,(glb,receipt,out));assert not out.exists()and not out.with_suffix('.json').exists()
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
r=json.loads(rec.read_text());assert r['terminal']=='PASS_RAW_KZ626_STANDALONE_BOARD_REFERENCE_ONLY_NOT_VISUAL_OR_ADOPTED'
near=next(x for x in r['records']if x['lod']=='near');assert near['actualGLBSHA']==sha(glb) and near['actualTriangleCount']==4468 and near['actualDraws']==4
bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath=str(glb));s=bpy.context.scene
objs=[o for o in s.objects if o.type=='MESH'];assert len(objs)==4
for o in objs:o.data.calc_loop_triangles()
assert sum(len(o.data.loop_triangles)for o in objs)==4468
def signature():
 return [(o.name,tuple(v for r in o.matrix_world for v in r),[(tuple(v.co),tuple(v.normal))for v in o.data.vertices],[tuple(p.vertices)for p in o.data.polygons],[m.material.name for m in o.material_slots])for o in sorted(objs,key=lambda x:x.name)]
before=signature();gsha=sha(glb);target=(0,0,.6);eye={'front':(1.4,-2.4,1.65),'rear':(-1.4,2.4,1.65)}[view]
def point(o,t):o.rotation_euler=(Vector(t)-o.location).to_track_quat('-Z','Y').to_euler()
cam=bpy.data.cameras.new('Fixed source study');co=bpy.data.objects.new('Fixed source study',cam);s.collection.objects.link(co);co.location=eye;point(co,target);cam.type='ORTHO';cam.ortho_scale=1.8;s.camera=co
# Fixed same-family 3-area source-study rig, not manufacturer color or photometry.
def area(name,loc,power,size):
 d=bpy.data.lights.new(name,'AREA');d.energy=power;d.size=size;o=bpy.data.objects.new(name,d);s.collection.objects.link(o);o.location=loc;point(o,target)
area('Source-study key',(2.2,-3,3),150,2.4);area('Source-study fill',(-2.4,-2.2,1.6),100,2);area('Source-study rim',(1.2,2.5,2.4),130,2.4)
m=bpy.data.materials.new('Studio matte grey not asset');m.use_nodes=True;m.node_tree.nodes.get('Principled BSDF').inputs['Base Color'].default_value=(.35,.37,.39,1);m.node_tree.nodes.get('Principled BSDF').inputs['Roughness'].default_value=.75
bpy.ops.mesh.primitive_plane_add(size=200,location=(0,0,-.001));bpy.context.object.data.materials.append(m)
s.world=bpy.data.worlds.new('Studio');s.world.use_nodes=True;bg=s.world.node_tree.nodes.get('Background');bg.inputs[0].default_value=(.46,.48,.52,1);bg.inputs[1].default_value=.4
s.render.engine='CYCLES';s.cycles.device='CPU';s.cycles.samples=64;s.cycles.seed=61535271;s.cycles.use_denoising=False;s.cycles.use_adaptive_sampling=False
s.render.threads_mode='FIXED';s.render.threads=1;s.render.resolution_x=640;s.render.resolution_y=640;s.render.resolution_percentage=100
s.view_settings.view_transform='AgX';s.view_settings.look='None';s.view_settings.exposure=-.25;s.view_settings.gamma=1
s.render.image_settings.file_format='PNG';s.render.image_settings.color_mode='RGBA';s.render.filepath=str(out)
bpy.context.view_layer.update();v=[world_to_camera_view(s,co,o.matrix_world@p.co)for o in objs for p in o.data.vertices];assert all(q.z>0 for q in v)
marg=[min(q.x for q in v)*640,(1-max(q.y for q in v))*640,(1-max(q.x for q in v))*640,min(q.y for q in v)*640]
assert min(marg)>=48 and max(abs(a-b)for a,b in zip(marg,[145.4014915,96.2753790,145.4014915,55.1864288]))<.05,marg
assert signature()==before;bpy.ops.render.render(write_still=True);assert out.exists()and sha(glb)==gsha and signature()==before
out.with_suffix('.json').write_text(json.dumps(dict(terminal='KZ626_SINGLE_SOURCE_STUDIO_VISUAL_REVIEW_REQUIRED',view=view,sourceGLBSHA256=gsha,sourceRawReceiptSHA256=sha(rec),imageSHA256=sha(out),sourceWDH=[626,876,1200],camera=eye,target=target,scale=1.8,resolution=[640,640],samples=64,seed=61535271,marginsPx=marg,render='Cycles CPU1 AgX -.25 denoise OFF',scope='One standby standalone stock body, two decks, no extra shelves; photo shows linked pair, finish/fit/operation/installation unverified'),indent=2)+'\n')
