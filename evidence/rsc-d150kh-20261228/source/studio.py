"""RSC-D150KH standalone OFF two fixed visual diagnostics, CPU1 only. Source actual raw pin.
blender -b -t 1 --factory-startup --python studio.py -- doors|back NEAR.glb RAW.json OUT.png
"""
import bpy,sys,json,hashlib
from pathlib import Path
from mathutils import Vector
from bpy_extras.object_utils import world_to_camera_view
a=sys.argv[sys.argv.index('--')+1:];assert len(a)==4
view,glb,rec,out=a;assert view in ('doors','back');glb,rec,out=map(Path,(glb,rec,out));assert not out.exists() and not out.with_suffix('.json').exists()
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest();GS='dfe036fb4d7de71b1fa54f4901d930d830d08e3e697fc96a77bbfb3e5c6b976d';RS='5e4f0ddf5b710b36e45ad26c8e76c6480d5d6911ac617beb3876395f9f2d93c2'
assert sha(glb)==GS and sha(rec)==RS;r=json.loads(rec.read_text());assert r['terminal']=='PASS_RAW_RSC_D150KH_NOMINAL_CLOSED_REFERENCE_ONLY_NOT_ADOPTED'
q=next(x for x in r['results']if x['lod']=='near');assert q['sha256']==GS and q['triangles']==820 and q['draws']==5 and q['off']
bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath=str(glb));s=bpy.context.scene
objs=[o for o in s.objects if o.type=='MESH'];assert len(objs)==5 and not [o for o in s.objects if o.type=='LIGHT']
for o in objs:o.data.calc_loop_triangles()
assert sum(len(o.data.loop_triangles)for o in objs)==820
mats={a.material.name:a.material for o in objs for a in o.material_slots}
assert set(mats)=={'top_light_approx','top_dark_edge_approx','white_case_approx','white_sliding_leaf_approx','round_pull_metal_approx'}
for n,m in mats.items():
 p=next(q for q in m.node_tree.nodes if q.type=='BSDF_PRINCIPLED');assert p.inputs['Emission Strength'].default_value==0 and not p.inputs['Emission Strength'].is_linked
def signature():
 return [(o.name,tuple(v for r in o.matrix_world for v in r),[(tuple(v.co),tuple(v.normal))for v in o.data.vertices],[tuple(p.vertices)for p in o.data.polygons],[m.material.name for m in o.material_slots]) for o in sorted(objs,key=lambda x:x.name)]
before=signature();target=(0.,0.,.4)
eye,expected={'doors':((2.,-3.4,1.9),[142.73108869,102.75266072,142.73108869,106.82162725]),'back':((-2.,3.4,1.9),[142.73108869,102.75266072,142.73108869,106.82162725])}[view]
def point(o):o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler()
cam=bpy.data.cameras.new('Fixed RSC OFF reference');co=bpy.data.objects.new('Fixed RSC OFF reference',cam);s.collection.objects.link(co);co.location=eye;point(co);cam.type='ORTHO';cam.ortho_scale=2.15;s.camera=co
def area(name,loc,power,size):
 d=bpy.data.lights.new(name,'AREA');d.energy=power;d.size=size;o=bpy.data.objects.new(name,d);s.collection.objects.link(o);o.location=loc;point(o)
area('External studio key',(1.2,-2.3,2.7),85,2.0);area('External studio fill',(-1.8,-1.4,1.5),45,1.8);area('External studio rim',(.6,2.2,2.2),72,2.0)
# Neutral world-only backdrop; no actual luminaire illumination and no ground-plane horizon artifact.
s.world=bpy.data.worlds.new('Neutral studio backdrop');s.world.use_nodes=True;bg=s.world.node_tree.nodes.get('Background');bg.inputs[0].default_value=(.35,.35,.35,1);bg.inputs[1].default_value=.4
s.render.engine='CYCLES';s.cycles.device='CPU';s.cycles.samples=64;s.cycles.seed=150;s.cycles.use_denoising=False;s.cycles.use_adaptive_sampling=False
s.render.threads_mode='FIXED';s.render.threads=1;s.render.resolution_x=960;s.render.resolution_y=720;s.render.resolution_percentage=100
s.view_settings.view_transform='AgX';s.view_settings.look='None';s.view_settings.exposure=-.25;s.view_settings.gamma=1
s.render.image_settings.file_format='PNG';s.render.image_settings.color_mode='RGBA';s.render.filepath=str(out)
bpy.context.view_layer.update();v=[world_to_camera_view(s,co,o.matrix_world@p.co) for o in objs for p in o.data.vertices];assert all(q.z>0 for q in v)
marg=[min(q.x for q in v)*960,(1-max(q.y for q in v))*720,(1-max(q.x for q in v))*960,min(q.y for q in v)*720]
assert min(marg)>=100 and max(abs(a-b)for a,b in zip(marg,expected))<.05,(marg,expected)
assert signature()==before;bpy.ops.render.render(write_still=True);assert out.exists() and sha(glb)==GS and sha(rec)==RS and signature()==before
out.with_suffix('.json').write_text(json.dumps(dict(terminal='RSC-D150KH_FIXED_OFF_STUDIO_VISUAL_REVIEW_REQUIRED',view=view,sourceGLBSHA256=GS,sourceRawReceiptSHA256=RS,imageSHA256=sha(out),sourceWDH=[1500,450,800],camera=eye,target=target,orthoScale=2.15,resolution=[960,720],samples=64,seed=150,marginsPx=marg,render='Cycles CPU1 AgX None -.25 denoise OFF; world-only neutral backdrop; external area lights 85/45/72W',scope='Static nominal closed reference. Door/round pull/shelf/foot/finish and rear geometry assumed family appearance, actual source photo partly open. No color calibration, operation, load, actual support, hygiene, installation, registry or fulfillment.'),indent=2)+'\n')
