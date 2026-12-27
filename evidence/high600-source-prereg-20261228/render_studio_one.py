"""One independent studio view after raw technical PASS and explicit CPU1 grant."""
import bpy,sys,json,hashlib
from pathlib import Path
from mathutils import Vector
from bpy_extras.object_utils import world_to_camera_view
a=sys.argv[sys.argv.index('--')+1:];assert len(a)==4
view,glb,receipt,out=a;assert view in ('staff','customer');glb,rec,out=map(Path,(glb,receipt,out));assert not out.exists()and not out.with_suffix('.json').exists()
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
raw=json.loads(rec.read_text());assert raw['terminal']=='PASS_RAW_HIGH600_EMPTY_REFERENCE_ONLY_NOT_VISUAL_OR_ADOPTED'
near=next(x for x in raw['records']if x['lod']=='near');assert near['actualGLBSHA']==sha(glb) and near['actualTriangleCount']==256 and near['actualDraws']==2 and near['texture']['decodedRGBExact']
bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath=str(glb));s=bpy.context.scene
objs=[o for o in s.objects if o.type=='MESH'];assert len(objs)==2
for o in objs:o.data.calc_loop_triangles()
assert sum(len(o.data.loop_triangles)for o in objs)==256
def signature():
 return [(o.name,tuple(v for r in o.matrix_world for v in r),[(tuple(v.co),tuple(v.normal))for v in o.data.vertices],[tuple(p.vertices)for p in o.data.polygons],[(u.name,[tuple(x.uv)for x in u.data])for u in o.data.uv_layers])for o in sorted(objs,key=lambda x:x.name)]
before=signature();gsha=sha(glb);target=(0,0,.506);eyes={'staff':(-1.2,-2.4,1.5),'customer':(1.2,2.4,1.5)}
cam=bpy.data.cameras.new('Fixed_source_view');co=bpy.data.objects.new('Fixed_source_view',cam);s.collection.objects.link(co);co.location=eyes[view];co.rotation_euler=(Vector(target)-co.location).to_track_quat('-Z','Y').to_euler();cam.type='ORTHO';cam.ortho_scale=1.65;s.camera=co
def area(name,xyz,power,size,color):
 d=bpy.data.lights.new(name,'AREA');d.energy=power;d.shape='DISK';d.size=size;d.color=color;o=bpy.data.objects.new(name,d);s.collection.objects.link(o);o.location=xyz;o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler()
# Fixed neutral diffuse studio, intentionally less than earlier overbright cabinet rig.
area('Fixed_key',(-1.4,-1.5,2.1),120,1.4,(1.,1.,1.));area('Fixed_fill',(1.5,-.5,1.5),70,1.3,(1.,1.,1.));area('Fixed_rim',(0,1.5,2.),45,1.2,(1.,1.,1.))
m=bpy.data.materials.new('Studio_gray_not_asset');m.use_nodes=True;bs=m.node_tree.nodes.get('Principled BSDF');bs.inputs['Base Color'].default_value=(.18,.18,.18,1);bs.inputs['Roughness'].default_value=.75
bpy.ops.mesh.primitive_plane_add(size=200,location=(0,0,-.001));bpy.context.object.data.materials.append(m)
s.world=bpy.data.worlds.new('Studio_neutral_fixed');s.world.use_nodes=True;bg=s.world.node_tree.nodes.get('Background');bg.inputs['Color'].default_value=(.32,.32,.32,1);bg.inputs['Strength'].default_value=.25
s.render.engine='CYCLES';s.cycles.device='CPU';s.cycles.samples=64;s.cycles.seed=828824;s.cycles.use_adaptive_sampling=False;s.cycles.use_denoising=False
s.render.threads_mode='FIXED';s.render.threads=1;s.render.resolution_x=640;s.render.resolution_y=640;s.render.resolution_percentage=100
s.view_settings.view_transform='AgX';s.view_settings.look='None';s.view_settings.exposure=0;s.view_settings.gamma=1
s.render.image_settings.file_format='PNG';s.render.image_settings.color_mode='RGBA';s.render.filepath=str(out)
bpy.context.view_layer.update();vs=[world_to_camera_view(s,co,o.matrix_world@v.co)for o in objs for v in o.data.vertices];assert all(q.z>0 for q in vs)
marg=[min(q.x for q in vs)*640,(1-max(q.y for q in vs))*640,(1-max(q.x for q in vs))*640,min(q.y for q in vs)*640]
expect=[163.8817994,81.72416195,163.8817994,83.54278382];assert min(marg)>=64 and all(abs(a-b)<.05 for a,b in zip(marg,expect)),marg
assert signature()==before;bpy.ops.render.render(write_still=True);assert out.exists()and sha(glb)==gsha and signature()==before
out.with_suffix('.json').write_text(json.dumps(dict(terminal='HIGH600_SINGLE_SOURCE_STUDIO_VISUAL_REVIEW_REQUIRED',view=view,sourceGLBSHA256=gsha,sourceRawReceiptSHA256=sha(rec),outputSHA256=sha(out),sourceTextureDecodedRGBExact=True,camera=eyes[view],target=target,orthographicScale=1.65,marginsPx=marg,resolution=[640,640],samples=64,seed=828824,render='Cycles CPU1 AgX denoiseOFF',scope='empty basic straight module; source color/finish/support/actual physical conditions unverified'),indent=2)+'\n')
