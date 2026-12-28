"""YORU authored custom reference: fixed source studio only after raw gate and CPU grant."""
import bpy,sys,json,hashlib,math
from pathlib import Path
from mathutils import Vector
from bpy_extras.object_utils import world_to_camera_view
a=sys.argv[sys.argv.index('--')+1:];assert len(a)==4
view,glb,receipt,out=a;assert view in ('customer','staff');glb,rec,out=map(Path,(glb,receipt,out));assert not out.exists()and not out.with_suffix('.json').exists()
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
raw=json.loads(rec.read_text());assert raw['terminal']=='PASS_RAW_YORU_CUSTOM_COUNTER_CONCEPT_ONLY_NOT_VISUAL_NOT_PLACED'
near=next(x for x in raw['results']if x['lod']=='near')
assert near['sha256']==sha(glb) and near['triangles']==144 and near['draws']==3 and near['components']==8 and near['rayCount']==62 and len(near['texture'])==2 and all(x['RGBExact'] for x in near['texture'].values())
assert near['registered'] is near['nativePlaced'] is near['supportVerified'] is near['operationVerified'] is near['installationVerified'] is False and near['sku'] is near['price'] is None
bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath=str(glb));s=bpy.context.scene
objs=[o for o in s.objects if o.type=='MESH'];assert len(objs)==3
def signature():
 return [(o.name,tuple(v for r in o.matrix_world for v in r),[(tuple(v.co),tuple(v.normal))for v in o.data.vertices],[tuple(p.vertices)for p in o.data.polygons],[(u.name,[tuple(x.uv)for x in u.data])for u in o.data.uv_layers],tuple(m.name for m in o.data.materials))for o in sorted(objs,key=lambda x:x.name)]
bpy.context.view_layer.update()
for o in objs:o.data.calc_loop_triangles()
assert sum(len(o.data.loop_triangles)for o in objs)==144
assert set(m.name for o in objs for m in o.data.materials)=={'wood_top_original','wood_support_original','top_splice_reference'}
vs=[o.matrix_world@v.co for o in objs for v in o.data.vertices]
actual=[[min(p[k]for p in vs)*1000 for k in range(3)],[max(p[k]for p in vs)*1000 for k in range(3)]];want=[[-1650,-300,0],[1650,300,900]];assert all(abs(a-b)<.1 for p,q in zip(actual,want)for a,b in zip(p,q))
before=signature();gsha=sha(glb);target=(0,0,.47);eyes={'customer':(3.4,6.4,2.0),'staff':(-3.4,-6.4,2.0)}
cam=bpy.data.cameras.new('Fixed_source_view');co=bpy.data.objects.new('Fixed_source_view',cam);s.collection.objects.link(co);co.location=eyes[view];co.rotation_euler=(Vector(target)-co.location).to_track_quat('-Z','Y').to_euler();cam.type='PERSP';cam.lens=45;cam.sensor_width=36;cam.sensor_fit='HORIZONTAL';s.camera=co
def area(name,xyz,power,size):
 d=bpy.data.lights.new(name,'AREA');d.energy=power;d.shape='DISK';d.size=size;d.color=(1,1,1);o=bpy.data.objects.new(name,d);s.collection.objects.link(o);o.location=xyz;o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler()
# Fixed neutral studio, both sides receive soft diffuse light; not actual shop lighting.
area('Fixed_customer_key',(0,3.8,3.5),280,3.2);area('Fixed_staff_key',(0,-3.8,3.5),280,3.2);area('Fixed_top_fill',(-3.5,0,3.8),170,2.5)
m=bpy.data.materials.new('Studio_gray_not_asset');m.use_nodes=True;bs=m.node_tree.nodes.get('Principled BSDF');bs.inputs['Base Color'].default_value=(.18,.18,.18,1);bs.inputs['Roughness'].default_value=.75
bpy.ops.mesh.primitive_plane_add(size=200,location=(0,0,-.001));bpy.context.object.data.materials.append(m)
s.world=bpy.data.worlds.new('Studio_neutral_fixed');s.world.use_nodes=True;bg=s.world.node_tree.nodes.get('Background');bg.inputs['Color'].default_value=(.32,.32,.32,1);bg.inputs['Strength'].default_value=.25
s.render.engine='CYCLES';s.cycles.device='CPU';s.cycles.samples=32;s.cycles.seed=3300600;s.cycles.use_adaptive_sampling=False;s.cycles.use_denoising=False;s.render.threads_mode='FIXED';s.render.threads=1
s.render.resolution_x=640;s.render.resolution_y=360;s.render.resolution_percentage=100;s.view_settings.view_transform='AgX';s.view_settings.look='None';s.view_settings.exposure=0;s.view_settings.gamma=1
s.render.image_settings.file_format='PNG';s.render.image_settings.color_mode='RGBA';s.render.filepath=str(out)
bpy.context.view_layer.update();pr=[world_to_camera_view(s,co,o.matrix_world@v.co)for o in objs for v in o.data.vertices];assert all(q.z>0 for q in pr)
marg=[min(q.x for q in pr)*640,(1-max(q.y for q in pr))*360,(1-max(q.x for q in pr))*640,min(q.y for q in pr)*360];assert min(marg)>=32,marg
assert signature()==before;bpy.ops.render.render(write_still=True);assert out.exists()and sha(glb)==gsha and signature()==before
out.with_suffix('.json').write_text(json.dumps(dict(terminal='YORU_CUSTOM_COUNTER_FIXED_STUDIO_VISUAL_REVIEW_PENDING',view=view,sourceGLBSHA256=gsha,sourceRawReceiptSHA256=sha(rec),outputSHA256=sha(out),sourceTextureDecodedRGBExact=True,actualTriangleCount=144,actualImportedBBoxMm=actual,sourceGeometryUnchanged=True,camera=eyes[view],target=target,lensMm=45,sensorMm=36,marginsPx=marg,resolution=[640,360],samples=32,seed=3300600,render='Cycles CPU1 AgX denoiseOFF',scope='authored custom showroom reference only, not SKU/actual finish, no support/operation/installation/price/placement claim'),indent=2)+'\n')
print('YORU_CUSTOM_COUNTER_STUDIO_CAPTURE_ONLY',view,sha(out),flush=True)
