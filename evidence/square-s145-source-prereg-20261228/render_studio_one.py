"""Future single actual source camera for closed MBKH-5ME reference only.
Run after strict raw PASS and separate root grant. No source/model writes.
"""
import bpy,sys,json,hashlib
from pathlib import Path
from mathutils import Vector
from bpy_extras.object_utils import world_to_camera_view
a=sys.argv[sys.argv.index('--')+1:];assert len(a)==4
view,src,receipt,out=a;assert view in ('front','rear')
src=Path(src);rec=Path(receipt);out=Path(out);assert not out.exists()and not out.with_suffix('.json').exists()
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
raw=json.loads(rec.read_text());assert raw['terminal']=='PASS_RAW_SQUARE_S145_OFF_EXTERIOR_REFERENCE_ONLY_NOT_VISUAL_OR_ADOPTED'
near=next(x for x in raw['records']if x['lod']=='near');assert near['actualGLBSHA']==sha(src)and near['actualTriangleCount']==636 and near['actualDraws']==5
bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath=str(src));s=bpy.context.scene
objs=[o for o in s.objects if o.type=='MESH'];assert len(objs)==5
for o in objs:o.data.calc_loop_triangles()
assert sum(len(o.data.loop_triangles)for o in objs)==636
def geom_sig():
 return [(o.name,tuple(v for r in o.matrix_world for v in r),[(tuple(v.co),tuple(v.normal))for v in o.data.vertices],[tuple(p.vertices)for p in o.data.polygons],[tuple(m.diffuse_color)for m in o.data.materials])for o in sorted(objs,key=lambda x:x.name)]
before=geom_sig();sourceSHA=sha(src);target=(0,0,.03175);eyes={'front':(-.23,-.32,.20),'rear':(.16,.18,.30)}
cam=bpy.data.cameras.new('Fixed_source_view');co=bpy.data.objects.new('Fixed_source_view',cam);s.collection.objects.link(co);co.location=eyes[view];co.rotation_euler=(Vector(target)-co.location).to_track_quat('-Z','Y').to_euler();cam.type='ORTHO';cam.ortho_scale=.24;s.camera=co
def area(name,xyz,power,size,color):
 d=bpy.data.lights.new(name,'AREA');d.energy=power;d.shape='DISK';d.size=size;d.color=color;o=bpy.data.objects.new(name,d);s.collection.objects.link(o);o.location=xyz;o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler()
area('Fixed_key',(-.18,-.23,.27),2.5,.18,(1.,1.,1.));area('Fixed_fill',(.22,-.08,.19),1.2,.16,(1.,1.,1.));area('Fixed_rim',(0,.24,.29),.7,.14,(1.,1.,1.))
m=bpy.data.materials.new('Studio_gray_not_asset');m.use_nodes=True;b=m.node_tree.nodes.get('Principled BSDF');b.inputs['Base Color'].default_value=(.28,.28,.28,1);b.inputs['Roughness'].default_value=.75
bpy.ops.mesh.primitive_plane_add(size=20,location=(0,0,-.0001));bpy.context.object.data.materials.append(m)
s.world=bpy.data.worlds.new('Studio_neutral_fixed');s.world.use_nodes=True;b=s.world.node_tree.nodes.get('Background');b.inputs['Color'].default_value=(.32,.32,.32,1);b.inputs['Strength'].default_value=.30
s.render.engine='CYCLES';s.cycles.device='CPU';s.cycles.samples=64;s.cycles.seed=145;s.cycles.use_adaptive_sampling=False;s.cycles.use_denoising=False
s.render.threads_mode='FIXED';s.render.threads=1;s.render.resolution_x=640;s.render.resolution_y=640;s.render.resolution_percentage=100
s.view_settings.view_transform='AgX';s.view_settings.look='None';s.view_settings.exposure=0;s.view_settings.gamma=1
s.render.image_settings.file_format='PNG';s.render.image_settings.color_mode='RGBA';s.render.filepath=str(out)
bpy.context.view_layer.update();vs=[world_to_camera_view(s,co,o.matrix_world@v.co)for o in objs for v in o.data.vertices];assert all(q.z>0 for q in vs)
marg=[min(q.x for q in vs)*640,(1-max(q.y for q in vs))*640,(1-max(q.x for q in vs))*640,min(q.y for q in vs)*640]
expect={'front':[124.34472688,159.33383407,124.34472688,163.75151842],'rear':[116.75637005,181.10319842,116.75637005,117.40929941]}
assert min(marg)>=64 and all(abs(a-b)<.05 for a,b in zip(marg,expect[view])),marg
assert geom_sig()==before
bpy.ops.render.render(write_still=True);assert out.exists()and sha(src)==sourceSHA and geom_sig()==before
out.with_suffix('.json').write_text(json.dumps(dict(terminal='SQUARE_S145_SINGLE_SOURCE_STUDIO_VISUAL_REVIEW_REQUIRED',view=view,sourceGLBSHA256=sourceSHA,sourceRawReceiptSHA256=sha(rec),outputSHA256=sha(out),camera=eyes[view],target=target,orthographicScale=.24,marginsPx=marg,resolution=[640,640],samples=64,seed=145,render='Cycles CPU1 AgX denoiseOFF',scope='current Japanese S145 OFF exterior silhouette; source subdimensions/finish/operation/mount unverified'),indent=2)+'\n')
