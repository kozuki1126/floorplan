"""ERK9937W standalone OFF two fixed visual diagnostics, CPU1 only. Source actual raw pin.
blender -b -t 1 --factory-startup --python studio.py -- wall|room NEAR.glb RAW.json OUT.png
"""
import bpy,sys,json,hashlib
from pathlib import Path
from mathutils import Vector
from bpy_extras.object_utils import world_to_camera_view
a=sys.argv[sys.argv.index('--')+1:];assert len(a)==4
view,glb,rec,out=a;assert view in ('wall','room');glb,rec,out=map(Path,(glb,rec,out));assert not out.exists() and not out.with_suffix('.json').exists()
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest();GS='6a1a3b17f58f9e15a62322ff9dcf2438162c9b493a08a3f220554fd120fb5d1a';RS='7a5381e0f876957959cb3a92e2425033eb74ca8bd12e7719f76dedec07d0c489'
assert sha(glb)==GS and sha(rec)==RS;r=json.loads(rec.read_text());assert r['terminal']=='PASS_RAW_ERK9937W_NOMINAL_OFF_BODY_AND_UNVERIFIED_STRIP_REFERENCE_ONLY'
q=next(x for x in r['results']if x['lod']=='near');assert q['sha256']==GS and q['triangles']==80 and q['draws']==5 and q['off']
bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath=str(glb));s=bpy.context.scene
objs=[o for o in s.objects if o.type=='MESH'];assert len(objs)==5 and not [o for o in s.objects if o.type=='LIGHT']
for o in objs:o.data.calc_loop_triangles()
assert sum(len(o.data.loop_triangles)for o in objs)==80
mats={a.material.name:a.material for o in objs for a in o.material_slots}
assert set(mats)=={'white_aluminium_carrier_approx','white_room_side_shield_approx','white_end_cap_approx','unverified_optical_unit_housing_approx','unverified_off_visible_strip_approx'}
for n,m in mats.items():
 p=next(q for q in m.node_tree.nodes if q.type=='BSDF_PRINCIPLED');assert p.inputs['Emission Strength'].default_value==0 and not p.inputs['Emission Strength'].is_linked
def signature():
 return [(o.name,tuple(v for r in o.matrix_world for v in r),[(tuple(v.co),tuple(v.normal))for v in o.data.vertices],[tuple(p.vertices)for p in o.data.polygons],[m.material.name for m in o.material_slots]) for o in sorted(objs,key=lambda x:x.name)]
before=signature();target=(0.,0.,.0475)
eye,expected={'wall':((.8,-1.35,-.55),[167.29648292,174.18909887,167.29648292,174.40019027]),'room':((.8,1.35,-.55),[167.29648292,174.18909887,167.29648292,185.87225134])}[view]
def point(o):o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler()
cam=bpy.data.cameras.new('Fixed ERK OFF reference');co=bpy.data.objects.new('Fixed ERK OFF reference',cam);s.collection.objects.link(co);co.location=eye;point(co);cam.type='ORTHO';cam.ortho_scale=1.65;s.camera=co
def area(name,loc,power,size):
 d=bpy.data.lights.new(name,'AREA');d.energy=power;d.size=size;o=bpy.data.objects.new(name,d);s.collection.objects.link(o);o.location=loc;point(o)
area('External studio key',(.25,-1.35,1.2),48,1.2);area('External studio underside fill',(-.6,-1.1,-.75),28,1.2);area('External studio rim',(.25,1.3,1.05),42,1.2)
# Neutral world-only backdrop; no actual luminaire illumination and no ground-plane horizon artifact.
s.world=bpy.data.worlds.new('Neutral studio backdrop');s.world.use_nodes=True;bg=s.world.node_tree.nodes.get('Background');bg.inputs[0].default_value=(.35,.35,.35,1);bg.inputs[1].default_value=.4
s.render.engine='CYCLES';s.cycles.device='CPU';s.cycles.samples=64;s.cycles.seed=9937;s.cycles.use_denoising=False;s.cycles.use_adaptive_sampling=False
s.render.threads_mode='FIXED';s.render.threads=1;s.render.resolution_x=960;s.render.resolution_y=540;s.render.resolution_percentage=100
s.view_settings.view_transform='AgX';s.view_settings.look='None';s.view_settings.exposure=-.25;s.view_settings.gamma=1
s.render.image_settings.file_format='PNG';s.render.image_settings.color_mode='RGBA';s.render.filepath=str(out)
bpy.context.view_layer.update();v=[world_to_camera_view(s,co,o.matrix_world@p.co) for o in objs for p in o.data.vertices];assert all(q.z>0 for q in v)
marg=[min(q.x for q in v)*960,(1-max(q.y for q in v))*540,(1-max(q.x for q in v))*960,min(q.y for q in v)*540]
assert min(marg)>=160 and max(abs(a-b)for a,b in zip(marg,expected))<.05,(marg,expected)
assert signature()==before;bpy.ops.render.render(write_still=True);assert out.exists() and sha(glb)==GS and sha(rec)==RS and signature()==before
out.with_suffix('.json').write_text(json.dumps(dict(terminal='ERK9937W_FIXED_OFF_STUDIO_VISUAL_REVIEW_REQUIRED',view=view,sourceGLBSHA256=GS,sourceRawReceiptSHA256=RS,imageSHA256=sha(out),sourceLWH=[1208,70,95],camera=eye,target=target,orthoScale=1.65,resolution=[960,540],samples=64,seed=9937,marginsPx=marg,render='Cycles CPU1 AgX None -.25 denoise OFF; world-only neutral backdrop; external area lights 48/28/42W',scope='OFF static nominal body. Approximate shield/end cap, carrier and FAD985LA unverified visible strip surrogate only. Exact optic aperture/section/finish HOLD. No emitted product light, color calibration, mounting, physical/electric/photometric performance or registry.'),indent=2)+'\n')
