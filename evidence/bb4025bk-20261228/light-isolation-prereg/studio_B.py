"""Fixed two static studio views, CPU1, separate visual reference; no source modifications.
blender -b -t 1 --factory-startup --python studio.py -- above|grazing NEAR.glb RAW-RECEIPT.json OUTPUT.png
"""
import bpy,sys,json,hashlib
from pathlib import Path
from mathutils import Vector
from bpy_extras.object_utils import world_to_camera_view
a=sys.argv[sys.argv.index('--')+1:];assert len(a)==4
view,glb,rec,out=a;assert view=='above';glb,rec,out=map(Path,(glb,rec,out));assert not out.exists() and not out.with_suffix('.json').exists()
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
assert sha(rec)=='980846554a606fe41ca624b7cb96485f8d17257ddbe44bf45c2d77a0d2fe3b6c'
gsha=sha(glb);assert gsha=='99382f68c9e5296be0cbc3b1640111c010b43cae3698ed47795461ff10c487f2'
r=json.loads(rec.read_text());assert r['terminal']=='PASS_RAW_BB4025BK_NOMINAL_EXTERNAL_APPROX_ONLY_NOT_VISUAL_OR_ADOPTED'
n=next(q for q in r['results'] if q['lod']=='near');assert n['sha256']==gsha and n['triangles']==576 and n['draws']==2
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(glb));s=bpy.context.scene
objs=[o for o in s.objects if o.type=='MESH'];assert objs
for o in objs:o.data.calc_loop_triangles()
assert sum(len(o.data.loop_triangles) for o in objs)==576
roles={x.material.name for o in objs for x in o.material_slots};assert roles=={'woven_pp_floor_approx','woven_pp_wall_approx'}
def signature():
 return [(o.name,tuple(v for r in o.matrix_world for v in r),[(tuple(v.co),tuple(v.normal))for v in o.data.vertices],[tuple(p.vertices) for p in o.data.polygons],[(uv.name,[tuple(q.uv) for q in uv.data]) for uv in o.data.uv_layers],[m.material.name for m in o.material_slots])for o in sorted(objs,key=lambda x:x.name)]
before=signature()
target=(0,0,.0175);eye,scale,expected={'above':((.47,-.62,.60),.56,[59.835498716999,159.611847009298,59.835498716999,171.400925762141]),'grazing':((.35,-.72,.20),.50,[27.60650196724,243.697906789982,27.60650196724,249.493073984722])}[view]
def aim(o):o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler()
cam=bpy.data.cameras.new('Fixed nominal reference');co=bpy.data.objects.new('Fixed nominal reference',cam);s.collection.objects.link(co);co.location=eye;aim(co);cam.type='ORTHO';cam.ortho_scale=scale;s.camera=co
def area(name,loc,power,size):
 d=bpy.data.lights.new(name,'AREA');d.energy=power/8;d.size=size;o=bpy.data.objects.new(name,d);s.collection.objects.link(o);o.location=loc;aim(o)
area('key',(-.5,-.6,.8),120,.5);area('fill',(.6,-.15,.4),60,.6);area('rim',(.2,.5,.7),70,.45)
m=bpy.data.materials.new('Studio matte grey not asset');m.use_nodes=True;n=m.node_tree.nodes.get('Principled BSDF');n.inputs['Base Color'].default_value=(.35,.35,.35,1);n.inputs['Roughness'].default_value=.75
bpy.ops.mesh.primitive_plane_add(size=200,location=(0,0,-.0002));bpy.context.object.data.materials.append(m)
s.world=bpy.data.worlds.new('Studio');s.world.use_nodes=True;bg=s.world.node_tree.nodes.get('Background');bg.inputs[0].default_value=(.5,.5,.5,1);bg.inputs[1].default_value=.25
s.render.engine='CYCLES';s.cycles.device='CPU';s.cycles.samples=64;s.cycles.seed=25035;s.cycles.use_denoising=False;s.cycles.use_adaptive_sampling=False
s.render.threads_mode='FIXED';s.render.threads=1;s.render.resolution_x=640;s.render.resolution_y=640;s.render.resolution_percentage=100
s.view_settings.view_transform='AgX';s.view_settings.look='AgX - Medium High Contrast';s.view_settings.exposure=0;s.view_settings.gamma=1
s.render.image_settings.file_format='PNG';s.render.image_settings.color_mode='RGBA';s.render.filepath=str(out)
bpy.context.view_layer.update();v=[world_to_camera_view(s,co,o.matrix_world@p.co) for o in objs for p in o.data.vertices];assert all(q.z>0 for q in v)
margin=[min(q.x for q in v)*640,(1-max(q.y for q in v))*640,(1-max(q.x for q in v))*640,min(q.y for q in v)*640]
assert min(margin)>=25 and max(abs(a-b) for a,b in zip(margin,expected))<.05,(margin,expected)
assert signature()==before
bpy.ops.render.render(write_still=True)
assert out.exists() and sha(glb)==gsha and signature()==before
out.with_suffix('.json').write_text(json.dumps(dict(terminal='BB4025BK_AREA_LIGHT_FACTOR_0125_VISUAL_REVIEW_REQUIRED',areaRigFactor=.125,areaRigWatts=[15,7.5,8.75],worldStrength=.25,view=view,sourceGLBSHA256=gsha,sourceRawReceiptSHA256=sha(rec),imageSHA256=sha(out),sourceWDH=[400,250,35],camera=eye,target=target,orthoScale=scale,resolution=[640,640],samples=64,seed=25035,marginsPx=margin,render='Cycles CPU1 AgX Medium High Contrast exposure0 denoise OFF',roles=sorted(roles),scope='Empty isolated nominal exterior, authored approximate shape, color and weave; no food, support, hygiene, placement or registry.'),indent=2)+'\n')
