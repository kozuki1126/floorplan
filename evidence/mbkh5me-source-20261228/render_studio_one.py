"""Future single actual source camera for closed MBKH-5ME reference only.
Run after strict raw PASS and separate root grant. No source/model writes.
"""
import bpy,sys,json,hashlib
from pathlib import Path
from mathutils import Vector
from bpy_extras.object_utils import world_to_camera_view
a=sys.argv[sys.argv.index('--')+1:];assert len(a)==4
view,src,receipt,out=a;assert view in ('front','oblique')
src=Path(src);rec=Path(receipt);out=Path(out);assert not out.exists()and not out.with_suffix('.json').exists()
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
raw=json.loads(rec.read_text());assert raw['terminal']=='PASS_RAW_MBK5ME_HISTORICAL_CLOSED_REFERENCE_ONLY_NOT_VISUAL_OR_ADOPTED'
near=next(x for x in raw['records']if x['lod']=='near');assert near['actualGLBSHA']==sha(src)and near['actualTriangleCount']==992 and near['actualDraws']==5
bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath=str(src));s=bpy.context.scene
objs=[o for o in s.objects if o.type=='MESH'];assert len(objs)==5
for o in objs:o.data.calc_loop_triangles()
assert sum(len(o.data.loop_triangles)for o in objs)==992
def geom_sig():
 return [(o.name,tuple(v for r in o.matrix_world for v in r),[(tuple(v.co),tuple(v.normal))for v in o.data.vertices],[tuple(p.vertices)for p in o.data.polygons],[tuple(m.diffuse_color)for m in o.data.materials])for o in sorted(objs,key=lambda x:x.name)]
before=geom_sig();sourceSHA=sha(src);target=(0,-.0175,.44);eyes={'front':(0,-2.8,1.0),'oblique':(1.45,-2.25,1.25)}
cam=bpy.data.cameras.new('Fixed_source_view');co=bpy.data.objects.new('Fixed_source_view',cam);s.collection.objects.link(co);co.location=eyes[view];co.rotation_euler=(Vector(target)-co.location).to_track_quat('-Z','Y').to_euler();cam.type='ORTHO';cam.ortho_scale=1.5;s.camera=co
def area(name,xyz,power,size,color):
 d=bpy.data.lights.new(name,'AREA');d.energy=power;d.shape='DISK';d.size=size;d.color=color;o=bpy.data.objects.new(name,d);s.collection.objects.link(o);o.location=xyz;o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler()
area('Fixed_key',(-1.25,-1.4,1.85),310,1.15,(1,.98,.94));area('Fixed_fill',(1.65,-.42,1.28),190,1.25,(.94,.97,1.));area('Fixed_rim',(0,1.2,1.75),240,1.,(1.,1.,1.))
m=bpy.data.materials.new('Studio_gray_not_asset');m.use_nodes=True;b=m.node_tree.nodes.get('Principled BSDF');b.inputs['Base Color'].default_value=(.28,.28,.28,1);b.inputs['Roughness'].default_value=.75
bpy.ops.mesh.primitive_plane_add(size=200,location=(0,0,-.001));bpy.context.object.data.materials.append(m)
s.world=bpy.data.worlds.new('Studio_neutral_fixed');s.world.use_nodes=True;b=s.world.node_tree.nodes.get('Background');b.inputs['Color'].default_value=(.32,.32,.32,1);b.inputs['Strength'].default_value=.30
s.render.engine='CYCLES';s.cycles.device='CPU';s.cycles.samples=32;s.cycles.seed=6938;s.cycles.use_adaptive_sampling=False;s.cycles.use_denoising=False
s.render.threads_mode='FIXED';s.render.threads=1;s.render.resolution_x=640;s.render.resolution_y=640;s.render.resolution_percentage=100
s.view_settings.view_transform='AgX';s.view_settings.look='None';s.view_settings.exposure=0;s.view_settings.gamma=1
s.render.image_settings.file_format='PNG';s.render.image_settings.color_mode='RGBA';s.render.filepath=str(out)
bpy.context.view_layer.update();vs=[world_to_camera_view(s,co,o.matrix_world@v.co)for o in objs for v in o.data.vertices];assert all(q.z>0 for q in vs)
marg=[min(q.x for q in vs)*640,(1-max(q.y for q in vs))*640,(1-max(q.x for q in vs))*640,min(q.y for q in vs)*640]
expect={'front':[170.6666667,100.8109658,170.6666667,110.9128128],'oblique':[105.8699819,73.2317402,97.7359262,89.2729946]}
assert min(marg)>=64 and all(abs(a-b)<.05 for a,b in zip(marg,expect[view])),marg
assert geom_sig()==before
bpy.ops.render.render(write_still=True);assert out.exists()and sha(src)==sourceSHA and geom_sig()==before
out.with_suffix('.json').write_text(json.dumps(dict(terminal='MBKH5ME_SINGLE_SOURCE_STUDIO_VISUAL_REVIEW_REQUIRED',view=view,sourceGLBSHA256=sourceSHA,sourceRawReceiptSHA256=sha(rec),outputSHA256=sha(out),camera=eyes[view],target=target,orthographicScale=1.5,marginsPx=marg,resolution=[640,640],samples=32,seed=6938,render='Cycles CPU1 AgX denoiseOFF',scope='historical fixed closed source reference; glass optical/finish/operation/installation unverified'),indent=2)+'\n')
